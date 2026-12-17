import React, { useMemo, useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, {
  Circle as SvgCircle,
  Defs,
  Line as SvgLine,
  LinearGradient as SvgLinearGradient,
  Path as SvgPath,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import type { PracticeRecord } from '../types';
import {
  buildMeditationAnalytics,
  buildSmoothCurvePaths,
  getMeditationAnalyticsCopy,
} from '../utils/meditationAnalytics';
import {
  formatMeditationDurationParts,
  getMeditationRankBadge,
} from '../utils/meditationShareFormat';
import { fs, rs, vs } from '../theme/responsive';

interface MeditationAnalyticsCardProps {
  practiceRecords: PracticeRecord[];
  totalMinutes: number;
  sessionCount: number;
  longestSession: number;
  language: string;
  colors: any;
  practitionerBadge?: string | null;
  onOpenShare: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

const CHART_WIDTH = 300;
const CHART_HEIGHT = 104;

/**
 * 东方禅意「打坐分析与行程」卡片：
 * 1) 累计时间与连续打卡指标  2) 7日/14日平滑频率曲线
 * 3) 打坐类型占比胶囊条      4) 近期静坐具体行程时间线
 */
export const MeditationAnalyticsCard: React.FC<MeditationAnalyticsCardProps> = ({
  practiceRecords,
  totalMinutes,
  sessionCount,
  longestSession,
  language,
  colors,
  practitionerBadge = null,
  onOpenShare,
  containerStyle,
}) => {
  const [windowDays, setWindowDays] = useState<7 | 14>(14);
  const copy = getMeditationAnalyticsCopy(language);
  const safeNonNeg = (n: number): number => (Number.isFinite(n) && n >= 0 ? n : 0);
  const safeHex = (hex: string): string => (/^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : '#265947');
  const primaryHex = safeHex(colors.primary);

  const analytics = useMemo(
    () =>
      buildMeditationAnalytics(practiceRecords, {
        windowDays,
        fallbackTotalMinutes: safeNonNeg(totalMinutes),
        fallbackSessionCount: safeNonNeg(sessionCount),
        fallbackLongestSession: safeNonNeg(longestSession),
        language,
        maxItinerary: 4,
      }),
    [practiceRecords, windowDays, totalMinutes, sessionCount, longestSession, language]
  );

  const { summary, typeBreakdown, frequencySeries, recentItinerary } = analytics;
  const totalCompact = formatMeditationDurationParts(summary.totalMinutes, language).compact;
  const todayCompact = formatMeditationDurationParts(summary.todayMinutes, language).compact;
  const longestCompact = formatMeditationDurationParts(summary.longestSession, language).compact;
  const peakCompact = formatMeditationDurationParts(summary.peakDayMinutes, language).compact;
  const rankBadge = getMeditationRankBadge(summary.totalMinutes, language);

  const curve = useMemo(
    () => buildSmoothCurvePaths(frequencySeries, CHART_WIDTH, CHART_HEIGHT, 12, 14, 22),
    [frequencySeries]
  );

  const firstTick = curve.coords[0];
  const midTick = curve.coords[Math.floor(curve.coords.length / 2)];
  const lastTick = curve.coords[curve.coords.length - 1];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        containerStyle,
      ]}
    >
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
            🪷 {copy.cardTitle}
          </Text>
          <View
            style={[
              styles.rankPill,
              {
                borderColor: primaryHex + '55',
                backgroundColor: primaryHex + '14',
              },
            ]}
          >
            <Text style={[styles.rankPillText, { color: colors.primary }]}>
              {rankBadge}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={copy.sharePill}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onOpenShare();
          }}
          style={[
            styles.sharePill,
            {
              borderColor: primaryHex + '55',
              backgroundColor: primaryHex + '14',
            },
          ]}
        >
          <Text style={[styles.sharePillText, { color: colors.primary }]}>
            📤 {copy.sharePill}
          </Text>
        </TouchableOpacity>
      </View>

      {practitionerBadge ? (
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[styles.practitionerLine, { color: colors.textSecondary }]}
        >
          {practitionerBadge}
        </Text>
      ) : null}

      {/* 1. 累计时间与核心KPI四栏 */}
      <View
        style={[
          styles.kpiStrip,
          { backgroundColor: colors.backgroundSecondary },
        ]}
      >
        <View style={styles.kpiCol}>
          <Text
            style={[styles.kpiVal, { color: colors.primary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {totalCompact}
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
            {copy.totalLabel}
          </Text>
        </View>

        <View style={[styles.kpiDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.kpiCol}>
          <Text
            style={[styles.kpiVal, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {todayCompact}
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
            {copy.todayLabel}
          </Text>
        </View>

        <View style={[styles.kpiDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.kpiCol}>
          <Text style={[styles.kpiVal, { color: colors.text }]}>
            {summary.currentStreakDays}
            <Text style={[styles.kpiUnit, { color: colors.textSecondary }]}>
              {copy.streakUnit}
            </Text>
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
            {copy.streakLabel}
          </Text>
        </View>

        <View style={[styles.kpiDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.kpiCol}>
          <Text style={[styles.kpiVal, { color: colors.text }]}>
            {summary.sessionCount}
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
            {copy.sessionsLabel}
          </Text>
          {summary.longestSession > 0 ? (
            <Text style={[styles.kpiSub, { color: colors.textLight }]}>
              {copy.longestPrefix} {longestCompact}
            </Text>
          ) : null}
        </View>
      </View>

      {/* 2. 静坐频率曲线 */}
      <View style={[styles.sectionBox, { borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            📈 {copy.curveTitle}
          </Text>
          <View
            accessibilityRole="tablist"
            style={[
              styles.windowSwitch,
              { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
            ]}
          >
            {([7, 14] as const).map((days) => {
              const active = windowDays === days;
              const tabLabel = days === 7 ? copy.window7 : copy.window14;
              return (
                <TouchableOpacity
                  key={days}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={tabLabel}
                  onPress={() => {
                    if (windowDays === days) return;
                    Haptics.selectionAsync().catch(() => {});
                    setWindowDays(days);
                  }}
                  style={[
                    styles.windowBtn,
                    active && { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.windowBtnText,
                      { color: active ? '#fff' : colors.textSecondary },
                    ]}
                  >
                    {days === 7 ? copy.window7 : copy.window14}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.curveMetaRow}>
          <Text style={[styles.curveMetaText, { color: colors.textSecondary }]}>
            {copy.activeDaysFmt(summary.activeDaysInWindow, summary.windowDays)} ·{' '}
            {copy.weeklyFreqFmt(summary.weeklyFrequency)}
          </Text>
          {summary.peakDayMinutes > 0 ? (
            <Text style={[styles.curveMetaPeak, { color: colors.primary }]}>
              {copy.peakPrefix} {peakCompact}
            </Text>
          ) : null}
        </View>

        <View
          accessible
          accessibilityLabel={`${copy.curveTitle}: ${copy.activeDaysFmt(summary.activeDaysInWindow, summary.windowDays)}, ${copy.weeklyFreqFmt(summary.weeklyFrequency)}`}
          style={styles.chartWrap}
        >
          <Svg
            width="100%"
            height={vs(98)}
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          >
            <Defs>
              <SvgLinearGradient id="medInlineCurveGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={colors.primary} stopOpacity={0.28} />
                <Stop offset="100%" stopColor={colors.primary} stopOpacity={0.02} />
              </SvgLinearGradient>
            </Defs>

            {/* Horizontal subtle reference & baseline */}
            {Number.isFinite(curve.midY) ? (
              <SvgLine
                x1={12}
                y1={curve.midY}
                x2={CHART_WIDTH - 12}
                y2={curve.midY}
                stroke={colors.divider}
                strokeWidth={1}
                strokeDasharray="3 4"
              />
            ) : null}
            {Number.isFinite(curve.baselineY) ? (
              <SvgLine
                x1={12}
                y1={curve.baselineY}
                x2={CHART_WIDTH - 12}
                y2={curve.baselineY}
                stroke={colors.border}
                strokeWidth={1}
              />
            ) : null}

            {/* Area fill & smooth Bezier stroke */}
            <SvgPath d={curve.areaPath} fill="url(#medInlineCurveGrad)" />
            <SvgPath
              d={curve.linePath}
              stroke={colors.primary}
              strokeWidth={2.2}
              strokeLinecap="round"
              fill="none"
            />

            {/* Active day data nodes */}
            {curve.coords.map((pt, idx) =>
              (pt.minutes > 0 || pt.isToday) && Number.isFinite(pt.x) && Number.isFinite(pt.y) ? (
                <SvgCircle
                  key={`pt-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.isToday ? 4.2 : pt.minutes > 0 ? 3.2 : 2.2}
                  fill={pt.minutes > 0 ? colors.primary : colors.border}
                  stroke={colors.card}
                  strokeWidth={1.4}
                />
              ) : null
            )}

            {/* Start / Mid / Today Axis Ticks */}
            {firstTick && Number.isFinite(firstTick.x) ? (
              <SvgText
                x={firstTick.x}
                y={CHART_HEIGHT - 5}
                fontSize="9"
                textAnchor="start"
                fill={colors.textLight}
              >
                {firstTick.shortLabel}
              </SvgText>
            ) : null}
            {midTick && Number.isFinite(midTick.x) ? (
              <SvgText
                x={midTick.x}
                y={CHART_HEIGHT - 5}
                fontSize="9"
                textAnchor="middle"
                fill={colors.textLight}
              >
                {midTick.shortLabel}
              </SvgText>
            ) : null}
            {lastTick && Number.isFinite(lastTick.x) ? (
              <SvgText
                x={lastTick.x}
                y={CHART_HEIGHT - 5}
                fontSize="9.5"
                fontWeight="700"
                textAnchor="end"
                fill={colors.primary}
              >
                {lastTick.shortLabel}
              </SvgText>
            ) : null}
          </Svg>
        </View>

        {summary.totalWindowMinutes === 0 ? (
          <Text style={[styles.emptyHint, { color: colors.textLight }]}>
            {copy.emptyCurveHint}
          </Text>
        ) : null}
      </View>

      {/* 3. 打坐类型分布 */}
      <View style={[styles.sectionBox, { borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: vs(8) }]}>
          🧭 {copy.typesTitle}
        </Text>

        {typeBreakdown.length > 0 ? (
          <>
            <View
              style={[
                styles.stackedTrack,
                { backgroundColor: colors.backgroundSecondary },
              ]}
            >
              {typeBreakdown.map((bucket) => (
                <View
                  key={bucket.key}
                  style={{
                    flex: Math.max(
                      1,
                      Number.isFinite(bucket.minutes) && bucket.minutes > 0
                        ? bucket.minutes
                        : Math.max(1, bucket.count || 1)
                    ),
                    backgroundColor: bucket.color,
                    height: '100%',
                  }}
                />
              ))}
            </View>

            <View style={styles.typePillsWrap}>
              {typeBreakdown.map((bucket) => {
                const dur = formatMeditationDurationParts(bucket.minutes, language).compact;
                const safePct = Number.isFinite(bucket.percentage) ? bucket.percentage : 0;
                return (
                  <View
                    key={bucket.key}
                    style={[
                      styles.typePill,
                      {
                        backgroundColor: safeHex(bucket.color) + '14',
                        borderColor: safeHex(bucket.color) + '40',
                      },
                    ]}
                  >
                    <View style={[styles.typeDot, { backgroundColor: bucket.color }]} />
                    <Text style={[styles.typePillLabel, { color: colors.text }]}>
                      {bucket.icon} {bucket.label}
                    </Text>
                    <Text style={[styles.typePillMeta, { color: bucket.color }]}>
                      {dur} · {safePct}%
                    </Text>
                  </View>
                );
              })}
            </View>
          </>
        ) : (
          <Text style={[styles.emptyHint, { color: colors.textLight }]}>
            {copy.emptyTypesHint}
          </Text>
        )}
      </View>

      {/* 4. 近期具体静坐行程 */}
      <View style={styles.itinerarySection}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: vs(8) }]}>
          📜 {copy.itineraryTitle}
        </Text>

        {recentItinerary.length > 0 ? (
          <View style={styles.timelineList}>
            {recentItinerary.map((item, idx) => {
              const isLast = idx === recentItinerary.length - 1;
              return (
                <View key={item.id} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineNode,
                        { backgroundColor: item.typeColor, borderColor: colors.card },
                      ]}
                    />
                    {!isLast ? (
                      <View
                        style={[styles.timelineLine, { backgroundColor: colors.divider }]}
                      />
                    ) : null}
                  </View>

                  <View
                    style={[
                      styles.timelineBody,
                      !isLast && { borderBottomColor: colors.divider, borderBottomWidth: StyleSheet.hairlineWidth },
                    ]}
                  >
                    <View style={styles.timelineTopLine}>
                      <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>
                        {item.dateLabel} · {item.timeLabel}
                      </Text>
                      <Text style={[styles.timelineDuration, { color: colors.primary }]}>
                        {item.durationCompact}
                      </Text>
                    </View>

                    <View style={styles.timelineTagsRow}>
                      <View
                        style={[
                          styles.timelineTypeChip,
                          { backgroundColor: safeHex(item.typeColor) + '16' },
                        ]}
                      >
                        <Text style={[styles.timelineTypeText, { color: item.typeColor }]}>
                          {item.typeIcon} {item.typeLabel}
                        </Text>
                      </View>

                      {item.scriptureLabel ? (
                        <View
                          style={[
                            styles.timelineScriptureChip,
                            { backgroundColor: colors.backgroundSecondary },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[styles.timelineScriptureText, { color: colors.textSecondary }]}
                          >
                            📜 {item.scriptureLabel}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={[styles.emptyHint, { color: colors.textLight }]}>
            {copy.emptyItineraryHint}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(18),
    borderWidth: 1,
    padding: rs(15),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  cardTitle: {
    fontSize: fs(15.5),
    fontWeight: '800',
  },
  rankPill: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(7),
    paddingVertical: vs(2),
  },
  rankPillText: {
    fontSize: fs(10),
    fontWeight: '700',
  },
  sharePill: {
    borderWidth: 1,
    borderRadius: rs(12),
    paddingHorizontal: rs(10),
    paddingVertical: vs(5),
  },
  sharePillText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  practitionerLine: {
    fontSize: fs(11),
    marginTop: vs(4),
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(13),
    paddingVertical: vs(10),
    paddingHorizontal: rs(4),
    marginTop: vs(12),
  },
  kpiCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: rs(2),
  },
  kpiDivider: {
    width: 1,
    height: vs(28),
  },
  kpiVal: {
    fontSize: fs(14.5),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  kpiUnit: {
    fontSize: fs(10.5),
    fontWeight: '600',
  },
  kpiLabel: {
    fontSize: fs(10),
    marginTop: vs(2),
    fontWeight: '600',
    textAlign: 'center',
  },
  kpiSub: {
    fontSize: fs(9),
    marginTop: vs(1),
    textAlign: 'center',
  },
  sectionBox: {
    marginTop: vs(12),
    paddingTop: vs(11),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(4),
  },
  sectionTitle: {
    fontSize: fs(13),
    fontWeight: '800',
  },
  windowSwitch: {
    flexDirection: 'row',
    borderRadius: rs(9),
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  windowBtn: {
    paddingHorizontal: rs(8),
    paddingVertical: vs(3),
    borderRadius: rs(7),
  },
  windowBtnText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  curveMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(4),
  },
  curveMetaText: {
    fontSize: fs(11),
    fontWeight: '500',
  },
  curveMetaPeak: {
    fontSize: fs(11),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  chartWrap: {
    width: '100%',
    alignItems: 'center',
  },
  stackedTrack: {
    flexDirection: 'row',
    height: vs(8),
    borderRadius: rs(4),
    overflow: 'hidden',
    gap: 2,
    marginBottom: vs(9),
  },
  typePillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(8),
    paddingVertical: vs(4),
  },
  typeDot: {
    width: rs(7),
    height: rs(7),
    borderRadius: rs(3.5),
  },
  typePillLabel: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  typePillMeta: {
    fontSize: fs(10.5),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  itinerarySection: {
    marginTop: vs(12),
    paddingTop: vs(11),
  },
  timelineList: {
    gap: vs(2),
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  timelineRail: {
    width: rs(16),
    alignItems: 'center',
    paddingTop: vs(5),
  },
  timelineNode: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    borderWidth: 1.5,
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    marginTop: vs(2),
  },
  timelineBody: {
    flex: 1,
    paddingBottom: vs(9),
    paddingLeft: rs(6),
  },
  timelineTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
  },
  timelineDate: {
    fontSize: fs(11),
    fontVariant: ['tabular-nums'],
  },
  timelineDuration: {
    fontSize: fs(12),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timelineTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: rs(5),
    marginTop: vs(4),
  },
  timelineTypeChip: {
    borderRadius: rs(7),
    paddingHorizontal: rs(7),
    paddingVertical: vs(2),
  },
  timelineTypeText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  timelineScriptureChip: {
    borderRadius: rs(7),
    paddingHorizontal: rs(7),
    paddingVertical: vs(2),
    maxWidth: '62%',
  },
  timelineScriptureText: {
    fontSize: fs(10),
    fontWeight: '600',
  },
  emptyHint: {
    fontSize: fs(11.5),
    lineHeight: fs(16),
  },
});
