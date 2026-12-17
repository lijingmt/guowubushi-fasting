import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
} from 'react-native-svg';
import type { LeaderboardEntry, SharedStats } from '../types';
import {
  alignCompareCurveValues,
  buildBezierCurveGeometry,
  buildPracticeCurveRenderSeries,
  computePracticeMomentum,
  resolveCurveScrubIndex,
  type PracticeCurveMetric,
  type PracticeCurveTimeframe,
} from '../utils/practitionerCurve';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import { tx } from '../i18n/uiPhrasebook';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';

interface PractitionerCurveChartProps {
  entry?: LeaderboardEntry | null;
  sharedStats?: SharedStats | null;
  compareStats?: SharedStats | null;
  initialMetric?: PracticeCurveMetric;
  language: string;
  colors: Colors;
  isLoadingRemote?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  onScrubChange?: (scrubbing: boolean) => void;
  onRetryRemote?: () => void;
}

const CHART_WIDTH = 292;
const CHART_HEIGHT = 118;
const COMPARE_COLOR = '#4A7BD0';

export const PractitionerCurveChart: React.FC<PractitionerCurveChartProps> = React.memo(({
  entry,
  sharedStats,
  compareStats = null,
  initialMetric = 'meditation',
  language,
  colors,
  isLoadingRemote = false,
  containerStyle,
  onScrubChange,
  onRetryRemote,
}) => {
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isDark =
    typeof colors?.background === 'string' && /^#[0-2]/i.test(colors.background.trim());
  const compareColor = isDark ? '#7BA7F7' : COMPARE_COLOR;
  const fastingGold = isDark ? '#EAB85E' : '#C68B33';
  const risingGreen = isDark ? '#4ADE80' : '#2E7D32';
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors?.primary || '') ? colors.primary : '#265947';

  const [timeframe, setTimeframe] = useState<PracticeCurveTimeframe>('30d');
  const [metric, setMetric] = useState<PracticeCurveMetric>(initialMetric);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [chartWidth, setChartWidth] = useState<number>(CHART_WIDTH);
  const chartHeight = Math.max(100, Math.round(vs(CHART_HEIGHT)));
  const chartWidthRef = useRef<number>(CHART_WIDTH);
  const pointCountRef = useRef<number>(0);
  const lastScrubIdxRef = useRef<number>(-1);
  const onScrubChangeRef = useRef(onScrubChange);
  onScrubChangeRef.current = onScrubChange;

  useEffect(() => () => {
    onScrubChangeRef.current?.(false);
  }, []);

  useEffect(() => {
    setMetric(initialMetric);
  }, [initialMetric]);

  const series = useMemo(
    () =>
      buildPracticeCurveRenderSeries({
        entry,
        sharedStats,
        timeframe,
        metric,
        language,
      }),
    [entry, sharedStats, timeframe, metric, language]
  );

  pointCountRef.current = series.points.length;

  // Default highlight: latest non-zero point, or last point
  const defaultFocusIdx = useMemo(() => {
    if (series.points.length === 0) return -1;
    for (let i = series.points.length - 1; i >= 0; i--) {
      if (series.points[i].value > 0) return i;
    }
    return series.points.length - 1;
  }, [series.points]);

  const peakIdx = useMemo(() => {
    if (series.points.length === 0 || series.peakValue <= 0) return -1;
    for (let i = series.points.length - 1; i >= 0; i--) {
      if (series.points[i].value === series.peakValue) return i;
    }
    return -1;
  }, [series.points, series.peakValue]);

  useEffect(() => {
    lastScrubIdxRef.current = -1;
    setSelectedIndex(null);
    onScrubChangeRef.current?.(false);
  }, [timeframe, metric, entry?.userId, sharedStats?.userId]);

  useEffect(() => {
    if (!compareStats) {
      setShowCompare(false);
    }
  }, [compareStats]);

  useEffect(() => {
    if (series.hasRealCurve) {
      if (timeframe === '30d' && !series.hasDailyCurve && series.hasMonthlyCurve) {
        setTimeframe('journey');
      } else if (timeframe === 'journey' && !series.hasMonthlyCurve && series.hasDailyCurve) {
        setTimeframe('30d');
      }
    }
  }, [series.hasRealCurve, series.hasDailyCurve, series.hasMonthlyCurve, timeframe]);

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
        void Haptics.selectionAsync().catch(() => {});
        setSelectedIndex(nextIdx);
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
        void Haptics.selectionAsync().catch(() => {});
        setSelectedIndex(nextIdx);
      },
      onPanResponderRelease: () => {
        onScrubChangeRef.current?.(false);
      },
      onPanResponderTerminate: () => {
        onScrubChangeRef.current?.(false);
      },
    })
  ).current;

  const activeIdx =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < series.points.length
      ? selectedIndex
      : defaultFocusIdx;

  const activePoint = activeIdx >= 0 ? series.points[activeIdx] : null;

  const values = useMemo(() => series.points.map((p) => p.value), [series.points]);

  const compareSeries = useMemo(
    () =>
      compareStats && series.hasRealCurve
        ? buildPracticeCurveRenderSeries({
            sharedStats: compareStats,
            timeframe,
            metric,
            language,
          })
        : null,
    [compareStats, series.hasRealCurve, timeframe, metric, language]
  );

  const compareValues = useMemo(
    () => (compareSeries ? alignCompareCurveValues(series.points, compareSeries.points) : []),
    [series.points, compareSeries]
  );

  const canCompare = compareValues.length === series.points.length && compareValues.length > 0;
  const isComparing = showCompare && canCompare;

  const sharedScaleMax = useMemo(() => {
    if (!isComparing) return undefined;
    let maxVal = 1;
    for (const v of values) {
      if (Number.isFinite(v) && v > maxVal) maxVal = v;
    }
    for (const v of compareValues) {
      if (Number.isFinite(v) && v > maxVal) maxVal = v;
    }
    return maxVal;
  }, [isComparing, values, compareValues]);

  const geometry = useMemo(
    () => buildBezierCurveGeometry(values, chartWidth, chartHeight, 12, 16, 18, sharedScaleMax),
    [values, sharedScaleMax, chartWidth, chartHeight]
  );

  const compareGeometry = useMemo(
    () =>
      isComparing
        ? buildBezierCurveGeometry(compareValues, chartWidth, chartHeight, 12, 16, 18, sharedScaleMax)
        : null,
    [isComparing, compareValues, sharedScaleMax, chartWidth, chartHeight]
  );

  const labels = useMemo(
    () => ({
      title: isHant ? '修行曲線' : isZh ? '修行曲线' : tx(language, 'Practice Curve'),
      d30: isHant ? '近30日' : isZh ? '近30日' : tx(language, '30D'),
      journey: isHant ? '全程走勢' : isZh ? '全程走势' : tx(language, 'All-Time'),
      meditation: isHant ? '靜坐' : isZh ? '静坐' : tx(language, 'Meditation'),
      fasting: isHant ? '過午' : isZh ? '过午' : tx(language, 'Fasting'),
      peak: isZh ? '峰值' : tx(language, 'Peak'),
      active: isHant ? '活躍' : isZh ? '活跃' : tx(language, 'Active'),
      avgLabel: isZh ? '均' : tx(language, 'Avg'),
      rateLabel: isHant ? '達成率' : isZh ? '达成率' : tx(language, 'Rate'),
      rising: isHant ? '升溫' : isZh ? '升温' : tx(language, 'Rising'),
      steady: isZh ? '持平' : tx(language, 'Steady'),
      vsMe: isHant ? '對比我' : isZh ? '对比我' : tx(language, 'vs Me'),
      meShort: isZh ? '我' : tx(language, 'Me'),
      daysUnit: isZh ? '天' : tx(language, 'days'),
      monthsUnit: isHant ? '個月' : isZh ? '个月' : tx(language, 'months'),
      fastDone: isHant ? '過午守持' : isZh ? '过午已守' : tx(language, 'Fast Done'),
      noFast: isHant ? '未打卡' : isZh ? '未记录' : tx(language, 'No Fast'),
      cumDays: isHant ? '累計' : isZh ? '累计' : tx(language, 'Cumulative'),
      legacyNote: isHant
        ? '對方更新版本後將同步每日曲線，當前展示週 / 月 / 年軌跡'
        : isZh
        ? '对方更新版本后将同步每日详细曲线，当前展示周 / 月 / 年轨迹'
        : tx(language, 'Daily curve unlocks when practitioner updates'),
      rhythmStrip: isHant ? '近30日過午節奏' : isZh ? '近30日过午节奏' : tx(language, 'Daily Noon-Fast Rhythm'),
      emptyHint: isHant ? '暫無修行紀錄' : isZh ? '暂无修行记录' : tx(language, 'No practice records yet'),
      offlineRetryHint: isHant
        ? '雲端曲線暫未同步，點擊下方重試'
        : isZh
        ? '云端曲线暂未同步，点击下方重试'
        : tx(language, 'Offline · Tap to reconnect'),
      syncing: isHant ? '正在獲取雲端曲線...' : isZh ? '正在读取云端修行曲线...' : tx(language, 'Syncing practice curve...'),
      retrySync: isHant ? '↻ 重新讀取曲線' : isZh ? '↻ 重新读取曲线' : `↻ ${tx(language, 'Sync Now')}`,
    }),
    [isZh, isHant, language]
  );

  const formatMetricValue = (val: number, m: PracticeCurveMetric) => {
    const safeVal = Number.isFinite(val) && val >= 0 ? val : 0;
    if (m === 'meditation') {
      return formatMeditationDurationParts(safeVal, language).compact;
    }
    return `${safeVal} ${labels.daysUnit}`;
  };

  const strokeColor = metric === 'meditation' ? primaryHex : fastingGold;
  const rawGradId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `practiceCurveGrad_${rawGradId}_${metric}`;

  const momentum = useMemo(
    () =>
      series.hasRealCurve && series.hasDailyCurve && timeframe === '30d'
        ? computePracticeMomentum(series.points, metric)
        : null,
    [series.hasRealCurve, series.hasDailyCurve, series.points, timeframe, metric]
  );

  const consistencySummary = useMemo(() => {
    if (!series.hasRealCurve || series.totalCount <= 0) return null;
    if (metric === 'meditation') {
      const sumMed = series.points.reduce(
        (acc, p) => acc + (Number.isFinite(p.meditationMinutes) && p.meditationMinutes > 0 ? p.meditationMinutes : 0),
        0
      );
      const avgActive = series.activeCount > 0 ? Math.round(sumMed / series.activeCount) : 0;
      const avgCompact = formatMeditationDurationParts(avgActive, language).compact;
      return `${labels.avgLabel}: ${avgCompact}`;
    }
    const ratePct = Math.round((series.activeCount / series.totalCount) * 100);
    return `${labels.rateLabel}: ${ratePct}%`;
  }, [series.hasRealCurve, series.totalCount, series.points, series.activeCount, metric, language, labels.avgLabel, labels.rateLabel]);

  const xAxisLabels = useMemo(() => {
    if (series.points.length === 0) return [];
    if (series.points.length <= 5) {
      return series.points.map((p) => p.shortLabel);
    }
    const firstPt = series.points[0];
    const firstLabel =
      firstPt?.fullLabel.length >= 10
        ? `${firstPt.fullLabel.slice(5, 7)}/${firstPt.fullLabel.slice(8, 10)}`
        : firstPt?.shortLabel || '';
    const mid = series.points[Math.floor(series.points.length / 2)];
    const midLabel = mid?.fullLabel.length >= 10 ? `${mid.fullLabel.slice(5, 7)}/${mid.fullLabel.slice(8, 10)}` : mid?.shortLabel;
    const last = series.points[series.points.length - 1];
    const lastLabel = last?.fullLabel.length >= 10 ? `${last.fullLabel.slice(5, 7)}/${last.fullLabel.slice(8, 10)}` : last?.shortLabel;
    return [firstLabel, midLabel || '', lastLabel || ''];
  }, [series.points]);

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.backgroundSecondary,
          borderColor: colors.border,
        },
        containerStyle,
      ]}
    >
      {/* Title + Momentum + Timeframe Switch */}
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            📈 {labels.title}
          </Text>
          {momentum && momentum.trend !== 'none' && (
            <View
              style={[
                styles.momentumPill,
                {
                  backgroundColor:
                    momentum.trend === 'up' || momentum.trend === 'new'
                      ? isDark
                        ? 'rgba(74, 222, 128, 0.16)'
                        : '#2E7D321C'
                      : momentum.trend === 'down'
                      ? isDark
                        ? 'rgba(234, 184, 94, 0.16)'
                        : '#C68B331C'
                      : colors.card,
                  borderColor:
                    momentum.trend === 'steady' ? colors.border : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.momentumText,
                  {
                    color:
                      momentum.trend === 'up' || momentum.trend === 'new'
                        ? risingGreen
                        : momentum.trend === 'down'
                        ? fastingGold
                        : colors.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {momentum.trend === 'up'
                  ? `↗ +${typeof momentum.deltaPct === 'number' && Number.isFinite(momentum.deltaPct) ? Math.round(momentum.deltaPct) : 0}%`
                  : momentum.trend === 'new'
                  ? `↗ ${labels.rising}`
                  : momentum.trend === 'steady'
                  ? `→ ${labels.steady}`
                  : `↘ ${typeof momentum.deltaPct === 'number' && Number.isFinite(momentum.deltaPct) ? Math.round(momentum.deltaPct) : 0}%`}
              </Text>
            </View>
          )}
        </View>

        {series.hasRealCurve && (series.hasDailyCurve || series.hasMonthlyCurve) && (
          <View accessibilityRole="tablist" style={[styles.segmented, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {series.hasDailyCurve && (
              <TouchableOpacity
                accessibilityRole="tab"
                accessibilityLabel={labels.d30}
                accessibilityState={{ selected: timeframe === '30d' }}
                style={[
                  styles.segmentBtn,
                  timeframe === '30d' && { backgroundColor: safeHexAlpha(primaryHex, '22') },
                ]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setTimeframe('30d');
                }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: timeframe === '30d' ? colors.primary : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                >
                  {labels.d30}
                </Text>
              </TouchableOpacity>
            )}
            {series.hasMonthlyCurve && (
              <TouchableOpacity
                accessibilityRole="tab"
                accessibilityLabel={labels.journey}
                accessibilityState={{ selected: timeframe === 'journey' }}
                style={[
                  styles.segmentBtn,
                  timeframe === 'journey' && { backgroundColor: safeHexAlpha(primaryHex, '22') },
                ]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setTimeframe('journey');
                }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: timeframe === 'journey' ? colors.primary : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                >
                  {labels.journey}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Metric Toggle + Active Inspector */}
      <View style={styles.controlsRow}>
        <View accessibilityRole="tablist" style={[styles.segmented, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TouchableOpacity
            accessibilityRole="tab"
            accessibilityLabel={labels.meditation}
            accessibilityState={{ selected: metric === 'meditation' }}
            style={[
              styles.segmentBtn,
              metric === 'meditation' && { backgroundColor: safeHexAlpha(primaryHex, '22') },
            ]}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setMetric('meditation');
            }}
          >
            <Text
              style={[
                styles.segmentText,
                { color: metric === 'meditation' ? colors.primary : colors.textSecondary },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              🧘 {labels.meditation}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="tab"
            accessibilityLabel={labels.fasting}
            accessibilityState={{ selected: metric === 'fasting' }}
            style={[
              styles.segmentBtn,
              metric === 'fasting' && { backgroundColor: safeHexAlpha(fastingGold, '22', '#C68B33') },
            ]}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setMetric('fasting');
            }}
          >
            <Text
              style={[
                styles.segmentText,
                { color: metric === 'fasting' ? fastingGold : colors.textSecondary },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              🌙 {labels.fasting}
            </Text>
          </TouchableOpacity>
        </View>

        {activePoint ? (
          <View style={[styles.inspectorPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.inspectorDate, { color: colors.textSecondary }]} numberOfLines={1}>
              {activePoint.fullLabel}
            </Text>
            <Text style={[styles.inspectorVal, { color: strokeColor }]} numberOfLines={1}>
              {metric === 'meditation'
                ? formatMeditationDurationParts(activePoint.meditationMinutes, language).compact
                : series.hasRealCurve && timeframe === '30d' && series.hasDailyCurve
                ? `${labels.cumDays} ${activePoint.value} ${labels.daysUnit}`
                : `${activePoint.value} ${labels.daysUnit}`}
            </Text>
            {isComparing && activeIdx >= 0 ? (
              <Text style={[styles.inspectorCompare, { color: compareColor }]} numberOfLines={1}>
                · {labels.meShort}{' '}
                {metric === 'meditation'
                  ? formatMeditationDurationParts(compareValues[activeIdx] || 0, language).compact
                  : `${compareValues[activeIdx] || 0} ${labels.daysUnit}`}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Smooth SVG Cubic Bezier Chart with Interactive Touch Scrubber Columns */}
      {isLoadingRemote && !sharedStats ? (
        <View style={[styles.emptyBox, styles.loadingRow]}>
          <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: rs(8) }} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{labels.syncing}</Text>
        </View>
      ) : series.points.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {onRetryRemote ? labels.offlineRetryHint : labels.emptyHint}
          </Text>
        </View>
      ) : (
        <View style={styles.chartStage}>
          <View style={[styles.svgContainer, { height: chartHeight }]}>
            <Svg
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              width="100%"
              height={chartHeight}
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            >
              <Defs>
                <SvgLinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
                  <Stop offset="100%" stopColor={strokeColor} stopOpacity="0.03" />
                </SvgLinearGradient>
              </Defs>

              {/* Dashed midline + solid baseline */}
              {Number.isFinite(geometry.midY) ? (
                <SvgLine
                  x1={12}
                  y1={geometry.midY}
                  x2={chartWidth - 12}
                  y2={geometry.midY}
                  stroke={colors.border}
                  strokeDasharray="3,4"
                  strokeWidth="1"
                />
              ) : null}
              {Number.isFinite(geometry.baselineY) ? (
                <SvgLine
                  x1={12}
                  y1={geometry.baselineY}
                  x2={chartWidth - 12}
                  y2={geometry.baselineY}
                  stroke={colors.border}
                  strokeWidth="1"
                />
              ) : null}

              {/* Active selection vertical hairline */}
              {activeIdx >= 0 &&
              geometry.coords[activeIdx] &&
              Number.isFinite(geometry.coords[activeIdx].x) &&
              Number.isFinite(geometry.baselineY) ? (
                <SvgLine
                  x1={geometry.coords[activeIdx].x}
                  y1={12}
                  x2={geometry.coords[activeIdx].x}
                  y2={geometry.baselineY}
                  stroke={strokeColor}
                  strokeDasharray="2,3"
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                />
              ) : null}

              {/* Secondary comparison dashed curve ("vs Me") rendered behind primary */}
              {isComparing && compareGeometry ? (
                <>
                  {compareGeometry.linePath ? (
                    <SvgPath
                      d={compareGeometry.linePath}
                      fill="none"
                      stroke={compareColor}
                      strokeWidth="1.8"
                      strokeDasharray="4,3"
                      strokeOpacity="0.85"
                      strokeLinecap="round"
                    />
                  ) : null}
                  {activeIdx >= 0 &&
                  compareGeometry.coords[activeIdx] &&
                  Number.isFinite(compareGeometry.coords[activeIdx].x) &&
                  Number.isFinite(compareGeometry.coords[activeIdx].y) ? (
                    <SvgCircle
                      cx={compareGeometry.coords[activeIdx].x}
                      cy={compareGeometry.coords[activeIdx].y}
                      r={3.2}
                      fill={colors.card}
                      stroke={compareColor}
                      strokeWidth={1.6}
                    />
                  ) : null}
                </>
              ) : null}

              {/* Gradient fill & Smooth curve */}
              {geometry.areaPath ? <SvgPath d={geometry.areaPath} fill={`url(#${gradId})`} /> : null}
              {geometry.linePath ? (
                <SvgPath
                  d={geometry.linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Active dot, peak marker & subtle sparse markers */}
              {geometry.coords.map((pt, idx) => {
                const isSelected = idx === activeIdx;
                const isPeak = idx === peakIdx && peakIdx >= 0;
                const showSparse = series.points.length <= 12 && pt.value > 0;
                if ((!isSelected && !isPeak && !showSparse) || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null;
                return (
                  <React.Fragment key={`${series.points[idx]?.key}_${idx}`}>
                    {isPeak && (
                      <SvgCircle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 7.5 : 5.2}
                        fill="none"
                        stroke="#E0A84E"
                        strokeOpacity={isSelected ? 0.9 : 0.72}
                        strokeWidth={1.4}
                      />
                    )}
                    {isSelected && (
                      <SvgCircle
                        cx={pt.x}
                        cy={pt.y}
                        r={6.5}
                        fill={strokeColor}
                        fillOpacity={0.22}
                      />
                    )}
                    <SvgCircle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 4 : isPeak ? 3.2 : 2.5}
                      fill={isSelected ? strokeColor : isPeak ? '#E0A84E' : colors.card}
                      stroke={isPeak && !isSelected ? '#E0A84E' : strokeColor}
                      strokeWidth={1.5}
                    />
                  </React.Fragment>
                );
              })}
            </Svg>

            {/* Continuous horizontal touch scrubber surface */}
            <View
              style={styles.touchOverlay}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0) {
                  chartWidthRef.current = w;
                  const rounded = Math.round(w);
                  if (rounded >= 120) {
                    setChartWidth((prev) => (Math.abs(prev - rounded) >= 2 ? rounded : prev));
                  }
                }
              }}
              accessible
              accessibilityRole="adjustable"
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={(e) => {
                if (series.points.length === 0) return;
                const baseIdx = activeIdx >= 0 ? activeIdx : 0;
                const delta = e.nativeEvent.actionName === 'increment' ? 1 : -1;
                const nextIdx = Math.max(0, Math.min(series.points.length - 1, baseIdx + delta));
                if (nextIdx === lastScrubIdxRef.current && nextIdx === selectedIndex) return;
                lastScrubIdxRef.current = nextIdx;
                void Haptics.selectionAsync().catch(() => {});
                setSelectedIndex(nextIdx);
              }}
              accessibilityLabel={
                activePoint
                  ? `${labels.title}: ${activePoint.fullLabel} ${formatMetricValue(activePoint.value, metric)}`
                  : labels.title
              }
              {...panResponder.panHandlers}
            />
          </View>

          {/* X-axis edge & mid tick labels */}
          <View style={styles.xAxisRow}>
            {xAxisLabels.map((lbl, idx) => (
              <Text
                key={`${lbl}_${idx}`}
                style={[styles.xAxisLabel, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {lbl}
              </Text>
            ))}
          </View>

          {series.peakValue === 0 && !isLoadingRemote && !onRetryRemote && (
            <Text style={[styles.zeroActivityHint, { color: colors.textSecondary }]}>
              {labels.emptyHint}
            </Text>
          )}

          {/* Compact 30-day Noon-Fast Dot Rhythm strip when daily data exists */}
          {series.hasRealCurve && series.hasDailyCurve && (timeframe === '30d' || !series.hasMonthlyCurve) && (
            <View style={styles.rhythmSection}>
              <View style={styles.rhythmHeader}>
                <Text style={[styles.rhythmTitle, { color: colors.textSecondary }]}>
                  {labels.rhythmStrip}
                </Text>
                {activePoint && activePoint.fastingDone !== undefined && (
                  <Text
                    style={[
                      styles.rhythmStatus,
                      { color: activePoint.fastingDone ? fastingGold : colors.textSecondary },
                    ]}
                  >
                    {activePoint.fastingDone ? `● ${labels.fastDone}` : `○ ${labels.noFast}`}
                  </Text>
                )}
              </View>
              <View
                accessibilityRole="tablist"
                style={[styles.dotStrip, chartWidth < 270 && { gap: 1 }]}
              >
                {series.points.map((pt, idx) => {
                  const isSel = idx === activeIdx;
                  return (
                    <TouchableOpacity
                      key={`dot_${pt.key}`}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isSel }}
                      accessibilityLabel={`${pt.fullLabel} ${pt.fastingDone ? labels.fastDone : labels.noFast}`}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        lastScrubIdxRef.current = idx;
                        setSelectedIndex(idx);
                      }}
                      hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
                      style={[
                        styles.rhythmDot,
                        chartWidth < 270 && { width: rs(5), height: rs(5), borderRadius: rs(2.5) },
                        {
                          backgroundColor: pt.fastingDone ? fastingGold : colors.border,
                          opacity: pt.fastingDone ? (isSel ? 1 : 0.88) : isSel ? 0.8 : 0.4,
                          transform: isSel ? [{ scale: 1.35 }] : undefined,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          )}
        </View>
      )}

      {/* Summary Footer + Jump-to-Peak + Legacy Upgrade Hint */}
      <View style={styles.footerRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ selected: peakIdx >= 0 && activeIdx === peakIdx, disabled: peakIdx < 0 }}
          accessibilityLabel={`${labels.peak}: ${formatMetricValue(series.peakValue, metric)}`}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          disabled={peakIdx < 0}
          onPress={() => {
            if (peakIdx < 0) return;
            void Haptics.selectionAsync().catch(() => {});
            lastScrubIdxRef.current = peakIdx;
            setSelectedIndex(peakIdx);
          }}
          style={
            peakIdx >= 0 && activeIdx === peakIdx
              ? {
                  backgroundColor: safeHexAlpha(strokeColor, '16', primaryHex),
                  borderRadius: rs(6),
                  paddingHorizontal: rs(5),
                  paddingVertical: vs(1),
                }
              : { paddingHorizontal: rs(2), paddingVertical: vs(1) }
          }
        >
          <Text
            style={[styles.footerStat, { color: colors.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            {peakIdx >= 0 ? '★ ' : ''}
            {labels.peak}: <Text style={{ color: strokeColor, fontWeight: '700' }}>{formatMetricValue(series.peakValue, metric)}</Text>
          </Text>
        </TouchableOpacity>
        {consistencySummary && (
          <Text
            style={[styles.footerStat, { color: colors.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            <Text style={{ color: colors.text, fontWeight: '700' }}>{consistencySummary}</Text>
          </Text>
        )}
        <Text
          style={[styles.footerStat, { color: colors.textSecondary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.78}
        >
          {labels.active}:{' '}
          <Text style={{ color: colors.text, fontWeight: '700' }}>
            {series.activeCount}/{series.totalCount}
          </Text>{' '}
          {series.hasRealCurve && timeframe === 'journey' && series.hasMonthlyCurve
            ? labels.monthsUnit
            : series.hasRealCurve && series.hasDailyCurve
            ? labels.daysUnit
            : ''}
        </Text>
        {canCompare && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={labels.vsMe}
            accessibilityState={{ selected: isComparing }}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setShowCompare((prev) => !prev);
            }}
            style={[
              styles.compareBtn,
              {
                backgroundColor: isComparing ? safeHexAlpha(compareColor, '1F', '#4A7BD0') : colors.card,
                borderColor: isComparing ? compareColor : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.compareBtnText,
                { color: isComparing ? compareColor : colors.textSecondary },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              ⚖️ {labels.vsMe}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {series.isPeriodFallback && (
        <Text style={[styles.legacyHint, { color: colors.textSecondary }]}>
          ℹ️ {labels.legacyNote}
        </Text>
      )}

      {onRetryRemote && !isLoadingRemote && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={labels.retrySync}
          hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            onRetryRemote();
          }}
          style={[
            styles.retrySyncBtn,
            {
              backgroundColor: safeHexAlpha(primaryHex, '14'),
              borderColor: safeHexAlpha(primaryHex, '44'),
            },
          ]}
        >
          <Text style={[styles.retrySyncText, { color: colors.primary }]} numberOfLines={1}>
            {labels.retrySync}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(12),
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  titleRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
  },
  title: {
    fontSize: fs(14),
    fontWeight: '700',
    flexShrink: 1,
  },
  momentumPill: {
    paddingHorizontal: rs(6),
    paddingVertical: vs(2),
    borderRadius: 999,
    borderWidth: 1,
  },
  momentumText: {
    fontSize: fs(10.5),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  segmented: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    maxWidth: '100%',
    borderRadius: rs(10),
    borderWidth: 1,
    padding: rs(2),
    gap: rs(2),
  },
  segmentBtn: {
    paddingHorizontal: rs(8),
    paddingVertical: vs(4),
    borderRadius: rs(8),
    minWidth: 0,
    flexShrink: 1,
  },
  segmentText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: vs(8),
    gap: rs(6),
    flexWrap: 'wrap',
  },
  inspectorPill: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: rs(6),
    paddingHorizontal: rs(8),
    paddingVertical: vs(4),
    borderRadius: rs(8),
    borderWidth: 1,
    minWidth: 0,
    flexShrink: 1,
    maxWidth: '100%',
  },
  inspectorDate: {
    fontSize: fs(11),
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  inspectorVal: {
    fontSize: fs(11.5),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  inspectorCompare: {
    fontSize: fs(11),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  emptyBox: {
    height: vs(108),
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
  },
  emptyText: {
    fontSize: fs(12),
  },
  chartStage: {
    marginTop: vs(8),
  },
  svgContainer: {
    position: 'relative',
    width: '100%',
    height: vs(118),
  },
  touchOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
  },
  touchSlice: {
    flex: 1,
    height: '100%',
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: rs(6),
    marginTop: vs(2),
  },
  xAxisLabel: {
    fontSize: fs(10),
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  rhythmSection: {
    marginTop: vs(8),
    paddingTop: vs(8),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128,128,128,0.22)',
  },
  rhythmHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(6),
    marginBottom: vs(5),
  },
  rhythmTitle: {
    fontSize: fs(10.5),
    fontWeight: '600',
    flexShrink: 1,
  },
  rhythmStatus: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  dotStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(2),
  },
  rhythmDot: {
    width: rs(6.5),
    height: rs(6.5),
    borderRadius: rs(3.5),
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: rs(6),
    marginTop: vs(8),
  },
  footerStat: {
    fontSize: fs(11.5),
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  compareBtn: {
    paddingHorizontal: rs(8),
    paddingVertical: vs(3),
    borderRadius: 999,
    borderWidth: 1,
  },
  compareBtnText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  legacyHint: {
    fontSize: fs(10.5),
    marginTop: vs(5),
    lineHeight: fs(15),
  },
  zeroActivityHint: {
    fontSize: fs(10.5),
    textAlign: 'center',
    marginTop: vs(4),
    opacity: 0.8,
  },
  retrySyncBtn: {
    alignSelf: 'flex-start',
    marginTop: vs(6),
    paddingHorizontal: rs(10),
    paddingVertical: vs(4),
    borderRadius: 999,
    borderWidth: 1,
  },
  retrySyncText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
});
