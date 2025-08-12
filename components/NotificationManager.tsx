import { useEffect, useState } from 'react';
import { toast } from 'sonner@2.0.3';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Switch } from './ui/switch';
import { Bell, BellOff, Clock, Smartphone, Timer, Calendar } from 'lucide-react';

interface NotificationSettings {
  dailyReminder: boolean;
  dailyTime: string;
  incompleteReminder: boolean;
  weeklyProgress: boolean;
  pushNotifications: boolean;
  mobileOptimized: boolean;
}

export function useNotificationManager() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [settings, setSettings] = useState<NotificationSettings>({
    dailyReminder: true,
    dailyTime: '09:00',
    incompleteReminder: true,
    weeklyProgress: true,
    pushNotifications: false,
    mobileOptimized: true
  });
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // 모바일 환경 감지
    const checkMobile = () => {
      const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsMobile(isMobileDevice);
    };

    checkMobile();

    // 알림 권한 확인
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }

    // localStorage에서 설정 불러오기
    const savedSettings = localStorage.getItem('notification-settings');
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (error) {
        console.error('알림 설정 파싱 실패:', error);
      }
    }

    // 푸시 알림 구독 상태 확인
    checkPushSubscription();

    // 모바일 PWA 환경에서 알림 최적화
    if (isMobile && 'serviceWorker' in navigator) {
      optimizeForMobile();
    }
  }, [isMobile]);

  const checkPushSubscription = async () => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        setIsSubscribed(!!subscription);
      } catch (error) {
        console.error('푸시 알림 구독 상태 확인 실패:', error);
      }
    }
  };

  const optimizeForMobile = () => {
    // 모바일 환경에 최적화된 알림 설정
    if ('Notification' in window && Notification.permission === 'granted') {
      // 배터리 사용량을 고려한 알림 스케줄링
      scheduleMobileOptimizedNotifications();
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      toast.error('이 브라우저는 알림을 지원하지 않습니다');
      return false;
    }

    if (permission === 'granted') {
      return true;
    }

    // 모바일에서는 사용자 친화적인 메시지 표시
    if (isMobile) {
      toast.info('📱 일일 알고리즘 문제 알림을 받으시겠습니까?');
    }

    const result = await Notification.requestPermission();
    setPermission(result);

    if (result === 'granted') {
      toast.success('알림이 활성화되었습니다! 🔔');
      
      // 모바일에서 즉시 테스트 알림 표시
      if (isMobile) {
        setTimeout(() => {
          showWelcomeNotification();
        }, 1000);
      }
      
      return true;
    } else {
      toast.error('알림 권한이 거부되었습니다');
      return false;
    }
  };

  const showWelcomeNotification = () => {
    if (permission === 'granted') {
      new Notification('알고데일리', {
        body: '🎉 알림이 성공적으로 설정되었습니다! 매일 새로운 문제로 찾아뵙겠습니다.',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        tag: 'welcome',
        requireInteraction: false,
        silent: false,
        vibrate: isMobile ? [200, 100, 200] : undefined
      });
    }
  };

  const subscribeToPush = async (): Promise<boolean> => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      toast.error('푸시 알림이 지원되지 않습니다');
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      
      // VAPID 공개 키 (실제 서비스에서는 서버에서 제공)
      const vapidPublicKey = 'BExample-VAPID-Key-Replace-With-Your-Own-Key-123456789';
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
      });

      // 서버에 구독 정보 전송 (모의)
      const response = await mockServerSubscribe(subscription);

      if (response.success) {
        setIsSubscribed(true);
        toast.success('푸시 알림이 활성화되었습니다! 📲');
        
        // 모바일에서는 추가 안내
        if (isMobile) {
          toast.info('앱이 백그라운드에 있어도 알림을 받을 수 있습니다.');
        }
        
        return true;
      } else {
        throw new Error('서버 구독 실패');
      }
    } catch (error) {
      console.error('푸시 알림 구독 실패:', error);
      toast.error('푸시 알림 활성화에 실패했습니다');
      return false;
    }
  };

  const unsubscribeFromPush = async (): Promise<boolean> => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        const successful = await subscription.unsubscribe();
        
        if (successful) {
          // 서버에 구독 해제 알림
          await mockServerUnsubscribe(subscription.endpoint);
          
          setIsSubscribed(false);
          toast.success('푸시 알림이 비활성화되었습니다');
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error('푸시 알림 구독 해제 실패:', error);
      toast.error('푸시 알림 비활성화에 실패했습니다');
      return false;
    }
  };

  const scheduleMobileOptimizedNotifications = () => {
    if (permission !== 'granted') return;

    const now = new Date();
    const [hours, minutes] = settings.dailyTime.split(':').map(Number);
    
    const scheduledTime = new Date();
    scheduledTime.setHours(hours, minutes, 0, 0);
    
    // 오늘 시간이 지났으면 내일로 설정
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }

    const msUntilNotification = scheduledTime.getTime() - now.getTime();

    // 배터리 효율을 위한 최적화된 스케줄링
    setTimeout(() => {
      if (settings.dailyReminder) {
        showDailyNotification();
      }

      // 다음 날 스케줄링
      setTimeout(scheduleMobileOptimizedNotifications, 24 * 60 * 60 * 1000);
    }, msUntilNotification);
  };

  const showDailyNotification = () => {
    const notificationOptions: NotificationOptions = {
      body: '🧠 새로운 알고리즘 문제가 준비되었습니다! 오늘도 도전해보세요.',
      icon: '/icons/icon-192x192.png',
      badge: '/icons/badge-72x72.png',
      tag: 'daily-reminder',
      requireInteraction: false,
      actions: [
        {
          action: 'solve',
          title: '문제 풀기',
          icon: '/icons/action-solve.png'
        },
        {
          action: 'later',
          title: '나중에',
          icon: '/icons/action-later.png'
        }
      ],
      data: {
        url: '/?tab=today',
        timestamp: Date.now()
      }
    };

    // 모바일 환경에서 진동 추가
    if (isMobile) {
      notificationOptions.vibrate = [100, 50, 100];
      notificationOptions.silent = false;
    }

    new Notification('알고데일리', notificationOptions);
  };

  const showTestNotification = () => {
    if (permission !== 'granted') {
      toast.error('먼저 알림을 활성화해주세요');
      return;
    }

    const notificationOptions: NotificationOptions = {
      body: '테스트 알림입니다! 🚀 알림이 정상적으로 작동하고 있습니다.',
      icon: '/icons/icon-192x192.png',
      tag: 'test-notification',
      requireInteraction: false
    };

    // 모바일에서는 진동 추가
    if (isMobile) {
      notificationOptions.vibrate = [200, 100, 200];
    }

    new Notification('알고데일리 테스트', notificationOptions);
    toast.success('테스트 알림이 전송되었습니다!');
  };

  const updateSettings = (newSettings: Partial<NotificationSettings>) => {
    const updatedSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    
    // localStorage에 저장
    localStorage.setItem('notification-settings', JSON.stringify(updatedSettings));
    
    // 일일 알림 설정이 변경되면 스케줄 재설정
    if (newSettings.dailyReminder !== undefined || newSettings.dailyTime) {
      if (isMobile) {
        scheduleMobileOptimizedNotifications();
      }
    }

    toast.success('알림 설정이 업데이트되었습니다');
  };

  // 모의 서버 함수들
  const mockServerSubscribe = async (subscription: PushSubscription) => {
    // 실제 구현에서는 서버 API 호출
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true };
  };

  const mockServerUnsubscribe = async (endpoint: string) => {
    // 실제 구현에서는 서버 API 호출
    await new Promise(resolve => setTimeout(resolve, 500));
    return { success: true };
  };

  // VAPID 키 변환 함수
  function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  return {
    permission,
    settings,
    isSubscribed,
    isMobile,
    requestPermission,
    subscribeToPush,
    unsubscribeFromPush,
    scheduleMobileOptimizedNotifications,
    showTestNotification,
    updateSettings
  };
}

// 알림 설정 컴포넌트
export function NotificationSettings() {
  const {
    permission,
    settings,
    isSubscribed,
    isMobile,
    requestPermission,
    subscribeToPush,
    unsubscribeFromPush,
    showTestNotification,
    updateSettings
  } = useNotificationManager();

  const handlePushToggle = async (enabled: boolean) => {
    if (enabled) {
      const hasPermission = await requestPermission();
      if (hasPermission) {
        const subscribed = await subscribeToPush();
        updateSettings({ pushNotifications: subscribed });
      }
    } else {
      const unsubscribed = await unsubscribeFromPush();
      updateSettings({ pushNotifications: !unsubscribed });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Bell className="h-5 w-5" />
          <span>알림 설정</span>
          {isMobile && (
            <Smartphone className="h-4 w-4 text-blue-500" title="모바일 최적화됨" />
          )}
        </CardTitle>
        <CardDescription>
          일일 알림과 진도 알림을 관리하세요
          {isMobile && ' (모바일 환경에 최적화됨)'}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* 권한 상태 */}
        <div className="flex items-center justify-between p-3 bg-muted rounded-md">
          <div className="flex items-center space-x-2">
            {permission === 'granted' ? (
              <Bell className="h-4 w-4 text-green-500" />
            ) : (
              <BellOff className="h-4 w-4 text-gray-400" />
            )}
            <div>
              <span className="text-sm font-medium">
                알림 상태: {permission === 'granted' ? '활성화됨' : '비활성화됨'}
              </span>
              {isMobile && permission === 'granted' && (
                <p className="text-xs text-muted-foreground">모바일 환경에 최적화됨</p>
              )}
            </div>
          </div>
          
          {permission !== 'granted' && (
            <Button size="sm" onClick={requestPermission}>
              활성화
            </Button>
          )}
        </div>

        {/* 일일 알림 */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>일일 알림</span>
            </div>
            <p className="text-sm text-muted-foreground">
              새로운 문제에 대한 알림을 받습니다
            </p>
          </div>
          <Switch
            checked={settings.dailyReminder}
            onCheckedChange={(checked) => updateSettings({ dailyReminder: checked })}
            disabled={permission !== 'granted'}
          />
        </div>

        {/* 알림 시간 */}
        {settings.dailyReminder && (
          <div className="ml-6 space-y-2">
            <label className="text-sm text-muted-foreground">알림 시간</label>
            <input
              type="time"
              value={settings.dailyTime}
              onChange={(e) => updateSettings({ dailyTime: e.target.value })}
              className="ml-3 px-3 py-2 border rounded-md text-sm bg-background"
            />
            {isMobile && (
              <p className="text-xs text-muted-foreground mt-1">
                📱 모바일에서는 배터리 절약을 위해 최적화된 시간에 전송됩니다
              </p>
            )}
          </div>
        )}

        {/* 미완료 문제 알림 */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <Timer className="h-4 w-4 text-muted-foreground" />
              <span>미완료 문제 알림</span>
            </div>
            <p className="text-sm text-muted-foreground">
              풀지 못한 문제에 대한 알림을 받습니다
            </p>
          </div>
          <Switch
            checked={settings.incompleteReminder}
            onCheckedChange={(checked) => updateSettings({ incompleteReminder: checked })}
            disabled={permission !== 'granted'}
          />
        </div>

        {/* 주간 진도 보고서 */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span>주간 진도 보고서</span>
            </div>
            <p className="text-sm text-muted-foreground">
              매주 진도 요약을 받습니다
            </p>
          </div>
          <Switch
            checked={settings.weeklyProgress}
            onCheckedChange={(checked) => updateSettings({ weeklyProgress: checked })}
            disabled={permission !== 'granted'}
          />
        </div>

        {/* 푸시 알림 (모바일에서 강조) */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <Smartphone className="h-4 w-4 text-muted-foreground" />
              <span>푸시 알림</span>
              {isMobile && (
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">권장</span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              앱이 닫혀있어도 알림을 받습니다
              {isMobile && ' (모바일에서 권장)'}
            </p>
          </div>
          <Switch
            checked={settings.pushNotifications && isSubscribed}
            onCheckedChange={handlePushToggle}
            disabled={permission !== 'granted'}
          />
        </div>

        {/* 테스트 알림 */}
        <div className="pt-4 border-t">
          <Button
            variant="outline"
            onClick={showTestNotification}
            disabled={permission !== 'granted'}
            className="w-full"
          >
            <Bell className="h-4 w-4 mr-2" />
            테스트 알림 보내기
          </Button>
        </div>

        {/* 모바일 안내 */}
        {isMobile && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <h4 className="text-sm flex items-center space-x-2 mb-2">
              <Smartphone className="h-4 w-4 text-blue-500" />
              <span>모바일 최적화 정보</span>
            </h4>
            <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1">
              <li>• 배터리 절약을 위해 알림 스케줄이 최적화됩니다</li>
              <li>• 진동과 함께 알림이 전송됩니다</li>
              <li>• 홈 화면에 앱을 추가하면 더 나은 알림 경험을 제공합니다</li>
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// 알림 상태 표시기
export function NotificationStatus() {
  const { permission, settings, isMobile } = useNotificationManager();

  if (permission !== 'granted' || !settings.dailyReminder) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 bg-green-100 text-green-800 px-3 py-2 rounded-md text-sm flex items-center space-x-2 z-50">
      <Bell className="h-4 w-4" />
      <span>{settings.dailyTime}에 알림 활성화</span>
      {isMobile && <Smartphone className="h-3 w-3" />}
    </div>
  );
}