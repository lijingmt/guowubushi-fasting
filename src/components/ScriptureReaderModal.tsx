import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  SCRIPTURE_ANNOTATED_TEXTS,
  parseAnnotatedSegments,
  stripRubyMarkers,
} from '../data/scriptureAnnotatedTexts';
import {
  estimateActiveParagraphIndex,
  estimateParagraphSeekRatio,
  loadVerseNotes,
  saveVerseNotes,
  toZhHantScriptureInsightText,
  toggleVerseBookmark,
  type ScriptureVerseNote,
} from '../utils/scriptureInsights';
import type { Language } from '../i18n/translations';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  getScriptureMeta,
  getScriptureShortLabel,
  type ScriptureTrackId,
  type ScriptureTradition,
} from '../utils/meditationScriptures';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { ZenIcon } from './ZenIcon';
import { tx, txf } from '../i18n/uiPhrasebook';

interface ScriptureReaderModalProps {
  visible: boolean;
  trackId: ScriptureTrackId;
  onClose: () => void;
  onSelectTrack?: (id: ScriptureTrackId) => void;
  liveProgressRatio?: number | null;
  isPlayingThisTrack?: boolean;
  onSeekParagraphRatio?: (ratio: number) => void;
  onOpenVerseSeal?: (trackId: ScriptureTrackId) => void;
  onOpenAudioGuide?: (trackId: ScriptureTrackId) => void;
  colors: Colors;
  language: Language;
}

const READER_TRACKS: readonly ScriptureTrackId[] = ALL_SCRIPTURE_TRACK_IDS;

export const ScriptureReaderModal: React.FC<ScriptureReaderModalProps> = React.memo(({
  visible,
  trackId,
  onClose,
  onSelectTrack,
  liveProgressRatio,
  isPlayingThisTrack,
  onSeekParagraphRatio,
  onOpenVerseSeal,
  onOpenAudioGuide,
  colors,
  language,
}) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const [showPinyin, setShowPinyin] = useState(true);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [traditionFilter, setTraditionFilter] = useState<'all' | ScriptureTradition>('all');
  const [readerTab, setReaderTab] = useState<'text' | 'notes'>('text');
  const [verseNotes, setVerseNotes] = useState<ScriptureVerseNote[]>([]);
  const bodyScrollRef = useRef<ScrollView | null>(null);
  const paraYMapRef = useRef<Record<number, number>>(Object.create(null));
  const lastAutoScrolledParaRef = useRef<number>(-1);
  const isMountedRef = useRef(true);

  const doc = Object.prototype.hasOwnProperty.call(SCRIPTURE_ANNOTATED_TEXTS, trackId)
    ? SCRIPTURE_ANNOTATED_TEXTS[trackId]
    : SCRIPTURE_ANNOTATED_TEXTS.amitabha_chant;
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhInsight = (s: string) => (isHant ? toZhHantScriptureInsightText(s) : s);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void loadVerseNotes()
      .then((notes) => {
        if (active && isMountedRef.current) {
          setVerseNotes(notes);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  useEffect(() => {
    paraYMapRef.current = Object.create(null);
    lastAutoScrolledParaRef.current = -1;
    if (visible) {
      bodyScrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [trackId, visible]);

  const safeParagraphs = Array.isArray(doc?.paragraphs) ? doc.paragraphs : [];

  const activeParagraphIdx = useMemo(() => {
    if (!isPlayingThisTrack || typeof liveProgressRatio !== 'number' || !Number.isFinite(liveProgressRatio)) {
      return -1;
    }
    return estimateActiveParagraphIndex(liveProgressRatio, safeParagraphs, trackId);
  }, [safeParagraphs, isPlayingThisTrack, liveProgressRatio]);

  useEffect(() => {
    if (
      visible &&
      readerTab === 'text' &&
      activeParagraphIdx >= 0 &&
      activeParagraphIdx !== lastAutoScrolledParaRef.current
    ) {
      lastAutoScrolledParaRef.current = activeParagraphIdx;
      const targetY = Object.prototype.hasOwnProperty.call(paraYMapRef.current, activeParagraphIdx)
        ? paraYMapRef.current[activeParagraphIdx]
        : undefined;
      if (typeof targetY === 'number' && Number.isFinite(targetY) && bodyScrollRef.current) {
        bodyScrollRef.current.scrollTo({ y: Math.max(0, targetY - 24), animated: true });
      }
    }
  }, [activeParagraphIdx, readerTab, visible]);

  const handleToggleNote = (pIdx: number, rawPara: string) => {
    Haptics.selectionAsync().catch(() => {});
    const clean = stripRubyMarkers(rawPara);
    setVerseNotes((prev) => {
      const next = toggleVerseBookmark(prev, trackId, pIdx, clean);
      void saveVerseNotes(next).catch(() => {});
      return next;
    });
  };
  const filteredReaderTracks = useMemo(
    () =>
      READER_TRACKS.filter((tid) => {
        if (traditionFilter === 'all') return true;
        return getScriptureMeta(tid).tradition === traditionFilter;
      }),
    [traditionFilter]
  );
  const buddhistCount = useMemo(
    () => READER_TRACKS.filter((tid) => getScriptureMeta(tid).tradition === 'buddhist').length,
    []
  );
  const daoistCount = useMemo(
    () => READER_TRACKS.filter((tid) => getScriptureMeta(tid).tradition === 'daoist').length,
    []
  );
  const bodySize = fontScale === 'lg' ? fs(19) : fontScale === 'sm' ? fs(14) : fs(16.5);
  const lineHeight = fontScale === 'lg' ? fs(34) : fontScale === 'sm' ? fs(25) : fs(30);

  const renderTraditionPills = () => (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6), marginBottom: rl.isDualColumn ? vs(4) : 0 }}>
      {([
        {
          id: 'all' as const,
          label: isHant
            ? `全部 (${READER_TRACKS.length})`
            : isZh
            ? `全部 (${READER_TRACKS.length})`
            : isEs
            ? `Todos (${READER_TRACKS.length})`
            : `${tx(language, "All")} (${READER_TRACKS.length})`,
        },
        {
          id: 'buddhist' as const,
          label: isHant
            ? `佛法 (${buddhistCount})`
            : isZh
            ? `佛法 (${buddhistCount})`
            : `${tx(language, "Buddhist")} (${buddhistCount})`,
        },
        {
          id: 'daoist' as const,
          label: isHant
            ? `道家 (${daoistCount})`
            : isZh
            ? `道家 (${daoistCount})`
            : `${tx(language, "Daoist")} (${daoistCount})`,
        },
      ]).map((tab) => {
        const active = traditionFilter === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setTraditionFilter(tab.id);
            }}
            style={{
              paddingHorizontal: rs(10),
              paddingVertical: vs(4),
              borderRadius: rs(999),
              borderWidth: 1,
              backgroundColor: active ? colors.primary : colors.card,
              borderColor: active ? colors.primary : colors.border,
            }}
          >
            <Text style={{ fontSize: fs(11), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderControlsBlock = () => (
    <View
      style={[
        styles.toolbar,
        { backgroundColor: colors.card, borderColor: colors.border },
        rl.isDualColumn && { marginHorizontal: 0, marginTop: 0, marginBottom: vs(10) },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, flexShrink: 1, minWidth: 0 }}>
        <ZenIcon name="subtitle" size={16} color={colors.primary} />
        <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.text, flexShrink: 1 }}>
          {isHant
            ? '多音字注音（如 給jǐ / 南ná無mó）'
            : isZh
            ? '多音字注音（如 给jǐ / 南ná无mó）'
            : tx(language, "Show Pinyin Polyphone Notes")}
        </Text>
      </View>
      <Switch
        accessibilityRole="switch"
        accessibilityLabel={
          isHant
            ? '多音字注音'
            : isZh
            ? '多音字注音'
            : tx(language, 'Show Pinyin Polyphone Notes')
        }
        value={showPinyin}
        onValueChange={(v) => {
          Haptics.selectionAsync().catch(() => {});
          setShowPinyin(v);
        }}
        trackColor={{ false: colors.divider, true: colors.primary }}
        ios_backgroundColor={colors.divider}
        thumbColor="#FFF"
      />
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(4), marginLeft: rs(6), flexShrink: 0 }}>
        {(['sm', 'md', 'lg'] as const).map((sz) => {
          const active = fontScale === sz;
          const sizeLabel = isZh
            ? (sz === 'sm' ? '小' : sz === 'md' ? '中' : '大')
            : (sz === 'sm' ? 'S' : sz === 'md' ? 'M' : 'L');
          return (
            <TouchableOpacity
              key={sz}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={sizeLabel}
              hitSlop={{ top: 9, bottom: 9, left: 4, right: 4 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setFontScale(sz);
              }}
              style={[
                styles.sizeBtn,
                {
                  backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                {sizeLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderScriptureBody = () => {
    if (readerTab === 'notes') {
      return (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.bodyContent,
            rl.isDualColumn && { paddingHorizontal: rs(12), paddingTop: vs(4) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {verseNotes.length === 0 ? (
            <View style={{ paddingVertical: vs(32), alignItems: 'center', gap: vs(8) }}>
              <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.textSecondary }}>
                {isHant ? '尚無經句朱批札記' : isZh ? '尚无经句朱批札记' : tx(language, "No saved verse notes yet")}
              </Text>
              <Text style={{ fontSize: fs(12), color: colors.textLight, textAlign: 'center' }}>
                {isHant
                  ? '閱讀時點擊任一段落右上角「朱批」即可私密珍藏在本機。'
                  : isZh
                  ? '阅读时点击任一段落右上角「朱批」即可私密珍藏在本机。'
                  : tx(language, "Tap Bookmark on any verse paragraph while reading to save it locally.")}
              </Text>
            </View>
          ) : (
            verseNotes.map((note) => {
              const noteDoc = Object.prototype.hasOwnProperty.call(SCRIPTURE_ANNOTATED_TEXTS, note.trackId)
                ? SCRIPTURE_ANNOTATED_TEXTS[note.trackId]
                : undefined;
              return (
                <View
                  key={note.id}
                  style={{
                    backgroundColor: colors.card,
                    borderColor: '#C4453644',
                    borderWidth: 1,
                    borderLeftWidth: 3,
                    borderLeftColor: '#A93226',
                    borderRadius: rs(12),
                    padding: rs(12),
                    marginBottom: vs(10),
                    gap: vs(6),
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: '#A93226' }}>
                      {isZh
                        ? (noteDoc?.titleZh ? zhInsight(noteDoc.titleZh) : note.trackId)
                        : noteDoc
                        ? tx(language, noteDoc.titleEn)
                        : note.trackId}
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isZh ? '移除' : tx(language, "Remove")}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setVerseNotes((prev) => {
                          const next = prev.filter((n) => n.id !== note.id);
                          void saveVerseNotes(next).catch(() => {});
                          return next;
                        });
                      }}
                    >
                      <Text style={{ fontSize: fs(11), color: colors.textSecondary, fontWeight: '700' }}>
                        {isZh ? '移除' : tx(language, "Remove")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={{ fontSize: fs(14), lineHeight: fs(22), color: colors.text }}>
                    {note.excerpt}
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>
      );
    }

    return (
      <ScrollView
        ref={bodyScrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.bodyContent,
          rl.isDualColumn && { paddingHorizontal: rs(12), paddingTop: vs(4) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {safeParagraphs.map((para, pIdx) => {
          const isCurrent = pIdx === activeParagraphIdx;
          const isBookmarked = verseNotes.some(
            (n) => n.trackId === trackId && n.paragraphIndex === pIdx
          );
          const clean = stripRubyMarkers(para);
          const segs = showPinyin ? parseAnnotatedSegments(para) : null;
          const seekLabel = isCurrent
            ? isHant
              ? '▶ 正在誦讀'
              : isZh
              ? '▶ 正在诵读'
              : tx(language, "▶ Now Chanting")
            : isPlayingThisTrack && onSeekParagraphRatio
            ? isHant
              ? `第 ${pIdx + 1} 段 · 點此隨音跳讀`
              : isZh
              ? `第 ${pIdx + 1} 段 · 点此随音跳读`
              : txf(language, "Para {0} · Tap to seek", pIdx + 1)
            : `· ${pIdx + 1} ·`;

          return (
            <View
              key={pIdx}
              onLayout={(e) => {
                paraYMapRef.current[pIdx] = e.nativeEvent.layout.y;
              }}
              style={[
                {
                  borderRadius: rs(10),
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(6),
                  marginBottom: vs(8),
                  borderLeftWidth: isCurrent ? 3 : 0,
                  borderLeftColor: isCurrent ? colors.primary : 'transparent',
                  backgroundColor: isCurrent ? safeHexAlpha(colors.primary, '14') : 'transparent',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: vs(2) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={seekLabel}
                  accessibilityState={{ disabled: !onSeekParagraphRatio || !isPlayingThisTrack }}
                  disabled={!onSeekParagraphRatio || !isPlayingThisTrack}
                  onPress={() => {
                    if (!onSeekParagraphRatio || !isPlayingThisTrack) return;
                    Haptics.selectionAsync().catch(() => {});
                    onSeekParagraphRatio(estimateParagraphSeekRatio(pIdx, safeParagraphs, trackId));
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: isCurrent ? colors.primary : colors.textLight }}>
                    {seekLabel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ selected: isBookmarked }}
                  accessibilityLabel={isBookmarked ? (isZh ? '已朱批' : tx(language, "Saved")) : isZh ? '朱批' : tx(language, "Pin")}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  onPress={() => handleToggleNote(pIdx, para)}
                  style={{
                    paddingHorizontal: rs(7),
                    paddingVertical: vs(2),
                    borderRadius: rs(6),
                    backgroundColor: isBookmarked ? '#A93226' : colors.backgroundSecondary,
                    borderWidth: 1,
                    borderColor: isBookmarked ? '#A93226' : colors.border,
                  }}
                >
                  <Text style={{ fontSize: fs(10), fontWeight: '700', color: isBookmarked ? '#FFF' : colors.textSecondary }}>
                    {isBookmarked ? (isZh ? '已朱批' : tx(language, "Saved")) : isZh ? '朱批' : tx(language, "Pin")}
                  </Text>
                </TouchableOpacity>
              </View>

              {!segs ? (
                <Text
                  style={[
                    styles.paragraph,
                    { color: colors.text, fontSize: bodySize, lineHeight, marginBottom: 0 },
                  ]}
                >
                  {clean}
                </Text>
              ) : (
                <Text
                  style={[
                    styles.paragraph,
                    { color: colors.text, fontSize: bodySize, lineHeight, marginBottom: 0 },
                  ]}
                >
                  {segs.map((seg, sIdx) =>
                    seg.pinyin ? (
                      <Text
                        key={sIdx}
                        style={{
                          color: colors.primary,
                          fontWeight: '800',
                          backgroundColor: safeHexAlpha(colors.primary, '14'),
                        }}
                      >
                        {`${seg.text}(${seg.pinyin})`}
                      </Text>
                    ) : (
                      <Text key={sIdx}>{seg.text}</Text>
                    )
                  )}
                </Text>
              )}
            </View>
          );
        })}
      </ScrollView>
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
            paddingTop: Math.max(insets.top, rl.isCompactHeight ? vs(8) : vs(14)),
            paddingBottom: Math.max(insets.bottom, rl.isCompactHeight ? vs(8) : vs(14)),
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
      >
        <View
          style={[
            styles.header,
            {
              borderBottomColor: colors.divider,
              paddingHorizontal: rl.horizontalPadding,
              paddingBottom: rl.isCompactHeight ? vs(6) : vs(10),
            },
            rl.isNarrowCover && { flexWrap: 'wrap', rowGap: vs(6) },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, flexShrink: 1, minWidth: rl.isNarrowCover ? '100%' : 0 }}>
            <ZenIcon name="scroll" size={20} color={colors.primary} />
            <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
              <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                {isZh ? zhInsight(doc.titleZh) : `${doc.titleZh} · ${tx(language, doc.titleEn)}`}
              </Text>
              <Text numberOfLines={1} style={[styles.subtitle, { color: colors.textSecondary }]}>
                {zhInsight(doc.subtitleZh)}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', flexShrink: 0, gap: rs(6) }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ selected: readerTab === 'notes' }}
              accessibilityLabel={isHant ? `朱批(${verseNotes.length})` : isZh ? `朱批(${verseNotes.length})` : txf(language, "Notes({0})", verseNotes.length)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setReaderTab((prev) => (prev === 'text' ? 'notes' : 'text'));
              }}
              style={[
                styles.closeBtn,
                rl.isNarrowCover && { paddingHorizontal: rs(9) },
                {
                  backgroundColor: readerTab === 'notes' ? '#A93226' : colors.backgroundSecondary,
                  borderColor: readerTab === 'notes' ? '#A93226' : colors.border,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{ fontSize: fs(11.5), fontWeight: '700', color: readerTab === 'notes' ? '#FFF' : colors.text }}
              >
                {isZh ? `朱批(${verseNotes.length})` : txf(language, "Notes({0})", verseNotes.length)}
              </Text>
            </TouchableOpacity>
            {onOpenAudioGuide && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '🎧 導讀' : isZh ? '🎧 导读' : tx(language, "🎧 Guide")}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onOpenAudioGuide(trackId);
                }}
                style={[styles.closeBtn, rl.isNarrowCover && { paddingHorizontal: rs(9) }, { backgroundColor: safeHexAlpha(colors.primary, '14'), borderColor: colors.primary }]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}
                >
                  {isHant ? '🎧 導讀' : isZh ? '🎧 导读' : tx(language, "🎧 Guide")}
                </Text>
              </TouchableOpacity>
            )}
            {onOpenVerseSeal && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '一偈' : tx(language, "Insight")}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onOpenVerseSeal(trackId);
                }}
                style={[styles.closeBtn, rl.isNarrowCover && { paddingHorizontal: rs(9) }, { backgroundColor: safeHexAlpha(colors.primary, '16'), borderColor: colors.primary }]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}
                >
                  {isZh ? '一偈' : tx(language, "Insight")}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={[styles.closeBtn, rl.isNarrowCover && { paddingHorizontal: rs(9) }, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{ fontSize: fs(13), fontWeight: '700', color: colors.text }}
              >
                {isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {rl.isDualColumn ? (
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              gap: rl.hingeGutter,
              paddingHorizontal: rl.horizontalPadding,
              paddingTop: vs(10),
              maxWidth: rl.contentMaxWidth,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            <ScrollView
              style={{ width: Math.min(rl.columnWidth, 340), flexGrow: 0, flexShrink: 0 }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: vs(24), gap: vs(8) }}
            >
              {renderControlsBlock()}
              {onSelectTrack && renderTraditionPills()}
              {onSelectTrack && (
                <View accessibilityRole="tablist" style={{ gap: vs(8) }}>
                  {filteredReaderTracks.map((tid) => {
                    const item = SCRIPTURE_ANNOTATED_TEXTS[tid];
                    const active = tid === trackId;
                    const displayTitle = isZh
                      ? zhInsight(item.titleZh)
                      : getScriptureShortLabel(getScriptureMeta(tid), language);
                    const displaySub = isZh ? zhInsight(item.subtitleZh) : tx(language, item.titleEn);
                    return (
                      <TouchableOpacity
                        key={tid}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={displayTitle}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          onSelectTrack(tid);
                        }}
                        style={{
                          paddingHorizontal: rs(12),
                          paddingVertical: vs(10),
                          borderRadius: rs(12),
                          borderWidth: 1,
                          backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.card,
                          borderColor: active ? colors.primary : colors.border,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: fs(13),
                            fontWeight: active ? '800' : '600',
                            color: active ? colors.primary : colors.text,
                          }}
                        >
                          {displayTitle}
                        </Text>
                        <Text numberOfLines={1} style={{ fontSize: fs(10.5), color: colors.textSecondary, marginTop: vs(2) }}>
                          {displaySub}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>
            <View style={{ flex: 1 }}>{renderScriptureBody()}</View>
          </View>
        ) : (
          <>
            {onSelectTrack && (
              <View style={{ paddingHorizontal: rs(16), paddingTop: vs(8) }}>
                {renderTraditionPills()}
              </View>
            )}
            {onSelectTrack && (
              <ScrollView
                horizontal
                accessibilityRole="tablist"
                showsHorizontalScrollIndicator={false}
                style={styles.trackStrip}
                contentContainerStyle={{ gap: rs(6), paddingHorizontal: rs(16) }}
              >
                {filteredReaderTracks.map((tid) => {
                  const item = SCRIPTURE_ANNOTATED_TEXTS[tid];
                  const active = tid === trackId;
                  const chipLabel = isZh
                    ? zhInsight(item.titleZh).replace(/[《》]/g, '').replace('六字洪名', '')
                    : getScriptureShortLabel(getScriptureMeta(tid), language);
                  return (
                    <TouchableOpacity
                      key={tid}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={chipLabel}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onSelectTrack(tid);
                      }}
                      style={[
                        styles.trackChip,
                        {
                          backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.card,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: fs(11.5),
                          fontWeight: active ? '800' : '600',
                          color: active ? colors.primary : colors.textSecondary,
                        }}
                      >
                        {chipLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
            {renderControlsBlock()}
            {renderScriptureBody()}
          </>
        )}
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
    borderBottomWidth: 1,
    gap: rs(10),
  },
  title: {
    fontSize: fs(16),
    fontWeight: '800',
  },
  subtitle: {
    fontSize: fs(11.5),
    marginTop: vs(2),
  },
  closeBtn: {
    paddingHorizontal: rs(12),
    paddingVertical: vs(6),
    borderRadius: rs(999),
    borderWidth: 1,
    flexShrink: 0,
  },
  trackStrip: {
    maxHeight: vs(42),
    marginTop: vs(8),
  },
  trackChip: {
    paddingHorizontal: rs(11),
    paddingVertical: vs(6),
    borderRadius: rs(999),
    borderWidth: 1,
    alignSelf: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: rs(6),
    marginHorizontal: rs(16),
    marginTop: vs(8),
    marginBottom: vs(6),
    paddingHorizontal: rs(12),
    paddingVertical: vs(8),
    borderRadius: rs(12),
    borderWidth: 1,
  },
  sizeBtn: {
    width: rs(26),
    height: rs(26),
    borderRadius: rs(6),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyContent: {
    paddingHorizontal: rs(20),
    paddingVertical: vs(12),
    paddingBottom: vs(32),
  },
  paragraph: {
    marginBottom: vs(14),
    letterSpacing: 0.4,
  },
});
