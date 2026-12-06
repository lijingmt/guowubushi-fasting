import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import type { Language } from '../i18n/translations';
import type { DailyCheckIn, FastingSession, PracticeRecord, WellnessRecord } from '../types';
import type { LocalHealthSignalSnapshot } from '../utils/localHealthAdvisor';
import { buildMindBodyResonance } from '../utils/mindBodyResonance';
import { fs, rs, vs } from '../theme/responsive';
import { tx } from '../i18n/uiPhrasebook';

interface MindBodyResonanceCardProps {
  fastingSessions: readonly FastingSession[];
  practiceRecords: readonly PracticeRecord[];
  checkInRecords: readonly DailyCheckIn[];
  wellnessRecords: readonly WellnessRecord[];
  healthMetrics?: LocalHealthSignalSnapshot | null;
  colors: any;
  language: Language;
}

export const MindBodyResonanceCard: React.FC<MindBodyResonanceCardProps> = ({
  fastingSessions,
  practiceRecords,
  checkInRecords,
  wellnessRecords,
  healthMetrics,
  colors,
  language,
}) => {
  const isZh = language === 'zh' || language === 'zh-Hant';
  const report = useMemo(
    () =>
      buildMindBodyResonance({
        fastingSessions,
        practiceRecords,
        checkInRecords,
        wellnessRecords,
        healthMetrics,
        language,
      }),
    [fastingSessions, practiceRecords, checkInRecords, wellnessRecords, healthMetrics, language]
  );

  const pillars = [
    { label: isZh ? '天 · 断食' : tx(language, "Fast"), val: report.heavenFastingScore, color: '#265947' },
    { label: isZh ? '地 · 身基' : tx(language, "Body"), val: report.earthBodyScore, color: '#4B7B8A' },
    { label: isZh ? '人 · 心定' : tx(language, "Mind"), val: report.humanMindScore, color: '#B07B28' },
  ];

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderColor: colors.primary + '38',
        borderWidth: 1,
        borderRadius: rs(16),
        padding: rs(14),
        marginBottom: vs(12),
        gap: vs(8),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) }}>
        <Text style={{ fontSize: fs(14.5), fontWeight: '800', color: colors.text, flex: 1 }}>
          {isZh ? '🪞 身心三才共振镜' : tx(language, "🪞 Mind-Body Resonance Mirror")}
        </Text>
        <View
          style={{
            paddingHorizontal: rs(9),
            paddingVertical: vs(3),
            borderRadius: rs(999),
            backgroundColor: colors.primary + '16',
          }}
        >
          <Text style={{ fontSize: fs(12), fontWeight: '900', color: colors.primary }}>
            {`${report.overallResonanceScore} 分`}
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
            style={{
              flex: 1,
              borderRadius: rs(10),
              backgroundColor: colors.backgroundSecondary,
              padding: rs(8),
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: fs(15), fontWeight: '900', color: p.color }}>{p.val}</Text>
            <Text style={{ fontSize: fs(10.5), fontWeight: '600', color: colors.textSecondary, marginTop: vs(2) }}>
              {p.label}
            </Text>
          </View>
        ))}
      </View>

      <Text style={{ fontSize: fs(10.5), color: colors.textLight }}>{report.privacyNote}</Text>
    </View>
  );
};
