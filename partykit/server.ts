/**
 * PartyKit Server for Fasting App
 * Uses Party.Server class API with scoped notifications and sender binding.
 */
import type * as Party from "partykit/server";

interface LeaderboardEntry {
  userId: string;
  nickname: string;
  rank?: number;
  lastUpdate: number;
  currentStreak: number;
  fastingDaysThisWeek: number;
  fastingDaysThisMonth: number;
  fastingDaysThisYear: number;
  meditationMinutesThisWeek: number;
  meditationMinutesThisMonth: number;
  meditationMinutesThisYear: number;
  meditationDaysThisMonth: number;
  meditationDaysThisYear: number;
  sessionCountThisWeek: number;
}

interface OnlineUser {
  id: string;
  nickname: string;
  activity: "meditation" | "fasting" | "checkin";
  startedAt: number;
}

interface FriendRequest {
  id: string;
  fromUserId: string;
  fromNickname: string;
  toUserId: string;
  status: "pending" | "accepted" | "rejected";
  timestamp: number;
}

interface PracticeCurveDayPoint {
  date: string;
  fasting: 0 | 1;
  meditation: number;
}

interface PracticeCurveMonthPoint {
  month: string;
  fastingDays: number;
  meditationMinutes: number;
}

interface SharedStats {
  userId: string;
  nickname: string;
  streak: number;
  totalMeditationMinutes: number;
  totalMerit: number;
  meditationSessionCount: number;
  longestMeditationSession: number;
  totalMeditationDays: number;
  totalFastingDays?: number;
  longestStreak?: number;
  practitionerTag?: string;
  practiceStartDate?: string;
  dailyCurve?: PracticeCurveDayPoint[];
  monthlyCurve?: PracticeCurveMonthPoint[];
  updatedAt?: number;
}

interface FriendEncouragement {
  id: string;
  fromUserId: string;
  fromNickname: string;
  toUserId: string;
  toNickname: string;
  kind: "like" | "cheer" | "streak";
  text?: string;
  timestamp: number;
}

interface FriendPair {
  users: [string, string];
  addedAt: number;
}

type SilentGestureType = "bow" | "lamp" | "bell";

interface SilentRoomCounts {
  bow: number;
  lamp: number;
  bell: number;
}

interface SilentGestureEvent {
  id: string;
  userId: string;
  nickname: string;
  gesture: SilentGestureType;
  timestamp: number;
}

interface BuddyChallenge {
  id: string;
  users: [string, string];
  nicknames: Record<string, string>;
  durationDays: 7 | 21;
  startDate: string;
  litDates: Record<string, string[]>;
  createdAt: number;
}

interface RepairCardGift {
  id: string;
  fromUserId: string;
  fromNickname: string;
  toUserId: string;
  timestamp: number;
}

interface ServerState {
  leaderboard: Record<string, LeaderboardEntry>;
  onlineUsers: Record<string, OnlineUser>;
  userNicknames: Record<string, string>;
  pendingFriendRequests: Record<string, FriendRequest[]>;
  userStats: Record<string, SharedStats>;
  friendPairs: Record<string, FriendPair>;
  friendEncouragements: Record<string, FriendEncouragement[]>;
  connectionUsers: Record<string, string>;
  silentRoomCounts: SilentRoomCounts;
  silentRoomTodayDate: string;
  silentRoomTodayCounts: SilentRoomCounts;
  recentSilentGestures: SilentGestureEvent[];
  buddyChallenges: Record<string, BuddyChallenge>;
  pendingRepairCardGifts: Record<string, RepairCardGift[]>;
  classicHeatCounts: Record<string, number>;
  classicHeatTodayDate: string;
  classicHeatTodayCounts: Record<string, number>;
}

type LeaderboardCategory = "fasting" | "meditation";
type LeaderboardPeriod = "weekly" | "monthly" | "yearly";
const LEADERBOARD_KEY_PREFIX = "leaderboard:";
const FRIEND_PAIR_KEY_PREFIX = "friendPair:";
const FRIEND_REQUEST_KEY_PREFIX = "friendRequest:";
const FRIEND_ENCOURAGEMENT_KEY_PREFIX = "friendEncouragements:";
const USER_STATS_KEY_PREFIX = "userStats:";
const SILENT_ROOM_COUNTS_KEY = "silentRoom:counts";
const SILENT_ROOM_TODAY_KEY = "silentRoom:today";
const BUDDY_CHALLENGE_KEY_PREFIX = "buddyChallenge:";
const REPAIR_GIFT_KEY_PREFIX = "repairGift:";
const CLASSIC_HEAT_COUNTS_KEY = "classicHeat:counts";
const CLASSIC_HEAT_TODAY_KEY = "classicHeat:today";
const CLASSIC_ID_REGEX = /^[a-z][a-z0-9_]{2,48}$/;
const MAX_CLASSIC_HEAT_KEYS = 10000;
const CLASSIC_PLAY_COOLDOWN_MS = 30_000;
const MAX_CLASSIC_THROTTLE_KEYS = 5000;
const MAX_FRIEND_ENCOURAGEMENTS_PER_USER = 100;
const MAX_SILENT_EVENTS = 20;
const MAX_REPAIR_GIFTS_PER_USER = 20;
const MAX_PENDING_FRIEND_REQUESTS = 50;
const SILENT_GESTURE_COOLDOWN_MS = 1000;
const ENCOURAGEMENT_COOLDOWN_MS = 1000;
const REPAIR_GIFT_COOLDOWN_MS = 1000;
const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;
const ONLINE_STALE_MS = 5 * 60 * 1000;
const LEADERBOARD_BROADCAST_DELAY_MS = 1000;
const ONLINE_BROADCAST_DELAY_MS = 500;
const SILENT_ROOM_BROADCAST_DELAY_MS = 500;
const MAX_WS_MESSAGE_CHARS = 65_536;
const MAX_HTTP_POST_BYTES = 4096;

export default class FastingServer implements Party.Server {
  private static readonly FORBIDDEN_KEYS = new Set([
    "__proto__",
    "constructor",
    "prototype",
    "toString",
    "valueOf",
    "hasOwnProperty",
  ]);

  state: ServerState = {
    leaderboard: Object.create(null),
    onlineUsers: Object.create(null),
    userNicknames: Object.create(null),
    pendingFriendRequests: Object.create(null),
    userStats: Object.create(null),
    friendPairs: Object.create(null),
    friendEncouragements: Object.create(null),
    connectionUsers: Object.create(null),
    silentRoomCounts: { bow: 0, lamp: 0, bell: 0 },
    silentRoomTodayDate: new Date().toISOString().slice(0, 10),
    silentRoomTodayCounts: { bow: 0, lamp: 0, bell: 0 },
    recentSilentGestures: [],
    buddyChallenges: Object.create(null),
    pendingRepairCardGifts: Object.create(null),
    classicHeatCounts: Object.create(null),
    classicHeatTodayDate: new Date().toISOString().slice(0, 10),
    classicHeatTodayCounts: Object.create(null),
  };

  private leaderboardBroadcastTimer: ReturnType<typeof setTimeout> | null = null;
  private onlineBroadcastTimer: ReturnType<typeof setTimeout> | null = null;
  private silentRoomBroadcastTimer: ReturnType<typeof setTimeout> | null = null;
  private connectionLastGestureAt: Record<string, number> = Object.create(null);
  private connectionLastEncouragementAt: Record<string, number> = Object.create(null);
  private connectionLastGiftAt: Record<string, number> = Object.create(null);
  private classicPlayThrottle: Record<string, number> = Object.create(null);

  constructor(readonly room: Party.Room) {}

  isSafeId(value: unknown): value is string {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    return trimmed.length > 0 && trimmed.length <= 100 && !FastingServer.FORBIDDEN_KEYS.has(trimmed);
  }

  isValidCalendarDate(value: unknown): value is string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [y, m, d] = value.split("-").map(Number);
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d;
  }

  sanitizeNickname(value: unknown, fallback = ""): string {
    if (typeof value !== "string") return fallback;
    const cleaned = value
      .replace(/[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g, "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
      .substring(0, 40);
    return cleaned || fallback;
  }

  async onStart() {
    const items = await this.room.storage.list();
    for (const [key, value] of items) {
      if (key.startsWith(LEADERBOARD_KEY_PREFIX)) {
        const entry = value as LeaderboardEntry;
        if (!entry || !this.isSafeId(entry.userId)) continue;

        this.state.leaderboard[entry.userId] = entry;
        if (entry.nickname) {
          this.state.userNicknames[entry.userId] = entry.nickname;
        }
        continue;
      }

      if (key.startsWith(FRIEND_PAIR_KEY_PREFIX)) {
        const pair = value as FriendPair;
        if (!pair || !Array.isArray(pair.users) || pair.users.length !== 2) continue;
        if (!this.isSafeId(pair.users[0]) || !this.isSafeId(pair.users[1])) continue;
        this.state.friendPairs[this.getPairKey(pair.users[0], pair.users[1])] = pair;
        continue;
      }

      if (key.startsWith(FRIEND_REQUEST_KEY_PREFIX)) {
        const request = value as FriendRequest;
        if (!request || !request.id || request.status !== "pending" || !this.isSafeId(request.toUserId) || !this.isSafeId(request.fromUserId)) continue;
        if (!this.state.pendingFriendRequests[request.toUserId]) {
          this.state.pendingFriendRequests[request.toUserId] = [];
        }
        this.state.pendingFriendRequests[request.toUserId].push(request);
        if (request.fromNickname) {
          this.state.userNicknames[request.fromUserId] = request.fromNickname;
        }
        continue;
      }

      if (key.startsWith(FRIEND_ENCOURAGEMENT_KEY_PREFIX)) {
        const encouragements = value as FriendEncouragement[];
        if (!Array.isArray(encouragements)) continue;
        const userId = key.substring(FRIEND_ENCOURAGEMENT_KEY_PREFIX.length);
        if (!this.isSafeId(userId)) continue;
        this.state.friendEncouragements[userId] = encouragements.slice(-MAX_FRIEND_ENCOURAGEMENTS_PER_USER);
        continue;
      }

      if (key.startsWith(USER_STATS_KEY_PREFIX)) {
        const stats = value as SharedStats;
        if (stats && this.isSafeId(stats.userId)) {
          this.state.userStats[stats.userId] = stats;
        }
        continue;
      }

      if (key === SILENT_ROOM_COUNTS_KEY) {
        const counts = value as Partial<SilentRoomCounts>;
        if (counts && typeof counts === "object") {
          this.state.silentRoomCounts = {
            bow: this.toNumber(counts.bow, 0),
            lamp: this.toNumber(counts.lamp, 0),
            bell: this.toNumber(counts.bell, 0),
          };
        }
        continue;
      }

      if (key === SILENT_ROOM_TODAY_KEY) {
        const todayData = value as { date?: string; counts?: Partial<SilentRoomCounts> } | undefined;
        const todayKey = new Date().toISOString().slice(0, 10);
        if (todayData && todayData.date === todayKey && todayData.counts) {
          this.state.silentRoomTodayDate = todayKey;
          this.state.silentRoomTodayCounts = {
            bow: this.toNumber(todayData.counts.bow, 0),
            lamp: this.toNumber(todayData.counts.lamp, 0),
            bell: this.toNumber(todayData.counts.bell, 0),
          };
        }
        continue;
      }

      if (key.startsWith(BUDDY_CHALLENGE_KEY_PREFIX)) {
        const challenge = value as BuddyChallenge;
        if (
          challenge &&
          Array.isArray(challenge.users) &&
          challenge.users.length === 2 &&
          this.isSafeId(challenge.users[0]) &&
          this.isSafeId(challenge.users[1])
        ) {
          this.state.buddyChallenges[this.getPairKey(challenge.users[0], challenge.users[1])] = challenge;
        }
        continue;
      }

      if (key.startsWith(REPAIR_GIFT_KEY_PREFIX)) {
        const gifts = value as RepairCardGift[];
        if (Array.isArray(gifts)) {
          const toUserId = key.substring(REPAIR_GIFT_KEY_PREFIX.length);
          if (this.isSafeId(toUserId)) {
            this.state.pendingRepairCardGifts[toUserId] = gifts.slice(-MAX_REPAIR_GIFTS_PER_USER);
          }
        }
        continue;
      }

      if (key === CLASSIC_HEAT_COUNTS_KEY) {
        const counts = value as Record<string, unknown> | undefined;
        if (counts && typeof counts === "object") {
          for (const [cid, val] of Object.entries(counts)) {
            if (CLASSIC_ID_REGEX.test(cid) && !FastingServer.FORBIDDEN_KEYS.has(cid)) {
              const n = this.toNumber(val, 0);
              if (n > 0) this.state.classicHeatCounts[cid] = n;
            }
          }
        }
        continue;
      }

      if (key === CLASSIC_HEAT_TODAY_KEY) {
        const todayData = value as { date?: string; counts?: Record<string, unknown> } | undefined;
        const todayKey = new Date().toISOString().slice(0, 10);
        if (todayData && todayData.date === todayKey && todayData.counts && typeof todayData.counts === "object") {
          this.state.classicHeatTodayDate = todayKey;
          for (const [cid, val] of Object.entries(todayData.counts)) {
            if (CLASSIC_ID_REGEX.test(cid) && !FastingServer.FORBIDDEN_KEYS.has(cid)) {
              const n = this.toNumber(val, 0);
              if (n > 0) this.state.classicHeatTodayCounts[cid] = n;
            }
          }
        }
      }
    }
    await this.pruneDemoAndBurstClones();
  }

  async onConnect(connection: Party.Connection, _ctx: Party.ConnectionContext) {
    this.cleanupStaleOnlineUsers();
    this.ensureSilentRoomToday();
    this.safeSend(
      connection,
      JSON.stringify({
        type: "init",
        leaderboard: this.getLeaderboard("fasting", "weekly"),
        onlineCount: Object.keys(this.state.onlineUsers).length,
        onlineUsers: Object.values(this.state.onlineUsers),
        silentRoomCounts: this.state.silentRoomCounts,
        silentRoomTodayCounts: this.state.silentRoomTodayCounts,
        recentSilentGestures: this.state.recentSilentGestures,
      })
    );
  }

  async onMessage(message: string | ArrayBuffer, sender: Party.Connection) {
    try {
      if (typeof message !== "string" && message.byteLength > MAX_WS_MESSAGE_CHARS * 4) return;
      const rawMsg = typeof message === "string" ? message : new TextDecoder().decode(message);
      if (rawMsg.length > MAX_WS_MESSAGE_CHARS) return;
      const data = JSON.parse(rawMsg);
      if (!data || typeof data !== "object" || Array.isArray(data)) return;

      switch (data.type) {
        case "publish": {
          const entry = this.normalizeLeaderboardEntry(data.payload);
          if (!entry) break;
          if (!this.bindOrVerifySender(sender, entry.userId)) break;
          if (this.isKnownDemoSeedClone(entry)) break;

          this.state.leaderboard[entry.userId] = entry;
          if (entry.nickname) {
            this.state.userNicknames[entry.userId] = entry.nickname;
          }
          await this.room.storage.put(`${LEADERBOARD_KEY_PREFIX}${entry.userId}`, entry);

          this.scheduleLeaderboardBroadcast();
          break;
        }

        case "getLeaderboard": {
          const category: LeaderboardCategory = data.category === "meditation" ? "meditation" : "fasting";
          const period: LeaderboardPeriod =
            data.period === "monthly" || data.period === "yearly" ? data.period : "weekly";
          const entries = this.getLeaderboard(category, period);
          this.safeSend(
            sender,
            JSON.stringify({
              type: "leaderboardUpdate",
              category,
              period,
              entries,
              totalParticipants: Object.keys(this.state.leaderboard).length,
            })
          );
          break;
        }

        case "removeUser": {
          const targetUserId = typeof data.userId === "string" ? data.userId.trim() : "";
          if (!this.isSafeId(targetUserId) || this.state.connectionUsers[sender.id] !== targetUserId) {
            break;
          }
          delete this.state.leaderboard[targetUserId];
          await this.room.storage.delete(`${LEADERBOARD_KEY_PREFIX}${targetUserId}`);
          this.scheduleLeaderboardBroadcast();
          break;
        }

        case "online": {
          const userId = typeof data.payload?.id === "string" ? data.payload.id.trim() : "";
          if (!this.isSafeId(userId) || !this.bindOrVerifySender(sender, userId)) break;

          this.cleanupStaleOnlineUsers();
          const nickname = this.sanitizeNickname(data.payload?.nickname);
          const activity: OnlineUser["activity"] =
            data.payload?.activity === "fasting" || data.payload?.activity === "checkin"
              ? data.payload.activity
              : "meditation";

          const now = Date.now();
          const rawStartedAt = this.toNumber(data.payload?.startedAt, now);
          const clampedStartedAt = Math.min(now + MAX_FUTURE_SKEW_MS, rawStartedAt > 0 ? rawStartedAt : now);

          this.state.onlineUsers[userId] = {
            id: userId,
            nickname,
            activity,
            startedAt: clampedStartedAt,
          };
          if (nickname) {
            this.state.userNicknames[userId] = nickname;
          }
          this.sendPendingFriendRequests(sender, userId);
          this.sendFriendEncouragementHistory(sender, userId);
          this.scheduleOnlineBroadcast();
          break;
        }

        case "offline": {
          const userId = typeof data.userId === "string" ? data.userId.trim() : "";
          if (!this.isSafeId(userId) || !this.verifyBoundSender(sender, userId)) break;

          if (Object.prototype.hasOwnProperty.call(this.state.onlineUsers, userId)) {
            delete this.state.onlineUsers[userId];
            this.scheduleOnlineBroadcast();
          }
          break;
        }

        case "updateNickname": {
          const userId = typeof data.userId === "string" ? data.userId.trim() : "";
          const nickname = this.sanitizeNickname(data.nickname);
          if (!this.isSafeId(userId) || !this.bindOrVerifySender(sender, userId)) break;

          this.state.userNicknames[userId] = nickname;
          if (this.state.onlineUsers[userId]) {
            this.state.onlineUsers[userId].nickname = nickname;
            this.scheduleOnlineBroadcast();
          }
          if (this.state.leaderboard[userId]) {
            this.state.leaderboard[userId].nickname = nickname;
            await this.room.storage.put(`${LEADERBOARD_KEY_PREFIX}${userId}`, this.state.leaderboard[userId]);
            this.scheduleLeaderboardBroadcast();
          }
          if (this.state.userStats[userId]) {
            this.state.userStats[userId].nickname = nickname;
            await this.room.storage.put(`${USER_STATS_KEY_PREFIX}${userId}`, this.state.userStats[userId]);
          }
          for (const [pairKey, challenge] of Object.entries(this.state.buddyChallenges)) {
            if (!challenge.users.includes(userId)) continue;
            challenge.nicknames[userId] = nickname;
            await this.room.storage.put(`${BUDDY_CHALLENGE_KEY_PREFIX}${pairKey}`, challenge);
            this.sendBuddyChallengesToUser(challenge.users[0]);
            this.sendBuddyChallengesToUser(challenge.users[1]);
          }
          let silentChanged = false;
          for (const evt of this.state.recentSilentGestures) {
            if (evt.userId === userId) {
              evt.nickname = nickname || "Anonymous";
              silentChanged = true;
            }
          }
          if (silentChanged) {
            this.scheduleSilentRoomBroadcast();
          }
          this.broadcastAll(JSON.stringify({ type: "nicknameUpdate", userId, nickname }));
          break;
        }

        case "shareStats": {
          const payload = data.payload as Partial<SharedStats> | undefined;
          const userId = typeof payload?.userId === "string" ? payload.userId.trim() : "";
          if (!this.isSafeId(userId) || !this.bindOrVerifySender(sender, userId)) break;

          const normalizedStats = this.normalizeSharedStats(payload);
          if (!normalizedStats) break;

          if (normalizedStats.nickname && !this.state.userNicknames[userId]) {
            this.state.userNicknames[userId] = normalizedStats.nickname;
          }
          this.state.userStats[normalizedStats.userId] = normalizedStats;
          await this.room.storage.put(`${USER_STATS_KEY_PREFIX}${normalizedStats.userId}`, normalizedStats);
          break;
        }

        case "getStats": {
          const targetUserId = typeof data.userId === "string" ? data.userId.trim() : "";
          if (!this.isSafeId(targetUserId)) break;
          const stats = this.state.userStats[targetUserId];
          const lb = this.state.leaderboard[targetUserId];
          if (stats) {
            this.safeSend(
              sender,
              JSON.stringify({
                type: "userStats",
                stats: {
                  ...stats,
                  nickname: this.state.userNicknames[targetUserId] ?? lb?.nickname ?? stats.nickname,
                  totalFastingDays: stats.totalFastingDays ?? lb?.fastingDaysThisYear,
                },
              })
            );
          } else if (lb) {
            this.safeSend(
              sender,
              JSON.stringify({
                type: "userStats",
                stats: {
                  userId: targetUserId,
                  nickname: this.state.userNicknames[targetUserId] ?? lb.nickname ?? "",
                  streak: lb.currentStreak,
                  totalMeditationMinutes: lb.meditationMinutesThisYear,
                  totalMerit: 0,
                  meditationSessionCount: lb.sessionCountThisWeek,
                  longestMeditationSession: 0,
                  totalMeditationDays: lb.meditationDaysThisYear,
                  totalFastingDays: lb.fastingDaysThisYear,
                  updatedAt: lb.lastUpdate,
                } satisfies SharedStats,
              })
            );
          } else {
            this.safeSend(sender, JSON.stringify({ type: "userStatsNotFound", userId: targetUserId }));
          }
          break;
        }

        case "friendRequest": {
          const fromUserId = typeof data.payload?.fromUserId === "string" ? data.payload.fromUserId.trim() : "";
          const toUserId = typeof data.payload?.toUserId === "string" ? data.payload.toUserId.trim() : "";
          if (!this.isSafeId(fromUserId) || !this.isSafeId(toUserId) || fromUserId === toUserId) break;
          if (!this.bindOrVerifySender(sender, fromUserId)) break;
          const pairKey = this.getPairKey(fromUserId, toUserId);
          if (this.state.friendPairs[pairKey]) break;
          const existingReqs = this.state.pendingFriendRequests[toUserId] || [];
          if (existingReqs.some((r) => r.fromUserId === fromUserId && r.status === "pending")) {
            break;
          }

          const req: FriendRequest = {
            id: Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
            fromUserId,
            fromNickname: this.sanitizeNickname(data.payload?.fromNickname),
            toUserId,
            status: "pending",
            timestamp: Date.now(),
          };
          if (!this.state.pendingFriendRequests[toUserId]) {
            this.state.pendingFriendRequests[toUserId] = [];
          }
          const list = this.state.pendingFriendRequests[toUserId];
          list.push(req);
          if (list.length > MAX_PENDING_FRIEND_REQUESTS) {
            const resolvedIdx = list.findIndex((r) => r.status !== "pending");
            const [evicted] = list.splice(resolvedIdx >= 0 ? resolvedIdx : 0, 1);
            if (evicted) {
              await this.room.storage.delete(`${FRIEND_REQUEST_KEY_PREFIX}${evicted.toUserId}:${evicted.id}`);
            }
          }
          if (req.fromNickname) {
            this.state.userNicknames[req.fromUserId] = req.fromNickname;
          }
          await this.room.storage.put(`${FRIEND_REQUEST_KEY_PREFIX}${req.toUserId}:${req.id}`, req);
          this.sendToUser(req.toUserId, JSON.stringify({ type: "friendRequestReceived", request: req }));
          break;
        }

        case "friendResponse": {
          const toUserId = typeof data.payload?.toUserId === "string" ? data.payload.toUserId.trim() : "";
          const fromUserId = typeof data.payload?.fromUserId === "string" ? data.payload.fromUserId.trim() : "";
          const requestId = typeof data.payload?.requestId === "string" ? data.payload.requestId.trim() : "";
          if (!this.isSafeId(toUserId) || !this.isSafeId(fromUserId) || !requestId) break;
          if (!this.bindOrVerifySender(sender, toUserId)) break;

          const status: FriendRequest["status"] = data.payload?.status === "accepted" ? "accepted" : "rejected";
          const requests = this.state.pendingFriendRequests[toUserId] || [];
          const foundIdx = requests.findIndex(
            (r) => r.id === requestId && r.fromUserId === fromUserId && r.status === "pending"
          );
          if (foundIdx < 0) break;
          const [found] = requests.splice(foundIdx, 1);
          found.status = status;
          if (requests.length === 0) {
            delete this.state.pendingFriendRequests[toUserId];
          }
          await this.room.storage.delete(`${FRIEND_REQUEST_KEY_PREFIX}${found.toUserId}:${found.id}`);
          if (status === "accepted") {
            const pairKey = this.getPairKey(fromUserId, toUserId);
            const pair: FriendPair = {
              users: [fromUserId, toUserId].sort() as [string, string],
              addedAt: Date.now(),
            };
            this.state.friendPairs[pairKey] = pair;
            await this.room.storage.put(`${FRIEND_PAIR_KEY_PREFIX}${pairKey}`, pair);
            const friendshipPayload = JSON.stringify({
              type: "friendshipUpdate",
              users: pair.users,
            });
            this.sendToUser(pair.users[0], friendshipPayload);
            this.sendToUser(pair.users[1], friendshipPayload);
          }
          const resolvedPayload = JSON.stringify({
            type: "friendRequestResolved",
            requestId,
            fromUserId,
            toUserId,
            status,
          });
          this.sendToUser(fromUserId, resolvedPayload);
          this.sendToUser(toUserId, resolvedPayload);
          break;
        }

        case "getFriends": {
          const rawUserId = typeof data.userId === "string" ? data.userId.trim() : this.state.connectionUsers[sender.id];
          if (!this.isSafeId(rawUserId) || !this.bindOrVerifySender(sender, rawUserId)) break;
          const userId = rawUserId;
          this.safeSend(
            sender,
            JSON.stringify({
              type: "friendsList",
              friends: this.getFriendsForUser(userId),
            })
          );
          break;
        }

        case "friendEncouragement": {
          const fromUserId = typeof data.payload?.fromUserId === "string" ? data.payload.fromUserId.trim() : "";
          const toUserId = typeof data.payload?.toUserId === "string" ? data.payload.toUserId.trim() : "";
          if (!this.isSafeId(fromUserId) || !this.isSafeId(toUserId) || fromUserId === toUserId) break;
          if (!this.bindOrVerifySender(sender, fromUserId)) break;

          const now = Date.now();
          const encKey = `${sender.id}:${toUserId}`;
          const lastEncAt = this.connectionLastEncouragementAt[encKey] || 0;
          if (now - lastEncAt < ENCOURAGEMENT_COOLDOWN_MS) {
            break;
          }
          const encKeys = Object.keys(this.connectionLastEncouragementAt);
          if (encKeys.length >= MAX_CLASSIC_THROTTLE_KEYS) {
            for (const k of encKeys) {
              if (now - this.connectionLastEncouragementAt[k] >= ENCOURAGEMENT_COOLDOWN_MS) {
                delete this.connectionLastEncouragementAt[k];
              }
            }
            if (Object.keys(this.connectionLastEncouragementAt).length >= MAX_CLASSIC_THROTTLE_KEYS) {
              this.connectionLastEncouragementAt = Object.create(null);
            }
          }
          this.connectionLastEncouragementAt[encKey] = now;

          const kind: FriendEncouragement["kind"] = ["like", "cheer", "streak"].includes(data.payload.kind)
            ? data.payload.kind
            : "cheer";
          const encouragement: FriendEncouragement = {
            id: Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
            fromUserId,
            fromNickname: this.sanitizeNickname(data.payload.fromNickname, "Anonymous"),
            toUserId,
            toNickname: this.sanitizeNickname(data.payload.toNickname, "Anonymous"),
            kind,
            text:
              typeof data.payload.text === "string"
                ? data.payload.text
                    .replace(/[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g, "")
                    .replace(/[\r\n\t]+/g, " ")
                    .trim()
                    .substring(0, 100) || undefined
                : undefined,
            timestamp: Date.now(),
          };

          const existing = this.state.friendEncouragements[toUserId] || [];
          const next = [encouragement, ...existing].slice(0, MAX_FRIEND_ENCOURAGEMENTS_PER_USER);
          this.state.friendEncouragements[toUserId] = next;
          await this.room.storage.put(`${FRIEND_ENCOURAGEMENT_KEY_PREFIX}${toUserId}`, next);

          const payload = JSON.stringify({ type: "friendEncouragementReceived", encouragement });
          this.sendToUser(toUserId, payload);
          this.sendToUser(fromUserId, payload);
          break;
        }

        case "getFriendEncouragements": {
          const rawUserId = typeof data.userId === "string" ? data.userId.trim() : this.state.connectionUsers[sender.id];
          if (!this.isSafeId(rawUserId) || !this.bindOrVerifySender(sender, rawUserId)) break;
          this.sendFriendEncouragementHistory(sender, rawUserId);
          break;
        }

        case "silentGesture": {
          const userId = typeof data.payload?.userId === "string" ? data.payload.userId.trim() : "";
          const rawGesture = data.payload?.gesture;
          if (
            !this.isSafeId(userId) ||
            (rawGesture !== "bow" && rawGesture !== "lamp" && rawGesture !== "bell") ||
            !this.bindOrVerifySender(sender, userId)
          ) {
            break;
          }
          const gesture: SilentGestureType = rawGesture;
          const now = Date.now();
          const lastAt = this.connectionLastGestureAt[sender.id] || 0;
          if (now - lastAt < SILENT_GESTURE_COOLDOWN_MS) {
            break;
          }
          const gestureKeys = Object.keys(this.connectionLastGestureAt);
          if (gestureKeys.length >= MAX_CLASSIC_THROTTLE_KEYS) {
            for (const k of gestureKeys) {
              if (now - this.connectionLastGestureAt[k] >= SILENT_GESTURE_COOLDOWN_MS) {
                delete this.connectionLastGestureAt[k];
              }
            }
            if (Object.keys(this.connectionLastGestureAt).length >= MAX_CLASSIC_THROTTLE_KEYS) {
              this.connectionLastGestureAt = Object.create(null);
            }
          }
          this.connectionLastGestureAt[sender.id] = now;
          this.ensureSilentRoomToday();

          this.state.silentRoomCounts[gesture] += 1;
          this.state.silentRoomTodayCounts[gesture] += 1;
          const event: SilentGestureEvent = {
            id: now.toString(36) + Math.random().toString(36).substring(2, 6),
            userId: userId.substring(0, 100),
            nickname: this.sanitizeNickname(data.payload?.nickname, "Anonymous"),
            gesture,
            timestamp: now,
          };
          this.state.recentSilentGestures = [event, ...this.state.recentSilentGestures].slice(0, MAX_SILENT_EVENTS);
          await this.room.storage.put(SILENT_ROOM_COUNTS_KEY, this.state.silentRoomCounts);
          await this.room.storage.put(SILENT_ROOM_TODAY_KEY, {
            date: this.state.silentRoomTodayDate,
            counts: this.state.silentRoomTodayCounts,
          });
          this.scheduleSilentRoomBroadcast();
          break;
        }

        case "startBuddyChallenge": {
          const fromUserId = typeof data.payload?.fromUserId === "string" ? data.payload.fromUserId.trim() : "";
          const toUserId = typeof data.payload?.toUserId === "string" ? data.payload.toUserId.trim() : "";
          if (!this.isSafeId(fromUserId) || !this.isSafeId(toUserId) || fromUserId === toUserId) break;
          if (!this.bindOrVerifySender(sender, fromUserId)) break;
          const pairKey = this.getPairKey(fromUserId, toUserId);
          if (!this.state.friendPairs[pairKey]) break;

          const durationDays: 7 | 21 = data.payload?.durationDays === 21 ? 21 : 7;
          const startDate = this.isValidCalendarDate(data.payload?.startDate)
            ? data.payload.startDate
            : new Date().toISOString().slice(0, 10);
          const fromNickname = this.sanitizeNickname(data.payload?.fromNickname);
          const toNickname = this.sanitizeNickname(data.payload?.toNickname);

          const users = [fromUserId, toUserId].sort() as [string, string];
          const challenge: BuddyChallenge = {
            id: `buddy_${pairKey}_${Date.now()}`,
            users,
            nicknames: {
              [fromUserId]: fromNickname || this.state.userNicknames[fromUserId] || "",
              [toUserId]: toNickname || this.state.userNicknames[toUserId] || "",
            },
            durationDays,
            startDate,
            litDates: { [fromUserId]: [startDate], [toUserId]: [] },
            createdAt: Date.now(),
          };

          this.state.buddyChallenges[pairKey] = challenge;
          await this.room.storage.put(`${BUDDY_CHALLENGE_KEY_PREFIX}${pairKey}`, challenge);
          this.sendBuddyChallengesToUser(fromUserId);
          this.sendBuddyChallengesToUser(toUserId);
          break;
        }

        case "lightBuddyLamp": {
          const userId = typeof data.payload?.userId === "string" ? data.payload.userId.trim() : "";
          const partnerUserId =
            typeof data.payload?.partnerUserId === "string" ? data.payload.partnerUserId.trim() : "";
          const date = typeof data.payload?.date === "string" ? data.payload.date.trim() : "";
          if (!this.isSafeId(userId) || !this.isSafeId(partnerUserId) || !this.isValidCalendarDate(date)) break;
          if (!this.bindOrVerifySender(sender, userId)) break;

          const pairKey = this.getPairKey(userId, partnerUserId);
          const challenge = this.state.buddyChallenges[pairKey];
          if (!challenge || !challenge.users.includes(userId)) break;

          const currentDates = challenge.litDates[userId] || [];
          if (!currentDates.includes(date)) {
            challenge.litDates[userId] = [...currentDates, date].slice(-30);
            await this.room.storage.put(`${BUDDY_CHALLENGE_KEY_PREFIX}${pairKey}`, challenge);
          }
          this.sendBuddyChallengesToUser(challenge.users[0]);
          this.sendBuddyChallengesToUser(challenge.users[1]);
          break;
        }

        case "getBuddyState": {
          const rawUserId = typeof data.userId === "string" ? data.userId.trim() : this.state.connectionUsers[sender.id];
          if (!this.isSafeId(rawUserId) || !this.bindOrVerifySender(sender, rawUserId)) break;
          const userId = rawUserId;
          this.safeSend(
            sender,
            JSON.stringify({
              type: "buddyChallengesUpdate",
              challenges: this.getBuddyChallengesForUser(userId),
            })
          );
          const pendingGifts = this.state.pendingRepairCardGifts[userId] || [];
          if (pendingGifts.length > 0) {
            this.safeSend(sender, JSON.stringify({ type: "pendingRepairGifts", gifts: pendingGifts }));
          }
          break;
        }

        case "giftRepairCard": {
          const fromUserId = typeof data.payload?.fromUserId === "string" ? data.payload.fromUserId.trim() : "";
          const toUserId = typeof data.payload?.toUserId === "string" ? data.payload.toUserId.trim() : "";
          if (!this.isSafeId(fromUserId) || !this.isSafeId(toUserId) || fromUserId === toUserId) break;
          if (!this.bindOrVerifySender(sender, fromUserId)) break;
          if (!this.state.friendPairs[this.getPairKey(fromUserId, toUserId)]) break;

          const now = Date.now();
          const giftThrottleKey = `${sender.id}:${toUserId}`;
          const lastGiftAt = this.connectionLastGiftAt[giftThrottleKey] || 0;
          if (now - lastGiftAt < REPAIR_GIFT_COOLDOWN_MS) {
            break;
          }
          const giftKeys = Object.keys(this.connectionLastGiftAt);
          if (giftKeys.length >= MAX_CLASSIC_THROTTLE_KEYS) {
            for (const k of giftKeys) {
              if (now - this.connectionLastGiftAt[k] >= REPAIR_GIFT_COOLDOWN_MS) {
                delete this.connectionLastGiftAt[k];
              }
            }
            if (Object.keys(this.connectionLastGiftAt).length >= MAX_CLASSIC_THROTTLE_KEYS) {
              this.connectionLastGiftAt = Object.create(null);
            }
          }
          this.connectionLastGiftAt[giftThrottleKey] = now;

          const gift: RepairCardGift = {
            id: now.toString(36) + Math.random().toString(36).substring(2, 6),
            fromUserId: fromUserId.substring(0, 100),
            fromNickname: this.sanitizeNickname(data.payload?.fromNickname),
            toUserId: toUserId.substring(0, 100),
            timestamp: now,
          };
          const existing = this.state.pendingRepairCardGifts[toUserId] || [];
          const next = [...existing, gift].slice(-MAX_REPAIR_GIFTS_PER_USER);
          this.state.pendingRepairCardGifts[toUserId] = next;
          await this.room.storage.put(`${REPAIR_GIFT_KEY_PREFIX}${toUserId}`, next);
          this.sendToUser(toUserId, JSON.stringify({ type: "repairCardGiftReceived", gift }));
          break;
        }

        case "claimRepairCardGifts": {
          const userId = typeof data.userId === "string" ? data.userId.trim() : this.state.connectionUsers[sender.id];
          if (!this.isSafeId(userId) || !this.bindOrVerifySender(sender, userId)) break;
          delete this.state.pendingRepairCardGifts[userId];
          await this.room.storage.delete(`${REPAIR_GIFT_KEY_PREFIX}${userId}`);
          break;
        }
      }
    } catch (err) {
      console.error("[PartyKit] Message error:", err);
    }
  }

  async onClose(connection: Party.Connection) {
    const userId = this.state.connectionUsers[connection.id];
    delete this.state.connectionUsers[connection.id];
    delete this.connectionLastGestureAt[connection.id];
    const connPrefix = `${connection.id}:`;
    for (const k of Object.keys(this.connectionLastEncouragementAt)) {
      if (k.startsWith(connPrefix)) {
        delete this.connectionLastEncouragementAt[k];
      }
    }
    for (const k of Object.keys(this.connectionLastGiftAt)) {
      if (k.startsWith(connPrefix)) {
        delete this.connectionLastGiftAt[k];
      }
    }
    let removedOnline = false;
    if (
      userId &&
      !this.hasActiveConnectionForUser(userId) &&
      Object.prototype.hasOwnProperty.call(this.state.onlineUsers, userId)
    ) {
      delete this.state.onlineUsers[userId];
      removedOnline = true;
    }
    if (removedOnline) {
      this.scheduleOnlineBroadcast();
    }
  }

  async onRequest(req: Party.Request) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json",
    };

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (req.method === "GET") {
      this.cleanupStaleOnlineUsers();
      this.ensureSilentRoomToday();
      this.ensureClassicHeatToday();
      let url: URL;
      try {
        url = new URL(req.url);
      } catch {
        return new Response(
          JSON.stringify({ ok: false, error: "Invalid URL" }),
          { status: 400, headers: corsHeaders }
        );
      }
      if (url.searchParams.get("view") === "classics_heat") {
        return new Response(
          JSON.stringify({
            status: "ok",
            ...this.getClassicHeatSnapshot(),
          }),
          { status: 200, headers: corsHeaders }
        );
      }

      const classicTotalPlays = Object.values(this.state.classicHeatCounts).reduce((acc, n) => acc + n, 0);
      return new Response(
        JSON.stringify({
          status: "ok",
          onlineCount: Object.keys(this.state.onlineUsers).length,
          leaderboardSize: Object.keys(this.state.leaderboard).length,
          silentRoomCounts: this.state.silentRoomCounts,
          silentRoomTodayCounts: this.state.silentRoomTodayCounts,
          classicTotalPlays,
          roomId: this.room.id,
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    if (req.method === "POST") {
      try {
        const rawContentLen =
          typeof req.headers?.get === "function" ? req.headers.get("content-length") : null;
        if (rawContentLen !== null) {
          const parsedLen = Number(rawContentLen.trim());
          if (Number.isFinite(parsedLen) && parsedLen > MAX_HTTP_POST_BYTES) {
            return new Response(
              JSON.stringify({ ok: false, error: "Payload too large" }),
              { status: 413, headers: corsHeaders }
            );
          }
        }
        let body: {
          action?: string;
          classicId?: string;
          visitorId?: string;
        };
        if (typeof req.text === "function") {
          const rawText = await req.text();
          if (rawText.length > MAX_HTTP_POST_BYTES) {
            return new Response(
              JSON.stringify({ ok: false, error: "Payload too large" }),
              { status: 413, headers: corsHeaders }
            );
          }
          body = JSON.parse(rawText) as {
            action?: string;
            classicId?: string;
            visitorId?: string;
          };
        } else {
          body = (await req.json()) as {
            action?: string;
            classicId?: string;
            visitorId?: string;
          };
        }
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return new Response(
            JSON.stringify({ ok: false, error: "Invalid request body" }),
            { status: 400, headers: corsHeaders }
          );
        }
        if (body?.action === "recordClassicPlay") {
          const classicId = typeof body.classicId === "string" ? body.classicId.trim() : "";
          const visitorId = typeof body.visitorId === "string" ? body.visitorId.trim() : "anon";
          const res = await this.recordClassicPlay(classicId, visitorId);
          if (!res) {
            return new Response(
              JSON.stringify({ ok: false, error: "Invalid classicId" }),
              { status: 400, headers: corsHeaders }
            );
          }
          return new Response(JSON.stringify(res), { status: 200, headers: corsHeaders });
        }
        return new Response(
          JSON.stringify({ ok: false, error: "Unsupported action" }),
          { status: 400, headers: corsHeaders }
        );
      } catch {
        return new Response(
          JSON.stringify({ ok: false, error: "Invalid JSON" }),
          { status: 400, headers: corsHeaders }
        );
      }
    }

    return new Response(
      JSON.stringify({ ok: false, error: "Method not allowed" }),
      { status: 405, headers: corsHeaders }
    );
  }

  ensureClassicHeatToday() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.state.classicHeatTodayDate !== today) {
      this.state.classicHeatTodayDate = today;
      this.state.classicHeatTodayCounts = Object.create(null);
    }
  }

  getClassicHeatSnapshot() {
    this.ensureClassicHeatToday();
    let totalPlays = 0;
    let todayTotalPlays = 0;
    const rows: Array<{ id: string; plays: number; todayPlays: number }> = [];
    for (const [id, plays] of Object.entries(this.state.classicHeatCounts)) {
      totalPlays += plays;
      const todayPlays = this.state.classicHeatTodayCounts[id] || 0;
      todayTotalPlays += todayPlays;
      rows.push({ id, plays, todayPlays });
    }
    rows.sort((a, b) => b.plays - a.plays || b.todayPlays - a.todayPlays);
    return {
      date: this.state.classicHeatTodayDate,
      totalPlays,
      todayTotalPlays,
      counts: this.state.classicHeatCounts,
      todayCounts: this.state.classicHeatTodayCounts,
      top: rows.slice(0, 50),
    };
  }

  async recordClassicPlay(classicId: string, visitorId?: string) {
    if (!CLASSIC_ID_REGEX.test(classicId) || FastingServer.FORBIDDEN_KEYS.has(classicId)) return null;
    if (
      !Object.prototype.hasOwnProperty.call(this.state.classicHeatCounts, classicId) &&
      Object.keys(this.state.classicHeatCounts).length >= MAX_CLASSIC_HEAT_KEYS
    ) {
      return null;
    }

    this.ensureClassicHeatToday();
    const now = Date.now();
    const safeVisitor = (visitorId || "anon").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "anon";
    const throttleKey = `${safeVisitor}:${classicId}`;
    const lastAt = this.classicPlayThrottle[throttleKey] || 0;

    if (now - lastAt < CLASSIC_PLAY_COOLDOWN_MS) {
      const totalPlays = Object.values(this.state.classicHeatCounts).reduce((acc, n) => acc + n, 0);
      return {
        ok: true,
        classicId,
        plays: this.state.classicHeatCounts[classicId] || 0,
        todayPlays: this.state.classicHeatTodayCounts[classicId] || 0,
        totalPlays,
        deduped: true,
      };
    }

    const throttleKeys = Object.keys(this.classicPlayThrottle);
    if (throttleKeys.length >= MAX_CLASSIC_THROTTLE_KEYS) {
      for (const k of throttleKeys) {
        if (now - this.classicPlayThrottle[k] > CLASSIC_PLAY_COOLDOWN_MS) {
          delete this.classicPlayThrottle[k];
        }
      }
      if (Object.keys(this.classicPlayThrottle).length >= MAX_CLASSIC_THROTTLE_KEYS) {
        this.classicPlayThrottle = Object.create(null);
      }
    }

    this.classicPlayThrottle[throttleKey] = now;
    this.state.classicHeatCounts[classicId] = (this.state.classicHeatCounts[classicId] || 0) + 1;
    this.state.classicHeatTodayCounts[classicId] = (this.state.classicHeatTodayCounts[classicId] || 0) + 1;

    await Promise.all([
      this.room.storage.put(CLASSIC_HEAT_COUNTS_KEY, this.state.classicHeatCounts),
      this.room.storage.put(CLASSIC_HEAT_TODAY_KEY, {
        date: this.state.classicHeatTodayDate,
        counts: this.state.classicHeatTodayCounts,
      }),
    ]);

    const totalPlays = Object.values(this.state.classicHeatCounts).reduce((acc, n) => acc + n, 0);
    return {
      ok: true,
      classicId,
      plays: this.state.classicHeatCounts[classicId],
      todayPlays: this.state.classicHeatTodayCounts[classicId],
      totalPlays,
      deduped: false,
    };
  }

  bindOrVerifySender(connection: Party.Connection, userId: string): boolean {
    if (!this.isSafeId(userId)) return false;
    const existing = this.state.connectionUsers[connection.id];
    if (existing) {
      return existing === userId;
    }
    this.state.connectionUsers[connection.id] = userId;
    return true;
  }

  verifyBoundSender(connection: Party.Connection, userId: string): boolean {
    if (!this.isSafeId(userId)) return false;
    const existing = this.state.connectionUsers[connection.id];
    return !existing || existing === userId;
  }

  safeSend(connection: Party.Connection, message: string) {
    try {
      connection.send(message);
    } catch {
      // Ignore closed/broken socket errors so sibling sockets continue receiving updates
    }
  }

  sendToUser(userId: string, message: string) {
    for (const connection of this.room.getConnections()) {
      if (this.state.connectionUsers[connection.id] === userId) {
        this.safeSend(connection, message);
      }
    }
  }

  isKnownDemoSeedClone(entry: LeaderboardEntry): boolean {
    const nick = (entry.nickname || "").trim();
    if (
      nick === "清风居士" &&
      entry.fastingDaysThisWeek === 6 &&
      entry.fastingDaysThisMonth === 12 &&
      entry.fastingDaysThisYear === 12 &&
      entry.meditationMinutesThisWeek === 45 &&
      entry.meditationMinutesThisYear === 45 &&
      entry.currentStreak === 12
    ) {
      return true;
    }
    if (
      nick === "Cloud Zen" &&
      entry.fastingDaysThisWeek === 6 &&
      entry.fastingDaysThisMonth === 12 &&
      entry.fastingDaysThisYear === 12 &&
      entry.meditationMinutesThisWeek === 0 &&
      entry.meditationMinutesThisYear === 0 &&
      entry.currentStreak === 12
    ) {
      return true;
    }
    return false;
  }

  async pruneDemoAndBurstClones(): Promise<number> {
    const toDelete = new Set<string>();
    const burstGroups = new Map<string, LeaderboardEntry[]>();

    for (const entry of Object.values(this.state.leaderboard)) {
      if (this.isKnownDemoSeedClone(entry)) {
        toDelete.add(entry.userId);
        continue;
      }
      const nick = (entry.nickname || "").trim();
      if (!nick) continue;
      const sig = [
        nick.normalize("NFKC").replace(/[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069\s]+/g, "").toLowerCase(),
        entry.fastingDaysThisWeek,
        entry.fastingDaysThisMonth,
        entry.fastingDaysThisYear,
        entry.meditationMinutesThisWeek,
        entry.meditationMinutesThisMonth,
        entry.meditationMinutesThisYear,
        entry.currentStreak,
      ].join("|");
      const list = burstGroups.get(sig) || [];
      list.push(entry);
      burstGroups.set(sig, list);
    }

    const BURST_WINDOW_MS = 10 * 60 * 1000;
    for (const group of burstGroups.values()) {
      if (group.length < 3) continue;
      let minUpdate = Infinity;
      let maxUpdate = -Infinity;
      for (const e of group) {
        if (e.lastUpdate < minUpdate) minUpdate = e.lastUpdate;
        if (e.lastUpdate > maxUpdate) maxUpdate = e.lastUpdate;
      }
      if (maxUpdate - minUpdate <= BURST_WINDOW_MS) {
        group.sort((a, b) => b.lastUpdate - a.lastUpdate);
        for (let i = 1; i < group.length; i++) {
          toDelete.add(group[i].userId);
        }
      }
    }

    for (const userId of toDelete) {
      delete this.state.leaderboard[userId];
      delete this.state.userNicknames[userId];
      await this.room.storage.delete(`${LEADERBOARD_KEY_PREFIX}${userId}`);
    }

    return toDelete.size;
  }

  getPeriodCutoffMs(period: LeaderboardPeriod, nowMs: number): number {
    const TZ_GRACE_MS = 14 * 60 * 60 * 1000;
    const d = new Date(nowMs);
    if (period === "weekly") {
      const daysSinceMonday = (d.getUTCDay() + 6) % 7;
      const mondayUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - daysSinceMonday);
      return mondayUtcMs - TZ_GRACE_MS;
    }
    if (period === "monthly") {
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - TZ_GRACE_MS;
    }
    return Date.UTC(d.getUTCFullYear(), 0, 1) - TZ_GRACE_MS;
  }

  getLeaderboard(category: LeaderboardCategory, period: LeaderboardPeriod): LeaderboardEntry[] {
    const nowMs = Date.now();
    const withScores = Object.values(this.state.leaderboard).map((entry) => ({
      entry,
      scores: this.getSortValues(entry, category, period, nowMs),
    }));

    const pool = withScores.filter((item) => item.scores.primary > 0);

    pool.sort((a, b) => {
      if (b.scores.primary !== a.scores.primary) return b.scores.primary - a.scores.primary;
      if (b.scores.secondary !== a.scores.secondary) return b.scores.secondary - a.scores.secondary;
      if (b.entry.lastUpdate !== a.entry.lastUpdate) return b.entry.lastUpdate - a.entry.lastUpdate;
      return a.entry.userId.localeCompare(b.entry.userId);
    });

    return pool.slice(0, 100).map((item, index) => ({
      ...item.entry,
      nickname: this.state.userNicknames[item.entry.userId] ?? item.entry.nickname,
      rank: index + 1,
    }));
  }

  getSortValues(
    entry: LeaderboardEntry,
    category: LeaderboardCategory,
    period: LeaderboardPeriod,
    nowMs = Date.now()
  ): { primary: number; secondary: number } {
    if (entry.lastUpdate > 0 && entry.lastUpdate < this.getPeriodCutoffMs(period, nowMs)) {
      return { primary: 0, secondary: 0 };
    }
    if (category === "fasting") {
      switch (period) {
        case "weekly": return { primary: entry.fastingDaysThisWeek, secondary: entry.currentStreak };
        case "monthly": return { primary: entry.fastingDaysThisMonth, secondary: entry.currentStreak };
        case "yearly": return { primary: entry.fastingDaysThisYear, secondary: entry.currentStreak };
      }
    } else {
      switch (period) {
        case "weekly": return { primary: entry.meditationMinutesThisWeek, secondary: entry.sessionCountThisWeek };
        case "monthly": return { primary: entry.meditationMinutesThisMonth, secondary: entry.meditationDaysThisMonth };
        case "yearly": return { primary: entry.meditationMinutesThisYear, secondary: entry.meditationDaysThisYear };
      }
    }
  }

  normalizeLeaderboardEntry(payload: unknown): LeaderboardEntry | null {
    if (!payload || typeof payload !== "object") return null;
    const raw = payload as Partial<LeaderboardEntry>;
    if (!this.isSafeId(raw.userId)) return null;

    const now = Date.now();
    return {
      userId: raw.userId.trim().substring(0, 100),
      nickname: this.sanitizeNickname(raw.nickname),
      lastUpdate: Math.min(now + MAX_FUTURE_SKEW_MS, this.toNumber(raw.lastUpdate, now)),
      currentStreak: this.clampNumber(raw.currentStreak, 36500),
      fastingDaysThisWeek: this.clampNumber(raw.fastingDaysThisWeek, 7),
      fastingDaysThisMonth: this.clampNumber(raw.fastingDaysThisMonth, 31),
      fastingDaysThisYear: this.clampNumber(raw.fastingDaysThisYear, 366),
      meditationMinutesThisWeek: this.clampNumber(raw.meditationMinutesThisWeek, 10080),
      meditationMinutesThisMonth: this.clampNumber(raw.meditationMinutesThisMonth, 44640),
      meditationMinutesThisYear: this.clampNumber(raw.meditationMinutesThisYear, 527040),
      meditationDaysThisMonth: this.clampNumber(raw.meditationDaysThisMonth, 31),
      meditationDaysThisYear: this.clampNumber(raw.meditationDaysThisYear, 366),
      sessionCountThisWeek: this.clampNumber(raw.sessionCountThisWeek, 500),
    };
  }

  normalizeSharedStats(payload: unknown): SharedStats | null {
    if (!payload || typeof payload !== "object") return null;
    const raw = payload as Partial<SharedStats>;
    if (!this.isSafeId(raw.userId)) return null;

    const MONTH_RE = /^\d{4}-(?:0[1-9]|1[0-2])$/;

    let dailyCurve: PracticeCurveDayPoint[] | undefined;
    if (Array.isArray(raw.dailyCurve)) {
      const boundedDaily = raw.dailyCurve.length > 90 ? raw.dailyCurve.slice(-90) : raw.dailyCurve;
      const dayMap = new Map<string, PracticeCurveDayPoint>();
      for (const item of boundedDaily) {
        if (!item || typeof item !== "object" || !this.isValidCalendarDate(item.date)) continue;
        dayMap.set(item.date, {
          date: item.date,
          fasting: item.fasting === 1 ? 1 : 0,
          meditation: this.clampNumber(item.meditation, 1440),
        });
      }
      if (dayMap.size > 0) {
        dailyCurve = Array.from(dayMap.values())
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-30);
      }
    }

    let monthlyCurve: PracticeCurveMonthPoint[] | undefined;
    if (Array.isArray(raw.monthlyCurve)) {
      const boundedMonthly = raw.monthlyCurve.length > 48 ? raw.monthlyCurve.slice(-48) : raw.monthlyCurve;
      const monthMap = new Map<string, PracticeCurveMonthPoint>();
      for (const item of boundedMonthly) {
        if (!item || typeof item !== "object" || typeof item.month !== "string" || !MONTH_RE.test(item.month)) continue;
        monthMap.set(item.month, {
          month: item.month,
          fastingDays: this.clampNumber(item.fastingDays, 31),
          meditationMinutes: this.clampNumber(item.meditationMinutes, 44640),
        });
      }
      if (monthMap.size > 0) {
        monthlyCurve = Array.from(monthMap.values())
          .sort((a, b) => a.month.localeCompare(b.month))
          .slice(-24);
      }
    }

    const practitionerTag =
      typeof raw.practitionerTag === "string"
        ? this.sanitizeNickname(raw.practitionerTag).substring(0, 32) || undefined
        : undefined;
    const practiceStartDate = this.isValidCalendarDate(raw.practiceStartDate)
      ? raw.practiceStartDate
      : undefined;

    const now = Date.now();
    return {
      userId: raw.userId.trim().substring(0, 100),
      nickname: this.sanitizeNickname(raw.nickname),
      streak: this.clampNumber(raw.streak, 36500),
      totalMeditationMinutes: this.clampNumber(raw.totalMeditationMinutes, 10_000_000),
      totalMerit: this.clampNumber(raw.totalMerit, 10_000_000),
      meditationSessionCount: this.clampNumber(raw.meditationSessionCount, 1_000_000),
      longestMeditationSession: this.clampNumber(raw.longestMeditationSession, 1440),
      totalMeditationDays: this.clampNumber(raw.totalMeditationDays, 36500),
      totalFastingDays:
        raw.totalFastingDays !== undefined ? this.clampNumber(raw.totalFastingDays, 36500) : undefined,
      longestStreak:
        raw.longestStreak !== undefined ? this.clampNumber(raw.longestStreak, 36500) : undefined,
      practitionerTag,
      practiceStartDate,
      dailyCurve,
      monthlyCurve,
      updatedAt: Math.min(now + MAX_FUTURE_SKEW_MS, this.toNumber(raw.updatedAt, now)),
    };
  }

  toNumber(value: unknown, fallback = 0): number {
    return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;
  }

  clampNumber(value: unknown, max: number, fallback = 0): number {
    return Math.min(max, this.toNumber(value, fallback));
  }

  broadcastOnlineUsers() {
    this.broadcastAll(JSON.stringify({
      type: "onlineUpdate",
      onlineCount: Object.keys(this.state.onlineUsers).length,
      onlineUsers: Object.values(this.state.onlineUsers),
    }));
  }

  scheduleLeaderboardBroadcast() {
    if (this.leaderboardBroadcastTimer) return;
    this.leaderboardBroadcastTimer = setTimeout(() => {
      this.leaderboardBroadcastTimer = null;
      this.broadcastLeaderboards();
    }, LEADERBOARD_BROADCAST_DELAY_MS);
    (this.leaderboardBroadcastTimer as unknown as { unref?: () => void })?.unref?.();
  }

  scheduleOnlineBroadcast() {
    if (this.onlineBroadcastTimer) return;
    this.onlineBroadcastTimer = setTimeout(() => {
      this.onlineBroadcastTimer = null;
      this.broadcastOnlineUsers();
    }, ONLINE_BROADCAST_DELAY_MS);
    (this.onlineBroadcastTimer as unknown as { unref?: () => void })?.unref?.();
  }

  flushPendingBroadcasts() {
    if (this.leaderboardBroadcastTimer) {
      clearTimeout(this.leaderboardBroadcastTimer);
      this.leaderboardBroadcastTimer = null;
      this.broadcastLeaderboards();
    }
    if (this.onlineBroadcastTimer) {
      clearTimeout(this.onlineBroadcastTimer);
      this.onlineBroadcastTimer = null;
      this.broadcastOnlineUsers();
    }
    if (this.silentRoomBroadcastTimer) {
      clearTimeout(this.silentRoomBroadcastTimer);
      this.silentRoomBroadcastTimer = null;
      this.broadcastSilentRoom();
    }
  }

  scheduleSilentRoomBroadcast() {
    if (this.silentRoomBroadcastTimer) return;
    this.silentRoomBroadcastTimer = setTimeout(() => {
      this.silentRoomBroadcastTimer = null;
      this.broadcastSilentRoom();
    }, SILENT_ROOM_BROADCAST_DELAY_MS);
    (this.silentRoomBroadcastTimer as unknown as { unref?: () => void })?.unref?.();
  }

  ensureSilentRoomToday() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.state.silentRoomTodayDate !== today) {
      this.state.silentRoomTodayDate = today;
      this.state.silentRoomTodayCounts = { bow: 0, lamp: 0, bell: 0 };
    }
  }

  broadcastSilentRoom() {
    this.ensureSilentRoomToday();
    this.broadcastAll(
      JSON.stringify({
        type: "silentRoomUpdate",
        counts: this.state.silentRoomCounts,
        todayCounts: this.state.silentRoomTodayCounts,
        recentEvents: this.state.recentSilentGestures,
      })
    );
  }

  getBuddyChallengesForUser(userId: string): BuddyChallenge[] {
    return Object.values(this.state.buddyChallenges).filter((c) => c.users.includes(userId));
  }

  sendBuddyChallengesToUser(userId: string) {
    this.sendToUser(
      userId,
      JSON.stringify({
        type: "buddyChallengesUpdate",
        challenges: this.getBuddyChallengesForUser(userId),
      })
    );
  }

  broadcastLeaderboards() {
    for (const cat of ["fasting", "meditation"] as LeaderboardCategory[]) {
      for (const per of ["weekly", "monthly", "yearly"] as LeaderboardPeriod[]) {
        const entries = this.getLeaderboard(cat, per);
        this.broadcastAll(JSON.stringify({
          type: "leaderboardUpdate",
          category: cat,
          period: per,
          entries,
          totalParticipants: Object.keys(this.state.leaderboard).length,
        }));
      }
    }
  }

  broadcastAll(message: string) {
    try {
      this.room.broadcast(message);
    } catch {
      // Ignore transient broadcast failures so deferred timers never crash the worker
    }
  }

  getPairKey(userA: string, userB: string): string {
    return [userA, userB].sort().join(":");
  }

  hasActiveConnectionForUser(userId: string): boolean {
    return Object.values(this.state.connectionUsers).includes(userId);
  }

  cleanupStaleOnlineUsers() {
    const now = Date.now();
    const activeUserIds = new Set(Object.values(this.state.connectionUsers));
    let changed = false;
    for (const [userId, user] of Object.entries(this.state.onlineUsers)) {
      if (now - user.startedAt > ONLINE_STALE_MS && !activeUserIds.has(userId)) {
        delete this.state.onlineUsers[userId];
        changed = true;
      }
    }
    if (changed) {
      this.scheduleOnlineBroadcast();
    }
  }

  sendPendingFriendRequests(connection: Party.Connection, userId: string) {
    const requests = (this.state.pendingFriendRequests[userId] || []).filter((r) => r.status === "pending");
    for (const request of requests) {
      this.safeSend(connection, JSON.stringify({ type: "friendRequestReceived", request }));
    }
  }

  sendFriendEncouragementHistory(connection: Party.Connection, userId: string) {
    this.safeSend(
      connection,
      JSON.stringify({
        type: "friendEncouragementHistory",
        encouragements: this.state.friendEncouragements[userId] || [],
      })
    );
  }

  getFriendsForUser(userId: string) {
    return Object.values(this.state.friendPairs)
      .filter((pair) => pair.users.includes(userId))
      .map((pair) => {
        const friendId = pair.users[0] === userId ? pair.users[1] : pair.users[0];
        return {
          userId: friendId,
          nickname: this.state.userNicknames[friendId] || "",
          addedAt: pair.addedAt,
        };
      });
  }
}
