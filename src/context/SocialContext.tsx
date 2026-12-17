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
import { getLocalDateString } from '../utils/date';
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
  sendFriendRequest: (toUserId: string) => void;
  respondToFriendRequest: (requestId: string, fromUserId: string, accept: boolean) => void;
  removeFriend: (userId: string) => void;
  sendFriendEncouragement: (toUserId: string, toNickname: string, kind?: FriendEncouragement['kind']) => Promise<void>;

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

export function useSocial(): SocialContextType {
  const ctx = useContext(SocialContext);
  if (!ctx) throw new Error('useSocial must be used within SocialProvider');
  return ctx;
}

export function SocialProvider({ children }: { children: ReactNode }) {
  const partykit = usePartyKit();
  const publishLeaderboard = partykit.publishLeaderboardStats;
  const shareStatsToServer = partykit.shareStats;
  const requestFriends = partykit.requestFriends;
  const remoteFriends = partykit.remoteFriends;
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
      partykit.connect(userId, nickname);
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
    const missing = remoteFriends.filter(
      (remote) => remote.userId && !friends.some((local) => local.userId === remote.userId)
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
      partykit.connect(userId, nickname);
    }
  }, [userId, nickname, partykit]);

  const disconnect = useCallback(() => {
    partykit.disconnect();
  }, [partykit]);

  const goOnline = useCallback((activity: OnlineUser['activity']) => {
    partykit.sendOnline(userId, nickname, activity);
  }, [userId, nickname, partykit]);

  const goOffline = useCallback(() => {
    partykit.sendOffline(userId);
  }, [userId, partykit]);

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
      partykit.updateNickname(userId, normalized);
    }
  }, [userId, partykit]);

  const handleSendFriendRequest = useCallback((toUserId: string) => {
    if (!userId || !toUserId || toUserId === userId) return;
    partykit.sendFriendRequest(userId, nickname, toUserId);
  }, [userId, nickname, partykit]);

  const handleRespondToFriendRequest = useCallback(async (requestId: string, fromUserId: string, accept: boolean) => {
    if (!userId || !fromUserId) return;
    partykit.respondToFriendRequest(requestId, fromUserId, userId, accept);

    if (accept) {
      const request = partykit.friendRequests.find((r) => r.id === requestId);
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
  }, [userId, partykit]);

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
  ) => {
    if (!userId || !toUserId || toUserId === userId) return;
    partykit.sendFriendEncouragement(
      userId,
      nickname,
      toUserId,
      toNickname,
      kind,
      kind === 'streak' ? 'Keep the streak going' : 'Practice together today'
    );
    await recordFriendEncouragement(toUserId);
  }, [userId, nickname, partykit, recordFriendEncouragement]);

  const shareMyStats = useCallback((stats: SharedStats) => {
    partykit.shareStats(stats);
  }, [partykit]);

  const getFriendStats = useCallback((friendUserId: string) => {
    partykit.getStats(friendUserId);
  }, [partykit]);

  const publishLeaderboardStats = useCallback((entry: LeaderboardEntry) => {
    partykit.publishLeaderboardStats(entry);
  }, [partykit]);

  const requestLeaderboard = useCallback((category: 'fasting' | 'meditation', period: 'weekly' | 'monthly' | 'yearly') => {
    partykit.requestLeaderboard(category, period);
  }, [partykit]);

  const sendSilentGesture = useCallback((gesture: SilentGestureType) => {
    if (!userId) return;
    partykit.sendSilentGesture(userId, nickname, gesture);
  }, [userId, nickname, partykit]);

  const startBuddyChallenge = useCallback((toUserId: string, toNickname: string, durationDays: 7 | 21) => {
    if (!userId) return;
    partykit.startBuddyChallenge(userId, nickname, toUserId, toNickname, durationDays, getLocalDateString());
  }, [userId, nickname, partykit]);

  const lightBuddyLamp = useCallback((partnerUserId: string, date?: string) => {
    if (!userId) return;
    partykit.lightBuddyLamp(userId, partnerUserId, date || getLocalDateString());
  }, [userId, partykit]);

  const giftRepairCard = useCallback(async (toUserId: string): Promise<boolean> => {
    if (!userId || !toUserId || toUserId === userId) return false;
    const consumed = await consumeRepairCardForGift();
    if (!consumed) return false;
    partykit.giftRepairCard(userId, nickname, toUserId);
    return true;
  }, [userId, nickname, partykit, consumeRepairCardForGift]);

  const processedGiftIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!userId || partykit.pendingRepairGifts.length === 0) return;
    if (processedGiftIdsRef.current.size > 500) {
      processedGiftIdsRef.current.clear();
    }
    const unclaimed = partykit.pendingRepairGifts.filter((g) => !processedGiftIdsRef.current.has(g.id));
    if (unclaimed.length === 0) return;
    unclaimed.forEach((g) => processedGiftIdsRef.current.add(g.id));
    void (async () => {
      try {
        await receiveRepairCardGifts(unclaimed.length);
        partykit.claimRepairCardGifts(userId);
      } catch {
        unclaimed.forEach((g) => processedGiftIdsRef.current.delete(g.id));
      }
    })();
  }, [userId, partykit.pendingRepairGifts, partykit, receiveRepairCardGifts]);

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
      const isZhLoc = settings.language === 'zh' || settings.language === 'zh-Hant';
      const site = aff.siteId ? getSacredSiteById(aff.siteId) || null : null;
      const siteName = site ? (isZhLoc ? site.name : site.localName || site.name) : null;
      const badge = formatTempleAffiliationBadge(aff, siteName, settings.language);
      if (badge) {
        practitionerTag = badge.slice(0, 32);
      } else {
        const meta = getTempleAffiliationRoleMeta(aff.role);
        const fallbackLabel =
          settings.language === 'zh-Hant'
            ? meta.shortZhHant
            : settings.language === 'zh'
            ? meta.shortZh
            : settings.language === 'es'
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
    if (processedEncouragementIdsRef.current.size > 500) {
      processedEncouragementIdsRef.current.clear();
    }
    partykit.friendEncouragements
      .filter((item) => item.toUserId === userId)
      .forEach((item) => {
        const key = item.id || `${item.fromUserId}_${item.timestamp}`;
        if (processedEncouragementIdsRef.current.has(key)) return;
        processedEncouragementIdsRef.current.add(key);
        void recordReceivedFriendEncouragement(item).catch(() => {});
      });
  }, [userId, partykit.friendEncouragements, recordReceivedFriendEncouragement]);

  const isFriend = useCallback((otherUserId: string) => {
    return friends.some((f) => f.userId === otherUserId);
  }, [friends]);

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
      updateNickname,
      sendFriendRequest: handleSendFriendRequest,
      respondToFriendRequest: handleRespondToFriendRequest,
      removeFriend: handleRemoveFriend,
      sendFriendEncouragement: handleSendFriendEncouragement,
      shareMyStats,
      getFriendStats,
      friendStatsMap: partykit.friendStatsMap,
      statsNotFoundMap: partykit.statsNotFoundMap,
      connect,
      disconnect,
      goOnline,
      goOffline,
      leaderboardData: partykit.leaderboardData,
      totalParticipants: partykit.totalParticipants,
      publishLeaderboardStats,
      requestLeaderboard,
      silentRoomCounts: partykit.silentRoomCounts,
      silentRoomTodayCounts: partykit.silentRoomTodayCounts,
      recentSilentGestures: partykit.recentSilentGestures,
      sendSilentGesture,
      buddyChallenges: partykit.buddyChallenges,
      pendingRepairGifts: partykit.pendingRepairGifts,
      startBuddyChallenge,
      lightBuddyLamp,
      giftRepairCard,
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
      updateNickname,
      handleSendFriendRequest,
      handleRespondToFriendRequest,
      handleRemoveFriend,
      handleSendFriendEncouragement,
      shareMyStats,
      getFriendStats,
      partykit.friendStatsMap,
      partykit.statsNotFoundMap,
      connect,
      disconnect,
      goOnline,
      goOffline,
      partykit.leaderboardData,
      partykit.totalParticipants,
      publishLeaderboardStats,
      requestLeaderboard,
      partykit.silentRoomCounts,
      partykit.silentRoomTodayCounts,
      partykit.recentSilentGestures,
      sendSilentGesture,
      partykit.buddyChallenges,
      partykit.pendingRepairGifts,
      startBuddyChallenge,
      lightBuddyLamp,
      giftRepairCard,
    ]
  );

  return (
    <SocialContext.Provider value={value}>
      {children}
    </SocialContext.Provider>
  );
}
