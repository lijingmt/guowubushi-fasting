import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { Card } from '../components/Card';
import { PractitionerCurveChart } from '../components/PractitionerCurveChart';
import { rs, vs, fs, useResponsiveLayout } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { tx } from '../i18n/uiPhrasebook';
import { getLocalDateString } from '../utils/date';
import {
  getAvatarVisual,
  getUserHashTag,
  getUserShortTag,
  normalizeNicknameForCompare,
  resolvePractitionerName,
} from '../utils/leaderboardDisplay';
import { formatMeditationDurationParts, getMeditationRankBadge } from '../utils/meditationShareFormat';
import { buildPractitionerCurvePayload } from '../utils/practitionerCurve';
import type { SharedStats } from '../types';

interface Props {
  route: {
    params: {
      userId: string;
      nickname: string;
    };
  };
}

export const FriendDetailScreen: React.FC<Props> = React.memo(({ route }) => {
  const rl = useResponsiveLayout();
  const { userId: friendId = '', nickname = '' } = route.params || {};
  const { colors, t, language, isDarkMode, retentionState, checkInRecords, practiceRecords, stats: myAppStats } = useApp();
  const onlineDotColor = isDarkMode ? '#4ADE80' : '#16A34A';
  const onlinePillBg = isDarkMode ? 'rgba(74, 222, 128, 0.16)' : '#2E7D321F';
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#2D6A4F';
  const [today, setToday] = useState(() => getLocalDateString());
  useForegroundInterval(() => {
    const current = getLocalDateString();
    setToday((prev) => (prev === current ? prev : current));
  }, 60000);
  const {
    isConnected,
    connect,
    friends,
    getFriendStats,
    friendStatsMap,
    statsNotFoundMap,
    onlineUsers,
    leaderboardData,
    removeFriend,
    sendFriendEncouragement,
  } = useSocial();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'FriendDetail'>>();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [cheered, setCheered] = useState(false);
  const [isScrubbingCurve, setIsScrubbingCurve] = useState(false);
  const [remoteTimedOut, setRemoteTimedOut] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cheeringRef = useRef(false);
  const isMountedRef = useRef(true);
  const activeFriendIdRef = useRef(friendId);
  activeFriendIdRef.current = friendId;
  const friendStatsMapRef = useRef(friendStatsMap);
  friendStatsMapRef.current = friendStatsMap;
  const statsNotFoundMapRef = useRef(statsNotFoundMap);
  statsNotFoundMapRef.current = statsNotFoundMap;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, []);

  const stats =
    friendId && Object.prototype.hasOwnProperty.call(friendStatsMap, friendId)
      ? friendStatsMap[friendId] || null
      : null;
  const statsNotFound = Boolean(
    friendId &&
      Object.prototype.hasOwnProperty.call(statsNotFoundMap, friendId) &&
      statsNotFoundMap[friendId]
  );
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');

  const lbEntry = useMemo(
    () =>
      leaderboardData?.meditation?.yearly?.find((e) => e.userId === friendId) ||
      leaderboardData?.fasting?.yearly?.find((e) => e.userId === friendId) ||
      leaderboardData?.meditation?.monthly?.find((e) => e.userId === friendId) ||
      leaderboardData?.fasting?.monthly?.find((e) => e.userId === friendId) ||
      leaderboardData?.meditation?.weekly?.find((e) => e.userId === friendId) ||
      leaderboardData?.fasting?.weekly?.find((e) => e.userId === friendId) ||
      null,
    [leaderboardData, friendId]
  );

  const liveNickname = stats?.nickname || lbEntry?.nickname || nickname;
  const displayName = resolvePractitionerName(liveNickname, friendId, language);
  const avatarVisual = getAvatarVisual(friendId, displayName);

  const disambiguatorTag = useMemo(() => {
    if (!friendId) return null;
    const myNorm = normalizeNicknameForCompare(displayName);
    const sameNameFriends = (friends || []).filter((f) => {
      if (!f?.userId) return false;
      const resolved = resolvePractitionerName(f.nickname, f.userId, language);
      return normalizeNicknameForCompare(resolved) === myNorm;
    });
    if (sameNameFriends.length <= 1) return null;
    const myShort = getUserShortTag(friendId);
    const hasShortCollision = sameNameFriends.some(
      (f) => f.userId !== friendId && getUserShortTag(f.userId) === myShort
    );
    return `#${hasShortCollision ? getUserHashTag(friendId) : myShort}`;
  }, [friendId, displayName, friends, language]);

  useEffect(() => {
    if (displayName) {
      if (disambiguatorTag) {
        navigation.setOptions({ title: `${displayName} ${disambiguatorTag}` });
      } else {
        navigation.setOptions({ title: displayName });
      }
    }
  }, [navigation, displayName, disambiguatorTag]);

  const onlineUser = useMemo(
    () => onlineUsers.find((u) => u.id === friendId) || null,
    [onlineUsers, friendId]
  );
  const isOnline = Boolean(onlineUser);
  useEffect(() => {
    setRemoteTimedOut(false);
    if (!friendId || stats || statsNotFound || !isConnected) {
      return;
    }
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        setRemoteTimedOut(true);
      }
    }, 3500);
    return () => clearTimeout(timer);
  }, [friendId, stats, statsNotFound, isConnected, refreshNonce]);

  const isLoadingRemote =
    Boolean(friendId) &&
    !stats &&
    !statsNotFound &&
    isConnected &&
    !remoteTimedOut;
  const canRetryRemote = Boolean(
    friendId && !stats && !statsNotFound && (remoteTimedOut || !isConnected)
  );
  const sentToday =
    retentionState?.friendEncouragementsSent &&
    Object.prototype.hasOwnProperty.call(retentionState.friendEncouragementsSent, today)
      ? retentionState.friendEncouragementsSent[today]
      : undefined;
  const alreadyEncouragedToday =
    cheered || (Array.isArray(sentToday) && sentToday.includes(friendId));

  const myCompareStats = useMemo<SharedStats>(() => {
    const localCurve = buildPractitionerCurvePayload(checkInRecords, practiceRecords);
    return {
      userId: 'local-practitioner',
      nickname: '',
      streak: myAppStats.currentStreak,
      totalMeditationMinutes: myAppStats.totalMeditationMinutes,
      totalMerit: myAppStats.totalMerit,
      meditationSessionCount: myAppStats.meditationSessionCount,
      longestMeditationSession: myAppStats.longestMeditationSession,
      totalMeditationDays: myAppStats.totalMeditationDays,
      totalFastingDays: myAppStats.completedDays,
      longestStreak: myAppStats.longestStreak,
      practiceStartDate: localCurve.practiceStartDate,
      dailyCurve: localCurve.dailyCurve,
      monthlyCurve: localCurve.monthlyCurve,
    };
  }, [checkInRecords, practiceRecords, myAppStats]);

  const liveActivityLabel =
    onlineUser?.activity === 'meditation'
      ? isZh
        ? '🧘 正在打坐'
        : `🧘 ${tx(language, 'Meditating now')}`
      : onlineUser?.activity === 'fasting'
      ? isHant
        ? '🌙 正在過午'
        : isZh
        ? '🌙 正在过午'
        : `🌙 ${tx(language, 'Fasting now')}`
      : onlineUser?.activity === 'checkin'
      ? isHant
        ? '✅ 剛剛打卡'
        : isZh
        ? '✅ 刚刚打卡'
        : `✅ ${tx(language, 'Practicing now')}`
      : `● ${isHant ? '正在共修' : isZh ? '正在共修' : tx(language, 'Online Now')}`;

  const medStageBadge = stats ? getMeditationRankBadge(stats.totalMeditationMinutes, language) : null;
  const sinceText =
    typeof stats?.practiceStartDate === 'string' && /^\d{4}-\d{2}/.test(stats.practiceStartDate)
      ? stats.practiceStartDate.slice(0, 7)
      : null;

  useEffect(() => {
    setCheered(false);
    cheeringRef.current = false;
    if (!friendId) return;
    const hasStats =
      Object.prototype.hasOwnProperty.call(friendStatsMapRef.current, friendId) &&
      Boolean(friendStatsMapRef.current[friendId]);
    const isNotFound =
      Object.prototype.hasOwnProperty.call(statsNotFoundMapRef.current, friendId) &&
      Boolean(statsNotFoundMapRef.current[friendId]);
    if (!hasStats && !isNotFound) {
      getFriendStats(friendId);
    }
  }, [friendId, getFriendStats]);

  const onRefresh = useCallback(() => {
    if (!friendId) return;
    setRemoteTimedOut(false);
    setRefreshNonce((n) => n + 1);
    setRefreshing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!isConnected) {
      connect();
    }
    getFriendStats(friendId);
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }, 700);
  }, [friendId, getFriendStats, isConnected, connect]);

  const handleRemove = useCallback(() => {
    if (!friendId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Alert.alert(
      t.removeFriend,
      t.removeFriendConfirm,
      [
        { text: isZh ? '取消' : tx(language, 'Cancel'), style: 'cancel' },
        {
          text: isHant ? '確定' : isZh ? '确定' : tx(language, 'OK'),
          style: 'destructive',
          onPress: () => {
            void Promise.resolve(removeFriend(friendId)).catch(() => {});
            if (navigation.canGoBack()) {
              navigation.goBack();
            }
          },
        },
      ]
    );
  }, [friendId, t.removeFriend, t.removeFriendConfirm, isZh, isHant, language, removeFriend, navigation]);

  const handleEncourage = async () => {
    const targetFriendId = friendId;
    if (!targetFriendId || alreadyEncouragedToday || cheeringRef.current) return;
    if (!isConnected) {
      connect();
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
    cheeringRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setCheered(true);
    try {
      const ok = await sendFriendEncouragement(targetFriendId, displayName, 'cheer');
      if (!ok && isMountedRef.current && activeFriendIdRef.current === targetFriendId) {
        setCheered(false);
      }
    } catch {
      if (isMountedRef.current && activeFriendIdRef.current === targetFriendId) {
        setCheered(false);
      }
    } finally {
      cheeringRef.current = false;
    }
  };

  const safeStatNum = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0;

  const statItems = stats
    ? [
        { label: isHant ? '連勝天數' : isZh ? '连胜天数' : tx(language, 'Streak'), value: `${safeStatNum(stats.streak)}`, icon: '🔥' },
        {
          label: isHant ? '總打坐時長' : isZh ? '总打坐时长' : tx(language, 'Total Time'),
          value: formatMeditationDurationParts(safeStatNum(stats.totalMeditationMinutes), language).compact,
          icon: '⏱️',
        },
        { label: isHant ? '打坐次數' : isZh ? '打坐次数' : tx(language, 'Sessions'), value: `${safeStatNum(stats.meditationSessionCount)}`, icon: '🧘' },
        {
          label: isHant ? '最長單次' : isZh ? '最长单次' : tx(language, 'Longest'),
          value: formatMeditationDurationParts(safeStatNum(stats.longestMeditationSession), language).compact,
          icon: '🏆',
        },
        { label: isHant ? '打坐天數' : isZh ? '打坐天数' : tx(language, 'Days'), value: `${safeStatNum(stats.totalMeditationDays)}`, icon: '📅' },
        { label: isZh ? '功德值' : tx(language, 'Merit'), value: `${safeStatNum(stats.totalMerit)}`, icon: '✨' },
      ]
    : [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      scrollEnabled={!isScrubbingCurve}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: vs(16),
          paddingBottom: insets.bottom + vs(28),
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
          maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
        },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.card}
        />
      }
    >
      <View style={styles.profileHeader}>
        <View style={[styles.avatarCircle, { backgroundColor: avatarVisual.bgColor }]}>
          <Text style={[styles.avatarText, { color: avatarVisual.textColor }]}>
            {avatarVisual.initial}
          </Text>
          {isOnline && <View style={[styles.avatarOnlineDot, { borderColor: colors.background, backgroundColor: onlineDotColor }]} />}
        </View>
        <View style={styles.profileMeta}>
          <View style={styles.titleRow}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {displayName}
            </Text>
            {disambiguatorTag ? (
              <View style={[styles.tagPill, { backgroundColor: colors.backgroundSecondary }]}>
                <Text style={[styles.tagPillText, { color: colors.textSecondary }]}>
                  {disambiguatorTag}
                </Text>
              </View>
            ) : null}
          </View>
          {(medStageBadge || isOnline) && (
            <View style={styles.badgesRow}>
              {medStageBadge && (
                <View style={[styles.stagePill, { backgroundColor: safeHexAlpha(primaryHex, '16'), borderColor: safeHexAlpha(primaryHex, '44') }]}>
                  <Text style={[styles.stagePillText, { color: colors.primary }]}>
                    🪷 {medStageBadge}
                  </Text>
                </View>
              )}
              {isOnline && (
                <View style={[styles.onlinePill, { backgroundColor: onlinePillBg }]}>
                  <Text style={[styles.onlinePillText, { color: onlineDotColor }]}>{liveActivityLabel}</Text>
                </View>
              )}
            </View>
          )}
          <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            {stats?.practitionerTag || sinceText
              ? [
                  stats?.practitionerTag,
                  sinceText ? `${isHant ? '啟程' : isZh ? '始于' : tx(language, 'Since')} ${sinceText}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : t.friendStats}
          </Text>
        </View>
      </View>

      <View
        style={
          rl.isDualColumn
            ? { flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }
            : undefined
        }
      >
        <View style={rl.isDualColumn ? { flex: 1, minWidth: 0 } : undefined}>
          {stats ? (
            <View style={styles.statsGrid}>
              {statItems.map((item) => (
                <Card key={item.label} variant="compact" style={styles.statCard}>
                  <Text style={styles.statIcon}>{item.icon}</Text>
                  <Text style={[styles.statValue, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>{item.value}</Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {item.label}
                  </Text>
                </Card>
              ))}
            </View>
          ) : isLoadingRemote ? (
            <Card variant="compact">
              <ActivityIndicator
                size="small"
                color={colors.primary}
                accessibilityLabel={isHant ? '修行曲線同步中...' : isZh ? '修行曲线同步中...' : tx(language, 'Syncing practice curve...')}
                style={{ paddingVertical: vs(20) }}
              />
            </Card>
          ) : (
            <Card variant="compact">
              <Text style={[styles.noStats, { color: colors.textSecondary }]}>
                {isHant ? '對方未分享修行數據或目前不在線' : isZh ? '对方未分享修行数据或当前不在线' : tx(language, 'Stats not available (user offline or not sharing)')}
              </Text>
            </Card>
          )}

          <TouchableOpacity
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel={
              alreadyEncouragedToday
                ? isHant
                  ? '✨ 已隨喜致意'
                  : isZh
                  ? '✨ 已随喜致意'
                  : tx(language, 'Cheered')
                : isHant
                ? '鼓勵好友堅持今日修行'
                : isZh
                ? '鼓励好友坚持今日修行'
                : tx(language, 'Encourage today')
            }
            accessibilityState={{ disabled: alreadyEncouragedToday }}
            disabled={alreadyEncouragedToday}
            style={[
              styles.encourageBtn,
              { backgroundColor: alreadyEncouragedToday ? colors.divider : colors.primary },
            ]}
            onPress={handleEncourage}
          >
            <Text
              style={[
                styles.encourageBtnText,
                { color: alreadyEncouragedToday ? colors.textSecondary : '#fff' },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
            >
              {alreadyEncouragedToday
                ? isHant
                  ? '✨ 已隨喜致意'
                  : isZh
                  ? '✨ 已随喜致意'
                  : tx(language, 'Cheered')
                : isHant
                ? '🙏 鼓勵好友堅持今日修行'
                : isZh
                ? '🙏 鼓励好友坚持今日修行'
                : tx(language, 'Encourage today')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel={t.removeFriend}
            style={[styles.removeBtn, { borderColor: colors.error || '#f44336' }]}
            onPress={handleRemove}
          >
            <Text
              style={[styles.removeBtnText, { color: colors.error || '#f44336' }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
            >
              {t.removeFriend}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={rl.isDualColumn ? { flex: 1.15, minWidth: 0 } : undefined}>
          <PractitionerCurveChart
            entry={lbEntry}
            sharedStats={stats}
            compareStats={myCompareStats}
            isLoadingRemote={isLoadingRemote}
            onRetryRemote={canRetryRemote ? onRefresh : undefined}
            language={language}
            colors={colors}
            containerStyle={rl.isDualColumn ? styles.curveContainerDual : styles.curveContainer}
            onScrubChange={setIsScrubbingCurve}
          />
        </View>
      </View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: rs(16),
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: vs(18),
  },
  avatarCircle: {
    position: 'relative',
    width: rs(56),
    height: rs(56),
    borderRadius: rs(28),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: rs(14),
  },
  avatarOnlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: rs(13),
    height: rs(13),
    borderRadius: rs(6.5),
    backgroundColor: '#2E7D32',
    borderWidth: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(6),
    marginTop: vs(4),
    marginBottom: vs(4),
  },
  stagePill: {
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
    borderRadius: 999,
    borderWidth: 1,
  },
  stagePillText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  onlinePill: {
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
    borderRadius: 999,
    backgroundColor: '#2E7D321F',
  },
  onlinePillText: {
    fontSize: fs(11),
    fontWeight: '700',
    color: '#2E7D32',
  },
  avatarText: {
    fontSize: fs(24),
    fontWeight: '800',
  },
  profileMeta: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    marginBottom: vs(2),
  },
  title: {
    fontSize: fs(22),
    fontWeight: 'bold',
    flexShrink: 1,
  },
  tagPill: {
    borderRadius: rs(6),
    paddingHorizontal: rs(6),
    paddingVertical: vs(2),
  },
  tagPillText: {
    fontSize: fs(11),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  subtitle: {
    fontSize: fs(13),
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: vs(10),
  },
  statCard: {
    width: '31%',
    alignItems: 'center',
    paddingVertical: vs(12),
    paddingHorizontal: rs(6),
  },
  statIcon: {
    fontSize: fs(22),
    marginBottom: vs(4),
  },
  statValue: {
    fontSize: fs(17),
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: fs(11),
    marginTop: vs(2),
    textAlign: 'center',
  },
  noStats: {
    fontSize: fs(14),
    textAlign: 'center',
    paddingVertical: vs(20),
  },
  curveContainer: {
    marginTop: vs(14),
  },
  curveContainerDual: {
    marginTop: 0,
  },
  removeBtn: {
    marginTop: vs(16),
    borderWidth: 1,
    borderRadius: rs(12),
    paddingVertical: vs(14),
    alignItems: 'center',
  },
  removeBtnText: {
    fontSize: fs(16),
    fontWeight: '600',
  },
  encourageBtn: {
    marginTop: vs(22),
    borderRadius: rs(12),
    paddingVertical: vs(14),
    alignItems: 'center',
  },
  encourageBtnText: {
    color: '#fff',
    fontSize: fs(16),
    fontWeight: '700',
  },
});
