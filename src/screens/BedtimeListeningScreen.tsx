import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  getScriptureMeta,
  getScriptureShortLabel,
  type ScriptureTrackId,
} from '../utils/meditationScriptures';
import { getBundledScriptureAsset } from '../utils/meditationScriptureAssets';
import {
  SCRIPTURE_AUDIO_GUIDES,
  type ScriptureAudioGuide,
} from '../data/scriptureAudioGuides';
import {
  CLASSIC_AUDIO_MIRROR_MANIFEST,
  GITHUB_RELEASE_BASE,
  INTERNET_ARCHIVE_BASE,
} from '../data/audioMirrorManifest';
import {
  clearAudioCache,
  downloadAllGuidesForOffline,
  downloadAllScripturesForOffline,
  getAudioCacheStats,
  getCachedOrDownloadGuideUri,
  getCachedOrDownloadScriptureUri,
  shareOfflineClassicAudio,
} from '../services/audioAssetCache';
import { clearNowPlayingInfo, updateNowPlayingInfo } from '../services/nowPlaying';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { ZenIcon } from '../components/ZenIcon';

type FilterTab = 'all' | 'buddhist' | 'daoist' | 'guides' | 'bedtime';

interface UnifiedListeningItem {
  id: string;
  filterGroup: 'buddhist' | 'daoist' | 'guides' | 'bedtime';
  kind: 'scripture' | 'guide';
  trackId?: ScriptureTrackId;
  filename: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  guide?: ScriptureAudioGuide;
}

const RATES = [0.8, 1.0, 1.25] as const;
const SLEEP_MINUTES = [0, 15, 30, 60] as const;

export const BedtimeListeningScreen: React.FC = () => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const { colors, language } = useApp();
  const isZh = language === 'zh' || language === 'zh-Hant';

  const allItems = useMemo<UnifiedListeningItem[]>(() => {
    const scriptureItems: UnifiedListeningItem[] = ALL_SCRIPTURE_TRACK_IDS.map((tid) => {
      const meta = getScriptureMeta(tid);
      return {
        id: `s_${tid}`,
        filterGroup: meta.tradition === 'buddhist' ? 'buddhist' : 'daoist',
        kind: 'scripture',
        trackId: tid,
        filename: meta.assetFile || `${tid}.mp3`,
        titleZh: meta.titleZh,
        titleEn: getScriptureShortLabel(meta, language),
        subtitleZh:
          meta.tradition === 'buddhist' ? '佛法经典原声诵念' : '道家经典原声诵读',
        subtitleEn:
          meta.tradition === 'buddhist' ? 'Buddhist Classic Recitation' : 'Daoist Classic Recitation',
      };
    });

    const guideItems: UnifiedListeningItem[] = SCRIPTURE_AUDIO_GUIDES.map((g) => ({
      id: g.id,
      filterGroup: g.category === 'bedtime_zen' ? 'bedtime' : 'guides',
      kind: 'guide',
      trackId: g.trackId,
      filename: g.cdnFile,
      titleZh: g.titleZh,
      titleEn: g.titleEn,
      subtitleZh: g.subtitleZh,
      subtitleEn: g.subtitleEn,
      guide: g,
    }));

    return [...guideItems.filter((i) => i.filterGroup === 'bedtime'), ...scriptureItems, ...guideItems.filter((i) => i.filterGroup === 'guides')];
  }, [language]);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [selectedItem, setSelectedItem] = useState<UnifiedListeningItem>(allItems[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingPct, setLoadingPct] = useState<number | null>(null);
  const [rate, setRate] = useState<0.8 | 1.0 | 1.25>(0.8);
  const [sleepMin, setSleepMin] = useState<number>(30);
  const [sleepRemSec, setSleepRemSec] = useState<number | null>(null);
  const [ambientRainOn, setAmbientRainOn] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [cacheBytes, setCacheBytes] = useState(0);
  const [cachedScriptureCount, setCachedScriptureCount] = useState(0);
  const [bulkProgressText, setBulkProgressText] = useState<string | null>(null);

  const mainSoundRef = useRef<Audio.Sound | null>(null);
  const ambientSoundRef = useRef<Audio.Sound | null>(null);
  const sleepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshCacheStats = async () => {
    const stats = await getAudioCacheStats();
    setCacheBytes(stats.totalBytes);
    setCachedScriptureCount(stats.cachedScriptureIds.length);
  };

  useEffect(() => {
    void refreshCacheStats();
    return () => {
      void stopAll();
    };
  }, []);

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

  const filteredItems = useMemo(() => {
    if (filter === 'all') return allItems;
    return allItems.filter((item) => item.filterGroup === filter);
  }, [allItems, filter]);

  const playItem = async (item: UnifiedListeningItem) => {
    setSelectedItem(item);
    await stopMain();
    setLoadingPct(5);
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      let source: any = null;
      if (item.kind === 'scripture' && item.trackId) {
        const bundled = getBundledScriptureAsset(item.trackId);
        if (bundled !== null) {
          source = bundled;
        } else {
          const uri = await getCachedOrDownloadScriptureUri(item.trackId, setLoadingPct);
          if (uri) source = { uri };
        }
      } else {
        const uri = await getCachedOrDownloadGuideUri(item.filename, setLoadingPct);
        if (uri) source = { uri };
      }

      if (!source) {
        setLoadingPct(null);
        Alert.alert(
          isZh ? '加载失败' : 'Load Failed',
          isZh
            ? '主源、GitHub 永存镜像与 Internet Archive 均暂时不可达，请检查网络或使用已离线缓存的经典。'
            : 'Unable to reach public audio mirrors right now.'
        );
        return;
      }

      const { sound } = await Audio.Sound.createAsync(source, {
        shouldPlay: true,
        rate,
        shouldCorrectPitch: true,
        volume: 1.0,
        isLooping: item.kind === 'scripture',
      });
      mainSoundRef.current = sound;
      setLoadingPct(null);
      setIsPlaying(true);
      void refreshCacheStats();

      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded) return;
        const pos = status.positionMillis || 0;
        const dur = status.durationMillis || 0;
        setPositionMs(pos);
        setDurationMs(dur);
        setIsPlaying(status.isPlaying);
        void updateNowPlayingInfo({
          title: isZh ? item.titleZh : item.titleEn,
          artist: isZh ? '过午不食 · 永久免费听经馆' : 'NoonFast · Free Classics Library',
          durationSec: dur / 1000,
          elapsedSec: pos / 1000,
          isPlaying: status.isPlaying,
        });
        if (status.didJustFinish && item.kind === 'guide') {
          const curIdx = filteredItems.findIndex((i) => i.id === item.id);
          const next = filteredItems[(curIdx + 1) % filteredItems.length];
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

  const stepTrack = (dir: 1 | -1) => {
    const idx = filteredItems.findIndex((i) => i.id === selectedItem.id);
    const nextIdx =
      idx < 0
        ? 0
        : (idx + dir + filteredItems.length) % filteredItems.length;
    const next = filteredItems[nextIdx];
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

  const handleBulkOfflineDownload = async () => {
    Haptics.selectionAsync();
    setBulkProgressText(isZh ? '正在从永存公版镜像缓存经典…' : 'Caching classics for offline use…');
    try {
      const sCount = await downloadAllScripturesForOffline((done, total) => {
        setBulkProgressText(isZh ? `正在缓存原经 ${done}/${total}` : `Scriptures ${done}/${total}`);
      });
      const gCount = await downloadAllGuidesForOffline((done, total) => {
        setBulkProgressText(isZh ? `正在缓存导读与夜话 ${done}/${total}` : `Guides ${done}/${total}`);
      });
      await refreshCacheStats();
      setBulkProgressText(null);
      Alert.alert(
        isZh ? '离线包已就绪' : 'Offline Library Ready',
        isZh
          ? `已完成离线同步（${sCount} 部云端原经 + ${gCount} 集白话导读/夜话），断网或飞行模式也可终身聆听。`
          : `Cached ${sCount} scriptures + ${gCount} guides locally for offline playback.`
      );
    } catch {
      setBulkProgressText(null);
    }
  };

  const formatMmSs = (ms: number) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: Math.max(insets.top + 8, vs(20)),
        paddingBottom: vs(40),
        paddingHorizontal: rl.horizontalPadding,
        maxWidth: rl.singleColumnMaxWidth,
        width: '100%',
        alignSelf: 'center',
      }}
    >
      <View style={{ marginBottom: vs(12) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8) }}>
          <ZenIcon name="scroll" size={22} color={colors.primary} />
          <Text style={{ fontSize: fs(23), fontWeight: '800', color: colors.text }}>
            {isZh ? '🎧 听经 · 睡前清听馆' : '🎧 Sleep & Classics Audio'}
          </Text>
        </View>
        <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.success || '#2E7D32', marginTop: 4 }}>
          {isZh
            ? '🪷 全套 40 首（18 部原经 + 18 集导读 + 4 集枕边夜话）100% 永久免费 · 无任何付费门槛'
            : '🪷 All 40 Classics, Guides & Night Talks 100% Permanently Free'}
        </Text>
      </View>

      {/* Player Card */}
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: rs(18),
          padding: rs(15),
          borderWidth: 1,
          borderColor: colors.primary + '44',
          marginBottom: vs(12),
          gap: vs(8),
        }}
      >
        <Text numberOfLines={1} style={{ fontSize: fs(16), fontWeight: '800', color: colors.text }}>
          {isZh ? selectedItem.titleZh : selectedItem.titleEn}
        </Text>
        <Text numberOfLines={2} style={{ fontSize: fs(12), color: colors.textSecondary }}>
          {isZh ? selectedItem.subtitleZh : selectedItem.subtitleEn}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: vs(2) }}>
          <TouchableOpacity
            onPress={() => stepTrack(-1)}
            style={{ paddingHorizontal: rs(12), paddingVertical: vs(8), borderRadius: rs(10), backgroundColor: colors.backgroundSecondary }}
          >
            <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>⏮ {isZh ? '上一首' : 'Prev'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void togglePlayPause()}
            style={{ paddingHorizontal: rs(22), paddingVertical: vs(10), borderRadius: rs(999), backgroundColor: colors.primary }}
          >
            {loadingPct !== null ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={{ fontSize: fs(14), fontWeight: '800', color: '#FFF' }}>
                {isPlaying ? (isZh ? '⏸ 暂停' : '⏸ Pause') : isZh ? '▶ 开始聆听' : '▶ Listen'}
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => stepTrack(1)}
            style={{ paddingHorizontal: rs(12), paddingVertical: vs(8), borderRadius: rs(10), backgroundColor: colors.backgroundSecondary }}
          >
            <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>{isZh ? '下一首' : 'Next'} ⏭</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: rs(6) }}>
          <Text style={{ fontSize: fs(11), color: colors.textSecondary, fontWeight: '700' }}>
            {`${formatMmSs(positionMs)} / ${durationMs > 0 ? formatMmSs(durationMs) : '--:--'}${loadingPct !== null ? ` · 缓冲 ${loadingPct}%` : ''}`}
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
                🌧️ {ambientRainOn ? (isZh ? '微雨开' : 'Rain ON') : isZh ? '微雨' : 'Rain'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flexWrap: 'wrap' }}>
          <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
            {isZh ? '🌙 睡前渐弱停音：' : '🌙 Sleep Timer:'}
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
                {m === 0 ? (isZh ? '不定时' : 'Off') : `${m}m`}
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

      {/* Tier 2 & Tier 4 Decentralized Resilient Mirror + Offline P2P Pack */}
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: rs(16),
          padding: rs(13),
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: vs(12),
          gap: vs(6),
        }}
      >
        <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.primary }}>
          {isZh ? '🏛️ 永不失联公版容灾（GitHub 开源归档 + Internet Archive 图书馆）' : '🏛️ Open Permanent Mirrors (GitHub + Internet Archive)'}
        </Text>
        <Text style={{ fontSize: fs(11), color: colors.textSecondary, lineHeight: 16 }}>
          {isZh
            ? `已配置 ${Object.keys(CLASSIC_AUDIO_MIRROR_MANIFEST).length} 首 SHA-256 校验镜像（主源失联自动切 ${GITHUB_RELEASE_BASE.includes('github.com') ? 'GitHub Releases' : 'CDN'} 与 ${INTERNET_ARCHIVE_BASE.includes('archive.org') ? 'Internet Archive' : 'Archive'}）。本地已缓存 ${cachedScriptureCount}/11 部云端长经，共 ${(cacheBytes / (1024 * 1024)).toFixed(1)} MB。`
            : `${Object.keys(CLASSIC_AUDIO_MIRROR_MANIFEST).length} SHA-256 verified tracks across public mirrors. Cached ${(cacheBytes / (1024 * 1024)).toFixed(1)} MB locally.`}
        </Text>
        <View style={{ flexDirection: 'row', gap: rs(8), flexWrap: 'wrap', marginTop: 2 }}>
          <TouchableOpacity
            onPress={() => void handleBulkOfflineDownload()}
            disabled={Boolean(bulkProgressText)}
            style={{
              paddingHorizontal: rs(12),
              paddingVertical: vs(7),
              borderRadius: rs(10),
              backgroundColor: colors.primary,
            }}
          >
            <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: '#FFF' }}>
              {bulkProgressText || (isZh ? '⬇️ 一键离线缓存全集(40首)' : '⬇️ Download All 40 Offline')}
            </Text>
          </TouchableOpacity>
          {cacheBytes > 0 && (
            <TouchableOpacity
              onPress={async () => {
                await clearAudioCache();
                await refreshCacheStats();
              }}
              style={{
                paddingHorizontal: rs(10),
                paddingVertical: vs(7),
                borderRadius: rs(10),
                backgroundColor: colors.backgroundSecondary,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary }}>
                {isZh ? '🗑️ 清理缓存' : '🗑️ Clear Cache'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rs(6), marginBottom: vs(10) }}>
        {(
          [
            { id: 'all' as const, zh: '全部 (40)', en: 'All (40)' },
            { id: 'bedtime' as const, zh: '🌌 枕边夜话 (4)', en: '🌌 Bedtime (4)' },
            { id: 'buddhist' as const, zh: '🪷 佛法原经 (11)', en: '🪷 Buddhist (11)' },
            { id: 'daoist' as const, zh: '☯️ 道家原经 (7)', en: '☯️ Daoist (7)' },
            { id: 'guides' as const, zh: '📖 白话导读 (18)', en: '📖 Guides (18)' },
          ]
        ).map((tab) => {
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
              <Text style={{ fontSize: fs(12), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                {isZh ? tab.zh : tab.en}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Track List with Tier 4 Human P2P Share */}
      <View style={{ gap: vs(8) }}>
        {filteredItems.map((item) => {
          const active = item.id === selectedItem.id;
          const manifestEntry = CLASSIC_AUDIO_MIRROR_MANIFEST[item.filename];
          const sizeLabel = manifestEntry
            ? `${(manifestEntry.bytes / (1024 * 1024) >= 1
                ? `${(manifestEntry.bytes / (1024 * 1024)).toFixed(1)} MB`
                : `${Math.round(manifestEntry.bytes / 1024)} KB`)}`
            : '';
          return (
            <View
              key={item.id}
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
                <Text numberOfLines={1} style={{ fontSize: fs(13.5), fontWeight: '800', color: active ? colors.primary : colors.text }}>
                  {active && isPlaying ? `♪ ${isZh ? item.titleZh : item.titleEn}` : isZh ? item.titleZh : item.titleEn}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: fs(11), color: colors.textSecondary, marginTop: 2 }}>
                  {`${isZh ? item.subtitleZh : item.subtitleEn}${sizeLabel ? ` · ${sizeLabel}` : ''}`}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  Haptics.selectionAsync();
                  void shareOfflineClassicAudio(item.kind, item.filename);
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
                  {isZh ? '📤 传经' : '📤 Share'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};
