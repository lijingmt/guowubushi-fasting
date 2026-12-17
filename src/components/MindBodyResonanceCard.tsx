import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import type { Language } from '../i18n/translations';
import type { DailyCheckIn, FastingSession, PracticeRecord, WellnessRecord } from '../types';
import type { LocalHealthSignalSnapshot } from '../utils/localHealthAdvisor';
import { buildMindBodyResonance } from '../utils/mindBodyResonance';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { tx } from '../i18n/uiPhrasebook';

interface MindBodyResonanceCardProps {
  fastingSessions: readonly FastingSession[];
  practiceRecords: readonly PracticeRecord[];
  checkInRecords: readonly DailyCheckIn[];
  wellnessRecords: readonly WellnessRecord[];
  healthMetrics?: LocalHealthSignalSnapshot | null;
  colors: Colors;
  language: Language;
  isDarkMode?: boolean;
}

export const MindBodyResonanceCard: React.FC<MindBodyResonanceCardProps> = React.memo(({
  fastingSessions,
  practiceRecords,
  checkInRecords,
  wellnessRecords,
  healthMetrics,
  colors,
  language,
  isDarkMode,
}) => {
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isDark = isDarkMode ?? /^#[0-3]/i.test(colors?.card || '');
  const clampScore = (n: number): number =>
    Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0;

  const report = useMemo(() => {
    const built = buildMindBodyResonance({
      fastingSessions,
      practiceRecords,
      checkInRecords,
      wellnessRecords,
      healthMetrics,
      language,
    });
    return {
      ...built,
      overallResonanceScore: clampScore(built.overallResonanceScore),
    };
  }, [fastingSessions, practiceRecords, checkInRecords, wellnessRecords, healthMetrics, language]);

  const pillars = [
    { label: isHant ? '天 · 斷食' : isZh ? '天 · 断食' : tx(language, "Fast"), val: clampScore(report.heavenFastingScore), color: isDark ? '#5FD4A6' : '#265947' },
    { label: isHant ? '地 · 身基' : isZh ? '地 · 身基' : tx(language, "Body"), val: clampScore(report.earthBodyScore), color: isDark ? '#78B8CC' : '#3B6D7C' },
    { label: isHant ? '人 · 心定' : isZh ? '人 · 心定' : tx(language, "Mind"), val: clampScore(report.humanMindScore), color: isDark ? '#EAB85E' : '#A86F1E' },
  ];

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderColor: safeHexAlpha(colors.primary, '38'),
        borderWidth: 1,
        borderRadius: rs(16),
        padding: rs(14),
        marginBottom: vs(12),
        gap: vs(8),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) }}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          style={{ fontSize: fs(14.5), fontWeight: '800', color: colors.text, flex: 1, minWidth: 0 }}
        >
          {isHant ? '🪞 身心三才共振鏡' : isZh ? '🪞 身心三才共振镜' : tx(language, "🪞 Mind-Body Resonance Mirror")}
        </Text>
        <View
          style={{
            flexShrink: 0,
            paddingHorizontal: rs(9),
            paddingVertical: vs(3),
            borderRadius: rs(999),
            backgroundColor: safeHexAlpha(colors.primary, '16'),
          }}
        >
          <Text style={{ fontSize: fs(12), fontWeight: '900', color: colors.primary, fontVariant: ['tabular-nums'] }}>
            {isZh ? `${report.overallResonanceScore} 分` : `${report.overallResonanceScore}/100`}
          </Text>
        </View>
      </View>

      <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.primary }}>
        {report.insightHeadline}
      </Text>
      <Text style={{ fontSize: fs(12), lineHeight: fs(18), color: colors.textSecondary }}>
        {report.insightDetail}
      </Text>

      <View style={{ flexDirection: 'row', gap: rs(8) }}>
        {pillars.map((p) => (
          <View
            key={p.label}
            accessible
            accessibilityLabel={`${p.label}: ${p.val}`}
            style={{
              flex: 1,
              minWidth: 0,
              borderRadius: rs(10),
              backgroundColor: colors.backgroundSecondary,
              padding: rs(8),
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: fs(15), fontWeight: '900', color: p.color, fontVariant: ['tabular-nums'] }}>{p.val}</Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{ fontSize: fs(10.5), fontWeight: '600', color: colors.textSecondary, marginTop: vs(2) }}
            >
              {p.label}
            </Text>
          </View>
        ))}
      </View>

      <Text style={{ fontSize: fs(10.5), color: colors.textLight }}>{report.privacyNote}</Text>
    </View>
  );
});
