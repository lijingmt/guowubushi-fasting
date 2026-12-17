import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  ScrollView,
  Platform,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { rs, vs, fs } from '../theme/responsive';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import { tx, txf } from '../i18n/uiPhrasebook';
import {
  getAvatarVisual,
  getUserShortTag,
  normalizeNicknameForCompare,
  resolvePractitionerName,
} from '../utils/leaderboardDisplay';

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

export const FriendsScreen: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { colors, t, language, isDarkMode, retentionState } = useApp();
  const onlineDotColor = isDarkMode ? '#4ADE80' : '#16A34A';
  const {
    isConnected,
    connect,
    userId,
    friends,
    friendRequests,
    sendFriendRequest,
    respondToFriendRequest,
    removeFriend,
    sendFriendEncouragement,
    onlineUsers,
    getFriendStats,
    buddyChallenges,
    startBuddyChallenge,
    lightBuddyLamp,
    giftRepairCard,
  } = useSocial();
  const isZh = isChineseLanguage(language);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const [addCode, setAddCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const today = getLocalDateString();
  const encouragedToday = retentionState.friendEncouragementsSent[today] || [];
  const canSendRequest = addCode.trim().length > 0;

  const friendNameCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of friends) {
      const resolved = resolvePractitionerName(f.nickname, f.userId, language);
      const key = normalizeNicknameForCompare(resolved);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [friends, language]);

  useEffect(
    () => () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    },
    []
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!isConnected) {
      connect();
    }
    friends.slice(0, 12).forEach((f) => {
      if (f.userId) getFriendStats(f.userId);
    });
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      setRefreshing(false);
    }, 700);
  }, [isConnected, connect, friends, getFriendStats]);

  const handleAddFriend = () => {
    const code = addCode.trim();
    if (!code) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (code === userId) {
      Alert.alert(t.error, (language === 'zh' || language === 'zh-Hant') ? '不能加自己为好友' : tx(language, "Cannot add yourself"));
      return;
    }
    if (friends.find((f) => f.userId === code)) {
      Alert.alert(t.error, (language === 'zh' || language === 'zh-Hant') ? '已经是好友了' : tx(language, "Already friends"));
      return;
    }
    sendFriendRequest(code);
    setAddCode('');
    Alert.alert(t.success, t.requestSent);
  };

  const handleAccept = (requestId: string, fromUserId: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    respondToFriendRequest(requestId, fromUserId, true);
  };

  const handleReject = (requestId: string, fromUserId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    respondToFriendRequest(requestId, fromUserId, false);
  };

  const handleRemoveFriend = (friendUserId: string, friendNickname: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      t.removeFriend,
      t.removeFriendConfirm,
      [
        { text: (language === 'zh' || language === 'zh-Hant') ? '取消' : tx(language, "Cancel"), style: 'cancel' },
        {
          text: (language === 'zh' || language === 'zh-Hant') ? '确定' : tx(language, "OK"),
          style: 'destructive',
          onPress: () => removeFriend(friendUserId),
        },
      ]
    );
  };

  const handleEncourage = async (friendUserId: string, friendNickname: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendFriendEncouragement(friendUserId, friendNickname, 'cheer');
    Alert.alert(
      t.success,
      (language === 'zh' || language === 'zh-Hant') ? `已鼓励 ${friendNickname || '好友'}，今日社交任务已记录。` : tx(language, "Encouragement sent.")
    );
  };

  const handleGiftRepairCard = async (friendUserId: string, friendNickname: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (retentionState.repairCards <= 0) {
      Alert.alert(
        isZh ? '护航补签卡不足' : tx(language, "No Repair Cards"),
        isZh ? '完成今日满星或里程碑即可获得护航补签卡。' : tx(language, "Earn repair cards from daily milestones first.")
      );
      return;
    }
    const ok = await giftRepairCard(friendUserId);
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        t.success,
        isZh ? `已向 ${friendNickname || '同修'} 赠送 1 张护航补签卡！` : txf(language, "Gifted 1 repair card to {0}!", friendNickname || 'Buddy')
      );
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: embedded ? vs(12) : vs(16),
          paddingBottom: insets.bottom + vs(24),
        },
      ]}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
      }
    >
      {!isConnected && (
        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={isZh ? '☁️ 共修云端连接中 · 点击重连' : tx(language, 'Offline · Tap to reconnect')}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            connect();
          }}
          style={[
            styles.offlineBanner,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.offlineBannerText, { color: colors.textSecondary }]}>
            {isZh ? '☁️ 共修云端连接中 · 点击重连' : tx(language, 'Offline · Tap to reconnect')}
          </Text>
        </TouchableOpacity>
      )}

      {/* My friend code */}
      <Card variant="compact">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.friendCode}</Text>
        <View style={styles.codeRow}>
          <Text selectable style={[styles.codeValue, { color: colors.primary }]}>{userId}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t.copyFriendCode}
            hitSlop={HIT_SLOP}
            style={[styles.copyBtn, { backgroundColor: copiedCode ? colors.success : colors.primary }]}
            onPress={async () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await Clipboard.setStringAsync(userId);
              setCopiedCode(true);
              if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
              copyTimerRef.current = setTimeout(() => {
                copyTimerRef.current = null;
                setCopiedCode(false);
              }, 2000);
            }}
          >
            <Text style={styles.copyBtnText}>
              {copiedCode ? (isZh ? '✓ 已复制' : tx(language, 'Copied!')) : t.copyFriendCode}
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Add friend */}
      <Card variant="compact" style={styles.sectionGap}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.addFriend}</Text>
        <View style={styles.addRow}>
          <TextInput
            style={[styles.addInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={addCode}
            onChangeText={setAddCode}
            placeholder={t.enterFriendCode}
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="send"
            onSubmitEditing={handleAddFriend}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t.sendRequest}
            accessibilityState={{ disabled: !canSendRequest }}
            disabled={!canSendRequest}
            hitSlop={HIT_SLOP}
            style={[styles.addBtn, { backgroundColor: colors.primary, opacity: canSendRequest ? 1 : 0.45 }]}
            onPress={handleAddFriend}
          >
            <Text style={styles.addBtnText}>{t.sendRequest}</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Pending friend requests */}
      {friendRequests.length > 0 && (
        <Card variant="compact" style={styles.sectionGap}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t.pendingRequests} ({friendRequests.length})
          </Text>
          {friendRequests.map((req) => (
            <View key={req.id} style={[styles.requestRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.requestName, { color: colors.text }]}>
                {resolvePractitionerName(req.fromNickname, req.fromUserId, language)}
              </Text>
              <View style={styles.requestActions}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.accept}
                  hitSlop={HIT_SLOP}
                  style={[styles.acceptBtn, { backgroundColor: '#4CAF50' }]}
                  onPress={() => handleAccept(req.id, req.fromUserId)}
                >
                  <Text style={styles.actionBtnText}>{t.accept}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.reject}
                  hitSlop={HIT_SLOP}
                  style={[styles.rejectBtn, { backgroundColor: colors.error || '#f44336' }]}
                  onPress={() => handleReject(req.id, req.fromUserId)}
                >
                  <Text style={styles.actionBtnText}>{t.reject}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </Card>
      )}

      {/* 7天/21天双人结伴挑战 */}
      <Card variant="compact" style={styles.sectionGap}>
        <View style={styles.buddyHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
            🏮 {isZh ? '双人结伴过午挑战' : tx(language, "7-Day / 21-Day Buddy Pact")}
          </Text>
          <Text style={[styles.buddyCardBadge, { color: colors.primary }]}>
            {isZh ? `护航卡 ${retentionState.repairCards} 张` : txf(language, "{0} Cards", retentionState.repairCards)}
          </Text>
        </View>
        {buddyChallenges.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textSecondary, paddingVertical: vs(10) }]}>
            {isZh
              ? '在下方好友列表中点击“7天结伴”，互相点亮今日过午心灯！'
              : tx(language, "Tap \"7d Pact\" on any friend below to co-light your daily fasting lamp!")}
          </Text>
        ) : (
          buddyChallenges.map((challenge) => {
            const partnerId = challenge.users.find((id) => id !== userId) || challenge.users[0];
            const rawPartnerName =
              challenge.nicknames?.[partnerId] || friends.find((f) => f.userId === partnerId)?.nickname;
            const partnerName = resolvePractitionerName(rawPartnerName, partnerId, language);
            const myDates = challenge.litDates?.[userId] || [];
            const partnerDates = challenge.litDates?.[partnerId] || [];
            const myLitToday = myDates.includes(today);
            const partnerLitToday = partnerDates.includes(today);
            return (
              <View key={challenge.id} style={[styles.buddyRow, { borderColor: colors.border, backgroundColor: colors.backgroundSecondary }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.friendName, { color: colors.text }]}>
                    {isZh ? `${challenge.durationDays}天过午搭子 · ${partnerName}` : txf(language, "{0}d Pact · {1}", challenge.durationDays, partnerName)}
                  </Text>
                  <Text style={[styles.friendStatus, { color: colors.textSecondary }]}>
                    {isZh
                      ? `你 ${myDates.length}/${challenge.durationDays} 天 ${myLitToday ? '🏮' : '·'} | 对方 ${partnerDates.length}/${challenge.durationDays} 天 ${partnerLitToday ? '🏮' : '·'}`
                      : txf(language, "You {0}/{1}d {2} | Partner {3}/{4}d {5}", myDates.length, challenge.durationDays, myLitToday ? '🏮' : '', partnerDates.length, challenge.durationDays, partnerLitToday ? '🏮' : '')}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    myLitToday
                      ? (isZh ? '已点灯' : tx(language, "Lit"))
                      : (isZh ? '点今日灯' : tx(language, "Light"))
                  }
                  accessibilityState={{ disabled: myLitToday }}
                  hitSlop={HIT_SLOP}
                  style={[styles.encourageBtn, { backgroundColor: myLitToday ? colors.divider : colors.primary }]}
                  disabled={myLitToday}
                  onPress={() => {
                    Haptics.selectionAsync();
                    lightBuddyLamp(partnerId, today);
                  }}
                >
                  <Text style={[styles.encourageBtnText, { color: myLitToday ? colors.textSecondary : '#fff' }]}>
                    {myLitToday ? (isZh ? '已点灯' : tx(language, "Lit")) : (isZh ? '点今日灯' : tx(language, "Light"))}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </Card>

      {/* Friends list */}
      <Card variant="compact" style={styles.sectionGap}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t.friendsTitle} ({friends.length})
        </Text>
        {friends.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {t.noFriends}
          </Text>
        ) : (
          friends.map((friend) => {
            const onlineUser = onlineUsers.find((u) => u.id === friend.userId) || null;
            const isOnline = Boolean(onlineUser);
            const liveStatusLabel = !onlineUser
              ? t.offlineStatus
              : onlineUser.activity === 'meditation'
              ? isZh
                ? '🧘 正在打坐'
                : `🧘 ${tx(language, 'Meditating now')}`
              : onlineUser.activity === 'fasting'
              ? isZh
                ? '🌙 正在过午'
                : `🌙 ${tx(language, 'Fasting now')}`
              : onlineUser.activity === 'checkin'
              ? isZh
                ? '✅ 刚刚打卡'
                : `✅ ${tx(language, 'Practicing now')}`
              : t.onlineStatus;
            const encouraged = encouragedToday.includes(friend.userId);
            const baseFriendName = resolvePractitionerName(friend.nickname, friend.userId, language);
            const isDupFriendName =
              (friendNameCounts.get(normalizeNicknameForCompare(baseFriendName)) || 0) > 1;
            const friendDisplayName = isDupFriendName
              ? `${baseFriendName} #${getUserShortTag(friend.userId)}`
              : baseFriendName;
            const visual = getAvatarVisual(friend.userId, baseFriendName);
            return (
              <View key={friend.userId} style={[styles.friendRow, { borderBottomColor: colors.border }]}>
                <View style={styles.friendTopRow}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={friendDisplayName}
                    style={styles.friendMain}
                    onPress={() => navigation.navigate('FriendDetail', { userId: friend.userId, nickname: friendDisplayName })}
                  >
                    <View style={[styles.avatar, { backgroundColor: visual.bgColor }]}>
                      <Text style={[styles.avatarText, { color: visual.textColor }]}>{visual.initial}</Text>
                      {isOnline && <View style={[styles.avatarOnlineDot, { borderColor: colors.card, backgroundColor: onlineDotColor }]} />}
                    </View>
                    <View style={styles.friendInfo}>
                      <Text style={[styles.friendName, { color: colors.text }]} numberOfLines={1}>
                        {friendDisplayName}
                      </Text>
                      <Text style={[styles.friendStatus, { color: isOnline ? onlineDotColor : colors.textSecondary }]}>
                        {liveStatusLabel}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? `移除 ${friendDisplayName}` : `Remove ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.removeMiniBtn, { borderColor: colors.border }]}
                    onPress={() => handleRemoveFriend(friend.userId, friendDisplayName)}
                  >
                    <Text style={[styles.removeMiniText, { color: colors.textSecondary }]}>
                      {isZh ? '移除' : tx(language, "Remove")}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.friendActions}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={encouraged ? tx(language, "Sent") : tx(language, "Cheer")}
                    accessibilityState={{ disabled: encouraged }}
                    hitSlop={HIT_SLOP}
                    style={[styles.encourageBtn, { backgroundColor: encouraged ? colors.divider : colors.primary }]}
                    onPress={() => handleEncourage(friend.userId, friendDisplayName)}
                    disabled={encouraged}
                  >
                    <Text style={[styles.encourageBtnText, { color: encouraged ? colors.textSecondary : '#fff' }]}>
                      {encouraged ? (isZh ? '已鼓励' : tx(language, "Sent")) : (isZh ? '鼓励' : tx(language, "Cheer"))}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? `与 ${friendDisplayName} 7天结伴` : `${tx(language, "7d Pact")} · ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.pactBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '12' }]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      startBuddyChallenge(friend.userId, friendDisplayName, 7);
                      Alert.alert(
                        t.success,
                        isZh ? `已和 ${friendDisplayName} 开启 7 天结伴过午挑战！` : tx(language, "Started 7-day buddy pact!")
                      );
                    }}
                  >
                    <Text style={[styles.removeMiniText, { color: colors.primary }]}>
                      {isZh ? '7天结伴' : tx(language, "7d Pact")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? `与 ${friendDisplayName} 21天结伴` : `${tx(language, "21d Pact")} · ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.pactBtn, { borderColor: colors.info, backgroundColor: colors.info + '12' }]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      startBuddyChallenge(friend.userId, friendDisplayName, 21);
                      Alert.alert(
                        t.success,
                        isZh ? `已和 ${friendDisplayName} 开启 21 天结伴修行挑战！` : tx(language, "Started 21-day buddy pact!")
                      );
                    }}
                  >
                    <Text style={[styles.removeMiniText, { color: colors.info }]}>
                      {isZh ? '21天结伴' : tx(language, "21d Pact")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? `向 ${friendDisplayName} 赠护航卡` : `${tx(language, "Gift Card")} · ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.pactBtn, { borderColor: colors.warning, backgroundColor: colors.warning + '12' }]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      void handleGiftRepairCard(friend.userId, friendDisplayName);
                    }}
                  >
                    <Text style={[styles.removeMiniText, { color: colors.warning }]}>
                      {isZh ? '赠护航卡' : tx(language, "Gift Card")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </Card>

      <View style={{ height: vs(40) }} />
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
  sectionGap: {
    marginTop: vs(12),
  },
  offlineBanner: {
    marginBottom: vs(12),
    paddingHorizontal: rs(12),
    paddingVertical: vs(9),
    borderRadius: rs(10),
    borderWidth: 1,
    alignItems: 'center',
  },
  offlineBannerText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: fs(16),
    fontWeight: '600',
    marginBottom: vs(8),
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeValue: {
    fontSize: fs(14),
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
  copyBtn: {
    borderRadius: rs(8),
    paddingHorizontal: rs(12),
    paddingVertical: vs(6),
    marginLeft: rs(8),
  },
  copyBtnText: {
    color: '#fff',
    fontSize: fs(12),
    fontWeight: '600',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(12),
    paddingVertical: vs(10),
    fontSize: fs(14),
    marginRight: rs(8),
  },
  addBtn: {
    borderRadius: rs(8),
    paddingHorizontal: rs(16),
    paddingVertical: vs(10),
  },
  addBtnText: {
    color: '#fff',
    fontSize: fs(14),
    fontWeight: '600',
  },
  requestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: vs(10),
    borderBottomWidth: 1,
  },
  requestName: {
    fontSize: fs(15),
    flex: 1,
  },
  requestActions: {
    flexDirection: 'row',
  },
  acceptBtn: {
    borderRadius: rs(6),
    paddingHorizontal: rs(12),
    paddingVertical: vs(6),
    marginRight: rs(8),
  },
  rejectBtn: {
    borderRadius: rs(6),
    paddingHorizontal: rs(12),
    paddingVertical: vs(6),
  },
  actionBtnText: {
    color: '#fff',
    fontSize: fs(12),
    fontWeight: '600',
  },
  emptyText: {
    fontSize: fs(14),
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: vs(16),
  },
  friendRow: {
    paddingVertical: vs(12),
    borderBottomWidth: 1,
    gap: vs(10),
  },
  friendTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  friendMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  avatar: {
    position: 'relative',
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: rs(10),
  },
  avatarOnlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    backgroundColor: '#2E7D32',
    borderWidth: 1.5,
  },
  avatarText: {
    color: '#fff',
    fontSize: fs(16),
    fontWeight: '700',
  },
  friendInfo: {
    flex: 1,
    minWidth: 0,
  },
  friendName: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  friendStatus: {
    fontSize: fs(12),
    marginTop: vs(2),
  },
  friendActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: rs(8),
  },
  encourageBtn: {
    borderRadius: rs(8),
    paddingHorizontal: rs(12),
    paddingVertical: vs(7),
  },
  encourageBtnText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  pactBtn: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
  },
  removeMiniBtn: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(9),
    paddingVertical: vs(5),
  },
  removeMiniText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  buddyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(8),
  },
  buddyCardBadge: {
    fontSize: fs(12),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  buddyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: rs(12),
    padding: rs(10),
    marginTop: vs(8),
    gap: rs(8),
  },
});
