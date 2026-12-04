import React, { useState } from 'react';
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
import type { Language } from '../i18n/translations';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  getScriptureMeta,
  type ScriptureTrackId,
  type ScriptureTradition,
} from '../utils/meditationScriptures';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { ZenIcon } from './ZenIcon';

interface ScriptureReaderModalProps {
  visible: boolean;
  trackId: ScriptureTrackId;
  onClose: () => void;
  onSelectTrack?: (id: ScriptureTrackId) => void;
  colors: any;
  language: Language;
}

const READER_TRACKS: readonly ScriptureTrackId[] = ALL_SCRIPTURE_TRACK_IDS;

export const ScriptureReaderModal: React.FC<ScriptureReaderModalProps> = ({
  visible,
  trackId,
  onClose,
  onSelectTrack,
  colors,
  language,
}) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const [showPinyin, setShowPinyin] = useState(true);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [traditionFilter, setTraditionFilter] = useState<'all' | ScriptureTradition>('all');

  const doc = SCRIPTURE_ANNOTATED_TEXTS[trackId] || SCRIPTURE_ANNOTATED_TEXTS.amitabha_chant;
  const isZh = language === 'zh' || language === 'zh-Hant';
  const isEs = language === 'es';
  const filteredReaderTracks = READER_TRACKS.filter((tid) => {
    if (traditionFilter === 'all') return true;
    return getScriptureMeta(tid).tradition === traditionFilter;
  });
  const bodySize = fontScale === 'lg' ? fs(19) : fontScale === 'sm' ? fs(14) : fs(16.5);
  const lineHeight = fontScale === 'lg' ? fs(34) : fontScale === 'sm' ? fs(25) : fs(30);

  const renderTraditionPills = () => (
    <View style={{ flexDirection: 'row', gap: rs(6), marginBottom: rl.isDualColumn ? vs(4) : 0 }}>
      {([
        { id: 'all' as const, zh: `全部 (${READER_TRACKS.length})`, en: `All (${READER_TRACKS.length})`, es: `Todos (${READER_TRACKS.length})` },
        { id: 'buddhist' as const, zh: '佛法 (11)', en: 'Buddhist (11)', es: 'Budismo (11)' },
        { id: 'daoist' as const, zh: '道家 (7)', en: 'Daoist (7)', es: 'Taoísmo (7)' },
      ]).map((tab) => {
        const active = traditionFilter === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            onPress={() => {
              Haptics.selectionAsync();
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
              {isZh ? tab.zh : isEs ? tab.es : tab.en}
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, flexShrink: 1 }}>
        <ZenIcon name="subtitle" size={16} color={colors.primary} />
        <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.text, flexShrink: 1 }}>
          {isZh ? '多音字注音（如 给jǐ / 南ná无mó）' : 'Show Pinyin Polyphone Notes'}
        </Text>
      </View>
      <Switch
        value={showPinyin}
        onValueChange={(v) => {
          Haptics.selectionAsync();
          setShowPinyin(v);
        }}
        trackColor={{ false: colors.divider, true: colors.primary }}
        thumbColor="#FFF"
      />
      <View style={{ flexDirection: 'row', gap: rs(4), marginLeft: rs(6), flexShrink: 0 }}>
        {(['sm', 'md', 'lg'] as const).map((sz) => {
          const active = fontScale === sz;
          return (
            <TouchableOpacity
              key={sz}
              onPress={() => setFontScale(sz)}
              style={[
                styles.sizeBtn,
                {
                  backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                {sz === 'sm' ? '小' : sz === 'md' ? '中' : '大'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderScriptureBody = () => (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[
        styles.bodyContent,
        rl.isDualColumn && { paddingHorizontal: rs(12), paddingTop: vs(4) },
      ]}
      showsVerticalScrollIndicator={true}
    >
      {doc.paragraphs.map((para, pIdx) => {
        if (!showPinyin) {
          return (
            <Text
              key={pIdx}
              style={[
                styles.paragraph,
                { color: colors.text, fontSize: bodySize, lineHeight },
              ]}
            >
              {stripRubyMarkers(para)}
            </Text>
          );
        }
        const segs = parseAnnotatedSegments(para);
        return (
          <Text
            key={pIdx}
            style={[
              styles.paragraph,
              { color: colors.text, fontSize: bodySize, lineHeight },
            ]}
          >
            {segs.map((seg, sIdx) =>
              seg.pinyin ? (
                <Text
                  key={sIdx}
                  style={{
                    color: colors.primary,
                    fontWeight: '800',
                    backgroundColor: colors.primary + '14',
                  }}
                >
                  {`${seg.text}(${seg.pinyin})`}
                </Text>
              ) : (
                <Text key={sIdx}>{seg.text}</Text>
              )
            )}
          </Text>
        );
      })}
    </ScrollView>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: Math.max(insets.top, rl.isCompactHeight ? vs(8) : vs(14)),
            paddingBottom: Math.max(insets.bottom, rl.isCompactHeight ? vs(8) : vs(14)),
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
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, flexShrink: 1 }}>
            <ZenIcon name="scroll" size={20} color={colors.primary} />
            <View style={{ flex: 1, flexShrink: 1 }}>
              <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                {isZh ? doc.titleZh : `${doc.titleZh} · ${doc.titleEn}`}
              </Text>
              <Text numberOfLines={1} style={[styles.subtitle, { color: colors.textSecondary }]}>
                {doc.subtitleZh}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.text }}>
              {isZh ? '关闭' : 'Close'}
            </Text>
          </TouchableOpacity>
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
              {onSelectTrack &&
                filteredReaderTracks.map((tid) => {
                  const item = SCRIPTURE_ANNOTATED_TEXTS[tid];
                  const active = tid === trackId;
                  return (
                    <TouchableOpacity
                      key={tid}
                      onPress={() => {
                        Haptics.selectionAsync();
                        onSelectTrack(tid);
                      }}
                      style={{
                        paddingHorizontal: rs(12),
                        paddingVertical: vs(10),
                        borderRadius: rs(12),
                        borderWidth: 1,
                        backgroundColor: active ? colors.primary + '1C' : colors.card,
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
                        {item.titleZh}
                      </Text>
                      <Text numberOfLines={1} style={{ fontSize: fs(10.5), color: colors.textSecondary, marginTop: vs(2) }}>
                        {item.subtitleZh}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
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
                showsHorizontalScrollIndicator={false}
                style={styles.trackStrip}
                contentContainerStyle={{ gap: rs(6), paddingHorizontal: rs(16) }}
              >
                {filteredReaderTracks.map((tid) => {
                  const item = SCRIPTURE_ANNOTATED_TEXTS[tid];
                  const active = tid === trackId;
                  return (
                    <TouchableOpacity
                      key={tid}
                      onPress={() => {
                        Haptics.selectionAsync();
                        onSelectTrack(tid);
                      }}
                      style={[
                        styles.trackChip,
                        {
                          backgroundColor: active ? colors.primary + '1C' : colors.card,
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
                        {item.titleZh.replace(/[《》]/g, '').replace('六字洪名', '')}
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
};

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
    alignItems: 'center',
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
