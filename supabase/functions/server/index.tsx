import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { Hono } from "npm:hono";
import * as kv from './kv_store.tsx';

const app = new Hono();

// CORS 설정
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

// 로깅 설정
app.use('*', logger(console.log));

// Supabase 클라이언트 초기화
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// 인증된 사용자 확인 미들웨어
async function authenticateUser(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) {
    return null;
  }

  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error || !user) {
    return null;
  }

  return user;
}

// 사용자 회원가입
app.post('/make-server-3c5eacbb/auth/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    console.log('사용자 회원가입 시도:', email);

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // 이메일 서버가 설정되지 않았으므로 자동으로 이메일 확인
      email_confirm: true
    });

    if (error) {
      console.log('회원가입 오류:', error.message);
      return c.json({ error: error.message }, 400);
    }

    // 사용자 프로필 초기화
    if (data.user) {
      await initializeUserProfile(data.user.id, name);
    }

    console.log('회원가입 성공:', data.user?.email);
    return c.json({ 
      user: data.user, 
      message: '회원가입이 완료되었습니다!' 
    });
  } catch (error) {
    console.log('회원가입 중 오류 발생:', error);
    return c.json({ error: '회원가입 중 오류가 발생했습니다.' }, 500);
  }
});

// 사용자 프로필 초기화
async function initializeUserProfile(userId: string, name: string) {
  try {
    const initialProfile = {
      id: `profile_${userId}`,
      userId,
      name,
      totalProblems: 0,
      completedProblems: 0,
      currentStreak: 0,
      longestStreak: 0,
      weeklyGoal: 5,
      weeklyProgress: 0,
      difficultyBreakdown: { easy: 0, medium: 0, hard: 0 },
      joinedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString()
    };

    await kv.set(`profile_${userId}`, initialProfile);

    console.log('사용자 프로필 초기화 완료:', userId);
  } catch (error) {
    console.log('사용자 프로필 초기화 실패:', error);
  }
}

// 사용자 프로필 조회
app.get('/make-server-3c5eacbb/user/profile', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    if (!user) {
      return c.json({ error: '인증이 필요합니다.' }, 401);
    }

    const profile = await kv.get(`profile_${user.id}`);
    if (!profile) {
      // 프로필이 없으면 새로 생성
      await initializeUserProfile(user.id, user.user_metadata?.name || '사용자');
      const newProfile = await kv.get(`profile_${user.id}`);
      return c.json({ profile: newProfile });
    }

    return c.json({ profile });
  } catch (error) {
    console.log('프로필 조회 중 오류:', error);
    return c.json({ error: '프로필 조회에 실패했습니다.' }, 500);
  }
});

// 사용자 프로필 업데이트
app.put('/make-server-3c5eacbb/user/profile', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    if (!user) {
      return c.json({ error: '인증이 필요합니다.' }, 401);
    }

    const updates = await c.req.json();
    const currentProfile = await kv.get(`profile_${user.id}`);

    if (!currentProfile) {
      return c.json({ error: '사용자 프로필을 찾을 수 없습니다.' }, 404);
    }

    const updatedProfile = {
      ...currentProfile,
      ...updates,
      lastActiveAt: new Date().toISOString()
    };

    await kv.set(`profile_${user.id}`, updatedProfile);

    console.log('프로필 업데이트 완료:', user.id);
    return c.json({ profile: updatedProfile });
  } catch (error) {
    console.log('프로필 업데이트 중 오류:', error);
    return c.json({ error: '프로필 업데이트에 실패했습니다.' }, 500);
  }
});

// 문제 진도 저장
app.post('/make-server-3c5eacbb/progress', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    if (!user) {
      return c.json({ error: '인증이 필요합니다.' }, 401);
    }

    const progressData = await c.req.json();
    const { problemId, status, timeSpent, difficulty } = progressData;

    // 진도 기록 저장
    const progressRecord = {
      id: `progress_${user.id}_${problemId}_${Date.now()}`,
      userId: user.id,
      problemId,
      status,
      timeSpent,
      difficulty,
      timestamp: new Date().toISOString(),
      syncedAt: new Date().toISOString()
    };

    await kv.set(progressRecord.id, progressRecord);

    // 사용자 프로필 업데이트
    await updateUserStats(user.id, status, difficulty, timeSpent);

    console.log('진도 저장 완료:', progressRecord.id);
    return c.json({ 
      success: true, 
      progress: progressRecord,
      message: '진도가 저장되었습니다!' 
    });
  } catch (error) {
    console.log('진도 저장 중 오류:', error);
    return c.json({ error: '진도 저장에 실패했습니다.' }, 500);
  }
});

// 사용자 통계 업데이트
async function updateUserStats(userId: string, status: string, difficulty: string, timeSpent: number) {
  try {
    const profile = await kv.get(`profile_${userId}`);
    if (!profile) return;

    let updatedProfile = { ...profile };

    // 완료된 문제일 경우 통계 업데이트
    if (status === 'completed') {
      updatedProfile.completedProblems += 1;
      updatedProfile.weeklyProgress += 1;

      // 난이도별 통계 업데이트
      const difficultyKey = difficulty === '쉬움' ? 'easy' : 
                           difficulty === '보통' ? 'medium' : 'hard';
      updatedProfile.difficultyBreakdown[difficultyKey] += 1;

      // 연속 기록 업데이트 (간단한 구현)
      const today = new Date().toDateString();
      const lastActive = new Date(profile.lastActiveAt).toDateString();
      
      if (today !== lastActive) {
        updatedProfile.currentStreak += 1;
        if (updatedProfile.currentStreak > updatedProfile.longestStreak) {
          updatedProfile.longestStreak = updatedProfile.currentStreak;
        }
      }
    }

    updatedProfile.lastActiveAt = new Date().toISOString();

    await kv.set(`profile_${userId}`, updatedProfile);
    console.log('사용자 통계 업데이트 완료:', userId);
  } catch (error) {
    console.log('사용자 통계 업데이트 실패:', error);
  }
}

// 사용자 진도 기록 조회
app.get('/make-server-3c5eacbb/progress', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    if (!user) {
      return c.json({ error: '인증이 필요합니다.' }, 401);
    }

    // 사용자의 모든 진도 기록 가져오기
    const progressRecords = await kv.getByPrefix(`progress_${user.id}_`);

    return c.json({ progress: progressRecords });
  } catch (error) {
    console.log('진도 조회 중 오류:', error);
    return c.json({ error: '진도 조회에 실패했습니다.' }, 500);
  }
});

// 오늘의 문제 조회 (개인화)
app.get('/make-server-3c5eacbb/problems/today', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    let userId = null;
    
    if (user) {
      userId = user.id;
    }

    // 기본 문제들 (실제로는 더 많은 문제가 있을 것)
    const allProblems = [
      {
        id: '1',
        title: '두 수의 합',
        difficulty: '쉬움',
        category: '배열, 해시 테이블',
        tags: ['array', 'hashtable', 'easy'],
        estimatedTime: 30
      },
      {
        id: '2',
        title: '이진 트리 레벨별 순회',
        difficulty: '보통',
        category: '트리, BFS',
        tags: ['tree', 'bfs', 'medium'],
        estimatedTime: 45
      },
      {
        id: '3',
        title: 'k개의 정렬된 리스트 병합',
        difficulty: '어려움',
        category: '연결리스트, 분할정복',
        tags: ['linkedlist', 'divideconquer', 'hard'],
        estimatedTime: 60
      },
      {
        id: '4',
        title: '이진 탐색',
        difficulty: '쉬움',
        category: '이진 탐색',
        tags: ['binarysearch', 'easy'],
        estimatedTime: 25
      },
      {
        id: '5',
        title: '동적 계획법 - 계단 오르기',
        difficulty: '보통',
        category: '동적 계획법',
        tags: ['dp', 'medium'],
        estimatedTime: 40
      }
    ];

    let recommendedProblems = [];

    if (userId) {
      // 사용자가 로그인한 경우 개인화된 추천
      const profile = await kv.get(`profile_${userId}`);
      const userProgress = await kv.getByPrefix(`progress_${userId}_`);
      
      recommendedProblems = await getPersonalizedProblems(allProblems, profile, userProgress);
    } else {
      // 로그인하지 않은 경우 기본 문제들
      recommendedProblems = allProblems.slice(0, 3);
    }

    return c.json({ problems: recommendedProblems });
  } catch (error) {
    console.log('오늘의 문제 조회 중 오류:', error);
    return c.json({ error: '문제 조회에 실패했습니다.' }, 500);
  }
});

// 개인화된 문제 추천 알고리즘
async function getPersonalizedProblems(allProblems: any[], profile: any, userProgress: any[]) {
  try {
    // 완료한 문제 ID 추출
    const completedProblemIds = userProgress
      .filter(p => p.status === 'completed')
      .map(p => p.problemId);

    // 사용자의 강점/약점 분석
    const difficultyStats = profile?.difficultyBreakdown || { easy: 0, medium: 0, hard: 0 };
    const totalCompleted = difficultyStats.easy + difficultyStats.medium + difficultyStats.hard;

    let recommendedDifficulty = '쉬움';
    
    if (totalCompleted === 0) {
      recommendedDifficulty = '쉬움';
    } else if (totalCompleted < 5) {
      recommendedDifficulty = '쉬움';
    } else if (totalCompleted < 15) {
      recommendedDifficulty = Math.random() > 0.3 ? '보통' : '쉬움';
    } else {
      const rand = Math.random();
      if (rand > 0.6) recommendedDifficulty = '어려움';
      else if (rand > 0.3) recommendedDifficulty = '보통';
      else recommendedDifficulty = '쉬움';
    }

    // 미완료 문제 필터링 및 추천 난이도 우선
    const availableProblems = allProblems.filter(p => !completedProblemIds.includes(p.id));
    
    const preferredProblems = availableProblems.filter(p => p.difficulty === recommendedDifficulty);
    const otherProblems = availableProblems.filter(p => p.difficulty !== recommendedDifficulty);

    // 선호 난이도 문제를 우선으로 하되, 다양성을 위해 다른 난이도도 포함
    const recommended = [
      ...preferredProblems.slice(0, 2),
      ...otherProblems.slice(0, 1)
    ].slice(0, 3);

    console.log(`사용자 개인화 추천 완료. 추천 난이도: ${recommendedDifficulty}`);
    
    return recommended;
  } catch (error) {
    console.log('개인화 추천 중 오류:', error);
    return allProblems.slice(0, 3);
  }
}

// 리더보드 조회
app.get('/make-server-3c5eacbb/leaderboard', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    
    // 모든 사용자 프로필 가져오기
    const allProfiles = await kv.getByPrefix('profile_');
    
    // 완료된 문제 수로 정렬
    const leaderboard = allProfiles
      .sort((a, b) => b.completedProblems - a.completedProblems)
      .slice(0, 10)
      .map((profile, index) => ({
        rank: index + 1,
        name: profile.name,
        completedProblems: profile.completedProblems,
        currentStreak: profile.currentStreak,
        isCurrentUser: user ? profile.userId === user.id : false
      }));

    return c.json({ leaderboard });
  } catch (error) {
    console.log('리더보드 조회 중 오류:', error);
    return c.json({ error: '리더보드 조회에 실패했습니다.' }, 500);
  }
});

// 오프라인 진도 동기화
app.post('/make-server-3c5eacbb/sync-progress', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    if (!user) {
      return c.json({ error: '인증이 필요합니다.' }, 401);
    }

    const offlineProgress = await c.req.json();
    console.log('오프라인 진도 동기화 시작:', user.id);

    // 각 진도 기록을 서버에 저장
    for (const progress of offlineProgress) {
      const progressRecord = {
        id: `progress_${user.id}_${progress.problemId}_${progress.timestamp}`,
        userId: user.id,
        problemId: progress.problemId,
        status: progress.status,
        timeSpent: progress.timeSpent,
        difficulty: progress.difficulty || '쉬움',
        timestamp: progress.timestamp,
        syncedAt: new Date().toISOString()
      };

      await kv.set(progressRecord.id, progressRecord);

      // 통계 업데이트 (완료된 것만)
      if (progress.status === 'completed') {
        await updateUserStats(user.id, progress.status, progress.difficulty || '쉬움', progress.timeSpent);
      }
    }

    console.log('오프라인 진도 동기화 완료:', user.id);
    return c.json({ 
      success: true, 
      message: '오프라인 진도가 성공적으로 동기화되었습니다!' 
    });
  } catch (error) {
    console.log('오프라인 진도 동기화 중 오류:', error);
    return c.json({ error: '동기화에 실패했습니다.' }, 500);
  }
});

// 학습 자료 추천
app.get('/make-server-3c5eacbb/resources/recommended', async (c) => {
  try {
    const user = await authenticateUser(c.req.raw);
    
    // 기본 학습 자료들
    const allResources = [
      {
        id: '1',
        title: '시간 복잡도와 공간 복잡도 이해하기',
        type: 'blog',
        description: '알고리즘 복잡도 분석을 위한 종합 가이드',
        tags: ['복잡도', '알고리즘', '기초'],
        difficulty: '쉬움'
      },
      {
        id: '2',
        title: '동적 계획법 패턴 마스터클래스',
        type: 'video',
        description: '일반적인 DP 패턴을 사용하여 문제를 해결하는 방법',
        tags: ['동적계획법', '패턴'],
        difficulty: '보통'
      },
      {
        id: '3',
        title: '그래프 알고리즘 시각화',
        type: 'blog',
        description: 'DFS, BFS 등 그래프 알고리즘의 시각화',
        tags: ['그래프', '알고리즘', '시각화'],
        difficulty: '보통'
      }
    ];

    let recommendedResources = allResources;

    if (user) {
      // 사용자의 약점 분석 후 관련 자료 추천
      const profile = await kv.get(`profile_${user.id}`);
      if (profile) {
        const userProgress = await kv.getByPrefix(`progress_${user.id}_`);
        recommendedResources = getPersonalizedResources(allResources, profile, userProgress);
      }
    }

    return c.json({ resources: recommendedResources });
  } catch (error) {
    console.log('학습 자료 추천 중 오류:', error);
    return c.json({ error: '자료 추천에 실패했습니다.' }, 500);
  }
});

function getPersonalizedResources(allResources: any[], profile: any, userProgress: any[]) {
  // 사용자의 완료 패턴 분석
  const difficultyStats = profile.difficultyBreakdown;
  const totalCompleted = difficultyStats.easy + difficultyStats.medium + difficultyStats.hard;

  if (totalCompleted < 5) {
    // 초보자용 자료 우선 추천
    return allResources.filter(r => r.difficulty === '쉬움' || r.tags.includes('기초'));
  } else if (totalCompleted < 15) {
    // 중급자용 자료 추천
    return allResources.filter(r => r.difficulty === '보통');
  } else {
    // 고급자용 자료 추천
    return allResources;
  }
}

// 서버 시작
serve(app.fetch);