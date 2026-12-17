import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { AppNavigationProp } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { CantongqiBookModal } from '../components/CantongqiBookModal';
import {
  ScriptureQuickPicker,
  loadPersistedScripturePrefs,
  savePersistedScripturePrefs,
} from '../components/ScriptureQuickPicker';
import {
  DEFAULT_MOKUGYO_TEMPO,
  DEFAULT_SCRIPTURE_ID,
  type MokugyoTempoId,
  type ScriptureId,
} from '../utils/meditationScriptures';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import { CANTONGQI_BOOK_CHAPTERS, getCantongqiChapterById, type CantongqiVolume } from '../data/cantongqiBook';
import { formatMeditationDurationLabel } from '../utils/meditationModes';
import {
  CANTONGQI_24H_GUIDE,
  CANTONGQI_CORE_PRINCIPLES,
  CANTONGQI_DAILY_ANCHORS,
  CANTONGQI_DAILY_LOG_KEY,
  CANTONGQI_DISCLAIMER,
  CANTONGQI_SIT_DURATIONS_MIN,
  CANTONGQI_SLOTS,
  HEART_KIDNEY_ALCHEMY_STEPS,
  getCantongqiHourEntry,
  getCantongqiSlotByHour,
  getCantongqiSlotByIndex,
  getFirePhaseMeta,
  getLunarNaJiaInfo,
  toZhHantCantongqiText,
  type CantongqiDailyAnchorId,
  type CantongqiSitSuitability,
} from '../utils/cantongqi';
import { tx, txf } from '../i18n/uiPhrasebook';
import { useForegroundInterval } from '../hooks/useForegroundInterval';

interface CantongqiDayLog {
  anchors: CantongqiDailyAnchorId[];
  shichens: number[];
}

type CantongqiSectionTab = 'hourly' | 'schedule24' | 'library';
type ScheduleFilter = 'all' | 'recommended' | 'sleep_priority' | 'shichen12';

export const CantongqiScreen: React.FC = React.memo(() => {
  const { colors, isDarkMode, language, settings } = useApp();
  const navigation = useNavigation<AppNavigationProp>();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantCantongqiText(s) : s);
  const langKey = isZh ? 'zh' : isEs ? 'es' : 'en';
  const togglingAnchorRef = useRef(false);
  const isMountedRef = useRef(true);
  const userPinnedHourRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [now, setNow] = useState(() => new Date());
  const currentHour = now.getHours();
  const todayDateKey = getLocalDateString(now);
  const currentHourSlot = getCantongqiSlotByHour(currentHour);

  const [sectionTab, setSectionTab] = useState<CantongqiSectionTab>('hourly');
  const [selectedHour, setSelectedHour] = useState<number>(currentHour);
  const [selectedSitMin, setSelectedSitMin] = useState<number>(
    () => getCantongqiHourEntry(currentHour).outline.recommendedMin
  );
  const [dayLog, setDayLog] = useState<CantongqiDayLog>({ anchors: [], shichens: [] });
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('all');
  const [expandedHour24, setExpandedHour24] = useState<number | null>(currentHour);
  const [volumeFilter, setVolumeFilter] = useState<'all' | CantongqiVolume>('all');

  const [bookVisible, setBookVisible] = useState(false);
  const [bookChapterId, setBookChapterId] = useState<string | undefined>(undefined);
  const [bookContextLabel, setBookContextLabel] = useState<string | undefined>(undefined);
  const [scriptureId, setScriptureId] = useState<ScriptureId>(DEFAULT_SCRIPTURE_ID);
  const [mokugyoTempo, setMokugyoTempo] = useState<MokugyoTempoId>(DEFAULT_MOKUGYO_TEMPO);

  const loadTodayLog = useCallback(async () => {
    try {
      const today = getLocalDateString();
      const raw = await AsyncStorage.getItem(CANTONGQI_DAILY_LOG_KEY);
      if (!isMountedRef.current) return;
      if (!raw) {
        setDayLog({ anchors: [], shichens: [] });
        return;
      }
      const parsed = JSON.parse(raw);
      const rawEntry =
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        Object.prototype.hasOwnProperty.call(parsed, today)
          ? parsed[today]
          : undefined;
      const entry =
        rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry) ? rawEntry : undefined;
      setDayLog({
        anchors: Array.isArray(entry?.anchors) ? entry.anchors : [],
        shichens: Array.isArray(entry?.shichens) ? entry.shichens : [],
      });
    } catch {
      if (isMountedRef.current) {
        setDayLog({ anchors: [], shichens: [] });
      }
    }
  }, []);

  useForegroundInterval(() => {
    const nextNow = new Date();
    setNow((prev) =>
      prev.getMinutes() === nextNow.getMinutes() &&
      prev.getHours() === nextNow.getHours() &&
      prev.getDate() === nextNow.getDate()
        ? prev
        : nextNow
    );
  }, 30000);

  useEffect(() => {
    if (userPinnedHourRef.current) return;
    setSelectedHour(currentHour);
    setSelectedSitMin(getCantongqiHourEntry(currentHour).outline.recommendedMin);
  }, [currentHour]);

  useEffect(() => {
    void loadTodayLog();
  }, [todayDateKey, loadTodayLog]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setNow(new Date());
      void loadTodayLog();
      void loadPersistedScripturePrefs()
        .then((prefs) => {
          if (!active || !isMountedRef.current) return;
          setScriptureId(prefs.scriptureId);
          setMokugyoTempo(prefs.mokugyoTempo);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [loadTodayLog])
  );

  const selectHour = (nextHour: number) => {
    const normalized = ((Math.floor(nextHour) % 24) + 24) % 24;
    const entry = getCantongqiHourEntry(normalized);
    userPinnedHourRef.current = normalized !== currentHour;
    setSelectedHour(normalized);
    setSelectedSitMin(entry.outline.recommendedMin);
  };

  const openBookAt = (chapterId?: string, contextLabel?: string) => {
    void Haptics.selectionAsync().catch(() => {});
    setBookChapterId(chapterId);
    setBookContextLabel(contextLabel);
    setBookVisible(true);
  };

  const toggleAnchorDone = async (anchorId: CantongqiDailyAnchorId) => {
    if (togglingAnchorRef.current) return;
    togglingAnchorRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      const today = getLocalDateString();
      const raw = await AsyncStorage.getItem(CANTONGQI_DAILY_LOG_KEY);
      let parsed: unknown = {};
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = {};
        }
      }
      const map: Record<string, CantongqiDayLog> =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, CantongqiDayLog>)
          : {};
      const rawEntry = Object.prototype.hasOwnProperty.call(map, today) ? map[today] : undefined;
      const existingAnchors = Array.isArray(rawEntry?.anchors) ? rawEntry.anchors : [];
      const existingShichens = Array.isArray(rawEntry?.shichens) ? rawEntry.shichens : [];
      const exists = existingAnchors.includes(anchorId);
      const nextAnchors = exists
        ? existingAnchors.filter((a) => a !== anchorId)
        : [...existingAnchors, anchorId];
      const nextEntry: CantongqiDayLog = {
        anchors: nextAnchors,
        shichens: existingShichens,
      };
      map[today] = nextEntry;
      const dateKeys = Object.keys(map).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
      if (dateKeys.length > 90) {
        for (const staleKey of dateKeys.slice(0, dateKeys.length - 90)) {
          delete map[staleKey];
        }
      }
      if (isMountedRef.current) {
        setDayLog(nextEntry);
      }
      await AsyncStorage.setItem(CANTONGQI_DAILY_LOG_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage write error
    } finally {
      togglingAnchorRef.current = false;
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

  const getSuitabilityBadge = (s: CantongqiSitSuitability) => {
    if (s === 'recommended') {
      return {
        bg: isDarkMode ? '#4A3410' : '#FEF3C7',
        fg: isDarkMode ? '#FCD34D' : '#92400E',
        label: isHant ? '⭐ 宜靜坐' : isZh ? '⭐ 宜静坐' : isEs ? '⭐ Ideal Meditar' : tx(language, "⭐ Prime Sit"),
      };
    }
    if (s === 'sleep_priority') {
      return {
        bg: isDarkMode ? '#1E2654' : '#E0E7FF',
        fg: isDarkMode ? '#C7D2FE' : '#3730A3',
        label: isHant ? '🌙 深睡優先' : isZh ? '🌙 深睡优先' : isEs ? '🌙 Prioridad Sueño' : tx(language, "🌙 Sleep Priority"),
      };
    }
    return {
      bg: isDarkMode ? '#10344A' : '#E0F2FE',
      fg: isDarkMode ? '#7DD3FC' : '#075985',
      label: isHant ? '🌿 宜輕調' : isZh ? '🌿 宜轻调' : isEs ? '🌿 Pausa Suave' : tx(language, "🌿 Light Reset"),
    };
  };

  const launchSitForHour = (targetHour: number, overrideDuration?: number) => {
    const targetEntry = getCantongqiHourEntry(targetHour);
    const targetSlot = getCantongqiSlotByIndex(targetEntry.shichenIndex);
    const mins = overrideDuration ?? targetEntry.outline.recommendedMin;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    navigation.navigate('Meditation', {
      launchMode: 'cantongqi_alchemy',
      shichenIndex: targetSlot.shichenIndex,
      hour: targetEntry.hour,
      durationMin: mins,
      recommendedSound: targetSlot.recommendedSound,
      scriptureId,
      mokugyoTempo,
      autoStart: true,
      launchToken: Date.now(),
    });
  };

  const defaultHourForShichen = (shichenIndex: number) => {
    if (shichenIndex === 0) return 0;
    return shichenIndex * 2 - 1;
  };

  const launchSitForHourRef = useRef(launchSitForHour);
  launchSitForHourRef.current = launchSitForHour;

  const handleSelectScripture = useCallback((nextId: ScriptureId) => {
    setScriptureId(nextId);
    void savePersistedScripturePrefs({ scriptureId: nextId }).catch(() => {});
  }, []);

  const handleSelectMokugyoTempo = useCallback((nextTempo: MokugyoTempoId) => {
    setMokugyoTempo(nextTempo);
    void savePersistedScripturePrefs({ mokugyoTempo: nextTempo }).catch(() => {});
  }, []);

  const handleCloseBookModal = useCallback(() => {
    setBookVisible(false);
  }, []);

  const handleStartSitForShichen = useCallback((shichenIdx: number) => {
    launchSitForHourRef.current(defaultHourForShichen(shichenIdx));
  }, []);

  const clockLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const suitabilityBadge = getSuitabilityBadge(hourEntry.outline.suitability);

  const filtered24Hours = useMemo(() => {
    if (scheduleFilter === 'recommended') {
      return CANTONGQI_24H_GUIDE.filter((e) => e.outline.suitability === 'recommended');
    }
    if (scheduleFilter === 'sleep_priority') {
      return CANTONGQI_24H_GUIDE.filter((e) => e.outline.suitability === 'sleep_priority');
    }
    return CANTONGQI_24H_GUIDE;
  }, [scheduleFilter]);

  const filteredChapters = useMemo(() => {
    if (volumeFilter === 'all') return CANTONGQI_BOOK_CHAPTERS;
    return CANTONGQI_BOOK_CHAPTERS.filter((c) => c.volume === volumeFilter);
  }, [volumeFilter]);

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + (rl.isCompactHeight ? vs(10) : vs(16)),
            paddingBottom: Math.max(vs(36), insets.bottom + vs(24)),
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
            maxWidth: rl.isDualColumn ? Math.min(rl.contentMaxWidth, 860) : rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        {/* 独立页头：标题 + 永久免费徽章 + 原典直达 */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(6), marginBottom: vs(2) }}>
              <Text style={[styles.eyebrow, { color: colors.primary }]}>
                {isHant ? '☯️ 魏伯陽 · 周易參同契獨立修持館' : isZh ? '☯️ 魏伯阳 · 周易参同契独立修持馆' : isEs ? '☯️ WEI BOYANG · CANTONGQI' : tx(language, "☯️ WEI BOYANG · CANTONGQI SANCTUARY")}
              </Text>
              <View style={[styles.freePill, { backgroundColor: isDarkMode ? '#143824' : '#E7F6EC' }]}>
                <Text style={[styles.freePillText, { color: isDarkMode ? '#6EE7B7' : '#1E7E46' }]}>
                  {isHant ? '🆓 100% 免費' : isZh ? '🆓 100% 免费' : isEs ? '🆓 GRATIS' : tx(language, "🆓 FREE")}
                </Text>
              </View>
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              {isHant ? '參同契 · 24時丹道' : isZh ? '参同契 · 24时丹道' : isEs ? 'Cantongqi · Alquimia 24h' : tx(language, "Cantongqi · 24h Alchemy")}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '閱原典' : isZh ? '阅原典' : isEs ? 'Texto' : tx(language, "📜 Read Text")}
            style={[styles.bookHeaderBtn, { backgroundColor: colors.primary }]}
            onPress={() =>
              openBookAt(
                hourEntry.chapterId,
                `${hourEntry.timeRange} · ${isZh ? zhText(hourEntry.keLabelZh) : isEs ? hourEntry.keLabelEs : tx(language, hourEntry.keLabelEn)}`
              )
            }
          >
            <Text style={styles.bookHeaderBtnText}>
              {isHant ? '📜 閱原典' : isZh ? '📜 阅原典' : isEs ? '📜 Texto' : tx(language, "📜 Read Text")}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 顶部醒目健康与安全免责声明 */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isHant ? '健康與安全免責聲明' : isZh ? '健康与安全免责声明' : isEs ? 'Aviso de salud y seguridad' : tx(language, CANTONGQI_DISCLAIMER.shortEn)}
          activeOpacity={0.85}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setSectionTab('library');
          }}
          style={[
            styles.topDisclaimerBanner,
            {
              backgroundColor: isDarkMode ? '#3A1925' : '#FFF4F6',
              borderColor: isDarkMode ? '#A84B63' : '#E59AA8',
            },
          ]}
        >
          <Text style={[styles.topDisclaimerText, { color: isDarkMode ? '#FFD1DF' : '#8D243C' }]}>
            {isZh
              ? zhText(CANTONGQI_DISCLAIMER.shortZh)
              : isEs
              ? CANTONGQI_DISCLAIMER.shortEs
              : tx(language, CANTONGQI_DISCLAIMER.shortEn)}
          </Text>
        </TouchableOpacity>

        {/* 独立三段导航：此时纲要 | 24时总表 | 原典与心法 */}
        <View
          accessibilityRole="tablist"
          style={[styles.sectionTabBar, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {([
            { id: 'hourly' as const, zh: '🕰️ 此时纲要', zhHant: '🕰️ 此時綱要', en: '🕰️ Now & Outline', es: '🕰️ Ahora' },
            { id: 'schedule24' as const, zh: '📋 24时总表', zhHant: '📋 24時總表', en: '📋 24h Schedule', es: '📋 Tabla 24h' },
            { id: 'library' as const, zh: '📜 原典心法', zhHant: '📜 原典心法', en: '📜 Book & Laws', es: '📜 Libro y Leyes' },
          ]).map((tab) => {
            const active = sectionTab === tab.id;
            const tabLabel = isHant ? tab.zhHant : isZh ? tab.zh : isEs ? tab.es : tx(language, tab.en);
            return (
              <TouchableOpacity
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tabLabel}
                style={[styles.sectionTabBtn, active && { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setSectionTab(tab.id);
                }}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[styles.sectionTabText, { color: active ? '#FFFFFF' : colors.textSecondary }]}
                >
                  {tabLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {sectionTab === 'hourly' && (
          <>
            {/* 24小时实修主卡 */}
            <Card style={[styles.heroCard, { borderColor: safeHexAlpha(fireMeta.color, '55'), borderWidth: 1.5 }]}>
              <View style={styles.hourNavRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="-1h"
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  style={[styles.hourNavBtn, { backgroundColor: colors.backgroundSecondary }]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    selectHour((selectedHour + 23) % 24);
                  }}
                >
                  <Text style={[styles.hourNavBtnText, { color: colors.text }]}>◀ -1h</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    isNowHour
                      ? `${clockLabel} · ${isZh ? '此刻' : isEs ? 'Ahora' : tx(language, "Now")} (${hourEntry.timeRange})`
                      : `${hourEntry.timeRange} · ${isZh ? '回此刻' : isEs ? 'Volver' : tx(language, "Now")}`
                  }
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  style={[
                    styles.nowPill,
                    {
                      backgroundColor: isNowHour ? safeHexAlpha(fireMeta.color, '16') : colors.backgroundSecondary,
                      borderColor: isNowHour ? fireMeta.color : colors.border,
                    },
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    selectHour(currentHour);
                  }}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(11.5), fontWeight: '800', color: fireMeta.color, fontVariant: ['tabular-nums'] }}>
                    {isNowHour
                      ? `${clockLabel} · ${isZh ? '此刻' : isEs ? 'Ahora' : tx(language, "Now")} (${hourEntry.timeRange})`
                      : `${hourEntry.timeRange} · ${isZh ? '回此刻' : isEs ? 'Volver' : tx(language, "Now")}`}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="+1h"
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  style={[styles.hourNavBtn, { backgroundColor: colors.backgroundSecondary }]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    selectHour((selectedHour + 1) % 24);
                  }}
                >
                  <Text style={[styles.hourNavBtnText, { color: colors.text }]}>+1h ▶</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.heroTop}>
                <View style={[styles.hexBox, { backgroundColor: safeHexAlpha(fireMeta.color, '16') }]}>
                  <Text style={[styles.hexSymbol, { color: fireMeta.color }]}>{slot.hexagramSymbol}</Text>
                  <Text style={[styles.yangCounter, { color: fireMeta.color }]}>
                    {isHant ? `${slot.yangLines}陽` : isZh ? `${slot.yangLines}阳` : `${slot.yangLines}Y`}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginBottom: vs(4) }}>
                    <View style={[styles.badgePill, { backgroundColor: fireMeta.color }]}>
                      <Text style={styles.badgePillText}>
                        {fireMeta.icon}{' '}
                        {isZh ? zhText(fireMeta.labelZh) : isEs ? fireMeta.labelEs : tx(language, fireMeta.labelEn)}
                      </Text>
                    </View>
                    <View style={[styles.badgePill, { backgroundColor: suitabilityBadge.bg }]}>
                      <Text style={{ color: suitabilityBadge.fg, fontSize: fs(10.5), fontWeight: '800' }}>
                        {suitabilityBadge.label}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.slotHeadline, { color: colors.text }]}>
                    {isZh ? zhText(hourEntry.keLabelZh) : isEs ? hourEntry.keLabelEs : tx(language, hourEntry.keLabelEn)} ·{' '}
                    {isZh ? zhText(slot.hexagramZh) : isEs ? slot.hexagramEs : tx(language, slot.hexagramEn)}
                  </Text>
                  <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(1) }}>
                    {isZh ? zhText(slot.practiceTitleZh) : isEs ? slot.practiceTitleEs : tx(language, slot.practiceTitleEn)}
                  </Text>
                </View>
              </View>

              {/* 心火(离) × 肾水(坎) 实时两药对照 */}
              <View style={styles.paramGrid}>
                <View
                  style={[
                    styles.paramItem,
                    {
                      backgroundColor: isDarkMode ? '#382115' : '#FFF5EF',
                      borderColor: isDarkMode ? '#8C4B2C' : '#F2C5AA',
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text style={[styles.paramLbl, { color: isDarkMode ? '#FDBA8C' : '#B34D1B' }]}>
                    {isHant ? '🔥 心火（離 · 神）' : isZh ? '🔥 心火（离 · 神）' : isEs ? '🔥 Fuego Cardíaco' : tx(language, "🔥 Heart-Fire (Li)")}
                  </Text>
                  <Text style={[styles.paramVal, { color: isDarkMode ? '#FDE4D3' : '#5A2A12' }]}>
                    {isZh ? zhText(hourEntry.heartFireZh) : isEs ? hourEntry.heartFireEs : tx(language, hourEntry.heartFireEn)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.paramItem,
                    {
                      backgroundColor: isDarkMode ? '#132B3A' : '#EFF7FC',
                      borderColor: isDarkMode ? '#2E6282' : '#B8D8ED',
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text style={[styles.paramLbl, { color: isDarkMode ? '#7DD3FC' : '#1F618D' }]}>
                    {isHant ? '💧 腎水（坎 · 精）' : isZh ? '💧 肾水（坎 · 精）' : isEs ? '💧 Agua Renal' : tx(language, "💧 Kidney-Water (Kan)")}
                  </Text>
                  <Text style={[styles.paramVal, { color: isDarkMode ? '#D6F0FD' : '#163D57' }]}>
                    {isZh ? zhText(hourEntry.kidneyWaterZh) : isEs ? hourEntry.kidneyWaterEs : tx(language, hourEntry.kidneyWaterEn)}
                  </Text>
                </View>
              </View>

              {/* 本小时详细打坐实修纲要 */}
              <View style={[styles.outlineBox, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                <Text style={[styles.outlineHeading, { color: colors.primary }]}>
                  {isHant
                    ? `📋 ${hourEntry.timeRange} 本小時打坐實修綱要`
                    : isZh
                    ? `📋 ${hourEntry.timeRange} 本小时打坐实修纲要`
                    : isEs
                    ? `📋 Guía Horaria ${hourEntry.timeRange}`
                    : txf(language, "📋 Hourly Meditation Outline ({0})", hourEntry.timeRange)}
                </Text>

                <View style={styles.outlineField}>
                  <Text style={[styles.outlineFieldTitle, { color: colors.text }]}>
                    {isHant ? '🪑 坐姿與手式' : isZh ? '🪑 坐姿与手式' : isEs ? '🪑 Postura y Manos' : tx(language, "🪑 Posture & Hands")}
                  </Text>
                  <Text style={[styles.outlineFieldText, { color: colors.textSecondary }]}>
                    {isZh ? zhText(hourEntry.outline.postureZh) : isEs ? hourEntry.outline.postureEs : tx(language, hourEntry.outline.postureEn)}
                  </Text>
                </View>

                <View style={styles.outlineField}>
                  <Text style={[styles.outlineFieldTitle, { color: colors.text }]}>
                    {isHant ? '🌬️ 呼吸火候' : isZh ? '🌬️ 呼吸火候' : isEs ? '🌬️ Ritmo Respiratorio' : tx(language, "🌬️ Breath & Fire Timing")}
                  </Text>
                  <Text style={[styles.outlineFieldText, { color: colors.textSecondary }]}>
                    {isZh ? zhText(hourEntry.outline.breathDetailZh) : isEs ? hourEntry.outline.breathDetailEs : tx(language, hourEntry.outline.breathDetailEn)}
                  </Text>
                </View>

                <View style={styles.outlineField}>
                  <Text style={[styles.outlineFieldTitle, { color: colors.text }]}>
                    {isHant ? '☯️ 心腎意守' : isZh ? '☯️ 心肾意守' : isEs ? '☯️ Contemplación' : tx(language, "☯️ Mind-Body Contemplation")}
                  </Text>
                  <Text style={[styles.outlineFieldText, { color: colors.textSecondary }]}>
                    {isZh ? zhText(hourEntry.outline.mindMethodZh) : isEs ? hourEntry.outline.mindMethodEs : tx(language, hourEntry.outline.mindMethodEn)}
                  </Text>
                </View>

                <View style={[styles.stepsContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.outlineFieldTitle, { color: colors.primary, marginBottom: vs(4) }]}>
                    {isHant ? '📝 四步打坐綱要（順序行持）' : isZh ? '📝 四步打坐纲要（顺序行持）' : isEs ? '📝 4 Pasos de Práctica' : tx(language, "📝 4-Step Sit Outline")}
                  </Text>
                  {(isZh
                    ? hourEntry.outline.stepsZh.map(zhText)
                    : isEs
                    ? hourEntry.outline.stepsEs
                    : hourEntry.outline.stepsEn.map((s) => tx(language, s))
                  ).map((stepLine, idx) => (
                    <Text key={idx} style={[styles.stepLineText, { color: colors.text }]}>
                      {idx + 1}. {stepLine}
                    </Text>
                  ))}
                </View>

                <View style={[styles.tabooBox, { backgroundColor: isDarkMode ? '#3A1925' : '#FFF1F3' }]}>
                  <Text style={[styles.tabooText, { color: isDarkMode ? '#FFD1DF' : '#9C254A' }]}>
                    🚫 {isHant ? '本小時禁忌：' : isZh ? '本小时禁忌：' : isEs ? 'Evitar ahora: ' : tx(language, "Hour Caution: ")}
                    {isZh ? zhText(hourEntry.outline.tabooZh) : isEs ? hourEntry.outline.tabooEs : tx(language, hourEntry.outline.tabooEn)}
                  </Text>
                </View>
              </View>

              {isFemaleSafe && (
                <View
                  style={[
                    styles.femaleSafeBox,
                    {
                      backgroundColor: isDarkMode ? '#3A1925' : '#FFF1F5',
                      borderColor: isDarkMode ? '#A84B63' : '#E8A5BC',
                    },
                  ]}
                >
                  <Text style={[styles.femaleSafeText, { color: isDarkMode ? '#FFD1DF' : '#9C254A' }]}>
                    🌸 {isZh ? zhText(slot.femaleGentleNoteZh) : isEs ? slot.femaleGentleNoteEs : tx(language, slot.femaleGentleNoteEn)}
                  </Text>
                </View>
              )}

              {/* 自选打坐时长（5分 ~ 3小时） */}
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                {isHant
                  ? `⏱️ 選擇打坐時長（本小時默認 ${formatMeditationDurationLabel(hourEntry.outline.recommendedMin, language)} · 最長 3 小時）：`
                  : isZh
                  ? `⏱️ 选择打坐时长（本小时默认 ${formatMeditationDurationLabel(hourEntry.outline.recommendedMin, 'zh')} · 最长 3 小时）：`
                  : isEs
                  ? `⏱️ Duración (hasta 3h):`
                  : tx(language, "⏱️ Sit Duration (up to 3h):")}
              </Text>
              <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginBottom: vs(10) }}>
                {CANTONGQI_SIT_DURATIONS_MIN.map((mins) => {
                  const active = selectedSitMin === mins;
                  const durLabel = formatMeditationDurationLabel(mins, langKey);
                  return (
                    <TouchableOpacity
                      key={`ctq-${mins}`}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={durLabel}
                      style={{
                        paddingHorizontal: rs(10),
                        paddingVertical: vs(5),
                        borderRadius: rs(8),
                        borderWidth: 1,
                        borderColor: active ? fireMeta.color : colors.border,
                        backgroundColor: active ? fireMeta.color : colors.backgroundSecondary,
                      }}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setSelectedSitMin(mins);
                      }}
                    >
                      <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: active ? '#FFFFFF' : colors.text, fontVariant: ['tabular-nums'] }}>
                        {durLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <ScriptureQuickPicker
                scriptureId={scriptureId}
                mokugyoTempo={mokugyoTempo}
                accentColor={fireMeta.color}
                onSelectScripture={handleSelectScripture}
                onSelectTempo={handleSelectMokugyoTempo}
              />

              <View style={{ gap: vs(8) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    isHant
                      ? `按 ${hourEntry.timeRange} 綱要靜坐`
                      : isZh
                      ? `按 ${hourEntry.timeRange} 纲要静坐`
                      : isEs
                      ? `Iniciar Guía ${hourEntry.timeRange}`
                      : txf(language, "🧘 Start {0} Sit ({1})", hourEntry.timeRange, formatMeditationDurationLabel(selectedSitMin, language))
                  }
                  style={[styles.ctaButton, { backgroundColor: fireMeta.color }]}
                  activeOpacity={0.88}
                  onPress={() => launchSitForHour(hourEntry.hour, selectedSitMin)}
                >
                  <Text style={styles.ctaText}>
                    {isHant
                      ? `🧘 按「${hourEntry.timeRange}」綱要靜坐 (${formatMeditationDurationLabel(selectedSitMin, language)})`
                      : isZh
                      ? `🧘 按「${hourEntry.timeRange}」纲要静坐 (${formatMeditationDurationLabel(selectedSitMin, 'zh')})`
                      : isEs
                      ? `🧘 Iniciar Guía ${hourEntry.timeRange} (${formatMeditationDurationLabel(selectedSitMin, 'es')})`
                      : txf(language, "🧘 Start {0} Sit ({1})", hourEntry.timeRange, formatMeditationDurationLabel(selectedSitMin, language))}
                  </Text>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: rs(8) }}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? zhText(primaryChapter.titleZh) : isEs ? primaryChapter.titleEs : tx(language, primaryChapter.titleEn)}
                    style={[
                      styles.bookJumpBtn,
                      { flex: 1, borderColor: colors.primary, backgroundColor: safeHexAlpha(colors.primary, '12') },
                    ]}
                    onPress={() =>
                      openBookAt(
                        hourEntry.chapterId,
                        `${hourEntry.timeRange} · ${isZh ? zhText(primaryChapter.titleZh) : isEs ? primaryChapter.titleEs : tx(language, primaryChapter.titleEn)}`
                      )
                    }
                  >
                    <Text numberOfLines={1} style={[styles.bookJumpText, { color: colors.primary }]}>
                      📖 {isHant ? `直達原文：${zhText(primaryChapter.titleZh)}` : isZh ? `直达原文：${primaryChapter.titleZh}` : isEs ? `Texto: ${primaryChapter.titleEs}` : txf(language, "Read: {0}", tx(language, primaryChapter.titleEn))}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '延展心法' : isZh ? '延展心法' : isEs ? 'Más' : tx(language, "Deepen ›")}
                    style={[
                      styles.bookJumpBtn,
                      { borderColor: colors.border, backgroundColor: colors.backgroundSecondary, paddingHorizontal: rs(10) },
                    ]}
                    onPress={() =>
                      openBookAt(
                        hourEntry.secondaryChapterId,
                        `${hourEntry.timeRange} · ${isZh ? zhText(secondaryChapter.titleZh) : isEs ? secondaryChapter.titleEs : tx(language, secondaryChapter.titleEn)}`
                      )
                    }
                  >
                    <Text style={[styles.bookJumpText, { color: colors.textSecondary }]}>
                      {isZh ? '延展心法 ›' : isEs ? 'Más ›' : tx(language, "Deepen ›")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>

            {/* 今日简修 4 枢纽打卡 */}
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>
                  {isHant ? '🪷 今日簡修 4 樞紐（日常只需擇 1~4 刻）' : isZh ? '🪷 今日简修 4 枢纽（日常只需择 1~4 刻）' : isEs ? '🪷 4 Anclas Diarias Simples' : tx(language, "🪷 4 Simple Daily Anchors")}
                </Text>
                <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                  {dayLog.anchors.length}/4
                </Text>
              </View>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                {isHant
                  ? '不必 24 小時全坐！選清晨、正午過午止食、黃昏沐浴、睡前封爐這 4 個樞紐即可，靜坐滿 1 分鐘自動記入。'
                  : isZh
                  ? '不必 24 小时全坐！选清晨、正午过午止食、黄昏沐浴、睡前封炉这 4 个枢纽即可，静坐满 1 分钟自动记入。'
                  : isEs
                  ? 'Basta elegir 1–4 pausas clave al día; meditar >1 min las registra automáticamente.'
                  : tx(language, "Pick 1–4 key anchors daily; any Cantongqi sit over 1 minute logs automatically.")}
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
                          borderColor: isSelected ? colors.primary : done ? safeHexAlpha(colors.success, '66', '#2E7D32') : 'transparent',
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={isZh ? zhText(anchor.titleZh) : isEs ? anchor.titleEs : tx(language, anchor.titleEn)}
                        style={{ flex: 1 }}
                        activeOpacity={0.8}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          selectHour(defaultHourForShichen(anchor.defaultShichenIndex));
                        }}
                      >
                        <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.text }}>
                          {anchor.icon} {isZh ? zhText(anchor.titleZh) : isEs ? anchor.titleEs : tx(language, anchor.titleEn)} ·{' '}
                          <Text style={{ fontSize: fs(11), fontWeight: '600', color: colors.textLight }}>
                            {anchor.timeWindow}
                          </Text>
                        </Text>
                        <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(2), lineHeight: fs(16) }}>
                          {isZh ? zhText(anchor.subtitleZh) : isEs ? anchor.subtitleEs : tx(language, anchor.subtitleEn)}
                        </Text>
                      </TouchableOpacity>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6) }}>
                        <TouchableOpacity
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: done }}
                          accessibilityLabel={isZh ? zhText(anchor.titleZh) : isEs ? anchor.titleEs : tx(language, anchor.titleEn)}
                          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                          style={[
                            styles.checkBtn,
                            {
                              backgroundColor: done ? colors.success : colors.card,
                              borderColor: done ? colors.success : colors.border,
                            },
                          ]}
                          onPress={() => {
                            void toggleAnchorDone(anchor.id);
                          }}
                        >
                          <Text style={{ fontSize: fs(12), fontWeight: '800', color: done ? '#FFF' : colors.textSecondary }}>
                            {done ? '✓' : '○'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={isHant ? '靜坐' : isZh ? '静坐' : isEs ? 'Ir' : tx(language, "Sit")}
                          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                          style={[styles.miniSitBtn, { backgroundColor: colors.primary }]}
                          onPress={() => launchSitForHour(defaultHourForShichen(anchor.defaultShichenIndex))}
                        >
                          <Text style={{ color: '#FFF', fontSize: fs(11), fontWeight: '800' }}>
                            {isHant ? '靜坐' : isZh ? '静坐' : isEs ? 'Ir' : tx(language, "Sit")}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            </Card>
          </>
        )}

        {sectionTab === 'schedule24' && (
          <Card style={styles.sectionCard}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text, marginBottom: vs(4) }]}>
              {isHant ? '📋 24 小時逐時丹道綱要總表' : isZh ? '📋 24 小时逐时丹道纲要总表' : isEs ? '📋 Horario Completo 24h' : tx(language, "📋 Complete 24-Hour Meditation Outline")}
            </Text>
            <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
              {isHant
                ? '展開任意小時即可查看坐姿、呼吸火候、心腎意守、4 步綱要及禁忌，並可直入原典與打坐。'
                : isZh
                ? '展开任意小时即可查看坐姿、呼吸火候、心肾意守、4 步纲要及禁忌，并可直入原典与打坐。'
                : isEs
                ? 'Expande cualquier hora para ver postura, respiración, 4 pasos y acceso al texto clásico.'
                : tx(language, "Expand any hour for full posture, breath timing, 4-step sit outline, caution, and classical passage.")}
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: rs(6), marginBottom: vs(10) }}>
              {([
                { id: 'all' as const, zh: '全部 24h', zhHant: '全部 24h', en: 'All 24h', es: 'Todas 24h' },
                { id: 'recommended' as const, zh: '⭐ 宜静坐 (8h)', zhHant: '⭐ 宜靜坐 (8h)', en: '⭐ Prime Sits', es: '⭐ Ideales' },
                { id: 'sleep_priority' as const, zh: '🌙 夜间深睡 (5h)', zhHant: '🌙 夜間深睡 (5h)', en: '🌙 Sleep Hours', es: '🌙 Sueño' },
                { id: 'shichen12' as const, zh: '☯️ 12 时辰卦盘', zhHant: '☯️ 12 時辰卦盤', en: '☯️ 12-Shichen Grid', es: '☯️ 12 Horarios' },
              ]).map((f) => {
                const active = scheduleFilter === f.id;
                const fLabel = isHant ? f.zhHant : isZh ? f.zh : isEs ? f.es : tx(language, f.en);
                return (
                  <TouchableOpacity
                    key={f.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={fLabel}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setScheduleFilter(f.id);
                    }}
                  >
                    <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                      {fLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {scheduleFilter === 'shichen12' ? (
              <View style={styles.grid12}>
                {CANTONGQI_SLOTS.map((item) => {
                  const pMeta = getFirePhaseMeta(item.firePhase);
                  const selected = item.shichenIndex === slot.shichenIndex;
                  const nowHere = item.shichenIndex === currentHourSlot.shichenIndex;
                  const doneHere = dayLog.shichens.includes(item.shichenIndex);
                  return (
                    <TouchableOpacity
                      key={item.shichenIndex}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${isZh ? zhText(item.branchZh) : item.branchEs.split(' ')[0]} · ${isZh ? zhText(item.hexagramZh.split(' · ')[1] || item.hexagramZh) : tx(language, item.hexagramEn).split(' ')[0]}`}
                      activeOpacity={0.8}
                      style={[
                        styles.cell12,
                        rl.isNarrowCover && { width: '48.5%' },
                        {
                          backgroundColor: selected ? safeHexAlpha(pMeta.color, '18') : colors.backgroundSecondary,
                          borderColor: selected ? pMeta.color : nowHere ? colors.primary : 'transparent',
                          borderWidth: selected || nowHere ? 1.5 : 1,
                        },
                      ]}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        selectHour(defaultHourForShichen(item.shichenIndex));
                        setSectionTab('hourly');
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: fs(15), color: pMeta.color }}>{item.hexagramSymbol}</Text>
                        <Text style={{ fontSize: fs(11) }}>{pMeta.icon}</Text>
                      </View>
                      <Text
                        style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.text, marginTop: vs(2) }}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                      >
                        {isZh ? zhText(item.branchZh) : item.branchEs.split(' ')[0]} ·{' '}
                        {isZh ? zhText(item.hexagramZh.split(' · ')[1] || item.hexagramZh) : tx(language, item.hexagramEn).split(' ')[0]}
                      </Text>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: vs(2) }}>
                        <Text style={{ fontSize: fs(10), color: colors.textLight }}>{item.range.slice(0, 5)}</Text>
                        {doneHere ? (
                          <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.success }}>✓</Text>
                        ) : nowHere ? (
                          <Text style={{ fontSize: fs(9.5), fontWeight: '800', color: colors.primary }}>
                            {isZh ? '此刻' : tx(language, "NOW")}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={{ gap: vs(8) }}>
                {filtered24Hours.map((entry) => {
                  const entrySlot = getCantongqiSlotByIndex(entry.shichenIndex);
                  const pMeta = getFirePhaseMeta(entrySlot.firePhase);
                  const suit = getSuitabilityBadge(entry.outline.suitability);
                  const isNow = entry.hour === currentHour;
                  const expanded = expandedHour24 === entry.hour;

                  return (
                    <View
                      key={entry.hour}
                      style={[
                        styles.scheduleCard,
                        {
                          backgroundColor: colors.backgroundSecondary,
                          borderColor: expanded ? pMeta.color : isNow ? colors.primary : colors.border,
                          borderWidth: expanded || isNow ? 1.5 : 1,
                        },
                      ]}
                    >
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityState={{ expanded }}
                        accessibilityLabel={`${entry.timeRange} ${entrySlot.hexagramSymbol} ${isZh ? zhText(entry.keLabelZh.split('（')[0]) : isEs ? entry.keLabelEs : tx(language, entry.keLabelEn)}`}
                        activeOpacity={0.82}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setExpandedHour24((prev) => (prev === entry.hour ? null : entry.hour));
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(6) }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flex: 1, flexWrap: 'wrap' }}>
                            <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: pMeta.color }}>
                              {entry.timeRange}
                            </Text>
                            <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.text }}>
                              {entrySlot.hexagramSymbol} {isZh ? zhText(entry.keLabelZh.split('（')[0]) : isEs ? entry.keLabelEs : tx(language, entry.keLabelEn)}
                            </Text>
                            <View style={{ backgroundColor: suit.bg, borderRadius: rs(5), paddingHorizontal: rs(6), paddingVertical: vs(1) }}>
                              <Text style={{ fontSize: fs(9.5), fontWeight: '800', color: suit.fg }}>{suit.label}</Text>
                            </View>
                            {isNow && (
                              <View style={[styles.nowTinyTag, { backgroundColor: colors.primary }]}>
                                <Text style={{ color: '#FFF', fontSize: fs(9.5), fontWeight: '800' }}>
                                  {isZh ? '此刻' : tx(language, "NOW")}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={{ fontSize: fs(12), color: colors.primary, fontWeight: '800' }}>
                            {expanded ? '▲' : '▼'}
                          </Text>
                        </View>
                        <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(4), lineHeight: fs(16.5) }}>
                          {isZh ? zhText(entry.hourlyActionZh) : isEs ? entry.hourlyActionEs : tx(language, entry.hourlyActionEn)}
                        </Text>
                      </TouchableOpacity>

                      {expanded && (
                        <View style={[styles.expandedOutline, { borderTopColor: colors.border }]}>
                          <Text style={{ fontSize: fs(11.5), color: colors.text, lineHeight: fs(17) }}>
                            <Text style={{ fontWeight: '800' }}>{isZh ? '🪑 坐姿：' : '🪑 '}</Text>
                            {isZh ? zhText(entry.outline.postureZh) : isEs ? entry.outline.postureEs : tx(language, entry.outline.postureEn)}
                          </Text>
                          <Text style={{ fontSize: fs(11.5), color: colors.text, lineHeight: fs(17) }}>
                            <Text style={{ fontWeight: '800' }}>{isZh ? '🌬️ 火候：' : '🌬️ '}</Text>
                            {isZh ? zhText(entry.outline.breathDetailZh) : isEs ? entry.outline.breathDetailEs : tx(language, entry.outline.breathDetailEn)}
                          </Text>
                          <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, lineHeight: fs(17) }}>
                            <Text style={{ fontWeight: '800', color: colors.text }}>{isZh ? '☯️ 意守：' : '☯️ '}</Text>
                            {isZh ? zhText(entry.outline.mindMethodZh) : isEs ? entry.outline.mindMethodEs : tx(language, entry.outline.mindMethodEn)}
                          </Text>
                          <View style={{ backgroundColor: colors.card, borderRadius: rs(8), padding: rs(8), gap: vs(2) }}>
                            {(isZh
                              ? entry.outline.stepsZh.map(zhText)
                              : isEs
                              ? entry.outline.stepsEs
                              : entry.outline.stepsEn.map((s) => tx(language, s))
                            ).map((line, i) => (
                              <Text key={i} style={{ fontSize: fs(11), color: colors.text, lineHeight: fs(16) }}>
                                {i + 1}. {line}
                              </Text>
                            ))}
                          </View>
                          <Text style={[styles.tabooText, { color: isDarkMode ? '#FFD1DF' : '#9C254A' }]}>
                            🚫 {isZh ? zhText(entry.outline.tabooZh) : isEs ? entry.outline.tabooEs : tx(language, entry.outline.tabooEn)}
                          </Text>

                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: vs(4) }}>
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={isHant ? `照此靜坐 (${entry.outline.recommendedMin}m)` : isZh ? `照此静坐 (${entry.outline.recommendedMin}m)` : isEs ? `Meditar (${entry.outline.recommendedMin}m)` : txf(language, "Sit ({0}m)", entry.outline.recommendedMin)}
                              style={[
                                styles.miniActionBtn,
                                {
                                  backgroundColor: pMeta.color,
                                  flex: 1,
                                  minWidth: rl.isNarrowCover ? '100%' : rs(112),
                                },
                              ]}
                              onPress={() => launchSitForHour(entry.hour, entry.outline.recommendedMin)}
                            >
                              <Text
                                style={{ color: '#FFF', fontSize: fs(11.5), fontWeight: '800' }}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.82}
                              >
                                🧘 {isHant ? `照此靜坐 (${entry.outline.recommendedMin}m)` : isZh ? `照此静坐 (${entry.outline.recommendedMin}m)` : isEs ? `Meditar (${entry.outline.recommendedMin}m)` : txf(language, "Sit ({0}m)", entry.outline.recommendedMin)}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={isZh ? '原文' : isEs ? 'Texto' : tx(language, "Passage")}
                              style={[styles.miniActionBtn, { backgroundColor: colors.card, borderColor: colors.primary, borderWidth: 1 }]}
                              onPress={() =>
                                openBookAt(
                                  entry.chapterId,
                                  `${entry.timeRange} · ${isZh ? zhText(entry.keLabelZh.split('（')[0]) : tx(language, entry.keLabelEn)}`
                                )
                              }
                            >
                              <Text
                                style={{ color: colors.primary, fontSize: fs(11.5), fontWeight: '800' }}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.82}
                              >
                                📖 {isZh ? '原文' : isEs ? 'Texto' : tx(language, "Passage")}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={isHant ? '設為主視圖' : isZh ? '设为主视图' : tx(language, "Focus")}
                              style={[styles.miniActionBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}
                              onPress={() => {
                                void Haptics.selectionAsync().catch(() => {});
                                selectHour(entry.hour);
                                setSectionTab('hourly');
                              }}
                            >
                              <Text
                                style={{ color: colors.textSecondary, fontSize: fs(11.5), fontWeight: '800' }}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.82}
                              >
                                {isHant ? '設為主視圖' : isZh ? '设为主视图' : tx(language, "Focus")}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </Card>
        )}

        {sectionTab === 'library' && (
          <>
            {/* 今日月体纳甲 */}
            <Card style={styles.sectionCard}>
              <View style={[styles.sectionHeader, { gap: rs(8) }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: fs(24) }}>{lunar.trigramSymbol}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {isZh ? zhText(lunar.phaseTitleZh) : isEs ? lunar.phaseTitleEs : tx(language, lunar.phaseTitleEn)}
                    </Text>
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                      {isHant ? `月體納甲 · ${zhText(lunar.stemZh)}` : isZh ? `月体纳甲 · ${lunar.stemZh}` : isEs ? 'Ciclo NaJia Lunar' : tx(language, "Cantongqi Lunar NaJia")}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '📖 納甲原文' : isZh ? '📖 纳甲原文' : isEs ? '📖 Texto' : tx(language, "📖 Passage")}
                  style={[styles.miniOutlineBtn, { flexShrink: 0, borderColor: colors.primary }]}
                  onPress={() => openBookAt(lunar.chapterId, isZh ? zhText(lunar.phaseTitleZh) : tx(language, lunar.phaseTitleEn))}
                >
                  <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }} numberOfLines={1}>
                    {isHant ? '📖 納甲原文' : isZh ? '📖 纳甲原文' : isEs ? '📖 Texto' : tx(language, "📖 Passage")}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={{ fontSize: fs(12), color: colors.textSecondary, lineHeight: fs(17.5), marginTop: vs(4) }}>
                {isZh ? zhText(lunar.observationZh) : isEs ? lunar.observationEs : tx(language, lunar.observationEn)}
              </Text>
              <Text style={{ fontSize: fs(12), color: colors.text, fontWeight: '700', marginTop: vs(4), lineHeight: fs(17.5) }}>
                💡 {isZh ? zhText(lunar.guidanceZh) : isEs ? lunar.guidanceEs : tx(language, lunar.guidanceEn)}
              </Text>
            </Card>

            {/* 高阶心火肾水三步法 */}
            <Card style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {isHant
                  ? '☯️ 心火·腎水為藥：高階煉精化氣三步法'
                  : isZh
                  ? '☯️ 心火·肾水为药：高阶炼精化气三步法'
                  : isEs
                  ? '☯️ Alquimia Superior: Fuego Cardíaco y Agua Renal'
                  : tx(language, "☯️ High-Order Alchemy: Heart-Fire & Kidney-Water")}
              </Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                {isHant
                  ? '腎水濟心火 · 不強憋不硬忍，用「水火既濟」替代耗神'
                  : isZh
                  ? '肾水济心火 · 不强憋不硬忍，用「水火既济」替代耗神'
                  : isEs
                  ? 'Sin rigidez ni retenciones forzadas; armonía suave en 3 pasos'
                  : tx(language, "Anchor restless Heart-Fire with grounded Kidney stillness—zero force")}
              </Text>
              <View style={{ gap: vs(8) }}>
                {HEART_KIDNEY_ALCHEMY_STEPS.map((st) => (
                  <View
                    key={st.id}
                    style={{ backgroundColor: colors.backgroundSecondary, borderRadius: rs(12), padding: rs(11) }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: vs(4) }}>
                      <Text style={{ flex: 1, flexShrink: 1, fontSize: fs(13), fontWeight: '800', color: colors.text }}>
                        {st.icon} {isZh ? zhText(st.titleZh) : isEs ? st.titleEs : tx(language, st.titleEn)}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={isZh ? '📖 原文' : isEs ? '📖 Ver' : tx(language, "📖 Text")}
                        style={[styles.miniOutlineBtn, { flexShrink: 0, borderColor: colors.primary }]}
                        onPress={() => openBookAt(st.chapterId, isZh ? zhText(st.titleZh) : tx(language, st.titleEn))}
                      >
                        <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.primary }} numberOfLines={1}>
                          {isZh ? '📖 原文' : isEs ? '📖 Ver' : tx(language, "📖 Text")}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: fs(12), lineHeight: fs(17.5), color: colors.textSecondary }}>
                      {isZh ? zhText(st.summaryZh) : isEs ? st.summaryEs : tx(language, st.summaryEn)}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>

            {/* 参同契极简四诀 */}
            <Card style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: vs(8) }]}>
                {isHant ? '📜 《參同契》四訣總綱' : isZh ? '📜 《参同契》四诀总纲' : isEs ? '📜 Fundamentos del Cantongqi' : tx(language, "📜 Core Fire-Clock Principles")}
              </Text>
              <View style={{ gap: vs(8) }}>
                {CANTONGQI_CORE_PRINCIPLES.map((card) => (
                  <View key={card.id} style={{ backgroundColor: colors.backgroundSecondary, borderRadius: rs(12), padding: rs(11) }}>
                    <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.text, marginBottom: vs(3) }}>
                      {card.icon} {isZh ? zhText(card.titleZh) : isEs ? card.titleEs : tx(language, card.titleEn)}
                    </Text>
                    <Text style={{ fontSize: fs(12), lineHeight: fs(17.5), color: colors.textSecondary }}>
                      {isZh ? zhText(card.summaryZh) : isEs ? card.summaryEs : tx(language, card.summaryEn)}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>

            {/* 25 篇免费全本目录 */}
            <Card style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: vs(6) }]}>
                {isHant ? '📚 《周易參同契》25 篇全目錄（免費直達）' : isZh ? '📚 《周易参同契》25 篇全目录（免费直达）' : isEs ? '📚 Índice Completo (25 Pasajes)' : tx(language, "📚 Full 25-Chapter Index (Free)")}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: rs(6), marginBottom: vs(10) }}>
                {([
                  { id: 'all' as const, zh: '全部 (25)', zhHant: '全部 (25)', en: 'All (25)', es: 'Todo (25)' },
                  { id: 'upper' as const, zh: '上篇·易理', zhHant: '上篇·易理', en: 'Upper', es: 'Superior' },
                  { id: 'middle' as const, zh: '中篇·十二消息', zhHant: '中篇·十二消息', en: 'Middle', es: 'Medio' },
                  { id: 'lower' as const, zh: '下篇·水火鼎器', zhHant: '下篇·水火鼎器', en: 'Lower', es: 'Inferior' },
                ]).map((v) => {
                  const active = volumeFilter === v.id;
                  const volLabel = isHant ? v.zhHant : isZh ? v.zh : isEs ? v.es : tx(language, v.en);
                  return (
                    <TouchableOpacity
                      key={v.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={volLabel}
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setVolumeFilter(v.id);
                      }}
                    >
                      <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                        {volLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={{ gap: vs(6) }}>
                {filteredChapters.map((ch) => (
                  <TouchableOpacity
                    key={ch.id}
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? zhText(ch.titleZh) : isEs ? ch.titleEs : tx(language, ch.titleEn)}
                    style={[styles.chapterIndexRow, { backgroundColor: colors.backgroundSecondary }]}
                    onPress={() =>
                      openBookAt(ch.id, isZh ? zhText(ch.chapterLabelZh) : isEs ? ch.chapterLabelEs : tx(language, ch.chapterLabelEn))
                    }
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.primary }}>
                        {isZh ? zhText(ch.chapterLabelZh) : isEs ? ch.chapterLabelEs : tx(language, ch.chapterLabelEn)}
                      </Text>
                      <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.text }}>
                        {isZh ? zhText(ch.titleZh) : isEs ? ch.titleEs : tx(language, ch.titleEn)}
                      </Text>
                      <Text numberOfLines={1} style={{ fontSize: fs(11), color: colors.textSecondary, marginTop: vs(1) }}>
                        {isZh ? zhText(ch.originalZh) : ch.originalZh}
                      </Text>
                    </View>
                    <Text style={{ fontSize: fs(13), color: colors.primary, fontWeight: '800' }}>📖 ›</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>

            {/* 完整健康、修持与文化研读免责声明 */}
            <Card
              style={[
                styles.disclaimerCard,
                {
                  backgroundColor: isDarkMode ? '#3A1925' : '#FFF7F8',
                  borderColor: isDarkMode ? '#A84B63' : '#E59AA8',
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.disclaimerTitle, { color: isDarkMode ? '#FFD1DF' : '#8D243C' }]}>
                {isHant ? '🛡️ 重要健康、修持與免責聲明' : isZh ? '🛡️ 重要健康、修持与免责声明' : isEs ? '🛡️ Descargo de Responsabilidad' : tx(language, "🛡️ Health, Practice & Study Disclaimer")}
              </Text>
              <Text style={[styles.disclaimerBody, { color: isDarkMode ? '#F4C6D4' : colors.textSecondary }]}>
                {isZh
                  ? zhText(CANTONGQI_DISCLAIMER.fullZh)
                  : isEs
                  ? CANTONGQI_DISCLAIMER.fullEs
                  : tx(language, CANTONGQI_DISCLAIMER.fullEn)}
              </Text>
            </Card>
          </>
        )}
      </ScrollView>

      <CantongqiBookModal
        visible={bookVisible}
        onClose={handleCloseBookModal}
        initialChapterId={bookChapterId}
        highlightContextLabel={bookContextLabel}
        onStartSitForShichen={handleStartSitForShichen}
      />
    </>
  );
});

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
    fontSize: fs(10.5),
    fontWeight: '800',
    letterSpacing: 0.3,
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
    fontSize: fs(22),
    fontWeight: '800',
  },
  bookHeaderBtn: {
    flexShrink: 0,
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
    marginBottom: vs(10),
  },
  topDisclaimerText: {
    fontSize: fs(11.5),
    lineHeight: fs(16.5),
    color: '#8D243C',
    fontWeight: '600',
  },
  sectionTabBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: rs(13),
    padding: rs(4),
    gap: rs(4),
    marginBottom: vs(12),
  },
  sectionTabBtn: {
    flex: 1,
    borderRadius: rs(9),
    paddingVertical: vs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTabText: {
    fontSize: fs(12),
    fontWeight: '800',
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
    flexShrink: 0,
    borderRadius: rs(8),
    paddingHorizontal: rs(9),
    paddingVertical: vs(5),
  },
  hourNavBtnText: {
    fontSize: fs(11),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  nowPill: {
    flex: 1,
    minWidth: 0,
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
    fontVariant: ['tabular-nums'],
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
  paramGrid: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(10),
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
  outlineBox: {
    borderWidth: 1,
    borderRadius: rs(14),
    padding: rs(12),
    gap: vs(8),
    marginBottom: vs(10),
  },
  outlineHeading: {
    fontSize: fs(13.5),
    fontWeight: '800',
  },
  outlineField: {
    gap: vs(2),
  },
  outlineFieldTitle: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  outlineFieldText: {
    fontSize: fs(12),
    lineHeight: fs(17.5),
  },
  stepsContainer: {
    borderWidth: 1,
    borderRadius: rs(10),
    padding: rs(10),
    gap: vs(3),
  },
  stepLineText: {
    fontSize: fs(12),
    lineHeight: fs(17.5),
    fontWeight: '600',
  },
  tabooBox: {
    backgroundColor: '#FFF1F3',
    borderRadius: rs(9),
    padding: rs(8),
  },
  tabooText: {
    fontSize: fs(11.5),
    lineHeight: fs(16.5),
    color: '#9C254A',
    fontWeight: '700',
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
  filterPill: {
    borderWidth: 1,
    borderRadius: rs(999),
    paddingHorizontal: rs(11),
    paddingVertical: vs(5),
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
  scheduleCard: {
    borderRadius: rs(12),
    padding: rs(11),
  },
  expandedOutline: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: vs(8),
    paddingTop: vs(8),
    gap: vs(5),
  },
  miniActionBtn: {
    borderRadius: rs(8),
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
    alignItems: 'center',
    justifyContent: 'center',
  },
  nowTinyTag: {
    borderRadius: rs(5),
    paddingHorizontal: rs(5),
    paddingVertical: vs(1),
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
  chapterIndexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(11),
    padding: rs(10),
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
