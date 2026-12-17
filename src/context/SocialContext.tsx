import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from 'react';
import type {
  OnlineUser,
  FriendRequest,
  Friend,
  SharedStats,
  LeaderboardEntry,
  FriendEncouragement,
  SilentGestureType,
  SilentRoomCounts,
  SilentGestureEvent,
  BuddyChallenge,
  RepairCardGift,
} from '../types';
import {
  getLocalDateString,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from '../utils/date';
import { usePartyKit } from '../hooks/usePartyKit';
import {
  getOrCreateUserId,
  getNickname,
  saveNickname as storageSaveNickname,
  getFriendsList,
  saveFriend as storageSaveFriend,
  removeFriend as storageRemoveFriend,
} from '../services/storage';
import { calculatePeriodStats } from '../utils/leaderboardStats';
import { buildPractitionerCurvePayload } from '../utils/practitionerCurve';
import {
  formatTempleAffiliationBadge,
  getTempleAffiliationRoleMeta,
  isValidTempleAffiliation,
} from '../utils/templeAffiliation';
import { getSacredSiteById } from '../data/sacredSites';
import { getLocalizedSacredSite } from '../utils/sacredSiteLocale';
import { stripInvisibleChars } from '../utils/leaderboardDisplay';
import { useApp } from './AppContext';

interface LeaderboardData {
  fasting: {
    weekly: LeaderboardEntry[];
    monthly: LeaderboardEntry[];
    yearly: LeaderboardEntry[];
  };
  meditation: {
    weekly: LeaderboardEntry[];
    monthly: LeaderboardEntry[];
    yearly: LeaderboardEntry[];
  };
}

interface SocialContextType {
  isConnected: boolean;
  userId: string;
  nickname: string;

  onlineUsers: OnlineUser[];
  onlineCount: number;

  updateNickname: (name: string) => void;

  friends: Friend[];
  friendRequests: FriendRequest[];
  friendEncouragements: FriendEncouragement[];
  sendFriendRequest: (toUserId: string) => boolean;
  respondToFriendRequest: (requestId: string, fromUserId: string, accept: boolean) => Promise<boolean>;
  removeFriend: (userId: string) => void;
  sendFriendEncouragement: (toUserId: string, toNickname: string, kind?: FriendEncouragement['kind']) => Promise<boolean>;

  shareMyStats: (stats: SharedStats) => void;
  getFriendStats: (userId: string) => void;
  friendStatsMap: Record<string, SharedStats>;
  statsNotFoundMap: Record<string, boolean>;

  connect: () => void;
  disconnect: () => void;
  goOnline: (activity: OnlineUser['activity']) => void;
  goOffline: () => void;

  leaderboardData: LeaderboardData;
  totalParticipants: number;
  publishLeaderboardStats: (entry: LeaderboardEntry) => void;
  requestLeaderboard: (category: 'fasting' | 'meditation', period: 'weekly' | 'monthly' | 'yearly') => void;

  silentRoomCounts: SilentRoomCounts;
  silentRoomTodayCounts: SilentRoomCounts;
  recentSilentGestures: SilentGestureEvent[];
  sendSilentGesture: (gesture: SilentGestureType) => void;

  buddyChallenges: BuddyChallenge[];
  pendingRepairGifts: RepairCardGift[];
  startBuddyChallenge: (toUserId: string, toNickname: string, durationDays: 7 | 21) => void;
  lightBuddyLamp: (partnerUserId: string, date?: string) => void;
  giftRepairCard: (toUserId: string) => Promise<boolean>;
}

const SocialContext = createContext<SocialContextType | null>(null);

function trimIdSet(set: Set<string>, maxSize = 500, keepSize = 250): void {
  if (set.size <= maxSize) return;
  const excess = set.size - keepSize;
  let removed = 0;
  for (const id of set) {
    set.delete(id);
    removed += 1;
    if (removed >= excess) break;
  }
}

export function useSocial(): SocialContextType {
  const ctx = useContext(SocialContext);
  if (!ctx) throw new Error('useSocial must be used within SocialProvider');
  return ctx;
}

export function SocialProvider({ children }: { children: ReactNode }) {
  const partykit = usePartyKit();
  const {
    connect: partykitConnect,
    disconnect: partykitDisconnect,
    sendOnline: partykitSendOnline,
    sendOffline: partykitSendOffline,
    updateNickname: partykitUpdateNickname,
    sendFriendRequest: partykitSendFriendRequest,
    respondToFriendRequest: partykitRespondToFriendRequest,
    sendFriendEncouragement: partykitSendFriendEncouragement,
    getStats: partykitGetStats,
    requestLeaderboard: partykitRequestLeaderboard,
    sendSilentGesture: partykitSendSilentGesture,
    startBuddyChallenge: partykitStartBuddyChallenge,
    lightBuddyLamp: partykitLightBuddyLamp,
    giftRepairCard: partykitGiftRepairCard,
    claimRepairCardGifts: partykitClaimRepairCardGifts,
    publishLeaderboardStats: publishLeaderboard,
    shareStats: shareStatsToServer,
    requestFriends,
    remoteFriends,
  } = partykit;
  const friendRequestsRef = useRef<FriendRequest[]>(partykit.friendRequests);
  useEffect(() => {
    friendRequestsRef.current = partykit.friendRequests;
  }, [partykit.friendRequests]);
  const {
    isLoading,
    stats,
    settings,
    checkInRecords,
    practiceRecords,
    recordFriendEncouragement,
    recordReceivedFriendEncouragement,
    consumeRepairCardForGift,
    receiveRepairCardGifts,
  } = useApp();

  const [userId, setUserId] = useState('');
  const [nickname, setNickname] = useState('');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const lastLeaderboardPublishRef = useRef('');
  const lastSharedStatsRef = useRef('');
  const processedEncouragementIdsRef = useRef<Set<string>>(new Set());
  const giftingRepairRef = useRef(false);
  const partykitConnectedRef = useRef(partykit.isConnected);
  partykitConnectedRef.current = partykit.isConnected;
  const receiveRepairCardGiftsRef = useRef(receiveRepairCardGifts);
  receiveRepairCardGiftsRef.current = receiveRepairCardGifts;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [id, name, list] = await Promise.all([
          getOrCreateUserId(),
          getNickname(),
          getFriendsList(),
        ]);
        if (!active) return;
        setUserId(id);
        setNickname(name);
        setFriends(list);
      } catch {
        // Non-fatal storage hydration fallback
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auto-connect only after initial identity, nickname, and friends hydrate
  useEffect(() => {
    if (hydrated && userId) {
      partykitConnect(userId, nickname);
    }
  }, [hydrated, userId]);

  useEffect(() => {
    if (partykit.isConnected && userId) {
      requestFriends(userId);
    }
  }, [partykit.isConnected, userId, requestFriends]);

  useEffect(() => {
    if (remoteFriends.length === 0) return;

    const remoteMap = new Map<string, Friend>();
    for (const r of remoteFriends) {
      if (r.userId) remoteMap.set(r.userId, r);
    }
    const localFriendIds = new Set(friends.map((local) => local.userId));
    const missing = Array.from(remoteMap.values()).filter(
      (remote) => !localFriendIds.has(remote.userId)
    );
    const toPersist: Friend[] = [...missing];
    let hasRename = false;
    const updatedExisting = friends.map((local) => {
      const remote = remoteMap.get(local.userId);
      const nextNick = (remote?.nickname || '').trim();
      if (nextNick && nextNick !== (local.nickname || '').trim()) {
        hasRename = true;
        const updatedFriend = { ...local, nickname: nextNick };
        toPersist.push(updatedFriend);
        return updatedFriend;
      }
      return local;
    });
    if (missing.length === 0 && !hasRename) return;

    setFriends([...updatedExisting, ...missing]);
    toPersist.forEach((friend) => {
      void storageSaveFriend(friend).catch(() => {});
    });
  }, [remoteFriends, friends]);

  useEffect(() => {
    if (!partykit.isConnected) {
      lastLeaderboardPublishRef.current = '';
      lastSharedStatsRef.current = '';
    }
  }, [partykit.isConnected]);

  const connect = useCallback(() => {
    if (userId) {
      partykitConnect(userId, nickname);
    }
  }, [userId, nickname, partykitConnect]);

  const disconnect = useCallback(() => {
    partykitDisconnect();
  }, [partykitDisconnect]);

  const goOnline = useCallback((activity: OnlineUser['activity']) => {
    if (!userId) return;
    partykitSendOnline(userId, nickname, activity);
  }, [userId, nickname, partykitSendOnline]);

  const goOffline = useCallback(() => {
    if (!userId) return;
    partykitSendOffline(userId);
  }, [userId, partykitSendOffline]);

  const updateNickname = useCallback(async (name: string) => {
    const normalized = stripInvisibleChars(name)
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 20);
    setNickname(normalized);
    try {
      await storageSaveNickname(normalized);
    } catch {
      // Non-fatal storage error
    }
    if (userId) {
      partykitUpdateNickname(userId, normalized);
    }
  }, [userId, partykitUpdateNickname]);

  const handleSendFriendRequest = useCallback((toUserId: string): boolean => {
    if (!partykit.isConnected || !userId || !toUserId || toUserId === userId) return false;
    partykitSendFriendRequest(userId, nickname, toUserId);
    return true;
  }, [partykit.isConnected, userId, nickname, partykitSendFriendRequest]);

  const handleRespondToFriendRequest = useCallback(async (requestId: string, fromUserId: string, accept: boolean): Promise<boolean> => {
    if (!partykit.isConnected || !userId || !fromUserId) return false;
    partykitRespondToFriendRequest(requestId, fromUserId, userId, accept);

    if (accept) {
      const request = friendRequestsRef.current.find((r) => r.id === requestId);
      const newFriend: Friend = {
        userId: fromUserId,
        nickname: stripInvisibleChars(request?.fromNickname || '').trim(),
        addedAt: Date.now(),
      };
      setFriends((prev) => {
        if (prev.some((f) => f.userId === fromUserId)) return prev;
        void storageSaveFriend(newFriend).catch(() => {});
        return [...prev, newFriend];
      });
    }
    return true;
  }, [partykit.isConnected, userId, partykitRespondToFriendRequest]);

  const handleRemoveFriend = useCallback(async (friendUserId: string) => {
    setFriends((prev) => prev.filter((f) => f.userId !== friendUserId));
    try {
      await storageRemoveFriend(friendUserId);
    } catch {
      // Non-fatal storage error
    }
  }, []);

  const handleSendFriendEncouragement = useCallback(async (
    toUserId: string,
    toNickname: string,
    kind: FriendEncouragement['kind'] = 'cheer',
  ): Promise<boolean> => {
    if (!partykit.isConnected || !userId || !toUserId || toUserId === userId) return false;
    partykitSendFriendEncouragement(
      userId,
      nickname,
      toUserId,
      toNickname,
      kind,
      kind === 'streak' ? 'Keep the streak going' : 'Practice together today'
    );
    await recordFriendEncouragement(toUserId);
    return true;
  }, [partykit.isConnected, userId, nickname, partykitSendFriendEncouragement, recordFriendEncouragement]);

  const shareMyStats = useCallback((stats: SharedStats) => {
    shareStatsToServer(stats);
  }, [shareStatsToServer]);

  const getFriendStats = useCallback((friendUserId: string) => {
    partykitGetStats(friendUserId);
  }, [partykitGetStats]);

  const publishLeaderboardStats = useCallback((entry: LeaderboardEntry) => {
    publishLeaderboard(entry);
  }, [publishLeaderboard]);

  const requestLeaderboard = useCallback((category: 'fasting' | 'meditation', period: 'weekly' | 'monthly' | 'yearly') => {
    partykitRequestLeaderboard(category, period);
  }, [partykitRequestLeaderboard]);

  const sendSilentGesture = useCallback((gesture: SilentGestureType) => {
    if (!userId) return;
    partykitSendSilentGesture(userId, nickname, gesture);
  }, [userId, nickname, partykitSendSilentGesture]);

  const startBuddyChallenge = useCallback((toUserId: string, toNickname: string, durationDays: 7 | 21) => {
    if (!userId) return;
    partykitStartBuddyChallenge(userId, nickname, toUserId, toNickname, durationDays, getLocalDateString());
  }, [userId, nickname, partykitStartBuddyChallenge]);

  const lightBuddyLamp = useCallback((partnerUserId: string, date?: string) => {
    if (!userId) return;
    partykitLightBuddyLamp(userId, partnerUserId, date || getLocalDateString());
  }, [userId, partykitLightBuddyLamp]);

  const giftRepairCard = useCallback(async (toUserId: string): Promise<boolean> => {
    if (!partykit.isConnected || !userId || !toUserId || toUserId === userId) return false;
    if (giftingRepairRef.current) return false;
    giftingRepairRef.current = true;
    try {
      const consumed = await consumeRepairCardForGift();
      if (!consumed) return false;
      if (!partykitConnectedRef.current) {
        await receiveRepairCardGiftsRef.current(1).catch(() => {});
        return false;
      }
      partykitGiftRepairCard(userId, nickname, toUserId);
      return true;
    } finally {
      giftingRepairRef.current = false;
    }
  }, [partykit.isConnected, userId, nickname, partykitGiftRepairCard, consumeRepairCardForGift]);

  const processedGiftIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!userId || partykit.pendingRepairGifts.length === 0) return;
    if (processedGiftIdsRef.current.size > 500) trimIdSet(processedGiftIdsRef.current);
    const unclaimed = partykit.pendingRepairGifts.filter((g) => !processedGiftIdsRef.current.has(g.id));
    if (unclaimed.length === 0) return;
    unclaimed.forEach((g) => processedGiftIdsRef.current.add(g.id));
    void (async () => {
      try {
        await receiveRepairCardGifts(unclaimed.length);
        partykitClaimRepairCardGifts(userId);
      } catch {
        unclaimed.forEach((g) => processedGiftIdsRef.current.delete(g.id));
      }
    })();
  }, [userId, partykit.pendingRepairGifts, partykitClaimRepairCardGifts, receiveRepairCardGifts]);

  useEffect(() => {
    if (isLoading || !partykit.isConnected || !userId) return;

    const entry = calculatePeriodStats(
      userId,
      nickname,
      checkInRecords,
      practiceRecords,
      stats.currentStreak,
    );
    const publishKey = JSON.stringify({
      userId: entry.userId,
      nickname: entry.nickname,
      currentStreak: entry.currentStreak,
      fastingDaysThisWeek: entry.fastingDaysThisWeek,
      fastingDaysThisMonth: entry.fastingDaysThisMonth,
      fastingDaysThisYear: entry.fastingDaysThisYear,
      meditationMinutesThisWeek: entry.meditationMinutesThisWeek,
      meditationMinutesThisMonth: entry.meditationMinutesThisMonth,
      meditationMinutesThisYear: entry.meditationMinutesThisYear,
      meditationDaysThisMonth: entry.meditationDaysThisMonth,
      meditationDaysThisYear: entry.meditationDaysThisYear,
      sessionCountThisWeek: entry.sessionCountThisWeek,
    });
    if (publishKey === lastLeaderboardPublishRef.current) return;

    lastLeaderboardPublishRef.current = publishKey;
    publishLeaderboard(entry);
  }, [
    isLoading,
    partykit.isConnected,
    userId,
    nickname,
    checkInRecords,
    practiceRecords,
    stats.currentStreak,
    publishLeaderboard,
  ]);

  useEffect(() => {
    if (isLoading || !partykit.isConnected || !userId) return;

    const { dailyCurve, monthlyCurve, practiceStartDate } = buildPractitionerCurvePayload(
      checkInRecords,
      practiceRecords,
    );

    let practitionerTag: string | undefined;
    if (isValidTempleAffiliation(settings.templeAffiliation)) {
      const aff = settings.templeAffiliation;
      const isZhLoc = isChineseLanguage(settings.language);
      const site = aff.siteId ? getSacredSiteById(aff.siteId) || null : null;
      const siteName = site ? getLocalizedSacredSite(site, settings.language).displayName : null;
      const badge = formatTempleAffiliationBadge(aff, siteName, settings.language);
      if (badge) {
        practitionerTag = badge.slice(0, 32);
      } else {
        const meta = getTempleAffiliationRoleMeta(aff.role);
        const fallbackLabel = isTraditionalChineseLanguage(settings.language)
          ? meta.shortZhHant
          : isZhLoc
          ? meta.shortZh
          : isSpanishLanguage(settings.language)
          ? meta.shortEs
          : meta.shortEn;
        practitionerTag = `${meta.icon} ${fallbackLabel}`.slice(0, 32);
      }
    }

    const corePayload: SharedStats = {
      userId,
      nickname,
      streak: stats.currentStreak,
      totalMeditationMinutes: stats.totalMeditationMinutes,
      totalMerit: stats.totalMerit,
      meditationSessionCount: stats.meditationSessionCount,
      longestMeditationSession: stats.longestMeditationSession,
      totalMeditationDays: stats.totalMeditationDays,
      totalFastingDays: stats.completedDays,
      longestStreak: stats.longestStreak,
      practitionerTag,
      practiceStartDate,
      dailyCurve,
      monthlyCurve,
    };
    const sharedKey = JSON.stringify(corePayload);
    if (sharedKey === lastSharedStatsRef.current) return;

    lastSharedStatsRef.current = sharedKey;
    shareStatsToServer({
      ...corePayload,
      updatedAt: Date.now(),
    });
  }, [
    isLoading,
    partykit.isConnected,
    userId,
    nickname,
    checkInRecords,
    practiceRecords,
    settings.templeAffiliation,
    settings.language,
    stats.currentStreak,
    stats.totalMeditationMinutes,
    stats.totalMerit,
    stats.meditationSessionCount,
    stats.longestMeditationSession,
    stats.totalMeditationDays,
    stats.completedDays,
    stats.longestStreak,
    shareStatsToServer,
  ]);

  useEffect(() => {
    if (!userId || partykit.friendEncouragements.length === 0) return;
    if (processedEncouragementIdsRef.current.size > 500) trimIdSet(processedEncouragementIdsRef.current);
    partykit.friendEncouragements
      .filter((item) => item.toUserId === userId)
      .forEach((item) => {
        const key = item.id || `${item.fromUserId}_${item.timestamp}`;
        if (processedEncouragementIdsRef.current.has(key)) return;
        processedEncouragementIdsRef.current.add(key);
        void recordReceivedFriendEncouragement(item).catch(() => {});
      });
  }, [userId, partykit.friendEncouragements, recordReceivedFriendEncouragement]);

  const latestSocialActionsRef = useRef({
    updateNickname,
    sendFriendRequest: handleSendFriendRequest,
    respondToFriendRequest: handleRespondToFriendRequest,
    removeFriend: handleRemoveFriend,
    sendFriendEncouragement: handleSendFriendEncouragement,
    shareMyStats,
    getFriendStats,
    connect,
    disconnect,
    goOnline,
    goOffline,
    publishLeaderboardStats,
    requestLeaderboard,
    sendSilentGesture,
    startBuddyChallenge,
    lightBuddyLamp,
    giftRepairCard,
  });
  latestSocialActionsRef.current = {
    updateNickname,
    sendFriendRequest: handleSendFriendRequest,
    respondToFriendRequest: handleRespondToFriendRequest,
    removeFriend: handleRemoveFriend,
    sendFriendEncouragement: handleSendFriendEncouragement,
    shareMyStats,
    getFriendStats,
    connect,
    disconnect,
    goOnline,
    goOffline,
    publishLeaderboardStats,
    requestLeaderboard,
    sendSilentGesture,
    startBuddyChallenge,
    lightBuddyLamp,
    giftRepairCard,
  };

  const stableSocialActions = useMemo(
    () => ({
      updateNickname: (name: string) => latestSocialActionsRef.current.updateNickname(name),
      sendFriendRequest: (toUserId: string) => latestSocialActionsRef.current.sendFriendRequest(toUserId),
      respondToFriendRequest: (requestId: string, fromUserId: string, accept: boolean) =>
        latestSocialActionsRef.current.respondToFriendRequest(requestId, fromUserId, accept),
      removeFriend: (friendUserId: string) => latestSocialActionsRef.current.removeFriend(friendUserId),
      sendFriendEncouragement: (
        toUserId: string,
        toNickname: string,
        kind?: FriendEncouragement['kind']
      ) => latestSocialActionsRef.current.sendFriendEncouragement(toUserId, toNickname, kind),
      shareMyStats: (stats: SharedStats) => latestSocialActionsRef.current.shareMyStats(stats),
      getFriendStats: (friendUserId: string) => latestSocialActionsRef.current.getFriendStats(friendUserId),
      connect: () => latestSocialActionsRef.current.connect(),
      disconnect: () => latestSocialActionsRef.current.disconnect(),
      goOnline: (activity: OnlineUser['activity']) => latestSocialActionsRef.current.goOnline(activity),
      goOffline: () => latestSocialActionsRef.current.goOffline(),
      publishLeaderboardStats: (entry: LeaderboardEntry) =>
        latestSocialActionsRef.current.publishLeaderboardStats(entry),
      requestLeaderboard: (
        category: 'fasting' | 'meditation',
        period: 'weekly' | 'monthly' | 'yearly'
      ) => latestSocialActionsRef.current.requestLeaderboard(category, period),
      sendSilentGesture: (gesture: SilentGestureType) =>
        latestSocialActionsRef.current.sendSilentGesture(gesture),
      startBuddyChallenge: (toUserId: string, toNickname: string, durationDays: 7 | 21) =>
        latestSocialActionsRef.current.startBuddyChallenge(toUserId, toNickname, durationDays),
      lightBuddyLamp: (partnerUserId: string, date?: string) =>
        latestSocialActionsRef.current.lightBuddyLamp(partnerUserId, date),
      giftRepairCard: (toUserId: string) => latestSocialActionsRef.current.giftRepairCard(toUserId),
    }),
    []
  );

  const value: SocialContextType = useMemo(
    () => ({
      isConnected: partykit.isConnected,
      userId,
      nickname,
      onlineUsers: partykit.onlineUsers,
      onlineCount: partykit.onlineCount,
      friendRequests: partykit.friendRequests,
      friendEncouragements: partykit.friendEncouragements,
      friends,
      friendStatsMap: partykit.friendStatsMap,
      statsNotFoundMap: partykit.statsNotFoundMap,
      leaderboardData: partykit.leaderboardData,
      totalParticipants: partykit.totalParticipants,
      silentRoomCounts: partykit.silentRoomCounts,
      silentRoomTodayCounts: partykit.silentRoomTodayCounts,
      recentSilentGestures: partykit.recentSilentGestures,
      buddyChallenges: partykit.buddyChallenges,
      pendingRepairGifts: partykit.pendingRepairGifts,
      ...stableSocialActions,
    }),
    [
      partykit.isConnected,
      userId,
      nickname,
      partykit.onlineUsers,
      partykit.onlineCount,
      partykit.friendRequests,
      partykit.friendEncouragements,
      friends,
      partykit.friendStatsMap,
      partykit.statsNotFoundMap,
      partykit.leaderboardData,
      partykit.totalParticipants,
      partykit.silentRoomCounts,
      partykit.silentRoomTodayCounts,
      partykit.recentSilentGestures,
      partykit.buddyChallenges,
      partykit.pendingRepairGifts,
      stableSocialActions,
    ]
  );

  return (
    <SocialContext.Provider value={value}>
      {children}
    </SocialContext.Provider>
  );
}
