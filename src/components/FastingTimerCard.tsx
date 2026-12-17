import React, { useState, useEffect, useRef } from 'react';
import { AppState, View, Text, StyleSheet, TouchableOpacity, Modal, Alert, ScrollView } from 'react-native';
import { useApp } from '../context/AppContext';
import { responsiveSize, fs, rs, vs } from '../theme/responsive';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getFastingDisclaimerAgreed,
  saveFastingDisclaimerAgreed,
  getLastFastingDuration,
  saveLastFastingDuration,
} from '../services/storage';
import { EXTENDED_FASTING_PROTOCOLS, getPhysiologicalStage } from '../utils/fastingRhythm';
import { PhysiologicalTimelineCard } from './PhysiologicalTimelineCard';
import { RefeedRitualModal } from './RefeedRitualModal';
import { formatFastTimestamp } from '../utils/fastingEdit';
import { clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import type { Language } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';

interface FastingTimerCardProps {
  colors: any;
  language: Language;
}

export const FastingTimerCard: React.FC<FastingTimerCardProps> = ({ colors, language }) => {
  const insets = useSafeAreaInsets();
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
  } = useApp();
  const isZh = language === 'zh' || language === 'zh-Hant';
  const isHant = language === 'zh-Hant';
  const isEs = language === 'es';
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
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [initialized, setInitialized] = useState(false);
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completingFastKeyRef = useRef<string | null>(null);

  useEffect(() => () => clearModalSwapTimer(modalSwapTimerRef), []);

  // 加载免责声明同意状态和上次禁食时长
  useEffect(() => {
    loadDisclaimerStatus();
    loadLastDuration();
  }, []);

  const loadDisclaimerStatus = async () => {
    const agreed = await getFastingDisclaimerAgreed();
    setDisclaimerAgreed(agreed);
  };

  const loadLastDuration = async () => {
    const duration = await getLastFastingDuration();
    setLastFastingDuration(duration);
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
      const now = Date.now();
      const diff = activeFasting.endTime - now;

      if (!Number.isFinite(diff) || diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimeLeft();

    const initTimer = setTimeout(() => {
      setInitialized(true);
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
      const rawHours = Number.isFinite(activeFasting.startTime)
        ? (Date.now() - activeFasting.startTime) / (1000 * 60 * 60)
        : (activeFasting.durationHours || 16);
      const completedHours = Number.isFinite(rawHours) ? Math.max(1, rawHours) : 16;
      completeFastingSession();
      setInitialized(false);
      setShowPostFastMood(true);
      if (completedHours >= 8) {
        setRefeedHours(Math.round(completedHours * 10) / 10);
        setShowRefeedModal(true);
      }
    }
  }, [timeLeft, activeFasting, initialized]);

  const handleStartPress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // 检查是否已同意免责声明
    const agreed = await getFastingDisclaimerAgreed();
    if (agreed) {
      setShowSetupModal(true);
    } else {
      setShowDisclaimerModal(true);
    }
  };

  const handleCancel = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await cancelFastingSession();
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

  const handleTest5Sec = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // 检查是否已同意免责声明
    const agreed = await getFastingDisclaimerAgreed();
    if (agreed) {
      await startFastingSession(lastFastingDuration);
    } else {
      setPendingQuickStart(true);
      setShowDisclaimerModal(true);
    }
  };

  return (
    <>
      <View style={[styles.container, { backgroundColor: colors.card }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {activeFasting ? getActiveLabel() : getFastingLabel()}
          </Text>
          {activeFasting && (
            <View style={[styles.badge, { backgroundColor: colors.success + '20' }]}>
              <Text style={[styles.badgeText, { color: colors.success }]}>
                {activeFasting.durationHours}{getHoursLabel()}
              </Text>
            </View>
          )}
        </View>

        {activeFasting ? (
          <View style={styles.timerContainer}>
            <View style={styles.timeSection}>
              <Text style={[styles.timeValue, { color: colors.primary }]}>{formatTime(timeLeft.hours)}</Text>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>{getHoursLabel()}</Text>
            </View>
            <Text style={[styles.timeSeparator, { color: colors.text }]}>:</Text>
            <View style={styles.timeSection}>
              <Text style={[styles.timeValue, { color: colors.primary }]}>{formatTime(timeLeft.minutes)}</Text>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>{getMinutesLabel()}</Text>
            </View>
            <Text style={[styles.timeSeparator, { color: colors.text }]}>:</Text>
            <View style={styles.timeSection}>
              <Text style={[styles.timeValue, { color: colors.primary }]}>{formatTime(timeLeft.seconds)}</Text>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>{getSecondsLabel()}</Text>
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
              style={[styles.testButton, { backgroundColor: colors.success }]}
              onPress={handleTest5Sec}
            >
              <Text style={styles.testButtonText}>⚡ {(language === 'zh' || language === 'zh-Hant') ? `快速开始 ${lastFastingDuration}小时` : language === 'es' ? `Inicio Rápido ${lastFastingDuration}h` : txf(language, "Quick Start {0}h", lastFastingDuration)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={{
                marginTop: vs(8),
                paddingVertical: vs(9),
                borderRadius: rs(10),
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
              }}
              onPress={() => {
                Haptics.selectionAsync();
                setShowBackfillModal(true);
              }}
            >
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary }}>
                {(language === 'zh' || language === 'zh-Hant') ? '📝 忘了打开计时？补录已完成断食' : tx(language, "📝 Forgot timer? Log past fast")}
              </Text>
            </TouchableOpacity>
            {showPostFastMood && (
              <View
                style={{
                  marginTop: vs(10),
                  padding: rs(10),
                  borderRadius: rs(12),
                  backgroundColor: colors.primary + '12',
                  borderWidth: 1,
                  borderColor: colors.primary + '36',
                }}
              >
                <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text, marginBottom: vs(6) }}>
                  {language === 'zh' || language === 'zh-Hant'
                    ? '🪷 断食刚结束！一键记录此刻体感：'
                    : language === 'es'
                    ? '🪷 Ayuno completado. ¿Cómo te sientes?'
                    : tx(language, "🪷 Fast complete! Tap your post-fast energy:")}
                </Text>
                <View style={{ flexDirection: 'row', gap: rs(6) }}>
                  {[
                    { score: 5, emoji: '✨', zh: '神清气爽', en: 'Energized', es: 'Con Energía' },
                    { score: 4, emoji: '😌', zh: '平稳舒适', en: 'Steady', es: 'Estable' },
                    { score: 2, emoji: '🥱', zh: '略感疲乏', en: 'Tired', es: 'Cansado' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.score}
                      accessibilityRole="button"
                      style={{
                        flex: 1,
                        paddingVertical: vs(7),
                        borderRadius: rs(8),
                        backgroundColor: colors.card,
                        borderWidth: 1,
                        borderColor: colors.border,
                        alignItems: 'center',
                      }}
                      onPress={async () => {
                        Haptics.selectionAsync();
                        await saveDailyWellness({
                          energy: opt.score,
                          mood: opt.score,
                          hunger: 3,
                          sleep: todayWellness?.sleep ?? 4,
                          waistCm: todayWellness?.waistCm,
                          note: todayWellness?.note,
                        });
                        setShowPostFastMood(false);
                      }}
                    >
                      <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text }}>
                        {opt.emoji} {language === 'zh' || language === 'zh-Hant' ? opt.zh : language === 'es' ? opt.es : tx(language, opt.en)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </>
        )}

        {activeFasting && (
          <>
            {(() => {
              const elapsedHrs = Math.max(0, (Date.now() - activeFasting.startTime) / (1000 * 60 * 60));
              const isZh = language === 'zh' || language === 'zh-Hant';
              return (
                <>
                  <PhysiologicalTimelineCard
                    elapsedHours={elapsedHrs}
                    targetDurationHours={activeFasting.durationHours}
                  />
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: rs(6), marginBottom: vs(10) }}>
                    <Text style={{ fontSize: fs(11), color: colors.textSecondary, fontWeight: '600' }}>
                      {isZh ? '补改开始：' : tx(language, "Backdate:")}
                    </Text>
                    {[30, 60, 120, 240].map((mins) => (
                      <TouchableOpacity
                        key={mins}
                        accessibilityRole="button"
                        style={{
                          paddingHorizontal: rs(8),
                          paddingVertical: vs(5),
                          borderRadius: rs(8),
                          backgroundColor: colors.backgroundSecondary,
                          borderWidth: 1,
                          borderColor: colors.border,
                        }}
                        onPress={async () => {
                          Haptics.selectionAsync();
                          await adjustActiveFastingStartTime(activeFasting.startTime - mins * 60000);
                        }}
                      >
                        <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                          -{mins < 60 ? `${mins}m` : `${mins / 60}h`}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={{
                        paddingHorizontal: rs(9),
                        paddingVertical: vs(5),
                        borderRadius: rs(8),
                        backgroundColor: colors.primary + '16',
                        borderWidth: 1,
                        borderColor: colors.primary + '44',
                      }}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setDraftStartTime(activeFasting.startTime);
                        setDraftDurationHours(activeFasting.durationHours);
                        setShowEditActiveModal(true);
                      }}
                    >
                      <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                        {isZh ? '✏️ 调整起止/时长' : tx(language, "✏️ Edit Time")}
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

      <Modal
        visible={showBackfillModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowBackfillModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(17,23,21,0.58)', justifyContent: 'center', alignItems: 'center', padding: rs(20) }}>
          <View style={{ width: '100%', maxWidth: rs(350), borderRadius: rs(20), padding: rs(18), backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }}>
            <Text style={{ fontSize: fs(17), fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: vs(10) }}>
              {(language === 'zh' || language === 'zh-Hant') ? '补录已完成单次断食' : tx(language, "Log Completed Fast")}
            </Text>
            <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
              {(language === 'zh' || language === 'zh-Hant') ? '断食时长' : tx(language, "Fasting Duration")}
            </Text>
            <View style={{ flexDirection: 'row', gap: rs(8), marginBottom: vs(12) }}>
              {[14, 16, 18, 20].map((h) => (
                <TouchableOpacity
                  key={h}
                  accessibilityRole="button"
                  accessibilityState={{ selected: backfillHours === h }}
                  style={{
                    flex: 1,
                    paddingVertical: vs(9),
                    borderRadius: rs(10),
                    alignItems: 'center',
                    backgroundColor: backfillHours === h ? colors.primary : colors.backgroundSecondary,
                  }}
                  onPress={() => {
                    Haptics.selectionAsync();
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
              {(language === 'zh' || language === 'zh-Hant') ? '何时结束进食/断食？' : tx(language, "Ended when?")}
            </Text>
            <View style={{ flexDirection: 'row', gap: rs(8), marginBottom: vs(16) }}>
              {[
                { label: (language === 'zh' || language === 'zh-Hant') ? '刚刚' : tx(language, "Now"), ago: 0 },
                { label: (language === 'zh' || language === 'zh-Hant') ? '1小时前' : tx(language, "1h ago"), ago: 1 },
                { label: (language === 'zh' || language === 'zh-Hant') ? '2小时前' : tx(language, "2h ago"), ago: 2 },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.ago}
                  accessibilityRole="button"
                  accessibilityState={{ selected: backfillEndedHoursAgo === opt.ago }}
                  style={{
                    flex: 1,
                    paddingVertical: vs(9),
                    borderRadius: rs(10),
                    alignItems: 'center',
                    backgroundColor: backfillEndedHoursAgo === opt.ago ? colors.primary : colors.backgroundSecondary,
                  }}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setBackfillEndedHoursAgo(opt.ago);
                  }}
                >
                  <Text style={{ fontSize: fs(12), fontWeight: '700', color: backfillEndedHoursAgo === opt.ago ? '#FFF' : colors.text }}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: rs(10) }}>
              <TouchableOpacity
                accessibilityRole="button"
                style={{ flex: 1, paddingVertical: vs(11), borderRadius: rs(12), backgroundColor: colors.divider, alignItems: 'center' }}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShowBackfillModal(false);
                }}
              >
                <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.text }}>
                  {(language === 'zh' || language === 'zh-Hant') ? '取消' : tx(language, "Cancel")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={{ flex: 1, paddingVertical: vs(11), borderRadius: rs(12), backgroundColor: colors.primary, alignItems: 'center' }}
                onPress={async () => {
                  const endTs = Date.now() - backfillEndedHoursAgo * 3600000;
                  const startTs = endTs - backfillHours * 3600000;
                  await logManualFastingSession(startTs, endTs);
                  setShowBackfillModal(false);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  Alert.alert(
                    (language === 'zh' || language === 'zh-Hant') ? '已补录' : tx(language, "Logged"),
                    (language === 'zh' || language === 'zh-Hant')
                      ? `已记录 1 次 ${backfillHours} 小时轻断食。`
                      : txf(language, "Logged a {0}h fasting session.", backfillHours)
                  );
                }}
              >
                <Text style={{ fontSize: fs(14), fontWeight: '700', color: '#FFF' }}>
                  {(language === 'zh' || language === 'zh-Hant') ? '确认补录' : tx(language, "Save")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showEditActiveModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowEditActiveModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(17,23,21,0.58)', justifyContent: 'center', alignItems: 'center', padding: rs(20) }}>
          <View style={{ width: '100%', maxWidth: rs(350), borderRadius: rs(20), padding: rs(18), backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }}>
            <Text style={{ fontSize: fs(17), fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: vs(10) }}>
              {(language === 'zh' || language === 'zh-Hant') ? '✏️ 调整当前断食起止' : tx(language, "✏️ Edit Active Fast")}
            </Text>
            <Text style={{ fontSize: fs(12.5), color: colors.textSecondary, textAlign: 'center', marginBottom: vs(10) }}>
              {`${(language === 'zh' || language === 'zh-Hant') ? '开始' : tx(language, "Start")}: ${formatFastTimestamp(draftStartTime, language === 'zh' || language === 'zh-Hant')}  →  ${(language === 'zh' || language === 'zh-Hant') ? '预计结束' : tx(language, "Target End")}: ${formatFastTimestamp(draftStartTime + draftDurationHours * 3600000, language === 'zh' || language === 'zh-Hant')}`}
            </Text>
            <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
              {(language === 'zh' || language === 'zh-Hant') ? '微调开始时间（早开 / 晚开均可）' : tx(language, "Shift Start Time")}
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
                    Haptics.selectionAsync();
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
              {(language === 'zh' || language === 'zh-Hant') ? '目标断食时长' : tx(language, "Target Duration")}
            </Text>
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), marginBottom: vs(16) }}>
              {[14, 16, 18, 20, 24].map((h) => {
                const active = draftDurationHours === h;
                return (
                  <TouchableOpacity
                    key={h}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${h}h`}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setDraftDurationHours(h);
                    }}
                    style={{
                      paddingHorizontal: rs(11),
                      paddingVertical: vs(7),
                      borderRadius: rs(10),
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primary + '16' : colors.backgroundSecondary,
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
                style={{ flex: 1, paddingVertical: vs(11), borderRadius: rs(12), backgroundColor: colors.backgroundSecondary, alignItems: 'center' }}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShowEditActiveModal(false);
                }}
              >
                <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.text }}>
                  {(language === 'zh' || language === 'zh-Hant') ? '取消' : tx(language, "Cancel")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={{ flex: 1, paddingVertical: vs(11), borderRadius: rs(12), backgroundColor: colors.primary, alignItems: 'center' }}
                onPress={async () => {
                  await adjustActiveFastingStartTime(draftStartTime, draftDurationHours);
                  setShowEditActiveModal(false);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }}
              >
                <Text style={{ fontSize: fs(14), fontWeight: '700', color: '#FFF' }}>
                  {(language === 'zh' || language === 'zh-Hant') ? '保存调整' : tx(language, "Save")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      </View>

      <FastingDisclaimerModal
        visible={showDisclaimerModal}
        onClose={() => {
          setShowDisclaimerModal(false);
          setPendingQuickStart(false);
        }}
        onAgree={async () => {
          await saveFastingDisclaimerAgreed(true);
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
        }}
        colors={colors}
        language={language}
      />

      <FastingSetupModal
        visible={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        onStart={async (hours) => {
          await saveLastFastingDuration(hours);
          setLastFastingDuration(hours);
          await startFastingSession(hours);
          setShowSetupModal(false);
        }}
        colors={colors}
        language={language}
        initialHours={lastFastingDuration}
        isProUnlocked={isProUnlocked}
        isBillingEnabled={isBillingEnabled}
        onRequirePro={(hint) => {
          setShowSetupModal(false);
          scheduleModalSwap(modalSwapTimerRef, () => openProStore(hint, 'pro'));
        }}
      />

      <RefeedRitualModal
        visible={showRefeedModal}
        fastingHours={refeedHours}
        onClose={() => setShowRefeedModal(false)}
      />
    </>
  );
};

// 免责声明弹窗
interface FastingDisclaimerModalProps {
  visible: boolean;
  onClose: () => void;
  onAgree: () => void;
  colors: any;
  language: Language;
}

const FastingDisclaimerModal: React.FC<FastingDisclaimerModalProps> = ({
  visible,
  onClose,
  onAgree,
  colors,
  language,
}) => {
  const insets = useSafeAreaInsets();
  const [allChecked, setAllChecked] = useState(false);
  const [checkboxes, setCheckboxes] = useState({
    healthRisk: false,
    stopImmediately: false,
    notMedicalAdvice: false,
    consultDoctor: false,
  });

  const toggleCheckbox = (key: keyof typeof checkboxes) => {
    Haptics.selectionAsync();
    const newCheckboxes = { ...checkboxes, [key]: !checkboxes[key] };
    setCheckboxes(newCheckboxes);
    setAllChecked(Object.values(newCheckboxes).every((v) => v));
  };

  const handleAgreeAll = () => {
    Haptics.selectionAsync();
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
    if (language === 'zh' || language === 'zh-Hant') {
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

  const terms = getTerms();

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.disclaimerContent, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
          <Text style={[styles.disclaimerTitle, { color: colors.text }]}>{terms.title}</Text>
          <Text style={[styles.disclaimerSubtitle, { color: colors.textSecondary }]}>
            {terms.subtitle}
          </Text>

          <ScrollView style={styles.disclaimerScroll} showsVerticalScrollIndicator={false}>
            {/* Section 1 */}
            <View style={[styles.disclaimerSection, { backgroundColor: colors.warning + '10' }]}>
              <Text style={[styles.disclaimerSectionTitle, { color: colors.warning }]}>
                {terms.section1.title}
              </Text>
              <Text style={[styles.disclaimerSectionText, { color: colors.textSecondary }]}>
                {terms.section1.content}
              </Text>
            </View>

            {/* Section 2 */}
            <View style={[styles.disclaimerSection, { backgroundColor: colors.error + '10' }]}>
              <Text style={[styles.disclaimerSectionTitle, { color: colors.error }]}>
                {terms.section2.title}
              </Text>
              <Text style={[styles.disclaimerSectionText, { color: colors.textSecondary }]}>
                {terms.section2.content}
              </Text>
            </View>

            {/* Section 3 */}
            <View style={[styles.disclaimerSection, { backgroundColor: colors.info + '10' }]}>
              <Text style={[styles.disclaimerSectionTitle, { color: colors.info }]}>
                {terms.section3.title}
              </Text>
              <Text style={[styles.disclaimerSectionText, { color: colors.textSecondary }]}>
                {terms.section3.content}
              </Text>
            </View>

            {/* Section 4 */}
            <View style={[styles.disclaimerSection, { backgroundColor: colors.success + '10' }]}>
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
                style={[styles.agreeAllButton, { backgroundColor: colors.primary + '15', borderColor: colors.primary }]}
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
                Haptics.selectionAsync();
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
};

// 单个复选框组件
const DisclaimerCheckbox: React.FC<{
  checked: boolean;
  onPress: () => void;
  text: string;
  colors: any;
}> = ({ checked, onPress, text, colors }) => (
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
);

interface FastingSetupModalProps {
  visible: boolean;
  onClose: () => void;
  onStart: (hours: number) => void;
  colors: any;
  language: Language;
  initialHours?: number;
  isProUnlocked: boolean;
  isBillingEnabled: boolean;
  onRequirePro: (hint: string) => void;
}

const FastingSetupModal: React.FC<FastingSetupModalProps> = ({
  visible,
  onClose,
  onStart,
  colors,
  language,
  initialHours = 16,
  isProUnlocked,
  isBillingEnabled,
  onRequirePro,
}) => {
  const insets = useSafeAreaInsets();
  const isZh = language === 'zh' || language === 'zh-Hant';
  const isHant = language === 'zh-Hant';
  const isEs = language === 'es';
  const [selectedHours, setSelectedHours] = useState(initialHours);
  const [warningAcknowledged, setWarningAcknowledged] = useState(false);

  // 当弹窗打开时，更新选择的时长为初始值
  useEffect(() => {
    if (visible) {
      setSelectedHours(initialHours >= 14 ? initialHours : 16);
    }
  }, [visible, initialHours]);

  const getModalTitle = () => {
    if (isZh) return isHant ? '選擇時長' : '选择时长';
    return tx(language, 'Select Duration');
  };

  const getHealthWarningTitle = () => {
    if (isZh) return isHant ? '溫馨提示' : '温馨提示';
    return tx(language, 'Reminder');
  };

  const getHealthWarningText = () => {
    if (isZh) return '请听从身体的声音。如果感到不适，请立即停止禁食。';
    return tx(language, 'Listen to your body. If you feel unwell, stop fasting immediately.');
  };

  const getAcknowledgeText = () => {
    if (isZh) return '我已了解';
    return tx(language, 'I understand');
  };

  const getStartText = () => {
    if (isZh) return isHant ? '開始' : '开始';
    return tx(language, 'Start');
  };

  const t = {
    cancel: isZh ? '取消' : tx(language, 'Cancel'),
  };

  const handleStart = () => {
    if (!warningAcknowledged) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onStart(selectedHours);
    setWarningAcknowledged(false);

    const getSuccessTitle = () => {
      if (isZh) return isHant ? '禁食開始！' : '禁食开始！';
      return tx(language, 'Fasting Started!');
    };
    const getSuccessMessage = () => {
      if (isZh) return `${selectedHours}小时倒计时开始，加油！`;
      return txf(language, '{0}h countdown started. You got this!', selectedHours);
    };
    setTimeout(() => {
      Alert.alert(getSuccessTitle(), getSuccessMessage());
    }, 100);
  };

  const handleClose = () => {
    setWarningAcknowledged(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
          <Text style={[styles.modalTitle, { color: colors.text }]}>{getModalTitle()}</Text>

          <View accessibilityRole="tablist" style={styles.hoursGrid}>
            {EXTENDED_FASTING_PROTOCOLS.map((proto) => {
              const locked = proto.requiresPro && isBillingEnabled && !isProUnlocked;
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
                    locked && { opacity: 0.78 },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    if (locked) {
                      onRequirePro(
                        isZh
                          ? `${proto.labelZh} 高阶协议属于全享 Pro 权益（14h / 16h / 18h 永久免费）`
                          : isEs
                          ? `El protocolo ${proto.labelEs} requiere NoonFast Pro (14h/16h/18h son gratis).`
                          : txf(language, "{0} is unlocked with NoonFast Pro (14h, 16h & 18h stay free forever).", proto.labelEn)
                      );
                      return;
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
              <Text style={{ fontSize: fs(12), color: colors.textSecondary, textAlign: 'center', marginBottom: vs(10) }}>
                {isZh ? `${activeProto.labelZh} · ${activeProto.descZh}` : isEs ? `${activeProto.labelEs} · ${activeProto.descEs}` : `${tx(language, activeProto.labelEn)} · ${tx(language, activeProto.descEn)}`}
              </Text>
            );
          })()}

          <View style={[styles.warningBox, { backgroundColor: colors.warning + '15' }]}>
            <Text style={[styles.warningTitle, { color: colors.warning }]}>⚠️ {getHealthWarningTitle()}</Text>
            <Text style={[styles.warningText, { color: colors.textSecondary }]}>
              {getHealthWarningText()}
            </Text>
          </View>

          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked: warningAcknowledged }}
            accessibilityLabel={getAcknowledgeText()}
            style={styles.checkboxRow}
            onPress={() => {
              Haptics.selectionAsync();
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
                Haptics.selectionAsync();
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
        </View>
      </View>
    </Modal>
  );
};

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
