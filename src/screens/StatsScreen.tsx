import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Modal,
  Platform,
  KeyboardAvoidingView,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { shareAsync, isAvailableAsync } from 'expo-sharing';
import { LineChart, BarChart } from 'react-native-chart-kit';
import Svg, { Circle as SvgCircle, Line as SvgLine, Path as SvgPath, Text as SvgText } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { safeHexAlpha } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { AchievementShareCard } from '../components/AchievementShareCard';
import { MeditationAnalyticsCard } from '../components/MeditationAnalyticsCard';
import { MeditationShareCard } from '../components/MeditationShareCard';
import { PractitionerCurveChart } from '../components/PractitionerCurveChart';
import { getSacredSiteById } from '../data/sacredSites';
import { getLocalizedSacredSite } from '../utils/sacredSiteLocale';
import {
  formatTempleAffiliationBadge,
  isValidTempleAffiliation,
} from '../utils/templeAffiliation';
import { buildPractitionerCurvePayload } from '../utils/practitionerCurve';
import type { SharedStats } from '../types';
import { ACHIEVEMENTS } from '../constants/achievements';
import { localizeAchievementCopy } from '../utils/achievementLocale';
import { getLocalDateString, isChineseLanguage, parseLocalDate } from '../utils/date';
import { computeWellnessSummary } from '../utils/backup';
import {
  analyzeCravingTide,
  localizeCravingTideInsight,
  toZhHantCravingTideText,
} from '../utils/cravingTide';
import { isProWellnessWindow } from '../utils/proCatalog';
import { getProtectedDates } from '../utils/fastingRhythm';
import { build30DayHeatmap, computeTargetWeightProgress } from '../utils/stats';
import {
  generatePersonalInsights,
  localizePersonalInsightCard,
  toZhHantPersonalInsightsText,
} from '../utils/personalInsights';
import { buildWeeklyInsightReport } from '../utils/weeklyInsightReport';
import { WeeklyInsightReportModal } from '../components/WeeklyInsightReportModal';
import { ScriptureStatsModal } from '../components/ScriptureStatsModal';
import { MindBodyResonanceCard } from '../components/MindBodyResonanceCard';
import { buildScriptureListeningSummary } from '../utils/scriptureListeningStats';
import { ZenIcon } from '../components/ZenIcon';
import { useResponsiveLayout } from '../theme/responsive';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import { tx, txf } from '../i18n/uiPhrasebook';

function colorWithOpacity(color: string, opacity: number): string {
  const safeOpacity = Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1;
  if (color.startsWith('#') && (color.length === 7 || color.length === 4)) {
    const hex = color.length === 4
      ? `${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`
      : color.slice(1);
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${safeOpacity})`;
    }
  }
  if (color.startsWith('rgb(')) {
    return color.replace('rgb(', 'rgba(').replace(')', `, ${safeOpacity})`);
  }
  return `rgba(38, 89, 71, ${safeOpacity})`;
}

const ANALYTICS_CARD_CONTAINER_STYLE = { marginBottom: 16 } as const;

export const StatsScreen: React.FC = React.memo(() => {
  const insets = useSafeAreaInsets();
  const {
    t,
    stats,
    settings,
    updateSettings,
    checkInRecords,
    weightRecords,
    wellnessRecords,
    cravingEvents,
    practiceRecords,
    fastingSessions,
    stillMindState,
    scriptureListeningStats,
    proState,
    hungerRescueCount,
    healthMetrics,
    refreshStats,
    syncAppleHealth,
    colors,
    isDarkMode,
    language,
    isProUnlocked,
    openProStore,
  } = useApp();
  const rl = useResponsiveLayout();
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
  const zhCraving = (s: string) => (isHant ? toZhHantCravingTideText(s) : s);
  const zhInsight = (s: string) => (isHant ? toZhHantPersonalInsightsText(s) : s);
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#2D6A4F';
  const useLb = settings.weightUnit === 'lb';
  const useInches = !isZh && useLb;
  const formatWeight = (kg: number) => {
    const safeKg = Number.isFinite(kg) ? kg : 0;
    return useLb ? `${(safeKg * 2.20462).toFixed(1)} lb` : `${safeKg.toFixed(1)} kg`;
  };
  const formatWaist = (cm: number) => {
    const safeCm = Number.isFinite(cm) ? cm : 0;
    return useInches ? `${(safeCm / 2.54).toFixed(1)} in` : `${safeCm.toFixed(1)} cm`;
  };
  const formatWaistDelta = (deltaCm: number) => {
    const safeDelta = Number.isFinite(deltaCm) ? deltaCm : 0;
    const val = useInches ? Math.abs(safeDelta) / 2.54 : Math.abs(safeDelta);
    const unit = useInches ? 'in' : 'cm';
    if (safeDelta > 0) return `-${val.toFixed(1)} ${unit}`;
    if (safeDelta < 0) return `+${val.toFixed(1)} ${unit}`;
    return `0.0 ${unit}`;
  };
  const [viewMode, setViewMode] = useState<'overview' | 'weight' | 'wellness' | 'achievements'>('overview');
  const [wellnessWindow, setWellnessWindow] = useState<7 | 30 | 90>(7);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showMeditationShare, setShowMeditationShare] = useState(false);
  const [showWeeklyInsight, setShowWeeklyInsight] = useState(false);
  const [showScriptureStats, setShowScriptureStats] = useState(false);
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isScrubbingCurve, setIsScrubbingCurve] = useState(false);
  const [todayKey, setTodayKey] = useState(() => getLocalDateString());
  const savingTargetRef = useRef(false);
  const sharingReportRef = useRef(false);
  const refreshingRef = useRef(false);
  const isMountedRef = useRef(true);

  useForegroundInterval(() => {
    const next = getLocalDateString();
    setTodayKey((prev) => (prev === next ? prev : next));
  }, 60000);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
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

  const practitionerBadge = useMemo(() => {
    const aff = isValidTempleAffiliation(settings.templeAffiliation)
      ? settings.templeAffiliation
      : null;
    if (!aff) return null;
    const affSite = aff.siteId ? getSacredSiteById(aff.siteId) || null : null;
    const affSiteName = affSite
      ? getLocalizedSacredSite(affSite, language).displayName
      : null;
    return formatTempleAffiliationBadge(aff, affSiteName, language);
  }, [settings.templeAffiliation, language]);

  const handleOpenMeditationShare = useCallback(() => setShowMeditationShare(true), []);
  const handleCloseMeditationShare = useCallback(() => setShowMeditationShare(false), []);
  const handleCloseWeeklyInsight = useCallback(() => setShowWeeklyInsight(false), []);
  const handleCloseScriptureStats = useCallback(() => setShowScriptureStats(false), []);

  const myCurveSharedStats = useMemo<SharedStats>(() => {
    const { dailyCurve, monthlyCurve, practiceStartDate } = buildPractitionerCurvePayload(
      checkInRecords,
      practiceRecords,
      todayKey
    );
    const meditationRecords = practiceRecords.filter((r) => r.type === 'meditation');
    const totalMeditationMinutes = meditationRecords.reduce((sum, r) => {
      const safeDur = typeof r.duration === 'number' && Number.isFinite(r.duration) && r.duration > 0 ? r.duration : 0;
      return sum + safeDur;
    }, 0);
    const meditationSessionCount = meditationRecords.length;
    const longestMeditationSession = meditationRecords.reduce((max, r) => {
      const safeDur = typeof r.duration === 'number' && Number.isFinite(r.duration) && r.duration > 0 ? r.duration : 0;
      return Math.max(max, safeDur);
    }, 0);
    const totalMeditationDays = new Set(meditationRecords.map((r) => r.date)).size;

    return {
      userId: 'local-practitioner',
      nickname: '',
      streak: stats.currentStreak,
      totalMeditationMinutes,
      totalMerit: 0,
      meditationSessionCount,
      longestMeditationSession,
      totalMeditationDays,
      totalFastingDays: stats.completedDays,
      longestStreak: stats.longestStreak,
      practitionerTag: practitionerBadge || undefined,
      practiceStartDate,
      dailyCurve,
      monthlyCurve,
      updatedAt: Date.now(),
    };
  }, [
    checkInRecords,
    practiceRecords,
    stats.currentStreak,
    stats.completedDays,
    stats.longestStreak,
    practitionerBadge,
    todayKey,
  ]);
  const [showReportModal, setShowReportModal] = useState(false);
  const reportCardRef = useRef<View>(null);
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearModalSwapTimer(modalSwapTimerRef), []);

  useEffect(() => {
    if (!isProUnlocked && isProWellnessWindow(wellnessWindow)) {
      setWellnessWindow(7);
    }
  }, [isProUnlocked, wellnessWindow]);

  // 准备图表数据 - 最近7天的打卡记录
  const weekData = useMemo(() => {
    const completedDates = new Set<string>();
    for (const r of checkInRecords) {
      if (r.completed) completedDates.add(r.date);
    }
    const days: string[] = [];
    const completed: number[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = getLocalDateString(date);
      const dayName = t.weekdayShort[date.getDay()];
      days.push(dayName);
      completed.push(completedDates.has(dateStr) ? 1 : 0);
    }

    return { labels: days, data: completed };
  }, [checkInRecords, t.weekdayShort, todayKey]);

  // 准备体重变化数据（按用户单位换算）
  const weightData = useMemo(() => {
    const recentWeights = [...weightRecords]
      .filter((r) => Number.isFinite(r.weight) && r.weight > 0)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);
    return {
      labels: recentWeights.map((r) => {
        const d = parseLocalDate(r.date);
        return Number.isNaN(d.getTime()) ? r.date : `${d.getMonth() + 1}/${d.getDate()}`;
      }),
      data: recentWeights.map((r) =>
        useLb ? Number((r.weight * 2.20462).toFixed(1)) : Number(r.weight.toFixed(1))
      ),
    };
  }, [weightRecords, useLb]);
  const heatmap30 = useMemo(() => {
    const protectedDates = getProtectedDates(settings, todayKey, 45);
    return build30DayHeatmap(checkInRecords, protectedDates, todayKey);
  }, [checkInRecords, settings, todayKey]);
  const targetWeightProgress = useMemo(
    () => computeTargetWeightProgress(weightRecords, settings.targetWeightKg),
    [weightRecords, settings.targetWeightKg]
  );

  const openTargetWeightEditor = () => {
    void Haptics.selectionAsync().catch(() => {});
    if (settings.targetWeightKg) {
      const displayVal = useLb
        ? (settings.targetWeightKg * 2.20462).toFixed(1)
        : settings.targetWeightKg.toFixed(1);
      setTargetWeightInput(displayVal);
    } else {
      setTargetWeightInput('');
    }
    setShowTargetModal(true);
  };

  const handleSaveTargetWeight = async () => {
    if (savingTargetRef.current) return;
    savingTargetRef.current = true;
    try {
      const trimmed = targetWeightInput.trim().replace(',', '.');
      if (!trimmed) {
        await updateSettings({ targetWeightKg: undefined });
        if (isMountedRef.current) {
          setShowTargetModal(false);
        }
        return;
      }
      const validFormat = /^\d+(\.\d{1,2})?$/.test(trimmed);
      const raw = validFormat ? parseFloat(trimmed) : Number.NaN;
      const kg = useLb ? raw / 2.20462 : raw;
      if (!validFormat || !Number.isFinite(kg) || kg < 25 || kg > 300) {
        Alert.alert(
          isHant ? '數值無效' : isZh ? '数值无效' : tx(language, 'Invalid Value'),
          useLb ? '55 – 660 lb' : '25 – 300 kg'
        );
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await updateSettings({ targetWeightKg: Number(kg.toFixed(1)) });
      if (isMountedRef.current) {
        setShowTargetModal(false);
      }
    } catch {
      /* ignore storage errors */
    } finally {
      savingTargetRef.current = false;
    }
  };
  const wellnessSummary = useMemo(
    () => computeWellnessSummary(wellnessRecords, checkInRecords, todayKey, wellnessWindow),
    [wellnessRecords, checkInRecords, todayKey, wellnessWindow]
  );
  const cravingTide = useMemo(() => analyzeCravingTide(cravingEvents), [cravingEvents]);
  const personalInsightsReport = useMemo(
    () =>
      generatePersonalInsights({
        checkInRecords,
        weightRecords,
        wellnessRecords,
        cravingEvents,
        practiceRecords,
        fastingSessions,
        currentStreak: stats.currentStreak,
        pausePassesUsed: proState?.pausePassMonthlyCount || 0,
        weightUnit: (settings.weightUnit as 'kg' | 'jin' | 'lb') || 'kg',
      }),
    [
      checkInRecords,
      weightRecords,
      wellnessRecords,
      cravingEvents,
      practiceRecords,
      fastingSessions,
      stats.currentStreak,
      proState?.pausePassMonthlyCount,
      settings.weightUnit,
    ]
  );
  const weeklyInsight = useMemo(
    () =>
      buildWeeklyInsightReport({
        today: todayKey,
        checkInRecords,
        practiceRecords,
        fastingSessions,
        cravingEvents,
        stillMindState,
        language,
      }),
    [
      todayKey,
      checkInRecords,
      practiceRecords,
      fastingSessions,
      cravingEvents,
      stillMindState,
      language,
    ]
  );
  const scriptureSummary = useMemo(
    () => buildScriptureListeningSummary(scriptureListeningStats, language),
    [scriptureListeningStats, language]
  );
  const appleHealthSleepComparison = useMemo(() => {
    const map = healthMetrics?.sleepByDate || {};
    const entries = Object.entries(map);
    if (entries.length === 0) return null;
    const completed = new Set(checkInRecords.filter((c) => c.completed).map((c) => c.date));
    const fastHrs: number[] = [];
    const restHrs: number[] = [];
    for (const [d, h] of entries) {
      if (typeof h !== 'number' || !Number.isFinite(h) || h <= 0) continue;
      if (completed.has(d)) fastHrs.push(h);
      else restHrs.push(h);
    }
    const avgArr = (arr: number[]) =>
      arr.length > 0 ? Number((arr.reduce((s, n) => s + n, 0) / arr.length).toFixed(1)) : null;
    return { fastingAvg: avgArr(fastHrs), ordinaryAvg: avgArr(restHrs) };
  }, [healthMetrics, checkInRecords]);
  const waistRecords = useMemo(
    () =>
      wellnessRecords
        .filter((r) => typeof r.waistCm === 'number' && Number.isFinite(r.waistCm) && r.waistCm > 0)
        .slice(-10)
        .reverse(),
    [wellnessRecords]
  );

  const unlockedAchievements = useMemo(
    () => ACHIEVEMENTS.filter((a) => a.condition(stats)),
    [stats]
  );
  const unlockedAchievementIds = useMemo(
    () => unlockedAchievements.map((a) => a.id),
    [unlockedAchievements]
  );
  const achievementShareStats = useMemo(
    () => ({
      currentStreak: stats.currentStreak,
      totalCompletedDays: stats.completedDays,
      totalCaloriesSaved: stats.totalCaloriesSaved,
      totalMealsSkipped: stats.totalMealsSkipped,
      longestAbstinenceStreak: stats.longestAbstinenceStreak,
    }),
    [
      stats.currentStreak,
      stats.completedDays,
      stats.totalCaloriesSaved,
      stats.totalMealsSkipped,
      stats.longestAbstinenceStreak,
    ]
  );

  const chartConfig = useMemo(
    () => ({
      backgroundColor: colors.background,
      backgroundGradientFrom: colors.background,
      backgroundGradientTo: colors.background,
      decimalPlaces: 1,
      color: (opacity = 1) => colorWithOpacity(colors.primary, opacity),
      labelColor: (opacity = 1) => (isDarkMode ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`),
      style: {
        borderRadius: 16,
      },
      propsForDots: {
        r: '4',
        strokeWidth: '2',
        stroke: colors.primary,
      },
    }),
    [colors.background, colors.primary, isDarkMode]
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      scrollEnabled={!isScrubbingCurve}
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
            maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
            paddingBottom: Math.max(28, insets.bottom + 20),
          },
        ]}
    >
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t.statistics}</Text>

      <View
        style={[styles.tabContainer, { backgroundColor: colors.card }]}
        accessibilityRole="tablist"
      >
        <TouchableOpacity
          style={[styles.tab, viewMode === 'overview' && [styles.tabActive, { backgroundColor: colors.primary }]]}
          accessibilityRole="tab"
          accessibilityState={{ selected: viewMode === 'overview' }}
          accessibilityLabel={t.overview}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setViewMode('overview');
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              viewMode === 'overview' && styles.tabTextActive,
            ]}
          >
            {t.overview}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'weight' && [styles.tabActive, { backgroundColor: colors.primary }]]}
          accessibilityRole="tab"
          accessibilityState={{ selected: viewMode === 'weight' }}
          accessibilityLabel={isHant ? '體重·圍度' : isZh ? '体重·围度' : t.weight}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setViewMode('weight');
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              viewMode === 'weight' && styles.tabTextActive,
            ]}
          >
            {isHant ? '體重·圍度' : isZh ? '体重·围度' : t.weight}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'wellness' && [styles.tabActive, { backgroundColor: colors.primary }]]}
          accessibilityRole="tab"
          accessibilityState={{ selected: viewMode === 'wellness' }}
          accessibilityLabel={isHant ? '身心狀態' : isZh ? '身心状态' : isEs ? 'Bienestar' : tx(language, "Wellness")}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setViewMode('wellness');
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              viewMode === 'wellness' && styles.tabTextActive,
            ]}
          >
            {isHant ? '身心狀態' : isZh ? '身心状态' : isEs ? 'Bienestar' : tx(language, "Wellness")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'achievements' && [styles.tabActive, { backgroundColor: colors.primary }]]}
          accessibilityRole="tab"
          accessibilityState={{ selected: viewMode === 'achievements' }}
          accessibilityLabel={t.achievements}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setViewMode('achievements');
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              viewMode === 'achievements' && styles.tabTextActive,
            ]}
          >
            {t.achievements}
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'overview' && (
        <>
          <PractitionerCurveChart
            sharedStats={myCurveSharedStats}
            initialMetric="meditation"
            language={language}
            colors={colors}
            containerStyle={styles.curveContainer}
            onScrubChange={setIsScrubbingCurve}
          />
          <View
            style={
              rl.isDualColumn
                ? { flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }
                : undefined
            }
          >
          <View style={rl.isDualColumn ? { flex: 1 } : undefined}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              isHant
                ? '本週「斷食 × 禪修」身心洞察報告'
                : isZh
                ? '本周「断食 × 禅修」身心洞察报告'
                : isEs
                ? 'Resumen Semanal Ayuno × Meditación'
                : tx(language, "Weekly Fasting × Meditation Insight")
            }
            activeOpacity={0.84}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setShowWeeklyInsight(true);
            }}
          >
            <Card
              style={[
                styles.chartCard,
                {
                  borderColor: safeHexAlpha(colors.primary, '55'),
                  borderWidth: 1,
                  backgroundColor: colors.card,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: safeHexAlpha(colors.primary, '16'),
                    flexShrink: 0,
                  }}
                >
                  <ZenIcon name="chart" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1, flexShrink: 1 }}>
                  <Text
                    style={{ fontSize: 13.5, fontWeight: '800', color: colors.text }}
                    numberOfLines={1}
                  >
                    {isHant
                      ? '本週「斷食 × 禪修」身心洞察報告'
                      : isZh
                      ? '本周「断食 × 禅修」身心洞察报告'
                      : isEs
                      ? 'Resumen Semanal Ayuno × Meditación'
                      : tx(language, "Weekly Fasting × Meditation Insight")}
                  </Text>
                  <Text
                    style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }}
                    numberOfLines={2}
                  >
                    {weeklyInsight.headline}
                  </Text>
                </View>
                <View
                  style={{
                    flexShrink: 0,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 12,
                    backgroundColor: colors.primary,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }} numberOfLines={1}>
                    {isHant ? '查看週報 ›' : isZh ? '查看周报 ›' : isEs ? 'Ver ›' : tx(language, "View ›")}
                  </Text>
                </View>
              </View>
            </Card>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              isHant
                ? `經典聽經覆蓋 · ${scriptureSummary.coveredClassics}/${scriptureSummary.totalClassics} 部 (${scriptureSummary.coveragePercent}%)`
                : isZh
                ? `经典听经覆盖 · ${scriptureSummary.coveredClassics}/${scriptureSummary.totalClassics} 部 (${scriptureSummary.coveragePercent}%)`
                : isEs
                ? `Sutras Cubiertos · ${scriptureSummary.coveredClassics}/${scriptureSummary.totalClassics}`
                : txf(language, "Classics Coverage · {0}/{1}", scriptureSummary.coveredClassics, scriptureSummary.totalClassics)
            }
            activeOpacity={0.84}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setShowScriptureStats(true);
            }}
          >
            <Card
              style={[
                styles.chartCard,
                {
                  borderColor: safeHexAlpha(colors.primary, '44'),
                  borderWidth: 1,
                  backgroundColor: colors.card,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: safeHexAlpha(colors.primary, '14'),
                    flexShrink: 0,
                  }}
                >
                  <ZenIcon name="scroll" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1, flexShrink: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.text }} numberOfLines={1}>
                    {isHant
                      ? `經典聽經覆蓋 · ${scriptureSummary.coveredClassics}/${scriptureSummary.totalClassics} 部 (${scriptureSummary.coveragePercent}%)`
                      : isZh
                      ? `经典听经覆盖 · ${scriptureSummary.coveredClassics}/${scriptureSummary.totalClassics} 部 (${scriptureSummary.coveragePercent}%)`
                      : isEs
                      ? `Sutras Cubiertos · ${scriptureSummary.coveredClassics}/${scriptureSummary.totalClassics}`
                      : txf(language, "Classics Coverage · {0}/{1}", scriptureSummary.coveredClassics, scriptureSummary.totalClassics)}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }} numberOfLines={1}>
                    {scriptureSummary.topTrack && scriptureSummary.topTrack.completedCount > 0
                      ? isZh
                        ? `🏆 榜首：${scriptureSummary.topTrack.label} (${scriptureSummary.topTrack.completedCount}遍) · 累计 ${scriptureSummary.totalCompletions} 遍`
                        : txf(language, "#1: {0} ({1}x) · Total {2}", scriptureSummary.topTrack.label, scriptureSummary.topTrack.completedCount, scriptureSummary.totalCompletions)
                      : isHant
                      ? '單遍收聽 ≥80% 自動記 1 遍 · 排行榜 & 打卡海報'
                      : isZh
                      ? '单遍收听 ≥80% 自动记 1 遍 · 排行榜 & 打卡海报'
                      : tx(language, "≥80% per loop counts as 1 full pass · Leaderboard & Poster")}
                  </Text>
                </View>
                <View
                  style={{
                    flexShrink: 0,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 12,
                    backgroundColor: safeHexAlpha(colors.primary, '1A'),
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary }} numberOfLines={1}>
                    {isZh ? '排行榜 ›' : isEs ? 'Ver ›' : tx(language, "Rank ›")}
                  </Text>
                </View>
              </View>
            </Card>
          </TouchableOpacity>
          </View>

          <MindBodyResonanceCard
            fastingSessions={fastingSessions}
            practiceRecords={practiceRecords}
            checkInRecords={checkInRecords}
            wellnessRecords={wellnessRecords}
            healthMetrics={healthMetrics}
            colors={colors}
            language={language}
          />

          <Card style={[styles.chartCard, rl.isDualColumn && { flex: 1 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Text style={[styles.chartTitle, { flex: 1, flexShrink: 1, color: colors.text, minWidth: 0, marginBottom: 0 }]} numberOfLines={1}>
                {isHant ? '✨ 個人節律深度歸因洞察' : isZh ? '✨ 个人节律深度归因洞察' : isEs ? '✨ Análisis Personalizado' : tx(language, "✨ Personal Rhythm Insights")}
              </Text>
              {personalInsightsReport.plateauDetected && (
                <View style={{ flexShrink: 0, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: safeHexAlpha(colors.warning, '22', '#C48329') }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.warning }} numberOfLines={1}>
                    {isHant ? '平台期提示' : isZh ? '平台期提示' : tx(language, "Plateau Tip")}
                  </Text>
                </View>
              )}
            </View>
            {personalInsightsReport.insights.map((insight) => {
              const locked = insight.tier === 'pro' && !isProUnlocked;
              const locInsight = localizePersonalInsightCard(insight, language);
              return (
                <View
                  key={insight.id}
                  style={{
                    padding: 10,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: insight.isPlateauAlert ? safeHexAlpha(colors.warning, '66', '#C48329') : colors.border,
                    backgroundColor: colors.backgroundSecondary,
                    marginBottom: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Text style={{ flex: 1, flexShrink: 1, fontSize: 12, fontWeight: '800', minWidth: 0, color: colors.primary }} numberOfLines={1}>
                      {insight.icon} {isZh ? zhInsight(insight.badgeZh) : locInsight.badge}
                    </Text>
                    <View style={{ flexShrink: 0, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: colors.card }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: colors.text }} numberOfLines={1}>
                        {locked ? 'Pro 🔒' : insight.metricPill}
                      </Text>
                    </View>
                  </View>
                  {locked ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={
                        isHant
                          ? '解鎖 Pro 查看你的「欲念高峰·體重平台破局·連勝抗波動」專屬一句歸因建議 ›'
                          : isZh
                          ? '解锁 Pro 查看你的「欲念高峰·体重平台破局·连胜抗波动」专属一句归因建议 ›'
                          : isEs
                          ? 'Desbloquea Pro para ver tu análisis de antojos, mesetas y racha ›'
                          : tx(language, "Unlock Pro to view craving peak, weight plateau & streak insights ›")
                      }
                      onPress={() => openProStore(undefined, 'pro')}
                      activeOpacity={0.8}
                    >
                      <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 17 }}>
                        {isHant
                          ? '解鎖 Pro 查看你的「欲念高峰·體重平台破局·連勝抗波動」專屬一句歸因建議 ›'
                          : isZh
                          ? '解锁 Pro 查看你的「欲念高峰·体重平台破局·连胜抗波动」专属一句归因建议 ›'
                          : isEs
                          ? 'Desbloquea Pro para ver tu análisis de antojos, mesetas y racha ›'
                          : tx(language, "Unlock Pro to view craving peak, weight plateau & streak insights ›")}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text, lineHeight: 18 }}>
                        {isZh ? zhInsight(insight.headlineZh) : locInsight.headline}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 3, lineHeight: 16 }}>
                        💡 {isZh ? zhInsight(insight.actionZh) : locInsight.action}
                      </Text>
                    </>
                  )}
                </View>
              );
            })}
          </Card>
          </View>

          <Card style={styles.chartCard}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>{t.weeklyProgress}</Text>
            <BarChart
              data={{
                labels: weekData.labels,
                datasets: [
                  {
                    data: weekData.data,
                  },
                ],
              }}
              width={rl.chartWidth}
              height={200}
              chartConfig={chartConfig}
              yAxisLabel=""
              yAxisSuffix=""
              fromZero
            />
          </Card>

          <View style={styles.statsGrid}>
            <Card style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.completedDays}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.totalCompletedDays}</Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.currentStreak}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.currentStreakLabel}</Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.longestStreak}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.longestStreakLabel}</Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.completionRate}%</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.completionRate}</Text>
            </Card>
          </View>

          <View style={styles.statsGrid}>
            <Card style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.totalCaloriesSaved}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.totalCaloriesSaved}</Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.totalMealsSkipped}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.totalMealsSkipped}</Text>
            </Card>
          </View>

          <View style={styles.statsGrid}>
            <Card style={styles.statItem}>
              <Text style={styles.statIcon}>🙏</Text>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.longestAbstinenceStreak}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.longestAbstinenceStreak}</Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.totalHoursSaved}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.totalHoursSaved}</Text>
            </Card>
          </View>

          <Card style={styles.heatmapCard}>
            <View style={[styles.heatmapHeader, { gap: 8 }]}>
              <Text
                style={[styles.chartTitle, { flex: 1, flexShrink: 1, color: colors.text, marginBottom: 0 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {isHant ? '近 30 日修行熱力圖' : isZh ? '近 30 日修行热力图' : isEs ? 'Mapa de 30 Días' : tx(language, "30-Day Consistency Heatmap")}
              </Text>
              <Text style={[styles.heatmapRateBadge, { flexShrink: 0, color: colors.primary, backgroundColor: safeHexAlpha(colors.primary, '16') }]}>
                {heatmap30.completedCount}/30 · {heatmap30.ratePercent}%
              </Text>
            </View>
            <View style={styles.heatmapGrid}>
              {heatmap30.cells.map((cell) => {
                const bg =
                  cell.status === 'completed'
                    ? colors.primary
                    : cell.status === 'protected'
                    ? safeHexAlpha(colors.info, '36', '#4A7C9B')
                    : cell.status === 'missed'
                    ? safeHexAlpha(colors.error, '24', '#D94F4F')
                    : colors.backgroundSecondary;
                const txtColor =
                  cell.status === 'completed'
                    ? '#FFFFFF'
                    : cell.status === 'protected'
                    ? colors.info
                    : colors.textSecondary;
                return (
                  <View
                    key={cell.date}
                    style={[
                      styles.heatmapCell,
                      {
                        backgroundColor: bg,
                        borderColor: cell.isToday ? colors.warning : 'transparent',
                        borderWidth: cell.isToday ? 1.5 : 0,
                      },
                    ]}
                  >
                    <Text style={[styles.heatmapCellText, { color: txtColor }]}>{cell.dayNum}</Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.heatmapLegendRow}>
              <View style={styles.heatmapLegendItem}>
                <View style={[styles.heatmapDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.heatmapLegendText, { color: colors.textSecondary }]}>
                  {isZh ? '已完成' : isEs ? 'Logrado' : tx(language, "Done")}
                </Text>
              </View>
              <View style={styles.heatmapLegendItem}>
                <View style={[styles.heatmapDot, { backgroundColor: safeHexAlpha(colors.info, '55', '#4A7C9B') }]} />
                <Text style={[styles.heatmapLegendText, { color: colors.textSecondary }]}>
                  {isHant ? '休養/護航' : isZh ? '休养/护航' : isEs ? 'Pausa' : tx(language, "Protected")}
                </Text>
              </View>
              <View style={styles.heatmapLegendItem}>
                <View style={[styles.heatmapDot, { backgroundColor: colors.backgroundSecondary, borderWidth: 1, borderColor: colors.warning }]} />
                <Text style={[styles.heatmapLegendText, { color: colors.textSecondary }]}>
                  {isZh ? '今日' : isEs ? 'Hoy' : tx(language, "Today")}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '📜 生成近 30 日蛻變戰報' : isZh ? '📜 生成近 30 日蜕变战报' : isEs ? '📜 Reporte de 30 Días' : tx(language, "📜 30-Day Transformation Report")}
              style={{
                marginTop: 12,
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderRadius: 10,
                backgroundColor: safeHexAlpha(colors.primary, '14'),
                borderWidth: 1,
                borderColor: safeHexAlpha(colors.primary, '40'),
                alignItems: 'center',
              }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowReportModal(true);
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                {isHant ? '📜 生成近 30 日蛻變戰報' : isZh ? '📜 生成近 30 日蜕变战报' : isEs ? '📜 Reporte de 30 Días' : tx(language, "📜 30-Day Transformation Report")}
              </Text>
            </TouchableOpacity>
          </Card>

          <MeditationAnalyticsCard
            practiceRecords={practiceRecords}
            totalMinutes={stats.totalMeditationMinutes || 0}
            sessionCount={stats.meditationSessionCount || 0}
            longestSession={stats.longestMeditationSession || 0}
            language={language}
            colors={colors}
            practitionerBadge={practitionerBadge}
            onOpenShare={handleOpenMeditationShare}
            onScrubChange={setIsScrubbingCurve}
            containerStyle={ANALYTICS_CARD_CONTAINER_STYLE}
          />
        </>
      )}

      {viewMode === 'weight' && (
        <>
          <Card style={styles.targetCard}>
            <View style={styles.heatmapHeader}>
              <Text style={[styles.chartTitle, { color: colors.text, marginBottom: 0 }]}>
                {isHant ? '🎯 目標體重進度' : isZh ? '🎯 目标体重进度' : isEs ? '🎯 Peso Objetivo' : tx(language, "🎯 Target Weight Progress")}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  settings.targetWeightKg
                    ? isHant ? '修改目標' : isZh ? '修改目标' : isEs ? 'Editar' : tx(language, "Edit Goal")
                    : isHant ? '+ 設定目標' : isZh ? '+ 设定目标' : isEs ? '+ Definir' : tx(language, "+ Set Goal")
                }
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={openTargetWeightEditor}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                  {settings.targetWeightKg
                    ? isHant ? '修改目標' : isZh ? '修改目标' : isEs ? 'Editar' : tx(language, "Edit Goal")
                    : isHant ? '+ 設定目標' : isZh ? '+ 设定目标' : isEs ? '+ Definir' : tx(language, "+ Set Goal")}
                </Text>
              </TouchableOpacity>
            </View>
            {targetWeightProgress ? (
              <>
                <View style={styles.targetStatsRow}>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                    {isHant ? '當前 ' : isZh ? '当前 ' : isEs ? 'Actual ' : tx(language, "Current ")}
                    <Text style={{ fontWeight: '800', color: colors.text }}>{formatWeight(targetWeightProgress.currentKg)}</Text>
                    {'  →  '}
                    {isHant ? '目標 ' : isZh ? '目标 ' : isEs ? 'Meta ' : tx(language, "Goal ")}
                    <Text style={{ fontWeight: '800', color: colors.primary }}>{formatWeight(targetWeightProgress.targetKg)}</Text>
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: targetWeightProgress.reached ? colors.success : colors.primary }}>
                    {targetWeightProgress.reached
                      ? isHant ? '🎉 已達成' : isZh ? '🎉 已达成' : isEs ? '🎉 ¡Logrado!' : tx(language, "🎉 Reached")
                      : isHant ? `還差 ${formatWeight(targetWeightProgress.remainingKg)}` : isZh ? `还差 ${formatWeight(targetWeightProgress.remainingKg)}` : txf(language, "{0} left", formatWeight(targetWeightProgress.remainingKg))}
                  </Text>
                </View>
                <View style={[styles.targetProgressTrack, { backgroundColor: colors.backgroundSecondary }]}>
                  <View
                    style={[
                      styles.targetProgressFill,
                      {
                        backgroundColor: targetWeightProgress.reached ? colors.success : colors.primary,
                        width: `${Math.round(targetWeightProgress.progress01 * 100)}%`,
                      },
                    ]}
                  />
                </View>
              </>
            ) : (
              <Text style={{ fontSize: 12.5, color: colors.textSecondary, marginTop: 6 }}>
                {isHant
                  ? '設定一個溫和可達的目標體重，配合日晷趨勢清晰追蹤階段變化。'
                  : isZh
                  ? '设定一个温和可达的目标体重，配合日晷趋势清晰追踪阶段变化。'
                  : isEs
                  ? 'Define tu peso objetivo para seguir tu progreso gradual aquí.'
                  : tx(language, "Set a gentle target weight to track milestone progress automatically.")}
              </Text>
            )}
          </Card>

          {weightData.data.length >= 2 ? (
            <Card style={styles.chartCard}>
              <Text style={[styles.chartTitle, { color: colors.text }]}>{t.weightTrend}</Text>
              <LineChart
                data={{
                  labels: weightData.labels,
                  datasets: [
                    {
                      data: weightData.data,
                    },
                  ],
                }}
                width={rl.chartWidth}
                height={220}
                chartConfig={chartConfig}
                bezier
                withDots
                withInnerLines={false}
                withOuterLines={false}
                withVerticalLines={false}
              />
            </Card>
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t.needMoreWeightRecords}
              </Text>
            </Card>
          )}

          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{t.weightRecords}</Text>
          {weightRecords.slice(-10).reverse().map((record) => (
            <Card key={record.id} style={styles.weightRecordCard}>
              <View style={styles.weightRecordRow}>
                <Text style={[styles.weightDate, { color: colors.textSecondary }]}>{record.date}</Text>
                <Text style={[styles.weightValue, { color: colors.text }]}>{formatWeight(record.weight)}</Text>
              </View>
              {record.note && (
                <Text style={[styles.weightNote, { color: colors.textLight }]}>{record.note}</Text>
              )}
            </Card>
          ))}

          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text, marginTop: 16 }]}>
            {isHant ? '📏 腰圍變化 (首頁「身心體感」錄入)' : isZh ? '📏 腰围变化 (首页「身心体感」录入)' : isEs ? '📏 Registro de Cintura' : tx(language, "📏 Waist Tracker")}
          </Text>
          {wellnessSummary.latestWaistCm !== null ? (
            <>
              <Card style={styles.chartCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-around', width: '100%' }}>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.statValue, { color: colors.primary }]}>
                      {formatWaist(wellnessSummary.latestWaistCm)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      {isHant ? '最近腰圍' : isZh ? '最近腰围' : isEs ? 'Última Cintura' : tx(language, "Latest Waist")}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.statValue, { color: (wellnessSummary.waistDeltaCm ?? 0) >= 0 ? colors.success : colors.primary }]}>
                      {wellnessSummary.waistDeltaCm === null
                        ? '--'
                        : formatWaistDelta(wellnessSummary.waistDeltaCm)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                      {isHant ? '累計變化' : isZh ? '累计变化' : isEs ? 'Cambio Total' : tx(language, "Total Change")}
                    </Text>
                  </View>
                </View>
              </Card>
              {waistRecords.map((record) => (
                <Card key={`waist-${record.id}`} style={styles.weightRecordCard}>
                  <View style={styles.weightRecordRow}>
                    <Text style={[styles.weightDate, { color: colors.textSecondary }]}>{record.date}</Text>
                    <Text style={[styles.weightValue, { color: colors.text }]}>
                      {typeof record.waistCm === 'number' ? formatWaist(record.waistCm) : '--'}
                    </Text>
                  </View>
                </Card>
              ))}
            </>
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {isHant
                  ? '暫無腰圍記錄，可在首頁「今日身心體感」卡片一併記錄腰圍。'
                  : isZh
                  ? '暂无腰围记录，可在首页「今日身心体感」卡片一并记录腰围。'
                  : isEs
                  ? 'Sin registros de cintura. Anótala en la tarjeta de Bienestar en Inicio.'
                  : tx(language, "No waist entries yet. Log waist in the Home wellness card.")}
              </Text>
            </Card>
          )}
        </>
      )}

      {viewMode === 'wellness' && (
        <>
          <View accessibilityRole="tablist" style={[styles.tabContainer, { backgroundColor: colors.card, marginBottom: 12 }]}>
            {([7, 30, 90] as const).map((days) => {
              const locked = !isProUnlocked && isProWellnessWindow(days);
              const active = !locked && wellnessWindow === days;
              return (
                <TouchableOpacity
                  key={days}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={isZh ? `近 ${days} 日` : `${days}D`}
                  style={[styles.tab, active && [styles.tabActive, { backgroundColor: colors.primary }]]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    if (locked) {
                      openProStore(
                        isHant
                          ? `近 ${days} 日深度身心與腰圍趨勢對比為全享 Pro 功能`
                          : isZh
                          ? `近 ${days} 日深度身心与腰围趋势对比为全享 Pro 功能`
                          : isEs
                          ? `Tendencias de ${days} días requieren NoonFast Pro.`
                          : txf(language, "{0}-day wellness & waist trend analytics require NoonFast Pro.", days),
                        'pro'
                      );
                      return;
                    }
                    setWellnessWindow(days);
                  }}
                >
                  <Text style={[styles.tabText, { color: colors.textSecondary }, active && styles.tabTextActive]}>
                    {isZh ? `近 ${days} 日` : `${days}D`}
                    {locked ? ' 🔒' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.statsGrid}>
            <Card style={styles.statItem}>
              <Text style={styles.statIcon}>⚡</Text>
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {wellnessSummary.totalRecords > 0 ? wellnessSummary.avgEnergy : '--'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {isZh ? `近${wellnessWindow}日精力 (/5)` : txf(language, "{0}d Energy (/5)", wellnessWindow)}
              </Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={styles.statIcon}>🌙</Text>
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {wellnessSummary.totalRecords > 0 ? wellnessSummary.avgSleep : '--'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {isZh ? `近${wellnessWindow}日睡眠 (/5)` : txf(language, "{0}d Sleep (/5)", wellnessWindow)}
              </Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={styles.statIcon}>🪷</Text>
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {wellnessSummary.totalRecords > 0 ? wellnessSummary.avgMood : '--'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {isZh ? `近${wellnessWindow}日心境 (/5)` : txf(language, "{0}d Mood (/5)", wellnessWindow)}
              </Text>
            </Card>
            <Card style={styles.statItem}>
              <Text style={styles.statIcon}>🍃</Text>
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {wellnessSummary.totalRecords > 0 ? wellnessSummary.avgHunger : '--'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {isHant ? `近${wellnessWindow}日輕飢 (/5)` : isZh ? `近${wellnessWindow}日轻饥 (/5)` : txf(language, "{0}d Hunger (/5)", wellnessWindow)}
              </Text>
            </Card>
          </View>

          {Platform.OS === 'ios' && (
            <Card style={styles.chartCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%', marginBottom: 10 }}>
                <Text
                  style={[styles.chartTitle, { flex: 1, flexShrink: 1, color: colors.text, marginBottom: 0 }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {isHant ? '❤️ Apple Health 體徵聯動' : isZh ? '❤️ Apple Health 体征联动' : isEs ? '❤️ Apple Health' : tx(language, "❤️ Apple Health")}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '同步健康數據' : isZh ? '同步健康数据' : isEs ? 'Sincronizar' : tx(language, "Sync Now")}
                  style={{ flexShrink: 0, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: safeHexAlpha(primaryHex, '1A') }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void syncAppleHealth().catch(() => {});
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }} numberOfLines={1}>
                    {isHant ? '同步健康數據' : isZh ? '同步健康数据' : isEs ? 'Sincronizar' : tx(language, "Sync Now")}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={{ width: '100%', gap: 8 }}>
                <View style={[styles.weightRecordRow, { gap: 8 }]}>
                  <Text style={{ flex: 1, flexShrink: 1, fontSize: 13, color: colors.textSecondary }}>
                    {isHant ? '昨夜睡眠 / 今日步數' : isZh ? '昨夜睡眠 / 今日步数' : tx(language, "Last Night Sleep / Steps")}
                  </Text>
                  <Text style={{ flexShrink: 0, fontSize: 13.5, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] }}>
                    {typeof healthMetrics?.lastNightSleepHours === 'number' && Number.isFinite(healthMetrics.lastNightSleepHours)
                      ? `${healthMetrics.lastNightSleepHours.toFixed(1)}h`
                      : '--'} ·{' '}
                    {typeof healthMetrics?.todaySteps === 'number' && Number.isFinite(healthMetrics.todaySteps)
                      ? isZh
                        ? `${Math.round(healthMetrics.todaySteps).toLocaleString(isHant ? 'zh-TW' : 'zh-CN')} 步`
                        : txf(language, '{0} steps', Math.round(healthMetrics.todaySteps).toLocaleString(language))
                      : '--'}
                  </Text>
                </View>
                {appleHealthSleepComparison && (
                  <View style={[styles.weightRecordRow, { gap: 8 }]}>
                    <Text style={{ flex: 1, flexShrink: 1, fontSize: 13, color: colors.textSecondary }}>
                      {isHant ? '斷食日 vs 普通日睡眠' : isZh ? '断食日 vs 普通日睡眠' : tx(language, "Fasting vs Regular Sleep")}
                    </Text>
                    <Text style={{ flexShrink: 0, fontSize: 13.5, fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                      {appleHealthSleepComparison.fastingAvg ?? '--'}h / {appleHealthSleepComparison.ordinaryAvg ?? '--'}h
                    </Text>
                  </View>
                )}
              </View>
            </Card>
          )}

          {wellnessSummary.waistSeries.length >= 2 && (
            <Card style={styles.chartCard}>
              <Text style={[styles.chartTitle, { color: colors.text }]}>
                {isHant ? `近 ${wellnessWindow} 日腰圍變化趨勢` : isZh ? `近 ${wellnessWindow} 日腰围变化趋势` : txf(language, "{0}-Day Waist Trend", wellnessWindow)}
              </Text>
              <LineChart
                data={{
                  labels: wellnessSummary.waistSeries.slice(-7).map((w) => w.date.slice(5)),
                  datasets: [
                    {
                      data: wellnessSummary.waistSeries
                        .slice(-7)
                        .map((w) => {
                          const safeCm = Number.isFinite(w.waistCm) && w.waistCm > 0 ? w.waistCm : 0;
                          return useInches ? Number((safeCm / 2.54).toFixed(1)) : safeCm;
                        }),
                    },
                  ],
                }}
                width={rl.chartWidth}
                height={180}
                chartConfig={chartConfig}
                bezier
                withInnerLines={false}
                withOuterLines={false}
              />
            </Card>
          )}

          <Card style={styles.chartCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%', marginBottom: 8 }}>
              <Text
                style={[styles.chartTitle, { flex: 1, flexShrink: 1, color: colors.text, marginBottom: 0 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {isHant ? '🌊 十二時辰欲念潮汐圖' : isZh ? '🌊 十二时辰欲念潮汐图' : isEs ? '🌊 Marea de Antojos (12 Horas)' : tx(language, "🌊 12-Shichen Craving Tide")}
              </Text>
              <Text style={{ flexShrink: 0, fontSize: 12, fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                {cravingTide.totalEvents > 0
                  ? `${cravingTide.survivalRatePct}%`
                  : `${hungerRescueCount} ${isZh ? '次' : tx(language, 'times')}`}
              </Text>
            </View>
            {(() => {
              const svgW = Math.min(320, rl.chartWidth);
              const svgH = 92;
              const maxCount = cravingTide.buckets.reduce(
                (acc, b) => (Number.isFinite(b.count) && b.count > acc ? b.count : acc),
                1
              );
              const pts = cravingTide.buckets.map((b, i) => {
                const x = 14 + (i / 11) * (svgW - 28);
                const y = 66 - (b.count / maxCount) * 48;
                return { x, y, count: b.count, short: isZh ? b.nameZh[0] : tx(language, b.shortEn).slice(0, 2) };
              });
              const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
              return (
                <Svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} accessible={false} importantForAccessibility="no-hide-descendants">
                  <SvgLine x1="12" y1="68" x2={svgW - 12} y2="68" stroke={colors.divider} strokeWidth="1" />
                  <SvgPath d={pathD} stroke={colors.primary} strokeWidth="2.2" fill="none" />
                  {pts.map((p, idx) => (
                    <React.Fragment key={idx}>
                      <SvgCircle
                        cx={p.x}
                        cy={p.y}
                        r={p.count > 0 ? 4 : 2}
                        fill={p.count > 0 ? colors.warning : colors.border}
                      />
                      <SvgText x={p.x} y="84" fontSize="8.5" textAnchor="middle" fill={colors.textSecondary}>
                        {p.short}
                      </SvgText>
                    </React.Fragment>
                  ))}
                </Svg>
              );
            })()}
            <Text style={{ fontSize: 12, lineHeight: 18, color: colors.textSecondary, marginTop: 6, width: '100%' }}>
              {isZh ? zhCraving(cravingTide.insightZh) : localizeCravingTideInsight(cravingTide, language)}
            </Text>
          </Card>

          {wellnessSummary.totalRecords > 0 ? (
            <>
              <Card style={styles.chartCard}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>
                  {isHant ? `近${wellnessWindow}日四維體感均值` : isZh ? `近${wellnessWindow}日四维体感均值` : txf(language, "{0}-Day Wellness Averages", wellnessWindow)}
                </Text>
                <BarChart
                  data={{
                    labels: isHant ? ['精力', '睡眠', '心境', '飢餓'] : isZh ? ['精力', '睡眠', '心境', '饥饿'] : [tx(language, "Energy"), tx(language, "Sleep"), tx(language, "Mood"), tx(language, "Hunger")],
                    datasets: [
                      {
                        data: [
                          wellnessSummary.avgEnergy,
                          wellnessSummary.avgSleep,
                          wellnessSummary.avgMood,
                          wellnessSummary.avgHunger,
                        ],
                      },
                    ],
                  }}
                  width={rl.chartWidth}
                  height={200}
                  chartConfig={chartConfig}
                  yAxisLabel=""
                  yAxisSuffix=""
                  fromZero
                />
              </Card>

              <Card style={styles.chartCard}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>
                  {isHant ? '斷食日 vs 普通日體感對比' : isZh ? '断食日 vs 普通日体感对比' : tx(language, "Fasting Days vs Ordinary Days")}
                </Text>
                <View style={{ width: '100%', gap: 10 }}>
                  <View style={styles.weightRecordRow}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                      {isHant ? '斷食打卡日 睡眠 / 精力' : isZh ? '断食打卡日 睡眠 / 精力' : tx(language, "Fasting Days Sleep / Energy")}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                      {wellnessSummary.fastingDaySleepAvg ?? '--'} / {wellnessSummary.fastingDayEnergyAvg ?? '--'}
                    </Text>
                  </View>
                  <View style={styles.weightRecordRow}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                      {isHant ? '非斷食日 睡眠 / 精力' : isZh ? '非断食日 睡眠 / 精力' : tx(language, "Ordinary Days Sleep / Energy")}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] }}>
                      {wellnessSummary.nonFastingDaySleepAvg ?? '--'} / {wellnessSummary.nonFastingDayEnergyAvg ?? '--'}
                    </Text>
                  </View>
                  <View style={styles.weightRecordRow}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                      {isHant ? '🌊 成功渡過抗餓衝浪' : isZh ? '🌊 成功渡过抗饿冲浪' : tx(language, "🌊 Hunger Waves Surfed")}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                      {hungerRescueCount} {isZh ? '次' : tx(language, 'times')}
                    </Text>
                  </View>
                </View>
              </Card>

              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {isHant ? '近期體感記錄' : isZh ? '近期体感记录' : tx(language, "Recent Wellness Logs")}
              </Text>
              {wellnessRecords.slice(-7).reverse().map((rec) => (
                <Card key={rec.id} style={styles.weightRecordCard}>
                  <View style={styles.weightRecordRow}>
                    <Text style={[styles.weightDate, { color: colors.textSecondary }]}>{rec.date}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>
                      ⚡{rec.energy} · 🌙{rec.sleep} · 🪷{rec.mood} · 🍃{rec.hunger}
                      {typeof rec.waistCm === 'number' ? ` · 📏${formatWaist(rec.waistCm)}` : ''}
                    </Text>
                  </View>
                  {rec.note && (
                    <Text style={[styles.weightNote, { color: colors.textLight }]}>{rec.note}</Text>
                  )}
                </Card>
              ))}
            </>
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {isZh
                  ? `暂无体感记录。可在首页「今日身心体感」打分（已渡过抗饿冲浪 ${hungerRescueCount} 次）。`
                  : txf(language, "No wellness logs yet. Score daily energy & sleep on Home ({0} cravings surfed).", hungerRescueCount)}
              </Text>
            </Card>
          )}
        </>
      )}

      {viewMode === 'achievements' && (
        <>
          <Card style={styles.achievementSummary}>
            <Text style={[styles.achievementCount, { color: colors.primary }]}>
              {unlockedAchievements.length} / {ACHIEVEMENTS.length}
            </Text>
            <Text style={[styles.achievementLabel, { color: colors.textSecondary }]}>{t.unlockedAchievements}</Text>
          </Card>

          {/* Share Achievement Button */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              isZh ? '分享我的成就' : isEs ? 'Compartir logros' : tx(language, "📤 Share My Achievements")
            }
            style={[styles.shareAchievementButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setShowShareModal(true);
            }}
          >
            <Text style={styles.shareAchievementButtonText}>
              {isZh ? '📤 分享我的成就' : isEs ? '📤 Compartir logros' : tx(language, "📤 Share My Achievements")}
            </Text>
          </TouchableOpacity>

          {ACHIEVEMENTS.map((achievement) => {
            const isUnlocked = achievement.condition(stats);
            const achCopy = localizeAchievementCopy(achievement.id, language);
            return (
              <Card
                key={achievement.id}
                style={StyleSheet.flatten([
                  isUnlocked ? styles.achievementCard : styles.achievementCardLocked,
                  !isUnlocked ? { opacity: 0.6 } : {},
                ])}
              >
                <View style={[styles.achievementIconContainer, { backgroundColor: colors.backgroundSecondary }]}>
                  <Text style={styles.achievementIcon}>
                    {isUnlocked ? achievement.icon : '🔒'}
                  </Text>
                </View>
                <View style={styles.achievementInfo}>
                  <Text
                    style={[
                      styles.achievementTitle,
                      { color: colors.text },
                      !isUnlocked && { color: colors.textLight },
                    ]}
                  >
                    {achCopy.title}
                  </Text>
                  <Text
                    style={[
                      styles.achievementDesc,
                      { color: colors.textSecondary },
                      !isUnlocked && { color: colors.textLight },
                    ]}
                  >
                    {achCopy.description}
                  </Text>
                </View>
                {isUnlocked && (
                  <Text style={[styles.achievementUnlocked, { color: colors.success }]}>✓</Text>
                )}
              </Card>
            );
          })}
        </>
      )}

      {/* Share Achievement Modal */}
      {showTargetModal && (
      <Modal
        visible={showTargetModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowTargetModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 22, paddingLeft: Math.max(22, insets.left), paddingRight: Math.max(22, insets.right) }}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowTargetModal(false)}
          />
          <Card style={{ width: '100%', maxWidth: Math.min(rl.modalMaxWidth, 460), padding: 18, marginBottom: Math.max(0, insets.bottom) }}>
            <Text accessibilityRole="header" style={[styles.chartTitle, { color: colors.text }]}>
              {isHant ? `設定目標體重 (${useLb ? 'lb' : 'kg'})` : isZh ? `设定目标体重 (${useLb ? 'lb' : 'kg'})` : isEs ? `Peso Objetivo (${useLb ? 'lb' : 'kg'})` : txf(language, "Set Target Weight ({0})", useLb ? 'lb' : 'kg')}
            </Text>
            <TextInput
              value={targetWeightInput}
              onChangeText={setTargetWeightInput}
              maxLength={8}
              keyboardType="decimal-pad"
              returnKeyType="done"
              autoFocus
              onSubmitEditing={() => {
                void handleSaveTargetWeight();
              }}
              placeholder={isZh ? '例如 60.0（留空清除）' : useLb ? 'e.g. 135.0' : 'e.g. 60.0'}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? `設定目標體重 (${useLb ? 'lb' : 'kg'})` : isZh ? `设定目标体重 (${useLb ? 'lb' : 'kg'})` : isEs ? `Peso Objetivo (${useLb ? 'lb' : 'kg'})` : txf(language, "Set Target Weight ({0})", useLb ? 'lb' : 'kg')}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 16,
                color: colors.text,
                backgroundColor: colors.backgroundSecondary,
                marginBottom: 14,
              }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '取消' : tx(language, "Cancel")}
                style={{ flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: colors.divider, alignItems: 'center' }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowTargetModal(false);
                }}
              >
                <Text style={{ fontWeight: '700', color: colors.text }}>{isZh ? '取消' : tx(language, "Cancel")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '保存' : tx(language, "Save")}
                style={{ flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center' }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  void handleSaveTargetWeight();
                }}
              >
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>{isZh ? '保存' : tx(language, "Save")}</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {showShareModal && (
      <Modal
        visible={showShareModal}
        animationType="slide"
        statusBarTranslucent
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowShareModal(false)}
      >
        <View
          accessibilityViewIsModal
          style={[
            styles.shareModalContainer,
            {
              backgroundColor: colors.background,
              paddingLeft: insets.left,
              paddingRight: insets.right,
            },
          ]}
        >
          <View
            style={[
              styles.shareModalHeader,
              {
                paddingTop: Math.max(16, insets.top + 8),
                maxWidth: rl.singleColumnMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
            ]}
          >
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={() => setShowShareModal(false)}
            >
              <Text style={[styles.shareModalCloseText, { color: colors.text }]}>✕</Text>
            </TouchableOpacity>
            <Text accessibilityRole="header" style={[styles.shareModalTitle, { color: colors.text }]}>
              {isZh ? '分享成就' : isEs ? 'Compartir' : tx(language, "Share Achievement")}
            </Text>
            <View style={{ width: 20 }} />
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.shareModalContent}
            contentContainerStyle={[
              styles.shareModalScrollContent,
              {
                maxWidth: rl.singleColumnMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
            ]}
          >
            <AchievementShareCard
              stats={achievementShareStats}
              unlockedAchievements={unlockedAchievementIds}
              language={language}
              colors={colors}
            />
          </ScrollView>
        </View>
      </Modal>
      )}

      {showReportModal && (
      <Modal
        visible={showReportModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowReportModal(false)}
      >
        <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.58)', justifyContent: 'center', alignItems: 'center', padding: 20, paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right) }}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowReportModal(false)}
          />
          <View style={{ width: '100%', maxWidth: Math.min(rl.modalMaxWidth, 480), maxHeight: '90%', marginBottom: Math.max(0, insets.bottom) }}>
            <ScrollView showsVerticalScrollIndicator={false}>
            <View
              ref={reportCardRef}
              collapsable={false}
              style={{
                backgroundColor: colors.card,
                borderRadius: 20,
                padding: 20,
                borderWidth: 1,
                borderColor: safeHexAlpha(colors.primary, '44'),
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 0.5 }}>
                {isHant ? '🪷 過午不食 · 30 天蛻變戰報' : isZh ? '🪷 过午不食 · 30 天蜕变战报' : isEs ? '🪷 NOONFAST · REPORTE 30 DÍAS' : tx(language, "🪷 NOONFAST · 30-DAY REPORT")}
              </Text>
              <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 4, marginBottom: 14 }}>
                {isHant ? '近 30 日節律成果總覽' : isZh ? '近 30 日节律成果总览' : isEs ? 'Tu Progreso de 30 Días' : tx(language, "Your 30-Day Transformation")}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                {[
                  {
                    val: `${heatmap30.completedCount}/30`,
                    lbl: isHant ? '達成天數' : isZh ? '达成天数' : isEs ? 'Días Logrados' : tx(language, "Days Hit"),
                  },
                  {
                    val: `${stats.currentStreak}d`,
                    lbl: isHant ? '當前連勝' : isZh ? '当前连胜' : isEs ? 'Racha' : tx(language, "Streak"),
                  },
                  {
                    val: `${stats.totalHoursSaved}h`,
                    lbl: isHant ? '累計斷食' : isZh ? '累计断食' : isEs ? 'Horas Ayuno' : tx(language, "Fasted Hours"),
                  },
                  {
                    val:
                      stats.totalWeightLost > 0
                        ? formatWeight(stats.totalWeightLost)
                        : `${heatmap30.ratePercent}%`,
                    lbl:
                      stats.totalWeightLost > 0
                        ? isHant ? '體重變化' : isZh ? '体重变化' : isEs ? 'Peso Perdido' : tx(language, "Weight Lost")
                        : isHant ? '30日達成率' : isZh ? '30日达成率' : isEs ? 'Tasa 30d' : tx(language, "30d Rate"),
                  },
                ].map((m, idx) => (
                  <View
                    key={idx}
                    style={{
                      width: '47%',
                      backgroundColor: colors.backgroundSecondary,
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <Text style={{ fontSize: 19, fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>{m.val}</Text>
                    <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>{m.lbl}</Text>
                  </View>
                ))}
              </View>
              <Text style={{ fontSize: 11, color: colors.textLight, textAlign: 'center' }}>
                {isHant ? '「過午不食」東方節律輕斷食' : isZh ? '「过午不食」东方节律轻断食' : tx(language, "NoonFast · Circadian Zen Fasting")}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, "Close")}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center' }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowReportModal(false);
                }}
              >
                <Text style={{ fontWeight: '700', color: colors.text }}>{isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, "Close")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  isProUnlocked
                    ? isHant ? '分享戰報' : isZh ? '分享战报' : isEs ? 'Compartir' : tx(language, "📤 Share Card")
                    : isZh ? '分享 (Pro 🔒)' : tx(language, "📤 Share (Pro 🔒)")
                }
                style={{ flex: 1.4, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' }}
                onPress={async () => {
                  if (sharingReportRef.current) return;
                  sharingReportRef.current = true;
                  void Haptics.selectionAsync().catch(() => {});
                  try {
                    if (!isProUnlocked) {
                      setShowReportModal(false);
                      const proMsg = isHant
                        ? '高清匯出分享 30 天蛻變戰報屬於全享 Pro 權益（支援 7 天免費試用）'
                        : isZh
                        ? '高清导出分享 30 天蜕变战报属于全享 Pro 权益（支持 7 天免费试用）'
                        : isEs
                        ? 'Exportar el reporte de 30 días requiere NoonFast Pro.'
                        : tx(language, "Sharing the 30-Day Transformation Report is included in NoonFast Pro.");
                      scheduleModalSwap(modalSwapTimerRef, () => openProStore(proMsg, 'pro'));
                      return;
                    }
                    const uri = await captureRef(reportCardRef, { format: 'png', quality: 1 });
                    if (!isMountedRef.current) return;
                    const canShare = uri ? await isAvailableAsync() : false;
                    if (!isMountedRef.current) return;
                    if (uri && canShare) {
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                      await shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
                    } else if (isMountedRef.current) {
                      Alert.alert(
                        isZh ? '分享' : tx(language, 'Share'),
                        isHant ? '目前無法匯出圖片，請直接截圖分享' : isZh ? '当前无法导出图片，请直接截图分享' : tx(language, "Please take a screenshot to share.")
                      );
                    }
                  } catch {
                    if (isMountedRef.current) {
                      Alert.alert(
                        isZh ? '分享' : tx(language, 'Share'),
                        isHant ? '目前無法匯出圖片，請直接截圖分享' : isZh ? '当前无法导出图片，请直接截图分享' : tx(language, "Please take a screenshot to share.")
                      );
                    }
                  } finally {
                    sharingReportRef.current = false;
                  }
                }}
              >
                <Text style={{ fontWeight: '800', color: '#FFFFFF' }}>
                  {isProUnlocked
                    ? isHant ? '📤 分享戰報' : isZh ? '📤 分享战报' : isEs ? '📤 Compartir' : tx(language, "📤 Share Card")
                    : isZh ? '📤 分享 (Pro 🔒)' : tx(language, "📤 Share (Pro 🔒)")}
                </Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}
      {showMeditationShare && (
        <MeditationShareCard
          practiceRecords={practiceRecords}
          totalMinutes={stats.totalMeditationMinutes || 0}
          sessionCount={stats.meditationSessionCount || 0}
          longestSession={stats.longestMeditationSession || 0}
          language={language}
          colors={colors}
          selectedStampId={settings.selectedStampId}
          initialPosterStyle={
            settings.posterStyle || (isDarkMode ? 'midnight_ink' : 'xuan_paper')
          }
          practitionerBadge={practitionerBadge}
          onClose={handleCloseMeditationShare}
        />
      )}
      <WeeklyInsightReportModal
        visible={showWeeklyInsight}
        onClose={handleCloseWeeklyInsight}
        report={weeklyInsight}
        colors={colors}
        language={language}
      />
      <ScriptureStatsModal
        visible={showScriptureStats}
        onClose={handleCloseScriptureStats}
        statsMap={scriptureListeningStats}
        colors={colors}
        language={language}
      />
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F2E9',
  },
  content: {
    padding: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: '#265947',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  tabTextActive: {
    color: '#fff',
  },
  curveContainer: {
    marginBottom: 14,
  },
  chartCard: {
    marginBottom: 16,
    padding: 16,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  statItem: {
    width: '48.5%',
    padding: 16,
    marginBottom: 10,
    alignItems: 'center',
  },
  fullWidthCard: {
    width: '100%',
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 0,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
    color: '#265947',
  },
  statIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statHint: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 12,
  },
  weightRecordCard: {
    marginBottom: 8,
    padding: 12,
  },
  weightRecordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  weightDate: {
    fontSize: 14,
    color: '#666',
  },
  weightValue: {
    fontSize: 18,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
    color: '#333',
  },
  weightNote: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  achievementSummary: {
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  achievementCount: {
    fontSize: 36,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
    color: '#265947',
  },
  achievementLabel: {
    fontSize: 14,
    color: '#666',
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
  },
  achievementCardLocked: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    opacity: 0.6,
  },
  achievementIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  achievementIcon: {
    fontSize: 24,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  achievementTitleLocked: {
    color: '#999',
  },
  achievementDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  achievementDescLocked: {
    color: '#999',
  },
  achievementUnlocked: {
    fontSize: 24,
    color: '#4CAF50',
  },
  shareAchievementButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  shareAchievementButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  shareModalContainer: {
    flex: 1,
  },
  shareModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  shareModalCloseText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  shareModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  shareModalContent: {
    flex: 1,
  },
  shareModalScrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  heatmapCard: {
    marginTop: 14,
    padding: 16,
  },
  heatmapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heatmapRateBadge: {
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatmapCell: {
    width: '12.5%',
    aspectRatio: 1,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatmapCellText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heatmapLegendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 10,
  },
  heatmapLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heatmapDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  heatmapLegendText: {
    fontSize: 11,
  },
  targetCard: {
    marginBottom: 14,
    padding: 16,
  },
  targetStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
  targetProgressTrack: {
    height: 9,
    borderRadius: 5,
    overflow: 'hidden',
  },
  targetProgressFill: {
    height: '100%',
    borderRadius: 5,
  },
});
