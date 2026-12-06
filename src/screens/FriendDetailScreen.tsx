import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { rs, vs, fs } from '../theme/responsive';
import { tx } from '../i18n/uiPhrasebook';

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

  const stats = friendStatsMap[friendId] || null;

  useEffect(() => {
    getFriendStats(friendId);
  }, [friendId, getFriendStats]);

  const handleRemove = () => {
    Alert.alert(
      t.removeFriend,
      t.removeFriendConfirm,
      [
        { text: (language === 'zh' || language === 'zh-Hant') ? '取消' : tx(language, "Cancel"), style: 'cancel' },
        {
          text: (language === 'zh' || language === 'zh-Hant') ? '确定' : tx(language, "OK"),
          style: 'destructive',
          onPress: () => {
            removeFriend(friendId);
          },
        },
      ]
    );
  };

  const handleEncourage = async () => {
    await sendFriendEncouragement(friendId, nickname, 'cheer');
    Alert.alert(
      (language === 'zh' || language === 'zh-Hant') ? '已鼓励' : tx(language, "Sent"),
      (language === 'zh' || language === 'zh-Hant') ? '今日社交任务已记录。' : tx(language, "Daily social task recorded.")
    );
  };

  const statItems = stats ? [
    { label: (language === 'zh' || language === 'zh-Hant') ? '连胜天数' : tx(language, "Streak"), value: `${stats.streak}`, icon: '🔥' },
    { label: (language === 'zh' || language === 'zh-Hant') ? '总打坐时长' : tx(language, "Total Time"), value: `${stats.totalMeditationMinutes}min`, icon: '⏱️' },
    { label: (language === 'zh' || language === 'zh-Hant') ? '打坐次数' : tx(language, "Sessions"), value: `${stats.meditationSessionCount}`, icon: '🧘' },
    { label: (language === 'zh' || language === 'zh-Hant') ? '最长单次' : tx(language, "Longest"), value: `${stats.longestMeditationSession}min`, icon: '🏆' },
    { label: (language === 'zh' || language === 'zh-Hant') ? '打坐天数' : tx(language, "Days"), value: `${stats.totalMeditationDays}`, icon: '📅' },
    { label: (language === 'zh' || language === 'zh-Hant') ? '功德值' : tx(language, "Merit"), value: `${stats.totalMerit}`, icon: '✨' },
  ] : [];

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={[styles.content, { paddingTop: insets.top + vs(20) }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        {nickname || t.anonymous}
      </Text>

      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {t.friendStats}
      </Text>

      {stats ? (
        <View style={styles.statsGrid}>
          {statItems.map((item) => (
            <Card key={item.label} variant="compact" style={styles.statCard}>
              <Text style={styles.statIcon}>{item.icon}</Text>
              <Text style={[styles.statValue, { color: colors.primary }]}>{item.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{item.label}</Text>
            </Card>
          ))}
        </View>
      ) : (
        <Card variant="compact">
          <Text style={[styles.noStats, { color: colors.textSecondary }]}>
            {(language === 'zh' || language === 'zh-Hant') ? '对方未分享修行数据或当前不在线' : tx(language, "Stats not available (user offline or not sharing)")}
          </Text>
        </Card>
      )}

      <TouchableOpacity
        style={[styles.encourageBtn, { backgroundColor: colors.primary }]}
        onPress={handleEncourage}
      >
        <Text style={styles.encourageBtnText}>
          {(language === 'zh' || language === 'zh-Hant') ? '鼓励好友坚持今日修行' : tx(language, "Encourage today")}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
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
  title: {
    fontSize: fs(24),
    fontWeight: 'bold',
    marginBottom: vs(4),
  },
  subtitle: {
    fontSize: fs(14),
    marginBottom: vs(16),
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(10),
  },
  statCard: {
    width: (rs(320) - rs(42)) / 3,
    alignItems: 'center',
    paddingVertical: vs(12),
  },
  statIcon: {
    fontSize: fs(24),
    marginBottom: vs(4),
  },
  statValue: {
    fontSize: fs(18),
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: fs(11),
    marginTop: vs(2),
  },
  noStats: {
    fontSize: fs(14),
    textAlign: 'center',
    paddingVertical: vs(20),
  },
  removeBtn: {
    marginTop: vs(24),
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
    marginTop: vs(24),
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
