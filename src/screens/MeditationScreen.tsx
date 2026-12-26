import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Alert,
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  ScrollView,
  Platform,
  Modal,
  AppState,
  AppStateStatus,
  Keyboard,
} from 'react-native';
import { Audio } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { AppNavigationProp, RootTabParamList } from '../navigation/types';
import { useApp } from '../context/AppContext';
import { useSocial } from '../context/SocialContext';
import { fs, rs, vs, useResponsiveLayout } from '../theme/responsive';
import { safeHexAlpha as themeSafeHexAlpha } from '../theme/colors';
import { calculatePeriodStats } from '../utils/leaderboardStats';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MeditationShareCard } from '../components/MeditationShareCard';
import { MeditationAnalyticsCard } from '../components/MeditationAnalyticsCard';
import { MeditationAnimation } from '../components/MeditationAnimation';
import { OnlineMeditatorsList } from '../components/OnlineMeditatorsList';
import { NicknameEditField } from '../components/NicknameEditField';
import { HeartLampPool } from '../components/HeartLampPool';
import { VitalityTransmutationModal } from '../components/VitalityTransmutationModal';
import { StillMind7DayModal } from '../components/StillMind7DayModal';
import {
  getLocalDateString,
  isChineseLanguage,
  isTraditionalChineseLanguage,
} from '../utils/date';
import { saveMindfulMinutesToAppleHealth } from '../services/nativeHealth';
import { getVitalityPhaseAt } from '../utils/vitalityReset';
import {
  EAR_ORGAN_DURATIONS_MIN,
  EAR_ORGAN_STAGES,
  canStartMeditationMode,
  formatMeditationDurationLabel,
  getMeditationModeMeta,
  getMeditationModeStageAt,
  getStageTransitionWoodenFishStrikes,
  toZhHantMeditationModeText,
  type MeditationModeId,
} from '../utils/meditationModes';
import {
  CANTONGQI_DAILY_LOG_KEY,
  getCantongqiHourEntry,
  getCantongqiHourStageAt,
  getCantongqiSlotByHour,
  getCantongqiSlotByIndex,
  getCantongqiStageAt,
  getDailyAnchorForShichen,
  getFirePhaseMeta,
  localizeCantongqiStage,
  toZhHantCantongqiText,
} from '../utils/cantongqi';
import {
  CHINESE_VOICE_DIALECTS,
  buildMeditationVoiceIntro,
  buildStageTransitionVoiceCue,
  getDefaultChineseVoiceDialect,
  getVoiceGuideUiStrings,
  resolveMeditationGuidedVoiceVolume,
  resolveVoiceAssetLanguageKey,
  type ChineseVoiceDialect,
} from '../utils/meditationVoiceScript';
import {
  prefetchMeditationVoiceClips,
  speakMeditationOutline,
  stopMeditationVoice,
} from '../services/meditationVoice';
import {
  DEFAULT_MOKUGYO_TEMPO,
  DEFAULT_SCRIPTURE_ID,
  DEFAULT_SCRIPTURE_PLAYBACK_RATE,
  DEFAULT_SCRIPTURE_VOLUME,
  MEDITATION_SCRIPTURES,
  MOKUGYO_TEMPO_OPTIONS,
  SCRIPTURE_PLAYBACK_RATES,
  SCRIPTURE_VOLUME_STEPS,
  formatScriptureRateLabel,
  formatSleepCountdown,
  getMokugyoTempoLabel,
  getMokugyoTempoMeta,
  getScriptureMeta,
  getScriptureShortLabel,
  getScriptureSubtitle,
  getScriptureUiStrings,
  isScriptureChantingAvailableForLanguage,
  isValidMokugyoTempoId,
  isValidScriptureId,
  isValidScripturePlaybackRate,
  type MokugyoTempoId,
  type ScriptureId,
  type ScripturePlaybackRate,
  type ScriptureSleepTimerId,
  type ScriptureTrackId,
} from '../utils/meditationScriptures';
import {
  setScriptureDuckedForVoice,
  setScriptureLanguage,
  setScriptureMokugyoTempo,
  setScripturePassCompleteListener,
  setScripturePausedForVoice,
  setScripturePlaybackRate,
  setScriptureProgressListener,
  setScriptureSleepTimer,
  setScriptureSleepTimerAutoStopListener,
  setScriptureSleepTimerListener,
  setScriptureTrackInfoListener,
  setScriptureVolume,
  seekScriptureByRatio,
  skipScriptureTrack,
  startLiturgyPlayback,
  startScripturePlayback,
  stopScripturePlayback,
  resolvePreferredMeditationScriptureIdForLanguage,
  type ScriptureSleepTimerState,
} from '../services/meditationScriptureAudio';
import { normalizeIntlAudioLang } from '../data/intlClassicsCatalog';
import { loadIntlClassicsForLanguage } from '../services/intlClassicsSync';
import { ScriptureStatsModal } from '../components/ScriptureStatsModal';
import { ScriptureVerseSealModal } from '../components/ScriptureVerseSealModal';
import { IncenseBurnTimer } from '../components/IncenseBurnTimer';
import { BreathworkNapModal, type BreathworkNapTab } from '../components/BreathworkNapModal';
import type { BreathworkProtocolId } from '../utils/breathworkStudio';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import { AudioGuideLibraryModal } from '../components/AudioGuideLibraryModal';
import type { AudioGuideCategory } from '../data/scriptureAudioGuides';
import {
  BREATH_HAPTIC_PRESETS,
  getBreathHapticCue,
  toZhHantBreathHapticText,
  type BreathHapticPresetId,
} from '../utils/breathHapticPattern';
import type { LiturgyItem } from '../utils/scriptureLiturgy';
import { buildScriptureListeningSummary } from '../utils/scriptureListeningStats';
import { getSacredSiteById } from '../data/sacredSites';
import {
  formatTempleAffiliationBadge,
  isValidTempleAffiliation,
} from '../utils/templeAffiliation';
import { getMeditationShareCopy } from '../utils/meditationShareFormat';
import { ZenIcon } from '../components/ZenIcon';
import {
  MeditationConfigSheets,
  type ActiveConfigSheet,
} from '../components/MeditationConfigSheets';
import { ScriptureReaderModal } from '../components/ScriptureReaderModal';
import {
  getMeditationPresetLabel,
  loadMeditationPresets,
  localizeBackgroundSoundLabel,
  localizeMixerPresetLabel,
  localizeTimerVisualMode,
  saveCustomMeditationPreset,
  type MeditationPreset,
  type MixerPresetId,
} from '../utils/meditationPresets';
import {
  clearNowPlayingInfo,
  subscribeNowPlayingCommands,
  updateNowPlayingInfo,
} from '../services/nowPlaying';
import {
  claimAudioChannel,
  getActiveAudioChannel,
  registerAudioChannel,
  releaseAudioChannel,
} from '../services/audioCoordinator';
import { syncMeditationLiveActivity } from '../services/widgetBridge';
import {
  getActiveTimedLineIndex,
  getDefaultAcousticMargins,
  splitClassicIntoTimedLines,
} from '../utils/syncedClassicReader';
import type { Language } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';

async function disposeSoundSafely(sound: Audio.Sound | null | undefined): Promise<void> {
  if (!sound) return;
  try {
    sound.setOnPlaybackStatusUpdate(null);
  } catch {}
  await sound.stopAsync().catch(() => {});
  await sound.unloadAsync().catch(() => {});
}

const MEDITATION_CLASSICS_TEXTS = require('../data/classics1200Texts.json') as Record<string, string>;

const MEDITATION_DURATION_KEY = '@guowu_meditation_duration';
const MEDITATION_SOUND_KEY = '@guowu_meditation_sound';
const MEDITATION_MIXER_KEY = '@guowu_meditation_mixer';
const BG_CROSSFADE_MS = 2500;
const BG_CROSSFADE_STEPS = 10;

const DURATIONS = [1, 5, 10, 15, 30, 60, 120, 180, 300];
const VOLUME_STEPS = [0.25, 0.5, 0.75, 1.0] as const;

type BackgroundSound = 'none' | 'insects' | 'ocean' | 'rain' | 'birds';
type LocalizedSoundLabel = Record<'zh' | 'en' | 'es', string> & Partial<Record<Language, string>>;

const BACKGROUND_SOUNDS: Record<BackgroundSound, LocalizedSoundLabel> = {
  none: { zh: '无', 'zh-Hant': '無', en: 'None', es: 'Ninguno' },
  insects: { zh: '🦗 虫鸣', 'zh-Hant': '🦗 蟲鳴', en: '🦗 Insects', es: '🦗 Insectos' },
  ocean: { zh: '🌊 海潮', 'zh-Hant': '🌊 海潮', en: '🌊 Ocean', es: '🌊 Océano' },
  rain: { zh: '🌧️ 雨声', 'zh-Hant': '🌧️ 雨聲', en: '🌧️ Rain', es: '🌧️ Lluvia' },
  birds: { zh: '🐦 鸟鸣', 'zh-Hant': '🐦 鳥鳴', en: '🐦 Birds', es: '🐦 Pájaros' },
};

const MIXER_PRESETS: Array<{
  id: MixerPresetId;
  zh: string;
  zhHant: string;
  en: string;
  es: string;
  soundA: BackgroundSound;
  volA: number;
  soundB: BackgroundSound;
  volB: number;
}> = [
  { id: 'rainy_temple', zh: '雨夜古刹', zhHant: '雨夜古剎', en: 'Rainy Temple', es: 'Templo Lluvia', soundA: 'rain', volA: 0.5, soundB: 'insects', volB: 0.25 },
  { id: 'dawn_coast', zh: '晨林听涛', zhHant: '晨林聽濤', en: 'Dawn Coast', es: 'Costa Alba', soundA: 'ocean', volA: 0.5, soundB: 'birds', volB: 0.5 },
  { id: 'pine_mist', zh: '清幽山寺', zhHant: '清幽山寺', en: 'Pine Mist', es: 'Bruma Bosque', soundA: 'birds', volA: 0.5, soundB: 'rain', volB: 0.25 },
];

export const MeditationScreen: React.FC = React.memo(() => {
  const insets = useSafeAreaInsets();
  const {
    t,
    addPractice,
    stats,
    settings,
    checkInRecords,
    practiceRecords,
    colors,
    isDarkMode,
    language,
    isBillingEnabled,
    isLiteUnlocked,
    openProStore,
    vitalityStats,
    stillMindProgress,
    scriptureListeningStats,
    recordScriptureListeningPass,
  } = useApp();
  const rl = useResponsiveLayout();
  const social = useSocial();
  const navigation = useNavigation<AppNavigationProp>();
  const route = useRoute<RouteProp<RootTabParamList, 'Meditation'>>();
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhMode = (s: string) => (isHant ? toZhHantMeditationModeText(s) : s);
  const zhCantongqi = (s: string) => (isHant ? toZhHantCantongqiText(s) : s);
  const safeHexAlpha = themeSafeHexAlpha;
  const [selectedDuration, setSelectedDuration] = useState(15);
  const [earOrganDurationMin, setEarOrganDurationMin] = useState<number>(30);
  const [isScrubbingAnalytics, setIsScrubbingAnalytics] = useState<boolean>(false);
  const [activeMode, setActiveMode] = useState<MeditationModeId>('standard');
  const [cantongqiShichenIndex, setCantongqiShichenIndex] = useState<number>(
    () => getCantongqiSlotByHour(new Date().getHours()).shichenIndex
  );
  const [cantongqiHour, setCantongqiHour] = useState<number>(() => new Date().getHours());
  const [backgroundSound, setBackgroundSound] = useState<BackgroundSound>('none');
  const [secondarySound, setSecondarySound] = useState<BackgroundSound>('none');
  const [primaryVolume, setPrimaryVolume] = useState<number>(0.5);
  const [secondaryVolume, setSecondaryVolume] = useState<number>(0.25);
  const [hapticBreathEnabled, setHapticBreathEnabled] = useState<boolean>(false);
  const [stageWoodenFishEnabled, setStageWoodenFishEnabled] = useState<boolean>(true);
  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState<boolean>(true);
  const [voiceDialect, setVoiceDialect] = useState<ChineseVoiceDialect>(() =>
    getDefaultChineseVoiceDialect(language)
  );
  const [isSpeakingIntro, setIsSpeakingIntro] = useState<boolean>(false);
  const [scriptureId, setScriptureId] = useState<ScriptureId>(DEFAULT_SCRIPTURE_ID);
  const [scriptureVolume, setScriptureVolumeState] = useState<number>(DEFAULT_SCRIPTURE_VOLUME);
  const [scriptureRate, setScriptureRateState] = useState<ScripturePlaybackRate>(
    DEFAULT_SCRIPTURE_PLAYBACK_RATE
  );
  const [sleepTimerState, setSleepTimerState] = useState<ScriptureSleepTimerState>({
    mode: 'off',
    remainingMs: null,
    active: false,
  });
  const [isPreviewingScripture, setIsPreviewingScripture] = useState<boolean>(false);
  const [isScripturePausedInSession, setIsScripturePausedInSession] = useState<boolean>(false);
  const [activeMixTrackId, setActiveMixTrackId] = useState<ScriptureTrackId | null>(null);
  const [mokugyoTempo, setMokugyoTempo] = useState<MokugyoTempoId>(DEFAULT_MOKUGYO_TEMPO);
  const [showActiveScripturePanel, setShowActiveScripturePanel] = useState<boolean>(false);
  const [showSoundPicker, setShowSoundPicker] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showVitalityModal, setShowVitalityModal] = useState(false);
  const [vitalityModalInitialStep, setVitalityModalInitialStep] = useState<'session' | 'seal'>('session');
  const [vitalityCompletedSec, setVitalityCompletedSec] = useState(0);
  const [showStillMindModal, setShowStillMindModal] = useState(false);
  const [focusStageMode, setFocusStageMode] = useState(true);
  const [activeConfigSheet, setActiveConfigSheet] = useState<ActiveConfigSheet>(null);
  const [presets, setPresets] = useState<MeditationPreset[]>([]);
  const [showReaderModal, setShowReaderModal] = useState(false);
  const [readerTrackId, setReaderTrackId] = useState<ScriptureTrackId>('diamond_sutra');
  const [scriptureDownloadPct, setScriptureDownloadPct] = useState<number | null>(null);
  const [showScriptureStatsModal, setShowScriptureStatsModal] = useState(false);
  const [timerVisualMode, setTimerVisualMode] = useState<'digital' | 'incense'>('digital');
  const [breathHapticPreset, setBreathHapticPreset] = useState<BreathHapticPresetId>('office_446');
  const breathHapticPresetRef = useRef<BreathHapticPresetId>('office_446');
  breathHapticPresetRef.current = breathHapticPreset;
  const [showVerseSealModal, setShowVerseSealModal] = useState(false);
  const [verseSealTrackId, setVerseSealTrackId] = useState<ScriptureTrackId | null>(null);
  const [showBreathworkModal, setShowBreathworkModal] = useState(false);
  const [breathworkInitialTab, setBreathworkInitialTab] = useState<BreathworkNapTab>('breathwork');
  const [breathworkInitialProtocol, setBreathworkInitialProtocol] = useState<BreathworkProtocolId>('dao_408');
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearModalSwapTimer(modalSwapTimerRef), []);
  const [showAudioGuidesModal, setShowAudioGuidesModal] = useState(false);
  const [audioGuideInitialCategory, setAudioGuideInitialCategory] =
    useState<AudioGuideCategory>('classic_guide');
  const [audioGuideInitialTrackId, setAudioGuideInitialTrackId] =
    useState<ScriptureTrackId | undefined>(undefined);
  const [liveScriptureProgress, setLiveScriptureProgress] = useState<{
    trackId: ScriptureTrackId;
    coveragePct: number;
    positionRatio?: number;
    completedInPass: boolean;
  } | null>(null);
  const recordPassRef = useRef(recordScriptureListeningPass);
  recordPassRef.current = recordScriptureListeningPass;
  const [showSocial, setShowSocial] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [hasActiveSession, setHasActiveSession] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bellSoundRef = useRef<Audio.Sound | null>(null);
  const bellSoundGenRef = useRef(0);
  const woodenFishSoundRef = useRef<Audio.Sound | null>(null);
  const woodenFishGenRef = useRef(0);
  const stageCueTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const stageWoodenFishEnabledRef = useRef<boolean>(true);
  const voiceGuideEnabledRef = useRef<boolean>(true);
  const voiceDialectRef = useRef<ChineseVoiceDialect>(getDefaultChineseVoiceDialect(language));
  const hasExplicitDialectRef = useRef<boolean>(false);
  const voiceIntroTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeVoiceYieldRef = useRef<'none' | 'stage_pause' | 'stage_duck'>('none');
  const lastStageIndexRef = useRef<number | null>(null);
  const scriptureIdRef = useRef<ScriptureId>(DEFAULT_SCRIPTURE_ID);
  const scriptureVolumeRef = useRef<number>(DEFAULT_SCRIPTURE_VOLUME);
  const scriptureRateRef = useRef<ScripturePlaybackRate>(DEFAULT_SCRIPTURE_PLAYBACK_RATE);
  const mokugyoTempoRef = useRef<MokugyoTempoId>(DEFAULT_MOKUGYO_TEMPO);
  const isScripturePausedInSessionRef = useRef<boolean>(false);
  isScripturePausedInSessionRef.current = isScripturePausedInSession;
  const isPreviewingScriptureRef = useRef<boolean>(false);
  isPreviewingScriptureRef.current = isPreviewingScripture;
  const isSpeakingIntroRef = useRef<boolean>(false);
  isSpeakingIntroRef.current = isSpeakingIntro;
  const languageRef = useRef<Language>(language);
  languageRef.current = language;
  const prevAudioLangRef = useRef<Language>(language);
  const [intlMeditationTrackIds, setIntlMeditationTrackIds] = useState<Set<string>>(() => new Set());
  const intlMeditationTrackIdsRef = useRef<Set<string>>(intlMeditationTrackIds);
  intlMeditationTrackIdsRef.current = intlMeditationTrackIds;
  const scriptureAvailable = isScriptureChantingAvailableForLanguage(language);
  const scriptureAvailableRef = useRef<boolean>(scriptureAvailable);
  scriptureAvailableRef.current = scriptureAvailable;
  const activeScriptureMeta = getScriptureMeta(scriptureId);
  const activeMokugyoTempoMeta = getMokugyoTempoMeta(mokugyoTempo);
  const scriptureUi = getScriptureUiStrings(language);
  const voiceUi = getVoiceGuideUiStrings(language);
  const activeDialectOption = CHINESE_VOICE_DIALECTS.find((d) => d.id === voiceDialect);
  const activeDialectLabel = activeDialectOption
    ? isHant
      ? activeDialectOption.labelZhHant
      : activeDialectOption.labelZh
    : '';
  const activeSoundRef = useRef<Audio.Sound | null>(null);
  const standbySoundRef = useRef<Audio.Sound | null>(null);
  const secondaryAudioRef = useRef<Audio.Sound | null>(null);
  const primaryVolumeRef = useRef(0.5);
  primaryVolumeRef.current = primaryVolume;
  const backgroundSoundRef = useRef<BackgroundSound>('none');
  backgroundSoundRef.current = backgroundSound;
  const getGuidedVoiceVolume = () =>
    resolveMeditationGuidedVoiceVolume({
      scriptureId: scriptureIdRef.current,
      scriptureVolume: scriptureVolumeRef.current,
      backgroundSound: backgroundSoundRef.current,
      primaryVolume: primaryVolumeRef.current,
    });
  const hapticTickRef = useRef(0);
  const sessionStartMsRef = useRef(0);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const crossfadingRef = useRef(false);
  const audioSessionIdRef = useRef(0);
  const interruptMeditationRef = useRef<() => Promise<void>>(async () => {});
  const isTimerRunningRef = useRef(false);
  const endTimeRef = useRef<number>(0);
  const selectedDurationRef = useRef(15);
  const activeModeRef = useRef<MeditationModeId>('standard');
  const cantongqiShichenRef = useRef<number>(cantongqiShichenIndex);
  const cantongqiHourRef = useRef<number>(cantongqiHour);
  const activeTotalSecRef = useRef<number>(900);
  const lastLaunchTokenRef = useRef<number>(0);
  const completingRef = useRef(false);
  const hapticBreathEnabledRef = useRef<boolean>(false);
  hapticBreathEnabledRef.current = hapticBreathEnabled;
  const startingTimerRef = useRef(false);
  const stoppingRef = useRef(false);
  const practiceRecordsRef = useRef(practiceRecords);
  practiceRecordsRef.current = practiceRecords;
  const addPracticeRef = useRef(addPractice);
  addPracticeRef.current = addPractice;
  const completeSessionRef = useRef<() => Promise<void>>(async () => {});
  const scrollRef = useRef<ScrollView>(null);
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  const getSoundLabel = (sound: BackgroundSound) => {
    const safeSound: BackgroundSound = Object.prototype.hasOwnProperty.call(BACKGROUND_SOUNDS, sound)
      ? sound
      : 'none';
    return localizeBackgroundSoundLabel(safeSound, language, 'short_icon');
  };

  useEffect(() => {
    selectedDurationRef.current = selectedDuration;
  }, [selectedDuration]);

  useEffect(() => {
    const prevLang = prevAudioLangRef.current;
    prevAudioLangRef.current = language;
    const isZhLocale = (l: string) => {
      const low = (l || '').toLowerCase().replace(/_/g, '-');
      return low === 'zh' || low.startsWith('zh-');
    };
    const isZhPrev = isZhLocale(prevLang);
    const isZhNext = isZhLocale(language);
    const audioLangChanged =
      prevLang !== language &&
      (isZhPrev !== isZhNext ||
        (!isZhNext && normalizeIntlAudioLang(prevLang) !== normalizeIntlAudioLang(language)));

    const shouldReloadActiveScripture = () =>
      audioLangChanged &&
      (isTimerRunningRef.current || isPreviewingScriptureRef.current) &&
      scriptureIdRef.current !== 'none' &&
      !isScripturePausedInSessionRef.current &&
      getActiveAudioChannel() === 'meditation';

    setScriptureLanguage(language);
    if (!hasExplicitDialectRef.current) {
      const next = getDefaultChineseVoiceDialect(language);
      voiceDialectRef.current = next;
      setVoiceDialect(next);
    }
    if (isZhNext) {
      const empty = new Set<string>();
      intlMeditationTrackIdsRef.current = empty;
      setIntlMeditationTrackIds(empty);
      if (shouldReloadActiveScripture()) {
        void startScripturePlayback(
          scriptureIdRef.current,
          scriptureVolumeRef.current,
          (trackId) => {
            if (isMountedRef.current) setActiveMixTrackId(trackId);
          },
          {
            startPausedForVoice: activeVoiceYieldRef.current === 'stage_pause',
            startDuckedForVoice:
              isSpeakingIntroRef.current && activeVoiceYieldRef.current === 'stage_duck',
            mokugyoTempo: mokugyoTempoRef.current,
            playbackRate: scriptureRateRef.current,
            onDownloadProgress: (pct) => {
              if (isMountedRef.current) setScriptureDownloadPct(pct);
            },
            language,
          }
        ).catch(() => {});
      }
      return;
    }
    let alive = true;
    void loadIntlClassicsForLanguage(normalizeIntlAudioLang(language))
      .then(({ tracks }) => {
        if (!alive) return;
        const ids = new Set(tracks.map((t) => t.id));
        intlMeditationTrackIdsRef.current = ids;
        setIntlMeditationTrackIds(ids);
        if (
          ids.size > 0 &&
          scriptureIdRef.current !== 'none' &&
          scriptureIdRef.current !== 'all_mix' &&
          !ids.has(scriptureIdRef.current)
        ) {
          const resolved = resolvePreferredMeditationScriptureIdForLanguage(
            scriptureIdRef.current,
            ids,
            language
          );
          if (resolved !== scriptureIdRef.current) {
            scriptureIdRef.current = resolved;
            setScriptureId(resolved);
            void persistMixer({ scriptureId: resolved });
          }
        }
        if (shouldReloadActiveScripture() && isMountedRef.current) {
          void startScripturePlayback(
            scriptureIdRef.current,
            scriptureVolumeRef.current,
            (trackId) => {
              if (isMountedRef.current) setActiveMixTrackId(trackId);
            },
            {
              startPausedForVoice: activeVoiceYieldRef.current === 'stage_pause',
              startDuckedForVoice:
                isSpeakingIntroRef.current && activeVoiceYieldRef.current === 'stage_duck',
              mokugyoTempo: mokugyoTempoRef.current,
              playbackRate: scriptureRateRef.current,
              onDownloadProgress: (pct) => {
                if (isMountedRef.current) setScriptureDownloadPct(pct);
              },
              language,
            }
          ).catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [language]);

  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  useEffect(() => {
    cantongqiShichenRef.current = cantongqiShichenIndex;
  }, [cantongqiShichenIndex]);

  useEffect(() => {
    cantongqiHourRef.current = cantongqiHour;
  }, [cantongqiHour]);

  useEffect(() => {
    primaryVolumeRef.current = primaryVolume;
  }, [primaryVolume]);

  useEffect(() => {
    const params = route?.params as
      | {
          launchMode?: MeditationModeId;
          durationMin?: number;
          autoStart?: boolean;
          launchToken?: number;
          shichenIndex?: number;
          hour?: number;
          recommendedSound?: BackgroundSound;
          scriptureId?: ScriptureId;
          mokugyoTempo?: MokugyoTempoId;
        }
      | undefined;
    if (!params?.launchToken || params.launchToken === lastLaunchTokenRef.current) {
      return;
    }
    lastLaunchTokenRef.current = params.launchToken;
    const requestedMode: MeditationModeId = params.launchMode || 'standard';
    if (!canStartMeditationMode(requestedMode, settings.vitalityProfile)) {
      setVitalityModalInitialStep('session');
      setShowVitalityModal(true);
      return;
    }
    const modeMeta = getMeditationModeMeta(requestedMode);
    let resolvedSound = params.recommendedSound;
    if (requestedMode === 'cantongqi_alchemy') {
      const targetHour =
        typeof params.hour === 'number'
          ? ((Math.floor(params.hour) % 24) + 24) % 24
          : new Date().getHours();
      cantongqiHourRef.current = targetHour;
      setCantongqiHour(targetHour);
      const slot =
        typeof params.shichenIndex === 'number'
          ? getCantongqiSlotByIndex(params.shichenIndex)
          : getCantongqiSlotByHour(targetHour);
      cantongqiShichenRef.current = slot.shichenIndex;
      setCantongqiShichenIndex(slot.shichenIndex);
      if (!resolvedSound) {
        resolvedSound = slot.recommendedSound;
      }
    }
    const targetDuration =
      typeof params.durationMin === 'number' && params.durationMin > 0
        ? params.durationMin
        : modeMeta.defaultDurationMin;

    activeModeRef.current = requestedMode;
    setActiveMode(requestedMode);
    selectedDurationRef.current = targetDuration;
    setSelectedDuration(targetDuration);
    if (isValidScriptureId(params.scriptureId)) {
      scriptureIdRef.current = params.scriptureId;
      setScriptureId(params.scriptureId);
    }
    if (isValidMokugyoTempoId(params.mokugyoTempo)) {
      mokugyoTempoRef.current = params.mokugyoTempo;
      setMokugyoTempo(params.mokugyoTempo);
    }
    void saveSettings(targetDuration);
    const scrollTid = setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 80);

    if (params.autoStart) {
      startTimer(targetDuration, requestedMode, resolvedSound);
    }
    return () => clearTimeout(scrollTid);
  }, [route?.params, settings.vitalityProfile]);

  const canPlayMeditationBell = () => {
    const ch = getActiveAudioChannel();
    return ch === null || ch === 'meditation';
  };

  // 播放钟声（用于完成和暂停）
  const playBellSound = async () => {
    if (!isMountedRef.current || !canPlayMeditationBell()) return;
    const myBellGen = ++bellSoundGenRef.current;
    try {
      if (bellSoundRef.current) {
        const prev = bellSoundRef.current;
        bellSoundRef.current = null;
        prev.setOnPlaybackStatusUpdate(null);
        await prev.stopAsync().catch(() => {});
        await prev.unloadAsync().catch(() => {});
      }
      if (bellSoundGenRef.current !== myBellGen || !isMountedRef.current || !canPlayMeditationBell()) {
        return;
      }
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/temple_bell.mp3'),
        { shouldPlay: true, volume: 1.0 }
      );
      if (bellSoundGenRef.current !== myBellGen || !isMountedRef.current || !canPlayMeditationBell()) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        return;
      }
      bellSoundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          if (bellSoundRef.current === sound) {
            bellSoundRef.current = null;
          }
          sound.setOnPlaybackStatusUpdate(null);
          void sound.unloadAsync().catch(() => {});
        } else if (!status.isLoaded && status.error) {
          if (bellSoundRef.current === sound) {
            bellSoundRef.current = null;
          }
          sound.setOnPlaybackStatusUpdate(null);
          void sound.unloadAsync().catch(() => {});
        }
      });
    } catch (error) {
      if (__DEV__) console.error('Error playing bell sound:', error);
    }
  };

  // 停止并释放 4 阶段木鱼提示音与定时队列
  const clearWoodenFishCues = async () => {
    woodenFishGenRef.current += 1;
    for (const tid of stageCueTimeoutsRef.current) {
      clearTimeout(tid);
    }
    stageCueTimeoutsRef.current = [];
    const existing = woodenFishSoundRef.current;
    woodenFishSoundRef.current = null;
    if (existing) {
      try {
        existing.setOnPlaybackStatusUpdate(null);
        await existing.stopAsync().catch(() => {});
        await existing.unloadAsync().catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
    }
  };

  // 播放柔和空腔木鱼声（支持连敲 1 / 2 / 3 声用于阶段转换提示与试听）
  const playWoodenFishStrikes = async (strikes: number) => {
    if (!Number.isFinite(strikes) || strikes <= 0) return;
    if (!isMountedRef.current || !canPlayMeditationBell()) return;
    const count = Math.min(3, Math.floor(strikes));
    try {
      await clearWoodenFishCues();
      const myFishGen = ++woodenFishGenRef.current;
      if (!isMountedRef.current || !canPlayMeditationBell()) return;
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/wooden_fish.mp3'),
        { shouldPlay: true, volume: 0.42 }
      );
      if (
        woodenFishGenRef.current !== myFishGen ||
        !isMountedRef.current ||
        !canPlayMeditationBell()
      ) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        return;
      }
      woodenFishSoundRef.current = sound;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});

      for (let i = 1; i < count; i += 1) {
        const tid = setTimeout(() => {
          if (
            woodenFishGenRef.current !== myFishGen ||
            woodenFishSoundRef.current !== sound ||
            !isMountedRef.current ||
            !canPlayMeditationBell()
          ) {
            return;
          }
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
          void sound.setPositionAsync(0).then(() => sound.playAsync()).catch(() => {});
        }, i * 520);
        stageCueTimeoutsRef.current.push(tid);
      }

      const unloadTid = setTimeout(() => {
        if (woodenFishSoundRef.current === sound) {
          woodenFishSoundRef.current = null;
          void sound.unloadAsync().catch(() => {});
        }
      }, (count - 1) * 520 + 1150);
      stageCueTimeoutsRef.current.push(unloadTid);
    } catch (error) {
      if (__DEV__) console.error('Error playing wooden fish sound:', error);
    }
  };

  // 停止开场 AI 语音纲要播报并解除读经避让暂停
  const clearVoiceIntro = async (options?: { keepScriptureYield?: boolean }) => {
    if (voiceIntroTimeoutRef.current) {
      clearTimeout(voiceIntroTimeoutRef.current);
      voiceIntroTimeoutRef.current = null;
    }
    if (!options?.keepScriptureYield) {
      activeVoiceYieldRef.current = 'none';
    }
    setIsSpeakingIntro(false);
    await stopMeditationVoice();
    if (!options?.keepScriptureYield) {
      void setScripturePausedForVoice(false);
      void setScriptureDuckedForVoice(false);
    }
  };

  // 第 1 阶段开场语音：读经严格暂停，确保第 1 阶段引导词与经文语音零重叠
  const triggerVoiceOutline = async (
    mode: MeditationModeId,
    durationMin: number,
    dialectOverride?: ChineseVoiceDialect
  ) => {
    const activeLang = languageRef.current;
    const script = buildMeditationVoiceIntro({
      mode,
      durationMin,
      language: activeLang,
      cantongqiHour: cantongqiHourRef.current,
      stageWoodenFishEnabled: stageWoodenFishEnabledRef.current,
    });
    const assetLangKey = resolveVoiceAssetLanguageKey(
      activeLang,
      dialectOverride ?? voiceDialectRef.current
    );
    activeVoiceYieldRef.current = 'stage_pause';
    await setScripturePausedForVoice(true);
    try {
      await speakMeditationOutline({
        text: script.text,
        bcp47Locale: script.bcp47Locale,
        clipKey: script.clipKey,
        language: assetLangKey,
        clipUrl: script.clipUrl,
        volume: getGuidedVoiceVolume(),
        onStart: () => {
          if (isMountedRef.current) setIsSpeakingIntro(true);
        },
        onDone: () => {
          activeVoiceYieldRef.current = 'none';
          if (isMountedRef.current) setIsSpeakingIntro(false);
          void setScripturePausedForVoice(false);
        },
      });
    } catch {
      activeVoiceYieldRef.current = 'none';
      if (isMountedRef.current) setIsSpeakingIntro(false);
      void setScripturePausedForVoice(false);
    }
  };

  // 第 2 / 3 阶段（中间2阶段）：背景持续播放并将经文音量压至最低，播毕平滑回升
  // 第 4 阶段（收工阶段）：与第 1 阶段相同，严格暂停读经确保零重叠
  const triggerStageVoiceCue = async (
    mode: MeditationModeId,
    stageIndex: number
  ) => {
    const activeLang = languageRef.current;
    const isMiddleStage = stageIndex === 1 || stageIndex === 2;
    const cue = buildStageTransitionVoiceCue({
      mode,
      stageIndex,
      language: activeLang,
      cantongqiHour: cantongqiHourRef.current,
    });
    if (!cue) {
      activeVoiceYieldRef.current = 'none';
      if (isMiddleStage) {
        void setScriptureDuckedForVoice(false);
      } else {
        void setScripturePausedForVoice(false);
      }
      return;
    }
    const assetLangKey = resolveVoiceAssetLanguageKey(activeLang, voiceDialectRef.current);
    const releaseYield = () => {
      activeVoiceYieldRef.current = 'none';
      if (isMountedRef.current) setIsSpeakingIntro(false);
      if (isMiddleStage) {
        void setScriptureDuckedForVoice(false);
      } else {
        void setScripturePausedForVoice(false);
      }
    };

    if (isMiddleStage) {
      activeVoiceYieldRef.current = 'stage_duck';
      await setScriptureDuckedForVoice(true);
    } else {
      activeVoiceYieldRef.current = 'stage_pause';
      await setScripturePausedForVoice(true);
    }

    try {
      await speakMeditationOutline({
        text: cue.text,
        bcp47Locale: cue.bcp47Locale,
        clipKey: cue.clipKey,
        language: assetLangKey,
        clipUrl: cue.clipUrl,
        volume: getGuidedVoiceVolume(),
        onStart: () => {
          if (isMountedRef.current) setIsSpeakingIntro(true);
        },
        onDone: releaseYield,
      });
    } catch {
      releaseYield();
    }
  };

  // 停止背景音乐（安全卸载双轨实例与淡化定时器）
  const stopBackgroundSound = async (): Promise<number> => {
    const sessionId = ++audioSessionIdRef.current;
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
    crossfadingRef.current = false;

    const sounds = [activeSoundRef.current, standbySoundRef.current, secondaryAudioRef.current];
    activeSoundRef.current = null;
    standbySoundRef.current = null;
    secondaryAudioRef.current = null;

    await Promise.all(
      sounds.map(async (sound) => {
        if (!sound) return;
        try {
          sound.setOnPlaybackStatusUpdate(null);
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
        } catch (e) {
          // Ignore
        }
      })
    );
    return sessionId;
  };

  const getSoundAssetSource = (sound: BackgroundSound) => {
    if (sound === 'insects') return require('../../assets/sounds/insects.mp3');
    if (sound === 'ocean') return require('../../assets/sounds/ocean.mp3');
    if (sound === 'rain') return require('../../assets/sounds/rain.mp3');
    if (sound === 'birds') return require('../../assets/sounds/birds.mp3');
    return null;
  };

  // A/B 双轨等响度交叉淡化，彻底消除循环接缝与 seek 停顿
  const runCrossfade = async (outgoing: Audio.Sound, incoming: Audio.Sound, sessionId: number) => {
    if (crossfadingRef.current || audioSessionIdRef.current !== sessionId) return;
    crossfadingRef.current = true;
    outgoing.setOnPlaybackStatusUpdate(null);

    try {
      await incoming.setPositionAsync(0);
      await incoming.setVolumeAsync(0);
      await incoming.playAsync();
    } catch (error) {
      crossfadingRef.current = false;
      return;
    }

    if (audioSessionIdRef.current !== sessionId) {
      crossfadingRef.current = false;
      return;
    }

    let step = 0;
    const stepMs = Math.max(50, Math.floor(BG_CROSSFADE_MS / BG_CROSSFADE_STEPS));
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
    fadeIntervalRef.current = setInterval(() => {
      if (audioSessionIdRef.current !== sessionId) {
        if (fadeIntervalRef.current) {
          clearInterval(fadeIntervalRef.current);
          fadeIntervalRef.current = null;
        }
        crossfadingRef.current = false;
        return;
      }

      step += 1;
      const progress = Math.min(1, step / BG_CROSSFADE_STEPS);
      const targetVol = primaryVolumeRef.current;
      const inVol = targetVol * Math.sin((progress * Math.PI) / 2);
      const outVol = targetVol * Math.cos((progress * Math.PI) / 2);

      void incoming.setVolumeAsync(inVol).catch(() => {});
      void outgoing.setVolumeAsync(outVol).catch(() => {});

      if (step >= BG_CROSSFADE_STEPS) {
        if (fadeIntervalRef.current) {
          clearInterval(fadeIntervalRef.current);
          fadeIntervalRef.current = null;
        }
        void (async () => {
          try {
            await outgoing.stopAsync();
            await outgoing.setPositionAsync(0);
            await outgoing.setVolumeAsync(0);
          } catch (e) {
            // Ignore
          }
          if (audioSessionIdRef.current !== sessionId) {
            crossfadingRef.current = false;
            return;
          }
          activeSoundRef.current = incoming;
          standbySoundRef.current = outgoing;
          crossfadingRef.current = false;
          attachLoopMonitor(incoming, outgoing, sessionId);
        })();
      }
    }, stepMs);
  };

  const attachLoopMonitor = (active: Audio.Sound, standby: Audio.Sound, sessionId: number) => {
    active.setOnPlaybackStatusUpdate((status) => {
      if (audioSessionIdRef.current !== sessionId || !status.isLoaded) return;

      if (
        status.durationMillis &&
        status.durationMillis > BG_CROSSFADE_MS + 1000 &&
        status.positionMillis >= status.durationMillis - BG_CROSSFADE_MS &&
        !crossfadingRef.current
      ) {
        void runCrossfade(active, standby, sessionId);
        return;
      }

      // 兜底：若系统延迟触发，立即切到备用轨继续播放
      if (status.didJustFinish && !crossfadingRef.current) {
        active.setOnPlaybackStatusUpdate(null);
        void (async () => {
          try {
            await standby.setPositionAsync(0);
            await standby.setVolumeAsync(primaryVolumeRef.current);
            await standby.playAsync();
            await active.setPositionAsync(0);
            await active.setVolumeAsync(0);
          } catch (e) {
            return;
          }
          if (audioSessionIdRef.current !== sessionId) return;
          activeSoundRef.current = standby;
          standbySoundRef.current = active;
          attachLoopMonitor(standby, active, sessionId);
        })();
      }
    });
  };

  // 播放双轨自定义混音背景音乐（主音轨无损淡化 + 环境副音叠加）
  const playBackgroundSound = async (
    sound: BackgroundSound,
    soundB: BackgroundSound = secondarySound,
    volA: number = primaryVolume,
    volB: number = secondaryVolume
  ) => {
    try {
      const sessionId = await stopBackgroundSound();
      if (audioSessionIdRef.current !== sessionId) return;
      const effectiveSoundB = isLiteUnlocked ? soundB : 'none';
      if (sound === 'none' && effectiveSoundB === 'none') return;

      const sourceA = getSoundAssetSource(sound);
      const sourceB = getSoundAssetSource(effectiveSoundB);

      if (sourceA) {
        const [resA, resB] = await Promise.allSettled([
          Audio.Sound.createAsync(sourceA, {
            shouldPlay: false,
            volume: volA,
            isLooping: false,
            progressUpdateIntervalMillis: 250,
          }),
          Audio.Sound.createAsync(sourceA, {
            shouldPlay: false,
            volume: 0,
            isLooping: false,
            progressUpdateIntervalMillis: 250,
          }),
        ]);

        if (resA.status !== 'fulfilled' || resB.status !== 'fulfilled') {
          if (resA.status === 'fulfilled') {
            await resA.value.sound.stopAsync().catch(() => {});
            await resA.value.sound.unloadAsync().catch(() => {});
          }
          if (resB.status === 'fulfilled') {
            await resB.value.sound.stopAsync().catch(() => {});
            await resB.value.sound.unloadAsync().catch(() => {});
          }
          return;
        }

        const trackA = resA.value.sound;
        const trackB = resB.value.sound;

        if (audioSessionIdRef.current !== sessionId) {
          await Promise.all([disposeSoundSafely(trackA), disposeSoundSafely(trackB)]);
          return;
        }

        activeSoundRef.current = trackA;
        standbySoundRef.current = trackB;
        attachLoopMonitor(trackA, trackB, sessionId);
        await trackA.playAsync();
        if (audioSessionIdRef.current !== sessionId) {
          if (activeSoundRef.current === trackA) activeSoundRef.current = null;
          if (standbySoundRef.current === trackB) standbySoundRef.current = null;
          await Promise.all([disposeSoundSafely(trackA), disposeSoundSafely(trackB)]);
          return;
        }
      }

      if (sourceB) {
        const { sound: layerB } = await Audio.Sound.createAsync(sourceB, {
          shouldPlay: false,
          volume: volB,
          isLooping: true,
        });
        if (audioSessionIdRef.current !== sessionId) {
          await layerB.stopAsync().catch(() => {});
          await layerB.unloadAsync().catch(() => {});
          return;
        }
        secondaryAudioRef.current = layerB;
        await layerB.playAsync();
        if (audioSessionIdRef.current !== sessionId) {
          if (secondaryAudioRef.current === layerB) secondaryAudioRef.current = null;
          await layerB.stopAsync().catch(() => {});
          await layerB.unloadAsync().catch(() => {});
          return;
        }
      }
    } catch (error) {
      if (__DEV__) console.error('Error playing background sound:', error);
    }
  };

  useEffect(() => {
    let kbTid: ReturnType<typeof setTimeout> | null = null;
    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      if (kbTid) clearTimeout(kbTid);
      kbTid = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => {
      if (kbTid) clearTimeout(kbTid);
      showSub.remove();
    };
  }, []);

  useEffect(() => {
    // 配置音频
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    }).catch((err) => {
      if (__DEV__) console.error(err);
    });

    loadSettings();
    void loadMeditationPresets()
      .then((list) => {
        if (isMountedRef.current) setPresets(list);
      })
      .catch(() => {});

    setScriptureProgressListener((evt) => {
      setLiveScriptureProgress(evt);
    });
    setScripturePassCompleteListener((evt) => {
      void Promise.resolve(recordPassRef.current(evt)).catch(() => {});
      setLiveScriptureProgress(null);
      if (evt.completed) {
        setVerseSealTrackId(evt.trackId);
        if (!isTimerRunningRef.current) {
          setShowVerseSealModal(true);
        }
      }
    });
    setScriptureSleepTimerListener((st) => {
      setSleepTimerState(st);
    });
    setScriptureSleepTimerAutoStopListener(() => {
      setIsPreviewingScripture(false);
      setActiveMixTrackId(null);
    });
    setScriptureTrackInfoListener((info) => {
      if (!info) {
        void clearNowPlayingInfo();
        return;
      }
      const meta = getScriptureMeta(info.trackId);
      const lang = languageRef.current;
      const isHantLoc = isTraditionalChineseLanguage(lang);
      const zhLoc = isChineseLanguage(lang);
      const title =
        isHantLoc
          ? meta.titleZhHant
          : zhLoc
          ? meta.titleZh
          : getScriptureShortLabel(meta, lang);
      const traditionLabel =
        isHantLoc
          ? `${meta.tradition === 'daoist' ? '道家經典' : '佛法經典'} · 過午不食`
          : zhLoc
          ? `${meta.tradition === 'daoist' ? '道家经典' : '佛法经典'} · 过午不食`
          : `${meta.tradition === 'daoist' ? 'Daoist Classic' : 'Buddhist Classic'} · NoonFast`;
      const rawText = zhLoc ? MEDITATION_CLASSICS_TEXTS[info.trackId] : '';
      const timingId = zhLoc ? info.trackId : undefined;
      const timed = rawText ? splitClassicIntoTimedLines(rawText, timingId) : [];
      const activeIdx = timed.length > 0
        ? getActiveTimedLineIndex(
            timed,
            info.elapsedSec * 1000,
            info.durationSec * 1000,
            getDefaultAcousticMargins(info.durationSec * 1000, timingId)
          )
        : -1;
      const activeLine = activeIdx >= 0 ? timed[activeIdx]?.text?.trim() : '';
      const artist = activeLine ? `♪ ${activeLine}` : traditionLabel;
      void updateNowPlayingInfo({
        title,
        artist,
        durationSec: info.durationSec,
        elapsedSec: info.elapsedSec,
        isPlaying: info.isPlaying,
      });
    });

    const unsubAudioChannel = registerAudioChannel('meditation', () => interruptMeditationRef.current());

    const unsubNowPlaying = subscribeNowPlayingCommands((cmd) => {
      const active = getActiveAudioChannel();
      if (active && active !== 'meditation') return;
      if (cmd === 'next' || cmd === 'previous') {
        if (!isTimerRunningRef.current && !isPreviewingScriptureRef.current) return;
        void (async () => {
          if (!(await claimAudioChannel('meditation'))) return;
          if (!isMountedRef.current || (!isTimerRunningRef.current && !isPreviewingScriptureRef.current)) {
            releaseAudioChannel('meditation');
            return;
          }
          const switchedTrack = await skipScriptureTrack(cmd, (pct) => {
            if (isMountedRef.current) setScriptureDownloadPct(pct);
          });
          if (!isMountedRef.current || !switchedTrack) {
            if (!isTimerRunningRef.current) releaseAudioChannel('meditation');
            return;
          }
          setIsScripturePausedInSession(false);
          setActiveMixTrackId(switchedTrack);
          if (scriptureIdRef.current !== 'all_mix') {
            scriptureIdRef.current = switchedTrack;
            setScriptureId(switchedTrack);
            void persistMixer({ scriptureId: switchedTrack });
          }
          void recordTodayScriptureListeningOnce(
            scriptureIdRef.current === 'all_mix' ? 'all_mix' : switchedTrack
          );
        })();
        return;
      }

      if (!isTimerRunningRef.current && !isPreviewingScriptureRef.current) return;
      if (scriptureIdRef.current === 'none') return;

      if (cmd === 'pause') {
        if (isTimerRunningRef.current) {
          setIsScripturePausedInSession(true);
        } else {
          setIsPreviewingScripture(false);
          setActiveMixTrackId(null);
          releaseAudioChannel('meditation');
        }
        void stopScripturePlayback();
      } else if (cmd === 'play' || (cmd === 'toggle' && isScripturePausedInSessionRef.current)) {
        void (async () => {
          if (!(await claimAudioChannel('meditation'))) return;
          if (!isMountedRef.current || (!isTimerRunningRef.current && !isPreviewingScriptureRef.current)) {
            releaseAudioChannel('meditation');
            return;
          }
          setIsScripturePausedInSession(false);
          void startScripturePlayback(
            scriptureIdRef.current,
            scriptureVolumeRef.current,
            (trackId) => {
              if (isMountedRef.current) setActiveMixTrackId(trackId);
            },
            {
              startPausedForVoice: activeVoiceYieldRef.current === 'stage_pause',
              startDuckedForVoice:
                isSpeakingIntroRef.current && activeVoiceYieldRef.current === 'stage_duck',
              mokugyoTempo: mokugyoTempoRef.current,
              playbackRate: scriptureRateRef.current,
              onDownloadProgress: (pct) => {
                if (isMountedRef.current) setScriptureDownloadPct(pct);
              },
              language: languageRef.current,
            }
          ).catch(() => {});
        })();
      } else if (cmd === 'toggle') {
        if (isTimerRunningRef.current) {
          setIsScripturePausedInSession(true);
        } else {
          setIsPreviewingScripture(false);
          setActiveMixTrackId(null);
          releaseAudioChannel('meditation');
        }
        void stopScripturePlayback();
      }
    });

    // Connect to social and go online
    social.connect();
    social.goOnline('meditation');

    // Auto-publish leaderboard stats
    if (stats && checkInRecords) {
      const entry = calculatePeriodStats(
        social.userId, social.nickname,
        checkInRecords, practiceRecords,
        stats.currentStreak,
      );
      social.publishLeaderboardStats(entry);
    }

    // 监听应用状态变化
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      setScriptureProgressListener(null);
      setScripturePassCompleteListener(null);
      setScriptureSleepTimerListener(null);
      setScriptureSleepTimerAutoStopListener(null);
      setScriptureTrackInfoListener(null);
      cleanup();
      unsubAudioChannel();
      unsubNowPlaying();
      subscription.remove();
      // Don't disconnect - keep WebSocket alive for other tabs (leaderboard, chat)
    };
  }, []);

  // 处理应用状态变化（后台/前台）
  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (nextAppState === 'active' && isTimerRunningRef.current && endTimeRef.current > 0) {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      if (remaining <= 0) {
        setTimeLeft(0);
        void completeSessionRef.current();
      } else {
        setTimeLeft(remaining);
      }
    }
  };

  const cleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    isTimerRunningRef.current = false;
    endTimeRef.current = 0;
    lastStageIndexRef.current = null;
    setIsPreviewingScripture(false);
    setIsScripturePausedInSession(false);
    setShowActiveScripturePanel(false);
    setActiveMixTrackId(null);
    void syncMeditationLiveActivity({
      active: false,
      startTimeMs: 0,
      endTimeMs: 0,
      durationMinutes: 0,
      stageTitleZh: '',
      stageTitleEn: '',
      subtitleZh: '',
      subtitleEn: '',
      language: languageRef.current,
    });
    void clearNowPlayingInfo();
    releaseAudioChannel('meditation');
    bellSoundGenRef.current += 1;
    const bell = bellSoundRef.current;
    bellSoundRef.current = null;
    if (bell) {
      void disposeSoundSafely(bell);
    }
    void clearVoiceIntro();
    void clearWoodenFishCues();
    void stopScripturePlayback();
    stopBackgroundSound();
  };

  const loadSettings = async () => {
    try {
      const savedDuration = await AsyncStorage.getItem(MEDITATION_DURATION_KEY);
      if (savedDuration) {
        const parsedDur = parseInt(savedDuration, 10);
        if (Number.isFinite(parsedDur) && parsedDur > 0 && parsedDur <= 600) {
          setSelectedDuration(parsedDur);
          selectedDurationRef.current = parsedDur;
        }
      }
      const savedMixer = await AsyncStorage.getItem(MEDITATION_MIXER_KEY);
      if (savedMixer) {
        const parsed = JSON.parse(savedMixer);
        if (parsed.soundA) setBackgroundSound(parsed.soundA);
        if (parsed.soundB) setSecondarySound(parsed.soundB);
        if (typeof parsed.volA === 'number' && Number.isFinite(parsed.volA)) {
          const clampedVolA = Math.min(1, Math.max(0, parsed.volA));
          setPrimaryVolume(clampedVolA);
          primaryVolumeRef.current = clampedVolA;
        }
        if (typeof parsed.volB === 'number' && Number.isFinite(parsed.volB)) {
          setSecondaryVolume(Math.min(1, Math.max(0, parsed.volB)));
        }
        if (typeof parsed.hapticBreath === 'boolean') {
          setHapticBreathEnabled(parsed.hapticBreath);
          hapticBreathEnabledRef.current = parsed.hapticBreath;
        }
        if (parsed.timerVisualMode === 'digital' || parsed.timerVisualMode === 'incense') {
          setTimerVisualMode(parsed.timerVisualMode);
        }
        if (
          parsed.breathHapticPreset === 'dao_408' ||
          parsed.breathHapticPreset === 'office_423' ||
          parsed.breathHapticPreset === 'office_446' ||
          parsed.breathHapticPreset === 'deep_478'
        ) {
          setBreathHapticPreset(parsed.breathHapticPreset);
          breathHapticPresetRef.current = parsed.breathHapticPreset;
        }
        if (typeof parsed.stageWoodenFish === 'boolean') {
          setStageWoodenFishEnabled(parsed.stageWoodenFish);
          stageWoodenFishEnabledRef.current = parsed.stageWoodenFish;
        }
        if (typeof parsed.voiceGuide === 'boolean') {
          setVoiceGuideEnabled(parsed.voiceGuide);
          voiceGuideEnabledRef.current = parsed.voiceGuide;
        }
        if (
          typeof parsed.voiceDialect === 'string' &&
          CHINESE_VOICE_DIALECTS.some((d) => d.id === parsed.voiceDialect)
        ) {
          hasExplicitDialectRef.current = true;
          voiceDialectRef.current = parsed.voiceDialect as ChineseVoiceDialect;
          setVoiceDialect(parsed.voiceDialect as ChineseVoiceDialect);
        }
        if (isValidScriptureId(parsed.scriptureId)) {
          scriptureIdRef.current = parsed.scriptureId;
          setScriptureId(parsed.scriptureId);
        }
        if (typeof parsed.scriptureVolume === 'number' && Number.isFinite(parsed.scriptureVolume)) {
          const clampedScVol = Math.min(1, Math.max(0, parsed.scriptureVolume));
          scriptureVolumeRef.current = clampedScVol;
          setScriptureVolumeState(clampedScVol);
        }
        if (isValidScripturePlaybackRate(parsed.scriptureRate)) {
          scriptureRateRef.current = parsed.scriptureRate;
          setScriptureRateState(parsed.scriptureRate);
        }
        if (isValidMokugyoTempoId(parsed.scriptureMokugyoTempo)) {
          mokugyoTempoRef.current = parsed.scriptureMokugyoTempo;
          setMokugyoTempo(parsed.scriptureMokugyoTempo);
        }
      } else {
        const savedSound = await AsyncStorage.getItem(MEDITATION_SOUND_KEY);
        if (savedSound && (savedSound === 'none' || savedSound === 'insects' || savedSound === 'ocean' || savedSound === 'rain' || savedSound === 'birds')) {
          setBackgroundSound(savedSound as BackgroundSound);
        }
      }
    } catch (error) {
      if (__DEV__) console.error('Error loading meditation settings:', error);
    }
  };

  const persistMixer = async (next: {
    soundA?: BackgroundSound;
    soundB?: BackgroundSound;
    volA?: number;
    volB?: number;
    hapticBreath?: boolean;
    stageWoodenFish?: boolean;
    voiceGuide?: boolean;
    voiceDialect?: ChineseVoiceDialect;
    scriptureId?: ScriptureId;
    scriptureVolume?: number;
    scriptureRate?: ScripturePlaybackRate;
    scriptureMokugyoTempo?: MokugyoTempoId;
    timerVisualMode?: 'digital' | 'incense';
    breathHapticPreset?: BreathHapticPresetId;
  }) => {
    const payload = {
      soundA: next.soundA ?? backgroundSound,
      soundB: next.soundB ?? secondarySound,
      volA: next.volA ?? primaryVolume,
      volB: next.volB ?? secondaryVolume,
      hapticBreath: next.hapticBreath ?? hapticBreathEnabled,
      stageWoodenFish: next.stageWoodenFish ?? stageWoodenFishEnabledRef.current,
      voiceGuide: next.voiceGuide ?? voiceGuideEnabledRef.current,
      voiceDialect: next.voiceDialect ?? voiceDialectRef.current,
      scriptureId: next.scriptureId ?? scriptureIdRef.current,
      scriptureVolume: next.scriptureVolume ?? scriptureVolumeRef.current,
      scriptureRate: next.scriptureRate ?? scriptureRateRef.current,
      scriptureMokugyoTempo: next.scriptureMokugyoTempo ?? mokugyoTempoRef.current,
      timerVisualMode: next.timerVisualMode ?? timerVisualMode,
      breathHapticPreset: next.breathHapticPreset ?? breathHapticPresetRef.current,
    };
    await AsyncStorage.setItem(MEDITATION_MIXER_KEY, JSON.stringify(payload)).catch(() => {});
    await AsyncStorage.setItem(MEDITATION_SOUND_KEY, payload.soundA).catch(() => {});
  };

  const saveSettings = async (duration: number) => {
    try {
      await AsyncStorage.setItem(MEDITATION_DURATION_KEY, duration.toString());
    } catch (error) {
      if (__DEV__) console.error('Error saving meditation settings:', error);
    }
  };

  const persistCantongqiCompletion = async (shichenIdx: number) => {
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
      const map: Record<string, { anchors: string[]; shichens: number[] }> =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, { anchors: string[]; shichens: number[] }>)
          : {};
      const rawEntry = Object.prototype.hasOwnProperty.call(map, today) ? map[today] : undefined;
      const existingAnchors = Array.isArray(rawEntry?.anchors) ? rawEntry.anchors : [];
      const existingShichens = Array.isArray(rawEntry?.shichens) ? rawEntry.shichens : [];
      const anchorId = getDailyAnchorForShichen(shichenIdx);
      const anchors = Array.from(new Set([...existingAnchors, anchorId]));
      const shichens = Array.from(new Set([...existingShichens, shichenIdx]));
      map[today] = { anchors, shichens };
      const dateKeys = Object.keys(map).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
      if (dateKeys.length > 90) {
        for (const staleKey of dateKeys.slice(0, dateKeys.length - 90)) {
          delete map[staleKey];
        }
      }
      await AsyncStorage.setItem(CANTONGQI_DAILY_LOG_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage write error
    }
  };

  const startTimer = async (
    overrideDurationMin?: number,
    overrideMode?: MeditationModeId,
    overrideSound?: BackgroundSound
  ) => {
    if (startingTimerRef.current) return;
    const mode = overrideMode ?? activeModeRef.current;
    if (!canStartMeditationMode(mode, settings.vitalityProfile)) {
      setVitalityModalInitialStep('session');
      setShowVitalityModal(true);
      return;
    }

    startingTimerRef.current = true;
    try {
      const stillAudioOwner = await claimAudioChannel('meditation');
      if (!stillAudioOwner) return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const durationMin = overrideDurationMin ?? selectedDurationRef.current;
      const totalSeconds = durationMin * 60;
      const modeMeta = getMeditationModeMeta(mode);
      const fallbackCantongqiSound: BackgroundSound =
        mode === 'cantongqi_alchemy'
          ? getCantongqiSlotByIndex(cantongqiShichenRef.current).recommendedSound
          : modeMeta.recommendedSound;
      const effectiveSoundA: BackgroundSound =
        backgroundSound !== 'none' ? backgroundSound : (overrideSound ?? fallbackCantongqiSound);

      if (effectiveSoundA !== backgroundSound) {
        setBackgroundSound(effectiveSoundA);
        void persistMixer({ soundA: effectiveSoundA });
      }

      activeModeRef.current = mode;
      setActiveMode(mode);
      completingRef.current = false;
      selectedDurationRef.current = durationMin;
      setSelectedDuration(durationMin);
      activeTotalSecRef.current = totalSeconds;
      sessionStartMsRef.current = Date.now();
      hapticTickRef.current = 0;
      lastStageIndexRef.current = 0;
      endTimeRef.current = Date.now() + totalSeconds * 1000;
      isTimerRunningRef.current = true;
      setTimeLeft(totalSeconds);
      setHasActiveSession(true);
      setIsTimerRunning(true);

      // 开始时播放钟声
      void playBellSound();

      // 同步锁屏灵动岛（iOS Live Activity）与锁屏播放器控制（Now Playing）
      const activeScriptureTitleZh =
        scriptureIdRef.current !== 'none'
          ? getScriptureShortLabel(getScriptureMeta(scriptureIdRef.current), isHant ? 'zh-Hant' : 'zh')
          : zhMode(modeMeta.titleZh);
      const localizedModeTitle = tx(languageRef.current, modeMeta.titleEn);
      const activeScriptureTitleEn =
        scriptureIdRef.current !== 'none'
          ? tx(
              languageRef.current,
              getScriptureShortLabel(getScriptureMeta(scriptureIdRef.current), languageRef.current)
            )
          : localizedModeTitle;
      void syncMeditationLiveActivity({
        active: true,
        startTimeMs: sessionStartMsRef.current,
        endTimeMs: endTimeRef.current,
        durationMinutes: durationMin,
        stageTitleZh: zhMode(modeMeta.titleZh),
        stageTitleEn: localizedModeTitle,
        subtitleZh: activeScriptureTitleZh,
        subtitleEn: activeScriptureTitleEn,
        language: languageRef.current,
      });
      if (scriptureIdRef.current !== 'none') {
        void updateNowPlayingInfo({
          title: isHant
            ? `${activeScriptureTitleZh} · 禪修打坐`
            : isZh
            ? `${activeScriptureTitleZh} · 禅修打坐`
            : `${activeScriptureTitleEn} · NoonFast`,
          artist: isHant ? '過午不食 · NoonFast' : isZh ? '过午不食 · NoonFast' : 'NoonFast',
          durationSec: totalSeconds,
          elapsedSec: 0,
          isPlaying: true,
        });
      }

      // 钟声余韵 1.6s 后按当前语言播报第 1 阶段详情，并预缓存第 2/3/4 阶段音频
      void clearVoiceIntro({ keepScriptureYield: voiceGuideEnabledRef.current });
      if (voiceGuideEnabledRef.current) {
        activeVoiceYieldRef.current = 'stage_pause';
        if (mode !== 'standard') {
          const stageClips: Array<{ clipKey: string; language: string; clipUrl: string }> = [];
          const assetLangKey = resolveVoiceAssetLanguageKey(languageRef.current, voiceDialectRef.current);
          const intro = buildMeditationVoiceIntro({
            mode,
            durationMin,
            language: languageRef.current,
            cantongqiHour: cantongqiHourRef.current,
          });
          stageClips.push({ clipKey: intro.clipKey, language: assetLangKey, clipUrl: intro.clipUrl });
          for (const stIdx of [1, 2, 3]) {
            const cue = buildStageTransitionVoiceCue({
              mode,
              stageIndex: stIdx,
              language: languageRef.current,
              cantongqiHour: cantongqiHourRef.current,
            });
            if (cue) stageClips.push({ clipKey: cue.clipKey, language: assetLangKey, clipUrl: cue.clipUrl });
          }
          void prefetchMeditationVoiceClips(stageClips);
        }
        if (voiceIntroTimeoutRef.current) {
          clearTimeout(voiceIntroTimeoutRef.current);
          voiceIntroTimeoutRef.current = null;
        }
        voiceIntroTimeoutRef.current = setTimeout(() => {
          if (isTimerRunningRef.current && voiceGuideEnabledRef.current) {
            void triggerVoiceOutline(mode, durationMin);
          } else {
            activeVoiceYieldRef.current = 'none';
            void setScripturePausedForVoice(false);
          }
        }, 1600);
      }

      // 开始播放双轨混音背景音乐
      void playBackgroundSound(effectiveSoundA, secondarySound, primaryVolume, secondaryVolume);

      // 第 1 阶段开场语音期间先暂停经文，待第 1 阶段语音结束后自然开诵（零重叠）
      setIsPreviewingScripture(false);
      setIsScripturePausedInSession(false);
      setShowActiveScripturePanel(false);
      setActiveMixTrackId(null);
      if (scriptureAvailableRef.current && scriptureIdRef.current !== 'none') {
        void startScripturePlayback(
          scriptureIdRef.current,
          scriptureVolumeRef.current,
          (trackId) => {
            if (isMountedRef.current) setActiveMixTrackId(trackId);
          },
          {
            startPausedForVoice: voiceGuideEnabledRef.current,
            mokugyoTempo: mokugyoTempoRef.current,
            playbackRate: scriptureRateRef.current,
            onDownloadProgress: (pct) => {
              if (isMountedRef.current) setScriptureDownloadPct(pct);
            },
            language: languageRef.current,
          }
        );
        void recordTodayScriptureListeningOnce(scriptureIdRef.current);
      } else {
        void stopScripturePlayback();
      }

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      timerRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setTimeLeft(remaining);
        hapticTickRef.current += 1;
        if (hapticBreathEnabledRef.current) {
          const cue = getBreathHapticCue(hapticTickRef.current, breathHapticPresetRef.current);
          if (cue.haptic === 'light') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          } else if (cue.haptic === 'medium') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          } else if (cue.haptic === 'heavy') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          }
        }
        if (remaining > 0) {
          const elapsedSecs = Math.max(0, totalSeconds - remaining);
          const currentStageIdx =
            mode === 'cantongqi_alchemy'
              ? getCantongqiHourStageAt(cantongqiHourRef.current, elapsedSecs, totalSeconds).stepIndex
              : getMeditationModeStageAt(mode, elapsedSecs, totalSeconds).stageIndex;
          const strikes = getStageTransitionWoodenFishStrikes(lastStageIndexRef.current, currentStageIdx);
          if (currentStageIdx >= 0) {
            lastStageIndexRef.current = currentStageIdx;
          }
          if (strikes > 0) {
            const fishEnabled = stageWoodenFishEnabledRef.current;
            const pendingStageCue = voiceGuideEnabledRef.current
              ? buildStageTransitionVoiceCue({
                  mode,
                  stageIndex: currentStageIdx,
                  language: languageRef.current,
                  cantongqiHour: cantongqiHourRef.current,
                })
              : null;
            const isMiddleStage = currentStageIdx === 1 || currentStageIdx === 2;
            if (pendingStageCue) {
              if (isMiddleStage) {
                // 中间2个阶段（第2/3阶段）：背景持续播放，并将经文音量压至最低
                activeVoiceYieldRef.current = 'stage_duck';
                void setScriptureDuckedForVoice(true);
              } else {
                // 收工阶段（第4阶段）：严格暂停读经确保零重叠
                activeVoiceYieldRef.current = 'stage_pause';
                void setScripturePausedForVoice(true);
              }
            }
            if (fishEnabled) {
              void playWoodenFishStrikes(strikes);
            }
            if (voiceGuideEnabledRef.current) {
              if (voiceIntroTimeoutRef.current) {
                clearTimeout(voiceIntroTimeoutRef.current);
                voiceIntroTimeoutRef.current = null;
              }
              const voiceDelayMs = fishEnabled ? (strikes - 1) * 520 + 650 : 0;
              voiceIntroTimeoutRef.current = setTimeout(() => {
                if (isTimerRunningRef.current && voiceGuideEnabledRef.current) {
                  void triggerStageVoiceCue(mode, currentStageIdx);
                } else if (pendingStageCue) {
                  activeVoiceYieldRef.current = 'none';
                  if (isMiddleStage) {
                    void setScriptureDuckedForVoice(false);
                  } else {
                    void setScripturePausedForVoice(false);
                  }
                }
              }, voiceDelayMs);
            }
          }
        } else {
          void completeSessionRef.current();
        }
      }, 1000);
    } finally {
      startingTimerRef.current = false;
    }
  };

  const recordTodayScriptureListeningOnce = async (trackId: ScriptureId) => {
    if (trackId === 'none') return;
    const today = getLocalDateString();
    const alreadyLogged = practiceRecordsRef.current.some(
      (r) => r.date === today && r.type === 'scripture_listening'
    );
    if (!alreadyLogged) {
      try {
        await addPracticeRef.current('scripture_listening', undefined, undefined, {
          scriptureId: trackId,
        });
      } catch {
        /* ignore storage errors */
      }
    }
  };

  const handleSelectScriptureInSession = async (nextId: ScriptureId) => {
    void Haptics.selectionAsync().catch(() => {});
    scriptureIdRef.current = nextId;
    setScriptureId(nextId);
    void persistMixer({ scriptureId: nextId });
    if (nextId === 'none') {
      setIsScripturePausedInSession(false);
      setActiveMixTrackId(null);
      void stopScripturePlayback();
      return;
    }
    if (!(await claimAudioChannel('meditation'))) return;
    if (!isTimerRunningRef.current) {
      releaseAudioChannel('meditation');
      return;
    }
    if (scriptureIdRef.current !== nextId) return;
    setIsScripturePausedInSession(false);
    void startScripturePlayback(
      nextId,
      scriptureVolumeRef.current,
      (trackId) => {
        if (isMountedRef.current) setActiveMixTrackId(trackId);
      },
      {
        startPausedForVoice: activeVoiceYieldRef.current === 'stage_pause',
        startDuckedForVoice:
          isSpeakingIntroRef.current && activeVoiceYieldRef.current === 'stage_duck',
        mokugyoTempo: mokugyoTempoRef.current,
        playbackRate: scriptureRateRef.current,
        onDownloadProgress: (pct) => {
          if (isMountedRef.current) setScriptureDownloadPct(pct);
        },
        language: languageRef.current,
      }
    );
    void recordTodayScriptureListeningOnce(nextId);
  };

  const syncLiveAudioIfRunning = (
    nextA: BackgroundSound,
    nextB: BackgroundSound,
    nextVolA: number,
    nextVolB: number
  ) => {
    primaryVolumeRef.current = nextVolA;
    if (isTimerRunningRef.current) {
      void playBackgroundSound(nextA, nextB, nextVolA, nextVolB);
    }
  };

  const completeSession = async () => {
    if (completingRef.current || !isTimerRunningRef.current || stoppingRef.current) return;
    completingRef.current = true;
    try {
      isTimerRunningRef.current = false;
      endTimeRef.current = 0;
      const finishedMode = activeModeRef.current;
      const totalSecs = activeTotalSecRef.current || selectedDurationRef.current * 60;

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      setIsTimerRunning(false);
      setHasActiveSession(false);

      // 停止背景音乐、阶段木鱼队列、经典诵经与语音播报
      lastStageIndexRef.current = null;
      setIsPreviewingScripture(false);
      setIsScripturePausedInSession(false);
      setShowActiveScripturePanel(false);
      setActiveMixTrackId(null);
      void syncMeditationLiveActivity({
        active: false,
        startTimeMs: 0,
        endTimeMs: 0,
        durationMinutes: 0,
        stageTitleZh: '',
        stageTitleEn: '',
        subtitleZh: '',
        subtitleEn: '',
        language: languageRef.current,
      });
      void clearNowPlayingInfo();
      releaseAudioChannel('meditation');
      await clearVoiceIntro();
      await clearWoodenFishCues();
      await stopScripturePlayback();
      await stopBackgroundSound();

      await addPracticeRef.current('meditation', selectedDurationRef.current, undefined, {
        mode: finishedMode,
        scriptureId: scriptureIdRef.current !== 'none' ? scriptureIdRef.current : undefined,
      }).catch(() => {});
      if (settings.appleHealthEnabled && sessionStartMsRef.current > 0) {
        void saveMindfulMinutesToAppleHealth(sessionStartMsRef.current, Date.now()).catch(() => {});
      }

      // 播放钟声
      await playBellSound();

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

      if (finishedMode === 'cantongqi_alchemy') {
        void persistCantongqiCompletion(cantongqiShichenRef.current);
      }
      if (isMountedRef.current) {
        if (
          finishedMode === 'vitality_transmutation' &&
          canStartMeditationMode('vitality_transmutation', settings.vitalityProfile)
        ) {
          setVitalityCompletedSec(totalSecs);
          setVitalityModalInitialStep('seal');
          setShowVitalityModal(true);
        }
      }
    } finally {
      completingRef.current = false;
    }
  };
  completeSessionRef.current = completeSession;

  const stopTimer = async (opts?: { playEndBell?: boolean; skipClearNowPlaying?: boolean }) => {
    if (stoppingRef.current || completingRef.current) return;
    stoppingRef.current = true;
    try {
      const explicitOpts =
        opts && typeof opts === 'object' && ('playEndBell' in opts || 'skipClearNowPlaying' in opts)
          ? opts
          : undefined;
      const skipClearNowPlaying = Boolean(explicitOpts?.skipClearNowPlaying);
      const playEndBell = explicitOpts?.playEndBell !== false;

      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const finishedMode = activeModeRef.current;
      const totalSecs = activeTotalSecRef.current || selectedDurationRef.current * 60;
      const remaining = endTimeRef.current > 0
        ? Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000))
        : timeLeft;
      isTimerRunningRef.current = false;
      endTimeRef.current = 0;

      // 停止背景音乐、阶段木鱼队列、经典诵经与语音播报
      lastStageIndexRef.current = null;
      setIsPreviewingScripture(false);
      setIsScripturePausedInSession(false);
      setShowActiveScripturePanel(false);
      setActiveMixTrackId(null);
      void syncMeditationLiveActivity({
        active: false,
        startTimeMs: 0,
        endTimeMs: 0,
        durationMinutes: 0,
        stageTitleZh: '',
        stageTitleEn: '',
        subtitleZh: '',
        subtitleEn: '',
        language: languageRef.current,
      });
      if (!skipClearNowPlaying) {
        void clearNowPlayingInfo();
        releaseAudioChannel('meditation');
      }
      await clearVoiceIntro();
      await clearWoodenFishCues();
      await stopScripturePlayback();
      await stopBackgroundSound();

      const elapsedSecs = Math.max(0, totalSecs - remaining);
      const elapsedMinutes = Math.round(elapsedSecs / 60);
      if (elapsedMinutes > 0) {
        await addPracticeRef.current('meditation', elapsedMinutes, undefined, {
          mode: finishedMode,
          scriptureId: scriptureIdRef.current !== 'none' ? scriptureIdRef.current : undefined,
        });
        if (settings.appleHealthEnabled && sessionStartMsRef.current > 0) {
          void saveMindfulMinutesToAppleHealth(sessionStartMsRef.current, Date.now()).catch(() => {});
        }
      }

      // 播放钟声提示暂停（被打断切换至其他音频频道时不额外敲钟重叠）
      if (playEndBell) {
        await playBellSound();
      }

      if (finishedMode === 'cantongqi_alchemy' && elapsedSecs >= 60) {
        void persistCantongqiCompletion(cantongqiShichenRef.current);
      }
      if (isMountedRef.current) {
        setIsTimerRunning(false);
        setHasActiveSession(false);
        setTimeLeft(0);

        if (
          finishedMode === 'vitality_transmutation' &&
          elapsedSecs >= 60 &&
          canStartMeditationMode('vitality_transmutation', settings.vitalityProfile)
        ) {
          setVitalityCompletedSec(elapsedSecs);
          setVitalityModalInitialStep('seal');
          setShowVitalityModal(true);
        }
      }
    } finally {
      stoppingRef.current = false;
    }
  };

  const requestStopSession = () => {
    const totalSecs = activeTotalSecRef.current || selectedDurationRef.current * 60;
    const remaining =
      endTimeRef.current > 0
        ? Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000))
        : timeLeft;
    const elapsedSecs = Math.max(0, totalSecs - remaining);
    if (elapsedSecs >= 120 && remaining > 30) {
      const elapsedMins = Math.max(1, Math.round(elapsedSecs / 60));
      Alert.alert(
        isHant ? '結束本次打坐？' : isZh ? '结束本次打坐？' : tx(language, 'End Meditation Early?'),
        isHant
          ? `已靜坐 ${elapsedMins} 分鐘，確認提前結束並儲存本次修行記錄嗎？`
          : isZh
          ? `已静坐 ${elapsedMins} 分钟，确认提前结束并保存本次修行记录吗？`
          : txf(language, 'You have meditated {0} min. End now and save this session?', elapsedMins),
        [
          {
            text: isHant ? '繼續靜坐' : isZh ? '继续静坐' : tx(language, 'Keep Sitting'),
            style: 'cancel',
          },
          {
            text: isHant ? '結束並儲存' : isZh ? '结束并保存' : tx(language, 'End & Save'),
            style: 'destructive',
            onPress: () => {
              void stopTimer();
            },
          },
        ]
      );
      return;
    }
    void stopTimer();
  };

  interruptMeditationRef.current = async () => {
    if (isTimerRunningRef.current) {
      await stopTimer({ playEndBell: false, skipClearNowPlaying: true });
      return;
    }
    if (isPreviewingScriptureRef.current) {
      setIsPreviewingScripture(false);
      setActiveMixTrackId(null);
    }
    await Promise.all([
      clearVoiceIntro(),
      clearWoodenFishCues(),
      stopScripturePlayback(),
      stopBackgroundSound(),
    ]);
  };

  const applyPreset = (preset: MeditationPreset) => {
    void Haptics.selectionAsync().catch(() => {});
    const resolvedScriptureId = resolvePreferredMeditationScriptureIdForLanguage(
      preset.scriptureId,
      intlMeditationTrackIdsRef.current,
      languageRef.current
    );
    activeModeRef.current = preset.mode;
    setActiveMode(preset.mode);
    selectedDurationRef.current = preset.durationMin;
    setSelectedDuration(preset.durationMin);
    void saveSettings(preset.durationMin);
    scriptureIdRef.current = resolvedScriptureId;
    setScriptureId(resolvedScriptureId);
    mokugyoTempoRef.current = preset.mokugyoTempo;
    setMokugyoTempo(preset.mokugyoTempo);
    setBackgroundSound(preset.backgroundSound);
    voiceGuideEnabledRef.current = preset.voiceGuideEnabled;
    setVoiceGuideEnabled(preset.voiceGuideEnabled);
    void persistMixer({
      soundA: preset.backgroundSound,
      scriptureId: resolvedScriptureId,
      scriptureMokugyoTempo: preset.mokugyoTempo,
      voiceGuide: preset.voiceGuideEnabled,
    });
  };

  const handleSavePreset = async (customName: string) => {
    const modeLabel = zhMode(getMeditationModeMeta(activeMode).titleZh);
    const scLabel =
      scriptureId === 'none'
        ? ''
        : `·${getScriptureShortLabel(getScriptureMeta(scriptureId), isHant ? 'zh-Hant' : 'zh')}`;
    const fallbackZh = `${modeLabel}${scLabel} ${selectedDuration}分`;
    const nameZh = customName || fallbackZh;
    const next = await saveCustomMeditationPreset({
      nameZh,
      nameEn: customName || `${getMeditationModeMeta(activeMode).titleEn} · ${selectedDuration}m`,
      nameEs: customName || `${getMeditationModeMeta(activeMode).titleEs} · ${selectedDuration}m`,
      mode: activeMode,
      durationMin: selectedDuration,
      scriptureId,
      mokugyoTempo,
      backgroundSound,
      voiceGuideEnabled,
    });
    setPresets(next);
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getScreenTitle = () => {
    if (isZh) return '打坐冥想';
    return t.meditationTitle || tx(language, 'Meditation');
  };

  const getTimerLabel = () => {
    if (isHant) return '打坐時長';
    if (isZh) return '打坐时长';
    return t.meditationMinutes || tx(language, 'Duration');
  };

  const getBackgroundSoundLabel = () => {
    if (isHant) return '背景音樂';
    if (isZh) return '背景音乐';
    if (isEs) return 'Sonido de Fondo';
    return tx(language, 'Background Sound');
  };

  const getMinutesLabel = () => {
    if (isHant) return '分鐘';
    if (isZh) return '分钟';
    return t.minutes || tx(language, 'min');
  };

  const getTotalTime = () => {
    return stats.totalMeditationMinutes || 0;
  };

  const getStatsLabel = () => {
    if (isHant) return '累計打坐';
    if (isZh) return '累计打坐';
    if (isEs) return 'Meditación Total';
    return tx(language, 'Total Meditation');
  };

  const getMeditatingLabel = () => {
    if (isZh) return '打坐中...';
    if (isEs) return 'Meditando...';
    return tx(language, 'Meditating...');
  };

  const getStopLabel = () => {
    if (isZh) return '停止';
    if (isEs) return 'Detener';
    return tx(language, 'Stop');
  };

  const getStartLabel = () => {
    if (isHant) return '開始打坐';
    if (isZh) return '开始打坐';
    if (isEs) return 'Comenzar';
    return tx(language, 'Start Meditation');
  };

  const getTodayMinutes = () => {
    const today = getLocalDateString();
    return practiceRecords
      .filter((r) => r.type === 'meditation' && r.date === today)
      .reduce((sum, r) => sum + (r.duration || 0), 0);
  };

  const todayMeditationMinutes = getTodayMinutes();
  const meditationShareCopy = getMeditationShareCopy(language);
  const practitionerBadge = useMemo(() => {
    const aff = isValidTempleAffiliation(settings.templeAffiliation)
      ? settings.templeAffiliation
      : null;
    if (!aff) return null;
    const affSite = aff.siteId ? getSacredSiteById(aff.siteId) || null : null;
    const affSiteName = affSite
      ? isZh
        ? affSite.name
        : affSite.localName || affSite.name
      : null;
    return formatTempleAffiliationBadge(aff, affSiteName, language);
  }, [settings.templeAffiliation, isZh, language]);

  const analyticsCardContainerStyle = useMemo(
    () => ({
      marginHorizontal: rl.horizontalPadding,
      marginTop: vs(18),
    }),
    [rl.horizontalPadding]
  );

  const currentModalHandlers = {
    openShareModal: () => setShowShareModal(true),
    closeShareModal: () => setShowShareModal(false),
    closeVitalityModal: () => {
      setShowVitalityModal(false);
      setVitalityModalInitialStep('session');
    },
    openStillMindFromVitality: () => {
      setShowVitalityModal(false);
      scheduleModalSwap(modalSwapTimerRef, () => setShowStillMindModal(true));
    },
    startMeditationFromVitality: (
      mins: number,
      scriptureOverride?: { scriptureId: ScriptureId; mokugyoTempo: MokugyoTempoId }
    ) => {
      setShowVitalityModal(false);
      setVitalityModalInitialStep('session');
      if (scriptureOverride && isValidScriptureId(scriptureOverride.scriptureId)) {
        scriptureIdRef.current = scriptureOverride.scriptureId;
        setScriptureId(scriptureOverride.scriptureId);
      }
      if (scriptureOverride && isValidMokugyoTempoId(scriptureOverride.mokugyoTempo)) {
        mokugyoTempoRef.current = scriptureOverride.mokugyoTempo;
        setMokugyoTempo(scriptureOverride.mokugyoTempo);
      }
      startTimer(mins, 'vitality_transmutation');
    },
    startEarOrganFromVitality: () => {
      setShowVitalityModal(false);
      setVitalityModalInitialStep('session');
      startTimer(earOrganDurationMin, 'ear_organ_perfect');
    },
    closeStillMindModal: () => setShowStillMindModal(false),
    closeConfigSheet: () => setActiveConfigSheet(null),
    selectMode: (m: MeditationModeId) => {
      activeModeRef.current = m;
      setActiveMode(m);
    },
    selectScripture: async (nextId: ScriptureId) => {
      scriptureIdRef.current = nextId;
      setScriptureId(nextId);
      void persistMixer({ scriptureId: nextId });
      if (nextId === 'none') {
        setIsPreviewingScripture(false);
        setActiveMixTrackId(null);
        if (!isTimerRunningRef.current) releaseAudioChannel('meditation');
        void stopScripturePlayback();
      } else if (isPreviewingScripture) {
        if (!(await claimAudioChannel('meditation'))) return;
        if (!isMountedRef.current) {
          releaseAudioChannel('meditation');
          return;
        }
        if (isSpeakingIntro) {
          await clearVoiceIntro();
        }
        if (!isMountedRef.current || getActiveAudioChannel() !== 'meditation') return;
        void startScripturePlayback(
          nextId,
          scriptureVolumeRef.current,
          (trackId) => setActiveMixTrackId(trackId),
          {
            mokugyoTempo: mokugyoTempoRef.current,
            playbackRate: scriptureRateRef.current,
            onDownloadProgress: (pct) => setScriptureDownloadPct(pct),
            language: languageRef.current,
          }
        );
      }
    },
    cycleScriptureVolume: () => {
      const curIdx = SCRIPTURE_VOLUME_STEPS.findIndex(
        (v) => Math.abs(v - scriptureVolume) < 0.05
      );
      const nextVol = SCRIPTURE_VOLUME_STEPS[(curIdx + 1) % SCRIPTURE_VOLUME_STEPS.length];
      scriptureVolumeRef.current = nextVol;
      setScriptureVolumeState(nextVol);
      void setScriptureVolume(nextVol);
      void persistMixer({ scriptureVolume: nextVol });
    },
    togglePreviewScripture: async () => {
      if (isPreviewingScripture) {
        setIsPreviewingScripture(false);
        setActiveMixTrackId(null);
        if (!isTimerRunningRef.current) releaseAudioChannel('meditation');
        void stopScripturePlayback();
      } else {
        if (!(await claimAudioChannel('meditation'))) return;
        if (!isMountedRef.current) {
          releaseAudioChannel('meditation');
          return;
        }
        if (isSpeakingIntro) {
          await clearVoiceIntro();
        }
        if (!isMountedRef.current || getActiveAudioChannel() !== 'meditation') return;
        setIsPreviewingScripture(true);
        void startScripturePlayback(
          scriptureIdRef.current,
          scriptureVolumeRef.current,
          (trackId) => setActiveMixTrackId(trackId),
          {
            mokugyoTempo: mokugyoTempoRef.current,
            playbackRate: scriptureRateRef.current,
            onDownloadProgress: (pct) => setScriptureDownloadPct(pct),
            language: languageRef.current,
          }
        );
        void recordTodayScriptureListeningOnce(scriptureIdRef.current);
      }
    },
    selectMokugyoTempo: (nextTempo: MokugyoTempoId) => {
      mokugyoTempoRef.current = nextTempo;
      setMokugyoTempo(nextTempo);
      void setScriptureMokugyoTempo(nextTempo);
      void persistMixer({ scriptureMokugyoTempo: nextTempo });
    },
    selectScriptureRate: (nextRate: ScripturePlaybackRate) => {
      scriptureRateRef.current = nextRate;
      setScriptureRateState(nextRate);
      void setScripturePlaybackRate(nextRate);
      void persistMixer({ scriptureRate: nextRate });
    },
    selectSleepTimer: async (nextMode: ScriptureSleepTimerId) => {
      if (nextMode !== 'off' && !isTimerRunningRef.current && !isPreviewingScripture && scriptureIdRef.current !== 'none') {
        if (!(await claimAudioChannel('meditation'))) return;
        if (!isMountedRef.current) {
          releaseAudioChannel('meditation');
          return;
        }
        if (isSpeakingIntro) {
          await clearVoiceIntro();
        }
        if (!isMountedRef.current || getActiveAudioChannel() !== 'meditation') return;
        setIsPreviewingScripture(true);
        await startScripturePlayback(
          scriptureIdRef.current,
          scriptureVolumeRef.current,
          (trackId) => setActiveMixTrackId(trackId),
          {
            mokugyoTempo: mokugyoTempoRef.current,
            playbackRate: scriptureRateRef.current,
            onDownloadProgress: (pct) => setScriptureDownloadPct(pct),
            language: languageRef.current,
          }
        );
        void recordTodayScriptureListeningOnce(scriptureIdRef.current);
      }
      setScriptureSleepTimer(nextMode);
    },
    openReaderFromConfig: (tid: ScriptureTrackId) => {
      setActiveConfigSheet(null);
      setReaderTrackId(tid);
      scheduleModalSwap(modalSwapTimerRef, () => setShowReaderModal(true));
    },
    selectBackgroundSound: (s: BackgroundSound) => {
      setBackgroundSound(s);
      void persistMixer({ soundA: s });
    },
    toggleVoiceGuide: (next: boolean) => {
      voiceGuideEnabledRef.current = next;
      setVoiceGuideEnabled(next);
      void persistMixer({ voiceGuide: next });
    },
    selectVoiceDialect: (d: ChineseVoiceDialect) => {
      hasExplicitDialectRef.current = true;
      voiceDialectRef.current = d;
      setVoiceDialect(d);
      void persistMixer({ voiceDialect: d });
    },
    toggleHapticBreath: (next: boolean) => {
      hapticBreathEnabledRef.current = next;
      setHapticBreathEnabled(next);
      void persistMixer({ hapticBreath: next });
    },
    savePreset: (name: string) => handleSavePreset(name),
    closeReaderModal: () => setShowReaderModal(false),
    selectReaderTrack: (tid: ScriptureTrackId) => setReaderTrackId(tid),
    seekReaderRatio: (ratio: number) => {
      void seekScriptureByRatio(ratio);
    },
    openVerseSealFromReader: (tid: ScriptureTrackId) => {
      setShowReaderModal(false);
      setVerseSealTrackId(tid);
      scheduleModalSwap(modalSwapTimerRef, () => setShowVerseSealModal(true));
    },
    openAudioGuideFromReader: (tid: ScriptureTrackId) => {
      setShowReaderModal(false);
      setAudioGuideInitialCategory('classic_guide');
      setAudioGuideInitialTrackId(tid);
      scheduleModalSwap(modalSwapTimerRef, () => setShowAudioGuidesModal(true));
    },
    closeScriptureStatsModal: () => setShowScriptureStatsModal(false),
    selectScriptureFromStats: (tid: ScriptureTrackId) => {
      scriptureIdRef.current = tid;
      setScriptureId(tid);
      void persistMixer({ scriptureId: tid });
    },
    startLiturgyFromStats: async (items: LiturgyItem[]) => {
      setShowScriptureStatsModal(false);
      if (items.length === 0) return;
      if (!(await claimAudioChannel('meditation'))) return;
      if (!isMountedRef.current) {
        releaseAudioChannel('meditation');
        return;
      }
      if (isSpeakingIntro) {
        await clearVoiceIntro();
      }
      if (!isMountedRef.current || getActiveAudioChannel() !== 'meditation') return;
      scriptureIdRef.current = items[0].trackId;
      setScriptureId(items[0].trackId);
      setIsPreviewingScripture(true);
      void startLiturgyPlayback(
        items,
        scriptureVolumeRef.current,
        (trackId) => setActiveMixTrackId(trackId),
        {
          mokugyoTempo: mokugyoTempoRef.current,
          playbackRate: scriptureRateRef.current,
          onDownloadProgress: (pct) => setScriptureDownloadPct(pct),
          language: languageRef.current,
        }
      );
      void recordTodayScriptureListeningOnce(items[0].trackId);
    },
    openVerseSealFromStats: (tid: ScriptureTrackId) => {
      setShowScriptureStatsModal(false);
      setVerseSealTrackId(tid);
      scheduleModalSwap(modalSwapTimerRef, () => setShowVerseSealModal(true));
    },
    closeVerseSealModal: () => setShowVerseSealModal(false),
    closeBreathworkModal: () => setShowBreathworkModal(false),
    completeBreathworkSession: (minutes: number) => {
      void addPractice('meditation', minutes, 'cross_leg').catch(() => {});
    },
    closeAudioGuidesModal: () => setShowAudioGuidesModal(false),
    openOriginalScriptureFromGuides: (tid: ScriptureTrackId) => {
      setShowAudioGuidesModal(false);
      setReaderTrackId(tid);
      scheduleModalSwap(modalSwapTimerRef, () => setShowReaderModal(true));
    },
  };
  const latestModalHandlersRef = useRef(currentModalHandlers);
  latestModalHandlersRef.current = currentModalHandlers;

  const stableModalHandlers = useMemo(
    () => ({
      openShareModal: () => latestModalHandlersRef.current.openShareModal(),
      closeShareModal: () => latestModalHandlersRef.current.closeShareModal(),
      closeVitalityModal: () => latestModalHandlersRef.current.closeVitalityModal(),
      openStillMindFromVitality: () => latestModalHandlersRef.current.openStillMindFromVitality(),
      startMeditationFromVitality: (
        mins: number,
        scriptureOverride?: { scriptureId: ScriptureId; mokugyoTempo: MokugyoTempoId }
      ) => latestModalHandlersRef.current.startMeditationFromVitality(mins, scriptureOverride),
      startEarOrganFromVitality: () => latestModalHandlersRef.current.startEarOrganFromVitality(),
      closeStillMindModal: () => latestModalHandlersRef.current.closeStillMindModal(),
      closeConfigSheet: () => latestModalHandlersRef.current.closeConfigSheet(),
      selectMode: (m: MeditationModeId) => latestModalHandlersRef.current.selectMode(m),
      selectScripture: (nextId: ScriptureId) => latestModalHandlersRef.current.selectScripture(nextId),
      cycleScriptureVolume: () => latestModalHandlersRef.current.cycleScriptureVolume(),
      togglePreviewScripture: () => latestModalHandlersRef.current.togglePreviewScripture(),
      selectMokugyoTempo: (nextTempo: MokugyoTempoId) => latestModalHandlersRef.current.selectMokugyoTempo(nextTempo),
      selectScriptureRate: (nextRate: ScripturePlaybackRate) => latestModalHandlersRef.current.selectScriptureRate(nextRate),
      selectSleepTimer: (nextMode: ScriptureSleepTimerId) => latestModalHandlersRef.current.selectSleepTimer(nextMode),
      openReaderFromConfig: (tid: ScriptureTrackId) => latestModalHandlersRef.current.openReaderFromConfig(tid),
      selectBackgroundSound: (s: BackgroundSound) => latestModalHandlersRef.current.selectBackgroundSound(s),
      toggleVoiceGuide: (next: boolean) => latestModalHandlersRef.current.toggleVoiceGuide(next),
      selectVoiceDialect: (d: ChineseVoiceDialect) => latestModalHandlersRef.current.selectVoiceDialect(d),
      toggleHapticBreath: (next: boolean) => latestModalHandlersRef.current.toggleHapticBreath(next),
      savePreset: (name: string) => latestModalHandlersRef.current.savePreset(name),
      closeReaderModal: () => latestModalHandlersRef.current.closeReaderModal(),
      selectReaderTrack: (tid: ScriptureTrackId) => latestModalHandlersRef.current.selectReaderTrack(tid),
      seekReaderRatio: (ratio: number) => latestModalHandlersRef.current.seekReaderRatio(ratio),
      openVerseSealFromReader: (tid: ScriptureTrackId) => latestModalHandlersRef.current.openVerseSealFromReader(tid),
      openAudioGuideFromReader: (tid: ScriptureTrackId) => latestModalHandlersRef.current.openAudioGuideFromReader(tid),
      closeScriptureStatsModal: () => latestModalHandlersRef.current.closeScriptureStatsModal(),
      selectScriptureFromStats: (tid: ScriptureTrackId) => latestModalHandlersRef.current.selectScriptureFromStats(tid),
      startLiturgyFromStats: (items: LiturgyItem[]) => latestModalHandlersRef.current.startLiturgyFromStats(items),
      openVerseSealFromStats: (tid: ScriptureTrackId) => latestModalHandlersRef.current.openVerseSealFromStats(tid),
      closeVerseSealModal: () => latestModalHandlersRef.current.closeVerseSealModal(),
      closeBreathworkModal: () => latestModalHandlersRef.current.closeBreathworkModal(),
      completeBreathworkSession: (minutes: number) => latestModalHandlersRef.current.completeBreathworkSession(minutes),
      closeAudioGuidesModal: () => latestModalHandlersRef.current.closeAudioGuidesModal(),
      openOriginalScriptureFromGuides: (tid: ScriptureTrackId) => latestModalHandlersRef.current.openOriginalScriptureFromGuides(tid),
    }),
    []
  );

  return (
    <ScrollView
      ref={scrollRef}
      scrollEnabled={!isScrubbingAnalytics}
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        {
          maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
          paddingTop: Math.max(insets.top + (rl.isCompactHeight ? vs(8) : vs(14)), vs(24)),
          paddingBottom: Math.max(vs(32), insets.bottom + vs(24)),
          paddingLeft: Math.max(rl.isDualColumn ? rl.horizontalPadding : 0, insets.left),
          paddingRight: Math.max(rl.isDualColumn ? rl.horizontalPadding : 0, insets.right),
        },
      ]}
    >
      {/* 标题和统计 */}
      <View style={[styles.header, { paddingHorizontal: rl.horizontalPadding }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{getScreenTitle()}</Text>
        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.statsValue, { color: colors.primary }]}>{getTotalTime()}</Text>
          <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>
            {getStatsLabel()} ({getMinutesLabel()})
          </Text>
        </View>
      </View>

      {/* 极简禅境 Focus Stage：呼吸光球 / 小憩 / 免费经典导读 + 常用法门预设 */}
      {!hasActiveSession && (
        <View style={{ paddingHorizontal: rl.isDualColumn ? 0 : rl.horizontalPadding, marginBottom: rl.isCompactHeight ? vs(6) : vs(10) }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), marginBottom: vs(8) }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '4-0-8 呼吸動畫' : isZh ? '4-0-8 呼吸动画' : tx(language, "🌬️ 4-0-8 Breath")}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setBreathworkInitialProtocol(settings.lifestyleMode === 'office' ? 'office_423' : 'dao_408');
                setBreathworkInitialTab('breathwork');
                setShowBreathworkModal(true);
              }}
              style={{
                width: '48%',
                paddingVertical: vs(8),
                paddingHorizontal: rs(6),
                borderRadius: rs(12),
                borderWidth: 1,
                borderColor: safeHexAlpha(colors.primary, '36'),
                backgroundColor: colors.card,
                alignItems: 'center',
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                {isHant ? '🌬️ 4-0-8 呼吸動畫' : isZh ? '🌬️ 4-0-8 呼吸动画' : tx(language, "🌬️ 4-0-8 Breath")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '免盤腿坐姿' : isZh ? '免盘腿坐姿' : tx(language, "🪑 Chair Sit")}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setBreathworkInitialProtocol('office_423');
                setBreathworkInitialTab('posture');
                setShowBreathworkModal(true);
              }}
              style={{
                width: '48%',
                paddingVertical: vs(8),
                paddingHorizontal: rs(6),
                borderRadius: rs(12),
                borderWidth: 1,
                borderColor: safeHexAlpha(colors.primary, '36'),
                backgroundColor: colors.card,
                alignItems: 'center',
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                {isHant ? '🪑 免盤腿坐姿' : isZh ? '🪑 免盘腿坐姿' : tx(language, "🪑 Chair Sit")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '20分小憩' : tx(language, "🌙 Power Nap")}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setBreathworkInitialTab('nap');
                setShowBreathworkModal(true);
              }}
              style={{
                width: '48%',
                paddingVertical: vs(8),
                paddingHorizontal: rs(6),
                borderRadius: rs(12),
                borderWidth: 1,
                borderColor: safeHexAlpha(colors.primary, '36'),
                backgroundColor: colors.card,
                alignItems: 'center',
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                {isZh ? '🌙 20分小憩' : tx(language, "🌙 Power Nap")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '免費導讀' : isZh ? '免费导读' : tx(language, "🎧 Free Guides")}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setAudioGuideInitialTrackId(undefined);
                setAudioGuideInitialCategory('classic_guide');
                setShowAudioGuidesModal(true);
              }}
              style={{
                width: '48%',
                paddingVertical: vs(8),
                paddingHorizontal: rs(6),
                borderRadius: rs(12),
                borderWidth: 1,
                borderColor: safeHexAlpha(colors.primary, '36'),
                backgroundColor: colors.card,
                alignItems: 'center',
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                {isHant ? '🎧 免費導讀' : isZh ? '🎧 免费导读' : tx(language, "🎧 Free Guides")}
              </Text>
            </TouchableOpacity>
          </View>
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: rs(18),
              padding: rl.isCompactHeight ? rs(11) : rs(14),
              borderWidth: 1,
              borderColor: safeHexAlpha(colors.primary, '2E'),
              gap: rl.isCompactHeight ? vs(7) : vs(10),
              ...(rl.isDualColumn
                ? { flexDirection: 'row', alignItems: 'flex-start', gap: rl.hingeGutter }
                : {}),
            }}
          >
            <View style={rl.isDualColumn ? { flex: 1, gap: vs(8) } : { gap: rl.isCompactHeight ? vs(7) : vs(10) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flex: 1 }}>
                  <ZenIcon name="preset" size={16} color={colors.primary} />
                  <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.text }}>
                    {isHant ? '常用法門預設' : isZh ? '常用法门预设' : isEs ? 'Preajustes Zen' : tx(language, "Quick Ritual Presets")}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '保存當前預設' : isZh ? '保存当前预设' : tx(language, "+ Save")}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setActiveConfigSheet('savePresetSheet');
                  }}
                  style={{
                    paddingHorizontal: rs(9),
                    paddingVertical: vs(4),
                    borderRadius: rs(999),
                    backgroundColor: safeHexAlpha(colors.primary, '14'),
                  }}
                >
                  <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                    {isHant ? '+ 保存當前' : isZh ? '+ 保存当前' : tx(language, "+ Save")}
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                accessibilityRole="tablist"
                contentContainerStyle={{ gap: rs(8) }}
              >
                {presets.map((preset) => {
                  const isSelected =
                    activeMode === preset.mode &&
                    selectedDuration === preset.durationMin &&
                    scriptureId === preset.scriptureId;
                  const presetLabel = getMeditationPresetLabel(preset, language);
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={presetLabel}
                      onPress={() => applyPreset(preset)}
                      style={{
                        paddingHorizontal: rs(12),
                        paddingVertical: vs(7),
                        borderRadius: rs(999),
                        borderWidth: 1,
                        borderColor: isSelected ? colors.primary : colors.border,
                        backgroundColor: isSelected ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: fs(12),
                          fontWeight: isSelected ? '800' : '600',
                          color: isSelected ? colors.primary : colors.text,
                        }}
                      >
                        {presetLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={rl.isDualColumn ? { flex: 1, gap: vs(8) } : { gap: rl.isCompactHeight ? vs(7) : vs(10) }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    isZh
                      ? zhMode(getMeditationModeMeta(activeMode).titleZh.split('·')[0].trim())
                      : tx(language, getMeditationModeMeta(activeMode).titleEn)
                  }
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setActiveConfigSheet('modeSheet');
                  }}
                  style={{
                    flex: 1,
                    minWidth: rs(92),
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: rs(6),
                    backgroundColor: colors.backgroundSecondary,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: rs(12),
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(8),
                  }}
                >
                  <ZenIcon name="lotus" size={15} color={colors.primary} />
                  <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                    {isZh
                      ? zhMode(getMeditationModeMeta(activeMode).titleZh.split('·')[0].trim())
                      : tx(language, getMeditationModeMeta(activeMode).titleEn)}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    scriptureId === 'none'
                      ? isZh
                        ? '经文：关'
                        : tx(language, "Sutra: Off")
                      : `${getScriptureShortLabel(activeScriptureMeta, language)}${scriptureRate !== 1 ? ` · ${formatScriptureRateLabel(scriptureRate)}` : ''}`
                  }
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setActiveConfigSheet('scriptureSheet');
                  }}
                  style={{
                    flex: 1,
                    minWidth: rs(110),
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: rs(6),
                    backgroundColor: colors.backgroundSecondary,
                    borderColor: scriptureId !== 'none' ? safeHexAlpha(colors.primary, '66') : colors.border,
                    borderWidth: 1,
                    borderRadius: rs(12),
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(8),
                  }}
                >
                  <ZenIcon name="scroll" size={15} color={colors.primary} />
                  <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                    {scriptureId === 'none'
                      ? isZh
                        ? '经文：关'
                        : tx(language, "Sutra: Off")
                      : `${getScriptureShortLabel(activeScriptureMeta, language)}${scriptureRate !== 1 ? ` · ${formatScriptureRateLabel(scriptureRate)}` : ''}`}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    backgroundSound === 'none'
                      ? (isHant ? '聲景與語音' : isZh ? '声景与语音' : tx(language, "Sound/Voice"))
                      : getSoundLabel(backgroundSound)
                  }
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setActiveConfigSheet('soundSheet');
                  }}
                  style={{
                    flex: 1,
                    minWidth: rs(96),
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: rs(6),
                    backgroundColor: colors.backgroundSecondary,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: rs(12),
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(8),
                  }}
                >
                  <ZenIcon name="sound" size={15} color={colors.primary} />
                  <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                    {backgroundSound === 'none' ? (isHant ? '聲景與語音' : isZh ? '声景与语音' : tx(language, "Sound/Voice")) : getSoundLabel(backgroundSound)}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: rs(8) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ expanded: !focusStageMode }}
                  accessibilityLabel={
                    focusStageMode
                      ? isHant
                        ? '展開全部功法與詳細混音參數'
                        : isZh
                        ? '展开全部功法与详细混音参数'
                        : tx(language, "Show full controls ▾")
                      : isHant
                      ? '收起至極簡禪境視圖'
                      : isZh
                      ? '收起至极简禅境视图'
                      : tx(language, "Collapse to Focus Stage ▴")
                  }
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setFocusStageMode((prev) => !prev);
                  }}
                  style={{ paddingVertical: vs(2) }}
                >
                  <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                    {focusStageMode
                      ? isHant
                        ? '展開全部功法與詳細混音參數 ▾'
                        : isZh
                        ? '展开全部功法与详细混音参数 ▾'
                        : tx(language, "Show full controls ▾")
                      : isHant
                      ? '收起至極簡禪境視圖 ▴'
                      : isZh
                      ? '收起至极简禅境视图 ▴'
                      : tx(language, "Collapse to Focus Stage ▴")}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '經文多音字注音' : isZh ? '经文多音字注音' : tx(language, "Annotated Reader")}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    const target =
                      activeMixTrackId ??
                      (scriptureId !== 'none' && scriptureId !== 'all_mix'
                        ? scriptureId
                        : 'amitabha_chant');
                    setReaderTrackId(target);
                    setShowReaderModal(true);
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: rs(4) }}
                >
                  <ZenIcon name="subtitle" size={14} color={colors.textSecondary} />
                  <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary }}>
                    {isHant ? '經文多音字注音' : isZh ? '经文多音字注音' : tx(language, "Annotated Reader")}
                  </Text>
                </TouchableOpacity>
              </View>

              {(() => {
                const covSummary = buildScriptureListeningSummary(scriptureListeningStats, language);
                return (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={
                      isHant
                        ? `經典聽經覆蓋 ${covSummary.coveredClassics}/${covSummary.totalClassics} 部`
                        : isZh
                        ? `经典听经覆盖 ${covSummary.coveredClassics}/${covSummary.totalClassics} 部`
                        : txf(language, "Classics {0}/{1}", covSummary.coveredClassics, covSummary.totalClassics)
                    }
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setShowScriptureStatsModal(true);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: rs(8),
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(7),
                      borderRadius: rs(11),
                      borderWidth: 1,
                      borderColor: safeHexAlpha(colors.primary, '36'),
                      backgroundColor: safeHexAlpha(colors.primary, '0C'),
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flex: 1, flexShrink: 1 }}>
                      <ZenIcon name="chart" size={14} color={colors.primary} />
                      <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                        {isHant
                          ? `經典聽經覆蓋 ${covSummary.coveredClassics}/${covSummary.totalClassics} 部`
                          : isZh
                          ? `经典听经覆盖 ${covSummary.coveredClassics}/${covSummary.totalClassics} 部`
                          : isEs
                          ? `Sutras ${covSummary.coveredClassics}/${covSummary.totalClassics}`
                          : txf(language, "Classics {0}/{1}", covSummary.coveredClassics, covSummary.totalClassics)}
                        {covSummary.topTrack && covSummary.topTrack.completedCount > 0
                          ? isZh
                            ? ` · 榜首 ${covSummary.topTrack.label} ${covSummary.topTrack.completedCount}遍`
                            : ` · #1 ${covSummary.topTrack.label} (${covSummary.topTrack.completedCount}x)`
                          : isHant
                          ? ' · ≥80%計1遍 · 排行榜/打卡'
                          : isZh
                          ? ' · ≥80%计1遍 · 排行榜/打卡'
                          : tx(language, " · Leaderboard")}
                      </Text>
                    </View>
                    <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary, flexShrink: 0 }}>
                      {isHant ? '榜單 ›' : isZh ? '榜单 ›' : tx(language, "Rank ›")}
                    </Text>
                  </TouchableOpacity>
                );
              })()}

              {isZh && (
                <>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '18經典白話有聲導讀 & 枕邊夜話' : '18经典白话有声导读 & 枕边夜话'}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setAudioGuideInitialTrackId(
                        scriptureId !== 'none' && scriptureId !== 'all_mix' ? scriptureId : undefined
                      );
                      setAudioGuideInitialCategory('classic_guide');
                      setShowAudioGuidesModal(true);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: rs(8),
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(7),
                      borderRadius: rs(11),
                      borderWidth: 1,
                      borderColor: safeHexAlpha(colors.primary, '36'),
                      backgroundColor: safeHexAlpha(colors.primary, '0C'),
                    }}
                  >
                    <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                      {isHant ? '🎧 18經典白話有聲導讀 & 枕邊夜話（永久免費）' : '🎧 18经典白话有声导读 & 枕边夜话（永久免费）'}
                    </Text>
                    <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary, flexShrink: 0 }}>
                      {isHant ? '收聽 ›' : '收听 ›'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '睡前聽經館' : '睡前听经馆'}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      navigation.navigate('BedtimeListening');
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: rs(8),
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(7),
                      borderRadius: rs(11),
                      borderWidth: 1,
                      borderColor: safeHexAlpha(colors.primary, '36'),
                      backgroundColor: safeHexAlpha(colors.primary, '12'),
                    }}
                  >
                    <Text numberOfLines={1} style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                      {isHant ? '🌙 睡前聽經館 · 2000集佛道儒醫立體聲藏經閣（高亮跟讀 + 傳經）' : '🌙 睡前听经馆 · 2000集佛道儒医立体声藏经阁（高亮跟读 + 传经）'}
                    </Text>
                    <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary, flexShrink: 0 }}>
                      {isHant ? '進入 ›' : '进入 ›'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {sleepTimerState.active && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    isHant
                      ? '睡前聽經定時'
                      : isZh
                      ? '睡前听经定时'
                      : txf(
                          language,
                          "🌙 Sleep Timer · {0}",
                          sleepTimerState.mode === 'end_of_pass'
                            ? 'After current pass'
                            : sleepTimerState.remainingMs !== null
                            ? formatSleepCountdown(sleepTimerState.remainingMs)
                            : ''
                        )
                  }
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setActiveConfigSheet('scriptureSheet');
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: rs(8),
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(6),
                    borderRadius: rs(11),
                    borderWidth: 1,
                    borderColor: safeHexAlpha(colors.primary, '44'),
                    backgroundColor: safeHexAlpha(colors.primary, '12'),
                  }}
                >
                  <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.text }}>
                    {isZh
                      ? `🌙 睡前听经定时 · ${
                          sleepTimerState.mode === 'end_of_pass'
                            ? '播完本遍后渐弱停止'
                            : sleepTimerState.remainingMs !== null
                            ? `${formatSleepCountdown(sleepTimerState.remainingMs)} 后渐弱停`
                            : ''
                        }`
                      : txf(language, "🌙 Sleep Timer · {0}", sleepTimerState.mode === 'end_of_pass'
                            ? 'After current pass'
                            : sleepTimerState.remainingMs !== null
                            ? formatSleepCountdown(sleepTimerState.remainingMs)
                            : '')}
                  </Text>
                  <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                    {isHant ? '調整 ›' : isZh ? '调整 ›' : tx(language, "Edit ›")}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {/* 晨起炼精化气 / 女性安全禁用提示 / 一念代万念 / 进阶耳根圆通 */}
      {!hasActiveSession && !focusStageMode && (
        <View style={{ paddingHorizontal: rl.horizontalPadding, marginBottom: vs(8) }}>
          {settings.vitalityProfile === 'female_cycle' ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                settings.cyclePauseActive
                  ? isHant ? '生理期溫養暫停中（7日免費護航）' : isZh ? '生理期温养暂停中（7日免费护航）' : isEs ? 'Descanso Menstrual Activo' : tx(language, "Period Rest Mode Active (7d Free)")
                  : isHant ? '女性模式禁用煉精化氣（生理安全保護）' : isZh ? '女性模式禁用炼精化气（生理安全保护）' : isEs ? 'Práctica Desactivada por Seguridad' : tx(language, "Female Cycle-Safe Sanctuary")
              }
              style={{
                backgroundColor: isDarkMode ? '#3A1925' : '#FFF2F5',
                borderRadius: rs(16),
                padding: rs(14),
                borderWidth: 1.5,
                borderColor: '#D94B72',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: rs(10),
              }}
              activeOpacity={0.85}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setVitalityModalInitialStep('session');
                setShowVitalityModal(true);
              }}
            >
              <View style={{ flex: 1 }}>
                <View
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: '#D94B72',
                    borderRadius: rs(6),
                    paddingHorizontal: rs(8),
                    paddingVertical: vs(2),
                    marginBottom: vs(5),
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: '#FFFFFF' }}>
                    {isHant
                      ? '⛔ 安全提示 · 女性已禁止「煉精化氣」'
                      : isZh
                      ? '⛔ 安全提示 · 女性已禁止「炼精化气」'
                      : isEs
                      ? '⛔ AVISO SEGURO · RETENCIÓN DESACTIVADA'
                      : tx(language, "⛔ SAFETY NOTICE · BREATH-HOLD DISABLED")}
                  </Text>
                </View>
                <Text style={{ fontSize: fs(15), fontWeight: '800', color: isDarkMode ? '#FFD1DF' : '#8E1F40' }}>
                  {settings.cyclePauseActive
                    ? isHant ? '生理期溫養暫停中（7日免費護航）' : isZh ? '生理期温养暂停中（7日免费护航）' : isEs ? 'Descanso Menstrual Activo' : tx(language, "Period Rest Mode Active (7d Free)")
                    : isHant ? '女性模式禁用煉精化氣（生理安全保護）' : isZh ? '女性模式禁用炼精化气（生理安全保护）' : isEs ? 'Práctica Desactivada por Seguridad' : tx(language, "Female Cycle-Safe Sanctuary")}
                </Text>
                <Text style={{ fontSize: fs(12), color: isDarkMode ? '#F2B8C9' : '#6E233A', marginTop: vs(3), lineHeight: fs(17) }}>
                  {isHant
                    ? '為保護盆底肌張力與 HPO 軸節律，女性已默認禁止煉精化氣；可免費使用 7 日經期暫停、一念代萬念或進階「耳根圓通」。'
                    : isZh
                    ? '为保护盆底肌张力与 HPO 轴节律，女性已默认禁止炼精化气；可免费使用 7 日经期暂停、一念代万念或进阶「耳根圆通」。'
                    : isEs
                    ? 'Protege suelo pélvico y hormonas. Usa la Pausa Menstrual gratis o Meditación Auditiva abajo.'
                    : tx(language, "Protects pelvic-floor & HPO rhythm. Use Free Period Rest, Still-Mind, or Ear-Organ meditation below.")}
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: '#B03A62',
                  borderRadius: rs(10),
                  paddingHorizontal: rs(12),
                  paddingVertical: vs(8),
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: fs(12), fontWeight: '800' }}>
                  {settings.cyclePauseActive ? (isHant ? '護航中 ✓' : isZh ? '护航中 ✓' : tx(language, "On ✓")) : (isZh ? '已禁用' : tx(language, "Blocked"))}
                </Text>
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                isHant
                  ? '男性晨起煉精化氣'
                  : isZh
                  ? '男性晨起炼精化气'
                  : isEs
                  ? 'Ritual Vital Masculino'
                  : txf(language, "🌅 MALE URGE SURFING · {0}D STREAK", vitalityStats.currentStreak)
              }
              style={{
                backgroundColor: colors.card,
                borderRadius: rs(16),
                padding: rs(14),
                borderWidth: 1,
                borderColor: activeMode === 'vitality_transmutation' ? colors.primary : safeHexAlpha(colors.primary, '38'),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: rs(10),
              }}
              activeOpacity={0.85}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setVitalityModalInitialStep('session');
                setShowVitalityModal(true);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary, marginBottom: vs(2) }}>
                  {isHant
                    ? `🌅 男性晨起煉精化氣 · 連續 ${vitalityStats.currentStreak} 天 · 女性禁用`
                    : isZh
                    ? `🌅 男性晨起炼精化气 · 连续 ${vitalityStats.currentStreak} 天 · 女性禁用`
                    : isEs
                    ? `🌅 RITUAL VITAL MASCULINO · ${vitalityStats.currentStreak}D`
                    : txf(language, "🌅 MALE URGE SURFING · {0}D STREAK", vitalityStats.currentStreak)}
                </Text>
                <Text style={{ fontSize: fs(15), fontWeight: '800', color: colors.text }}>
                  {isHant ? '煉精化氣 · 引導打坐（含音樂）' : isZh ? '炼精化气 · 引导打坐（含音乐）' : isEs ? 'Meditación Vital Matinal' : tx(language, "Morning Vitality Meditation")}
                </Text>
                <Text style={{ fontSize: fs(12), color: colors.textSecondary, marginTop: vs(2), lineHeight: fs(17) }}>
                  {isHant
                    ? '以打坐為主，直接複用下方背景音樂、雙軌混音、缽聲與 4 階段靜坐引導'
                    : isZh
                    ? '以打坐为主，直接复用下方背景音乐、双轨混音、钵声与 4 阶段静坐引导'
                    : isEs
                    ? 'Meditación sentada con música ambiental, campana y guía de calma 4-4-8'
                    : tx(language, "Seated meditation reusing ambient music, temple bell & 4-stage focus guidance")}
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: colors.primary,
                  borderRadius: rs(10),
                  paddingHorizontal: rs(12),
                  paddingVertical: vs(8),
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: fs(12), fontWeight: '800' }}>
                  {isHant ? '打坐化氣' : isZh ? '打坐化气' : isEs ? 'Meditar' : tx(language, "Meditate")}
                </Text>
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '7 日「一念代萬念 · 一念不生」' : isZh ? '7 日「一念代万念 · 一念不生」' : isEs ? 'Reto 7D · Mente Serena' : tx(language, "7-Day Still-Mind · One Anchor")}
            style={{
              backgroundColor: colors.card,
              borderRadius: rs(16),
              padding: rs(14),
              borderWidth: 1,
              borderColor: safeHexAlpha(colors.success, '44'),
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: rs(10),
              marginTop: vs(10),
            }}
            activeOpacity={0.85}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setShowStillMindModal(true);
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.success, marginBottom: vs(2) }}>
                {isHant
                  ? `🪷 核心免費 · 第 ${stillMindProgress.currentDay}/7 天 · 連貫 ${stillMindProgress.consecutiveDays} 天`
                  : isZh
                  ? `🪷 核心免费 · 第 ${stillMindProgress.currentDay}/7 天 · 连贯 ${stillMindProgress.consecutiveDays} 天`
                  : isEs
                  ? `🪷 100% GRATIS · DÍA ${stillMindProgress.currentDay}/7`
                  : txf(language, "🪷 100% FREE CORE · DAY {0}/7", stillMindProgress.currentDay)}
              </Text>
              <Text style={{ fontSize: fs(15), fontWeight: '800', color: colors.text }}>
                {isHant ? '7 日「一念代萬念 · 一念不生」' : isZh ? '7 日「一念代万念 · 一念不生」' : isEs ? 'Reto 7D · Mente Serena' : tx(language, "7-Day Still-Mind · One Anchor")}
              </Text>
              <Text style={{ fontSize: fs(12), color: colors.textSecondary, marginTop: vs(2) }}>
                {isHant
                  ? '貪瞋癡慢疑起時念「阿彌陀佛」，以一念代萬念'
                  : isZh
                  ? '贪嗔痴慢疑起时念「阿弥陀佛」，以一念代万念'
                  : isEs
                  ? 'Sustituye ansiedad y apego con un ancla serena (Gratis)'
                  : tx(language, "One anchor swaps craving, anger, ego & anxiety (Free)")}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: colors.success,
                borderRadius: rs(10),
                paddingHorizontal: rs(12),
                paddingVertical: vs(8),
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: fs(12), fontWeight: '800' }}>
                {stillMindProgress.todayDone
                  ? isZh ? '今日 ✓' : tx(language, "Done ✓")
                  : isZh ? '修行' : isEs ? 'Abrir' : tx(language, "Train")}
              </Text>
            </View>
          </TouchableOpacity>

          {/* 进阶打坐模式 · 仅上线「耳根圆通」 */}
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: rs(16),
              padding: rs(14),
              borderWidth: activeMode === 'ear_organ_perfect' ? 1.5 : 1,
              borderColor: activeMode === 'ear_organ_perfect' ? colors.primary : colors.border,
              marginTop: vs(10),
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: vs(6) }}>
              <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                {isHant ? '🪷 進階打坐模式 · 本版新增' : isZh ? '🪷 进阶打坐模式 · 本版新增' : isEs ? '🪷 MODO AVANZADO · NUEVO' : tx(language, "🪷 ADVANCED MEDITATION · NEW")}
              </Text>
              <View
                style={{
                  backgroundColor: safeHexAlpha(colors.primary, '18'),
                  borderRadius: rs(6),
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(2),
                }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.primary }}>
                  {isHant ? '全用戶適用 · 推薦海潮/雨聲' : isZh ? '全用户适用 · 推荐海潮/雨声' : isEs ? 'Recomendado: Océano' : tx(language, "Pairs with Ocean/Rain")}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              accessibilityRole="switch"
              accessibilityState={{ checked: activeMode === 'ear_organ_perfect' }}
              accessibilityLabel={isHant ? '👂 耳根圓通 · 楞嚴觀音打坐' : isZh ? '👂 耳根圆通 · 楞严观音打坐' : isEs ? '👂 Conciencia Auditiva · Śūraṅgama' : tx(language, "👂 Ear-Organ Awareness (Śūraṅgama)")}
              activeOpacity={0.85}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                const nextMode: MeditationModeId = activeMode === 'ear_organ_perfect' ? 'standard' : 'ear_organ_perfect';
                activeModeRef.current = nextMode;
                setActiveMode(nextMode);
                if (nextMode === 'ear_organ_perfect' && backgroundSound === 'none') {
                  setBackgroundSound('ocean');
                  void persistMixer({ soundA: 'ocean' });
                }
              }}
            >
              <Text style={{ fontSize: fs(15.5), fontWeight: '800', color: colors.text }}>
                {isHant ? '👂 耳根圓通 · 楞嚴觀音打坐' : isZh ? '👂 耳根圆通 · 楞严观音打坐' : isEs ? '👂 Conciencia Auditiva · Śūraṅgama' : tx(language, "👂 Ear-Organ Awareness (Śūraṅgama)")}
              </Text>
              <Text style={{ fontSize: fs(12), color: colors.textSecondary, marginTop: vs(3), lineHeight: fs(17) }}>
                {isHant
                  ? '初於聞中、入流亡所；借自然聲波體證動靜雙泯、反聞聞自性，寂滅現前。'
                  : isZh
                  ? '初于闻中、入流亡所；借自然声波体证动静双泯、反闻闻自性，寂灭现前。'
                  : isEs
                  ? 'Escucha los sonidos sin apego para volver la atención del oído hacia la quietud interior.'
                  : tx(language, "Listen without chasing sound: realize motion and stillness as equal, then turn hearing inward.")}
              </Text>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: vs(8) }}>
                {EAR_ORGAN_STAGES.map((st, idx) => (
                  <View
                    key={st.id}
                    style={{
                      backgroundColor: colors.backgroundSecondary,
                      borderRadius: rs(8),
                      paddingHorizontal: rs(8),
                      paddingVertical: vs(4),
                    }}
                  >
                    <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary }}>
                      {idx + 1}. {isZh ? zhMode(st.shortZh) : isEs ? st.shortEs : tx(language, st.shortEn)}
                    </Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>

            <View style={{ marginTop: vs(10) }}>
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                {isHant ? '打坐時長（最長 3 小時）：' : isZh ? '打坐时长（最长 3 小时）：' : isEs ? 'Duración (hasta 3h):' : tx(language, "Duration (up to 3h):")}
              </Text>
              <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                {EAR_ORGAN_DURATIONS_MIN.map((mins) => {
                  const active = earOrganDurationMin === mins;
                  const durLabel = formatMeditationDurationLabel(mins, language);
                  return (
                    <TouchableOpacity
                      key={`ear-${mins}`}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={durLabel}
                      style={{
                        paddingHorizontal: rs(10),
                        paddingVertical: vs(5),
                        borderRadius: rs(8),
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                      }}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setEarOrganDurationMin(mins);
                      }}
                    >
                      <Text style={{ fontSize: fs(11.5), fontWeight: '700', fontVariant: ['tabular-nums'], color: active ? '#FFFFFF' : colors.text }}>
                        {durLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: vs(10),
                gap: rs(8),
              }}
            >
              <Text style={{ flex: 1, fontSize: fs(11), color: colors.textLight }}>
                {isHant
                  ? '其他進階法門將於下一版本陸續推出'
                  : isZh
                  ? '其他进阶法门将于下一版本陆续推出'
                  : isEs
                  ? 'Más caminos avanzados en la próxima versión'
                  : tx(language, "Additional advanced paths arrive in the next update")}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={(() => {
                  const durLabel = formatMeditationDurationLabel(earOrganDurationMin, language);
                  return isHant
                    ? `開始耳根圓通 (${durLabel})`
                    : isZh
                    ? `开始耳根圆通 (${durLabel})`
                    : isEs
                    ? `Iniciar (${durLabel})`
                    : txf(language, "Start ({0})", durLabel);
                })()}
                style={{
                  backgroundColor: colors.primary,
                  borderRadius: rs(10),
                  paddingHorizontal: rs(12),
                  paddingVertical: vs(8),
                }}
                onPress={() => {
                  startTimer(earOrganDurationMin, 'ear_organ_perfect');
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: fs(12), fontWeight: '800' }}>
                  {(() => {
                    const durLabel = formatMeditationDurationLabel(earOrganDurationMin, language);
                    return isHant
                      ? `開始耳根圓通 (${durLabel})`
                      : isZh
                      ? `开始耳根圆通 (${durLabel})`
                      : isEs
                      ? `Iniciar (${durLabel})`
                      : txf(language, "Start ({0})", durLabel);
                  })()}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* 打坐计时器 */}
      <View style={[styles.section, { paddingHorizontal: rl.horizontalPadding }]}>
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{getTimerLabel()}</Text>

        {/* 背景音乐双轨混音选择 + 闭眼触觉观息 */}
        {!hasActiveSession && !focusStageMode && (
          <View style={{ gap: vs(8), marginBottom: vs(14) }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '雙軌氛圍混音' : isZh ? '双轨氛围混音' : isEs ? 'Mezclador Dual' : tx(language, "Dual Sound Mixer")}
              style={[styles.soundSelector, { backgroundColor: colors.card, marginBottom: 0 }]}
              onPress={() => setShowSoundPicker(true)}
            >
              <Text style={[styles.soundSelectorLabel, { color: colors.textSecondary, flex: 1, flexShrink: 1 }]} numberOfLines={1}>
                {isHant ? '雙軌氛圍混音' : isZh ? '双轨氛围混音' : isEs ? 'Mezclador Dual' : tx(language, "Dual Sound Mixer")}
              </Text>
              <View style={[styles.soundSelectorValue, { flexShrink: 0, maxWidth: '58%' }]}>
                <Text style={[styles.soundSelectorText, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
                  {isLiteUnlocked && secondarySound !== 'none'
                    ? `${getSoundLabel(backgroundSound)} + ${getSoundLabel(secondarySound)}`
                    : getSoundLabel(backgroundSound)}
                </Text>
                <Text style={[styles.soundSelectorArrow, { color: colors.textLight }]}>›</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="switch"
              accessibilityState={{ checked: hapticBreathEnabled }}
              accessibilityLabel={isHant ? '🪷 閉眼觸覺吐納 (4-0-8 / 4-2-3)' : isZh ? '🪷 闭眼触觉吐纳 (4-0-8 / 4-2-3)' : isEs ? '🪷 Guía Táctil Respiración' : tx(language, "🪷 Eyes-Closed Haptic Breath")}
              style={[styles.soundSelector, { backgroundColor: colors.card, marginBottom: 0 }]}
              onPress={() => {
                const next = !hapticBreathEnabled;
                void Haptics.selectionAsync().catch(() => {});
                setHapticBreathEnabled(next);
                void persistMixer({ hapticBreath: next });
              }}
            >
              <Text style={[styles.soundSelectorLabel, { color: colors.textSecondary, flex: 1, flexShrink: 1 }]} numberOfLines={1}>
                {isHant ? '🪷 閉眼觸覺吐納 (4-0-8 / 4-2-3)' : isZh ? '🪷 闭眼触觉吐纳 (4-0-8 / 4-2-3)' : isEs ? '🪷 Guía Táctil Respiración' : tx(language, "🪷 Eyes-Closed Haptic Breath")}
              </Text>
              <Text style={{ fontSize: fs(13), fontWeight: '800', color: hapticBreathEnabled ? colors.primary : colors.textLight, flexShrink: 0 }}>
                {hapticBreathEnabled ? (isHant ? '已開啟' : isZh ? '已开启' : tx(language, "ON")) : (isHant ? '關閉' : isZh ? '关闭' : tx(language, "OFF"))}
              </Text>
            </TouchableOpacity>
            {hapticBreathEnabled && (
              <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), paddingHorizontal: rs(4) }}>
                {(['dao_408', 'office_423', 'office_446', 'deep_478'] as const).map((pid) => {
                  const preset = BREATH_HAPTIC_PRESETS[pid];
                  const active = breathHapticPreset === pid;
                  const presetLabel = isZh ? (isHant ? toZhHantBreathHapticText(preset.titleZh) : preset.titleZh) : tx(language, preset.titleEn);
                  return (
                    <TouchableOpacity
                      key={pid}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={presetLabel}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        breathHapticPresetRef.current = pid;
                        setBreathHapticPreset(pid);
                        void persistMixer({ breathHapticPreset: pid });
                      }}
                      style={{
                        width: '48%',
                        paddingVertical: vs(6),
                        paddingHorizontal: rs(8),
                        borderRadius: rs(10),
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: fs(11.5),
                          fontWeight: active ? '800' : '600',
                          color: active ? colors.primary : colors.textSecondary,
                          textAlign: 'center',
                        }}
                        numberOfLines={1}
                      >
                        {presetLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
            <View style={[styles.soundSelector, { backgroundColor: colors.card, marginBottom: 0 }]}>
              <Text style={[styles.soundSelectorLabel, { color: colors.textSecondary, flex: 1, flexShrink: 1 }]} numberOfLines={1}>
                {isHant
                  ? '🪵 4階段木魚提示音 (1/2/3聲)'
                  : isZh
                  ? '🪵 4阶段木鱼提示音 (1/2/3声)'
                  : isEs
                  ? '🪵 Pez de Madera (1/2/3)'
                  : tx(language, "🪵 Stage Wooden Fish (1/2/3)")}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(10), flexShrink: 0 }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '試聽' : isZh ? '试听' : isEs ? 'Probar' : tx(language, "Test")}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void playWoodenFishStrikes(1);
                  }}
                  style={{
                    paddingHorizontal: rs(8),
                    paddingVertical: vs(3),
                    borderRadius: rs(8),
                    backgroundColor: safeHexAlpha(colors.primary, '18'),
                  }}
                >
                  <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                    {isHant ? '試聽' : isZh ? '试听' : isEs ? 'Probar' : tx(language, "Test")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="switch"
                  accessibilityState={{ checked: stageWoodenFishEnabled }}
                  accessibilityLabel={isHant ? '🪵 4階段木魚提示音 (1/2/3聲)' : isZh ? '🪵 4阶段木鱼提示音 (1/2/3声)' : isEs ? '🪵 Pez de Madera (1/2/3)' : tx(language, "🪵 Stage Wooden Fish (1/2/3)")}
                  onPress={() => {
                    const next = !stageWoodenFishEnabled;
                    void Haptics.selectionAsync().catch(() => {});
                    stageWoodenFishEnabledRef.current = next;
                    setStageWoodenFishEnabled(next);
                    if (!next) {
                      void clearWoodenFishCues();
                    }
                    void persistMixer({ stageWoodenFish: next });
                  }}
                >
                  <Text
                    style={{
                      fontSize: fs(13),
                      fontWeight: '800',
                      color: stageWoodenFishEnabled ? colors.primary : colors.textLight,
                    }}
                  >
                    {stageWoodenFishEnabled ? (isHant ? '已開啟' : isZh ? '已开启' : tx(language, "ON")) : (isHant ? '關閉' : isZh ? '关闭' : tx(language, "OFF"))}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={[styles.soundSelector, { backgroundColor: colors.card, marginBottom: 0 }]}>
              <Text style={[styles.soundSelectorLabel, { color: colors.textSecondary, flex: 1, flexShrink: 1 }]} numberOfLines={1}>
                {voiceUi.label}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(10), flexShrink: 0 }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isSpeakingIntro ? voiceUi.stopBtn : voiceUi.testBtn}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    if (isSpeakingIntro) {
                      void clearVoiceIntro();
                    } else {
                      void triggerVoiceOutline(activeMode, selectedDuration);
                    }
                  }}
                  style={{
                    paddingHorizontal: rs(8),
                    paddingVertical: vs(3),
                    borderRadius: rs(8),
                    backgroundColor: isSpeakingIntro ? safeHexAlpha(colors.warning, '22', '#C48329') : safeHexAlpha(colors.primary, '18'),
                  }}
                >
                  <Text
                    style={{
                      fontSize: fs(11.5),
                      fontWeight: '800',
                      color: isSpeakingIntro ? colors.warning : colors.primary,
                    }}
                  >
                    {isSpeakingIntro ? voiceUi.stopBtn : voiceUi.testBtn}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="switch"
                  accessibilityState={{ checked: voiceGuideEnabled }}
                  accessibilityLabel={voiceUi.label}
                  onPress={() => {
                    const next = !voiceGuideEnabled;
                    void Haptics.selectionAsync().catch(() => {});
                    voiceGuideEnabledRef.current = next;
                    setVoiceGuideEnabled(next);
                    if (!next) {
                      void clearVoiceIntro();
                    }
                    void persistMixer({ voiceGuide: next });
                  }}
                >
                  <Text
                    style={{
                      fontSize: fs(13),
                      fontWeight: '800',
                      color: voiceGuideEnabled ? colors.primary : colors.textLight,
                    }}
                  >
                    {voiceGuideEnabled ? voiceUi.onLabel : voiceUi.offLabel}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            {isZh && voiceGuideEnabled && (
              <View
                style={{
                  backgroundColor: colors.card,
                  borderRadius: rs(12),
                  paddingHorizontal: rs(16),
                  paddingVertical: vs(12),
                }}
              >
                <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(8) }}>
                  {isHant ? '🗣️ 語音腔調 / 方言切換' : '🗣️ 语音腔调 / 方言切换'}
                </Text>
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                  {CHINESE_VOICE_DIALECTS.map((d) => {
                    const active = voiceDialect === d.id;
                    const label = isHant ? d.labelZhHant : d.labelZh;
                    return (
                      <TouchableOpacity
                        key={d.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={label}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          hasExplicitDialectRef.current = true;
                          voiceDialectRef.current = d.id;
                          setVoiceDialect(d.id);
                          void persistMixer({ voiceDialect: d.id });
                          if (isSpeakingIntro) {
                            void triggerVoiceOutline(activeMode, selectedDuration, d.id);
                          }
                        }}
                        style={{
                          paddingHorizontal: rs(10),
                          paddingVertical: vs(5),
                          borderRadius: rs(999),
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: fs(12),
                            fontWeight: active ? '800' : '600',
                            color: active ? colors.primary : colors.textSecondary,
                          }}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
            {scriptureAvailable && (
              <View
                style={{
                  backgroundColor: colors.card,
                  borderRadius: rs(12),
                  paddingHorizontal: rs(16),
                  paddingVertical: vs(12),
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: rs(8),
                    marginBottom: vs(8),
                  }}
                >
                  <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.text, flexShrink: 1 }}>
                    {scriptureUi.sectionTitle}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8) }}>
                    {scriptureId !== 'none' ? (
                      <>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`${scriptureUi.volumeLabel} ${Math.round(scriptureVolume * 100)}%`}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            const curIdx = SCRIPTURE_VOLUME_STEPS.findIndex(
                              (v) => Math.abs(v - scriptureVolume) < 0.05
                            );
                            const nextVol =
                              SCRIPTURE_VOLUME_STEPS[(curIdx + 1) % SCRIPTURE_VOLUME_STEPS.length];
                            scriptureVolumeRef.current = nextVol;
                            setScriptureVolumeState(nextVol);
                            void setScriptureVolume(nextVol);
                            void persistMixer({ scriptureVolume: nextVol });
                          }}
                          style={{
                            paddingHorizontal: rs(8),
                            paddingVertical: vs(4),
                            borderRadius: rs(8),
                            backgroundColor: colors.backgroundSecondary,
                            borderWidth: 1,
                            borderColor: colors.border,
                          }}
                        >
                          <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                            {`${scriptureUi.volumeLabel} ${Math.round(scriptureVolume * 100)}%`}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityState={{ selected: isPreviewingScripture }}
                          accessibilityLabel={isPreviewingScripture ? scriptureUi.stopLabel : scriptureUi.previewLabel}
                          onPress={async () => {
                            void Haptics.selectionAsync().catch(() => {});
                            if (isPreviewingScripture) {
                              setIsPreviewingScripture(false);
                              setActiveMixTrackId(null);
                              if (!isTimerRunningRef.current) releaseAudioChannel('meditation');
                              void stopScripturePlayback();
                            } else {
                              if (!(await claimAudioChannel('meditation'))) return;
                              if (!isMountedRef.current) {
                                releaseAudioChannel('meditation');
                                return;
                              }
                              if (isSpeakingIntro) {
                                await clearVoiceIntro();
                              }
                              if (!isMountedRef.current || getActiveAudioChannel() !== 'meditation') return;
                              setIsPreviewingScripture(true);
                              void startScripturePlayback(
                                scriptureIdRef.current,
                                scriptureVolumeRef.current,
                                (trackId) => {
                                  if (isMountedRef.current) setActiveMixTrackId(trackId);
                                },
                                {
                                  mokugyoTempo: mokugyoTempoRef.current,
                                  playbackRate: scriptureRateRef.current,
                                  language: languageRef.current,
                                }
                              );
                              void recordTodayScriptureListeningOnce(scriptureIdRef.current);
                            }
                          }}
                          style={{
                            paddingHorizontal: rs(10),
                            paddingVertical: vs(4),
                            borderRadius: rs(8),
                            borderWidth: 1,
                            borderColor: isPreviewingScripture ? colors.warning : colors.primary,
                            backgroundColor: isPreviewingScripture
                              ? safeHexAlpha(colors.warning, '18', '#C48329')
                              : safeHexAlpha(colors.primary, '14'),
                          }}
                        >
                          <Text
                            style={{
                              fontSize: fs(11.5),
                              fontWeight: '700',
                              color: isPreviewingScripture ? colors.warning : colors.primary,
                            }}
                          >
                            {isPreviewingScripture ? scriptureUi.stopLabel : scriptureUi.previewLabel}
                          </Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <Text style={{ fontSize: fs(11.5), fontWeight: '600', color: colors.textLight }}>
                        {scriptureUi.defaultOffLabel}
                      </Text>
                    )}
                  </View>
                </View>
                {scriptureUi.chineseOnlyNotice && (isZh || intlMeditationTrackIds.size === 0) && (
                  <View
                    style={{
                      backgroundColor: safeHexAlpha(colors.warning, '14', '#C48329'),
                      borderColor: safeHexAlpha(colors.warning, '40', '#C48329'),
                      borderWidth: 1,
                      borderRadius: rs(8),
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(6),
                      marginBottom: vs(8),
                    }}
                  >
                    <Text style={{ fontSize: fs(11), fontWeight: '600', color: colors.warning }}>
                      {`🀄 ${scriptureUi.chineseOnlyNotice}`}
                    </Text>
                  </View>
                )}
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                  {MEDITATION_SCRIPTURES.filter((item) => {
                    if (isZh || intlMeditationTrackIds.size === 0) return true;
                    return item.id === 'none' || item.id === 'all_mix' || intlMeditationTrackIds.has(item.id);
                  }).map((item) => {
                    const active = scriptureId === item.id;
                    const label = getScriptureShortLabel(item, language);
                    return (
                      <TouchableOpacity
                        key={item.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={label}
                        onPress={async () => {
                          void Haptics.selectionAsync().catch(() => {});
                          scriptureIdRef.current = item.id;
                          setScriptureId(item.id);
                          void persistMixer({ scriptureId: item.id });
                          if (item.id === 'none') {
                            setIsPreviewingScripture(false);
                            setActiveMixTrackId(null);
                            if (!isTimerRunningRef.current) releaseAudioChannel('meditation');
                            void stopScripturePlayback();
                          } else if (isPreviewingScripture) {
                            if (!(await claimAudioChannel('meditation'))) return;
                            if (!isMountedRef.current) {
                              releaseAudioChannel('meditation');
                              return;
                            }
                            if (isSpeakingIntro) {
                              await clearVoiceIntro();
                            }
                            if (!isMountedRef.current || getActiveAudioChannel() !== 'meditation') return;
                            void startScripturePlayback(
                              item.id,
                              scriptureVolumeRef.current,
                              (trackId) => setActiveMixTrackId(trackId),
                              {
                                mokugyoTempo: mokugyoTempoRef.current,
                                playbackRate: scriptureRateRef.current,
                                language: languageRef.current,
                              }
                            );
                            void recordTodayScriptureListeningOnce(item.id);
                          }
                        }}
                        style={{
                          paddingHorizontal: rs(10),
                          paddingVertical: vs(5),
                          borderRadius: rs(999),
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: fs(12),
                            fontWeight: active ? '800' : '600',
                            color: active ? colors.primary : colors.textSecondary,
                          }}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text
                  style={{
                    fontSize: fs(11),
                    color: colors.textSecondary,
                    marginTop: vs(7),
                  }}
                >
                  {scriptureId === 'all_mix' && isPreviewingScripture && activeMixTrackId
                    ? `${getScriptureSubtitle(activeScriptureMeta, language)} · ${
                        scriptureUi.nowPlayingPrefix
                      }${getScriptureShortLabel(getScriptureMeta(activeMixTrackId), language)}`
                    : getScriptureSubtitle(activeScriptureMeta, language)}
                </Text>
                {scriptureId !== 'none' && (
                  <View style={{ marginTop: vs(10), paddingTop: vs(8), borderTopWidth: 1, borderTopColor: colors.border }}>
                    <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                      {scriptureUi.mokugyoTempoLabel}
                    </Text>
                    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                      {MOKUGYO_TEMPO_OPTIONS.map((t) => {
                        const active = mokugyoTempo === t.id;
                        const tempoLabel = getMokugyoTempoLabel(t, language);
                        return (
                          <TouchableOpacity
                            key={t.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={tempoLabel}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
                              mokugyoTempoRef.current = t.id;
                              setMokugyoTempo(t.id);
                              void setScriptureMokugyoTempo(t.id);
                              void persistMixer({ scriptureMokugyoTempo: t.id });
                            }}
                            style={{
                              paddingHorizontal: rs(9),
                              paddingVertical: vs(4),
                              borderRadius: rs(999),
                              borderWidth: 1,
                              borderColor: active ? colors.primary : colors.border,
                              backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                            }}
                          >
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: fs(11.5),
                                fontWeight: active ? '800' : '600',
                                color: active ? colors.primary : colors.textSecondary,
                              }}
                            >
                              {getMokugyoTempoLabel(t, language)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {hasActiveSession ? (() => {
          const modeMeta = getMeditationModeMeta(activeMode);
          const isCantongqi = activeMode === 'cantongqi_alchemy';
          const cantongqiSlot = isCantongqi ? getCantongqiSlotByIndex(cantongqiShichenIndex) : null;
          const cantongqiHourEntry = isCantongqi ? getCantongqiHourEntry(cantongqiHour) : null;
          const cantongqiFire = cantongqiSlot ? getFirePhaseMeta(cantongqiSlot.firePhase) : null;
          const cantongqiStages = cantongqiSlot ? cantongqiSlot.stages : modeMeta.stages;
          const totalSecs = activeTotalSecRef.current || selectedDuration * 60;
          const elapsedSecs = Math.max(0, totalSecs - timeLeft);
          const guideSnap = isCantongqi && cantongqiSlot
            ? getCantongqiStageAt(cantongqiSlot.shichenIndex, elapsedSecs, totalSecs)
            : getMeditationModeStageAt(activeMode, elapsedSecs, totalSecs);
          const cantongqiHourStepSnap = isCantongqi && cantongqiHourEntry
            ? getCantongqiHourStageAt(cantongqiHourEntry.hour, elapsedSecs, totalSecs)
            : null;
          const isFemaleSafetyProfile =
            settings.vitalityProfile === 'female_cycle' || Boolean(settings.cyclePauseActive);
          const breathSnap =
            activeMode === 'vitality_transmutation'
              ? getVitalityPhaseAt(elapsedSecs, totalSecs, 'classic_male')
              : null;
          const breathCueText = breathSnap
            ? breathSnap.breathPhase === 'inhale'
              ? isHant ? `🌬️ 吸氣升清 · ${breathSnap.breathSecondsLeft}s` : isZh ? `🌬️ 吸气升清 · ${breathSnap.breathSecondsLeft}s` : isEs ? `🌬️ Inhala · ${breathSnap.breathSecondsLeft}s` : txf(language, "🌬️ Inhale · {0}s", breathSnap.breathSecondsLeft)
              : breathSnap.breathPhase === 'hold'
              ? isZh ? `🔆 停息凝神 · ${breathSnap.breathSecondsLeft}s` : isEs ? `🔆 Mantén · ${breathSnap.breathSecondsLeft}s` : txf(language, "🔆 Hold · {0}s", breathSnap.breathSecondsLeft)
              : isHant ? `🍃 長呼降躁 · ${breathSnap.breathSecondsLeft}s` : isZh ? `🍃 长呼降躁 · ${breathSnap.breathSecondsLeft}s` : isEs ? `🍃 Exhala · ${breathSnap.breathSecondsLeft}s` : txf(language, "🍃 Slow Exhale · {0}s", breathSnap.breathSecondsLeft)
            : cantongqiHourEntry
            ? `${cantongqiFire?.icon || '☯️'} ${isZh ? zhCantongqi(cantongqiHourEntry.outline.breathDetailZh) : isEs ? cantongqiHourEntry.outline.breathDetailEs : tx(language, cantongqiHourEntry.outline.breathDetailEn)}`
            : null;

          return (
            <View style={[styles.timerDisplay, { backgroundColor: colors.card }]}>
              <View
                style={{
                  backgroundColor: safeHexAlpha(cantongqiFire?.color || colors.primary, '16'),
                  borderColor: safeHexAlpha(cantongqiFire?.color || colors.primary, '44'),
                  borderWidth: 1,
                  borderRadius: rs(999),
                  paddingHorizontal: rs(12),
                  paddingVertical: vs(4),
                  marginBottom: vs(10),
                }}
              >
                <Text style={{ fontSize: fs(12), fontWeight: '800', color: cantongqiFire?.color || colors.primary }}>
                  {cantongqiSlot && cantongqiHourEntry && cantongqiFire
                    ? isZh
                      ? `☯️ ${cantongqiHourEntry.timeRange} · ${zhCantongqi(cantongqiHourEntry.keLabelZh.split('（')[0])} · ${cantongqiSlot.hexagramSymbol}${zhCantongqi(cantongqiSlot.hexagramZh)}`
                      : isEs
                      ? `☯️ ${cantongqiHourEntry.timeRange} · ${cantongqiSlot.branchEs} · ${cantongqiSlot.hexagramSymbol}`
                      : `☯️ ${cantongqiHourEntry.timeRange} · ${tx(language, cantongqiHourEntry.keLabelEn)} · ${cantongqiSlot.hexagramSymbol}`
                    : `${modeMeta.icon} ${isZh ? zhMode(modeMeta.titleZh) : isEs ? modeMeta.titleEs : tx(language, modeMeta.titleEn)}`}
                </Text>
              </View>

              {/* 背景音效动画 */}
              {isTimerRunning && backgroundSound !== 'none' && timerVisualMode === 'digital' && (
                <MeditationAnimation soundType={backgroundSound as 'rain' | 'ocean' | 'insects' | 'birds'} />
              )}
              <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(8), marginBottom: vs(6) }}>
                {(['digital', 'incense'] as const).map((modeId) => {
                  const active = timerVisualMode === modeId;
                  const optLabel = localizeTimerVisualMode(modeId, language);
                  return (
                    <TouchableOpacity
                      key={modeId}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={optLabel}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setTimerVisualMode(modeId);
                        void persistMixer({ timerVisualMode: modeId });
                      }}
                      style={{
                        paddingHorizontal: rs(10),
                        paddingVertical: vs(4),
                        borderRadius: rs(999),
                        borderWidth: 1,
                        borderColor: active ? safeHexAlpha(colors.primary, '55') : colors.border,
                        backgroundColor: active ? safeHexAlpha(colors.primary, '14') : colors.backgroundSecondary,
                      }}
                    >
                      <Text style={{ fontSize: fs(11), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}>
                        {optLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {timerVisualMode === 'incense' ? (
                <IncenseBurnTimer
                  totalSeconds={totalSecs}
                  timeLeft={timeLeft}
                  isRunning={isTimerRunning}
                  colors={colors}
                  isZh={isZh}
                />
              ) : (
                <Text style={[styles.timerValue, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.2}>{formatTime(timeLeft)}</Text>
              )}
              <Text style={[styles.timerLabel, { color: colors.textSecondary, marginBottom: vs(8) }]}>
                {getMeditatingLabel()}
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  alignItems: 'center',
                  maxWidth: '100%',
                  gap: rs(8),
                  marginBottom: vs(showActiveScripturePanel ? 8 : guideSnap.stage ? 10 : 16),
                }}
              >
                <TouchableOpacity
                  accessibilityRole="switch"
                  accessibilityState={{ checked: voiceGuideEnabled }}
                  accessibilityLabel={voiceGuideEnabled ? voiceUi.pillOn : voiceUi.pillOff}
                  onPress={() => {
                    const next = !voiceGuideEnabled;
                    void Haptics.selectionAsync().catch(() => {});
                    voiceGuideEnabledRef.current = next;
                    setVoiceGuideEnabled(next);
                    if (!next) {
                      void clearVoiceIntro();
                    } else {
                      void triggerVoiceOutline(activeMode, Math.max(1, Math.round((activeTotalSecRef.current || 900) / 60)));
                    }
                    void persistMixer({ voiceGuide: next });
                  }}
                  style={{
                    maxWidth: '100%',
                    flexShrink: 1,
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(4),
                    borderRadius: rs(999),
                    borderWidth: 1,
                    borderColor: voiceGuideEnabled ? safeHexAlpha(colors.primary, '44') : colors.border,
                    backgroundColor: voiceGuideEnabled ? safeHexAlpha(colors.primary, '14') : colors.backgroundSecondary,
                  }}
                >
                  <Text
                    style={{ fontSize: fs(11), fontWeight: '800', color: voiceGuideEnabled ? colors.primary : colors.textLight }}
                    numberOfLines={1}
                  >
                    {voiceGuideEnabled
                      ? isZh && activeDialectLabel
                        ? `${voiceUi.pillOn} · ${activeDialectLabel}`
                        : voiceUi.pillOn
                      : voiceUi.pillOff}
                  </Text>
                </TouchableOpacity>

                {isSpeakingIntro && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={voiceUi.speakingBanner}
                    onPress={() => void clearVoiceIntro()}
                    style={{
                      maxWidth: '100%',
                      flexShrink: 1,
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(4),
                      borderRadius: rs(999),
                      backgroundColor: safeHexAlpha(colors.warning, '20', '#C48329'),
                    }}
                  >
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.warning }} numberOfLines={1}>
                      {voiceUi.speakingBanner}
                    </Text>
                  </TouchableOpacity>
                )}

                {scriptureAvailable && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ expanded: showActiveScripturePanel }}
                    accessibilityLabel={scriptureUi.sectionTitle}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setShowActiveScripturePanel((prev) => !prev);
                    }}
                    style={{
                      maxWidth: '100%',
                      flexShrink: 1,
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(4),
                      borderRadius: rs(999),
                      borderWidth: 1,
                      borderColor:
                        scriptureId === 'none' || isScripturePausedInSession
                          ? showActiveScripturePanel
                            ? safeHexAlpha(colors.primary, '55')
                            : colors.border
                          : safeHexAlpha(colors.primary, '44'),
                      backgroundColor:
                        scriptureId === 'none' || isScripturePausedInSession
                          ? colors.backgroundSecondary
                          : safeHexAlpha(colors.primary, '14'),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(11),
                        fontWeight: '700',
                        color:
                          scriptureId === 'none' || isScripturePausedInSession
                            ? colors.textSecondary
                            : colors.primary,
                      }}
                      numberOfLines={1}
                    >
                      {`${
                        scriptureId === 'none'
                          ? `📜 ${scriptureUi.offPillLabel}`
                          : scriptureId === 'all_mix'
                          ? !isScripturePausedInSession && activeMixTrackId
                            ? `📜 ${scriptureUi.mixPrefix}·${getScriptureShortLabel(
                                getScriptureMeta(activeMixTrackId),
                                language
                              )} · ${scriptureUi.playingLabel}`
                            : `📜 ${scriptureUi.mixPrefix} · ${
                                isScripturePausedInSession ? scriptureUi.mutedLabel : scriptureUi.playingLabel
                              }`
                          : `📜 ${getScriptureShortLabel(activeScriptureMeta, language)} · ${
                              isScripturePausedInSession ? scriptureUi.mutedLabel : scriptureUi.playingLabel
                            }`
                      } ${showActiveScripturePanel ? '▴' : '▾'}`}
                    </Text>
                  </TouchableOpacity>
                )}

                {scriptureAvailable && scriptureId !== 'none' && !isScripturePausedInSession && liveScriptureProgress && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? `聽經 ${liveScriptureProgress.coveragePct}%/80%` : isZh ? `听经 ${liveScriptureProgress.coveragePct}%/80%` : `${liveScriptureProgress.coveragePct}%/80%`}
                    onPress={() => setShowScriptureStatsModal(true)}
                    style={{
                      paddingHorizontal: rs(9),
                      paddingVertical: vs(4),
                      borderRadius: rs(999),
                      borderWidth: 1,
                      borderColor: liveScriptureProgress.completedInPass ? safeHexAlpha(colors.success, '55') : colors.border,
                      backgroundColor: liveScriptureProgress.completedInPass
                        ? safeHexAlpha(colors.success, '18')
                        : colors.backgroundSecondary,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(10.5),
                        fontWeight: '700',
                        color: liveScriptureProgress.completedInPass ? colors.success : colors.textSecondary,
                      }}
                    >
                      {liveScriptureProgress.completedInPass
                        ? isHant
                          ? `✓ 本遍已達${liveScriptureProgress.coveragePct}%`
                          : isZh
                          ? `✓ 本遍已达${liveScriptureProgress.coveragePct}%`
                          : txf(language, "✓ {0}% Pass", liveScriptureProgress.coveragePct)
                        : isHant
                        ? `聽經 ${liveScriptureProgress.coveragePct}%/80%`
                        : isZh
                        ? `听经 ${liveScriptureProgress.coveragePct}%/80%`
                        : `${liveScriptureProgress.coveragePct}%/80%`}
                    </Text>
                  </TouchableOpacity>
                )}

                {scriptureAvailable && scriptureId !== 'none' && !isScripturePausedInSession && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={scriptureUi.mokugyoTempoLabel}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      const idx = MOKUGYO_TEMPO_OPTIONS.findIndex((o) => o.id === mokugyoTempoRef.current);
                      const next = MOKUGYO_TEMPO_OPTIONS[(idx + 1) % MOKUGYO_TEMPO_OPTIONS.length];
                      mokugyoTempoRef.current = next.id;
                      setMokugyoTempo(next.id);
                      void setScriptureMokugyoTempo(next.id);
                      void persistMixer({ scriptureMokugyoTempo: next.id });
                    }}
                    style={{
                      maxWidth: '100%',
                      flexShrink: 1,
                      paddingHorizontal: rs(10),
                      paddingVertical: vs(4),
                      borderRadius: rs(999),
                      borderWidth: 1,
                      borderColor: activeMokugyoTempoMeta.bpm > 0 ? safeHexAlpha(colors.primary, '44') : colors.border,
                      backgroundColor:
                        activeMokugyoTempoMeta.bpm > 0 ? safeHexAlpha(colors.primary, '12') : colors.backgroundSecondary,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(11),
                        fontWeight: '700',
                        color: activeMokugyoTempoMeta.bpm > 0 ? colors.primary : colors.textLight,
                      }}
                      numberOfLines={1}
                    >
                      {`🪵 ${
                        activeMokugyoTempoMeta.bpm > 0
                          ? `${activeMokugyoTempoMeta.bpm}${scriptureUi.mokugyoPillUnit}`
                          : getMokugyoTempoLabel(activeMokugyoTempoMeta, language)
                      }`}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '經文注音' : isZh ? '经文注音' : tx(language, "Reader")}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    const target =
                      activeMixTrackId ??
                      (scriptureId !== 'none' && scriptureId !== 'all_mix'
                        ? scriptureId
                        : 'amitabha_chant');
                    setReaderTrackId(target);
                    setShowReaderModal(true);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: rs(4),
                    paddingHorizontal: rs(9),
                    paddingVertical: vs(4),
                    borderRadius: rs(999),
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.backgroundSecondary,
                  }}
                >
                  <ZenIcon name="subtitle" size={13} color={colors.primary} />
                  <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                    {isHant ? '經文注音' : isZh ? '经文注音' : tx(language, "Reader")}
                  </Text>
                </TouchableOpacity>
              </View>

              {scriptureAvailable && showActiveScripturePanel && (
                <View
                  style={{
                    width: '100%',
                    backgroundColor: colors.backgroundSecondary,
                    borderRadius: rs(14),
                    padding: rs(12),
                    borderWidth: 1,
                    borderColor: safeHexAlpha(colors.primary, '36'),
                    marginBottom: vs(guideSnap.stage ? 12 : 16),
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: rs(6),
                      marginBottom: vs(8),
                    }}
                  >
                    <Text
                      style={{ fontSize: fs(12), fontWeight: '700', color: colors.text, flexShrink: 1 }}
                    >
                      {scriptureUi.liveSwitchTitle}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: rs(6) }}>
                      {scriptureId !== 'none' && (
                        <>
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={`${scriptureUi.volumeLabel} ${Math.round(scriptureVolume * 100)}%`}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
                              const curIdx = SCRIPTURE_VOLUME_STEPS.findIndex(
                                (v) => Math.abs(v - scriptureVolume) < 0.05
                              );
                              const nextVol =
                                SCRIPTURE_VOLUME_STEPS[(curIdx + 1) % SCRIPTURE_VOLUME_STEPS.length];
                              scriptureVolumeRef.current = nextVol;
                              setScriptureVolumeState(nextVol);
                              void setScriptureVolume(nextVol);
                              void persistMixer({ scriptureVolume: nextVol });
                            }}
                            style={{
                              paddingHorizontal: rs(8),
                              paddingVertical: vs(4),
                              borderRadius: rs(8),
                              backgroundColor: colors.card,
                              borderWidth: 1,
                              borderColor: colors.border,
                            }}
                          >
                            <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                              {`${scriptureUi.volumeLabel} ${Math.round(scriptureVolume * 100)}%`}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={formatScriptureRateLabel(scriptureRate)}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
                              const curRateIdx = SCRIPTURE_PLAYBACK_RATES.findIndex(
                                (r) => Math.abs(r - scriptureRate) < 0.01
                              );
                              const nextRate =
                                SCRIPTURE_PLAYBACK_RATES[(curRateIdx + 1) % SCRIPTURE_PLAYBACK_RATES.length];
                              scriptureRateRef.current = nextRate;
                              setScriptureRateState(nextRate);
                              void setScripturePlaybackRate(nextRate);
                              void persistMixer({ scriptureRate: nextRate });
                            }}
                            style={{
                              paddingHorizontal: rs(8),
                              paddingVertical: vs(4),
                              borderRadius: rs(8),
                              backgroundColor: colors.card,
                              borderWidth: 1,
                              borderColor: colors.border,
                            }}
                          >
                            <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                              {formatScriptureRateLabel(scriptureRate)}
                            </Text>
                          </TouchableOpacity>
                          {(['previous', 'next'] as const).map((dir) => (
                            <TouchableOpacity
                              key={dir}
                              accessibilityRole="button"
                              accessibilityLabel={dir === 'previous' ? (isHant ? '上一經' : isZh ? '上一经' : '⏮') : isHant ? '下一經' : isZh ? '下一经' : '⏭'}
                              onPress={() => {
                                void Haptics.selectionAsync().catch(() => {});
                                void skipScriptureTrack(dir, (pct) => {
                                  if (isMountedRef.current) setScriptureDownloadPct(pct);
                                })
                                  .then((switched) => {
                                    if (!switched || !isMountedRef.current) return;
                                    setIsScripturePausedInSession(false);
                                    setActiveMixTrackId(switched);
                                    if (scriptureIdRef.current !== 'all_mix') {
                                      scriptureIdRef.current = switched;
                                      setScriptureId(switched);
                                      void persistMixer({ scriptureId: switched });
                                    }
                                    void recordTodayScriptureListeningOnce(
                                      scriptureIdRef.current === 'all_mix' ? 'all_mix' : switched
                                    );
                                  })
                                  .catch(() => {});
                              }}
                              style={{
                                paddingHorizontal: rs(8),
                                paddingVertical: vs(4),
                                borderRadius: rs(8),
                                backgroundColor: colors.card,
                                borderWidth: 1,
                                borderColor: colors.border,
                              }}
                            >
                              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
                                {dir === 'previous' ? (isHant ? '上一經' : isZh ? '上一经' : '⏮') : isHant ? '下一經' : isZh ? '下一经' : '⏭'}
                              </Text>
                            </TouchableOpacity>
                          ))}
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityState={{ selected: isScripturePausedInSession }}
                            accessibilityLabel={isScripturePausedInSession ? scriptureUi.resumeBtnLabel : scriptureUi.muteBtnLabel}
                            onPress={async () => {
                              void Haptics.selectionAsync().catch(() => {});
                              const nextPaused = !isScripturePausedInSession;
                              setIsScripturePausedInSession(nextPaused);
                              if (nextPaused) {
                                setActiveMixTrackId(null);
                                void stopScripturePlayback();
                              } else {
                                if (!(await claimAudioChannel('meditation'))) return;
                                if (!isMountedRef.current || !isTimerRunningRef.current) {
                                  releaseAudioChannel('meditation');
                                  return;
                                }
                                if (isSpeakingIntro) {
                                  await clearVoiceIntro();
                                  if (!isMountedRef.current || !isTimerRunningRef.current) {
                                    releaseAudioChannel('meditation');
                                    return;
                                  }
                                }
                                void startScripturePlayback(
                                  scriptureIdRef.current,
                                  scriptureVolumeRef.current,
                                  (trackId) => {
                                    if (isMountedRef.current) setActiveMixTrackId(trackId);
                                  },
                                  {
                                    mokugyoTempo: mokugyoTempoRef.current,
                                    playbackRate: scriptureRateRef.current,
                                    language: languageRef.current,
                                  }
                                ).catch(() => {});
                                void recordTodayScriptureListeningOnce(scriptureIdRef.current);
                              }
                            }}
                            style={{
                              paddingHorizontal: rs(8),
                              paddingVertical: vs(4),
                              borderRadius: rs(8),
                              borderWidth: 1,
                              borderColor: isScripturePausedInSession ? colors.primary : colors.warning,
                              backgroundColor: isScripturePausedInSession
                                ? safeHexAlpha(colors.primary, '14')
                                : safeHexAlpha(colors.warning, '18', '#C48329'),
                            }}
                          >
                            <Text
                              style={{
                                fontSize: fs(11),
                                fontWeight: '700',
                                color: isScripturePausedInSession ? colors.primary : colors.warning,
                              }}
                            >
                              {isScripturePausedInSession ? scriptureUi.resumeBtnLabel : scriptureUi.muteBtnLabel}
                            </Text>
                          </TouchableOpacity>
                        </>
                      )}
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={scriptureUi.collapseBtnLabel}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setShowActiveScripturePanel(false);
                        }}
                        style={{
                          paddingHorizontal: rs(8),
                          paddingVertical: vs(4),
                          borderRadius: rs(8),
                          backgroundColor: colors.card,
                          borderWidth: 1,
                          borderColor: colors.border,
                        }}
                      >
                        <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
                          {scriptureUi.collapseBtnLabel}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {scriptureUi.chineseOnlyNotice && (isZh || intlMeditationTrackIds.size === 0) && (
                    <View
                      style={{
                        backgroundColor: safeHexAlpha(colors.warning, '14', '#C48329'),
                        borderColor: safeHexAlpha(colors.warning, '40', '#C48329'),
                        borderWidth: 1,
                        borderRadius: rs(8),
                        paddingHorizontal: rs(9),
                        paddingVertical: vs(5),
                        marginBottom: vs(8),
                      }}
                    >
                      <Text style={{ fontSize: fs(10.5), fontWeight: '600', color: colors.warning }}>
                        {`🀄 ${scriptureUi.chineseOnlyNotice}`}
                      </Text>
                    </View>
                  )}

                  <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                    {MEDITATION_SCRIPTURES.filter((item) => {
                      if (isZh || intlMeditationTrackIds.size === 0) return true;
                      return item.id === 'none' || item.id === 'all_mix' || intlMeditationTrackIds.has(item.id);
                    }).map((item) => {
                      const active = scriptureId === item.id;
                      const label = getScriptureShortLabel(item, language);
                      return (
                        <TouchableOpacity
                          key={item.id}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={label}
                          onPress={() => handleSelectScriptureInSession(item.id)}
                          style={{
                            paddingHorizontal: rs(10),
                            paddingVertical: vs(5),
                            borderRadius: rs(999),
                            borderWidth: 1,
                            borderColor: active ? colors.primary : colors.border,
                            backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.card,
                          }}
                        >
                          <Text
                            numberOfLines={1}
                            style={{
                              fontSize: fs(11.5),
                              fontWeight: active ? '800' : '600',
                              color: active ? colors.primary : colors.textSecondary,
                            }}
                          >
                            {label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {scriptureId !== 'none' && (
                    <View
                      style={{
                        marginTop: vs(8),
                        paddingTop: vs(8),
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: fs(11),
                          fontWeight: '700',
                          color: colors.textSecondary,
                          marginBottom: vs(6),
                        }}
                      >
                        {scriptureUi.mokugyoTempoLabel}
                      </Text>
                      <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
                        {MOKUGYO_TEMPO_OPTIONS.map((t) => {
                          const active = mokugyoTempo === t.id;
                          const tempoLabel = getMokugyoTempoLabel(t, language);
                          return (
                            <TouchableOpacity
                              key={t.id}
                              accessibilityRole="tab"
                              accessibilityState={{ selected: active }}
                              accessibilityLabel={tempoLabel}
                              onPress={() => {
                                void Haptics.selectionAsync().catch(() => {});
                                mokugyoTempoRef.current = t.id;
                                setMokugyoTempo(t.id);
                                void setScriptureMokugyoTempo(t.id);
                                void persistMixer({ scriptureMokugyoTempo: t.id });
                              }}
                              style={{
                                paddingHorizontal: rs(9),
                                paddingVertical: vs(4),
                                borderRadius: rs(999),
                                borderWidth: 1,
                                borderColor: active ? colors.primary : colors.border,
                                backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.card,
                              }}
                            >
                              <Text
                                numberOfLines={1}
                                style={{
                                  fontSize: fs(11),
                                  fontWeight: active ? '800' : '600',
                                  color: active ? colors.primary : colors.textSecondary,
                                }}
                              >
                                {getMokugyoTempoLabel(t, language)}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  <Text
                    style={{
                      fontSize: fs(10.5),
                      color: colors.textSecondary,
                      marginTop: vs(7),
                    }}
                  >
                    {scriptureId === 'all_mix' && !isScripturePausedInSession && activeMixTrackId
                      ? `${getScriptureSubtitle(activeScriptureMeta, language)} · ${
                          scriptureUi.nowPlayingPrefix
                        }${getScriptureShortLabel(getScriptureMeta(activeMixTrackId), language)}`
                      : getScriptureSubtitle(activeScriptureMeta, language)}
                  </Text>
                </View>
              )}

              {guideSnap.stage && (
                <View
                  style={{
                    width: '100%',
                    backgroundColor: colors.backgroundSecondary,
                    borderRadius: rs(14),
                    padding: rs(12),
                    borderWidth: 1,
                    borderColor: safeHexAlpha(cantongqiFire?.color || colors.primary, '36'),
                    marginBottom: vs(14),
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: rs(8), marginBottom: vs(6) }}>
                    <Text
                      style={{ flex: 1, flexShrink: 1, fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary }}
                      numberOfLines={2}
                    >
                      {isZh
                        ? '阶梯切入自动敲木鱼（2/3/4阶段为1/2/3声）'
                        : isEs
                        ? 'Aviso con pez de madera (1/2/3 toques)'
                        : tx(language, "Wooden fish chime at stages 2–4 (1/2/3)")}
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="switch"
                      accessibilityState={{ checked: stageWoodenFishEnabled }}
                      accessibilityLabel={isHant ? '階梯切入自動敲木魚（2/3/4階段為1/2/3聲）' : isZh ? '阶梯切入自动敲木鱼（2/3/4阶段为1/2/3声）' : isEs ? 'Aviso con pez de madera (1/2/3 toques)' : tx(language, "Wooden fish chime at stages 2–4 (1/2/3)")}
                      onPress={() => {
                        const next = !stageWoodenFishEnabled;
                        void Haptics.selectionAsync().catch(() => {});
                        stageWoodenFishEnabledRef.current = next;
                        setStageWoodenFishEnabled(next);
                        if (!next) {
                          void clearWoodenFishCues();
                        }
                        void persistMixer({ stageWoodenFish: next });
                      }}
                      style={{
                        flexShrink: 0,
                        paddingHorizontal: rs(7),
                        paddingVertical: vs(2),
                        borderRadius: rs(8),
                        backgroundColor: stageWoodenFishEnabled ? safeHexAlpha(colors.primary, '1C') : colors.card,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: fs(10.5),
                          fontWeight: '800',
                          color: stageWoodenFishEnabled ? colors.primary : colors.textLight,
                        }}
                      >
                        {stageWoodenFishEnabled
                          ? isHant ? '🪵 木魚 開' : isZh ? '🪵 木鱼 开' : isEs ? '🪵 ON' : tx(language, "🪵 Chime ON")
                          : isHant ? '🔇 木魚 關' : isZh ? '🔇 木鱼 关' : isEs ? '🔇 OFF' : tx(language, "🔇 OFF")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{ flexDirection: 'row', gap: rs(5), marginBottom: vs(10) }}>
                    {cantongqiStages.map((st, idx) => {
                      const activeIdx = cantongqiHourStepSnap ? cantongqiHourStepSnap.stepIndex : guideSnap.stageIndex;
                      const current = idx === activeIdx;
                      const done = idx < activeIdx;
                      const stageColor = cantongqiFire?.color || colors.primary;
                      return (
                        <View
                          key={st.id}
                          style={{
                            flex: 1,
                            paddingVertical: vs(5),
                            paddingHorizontal: rs(3),
                            borderRadius: rs(8),
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: current ? stageColor : 'transparent',
                            backgroundColor: current
                              ? safeHexAlpha(stageColor, '18')
                              : done
                              ? safeHexAlpha(colors.success, '18', '#2E7D32')
                              : colors.card,
                          }}
                        >
                          <Text style={{ fontSize: fs(12) }}>{st.icon}</Text>
                          <Text
                            numberOfLines={1}
                            style={{
                              fontSize: fs(10),
                              fontWeight: '700',
                              color: current ? stageColor : colors.textSecondary,
                            }}
                          >
                            {isCantongqi && cantongqiSlot
                              ? localizeCantongqiStage(cantongqiSlot, st, language).short
                              : isZh
                              ? zhMode(st.shortZh)
                              : isEs
                              ? st.shortEs
                              : tx(language, st.shortEn)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  {cantongqiHourStepSnap && cantongqiHourEntry ? (
                    <>
                      <Text style={{ fontSize: fs(14), fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: vs(4) }}>
                        {isZh
                          ? zhCantongqi(`📋 本小时第 ${cantongqiHourStepSnap.stepIndex + 1}/4 步纲要`)
                          : isEs
                          ? `📋 Paso Horario ${cantongqiHourStepSnap.stepIndex + 1}/4`
                          : txf(language, "📋 Hourly Step {0}/4", cantongqiHourStepSnap.stepIndex + 1)}
                      </Text>
                      <Text style={{ fontSize: fs(13), fontWeight: '700', lineHeight: fs(19), color: colors.text, textAlign: 'center', marginBottom: vs(6) }}>
                        {isZh ? zhCantongqi(cantongqiHourStepSnap.stepZh) : isEs ? cantongqiHourStepSnap.stepEs : tx(language, cantongqiHourStepSnap.stepEn)}
                      </Text>
                      <Text style={{ fontSize: fs(11.5), lineHeight: fs(17), color: colors.textSecondary, textAlign: 'center' }}>
                        🪑 {isZh ? zhCantongqi(cantongqiHourEntry.outline.postureZh) : isEs ? cantongqiHourEntry.outline.postureEs : tx(language, cantongqiHourEntry.outline.postureEn)}
                      </Text>
                      <Text style={{ fontSize: fs(11), lineHeight: fs(16), color: '#B03A62', textAlign: 'center', marginTop: vs(4), fontWeight: '700' }}>
                        🚫 {isZh ? zhCantongqi(cantongqiHourEntry.outline.tabooZh) : isEs ? cantongqiHourEntry.outline.tabooEs : tx(language, cantongqiHourEntry.outline.tabooEn)}
                      </Text>
                    </>
                  ) : (() => {
                    const cantongqiStageCopy =
                      isCantongqi && cantongqiSlot
                        ? localizeCantongqiStage(cantongqiSlot, guideSnap.stage, language)
                        : null;
                    return (
                      <>
                        <Text style={{ fontSize: fs(14), fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: vs(4) }}>
                          {guideSnap.stage.icon}{' '}
                          {cantongqiStageCopy
                            ? cantongqiStageCopy.title
                            : isZh
                            ? zhMode(guideSnap.stage.titleZh)
                            : isEs
                            ? guideSnap.stage.titleEs
                            : tx(language, guideSnap.stage.titleEn)}
                        </Text>
                        <Text style={{ fontSize: fs(12.5), lineHeight: fs(18.5), color: colors.textSecondary, textAlign: 'center' }}>
                          {cantongqiStageCopy
                            ? cantongqiStageCopy.guidance
                            : isZh
                            ? zhMode(guideSnap.stage.guidanceZh)
                            : isEs
                            ? guideSnap.stage.guidanceEs
                            : tx(language, guideSnap.stage.guidanceEn)}
                        </Text>
                      </>
                    );
                  })()}

                  {breathCueText && (
                    <View
                      style={{
                        alignSelf: 'center',
                        marginTop: vs(10),
                        backgroundColor: safeHexAlpha(cantongqiFire?.color || colors.primary, '18'),
                        borderRadius: rs(999),
                        paddingHorizontal: rs(12),
                        paddingVertical: vs(5),
                      }}
                    >
                      <Text style={{ fontSize: fs(12), fontWeight: '800', color: cantongqiFire?.color || colors.primary }}>
                        {breathCueText}
                      </Text>
                    </View>
                  )}

                  {cantongqiSlot && isFemaleSafetyProfile && (
                    <Text
                      style={{
                        marginTop: vs(8),
                        fontSize: fs(11),
                        lineHeight: fs(16),
                        color: '#B03A62',
                        textAlign: 'center',
                        fontWeight: '600',
                      }}
                    >
                      🌸 {isZh ? cantongqiSlot.femaleGentleNoteZh : isEs ? cantongqiSlot.femaleGentleNoteEs : tx(language, cantongqiSlot.femaleGentleNoteEn)}
                    </Text>
                  )}
                </View>
              )}

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '切換混音' : isZh ? '切换混音' : tx(language, "Mixer")}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={{
                  backgroundColor: colors.backgroundSecondary,
                  borderRadius: rs(10),
                  paddingHorizontal: rs(14),
                  paddingVertical: vs(7),
                  marginBottom: vs(14),
                }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowSoundPicker(true);
                }}
              >
                <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary }}>
                  🎧 {isZh ? '背景音' : isEs ? 'Fondo' : tx(language, "Sound")}: {getSoundLabel(backgroundSound)} · {isHant ? '切換混音' : isZh ? '切换混音' : isEs ? 'Cambiar' : tx(language, "Mixer")} ›
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={getStopLabel()}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={[styles.stopButton, { backgroundColor: colors.error }]}
                onPress={requestStopSession}
              >
                <Text style={styles.stopButtonText}>{getStopLabel()}</Text>
              </TouchableOpacity>
            </View>
          );
        })() : (
          <>
            {activeMode !== 'standard' && (() => {
              const modeMeta = getMeditationModeMeta(activeMode);
              return (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: safeHexAlpha(colors.primary, '14'),
                    borderColor: safeHexAlpha(colors.primary, '44'),
                    borderWidth: 1,
                    borderRadius: rs(12),
                    paddingHorizontal: rs(12),
                    paddingVertical: vs(8),
                    marginBottom: vs(12),
                  }}
                >
                  <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.primary, flex: 1 }}>
                    {modeMeta.icon} {isHant ? `當前模式：${zhMode(modeMeta.titleZh)}` : isZh ? `当前模式：${modeMeta.titleZh}` : isEs ? `Modo: ${modeMeta.titleEs}` : txf(language, "Mode: {0}", modeMeta.titleEn)}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '切回常規' : isZh ? '切回常规' : isEs ? 'Clásico' : tx(language, "Reset ✕")}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      activeModeRef.current = 'standard';
                      setActiveMode('standard');
                    }}
                  >
                    <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.textSecondary }}>
                      {isHant ? '切回常規 ✕' : isZh ? '切回常规 ✕' : isEs ? 'Clásico ✕' : tx(language, "Reset ✕")}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })()}
            <View accessibilityRole="tablist" style={styles.durationsGrid}>
              {DURATIONS.map((duration) => {
                const selected = selectedDuration === duration;
                return (
                  <TouchableOpacity
                    key={duration}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${duration} ${getMinutesLabel()}`}
                    style={[
                      styles.durationCard,
                      selected
                        ? { backgroundColor: colors.primary }
                        : { backgroundColor: colors.card },
                    ]}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setSelectedDuration(duration);
                      saveSettings(duration);
                    }}
                  >
                    <View style={styles.durationContent}>
                      <Text
                        style={[
                          styles.durationValue,
                          { color: selected ? '#fff' : colors.text },
                        ]}
                      >
                        {duration}
                      </Text>
                      <Text
                        style={[
                          styles.durationLabel,
                          { color: selected ? '#fff' : colors.textSecondary },
                        ]}
                      >
                        {isHant ? '分鐘' : isZh ? '分钟' : 'm'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={getStartLabel()}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={[styles.startButton, { backgroundColor: colors.primary }]}
              onPress={() => startTimer()}
            >
              <Text style={styles.startButtonText}>
                {activeMode === 'ear_organ_perfect'
                  ? (isHant ? '👂 開始耳根圓通打坐' : isZh ? '👂 开始耳根圆通打坐' : isEs ? '👂 Iniciar Escucha' : tx(language, "👂 Start Ear-Organ Sit"))
                  : activeMode === 'vitality_transmutation'
                  ? (isHant ? '🌅 開始煉精化氣打坐' : isZh ? '🌅 开始炼精化气打坐' : isEs ? '🌅 Iniciar Meditación Vital' : tx(language, "🌅 Start Vitality Sit"))
                  : activeMode === 'cantongqi_alchemy'
                  ? (isHant ? '☯️ 開始參同契順時打坐' : isZh ? '☯️ 开始参同契顺时打坐' : isEs ? '☯️ Iniciar Cantongqi' : tx(language, "☯️ Start Cantongqi Sit"))
                  : getStartLabel()}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* 打坐分析与具体行程卡（累计时间 / 频率曲线 / 打坐类型 / 近期行程） */}
      <MeditationAnalyticsCard
        practiceRecords={practiceRecords}
        totalMinutes={stats.totalMeditationMinutes || 0}
        sessionCount={stats.meditationSessionCount || 0}
        longestSession={stats.longestMeditationSession || 0}
        language={language}
        colors={colors}
        practitionerBadge={practitionerBadge}
        onOpenShare={stableModalHandlers.openShareModal}
        onScrubChange={setIsScrubbingAnalytics}
        containerStyle={analyticsCardContainerStyle}
      />

      {/* 无言同频共修心灯池（零自由文本，100%合规） */}
      <View style={{ marginHorizontal: rl.horizontalPadding }}>
        <HeartLampPool />
      </View>

      {/* Social panel */}
      <View style={[styles.socialSection, { marginHorizontal: rl.horizontalPadding, marginTop: vs(12) }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ expanded: showSocial }}
          accessibilityLabel={`${social.onlineCount} ${isZh ? '人打坐中' : isEs ? 'meditando' : tx(language, 'meditating')}`}
          style={[styles.socialToggle, { backgroundColor: colors.card }]}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setShowSocial(!showSocial);
          }}
        >
          <Text style={[styles.socialToggleText, { color: colors.text }]}>
            👥 {social.onlineCount} {isZh ? '人打坐中' : isEs ? 'meditando' : tx(language, 'meditating')}
          </Text>
          <Text style={[styles.socialToggleArrow, { color: colors.textSecondary }]}>
            {showSocial ? '▼' : '▶'}
          </Text>
        </TouchableOpacity>

        {showSocial && (
          <View style={styles.socialContent}>
            <NicknameEditField />
            <OnlineMeditatorsList />
          </View>
        )}
      </View>

      {/* 分享按钮 */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={meditationShareCopy.bottomShareCta}
        style={[styles.shareButton, { backgroundColor: colors.primary, marginHorizontal: rl.horizontalPadding }]}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          setShowShareModal(true);
        }}
      >
        <Text style={styles.shareButtonText}>
          🪷 {meditationShareCopy.bottomShareCta}
        </Text>
      </TouchableOpacity>

      {/* 音效来源说明 */}
      <Text style={[styles.attributionText, { color: colors.textLight, paddingHorizontal: rl.horizontalPadding }]}>
        {isHant ? '部分音效來源' : isZh ? '部分音效来源' : isEs ? 'Algunas fuentes de sonido' : tx(language, "Some Sound Effects")}: Pixabay (royalty-free)
      </Text>

      {isBillingEnabled && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            isHant
              ? '靜坐圓滿，隨喜奉茶'
              : isZh
              ? '静坐圆满，随喜奉茶'
              : tx(language, "🪷 Mindful calm — buy the creator a cup of tea →")
          }
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            openProStore();
          }}
          style={{ alignItems: 'center', marginTop: vs(8), marginBottom: vs(6) }}
        >
          <Text style={{ fontSize: fs(12), color: colors.primary, fontWeight: '600' }}>
            {isHant
              ? '🪷 靜坐圓滿，如覺有幫助，歡迎隨喜奉茶 →'
              : isZh
              ? '🪷 静坐圆满，如觉有帮助，欢迎随喜奉茶 →'
              : isEs
              ? '🪷 ¿Paz interior? Invita un té al autor →'
              : tx(language, "🪷 Mindful calm — buy the creator a cup of tea →")}
          </Text>
        </TouchableOpacity>
      )}

      {/* 双轨环境音混音台弹窗 */}
      {showSoundPicker && (
      <Modal
        visible={showSoundPicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowSoundPicker(false)}
      >
        <View accessibilityViewIsModal style={[styles.modalOverlay, { paddingLeft: Math.max(rs(20), insets.left), paddingRight: Math.max(rs(20), insets.right) }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowSoundPicker(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 480), maxHeight: '86%', marginBottom: Math.max(0, insets.bottom) }]}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '🎧 雙軌氛圍混音台' : isZh ? '🎧 双轨氛围混音台' : isEs ? '🎧 Mezclador Ambiental' : tx(language, "🎧 Dual Ambient Mixer")}
            </Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary, marginBottom: vs(6) }}>
                {isHant ? '一鍵禪意預設' : isZh ? '一键禅意预设' : isEs ? 'Preajustes Rápidos' : tx(language, "Quick Presets")}
                {!isLiteUnlocked ? ' (Lite 🔒)' : ''}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rs(6), marginBottom: vs(12) }}>
                {MIXER_PRESETS.map((preset) => {
                  const presetTitle = localizeMixerPresetLabel(preset.id, language);
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      accessibilityRole="button"
                      accessibilityLabel={presetTitle}
                      style={{
                        paddingHorizontal: rs(10),
                        paddingVertical: vs(6),
                        borderRadius: rs(10),
                        borderWidth: 1,
                        borderColor: safeHexAlpha(colors.primary, '55'),
                        backgroundColor: safeHexAlpha(colors.primary, '14'),
                      }}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        if (!isLiteUnlocked) {
                          setShowSoundPicker(false);
                          scheduleModalSwap(modalSwapTimerRef, () =>
                            openProStore(
                              isZh
                                ? '白噪音双轨混音台与禅意预设属于雅致版 Lite / 全享 Pro 体验'
                                : isEs
                                ? 'Los preajustes duales requieren NoonFast Lite o Pro.'
                                : tx(language, "Dual-track mixer presets require NoonFast Lite or Pro."),
                              'lite'
                            )
                          );
                          return;
                        }
                        setBackgroundSound(preset.soundA);
                        setSecondarySound(preset.soundB);
                        setPrimaryVolume(preset.volA);
                        setSecondaryVolume(preset.volB);
                        void persistMixer({ soundA: preset.soundA, soundB: preset.soundB, volA: preset.volA, volB: preset.volB });
                        syncLiveAudioIfRunning(preset.soundA, preset.soundB, preset.volA, preset.volB);
                      }}
                    >
                      <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                        {presetTitle}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={{ fontSize: fs(12), fontWeight: '800', color: colors.text, marginBottom: vs(6) }}>
                {isHant ? `主音軌 · 音量 ${Math.round(primaryVolume * 100)}%` : isZh ? `主音轨 · 音量 ${Math.round(primaryVolume * 100)}%` : txf(language, "Track A · Vol {0}%", Math.round(primaryVolume * 100))}
              </Text>
              <View style={{ flexDirection: 'row', gap: rs(6), marginBottom: vs(8) }}>
                {VOLUME_STEPS.map((vol) => (
                  <TouchableOpacity
                    key={`va-${vol}`}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: primaryVolume === vol }}
                    accessibilityLabel={`${Math.round(vol * 100)}%`}
                    style={{
                      flex: 1,
                      paddingVertical: vs(5),
                      borderRadius: rs(8),
                      alignItems: 'center',
                      backgroundColor: primaryVolume === vol ? colors.primary : colors.backgroundSecondary,
                    }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setPrimaryVolume(vol);
                      void persistMixer({ volA: vol });
                      syncLiveAudioIfRunning(backgroundSound, secondarySound, vol, secondaryVolume);
                    }}
                  >
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: primaryVolume === vol ? '#FFF' : colors.textSecondary }}>
                      {Math.round(vol * 100)}%
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {(Object.keys(BACKGROUND_SOUNDS) as BackgroundSound[]).map((sound) => (
                <TouchableOpacity
                  key={`a-${sound}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: backgroundSound === sound }}
                  accessibilityLabel={getSoundLabel(sound)}
                  style={[
                    styles.soundOption,
                    { backgroundColor: colors.backgroundSecondary, padding: rs(11), marginBottom: vs(5) },
                    backgroundSound === sound && { backgroundColor: safeHexAlpha(colors.primary, '20') },
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setBackgroundSound(sound);
                    void persistMixer({ soundA: sound });
                    syncLiveAudioIfRunning(sound, secondarySound, primaryVolume, secondaryVolume);
                  }}
                >
                  <Text style={[styles.soundOptionText, { color: colors.text, fontSize: fs(14) }]}>
                    {getSoundLabel(sound)}
                  </Text>
                  {backgroundSound === sound && (
                    <Text style={[styles.soundOptionCheck, { color: colors.primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}

              <Text style={{ fontSize: fs(12), fontWeight: '800', color: colors.text, marginTop: vs(10), marginBottom: vs(6) }}>
                {isHant
                  ? `疊加副音軌 · 音量 ${Math.round(secondaryVolume * 100)}%`
                  : isZh
                  ? `叠加副音轨 · 音量 ${Math.round(secondaryVolume * 100)}%`
                  : txf(language, "Layer B · Vol {0}%", Math.round(secondaryVolume * 100))}
                {!isLiteUnlocked ? ' (Lite 🔒)' : ''}
              </Text>
              <View style={{ flexDirection: 'row', gap: rs(6), marginBottom: vs(8) }}>
                {VOLUME_STEPS.map((vol) => (
                  <TouchableOpacity
                    key={`vb-${vol}`}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isLiteUnlocked && secondaryVolume === vol }}
                    accessibilityLabel={`${Math.round(vol * 100)}%`}
                    style={{
                      flex: 1,
                      paddingVertical: vs(5),
                      borderRadius: rs(8),
                      alignItems: 'center',
                      backgroundColor: secondaryVolume === vol ? colors.primary : colors.backgroundSecondary,
                    }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      if (!isLiteUnlocked) {
                        setShowSoundPicker(false);
                        scheduleModalSwap(modalSwapTimerRef, () =>
                          openProStore(
                            isZh
                              ? '白噪音双轨叠加与独立音量调节属于雅致版 Lite / 全享 Pro'
                              : tx(language, "Dual-track ambient sound mixer requires NoonFast Lite or Pro."),
                            'lite'
                          )
                        );
                        return;
                      }
                      setSecondaryVolume(vol);
                      void persistMixer({ volB: vol });
                      syncLiveAudioIfRunning(backgroundSound, secondarySound, primaryVolume, vol);
                    }}
                  >
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: secondaryVolume === vol ? '#FFF' : colors.textSecondary }}>
                      {Math.round(vol * 100)}%
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {(Object.keys(BACKGROUND_SOUNDS) as BackgroundSound[]).map((sound) => (
                <TouchableOpacity
                  key={`b-${sound}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isLiteUnlocked && secondarySound === sound }}
                  accessibilityLabel={getSoundLabel(sound)}
                  style={[
                    styles.soundOption,
                    { backgroundColor: colors.backgroundSecondary, padding: rs(11), marginBottom: vs(5) },
                    isLiteUnlocked && secondarySound === sound && { backgroundColor: safeHexAlpha(colors.primary, '20') },
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    if (!isLiteUnlocked && sound !== 'none') {
                      setShowSoundPicker(false);
                      scheduleModalSwap(modalSwapTimerRef, () =>
                        openProStore(
                          isZh
                            ? '白噪音双轨混音台（如雨声 + 虫鸣）属于雅致版 Lite / 全享 Pro'
                            : isEs
                            ? 'La segunda pista ambiental requiere NoonFast Lite o Pro.'
                            : tx(language, "Dual-track ambient sound mixer requires NoonFast Lite or Pro."),
                          'lite'
                        )
                      );
                      return;
                    }
                    setSecondarySound(sound);
                    void persistMixer({ soundB: sound });
                    syncLiveAudioIfRunning(backgroundSound, sound, primaryVolume, secondaryVolume);
                  }}
                >
                  <Text style={[styles.soundOptionText, { color: colors.text, fontSize: fs(14) }]}>
                    {getSoundLabel(sound)}
                  </Text>
                  {isLiteUnlocked && secondarySound === sound && (
                    <Text style={[styles.soundOptionCheck, { color: colors.primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '完成混音' : isEs ? 'Listo' : tx(language, "Done")}
              style={[styles.modalCloseButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowSoundPicker(false);
              }}
            >
              <Text style={[styles.modalCloseButtonText, { color: '#FFFFFF' }]}>
                {isZh ? '完成混音' : isEs ? 'Listo' : tx(language, "Done")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      )}

      {/* 分享弹窗 */}
      {showShareModal && (
        <MeditationShareCard
          practiceRecords={practiceRecords}
          totalMinutes={stats.totalMeditationMinutes || 0}
          todayMinutes={todayMeditationMinutes}
          sessionCount={stats.meditationSessionCount || 0}
          longestSession={stats.longestMeditationSession || 0}
          language={language}
          colors={colors}
          selectedStampId={settings.selectedStampId}
          initialPosterStyle={
            settings.posterStyle || (isDarkMode ? 'midnight_ink' : 'xuan_paper')
          }
          practitionerBadge={practitionerBadge}
          onClose={stableModalHandlers.closeShareModal}
        />
      )}

      <VitalityTransmutationModal
        visible={showVitalityModal}
        onClose={stableModalHandlers.closeVitalityModal}
        initialStep={vitalityModalInitialStep}
        completedDurationSec={vitalityCompletedSec}
        onOpenStillMind={stableModalHandlers.openStillMindFromVitality}
        onStartMeditation={stableModalHandlers.startMeditationFromVitality}
        onStartEarOrgan={stableModalHandlers.startEarOrganFromVitality}
      />

      <StillMind7DayModal
        visible={showStillMindModal}
        onClose={stableModalHandlers.closeStillMindModal}
      />

      <MeditationConfigSheets
        activeSheet={activeConfigSheet}
        onClose={stableModalHandlers.closeConfigSheet}
        colors={colors}
        isDarkMode={isDarkMode}
        language={language}
        availableIntlTrackIds={isZh ? undefined : intlMeditationTrackIds}
        activeMode={activeMode}
        onSelectMode={stableModalHandlers.selectMode}
        scriptureId={scriptureId}
        onSelectScripture={stableModalHandlers.selectScripture}
        scriptureVolume={scriptureVolume}
        onCycleScriptureVolume={stableModalHandlers.cycleScriptureVolume}
        isPreviewingScripture={isPreviewingScripture}
        onTogglePreviewScripture={stableModalHandlers.togglePreviewScripture}
        mokugyoTempo={mokugyoTempo}
        onSelectMokugyoTempo={stableModalHandlers.selectMokugyoTempo}
        scriptureRate={scriptureRate}
        onSelectScriptureRate={stableModalHandlers.selectScriptureRate}
        sleepTimerMode={sleepTimerState.mode}
        sleepTimerRemainingMs={activeConfigSheet !== null ? sleepTimerState.remainingMs : null}
        onSelectSleepTimer={stableModalHandlers.selectSleepTimer}
        scriptureDownloadPct={scriptureDownloadPct}
        onOpenReader={stableModalHandlers.openReaderFromConfig}
        backgroundSound={backgroundSound}
        onSelectBackgroundSound={stableModalHandlers.selectBackgroundSound}
        voiceGuideEnabled={voiceGuideEnabled}
        onToggleVoiceGuide={stableModalHandlers.toggleVoiceGuide}
        voiceDialect={voiceDialect}
        onSelectVoiceDialect={stableModalHandlers.selectVoiceDialect}
        hapticBreathEnabled={hapticBreathEnabled}
        onToggleHapticBreath={stableModalHandlers.toggleHapticBreath}
        onSavePreset={stableModalHandlers.savePreset}
      />

      <ScriptureReaderModal
        visible={showReaderModal}
        trackId={readerTrackId}
        onClose={stableModalHandlers.closeReaderModal}
        onSelectTrack={stableModalHandlers.selectReaderTrack}
        liveProgressRatio={
          showReaderModal && liveScriptureProgress?.trackId === readerTrackId
            ? (liveScriptureProgress.positionRatio ?? null)
            : null
        }
        isPlayingThisTrack={
          showReaderModal &&
          Boolean(
            (isTimerRunning || isPreviewingScripture) &&
              (activeMixTrackId ?? scriptureId) === readerTrackId
          )
        }
        onSeekParagraphRatio={stableModalHandlers.seekReaderRatio}
        onOpenVerseSeal={stableModalHandlers.openVerseSealFromReader}
        onOpenAudioGuide={stableModalHandlers.openAudioGuideFromReader}
        colors={colors}
        language={language}
      />

      <ScriptureStatsModal
        visible={showScriptureStatsModal}
        onClose={stableModalHandlers.closeScriptureStatsModal}
        statsMap={scriptureListeningStats}
        colors={colors}
        language={language}
        onSelectScripture={stableModalHandlers.selectScriptureFromStats}
        onStartLiturgy={stableModalHandlers.startLiturgyFromStats}
        onOpenVerseSeal={stableModalHandlers.openVerseSealFromStats}
      />

      <ScriptureVerseSealModal
        visible={showVerseSealModal}
        trackId={verseSealTrackId}
        completedCount={
          verseSealTrackId && Object.prototype.hasOwnProperty.call(scriptureListeningStats, verseSealTrackId)
            ? (scriptureListeningStats[verseSealTrackId]?.completedCount ?? 1)
            : 1
        }
        onClose={stableModalHandlers.closeVerseSealModal}
        colors={colors}
        language={language}
      />

      <BreathworkNapModal
        visible={showBreathworkModal}
        initialTab={breathworkInitialTab}
        initialProtocolId={breathworkInitialProtocol}
        onClose={stableModalHandlers.closeBreathworkModal}
        onCompleteSession={stableModalHandlers.completeBreathworkSession}
        colors={colors}
        language={language}
      />

      <AudioGuideLibraryModal
        visible={showAudioGuidesModal}
        initialCategory={audioGuideInitialCategory}
        initialTrackId={audioGuideInitialTrackId}
        onClose={stableModalHandlers.closeAudioGuidesModal}
        onOpenOriginalScripture={stableModalHandlers.openOriginalScriptureFromGuides}
        colors={colors}
        language={language}
      />
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingTop: vs(60),
    paddingBottom: vs(40),
  },
  header: {
    marginBottom: vs(16),
  },
  title: {
    fontSize: fs(28),
    fontWeight: 'bold',
    marginBottom: vs(16),
  },
  statsCard: {
    borderRadius: rs(16),
    padding: rs(20),
    alignItems: 'center',
  },
  statsValue: {
    fontSize: fs(36),
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  statsLabel: {
    fontSize: fs(14),
    marginTop: vs(4),
  },
  section: {
    paddingTop: vs(12),
  },
  sectionTitle: {
    fontSize: fs(18),
    fontWeight: '600',
    marginBottom: vs(12),
  },
  soundSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
    borderRadius: rs(12),
    padding: rs(16),
    marginBottom: vs(16),
  },
  soundSelectorLabel: {
    fontSize: fs(14),
  },
  soundSelectorValue: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  soundSelectorText: {
    fontSize: fs(16),
    marginRight: rs(8),
  },
  soundSelectorArrow: {
    fontSize: fs(20),
    fontWeight: '300',
  },
  durationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(12),
    marginBottom: vs(20),
  },
  durationCard: {
    width: (rs(320) - rs(48)) / 3,
    height: rs(50),
    borderRadius: rs(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationContent: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  durationValue: {
    fontSize: fs(18),
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  durationLabel: {
    fontSize: fs(14),
    marginLeft: rs(2),
  },
  timerDisplay: {
    borderRadius: rs(16),
    padding: rs(30),
    alignItems: 'center',
  },
  timerValue: {
    fontSize: fs(48),
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  timerLabel: {
    fontSize: fs(14),
    marginTop: vs(8),
    marginBottom: vs(20),
  },
  stopButton: {
    paddingHorizontal: rs(40),
    paddingVertical: vs(12),
    borderRadius: rs(12),
  },
  stopButtonText: {
    color: '#fff',
    fontSize: fs(16),
    fontWeight: '600',
  },
  startButton: {
    paddingVertical: vs(16),
    borderRadius: rs(16),
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: fs(18),
    fontWeight: '600',
  },
  shareButton: {
    marginTop: vs(12),
    paddingVertical: vs(15),
    borderRadius: rs(16),
    alignItems: 'center',
  },
  shareButtonText: {
    color: '#fff',
    fontSize: fs(16.5),
    fontWeight: '700',
  },
  attributionText: {
    fontSize: fs(11),
    textAlign: 'center',
    marginTop: vs(8),
  },
  // Social styles
  socialSection: {},
  socialToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: rs(12),
    padding: rs(14),
  },
  socialToggleText: {
    fontSize: fs(15),
    fontWeight: '600',
  },
  socialToggleArrow: {
    fontSize: fs(12),
  },
  socialContent: {
    marginTop: vs(8),
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(20),
  },
  modalContent: {
    borderRadius: rs(20),
    padding: rs(24),
    width: '100%',
    maxWidth: rs(320),
  },
  modalTitle: {
    fontSize: fs(18),
    fontWeight: 'bold',
    marginBottom: vs(16),
    textAlign: 'center',
  },
  soundOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: rs(16),
    borderRadius: rs(12),
    marginBottom: vs(8),
  },
  soundOptionText: {
    fontSize: fs(16),
  },
  soundOptionCheck: {
    fontSize: fs(20),
    fontWeight: 'bold',
  },
  modalCloseButton: {
    paddingVertical: vs(14),
    borderRadius: rs(12),
    alignItems: 'center',
    marginTop: vs(8),
  },
  modalCloseButtonText: {
    fontSize: fs(16),
    fontWeight: '600',
  },
});
