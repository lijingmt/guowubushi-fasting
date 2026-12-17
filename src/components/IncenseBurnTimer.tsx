import React, { useEffect, useId, useRef, useState } from 'react';
import { Animated, Easing, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useReduceMotion } from '../hooks/useReduceMotion';

interface IncenseBurnTimerProps {
  totalSeconds: number;
  timeLeft: number;
  isRunning: boolean;
  colors: Colors;
  isZh: boolean;
}

/**
 * 独创「一炷沉香」无字极简禅钟：
 * 隐去压迫性数字倒计时，以随时间燃尽的沉香与袅袅轻烟进入“忘时”心流；轻触香炉才浮现柔和余时。
 */
export const IncenseBurnTimer: React.FC<IncenseBurnTimerProps> = React.memo(({
  totalSeconds,
  timeLeft,
  isRunning,
  colors,
  isZh,
}) => {
  const { language } = useApp();
  const reduceMotion = useReduceMotion();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const rawIncenseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const censerGradId = `censerGrad_${rawIncenseId}`;
  const stickGradId = `stickGrad_${rawIncenseId}`;
  const [peekTime, setPeekTime] = useState(false);
  const smokeAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.6)).current;
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    if (!isRunning) {
      smokeAnim.setValue(0);
      glowAnim.setValue(0.6);
      return;
    }
    if (reduceMotion) {
      smokeAnim.setValue(0);
      glowAnim.setValue(0.85);
      return;
    }
    const smokeLoop = Animated.loop(
      Animated.timing(smokeAnim, {
        toValue: 1,
        duration: 4200,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      })
    );
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.45, duration: 1500, useNativeDriver: true }),
      ])
    );
    smokeLoop.start();
    glowLoop.start();
    return () => {
      smokeLoop.stop();
      glowLoop.stop();
    };
  }, [glowAnim, isRunning, reduceMotion, smokeAnim]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }
    };
  }, []);

  const safePrimary = typeof colors?.primary === 'string' && colors.primary.startsWith('#') ? colors.primary : '#2E7D32';
  const safeTotal = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  const safeTimeLeft = Number.isFinite(timeLeft) && timeLeft >= 0 ? Math.floor(timeLeft) : 0;
  const progress =
    safeTotal > 0
      ? Math.max(0, Math.min(1, (safeTotal - safeTimeLeft) / safeTotal))
      : 0;
  const trueRemainingRatio = Math.max(0, Math.min(1, 1 - progress));
  const visualRemainingRatio = Math.max(0.06, trueRemainingRatio);
  const fullHeight = 108;
  const stickHeight = Math.round(fullHeight * visualRemainingRatio);
  const tipY = 148 - stickHeight;

  const mins = Math.floor(safeTimeLeft / 60);
  const secs = safeTimeLeft % 60;

  const smokeTranslateY = smokeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -24],
  });
  const smokeTranslateX = smokeAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [-3, 5, -2],
  });

  const idleLabel = isHant
    ? '一炷沉香 · 輕觸爐身窺餘時'
    : isZh
    ? '一炷沉香 · 轻触炉身窥余时'
    : tx(language, "Incense Mode · Tap censer to peek");
  const peekLabel = isHant
    ? `尚餘香火 ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} · ${Math.round(trueRemainingRatio * 100)}%`
    : isZh
    ? `尚余香火 ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} · ${Math.round(trueRemainingRatio * 100)}%`
    : txf(language, "{0}:{1} remaining", String(mins).padStart(2, '0'), String(secs).padStart(2, '0'));

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={peekTime ? `${idleLabel}, ${peekLabel}` : idleLabel}
      activeOpacity={0.9}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        setPeekTime(true);
        if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = setTimeout(() => {
          hideTimeoutRef.current = null;
          if (isMountedRef.current) {
            setPeekTime(false);
          }
        }, 3200);
      }}
      style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: vs(6) }}
    >
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{ width: rs(160), height: rs(192), alignItems: 'center', justifyContent: 'center' }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            top: Math.max(6, tipY - 46),
            opacity: isRunning ? 0.72 : 0.25,
            transform: [{ translateY: smokeTranslateY }, { translateX: smokeTranslateX }],
          }}
        >
          <Svg width={44} height={54} viewBox="0 0 44 54" accessible={false} importantForAccessibility="no-hide-descendants">
            <Path
              d="M22 50 C14 38, 30 28, 20 14 C16 8, 24 4, 22 0"
              stroke={colors?.textLight || '#8C8478'}
              strokeWidth={1.8}
              strokeLinecap="round"
              fill="none"
              opacity={0.65}
            />
            <Path
              d="M25 52 C32 42, 18 30, 26 18"
              stroke={safePrimary}
              strokeWidth={1.1}
              strokeLinecap="round"
              fill="none"
              opacity={0.4}
            />
          </Svg>
        </Animated.View>

        <Svg width={160} height={192} viewBox="0 0 160 192" accessible={false} importantForAccessibility="no-hide-descendants">
          <Defs>
            <LinearGradient id={censerGradId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={safePrimary} stopOpacity="0.92" />
              <Stop offset="100%" stopColor="#1B3C32" stopOpacity="1" />
            </LinearGradient>
            <LinearGradient id={stickGradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#8E6C48" stopOpacity="1" />
              <Stop offset="100%" stopColor="#5D4226" stopOpacity="1" />
            </LinearGradient>
          </Defs>

          {/* Subtle Song porcelain halo */}
          <Circle cx={80} cy={96} r={74} stroke={safeHexAlpha(safePrimary, '24', '#2E7D32')} strokeWidth={1.2} fill="none" />

          {/* Remaining agarwood incense stick */}
          <Rect x={77.5} y={tipY} width={5} height={stickHeight} rx={2.5} fill={`url(#${stickGradId})`} />

          {/* Glowing ember tip */}
          {isRunning && (
            <>
              <Circle cx={80} cy={tipY} r={5} fill="#E05A2B" opacity={0.35} />
              <Circle cx={80} cy={tipY} r={2.6} fill="#FF9642" />
            </>
          )}

          {/* Celadon incense burner */}
          <Ellipse cx={80} cy={150} rx={28} ry={7} fill="#E4DCD0" stroke={safeHexAlpha(safePrimary, '55', '#2E7D32')} strokeWidth={1.2} />
          <Path
            d="M48 150 Q52 178 80 180 Q108 178 112 150 Z"
            fill={`url(#${censerGradId})`}
          />
          <Ellipse cx={80} cy={180} rx={18} ry={3.5} fill="#142C24" opacity={0.45} />
        </Svg>

        {isRunning && (
          <Animated.View
            style={{
              position: 'absolute',
              top: tipY - 4,
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: '#FF8A3D',
              opacity: glowAnim,
            }}
          />
        )}
      </View>

      <Text
        numberOfLines={2}
        maxFontSizeMultiplier={1.25}
        style={{
          fontSize: fs(12),
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
          color: colors.textSecondary,
          marginTop: vs(2),
          textAlign: 'center',
          paddingHorizontal: rs(12),
        }}
      >
        {peekTime ? peekLabel : idleLabel}
      </Text>
    </TouchableOpacity>
  );
});
