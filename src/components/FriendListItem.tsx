import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { rs, vs, fs } from '../theme/responsive';
import { getAvatarVisual, getDeterministicCallsign } from '../utils/leaderboardDisplay';

interface Props {
  userId: string;
  nickname: string;
  onPress?: () => void;
}

export const FriendListItem: React.FC<Props> = ({ userId, nickname, onPress }) => {
  const { colors, t, language } = useApp();
  const { onlineUsers } = useSocial();
  const isOnline = onlineUsers.some((u) => u.id === userId);

  const displayName = (nickname || '').trim() || getDeterministicCallsign(userId, language);
  const visual = getAvatarVisual(userId, displayName);

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress?.();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityLabel={`${displayName}, ${isOnline ? t.onlineStatus : t.offlineStatus}`}
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={handlePress}
    >
      <View style={styles.avatarWrap}>
        <View style={[styles.avatar, { backgroundColor: visual.bgColor }]}>
          <Text style={[styles.avatarText, { color: visual.textColor }]}>
            {visual.initial}
          </Text>
        </View>
        {isOnline && <View style={[styles.onlineDot, { borderColor: colors.card }]} />}
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {displayName}
        </Text>
        <Text style={[styles.status, { color: isOnline ? '#16A34A' : colors.textSecondary }]}>
          {isOnline ? t.onlineStatus : t.offlineStatus}
        </Text>
      </View>
      <Text style={[styles.curveHint, { color: colors.primary }]}>📈 ›</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: vs(12),
    borderBottomWidth: 1,
  },
  avatarWrap: {
    position: 'relative',
    marginRight: rs(12),
  },
  avatar: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: rs(11),
    height: rs(11),
    borderRadius: rs(6),
    backgroundColor: '#22C55E',
    borderWidth: 2,
  },
  avatarText: {
    fontSize: fs(16),
    fontWeight: '700',
  },
  info: {
    flex: 1,
    marginRight: rs(8),
  },
  name: {
    fontSize: fs(16),
    fontWeight: '600',
  },
  status: {
    fontSize: fs(12),
    marginTop: vs(2),
  },
  curveHint: {
    fontSize: fs(13),
    fontWeight: '700',
  },
});
