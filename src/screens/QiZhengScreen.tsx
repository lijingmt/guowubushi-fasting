import React, { useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { safeHexAlpha as themeSafeHexAlpha } from '../theme/colors';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import {
  MERIDIAN_SLOTS,
  getQiZheng24HourSchedule,
  localizeQiZhengResonance,
  localizeQiZhengSeasonLabel,
  localizeQiZhengWangXiangGuidance,
  toZhHantQiZhengText,
  type QiZhengCycleOrigin,
} from '../utils/qizheng';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useForegroundInterval } from '../hooks/useForegroundInterval';

const INNER_CLOCK_LABELS = ['12a', '2a', '4a', '6a', '8a', '10a', '12p', '2p', '4p', '6p', '8p', '10p'] as const;
const angleForHour = (h: number) => ((h / 24) * 2 * Math.PI) - Math.PI / 2;

export const QiZhengScreen: React.FC = React.memo(() => {
  const { colors, language } = useApp();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantQiZhengText(s) : s);

  const [now, setNow] = useState(() => new Date());
  const [origin, setOrigin] = useState<QiZhengCycleOrigin>('sunrise_6');
  const [selectedHour, setSelectedHour] = useState<number>(() => new Date().getHours());
  const userPinnedHourRef = useRef(false);

  useForegroundInterval(() => {
    const nextNow = new Date();
    setNow((prev) =>
      prev.getHours() === nextNow.getHours() &&
      prev.getDate() === nextNow.getDate() &&
      prev.getMonth() === nextNow.getMonth()
        ? prev
        : nextNow
    );
    if (!userPinnedHourRef.current) {
      setSelectedHour(nextNow.getHours());
    }
  }, 30000);

  const currentHour = now.getHours();
  const todayStr = getLocalDateString(now);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- todayStr already captures local calendar day changes cleanly
  const schedule = useMemo(() => getQiZheng24HourSchedule(now, origin), [todayStr, origin]);
  const safeSelectedHour = Number.isFinite(selectedHour)
    ? Math.max(0, Math.min(23, Math.floor(selectedHour)))
    : 0;
  const selected = schedule[safeSelectedHour] || schedule[0];

  const safeHexAlpha = themeSafeHexAlpha;

  const rawWidth = rl.isDualColumn ? rl.columnWidth : rl.effectiveContentWidth;
  const safeWidth = Number.isFinite(rawWidth) ? rawWidth : 340;
  const dialSize = Math.max(220, Math.min(safeWidth - 20, 320));
  const cx = dialSize / 2;
  const cy = dialSize / 2;
  const outerR = dialSize * 0.41;
  const innerR = dialSize * 0.27;
  const centerR = dialSize * 0.165;

  const selectedAngle = angleForHour(selected.hour);
  const handX = cx + Math.cos(selectedAngle) * (outerR - 14);
  const handY = cy + Math.sin(selectedAngle) * (outerR - 14);

  const dialColumn = (
    <Card style={styles.dialCard}>
      {!isZh && (
        <View style={[styles.bridgeBanner, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
          <Text style={[styles.bridgeBannerText, { color: colors.textSecondary }]}>
            {isEs
              ? 'Une el Reloj Corporal de la MTC (2,000 años) y los Cinco Elementos con el Ayuno Circadiano 24h.'
              : tx(language, "Combines the 2,000-year-old TCM Organ Clock (Zi-Wu Liu-Zhu) & Five-Element cycles with modern 24h Circadian Fasting.")}
          </Text>
        </View>
      )}
      {/* 起算制式切换 */}
      <View accessibilityRole="tablist" style={[styles.originToggle, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
        <TouchableOpacity
          accessibilityRole="tab"
          accessibilityState={{ selected: origin === 'sunrise_6' }}
          accessibilityLabel={isZh ? '卯正日出 06:00 起算' : isEs ? 'Amanecer · 06:00' : tx(language, "Sunrise · 6:00 AM")}
          style={[styles.originBtn, origin === 'sunrise_6' && { backgroundColor: colors.primary }]}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setOrigin('sunrise_6');
          }}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.originBtnText, { color: origin === 'sunrise_6' ? '#FFF' : colors.textSecondary }]}>
            {isZh ? '卯正日出 06:00 起算' : isEs ? 'Amanecer · 06:00' : tx(language, "Sunrise · 6:00 AM")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="tab"
          accessibilityState={{ selected: origin === 'midnight_0' }}
          accessibilityLabel={isHant ? '子正零點 00:00 起算' : isZh ? '子正零点 00:00 起算' : isEs ? 'Medianoche · 00:00' : tx(language, "Midnight · 12:00 AM")}
          style={[styles.originBtn, origin === 'midnight_0' && { backgroundColor: colors.primary }]}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setOrigin('midnight_0');
          }}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.originBtnText, { color: origin === 'midnight_0' ? '#FFF' : colors.textSecondary }]}>
            {isHant ? '子正零點 00:00 起算' : isZh ? '子正零点 00:00 起算' : isEs ? 'Medianoche · 00:00' : tx(language, "Midnight · 12:00 AM")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 季节与当日主曜 */}
      <View style={styles.metaRow}>
        <View style={[styles.metaChip, { backgroundColor: safeHexAlpha(colors.primary, '16') }]}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.metaChipText, { color: colors.primary }]}>
            {isZh
              ? zhText(`${selected.seasonLabelZh} · 今日主曜：${selected.dayRuler.shortZh}`)
              : isEs
              ? `${localizeQiZhengSeasonLabel(selected, language)} · Regente: ${tx(language, selected.dayRuler.shortEn)}`
              : txf(language, "{0} · Day Ruler: {1}", localizeQiZhengSeasonLabel(selected, language), tx(language, selected.dayRuler.shortEn))}
          </Text>
        </View>
        {selectedHour !== currentHour && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isZh ? '回此刻' : isEs ? 'Ahora' : tx(language, "Now")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={[styles.nowBtn, { borderColor: colors.primary }]}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              userPinnedHourRef.current = false;
              setSelectedHour(currentHour);
            }}
          >
            <Text style={[styles.nowBtnText, { color: colors.primary }]}>
              {isZh ? '回此刻' : isEs ? 'Ahora' : tx(language, "Now")}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 24h 双环 SVG 盘 + 24 个可点时刻 */}
      <View style={{ width: dialSize, height: dialSize, alignSelf: 'center', marginVertical: vs(6) }}>
        <Svg width={dialSize} height={dialSize} accessible={false} importantForAccessibility="no-hide-descendants">
          <Circle cx={cx} cy={cy} r={outerR + 14} stroke={colors.border} strokeWidth={1} fill="none" />
          <Circle cx={cx} cy={cy} r={innerR + 10} stroke={colors.divider} strokeWidth={1} fill="none" strokeDasharray="3 3" />
          <Line
            x1={cx}
            y1={cy}
            x2={handX}
            y2={handY}
            stroke={selected.luminary.color}
            strokeWidth={2}
            strokeOpacity={0.55}
          />
          {/* 12 时辰内环标签 */}
          {MERIDIAN_SLOTS.map((slot, idx) => {
            const centerHour = idx * 2;
            const ang = angleForHour(centerHour);
            const x = cx + Math.cos(ang) * innerR;
            const y = cy + Math.sin(ang) * innerR;
            const isSlotActive = slot.shichenZh === selected.meridian.shichenZh;
            return (
              <G key={slot.branchZh}>
                {isSlotActive && (
                  <Circle cx={x} cy={y} r={10} fill={safeHexAlpha(colors.primary, '26')} />
                )}
                <SvgText
                  x={x}
                  y={y + 3.5}
                  fontSize={isSlotActive ? (isZh ? 11 : 9.5) : (isZh ? 9.5 : 8.5)}
                  fontWeight={isSlotActive ? '700' : '500'}
                  fill={isSlotActive ? colors.primary : colors.textLight}
                  textAnchor="middle"
                >
                  {isZh ? slot.branchZh : INNER_CLOCK_LABELS[idx]}
                </SvgText>
              </G>
            );
          })}
          {/* 24 小时外环节点 */}
          {schedule.map((slot) => {
            const ang = angleForHour(slot.hour);
            const x = cx + Math.cos(ang) * outerR;
            const y = cy + Math.sin(ang) * outerR;
            const isSel = slot.hour === selected.hour;
            const isCur = slot.hour === currentHour;
            return (
              <G key={slot.hour}>
                <Circle
                  cx={x}
                  cy={y}
                  r={isSel ? 12.5 : isCur ? 10.5 : 8.5}
                  fill={isSel ? slot.luminary.color : colors.card}
                  stroke={isSel || isCur ? slot.luminary.color : colors.border}
                  strokeWidth={isSel ? 2 : isCur ? 1.5 : 0.8}
                />
                <SvgText
                  x={x}
                  y={y + 3.5}
                  fontSize={isSel ? 10.5 : 9}
                  fontWeight="700"
                  fill={isSel ? '#FFFFFF' : slot.luminary.color}
                  textAnchor="middle"
                >
                  {slot.luminary.glyph}
                </SvgText>
              </G>
            );
          })}
          {/* 盘心徽章 */}
          <Circle
            cx={cx}
            cy={cy}
            r={centerR}
            fill={colors.backgroundSecondary}
            stroke={selected.luminary.color}
            strokeWidth={1.8}
          />
          <SvgText x={cx} y={cy - 10} fontSize={isZh ? 10 : 9.5} fontWeight="700" fill={colors.textSecondary} textAnchor="middle">
            {isZh ? selected.hourLabel : tx(language, selected.hourLabelEn)}
          </SvgText>
          <SvgText x={cx} y={cy + 6} fontSize={isZh ? 14 : 11} fontWeight="800" fill={selected.luminary.color} textAnchor="middle">
            {isZh ? `${selected.luminary.glyph}·${selected.wangXiang.labelZh}` : `${tx(language, selected.luminary.shortEn)}·${tx(language, selected.wangXiang.shortEn)}`}
          </SvgText>
          <SvgText x={cx} y={cy + 21} fontSize={isZh ? 9.5 : 8.5} fontWeight="600" fill={colors.textLight} textAnchor="middle">
            {isZh ? selected.meridian.organShortZh : tx(language, selected.meridian.organShortEn)}
          </SvgText>
        </Svg>

        {/* 24 个透明触控区方便直接点击盘面时刻 */}
        {schedule.map((slot) => {
          const ang = angleForHour(slot.hour);
          const x = cx + Math.cos(ang) * outerR;
          const y = cy + Math.sin(ang) * outerR;
          return (
            <TouchableOpacity
              key={`hit-${slot.hour}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: slot.hour === selectedHour }}
              accessibilityLabel={`${slot.hour}:00 · ${isZh ? zhText(slot.meridian.organShortZh) : tx(language, slot.meridian.organShortEn)}`}
              hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                userPinnedHourRef.current = true;
                setSelectedHour(slot.hour);
              }}
              style={{
                position: 'absolute',
                left: x - 13,
                top: y - 13,
                width: 26,
                height: 26,
                borderRadius: 13,
              }}
            />
          );
        })}
      </View>

      <Text style={[styles.dialHint, { color: colors.textLight }]}>
        {isHant
          ? '點擊外環任一星曜（日/月/木/火/土/金/水）查看該小時值班與內臟真氣'
          : isZh
          ? '点击外环任一星曜（日/月/木/火/土/金/水）查看该小时值班与内脏真气'
          : isEs
          ? 'Toca cualquier sello exterior para ver el flujo de Qi y meridianos de cada hora'
          : tx(language, "Tap any outer elemental seal to explore hourly Qi & organ clock flow")}
      </Text>
      {!isZh && (
        <Text style={[styles.glyphLegend, { color: colors.textSecondary }]}>
          {isEs
            ? '日 Sol · 月 Luna · 木 Madera · 火 Fuego · 土 Tierra · 金 Metal · 水 Agua'
            : `日 ${tx(language, 'Sun')} · 月 ${tx(language, 'Moon')} · 木 ${tx(language, 'Wood')} · 火 ${tx(language, 'Fire')} · 土 ${tx(language, 'Earth')} · 金 ${tx(language, 'Metal')} · 水 ${tx(language, 'Water')}`}
        </Text>
      )}
    </Card>
  );

  const guidanceColumn = (
    <>
      <Card style={styles.detailCard}>
        <View style={styles.detailHeader}>
          <View style={styles.detailTitleRow}>
            <View style={[styles.glyphBadge, { backgroundColor: selected.luminary.color }]}>
              <Text style={styles.glyphBadgeText}>{selected.luminary.glyph}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text accessibilityRole="header" style={[styles.detailTitle, { color: colors.text }]} numberOfLines={2}>
                {isZh ? zhText(`${selected.hourLabel} · ${selected.luminary.nameZh}`) : `${tx(language, selected.hourLabelEn)} · ${tx(language, selected.luminary.nameEn)}`}
              </Text>
              <Text style={[styles.detailSub, { color: colors.textSecondary }]}>
                {isZh ? zhText(`${selected.meridian.shichenZh}（${selected.meridian.hourRangeZh}）· ${selected.meridian.organZh}`) : `${tx(language, selected.meridian.hourRangeEn)} · ${tx(language, selected.meridian.organEn)}`}
              </Text>
            </View>
          </View>
          <View style={[styles.wangBadge, { backgroundColor: safeHexAlpha(selected.wangXiang.color, '1D'), borderColor: selected.wangXiang.color }]}>
            <Text style={[styles.wangBadgeText, { color: selected.wangXiang.color }]}>
              {isZh ? zhText(`${selected.wangXiang.labelZh}相`) : tx(language, selected.wangXiang.labelEn)}
            </Text>
          </View>
        </View>

        <View style={[styles.box, { backgroundColor: colors.backgroundSecondary }]}>
          <Text style={[styles.boxTitle, { color: selected.wangXiang.color }]}>
            {isZh ? zhText(`🔥 四季旺相（${selected.seasonLabelZh}）`) : isEs ? '🔥 Estado Estacional' : tx(language, "🔥 Seasonal State")}
          </Text>
          <Text style={[styles.boxBody, { color: colors.textSecondary }]}>
            {isZh ? zhText(selected.wangXiang.guidanceZh) : localizeQiZhengWangXiangGuidance(selected, language)}
          </Text>
        </View>

        <View style={[styles.box, { backgroundColor: colors.backgroundSecondary }]}>
          <Text style={[styles.boxTitle, { color: colors.primary }]}>
            {isHant ? `🫀 通內臟真氣：${zhText(selected.luminary.organZh)} × ${zhText(selected.meridian.organShortZh)}` : isZh ? `🫀 通内脏真气：${selected.luminary.organZh} × ${selected.meridian.organShortZh}` : isEs ? '🫀 Resonancia Qi y Órganos' : tx(language, "🫀 Qi & Organ Resonance")}
          </Text>
          <Text style={[styles.boxBody, { color: colors.text }]}>
            {isZh ? zhText(selected.resonanceZh) : localizeQiZhengResonance(selected, language)}
          </Text>
          <Text style={[styles.boxBody, { color: colors.textSecondary, marginTop: vs(4) }]}>
            {isHant ? `經絡當令：${zhText(selected.meridian.qiFlowZh)}` : isZh ? `经络当令：${selected.meridian.qiFlowZh}` : tx(language, selected.meridian.qiFlowEn)}
          </Text>
        </View>

        <View style={[styles.box, { backgroundColor: safeHexAlpha(colors.primary, '12'), borderColor: safeHexAlpha(colors.primary, '30'), borderWidth: 1 }]}>
          <Text style={[styles.boxTitle, { color: colors.primary }]}>
            {isHant ? '🪷 此時順時吐納與過午調養' : isZh ? '🪷 此时顺时吐纳与过午调养' : isEs ? '🪷 Respiración y Ritmo de Ayuno' : tx(language, "🪷 Breath & Fasting Guidance")}
          </Text>
          <Text style={[styles.boxBody, { color: colors.text }]}>
            • {isZh ? zhText(selected.luminary.breathCueZh) : tx(language, selected.luminary.breathCueEn)}
          </Text>
          <Text style={[styles.boxBody, { color: colors.textSecondary, marginTop: vs(4) }]}>
            • {isZh ? zhText(selected.meridian.fastingActionZh) : tx(language, selected.meridian.fastingActionEn)}
          </Text>
        </View>
      </Card>

      <Card style={styles.timelineCard}>
        <Text style={[styles.timelineTitle, { color: colors.text }]}>
          {isHant ? '⏳ 今日 24 小時值班與臟腑循環表' : isZh ? '⏳ 今日 24 小时值班与脏腑循环表' : isEs ? '⏳ Ciclo 24h · Siete Luminarias y Meridianos' : tx(language, "⏳ 24-Hour Seven Luminaries & Meridians")}
        </Text>
        {schedule.map((slot) => {
          const isSel = slot.hour === selectedHour;
          const isCur = slot.hour === currentHour;
          return (
            <TouchableOpacity
              key={`row-${slot.hour}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSel }}
              accessibilityLabel={`${slot.hour}:00 · ${isZh ? zhText(slot.meridian.organShortZh) : tx(language, slot.meridian.organShortEn)}`}
              style={[
                styles.timelineRow,
                {
                  backgroundColor: isSel ? safeHexAlpha(colors.primary, '16') : 'transparent',
                  borderColor: isSel ? colors.primary : colors.divider,
                },
              ]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                userPinnedHourRef.current = true;
                setSelectedHour(slot.hour);
              }}
            >
              <View style={styles.timelineLeft}>
                <Text style={[styles.timelineHour, { color: isCur ? colors.primary : colors.text }]}>
                  {isZh ? slot.hourLabel : tx(language, slot.hourLabelEn)}
                </Text>
                {isCur && (
                  <Text style={[styles.nowDot, { color: colors.primary }]}>
                    {isZh ? '此刻' : isEs ? 'AHORA' : tx(language, "NOW")}
                  </Text>
                )}
              </View>
              <View style={[styles.miniGlyph, { backgroundColor: safeHexAlpha(slot.luminary.color, '20') }]}>
                <Text style={[styles.miniGlyphText, { color: slot.luminary.color }]}>{slot.luminary.glyph}</Text>
              </View>
              <View style={styles.timelineCenter}>
                <Text style={[styles.timelineLuminary, { color: colors.text }]}>
                  {isZh ? zhText(`${slot.luminary.shortZh}（${slot.wangXiang.labelZh}）· ${slot.meridian.shichenZh}${slot.meridian.organShortZh}`) : `${tx(language, slot.luminary.shortEn)} · ${tx(language, slot.wangXiang.shortEn)} · ${tx(language, slot.meridian.organEn)}`}
                </Text>
                <Text style={[styles.timelineTip, { color: colors.textLight }]} numberOfLines={1}>
                  {isZh ? zhText(slot.meridian.fastingActionZh) : tx(language, slot.meridian.fastingActionEn)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </Card>

      <Text style={[styles.disclaimer, { color: colors.textLight }]}>
        {isHant
          ? '說明：本頁面融合傳統七政值時天文週期與中醫子午流注經絡節律，僅作起居、飲水與呼吸引導參考，非占卜或醫療診療建議。'
          : isZh
          ? '说明：本页面融合传统七政值时天文周期与中医子午流注经络节律，仅作起居、饮水与呼吸引导参考，非占卜或医疗诊疗建议。'
          : isEs
          ? 'Nota: Guía cultural de bienestar que combina el Reloj Corporal de la MTC y los Cinco Elementos para hidratación, respiración y ritmo circadiano. No es consejo médico.'
          : tx(language, "Cultural wellness guide combining traditional TCM Organ Clock & Five-Element cycles for hydration, breathwork, and circadian rhythm only. Not medical advice.")}
      </Text>
    </>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.content,
        {
          maxWidth: rl.contentMaxWidth,
          width: '100%',
          alignSelf: 'center',
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
          paddingBottom: Math.max(vs(32), insets.bottom + vs(20)),
        },
      ]}
    >
      {rl.isDualColumn ? (
        <View style={{ flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0 }}>{dialColumn}</View>
          <View style={{ flex: 1.05, minWidth: 0 }}>{guidanceColumn}</View>
        </View>
      ) : (
        <>
          {dialColumn}
          {guidanceColumn}
        </>
      )}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  content: {
    paddingTop: vs(12),
    paddingBottom: vs(36),
  },
  dialCard: {
    padding: rs(14),
    marginBottom: vs(12),
  },
  bridgeBanner: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
    marginBottom: vs(10),
  },
  bridgeBannerText: {
    fontSize: fs(11.5),
    lineHeight: fs(16),
    textAlign: 'center',
  },
  originToggle: {
    flexDirection: 'row',
    borderRadius: rs(10),
    borderWidth: 1,
    padding: rs(3),
    marginBottom: vs(10),
  },
  originBtn: {
    flex: 1,
    paddingHorizontal: rs(6),
    paddingVertical: vs(7),
    borderRadius: rs(8),
    alignItems: 'center',
  },
  originBtnText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: vs(4),
  },
  metaChip: {
    flexShrink: 1,
    minWidth: 0,
    paddingHorizontal: rs(10),
    paddingVertical: vs(4),
    borderRadius: rs(8),
  },
  metaChipText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  nowBtn: {
    flexShrink: 0,
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: vs(3),
    borderRadius: rs(8),
  },
  nowBtnText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  dialHint: {
    fontSize: fs(11),
    textAlign: 'center',
    marginTop: vs(4),
  },
  glyphLegend: {
    fontSize: fs(10.5),
    fontWeight: '600',
    textAlign: 'center',
    marginTop: vs(5),
  },
  detailCard: {
    padding: rs(16),
    marginBottom: vs(12),
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: vs(12),
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
    flex: 1,
    minWidth: 0,
  },
  glyphBadge: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphBadgeText: {
    color: '#FFF',
    fontSize: fs(18),
    fontWeight: '800',
  },
  detailTitle: {
    fontSize: fs(15),
    fontWeight: '800',
  },
  detailSub: {
    fontSize: fs(12),
    marginTop: vs(2),
  },
  wangBadge: {
    flexShrink: 0,
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(9),
    paddingVertical: vs(4),
  },
  wangBadgeText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  box: {
    borderRadius: rs(12),
    padding: rs(12),
    marginTop: vs(8),
  },
  boxTitle: {
    fontSize: fs(12.5),
    fontWeight: '800',
    marginBottom: vs(4),
  },
  boxBody: {
    fontSize: fs(12.5),
    lineHeight: fs(18),
  },
  timelineCard: {
    padding: rs(14),
    marginBottom: vs(12),
  },
  timelineTitle: {
    fontSize: fs(14.5),
    fontWeight: '800',
    marginBottom: vs(10),
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
    paddingVertical: vs(9),
    paddingHorizontal: rs(8),
    borderRadius: rs(10),
    borderBottomWidth: 1,
  },
  timelineLeft: {
    width: rs(64),
    alignItems: 'flex-start',
  },
  timelineHour: {
    fontSize: fs(12.5),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  nowDot: {
    fontSize: fs(9.5),
    fontWeight: '800',
    marginTop: vs(1),
  },
  miniGlyph: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniGlyphText: {
    fontSize: fs(13),
    fontWeight: '800',
  },
  timelineCenter: {
    flex: 1,
    minWidth: 0,
  },
  timelineLuminary: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
  timelineTip: {
    fontSize: fs(11),
    marginTop: vs(2),
  },
  disclaimer: {
    fontSize: fs(11),
    lineHeight: fs(16),
    textAlign: 'center',
    paddingHorizontal: rs(8),
  },
});
