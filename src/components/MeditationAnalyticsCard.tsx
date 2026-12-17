import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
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
import { resolveCurveScrubIndex } from '../utils/practitionerCurve';
import { getLocalDateString } from '../utils/date';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';

interface MeditationAnalyticsCardProps {
  practiceRecords: PracticeRecord[];
  totalMinutes: number;
  sessionCount: number;
  longestSession: number;
  language: string;
  colors: Colors;
  practitionerBadge?: string | null;
  onOpenShare: () => void;
  onScrubChange?: (scrubbing: boolean) => void;
  containerStyle?: StyleProp<ViewStyle>;
}

const CHART_WIDTH = 300;
const CHART_HEIGHT = 104;

/**
 * 东方禅意「打坐分析与行程」卡片：
 * 1) 累计时间与连续打卡指标  2) 7日/14日平滑频率曲线
 * 3) 打坐类型占比胶囊条      4) 近期静坐具体行程时间线
 */
export const MeditationAnalyticsCard: React.FC<MeditationAnalyticsCardProps> = React.memo(({
  practiceRecords,
  totalMinutes,
  sessionCount,
  longestSession,
  language,
  colors,
  practitionerBadge = null,
  onOpenShare,
  onScrubChange,
  containerStyle,
}) => {
  const [windowDays, setWindowDays] = useState<7 | 14>(14);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(CHART_WIDTH);
  const chartHeight = Math.max(92, Math.round(vs(98)));
  const [todayKey, setTodayKey] = useState(() => getLocalDateString());
  useForegroundInterval(() => {
    const next = getLocalDateString();
    setTodayKey((prev) => (prev === next ? prev : next));
  }, 60000);
  const copy = getMeditationAnalyticsCopy(language);
  const safeNonNeg = (n: number): number => (Number.isFinite(n) && n >= 0 ? n : 0);
  const safeHex = (hex: string): string => (/^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : '#265947');
  const primaryHex = safeHex(colors.primary);
  const rawGradId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const medCurveGradId = `medInlineCurveGrad_${rawGradId}`;
  const chartWidthRef = useRef<number>(CHART_WIDTH);
  const pointCountRef = useRef<number>(0);
  const lastScrubIdxRef = useRef<number>(-1);
  const onScrubChangeRef = useRef(onScrubChange);
  onScrubChangeRef.current = onScrubChange;

  useEffect(() => () => {
    onScrubChangeRef.current?.(false);
  }, []);

  const analytics = useMemo(
    () =>
      buildMeditationAnalytics(practiceRecords, {
        today: todayKey,
        windowDays,
        fallbackTotalMinutes: safeNonNeg(totalMinutes),
        fallbackSessionCount: safeNonNeg(sessionCount),
        fallbackLongestSession: safeNonNeg(longestSession),
        language,
        maxItinerary: 4,
      }),
    [practiceRecords, todayKey, windowDays, totalMinutes, sessionCount, longestSession, language]
  );

  const { summary, typeBreakdown, frequencySeries, recentItinerary } = analytics;
  pointCountRef.current = frequencySeries.length;

  useEffect(() => {
    lastScrubIdxRef.current = -1;
    setSelectedDayIdx(null);
    onScrubChangeRef.current?.(false);
  }, [windowDays, frequencySeries.length, todayKey]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => pointCountRef.current > 0,
      onMoveShouldSetPanResponder: (_evt, gs) =>
        pointCountRef.current > 1 && Math.abs(gs.dx) > Math.abs(gs.dy) && Math.abs(gs.dx) > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        onScrubChangeRef.current?.(true);
        const nextIdx = resolveCurveScrubIndex(
          evt.nativeEvent.locationX,
          chartWidthRef.current,
          pointCountRef.current,
          12 / Math.max(120, chartWidthRef.current)
        );
        if (nextIdx < 0 || nextIdx === lastScrubIdxRef.current) return;
        lastScrubIdxRef.current = nextIdx;
        Haptics.selectionAsync().catch(() => {});
        setSelectedDayIdx(nextIdx);
      },
      onPanResponderMove: (evt) => {
        const nextIdx = resolveCurveScrubIndex(
          evt.nativeEvent.locationX,
          chartWidthRef.current,
          pointCountRef.current,
          12 / Math.max(120, chartWidthRef.current)
        );
        if (nextIdx < 0 || nextIdx === lastScrubIdxRef.current) return;
        lastScrubIdxRef.current = nextIdx;
        Haptics.selectionAsync().catch(() => {});
        setSelectedDayIdx(nextIdx);
      },
      onPanResponderRelease: () => {
        onScrubChangeRef.current?.(false);
      },
      onPanResponderTerminate: () => {
        onScrubChangeRef.current?.(false);
      },
    })
  ).current;

  const totalCompact = formatMeditationDurationParts(summary.totalMinutes, language).compact;
  const todayCompact = formatMeditationDurationParts(summary.todayMinutes, language).compact;
  const longestCompact = formatMeditationDurationParts(summary.longestSession, language).compact;
  const peakCompact = formatMeditationDurationParts(summary.peakDayMinutes, language).compact;
  const rankBadge = getMeditationRankBadge(summary.totalMinutes, language);

  const curve = useMemo(
    () => buildSmoothCurvePaths(frequencySeries, chartWidth, chartHeight, 12, 14, 22),
    [frequencySeries, chartWidth, chartHeight]
  );

  const inspectedIdx =
    selectedDayIdx !== null && selectedDayIdx >= 0 && selectedDayIdx < frequencySeries.length
      ? selectedDayIdx
      : -1;
  const inspectedPoint = inspectedIdx >= 0 ? frequencySeries[inspectedIdx] : null;
  const inspectedCoord = inspectedIdx >= 0 ? curve.coords[inspectedIdx] : null;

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
          <Text accessibilityRole="header" style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
            🪷 {copy.cardTitle}
          </Text>
          <View
            style={[
              styles.rankPill,
              {
                borderColor: safeHexAlpha(primaryHex, '55'),
                backgroundColor: safeHexAlpha(primaryHex, '14'),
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
              borderColor: safeHexAlpha(primaryHex, '55'),
              backgroundColor: safeHexAlpha(primaryHex, '14'),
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
            minimumFontScale={0.75}
          >
            {totalCompact}
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {copy.totalLabel}
          </Text>
        </View>

        <View style={[styles.kpiDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.kpiCol}>
          <Text
            style={[styles.kpiVal, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {todayCompact}
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {copy.todayLabel}
          </Text>
        </View>

        <View style={[styles.kpiDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.kpiCol}>
          <Text style={[styles.kpiVal, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {summary.currentStreakDays}
            <Text style={[styles.kpiUnit, { color: colors.textSecondary }]}>
              {copy.streakUnit}
            </Text>
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {copy.streakLabel}
          </Text>
        </View>

        <View style={[styles.kpiDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.kpiCol}>
          <Text style={[styles.kpiVal, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {summary.sessionCount}
          </Text>
          <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {copy.sessionsLabel}
          </Text>
          {summary.longestSession > 0 ? (
            <Text style={[styles.kpiSub, { color: colors.textLight }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {copy.longestPrefix} {longestCompact}
            </Text>
          ) : null}
        </View>
      </View>

      {/* 2. 静坐频率曲线 */}
      <View style={[styles.sectionBox, { borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>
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
          {inspectedPoint ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${inspectedPoint.shortLabel} · ${formatMeditationDurationParts(inspectedPoint.minutes, language).compact}`}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                lastScrubIdxRef.current = -1;
                setSelectedDayIdx(null);
              }}
              style={[
                styles.inspectedPill,
                {
                  backgroundColor: safeHexAlpha(primaryHex, '16'),
                  borderColor: safeHexAlpha(primaryHex, '55'),
                },
              ]}
            >
              <Text style={[styles.inspectedPillText, { color: colors.primary }]} numberOfLines={1}>
                {inspectedPoint.shortLabel} · {formatMeditationDurationParts(inspectedPoint.minutes, language).compact} ✕
              </Text>
            </TouchableOpacity>
          ) : summary.peakDayMinutes > 0 ? (
            <Text style={[styles.curveMetaPeak, { color: colors.primary }]}>
              {copy.peakPrefix} {peakCompact}
            </Text>
          ) : null}
        </View>

        <View style={[styles.chartWrap, { position: 'relative' }]}>
          <Svg
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            width="100%"
            height={chartHeight}
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          >
            <Defs>
              <SvgLinearGradient id={medCurveGradId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={colors.primary} stopOpacity={0.28} />
                <Stop offset="100%" stopColor={colors.primary} stopOpacity={0.02} />
              </SvgLinearGradient>
            </Defs>

            {/* Horizontal subtle reference & baseline */}
            {Number.isFinite(curve.midY) ? (
              <SvgLine
                x1={12}
                y1={curve.midY}
                x2={chartWidth - 12}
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
                x2={chartWidth - 12}
                y2={curve.baselineY}
                stroke={colors.border}
                strokeWidth={1}
              />
            ) : null}

            {/* Inspected day vertical hairline */}
            {inspectedCoord &&
            Number.isFinite(inspectedCoord.x) &&
            Number.isFinite(curve.baselineY) ? (
              <SvgLine
                x1={inspectedCoord.x}
                y1={12}
                x2={inspectedCoord.x}
                y2={curve.baselineY}
                stroke={colors.primary}
                strokeOpacity={0.55}
                strokeWidth={1.2}
                strokeDasharray="2 3"
              />
            ) : null}

            {/* Area fill & smooth Bezier stroke */}
            <SvgPath d={curve.areaPath} fill={`url(#${medCurveGradId})`} />
            <SvgPath
              d={curve.linePath}
              stroke={colors.primary}
              strokeWidth={2.2}
              strokeLinecap="round"
              fill="none"
            />

            {/* Active day data nodes + inspected point highlight */}
            {curve.coords.map((pt, idx) => {
              const isInspected = idx === inspectedIdx;
              if ((!pt.minutes && !pt.isToday && !isInspected) || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
                return null;
              }
              return (
                <React.Fragment key={`pt-${idx}`}>
                  {isInspected ? (
                    <SvgCircle
                      cx={pt.x}
                      cy={pt.y}
                      r={6.8}
                      fill={colors.primary}
                      fillOpacity={0.2}
                    />
                  ) : null}
                  <SvgCircle
                    cx={pt.x}
                    cy={pt.y}
                    r={isInspected ? 4.5 : pt.isToday ? 4.2 : pt.minutes > 0 ? 3.2 : 2.2}
                    fill={isInspected || pt.minutes > 0 ? colors.primary : colors.border}
                    stroke={colors.card}
                    strokeWidth={1.4}
                  />
                </React.Fragment>
              );
            })}

            {/* Start / Mid / Today Axis Ticks */}
            {firstTick && Number.isFinite(firstTick.x) ? (
              <SvgText
                x={firstTick.x}
                y={chartHeight - 5}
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
                y={chartHeight - 5}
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
                y={chartHeight - 5}
                fontSize="9.5"
                fontWeight="700"
                textAnchor="end"
                fill={colors.primary}
              >
                {lastTick.shortLabel}
              </SvgText>
            ) : null}
          </Svg>

          {/* Interactive horizontal touch/scrub surface */}
          <View
            style={StyleSheet.absoluteFillObject}
            onLayout={(e) => {
              const w = Math.round(e.nativeEvent.layout.width);
              if (w >= 120) {
                chartWidthRef.current = w;
                setChartWidth((prev) => (Math.abs(prev - w) >= 2 ? w : prev));
              }
            }}
            accessible
            accessibilityRole="adjustable"
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => {
              if (frequencySeries.length === 0) return;
              const baseIdx = inspectedIdx >= 0 ? inspectedIdx : frequencySeries.length - 1;
              const delta = e.nativeEvent.actionName === 'increment' ? 1 : -1;
              const nextIdx = Math.max(0, Math.min(frequencySeries.length - 1, baseIdx + delta));
              if (nextIdx === lastScrubIdxRef.current && nextIdx === selectedDayIdx) return;
              lastScrubIdxRef.current = nextIdx;
              Haptics.selectionAsync().catch(() => {});
              setSelectedDayIdx(nextIdx);
            }}
            accessibilityLabel={`${copy.curveTitle}: ${
              inspectedPoint
                ? `${inspectedPoint.shortLabel} · ${formatMeditationDurationParts(inspectedPoint.minutes, language).compact}`
                : `${copy.activeDaysFmt(summary.activeDaysInWindow, summary.windowDays)}, ${copy.weeklyFreqFmt(summary.weeklyFrequency)}`
            }`}
            {...panResponder.panHandlers}
          />
        </View>

        {summary.totalWindowMinutes === 0 ? (
          <Text style={[styles.emptyHint, { color: colors.textLight }]}>
            {copy.emptyCurveHint}
          </Text>
        ) : null}
      </View>

      {/* 3. 打坐类型分布 */}
      <View style={[styles.sectionBox, { borderColor: colors.border }]}>
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text, marginBottom: vs(8) }]}>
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
                        backgroundColor: safeHexAlpha(safeHex(bucket.color), '14'),
                        borderColor: safeHexAlpha(safeHex(bucket.color), '40'),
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
                          { backgroundColor: safeHexAlpha(safeHex(item.typeColor), '16') },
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
});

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
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  cardTitle: {
    fontSize: fs(15.5),
    fontWeight: '800',
    flexShrink: 1,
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
    flexShrink: 0,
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
    minWidth: 0,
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
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: vs(4),
  },
  sectionTitle: {
    fontSize: fs(13),
    fontWeight: '800',
    flexShrink: 1,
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
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(6),
    marginBottom: vs(4),
  },
  curveMetaText: {
    fontSize: fs(11),
    fontWeight: '500',
    flexShrink: 1,
  },
  curveMetaPeak: {
    fontSize: fs(11),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  inspectedPill: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(7),
    paddingVertical: vs(2),
    maxWidth: '52%',
  },
  inspectedPillText: {
    fontSize: fs(10.5),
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
    maxWidth: '100%',
  },
  typeDot: {
    width: rs(7),
    height: rs(7),
    borderRadius: rs(3.5),
  },
  typePillLabel: {
    fontSize: fs(11),
    fontWeight: '700',
    flexShrink: 1,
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
    minWidth: 0,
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
    flexShrink: 1,
  },
  timelineDuration: {
    fontSize: fs(12),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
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
