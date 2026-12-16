import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Platform } from 'react-native';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { Card } from './Card';
import { rs, vs, fs } from '../theme/responsive';
import {
  getAvatarVisual,
  getDeterministicCallsign,
  getUserShortTag,
} from '../utils/leaderboardDisplay';

export const OnlineMeditatorsList: React.FC = () => {
  const { colors, t, language } = useApp();
  const { onlineUsers } = useSocial();

  const resolvedRows = useMemo(() => {
    const seenIds = new Set<string>();
    const deduped = onlineUsers.filter((u) => {
      if (!u?.id || seenIds.has(u.id)) return false;
      seenIds.add(u.id);
      return true;
    });

    const baseList = deduped.map((user) => {
      const custom = (user.nickname || '').trim();
      const baseName = custom || getDeterministicCallsign(user.id, language);
      return { user, baseName };
    });

    const counts = new Map<string, number>();
    for (const item of baseList) {
      const key = item.baseName.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }

    return baseList.map(({ user, baseName }) => {
      const isDup = (counts.get(baseName.toLowerCase()) || 0) > 1;
      const disambiguator = isDup ? `#${getUserShortTag(user.id)}` : null;
      const visual = getAvatarVisual(user.id, baseName);
      return { user, baseName, disambiguator, visual };
    });
  }, [onlineUsers, language]);

  const getElapsedTime = (startedAt: number) => {
    const minutes = Math.max(0, Math.floor((Date.now() - startedAt) / 60000));
    if (minutes < 1) return '< 1m';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h${minutes % 60}m`;
  };

  return (
    <Card variant="compact">
      <Text style={[styles.header, { color: colors.text }]}>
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
            <View style={styles.userRow}>
              <View style={[styles.avatarBadge, { backgroundColor: item.visual.bgColor }]}>
                <Text style={[styles.avatarInitial, { color: item.visual.textColor }]}>
                  {item.visual.initial}
                </Text>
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
              <Text style={[styles.elapsed, { color: colors.textSecondary }]}>
                {getElapsedTime(item.user.startedAt)}
              </Text>
            </View>
          )}
          scrollEnabled={false}
        />
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  header: {
    fontSize: fs(14),
    fontWeight: '600',
    marginBottom: vs(8),
  },
  emptyText: {
    fontSize: fs(12),
    fontStyle: 'italic',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: vs(5),
  },
  avatarBadge: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: rs(8),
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
  elapsed: {
    fontSize: fs(11),
  },
});
