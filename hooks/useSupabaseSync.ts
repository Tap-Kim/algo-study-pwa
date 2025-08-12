import { useState, useEffect, useCallback } from "react";
import {
  supabase,
  subscribeToUserProgress,
  UserProgress,
  UserProfile,
} from "../utils/supabase/client";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { toast } from "sonner";

interface SyncState {
  isLoading: boolean;
  isOnline: boolean;
  lastSync: Date | null;
  error: string | null;
}

export function useSupabaseSync(userId?: string) {
  const [syncState, setSyncState] = useState<SyncState>({
    isLoading: false,
    isOnline: navigator.onLine,
    lastSync: null,
    error: null,
  });

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);

  // 온라인/오프라인 상태 감지
  useEffect(() => {
    const handleOnline = () => {
      setSyncState((prev) => ({ ...prev, isOnline: true }));
      if (userId) {
        syncUserData(userId);
      }
    };

    const handleOffline = () => {
      setSyncState((prev) => ({ ...prev, isOnline: false }));
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [userId]);

  // 실시간 구독 설정
  useEffect(() => {
    if (!userId) return;

    const subscription = subscribeToUserProgress(userId, (payload) => {
      console.log("실시간 진도 업데이트:", payload);

      if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
        setUserProgress((prev) => {
          const existingIndex = prev.findIndex((p) => p.id === payload.new.id);
          if (existingIndex >= 0) {
            const updated = [...prev];
            updated[existingIndex] = payload.new;
            return updated;
          } else {
            return [...prev, payload.new];
          }
        });
      } else if (payload.eventType === "DELETE") {
        setUserProgress((prev) => prev.filter((p) => p.id !== payload.old.id));
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  // 사용자 데이터 동기화
  const syncUserData = useCallback(async (_userId: string) => {
    setSyncState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        throw new Error("인증 토큰이 없습니다");
      }

      const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb`;

      // 사용자 프로필 조회
      const profileResponse = await fetch(`${serverUrl}/user/profile`, {
        headers: {
          Authorization: `Bearer ${session.data.session.access_token}`,
          "Content-Type": "application/json",
        },
      });

      if (profileResponse.ok) {
        const { profile } = await profileResponse.json();
        setUserProfile(profile);
      }

      // 사용자 진도 조회
      const progressResponse = await fetch(`${serverUrl}/user/progress`, {
        headers: {
          Authorization: `Bearer ${session.data.session.access_token}`,
          "Content-Type": "application/json",
        },
      });

      if (progressResponse.ok) {
        const { progress } = await progressResponse.json();
        setUserProgress(progress);
      }

      setSyncState((prev) => ({
        ...prev,
        isLoading: false,
        lastSync: new Date(),
      }));
    } catch (error: any) {
      console.error("데이터 동기화 오류:", error);
      setSyncState((prev) => ({
        ...prev,
        isLoading: false,
        error: error.message,
      }));
    }
  }, []);

  // 진도 업데이트
  const updateProgress = useCallback(
    async (
      problemId: string,
      status: "not_started" | "in_progress" | "completed",
      timeSpent: number,
      codeSolution?: string
    ) => {
      if (!userId) return;

      try {
        const session = await supabase.auth.getSession();
        if (!session.data.session?.access_token) {
          throw new Error("인증 토큰이 없습니다");
        }

        const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb`;

        const response = await fetch(`${serverUrl}/user/progress`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.data.session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            problem_id: problemId,
            status,
            time_spent: timeSpent,
            code_solution: codeSolution,
            attempts: 1,
          }),
        });

        if (response.ok) {
          const { progress } = await response.json();

          // 로컬 상태 업데이트
          setUserProgress((prev) => {
            const existingIndex = prev.findIndex(
              (p) => p.problem_id === problemId
            );
            if (existingIndex >= 0) {
              const updated = [...prev];
              updated[existingIndex] = progress;
              return updated;
            } else {
              return [...prev, progress];
            }
          });

          // 완료 시 프로필 통계 업데이트
          if (status === "completed") {
            await syncUserData(userId);
            toast.success("🎉 문제를 완료했습니다!");
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || "진도 업데이트 실패");
        }
      } catch (error: any) {
        console.error("진도 업데이트 오류:", error);
        toast.error(`진도 업데이트 실패: ${error.message}`);
      }
    },
    [userId, syncUserData]
  );

  // 프로필 업데이트
  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!userId) return;

      try {
        const session = await supabase.auth.getSession();
        if (!session.data.session?.access_token) {
          throw new Error("인증 토큰이 없습니다");
        }

        const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb`;

        const response = await fetch(`${serverUrl}/user/profile`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.data.session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updates),
        });

        if (response.ok) {
          const { profile } = await response.json();
          setUserProfile(profile);
          toast.success("프로필이 업데이트되었습니다");
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || "프로필 업데이트 실패");
        }
      } catch (error: any) {
        console.error("프로필 업데이트 오류:", error);
        toast.error(`프로필 업데이트 실패: ${error.message}`);
      }
    },
    [userId]
  );

  // 초기 데이터 로드
  useEffect(() => {
    if (userId && syncState.isOnline) {
      syncUserData(userId);
    }
  }, [userId, syncState.isOnline, syncUserData]);

  return {
    syncState,
    userProfile,
    userProgress,
    updateProgress,
    updateProfile,
    syncUserData: () => (userId ? syncUserData(userId) : Promise.resolve()),
  };
}

// 리더보드 훅
export function useLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [type, setType] = useState<
    "weekly" | "monthly" | "all_time" | "streak"
  >("weekly");

  const fetchLeaderboard = useCallback(async (leaderboardType: typeof type) => {
    setIsLoading(true);

    try {
      const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb`;

      const response = await fetch(
        `${serverUrl}/leaderboard?type=${leaderboardType}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const { leaderboard: data } = await response.json();
        setLeaderboard(data);
        setType(leaderboardType);
      } else {
        throw new Error("리더보드 조회 실패");
      }
    } catch (error: any) {
      console.error("리더보드 조회 오류:", error);
      toast.error("리더보드를 불러올 수 없습니다");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard(type);
  }, [fetchLeaderboard, type]);

  return {
    leaderboard,
    isLoading,
    type,
    setType: fetchLeaderboard,
  };
}

// 개인화된 추천 훅
export function useRecommendations(userId?: string) {
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchRecommendations = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);

    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        return;
      }

      const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-3c5eacbb`;

      const response = await fetch(`${serverUrl}/recommendations`, {
        headers: {
          Authorization: `Bearer ${session.data.session.access_token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const { recommendations: data } = await response.json();
        setRecommendations(data);
      }
    } catch (error: any) {
      console.error("추천 조회 오류:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  return {
    recommendations,
    isLoading,
    refresh: fetchRecommendations,
  };
}
