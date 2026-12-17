import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { AppNavigationProp } from '../navigation/types';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { Card } from './Card';
import { PractitionerCardModal } from './PractitionerCardModal';
import { safeHexAlpha } from '../theme/colors';
import { rs, vs, fs } from '../theme/responsive';
import {
  getAdjacentPractitionerPrefetchIds,
  getAvatarVisual,
  getUserHashTag,
  getUserShortTag,
  isPlaceholderNickname,
  normalizeNicknameForCompare,
  resolvePractitionerName,
  type LeaderboardDisplayRow,
} from '../utils/leaderboardDisplay';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import { tx } from '../i18n/uiPhrasebook';
import type { LeaderboardEntry, OnlineUser } from '../types';

const ONLINE_VISIBLE_LIMIT = 20;

const ACTIVITY_ICON: Record<OnlineUser['activity'], string> = {
  meditation: '🧘',
  fasting: '🌙',
  checkin: '✅',
};

export const OnlineMeditatorsList: React.FC = React.memo(() => {
  const { colors, t, language, isDarkMode } = useApp();
  const {
    userId,
    isConnected,
    friends,
    onlineUsers,
    getFriendStats,
    friendStatsMap,
    statsNotFoundMap,
    leaderboardData,
  } = useSocial();
  const navigation = useNavigation<AppNavigationProp>();

  const [selectedRow, setSelectedRow] = useState<LeaderboardDisplayRow | null>(null);
  const [cardVisible, setCardVisible] = useState(false);
  const [sentRequestIds, setSentRequestIds] = useState<Record<string, boolean>>(() => Object.create(null));
  const [showAllOnline, setShowAllOnline] = useState(false);
  const [, setMinuteTick] = useState(0);
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors?.primary || '')
    ? colors.primary
    : '#2D6A4F';
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');

  const friendIdSet = useMemo(() => new Set(friends.map((f) => f.userId)), [friends]);

  const resolvedRows = useMemo(() => {
    const seenIds = new Set<string>();
    const deduped = onlineUsers.filter((u) => {
      if (!u?.id || seenIds.has(u.id)) return false;
      seenIds.add(u.id);
      return true;
    });

    const baseList = deduped.map((user) => {
      const isUnnamed = isPlaceholderNickname(user.nickname);
      const baseName = resolvePractitionerName(user.nickname, user.id, language);
      return { user, baseName, isUnnamed };
    });

    const counts = new Map<string, number>();
    const tagCounts = new Map<string, number>();
    for (const item of baseList) {
      const key = normalizeNicknameForCompare(item.baseName);
      counts.set(key, (counts.get(key) || 0) + 1);
      const shortTag = getUserShortTag(item.user.id);
      const tagKey = `${key}::${shortTag}`;
      tagCounts.set(tagKey, (tagCounts.get(tagKey) || 0) + 1);
    }

    const assignedDisambiguators = new Set<string>();
    return baseList.map(({ user, baseName, isUnnamed }, idx) => {
      const key = normalizeNicknameForCompare(baseName);
      const isDup = (counts.get(key) || 0) > 1;
      let disambiguator: string | null = null;
      if (isDup) {
        const shortTag = getUserShortTag(user.id);
        const hasTagCollision = (tagCounts.get(`${key}::${shortTag}`) || 0) > 1;
        const hashTag = getUserHashTag(user.id);
        let candidate = hasTagCollision ? `#${hashTag}` : `#${shortTag}`;
        if (assignedDisambiguators.has(`${key}::${candidate}`)) {
          candidate = `#${hashTag}-${idx + 1}`;
        }
        assignedDisambiguators.add(`${key}::${candidate}`);
        disambiguator = candidate;
      }
      const visual = getAvatarVisual(user.id, baseName);
      return { user, baseName, isUnnamed, disambiguator, visual };
    });
  }, [onlineUsers, language]);

  useForegroundInterval(
    () => {
      setMinuteTick((n) => n + 1);
    },
    60000,
    resolvedRows.length > 0
  );

  const displayedOnlineRows = useMemo(
    () => (showAllOnline ? resolvedRows : resolvedRows.slice(0, ONLINE_VISIBLE_LIMIT)),
    [showAllOnline, resolvedRows]
  );

  const { medYearlyMap, fastYearlyMap } = useMemo(() => {
    const medPools = [
      leaderboardData?.meditation?.yearly || [],
      leaderboardData?.meditation?.monthly || [],
      leaderboardData?.meditation?.weekly || [],
    ];
    const fastPools = [
      leaderboardData?.fasting?.yearly || [],
      leaderboardData?.fasting?.monthly || [],
      leaderboardData?.fasting?.weekly || [],
    ];
    const medMap = new Map<string, { entry: LeaderboardEntry; rank: number }>();
    const fastMap = new Map<string, { entry: LeaderboardEntry; rank: number }>();
    for (const pool of medPools) {
      pool.forEach((e, idx) => {
        if (e?.userId && !medMap.has(e.userId)) {
          medMap.set(e.userId, { entry: e, rank: idx + 1 });
        }
      });
    }
    for (const pool of fastPools) {
      pool.forEach((e, idx) => {
        if (e?.userId && !fastMap.has(e.userId)) {
          fastMap.set(e.userId, { entry: e, rank: idx + 1 });
        }
      });
    }
    return { medYearlyMap: medMap, fastYearlyMap: fastMap };
  }, [leaderboardData]);

  const cardRows = useMemo<LeaderboardDisplayRow[]>(
    () =>
      resolvedRows.map((item) => {
        const medMatch = medYearlyMap.get(item.user.id);
        const fastMatch = fastYearlyMap.get(item.user.id);
        const matched = medMatch || fastMatch;
        const entry: LeaderboardEntry = matched?.entry || {
          userId: item.user.id,
          nickname: (item.user.nickname || '').trim(),
          lastUpdate: item.user.startedAt || Date.now(),
          currentStreak: 0,
          fastingDaysThisWeek: 0,
          fastingDaysThisMonth: 0,
          fastingDaysThisYear: 0,
          meditationMinutesThisWeek: 0,
          meditationMinutesThisMonth: 0,
          meditationMinutesThisYear: 0,
          meditationDaysThisMonth: 0,
          meditationDaysThisYear: 0,
          sessionCountThisWeek: 0,
        };
        return {
          entry,
          rank: matched?.rank || 0,
          baseName: item.baseName,
          disambiguator: item.disambiguator,
          isUnnamed: item.isUnnamed,
          avatarBg: item.visual.bgColor,
          avatarText: item.visual.textColor,
          avatarInitial: item.visual.initial,
        };
      }),
    [resolvedRows, medYearlyMap, fastYearlyMap]
  );

  const prefetchNeighborCurves = useCallback(
    (centerIdx: number) => {
      if (!isConnected) return;
      const uids = getAdjacentPractitionerPrefetchIds(
        cardRows,
        centerIdx,
        userId,
        friendStatsMap,
        statsNotFoundMap
      );
      for (const uid of uids) {
        getFriendStats(uid);
      }
    },
    [cardRows, userId, isConnected, friendStatsMap, statsNotFoundMap, getFriendStats]
  );

  const selectedCardIndex = useMemo(
    () =>
      selectedRow
        ? cardRows.findIndex((r) => r.entry.userId === selectedRow.entry.userId)
        : -1,
    [selectedRow, cardRows]
  );

  const activeSelectedRow =
    selectedCardIndex >= 0 ? cardRows[selectedCardIndex] : selectedRow;

  const selectedOnlineActivity = useMemo(
    () =>
      activeSelectedRow
        ? resolvedRows.find((r) => r.user.id === activeSelectedRow.entry.userId)?.user.activity
        : undefined,
    [activeSelectedRow, resolvedRows]
  );

  const handleSelectOnlineUser = useCallback(
    (idx: number) => {
      const row = cardRows[idx];
      if (!row) return;
      void Haptics.selectionAsync().catch(() => {});
      const targetUid = row.entry.userId;
      const hasStats =
        Object.prototype.hasOwnProperty.call(friendStatsMap, targetUid) &&
        Boolean(friendStatsMap[targetUid]);
      const isNotFound =
        Object.prototype.hasOwnProperty.call(statsNotFoundMap, targetUid) &&
        Boolean(statsNotFoundMap[targetUid]);
      if (isConnected && targetUid && targetUid !== userId && !hasStats && !isNotFound) {
        getFriendStats(targetUid);
      }
      setSelectedRow(row);
      setCardVisible(true);
      prefetchNeighborCurves(idx);
    },
    [cardRows, userId, isConnected, friendStatsMap, statsNotFoundMap, getFriendStats, prefetchNeighborCurves]
  );

  const handleStepCard = useCallback(
    (delta: -1 | 1) => {
      if (selectedCardIndex < 0) return;
      const nextIdx = selectedCardIndex + delta;
      if (nextIdx < 0 || nextIdx >= cardRows.length) return;
      const nextRow = cardRows[nextIdx];
      setSelectedRow(nextRow);
      const nextUid = nextRow.entry.userId;
      const hasStats =
        Object.prototype.hasOwnProperty.call(friendStatsMap, nextUid) &&
        Boolean(friendStatsMap[nextUid]);
      const isNotFound =
        Object.prototype.hasOwnProperty.call(statsNotFoundMap, nextUid) &&
        Boolean(statsNotFoundMap[nextUid]);
      if (isConnected && nextUid && nextUid !== userId && !hasStats && !isNotFound) {
        getFriendStats(nextUid);
      }
      prefetchNeighborCurves(nextIdx);
    },
    [selectedCardIndex, cardRows, userId, isConnected, friendStatsMap, statsNotFoundMap, getFriendStats, prefetchNeighborCurves]
  );

  const handlePrevCard = useCallback(() => handleStepCard(-1), [handleStepCard]);
  const handleNextCard = useCallback(() => handleStepCard(1), [handleStepCard]);
  const handleCloseCard = useCallback(() => setCardVisible(false), []);
  const handleOpenFriendDetail = useCallback(
    (uid: string, displayName: string) => {
      navigation.navigate('FriendDetail', { userId: uid, nickname: displayName });
    },
    [navigation]
  );
  const handleFriendRequestSent = useCallback((uid: string) => {
    setSentRequestIds((prev) => Object.assign(Object.create(null), prev, { [uid]: true }));
  }, []);

  const getElapsedTime = (startedAt: number) => {
    if (!Number.isFinite(startedAt) || startedAt <= 0) {
      return `<${formatMeditationDurationParts(1, language).compact}`;
    }
    const minutes = Math.max(0, Math.floor((Date.now() - startedAt) / 60000));
    if (minutes < 1) return `<${formatMeditationDurationParts(1, language).compact}`;
    return formatMeditationDurationParts(minutes, language).compact;
  };

  return (
    <Card variant="compact">
      <Text accessibilityRole="header" style={[styles.header, { color: colors.text }]}>
        🧘 {resolvedRows.length} {t.meditatingNow}
      </Text>
      {resolvedRows.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          {t.noOnlineUsers}
        </Text>
      ) : (
        <View>
          {displayedOnlineRows.map((item, idx) => {
            const isMe = Boolean(userId && item.user.id === userId);
            return (
              <TouchableOpacity
                key={item.user.id}
                activeOpacity={0.78}
                accessibilityRole="button"
                accessibilityLabel={`${item.baseName}${item.disambiguator ? ` ${item.disambiguator}` : ''}${isMe ? ` (${t.you})` : ''}`}
                onPress={() => handleSelectOnlineUser(idx)}
                style={[
                  styles.userRow,
                  isMe && {
                    backgroundColor: safeHexAlpha(primaryHex, isDarkMode ? '29' : '14'),
                    borderRadius: rs(8),
                    paddingHorizontal: rs(6),
                    marginHorizontal: -rs(6),
                  },
                ]}
              >
                <View style={styles.avatarWrap}>
                  <View style={[styles.avatarBadge, { backgroundColor: item.visual.bgColor }]}>
                    <Text style={[styles.avatarInitial, { color: item.visual.textColor }]}>
                      {item.visual.initial}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.onlineDot,
                      {
                        backgroundColor: isDarkMode ? '#4ADE80' : '#22C55E',
                        borderColor: colors.card,
                      },
                    ]}
                  />
                </View>
                <View style={styles.userNameWrap}>
                  <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                    {item.baseName}
                  </Text>
                  {isMe && (
                    <View
                      style={[
                        styles.mePill,
                        { backgroundColor: safeHexAlpha(primaryHex, isDarkMode ? '40' : '24') },
                      ]}
                    >
                      <Text style={[styles.mePillText, { color: primaryHex }]}>{t.you}</Text>
                    </View>
                  )}
                  {item.disambiguator && (
                    <Text numberOfLines={1} style={[styles.disambigTag, { color: colors.textSecondary }]}>
                      {item.disambiguator}
                    </Text>
                  )}
                </View>
                <Text style={styles.activityEmoji}>
                  {Object.prototype.hasOwnProperty.call(ACTIVITY_ICON, item.user.activity)
                    ? ACTIVITY_ICON[item.user.activity]
                    : '🧘'}
                </Text>
                <Text numberOfLines={1} style={[styles.elapsed, { color: colors.textSecondary }]}>
                  {getElapsedTime(item.user.startedAt)}
                </Text>
                <Text style={[styles.curveHint, { color: colors.primary }]}>📈</Text>
              </TouchableOpacity>
            );
          })}
          {!showAllOnline && resolvedRows.length > ONLINE_VISIBLE_LIMIT && (() => {
            const showAllLabel = `${isHant ? '顯示全部' : isZh ? '显示全部' : tx(language, 'Show All')} (${resolvedRows.length})`;
            return (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={showAllLabel}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowAllOnline(true);
                }}
                style={[
                  styles.showAllBtn,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.backgroundSecondary,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.showAllText, { color: colors.primary }]}
                >
                  {showAllLabel}
                </Text>
              </TouchableOpacity>
            );
          })()}
        </View>
      )}

      <PractitionerCardModal
        visible={cardVisible}
        row={activeSelectedRow}
        initialMetric={
          selectedOnlineActivity === 'fasting'
            ? 'fasting'
            : selectedOnlineActivity === 'meditation'
            ? 'meditation'
            : activeSelectedRow?.entry.fastingDaysThisYear && !activeSelectedRow?.entry.meditationMinutesThisYear
            ? 'fasting'
            : 'meditation'
        }
        isFriend={Boolean(activeSelectedRow && friendIdSet.has(activeSelectedRow.entry.userId))}
        isRequestSent={Boolean(activeSelectedRow && sentRequestIds[activeSelectedRow.entry.userId])}
        hasPrev={selectedCardIndex > 0}
        hasNext={selectedCardIndex >= 0 && selectedCardIndex < cardRows.length - 1}
        positionLabel={
          selectedCardIndex >= 0 && cardRows.length > 1
            ? `${selectedCardIndex + 1}/${cardRows.length}`
            : undefined
        }
        onPrev={handlePrevCard}
        onNext={handleNextCard}
        onClose={handleCloseCard}
        onOpenFriendDetail={handleOpenFriendDetail}
        onFriendRequestSent={handleFriendRequestSent}
      />
    </Card>
  );
});

const styles = StyleSheet.create({
  header: {
    fontSize: fs(14),
    fontWeight: '600',
    marginBottom: vs(8),
    fontVariant: ['tabular-nums'],
  },
  emptyText: {
    fontSize: fs(12),
    fontStyle: 'italic',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: vs(6),
  },
  avatarWrap: {
    position: 'relative',
    marginRight: rs(8),
    flexShrink: 0,
  },
  avatarBadge: {
    width: rs(26),
    height: rs(26),
    borderRadius: rs(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
  },
  avatarInitial: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  userNameWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: rs(6),
  },
  userName: {
    fontSize: fs(13),
    flexShrink: 1,
  },
  disambigTag: {
    fontSize: fs(10),
    fontWeight: '600',
    marginLeft: rs(5),
    flexShrink: 0,
  },
  activityEmoji: {
    fontSize: fs(12),
    marginRight: rs(5),
    flexShrink: 0,
  },
  elapsed: {
    fontSize: fs(11),
    marginRight: rs(5),
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  curveHint: {
    fontSize: fs(11),
    flexShrink: 0,
  },
  showAllBtn: {
    marginTop: vs(8),
    paddingVertical: vs(7),
    paddingHorizontal: rs(12),
    borderRadius: rs(10),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showAllText: {
    fontSize: fs(12),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  mePill: {
    marginLeft: rs(5),
    paddingHorizontal: rs(5),
    paddingVertical: vs(1),
    borderRadius: rs(6),
    flexShrink: 0,
  },
  mePillText: {
    fontSize: fs(10),
    fontWeight: '700',
  },
});
