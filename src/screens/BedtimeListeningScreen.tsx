import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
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
} from '../data/classics950Catalog';
import { getBundledClassicAsset } from '../data/bundledClassicsRequires';
import {
  downloadSingleClassic,
  getClassicsSyncSummary,
  getCloudClassicLocalUri,
  isCloudClassicDownloaded,
  startBackgroundClassicsSync,
  type ClassicsSyncSnapshot,
} from '../services/classicsSyncManager';
import { shareOfflineClassicAudio } from '../services/audioAssetCache';
import { clearNowPlayingInfo, updateNowPlayingInfo } from '../services/nowPlaying';
import {
  getActiveTimedLineIndex,
  splitClassicIntoTimedLines,
  type TimedClassicLine,
} from '../utils/syncedClassicReader';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { ZenIcon } from '../components/ZenIcon';

// Static JSON with complete cleaned full texts for all 1,200 classics (100% offline in binary)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const CLASSICS_1200_TEXTS = require('../data/classics1200Texts.json') as Record<string, string>;

const ALLOW_CELLULAR_KEY = 'guowu_classics_sync_allow_cellular_v1';

type FilterTab =
  | 'all'
  | 'offline_ready'
  | 'bedtime'
  | 'buddhist'
  | 'daoist'
  | 'yijing'
  | 'confucian'
  | 'medical'
  | 'shijing_weijin'
  | 'tang_poetry'
  | 'song_guwen'
  | 'guides';

const RATES = [0.8, 1.0, 1.25] as const;
const SLEEP_MINUTES = [0, 15, 30, 60] as const;

export const BedtimeListeningScreen: React.FC = () => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const { colors, language } = useApp();
  const isZh = language === 'zh' || language === 'zh-Hant';

  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<ClassicCatalogEntry>(
    () =>
      CLASSICS_950_CATALOG.find((c) => c.id === 'guide_bedtime_release_day') ||
      CLASSICS_950_CATALOG[0]
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingPct, setLoadingPct] = useState<number | null>(null);
  const [rate, setRate] = useState<0.8 | 1.0 | 1.25>(0.8);
  const [sleepMin, setSleepMin] = useState<number>(30);
  const [sleepRemSec, setSleepRemSec] = useState<number | null>(null);
  const [ambientRainOn, setAmbientRainOn] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [showSyncedReader, setShowSyncedReader] = useState(true);
  const [readerExpanded, setReaderExpanded] = useState(false);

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
  const sleepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const syncAbortRef = useRef(false);
  const readerScrollRef = useRef<ScrollView | null>(null);
  const lineYMapRef = useRef<Record<number, number>>({});
  const lastScrolledLineRef = useRef<number>(-1);
  const filteredItemsRef = useRef<ClassicCatalogEntry[]>([]);

  const timedLines = useMemo<TimedClassicLine[]>(() => {
    const raw = CLASSICS_1200_TEXTS[selectedItem.id] || selectedItem.subtitleZh || '';
    return splitClassicIntoTimedLines(raw);
  }, [selectedItem.id, selectedItem.subtitleZh]);

  const activeLineIndex = useMemo(
    () => getActiveTimedLineIndex(timedLines, positionMs, durationMs),
    [timedLines, positionMs, durationMs]
  );

  // Smooth auto-scroll synced reader to keep spoken sentence centered
  useEffect(() => {
    if (!showSyncedReader || !isPlaying) return;
    if (activeLineIndex === lastScrolledLineRef.current) return;
    lastScrolledLineRef.current = activeLineIndex;
    const y = lineYMapRef.current[activeLineIndex];
    if (typeof y === 'number' && readerScrollRef.current) {
      readerScrollRef.current.scrollTo({
        y: Math.max(0, y - (readerExpanded ? 110 : 64)),
        animated: true,
      });
    }
  }, [activeLineIndex, isPlaying, showSyncedReader, readerExpanded]);

  const refreshSyncedFlags = useCallback(async () => {
    const next = new Set<string>();
    const cloudItems = CLASSICS_950_CATALOG.filter((c) => !c.bundled);
    await Promise.all(
      cloudItems.map(async (c) => {
        if (await isCloudClassicDownloaded(c.filename)) {
          next.add(c.filename);
        }
      })
    );
    setSyncedFilenames(next);
    const summary = await getClassicsSyncSummary();
    setSyncSnap((prev) => ({ ...prev, ...summary }));
  }, []);

  const triggerSyncCycle = useCallback(
    async (cellularAllowed: boolean) => {
      if (!isZh) return;
      syncAbortRef.current = false;
      setSyncPaused(false);
      await startBackgroundClassicsSync({
        allowCellular: cellularAllowed,
        shouldAbort: () => syncAbortRef.current,
        onUpdate: (snap) => {
          setSyncSnap(snap);
          if (snap.cloudDownloaded % 5 === 0 || snap.phase === 'completed') {
            void refreshSyncedFlags();
          }
        },
      });
      await refreshSyncedFlags();
    },
    [isZh, refreshSyncedFlags]
  );

  useEffect(() => {
    void refreshSyncedFlags();
    let mounted = true;
    AsyncStorage.getItem(ALLOW_CELLULAR_KEY)
      .then((val) => {
        if (!mounted) return;
        const allowed = val === '1';
        setAllowCellular(allowed);
        if (isZh) {
          void triggerSyncCycle(allowed);
        }
      })
      .catch(() => {
        if (mounted && isZh) {
          void triggerSyncCycle(false);
        }
      });

    return () => {
      mounted = false;
      syncAbortRef.current = true;
      void stopAll();
    };
  }, [isZh]);

  const stopAmbient = async () => {
    const amb = ambientSoundRef.current;
    ambientSoundRef.current = null;
    if (!amb) return;
    try {
      await amb.stopAsync();
      await amb.unloadAsync();
    } catch {
      // Ignore cleanup errors
    }
  };

  const stopMain = async () => {
    if (sleepIntervalRef.current) {
      clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }
    setSleepRemSec(null);
    const s = mainSoundRef.current;
    mainSoundRef.current = null;
    setIsPlaying(false);
    setPositionMs(0);
    setDurationMs(0);
    lastScrolledLineRef.current = -1;
    void clearNowPlayingInfo();
    if (!s) return;
    try {
      s.setOnPlaybackStatusUpdate(null);
      await s.stopAsync();
      await s.unloadAsync();
    } catch {
      // Ignore cleanup errors
    }
  };

  const stopAll = async () => {
    await Promise.all([stopMain(), stopAmbient()]);
  };

  const toggleRainBackdrop = async () => {
    Haptics.selectionAsync();
    if (ambientRainOn) {
      setAmbientRainOn(false);
      await stopAmbient();
      return;
    }
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/rain.mp3'),
        { isLooping: true, volume: 0.25, shouldPlay: true }
      );
      ambientSoundRef.current = sound;
      setAmbientRainOn(true);
    } catch {
      setAmbientRainOn(false);
    }
  };

  const startSleepTimer = (minutes: number) => {
    if (sleepIntervalRef.current) {
      clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }
    setSleepMin(minutes);
    if (minutes <= 0) {
      setSleepRemSec(null);
      return;
    }
    let rem = minutes * 60;
    setSleepRemSec(rem);
    sleepIntervalRef.current = setInterval(() => {
      rem -= 1;
      setSleepRemSec(Math.max(0, rem));
      if (rem > 0 && rem <= 10) {
        const ratio = Math.max(0.04, rem / 10);
        if (mainSoundRef.current) {
          void mainSoundRef.current.setVolumeAsync(ratio).catch(() => {});
        }
        if (ambientSoundRef.current) {
          void ambientSoundRef.current.setVolumeAsync(0.25 * ratio).catch(() => {});
        }
      }
      if (rem <= 0) {
        void stopAll();
      }
    }, 1000);
  };

  const countsByFilter = useMemo(() => {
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

    for (const item of CLASSICS_950_CATALOG) {
      if (item.bundled || syncedFilenames.has(item.filename)) offlineReady += 1;
      if (item.subType === 'bedtime') bedtime += 1;
      if (item.subType === 'guide') guides += 1;
      if (item.pillar === 'buddhist') buddhist += 1;
      else if (item.pillar === 'daoist') daoist += 1;
      else if (item.pillar === 'yijing') yijing += 1;
      else if (item.pillar === 'confucian') confucian += 1;
      else if (item.pillar === 'medical') medical += 1;
      else if (item.pillar === 'shijing_weijin') shijing_weijin += 1;
      else if (item.pillar === 'tang_poetry') tang_poetry += 1;
      else if (item.pillar === 'song_guwen') song_guwen += 1;
    }
    return {
      all: CLASSICS_950_CATALOG.length,
      offline_ready: offlineReady,
      bedtime,
      buddhist,
      daoist,
      yijing,
      confucian,
      medical,
      shijing_weijin,
      tang_poetry,
      song_guwen,
      guides,
    };
  }, [syncedFilenames]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = CLASSICS_950_CATALOG.filter((item) => {
      if (filter === 'offline_ready') {
        if (!item.bundled && !syncedFilenames.has(item.filename)) return false;
      } else if (filter === 'bedtime') {
        if (item.subType !== 'bedtime') return false;
      } else if (filter === 'guides') {
        if (item.subType !== 'guide') return false;
      } else if (filter !== 'all') {
        if (item.pillar !== filter) return false;
      }
      if (!q) return true;
      return (
        item.titleZh.toLowerCase().includes(q) ||
        item.authorZh.toLowerCase().includes(q) ||
        item.subtitleZh.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q)
      );
    });
    filteredItemsRef.current = list;
    return list;
  }, [filter, searchQuery, syncedFilenames]);

  const playItem = async (item: ClassicCatalogEntry, seekRatio?: number) => {
    setSelectedItem(item);
    lineYMapRef.current = {};
    lastScrolledLineRef.current = -1;
    await stopMain();
    setLoadingPct(5);
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });

      let source: any = null;
      const bundled = getBundledClassicAsset(item.filename);
      if (bundled !== null) {
        source = bundled;
      } else {
        const syncedUri = await getCloudClassicLocalUri(item.filename);
        if (syncedUri) {
          source = { uri: syncedUri };
        } else {
          const downloadedUri = await downloadSingleClassic(item, setLoadingPct);
          if (downloadedUri) {
            source = { uri: downloadedUri };
            setSyncedFilenames((prev) => {
              const next = new Set(prev);
              next.add(item.filename);
              return next;
            });
          }
        }
      }

      if (!source) {
        setLoadingPct(null);
        Alert.alert(
          isZh ? '云端拉取失败' : 'Stream Unavailable',
          isZh
            ? '当前离线且此卷尚未同步到手机，请连接 Wi-Fi 或先聆听 426 首已内置离线经典。'
            : 'Offline and this track is not cached yet.'
        );
        return;
      }

      const initialPosMs =
        typeof seekRatio === 'number' && seekRatio > 0 && item.durationSec > 0
          ? Math.floor(seekRatio * item.durationSec * 1000)
          : 0;

      const { sound } = await Audio.Sound.createAsync(source, {
        shouldPlay: true,
        positionMillis: initialPosMs,
        rate,
        shouldCorrectPitch: true,
        volume: 1.0,
        isLooping: item.subType === 'scripture',
      });
      mainSoundRef.current = sound;
      setLoadingPct(null);
      setIsPlaying(true);

      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded) return;
        const pos = status.positionMillis || 0;
        const dur = status.durationMillis || item.durationSec * 1000;
        setPositionMs(pos);
        setDurationMs(dur);
        setIsPlaying(status.isPlaying);
        void updateNowPlayingInfo({
          title: isZh ? item.titleZh : item.titleEn,
          artist: isZh ? '过午不食 · 1200集立体声藏经阁' : 'NoonFast Classics',
          durationSec: dur / 1000,
          elapsedSec: pos / 1000,
          isPlaying: status.isPlaying,
        });
        if (status.didJustFinish && item.subType !== 'scripture') {
          const curList = filteredItemsRef.current;
          const curIdx = curList.findIndex((i) => i.id === item.id);
          const next = curList[(curIdx + 1) % curList.length];
          if (next && next.id !== item.id) {
            void playItem(next);
          } else {
            setIsPlaying(false);
          }
        }
      });

      if (sleepMin > 0) {
        startSleepTimer(sleepMin);
      }
    } catch {
      setLoadingPct(null);
      setIsPlaying(false);
    }
  };

  const handleTapSentenceLine = async (line: TimedClassicLine) => {
    Haptics.selectionAsync();
    if (!mainSoundRef.current) {
      await playItem(selectedItem, line.startRatio);
      return;
    }
    try {
      const status = await mainSoundRef.current.getStatusAsync();
      if (!status.isLoaded) {
        await playItem(selectedItem, line.startRatio);
        return;
      }
      const totalMs = status.durationMillis || durationMs || selectedItem.durationSec * 1000;
      const targetMs = Math.max(0, Math.floor(line.startRatio * totalMs));
      await mainSoundRef.current.setPositionAsync(targetMs);
      setPositionMs(targetMs);
      if (!status.isPlaying) {
        await mainSoundRef.current.playAsync();
      }
    } catch {
      await playItem(selectedItem, line.startRatio);
    }
  };

  const stepTrack = (dir: 1 | -1) => {
    const list = filteredItems.length > 0 ? filteredItems : CLASSICS_950_CATALOG;
    const idx = list.findIndex((i) => i.id === selectedItem.id);
    const nextIdx = idx < 0 ? 0 : (idx + dir + list.length) % list.length;
    const next = list[nextIdx];
    if (next) void playItem(next);
  };

  const togglePlayPause = async () => {
    if (!mainSoundRef.current) {
      await playItem(selectedItem);
      return;
    }
    try {
      const status = await mainSoundRef.current.getStatusAsync();
      if (!status.isLoaded) {
        await playItem(selectedItem);
        return;
      }
      if (status.isPlaying) {
        await mainSoundRef.current.pauseAsync();
      } else {
        await mainSoundRef.current.playAsync();
      }
    } catch {
      await playItem(selectedItem);
    }
  };

  const formatMmSs = (ms: number) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const syncProgressPct =
    syncSnap.cloudTotal > 0
      ? Math.min(100, Math.round((syncSnap.cloudDownloaded / syncSnap.cloudTotal) * 100))
      : 100;

  const syncPhaseLabel = (() => {
    switch (syncSnap.phase) {
      case 'syncing':
        return isZh
          ? `Wi-Fi 后台自动同步中 (${syncSnap.cloudDownloaded}/${syncSnap.cloudTotal})…`
          : `Syncing (${syncSnap.cloudDownloaded}/${syncSnap.cloudTotal})…`;
      case 'waiting_wifi':
        return isZh
          ? `当前为移动网络，已保护流量暂停后台同步 (${syncSnap.cloudDownloaded}/${syncSnap.cloudTotal})`
          : 'Waiting for Wi-Fi';
      case 'offline':
        return isZh ? '当前离线：426 首内置经典仍可零网畅听' : 'Offline';
      case 'completed':
        return isZh
          ? `🎉 全集 ${TOTAL_CLASSICS_COUNT} 部已 100% 离线落盘！`
          : `All ${TOTAL_CLASSICS_COUNT} synced!`;
      case 'paused':
        return isZh
          ? `同步已暂停 (${syncSnap.cloudDownloaded}/${syncSnap.cloudTotal})`
          : 'Sync paused';
      default:
        return isZh
          ? `准备自动同步剩余 ${CLOUD_CLASSICS_COUNT} 首云端经典`
          : 'Ready to sync cloud vault';
    }
  })();

  const FILTER_PILLS: Array<{ id: FilterTab; label: string }> = [
    { id: 'all', label: `全部 (${countsByFilter.all})` },
    { id: 'offline_ready', label: `📦 已离线 (${countsByFilter.offline_ready})` },
    { id: 'buddhist', label: `🪷 佛门大藏 (${countsByFilter.buddhist})` },
    { id: 'daoist', label: `☯️ 道藏丹经 (${countsByFilter.daoist})` },
    { id: 'yijing', label: `☰ 周易64卦 (${countsByFilter.yijing})` },
    { id: 'confucian', label: `📜 儒门心学 (${countsByFilter.confucian})` },
    { id: 'medical', label: `🌿 医道养生 (${countsByFilter.medical})` },
    { id: 'shijing_weijin', label: `🎋 诗经魏晋 (${countsByFilter.shijing_weijin})` },
    { id: 'tang_poetry', label: `🏮 盛唐清诗 (${countsByFilter.tang_poetry})` },
    { id: 'song_guwen', label: `✒️ 宋词古文 (${countsByFilter.song_guwen})` },
    { id: 'bedtime', label: `🌌 枕边夜话 (${countsByFilter.bedtime})` },
    { id: 'guides', label: `📖 白话导读 (${countsByFilter.guides})` },
  ];

  const headerElement = (
    <View style={{ paddingTop: Math.max(insets.top + 8, vs(18)), gap: vs(10) }}>
      {/* Title Banner */}
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8) }}>
          <ZenIcon name="scroll" size={22} color={colors.primary} />
          <Text style={{ fontSize: fs(22), fontWeight: '800', color: colors.text }}>
            {'🎧 睡前听经 · 1200集藏经阁'}
          </Text>
        </View>
        <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.success || '#2E7D32', marginTop: 3 }}>
          {'🪷 佛道儒医诗词全套 1,200 集 100% 永久免费 · 立体声校音 · 全文高亮同步'}
        </Text>
      </View>

      {/* Stereo Player Card */}
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: rs(18),
          padding: rs(14),
          borderWidth: 1,
          borderColor: colors.primary + '44',
          gap: vs(8),
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(6) }}>
          <Text numberOfLines={1} style={{ fontSize: fs(15.5), fontWeight: '800', color: colors.text, flex: 1 }}>
            {selectedItem.titleZh}
          </Text>
          <View
            style={{
              paddingHorizontal: rs(7),
              paddingVertical: 2,
              borderRadius: rs(999),
              backgroundColor: colors.primary + '1A',
            }}
          >
            <Text style={{ fontSize: fs(10), fontWeight: '800', color: colors.primary }}>
              {'立体声·校音'}
            </Text>
          </View>
        </View>
        <Text numberOfLines={2} style={{ fontSize: fs(11.5), color: colors.textSecondary }}>
          {`${selectedItem.authorZh} · ${selectedItem.subtitleZh}`}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: vs(2) }}>
          <TouchableOpacity
            onPress={() => stepTrack(-1)}
            style={{ paddingHorizontal: rs(12), paddingVertical: vs(8), borderRadius: rs(10), backgroundColor: colors.backgroundSecondary }}
          >
            <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>⏮ 上一首</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void togglePlayPause()}
            style={{ paddingHorizontal: rs(22), paddingVertical: vs(10), borderRadius: rs(999), backgroundColor: colors.primary }}
          >
            {loadingPct !== null ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={{ fontSize: fs(14), fontWeight: '800', color: '#FFF' }}>
                {isPlaying ? '⏸ 暂停' : '▶ 开始聆听'}
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => stepTrack(1)}
            style={{ paddingHorizontal: rs(12), paddingVertical: vs(8), borderRadius: rs(10), backgroundColor: colors.backgroundSecondary }}
          >
            <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>下一首 ⏭</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: rs(6) }}>
          <Text style={{ fontSize: fs(11), color: colors.textSecondary, fontWeight: '700' }}>
            {`${formatMmSs(positionMs)} / ${
              durationMs > 0 ? formatMmSs(durationMs) : formatMmSs(selectedItem.durationSec * 1000)
            }${loadingPct !== null ? ` · 下载 ${loadingPct}%` : ''}`}
          </Text>
          <View style={{ flexDirection: 'row', gap: rs(4) }}>
            {RATES.map((r) => (
              <TouchableOpacity
                key={r}
                onPress={async () => {
                  setRate(r);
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
                <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: rate === r ? '#FFF' : colors.textSecondary }}>
                  {r}x
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              onPress={() => void toggleRainBackdrop()}
              style={{
                paddingHorizontal: rs(8),
                paddingVertical: vs(3),
                borderRadius: rs(8),
                backgroundColor: ambientRainOn ? colors.primary + '24' : colors.backgroundSecondary,
              }}
            >
              <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: ambientRainOn ? colors.primary : colors.textSecondary }}>
                {ambientRainOn ? '🌧️ 微雨开' : '🌧️ 微雨'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flexWrap: 'wrap' }}>
          <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
            {'🌙 睡前渐弱停音：'}
          </Text>
          {SLEEP_MINUTES.map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => startSleepTimer(m)}
              style={{
                paddingHorizontal: rs(8),
                paddingVertical: vs(3),
                borderRadius: rs(8),
                backgroundColor: sleepMin === m ? colors.primary + '24' : colors.backgroundSecondary,
              }}
            >
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: sleepMin === m ? colors.primary : colors.textSecondary }}>
                {m === 0 ? '不定时' : `${m}m`}
              </Text>
            </TouchableOpacity>
          ))}
          {sleepRemSec !== null && (
            <Text style={{ fontSize: fs(11), color: colors.primary, fontWeight: '700' }}>
              {`(${Math.ceil(sleepRemSec / 60)}m)`}
            </Text>
          )}
        </View>
      </View>

      {/* Live Highlighted Synced Full-Text Reader */}
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: rs(16),
          padding: rs(12),
          borderWidth: 1,
          borderColor: colors.primary + '36',
          gap: vs(6),
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.primary }}>
            {'📖 同步文稿 · 高亮随音跳动（轻点任一句跳听）'}
          </Text>
          <View style={{ flexDirection: 'row', gap: rs(6) }}>
            {showSyncedReader && (
              <TouchableOpacity
                onPress={() => setReaderExpanded((v) => !v)}
                style={{ paddingHorizontal: rs(8), paddingVertical: 3, borderRadius: rs(8), backgroundColor: colors.backgroundSecondary }}
              >
                <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary }}>
                  {readerExpanded ? '收小' : '展开'}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setShowSyncedReader((v) => !v)}
              style={{ paddingHorizontal: rs(8), paddingVertical: 3, borderRadius: rs(8), backgroundColor: colors.backgroundSecondary }}
            >
              <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary }}>
                {showSyncedReader ? '隐藏' : '显示'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {showSyncedReader && (
          <ScrollView
            ref={readerScrollRef}
            nestedScrollEnabled
            style={{ maxHeight: readerExpanded ? vs(340) : vs(190) }}
            contentContainerStyle={{ gap: vs(4), paddingRight: rs(4) }}
          >
            {timedLines.map((line) => {
              const isActive = line.index === activeLineIndex;
              return (
                <TouchableOpacity
                  key={`${selectedItem.id}_l_${line.index}`}
                  onLayout={(ev) => {
                    lineYMapRef.current[line.index] = ev.nativeEvent.layout.y;
                  }}
                  onPress={() => void handleTapSentenceLine(line)}
                  activeOpacity={0.78}
                  style={{
                    paddingVertical: vs(6),
                    paddingHorizontal: rs(9),
                    borderRadius: rs(9),
                    borderLeftWidth: isActive ? 3 : 2,
                    borderLeftColor: isActive ? colors.primary : 'transparent',
                    backgroundColor: isActive ? colors.primary + '22' : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: isActive ? fs(14) : fs(12.5),
                      lineHeight: isActive ? fs(21) : fs(19),
                      fontWeight: isActive ? '800' : '500',
                      color: isActive ? colors.text : colors.textSecondary,
                    }}
                  >
                    {isActive ? `♪ ${line.text}` : line.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Wi-Fi Background Auto-Sync & 132MB Offline Bundle Dashboard */}
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: rs(16),
          padding: rs(12),
          borderWidth: 1,
          borderColor: colors.border,
          gap: vs(6),
        }}
      >
        <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.primary }}>
          {`🏛️ 离线内置 ${BUNDLED_CLASSICS_COUNT} 集 (${BUNDLED_CLASSICS_MB.toFixed(1)} MB) · 人肉 P2P 永生传经`}
        </Text>
        <Text style={{ fontSize: fs(11), color: colors.textSecondary, lineHeight: 16 }}>
          {`${syncPhaseLabel} · 云端源 GitHub 开源归档 (${CLOUD_RELEASE_BASE.includes('github.com') ? '双卷直连' : '镜像'}) · 已占缓存 ${(syncSnap.cloudBytes / 1048576).toFixed(1)} MB`}
        </Text>

        {/* Progress Bar */}
        <View style={{ height: 6, borderRadius: 999, backgroundColor: colors.backgroundSecondary, overflow: 'hidden' }}>
          <View
            style={{
              width: `${syncProgressPct}%`,
              height: '100%',
              backgroundColor: colors.primary,
            }}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: rs(8), flexWrap: 'wrap', marginTop: 2 }}>
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              if (syncSnap.phase === 'syncing' && !syncPaused) {
                syncAbortRef.current = true;
                setSyncPaused(true);
              } else {
                void triggerSyncCycle(allowCellular);
              }
            }}
            style={{
              paddingHorizontal: rs(11),
              paddingVertical: vs(6),
              borderRadius: rs(9),
              backgroundColor: colors.primary,
            }}
          >
            <Text style={{ fontSize: fs(11), fontWeight: '800', color: '#FFF' }}>
              {syncSnap.phase === 'syncing' && !syncPaused ? '⏸ 暂停后台同步' : '▶ Wi-Fi 自动补全'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              const next = !allowCellular;
              setAllowCellular(next);
              void AsyncStorage.setItem(ALLOW_CELLULAR_KEY, next ? '1' : '0');
              if (next) {
                void triggerSyncCycle(true);
              }
            }}
            style={{
              paddingHorizontal: rs(10),
              paddingVertical: vs(6),
              borderRadius: rs(9),
              borderWidth: 1,
              borderColor: allowCellular ? colors.primary : colors.border,
              backgroundColor: allowCellular ? colors.primary + '16' : colors.backgroundSecondary,
            }}
          >
            <Text style={{ fontSize: fs(11), fontWeight: '700', color: allowCellular ? colors.primary : colors.textSecondary }}>
              {allowCellular ? '📶 允许 4G/5G：开' : '📶 仅 Wi-Fi 同步'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Instant Search Box */}
      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="搜索 1,200 部经典篇名、作者或关键词（如：心经 / 道德经 / 六祖 / 庄子 / 太上）"
        placeholderTextColor={colors.textSecondary}
        style={{
          backgroundColor: colors.card,
          borderRadius: rs(12),
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: rs(12),
          paddingVertical: vs(9),
          fontSize: fs(12.5),
          color: colors.text,
        }}
      />

      {/* Horizontal Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rs(6), paddingBottom: vs(4) }}>
        {FILTER_PILLS.map((tab) => {
          const active = filter === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => {
                Haptics.selectionAsync();
                setFilter(tab.id);
              }}
              style={{
                paddingHorizontal: rs(11),
                paddingVertical: vs(6),
                borderRadius: rs(999),
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
                backgroundColor: active ? colors.primary : colors.card,
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={headerElement}
        initialNumToRender={16}
        maxToRenderPerBatch={20}
        windowSize={11}
        removeClippedSubviews
        contentContainerStyle={{
          paddingHorizontal: rl.horizontalPadding,
          paddingBottom: vs(44),
          maxWidth: rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
          gap: vs(7),
        }}
        renderItem={({ item }) => {
          const active = item.id === selectedItem.id;
          const isSynced = syncedFilenames.has(item.filename);
          const statusBadge = item.bundled
            ? '📦 离线内置'
            : isSynced
            ? '✅ 已同步'
            : '☁️ Wi-Fi同步中';
          const kbLabel =
            item.bytes >= 1048576
              ? `${(item.bytes / 1048576).toFixed(1)} MB`
              : `${Math.round(item.bytes / 1024)} KB`;

          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: rs(8),
                padding: rs(11),
                borderRadius: rs(13),
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
                backgroundColor: active ? colors.primary + '12' : colors.card,
              }}
            >
              <TouchableOpacity
                onPress={() => {
                  Haptics.selectionAsync();
                  void playItem(item);
                }}
                style={{ flex: 1 }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: fs(13.5),
                    fontWeight: '800',
                    color: active ? colors.primary : colors.text,
                  }}
                >
                  {active && isPlaying ? `♪ ${item.titleZh}` : item.titleZh}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: fs(11), color: colors.textSecondary, marginTop: 2 }}>
                  {`${statusBadge} · ${item.authorZh} · ${kbLabel}`}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  Haptics.selectionAsync();
                  const bundledAsset = getBundledClassicAsset(item.filename) ?? undefined;
                  void shareOfflineClassicAudio(
                    item.subType === 'scripture' ? 'scripture' : 'guide',
                    item.filename,
                    bundledAsset,
                    `${item.titleZh}.m4a`
                  );
                }}
                style={{
                  paddingHorizontal: rs(9),
                  paddingVertical: vs(6),
                  borderRadius: rs(9),
                  borderWidth: 1,
                  borderColor: colors.primary + '36',
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
                  {'📤 传经'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
};
