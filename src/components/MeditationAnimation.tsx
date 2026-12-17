import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useReduceMotion } from '../hooks/useReduceMotion';

interface MeditationAnimationProps {
  soundType: 'rain' | 'ocean' | 'insects' | 'birds';
  color?: string;
}

const RAIN_INDICES = Array.from({ length: 20 }, (_, i) => i);
const WAVE_INDICES = Array.from({ length: 5 }, (_, i) => i);
const FIREFLY_INDICES = Array.from({ length: 15 }, (_, i) => i);

// 雨滴动画组件
const RainDrop = React.memo(({ index, color, screenHeight }: { index: number; color?: string; screenHeight: number }) => {
  const translateY = useSharedValue(-50);
  const opacity = useSharedValue(0);
  const dropHeight = useMemo(() => 20 + Math.random() * 15, []);

  useEffect(() => {
    const delay = index * 200;
    const duration = 1000 + Math.random() * 500;

    const timer = setTimeout(() => {
      translateY.value = -50;
      opacity.value = withTiming(1, { duration: 300 });
      translateY.value = withRepeat(
        withTiming(Math.max(400, Number.isFinite(screenHeight) ? screenHeight : 800) + 50, {
          duration,
          easing: Easing.linear,
        }),
        -1,
        false
      );
    }, delay);

    return () => {
      clearTimeout(timer);
      cancelAnimation(opacity);
      cancelAnimation(translateY);
    };
  }, [index, opacity, screenHeight, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.rainDrop,
        {
          left: `${10 + (index * 7) % 80}%`,
          width: 2,
          height: dropHeight,
          backgroundColor: color || 'rgba(150, 200, 255, 0.6)',
        },
        animatedStyle,
      ]}
    />
  );
});

// 海浪动画组件
const OceanWave = React.memo(({ index, color }: { index: number; color?: string }) => {
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    const duration = 2000 + index * 300;

    translateY.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(10, { duration: duration / 2, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    scale.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.98, { duration: duration / 2, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(translateY);
      cancelAnimation(scale);
    };
  }, [index, scale, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.wave,
        {
          backgroundColor: color || 'rgba(102, 126, 234, 0.15)',
          bottom: 50 + index * 30,
        },
        animatedStyle,
      ]}
    />
  );
});

// 萤火虫动画组件（虫鸣）
const Firefly = React.memo(({ index, screenWidth }: { index: number; screenWidth: number }) => {
  const safeWidth = Math.max(120, Number.isFinite(screenWidth) ? screenWidth : 375);
  const x = useSharedValue(16 + Math.random() * (safeWidth - 32));
  const y = useSharedValue(100 + Math.random() * 200);
  const opacity = useSharedValue(0.3);
  const scale = useSharedValue(0.5);

  useEffect(() => {
    const moveDuration = 3000 + Math.random() * 2000;
    const glowDuration = 1500 + Math.random() * 1000;

    // 移动动画
    x.value = withRepeat(
      withSequence(
        withTiming(16 + Math.random() * (safeWidth - 32), { duration: moveDuration, easing: Easing.inOut(Easing.ease) }),
        withTiming(16 + Math.random() * (safeWidth - 32), { duration: moveDuration, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    y.value = withRepeat(
      withSequence(
        withTiming(100 + Math.random() * 200, { duration: moveDuration, easing: Easing.inOut(Easing.ease) }),
        withTiming(100 + Math.random() * 200, { duration: moveDuration, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    // 闪烁动画
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: glowDuration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.2, { duration: glowDuration / 2, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    scale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: glowDuration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.5, { duration: glowDuration / 2, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(x);
      cancelAnimation(y);
      cancelAnimation(opacity);
      cancelAnimation(scale);
    };
  }, [opacity, scale, screenWidth, x, y]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.firefly,
        animatedStyle,
      ]}
    />
  );
});

export const MeditationAnimation: React.FC<MeditationAnimationProps> = React.memo(({ soundType, color }) => {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 390;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 844;

  if (reduceMotion) {
    return null;
  }

  if (soundType === 'rain') {
    return (
      <View
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={styles.container}
      >
        {RAIN_INDICES.map((i) => (
          <RainDrop key={i} index={i} color={color} screenHeight={safeHeight} />
        ))}
      </View>
    );
  }

  if (soundType === 'ocean') {
    return (
      <View
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={styles.container}
      >
        {WAVE_INDICES.map((i) => (
          <OceanWave key={i} index={i} color={color} />
        ))}
      </View>
    );
  }

  if (soundType === 'insects') {
    return (
      <View
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={styles.container}
      >
        {FIREFLY_INDICES.map((i) => (
          <Firefly key={i} index={i} screenWidth={safeWidth} />
        ))}
      </View>
    );
  }

  // 鸟鸣 - 无动画，只播放声音
  if (soundType === 'birds') {
    return null;
  }

  return null;
});

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  rainDrop: {
    position: 'absolute',
    backgroundColor: 'rgba(150, 200, 255, 0.6)',
    borderRadius: 1,
  },
  wave: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 80,
    borderRadius: 100,
  },
  firefly: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFD700',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 4,
  },
});
