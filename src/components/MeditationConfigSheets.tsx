import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Language } from '../i18n/translations';
import {
  MEDITATION_MODES,
  type MeditationModeId,
} from '../utils/meditationModes';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  MEDITATION_SCRIPTURES,
  MOKUGYO_TEMPO_OPTIONS,
  SCRIPTURE_PLAYBACK_RATES,
  SCRIPTURE_SLEEP_TIMER_OPTIONS,
  SCRIPTURE_VOLUME_STEPS,
  formatScriptureRateLabel,
  formatSleepCountdown,
  getMokugyoTempoLabel,
  getScriptureShortLabel,
  getScriptureSleepTimerLabel,
  getScriptureSubtitle,
  getScriptureUiStrings,
  type MokugyoTempoId,
  type ScriptureId,
  type ScripturePlaybackRate,
  type ScriptureSleepTimerId,
  type ScriptureTrackId,
  type ScriptureTradition,
} from '../utils/meditationScriptures';
import {
  SCRIPTURE_FILE_SIZES_MB,
  isScriptureBundled,
} from '../utils/meditationScriptureAssets';
import {
  CHINESE_VOICE_DIALECTS,
  getVoiceGuideUiStrings,
  type ChineseVoiceDialect,
} from '../utils/meditationVoiceScript';
import {
  downloadAllScripturesForOffline,
  getAudioCacheStats,
} from '../services/audioAssetCache';
import { clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import type { PresetBackgroundSound } from '../utils/meditationPresets';
import { ZenIcon } from './ZenIcon';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { tx, txf } from '../i18n/uiPhrasebook';

export type ActiveConfigSheet =
  | 'modeSheet'
  | 'scriptureSheet'
  | 'soundSheet'
  | 'savePresetSheet'
  | null;

interface MeditationConfigSheetsProps {
  activeSheet: ActiveConfigSheet;
  onClose: () => void;
  colors: any;
  language: Language;
  activeMode: MeditationModeId;
  onSelectMode: (mode: MeditationModeId) => void;
  scriptureId: ScriptureId;
  onSelectScripture: (id: ScriptureId) => void;
  scriptureVolume: number;
  onCycleScriptureVolume: () => void;
  isPreviewingScripture: boolean;
  onTogglePreviewScripture: () => void;
  mokugyoTempo: MokugyoTempoId;
  onSelectMokugyoTempo: (tempo: MokugyoTempoId) => void;
  scriptureRate: ScripturePlaybackRate;
  onSelectScriptureRate: (rate: ScripturePlaybackRate) => void;
  sleepTimerMode: ScriptureSleepTimerId;
  sleepTimerRemainingMs: number | null;
  onSelectSleepTimer: (mode: ScriptureSleepTimerId) => void;
  scriptureDownloadPct: number | null;
  onOpenReader: (trackId: ScriptureTrackId) => void;
  backgroundSound: PresetBackgroundSound;
  onSelectBackgroundSound: (sound: PresetBackgroundSound) => void;
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: (enabled: boolean) => void;
  voiceDialect: ChineseVoiceDialect;
  onSelectVoiceDialect: (dialect: ChineseVoiceDialect) => void;
  hapticBreathEnabled: boolean;
  onToggleHapticBreath: (enabled: boolean) => void;
  availableIntlTrackIds?: ReadonlySet<string>;
  onSavePreset: (name: string) => void;
}

const SOUND_CHOICES: Array<{
  id: PresetBackgroundSound;
  zh: string;
  en: string;
  es: string;
}> = [
  { id: 'none', zh: '无背景音', en: 'None', es: 'Ninguno' },
  { id: 'rain', zh: '古刹细雨', en: 'Rain', es: 'Lluvia' },
  { id: 'ocean', zh: '沧海潮声', en: 'Ocean', es: 'Océano' },
  { id: 'insects', zh: '夏夜虫鸣', en: 'Insects', es: 'Insectos' },
  { id: 'birds', zh: '空山鸟语', en: 'Birds', es: 'Pájaros' },
];

export const MeditationConfigSheets: React.FC<MeditationConfigSheetsProps> = ({
  activeSheet,
  onClose,
  colors,
  language,
  activeMode,
  onSelectMode,
  scriptureId,
  onSelectScripture,
  scriptureVolume,
  onCycleScriptureVolume,
  isPreviewingScripture,
  onTogglePreviewScripture,
  mokugyoTempo,
  onSelectMokugyoTempo,
  scriptureRate,
  onSelectScriptureRate,
  sleepTimerMode,
  sleepTimerRemainingMs,
  onSelectSleepTimer,
  scriptureDownloadPct,
  onOpenReader,
  backgroundSound,
  onSelectBackgroundSound,
  voiceGuideEnabled,
  onToggleVoiceGuide,
  voiceDialect,
  onSelectVoiceDialect,
  hapticBreathEnabled,
  onToggleHapticBreath,
  availableIntlTrackIds,
  onSavePreset,
}) => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const isZh = language === 'zh' || language === 'zh-Hant';
  const isEs = language === 'es';
  const scriptureUi = getScriptureUiStrings(language);
  const voiceUi = getVoiceGuideUiStrings(language);

  const [cachedTracks, setCachedTracks] = useState<ScriptureTrackId[]>([]);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadAllProgress, setDownloadAllProgress] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [traditionFilter, setTraditionFilter] = useState<'all' | ScriptureTradition>('all');
  const readerSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearModalSwapTimer(readerSwapTimerRef), []);

  useEffect(() => {
    if (activeSheet === 'scriptureSheet') {
      void getAudioCacheStats().then((stats) => {
        setCachedTracks(stats.cachedScriptureIds);
      });
    }
    if (activeSheet === 'savePresetSheet') {
      setPresetName('');
    }
  }, [activeSheet]);

  if (!activeSheet) return null;

  const handleDownloadAllOffline = async () => {
    if (downloadingAll) return;
    Haptics.selectionAsync();
    setDownloadingAll(true);
    setDownloadAllProgress(isZh ? '准备下载...' : tx(language, "Downloading..."));
    try {
      const count = await downloadAllScripturesForOffline((done, total) => {
        setDownloadAllProgress(
          isZh ? `正在缓存 ${done}/${total} 部长经文...` : txf(language, "Caching {0}/{1}...", done, total)
        );
      });
      const stats = await getAudioCacheStats();
      setCachedTracks(stats.cachedScriptureIds);
      setDownloadAllProgress(
        isZh
          ? `✓ 全部 ${ALL_SCRIPTURE_TRACK_IDS.length} 部经文已离线就绪（新缓存 ${count} 部）`
          : txf(language, "✓ All {0} scriptures cached offline", ALL_SCRIPTURE_TRACK_IDS.length)
      );
    } finally {
      setDownloadingAll(false);
    }
  };

  const sheetTitle =
    activeSheet === 'modeSheet'
      ? isZh
        ? '选择修行功法'
        : isEs
        ? 'Elegir Método'
        : tx(language, "Meditation Path")
      : activeSheet === 'scriptureSheet'
      ? isZh
        ? '诵经背景 · 木鱼节拍 · 经文离线包'
        : isEs
        ? 'Sutras y Ritmo Mokugyo'
        : tx(language, "Scripture, Mokugyo & Offline Pack")
      : activeSheet === 'soundSheet'
      ? isZh
        ? '自然声景与 AI 正音引导'
        : isEs
        ? 'Ambiente y Guía Vocal'
        : tx(language, "Ambient Sound & Voice Guide")
      : isZh
      ? '保存当前配置为常用法门'
      : isEs
      ? 'Guardar Preajuste'
      : tx(language, "Save Practice Preset");

  const sheetIcon =
    activeSheet === 'modeSheet'
      ? 'lotus'
      : activeSheet === 'scriptureSheet'
      ? 'scroll'
      : activeSheet === 'soundSheet'
      ? 'sound'
      : 'preset';

  const readerTargetTrack: ScriptureTrackId =
    scriptureId === 'none' || scriptureId === 'all_mix' ? 'diamond_sutra' : scriptureId;

  return (
    <Modal visible={Boolean(activeSheet)} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.overlay,
          rl.isDualColumn && {
            justifyContent: 'center',
            alignItems: 'center',
            padding: rs(16),
          },
        ]}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              maxHeight: rl.isCompactHeight ? '90%' : '82%',
              paddingBottom: Math.max(vs(16), insets.bottom + vs(8)),
            },
            rl.isDualColumn && {
              width: Math.min(rl.effectiveContentWidth, 680),
              borderRadius: rs(22),
              paddingBottom: vs(14),
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.divider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1 }}>
              <ZenIcon name={sheetIcon} size={20} color={colors.primary} />
              <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                {sheetTitle}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '完成' : isEs ? 'Listo' : tx(language, 'Done')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {
                Haptics.selectionAsync();
                onClose();
              }}
              style={[styles.doneBtn, { backgroundColor: colors.primary + '16' }]}
            >
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.primary }}>
                {isZh ? '完成' : isEs ? 'Listo' : tx(language, "Done")}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.scrollBody}
          >
            {activeSheet === 'modeSheet' && (
              <View
                style={
                  rl.isDualColumn
                    ? {
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        gap: Math.max(12, Math.min(rl.hingeGutter, 20)),
                      }
                    : { gap: vs(10) }
                }
              >
                {MEDITATION_MODES.map((m) => {
                  const active = activeMode === m.id;
                  const title = isZh ? m.titleZh : isEs ? m.titleEs : tx(language, m.titleEn);
                  const sub = isZh ? m.subtitleZh : isEs ? m.subtitleEs : tx(language, m.subtitleEn);
                  return (
                    <TouchableOpacity
                      key={m.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={`${title} · ${sub}`}
                      onPress={() => {
                        Haptics.selectionAsync();
                        onSelectMode(m.id);
                        onClose();
                      }}
                      style={[
                        styles.modeCard,
                        rl.isDualColumn && { width: '48%' },
                        {
                          backgroundColor: active ? colors.primary + '14' : colors.backgroundSecondary,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1, flexShrink: 1 }}>
                        <Text style={{ fontSize: fs(14), fontWeight: '800', color: active ? colors.primary : colors.text }}>
                          {title}
                        </Text>
                        <Text style={{ fontSize: fs(12), color: colors.textSecondary, marginTop: vs(3) }}>
                          {sub}
                        </Text>
                      </View>
                      {active && <ZenIcon name="check" size={18} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {activeSheet === 'scriptureSheet' && (
              <View style={{ gap: vs(12) }}>
                <View style={styles.actionBar}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ busy: downloadingAll, disabled: downloadingAll }}
                    accessibilityLabel={isZh ? '一键离线缓存全部经文' : tx(language, 'Cache All Offline')}
                    onPress={handleDownloadAllOffline}
                    disabled={downloadingAll}
                    style={[
                      styles.actionPill,
                      {
                        backgroundColor: colors.primary + '14',
                        borderColor: colors.primary + '44',
                      },
                    ]}
                  >
                    {downloadingAll ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <ZenIcon name="download" size={15} color={colors.primary} />
                    )}
                    <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                      {isZh ? '一键离线缓存全部经文' : tx(language, "Cache All Offline")}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? '多音字注音原文' : tx(language, 'Annotated Text')}
                    onPress={() => {
                      Haptics.selectionAsync();
                      onClose();
                      scheduleModalSwap(readerSwapTimerRef, () => onOpenReader(readerTargetTrack), 150);
                    }}
                    style={[
                      styles.actionPill,
                      {
                        backgroundColor: colors.backgroundSecondary,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <ZenIcon name="subtitle" size={15} color={colors.text} />
                    <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text }}>
                      {isZh ? '多音字注音原文' : tx(language, "Annotated Text")}
                    </Text>
                  </TouchableOpacity>
                </View>

                {downloadAllProgress && (
                  <Text style={{ fontSize: fs(11.5), fontWeight: '600', color: colors.success }}>
                    {downloadAllProgress}
                  </Text>
                )}

                {scriptureDownloadPct !== null && scriptureDownloadPct < 100 && (
                  <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                    {isZh ? `云端缓冲下载中 ${scriptureDownloadPct}%...` : txf(language, "Downloading {0}%...", scriptureDownloadPct)}
                  </Text>
                )}

                <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6), flexWrap: 'wrap' }}>
                  {([
                    { id: 'all' as const, zh: `全部 (${ALL_SCRIPTURE_TRACK_IDS.length})`, en: `All (${ALL_SCRIPTURE_TRACK_IDS.length})`, es: `Todos (${ALL_SCRIPTURE_TRACK_IDS.length})` },
                    { id: 'buddhist' as const, zh: '☸ 佛法经典 (11)', en: 'Buddhist (11)', es: 'Budismo (11)' },
                    { id: 'daoist' as const, zh: '☯ 道家经典 (7)', en: 'Daoist (7)', es: 'Taoísmo (7)' },
                  ]).map((tab) => {
                    const active = traditionFilter === tab.id;
                    const tabLabel = isZh ? tab.zh : isEs ? tab.es : tx(language, tab.en);
                    return (
                      <TouchableOpacity
                        key={tab.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={tabLabel}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setTraditionFilter(tab.id);
                        }}
                        style={{
                          paddingHorizontal: rs(10),
                          paddingVertical: vs(5),
                          borderRadius: rs(999),
                          borderWidth: 1,
                          backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                          borderColor: active ? colors.primary : colors.border,
                        }}
                      >
                        <Text style={{ fontSize: fs(11), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                          {tabLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View
                  style={
                    rl.isDualColumn
                      ? {
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          gap: Math.max(10, Math.min(rl.hingeGutter, 18)),
                        }
                      : { gap: vs(8) }
                  }
                >
                  {MEDITATION_SCRIPTURES.filter((item) => {
                    if (!isZh && availableIntlTrackIds && availableIntlTrackIds.size > 0) {
                      if (item.id !== 'none' && item.id !== 'all_mix' && !availableIntlTrackIds.has(item.id)) {
                        return false;
                      }
                    }
                    if (traditionFilter === 'all') return true;
                    if (item.id === 'none' || item.id === 'all_mix') return true;
                    return item.tradition === traditionFilter;
                  }).map((item) => {
                    const active = scriptureId === item.id;
                    const isTrack = item.id !== 'none' && item.id !== 'all_mix';
                    const bundled = isScriptureBundled(item.id);
                    const cached = isTrack && cachedTracks.includes(item.id as ScriptureTrackId);
                    const sizeMb = isTrack ? SCRIPTURE_FILE_SIZES_MB[item.id as ScriptureTrackId] : null;
                    const badgeText = !isTrack
                      ? null
                      : bundled || cached
                      ? isZh
                        ? '已离线'
                        : tx(language, "Offline")
                      : isZh
                      ? `云端 · ${sizeMb}M`
                      : `${sizeMb}M`;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        accessibilityLabel={getScriptureShortLabel(item, language)}
                        onPress={() => {
                          Haptics.selectionAsync();
                          onSelectScripture(item.id);
                        }}
                        style={[
                          styles.scriptureRow,
                          rl.isDualColumn && { width: '48%' },
                          {
                            backgroundColor: active ? colors.primary + '14' : colors.backgroundSecondary,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <View style={{ flex: 1, flexShrink: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flexWrap: 'wrap' }}>
                            <Text style={{ fontSize: fs(13.5), fontWeight: active ? '800' : '700', color: active ? colors.primary : colors.text }}>
                              {getScriptureShortLabel(item, language)}
                            </Text>
                            {badgeText && (
                              <View
                                style={{
                                  paddingHorizontal: rs(6),
                                  paddingVertical: vs(1),
                                  borderRadius: rs(6),
                                  backgroundColor: bundled || cached ? colors.success + '18' : colors.border + '60',
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: fs(10),
                                    fontWeight: '700',
                                    color: bundled || cached ? colors.success : colors.textSecondary,
                                  }}
                                >
                                  {badgeText}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text numberOfLines={2} style={{ fontSize: fs(11), color: colors.textSecondary, marginTop: vs(2) }}>
                            {getScriptureSubtitle(item, language)}
                          </Text>
                        </View>
                        {isTrack && (
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={isZh ? '多音字注音原文' : tx(language, 'Annotated Text')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            onPress={() => {
                              Haptics.selectionAsync();
                              onClose();
                              scheduleModalSwap(
                                readerSwapTimerRef,
                                () => onOpenReader(item.id as ScriptureTrackId),
                                150
                              );
                            }}
                            style={{ padding: rs(6) }}
                          >
                            <ZenIcon name="subtitle" size={16} color={colors.primary} />
                          </TouchableOpacity>
                        )}
                        {active && <ZenIcon name="check" size={18} color={colors.primary} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {scriptureId !== 'none' && (
                  <View style={[styles.subPanel, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: vs(8) }}>
                      <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                        {scriptureUi.mokugyoTempoLabel}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: rs(6) }}>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`${scriptureUi.volumeLabel} ${Math.round(scriptureVolume * 100)}%`}
                          onPress={() => {
                            Haptics.selectionAsync();
                            onCycleScriptureVolume();
                          }}
                          style={[styles.miniPill, { backgroundColor: colors.card, borderColor: colors.border }]}
                        >
                          <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] }}>
                            {`${scriptureUi.volumeLabel} ${Math.round(scriptureVolume * 100)}%`}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityState={{ selected: isPreviewingScripture }}
                          accessibilityLabel={isPreviewingScripture ? scriptureUi.stopLabel : scriptureUi.previewLabel}
                          onPress={() => {
                            Haptics.selectionAsync();
                            onTogglePreviewScripture();
                          }}
                          style={[
                            styles.miniPill,
                            {
                              backgroundColor: isPreviewingScripture ? colors.warning + '18' : colors.primary + '16',
                              borderColor: isPreviewingScripture ? colors.warning : colors.primary,
                            },
                          ]}
                        >
                          <Text style={{ fontSize: fs(11), fontWeight: '700', color: isPreviewingScripture ? colors.warning : colors.primary }}>
                            {isPreviewingScripture ? scriptureUi.stopLabel : scriptureUi.previewLabel}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                      {MOKUGYO_TEMPO_OPTIONS.map((opt) => {
                        const active = mokugyoTempo === opt.id;
                        const tempoLabel = getMokugyoTempoLabel(opt, language);
                        return (
                          <TouchableOpacity
                            key={opt.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={tempoLabel}
                            onPress={() => {
                              Haptics.selectionAsync();
                              onSelectMokugyoTempo(opt.id);
                            }}
                            style={[
                              styles.miniPill,
                              {
                                backgroundColor: active ? colors.primary + '18' : colors.card,
                                borderColor: active ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: fs(11.5), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}>
                              {tempoLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <View style={{ height: 1, backgroundColor: colors.border + '66', marginVertical: vs(10) }} />

                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: vs(6) }}>
                      <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                        {isZh ? '诵经语速倍速' : isEs ? 'Velocidad' : tx(language, "Playback Speed")}
                      </Text>
                      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6) }}>
                        {SCRIPTURE_PLAYBACK_RATES.map((rate) => {
                          const active = Math.abs(scriptureRate - rate) < 0.01;
                          const rateLabel = formatScriptureRateLabel(rate);
                          return (
                            <TouchableOpacity
                              key={String(rate)}
                              accessibilityRole="tab"
                              accessibilityState={{ selected: active }}
                              accessibilityLabel={rateLabel}
                              onPress={() => {
                                Haptics.selectionAsync();
                                onSelectScriptureRate(rate);
                              }}
                              style={[
                                styles.miniPill,
                                {
                                  backgroundColor: active ? colors.primary + '18' : colors.card,
                                  borderColor: active ? colors.primary : colors.border,
                                },
                              ]}
                            >
                              <Text style={{ fontSize: fs(11), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                                {rateLabel}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: vs(4), marginBottom: vs(6) }}>
                      <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                        {isZh ? '🌙 睡前定时渐弱停止' : isEs ? '🌙 Temporizador nocturno' : tx(language, "🌙 Sleep Fade-Out Timer")}
                      </Text>
                      {sleepTimerMode !== 'off' && (
                        <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                          {sleepTimerMode === 'end_of_pass'
                            ? isZh
                              ? '本遍结束后渐弱停'
                              : tx(language, "After pass")
                            : sleepTimerRemainingMs !== null
                            ? formatSleepCountdown(sleepTimerRemainingMs)
                            : ''}
                        </Text>
                      )}
                    </View>
                    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                      {SCRIPTURE_SLEEP_TIMER_OPTIONS.map((opt) => {
                        const active = sleepTimerMode === opt.id;
                        const timerLabel = getScriptureSleepTimerLabel(opt.id, language);
                        return (
                          <TouchableOpacity
                            key={opt.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={timerLabel}
                            onPress={() => {
                              Haptics.selectionAsync();
                              onSelectSleepTimer(opt.id);
                            }}
                            style={[
                              styles.miniPill,
                              {
                                backgroundColor: active ? colors.primary + '18' : colors.card,
                                borderColor: active ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: fs(11), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}>
                              {timerLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            )}

            {activeSheet === 'soundSheet' && (
              <View style={{ gap: vs(12) }}>
                <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary }}>
                  {isZh ? '自然环境白噪音' : isEs ? 'Sonido Ambiental' : tx(language, "Ambient Nature Sound")}
                </Text>
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) }}>
                  {SOUND_CHOICES.map((sc) => {
                    const active = backgroundSound === sc.id;
                    const scLabel = isZh ? sc.zh : isEs ? sc.es : tx(language, sc.en);
                    return (
                      <TouchableOpacity
                        key={sc.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={scLabel}
                        onPress={() => {
                          Haptics.selectionAsync();
                          onSelectBackgroundSound(sc.id);
                        }}
                        style={[
                          styles.soundChip,
                          {
                            backgroundColor: active ? colors.primary + '18' : colors.backgroundSecondary,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ fontSize: fs(12.5), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.text }}>
                          {scLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={[styles.subPanel, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                  <View style={styles.switchRow}>
                    <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.text, flex: 1 }}>
                      {voiceUi.label}
                    </Text>
                    <Switch
                      value={voiceGuideEnabled}
                      onValueChange={onToggleVoiceGuide}
                      trackColor={{ false: colors.divider, true: colors.primary }}
                      thumbColor="#FFF"
                    />
                  </View>
                  {voiceGuideEnabled && isZh && (
                    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: vs(8) }}>
                      {CHINESE_VOICE_DIALECTS.map((d) => {
                        const active = voiceDialect === d.id;
                        const dialectLabel = language === 'zh-Hant' ? d.labelZhHant : d.labelZh;
                        return (
                          <TouchableOpacity
                            key={d.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={dialectLabel}
                            onPress={() => {
                              Haptics.selectionAsync();
                              onSelectVoiceDialect(d.id);
                            }}
                            style={[
                              styles.miniPill,
                              {
                                backgroundColor: active ? colors.primary + '18' : colors.card,
                                borderColor: active ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: fs(11), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}>
                              {dialectLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>

                <View style={[styles.subPanel, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                  <View style={styles.switchRow}>
                    <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.text, flex: 1 }}>
                      {isZh ? '呼吸触觉震动节拍（闭眼可用）' : isEs ? 'Respiración háptica' : tx(language, "Haptic Breath Pace")}
                    </Text>
                    <Switch
                      value={hapticBreathEnabled}
                      onValueChange={onToggleHapticBreath}
                      trackColor={{ false: colors.divider, true: colors.primary }}
                      thumbColor="#FFF"
                    />
                  </View>
                </View>
              </View>
            )}

            {activeSheet === 'savePresetSheet' && (
              <View style={{ gap: vs(12) }}>
                <Text style={{ fontSize: fs(13), color: colors.textSecondary, lineHeight: fs(19) }}>
                  {isZh
                    ? '将当前的「功法 + 时长 + 经文 + 木鱼节奏 + 背景音」保存为一键常用法门，下次打开页面一点即入定。'
                    : tx(language, "Save your current meditation path, duration, scripture & tempo as a 1-tap preset.")}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      backgroundColor: colors.backgroundSecondary,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder={isZh ? '例如：午后 · 参同契配普门品 20分' : tx(language, "e.g. Afternoon Zen · 20m")}
                  placeholderTextColor={colors.textLight}
                  value={presetName}
                  onChangeText={setPresetName}
                  maxLength={28}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? '保存并置顶显示' : tx(language, 'Save Preset')}
                  onPress={() => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    onSavePreset(presetName.trim());
                    onClose();
                  }}
                  style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                >
                  <ZenIcon name="preset" size={16} color="#FFF" />
                  <Text style={{ fontSize: fs(14), fontWeight: '800', color: '#FFF' }}>
                    {isZh ? '保存并置顶显示' : tx(language, "Save Preset")}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    borderWidth: 1,
    maxHeight: '82%',
    paddingBottom: vs(24),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rs(18),
    paddingVertical: vs(14),
    borderBottomWidth: 1,
    gap: rs(10),
  },
  title: {
    fontSize: fs(15.5),
    fontWeight: '800',
    flexShrink: 1,
  },
  doneBtn: {
    paddingHorizontal: rs(12),
    paddingVertical: vs(5),
    borderRadius: rs(999),
  },
  scrollBody: {
    padding: rs(16),
    paddingBottom: vs(28),
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: rs(14),
    borderRadius: rs(14),
    borderWidth: 1,
    gap: rs(10),
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    paddingHorizontal: rs(11),
    paddingVertical: vs(7),
    borderRadius: rs(999),
    borderWidth: 1,
  },
  scriptureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: rs(12),
    borderRadius: rs(12),
    borderWidth: 1,
    gap: rs(8),
  },
  subPanel: {
    padding: rs(12),
    borderRadius: rs(12),
    borderWidth: 1,
  },
  miniPill: {
    paddingHorizontal: rs(9),
    paddingVertical: vs(5),
    borderRadius: rs(999),
    borderWidth: 1,
  },
  soundChip: {
    paddingHorizontal: rs(12),
    paddingVertical: vs(7),
    borderRadius: rs(999),
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(10),
  },
  input: {
    borderWidth: 1,
    borderRadius: rs(12),
    paddingHorizontal: rs(12),
    paddingVertical: vs(10),
    fontSize: fs(14),
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(8),
    paddingVertical: vs(12),
    borderRadius: rs(12),
  },
});
