import React, { useCallback, useState, useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View, ActivityIndicator } from 'react-native';
import { AppProvider, useApp } from './src/context/AppContext';
import { SocialProvider } from './src/context/SocialContext';
import { AppNavigator } from './src/navigation/Tabs';
import { WelcomeScreen, checkTermsAgreed } from './src/components/WelcomeScreen';
import { SplashScreen } from './src/components/SplashScreen';
import { ProStoreModal } from './src/components/ProStoreModal';
import { AppErrorBoundary } from './src/components/AppErrorBoundary';
import { purgeRevokedOfflineClassics } from './src/services/classicsSyncManager';
import { syncRemoteClassicsRegistry } from './src/services/remoteClassicsRegistry';
import { isChineseLanguage, isTraditionalChineseLanguage } from './src/utils/date';
import { tx } from './src/i18n/uiPhrasebook';

// 开发模式：加载模拟数据脚本
if (__DEV__) {
  import('./scripts/mockData');
}

// 内部组件：处理欢迎页面的显示逻辑
const AppContent: React.FC = () => {
  const { colors, language, isLoading, updateSettings, isBillingEnabled, isProUnlocked, openProStore, onboardingRerunNonce } = useApp();
  const [showSplash, setShowSplash] = useState(true);
  const [showWelcome, setShowWelcome] = useState<boolean | null>(null);
  const mountedRef = useRef(true);
  const syncedRevocationOnLaunchRef = useRef(false);
  const trialTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    void checkWelcomeStatus();
    // Immediately purge any locally cached revoked audio files on app launch
    void purgeRevokedOfflineClassics().catch(() => {});
    return () => {
      mountedRef.current = false;
      if (trialTimerRef.current) {
        clearTimeout(trialTimerRef.current);
        trialTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (syncedRevocationOnLaunchRef.current) return;
    if (!isChineseLanguage(language)) return;
    syncedRevocationOnLaunchRef.current = true;
    void syncRemoteClassicsRegistry().catch(() => {});
  }, [language]);

  useEffect(() => {
    if (onboardingRerunNonce > 0) {
      setShowWelcome(true);
    }
  }, [onboardingRerunNonce]);

  const checkWelcomeStatus = async () => {
    try {
      const agreed = await checkTermsAgreed();
      if (mountedRef.current) setShowWelcome(!agreed);
    } catch {
      if (mountedRef.current) setShowWelcome(false);
    }
  };

  const handleSplashFinished = useCallback(() => {
    setShowSplash(false);
  }, []);

  const handleRequestTrial = useCallback(() => {
    if (trialTimerRef.current) clearTimeout(trialTimerRef.current);
    trialTimerRef.current = setTimeout(() => {
      trialTimerRef.current = null;
      if (mountedRef.current) openProStore(undefined, 'pro');
    }, 250);
  }, [openProStore]);

  const handleWelcomeComplete = useCallback(
    async (prefs: Parameters<typeof updateSettings>[0]) => {
      await updateSettings(prefs);
    },
    [updateSettings]
  );

  const handleWelcomeDismiss = useCallback(() => {
    setShowWelcome(false);
  }, []);

  // 显示启动画面
  if (showSplash) {
    return <SplashScreen onFinished={handleSplashFinished} />;
  }

  // 等待初始化完成
  if (isLoading || showWelcome === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
          accessibilityLabel={
            isTraditionalChineseLanguage(language)
              ? '正在載入…'
              : isChineseLanguage(language)
              ? '正在加载…'
              : tx(language, 'Working…')
          }
        />
      </View>
    );
  }

  // 显示欢迎页面
  if (showWelcome) {
    return (
      <WelcomeScreen
        colors={colors}
        language={language}
        showTrialOffer={isBillingEnabled && !isProUnlocked}
        onRequestTrial={handleRequestTrial}
        onComplete={handleWelcomeComplete}
        onDismiss={handleWelcomeDismiss}
      />
    );
  }

  // 显示主应用
  return (
    <>
      <AppNavigator />
      <ProStoreModal />
    </>
  );
};

const ThemedErrorBoundary: React.FC<{ children: React.ReactNode }> = React.memo(({ children }) => {
  const { colors, language } = useApp();
  return (
    <AppErrorBoundary colors={colors} language={language}>
      {children}
    </AppErrorBoundary>
  );
});

const ThemedStatusBar: React.FC = React.memo(() => {
  const { isDarkMode } = useApp();
  return <StatusBar style={isDarkMode ? 'light' : 'dark'} />;
});

export default function App() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AppErrorBoundary>
          <AppProvider>
            <ThemedErrorBoundary>
              <SocialProvider>
                <AppContent />
              </SocialProvider>
            </ThemedErrorBoundary>
            <ThemedStatusBar />
          </AppProvider>
        </AppErrorBoundary>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
