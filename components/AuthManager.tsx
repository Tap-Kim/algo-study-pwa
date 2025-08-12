import React, { useState, useEffect, createContext, useContext } from "react";
import { User, Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { supabase } from "../utils/supabase/client";
import { LogIn, LogOut, UserPlus, Github, Mail, Loader2 } from "lucide-react";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string, name: string) => Promise<boolean>;
  signInWithOAuth: (provider: "google" | "github") => Promise<boolean>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface UserProfile {
  id: string;
  userId: string;
  name: string;
  totalProblems: number;
  completedProblems: number;
  currentStreak: number;
  longestStreak: number;
  weeklyGoal: number;
  weeklyProgress: number;
  difficultyBreakdown: { easy: number; medium: number; hard: number };
  joinedAt: string;
  lastActiveAt: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth는 AuthProvider 내에서 사용되어야 합니다");
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 현재 세션 확인
    const initializeAuth = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.error("세션 확인 중 오류:", error);
        }

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          await fetchProfile(session.access_token);
        }
      } catch (error) {
        console.error("인증 초기화 중 오류:", error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // 인증 상태 변경 리스너
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("인증 상태 변경:", event);

      setSession(session);
      setUser(session?.user ?? null);

      if (event === "SIGNED_IN" && session?.user) {
        await fetchProfile(session.access_token);
        toast.success("로그인되었습니다! 환영합니다! 🎉");
      } else if (event === "SIGNED_OUT") {
        setProfile(null);
        toast.info("로그아웃되었습니다.");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (accessToken: string) => {
    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser(accessToken);

      if (error) {
        console.error("프로필 조회 실패:", error);
        return;
      }

      if (user) {
        // 기본 사용자 정보로 프로필 생성
        const profile: UserProfile = {
          id: user.id,
          userId: user.id,
          name:
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "사용자",
          totalProblems: 0,
          completedProblems: 0,
          currentStreak: 0,
          longestStreak: 0,
          weeklyGoal: 5,
          weeklyProgress: 0,
          difficultyBreakdown: { easy: 0, medium: 0, hard: 0 },
          joinedAt: user.created_at,
          lastActiveAt: new Date().toISOString(),
        };

        setProfile(profile);
      }
    } catch (error) {
      console.error("프로필 조회 중 오류:", error);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    name: string
  ): Promise<boolean> => {
    try {
      setLoading(true);

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      });

      if (error) {
        toast.error(error.message || "회원가입에 실패했습니다.");
        return false;
      }

      if (data.user) {
        toast.success("회원가입이 완료되었습니다! 이메일을 확인해주세요.");
        return true;
      }

      return false;
    } catch (error) {
      console.error("회원가입 중 오류:", error);
      toast.error("회원가입 중 오류가 발생했습니다.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);

      const { data: _data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        toast.error(error.message || "로그인에 실패했습니다.");
        return false;
      }

      return true;
    } catch (error) {
      console.error("로그인 중 오류:", error);
      toast.error("로그인 중 오류가 발생했습니다.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const signInWithOAuth = async (
    provider: "google" | "github"
  ): Promise<boolean> => {
    try {
      setLoading(true);

      const { data: _data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });

      if (error) {
        toast.error(error.message || "소셜 로그인에 실패했습니다.");
        return false;
      }

      return true;
    } catch (error) {
      console.error("소셜 로그인 중 오류:", error);
      toast.error("소셜 로그인 중 오류가 발생했습니다.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("로그아웃 중 오류:", error);
        toast.error("로그아웃에 실패했습니다.");
      }
    } catch (error) {
      console.error("로그아웃 중 오류:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    try {
      if (!session?.access_token) {
        toast.error("로그인이 필요합니다.");
        return;
      }

      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: updates.name,
        },
      });

      if (error) {
        toast.error("프로필 업데이트에 실패했습니다.");
        return;
      }

      if (data.user) {
        // 로컬 프로필 상태 업데이트
        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
        toast.success("프로필이 업데이트되었습니다.");
      }
    } catch (error) {
      console.error("프로필 업데이트 중 오류:", error);
      toast.error("프로필 업데이트 중 오류가 발생했습니다.");
    }
  };

  const refreshProfile = async () => {
    if (session?.access_token) {
      await fetchProfile(session.access_token);
    }
  };

  const value: AuthContextType = {
    user,
    session,
    profile,
    loading,
    signIn,
    signUp,
    signInWithOAuth,
    signOut,
    updateProfile,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// 로그인/회원가입 다이얼로그 컴포넌트
export function AuthDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, signUp, signInWithOAuth } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
  });

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const success = await signIn(formData.email, formData.password);
    if (success) {
      setIsOpen(false);
      setFormData({ email: "", password: "", name: "" });
    }

    setIsLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const success = await signUp(
      formData.email,
      formData.password,
      formData.name
    );
    if (success) {
      setIsOpen(false);
      setFormData({ email: "", password: "", name: "" });
    }

    setIsLoading(false);
  };

  const handleSocialLogin = async (provider: "google" | "github") => {
    setIsLoading(true);
    await signInWithOAuth(provider);
    setIsLoading(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <LogIn className="h-4 w-4 mr-2" />
          로그인
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>알고데일리에 오신 것을 환영합니다!</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">로그인</TabsTrigger>
            <TabsTrigger value="signup">회원가입</TabsTrigger>
          </TabsList>

          <TabsContent value="signin" className="space-y-4">
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signin-email">이메일</Label>
                <Input
                  id="signin-email"
                  type="email"
                  placeholder="이메일을 입력하세요"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signin-password">비밀번호</Label>
                <Input
                  id="signin-password"
                  type="password"
                  placeholder="비밀번호를 입력하세요"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4 mr-2" />
                )}
                로그인
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup" className="space-y-4">
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name">이름</Label>
                <Input
                  id="signup-name"
                  type="text"
                  placeholder="이름을 입력하세요"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-email">이메일</Label>
                <Input
                  id="signup-email"
                  type="email"
                  placeholder="이메일을 입력하세요"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-password">비밀번호</Label>
                <Input
                  id="signup-password"
                  type="password"
                  placeholder="비밀번호를 입력하세요 (최소 6자)"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  minLength={6}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4 mr-2" />
                )}
                회원가입
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              또는
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={() => handleSocialLogin("google")}
            disabled={isLoading}
            className="w-full"
          >
            <Mail className="h-4 w-4 mr-2" />
            구글
          </Button>
          <Button
            variant="outline"
            onClick={() => handleSocialLogin("github")}
            disabled={isLoading}
            className="w-full"
          >
            <Github className="h-4 w-4 mr-2" />
            깃허브
          </Button>
        </div>

        <p className="text-xs text-center text-muted-foreground">
          소셜 로그인을 사용하려면{" "}
          <a
            href="https://supabase.com/docs/guides/auth/social-login/auth-google"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-primary"
          >
            추가 설정
          </a>
          이 필요합니다.
        </p>
      </DialogContent>
    </Dialog>
  );
}

// 사용자 프로필 컴포넌트
export function UserProfile() {
  const { user, profile, signOut } = useAuth();

  if (!user || !profile) {
    return <AuthDialog />;
  }

  return (
    <div className="flex items-center space-x-2">
      <div className="text-right">
        <p className="text-sm">{profile.name}</p>
        <p className="text-xs text-muted-foreground">
          {profile.completedProblems}문제 완료
        </p>
      </div>
      <Button variant="ghost" size="sm" onClick={signOut}>
        <LogOut className="h-4 w-4" />
      </Button>
    </div>
  );
}
