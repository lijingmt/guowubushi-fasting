import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import { fs, rs, vs } from '../theme/responsive';

interface ErrorBoundaryColors {
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  primary: string;
  border: string;
}

interface AppErrorBoundaryProps {
  children: React.ReactNode;
  language?: Language;
  colors?: ErrorBoundaryColors;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  retryCount: number;
}

const DEFAULT_COLORS: ErrorBoundaryColors = {
  background: '#F6F2E9',
  card: '#FFFFFF',
  text: '#1F2A24',
  textSecondary: '#5D6B62',
  primary: '#2E7D32',
  border: '#E4DDD1',
};

/**
 * Top-level error boundary that catches unexpected runtime exceptions and lets the practitioner
 * recover into a calm theme- and locale-aware state without losing local practice records.
 */
export class AppErrorBoundary extends React.Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
    error: null,
    retryCount: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (__DEV__) {
      console.warn('AppErrorBoundary caught error:', error?.message, info?.componentStack);
    }
  }

  private handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    this.setState((prev) => ({ hasError: false, error: null, retryCount: prev.retryCount + 1 }));
  };

  render() {
    if (!this.state.hasError) {
      return <React.Fragment key={this.state.retryCount}>{this.props.children}</React.Fragment>;
    }

    const lang: Language = this.props.language || 'en';
    const c: ErrorBoundaryColors = { ...DEFAULT_COLORS, ...(this.props.colors || {}) };
    const langLower = String(lang || '').toLowerCase().replace(/_/g, '-');
    const isHant =
      !langLower.startsWith('zh-hans') &&
      (langLower === 'zh-hant' ||
        langLower.startsWith('zh-hant-') ||
        langLower.startsWith('zh-tw') ||
        langLower.startsWith('zh-hk') ||
        langLower.startsWith('zh-mo'));
    const isZh = !isHant && (langLower === 'zh' || langLower.startsWith('zh-'));

    const title = isHant
      ? '頁面暫時遇到一點波動'
      : isZh
      ? '页面暂时遇到一点波动'
      : tx(lang, 'Something paused unexpectedly');
    const message = isHant
      ? '您的本地修行與打坐數據完全安全，點擊下方即可平靜恢復。'
      : isZh
      ? '您的本地修行与打坐数据完全安全，点击下方即可平静恢复。'
      : tx(lang, 'Your local fasting & meditation records are safe. Tap below to resume calmly.');
    const buttonLabel = isHant
      ? '平靜恢復'
      : isZh
      ? '平静恢复'
      : tx(lang, 'Resume Calmly');

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: 56,
          paddingBottom: 40,
          paddingHorizontal: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={[
            styles.card,
            { backgroundColor: c.card, borderColor: c.border, maxWidth: 480, width: '100%' },
          ]}
        >
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={styles.emblem}
          >
            🪷
          </Text>
          <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{title}</Text>
          <Text style={[styles.message, { color: c.textSecondary }]}>{message}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={buttonLabel}
            activeOpacity={0.82}
            onPress={this.handleReset}
            style={[styles.button, { backgroundColor: c.primary }]}
          >
            <Text style={styles.buttonText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{buttonLabel}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rs(24),
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: rs(20),
    borderWidth: 1,
    paddingVertical: vs(28),
    paddingHorizontal: rs(22),
    alignItems: 'center',
  },
  emblem: {
    fontSize: fs(42),
    marginBottom: vs(12),
  },
  title: {
    fontSize: fs(18),
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: vs(10),
  },
  message: {
    fontSize: fs(14),
    lineHeight: fs(21),
    textAlign: 'center',
    marginBottom: vs(20),
  },
  button: {
    maxWidth: '100%',
    paddingVertical: vs(12),
    paddingHorizontal: rs(28),
    borderRadius: rs(14),
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: fs(15),
    fontWeight: '700',
  },
});
