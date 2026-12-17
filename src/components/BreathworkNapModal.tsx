import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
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
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Language } from '../i18n/translations';
import {
  BEGINNER_POSTURE_GUIDES,
  BREATHWORK_PROTOCOLS,
  POWER_NAP_DURATIONS_MIN,
  buildNapWakeSchedule,
  computeBreathVisualStep,
  toZhHantBreathworkText,
  type BreathworkProtocolId,
} from '../utils/breathworkStudio';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useReduceMotion } from '../hooks/useReduceMotion';
import {
  claimAudioChannel,
  getActiveAudioChannel,
  getAudioClaimGeneration,
  registerAudioChannel,
  releaseAudioChannel,
} from '../services/audioCoordinator';

export type BreathworkNapTab = 'breathwork' | 'posture' | 'nap';

interface BreathworkNapModalProps {
  visible: boolean;
  initialTab?: BreathworkNapTab;
  initialProtocolId?: BreathworkProtocolId;
  onClose: () => void;
  onCompleteSession?: (minutes: number) => void;
  colors: Colors;
  language: Language;
}

type NapAmbient = 'none' | 'rain' | 'ocean' | 'insects';

const AMBIENT_OPTIONS: ReadonlyArray<{ id: NapAmbient; zh: string; zhHant: string; en: string }> = [
  { id: 'rain', zh: '🌧️ 微雨', zhHant: '🌧️ 微雨', en: '🌧️ Rain' },
  { id: 'ocean', zh: '🌊 海浪', zhHant: '🌊 海浪', en: '🌊 Ocean' },
  { id: 'insects', zh: '🦗 夏虫', zhHant: '🦗 夏蟲', en: '🦗 Night' },
  { id: 'none', zh: '🤫 静音', zhHant: '🤫 靜音', en: '🤫 Silent' },
];

export const BreathworkNapModal: React.FC<BreathworkNapModalProps> = React.memo(({
  visible,
  initialTab = 'breathwork',
  initialProtocolId = 'dao_408',
  onClose,
  onCompleteSession,
  colors,
  language,
}) => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantBreathworkText(s) : s);

  const [tab, setTab] = useState<BreathworkNapTab>(initialTab);
  const [protocolId, setProtocolId] = useState<BreathworkProtocolId>(initialProtocolId);
  const [breathMinutes, setBreathMinutes] = useState<number>(2);
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathElapsedSec, setBreathElapsedSec] = useState(0);
  const [hapticOn, setHapticOn] = useState(true);

  const [napMinutes, setNapMinutes] = useState<number>(20);
  const [napAmbient, setNapAmbient] = useState<NapAmbient>('rain');
  const [napRunning, setNapRunning] = useState(false);
  const [napRemainingSec, setNapRemainingSec] = useState(20 * 60);
  const [napCompletedBanner, setNapCompletedBanner] = useState(false);

  const orbScale = useRef(new Animated.Value(0.75)).current;
  const orbAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const ambientSoundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chimeTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const chimeSoundsRef = useRef<Audio.Sound[]>([]);
  const napSessionGenRef = useRef(0);
  const startingNapRef = useRef(false);
  const onCompleteSessionRef = useRef(onCompleteSession);
  onCompleteSessionRef.current = onCompleteSession;
  const isMountedRef = useRef(true);
  const stopAllRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => registerAudioChannel('breathwork', () => stopAllRef.current()), []);

  useEffect(() => {
    if (visible) {
      setTab(initialTab);
      setProtocolId(initialProtocolId);
    } else {
      void stopAllAudioAndTimers();
    }
  }, [visible, initialTab, initialProtocolId]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      void stopAllAudioAndTimers();
    };
  }, []);

  const stopAmbientSound = async () => {
    const s = ambientSoundRef.current;
    ambientSoundRef.current = null;
    if (!s) return;
    try {
      await s.stopAsync().catch(() => {});
      await s.unloadAsync().catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
  };

  const clearChimeTimeouts = () => {
    for (const id of chimeTimeoutsRef.current) {
      clearTimeout(id);
    }
    chimeTimeoutsRef.current = [];
    const activeChimes = chimeSoundsRef.current;
    chimeSoundsRef.current = [];
    for (const chime of activeChimes) {
      void chime
        .stopAsync()
        .catch(() => {})
        .finally(() => {
          void chime.unloadAsync().catch(() => {});
        });
    }
  };

  const stopAllAudioAndTimers = (): Promise<void> => {
    napSessionGenRef.current += 1;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    clearChimeTimeouts();
    if (isMountedRef.current) {
      setBreathRunning(false);
      setNapRunning(false);
    }
    releaseAudioChannel('breathwork');
    return stopAmbientSound();
  };
  stopAllRef.current = stopAllAudioAndTimers;

  const playGentleNapWakeChime = async (volumes: readonly number[]) => {
    clearChimeTimeouts();
    if (volumes.length === 0) {
      releaseAudioChannel('breathwork');
      return;
    }
    const myGen = napSessionGenRef.current;
    for (let idx = 0; idx < volumes.length; idx += 1) {
      const vol = volumes[idx];
      const isLast = idx === volumes.length - 1;
      const timeoutId = setTimeout(() => {
        void (async () => {
          if (
            napSessionGenRef.current !== myGen ||
            !isMountedRef.current ||
            getActiveAudioChannel() !== 'breathwork'
          ) {
            return;
          }
          try {
            const { sound } = await Audio.Sound.createAsync(
              require('../../assets/sounds/temple_bell.mp3'),
              { volume: vol, shouldPlay: true }
            );
            if (
              napSessionGenRef.current !== myGen ||
              !isMountedRef.current ||
              getActiveAudioChannel() !== 'breathwork'
            ) {
              await sound.stopAsync().catch(() => {});
              await sound.unloadAsync().catch(() => {});
              return;
            }
            chimeSoundsRef.current.push(sound);
            const unloadId = setTimeout(() => {
              chimeSoundsRef.current = chimeSoundsRef.current.filter((item) => item !== sound);
              void sound.unloadAsync().catch(() => {});
              if (isLast && napSessionGenRef.current === myGen) {
                releaseAudioChannel('breathwork');
              }
            }, 6500);
            chimeTimeoutsRef.current.push(unloadId);
          } catch {
            // Non-fatal chime error
            if (isLast && napSessionGenRef.current === myGen) {
              releaseAudioChannel('breathwork');
            }
          }
        })();
      }, idx * 2400);
      chimeTimeoutsRef.current.push(timeoutId);
    }
  };

  const currentProtocol = useMemo(
    () => BREATHWORK_PROTOCOLS.find((p) => p.id === protocolId) || BREATHWORK_PROTOCOLS[0],
    [protocolId]
  );

  const visualStep = useMemo(
    () => computeBreathVisualStep(breathElapsedSec, protocolId, language),
    [breathElapsedSec, protocolId, language]
  );

  useEffect(() => {
    orbAnimRef.current?.stop();
    if (!breathRunning) {
      if (reduceMotion) {
        orbAnimRef.current = null;
        orbScale.setValue(0.78);
        return;
      }
      const resetAnim = Animated.timing(orbScale, {
        toValue: 0.78,
        duration: 450,
        useNativeDriver: true,
      });
      orbAnimRef.current = resetAnim;
      resetAnim.start();
      return () => {
        orbAnimRef.current?.stop();
        orbAnimRef.current = null;
      };
    }
    if (reduceMotion) {
      orbAnimRef.current = null;
      orbScale.setValue(1);
    } else {
      const phaseAnim = Animated.timing(orbScale, {
        toValue: visualStep.orbScale,
        duration: 920,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
      orbAnimRef.current = phaseAnim;
      phaseAnim.start();
    }

    if (hapticOn && visualStep.haptic) {
      if (visualStep.haptic === 'light') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } else if (visualStep.haptic === 'medium') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
      }
    }
    return () => {
      orbAnimRef.current?.stop();
      orbAnimRef.current = null;
    };
  }, [breathRunning, visualStep.orbScale, visualStep.haptic, hapticOn, orbScale, reduceMotion]);

  const startBreathwork = () => {
    void stopAllAudioAndTimers();
    const totalSec = breathMinutes * 60;
    const startedAt = Date.now();
    setBreathElapsedSec(0);
    setBreathRunning(true);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    timerRef.current = setInterval(() => {
      if (!isMountedRef.current) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        return;
      }
      const tick = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      setBreathElapsedSec(tick);
      if (tick >= totalSec) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setBreathRunning(false);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        void Promise.resolve(onCompleteSessionRef.current?.(breathMinutes)).catch(() => {});
      }
    }, 1000);
  };

  const getNapAsset = (amb: NapAmbient) => {
    if (amb === 'rain') return require('../../assets/sounds/rain.mp3');
    if (amb === 'ocean') return require('../../assets/sounds/ocean.mp3');
    if (amb === 'insects') return require('../../assets/sounds/insects.mp3');
    return null;
  };

  const startPowerNap = async () => {
    if (startingNapRef.current) return;
    startingNapRef.current = true;
    try {
      await stopAllAudioAndTimers();
      const myGen = ++napSessionGenRef.current;
      const stillOwner = await claimAudioChannel('breathwork');
      if (!stillOwner) return;
      const claimGen = getAudioClaimGeneration();
      if (
        napSessionGenRef.current !== myGen ||
        !isMountedRef.current ||
        getActiveAudioChannel() !== 'breathwork'
      ) {
        releaseAudioChannel('breathwork', claimGen);
        return;
      }
      setNapCompletedBanner(false);
      const schedule = buildNapWakeSchedule(napMinutes);
      const napEndAt = Date.now() + schedule.totalSeconds * 1000;
      setNapRemainingSec(schedule.totalSeconds);
      setNapRunning(true);

      const asset = getNapAsset(napAmbient);
      if (asset) {
        try {
          await Audio.setAudioModeAsync({
            playsInSilentModeIOS: true,
            staysActiveInBackground: true,
            shouldDuckAndroid: true,
          });
          if (
            napSessionGenRef.current !== myGen ||
            !isMountedRef.current ||
            getActiveAudioChannel() !== 'breathwork'
          ) {
            releaseAudioChannel('breathwork', claimGen);
            return;
          }
          const { sound } = await Audio.Sound.createAsync(asset, {
            isLooping: true,
            volume: 0.42,
            shouldPlay: true,
          });
          if (
            napSessionGenRef.current !== myGen ||
            !isMountedRef.current ||
            getActiveAudioChannel() !== 'breathwork'
          ) {
            await sound.stopAsync().catch(() => {});
            await sound.unloadAsync().catch(() => {});
            releaseAudioChannel('breathwork', claimGen);
            return;
          }
          ambientSoundRef.current = sound;
        } catch {
          // Silent fallback if audio unavailable
        }
      }

      if (
        napSessionGenRef.current !== myGen ||
        !isMountedRef.current ||
        getActiveAudioChannel() !== 'breathwork'
      ) {
        if (ambientSoundRef.current) {
          const straySound = ambientSoundRef.current;
          ambientSoundRef.current = null;
          await straySound.stopAsync().catch(() => {});
          await straySound.unloadAsync().catch(() => {});
        }
        releaseAudioChannel('breathwork', claimGen);
        return;
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      timerRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((napEndAt - Date.now()) / 1000));
        if (isMountedRef.current) {
          setNapRemainingSec(remaining);
        }
        if (
          remaining > 0 &&
          remaining <= schedule.fadeOutStartSecRemaining &&
          ambientSoundRef.current
        ) {
          const vol = 0.42 * (remaining / schedule.fadeOutStartSecRemaining);
          void ambientSoundRef.current.setVolumeAsync(Math.max(0.02, vol)).catch(() => {});
        }
        if (remaining <= 0) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          if (isMountedRef.current) {
            setNapRunning(false);
            setNapCompletedBanner(true);
          }
          void stopAmbientSound();
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          void playGentleNapWakeChime(schedule.gentleChimeVolumes);
          onCompleteSessionRef.current?.(napMinutes);
        }
      }, 1000);
    } finally {
      startingNapRef.current = false;
    }
  };

  const formatMmSs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View
        accessibilityViewIsModal
        style={{
          flex: 1,
          backgroundColor: 'rgba(17,23,21,0.58)',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          style={{
            width: '100%',
            maxWidth: rl.singleColumnMaxWidth,
            maxHeight: '88%',
            backgroundColor: colors.card,
            borderTopLeftRadius: rs(24),
            borderTopRightRadius: rs(24),
            padding: rs(18),
            paddingBottom: Math.max(rs(18), insets.bottom + vs(10)),
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: vs(10) }}>
            <Text
              accessibilityRole="header"
              style={{ flex: 1, flexShrink: 1, fontSize: fs(17), fontWeight: '800', color: colors.text }}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
            >
              {tab === 'breathwork'
                ? isHant ? '🌬️ 呼吸引導光球館' : isZh ? '🌬️ 呼吸引导光球馆' : isEs ? '🌬️ Respiración Visual' : tx(language, "🌬️ Breathwork Studio")
                : tab === 'posture'
                ? isHant ? '🪑 初階免盤腿坐姿指引' : isZh ? '🪑 初阶免盘腿坐姿指引' : isEs ? '🪑 Postura Inicial Sin Estrés' : tx(language, "🪑 Beginner Seated Posture")
                : isHant ? '🌙 午休小憩與漸強柔鐘' : isZh ? '🌙 午休小憩与渐强柔钟' : isEs ? '🌙 Siesta Suave' : tx(language, "🌙 Power Nap & Chime")}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={{
                flexShrink: 0,
                paddingHorizontal: rs(10),
                paddingVertical: vs(5),
                borderRadius: rs(10),
                backgroundColor: colors.backgroundSecondary,
              }}
            >
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary }} numberOfLines={1}>
                {isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
              </Text>
            </TouchableOpacity>
          </View>

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6), marginBottom: vs(12) }}>
            {(
              [
                { id: 'breathwork' as const, zh: '🌬️ 呼吸动画', zhHant: '🌬️ 呼吸動畫', en: '🌬️ Breathe' },
                { id: 'posture' as const, zh: '🪑 免盘腿坐姿', zhHant: '🪑 免盤腿坐姿', en: '🪑 Posture' },
                { id: 'nap' as const, zh: '🌙 午休小憩', zhHant: '🌙 午休小憩', en: '🌙 Nap' },
              ]
            ).map((opt) => {
              const active = tab === opt.id;
              const optLabel = isHant ? opt.zhHant : isZh ? opt.zh : tx(language, opt.en);
              return (
                <TouchableOpacity
                  key={opt.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={optLabel}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    stopAllAudioAndTimers();
                    setTab(opt.id);
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: vs(8),
                    paddingHorizontal: rs(4),
                    borderRadius: rs(12),
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    style={{ fontSize: fs(12), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}
                  >
                    {optLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {tab === 'posture' ? (
              <View style={{ gap: vs(12), paddingBottom: vs(12) }}>
                {BEGINNER_POSTURE_GUIDES.map((guide) => {
                  const steps = isZh
                    ? guide.stepsZh.map(zhText)
                    : isEs
                    ? guide.stepsEs
                    : guide.stepsEn.map((s) => tx(language, s));
                  return (
                    <View
                      key={guide.id}
                      style={{
                        padding: rs(14),
                        borderRadius: rs(16),
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.backgroundSecondary,
                        gap: vs(8),
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) }}>
                        <Text accessibilityRole="header" style={{ flex: 1, fontSize: fs(14), fontWeight: '800', color: colors.text }}>
                          {guide.icon} {isZh ? zhText(guide.titleZh) : isEs ? guide.titleEs : tx(language, guide.titleEn)}
                        </Text>
                        <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.primary }}>
                          {isZh ? zhText(guide.badgeZh) : isEs ? guide.badgeEs : tx(language, guide.badgeEn)}
                        </Text>
                      </View>
                      {steps.map((step, sIdx) => (
                        <Text key={sIdx} style={{ fontSize: fs(12.5), lineHeight: fs(18), color: colors.textSecondary }}>
                          {step}
                        </Text>
                      ))}
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={
                          guide.recommendedProtocol === 'office_423'
                            ? isHant ? '立即體驗工位 4-2-3 養神 ›' : isZh ? '立即体验工位 4-2-3 养神 ›' : tx(language, "Try 4-2-3 Desk Breath ›")
                            : isHant ? '立即體驗道家 4-0-8 吐納 ›' : isZh ? '立即体验道家 4-0-8 吐纳 ›' : tx(language, "Try Daoist 4-0-8 Breath ›")
                        }
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setProtocolId(guide.recommendedProtocol);
                          setTab('breathwork');
                        }}
                        style={{
                          alignSelf: 'flex-start',
                          marginTop: vs(2),
                          paddingHorizontal: rs(12),
                          paddingVertical: vs(7),
                          borderRadius: rs(10),
                          backgroundColor: colors.primary,
                        }}
                      >
                        <Text style={{ fontSize: fs(12), fontWeight: '800', color: '#FFF' }}>
                          {guide.recommendedProtocol === 'office_423'
                            ? isHant ? '立即體驗工位 4-2-3 養神 ›' : isZh ? '立即体验工位 4-2-3 养神 ›' : tx(language, "Try 4-2-3 Desk Breath ›")
                            : isHant ? '立即體驗道家 4-0-8 吐納 ›' : isZh ? '立即体验道家 4-0-8 吐纳 ›' : tx(language, "Try Daoist 4-0-8 Breath ›")}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            ) : tab === 'breathwork' ? (
              <View style={{ gap: vs(10), paddingBottom: vs(12) }}>
                <View style={{ alignItems: 'center', justifyContent: 'center', height: rs(175) }}>
                  <Animated.View
                    style={{
                      width: rs(122),
                      height: rs(122),
                      borderRadius: rs(61),
                      backgroundColor: safeHexAlpha(colors.primary, '22'),
                      borderWidth: 2,
                      borderColor: safeHexAlpha(colors.primary, '70'),
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: [{ scale: orbScale }],
                    }}
                  >
                    <View
                      style={{
                        width: rs(86),
                        height: rs(86),
                        borderRadius: rs(43),
                        backgroundColor: safeHexAlpha(colors.primary, '36'),
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: rs(6),
                      }}
                    >
                      <Text
                        accessibilityLiveRegion="polite"
                        maxFontSizeMultiplier={1.2}
                        style={{ fontSize: fs(13), fontWeight: '800', color: colors.primary, textAlign: 'center' }}
                      >
                        {breathRunning
                          ? visualStep.label
                          : isHant
                          ? '點擊開始'
                          : isZh
                          ? '点击开始'
                          : tx(language, "Tap Start")}
                      </Text>
                    </View>
                  </Animated.View>
                </View>

                {breathRunning && (
                  <Text maxFontSizeMultiplier={1.2} style={{ textAlign: 'center', fontSize: fs(13), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                    {isHant
                      ? `剩餘 ${formatMmSs(Math.max(0, breathMinutes * 60 - breathElapsedSec))}`
                      : isZh
                      ? `剩余 ${formatMmSs(Math.max(0, breathMinutes * 60 - breathElapsedSec))}`
                      : txf(language, "Remaining {0}", formatMmSs(Math.max(0, breathMinutes * 60 - breathElapsedSec)))}
                  </Text>
                )}

                <View style={{ gap: vs(6) }}>
                  {BREATHWORK_PROTOCOLS.map((proto) => {
                    const active = proto.id === protocolId;
                    const protoTitle = isZh ? zhText(proto.titleZh) : isEs ? proto.titleEs : tx(language, proto.titleEn);
                    return (
                      <TouchableOpacity
                        key={proto.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active, disabled: breathRunning }}
                        accessibilityLabel={protoTitle}
                        disabled={breathRunning}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setProtocolId(proto.id);
                        }}
                        style={{
                          padding: rs(10),
                          borderRadius: rs(12),
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? safeHexAlpha(colors.primary, '12') : colors.backgroundSecondary,
                        }}
                      >
                        <Text style={{ fontSize: fs(13), fontWeight: '800', color: active ? colors.primary : colors.text }}>
                          {protoTitle}
                        </Text>
                        <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: 2 }}>
                          {isZh ? zhText(proto.subtitleZh) : isEs ? proto.subtitleEs : tx(language, proto.subtitleEn)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: rs(8) }}>
                  <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6) }}>
                    {[1, 2, 3, 5].map((m) => (
                      <TouchableOpacity
                        key={m}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: breathMinutes === m, disabled: breathRunning }}
                        accessibilityLabel={`${m}m`}
                        disabled={breathRunning}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setBreathMinutes(m);
                        }}
                        style={{
                          paddingHorizontal: rs(10),
                          paddingVertical: vs(6),
                          borderRadius: rs(10),
                          borderWidth: 1,
                          borderColor: breathMinutes === m ? colors.primary : colors.border,
                          backgroundColor: breathMinutes === m ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                        }}
                      >
                        <Text style={{ fontSize: fs(12), fontWeight: '700', fontVariant: ['tabular-nums'], color: breathMinutes === m ? colors.primary : colors.textSecondary }}>
                          {m}m
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TouchableOpacity
                    accessibilityRole="switch"
                    accessibilityState={{ checked: hapticOn }}
                    accessibilityLabel={hapticOn ? (isHant ? '📳 觸覺震動 開' : isZh ? '📳 触觉震动 开' : tx(language, "📳 Haptics ON")) : (isHant ? '觸覺 關' : isZh ? '触觉 关' : tx(language, "Haptics OFF"))}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setHapticOn((prev) => !prev);
                    }}
                    style={{
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(6),
                      borderRadius: rs(10),
                      backgroundColor: hapticOn ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
                    }}
                  >
                    <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: hapticOn ? colors.primary : colors.textSecondary }}>
                      {hapticOn ? (isHant ? '📳 觸覺震動 開' : isZh ? '📳 触觉震动 开' : tx(language, "📳 Haptics ON")) : (isHant ? '觸覺 關' : isZh ? '触觉 关' : tx(language, "Haptics OFF"))}
                    </Text>
                  </TouchableOpacity>
                </View>

                {(() => {
                  const breathCtaLabel = breathRunning
                    ? isHant ? '⏹ 結束呼吸訓練' : isZh ? '⏹ 结束呼吸训练' : tx(language, "⏹ Stop Session")
                    : isHant
                    ? `▶ 開始 ${zhText(currentProtocol.titleZh.split('·')[0].trim())} (${breathMinutes}分鐘)`
                    : isZh
                    ? `▶ 开始 ${currentProtocol.titleZh.split('·')[0].trim()} (${breathMinutes}分钟)`
                    : txf(language, "▶ Start {0}m Breathwork", breathMinutes);
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={breathCtaLabel}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        if (breathRunning) {
                          void stopAllAudioAndTimers();
                        } else {
                          startBreathwork();
                        }
                      }}
                      style={{
                        paddingVertical: vs(12),
                        borderRadius: rs(14),
                        backgroundColor: breathRunning ? colors.error || '#C44' : colors.primary,
                        alignItems: 'center',
                        marginTop: vs(4),
                      }}
                    >
                      <Text style={{ fontSize: fs(14.5), fontWeight: '800', color: '#FFF' }}>
                        {breathCtaLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })()}
              </View>
            ) : (
              <View style={{ gap: vs(12), paddingBottom: vs(12) }}>
                <View
                  style={{
                    borderRadius: rs(16),
                    padding: rs(16),
                    backgroundColor: colors.backgroundSecondary,
                    alignItems: 'center',
                    gap: vs(6),
                  }}
                >
                  <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: fs(36), fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                    {formatMmSs(napRunning ? napRemainingSec : napMinutes * 60)}
                  </Text>
                  <Text style={{ fontSize: fs(12), color: colors.textSecondary, textAlign: 'center' }}>
                    {napCompletedBanner
                      ? isHant
                        ? '🔔 小憩圓滿 · 三聲漸強柔鐘喚醒完成，祝午後清朗'
                        : isZh
                        ? '🔔 小憩圆满 · 三声渐强柔钟唤醒完成，祝午后清朗'
                        : tx(language, "🔔 Power nap complete—gentle wake chime played")
                      : isHant
                      ? '科學 20 分鐘短憩不進入深睡惰性，結束時自動淡出環境音並以 3 聲漸強禪鐘溫柔喚醒'
                      : isZh
                      ? '科学 20 分钟短憩不进入深睡惰性，结束时自动淡出环境音并以 3 声渐强禅钟温柔唤醒'
                      : tx(language, "Optimal 20-min power nap fades ambient audio and wakes with 3 gentle rising chimes")}
                  </Text>
                </View>

                <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary }}>
                  {isHant ? '小憩時長' : isZh ? '小憩时长' : tx(language, "Nap Duration")}
                </Text>
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(8) }}>
                  {POWER_NAP_DURATIONS_MIN.map((m) => {
                    const active = napMinutes === m;
                    const durLabel = isHant ? `${m} 分鐘` : isZh ? `${m} 分钟` : txf(language, "{0} min", m);
                    return (
                      <TouchableOpacity
                        key={m}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active, disabled: napRunning }}
                        accessibilityLabel={durLabel}
                        disabled={napRunning}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setNapMinutes(m);
                          setNapRemainingSec(m * 60);
                        }}
                        style={{
                          flex: 1,
                          paddingVertical: vs(9),
                          borderRadius: rs(12),
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ fontSize: fs(13), fontWeight: '800', fontVariant: ['tabular-nums'], color: active ? colors.primary : colors.text }}>
                          {durLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary }}>
                  {isZh ? '伴眠白噪音' : tx(language, "Ambient Backdrop")}
                </Text>
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) }}>
                  {AMBIENT_OPTIONS.map((opt) => {
                    const active = napAmbient === opt.id;
                    const optLabel = isHant ? opt.zhHant : isZh ? opt.zh : tx(language, opt.en);
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active, disabled: napRunning }}
                        accessibilityLabel={optLabel}
                        disabled={napRunning}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setNapAmbient(opt.id);
                        }}
                        style={{
                          paddingHorizontal: rs(12),
                          paddingVertical: vs(7),
                          borderRadius: rs(10),
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                        }}
                      >
                        <Text style={{ fontSize: fs(12), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}>
                          {optLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {(() => {
                  const napCtaLabel = napRunning
                    ? isHant ? '⏹ 結束小憩' : isZh ? '⏹ 结束小憩' : tx(language, "⏹ End Nap")
                    : isHant ? `🌙 開始 ${napMinutes} 分鐘午休小憩` : isZh ? `🌙 开始 ${napMinutes} 分钟午休小憩` : txf(language, "🌙 Start {0}m Power Nap", napMinutes);
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={napCtaLabel}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        if (napRunning) {
                          void stopAllAudioAndTimers();
                        } else {
                          void startPowerNap();
                        }
                      }}
                      style={{
                        paddingVertical: vs(12),
                        borderRadius: rs(14),
                        backgroundColor: napRunning ? colors.error || '#C44' : colors.primary,
                        alignItems: 'center',
                        marginTop: vs(4),
                      }}
                    >
                      <Text style={{ fontSize: fs(14.5), fontWeight: '800', color: '#FFF' }}>
                        {napCtaLabel}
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
