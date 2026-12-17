import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Audio, type AVPlaybackSource } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Language } from '../i18n/translations';
import type { ScriptureTrackId } from '../utils/meditationScriptures';
import {
  SCRIPTURE_AUDIO_GUIDES,
  getAudioGuidesByCategory,
  toZhHantAudioGuideText,
  type AudioGuideCategory,
  type ScriptureAudioGuide,
} from '../data/scriptureAudioGuides';
import {
  evictCachedGuide,
  getCachedOrDownloadGuideUri,
  shareOfflineClassicAudio,
} from '../services/audioAssetCache';
import { isLocalFileUri } from '../utils/audioDownloadGuard';
import { getBundledGuideAsset } from '../data/bundledClassicsRequires';
import {
  claimAudioChannel,
  getActiveAudioChannel,
  getAudioClaimGeneration,
  registerAudioChannel,
  releaseAudioChannel,
} from '../services/audioCoordinator';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';

interface AudioGuideLibraryModalProps {
  visible: boolean;
  initialCategory?: AudioGuideCategory;
  initialTrackId?: ScriptureTrackId;
  onClose: () => void;
  onOpenOriginalScripture?: (trackId: ScriptureTrackId) => void;
  colors: Colors;
  language: Language;
}

const RATES = [0.8, 1.0, 1.25] as const;
const SLEEP_MINUTES = [0, 15, 30] as const;

export const AudioGuideLibraryModal: React.FC<AudioGuideLibraryModalProps> = React.memo(({
  visible,
  initialCategory = 'classic_guide',
  initialTrackId,
  onClose,
  onOpenOriginalScripture,
  colors,
  language,
}) => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const zhGuide = (s: string) => (isHant ? toZhHantAudioGuideText(s) : s);
  const [category, setCategory] = useState<AudioGuideCategory>(initialCategory);
  const [selectedGuide, setSelectedGuide] = useState<ScriptureAudioGuide>(
    SCRIPTURE_AUDIO_GUIDES[0]
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [rate, setRate] = useState<0.8 | 1.0 | 1.25>(1.0);
  const [sleepMin, setSleepMin] = useState<number>(0);
  const [sleepRemSec, setSleepRemSec] = useState<number | null>(null);
  const [showTranscript, setShowTranscript] = useState(isZh);
  const [loadError, setLoadError] = useState<string | null>(null);

  const soundRef = useRef<Audio.Sound | null>(null);
  const guideSeekBarWidthRef = useRef(0);
  const sleepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const unloadRef = useRef<() => Promise<void>>(async () => {});
  const playRequestIdRef = useRef(0);
  const togglingPlayRef = useRef(false);
  const sharingRef = useRef(false);
  const isMountedRef = useRef(true);
  const rateRef = useRef<0.8 | 1.0 | 1.25>(rate);
  rateRef.current = rate;
  const sleepMinRef = useRef<number>(sleepMin);
  sleepMinRef.current = sleepMin;

  const unloadPlayer = async () => {
    playRequestIdRef.current += 1;
    if (sleepTimerRef.current) {
      clearInterval(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    const s = soundRef.current;
    soundRef.current = null;
    if (isMountedRef.current) {
      setSleepRemSec(null);
      setDownloadPct(null);
      setIsPlaying(false);
      setPositionMs(0);
      setDurationMs(0);
    }
    releaseAudioChannel('audio_guide');
    if (!s) return;
    try {
      s.setOnPlaybackStatusUpdate(null);
      await s.stopAsync().catch(() => {});
      await s.unloadAsync().catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
  };
  unloadRef.current = unloadPlayer;

  useEffect(() => registerAudioChannel('audio_guide', () => unloadRef.current()), []);

  useEffect(() => {
    if (!visible) {
      void unloadPlayer();
      return;
    }
    setShowTranscript(isZh);
    if (initialTrackId) {
      const match = SCRIPTURE_AUDIO_GUIDES.find((g) => g.trackId === initialTrackId);
      if (match) {
        setCategory('classic_guide');
        setSelectedGuide(match);
        return;
      }
    }
    setCategory(initialCategory);
    const list = getAudioGuidesByCategory(initialCategory);
    if (list.length > 0) setSelectedGuide(list[0]);
  }, [visible, initialCategory, initialTrackId, isZh]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      void unloadPlayer();
    };
  }, []);

  const items = useMemo(() => getAudioGuidesByCategory(category), [category]);

  const startSleepCountdown = (minutes: number) => {
    if (sleepTimerRef.current) {
      clearInterval(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    setSleepMin(minutes);
    if (minutes <= 0) {
      setSleepRemSec(null);
      return;
    }
    const endAt = Date.now() + minutes * 60 * 1000;
    setSleepRemSec(minutes * 60);
    sleepTimerRef.current = setInterval(() => {
      if (!isMountedRef.current) {
        if (sleepTimerRef.current) {
          clearInterval(sleepTimerRef.current);
          sleepTimerRef.current = null;
        }
        return;
      }
      const rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSleepRemSec(rem);
      if (rem > 0 && rem <= 8 && soundRef.current) {
        void soundRef.current.setVolumeAsync(Math.max(0.05, rem / 8)).catch(() => {});
      }
      if (rem <= 0) {
        if (sleepTimerRef.current) {
          clearInterval(sleepTimerRef.current);
          sleepTimerRef.current = null;
        }
        setSleepRemSec(null);
        setSleepMin(0);
        void unloadPlayer();
      }
    }, 1000);
  };

  const playGuide = async (guide: ScriptureAudioGuide) => {
    setSelectedGuide(guide);
    setLoadError(null);
    await unloadPlayer();
    const reqId = ++playRequestIdRef.current;
    const stillOwner = await claimAudioChannel('audio_guide');
    if (!stillOwner) return;
    const claimGen = getAudioClaimGeneration();
    if (!isMountedRef.current) {
      releaseAudioChannel('audio_guide');
      return;
    }
    if (reqId !== playRequestIdRef.current) return;
    if (isMountedRef.current) {
      setDownloadPct(5);
    }
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      if (reqId !== playRequestIdRef.current) {
        if (isMountedRef.current) setDownloadPct(null);
        return;
      }
      const bundled = getBundledGuideAsset(guide.cdnFile);
      let source: AVPlaybackSource | null = bundled !== null ? bundled : null;
      if (source === null) {
        const uri = await getCachedOrDownloadGuideUri(guide.cdnFile, (pct) => {
          if (reqId === playRequestIdRef.current && isMountedRef.current) {
            setDownloadPct(pct);
          }
        });
        if (reqId !== playRequestIdRef.current) {
          if (isMountedRef.current) setDownloadPct(null);
          return;
        }
        if (!uri) {
          releaseAudioChannel('audio_guide');
          if (isMountedRef.current) {
            setDownloadPct(null);
            setLoadError(
              isHant
                ? '音頻暫未載入成功，下方可先閱讀完整白話導讀文字。'
                : isZh
                ? '音频暂未加载成功，下方可先阅读完整白话导读文字。'
                : tx(language, "Audio stream unavailable right now; full guide text is available below.")
            );
          }
          return;
        }
        source = { uri };
      }
      const guidePlaybackOptions = {
        shouldPlay: true,
        rate: rateRef.current,
        shouldCorrectPitch: true,
        volume: 1.0,
      };
      let sound: Audio.Sound;
      try {
        ({ sound } = await Audio.Sound.createAsync(source, guidePlaybackOptions));
      } catch (createErr) {
        if (!isLocalFileUri(source)) {
          throw createErr;
        }
        await evictCachedGuide(guide.cdnFile);
        if (reqId !== playRequestIdRef.current || !isMountedRef.current) {
          throw createErr;
        }
        const retryUri = await getCachedOrDownloadGuideUri(guide.cdnFile, (pct) => {
          if (reqId === playRequestIdRef.current && isMountedRef.current) {
            setDownloadPct(pct);
          }
        });
        if (!retryUri || reqId !== playRequestIdRef.current || !isMountedRef.current) {
          throw createErr;
        }
        ({ sound } = await Audio.Sound.createAsync({ uri: retryUri }, guidePlaybackOptions));
      }
      if (
        reqId !== playRequestIdRef.current ||
        !isMountedRef.current ||
        getActiveAudioChannel() !== 'audio_guide'
      ) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        if (!isMountedRef.current) {
          releaseAudioChannel('audio_guide', claimGen);
        } else {
          setDownloadPct(null);
        }
        return;
      }
      soundRef.current = sound;
      if (isMountedRef.current) {
        setDownloadPct(null);
        setIsPlaying(true);
      }
      sound.setOnPlaybackStatusUpdate((status) => {
        if (reqId !== playRequestIdRef.current || !status.isLoaded) return;
        if (!isMountedRef.current) return;
        setPositionMs(status.positionMillis || 0);
        setDurationMs(status.durationMillis || 0);
        setIsPlaying(status.isPlaying);
        if (status.didJustFinish) {
          setIsPlaying(false);
          releaseAudioChannel('audio_guide');
        }
      });
      if (sleepMinRef.current > 0 && !sleepTimerRef.current) {
        startSleepCountdown(sleepMinRef.current);
      }
    } catch {
      if (reqId === playRequestIdRef.current) {
        releaseAudioChannel('audio_guide');
        if (isMountedRef.current) {
          setDownloadPct(null);
          setLoadError(isHant ? '載入失敗，請檢查網路連線。' : isZh ? '加载失败，请检查网络连接。' : tx(language, "Failed to load audio guide."));
        }
      }
    }
  };

  const togglePlayPause = async () => {
    if (togglingPlayRef.current) return;
    togglingPlayRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      const initialSound = soundRef.current;
      if (!initialSound) {
        await playGuide(selectedGuide);
        return;
      }
      const status = await initialSound.getStatusAsync();
      if (!status.isLoaded) {
        await playGuide(selectedGuide);
        return;
      }
      if (status.isPlaying) {
        await initialSound.pauseAsync();
        releaseAudioChannel('audio_guide');
        if (isMountedRef.current) {
          setIsPlaying(false);
        }
      } else {
        if (!(await claimAudioChannel('audio_guide'))) return;
        const claimGen = getAudioClaimGeneration();
        if (!isMountedRef.current) {
          releaseAudioChannel('audio_guide');
          return;
        }
        const currentSound = soundRef.current;
        if (!currentSound || currentSound !== initialSound) {
          releaseAudioChannel('audio_guide', claimGen);
          return;
        }
        if (status.durationMillis && status.positionMillis >= status.durationMillis - 300) {
          await currentSound.setPositionAsync(0);
        }
        await currentSound.playAsync();
        if (!isMountedRef.current) {
          await currentSound.pauseAsync().catch(() => {});
          releaseAudioChannel('audio_guide', claimGen);
          return;
        }
        setIsPlaying(true);
      }
    } catch {
      if (isMountedRef.current) {
        await playGuide(selectedGuide);
      }
    } finally {
      togglingPlayRef.current = false;
    }
  };

  const seekByMs = async (deltaMs: number) => {
    const s = soundRef.current;
    if (!s) return;
    void Haptics.selectionAsync().catch(() => {});
    try {
      const status = await s.getStatusAsync();
      if (!status.isLoaded || soundRef.current !== s) return;
      const maxPos = status.durationMillis || durationMs || Number.MAX_SAFE_INTEGER;
      const nextPos = Math.max(0, Math.min(maxPos, (status.positionMillis || 0) + deltaMs));
      await s.setPositionAsync(nextPos);
      if (isMountedRef.current && soundRef.current === s) {
        setPositionMs(nextPos);
      }
    } catch {
      // Ignore transient seek errors
    }
  };

  const seekToRatio = async (rawRatio: number) => {
    const s = soundRef.current;
    if (!s || durationMs <= 0) return;
    const ratio = Math.max(0, Math.min(1, Number.isFinite(rawRatio) ? rawRatio : 0));
    void Haptics.selectionAsync().catch(() => {});
    try {
      const status = await s.getStatusAsync();
      if (!status.isLoaded || soundRef.current !== s) return;
      const total = status.durationMillis || durationMs;
      if (!Number.isFinite(total) || total <= 0) return;
      const targetPos = Math.round(total * ratio);
      await s.setPositionAsync(targetPos);
      if (isMountedRef.current && soundRef.current === s) {
        setPositionMs(targetPos);
      }
    } catch {
      // Ignore transient seek errors
    }
  };

  const formatMs = (ms: number) => {
    const safeMs = Number.isFinite(ms) ? ms : 0;
    const totalSec = Math.max(0, Math.floor(safeMs / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: 'rgba(17,23,21,0.58)', justifyContent: 'flex-end', alignItems: 'center', paddingLeft: insets.left, paddingRight: insets.right }}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          style={{
            width: '100%',
            maxWidth: rl.singleColumnMaxWidth,
            maxHeight: '90%',
            backgroundColor: colors.card,
            borderTopLeftRadius: rs(24),
            borderTopRightRadius: rs(24),
            padding: rs(18),
            paddingBottom: Math.max(rs(18), insets.bottom + vs(10)),
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: vs(6) }}>
            <View style={{ flex: 1, minWidth: 0, paddingRight: rs(4) }}>
              <Text accessibilityRole="header" style={{ fontSize: fs(16.5), fontWeight: '800', color: colors.text }}>
                {isHant ? '🎧 18經典白話有聲導讀 · 枕邊夜話' : isZh ? '🎧 18经典白话有声导读 · 枕边夜话' : tx(language, "🎧 Classic Audio Guides & Night Talks")}
              </Text>
              <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.success || '#2E7D32', marginTop: 2 }}>
                {isHant ? '🪷 全套經典導讀與東方夜話 100% 永久免費開放' : isZh ? '🪷 全套经典导读与东方夜话 100% 永久免费开放' : tx(language, "🪷 All Classic Guides Permanently Free")}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={{
                paddingHorizontal: rs(10),
                paddingVertical: vs(5),
                borderRadius: rs(10),
                backgroundColor: colors.backgroundSecondary,
                flexShrink: 0,
              }}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary }}>
                {isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
              </Text>
            </TouchableOpacity>
          </View>

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(8), marginBottom: vs(10) }}>
            {(
              [
                { id: 'classic_guide' as const, zh: '📖 18部经典白话导读', zhHant: '📖 18部經典白話導讀', en: '📖 18 Classic Guides' },
                { id: 'bedtime_zen' as const, zh: '🌌 东方枕边夜话 (4集)', zhHant: '🌌 東方枕邊夜話 (4集)', en: '🌌 Bedtime Zen (4)' },
              ]
            ).map((opt) => {
              const active = category === opt.id;
              const optLabel = isHant ? opt.zhHant : isZh ? opt.zh : tx(language, opt.en);
              return (
                <TouchableOpacity
                  key={opt.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={optLabel}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setCategory(opt.id);
                    const nextList = getAudioGuidesByCategory(opt.id);
                    if (nextList.length > 0 && selectedGuide.category !== opt.id) {
                      void unloadPlayer();
                      setSelectedGuide(nextList[0]);
                    }
                  }}
                  style={{
                    flex: 1,
                    paddingHorizontal: rs(6),
                    paddingVertical: vs(7),
                    borderRadius: rs(12),
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    style={{ fontSize: fs(12), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}
                  >
                    {optLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            style={{
              borderRadius: rs(16),
              padding: rs(12),
              borderWidth: 1,
              borderColor: safeHexAlpha(colors.primary, '44'),
              backgroundColor: safeHexAlpha(colors.primary, '0C'),
              marginBottom: vs(10),
              gap: vs(6),
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: rs(8) }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text accessibilityRole="header" numberOfLines={1} style={{ fontSize: fs(14), fontWeight: '800', color: colors.text }}>
                  {isZh ? zhGuide(selectedGuide.titleZh) : tx(language, selectedGuide.titleEn)}
                </Text>
                <Text numberOfLines={2} style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: 2 }}>
                  {isZh ? zhGuide(selectedGuide.subtitleZh) : tx(language, selectedGuide.subtitleEn)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: rs(6), alignItems: 'center' }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '傳經分享' : isZh ? '传经分享' : tx(language, '📤 Share')}
                  onPress={async () => {
                    if (sharingRef.current) return;
                    sharingRef.current = true;
                    void Haptics.selectionAsync().catch(() => {});
                    try {
                      const bundled = getBundledGuideAsset(selectedGuide.cdnFile) ?? undefined;
                      const localizedTitle = isZh ? zhGuide(selectedGuide.titleZh) : tx(language, selectedGuide.titleEn);
                      const ext = bundled !== undefined ? '.m4a' : '.mp3';
                      await shareOfflineClassicAudio(
                        'guide',
                        selectedGuide.cdnFile,
                        bundled,
                        `${localizedTitle}${ext}`
                      );
                    } finally {
                      sharingRef.current = false;
                    }
                  }}
                  style={{
                    paddingHorizontal: rl.isNarrowCover ? rs(8) : rs(10),
                    paddingVertical: vs(7),
                    borderRadius: rs(999),
                    borderWidth: 1,
                    borderColor: safeHexAlpha(colors.primary, '44'),
                    backgroundColor: colors.card,
                  }}
                >
                  <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                    {rl.isNarrowCover ? '📤' : isHant ? '📤 傳經' : isZh ? '📤 传经' : tx(language, "📤 Share")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isPlaying ? (isHant ? '暫停' : isZh ? '暂停' : tx(language, '⏸ Pause')) : isHant ? '收聽' : isZh ? '收听' : tx(language, '▶ Play')}
                  accessibilityState={{ busy: downloadPct !== null }}
                  onPress={() => void togglePlayPause()}
                  style={{
                    paddingHorizontal: rl.isNarrowCover ? rs(12) : rs(14),
                    paddingVertical: vs(8),
                    borderRadius: rs(999),
                    backgroundColor: colors.primary,
                  }}
                >
                  {downloadPct !== null ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: '#FFF' }}>
                      {rl.isNarrowCover
                        ? isPlaying ? '⏸' : '▶'
                        : isPlaying ? (isHant ? '⏸ 暫停' : isZh ? '⏸ 暂停' : tx(language, "⏸ Pause")) : isHant ? '▶ 收聽' : isZh ? '▶ 收听' : tx(language, "▶ Play")}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {(() => {
              const progressPct =
                durationMs > 0 ? Math.max(0, Math.min(100, (positionMs / durationMs) * 100)) : 0;
              return (
                <Pressable
                  accessibilityRole="adjustable"
                  accessibilityLabel={`${formatMs(positionMs)} / ${durationMs > 0 ? formatMs(durationMs) : selectedGuide.durationLabel}`}
                  accessibilityState={{ disabled: durationMs <= 0 }}
                  accessibilityValue={{ min: 0, max: 100, now: Math.round(progressPct) }}
                  disabled={durationMs <= 0}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  onLayout={(ev) => {
                    guideSeekBarWidthRef.current = ev.nativeEvent.layout.width;
                  }}
                  onPress={(ev) => {
                    const barW = guideSeekBarWidthRef.current;
                    if (barW > 0 && durationMs > 0) {
                      void seekToRatio(ev.nativeEvent.locationX / barW);
                    }
                  }}
                  style={{ paddingVertical: vs(5), justifyContent: 'center' }}
                >
                  <View style={{ height: 4.5, borderRadius: 999, backgroundColor: colors.card, justifyContent: 'center' }}>
                    <View style={{ width: `${progressPct}%`, height: '100%', borderRadius: 999, backgroundColor: colors.primary }} />
                    {durationMs > 0 && (
                      <View
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          left: `${Math.max(0, Math.min(98, progressPct))}%`,
                          marginLeft: -5,
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: colors.primary,
                          borderWidth: 1.5,
                          borderColor: colors.card,
                        }}
                      />
                    )}
                  </View>
                </Pressable>
              );
            })()}

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: rs(6) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6) }}>
                <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }}>
                  {`${formatMs(positionMs)} / ${durationMs > 0 ? formatMs(durationMs) : selectedGuide.durationLabel}${
                    downloadPct !== null
                      ? ` · ${isHant ? `快取 ${downloadPct}%` : isZh ? `缓存 ${downloadPct}%` : txf(language, 'Caching {0}%', downloadPct)}`
                      : ''
                  }`}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="-15s"
                  accessibilityState={{ disabled: !durationMs }}
                  disabled={!durationMs}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  onPress={() => void seekByMs(-15000)}
                  style={{
                    paddingHorizontal: rs(6),
                    paddingVertical: vs(2),
                    borderRadius: rs(6),
                    backgroundColor: colors.card,
                    opacity: durationMs > 0 ? 1 : 0.4,
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.primary }}>-15s</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="+15s"
                  accessibilityState={{ disabled: !durationMs }}
                  disabled={!durationMs}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  onPress={() => void seekByMs(15000)}
                  style={{
                    paddingHorizontal: rs(6),
                    paddingVertical: vs(2),
                    borderRadius: rs(6),
                    backgroundColor: colors.card,
                    opacity: durationMs > 0 ? 1 : 0.4,
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.primary }}>+15s</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(4) }}>
                {RATES.map((r) => (
                  <TouchableOpacity
                    key={r}
                    accessibilityRole="button"
                    accessibilityState={{ selected: rate === r }}
                    accessibilityLabel={`${r}x`}
                    onPress={async () => {
                      void Haptics.selectionAsync().catch(() => {});
                      setRate(r);
                      if (soundRef.current) {
                        await soundRef.current.setRateAsync(r, true).catch(() => {});
                      }
                    }}
                    style={{
                      paddingHorizontal: rs(7),
                      paddingVertical: vs(3),
                      borderRadius: rs(8),
                      backgroundColor: rate === r ? colors.primary : colors.card,
                    }}
                  >
                    <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: rate === r ? '#FFF' : colors.textSecondary }}>
                      {r}x
                    </Text>
                  </TouchableOpacity>
                ))}
                {SLEEP_MINUTES.map((m) => {
                  const sleepLabel = m === 0 ? (isHant ? '定關' : isZh ? '定关' : tx(language, 'Off')) : formatMeditationDurationParts(m, language).compact;
                  return (
                    <TouchableOpacity
                      key={`s_${m}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: sleepMin === m }}
                      accessibilityLabel={sleepLabel}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        startSleepCountdown(m);
                      }}
                      style={{
                        paddingHorizontal: rs(7),
                        paddingVertical: vs(3),
                        borderRadius: rs(8),
                        backgroundColor: sleepMin === m ? safeHexAlpha(colors.primary, '24') : colors.card,
                      }}
                    >
                      <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: sleepMin === m ? colors.primary : colors.textSecondary }}>
                        {sleepLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
            {sleepRemSec !== null && (
              <Text style={{ fontSize: fs(11), color: colors.primary, fontWeight: '600' }}>
                {isHant
                  ? `🌙 睡前漸弱定時剩餘 ${Math.ceil(sleepRemSec / 60)} 分鐘`
                  : isZh
                  ? `🌙 睡前渐弱定时剩余 ${Math.ceil(sleepRemSec / 60)} 分钟`
                  : txf(language, '🌙 Sleep timer: {0} min left', Math.ceil(sleepRemSec / 60))}
              </Text>
            )}
            {loadError && (
              <Text style={{ fontSize: fs(11), color: colors.warning || '#B65', fontWeight: '600' }}>
                {loadError}
              </Text>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: vs(8), paddingBottom: vs(12) }}>
            <View
              style={{
                borderRadius: rs(12),
                padding: rs(11),
                backgroundColor: colors.backgroundSecondary,
                gap: vs(4),
              }}
            >
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: rs(6) }}>
                <Text style={{ fontSize: fs(12), fontWeight: '800', color: colors.primary }}>
                  {isHant ? '💡 本集心法 · 點睛一句' : isZh ? '💡 本集心法 · 点睛一句' : tx(language, "💡 Core Takeaway")}
                </Text>
                <View style={{ flexDirection: 'row', gap: rs(8) }}>
                  {selectedGuide.trackId && onOpenOriginalScripture && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isHant ? '看原經注音 ›' : isZh ? '看原经注音 ›' : tx(language, "Read Original ›")}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        if (selectedGuide.trackId) {
                          onOpenOriginalScripture(selectedGuide.trackId);
                        }
                      }}
                    >
                      <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary }}>
                        {isHant ? '看原經注音 ›' : isZh ? '看原经注音 ›' : tx(language, "Read Original ›")}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={showTranscript ? (isHant ? '收起講稿 ▴' : isZh ? '收起讲稿 ▴' : tx(language, "Hide ▴")) : isHant ? '展開講稿 ▾' : isZh ? '展开讲稿 ▾' : tx(language, "Script ▾")}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setShowTranscript((p) => !p);
                    }}
                  >
                    <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.textSecondary }}>
                      {showTranscript ? (isHant ? '收起講稿 ▴' : isZh ? '收起讲稿 ▴' : tx(language, "Hide ▴")) : isHant ? '展開講稿 ▾' : isZh ? '展开讲稿 ▾' : tx(language, "Script ▾")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.text, lineHeight: 18 }}>
                {isZh ? zhGuide(selectedGuide.takeawayZh) : tx(language, selectedGuide.takeawayEn)}
              </Text>
              {showTranscript && (
                <Text style={{ fontSize: fs(12.5), color: colors.textSecondary, lineHeight: 20, marginTop: vs(4) }}>
                  {zhGuide(selectedGuide.scriptZh)}
                </Text>
              )}
            </View>

            <Text style={{ fontSize: fs(12), fontWeight: '800', color: colors.textSecondary, marginTop: vs(2) }}>
              {isHant
                ? category === 'classic_guide'
                  ? '全部 18 部經典導讀（免費點播）'
                  : '全部 4 集東方枕邊夜話（免費點播）'
                : isZh
                ? category === 'classic_guide'
                  ? '全部 18 部经典导读（免费点播）'
                  : '全部 4 集东方枕边夜话（免费点播）'
                : tx(language, "Episodes (Free)")}
            </Text>

            {items.map((g, idx) => {
              const active = g.id === selectedGuide.id;
              const rowTitle = `${idx + 1}. ${isZh ? zhGuide(g.titleZh) : tx(language, g.titleEn)}`;
              return (
                <TouchableOpacity
                  key={g.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={rowTitle}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void playGuide(g);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: rs(10),
                    padding: rs(11),
                    borderRadius: rs(12),
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? safeHexAlpha(colors.primary, '12') : colors.backgroundSecondary,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: fs(13), fontWeight: '800', color: active ? colors.primary : colors.text }}>
                      {rowTitle}
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: fs(11), color: colors.textSecondary, marginTop: 2 }}>
                      {isZh ? zhGuide(g.subtitleZh) : tx(language, g.subtitleEn)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                    <Text style={{ fontSize: fs(11), fontWeight: '800', color: colors.primary }}>
                      {active && isPlaying ? (isZh ? '♪ 播放中' : `♪ ${tx(language, 'Playing')}`) : `▶ ${g.durationLabel}`}
                    </Text>
                    <Text style={{ fontSize: fs(10), color: colors.success || '#2E7D32', fontWeight: '700' }}>
                      {isHant ? '免費' : isZh ? '免费' : tx(language, "Free")}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});
