import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { buildDailyCoachInsight, type CoachActionType } from '../utils/rhythmCoach';
import { getLocalDateString } from '../utils/date';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';

interface RhythmCoachCardProps {
  onAction: (actionType: CoachActionType) => void;
}

export const RhythmCoachCard: React.FC<RhythmCoachCardProps> = React.memo(({ onAction }) => {
  const { colors, language, stats, wellnessRecords, cravingEvents, settings, vitalityStats, healthMetrics } = useApp();

  const safePrimary = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#265947';
  const [timeBucket, setTimeBucket] = useState(() => {
    const d = new Date();
    return `${getLocalDateString(d)}_${d.getHours()}`;
  });
  useForegroundInterval(() => {
    const d = new Date();
    const next = `${getLocalDateString(d)}_${d.getHours()}`;
    setTimeBucket((prev) => (prev === next ? prev : next));
  }, 60000);

  const insight = useMemo(
    () =>
      buildDailyCoachInsight({
        stats,
        wellnessRecords,
        cravingEvents,
        settings,
        healthMetrics,
        vitalityTodayCount:
          Number.isFinite(vitalityStats?.todayCount) && (vitalityStats?.todayCount ?? 0) >= 0
            ? Math.floor(vitalityStats?.todayCount ?? 0)
            : 0,
        now: new Date(),
        language,
      }),
    [stats, wellnessRecords, cravingEvents, settings, healthMetrics, vitalityStats?.todayCount, language, timeBucket]
  );

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: safeHexAlpha(safePrimary, '36'),
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.badgePill, { backgroundColor: safeHexAlpha(safePrimary, '14') }]}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.badgeText, { color: colors.primary }]}>
            {insight.icon} {insight.badge}
          </Text>
        </View>
      </View>

      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]} numberOfLines={2}>
        {insight.title}
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]} numberOfLines={3}>
        {insight.body}
      </Text>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={insight.actionLabel}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        style={[styles.actionBtn, { borderColor: safeHexAlpha(safePrimary, '55'), backgroundColor: safeHexAlpha(safePrimary, '10') }]}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          onAction(insight.actionType);
        }}
        activeOpacity={0.82}
      >
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.actionBtnText, { color: colors.primary }]}>{insight.actionLabel} ›</Text>
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(18),
    borderWidth: 1,
    padding: rs(16),
    marginBottom: vs(14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: vs(8),
  },
  badgePill: {
    maxWidth: '100%',
    borderRadius: rs(999),
    paddingHorizontal: rs(10),
    paddingVertical: vs(4),
  },
  badgeText: {
    fontSize: fs(11),
    fontWeight: '800',
  },
  title: {
    fontSize: fs(15),
    fontWeight: '800',
    marginBottom: vs(5),
    lineHeight: fs(21),
  },
  body: {
    fontSize: fs(12.5),
    lineHeight: fs(18),
    marginBottom: vs(12),
  },
  actionBtn: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(12),
    paddingVertical: vs(7),
  },
  actionBtnText: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
});
