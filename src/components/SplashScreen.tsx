import React, { useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, Animated, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocales } from 'expo-localization';
import { resolveDeviceLocale, type DeviceLocaleInput } from '../utils/locale';
import { tx } from '../i18n/uiPhrasebook';
import { rs, useResponsiveLayout } from '../theme/responsive';

function detectSplashLocale() {
  try {
    return resolveDeviceLocale(getLocales() as readonly DeviceLocaleInput[]);
  } catch {
    return resolveDeviceLocale(null);
  }
}

export const SplashScreen: React.FC<{ onFinished: () => void }> = React.memo(({ onFinished }) => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const logoWidth = Math.min(280, Math.max(180, Math.round(rl.width * 0.72)));
  const logoHeight = Math.round(logoWidth * (100 / 280));
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const didFinishRef = useRef(false);
  const { language } = detectSplashLocale();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');

  const finishOnce = useCallback(() => {
    if (didFinishRef.current) return;
    didFinishRef.current = true;
    onFinishedRef.current();
  }, []);

  useEffect(() => {
    // Fade in animation
    const anim = Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    });
    anim.start();

    // Auto finish after 1.1 seconds without resetting on parent re-renders
    const timer = setTimeout(finishOnce, 1100);

    return () => {
      anim.stop();
      clearTimeout(timer);
    };
  }, [fadeAnim, finishOnce]);

  return (
    <TouchableOpacity
      activeOpacity={1}
      accessibilityRole="button"
      accessibilityLabel={isHant ? '進入應用' : isZh ? '进入应用' : tx(language, 'Enter NoonFast')}
      onPress={finishOnce}
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <StatusBar style="light" />
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <Image
          accessible={false}
          accessibilityIgnoresInvertColors
          source={require('../../assets/brand_logo.jpg')}
          style={[styles.logo, { width: logoWidth, height: logoHeight }]}
          resizeMode="contain"
        />
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.title}>
          {isHant ? '過午不食' : isZh ? '过午不食' : 'NoonFast'}
        </Text>
        {!isZh && (
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.subtitle}>
            {isEs ? 'Ayuno Circadiano Zen' : tx(language, 'Circadian Zen')}
          </Text>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: rs(20),
  },
  logo: {
    width: 280,
    height: 100,
    marginBottom: 30,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    letterSpacing: 4,
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 16,
    color: '#AAAAAA',
    marginTop: 8,
    letterSpacing: 2,
  },
});
