import { createClient } from "@supabase/supabase-js";
import { projectId, publicAnonKey } from "./info";

const supabaseUrl = `https://${projectId}.supabase.co`;

export const supabase = createClient(supabaseUrl, publicAnonKey, {
  auth: {
    persistSession: true,
    storageKey: "algodaily-auth",
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// 사용자 진도 데이터베이스 타입 정의
export interface UserProgress {
  id: string;
  user_id: string;
  problem_id: string;
  status: "not_started" | "in_progress" | "completed";
  time_spent: number;
  code_solution?: string;
  attempts: number;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  preferred_language: string;
  weekly_goal: number;
  weekly_progress: number;
  current_streak: number;
  longest_streak: number;
  total_problems_solved: number;
  difficulty_preferences: {
    easy: boolean;
    medium: boolean;
    hard: boolean;
  };
  created_at: string;
  updated_at: string;
}

export interface Problem {
  id: string;
  title: string;
  title_ko: string;
  difficulty: "easy" | "medium" | "hard";
  category: string;
  category_ko: string;
  description: string;
  description_ko: string;
  input_format: string;
  output_format: string;
  examples: any[];
  hints: string[];
  hints_ko: string[];
  related_links: any[];
  solution_template: string;
  expected_solution: string;
  tags: string[];
  is_daily: boolean;
  daily_date?: string;
  created_at: string;
}

export interface UserBookmarks {
  id: string;
  user_id: string;
  resource_id: string;
  created_at: string;
}

// 실시간 구독을 위한 헬퍼 함수들
export const subscribeToUserProgress = (
  userId: string,
  callback: (payload: any) => void
) => {
  return supabase
    .channel("user_progress_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "user_progress",
        filter: `user_id=eq.${userId}`,
      },
      callback
    )
    .subscribe();
};

export const subscribeToLeaderboard = (callback: (payload: any) => void) => {
  return supabase
    .channel("leaderboard_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "user_profiles",
      },
      callback
    )
    .subscribe();
};
