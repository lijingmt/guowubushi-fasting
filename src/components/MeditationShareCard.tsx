import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import Svg, {
  Circle,
  Defs,
  Line as SvgLine,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import { shareAsync } from 'expo-sharing';
import type { PosterStyleId, PracticeRecord } from '../types';
import { getSolarTermInfo, toZhHantSolarTermText } from '../utils/solarTerm';
import { getStampById, toZhHantPilgrimageText } from '../utils/pilgrimage';
import { POSTER_STYLES } from '../utils/posterStyles';
import {
  buildMeditationAnalytics,
  buildSmoothCurvePaths,
  getMeditationAnalyticsCopy,
} from '../utils/meditationAnalytics';
import {
  computeAverageMeditationMinutes,
  formatMeditationDurationParts,
  getMeditationRankBadge,
  getMeditationShareCopy,
  getMeditationShareQuote,
} from '../utils/meditationShareFormat';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { getLocalDateString } from '../utils/date';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { tx, txf } from '../i18n/uiPhrasebook';

const SHARE_QR_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/app/id6762360504'
    : 'https://guowubushi.net';
const MINI_CHART_W = 264;
const MINI_CHART_H = 62;

interface MeditationShareCardProps {
  totalMinutes: number;
  sessionCount: number;
  longestSession: number;
  language: string;
  colors: Colors;
  onClose: () => void;
  practiceRecords?: PracticeRecord[];
  todayMinutes?: number;
  selectedStampId?: string;
  initialPosterStyle?: PosterStyleId;
  practitionerBadge?: string | null;
}

/**
 * 东方美学「静坐禅录」分享雅笺（4 套水墨宣纸主题 + 14日频率曲线 + 打坐类型 + 近期行程 + 节气印章）
 */
export const MeditationShareCard: React.FC<MeditationShareCardProps> = React.memo(({
  totalMinutes,
  sessionCount,
  longestSession,
  language,
  colors,
  onClose,
  practiceRecords = [],
  todayMinutes = 0,
  selectedStampId,
  initialPosterStyle = 'xuan_paper',
  practitionerBadge = null,
}) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const rawShareGradId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const shareCurveGradId = `medShareCurveGrad_${rawShareGradId}`;
  const viewRef = useRef<View>(null);
  const [posterStyle, setPosterStyle] = useState<PosterStyleId>(initialPosterStyle);
  const [isSharing, setIsSharing] = useState(false);
  const [todayKey, setTodayKey] = useState(() => getLocalDateString());
  useForegroundInterval(() => {
    const next = getLocalDateString();
    setTodayKey((prev) => (prev === next ? prev : next));
  }, 60000);
  const mountedRef = useRef(true);
  const sharingRef = useRef(false);
  const captureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (captureTimerRef.current) {
        clearTimeout(captureTimerRef.current);
        captureTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    setPosterStyle(initialPosterStyle);
  }, [initialPosterStyle]);

  const palette = useMemo(
    () => POSTER_STYLES.find((p) => p.id === posterStyle) || POSTER_STYLES[0],
    [posterStyle]
  );
  const copy = useMemo(() => getMeditationShareCopy(language), [language]);
  const analyticsCopy = useMemo(() => getMeditationAnalyticsCopy(language), [language]);

  const analytics = useMemo(
    () =>
      buildMeditationAnalytics(practiceRecords, {
        today: todayKey,
        windowDays: 14,
        fallbackTotalMinutes: totalMinutes,
        fallbackSessionCount: sessionCount,
        fallbackLongestSession: longestSession,
        language,
        maxItinerary: 3,
      }),
    [practiceRecords, todayKey, totalMinutes, sessionCount, longestSession, language]
  );

  const miniCurve = useMemo(
    () =>
      buildSmoothCurvePaths(
        analytics.frequencySeries,
        MINI_CHART_W,
        MINI_CHART_H,
        8,
        8,
        10
      ),
    [analytics.frequencySeries]
  );

  const effectiveTotal = analytics.summary.totalMinutes;
  const effectiveSessions = analytics.summary.sessionCount;
  const effectiveLongest = analytics.summary.longestSession;
  const safeTodayProp =
    Number.isFinite(todayMinutes) && todayMinutes > 0 ? todayMinutes : 0;
  const effectiveToday = Math.max(safeTodayProp, analytics.summary.todayMinutes);

  const heroParts = formatMeditationDurationParts(effectiveTotal, language);
  const longestParts = formatMeditationDurationParts(effectiveLongest, language);
  const avgMinutes = computeAverageMeditationMinutes(effectiveTotal, effectiveSessions);
  const avgParts = formatMeditationDurationParts(avgMinutes, language);
  const todayParts = formatMeditationDurationParts(effectiveToday, language);
  const peakParts = formatMeditationDurationParts(analytics.summary.peakDayMinutes, language);
  const rankBadge = getMeditationRankBadge(effectiveTotal, language);
  const quoteObj = getMeditationShareQuote(effectiveTotal, language);

  const solarTerm = useMemo(() => getSolarTermInfo(new Date()), [todayKey]);
  const stamp = getStampById(selectedStampId);
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');

  const sealText = stamp
    ? isZh
      ? (isHant ? toZhHantPilgrimageText(stamp.stampTextZh) : stamp.stampTextZh)
      : tx(language, stamp.stampTextEn)
    : copy.defaultSeal;

  const dateStr = todayKey.replace(/-/g, '.');

  const getStyleDisplayName = (st: (typeof POSTER_STYLES)[number]) =>
    isZh ? st.nameZh : isEs ? st.nameEs : tx(language, st.nameEn);

  const shareMeditation = async () => {
    if (sharingRef.current) return;
    sharingRef.current = true;
    setIsSharing(true);
    void Haptics.selectionAsync().catch(() => {});
    try {
      await new Promise<void>((resolve) => {
        if (captureTimerRef.current) clearTimeout(captureTimerRef.current);
        captureTimerRef.current = setTimeout(() => {
          captureTimerRef.current = null;
          resolve();
        }, 120);
      });
      if (!mountedRef.current) return;
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (!uri) {
        throw new Error('captureRef returned empty URI');
      }
      if (!mountedRef.current) return;
      await shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: copy.shareDialogTitle,
      });
    } catch (error) {
      if (__DEV__) console.error('Error sharing meditation card:', error);
      if (!mountedRef.current) return;
      const fallbackText = isZh
        ? (isHant
            ? `我在「過午不食」累計靜坐 ${heroParts.compact}（${effectiveSessions}次，最長 ${longestParts.compact}）。少食知足 · 靜坐觀心：${SHARE_QR_URL}`
            : `我在「过午不食」累计静坐 ${heroParts.compact}（${effectiveSessions}次，最长 ${longestParts.compact}）。少食知足 · 静坐观心：${SHARE_QR_URL}`)
        : isEs
        ? `Llevo ${heroParts.compact} de meditación en NoonFast (${effectiveSessions} sesiones). ${SHARE_QR_URL}`
        : txf(language, "I've completed {0} of meditation in NoonFast ({1} sessions). https://guowubushi.net", heroParts.compact, effectiveSessions);
      try {
        await Share.share({ message: fallbackText });
      } catch {
        // user cancelled
      }
    } finally {
      sharingRef.current = false;
      if (mountedRef.current) setIsSharing(false);
    }
  };

  const renderPosterCard = (isPreview = false) => (
    <View style={[styles.paper, isPreview && { maxWidth: '100%' }, { backgroundColor: palette.paperBg }]}>
      <View
        style={[
          styles.innerFrame,
          { borderColor: palette.border, backgroundColor: palette.innerBg },
        ]}
      >
        {/* Subtle SVG Ink-Wash Layer: Zen Enso + Distant Mountains + Corner Framing */}
        <Svg
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          viewBox="0 0 300 480"
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        >
          <Circle
            cx={224}
            cy={122}
            r={62}
            stroke={palette.titleColor}
            strokeOpacity={0.085}
            strokeWidth={11}
            strokeDasharray="330 62"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 0 398 Q 58 354 128 378 T 250 356 L 300 375 L 300 425 L 0 425 Z"
            fill={palette.titleColor}
            fillOpacity={0.045}
          />
          <Path
            d="M 0 408 Q 85 376 172 396 T 300 382 L 300 425 L 0 425 Z"
            fill={palette.titleColor}
            fillOpacity={0.03}
          />
          <Path
            d="M 10 22 L 10 10 L 22 10 M 278 10 L 290 10 L 290 22 M 10 458 L 10 470 L 22 470 M 278 470 L 290 470 L 290 458"
            stroke={palette.border}
            strokeOpacity={0.65}
            strokeWidth={1.5}
            fill="none"
          />
        </Svg>

        {/* Header Row: Brand + Date/Solar Term + Traditional Vermilion Seal */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={[styles.brandTitle, { color: palette.titleColor }]}>
              {copy.brandTitle}
            </Text>
            <View style={styles.metaLine}>
              <Text style={[styles.dateText, { color: palette.mutedColor }]}>{dateStr}</Text>
              <View
                style={[
                  styles.termPill,
                  { borderColor: palette.border, backgroundColor: palette.tileBg },
                ]}
              >
                <Text style={[styles.termText, { color: palette.titleColor }]}>
                  {isZh ? (isHant ? toZhHantSolarTermText(solarTerm.nameZh) : solarTerm.nameZh) : tx(language, solarTerm.nameEn)}
                </Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.sealBox,
              { borderColor: palette.sealBorder, backgroundColor: palette.sealBg },
            ]}
          >
            <Text style={[styles.sealText, { color: palette.sealText }]}>{sealText}</Text>
          </View>
        </View>

        {/* Optional Practitioner / Monastery Identity Pill */}
        {practitionerBadge ? (
          <View
            style={[
              styles.affiliationPill,
              { backgroundColor: palette.tileBg, borderColor: palette.border },
            ]}
          >
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[styles.affiliationText, { color: palette.bodyColor }]}
            >
              {practitionerBadge}
            </Text>
          </View>
        ) : null}

        {/* Hero Meditation Duration Block */}
        <View style={styles.heroBlock}>
          <View style={styles.heroEyebrowRow}>
            <Text style={[styles.heroLabel, { color: palette.bodyColor }]}>
              {copy.heroLabel}
            </Text>
            <View
              style={[
                styles.rankChip,
                {
                  borderColor: safeHexAlpha(palette.titleColor, '55'),
                  backgroundColor: safeHexAlpha(palette.titleColor, '14'),
                },
              ]}
            >
              <Text style={[styles.rankChipText, { color: palette.titleColor }]}>
                {rankBadge}
              </Text>
            </View>
          </View>

          <View style={styles.heroReadoutLine}>
            {heroParts.hours > 0 ? (
              <>
                <Text style={[styles.heroNumber, { color: palette.numberColor }]}>
                  {heroParts.hours}
                </Text>
                <Text style={[styles.heroUnit, { color: palette.titleColor }]}>
                  {heroParts.hoursUnit}
                </Text>
                {heroParts.minutes > 0 ? (
                  <>
                    <Text
                      style={[
                        styles.heroNumber,
                        styles.heroNumberGap,
                        { color: palette.numberColor },
                      ]}
                    >
                      {heroParts.minutes}
                    </Text>
                    <Text style={[styles.heroUnit, { color: palette.titleColor }]}>
                      {heroParts.shortMinutesUnit}
                    </Text>
                  </>
                ) : null}
              </>
            ) : (
              <>
                <Text style={[styles.heroNumber, { color: palette.numberColor }]}>
                  {heroParts.minutes}
                </Text>
                <Text style={[styles.heroUnit, { color: palette.titleColor }]}>
                  {heroParts.minutesUnit}
                </Text>
              </>
            )}
          </View>

          {effectiveToday > 0 ? (
            <View style={[styles.todayPill, { backgroundColor: palette.tileBg }]}>
              <Text style={[styles.todayPillText, { color: palette.bodyColor }]}>
                {copy.todayPrefix} · {todayParts.compact}
              </Text>
            </View>
          ) : null}
        </View>

        {/* 3-Column Metrics Strip */}
        <View style={styles.metricsRow}>
          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.76} style={[styles.metricVal, { color: palette.numberColor }]}>
              {effectiveSessions}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.76} style={[styles.metricLbl, { color: palette.bodyColor }]}>
              {copy.sessionsLabel}
            </Text>
          </View>

          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.76} style={[styles.metricVal, { color: palette.numberColor }]}>
              {longestParts.compact}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.76} style={[styles.metricLbl, { color: palette.bodyColor }]}>
              {copy.longestLabel}
            </Text>
          </View>

          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.76} style={[styles.metricVal, { color: palette.numberColor }]}>
              {avgParts.compact}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.76} style={[styles.metricLbl, { color: palette.bodyColor }]}>
              {copy.averageLabel}
            </Text>
          </View>
        </View>

        {/* Mini 14-Day Frequency Curve */}
        <View
          style={[
            styles.miniModuleBox,
            { backgroundColor: palette.tileBg, borderColor: palette.border },
          ]}
        >
          <View style={styles.miniModuleHeader}>
            <Text style={[styles.miniModuleTitle, { color: palette.titleColor }]}>
              {analyticsCopy.curveTitle} ({analyticsCopy.window14})
            </Text>
            <Text style={[styles.miniModuleMeta, { color: palette.mutedColor }]}>
              {analyticsCopy.activeDaysFmt(
                analytics.summary.activeDaysInWindow,
                analytics.summary.windowDays
              )}
              {analytics.summary.peakDayMinutes > 0
                ? ` · ${analyticsCopy.peakPrefix} ${peakParts.compact}`
                : ''}
            </Text>
          </View>

          <Svg
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            width="100%"
            height={vs(56)}
            viewBox={`0 0 ${MINI_CHART_W} ${MINI_CHART_H}`}
          >
            <Defs>
              <SvgLinearGradient id={shareCurveGradId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={palette.titleColor} stopOpacity={0.28} />
                <Stop offset="100%" stopColor={palette.titleColor} stopOpacity={0.02} />
              </SvgLinearGradient>
            </Defs>
            {Number.isFinite(miniCurve.baselineY) ? (
              <SvgLine
                x1={8}
                y1={miniCurve.baselineY}
                x2={MINI_CHART_W - 8}
                y2={miniCurve.baselineY}
                stroke={palette.border}
                strokeWidth={1}
              />
            ) : null}
            <Path d={miniCurve.areaPath} fill={`url(#${shareCurveGradId})`} />
            <Path
              d={miniCurve.linePath}
              stroke={palette.titleColor}
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
            />
            {miniCurve.coords.map((pt, idx) =>
              (pt.minutes > 0 || pt.isToday) && Number.isFinite(pt.x) && Number.isFinite(pt.y) ? (
                <Circle
                  key={`share-pt-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.isToday ? 3.4 : pt.minutes > 0 ? 2.5 : 1.8}
                  fill={pt.minutes > 0 ? palette.titleColor : palette.border}
                  stroke={palette.tileBg}
                  strokeWidth={1.1}
                />
              ) : null
            )}
          </Svg>
        </View>

        {/* Meditation Type Capsule Breakdown */}
        {analytics.typeBreakdown.length > 0 ? (
          <View style={styles.miniSection}>
            <Text style={[styles.miniLabelRow, { color: palette.bodyColor }]}>
              {analyticsCopy.typesTitle}
            </Text>
            <View style={[styles.stackedTrack, { backgroundColor: palette.tileBg }]}>
              {analytics.typeBreakdown.map((b) => (
                <View
                  key={b.key}
                  style={{
                    flex: Math.max(1, b.minutes > 0 ? b.minutes : b.count),
                    backgroundColor: b.color,
                    height: '100%',
                  }}
                />
              ))}
            </View>
            <View style={styles.typeChipsWrap}>
              {analytics.typeBreakdown.slice(0, 3).map((b) => (
                <Text
                  key={b.key}
                  style={[styles.typeInlineTag, { color: palette.bodyColor }]}
                >
                  {b.icon} {b.label} {b.percentage}%
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        {/* Recent Concrete Itinerary Timeline (up to 3 sessions) */}
        {analytics.recentItinerary.length > 0 ? (
          <View
            style={[
              styles.itineraryCard,
              { backgroundColor: palette.tileBg, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.miniLabelRow, { color: palette.titleColor, marginBottom: vs(4) }]}>
              {analyticsCopy.itineraryTitle}
            </Text>
            {analytics.recentItinerary.slice(0, 3).map((item, idx) => (
              <View
                key={item.id}
                style={[
                  styles.itineraryRow,
                  idx < Math.min(3, analytics.recentItinerary.length) - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: palette.border,
                  },
                ]}
              >
                <View style={styles.itineraryLeft}>
                  <View
                    style={[styles.itineraryDot, { backgroundColor: item.typeColor }]}
                  />
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={[styles.itineraryText, { color: palette.bodyColor }]}
                  >
                    {item.dateLabel} {item.timeLabel} · {item.typeIcon} {item.typeLabel}
                    {item.scriptureLabel ? ` · ${item.scriptureLabel}` : ''}
                  </Text>
                </View>
                <Text style={[styles.itineraryDuration, { color: palette.numberColor }]}>
                  {item.durationCompact}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Classical Zen Quote Block */}
        <View style={[styles.quoteBlock, { borderColor: palette.border }]}>
          <Text style={[styles.quoteText, { color: palette.titleColor }]}>
            “{quoteObj.quote}”
          </Text>
          <Text style={[styles.quoteSource, { color: palette.mutedColor }]}>
            —— {quoteObj.source}
          </Text>
        </View>

        {/* Footer Brand + Download QR */}
        <View style={styles.footerRow}>
          <View style={styles.footerLeft}>
            <Text style={[styles.footerHeading, { color: palette.numberColor }]}>
              {copy.footerTagline}
            </Text>
            <Text style={[styles.footerSub, { color: palette.mutedColor }]}>
              guowubushi.net
            </Text>
          </View>
          <View
            style={[
              styles.qrFrame,
              { backgroundColor: palette.qrBg, borderColor: palette.border },
            ]}
          >
            <QRCode
              value={SHARE_QR_URL}
              size={42}
              color={palette.qrColor}
              backgroundColor={palette.qrBg}
            />
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View
        accessibilityViewIsModal
        style={[
          styles.modalOverlay,
          {
            paddingLeft: Math.max(rs(16), insets.left),
            paddingRight: Math.max(rs(16), insets.right),
          },
        ]}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              maxWidth: Math.min(rl.modalMaxWidth, rs(460)),
              marginBottom: Math.max(0, insets.bottom),
            },
            rl.isNarrowCover && { paddingHorizontal: rs(10) },
          ]}
        >
          {/* High-contrast Modal Header */}
          <View style={styles.modalHeader}>
            <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.84} style={[styles.modalTitle, { color: colors.text }]}>
              {copy.modalTitle}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={copy.cancelBtn}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={[styles.closeButton, { backgroundColor: colors.backgroundSecondary }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.closeButtonText, { color: colors.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Card Preview */}
            <View style={[styles.previewWrap, { width: '100%' }]}>{renderPosterCard(true)}</View>

            {/* 4 Eastern Poster Swatches */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.swatchScroll}
              contentContainerStyle={styles.swatchRow}
            >
              {POSTER_STYLES.map((st) => {
                const active = posterStyle === st.id;
                return (
                  <TouchableOpacity
                    key={st.id}
                    accessibilityRole="button"
                    accessibilityLabel={getStyleDisplayName(st)}
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setPosterStyle(st.id);
                    }}
                    style={[
                      styles.swatchPill,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active
                          ? safeHexAlpha(colors.primary, '1C')
                          : colors.backgroundSecondary,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.swatchDot,
                        { backgroundColor: st.paperBg, borderColor: st.titleColor },
                      ]}
                    />
                    <Text
                      style={[
                        styles.swatchLabel,
                        { color: active ? colors.primary : colors.text },
                      ]}
                    >
                      {getStyleDisplayName(st)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </ScrollView>

          {/* Bottom Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={copy.cancelBtn}
              accessibilityState={{ disabled: isSharing }}
              style={[
                styles.actionBtn,
                styles.cancelBtn,
                { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
              ]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              disabled={isSharing}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.cancelBtnText, { color: colors.text }]}>
                {copy.cancelBtn}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={copy.shareBtn}
              accessibilityState={{ busy: isSharing, disabled: isSharing }}
              style={[
                styles.actionBtn,
                styles.shareBtn,
                { backgroundColor: colors.primary },
              ]}
              onPress={shareMeditation}
              disabled={isSharing}
            >
              {isSharing ? (
                <View style={styles.sharingRow}>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.shareBtnText}>{copy.sharingBtn}</Text>
                </View>
              ) : (
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.shareBtnText}>{copy.shareBtn}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Off-screen opaque capture container */}
      <View ref={viewRef} collapsable={false} style={styles.hiddenCard}>
        {renderPosterCard()}
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 14, 12, 0.64)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: rs(16),
    paddingVertical: vs(18),
  },
  modalSheet: {
    width: '94%',
    maxWidth: rs(382),
    maxHeight: '92%',
    borderRadius: rs(22),
    borderWidth: 1,
    paddingHorizontal: rs(14),
    paddingTop: vs(14),
    paddingBottom: vs(14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: vs(10) },
    shadowOpacity: 0.28,
    shadowRadius: rs(18),
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(8),
    paddingHorizontal: rs(4),
  },
  modalTitle: {
    fontSize: fs(16),
    fontWeight: '800',
    flex: 1,
    flexShrink: 1,
    paddingRight: rs(8),
  },
  closeButton: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  closeButtonText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: vs(4),
  },
  previewWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(10),
  },
  swatchScroll: {
    maxHeight: vs(40),
    marginBottom: vs(8),
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    paddingHorizontal: rs(4),
  },
  swatchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
    borderRadius: rs(10),
    borderWidth: 1,
  },
  swatchDot: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    borderWidth: 1,
  },
  swatchLabel: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: rs(10),
    marginTop: vs(2),
  },
  actionBtn: {
    paddingVertical: vs(12),
    paddingHorizontal: rs(10),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
  },
  shareBtn: {
    flex: 1.7,
  },
  cancelBtnText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  shareBtnText: {
    color: '#fff',
    fontSize: fs(14),
    fontWeight: '800',
  },
  sharingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
  },
  hiddenCard: {
    position: 'absolute',
    top: -2400,
    left: 0,
    opacity: 1,
    backgroundColor: 'transparent',
  },
  paper: {
    width: rs(316),
    borderRadius: rs(18),
    padding: rs(10),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: vs(6) },
    shadowOpacity: 0.16,
    shadowRadius: rs(12),
    elevation: 6,
  },
  innerFrame: {
    borderWidth: 1,
    borderRadius: rs(12),
    padding: rs(14),
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: vs(8),
  },
  headerLeft: {
    flex: 1,
    paddingRight: rs(8),
  },
  brandTitle: {
    fontSize: fs(13),
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    marginTop: vs(3),
  },
  dateText: {
    fontSize: fs(10.5),
    fontVariant: ['tabular-nums'],
  },
  termPill: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(6),
    paddingVertical: vs(1),
  },
  termText: {
    fontSize: fs(9.5),
    fontWeight: '700',
  },
  sealBox: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(7),
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: rs(3),
  },
  sealText: {
    fontSize: fs(10),
    lineHeight: fs(12.5),
    fontWeight: '900',
    textAlign: 'center',
  },
  affiliationPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: rs(9),
    paddingHorizontal: rs(8),
    paddingVertical: vs(3),
    marginBottom: vs(8),
    maxWidth: '100%',
  },
  affiliationText: {
    fontSize: fs(10),
    fontWeight: '600',
  },
  heroBlock: {
    marginBottom: vs(9),
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(2),
  },
  heroLabel: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  rankChip: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(7),
    paddingVertical: vs(1.5),
  },
  rankChipText: {
    fontSize: fs(9.5),
    fontWeight: '800',
  },
  heroReadoutLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: vs(1),
  },
  heroNumber: {
    fontSize: fs(34),
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    lineHeight: fs(40),
  },
  heroNumberGap: {
    marginLeft: rs(6),
  },
  heroUnit: {
    fontSize: fs(13),
    fontWeight: '700',
    marginLeft: rs(3),
  },
  todayPill: {
    alignSelf: 'flex-start',
    borderRadius: rs(8),
    paddingHorizontal: rs(8),
    paddingVertical: vs(2.5),
    marginTop: vs(3),
  },
  todayPillText: {
    fontSize: fs(10),
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: rs(6),
    marginBottom: vs(9),
  },
  metricTile: {
    flex: 1,
    minWidth: 0,
    borderRadius: rs(9),
    paddingVertical: vs(6.5),
    paddingHorizontal: rs(4),
    alignItems: 'center',
  },
  metricVal: {
    fontSize: fs(13),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricLbl: {
    fontSize: fs(9.5),
    marginTop: vs(2),
    textAlign: 'center',
  },
  miniModuleBox: {
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(9),
    paddingTop: vs(7),
    paddingBottom: vs(5),
    marginBottom: vs(8),
  },
  miniModuleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(6),
    marginBottom: vs(2),
  },
  miniModuleTitle: {
    fontSize: fs(10.5),
    fontWeight: '800',
  },
  miniModuleMeta: {
    fontSize: fs(9.5),
    fontVariant: ['tabular-nums'],
  },
  miniSection: {
    marginBottom: vs(8),
  },
  miniLabelRow: {
    fontSize: fs(10.5),
    fontWeight: '800',
    marginBottom: vs(4),
  },
  stackedTrack: {
    flexDirection: 'row',
    height: vs(6),
    borderRadius: rs(3),
    overflow: 'hidden',
    gap: 1.5,
    marginBottom: vs(5),
  },
  typeChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  typeInlineTag: {
    fontSize: fs(9.5),
    fontWeight: '600',
  },
  itineraryCard: {
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(9),
    paddingVertical: vs(7),
    marginBottom: vs(9),
  },
  itineraryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: vs(3.5),
    gap: rs(6),
  },
  itineraryLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
  },
  itineraryDot: {
    width: rs(5.5),
    height: rs(5.5),
    borderRadius: rs(2.75),
  },
  itineraryText: {
    flex: 1,
    fontSize: fs(9.5),
    fontWeight: '600',
  },
  itineraryDuration: {
    fontSize: fs(10),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quoteBlock: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: vs(7),
    marginBottom: vs(9),
  },
  quoteText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: fs(16),
  },
  quoteSource: {
    fontSize: fs(9.5),
    textAlign: 'center',
    marginTop: vs(2),
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flex: 1,
    minWidth: 0,
    paddingRight: rs(8),
  },
  footerHeading: {
    fontSize: fs(11.5),
    fontWeight: '800',
  },
  footerSub: {
    fontSize: fs(9.5),
    marginTop: vs(2),
  },
  qrFrame: {
    padding: rs(4),
    borderRadius: rs(8),
    borderWidth: 1,
  },
});
