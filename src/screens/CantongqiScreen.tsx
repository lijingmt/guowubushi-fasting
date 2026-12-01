import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { CantongqiBookModal } from '../components/CantongqiBookModal';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import { getCantongqiChapterById } from '../data/cantongqiBook';
import {
  CANTONGQI_24H_GUIDE,
  CANTONGQI_CORE_PRINCIPLES,
  CANTONGQI_DAILY_ANCHORS,
  CANTONGQI_DAILY_LOG_KEY,
  CANTONGQI_DISCLAIMER,
  CANTONGQI_SLOTS,
  HEART_KIDNEY_ALCHEMY_STEPS,
  getCantongqiHourEntry,
  getCantongqiSlotByHour,
  getCantongqiSlotByIndex,
  getFirePhaseMeta,
  getLunarNaJiaInfo,
  type CantongqiDailyAnchorId,
} from '../utils/cantongqi';

interface CantongqiDayLog {
  anchors: CantongqiDailyAnchorId[];
  shichens: number[];
}

export const CantongqiScreen: React.FC = () => {
  const { colors, language, settings } = useApp();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const isZh = isChineseLanguage(language);
  const isEs = language === 'es';

  const [now, setNow] = useState(() => new Date());
  const currentHour = now.getHours();
  const currentHourEntry = getCantongqiHourEntry(currentHour);
  const currentHourSlot = getCantongqiSlotByHour(currentHour);

  const [selectedHour, setSelectedHour] = useState<number>(currentHour);
  const [dayLog, setDayLog] = useState<CantongqiDayLog>({ anchors: [], shichens: [] });
  const [gridView, setGridView] = useState<'shichen12' | 'hours24'>('hours24');
  const [showHighOrder, setShowHighOrder] = useState(true);
  const [showPrinciples, setShowPrinciples] = useState(false);

  const [bookVisible, setBookVisible] = useState(false);
  const [bookChapterId, setBookChapterId] = useState<string | undefined>(undefined);
  const [bookContextLabel, setBookContextLabel] = useState<string | undefined>(undefined);

  const loadTodayLog = useCallback(async () => {
    try {
      const today = getLocalDateString();
      const raw = await AsyncStorage.getItem(CANTONGQI_DAILY_LOG_KEY);
      if (!raw) {
        setDayLog({ anchors: [], shichens: [] });
        return;
      }
      const parsed = JSON.parse(raw);
      const entry = parsed?.[today];
      setDayLog({
        anchors: Array.isArray(entry?.anchors) ? entry.anchors : [],
        shichens: Array.isArray(entry?.shichens) ? entry.shichens : [],
      });
    } catch {
      setDayLog({ anchors: [], shichens: [] });
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      void loadTodayLog();
    }, [loadTodayLog])
  );

  const openBookAt = (chapterId?: string, contextLabel?: string) => {
    Haptics.selectionAsync();
    setBookChapterId(chapterId);
    setBookContextLabel(contextLabel);
    setBookVisible(true);
  };

  const toggleAnchorDone = async (anchorId: CantongqiDailyAnchorId) => {
    Haptics.selectionAsync();
    try {
      const today = getLocalDateString();
      const raw = await AsyncStorage.getItem(CANTONGQI_DAILY_LOG_KEY);
      const map: Record<string, CantongqiDayLog> = raw ? JSON.parse(raw) : {};
      const entry: CantongqiDayLog = map[today] || { anchors: [], shichens: [] };
      const exists = entry.anchors.includes(anchorId);
      const nextAnchors = exists
        ? entry.anchors.filter((a) => a !== anchorId)
        : [...entry.anchors, anchorId];
      const nextEntry: CantongqiDayLog = {
        anchors: nextAnchors,
        shichens: entry.shichens || [],
      };
      map[today] = nextEntry;
      setDayLog(nextEntry);
      await AsyncStorage.setItem(CANTONGQI_DAILY_LOG_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage write error
    }
  };

  const hourEntry = getCantongqiHourEntry(selectedHour);
  const slot = getCantongqiSlotByIndex(hourEntry.shichenIndex);
  const fireMeta = getFirePhaseMeta(slot.firePhase);
  const isNowHour = hourEntry.hour === currentHour;
  const isFemaleSafe =
    settings.vitalityProfile === 'female_cycle' || Boolean(settings.cyclePauseActive);
  const lunar = getLunarNaJiaInfo(now);
  const primaryChapter = getCantongqiChapterById(hourEntry.chapterId);
  const secondaryChapter = getCantongqiChapterById(hourEntry.secondaryChapterId);

  const launchSitForSlot = (targetShichenIndex: number) => {
    const target = getCantongqiSlotByIndex(targetShichenIndex);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('Meditation', {
      launchMode: 'cantongqi_alchemy',
      shichenIndex: target.shichenIndex,
      durationMin: target.recommendedMin,
      recommendedSound: target.recommendedSound,
      autoStart: true,
      launchToken: Date.now(),
    });
  };

  const defaultHourForShichen = (shichenIndex: number) => {
    if (shichenIndex === 0) return 0;
    return shichenIndex * 2 - 1;
  };

  const clockLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + (rl.isCompactHeight ? vs(10) : vs(16)),
            paddingBottom: vs(36),
            paddingHorizontal: rl.horizontalPadding,
            maxWidth: rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        {/* 标题、永久免费徽章与原典直达按钮 */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), marginBottom: vs(2) }}>
              <Text style={[styles.eyebrow, { color: colors.primary }]}>
                {isZh ? '☯️ 魏伯阳 · 周易参同契' : isEs ? '☯️ WEI BOYANG · CANTONGQI' : '☯️ WEI BOYANG · CANTONGQI'}
              </Text>
              <View style={styles.freePill}>
                <Text style={styles.freePillText}>
                  {isZh ? '🆓 100% 免费' : isEs ? '🆓 GRATIS' : '🆓 FREE'}
                </Text>
              </View>
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              {isZh ? '参同契 · 丹道典藏' : isEs ? 'Cantongqi · Alquimia' : 'Cantongqi · Fire Clock'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.bookHeaderBtn, { backgroundColor: colors.primary }]}
            onPress={() =>
              openBookAt(
                hourEntry.chapterId,
                `${hourEntry.timeRange} · ${isZh ? hourEntry.keLabelZh : isEs ? hourEntry.keLabelEs : hourEntry.keLabelEn}`
              )
            }
          >
            <Text style={styles.bookHeaderBtnText}>
              {isZh ? '📜 参同契原典' : isEs ? '📜 Texto' : '📜 Read Book'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 顶部醒目健康与免责声明条 */}
        <View style={styles.topDisclaimerBanner}>
          <Text style={styles.topDisclaimerText}>
            {isZh
              ? CANTONGQI_DISCLAIMER.shortZh
              : isEs
              ? CANTONGQI_DISCLAIMER.shortEs
              : CANTONGQI_DISCLAIMER.shortEn}
          </Text>
        </View>

        {/* 实时 24 小时逐时指南 + 直入本时辰原典 */}
        <Card style={[styles.heroCard, { borderColor: fireMeta.color + '55', borderWidth: 1.5 }]}>
          {/* 24小时切换条 */}
          <View style={styles.hourNavRow}>
            <TouchableOpacity
              style={[styles.hourNavBtn, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                Haptics.selectionAsync();
                setSelectedHour((h) => (h + 23) % 24);
              }}
            >
              <Text style={[styles.hourNavBtnText, { color: colors.text }]}>◀ -1h</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.nowPill,
                {
                  backgroundColor: isNowHour ? fireMeta.color + '16' : colors.backgroundSecondary,
                  borderColor: isNowHour ? fireMeta.color : colors.border,
                },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setSelectedHour(currentHour);
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: fireMeta.color }}>
                {isNowHour
                  ? `${clockLabel} · ${isZh ? '此时' : isEs ? 'Ahora' : 'Now'} (${hourEntry.timeRange})`
                  : `${hourEntry.timeRange} · ${isZh ? '点此回此刻' : isEs ? 'Volver a Ahora' : 'Back to Now'}`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hourNavBtn, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                Haptics.selectionAsync();
                setSelectedHour((h) => (h + 1) % 24);
              }}
            >
              <Text style={[styles.hourNavBtnText, { color: colors.text }]}>+1h ▶</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroTop}>
            <View style={[styles.hexBox, { backgroundColor: fireMeta.color + '16' }]}>
              <Text style={[styles.hexSymbol, { color: fireMeta.color }]}>{slot.hexagramSymbol}</Text>
              <Text style={[styles.yangCounter, { color: fireMeta.color }]}>
                {isZh ? `${slot.yangLines}阳` : `${slot.yangLines}Y`}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginBottom: vs(4) }}>
                <View style={[styles.badgePill, { backgroundColor: fireMeta.color }]}>
                  <Text style={styles.badgePillText}>
                    {fireMeta.icon}{' '}
                    {isZh ? fireMeta.labelZh : isEs ? fireMeta.labelEs : fireMeta.labelEn}
                  </Text>
                </View>
                {hourEntry.isKeyHour && (
                  <View style={[styles.badgePill, { backgroundColor: '#8B5CF6' }]}>
                    <Text style={styles.badgePillText}>
                      {isZh ? '★ 黄金修持时' : isEs ? '★ Hora Clave' : '★ Key Hour'}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={[styles.slotHeadline, { color: colors.text }]}>
                {isZh ? hourEntry.keLabelZh : isEs ? hourEntry.keLabelEs : hourEntry.keLabelEn} ·{' '}
                {isZh ? slot.hexagramZh : isEs ? slot.hexagramEs : slot.hexagramEn}
              </Text>
              <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(1) }}>
                {isZh ? slot.practiceTitleZh : isEs ? slot.practiceTitleEs : slot.practiceTitleEn}
              </Text>
            </View>
          </View>

          {/* 心火(离汞) × 肾水(坎铅) 实时两药对照 */}
          <View style={styles.paramGrid}>
            <View style={[styles.paramItem, { backgroundColor: '#FFF5EF', borderColor: '#F2C5AA', borderWidth: 1 }]}>
              <Text style={[styles.paramLbl, { color: '#B34D1B' }]}>
                {isZh ? '🔥 心火（离汞 · 神）' : isEs ? '🔥 Fuego Cardíaco' : '🔥 Heart-Fire (Li)'}
              </Text>
              <Text style={[styles.paramVal, { color: '#5A2A12' }]}>
                {isZh ? hourEntry.heartFireZh : isEs ? hourEntry.heartFireEs : hourEntry.heartFireEn}
              </Text>
            </View>
            <View style={[styles.paramItem, { backgroundColor: '#EFF7FC', borderColor: '#B8D8ED', borderWidth: 1 }]}>
              <Text style={[styles.paramLbl, { color: '#1F618D' }]}>
                {isZh ? '💧 肾水（坎铅 · 精）' : isEs ? '💧 Agua Renal' : '💧 Kidney-Water (Kan)'}
              </Text>
              <Text style={[styles.paramVal, { color: '#163D57' }]}>
                {isZh ? hourEntry.kidneyWaterZh : isEs ? hourEntry.kidneyWaterEs : hourEntry.kidneyWaterEn}
              </Text>
            </View>
          </View>

          <View style={[styles.quoteBox, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.quoteText, { color: colors.text }]}>
              🧭 {isZh ? hourEntry.hourlyActionZh : isEs ? hourEntry.hourlyActionEs : hourEntry.hourlyActionEn}
            </Text>
            <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
              「{isZh ? slot.classicQuoteZh : isEs ? slot.classicQuoteEs : slot.classicQuoteEn}」
            </Text>
          </View>

          <View style={styles.paramGrid}>
            <View style={[styles.paramItem, { backgroundColor: colors.backgroundSecondary }]}>
              <Text style={[styles.paramLbl, { color: colors.textLight }]}>
                {isZh ? '呼吸节律' : isEs ? 'Respiración' : 'Breath Pace'}
              </Text>
              <Text style={[styles.paramVal, { color: colors.text }]}>
                {isZh ? slot.breathZh : isEs ? slot.breathEs : slot.breathEn}
              </Text>
            </View>
            <View style={[styles.paramItem, { backgroundColor: colors.backgroundSecondary }]}>
              <Text style={[styles.paramLbl, { color: colors.textLight }]}>
                {isZh ? '意守归处' : isEs ? 'Foco Mental' : 'Focus Point'}
              </Text>
              <Text style={[styles.paramVal, { color: colors.text }]}>
                {isZh ? slot.focusPointZh : isEs ? slot.focusPointEs : slot.focusPointEn}
              </Text>
            </View>
          </View>

          {isFemaleSafe && (
            <View style={styles.femaleSafeBox}>
              <Text style={styles.femaleSafeText}>
                🌸 {isZh ? slot.femaleGentleNoteZh : isEs ? slot.femaleGentleNoteEs : slot.femaleGentleNoteEn}
              </Text>
            </View>
          )}

          {/* 双动作按钮：打坐 + 直达本时辰原典章节 */}
          <View style={{ gap: vs(8) }}>
            <TouchableOpacity
              style={[styles.ctaButton, { backgroundColor: fireMeta.color }]}
              activeOpacity={0.88}
              onPress={() => launchSitForSlot(slot.shichenIndex)}
            >
              <Text style={styles.ctaText}>
                {isZh
                  ? `🧘 依「${hourEntry.keLabelZh.split('（')[0]} · ${fireMeta.labelZh.split(' · ')[0]}」打坐 (${slot.recommendedMin} 分钟)`
                  : isEs
                  ? `🧘 Iniciar Meditación ${slot.branchEs.split(' ')[0]} (${slot.recommendedMin} min)`
                  : `🧘 Start ${slot.branchEn.split(' ')[0]} Guided Sit (${slot.recommendedMin} min)`}
              </Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: rs(8) }}>
              <TouchableOpacity
                style={[
                  styles.bookJumpBtn,
                  { flex: 1, borderColor: colors.primary, backgroundColor: colors.primary + '12' },
                ]}
                onPress={() =>
                  openBookAt(
                    hourEntry.chapterId,
                    `${hourEntry.timeRange} · ${isZh ? primaryChapter.titleZh : isEs ? primaryChapter.titleEs : primaryChapter.titleEn}`
                  )
                }
              >
                <Text numberOfLines={1} style={[styles.bookJumpText, { color: colors.primary }]}>
                  📖 {isZh ? `直达原文：${primaryChapter.titleZh}` : isEs ? `Texto: ${primaryChapter.titleEs}` : `Read: ${primaryChapter.titleEn}`}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.bookJumpBtn,
                  { borderColor: colors.border, backgroundColor: colors.backgroundSecondary, paddingHorizontal: rs(10) },
                ]}
                onPress={() =>
                  openBookAt(
                    hourEntry.secondaryChapterId,
                    `${hourEntry.timeRange} · ${isZh ? secondaryChapter.titleZh : isEs ? secondaryChapter.titleEs : secondaryChapter.titleEn}`
                  )
                }
              >
                <Text style={[styles.bookJumpText, { color: colors.textSecondary }]}>
                  {isZh ? '延展秘诀 ›' : isEs ? 'Más ›' : 'Deepen ›'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* 今日月体纳甲 · 农历月相火候 */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1 }}>
              <Text style={{ fontSize: fs(24) }}>{lunar.trigramSymbol}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {isZh ? lunar.phaseTitleZh : isEs ? lunar.phaseTitleEs : lunar.phaseTitleEn}
                </Text>
                <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                  {isZh ? `月体纳甲 · ${lunar.stemZh}` : isEs ? 'Ciclo NaJia Lunar' : 'Cantongqi Lunar NaJia'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.miniOutlineBtn, { borderColor: colors.primary }]}
              onPress={() => openBookAt(lunar.chapterId, isZh ? lunar.phaseTitleZh : lunar.phaseTitleEn)}
            >
              <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                {isZh ? '📖 纳甲原文' : isEs ? '📖 Texto' : '📖 Passage'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={{ fontSize: fs(12), color: colors.textSecondary, lineHeight: fs(17.5), marginTop: vs(4) }}>
            {isZh ? lunar.observationZh : isEs ? lunar.observationEs : lunar.observationEn}
          </Text>
          <Text style={{ fontSize: fs(12), color: colors.text, fontWeight: '700', marginTop: vs(4), lineHeight: fs(17.5) }}>
            💡 {isZh ? lunar.guidanceZh : isEs ? lunar.guidanceEs : lunar.guidanceEn}
          </Text>
        </Card>

        {/* 高阶「心火 × 肾水」炼精化气三步法 */}
        <Card style={styles.sectionCard}>
          <TouchableOpacity
            style={styles.collapseHeader}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.selectionAsync();
              setShowHighOrder((v) => !v);
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {isZh
                  ? '☯️ 心火·肾水为药：高阶炼精化气三步法'
                  : isEs
                  ? '☯️ Alquimia Superior: Fuego Cardíaco y Agua Renal'
                  : '☯️ High-Order Alchemy: Heart-Fire & Kidney-Water'}
              </Text>
              <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(2) }}>
                {isZh
                  ? '坎铅制离汞 · 不强憋不硬忍，用「水火既济」替代耗神'
                  : isEs
                  ? 'Sin rigidez ni retenciones forzadas; armonía suave en 3 pasos'
                  : 'Anchor restless Heart-Fire with grounded Kidney stillness—zero force'}
              </Text>
            </View>
            <Text style={{ fontSize: fs(14), color: colors.primary, fontWeight: '700' }}>
              {showHighOrder ? '▲' : '▼'}
            </Text>
          </TouchableOpacity>

          {showHighOrder && (
            <View style={{ gap: vs(8), marginTop: vs(10) }}>
              {HEART_KIDNEY_ALCHEMY_STEPS.map((st) => (
                <View
                  key={st.id}
                  style={{
                    backgroundColor: colors.backgroundSecondary,
                    borderRadius: rs(12),
                    padding: rs(11),
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: vs(4) }}>
                    <Text style={{ flex: 1, fontSize: fs(13), fontWeight: '800', color: colors.text }}>
                      {st.icon} {isZh ? st.titleZh : isEs ? st.titleEs : st.titleEn}
                    </Text>
                    <TouchableOpacity
                      style={[styles.miniOutlineBtn, { borderColor: colors.primary }]}
                      onPress={() => openBookAt(st.chapterId, isZh ? st.titleZh : st.titleEn)}
                    >
                      <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.primary }}>
                        {isZh ? '📖 原文' : isEs ? '📖 Ver' : '📖 Text'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={{ fontSize: fs(12), lineHeight: fs(17.5), color: colors.textSecondary }}>
                    {isZh ? st.summaryZh : isEs ? st.summaryEs : st.summaryEn}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* 极简每日 4 枢纽打卡 */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {isZh ? '🪷 今日简修 4 枢纽（不必坐满 24 小时）' : isEs ? '🪷 4 Anclas Diarias Simples' : '🪷 4 Simple Daily Anchors'}
            </Text>
            <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.primary }}>
              {dayLog.anchors.length}/4
            </Text>
          </View>
          <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
            {isZh
              ? '日常只需择其 1~4 个关键节点静坐 5~15 分钟，打坐满 1 分钟自动记入今日。'
              : isEs
              ? 'Basta elegir 1–4 pausas clave al día; meditar >1 min las registra automáticamente.'
              : 'Pick just 1–4 key anchors daily; completing any Cantongqi sit logs automatically.'}
          </Text>

          <View style={styles.anchorList}>
            {CANTONGQI_DAILY_ANCHORS.map((anchor) => {
              const done = dayLog.anchors.includes(anchor.id);
              const isSelected = anchor.shichenIndices.includes(slot.shichenIndex);
              return (
                <View
                  key={anchor.id}
                  style={[
                    styles.anchorRow,
                    {
                      backgroundColor: colors.backgroundSecondary,
                      borderColor: isSelected ? colors.primary : done ? colors.success + '66' : 'transparent',
                      borderWidth: 1,
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={{ flex: 1 }}
                    activeOpacity={0.8}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedHour(defaultHourForShichen(anchor.defaultShichenIndex));
                    }}
                  >
                    <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.text }}>
                      {anchor.icon} {isZh ? anchor.titleZh : isEs ? anchor.titleEs : anchor.titleEn} ·{' '}
                      <Text style={{ fontSize: fs(11), fontWeight: '600', color: colors.textLight }}>
                        {anchor.timeWindow}
                      </Text>
                    </Text>
                    <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(2), lineHeight: fs(16) }}>
                      {isZh ? anchor.subtitleZh : isEs ? anchor.subtitleEs : anchor.subtitleEn}
                    </Text>
                  </TouchableOpacity>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6) }}>
                    <TouchableOpacity
                      style={[
                        styles.checkBtn,
                        {
                          backgroundColor: done ? colors.success : colors.card,
                          borderColor: done ? colors.success : colors.border,
                        },
                      ]}
                      onPress={() => void toggleAnchorDone(anchor.id)}
                    >
                      <Text style={{ fontSize: fs(12), fontWeight: '800', color: done ? '#FFF' : colors.textSecondary }}>
                        {done ? '✓' : '○'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.miniSitBtn, { backgroundColor: colors.primary }]}
                      onPress={() => launchSitForSlot(anchor.defaultShichenIndex)}
                    >
                      <Text style={{ color: '#FFF', fontSize: fs(11), fontWeight: '800' }}>
                        {isZh ? '静坐' : isEs ? 'Ir' : 'Sit'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>

        {/* 24 小时逐时指南 & 12 时辰卦盘切换卡 */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, flex: 1 }]}>
              {isZh ? '🕰️ 24 小时 / 12 时辰全天候直达' : isEs ? '🕰️ Guía Horaria 24h / 12' : '🕰️ 24h Hourly & 12-Shichen Map'}
            </Text>
          </View>

          <View style={[styles.segmentBar, { backgroundColor: colors.backgroundSecondary }]}>
            <TouchableOpacity
              style={[styles.segmentBtn, gridView === 'hours24' && { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.selectionAsync();
                setGridView('hours24');
              }}
            >
              <Text style={[styles.segmentText, { color: gridView === 'hours24' ? '#FFF' : colors.textSecondary }]}>
                {isZh ? '⏰ 24 小时逐时表' : isEs ? '⏰ Tabla 24 Horas' : '⏰ 24-Hour Guide'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, gridView === 'shichen12' && { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.selectionAsync();
                setGridView('shichen12');
              }}
            >
              <Text style={[styles.segmentText, { color: gridView === 'shichen12' ? '#FFF' : colors.textSecondary }]}>
                {isZh ? '☯️ 12 时辰消息卦盘' : isEs ? '☯️ 12 Hexagramas' : '☯️ 12-Shichen Clock'}
              </Text>
            </TouchableOpacity>
          </View>

          {gridView === 'hours24' ? (
            <View style={{ gap: vs(6), marginTop: vs(8) }}>
              {CANTONGQI_24H_GUIDE.map((entry) => {
                const entrySlot = getCantongqiSlotByIndex(entry.shichenIndex);
                const pMeta = getFirePhaseMeta(entrySlot.firePhase);
                const selected = entry.hour === selectedHour;
                const isNow = entry.hour === currentHour;
                return (
                  <View
                    key={entry.hour}
                    style={[
                      styles.hourRow,
                      {
                        backgroundColor: selected ? pMeta.color + '14' : colors.backgroundSecondary,
                        borderColor: selected ? pMeta.color : isNow ? colors.primary : 'transparent',
                        borderWidth: selected || isNow ? 1.25 : 1,
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedHour(entry.hour);
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: fs(12), fontWeight: '800', color: pMeta.color }}>
                          {entry.timeRange}
                        </Text>
                        <Text style={{ fontSize: fs(12), fontWeight: '800', color: colors.text }}>
                          {entrySlot.hexagramSymbol} {isZh ? entry.keLabelZh.split('（')[0] : isEs ? entry.keLabelEs : entry.keLabelEn}
                        </Text>
                        <Text style={{ fontSize: fs(11) }}>{pMeta.icon}</Text>
                        {isNow && (
                          <View style={[styles.nowTinyTag, { backgroundColor: colors.primary }]}>
                            <Text style={{ color: '#FFF', fontSize: fs(9.5), fontWeight: '800' }}>
                              {isZh ? '现在' : 'NOW'}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text
                        numberOfLines={2}
                        style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(2), lineHeight: fs(16) }}
                      >
                        {isZh ? entry.hourlyActionZh : isEs ? entry.hourlyActionEs : entry.hourlyActionEn}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.hourBookBtn, { borderColor: colors.primary, backgroundColor: colors.card }]}
                      onPress={() =>
                        openBookAt(
                          entry.chapterId,
                          `${entry.timeRange} · ${isZh ? entry.keLabelZh.split('（')[0] : entry.keLabelEn}`
                        )
                      }
                    >
                      <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                        {isZh ? '📖 原文' : isEs ? '📖 Texto' : '📖 Book'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={[styles.grid12, { marginTop: vs(10) }]}>
              {CANTONGQI_SLOTS.map((item) => {
                const pMeta = getFirePhaseMeta(item.firePhase);
                const selected = item.shichenIndex === slot.shichenIndex;
                const nowHere = item.shichenIndex === currentHourSlot.shichenIndex;
                const doneHere = dayLog.shichens.includes(item.shichenIndex);
                return (
                  <TouchableOpacity
                    key={item.shichenIndex}
                    activeOpacity={0.8}
                    style={[
                      styles.cell12,
                      {
                        backgroundColor: selected ? pMeta.color + '18' : colors.backgroundSecondary,
                        borderColor: selected ? pMeta.color : nowHere ? colors.primary : 'transparent',
                        borderWidth: selected || nowHere ? 1.5 : 1,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedHour(defaultHourForShichen(item.shichenIndex));
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: fs(15), color: pMeta.color }}>{item.hexagramSymbol}</Text>
                      <Text style={{ fontSize: fs(11) }}>{pMeta.icon}</Text>
                    </View>
                    <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.text, marginTop: vs(2) }}>
                      {isZh ? item.branchZh : item.branchEs.split(' ')[0]} ·{' '}
                      {isZh ? item.hexagramZh.split(' · ')[1] || item.hexagramZh : item.hexagramEn.split(' ')[0]}
                    </Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: vs(2) }}>
                      <Text style={{ fontSize: fs(10), color: colors.textLight }}>{item.range.slice(0, 5)}</Text>
                      {doneHere ? (
                        <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.success }}>✓</Text>
                      ) : nowHere ? (
                        <Text style={{ fontSize: fs(9.5), fontWeight: '800', color: colors.primary }}>
                          {isZh ? '此刻' : 'NOW'}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Card>

        {/* 《参同契》极简四诀折叠科普 */}
        <Card style={styles.sectionCard}>
          <TouchableOpacity
            style={styles.collapseHeader}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.selectionAsync();
              setShowPrinciples((v) => !v);
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {isZh ? '📜 三分钟读懂《周易参同契》四核心' : isEs ? '📜 Fundamentos del Cantongqi' : '📜 Cantongqi Fire-Clock Essentials'}
              </Text>
              <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(2) }}>
                {isZh
                  ? '进阳火 · 退阴符 · 卯酉沐浴 · 朝屯暮蒙白话简解'
                  : isEs
                  ? 'Explicación práctica sin jerga hermética'
                  : 'Plain-language guide to fire timing, bathing pauses & circadian fasting'}
              </Text>
            </View>
            <Text style={{ fontSize: fs(14), color: colors.primary, fontWeight: '700' }}>
              {showPrinciples ? '▲' : '▼'}
            </Text>
          </TouchableOpacity>

          {showPrinciples && (
            <View style={{ gap: vs(8), marginTop: vs(10) }}>
              {CANTONGQI_CORE_PRINCIPLES.map((card) => (
                <View
                  key={card.id}
                  style={{
                    backgroundColor: colors.backgroundSecondary,
                    borderRadius: rs(12),
                    padding: rs(11),
                  }}
                >
                  <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.text, marginBottom: vs(3) }}>
                    {card.icon} {isZh ? card.titleZh : isEs ? card.titleEs : card.titleEn}
                  </Text>
                  <Text style={{ fontSize: fs(12), lineHeight: fs(17.5), color: colors.textSecondary }}>
                    {isZh ? card.summaryZh : isEs ? card.summaryEs : card.summaryEn}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* 完整免责声明 */}
        <Card style={[styles.disclaimerCard, { borderColor: '#E59AA8', borderWidth: 1 }]}>
          <Text style={[styles.disclaimerTitle, { color: '#8D243C' }]}>
            {isZh ? '🛡️ 重要健康与免责声明' : isEs ? '🛡️ Descargo de Responsabilidad' : '🛡️ Health & Study Disclaimer'}
          </Text>
          <Text style={[styles.disclaimerBody, { color: colors.textSecondary }]}>
            {isZh
              ? CANTONGQI_DISCLAIMER.fullZh
              : isEs
              ? CANTONGQI_DISCLAIMER.fullEs
              : CANTONGQI_DISCLAIMER.fullEn}
          </Text>
        </Card>
      </ScrollView>

      <CantongqiBookModal
        visible={bookVisible}
        onClose={() => setBookVisible(false)}
        initialChapterId={bookChapterId}
        highlightContextLabel={bookContextLabel}
        onStartSitForShichen={(shichenIdx) => launchSitForSlot(shichenIdx)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(10),
    gap: rs(10),
  },
  eyebrow: {
    fontSize: fs(11),
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  freePill: {
    backgroundColor: '#E7F6EC',
    borderRadius: rs(6),
    paddingHorizontal: rs(7),
    paddingVertical: vs(2),
  },
  freePillText: {
    color: '#1E7E46',
    fontSize: fs(10),
    fontWeight: '800',
  },
  title: {
    fontSize: fs(23),
    fontWeight: '800',
  },
  bookHeaderBtn: {
    borderRadius: rs(11),
    paddingHorizontal: rs(11),
    paddingVertical: vs(8),
  },
  bookHeaderBtnText: {
    color: '#FFFFFF',
    fontSize: fs(12),
    fontWeight: '800',
  },
  topDisclaimerBanner: {
    backgroundColor: '#FFF4F6',
    borderColor: '#E59AA8',
    borderWidth: 1,
    borderRadius: rs(12),
    padding: rs(10),
    marginBottom: vs(12),
  },
  topDisclaimerText: {
    fontSize: fs(11.5),
    lineHeight: fs(16.5),
    color: '#8D243C',
    fontWeight: '600',
  },
  heroCard: {
    marginBottom: vs(12),
    padding: rs(14),
  },
  hourNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(6),
    marginBottom: vs(10),
  },
  hourNavBtn: {
    borderRadius: rs(8),
    paddingHorizontal: rs(9),
    paddingVertical: vs(5),
  },
  hourNavBtnText: {
    fontSize: fs(11),
    fontWeight: '800',
  },
  nowPill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: rs(999),
    paddingHorizontal: rs(10),
    paddingVertical: vs(5),
    alignItems: 'center',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    marginBottom: vs(10),
  },
  hexBox: {
    width: rs(58),
    height: rs(58),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  hexSymbol: {
    fontSize: fs(28),
    lineHeight: fs(32),
  },
  yangCounter: {
    fontSize: fs(10.5),
    fontWeight: '800',
  },
  badgePill: {
    borderRadius: rs(6),
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
  },
  badgePillText: {
    color: '#FFFFFF',
    fontSize: fs(10.5),
    fontWeight: '800',
  },
  slotHeadline: {
    fontSize: fs(15),
    fontWeight: '800',
  },
  quoteBox: {
    borderRadius: rs(12),
    padding: rs(11),
    marginBottom: vs(8),
    gap: vs(4),
  },
  quoteText: {
    fontSize: fs(12.5),
    fontWeight: '700',
    lineHeight: fs(18),
  },
  summaryText: {
    fontSize: fs(11.5),
    lineHeight: fs(17),
  },
  paramGrid: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(8),
  },
  paramItem: {
    flex: 1,
    borderRadius: rs(10),
    padding: rs(9),
  },
  paramLbl: {
    fontSize: fs(10.5),
    fontWeight: '800',
    marginBottom: vs(2),
  },
  paramVal: {
    fontSize: fs(11.5),
    fontWeight: '700',
    lineHeight: fs(16),
  },
  femaleSafeBox: {
    backgroundColor: '#FFF1F5',
    borderColor: '#E8A5BC',
    borderWidth: 1,
    borderRadius: rs(10),
    padding: rs(9),
    marginBottom: vs(10),
  },
  femaleSafeText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    color: '#9C254A',
    lineHeight: fs(16),
  },
  ctaButton: {
    borderRadius: rs(13),
    paddingVertical: vs(13),
    paddingHorizontal: rs(12),
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: fs(13.5),
    fontWeight: '800',
  },
  bookJumpBtn: {
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(9),
    paddingHorizontal: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookJumpText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  sectionCard: {
    marginBottom: vs(12),
    padding: rs(14),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(4),
    gap: rs(8),
  },
  sectionTitle: {
    fontSize: fs(15),
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: fs(11.5),
    lineHeight: fs(16.5),
    marginBottom: vs(10),
  },
  miniOutlineBtn: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(9),
    paddingVertical: vs(4),
  },
  anchorList: {
    gap: vs(8),
  },
  anchorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(12),
    padding: rs(10),
    gap: rs(8),
  },
  checkBtn: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniSitBtn: {
    borderRadius: rs(8),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
  },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: rs(10),
    padding: rs(3),
    marginTop: vs(4),
    gap: rs(4),
  },
  segmentBtn: {
    flex: 1,
    borderRadius: rs(8),
    paddingVertical: vs(7),
    alignItems: 'center',
  },
  segmentText: {
    fontSize: fs(11.5),
    fontWeight: '800',
  },
  hourRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(11),
    padding: rs(10),
    gap: rs(8),
  },
  nowTinyTag: {
    borderRadius: rs(5),
    paddingHorizontal: rs(5),
    paddingVertical: vs(1),
  },
  hourBookBtn: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(8),
    paddingVertical: vs(6),
  },
  grid12: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  cell12: {
    width: '31.8%',
    borderRadius: rs(11),
    padding: rs(8),
  },
  collapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
  },
  disclaimerCard: {
    marginBottom: vs(12),
    padding: rs(14),
    backgroundColor: '#FFF7F8',
  },
  disclaimerTitle: {
    fontSize: fs(14),
    fontWeight: '800',
    marginBottom: vs(6),
  },
  disclaimerBody: {
    fontSize: fs(11.5),
    lineHeight: fs(18),
  },
});
