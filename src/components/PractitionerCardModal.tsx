import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { captureRef } from 'react-native-view-shot';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { useApp } from '../context/AppContext';
import { useSocial } from '../context/SocialContext';
import { formatMeditationDurationParts, getMeditationRankBadge } from '../utils/meditationShareFormat';
import { buildPractitionerCurvePayload, type PracticeCurveMetric } from '../utils/practitionerCurve';
import type { LeaderboardDisplayRow } from '../utils/leaderboardDisplay';
import type { SharedStats } from '../types';
import { PractitionerCurveChart } from './PractitionerCurveChart';
import { getSacredSiteById } from '../data/sacredSites';
import { getLocalizedSacredSite } from '../utils/sacredSiteLocale';
import { getLocalDateString } from '../utils/date';
import {
  formatTempleAffiliationBadge,
  getTempleAffiliationRoleMeta,
  isValidTempleAffiliation,
} from '../utils/templeAffiliation';
import { tx } from '../i18n/uiPhrasebook';
import { safeHexAlpha } from '../theme/colors';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';

interface PractitionerCardModalProps {
  visible: boolean;
  row: LeaderboardDisplayRow | null;
  initialMetric?: PracticeCurveMetric;
  isFriend: boolean;
  isRequestSent?: boolean;
  hasPrev?: boolean;
  hasNext?: boolean;
  positionLabel?: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onEditMyNickname?: () => void;
  onOpenFriendDetail?: (userId: string, displayName: string) => void;
  onFriendRequestSent?: (userId: string) => void;
}

const TROPHIES = ['🥇', '🥈', '🥉'];

export const PractitionerCardModal: React.FC<PractitionerCardModalProps> = React.memo(({
  visible,
  row,
  initialMetric = 'meditation',
  isFriend,
  isRequestSent = false,
  hasPrev = false,
  hasNext = false,
  positionLabel,
  onPrev,
  onNext,
  onClose,
  onEditMyNickname,
  onOpenFriendDetail,
  onFriendRequestSent,
}) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const { language, colors, isDarkMode, stats, settings, checkInRecords, practiceRecords, retentionState, t } = useApp();
  const social = useSocial();

  const [cheered, setCheered] = useState(false);
  const [friendRequested, setFriendRequested] = useState(Boolean(isRequestSent));
  const [sharing, setSharing] = useState(false);
  const [isScrubbingCurve, setIsScrubbingCurve] = useState(false);
  const [remoteTimedOut, setRemoteTimedOut] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const cardCaptureRef = useRef<View>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const sharingRef = useRef(false);
  const cheeringRef = useRef(false);
  const activeUserIdRef = useRef('');
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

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
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors?.primary || '') ? colors.primary : '#265947';
  const safeNonNegInt = (n: unknown): number =>
    typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;

  const entry = row?.entry || null;
  const userId = entry?.userId || '';
  activeUserIdRef.current = userId;
  const isMe = Boolean(userId && userId === social.userId);
  const today = getLocalDateString();
  const sentToday =
    retentionState?.friendEncouragementsSent &&
    Object.prototype.hasOwnProperty.call(retentionState.friendEncouragementsSent, today)
      ? retentionState.friendEncouragementsSent[today]
      : undefined;
  const alreadyCheeredToday = Boolean(
    userId && Array.isArray(sentToday) && sentToday.includes(userId)
  );
  const isCheered = cheered || alreadyCheeredToday;

  useEffect(() => {
    cheeringRef.current = false;
    setCheered(false);
    setFriendRequested(Boolean(isRequestSent));
    setIsScrubbingCurve(false);
    setRemoteTimedOut(false);
    setRetryNonce(0);
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, [userId, visible]);

  useEffect(() => {
    if (isRequestSent) setFriendRequested(true);
  }, [isRequestSent]);

  // Self: always build live local SharedStats + 30d/24m curve instantly
  const resolvedStats: SharedStats | null = useMemo(() => {
    if (!visible || !entry) return null;
    if (isMe) {
      const localCurve = buildPractitionerCurvePayload(checkInRecords, practiceRecords);
      let practitionerTag: string | undefined;
      if (isValidTempleAffiliation(settings.templeAffiliation)) {
        const aff = settings.templeAffiliation;
        const site = aff.siteId ? getSacredSiteById(aff.siteId) || null : null;
        const siteName = site ? getLocalizedSacredSite(site, language).displayName : null;
        const badge = formatTempleAffiliationBadge(aff, siteName, language);
        if (badge) {
          practitionerTag = badge.slice(0, 32);
        } else {
          const meta = getTempleAffiliationRoleMeta(aff.role);
          const fallbackLabel =
            isHant
              ? meta.shortZhHant
              : isZh
              ? meta.shortZh
              : isEs
              ? meta.shortEs
              : meta.shortEn;
          practitionerTag = `${meta.icon} ${fallbackLabel}`.slice(0, 32);
        }
      }
      return {
        userId: entry.userId,
        nickname: (social.nickname || entry.nickname || '').trim(),
        streak: stats.currentStreak,
        totalMeditationMinutes: stats.totalMeditationMinutes,
        totalMerit: stats.totalMerit,
        meditationSessionCount: stats.meditationSessionCount,
        longestMeditationSession: stats.longestMeditationSession,
        totalMeditationDays: stats.totalMeditationDays,
        totalFastingDays: stats.completedDays,
        longestStreak: stats.longestStreak,
        practitionerTag,
        practiceStartDate: localCurve.practiceStartDate,
        dailyCurve: localCurve.dailyCurve,
        monthlyCurve: localCurve.monthlyCurve,
      };
    }
    return Object.prototype.hasOwnProperty.call(social.friendStatsMap, entry.userId)
      ? social.friendStatsMap[entry.userId] || null
      : null;
  }, [
    visible,
    entry,
    isMe,
    social.friendStatsMap,
    social.nickname,
    stats,
    settings.templeAffiliation,
    isZh,
    language,
    checkInRecords,
    practiceRecords,
    isHant,
    isEs,
  ]);

  const statsNotFoundForUser = Boolean(
    userId &&
      Object.prototype.hasOwnProperty.call(social.statsNotFoundMap, userId) &&
      social.statsNotFoundMap[userId]
  );

  useEffect(() => {
    if (
      !visible ||
      !userId ||
      isMe ||
      resolvedStats ||
      statsNotFoundForUser ||
      !social.isConnected
    ) {
      return;
    }
    social.getFriendStats(userId);
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        setRemoteTimedOut(true);
      }
    }, 3500);
    return () => clearTimeout(timer);
  }, [
    visible,
    userId,
    isMe,
    resolvedStats,
    statsNotFoundForUser,
    social.isConnected,
    social.getFriendStats,
    retryNonce,
  ]);

  const isLoadingRemote =
    Boolean(entry) &&
    !isMe &&
    !resolvedStats &&
    !statsNotFoundForUser &&
    social.isConnected &&
    !remoteTimedOut;

  const canRetryRemote = Boolean(
    entry &&
      !isMe &&
      !resolvedStats &&
      !statsNotFoundForUser &&
      (remoteTimedOut || !social.isConnected)
  );

  const handleRetryRemoteCurve = () => {
    if (!userId || isMe) return;
    Haptics.selectionAsync().catch(() => {});
    setRemoteTimedOut(false);
    if (!social.isConnected) {
      social.connect();
      social.getFriendStats(userId);
    }
    setRetryNonce((n) => n + 1);
  };

  const myCompareStats: SharedStats | null = useMemo(() => {
    if (!visible || isMe) return null;
    const localCurve = buildPractitionerCurvePayload(checkInRecords, practiceRecords);
    return {
      userId: social.userId || 'local-practitioner',
      nickname: '',
      streak: stats.currentStreak,
      totalMeditationMinutes: stats.totalMeditationMinutes,
      totalMerit: stats.totalMerit,
      meditationSessionCount: stats.meditationSessionCount,
      longestMeditationSession: stats.longestMeditationSession,
      totalMeditationDays: stats.totalMeditationDays,
      totalFastingDays: stats.completedDays,
      longestStreak: stats.longestStreak,
      practiceStartDate: localCurve.practiceStartDate,
      dailyCurve: localCurve.dailyCurve,
      monthlyCurve: localCurve.monthlyCurve,
    };
  }, [
    visible,
    isMe,
    checkInRecords,
    practiceRecords,
    social.userId,
    stats.currentStreak,
    stats.totalMeditationMinutes,
    stats.totalMerit,
    stats.meditationSessionCount,
    stats.longestMeditationSession,
    stats.totalMeditationDays,
    stats.completedDays,
    stats.longestStreak,
  ]);

  const onlineUser = useMemo(
    () => (userId ? social.onlineUsers.find((u) => u.id === userId) || null : null),
    [userId, social.onlineUsers]
  );
  const isOnline = Boolean(onlineUser);

  const labels = useMemo(
    () => ({
      cardHeader: isHant ? '修行人名片' : isZh ? '修行人名片' : tx(language, 'Practitioner Card'),
      onlineNow: isHant ? '正在共修' : isZh ? '正在共修' : tx(language, 'Online Now'),
      onlineMeditating: isHant ? '🧘 正在打坐' : isZh ? '🧘 正在打坐' : `🧘 ${tx(language, 'Meditating now')}`,
      onlineFasting: isHant ? '🌙 正在過午' : isZh ? '🌙 正在过午' : `🌙 ${tx(language, 'Fasting now')}`,
      onlineCheckin: isHant ? '✅ 剛剛打卡' : isZh ? '✅ 刚刚打卡' : `✅ ${tx(language, 'Practicing now')}`,
      rank: isHant ? '排行' : isZh ? '排行' : tx(language, 'Rank'),
      since: isHant ? '啟程' : isZh ? '始于' : tx(language, 'Since'),
      streak: isHant ? '連勝' : isZh ? '连胜' : tx(language, 'Streak'),
      daysUnit: isZh ? '天' : tx(language, 'days'),
      fastDays: isHant ? '過午累計' : isZh ? '过午天数' : tx(language, 'Noon Fasts'),
      medTotal: isHant ? '靜坐累計' : isZh ? '打坐累计' : tx(language, 'Meditation'),
      longestMerit: isHant ? '最長單次 / 功德' : isZh ? '最长 / 功德' : tx(language, 'Longest / Merit'),
      cheer: isHant ? '🙏 隨喜鼓勵' : isZh ? '🙏 随喜鼓励' : tx(language, 'Cheer'),
      cheered: isHant ? '✨ 已隨喜致意' : isZh ? '✨ 已随喜致意' : tx(language, 'Cheered'),
      addFriend: isHant ? '結為道友' : isZh ? '结为道友' : tx(language, '+ Add Friend'),
      sent: isHant ? '✓ 已發送邀請' : isZh ? '✓ 已发送邀请' : tx(language, 'Request Sent'),
      viewProfile: isHant ? '查看道友主頁 ›' : isZh ? '查看道友主页 ›' : tx(language, 'View Profile'),
      editNickname: isHant ? '✏️ 修改道號 / 暱稱' : isZh ? '✏️ 修改道号 / 昵称' : tx(language, 'Edit Nickname'),
      shareCard: isHant ? '分享名片' : isZh ? '分享名片' : tx(language, 'Share Card'),
      close: isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close'),
      prevPractitioner: isHant ? '上一位修行人' : isZh ? '上一位修行人' : tx(language, 'Previous practitioner'),
      nextPractitioner: isHant ? '下一位修行人' : isZh ? '下一位修行人' : tx(language, 'Next practitioner'),
    }),
    [isZh, isHant, language]
  );

  if (!visible) return null;
  if (!row || !entry) return null;

  const rankBadge =
    row.rank > 0 && Number.isFinite(row.rank)
      ? row.rank <= 3
        ? `${TROPHIES[row.rank - 1]} #${row.rank}`
        : `#${row.rank}`
      : null;
  const streakVal = safeNonNegInt(resolvedStats?.streak ?? entry.currentStreak);
  const totalFasting = safeNonNegInt(resolvedStats?.totalFastingDays ?? entry.fastingDaysThisYear);
  const totalMedMins = safeNonNegInt(resolvedStats?.totalMeditationMinutes ?? entry.meditationMinutesThisYear);
  const medCompact = formatMeditationDurationParts(totalMedMins, language).compact;
  const medStageBadge = getMeditationRankBadge(totalMedMins, language);
  const longestVal = safeNonNegInt(resolvedStats?.longestMeditationSession);
  const meritVal = safeNonNegInt(resolvedStats?.totalMerit);
  const longestCompact = longestVal > 0 ? formatMeditationDurationParts(longestVal, language).compact : `${meritVal}`;
  const sinceText =
    typeof resolvedStats?.practiceStartDate === 'string' &&
    /^\d{4}-\d{2}/.test(resolvedStats.practiceStartDate)
      ? resolvedStats.practiceStartDate.slice(0, 7)
      : null;
  const liveActivityLabel =
    onlineUser?.activity === 'meditation'
      ? labels.onlineMeditating
      : onlineUser?.activity === 'fasting'
      ? labels.onlineFasting
      : onlineUser?.activity === 'checkin'
      ? labels.onlineCheckin
      : `● ${labels.onlineNow}`;

  const handleCheer = async () => {
    if (isMe || isCheered || cheeringRef.current) return;
    if (!social.isConnected) {
      social.connect();
      Alert.alert(
        t.error,
        isHant
          ? '目前離線，正在重連共修雲端，請稍後再試。'
          : isZh
          ? '当前离线，正在重连共修云端，请稍后再试。'
          : tx(language, 'Offline · Tap to reconnect')
      );
      return;
    }
    const targetUserId = entry.userId;
    cheeringRef.current = true;
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setCheered(true);
      const ok = await social.sendFriendEncouragement(targetUserId, row.baseName, 'cheer');
      if (!ok && isMountedRef.current && activeUserIdRef.current === targetUserId) {
        setCheered(false);
      }
    } catch {
      if (isMountedRef.current && activeUserIdRef.current === targetUserId) {
        setCheered(false);
      }
    } finally {
      if (activeUserIdRef.current === targetUserId) {
        cheeringRef.current = false;
      }
    }
  };

  const handleAddFriend = () => {
    if (isMe || isFriend || friendRequested) return;
    if (!social.isConnected) {
      social.connect();
      Alert.alert(
        t.error,
        isHant
          ? '目前離線，正在重連共修雲端，請稍後再試。'
          : isZh
          ? '当前离线，正在重连共修云端，请稍后再试。'
          : tx(language, 'Offline · Tap to reconnect')
      );
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setFriendRequested(true);
    void Promise.resolve(social.sendFriendRequest(entry.userId)).catch(() => {});
    onFriendRequestSent?.(entry.userId);
  };

  const handleShareCard = async () => {
    if (sharingRef.current || sharing) return;
    sharingRef.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSharing(true);
    try {
      if (Platform.OS !== 'web' && cardCaptureRef.current) {
        const uri = await captureRef(cardCaptureRef, {
          format: 'png',
          quality: 1,
          result: 'tmpfile',
        });
        if (!isMountedRef.current) return;
        if (uri) {
          const sharingAvailable = await isAvailableAsync();
          if (!isMountedRef.current) return;
          if (sharingAvailable) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            await shareAsync(uri, {
              mimeType: 'image/png',
              dialogTitle: labels.cardHeader,
            });
            return;
          }
        }
      }
      if (!isMountedRef.current) return;
      const shareDisplayName = row.disambiguator
        ? `${row.baseName} ${row.disambiguator}`
        : row.baseName;
      await Share.share({
        message: `${labels.cardHeader} · ${shareDisplayName} (${rankBadge || medStageBadge}) — 🔥 ${streakVal} ${labels.daysUnit} · ${medCompact}`,
      });
    } catch {
      try {
        const shareDisplayName = row.disambiguator
          ? `${row.baseName} ${row.disambiguator}`
          : row.baseName;
        await Share.share({
          message: `${labels.cardHeader} · ${shareDisplayName} (${rankBadge || medStageBadge}) — 🔥 ${streakVal} ${labels.daysUnit} · ${medCompact}`,
        });
      } catch {
        // user dismissed share sheet
      }
    } finally {
      sharingRef.current = false;
      if (isMountedRef.current) {
        setSharing(false);
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      supportedOrientations={ALL_MODAL_ORIENTATIONS}
      onRequestClose={onClose}
    >
      <View
        accessibilityViewIsModal
        style={[
          styles.backdrop,
          rl.isNarrowCover && { paddingHorizontal: rs(8) },
          {
            paddingLeft: Math.max(rl.isNarrowCover ? rs(8) : rs(14), insets.left),
            paddingRight: Math.max(rl.isNarrowCover ? rs(8) : rs(14), insets.right),
          },
        ]}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          style={[
            styles.card,
            rl.isNarrowCover && { paddingHorizontal: rs(12) },
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              maxWidth: rl.isDualColumn
                ? Math.min(rl.effectiveContentWidth, 720)
                : Math.min(rl.width - (rl.isNarrowCover ? 16 : 24), 420),
              marginBottom: Math.max(insets.bottom, vs(12)),
            },
          ]}
        >
          {/* Top bar */}
          <View style={styles.topBar}>
            <Text accessibilityRole="header" style={[styles.topLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              🪷 {labels.cardHeader}
            </Text>
            <View style={styles.topActions}>
              {Boolean(onPrev || onNext) && (hasPrev || hasNext) && (
                <View
                  style={[
                    styles.pagerPill,
                    {
                      backgroundColor: colors.backgroundSecondary,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={labels.prevPractitioner}
                    accessibilityState={{ disabled: !hasPrev }}
                    disabled={!hasPrev}
                    hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      onPrev?.();
                    }}
                    style={styles.pagerBtn}
                  >
                    <Text
                      style={[
                        styles.pagerBtnText,
                        { color: colors.text, opacity: hasPrev ? 1 : 0.3 },
                      ]}
                    >
                      ‹
                    </Text>
                  </TouchableOpacity>
                  {positionLabel ? (
                    <Text style={[styles.pagerPos, { color: colors.textSecondary }]} numberOfLines={1}>
                      {positionLabel}
                    </Text>
                  ) : null}
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={labels.nextPractitioner}
                    accessibilityState={{ disabled: !hasNext }}
                    disabled={!hasNext}
                    hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      onNext?.();
                    }}
                    style={styles.pagerBtn}
                  >
                    <Text
                      style={[
                        styles.pagerBtnText,
                        { color: colors.text, opacity: hasNext ? 1 : 0.3 },
                      ]}
                    >
                      ›
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={labels.shareCard}
                accessibilityState={{ busy: sharing, disabled: sharing }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                disabled={sharing}
                onPress={() => {
                  void handleShareCard();
                }}
                style={[styles.topIconBtn, { backgroundColor: safeHexAlpha(primaryHex, '16') }]}
              >
                {sharing ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={[styles.topIconText, { color: colors.primary }]}>📤</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={labels.close}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onClose();
                }}
                style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}
              >
                <Text style={[styles.closeBtnText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            ref={scrollViewRef}
            scrollEnabled={!isScrubbingCurve}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            <View
              ref={cardCaptureRef}
              collapsable={false}
              style={[
                { backgroundColor: colors.card },
                rl.isDualColumn && {
                  flexDirection: 'row',
                  gap: rl.hingeGutter,
                  alignItems: 'flex-start',
                },
              ]}
            >
              <View style={rl.isDualColumn ? { flex: 1, minWidth: 0 } : undefined}>
                {/* Practitioner Seal Header */}
                <View style={styles.identityRow}>
                  <View style={styles.avatarWrap}>
                    <View style={[styles.avatar, { backgroundColor: row.avatarBg }]}>
                      <Text style={[styles.avatarInitial, { color: row.avatarText }]}>
                        {row.avatarInitial}
                      </Text>
                    </View>
                    {isOnline && (
                      <View
                        style={[
                          styles.onlineDot,
                          {
                            backgroundColor: isDarkMode ? '#4ADE80' : '#22C55E',
                            borderColor: colors.card,
                          },
                        ]}
                      />
                    )}
                  </View>

                  <View style={styles.identityMeta}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.nameText, { color: colors.text }]} numberOfLines={1}>
                        {row.baseName}
                      </Text>
                      {row.disambiguator && (
                        <View style={[styles.tagPill, { backgroundColor: colors.backgroundSecondary }]}>
                          <Text style={[styles.tagPillText, { color: colors.textSecondary }]}>
                            {row.disambiguator}
                          </Text>
                        </View>
                      )}
                      {isMe && (
                        <View style={[styles.mePill, { backgroundColor: safeHexAlpha(primaryHex, '1F') }]}>
                          <Text style={[styles.mePillText, { color: colors.primary }]}>{t.you}</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.badgesRow}>
                      <View style={[styles.stagePill, { backgroundColor: safeHexAlpha(primaryHex, '16'), borderColor: safeHexAlpha(primaryHex, '44') }]}>
                        <Text style={[styles.stagePillText, { color: colors.primary }]}>
                          {rankBadge ? `${rankBadge} · ${medStageBadge}` : `🪷 ${medStageBadge}`}
                        </Text>
                      </View>
                      {isOnline && (
                        <View
                          style={[
                            styles.onlinePill,
                            { backgroundColor: isDarkMode ? 'rgba(74, 222, 128, 0.16)' : '#2E7D321F' },
                          ]}
                        >
                          <Text style={[styles.onlinePillText, { color: isDarkMode ? '#4ADE80' : '#16A34A' }]}>{liveActivityLabel}</Text>
                        </View>
                      )}
                    </View>

                    {(resolvedStats?.practitionerTag || sinceText) && (
                      <Text style={[styles.subInfo, { color: colors.textSecondary }]} numberOfLines={1}>
                        {[resolvedStats?.practitionerTag, sinceText ? `${labels.since} ${sinceText}` : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    )}
                  </View>
                </View>

                {/* 4-cell KPI Strip */}
                <View style={[styles.kpiStrip, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                  <View style={styles.kpiCell}>
                    <Text style={[styles.kpiVal, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      🔥 {streakVal}
                    </Text>
                    <Text style={[styles.kpiLbl, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {labels.streak} ({labels.daysUnit})
                    </Text>
                  </View>
                  <View style={[styles.kpiDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.kpiCell}>
                    <Text style={[styles.kpiVal, { color: isDarkMode ? '#EAB85E' : '#C68B33' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {totalFasting}
                    </Text>
                    <Text style={[styles.kpiLbl, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {labels.fastDays}
                    </Text>
                  </View>
                  <View style={[styles.kpiDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.kpiCell}>
                    <Text style={[styles.kpiVal, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {medCompact}
                    </Text>
                    <Text style={[styles.kpiLbl, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {labels.medTotal}
                    </Text>
                  </View>
                  <View style={[styles.kpiDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.kpiCell}>
                    <Text style={[styles.kpiVal, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {longestVal > 0 ? longestCompact : resolvedStats || meritVal > 0 ? `✨ ${meritVal}` : '—'}
                    </Text>
                    <Text style={[styles.kpiLbl, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {labels.longestMerit}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Full Practice Curve */}
              <View style={rl.isDualColumn ? { flex: 1.15, minWidth: 0 } : undefined}>
                <PractitionerCurveChart
                  entry={entry}
                  sharedStats={resolvedStats}
                  compareStats={!isMe ? myCompareStats : null}
                  initialMetric={initialMetric}
                  language={language}
                  colors={colors}
                  isLoadingRemote={isLoadingRemote}
                  containerStyle={rl.isDualColumn ? styles.curveBoxDual : styles.curveBox}
                  onScrubChange={setIsScrubbingCurve}
                  onRetryRemote={canRetryRemote ? handleRetryRemoteCurve : undefined}
                />
              </View>
            </View>
          </ScrollView>

          {/* Footer Action Buttons */}
          <View style={styles.footerActions}>
            {isMe ? (
              onEditMyNickname ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={labels.editNickname}
                  style={[styles.primaryActionBtn, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onEditMyNickname();
                  }}
                >
                  <Text style={styles.primaryActionText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {labels.editNickname}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={labels.close}
                  style={[styles.primaryActionBtn, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onClose();
                  }}
                >
                  <Text style={styles.primaryActionText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {labels.close}
                  </Text>
                </TouchableOpacity>
              )
            ) : (
              <>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isCheered ? labels.cheered : labels.cheer}
                  accessibilityState={{ disabled: isCheered }}
                  disabled={isCheered}
                  style={[
                    styles.secondaryActionBtn,
                    {
                      backgroundColor: isCheered ? safeHexAlpha(primaryHex, '16') : colors.backgroundSecondary,
                      borderColor: isCheered ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={handleCheer}
                >
                  <Text
                    style={[
                      styles.secondaryActionText,
                      { color: isCheered ? colors.primary : colors.text },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {isCheered ? labels.cheered : labels.cheer}
                  </Text>
                </TouchableOpacity>

                {isFriend ? (
                  onOpenFriendDetail ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={labels.viewProfile}
                      style={[styles.primaryActionBtn, { backgroundColor: colors.primary }]}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onClose();
                        onOpenFriendDetail(
                          entry.userId,
                          row.disambiguator ? `${row.baseName} ${row.disambiguator}` : row.baseName
                        );
                      }}
                    >
                      <Text style={styles.primaryActionText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                        {labels.viewProfile}
                      </Text>
                    </TouchableOpacity>
                  ) : null
                ) : (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={friendRequested ? labels.sent : labels.addFriend}
                    accessibilityState={{ disabled: friendRequested }}
                    disabled={friendRequested}
                    style={[
                      styles.primaryActionBtn,
                      { backgroundColor: friendRequested ? safeHexAlpha(colors.success, '88', '#2E7D32') : colors.success },
                    ]}
                    onPress={handleAddFriend}
                  >
                    <Text style={styles.primaryActionText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                      {friendRequested ? labels.sent : labels.addFriend}
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: rs(14),
    paddingVertical: vs(18),
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    borderRadius: rs(20),
    borderWidth: 1,
    paddingHorizontal: rs(16),
    paddingTop: vs(14),
    paddingBottom: vs(14),
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: vs(10),
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    flexShrink: 0,
  },
  pagerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(14),
    borderWidth: 1,
    paddingHorizontal: rs(4),
    height: rs(28),
  },
  pagerBtn: {
    width: rs(22),
    height: rs(26),
    justifyContent: 'center',
    alignItems: 'center',
  },
  pagerBtnText: {
    fontSize: fs(16),
    fontWeight: '700',
    lineHeight: fs(18),
  },
  pagerPos: {
    fontSize: fs(10.5),
    fontWeight: '700',
    paddingHorizontal: rs(2),
    fontVariant: ['tabular-nums'],
  },
  topIconBtn: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    justifyContent: 'center',
    alignItems: 'center',
  },
  topIconText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  topLabel: {
    fontSize: fs(12.5),
    fontWeight: '700',
    letterSpacing: 0.3,
    flexShrink: 1,
    minWidth: 0,
  },
  closeBtn: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  scrollBody: {
    paddingBottom: vs(6),
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    marginBottom: vs(12),
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: rs(52),
    height: rs(52),
    borderRadius: rs(26),
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: fs(20),
    fontWeight: '800',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: rs(13),
    height: rs(13),
    borderRadius: rs(7),
    backgroundColor: '#22C55E',
    borderWidth: 2,
  },
  identityMeta: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
  },
  nameText: {
    fontSize: fs(17),
    fontWeight: '800',
    flexShrink: 1,
    minWidth: 0,
  },
  tagPill: {
    paddingHorizontal: rs(6),
    paddingVertical: vs(2),
    borderRadius: rs(6),
    flexShrink: 0,
  },
  tagPillText: {
    fontSize: fs(10.5),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  mePill: {
    paddingHorizontal: rs(6),
    paddingVertical: vs(2),
    borderRadius: rs(6),
    flexShrink: 0,
  },
  mePillText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: rs(6),
    marginTop: vs(4),
  },
  stagePill: {
    paddingHorizontal: rs(8),
    paddingVertical: vs(2.5),
    borderRadius: rs(9),
    borderWidth: 1,
  },
  stagePillText: {
    fontSize: fs(11),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  onlinePill: {
    paddingHorizontal: rs(7),
    paddingVertical: vs(2.5),
    borderRadius: rs(9),
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
  },
  onlinePillText: {
    fontSize: fs(10.5),
    fontWeight: '700',
    color: '#16A34A',
  },
  subInfo: {
    fontSize: fs(11),
    marginTop: vs(4),
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(12),
    borderWidth: 1,
    paddingVertical: vs(9),
    paddingHorizontal: rs(6),
  },
  kpiCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: rs(3),
  },
  kpiVal: {
    fontSize: fs(14),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  kpiLbl: {
    fontSize: fs(10),
    marginTop: vs(2),
  },
  kpiDivider: {
    width: StyleSheet.hairlineWidth,
    height: vs(24),
  },
  curveBox: {
    marginTop: vs(12),
  },
  curveBoxDual: {
    marginTop: 0,
  },
  footerActions: {
    flexDirection: 'row',
    gap: rs(10),
    marginTop: vs(12),
  },
  secondaryActionBtn: {
    flex: 1,
    paddingVertical: vs(11),
    paddingHorizontal: rs(10),
    borderRadius: rs(12),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  primaryActionBtn: {
    flex: 1,
    paddingVertical: vs(11),
    paddingHorizontal: rs(10),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    fontSize: fs(13),
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
