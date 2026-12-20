import React, { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import type { FastingTier, PauseReason, WeeklySchedule } from '../types';
import type { PhysiologicalStageId } from '../utils/fastingRhythm';
import {
  CLEAN_FAST_DRINKS,
  FASTING_TIERS,
  OMAD_MEAL_WINDOW_PRESETS,
  PAUSE_REASONS,
  PHYSIOLOGICAL_STAGE_GUIDES,
  computeCutoffStartEpochMs,
  evaluateConsecutiveExtendedFasts,
  evaluateExtendedFastSafetyLock,
  evaluateOmadEligibility,
  formatMinutesHm,
  getEffectiveDaySchedule,
  getRecommendedTier,
  getSundialRhythmState,
  localizeCleanFastDrink,
  localizeCompactWeekday,
  localizePhysiologicalStageShort,
  localizeWeeklyRestShort,
  resolveEffectiveTierWindow,
  shouldAutoCheckInOnFastComplete,
  toZhHantFastingRhythmText,
} from '../utils/fastingRhythm';
import {
  localizeFastingTier,
  localizePauseReason,
  localizeSundialQuickActionCopy,
  localizeSundialStage,
} from '../utils/fastingRhythmLocale';
import { localizeOmadSafetyCopy } from '../utils/omadSafetyLocale';
import { addLocalDays, formatClockHour, getLocalDateString, isChineseLanguage } from '../utils/date';
import { getSolarTermInfo, toZhHantSolarTermText } from '../utils/solarTerm';
import {
  getQiZhengHourSnapshot,
  localizeQiZhengLuminaryShort,
  toZhHantQiZhengText,
} from '../utils/qizheng';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';

interface SundialCompassCardProps {
  onOpenFastingTimer: () => void;
  onOpenZenPoster: () => void;
  onOpenHungerRescue: () => void;
  onOpenQiZheng?: () => void;
}

const STAGE_ORDER: Array<{
  id: PhysiologicalStageId;
  hours: string;
  zh: string;
  zhHant: string;
  en: string;
  es: string;
}> = [
  { id: 'digestion', hours: '0-4h', zh: '消化', zhHant: '消化', en: 'Digest', es: 'Digest.' },
  { id: 'steady_glucose', hours: '4-12h', zh: '稳糖', zhHant: '穩糖', en: 'Steady', es: 'Estable' },
  { id: 'fat_burn', hours: '12-16h', zh: '燃脂', zhHant: '燃脂', en: 'Burn', es: 'Quema' },
  { id: 'autophagy', hours: '16h+', zh: '清明', zhHant: '清明', en: 'Clear', es: 'Claridad' },
];

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export const SundialCompassCard: React.FC<SundialCompassCardProps> = React.memo(({
  onOpenFastingTimer,
  onOpenZenPoster,
  onOpenHungerRescue,
  onOpenQiZheng,
}) => {
  const {
    colors,
    settings,
    updateSettings,
    activeFasting,
    fastingSessions,
    stats,
    language,
    isProUnlocked,
    canActivatePausePassThisMonth,
    recordPausePassUsage,
    openProStore,
    startFastingSession,
    completeFastingSession,
    cancelFastingSession,
    addWater,
  } = useApp();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const [now, setNow] = useState(() => new Date());
  const [showTierModal, setShowTierModal] = useState(false);
  const [modalTab, setModalTab] = useState<'tier' | 'flex'>('tier');
  const [showStageModal, setShowStageModal] = useState(false);
  const [showOmadSafetyModal, setShowOmadSafetyModal] = useState(false);
  const [omadSafetyChecked, setOmadSafetyChecked] = useState(false);
  const [omadLiabilityChecked, setOmadLiabilityChecked] = useState(false);
  const [omadSafetyFromWeekday, setOmadSafetyFromWeekday] = useState<number | null>(null);
  const [electrolyteLogged, setElectrolyteLogged] = useState(false);
  const [stageModalTab, setStageModalTab] = useState<'stages' | 'drinks'>('stages');
  const [selectedStageId, setSelectedStageId] = useState<PhysiologicalStageId>('digestion');
  const [pauseDays, setPauseDays] = useState<1 | 3 | 7>(1);
  const [pauseReason, setPauseReason] = useState<PauseReason>('social');
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updatingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearModalSwapTimer(modalSwapTimerRef);
    };
  }, []);

  useForegroundInterval(() => {
    const nextNow = new Date();
    setNow((prev) =>
      prev.getMinutes() === nextNow.getMinutes() &&
      prev.getHours() === nextNow.getHours() &&
      prev.getDate() === nextNow.getDate()
        ? prev
        : nextNow
    );
  }, 30000);

  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantFastingRhythmText(s) : s);
  const daySchedule = getEffectiveDaySchedule(now, settings);
  const currentTierId: FastingTier = Object.prototype.hasOwnProperty.call(FASTING_TIERS, daySchedule.tierId)
    ? daySchedule.tierId
    : 'classic';
  const rhythm = getSundialRhythmState(
    now,
    currentTierId,
    activeFasting,
    resolveEffectiveTierWindow(settings, isProUnlocked)
  );
  const omadCopy = localizeOmadSafetyCopy(language);
  const omadEligibility = evaluateOmadEligibility({
    completedDays: stats.completedDays,
    totalMeditationMinutes: stats.totalMeditationMinutes,
    totalStandingMeditationMinutes: stats.totalStandingMeditationMinutes,
  });
  const safetyLock = evaluateExtendedFastSafetyLock(now, settings);
  const consecutiveExtended = evaluateConsecutiveExtendedFasts(fastingSessions, now);
  const solarTerm = getSolarTermInfo(now);
  const qiZheng = getQiZhengHourSnapshot(now);
  const recommendedTier = getRecommendedTier(stats.completedDays);
  const localizedStage = localizeSundialStage(rhythm.stage, language);
  const localizedRecommendedTier = localizeFastingTier(FASTING_TIERS[recommendedTier], language);
  const isReferenceFasting = !rhythm.hasActiveTimer && rhythm.mode === 'fasting';
  const cutoffLabel = formatClockHour(rhythm.tier.cutoffHour, isZh, !isZh);
  const quickActionCopy = localizeSundialQuickActionCopy(language, cutoffLabel, rhythm.tier.fastingHours);

  const size = rl.isNarrowCover ? rs(100) : rs(126);
  const strokeWidth = rl.isNarrowCover ? rs(8.5) : rs(10);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeDialProgress = Number.isFinite(rhythm.dialProgress)
    ? Math.max(0, Math.min(1, rhythm.dialProgress))
    : 0;
  const dashOffset = circumference * (1 - safeDialProgress);
  const ringColor =
    daySchedule.status !== 'active'
      ? colors.info
      : rhythm.mode === 'fasting'
      ? colors.primary
      : colors.warning;

  const handleSelectTier = async (tierId: FastingTier) => {
    if (updatingRef.current) return;
    if (tierId === 'omad' && safetyLock.blocked) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(
        safetyLock.reason === 'menstrual_cycle'
          ? omadCopy.cycleBlockTitle
          : omadCopy.recoveryPauseBlockTitle,
        safetyLock.reason === 'menstrual_cycle'
          ? omadCopy.cycleBlockBody
          : omadCopy.recoveryPauseBlockBody
      );
      return;
    }
    if (tierId === 'omad' && !omadEligibility.unlocked) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(
        omadCopy.gateAlertTitle,
        omadCopy.formatGateAlertBody(omadEligibility.meditationHours, omadEligibility.completedDays)
      );
      return;
    }
    if (tierId === 'omad' && !settings.omadSafetyAcknowledged) {
      void Haptics.selectionAsync().catch(() => {});
      setShowTierModal(false);
      setOmadSafetyChecked(false);
      setOmadLiabilityChecked(false);
      setOmadSafetyFromWeekday(null);
      scheduleModalSwap(modalSwapTimerRef, () => setShowOmadSafetyModal(true));
      return;
    }
    updatingRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      await updateSettings({
        fastingTier: tierId,
        customCutoffHour: undefined,
        customFastingHours: undefined,
        ...(tierId === 'omad' ? { omadMealCutoffHour: settings.omadMealCutoffHour ?? 13 } : {}),
      });
      if (isMountedRef.current) setShowTierModal(false);
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleConfirmOmadSafety = async () => {
    if (updatingRef.current || !omadSafetyChecked || !omadLiabilityChecked) return;
    updatingRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      const agreedAt = Date.now();
      if (omadSafetyFromWeekday !== null) {
        const nextWeekly: WeeklySchedule = {
          ...(settings.weeklySchedule || {}),
          [omadSafetyFromWeekday]: 'omad',
        };
        await updateSettings({
          weeklySchedule: nextWeekly,
          omadSafetyAcknowledged: true,
          omadDisclaimerAgreedAt: agreedAt,
          omadMealCutoffHour: settings.omadMealCutoffHour ?? 13,
        });
      } else {
        await updateSettings({
          fastingTier: 'omad',
          omadMealCutoffHour: settings.omadMealCutoffHour ?? 13,
          omadSafetyAcknowledged: true,
          omadDisclaimerAgreedAt: agreedAt,
          customCutoffHour: undefined,
          customFastingHours: undefined,
        });
      }
      if (isMountedRef.current) {
        setShowOmadSafetyModal(false);
        setOmadSafetyFromWeekday(null);
      }
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleSelectOmadPreset = async (cutoffHour: number) => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      await updateSettings({
        fastingTier: 'omad',
        omadMealCutoffHour: cutoffHour,
        customCutoffHour: undefined,
        customFastingHours: undefined,
      });
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleLogElectrolyte = async () => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await addWater(250, 'electrolyte');
      if (isMountedRef.current) setElectrolyteLogged(true);
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const cycleWeekday = async (weekday: number) => {
    if (updatingRef.current) return;
    const baseTier: FastingTier = settings.fastingTier || 'classic';
    const current =
      settings.weeklySchedule && Object.prototype.hasOwnProperty.call(settings.weeklySchedule, weekday)
        ? settings.weeklySchedule[weekday] || baseTier
        : baseTier;
    const order: (FastingTier | 'rest')[] = omadEligibility.unlocked
      ? ['omad', 'classic', 'intermediate', 'beginner', 'rest']
      : ['classic', 'intermediate', 'beginner', 'rest'];
    const nextVal = order[(order.indexOf(current) + 1) % order.length];
    if (nextVal === 'omad' && !settings.omadSafetyAcknowledged) {
      void Haptics.selectionAsync().catch(() => {});
      setShowTierModal(false);
      setOmadSafetyChecked(false);
      setOmadLiabilityChecked(false);
      setOmadSafetyFromWeekday(weekday);
      scheduleModalSwap(modalSwapTimerRef, () => setShowOmadSafetyModal(true));
      return;
    }
    updatingRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      const nextWeekly: WeeklySchedule = { ...(settings.weeklySchedule || {}), [weekday]: nextVal };
      await updateSettings({ weeklySchedule: nextWeekly });
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const activatePause = async () => {
    if (updatingRef.current) return;
    if (!canActivatePausePassThisMonth) {
      void Haptics.selectionAsync().catch(() => {});
      setShowTierModal(false);
      const msg = isZh
        ? (isHant
            ? '本月免費護航暫停券已使用 1 次，升級全享 Pro 可每月不限次數守護連勝'
            : '本月免费护航暂停券已使用 1 次，升级全享 Pro 可每月不限次数守护连胜')
        : isEs
        ? 'Ya usaste tu pase de pausa gratis de este mes. Mejora a NoonFast Pro para tener pases ilimitados.'
        : tx(language, "You used your 1 free Pause Pass this month. Upgrade to NoonFast Pro for unlimited monthly passes.");
      scheduleModalSwap(modalSwapTimerRef, () => openProStore(msg, 'pro'));
      return;
    }
    updatingRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      const today = getLocalDateString();
      const endDate = addLocalDays(today, pauseDays - 1);
      await updateSettings({
        pausePass: { active: true, reason: pauseReason, startDate: today, endDate },
      });
      await recordPausePassUsage();
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const cancelPause = async () => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      await updateSettings({ pausePass: null });
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleQuickStartFromCutoff = async () => {
    if (updatingRef.current) return;
    if (rhythm.tier.fastingHours >= 20 && safetyLock.blocked) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(
        safetyLock.reason === 'menstrual_cycle'
          ? omadCopy.cycleBlockTitle
          : omadCopy.recoveryPauseBlockTitle,
        safetyLock.reason === 'menstrual_cycle'
          ? omadCopy.cycleBlockBody
          : omadCopy.recoveryPauseBlockBody
      );
      return;
    }
    updatingRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const startMs = computeCutoffStartEpochMs(new Date(), rhythm.tier.cutoffHour);
      await startFastingSession(rhythm.tier.fastingHours, startMs);
      if (isMountedRef.current) setNow(new Date());
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleQuickStartNow = async () => {
    if (updatingRef.current) return;
    if (rhythm.tier.fastingHours >= 20 && safetyLock.blocked) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(
        safetyLock.reason === 'menstrual_cycle'
          ? omadCopy.cycleBlockTitle
          : omadCopy.recoveryPauseBlockTitle,
        safetyLock.reason === 'menstrual_cycle'
          ? omadCopy.cycleBlockBody
          : omadCopy.recoveryPauseBlockBody
      );
      return;
    }
    updatingRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      await startFastingSession(rhythm.tier.fastingHours);
      if (isMountedRef.current) setNow(new Date());
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleQuickCompleteFast = async () => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await completeFastingSession();
      if (isMountedRef.current) setNow(new Date());
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleQuickCancelFast = async () => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      await cancelFastingSession();
      if (isMountedRef.current) setNow(new Date());
    } catch {
      /* ignore storage errors */
    } finally {
      updatingRef.current = false;
    }
  };

  const handleQuickEndFast = () => {
    if (updatingRef.current || !activeFasting) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const elapsedMinutes = Math.max(0, Math.round((Date.now() - activeFasting.startTime) / 60_000));
    const elapsedHours = elapsedMinutes / 60;
    const elapsedLabel = formatMinutesHm(elapsedMinutes, isZh);
    const qualifiesAutoCheckIn = shouldAutoCheckInOnFastComplete({
      elapsedHours,
      targetDurationHours: activeFasting.durationHours,
      alreadyCheckedCompletedToday: false,
    });
    const body = qualifiesAutoCheckIn
      ? quickActionCopy.formatEndAlertBodyAuto(elapsedLabel)
      : quickActionCopy.formatEndAlertBodyShort(elapsedLabel);
    Alert.alert(quickActionCopy.endFastAlertTitle, body, [
      {
        text: quickActionCopy.endFastKeepGoing,
        style: 'cancel',
      },
      {
        text: quickActionCopy.endFastConfirmCancel,
        style: 'destructive',
        onPress: () => {
          void handleQuickCancelFast();
        },
      },
      {
        text: quickActionCopy.endFastConfirmComplete,
        onPress: () => {
          void handleQuickCompleteFast();
        },
      },
    ]);
  };

  const handleEmergencySymptomStop = () => {
    if (updatingRef.current || !activeFasting) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    Alert.alert(omadCopy.emergencyStopTitle, omadCopy.emergencyStopBody, [
      { text: quickActionCopy.endFastKeepGoing, style: 'cancel' },
      {
        text: omadCopy.emergencyStopDiscardBtn,
        style: 'destructive',
        onPress: () => {
          void handleQuickCancelFast();
        },
      },
      {
        text: omadCopy.emergencyStopSaveBtn,
        onPress: () => {
          void handleQuickCompleteFast();
        },
      },
    ]);
  };

  const pauseMeta = PAUSE_REASONS.find((r) => r.id === daySchedule.pauseReason);

  return (
    <>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.topRow}>
          <View style={[styles.shichenPill, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.shichenText, { color: colors.text }]} numberOfLines={1}>
              {isZh ? `${zhText(rhythm.shichen.nameZh)} · ${isHant ? toZhHantSolarTermText(solarTerm.nameZh) : solarTerm.nameZh}` : `${tx(language, rhythm.shichen.nameEn)} · ${tx(language, solarTerm.nameEn)}`}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              daySchedule.status === 'paused'
                ? isZh ? (isHant ? '護航暫停中' : '护航暂停中') : isEs ? 'En Pausa' : tx(language, "Paused ▾")
                : daySchedule.status === 'rest'
                ? isZh ? (isHant ? '彈性休養日' : '弹性休养日') : isEs ? 'Día Libre' : tx(language, "Rest Day ▾")
                : isZh
                ? `${zhText(rhythm.tier.nameZh)} (${rhythm.tier.ratio})`
                : `${rhythm.tier.ratio} · ${formatClockHour(rhythm.tier.cutoffHour, false)}`
            }
            style={[styles.tierPill, { backgroundColor: safeHexAlpha(colors.primary, '16'), borderColor: safeHexAlpha(colors.primary, '44') }]}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setModalTab('tier');
              setShowTierModal(true);
            }}
          >
            <Text style={[styles.tierPillText, { color: colors.primary }]} numberOfLines={1}>
              {daySchedule.status === 'paused'
                ? isZh ? (isHant ? '護航暫停中 ▾' : '护航暂停中 ▾') : isEs ? 'En Pausa ▾' : tx(language, "Paused ▾")
                : daySchedule.status === 'rest'
                ? isZh ? (isHant ? '彈性休養日 ▾' : '弹性休养日 ▾') : isEs ? 'Día Libre ▾' : tx(language, "Rest Day ▾")
                : isZh
                ? `${zhText(rhythm.tier.nameZh)} (${rhythm.tier.ratio}) ▾`
                : `${rhythm.tier.ratio} · ${formatClockHour(rhythm.tier.cutoffHour, false)} ▾`}
            </Text>
          </TouchableOpacity>
        </View>

        {daySchedule.status !== 'active' && (
          <View style={[styles.pauseBanner, { backgroundColor: safeHexAlpha(colors.info, '18', '#4A7C9B'), borderColor: safeHexAlpha(colors.info, '44', '#4A7C9B') }]}>
            <Text style={[styles.pauseBannerText, { color: colors.info }]}>
              {daySchedule.status === 'paused'
                ? isZh
                  ? (isHant
                      ? `${pauseMeta?.icon || '🛡️'} 護航暫停中（${zhText(pauseMeta?.labelZh || '調養')} · 至 ${settings.pausePass?.endDate}）：連勝安全保留`
                      : `${pauseMeta?.icon || '🛡️'} 护航暂停中（${pauseMeta?.labelZh || '调养'} · 至 ${settings.pausePass?.endDate}）：连胜安全保留`)
                  : isEs
                  ? `Pausa Activa hasta ${settings.pausePass?.endDate} · Racha Protegida`
                  : txf(language, "Pause Pass Active until {0} · Streak Protected", settings.pausePass?.endDate)
                : isZh
                ? (isHant ? '🍃 今日為預設彈性休養日：安心飲食，不斷連勝' : '🍃 今日为预设弹性休养日：安心饮食，不断连胜')
                : isEs
                ? '🍃 Día de Descanso Programado · Racha Protegida'
                : tx(language, "🍃 Scheduled Flexible Rest Day · Streak Protected")}
            </Text>
          </View>
        )}

        <View style={[styles.mainRow, rl.isNarrowCover && { gap: rs(10) }]}>
          <View style={styles.dialContainer}>
            <Svg width={size} height={size} accessible={false} importantForAccessibility="no-hide-descendants">
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.divider}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={ringColor}
                strokeOpacity={isReferenceFasting ? 0.45 : 1}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            </Svg>
            <View style={styles.dialCenter}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={[styles.dialTag, { color: colors.textSecondary }]}>
                {rhythm.mode === 'eating'
                  ? isZh ? (isHant ? '進食窗口' : '进食窗口') : isEs ? 'Comiendo' : tx(language, "Eating")
                  : rhythm.hasActiveTimer
                  ? isZh ? (isHant ? '淨空輕斷' : '净空轻断') : isEs ? 'Ayunando' : tx(language, "Fasting")
                  : quickActionCopy.dialNotStartedTag}
              </Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                maxFontSizeMultiplier={1.15}
                style={[styles.dialValue, { color: colors.text }]}
              >
                {rhythm.mode === 'eating'
                  ? formatMinutesHm(rhythm.countdownMinutes, isZh)
                  : formatMinutesHm(rhythm.fastingElapsedMinutes, isZh)}
              </Text>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={[styles.dialSub, { color: colors.textLight }]}>
                {rhythm.mode === 'eating'
                  ? isZh
                    ? (isHant ? `距 ${rhythm.tier.cutoffHour}:00 止食` : `距 ${rhythm.tier.cutoffHour}:00 止食`)
                    : isEs
                    ? `hasta las ${rhythm.tier.cutoffHour}:00`
                    : txf(language, "until {0}", formatClockHour(rhythm.tier.cutoffHour, false))
                  : rhythm.hasActiveTimer
                  ? isZh
                    ? `${isHant ? '餘' : '余'} ${formatMinutesHm(rhythm.countdownMinutes, true)}`
                    : isEs
                    ? `quedan ${formatMinutesHm(rhythm.countdownMinutes, false)}`
                    : txf(language, "{0} left", formatMinutesHm(rhythm.countdownMinutes, false))
                  : quickActionCopy.dialRhythmRefSub}
              </Text>
            </View>
          </View>

          <View style={styles.infoCol}>
            <Text style={[styles.stageLabel, { color: rhythm.hasActiveTimer ? colors.primary : colors.textSecondary }]}>
              {rhythm.mode === 'fasting'
                ? `${rhythm.hasActiveTimer ? quickActionCopy.stagePrefixActive : quickActionCopy.stagePrefixRef} · ${localizedStage.title}`
                : isZh
                ? `${isHant ? '當前節律' : '当前节律'} · ${localizedStage.title}`
                : isEs
                ? `Fase · ${localizedStage.title}`
                : txf(language, "Phase · {0}", localizedStage.title)}
            </Text>
            <Text style={[styles.stageDetail, { color: colors.textSecondary }]} numberOfLines={3}>
              {rhythm.mode === 'eating'
                ? isZh ? (isHant ? toZhHantSolarTermText(solarTerm.tipZh) : solarTerm.tipZh) : tx(language, solarTerm.tipEn)
                : localizedStage.detail}
            </Text>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  rhythm.hasActiveTimer
                    ? isZh ? (isHant ? '計時中' : '计时中') : isEs ? 'Activo' : tx(language, "Timer")
                    : isZh ? (isHant ? '單次斷食' : '单次断食') : isEs ? 'Reloj' : tx(language, "Timer")
                }
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  onOpenFastingTimer();
                }}
              >
                <Text style={styles.actionBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {rhythm.hasActiveTimer
                    ? isZh ? (isHant ? '計時中' : '计时中') : isEs ? 'Activo' : tx(language, "Timer")
                    : isZh ? (isHant ? '單次斷食' : '单次断食') : isEs ? 'Reloj' : tx(language, "Timer")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? (isHant ? '節氣日簽' : '节气日签') : isEs ? 'Postal' : tx(language, "Poster")}
                style={[styles.posterBtn, { borderColor: colors.warning, backgroundColor: safeHexAlpha(colors.warning, '14', '#C48329') }]}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  onOpenZenPoster();
                }}
              >
                <Text style={[styles.posterBtnText, { color: colors.warning }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {isZh ? (isHant ? '節氣日簽' : '节气日签') : isEs ? 'Postal' : tx(language, "Poster")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? (isHant ? '抗餓急救' : '抗饿急救') : isEs ? 'SOS' : tx(language, "SOS")}
                style={[styles.rescueBtn, { borderColor: colors.error, backgroundColor: safeHexAlpha(colors.error, '12', '#D94F4F') }]}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  onOpenHungerRescue();
                }}
              >
                <Text style={[styles.rescueBtnText, { color: colors.error }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {isZh ? (isHant ? '抗餓急救' : '抗饿急救') : isEs ? 'SOS' : tx(language, "SOS")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {daySchedule.status === 'active' && (
          <View style={styles.quickBarRow}>
            {rhythm.hasActiveTimer ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={quickActionCopy.endFastBtn}
                style={[styles.quickPrimaryBtn, { backgroundColor: colors.primary }]}
                onPress={handleQuickEndFast}
              >
                <Text style={styles.quickPrimaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {quickActionCopy.endFastBtn}
                </Text>
              </TouchableOpacity>
            ) : rhythm.mode === 'fasting' ? (
              <>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={quickActionCopy.startFromCutoffBtn}
                  style={[styles.quickPrimaryBtn, { flex: 2, backgroundColor: colors.primary }]}
                  onPress={() => {
                    void handleQuickStartFromCutoff();
                  }}
                >
                  <Text style={styles.quickPrimaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                    {quickActionCopy.startFromCutoffBtn}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={quickActionCopy.startNowShortBtn}
                  style={[
                    styles.quickSecondaryBtn,
                    {
                      flex: 1,
                      borderColor: colors.primary,
                      backgroundColor: safeHexAlpha(colors.primary, '12', '#2E7D5E'),
                    },
                  ]}
                  onPress={() => {
                    void handleQuickStartNow();
                  }}
                >
                  <Text style={[styles.quickSecondaryBtnText, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {quickActionCopy.startNowShortBtn}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={quickActionCopy.startFromEatingBtn}
                style={[styles.quickPrimaryBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  void handleQuickStartNow();
                }}
              >
                <Text style={styles.quickPrimaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {quickActionCopy.startFromEatingBtn}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {rhythm.tier.id === 'omad' && rhythm.mode === 'eating' && !rhythm.hasActiveTimer && (
          <View
            style={[
              styles.omadBanner,
              {
                backgroundColor: safeHexAlpha(colors.warning, '18', '#C48329'),
                borderColor: safeHexAlpha(colors.warning, '48', '#C48329'),
              },
            ]}
          >
            <Text style={[styles.omadBannerTitle, { color: colors.warning }]}>
              🍽️ {omadCopy.omadEatingBannerTitle} · {formatMinutesHm(rhythm.countdownMinutes, isZh)}
            </Text>
            <Text style={[styles.omadBannerText, { color: colors.textSecondary }]}>
              {omadCopy.omadNutritionTip}
            </Text>
          </View>
        )}

        {consecutiveExtended.shouldRecommendRecoveryDay &&
          (rhythm.tier.id === 'omad' || (activeFasting && activeFasting.durationHours >= 22)) && (
            <View
              style={[
                styles.omadBanner,
                {
                  backgroundColor: safeHexAlpha(colors.success, '14', '#2E7D32'),
                  borderColor: safeHexAlpha(colors.success, '44', '#2E7D32'),
                },
              ]}
            >
              <Text style={[styles.omadBannerTitle, { color: colors.success }]}>
                {omadCopy.consecutiveRecoveryBannerTitle}
              </Text>
              <Text style={[styles.omadBannerText, { color: colors.textSecondary }]}>
                {omadCopy.formatConsecutiveRecoveryBody(
                  Math.max(consecutiveExtended.consecutiveDays, consecutiveExtended.recent7DayCount)
                )}
              </Text>
            </View>
          )}

        {rhythm.hasActiveTimer &&
          activeFasting &&
          (rhythm.fastingElapsedMinutes >= 18 * 60 || activeFasting.durationHours >= 20) && (
            <View
              style={[
                styles.electrolyteGuardBox,
                {
                  backgroundColor: safeHexAlpha(colors.info, '14', '#4A7C9B'),
                  borderColor: safeHexAlpha(colors.info, '40', '#4A7C9B'),
                },
              ]}
            >
              <Text style={[styles.electrolyteGuardTitle, { color: colors.info }]}>
                {omadCopy.inFastGuardTitle}
              </Text>
              <Text style={[styles.electrolyteGuardBody, { color: colors.textSecondary }]}>
                {omadCopy.inFastGuardBody}
              </Text>
              <View style={styles.electrolyteGuardRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    electrolyteLogged ? omadCopy.electrolyteLoggedToast : omadCopy.logElectrolyteBtn
                  }
                  style={[styles.electrolyteBtn, { backgroundColor: colors.info }]}
                  onPress={() => {
                    void handleLogElectrolyte();
                  }}
                >
                  <Text
                    style={styles.electrolyteBtnText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                  >
                    {electrolyteLogged
                      ? `✓ ${omadCopy.electrolyteLoggedToast}`
                      : omadCopy.logElectrolyteBtn}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={omadCopy.safeExitBtn}
                  style={[
                    styles.safeStopBtn,
                    {
                      borderColor: colors.error,
                      backgroundColor: safeHexAlpha(colors.error, '12', '#D94F4F'),
                    },
                  ]}
                  onPress={handleEmergencySymptomStop}
                >
                  <Text style={[styles.safeStopBtnText, { color: colors.error }]} numberOfLines={1}>
                    {omadCopy.safeExitBtn}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.disclaimerFoot, { color: colors.textLight }]}>
                {omadCopy.shortDisclaimerFoot}
              </Text>
            </View>
          )}

        <View accessibilityRole="tablist" style={styles.stageTrackRow}>
          {STAGE_ORDER.map((item, idx) => {
            const active = rhythm.mode === 'fasting' && idx === rhythm.stage.index;
            const passed = rhythm.mode === 'fasting' && idx < rhythm.stage.index;
            const stageShortLabel = localizePhysiologicalStageShort(item.id, language);
            return (
              <TouchableOpacity
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${item.hours} ${stageShortLabel}`}
                style={[
                  styles.stageChip,
                  {
                    backgroundColor: active
                      ? safeHexAlpha(colors.primary, '20')
                      : passed
                      ? safeHexAlpha(colors.success, '18', '#2E7D32')
                      : colors.backgroundSecondary,
                    borderColor: active ? colors.primary : 'transparent',
                  },
                ]}
                activeOpacity={0.78}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setSelectedStageId(item.id);
                  setStageModalTab('stages');
                  setShowStageModal(true);
                }}
              >
                <Text
                  style={[
                    styles.stageChipHours,
                    { color: active ? colors.primary : passed ? colors.success : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {item.hours}
                </Text>
                <Text
                  style={[
                    styles.stageChipText,
                    { color: active ? colors.primary : passed ? colors.success : colors.textLight },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                >
                  {stageShortLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isZh ? (isHant ? '點擊階段看代謝機理 · 斷食期可飲白名單 ⓘ' : '点击阶段看代谢机理 · 断食期可饮白名单 ⓘ') : isEs ? 'Toca cada fase · Guía de bebidas limpias ⓘ' : tx(language, "Tap any stage for science · Clean-fast drink guide ⓘ")}
          style={styles.stageGuideHintRow}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setSelectedStageId(rhythm.stage.id);
            setStageModalTab('drinks');
            setShowStageModal(true);
          }}
        >
          <Text style={[styles.stageGuideHintText, { color: colors.primary }]}>
            {isZh ? (isHant ? '點擊階段看代謝機理 · 斷食期可飲白名單 ⓘ' : '点击阶段看代谢机理 · 断食期可饮白名单 ⓘ') : isEs ? 'Toca cada fase · Guía de bebidas limpias ⓘ' : tx(language, "Tap any stage for science · Clean-fast drink guide ⓘ")}
          </Text>
        </TouchableOpacity>

        {onOpenQiZheng && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isZh ? '24h流注' : isEs ? 'Reloj 24h' : tx(language, "24h Dial ›")}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: vs(10),
              paddingHorizontal: rs(10),
              paddingVertical: vs(8),
              borderRadius: rs(10),
              borderWidth: 1,
              borderColor: safeHexAlpha(qiZheng.luminary.color, '44'),
              backgroundColor: safeHexAlpha(qiZheng.luminary.color, '12'),
            }}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              onOpenQiZheng();
            }}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, flex: 1 }} numberOfLines={1}>
              {isZh
                ? isHant
                  ? toZhHantQiZhengText(
                      `🪐 七政值时：${qiZheng.luminary.shortZh}（${qiZheng.wangXiang.labelZh}） · ${qiZheng.meridian.shichenZh}${qiZheng.meridian.organShortZh}`
                    )
                  : `🪐 七政值时：${qiZheng.luminary.shortZh}（${qiZheng.wangXiang.labelZh}） · ${qiZheng.meridian.shichenZh}${qiZheng.meridian.organShortZh}`
                : isEs
                ? `🧭 Reloj Corporal: ${localizeQiZhengLuminaryShort(qiZheng.luminary, language)} (${tx('es', qiZheng.wangXiang.shortEn)}) · ${tx('es', qiZheng.meridian.organEn)}`
                : txf(
                    language,
                    "🧭 Body Clock: {0} ({1}) · {2}",
                    localizeQiZhengLuminaryShort(qiZheng.luminary, language),
                    tx(language, qiZheng.wangXiang.shortEn),
                    tx(language, qiZheng.meridian.organEn)
                  )}
            </Text>
            <Text style={{ fontSize: fs(11), fontWeight: '800', color: qiZheng.luminary.color, marginLeft: rs(6) }}>
              {isZh ? '24h流注 ›' : isEs ? 'Reloj 24h ›' : tx(language, "24h Dial ›")}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {showTierModal && (
      <Modal
        visible={showTierModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowTierModal(false)}
      >
        <View
          accessibilityViewIsModal
          style={[
            styles.modalOverlay,
            {
              paddingLeft: Math.max(rs(18), insets.left),
              paddingRight: Math.max(rs(18), insets.right),
            },
          ]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowTierModal(false)}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), marginBottom: Math.max(0, insets.bottom) }]}>
            <View accessibilityRole="tablist" style={[styles.modalSwitchRow, { backgroundColor: colors.backgroundSecondary }]}>
              <TouchableOpacity
                accessibilityRole="tab"
                accessibilityLabel={isZh ? (isHant ? '過午階梯' : '过午阶梯') : isEs ? 'Niveles' : tx(language, "Tiers")}
                accessibilityState={{ selected: modalTab === 'tier' }}
                style={[styles.modalSwitchBtn, modalTab === 'tier' && { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setModalTab('tier');
                }}
              >
                <Text style={[styles.modalSwitchText, { color: modalTab === 'tier' ? '#FFF' : colors.textSecondary }]}>
                  {isZh ? (isHant ? '過午階梯' : '过午阶梯') : isEs ? 'Niveles' : tx(language, "Tiers")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="tab"
                accessibilityLabel={isZh ? (isHant ? '彈性排班 & 護航暫停' : '弹性排班 & 护航暂停') : isEs ? 'Horario y Pausa' : tx(language, "Flex & Pause")}
                accessibilityState={{ selected: modalTab === 'flex' }}
                style={[styles.modalSwitchBtn, modalTab === 'flex' && { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setModalTab('flex');
                }}
              >
                <Text style={[styles.modalSwitchText, { color: modalTab === 'flex' ? '#FFF' : colors.textSecondary }]}>
                  {isZh ? (isHant ? '彈性排班 & 護航暫停' : '弹性排班 & 护航暂停') : isEs ? 'Horario y Pausa' : tx(language, "Flex & Pause")}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: vs(430) }}>
              {modalTab === 'tier' ? (
                <>
                  <Text accessibilityRole="header" style={[styles.modalSub, { color: colors.textSecondary }]}>
                    {isZh
                      ? `${isHant ? '已完成' : '已完成'} ${stats.completedDays} ${isHant ? '天' : '天'} · ${isHant ? '推薦' : '推荐'}：${localizedRecommendedTier.name}`
                      : isEs
                      ? `${stats.completedDays} días completados · Sugerido: ${localizedRecommendedTier.name}`
                      : txf(language, "{0} days done · Recommended: {1}", stats.completedDays, localizedRecommendedTier.name)}
                  </Text>
                  {(['beginner', 'intermediate', 'classic', 'omad'] as FastingTier[]).map((tierId) => {
                    const tier = FASTING_TIERS[tierId];
                    const localizedTier = localizeFastingTier(tier, language);
                    const selected = tierId === (settings.fastingTier || 'classic') && !settings.customCutoffHour;
                    const unlocked = stats.completedDays >= tier.unlockDays;
                    return (
                      <TouchableOpacity
                        key={tierId}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        accessibilityLabel={localizedTier.name}
                        style={[
                          styles.tierOption,
                          {
                            backgroundColor: selected ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                            borderColor: selected ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => {
                          void handleSelectTier(tierId);
                        }}
                      >
                        <View style={styles.tierOptionTop}>
                          <Text style={[styles.tierOptionTitle, { color: colors.text }]}>
                            {`${localizedTier.name} · ${localizedTier.window}`}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: rs(4) }}>
                            {tierId === 'omad' && (
                              <View
                                style={[
                                  styles.unlockTag,
                                  {
                                    backgroundColor: omadEligibility.unlocked
                                      ? safeHexAlpha(colors.success, '20', '#2E7D32')
                                      : safeHexAlpha(colors.warning, '20', '#C48329'),
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.unlockTagText,
                                    {
                                      color: omadEligibility.unlocked ? colors.success : colors.warning,
                                    },
                                  ]}
                                >
                                  {omadEligibility.unlocked ? omadCopy.freeBadge : omadCopy.lockedBadge}
                                </Text>
                              </View>
                            )}
                            <View
                              style={[
                                styles.unlockTag,
                                { backgroundColor: unlocked ? safeHexAlpha(colors.success, '20', '#2E7D32') : safeHexAlpha(colors.warning, '20', '#C48329') },
                              ]}
                            >
                              <Text style={[styles.unlockTagText, { color: unlocked ? colors.success : colors.warning }]}>
                                {unlocked ? (isZh ? (isHant ? '已解鎖' : '已解锁') : isEs ? 'Activo' : tx(language, "Unlocked")) : isZh ? `${isHant ? '建議' : '建议'}${tier.unlockDays}天` : isEs ? `Meta ${tier.unlockDays}d` : txf(language, "{0}d goal", tier.unlockDays)}
                              </Text>
                            </View>
                          </View>
                        </View>
                        <Text style={[styles.tierOptionDesc, { color: colors.textSecondary }]}>
                          {localizedTier.desc}
                        </Text>
                        {tierId === 'omad' && !omadEligibility.unlocked && (
                          <Text
                            style={[
                              styles.tierOptionDesc,
                              { color: colors.warning, fontWeight: '700', marginTop: vs(4) },
                            ]}
                          >
                            {omadCopy.formatGateProgressChip(
                              omadEligibility.meditationHours,
                              omadEligibility.completedDays
                            )}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}

                  {settings.fastingTier === 'omad' && !settings.customCutoffHour && (
                    <View
                      style={[
                        styles.tierOption,
                        {
                          backgroundColor: safeHexAlpha(colors.warning, '10', '#C48329'),
                          borderColor: safeHexAlpha(colors.warning, '42', '#C48329'),
                        },
                      ]}
                    >
                      <Text style={[styles.tierOptionTitle, { color: colors.text, marginBottom: vs(6) }]}>
                        🍽️ {omadCopy.omadWindowLabel}
                      </Text>
                      <View style={styles.omadPresetWrap}>
                        {OMAD_MEAL_WINDOW_PRESETS.map((preset) => {
                          const activePreset = (settings.omadMealCutoffHour ?? 13) === preset.cutoffHour;
                          const label =
                            preset.id === 'noon'
                              ? omadCopy.presetNoon
                              : preset.id === 'afternoon'
                              ? omadCopy.presetAfternoon
                              : omadCopy.presetEvening;
                          return (
                            <TouchableOpacity
                              key={preset.id}
                              accessibilityRole="radio"
                              accessibilityState={{ checked: activePreset }}
                              accessibilityLabel={label}
                              style={[
                                styles.omadPresetBtn,
                                {
                                  backgroundColor: activePreset ? colors.primary : colors.card,
                                  borderColor: activePreset ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => {
                                void handleSelectOmadPreset(preset.cutoffHour);
                              }}
                            >
                              <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.78}
                                style={[
                                  styles.omadPresetText,
                                  { color: activePreset ? '#FFFFFF' : colors.text },
                                ]}
                              >
                                {label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  <View
                    style={[
                      styles.tierOption,
                      {
                        backgroundColor: settings.customCutoffHour ? safeHexAlpha(colors.primary, '12') : colors.backgroundSecondary,
                        borderColor: settings.customCutoffHour ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View style={styles.tierOptionTop}>
                      <Text accessibilityRole="header" style={[styles.tierOptionTitle, { color: colors.text }]}>
                        {isZh ? (isHant ? '🎯 自定義每日止食與斷食窗' : '🎯 自定义每日止食与断食窗') : isEs ? '🎯 Ventana Diaria Libre' : tx(language, "🎯 Custom Daily Window")}
                      </Text>
                      <View style={[styles.unlockTag, { backgroundColor: safeHexAlpha(colors.primary, '18') }]}>
                        <Text style={[styles.unlockTagText, { color: colors.primary }]}>
                          {isProUnlocked ? 'Pro ✓' : 'Pro 🔒'}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.tierOptionDesc, { color: colors.textSecondary, marginBottom: vs(8) }]}>
                      {isZh
                        ? (isHant ? '自由設定任意止食時刻（12:00–19:00）與每日目標時長（14h–23h）' : '自由设定任意止食时刻（12:00–19:00）与每日目标时长（14h–23h）')
                        : isEs
                        ? 'Personaliza tu hora límite (12:00–19:00) y horas de ayuno (14h–23h)'
                        : tx(language, "Set your exact cutoff hour (12:00–19:00) and daily goal (14h–23h)")}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: rs(8) }}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${isZh ? '止食' : isEs ? 'Fin' : tx(language, "Cutoff")}: ${formatClockHour(settings.customCutoffHour ?? FASTING_TIERS[currentTierId].cutoffHour, isZh, false)}`}
                        style={{
                          flex: 1,
                          paddingVertical: vs(7),
                          paddingHorizontal: rs(6),
                          borderRadius: rs(8),
                          backgroundColor: colors.card,
                          borderWidth: 1,
                          borderColor: colors.border,
                          alignItems: 'center',
                        }}
                        onPress={async () => {
                          if (updatingRef.current) return;
                          void Haptics.selectionAsync().catch(() => {});
                          if (!isProUnlocked) {
                            setShowTierModal(false);
                            const msg = isZh
                              ? (isHant ? '自定義每日止食時刻與任意斷食窗口屬於全享 Pro 權益' : '自定义每日止食时刻与任意断食窗口属于全享 Pro 权益')
                              : isEs
                              ? 'La ventana diaria personalizada requiere NoonFast Pro.'
                              : tx(language, "Custom daily cutoff & fasting window require NoonFast Pro.");
                            scheduleModalSwap(modalSwapTimerRef, () => openProStore(msg, 'pro'));
                            return;
                          }
                          updatingRef.current = true;
                          try {
                            const cur = settings.customCutoffHour ?? FASTING_TIERS[currentTierId].cutoffHour;
                            const nextCutoff = cur >= 19 ? 12 : cur + 1;
                            await updateSettings({
                              customCutoffHour: nextCutoff,
                              customFastingHours: settings.customFastingHours ?? FASTING_TIERS[currentTierId].fastingHours,
                            });
                          } catch {
                            /* ignore storage errors */
                          } finally {
                            updatingRef.current = false;
                          }
                        }}
                      >
                        <Text
                          style={{ fontSize: fs(12), fontWeight: '700', fontVariant: ['tabular-nums'], color: colors.text }}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.8}
                        >
                          {isZh ? '止食' : isEs ? 'Fin' : tx(language, "Cutoff")}:{' '}
                          {formatClockHour(settings.customCutoffHour ?? FASTING_TIERS[currentTierId].cutoffHour, isZh, false)}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${isZh ? (isHant ? '時長' : '时长') : isEs ? 'Meta' : tx(language, "Fast")}: ${settings.customFastingHours ?? FASTING_TIERS[currentTierId].fastingHours}h`}
                        style={{
                          flex: 1,
                          paddingVertical: vs(7),
                          paddingHorizontal: rs(6),
                          borderRadius: rs(8),
                          backgroundColor: colors.card,
                          borderWidth: 1,
                          borderColor: colors.border,
                          alignItems: 'center',
                        }}
                        onPress={async () => {
                          if (updatingRef.current) return;
                          void Haptics.selectionAsync().catch(() => {});
                          if (!isProUnlocked) {
                            setShowTierModal(false);
                            const msg = isZh
                              ? (isHant ? '自定義每日止食時刻與任意斷食窗口屬於全享 Pro 權益' : '自定义每日止食时刻与任意断食窗口属于全享 Pro 权益')
                              : isEs
                              ? 'La ventana diaria personalizada requiere NoonFast Pro.'
                              : tx(language, "Custom daily cutoff & fasting window require NoonFast Pro.");
                            scheduleModalSwap(modalSwapTimerRef, () => openProStore(msg, 'pro'));
                            return;
                          }
                          updatingRef.current = true;
                          try {
                            const curLen = settings.customFastingHours ?? FASTING_TIERS[currentTierId].fastingHours;
                            const maxCustomLen = omadEligibility.unlocked ? 23 : 20;
                            const nextLen = curLen >= maxCustomLen ? 14 : curLen + 1;
                            await updateSettings({
                              customCutoffHour: settings.customCutoffHour ?? FASTING_TIERS[currentTierId].cutoffHour,
                              customFastingHours: nextLen,
                            });
                          } catch {
                            /* ignore storage errors */
                          } finally {
                            updatingRef.current = false;
                          }
                        }}
                      >
                        <Text
                          style={{ fontSize: fs(12), fontWeight: '700', fontVariant: ['tabular-nums'], color: colors.text }}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.8}
                        >
                          {isZh ? (isHant ? '時長' : '时长') : isEs ? 'Meta' : tx(language, "Fast")}:{' '}
                          {settings.customFastingHours ?? FASTING_TIERS[currentTierId].fastingHours}h
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.flexTitle, { color: colors.text }]}>
                    {isZh ? (isHant ? '每週彈性排班（點擊切換）' : '每周弹性排班（点击切换）') : isEs ? 'Horario Semanal (Toca para cambiar)' : tx(language, "Weekly Schedule (Tap to cycle)")}
                  </Text>
                  <View style={styles.weekdayGrid}>
                    {WEEKDAY_ORDER.map((day) => {
                      const val = settings.weeklySchedule?.[day] || (settings.fastingTier || 'classic');
                      const dayLabel = localizeCompactWeekday(day, language);
                      const shortVal =
                        val === 'rest'
                          ? localizeWeeklyRestShort(language)
                          : isEs
                          ? `${FASTING_TIERS[val].cutoffHour}h`
                          : formatClockHour(FASTING_TIERS[val].cutoffHour, isZh, true);
                      return (
                        <TouchableOpacity
                          key={day}
                          accessibilityRole="button"
                          accessibilityLabel={`${dayLabel} ${shortVal}`}
                          style={[
                            styles.weekdayCell,
                            {
                              backgroundColor: val === 'rest' ? safeHexAlpha(colors.info, '1C', '#4A7C9B') : colors.backgroundSecondary,
                              borderColor: val === 'rest' ? colors.info : colors.border,
                            },
                          ]}
                          onPress={() => void cycleWeekday(day)}
                        >
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                            style={[styles.weekdayName, { color: colors.text }]}
                          >
                            {dayLabel}
                          </Text>
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                            style={[styles.weekdayVal, { color: val === 'rest' ? colors.info : colors.primary, fontVariant: ['tabular-nums'] }]}
                          >
                            {shortVal}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.flexTitle, { color: colors.text, marginTop: vs(12) }]}>
                    {isZh ? (isHant ? '護航請假暫停（保留連勝記錄）' : '护航请假暂停（保留连胜记录）') : isEs ? 'Pausa Protectora (Conserva tu Racha)' : tx(language, "Pause Pass (Protect Streak)")}
                  </Text>
                  <View accessibilityRole="tablist" style={styles.reasonWrap}>
                    {PAUSE_REASONS.map((r) => {
                      const active = pauseReason === r.id;
                      const reasonLabel = localizePauseReason(r, language);
                      return (
                        <TouchableOpacity
                          key={r.id}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={reasonLabel}
                          style={[
                            styles.reasonChip,
                            {
                              backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                              borderColor: active ? colors.primary : colors.border,
                            },
                          ]}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setPauseReason(r.id);
                          }}
                        >
                          <Text style={[styles.reasonText, { color: active ? colors.primary : colors.text }]}>
                            {r.icon} {reasonLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View accessibilityRole="tablist" style={styles.daysRow}>
                    {([1, 3, 7] as const).map((d) => {
                      const active = pauseDays === d;
                      const dayLabel = isZh ? `${d} 天` : `${d}d`;
                      return (
                        <TouchableOpacity
                          key={d}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={dayLabel}
                          style={[
                            styles.dayPickBtn,
                            {
                              backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                              borderColor: active ? colors.primary : colors.border,
                            },
                          ]}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setPauseDays(d);
                          }}
                        >
                          <Text style={{ fontSize: fs(12), fontWeight: '700', fontVariant: ['tabular-nums'], color: active ? '#FFF' : colors.text }}>
                            {dayLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {settings.pausePass?.active ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isZh ? (isHant ? '提前結束護航暫停' : '提前结束护航暂停') : isEs ? 'Finalizar Pausa Antes' : tx(language, "End Pause Early")}
                      style={[styles.pauseActionBtn, { backgroundColor: colors.error }]}
                      onPress={() => void cancelPause()}
                    >
                      <Text style={styles.pauseActionText}>
                        {isZh ? (isHant ? '提前結束護航暫停' : '提前结束护航暂停') : isEs ? 'Finalizar Pausa Antes' : tx(language, "End Pause Early")}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isZh ? `${isHant ? '開啟' : '开启'} ${pauseDays} ${isHant ? '天護航暫停' : '天护航暂停'}` : isEs ? `Activar Pausa de ${pauseDays} días` : txf(language, "Activate {0}-Day Pause", pauseDays)}
                      style={[styles.pauseActionBtn, { backgroundColor: colors.info }]}
                      onPress={() => void activatePause()}
                    >
                      <Text style={styles.pauseActionText}>
                        {isZh ? `${isHant ? '開啟' : '开启'} ${pauseDays} ${isHant ? '天護航暫停' : '天护航暂停'}` : isEs ? `Activar Pausa de ${pauseDays} días` : txf(language, "Activate {0}-Day Pause", pauseDays)}
                      </Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
            </ScrollView>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? (isHant ? '關閉' : '关闭') : isEs ? 'Cerrar' : tx(language, 'Close')}
              style={[styles.modalClose, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowTierModal(false);
              }}
            >
              <Text style={[styles.modalCloseText, { color: colors.text }]}>
                {isZh ? (isHant ? '關閉' : '关闭') : isEs ? 'Cerrar' : tx(language, "Close")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      )}

      {showOmadSafetyModal && (
      <Modal
        visible={showOmadSafetyModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowOmadSafetyModal(false)}
      >
        <View
          accessibilityViewIsModal
          style={[
            styles.modalOverlay,
            {
              paddingLeft: Math.max(rs(18), insets.left),
              paddingRight: Math.max(rs(18), insets.right),
            },
          ]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowOmadSafetyModal(false)}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: vs(430) }}>
              <Text accessibilityRole="header" style={[styles.tierOptionTitle, { color: colors.text, fontSize: fs(17), marginBottom: vs(10), textAlign: 'center' }]}>
                ⚠️ {omadCopy.modalTitle}
              </Text>

              <View style={[styles.safetyBox, { backgroundColor: safeHexAlpha(colors.error, '12', '#D94F4F'), borderColor: safeHexAlpha(colors.error, '38', '#D94F4F') }]}>
                <Text style={[styles.safetyBoxTitle, { color: colors.error }]}>
                  {omadCopy.contraindicationsTitle}
                </Text>
                <Text style={[styles.safetyBoxBody, { color: colors.textSecondary }]}>
                  {omadCopy.contraindicationsBody}
                </Text>
              </View>

              <View style={[styles.safetyBox, { backgroundColor: safeHexAlpha(colors.warning, '14', '#C48329'), borderColor: safeHexAlpha(colors.warning, '42', '#C48329') }]}>
                <Text style={[styles.safetyBoxTitle, { color: colors.warning }]}>
                  {omadCopy.redFlagsTitle}
                </Text>
                <Text style={[styles.safetyBoxBody, { color: colors.textSecondary }]}>
                  {omadCopy.redFlagsBody}
                </Text>
              </View>

              <View style={[styles.safetyBox, { backgroundColor: safeHexAlpha(colors.info, '12', '#4A7C9B'), borderColor: safeHexAlpha(colors.info, '38', '#4A7C9B') }]}>
                <Text style={[styles.safetyBoxTitle, { color: colors.info }]}>
                  {omadCopy.balanceTipTitle}
                </Text>
                <Text style={[styles.safetyBoxBody, { color: colors.textSecondary }]}>
                  {omadCopy.balanceTipBody}
                </Text>
              </View>

              <View style={[styles.safetyBox, { backgroundColor: safeHexAlpha(colors.textSecondary, '10', '#666666'), borderColor: safeHexAlpha(colors.border, 'CC', '#CCCCCC') }]}>
                <Text style={[styles.safetyBoxTitle, { color: colors.text }]}>
                  {omadCopy.liabilityTitle}
                </Text>
                <Text style={[styles.safetyBoxBody, { color: colors.textSecondary }]}>
                  {omadCopy.liabilityBody}
                </Text>
              </View>

              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{ checked: omadSafetyChecked }}
                accessibilityLabel={omadCopy.ackCheckbox}
                style={styles.safetyCheckRow}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setOmadSafetyChecked((prev) => !prev);
                }}
              >
                <View
                  style={[
                    styles.safetyCheckbox,
                    {
                      borderColor: omadSafetyChecked ? colors.primary : colors.border,
                      backgroundColor: omadSafetyChecked ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  {omadSafetyChecked && <Text style={styles.safetyCheckmark}>✓</Text>}
                </View>
                <Text style={[styles.safetyCheckText, { color: colors.text }]}>
                  {omadCopy.ackCheckbox}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{ checked: omadLiabilityChecked }}
                accessibilityLabel={omadCopy.liabilityCheckbox}
                style={styles.safetyCheckRow}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setOmadLiabilityChecked((prev) => !prev);
                }}
              >
                <View
                  style={[
                    styles.safetyCheckbox,
                    {
                      borderColor: omadLiabilityChecked ? colors.primary : colors.border,
                      backgroundColor: omadLiabilityChecked ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  {omadLiabilityChecked && <Text style={styles.safetyCheckmark}>✓</Text>}
                </View>
                <Text style={[styles.safetyCheckText, { color: colors.text }]}>
                  {omadCopy.liabilityCheckbox}
                </Text>
              </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ disabled: !(omadSafetyChecked && omadLiabilityChecked) }}
              accessibilityLabel={omadCopy.confirmEnableBtn}
              disabled={!(omadSafetyChecked && omadLiabilityChecked)}
              style={[
                styles.quickPrimaryBtn,
                {
                  marginTop: vs(10),
                  backgroundColor: omadSafetyChecked && omadLiabilityChecked ? colors.primary : colors.divider,
                },
              ]}
              onPress={() => {
                void handleConfirmOmadSafety();
              }}
            >
              <Text style={styles.quickPrimaryBtnText}>{omadCopy.confirmEnableBtn}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={omadCopy.cancelKeepBtn}
              style={[styles.modalClose, { backgroundColor: colors.divider, marginTop: vs(8) }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowOmadSafetyModal(false);
                setOmadSafetyFromWeekday(null);
              }}
            >
              <Text style={[styles.modalCloseText, { color: colors.text }]}>
                {omadCopy.cancelKeepBtn}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      )}

      {showStageModal && (
      <Modal
        visible={showStageModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowStageModal(false)}
      >
        <View
          accessibilityViewIsModal
          style={[
            styles.modalOverlay,
            {
              paddingLeft: Math.max(rs(18), insets.left),
              paddingRight: Math.max(rs(18), insets.right),
            },
          ]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowStageModal(false)}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), marginBottom: Math.max(0, insets.bottom) }]}>
            <View accessibilityRole="tablist" style={[styles.modalSwitchRow, { backgroundColor: colors.backgroundSecondary }]}>
              <TouchableOpacity
                accessibilityRole="tab"
                accessibilityLabel={isZh ? (isHant ? '四階段代謝科學' : '四阶段代谢科学') : isEs ? 'Fases Metabólicas' : tx(language, "Metabolic Stages")}
                accessibilityState={{ selected: stageModalTab === 'stages' }}
                style={[styles.modalSwitchBtn, stageModalTab === 'stages' && { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setStageModalTab('stages');
                }}
              >
                <Text style={[styles.modalSwitchText, { color: stageModalTab === 'stages' ? '#FFF' : colors.textSecondary }]}>
                  {isZh ? (isHant ? '四階段代謝科學' : '四阶段代谢科学') : isEs ? 'Fases Metabólicas' : tx(language, "Metabolic Stages")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="tab"
                accessibilityLabel={isZh ? (isHant ? '斷食期飲品白名單' : '断食期饮品白名单') : isEs ? 'Bebidas Limpias' : tx(language, "Clean Fast Drinks")}
                accessibilityState={{ selected: stageModalTab === 'drinks' }}
                style={[styles.modalSwitchBtn, stageModalTab === 'drinks' && { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setStageModalTab('drinks');
                }}
              >
                <Text style={[styles.modalSwitchText, { color: stageModalTab === 'drinks' ? '#FFF' : colors.textSecondary }]}>
                  {isZh ? (isHant ? '斷食期飲品白名單' : '断食期饮品白名单') : isEs ? 'Bebidas Limpias' : tx(language, "Clean Fast Drinks")}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: vs(430) }}>
              {stageModalTab === 'stages' ? (
                PHYSIOLOGICAL_STAGE_GUIDES.map((g) => {
                  const focused = g.id === selectedStageId;
                  return (
                    <TouchableOpacity
                      key={g.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: focused }}
                      accessibilityLabel={isZh ? zhText(g.titleZh) : isEs ? g.titleEs : tx(language, g.titleEn)}
                      activeOpacity={0.85}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setSelectedStageId(g.id);
                      }}
                      style={[
                        styles.tierOption,
                        {
                          backgroundColor: focused ? safeHexAlpha(colors.primary, '14') : colors.backgroundSecondary,
                          borderColor: focused ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <View style={styles.tierOptionTop}>
                        <Text style={[styles.tierOptionTitle, { color: colors.text }]}>
                          {isZh ? zhText(g.titleZh) : isEs ? g.titleEs : tx(language, g.titleEn)}
                        </Text>
                        <View style={[styles.unlockTag, { backgroundColor: safeHexAlpha(colors.primary, '18') }]}>
                          <Text style={[styles.unlockTagText, { color: colors.primary }]}>{g.hoursLabel}</Text>
                        </View>
                      </View>
                      <Text style={[styles.tierOptionDesc, { color: colors.textSecondary, marginBottom: vs(4) }]}>
                        {isZh ? zhText(g.mechanismZh) : isEs ? g.mechanismEs : tx(language, g.mechanismEn)}
                      </Text>
                      <Text style={[styles.tierOptionDesc, { color: colors.textLight }]}>
                        • {isZh ? zhText(g.signalsZh) : isEs ? g.signalsEs : tx(language, g.signalsEn)}
                      </Text>
                      <Text style={[styles.tierOptionDesc, { color: colors.primary, fontWeight: '700', marginTop: vs(3) }]}>
                        💡 {isZh ? zhText(g.tipZh) : isEs ? g.tipEs : tx(language, g.tipEn)}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              ) : (
                <>
                  <Text accessibilityRole="header" style={[styles.modalSub, { color: colors.textSecondary }]}>
                    {isZh
                      ? (isHant ? '純淨斷食（0 熱量、不引起胰島素波動）可保留自噬收益' : '纯净断食（0 热量、不引起胰岛素波动）可保留自噬收益')
                      : isEs
                      ? 'Un ayuno limpio (0 kcal sin picos de insulina) protege la autofagia'
                      : tx(language, "Clean fasting avoids calories & insulin spikes to preserve autophagy")}
                  </Text>
                  {CLEAN_FAST_DRINKS.map((d) => {
                    const drinkCopy = localizeCleanFastDrink(d, language);
                    return (
                    <View
                      key={d.id}
                      style={[
                        styles.tierOption,
                        {
                          backgroundColor: d.allowed ? safeHexAlpha(colors.success, '10', '#2E7D32') : safeHexAlpha(colors.error, '10', '#D94F4F'),
                          borderColor: d.allowed ? safeHexAlpha(colors.success, '44', '#2E7D32') : safeHexAlpha(colors.error, '44', '#D94F4F'),
                        },
                      ]}
                    >
                      <View style={styles.tierOptionTop}>
                        <Text style={[styles.tierOptionTitle, { color: colors.text }]}>
                          {d.icon} {drinkCopy.label}
                        </Text>
                        <View
                          style={[
                            styles.unlockTag,
                            { backgroundColor: d.allowed ? safeHexAlpha(colors.success, '22', '#2E7D32') : safeHexAlpha(colors.error, '22', '#D94F4F') },
                          ]}
                        >
                          <Text style={[styles.unlockTagText, { color: d.allowed ? colors.success : colors.error }]}>
                            {d.allowed ? (isZh ? (isHant ? '✅ 推薦' : '✅ 推荐') : isEs ? '✅ Permitido' : tx(language, "✅ Allowed")) : (isZh ? (isHant ? '❌ 中斷' : '❌ 中断') : isEs ? '❌ Rompe' : tx(language, "❌ Breaks"))}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.tierOptionDesc, { color: colors.textSecondary }]}>
                        {drinkCopy.note}
                      </Text>
                    </View>
                    );
                  })}
                </>
              )}
            </ScrollView>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '知道了' : isEs ? 'Entendido' : tx(language, 'Got It')}
              style={[styles.modalClose, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowStageModal(false);
              }}
            >
              <Text style={[styles.modalCloseText, { color: colors.text }]}>
                {isZh ? '知道了' : isEs ? 'Entendido' : tx(language, "Got It")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(20),
    borderWidth: 1,
    padding: rs(16),
    marginBottom: vs(14),
    shadowColor: '#1F2A24',
    shadowOffset: { width: 0, height: vs(3) },
    shadowOpacity: 0.06,
    shadowRadius: rs(8),
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(10),
    gap: rs(8),
  },
  shichenPill: {
    flexShrink: 1,
    minWidth: 0,
    paddingHorizontal: rs(10),
    paddingVertical: vs(5),
    borderRadius: rs(12),
  },
  shichenText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  tierPill: {
    flexShrink: 1,
    minWidth: 0,
    paddingHorizontal: rs(10),
    paddingVertical: vs(5),
    borderRadius: rs(12),
    borderWidth: 1,
  },
  tierPillText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  pauseBanner: {
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
    marginBottom: vs(10),
  },
  pauseBannerText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
  },
  dialContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rs(8),
  },
  dialTag: {
    fontSize: fs(10),
    fontWeight: '600',
  },
  dialValue: {
    fontSize: fs(14),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: vs(2),
    textAlign: 'center',
  },
  dialSub: {
    fontSize: fs(10),
    marginTop: vs(2),
    textAlign: 'center',
  },
  infoCol: {
    flex: 1,
  },
  stageLabel: {
    fontSize: fs(14),
    fontWeight: '800',
    marginBottom: vs(4),
  },
  stageDetail: {
    fontSize: fs(12),
    lineHeight: fs(17),
    marginBottom: vs(10),
  },
  actionsRow: {
    flexDirection: 'row',
    gap: rs(6),
  },
  actionBtn: {
    flex: 1,
    paddingVertical: vs(8),
    paddingHorizontal: rs(6),
    borderRadius: rs(10),
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: fs(11),
    fontWeight: '700',
  },
  posterBtn: {
    flex: 1,
    paddingVertical: vs(8),
    paddingHorizontal: rs(6),
    borderRadius: rs(10),
    borderWidth: 1,
    alignItems: 'center',
  },
  posterBtnText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  rescueBtn: {
    flex: 1,
    paddingVertical: vs(8),
    paddingHorizontal: rs(6),
    borderRadius: rs(10),
    borderWidth: 1,
    alignItems: 'center',
  },
  rescueBtnText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  quickBarRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginTop: vs(12),
  },
  quickPrimaryBtn: {
    flex: 1,
    paddingVertical: vs(10),
    paddingHorizontal: rs(12),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: fs(13),
    fontWeight: '800',
  },
  quickSecondaryBtn: {
    paddingVertical: vs(10),
    paddingHorizontal: rs(10),
    borderRadius: rs(12),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickSecondaryBtnText: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
  omadBanner: {
    marginTop: vs(10),
    borderRadius: rs(12),
    borderWidth: 1,
    paddingHorizontal: rs(12),
    paddingVertical: vs(8),
  },
  omadBannerTitle: {
    fontSize: fs(12),
    fontWeight: '800',
    marginBottom: vs(2),
  },
  omadBannerText: {
    fontSize: fs(11),
    lineHeight: fs(15),
  },
  electrolyteGuardBox: {
    marginTop: vs(10),
    borderRadius: rs(12),
    borderWidth: 1,
    padding: rs(10),
  },
  electrolyteGuardTitle: {
    fontSize: fs(12),
    fontWeight: '800',
    marginBottom: vs(3),
  },
  electrolyteGuardBody: {
    fontSize: fs(11.5),
    lineHeight: fs(16),
    marginBottom: vs(8),
  },
  electrolyteGuardRow: {
    flexDirection: 'row',
    gap: rs(8),
  },
  electrolyteBtn: {
    flex: 1,
    paddingVertical: vs(7),
    paddingHorizontal: rs(8),
    borderRadius: rs(8),
    alignItems: 'center',
  },
  electrolyteBtnText: {
    color: '#FFFFFF',
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  safeStopBtn: {
    paddingVertical: vs(7),
    paddingHorizontal: rs(10),
    borderRadius: rs(8),
    borderWidth: 1,
    alignItems: 'center',
  },
  safeStopBtnText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  omadPresetWrap: {
    flexDirection: 'row',
    gap: rs(6),
  },
  omadPresetBtn: {
    flex: 1,
    paddingVertical: vs(7),
    paddingHorizontal: rs(6),
    borderRadius: rs(8),
    borderWidth: 1,
    alignItems: 'center',
  },
  omadPresetText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  safetyBox: {
    borderRadius: rs(12),
    borderWidth: 1,
    padding: rs(10),
    marginBottom: vs(8),
  },
  safetyBoxTitle: {
    fontSize: fs(12.5),
    fontWeight: '800',
    marginBottom: vs(3),
  },
  safetyBoxBody: {
    fontSize: fs(11.5),
    lineHeight: fs(16),
  },
  safetyCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rs(8),
    marginTop: vs(4),
    marginBottom: vs(4),
  },
  safetyCheckbox: {
    width: rs(20),
    height: rs(20),
    borderRadius: rs(6),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: vs(1),
  },
  safetyCheckmark: {
    color: '#FFFFFF',
    fontSize: fs(12),
    fontWeight: '800',
  },
  safetyCheckText: {
    flex: 1,
    fontSize: fs(12),
    lineHeight: fs(17),
    fontWeight: '600',
  },
  disclaimerFoot: {
    fontSize: fs(10.5),
    lineHeight: fs(14),
    marginTop: vs(6),
    fontWeight: '500',
  },
  stageTrackRow: {
    flexDirection: 'row',
    gap: rs(6),
    marginTop: vs(14),
  },
  stageChip: {
    flex: 1,
    paddingVertical: vs(6),
    paddingHorizontal: rs(4),
    borderRadius: rs(8),
    borderWidth: 1,
    alignItems: 'center',
  },
  stageChipHours: {
    fontSize: fs(9.5),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  stageChipText: {
    fontSize: fs(10),
    fontWeight: '700',
    marginTop: vs(1),
  },
  stageGuideHintRow: {
    marginTop: vs(7),
    alignItems: 'center',
  },
  stageGuideHintText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 23, 21, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(18),
  },
  modalCard: {
    width: '100%',
    maxWidth: rs(390),
    borderRadius: rs(20),
    padding: rs(18),
  },
  modalSwitchRow: {
    flexDirection: 'row',
    borderRadius: rs(12),
    padding: rs(3),
    marginBottom: vs(12),
  },
  modalSwitchBtn: {
    flex: 1,
    paddingVertical: vs(8),
    borderRadius: rs(9),
    alignItems: 'center',
  },
  modalSwitchText: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
  modalSub: {
    fontSize: fs(12),
    textAlign: 'center',
    marginBottom: vs(12),
  },
  tierOption: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(12),
    marginBottom: vs(10),
  },
  tierOptionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(4),
  },
  tierOptionTitle: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  unlockTag: {
    borderRadius: rs(8),
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
  },
  unlockTagText: {
    fontSize: fs(10),
    fontWeight: '700',
  },
  tierOptionDesc: {
    fontSize: fs(12),
    lineHeight: fs(17),
  },
  flexTitle: {
    fontSize: fs(13),
    fontWeight: '800',
    marginBottom: vs(8),
  },
  weekdayGrid: {
    flexDirection: 'row',
    gap: rs(5),
  },
  weekdayCell: {
    flex: 1,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(8),
    alignItems: 'center',
  },
  weekdayName: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  weekdayVal: {
    fontSize: fs(9.5),
    fontWeight: '700',
    marginTop: vs(3),
  },
  reasonWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
    marginBottom: vs(10),
  },
  reasonChip: {
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
  },
  reasonText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  daysRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(12),
  },
  dayPickBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(8),
    alignItems: 'center',
  },
  pauseActionBtn: {
    borderRadius: rs(12),
    paddingVertical: vs(12),
    alignItems: 'center',
    marginBottom: vs(6),
  },
  pauseActionText: {
    color: '#FFFFFF',
    fontSize: fs(13),
    fontWeight: '800',
  },
  modalClose: {
    marginTop: vs(10),
    borderRadius: rs(12),
    paddingVertical: vs(12),
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
});
