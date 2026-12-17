import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const PARTYKIT_URL = 'wss://partykit.guowubushi.net/party/meditation-room';
const CONNECT_TIMEOUT_MS = 12_000;
const QUEUEABLE_MESSAGE_TYPES = new Set([
  'updateNickname',
  'publish',
  'shareStats',
  'getStats',
  'friendRequest',
  'friendResponse',
  'friendEncouragement',
  'startBuddyChallenge',
  'lightBuddyLamp',
  'giftRepairCard',
  'claimRepairCardGifts',
]);
const SINGLETON_QUEUE_TYPES = new Set(['updateNickname', 'publish', 'shareStats']);
const MAX_CACHED_FRIEND_STATS = 160;
const MAX_STATS_NOT_FOUND = 200;
const FORBIDDEN_RECORD_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);

function setBoundedRecord<T>(
  prev: Record<string, T>,
  key: string,
  value: T,
  maxSize: number
): Record<string, T> {
  if (!key || FORBIDDEN_RECORD_KEYS.has(key)) return prev;
  const next: Record<string, T> = Object.assign(Object.create(null), prev);
  if (Object.prototype.hasOwnProperty.call(next, key)) {
    delete next[key];
  }
  next[key] = value;
  const keys = Object.keys(next);
  if (keys.length > maxSize) {
    const overflow = keys.length - maxSize;
    for (let i = 0; i < overflow; i++) {
      delete next[keys[i]];
    }
  }
  return next;
}

function closeSocketSilently(ws: WebSocket | null) {
  if (!ws) return;
  try {
    ws.onopen = null;
    ws.onmessage = null;
    ws.onclose = null;
    ws.onerror = null;
    ws.close();
  } catch {
    // ignore close errors
  }
}

function safeSend(ws: WebSocket, payload: Record<string, unknown>): boolean {
  if (ws.readyState !== WebSocket.OPEN) return false;
  try {
    ws.send(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

const debugLog = (...args: unknown[]) => {
  if (__DEV__) {
    console.log(...args);
  }
};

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

const emptyLeaderboard: LeaderboardData = {
  fasting: { weekly: [], monthly: [], yearly: [] },
  meditation: { weekly: [], monthly: [], yearly: [] },
};

function normalizeCachedLeaderboard(raw: unknown): LeaderboardData | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const pickBoard = (cat: unknown) => {
    const c = cat && typeof cat === 'object' && !Array.isArray(cat) ? (cat as Record<string, unknown>) : {};
    return {
      weekly: Array.isArray(c.weekly) ? (c.weekly as LeaderboardEntry[]) : [],
      monthly: Array.isArray(c.monthly) ? (c.monthly as LeaderboardEntry[]) : [],
      yearly: Array.isArray(c.yearly) ? (c.yearly as LeaderboardEntry[]) : [],
    };
  };
  return {
    fasting: pickBoard(obj.fasting),
    meditation: pickBoard(obj.meditation),
  };
}

interface UsePartyKitReturn {
  isConnected: boolean;
  onlineUsers: OnlineUser[];
  onlineCount: number;
  friendRequests: FriendRequest[];
  leaderboardData: LeaderboardData;
  friendEncouragements: FriendEncouragement[];
  friendStatsMap: Record<string, SharedStats>;
  statsNotFoundMap: Record<string, boolean>;
  remoteFriends: Friend[];
  totalParticipants: number;
  silentRoomCounts: SilentRoomCounts;
  silentRoomTodayCounts: SilentRoomCounts;
  recentSilentGestures: SilentGestureEvent[];
  buddyChallenges: BuddyChallenge[];
  pendingRepairGifts: RepairCardGift[];
  connect: (userId: string, nickname: string) => void;
  disconnect: () => void;
  sendOnline: (userId: string, nickname: string, activity: OnlineUser['activity']) => void;
  sendOffline: (userId: string) => void;
  updateNickname: (userId: string, nickname: string) => void;
  shareStats: (stats: SharedStats) => void;
  getStats: (userId: string) => void;
  sendFriendRequest: (fromUserId: string, fromNickname: string, toUserId: string) => void;
  respondToFriendRequest: (requestId: string, fromUserId: string, toUserId: string, accept: boolean) => void;
  requestFriends: (userId: string) => void;
  publishLeaderboardStats: (entry: LeaderboardEntry) => void;
  requestLeaderboard: (category: 'fasting' | 'meditation', period: 'weekly' | 'monthly' | 'yearly') => void;
  sendFriendEncouragement: (
    fromUserId: string,
    fromNickname: string,
    toUserId: string,
    toNickname: string,
    kind: FriendEncouragement['kind'],
    text?: string
  ) => void;
  sendSilentGesture: (userId: string, nickname: string, gesture: SilentGestureType) => void;
  startBuddyChallenge: (
    fromUserId: string,
    fromNickname: string,
    toUserId: string,
    toNickname: string,
    durationDays: 7 | 21,
    startDate: string
  ) => void;
  lightBuddyLamp: (userId: string, partnerUserId: string, date: string) => void;
  giftRepairCard: (fromUserId: string, fromNickname: string, toUserId: string) => void;
  claimRepairCardGifts: (userId: string) => void;
}

export function usePartyKit(): UsePartyKitReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const userIdRef = useRef<string>('');
  const pendingOnlineRef = useRef<{ userId: string; nickname: string; activity: OnlineUser['activity'] } | null>(null);
  const lastOnlineRef = useRef<{ userId: string; nickname: string; activity: OnlineUser['activity'] } | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectDelayRef = useRef(1000);
  const isMountedRef = useRef(true);
  const isBackgroundRef = useRef(AppState.currentState === 'background');
  const isIntentionalCloseRef = useRef(false);
  const pendingQueueRef = useRef<Array<Record<string, unknown>>>([]);
  const hasLiveLeaderboardRef = useRef(false);
  const hasLiveEncouragementsRef = useRef(false);
  const cacheSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardData>(emptyLeaderboard);
  const [friendEncouragements, setFriendEncouragements] = useState<FriendEncouragement[]>([]);
  const [friendStatsMap, setFriendStatsMap] = useState<Record<string, SharedStats>>(() =>
    Object.create(null)
  );
  const [statsNotFoundMap, setStatsNotFoundMap] = useState<Record<string, boolean>>(() =>
    Object.create(null)
  );
  const [remoteFriends, setRemoteFriends] = useState<Friend[]>([]);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [silentRoomCounts, setSilentRoomCounts] = useState<SilentRoomCounts>({ bow: 0, lamp: 0, bell: 0 });
  const [silentRoomTodayCounts, setSilentRoomTodayCounts] = useState<SilentRoomCounts>({ bow: 0, lamp: 0, bell: 0 });
  const [recentSilentGestures, setRecentSilentGestures] = useState<SilentGestureEvent[]>([]);
  const [buddyChallenges, setBuddyChallenges] = useState<BuddyChallenge[]>([]);
  const [pendingRepairGifts, setPendingRepairGifts] = useState<RepairCardGift[]>([]);

  // Load cached leaderboard on mount
  useEffect(() => {
    (async () => {
      try {
        const cached = await AsyncStorage.getItem('@guowu_leaderboard_cache');
        if (!isMountedRef.current) return;
        if (cached && !hasLiveLeaderboardRef.current) {
          const parsedLb = normalizeCachedLeaderboard(JSON.parse(cached));
          if (parsedLb && isMountedRef.current && !hasLiveLeaderboardRef.current) {
            setLeaderboardData(parsedLb);
          }
        }
      } catch (e) { /* ignore */ }
      try {
        const cachedEncouragements = await AsyncStorage.getItem('@guowu_friend_encouragements');
        if (!isMountedRef.current) return;
        if (cachedEncouragements && !hasLiveEncouragementsRef.current) {
          const parsedEnc = JSON.parse(cachedEncouragements);
          if (Array.isArray(parsedEnc) && isMountedRef.current && !hasLiveEncouragementsRef.current) {
            const validEnc = parsedEnc.filter(
              (e): e is FriendEncouragement =>
                Boolean(
                  e &&
                    typeof e === 'object' &&
                    typeof e.id === 'string' &&
                    typeof e.fromUserId === 'string'
                )
            );
            setFriendEncouragements(validEnc);
          }
        }
      } catch (e) { /* ignore */ }
    })();
  }, []);

  // Save leaderboard to cache whenever it changes (debounced so 6-way connect burst coalesces)
  const saveLeaderboardCache = useCallback((data: LeaderboardData) => {
    if (cacheSaveTimerRef.current) {
      clearTimeout(cacheSaveTimerRef.current);
    }
    cacheSaveTimerRef.current = setTimeout(() => {
      cacheSaveTimerRef.current = null;
      AsyncStorage.setItem('@guowu_leaderboard_cache', JSON.stringify(data)).catch(() => {});
    }, 300);
  }, []);

  const clearConnectTimeout = useCallback(() => {
    if (connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
  }, []);

  const clearReconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const connect = useCallback((userId: string, _nickname: string) => {
    if (!userId || !isMountedRef.current) return;
    if (
      wsRef.current &&
      userIdRef.current === userId &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      isIntentionalCloseRef.current = false;
      return;
    }
    userIdRef.current = userId;
    isIntentionalCloseRef.current = false;
    if (isBackgroundRef.current) return;
    clearReconnect();
    clearConnectTimeout();

    if (wsRef.current) {
      closeSocketSilently(wsRef.current);
      wsRef.current = null;
    }

    try {
      const ws = new WebSocket(PARTYKIT_URL);
      wsRef.current = ws;

      connectTimeoutRef.current = setTimeout(() => {
        connectTimeoutRef.current = null;
        if (wsRef.current === ws && ws.readyState === WebSocket.CONNECTING) {
          closeSocketSilently(ws);
          wsRef.current = null;
          if (isMountedRef.current) {
            setIsConnected(false);
          }
          if (
            isMountedRef.current &&
            !isBackgroundRef.current &&
            !isIntentionalCloseRef.current &&
            userIdRef.current
          ) {
            const delay = reconnectDelayRef.current;
            const jitteredDelay = Math.round(delay * (0.85 + Math.random() * 0.3));
            reconnectTimerRef.current = setTimeout(() => {
              reconnectTimerRef.current = null;
              if (
                !isMountedRef.current ||
                isBackgroundRef.current ||
                isIntentionalCloseRef.current ||
                !userIdRef.current
              ) {
                return;
              }
              reconnectDelayRef.current = Math.min(delay * 2, 30000);
              connect(userIdRef.current, '');
            }, jitteredDelay);
          }
        }
      }, CONNECT_TIMEOUT_MS);

      ws.onopen = () => {
        if (wsRef.current !== ws || !isMountedRef.current) return;
        clearConnectTimeout();
        debugLog('[PartyKit] Connected');
        setIsConnected(true);
        reconnectDelayRef.current = 1000;
        setStatsNotFoundMap(Object.create(null));

        // Restore online status on reconnect
        const online = pendingOnlineRef.current || lastOnlineRef.current;
        if (online && safeSend(ws, {
          type: 'online',
          payload: { id: online.userId, nickname: online.nickname, activity: online.activity, startedAt: Date.now() },
        })) {
          pendingOnlineRef.current = null;
        }

        // Request default leaderboards
        safeSend(ws, { type: 'getLeaderboard', category: 'fasting', period: 'weekly' });
        safeSend(ws, { type: 'getLeaderboard', category: 'fasting', period: 'monthly' });
        safeSend(ws, { type: 'getLeaderboard', category: 'fasting', period: 'yearly' });
        safeSend(ws, { type: 'getLeaderboard', category: 'meditation', period: 'weekly' });
        safeSend(ws, { type: 'getLeaderboard', category: 'meditation', period: 'monthly' });
        safeSend(ws, { type: 'getLeaderboard', category: 'meditation', period: 'yearly' });
        safeSend(ws, { type: 'getFriends', userId });
        safeSend(ws, { type: 'getFriendEncouragements', userId });
        safeSend(ws, { type: 'getBuddyState', userId });

        // Flush any queued high-value user actions missed during reconnect
        if (pendingQueueRef.current.length > 0 && ws.readyState === WebSocket.OPEN) {
          const queued = pendingQueueRef.current;
          pendingQueueRef.current = [];
          for (let i = 0; i < queued.length; i++) {
            if (!safeSend(ws, queued[i])) {
              pendingQueueRef.current = [...queued.slice(i), ...pendingQueueRef.current].slice(0, 24);
              break;
            }
          }
        }
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws || !isMountedRef.current) return;
        if (typeof event.data !== 'string') return;
        try {
          const parsed: unknown = JSON.parse(event.data);
          if (!isPlainRecord(parsed)) return;
          const data = parsed as Record<string, any>;

          switch (data.type) {
            case 'init':
              setOnlineUsers(Array.isArray(data.onlineUsers) ? data.onlineUsers : []);
              setOnlineCount(
                typeof data.onlineCount === 'number' && Number.isFinite(data.onlineCount) && data.onlineCount >= 0
                  ? data.onlineCount
                  : 0
              );
              if (Array.isArray(data.leaderboard)) {
                hasLiveLeaderboardRef.current = true;
                setLeaderboardData((prev) => ({
                  ...prev,
                  fasting: { ...prev.fasting, weekly: data.leaderboard },
                }));
              }
              if (isPlainRecord(data.silentRoomCounts)) {
                setSilentRoomCounts(data.silentRoomCounts as unknown as SilentRoomCounts);
              }
              if (isPlainRecord(data.silentRoomTodayCounts)) {
                setSilentRoomTodayCounts(data.silentRoomTodayCounts as unknown as SilentRoomCounts);
              }
              if (Array.isArray(data.recentSilentGestures)) {
                setRecentSilentGestures(data.recentSilentGestures);
              }
              break;

            case 'onlineUpdate':
              setOnlineUsers(Array.isArray(data.onlineUsers) ? data.onlineUsers : []);
              setOnlineCount(
                typeof data.onlineCount === 'number' && Number.isFinite(data.onlineCount) && data.onlineCount >= 0
                  ? data.onlineCount
                  : 0
              );
              break;

            case 'nicknameUpdate':
              if (typeof data.userId === 'string' && typeof data.nickname === 'string') {
                const updatedUid = data.userId;
                const updatedNick = data.nickname;
                setOnlineUsers((prev) =>
                  prev.map((u) =>
                    u.id === updatedUid ? { ...u, nickname: updatedNick } : u
                  )
                );
                setRemoteFriends((prev) =>
                  prev.map((f) =>
                    f.userId === updatedUid ? { ...f, nickname: updatedNick } : f
                  )
                );
                setFriendStatsMap((prev) => {
                  const existing = Object.prototype.hasOwnProperty.call(prev, updatedUid)
                    ? prev[updatedUid]
                    : undefined;
                  if (!existing) return prev;
                  return Object.assign(Object.create(null), prev, {
                    [updatedUid]: { ...existing, nickname: updatedNick },
                  });
                });
                setFriendRequests((prev) =>
                  prev.some((r) => r.fromUserId === updatedUid && r.fromNickname !== updatedNick)
                    ? prev.map((r) => (r.fromUserId === updatedUid ? { ...r, fromNickname: updatedNick } : r))
                    : prev
                );
                setBuddyChallenges((prev) =>
                  prev.some((c) => c.users.includes(updatedUid) && c.nicknames?.[updatedUid] !== updatedNick)
                    ? prev.map((c) =>
                        c.users.includes(updatedUid)
                          ? { ...c, nicknames: { ...c.nicknames, [updatedUid]: updatedNick } }
                          : c
                      )
                    : prev
                );
                setRecentSilentGestures((prev) =>
                  prev.some((g) => g.userId === updatedUid && g.nickname !== (updatedNick || 'Anonymous'))
                    ? prev.map((g) =>
                        g.userId === updatedUid ? { ...g, nickname: updatedNick || 'Anonymous' } : g
                      )
                    : prev
                );
                setLeaderboardData((prev) => {
                  let changed = false;
                  const patchList = (list: LeaderboardEntry[]) =>
                    list.map((entry) => {
                      if (entry.userId === updatedUid && entry.nickname !== updatedNick) {
                        changed = true;
                        return { ...entry, nickname: updatedNick };
                      }
                      return entry;
                    });
                  const next: LeaderboardData = {
                    fasting: {
                      weekly: patchList(prev.fasting.weekly),
                      monthly: patchList(prev.fasting.monthly),
                      yearly: patchList(prev.fasting.yearly),
                    },
                    meditation: {
                      weekly: patchList(prev.meditation.weekly),
                      monthly: patchList(prev.meditation.monthly),
                      yearly: patchList(prev.meditation.yearly),
                    },
                  };
                  if (!changed) return prev;
                  saveLeaderboardCache(next);
                  return next;
                });
              }
              break;

            case 'friendRequestReceived':
              // Only process if this request is for me
              if (
                isPlainRecord(data.request) &&
                typeof data.request.id === 'string' &&
                data.request.toUserId === userIdRef.current
              ) {
                const incomingReq = data.request as unknown as FriendRequest;
                setFriendRequests((prev) => {
                  if (prev.find((r) => r.id === incomingReq.id)) return prev;
                  return [...prev, incomingReq];
                });
              }
              break;

            case 'friendRequestResolved':
              setFriendRequests((prev) => prev.filter((r) => r.id !== data.requestId));
              break;

            case 'friendshipUpdate':
              if (Array.isArray(data.users) && data.users.includes(userIdRef.current)) {
                safeSend(ws, { type: 'getFriends', userId: userIdRef.current });
              }
              break;

            case 'friendsList':
              setRemoteFriends(Array.isArray(data.friends) ? data.friends : []);
              break;

            case 'userStats':
              if (isPlainRecord(data.stats) && typeof data.stats.userId === 'string' && data.stats.userId) {
                const statsPayload = data.stats as unknown as SharedStats;
                const statsUid = statsPayload.userId;
                setFriendStatsMap((prev) =>
                  setBoundedRecord(prev, statsUid, statsPayload, MAX_CACHED_FRIEND_STATS)
                );
                setStatsNotFoundMap((prev) => {
                  if (!Object.prototype.hasOwnProperty.call(prev, statsUid) || !prev[statsUid]) return prev;
                  const next: Record<string, boolean> = Object.assign(Object.create(null), prev);
                  delete next[statsUid];
                  return next;
                });
              }
              break;

            case 'userStatsNotFound':
              if (typeof data.userId === 'string' && data.userId) {
                setStatsNotFoundMap((prev) =>
                  setBoundedRecord(prev, data.userId, true, MAX_STATS_NOT_FOUND)
                );
              }
              break;

            case 'leaderboardUpdate':
              if (
                (data.category === 'fasting' || data.category === 'meditation') &&
                (data.period === 'weekly' || data.period === 'monthly' || data.period === 'yearly')
              ) {
                hasLiveLeaderboardRef.current = true;
                const cat = data.category as 'fasting' | 'meditation';
                const per = data.period as 'weekly' | 'monthly' | 'yearly';
                const entries = Array.isArray(data.entries) ? data.entries : [];
                setLeaderboardData((prev) => {
                  const updated = {
                    ...prev,
                    [cat]: {
                      ...prev[cat],
                      [per]: entries,
                    },
                  };
                  saveLeaderboardCache(updated);
                  return updated;
                });
                if (typeof data.totalParticipants === 'number' && Number.isFinite(data.totalParticipants)) {
                  setTotalParticipants(data.totalParticipants);
                }
              }
              break;

            case 'friendEncouragementReceived':
              if (
                isPlainRecord(data.encouragement) &&
                (data.encouragement.toUserId === userIdRef.current || data.encouragement.fromUserId === userIdRef.current)
              ) {
                hasLiveEncouragementsRef.current = true;
                const enc = data.encouragement as unknown as FriendEncouragement;
                setFriendEncouragements((prev) => {
                  if (prev.find((item) => item.id === enc.id)) return prev;
                  return [enc, ...prev].slice(0, 100);
                });
              }
              break;

            case 'friendEncouragementHistory':
              if (Array.isArray(data.encouragements)) {
                hasLiveEncouragementsRef.current = true;
                setFriendEncouragements((prev) => {
                  const existingIds = new Set(prev.map((item) => item.id));
                  const incomingValid = (data.encouragements as unknown[]).filter(
                    (item): item is FriendEncouragement =>
                      isPlainRecord(item) && typeof item.id === 'string' && !existingIds.has(item.id)
                  );
                  const next = [...incomingValid, ...prev];
                  return next
                    .sort((a, b) => (Number.isFinite(b.timestamp) ? b.timestamp : 0) - (Number.isFinite(a.timestamp) ? a.timestamp : 0))
                    .slice(0, 100);
                });
              }
              break;

            case 'silentRoomUpdate':
              if (isPlainRecord(data.counts)) {
                setSilentRoomCounts(data.counts as unknown as SilentRoomCounts);
              }
              if (isPlainRecord(data.todayCounts)) {
                setSilentRoomTodayCounts(data.todayCounts as unknown as SilentRoomCounts);
              }
              if (Array.isArray(data.recentEvents)) {
                setRecentSilentGestures(data.recentEvents);
              }
              break;

            case 'buddyChallengesUpdate':
              if (Array.isArray(data.challenges)) {
                setBuddyChallenges(data.challenges);
              }
              break;

            case 'pendingRepairGifts':
              if (Array.isArray(data.gifts)) {
                setPendingRepairGifts(data.gifts);
              }
              break;

            case 'repairCardGiftReceived':
              if (
                isPlainRecord(data.gift) &&
                typeof data.gift.id === 'string' &&
                data.gift.toUserId === userIdRef.current
              ) {
                const incomingGift = data.gift as unknown as RepairCardGift;
                setPendingRepairGifts((prev) => {
                  if (prev.some((g) => g.id === incomingGift.id)) return prev;
                  return [...prev, incomingGift];
                });
              }
              break;
          }
        } catch (e) {
          // ignore parse errors
        }
      };

      ws.onclose = () => {
        if (wsRef.current !== ws) return;
        clearConnectTimeout();
        debugLog('[PartyKit] Disconnected');
        wsRef.current = null;
        if (isMountedRef.current) {
          setIsConnected(false);
        }

        if (
          isMountedRef.current &&
          !isBackgroundRef.current &&
          !isIntentionalCloseRef.current &&
          userIdRef.current
        ) {
          const delay = reconnectDelayRef.current;
          const jitteredDelay = Math.round(delay * (0.85 + Math.random() * 0.3));
          reconnectTimerRef.current = setTimeout(() => {
            reconnectTimerRef.current = null;
            if (
              !isMountedRef.current ||
              isBackgroundRef.current ||
              isIntentionalCloseRef.current ||
              !userIdRef.current
            ) {
              return;
            }
            reconnectDelayRef.current = Math.min(delay * 2, 30000);
            connect(userIdRef.current, '');
          }, jitteredDelay);
        }
      };

      ws.onerror = () => {
        // onclose will fire after onerror
      };
    } catch (err) {
      if (__DEV__) console.error('[PartyKit] Connection error:', err);
      wsRef.current = null;
      if (
        isMountedRef.current &&
        !isBackgroundRef.current &&
        !isIntentionalCloseRef.current &&
        userIdRef.current
      ) {
        const delay = reconnectDelayRef.current;
        const jitteredDelay = Math.round(delay * (0.85 + Math.random() * 0.3));
        reconnectTimerRef.current = setTimeout(() => {
          reconnectTimerRef.current = null;
          if (
            !isMountedRef.current ||
            isBackgroundRef.current ||
            isIntentionalCloseRef.current ||
            !userIdRef.current
          ) {
            return;
          }
          reconnectDelayRef.current = Math.min(delay * 2, 30000);
          connect(userIdRef.current, '');
        }, jitteredDelay);
      }
    }
  }, [clearConnectTimeout, clearReconnect, saveLeaderboardCache]);

  const disconnect = useCallback(() => {
    isIntentionalCloseRef.current = true;
    clearReconnect();
    clearConnectTimeout();
    reconnectDelayRef.current = 30000;
    if (wsRef.current) {
      closeSocketSilently(wsRef.current);
      wsRef.current = null;
    }
    setIsConnected(false);
  }, [clearConnectTimeout, clearReconnect]);

  const send = useCallback((data: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(data));
        return;
      } catch {
        // Fall through to queue on transient socket error
      }
    }
    const msgType = typeof data.type === 'string' ? data.type : '';
    if (!QUEUEABLE_MESSAGE_TYPES.has(msgType)) return;
    if (SINGLETON_QUEUE_TYPES.has(msgType)) {
      pendingQueueRef.current = pendingQueueRef.current.filter((item) => item.type !== msgType);
    } else if (msgType === 'getStats' && typeof data.userId === 'string') {
      pendingQueueRef.current = pendingQueueRef.current.filter(
        (item) => !(item.type === 'getStats' && item.userId === data.userId)
      );
    }
    if (pendingQueueRef.current.length >= 24) {
      pendingQueueRef.current.shift();
    }
    pendingQueueRef.current.push(data);
  }, []);

  const sendOnline = useCallback((userId: string, nickname: string, activity: OnlineUser['activity']) => {
    lastOnlineRef.current = { userId, nickname, activity };
    const data = {
      type: 'online',
      payload: { id: userId, nickname, activity, startedAt: Date.now() },
    };
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(data));
        return;
      } catch {
        // Fall through to pendingOnlineRef on transient socket error
      }
    }
    pendingOnlineRef.current = { userId, nickname, activity };
  }, []);

	  const sendOffline = useCallback((userId: string) => {
	    lastOnlineRef.current = null;
	    pendingOnlineRef.current = null;
	    send({ type: 'offline', userId });
	  }, [send]);

  const updateNickname = useCallback((userId: string, nickname: string) => {
    send({ type: 'updateNickname', userId, nickname });
  }, [send]);

  const shareStats = useCallback((stats: SharedStats) => {
    send({ type: 'shareStats', payload: stats });
  }, [send]);

  const getStats = useCallback((userId: string) => {
    if (!userId) return;
    setStatsNotFoundMap((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, userId) || !prev[userId]) return prev;
      const next: Record<string, boolean> = Object.assign(Object.create(null), prev);
      delete next[userId];
      return next;
    });
    send({ type: 'getStats', userId });
  }, [send]);

  const sendFriendRequest = useCallback((fromUserId: string, fromNickname: string, toUserId: string) => {
    send({ type: 'friendRequest', payload: { fromUserId, fromNickname, toUserId } });
  }, [send]);

	  const respondToFriendRequest = useCallback((requestId: string, fromUserId: string, toUserId: string, accept: boolean) => {
	    const status = accept ? 'accepted' : 'rejected';
	    send({ type: 'friendResponse', payload: { requestId, fromUserId, toUserId, status } });
	    setFriendRequests((prev) => prev.filter((r) => r.id !== requestId));
	  }, [send]);

	  const requestFriends = useCallback((userId: string) => {
	    send({ type: 'getFriends', userId });
	  }, [send]);

  const publishLeaderboardStats = useCallback((entry: LeaderboardEntry) => {
    send({ type: 'publish', payload: entry });
  }, [send]);

  const requestLeaderboard = useCallback((category: 'fasting' | 'meditation', period: 'weekly' | 'monthly' | 'yearly') => {
    send({ type: 'getLeaderboard', category, period });
  }, [send]);

  const sendFriendEncouragement = useCallback((
    fromUserId: string,
    fromNickname: string,
    toUserId: string,
    toNickname: string,
    kind: FriendEncouragement['kind'],
    text?: string
  ) => {
    send({ type: 'friendEncouragement', payload: { fromUserId, fromNickname, toUserId, toNickname, kind, text } });
  }, [send]);

  const sendSilentGesture = useCallback((userId: string, nickname: string, gesture: SilentGestureType) => {
    send({ type: 'silentGesture', payload: { userId, nickname, gesture } });
  }, [send]);

  const startBuddyChallenge = useCallback((
    fromUserId: string,
    fromNickname: string,
    toUserId: string,
    toNickname: string,
    durationDays: 7 | 21,
    startDate: string
  ) => {
    send({
      type: 'startBuddyChallenge',
      payload: { fromUserId, fromNickname, toUserId, toNickname, durationDays, startDate },
    });
  }, [send]);

  const lightBuddyLamp = useCallback((userId: string, partnerUserId: string, date: string) => {
    send({ type: 'lightBuddyLamp', payload: { userId, partnerUserId, date } });
  }, [send]);

  const giftRepairCard = useCallback((fromUserId: string, fromNickname: string, toUserId: string) => {
    send({ type: 'giftRepairCard', payload: { fromUserId, fromNickname, toUserId } });
  }, [send]);

  const claimRepairCardGifts = useCallback((userId: string) => {
    send({ type: 'claimRepairCardGifts', userId });
    setPendingRepairGifts([]);
  }, [send]);

  useEffect(() => {
    const handleAppState = (nextState: string) => {
      if (nextState === 'background') {
        isBackgroundRef.current = true;
        clearReconnect();
        clearConnectTimeout();
        // Don't send offline - user is still meditating/fasting
        // Just close the WebSocket silently to save battery
        if (wsRef.current) {
          closeSocketSilently(wsRef.current);
          wsRef.current = null;
          setIsConnected(false);
        }
      } else if (nextState === 'active') {
        isBackgroundRef.current = false;
        // Reconnect if missing or left in CLOSING/CLOSED state by OS backgrounding
        if (
          userIdRef.current &&
          !isIntentionalCloseRef.current &&
          (!wsRef.current ||
            wsRef.current.readyState === WebSocket.CLOSED ||
            wsRef.current.readyState === WebSocket.CLOSING)
        ) {
          reconnectDelayRef.current = 1000;
          connect(userIdRef.current, '');
        }
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [clearConnectTimeout, clearReconnect, connect]);

  useEffect(() => {
    if (friendEncouragements.length > 0) {
      AsyncStorage.setItem('@guowu_friend_encouragements', JSON.stringify(friendEncouragements.slice(0, 100))).catch(() => {});
    }
  }, [friendEncouragements]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isIntentionalCloseRef.current = true;
      clearReconnect();
      clearConnectTimeout();
      if (cacheSaveTimerRef.current) {
        clearTimeout(cacheSaveTimerRef.current);
        cacheSaveTimerRef.current = null;
      }
      if (wsRef.current) {
        closeSocketSilently(wsRef.current);
        wsRef.current = null;
      }
    };
  }, [clearConnectTimeout, clearReconnect]);

  return useMemo(
    () => ({
      isConnected,
      onlineUsers,
      onlineCount,
      friendRequests,
      leaderboardData,
      friendEncouragements,
      friendStatsMap,
      statsNotFoundMap,
      remoteFriends,
      totalParticipants,
      silentRoomCounts,
      silentRoomTodayCounts,
      recentSilentGestures,
      buddyChallenges,
      pendingRepairGifts,
      connect,
      disconnect,
      sendOnline,
      sendOffline,
      updateNickname,
      shareStats,
      getStats,
      sendFriendRequest,
      respondToFriendRequest,
      requestFriends,
      publishLeaderboardStats,
      requestLeaderboard,
      sendFriendEncouragement,
      sendSilentGesture,
      startBuddyChallenge,
      lightBuddyLamp,
      giftRepairCard,
      claimRepairCardGifts,
    }),
    [
      isConnected,
      onlineUsers,
      onlineCount,
      friendRequests,
      leaderboardData,
      friendEncouragements,
      friendStatsMap,
      statsNotFoundMap,
      remoteFriends,
      totalParticipants,
      silentRoomCounts,
      silentRoomTodayCounts,
      recentSilentGestures,
      buddyChallenges,
      pendingRepairGifts,
      connect,
      disconnect,
      sendOnline,
      sendOffline,
      updateNickname,
      shareStats,
      getStats,
      sendFriendRequest,
      respondToFriendRequest,
      requestFriends,
      publishLeaderboardStats,
      requestLeaderboard,
      sendFriendEncouragement,
      sendSilentGesture,
      startBuddyChallenge,
      lightBuddyLamp,
      giftRepairCard,
      claimRepairCardGifts,
    ]
  );
}
