import React, { useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import type { PosterStyleId, UserStats } from '../types';
import { getSolarTermInfo, toZhHantSolarTermText } from '../utils/solarTerm';
import { getStampById, toZhHantPilgrimageText } from '../utils/pilgrimage';
import { POSTER_STYLES, type PosterStyleMeta } from '../utils/posterStyles';
import { getLocalDateString } from '../utils/date';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { fs, rs, vs } from '../theme/responsive';
import { tx } from '../i18n/uiPhrasebook';

export { POSTER_STYLES, type PosterStyleMeta };

const SHARE_QR_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/app/id6762360504'
    : 'https://guowubushi.net';

interface DailyZenPosterProps {
  stats: UserStats;
  language: string;
  selectedStampId?: string;
  posterStyle?: PosterStyleId;
}

const safeStat = (v: number) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);

/**
 * 东方美学「节气日签」海报（4 套样式：素雅宣纸 / 宋瓷青釉 / 朱砂泥金 / 暗夜墨金）
 */
export const DailyZenPoster: React.FC<DailyZenPosterProps> = React.memo(({
  stats,
  language,
  selectedStampId,
  posterStyle = 'xuan_paper',
}) => {
  const palette = POSTER_STYLES.find((p) => p.id === posterStyle) || POSTER_STYLES[0];
  const [todayKey, setTodayKey] = useState(() => getLocalDateString());
  useForegroundInterval(() => {
    const next = getLocalDateString();
    setTodayKey((prev) => (prev === next ? prev : next));
  }, 60000);
  const solarTerm = useMemo(() => getSolarTermInfo(new Date()), [todayKey]);
  const stamp = getStampById(selectedStampId);
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhSolar = (s: string) => (isHant ? toZhHantSolarTermText(s) : s);
  const safeStreak = safeStat(stats.currentStreak);
  const safeCompletedDays = safeStat(stats.completedDays);
  const safeMeditationMin = safeStat(stats.totalMeditationMinutes);
  const safeCaloriesSaved = safeStat(stats.totalCaloriesSaved);
  const safeSeasonColor =
    typeof solarTerm.seasonColor === 'string' && solarTerm.seasonColor.startsWith('#')
      ? solarTerm.seasonColor
      : palette.titleColor;
  const termAccentColor = posterStyle === 'midnight_ink' ? palette.titleColor : safeSeasonColor;
  const sealText = stamp
    ? isZh
      ? (isHant ? toZhHantPilgrimageText(stamp.stampTextZh) : stamp.stampTextZh)
      : tx(language, stamp.stampTextEn)
    : isZh
    ? zhSolar(solarTerm.sealText)
    : isEs
    ? 'SERENO'
    : tx(language, "MINDFUL");

  const dateStr = todayKey.replace(/-/g, '.');

  return (
    <View style={[styles.paper, { backgroundColor: palette.paperBg }]}>
      <View style={[styles.innerFrame, { borderColor: palette.border, backgroundColor: palette.innerBg }]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, minWidth: 0, marginRight: rs(8) }}>
            <Text numberOfLines={1} style={[styles.brandTitle, { color: palette.titleColor }]}>
              {isZh ? (isHant ? '過午不食 · 日簽' : '过午不食 · 日签') : isEs ? 'NoonFast · Nota Zen' : tx(language, "NoonFast · Daily Zen Note")}
            </Text>
            <Text style={[styles.dateText, { color: palette.mutedColor }]}>{dateStr}</Text>
          </View>
          <View style={[styles.termPill, { borderColor: termAccentColor }]}>
            <Text style={[styles.termText, { color: termAccentColor }]}>
              {isZh ? zhSolar(solarTerm.nameZh) : tx(language, solarTerm.nameEn)}
            </Text>
          </View>
        </View>

        <View style={styles.heroRow}>
          <View style={styles.heroLeft}>
            <Text style={[styles.heroLabel, { color: palette.bodyColor }]}>
              {isZh ? (isHant ? '連續節律打卡' : '连续节律打卡') : isEs ? 'Racha Actual' : tx(language, "Current Streak")}
            </Text>
            <View style={styles.streakLine}>
              <Text style={[styles.streakNum, { color: palette.numberColor }]}>{safeStreak}</Text>
              <Text style={[styles.streakUnit, { color: palette.titleColor }]}>{isZh ? '天' : isEs ? 'días' : tx(language, 'days')}</Text>
            </View>
          </View>
          <View style={[styles.sealBox, { borderColor: palette.sealBorder, backgroundColor: palette.sealBg }]}>
            <Text style={[styles.sealText, { color: palette.sealText }]}>{sealText}</Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.metricVal, { color: palette.numberColor }]}>{safeCompletedDays}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.metricLbl, { color: palette.bodyColor }]}>{isZh ? (isHant ? '累計完成' : '累计完成') : isEs ? 'Días' : tx(language, "Days")}</Text>
          </View>
          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.metricVal, { color: palette.numberColor }]}>{safeMeditationMin}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.metricLbl, { color: palette.bodyColor }]}>{isZh ? (isHant ? '靜坐分鐘' : '静坐分钟') : isEs ? 'Min Zen' : tx(language, "Zen Min")}</Text>
          </View>
          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.metricVal, { color: palette.numberColor }]}>{safeCaloriesSaved}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.metricLbl, { color: palette.bodyColor }]}>{isZh ? (isHant ? '節省大卡' : '节省大卡') : isEs ? 'kcal Ahorr.' : tx(language, "kcal Saved")}</Text>
          </View>
        </View>

        <View style={[styles.quoteBlock, { borderColor: palette.border }]}>
          <Text style={[styles.quoteText, { color: palette.titleColor }]}>“{isZh ? zhSolar(solarTerm.quoteZh) : tx(language, solarTerm.quoteEn)}”</Text>
          <Text style={[styles.tipText, { color: palette.bodyColor }]}>{isZh ? zhSolar(solarTerm.tipZh) : tx(language, solarTerm.tipEn)}</Text>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.footerLeft}>
            <Text style={[styles.footerHeading, { color: palette.numberColor }]}>
              {isZh ? (isHant ? '少食知足 · 靜坐觀心' : '少食知足 · 静坐观心') : isEs ? 'Come Ligero · Quieta Mente' : tx(language, "Eat Light · Sit Still")}
            </Text>
            <Text style={[styles.footerSub, { color: palette.mutedColor }]}>guowubushi.net</Text>
          </View>
          <View style={[styles.qrFrame, { backgroundColor: palette.qrBg, borderColor: palette.border }]}>
            <QRCode value={SHARE_QR_URL} size={46} color={palette.qrColor} backgroundColor={palette.qrBg} />
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  paper: {
    width: rs(308),
    maxWidth: '100%',
    backgroundColor: '#F8F3E6',
    borderRadius: rs(18),
    padding: rs(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: vs(6) },
    shadowOpacity: 0.14,
    shadowRadius: rs(12),
    elevation: 6,
  },
  innerFrame: {
    borderWidth: 1,
    borderColor: '#D5CBB6',
    borderRadius: rs(12),
    padding: rs(16),
    backgroundColor: '#FBF8EF',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(14),
  },
  brandTitle: {
    fontSize: fs(14),
    fontWeight: '800',
    color: '#265947',
  },
  dateText: {
    fontSize: fs(11),
    color: '#7B857D',
    marginTop: vs(2),
    fontVariant: ['tabular-nums'],
  },
  termPill: {
    borderWidth: 1,
    borderRadius: rs(12),
    paddingHorizontal: rs(10),
    paddingVertical: vs(4),
    flexShrink: 0,
  },
  termText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: vs(14),
  },
  heroLeft: {
    flex: 1,
    minWidth: 0,
  },
  heroLabel: {
    fontSize: fs(12),
    color: '#5A675F',
    fontWeight: '600',
  },
  streakLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: vs(2),
  },
  streakNum: {
    fontSize: fs(42),
    fontWeight: '900',
    color: '#1F2A24',
    fontVariant: ['tabular-nums'],
  },
  streakUnit: {
    fontSize: fs(14),
    fontWeight: '700',
    color: '#265947',
    marginLeft: rs(4),
  },
  sealBox: {
    width: rs(54),
    height: rs(54),
    borderRadius: rs(8),
    borderWidth: 2,
    borderColor: '#B93A32',
    backgroundColor: '#B93A3214',
    alignItems: 'center',
    justifyContent: 'center',
    padding: rs(4),
    flexShrink: 0,
  },
  sealText: {
    fontSize: fs(11),
    lineHeight: fs(14),
    fontWeight: '900',
    color: '#B93A32',
    textAlign: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(14),
  },
  metricTile: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#EFE9DC',
    borderRadius: rs(10),
    paddingVertical: vs(8),
    paddingHorizontal: rs(4),
    alignItems: 'center',
  },
  metricVal: {
    fontSize: fs(15),
    fontWeight: '800',
    color: '#1F2A24',
    fontVariant: ['tabular-nums'],
  },
  metricLbl: {
    fontSize: fs(10),
    color: '#5A675F',
    marginTop: vs(2),
  },
  quoteBlock: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E4DDD0',
    paddingVertical: vs(10),
    marginBottom: vs(12),
  },
  quoteText: {
    fontSize: fs(13),
    fontWeight: '700',
    color: '#265947',
    textAlign: 'center',
    marginBottom: vs(4),
  },
  tipText: {
    fontSize: fs(11),
    color: '#5A675F',
    textAlign: 'center',
    lineHeight: fs(16),
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flex: 1,
    minWidth: 0,
    marginRight: rs(8),
  },
  footerHeading: {
    fontSize: fs(12),
    fontWeight: '700',
    color: '#1F2A24',
  },
  footerSub: {
    fontSize: fs(10),
    color: '#85918A',
    marginTop: vs(2),
  },
  qrFrame: {
    padding: rs(4),
    backgroundColor: '#FFFDF8',
    borderRadius: rs(6),
    borderWidth: 1,
    borderColor: '#E4DDD0',
  },
});
