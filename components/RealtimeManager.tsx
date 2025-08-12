import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "./AuthManager";
import { projectId } from "../utils/supabase/info";

interface ProblemProgress {
  id: string;
  problemId: string;
  status: "not_started" | "in_progress" | "completed";
  timeSpent: number;
  difficulty: string;
  timestamp: string;
}

interface RealtimeStats {
  totalProblems: number;
  completedProblems: number;
  currentStreak: number;
  weeklyProgress: number;
  difficultyBreakdown: { easy: number; medium: number; hard: number };
}

export function useRealtimeProgress() {
  const { session, profile: _profile, refreshProfile } = useAuth();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<
    "idle" | "syncing" | "completed" | "failed"
  >("idle");
  const [offlineQueue, setOfflineQueue] = useState<ProblemProgress[]>([]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineProgress();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // 페이지 로드 시 오프라인 큐 복원
    restoreOfflineQueue();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [session]);

  const restoreOfflineQueue = () => {
    try {
      const saved = localStorage.getItem("offline-progress-queue");
      if (saved) {
        const queue = JSON.parse(saved);
        setOfflineQueue(queue);

        if (queue.length > 0 && isOnline && session) {
          toast.info(`${queue.length}개의 오프라인 진도를 동기화합니다.`);
          syncOfflineProgress();
        }
      }
    } catch (error) {
      console.error("오프라인 큐 복원 실패:", error);
    }
  };

  const saveOfflineQueue = (queue: ProblemProgress[]) => {
    try {
      localStorage.setItem("offline-progress-queue", JSON.stringify(queue));
    } catch (error) {
      console.error("오프라인 큐 저장 실패:", error);
    }
  };

  const updateProgress = async (
    problemId: string,
    status: "not_started" | "in_progress" | "completed",
    timeSpent: number,
    difficulty: string = "쉬움"
  ) => {
    const progressData: ProblemProgress = {
      id: `progress_${problemId}_${Date.now()}`,
      problemId,
      status,
      timeSpent,
      difficulty,
      timestamp: new Date().toISOString(),
    };

    if (!isOnline || !session) {
      // 오프라인이거나 로그인하지 않은 경우 로컬에 저장
      const newQueue = [...offlineQueue, progressData];
      setOfflineQueue(newQueue);
      saveOfflineQueue(newQueue);

      toast.info("오프라인 상태입니다. 온라인 시 자동으로 동기화됩니다.");
      return;
    }

    // 온라인이고 로그인한 경우 즉시 서버로 전송
    try {
      setSyncStatus("syncing");

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb/progress`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(progressData),
        }
      );

      if (response.ok) {
        setSyncStatus("completed");

        // 프로필 새로고침으로 통계 업데이트
        await refreshProfile();

        // 성공 메시지는 상태에 따라 다르게 표시
        if (status === "completed") {
          toast.success("🎉 문제 완료! 진도가 저장되었습니다.");
        } else {
          toast.success("진도가 저장되었습니다.");
        }

        setTimeout(() => setSyncStatus("idle"), 2000);
      } else {
        throw new Error("서버 응답 오류");
      }
    } catch (error) {
      console.error("진도 저장 중 오류:", error);
      setSyncStatus("failed");

      // 실패 시 오프라인 큐에 추가
      const newQueue = [...offlineQueue, progressData];
      setOfflineQueue(newQueue);
      saveOfflineQueue(newQueue);

      toast.error("진도 저장에 실패했습니다. 오프라인 큐에 저장되었습니다.");

      setTimeout(() => setSyncStatus("idle"), 2000);
    }
  };

  const syncOfflineProgress = async () => {
    if (!session || offlineQueue.length === 0) return;

    try {
      setSyncStatus("syncing");
      toast.info(`${offlineQueue.length}개의 진도를 동기화 중입니다...`);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb/sync-progress`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(offlineQueue),
        }
      );

      if (response.ok) {
        // 동기화 성공 시 오프라인 큐 클리어
        setOfflineQueue([]);
        saveOfflineQueue([]);
        setSyncStatus("completed");

        // 프로필 새로고침
        await refreshProfile();

        toast.success("오프라인 진도가 성공적으로 동기화되었습니다!");

        setTimeout(() => setSyncStatus("idle"), 2000);
      } else {
        throw new Error("동기화 실패");
      }
    } catch (error) {
      console.error("오프라인 진도 동기화 실패:", error);
      setSyncStatus("failed");
      toast.error("동기화에 실패했습니다. 나중에 다시 시도됩니다.");

      setTimeout(() => setSyncStatus("idle"), 3000);
    }
  };

  const getProgressForProblem = async (
    problemId: string
  ): Promise<ProblemProgress | null> => {
    if (!session) return null;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb/progress`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        const problemProgress = data.progress.find(
          (p: ProblemProgress) => p.problemId === problemId
        );
        return problemProgress || null;
      }
    } catch (error) {
      console.error("진도 조회 중 오류:", error);
    }

    return null;
  };

  return {
    updateProgress,
    syncOfflineProgress,
    getProgressForProblem,
    isOnline,
    syncStatus,
    offlineQueueLength: offlineQueue.length,
  };
}

// 실시간 통계 표시 컴포넌트
export function RealtimeStats() {
  const { profile } = useAuth();
  const { isOnline, syncStatus, offlineQueueLength } = useRealtimeProgress();

  if (!profile) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {/* 오프라인/동기화 상태 */}
      {(!isOnline || syncStatus !== "idle" || offlineQueueLength > 0) && (
        <div
          className={`px-3 py-2 rounded-md text-sm shadow-lg ${
            !isOnline
              ? "bg-yellow-500 text-black"
              : syncStatus === "syncing"
              ? "bg-blue-500 text-white"
              : syncStatus === "completed"
              ? "bg-green-500 text-white"
              : syncStatus === "failed"
              ? "bg-red-500 text-white"
              : "bg-orange-500 text-white"
          }`}
        >
          {!isOnline && `📱 오프라인 (${offlineQueueLength}개 대기중)`}
          {isOnline && syncStatus === "syncing" && "🔄 동기화 중..."}
          {isOnline && syncStatus === "completed" && "✅ 동기화 완료"}
          {isOnline && syncStatus === "failed" && "❌ 동기화 실패"}
          {isOnline &&
            syncStatus === "idle" &&
            offlineQueueLength > 0 &&
            `⏳ ${offlineQueueLength}개 대기중`}
        </div>
      )}

      {/* 실시간 통계 */}
      {profile && isOnline && (
        <div className="bg-white dark:bg-gray-800 px-3 py-2 rounded-md text-sm shadow-lg border">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs text-muted-foreground">실시간 동기화</span>
          </div>
          <div className="mt-1 text-xs">
            <span>완료: {profile.completedProblems}개</span>
            <span className="mx-2">•</span>
            <span>연속: {profile.currentStreak}일</span>
          </div>
        </div>
      )}
    </div>
  );
}

// 개인화된 문제 추천 훅
export function usePersonalizedRecommendations() {
  const { session } = useAuth();
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRecommendations = async () => {
    if (!session) return;

    try {
      setLoading(true);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb/problems/today`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setRecommendations(data.problems);
      }
    } catch (error) {
      console.error("추천 문제 조회 중 오류:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [session]);

  return {
    recommendations,
    loading,
    refetch: fetchRecommendations,
  };
}

// 리더보드 훅
export function useLeaderboard() {
  const { session } = useAuth();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);

      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };

      if (session) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb/leaderboard`,
        {
          headers,
        }
      );

      if (response.ok) {
        const data = await response.json();
        setLeaderboard(data.leaderboard);
      }
    } catch (error) {
      console.error("리더보드 조회 중 오류:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();

    // 5분마다 리더보드 새로고침
    const interval = setInterval(fetchLeaderboard, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [session]);

  return {
    leaderboard,
    loading,
    refetch: fetchLeaderboard,
  };
}
