import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { toast } from "sonner";
import {
  Play,
  CheckCircle,
  XCircle,
  Clock,
  Code,
  Lightbulb,
  RotateCcw,
  Eye,
  EyeOff,
  Save,
  Cloud,
  CloudOff,
} from "lucide-react";

interface Problem {
  id: string;
  title: string;
  solutionTemplate: string;
  expectedSolution: string;
  examples: { input: string; output: string; explanation?: string }[];
}

interface TestCase {
  input: string;
  expected: string;
  actual?: string;
  passed?: boolean;
}

interface CodeEditorProps {
  problem: Problem;
  onComplete: (codeSolution?: string) => void;
}

export function CodeEditor({ problem, onComplete }: CodeEditorProps) {
  const [code, setCode] = useState(problem.solutionTemplate);
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<TestCase[]>([]);
  const [showSolution, setShowSolution] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  const [startTime] = useState(Date.now());
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeSpent(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(timer);
  }, [startTime]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // 자동 저장 (30초마다)
  useEffect(() => {
    if (code !== problem.solutionTemplate) {
      const autoSaveTimer = setTimeout(() => {
        saveProgress();
      }, 30000);

      return () => clearTimeout(autoSaveTimer);
    }
  }, [code, problem.solutionTemplate]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  const saveProgress = async () => {
    if (!isOnline) {
      // 오프라인 시 localStorage에 저장
      localStorage.setItem(`problem_${problem.id}_code`, code);
      setLastSaved(new Date());
      return;
    }

    setIsSaving(true);
    try {
      // 실제로는 Supabase를 통해 서버에 저장
      await new Promise((resolve) => setTimeout(resolve, 500)); // 모의 저장

      localStorage.setItem(`problem_${problem.id}_code`, code);
      setLastSaved(new Date());
    } catch (error) {
      console.error("진도 저장 실패:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const runCode = async () => {
    setIsRunning(true);

    try {
      // 예제 케이스들을 기반으로 테스트 실행
      const results: TestCase[] = [];

      for (const example of problem.examples) {
        try {
          // JavaScript 코드 실행을 위한 함수 생성
          const func = new Function("return " + code)();

          // 입력 파싱 (간단한 예시)
          const input = parseInput(example.input);
          const result = func(...input);
          const resultStr = JSON.stringify(result);

          results.push({
            input: example.input,
            expected: example.output,
            actual: resultStr,
            passed: resultStr === example.output,
          });
        } catch (error) {
          results.push({
            input: example.input,
            expected: example.output,
            actual: `Error: ${(error as Error).message}`,
            passed: false,
          });
        }
      }

      setTestResults(results);

      const allPassed = results.every((r) => r.passed);
      if (allPassed) {
        toast.success("🎉 모든 테스트를 통과했습니다!");
        setTimeout(() => {
          onComplete(code);
        }, 1000);
      } else {
        toast.error("일부 테스트가 실패했습니다. 코드를 다시 확인해보세요.");
      }

      // 진도 자동 저장
      await saveProgress();
    } catch (error) {
      toast.error("코드 실행 중 오류가 발생했습니다.");
      console.error(error);
    } finally {
      setIsRunning(false);
    }
  };

  const parseInput = (inputStr: string): any[] => {
    // 간단한 입력 파싱 로직 (실제로는 더 복잡할 수 있음)
    try {
      const matches = inputStr.match(/=\s*(.+)/);
      if (matches) {
        const value = matches[1].trim();
        if (value.startsWith("[") && value.endsWith("]")) {
          return [JSON.parse(value)];
        }
        return [JSON.parse(value)];
      }
      return [];
    } catch {
      return [];
    }
  };

  const resetCode = () => {
    setCode(problem.solutionTemplate);
    setTestResults([]);
    localStorage.removeItem(`problem_${problem.id}_code`);
    toast.info("코드가 초기 상태로 리셋되었습니다.");
  };

  const toggleSolution = () => {
    setShowSolution(!showSolution);
    if (!showSolution) {
      toast.info(
        "💡 해답을 확인하세요. 하지만 먼저 스스로 해결해보는 것을 권장합니다!"
      );
    }
  };

  // 컴포넌트 마운트 시 저장된 코드 불러오기
  useEffect(() => {
    const savedCode = localStorage.getItem(`problem_${problem.id}_code`);
    if (savedCode && savedCode !== problem.solutionTemplate) {
      setCode(savedCode);
      toast.info("이전에 작성하던 코드를 불러왔습니다.");
    }
  }, [problem.id, problem.solutionTemplate]);

  return (
    <div className="space-y-4">
      {/* 상단 정보 바 */}
      <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{formatTime(timeSpent)}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Code className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">JavaScript</span>
          </div>
          <div className="flex items-center space-x-2">
            {isOnline ? (
              <Cloud className="h-4 w-4 text-green-500" />
            ) : (
              <CloudOff className="h-4 w-4 text-red-500" />
            )}
            <span className="text-xs text-muted-foreground">
              {isOnline ? "온라인" : "오프라인"}
            </span>
          </div>
          {lastSaved && (
            <div className="text-xs text-muted-foreground">
              마지막 저장: {lastSaved.toLocaleTimeString()}
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={saveProgress}
            disabled={isSaving}
            className="text-xs"
          >
            {isSaving ? (
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary mr-1" />
            ) : (
              <Save className="h-3 w-3 mr-1" />
            )}
            저장
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={resetCode}
            className="text-xs"
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            리셋
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleSolution}
            className="text-xs"
          >
            {showSolution ? (
              <EyeOff className="h-3 w-3 mr-1" />
            ) : (
              <Eye className="h-3 w-3 mr-1" />
            )}
            {showSolution ? "해답 숨기기" : "해답 보기"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="editor" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="editor">코드 에디터</TabsTrigger>
          <TabsTrigger value="test">테스트 결과</TabsTrigger>
          <TabsTrigger value="solution" disabled={!showSolution}>
            해답
          </TabsTrigger>
        </TabsList>

        <TabsContent value="editor">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center space-x-2">
                <Code className="h-4 w-4" />
                <span>코드를 작성하세요</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full h-64 p-4 font-mono text-sm border rounded-lg bg-muted/20 resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="여기에 코드를 작성하세요..."
                    spellCheck={false}
                  />

                  {/* 자동 저장 표시기 */}
                  {code !== problem.solutionTemplate && (
                    <div className="absolute top-2 right-2 text-xs text-muted-foreground bg-background px-2 py-1 rounded">
                      {isSaving ? "저장 중..." : "자동 저장됨"}
                    </div>
                  )}
                </div>

                <div className="flex space-x-2">
                  <Button
                    onClick={runCode}
                    disabled={isRunning}
                    className="flex-1"
                  >
                    {isRunning ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        실행 중...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-2" />
                        코드 실행
                      </>
                    )}
                  </Button>
                </div>

                {/* 키보드 단축키 안내 */}
                <div className="text-xs text-muted-foreground bg-muted/30 p-2 rounded">
                  <p>
                    <kbd>Ctrl</kbd> + <kbd>S</kbd>: 저장 | <kbd>Ctrl</kbd> +{" "}
                    <kbd>Enter</kbd>: 실행
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">테스트 결과</CardTitle>
            </CardHeader>
            <CardContent>
              {testResults.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Play className="h-8 w-8 mx-auto mb-2" />
                  <p>코드를 실행하여 테스트 결과를 확인하세요.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {testResults.map((result, index) => (
                    <Card
                      key={index}
                      className={`border-l-4 ${
                        result.passed
                          ? "border-l-green-500"
                          : "border-l-red-500"
                      }`}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm">
                            테스트 케이스 {index + 1}
                          </CardTitle>
                          <Badge
                            variant={result.passed ? "default" : "destructive"}
                          >
                            {result.passed ? (
                              <CheckCircle className="h-3 w-3 mr-1" />
                            ) : (
                              <XCircle className="h-3 w-3 mr-1" />
                            )}
                            {result.passed ? "통과" : "실패"}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">
                            입력:
                          </p>
                          <code className="text-xs bg-muted p-2 rounded block font-mono">
                            {result.input}
                          </code>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              예상 출력:
                            </p>
                            <code className="text-xs bg-green-50 dark:bg-green-900/20 p-2 rounded block font-mono">
                              {result.expected}
                            </code>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              실제 출력:
                            </p>
                            <code
                              className={`text-xs p-2 rounded block font-mono ${
                                result.passed
                                  ? "bg-green-50 dark:bg-green-900/20"
                                  : "bg-red-50 dark:bg-red-900/20"
                              }`}
                            >
                              {result.actual}
                            </code>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  <div className="text-center pt-4">
                    <Badge variant="outline" className="text-sm">
                      {testResults.filter((r) => r.passed).length}/
                      {testResults.length} 테스트 통과
                    </Badge>

                    {testResults.every((r) => r.passed) && (
                      <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                        <div className="flex items-center justify-center space-x-2 text-green-800 dark:text-green-200">
                          <CheckCircle className="h-5 w-5" />
                          <span className="font-medium">
                            모든 테스트를 통과했습니다!
                          </span>
                        </div>
                        <p className="text-sm text-green-600 dark:text-green-400 mt-2">
                          문제 완료 버튼을 클릭하여 진도를 저장하세요.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="solution">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center space-x-2">
                <Lightbulb className="h-4 w-4 text-yellow-500" />
                <span>모범 답안</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    💡 <strong>참고:</strong> 이 해답을 보기 전에 스스로 문제를
                    해결해보는 것을 권장합니다. 다양한 접근 방법이 있을 수
                    있으니 참고용으로만 활용하세요.
                  </p>
                </div>

                <div>
                  <h5 className="text-sm mb-2">해답 코드:</h5>
                  <div className="relative">
                    <pre className="bg-muted p-4 rounded-lg text-sm font-mono overflow-x-auto">
                      <code>{problem.expectedSolution}</code>
                    </pre>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigator.clipboard.writeText(problem.expectedSolution)
                      }
                      className="absolute top-2 right-2 text-xs"
                    >
                      복사
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <h5 className="text-sm">알고리즘 설명:</h5>
                  <div className="text-sm text-muted-foreground space-y-2">
                    {problem.id === "1" && (
                      <>
                        <p>
                          1. 해시 맵(Map)을 사용하여 각 숫자와 그 인덱스를
                          저장합니다.
                        </p>
                        <p>
                          2. 배열을 순회하면서 현재 숫자의 보수(target -
                          current)를 계산합니다.
                        </p>
                        <p>
                          3. 보수가 해시 맵에 있다면 해당 인덱스와 현재 인덱스를
                          반환합니다.
                        </p>
                        <p>
                          4. 없다면 현재 숫자와 인덱스를 해시 맵에 저장하고 계속
                          진행합니다.
                        </p>
                        <p>
                          <strong>시간 복잡도:</strong> O(n),{" "}
                          <strong>공간 복잡도:</strong> O(n)
                        </p>
                      </>
                    )}
                    {problem.id === "2" && (
                      <>
                        <p>
                          1. BFS를 위해 큐를 사용하여 레벨별로 노드를
                          처리합니다.
                        </p>
                        <p>
                          2. 각 레벨에서 현재 큐 크기를 저장하여 레벨을
                          구분합니다.
                        </p>
                        <p>
                          3. 현재 레벨의 모든 노드를 처리한 후 다음 레벨로
                          진행합니다.
                        </p>
                        <p>
                          4. 각 레벨의 노드 값들을 배열에 저장하여 결과에
                          추가합니다.
                        </p>
                        <p>
                          <strong>시간 복잡도:</strong> O(n),{" "}
                          <strong>공간 복잡도:</strong> O(n)
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCode(problem.expectedSolution)}
                    className="flex-1"
                  >
                    해답 코드를 에디터에 복사
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => saveProgress()}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary mr-1" />
                    ) : (
                      <Save className="h-3 w-3 mr-1" />
                    )}
                    저장
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 키보드 단축키 처리 */}
      <div className="hidden">
        <input
          onKeyDown={(e) => {
            if (e.ctrlKey && e.key === "s") {
              e.preventDefault();
              saveProgress();
            } else if (e.ctrlKey && e.key === "Enter") {
              e.preventDefault();
              runCode();
            }
          }}
        />
      </div>
    </div>
  );
}
