import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Button } from "./components/ui/button";
import { Progress } from "./components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./components/ui/dialog";
import { toast } from "sonner";
import { Auth, UserProfile } from "./components/Auth";
import { supabase } from "./utils/supabase/client";
import {
  useSupabaseSync,
  useLeaderboard,
  useRecommendations,
} from "./hooks/useSupabaseSync";
import { OfflineIndicator } from "./components/OfflineManager";
import {
  NotificationSettings,
  NotificationStatus,
} from "./components/NotificationManager";
import { CodeEditor } from "./components/CodeEditor";
import {
  Calendar,
  Clock,
  Code,
  BookOpen,
  Settings,
  Moon,
  Sun,
  Play,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Target,
  Flame,
  Lightbulb,
  Terminal,
  Trophy,
  Users,
  Sparkles,
  RotateCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Switch } from "./components/ui/switch";

interface Problem {
  id: string;
  title: string;
  difficulty: "쉬움" | "보통" | "어려움";
  category: string;
  description: string;
  inputFormat: string;
  outputFormat: string;
  examples: { input: string; output: string; explanation?: string }[];
  hints: string[];
  relatedLinks: { title: string; url: string }[];
  status: "not_started" | "in_progress" | "completed";
  timeSpent: number;
  solutionTemplate: string;
  expectedSolution: string;
}

interface Resource {
  id: string;
  title: string;
  type: "blog" | "video" | "documentation";
  url: string;
  description: string;
  tags: string[];
  isBookmarked: boolean;
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState("today");
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved ? JSON.parse(saved) : false;
  });
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Supabase 동기화 훅
  const { syncState, userProfile, userProgress, updateProgress } =
    useSupabaseSync(user?.id);

  const {
    leaderboard,
    isLoading: leaderboardLoading,
    type: leaderboardType,
    setType: setLeaderboardType,
  } = useLeaderboard();
  const { recommendations } = useRecommendations(user?.id);

  const [todayProblems, setTodayProblems] = useState<Problem[]>([
    {
      id: "1",
      title: "두 수의 합",
      difficulty: "쉬움",
      category: "배열, 해시 테이블",
      description:
        "정수 배열 nums와 정수 target이 주어졌을 때, target과 합이 같은 두 수의 인덱스를 반환하세요. 각 입력에 정확히 하나의 해답이 있다고 가정하고, 같은 원소를 두 번 사용할 수 없습니다.",
      inputFormat: "nums: 정수 배열, target: 정수",
      outputFormat: "두 인덱스로 이루어진 배열",
      examples: [
        {
          input: "nums = [2,7,11,15], target = 9",
          output: "[0,1]",
          explanation:
            "nums[0] + nums[1] = 2 + 7 = 9이므로 [0, 1]을 반환합니다.",
        },
        {
          input: "nums = [3,2,4], target = 6",
          output: "[1,2]",
          explanation:
            "nums[1] + nums[2] = 2 + 4 = 6이므로 [1, 2]를 반환합니다.",
        },
      ],
      hints: [
        "해시 맵을 사용하여 각 숫자의 보수(complement)를 저장하세요",
        "배열을 순회하면서 보수가 해시 맵에 존재하는지 확인하세요",
        "숫자 x에 대한 보수는 (target - x)입니다",
      ],
      relatedLinks: [
        { title: "해시 테이블 자료구조 가이드", url: "#" },
        { title: "시간 복잡도 분석", url: "#" },
      ],
      status: "not_started",
      timeSpent: 0,
      solutionTemplate: `function twoSum(nums, target) {
    // 여기에 코드를 작성하세요
    
}`,
      expectedSolution: `function twoSum(nums, target) {
    const map = new Map();
    
    for (let i = 0; i < nums.length; i++) {
        const complement = target - nums[i];
        
        if (map.has(complement)) {
            return [map.get(complement), i];
        }
        
        map.set(nums[i], i);
    }
    
    return [];
}`,
    },
    {
      id: "2",
      title: "이진 트리 레벨별 순회",
      difficulty: "보통",
      category: "트리, BFS",
      description:
        "이진 트리의 루트가 주어졌을 때, 노드 값들의 레벨별 순회 결과를 반환하세요.",
      inputFormat: "root: TreeNode",
      outputFormat: "레벨별 노드 값들을 담은 2차원 배열",
      examples: [
        {
          input: "root = [3,9,20,null,null,15,7]",
          output: "[[3],[9,20],[15,7]]",
          explanation: "레벨 0: [3], 레벨 1: [9,20], 레벨 2: [15,7]",
        },
      ],
      hints: [
        "큐를 사용한 BFS(너비 우선 탐색)를 활용하세요",
        "현재 레벨의 크기를 추적하여 레벨을 구분하세요",
      ],
      relatedLinks: [{ title: "BFS 알고리즘 설명", url: "#" }],
      status: "not_started",
      timeSpent: 0,
      solutionTemplate: `function levelOrder(root) {
    // 여기에 코드를 작성하세요
    
}`,
      expectedSolution: `function levelOrder(root) {
    if (!root) return [];
    
    const result = [];
    const queue = [root];
    
    while (queue.length > 0) {
        const levelSize = queue.length;
        const currentLevel = [];
        
        for (let i = 0; i < levelSize; i++) {
            const node = queue.shift();
            currentLevel.push(node.val);
            
            if (node.left) queue.push(node.left);
            if (node.right) queue.push(node.right);
        }
        
        result.push(currentLevel);
    }
    
    return result;
}`,
    },
  ]);

  const [resources] = useState<Resource[]>([
    {
      id: "1",
      title: "알고리즘 기초 가이드",
      type: "documentation",
      url: "#",
      description: "알고리즘 문제 해결을 위한 기본 개념과 기법들을 설명합니다.",
      tags: ["기초", "개념", "가이드"],
      isBookmarked: false,
    },
    {
      id: "2",
      title: "자료구조 완벽 가이드",
      type: "video",
      url: "#",
      description:
        "배열, 링크드 리스트, 스택, 큐 등 주요 자료구조를 동영상으로 학습합니다.",
      tags: ["자료구조", "동영상", "학습"],
      isBookmarked: true,
    },
  ]);

  // 인증 상태 확인
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // 다크모드 적용
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("darkMode", JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  // 사용자 진도를 로컬 문제 상태에 반영
  useEffect(() => {
    if (userProgress.length > 0) {
      setTodayProblems((prev) =>
        prev.map((problem) => {
          const progress = userProgress.find(
            (p) => p.problem_id === problem.id
          );
          if (progress) {
            return {
              ...problem,
              status: progress.status,
              timeSpent: progress.time_spent,
            };
          }
          return problem;
        })
      );
    }
  }, [userProgress]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "쉬움":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "보통":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "어려움":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "in_progress":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "completed":
        return "완료";
      case "in_progress":
        return "진행중";
      default:
        return "새로운";
    }
  };

  const handleProblemStart = async (problem: Problem) => {
    setSelectedProblem(problem);

    if (user) {
      const newStatus =
        problem.status === "not_started" ? "in_progress" : problem.status;
      await updateProgress(problem.id, newStatus, problem.timeSpent);
    }

    toast.success(
      `${problem.status === "not_started" ? "시작" : "계속"}: ${problem.title}`
    );
  };

  const handleProblemComplete = async (
    problem: Problem,
    codeSolution?: string
  ) => {
    if (user) {
      await updateProgress(
        problem.id,
        "completed",
        problem.timeSpent + 30,
        codeSolution
      );
    }

    toast.success("🎉 문제 완료! 훌륭합니다!");
    setSelectedProblem(null);
  };

  // 로그인하지 않은 사용자에게 인증 화면 표시
  if (!user) {
    return <Auth onAuthSuccess={setUser} />;
  }

  const Header = () => (
    <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary text-primary-foreground rounded-lg">
              <Code className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl">알고데일리</h1>
              <p className="text-sm text-muted-foreground">
                매일매일 알고리즘 연습
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* 동기화 상태 */}
            <div className="flex items-center space-x-2">
              {syncState.isOnline ? (
                <Wifi className="h-4 w-4 text-green-500" />
              ) : (
                <WifiOff className="h-4 w-4 text-red-500" />
              )}
              {syncState.isLoading && (
                <RotateCw className="h-4 w-4 animate-spin text-blue-500" />
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Sun className="h-4 w-4" />
              <Switch
                checked={isDarkMode}
                onCheckedChange={setIsDarkMode}
                aria-label="다크 모드 전환"
              />
              <Moon className="h-4 w-4" />
            </div>

            <Dialog open={showSettings} onOpenChange={setShowSettings}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>설정</DialogTitle>
                </DialogHeader>
                <NotificationSettings />
              </DialogContent>
            </Dialog>

            <UserProfile user={user} onSignOut={() => setUser(null)} />
          </div>
        </div>
      </div>
    </header>
  );

  const StatsOverview = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">현재 연속 기록</p>
              <p className="text-2xl">{userProfile?.current_streak || 0}일</p>
            </div>
            <div className="p-3 bg-orange-100 dark:bg-orange-900/20 rounded-full">
              <Flame className="h-5 w-5 text-orange-500" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">완료한 문제</p>
              <p className="text-2xl">
                {userProfile?.total_problems_solved || 0}개
              </p>
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-full">
              <CheckCircle className="h-5 w-5 text-green-500" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">주간 목표</p>
              <p className="text-2xl">
                {userProfile?.weekly_progress || 0}/
                {userProfile?.weekly_goal || 5}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-full">
              <Target className="h-5 w-5 text-blue-500" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2">주간 진도</p>
            <Progress
              value={
                ((userProfile?.weekly_progress || 0) /
                  (userProfile?.weekly_goal || 5)) *
                100
              }
              className="mb-2"
            />
            <p className="text-xs text-muted-foreground">
              {Math.round(
                ((userProfile?.weekly_progress || 0) /
                  (userProfile?.weekly_goal || 5)) *
                  100
              )}
              % 완료
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const TodayProblems = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2>오늘의 문제</h2>
        <Badge variant="secondary" className="px-3 py-1">
          <Calendar className="h-3 w-3 mr-1" />
          {new Date().toLocaleDateString("ko-KR", {
            month: "long",
            day: "numeric",
            weekday: "short",
          })}
        </Badge>
      </div>

      {/* 개인화된 추천 */}
      {recommendations.length > 0 && (
        <Card className="border-2 border-dashed border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <Sparkles className="h-4 w-4 text-blue-500" />
              <span>맞춤 추천 문제</span>
            </CardTitle>
            <CardDescription>
              당신의 학습 패턴을 분석한 개인화된 추천입니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.slice(0, 2).map((rec, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-sm">{rec.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {rec.reason}
                    </p>
                  </div>
                  <Badge variant="outline">
                    추천도 {Math.round(rec.confidence * 100)}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {todayProblems.map((problem) => (
          <Card
            key={problem.id}
            className="hover:shadow-lg transition-all duration-200 cursor-pointer group"
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base mb-2 group-hover:text-primary transition-colors">
                    {problem.title}
                  </CardTitle>
                  <div className="flex items-center space-x-2 mb-2">
                    <Badge
                      className={getDifficultyColor(problem.difficulty)}
                      variant="secondary"
                    >
                      {problem.difficulty}
                    </Badge>
                    <div className="flex items-center space-x-1">
                      {getStatusIcon(problem.status)}
                      <span className="text-xs text-muted-foreground">
                        {getStatusText(problem.status)}
                      </span>
                    </div>
                  </div>
                  <CardDescription className="text-sm">
                    {problem.category}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <p className="text-sm text-muted-foreground mb-4 line-clamp-3 leading-relaxed">
                {problem.description}
              </p>

              <div className="flex items-center justify-between mb-4">
                {problem.timeSpent > 0 ? (
                  <div className="flex items-center text-xs text-muted-foreground">
                    <Clock className="h-3 w-3 mr-1" />
                    {problem.timeSpent}분 소요
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground">
                    예상 시간: 30-45분
                  </div>
                )}

                <Badge variant="outline" className="text-xs">
                  힌트 {problem.hints.length}개
                </Badge>
              </div>

              <div className="flex space-x-2">
                <Button
                  size="sm"
                  onClick={() => handleProblemStart(problem)}
                  className="flex-1"
                  variant={
                    problem.status === "completed" ? "outline" : "default"
                  }
                >
                  <Play className="h-3 w-3 mr-1" />
                  {problem.status === "not_started"
                    ? "시작"
                    : problem.status === "in_progress"
                    ? "계속"
                    : "복습"}
                </Button>
                <Button size="sm" variant="outline" className="px-3">
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const LeaderboardTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center space-x-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            <span>리더보드</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            다른 사용자들과 학습 진도를 비교해보세요
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant={leaderboardType === "weekly" ? "default" : "outline"}
            size="sm"
            onClick={() => setLeaderboardType("weekly")}
          >
            주간
          </Button>
          <Button
            variant={leaderboardType === "streak" ? "default" : "outline"}
            size="sm"
            onClick={() => setLeaderboardType("streak")}
          >
            연속기록
          </Button>
          <Button
            variant={leaderboardType === "all_time" ? "default" : "outline"}
            size="sm"
            onClick={() => setLeaderboardType("all_time")}
          >
            전체
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-4 w-4" />
            <span>
              {leaderboardType === "weekly"
                ? "주간 랭킹"
                : leaderboardType === "streak"
                ? "연속 기록 랭킹"
                : "전체 랭킹"}
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent>
          {leaderboardLoading ? (
            <div className="flex items-center justify-center py-8">
              <RotateCw className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2">로딩 중...</span>
            </div>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((entry, index) => (
                <div
                  key={entry.rank}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/20"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                        index === 0
                          ? "bg-yellow-500 text-white"
                          : index === 1
                          ? "bg-gray-400 text-white"
                          : index === 2
                          ? "bg-orange-600 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {entry.rank}
                    </div>

                    {entry.avatar_url ? (
                      <img
                        src={entry.avatar_url}
                        alt=""
                        className="w-8 h-8 rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center">
                        {entry.name.charAt(0)}
                      </div>
                    )}

                    <div>
                      <p className="font-medium">{entry.name}</p>
                      <p className="text-xs text-muted-foreground">
                        연속 {entry.current_streak}일
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-bold">
                      {leaderboardType === "weekly"
                        ? entry.weekly_progress
                        : leaderboardType === "streak"
                        ? entry.current_streak
                        : entry.total_problems_solved}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {leaderboardType === "weekly"
                        ? "주간 문제"
                        : leaderboardType === "streak"
                        ? "연속 일"
                        : "총 문제"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const ProblemDetail = () => {
    if (!selectedProblem) return null;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setSelectedProblem(null)}>
            ← 문제 목록으로 돌아가기
          </Button>
          <div className="flex items-center space-x-2">
            <Badge
              className={getDifficultyColor(selectedProblem.difficulty)}
              variant="secondary"
            >
              {selectedProblem.difficulty}
            </Badge>
            {getStatusIcon(selectedProblem.status)}
            {syncState.isLoading && (
              <RotateCw className="h-4 w-4 animate-spin text-primary" />
            )}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{selectedProblem.title}</CardTitle>
            <CardDescription className="flex items-center space-x-4">
              <span>{selectedProblem.category}</span>
              {selectedProblem.timeSpent > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center">
                    <Clock className="h-3 w-3 mr-1" />
                    {selectedProblem.timeSpent}분 소요
                  </span>
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="mb-3">문제 설명</h4>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="leading-relaxed">{selectedProblem.description}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="mb-3">입력 형식</h4>
                <div className="bg-muted p-4 rounded-lg font-mono text-sm">
                  {selectedProblem.inputFormat}
                </div>
              </div>
              <div>
                <h4 className="mb-3">출력 형식</h4>
                <div className="bg-muted p-4 rounded-lg font-mono text-sm">
                  {selectedProblem.outputFormat}
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-4">예제</h4>
              <div className="space-y-4">
                {selectedProblem.examples.map((example, index) => (
                  <Card key={index} className="border-l-4 border-l-primary">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">
                        예제 {index + 1}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm mb-2">입력:</p>
                            <code className="text-sm bg-muted p-3 rounded block font-mono">
                              {example.input}
                            </code>
                          </div>
                          <div>
                            <p className="text-sm mb-2">출력:</p>
                            <code className="text-sm bg-muted p-3 rounded block font-mono">
                              {example.output}
                            </code>
                          </div>
                        </div>
                        {example.explanation && (
                          <div>
                            <p className="text-sm mb-2">설명:</p>
                            <p className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-900/10 p-3 rounded">
                              {example.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-4 flex items-center space-x-2">
                <Lightbulb className="h-4 w-4 text-yellow-500" />
                <span>힌트</span>
              </h4>
              <div className="space-y-3">
                {selectedProblem.hints.map((hint, index) => (
                  <div
                    key={index}
                    className="flex items-start space-x-3 p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg"
                  >
                    <span className="text-xs bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center mt-0.5 shrink-0">
                      {index + 1}
                    </span>
                    <p className="text-sm leading-relaxed">{hint}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-4 flex items-center space-x-2">
                <Terminal className="h-4 w-4 text-green-500" />
                <span>코드 작성</span>
              </h4>
              <CodeEditor
                problem={selectedProblem}
                onComplete={(codeSolution) =>
                  handleProblemComplete(selectedProblem, codeSolution)
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  if (selectedProblem) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-6">
          <ProblemDetail />
        </main>
        <OfflineIndicator />
        <NotificationStatus />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-6">
        <StatsOverview />

        <Tabs
          value={currentTab}
          onValueChange={setCurrentTab}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="today" className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span>오늘의 문제</span>
            </TabsTrigger>
            <TabsTrigger
              value="leaderboard"
              className="flex items-center space-x-2"
            >
              <Trophy className="h-4 w-4" />
              <span>리더보드</span>
            </TabsTrigger>
            <TabsTrigger
              value="resources"
              className="flex items-center space-x-2"
            >
              <BookOpen className="h-4 w-4" />
              <span>학습 자료</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="space-y-4">
            <TodayProblems />
          </TabsContent>

          <TabsContent value="leaderboard" className="space-y-4">
            <LeaderboardTab />
          </TabsContent>

          <TabsContent value="resources" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {resources.map((resource) => (
                <Card
                  key={resource.id}
                  className="hover:shadow-md transition-shadow"
                >
                  <CardHeader>
                    <CardTitle className="text-base">
                      {resource.title}
                    </CardTitle>
                    <CardDescription className="text-sm">
                      {resource.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary">{resource.type}</Badge>
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          보기
                        </a>
                      </Button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {resource.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <OfflineIndicator />
      <NotificationStatus />
    </div>
  );
}
