import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { responsiveSize, layout } from '../theme/responsive';

interface StatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon?: string;
  colors?: readonly [string, string, ...string[]];
  size?: 'small' | 'medium' | 'large';
}

const DEFAULT_STAT_COLORS = ['#6C63FF', '#4CAF50'] as const;
const STAT_CARD_SIZING = {
  small: {
    icon: responsiveSize.fontSize.lg,
    title: responsiveSize.fontSize.sm,
    value: responsiveSize.fontSize['2xl'],
    unit: responsiveSize.fontSize.sm,
    padding: responsiveSize.spacing.md,
  },
  medium: {
    icon: responsiveSize.fontSize.xl,
    title: responsiveSize.fontSize.base,
    value: responsiveSize.fontSize['3xl'],
    unit: responsiveSize.fontSize.base,
    padding: layout.cardPadding,
  },
  large: {
    icon: responsiveSize.fontSize['3xl'],
    title: responsiveSize.fontSize.base,
    value: responsiveSize.fontSize['4xl'],
    unit: responsiveSize.fontSize.base,
    padding: responsiveSize.spacing.xl,
  },
} as const;

export const StatCard: React.FC<StatCardProps> = React.memo(({
  title,
  value,
  unit,
  icon = '📊',
  colors = DEFAULT_STAT_COLORS,
  size = 'medium',
}) => {
  const sizing = STAT_CARD_SIZING[size] || STAT_CARD_SIZING.medium;
  const displayValue =
    typeof value === 'number'
      ? Number.isFinite(value)
        ? value
        : '--'
      : value ?? '--';

  return (
    <LinearGradient
      colors={colors}
      accessible
      accessibilityLabel={`${title} ${displayValue}${unit ? ` ${unit}` : ''}`}
      style={[
        styles.container,
        { padding: sizing.padding, borderRadius: responsiveSize.borderRadius.lg }
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no"
        maxFontSizeMultiplier={1.2}
        style={[styles.icon, { fontSize: sizing.icon, marginBottom: responsiveSize.spacing.sm }]}
      >
        {icon}
      </Text>
      <Text
        numberOfLines={2}
        maxFontSizeMultiplier={1.3}
        style={[styles.title, { fontSize: sizing.title, marginBottom: responsiveSize.spacing.xs }]}
      >
        {title}
      </Text>
      <View style={styles.valueRow}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          maxFontSizeMultiplier={1.2}
          style={[styles.value, { fontSize: sizing.value }]}
        >
          {displayValue}
        </Text>
        {unit && (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={[styles.unit, { fontSize: sizing.unit, marginLeft: responsiveSize.spacing.xs }]}
          >
            {unit}
          </Text>
        )}
      </View>
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: responsiveSize.spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  icon: {
    textAlign: 'center',
  },
  title: {
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  value: {
    fontWeight: 'bold',
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  unit: {
    color: 'rgba(255, 255, 255, 0.92)',
    flexShrink: 1,
  },
});
