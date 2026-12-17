import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import { getSeasonalNutritionGuide, toZhHantSolarTermText } from '../utils/solarTerm';
import { RefeedRitualModal } from './RefeedRitualModal';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';

interface SeasonalNutritionCardProps {
  compact?: boolean;
}

/**
 * 「节气食养与复食建议」：告诉用户在进食窗吃什么最抗饿、复食第一口吃什么护胃
 */
export const SeasonalNutritionCard: React.FC<SeasonalNutritionCardProps> = React.memo(({ compact = false }) => {
  const { colors, language, settings } = useApp();
  const [showRefeed, setShowRefeed] = useState(false);
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantSolarTermText(s) : s);
  const [todayKey, setTodayKey] = useState(() => getLocalDateString());
  const handleCloseRefeed = useCallback(() => setShowRefeed(false), []);
  useForegroundInterval(() => {
    const next = getLocalDateString();
    setTodayKey((prev) => (prev === next ? prev : next));
  }, 60000);
  const guide = useMemo(() => getSeasonalNutritionGuide(new Date()), [todayKey]);
  const safeSeasonColor = /^#[0-9A-Fa-f]{6}$/.test(guide.solarTerm.seasonColor)
    ? guide.solarTerm.seasonColor
    : /^#[0-9A-Fa-f]{6}$/.test(colors.primary)
    ? colors.primary
    : '#265947';
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#265947';
  const targetFastHours =
    typeof settings?.customFastingHours === 'number' &&
    Number.isFinite(settings.customFastingHours) &&
    settings.customFastingHours >= 12 &&
    settings.customFastingHours <= 48
      ? settings.customFastingHours
      : 16;

  const combos = isZh
    ? (Array.isArray(guide.mealCombosZh) ? guide.mealCombosZh : []).map(zhText)
    : (Array.isArray(guide.mealCombosEn) ? guide.mealCombosEn : []).map((s) => tx(language, s));
  const drinks = isZh
    ? (Array.isArray(guide.afternoonDrinksZh) ? guide.afternoonDrinksZh : []).map(zhText)
    : (Array.isArray(guide.afternoonDrinksEn) ? guide.afternoonDrinksEn : []).map((s) => tx(language, s));

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {isHant
            ? `🥣 ${zhText(guide.solarTerm.nameZh)}食養 · 抗餓與復食`
            : isZh
            ? `🥣 ${guide.solarTerm.nameZh}食养 · 抗饿与复食`
            : isEs
            ? `🥣 Nutrición Estacional`
            : txf(language, "🥣 {0} Nutrition", tx(language, guide.solarTerm.nameEn))}
        </Text>
        <View style={[styles.seasonPill, { backgroundColor: safeHexAlpha(safeSeasonColor, '1C') }]}>
          <Text style={[styles.seasonText, { color: safeSeasonColor }]}>
            {isZh ? zhText(guide.seasonZh) : tx(language, guide.seasonEn)}
          </Text>
        </View>
      </View>

      {!compact && (
        <View style={[styles.sectionBox, { backgroundColor: colors.backgroundSecondary }]}>
          <Text style={[styles.sectionHeading, { color: colors.primary }]}>
            {isHant
              ? '早午抗餓搭配（減緩下午饞意）'
              : isZh
              ? '早午抗饿搭配（减缓下午馋意）'
              : isEs
              ? 'Ideas Saciantes de Día'
              : tx(language, "Satiating Meal Ideas")}
          </Text>
          {combos.map((line, i) => (
            <Text key={i} style={[styles.bodyText, { color: colors.text }]}>
              • {line}
            </Text>
          ))}
        </View>
      )}

      <View style={[styles.sectionBox, { backgroundColor: colors.backgroundSecondary }]}>
        <Text style={[styles.sectionHeading, { color: colors.warning }]}>
          {isHant
            ? '破食 / 復食第一口'
            : isZh
            ? '破食 / 复食第一口'
            : isEs
            ? 'Primer Bocado al Romper el Ayuno'
            : tx(language, "Gentle Refeed First Bite")}
        </Text>
        <Text style={[styles.bodyText, { color: colors.text }]}>
          {isZh ? zhText(guide.refeedFirstBiteZh) : tx(language, guide.refeedFirstBiteEn)}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            isHant
              ? '🍵 開啟 3 步溫潤開食儀式 →'
              : isZh
              ? '🍵 开启 3 步温润开食仪式 →'
              : isEs
              ? '🍵 Ritual de Reapertura (3 Pasos) →'
              : tx(language, '🍵 Start 3-Step Mindful Refeed Ritual →')
          }
          style={[styles.ritualBtn, { backgroundColor: safeHexAlpha(primaryHex, '16'), borderColor: safeHexAlpha(primaryHex, '44') }]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setShowRefeed(true);
          }}
        >
          <Text style={[styles.ritualBtnText, { color: colors.primary }]}>
            {isHant
              ? '🍵 開啟 3 步溫潤開食儀式 →'
              : isZh
              ? '🍵 开启 3 步温润开食仪式 →'
              : isEs
              ? '🍵 Ritual de Reapertura (3 Pasos) →'
              : tx(language, "🍵 Start 3-Step Mindful Refeed Ritual →")}
          </Text>
        </TouchableOpacity>
      </View>

      <RefeedRitualModal
        visible={showRefeed}
        fastingHours={targetFastHours}
        onClose={handleCloseRefeed}
      />

      <View style={styles.drinksRow}>
        <Text style={[styles.drinksLabel, { color: colors.textSecondary }]}>
          {isHant ? '午後零卡推薦：' : isZh ? '午后零卡推荐：' : isEs ? 'Té / Agua por la Tarde:' : tx(language, "Afternoon Tea/Water:")}
        </Text>
        <View style={styles.chipsWrap}>
          {drinks.map((drink, idx) => (
            <View key={`${drink}_${idx}`} style={[styles.chip, { backgroundColor: safeHexAlpha(primaryHex, '14') }]}>
              <Text style={[styles.chipText, { color: colors.primary }]}>{drink}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(16),
    borderWidth: 1,
    padding: rs(14),
    marginBottom: vs(14),
    gap: vs(10),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  title: {
    fontSize: fs(15),
    fontWeight: '800',
    flexShrink: 1,
    minWidth: 0,
  },
  seasonPill: {
    flexShrink: 0,
    borderRadius: rs(10),
    paddingHorizontal: rs(8),
    paddingVertical: vs(3),
  },
  seasonText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  sectionBox: {
    borderRadius: rs(12),
    padding: rs(10),
    gap: vs(4),
  },
  sectionHeading: {
    fontSize: fs(12),
    fontWeight: '800',
    marginBottom: vs(2),
  },
  bodyText: {
    fontSize: fs(12),
    lineHeight: fs(18),
  },
  drinksRow: {
    gap: vs(6),
  },
  drinksLabel: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  chip: {
    borderRadius: rs(10),
    paddingHorizontal: rs(9),
    paddingVertical: vs(4),
  },
  chipText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  ritualBtn: {
    marginTop: vs(6),
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
    alignItems: 'center',
  },
  ritualBtnText: {
    fontSize: fs(11.5),
    fontWeight: '800',
    textAlign: 'center',
  },
});
