import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { rs, vs, fs } from '../theme/responsive';
import { getAvatarVisual, resolvePractitionerName } from '../utils/leaderboardDisplay';

interface Props {
  userId: string;
  nickname: string;
  disambiguator?: string | null;
  isOnlineOverride?: boolean;
  onPress?: () => void;
}

export const FriendListItem: React.FC<Props> = React.memo(({ userId, nickname, disambiguator, isOnlineOverride, onPress }) => {
  const { colors, t, language, isDarkMode } = useApp();
  const { onlineUsers } = useSocial();
  const isOnline =
    typeof isOnlineOverride === 'boolean'
      ? isOnlineOverride
      : onlineUsers.some((u) => u.id === userId);

  const displayName = resolvePractitionerName(nickname, userId, language);
  const fullDisplayName = disambiguator ? `${displayName} ${disambiguator}` : displayName;
  const visual = getAvatarVisual(userId, displayName);

  const handlePress = () => {
    Haptics.selectionAsync().catch(() => {});
    onPress?.();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityLabel={`${fullDisplayName}, ${isOnline ? t.onlineStatus : t.offlineStatus}`}
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={handlePress}
    >
      <View style={styles.avatarWrap}>
        <View style={[styles.avatar, { backgroundColor: visual.bgColor }]}>
          <Text style={[styles.avatarText, { color: visual.textColor }]}>
            {visual.initial}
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
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {fullDisplayName}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.status, { color: isOnline ? (isDarkMode ? '#4ADE80' : '#16A34A') : colors.textSecondary }]}
        >
          {isOnline ? t.onlineStatus : t.offlineStatus}
        </Text>
      </View>
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={[styles.curveHint, { color: colors.primary }]}
      >
        📈 ›
      </Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: vs(56),
    paddingVertical: vs(12),
    borderBottomWidth: 1,
  },
  avatarWrap: {
    position: 'relative',
    marginRight: rs(12),
    flexShrink: 0,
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
    minWidth: 0,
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
    flexShrink: 0,
  },
});
