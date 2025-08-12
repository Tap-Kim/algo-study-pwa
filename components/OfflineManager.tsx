import { useEffect, useState } from "react";
import { toast } from "sonner";

interface OfflineData {
  problems: any[];
  resources: any[];
  userProgress: any[];
  metadata: any[];
  lastSync: number;
}

interface IndexedDBManager {
  isSupported: boolean;
  isOnline: boolean;
  syncStatus: "idle" | "syncing" | "completed" | "failed";
  offlineData: OfflineData;
}

export function useOfflineManager(): IndexedDBManager & {
  saveForOffline: (type: keyof OfflineData, data: any) => Promise<void>;
  getOfflineData: (type: keyof OfflineData) => Promise<any[]>;
  syncWhenOnline: () => Promise<void>;
  clearExpiredCache: () => Promise<void>;
} {
  const [isSupported, setIsSupported] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<
    "idle" | "syncing" | "completed" | "failed"
  >("idle");
  const [offlineData, setOfflineData] = useState<OfflineData>({
    problems: [],
    resources: [],
    userProgress: [],
    metadata: [],
    lastSync: 0,
  });

  const DB_NAME = "algodaily-offline";
  const DB_VERSION = 1;

  // IndexedDB 초기화
  useEffect(() => {
    const checkSupport = () => {
      setIsSupported("indexedDB" in window);
    };

    const handleOnline = () => {
      setIsOnline(true);
      toast.success("온라인 상태입니다! 데이터를 동기화하고 있습니다...");
      syncWhenOnline();
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.info("오프라인 상태입니다. 데이터가 로컬에 저장됩니다.");
    };

    checkSupport();

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // 서비스 워커 등록
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("서비스 워커 등록 성공:", registration);
        })
        .catch((error) => {
          console.log("서비스 워커 등록 실패:", error);
        });
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const openDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
      if (!isSupported) {
        reject(new Error("IndexedDB가 지원되지 않습니다"));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // 객체 저장소 생성
        const stores = ["problems", "resources", "userProgress", "metadata"];

        stores.forEach((storeName) => {
          if (!db.objectStoreNames.contains(storeName)) {
            const store = db.createObjectStore(storeName, { keyPath: "id" });
            store.createIndex("timestamp", "timestamp");

            if (storeName === "problems") {
              store.createIndex("date", "date");
              store.createIndex("difficulty", "difficulty");
            }
          }
        });
      };
    });
  };

  const saveForOffline = async (
    type: keyof OfflineData,
    data: any
  ): Promise<void> => {
    if (!isSupported) return;

    try {
      const db = await openDB();
      const transaction = db.transaction([type], "readwrite");
      const store = transaction.objectStore(type);

      // 데이터에 타임스탬프 추가
      const dataWithTimestamp = {
        ...data,
        timestamp: Date.now(),
        id: data.id || `${type}_${Date.now()}_${Math.random()}`,
      };

      await new Promise<void>((resolve, reject) => {
        const request = store.put(dataWithTimestamp);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });

      // 로컬 상태 업데이트
      setOfflineData((prev) => ({
        ...prev,
        [type]: Array.isArray(prev[type])
          ? [
              ...(prev[type] as any[]).filter(
                (item: any) => item.id !== data.id
              ),
              dataWithTimestamp,
            ]
          : [dataWithTimestamp],
      }));

      console.log(`${type} 데이터를 오프라인용으로 저장했습니다`);
    } catch (error) {
      console.error("오프라인 데이터 저장 실패:", error);
    }
  };

  const getOfflineData = async (type: keyof OfflineData): Promise<any[]> => {
    if (!isSupported) return [];

    try {
      const db = await openDB();
      const transaction = db.transaction([type], "readonly");
      const store = transaction.objectStore(type);

      return new Promise<any[]>((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error("오프라인 데이터 가져오기 실패:", error);
      return [];
    }
  };

  const syncWhenOnline = async (): Promise<void> => {
    if (!isOnline || !isSupported) return;

    setSyncStatus("syncing");

    try {
      // 모든 오프라인 진도 데이터 가져오기
      const progressData = await getOfflineData("userProgress");

      // 각 진도 항목 동기화
      for (const progress of progressData) {
        if (progress.needsSync) {
          try {
            const response = await fetch("/api/sync-progress", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(progress),
            });

            if (response.ok) {
              // 동기화 완료로 표시
              await saveForOffline("userProgress", {
                ...progress,
                needsSync: false,
                syncedAt: Date.now(),
              });
            }
          } catch (error) {
            console.error("진도 항목 동기화 실패:", error);
          }
        }
      }

      // 마지막 동기화 시간 업데이트
      await saveForOffline("metadata", {
        id: "lastSync",
        timestamp: Date.now(),
      });

      setSyncStatus("completed");
      toast.success("데이터 동기화가 완료되었습니다!");
    } catch (error) {
      setSyncStatus("failed");
      console.error("동기화 실패:", error);
      toast.error("데이터 동기화에 실패했습니다. 나중에 다시 시도합니다.");
    }
  };

  const clearExpiredCache = async (): Promise<void> => {
    if (!isSupported) return;

    const CACHE_DURATION = 3 * 24 * 60 * 60 * 1000; // 3일
    const now = Date.now();

    try {
      const db = await openDB();

      const stores = ["problems", "resources"];

      for (const storeName of stores) {
        const transaction = db.transaction([storeName], "readwrite");
        const store = transaction.objectStore(storeName);
        const index = store.index("timestamp");

        const request = index.openCursor();

        await new Promise<void>((resolve, reject) => {
          request.onsuccess = (event) => {
            const cursor = (event.target as IDBRequest).result;
            if (cursor) {
              const data = cursor.value;
              if (now - data.timestamp > CACHE_DURATION) {
                cursor.delete();
              }
              cursor.continue();
            } else {
              resolve();
            }
          };

          request.onerror = () => reject(request.error);
        });
      }

      console.log("만료된 캐시가 정리되었습니다");
    } catch (error) {
      console.error("만료된 캐시 정리 실패:", error);
    }
  };

  // 마운트 시 만료된 캐시 자동 정리
  useEffect(() => {
    if (isSupported) {
      clearExpiredCache();
    }
  }, [isSupported]);

  return {
    isSupported,
    isOnline,
    syncStatus,
    offlineData,
    saveForOffline,
    getOfflineData,
    syncWhenOnline,
    clearExpiredCache,
  };
}

// 문제 진도 추적을 위한 훅
export function useProblemProgress() {
  const { saveForOffline, isOnline } = useOfflineManager();

  const updateProgress = async (
    problemId: string,
    status: string,
    timeSpent: number
  ) => {
    const progressData = {
      id: `progress_${problemId}_${Date.now()}`,
      problemId,
      status,
      timeSpent,
      timestamp: Date.now(),
      needsSync: true,
    };

    // 먼저 로컬에 저장
    await saveForOffline("userProgress", progressData);

    // 온라인 상태면 즉시 동기화 시도
    if (isOnline) {
      try {
        const response = await fetch("/api/progress", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(progressData),
        });

        if (response.ok) {
          // 동기화 완료로 표시
          await saveForOffline("userProgress", {
            ...progressData,
            needsSync: false,
            syncedAt: Date.now(),
          });
        }
      } catch (error) {
        console.log("온라인 상태일 때 진도를 동기화합니다:", error);
      }
    }
  };

  return { updateProgress };
}

// 오프라인 상태 표시 컴포넌트
export function OfflineIndicator() {
  const { isOnline, syncStatus } = useOfflineManager();

  if (isOnline && syncStatus === "idle") return null;

  const getStatusInfo = () => {
    if (!isOnline) {
      return {
        icon: "📱",
        text: "오프라인 모드",
        bgColor: "bg-yellow-500",
        textColor: "text-black",
      };
    }

    switch (syncStatus) {
      case "syncing":
        return {
          icon: "🔄",
          text: "동기화 중...",
          bgColor: "bg-blue-500",
          textColor: "text-white",
        };
      case "completed":
        return {
          icon: "✅",
          text: "동기화 완료",
          bgColor: "bg-green-500",
          textColor: "text-white",
        };
      case "failed":
        return {
          icon: "❌",
          text: "동기화 실패",
          bgColor: "bg-red-500",
          textColor: "text-white",
        };
      default:
        return null;
    }
  };

  const statusInfo = getStatusInfo();
  if (!statusInfo) return null;

  return (
    <div
      className={`fixed top-4 right-4 z-50 px-3 py-2 rounded-md text-sm ${statusInfo.bgColor} ${statusInfo.textColor} shadow-lg`}
    >
      <div className="flex items-center space-x-2">
        <span>{statusInfo.icon}</span>
        <span>{statusInfo.text}</span>
      </div>
    </div>
  );
}
