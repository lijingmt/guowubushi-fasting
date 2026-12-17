import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import { KeyboardAvoidingView, Pressable, View, Text, StyleSheet, ScrollView, TouchableOpacity, Share, Alert, Modal, TextInput, Platform, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { StatCard } from '../components/StatCard';
import { Card } from '../components/Card';
import { CheckInCard } from '../components/CheckInCard';
import { SundialCompassCard } from '../components/SundialCompassCard';
import { DailyZenPoster, POSTER_STYLES } from '../components/DailyZenPoster';
import { HungerRescueModal } from '../components/HungerRescueModal';
import { WellnessCard } from '../components/WellnessCard';
import { RhythmCoachCard } from '../components/RhythmCoachCard';
import type { CoachActionType } from '../utils/rhythmCoach';
import { ShichenNavigatorCard } from '../components/ShichenNavigatorCard';
import type { ShichenActionType } from '../utils/shichenNavigator';
import { VitalityTransmutationModal } from '../components/VitalityTransmutationModal';
import { StillMind7DayModal } from '../components/StillMind7DayModal';
import { BreathworkNapModal, type BreathworkNapTab } from '../components/BreathworkNapModal';
import type { BreathworkProtocolId } from '../utils/breathworkStudio';
import { AudioGuideLibraryModal } from '../components/AudioGuideLibraryModal';
import type { MokugyoTempoId, ScriptureId } from '../utils/meditationScriptures';
import { getCourseLessonForProgress } from '../utils/fourteenDayCourse';
import {
  ATHLETE_PHASE_CATALOG,
  computeAthleteCampStreak,
  computeAthleteCountdown,
  getAthletePhaseMeta,
  toZhHantAthleteRhythmText,
} from '../utils/athleteRhythm';
import { isVitalityResetAllowed } from '../utils/vitalityReset';
import * as Haptics from 'expo-haptics';
import { responsiveSize, fs, rs, vs, responsive } from '../theme/responsive';
import { computePilgrimageProgress } from '../utils/pilgrimage';
import { isProPosterStyle, resolveEffectivePosterStyle } from '../utils/proCatalog';
import { addLocalDays, getLocalDateString, isChineseLanguage } from '../utils/date';
import { getPhysiologicalTimelineProgress } from '../utils/physiologicalTimeline';
import { captureRef } from 'react-native-view-shot';
import { shareAsync, isAvailableAsync } from 'expo-sharing';
import { useNavigation } from '@react-navigation/native';
import type { AppNavigationProp } from '../navigation/types';
import { useResponsiveLayout } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';

const HOME_STAT_COLORS = {
  days: ['#265947', '#3D7B65'] as const,
  streak: ['#C68B33', '#9F6D22'] as const,
  calories: ['#3B7A57', '#2D6044'] as const,
  meals: ['#3E6B89', '#2C5069'] as const,
  abstinence: ['#6D4C7D', '#523860'] as const,
  hours: ['#8A6D3B', '#6B532C'] as const,
};

export const HomeScreen: React.FC = React.memo(() => {
  const rl = useResponsiveLayout();
  const {
    t,
    stats,
    todayWater,
    todayCalories,
    activeFasting,
    addPractice,
    settings,
    updateSettings,
    addWater,
    undoLastTodayWater,
    refreshStats,
    syncAppleHealth,
    hasCheckedToday,
    todayCheckIn,
    colors,
    isDarkMode,
    language,
    dailyRating,
    dailyTasks,
    growthProfile,
    recordShareAction,
    isLiteUnlocked,
    openProStore,
    stillMindProgress,
  } = useApp();

  const navigation = useNavigation<AppNavigationProp>();
  const insets = useSafeAreaInsets();
  const isZh = isChineseLanguage(language);
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const shareCardRef = useRef<View>(null);
  const sharingRef = useRef(false);
  const savingGoalRef = useRef(false);
  const refreshingRef = useRef(false);
  const [showSharePreview, setShowSharePreview] = useState(false);
  const [showShareCardModal, setShowShareCardModal] = useState(false);
  const [showCalorieModal, setShowCalorieModal] = useState(false);
  const [showAllHomeCards, setShowAllHomeCards] = useState(false);
  const focusModeEnabled = settings.homeFocusMode !== false;
  const [calorieInput, setCalorieInput] = useState(settings.dailyCalorieGoal.toString());
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [waterInput, setWaterInput] = useState('2000');
  const [showHungerRescueModal, setShowHungerRescueModal] = useState(false);
  const [showVitalityModal, setShowVitalityModal] = useState(false);
  const [showStillMindModal, setShowStillMindModal] = useState(false);
  const [showBreathworkModal, setShowBreathworkModal] = useState(false);
  const [breathworkInitialTab, setBreathworkInitialTab] = useState<BreathworkNapTab>('breathwork');
  const [breathworkInitialProtocol, setBreathworkInitialProtocol] = useState<BreathworkProtocolId>('dao_408');
  const [showAudioGuideModal, setShowAudioGuideModal] = useState(false);
  const [courseExpanded, setCourseExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearModalSwapTimer(modalSwapTimerRef);
      if (shareTimerRef.current) {
        clearTimeout(shareTimerRef.current);
        shareTimerRef.current = null;
      }
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    void Haptics.selectionAsync().catch(() => {});
    try {
      await refreshStats();
      if (settings.appleHealthEnabled) {
        await syncAppleHealth();
      }
    } catch {
      /* ignore transient refresh errors */
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  };
  const courseLesson = useMemo(
    () =>
      getCourseLessonForProgress(
        stats.completedDays,
        stats.currentStreak,
        settings.onboardingPersona === 'secular_modern' ? 'secular' : 'zen',
        language
      ),
    [stats.completedDays, stats.currentStreak, settings.onboardingPersona, language]
  );

  const handleAddWater = async (amount: number = 250, drinkType: 'water' | 'tea' | 'coffee' | 'electrolyte' = 'water') => {
    const goal = settings.dailyWaterGoal || 2000;
    if (todayWater < goal && todayWater + amount >= goal) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    try {
      await addWater(amount, drinkType);
    } catch {
      /* ignore storage errors */
    }
  };

  const handleSaveCalorieGoal = async () => {
    if (savingGoalRef.current) return;
    savingGoalRef.current = true;
    try {
      const parsed = Number(calorieInput.trim());
      const newGoal = Number.isInteger(parsed) ? parsed : Number.NaN;
      if (Number.isFinite(newGoal) && newGoal >= 500 && newGoal <= 10000) {
        await updateSettings({ dailyCalorieGoal: newGoal });
        if (!isMountedRef.current) return;
        setShowCalorieModal(false);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Alert.alert(
          isHant ? '無效的數值' : isZh ? '无效的数值' : tx(language, "Invalid Value"),
          isHant ? '請輸入500-10000之間的數值' : isZh ? '请输入500-10000之间的数值' : tx(language, "Please enter a value between 500 and 10000")
        );
      }
    } catch {
      /* ignore storage errors */
    } finally {
      savingGoalRef.current = false;
    }
  };

  const openCalorieModal = () => {
    setCalorieInput(settings.dailyCalorieGoal.toString());
    setShowCalorieModal(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const handleSaveWaterGoal = async () => {
    if (savingGoalRef.current) return;
    savingGoalRef.current = true;
    try {
      const parsed = Number(waterInput.trim());
      const newGoal = Number.isInteger(parsed) ? parsed : Number.NaN;
      if (Number.isFinite(newGoal) && newGoal >= 500 && newGoal <= 3000) {
        await updateSettings({ dailyWaterGoal: newGoal });
        if (!isMountedRef.current) return;
        setShowWaterModal(false);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Alert.alert(
          isHant ? '無效的數值' : isZh ? '无效的数值' : tx(language, "Invalid Value"),
          isHant ? '請輸入500-3000之間的數值' : isZh ? '请输入500-3000之间的数值' : tx(language, "Please enter a value between 500 and 3000")
        );
      }
    } catch {
      /* ignore storage errors */
    } finally {
      savingGoalRef.current = false;
    }
  };

  const openWaterModal = () => {
    setWaterInput(settings.dailyWaterGoal?.toString() || '2000');
    setShowWaterModal(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  // Get current water goal
  const getWaterGoal = () => settings.dailyWaterGoal || 2000;
  const pendingDailyTasks = dailyTasks.filter((task) => !task.completed);
  const nextDailyTask = pendingDailyTasks[0];

  const handleShare = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    // Web platform: show preview modal
    if (Platform.OS === 'web') {
      setShowSharePreview(true);
      return;
    }

    // Native platforms: show share card modal
    setShowShareCardModal(true);
  };

  const handleNativeShare = async () => {
    if (sharingRef.current) return;
    sharingRef.current = true;
    const getMessage = () => {
      let message = '';
      if (hasCheckedToday && todayCheckIn?.completed) {
        message = t.shareMessage1
          .replace('{{streak}}', stats.currentStreak.toString())
          .replace('{{days}}', stats.completedDays.toString())
          .replace('{{calories}}', stats.totalCaloriesSaved.toString());
      } else {
        message = t.shareMessage2.replace('{{days}}', stats.completedDays.toString());
      }
      if (stats.totalSingleFastingSessions > 0) {
        const fastingText = isHant
          ? `\n\n⏰ 單次禁食：${stats.totalSingleFastingSessions}次，${stats.totalSingleFastingMinutes}分鐘`
          : isZh
          ? `\n\n⏰ 单次禁食：${stats.totalSingleFastingSessions}次，${stats.totalSingleFastingMinutes}分钟`
          : isEs
          ? `\n\n⏰ Ayuno único: ${stats.totalSingleFastingSessions} sesiones, ${stats.totalSingleFastingMinutes} minutos`
          : txf(language, "\n\n⏰ Single Fasting: {0} sessions, {1} minutes", stats.totalSingleFastingSessions, stats.totalSingleFastingMinutes);
        message += fastingText;
      }
      return message;
    };
    const shareMessage = `🔥 ${getMessage()}`;
    try {
      await new Promise<void>((resolve) => {
        if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
        shareTimerRef.current = setTimeout(() => {
          shareTimerRef.current = null;
          resolve();
        }, 300);
      });
      if (!isMountedRef.current) return;
      const uri = await captureRef(shareCardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (!isMountedRef.current) return;
      const sharingAvailable = uri ? await isAvailableAsync() : false;
      if (!isMountedRef.current) return;
      if (uri && sharingAvailable) {
        await shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: isZh ? '分享成就' : isEs ? 'Compartir logro' : tx(language, "Share Achievement"),
        });
        await recordShareAction('daily').catch(() => {});
      } else {
        const res = await Share.share({ message: shareMessage });
        if (res.action !== Share.dismissedAction) {
          await recordShareAction('daily').catch(() => {});
        }
      }
    } catch {
      if (!isMountedRef.current) return;
      try {
        const res = await Share.share({ message: shareMessage });
        if (res.action !== Share.dismissedAction) {
          await recordShareAction('daily').catch(() => {});
        }
      } catch {
        // user dismissed share sheet
      }
    } finally {
      if (isMountedRef.current) {
        setShowShareCardModal(false);
      }
      sharingRef.current = false;
    }
  };

  const handleDownloadImage = async () => {
    // For web: use html2canvas to capture and share/download
    const element = document.getElementById('share-card-preview');
    if (element) {
      try {
        const { default: html2canvas } = await import('html2canvas');
        const canvas = await html2canvas(element, {
          backgroundColor: null,
          scale: 2,
          useCORS: true,
        });

        // Convert canvas to blob
        canvas.toBlob(async (blob) => {
          if (blob) {
            // Try Web Share API first (mobile devices)
            if (navigator.share && navigator.canShare) {
              const fileName = isHant ? '過午不食-成就.png' : isZh ? '过午不食-成就.png' : tx(language, "guowu-fasting-card.png");
              const file = new File([blob], fileName, { type: 'image/png' });
              const shareData = {
                title: isHant ? '過午不食' : isZh ? '过午不食' : tx(language, "Fasting"),
                text: isHant
                  ? `我已經堅持過午不食${stats.currentStreak}天，節省做飯和用餐時間各${stats.completedDays}小時！`
                  : isZh
                  ? `我已经坚持过午不食${stats.currentStreak}天，节省做饭和用餐时间各${stats.completedDays}小时！`
                  : txf(language, "I've been fasting for {0} days, saved {1}h cooking and eating time!", stats.currentStreak, stats.completedDays),
                files: [file],
              };

              try {
                if (navigator.canShare(shareData)) {
                  await navigator.share(shareData);
                  await recordShareAction('daily').catch(() => {});
                  if (isMountedRef.current) setShowSharePreview(false);
                  return;
                }
              } catch (err: unknown) {
                // Share was cancelled or failed, fall through to download
                if (err instanceof Error && err.name !== 'AbortError') {
                  if (__DEV__) {
                    console.log('Share failed:', err);
                  }
                }
              }
            }

            // Fallback: download the image
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = isHant ? '過午不食-成就.png' : isZh ? '过午不食-成就.png' : tx(language, "guowu-fasting-card.png");
            link.href = url;
            link.click();
            setTimeout(() => {
              try {
                URL.revokeObjectURL(url);
              } catch {}
            }, 1000);
            await recordShareAction('daily').catch(() => {});
            if (isMountedRef.current) setShowSharePreview(false);
          }
        }, 'image/png');
      } catch (err) {
        if (__DEV__) console.error('Failed to generate image:', err);
        alert(isHant ? '請截圖保存' : isZh ? '请截图保存' : tx(language, "Please take a screenshot to save"));
      }
    }
  };

  // 获取火焰emoji，根据连胜天数和宽限期状态变化
  const getFlameEmoji = () => {
    // 如果处于宽限期，显示冰冻火苗
    if (stats.streakInGracePeriod) {
      if (stats.currentStreak >= 30) return '🧊🔥🔥';
      if (stats.currentStreak >= 14) return '🧊🔥';
      if (stats.currentStreak >= 7) return '🧊';
      return '🥶';
    }
    // 正常状态
    if (stats.currentStreak >= 30) return '🔥🔥🔥';
    if (stats.currentStreak >= 14) return '🔥🔥';
    if (stats.currentStreak >= 7) return '🔥';
    if (stats.currentStreak >= 3) return '✨';
    return '💪';
  };

  const renderShareCard = () => (
    <DailyZenPoster
      stats={stats}
      language={language}
      selectedStampId={settings.selectedStampId}
      posterStyle={resolveEffectivePosterStyle(settings.posterStyle || 'xuan_paper', isLiteUnlocked)}
    />
  );

  const pilgrimage = useMemo(
    () => computePilgrimageProgress(stats, settings.selectedPilgrimageRouteId),
    [stats, settings.selectedPilgrimageRouteId]
  );

  // 响应式样式
  const styles = useMemo(() => createResponsiveStyles(), []);

  const currentHomeHandlers = {
    openFastingTab: () => navigation.navigate('Fasting'),
    openZenPoster: () => handleShare(),
    openHungerRescue: () => setShowHungerRescueModal(true),
    openQiZhengTab: () => navigation.navigate('QiZheng'),
    launchShichenAction: (actionType: ShichenActionType) => {
      if (actionType === 'water') {
        void handleAddWater(250, 'water');
      } else if (actionType === 'breath_423') {
        setBreathworkInitialProtocol('office_423');
        setBreathworkInitialTab('breathwork');
        setShowBreathworkModal(true);
      } else if (actionType === 'breath_408') {
        setBreathworkInitialProtocol('dao_408');
        setBreathworkInitialTab('breathwork');
        setShowBreathworkModal(true);
      } else if (actionType === 'meditation') {
        navigation.navigate('Meditation');
      } else if (actionType === 'listening') {
        navigation.navigate('BedtimeListening');
      } else {
        navigation.navigate('Fasting');
      }
    },
    handleRhythmCoachAction: (actionType: CoachActionType) => {
      if (actionType === 'vitality_reset') {
        setShowVitalityModal(true);
      } else if (actionType === 'still_mind') {
        setShowStillMindModal(true);
      } else if (actionType === 'hunger_rescue') {
        setShowHungerRescueModal(true);
      } else if (actionType === 'meditation') {
        navigation.navigate('Meditation');
      } else if (actionType === 'fasting_timer') {
        navigation.navigate('Fasting');
      } else {
        navigation.navigate('Fasting');
      }
    },
    closeHungerRescue: () => setShowHungerRescueModal(false),
    closeVitalityModal: () => setShowVitalityModal(false),
    openStillMindFromVitality: () => {
      setShowVitalityModal(false);
      scheduleModalSwap(modalSwapTimerRef, () => setShowStillMindModal(true));
    },
    startMeditationFromVitality: (
      durationMin: number,
      scriptureOverride?: { scriptureId: ScriptureId; mokugyoTempo: MokugyoTempoId }
    ) => {
      setShowVitalityModal(false);
      navigation.navigate('Meditation', {
        launchMode: 'vitality_transmutation',
        durationMin,
        scriptureId: scriptureOverride?.scriptureId,
        mokugyoTempo: scriptureOverride?.mokugyoTempo,
        autoStart: true,
        launchToken: Date.now(),
      });
    },
    startEarOrganFromVitality: () => {
      setShowVitalityModal(false);
      navigation.navigate('Meditation', {
        launchMode: 'ear_organ_perfect',
        durationMin: 15,
        autoStart: true,
        launchToken: Date.now(),
      });
    },
    closeStillMindModal: () => setShowStillMindModal(false),
    closeBreathworkModal: () => setShowBreathworkModal(false),
    completeBreathworkSession: (minutes: number) => {
      void addPractice('meditation', minutes, 'cross_leg');
    },
    closeAudioGuideModal: () => setShowAudioGuideModal(false),
  };
  const latestHomeHandlersRef = useRef(currentHomeHandlers);
  latestHomeHandlersRef.current = currentHomeHandlers;

  const stableHomeHandlers = useMemo(
    () => ({
      openFastingTab: () => latestHomeHandlersRef.current.openFastingTab(),
      openZenPoster: () => latestHomeHandlersRef.current.openZenPoster(),
      openHungerRescue: () => latestHomeHandlersRef.current.openHungerRescue(),
      openQiZhengTab: () => latestHomeHandlersRef.current.openQiZhengTab(),
      launchShichenAction: (actionType: ShichenActionType) =>
        latestHomeHandlersRef.current.launchShichenAction(actionType),
      handleRhythmCoachAction: (actionType: CoachActionType) =>
        latestHomeHandlersRef.current.handleRhythmCoachAction(actionType),
      closeHungerRescue: () => latestHomeHandlersRef.current.closeHungerRescue(),
      closeVitalityModal: () => latestHomeHandlersRef.current.closeVitalityModal(),
      openStillMindFromVitality: () => latestHomeHandlersRef.current.openStillMindFromVitality(),
      startMeditationFromVitality: (
        durationMin: number,
        scriptureOverride?: { scriptureId: ScriptureId; mokugyoTempo: MokugyoTempoId }
      ) =>
        latestHomeHandlersRef.current.startMeditationFromVitality(durationMin, scriptureOverride),
      startEarOrganFromVitality: () => latestHomeHandlersRef.current.startEarOrganFromVitality(),
      closeStillMindModal: () => latestHomeHandlersRef.current.closeStillMindModal(),
      closeBreathworkModal: () => latestHomeHandlersRef.current.closeBreathworkModal(),
      completeBreathworkSession: (minutes: number) =>
        latestHomeHandlersRef.current.completeBreathworkSession(minutes),
      closeAudioGuideModal: () => latestHomeHandlersRef.current.closeAudioGuideModal(),
    }),
    []
  );

  const primaryColumnContent = (
    <>
      <SundialCompassCard
        onOpenFastingTimer={stableHomeHandlers.openFastingTab}
        onOpenZenPoster={stableHomeHandlers.openZenPoster}
        onOpenHungerRescue={stableHomeHandlers.openHungerRescue}
        onOpenQiZheng={stableHomeHandlers.openQiZhengTab}
      />

      {/* Quick Action Capsule Strip */}
      <View
        style={{
          flexDirection: 'row',
          gap: rs(8),
          marginBottom: vs(10),
        }}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${isHant ? '飲水' : isZh ? '饮水' : isEs ? 'Agua' : tx(language, "Water")} +250ml`}
          style={{
            flex: 1,
            backgroundColor: colors.card,
            borderRadius: rs(14),
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: vs(9),
            alignItems: 'center',
          }}
          activeOpacity={0.8}
          onPress={() => {
            void handleAddWater(250, 'water');
          }}
        >
          <Text
            style={{ fontSize: fs(13), fontWeight: '800', color: colors.info }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            💧 +250
          </Text>
          <Text
            style={{ fontSize: fs(10), color: colors.textSecondary, marginTop: vs(1) }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            {todayWater > 0 ? `${todayWater}ml` : isHant ? '飲水' : isZh ? '饮水' : isEs ? 'Agua' : tx(language, "Water")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isHant ? '記一餐' : isZh ? '记一餐' : isEs ? 'Comida' : tx(language, "Meal")}
          style={{
            flex: 1,
            backgroundColor: colors.card,
            borderRadius: rs(14),
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: vs(9),
            paddingHorizontal: rs(4),
            alignItems: 'center',
          }}
          activeOpacity={0.8}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            navigation.navigate('Meals');
          }}
        >
          <Text
            style={{ fontSize: fs(13), fontWeight: '800', color: colors.primary }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            🍽️ {isHant ? '記一餐' : isZh ? '记一餐' : isEs ? 'Comida' : tx(language, "Meal")}
          </Text>
          <Text
            style={{ fontSize: fs(10), color: colors.textSecondary, marginTop: vs(1) }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            {todayCalories > 0 ? `${todayCalories}kcal` : isHant ? '3秒快記' : isZh ? '3秒快记' : isEs ? 'Rápido' : tx(language, "Quick Log")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            isHant
              ? `吐納呼吸 ${settings.lifestyleMode === 'leisure' ? '4-0-8' : '4-2-3'}`
              : isZh
              ? `吐纳呼吸 ${settings.lifestyleMode === 'leisure' ? '4-0-8' : '4-2-3'}`
              : `${isEs ? 'Respirar' : tx(language, 'Breath')} ${settings.lifestyleMode === 'leisure' ? '4-0-8' : '4-2-3'}`
          }
          style={{
            flex: 1,
            backgroundColor: colors.card,
            borderRadius: rs(14),
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: vs(9),
            paddingHorizontal: rs(4),
            alignItems: 'center',
          }}
          activeOpacity={0.8}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setBreathworkInitialProtocol(settings.lifestyleMode === 'leisure' ? 'dao_408' : 'office_423');
            setBreathworkInitialTab('breathwork');
            setShowBreathworkModal(true);
          }}
        >
          <Text
            style={{ fontSize: fs(13), fontWeight: '800', color: colors.success }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            🌬️ {isHant ? '吐納呼吸' : isZh ? '吐纳呼吸' : isEs ? 'Respirar' : tx(language, 'Breath')}
          </Text>
          <Text
            style={{ fontSize: fs(10), color: colors.textSecondary, marginTop: vs(1) }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            {isHant
              ? settings.lifestyleMode === 'leisure'
                ? '4-0-8 靜心'
                : '4-2-3 養神'
              : isZh
              ? settings.lifestyleMode === 'leisure'
                ? '4-0-8 静心'
                : '4-2-3 养神'
              : settings.lifestyleMode === 'leisure'
              ? '4-0-8'
              : '4-2-3'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isZh ? '洞察' : isEs ? 'Datos' : tx(language, "Insights")}
          style={{
            flex: 1,
            backgroundColor: colors.card,
            borderRadius: rs(14),
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: vs(9),
            paddingHorizontal: rs(4),
            alignItems: 'center',
          }}
          activeOpacity={0.8}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            navigation.navigate('Stats');
          }}
        >
          <Text
            style={{ fontSize: fs(13), fontWeight: '800', color: colors.text }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            📊 {isZh ? '洞察' : isEs ? 'Datos' : tx(language, "Insights")}
          </Text>
          <Text
            style={{ fontSize: fs(10), color: colors.textSecondary, marginTop: vs(1) }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            {isHant ? `${stats.currentStreak}天連勝` : isZh ? `${stats.currentStreak}天连胜` : txf(language, "{0}d Streak", stats.currentStreak)}
          </Text>
        </TouchableOpacity>
      </View>

      <ShichenNavigatorCard
        onLaunchAction={stableHomeHandlers.launchShichenAction}
      />

      {/* Live Physiological Milestone Pill */}
      {(() => {
        if (activeFasting) {
          const rawElapsedHrs = Number.isFinite(activeFasting.startTime)
            ? (Date.now() - activeFasting.startTime) / (1000 * 60 * 60)
            : 0;
          const elapsedHrs = Number.isFinite(rawElapsedHrs) ? Math.max(0, rawElapsedHrs) : 0;
          const progress = getPhysiologicalTimelineProgress(elapsedHrs);
          return (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                isZh
                  ? `${progress.activeNode.titleZh} (${elapsedHrs.toFixed(1)}h)`
                  : isEs
                  ? `${progress.activeNode.titleEs} (${elapsedHrs.toFixed(1)}h)`
                  : `${tx(language, progress.activeNode.titleEn)} (${elapsedHrs.toFixed(1)}h)`
              }
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: safeHexAlpha(colors.primary, '14'),
                borderRadius: rs(12),
                borderWidth: 1,
                borderColor: safeHexAlpha(colors.primary, '36'),
                paddingHorizontal: rs(12),
                paddingVertical: vs(8),
                marginBottom: vs(10),
              }}
              activeOpacity={0.8}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                navigation.navigate('Fasting');
              }}
            >
              <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.primary, flex: 1 }} numberOfLines={1}>
                {progress.activeNode.icon}{' '}
                {isZh
                  ? `${progress.activeNode.titleZh} (${elapsedHrs.toFixed(1)}h)`
                  : isEs
                  ? `${progress.activeNode.titleEs} (${elapsedHrs.toFixed(1)}h)`
                  : `${tx(language, progress.activeNode.titleEn)} (${elapsedHrs.toFixed(1)}h)`}
              </Text>
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
                {progress.nextNode
                  ? isZh
                    ? `距 ${progress.nextNode.id} ${progress.hoursToNext}h${progress.minutesToNext}m ›`
                    : txf(language, "{0} in {1}h{2}m ›", progress.nextNode.id, progress.hoursToNext, progress.minutesToNext)
                  : isZh
                  ? '16h 自噬中 ›'
                  : '16h+ ›'}
              </Text>
            </TouchableOpacity>
          );
        }
        return null;
      })()}

      {settings.athleteMode && (() => {
        const todayStr = getLocalDateString();
        const campCountdown = computeAthleteCountdown(settings.athleteEventDate, todayStr);
        const campStreak = computeAthleteCampStreak(settings.athleteCampCheckIns, todayStr);
        const campCheckedToday = Boolean(settings.athleteCampCheckIns?.[todayStr]);
        const maleAllowed = isVitalityResetAllowed(settings.vitalityProfile);
        const activeMeta = getAthletePhaseMeta(settings.athleteDayPhase);
        const zhAthlete = (s: string) => (isHant ? toZhHantAthleteRhythmText(s) : s);

        return (
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: rs(16),
              padding: rs(12),
              marginBottom: vs(12),
              borderWidth: 1,
              borderColor: safeHexAlpha(colors.primary, '36'),
            }}
          >
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: vs(8), gap: rs(6) }}>
              <Text style={{ flex: 1, flexShrink: 1, fontSize: fs(12), fontWeight: '800', color: colors.primary }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                {isHant ? '🏆 職業運動員 · 封訓專業模式' : isZh ? '🏆 职业运动员 · 封训专业模式' : isEs ? '🏆 Modo Atleta Pro' : tx(language, "🏆 Pro Athlete · Fight Camp")}
              </Text>
              <Text style={{ flexShrink: 1, fontSize: fs(11), fontWeight: '700', color: colors.warning }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                {isZh ? zhAthlete(campCountdown.badgeZh) : isEs ? campCountdown.badgeEs : tx(language, campCountdown.badgeEn)}
              </Text>
            </View>

            <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6) }}>
              {ATHLETE_PHASE_CATALOG.map((p) => {
                const active = (settings.athleteDayPhase || 'training') === p.id;
                const phaseLabel = isZh ? zhAthlete(p.shortZh) : isEs ? p.shortEs : tx(language, p.shortEn);
                return (
                  <TouchableOpacity
                    key={p.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={phaseLabel}
                    style={{
                      flex: 1,
                      paddingVertical: vs(7),
                      borderRadius: rs(10),
                      borderWidth: 1,
                      borderColor: active ? p.badgeColor : colors.border,
                      backgroundColor: active ? safeHexAlpha(p.badgeColor, '18') : colors.backgroundSecondary,
                      alignItems: 'center',
                    }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      void updateSettings({ athleteDayPhase: p.id }).catch(() => {});
                    }}
                  >
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: active ? p.badgeColor : colors.text }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                      {p.icon} {phaseLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: vs(8),
                gap: rs(6),
              }}
            >
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
                {isHant ? '賽期倒計時：' : isZh ? '赛期倒计时：' : isEs ? 'Meta evento:' : tx(language, "Event Countdown:")}
              </Text>
              <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(5) }}>
                {[7, 14, 30].map((d) => {
                  const targetDate = addLocalDays(todayStr, d);
                  const active = settings.athleteEventDate === targetDate;
                  return (
                    <TouchableOpacity
                      key={d}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${d}d`}
                      style={{
                        paddingHorizontal: rs(8),
                        paddingVertical: vs(3),
                        borderRadius: rs(7),
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                      }}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        void updateSettings({
                          athleteEventDate: targetDate,
                          athleteDayPhase: d <= 14 ? 'pre_game' : 'training',
                        }).catch(() => {});
                      }}
                    >
                      <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: active ? colors.primary : colors.text }}>
                        {d}d
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                {settings.athleteEventDate ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? '清除日期' : tx(language, 'Clear')}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    style={{
                      paddingHorizontal: rs(7),
                      paddingVertical: vs(3),
                      borderRadius: rs(7),
                      backgroundColor: colors.backgroundSecondary,
                    }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      void updateSettings({ athleteEventDate: undefined }).catch(() => {});
                    }}
                  >
                    <Text style={{ fontSize: fs(10.5), color: colors.textLight }}>✕</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View
              style={{
                marginTop: vs(8),
                padding: rs(9),
                borderRadius: rs(10),
                backgroundColor: colors.backgroundSecondary,
                gap: vs(4),
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, lineHeight: fs(16) }}>
                🛡️ {isZh ? zhAthlete(campCountdown.restraintRuleZh) : isEs ? campCountdown.restraintRuleEs : tx(language, campCountdown.restraintRuleEn)}
              </Text>
              <Text style={{ fontSize: fs(11), color: colors.textSecondary, lineHeight: fs(15) }}>
                {isZh ? zhAthlete(activeMeta.fuelingZh) : isEs ? activeMeta.fuelingEs : tx(language, activeMeta.fuelingEn)}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: rs(8), marginTop: vs(8) }}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ checked: campCheckedToday }}
                accessibilityLabel={
                  isHant ? '賽前禁慾蓄能打卡' : isZh ? '赛前禁欲蓄能打卡' : isEs ? 'Registrar Disciplina' : txf(language, "🛡️ Log Camp Discipline ({0}d)", campStreak)
                }
                style={{
                  flex: 1,
                  paddingVertical: vs(8),
                  paddingHorizontal: rs(10),
                  borderRadius: rs(10),
                  backgroundColor: campCheckedToday ? safeHexAlpha(colors.success, '18', '#2E7D32') : colors.primary,
                  borderWidth: campCheckedToday ? 1 : 0,
                  borderColor: colors.success,
                  alignItems: 'center',
                }}
                onPress={() => {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                  void updateSettings({
                    athleteCampCheckIns: {
                      ...(settings.athleteCampCheckIns || {}),
                      [todayStr]: true,
                    },
                  }).catch(() => {});
                }}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  style={{
                    fontSize: fs(11.5),
                    fontWeight: '800',
                    color: campCheckedToday ? colors.success : '#FFFFFF',
                  }}
                >
                  {campCheckedToday
                    ? isHant ? `✓ 今日賽前禁慾蓄能已打卡 · 連守 ${campStreak} 天` : isZh ? `✓ 今日赛前禁欲蓄能已打卡 · 连守 ${campStreak} 天` : isEs ? `✓ Campamento OK · ${campStreak}d` : txf(language, "✓ Conserved Today · {0}d", campStreak)
                    : isHant ? `🛡️ 賽前禁慾蓄能打卡 (${campStreak}d)` : isZh ? `🛡️ 赛前禁欲蓄能打卡 (${campStreak}d)` : isEs ? `🛡️ Registrar Disciplina (${campStreak}d)` : txf(language, "🛡️ Log Camp Discipline ({0}d)", campStreak)}
                </Text>
              </TouchableOpacity>
              {maleAllowed ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '煉精化氣' : isZh ? '炼精化气' : isEs ? 'Vitalidad' : tx(language, "🌅 Vitality Reset")}
                  style={{
                    paddingVertical: vs(8),
                    paddingHorizontal: rs(10),
                    borderRadius: rs(10),
                    borderWidth: 1,
                    borderColor: safeHexAlpha(colors.primary, '55'),
                    backgroundColor: safeHexAlpha(colors.primary, '12'),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowVitalityModal(true);
                  }}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}
                  >
                    {isHant ? '🌅 煉精化氣' : isZh ? '🌅 炼精化气' : isEs ? '🌅 Vitalidad' : tx(language, "🌅 Vitality Reset")}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '女性禁用化氣' : isZh ? '女性禁用化气' : isEs ? 'Desactivado' : tx(language, "⛔ Disabled · Safe")}
                  style={{
                    paddingVertical: vs(8),
                    paddingHorizontal: rs(10),
                    borderRadius: rs(10),
                    borderWidth: 1.5,
                    borderColor: '#D94B72',
                    backgroundColor: isDarkMode ? '#3A1925' : '#FFF0F4',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowVitalityModal(true);
                  }}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    style={{ fontSize: fs(11.5), fontWeight: '800', color: isDarkMode ? '#FFD1DF' : '#B02A50' }}
                  >
                    {isHant ? '⛔ 女性禁用化氣' : isZh ? '⛔ 女性禁用化气' : isEs ? '⛔ Desactivado' : tx(language, "⛔ Disabled · Safe")}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      })()}

      <CheckInCard />
    </>
  );

  const secondaryColumnContent = (
    <>
      <RhythmCoachCard
        onAction={stableHomeHandlers.handleRhythmCoachAction}
      />

      <WellnessCard />

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={
          isHant
            ? `🪷 一念代萬念 · 7 日「一念不生」免費 (Day ${stillMindProgress.currentDay}/7)`
            : isZh
            ? `🪷 一念代万念 · 7 日「一念不生」免费 (Day ${stillMindProgress.currentDay}/7)`
            : isEs
            ? `🪷 MENTE SERENA 7D · GRATIS (Día ${stillMindProgress.currentDay}/7)`
            : txf(language, "🪷 ONE-ANCHOR STILL MIND · FREE (Day {0}/7)", stillMindProgress.currentDay)
        }
        style={{
          backgroundColor: colors.card,
          borderRadius: rs(14),
          paddingVertical: vs(10),
          paddingHorizontal: rs(14),
          marginBottom: vs(12),
          borderWidth: 1,
          borderColor: safeHexAlpha(colors.success, '44', '#2E7D32'),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: rs(8),
        }}
        activeOpacity={0.85}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          setShowStillMindModal(true);
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.success }}>
            {isHant
              ? `🪷 一念代萬念 · 7 日「一念不生」免費 (Day ${stillMindProgress.currentDay}/7)`
              : isZh
              ? `🪷 一念代万念 · 7 日「一念不生」免费 (Day ${stillMindProgress.currentDay}/7)`
              : isEs
              ? `🪷 MENTE SERENA 7D · GRATIS (Día ${stillMindProgress.currentDay}/7)`
              : txf(language, "🪷 ONE-ANCHOR STILL MIND · FREE (Day {0}/7)", stillMindProgress.currentDay)}
          </Text>
          <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.text, marginTop: vs(2) }} numberOfLines={1}>
            {isHant
              ? `貪嗔痴慢疑起 → 念「阿彌陀佛」 · 今日覺察 ${stillMindProgress.todayCaught} 次`
              : isZh
              ? `贪嗔痴慢疑起 → 念「阿弥陀佛」 · 今日觉察 ${stillMindProgress.todayCaught} 次`
              : isEs
              ? 'Sustituye impulsos al instante · Toca aquí'
              : txf(language, "Catch & swap urges fast · {0} caught today", stillMindProgress.todayCaught)}
          </Text>
        </View>
        <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.success }}>
          {stillMindProgress.todayDone ? '✓' : '›'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: courseExpanded }}
        accessibilityLabel={courseLesson.title}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          setCourseExpanded((prev) => !prev);
        }}
        activeOpacity={0.86}
        style={[
          styles.retentionCard,
          {
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: safeHexAlpha(colors.primary, '36'),
          },
        ]}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary }}>
            {courseLesson.badgeText}
          </Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
            {courseExpanded ? (isZh ? '收起 ▴' : tx(language, "Hide ▴")) : isZh ? '原理 ▾' : tx(language, "Why ▾")}
          </Text>
        </View>
        <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.text, marginBottom: 4 }}>
          {courseLesson.title}
        </Text>
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.textSecondary }}>
          {courseLesson.action}
        </Text>
        {courseExpanded && (
          <View
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
            }}
          >
            <Text style={{ fontSize: 12, lineHeight: 18, color: colors.primary, fontWeight: '600' }}>
              {isHant ? `💡 代謝/心法原理：${courseLesson.why}` : isZh ? `💡 代谢/心法原理：${courseLesson.why}` : `💡 ${courseLesson.why}`}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={{ flexDirection: 'row', gap: rs(8), marginBottom: vs(12) }}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isZh ? '🌬️ 呼吸光球' : tx(language, "🌬️ Breath")}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setBreathworkInitialTab('breathwork');
            setShowBreathworkModal(true);
          }}
          style={{
            flex: 1,
            paddingVertical: vs(9),
            paddingHorizontal: rs(8),
            borderRadius: rs(12),
            borderWidth: 1,
            borderColor: safeHexAlpha(colors.primary, '36'),
            backgroundColor: colors.card,
            alignItems: 'center',
          }}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(12), fontWeight: '800', color: colors.primary }}>
            {isZh ? '🌬️ 呼吸光球' : tx(language, "🌬️ Breath")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isZh ? '🌙 20分小憩' : tx(language, "🌙 Power Nap")}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setBreathworkInitialTab('nap');
            setShowBreathworkModal(true);
          }}
          style={{
            flex: 1,
            paddingVertical: vs(9),
            paddingHorizontal: rs(8),
            borderRadius: rs(12),
            borderWidth: 1,
            borderColor: safeHexAlpha(colors.primary, '36'),
            backgroundColor: colors.card,
            alignItems: 'center',
          }}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(12), fontWeight: '800', color: colors.primary }}>
            {isZh ? '🌙 20分小憩' : tx(language, "🌙 Power Nap")}
          </Text>
        </TouchableOpacity>
        {isZh && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '🎧 經典導讀' : '🎧 经典导读'}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setShowAudioGuideModal(true);
            }}
            style={{
              flex: 1,
              paddingVertical: vs(9),
              paddingHorizontal: rs(8),
              borderRadius: rs(12),
              borderWidth: 1,
              borderColor: safeHexAlpha(colors.primary, '36'),
              backgroundColor: colors.card,
              alignItems: 'center',
            }}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(12), fontWeight: '800', color: colors.primary }}>
              {isHant ? '🎧 經典導讀' : '🎧 经典导读'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {isZh && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isHant ? '🌙 2000集佛道儒醫立體聲藏經閣 · 離線內置 + 同步高亮（全免費）' : '🌙 2000集佛道儒医立体声藏经阁 · 离线内置 + 同步高亮（全免费）'}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            navigation.navigate('BedtimeListening');
          }}
          activeOpacity={0.85}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: rs(8),
            paddingVertical: vs(9),
            paddingHorizontal: rs(12),
            marginBottom: vs(12),
            borderRadius: rs(12),
            borderWidth: 1,
            borderColor: safeHexAlpha(colors.primary, '38'),
            backgroundColor: safeHexAlpha(colors.primary, '0D'),
          }}
        >
          <Text numberOfLines={1} style={{ fontSize: fs(12), fontWeight: '800', color: colors.text, flex: 1 }}>
            {isHant ? '🌙 2000集佛道儒醫立體聲藏經閣 · 離線內置 + 同步高亮（全免費）' : '🌙 2000集佛道儒医立体声藏经阁 · 离线内置 + 同步高亮（全免费）'}
          </Text>
          <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary, flexShrink: 0 }}>
            {isHant ? '聆聽 ›' : '聆听 ›'}
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={isZh ? '今日修行' : isEs ? 'Práctica Diaria' : tx(language, "Daily Practice")}
        style={[styles.retentionCard, { backgroundColor: colors.card }]}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          navigation.navigate('Retention');
        }}
        activeOpacity={0.86}
      >
        <View style={styles.retentionTopRow}>
          <View style={styles.retentionTitleBlock}>
            <Text style={[styles.retentionEyebrow, { color: colors.primary }]}>
              {isZh ? '今日修行' : isEs ? 'Práctica Diaria' : tx(language, "Daily Practice")}
            </Text>
            <Text style={[styles.retentionTitle, { color: colors.text }]}>
              {isZh
                ? `Lv.${growthProfile.level} ${growthProfile.title}`
                : isEs
                ? `Nv.${growthProfile.level} Práctica`
                : txf(language, "Lv.{0} Practice", growthProfile.level)}
            </Text>
          </View>
          <View style={styles.retentionStars}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Text
                key={index}
                style={[
                  styles.retentionStar,
                  { color: index < dailyRating.stars ? '#F5B942' : colors.textTertiary },
                ]}
              >
                ★
              </Text>
            ))}
          </View>
        </View>
        <View style={[styles.retentionProgressTrack, { backgroundColor: colors.divider }]}>
          <View
            style={[
              styles.retentionProgressFill,
              {
                backgroundColor: colors.primary,
                width: `${Math.max(0, Math.min(100, Math.round((Number.isFinite(dailyRating.progress) ? dailyRating.progress : 0) * 100)))}%`,
              },
            ]}
          />
        </View>
        <View style={styles.retentionFooter}>
          <Text style={[styles.retentionHint, { color: colors.textSecondary }]}>
            {nextDailyTask
              ? isZh
                ? `下一步：${nextDailyTask.title}`
                : isEs
                ? `Siguiente: ${nextDailyTask.title}`
                : txf(language, "Next: {0}", nextDailyTask.title)
              : isHant
              ? '今日目標已全部完成'
              : isZh
              ? '今日目标已全部完成'
              : isEs
              ? 'Tareas de hoy completadas'
              : tx(language, "All daily tasks complete")}
          </Text>
          <Text style={[styles.retentionAction, { color: colors.primary }]}>
            {isZh ? '查看' : isEs ? 'Abrir' : tx(language, "Open")}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Share button */}
      {hasCheckedToday && todayCheckIn?.completed && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t.shareToMoments}
          style={[styles.shareButton, { backgroundColor: colors.primary }]}
          onPress={handleShare}
        >
          <Text style={styles.shareButtonText}>📱 {t.shareToMoments}</Text>
        </TouchableOpacity>
      )}

      {/* Streak card */}
      <View style={[styles.streakCard, { backgroundColor: colors.card }]}>
        <Text style={styles.streakEmoji}>{getFlameEmoji()}</Text>
        <Text style={[styles.streakTitle, { color: colors.textSecondary }]}>{t.currentStreak}</Text>
        <Text style={[styles.streakCount, { color: colors.primary }]}>{stats.currentStreak}</Text>
        <Text style={[styles.streakLabel, { color: colors.textSecondary }]}>{t.dayUnit}</Text>
        <Text style={[styles.gracePeriodHint, { color: colors.textTertiary }]}>{t.gracePeriodHint}</Text>
      </View>

      <View style={styles.statsRow}>
        <StatCard
          title={t.totalCompletedDays}
          value={stats.completedDays}
          unit={t.days}
          icon="📅"
          colors={HOME_STAT_COLORS.days}
        />
        <StatCard
          title={t.longestStreakLabel}
          value={stats.longestStreak}
          unit={t.days}
          icon="🏆"
          colors={HOME_STAT_COLORS.streak}
        />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          title={t.totalCaloriesSaved}
          value={stats.totalCaloriesSaved}
          unit={t.kcal}
          icon="💪"
          colors={HOME_STAT_COLORS.calories}
        />
        <StatCard
          title={t.totalMealsSkipped}
          value={stats.totalMealsSkipped}
          unit={t.mealsUnit}
          icon="🍽️"
          colors={HOME_STAT_COLORS.meals}
        />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          title={t.longestAbstinenceStreak}
          value={stats.longestAbstinenceStreak}
          unit={t.dayUnit}
          icon="🙏"
          colors={HOME_STAT_COLORS.abstinence}
        />
        <StatCard
          title={t.totalHoursSaved}
          value={stats.totalHoursSaved}
          unit={t.hoursUnit}
          icon="⏰"
          colors={HOME_STAT_COLORS.hours}
        />
      </View>

      <Card style={styles.waterCard}>
        <View style={styles.waterHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8) }}>
            <Text style={[styles.waterTitle, { color: colors.info }]}>{t.waterIntake}</Text>
            {todayWater > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '撤銷上次飲水' : isZh ? '撤销上次饮水' : tx(language, 'Undo')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  void undoLastTodayWater();
                }}
                style={{
                  paddingHorizontal: rs(7),
                  paddingVertical: vs(2),
                  borderRadius: rs(6),
                  backgroundColor: colors.backgroundSecondary,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontSize: fs(11), fontWeight: '600', color: colors.textSecondary }}>
                  ↩️ {isHant ? '撤銷' : isZh ? '撤销' : tx(language, 'Undo')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.waterAmountRow}>
            <Text style={[styles.waterAmount, { color: colors.info }]}>
              {todayWater} <Text style={styles.waterUnit}>ml</Text>
            </Text>
            <Text style={[styles.waterGoalText, { color: colors.textLight }]}> / </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '設定每日飲水目標' : isZh ? '设置每日饮水目标' : tx(language, "Set Daily Water Goal")}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={openWaterModal}
            >
              <Text style={[styles.waterGoalText, { color: colors.textLight }]}>
                {getWaterGoal()}ml ✏️
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={[styles.progressBar, { backgroundColor: colors.divider }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.info,
                width: `${(() => {
                  const safeWaterGoal = getWaterGoal() > 0 ? getWaterGoal() : 2000;
                  return Math.max(0, Math.min((todayWater / safeWaterGoal) * 100, 100));
                })()}%`,
              },
            ]}
          />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), marginTop: vs(12) }}>
          {[
            { type: 'water' as const, amount: 250, icon: '💧', zh: '清水 +250', zhHant: '清水 +250', en: 'Water +250', es: 'Agua +250' },
            { type: 'tea' as const, amount: 250, icon: '🍵', zh: '清茶 +250', zhHant: '清茶 +250', en: 'Tea +250', es: 'Té +250' },
            { type: 'coffee' as const, amount: 200, icon: '☕', zh: '黑咖 +200', zhHant: '黑咖 +200', en: 'Coffee +200', es: 'Café +200' },
            { type: 'electrolyte' as const, amount: 250, icon: '🧂', zh: '电解质 +250', zhHant: '電解質 +250', en: 'Salt +250', es: 'Sales +250' },
          ].map((item) => {
            const itemLabel = isHant ? item.zhHant : isZh ? item.zh : isEs ? item.es : tx(language, item.en);
            return (
              <TouchableOpacity
                key={item.type}
                accessibilityRole="button"
                accessibilityLabel={itemLabel}
                style={{
                  flexBasis: '48%',
                  flexGrow: 1,
                  backgroundColor: item.type === 'water' ? colors.info : colors.backgroundSecondary,
                  borderWidth: item.type === 'water' ? 0 : 1,
                  borderColor: colors.border,
                  borderRadius: responsiveSize.borderRadius.md,
                  paddingVertical: vs(10),
                  paddingHorizontal: rs(10),
                  alignItems: 'center',
                }}
                onPress={() => handleAddWater(item.amount, item.type)}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  style={{
                    fontSize: fs(13),
                    fontWeight: '700',
                    color: item.type === 'water' ? '#FFFFFF' : colors.text,
                  }}
                >
                  {item.icon} {itemLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      <Card style={styles.calorieCard}>
        <Text style={[styles.calorieTitle, { color: colors.warning }]}>{t.totalCalories}</Text>
        <View style={styles.waterAmountRow}>
          <Text style={[styles.calorieAmount, { color: colors.warning }]}>
            {todayCalories}{' '}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '修改每日卡路里目標' : isZh ? '修改每日卡路里目标' : tx(language, "Set Daily Calorie Goal")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={openCalorieModal}
          >
            <Text style={[styles.calorieGoal, { color: colors.warning }]}>
              / {settings.dailyCalorieGoal} kcal ✏️
            </Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.progressBar, { backgroundColor: colors.divider }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.warning,
                width: `${(() => {
                  const safeCalorieGoal = settings.dailyCalorieGoal > 0 ? settings.dailyCalorieGoal : 2000;
                  return Math.max(0, Math.min((todayCalories / safeCalorieGoal) * 100, 100));
                })()}%`,
              },
            ]}
          />
        </View>
      </Card>
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.card}
          />
        }
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top + (rl.isCompactHeight ? 6 : vs(10)), rl.isCompactHeight ? 12 : vs(20)),
            paddingBottom: Math.max(vs(24), insets.bottom + vs(16)),
            maxWidth: rl.contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
          },
        ]}
      >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.greeting, { color: colors.text }]}>{t.welcome}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {isZh
            ? settings.traditionalMode
              ? t.appName
              : isHant
              ? '東方節律輕斷食 · 減負又靜心'
              : '东方节律轻断食 · 减负又静心'
            : isEs
            ? settings.traditionalMode
              ? 'Tradición NoonFast · Cuerpo y Mente'
              : 'Ayuno Circadiano · Ritmo Oriental'
            : settings.traditionalMode
            ? tx(language, "NoonFast Classic Rhythm · Body & Mind")
            : tx(language, "Circadian Fasting · Eastern Rhythm")}
        </Text>
      </View>

      {rl.isDualColumn ? (
        <View style={{ flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0 }}>{primaryColumnContent}</View>
          <View style={{ flex: 1, minWidth: 0 }}>{secondaryColumnContent}</View>
        </View>
      ) : (
        <>
          {primaryColumnContent}
          {focusModeEnabled && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ expanded: showAllHomeCards }}
              accessibilityLabel={
                showAllHomeCards
                  ? isHant ? '專注' : isZh ? '专注' : tx(language, "Focus")
                  : isHant ? '展開' : isZh ? '展开' : tx(language, "More")
              }
              style={{
                backgroundColor: colors.card,
                borderRadius: rs(14),
                borderWidth: 1,
                borderColor: colors.border,
                paddingVertical: vs(10),
                paddingHorizontal: rs(14),
                marginBottom: vs(12),
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: rs(8),
              }}
              activeOpacity={0.8}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowAllHomeCards((prev) => !prev);
              }}
            >
              <Text style={{ flex: 1, flexShrink: 1, fontSize: fs(12.5), fontWeight: '700', color: colors.text }} numberOfLines={1}>
                {showAllHomeCards
                  ? isHant
                    ? '▲ 收起詳細統計、喝水與飲食進度卡片'
                    : isZh
                    ? '▲ 收起详细统计、喝水与饮食进度卡片'
                    : isEs
                    ? '▲ Ocultar tarjetas secundarias'
                    : tx(language, "▲ Collapse Detailed Metrics & Water Card")
                  : isHant
                  ? `▼ 展開更多健康卡片（飲水 ${todayWater}ml · 連勝 ${stats.currentStreak}天）`
                  : isZh
                  ? `▼ 展开更多健康卡片（饮水 ${todayWater}ml · 连胜 ${stats.currentStreak}天）`
                  : isEs
                  ? `▼ Ver más métricas (${todayWater}ml · Racha ${stats.currentStreak}d)`
                  : txf(language, "▼ More Health Metrics & Cards ({0}ml · {1}d)", todayWater, stats.currentStreak)}
              </Text>
              <Text style={{ flexShrink: 0, fontSize: fs(12), fontWeight: '800', color: colors.primary }} numberOfLines={1}>
                {showAllHomeCards
                  ? isHant ? '專注' : isZh ? '专注' : tx(language, "Focus")
                  : isHant ? '展開' : isZh ? '展开' : tx(language, "More")}
              </Text>
            </TouchableOpacity>
          )}
          {(!focusModeEnabled || showAllHomeCards) && secondaryColumnContent}
        </>
      )}

      {/* Calorie Goal Edit Modal */}
      {showCalorieModal && (
      <Modal
        visible={showCalorieModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowCalorieModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowCalorieModal(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 480), marginBottom: Math.max(0, insets.bottom) }]}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '設定每日卡路里目標' : isZh ? '设置每日卡路里目标' : tx(language, "Set Daily Calorie Goal")}
            </Text>
            <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
              {isHant ? '請輸入500-10000之間的數值' : isZh ? '请输入500-10000之间的数值' : tx(language, "Enter a value between 500 and 10000")}
            </Text>
            <TextInput
              style={[styles.calorieInput, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
              value={calorieInput}
              maxLength={6}
              onChangeText={setCalorieInput}
              keyboardType="number-pad"
              returnKeyType="done"
              placeholder="2000"
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '設定每日卡路里目標' : isZh ? '设置每日卡路里目标' : tx(language, "Set Daily Calorie Goal")}
              onSubmitEditing={() => {
                void handleSaveCalorieGoal();
              }}
              autoFocus
            />
            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                style={[styles.modalButton, styles.cancelModalButton, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowCalorieModal(false);
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>
                  {t.cancel}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '保存' : tx(language, "Save")}
                style={[styles.modalButton, styles.saveModalButton, { backgroundColor: colors.success }]}
                onPress={() => {
                  void handleSaveCalorieGoal();
                }}
              >
                <Text style={styles.saveButtonText}>
                  {isZh ? '保存' : tx(language, "Save")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {/* Water Goal Edit Modal */}
      {showWaterModal && (
      <Modal
        visible={showWaterModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowWaterModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowWaterModal(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 480), marginBottom: Math.max(0, insets.bottom) }]}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '設定每日飲水目標' : isZh ? '设置每日饮水目标' : tx(language, "Set Daily Water Goal")}
            </Text>
            <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
              {isHant ? '請輸入500-3000之間的數值' : isZh ? '请输入500-3000之间的数值' : tx(language, "Enter a value between 500 and 3000")}
            </Text>
            <TextInput
              style={[styles.calorieInput, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
              value={waterInput}
              maxLength={6}
              onChangeText={setWaterInput}
              keyboardType="number-pad"
              returnKeyType="done"
              placeholder="2000"
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '設定每日飲水目標' : isZh ? '设置每日饮水目标' : tx(language, "Set Daily Water Goal")}
              onSubmitEditing={() => {
                void handleSaveWaterGoal();
              }}
              autoFocus
            />
            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                style={[styles.modalButton, styles.cancelModalButton, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowWaterModal(false);
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>
                  {t.cancel}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '保存' : tx(language, "Save")}
                style={[styles.modalButton, styles.saveModalButton, { backgroundColor: colors.info }]}
                onPress={() => {
                  void handleSaveWaterGoal();
                }}
              >
                <Text style={styles.saveButtonText}>
                  {isZh ? '保存' : tx(language, "Save")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {/* Share Preview Modal (Web) */}
      {showSharePreview && (
      <Modal
        visible={showSharePreview}
        transparent={true}
        statusBarTranslucent
        animationType="slide"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowSharePreview(false)}
      >
        <View accessibilityViewIsModal style={[styles.sharePreviewOverlay, { paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right) }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowSharePreview(false)}
          />
          <View style={[styles.sharePreviewContent, { maxHeight: '92%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false}>
            <Text accessibilityRole="header" style={[styles.sharePreviewTitle, { color: '#FFFFFF' }]}>
              {isZh ? '分享成就' : tx(language, "Share Achievement")}
            </Text>

            {/* Share Card Preview */}
            <View id="share-card-preview" style={styles.sharePreviewCard}>
              {renderShareCard()}
            </View>

            {/* Action buttons */}
            <View style={styles.sharePreviewActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
                style={[styles.sharePreviewButton, styles.sharePreviewButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowSharePreview(false);
                }}
              >
                <Text style={[styles.sharePreviewButtonText, { color: colors.text }]}>
                  {isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '分享' : tx(language, "Share")}
                style={[styles.sharePreviewButton, styles.sharePreviewButtonDownload, { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  handleDownloadImage();
                }}
              >
                <Text style={styles.sharePreviewButtonTextDownload}>
                  📤 {isZh ? '分享' : tx(language, "Share")}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.sharePreviewHint, { color: 'rgba(255, 255, 255, 0.85)' }]}>
              {isHant ? '提示：也可以直接截圖分享' : isZh ? '提示：也可以直接截图分享' : tx(language, "Tip: You can also take a screenshot")}
            </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      {/* Share Card Modal (Native) */}
      {showShareCardModal && (
      <Modal
        visible={showShareCardModal}
        transparent={true}
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowShareCardModal(false)}
      >
        <View accessibilityViewIsModal style={[styles.shareCardModalOverlay, { paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right) }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowShareCardModal(false)}
          />
          <View
            style={[
              styles.shareCardModalContent,
              {
                maxWidth: Math.min(rl.modalMaxWidth, 500),
                maxHeight: '92%',
                width: '100%',
                alignSelf: 'center',
                marginBottom: Math.max(0, insets.bottom),
              },
            ]}
          >
            <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false} nestedScrollEnabled>
            <Text accessibilityRole="header" style={styles.shareCardModalTitle}>
              {isHant ? '每日節氣日簽' : isZh ? '每日节气日签' : tx(language, "Daily Zen Card")}
            </Text>

            {/* Share Card - visible preview only (not used for capture) */}
            <View
              style={styles.shareCardModalCard}
            >
              {renderShareCard()}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityRole="tablist"
              style={{ maxHeight: vs(38), marginBottom: vs(8) }}
              contentContainerStyle={{ gap: rs(6), paddingHorizontal: rs(4) }}
            >
              {POSTER_STYLES.map((st) => {
                const locked = !isLiteUnlocked && isProPosterStyle(st.id);
                const active = !locked && (settings.posterStyle || 'xuan_paper') === st.id;
                const styleName = isZh ? st.nameZh : isEs ? st.nameEs : tx(language, st.nameEn);
                return (
                  <TouchableOpacity
                    key={st.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active, disabled: locked }}
                    accessibilityLabel={styleName}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      if (locked) {
                        setShowShareCardModal(false);
                        const promptMsg = isHant
                          ? `切換「${st.nameZh}」等 3 套限定節氣日簽需雅致版 Lite / 全享 Pro`
                          : isZh
                          ? `切换「${st.nameZh}」等 3 套限定节气日签需雅致版 Lite / 全享 Pro`
                          : isEs
                          ? `El estilo "${st.nameEs}" requiere NoonFast Lite o Pro.`
                          : txf(language, "Unlock \"{0}\" and all Solar-Term poster styles with Lite or Pro.", tx(language, st.nameEn));
                        scheduleModalSwap(modalSwapTimerRef, () => openProStore(promptMsg, 'lite'));
                        return;
                      }
                      void updateSettings({ posterStyle: st.id }).catch(() => {});
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: rs(5),
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(6),
                      borderRadius: rs(10),
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                    }}
                  >
                    <View
                      style={{
                        width: rs(10),
                        height: rs(10),
                        borderRadius: rs(5),
                        backgroundColor: st.paperBg,
                        borderWidth: 1,
                        borderColor: st.titleColor,
                      }}
                    />
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: active ? colors.primary : colors.text }}>
                      {styleName}
                      {locked ? ' 🔒' : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {pilgrimage.unlockedStamps.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                accessibilityRole="tablist"
                style={{ maxHeight: vs(40), marginBottom: vs(10) }}
                contentContainerStyle={{ gap: rs(6), paddingHorizontal: rs(4) }}
              >
                {pilgrimage.unlockedStamps.slice(0, 8).map((stamp) => {
                  const selected = settings.selectedStampId === stamp.stampId;
                  const stampLabel = isZh ? stamp.stampTextZh : tx(language, stamp.stampTextEn);
                  const stampAccent = isDarkMode ? '#F87171' : '#B93A32';
                  return (
                    <TouchableOpacity
                      key={stamp.stampId}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      accessibilityLabel={stampLabel}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        void updateSettings({ selectedStampId: selected ? undefined : stamp.stampId }).catch(() => {});
                      }}
                      style={{
                        paddingHorizontal: rs(10),
                        paddingVertical: vs(6),
                        borderRadius: rs(10),
                        borderWidth: 1,
                        borderColor: selected ? stampAccent : colors.border,
                        backgroundColor: selected ? '#B93A3222' : colors.backgroundSecondary,
                      }}
                    >
                      <Text style={{ fontSize: fs(11), fontWeight: '700', color: selected ? stampAccent : colors.text }}>
                        🏮 {stampLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* Action buttons */}
            <View style={styles.shareCardModalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '取消' : tx(language, "Cancel")}
                style={[styles.shareCardModalButton, styles.shareCardModalButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowShareCardModal(false);
                }}
              >
                <Text
                  style={[styles.shareCardModalButtonText, { color: colors.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {isZh ? '取消' : tx(language, "Cancel")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '分享' : tx(language, "Share")}
                style={[styles.shareCardModalButton, styles.shareCardModalButtonShare, { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  void handleNativeShare();
                }}
              >
                <Text
                  style={styles.shareCardModalButtonTextShare}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  📤 {isZh ? '分享' : tx(language, "Share")}
                </Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

    </ScrollView>

    {/* Hidden Share Card for capture - rendered outside ScrollView */}
    <View
      ref={shareCardRef}
      collapsable={false}
      style={styles.hiddenShareCard}
    >
      {renderShareCard()}
    </View>

    <HungerRescueModal
      visible={showHungerRescueModal}
      onClose={stableHomeHandlers.closeHungerRescue}
    />

    <VitalityTransmutationModal
      visible={showVitalityModal}
      onClose={stableHomeHandlers.closeVitalityModal}
      onOpenStillMind={stableHomeHandlers.openStillMindFromVitality}
      onStartMeditation={stableHomeHandlers.startMeditationFromVitality}
      onStartEarOrgan={stableHomeHandlers.startEarOrganFromVitality}
    />

    <StillMind7DayModal
      visible={showStillMindModal}
      onClose={stableHomeHandlers.closeStillMindModal}
    />

    <BreathworkNapModal
      visible={showBreathworkModal}
      initialTab={breathworkInitialTab}
      initialProtocolId={breathworkInitialProtocol}
      onClose={stableHomeHandlers.closeBreathworkModal}
      onCompleteSession={stableHomeHandlers.completeBreathworkSession}
      colors={colors}
      language={language}
    />

    <AudioGuideLibraryModal
      visible={showAudioGuideModal}
      onClose={stableHomeHandlers.closeAudioGuideModal}
      colors={colors}
      language={language}
    />
    </View>
  );
});

// 创建响应式样式
const createResponsiveStyles = () => {
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    content: {
      paddingVertical: vs(16),
      paddingBottom: vs(40),
    },
    header: {
      marginTop: vs(8),
      marginBottom: vs(16),
    },
    greeting: {
      fontSize: responsive({
        small: fs(24),
        medium: fs(26),
        large: fs(28),
        tablet: fs(36),
        default: fs(28),
      }),
      fontWeight: 'bold',
    },
    subtitle: {
      fontSize: responsiveSize.fontSize.lg,
      marginTop: vs(4),
    },
    retentionCard: {
      borderRadius: responsiveSize.borderRadius.lg,
      padding: rs(16),
      marginTop: vs(16),
      marginBottom: vs(4),
      shadowColor: '#000',
      shadowOffset: { width: 0, height: vs(2) },
      shadowOpacity: 0.12,
      shadowRadius: rs(5),
      elevation: 3,
    },
    retentionTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: rs(12),
    },
    retentionTitleBlock: {
      flex: 1,
      minWidth: 0,
    },
    retentionEyebrow: {
      fontSize: fs(12),
      fontWeight: '800',
      marginBottom: vs(3),
    },
    retentionTitle: {
      fontSize: fs(18),
      fontWeight: '900',
    },
    retentionStars: {
      flexDirection: 'row',
      flexShrink: 0,
    },
    retentionStar: {
      fontSize: fs(17),
      marginLeft: rs(1),
    },
    retentionProgressTrack: {
      height: vs(8),
      borderRadius: rs(999),
      overflow: 'hidden',
      marginTop: vs(12),
    },
    retentionProgressFill: {
      height: '100%',
      borderRadius: rs(999),
    },
    retentionFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: rs(12),
      marginTop: vs(10),
    },
    retentionHint: {
      flex: 1,
      fontSize: fs(12),
      lineHeight: fs(17),
    },
    retentionAction: {
      fontSize: fs(13),
      fontWeight: '900',
    },
    shareButton: {
      paddingVertical: vs(14),
      borderRadius: responsiveSize.borderRadius.md,
      alignItems: 'center',
      marginTop: vs(16),
      marginBottom: vs(16),
      shadowColor: '#265947',
      shadowOffset: { width: 0, height: vs(2) },
      shadowOpacity: 0.2,
      shadowRadius: rs(4),
      elevation: 4,
    },
    shareButtonText: {
      color: '#fff',
      fontSize: responsive({
        small: fs(14),
        tablet: fs(18),
        default: fs(16),
      }),
      fontWeight: '600',
    },
    streakCard: {
      borderRadius: responsive({
        small: rs(16),
        tablet: rs(24),
        default: rs(20),
      }),
      padding: responsive({
        small: rs(16),
        tablet: rs(32),
        default: rs(24),
      }),
      alignItems: 'center',
      marginBottom: vs(20),
      shadowColor: '#000',
      shadowOffset: { width: 0, height: vs(4) },
      shadowOpacity: 0.3,
      shadowRadius: rs(8),
      elevation: 8,
    },
    streakEmoji: {
      fontSize: responsive({
        small: fs(40),
        tablet: fs(64),
        default: fs(48),
      }),
      marginBottom: rs(8),
    },
    streakTitle: {
      fontSize: responsiveSize.fontSize.lg,
      marginBottom: rs(8),
    },
    streakCount: {
      fontSize: responsive({
        small: fs(44),
        medium: fs(52),
        tablet: fs(72),
        default: fs(56),
      }),
      fontWeight: 'bold',
    },
    streakLabel: {
      fontSize: responsiveSize.fontSize.xl,
    },
    gracePeriodHint: {
      fontSize: responsive({
        small: fs(10),
        tablet: fs(12),
        default: fs(11),
      }),
      marginTop: rs(4),
      textAlign: 'center',
    },
    statsRow: {
      flexDirection: 'row',
      marginTop: vs(16),
      gap: rs(8),
    },
    waterCard: {
      marginTop: vs(16),
    },
    waterHeader: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: rs(6),
      marginBottom: vs(12),
    },
    waterTitle: {
      fontSize: responsiveSize.fontSize.xl,
      fontWeight: '600',
    },
    waterAmountRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    waterAmount: {
      fontSize: responsive({
        small: fs(20),
        tablet: fs(28),
        default: fs(24),
      }),
      fontWeight: 'bold',
      fontVariant: ['tabular-nums'],
    },
    waterUnit: {
      fontSize: responsiveSize.fontSize.lg,
      fontWeight: 'normal',
    },
    waterGoalText: {
      fontSize: responsiveSize.fontSize.base,
      textDecorationLine: 'underline',
      textDecorationStyle: 'dotted',
    },
    progressBar: {
      height: vs(8),
      borderRadius: rs(4),
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: rs(4),
    },
    waterButton: {
      marginTop: vs(12),
      paddingVertical: vs(12),
      borderRadius: responsiveSize.borderRadius.md,
      alignItems: 'center',
    },
    waterButtonText: {
      color: '#fff',
      fontSize: responsive({
        small: fs(14),
        tablet: fs(18),
        default: fs(16),
      }),
      fontWeight: '600',
    },
    calorieCard: {
      marginTop: vs(16),
    },
    calorieTitle: {
      fontSize: responsiveSize.fontSize.xl,
      fontWeight: '600',
      marginBottom: vs(8),
    },
    calorieAmount: {
      fontSize: responsive({
        small: fs(20),
        tablet: fs(28),
        default: fs(24),
      }),
      fontWeight: 'bold',
      fontVariant: ['tabular-nums'],
    },
    calorieUnit: {
      fontSize: responsiveSize.fontSize.lg,
      fontWeight: 'normal',
    },
    calorieGoal: {
      fontSize: responsiveSize.fontSize.lg,
      fontWeight: 'normal',
      textDecorationLine: 'underline',
      textDecorationStyle: 'dotted',
    },
    calorieProgress: {
      backgroundColor: '#FF9800',
    },
    // Calorie edit modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      borderRadius: responsiveSize.borderRadius.xl,
      padding: responsive({
        small: rs(20),
        tablet: rs(32),
        default: rs(24),
      }),
      width: '80%',
      maxWidth: rs(320),
      alignItems: 'center',
    },
    modalTitle: {
      fontSize: responsive({
        small: fs(18),
        tablet: fs(22),
        default: fs(20),
      }),
      fontWeight: 'bold',
      marginBottom: rs(8),
      textAlign: 'center',
    },
    modalHint: {
      fontSize: responsiveSize.fontSize.sm,
      marginBottom: vs(20),
      textAlign: 'center',
    },
    calorieInput: {
      width: '100%',
      borderWidth: 1,
      borderRadius: responsiveSize.borderRadius.md,
      padding: rs(14),
      fontSize: responsive({
        small: fs(20),
        tablet: fs(26),
        default: fs(24),
      }),
      fontWeight: 'bold',
      fontVariant: ['tabular-nums'],
      textAlign: 'center',
      marginBottom: vs(20),
    },
    modalButtonRow: {
      flexDirection: 'row',
      width: '100%',
      gap: rs(12),
    },
    modalButton: {
      flex: 1,
      paddingVertical: vs(14),
      borderRadius: responsiveSize.borderRadius.md,
      alignItems: 'center',
    },
    cancelModalButton: {},
    saveModalButton: {},
    modalButtonText: {
      fontSize: responsive({
        small: fs(14),
        tablet: fs(18),
        default: fs(16),
      }),
      fontWeight: '600',
    },
    saveButtonText: {
      color: '#fff',
      fontSize: responsive({
        small: fs(14),
        tablet: fs(18),
        default: fs(16),
      }),
      fontWeight: '600',
    },
    // Share Preview Modal styles
    sharePreviewOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    sharePreviewContent: {
      width: '100%',
      maxWidth: 400,
      alignItems: 'center',
    },
    sharePreviewTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 20,
    },
    sharePreviewCard: {
      width: '100%',
      maxWidth: 320,
      height: 450,
      borderRadius: 20,
      overflow: 'hidden',
      marginBottom: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    sharePreviewActions: {
      flexDirection: 'row',
      gap: 12,
      width: '100%',
      maxWidth: 320,
    },
    sharePreviewButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
    },
    sharePreviewButtonCancel: {
      flex: 1,
    },
    sharePreviewButtonDownload: {
      flex: 2,
    },
    sharePreviewButtonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    sharePreviewButtonTextDownload: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    sharePreviewHint: {
      fontSize: 12,
      marginTop: 16,
      textAlign: 'center',
    },
    // Native share card modal styles
    shareCardModalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(17, 23, 21, 0.82)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    shareCardModalContent: {
      alignItems: 'center',
    },
    shareCardModalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#FFFFFF',
      marginBottom: 16,
    },
    shareCardModalCard: {
      marginBottom: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    shareCardModalActions: {
      flexDirection: 'row',
      gap: 12,
    },
    shareCardModalButton: {
      paddingVertical: 14,
      paddingHorizontal: 24,
      borderRadius: 12,
      alignItems: 'center',
      minWidth: 100,
    },
    shareCardModalButtonCancel: {},
    shareCardModalButtonShare: {},
    shareCardModalButtonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    shareCardModalButtonTextShare: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    // Hidden share card for capture - rendered off-screen for proper screenshot
    hiddenShareCard: {
      position: 'absolute',
      top: -2000,
      left: 0,
      backgroundColor: 'transparent',
    },
  });
};
