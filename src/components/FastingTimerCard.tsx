import React, { useCallback, useState, useEffect, useRef } from 'react';
import { AppState, View, Text, StyleSheet, Pressable, TouchableOpacity, Modal, Alert, ScrollView } from 'react-native';
import { useApp } from '../context/AppContext';
import { responsiveSize, fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getFastingDisclaimerAgreed,
  saveFastingDisclaimerAgreed,
  getLastFastingDuration,
  saveLastFastingDuration,
} from '../services/storage';
import {
  EXTENDED_FASTING_PROTOCOLS,
  evaluateConsecutiveExtendedFasts,
  evaluateExtendedFastSafetyLock,
  evaluateOmadEligibility,
  getPhysiologicalStage,
  localizePostFastEnergy,
  toZhHantFastingRhythmText,
  type ConsecutiveExtendedFastStatus,
  type ExtendedFastSafetyLock,
  type OmadEligibilityStatus,
} from '../utils/fastingRhythm';
import { localizeOmadSafetyCopy } from '../utils/omadSafetyLocale';
import { PhysiologicalTimelineCard } from './PhysiologicalTimelineCard';
import { RefeedRitualModal } from './RefeedRitualModal';
import { formatFastTimestamp } from '../utils/fastingEdit';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import type { Language } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';

interface FastingTimerCardProps {
  colors: Colors;
  language: Language;
}

export const FastingTimerCard: React.FC<FastingTimerCardProps> = React.memo(({ colors, language }) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const {
    t,
    activeFasting,
    startFastingSession,
    adjustActiveFastingStartTime,
    logManualFastingSession,
    cancelFastingSession,
    completeFastingSession,
    isProUnlocked,
    isBillingEnabled,
    openProStore,
    todayWellness,
    saveDailyWellness,
    addWater,
    settings,
    fastingSessions,
    stats,
  } = useApp();
  const omadCopy = localizeOmadSafetyCopy(language);
  const omadEligibility = evaluateOmadEligibility({
    completedDays: stats.completedDays,
    totalMeditationMinutes: stats.totalMeditationMinutes,
    totalStandingMeditationMinutes: stats.totalStandingMeditationMinutes,
  });
  const safetyLock = evaluateExtendedFastSafetyLock(new Date(), settings);
  const consecutiveExtended = evaluateConsecutiveExtendedFasts(fastingSessions);
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showDisclaimerModal, setShowDisclaimerModal] = useState(false);
  const [showBackfillModal, setShowBackfillModal] = useState(false);
  const [showEditActiveModal, setShowEditActiveModal] = useState(false);
  const [draftStartTime, setDraftStartTime] = useState(Date.now());
  const [draftDurationHours, setDraftDurationHours] = useState(16);
  const [showRefeedModal, setShowRefeedModal] = useState(false);
  const [refeedHours, setRefeedHours] = useState(16);
  const [backfillHours, setBackfillHours] = useState(16);
  const [backfillEndedHoursAgo, setBackfillEndedHoursAgo] = useState(0);
  const [pendingQuickStart, setPendingQuickStart] = useState(false); // 是否在同意免责声明后快速开始
  const [disclaimerAgreed, setDisclaimerAgreed] = useState(false);
  const [lastFastingDuration, setLastFastingDuration] = useState(16); // 默认16小时
  const [showPostFastMood, setShowPostFastMood] = useState(false);
  const [electrolyteLogged, setElectrolyteLogged] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [initialized, setInitialized] = useState(false);
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completingFastKeyRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearModalSwapTimer(modalSwapTimerRef);
    };
  }, []);

  // 加载免责声明同意状态和上次禁食时长
  useEffect(() => {
    void loadDisclaimerStatus();
    void loadLastDuration();
  }, []);

  const loadDisclaimerStatus = async () => {
    try {
      const agreed = await getFastingDisclaimerAgreed();
      if (mountedRef.current) setDisclaimerAgreed(Boolean(agreed));
    } catch {}
  };

  const loadLastDuration = async () => {
    try {
      const duration = await getLastFastingDuration();
      if (mountedRef.current && Number.isFinite(duration) && duration >= 14) {
        setLastFastingDuration(duration);
      }
    } catch {}
  };

  // 更新倒计时
  useEffect(() => {
    if (!activeFasting) {
      completingFastKeyRef.current = null;
      setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
      setInitialized(false);
      return;
    }

    const updateTimeLeft = () => {
      if (!mountedRef.current) return;
      const now = Date.now();
      const diff = activeFasting.endTime - now;

      if (!Number.isFinite(diff) || diff <= 0) {
        setTimeLeft((prev) =>
          prev.hours === 0 && prev.minutes === 0 && prev.seconds === 0
            ? prev
            : { hours: 0, minutes: 0, seconds: 0 }
        );
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft((prev) =>
        prev.hours === hours && prev.minutes === minutes && prev.seconds === seconds
          ? prev
          : { hours, minutes, seconds }
      );
    };

    updateTimeLeft();

    const initTimer = setTimeout(() => {
      if (mountedRef.current) setInitialized(true);
    }, 50);

    let interval: ReturnType<typeof setInterval> | null = setInterval(updateTimeLeft, 1000);
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        updateTimeLeft();
        if (!interval) {
          interval = setInterval(updateTimeLeft, 1000);
        }
      } else if (interval) {
        clearInterval(interval);
        interval = null;
      }
    });

    return () => {
      clearTimeout(initTimer);
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
      appStateSub.remove();
    };
  }, [activeFasting]);

  // 检查是否完成
  useEffect(() => {
    if (initialized && activeFasting && timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0) {
      const fastKey = `${activeFasting.startTime}:${activeFasting.endTime}`;
      if (completingFastKeyRef.current === fastKey) return;
      completingFastKeyRef.current = fastKey;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const rawHours = Number.isFinite(activeFasting.startTime)
        ? (Date.now() - activeFasting.startTime) / (1000 * 60 * 60)
        : (activeFasting.durationHours || 16);
      const completedHours = Number.isFinite(rawHours) ? Math.max(1, rawHours) : 16;
      void Promise.resolve(completeFastingSession()).catch(() => {});
      setInitialized(false);
      setShowPostFastMood(true);
      if (completedHours >= 8) {
        setRefeedHours(Math.round(completedHours * 10) / 10);
        setShowRefeedModal(true);
      }
    }
  }, [timeLeft, activeFasting, initialized]);

  const handleStartPress = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      // 检查是否已同意免责声明
      const agreed = await getFastingDisclaimerAgreed();
      if (!mountedRef.current) return;
      if (agreed) {
        setShowSetupModal(true);
      } else {
        setShowDisclaimerModal(true);
      }
    } catch {
      /* ignore transient errors */
    } finally {
      busyRef.current = false;
    }
  };

  const performCancel = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      await cancelFastingSession();
    } catch {
      /* ignore transient errors */
    } finally {
      busyRef.current = false;
    }
  };

  const handleCancel = () => {
    if (busyRef.current) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const durationDisplay =
      activeFasting && Number.isFinite(activeFasting.durationHours)
        ? activeFasting.durationHours
        : lastFastingDuration;
    Alert.alert(
      isHant
        ? '結束本次禁食？'
        : isZh
        ? '结束本次禁食？'
        : `${tx(language, 'Cancel')} · ${getFastingLabel()}`,
      isHant
        ? '取消後將清除本次正在進行的禁食計時。'
        : isZh
        ? '取消后将清除本次正在进行的禁食计时。'
        : `${tx(language, 'Fasting...')} (${durationDisplay}${getHoursLabel()})`,
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: isHant ? '確定' : isZh ? '确定' : tx(language, 'OK'),
          style: 'destructive',
          onPress: () => {
            void performCancel();
          },
        },
      ]
    );
  };

  const formatTime = (value: number) => {
    const safe = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    return String(safe).padStart(2, '0');
  };

  const getFastingLabel = () => {
    if (isZh) return isHant ? '單次禁食' : '单次禁食';
    return tx(language, 'Single Fasting');
  };

  const getActiveLabel = () => {
    if (isZh) return '禁食中...';
    return tx(language, 'Fasting...');
  };

  const getStartLabel = () => {
    if (isZh) return isHant ? '開始禁食' : '开始禁食';
    return tx(language, 'Start Fasting');
  };

  const getCancelLabel = () => {
    if (isZh) return '取消';
    return tx(language, 'Cancel');
  };

  const getHoursLabel = () => {
    if (isZh) return isHant ? '時' : '时';
    return tx(language, 'h');
  };

  const getMinutesLabel = () => {
    if (isZh) return '分';
    return tx(language, 'm');
  };

  const getSecondsLabel = () => {
    if (isZh) return '秒';
    return tx(language, 's');
  };

  const handleEmergencySymptomStop = () => {
    if (busyRef.current || !activeFasting) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    Alert.alert(omadCopy.emergencyStopTitle, omadCopy.emergencyStopBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: omadCopy.emergencyStopDiscardBtn,
        style: 'destructive',
        onPress: () => {
          void performCancel();
        },
      },
      {
        text: omadCopy.emergencyStopSaveBtn,
        onPress: () => {
          if (busyRef.current) return;
          busyRef.current = true;
          void (async () => {
            try {
              await completeFastingSession();
            } catch {
              /* ignore transient errors */
            } finally {
              busyRef.current = false;
            }
          })();
        },
      },
    ]);
  };

  const handleTest5Sec = async () => {
    if (busyRef.current) return;
    if (lastFastingDuration >= 20 && safetyLock.blocked) {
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
    busyRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      // 检查是否已同意免责声明
      const agreed = await getFastingDisclaimerAgreed();
      if (!mountedRef.current) return;
      if (agreed) {
        await startFastingSession(lastFastingDuration);
      } else {
        setPendingQuickStart(true);
        setShowDisclaimerModal(true);
      }
    } catch {
      /* ignore transient errors */
    } finally {
      busyRef.current = false;
    }
  };

  const handleCloseDisclaimer = useCallback(() => {
    setShowDisclaimerModal(false);
    setPendingQuickStart(false);
  }, []);

  const handleAgreeDisclaimer = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      await saveFastingDisclaimerAgreed(true);
      if (!mountedRef.current) return;
      setDisclaimerAgreed(true);
      setShowDisclaimerModal(false);
      if (pendingQuickStart) {
        // 快速开始模式
        setPendingQuickStart(false);
        await startFastingSession(lastFastingDuration);
      } else {
        // 显示时长选择（避免 iOS 双弹窗切换死锁）
        scheduleModalSwap(modalSwapTimerRef, () => setShowSetupModal(true));
      }
    } catch {
      /* ignore transient errors */
    } finally {
      busyRef.current = false;
    }
  }, [pendingQuickStart, lastFastingDuration, startFastingSession]);

  const handleCloseSetup = useCallback(() => {
    setShowSetupModal(false);
  }, []);

  const handleStartSetup = useCallback(
    async (hours: number) => {
      if (busyRef.current) return;
      if (hours >= 20 && safetyLock.blocked) {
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
      busyRef.current = true;
      try {
        await saveLastFastingDuration(hours);
        if (mountedRef.current) setLastFastingDuration(hours);
        await startFastingSession(hours);
        if (mountedRef.current) setShowSetupModal(false);
      } catch {
        /* ignore transient errors */
      } finally {
        busyRef.current = false;
      }
    },
    [startFastingSession]
  );

  const handleRequireProSetup = useCallback(
    (hint: string) => {
      setShowSetupModal(false);
      scheduleModalSwap(modalSwapTimerRef, () => openProStore(hint, 'pro'));
    },
    [openProStore]
  );

  const handleCloseRefeed = useCallback(() => {
    setShowRefeedModal(false);
  }, []);

  return (
    <>
      <View style={[styles.container, { backgroundColor: colors.card }]}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {activeFasting ? getActiveLabel() : getFastingLabel()}
          </Text>
          {activeFasting && (
            <View style={[styles.badge, { backgroundColor: safeHexAlpha(colors.success, '20', '#2E7D32') }]}>
              <Text style={[styles.badgeText, { color: colors.success }]}>
                {activeFasting.durationHours}{getHoursLabel()}
              </Text>
            </View>
          )}
        </View>

        {activeFasting ? (
          <View style={styles.timerContainer}>
            <View style={styles.timeSection}>
              <Text style={[styles.timeValue, { color: colors.primary }]} maxFontSizeMultiplier={1.2}>{formatTime(timeLeft.hours)}</Text>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.25}>{getHoursLabel()}</Text>
            </View>
            <Text style={[styles.timeSeparator, { color: colors.text }]} maxFontSizeMultiplier={1.2}>:</Text>
            <View style={styles.timeSection}>
              <Text style={[styles.timeValue, { color: colors.primary }]} maxFontSizeMultiplier={1.2}>{formatTime(timeLeft.minutes)}</Text>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.25}>{getMinutesLabel()}</Text>
            </View>
            <Text style={[styles.timeSeparator, { color: colors.text }]} maxFontSizeMultiplier={1.2}>:</Text>
            <View style={styles.timeSection}>
              <Text style={[styles.timeValue, { color: colors.primary }]} maxFontSizeMultiplier={1.2}>{formatTime(timeLeft.seconds)}</Text>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.25}>{getSecondsLabel()}</Text>
            </View>
          </View>
        ) : (
          <>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={getStartLabel()}
              style={[styles.startButton, { backgroundColor: colors.primary }]}
              onPress={handleStartPress}
            >
              <Text style={styles.startButtonText}>⏰ {getStartLabel()}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                isZh
                  ? `${isHant ? '快速開始' : '快速开始'} ${lastFastingDuration}${isHant ? '小時' : '小时'}`
                  : isEs
                  ? `Inicio Rápido ${lastFastingDuration}h`
                  : txf(language, "Quick Start {0}h", lastFastingDuration)
              }
              style={[styles.testButton, { backgroundColor: colors.success }]}
              onPress={handleTest5Sec}
            >
              <Text style={styles.testButtonText}>⚡ {isZh ? `${isHant ? '快速開始' : '快速开始'} ${lastFastingDuration}${isHant ? '小時' : '小时'}` : isEs ? `Inicio Rápido ${lastFastingDuration}h` : txf(language, "Quick Start {0}h", lastFastingDuration)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? (isHant ? '📝 忘了打開計時？補錄已完成斷食' : '📝 忘了打开计时？补录已完成断食') : tx(language, "📝 Forgot timer? Log past fast")}
              style={{
                marginTop: vs(8),
                paddingVertical: vs(9),
                borderRadius: rs(10),
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
              }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowBackfillModal(true);
              }}
            >
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary }}>
                {isZh ? (isHant ? '📝 忘了打開計時？補錄已完成斷食' : '📝 忘了打开计时？补录已完成断食') : tx(language, "📝 Forgot timer? Log past fast")}
              </Text>
            </TouchableOpacity>
            {showPostFastMood && (
              <View
                style={{
                  marginTop: vs(10),
                  padding: rs(10),
                  borderRadius: rs(12),
                  backgroundColor: safeHexAlpha(colors.primary, '12'),
                  borderWidth: 1,
                  borderColor: safeHexAlpha(colors.primary, '36'),
                }}
              >
                <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text, marginBottom: vs(6) }}>
                  {isZh
                    ? (isHant ? '🪷 斷食剛結束！一鍵記錄此刻體感：' : '🪷 断食刚结束！一键记录此刻体感：')
                    : isEs
                    ? '🪷 Ayuno completado. ¿Cómo te sientes?'
                    : tx(language, "🪷 Fast complete! Tap your post-fast energy:")}
                </Text>
                <View style={{ flexDirection: 'row', gap: rs(6) }}>
                  {[
                    { score: 5 as const, emoji: '✨' },
                    { score: 4 as const, emoji: '😌' },
                    { score: 2 as const, emoji: '🥱' },
                  ].map((opt) => {
                    const optLabel = localizePostFastEnergy(opt.score, language);
                    return (
                    <TouchableOpacity
                      key={opt.score}
                      accessibilityRole="button"
                      accessibilityLabel={`${opt.emoji} ${optLabel}`}
                      style={{
                        flex: 1,
                        paddingHorizontal: rs(4),
                        paddingVertical: vs(7),
                        borderRadius: rs(8),
                        backgroundColor: colors.card,
                        borderWidth: 1,
                        borderColor: colors.border,
                        alignItems: 'center',
                      }}
                      onPress={async () => {
                        if (busyRef.current) return;
                        busyRef.current = true;
                        void Haptics.selectionAsync().catch(() => {});
                        try {
                          await saveDailyWellness({
                            energy: opt.score,
                            mood: opt.score,
                            hunger: 3,
                            sleep: todayWellness?.sleep ?? 4,
                            waistCm: todayWellness?.waistCm,
                            note: todayWellness?.note,
                          });
                          if (mountedRef.current) setShowPostFastMood(false);
                        } catch {
                          /* ignore transient errors */
                        } finally {
                          busyRef.current = false;
                        }
                      }}
                    >
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text }}>
                        {opt.emoji} {optLabel}
                      </Text>
                    </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </>
        )}

        {activeFasting && (
          <>
            {(() => {
              const elapsedHrs = Number.isFinite(activeFasting.startTime)
                ? Math.round(Math.max(0, (Date.now() - activeFasting.startTime) / (1000 * 60 * 60)) * 10) / 10
                : 0;
              return (
                <>
                  <PhysiologicalTimelineCard
                    elapsedHours={elapsedHrs}
                    targetDurationHours={activeFasting.durationHours}
                  />
                  {(activeFasting.durationHours >= 20 || elapsedHrs >= 18) && (
                    <View
                      style={{
                        marginBottom: vs(10),
                        padding: rs(10),
                        borderRadius: rs(12),
                        backgroundColor: safeHexAlpha(colors.info, '14', '#4A7C9B'),
                        borderWidth: 1,
                        borderColor: safeHexAlpha(colors.info, '40', '#4A7C9B'),
                      }}
                    >
                      <Text style={{ fontSize: fs(12), fontWeight: '800', color: colors.info, marginBottom: vs(3) }}>
                        {omadCopy.inFastGuardTitle}
                      </Text>
                      <Text style={{ fontSize: fs(11.5), lineHeight: fs(16), color: colors.textSecondary, marginBottom: vs(8) }}>
                        {omadCopy.inFastGuardBody}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: rs(8) }}>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={electrolyteLogged ? omadCopy.electrolyteLoggedToast : omadCopy.logElectrolyteBtn}
                          style={{
                            flex: 1,
                            paddingVertical: vs(7),
                            paddingHorizontal: rs(8),
                            borderRadius: rs(8),
                            backgroundColor: colors.info,
                            alignItems: 'center',
                          }}
                          onPress={async () => {
                            if (busyRef.current) return;
                            busyRef.current = true;
                            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                            try {
                              await addWater(250, 'electrolyte');
                              if (mountedRef.current) setElectrolyteLogged(true);
                            } catch {
                              /* ignore transient errors */
                            } finally {
                              busyRef.current = false;
                            }
                          }}
                        >
                          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(11.5), fontWeight: '700', color: '#FFFFFF' }}>
                            {electrolyteLogged ? `✓ ${omadCopy.electrolyteLoggedToast}` : omadCopy.logElectrolyteBtn}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={omadCopy.safeExitBtn}
                          style={{
                            paddingVertical: vs(7),
                            paddingHorizontal: rs(10),
                            borderRadius: rs(8),
                            borderWidth: 1,
                            borderColor: colors.error,
                            backgroundColor: safeHexAlpha(colors.error, '12', '#D94F4F'),
                            alignItems: 'center',
                          }}
                          onPress={handleEmergencySymptomStop}
                        >
                          <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.error }}>
                            {omadCopy.safeExitBtn}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={{ fontSize: fs(10.5), lineHeight: fs(14), color: colors.textLight, marginTop: vs(6), fontWeight: '500' }}>
                        {omadCopy.shortDisclaimerFoot}
                      </Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: rs(6), marginBottom: vs(10) }}>
                    <Text style={{ fontSize: fs(11), color: colors.textSecondary, fontWeight: '600' }}>
                      {isZh ? (isHant ? '補改開始：' : '补改开始：') : tx(language, "Backdate:")}
                    </Text>
                    {[30, 60, 120, 240].map((mins) => {
                      const chipText = `-${mins < 60 ? `${mins}m` : `${mins / 60}h`}`;
                      return (
                      <TouchableOpacity
                        key={mins}
                        accessibilityRole="button"
                        accessibilityLabel={chipText}
                        style={{
                          paddingHorizontal: rs(8),
                          paddingVertical: vs(5),
                          borderRadius: rs(8),
                          backgroundColor: colors.backgroundSecondary,
                          borderWidth: 1,
                          borderColor: colors.border,
                        }}
                        onPress={async () => {
                          if (busyRef.current) return;
                          busyRef.current = true;
                          void Haptics.selectionAsync().catch(() => {});
                          try {
                            await adjustActiveFastingStartTime(activeFasting.startTime - mins * 60000);
                          } catch {
                            /* ignore transient errors */
                          } finally {
                            busyRef.current = false;
                          }
                        }}
                      >
                        <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                          {chipText}
                        </Text>
                      </TouchableOpacity>
                      );
                    })}
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isZh ? (isHant ? '✏️ 調整起止/時長' : '✏️ 调整起止/时长') : tx(language, "✏️ Edit Time")}
                      style={{
                        paddingHorizontal: rs(9),
                        paddingVertical: vs(5),
                        borderRadius: rs(8),
                        backgroundColor: safeHexAlpha(colors.primary, '16'),
                        borderWidth: 1,
                        borderColor: safeHexAlpha(colors.primary, '44'),
                      }}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setDraftStartTime(activeFasting.startTime);
                        setDraftDurationHours(activeFasting.durationHours);
                        setShowEditActiveModal(true);
                      }}
                    >
                      <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                        {isZh ? (isHant ? '✏️ 調整起止/時長' : '✏️ 调整起止/时长') : tx(language, "✏️ Edit Time")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={getCancelLabel()}
              style={[styles.cancelButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={handleCancel}
            >
              <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>
                {getCancelLabel()}
              </Text>
            </TouchableOpacity>
          </>
        )}

      {showBackfillModal && (
        <Modal
          visible={showBackfillModal}
          transparent
          statusBarTranslucent
          animationType="fade"
          supportedOrientations={ALL_MODAL_ORIENTATIONS}
          onRequestClose={() => setShowBackfillModal(false)}
        >
          <View
            accessibilityViewIsModal
            style={{
              flex: 1,
              backgroundColor: 'rgba(17,23,21,0.58)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: rs(20),
              paddingLeft: Math.max(rs(20), insets.left),
              paddingRight: Math.max(rs(20), insets.right),
            }}
          >
            <Pressable
              accessible={false}
              style={StyleSheet.absoluteFill}
              onPress={() => setShowBackfillModal(false)}
            />
            <View style={{ width: '100%', maxWidth: Math.min(rl.modalMaxWidth, 500), maxHeight: '84%', borderRadius: rs(20), padding: rs(18), backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <Text accessibilityRole="header" style={{ fontSize: fs(17), fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: vs(10) }}>
                {isZh ? (isHant ? '補錄已完成單次斷食' : '补录已完成单次断食') : tx(language, "Log Completed Fast")}
              </Text>
              <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                {isZh ? (isHant ? '斷食時長' : '断食时长') : tx(language, "Fasting Duration")}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), marginBottom: vs(12) }}>
                {(omadEligibility.unlocked ? [14, 16, 18, 20, 23, 24] : [14, 16, 18, 20]).map((h) => (
                  <TouchableOpacity
                    key={h}
                    accessibilityRole="button"
                    accessibilityLabel={`${h}h`}
                    accessibilityState={{ selected: backfillHours === h }}
                    style={{
                      minWidth: rs(48),
                      flexGrow: 1,
                      paddingVertical: vs(9),
                      paddingHorizontal: rs(6),
                      borderRadius: rs(10),
                      alignItems: 'center',
                      backgroundColor: backfillHours === h ? colors.primary : colors.backgroundSecondary,
                    }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setBackfillHours(h);
                    }}
                  >
                    <Text style={{ fontSize: fs(13), fontWeight: '800', color: backfillHours === h ? '#FFF' : colors.text }}>
                      {h}h
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                {isZh ? (isHant ? '何時結束進食/斷食？' : '何时结束进食/断食？') : tx(language, "Ended when?")}
              </Text>
              <View style={{ flexDirection: 'row', gap: rs(8), marginBottom: vs(16) }}>
                {[
                  { label: isZh ? (isHant ? '剛剛' : '刚刚') : tx(language, "Now"), ago: 0 },
                  { label: isZh ? (isHant ? '1小時前' : '1小时前') : tx(language, "1h ago"), ago: 1 },
                  { label: isZh ? (isHant ? '2小時前' : '2小时前') : tx(language, "2h ago"), ago: 2 },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.ago}
                    accessibilityRole="button"
                    accessibilityLabel={opt.label}
                    accessibilityState={{ selected: backfillEndedHoursAgo === opt.ago }}
                    style={{
                      flex: 1,
                      paddingVertical: vs(9),
                      paddingHorizontal: rs(6),
                      borderRadius: rs(10),
                      alignItems: 'center',
                      backgroundColor: backfillEndedHoursAgo === opt.ago ? colors.primary : colors.backgroundSecondary,
                    }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setBackfillEndedHoursAgo(opt.ago);
                    }}
                  >
                    <Text
                      style={{ fontSize: fs(12), fontWeight: '700', color: backfillEndedHoursAgo === opt.ago ? '#FFF' : colors.text }}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.82}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: rs(10) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? '取消' : tx(language, "Cancel")}
                  style={{ flex: 1, paddingVertical: vs(11), paddingHorizontal: rs(8), borderRadius: rs(12), backgroundColor: colors.divider, alignItems: 'center' }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowBackfillModal(false);
                  }}
                >
                  <Text
                    style={{ fontSize: fs(14), fontWeight: '700', color: colors.text }}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {isZh ? '取消' : tx(language, "Cancel")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? (isHant ? '確認補錄' : '确认补录') : tx(language, "Save")}
                  style={{ flex: 1, paddingVertical: vs(11), paddingHorizontal: rs(8), borderRadius: rs(12), backgroundColor: colors.primary, alignItems: 'center' }}
                  onPress={async () => {
                    if (busyRef.current) return;
                    busyRef.current = true;
                    try {
                      const endTs = Date.now() - backfillEndedHoursAgo * 3600000;
                      const startTs = endTs - backfillHours * 3600000;
                      await logManualFastingSession(startTs, endTs);
                      if (!mountedRef.current) return;
                      setShowBackfillModal(false);
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                      Alert.alert(
                        isZh ? (isHant ? '已補錄' : '已补录') : tx(language, "Logged"),
                        isZh
                          ? (isHant ? `已記錄 1 次 ${backfillHours} 小時輕斷食。` : `已记录 1 次 ${backfillHours} 小时轻断食。`)
                          : txf(language, "Logged a {0}h fasting session.", backfillHours)
                      );
                    } catch {
                      /* ignore transient errors */
                    } finally {
                      busyRef.current = false;
                    }
                  }}
                >
                  <Text
                    style={{ fontSize: fs(14), fontWeight: '700', color: '#FFF' }}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {isZh ? (isHant ? '確認補錄' : '确认补录') : tx(language, "Save")}
                  </Text>
                </TouchableOpacity>
              </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {showEditActiveModal && (
        <Modal
          visible={showEditActiveModal}
          transparent
          statusBarTranslucent
          animationType="fade"
          supportedOrientations={ALL_MODAL_ORIENTATIONS}
          onRequestClose={() => setShowEditActiveModal(false)}
        >
          <View
            accessibilityViewIsModal
            style={{
              flex: 1,
              backgroundColor: 'rgba(17,23,21,0.58)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: rs(20),
              paddingLeft: Math.max(rs(20), insets.left),
              paddingRight: Math.max(rs(20), insets.right),
            }}
          >
            <Pressable
              accessible={false}
              style={StyleSheet.absoluteFill}
              onPress={() => setShowEditActiveModal(false)}
            />
            <View style={{ width: '100%', maxWidth: Math.min(rl.modalMaxWidth, 500), maxHeight: '88%', borderRadius: rs(20), padding: rs(18), backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }}>
              <ScrollView showsVerticalScrollIndicator={false}>
              <Text accessibilityRole="header" style={{ fontSize: fs(17), fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: vs(10) }}>
                {isZh ? (isHant ? '✏️ 調整當前斷食起止' : '✏️ 调整当前断食起止') : tx(language, "✏️ Edit Active Fast")}
              </Text>
              <Text style={{ fontSize: fs(12.5), color: colors.textSecondary, textAlign: 'center', marginBottom: vs(10) }}>
                {`${isZh ? (isHant ? '開始' : '开始') : tx(language, "Start")}: ${formatFastTimestamp(draftStartTime, isZh)}  →  ${isZh ? (isHant ? '預計結束' : '预计结束') : tx(language, "Target End")}: ${formatFastTimestamp(draftStartTime + draftDurationHours * 3600000, isZh)}`}
              </Text>
              <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                {isZh ? (isHant ? '微調開始時間（早開 / 晚開均可）' : '微调开始时间（早开 / 晚开均可）') : tx(language, "Shift Start Time")}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), marginBottom: vs(12) }}>
                {[
                  { label: '-1h', deltaMs: -3600000 },
                  { label: '-30m', deltaMs: -1800000 },
                  { label: '-15m', deltaMs: -900000 },
                  { label: '+15m', deltaMs: 900000 },
                  { label: '+30m', deltaMs: 1800000 },
                  { label: '+1h', deltaMs: 3600000 },
                ].map((step) => (
                  <TouchableOpacity
                    key={step.label}
                    accessibilityRole="button"
                    accessibilityLabel={step.label}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      const now = Date.now();
                      setDraftStartTime((prev) =>
                        Math.max(now - 72 * 3600000, Math.min(now - 60000, prev + step.deltaMs))
                      );
                    }}
                    style={{
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(7),
                      borderRadius: rs(10),
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.backgroundSecondary,
                    }}
                  >
                    <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] }}>{step.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                {isZh ? (isHant ? '目標斷食時長' : '目标断食时长') : tx(language, "Target Duration")}
              </Text>
              <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), marginBottom: vs(16) }}>
                {(omadEligibility.unlocked ? [14, 16, 18, 20, 23, 24, 36] : [14, 16, 18, 20, 36]).map((h) => {
                  const active = draftDurationHours === h;
                  return (
                    <TouchableOpacity
                      key={h}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${h}h`}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setDraftDurationHours(h);
                      }}
                      style={{
                        paddingHorizontal: rs(11),
                        paddingVertical: vs(7),
                        borderRadius: rs(10),
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                      }}
                    >
                      <Text style={{ fontSize: fs(12.5), fontWeight: '800', fontVariant: ['tabular-nums'], color: active ? colors.primary : colors.textSecondary }}>
                        {h}h
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={{ flexDirection: 'row', gap: rs(10) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? '取消' : tx(language, "Cancel")}
                  style={{ flex: 1, paddingVertical: vs(11), borderRadius: rs(12), backgroundColor: colors.backgroundSecondary, alignItems: 'center' }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowEditActiveModal(false);
                  }}
                >
                  <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.text }}>
                    {isZh ? '取消' : tx(language, "Cancel")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? (isHant ? '保存調整' : '保存调整') : tx(language, "Save")}
                  style={{ flex: 1, paddingVertical: vs(11), borderRadius: rs(12), backgroundColor: colors.primary, alignItems: 'center' }}
                  onPress={async () => {
                    if (busyRef.current) return;
                    busyRef.current = true;
                    try {
                      await adjustActiveFastingStartTime(draftStartTime, draftDurationHours);
                      if (!mountedRef.current) return;
                      setShowEditActiveModal(false);
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                    } catch {
                      /* ignore transient errors */
                    } finally {
                      busyRef.current = false;
                    }
                  }}
                >
                  <Text style={{ fontSize: fs(14), fontWeight: '700', color: '#FFF' }}>
                    {isZh ? (isHant ? '保存調整' : '保存调整') : tx(language, "Save")}
                  </Text>
                </TouchableOpacity>
              </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
      </View>

      {showDisclaimerModal && (
        <FastingDisclaimerModal
          visible={showDisclaimerModal}
          onClose={handleCloseDisclaimer}
          onAgree={handleAgreeDisclaimer}
          colors={colors}
          language={language}
        />
      )}

      {showSetupModal && (
        <FastingSetupModal
          visible={showSetupModal}
          onClose={handleCloseSetup}
          onStart={handleStartSetup}
          colors={colors}
          language={language}
          initialHours={lastFastingDuration}
          isProUnlocked={isProUnlocked}
          isBillingEnabled={isBillingEnabled}
          omadEligibility={omadEligibility}
          safetyLock={safetyLock}
          consecutiveExtended={consecutiveExtended}
          onRequirePro={handleRequireProSetup}
        />
      )}

      {showRefeedModal && (
        <RefeedRitualModal
          visible={showRefeedModal}
          fastingHours={refeedHours}
          onClose={handleCloseRefeed}
        />
      )}
    </>
  );
});

// 免责声明弹窗
interface FastingDisclaimerModalProps {
  visible: boolean;
  onClose: () => void;
  onAgree: () => void;
  colors: Colors;
  language: Language;
}

const FastingDisclaimerModal: React.FC<FastingDisclaimerModalProps> = React.memo(({
  visible,
  onClose,
  onAgree,
  colors,
  language,
}) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const [allChecked, setAllChecked] = useState(false);
  const [checkboxes, setCheckboxes] = useState({
    healthRisk: false,
    stopImmediately: false,
    notMedicalAdvice: false,
    consultDoctor: false,
  });

  const toggleCheckbox = (key: keyof typeof checkboxes) => {
    void Haptics.selectionAsync().catch(() => {});
    const newCheckboxes = { ...checkboxes, [key]: !checkboxes[key] };
    setCheckboxes(newCheckboxes);
    setAllChecked(Object.values(newCheckboxes).every((v) => v));
  };

  const handleAgreeAll = () => {
    void Haptics.selectionAsync().catch(() => {});
    const allTrue = {
      healthRisk: true,
      stopImmediately: true,
      notMedicalAdvice: true,
      consultDoctor: true,
    };
    setCheckboxes(allTrue);
    setAllChecked(true);
  };

  const getTerms = () => {
    const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
    const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
    const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
    if (isHant) {
      return {
        title: '禁食免責聲明與條款',
        subtitle: '開始前請仔細閱讀並同意以下條款',
        section1: {
          title: '⚠️ 健康風險',
          content: '禁食可能不適合所有人。如果您有以下任何情況，請在禁食前諮詢醫生：\n• 孕期或哺乳期\n• 飲食失調\n• 糖尿病或血糖問題\n• 心臟疾病\n• 未滿18歲\n• 正在服用處方藥物',
        },
        section2: {
          title: '🚨 身體不適立即停止',
          content: '如果在禁食期間出現以下任何症狀，請立即停止並進食：\n• 頭暈或眼花\n• 心慌或心跳不規律\n• 極度虛弱或疲勞\n• 噁心或嘔吐\n• 胸痛\n• 昏厥',
        },
        section3: {
          title: '📋 非醫療建議',
          content: '本應用僅提供禁食記錄工具。內容不旨在替代專業醫療建議、診斷或治療。',
        },
        section4: {
          title: '👨‍⚕️ 諮詢醫生',
          content: '對於任何醫療狀況或禁食計劃相關的疑問，請務必諮詢您的醫生或其他合格的健康提供者。',
        },
        agree1: '我了解健康風險，確認身體狀況適合禁食',
        agree2: '我承諾如果感到不適會立即停止禁食',
        agree3: '我了解這不構成醫療建議',
        agree4: '如有健康疑慮，我會諮詢醫生',
        agreeAll: '✓ 同意全部',
        agree: '同意並繼續',
        decline: '取消',
      };
    }
    if (isZh) {
      return {
        title: '禁食免责声明与条款',
        subtitle: '开始前请仔细阅读并同意以下条款',
        section1: {
          title: '⚠️ 健康风险',
          content: '禁食可能不适合所有人。如果您有以下任何情况，请在禁食前咨询医生：\n• 孕期或哺乳期\n• 饮食失调\n• 糖尿病或血糖问题\n• 心脏疾病\n• 未满18岁\n• 正在服用处方药物',
        },
        section2: {
          title: '🚨 身体不适立即停止',
          content: '如果在禁食期间出现以下任何症状，请立即停止并进食：\n• 头晕或眼花\n• 心慌或心跳不规律\n• 极度虚弱或疲劳\n• 恶心或呕吐\n• 胸痛\n• 昏厥',
        },
        section3: {
          title: '📋 非医疗建议',
          content: '本应用仅提供禁食记录工具。内容不旨在替代专业医疗建议、诊断或治疗。',
        },
        section4: {
          title: '👨‍⚕️ 咨询医生',
          content: '对于任何医疗状况或禁食计划相关的疑问，请务必咨询您的医生或其他合格的健康提供者。',
        },
        agree1: '我了解健康风险，确认身体状况适合禁食',
        agree2: '我承诺如果感到不适会立即停止禁食',
        agree3: '我了解这不构成医疗建议',
        agree4: '如有健康疑虑，我会咨询医生',
        agreeAll: '✓ 同意全部',
        agree: '同意并继续',
        decline: '取消',
      };
    }
    return {
      title: tx(language, 'Fasting Disclaimer & Terms'),
      subtitle: tx(language, 'Please read and accept the following terms before starting'),
      section1: {
        title: tx(language, '⚠️ Health Risks'),
        content: tx(language, 'Fasting may not be suitable for everyone. If you have any of the following conditions, please consult a doctor before fasting:\n• Pregnant or breastfeeding\n• Eating disorders\n• Diabetes or blood sugar issues\n• Heart disease\n• Under 18 years old\n• Taking prescription medications'),
      },
      section2: {
        title: tx(language, '🚨 Stop Immediately If Unwell'),
        content: tx(language, 'If you experience any of the following symptoms during fasting, STOP immediately and eat:\n• Dizziness or lightheadedness\n• Palpitations or irregular heartbeat\n• Extreme weakness or fatigue\n• Nausea or vomiting\n• Chest pain\n• Fainting'),
      },
      section3: {
        title: tx(language, '📋 Not Medical Advice'),
        content: tx(language, 'This app provides fasting tracking tools only. The content is not intended to be a substitute for professional medical advice, diagnosis, or treatment.'),
      },
      section4: {
        title: tx(language, '👨‍⚕️ Consult Your Doctor'),
        content: tx(language, 'Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition or fasting program.'),
      },
      agree1: tx(language, 'I understand the health risks and confirm I am physically able to fast'),
      agree2: tx(language, 'I promise to stop fasting immediately if I feel unwell'),
      agree3: tx(language, 'I understand this is not medical advice'),
      agree4: tx(language, 'I will consult a doctor if I have any health concerns'),
      agreeAll: tx(language, '✓ Agree All'),
      agree: tx(language, 'I Agree & Continue'),
      decline: tx(language, 'Decline'),
    };
  };

  if (!visible) return null;

  const terms = getTerms();

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      supportedOrientations={ALL_MODAL_ORIENTATIONS}
      onRequestClose={onClose}
    >
      <View
        accessibilityViewIsModal
        style={[
          styles.modalOverlay,
          {
            paddingLeft: Math.max(rs(20), insets.left),
            paddingRight: Math.max(rs(20), insets.right),
          },
        ]}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={[styles.disclaimerContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), marginBottom: Math.max(0, insets.bottom) }]}>
          <Text accessibilityRole="header" style={[styles.disclaimerTitle, { color: colors.text }]}>{terms.title}</Text>
          <Text style={[styles.disclaimerSubtitle, { color: colors.textSecondary }]}>
            {terms.subtitle}
          </Text>

          <ScrollView style={styles.disclaimerScroll} showsVerticalScrollIndicator={false}>
            {/* Section 1 */}
            <View style={[styles.disclaimerSection, { backgroundColor: safeHexAlpha(colors.warning, '10', '#C48329') }]}>
              <Text style={[styles.disclaimerSectionTitle, { color: colors.warning }]}>
                {terms.section1.title}
              </Text>
              <Text style={[styles.disclaimerSectionText, { color: colors.textSecondary }]}>
                {terms.section1.content}
              </Text>
            </View>

            {/* Section 2 */}
            <View style={[styles.disclaimerSection, { backgroundColor: safeHexAlpha(colors.error, '10', '#D94F4F') }]}>
              <Text style={[styles.disclaimerSectionTitle, { color: colors.error }]}>
                {terms.section2.title}
              </Text>
              <Text style={[styles.disclaimerSectionText, { color: colors.textSecondary }]}>
                {terms.section2.content}
              </Text>
            </View>

            {/* Section 3 */}
            <View style={[styles.disclaimerSection, { backgroundColor: safeHexAlpha(colors.info, '10', '#4A7C9B') }]}>
              <Text style={[styles.disclaimerSectionTitle, { color: colors.info }]}>
                {terms.section3.title}
              </Text>
              <Text style={[styles.disclaimerSectionText, { color: colors.textSecondary }]}>
                {terms.section3.content}
              </Text>
            </View>

            {/* Section 4 */}
            <View style={[styles.disclaimerSection, { backgroundColor: safeHexAlpha(colors.success, '10', '#2E7D32') }]}>
              <Text style={[styles.disclaimerSectionTitle, { color: colors.success }]}>
                {terms.section4.title}
              </Text>
              <Text style={[styles.disclaimerSectionText, { color: colors.textSecondary }]}>
                {terms.section4.content}
              </Text>
            </View>

            {/* Checkboxes */}
            <View style={styles.disclaimerCheckboxes}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={terms.agreeAll}
                style={[styles.agreeAllButton, { backgroundColor: safeHexAlpha(colors.primary, '15'), borderColor: colors.primary }]}
                onPress={handleAgreeAll}
              >
                <Text style={[styles.agreeAllButtonText, { color: colors.primary }]}>{terms.agreeAll}</Text>
              </TouchableOpacity>
              <DisclaimerCheckbox
                checked={checkboxes.healthRisk}
                onPress={() => toggleCheckbox('healthRisk')}
                text={terms.agree1}
                colors={colors}
              />
              <DisclaimerCheckbox
                checked={checkboxes.stopImmediately}
                onPress={() => toggleCheckbox('stopImmediately')}
                text={terms.agree2}
                colors={colors}
              />
              <DisclaimerCheckbox
                checked={checkboxes.notMedicalAdvice}
                onPress={() => toggleCheckbox('notMedicalAdvice')}
                text={terms.agree3}
                colors={colors}
              />
              <DisclaimerCheckbox
                checked={checkboxes.consultDoctor}
                onPress={() => toggleCheckbox('consultDoctor')}
                text={terms.agree4}
                colors={colors}
              />
            </View>
          </ScrollView>

          {/* Buttons */}
          <View style={styles.disclaimerButtons}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={terms.decline}
              style={[styles.disclaimerButton, styles.declineButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
            >
              <Text style={[styles.disclaimerButtonText, { color: colors.text }]}>{terms.decline}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ disabled: !allChecked }}
              accessibilityLabel={terms.agree}
              style={[
                styles.disclaimerButton,
                styles.agreeButton,
                { backgroundColor: allChecked ? colors.primary : colors.divider },
              ]}
              onPress={onAgree}
              disabled={!allChecked}
            >
              <Text style={styles.disclaimerAgreeText}>✓ {terms.agree}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

// 单个复选框组件
const DisclaimerCheckbox = React.memo<{
  checked: boolean;
  onPress: () => void;
  text: string;
  colors: Colors;
}>(({ checked, onPress, text, colors }) => (
  <TouchableOpacity
    accessibilityRole="checkbox"
    accessibilityState={{ checked }}
    accessibilityLabel={text}
    style={styles.disclaimerCheckboxRow}
    onPress={onPress}
  >
    <View style={[styles.disclaimerCheckbox, checked && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      {checked && <Text style={styles.disclaimerCheckmark}>✓</Text>}
    </View>
    <Text style={[styles.disclaimerCheckboxText, { color: colors.text }]}>{text}</Text>
  </TouchableOpacity>
));

interface FastingSetupModalProps {
  visible: boolean;
  onClose: () => void;
  onStart: (hours: number) => void | Promise<void>;
  colors: Colors;
  language: Language;
  initialHours?: number;
  isProUnlocked: boolean;
  isBillingEnabled: boolean;
  omadEligibility: OmadEligibilityStatus;
  safetyLock: ExtendedFastSafetyLock;
  consecutiveExtended: ConsecutiveExtendedFastStatus;
  onRequirePro: (hint: string) => void;
}

const FastingSetupModal: React.FC<FastingSetupModalProps> = React.memo(({
  visible,
  onClose,
  onStart,
  colors,
  language,
  initialHours = 16,
  isProUnlocked,
  isBillingEnabled,
  omadEligibility,
  safetyLock,
  consecutiveExtended,
  onRequirePro,
}) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantFastingRhythmText(s) : s);
  const [selectedHours, setSelectedHours] = useState(initialHours);
  const [warningAcknowledged, setWarningAcknowledged] = useState(false);
  const startingRef = useRef(false);
  const setupMountedRef = useRef(true);
  const alertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setupMountedRef.current = true;
    return () => {
      setupMountedRef.current = false;
      if (alertTimerRef.current) {
        clearTimeout(alertTimerRef.current);
        alertTimerRef.current = null;
      }
    };
  }, []);

  // 当弹窗打开时，更新选择的时长为初始值（新手未达标时自动回退至 18h）
  useEffect(() => {
    if (visible) {
      const safeInit = initialHours >= 14 ? initialHours : 16;
      setSelectedHours(
        !omadEligibility.unlocked && (safeInit === 23 || safeInit === 24) ? 18 : safeInit
      );
    }
  }, [visible, initialHours, omadEligibility.unlocked]);

  const getModalTitle = () => {
    if (isZh) return isHant ? '選擇時長' : '选择时长';
    return tx(language, 'Select Duration');
  };

  const setupOmadCopy = localizeOmadSafetyCopy(language);
  const isExtendedRisk = selectedHours >= 20;

  const getHealthWarningTitle = () => {
    if (isExtendedRisk) return setupOmadCopy.extendedSetupWarnTitle;
    if (isZh) return isHant ? '溫馨提示' : '温馨提示';
    return tx(language, 'Reminder');
  };

  const getHealthWarningText = () => {
    if (isExtendedRisk) return setupOmadCopy.extendedSetupWarnBody;
    if (isZh) return isHant ? '請聽從身體的聲音。如果感到不適，請立即停止禁食。' : '请听从身体的声音。如果感到不适，请立即停止禁食。';
    return tx(language, 'Listen to your body. If you feel unwell, stop fasting immediately.');
  };

  const getAcknowledgeText = () => {
    if (isZh) return isHant ? '我已了解' : '我已了解';
    return tx(language, 'I understand');
  };

  const getStartText = () => {
    if (isZh) return isHant ? '開始' : '开始';
    return tx(language, 'Start');
  };

  const t = {
    cancel: isZh ? '取消' : tx(language, 'Cancel'),
  };

  const handleStart = async () => {
    if (!warningAcknowledged || startingRef.current) return;
    startingRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    const hoursSnapshot = selectedHours;
    try {
      await onStart(hoursSnapshot);
      if (setupMountedRef.current) {
        setWarningAcknowledged(false);
      }

      const getSuccessTitle = () => {
        if (isZh) return isHant ? '禁食開始！' : '禁食开始！';
        return tx(language, 'Fasting Started!');
      };
      const getSuccessMessage = () => {
        if (isZh) return isHant ? `${hoursSnapshot}小時倒計時開始，加油！` : `${hoursSnapshot}小时倒计时开始，加油！`;
        return txf(language, '{0}h countdown started. You got this!', hoursSnapshot);
      };
      if (alertTimerRef.current) clearTimeout(alertTimerRef.current);
      alertTimerRef.current = setTimeout(() => {
        alertTimerRef.current = null;
        if (setupMountedRef.current) {
          Alert.alert(getSuccessTitle(), getSuccessMessage());
        }
      }, 100);
    } catch {
      /* ignore transient errors */
    } finally {
      startingRef.current = false;
    }
  };

  const handleClose = () => {
    setWarningAcknowledged(false);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      supportedOrientations={ALL_MODAL_ORIENTATIONS}
      onRequestClose={handleClose}
    >
      <View
        accessibilityViewIsModal
        style={[
          styles.modalOverlay,
          {
            paddingLeft: Math.max(rs(20), insets.left),
            paddingRight: Math.max(rs(20), insets.right),
          },
        ]}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
        />
        <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 500), maxHeight: '88%', marginBottom: Math.max(0, insets.bottom) }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
          <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{getModalTitle()}</Text>

          <View accessibilityRole="tablist" style={styles.hoursGrid}>
            {EXTENDED_FASTING_PROTOCOLS.map((proto) => {
              const proLocked = proto.requiresPro && isBillingEnabled && !isProUnlocked;
              const cycleOrRecoveryLocked = !proLocked && proto.hours >= 20 && safetyLock.blocked;
              const beginnerLocked =
                !proLocked &&
                !cycleOrRecoveryLocked &&
                !proto.requiresPro &&
                proto.hours >= 23 &&
                !omadEligibility.unlocked;
              const locked = proLocked || cycleOrRecoveryLocked || beginnerLocked;
              const selected = selectedHours === proto.hours;
              return (
                <TouchableOpacity
                  key={proto.hours}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${proto.hours}h`}
                  style={[
                    styles.hourButton,
                    selected
                      ? { backgroundColor: colors.primary }
                      : { backgroundColor: colors.backgroundSecondary },
                    locked && { opacity: beginnerLocked || cycleOrRecoveryLocked ? 0.72 : 0.78 },
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    if (cycleOrRecoveryLocked) {
                      Alert.alert(
                        safetyLock.reason === 'menstrual_cycle'
                          ? setupOmadCopy.cycleBlockTitle
                          : setupOmadCopy.recoveryPauseBlockTitle,
                        safetyLock.reason === 'menstrual_cycle'
                          ? setupOmadCopy.cycleBlockBody
                          : setupOmadCopy.recoveryPauseBlockBody
                      );
                      return;
                    }
                    if (beginnerLocked) {
                      Alert.alert(
                        setupOmadCopy.gateAlertTitle,
                        setupOmadCopy.formatGateAlertBody(
                          omadEligibility.meditationHours,
                          omadEligibility.completedDays
                        )
                      );
                      return;
                    }
                    if (proLocked) {
                      onRequirePro(
                        isZh
                          ? (isHant
                              ? `${zhText(proto.labelZh)} 高階協議屬於全享 Pro 權益（14h–24h 與 OMAD 永久免費）`
                              : `${proto.labelZh} 高阶协议属于全享 Pro 权益（14h–24h 与 OMAD 永久免费）`)
                          : isEs
                          ? `El protocolo ${proto.labelEs} requiere NoonFast Pro (14h–24h y OMAD son gratis).`
                          : txf(language, "{0} is unlocked with NoonFast Pro (14h–24h & OMAD stay free forever).", tx(language, proto.labelEn))
                      );
                      return;
                    }
                    if (proto.hours >= 20 && selectedHours < 20) {
                      setWarningAcknowledged(false);
                    }
                    setSelectedHours(proto.hours);
                  }}
                >
                  <Text
                    style={[
                      styles.hourButtonText,
                      selected ? { color: '#fff' } : { color: colors.text },
                    ]}
                  >
                    {proto.hours}h{locked ? ' 🔒' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {(() => {
            const activeProto = EXTENDED_FASTING_PROTOCOLS.find((p) => p.hours === selectedHours);
            if (!activeProto) return null;
            return (
              <Text style={{ fontSize: fs(12), color: colors.textSecondary, textAlign: 'center', marginBottom: vs(omadEligibility.unlocked ? 10 : 4) }}>
                {isZh ? `${zhText(activeProto.labelZh)} · ${zhText(activeProto.descZh)}` : isEs ? `${activeProto.labelEs} · ${activeProto.descEs}` : `${tx(language, activeProto.labelEn)} · ${tx(language, activeProto.descEn)}`}
              </Text>
            );
          })()}
          {!omadEligibility.unlocked && (
            <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.warning, textAlign: 'center', marginBottom: vs(10) }}>
              23h / 24h {setupOmadCopy.formatGateProgressChip(omadEligibility.meditationHours, omadEligibility.completedDays)}
            </Text>
          )}

          {selectedHours >= 22 && consecutiveExtended.shouldRecommendRecoveryDay && (
            <View
              style={[
                styles.warningBox,
                {
                  backgroundColor: safeHexAlpha(colors.success, '14', '#2E7D32'),
                  borderWidth: 1,
                  borderColor: safeHexAlpha(colors.success, '42', '#2E7D32'),
                },
              ]}
            >
              <Text style={[styles.warningTitle, { color: colors.success }]}>
                {setupOmadCopy.consecutiveRecoveryBannerTitle}
              </Text>
              <Text style={[styles.warningText, { color: colors.textSecondary }]}>
                {setupOmadCopy.formatConsecutiveRecoveryBody(
                  Math.max(consecutiveExtended.consecutiveDays, consecutiveExtended.recent7DayCount)
                )}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.warningBox,
              {
                backgroundColor: isExtendedRisk
                  ? safeHexAlpha(colors.error, '12', '#D94F4F')
                  : safeHexAlpha(colors.warning, '15', '#C48329'),
                borderWidth: isExtendedRisk ? 1 : 0,
                borderColor: isExtendedRisk ? safeHexAlpha(colors.error, '38', '#D94F4F') : 'transparent',
              },
            ]}
          >
            <Text style={[styles.warningTitle, { color: isExtendedRisk ? colors.error : colors.warning }]}>
              {isExtendedRisk ? getHealthWarningTitle() : `⚠️ ${getHealthWarningTitle()}`}
            </Text>
            <Text style={[styles.warningText, { color: colors.textSecondary }]}>
              {getHealthWarningText()}
            </Text>
            {isExtendedRisk && (
              <Text style={{ fontSize: fs(10.5), lineHeight: fs(14), color: colors.textLight, marginTop: vs(6), fontWeight: '500' }}>
                {setupOmadCopy.shortDisclaimerFoot}
              </Text>
            )}
          </View>

          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked: warningAcknowledged }}
            accessibilityLabel={getAcknowledgeText()}
            style={styles.checkboxRow}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setWarningAcknowledged(!warningAcknowledged);
            }}
          >
            <View style={[styles.checkbox, warningAcknowledged && { backgroundColor: colors.primary }]}>
              {warningAcknowledged && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={[styles.checkboxLabel, { color: colors.text }]}>{getAcknowledgeText()}</Text>
          </TouchableOpacity>

          <View style={styles.modalButtons}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.modalButton, styles.cancelModalButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                handleClose();
              }}
            >
              <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ disabled: !warningAcknowledged }}
              accessibilityLabel={getStartText()}
              style={[
                styles.modalButton,
                styles.startModalButton,
                { backgroundColor: warningAcknowledged ? colors.primary : colors.divider },
              ]}
              onPress={handleStart}
              disabled={!warningAcknowledged}
            >
              <Text style={styles.startButtonText}>⏰ {getStartText()}</Text>
            </TouchableOpacity>
          </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: rs(20),
    padding: rs(20),
    marginBottom: vs(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: vs(2) },
    shadowOpacity: 0.1,
    shadowRadius: rs(4),
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(16),
  },
  title: {
    fontSize: fs(18),
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: rs(12),
    paddingVertical: vs(4),
    borderRadius: rs(12),
  },
  badgeText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(20),
  },
  timeSection: {
    alignItems: 'center',
  },
  timeValue: {
    fontSize: fs(36),
    fontWeight: 'bold',
    minWidth: rs(60),
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  timeLabel: {
    fontSize: fs(12),
    marginTop: vs(4),
  },
  timeSeparator: {
    fontSize: fs(32),
    fontWeight: 'bold',
    marginHorizontal: rs(8),
  },
  startButton: {
    paddingVertical: vs(16),
    borderRadius: rs(14),
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: fs(16),
    fontWeight: '600',
  },
  testButton: {
    marginTop: vs(12),
    paddingVertical: vs(12),
    borderRadius: rs(14),
    alignItems: 'center',
  },
  testButtonText: {
    color: '#fff',
    fontSize: fs(14),
    fontWeight: '600',
  },
  cancelButton: {
    marginTop: vs(12),
    paddingVertical: vs(12),
    borderRadius: rs(12),
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: fs(14),
    fontWeight: '500',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(20),
  },
  modalContent: {
    borderRadius: rs(24),
    padding: rs(24),
    width: '100%',
    maxWidth: rs(360),
  },
  modalTitle: {
    fontSize: fs(20),
    fontWeight: 'bold',
    marginBottom: vs(20),
    textAlign: 'center',
  },
  hoursGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: rs(10),
    marginBottom: vs(20),
  },
  hourButton: {
    width: rs(70),
    height: rs(50),
    borderRadius: rs(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  hourButtonText: {
    fontSize: fs(16),
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  warningBox: {
    borderRadius: rs(12),
    padding: rs(16),
    marginBottom: vs(16),
  },
  warningTitle: {
    fontSize: fs(14),
    fontWeight: '600',
    marginBottom: vs(8),
  },
  warningText: {
    fontSize: fs(13),
    lineHeight: vs(20),
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: vs(20),
  },
  checkbox: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(6),
    borderWidth: 2,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: rs(12),
  },
  checkmark: {
    color: '#fff',
    fontSize: fs(14),
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: fs(14),
    flex: 1,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: rs(12),
  },
  modalButton: {
    flex: 1,
    paddingVertical: vs(14),
    borderRadius: rs(12),
    alignItems: 'center',
  },
  cancelModalButton: {},
  startModalButton: {},
  modalButtonText: {
    fontSize: fs(16),
    fontWeight: '600',
  },
  // Disclaimer modal styles
  disclaimerContent: {
    borderRadius: rs(24),
    padding: rs(24),
    width: '100%',
    maxWidth: rs(400),
    maxHeight: '80%',
  },
  disclaimerTitle: {
    fontSize: fs(22),
    fontWeight: 'bold',
    marginBottom: vs(8),
    textAlign: 'center',
  },
  disclaimerSubtitle: {
    fontSize: fs(14),
    marginBottom: vs(16),
    textAlign: 'center',
  },
  disclaimerScroll: {
    maxHeight: vs(400),
    marginBottom: vs(16),
  },
  disclaimerSection: {
    borderRadius: rs(12),
    padding: rs(16),
    marginBottom: vs(12),
  },
  disclaimerSectionTitle: {
    fontSize: fs(15),
    fontWeight: '700',
    marginBottom: vs(8),
  },
  disclaimerSectionText: {
    fontSize: fs(13),
    lineHeight: vs(20),
  },
  disclaimerCheckboxes: {
    marginTop: vs(8),
  },
  agreeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(12),
    paddingHorizontal: rs(20),
    borderRadius: rs(12),
    borderWidth: 1,
    marginBottom: vs(8),
  },
  agreeAllButtonText: {
    fontSize: fs(15),
    fontWeight: '600',
  },
  disclaimerCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: vs(12),
    paddingVertical: vs(4),
  },
  disclaimerCheckbox: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(6),
    borderWidth: 2,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: rs(12),
    marginTop: vs(2),
  },
  disclaimerCheckmark: {
    color: '#fff',
    fontSize: fs(14),
    fontWeight: 'bold',
  },
  disclaimerCheckboxText: {
    fontSize: fs(13),
    flex: 1,
    lineHeight: vs(20),
  },
  disclaimerButtons: {
    flexDirection: 'row',
    gap: rs(12),
  },
  disclaimerButton: {
    flex: 1,
    paddingVertical: vs(14),
    borderRadius: rs(12),
    alignItems: 'center',
  },
  declineButton: {},
  agreeButton: {},
  disclaimerButtonText: {
    fontSize: fs(16),
    fontWeight: '600',
  },
  disclaimerAgreeText: {
    color: '#fff',
    fontSize: fs(16),
    fontWeight: '600',
  },
});
