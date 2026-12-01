import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { fs, rs, vs } from '../theme/responsive';
import { addLocalDays, getLocalDateString, isChineseLanguage } from '../utils/date';
import {
  getVitalityPhaseAt,
  isVitalityResetAllowed,
  VITALITY_INTENTIONS,
  VITALITY_STAGES,
  type VitalityIntentionId,
  type VitalityProfile,
} from '../utils/vitalityReset';

interface VitalityTransmutationModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenStillMind?: () => void;
}

export const VitalityTransmutationModal: React.FC<VitalityTransmutationModalProps> = ({
  visible,
  onClose,
  onOpenStillMind,
}) => {
  const {
    colors,
    language,
    settings,
    updateSettings,
    isProUnlocked,
    isBillingEnabled,
    openProStore,
    vitalityStats,
    recordVitalityReset,
  } = useApp();
  const isZh = isChineseLanguage(language);
  const isEs = language === 'es';
  const profile: VitalityProfile = settings.vitalityProfile || 'classic_male';
  const today = getLocalDateString();
  const isCyclePaused = Boolean(
    settings.cyclePauseActive &&
      (!settings.cyclePauseUntilDate || today <= settings.cyclePauseUntilDate)
  );

  const [durationSec, setDurationSec] = useState<180 | 300>(180);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [step, setStep] = useState<'session' | 'seal' | 'done'>('session');
  const [selectedIntention, setSelectedIntention] = useState<VitalityIntentionId>('deep_work');
  const lastPhaseRef = useRef<string>('');
  const orbAnim = useRef(new Animated.Value(0)).current;

  const snapshot = useMemo(
    () => getVitalityPhaseAt(elapsedSec, durationSec, profile),
    [elapsedSec, durationSec, profile]
  );
  const maleResetAllowed = isVitalityResetAllowed(profile);
  const activeStages = VITALITY_STAGES;

  useEffect(() => {
    if (!visible) {
      setIsRunning(false);
      setElapsedSec(0);
      setStep('session');
      lastPhaseRef.current = '';
      orbAnim.setValue(0);
    }
  }, [visible, orbAnim]);

  useEffect(() => {
    if (!visible || !isRunning || step !== 'session') return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= durationSec) {
          setIsRunning(false);
          setStep('seal');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return durationSec;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [visible, isRunning, step, durationSec]);

  useEffect(() => {
    if (!isRunning || step !== 'session') return;
    const phase = snapshot.breathPhase;
    if (lastPhaseRef.current !== phase) {
      lastPhaseRef.current = phase;
      Haptics.impactAsync(
        phase === 'inhale'
          ? Haptics.ImpactFeedbackStyle.Light
          : phase === 'hold'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Soft
      );
      Animated.timing(orbAnim, {
        toValue: phase === 'exhale' ? 0 : 1,
        duration: phase === 'inhale' ? 3800 : phase === 'hold' ? 3800 : 7600,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }).start();
    }
  }, [isRunning, step, snapshot.breathPhase, orbAnim]);

  const orbScale = orbAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.84, 1.14],
  });

  const formatMMSS = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const breathCueLabel =
    snapshot.breathPhase === 'inhale'
      ? isZh ? `吸气升清 · ${snapshot.breathSecondsLeft}s` : isEs ? `Inhala · ${snapshot.breathSecondsLeft}s` : `Inhale Calmly · ${snapshot.breathSecondsLeft}s`
      : snapshot.breathPhase === 'hold'
      ? isZh ? `停息凝神 · ${snapshot.breathSecondsLeft}s` : isEs ? `Mantén · ${snapshot.breathSecondsLeft}s` : `Hold & Center · ${snapshot.breathSecondsLeft}s`
      : isZh ? `长呼降燥 · ${snapshot.breathSecondsLeft}s` : isEs ? `Exhala Lento · ${snapshot.breathSecondsLeft}s` : `Slow Release · ${snapshot.breathSecondsLeft}s`;

  const handleSelectDuration = (secs: 180 | 300) => {
    Haptics.selectionAsync();
    if (secs === 300 && isBillingEnabled && !isProUnlocked) {
      onClose();
      openProStore(
        isZh
          ? '5 分钟深度炼精化气引导与长期转化连续天数归属全享 Pro'
          : isEs
          ? 'La sesión profunda de 5 min requiere NoonFast Pro.'
          : '5-minute Deep Vitality Reset mode is included in NoonFast Pro.',
        'pro'
      );
      return;
    }
    setIsRunning(false);
    setElapsedSec(0);
    setDurationSec(secs);
  };

  const handleFinishEarly = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsRunning(false);
    setStep('seal');
  };

  const handleSealIntention = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await recordVitalityReset({
      durationSec: elapsedSec >= 30 ? elapsedSec : durationSec,
      intention: selectedIntention,
    });
    setStep('done');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.eyebrow, { color: colors.primary }]}>
                {isZh
                  ? !maleResetAllowed
                    ? '🌸 女性周期护航 · 安全禁用炼精化气'
                    : `🌅 晨起炼精化气 · 连续 ${vitalityStats.currentStreak} 天`
                  : isEs
                  ? !maleResetAllowed
                    ? '🌸 MODO FEMENINO SEGURO'
                    : `🌅 RITUAL VITAL · RACHA ${vitalityStats.currentStreak}D`
                  : !maleResetAllowed
                  ? '🌸 FEMALE CYCLE-SAFE · BREATH-HOLD DISABLED'
                  : `🌅 MALE URGE SURFING · ${vitalityStats.currentStreak}D STREAK`}
              </Text>
              <Text style={[styles.title, { color: colors.text }]}>
                {isZh
                  ? !maleResetAllowed
                    ? '女性生理安全护航'
                    : '清晨元气转化静坐'
                  : isEs
                  ? !maleResetAllowed
                    ? 'Protección Femenina Gratuita'
                    : 'Ritual Vital Matinal'
                  : !maleResetAllowed
                  ? 'Cycle-Safe Sanctuary'
                  : 'Morning Vitality Reset'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}
              onPress={onClose}
            >
              <Text style={[styles.closeText, { color: colors.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modeRow}>
            {([
              { id: 'classic_male' as const, zh: '☯️ 男性专属 · 炼精化气', en: '☯️ Male · Vitality', es: '☯️ Masculino' },
              { id: 'female_cycle' as const, zh: '🌸 女性护航 · 已禁用', en: '🌸 Female · Disabled', es: '🌸 Femenino' },
            ]).map((item) => {
              const active = profile === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.modeChip,
                    {
                      backgroundColor: active ? colors.primary + '16' : colors.backgroundSecondary,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setIsRunning(false);
                    setElapsedSec(0);
                    void updateSettings({ vitalityProfile: item.id });
                  }}
                >
                  <Text style={[styles.modeChipText, { color: active ? colors.primary : colors.textSecondary }]}>
                    {isZh ? item.zh : isEs ? item.es : item.en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {!maleResetAllowed || isCyclePaused ? (
            <View style={styles.doneBox}>
              <Text style={{ fontSize: fs(40), marginBottom: vs(8) }}>
                {isCyclePaused ? '🌺' : '🌸'}
              </Text>
              <Text style={[styles.doneTitle, { color: colors.text }]}>
                {isCyclePaused
                  ? isZh ? '生理期温养护航中（7日免费）' : isEs ? 'Descanso Menstrual Activo' : 'Period Rest Sanctuary'
                  : isZh ? '女性默认安全禁用「炼精化气」' : isEs ? 'Retención Desactivada por Seguridad' : 'Breath-Hold Reset Disabled for Safety'}
              </Text>
              <Text style={[styles.doneBody, { color: colors.textSecondary }]}>
                {isCyclePaused
                  ? isZh
                    ? `经期宜静卧保暖、勿行导气或长时断食；连胜自动免费保留至 ${settings.cyclePauseUntilDate || today}，您随时也可使用免费的「7日一念代万念」舒缓静心。`
                    : isEs
                    ? `Tu racha y descanso están protegidos gratis hasta ${settings.cyclePauseUntilDate || today}.`
                    : `Strict fasts & breath-retention are paused with free streak protection through ${settings.cyclePauseUntilDate || today}.`
                  : isZh
                  ? '「炼精化气」针对男性晨间雄激素节律设计；为保护女性盆底肌张力、腹压与 HPO 轴周期内分泌健康，女性模式默认停用此项。建议改用免费的「7日一念代万念」或「生理期 7 天免费护航」。'
                  : isEs
                  ? 'Por seguridad del suelo pélvico y equilibrio hormonal femenino, esta técnica masculina está desactivada. Usa la Pausa Menstrual gratis o el reto de Mente Serena.'
                  : 'Upward Jing-to-Qi breath-retention targets male morning androgen spikes. For pelvic-floor & HPO-axis safety, female mode keeps it disabled. Use Free Still-Mind or Period Rest below.'}
              </Text>
              <TouchableOpacity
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
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  if (isCyclePaused) {
                    void updateSettings({ cyclePauseActive: false, cyclePauseUntilDate: undefined });
                  } else {
                    void updateSettings({
                      cyclePauseActive: true,
                      cyclePauseUntilDate: addLocalDays(today, 6),
                    });
                  }
                }}
              >
                <Text style={[styles.primaryBtnText, isCyclePaused && { color: colors.text }]}>
                  {isCyclePaused
                    ? isZh ? '✓ 经期结束，解除休养暂停' : isEs ? '✓ Finalizar Pausa' : '✓ End Period Rest Pause'
                    : isZh ? '🩸 今天生理期：开启 7 天免费暂停（不扣连胜）' : isEs ? '🩸 Activar Pausa Menstrual Gratis (7d)' : '🩸 Period Started: Free 7d Streak Pause'}
                </Text>
              </TouchableOpacity>
              {onOpenStillMind && (
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: colors.success, width: '100%' }]}
                  onPress={onOpenStillMind}
                >
                  <Text style={styles.primaryBtnText}>
                    {isZh ? '🪷 打开 100% 免费「7日一念代万念」静心' : isEs ? '🪷 Abrir Mente Serena Gratis' : '🪷 Open Free 7-Day Still-Mind'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : step === 'session' ? (
            <>
              <View style={styles.modeRow}>
                {([180, 300] as const).map((secs) => {
                  const locked = secs === 300 && isBillingEnabled && !isProUnlocked;
                  const active = durationSec === secs;
                  return (
                    <TouchableOpacity
                      key={secs}
                      style={[
                        styles.modeChip,
                        {
                          backgroundColor: active ? colors.primary + '18' : colors.backgroundSecondary,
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
                        {secs === 180
                          ? isZh ? '3 分钟 · 快速平复' : isEs ? '3 min · Rápido' : '3 min · Quick Reset'
                          : isZh
                          ? `5 分钟 · 深度化气${locked ? ' 🔒' : ''}`
                          : isEs
                          ? `5 min · Profundo${locked ? ' 🔒' : ''}`
                          : `5 min · Deep Mode${locked ? ' 🔒' : ''}`}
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
                            ? colors.primary + '16'
                            : done
                            ? colors.success + '14'
                            : colors.backgroundSecondary,
                          borderColor: current ? colors.primary : 'transparent',
                        },
                      ]}
                    >
                      <Text style={styles.stageIcon}>{st.icon}</Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.stagePillText,
                          { color: current ? colors.primary : colors.textSecondary },
                        ]}
                      >
                        {isZh ? st.titleZh.split(' · ')[0] : isEs ? st.titleEs : st.titleEn}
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
                      backgroundColor: colors.primary + '22',
                      borderColor: colors.primary,
                      transform: [{ scale: orbScale }],
                    },
                  ]}
                >
                  <Text style={[styles.timerText, { color: colors.text }]}>
                    {formatMMSS(snapshot.remainingSec)}
                  </Text>
                  <Text style={[styles.cueText, { color: colors.primary }]}>{breathCueLabel}</Text>
                </Animated.View>
                <Text style={[styles.stageDesc, { color: colors.textSecondary }]}>
                  {isZh
                    ? snapshot.stage.subtitleZh
                    : isEs
                    ? snapshot.stage.subtitleEs
                    : snapshot.stage.subtitleEn}
                </Text>
              </View>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setIsRunning((prev) => !prev);
                  }}
                >
                  <Text style={styles.primaryBtnText}>
                    {isRunning
                      ? isZh ? '⏸ 暂停静观' : isEs ? '⏸ Pausar' : '⏸ Pause'
                      : elapsedSec > 0
                      ? isZh ? '▶ 继续化气' : isEs ? '▶ Continuar' : '▶ Resume'
                      : isZh ? '▶ 开始 4-4-8 化气呼吸' : isEs ? '▶ Iniciar 4-4-8' : '▶ Start 4-4-8 Breathwork'}
                  </Text>
                </TouchableOpacity>
                {elapsedSec >= 30 && (
                  <TouchableOpacity
                    style={[styles.secondaryBtn, { borderColor: colors.border }]}
                    onPress={handleFinishEarly}
                  >
                    <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                      {isZh ? '完成并立志 →' : isEs ? 'Fijar Meta →' : 'Anchor Focus →'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          ) : step === 'seal' ? (
            <View style={{ paddingTop: vs(8) }}>
              <Text style={[styles.sealPrompt, { color: colors.text }]}>
                {isZh
                  ? '躁气已归清净。选择你今天要将这股清明元气投入的正事：'
                  : isEs
                  ? 'Energía centrada. Elige en qué enfoque dirigirás tu claridad hoy:'
                  : 'Energy calmed & centered. Channel today’s focus into:'}
              </Text>
              <View style={styles.intentionGrid}>
                {VITALITY_INTENTIONS.map((item) => {
                  const active = selectedIntention === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.intentionCard,
                        {
                          backgroundColor: active ? colors.primary + '16' : colors.backgroundSecondary,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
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
                        {isZh ? item.titleZh : isEs ? item.titleEs : item.titleEn}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: vs(12) }]}
                onPress={handleSealIntention}
              >
                <Text style={styles.primaryBtnText}>
                  {isZh ? '✓ 归元定志 · 记录今日转化' : isEs ? '✓ Guardar Ritual' : '✓ Seal Focus & Log Session'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.doneBox}>
              <Text style={{ fontSize: fs(42), marginBottom: vs(8) }}>🪷</Text>
              <Text style={[styles.doneTitle, { color: colors.text }]}>
                {isZh ? '神清气爽，今日可成' : isEs ? 'Mente Clara y Fuerte' : 'Clear Mind, Steady Drive'}
              </Text>
              <Text style={[styles.doneBody, { color: colors.textSecondary }]}>
                {isZh
                  ? `已完成 ${vitalityStats.totalCount} 次元气转化（连续 ${vitalityStats.currentStreak} 天）。现在直接投入你选定的正事吧！`
                  : isEs
                  ? `Llevas ${vitalityStats.totalCount} sesiones completadas (${vitalityStats.currentStreak} días). ¡Hora de actuar!`
                  : `${vitalityStats.totalCount} resets logged (${vitalityStats.currentStreak}-day streak). Carry this clarity into your work.`}
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary, width: '100%' }]}
                onPress={onClose}
              >
                <Text style={styles.primaryBtnText}>
                  {isZh ? '开启今日专注' : isEs ? 'Comenzar Día' : 'Start My Day'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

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
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
