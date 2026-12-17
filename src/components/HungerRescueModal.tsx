import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { isChineseLanguage } from '../utils/date';
import {
  CRAVING_TRIGGERS,
  localizeCravingTrigger,
  toZhHantCravingTideText,
} from '../utils/cravingTide';
import type { CravingTrigger } from '../types';
import {
  startScripturePlayback,
  stopScripturePlayback,
} from '../services/meditationScriptureAudio';
import {
  claimAudioChannel,
  getActiveAudioChannel,
  getAudioClaimGeneration,
  registerAudioChannel,
  releaseAudioChannel,
} from '../services/audioCoordinator';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useReduceMotion } from '../hooks/useReduceMotion';

interface HungerRescueModalProps {
  visible: boolean;
  onClose: () => void;
}

const ZEN_RESCUE_SECONDS = 120;
const DEEP_RESCUE_SECONDS = 15 * 60;
const CYCLE_SECONDS = 14; // 4s inhale + 4s hold + 6s exhale

function getBreathPhase(secInCycle: number, isZh: boolean, isHant: boolean, language: string): string {
  if (secInCycle < 4) return isHant ? '緩吸 · 4秒' : isZh ? '缓吸 · 4秒' : tx(language, 'Inhale · 4s');
  if (secInCycle < 8) return isHant ? '屏息 · 4秒' : isZh ? '屏息 · 4秒' : tx(language, 'Hold · 4s');
  return isHant ? '慢呼 · 6秒' : isZh ? '慢呼 · 6秒' : tx(language, 'Exhale · 6s');
}

/**
 * 「此刻想吃东西？」晚间抗饿急救工具箱：
 * 15 分钟饥饿波峰倒计时 + 4-4-6 正念呼吸 + 无缝雨声 + 磬音 + 一键饮温水 + 抗饿成就记录
 */
export const HungerRescueModal: React.FC<HungerRescueModalProps> = React.memo(({ visible, onClose }) => {
  const { language, addWater, recordHungerRescue, recordCravingEvent, hungerRescueCount, addPractice, isBillingEnabled, openProStore } = useApp();
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhCraving = (s: string) => (isHant ? toZhHantCravingTideText(s) : s);

  const [rescueMode, setRescueMode] = useState<'zen2m' | 'wave15m'>('zen2m');
  const activeTotalSeconds = rescueMode === 'zen2m' ? ZEN_RESCUE_SECONDS : DEEP_RESCUE_SECONDS;
  const [secondsLeft, setSecondsLeft] = useState(ZEN_RESCUE_SECONDS);
  const [breathTick, setBreathTick] = useState(0);
  const [rainPlaying, setRainPlaying] = useState(false);
  const [waterAdded, setWaterAdded] = useState(false);
  const [selectedTrigger, setSelectedTrigger] = useState<CravingTrigger>('habit');
  const [hapticBreath, setHapticBreath] = useState(true);
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearModalSwapTimer(modalSwapTimerRef), []);

  const rainSoundRef = useRef<Audio.Sound | null>(null);
  const bellSoundRef = useRef<Audio.Sound | null>(null);
  const breathScale = useRef(new Animated.Value(0.85)).current;
  const audioGenRef = useRef(0);
  const rainGenRef = useRef(0);
  const completingRef = useRef(false);
  const drinkingWaterRef = useRef(false);
  const togglingRainRef = useRef(false);
  const hapticBreathRef = useRef(hapticBreath);
  hapticBreathRef.current = hapticBreath;
  const languageRef = useRef(language);
  languageRef.current = language;
  const isMountedRef = useRef(true);
  const stopAllAudioRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const stopAllAudio = async () => {
    audioGenRef.current += 1;
    rainGenRef.current += 1;
    const rain = rainSoundRef.current;
    rainSoundRef.current = null;
    const bell = bellSoundRef.current;
    bellSoundRef.current = null;
    if (isMountedRef.current) {
      setRainPlaying(false);
    }
    releaseAudioChannel('hunger_rescue');
    try {
      await stopScripturePlayback().catch(() => {});
      if (rain) {
        await rain.stopAsync().catch(() => {});
        await rain.unloadAsync().catch(() => {});
      }
      if (bell) {
        bell.setOnPlaybackStatusUpdate(null);
        await bell.unloadAsync().catch(() => {});
      }
    } catch {
      // ignore cleanup errors
    }
  };
  stopAllAudioRef.current = stopAllAudio;

  useEffect(() => registerAudioChannel('hunger_rescue', () => stopAllAudioRef.current()), []);

  useEffect(() => {
    if (!visible) {
      void stopAllAudio();
      return;
    }

    completingRef.current = false;
    drinkingWaterRef.current = false;
    const modeTotalSec = rescueMode === 'zen2m' ? ZEN_RESCUE_SECONDS : DEEP_RESCUE_SECONDS;
    const endAt = Date.now() + modeTotalSec * 1000;
    setSecondsLeft(modeTotalSec);
    setBreathTick(0);
    setWaterAdded(false);

    if (rescueMode === 'zen2m') {
      const myGen = ++audioGenRef.current;
      void (async () => {
        if (!(await claimAudioChannel('hunger_rescue'))) return;
        const claimGen = getAudioClaimGeneration();
        if (audioGenRef.current !== myGen || !isMountedRef.current) {
          if (!isMountedRef.current || !rainSoundRef.current) {
            releaseAudioChannel('hunger_rescue', claimGen);
          }
          return;
        }
        if (getActiveAudioChannel() !== 'hunger_rescue') {
          return;
        }
        try {
          await startScripturePlayback('qingjing_jing', 0.35, undefined, {
            mokugyoTempo: 'off',
            language: languageRef.current,
          });
          if (
            audioGenRef.current !== myGen ||
            !isMountedRef.current ||
            getActiveAudioChannel() !== 'hunger_rescue'
          ) {
            await stopScripturePlayback().catch(() => {});
            if (!isMountedRef.current || !rainSoundRef.current) {
              releaseAudioChannel('hunger_rescue', claimGen);
            }
          }
        } catch {
          if (!isMountedRef.current || !rainSoundRef.current) {
            releaseAudioChannel('hunger_rescue');
          }
        }
      })();
    } else {
      void stopScripturePlayback();
      if (!rainSoundRef.current) {
        releaseAudioChannel('hunger_rescue');
      }
    }

    let lastElapsedWall = -1;
    const timer = setInterval(() => {
      if (!isMountedRef.current) {
        clearInterval(timer);
        return;
      }
      const nextRem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(nextRem);
      if (nextRem <= 0) {
        clearInterval(timer);
        return;
      }
      const elapsedWall = Math.max(0, activeTotalSeconds - nextRem);
      setBreathTick(elapsedWall);
      if (elapsedWall !== lastElapsedWall && elapsedWall > 0) {
        lastElapsedWall = elapsedWall;
        if (hapticBreathRef.current) {
          const sec = elapsedWall % CYCLE_SECONDS;
          if (sec === 0 || sec === 2) {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          } else if (sec === 4) {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          } else if (sec === 8 || sec === 11) {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
          }
        }
      }
    }, 1000);

    return () => {
      clearInterval(timer);
      void stopAllAudio();
    };
  }, [visible, rescueMode]);

  useEffect(() => {
    if (!visible || reduceMotion) {
      breathScale.setValue(1);
      return;
    }
    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathScale, { toValue: 1.18, duration: 4000, useNativeDriver: true }),
        Animated.delay(4000),
        Animated.timing(breathScale, { toValue: 0.85, duration: 6000, useNativeDriver: true }),
      ])
    );
    breathLoop.start();
    return () => {
      breathLoop.stop();
    };
  }, [visible, breathScale, reduceMotion]);

  const toggleRainSound = async () => {
    if (togglingRainRef.current) return;
    togglingRainRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      if (rainPlaying || rainSoundRef.current) {
        const rain = rainSoundRef.current;
        rainSoundRef.current = null;
        if (isMountedRef.current) {
          setRainPlaying(false);
        }
        if (rain) {
          await rain.stopAsync().catch(() => {});
          await rain.unloadAsync().catch(() => {});
        }
        if (rescueMode !== 'zen2m') {
          releaseAudioChannel('hunger_rescue');
        }
        return;
      }
      const myRainGen = ++rainGenRef.current;
      if (!(await claimAudioChannel('hunger_rescue'))) return;
      const claimGen = getAudioClaimGeneration();
      if (
        rainGenRef.current !== myRainGen ||
        !isMountedRef.current ||
        getActiveAudioChannel() !== 'hunger_rescue'
      ) {
        if (!isMountedRef.current || (rescueMode !== 'zen2m' && !rainSoundRef.current)) {
          releaseAudioChannel('hunger_rescue', claimGen);
        }
        return;
      }
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, shouldDuckAndroid: true });
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/rain.mp3'),
        { isLooping: true, shouldPlay: true, volume: 0.45 }
      );
      if (
        rainGenRef.current !== myRainGen ||
        !isMountedRef.current ||
        getActiveAudioChannel() !== 'hunger_rescue'
      ) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        if (!isMountedRef.current || (rescueMode !== 'zen2m' && !rainSoundRef.current)) {
          releaseAudioChannel('hunger_rescue', claimGen);
        }
        return;
      }
      rainSoundRef.current = sound;
      setRainPlaying(true);
    } catch {
      if (isMountedRef.current) {
        setRainPlaying(false);
      }
      if (rescueMode !== 'zen2m' && !rainSoundRef.current) {
        releaseAudioChannel('hunger_rescue');
      }
    } finally {
      togglingRainRef.current = false;
    }
  };

  const canPlayBell = () => {
    const ch = getActiveAudioChannel();
    return ch === null || ch === 'hunger_rescue';
  };

  const playBell = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (!canPlayBell()) return;
    const myGen = audioGenRef.current;
    try {
      if (bellSoundRef.current) {
        bellSoundRef.current.setOnPlaybackStatusUpdate(null);
        await bellSoundRef.current.unloadAsync().catch(() => {});
        bellSoundRef.current = null;
      }
      if (audioGenRef.current !== myGen || !isMountedRef.current || !canPlayBell()) {
        return;
      }
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/temple_bell.mp3'),
        { shouldPlay: true, volume: 0.5 }
      );
      if (audioGenRef.current !== myGen || !isMountedRef.current || !canPlayBell()) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        return;
      }
      bellSoundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          if (bellSoundRef.current === sound) {
            bellSoundRef.current = null;
          }
          sound.setOnPlaybackStatusUpdate(null);
          void sound.unloadAsync().catch(() => {});
        } else if (!status.isLoaded && status.error) {
          if (bellSoundRef.current === sound) {
            bellSoundRef.current = null;
          }
          sound.setOnPlaybackStatusUpdate(null);
          void sound.unloadAsync().catch(() => {});
        }
      });
    } catch {
      // ignore
    }
  };

  const handleDrinkWater = async () => {
    if (drinkingWaterRef.current || waterAdded) return;
    drinkingWaterRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await addWater(250);
      if (isMountedRef.current) setWaterAdded(true);
    } catch {
      /* ignore storage errors */
    } finally {
      drinkingWaterRef.current = false;
    }
  };

  const handleOvercameCraving = async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      const nextCount = await recordHungerRescue();
      const durationSec = Math.max(0, activeTotalSeconds - secondsLeft);
      await recordCravingEvent({
        trigger: selectedTrigger,
        survived: true,
        durationSec,
      });
      const elapsedMin = Math.floor(durationSec / 60);
      if (elapsedMin >= 2 || (rescueMode === 'zen2m' && durationSec >= 60)) {
        await addPractice('meditation', Math.max(2, elapsedMin), 'single_leg');
      }
      await stopAllAudio();
      if (!isMountedRef.current) return;
      onClose();
      Alert.alert(
        isHant ? '🪷 化餓為禪 · 成功渡過飢餓波' : isZh ? '🪷 化饿为禅 · 成功渡过饥饿波' : isEs ? '🪷 ¡Antojo Superado!' : tx(language, "Craving Alchemized!"),
        isHant
          ? `你又穩穩渡過了一輪飢餓波峰！已累計渡化 ${nextCount} 次，並同步記錄靜心與十二時辰欲念潮汐。`
          : isZh
          ? `你又稳稳渡过了一轮饥饿波峰！已累计渡化 ${nextCount} 次，并同步记录静心与十二时辰欲念潮汐。`
          : isEs
          ? `¡Pasaste otra ola de hambre! Total superadas: ${nextCount}.`
          : txf(language, "Another hunger wave passed! Total rescues: {0}. Logged to your 12-Shichen Craving Tide.", nextCount)
      );
    } catch {
      /* ignore storage errors */
    } finally {
      completingRef.current = false;
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const progress =
    activeTotalSeconds > 0 && Number.isFinite(secondsLeft)
      ? Math.max(0, Math.min(1, 1 - secondsLeft / activeTotalSeconds))
      : 0;
  const size = rs(164);
  const strokeWidth = rs(9);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const phaseLabel = getBreathPhase(breathTick % CYCLE_SECONDS, isZh, isHant, language);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View
        accessibilityViewIsModal
        style={[
          styles.overlay,
          {
            paddingLeft: Math.max(rs(18), insets.left),
            paddingRight: Math.max(rs(18), insets.right),
          },
        ]}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={[styles.card, { maxWidth: Math.min(rl.modalMaxWidth, 520), maxHeight: '92%', marginBottom: Math.max(0, insets.bottom) }]}>
          <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false}>
          <View style={styles.topRow}>
            <Text style={styles.badge} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {isHant
                ? `化餓為禪 · 已渡化 ${hungerRescueCount} 次`
                : isZh
                ? `化饿为禅 · 已渡化 ${hungerRescueCount} 次`
                : isEs
                ? `Rescate de Antojo · ${hungerRescueCount} logrados`
                : txf(language, "Craving Rescue · {0} won", hungerRescueCount)}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={styles.closeBtn}
            >
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(8), width: '100%', marginTop: vs(8) }}>
            {([
              { id: 'zen2m' as const, zh: '⚡ 2分钟·化饿为禅速渡', zhHant: '⚡ 2分鐘·化餓為禪速渡', en: '⚡ 2m Zen Alchemist' },
              { id: 'wave15m' as const, zh: '🕯 15分钟·深渡抗饿波', zhHant: '🕯 15分鐘·深渡抗餓波', en: '🕯 15m Deep Wave' },
            ]).map((m) => {
              const active = rescueMode === m.id;
              const modeLabel = isHant ? m.zhHant : isZh ? m.zh : tx(language, m.en);
              return (
                <TouchableOpacity
                  key={m.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={modeLabel}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setRescueMode(m.id);
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: vs(6),
                    paddingHorizontal: rs(8),
                    borderRadius: rs(10),
                    borderWidth: 1,
                    alignItems: 'center',
                    backgroundColor: active ? '#C68B3332' : '#20332D',
                    borderColor: active ? '#E0A84E' : '#345047',
                  }}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    style={{ fontSize: fs(11.5), fontWeight: '800', color: active ? '#F6E3BC' : '#9CB2A7' }}
                  >
                    {modeLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text accessibilityRole="header" style={styles.title}>
            {rescueMode === 'zen2m'
              ? isHant
                ? '化餓為禪 2 分鐘 · 讓飢餓變成定力'
                : isZh
                ? '化饿为禅 2 分钟 · 让饥饿变成定力'
                : tx(language, "2-Min Craving Alchemist · Turn Urges Into Calm")
              : isHant
              ? '先停 15 分鐘，欲望會自動退潮'
              : isZh
              ? '先停 15 分钟，欲望会自动退潮'
              : isEs
              ? 'Pausa 15 Min · El Antojo Pasa Solo'
              : tx(language, "Pause 15 Min · Urges Naturally Fade")}
          </Text>
          <Text style={styles.subtitle}>
            {rescueMode === 'zen2m'
              ? isHant
                ? '自動微聲伴誦《常清靜經》心要，跟著 4-4-6 吐納喝一口淡鹽溫水，2 分鐘後飢餓焦躁即刻化開。'
                : isZh
                ? '自动微声伴诵《常清静经》心要，跟着 4-4-6 吐纳喝一口淡盐温水，2 分钟后饥饿焦躁即刻化开。'
                : tx(language, "Soft Qingjing Jing audio + 4-4-6 slow exhale + warm electrolyte sip melts evening urges in 2 minutes.")
              : isHant
              ? '飢餓素（Ghrelin）峰值通常只持續 10–15 分鐘，喝一杯溫水、跟呼吸 4-4-6 走幾輪，渴望就會消散。'
              : isZh
              ? '饥饿素（Ghrelin）峰值通常只持续 10–15 分钟，喝一杯温水、跟呼吸 4-4-6 走几轮，渴望就会消散。'
              : isEs
              ? 'Las olas de grelina suelen bajar en 10–15 minutos. Bebe agua tibia y sigue la respiración 4-4-6.'
              : tx(language, "Hunger hormone waves peak and fade within 10–15 minutes. Sip warm water and follow the 4-4-6 breath.")}
          </Text>

          <View style={styles.ringWrapper}>
            <Animated.View style={[styles.halo, { transform: [{ scale: breathScale }] }]} />
            <Svg width={size} height={size} accessible={false} importantForAccessibility="no-hide-descendants">
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke="#294038"
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke="#C68B33"
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={styles.countdownText} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </Text>
              <Text style={styles.breathText} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.15}>{phaseLabel}</Text>
            </View>
          </View>

          <View style={styles.triggerSection}>
            <Text style={styles.triggerHeading}>
              {isHant ? '覺察念頭（一鍵標記原因）' : isZh ? '觉察念头（一键标记原因）' : isEs ? '¿Qué detonó el antojo?' : tx(language, "Spot the trigger")}
            </Text>
            <View accessibilityRole="tablist" style={styles.triggerRow}>
              {CRAVING_TRIGGERS.map((tr) => {
                const active = selectedTrigger === tr.id;
                const trLabel = isZh ? zhCraving(tr.zh) : localizeCravingTrigger(tr, language);
                return (
                  <TouchableOpacity
                    key={tr.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={trLabel}
                    style={[styles.triggerChip, active && styles.triggerChipActive]}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setSelectedTrigger(tr.id);
                    }}
                  >
                    <Text style={[styles.triggerText, active && styles.triggerTextActive]}>
                      {tr.icon} {trLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.toolsRow}>
            <TouchableOpacity
              accessibilityRole="switch"
              accessibilityState={{ checked: rainPlaying }}
              accessibilityLabel={
                rainPlaying
                  ? isHant ? '🌧️ 停止雨聲' : isZh ? '🌧️ 停止雨声' : isEs ? '🌧️ Lluvia Off' : tx(language, "🌧️ Rain Off")
                  : isHant ? '🌧️ 聽雨聲' : isZh ? '🌧️ 听雨声' : isEs ? '🌧️ Lluvia' : tx(language, "🌧️ Rain")
              }
              style={[styles.toolBtn, rainPlaying && styles.toolBtnActive]}
              onPress={toggleRainSound}
            >
              <Text style={styles.toolBtnText}>
                {rainPlaying
                  ? isHant ? '🌧️ 停止雨聲' : isZh ? '🌧️ 停止雨声' : isEs ? '🌧️ Lluvia Off' : tx(language, "🌧️ Rain Off")
                  : isHant ? '🌧️ 聽雨聲' : isZh ? '🌧️ 听雨声' : isEs ? '🌧️ Lluvia' : tx(language, "🌧️ Rain")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="switch"
              accessibilityState={{ checked: hapticBreath }}
              accessibilityLabel={isHant ? (hapticBreath ? '🪷 閉眼觸振開' : '🪷 閉眼觸振關') : isZh ? (hapticBreath ? '🪷 闭眼触振开' : '🪷 闭眼触振关') : isEs ? '🪷 Vibración' : tx(language, "🪷 Haptic Guide")}
              style={[styles.toolBtn, hapticBreath && styles.toolBtnActive]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setHapticBreath((prev) => !prev);
              }}
            >
              <Text style={styles.toolBtnText}>
                {isHant ? (hapticBreath ? '🪷 閉眼觸振開' : '🪷 閉眼觸振關') : isZh ? (hapticBreath ? '🪷 闭眼触振开' : '🪷 闭眼触振关') : isEs ? '🪷 Vibración' : tx(language, "🪷 Haptic Guide")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '🔔 一磬' : tx(language, "🔔 Bell")}
              style={styles.toolBtn}
              onPress={playBell}
            >
              <Text style={styles.toolBtnText}>
                {isZh ? '🔔 一磬' : tx(language, "🔔 Bell")}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: waterAdded, selected: waterAdded }}
            accessibilityLabel={
              waterAdded
                ? isHant ? '✓ 已記錄 +250ml 溫水' : isZh ? '✓ 已记录 +250ml 温水' : isEs ? '✓ +250 ml Registrados' : tx(language, "✓ Logged +250ml Water")
                : isHant ? '💧 先喝一杯溫水 (+250ml)' : isZh ? '💧 先喝一杯温水 (+250ml)' : isEs ? '💧 Beber Agua Tibia (+250 ml)' : tx(language, "💧 Drink Warm Water (+250ml)")
            }
            style={[styles.waterBtn, waterAdded && styles.waterBtnDone]}
            onPress={handleDrinkWater}
            disabled={waterAdded}
          >
            <Text style={styles.waterBtnText}>
              {waterAdded
                ? isHant ? '✓ 已記錄 +250ml 溫水' : isZh ? '✓ 已记录 +250ml 温水' : isEs ? '✓ +250 ml Registrados' : tx(language, "✓ Logged +250ml Water")
                : isHant ? '💧 先喝一杯溫水 (+250ml)' : isZh ? '💧 先喝一杯温水 (+250ml)' : isEs ? '💧 Beber Agua Tibia (+250 ml)' : tx(language, "💧 Drink Warm Water (+250ml)")}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '🪷 我穩住了！（完成本輪急救）' : isZh ? '🪷 我稳住了！（完成本轮急救）' : isEs ? '🪷 ¡Antojo Superado! (Registrar)' : tx(language, "🪷 Craving Passed! (Log Win)")}
            style={styles.winBtn}
            onPress={handleOvercameCraving}
          >
            <Text style={styles.winBtnText}>
              {isHant ? '🪷 我穩住了！（完成本輪急救）' : isZh ? '🪷 我稳住了！（完成本轮急救）' : isEs ? '🪷 ¡Antojo Superado! (Registrar)' : tx(language, "🪷 Craving Passed! (Log Win)")}
            </Text>
          </TouchableOpacity>

          {isBillingEnabled && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '如覺有幫助，歡迎隨喜請作者喝杯清茶' : isZh ? '如觉有帮助，欢迎随喜请作者喝杯清茶' : tx(language, "Helpful? Buy the indie developer a cup of tea →")}
              style={{ marginTop: vs(10), paddingVertical: vs(4) }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                void stopAllAudio();
                onClose();
                scheduleModalSwap(modalSwapTimerRef, () => openProStore());
              }}
            >
              <Text style={{ fontSize: fs(11.5), color: '#D4B475', textAlign: 'center', fontWeight: '600' }}>
                {isHant
                  ? '如覺有幫助，歡迎隨喜請作者喝杯清茶 →'
                  : isZh
                  ? '如觉有帮助，欢迎随喜请作者喝杯清茶 →'
                  : isEs
                  ? '¿Te ayudó? Invita un té al autor →'
                  : tx(language, "Helpful? Buy the indie developer a cup of tea →")}
              </Text>
            </TouchableOpacity>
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
    backgroundColor: 'rgba(13, 20, 18, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(18),
  },
  card: {
    width: '100%',
    maxWidth: rs(380),
    backgroundColor: '#162420',
    borderRadius: rs(24),
    borderWidth: 1,
    borderColor: '#2E463E',
    padding: rs(20),
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: vs(10),
  },
  badge: {
    flexShrink: 1,
    fontSize: fs(11),
    fontWeight: '700',
    color: '#E0A84E',
    backgroundColor: '#E0A84E20',
    paddingHorizontal: rs(10),
    paddingVertical: vs(4),
    borderRadius: rs(10),
  },
  closeBtn: {
    flexShrink: 0,
    width: rs(30),
    height: rs(30),
    borderRadius: rs(15),
    backgroundColor: '#243831',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#C7D3CD',
    fontSize: fs(14),
    fontWeight: '700',
  },
  title: {
    fontSize: fs(19),
    fontWeight: '800',
    color: '#F6F2E9',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fs(12),
    lineHeight: fs(18),
    color: '#A8B8B0',
    textAlign: 'center',
    marginTop: vs(6),
    marginBottom: vs(16),
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(18),
  },
  halo: {
    position: 'absolute',
    width: rs(142),
    height: rs(142),
    borderRadius: rs(71),
    backgroundColor: '#52A3821A',
    borderWidth: 1,
    borderColor: '#52A38244',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  countdownText: {
    fontSize: fs(30),
    fontWeight: '900',
    color: '#F6F2E9',
    fontVariant: ['tabular-nums'],
  },
  breathText: {
    fontSize: fs(13),
    fontWeight: '700',
    color: '#73BC9E',
    marginTop: vs(4),
  },
  triggerSection: {
    width: '100%',
    marginBottom: vs(10),
  },
  triggerHeading: {
    fontSize: fs(11),
    fontWeight: '700',
    color: '#A8B8B0',
    marginBottom: vs(6),
    textAlign: 'center',
  },
  triggerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(6),
    justifyContent: 'center',
  },
  triggerChip: {
    paddingHorizontal: rs(9),
    paddingVertical: vs(5),
    borderRadius: rs(10),
    backgroundColor: '#20332D',
    borderWidth: 1,
    borderColor: '#345047',
  },
  triggerChipActive: {
    backgroundColor: '#C68B3330',
    borderColor: '#E0A84E',
  },
  triggerText: {
    fontSize: fs(11),
    fontWeight: '700',
    color: '#C7D3CD',
  },
  triggerTextActive: {
    color: '#FFE3B0',
  },
  toolsRow: {
    flexDirection: 'row',
    gap: rs(10),
    width: '100%',
    marginBottom: vs(10),
  },
  toolBtn: {
    flex: 1,
    backgroundColor: '#223630',
    borderWidth: 1,
    borderColor: '#365249',
    borderRadius: rs(12),
    paddingVertical: vs(11),
    alignItems: 'center',
  },
  toolBtnActive: {
    backgroundColor: '#265947',
    borderColor: '#73BC9E',
  },
  toolBtnText: {
    color: '#EFE9DC',
    fontSize: fs(12),
    fontWeight: '700',
  },
  waterBtn: {
    width: '100%',
    backgroundColor: '#2B4A59',
    borderRadius: rs(12),
    paddingVertical: vs(12),
    alignItems: 'center',
    marginBottom: vs(10),
  },
  waterBtnDone: {
    backgroundColor: '#265947',
  },
  waterBtnText: {
    color: '#FFFFFF',
    fontSize: fs(13),
    fontWeight: '700',
  },
  winBtn: {
    width: '100%',
    backgroundColor: '#C68B33',
    borderRadius: rs(14),
    paddingVertical: vs(14),
    alignItems: 'center',
  },
  winBtnText: {
    color: '#FFFFFF',
    fontSize: fs(15),
    fontWeight: '800',
  },
});
