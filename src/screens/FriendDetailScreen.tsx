import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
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
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { PractitionerCurveChart } from '../components/PractitionerCurveChart';
import { rs, vs, fs } from '../theme/responsive';
import { tx } from '../i18n/uiPhrasebook';
import { getAvatarVisual, resolvePractitionerName } from '../utils/leaderboardDisplay';

interface Props {
  route: {
    params: {
      userId: string;
      nickname: string;
    };
  };
}

export const FriendDetailScreen: React.FC<Props> = ({ route }) => {
  const { userId: friendId, nickname } = route.params;
  const { colors, t, language } = useApp();
  const { getFriendStats, friendStatsMap, removeFriend, sendFriendEncouragement } = useSocial();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [refreshing, setRefreshing] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    },
    []
  );

  const stats = friendStatsMap[friendId] || null;
  const displayName = resolvePractitionerName(nickname, friendId, language);
  const avatarVisual = getAvatarVisual(friendId, displayName);
  const isZh = language === 'zh' || language === 'zh-Hant';

  useEffect(() => {
    getFriendStats(friendId);
  }, [friendId, getFriendStats]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    getFriendStats(friendId);
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      setRefreshing(false);
    }, 700);
  }, [friendId, getFriendStats]);

  const handleRemove = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      t.removeFriend,
      t.removeFriendConfirm,
      [
        { text: isZh ? '取消' : tx(language, 'Cancel'), style: 'cancel' },
        {
          text: isZh ? '确定' : tx(language, 'OK'),
          style: 'destructive',
          onPress: () => {
            removeFriend(friendId);
            if (navigation.canGoBack()) {
              navigation.goBack();
            }
          },
        },
      ]
    );
  };

  const handleEncourage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendFriendEncouragement(friendId, displayName, 'cheer');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      isZh ? '已鼓励' : tx(language, 'Sent'),
      isZh ? '今日社交任务已记录。' : tx(language, 'Daily social task recorded.')
    );
  };

  const statItems = stats
    ? [
        { label: isZh ? '连胜天数' : tx(language, 'Streak'), value: `${stats.streak}`, icon: '🔥' },
        { label: isZh ? '总打坐时长' : tx(language, 'Total Time'), value: `${stats.totalMeditationMinutes}m`, icon: '⏱️' },
        { label: isZh ? '打坐次数' : tx(language, 'Sessions'), value: `${stats.meditationSessionCount}`, icon: '🧘' },
        { label: isZh ? '最长单次' : tx(language, 'Longest'), value: `${stats.longestMeditationSession}m`, icon: '🏆' },
        { label: isZh ? '打坐天数' : tx(language, 'Days'), value: `${stats.totalMeditationDays}`, icon: '📅' },
        { label: isZh ? '功德值' : tx(language, 'Merit'), value: `${stats.totalMerit}`, icon: '✨' },
      ]
    : [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: vs(16), paddingBottom: insets.bottom + vs(28) },
      ]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <View style={styles.profileHeader}>
        <View style={[styles.avatarCircle, { backgroundColor: avatarVisual.bgColor }]}>
          <Text style={[styles.avatarText, { color: avatarVisual.textColor }]}>
            {avatarVisual.initial}
          </Text>
        </View>
        <View style={styles.profileMeta}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t.friendStats}
          </Text>
        </View>
      </View>

      {stats ? (
        <View style={styles.statsGrid}>
          {statItems.map((item) => (
            <Card key={item.label} variant="compact" style={styles.statCard}>
              <Text style={styles.statIcon}>{item.icon}</Text>
              <Text style={[styles.statValue, { color: colors.primary }]}>{item.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.label}
              </Text>
            </Card>
          ))}
        </View>
      ) : (
        <Card variant="compact">
          <Text style={[styles.noStats, { color: colors.textSecondary }]}>
            {isZh ? '对方未分享修行数据或当前不在线' : tx(language, 'Stats not available (user offline or not sharing)')}
          </Text>
        </Card>
      )}

      <PractitionerCurveChart
        sharedStats={stats}
        language={language}
        colors={colors}
        containerStyle={styles.curveContainer}
      />

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={isZh ? '鼓励好友坚持今日修行' : tx(language, 'Encourage today')}
        style={[styles.encourageBtn, { backgroundColor: colors.primary }]}
        onPress={handleEncourage}
      >
        <Text style={styles.encourageBtnText}>
          {isZh ? '鼓励好友坚持今日修行' : tx(language, 'Encourage today')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t.removeFriend}
        style={[styles.removeBtn, { borderColor: colors.error || '#f44336' }]}
        onPress={handleRemove}
      >
        <Text style={[styles.removeBtnText, { color: colors.error || '#f44336' }]}>
          {t.removeFriend}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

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
    width: rs(56),
    height: rs(56),
    borderRadius: rs(28),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: rs(14),
  },
  avatarText: {
    fontSize: fs(24),
    fontWeight: '800',
  },
  profileMeta: {
    flex: 1,
  },
  title: {
    fontSize: fs(22),
    fontWeight: 'bold',
    marginBottom: vs(2),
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
