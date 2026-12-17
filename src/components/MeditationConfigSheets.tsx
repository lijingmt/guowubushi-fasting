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
  toZhHantMeditationModeText,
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
import { normalizeIntlAudioLang } from '../data/intlClassicsCatalog';
import {
  getIntlDownloadedFilenameSet,
  getOrDownloadIntlClassicUri,
  loadIntlClassicsForLanguage,
} from '../services/intlClassicsSync';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import {
  localizeBackgroundSoundLabel,
  type PresetBackgroundSound,
} from '../utils/meditationPresets';
import { ZenIcon } from './ZenIcon';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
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
  colors: Colors;
  isDarkMode?: boolean;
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
  zhHant: string;
  en: string;
  es: string;
}> = [
  { id: 'none', zh: '无背景音', zhHant: '無背景音', en: 'None', es: 'Ninguno' },
  { id: 'rain', zh: '古刹细雨', zhHant: '古剎細雨', en: 'Rain', es: 'Lluvia' },
  { id: 'ocean', zh: '沧海潮声', zhHant: '滄海潮聲', en: 'Ocean', es: 'Océano' },
  { id: 'insects', zh: '夏夜虫鸣', zhHant: '夏夜蟲鳴', en: 'Insects', es: 'Insectos' },
  { id: 'birds', zh: '空山鸟语', zhHant: '空山鳥語', en: 'Birds', es: 'Pájaros' },
];

export const MeditationConfigSheets: React.FC<MeditationConfigSheetsProps> = React.memo(({
  activeSheet,
  onClose,
  colors,
  isDarkMode = false,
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
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const scriptureUi = getScriptureUiStrings(language);
  const voiceUi = getVoiceGuideUiStrings(language);

  const [cachedTracks, setCachedTracks] = useState<ScriptureTrackId[]>([]);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadAllProgress, setDownloadAllProgress] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [traditionFilter, setTraditionFilter] = useState<'all' | ScriptureTradition>('all');
  const readerSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downloadingAllRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearModalSwapTimer(readerSwapTimerRef);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (activeSheet === 'scriptureSheet') {
      if (!downloadingAllRef.current) {
        setDownloadAllProgress(null);
      }
      if (isZh) {
        void getAudioCacheStats()
          .then((stats) => {
            if (active && isMountedRef.current) {
              setCachedTracks(stats.cachedScriptureIds);
            }
          })
          .catch(() => {});
      } else {
        const intlLang = normalizeIntlAudioLang(language);
        void Promise.all([
          loadIntlClassicsForLanguage(intlLang),
          getIntlDownloadedFilenameSet(),
        ])
          .then(([loaded, downloadedSet]) => {
            if (!active || !isMountedRef.current) return;
            const trackSet = new Set<string>(ALL_SCRIPTURE_TRACK_IDS);
            const cachedIds: ScriptureTrackId[] = [];
            for (const track of loaded.tracks || []) {
              if (downloadedSet.has(track.filename) && trackSet.has(track.id)) {
                cachedIds.push(track.id as ScriptureTrackId);
              }
            }
            setCachedTracks(cachedIds);
          })
          .catch(() => {});
      }
    }
    if (activeSheet === 'savePresetSheet') {
      setPresetName('');
    }
    return () => {
      active = false;
    };
  }, [activeSheet, isZh, language]);

  const visibleTracks = MEDITATION_SCRIPTURES.filter((item) => {
    if (item.id === 'none' || item.id === 'all_mix') return false;
    if (!isZh && availableIntlTrackIds && availableIntlTrackIds.size > 0) {
      return availableIntlTrackIds.has(item.id);
    }
    return true;
  });
  const totalTracksCount = visibleTracks.length;
  const buddhistCount = visibleTracks.filter((item) => item.tradition === 'buddhist').length;
  const daoistCount = visibleTracks.filter((item) => item.tradition === 'daoist').length;

  useEffect(() => {
    if (
      (traditionFilter === 'buddhist' && buddhistCount === 0) ||
      (traditionFilter === 'daoist' && daoistCount === 0)
    ) {
      setTraditionFilter('all');
    }
  }, [traditionFilter, buddhistCount, daoistCount]);

  if (!activeSheet) return null;

  const cachedTrackSet = new Set<ScriptureTrackId>(cachedTracks);
  const safeVolumePct = Number.isFinite(scriptureVolume)
    ? Math.max(0, Math.min(100, Math.round(scriptureVolume * 100)))
    : 0;

  const handleSavePreset = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSavePreset(presetName.trim().slice(0, 28));
    onClose();
  };

  const handleDownloadAllOffline = async () => {
    if (downloadingAllRef.current || downloadingAll) return;
    downloadingAllRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    setDownloadingAll(true);
    setDownloadAllProgress(
      isHant ? '準備下載...' : isZh ? '准备下载...' : tx(language, "Downloading...")
    );
    try {
      if (!isZh) {
        const intlLang = normalizeIntlAudioLang(language);
        const loaded = await loadIntlClassicsForLanguage(intlLang);
        if (!isMountedRef.current) return;
        const visibleIdSet = new Set<string>(visibleTracks.map((t) => t.id));
        const filtered = (loaded.tracks || []).filter((t) => visibleIdSet.has(t.id));
        const targetTracks = filtered.length > 0 ? filtered : loaded.tracks || [];
        for (let i = 0; i < targetTracks.length; i += 1) {
          if (!isMountedRef.current) return;
          setDownloadAllProgress(
            txf(language, "Caching {0}/{1}...", i, targetTracks.length)
          );
          await getOrDownloadIntlClassicUri(targetTracks[i]);
          if (!isMountedRef.current) return;
          setDownloadAllProgress(
            txf(language, "Caching {0}/{1}...", i + 1, targetTracks.length)
          );
        }
        const downloadedSet = await getIntlDownloadedFilenameSet();
        if (!isMountedRef.current) return;
        const validTrackSet = new Set<string>(ALL_SCRIPTURE_TRACK_IDS);
        const refreshedIds: ScriptureTrackId[] = [];
        for (const track of targetTracks) {
          if (downloadedSet.has(track.filename) && validTrackSet.has(track.id)) {
            refreshedIds.push(track.id as ScriptureTrackId);
          }
        }
        const expectedCount = targetTracks.length || totalTracksCount;
        setCachedTracks(refreshedIds);
        setDownloadAllProgress(
          expectedCount > 0 && refreshedIds.length >= expectedCount
            ? txf(language, "✓ All {0} scriptures cached offline", refreshedIds.length)
            : txf(language, "Caching {0}/{1}...", refreshedIds.length, expectedCount)
        );
      } else {
        const count = await downloadAllScripturesForOffline((done, total) => {
          if (!isMountedRef.current) return;
          setDownloadAllProgress(
            isHant
              ? `正在緩存 ${done}/${total} 部長經文...`
              : `正在缓存 ${done}/${total} 部长经文...`
          );
        });
        if (!isMountedRef.current) return;
        const stats = await getAudioCacheStats();
        if (!isMountedRef.current) return;
        setCachedTracks(stats.cachedScriptureIds);
        setDownloadAllProgress(
          isHant
            ? `✓ 全部 ${ALL_SCRIPTURE_TRACK_IDS.length} 部經文已離線就緒（新緩存 ${count} 部）`
            : `✓ 全部 ${ALL_SCRIPTURE_TRACK_IDS.length} 部经文已离线就绪（新缓存 ${count} 部）`
        );
      }
    } catch {
      if (isMountedRef.current) {
        setDownloadAllProgress(
          isHant ? '下載暫停，請稍後再試' : isZh ? '下载暂停，请稍后再试' : tx(language, "Please try again.")
        );
      }
    } finally {
      downloadingAllRef.current = false;
      if (isMountedRef.current) {
        setDownloadingAll(false);
      }
    }
  };

  const sheetTitle =
    activeSheet === 'modeSheet'
      ? isHant
        ? '選擇修行功法'
        : isZh
        ? '选择修行功法'
        : isEs
        ? 'Elegir Método'
        : tx(language, "Meditation Path")
      : activeSheet === 'scriptureSheet'
      ? isHant
        ? '誦經背景 · 木魚節拍 · 經文離線包'
        : isZh
        ? '诵经背景 · 木鱼节拍 · 经文离线包'
        : isEs
        ? 'Sutras y Ritmo Mokugyo'
        : tx(language, "Scripture, Mokugyo & Offline Pack")
      : activeSheet === 'soundSheet'
      ? isHant
        ? '自然聲景與 AI 正音引導'
        : isZh
        ? '自然声景与 AI 正音引导'
        : isEs
        ? 'Ambiente y Guía Vocal'
        : tx(language, "Ambient Sound & Voice Guide")
      : isHant
      ? '保存當前配置為常用法門'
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
    scriptureId === 'none' || scriptureId === 'all_mix'
      ? !isZh && availableIntlTrackIds && availableIntlTrackIds.size > 0 && !availableIntlTrackIds.has('diamond_sutra')
        ? ((visibleTracks[0]?.id as ScriptureTrackId | undefined) || 'diamond_sutra')
        : 'diamond_sutra'
      : scriptureId;

  return (
    <Modal visible={Boolean(activeSheet)} transparent statusBarTranslucent animationType="slide" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <KeyboardAvoidingView
        accessibilityViewIsModal
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[
          styles.overlay,
          rl.isDualColumn && {
            justifyContent: 'center',
            alignItems: 'center',
            padding: rs(16),
          },
          {
            paddingLeft: Math.max(rl.isDualColumn ? rs(16) : 0, insets.left),
            paddingRight: Math.max(rl.isDualColumn ? rs(16) : 0, insets.right),
          },
        ]}
      >
        <TouchableOpacity accessible={false} style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, minWidth: 0 }}>
              <ZenIcon name={sheetIcon} size={20} color={colors.primary} />
              <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                {sheetTitle}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '完成' : isZh ? '完成' : isEs ? 'Listo' : tx(language, 'Done')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={[styles.doneBtn, { backgroundColor: safeHexAlpha(colors.primary, '16') }]}
            >
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.primary }}>
                {isHant ? '完成' : isZh ? '完成' : isEs ? 'Listo' : tx(language, "Done")}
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
                  const title = isZh ? (isHant ? toZhHantMeditationModeText(m.titleZh) : m.titleZh) : isEs ? m.titleEs : tx(language, m.titleEn);
                  const sub = isZh ? (isHant ? toZhHantMeditationModeText(m.subtitleZh) : m.subtitleZh) : isEs ? m.subtitleEs : tx(language, m.subtitleEn);
                  return (
                    <TouchableOpacity
                      key={m.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={`${title} · ${sub}`}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        onSelectMode(m.id);
                        onClose();
                      }}
                      style={[
                        styles.modeCard,
                        rl.isDualColumn && { width: '48%' },
                        {
                          backgroundColor: active ? safeHexAlpha(colors.primary, '14') : colors.backgroundSecondary,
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
                    accessibilityLabel={isHant ? '一鍵離線緩存全部經文' : isZh ? '一键离线缓存全部经文' : tx(language, 'Cache All Offline')}
                    onPress={() => {
                      void handleDownloadAllOffline();
                    }}
                    disabled={downloadingAll}
                    style={[
                      styles.actionPill,
                      {
                        backgroundColor: safeHexAlpha(colors.primary, '14'),
                        borderColor: safeHexAlpha(colors.primary, '44'),
                      },
                    ]}
                  >
                    {downloadingAll ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <ZenIcon name="download" size={15} color={colors.primary} />
                    )}
                    <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                      {isHant ? '一鍵離線緩存全部經文' : isZh ? '一键离线缓存全部经文' : tx(language, "Cache All Offline")}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '多音字注音原文' : isZh ? '多音字注音原文' : tx(language, 'Annotated Text')}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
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
                      {isHant ? '多音字注音原文' : isZh ? '多音字注音原文' : tx(language, "Annotated Text")}
                    </Text>
                  </TouchableOpacity>
                </View>

                {downloadAllProgress && (
                  <Text style={{ fontSize: fs(11.5), fontWeight: '600', color: colors.success }}>
                    {downloadAllProgress}
                  </Text>
                )}

                {scriptureDownloadPct !== null && Number.isFinite(scriptureDownloadPct) && scriptureDownloadPct < 100 && (
                  <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                    {isHant
                      ? `雲端緩衝下載中 ${Math.round(scriptureDownloadPct)}%...`
                      : isZh
                      ? `云端缓冲下载中 ${Math.round(scriptureDownloadPct)}%...`
                      : txf(language, "Downloading {0}%...", Math.round(scriptureDownloadPct))}
                  </Text>
                )}

                <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6), flexWrap: 'wrap' }}>
                  {([
                    {
                      id: 'all' as const,
                      label: isHant
                        ? `全部 (${totalTracksCount})`
                        : isZh
                        ? `全部 (${totalTracksCount})`
                        : `${tx(language, "All")} (${totalTracksCount})`,
                    },
                    {
                      id: 'buddhist' as const,
                      label: isHant
                        ? `☸ 佛法經典 (${buddhistCount})`
                        : isZh
                        ? `☸ 佛法经典 (${buddhistCount})`
                        : `${tx(language, "Buddhist")} (${buddhistCount})`,
                    },
                    {
                      id: 'daoist' as const,
                      label: isHant
                        ? `☯ 道家經典 (${daoistCount})`
                        : isZh
                        ? `☯ 道家经典 (${daoistCount})`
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
                          void Haptics.selectionAsync().catch(() => {});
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
                          {tab.label}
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
                    const bundled = isZh && isScriptureBundled(item.id);
                    const cached = isTrack && cachedTrackSet.has(item.id as ScriptureTrackId);
                    const rawSizeMb =
                      isTrack && Object.prototype.hasOwnProperty.call(SCRIPTURE_FILE_SIZES_MB, item.id)
                        ? SCRIPTURE_FILE_SIZES_MB[item.id as ScriptureTrackId]
                        : null;
                    const sizeMb = typeof rawSizeMb === 'number' && Number.isFinite(rawSizeMb) ? rawSizeMb : 0;
                    const badgeText = !isTrack
                      ? null
                      : bundled || cached
                      ? isHant
                        ? '已離線'
                        : isZh
                        ? '已离线'
                        : tx(language, "Offline")
                      : isHant
                      ? `雲端 · ${sizeMb}M`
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
                          void Haptics.selectionAsync().catch(() => {});
                          onSelectScripture(item.id);
                        }}
                        style={[
                          styles.scriptureRow,
                          rl.isDualColumn && { width: '48%' },
                          {
                            backgroundColor: active ? safeHexAlpha(colors.primary, '14') : colors.backgroundSecondary,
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
                                  backgroundColor: bundled || cached ? safeHexAlpha(colors.success, '18', '#2E7D32') : safeHexAlpha(colors.border, '60', '#CCCCCC'),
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
                            accessibilityLabel={isHant ? '多音字注音原文' : isZh ? '多音字注音原文' : tx(language, 'Annotated Text')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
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
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: rs(6), marginBottom: vs(8) }}>
                      <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                        {scriptureUi.mokugyoTempoLabel}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: rs(6) }}>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`${scriptureUi.volumeLabel} ${safeVolumePct}%`}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            onCycleScriptureVolume();
                          }}
                          style={[styles.miniPill, { backgroundColor: colors.card, borderColor: colors.border }]}
                        >
                          <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] }}>
                            {`${scriptureUi.volumeLabel} ${safeVolumePct}%`}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityState={{ selected: isPreviewingScripture }}
                          accessibilityLabel={isPreviewingScripture ? scriptureUi.stopLabel : scriptureUi.previewLabel}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            onTogglePreviewScripture();
                          }}
                          style={[
                            styles.miniPill,
                            {
                              backgroundColor: isPreviewingScripture ? safeHexAlpha(colors.warning, '18', '#C48329') : safeHexAlpha(colors.primary, '16'),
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
                              void Haptics.selectionAsync().catch(() => {});
                              onSelectMokugyoTempo(opt.id);
                            }}
                            style={[
                              styles.miniPill,
                              {
                                backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.card,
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

                    <View style={{ height: 1, backgroundColor: safeHexAlpha(colors.border, '66', '#CCCCCC'), marginVertical: vs(10) }} />

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: rs(6), marginBottom: vs(6) }}>
                      <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                        {isHant ? '誦經語速倍速' : isZh ? '诵经语速倍速' : isEs ? 'Velocidad' : tx(language, "Playback Speed")}
                      </Text>
                      <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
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
                                void Haptics.selectionAsync().catch(() => {});
                                onSelectScriptureRate(rate);
                              }}
                              style={[
                                styles.miniPill,
                                {
                                  backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.card,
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

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: rs(6), marginTop: vs(4), marginBottom: vs(6) }}>
                      <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                        {isHant ? '🌙 睡前定時漸弱停止' : isZh ? '🌙 睡前定时渐弱停止' : isEs ? '🌙 Temporizador nocturno' : tx(language, "🌙 Sleep Fade-Out Timer")}
                      </Text>
                      {sleepTimerMode !== 'off' && (
                        <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                          {sleepTimerMode === 'end_of_pass'
                            ? isHant
                              ? '本遍結束後漸弱停'
                              : isZh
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
                              void Haptics.selectionAsync().catch(() => {});
                              onSelectSleepTimer(opt.id);
                            }}
                            style={[
                              styles.miniPill,
                              {
                                backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.card,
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
                  {isHant ? '自然環境白噪音' : isZh ? '自然环境白噪音' : isEs ? 'Sonido Ambiental' : tx(language, "Ambient Nature Sound")}
                </Text>
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) }}>
                  {SOUND_CHOICES.map((sc) => {
                    const active = backgroundSound === sc.id;
                    const scLabel = localizeBackgroundSoundLabel(sc.id, language, 'poetic');
                    return (
                      <TouchableOpacity
                        key={sc.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={scLabel}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          onSelectBackgroundSound(sc.id);
                        }}
                        style={[
                          styles.soundChip,
                          {
                            backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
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
                      accessibilityRole="switch"
                      accessibilityLabel={voiceUi.label}
                      value={voiceGuideEnabled}
                      onValueChange={onToggleVoiceGuide}
                      trackColor={{ false: colors.divider, true: colors.primary }}
                      ios_backgroundColor={colors.divider}
                      thumbColor="#FFF"
                    />
                  </View>
                  {voiceGuideEnabled && isZh && (
                    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: vs(8) }}>
                      {CHINESE_VOICE_DIALECTS.map((d) => {
                        const active = voiceDialect === d.id;
                        const dialectLabel = isHant ? d.labelZhHant : d.labelZh;
                        return (
                          <TouchableOpacity
                            key={d.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={dialectLabel}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
                              onSelectVoiceDialect(d.id);
                            }}
                            style={[
                              styles.miniPill,
                              {
                                backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.card,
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
                      {isHant ? '呼吸觸覺震動節拍（閉眼可用）' : isZh ? '呼吸触觉震动节拍（闭眼可用）' : isEs ? 'Respiración háptica' : tx(language, "Haptic Breath Pace")}
                    </Text>
                    <Switch
                      accessibilityRole="switch"
                      accessibilityLabel={isHant ? '呼吸觸覺震動節拍（閉眼可用）' : isZh ? '呼吸触觉震动节拍（闭眼可用）' : isEs ? 'Respiración háptica' : tx(language, "Haptic Breath Pace")}
                      value={hapticBreathEnabled}
                      onValueChange={onToggleHapticBreath}
                      trackColor={{ false: colors.divider, true: colors.primary }}
                      ios_backgroundColor={colors.divider}
                      thumbColor="#FFF"
                    />
                  </View>
                </View>
              </View>
            )}

            {activeSheet === 'savePresetSheet' && (
              <View style={{ gap: vs(12) }}>
                <Text style={{ fontSize: fs(13), color: colors.textSecondary, lineHeight: fs(19) }}>
                  {isHant
                    ? '將當前的「功法 + 時長 + 經文 + 木魚節奏 + 背景音」保存為一鍵常用法門，下次打開頁面一點即入定。'
                    : isZh
                    ? '将当前的「功法 + 时长 + 经文 + 木鱼节奏 + 背景音」保存为一键常用法门，下次打开页面一点即入定。'
                    : tx(language, "Save your current meditation path, duration, scripture & tempo as a 1-tap preset.")}
                </Text>
                <TextInput
                  accessibilityLabel={isHant ? '保存當前配置為常用法門' : isZh ? '保存当前配置为常用法门' : tx(language, "Save Practice Preset")}
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      backgroundColor: colors.backgroundSecondary,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder={isHant ? '例如：午後 · 參同契配普門品 20分' : isZh ? '例如：午后 · 参同契配普门品 20分' : tx(language, "e.g. Afternoon Zen · 20m")}
                  placeholderTextColor={colors.textLight}
                  keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                  selectionColor={colors.primary}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  value={presetName}
                  onChangeText={setPresetName}
                  maxLength={28}
                  returnKeyType="done"
                  onSubmitEditing={handleSavePreset}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '保存並置頂顯示' : isZh ? '保存并置顶显示' : tx(language, 'Save Preset')}
                  onPress={handleSavePreset}
                  style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                >
                  <ZenIcon name="preset" size={16} color="#FFF" />
                  <Text style={{ fontSize: fs(14), fontWeight: '800', color: '#FFF' }}>
                    {isHant ? '保存並置頂顯示' : isZh ? '保存并置顶显示' : tx(language, "Save Preset")}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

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
    minWidth: 0,
  },
  doneBtn: {
    flexShrink: 0,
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
    maxWidth: '100%',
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
    maxWidth: '100%',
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
