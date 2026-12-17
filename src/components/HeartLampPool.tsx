import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { useSocial } from '../context/SocialContext';
import type { SilentGestureType } from '../types';
import { isChineseLanguage } from '../utils/date';
import { fs, rs, vs } from '../theme/responsive';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { resolvePractitionerName } from '../utils/leaderboardDisplay';
import { getActiveAudioChannel } from '../services/audioCoordinator';

const SESSIONS = [
  { hour: 6, minute: 0, zh: '晨修', zhHant: '晨修', en: 'Dawn Sit' },
  { hour: 12, minute: 30, zh: '午息', zhHant: '午息', en: 'Noon Pause' },
  { hour: 21, minute: 0, zh: '晚静', zhHant: '晚靜', en: 'Night Calm' },
];

const safeNonNegInt = (n: unknown): number =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;

function getNextCollectiveSession(now: Date): { zh: string; zhHant: string; en: string; remainMinutes: number } {
  const safeNow = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const nowMinutes = safeNow.getHours() * 60 + safeNow.getMinutes();
  for (const s of SESSIONS) {
    const target = s.hour * 60 + s.minute;
    if (target >= nowMinutes) {
      return { zh: s.zh, zhHant: s.zhHant, en: s.en, remainMinutes: target - nowMinutes };
    }
  }
  const first = SESSIONS[0];
  return {
    zh: first.zh,
    zhHant: first.zhHant,
    en: first.en,
    remainMinutes: 24 * 60 - nowMinutes + first.hour * 60 + first.minute,
  };
}

/**
 * 「星火心灯」无言同频共修池：无自由文本输入，仅有「合十」「点心灯」「敲磬」三种轻触善意手势（含真实磬音与水波涟漪动效）
 */
export const HeartLampPool: React.FC = React.memo(() => {
  const { language } = useApp();
  const reduceMotion = useReduceMotion();
  const {
    onlineUsers,
    onlineCount,
    silentRoomCounts,
    silentRoomTodayCounts,
    recentSilentGestures,
    sendSilentGesture,
  } = useSocial();
  const [lastGestureHint, setLastGestureHint] = useState<string>('');
  const [now, setNow] = useState(() => new Date());
  const pulseAnim = useRef(new Animated.Value(0.65)).current;
  const rippleScale = useRef(new Animated.Value(0.4)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const rippleAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const bellRef = useRef<Audio.Sound | null>(null);
  const bellSeqRef = useRef(0);
  const lastGestureAtRef = useRef(0);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const safeOnlineUsers = Array.isArray(onlineUsers) ? onlineUsers : [];
  const safeRecentGestures = Array.isArray(recentSilentGestures) ? recentSilentGestures : [];

  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language);

  useForegroundInterval(() => {
    const nextNow = new Date();
    setNow((prev) =>
      prev.getMinutes() === nextNow.getMinutes() &&
      prev.getHours() === nextNow.getHours() &&
      prev.getDate() === nextNow.getDate()
        ? prev
        : nextNow
    );
  }, 60000);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      bellSeqRef.current += 1;
      if (hintTimerRef.current) {
        clearTimeout(hintTimerRef.current);
        hintTimerRef.current = null;
      }
      rippleAnimRef.current?.stop();
      rippleAnimRef.current = null;
      if (bellRef.current) {
        const s = bellRef.current;
        bellRef.current = null;
        s.setOnPlaybackStatusUpdate(null);
        void s.stopAsync().catch(() => {}).finally(() => {
          void s.unloadAsync().catch(() => {});
        });
      }
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      pulseAnim.setValue(0.9);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.6, duration: 1800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [pulseAnim, reduceMotion]);

  const playRipple = () => {
    if (reduceMotion) return;
    rippleAnimRef.current?.stop();
    rippleScale.setValue(0.35);
    rippleOpacity.setValue(0.85);
    const anim = Animated.parallel([
      Animated.timing(rippleScale, { toValue: 1.5, duration: 900, useNativeDriver: true }),
      Animated.timing(rippleOpacity, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]);
    rippleAnimRef.current = anim;
    anim.start();
  };

  useEffect(() => {
    if (safeRecentGestures.length > 0) {
      playRipple();
    }
  }, [safeRecentGestures[0]?.id]);

  const playBellSound = async () => {
    if (getActiveAudioChannel() !== null) return;
    const seq = ++bellSeqRef.current;
    try {
      if (bellRef.current) {
        const prev = bellRef.current;
        bellRef.current = null;
        prev.setOnPlaybackStatusUpdate(null);
        await prev.stopAsync().catch(() => {});
        await prev.unloadAsync().catch(() => {});
      }
      if (seq !== bellSeqRef.current || !isMountedRef.current || getActiveAudioChannel() !== null) return;
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/temple_bell.mp3'),
        { shouldPlay: true, volume: 0.45 }
      );
      if (seq !== bellSeqRef.current || !isMountedRef.current || getActiveAudioChannel() !== null) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        return;
      }
      bellRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.setOnPlaybackStatusUpdate(null);
          if (bellRef.current === sound) {
            bellRef.current = null;
          }
          void sound.unloadAsync().catch(() => {});
        } else if (!status.isLoaded && status.error) {
          sound.setOnPlaybackStatusUpdate(null);
          if (bellRef.current === sound) {
            bellRef.current = null;
          }
          void sound.unloadAsync().catch(() => {});
        }
      });
    } catch {
      // ignore audio unavailable
    }
  };

  const nextSession = getNextCollectiveSession(now);
  const remainH = Math.floor(nextSession.remainMinutes / 60);
  const remainM = nextSession.remainMinutes % 60;
  const safeOnlineCount = safeNonNegInt(onlineCount);
  const safeBow = safeNonNegInt(silentRoomTodayCounts?.bow ?? silentRoomCounts?.bow);
  const safeLamp = safeNonNegInt(silentRoomTodayCounts?.lamp ?? silentRoomCounts?.lamp);
  const safeBell = safeNonNegInt(silentRoomTodayCounts?.bell ?? silentRoomCounts?.bell);
  const todayTotal = safeBow + safeLamp + safeBell;

  const lamps = useMemo(() => {
    const count = Math.max(5, Math.min(18, safeOnlineCount || safeOnlineUsers.length || 5));
    return Array.from({ length: count }).map((_, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      const rx = 28 + (idx % 3) * 14;
      const ry = 18 + ((idx + 1) % 3) * 10;
      const cx = 140 + Math.cos(angle) * rx * 1.45;
      const cy = 54 + Math.sin(angle) * ry;
      const user = safeOnlineUsers[idx];
      return { key: `${user?.id || 'lamp'}_${idx}`, cx, cy, isLive: idx < safeOnlineCount };
    });
  }, [safeOnlineCount, safeOnlineUsers]);

  const triggerGesture = (gesture: SilentGestureType, labelZh: string, labelHant: string, labelEn: string) => {
    Haptics.impactAsync(
      gesture === 'bell' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
    ).catch(() => {});
    playRipple();
    const nowMs = Date.now();
    if (nowMs - lastGestureAtRef.current < 600) return;
    lastGestureAtRef.current = nowMs;
    if (gesture === 'bell' && !getActiveAudioChannel()) {
      void playBellSound();
    }
    sendSilentGesture(gesture);
    setLastGestureHint(
      isHant
        ? `已${labelHant} · 與同修共鳴`
        : isZh
        ? `已${labelZh} · 与同修共鸣`
        : txf(language, "{0} sent", tx(language, labelEn))
    );
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = setTimeout(() => {
      hintTimerRef.current = null;
      if (isMountedRef.current) {
        setLastGestureHint('');
      }
    }, 4500);
  };

  const latestEvent = safeRecentGestures[0];
  const latestActor = latestEvent
    ? resolvePractitionerName(latestEvent.nickname, latestEvent.userId, language)
    : '';

  return (
    <View style={[styles.container, { backgroundColor: '#162420', borderColor: '#2B3E37' }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text accessibilityRole="header" style={styles.title}>
            {isHant ? '無言同頻共修' : isZh ? '无言同频共修' : tx(language, "Silent Practice Pool")}
          </Text>
          <Text style={styles.subTitle}>
            {isHant
              ? `${Math.max(1, safeOnlineCount)} 位在線 · 今日共鳴 ${todayTotal} 次 · 下場${nextSession.zhHant} ${remainH}h${String(remainM).padStart(2, '0')}m`
              : isZh
              ? `${Math.max(1, safeOnlineCount)} 位在线 · 今日共鸣 ${todayTotal} 次 · 下场${nextSession.zh} ${remainH}h${String(remainM).padStart(2, '0')}m`
              : txf(language, "{0} online · {1} today · Next {2} in {3}h {4}m", Math.max(1, safeOnlineCount), todayTotal, tx(language, nextSession.en), remainH, remainM)}
          </Text>
        </View>
      </View>

      <View
        style={styles.pondWrapper}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.rippleRing,
            {
              opacity: rippleOpacity,
              transform: [{ scale: rippleScale }],
            },
          ]}
        />
        <Animated.View style={[styles.pondCanvas, { opacity: pulseAnim }]}>
          <Svg width="100%" height={108} viewBox="0 0 280 108" accessible={false} importantForAccessibility="no-hide-descendants">
            <Path d="M25 86 Q140 72 255 86" stroke="#2F594C" strokeWidth={1.2} fill="none" />
            <Path d="M55 96 Q140 85 225 96" stroke="#26473D" strokeWidth={1} fill="none" />
            {lamps.map((lamp) => (
              <React.Fragment key={lamp.key}>
                <Circle
                  cx={lamp.cx}
                  cy={lamp.cy}
                  r={lamp.isLive ? 7 : 4.5}
                  fill={lamp.isLive ? '#F2C14E33' : '#73BC9E22'}
                />
                <Circle
                  cx={lamp.cx}
                  cy={lamp.cy}
                  r={lamp.isLive ? 3 : 2}
                  fill={lamp.isLive ? '#F6D167' : '#8AD0B4'}
                />
              </React.Fragment>
            ))}
          </Svg>
        </Animated.View>
      </View>

      <View style={styles.gesturesRow}>
        <TouchableOpacity
          activeOpacity={0.78}
          accessibilityRole="button"
          accessibilityLabel={`${isHant ? '合十' : isZh ? '合十' : tx(language, 'Bow')}, ${safeBow}`}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          style={styles.gestureBtn}
          onPress={() => triggerGesture('bow', '合十致意', '合十致意', 'Bow')}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.gestureText}>🙏 {isZh ? '合十' : tx(language, "Bow")} · {safeBow}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.78}
          accessibilityRole="button"
          accessibilityLabel={`${isHant ? '點燈' : isZh ? '点灯' : tx(language, 'Lamp')}, ${safeLamp}`}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          style={styles.gestureBtn}
          onPress={() => triggerGesture('lamp', '点一盏灯', '點一盞燈', 'Lamp')}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.gestureText}>🏮 {isHant ? '點燈' : isZh ? '点灯' : tx(language, "Lamp")} · {safeLamp}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.78}
          accessibilityRole="button"
          accessibilityLabel={`${isHant ? '敲磬' : isZh ? '敲磬' : tx(language, 'Bell')}, ${safeBell}`}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          style={styles.gestureBtn}
          onPress={() => triggerGesture('bell', '轻敲一磬', '輕敲一磬', 'Bell')}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.gestureText}>🔔 {isZh ? '敲磬' : tx(language, "Bell")} · {safeBell}</Text>
        </TouchableOpacity>
      </View>

      {(lastGestureHint || latestEvent) && (
        <Text
          accessibilityLiveRegion="polite"
          numberOfLines={2}
          style={[styles.hintText, { color: '#A8DFC6', fontVariant: ['tabular-nums'] }]}
        >
          {lastGestureHint ||
            (latestEvent
              ? isHant
                ? `${latestActor} 剛剛點亮一份善意`
                : isZh
                ? `${latestActor} 刚刚点亮一份善意`
                : txf(language, "{0} shared a quiet gesture", latestActor)
              : '')}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: rs(18),
    borderWidth: 1,
    padding: rs(16),
    marginTop: vs(12),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: fs(16),
    fontWeight: '800',
    color: '#F3EFE4',
  },
  subTitle: {
    fontSize: fs(11.5),
    color: '#9CB3A8',
    marginTop: vs(2),
    fontVariant: ['tabular-nums'],
  },
  pondWrapper: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rippleRing: {
    position: 'absolute',
    width: rs(86),
    height: rs(86),
    borderRadius: rs(43),
    borderWidth: 1.5,
    borderColor: '#F6D167',
  },
  pondCanvas: {
    width: '100%',
    marginVertical: vs(8),
    alignItems: 'center',
  },
  gesturesRow: {
    flexDirection: 'row',
    gap: rs(8),
  },
  gestureBtn: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#233630',
    borderWidth: 1,
    borderColor: '#355047',
    borderRadius: rs(12),
    paddingHorizontal: rs(4),
    paddingVertical: vs(9),
    alignItems: 'center',
  },
  gestureText: {
    color: '#EAE5D7',
    fontSize: fs(12),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    marginTop: vs(8),
    fontSize: fs(11),
    textAlign: 'center',
  },
});
