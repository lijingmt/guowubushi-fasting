import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio, type AVPlaybackSource } from 'expo-av';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import {
  BUNDLED_CLASSICS_COUNT,
  BUNDLED_CLASSICS_MB,
  CLASSICS_950_CATALOG,
  CLOUD_CLASSICS_COUNT,
  CLOUD_RELEASE_BASE,
  TOTAL_CLASSICS_COUNT,
  type ClassicCatalogEntry,
  type ClassicPillarId,
} from '../data/classics950Catalog';
import { getBundledClassicAsset } from '../data/bundledClassicsRequires';
import {
  cancelActiveBackgroundClassicsSync,
  computeClassicsSyncSummaryFromSet,
  downloadSingleClassic,
  evictCachedCloudClassic,
  getCloudClassicLocalUri,
  getDownloadedClassicFilenameSet,
  purgeRevokedOfflineClassics,
  startBackgroundClassicsSync,
  type ClassicsSyncSnapshot,
} from '../services/classicsSyncManager';
import { shareOfflineClassicAudio } from '../services/audioAssetCache';
import {
  fetchClassicsHeatSnapshot,
  formatHeatCount,
  recordClassicPlayHeat,
} from '../services/classicsHeatService';
import {
  loadCachedRemoteClassics,
  syncRemoteClassicsRegistry,
} from '../services/remoteClassicsRegistry';
import {
  DEFAULT_REVOKED_CLASSIC_IDS,
  mergeDynamicClassics,
  type DynamicClassicEntry,
} from '../utils/remoteClassicsValidator';
import {
  INTL_RELEASE_TAG,
  getIntlListeningUiCopy,
  normalizeIntlAudioLang,
  type IntlClassicTrack,
} from '../data/intlClassicsCatalog';
import {
  evictCachedIntlClassic,
  getIntlDownloadedFilenameSet,
  getOrDownloadIntlClassicUri,
  loadIntlClassicsForLanguage,
  shareIntlClassicAudio,
} from '../services/intlClassicsSync';
import { isLocalFileUri } from '../utils/audioDownloadGuard';
import {
  clearNowPlayingInfo,
  subscribeNowPlayingCommands,
  updateNowPlayingInfo,
} from '../services/nowPlaying';
import {
  claimAudioChannel,
  getActiveAudioChannel,
  getAudioClaimGeneration,
  registerAudioChannel,
  releaseAudioChannel,
} from '../services/audioCoordinator';
import { syncListeningLiveActivity } from '../services/widgetBridge';
import {
  getActiveTimedLineIndex,
  getDefaultAcousticMargins,
  getTimedLineSeekPositionMs,
  splitClassicIntoTimedLines,
  type TimedClassicLine,
} from '../utils/syncedClassicReader';
import {
  MOKUGYO_TEMPO_OPTIONS,
  getMokugyoTempoLabel,
  getScriptureUiStrings,
  type MokugyoTempoId,
} from '../utils/meditationScriptures';
import { getBundledMokugyoTempoAsset } from '../utils/meditationScriptureAssets';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { ZenIcon } from '../components/ZenIcon';
import { ListeningPosterModal } from '../components/ListeningPosterModal';
import {
  getLatestResumableEntry,
  getLocalizedZenAmbientLabel,
  getResumePercent,
  pushRecentClassicId,
  toggleFavoriteClassicId,
  upsertResumeMap,
  ZEN_AMBIENT_MODES,
  type ClassicResumeEntry,
  type ZenAmbientMode,
} from '../utils/listeningState';
import {
  EMPTY_AB_LOOP,
  LISTENING_PLAYBACK_RATES,
  advanceAbLoop,
  computeRelativeSeekMs,
  formatVerseQuoteCopy,
  localizeListeningInteractionCopy,
  pickSerendipityClassic,
  sanitizeListeningRate,
  shouldWrapAbLoop,
  type AbLoopState,
  type ListeningPlaybackRate,
} from '../utils/listeningInteractions';
import { tx, txf } from '../i18n/uiPhrasebook';

const EMPTY_SYNCED_SET: ReadonlySet<string> = new Set();

// Static JSON with complete cleaned full texts for all 1,200 classics (100% offline in binary)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const CLASSICS_1200_TEXTS = require('../data/classics1200Texts.json') as Record<string, string>;

const ALLOW_CELLULAR_KEY = 'guowu_classics_sync_allow_cellular_v1';
const RESUME_MAP_KEY = 'guowu_classics_resume_map_v1';
const FAVORITES_KEY = 'guowu_classics_favorites_v1';
const RECENT_KEY = 'guowu_classics_recent_v1';
const AMBIENT_MODE_KEY = 'guowu_classics_ambient_mode_v1';
const WOODEN_FISH_KEY = '@guowu_listening_wooden_fish_v1';
const WOODEN_FISH_TEMPO_KEY = '@guowu_listening_wooden_fish_tempo_v1';
const SINGLE_LOOP_KEY = '@guowu_listening_single_loop_v1';
const LISTENING_RATE_KEY = '@guowu_listening_rate_v1';
const SYNC_OFFSET_MAP_KEY = '@guowu_listening_sync_offset_v1';
const READER_FONT_SCALE_KEY = '@guowu_listening_reader_font_scale_v1';
const READER_FONT_SCALES = [0.85, 1, 1.15, 1.3, 1.45] as const;

type ListeningMokugyoTempo = Exclude<MokugyoTempoId, 'off'>;
const LISTENING_MOKUGYO_TEMPOS = MOKUGYO_TEMPO_OPTIONS.filter(
  (o): o is (typeof MOKUGYO_TEMPO_OPTIONS)[number] & { id: ListeningMokugyoTempo } => o.id !== 'off'
);

const ZEN_AMBIENT_ASSETS: Record<Exclude<ZenAmbientMode, 'none'>, any> = {
  rain: require('../../assets/sounds/rain.mp3'),
  ocean: require('../../assets/sounds/ocean.mp3'),
  birds: require('../../assets/sounds/birds.mp3'),
  insects: require('../../assets/sounds/insects.mp3'),
  wooden_fish: require('../../assets/sounds/wooden_fish.mp3'),
  temple_bell: require('../../assets/sounds/temple_bell.mp3'),
};

const CORE_BUDDHIST_IDS = [
  'diamond_sutra',
  'heart_sutra',
  'dabei_zhou',
  'amitabha_sutra',
  'pumenpin',
  'ear_organ_sutra',
  'puxian_xingyuan',
  'xinxin_ming',
  'zhengdao_ge',
  'amitabha_chant',
  'guanyin_chant',
] as const;

const CORE_DAOIST_IDS = [
  'daode_jing',
  'qingjing_jing',
  'zhuangzi_xiaoyaoyou',
  'cantongqi_classic',
  'taishang_ganying',
  'yinfu_jing',
  'xinyin_miaojing',
] as const;

const FEATURED_CLASSIC_IDS = [
  'diamond_sutra',
  'heart_sutra',
  'daode_jing',
  'qingjing_jing',
  'dabei_zhou',
  'amitabha_sutra',
  'pumenpin',
  'bud_tanjing_02',
  'bud_tanjing_01',
  'zhuangzi_xiaoyaoyou',
  'cantongqi_classic',
  'ear_organ_sutra',
  'puxian_xingyuan',
  'taishang_ganying',
  'yinfu_jing',
  'xinxin_ming',
  'zhengdao_ge',
  'med_suwen_01',
  'conf_fourbooks_01',
  'conf_lunyu_01',
  'amitabha_chant',
  'guanyin_chant',
] as const;

const SPOTLIGHT_CARDS: ReadonlyArray<{ id: string; shortTitle: string; tag: string }> = [
  { id: 'diamond_sutra', shortTitle: '金刚经', tag: '佛门必听' },
  { id: 'heart_sutra', shortTitle: '心经', tag: '每日定心' },
  { id: 'daode_jing', shortTitle: '道德经', tag: '道家总纲' },
  { id: 'qingjing_jing', shortTitle: '常清静经', tag: '清心止念' },
  { id: 'dabei_zhou', shortTitle: '大悲咒', tag: '慈悲护持' },
  { id: 'bud_tanjing_02', shortTitle: '六祖坛经', tag: '禅宗心法' },
];

const HOT_SEARCH_CHIPS = [
  { query: '金刚经', zhHant: '金剛經' },
  { query: '心经', zhHant: '心經' },
  { query: '道德经', zhHant: '道德經' },
  { query: '清静经', zhHant: '清靜經' },
  { query: '大悲咒', zhHant: '大悲咒' },
  { query: '坛经', zhHant: '壇經' },
  { query: '庄子', zhHant: '莊子' },
  { query: '黄帝内经', zhHant: '黃帝內經' },
] as const;

const SEARCH_ALIASES: Record<string, string> = {
  diamond_sutra: '金刚经 佛说金刚经 般若',
  heart_sutra: '心经 般若心经 观自在',
  daode_jing: '道德经 老子 道德家 五千言',
  qingjing_jing: '清静经 清净经 老君清静经',
  dabei_zhou: '大悲咒 观音咒 观世音',
  amitabha_sutra: '阿弥陀经 弥陀经 净土',
  pumenpin: '普门品 法华经 观音经',
  ear_organ_sutra: '楞严经 耳根圆通',
  puxian_xingyuan: '华严经 普贤行愿',
  zhuangzi_xiaoyaoyou: '庄子 逍遥游 南华经',
  cantongqi_classic: '参同契 周易参同契 丹经',
  bud_tanjing_01: '六祖坛经 坛经 惠能 禅宗',
  bud_tanjing_02: '六祖坛经 坛经 般若 惠能',
  med_suwen_01: '黄帝内经 素问 养生',
  conf_fourbooks_01: '大学 四书 儒家',
  conf_lunyu_01: '论语 孔子 四书',
  bud3_chanhui_01: '梁皇宝忏 慈悲道场忏法',
  bud3_chanhui_11: '水忏 慈悲三昧水忏',
  bud3_gongke_02: '十小咒 早课 如意宝轮王',
  bud3_gongke_23: '了凡四训 改命 袁了凡',
  bud3_chan_01: '景德传灯录 五灯会元 禅宗',
  bud3_zong_01: '摩诃止观 天台 智者大师',
  bud3_pali_01: '清净道论 南传 巴利',
  bud3_mi_01: '大日经 金刚顶经 密教',
  bud3_chanhui_31: '入菩萨行论 寂天',
  dao3_shangqing_01: '黄庭经 黄庭内景玉经',
  dao3_quanzhen_21: '坐忘论 司马承祯',
  dao3_quanzhen_33: '无根树 张三丰',
  dao3_neidan_53: '太乙金华宗旨 金华宗旨',
  dao3_keyi_11: '五斗经 北斗经 南斗经',
  dao3_keyi_16: '玉枢经 玉枢宝经 雷祖',
  dao3_keyi_30: '宝诰 三清宝诰 诸真宝诰',
  dao3_yangsheng_26: '八段锦 六字诀 导引',
};

function normalizeSearchQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/清净/g, '清静')
    .replace(/道德家/g, '道德经')
    .replace(/金剛/g, '金刚')
    .replace(/經/g, '经')
    .replace(/壇/g, '坛')
    .replace(/莊/g, '庄')
    .replace(/黃/g, '黄')
    .replace(/內/g, '内')
    .replace(/參/g, '参')
    .replace(/論/g, '论')
    .replace(/語/g, '语')
    .replace(/彌/g, '弥')
    .replace(/門/g, '门')
    .replace(/嚴/g, '严')
    .replace(/華/g, '华')
    .replace(/靜/g, '静')
    .replace(/淨/g, '静')
    .replace(/詩/g, '诗')
    .replace(/詞/g, '词');
}

const CORE_BUDDHIST_SET = new Set<string>(CORE_BUDDHIST_IDS);
const CORE_BUDDHIST_ORDER = new Map<string, number>(
  CORE_BUDDHIST_IDS.map((id, idx) => [id, idx])
);
const CORE_DAOIST_SET = new Set<string>(CORE_DAOIST_IDS);
const CORE_DAOIST_ORDER = new Map<string, number>(
  CORE_DAOIST_IDS.map((id, idx) => [id, idx])
);
const FEATURED_SET = new Set<string>(FEATURED_CLASSIC_IDS);
const FEATURED_ORDER = new Map<string, number>(
  FEATURED_CLASSIC_IDS.map((id, idx) => [id, idx])
);
const CATALOG_BY_ID = new Map<string, ClassicCatalogEntry>(
  CLASSICS_950_CATALOG.map((item) => [item.id, item])
);

type FilterTab =
  | 'featured'
  | 'hot'
  | 'favorites'
  | 'recent'
  | 'all'
  | 'buddhist'
  | 'daoist'
  | 'yijing'
  | 'confucian'
  | 'medical'
  | 'shijing_weijin'
  | 'tang_poetry'
  | 'song_guwen'
  | 'guides'
  | 'bedtime'
  | 'offline_ready';

const SLEEP_MINUTES = [0, 15, 30, 60] as const;
const extractClassicItemId = (item: ClassicCatalogEntry) => item.id;

const VALID_CLASSIC_PILLARS: ReadonlySet<ClassicPillarId> = new Set([
  'core',
  'buddhist',
  'daoist',
  'yijing',
  'confucian',
  'medical',
  'shijing_weijin',
  'tang_poetry',
  'song_guwen',
  'zen_night',
]);

function normalizeIntlPillar(pillar: string): ClassicPillarId {
  const mapped = pillar === 'tcm' ? 'medical' : pillar;
  return VALID_CLASSIC_PILLARS.has(mapped as ClassicPillarId)
    ? (mapped as ClassicPillarId)
    : 'core';
}

export const BedtimeListeningScreen: React.FC = React.memo(() => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const { colors, language, isDarkMode } = useApp();
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const intlLang = useMemo(() => normalizeIntlAudioLang(language), [language]);
  const intlUi = useMemo(() => getIntlListeningUiCopy(language), [language]);
  const interactionCopy = useMemo(() => localizeListeningInteractionCopy(language), [language]);
  const mokugyoActiveTextColor = isDarkMode ? '#FBBF24' : '#B45309';

  const [filter, setFilter] = useState<FilterTab>(isZh ? 'featured' : 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [intlTracks, setIntlTracks] = useState<IntlClassicTrack[]>([]);
  const [intlTexts, setIntlTexts] = useState<Record<string, string>>({});
  const [selectedItem, setSelectedItem] = useState<ClassicCatalogEntry>(
    () => CATALOG_BY_ID.get('heart_sutra') || CLASSICS_950_CATALOG[0]
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayingRef = useRef(false);
  const [loadingPct, setLoadingPct] = useState<number | null>(null);
  const [rate, setRate] = useState<ListeningPlaybackRate>(1.0);
  const [abLoop, setAbLoop] = useState<AbLoopState>(EMPTY_AB_LOOP);
  const [quoteCopiedToast, setQuoteCopiedToast] = useState<string | null>(null);
  const [sleepMin, setSleepMin] = useState<number>(30);
  const [sleepRemSec, setSleepRemSec] = useState<number | null>(null);
  const [ambientMode, setAmbientMode] = useState<ZenAmbientMode>('none');
  const [woodenFishOn, setWoodenFishOn] = useState(false);
  const [woodenFishTempo, setWoodenFishTempo] = useState<ListeningMokugyoTempo>('normal');
  const [singleLoop, setSingleLoop] = useState<boolean>(true);
  const [syncOffsetMap, setSyncOffsetMap] = useState<Record<string, number>>(() => Object.create(null));
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [showSyncPanel, setShowSyncPanel] = useState(false);
  const [readerModalVisible, setReaderModalVisible] = useState(false);
  const [readerFontScale, setReaderFontScale] = useState<number>(1);
  const [readerAutoFollowPaused, setReaderAutoFollowPaused] = useState(false);
  const [posterModalVisible, setPosterModalVisible] = useState(false);
  const [heatCounts, setHeatCounts] = useState<Record<string, number>>({});
  const [heatTodayCounts, setHeatTodayCounts] = useState<Record<string, number>>({});
  const [totalGlobalPlays, setTotalGlobalPlays] = useState<number>(0);
  const [resumeMap, setResumeMap] = useState<Record<string, ClassicResumeEntry>>({});
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [remoteTracks, setRemoteTracks] = useState<DynamicClassicEntry[]>([]);
  const [remoteTexts, setRemoteTexts] = useState<Record<string, string>>({});
  const [revokedIds, setRevokedIds] = useState<string[]>(() => [...DEFAULT_REVOKED_CLASSIC_IDS]);
  const [checkingRegistry, setCheckingRegistry] = useState(false);

  const [allowCellular, setAllowCellular] = useState(false);
  const [syncPaused, setSyncPaused] = useState(false);
  const [syncedFilenames, setSyncedFilenames] = useState<Set<string>>(() => new Set());
  const [syncSnap, setSyncSnap] = useState<ClassicsSyncSnapshot>({
    phase: 'idle',
    networkType: 'wifi',
    bundledCount: BUNDLED_CLASSICS_COUNT,
    bundledBytes: Math.round(BUNDLED_CLASSICS_MB * 1048576),
    cloudTotal: CLOUD_CLASSICS_COUNT,
    cloudDownloaded: 0,
    cloudBytes: 0,
  });

  const mainSoundRef = useRef<Audio.Sound | null>(null);
  const ambientSoundRef = useRef<Audio.Sound | null>(null);
  const ambientIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ambientGenRef = useRef(0);
  const ambientModeRef = useRef<ZenAmbientMode>('none');
  const woodenFishOnRef = useRef(false);
  woodenFishOnRef.current = woodenFishOn;
  const woodenFishTempoRef = useRef<ListeningMokugyoTempo>('normal');
  woodenFishTempoRef.current = woodenFishTempo;
  const singleLoopRef = useRef<boolean>(true);
  singleLoopRef.current = singleLoop;
  const abLoopRef = useRef<AbLoopState>(EMPTY_AB_LOOP);
  abLoopRef.current = abLoop;
  const lastAbSeekAtRef = useRef<number>(0);
  const quoteToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncOffsetMapRef = useRef<Record<string, number>>(Object.create(null));
  syncOffsetMapRef.current = syncOffsetMap;
  const woodenFishSoundRef = useRef<Audio.Sound | null>(null);
  const woodenFishIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const woodenFishGenRef = useRef(0);
  const ambientVolumeScaleRef = useRef<number>(1);
  const sleepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const syncAbortRef = useRef(false);
  const readerScrollRef = useRef<ScrollView | null>(null);
  const readerSeekBarWidthRef = useRef(0);
  const lineYMapRef = useRef<Record<number, number>>({});
  const lastScrolledLineRef = useRef<number>(-1);
  const readerAutoFollowPausedRef = useRef(false);
  readerAutoFollowPausedRef.current = readerAutoFollowPaused;
  const filteredItemsRef = useRef<ClassicCatalogEntry[]>([]);
  const resumeMapRef = useRef<Record<string, ClassicResumeEntry>>({});
  const lastResumeSaveAtRef = useRef<number>(0);
  const activePlayMetaRef = useRef<{ id: string; posMs: number; durMs: number } | null>(null);
  const revokedIdsRef = useRef<Set<string>>(new Set(DEFAULT_REVOKED_CLASSIC_IDS));
  const playRequestIdRef = useRef(0);
  const lastUiPosUpdateRef = useRef(0);
  const lastNowPlayingRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });
  const intlTextsRef = useRef<Record<string, string>>({});
  intlTextsRef.current = intlTexts;
  const remoteTextsRef = useRef<Record<string, string>>({});
  remoteTextsRef.current = remoteTexts;
  const isZhRef = useRef<boolean>(isZh);
  isZhRef.current = isZh;
  const isHantRef = useRef<boolean>(isHant);
  isHantRef.current = isHant;
  const languageRef = useRef<string>(language);
  languageRef.current = language;
  const togglePlayPauseRef = useRef<() => Promise<void>>(async () => {});
  const togglingPlayPauseRef = useRef(false);
  const stepTrackRef = useRef<(dir: 1 | -1) => void>(() => {});
  const interruptListeningRef = useRef<() => Promise<void>>(async () => {});
  const refreshingSyncRef = useRef(false);
  const lastSyncFlagsRefreshRef = useRef(0);
  const posterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reopenReaderAfterPosterRef = useRef(false);
  const sharingAudioRef = useRef(false);
  const mountedRef = useRef(true);
  const rateRef = useRef<ListeningPlaybackRate>(rate);
  rateRef.current = rate;
  const sleepMinRef = useRef<number>(sleepMin);
  sleepMinRef.current = sleepMin;
  const checkingRegistryRef = useRef(false);

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const intlTrackById = useMemo(
    () => new Map(intlTracks.map((t) => [t.id, t])),
    [intlTracks]
  );

  const toIntlCatalogEntry = useCallback(
    (t: IntlClassicTrack): DynamicClassicEntry => ({
      id: t.id,
      pillar: normalizeIntlPillar(t.pillar),
      subType: t.subType === 'scripture' ? 'scripture' : 'classic',
      titleZh: t.title,
      titleEn: t.title,
      subtitleZh: t.subtitle,
      subtitleEn: t.subtitle,
      authorZh: t.author,
      filename: t.filename,
      bytes: t.bytes,
      durationSec: t.durationSec,
      sha256: t.sha256 || '0'.repeat(64),
      bundled: false,
      releaseTag: INTL_RELEASE_TAG,
      mirrorUrls: [t.cloudUrl],
      isFreeForever: true,
    }),
    []
  );

  const intlCatalogEntries = useMemo<DynamicClassicEntry[]>(
    () => intlTracks.map(toIntlCatalogEntry),
    [intlTracks, toIntlCatalogEntry]
  );

  const allClassics = useMemo(
    () => (isZh ? mergeDynamicClassics(CLASSICS_950_CATALOG, remoteTracks, revokedIds) : intlCatalogEntries),
    [intlCatalogEntries, isZh, remoteTracks, revokedIds]
  );
  const catalogById = useMemo(
    () => new Map(allClassics.map((c) => [c.id, c])),
    [allClassics]
  );
  const allClassicsRef = useRef<DynamicClassicEntry[]>(allClassics);
  allClassicsRef.current = allClassics;

  const timedLines = useMemo<TimedClassicLine[]>(() => {
    const raw =
      (!isZh && intlTexts[selectedItem.id]) ||
      remoteTexts[selectedItem.id] ||
      CLASSICS_1200_TEXTS[selectedItem.id] ||
      selectedItem.subtitleZh ||
      '';
    return splitClassicIntoTimedLines(raw, isZh ? selectedItem.id : undefined);
  }, [intlTexts, isZh, remoteTexts, selectedItem.id, selectedItem.subtitleZh]);

  const currentSyncOffsetMs = Object.prototype.hasOwnProperty.call(syncOffsetMap, selectedItem.id)
    ? syncOffsetMap[selectedItem.id]
    : 0;

  const activeLineIndex = useMemo(() => {
    const dur = durationMs > 0 ? durationMs : selectedItem.durationSec * 1000;
    const margins = getDefaultAcousticMargins(dur, isZh ? selectedItem.id : undefined);
    return getActiveTimedLineIndex(timedLines, positionMs, dur, {
      ...margins,
      syncOffsetMs: currentSyncOffsetMs,
    });
  }, [timedLines, positionMs, durationMs, selectedItem.durationSec, selectedItem.id, isZh, currentSyncOffsetMs]);

  // Smooth auto-scroll synced reader to keep spoken sentence centered inside the modal
  useEffect(() => {
    if (!readerModalVisible) {
      lastScrolledLineRef.current = -1;
      if (readerAutoFollowPausedRef.current) {
        readerAutoFollowPausedRef.current = false;
        setReaderAutoFollowPaused(false);
      }
      return;
    }
    if (readerAutoFollowPaused || readerAutoFollowPausedRef.current) return;
    if (!isPlaying && lastScrolledLineRef.current === activeLineIndex) return;
    lastScrolledLineRef.current = activeLineIndex;
    const y = lineYMapRef.current[activeLineIndex];
    if (typeof y === 'number' && readerScrollRef.current) {
      readerScrollRef.current.scrollTo({
        y: Math.max(0, y - 120),
        animated: true,
      });
    }
  }, [activeLineIndex, isPlaying, readerModalVisible, readerAutoFollowPaused]);

  const openPosterSafely = useCallback(() => {
    if (posterTimerRef.current) {
      clearTimeout(posterTimerRef.current);
      posterTimerRef.current = null;
    }
    if (readerModalVisible) {
      // Never stack a second RN <Modal> over an open Reader <Modal> on iOS UIKit
      reopenReaderAfterPosterRef.current = true;
      setReaderModalVisible(false);
      posterTimerRef.current = setTimeout(() => {
        posterTimerRef.current = null;
        if (mountedRef.current) setPosterModalVisible(true);
      }, 320);
      return;
    }
    setPosterModalVisible(true);
  }, [readerModalVisible]);

  const closePosterSafely = useCallback(() => {
    if (posterTimerRef.current) {
      clearTimeout(posterTimerRef.current);
      posterTimerRef.current = null;
    }
    setPosterModalVisible(false);
    if (reopenReaderAfterPosterRef.current) {
      reopenReaderAfterPosterRef.current = false;
      posterTimerRef.current = setTimeout(() => {
        posterTimerRef.current = null;
        if (mountedRef.current) setReaderModalVisible(true);
      }, 320);
    }
  }, []);

  const isPosterVisible = posterModalVisible && !readerModalVisible;

  const handleShareClassicAudio = useCallback(
    async (item: ClassicCatalogEntry) => {
      if (sharingAudioRef.current) return;
      sharingAudioRef.current = true;
      void Haptics.selectionAsync().catch(() => {});
      try {
        if (!isZh) {
          const intlMatch = intlTrackById.get(item.id);
          if (intlMatch) {
            await shareIntlClassicAudio(intlMatch);
            return;
          }
        }
        const bundledAsset = getBundledClassicAsset(item.filename) ?? undefined;
        await shareOfflineClassicAudio(
          item.subType === 'scripture' ? 'scripture' : 'guide',
          item.filename,
          bundledAsset,
          `${item.titleZh}.m4a`
        );
      } finally {
        sharingAudioRef.current = false;
      }
    },
    [intlTrackById, isZh]
  );

  const refreshSyncedFlags = useCallback(async (force = false) => {
    if (!isZhRef.current) {
      try {
        const intlSet = await getIntlDownloadedFilenameSet();
        setSyncedFilenames(intlSet);
      } catch {
        // Ignore cache scan failure
      }
      return;
    }
    if (refreshingSyncRef.current) return;
    const now = Date.now();
    if (!force && now - lastSyncFlagsRefreshRef.current < 3000) return;
    refreshingSyncRef.current = true;
    lastSyncFlagsRefreshRef.current = now;
    try {
      const catalog = allClassicsRef.current;
      const next = await getDownloadedClassicFilenameSet(catalog);
      setSyncedFilenames((prev) => (prev.size === next.size && !force ? prev : next));
      const summary = computeClassicsSyncSummaryFromSet(catalog, next);
      setSyncSnap((prev) => ({ ...prev, ...summary }));
    } catch {
      // Ignore cache scan failure
    } finally {
      refreshingSyncRef.current = false;
    }
  }, []);

  const triggerSyncCycle = useCallback(
    async (cellularAllowed: boolean) => {
      if (!isZh) return;
      syncAbortRef.current = false;
      setSyncPaused(false);
      await startBackgroundClassicsSync({
        allowCellular: cellularAllowed,
        shouldAbort: () => syncAbortRef.current,
        catalog: allClassicsRef.current,
        onUpdate: (snap) => {
          setSyncSnap(snap);
          if (snap.cloudDownloaded % 20 === 0 || snap.phase === 'completed') {
            void refreshSyncedFlags(false);
          }
        },
      });
      await refreshSyncedFlags(true);
    },
    [isZh, refreshSyncedFlags]
  );

  const persistResumePosition = useCallback(
    (id: string, posMs: number, durMs: number, immediate = false) => {
      const now = Date.now();
      if (!immediate && now - lastResumeSaveAtRef.current < 5000) return;
      lastResumeSaveAtRef.current = now;
      const next = upsertResumeMap(resumeMapRef.current, {
        id,
        positionMs: posMs,
        durationMs: durMs,
        updatedAt: now,
      });
      resumeMapRef.current = next;
      setResumeMap(next);
      void AsyncStorage.setItem(RESUME_MAP_KEY, JSON.stringify(next)).catch(() => {});
    },
    []
  );

  const toggleFavorite = useCallback((id: string) => {
    void Haptics.selectionAsync().catch(() => {});
    setFavoriteIds((prev) => {
      const next = toggleFavoriteClassicId(prev, id);
      void AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const applyRevokedCleanup = useCallback((ids: readonly string[]) => {
    const revokedSet = new Set(ids);
    if (revokedSet.size === 0) return;
    revokedIdsRef.current = revokedSet;
    setRevokedIds([...revokedSet]);
    void purgeRevokedOfflineClassics(ids);

    setFavoriteIds((prev) => {
      const next = prev.filter((id) => !revokedSet.has(id));
      if (next.length !== prev.length) {
        void AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next)).catch(() => {});
      }
      return next;
    });

    setRecentIds((prev) => {
      const next = prev.filter((id) => !revokedSet.has(id));
      if (next.length !== prev.length) {
        void AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
      }
      return next;
    });

    const curResume = resumeMapRef.current;
    if (Object.keys(curResume).some((k) => revokedSet.has(k))) {
      const cleaned: Record<string, ClassicResumeEntry> = Object.create(null);
      for (const [k, v] of Object.entries(curResume)) {
        if (!revokedSet.has(k)) cleaned[k] = v;
      }
      resumeMapRef.current = cleaned;
      setResumeMap(cleaned);
      void AsyncStorage.setItem(RESUME_MAP_KEY, JSON.stringify(cleaned)).catch(() => {});
    }
  }, []);

  const checkRemoteRegistryUpdates = useCallback(
    async (cellularOverride?: boolean) => {
      if (!isZh) return;
      if (checkingRegistryRef.current) return;
      checkingRegistryRef.current = true;
      setCheckingRegistry(true);
      try {
        const res = await syncRemoteClassicsRegistry();
        applyRevokedCleanup(res.revokedIds);
        setRemoteTracks(res.tracks);
        if (Object.keys(res.texts).length > 0) {
          setRemoteTexts((prev) => ({ ...prev, ...res.texts }));
        }
        allClassicsRef.current = mergeDynamicClassics(CLASSICS_950_CATALOG, res.tracks, res.revokedIds);
        await refreshSyncedFlags(true);
      } catch {
        // Offline or network hiccup: fall through to local sync/cache status check
      } finally {
        checkingRegistryRef.current = false;
        setCheckingRegistry(false);
        void triggerSyncCycle(cellularOverride ?? allowCellular);
      }
    },
    [allowCellular, applyRevokedCleanup, isZh, refreshSyncedFlags, triggerSyncCycle]
  );

  useEffect(() => {
    let mounted = true;
    mountedRef.current = true;
    if (!isZh) {
      setFilter('all');
      void loadIntlClassicsForLanguage(intlLang)
        .then(async (loaded) => {
          if (!mounted) return;
          setIntlTracks(loaded.tracks);
          setIntlTexts(loaded.texts);
          const dlSet = await getIntlDownloadedFilenameSet();
          if (!mounted) return;
          setSyncedFilenames(dlSet);
          const firstId = loaded.tracks[0]?.id;
          if (firstId) {
            const firstEntry = loaded.tracks.find((t) => t.id === selectedItem.id) || loaded.tracks[0];
            if (firstEntry) {
              setSelectedItem(toIntlCatalogEntry(firstEntry));
            }
          }
        })
        .catch(() => {});
    } else {
      setFilter('featured');
    }
    void refreshSyncedFlags(true);
    if (isZh) {
      applyRevokedCleanup(DEFAULT_REVOKED_CLASSIC_IDS);
      void fetchClassicsHeatSnapshot()
        .then((snap) => {
          if (!mounted) return;
          setHeatCounts(snap.counts);
          setHeatTodayCounts(snap.todayCounts);
          setTotalGlobalPlays(snap.totalPlays);
        })
        .catch(() => {});
      void loadCachedRemoteClassics()
        .then((cached) => {
          if (!mounted) return;
          applyRevokedCleanup(cached.revokedIds);
          if (cached.tracks.length === 0) return;
          setRemoteTracks(cached.tracks);
          setRemoteTexts((prev) => ({ ...prev, ...cached.texts }));
          allClassicsRef.current = mergeDynamicClassics(CLASSICS_950_CATALOG, cached.tracks, cached.revokedIds);
          void refreshSyncedFlags(true);
        })
        .catch(() => {});
    }
    AsyncStorage.multiGet([
      ALLOW_CELLULAR_KEY,
      RESUME_MAP_KEY,
      FAVORITES_KEY,
      RECENT_KEY,
      AMBIENT_MODE_KEY,
      WOODEN_FISH_KEY,
      WOODEN_FISH_TEMPO_KEY,
      SINGLE_LOOP_KEY,
      LISTENING_RATE_KEY,
      SYNC_OFFSET_MAP_KEY,
      READER_FONT_SCALE_KEY,
    ])
      .then((entries) => {
        if (!mounted) return;
        const map = new Map(entries);
        const allowed = map.get(ALLOW_CELLULAR_KEY) === '1';
        setAllowCellular(allowed);

        const rawResume = map.get(RESUME_MAP_KEY);
        if (rawResume) {
          try {
            const parsed = JSON.parse(rawResume) as Record<string, ClassicResumeEntry>;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              const filtered: Record<string, ClassicResumeEntry> = Object.create(null);
              for (const [k, v] of Object.entries(parsed)) {
                if (
                  !revokedIdsRef.current.has(k) &&
                  v &&
                  typeof v === 'object' &&
                  !Array.isArray(v) &&
                  typeof v.positionMs === 'number' &&
                  Number.isFinite(v.positionMs) &&
                  v.positionMs >= 0 &&
                  typeof v.durationMs === 'number' &&
                  Number.isFinite(v.durationMs) &&
                  v.durationMs >= 0
                ) {
                  filtered[k] = {
                    id: typeof v.id === 'string' && v.id ? v.id : k,
                    positionMs: v.positionMs,
                    durationMs: v.durationMs,
                    updatedAt:
                      typeof v.updatedAt === 'number' && Number.isFinite(v.updatedAt)
                        ? v.updatedAt
                        : Date.now(),
                  };
                }
              }
              resumeMapRef.current = filtered;
              setResumeMap(filtered);
            }
          } catch {
            // Ignore corrupt cache
          }
        }

        const rawFav = map.get(FAVORITES_KEY);
        if (rawFav) {
          try {
            const parsed = JSON.parse(rawFav) as string[];
            if (Array.isArray(parsed)) {
              setFavoriteIds(parsed.filter((id) => !revokedIdsRef.current.has(id)));
            }
          } catch {
            // Ignore corrupt cache
          }
        }

        const rawRecent = map.get(RECENT_KEY);
        if (rawRecent) {
          try {
            const parsed = JSON.parse(rawRecent) as string[];
            if (Array.isArray(parsed)) {
              setRecentIds(parsed.filter((id) => !revokedIdsRef.current.has(id)));
            }
          } catch {
            // Ignore corrupt cache
          }
        }

        const savedAmb = map.get(AMBIENT_MODE_KEY) as ZenAmbientMode | null;
        const savedWf = map.get(WOODEN_FISH_KEY) === '1';
        const savedTempo = map.get(WOODEN_FISH_TEMPO_KEY) as ListeningMokugyoTempo | null;
        if (savedTempo && LISTENING_MOKUGYO_TEMPOS.some((o) => o.id === savedTempo)) {
          setWoodenFishTempo(savedTempo);
          woodenFishTempoRef.current = savedTempo;
        }
        const savedLoop = map.get(SINGLE_LOOP_KEY);
        if (savedLoop === '0') {
          setSingleLoop(false);
          singleLoopRef.current = false;
        } else if (savedLoop === '1') {
          setSingleLoop(true);
          singleLoopRef.current = true;
        }
        const savedRateRaw = map.get(LISTENING_RATE_KEY);
        if (savedRateRaw) {
          const parsedRate = sanitizeListeningRate(savedRateRaw);
          setRate(parsedRate);
          rateRef.current = parsedRate;
        }
        const rawSyncMap = map.get(SYNC_OFFSET_MAP_KEY);
        if (rawSyncMap) {
          try {
            const parsed = JSON.parse(rawSyncMap) as Record<string, unknown>;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              const cleaned: Record<string, number> = Object.create(null);
              for (const [k, v] of Object.entries(parsed)) {
                if (typeof v === 'number' && Number.isFinite(v)) {
                  cleaned[k] = Math.max(-15000, Math.min(15000, Math.round(v)));
                }
              }
              syncOffsetMapRef.current = cleaned;
              setSyncOffsetMap(cleaned);
            }
          } catch {
            // Ignore corrupt cache
          }
        }
        const rawFontScale = map.get(READER_FONT_SCALE_KEY);
        if (rawFontScale) {
          const parsedScale = Number.parseFloat(rawFontScale);
          if (Number.isFinite(parsedScale) && parsedScale >= 0.85 && parsedScale <= 1.45) {
            setReaderFontScale(parsedScale);
          }
        }
        if (savedAmb === 'wooden_fish') {
          setAmbientMode('none');
          ambientModeRef.current = 'none';
          setWoodenFishOn(true);
          woodenFishOnRef.current = true;
        } else {
          if (savedAmb && ZEN_AMBIENT_MODES.some((m) => m.id === savedAmb)) {
            setAmbientMode(savedAmb);
            ambientModeRef.current = savedAmb;
          }
          if (savedWf) {
            setWoodenFishOn(true);
            woodenFishOnRef.current = true;
          }
        }

        if (isZh) {
          void checkRemoteRegistryUpdates(allowed);
        }
      })
      .catch(() => {
        if (mounted && isZh) {
          void triggerSyncCycle(false);
        }
      });

    return () => {
      mounted = false;
      mountedRef.current = false;
      syncAbortRef.current = true;
      cancelActiveBackgroundClassicsSync();
      if (posterTimerRef.current) {
        clearTimeout(posterTimerRef.current);
        posterTimerRef.current = null;
      }
      if (quoteToastTimerRef.current) {
        clearTimeout(quoteToastTimerRef.current);
        quoteToastTimerRef.current = null;
      }
      const meta = activePlayMetaRef.current;
      if (meta) {
        persistResumePosition(meta.id, meta.posMs, meta.durMs, true);
      }
      void stopAll();
    };
  }, [intlLang, isZh]);

  const stopAmbient = async (): Promise<number> => {
    const gen = ++ambientGenRef.current;
    if (ambientIntervalRef.current) {
      clearInterval(ambientIntervalRef.current);
      ambientIntervalRef.current = null;
    }
    const amb = ambientSoundRef.current;
    ambientSoundRef.current = null;
    if (!amb) return gen;
    try {
      await amb.stopAsync().catch(() => {});
      await amb.unloadAsync().catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
    return gen;
  };

  const stopMain = async (opts?: { skipClearNowPlaying?: boolean }) => {
    const meta = activePlayMetaRef.current;
    if (meta) {
      persistResumePosition(meta.id, meta.posMs, meta.durMs, true);
      activePlayMetaRef.current = null;
    }
    if (sleepIntervalRef.current) {
      clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }
    if (mountedRef.current) {
      setSleepRemSec(null);
    }
    const s = mainSoundRef.current;
    mainSoundRef.current = null;
    isPlayingRef.current = false;
    if (mountedRef.current) {
      setIsPlaying(false);
      setPositionMs(0);
      setDurationMs(0);
    }
    lastScrolledLineRef.current = -1;
    lastNowPlayingRef.current = { key: '', at: 0 };
    if (!opts?.skipClearNowPlaying) {
      void clearNowPlayingInfo();
      releaseAudioChannel('listening');
    }
    void syncListeningLiveActivity({
      active: false,
      trackTitle: '',
      currentLine: '',
      nextLine: '',
      startTimeMs: 0,
      endTimeMs: 0,
      isPlaying: false,
      language: languageRef.current,
    });
    if (!s) return;
    try {
      s.setOnPlaybackStatusUpdate(null);
      await s.stopAsync().catch(() => {});
      await s.unloadAsync().catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
  };

  const stopWoodenFish = async (): Promise<number> => {
    const gen = ++woodenFishGenRef.current;
    if (woodenFishIntervalRef.current) {
      clearInterval(woodenFishIntervalRef.current);
      woodenFishIntervalRef.current = null;
    }
    const wf = woodenFishSoundRef.current;
    woodenFishSoundRef.current = null;
    if (!wf) return gen;
    try {
      await wf.stopAsync().catch(() => {});
      await wf.unloadAsync().catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
    return gen;
  };

  const startWoodenFish = async () => {
    const myGen = await stopWoodenFish();
    if (woodenFishGenRef.current !== myGen) return;
    if (!isPlayingRef.current || !woodenFishOnRef.current) return;
    if (getActiveAudioChannel() !== 'listening') return;
    const tempoOpt =
      LISTENING_MOKUGYO_TEMPOS.find((o) => o.id === woodenFishTempoRef.current) ||
      LISTENING_MOKUGYO_TEMPOS[2];
    const bundledLoop = getBundledMokugyoTempoAsset(tempoOpt.id);
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      if (bundledLoop != null) {
        const { sound } = await Audio.Sound.createAsync(bundledLoop, {
          isLooping: true,
          volume: 0.22 * ambientVolumeScaleRef.current,
          shouldPlay: true,
        });
        if (woodenFishGenRef.current !== myGen || !isPlayingRef.current || !woodenFishOnRef.current || !mountedRef.current) {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        if (getActiveAudioChannel() !== 'listening') {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        woodenFishSoundRef.current = sound;
      } else {
        const { sound } = await Audio.Sound.createAsync(ZEN_AMBIENT_ASSETS.wooden_fish, {
          isLooping: false,
          volume: 0.18 * ambientVolumeScaleRef.current,
          shouldPlay: true,
        });
        if (woodenFishGenRef.current !== myGen || !isPlayingRef.current || !woodenFishOnRef.current || !mountedRef.current) {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        if (getActiveAudioChannel() !== 'listening') {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        woodenFishSoundRef.current = sound;
        const beatMs = Math.max(350, Math.round(60000 / Math.max(30, tempoOpt.bpm || 100)));
        if (woodenFishIntervalRef.current) {
          clearInterval(woodenFishIntervalRef.current);
          woodenFishIntervalRef.current = null;
        }
        woodenFishIntervalRef.current = setInterval(() => {
          const s = woodenFishSoundRef.current;
          if (!s || !isPlayingRef.current || !woodenFishOnRef.current || getActiveAudioChannel() !== 'listening') return;
          void s
            .setVolumeAsync(0.18 * ambientVolumeScaleRef.current)
            .then(() => s.replayAsync())
            .catch(() => {});
        }, beatMs);
      }
    } catch {
      if (mountedRef.current) {
        setWoodenFishOn(false);
      }
      woodenFishOnRef.current = false;
    }
  };

  const selectWoodenFishTempo = async (nextTempo: MokugyoTempoId) => {
    void Haptics.selectionAsync().catch(() => {});
    if (nextTempo === 'off') {
      woodenFishOnRef.current = false;
      setWoodenFishOn(false);
      void AsyncStorage.setItem(WOODEN_FISH_KEY, '0').catch(() => {});
      await stopWoodenFish();
      return;
    }
    woodenFishTempoRef.current = nextTempo;
    setWoodenFishTempo(nextTempo);
    woodenFishOnRef.current = true;
    setWoodenFishOn(true);
    void AsyncStorage.setItem(WOODEN_FISH_TEMPO_KEY, nextTempo).catch(() => {});
    void AsyncStorage.setItem(WOODEN_FISH_KEY, '1').catch(() => {});
    if (isPlayingRef.current && getActiveAudioChannel() === 'listening') {
      ambientVolumeScaleRef.current = 1;
      await startWoodenFish();
    }
  };

  const toggleSingleLoop = async () => {
    void Haptics.selectionAsync().catch(() => {});
    const next = !singleLoopRef.current;
    singleLoopRef.current = next;
    setSingleLoop(next);
    void AsyncStorage.setItem(SINGLE_LOOP_KEY, next ? '1' : '0').catch(() => {});
    if (mainSoundRef.current) {
      await mainSoundRef.current.setIsLoopingAsync(next).catch(() => {});
    }
  };

  const handleRelativeSeek = async (deltaMs: number) => {
    void Haptics.selectionAsync().catch(() => {});
    const targetDur = effectiveDurMs > 0 ? effectiveDurMs : selectedItem.durationSec * 1000;
    const nextPos = computeRelativeSeekMs(positionMs, deltaMs, targetDur);
    setPositionMs(nextPos);
    lastUiPosUpdateRef.current = nextPos;
    if (mainSoundRef.current) {
      await mainSoundRef.current.setPositionAsync(nextPos).catch(() => {});
    }
  };

  const handleCycleAbLoop = () => {
    void Haptics.selectionAsync().catch(() => {});
    const targetDur = effectiveDurMs > 0 ? effectiveDurMs : selectedItem.durationSec * 1000;
    const next = advanceAbLoop(abLoopRef.current, positionMs, targetDur);
    abLoopRef.current = next;
    setAbLoop(next);
  };

  const handleSerendipityPick = () => {
    const picked = pickSerendipityClassic(allClassicsRef.current, new Date(), selectedItem.id);
    if (!picked) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    void playItem(picked, undefined, true);
  };

  const handleCopyVerseLine = async (line: TimedClassicLine) => {
    if (line.isEditorial) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const titleStr = isZh ? selectedItem.titleZh : selectedItem.titleEn;
    const formatted = formatVerseQuoteCopy(line.text, titleStr, isZh);
    await Clipboard.setStringAsync(formatted).catch(() => {});
    if (!mountedRef.current) return;
    setQuoteCopiedToast(interactionCopy.verseCopiedToast);
    if (quoteToastTimerRef.current) {
      clearTimeout(quoteToastTimerRef.current);
    }
    quoteToastTimerRef.current = setTimeout(() => {
      quoteToastTimerRef.current = null;
      if (mountedRef.current) setQuoteCopiedToast(null);
    }, 2200);
  };

  const adjustSyncOffset = (deltaMs: number | 'reset') => {
    void Haptics.selectionAsync().catch(() => {});
    const trackId = selectedItem.id;
    const prevMap = syncOffsetMapRef.current;
    const prevVal = Object.prototype.hasOwnProperty.call(prevMap, trackId) ? prevMap[trackId] : 0;
    const nextVal =
      deltaMs === 'reset' ? 0 : Math.max(-15000, Math.min(15000, prevVal + deltaMs));
    const nextMap: Record<string, number> = Object.assign(Object.create(null), prevMap);
    if (nextVal === 0) {
      delete nextMap[trackId];
    } else {
      nextMap[trackId] = nextVal;
    }
    syncOffsetMapRef.current = nextMap;
    setSyncOffsetMap(nextMap);
    void AsyncStorage.setItem(SYNC_OFFSET_MAP_KEY, JSON.stringify(nextMap)).catch(() => {});
  };

  const adjustReaderFontScale = (delta: -1 | 1) => {
    void Haptics.selectionAsync().catch(() => {});
    setReaderFontScale((prev) => {
      let currentIdx = READER_FONT_SCALES.findIndex((s) => Math.abs(s - prev) < 0.05);
      if (currentIdx < 0) currentIdx = 1;
      const nextIdx = Math.max(0, Math.min(READER_FONT_SCALES.length - 1, currentIdx + delta));
      const nextVal = READER_FONT_SCALES[nextIdx];
      void AsyncStorage.setItem(READER_FONT_SCALE_KEY, String(nextVal)).catch(() => {});
      return nextVal;
    });
  };

  const scrollToActiveLineNow = () => {
    void Haptics.selectionAsync().catch(() => {});
    readerAutoFollowPausedRef.current = false;
    setReaderAutoFollowPaused(false);
    lastScrolledLineRef.current = activeLineIndex;
    const y = lineYMapRef.current[activeLineIndex];
    if (typeof y === 'number' && readerScrollRef.current) {
      readerScrollRef.current.scrollTo({
        y: Math.max(0, y - 120),
        animated: true,
      });
    }
  };

  const toggleWoodenFish = async () => {
    void Haptics.selectionAsync().catch(() => {});
    const next = !woodenFishOnRef.current;
    woodenFishOnRef.current = next;
    setWoodenFishOn(next);
    void AsyncStorage.setItem(WOODEN_FISH_KEY, next ? '1' : '0').catch(() => {});
    if (next && isPlayingRef.current && getActiveAudioChannel() === 'listening') {
      ambientVolumeScaleRef.current = 1;
      await startWoodenFish();
    } else {
      await stopWoodenFish();
    }
  };

  const syncAccompanimentWithPlayback = async (playing: boolean) => {
    if (!playing || getActiveAudioChannel() !== 'listening') {
      await Promise.all([stopAmbient(), stopWoodenFish()]);
      return;
    }
    if (ambientModeRef.current !== 'none' && !ambientSoundRef.current) {
      await startAmbientEffect(ambientModeRef.current);
    }
    if (woodenFishOnRef.current && !woodenFishSoundRef.current) {
      await startWoodenFish();
    }
  };

  const stopAll = async (opts?: { skipClearNowPlaying?: boolean }) => {
    playRequestIdRef.current += 1;
    isPlayingRef.current = false;
    await Promise.all([stopMain(opts), stopAmbient(), stopWoodenFish()]);
  };

  const startAmbientEffect = async (mode: ZenAmbientMode) => {
    const myGen = await stopAmbient();
    if (ambientGenRef.current !== myGen) return;
    if (mode === 'none' || !isPlayingRef.current) return;
    if (getActiveAudioChannel() !== 'listening') return;

    const cfg = ZEN_AMBIENT_MODES.find((m) => m.id === mode);
    if (!cfg || cfg.kind === 'none') return;

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      const asset = ZEN_AMBIENT_ASSETS[mode];
      const targetVol = cfg.volume * ambientVolumeScaleRef.current;
      if (cfg.kind === 'loop') {
        const { sound } = await Audio.Sound.createAsync(asset, {
          isLooping: true,
          volume: targetVol,
          shouldPlay: true,
        });
        if (ambientGenRef.current !== myGen || !isPlayingRef.current || ambientModeRef.current !== mode || !mountedRef.current) {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        if (getActiveAudioChannel() !== 'listening') {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        ambientSoundRef.current = sound;
      } else {
        const { sound } = await Audio.Sound.createAsync(asset, {
          isLooping: false,
          volume: targetVol,
          shouldPlay: true,
        });
        if (ambientGenRef.current !== myGen || !isPlayingRef.current || ambientModeRef.current !== mode || !mountedRef.current) {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        if (getActiveAudioChannel() !== 'listening') {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        ambientSoundRef.current = sound;
        const intervalMs = cfg.intervalMs || 2200;
        if (ambientIntervalRef.current) {
          clearInterval(ambientIntervalRef.current);
          ambientIntervalRef.current = null;
        }
        ambientIntervalRef.current = setInterval(() => {
          const s = ambientSoundRef.current;
          if (!s || !isPlayingRef.current || ambientModeRef.current !== mode || getActiveAudioChannel() !== 'listening') return;
          void s
            .setVolumeAsync(cfg.volume * ambientVolumeScaleRef.current)
            .then(() => s.replayAsync())
            .catch(() => {});
        }, intervalMs);
      }
    } catch {
      if (mountedRef.current) {
        setAmbientMode('none');
      }
      ambientModeRef.current = 'none';
    }
  };

  const selectAmbientMode = async (mode: ZenAmbientMode) => {
    if (mode === 'wooden_fish') {
      await toggleWoodenFish();
      return;
    }
    void Haptics.selectionAsync().catch(() => {});
    const prevMode = ambientModeRef.current;
    const nextMode = prevMode === mode && mode !== 'none' ? 'none' : mode;
    setAmbientMode(nextMode);
    ambientModeRef.current = nextMode;
    ambientVolumeScaleRef.current = 1;
    void AsyncStorage.setItem(AMBIENT_MODE_KEY, nextMode).catch(() => {});
    if (nextMode !== 'none' && isPlayingRef.current && getActiveAudioChannel() === 'listening') {
      await startAmbientEffect(nextMode);
    } else {
      await stopAmbient();
    }
  };

  const startSleepTimer = (minutes: number) => {
    if (sleepIntervalRef.current) {
      clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }
    setSleepMin(minutes);
    ambientVolumeScaleRef.current = 1;
    if (minutes <= 0) {
      setSleepRemSec(null);
      return;
    }
    const endAt = Date.now() + minutes * 60 * 1000;
    setSleepRemSec(minutes * 60);
    sleepIntervalRef.current = setInterval(() => {
      if (!mountedRef.current) {
        if (sleepIntervalRef.current) {
          clearInterval(sleepIntervalRef.current);
          sleepIntervalRef.current = null;
        }
        return;
      }
      const rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSleepRemSec(rem);
      if (rem > 0 && rem <= 10) {
        const ratio = Math.max(0.04, rem / 10);
        ambientVolumeScaleRef.current = ratio;
        if (mainSoundRef.current) {
          void mainSoundRef.current.setVolumeAsync(ratio).catch(() => {});
        }
        if (ambientSoundRef.current) {
          const cfg = ZEN_AMBIENT_MODES.find((m) => m.id === ambientModeRef.current);
          const baseVol = cfg?.volume || 0.22;
          void ambientSoundRef.current.setVolumeAsync(baseVol * ratio).catch(() => {});
        }
        if (woodenFishSoundRef.current) {
          void woodenFishSoundRef.current.setVolumeAsync(0.18 * ratio).catch(() => {});
        }
      }
      if (rem <= 0) {
        if (sleepIntervalRef.current) {
          clearInterval(sleepIntervalRef.current);
          sleepIntervalRef.current = null;
        }
        setSleepMin(0);
        setSleepRemSec(null);
        void stopAll();
      }
    }, 1000);
  };

  const countsByFilter = useMemo(() => {
    let featured = 0;
    let bedtime = 0;
    let buddhist = 0;
    let daoist = 0;
    let yijing = 0;
    let confucian = 0;
    let medical = 0;
    let shijing_weijin = 0;
    let tang_poetry = 0;
    let song_guwen = 0;
    let guides = 0;
    let offlineReady = 0;

    for (const item of allClassics) {
      if (FEATURED_SET.has(item.id)) featured += 1;
      if (item.bundled || syncedFilenames.has(item.filename)) offlineReady += 1;
      if (item.subType === 'bedtime') bedtime += 1;
      if (item.subType === 'guide') guides += 1;
      if (item.pillar === 'buddhist' || CORE_BUDDHIST_SET.has(item.id)) buddhist += 1;
      if (item.pillar === 'daoist' || CORE_DAOIST_SET.has(item.id)) daoist += 1;
      if (item.pillar === 'yijing') yijing += 1;
      else if (item.pillar === 'confucian') confucian += 1;
      else if (item.pillar === 'medical') medical += 1;
      else if (item.pillar === 'shijing_weijin') shijing_weijin += 1;
      else if (item.pillar === 'tang_poetry') tang_poetry += 1;
      else if (item.pillar === 'song_guwen') song_guwen += 1;
    }
    return {
      featured,
      all: allClassics.length,
      buddhist,
      daoist,
      yijing,
      confucian,
      medical,
      shijing_weijin,
      tang_poetry,
      song_guwen,
      guides,
      bedtime,
      offline_ready: offlineReady,
    };
  }, [allClassics, syncedFilenames]);

  const effectiveSyncedForFilter = filter === 'offline_ready' ? syncedFilenames : EMPTY_SYNCED_SET;

  const filteredItems = useMemo(() => {
    const q = normalizeSearchQuery(searchQuery);
    const isGlobalSearch = q.length > 0 && (filter === 'featured' || filter === 'all');
    const favoriteOrder = new Map<string, number>(favoriteIds.map((id, idx) => [id, idx]));
    const recentOrder = new Map<string, number>(recentIds.map((id, idx) => [id, idx]));

    const matchesCategory = (item: ClassicCatalogEntry) => {
      if (isGlobalSearch || filter === 'all' || filter === 'hot') return true;
      if (filter === 'featured') return FEATURED_SET.has(item.id);
      if (filter === 'favorites') return favoriteOrder.has(item.id);
      if (filter === 'recent') return recentOrder.has(item.id);
      if (filter === 'offline_ready') return item.bundled || effectiveSyncedForFilter.has(item.filename);
      if (filter === 'bedtime') return item.subType === 'bedtime';
      if (filter === 'guides') return item.subType === 'guide';
      if (filter === 'buddhist') return item.pillar === 'buddhist' || CORE_BUDDHIST_SET.has(item.id);
      if (filter === 'daoist') return item.pillar === 'daoist' || CORE_DAOIST_SET.has(item.id);
      return item.pillar === filter;
    };

    const scoreMatch = (item: ClassicCatalogEntry): number => {
      if (!q) {
        if (filter === 'favorites') {
          return 10000 - (favoriteOrder.get(item.id) ?? 999);
        }
        if (filter === 'recent') {
          return 10000 - (recentOrder.get(item.id) ?? 999);
        }
        if (filter === 'hot') {
          const plays = heatCounts[item.id] || 0;
          const featIdx = FEATURED_ORDER.get(item.id);
          return plays * 100000 + (featIdx !== undefined ? 10000 - featIdx : item.bundled ? 50 : 0);
        }
        if (filter === 'featured') {
          return 10000 - (FEATURED_ORDER.get(item.id) ?? 999);
        }
        if (filter === 'buddhist') {
          const coreIdx = CORE_BUDDHIST_ORDER.get(item.id);
          return coreIdx !== undefined ? 10000 - coreIdx : 0;
        }
        if (filter === 'daoist') {
          const coreIdx = CORE_DAOIST_ORDER.get(item.id);
          return coreIdx !== undefined ? 10000 - coreIdx : 0;
        }
        if (filter === 'all') {
          const featIdx = FEATURED_ORDER.get(item.id);
          return featIdx !== undefined ? 10000 - featIdx : 0;
        }
        return item.bundled ? 10 : 0;
      }

      const alias = (SEARCH_ALIASES[item.id] || '').toLowerCase();
      const title = item.titleZh.toLowerCase();
      const author = item.authorZh.toLowerCase();
      const sub = item.subtitleZh.toLowerCase();
      const en = item.titleEn.toLowerCase();

      const aliasExact = alias.split(/\s+/).some((tok) => tok === q);
      const aliasHit = alias.includes(q);
      const titleHit = title.includes(q);
      const authorHit = author.includes(q);
      const subHit = sub.includes(q);
      const enHit = en.includes(q);

      if (!aliasHit && !titleHit && !authorHit && !subHit && !enHit) return -1;

      let score = 1;
      const featIdx = FEATURED_ORDER.get(item.id);
      if (aliasExact) score += 2000;
      else if (aliasHit) score += 1200;
      if (titleHit) score += 600;
      if (item.subType === 'scripture' || item.subType === 'classic') score += 150;
      if (featIdx !== undefined) score += 800 - featIdx * 10;
      if (authorHit) score += 80;
      if (subHit || enHit) score += 30;
      if (item.bundled) score += 20;
      return score;
    };

    const scored: Array<{ item: ClassicCatalogEntry; score: number }> = [];
    for (const item of allClassics) {
      if (!matchesCategory(item)) continue;
      const score = scoreMatch(item);
      if (score < 0) continue;
      scored.push({ item, score });
    }

    if (
      q ||
      filter === 'featured' ||
      filter === 'hot' ||
      filter === 'favorites' ||
      filter === 'recent' ||
      filter === 'all' ||
      filter === 'buddhist' ||
      filter === 'daoist'
    ) {
      scored.sort((a, b) => b.score - a.score);
    }

    const list = scored.map((s) => s.item);
    filteredItemsRef.current = list;
    return list;
  }, [allClassics, effectiveSyncedForFilter, favoriteIds, filter, heatCounts, recentIds, searchQuery]);

  const playItem = async (item: ClassicCatalogEntry, seekRatio?: number, fromStart = false) => {
    const reqId = ++playRequestIdRef.current;
    const stillOwner = await claimAudioChannel('listening');
    if (!stillOwner) return;
    const claimGen = getAudioClaimGeneration();
    if (!mountedRef.current) {
      releaseAudioChannel('listening', claimGen);
      return;
    }
    if (reqId !== playRequestIdRef.current) {
      releaseAudioChannel('listening', claimGen);
      return;
    }
    setSelectedItem(item);
    abLoopRef.current = EMPTY_AB_LOOP;
    setAbLoop(EMPTY_AB_LOOP);
    lineYMapRef.current = Object.create(null);
    lastScrolledLineRef.current = -1;
    readerAutoFollowPausedRef.current = false;
    setReaderAutoFollowPaused(false);
    lastUiPosUpdateRef.current = -1000;
    lastNowPlayingRef.current = { key: '', at: 0 };
    setRecentIds((prev) => {
      const next = pushRecentClassicId(prev, item.id);
      void AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    if (isZh) {
      setHeatCounts((prev) => ({
        ...prev,
        [item.id]: (Object.prototype.hasOwnProperty.call(prev, item.id) ? prev[item.id] : 0) + 1,
      }));
      setHeatTodayCounts((prev) => ({
        ...prev,
        [item.id]: (Object.prototype.hasOwnProperty.call(prev, item.id) ? prev[item.id] : 0) + 1,
      }));
      setTotalGlobalPlays((prev) => prev + 1);
      void recordClassicPlayHeat(item.id)
        .then((res) => {
          if (!mountedRef.current) return;
          setHeatCounts((prev) => ({
            ...prev,
            [item.id]: Math.max(
              Object.prototype.hasOwnProperty.call(prev, item.id) ? prev[item.id] : 0,
              res.plays
            ),
          }));
          setHeatTodayCounts((prev) => ({
            ...prev,
            [item.id]: Math.max(
              Object.prototype.hasOwnProperty.call(prev, item.id) ? prev[item.id] : 0,
              res.todayPlays
            ),
          }));
        })
        .catch(() => {});
    }
    await Promise.all([stopMain({ skipClearNowPlaying: true }), syncAccompanimentWithPlayback(false)]);
    if (reqId !== playRequestIdRef.current) {
      releaseAudioChannel('listening', claimGen);
      return;
    }
    setLoadingPct(5);
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      if (reqId !== playRequestIdRef.current) {
        releaseAudioChannel('listening', claimGen);
        if (mountedRef.current) setLoadingPct(null);
        return;
      }

      let source: AVPlaybackSource | null = null;
      let cachedSourceKind: 'intl' | 'cloud' | null = null;
      let matchedIntlTrack: IntlClassicTrack | undefined;
      const bundled = getBundledClassicAsset(item.filename);
      const intlCandidate = !isZh ? intlTrackById.get(item.id) : undefined;
      if (bundled !== null && isZh) {
        source = bundled;
      } else if (intlCandidate) {
        matchedIntlTrack = intlCandidate;
        const downloadedIntl = await getOrDownloadIntlClassicUri(matchedIntlTrack, (pct) => {
          if (reqId === playRequestIdRef.current && mountedRef.current) setLoadingPct(pct);
        });
        if (reqId !== playRequestIdRef.current) {
          releaseAudioChannel('listening', claimGen);
          if (mountedRef.current) setLoadingPct(null);
          return;
        }
        if (downloadedIntl) {
          source = { uri: downloadedIntl };
          cachedSourceKind = 'intl';
          if (mountedRef.current) {
            setSyncedFilenames((prev) => {
              const next = new Set(prev);
              next.add(item.filename);
              return next;
            });
          }
        }
      } else {
        const syncedUri = await getCloudClassicLocalUri(item.filename);
        if (reqId !== playRequestIdRef.current) {
          releaseAudioChannel('listening', claimGen);
          if (mountedRef.current) setLoadingPct(null);
          return;
        }
        if (syncedUri) {
          source = { uri: syncedUri };
          cachedSourceKind = 'cloud';
        } else {
          const downloadedUri = await downloadSingleClassic(item, (pct) => {
            if (reqId === playRequestIdRef.current && mountedRef.current) setLoadingPct(pct);
          });
          if (reqId !== playRequestIdRef.current) {
            releaseAudioChannel('listening', claimGen);
            if (mountedRef.current) setLoadingPct(null);
            return;
          }
          if (downloadedUri) {
            source = { uri: downloadedUri };
            cachedSourceKind = 'cloud';
            if (mountedRef.current) {
              setSyncedFilenames((prev) => {
                const next = new Set(prev);
                next.add(item.filename);
                return next;
              });
            }
          }
        }
      }

      if (reqId !== playRequestIdRef.current) {
        releaseAudioChannel('listening', claimGen);
        if (mountedRef.current) setLoadingPct(null);
        return;
      }

      if (!source) {
        releaseAudioChannel('listening', claimGen);
        if (mountedRef.current) {
          setLoadingPct(null);
          Alert.alert(
            isHant ? '雲端拉取失敗' : isZh ? '云端拉取失败' : tx(language, "Stream Unavailable"),
            isHant
              ? '目前離線且此卷尚未同步到手機，請連接 Wi-Fi 或先聆聽 426 首已內置離線經典。'
              : isZh
              ? '当前离线且此卷尚未同步到手机，请连接 Wi-Fi 或先聆听 426 首已内置离线经典。'
              : tx(language, "Offline and this track is not cached yet.")
          );
        }
        return;
      }

      const estDurMs = item.durationSec > 0 ? item.durationSec * 1000 : 0;
      const itemTimingId = isZhRef.current ? item.id : undefined;
      const seekMargins = getDefaultAcousticMargins(estDurMs, itemTimingId);
      const trackSyncOffsetMs = Object.prototype.hasOwnProperty.call(
        syncOffsetMapRef.current,
        item.id
      )
        ? syncOffsetMapRef.current[item.id]
        : 0;
      const savedResume = !fromStart ? resumeMapRef.current[item.id] : undefined;
      const initialPosMs =
        typeof seekRatio === 'number' && seekRatio > 0 && estDurMs > 0
          ? getTimedLineSeekPositionMs(
              { index: 0, text: '', startRatio: seekRatio, endRatio: seekRatio },
              estDurMs,
              { ...seekMargins, syncOffsetMs: trackSyncOffsetMs }
            )
          : savedResume && savedResume.positionMs >= 5000
          ? savedResume.positionMs
          : 0;

      const createOptions = {
        shouldPlay: true,
        positionMillis: initialPosMs,
        rate: rateRef.current,
        shouldCorrectPitch: true,
        volume: 1.0,
        isLooping: singleLoopRef.current,
        progressUpdateIntervalMillis: 150,
      };
      let sound: Audio.Sound;
      try {
        ({ sound } = await Audio.Sound.createAsync(source, createOptions));
      } catch (createErr) {
        if (cachedSourceKind === null || !isLocalFileUri(source)) {
          throw createErr;
        }
        if (cachedSourceKind === 'intl' && matchedIntlTrack) {
          await evictCachedIntlClassic(matchedIntlTrack.filename);
        } else if (cachedSourceKind === 'cloud') {
          await evictCachedCloudClassic(item.filename);
        }
        if (mountedRef.current) {
          setSyncedFilenames((prev) => {
            if (!prev.has(item.filename)) return prev;
            const next = new Set(prev);
            next.delete(item.filename);
            return next;
          });
        }
        if (reqId !== playRequestIdRef.current || !mountedRef.current) {
          throw createErr;
        }
        const retryUri =
          cachedSourceKind === 'intl' && matchedIntlTrack
            ? await getOrDownloadIntlClassicUri(matchedIntlTrack, (pct) => {
                if (reqId === playRequestIdRef.current && mountedRef.current) setLoadingPct(pct);
              })
            : await downloadSingleClassic(item, (pct) => {
                if (reqId === playRequestIdRef.current && mountedRef.current) setLoadingPct(pct);
              });
        if (!retryUri || reqId !== playRequestIdRef.current || !mountedRef.current) {
          throw createErr;
        }
        ({ sound } = await Audio.Sound.createAsync({ uri: retryUri }, createOptions));
        if (mountedRef.current) {
          setSyncedFilenames((prev) => {
            const next = new Set(prev);
            next.add(item.filename);
            return next;
          });
        }
      }
      if (
        reqId !== playRequestIdRef.current || !mountedRef.current ||
        getAudioClaimGeneration() !== claimGen ||
        getActiveAudioChannel() !== 'listening'
      ) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        releaseAudioChannel('listening', claimGen);
        if (mountedRef.current) {
          setLoadingPct(null);
        }
        return;
      }
      mainSoundRef.current = sound;
      isPlayingRef.current = true;
      lastUiPosUpdateRef.current = initialPosMs;
      activePlayMetaRef.current = {
        id: item.id,
        posMs: initialPosMs,
        durMs: item.durationSec * 1000,
      };
      if (mountedRef.current) {
        setLoadingPct(null);
        setIsPlaying(true);
        setPositionMs(initialPosMs);
      }

      void syncAccompanimentWithPlayback(true);

      const rawClassicText =
        (!isZhRef.current && intlTextsRef.current[item.id]) ||
        remoteTextsRef.current[item.id] ||
        CLASSICS_1200_TEXTS[item.id] ||
        item.subtitleZh ||
        '';
      const itemLines = splitClassicIntoTimedLines(rawClassicText, itemTimingId);

      sound.setOnPlaybackStatusUpdate((status) => {
        if (reqId !== playRequestIdRef.current || !status.isLoaded) return;
        if (!mountedRef.current) return;
        const pos = status.positionMillis || 0;
        const dur = status.durationMillis || item.durationSec * 1000;
        const now = Date.now();
        if (
          status.isPlaying &&
          abLoopRef.current.aMs !== null &&
          shouldWrapAbLoop(abLoopRef.current, pos) &&
          now - lastAbSeekAtRef.current >= 400
        ) {
          lastAbSeekAtRef.current = now;
          const jumpTo = abLoopRef.current.aMs;
          lastUiPosUpdateRef.current = jumpTo;
          setPositionMs(jumpTo);
          void sound.setPositionAsync(jumpTo).catch(() => {});
          return;
        }
        if (
          Math.abs(pos - lastUiPosUpdateRef.current) >= 150 ||
          status.didJustFinish ||
          !status.isPlaying
        ) {
          lastUiPosUpdateRef.current = pos;
          setPositionMs(pos);
          setDurationMs(dur);
        }
        isPlayingRef.current = status.isPlaying;
        setIsPlaying(status.isPlaying);
        if (
          !status.isPlaying &&
          !status.isBuffering &&
          (ambientSoundRef.current ||
            woodenFishSoundRef.current ||
            ambientIntervalRef.current ||
            woodenFishIntervalRef.current)
        ) {
          void syncAccompanimentWithPlayback(false);
        }
        activePlayMetaRef.current = { id: item.id, posMs: pos, durMs: dur };
        if (status.isPlaying) {
          persistResumePosition(item.id, pos, dur, false);
        }
        const liveMargins = getDefaultAcousticMargins(dur, itemTimingId);
        const liveOffset = Object.prototype.hasOwnProperty.call(syncOffsetMapRef.current, item.id)
          ? syncOffsetMapRef.current[item.id]
          : 0;
        const curLineIdx = getActiveTimedLineIndex(itemLines, pos, dur, {
          ...liveMargins,
          syncOffsetMs: liveOffset,
        });
        const currentLine = (
          itemLines[curLineIdx]?.text ||
          (isZhRef.current ? item.subtitleZh : item.subtitleEn) ||
          ''
        ).trim();
        const nextLine = (itemLines[curLineIdx + 1]?.text || '').trim();
        const trackTitle = isZhRef.current ? item.titleZh : item.titleEn;
        const npKey = `${item.id}|${status.isPlaying ? 1 : 0}|${curLineIdx}`;
        if (
          npKey !== lastNowPlayingRef.current.key ||
          now - lastNowPlayingRef.current.at >= 10000 ||
          status.didJustFinish
        ) {
          lastNowPlayingRef.current = { key: npKey, at: now };
          void updateNowPlayingInfo({
            title: trackTitle,
            artist: currentLine
              ? `♪ ${currentLine}`
              : isHantRef.current
              ? `過午不食 · ${allClassicsRef.current.length}集立體聲藏經閣`
              : isZhRef.current
              ? `过午不食 · ${allClassicsRef.current.length}集立体声藏经阁`
              : 'NoonFast Classics',
            durationSec: dur / 1000,
            elapsedSec: pos / 1000,
            isPlaying: status.isPlaying,
          });
          void syncListeningLiveActivity({
            active: true,
            trackTitle,
            currentLine: currentLine || trackTitle,
            nextLine,
            startTimeMs: now - pos,
            endTimeMs: now + Math.max(1000, dur - pos),
            isPlaying: status.isPlaying,
            language: languageRef.current,
          });
        }
        if (status.didJustFinish) {
          persistResumePosition(item.id, 0, dur, true);
          if (singleLoopRef.current) {
            if (status.isLoaded && !status.isPlaying) {
              void sound
                .setPositionAsync(0)
                .then(() => {
                  if (
                    reqId !== playRequestIdRef.current ||
                    !singleLoopRef.current ||
                    getActiveAudioChannel() !== 'listening' ||
                    mainSoundRef.current !== sound ||
                    !mountedRef.current
                  ) {
                    return;
                  }
                  return sound.playAsync();
                })
                .catch(() => {});
            }
          } else {
            const curList = filteredItemsRef.current.length > 0 ? filteredItemsRef.current : allClassicsRef.current;
            const curIdx = curList.findIndex((i) => i.id === item.id);
            const next = curList.length > 0 ? curList[(curIdx + 1 + curList.length) % curList.length] : undefined;
            if (next && next.id !== item.id && getActiveAudioChannel() === 'listening') {
              void playItem(next, undefined, true);
            } else {
              isPlayingRef.current = false;
              setIsPlaying(false);
              releaseAudioChannel('listening');
              void syncAccompanimentWithPlayback(false);
            }
          }
        }
      });

      if (sleepMinRef.current > 0 && !sleepIntervalRef.current) {
        startSleepTimer(sleepMinRef.current);
      }
    } catch {
      if (reqId === playRequestIdRef.current) {
        isPlayingRef.current = false;
        releaseAudioChannel('listening', claimGen);
        if (mountedRef.current) {
          setLoadingPct(null);
          setIsPlaying(false);
        }
        void syncAccompanimentWithPlayback(false);
      }
    }
  };

  const handleTapSentenceLine = async (line: TimedClassicLine) => {
    if (line.isEditorial) return;
    void Haptics.selectionAsync().catch(() => {});
    readerAutoFollowPausedRef.current = false;
    setReaderAutoFollowPaused(false);
    if (!mainSoundRef.current) {
      await playItem(selectedItem, line.startRatio);
      return;
    }
    let tapClaimGen: number | null = null;
    try {
      const status = await mainSoundRef.current.getStatusAsync();
      if (!status.isLoaded) {
        await playItem(selectedItem, line.startRatio);
        return;
      }
      const totalMs = status.durationMillis || durationMs || selectedItem.durationSec * 1000;
      const seekMargins = getDefaultAcousticMargins(totalMs, isZh ? selectedItem.id : undefined);
      const targetMs = getTimedLineSeekPositionMs(line, totalMs, {
        ...seekMargins,
        syncOffsetMs: currentSyncOffsetMs,
      });
      await mainSoundRef.current.setPositionAsync(targetMs);
      if (!mountedRef.current) return;
      setPositionMs(targetMs);
      if (!status.isPlaying) {
        if (!(await claimAudioChannel('listening'))) return;
        const claimGen = getAudioClaimGeneration();
        tapClaimGen = claimGen;
        const currentMain = mainSoundRef.current;
        if (!currentMain || !mountedRef.current) {
          releaseAudioChannel('listening', claimGen);
          return;
        }
        isPlayingRef.current = true;
        setIsPlaying(true);
        await currentMain.playAsync();
        if (
          !mountedRef.current ||
          getAudioClaimGeneration() !== claimGen ||
          getActiveAudioChannel() !== 'listening'
        ) {
          await currentMain.pauseAsync().catch(() => {});
          isPlayingRef.current = false;
          if (mountedRef.current) setIsPlaying(false);
          releaseAudioChannel('listening', claimGen);
          return;
        }
        await syncAccompanimentWithPlayback(true);
      }
    } catch {
      const canFallbackPlay =
        tapClaimGen === null
          ? getActiveAudioChannel() === null || getActiveAudioChannel() === 'listening'
          : getAudioClaimGeneration() === tapClaimGen;
      if (mountedRef.current && canFallbackPlay) {
        await playItem(selectedItem, line.startRatio);
      }
    }
  };

  const seekBySeconds = async (deltaSec: number) => {
    void Haptics.selectionAsync().catch(() => {});
    const sound = mainSoundRef.current;
    if (!sound) return;
    try {
      const status = await sound.getStatusAsync();
      if (!status.isLoaded || mainSoundRef.current !== sound) return;
      const dur = status.durationMillis || durationMs || selectedItem.durationSec * 1000;
      const cur = status.positionMillis ?? positionMs;
      const nextMs = Math.max(0, Math.min(Math.max(0, dur - 500), cur + deltaSec * 1000));
      if (mainSoundRef.current !== sound) return;
      await sound.setPositionAsync(nextMs);
      lastUiPosUpdateRef.current = nextMs;
      if (mountedRef.current) {
        setPositionMs(nextMs);
      }
    } catch {
      // Ignore seek errors when track is transitioning
    }
  };

  const handleSeekToRatio = async (rawRatio: number) => {
    const ratio = Math.max(0, Math.min(1, Number.isFinite(rawRatio) ? rawRatio : 0));
    const dur = durationMs > 0 ? durationMs : selectedItem.durationSec * 1000;
    if (!Number.isFinite(dur) || dur <= 0) return;
    void Haptics.selectionAsync().catch(() => {});
    const targetMs = Math.max(0, Math.min(Math.max(0, dur - 500), Math.round(dur * ratio)));
    readerAutoFollowPausedRef.current = false;
    setReaderAutoFollowPaused(false);
    lastScrolledLineRef.current = -1;
    const sound = mainSoundRef.current;
    if (sound) {
      try {
        await sound.setPositionAsync(targetMs);
        if (mainSoundRef.current !== sound) return;
        lastUiPosUpdateRef.current = targetMs;
        if (mountedRef.current) {
          setPositionMs(targetMs);
        }
        persistResumePosition(selectedItem.id, targetMs, dur, true);
      } catch {
        // Ignore transient seek errors
      }
    } else {
      void playItem(selectedItem, ratio, false);
    }
  };

  const stepTrack = (dir: 1 | -1) => {
    const list = filteredItemsRef.current.length > 0 ? filteredItemsRef.current : allClassicsRef.current;
    if (list.length === 0) return;
    const idx = list.findIndex((i) => i.id === selectedItem.id);
    const nextIdx = idx < 0 ? 0 : (idx + dir + list.length) % list.length;
    const next = list[nextIdx];
    if (next) void playItem(next);
  };

  const togglePlayPause = async () => {
    if (togglingPlayPauseRef.current) return;
    togglingPlayPauseRef.current = true;
    let resumeClaimGen: number | null = null;
    let wasPausing = false;
    try {
      if (!mainSoundRef.current) {
        await playItem(selectedItem);
        return;
      }
      const status = await mainSoundRef.current.getStatusAsync();
      if (!status.isLoaded) {
        await playItem(selectedItem);
        return;
      }
      if (status.isPlaying) {
        wasPausing = true;
        isPlayingRef.current = false;
        setIsPlaying(false);
        releaseAudioChannel('listening');
        const dur = status.durationMillis || durationMs || selectedItem.durationSec * 1000;
        persistResumePosition(selectedItem.id, status.positionMillis || positionMs, dur, true);
        await Promise.all([mainSoundRef.current.pauseAsync(), syncAccompanimentWithPlayback(false)]);
      } else {
        if (!(await claimAudioChannel('listening'))) return;
        const claimGen = getAudioClaimGeneration();
        resumeClaimGen = claimGen;
        if (!mountedRef.current) {
          releaseAudioChannel('listening', claimGen);
          return;
        }
        const currentMain = mainSoundRef.current;
        if (!currentMain) {
          releaseAudioChannel('listening', claimGen);
          return;
        }
        const dur = status.durationMillis || durationMs || selectedItem.durationSec * 1000;
        if (dur > 0 && (status.didJustFinish || (status.positionMillis ?? 0) >= dur - 350)) {
          await currentMain.setPositionAsync(0);
          if (mountedRef.current) setPositionMs(0);
        }
        isPlayingRef.current = true;
        setIsPlaying(true);
        await currentMain.playAsync();
        if (
          !mountedRef.current ||
          getAudioClaimGeneration() !== claimGen ||
          getActiveAudioChannel() !== 'listening'
        ) {
          await currentMain.pauseAsync().catch(() => {});
          isPlayingRef.current = false;
          if (mountedRef.current) setIsPlaying(false);
          releaseAudioChannel('listening', claimGen);
          return;
        }
        await syncAccompanimentWithPlayback(true);
      }
    } catch {
      if (wasPausing) {
        isPlayingRef.current = false;
        if (mountedRef.current) setIsPlaying(false);
        await syncAccompanimentWithPlayback(false).catch(() => {});
        return;
      }
      const canFallbackPlay =
        resumeClaimGen === null
          ? getActiveAudioChannel() === null || getActiveAudioChannel() === 'listening'
          : getAudioClaimGeneration() === resumeClaimGen;
      if (mountedRef.current && canFallbackPlay) {
        await playItem(selectedItem);
      }
    } finally {
      togglingPlayPauseRef.current = false;
    }
  };
  togglePlayPauseRef.current = togglePlayPause;
  stepTrackRef.current = stepTrack;
  interruptListeningRef.current = async () => {
    playRequestIdRef.current += 1;
    startSleepTimer(0);
    setLoadingPct(null);
    await stopAll({ skipClearNowPlaying: true });
  };

  useEffect(() => {
    return registerAudioChannel('listening', () => interruptListeningRef.current());
  }, []);

  useEffect(() => {
    const unsub = subscribeNowPlayingCommands((cmd) => {
      const active = getActiveAudioChannel();
      if (active && active !== 'listening') return;
      const s = mainSoundRef.current;
      if (!s) return;
      if (cmd === 'next') {
        stepTrackRef.current(1);
      } else if (cmd === 'previous') {
        stepTrackRef.current(-1);
      } else if (cmd === 'pause') {
        void s
          .getStatusAsync()
          .then((st) => {
            if (st.isLoaded && st.isPlaying) {
              void togglePlayPauseRef.current();
            }
          })
          .catch(() => {});
      } else if (cmd === 'play') {
        void s
          .getStatusAsync()
          .then((st) => {
            if (st.isLoaded && !st.isPlaying) {
              void togglePlayPauseRef.current();
            }
          })
          .catch(() => {});
      } else if (cmd === 'toggle') {
        void togglePlayPauseRef.current();
      }
    });
    return unsub;
  }, []);

  const formatMmSs = (ms: number) => {
    const s = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const formatDurationLabel = (sec: number) => {
    const safeSec = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
    if (safeSec >= 60) {
      const m = Math.floor(safeSec / 60);
      const s = safeSec % 60;
      if (!isZh) return s > 0 ? `${m}m ${s}s` : `${m}m`;
      if (isHant) return s > 0 ? `${m}分${s}秒` : `${m}分鐘`;
      return s > 0 ? `${m}分${s}秒` : `${m}分钟`;
    }
    return isZh ? `${safeSec}秒` : `${safeSec}s`;
  };

  const totalCatalogCount = allClassics.length;
  const activeCloudTotal = syncSnap.cloudTotal || CLOUD_CLASSICS_COUNT;

  const syncProgressPct =
    activeCloudTotal > 0
      ? Math.min(100, Math.round((syncSnap.cloudDownloaded / activeCloudTotal) * 100))
      : 100;

  const syncPhaseLabel = (() => {
    switch (syncSnap.phase) {
      case 'syncing':
        return isHant
          ? `Wi-Fi 後台同步中 (${syncSnap.cloudDownloaded}/${activeCloudTotal})…`
          : isZh
          ? `Wi-Fi 后台同步中 (${syncSnap.cloudDownloaded}/${activeCloudTotal})…`
          : txf(language, "Syncing ({0}/{1})…", syncSnap.cloudDownloaded, activeCloudTotal);
      case 'waiting_wifi':
        return isHant
          ? `流動網絡保護流量，已暫停雲端同步 (${syncSnap.cloudDownloaded}/${activeCloudTotal})`
          : isZh
          ? `移动网络保护流量，已暂停云端同步 (${syncSnap.cloudDownloaded}/${activeCloudTotal})`
          : tx(language, "Waiting for Wi-Fi");
      case 'offline':
        return isHant
          ? `目前離線：${BUNDLED_CLASSICS_COUNT} 首內置經典可零網暢聽`
          : isZh
          ? `当前离线：${BUNDLED_CLASSICS_COUNT} 首内置经典可零网畅听`
          : tx(language, "Offline");
      case 'completed':
        return isHant
          ? `🎉 全集 ${totalCatalogCount} 部已 100% 離線落盤！`
          : isZh
          ? `🎉 全集 ${totalCatalogCount} 部已 100% 离线落盘！`
          : txf(language, "All {0} synced!", totalCatalogCount);
      case 'paused':
        return isHant
          ? `同步已暫停 (${syncSnap.cloudDownloaded}/${activeCloudTotal})`
          : isZh
          ? `同步已暂停 (${syncSnap.cloudDownloaded}/${activeCloudTotal})`
          : tx(language, "Sync paused");
      default:
        return isHant
          ? `準備自動同步剩餘 ${activeCloudTotal} 首雲端經典`
          : isZh
          ? `准备自动同步剩余 ${activeCloudTotal} 首云端经典`
          : tx(language, "Ready to sync cloud vault");
    }
  })();

  const syncPillText =
    syncSnap.phase === 'completed'
      ? isHant ? `🎉 ${totalCatalogCount}全離線` : `🎉 ${totalCatalogCount}全离线`
      : isHant
      ? `📦 ${BUNDLED_CLASSICS_COUNT}離線 · ☁️ ${syncSnap.cloudDownloaded}/${activeCloudTotal}`
      : `📦 ${BUNDLED_CLASSICS_COUNT}离线 · ☁️ ${syncSnap.cloudDownloaded}/${activeCloudTotal}`;

  const FILTER_PILLS: Array<{ id: FilterTab; label: string }> = isHant
    ? [
        { id: 'featured', label: `⭐ 常用必聽 (${countsByFilter.featured})` },
        { id: 'hot', label: '🔥 熱度榜' },
        { id: 'favorites', label: `❤️ 收藏 (${favoriteIds.length})` },
        { id: 'recent', label: `🕒 最近 (${recentIds.length})` },
        { id: 'all', label: `全部 (${countsByFilter.all})` },
        { id: 'buddhist', label: `🪷 佛經 (${countsByFilter.buddhist})` },
        { id: 'daoist', label: `☯️ 道經 (${countsByFilter.daoist})` },
        { id: 'yijing', label: `☰ 周易 (${countsByFilter.yijing})` },
        { id: 'confucian', label: `📜 儒學 (${countsByFilter.confucian})` },
        { id: 'medical', label: `🌿 醫道 (${countsByFilter.medical})` },
        { id: 'shijing_weijin', label: `🎋 詩經魏晉 (${countsByFilter.shijing_weijin})` },
        { id: 'tang_poetry', label: `🏮 唐詩 (${countsByFilter.tang_poetry})` },
        { id: 'song_guwen', label: `✒️ 宋詞古文 (${countsByFilter.song_guwen})` },
        { id: 'guides', label: `📖 白話導讀 (${countsByFilter.guides})` },
        { id: 'bedtime', label: `🌌 枕邊夜話 (${countsByFilter.bedtime})` },
        { id: 'offline_ready', label: `📦 僅離線 (${countsByFilter.offline_ready})` },
      ]
    : isZh
    ? [
        { id: 'featured', label: `⭐ 常用必听 (${countsByFilter.featured})` },
        { id: 'hot', label: '🔥 热度榜' },
        { id: 'favorites', label: `❤️ 收藏 (${favoriteIds.length})` },
        { id: 'recent', label: `🕒 最近 (${recentIds.length})` },
        { id: 'all', label: `全部 (${countsByFilter.all})` },
        { id: 'buddhist', label: `🪷 佛经 (${countsByFilter.buddhist})` },
        { id: 'daoist', label: `☯️ 道经 (${countsByFilter.daoist})` },
        { id: 'yijing', label: `☰ 周易 (${countsByFilter.yijing})` },
        { id: 'confucian', label: `📜 儒学 (${countsByFilter.confucian})` },
        { id: 'medical', label: `🌿 医道 (${countsByFilter.medical})` },
        { id: 'shijing_weijin', label: `🎋 诗经魏晋 (${countsByFilter.shijing_weijin})` },
        { id: 'tang_poetry', label: `🏮 唐诗 (${countsByFilter.tang_poetry})` },
        { id: 'song_guwen', label: `✒️ 宋词古文 (${countsByFilter.song_guwen})` },
        { id: 'guides', label: `📖 白话导读 (${countsByFilter.guides})` },
        { id: 'bedtime', label: `🌌 枕边夜话 (${countsByFilter.bedtime})` },
        { id: 'offline_ready', label: `📦 仅离线 (${countsByFilter.offline_ready})` },
      ]
    : [
        { id: 'all', label: `🌍 ${intlUi.filterAll} (${countsByFilter.all})` },
        { id: 'buddhist', label: `🪷 ${intlUi.filterBuddhist} (${countsByFilter.buddhist})` },
        { id: 'daoist', label: `☯️ ${intlUi.filterDaoist} (${countsByFilter.daoist})` },
        { id: 'confucian', label: `📜 ${intlUi.filterConfucian} (${countsByFilter.confucian})` },
        { id: 'medical', label: `🌿 ${intlUi.filterMedical} (${countsByFilter.medical})` },
        { id: 'favorites', label: `★ (${favoriteIds.length})` },
        { id: 'offline_ready', label: `📦 ${intlUi.filterOffline} (${countsByFilter.offline_ready})` },
      ];

  const effectiveDurMs = durationMs > 0 ? durationMs : selectedItem.durationSec * 1000;
  const playbackProgressPct =
    effectiveDurMs > 0 ? Math.min(100, Math.round((positionMs / effectiveDurMs) * 100)) : 0;
  const liveLineText = timedLines[activeLineIndex]?.text || selectedItem.subtitleZh;
  const latestResume = useMemo(() => getLatestResumableEntry(resumeMap), [resumeMap]);
  const latestResumeEntry = latestResume ? catalogById.get(latestResume.id) || null : null;
  const activeAmbientConfig = useMemo(
    () => ZEN_AMBIENT_MODES.find((m) => m.id === ambientMode) || ZEN_AMBIENT_MODES[0],
    [ambientMode]
  );

  const listHeaderElement = (
    <View style={{ paddingTop: vs(8), paddingBottom: vs(6), gap: vs(8) }}>
      {latestResume && latestResumeEntry && !searchQuery.trim() && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: rl.isNarrowCover ? rs(5) : rs(8),
            paddingHorizontal: rs(11),
            paddingVertical: vs(8),
            borderRadius: rs(12),
            backgroundColor: safeHexAlpha(colors.primary, '14'),
            borderWidth: 1,
            borderColor: safeHexAlpha(colors.primary, '38'),
          }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? `繼續上次聽到：${latestResumeEntry.titleZh}` : isZh ? `继续上次听到：${latestResumeEntry.titleZh}` : `${intlUi.resumePrefix}: ${latestResumeEntry.titleEn}`}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              void playItem(latestResumeEntry);
            }}
            style={{ flex: 1 }}
          >
            <Text numberOfLines={1} style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.primary }}>
              {isHant
                ? `▶ 繼續上次聽到：${latestResumeEntry.titleZh}`
                : isZh
                ? `▶ 继续上次听到：${latestResumeEntry.titleZh}`
                : `▶ ${intlUi.resumePrefix}: ${latestResumeEntry.titleEn}`}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: fs(10.5), color: colors.textSecondary, marginTop: 1 }}>
              {isHant
                ? `已聽 ${formatMmSs(latestResume.positionMs)}（${getResumePercent(latestResume)}%）· 點擊斷點續播`
                : isZh
                ? `已听 ${formatMmSs(latestResume.positionMs)}（${getResumePercent(latestResume)}%）· 点击断点续播`
                : `${intlUi.listenedLabel} ${formatMmSs(latestResume.positionMs)} (${getResumePercent(latestResume)}%) · ${intlUi.tapToResumeHint}`}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '從頭聽' : isZh ? '从头听' : intlUi.restartBtn}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              void playItem(latestResumeEntry, undefined, true);
            }}
            style={{
              paddingHorizontal: rs(9),
              paddingVertical: vs(5),
              borderRadius: rs(8),
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary }}>
              {isHant ? '從頭聽' : isZh ? '从头听' : intlUi.restartBtn}
            </Text>
          </TouchableOpacity>
        </View>
      )}
      {isZh && !searchQuery.trim() && (filter === 'featured' || filter === 'all') ? (
        <View style={{ gap: vs(7) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.text }}>
              {isHant ? '⭐ 最常用 · 傳世經典（一鍵即播）' : '⭐ 最常用 · 传世经典（一键即播）'}
            </Text>
            <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.success || '#2E7D32' }}>
              {isHant ? '100% 永久免費' : '100% 永久免费'}
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: rs(8), paddingVertical: vs(2) }}
          >
            {SPOTLIGHT_CARDS.map((card) => {
              const entry = catalogById.get(card.id);
              if (!entry) return null;
              const isCurrent = selectedItem.id === entry.id;
              return (
                <TouchableOpacity
                  key={card.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isCurrent }}
                  accessibilityLabel={card.shortTitle}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void playItem(entry);
                  }}
                  activeOpacity={0.82}
                  style={{
                    width: rs(116),
                    padding: rs(10),
                    borderRadius: rs(14),
                    borderWidth: 1.5,
                    borderColor: isCurrent ? colors.primary : colors.border,
                    backgroundColor: isCurrent ? safeHexAlpha(colors.primary, '16') : colors.card,
                    gap: vs(4),
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View
                      style={{
                        paddingHorizontal: rs(6),
                        paddingVertical: 2,
                        borderRadius: rs(6),
                        backgroundColor: isCurrent ? colors.primary : safeHexAlpha(colors.primary, '18'),
                      }}
                    >
                      <Text
                        style={{
                          fontSize: fs(9.5),
                          fontWeight: '800',
                          color: isCurrent ? '#FFF' : colors.primary,
                        }}
                      >
                        {card.tag}
                      </Text>
                    </View>
                    <Text style={{ fontSize: fs(11), color: colors.primary, fontWeight: '800' }}>
                      {isCurrent && isPlaying ? '♪' : '▶'}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: fs(14),
                      fontWeight: '800',
                      color: isCurrent ? colors.primary : colors.text,
                      marginTop: 2,
                    }}
                  >
                    {card.shortTitle}
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: fs(10), color: colors.textSecondary }}>
                    {(() => {
                      const heatLabel = formatHeatCount(heatCounts[entry.id] || 0, isZh, isHant);
                      return heatLabel
                        ? `${formatDurationLabel(entry.durationSec)} · 🔥 ${heatLabel}`
                        : `📦 ${isHant ? '離線' : '离线'} · ${formatDurationLabel(entry.durationSec)}`;
                    })()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {filter === 'hot' && !searchQuery.trim() ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: rs(11),
            paddingVertical: vs(7),
            borderRadius: rs(10),
            backgroundColor: safeHexAlpha(colors.primary, '12'),
            borderWidth: 1,
            borderColor: safeHexAlpha(colors.primary, '36'),
          }}
        >
          <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary, flex: 1 }}>
            {isHant
              ? totalGlobalPlays > 0
                ? `🔥 全站累計共聽 ${totalGlobalPlays} 次 · 即時統計大家最愛聽的經典`
                : '🔥 即時熱度榜 · 每次點擊聆聽即自動累計全站人氣'
              : isZh
              ? totalGlobalPlays > 0
                ? `🔥 全站累计共听 ${totalGlobalPlays} 次 · 实时统计大家最爱听的经典`
                : '🔥 实时热度榜 · 每次点击聆听即自动累计全站人气'
              : txf(language, "🔥 Global Heat · {0} plays", totalGlobalPlays)}
          </Text>
        </View>
      ) : null}

      {searchQuery.trim().length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: rs(10),
            paddingVertical: vs(6),
            borderRadius: rs(10),
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary }}>
            {isHant
              ? `找到 ${filteredItems.length} 部相關經典`
              : isZh
              ? `找到 ${filteredItems.length} 部相关经典`
              : `${filteredItems.length} ${intlUi.foundResultsLabel}`}
          </Text>
          <View style={{ flexDirection: 'row', gap: rs(8), alignItems: 'center' }}>
            {filter !== 'all' && filter !== 'featured' && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? `在全部 ${totalCatalogCount} 部中搜尋` : isZh ? `在全部 ${totalCatalogCount} 部中搜索` : `${intlUi.searchAllLabel} (${totalCatalogCount})`}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setFilter('all');
                }}
              >
                <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                  {isHant ? `在全部 ${totalCatalogCount} 部中搜尋` : isZh ? `在全部 ${totalCatalogCount} 部中搜索` : `${intlUi.searchAllLabel} (${totalCatalogCount})`}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '重置' : intlUi.resetBtn}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setSearchQuery('');
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary }}>
                {isZh ? '重置' : intlUi.resetBtn}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  );

  const playItemRef = useRef(playItem);
  playItemRef.current = playItem;

  const flatListColumnWrapperStyle = useMemo(
    () => (rl.isDualColumn ? { gap: rl.hingeGutter } : undefined),
    [rl.isDualColumn, rl.hingeGutter]
  );

  const flatListContentStyle = useMemo(
    () => ({
      paddingLeft: Math.max(rl.horizontalPadding, insets.left),
      paddingRight: Math.max(rl.horizontalPadding, insets.right),
      paddingBottom: vs(18),
      maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
      width: '100%' as const,
      alignSelf: 'center' as const,
      gap: vs(7),
    }),
    [
      rl.horizontalPadding,
      rl.isDualColumn,
      rl.contentMaxWidth,
      rl.singleColumnMaxWidth,
      insets.left,
      insets.right,
    ]
  );

  const listEmptyElement = useMemo(
    () => (
      <View
        style={{
          paddingVertical: vs(32),
          alignItems: 'center',
          gap: vs(10),
        }}
      >
        <Text style={{ fontSize: fs(13.5), fontWeight: '700', color: colors.textSecondary, textAlign: 'center' }}>
          {searchQuery.trim().length > 0
            ? isHant
              ? `目前分類下未找到匹配 “${searchQuery}” 的經典`
              : isZh
              ? `当前分类下未找到匹配 “${searchQuery}” 的经典`
              : txf(language, "No tracks matching \"{0}\"", searchQuery)
            : filter === 'favorites'
            ? isHant
              ? '暫無收藏經典，輕點曲目右側 ☆ 即可收藏'
              : isZh
              ? '暂无收藏经典，轻点曲目右侧 ☆ 即可收藏'
              : tx(language, "No favorites yet — tap ☆ on any track")
            : filter === 'recent'
            ? isHant
              ? '暫無最近聆聽記錄'
              : isZh
              ? '暂无最近聆听记录'
              : tx(language, "No recent listening history yet")
            : isHant
            ? '目前分類下暫無可播放經典'
            : isZh
            ? '当前分类下暂无可播放经典'
            : tx(language, "No playable tracks in this category")}
        </Text>
        {(searchQuery.trim().length > 0 || filter !== 'all') && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? `查看全部 ${totalCatalogCount} 部` : isZh ? `清空搜索，查看全部 ${totalCatalogCount} 部` : `${intlUi.filterAll} (${totalCatalogCount})`}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setSearchQuery('');
              setFilter('all');
            }}
            style={{
              paddingHorizontal: rs(14),
              paddingVertical: vs(8),
              borderRadius: rs(999),
              backgroundColor: colors.primary,
            }}
          >
            <Text style={{ fontSize: fs(12), fontWeight: '800', color: '#FFF' }}>
              {isHant ? `查看全部 ${totalCatalogCount} 部` : isZh ? `清空搜索，查看全部 ${totalCatalogCount} 部` : `${intlUi.filterAll} (${totalCatalogCount})`}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    ),
    [colors.textSecondary, colors.primary, searchQuery, filter, totalCatalogCount, intlUi, language, isHant, isZh]
  );

  const renderClassicItem = useCallback(
    ({ item, index }: { item: ClassicCatalogEntry; index: number }) => {
      const active = item.id === selectedItem.id;
      const isSynced = syncedFilenames.has(item.filename);
      const statusBadge = isHant
        ? item.bundled
          ? '📦 離線'
          : isSynced
          ? '✅ 已同步'
          : '☁️ Wi-Fi同步中'
        : isZh
        ? item.bundled
          ? '📦 离线'
          : isSynced
          ? '✅ 已同步'
          : '☁️ Wi-Fi同步中'
        : isSynced
        ? `✅ ${intlUi.offlineReadyTag}`
        : `☁️ ${intlUi.streamTag}`;
      const durLabel = formatDurationLabel(item.durationSec);
      const plays = heatCounts[item.id] || 0;
      const todayPlays = heatTodayCounts[item.id] || 0;
      const heatLabel = formatHeatCount(plays, isZh, isHant);
      const resumeEntry = resumeMap[item.id];
      const isFav = favoriteIdSet.has(item.id);
      const showRankBadge = filter === 'hot' && !searchQuery.trim() && index < 50;
      const isTop3 = showRankBadge && index < 3;

      return (
        <View
          style={{
            flex: rl.isDualColumn ? 1 : undefined,
            minWidth: 0,
            maxWidth: rl.isDualColumn ? rl.columnWidth : undefined,
            flexDirection: 'row',
            alignItems: 'center',
            gap: rs(8),
            padding: rs(11),
            borderRadius: rs(13),
            borderWidth: 1,
            borderColor: active ? colors.primary : colors.border,
            backgroundColor: active ? safeHexAlpha(colors.primary, '12') : colors.card,
          }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={isZh ? item.titleZh : item.titleEn}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              void playItemRef.current(item);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: rs(9), flex: 1 }}
          >
            <View
              style={{
                width: rs(30),
                height: rs(30),
                borderRadius: rs(999),
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active
                  ? colors.primary
                  : isTop3
                  ? '#D97706'
                  : safeHexAlpha(colors.primary, '16'),
              }}
            >
              <Text
                style={{
                  fontSize: fs(showRankBadge && !(active && isPlaying) ? 10.5 : 12),
                  fontWeight: '800',
                  color: active || isTop3 ? '#FFF' : colors.primary,
                }}
              >
                {active && isPlaying ? '♪' : showRankBadge ? `#${index + 1}` : '▶'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: fs(13.5),
                  fontWeight: '800',
                  color: active ? colors.primary : colors.text,
                }}
              >
                {isZh ? item.titleZh : item.titleEn}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: fs(11), color: colors.textSecondary, marginTop: 2 }}>
                {`${statusBadge} · ${durLabel} · ${item.authorZh}${
                  resumeEntry ? ` · ${isHant ? '續播' : isZh ? '续播' : intlUi.resumeShortTag} ${formatMmSs(resumeEntry.positionMs)}` : ''
                }${
                  heatLabel ? ` · 🔥 ${heatLabel}${todayPlays > 0 ? `(${isZh ? '今日' : intlUi.todayPlaysLabel}+${todayPlays})` : ''}` : ''
                }`}
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ selected: isFav }}
            accessibilityLabel={isHant ? '收藏經典' : isZh ? '收藏经典' : tx(language, 'Favorite')}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            onPress={() => toggleFavorite(item.id)}
            style={{
              paddingHorizontal: rs(7),
              paddingVertical: vs(6),
              borderRadius: rs(9),
              borderWidth: 1,
              borderColor: isFav ? '#D97706' : colors.border,
              backgroundColor: isFav ? '#D9770618' : colors.backgroundSecondary,
            }}
          >
            <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: isFav ? '#D97706' : colors.textSecondary }}>
              {isFav ? '★' : '☆'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '傳經分享' : isZh ? '传经分享' : intlUi.shareBtn}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            onPress={() => void handleShareClassicAudio(item)}
            style={{
              paddingHorizontal: rs(9),
              paddingVertical: vs(6),
              borderRadius: rs(9),
              borderWidth: 1,
              borderColor: safeHexAlpha(colors.primary, '36'),
              backgroundColor: colors.backgroundSecondary,
            }}
          >
            <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
              {isHant ? '📤 傳經' : isZh ? '📤 传经' : `📤 ${intlUi.shareBtn}`}
            </Text>
          </TouchableOpacity>
        </View>
      );
    },
    [
      selectedItem.id,
      syncedFilenames,
      isHant,
      isZh,
      intlUi,
      heatCounts,
      heatTodayCounts,
      resumeMap,
      favoriteIdSet,
      filter,
      searchQuery,
      rl.isDualColumn,
      rl.columnWidth,
      colors,
      isPlaying,
      language,
      toggleFavorite,
      handleShareClassicAudio,
    ]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* ZONE 1: STICKY TOP HEADER (Search + Category Pills Always Visible) */}
      <View
        style={{
          paddingTop: Math.max(insets.top + 6, vs(14)),
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
          paddingBottom: vs(8),
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          gap: vs(8),
        }}
      >
        <View
          style={{
            maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
            gap: vs(8),
          }}
        >
          {/* Title Row + Compact Wi-Fi Sync Pill */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flex: 1, minWidth: 0 }}>
              <ZenIcon name="scroll" size={20} color={colors.primary} />
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                style={{ fontSize: fs(18), fontWeight: '800', color: colors.text, flexShrink: 1 }}
              >
                {isHant ? '🎧 聽經藏經閣' : isZh ? '🎧 听经藏经阁' : `🎧 ${intlUi.headerTitle}`}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ expanded: showSyncPanel }}
              accessibilityLabel={isZh ? syncPillText : intlUi.freeBadge}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowSyncPanel((v) => !v);
              }}
              style={{
                flexShrink: 0,
                maxWidth: '42%',
                paddingHorizontal: rs(9),
                paddingVertical: vs(5),
                borderRadius: rs(999),
                borderWidth: 1,
                borderColor: showSyncPanel ? colors.primary : colors.border,
                backgroundColor: showSyncPanel ? safeHexAlpha(colors.primary, '16') : colors.card,
              }}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.primary }}
              >
                {isZh ? syncPillText : `🆓 ${intlUi.freeBadge}`}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Always-visible AI Translation Disclaimer for Non-Chinese Locales */}
          {!isZh && (
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: rs(10),
                paddingHorizontal: rs(10),
                paddingVertical: vs(6),
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontSize: fs(10.5), lineHeight: fs(14.5), color: colors.textSecondary }}>
                {`ℹ️ ${intlUi.aiTranslationDisclaimer}`}
              </Text>
            </View>
          )}

          {/* Collapsible Wi-Fi Auto-Sync Controls Drawer */}
          {showSyncPanel && !isZh && (
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: rs(12),
                padding: rs(10),
                borderWidth: 1,
                borderColor: colors.border,
                gap: vs(5),
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text }}>
                {`🆓 ${intlUi.freeBadge} · 📦 ${syncedFilenames.size}/${allClassics.length}`}
              </Text>
              <Text style={{ fontSize: fs(10.5), lineHeight: fs(15), color: colors.textSecondary }}>
                {`📜 ${intlUi.originalCredit}`}
              </Text>
            </View>
          )}
          {showSyncPanel && isZh && (
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: rs(12),
                padding: rs(10),
                borderWidth: 1,
                borderColor: colors.border,
                gap: vs(6),
              }}
            >
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.text }}>
                {(() => {
                  const safeCloudMb = (
                    (Number.isFinite(syncSnap.cloudBytes) && syncSnap.cloudBytes > 0 ? syncSnap.cloudBytes : 0) / 1048576
                  ).toFixed(1);
                  return isHant
                    ? `${syncPhaseLabel} · 雲端源 GitHub 開源歸檔 (${CLOUD_RELEASE_BASE.includes('github.com') ? '免發版雲端同步' : '鏡像'}) · 快取 ${safeCloudMb} MB`
                    : `${syncPhaseLabel} · 云端源 GitHub 开源归档 (${CLOUD_RELEASE_BASE.includes('github.com') ? '免发版云端同步' : '镜像'}) · 缓存 ${safeCloudMb} MB`;
                })()}
              </Text>
              <View style={{ height: 5, borderRadius: 999, backgroundColor: colors.backgroundSecondary, overflow: 'hidden' }}>
                <View style={{ width: `${syncProgressPct}%`, height: '100%', backgroundColor: colors.primary }} />
              </View>
              <View style={{ flexDirection: 'row', gap: rs(8), flexWrap: 'wrap' }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    syncSnap.phase === 'syncing' && !syncPaused
                      ? isHant ? '暫停後台同步' : '暂停后台同步'
                      : isHant ? 'Wi-Fi 自動補全' : 'Wi-Fi 自动补全'
                  }
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    if (syncSnap.phase === 'syncing' && !syncPaused) {
                      syncAbortRef.current = true;
                      setSyncPaused(true);
                    } else {
                      void triggerSyncCycle(allowCellular);
                    }
                  }}
                  style={{
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(5),
                    borderRadius: rs(8),
                    backgroundColor: colors.primary,
                  }}
                >
                  <Text style={{ fontSize: fs(11), fontWeight: '800', color: '#FFF' }}>
                    {syncSnap.phase === 'syncing' && !syncPaused
                      ? isHant ? '⏸ 暫停後台同步' : '⏸ 暂停后台同步'
                      : isHant ? '▶ Wi-Fi 自動補全' : '▶ Wi-Fi 自动补全'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ busy: checkingRegistry, disabled: checkingRegistry }}
                  accessibilityLabel={checkingRegistry ? (isHant ? '重新整理中' : '刷新中') : (isHant ? '檢查新經藏' : '检查新经藏')}
                  disabled={checkingRegistry}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void checkRemoteRegistryUpdates();
                  }}
                  style={{
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(5),
                    borderRadius: rs(8),
                    borderWidth: 1,
                    borderColor: safeHexAlpha(colors.primary, '44'),
                    backgroundColor: colors.backgroundSecondary,
                    opacity: checkingRegistry ? 0.6 : 1,
                  }}
                >
                  <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                    {checkingRegistry ? (isHant ? '🔄 刷新中…' : '🔄 刷新中…') : isHant ? '🔄 檢查新經藏' : '🔄 检查新经藏'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="switch"
                  accessibilityState={{ checked: allowCellular }}
                  accessibilityLabel={allowCellular ? (isHant ? '允許 4G/5G：開' : '允许 4G/5G：开') : (isHant ? '僅 Wi-Fi 同步' : '仅 Wi-Fi 同步')}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    const next = !allowCellular;
                    setAllowCellular(next);
                    void AsyncStorage.setItem(ALLOW_CELLULAR_KEY, next ? '1' : '0').catch(() => {});
                    if (next) {
                      void triggerSyncCycle(true);
                    }
                  }}
                  style={{
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(5),
                    borderRadius: rs(8),
                    borderWidth: 1,
                    borderColor: allowCellular ? colors.primary : colors.border,
                    backgroundColor: allowCellular ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                  }}
                >
                  <Text style={{ fontSize: fs(11), fontWeight: '700', color: allowCellular ? colors.primary : colors.textSecondary }}>
                    {allowCellular ? (isHant ? '📶 允許 4G/5G：開' : '📶 允许 4G/5G：开') : isHant ? '📶 僅 Wi-Fi 同步' : '📶 仅 Wi-Fi 同步'}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={{ fontSize: fs(10.5), lineHeight: fs(15), color: colors.textSecondary, marginTop: vs(2) }}>
                {isHant
                  ? '📜 原創聲明：全部經典原典均取材自全球公有領域古籍；白話導讀文稿、多音字正音與立體聲音頻均由《過午不食》原創出品，100% 永久免費。'
                  : '📜 原创声明：全部经典原典均取材自全球公有领域古籍；白话导读文稿、多音字正音与立体声音频均由《过午不食》原创出品，100% 永久免费。'}
              </Text>
            </View>
          )}

          {/* Always-Visible Keyword Search Bar */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.card,
              borderRadius: rs(12),
              borderWidth: 1,
              borderColor: searchQuery ? colors.primary : colors.border,
              paddingHorizontal: rs(10),
              gap: rs(6),
            }}
          >
            <Text style={{ fontSize: fs(13), color: colors.textSecondary }}>{'🔍'}</Text>
            <TextInput
              value={searchQuery}
              maxLength={60}
              onChangeText={setSearchQuery}
              placeholder={isHant ? '搜經名/作者：金剛經、心經、道德經、莊子…' : isZh ? '搜经名/作者：金刚经、心经、道德经、庄子…' : intlUi.searchPlaceholder}
              placeholderTextColor={colors.textSecondary}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
              autoCorrect={false}
              spellCheck={false}
              autoCapitalize="none"
              accessibilityLabel={isHant ? '搜經名/作者' : isZh ? '搜经名/作者' : intlUi.searchPlaceholder}
              style={{
                flex: 1,
                paddingVertical: vs(8),
                fontSize: fs(13),
                color: colors.text,
              }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '清除搜尋' : isZh ? '清除搜索' : tx(language, 'Clear search')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setSearchQuery('');
                }}
                style={{ paddingHorizontal: rs(6), paddingVertical: vs(4) }}
              >
                <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.textSecondary }}>
                  {'✕'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Quick-Tap Hot Search Chips when Query is Empty (Chinese edition) */}
          {isZh && !searchQuery.trim() && (
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: rs(6) }}
            >
              {HOT_SEARCH_CHIPS.map((chip) => {
                const chipLabel = isHant ? chip.zhHant : chip.query;
                return (
                <TouchableOpacity
                  key={chip.query}
                  accessibilityRole="button"
                  accessibilityLabel={chipLabel}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setSearchQuery(chip.query);
                  }}
                  style={{
                    paddingHorizontal: rs(9),
                    paddingVertical: vs(3.5),
                    borderRadius: rs(999),
                    backgroundColor: colors.backgroundSecondary,
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary }}>
                    {chipLabel}
                  </Text>
                </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Always-Visible Category Filter Pills */}
          <ScrollView
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            accessibilityRole="tablist"
            contentContainerStyle={{ gap: rs(6) }}
          >
            {FILTER_PILLS.map((tab) => {
              const active = filter === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={tab.label}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setFilter(tab.id);
                  }}
                  style={{
                    paddingHorizontal: rs(11),
                    paddingVertical: vs(5.5),
                    borderRadius: rs(999),
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? colors.primary : colors.card,
                  }}
                >
                  <Text
                    style={{
                      fontSize: fs(11.5),
                      fontWeight: '700',
                      color: active ? '#FFF' : colors.textSecondary,
                    }}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>

      {/* ZONE 2: MAIN SCROLLABLE CLASSICS LIST */}
      <FlatList
        key={rl.isDualColumn ? 'classics-dual' : 'classics-single'}
        data={filteredItems}
        numColumns={rl.isDualColumn ? 2 : 1}
        columnWrapperStyle={flatListColumnWrapperStyle}
        keyExtractor={extractClassicItemId}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={listHeaderElement}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        initialNumToRender={14}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={flatListContentStyle}
        ListEmptyComponent={listEmptyElement}
        renderItem={renderClassicItem}
      />

      {/* ZONE 3: DOCKED BOTTOM MINI-PLAYER BAR */}
      <View
        style={{
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: safeHexAlpha(colors.primary, '40'),
        }}
      >
        <View style={{ height: 2.5, backgroundColor: colors.backgroundSecondary }}>
          <View style={{ width: `${playbackProgressPct}%`, height: '100%', backgroundColor: colors.primary }} />
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: rl.isNarrowCover ? rs(5) : rs(8),
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
            paddingVertical: vs(8),
            maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${isZh ? selectedItem.titleZh : selectedItem.titleEn} · ${isHant ? '打開全文文稿' : isZh ? '打开全文文稿' : intlUi.readerBtn}`}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setReaderModalVisible(true);
            }}
            activeOpacity={0.8}
            style={{ flex: 1, gap: 2 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(5) }}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.25} style={{ fontSize: fs(13), fontWeight: '800', color: colors.text, flexShrink: 1 }}>
                {isZh ? selectedItem.titleZh : selectedItem.titleEn}
              </Text>
              <View
                style={{
                  paddingHorizontal: rs(5),
                  paddingVertical: 1,
                  borderRadius: rs(6),
                  backgroundColor: safeHexAlpha(colors.primary, '1A'),
                }}
              >
                <Text maxFontSizeMultiplier={1.25} style={{ fontSize: fs(9.5), fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                  {`${rate}x`}
                </Text>
              </View>
              {ambientMode !== 'none' && (
                <View
                  style={{
                    paddingHorizontal: rs(5),
                    paddingVertical: 1,
                    borderRadius: rs(6),
                    backgroundColor: colors.backgroundSecondary,
                  }}
                >
                  <Text maxFontSizeMultiplier={1.25} style={{ fontSize: fs(9.5), fontWeight: '700', color: colors.textSecondary }}>
                    {activeAmbientConfig.shortIcon}
                  </Text>
                </View>
              )}
            </View>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.25} style={{ fontSize: fs(11), color: colors.primary, fontWeight: '600' }}>
              {`♪ ${liveLineText}`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? (isHant ? '暫停' : isZh ? '暂停' : tx(language, '⏸ Pause')) : isHant ? '開始聆聽' : isZh ? '开始聆听' : tx(language, '▶ Listen')}
            accessibilityState={{ busy: loadingPct !== null }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => void togglePlayPause()}
            style={{
              width: rl.isNarrowCover ? rs(32) : rs(36),
              height: rl.isNarrowCover ? rs(32) : rs(36),
              borderRadius: rs(999),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primary,
            }}
          >
            {loadingPct !== null ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text maxFontSizeMultiplier={1.25} style={{ fontSize: fs(14), fontWeight: '800', color: '#FFF' }}>
                {isPlaying ? '⏸' : '▶'}
              </Text>
            )}
          </TouchableOpacity>

          {!rl.isNarrowCover && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '下一首' : tx(language, 'Next ⏭')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                stepTrack(1);
              }}
              style={{
                width: rs(32),
                height: rs(32),
                borderRadius: rs(999),
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.backgroundSecondary,
              }}
            >
              <Text style={{ fontSize: fs(13), fontWeight: '800', color: colors.text }}>
                {'⏭'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ checked: woodenFishOn }}
            accessibilityLabel={isHant ? (woodenFishOn ? '關閉木魚伴奏' : '開啟木魚伴奏') : isZh ? (woodenFishOn ? '关闭木鱼伴奏' : '开启木鱼伴奏') : woodenFishOn ? intlUi.woodenFishOnLabel : intlUi.woodenFishOffLabel}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            onPress={() => void toggleWoodenFish()}
            style={{
              flexShrink: 0,
              paddingHorizontal: rl.isNarrowCover ? rs(7) : rs(8),
              paddingVertical: vs(7),
              borderRadius: rs(10),
              borderWidth: 1,
              borderColor: woodenFishOn ? '#D97706' : colors.border,
              backgroundColor: woodenFishOn ? '#D9770620' : colors.backgroundSecondary,
            }}
          >
            <Text
              numberOfLines={1}
              style={{ fontSize: fs(11), fontWeight: '800', color: woodenFishOn ? mokugyoActiveTextColor : colors.textSecondary, fontVariant: ['tabular-nums'] }}
            >
              {(() => {
                if (rl.isNarrowCover) return '🪵';
                const activeBpm = LISTENING_MOKUGYO_TEMPOS.find((o) => o.id === woodenFishTempo)?.bpm ?? 100;
                if (isHant) return woodenFishOn ? `🪵 ${activeBpm}拍` : '🪵 木魚';
                if (isZh) return woodenFishOn ? `🪵 ${activeBpm}拍` : '🪵 木鱼';
                return woodenFishOn ? `🪵 ${activeBpm} BPM` : intlUi.woodenFishOffLabel;
              })()}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '打開全文文稿' : isZh ? '打开全文文稿' : intlUi.readerBtn}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setReaderModalVisible(true);
            }}
            style={{
              flexShrink: 0,
              paddingHorizontal: rl.isNarrowCover ? rs(7) : rs(9),
              paddingVertical: vs(7),
              borderRadius: rs(10),
              borderWidth: 1,
              borderColor: safeHexAlpha(colors.primary, '44'),
              backgroundColor: safeHexAlpha(colors.primary, '12'),
            }}
          >
            <Text numberOfLines={1} style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
              {rl.isNarrowCover ? '📖' : isZh ? '📖 文稿' : `📖 ${intlUi.readerBtn}`}
            </Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxWidth: rl.singleColumnMaxWidth, width: '100%', alignSelf: 'center' }}
          contentContainerStyle={{
            paddingHorizontal: rl.horizontalPadding,
            paddingBottom: vs(7),
            gap: rs(6),
            alignItems: 'center',
          }}
        >
          <TouchableOpacity
            accessibilityRole="switch"
            accessibilityState={{ checked: singleLoop }}
            accessibilityLabel={
              singleLoop
                ? isHant
                  ? '單曲無限循環'
                  : isZh
                  ? '单曲无限循环'
                  : getScriptureUiStrings(language).playingLabel
                : isHant
                ? '順序連播全部經典'
                : isZh
                ? '顺序连播全部经典'
                : tx(language, 'All')
            }
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
            onPress={() => void toggleSingleLoop()}
            style={{
              paddingHorizontal: rs(8),
              paddingVertical: vs(3),
              borderRadius: rs(8),
              borderWidth: 1,
              borderColor: singleLoop ? colors.primary : colors.border,
              backgroundColor: singleLoop ? safeHexAlpha(colors.primary, '1A') : colors.backgroundSecondary,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: fs(10.5),
                fontWeight: '800',
                color: singleLoop ? colors.primary : colors.textSecondary,
              }}
            >
              {singleLoop
                ? isHant
                  ? '🔂 單曲循環 ∞'
                  : isZh
                  ? '🔂 单曲循环 ∞'
                  : `🔂 1 · ${getScriptureUiStrings(language).playingLabel}`
                : isHant
                ? '🔁 順序連播'
                : isZh
                ? '🔁 顺序连播'
                : `🔁 ${tx(language, 'All')}`}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={interactionCopy.serendipityA11y}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
            onPress={handleSerendipityPick}
            style={{
              paddingHorizontal: rs(8),
              paddingVertical: vs(3),
              borderRadius: rs(8),
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.backgroundSecondary,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: fs(10.5),
                fontWeight: '800',
                color: colors.textSecondary,
              }}
            >
              {interactionCopy.serendipityBtn}
            </Text>
          </TouchableOpacity>
          {LISTENING_MOKUGYO_TEMPOS.map((opt) => {
            const activeTempo = woodenFishOn && woodenFishTempo === opt.id;
            const tempoLabel = getMokugyoTempoLabel(opt, language);
            return (
              <TouchableOpacity
                key={`mini_wf_${opt.id}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTempo }}
                accessibilityLabel={tempoLabel}
                hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
                onPress={() => void selectWoodenFishTempo(opt.id)}
                style={{
                  paddingHorizontal: rs(7),
                  paddingVertical: vs(3),
                  borderRadius: rs(8),
                  borderWidth: 1,
                  borderColor: activeTempo ? '#D97706' : colors.border,
                  backgroundColor: activeTempo ? '#D9770620' : colors.backgroundSecondary,
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: fs(10.5),
                    fontWeight: activeTempo ? '800' : '600',
                    color: activeTempo ? mokugyoActiveTextColor : colors.textSecondary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {tempoLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* FULL-SCREEN IMMERSIVE SYNCED HIGHLIGHTING READER MODAL */}
      {readerModalVisible && (
      <Modal
        visible={readerModalVisible}
        animationType="slide"
        statusBarTranslucent
        presentationStyle="pageSheet"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setReaderModalVisible(false)}
      >
        <View
          accessibilityViewIsModal
          style={{
            flex: 1,
            backgroundColor: colors.background,
            paddingTop: Math.max(insets.top + 8, vs(18)),
            paddingBottom: Math.max(insets.bottom + 8, vs(14)),
            paddingLeft: insets.left,
            paddingRight: insets.right,
          }}
        >
          {/* Modal Top Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: rl.horizontalPadding,
              paddingBottom: vs(10),
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              gap: rs(8),
              maxWidth: rl.singleColumnMaxWidth,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '收起文稿' : intlUi.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setReaderModalVisible(false);
              }}
              style={{
                paddingHorizontal: rl.isNarrowCover ? rs(8) : rs(10),
                paddingVertical: vs(6),
                borderRadius: rs(10),
                backgroundColor: colors.backgroundSecondary,
              }}
            >
              <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                {rl.isNarrowCover ? '✕' : isZh ? '✕ 收起' : `✕ ${intlUi.closeBtn}`}
              </Text>
            </TouchableOpacity>
            <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
              <Text accessibilityRole="header" numberOfLines={1} style={{ fontSize: fs(15), fontWeight: '800', color: colors.text }}>
                {isZh ? selectedItem.titleZh : selectedItem.titleEn}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: fs(10.5), color: colors.textSecondary, marginTop: 1 }}>
                {(() => {
                  if (!isZh) return `${selectedItem.authorZh} · ${intlUi.tapLineHint}`;
                  const hl = formatHeatCount(heatCounts[selectedItem.id] || 0, isZh, isHant);
                  if (isHant) {
                    return hl
                      ? `${selectedItem.authorZh} · 🔥 ${hl} · 輕點任一句跳聽`
                      : `${selectedItem.authorZh} · 立體聲·校音 · 輕點任一句跳聽`;
                  }
                  return hl
                    ? `${selectedItem.authorZh} · 🔥 ${hl} · 轻点任一句跳听`
                    : `${selectedItem.authorZh} · 立体声·校音 · 轻点任一句跳听`;
                })()}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6) }}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: favoriteIdSet.has(selectedItem.id) }}
                accessibilityLabel={isHant ? '收藏經典' : isZh ? '收藏经典' : tx(language, 'Favorite')}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                onPress={() => toggleFavorite(selectedItem.id)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(6),
                  borderRadius: rs(10),
                  borderWidth: 1,
                  borderColor: favoriteIdSet.has(selectedItem.id) ? '#D97706' : colors.border,
                  backgroundColor: favoriteIdSet.has(selectedItem.id) ? '#D9770618' : colors.card,
                }}
              >
                <Text
                  style={{
                    fontSize: fs(12),
                    fontWeight: '800',
                    color: favoriteIdSet.has(selectedItem.id) ? '#D97706' : colors.textSecondary,
                  }}
                >
                  {favoriteIdSet.has(selectedItem.id) ? '★' : '☆'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '生成海報' : isZh ? '生成海报' : intlUi.posterBtn}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  openPosterSafely();
                }}
                style={{
                  paddingHorizontal: rl.isNarrowCover ? rs(7) : rs(9),
                  paddingVertical: vs(6),
                  borderRadius: rs(10),
                  borderWidth: 1,
                  borderColor: safeHexAlpha(colors.primary, '40'),
                  backgroundColor: colors.card,
                }}
              >
                <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                  {rl.isNarrowCover ? '🖼️' : isHant ? '🖼️ 海報' : isZh ? '🖼️ 海报' : `🖼️ ${intlUi.posterBtn}`}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '傳經分享' : isZh ? '传经分享' : intlUi.shareBtn}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                onPress={() => {
                  void handleShareClassicAudio(selectedItem);
                }}
                style={{
                  paddingHorizontal: rl.isNarrowCover ? rs(7) : rs(9),
                  paddingVertical: vs(6),
                  borderRadius: rs(10),
                  borderWidth: 1,
                  borderColor: safeHexAlpha(colors.primary, '40'),
                  backgroundColor: colors.card,
                }}
              >
                <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                  {rl.isNarrowCover ? '📤' : isHant ? '📤 傳經' : isZh ? '📤 传经' : `📤 ${intlUi.shareBtn}`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Immersive Scrollable Highlighted Full Text */}
          <View style={{ flex: 1, maxWidth: rl.singleColumnMaxWidth, width: '100%', alignSelf: 'center' }}>
          <ScrollView
            ref={readerScrollRef}
            showsVerticalScrollIndicator={false}
            style={{ flex: 1 }}
            onScrollBeginDrag={() => {
              if (!readerAutoFollowPausedRef.current) {
                readerAutoFollowPausedRef.current = true;
                setReaderAutoFollowPaused(true);
              }
            }}
            contentContainerStyle={{
              paddingHorizontal: rl.horizontalPadding,
              paddingVertical: vs(14),
              gap: vs(6),
            }}
          >
            {!isZh && (
              <View
                style={{
                  marginBottom: vs(6),
                  paddingVertical: vs(7),
                  paddingHorizontal: rs(10),
                  borderRadius: rs(10),
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(11), lineHeight: fs(16), color: colors.textSecondary }}>
                  {`ℹ️ ${intlUi.aiTranslationDisclaimer}`}
                </Text>
              </View>
            )}
            {timedLines.map((line) => {
              const isEditorial = Boolean(line.isEditorial);
              const isActive = !isEditorial && line.index === activeLineIndex;
              if (isEditorial) {
                return (
                  <View
                    key={`${selectedItem.id}_ed_${line.index}`}
                    onLayout={(ev) => {
                      lineYMapRef.current[line.index] = ev.nativeEvent.layout.y;
                    }}
                    style={{
                      paddingVertical: vs(4),
                      paddingHorizontal: rs(11),
                      borderRadius: rs(8),
                      backgroundColor: colors.backgroundSecondary,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(Math.round(12.5 * readerFontScale)),
                        lineHeight: fs(Math.round(18 * readerFontScale)),
                        fontWeight: '500',
                        color: colors.textSecondary,
                      }}
                    >
                      {line.text}
                    </Text>
                  </View>
                );
              }
              return (
                <TouchableOpacity
                  key={`${selectedItem.id}_m_${line.index}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={line.text}
                  onLayout={(ev) => {
                    const y = ev.nativeEvent.layout.y;
                    lineYMapRef.current[line.index] = y;
                    if (
                      readerModalVisible &&
                      !readerAutoFollowPausedRef.current &&
                      line.index === activeLineIndex &&
                      lastScrolledLineRef.current !== activeLineIndex &&
                      readerScrollRef.current
                    ) {
                      lastScrolledLineRef.current = activeLineIndex;
                      readerScrollRef.current.scrollTo({
                        y: Math.max(0, y - 120),
                        animated: false,
                      });
                    }
                  }}
                  onPress={() => void handleTapSentenceLine(line)}
                  onLongPress={() => void handleCopyVerseLine(line)}
                  activeOpacity={0.78}
                  style={{
                    paddingVertical: vs(8),
                    paddingHorizontal: rs(11),
                    borderRadius: rs(10),
                    borderLeftWidth: isActive ? 3.5 : 2,
                    borderLeftColor: isActive ? colors.primary : 'transparent',
                    backgroundColor: isActive ? safeHexAlpha(colors.primary, '20') : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: fs(Math.round((isActive ? 16 : 14) * readerFontScale)),
                      lineHeight: fs(Math.round((isActive ? 24 : 22) * readerFontScale)),
                      fontWeight: isActive ? '800' : '500',
                      color: isActive ? colors.text : colors.textSecondary,
                    }}
                  >
                    {isActive ? `♪ ${line.text}` : line.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <View
              style={{
                marginTop: vs(12),
                paddingVertical: vs(10),
                paddingHorizontal: rs(12),
                borderRadius: rs(12),
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.backgroundSecondary,
                alignItems: 'center',
                gap: vs(3),
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.textSecondary }}>
                {isHant ? '— 《過午不食》原創出品 —' : isZh ? '— 《过午不食》原创出品 —' : tx(language, "— NoonFast Original · Free Forever —")}
              </Text>
              <Text style={{ fontSize: fs(10.5), color: colors.textSecondary, textAlign: 'center', lineHeight: fs(15) }}>
                {isHant
                  ? '依據全球公有領域古籍原典編撰、正音校準與立體聲錄製 · 永久免費'
                  : isZh
                  ? '依据全球公有领域古籍原典编撰、正音校准与立体声录制 · 永久免费'
                  : intlUi.originalCredit}
              </Text>
            </View>
          </ScrollView>
          {readerAutoFollowPaused && timedLines.length > 0 && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                isHant ? '回到當前朗讀句' : isZh ? '回到当前朗读句' : tx(language, 'Playing')
              }
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={scrollToActiveLineNow}
              style={{
                position: 'absolute',
                right: rl.horizontalPadding,
                bottom: vs(12),
                paddingHorizontal: rs(12),
                paddingVertical: vs(7),
                borderRadius: 999,
                backgroundColor: colors.primary,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.22,
                shadowRadius: 6,
                elevation: 5,
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: '#FFFFFF' }}>
                {isHant ? '📍 回到當前句' : isZh ? '📍 回到当前句' : `📍 ${tx(language, 'Playing')}`}
              </Text>
            </TouchableOpacity>
          )}
          </View>

          {/* Bottom Full Playback Control Deck */}
          <View
            style={{
              paddingHorizontal: rl.horizontalPadding,
              paddingTop: vs(10),
              borderTopWidth: 1,
              borderTopColor: colors.border,
              backgroundColor: colors.card,
              gap: vs(8),
              maxWidth: rl.singleColumnMaxWidth,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            {quoteCopiedToast && (
              <View
                style={{
                  alignSelf: 'center',
                  paddingHorizontal: rs(12),
                  paddingVertical: vs(4),
                  borderRadius: 999,
                  backgroundColor: safeHexAlpha(colors.primary, '1E'),
                  borderWidth: 1,
                  borderColor: safeHexAlpha(colors.primary, '55'),
                }}
              >
                <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                  {quoteCopiedToast}
                </Text>
              </View>
            )}
            <Pressable
              accessibilityRole="adjustable"
              accessibilityLabel={`${formatMmSs(positionMs)} / ${formatMmSs(effectiveDurMs)}`}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              onLayout={(ev) => {
                readerSeekBarWidthRef.current = ev.nativeEvent.layout.width;
              }}
              onPress={(ev) => {
                const barW = readerSeekBarWidthRef.current;
                if (barW > 0) {
                  void handleSeekToRatio(ev.nativeEvent.locationX / barW);
                }
              }}
              style={{ paddingVertical: vs(6), justifyContent: 'center' }}
            >
              <View style={{ height: 5, borderRadius: 999, backgroundColor: colors.backgroundSecondary, justifyContent: 'center' }}>
                <View style={{ width: `${playbackProgressPct}%`, height: '100%', borderRadius: 999, backgroundColor: colors.primary }} />
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: `${Math.max(0, Math.min(98, playbackProgressPct))}%`,
                    marginLeft: -5.5,
                    width: 11,
                    height: 11,
                    borderRadius: 5.5,
                    backgroundColor: colors.primary,
                    borderWidth: 1.5,
                    borderColor: colors.card,
                  }}
                />
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                {`${formatMmSs(positionMs)} / ${formatMmSs(effectiveDurMs)}${
                  loadingPct !== null
                    ? isHant
                      ? ` · 下載 ${loadingPct}%`
                      : isZh
                      ? ` · 下载 ${loadingPct}%`
                      : ` · ${intlUi.loadingPctLabel} ${loadingPct}%`
                    : ''
                }`}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ flexShrink: 1, marginLeft: rs(8) }}
                contentContainerStyle={{ gap: rs(5), alignItems: 'center' }}
              >
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(5), alignItems: 'center' }}>
                  {LISTENING_PLAYBACK_RATES.map((r) => (
                    <TouchableOpacity
                      key={r}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: rate === r }}
                      accessibilityLabel={`${r}x`}
                      onPress={async () => {
                        void Haptics.selectionAsync().catch(() => {});
                        setRate(r);
                        rateRef.current = r;
                        void AsyncStorage.setItem(LISTENING_RATE_KEY, String(r)).catch(() => {});
                        if (mainSoundRef.current) {
                          await mainSoundRef.current.setRateAsync(r, true).catch(() => {});
                        }
                      }}
                      style={{
                        paddingHorizontal: rs(7),
                        paddingVertical: vs(3),
                        borderRadius: rs(8),
                        backgroundColor: rate === r ? colors.primary : colors.backgroundSecondary,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: fs(10.5),
                          fontWeight: '700',
                          fontVariant: ['tabular-nums'],
                          color: rate === r ? '#FFF' : colors.textSecondary,
                        }}
                      >
                        {r}x
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Live Text-Audio Sync Calibration + Single-Track Infinite Loop Row */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: rs(6), alignItems: 'center' }}
            >
              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: singleLoop }}
                accessibilityLabel={
                  singleLoop
                    ? isHant
                      ? '單曲無限循環'
                      : isZh
                      ? '单曲无限循环'
                      : getScriptureUiStrings(language).playingLabel
                    : isHant
                    ? '順序連播全部經典'
                    : isZh
                    ? '顺序连播全部经典'
                    : tx(language, 'All')
                }
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => void toggleSingleLoop()}
                style={{
                  paddingHorizontal: rs(9),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  borderWidth: 1,
                  borderColor: singleLoop ? colors.primary : colors.border,
                  backgroundColor: singleLoop ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                }}
              >
                <Text
                  style={{
                    fontSize: fs(10.5),
                    fontWeight: '800',
                    color: singleLoop ? colors.primary : colors.textSecondary,
                  }}
                >
                  {singleLoop
                    ? isHant
                      ? '🔂 單曲無限循環'
                      : isZh
                      ? '🔂 单曲无限循环'
                      : `🔂 1 · ${getScriptureUiStrings(language).playingLabel}`
                    : isHant
                    ? '🔁 順序連播全部'
                    : isZh
                    ? '🔁 顺序连播全部'
                    : `🔁 ${tx(language, 'All')}`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={interactionCopy.skipBack15Label}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => void handleRelativeSeek(-15000)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                  {`⏪ ${interactionCopy.skipBack15Label}`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={interactionCopy.skipFwd15Label}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => void handleRelativeSeek(15000)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                  {`${interactionCopy.skipFwd15Label} ⏩`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: abLoop.aMs !== null && abLoop.bMs !== null }}
                accessibilityLabel={
                  abLoop.aMs !== null && abLoop.bMs !== null
                    ? interactionCopy.abLoopClearA11y
                    : abLoop.aMs !== null
                    ? interactionCopy.abLoopSetB
                    : interactionCopy.abLoopIdle
                }
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={handleCycleAbLoop}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  borderWidth: 1,
                  borderColor: abLoop.aMs !== null ? colors.primary : colors.border,
                  backgroundColor:
                    abLoop.aMs !== null ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                }}
              >
                <Text
                  style={{
                    fontSize: fs(10.5),
                    fontWeight: '800',
                    color: abLoop.aMs !== null ? colors.primary : colors.textSecondary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {abLoop.aMs !== null && abLoop.bMs !== null
                    ? `🔁 ${interactionCopy.abLoopActivePrefix} ${formatMmSs(abLoop.aMs)}–${formatMmSs(abLoop.bMs)}`
                    : abLoop.aMs !== null
                    ? `📍 ${interactionCopy.abLoopSetB} (${formatMmSs(abLoop.aMs)}–)`
                    : `🔁 ${interactionCopy.abLoopIdle}`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '文稿同步提前 1 秒' : isZh ? '文稿同步提前 1 秒' : '-1s'}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => adjustSyncOffset(-1000)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                  {'−1s'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  isHant ? '重設文稿同步偏移' : isZh ? '重置文稿同步偏移' : tx(language, 'Sync Now')
                }
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => adjustSyncOffset('reset')}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  borderWidth: 1,
                  borderColor: currentSyncOffsetMs !== 0 ? safeHexAlpha(colors.primary, '66') : colors.border,
                  backgroundColor: currentSyncOffsetMs !== 0 ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
                }}
              >
                <Text
                  style={{
                    fontSize: fs(10.5),
                    fontWeight: '700',
                    color: currentSyncOffsetMs !== 0 ? colors.primary : colors.textSecondary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {(() => {
                    const sec = Math.round(currentSyncOffsetMs / 100) / 10;
                    const sign = sec > 0 ? `+${sec}` : `${sec}`;
                    if (isHant) return `⏱ 校準 ${sign}s`;
                    if (isZh) return `⏱ 校准 ${sign}s`;
                    return `⏱ ${sign}s`;
                  })()}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '文稿同步延後 1 秒' : isZh ? '文稿同步延后 1 秒' : '+1s'}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => adjustSyncOffset(1000)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                  {'+1s'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '縮小經文字體' : isZh ? '缩小经文字体' : 'A-'}
                accessibilityState={{ disabled: readerFontScale <= READER_FONT_SCALES[0] }}
                disabled={readerFontScale <= READER_FONT_SCALES[0]}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => adjustReaderFontScale(-1)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  backgroundColor: colors.backgroundSecondary,
                  opacity: readerFontScale <= READER_FONT_SCALES[0] ? 0.45 : 1,
                }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.textSecondary }}>
                  {'A−'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '放大經文字體' : isZh ? '放大经文字体' : 'A+'}
                accessibilityState={{ disabled: readerFontScale >= READER_FONT_SCALES[READER_FONT_SCALES.length - 1] }}
                disabled={readerFontScale >= READER_FONT_SCALES[READER_FONT_SCALES.length - 1]}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                onPress={() => adjustReaderFontScale(1)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  backgroundColor: colors.backgroundSecondary,
                  opacity: readerFontScale >= READER_FONT_SCALES[READER_FONT_SCALES.length - 1] ? 0.45 : 1,
                }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.textSecondary }}>
                  {'A+'}
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {/* Standalone Wooden Fish Toggle + Adjustable Tempo Pills + Zen Ambient Soundscape Selector */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityRole="tablist"
              contentContainerStyle={{ gap: rs(6), alignItems: 'center' }}
            >
              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: woodenFishOn }}
                accessibilityLabel={
                  isHant
                    ? woodenFishOn
                      ? '木魚伴奏：開'
                      : '木魚伴奏：關'
                    : isZh
                    ? woodenFishOn
                      ? '木鱼伴奏：开'
                      : '木鱼伴奏：关'
                    : woodenFishOn
                    ? intlUi.woodenFishOnLabel
                    : intlUi.woodenFishOffLabel
                }
                onPress={() => void toggleWoodenFish()}
                style={{
                  paddingHorizontal: rs(9),
                  paddingVertical: vs(3.5),
                  borderRadius: rs(8),
                  backgroundColor: woodenFishOn ? '#D9770622' : colors.backgroundSecondary,
                  borderWidth: 1,
                  borderColor: woodenFishOn ? '#D97706' : colors.border,
                }}
              >
                <Text
                  style={{
                    fontSize: fs(10.5),
                    fontWeight: '800',
                    color: woodenFishOn ? mokugyoActiveTextColor : colors.textSecondary,
                  }}
                >
                  {isHant
                    ? woodenFishOn
                      ? '🪵 木魚伴奏：開'
                      : '🪵 木魚伴奏：關'
                    : isZh
                    ? woodenFishOn
                      ? '🪵 木鱼伴奏：开'
                      : '🪵 木鱼伴奏：关'
                    : woodenFishOn
                    ? intlUi.woodenFishOnLabel
                    : intlUi.woodenFishOffLabel}
                </Text>
              </TouchableOpacity>
              {LISTENING_MOKUGYO_TEMPOS.map((opt) => {
                const selectedTempo = woodenFishOn && woodenFishTempo === opt.id;
                const tempoLabel = getMokugyoTempoLabel(opt, language);
                return (
                  <TouchableOpacity
                    key={`reader_wf_${opt.id}`}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: selectedTempo }}
                    accessibilityLabel={tempoLabel}
                    hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
                    onPress={() => void selectWoodenFishTempo(opt.id)}
                    style={{
                      paddingHorizontal: rs(8),
                      paddingVertical: vs(3.5),
                      borderRadius: rs(8),
                      backgroundColor: selectedTempo ? '#D9770622' : colors.backgroundSecondary,
                      borderWidth: 1,
                      borderColor: selectedTempo ? '#D97706' : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(10.5),
                        fontWeight: selectedTempo ? '800' : '600',
                        color: selectedTempo ? mokugyoActiveTextColor : colors.textSecondary,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {tempoLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary }}>
                {isZh ? '🎧 伴音：' : tx(language, "🎧 Ambient:")}
              </Text>
              {ZEN_AMBIENT_MODES.filter((m) => m.id !== 'wooden_fish').map((m) => {
                const selectedAmb = ambientMode === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: selectedAmb }}
                    accessibilityLabel={getLocalizedZenAmbientLabel(m.id, language)}
                    onPress={() => void selectAmbientMode(m.id)}
                    style={{
                      paddingHorizontal: rs(8),
                      paddingVertical: vs(3.5),
                      borderRadius: rs(8),
                      backgroundColor: selectedAmb ? safeHexAlpha(colors.primary, '24') : colors.backgroundSecondary,
                      borderWidth: selectedAmb ? 1 : 0,
                      borderColor: safeHexAlpha(colors.primary, '55'),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(10.5),
                        fontWeight: '700',
                        color: selectedAmb ? colors.primary : colors.textSecondary,
                      }}
                    >
                      {isZh ? getLocalizedZenAmbientLabel(m.id, language) : m.id === 'none' ? intlUi.ambientNone : m.shortIcon}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(6) }}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '上一首' : tx(language, '⏮ Prev')}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  stepTrack(-1);
                }}
                style={{
                  paddingHorizontal: rl.isNarrowCover ? rs(8) : rs(10),
                  paddingVertical: vs(8),
                  borderRadius: rs(10),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                  {rl.isNarrowCover ? '⏮' : isZh ? '⏮ 上一首' : tx(language, '⏮ Prev')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '後退 15 秒' : isZh ? '后退 15 秒' : tx(language, 'Rewind 15s')}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                onPress={() => void seekBySeconds(-15)}
                style={{
                  paddingHorizontal: rl.isNarrowCover ? rs(7) : rs(9),
                  paddingVertical: vs(8),
                  borderRadius: rs(10),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary }}>
                  {'↺15s'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? (isHant ? '暫停' : isZh ? '暂停' : tx(language, '⏸ Pause')) : isHant ? '開始聆聽' : isZh ? '开始聆听' : tx(language, '▶ Listen')}
                accessibilityState={{ busy: loadingPct !== null }}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                onPress={() => void togglePlayPause()}
                style={{
                  paddingHorizontal: rl.isNarrowCover ? rs(16) : rs(20),
                  paddingVertical: vs(10),
                  borderRadius: rs(999),
                  backgroundColor: colors.primary,
                }}
              >
                {loadingPct !== null ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={{ fontSize: fs(13.5), fontWeight: '800', color: '#FFF' }}>
                    {rl.isNarrowCover
                      ? isPlaying ? '⏸' : '▶'
                      : isPlaying ? (isHant ? '⏸ 暫停' : isZh ? '⏸ 暂停' : tx(language, '⏸ Pause')) : isHant ? '▶ 開始聆聽' : isZh ? '▶ 开始聆听' : tx(language, '▶ Listen')}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '快進 15 秒' : isZh ? '快进 15 秒' : tx(language, 'Forward 15s')}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                onPress={() => void seekBySeconds(15)}
                style={{
                  paddingHorizontal: rl.isNarrowCover ? rs(7) : rs(9),
                  paddingVertical: vs(8),
                  borderRadius: rs(10),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary }}>
                  {'15s↻'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '下一首' : tx(language, 'Next ⏭')}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  stepTrack(1);
                }}
                style={{
                  paddingHorizontal: rl.isNarrowCover ? rs(8) : rs(10),
                  paddingVertical: vs(8),
                  borderRadius: rs(10),
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                  {rl.isNarrowCover ? '⏭' : isZh ? '下一首 ⏭' : tx(language, 'Next ⏭')}
                </Text>
              </TouchableOpacity>
            </View>

            <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flexWrap: 'wrap' }}>
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
                {isHant ? '🌙 睡前漸弱停音：' : isZh ? '🌙 睡前渐弱停音：' : tx(language, "🌙 Sleep:")}
              </Text>
              {SLEEP_MINUTES.map((m) => {
                const sLabel = m === 0 ? (isHant ? '不定時' : isZh ? '不定时' : intlUi.sleepOff) : `${m}m`;
                return (
                  <TouchableOpacity
                    key={m}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: sleepMin === m }}
                    accessibilityLabel={sLabel}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      startSleepTimer(m);
                    }}
                    style={{
                      paddingHorizontal: rs(8),
                      paddingVertical: vs(3),
                      borderRadius: rs(8),
                      backgroundColor: sleepMin === m ? safeHexAlpha(colors.primary, '24') : colors.backgroundSecondary,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(11),
                        fontWeight: '700',
                        fontVariant: ['tabular-nums'],
                        color: sleepMin === m ? colors.primary : colors.textSecondary,
                      }}
                    >
                      {sLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {sleepRemSec !== null && (
                <Text style={{ fontSize: fs(11), color: colors.primary, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                  {`(${Math.ceil(sleepRemSec / 60)}m)`}
                </Text>
              )}
            </View>
          </View>
        </View>
      </Modal>
      )}

      <ListeningPosterModal
        visible={posterModalVisible && !readerModalVisible}
        onClose={closePosterSafely}
        titleZh={selectedItem.titleZh}
        authorZh={selectedItem.authorZh}
        verseText={isPosterVisible ? liveLineText : ''}
        plays={heatCounts[selectedItem.id] || 0}
        positionMs={isPosterVisible ? positionMs : 0}
        colors={colors}
        isZh={isZh}
      />
    </View>
  );
});
