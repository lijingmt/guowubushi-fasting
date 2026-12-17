import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import { addLocalDays, getLocalDateString, isChineseLanguage } from '../utils/date';
import {
  VITALITY_MEDITATION_STAGES,
  VITALITY_SEATED_DURATIONS_MIN,
  formatMeditationDurationLabel,
  toZhHantMeditationModeText,
} from '../utils/meditationModes';
import {
  getVitalityPhaseAt,
  isVitalityResetAllowed,
  toZhHantVitalityText,
  VITALITY_INTENTIONS,
  VITALITY_STAGES,
  type VitalityIntentionId,
  type VitalityProfile,
} from '../utils/vitalityReset';

import {
  ScriptureQuickPicker,
  loadPersistedScripturePrefs,
  savePersistedScripturePrefs,
} from './ScriptureQuickPicker';
import {
  DEFAULT_MOKUGYO_TEMPO,
  DEFAULT_SCRIPTURE_ID,
  type MokugyoTempoId,
  type ScriptureId,
} from '../utils/meditationScriptures';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useReduceMotion } from '../hooks/useReduceMotion';

interface VitalityTransmutationModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenStillMind?: () => void;
  onStartMeditation?: (
    durationMin: number,
    scriptureOverride?: { scriptureId: ScriptureId; mokugyoTempo: MokugyoTempoId }
  ) => void;
  onStartEarOrgan?: () => void;
  initialStep?: 'session' | 'seal';
  completedDurationSec?: number;
}

export const VitalityTransmutationModal: React.FC<VitalityTransmutationModalProps> = React.memo(({
  visible,
  onClose,
  onOpenStillMind,
  onStartMeditation,
  onStartEarOrgan,
  initialStep = 'session',
  completedDurationSec,
}) => {
  const {
    colors,
    isDarkMode,
    language,
    settings,
    updateSettings,
    isProUnlocked,
    isBillingEnabled,
    openProStore,
    vitalityStats,
    recordVitalityReset,
  } = useApp();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const reduceMotion = useReduceMotion();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhVitality = (s: string) => (isHant ? toZhHantVitalityText(s) : s);
  const profile: VitalityProfile = settings.vitalityProfile || 'classic_male';
  const today = getLocalDateString();
  const isCyclePaused = Boolean(
    settings.cyclePauseActive &&
      (!settings.cyclePauseUntilDate || today <= settings.cyclePauseUntilDate)
  );

  const [seatedDurationMin, setSeatedDurationMin] = useState<number>(15);
  const [durationSec, setDurationSec] = useState<180 | 300>(180);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [step, setStep] = useState<'session' | 'seal' | 'done'>('session');
  const [selectedIntention, setSelectedIntention] = useState<VitalityIntentionId>('deep_work');
  const [scriptureId, setScriptureId] = useState<ScriptureId>(DEFAULT_SCRIPTURE_ID);
  const [mokugyoTempo, setMokugyoTempo] = useState<MokugyoTempoId>(DEFAULT_MOKUGYO_TEMPO);
  const [sealing, setSealing] = useState(false);
  const lastPhaseRef = useRef<string>('');
  const orbAnim = useRef(new Animated.Value(0)).current;
  const orbAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const sealingRef = useRef(false);
  const completedRef = useRef(false);
  const isMountedRef = useRef(true);
  const runStartWallMsRef = useRef<number | null>(null);
  const runStartElapsedRef = useRef<number>(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      runStartWallMsRef.current = null;
      orbAnimRef.current?.stop();
      orbAnimRef.current = null;
    };
  }, []);

  const snapshot = useMemo(
    () => getVitalityPhaseAt(elapsedSec, durationSec, profile),
    [elapsedSec, durationSec, profile]
  );
  const maleResetAllowed = isVitalityResetAllowed(profile);
  const activeStages = VITALITY_STAGES;

  const handleSelectScripture = useCallback((nextId: ScriptureId) => {
    setScriptureId(nextId);
    void savePersistedScripturePrefs({ scriptureId: nextId }).catch(() => {});
  }, []);

  const handleSelectTempo = useCallback((nextTempo: MokugyoTempoId) => {
    setMokugyoTempo(nextTempo);
    void savePersistedScripturePrefs({ mokugyoTempo: nextTempo }).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    if (!visible) {
      runStartWallMsRef.current = null;
      runStartElapsedRef.current = 0;
      setIsRunning(false);
      setElapsedSec(0);
      setStep('session');
      setSealing(false);
      sealingRef.current = false;
      completedRef.current = false;
      lastPhaseRef.current = '';
      orbAnimRef.current?.stop();
      orbAnimRef.current = null;
      orbAnim.setValue(0);
    } else {
      runStartWallMsRef.current = null;
      runStartElapsedRef.current = 0;
      setIsRunning(false);
      setElapsedSec(0);
      setStep(initialStep === 'seal' ? 'seal' : 'session');
      setSealing(false);
      sealingRef.current = false;
      completedRef.current = false;
      void loadPersistedScripturePrefs()
        .then((prefs) => {
          if (!active || !isMountedRef.current) return;
          setScriptureId(prefs.scriptureId);
          setMokugyoTempo(prefs.mokugyoTempo);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [visible, initialStep, orbAnim]);

  useEffect(() => {
    if (!visible || !isRunning || step !== 'session') {
      runStartWallMsRef.current = null;
      return;
    }
    if (runStartWallMsRef.current === null) {
      runStartWallMsRef.current = Date.now();
    }
    const tick = () => {
      if (!isMountedRef.current || runStartWallMsRef.current === null) return;
      const deltaSec = Math.floor(Math.max(0, Date.now() - runStartWallMsRef.current) / 1000);
      setElapsedSec(Math.min(durationSec, runStartElapsedRef.current + deltaSec));
    };
    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [visible, isRunning, step, durationSec]);

  useEffect(() => {
    if (!visible || !isRunning || step !== 'session') return;
    if (elapsedSec >= durationSec && !completedRef.current) {
      completedRef.current = true;
      runStartWallMsRef.current = null;
      setIsRunning(false);
      setStep('seal');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }, [visible, isRunning, step, elapsedSec, durationSec]);

  useEffect(() => {
    if (!isRunning || step !== 'session') {
      lastPhaseRef.current = '';
      orbAnimRef.current?.stop();
      orbAnimRef.current = null;
      return;
    }
    if (reduceMotion) {
      orbAnimRef.current?.stop();
      orbAnimRef.current = null;
      orbAnim.setValue(0.5);
    }
    const phase = snapshot.breathPhase;
    if (lastPhaseRef.current !== phase) {
      lastPhaseRef.current = phase;
      Haptics.impactAsync(
        phase === 'inhale'
          ? Haptics.ImpactFeedbackStyle.Light
          : phase === 'hold'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Soft
      ).catch(() => {});
      if (!reduceMotion) {
        orbAnimRef.current?.stop();
        const anim = Animated.timing(orbAnim, {
          toValue: phase === 'exhale' ? 0 : 1,
          duration: phase === 'inhale' ? 3800 : phase === 'hold' ? 3800 : 7600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        });
        orbAnimRef.current = anim;
        anim.start();
      }
    }
    return () => {
      orbAnimRef.current?.stop();
      orbAnimRef.current = null;
    };
  }, [isRunning, step, snapshot.breathPhase, orbAnim, reduceMotion]);

  const orbScale = orbAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.84, 1.14],
  });

  const formatMMSS = (sec: number) => {
    const safe = Number.isFinite(sec) && sec >= 0 ? Math.floor(sec) : 0;
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const breathCueLabel =
    snapshot.breathPhase === 'inhale'
      ? isHant ? `吸氣升清 · ${snapshot.breathSecondsLeft}s` : isZh ? `吸气升清 · ${snapshot.breathSecondsLeft}s` : isEs ? `Inhala · ${snapshot.breathSecondsLeft}s` : txf(language, "Inhale Calmly · {0}s", snapshot.breathSecondsLeft)
      : snapshot.breathPhase === 'hold'
      ? isHant ? `停息凝神 · ${snapshot.breathSecondsLeft}s` : isZh ? `停息凝神 · ${snapshot.breathSecondsLeft}s` : isEs ? `Mantén · ${snapshot.breathSecondsLeft}s` : txf(language, "Hold & Center · {0}s", snapshot.breathSecondsLeft)
      : isHant ? `長呼降燥 · ${snapshot.breathSecondsLeft}s` : isZh ? `长呼降燥 · ${snapshot.breathSecondsLeft}s` : isEs ? `Exhala Lento · ${snapshot.breathSecondsLeft}s` : txf(language, "Slow Release · {0}s", snapshot.breathSecondsLeft);

  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearModalSwapTimer(modalSwapTimerRef), []);

  const handleSelectDuration = (secs: 180 | 300) => {
    Haptics.selectionAsync().catch(() => {});
    if (secs === 300 && isBillingEnabled && !isProUnlocked) {
      onClose();
      const proMsg = isHant
        ? '5 分鐘深度煉精化氣引導與長期轉化連續天數歸屬全享 Pro'
        : isZh
        ? '5 分钟深度炼精化气引导与长期转化连续天数归属全享 Pro'
        : isEs
        ? 'La sesión profunda de 5 min requiere NoonFast Pro.'
        : tx(language, "5-minute Deep Vitality Reset mode is included in NoonFast Pro.");
      scheduleModalSwap(modalSwapTimerRef, () => openProStore(proMsg, 'pro'));
      return;
    }
    completedRef.current = false;
    runStartWallMsRef.current = null;
    runStartElapsedRef.current = 0;
    setIsRunning(false);
    setElapsedSec(0);
    setDurationSec(secs);
  };

  const handleFinishEarly = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    runStartWallMsRef.current = null;
    setIsRunning(false);
    setStep('seal');
  };

  const handleSealIntention = async () => {
    if (sealingRef.current) return;
    sealingRef.current = true;
    setSealing(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const recordedDuration =
        typeof completedDurationSec === 'number' && Number.isFinite(completedDurationSec) && completedDurationSec >= 30
          ? completedDurationSec
          : elapsedSec >= 30
          ? elapsedSec
          : durationSec;
      await recordVitalityReset({
        durationSec: recordedDuration,
        intention: selectedIntention,
      });
      if (isMountedRef.current) {
        setStep('done');
      }
    } catch {
      // Allow modal UI to recover cleanly
    } finally {
      sealingRef.current = false;
      if (isMountedRef.current) {
        setSealing(false);
      }
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View accessibilityViewIsModal style={[styles.overlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              maxWidth: rl.modalMaxWidth,
              width: '100%',
              alignSelf: 'center',
              paddingBottom: Math.max(vs(16), insets.bottom + vs(8)),
            },
            rl.isDualColumn && {
              borderRadius: rs(22),
              marginBottom: Math.max(vs(20), insets.bottom + vs(12)),
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.eyebrow, { color: colors.primary }]}>
                {isHant
                  ? !maleResetAllowed
                    ? '🌸 女性週期護航 · 安全禁用煉精化氣'
                    : `🌅 晨起煉精化氣 · 連續 ${vitalityStats.currentStreak} 天`
                  : isZh
                  ? !maleResetAllowed
                    ? '🌸 女性周期护航 · 安全禁用炼精化气'
                    : `🌅 晨起炼精化气 · 连续 ${vitalityStats.currentStreak} 天`
                  : isEs
                  ? !maleResetAllowed
                    ? '🌸 MODO FEMENINO SEGURO'
                    : `🌅 RITUAL VITAL · RACHA ${vitalityStats.currentStreak}D`
                  : !maleResetAllowed
                  ? tx(language, "🌸 FEMALE CYCLE-SAFE · BREATH-HOLD DISABLED")
                  : txf(language, "🌅 MALE URGE SURFING · {0}D STREAK", vitalityStats.currentStreak)}
              </Text>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
                {isHant
                  ? !maleResetAllowed
                    ? '女性生理安全護航'
                    : '清晨元氣轉化靜坐'
                  : isZh
                  ? !maleResetAllowed
                    ? '女性生理安全护航'
                    : '清晨元气转化静坐'
                  : isEs
                  ? !maleResetAllowed
                    ? 'Protección Femenina Gratuita'
                    : 'Ritual Vital Matinal'
                  : !maleResetAllowed
                  ? tx(language, "Cycle-Safe Sanctuary")
                  : tx(language, "Morning Vitality Reset")}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
            >
              <Text style={[styles.closeText, { color: colors.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            <View accessibilityRole="tablist" style={styles.modeRow}>
              {([
                { id: 'classic_male' as const, zhHant: '☯️ 男性專屬 · 煉精化氣', zh: '☯️ 男性专属 · 炼精化气', en: '☯️ Male · Vitality', es: '☯️ Masculino' },
                { id: 'female_cycle' as const, zhHant: '🌸 女性護航 · 已禁用', zh: '🌸 女性护航 · 已禁用', en: '🌸 Female · Disabled', es: '🌸 Femenino' },
              ]).map((item) => {
                const active = profile === item.id;
                const itemLabel = isHant ? item.zhHant : isZh ? item.zh : isEs ? item.es : tx(language, item.en);
                return (
                  <TouchableOpacity
                    key={item.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={itemLabel}
                    style={[
                      styles.modeChip,
                      {
                        backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      runStartWallMsRef.current = null;
                      runStartElapsedRef.current = 0;
                      setIsRunning(false);
                      setElapsedSec(0);
                      void updateSettings({ vitalityProfile: item.id }).catch(() => {});
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                      style={[styles.modeChipText, { color: active ? colors.primary : colors.textSecondary }]}
                    >
                      {itemLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {(!maleResetAllowed || isCyclePaused) ? (
              <View style={styles.doneBox}>
                <View
                  style={[
                    styles.safetyCallout,
                    {
                      backgroundColor: isDarkMode ? '#3A1925' : '#FFF1F4',
                      borderColor: isDarkMode ? '#C95477' : '#D94B72',
                    },
                  ]}
                >
                  <View style={styles.safetyPill}>
                    <Text style={styles.safetyPillText}>
                      {isHant
                        ? '⛔ 安全提示 · 女性禁止練習「煉精化氣」'
                        : isZh
                        ? '⛔ 安全提示 · 女性禁止练习「炼精化气」'
                        : isEs
                        ? '⛔ AVISO DE SEGURIDAD · DESACTIVADO'
                        : tx(language, "⛔ SAFETY NOTICE · DISABLED FOR FEMALE USERS")}
                    </Text>
                  </View>
                  <Text style={[styles.safetyHeadline, { color: isDarkMode ? '#FFD1DF' : '#8E1F40' }]}>
                    {isCyclePaused
                      ? isHant ? '生理期溫養護航中（7日免費）' : isZh ? '生理期温养护航中（7日免费）' : isEs ? 'Descanso Menstrual Activo' : tx(language, "Period Rest Sanctuary Active")
                      : isHant ? '已全面鎖定女性「煉精化氣」入口' : isZh ? '已全面锁定女性「炼精化气」入口' : isEs ? 'Práctica bloqueada por seguridad' : tx(language, "Upward Jing-to-Qi Reset Blocked")}
                  </Text>
                  <Text style={[styles.safetyBody, { color: isDarkMode ? '#F4B8CA' : '#6E233A' }]}>
                    {isCyclePaused
                      ? isZh
                        ? `经期宜静卧保暖、严禁导气或强行屏息；连胜自动免费保留至 ${settings.cyclePauseUntilDate || today}，建议改用下方免费静心与温和打坐。`
                        : isEs
                        ? `Tu racha está protegida gratis hasta ${settings.cyclePauseUntilDate || today}. Usa las prácticas suaves abajo.`
                        : txf(language, "Intense breath-retention & strict fasts stay paused with free streak protection until {0}.", settings.cyclePauseUntilDate || today)
                      : isZh
                      ? '「炼精化气」针对男性晨间雄激素节律设计；女性练习导气与提息易引发盆底肌过度紧张、腹压升高及经期/HPO轴内分泌紊乱，本版本已为您强制禁止。请改用安全的「耳根圆通」打坐或免费「7日一念代万念」。'
                      : isEs
                      ? 'Para proteger el suelo pélvico, presión abdominal y equilibrio hormonal HPO, esta práctica masculina está estrictamente desactivada. Usa Mente Serena gratis o Meditación Auditiva.'
                      : tx(language, "Upward breath-retention targets male morning androgen rhythms. To protect pelvic-floor tone, abdominal pressure & HPO hormonal balance, this practice is strictly disabled for female users. Use Free Still-Mind or Ear-Organ Meditation below.")}
                  </Text>
                </View>

                {(() => {
                  const cyclePauseLabel = isCyclePaused
                    ? isHant ? '✓ 經期結束，解除休養暫停' : isZh ? '✓ 经期结束，解除休养暂停' : isEs ? '✓ Finalizar Pausa' : tx(language, "✓ End Period Rest Pause")
                    : isHant ? '🩸 今天生理期：開啟 7 天免費暫停（不扣連勝）' : isZh ? '🩸 今天生理期：开启 7 天免费暂停（不扣连胜）' : isEs ? '🩸 Activar Pausa Menstrual Gratis (7d)' : tx(language, "🩸 Period Started: Free 7d Streak Pause");
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={cyclePauseLabel}
                      accessibilityState={{ selected: isCyclePaused }}
                      style={[
                        styles.primaryBtn,
                        {
                          backgroundColor: isCyclePaused ? colors.backgroundSecondary : '#B03A62',
                          borderWidth: isCyclePaused ? 1 : 0,
                          borderColor: colors.border,
                          width: '100%',
                          marginBottom: vs(8),
                        },
                      ]}
                      onPress={() => {
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                        if (isCyclePaused) {
                          void updateSettings({ cyclePauseActive: false, cyclePauseUntilDate: undefined }).catch(() => {});
                        } else {
                          void updateSettings({
                            cyclePauseActive: true,
                            cyclePauseUntilDate: addLocalDays(today, 6),
                          }).catch(() => {});
                        }
                      }}
                    >
                      <Text style={[styles.primaryBtnText, isCyclePaused && { color: colors.text }]}>
                        {cyclePauseLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })()}
                {onOpenStillMind && (() => {
                  const openStillMindLabel = isHant
                    ? '🪷 打開 100% 免費「7日一念代萬念」靜心'
                    : isZh
                    ? '🪷 打开 100% 免费「7日一念代万念」静心'
                    : isEs
                    ? '🪷 Abrir Mente Serena Gratis'
                    : tx(language, "🪷 Open Free 7-Day Still-Mind");
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={openStillMindLabel}
                      style={[styles.primaryBtn, { backgroundColor: colors.success, width: '100%', marginBottom: vs(8) }]}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onOpenStillMind();
                      }}
                    >
                      <Text style={styles.primaryBtnText}>
                        {openStillMindLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })()}
                {onStartEarOrgan && (() => {
                  const startEarOrganLabel = isHant
                    ? '👂 進入進階「耳根圓通」打坐（安全適合所有用戶）'
                    : isZh
                    ? '👂 进入进阶「耳根圆通」打坐（安全适合所有用户）'
                    : isEs
                    ? '👂 Meditación Auditiva Avanzada'
                    : tx(language, "👂 Try Advanced Ear-Organ Meditation");
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={startEarOrganLabel}
                      style={[styles.secondaryBtn, { borderColor: colors.primary, width: '100%' }]}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onStartEarOrgan();
                      }}
                    >
                      <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>
                        {startEarOrganLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })()}
              </View>
            ) : step === 'session' ? (
              onStartMeditation ? (
                <>
                  <View
                    style={[
                      styles.inlineSafetyStrip,
                      {
                        backgroundColor: isDarkMode ? '#341723' : '#FFF5F7',
                        borderColor: isDarkMode ? '#8E3A55' : '#E8A5BC',
                      },
                    ]}
                  >
                    <Text style={[styles.inlineSafetyText, { color: isDarkMode ? '#FFC2D4' : '#9C254A' }]}>
                      {isZh
                        ? '⚠️ 仅限男性练习 · 女性生理安全已禁止（若为女性请切至上方「女性护航」）'
                        : isEs
                        ? '⚠️ Solo práctica masculina · Desactivado en modo femenino por seguridad.'
                        : tx(language, "⚠️ Male-only practice · Disabled for female physiological safety.")}
                    </Text>
                  </View>

                  <View style={[styles.reuseNoticeBadge, { backgroundColor: safeHexAlpha(colors.primary, '12'), borderColor: safeHexAlpha(colors.primary, '36') }]}>
                    <Text style={[styles.reuseNoticeText, { color: colors.primary }]}>
                      {isZh
                        ? '🪷 复用打坐界面：自带雨声/双轨氛围混音、始末钵声与全程 4 阶段打坐引导'
                        : isEs
                        ? '🪷 Reutiliza la interfaz de meditación: música ambiental, campana y guía en 4 etapas'
                        : tx(language, "🪷 Reuses Meditation UI: ambient music, dual mixer, temple bells & 4-stage guidance")}
                    </Text>
                  </View>

                  <Text style={[styles.durationHeading, { color: colors.textSecondary }]}>
                    {isHant ? '選擇煉精化氣打坐時長（最長支持 3 小時）' : isZh ? '选择炼精化气打坐时长（最长支持 3 小时）' : isEs ? 'Elige duración (hasta 3h)' : tx(language, "Choose Seated Duration (up to 3h)")}
                  </Text>
                  <View accessibilityRole="tablist" style={[styles.modeRow, { flexWrap: 'wrap', gap: rs(6) }]}>
                    {VITALITY_SEATED_DURATIONS_MIN.map((mins) => {
                      const active = seatedDurationMin === mins;
                      const durLabel = formatMeditationDurationLabel(mins, language);
                      return (
                        <TouchableOpacity
                          key={mins}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={durLabel}
                          style={[
                            styles.modeChip,
                            {
                              flex: 0,
                              minWidth: '23%',
                              backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                              borderColor: active ? colors.primary : colors.border,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setSeatedDurationMin(mins);
                          }}
                        >
                          <Text style={[styles.modeChipText, { color: active ? '#FFFFFF' : colors.text, fontVariant: ['tabular-nums'] }]}>
                            {durLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={[styles.guideCard, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                    {VITALITY_MEDITATION_STAGES.map((st, idx) => (
                      <View
                        key={st.id}
                        style={[
                          styles.guideRow,
                          idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: vs(8) },
                        ]}
                      >
                        <Text style={styles.guideIcon}>{st.icon}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.guideTitle, { color: colors.text }]}>
                            {isZh ? (isHant ? toZhHantMeditationModeText(st.titleZh) : st.titleZh) : isEs ? st.titleEs : tx(language, st.titleEn)}
                          </Text>
                          <Text style={[styles.guideDesc, { color: colors.textSecondary }]}>
                            {isZh ? (isHant ? toZhHantMeditationModeText(st.guidanceZh) : st.guidanceZh) : isEs ? st.guidanceEs : tx(language, st.guidanceEn)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <ScriptureQuickPicker
                    scriptureId={scriptureId}
                    mokugyoTempo={mokugyoTempo}
                    accentColor={colors.primary}
                    onSelectScripture={handleSelectScripture}
                    onSelectTempo={handleSelectTempo}
                  />

                  {(() => {
                    const durLabel = formatMeditationDurationLabel(seatedDurationMin, language);
                    const startVitalityLabel = isHant
                      ? `🧘 開始煉精化氣打坐（${durLabel} · 含音樂引導）`
                      : isZh
                      ? `🧘 开始炼精化气打坐（${durLabel} · 含音乐引导）`
                      : isEs
                      ? `🧘 Iniciar Meditación Vital (${durLabel})`
                      : txf(language, "🧘 Start Vitality Meditation ({0} · Music)", durLabel);
                    return (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={startVitalityLabel}
                        style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: vs(4) }]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
                          onStartMeditation(seatedDurationMin, { scriptureId, mokugyoTempo });
                        }}
                      >
                        <Text style={styles.primaryBtnText}>
                          {startVitalityLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })()}
                </>
              ) : (
                <>
                  <View
                    style={[
                      styles.inlineSafetyStrip,
                      {
                        backgroundColor: isDarkMode ? '#341723' : '#FFF5F7',
                        borderColor: isDarkMode ? '#8E3A55' : '#E8A5BC',
                      },
                    ]}
                  >
                    <Text style={[styles.inlineSafetyText, { color: isDarkMode ? '#FFC2D4' : '#9C254A' }]}>
                      {isZh
                        ? '⚠️ 仅限男性练习 · 女性生理安全已禁止'
                        : isEs
                        ? '⚠️ Solo práctica masculina · Desactivado en modo femenino.'
                        : tx(language, "⚠️ Male-only practice · Disabled for female safety.")}
                    </Text>
                  </View>
                  <View accessibilityRole="tablist" style={styles.modeRow}>
                    {([180, 300] as const).map((secs) => {
                      const locked = secs === 300 && isBillingEnabled && !isProUnlocked;
                      const active = durationSec === secs;
                      const modeText =
                        secs === 180
                          ? isHant ? '3 分鐘 · 快速平復' : isZh ? '3 分钟 · 快速平复' : isEs ? '3 min · Rápido' : tx(language, "3 min · Quick Reset")
                          : isHant
                          ? `5 分鐘 · 深度化氣${locked ? ' 🔒' : ''}`
                          : isZh
                          ? `5 分钟 · 深度化气${locked ? ' 🔒' : ''}`
                          : isEs
                          ? `5 min · Profundo${locked ? ' 🔒' : ''}`
                          : txf(language, "5 min · Deep Mode{0}", locked ? ' 🔒' : '');
                      return (
                        <TouchableOpacity
                          key={secs}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active, disabled: false }}
                          accessibilityLabel={modeText}
                          style={[
                            styles.modeChip,
                            {
                              backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
                              borderColor: active ? colors.primary : colors.border,
                            },
                          ]}
                          onPress={() => handleSelectDuration(secs)}
                        >
                          <Text
                            style={[
                              styles.modeChipText,
                              { color: active ? colors.primary : colors.textSecondary },
                            ]}
                          >
                            {modeText}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.stageRow}>
                    {activeStages.map((st, idx) => {
                      const current = idx === snapshot.stageIndex;
                      const done = idx < snapshot.stageIndex;
                      return (
                        <View
                          key={st.id}
                          style={[
                            styles.stagePill,
                            {
                              backgroundColor: current
                                ? safeHexAlpha(colors.primary, '16')
                                : done
                                ? safeHexAlpha(colors.success, '14', '#2E7D32')
                                : colors.backgroundSecondary,
                              borderColor: current ? colors.primary : 'transparent',
                            },
                          ]}
                        >
                          <Text style={styles.stageIcon}>{st.icon}</Text>
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.72}
                            style={[
                              styles.stagePillText,
                              { color: current ? colors.primary : colors.textSecondary },
                            ]}
                          >
                            {isZh ? zhVitality(st.titleZh.split(' · ')[0]) : isEs ? st.titleEs : tx(language, st.titleEn)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={[styles.orbCard, { backgroundColor: colors.backgroundSecondary }]}>
                    <Animated.View
                      style={[
                        styles.breathOrb,
                        {
                          backgroundColor: safeHexAlpha(colors.primary, '22'),
                          borderColor: colors.primary,
                          transform: [{ scale: orbScale }],
                        },
                      ]}
                    >
                      <Text style={[styles.timerText, { color: colors.text }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                        {formatMMSS(snapshot.remainingSec)}
                      </Text>
                      <Text style={[styles.cueText, { color: colors.primary }]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.15}>{breathCueLabel}</Text>
                    </Animated.View>
                    <Text style={[styles.stageDesc, { color: colors.textSecondary }]}>
                      {isZh
                        ? zhVitality(snapshot.stage.subtitleZh)
                        : isEs
                        ? snapshot.stage.subtitleEs
                        : tx(language, snapshot.stage.subtitleEn)}
                    </Text>
                  </View>

                  {(() => {
                    const breathActionLabel = isRunning
                      ? isHant ? '⏸ 暫停靜觀' : isZh ? '⏸ 暂停静观' : isEs ? '⏸ Pausar' : tx(language, "⏸ Pause")
                      : elapsedSec > 0
                      ? isHant ? '▶ 繼續化氣' : isZh ? '▶ 继续化气' : isEs ? '▶ Continuar' : tx(language, "▶ Resume")
                      : isHant ? '▶ 開始 4-4-8 化氣呼吸' : isZh ? '▶ 开始 4-4-8 化气呼吸' : isEs ? '▶ Iniciar 4-4-8' : tx(language, "▶ Start 4-4-8 Breathwork");
                    const finishEarlyLabel = isHant
                      ? '完成並立志 →'
                      : isZh
                      ? '完成并立志 →'
                      : isEs
                      ? 'Fijar Meta →'
                      : tx(language, "Anchor Focus →");
                    return (
                      <View style={styles.actionsRow}>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={breathActionLabel}
                          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                            if (isRunning) {
                              runStartWallMsRef.current = null;
                              setIsRunning(false);
                            } else {
                              runStartElapsedRef.current = elapsedSec;
                              runStartWallMsRef.current = Date.now();
                              setIsRunning(true);
                            }
                          }}
                        >
                          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={styles.primaryBtnText}>
                            {breathActionLabel}
                          </Text>
                        </TouchableOpacity>
                        {elapsedSec >= 30 && (
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={finishEarlyLabel}
                            style={[styles.secondaryBtn, { borderColor: colors.border }]}
                            onPress={handleFinishEarly}
                          >
                            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                              {finishEarlyLabel}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })()}
                </>
              )
            ) : step === 'seal' ? (
              <View style={{ paddingTop: vs(8) }}>
                <Text style={[styles.sealPrompt, { color: colors.text }]}>
                  {isHant
                    ? '躁氣已歸清淨。選擇你今天要將這股清明元氣投入的正事：'
                    : isZh
                    ? '躁气已归清净。选择你今天要将这股清明元气投入的正事：'
                    : isEs
                    ? 'Energía centrada. Elige en qué enfoque dirigirás tu claridad hoy:'
                    : tx(language, "Energy calmed & centered. Channel today’s focus into:")}
                </Text>
                <View style={styles.intentionGrid}>
                  {VITALITY_INTENTIONS.map((item) => {
                    const active = selectedIntention === item.id;
                    const itemTitle = isZh ? zhVitality(item.titleZh) : isEs ? item.titleEs : tx(language, item.titleEn);
                    return (
                      <TouchableOpacity
                        key={item.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        accessibilityLabel={itemTitle}
                        style={[
                          styles.intentionCard,
                          {
                            backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setSelectedIntention(item.id);
                        }}
                      >
                        <Text style={{ fontSize: fs(22), marginBottom: vs(4) }}>{item.icon}</Text>
                        <Text
                          style={[
                            styles.intentionLabel,
                            { color: active ? colors.primary : colors.text },
                          ]}
                        >
                          {itemTitle}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {(() => {
                  const sealLabel = isHant
                    ? '✓ 歸元定志 · 記錄今日轉化'
                    : isZh
                    ? '✓ 归元定志 · 记录今日转化'
                    : isEs
                    ? '✓ Guardar Ritual'
                    : tx(language, "✓ Seal Focus & Log Session");
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={sealLabel}
                      accessibilityState={{ busy: sealing, disabled: sealing }}
                      disabled={sealing}
                      style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: vs(12), opacity: sealing ? 0.78 : 1 }]}
                      onPress={() => {
                        void handleSealIntention();
                      }}
                    >
                      <Text style={styles.primaryBtnText}>
                        {sealLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })()}
              </View>
            ) : (
              <View style={styles.doneBox}>
                <Text style={{ fontSize: fs(42), marginBottom: vs(8) }}>🪷</Text>
                <Text style={[styles.doneTitle, { color: colors.text }]}>
                  {isHant ? '神清氣爽，今日可成' : isZh ? '神清气爽，今日可成' : isEs ? 'Mente Clara y Fuerte' : tx(language, "Clear Mind, Steady Drive")}
                </Text>
                <Text style={[styles.doneBody, { color: colors.textSecondary }]}>
                  {isHant
                    ? `已完成 ${vitalityStats.totalCount} 次元氣轉化（連續 ${vitalityStats.currentStreak} 天）。現在直接投入你選定的正事吧！`
                    : isZh
                    ? `已完成 ${vitalityStats.totalCount} 次元气转化（连续 ${vitalityStats.currentStreak} 天）。现在直接投入你选定的正事吧！`
                    : isEs
                    ? `Llevas ${vitalityStats.totalCount} sesiones completadas (${vitalityStats.currentStreak} días). ¡Hora de actuar!`
                    : txf(language, "{0} resets logged ({1}-day streak). Carry this clarity into your work.", vitalityStats.totalCount, vitalityStats.currentStreak)}
                </Text>
                {(() => {
                  const startDayLabel = isHant
                    ? '開啟今日專注'
                    : isZh
                    ? '开启今日专注'
                    : isEs
                    ? 'Comenzar Día'
                    : tx(language, "Start My Day");
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={startDayLabel}
                      style={[styles.primaryBtn, { backgroundColor: colors.primary, width: '100%' }]}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onClose();
                      }}
                    >
                      <Text style={styles.primaryBtnText}>
                        {startDayLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })()}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    borderWidth: 1,
    padding: rs(20),
    paddingBottom: vs(28),
    maxHeight: '90%',
  },
  safetyCallout: {
    backgroundColor: '#FFF1F4',
    borderColor: '#D94B72',
    borderWidth: 1.5,
    borderRadius: rs(14),
    padding: rs(14),
    width: '100%',
    marginBottom: vs(12),
    alignItems: 'center',
  },
  safetyPill: {
    backgroundColor: '#D94B72',
    borderRadius: rs(8),
    paddingHorizontal: rs(10),
    paddingVertical: vs(4),
    marginBottom: vs(8),
  },
  safetyPillText: {
    color: '#FFFFFF',
    fontSize: fs(11),
    fontWeight: '800',
  },
  safetyHeadline: {
    fontSize: fs(17),
    fontWeight: '800',
    color: '#8E1F40',
    textAlign: 'center',
    marginBottom: vs(6),
  },
  safetyBody: {
    fontSize: fs(12.5),
    lineHeight: fs(18),
    color: '#6E233A',
    textAlign: 'center',
  },
  inlineSafetyStrip: {
    backgroundColor: '#FFF5F7',
    borderColor: '#E8A5BC',
    borderWidth: 1,
    borderRadius: rs(10),
    padding: rs(8),
    marginBottom: vs(10),
  },
  inlineSafetyText: {
    fontSize: fs(11),
    fontWeight: '700',
    color: '#9C254A',
    textAlign: 'center',
  },
  reuseNoticeBadge: {
    borderWidth: 1,
    borderRadius: rs(10),
    padding: rs(9),
    marginBottom: vs(10),
  },
  reuseNoticeText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    lineHeight: fs(16),
    textAlign: 'center',
  },
  durationHeading: {
    fontSize: fs(12),
    fontWeight: '700',
    marginBottom: vs(6),
  },
  guideCard: {
    borderWidth: 1,
    borderRadius: rs(14),
    padding: rs(12),
    gap: vs(8),
    marginBottom: vs(10),
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rs(10),
  },
  guideIcon: {
    fontSize: fs(18),
    marginTop: vs(1),
  },
  guideTitle: {
    fontSize: fs(12.5),
    fontWeight: '800',
    marginBottom: vs(2),
  },
  guideDesc: {
    fontSize: fs(11.5),
    lineHeight: fs(16),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: vs(12),
  },
  eyebrow: {
    fontSize: fs(11),
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: vs(2),
  },
  title: {
    fontSize: fs(19),
    fontWeight: '800',
  },
  closeBtn: {
    flexShrink: 0,
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  modeRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(10),
  },
  modeChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(8),
    paddingHorizontal: rs(8),
    alignItems: 'center',
  },
  modeChipText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  stageRow: {
    flexDirection: 'row',
    gap: rs(6),
    marginBottom: vs(12),
  },
  stagePill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(6),
    paddingHorizontal: rs(4),
    alignItems: 'center',
  },
  stageIcon: {
    fontSize: fs(14),
    marginBottom: vs(2),
  },
  stagePillText: {
    fontSize: fs(10),
    fontWeight: '700',
    textAlign: 'center',
  },
  orbCard: {
    borderRadius: rs(18),
    paddingVertical: vs(20),
    paddingHorizontal: rs(16),
    alignItems: 'center',
    marginBottom: vs(14),
  },
  breathOrb: {
    width: rs(154),
    height: rs(154),
    borderRadius: rs(77),
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(14),
  },
  timerText: {
    fontSize: fs(32),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  cueText: {
    fontSize: fs(12),
    fontWeight: '700',
    marginTop: vs(4),
    textAlign: 'center',
  },
  stageDesc: {
    fontSize: fs(13),
    lineHeight: fs(19),
    textAlign: 'center',
  },
  actionsRow: {
    gap: vs(8),
  },
  primaryBtn: {
    borderRadius: rs(14),
    paddingVertical: vs(14),
    paddingHorizontal: rs(12),
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: fs(15),
    fontWeight: '800',
  },
  secondaryBtn: {
    borderRadius: rs(12),
    borderWidth: 1,
    paddingVertical: vs(10),
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  sealPrompt: {
    fontSize: fs(14),
    lineHeight: fs(21),
    fontWeight: '600',
    marginBottom: vs(12),
  },
  intentionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(10),
  },
  intentionCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: rs(14),
    padding: rs(14),
    alignItems: 'center',
  },
  intentionLabel: {
    fontSize: fs(13),
    fontWeight: '700',
    textAlign: 'center',
  },
  doneBox: {
    paddingVertical: vs(16),
    alignItems: 'center',
  },
  doneTitle: {
    fontSize: fs(20),
    fontWeight: '800',
    marginBottom: vs(8),
  },
  doneBody: {
    fontSize: fs(14),
    lineHeight: fs(21),
    textAlign: 'center',
    marginBottom: vs(16),
  },
});
