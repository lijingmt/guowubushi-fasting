import type { StillMindState } from '../utils/stillMindChallenge';
import type { VitalityResetRecord } from '../utils/vitalityReset';

// 轻断食目标与阶梯类型
export type FastingGoal =
  | 'weight_loss'
  | 'gut_sleep'
  | 'mindful_discipline'
  | 'traditional_practice';

export type FastingTier = 'beginner' | 'intermediate' | 'classic' | 'omad';
export type PauseReason = 'social' | 'period' | 'travel' | 'recovery';
export type ThemeSkinId = 'bamboo' | 'celadon' | 'dunhuang' | 'ink';
export type PosterStyleId = 'xuan_paper' | 'song_celadon' | 'vermilion_gilt' | 'midnight_ink';
export type CravingTrigger = 'physical' | 'stress' | 'habit' | 'social';
export type OnboardingChallenge = 'late_cravings' | 'afternoon_slump' | 'consistency' | 'sleep_stress';

export interface CravingEvent {
  id: string;
  date: string; // YYYY-MM-DD
  hour: number; // 0..23
  shichenIndex: number; // 0..11
  trigger: CravingTrigger;
  survived: boolean;
  durationSec: number;
  timestamp: number;
}

export interface PausePass {
  active: boolean;
  reason: PauseReason;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export type WeeklySchedule = Record<number, FastingTier | 'rest'>; // 0=Sun..6=Sat

export interface WellnessRecord {
  id: string;
  date: string; // YYYY-MM-DD
  energy: number; // 1..5
  hunger: number; // 1..5
  mood: number; // 1..5
  sleep: number; // 1..5
  waistCm?: number;
  note?: string;
  timestamp: number;
}

export type TempleAffiliationRole = 'resident' | 'guest_monk' | 'home_lay' | 'custom';
export type LifestyleMode = 'office' | 'leisure';

export interface TempleAffiliation {
  siteId?: string;
  role: TempleAffiliationRole;
  customStatus?: string;
  dharmaTitle?: string;
  updatedAt: number;
}

// 用户设置类型
export interface UserSettings {
  reminderTime: string; // "21:00" - 每日提醒时间
  dailyCalorieGoal: number; // 每日卡路里目标
  dailyWaterGoal?: number; // 每日饮水目标（ml）
  enableNotifications: boolean; // 启用通知
  weightUnit: 'kg' | 'lb'; // 体重单位
  theme: 'light' | 'dark' | 'auto'; // 主题
  language: 'zh' | 'zh-Hant' | 'en' | 'es' | 'ja' | 'ko' | 'fr' | 'de' | 'pt' | 'ru' | 'ar' | 'it' | 'hi' | 'vi' | 'th'; // 语言
  languageManuallySelected?: boolean;
  themeSkin?: ThemeSkinId;
  posterStyle?: PosterStyleId;
  iCloudAutoSync?: boolean;
  appleHealthEnabled?: boolean;
  fastingGoal?: FastingGoal;
  fastingTier?: FastingTier;
  traditionalMode?: boolean;
  selectedPilgrimageRouteId?: string;
  selectedStampId?: string;
  weeklySchedule?: WeeklySchedule;
  pausePass?: PausePass | null;
  targetWeightKg?: number;
  customCutoffHour?: number;
  customFastingHours?: number;
  omadMealCutoffHour?: number;
  omadSafetyAcknowledged?: boolean;
  omadDisclaimerAgreedAt?: number;
  vitalityProfile?: 'classic_male' | 'female_cycle';
  cyclePauseActive?: boolean;
  cyclePauseUntilDate?: string;
  athleteMode?: boolean;
  athleteDayPhase?: 'training' | 'pre_game' | 'game_day' | 'recovery';
  athleteEventName?: string;
  athleteEventDate?: string;
  athleteCampCheckIns?: Record<string, boolean>;
  homeFocusMode?: boolean;
  lifestyleMode?: LifestyleMode;
  shichenTodoNotifications?: boolean;
  onboardingPersona?: 'eastern_zen' | 'secular_modern';
  thirdTabMode?: 'auto' | 'cantongqi' | 'meals' | 'listening';
  autoCloudSync?: boolean;
  onboardingChallenge?: OnboardingChallenge;
  dailyProteinGoalGrams?: number;
  smartNotifications?: {
    cravingGuard?: boolean;
    streakRescue?: boolean;
  };
  templeAffiliation?: TempleAffiliation | null;
}

// 打坐类型
export type MeditationType = 'cross_leg' | 'single_leg' | null;

// 打坐功法模式
export type PracticeMeditationMode =
  | 'standard'
  | 'vitality_transmutation'
  | 'ear_organ_perfect'
  | 'cantongqi_alchemy';

// 每日打卡记录类型
export interface DailyCheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  completed: boolean; // 是否完成过午不食
  brokeAfterNoon: boolean; // 是否在过午后进食
  checkInTime: number; // 打卡时间戳
  notes?: string; // 备注
  // 新增修练相关字段
  meditation?: boolean; // 是否打坐
  meditationType?: MeditationType; // 打坐类型：双盘/单盘
  meditationMinutes?: number; // 打坐时长（分钟）
  standingMeditation?: boolean; // 是否站桩
  standingMeditationMinutes?: number; // 站桩时长（分钟）
  scriptureChanting?: boolean; // 是否诵经
  scriptureListening?: boolean; // 是否听经
}

// 修行记录类型
export interface PracticeRecord {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'meditation' | 'standing_meditation' | 'scripture_chanting' | 'scripture_listening';
  duration?: number; // 时长（分钟），仅打坐和站桩需要
  subtype?: MeditationType; // 打坐子类型
  mode?: PracticeMeditationMode; // 打坐模式（常规/炼精化气/耳根圆通/参同契）
  scriptureId?: string; // 诵持经文曲目ID
  merit?: number; // 功德值
  timestamp: number; // 记录时间戳
}

export type MealQualityTag = 'protein' | 'fiber' | 'whole_food' | 'sugar_refined' | 'late_heavy';
export type DrinkSubtype = 'water' | 'tea' | 'coffee' | 'electrolyte';

// 饮食记录类型
export interface MealRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  name: string; // 食物名称
  calories: number; // 卡路里
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack'; // 餐型
  notes?: string; // 备注
  qualityTags?: MealQualityTag[];
  photoUri?: string;
  proteinGrams?: number;
  satietyScore?: number;
}

// 体重记录类型
export interface WeightRecord {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number; // 体重
  note?: string; // 备注
}

// 成就类型
export interface Achievement {
  id: string;
  titleKey: string; // 标题翻译键
  descriptionKey: string; // 描述翻译键
  icon: string; // 图标
  condition: (stats: UserStats) => boolean; // 解锁条件
  unlockedAt?: number; // 解锁时间
  // 兼容旧代码的getter
  title?: string; // 标题（已弃用，使用titleKey）
  description?: string; // 描述（已弃用，使用descriptionKey）
}

// 用户统计类型
export interface UserStats {
  totalCheckInDays: number; // 总打卡天数
  completedDays: number; // 完成过午不食天数
  currentStreak: number; // 当前连续天数
  longestStreak: number; // 最长连续天数
  totalMealsSkipped: number; // 跳过的餐数
  totalCaloriesSaved: number; // 节省的卡路里
  totalWeightLost: number; // 减重的公斤数
  achievements: string[]; // 已解锁的成就
  completionRate: number; // 完成率（百分比）
  totalHoursSaved: number; // 节省的总小时数（每天2小时）
  currentAbstinenceStreak: number; // 当前禁欲连续天数
  longestAbstinenceStreak: number; // 最长禁欲连续天数
  streakInGracePeriod: boolean; // 连胜是否处于宽限期
  // 修行统计
  totalMeditationMinutes: number; // 总打坐分钟数
  totalMeditationDays: number; // 打坐天数
  longestMeditationStreak: number; // 最长打坐连续天数
  meditationSessionCount: number; // 打坐次数
  longestMeditationSession: number; // 最长单次打坐时长（分钟）
  totalStandingMeditationMinutes: number; // 总站桩分钟数
  totalStandingMeditationDays: number; // 站桩天数
  totalMerit: number; // 总功德值
  // 单次禁食统计
  totalSingleFastingSessions: number; // 总禁食次数
  totalSingleFastingMinutes: number; // 总禁食分钟数
  currentSingleFastingStreak: number; // 当前禁食连续天数
  longestSingleFastingStreak: number; // 最长禁食连续天数
  fastingCaloriesSaved: number; // 禁食节省的卡路里
  fastingEstimatedWeightLoss: number; // 预计通过禁食减少的体重（kg）
}

// ============ 留存与每日目标类型 ============

export type DailyTaskId =
  | 'checkin'
  | 'water'
  | 'meal'
  | 'meditation'
  | 'fasting'
  | 'share'
  | 'friendEncourage';

export type DailyTaskTarget =
  | 'Home'
  | 'Meals'
  | 'Meditation'
  | 'Fasting'
  | 'Friends'
  | 'Share';

export interface DailyTask {
  id: DailyTaskId;
  title: string;
  description: string;
  icon: string;
  weight: number;
  completed: boolean;
  progress: number;
  goal: number;
  actionLabel: string;
  target: DailyTaskTarget;
  rewardText: string;
}

export interface DailyRating {
  date: string;
  stars: number;
  completedWeight: number;
  totalWeight: number;
  completedCount: number;
  taskCount: number;
  progress: number;
}

export interface DailyRewardResult {
  claimed: boolean;
  stars: number;
  energy: number;
  repairCards: number;
  message: string;
}

export interface FriendEncouragement {
  id: string;
  fromUserId: string;
  fromNickname: string;
  toUserId: string;
  toNickname: string;
  kind: 'like' | 'cheer' | 'streak';
  text?: string;
  timestamp: number;
}

export interface RetentionState {
  totalEnergy: number;
  repairCards: number;
  claimedDailyRewards: Record<string, number>;
  claimedMilestones: string[];
  shareDates: Record<string, number>;
  weeklyShareDates: Record<string, number>;
  friendEncouragementsSent: Record<string, string[]>;
  friendEncouragementsReceived: FriendEncouragement[];
}

export interface GrowthBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress: number;
  goal: number;
}

export interface GrowthProfile {
  level: number;
  title: string;
  lifetimeEnergy: number;
  availableEnergy: number;
  nextLevelEnergy: number;
  progressToNextLevel: number;
  badges: GrowthBadge[];
}

export interface RetentionMilestone {
  id: string;
  title: string;
  description: string;
  icon: string;
  reached: boolean;
  claimed: boolean;
  progress: number;
  goal: number;
  rewardEnergy: number;
  rewardRepairCards: number;
}

export interface WeeklySummary {
  weekKey: string;
  startDate: string;
  endDate: string;
  checkInDays: number;
  fastingDays: number;
  meditationMinutes: number;
  waterMl: number;
  waterGoalDays: number;
  mealRecordDays: number;
  fastingSessions: number;
  perfectDays: number;
  averageStars: number;
  completionRate: number;
  bestDay?: string;
}

// ============ 寺观地图与朝礼打卡类型 ============

export type SacredTradition = 'buddhist' | 'taoist' | 'mixed';
export type SacredRegion = 'china' | 'global';
export type SacredSiteImportance = 'ancestral' | 'major' | 'regional';

export interface SacredSiteContact {
  phone?: string;
  email?: string;
  website?: string;
}

export interface SacredSite {
  id: string;
  name: string;
  localName?: string;
  tradition: SacredTradition;
  region: SacredRegion;
  country: string;
  province?: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  importance: SacredSiteImportance;
  founded?: string;
  abbot?: string;
  steward?: string;
  contact?: SacredSiteContact;
  description: string;
  pilgrimageFocus: string;
  etiquette: string;
  sourceName: string;
  sourceUrl: string;
}

export type SacredRite = 'visit' | 'bow' | 'lamp' | 'meditation' | 'chant';

export interface SacredSiteCheckIn {
  id: string;
  siteId: string;
  date: string; // YYYY-MM-DD
  timestamp: number;
  rite: SacredRite;
  note?: string;
}

// 单次禁食会话记录
export interface FastingSession {
  id: string; // 唯一标识符
  startTime: number; // 开始时间戳
  endTime: number; // 计划结束时间戳
  durationHours: number; // 计划时长（小时）
  actualDurationMinutes?: number; // 实际时长（分钟），提前结束时记录
  status: 'active' | 'completed' | 'cancelled'; // 会话状态
  completedAt?: number; // 完成时间戳
  date: string; // YYYY-MM-DD，用于统计聚合
}

// 活跃禁食状态（内存中）
export interface ActiveFastingState {
  sessionId: string; // 会话ID
  startTime: number; // 开始时间戳
  endTime: number; // 计划结束时间戳
  durationHours: number; // 计划时长（小时）
  notificationId?: string; // 通知ID
}

// 饮水记录类型
export interface WaterRecord {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // 毫升
  time: string; // HH:mm
  drinkType?: DrinkSubtype;
}

// 健康数据同步状态
export interface HealthSyncStatus {
  healthKitEnabled: boolean; // iOS HealthKit
  googleFitEnabled: boolean; // Android Google Fit
  lastSyncTime?: number; // 最后同步时间
}

// ============ 社交类型 ============

export interface OnlineUser {
  id: string;
  nickname: string;
  activity: 'meditation' | 'fasting' | 'checkin';
  startedAt: number;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  fromNickname: string;
  toUserId: string;
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: number;
}

export interface Friend {
  userId: string;
  nickname: string;
  addedAt: number;
}

export interface PracticeCurveDayPoint {
  date: string;       // YYYY-MM-DD
  fasting: 0 | 1;     // 1 = completed noon-fast
  meditation: number; // meditation minutes that day
}

export interface PracticeCurveMonthPoint {
  month: string;             // YYYY-MM
  fastingDays: number;       // completed fasting days in month
  meditationMinutes: number; // total meditation minutes in month
}

export interface SharedStats {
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

// 排行榜类型
export interface LeaderboardEntry {
  userId: string;
  nickname: string;
  rank?: number;
  lastUpdate: number;
  currentStreak: number;
  // 过午不食时段统计
  fastingDaysThisWeek: number;
  fastingDaysThisMonth: number;
  fastingDaysThisYear: number;
  // 打坐时段统计
  meditationMinutesThisWeek: number;
  meditationMinutesThisMonth: number;
  meditationMinutesThisYear: number;
  meditationDaysThisMonth: number;
  meditationDaysThisYear: number;
  sessionCountThisWeek: number;
}

// 无言共修互动与结伴挑战类型（无自由文本，100% 合规）
export type SilentGestureType = 'bow' | 'lamp' | 'bell';

export interface SilentRoomCounts {
  bow: number;
  lamp: number;
  bell: number;
}

export interface SilentGestureEvent {
  id: string;
  userId: string;
  nickname: string;
  gesture: SilentGestureType;
  timestamp: number;
}

export interface BuddyChallenge {
  id: string;
  users: [string, string];
  nicknames: Record<string, string>;
  durationDays: 7 | 21;
  startDate: string; // YYYY-MM-DD
  litDates: Record<string, string[]>;
  createdAt: number;
}

export interface RepairCardGift {
  id: string;
  fromUserId: string;
  fromNickname: string;
  toUserId: string;
  timestamp: number;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: number;
  appVersion: string;
  data: {
    settings?: UserSettings;
    checkInRecords?: DailyCheckIn[];
    mealRecords?: MealRecord[];
    weightRecords?: WeightRecord[];
    waterRecords?: WaterRecord[];
    practiceRecords?: PracticeRecord[];
    fastingSessions?: FastingSession[];
    retentionState?: RetentionState;
    sacredSiteCheckIns?: SacredSiteCheckIn[];
    wellnessRecords?: WellnessRecord[];
    cravingEvents?: CravingEvent[];
    hungerRescueCount?: number;
    scriptureListeningStats?: Record<string, unknown>;
    vitalityResetRecords?: VitalityResetRecord[];
    stillMindState?: StillMindState;
  };
}

// 导航类型
export type RootStackParamList = {
  Home: undefined;
  CheckIn: undefined;
  Meals: undefined;
  Stats: undefined;
  Settings: undefined;
  MealDetail: { mealId?: string };
  History: undefined;
  Achievements: undefined;
  Friends: undefined;
  FriendDetail: { userId: string; nickname: string };
  Leaderboard: undefined;
  Retention: undefined;
  Fasting: undefined;
  TempleMapDetail: undefined;
};

export type TabParamList = {
  Home: undefined;
  Meditation: undefined;
  Explore: undefined;
  Settings: undefined;
};
