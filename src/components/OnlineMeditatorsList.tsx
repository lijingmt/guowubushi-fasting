import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Platform, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { Card } from './Card';
import { PractitionerCardModal } from './PractitionerCardModal';
import { rs, vs, fs } from '../theme/responsive';
import {
  getAvatarVisual,
  getUserHashTag,
  getUserShortTag,
  isPlaceholderNickname,
  normalizeNicknameForCompare,
  resolvePractitionerName,
  type LeaderboardDisplayRow,
} from '../utils/leaderboardDisplay';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import type { LeaderboardEntry, OnlineUser } from '../types';

const ACTIVITY_ICON: Record<OnlineUser['activity'], string> = {
  meditation: '🧘',
  fasting: '🌙',
  checkin: '✅',
};

export const OnlineMeditatorsList: React.FC = () => {
  const { colors, t, language, isDarkMode } = useApp();
  const { userId, friends, onlineUsers, getFriendStats, leaderboardData } = useSocial();
  const navigation = useNavigation<any>();

  const [selectedRow, setSelectedRow] = useState<LeaderboardDisplayRow | null>(null);
  const [cardVisible, setCardVisible] = useState(false);
  const [, setMinuteTick] = useState(0);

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

  useEffect(() => {
    if (resolvedRows.length === 0) return;
    const tid = setInterval(() => {
      setMinuteTick((n) => n + 1);
    }, 60000);
    return () => clearInterval(tid);
  }, [resolvedRows.length]);

  const handleSelectOnlineUser = useCallback(
    (item: (typeof resolvedRows)[number]) => {
      void Haptics.selectionAsync().catch(() => {});
      const medYearly = leaderboardData?.meditation?.yearly || [];
      const fastYearly = leaderboardData?.fasting?.yearly || [];
      const medIdx = medYearly.findIndex((e) => e.userId === item.user.id);
      const fastIdx = fastYearly.findIndex((e) => e.userId === item.user.id);

      const matchedEntry: LeaderboardEntry | undefined =
        medIdx >= 0 ? medYearly[medIdx] : fastIdx >= 0 ? fastYearly[fastIdx] : undefined;
      const resolvedRank = medIdx >= 0 ? medIdx + 1 : fastIdx >= 0 ? fastIdx + 1 : 0;

      const entry: LeaderboardEntry = matchedEntry || {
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

      if (item.user.id !== userId) {
        getFriendStats(item.user.id);
      }

      setSelectedRow({
        entry,
        rank: resolvedRank,
        baseName: item.baseName,
        disambiguator: item.disambiguator,
        isUnnamed: item.isUnnamed,
        avatarBg: item.visual.bgColor,
        avatarText: item.visual.textColor,
        avatarInitial: item.visual.initial,
      });
      setCardVisible(true);
    },
    [leaderboardData, userId, getFriendStats]
  );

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
        <FlatList
          data={resolvedRows}
          keyExtractor={(item) => item.user.id}
          removeClippedSubviews={Platform.OS === 'android'}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={`${item.baseName}${item.disambiguator ? ` ${item.disambiguator}` : ''}`}
              onPress={() => handleSelectOnlineUser(item)}
              style={styles.userRow}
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
                {item.disambiguator && (
                  <Text style={[styles.disambigTag, { color: colors.textSecondary }]}>
                    {item.disambiguator}
                  </Text>
                )}
              </View>
              <Text style={styles.activityEmoji}>
                {ACTIVITY_ICON[item.user.activity] || '🧘'}
              </Text>
              <Text style={[styles.elapsed, { color: colors.textSecondary }]}>
                {getElapsedTime(item.user.startedAt)}
              </Text>
              <Text style={[styles.curveHint, { color: colors.primary }]}>📈</Text>
            </TouchableOpacity>
          )}
          scrollEnabled={false}
        />
      )}

      <PractitionerCardModal
        visible={cardVisible}
        row={selectedRow}
        initialMetric={
          selectedRow?.entry.fastingDaysThisYear && !selectedRow?.entry.meditationMinutesThisYear
            ? 'fasting'
            : 'meditation'
        }
        isFriend={Boolean(selectedRow && friendIdSet.has(selectedRow.entry.userId))}
        onClose={() => setCardVisible(false)}
        onOpenFriendDetail={(uid, displayName) => {
          navigation.navigate('FriendDetail', { userId: uid, nickname: displayName });
        }}
      />
    </Card>
  );
};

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
  },
  activityEmoji: {
    fontSize: fs(12),
    marginRight: rs(5),
  },
  elapsed: {
    fontSize: fs(11),
    marginRight: rs(5),
    fontVariant: ['tabular-nums'],
  },
  curveHint: {
    fontSize: fs(11),
  },
});
