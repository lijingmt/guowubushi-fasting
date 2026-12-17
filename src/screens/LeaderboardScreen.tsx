import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { AppNavigationProp } from '../navigation/types';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { useSocial } from '../context/SocialContext';
import { rs, vs, fs, responsiveSize, useResponsiveLayout } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { calculatePeriodStats } from '../utils/leaderboardStats';
import { tx, txf } from '../i18n/uiPhrasebook';
import {
  buildLeaderboardDisplayRows,
  checkNicknameAvailability,
  getAdjacentPractitionerPrefetchIds,
  getAvatarVisual,
  getUserHashTag,
  getUserShortTag,
  isPlaceholderNickname,
  normalizeNicknameForCompare,
  pickUniqueCallsignSuggestion,
  resolvePractitionerName,
  stripInvisibleChars,
  type LeaderboardDisplayRow,
} from '../utils/leaderboardDisplay';
import { PractitionerCardModal } from '../components/PractitionerCardModal';
import { ALL_MODAL_ORIENTATIONS, clearModalSwapTimer, scheduleModalSwap } from '../utils/modalTransition';
import type { LeaderboardEntry } from '../types';

type Category = 'fasting' | 'meditation';
type Period = 'weekly' | 'monthly' | 'yearly';
type Scope = 'all' | 'friends';

const TROPHIES = ['🥇', '🥈', '🥉'];
const ACTION_HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

interface LeaderboardRowItemProps {
  item: LeaderboardDisplayRow;
  isMe: boolean;
  isFriend: boolean;
  isRequestSent: boolean;
  isOnline: boolean;
  isNarrowCover: boolean;
  onlineDotColor: string;
  topTenAccentColor: string;
  valueLabel: string;
  youLabel: string;
  friendStatsLabel: string;
  addAsFriendLabel: string;
  requestSentLabel: string;
  streakUnitLabel: string;
  colors: Colors;
  onAddFriend: (entry: LeaderboardEntry) => void;
  onViewFriend: (entry: LeaderboardEntry, displayName: string) => void;
  onSelectPractitioner: (row: LeaderboardDisplayRow) => void;
}

const LeaderboardRowItem = React.memo<LeaderboardRowItemProps>(
  ({
    item,
    isMe,
    isFriend,
    isRequestSent,
    isOnline,
    isNarrowCover,
    onlineDotColor,
    topTenAccentColor,
    valueLabel,
    youLabel,
    friendStatsLabel,
    addAsFriendLabel,
    requestSentLabel,
    streakUnitLabel,
    colors,
    onAddFriend,
    onViewFriend,
    onSelectPractitioner,
  }) => {
    const { entry, rank, baseName, disambiguator, avatarBg, avatarText, avatarInitial } = item;
    const fullDisplayName = disambiguator ? `${baseName} ${disambiguator}` : baseName;
    const rankDisplay = rank <= 3 ? TROPHIES[rank - 1] : `#${rank}`;
    const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors?.primary || '') ? colors.primary : '#2D6A4F';
    const successHex = /^#[0-9A-Fa-f]{6}$/.test(colors?.success || '') ? colors.success : '#2E7D32';

    return (
      <TouchableOpacity
        activeOpacity={0.78}
        accessibilityRole="button"
        accessibilityLabel={`${rankDisplay} ${fullDisplayName}, ${valueLabel}`}
        onPress={() => onSelectPractitioner(item)}
        style={[
          styles.row,
          isNarrowCover && { paddingHorizontal: rs(8) },
          {
            backgroundColor: isMe ? safeHexAlpha(primaryHex, '14') : colors.card,
            borderColor: isMe ? colors.primary : colors.border,
            borderLeftWidth: isMe || isFriend || rank <= 10 ? 3 : 1,
            borderLeftColor:
              isMe || isFriend ? colors.primary : rank <= 10 ? topTenAccentColor : colors.border,
          },
        ]}
      >
        <View style={[styles.rankContainer, isNarrowCover && { width: rs(28) }]}>
          <Text
            style={[
              styles.rankText,
              { color: rank <= 3 ? colors.primary : colors.textSecondary },
            ]}
          >
            {rankDisplay}
          </Text>
        </View>

        <View
          style={[
            styles.avatarCircle,
            isNarrowCover && { width: rs(28), height: rs(28), borderRadius: rs(14), marginLeft: rs(2), marginRight: rs(6) },
            { backgroundColor: avatarBg },
          ]}
        >
          <Text style={[styles.avatarInitial, { color: avatarText }]}>{avatarInitial}</Text>
          {isOnline && (
            <View style={[styles.rowOnlineDot, { borderColor: colors.card, backgroundColor: onlineDotColor }]} />
          )}
        </View>

        <View style={styles.nameContainer}>
          <View style={styles.nameTopRow}>
            <Text style={[styles.nameText, { color: colors.text }]} numberOfLines={1}>
              {baseName}
            </Text>
            {disambiguator && (
              <View style={[styles.tagPill, { backgroundColor: colors.backgroundSecondary }]}>
                <Text style={[styles.tagPillText, { color: colors.textSecondary }]}>
                  {disambiguator}
                </Text>
              </View>
            )}
            {isMe && (
              <View style={[styles.meBadge, { backgroundColor: safeHexAlpha(primaryHex, '20') }]}>
                <Text style={[styles.meLabel, { color: colors.primary }]}>{youLabel}</Text>
              </View>
            )}
          </View>
          {entry.currentStreak >= 2 && (
            <Text style={[styles.streakSubText, { color: colors.textSecondary }]} numberOfLines={1}>
              🔥 {entry.currentStreak} {streakUnitLabel}
            </Text>
          )}
        </View>

        <View style={styles.valueContainer}>
          <Text style={[styles.valueText, { color: colors.text }]} numberOfLines={1}>
            {valueLabel}
          </Text>
          {!isNarrowCover && (
            <View style={[styles.curvePill, { backgroundColor: safeHexAlpha(primaryHex, '14') }]}>
              <Text style={[styles.curveChevron, { color: colors.primary }]}>📈 ›</Text>
            </View>
          )}
        </View>

        {!isMe && (
          <View style={styles.actionContainer}>
            {isFriend ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${friendStatsLabel} ${fullDisplayName}`}
                hitSlop={ACTION_HIT_SLOP}
                style={[
                  styles.actionButton,
                  isNarrowCover && { paddingHorizontal: rs(7) },
                  { backgroundColor: safeHexAlpha(primaryHex, '20') },
                ]}
                onPress={() => onViewFriend(entry, fullDisplayName)}
              >
                <Text
                  style={[styles.actionText, { color: colors.primary }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {friendStatsLabel}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isRequestSent ? `${requestSentLabel} ${fullDisplayName}` : `${addAsFriendLabel} ${fullDisplayName}`}
                accessibilityState={{ disabled: isRequestSent }}
                disabled={isRequestSent}
                hitSlop={ACTION_HIT_SLOP}
                style={[
                  styles.actionButton,
                  isNarrowCover && { paddingHorizontal: rs(7) },
                  { backgroundColor: isRequestSent ? colors.backgroundSecondary : safeHexAlpha(successHex, '20', '#2E7D32') },
                ]}
                onPress={() => onAddFriend(entry)}
              >
                <Text
                  style={[
                    styles.actionText,
                    { color: isRequestSent ? colors.textSecondary : colors.success },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {isRequestSent ? '✓' : addAsFriendLabel}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  }
);

const extractLeaderboardRowKey = (item: LeaderboardDisplayRow) => item.entry.userId;

export const LeaderboardScreen: React.FC<{ embedded?: boolean }> = React.memo(({ embedded = false }) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const { t, colors, stats, checkInRecords, practiceRecords, language, isDarkMode } = useApp();
  const onlineDotColor = isDarkMode ? '#4ADE80' : '#16A34A';
  const topTenAccentColor = isDarkMode ? '#EAB85E' : '#D9A441';
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors?.primary || '') ? colors.primary : '#2D6A4F';
  const social = useSocial();
  const navigation = useNavigation<AppNavigationProp>();
  const flatListRef = useRef<FlatList<LeaderboardDisplayRow>>(null);

  const [category, setCategory] = useState<Category>('fasting');
  const [period, setPeriod] = useState<Period>('weekly');
  const [scope, setScope] = useState<Scope>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [nicknameModalVisible, setNicknameModalVisible] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');
  const [nicknameSeed, setNicknameSeed] = useState(() => Date.now());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRow, setSelectedRow] = useState<LeaderboardDisplayRow | null>(null);
  const [practitionerCardVisible, setPractitionerCardVisible] = useState(false);
  const [sentRequestIds, setSentRequestIds] = useState<Record<string, boolean>>(() => Object.create(null));
  const modalSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearModalSwapTimer(modalSwapTimerRef);
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, []);

  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');

  const ui = useMemo(
    () => ({
      setNickname: isHant ? '設置暱稱' : isZh ? '设置昵称' : tx(language, 'Set Nickname'),
      editNickname: isHant ? '修改暱稱' : isZh ? '修改昵称' : tx(language, 'Edit Nickname'),
      yourNickname: isHant ? '你的道號 / 暱稱' : isZh ? '你的道号 / 昵称' : tx(language, 'Your Nickname'),
      nicknamePlaceholder: isHant
        ? '輸入平靜法號或暱稱'
        : isZh
        ? '输入平静法号或昵称'
        : tx(language, 'Enter a peaceful nickname'),
      shownDesc: isHant
        ? '顯示於排行榜與共修好友列表'
        : isZh
        ? '显示于排行榜与共修好友列表'
        : tx(language, 'Shown on Leaderboard & Companions'),
      save: isHant ? '保存' : isZh ? '保存' : tx(language, 'Save'),
      cancel: isHant ? '取消' : isZh ? '取消' : tx(language, 'Cancel'),
      jumpToMe: isHant ? '定位我的排名' : isZh ? '定位我' : tx(language, 'Jump to Me'),
      streakUnit: isHant ? '天連勝' : isZh ? '天连续' : tx(language, 'days streak'),
      viewCurve: isHant ? '看曲線' : isZh ? '看曲线' : tx(language, 'View Curve'),
      tapCurveHint: isHant
        ? '點擊任意修行人名片，即可查閱其完整修行曲線'
        : isZh
        ? '点击任意道友名片，即可查看完整修行曲线'
        : tx(language, 'Tap card to view practice curve'),
      searchPlaceholder: isHant
        ? '搜尋道友暱稱或編號'
        : isZh
        ? '搜索道友昵称或编号'
        : tx(language, 'Search practitioner or #tag'),
      noSearchResults: isHant
        ? '未找到符合的道友'
        : isZh
        ? '未找到匹配的道友'
        : tx(language, 'No matching practitioners'),
      clearSearch: isHant ? '清除搜尋' : isZh ? '清除搜索' : tx(language, 'Clear search'),
      offlineBanner: isHant
        ? '☁️ 共修雲端連線中 · 點擊重試'
        : isZh
        ? '☁️ 共修云端连接中 · 点击重连'
        : tx(language, 'Offline · Tap to reconnect'),
      allScope: isHant ? '🌐 全部' : isZh ? '🌐 全部' : tx(language, 'All'),
      friendsScope: isHant ? '👥 僅看道友' : isZh ? '👥 仅看道友' : tx(language, 'Friends Only'),
      foundCount: (n: number) => (isZh ? `${n} 位` : txf(language, '{0} found', n)),
      topPct: (pct: number) => (isZh ? `前 ${pct}%` : txf(language, 'Top {0}%', pct)),
      noFriendsRanked: isHant ? '本週期暫無道友上榜' : isZh ? '本周期暂无道友上榜' : tx(language, 'No friends ranked in this period yet'),
      showAll: isHant ? '查看全部榜單' : isZh ? '查看全部榜单' : tx(language, 'Show All'),
    }),
    [isZh, isHant, language]
  );

  // Publish my stats to leaderboard on mount and whenever nickname/stats update
  useEffect(() => {
    if (social.isConnected && social.userId && stats) {
      const entry = calculatePeriodStats(
        social.userId,
        social.nickname,
        checkInRecords,
        practiceRecords,
        stats.currentStreak,
      );
      void Promise.resolve(social.publishLeaderboardStats(entry)).catch(() => {});
    }
  }, [
    social.isConnected,
    social.userId,
    social.nickname,
    stats,
    checkInRecords,
    practiceRecords,
    social.publishLeaderboardStats,
  ]);

  useEffect(() => {
    social.requestLeaderboard(category, period);
  }, [category, period, social.isConnected, social.requestLeaderboard]);

  useEffect(() => {
    if (scope === 'friends' && social.friends.length === 0) {
      setScope('all');
    }
  }, [scope, social.friends.length]);

  const onRefresh = useCallback(async () => {
    void Haptics.selectionAsync().catch(() => {});
    setRefreshing(true);
    if (!social.isConnected) {
      social.connect();
    }
    social.requestLeaderboard(category, period);
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }, 1000);
  }, [category, period, social.isConnected, social.connect, social.requestLeaderboard]);

  const onlineUserIdSet = useMemo(
    () => new Set((social.onlineUsers || []).map((u) => u.id).filter(Boolean)),
    [social.onlineUsers]
  );

  const entries = social.leaderboardData[category][period] || [];

  const displayRows = useMemo(
    () => buildLeaderboardDisplayRows(entries, language),
    [entries, language]
  );

  const friendIdSet = useMemo(
    () => new Set(social.friends.map((f) => f.userId)),
    [social.friends]
  );

  const scopedRows = useMemo(
    () =>
      scope === 'friends'
        ? displayRows.filter((r) => r.entry.userId === social.userId || friendIdSet.has(r.entry.userId))
        : displayRows,
    [scope, displayRows, social.userId, friendIdSet]
  );

  const normalizedQuery = normalizeNicknameForCompare(searchQuery);
  const isSearching = normalizedQuery.length > 0;

  const filteredRows = useMemo(() => {
    if (!isSearching) return scopedRows;
    const strippedTagQuery = normalizedQuery.replace(/^#/, '');
    return scopedRows.filter((row) => {
      const nameMatch = normalizeNicknameForCompare(row.baseName).includes(normalizedQuery);
      const combinedMatch = row.disambiguator
        ? normalizeNicknameForCompare(`${row.baseName} ${row.disambiguator}`).includes(normalizedQuery)
        : false;
      const shortTag = `#${getUserShortTag(row.entry.userId)}`.toLowerCase();
      const hashTag = `#${getUserHashTag(row.entry.userId)}`.toLowerCase();
      const disambigLower = (row.disambiguator || '').toLowerCase();
      const tagMatch =
        (row.disambiguator ? disambigLower.includes(normalizedQuery) : false) ||
        shortTag.includes(normalizedQuery) ||
        hashTag.includes(normalizedQuery) ||
        (strippedTagQuery.length >= 2 &&
          (shortTag.slice(1).includes(strippedTagQuery) ||
            hashTag.slice(1).includes(strippedTagQuery)));
      const rawNickMatch = normalizeNicknameForCompare(row.entry.nickname || '').includes(normalizedQuery);
      return nameMatch || combinedMatch || tagMatch || rawNickMatch;
    });
  }, [scopedRows, isSearching, normalizedQuery]);

  const podiumRows = useMemo(
    () => (!isSearching && scope === 'all' && scopedRows.length >= 3 ? scopedRows.slice(0, 3) : []),
    [isSearching, scope, scopedRows]
  );

  const listRows = useMemo(
    () =>
      isSearching || scope === 'friends'
        ? filteredRows
        : scopedRows.length >= 3
        ? scopedRows.slice(3)
        : scopedRows,
    [isSearching, scope, filteredRows, scopedRows]
  );

  const myDisplayRow = useMemo(
    () => displayRows.find((r) => r.entry.userId === social.userId) || null,
    [displayRows, social.userId]
  );

  const myTopPercent =
    myDisplayRow && displayRows.length >= 10
      ? Math.max(1, Math.min(99, Math.ceil((myDisplayRow.rank / displayRows.length) * 100)))
      : null;

  const safeTotalParticipants =
    typeof social.totalParticipants === 'number' &&
    Number.isFinite(social.totalParticipants) &&
    social.totalParticipants >= 0
      ? Math.floor(social.totalParticipants)
      : 0;

  const myProfileDisplay = useMemo(() => {
    const uid = social.userId || 'local';
    const hasCustomNickname = !isPlaceholderNickname(social.nickname);
    const displayName = resolvePractitionerName(social.nickname, uid, language);
    const visual = getAvatarVisual(uid, displayName);
    return {
      hasCustomNickname,
      displayName,
      visual,
    };
  }, [social.nickname, social.userId, language]);

  const getEntryValue = useCallback(
    (entry: LeaderboardEntry): string => {
      if (category === 'fasting') {
        const rawDays =
          period === 'weekly'
            ? entry.fastingDaysThisWeek
            : period === 'monthly'
            ? entry.fastingDaysThisMonth
            : entry.fastingDaysThisYear;
        const days = typeof rawDays === 'number' && Number.isFinite(rawDays) && rawDays >= 0 ? Math.round(rawDays) : 0;
        return `${days} ${t.fastingDays}`;
      }
      const rawMins =
        period === 'weekly'
          ? entry.meditationMinutesThisWeek
          : period === 'monthly'
          ? entry.meditationMinutesThisMonth
          : entry.meditationMinutesThisYear;
      const mins = typeof rawMins === 'number' && Number.isFinite(rawMins) && rawMins >= 0 ? Math.round(rawMins) : 0;
      return `${mins} ${t.meditationMinsUnit}`;
    },
    [category, period, t.fastingDays, t.meditationMinsUnit]
  );

  const handleAddFriend = useCallback(
    (entry: LeaderboardEntry) => {
      if (Object.prototype.hasOwnProperty.call(sentRequestIds, entry.userId) && sentRequestIds[entry.userId]) return;
      if (!social.isConnected) {
        social.connect();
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
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSentRequestIds((prev) => Object.assign(Object.create(null), prev, { [entry.userId]: true }));
      void Promise.resolve(social.sendFriendRequest(entry.userId)).catch(() => {});
      Alert.alert(t.success, t.requestSent);
    },
    [sentRequestIds, social, t.error, t.success, t.requestSent, isHant, isZh, language]
  );

  const handleViewFriend = useCallback(
    (entry: LeaderboardEntry, displayName?: string) => {
      navigation.navigate('FriendDetail', {
        userId: entry.userId,
        nickname:
          displayName ||
          resolvePractitionerName(entry.nickname, entry.userId, language),
      });
    },
    [navigation, language]
  );

  const openNicknameModal = useCallback(() => {
    setNicknameDraft((social.nickname || '').trim());
    setNicknameSeed(Date.now());
    setNicknameModalVisible(true);
  }, [social.nickname]);

  const allLeaderboardEntries = useMemo(() => {
    const lb = social.leaderboardData;
    if (!lb) return [];
    return [
      ...(lb.meditation?.weekly || []),
      ...(lb.meditation?.monthly || []),
      ...(lb.meditation?.yearly || []),
      ...(lb.fasting?.weekly || []),
      ...(lb.fasting?.monthly || []),
      ...(lb.fasting?.yearly || []),
    ];
  }, [social.leaderboardData]);

  const existingLeaderboardNames = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    const uid = social.userId || '';
    for (const entry of allLeaderboardEntries) {
      if (!entry?.userId || entry.userId === uid || seen.has(entry.userId)) continue;
      seen.add(entry.userId);
      names.push(resolvePractitionerName(entry.nickname, entry.userId, language));
      if (!isPlaceholderNickname(entry.nickname)) {
        names.push((entry.nickname || '').trim());
      }
    }
    return names;
  }, [allLeaderboardEntries, social.userId, language]);

  const nicknameAvailability = useMemo(
    () =>
      checkNicknameAvailability(
        nicknameDraft,
        social.userId || 'local-practitioner',
        allLeaderboardEntries,
        language,
      ),
    [nicknameDraft, social.userId, allLeaderboardEntries, language],
  );

  const prefetchNeighborCurves = useCallback(
    (index: number) => {
      if (!social.isConnected) return;
      const neighborIds = getAdjacentPractitionerPrefetchIds(
        filteredRows,
        index,
        social.userId,
        social.friendStatsMap,
        social.statsNotFoundMap,
      );
      for (const uid of neighborIds) {
        social.getFriendStats(uid);
      }
    },
    [filteredRows, social]
  );

  const selectedCardIndex = useMemo(
    () =>
      selectedRow
        ? filteredRows.findIndex((r) => r.entry.userId === selectedRow.entry.userId)
        : -1,
    [selectedRow, filteredRows]
  );

  const handleOpenPractitionerCard = useCallback(
    (row: LeaderboardDisplayRow) => {
      void Haptics.selectionAsync().catch(() => {});
      setSelectedRow(row);
      setPractitionerCardVisible(true);
      const targetUid = row.entry.userId;
      const hasStats =
        Object.prototype.hasOwnProperty.call(social.friendStatsMap, targetUid) &&
        Boolean(social.friendStatsMap[targetUid]);
      const isNotFound =
        Object.prototype.hasOwnProperty.call(social.statsNotFoundMap, targetUid) &&
        Boolean(social.statsNotFoundMap[targetUid]);
      if (social.isConnected && targetUid && targetUid !== social.userId && !hasStats && !isNotFound) {
        social.getFriendStats(targetUid);
      }
      const idx = filteredRows.findIndex((r) => r.entry.userId === targetUid);
      if (idx >= 0) {
        prefetchNeighborCurves(idx);
      }
    },
    [filteredRows, prefetchNeighborCurves, social]
  );

  const handleStepPractitionerCard = useCallback(
    (delta: -1 | 1) => {
      if (selectedCardIndex < 0) return;
      const nextIdx = selectedCardIndex + delta;
      if (nextIdx < 0 || nextIdx >= filteredRows.length) return;
      const nextRow = filteredRows[nextIdx];
      setSelectedRow(nextRow);
      const nextUid = nextRow.entry.userId;
      const hasStats =
        Object.prototype.hasOwnProperty.call(social.friendStatsMap, nextUid) &&
        Boolean(social.friendStatsMap[nextUid]);
      const isNotFound =
        Object.prototype.hasOwnProperty.call(social.statsNotFoundMap, nextUid) &&
        Boolean(social.statsNotFoundMap[nextUid]);
      if (social.isConnected && nextUid && nextUid !== social.userId && !hasStats && !isNotFound) {
        social.getFriendStats(nextUid);
      }
      prefetchNeighborCurves(nextIdx);
    },
    [filteredRows, prefetchNeighborCurves, selectedCardIndex, social]
  );

  const handleEditNicknameFromCard = useCallback(() => {
    setPractitionerCardVisible(false);
    scheduleModalSwap(modalSwapTimerRef, openNicknameModal);
  }, [openNicknameModal]);

  const handlePrevPractitionerCard = useCallback(
    () => handleStepPractitionerCard(-1),
    [handleStepPractitionerCard]
  );

  const handleNextPractitionerCard = useCallback(
    () => handleStepPractitionerCard(1),
    [handleStepPractitionerCard]
  );

  const handleClosePractitionerCard = useCallback(() => {
    setPractitionerCardVisible(false);
  }, []);

  const handleOpenFriendDetailFromCard = useCallback(
    (uid: string, displayName: string) => {
      navigation.navigate('FriendDetail', { userId: uid, nickname: displayName });
    },
    [navigation]
  );

  const handleFriendRequestSentFromCard = useCallback((uid: string) => {
    setSentRequestIds((prev) => Object.assign(Object.create(null), prev, { [uid]: true }));
  }, []);

  const myFallbackRow = useMemo<LeaderboardDisplayRow>(() => {
    const localEntry = calculatePeriodStats(
      social.userId || 'local',
      social.nickname,
      checkInRecords,
      practiceRecords,
      stats?.currentStreak || 0,
    );
    return {
      entry: localEntry,
      rank: myDisplayRow?.rank || 0,
      baseName: myProfileDisplay.displayName,
      disambiguator: myDisplayRow?.disambiguator ?? null,
      isUnnamed: !myProfileDisplay.hasCustomNickname,
      avatarBg: myProfileDisplay.visual.bgColor,
      avatarText: myProfileDisplay.visual.textColor,
      avatarInitial: myProfileDisplay.visual.initial,
    };
  }, [
    social.userId,
    social.nickname,
    checkInRecords,
    practiceRecords,
    stats?.currentStreak,
    myDisplayRow?.rank,
    myDisplayRow?.disambiguator,
    myProfileDisplay,
  ]);

  const activeSelectedRow = useMemo(() => {
    if (!selectedRow) return null;
    const liveRow = displayRows.find((r) => r.entry.userId === selectedRow.entry.userId);
    if (liveRow) return liveRow;
    if (selectedRow.entry.userId === social.userId) return myFallbackRow;
    return selectedRow;
  }, [selectedRow, displayRows, social.userId, myFallbackRow]);

  const handleSaveNickname = useCallback(() => {
    const trimmed = stripInvisibleChars(nicknameDraft)
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 20);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setNicknameModalVisible(false);
    void Promise.resolve(social.updateNickname(trimmed)).catch(() => {});
    if (social.userId && stats) {
      const updatedEntry = calculatePeriodStats(
        social.userId,
        trimmed,
        checkInRecords,
        practiceRecords,
        stats.currentStreak,
      );
      void Promise.resolve(social.publishLeaderboardStats(updatedEntry)).catch(() => {});
    }
  }, [nicknameDraft, social, stats, checkInRecords, practiceRecords]);

  const myListIndex = useMemo(() => {
    if (!social.userId) return -1;
    return listRows.findIndex((r) => r.entry.userId === social.userId);
  }, [listRows, social.userId]);

  const isMeInPodium = useMemo(
    () => Boolean(social.userId && podiumRows.some((r) => r.entry.userId === social.userId)),
    [podiumRows, social.userId]
  );

  const handleJumpToMe = useCallback(() => {
    if (!flatListRef.current) return;
    if (isMeInPodium) {
      void Haptics.selectionAsync().catch(() => {});
      flatListRef.current.scrollToOffset({ offset: 0, animated: true });
      return;
    }
    if (myListIndex < 0) return;
    void Haptics.selectionAsync().catch(() => {});
    flatListRef.current.scrollToIndex({
      index: myListIndex,
      animated: true,
      viewPosition: 0.35,
    });
  }, [isMeInPodium, myListIndex]);

  const renderItem = useCallback(
    ({ item }: { item: LeaderboardDisplayRow }) => (
      <LeaderboardRowItem
        item={item}
        isMe={item.entry.userId === social.userId}
        isFriend={friendIdSet.has(item.entry.userId)}
        isRequestSent={Boolean(
          Object.prototype.hasOwnProperty.call(sentRequestIds, item.entry.userId) &&
            sentRequestIds[item.entry.userId]
        )}
        isOnline={onlineUserIdSet.has(item.entry.userId)}
        isNarrowCover={rl.isNarrowCover}
        onlineDotColor={onlineDotColor}
        topTenAccentColor={topTenAccentColor}
        valueLabel={getEntryValue(item.entry)}
        youLabel={t.you}
        friendStatsLabel={t.friendStats}
        addAsFriendLabel={t.addAsFriend}
        requestSentLabel={t.requestSent}
        streakUnitLabel={ui.streakUnit}
        colors={colors}
        onAddFriend={handleAddFriend}
        onViewFriend={handleViewFriend}
        onSelectPractitioner={handleOpenPractitionerCard}
      />
    ),
    [
      social.userId,
      friendIdSet,
      sentRequestIds,
      onlineUserIdSet,
      rl.isNarrowCover,
      onlineDotColor,
      topTenAccentColor,
      getEntryValue,
      t.you,
      t.friendStats,
      t.addAsFriend,
      t.requestSent,
      ui.streakUnit,
      colors,
      handleAddFriend,
      handleViewFriend,
      handleOpenPractitionerCard,
    ]
  );

  const podiumHeaderElement = useMemo(() => {
    if (podiumRows.length < 3) return null;
    // Standard Olympic podium order: #2 (left), #1 (center elevated), #3 (right)
    const ordered = [podiumRows[1], podiumRows[0], podiumRows[2]];

    return (
      <View style={styles.podiumSection}>
        {ordered.map((row) => {
          const isFirst = row.rank === 1;
          const isMe = row.entry.userId === social.userId;
          const friend = friendIdSet.has(row.entry.userId);
          const isOnline = onlineUserIdSet.has(row.entry.userId);
          const valueStr = getEntryValue(row.entry);
          const medal = TROPHIES[row.rank - 1] || `#${row.rank}`;

          return (
            <TouchableOpacity
              key={row.entry.userId}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={`${medal} ${row.baseName}${row.disambiguator ? ` ${row.disambiguator}` : ''}, ${valueStr}`}
              onPress={() => handleOpenPractitionerCard(row)}
              style={[
                styles.podiumCard,
                isFirst ? styles.podiumCardFirst : styles.podiumCardSide,
                {
                  backgroundColor: isMe ? safeHexAlpha(primaryHex, '14') : colors.card,
                  borderColor: isFirst ? topTenAccentColor : isMe ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[styles.podiumMedal, isFirst && styles.podiumMedalFirst]}>
                {medal}
              </Text>
              <View
                style={[
                  styles.podiumAvatar,
                  isFirst && styles.podiumAvatarFirst,
                  { backgroundColor: row.avatarBg },
                ]}
              >
                <Text
                  style={[
                    styles.podiumAvatarText,
                    isFirst && styles.podiumAvatarTextFirst,
                    { color: row.avatarText },
                  ]}
                >
                  {row.avatarInitial}
                </Text>
                {isOnline && (
                  <View style={[styles.podiumOnlineDot, { borderColor: colors.card, backgroundColor: onlineDotColor }]} />
                )}
              </View>
              <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1} maxFontSizeMultiplier={1.25}>
                {row.baseName}
              </Text>
              {row.disambiguator ? (
                <Text style={[styles.podiumTag, { color: colors.textSecondary }]}>
                  {row.disambiguator}
                </Text>
              ) : (
                <View style={styles.podiumTagSpacer} />
              )}
              <Text style={[styles.podiumValue, { color: colors.primary }]} numberOfLines={1} maxFontSizeMultiplier={1.25}>
                {valueStr}
              </Text>
              <Text
                style={[
                  styles.podiumActionHint,
                  { color: isMe || friend ? colors.primary : colors.success },
                ]}
                numberOfLines={1}
              >
                {`📈 ${ui.viewCurve}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }, [
    podiumRows,
    social.userId,
    friendIdSet,
    onlineUserIdSet,
    getEntryValue,
    handleOpenPractitionerCard,
    colors,
    primaryHex,
    onlineDotColor,
    topTenAccentColor,
    ui.viewCurve,
  ]);

  const headerMaxWidth = rl.isDualColumn ? Math.min(rl.contentMaxWidth, 820) : rl.singleColumnMaxWidth;

  const listContentStyle = useMemo(
    () => [
      styles.listContent,
      {
        paddingLeft: Math.max(rl.horizontalPadding, insets.left),
        paddingRight: Math.max(rl.horizontalPadding, insets.right),
        paddingBottom: Math.max(vs(24), insets.bottom + vs(16)),
        maxWidth: headerMaxWidth,
        width: '100%' as const,
        alignSelf: 'center' as const,
      },
    ],
    [rl.horizontalPadding, insets.left, insets.right, insets.bottom, headerMaxWidth]
  );

  const handleScrollToIndexFailed = useCallback(({ index }: { index: number }) => {
    flatListRef.current?.scrollToOffset({
      offset: Math.max(0, index * 66),
      animated: true,
    });
  }, []);

  const refreshControlElement = useMemo(
    () => (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={colors.primary}
        colors={[colors.primary]}
        progressBackgroundColor={colors.card}
      />
    ),
    [refreshing, onRefresh, colors.primary, colors.card]
  );

  const listEmptyElement = useMemo(
    () =>
      podiumRows.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {isSearching
              ? ui.noSearchResults
              : scope === 'friends'
              ? ui.noFriendsRanked
              : t.noLeaderboardData}
          </Text>
          {(isSearching || scope === 'friends') && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isSearching ? ui.clearSearch : ui.showAll}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                if (isSearching) setSearchQuery('');
                else setScope('all');
              }}
              style={[
                styles.emptyActionBtn,
                { backgroundColor: safeHexAlpha(primaryHex, '1A'), borderColor: safeHexAlpha(primaryHex, '55') },
              ]}
            >
              <Text style={[styles.emptyActionText, { color: colors.primary }]}>
                {isSearching ? ui.clearSearch : ui.showAll}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null,
    [
      podiumRows.length,
      colors.textSecondary,
      colors.primary,
      isSearching,
      ui.noSearchResults,
      ui.noFriendsRanked,
      ui.clearSearch,
      ui.showAll,
      scope,
      t.noLeaderboardData,
      primaryHex,
    ]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={{ backgroundColor: colors.card }}>
        <View style={{ width: '100%', maxWidth: headerMaxWidth, alignSelf: 'center' }}>
          {/* Friend requests */}
          {social.friendRequests.length > 0 && (
            <View style={[styles.friendRequestBar, { backgroundColor: colors.card, marginHorizontal: rl.horizontalPadding }]}>
              <Text accessibilityRole="header" style={[styles.friendRequestTitle, { color: colors.text }]}>
                {t.pendingRequests} ({social.friendRequests.length})
              </Text>
              {social.friendRequests.map((req) => (
                <View key={req.id} style={styles.friendRequestRow}>
                  <Text
                    style={[styles.friendRequestName, { color: colors.text, marginRight: rs(8) }]}
                    numberOfLines={1}
                  >
                    {resolvePractitionerName(req.fromNickname, req.fromUserId, language)}
                  </Text>
                  <View style={styles.friendRequestButtons}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={t.accept}
                      hitSlop={ACTION_HIT_SLOP}
                      style={[styles.friendRequestBtn, { backgroundColor: colors.success }]}
                      onPress={() => {
                        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                        void Promise.resolve(social.respondToFriendRequest(req.id, req.fromUserId, true)).catch(() => {});
                      }}
                    >
                      <Text style={styles.friendRequestBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                        {t.accept}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={t.reject}
                      hitSlop={ACTION_HIT_SLOP}
                      style={[styles.friendRequestBtn, { backgroundColor: colors.error || '#F44336' }]}
                      onPress={() => {
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                        void Promise.resolve(social.respondToFriendRequest(req.id, req.fromUserId, false)).catch(() => {});
                      }}
                    >
                      <Text style={styles.friendRequestBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                        {t.reject}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Period tabs */}
          <View
            accessibilityRole="tablist"
            style={[
              styles.tabRow,
              {
                backgroundColor: colors.card,
                paddingLeft: Math.max(rl.horizontalPadding, insets.left),
                paddingRight: Math.max(rl.horizontalPadding, insets.right),
                paddingTop: embedded ? vs(10) : Math.max(insets.top + vs(10), vs(20)),
              },
            ]}
          >
            {(['weekly', 'monthly', 'yearly'] as Period[]).map((p) => {
              const selected = period === p;
              const label =
                p === 'weekly' ? t.weeklyRank : p === 'monthly' ? t.monthlyRank : t.yearlyRank;
              return (
                <TouchableOpacity
                  key={p}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={label}
                  style={[styles.tab, selected && { backgroundColor: safeHexAlpha(primaryHex, '20') }]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setPeriod(p);
                  }}
                >
                  <Text
                    maxFontSizeMultiplier={1.25}
                    style={[
                      styles.tabText,
                      { color: selected ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Category tabs */}
          <View
            accessibilityRole="tablist"
            style={[styles.tabRow, { backgroundColor: colors.card, paddingHorizontal: rl.horizontalPadding }]}
          >
            {(['fasting', 'meditation'] as Category[]).map((c) => {
              const selected = category === c;
              const label = c === 'fasting' ? t.fastingRank : t.meditationRank;
              return (
                <TouchableOpacity
                  key={c}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={label}
                  style={[
                    styles.categoryTab,
                    selected && { backgroundColor: safeHexAlpha(primaryHex, '20') },
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setCategory(c);
                  }}
                >
                  <Text
                    maxFontSizeMultiplier={1.25}
                    style={[
                      styles.categoryTabText,
                      { color: selected ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Scope filter (All vs Friends Only) */}
          {social.friends.length > 0 && (
            <View
              accessibilityRole="tablist"
              style={[
                styles.scopeRow,
                {
                  backgroundColor: colors.card,
                  borderTopColor: colors.border,
                  paddingHorizontal: rl.horizontalPadding,
                },
              ]}
            >
              {(['all', 'friends'] as Scope[]).map((s) => {
                const selected = scope === s;
                const label = s === 'all' ? ui.allScope : ui.friendsScope;
                return (
                  <TouchableOpacity
                    key={s}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={label}
                    style={[
                      styles.scopePill,
                      {
                        backgroundColor: selected ? safeHexAlpha(primaryHex, '1F') : colors.backgroundSecondary,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setScope(s);
                    }}
                  >
                    <Text
                      style={[
                        styles.scopePillText,
                        { color: selected ? colors.primary : colors.textSecondary },
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </View>

      {/* My rank & identity card */}
      <TouchableOpacity
        activeOpacity={0.82}
        accessibilityRole="button"
        accessibilityLabel={`${myProfileDisplay.displayName}${myDisplayRow?.disambiguator ? ` ${myDisplayRow.disambiguator}` : ''}, ${ui.viewCurve}`}
        onPress={() => handleOpenPractitionerCard(myDisplayRow || myFallbackRow)}
        style={[
          styles.myRankCard,
          {
            backgroundColor: colors.card,
            borderColor: safeHexAlpha(primaryHex, '55'),
            marginHorizontal: rl.horizontalPadding,
            width: rl.isDualColumn ? headerMaxWidth - rl.horizontalPadding * 2 : undefined,
            maxWidth: headerMaxWidth,
            alignSelf: rl.isDualColumn ? 'center' : undefined,
          },
        ]}
      >
        <View style={styles.myProfileRow}>
          <View
            style={[
              styles.myAvatarCircle,
              rl.isNarrowCover && { width: rs(32), height: rs(32), borderRadius: rs(16), marginRight: rs(8) },
              { backgroundColor: myProfileDisplay.visual.bgColor },
            ]}
          >
            <Text style={[styles.myAvatarInitial, { color: myProfileDisplay.visual.textColor }]}>
              {myProfileDisplay.visual.initial}
            </Text>
          </View>
          <View style={styles.myProfileInfo}>
            <View style={styles.nameTopRow}>
              <Text style={[styles.myProfileName, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
                {myProfileDisplay.displayName}
              </Text>
              {myDisplayRow?.disambiguator && (
                <View
                  style={[
                    styles.tagPill,
                    {
                      backgroundColor: safeHexAlpha('#D97706', isDarkMode ? '28' : '1A'),
                      borderWidth: 1,
                      borderColor: safeHexAlpha('#D97706', isDarkMode ? '55' : '44'),
                    },
                  ]}
                >
                  <Text style={[styles.tagPillText, { color: isDarkMode ? '#FBBF24' : '#B45309' }]}>
                    {myDisplayRow.disambiguator}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.myRankSubLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              {t.yourRank}:{' '}
              <Text style={{ color: myDisplayRow ? colors.primary : colors.textSecondary, fontWeight: '700' }}>
                {myDisplayRow ? `#${myDisplayRow.rank}` : t.notRanked}
              </Text>
              {social.isConnected ? ` · ${safeTotalParticipants} ${t.totalParticipants}` : ''}
              {myTopPercent !== null ? ` · ${ui.topPct(myTopPercent)}` : ''}
            </Text>
          </View>
          <View style={[styles.myProfileActions, rl.isNarrowCover && { maxWidth: '46%', flexShrink: 1 }]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={myProfileDisplay.hasCustomNickname ? ui.editNickname : ui.setNickname}
              hitSlop={ACTION_HIT_SLOP}
              style={[
                styles.nicknamePillBtn,
                rl.isNarrowCover && { paddingHorizontal: rs(7), flexShrink: 1 },
                {
                  backgroundColor: myProfileDisplay.hasCustomNickname
                    ? colors.backgroundSecondary
                    : safeHexAlpha(primaryHex, '1A'),
                  borderColor: myProfileDisplay.hasCustomNickname
                    ? colors.border
                    : safeHexAlpha(primaryHex, '55'),
                },
              ]}
              onPress={openNicknameModal}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[
                  styles.nicknamePillText,
                  {
                    color: myProfileDisplay.hasCustomNickname
                      ? colors.text
                      : colors.primary,
                  },
                ]}
              >
                {myProfileDisplay.hasCustomNickname ? '✏️' : `✏️ ${ui.setNickname}`}
              </Text>
            </TouchableOpacity>

            {(isMeInPodium || (myListIndex >= 0 && (podiumRows.length === 3 || myListIndex >= 3))) && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={ui.jumpToMe}
                hitSlop={ACTION_HIT_SLOP}
                style={[
                  styles.jumpPillBtn,
                  rl.isNarrowCover && { paddingHorizontal: rs(7), flexShrink: 1 },
                  { backgroundColor: colors.primary },
                ]}
                onPress={handleJumpToMe}
              >
                <Text style={styles.jumpPillText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  ↓ {ui.jumpToMe}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        <Text style={[styles.tapCurveHintText, { color: colors.primary }]} numberOfLines={1}>
          📈 {ui.tapCurveHint}
        </Text>
      </TouchableOpacity>

      {!social.isConnected && (
        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          accessibilityLabel={ui.offlineBanner}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            social.connect();
          }}
          style={[
            styles.offlineBanner,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              marginHorizontal: rl.horizontalPadding,
              width: rl.isDualColumn ? headerMaxWidth - rl.horizontalPadding * 2 : undefined,
              maxWidth: headerMaxWidth,
              alignSelf: rl.isDualColumn ? 'center' : undefined,
            },
          ]}
        >
          <Text style={[styles.offlineBannerText, { color: colors.textSecondary }]}>
            {ui.offlineBanner}
          </Text>
        </TouchableOpacity>
      )}

      {/* Search practitioner filter */}
      {(displayRows.length >= 6 || isSearching) && (
        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              marginHorizontal: rl.horizontalPadding,
              width: rl.isDualColumn ? headerMaxWidth - rl.horizontalPadding * 2 : undefined,
              maxWidth: headerMaxWidth,
              alignSelf: rl.isDualColumn ? 'center' : undefined,
            },
          ]}
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            maxLength={40}
            placeholder={ui.searchPlaceholder}
            placeholderTextColor={colors.textSecondary}
            keyboardAppearance={isDarkMode ? 'dark' : 'light'}
            selectionColor={colors.primary}
            autoComplete="off"
            textContentType="none"
            importantForAutofill="no"
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
            autoCorrect={false}
            spellCheck={false}
            autoCapitalize="none"
            clearButtonMode="never"
            accessibilityLabel={ui.searchPlaceholder}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {isSearching && (
            <>
              <Text style={[styles.searchCountText, { color: colors.textSecondary }]}>
                {ui.foundCount(filteredRows.length)}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={ui.clearSearch}
                hitSlop={ACTION_HIT_SLOP}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setSearchQuery('');
                }}
                style={[styles.searchClearBtn, { backgroundColor: colors.backgroundSecondary }]}
              >
                <Text style={[styles.searchClearText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {/* Leaderboard list */}
      <FlatList
        ref={flatListRef}
        data={listRows}
        keyExtractor={extractLeaderboardRowKey}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={podiumHeaderElement}
        contentContainerStyle={listContentStyle}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
        initialNumToRender={15}
        maxToRenderPerBatch={15}
        windowSize={7}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        refreshControl={refreshControlElement}
        ListEmptyComponent={listEmptyElement}
      />

      {/* Practitioner Card + Interactive Practice Curve Modal */}
      <PractitionerCardModal
        visible={practitionerCardVisible}
        row={activeSelectedRow}
        initialMetric={category === 'fasting' ? 'fasting' : 'meditation'}
        isFriend={Boolean(activeSelectedRow && friendIdSet.has(activeSelectedRow.entry.userId))}
        isRequestSent={Boolean(activeSelectedRow && sentRequestIds[activeSelectedRow.entry.userId])}
        hasPrev={selectedCardIndex > 0}
        hasNext={selectedCardIndex >= 0 && selectedCardIndex < filteredRows.length - 1}
        positionLabel={
          selectedCardIndex >= 0 ? `${selectedCardIndex + 1}/${filteredRows.length}` : undefined
        }
        onPrev={handlePrevPractitionerCard}
        onNext={handleNextPractitionerCard}
        onClose={handleClosePractitionerCard}
        onEditMyNickname={handleEditNicknameFromCard}
        onOpenFriendDetail={handleOpenFriendDetailFromCard}
        onFriendRequestSent={handleFriendRequestSentFromCard}
      />

      {/* Nickname setup modal */}
      {nicknameModalVisible && (
        <Modal
          visible={nicknameModalVisible}
          transparent
          statusBarTranslucent
          animationType="fade"
          supportedOrientations={ALL_MODAL_ORIENTATIONS}
          onRequestClose={() => setNicknameModalVisible(false)}
        >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.modalBackdrop, { paddingLeft: Math.max(rs(24), insets.left), paddingRight: Math.max(rs(24), insets.right) }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setNicknameModalVisible(false)}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                maxWidth: Math.min(rl.modalMaxWidth, 460),
                marginBottom: Math.max(0, insets.bottom),
              },
            ]}
          >
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{ui.yourNickname}</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              {ui.shownDesc}
            </Text>
            <TextInput
              value={nicknameDraft}
              onChangeText={setNicknameDraft}
              placeholder={ui.nicknamePlaceholder}
              placeholderTextColor={colors.textSecondary}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={ui.nicknamePlaceholder}
              maxLength={20}
              autoFocus
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleSaveNickname}
              style={[
                styles.modalInput,
                {
                  color: colors.text,
                  backgroundColor: colors.backgroundSecondary,
                  borderColor: colors.border,
                  marginBottom: nicknameAvailability.status !== 'empty' ? vs(6) : vs(10),
                },
              ]}
            />
            {nicknameAvailability.status !== 'empty' && (
              <Text
                style={{
                  fontSize: fs(11.5),
                  fontWeight: '600',
                  marginBottom: vs(10),
                  color:
                    nicknameAvailability.status === 'available'
                      ? colors.success || '#2E7D32'
                      : colors.warning || '#C87A19',
                }}
              >
                {nicknameAvailability.status === 'available'
                  ? `✓ ${isHant ? '該法號可用' : isZh ? '该法号可用' : tx(language, 'Name available')}`
                  : nicknameAvailability.status === 'placeholder'
                  ? `⚠ ${isHant ? '通用佔位名將自動分配唯一雅號' : isZh ? '通用占位名将自动分配唯一雅号' : tx(language, 'Generic placeholder name')}`
                  : `⚠ ${isHant ? `排行榜已有 ${nicknameAvailability.takenByCount} 位道友使用此名（將附尾標區分）` : isZh ? `排行榜已有 ${nicknameAvailability.takenByCount} 位道友使用此名（将附尾标区分）` : tx(language, 'Already used on leaderboard')}`}
              </Text>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '隨機生成不重名雅號' : isZh ? '随机生成不重名雅号' : tx(language, 'Random Name')}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                const nextSeed = nicknameSeed + 101;
                setNicknameSeed(nextSeed);
                setNicknameDraft(
                  pickUniqueCallsignSuggestion([...existingLeaderboardNames, nicknameDraft], language, nextSeed),
                );
              }}
              style={[
                styles.modalBtn,
                {
                  backgroundColor: colors.backgroundSecondary,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  marginBottom: vs(12),
                },
              ]}
            >
              <Text style={[styles.modalBtnText, { color: colors.primary, fontWeight: '700' }]}>
                🎲 {isHant ? '隨機不重名雅號' : isZh ? '随机不重名雅号' : tx(language, 'Random Name')}
              </Text>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={ui.cancel}
                style={[styles.modalBtn, { backgroundColor: colors.backgroundSecondary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setNicknameModalVisible(false);
                }}
              >
                <Text style={[styles.modalBtnText, { color: colors.text }]}>{ui.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={ui.save}
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveNickname}
              >
                <Text style={[styles.modalBtnText, { color: '#fff' }]}>{ui.save}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  friendRequestBar: {
    marginHorizontal: responsiveSize.spacing.md,
    marginTop: vs(8),
    padding: responsiveSize.spacing.md,
    borderRadius: responsiveSize.borderRadius.lg,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  friendRequestTitle: {
    fontSize: fs(14),
    fontWeight: '600',
    marginBottom: vs(8),
  },
  friendRequestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: vs(6),
  },
  friendRequestName: {
    fontSize: fs(14),
    flex: 1,
  },
  friendRequestButtons: {
    flexDirection: 'row',
    gap: rs(8),
  },
  friendRequestBtn: {
    paddingHorizontal: rs(12),
    paddingVertical: vs(5),
    borderRadius: responsiveSize.borderRadius.md,
  },
  friendRequestBtnText: {
    color: '#fff',
    fontSize: fs(12),
    fontWeight: '600',
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: responsiveSize.spacing.md,
    paddingTop: vs(10),
    paddingBottom: vs(4),
  },
  tab: {
    flex: 1,
    paddingVertical: vs(8),
    alignItems: 'center',
    borderRadius: responsiveSize.borderRadius.md,
    marginHorizontal: rs(4),
  },
  tabText: {
    fontSize: fs(14),
    fontWeight: '500',
  },
  categoryTab: {
    flex: 1,
    paddingVertical: vs(10),
    alignItems: 'center',
    borderRadius: responsiveSize.borderRadius.md,
    marginHorizontal: rs(4),
    marginBottom: vs(8),
  },
  categoryTabText: {
    fontSize: fs(15),
    fontWeight: '600',
  },
  myRankCard: {
    marginHorizontal: responsiveSize.spacing.md,
    marginVertical: vs(8),
    paddingHorizontal: responsiveSize.spacing.md,
    paddingVertical: vs(10),
    borderRadius: responsiveSize.borderRadius.lg,
    borderWidth: 1,
  },
  myProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  myAvatarCircle: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: rs(10),
  },
  myAvatarInitial: {
    fontSize: fs(16),
    fontWeight: '700',
  },
  myProfileInfo: {
    flex: 1,
    minWidth: 0,
    marginRight: rs(8),
  },
  myProfileName: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  myRankSubLabel: {
    fontSize: fs(12),
    marginTop: vs(2),
    fontVariant: ['tabular-nums'],
  },
  myProfileActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: rs(6),
  },
  nicknamePillBtn: {
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
    borderRadius: responsiveSize.borderRadius.md,
    borderWidth: 1,
  },
  nicknamePillText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  jumpPillBtn: {
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
    borderRadius: responsiveSize.borderRadius.md,
  },
  jumpPillText: {
    color: '#fff',
    fontSize: fs(12),
    fontWeight: '600',
  },
  podiumSection: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: rs(8),
    marginTop: vs(6),
    marginBottom: vs(12),
  },
  podiumCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: vs(10),
    paddingHorizontal: rs(6),
    borderRadius: responsiveSize.borderRadius.lg,
    borderWidth: 1,
  },
  podiumCardFirst: {
    paddingTop: vs(14),
    paddingBottom: vs(12),
    borderWidth: 1.5,
  },
  podiumCardSide: {
    marginTop: vs(10),
  },
  podiumMedal: {
    fontSize: fs(18),
    marginBottom: vs(4),
  },
  podiumMedalFirst: {
    fontSize: fs(22),
  },
  podiumAvatar: {
    position: 'relative',
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(6),
  },
  podiumOnlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: rs(11),
    height: rs(11),
    borderRadius: rs(5.5),
    backgroundColor: '#2E7D32',
    borderWidth: 1.5,
  },
  podiumAvatarFirst: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(22),
  },
  podiumAvatarText: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  podiumAvatarTextFirst: {
    fontSize: fs(18),
  },
  podiumName: {
    fontSize: fs(13),
    fontWeight: '600',
    textAlign: 'center',
  },
  podiumTag: {
    fontSize: fs(10),
    marginTop: vs(1),
    fontVariant: ['tabular-nums'],
  },
  podiumTagSpacer: {
    height: vs(13),
  },
  podiumValue: {
    fontSize: fs(13),
    fontWeight: '700',
    marginTop: vs(4),
    fontVariant: ['tabular-nums'],
  },
  podiumActionHint: {
    fontSize: fs(10),
    fontWeight: '600',
    marginTop: vs(3),
  },
  listContent: {
    paddingHorizontal: responsiveSize.spacing.md,
    paddingBottom: vs(24),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: vs(10),
    paddingHorizontal: responsiveSize.spacing.md,
    borderRadius: responsiveSize.borderRadius.md,
    borderWidth: 1,
    marginBottom: vs(6),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  rankContainer: {
    width: rs(36),
    alignItems: 'center',
  },
  rankText: {
    fontSize: fs(14),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  avatarCircle: {
    position: 'relative',
    width: rs(34),
    height: rs(34),
    borderRadius: rs(17),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: rs(4),
    marginRight: rs(8),
  },
  rowOnlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    backgroundColor: '#2E7D32',
    borderWidth: 1.5,
  },
  avatarInitial: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  nameContainer: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    marginRight: rs(6),
  },
  nameTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameText: {
    fontSize: fs(14),
    fontWeight: '600',
    flexShrink: 1,
    minWidth: 0,
  },
  tagPill: {
    marginLeft: rs(5),
    paddingHorizontal: rs(5),
    paddingVertical: vs(1),
    borderRadius: 6,
    flexShrink: 0,
  },
  tagPillText: {
    fontSize: fs(10),
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  meBadge: {
    marginLeft: rs(6),
    paddingHorizontal: rs(6),
    paddingVertical: vs(1),
    borderRadius: 6,
    flexShrink: 0,
  },
  meLabel: {
    fontSize: fs(10),
    fontWeight: '700',
  },
  streakSubText: {
    fontSize: fs(11),
    marginTop: vs(2),
    fontVariant: ['tabular-nums'],
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: rs(4),
    marginRight: rs(6),
  },
  valueText: {
    fontSize: fs(14),
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  curvePill: {
    paddingHorizontal: rs(5),
    paddingVertical: vs(2),
    borderRadius: 6,
  },
  curveChevron: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  tapCurveHintText: {
    fontSize: fs(11),
    fontWeight: '600',
    marginTop: vs(6),
  },
  offlineBanner: {
    marginHorizontal: responsiveSize.spacing.md,
    marginBottom: vs(8),
    paddingHorizontal: rs(12),
    paddingVertical: vs(8),
    borderRadius: responsiveSize.borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  offlineBannerText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: responsiveSize.spacing.md,
    marginBottom: vs(8),
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
    borderRadius: responsiveSize.borderRadius.md,
    borderWidth: 1,
  },
  searchIcon: {
    fontSize: fs(13),
    marginRight: rs(6),
  },
  searchInput: {
    flex: 1,
    fontSize: fs(13.5),
    paddingVertical: 0,
  },
  scopeRow: {
    flexDirection: 'row',
    paddingHorizontal: responsiveSize.spacing.md,
    paddingTop: vs(2),
    paddingBottom: vs(8),
    gap: rs(8),
  },
  scopePill: {
    paddingHorizontal: rs(12),
    paddingVertical: vs(5),
    borderRadius: 999,
    borderWidth: 1,
  },
  scopePillText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  searchCountText: {
    fontSize: fs(11),
    fontWeight: '600',
    marginRight: rs(6),
  },
  searchClearBtn: {
    width: rs(20),
    height: rs(20),
    borderRadius: rs(10),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: rs(6),
  },
  searchClearText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  actionContainer: {
    marginLeft: rs(2),
  },
  actionButton: {
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
    borderRadius: responsiveSize.borderRadius.md,
  },
  actionText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: vs(80),
  },
  emptyText: {
    fontSize: fs(15),
  },
  emptyActionBtn: {
    marginTop: vs(12),
    paddingHorizontal: rs(16),
    paddingVertical: vs(8),
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyActionText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: rs(24),
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: responsiveSize.borderRadius.lg,
    borderWidth: 1,
    padding: rs(18),
  },
  modalTitle: {
    fontSize: fs(17),
    fontWeight: '700',
    marginBottom: vs(4),
  },
  modalSubtitle: {
    fontSize: fs(12),
    marginBottom: vs(12),
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: responsiveSize.borderRadius.md,
    paddingHorizontal: rs(12),
    paddingVertical: vs(10),
    fontSize: fs(15),
    marginBottom: vs(14),
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: rs(10),
  },
  modalBtn: {
    paddingHorizontal: rs(16),
    paddingVertical: vs(9),
    borderRadius: responsiveSize.borderRadius.md,
  },
  modalBtnText: {
    fontSize: fs(14),
    fontWeight: '600',
  },
});
