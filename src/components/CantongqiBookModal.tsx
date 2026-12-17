import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { isChineseLanguage } from '../utils/date';
import {
  CANTONGQI_BOOK_CHAPTERS,
  type CantongqiChapter,
  type CantongqiVolume,
} from '../data/cantongqiBook';
import { CANTONGQI_DISCLAIMER, toZhHantCantongqiText } from '../utils/cantongqi';
import { tx } from '../i18n/uiPhrasebook';

type ReaderMode = 'zh' | 'zh_en' | 'en' | 'es';
type VolumeFilter = 'all' | CantongqiVolume;

interface CantongqiBookModalProps {
  visible: boolean;
  onClose: () => void;
  initialChapterId?: string;
  highlightContextLabel?: string;
  onStartSitForShichen?: (shichenIndex: number) => void;
}

export const CantongqiBookModal: React.FC<CantongqiBookModalProps> = React.memo(({
  visible,
  onClose,
  initialChapterId,
  highlightContextLabel,
  onStartSitForShichen,
}) => {
  const { colors, isDarkMode, language } = useApp();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantCantongqiText(s) : s);

  const [volumeFilter, setVolumeFilter] = useState<VolumeFilter>('all');
  const [readerMode, setReaderMode] = useState<ReaderMode>(() =>
    isZh ? 'zh_en' : isEs ? 'es' : 'en'
  );
  const [highlightedId, setHighlightedId] = useState<string | undefined>(initialChapterId);

  const scrollRef = useRef<ScrollView>(null);
  const chapterYMapRef = useRef<Record<string, number>>({});
  const hasAutoScrolledRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const tryScrollToInitialChapter = () => {
    if (!isMountedRef.current || !visible || !initialChapterId || hasAutoScrolledRef.current) return;
    const y = Object.prototype.hasOwnProperty.call(chapterYMapRef.current, initialChapterId)
      ? chapterYMapRef.current[initialChapterId]
      : undefined;
    if (typeof y === 'number' && Number.isFinite(y)) {
      hasAutoScrolledRef.current = true;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 10), animated: true });
    }
  };

  useEffect(() => {
    if (visible) {
      chapterYMapRef.current = {};
      hasAutoScrolledRef.current = false;
      setVolumeFilter('all');
      setHighlightedId(initialChapterId);
      setReaderMode(isZh ? 'zh_en' : isEs ? 'es' : 'en');
    }
  }, [visible, initialChapterId, isZh, isEs]);

  const filteredChapters = useMemo(() => {
    if (volumeFilter === 'all') return CANTONGQI_BOOK_CHAPTERS;
    return CANTONGQI_BOOK_CHAPTERS.filter((c) => c.volume === volumeFilter);
  }, [volumeFilter]);

  useEffect(() => {
    chapterYMapRef.current = {};
    if (visible && !initialChapterId) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [visible, volumeFilter, initialChapterId]);

  useEffect(() => {
    if (!visible || !initialChapterId || hasAutoScrolledRef.current) return;
    if (!filteredChapters.some((c) => c.id === initialChapterId)) return;
    const timer = setTimeout(() => {
      tryScrollToInitialChapter();
    }, 220);
    return () => clearTimeout(timer);
  }, [visible, initialChapterId, filteredChapters]);

  const renderChapterBody = (ch: CantongqiChapter) => {
    if (readerMode === 'en') {
      return (
        <>
          <Text style={[styles.classicalText, { color: colors.textSecondary, fontSize: fs(12.5) }]}>
            {ch.originalZh}
          </Text>
          <Text style={[styles.bodyText, { color: colors.text }]}>{ch.translationEn}</Text>
          <View style={[styles.keyTipBox, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.keyTipText, { color: colors.primary }]}>
              ☯️ {tx(language, 'Practice Key')}: {ch.practiceKeyEn}
            </Text>
          </View>
        </>
      );
    }

    if (readerMode === 'es') {
      return (
        <>
          <Text style={[styles.classicalText, { color: colors.textSecondary, fontSize: fs(12.5) }]}>
            {ch.originalZh}
          </Text>
          <Text style={[styles.bodyText, { color: colors.text }]}>{ch.translationEs}</Text>
          <View style={[styles.keyTipBox, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.keyTipText, { color: colors.primary }]}>
              ☯️ Clave Práctica: {ch.practiceKeyEs}
            </Text>
          </View>
        </>
      );
    }

    if (readerMode === 'zh_en') {
      return (
        <>
          <View style={[styles.originalBox, { backgroundColor: colors.backgroundSecondary, borderLeftColor: colors.primary }]}>
            <Text style={[styles.originalLabel, { color: colors.primary }]}>【原文】</Text>
            <Text style={[styles.classicalText, { color: colors.text }]}>{zhText(ch.originalZh)}</Text>
          </View>
          <Text style={[styles.bodyText, { color: colors.text }]}>
            <Text style={{ fontWeight: '800' }}>{isHant ? '【白話精解】' : '【白话精解】'}</Text>
            {zhText(ch.modernZh)}
          </Text>
          <Text style={[styles.enSubText, { color: colors.textSecondary }]}>
            EN: {ch.translationEn}
          </Text>
          <View style={[styles.keyTipBox, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.keyTipText, { color: colors.primary }]}>
              {isHant ? `☯️ 修煉要訣：${zhText(ch.practiceKeyZh)}` : `☯️ 修炼要诀：${ch.practiceKeyZh}`}
            </Text>
          </View>
        </>
      );
    }

    return (
      <>
        <View style={[styles.originalBox, { backgroundColor: colors.backgroundSecondary, borderLeftColor: colors.primary }]}>
          <Text style={[styles.originalLabel, { color: colors.primary }]}>【原文】</Text>
          <Text style={[styles.classicalText, { color: colors.text }]}>{zhText(ch.originalZh)}</Text>
        </View>
        <Text style={[styles.bodyText, { color: colors.text }]}>
          <Text style={{ fontWeight: '800' }}>{isHant ? '【白話精解】' : '【白话精解】'}</Text>
          {zhText(ch.modernZh)}
        </Text>
        <View style={[styles.keyTipBox, { backgroundColor: colors.backgroundSecondary }]}>
          <Text style={[styles.keyTipText, { color: colors.primary }]}>
            {isHant ? `☯️ 修煉要訣：${zhText(ch.practiceKeyZh)}` : `☯️ 修炼要诀：${ch.practiceKeyZh}`}
          </Text>
        </View>
      </>
    );
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View
        accessibilityViewIsModal
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: Math.max(insets.top, vs(12)),
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
      >
        {/* 顶部栏 */}
        <View
          style={[
            styles.header,
            {
              borderBottomColor: colors.border,
              maxWidth: rl.singleColumnMaxWidth,
              width: '100%',
              alignSelf: 'center',
              paddingHorizontal: rl.horizontalPadding,
            },
          ]}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(6), marginBottom: vs(2) }}>
              <Text style={[styles.headerEyebrow, { color: colors.primary }]}>
                {isHant
                  ? '東漢 · 魏伯陽原著'
                  : isZh
                  ? '东汉 · 魏伯阳原著'
                  : isEs
                  ? 'Wei Boyang · Dinastía Han'
                  : tx(language, "Wei Boyang · Eastern Han")}
              </Text>
              <View style={[styles.freePill, { backgroundColor: isDarkMode ? '#183726' : '#E7F6EC' }]}>
                <Text style={[styles.freePillText, { color: isDarkMode ? '#7EE2A8' : '#1E7E46' }]}>
                  {isHant ? '🆓 100% 永久免費' : isZh ? '🆓 100% 永久免费' : isEs ? '🆓 100% GRATIS' : tx(language, "🆓 100% FREE")}
                </Text>
              </View>
            </View>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
              style={[styles.headerTitle, { color: colors.text }]}
            >
              {isHant
                ? '《周易參同契》原典譯注'
                : isZh
                ? '《周易参同契》原典译注'
                : isEs
                ? 'Zhouyi Cantongqi Bilingüe'
                : tx(language, "Cantongqi · Classical Text")}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={[styles.closeBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onClose();
            }}
          >
            <Text style={[styles.closeText, { color: colors.text }]}>
              {isHant ? '關閉 ✕' : isZh ? '关闭 ✕' : '✕'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 多语言阅读模式切换 */}
        <View
          style={[
            styles.controlsBar,
            {
              maxWidth: rl.singleColumnMaxWidth,
              width: '100%',
              alignSelf: 'center',
              paddingHorizontal: rl.horizontalPadding,
            },
          ]}
        >
          <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rs(6) }}>
            {([
              { id: 'zh' as const, label: isHant ? '中文精註' : '中文精注' },
              { id: 'zh_en' as const, label: isHant ? '中英對照' : '中英对照' },
              { id: 'en' as const, label: 'English' },
              { id: 'es' as const, label: 'Español' },
            ]).map((m) => {
              const active = readerMode === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={m.label}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setReaderMode(m.id);
                  }}
                >
                  <Text style={[styles.filterText, { color: active ? '#FFF' : colors.textSecondary }]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rs(6), marginTop: vs(6) }}>
            {([
              { id: 'all' as const, zh: `全本 (${CANTONGQI_BOOK_CHAPTERS.length})`, zhHant: `全本 (${CANTONGQI_BOOK_CHAPTERS.length})`, en: 'All', es: `Todo (${CANTONGQI_BOOK_CHAPTERS.length})` },
              { id: 'upper' as const, zh: '上篇·易理纳甲', zhHant: '上篇·易理納甲', en: 'Upper·Yijing', es: 'Vol. Superior' },
              { id: 'middle' as const, zh: '中篇·十二消息', zhHant: '中篇·十二消息', en: 'Middle·12 Hours', es: 'Vol. Medio' },
              { id: 'lower' as const, zh: '下篇·水火鼎器', zhHant: '下篇·水火鼎器', en: 'Lower·Alchemy', es: 'Vol. Inferior' },
            ]).map((v) => {
              const active = volumeFilter === v.id;
              const volLabel = isHant
                ? v.zhHant
                : isZh
                ? v.zh
                : isEs
                ? v.es
                : v.id === 'all'
                ? `${tx(language, v.en)} (${CANTONGQI_BOOK_CHAPTERS.length})`
                : tx(language, v.en);
              return (
                <TouchableOpacity
                  key={v.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={volLabel}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
                      borderColor: active ? colors.primary : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setVolumeFilter(v.id);
                  }}
                >
                  <Text style={[styles.filterText, { color: active ? colors.primary : colors.textSecondary }]}>
                    {volLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: rl.horizontalPadding,
              paddingBottom: Math.max(insets.bottom, vs(24)) + vs(16),
              maxWidth: rl.singleColumnMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
        >
          {/* 顶部免责与免费提示 */}
          <View
            style={[
              styles.topSafetyBanner,
              {
                backgroundColor: isDarkMode ? '#3A1925' : '#FFF5F6',
                borderColor: isDarkMode ? '#9E3F58' : '#E59AA8',
              },
            ]}
          >
            <Text style={[styles.topSafetyText, { color: isDarkMode ? '#FFC2D1' : '#8D243C' }]}>
              {isZh
                ? zhText(CANTONGQI_DISCLAIMER.shortZh)
                : isEs
                ? CANTONGQI_DISCLAIMER.shortEs
                : tx(language, CANTONGQI_DISCLAIMER.shortEn)}
            </Text>
          </View>

          {filteredChapters.map((ch) => {
            const isHighlighted = highlightedId === ch.id;
            return (
              <View
                key={ch.id}
                onLayout={(e) => {
                  chapterYMapRef.current[ch.id] = e.nativeEvent.layout.y;
                  if (ch.id === initialChapterId) {
                    tryScrollToInitialChapter();
                  }
                }}
                style={[
                  styles.chapterCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: isHighlighted ? colors.primary : colors.border,
                    borderWidth: isHighlighted ? 2 : 1,
                  },
                ]}
              >
                <View style={styles.chapterMetaRow}>
                  <Text style={[styles.chapterTag, { color: colors.primary }]}>
                    {isZh ? zhText(ch.chapterLabelZh) : isEs ? ch.chapterLabelEs : tx(language, ch.chapterLabelEn)}
                  </Text>
                  {isHighlighted && (
                    <View style={[styles.jumpBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.jumpBadgeText}>
                        📍{' '}
                        {highlightContextLabel ||
                          (isHant ? '當前直達段落' : isZh ? '当前直达段落' : isEs ? 'Pasaje Seleccionado' : tx(language, "Linked Passage"))}
                      </Text>
                    </View>
                  )}
                </View>

                <Text accessibilityRole="header" style={[styles.chapterTitle, { color: colors.text }]}>
                  {isZh ? zhText(ch.titleZh) : isEs ? ch.titleEs : tx(language, ch.titleEn)}
                </Text>

                {renderChapterBody(ch)}

                {ch.linkedShichenIndices && ch.linkedShichenIndices.length > 0 && onStartSitForShichen && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={
                      isHant
                        ? '🧘 依本卦當下直入打坐 →'
                        : isZh
                        ? '🧘 依本卦当下直入打坐 →'
                        : isEs
                        ? '🧘 Meditar con este pasaje →'
                        : tx(language, '🧘 Meditate with This Passage →')
                    }
                    style={[styles.sitNowBtn, { borderColor: colors.primary, backgroundColor: safeHexAlpha(colors.primary, '12') }]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      onClose();
                      const firstShichen = ch.linkedShichenIndices?.[0];
                      if (typeof firstShichen === 'number') {
                        onStartSitForShichen(firstShichen);
                      }
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.82}
                      style={[styles.sitNowText, { color: colors.primary }]}
                    >
                      {isHant
                        ? '🧘 依本卦當下直入打坐 →'
                        : isZh
                        ? '🧘 依本卦当下直入打坐 →'
                        : isEs
                        ? '🧘 Meditar con este pasaje →'
                        : tx(language, "🧘 Meditate with This Passage →")}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rs(16),
    paddingBottom: vs(10),
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: rs(10),
  },
  headerEyebrow: {
    fontSize: fs(11),
    fontWeight: '700',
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
  headerTitle: {
    fontSize: fs(18),
    fontWeight: '800',
  },
  closeBtn: {
    flexShrink: 0,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(11),
    paddingVertical: vs(7),
  },
  closeText: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
  controlsBar: {
    paddingHorizontal: rs(16),
    paddingVertical: vs(9),
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: rs(999),
    paddingHorizontal: rs(12),
    paddingVertical: vs(5),
  },
  filterText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: rs(16),
    gap: vs(12),
  },
  topSafetyBanner: {
    backgroundColor: '#FFF5F6',
    borderColor: '#E59AA8',
    borderWidth: 1,
    borderRadius: rs(12),
    padding: rs(10),
  },
  topSafetyText: {
    fontSize: fs(11.5),
    lineHeight: fs(17),
    color: '#8D243C',
    fontWeight: '600',
  },
  chapterCard: {
    borderRadius: rs(16),
    padding: rs(14),
    gap: vs(8),
  },
  chapterMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  chapterTag: {
    fontSize: fs(11),
    fontWeight: '800',
  },
  jumpBadge: {
    borderRadius: rs(6),
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
  },
  jumpBadgeText: {
    color: '#FFFFFF',
    fontSize: fs(10),
    fontWeight: '800',
  },
  chapterTitle: {
    fontSize: fs(16),
    fontWeight: '800',
  },
  originalBox: {
    borderLeftWidth: 3,
    borderRadius: rs(8),
    padding: rs(10),
  },
  originalLabel: {
    fontSize: fs(11),
    fontWeight: '800',
    marginBottom: vs(3),
  },
  classicalText: {
    fontSize: fs(14),
    lineHeight: fs(22),
    fontWeight: '600',
  },
  bodyText: {
    fontSize: fs(13),
    lineHeight: fs(20),
  },
  enSubText: {
    fontSize: fs(12),
    lineHeight: fs(18),
    fontStyle: 'italic',
  },
  keyTipBox: {
    borderRadius: rs(10),
    padding: rs(9),
  },
  keyTipText: {
    fontSize: fs(12),
    lineHeight: fs(17.5),
    fontWeight: '700',
  },
  sitNowBtn: {
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: vs(9),
    alignItems: 'center',
    marginTop: vs(2),
  },
  sitNowText: {
    fontSize: fs(12.5),
    fontWeight: '800',
  },
});
