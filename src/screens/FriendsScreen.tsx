import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Platform,
  RefreshControl,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { AppNavigationProp } from '../navigation/types';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { Card } from '../components/Card';
import { safeHexAlpha } from '../theme/colors';
import { rs, vs, fs, useResponsiveLayout } from '../theme/responsive';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import { tx, txf } from '../i18n/uiPhrasebook';
import {
  getAvatarVisual,
  getBuddyLampButtonCopy,
  getUserHashTag,
  getUserShortTag,
  normalizeNicknameForCompare,
  resolvePractitionerName,
  stripInvisibleChars,
} from '../utils/leaderboardDisplay';

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

export const FriendsScreen: React.FC<{ embedded?: boolean }> = React.memo(({ embedded = false }) => {
  const rl = useResponsiveLayout();
  const { colors, t, language, isDarkMode, retentionState } = useApp();
  const onlineDotColor = isDarkMode ? '#4ADE80' : '#16A34A';
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#2D6A4F';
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
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<AppNavigationProp>();
  const buddyLampCopy = getBuddyLampButtonCopy(language);

  const [addCode, setAddCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const encouragingIdsRef = useRef<Set<string>>(new Set());
  const giftingRef = useRef(false);
  const [today, setToday] = useState(() => getLocalDateString());
  useForegroundInterval(() => {
    const current = getLocalDateString();
    setToday((prev) => (prev === current ? prev : current));
  }, 60000);
  const rawEncouragedToday =
    retentionState?.friendEncouragementsSent &&
    Object.prototype.hasOwnProperty.call(retentionState.friendEncouragementsSent, today)
      ? retentionState.friendEncouragementsSent[today]
      : undefined;
  const encouragedToday = Array.isArray(rawEncouragedToday) ? rawEncouragedToday : [];
  const normalizedAddCode = stripInvisibleChars(addCode).trim();
  const canSendRequest = normalizedAddCode.length > 0;

  const onlineUserById = useMemo(
    () => new Map((onlineUsers || []).filter((u) => u?.id).map((u) => [u.id, u])),
    [onlineUsers]
  );

  const requestDisplayMap = useMemo(() => {
    const resolved = friendRequests.map((req) => ({
      reqId: req.id,
      userId: req.fromUserId,
      baseName: resolvePractitionerName(req.fromNickname, req.fromUserId, language),
    }));
    const counts = new Map<string, number>();
    const tagCounts = new Map<string, number>();
    for (const item of resolved) {
      const key = normalizeNicknameForCompare(item.baseName);
      counts.set(key, (counts.get(key) || 0) + 1);
      const shortTag = getUserShortTag(item.userId);
      const tagKey = `${key}::${shortTag}`;
      tagCounts.set(tagKey, (tagCounts.get(tagKey) || 0) + 1);
    }
    const assignedDisambiguators = new Set<string>();
    const map = new Map<string, string>();
    resolved.forEach((item, idx) => {
      const key = normalizeNicknameForCompare(item.baseName);
      let displayName = item.baseName;
      if ((counts.get(key) || 0) > 1) {
        const shortTag = getUserShortTag(item.userId);
        const hasTagCollision = (tagCounts.get(`${key}::${shortTag}`) || 0) > 1;
        const hashTag = getUserHashTag(item.userId);
        let candidate = hasTagCollision ? `#${hashTag}` : `#${shortTag}`;
        if (assignedDisambiguators.has(`${key}::${candidate}`)) {
          candidate = `#${hashTag}-${idx + 1}`;
        }
        assignedDisambiguators.add(`${key}::${candidate}`);
        displayName = `${item.baseName} ${candidate}`;
      }
      map.set(item.reqId, displayName);
    });
    return map;
  }, [friendRequests, language]);

  const friendDisplayMap = useMemo(() => {
    const resolved = friends.map((f) => ({
      userId: f.userId,
      baseName: resolvePractitionerName(f.nickname, f.userId, language),
    }));
    const friendNameCounts = new Map<string, number>();
    const tagCounts = new Map<string, number>();
    for (const item of resolved) {
      const key = normalizeNicknameForCompare(item.baseName);
      friendNameCounts.set(key, (friendNameCounts.get(key) || 0) + 1);
      const shortTag = getUserShortTag(item.userId);
      const tagKey = `${key}::${shortTag}`;
      tagCounts.set(tagKey, (tagCounts.get(tagKey) || 0) + 1);
    }
    const assignedDisambiguators = new Set<string>();
    const map = new Map<string, { baseName: string; displayName: string; disambiguator?: string }>();
    resolved.forEach((item, idx) => {
      const key = normalizeNicknameForCompare(item.baseName);
      const isDup = (friendNameCounts.get(key) || 0) > 1;
      let displayName = item.baseName;
      let disambiguator: string | undefined;
      if (isDup) {
        const shortTag = getUserShortTag(item.userId);
        const hasTagCollision = (tagCounts.get(`${key}::${shortTag}`) || 0) > 1;
        const hashTag = getUserHashTag(item.userId);
        let candidate = hasTagCollision ? `#${hashTag}` : `#${shortTag}`;
        if (assignedDisambiguators.has(`${key}::${candidate}`)) {
          candidate = `#${hashTag}-${idx + 1}`;
        }
        assignedDisambiguators.add(`${key}::${candidate}`);
        disambiguator = candidate;
        displayName = `${item.baseName} ${candidate}`;
      }
      map.set(item.userId, { baseName: item.baseName, displayName, disambiguator });
    });
    return map;
  }, [friends, language]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!isConnected) {
      connect();
    }
    friends.slice(0, 12).forEach((f) => {
      if (f.userId) getFriendStats(f.userId);
    });
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }, 700);
  }, [isConnected, connect, friends, getFriendStats]);

  const handleAddFriend = () => {
    const code = normalizedAddCode;
    if (!code) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (code === userId) {
      Alert.alert(t.error, isHant ? '不能加自己為好友' : isZh ? '不能加自己为好友' : tx(language, "Cannot add yourself"));
      return;
    }
    if (friends.find((f) => f.userId === code)) {
      Alert.alert(t.error, isHant ? '已經是好友了' : isZh ? '已经是好友了' : tx(language, "Already friends"));
      return;
    }
    if (!isConnected) {
      connect();
      Alert.alert(
        t.error,
        isHant
          ? '目前離線，正在重連共修雲端，請稍後再試。'
          : isZh
          ? '当前离线，正在重连共修云端，请稍后再试。'
          : tx(language, "Offline · Tap to reconnect")
      );
      return;
    }
    void Promise.resolve(sendFriendRequest(code)).catch(() => {});
    setAddCode('');
    Alert.alert(t.success, t.requestSent);
  };

  const ensureConnectedOrAlert = (): boolean => {
    if (isConnected) return true;
    connect();
    Alert.alert(
      t.error,
      isHant
        ? '目前離線，正在重連共修雲端，請稍後再試。'
        : isZh
        ? '当前离线，正在重连共修云端，请稍后再试。'
        : tx(language, "Offline · Tap to reconnect")
    );
    return false;
  };

  const handleAccept = (requestId: string, fromUserId: string) => {
    if (!ensureConnectedOrAlert()) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    void Promise.resolve(respondToFriendRequest(requestId, fromUserId, true)).catch(() => {});
  };

  const handleReject = (requestId: string, fromUserId: string) => {
    if (!ensureConnectedOrAlert()) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    void Promise.resolve(respondToFriendRequest(requestId, fromUserId, false)).catch(() => {});
  };

  const handleRemoveFriend = (friendUserId: string, friendNickname: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Alert.alert(
      t.removeFriend,
      t.removeFriendConfirm,
      [
        { text: isZh ? '取消' : tx(language, "Cancel"), style: 'cancel' },
        {
          text: isHant ? '確定' : isZh ? '确定' : tx(language, "OK"),
          style: 'destructive',
          onPress: () => {
            void Promise.resolve(removeFriend(friendUserId)).catch(() => {});
          },
        },
      ]
    );
  };

  const handleEncourage = async (friendUserId: string, friendNickname: string) => {
    if (!friendUserId || encouragedToday.includes(friendUserId) || encouragingIdsRef.current.has(friendUserId)) {
      return;
    }
    if (!isConnected) {
      connect();
      Alert.alert(
        t.error,
        isHant
          ? '目前離線，正在重連共修雲端，請稍後再試。'
          : isZh
          ? '当前离线，正在重连共修云端，请稍后再试。'
          : tx(language, "Offline · Tap to reconnect")
      );
      return;
    }
    encouragingIdsRef.current.add(friendUserId);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const ok = await sendFriendEncouragement(friendUserId, friendNickname, 'cheer');
      if (!isMountedRef.current || !ok) return;
      Alert.alert(
        t.success,
        isHant
          ? `已鼓勵 ${friendNickname || '好友'}，今日社交任務已記錄。`
          : isZh
          ? `已鼓励 ${friendNickname || '好友'}，今日社交任务已记录。`
          : tx(language, "Encouragement sent.")
      );
    } catch {
      /* ignore transient errors */
    } finally {
      encouragingIdsRef.current.delete(friendUserId);
    }
  };

  const handleGiftRepairCard = async (friendUserId: string, friendNickname: string) => {
    if (!friendUserId || giftingRef.current) return;
    giftingRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      if (retentionState.repairCards <= 0) {
        Alert.alert(
          isHant ? '護航補簽卡不足' : isZh ? '护航补签卡不足' : tx(language, "No Repair Cards"),
          isHant
            ? '完成今日滿星或里程碑即可獲得護航補簽卡。'
            : isZh
            ? '完成今日满星或里程碑即可获得护航补签卡。'
            : tx(language, "Earn repair cards from daily milestones first.")
        );
        return;
      }
      if (!isConnected) {
        connect();
        Alert.alert(
          t.error,
          isHant
            ? '目前離線，正在重連共修雲端，請稍後再試。'
            : isZh
            ? '当前离线，正在重连共修云端，请稍后再试。'
            : tx(language, "Offline · Tap to reconnect")
        );
        return;
      }
      const ok = await giftRepairCard(friendUserId);
      if (!isMountedRef.current) return;
      if (ok) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        Alert.alert(
          t.success,
          isHant
            ? `已向 ${friendNickname || '同修'} 贈送 1 張護航補簽卡！`
            : isZh
            ? `已向 ${friendNickname || '同修'} 赠送 1 张护航补签卡！`
            : txf(language, "Gifted 1 repair card to {0}!", friendNickname || 'Buddy')
        );
      }
    } catch {
      /* ignore transient errors */
    } finally {
      giftingRef.current = false;
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: embedded ? vs(12) : vs(16),
          paddingBottom: insets.bottom + vs(24),
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
          maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
        },
      ]}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.card}
        />
      }
    >
      {!isConnected && (
        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          accessibilityLabel={
            isHant
              ? '☁️ 共修雲端連線中 · 點擊重連'
              : isZh
              ? '☁️ 共修云端连接中 · 点击重连'
              : tx(language, 'Offline · Tap to reconnect')
          }
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            connect();
          }}
          style={[
            styles.offlineBanner,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.offlineBannerText, { color: colors.textSecondary }]}>
            {isHant
              ? '☁️ 共修雲端連線中 · 點擊重連'
              : isZh
              ? '☁️ 共修云端连接中 · 点击重连'
              : tx(language, 'Offline · Tap to reconnect')}
          </Text>
        </TouchableOpacity>
      )}

      <View
        style={
          rl.isDualColumn
            ? { flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'stretch' }
            : undefined
        }
      >
        {/* My friend code */}
        <Card variant="compact" style={rl.isDualColumn ? { flex: 1, minWidth: 0 } : undefined}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{t.friendCode}</Text>
          <View style={styles.codeRow}>
            <Text selectable style={[styles.codeValue, { color: colors.primary }]}>{userId}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.copyFriendCode}
              accessibilityState={{ disabled: !userId }}
              disabled={!userId}
              hitSlop={HIT_SLOP}
              style={[styles.copyBtn, { backgroundColor: copiedCode ? colors.success : colors.primary, opacity: userId ? 1 : 0.45 }]}
              onPress={async () => {
                if (!userId) return;
                try {
                  await Clipboard.setStringAsync(userId);
                  if (!isMountedRef.current) return;
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                  setCopiedCode(true);
                  if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
                  copyTimerRef.current = setTimeout(() => {
                    copyTimerRef.current = null;
                    if (isMountedRef.current) {
                      setCopiedCode(false);
                    }
                  }, 2000);
                } catch {
                  // ignore clipboard failure
                }
              }}
            >
              <Text style={styles.copyBtnText}>
                {copiedCode ? (isHant ? '✓ 已複製' : isZh ? '✓ 已复制' : tx(language, 'Copied!')) : t.copyFriendCode}
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Add friend */}
        <Card variant="compact" style={rl.isDualColumn ? { flex: 1, minWidth: 0 } : styles.sectionGap}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{t.addFriend}</Text>
          <View style={styles.addRow}>
            <TextInput
              style={[styles.addInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
              value={addCode}
              maxLength={48}
              onChangeText={setAddCode}
              placeholder={t.enterFriendCode}
              placeholderTextColor={colors.textSecondary}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={t.enterFriendCode}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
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
      </View>

      {/* Pending friend requests */}
      {friendRequests.length > 0 && (
        <Card variant="compact" style={styles.sectionGap}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>
            {t.pendingRequests} ({friendRequests.length})
          </Text>
          {friendRequests.map((req) => (
            <View key={req.id} style={[styles.requestRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.requestName, { color: colors.text }]} numberOfLines={1}>
                {requestDisplayMap.get(req.id) || resolvePractitionerName(req.fromNickname, req.fromUserId, language)}
              </Text>
              <View style={styles.requestActions}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.accept}
                  hitSlop={HIT_SLOP}
                  style={[styles.acceptBtn, { backgroundColor: colors.success || '#4CAF50' }]}
                  onPress={() => handleAccept(req.id, req.fromUserId)}
                >
                  <Text style={styles.actionBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {t.accept}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.reject}
                  hitSlop={HIT_SLOP}
                  style={[styles.rejectBtn, { backgroundColor: colors.error || '#f44336' }]}
                  onPress={() => handleReject(req.id, req.fromUserId)}
                >
                  <Text style={styles.actionBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {t.reject}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </Card>
      )}

      {/* 7天/21天双人结伴挑战 */}
      <Card variant="compact" style={styles.sectionGap}>
        <View style={[styles.buddyHeader, { gap: rs(8) }]}>
          <Text
            style={[styles.sectionTitle, { flex: 1, flexShrink: 1, color: colors.text, marginBottom: 0 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            🏮 {isHant ? '雙人結伴過午挑戰' : isZh ? '双人结伴过午挑战' : tx(language, "7-Day / 21-Day Buddy Pact")}
          </Text>
          <Text style={[styles.buddyCardBadge, { flexShrink: 0, color: colors.primary }]} numberOfLines={1}>
            {isHant ? `護航卡 ${retentionState.repairCards} 張` : isZh ? `护航卡 ${retentionState.repairCards} 张` : txf(language, "{0} Cards", retentionState.repairCards)}
          </Text>
        </View>
        {buddyChallenges.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textSecondary, paddingVertical: vs(10) }]}>
            {isHant
              ? '在下方好友列表中點擊「7天結伴」，互相點亮今日過午心燈！'
              : isZh
              ? '在下方好友列表中点击“7天结伴”，互相点亮今日过午心灯！'
              : tx(language, "Tap \"7d Pact\" on any friend below to co-light your daily fasting lamp!")}
          </Text>
        ) : (
          buddyChallenges.map((challenge) => {
            const partnerId = challenge.users.find((id) => id !== userId) || challenge.users[0];
            const rawPartnerName =
              (challenge.nicknames &&
              partnerId &&
              Object.prototype.hasOwnProperty.call(challenge.nicknames, partnerId)
                ? challenge.nicknames[partnerId]
                : undefined) || friends.find((f) => f.userId === partnerId)?.nickname;
            const partnerName =
              friendDisplayMap.get(partnerId)?.displayName ||
              resolvePractitionerName(rawPartnerName, partnerId, language);
            const rawMyDates =
              challenge.litDates &&
              userId &&
              Object.prototype.hasOwnProperty.call(challenge.litDates, userId)
                ? challenge.litDates[userId]
                : undefined;
            const rawPartnerDates =
              challenge.litDates &&
              partnerId &&
              Object.prototype.hasOwnProperty.call(challenge.litDates, partnerId)
                ? challenge.litDates[partnerId]
                : undefined;
            const myDates = Array.isArray(rawMyDates) ? rawMyDates : [];
            const partnerDates = Array.isArray(rawPartnerDates) ? rawPartnerDates : [];
            const myLitToday = myDates.includes(today);
            const partnerLitToday = partnerDates.includes(today);
            return (
              <View key={challenge.id} style={[styles.buddyRow, { borderColor: colors.border, backgroundColor: colors.backgroundSecondary }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.friendName, { color: colors.text }]} numberOfLines={1}>
                    {isHant
                      ? `${challenge.durationDays}天過午搭子 · ${partnerName}`
                      : isZh
                      ? `${challenge.durationDays}天过午搭子 · ${partnerName}`
                      : txf(language, "{0}d Pact · {1}", challenge.durationDays, partnerName)}
                  </Text>
                  <Text style={[styles.friendStatus, { color: colors.textSecondary }]}>
                    {isHant
                      ? `你 ${myDates.length}/${challenge.durationDays} 天 ${myLitToday ? '🏮' : '·'} | 對方 ${partnerDates.length}/${challenge.durationDays} 天 ${partnerLitToday ? '🏮' : '·'}`
                      : isZh
                      ? `你 ${myDates.length}/${challenge.durationDays} 天 ${myLitToday ? '🏮' : '·'} | 对方 ${partnerDates.length}/${challenge.durationDays} 天 ${partnerLitToday ? '🏮' : '·'}`
                      : txf(language, "You {0}/{1}d {2} | Partner {3}/{4}d {5}", myDates.length, challenge.durationDays, myLitToday ? '🏮' : '', partnerDates.length, challenge.durationDays, partnerLitToday ? '🏮' : '')}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={myLitToday ? buddyLampCopy.lit : buddyLampCopy.light}
                  accessibilityState={{ disabled: myLitToday }}
                  hitSlop={HIT_SLOP}
                  style={[styles.encourageBtn, { backgroundColor: myLitToday ? colors.divider : colors.primary }]}
                  disabled={myLitToday}
                  onPress={() => {
                    if (!ensureConnectedOrAlert()) return;
                    void Haptics.selectionAsync().catch(() => {});
                    void Promise.resolve(lightBuddyLamp(partnerId, today)).catch(() => {});
                  }}
                >
                  <Text style={[styles.encourageBtnText, { color: myLitToday ? colors.textSecondary : '#fff' }]}>
                    {myLitToday ? buddyLampCopy.lit : buddyLampCopy.light}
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
            const onlineUser = onlineUserById.get(friend.userId) || null;
            const isOnline = Boolean(onlineUser);
            const liveStatusLabel = !onlineUser
              ? t.offlineStatus
              : onlineUser.activity === 'meditation'
              ? isZh
                ? '🧘 正在打坐'
                : `🧘 ${tx(language, 'Meditating now')}`
              : onlineUser.activity === 'fasting'
              ? isHant
                ? '🌙 正在過午'
                : isZh
                ? '🌙 正在过午'
                : `🌙 ${tx(language, 'Fasting now')}`
              : onlineUser.activity === 'checkin'
              ? isHant
                ? '✅ 剛剛打卡'
                : isZh
                ? '✅ 刚刚打卡'
                : `✅ ${tx(language, 'Practicing now')}`
              : t.onlineStatus;
            const encouraged = encouragedToday.includes(friend.userId);
            const resolvedFriend = friendDisplayMap.get(friend.userId);
            const baseFriendName =
              resolvedFriend?.baseName || resolvePractitionerName(friend.nickname, friend.userId, language);
            const friendDisplayName = resolvedFriend?.displayName || baseFriendName;
            const visual = getAvatarVisual(friend.userId, baseFriendName);
            return (
              <View key={friend.userId} style={[styles.friendRow, { borderBottomColor: colors.border }]}>
                <View style={styles.friendTopRow}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={friendDisplayName}
                    style={styles.friendMain}
                    onPress={() => navigation.navigate('FriendDetail', { userId: friend.userId, nickname: baseFriendName })}
                  >
                    <View style={[styles.avatar, { backgroundColor: visual.bgColor }]}>
                      <Text style={[styles.avatarText, { color: visual.textColor }]}>{visual.initial}</Text>
                      {isOnline && <View style={[styles.avatarOnlineDot, { borderColor: colors.card, backgroundColor: onlineDotColor }]} />}
                    </View>
                    <View style={styles.friendInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6) }}>
                        <Text style={[styles.friendName, { flexShrink: 1, color: colors.text }]} numberOfLines={1}>
                          {baseFriendName}
                        </Text>
                        {resolvedFriend?.disambiguator ? (
                          <View
                            style={{
                              flexShrink: 0,
                              paddingHorizontal: rs(6),
                              paddingVertical: vs(1),
                              borderRadius: rs(6),
                              borderWidth: 1,
                              borderColor: colors.border,
                              backgroundColor: colors.backgroundSecondary,
                            }}
                          >
                            <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] }} numberOfLines={1}>
                              {resolvedFriend.disambiguator}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.friendStatus, { color: isOnline ? onlineDotColor : colors.textSecondary }]} numberOfLines={1}>
                        {liveStatusLabel}
                      </Text>
                    </View>
                    {!rl.isNarrowCover && (
                      <View style={[styles.curveHintPill, { backgroundColor: safeHexAlpha(primaryHex, '14', '#2D6A4F') }]}>
                        <Text style={[styles.curveHintText, { color: colors.primary }]}>📈 ›</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? `移除 ${friendDisplayName}` : `${tx(language, 'Remove')} ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.removeMiniBtn, { flexShrink: 0, borderColor: colors.border }]}
                    onPress={() => handleRemoveFriend(friend.userId, friendDisplayName)}
                  >
                    <Text
                      style={[styles.removeMiniText, { color: colors.textSecondary }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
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
                    <Text
                      style={[styles.encourageBtnText, { color: encouraged ? colors.textSecondary : '#fff' }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {encouraged ? (isHant ? '已鼓勵' : isZh ? '已鼓励' : tx(language, "Sent")) : (isHant ? '鼓勵' : isZh ? '鼓励' : tx(language, "Cheer"))}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? `與 ${friendDisplayName} 7天結伴` : isZh ? `与 ${friendDisplayName} 7天结伴` : `${tx(language, "7d Pact")} · ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.pactBtn, { borderColor: colors.primary, backgroundColor: safeHexAlpha(primaryHex, '12', '#2D6A4F') }]}
                    onPress={() => {
                      if (!ensureConnectedOrAlert()) return;
                      void Haptics.selectionAsync().catch(() => {});
                      void Promise.resolve(startBuddyChallenge(friend.userId, friendDisplayName, 7)).catch(() => {});
                      Alert.alert(
                        t.success,
                        isHant
                          ? `已和 ${friendDisplayName} 開啟 7 天結伴過午挑戰！`
                          : isZh
                          ? `已和 ${friendDisplayName} 开启 7 天结伴过午挑战！`
                          : tx(language, "Started 7-day buddy pact!")
                      );
                    }}
                  >
                    <Text
                      style={[styles.removeMiniText, { color: colors.primary }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {isHant ? '7天結伴' : isZh ? '7天结伴' : tx(language, "7d Pact")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? `與 ${friendDisplayName} 21天結伴` : isZh ? `与 ${friendDisplayName} 21天结伴` : `${tx(language, "21d Pact")} · ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.pactBtn, { borderColor: colors.info, backgroundColor: safeHexAlpha(colors.info, '12', '#4A7C9B') }]}
                    onPress={() => {
                      if (!ensureConnectedOrAlert()) return;
                      void Haptics.selectionAsync().catch(() => {});
                      void Promise.resolve(startBuddyChallenge(friend.userId, friendDisplayName, 21)).catch(() => {});
                      Alert.alert(
                        t.success,
                        isHant
                          ? `已和 ${friendDisplayName} 開啟 21 天結伴修行挑戰！`
                          : isZh
                          ? `已和 ${friendDisplayName} 开启 21 天结伴修行挑战！`
                          : tx(language, "Started 21-day buddy pact!")
                      );
                    }}
                  >
                    <Text
                      style={[styles.removeMiniText, { color: colors.info }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {isHant ? '21天結伴' : isZh ? '21天结伴' : tx(language, "21d Pact")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? `向 ${friendDisplayName} 贈護航卡` : isZh ? `向 ${friendDisplayName} 赠护航卡` : `${tx(language, "Gift Card")} · ${friendDisplayName}`}
                    hitSlop={HIT_SLOP}
                    style={[styles.pactBtn, { borderColor: colors.warning, backgroundColor: safeHexAlpha(colors.warning, '12', '#C48329') }]}
                    onPress={() => {
                      void handleGiftRepairCard(friend.userId, friendDisplayName);
                    }}
                  >
                    <Text
                      style={[styles.removeMiniText, { color: colors.warning }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {isHant ? '贈護航卡' : isZh ? '赠护航卡' : tx(language, "Gift Card")}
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
    </KeyboardAvoidingView>
  );
});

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
    minWidth: 0,
    marginRight: rs(8),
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
  curveHintPill: {
    borderRadius: rs(8),
    paddingHorizontal: rs(7),
    paddingVertical: vs(3),
    marginLeft: rs(6),
    marginRight: rs(6),
  },
  curveHintText: {
    fontSize: fs(11),
    fontWeight: '700',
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
