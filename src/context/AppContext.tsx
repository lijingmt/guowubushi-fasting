import React, { useState, useEffect, useMemo, useRef, createContext, useContext, ReactNode } from 'react';
import { Alert, AppState, useColorScheme, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  UserSettings,
  DailyCheckIn,
  MealRecord,
  WeightRecord,
  WaterRecord,
  UserStats,
  HealthSyncStatus,
  PracticeRecord,
  MeditationType,
  PracticeMeditationMode,
  FastingSession,
  ActiveFastingState,
  DailyTask,
  DailyRating,
  RetentionState,
  GrowthProfile,
  WeeklySummary,
  RetentionMilestone,
  DailyRewardResult,
  FriendEncouragement,
  WellnessRecord,
  CravingEvent,
  CravingTrigger,
  MealQualityTag,
  DrinkSubtype,
} from '../types';
import {
  computeVitalityStats,
  type VitalityIntentionId,
  type VitalityResetRecord,
  type VitalityStats,
} from '../utils/vitalityReset';
import {
  DEFAULT_STILL_MIND_STATE,
  computeStillMindProgress,
  type DistractionTag,
  type StillMindAnchor,
  type StillMindProgress,
  type StillMindState,
} from '../utils/stillMindChallenge';
import Constants from 'expo-constants';
import { DEFAULT_SETTINGS } from '../constants/achievements';
import {
  getLocalDateString,
  isChineseLanguage,
  isTraditionalChineseLanguage,
} from '../utils/date';
import { resolveDeviceLocale, type DeviceLocaleInput } from '../utils/locale';
import {
  FASTING_TIERS,
  computeFastingMilestoneTriggers,
  getChineseShichen,
  getProtectedDates,
  resolveEffectiveTierWindow,
  shouldAutoCheckInOnFastComplete,
  toZhHantFastingRhythmText,
} from '../utils/fastingRhythm';
import { localizeSundialQuickActionCopy } from '../utils/fastingRhythmLocale';
import { maybeRequestStoreReview } from '../services/storeReview';
import {
  ensureAndroidNotificationChannel,
  syncSmartNotifications,
} from '../services/smartNotifications';
import {
  buildCutoffReminderCopy,
  buildDailyReminderBody,
  buildFastingMilestoneCopy,
} from '../utils/smartNotificationPlanner';
import { computeUserStats } from '../utils/stats';
import { parseAndValidateBackupPayload, type BackupSummary } from '../utils/backup';
import {
  mergeAutoPracticeIntoNotes,
  type DailyCheckInPracticePatch,
} from '../utils/checkInAutoSync';
import {
  buildCloudSyncFingerprint,
  shouldOfferCloudRestore,
  shouldTriggerAutoCloudSync,
} from '../utils/cloudAutoSync';
import {
  getSettings,
  saveSettings,
  getCheckInRecords,
  saveCheckInRecord,
  getMealRecords,
  saveMealRecord,
  deleteMealRecord,
  getWeightRecords,
  saveWeightRecord,
  deleteWeightRecord,
  getWaterRecords,
  saveWaterRecord,
  deleteWaterRecord,
  deleteTodayWaterRecords,
  getHealthSyncStatus,
  saveHealthSyncStatus,
  getPracticeRecords,
  savePracticeRecord,
  deleteTodayPracticeRecords,
  getFastingSessions,
  saveFastingSession,
  getActiveFastingState,
  saveActiveFastingState,
  updateFastingSessionStatus,
  calculateFastingStats,
  getRetentionState,
  saveRetentionState,
  getWellnessRecords,
  saveWellnessRecord,
  getCravingEvents,
  saveCravingEvent,
  getHungerRescueCount,
  incrementHungerRescueCount,
  getVitalityResetRecords,
  saveVitalityResetRecord,
  getStillMindState,
  saveStillMindState,
  getScriptureListeningStats,
  saveScriptureListeningStats,
  exportAllLocalData,
  restoreAllLocalData,
} from '../services/storage';
import {
  applyScripturePassResult,
  type ScriptureListeningStatsMap,
  type ScripturePassEvent,
} from '../utils/scriptureListeningStats';
import {
  loadLocalHealthMetrics,
  saveManualLocalHealthMetrics,
  saveMindfulMinutesToAppleHealth,
  saveWaterToAppleHealth,
  saveWeightToAppleHealth,
  syncAndroidHealthConnectMetrics,
  syncAppleHealthMetrics,
  type NativeHealthMetrics,
} from '../services/nativeHealth';
import { drainPendingWidgetActions } from '../services/widgetBridge';
import { formatFastTimestamp, validateEditedFastingWindow } from '../utils/fastingEdit';
import {
  buildWatchSyncSnapshot,
  drainPendingWatchActions,
  filterUnprocessedWatchActions,
  pushWatchSnapshot,
  subscribeWatchActions,
  type WatchInboundAction,
} from '../services/watchBridge';
import {
  getICloudStatus,
  pullBackupFromICloud,
  pushBackupToICloud,
  type CloudSyncStatus,
} from '../services/cloudSync';
import {
  DEFAULT_RETENTION_STATE,
  buildDailyTasks,
  buildGrowthProfile,
  buildMilestoneRewards,
  buildWeeklySummary,
  calculateDailyRating,
  canRepairYesterday,
  countPerfectRewardDays,
  getDateString,
  normalizeRetentionState,
} from '../utils/retention';
import { getTranslations, type Language, type TranslationStrings } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';
import { Colors, getThemeColors } from '../theme/colors';
import { saveWidgetSnapshot } from '../utils/widgetSnapshot';
import {
  DEFAULT_PRO_STATE,
  detectNativeBillingSupport,
  fetchStoreKitProducts,
  incrementMonthlyPausePassUsage,
  loadProState,
  purchaseNativeProduct,
  restoreNativePurchases,
  syncNativeEntitlements,
  type ProEntitlementState,
  type StoreKitProductInfo,
} from '../services/iap';
import {
  canUsePausePassThisMonth,
  hasTierAccess,
  resolveEffectiveThemeSkin,
  resolveSubscriptionTier,
  TEA_TIP_IDS,
  type PaidTier,
  type SubscriptionTier,
} from '../utils/proCatalog';

const DAILY_REMINDER_NOTIFICATION_ID_KEY = '@guowu_daily_reminder_notification_id';
const CUTOFF_REMINDER_NOTIFICATION_ID_KEY = '@guowu_cutoff_reminder_notification_id';
const FASTING_NOTIFICATION_ID_KEY = '@guowu_fasting_notification_id';
const FASTING_MILESTONE_IDS_KEY = '@guowu_fasting_milestone_notification_ids';
const DAILY_REMINDER_NOTIFICATION_KIND = 'dailyReminder';
const DAILY_REMINDER_IDENTIFIER = 'guowu-daily-reminder';
const CUTOFF_REMINDER_IDENTIFIER = 'guowu-cutoff-reminder';
const LEGACY_DAILY_REMINDER_TITLES = ['过午不食打卡', 'Daily Check-In'];

const isDailyReminderRequest = (request: Notifications.NotificationRequest) => {
  const requestData = (request.content.data || {}) as Record<string, unknown>;
  if (requestData.kind === DAILY_REMINDER_NOTIFICATION_KIND) {
    return true;
  }

  // 旧版本注册的通知没有 data.kind，且 Android 上读回的 trigger 形态不可靠，
  // 只按标题识别即可覆盖旧版本积累的重复每日提醒。
  const title = typeof request.content.title === 'string' ? request.content.title : '';
  return LEGACY_DAILY_REMINDER_TITLES.includes(title);
};

// 检测设备语言与单位并返回对应的应用设置
const detectDeviceLocale = () => {
  try {
    return resolveDeviceLocale(getLocales() as readonly DeviceLocaleInput[]);
  } catch {
    return resolveDeviceLocale(null);
  }
};

// 配置通知行为
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

interface AppContextType {
  // 主题
  colors: Colors;
  isDarkMode: boolean;
  toggleTheme: () => void;

  // 设置
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  language: Language;
  t: TranslationStrings;

  // 打卡
  checkInRecords: DailyCheckIn[];
  todayCheckIn: DailyCheckIn | null;
  hasCheckedToday: boolean;
  dailyCheckIn: (
    completed: boolean,
    notes?: string,
    practicePatch?: DailyCheckInPracticePatch
  ) => Promise<void>;

  // 饮食
  mealRecords: MealRecord[];
  todayMeals: MealRecord[];
  todayCalories: number;
  addMeal: (meal: Omit<MealRecord, 'id' | 'date'>) => Promise<void>;
  removeMeal: (id: string) => Promise<void>;

  // 体重
  weightRecords: WeightRecord[];
  addWeight: (weight: number, date?: string, note?: string) => Promise<void>;
  removeWeight: (id: string) => Promise<void>;

  // 饮水
  waterRecords: WaterRecord[];
  todayWater: number;
  addWater: (amount: number, drinkType?: DrinkSubtype) => Promise<void>;
  undoLastTodayWater: () => Promise<boolean>;

  // 统计
  stats: UserStats;
  refreshStats: () => Promise<void>;

  // 健康同步
  healthSync: HealthSyncStatus;
  updateHealthSync: (status: Partial<HealthSyncStatus>) => Promise<void>;

  // 修行
  practiceRecords: PracticeRecord[];
  addPractice: (
    type: 'meditation' | 'standing_meditation' | 'scripture_chanting' | 'scripture_listening',
    duration?: number,
    subtype?: MeditationType,
    meta?: {
      mode?: PracticeMeditationMode;
      scriptureId?: string;
    }
  ) => Promise<void>;
  deleteTodayPracticeAndWater: () => Promise<void>;

  // 单次禁食
  activeFasting: ActiveFastingState | null;
  fastingSessions: FastingSession[];
  startFastingSession: (durationHours: number, customStartTimeMs?: number) => Promise<void>;
  adjustActiveFastingStartTime: (newStartTime: number, newDurationHours?: number) => Promise<void>;
  updateFastingSessionTimes: (sessionId: string, newStartTime: number, newEndTime: number) => Promise<void>;
  logManualFastingSession: (startTime: number, endTime: number) => Promise<void>;
  cancelFastingSession: () => Promise<void>;
  completeFastingSession: () => Promise<void>;

  // 身心体感与抗饿急救 & 原生健康/iCloud 同步
  wellnessRecords: WellnessRecord[];
  todayWellness: WellnessRecord | null;
  saveDailyWellness: (input: Omit<WellnessRecord, 'id' | 'date' | 'timestamp'>) => Promise<void>;
  cravingEvents: CravingEvent[];
  recordCravingEvent: (input: { trigger: CravingTrigger; survived: boolean; durationSec?: number }) => Promise<void>;
  hungerRescueCount: number;
  recordHungerRescue: () => Promise<number>;
  vitalityRecords: VitalityResetRecord[];
  vitalityStats: VitalityStats;
  recordVitalityReset: (input: { durationSec: number; intention: VitalityIntentionId }) => Promise<VitalityResetRecord[]>;
  stillMindState: StillMindState;
  stillMindProgress: StillMindProgress;
  logStillMindCatch: (tag: DistractionTag) => Promise<void>;
  logStillMindChant: () => Promise<void>;
  completeStillMindPractice: (minutes: number) => Promise<void>;
  updateStillMindAnchor: (anchor: StillMindAnchor) => Promise<void>;
  healthMetrics: NativeHealthMetrics | null;
  syncAppleHealth: () => Promise<NativeHealthMetrics>;
  updateLocalHealthMetrics: (
    patch: Partial<
      Pick<
        NativeHealthMetrics,
        'lastNightSleepHours' | 'todaySteps' | 'restingHeartRateBpm' | 'hrvMs' | 'activeCaloriesKcal' | 'bodyFatPct'
      >
    >
  ) => Promise<NativeHealthMetrics>;
  scriptureListeningStats: ScriptureListeningStatsMap;
  recordScriptureListeningPass: (event: ScripturePassEvent) => Promise<void>;
  cloudSyncStatus: CloudSyncStatus;
  syncToICloud: () => Promise<{ success: boolean; message: string }>;
  restoreFromICloud: () => Promise<{ success: boolean; message: string }>;
  onboardingRerunNonce: number;
  requestOnboardingRerun: () => void;
  exportBackupJson: () => Promise<string>;
  importBackupJson: (rawJson: string) => Promise<{ success: boolean; message: string; summary?: BackupSummary }>;

  // 留存激励
  retentionState: RetentionState;
  dailyTasks: DailyTask[];
  dailyRating: DailyRating;
  growthProfile: GrowthProfile;
  weeklySummary: WeeklySummary;
  milestoneRewards: RetentionMilestone[];
  claimDailyReward: () => Promise<DailyRewardResult>;
  useStreakRepairCard: () => Promise<{ success: boolean; message: string }>;
  claimMilestoneReward: (milestoneId: string) => Promise<{ success: boolean; message: string }>;
  recordShareAction: (kind?: 'daily' | 'weekly') => Promise<void>;
  recordFriendEncouragement: (toUserId: string) => Promise<void>;
  recordReceivedFriendEncouragement: (encouragement: FriendEncouragement) => Promise<void>;
  consumeRepairCardForGift: () => Promise<boolean>;
  receiveRepairCardGifts: (count: number) => Promise<void>;

  // Pro 分层会员与随喜奉茶
  proState: ProEntitlementState;
  isBillingEnabled: boolean;
  subscriptionTier: SubscriptionTier;
  isLiteUnlocked: boolean;
  isProUnlocked: boolean;
  proProducts: StoreKitProductInfo[];
  proStoreVisible: boolean;
  proStoreHint: string | null;
  proStorePreferredTier: PaidTier;
  proBusy: boolean;
  teaThankYouProductId: string | null;
  openProStore: (hint?: string, preferredTier?: PaidTier) => void;
  closeProStore: () => void;
  dismissTeaThankYou: () => void;
  refreshProEntitlements: () => Promise<void>;
  purchaseProProduct: (productId: string) => Promise<void>;
  restoreProPurchases: () => Promise<void>;
  canActivatePausePassThisMonth: boolean;
  recordPausePassUsage: () => Promise<void>;

  // 加载状态
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // 主题
  const systemColorScheme = useColorScheme();

  // 设置（首帧即按系统语言初始化，避免英文/西语设备闪现中文）
  const [initialDeviceLocale] = useState(() => detectDeviceLocale());
  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...DEFAULT_SETTINGS,
    language: initialDeviceLocale.language,
    weightUnit: initialDeviceLocale.weightUnit,
    languageManuallySelected: false,
  }));
  const settingsRef = useRef<UserSettings>(settings);
  const [language, setLanguage] = useState<Language>(initialDeviceLocale.language);
  const dailyReminderScheduleTokenRef = useRef(0);
  const statsCalcTokenRef = useRef(0);
  const proBusyRef = useRef(false);

  const [proState, setProState] = useState<ProEntitlementState>(DEFAULT_PRO_STATE);
  const proStateRef = useRef<ProEntitlementState>(DEFAULT_PRO_STATE);
  const [proProducts, setProProducts] = useState<StoreKitProductInfo[]>([]);
  const [proStoreVisible, setProStoreVisible] = useState(false);
  const [proStoreHint, setProStoreHint] = useState<string | null>(null);
  const [proStorePreferredTier, setProStorePreferredTier] = useState<PaidTier>('pro');
  const [proBusy, setProBusy] = useState(false);
  const [teaThankYouProductId, setTeaThankYouProductId] = useState<string | null>(null);
  const [isBillingEnabled, setIsBillingEnabled] = useState<boolean>(Platform.OS === 'ios');
  const subscriptionTier: SubscriptionTier = isBillingEnabled ? proState.tier : 'pro';
  const isLiteUnlocked = hasTierAccess(subscriptionTier, 'lite');
  const isProUnlocked = hasTierAccess(subscriptionTier, 'pro');

  // 根据主题设置 + 东方美学皮肤确定颜色（未解锁雅致/全享时平滑回落默认青竹主题）
  const resolvedScheme: 'light' | 'dark' =
    settings.theme === 'auto'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : settings.theme === 'dark'
      ? 'dark'
      : 'light';
  const isDarkMode = resolvedScheme === 'dark';
  const effectiveThemeSkin = resolveEffectiveThemeSkin(settings.themeSkin || 'bamboo', isLiteUnlocked);
  const colors: Colors = useMemo(
    () => getThemeColors(resolvedScheme, effectiveThemeSkin),
    [resolvedScheme, effectiveThemeSkin]
  );

  // 打卡
  const [checkInRecords, setCheckInRecords] = useState<DailyCheckIn[]>([]);
  const [todayCheckIn, setTodayCheckIn] = useState<DailyCheckIn | null>(null);
  const [hasCheckedToday, setHasCheckedToday] = useState(false);

  // 饮食
  const [mealRecords, setMealRecords] = useState<MealRecord[]>([]);
  const [todayMeals, setTodayMeals] = useState<MealRecord[]>([]);
  const [todayCalories, setTodayCalories] = useState(0);

  // 体重
  const [weightRecords, setWeightRecords] = useState<WeightRecord[]>([]);

  // 饮水
  const [waterRecords, setWaterRecords] = useState<WaterRecord[]>([]);
  const [todayWater, setTodayWater] = useState(0);

  // 修行
  const [practiceRecords, setPracticeRecords] = useState<PracticeRecord[]>([]);

  // 单次禁食
  const [activeFasting, setActiveFasting] = useState<ActiveFastingState | null>(null);
  const activeFastingRef = useRef<ActiveFastingState | null>(null);
  activeFastingRef.current = activeFasting;
  const [fastingSessions, setFastingSessions] = useState<FastingSession[]>([]);
  const fastingActionLockRef = useRef(false);

  // 统计
  const [stats, setStats] = useState<UserStats>({
    totalCheckInDays: 0,
    completedDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalMealsSkipped: 0,
    totalCaloriesSaved: 0,
    totalWeightLost: 0,
    achievements: [],
    completionRate: 0,
    totalHoursSaved: 0,
    currentAbstinenceStreak: 0,
    longestAbstinenceStreak: 0,
    streakInGracePeriod: false,
    totalMeditationMinutes: 0,
    totalMeditationDays: 0,
    longestMeditationStreak: 0,
    meditationSessionCount: 0,
    longestMeditationSession: 0,
    totalStandingMeditationMinutes: 0,
    totalStandingMeditationDays: 0,
    totalMerit: 0,
    totalSingleFastingSessions: 0,
    totalSingleFastingMinutes: 0,
    currentSingleFastingStreak: 0,
    longestSingleFastingStreak: 0,
    fastingCaloriesSaved: 0,
    fastingEstimatedWeightLoss: 0,
  });

  // 健康同步
  const [healthSync, setHealthSync] = useState<HealthSyncStatus>({
    healthKitEnabled: false,
    googleFitEnabled: false,
  });

  // 留存激励
  const [retentionState, setRetentionState] = useState<RetentionState>(DEFAULT_RETENTION_STATE);
  const retentionStateRef = useRef<RetentionState>(DEFAULT_RETENTION_STATE);
  const retentionActionLockRef = useRef(false);

  // 身心体感与抗饿急救 & Apple Health / iCloud 状态
  const [wellnessRecords, setWellnessRecords] = useState<WellnessRecord[]>([]);
  const [cravingEvents, setCravingEvents] = useState<CravingEvent[]>([]);
  const [hungerRescueCount, setHungerRescueCount] = useState(0);
  const [vitalityRecords, setVitalityRecords] = useState<VitalityResetRecord[]>([]);
  const [stillMindState, setStillMindState] = useState<StillMindState>(DEFAULT_STILL_MIND_STATE);
  const stillMindStateRef = useRef<StillMindState>(DEFAULT_STILL_MIND_STATE);
  const [healthMetrics, setHealthMetrics] = useState<NativeHealthMetrics | null>(null);
  const [scriptureListeningStats, setScriptureListeningStats] =
    useState<ScriptureListeningStatsMap>({});
  const scriptureListeningStatsRef = useRef<ScriptureListeningStatsMap>({});
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>({
    available: false,
    hasBackup: false,
    lastSyncedAt: null,
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    retentionStateRef.current = retentionState;
  }, [retentionState]);

  const [todayDate, setTodayDate] = useState<string>(() => getDateString());

  useEffect(() => {
    const refreshTodayDate = () => {
      const next = getDateString();
      setTodayDate((prev) => (prev === next ? prev : next));
    };
    let interval: ReturnType<typeof setInterval> | null = setInterval(refreshTodayDate, 60_000);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshTodayDate();
        if (!interval) {
          interval = setInterval(refreshTodayDate, 60_000);
        }
      } else if (interval) {
        clearInterval(interval);
        interval = null;
      }
    });
    return () => {
      sub.remove();
      if (interval) clearInterval(interval);
    };
  }, []);

  // Recompute daily slices if midnight rolls over while app remains open
  useEffect(() => {
    if (isLoading) return;
    const todayRecord = checkInRecords.find((r) => r.date === todayDate) || null;
    setTodayCheckIn(todayRecord);
    setHasCheckedToday(Boolean(todayRecord?.completed));

    const todayMealList = mealRecords.filter((r) => r.date === todayDate);
    setTodayMeals(todayMealList);
    setTodayCalories(
      todayMealList.reduce(
        (sum, item) => sum + (Number.isFinite(item.calories) && item.calories > 0 ? item.calories : 0),
        0
      )
    );

    const water = waterRecords
      .filter((r) => r.date === todayDate)
      .reduce(
        (sum, record) => sum + (Number.isFinite(record.amount) && record.amount > 0 ? record.amount : 0),
        0
      );
    setTodayWater(water);
  }, [todayDate, checkInRecords, mealRecords, waterRecords, isLoading]);

  const vitalityStats = useMemo(
    () => computeVitalityStats(vitalityRecords, todayDate),
    [vitalityRecords, todayDate]
  );

  const stillMindProgress = useMemo(
    () => computeStillMindProgress(stillMindState, todayDate),
    [stillMindState, todayDate]
  );

  const dailyTasks = useMemo(
    () =>
      buildDailyTasks({
        date: todayDate,
        language,
        settings,
        checkInRecords,
        mealRecords,
        waterRecords,
        practiceRecords,
        fastingSessions,
        activeFasting,
        retentionState,
      }),
    [
      todayDate,
      language,
      settings,
      checkInRecords,
      mealRecords,
      waterRecords,
      practiceRecords,
      fastingSessions,
      activeFasting,
      retentionState,
    ]
  );

  const dailyRating = useMemo(
    () => calculateDailyRating(dailyTasks, todayDate),
    [dailyTasks, todayDate]
  );

  const weeklySummary = useMemo(
    () =>
      buildWeeklySummary({
        language,
        settings,
        checkInRecords,
        mealRecords,
        waterRecords,
        practiceRecords,
        fastingSessions,
        activeFasting,
        retentionState,
        endDate: todayDate,
      }),
    [
      todayDate,
      language,
      settings,
      checkInRecords,
      mealRecords,
      waterRecords,
      practiceRecords,
      fastingSessions,
      activeFasting,
      retentionState,
    ]
  );

  const growthProfile = useMemo(
    () => buildGrowthProfile(stats, retentionState, weeklySummary, language),
    [stats, retentionState, weeklySummary, language]
  );

  const milestoneRewards = useMemo(
    () => buildMilestoneRewards(stats, weeklySummary, retentionState, language),
    [stats, weeklySummary, retentionState, language]
  );

  // 初始化数据
  useEffect(() => {
    void initializeData();
  }, []);

  // 计算统计数据（设置中的周休假/暂停护航/跨日变化也需重算连胜保护）
  useEffect(() => {
    void calculateStats();
  }, [checkInRecords, weightRecords, practiceRecords, fastingSessions, settings.pausePass, settings.weeklySchedule, todayDate]);

  // 只在加载完成、提醒开关、提醒时间、断食阶梯或语言改变时调度一次每日提醒。
  useEffect(() => {
    if (isLoading) return;
    if (settings.enableNotifications) {
      void scheduleDailyReminder();
    } else {
      void cancelDailyReminderNotifications();
    }
  }, [isLoading, settings.reminderTime, settings.fastingTier, settings.customCutoffHour, settings.omadMealCutoffHour, settings.enableNotifications, language]);

  const initializeData = async () => {
    try {
      // 检查是否首次启动
      const settingsData = await AsyncStorage.getItem('@guowu_settings');
      const isFirstLaunch = settingsData === null;

      // 加载设置
      let savedSettings = await getSettings();
      const detected = detectDeviceLocale();

      // 首次启动按设备系统语言+计量单位初始化；非手动切换时跟随系统语言变更
      if (isFirstLaunch) {
        savedSettings = {
          ...savedSettings,
          language: detected.language,
          weightUnit: detected.weightUnit,
          languageManuallySelected: false,
        };
        await saveSettings(savedSettings);
      } else if (savedSettings.languageManuallySelected === false && savedSettings.language !== detected.language) {
        savedSettings = {
          ...savedSettings,
          language: detected.language,
        };
        await saveSettings(savedSettings);
      }

      settingsRef.current = savedSettings;
      setSettings(savedSettings);
      setLanguage(savedSettings.language);

      const [
        savedCheckIns,
        savedMeals,
        savedWeights,
        savedWater,
        savedPractices,
        savedFastingSessions,
        savedActiveFasting,
        savedHealthSync,
        savedRetentionState,
        savedWellness,
        savedCravings,
        savedRescueCount,
        savedVitalityResets,
        savedStillMindState,
        savedScriptureStats,
        savedLocalHealth,
        initialCloudStatus,
        savedProState,
        billingSupport,
      ] = await Promise.all([
        getCheckInRecords(),
        getMealRecords(),
        getWeightRecords(),
        getWaterRecords(),
        getPracticeRecords(),
        getFastingSessions(),
        getActiveFastingState(),
        getHealthSyncStatus(),
        getRetentionState(),
        getWellnessRecords(),
        getCravingEvents(),
        getHungerRescueCount(),
        getVitalityResetRecords(),
        getStillMindState(),
        getScriptureListeningStats(),
        loadLocalHealthMetrics(),
        getICloudStatus(),
        loadProState(),
        detectNativeBillingSupport(),
      ]);
      const today = getLocalDateString();

      // 加载打卡记录
      setCheckInRecords(savedCheckIns);
      const todayRecord = savedCheckIns.find((r) => r.date === today) || null;
      setTodayCheckIn(todayRecord);
      setHasCheckedToday(todayRecord?.completed || false);

      // 加载饮食记录
      setMealRecords(savedMeals);
      const todayMealList = savedMeals.filter((r) => r.date === today);
      setTodayMeals(todayMealList);
      const calories = todayMealList.reduce((sum, meal) => sum + meal.calories, 0);
      setTodayCalories(calories);

      // 加载体重记录
      setWeightRecords(savedWeights);

      // 加载饮水记录
      setWaterRecords(savedWater);
      const water = savedWater
        .filter((r) => r.date === today)
        .reduce((sum, record) => sum + record.amount, 0);
      setTodayWater(water);

      // 加载修行记录
      setPracticeRecords(savedPractices);

      // 加载禁食会话记录
      setFastingSessions(savedFastingSessions);

      // 加载活跃的禁食状态
      if (savedActiveFasting) {
        // 检查是否已过期
        if (savedActiveFasting.endTime > Date.now()) {
          activeFastingRef.current = savedActiveFasting;
          setActiveFasting(savedActiveFasting);
        } else {
          // 已达到计划结束时间，清除活跃状态并标记为已完成
          activeFastingRef.current = null;
          await saveActiveFastingState(null);
          await updateFastingSessionStatus(savedActiveFasting.sessionId, 'completed', savedActiveFasting.endTime);
          const updatedSessions = await getFastingSessions();
          setFastingSessions(updatedSessions);
          try {
            const elapsedHours =
              Number.isFinite(savedActiveFasting.startTime) && Number.isFinite(savedActiveFasting.endTime)
                ? Math.max(0, (savedActiveFasting.endTime - savedActiveFasting.startTime) / 3600_000)
                : Number.isFinite(savedActiveFasting.durationHours)
                ? savedActiveFasting.durationHours
                : 0;
            if (
              shouldAutoCheckInOnFastComplete({
                elapsedHours,
                targetDurationHours: savedActiveFasting.durationHours,
                alreadyCheckedCompletedToday: Boolean(todayRecord?.completed),
              })
            ) {
              const roundedHours = Math.max(1, Math.round(elapsedHours));
              const generatedNote = localizeSundialQuickActionCopy(
                savedSettings.language,
                '13:00',
                savedActiveFasting.durationHours
              ).formatAutoCheckInNote(roundedHours);
              const combinedNotes = todayRecord?.notes
                ? `${todayRecord.notes}\n${generatedNote}`
                : generatedNote;
              const autoRecord: DailyCheckIn = todayRecord
                ? {
                    ...todayRecord,
                    completed: true,
                    brokeAfterNoon: false,
                    notes: combinedNotes,
                    checkInTime: Date.now(),
                  }
                : {
                    id: `checkin_${Date.now()}`,
                    date: today,
                    completed: true,
                    brokeAfterNoon: false,
                    checkInTime: Date.now(),
                    notes: combinedNotes,
                  };
              await saveCheckInRecord(autoRecord);
              setTodayCheckIn(autoRecord);
              setHasCheckedToday(true);
              const refreshedCheckIns = await getCheckInRecords();
              setCheckInRecords(refreshedCheckIns);
            }
          } catch {}
        }
      } else {
        activeFastingRef.current = null;
      }

      // 加载健康同步状态
      setHealthSync(savedHealthSync);

      // 加载留存激励状态
      retentionStateRef.current = savedRetentionState;
      setRetentionState(savedRetentionState);

      // 加载身心体感与抗饿统计
      setWellnessRecords(savedWellness);
      setCravingEvents(savedCravings);
      setHungerRescueCount(savedRescueCount);
      setVitalityRecords(savedVitalityResets);
      stillMindStateRef.current = savedStillMindState;
      setStillMindState(savedStillMindState);
      scriptureListeningStatsRef.current = savedScriptureStats as ScriptureListeningStatsMap;
      setScriptureListeningStats(savedScriptureStats as ScriptureListeningStatsMap);
      if (savedLocalHealth) {
        setHealthMetrics(savedLocalHealth);
      }
      setCloudSyncStatus(initialCloudStatus);

      if (savedSettings.enableNotifications) {
        const agreed = await AsyncStorage.getItem('@guowu_terms_agreed');
        if (agreed === 'true') {
          void setupNotifications().catch(() => {});
        }
      }
      proStateRef.current = savedProState;
      setProState(savedProState);
      setIsBillingEnabled(billingSupport.enabled);

      if (billingSupport.enabled) {
        void fetchStoreKitProducts()
          .then((items) => {
            if (items.length > 0) setProProducts(items);
          })
          .catch(() => {});
        void syncNativeEntitlements(savedProState)
          .then((synced) => {
            proStateRef.current = synced;
            setProState(synced);
          })
          .catch(() => {});
      }

      if (savedSettings.appleHealthEnabled && Platform.OS === 'ios') {
        void syncAppleHealthMetrics()
          .then((metrics) => {
            if (metrics.authorized) {
              setHealthMetrics(metrics);
            }
          })
          .catch(() => {});
      }
    } catch (error) {
      if (__DEV__) console.error('Error initializing data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setupNotifications = async () => {
    // Web 平台不支持通知
    if (Platform.OS === 'web') return;

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      if (existingStatus !== 'granted') {
        await Notifications.requestPermissionsAsync();
      }
    } catch (error) {
      if (__DEV__) console.warn('Notification permission setup failed:', error);
    }

    // 不在启动时全量清空通知，避免每日提醒和禁食完成提醒互相覆盖。
  };

  const scheduleDailyReminder = async () => {
    const scheduleToken = dailyReminderScheduleTokenRef.current + 1;
    dailyReminderScheduleTokenRef.current = scheduleToken;

    if (!settings.enableNotifications) {
      await cancelDailyReminderNotifications();
      return;
    }
    // Web 平台不支持通知
    if (Platform.OS === 'web') return;

    try {
      await cancelDailyReminderNotifications();
      if (dailyReminderScheduleTokenRef.current !== scheduleToken) {
        return;
      }

      const [rawH, rawM] = (settings.reminderTime || '19:00').split(':').map(Number);
      const hours = Number.isFinite(rawH) ? Math.max(0, Math.min(23, Math.floor(rawH))) : 19;
      const minutes = Number.isFinite(rawM) ? Math.max(0, Math.min(59, Math.floor(rawM))) : 0;
      const isZh = isChineseLanguage(language);
      const isHant = isTraditionalChineseLanguage(language);

      // 根据宽限期和今日任务状态决定通知内容
      const pendingTasks = dailyTasks.filter((task) => !task.completed);
      const nextTask = pendingTasks[0];
      const reminderBody = buildDailyReminderBody({
        language,
        isInGracePeriod: stats.streakInGracePeriod,
        dailyStars: dailyRating.stars,
        currentStreak: stats.currentStreak,
        nextTaskTitle: nextTask?.title,
      });

      const channelId = await ensureAndroidNotificationChannel(language);
      if (dailyReminderScheduleTokenRef.current !== scheduleToken) {
        return;
      }

      // 安排每日重复提醒。固定 identifier 可确保重复调度时替换旧通知，而非新增。
      const identifier = await Notifications.scheduleNotificationAsync({
        identifier: DAILY_REMINDER_IDENTIFIER,
        content: {
          title: isHant ? '過午不食打卡' : isZh ? '过午不食打卡' : tx(language, 'Daily Check-In'),
          body: reminderBody,
          data: { kind: DAILY_REMINDER_NOTIFICATION_KIND },
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: hours,
          minute: minutes,
          ...(channelId ? { channelId } : {}),
        },
      });

      if (dailyReminderScheduleTokenRef.current !== scheduleToken) {
        await Notifications.cancelScheduledNotificationAsync(identifier);
        return;
      }

      await AsyncStorage.setItem(DAILY_REMINDER_NOTIFICATION_ID_KEY, identifier);

      // 止食前 30 分钟智能预告提醒（联动自定义或所选阶梯 18:00 / 15:00 / 13:00）
      const tierKey = settings.fastingTier || 'classic';
      const activeTier = Object.prototype.hasOwnProperty.call(FASTING_TIERS, tierKey)
        ? FASTING_TIERS[tierKey]
        : FASTING_TIERS.classic;
      const effectiveCutoffHour =
        typeof settings.customCutoffHour === 'number' &&
        Number.isFinite(settings.customCutoffHour) &&
        settings.customCutoffHour >= 0 &&
        settings.customCutoffHour <= 23
          ? Math.floor(settings.customCutoffHour)
          : tierKey === 'omad' &&
            typeof settings.omadMealCutoffHour === 'number' &&
            Number.isFinite(settings.omadMealCutoffHour) &&
            settings.omadMealCutoffHour >= 11 &&
            settings.omadMealCutoffHour <= 21
          ? Math.floor(settings.omadMealCutoffHour)
          : activeTier.cutoffHour;
      const isOmadPreset =
        tierKey === 'omad' &&
        !(
          typeof settings.customCutoffHour === 'number' &&
          Number.isFinite(settings.customCutoffHour) &&
          settings.customCutoffHour >= 0 &&
          settings.customCutoffHour <= 23
        );
      const preCutoffHour = (effectiveCutoffHour + 23) % 24;
      const preCutoffMinute = isOmadPreset ? 45 : 30;
      const cutoffLabel = `${String(effectiveCutoffHour).padStart(2, '0')}:00`;
      const cutoffCopy = buildCutoffReminderCopy(
        language,
        activeTier.nameZh,
        toZhHantFastingRhythmText(activeTier.nameZh),
        activeTier.nameEn,
        cutoffLabel
      );
      const cutoffIdentifier = await Notifications.scheduleNotificationAsync({
        identifier: CUTOFF_REMINDER_IDENTIFIER,
        content: {
          title: cutoffCopy.title,
          body: cutoffCopy.body,
          data: { kind: DAILY_REMINDER_NOTIFICATION_KIND },
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.DEFAULT,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: preCutoffHour,
          minute: preCutoffMinute,
          ...(channelId ? { channelId } : {}),
        },
      });
      if (dailyReminderScheduleTokenRef.current !== scheduleToken) {
        await Notifications.cancelScheduledNotificationAsync(cutoffIdentifier);
        return;
      }
      await AsyncStorage.setItem(CUTOFF_REMINDER_NOTIFICATION_ID_KEY, cutoffIdentifier);
    } catch (error) {
      if (__DEV__) console.error('Error scheduling daily reminder:', error);
    }
  };

  const cancelDailyReminderNotifications = async () => {
    if (Platform.OS === 'web') return;

    try {
      const identifiers = new Set<string>([DAILY_REMINDER_IDENTIFIER, CUTOFF_REMINDER_IDENTIFIER]);
      const storedIdentifier = await AsyncStorage.getItem(DAILY_REMINDER_NOTIFICATION_ID_KEY);
      if (storedIdentifier) {
        identifiers.add(storedIdentifier);
      }
      const storedCutoffIdentifier = await AsyncStorage.getItem(CUTOFF_REMINDER_NOTIFICATION_ID_KEY);
      if (storedCutoffIdentifier) {
        identifiers.add(storedCutoffIdentifier);
      }

      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      scheduledNotifications.forEach((request) => {
        if (isDailyReminderRequest(request)) {
          identifiers.add(request.identifier);
        }
      });

      await Promise.all(
        Array.from(identifiers).map(async (identifier) => {
          try {
            await Notifications.cancelScheduledNotificationAsync(identifier);
          } catch (error) {
            if (__DEV__) console.error('Error cancelling daily reminder notification:', error);
          }
        })
      );
      await AsyncStorage.removeItem(DAILY_REMINDER_NOTIFICATION_ID_KEY);
      await AsyncStorage.removeItem(CUTOFF_REMINDER_NOTIFICATION_ID_KEY);
    } catch (error) {
      if (__DEV__) console.error('Error cancelling daily reminder notifications:', error);
    }
  };

  const cancelStoredNotification = async (storageKey: string) => {
    if (Platform.OS === 'web') return;
    try {
      const identifier = await AsyncStorage.getItem(storageKey);
      if (identifier) {
        await Notifications.cancelScheduledNotificationAsync(identifier);
        await AsyncStorage.removeItem(storageKey);
      }
    } catch (error) {
      if (__DEV__) console.error('Error cancelling stored notification:', error);
    }
  };

  const cancelFastingMilestoneNotifications = async () => {
    try {
      const raw = await AsyncStorage.getItem(FASTING_MILESTONE_IDS_KEY);
      if (!raw) return;
      const ids = JSON.parse(raw) as string[];
      if (Array.isArray(ids)) {
        for (const id of ids) {
          if (id) {
            await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
          }
        }
      }
      await AsyncStorage.removeItem(FASTING_MILESTONE_IDS_KEY);
    } catch (error) {
      if (__DEV__) console.error('Error cancelling milestone notifications:', error);
    }
  };

  const scheduleFastingMilestoneNotifications = async (startTimeMs: number, durationHours: number) => {
    if (!settings.enableNotifications || Platform.OS === 'web') return;
    await cancelFastingMilestoneNotifications();
    const milestones = computeFastingMilestoneTriggers(startTimeMs, durationHours);
    if (milestones.length === 0) return;

    const channelId = await ensureAndroidNotificationChannel(language);
    const scheduledIds: string[] = [];
    for (const m of milestones) {
      try {
        const { title, body } = buildFastingMilestoneCopy(language, m.hours === 12 ? 12 : 16);
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            sound: 'default',
            priority: Notifications.AndroidNotificationPriority.DEFAULT,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(m.triggerAtMs),
            ...(channelId ? { channelId } : {}),
          },
        });
        scheduledIds.push(id);
      } catch (error) {
        if (__DEV__) console.error(`Error scheduling ${m.hours}h milestone notification:`, error);
      }
    }
    if (scheduledIds.length > 0) {
      await AsyncStorage.setItem(FASTING_MILESTONE_IDS_KEY, JSON.stringify(scheduledIds)).catch(() => {});
    }
  };

  const calculateStats = async () => {
    const calcToken = ++statsCalcTokenRef.current;
    const fastingStats = await calculateFastingStats();
    if (calcToken !== statsCalcTokenRef.current) return;
    const today = getLocalDateString();
    const protectedDates = getProtectedDates(settingsRef.current, today, 400);
    setStats(
      computeUserStats({
        checkInRecords,
        weightRecords,
        practiceRecords,
        fastingStats,
        today,
        protectedDates,
      })
    );
  };

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    const updated = { ...settingsRef.current, ...newSettings };
    settingsRef.current = updated;
    setSettings(updated);
    await saveSettings(updated);
    if (newSettings.language) {
      setLanguage(newSettings.language);
    }
  };

  const toggleTheme = async () => {
    const themeCycle: Record<'light' | 'dark' | 'auto', 'light' | 'dark' | 'auto'> = {
      light: 'dark',
      dark: 'auto',
      auto: 'light',
    };
    const newTheme = themeCycle[settingsRef.current.theme || 'light'] || 'light';
    await updateSettings({ theme: newTheme });
  };

  const autoPracticeSyncChainRef = useRef<Promise<void>>(Promise.resolve());

  const syncAutoPracticeToTodayCheckIn = (patch: DailyCheckInPracticePatch): Promise<void> => {
    const run = async () => {
      const today = getLocalDateString();
      const latestRecords = await getCheckInRecords();
      const existingRecord =
        latestRecords.find((r) => r.date === today) ||
        (todayCheckIn && todayCheckIn.date === today ? todayCheckIn : undefined);
      if (!existingRecord) return;

      const mergedMedMinutes =
        patch.meditationMinutes !== undefined
          ? Math.max(patch.meditationMinutes, existingRecord.meditationMinutes || 0)
          : existingRecord.meditationMinutes;
      const mergedStandMinutes =
        patch.standingMeditationMinutes !== undefined
          ? Math.max(patch.standingMeditationMinutes, existingRecord.standingMeditationMinutes || 0)
          : existingRecord.standingMeditationMinutes;

      const mergedPatch: DailyCheckInPracticePatch = {
        meditation: Boolean(existingRecord.meditation || patch.meditation),
        meditationType: patch.meditationType || existingRecord.meditationType || (patch.meditation ? 'cross_leg' : undefined),
        meditationMinutes: mergedMedMinutes,
        standingMeditation: Boolean(existingRecord.standingMeditation || patch.standingMeditation),
        standingMeditationMinutes: mergedStandMinutes,
        scriptureChanting: Boolean(existingRecord.scriptureChanting || patch.scriptureChanting),
        scriptureListening: Boolean(existingRecord.scriptureListening || patch.scriptureListening),
      };

      const updatedRecord: DailyCheckIn = {
        ...existingRecord,
        meditation: mergedPatch.meditation || existingRecord.meditation,
        meditationType: mergedPatch.meditation ? mergedPatch.meditationType : existingRecord.meditationType,
        meditationMinutes: mergedPatch.meditation ? mergedPatch.meditationMinutes : existingRecord.meditationMinutes,
        standingMeditation: mergedPatch.standingMeditation || existingRecord.standingMeditation,
        standingMeditationMinutes: mergedPatch.standingMeditation
          ? mergedPatch.standingMeditationMinutes
          : existingRecord.standingMeditationMinutes,
        scriptureChanting: mergedPatch.scriptureChanting || existingRecord.scriptureChanting,
        scriptureListening: mergedPatch.scriptureListening || existingRecord.scriptureListening,
        notes: mergeAutoPracticeIntoNotes(existingRecord.notes, mergedPatch, settingsRef.current.language || language),
      };

      await saveCheckInRecord(updatedRecord);
      setTodayCheckIn(updatedRecord);
      const refreshed = await getCheckInRecords();
      setCheckInRecords(refreshed);
    };
    const next = autoPracticeSyncChainRef.current.then(run, run);
    autoPracticeSyncChainRef.current = next.then(() => undefined, () => undefined);
    return next;
  };

  const dailyCheckIn = async (
    completed: boolean,
    notes?: string,
    practicePatch?: DailyCheckInPracticePatch
  ) => {
    const today = getLocalDateString();

    // Check if there's already a check-in for today
    const existingRecord =
      (todayCheckIn && todayCheckIn.date === today ? todayCheckIn : undefined) ||
      checkInRecords.find((r) => r.date === today);

    if (existingRecord) {
      // Update existing record
      const updatedRecord: DailyCheckIn = {
        ...existingRecord,
        completed,
        brokeAfterNoon: !completed,
        notes,
        ...(practicePatch ? {
          meditation: practicePatch.meditation,
          meditationType: practicePatch.meditation ? practicePatch.meditationType : undefined,
          meditationMinutes: practicePatch.meditation ? practicePatch.meditationMinutes : undefined,
          standingMeditation: practicePatch.standingMeditation,
          standingMeditationMinutes: practicePatch.standingMeditation ? practicePatch.standingMeditationMinutes : undefined,
          scriptureChanting: practicePatch.scriptureChanting,
          scriptureListening: practicePatch.scriptureListening,
        } : {}),
        // Keep original checkInTime but update the check-in time on edit
        checkInTime: Date.now(),
      };

      await saveCheckInRecord(updatedRecord);
      setTodayCheckIn(updatedRecord);
      setHasCheckedToday(completed);

      const updatedRecords = await getCheckInRecords();
      setCheckInRecords(updatedRecords);
    } else {
      // Create new record
      const record: DailyCheckIn = {
        id: `checkin_${Date.now()}`,
        date: today,
        completed,
        brokeAfterNoon: !completed,
        checkInTime: Date.now(),
        notes,
        ...(practicePatch ? {
          meditation: practicePatch.meditation,
          meditationType: practicePatch.meditation ? practicePatch.meditationType : undefined,
          meditationMinutes: practicePatch.meditation ? practicePatch.meditationMinutes : undefined,
          standingMeditation: practicePatch.standingMeditation,
          standingMeditationMinutes: practicePatch.standingMeditation ? practicePatch.standingMeditationMinutes : undefined,
          scriptureChanting: practicePatch.scriptureChanting,
          scriptureListening: practicePatch.scriptureListening,
        } : {}),
      };

      await saveCheckInRecord(record);
      setTodayCheckIn(record);
      setHasCheckedToday(completed);

      const updatedRecords = await getCheckInRecords();
      setCheckInRecords(updatedRecords);
      if (completed) {
        const nextStreak = computeUserStats({
          checkInRecords: updatedRecords,
          weightRecords,
          practiceRecords,
          fastingStats: { totalSessions: 0, totalMinutes: 0, currentStreak: 0, longestStreak: 0 },
          today,
          protectedDates: getProtectedDates(settings, today, 400),
        }).currentStreak;
        if (nextStreak === 3) {
          void maybeRequestStoreReview('streak_3');
        } else if (nextStreak === 7) {
          void maybeRequestStoreReview('streak_7');
        }
      }
    }
  };

  const addMeal = async (meal: Omit<MealRecord, 'id' | 'date'>) => {
    const today = getLocalDateString();
    const newMeal: MealRecord = {
      ...meal,
      id: `meal_${Date.now()}`,
      date: today,
    };

    await saveMealRecord(newMeal);
    const updatedRecords = await getMealRecords();
    setMealRecords(updatedRecords);
    const todayMealList = updatedRecords.filter((r) => r.date === today);
    setTodayMeals(todayMealList);
    const calories = todayMealList.reduce((sum, item) => sum + item.calories, 0);
    setTodayCalories(calories);
  };

  const removeMeal = async (id: string) => {
    await deleteMealRecord(id);
    const updatedRecords = await getMealRecords();
    setMealRecords(updatedRecords);
    const today = getLocalDateString();
    const todayMealList = updatedRecords.filter((r) => r.date === today);
    setTodayMeals(todayMealList);
    const calories = todayMealList.reduce((sum, item) => sum + item.calories, 0);
    setTodayCalories(calories);
  };

  const addWeight = async (weight: number, date?: string, note?: string) => {
    if (!Number.isFinite(weight) || weight <= 0 || weight > 500) return;
    const recordDate = date || getLocalDateString();
    const newRecord: WeightRecord = {
      id: `weight_${Date.now()}`,
      date: recordDate,
      weight,
      note,
    };
    await saveWeightRecord(newRecord);
    const updatedRecords = await getWeightRecords();
    setWeightRecords(updatedRecords);
    if (Platform.OS === 'ios' && settings.appleHealthEnabled) {
      void saveWeightToAppleHealth(weight, Date.now()).catch(() => {});
    }
  };

  const removeWeight = async (id: string) => {
    await deleteWeightRecord(id);
    const updatedRecords = await getWeightRecords();
    setWeightRecords(updatedRecords);
  };

  const addWater = async (amount: number, drinkType: DrinkSubtype = 'water') => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const safeAmount = Math.min(5000, Math.round(amount));
    const today = getLocalDateString();
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newRecord: WaterRecord = {
      id: `water_${Date.now()}`,
      date: today,
      amount: safeAmount,
      time,
      drinkType,
    };

    await saveWaterRecord(newRecord);
    const updatedRecords = await getWaterRecords();
    setWaterRecords(updatedRecords);
    const water = updatedRecords
      .filter((r) => r.date === today)
      .reduce(
        (sum, record) => sum + (Number.isFinite(record.amount) && record.amount > 0 ? record.amount : 0),
        0
      );
    setTodayWater(water);
    if (Platform.OS === 'ios' && settings.appleHealthEnabled) {
      void saveWaterToAppleHealth(safeAmount, Date.now()).catch(() => {});
    }
  };

  const undoLastTodayWater = async (): Promise<boolean> => {
    const today = getLocalDateString();
    const records = await getWaterRecords();
    const todayItems = records.filter((r) => r.date === today);
    if (todayItems.length === 0) return false;
    const last = todayItems[todayItems.length - 1];
    await deleteWaterRecord(last.id);
    const updatedRecords = await getWaterRecords();
    setWaterRecords(updatedRecords);
    const water = updatedRecords
      .filter((r) => r.date === today)
      .reduce((sum, record) => sum + record.amount, 0);
    setTodayWater(water);
    return true;
  };

  const addPractice = async (
    type: 'meditation' | 'standing_meditation' | 'scripture_chanting' | 'scripture_listening',
    duration?: number,
    subtype?: MeditationType,
    meta?: {
      mode?: PracticeMeditationMode;
      scriptureId?: string;
    }
  ) => {
    const today = getLocalDateString();

    // 计算功德值
    let merit = 0;
    if (type === 'scripture_chanting') merit = 10;
    if (type === 'scripture_listening') merit = 5;

    const newRecord: PracticeRecord = {
      id: `practice_${type}_${Date.now()}`,
      date: today,
      type,
      duration,
      subtype,
      ...(meta?.mode ? { mode: meta.mode } : {}),
      ...(meta?.scriptureId ? { scriptureId: meta.scriptureId } : {}),
      merit,
      timestamp: Date.now(),
    };

    await savePracticeRecord(newRecord);
    const afterSave = await getPracticeRecords();
    const withScriptureListening =
      type === 'meditation' &&
      Boolean(meta?.scriptureId && meta.scriptureId !== 'none') &&
      !afterSave.some((r) => r.date === today && r.type === 'scripture_listening');

    if (withScriptureListening) {
      const listeningRecord: PracticeRecord = {
        id: `practice_scripture_listening_${Date.now() + 1}`,
        date: today,
        type: 'scripture_listening',
        scriptureId: meta?.scriptureId,
        merit: 5,
        timestamp: Date.now() + 1,
      };
      await savePracticeRecord(listeningRecord);
    }

    const updatedRecords = await getPracticeRecords();
    setPracticeRecords(updatedRecords);

    if (type === 'meditation') {
      const totalMedToday = updatedRecords
        .filter((r) => r.date === today && r.type === 'meditation')
        .reduce((sum, r) => sum + (r.duration && r.duration > 0 ? r.duration : 0), 0);
      await syncAutoPracticeToTodayCheckIn({
        meditation: true,
        meditationType: subtype || 'cross_leg',
        meditationMinutes: totalMedToday > 0 ? totalMedToday : Math.max(1, duration || 5),
        scriptureListening: Boolean(meta?.scriptureId && meta.scriptureId !== 'none'),
      });
    } else if (type === 'standing_meditation') {
      const totalStandToday = updatedRecords
        .filter((r) => r.date === today && r.type === 'standing_meditation')
        .reduce((sum, r) => sum + (r.duration && r.duration > 0 ? r.duration : 0), 0);
      await syncAutoPracticeToTodayCheckIn({
        standingMeditation: true,
        standingMeditationMinutes: totalStandToday > 0 ? totalStandToday : Math.max(1, duration || 5),
      });
    } else if (type === 'scripture_chanting') {
      await syncAutoPracticeToTodayCheckIn({ scriptureChanting: true });
    } else if (type === 'scripture_listening') {
      await syncAutoPracticeToTodayCheckIn({ scriptureListening: true });
    }
  };

  const deleteTodayPracticeAndWater = async () => {
    await deleteTodayPracticeRecords();
    await deleteTodayWaterRecords();
    const updatedPractices = await getPracticeRecords();
    const updatedWater = await getWaterRecords();
    const today = getLocalDateString();
    setPracticeRecords(updatedPractices);
    setWaterRecords(updatedWater);
    setTodayWater(
      updatedWater
        .filter((r) => r.date === today)
        .reduce((sum, record) => sum + record.amount, 0)
    );
  };

  const refreshStats = async () => {
    await calculateStats();
  };

  const updateHealthSync = async (status: Partial<HealthSyncStatus>) => {
    const updated = { ...healthSync, ...status, lastSyncTime: Date.now() };
    setHealthSync(updated);
    await saveHealthSyncStatus(updated);
  };

  // 开始单次禁食会话（支持从今日/昨日止食点起算回溯）
  const startFastingSession = async (durationHours: number, customStartTimeMs?: number) => {
    if (fastingActionLockRef.current) return;
    fastingActionLockRef.current = true;
    try {
      const safeDurationHours = Number.isFinite(durationHours)
        ? Math.max(1, Math.min(168, Math.round(durationHours * 10) / 10))
        : 16;
      const now = Date.now();
      const hasValidCustomStart =
        typeof customStartTimeMs === 'number' &&
        Number.isFinite(customStartTimeMs) &&
        customStartTimeMs <= now &&
        customStartTimeMs >= now - 24 * 60 * 60 * 1000;
      const startTime = hasValidCustomStart ? Math.floor(customStartTimeMs) : now;
      const endTime = startTime + safeDurationHours * 60 * 60 * 1000;
      const sessionId = `fasting_${now}`;
      const today = getLocalDateString(new Date(startTime));

      if (__DEV__) {
        console.log('Starting fasting session:', { durationHours: safeDurationHours, startTime, endTime });
      }

      // 创建会话记录
      const session: FastingSession = {
        id: sessionId,
        startTime,
        endTime,
        durationHours: safeDurationHours,
        status: 'active',
        date: today,
      };

      // 创建活跃状态
      const activeState: ActiveFastingState = {
        sessionId,
        startTime,
        endTime,
        durationHours: safeDurationHours,
      };

      // 保存到存储
      await saveFastingSession(session);
      await saveActiveFastingState(activeState);

      // 调度完成通知
      if (settings.enableNotifications && Platform.OS !== 'web') {
        try {
          await cancelStoredNotification(FASTING_NOTIFICATION_ID_KEY);
          if (endTime > now) {
            const triggerDate = new Date(endTime);
            if (__DEV__) {
              console.log('Scheduling notification at:', triggerDate.toISOString());
              console.log('Current time:', new Date().toISOString());
            }

            const channelId = await ensureAndroidNotificationChannel(language);
            const identifier = await Notifications.scheduleNotificationAsync({
              content: {
                title:
                  isTraditionalChineseLanguage(language)
                    ? '🎉 禁食結束！'
                    : isChineseLanguage(language)
                    ? '🎉 禁食结束！'
                    : tx(language, 'Fasting Complete!'),
                body:
                  isTraditionalChineseLanguage(language)
                    ? `恭喜！你已完成${safeDurationHours}小時禁食`
                    : isChineseLanguage(language)
                    ? `恭喜！你已完成${safeDurationHours}小时禁食`
                    : txf(language, "Congratulations! You've completed {0} hours of fasting", safeDurationHours),
                sound: 'default',
                priority: Notifications.AndroidNotificationPriority.HIGH,
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: triggerDate,
                ...(channelId ? { channelId } : {}),
              },
            });
            activeState.notificationId = identifier;
            await saveActiveFastingState(activeState);
            await AsyncStorage.setItem(FASTING_NOTIFICATION_ID_KEY, identifier);
          }
          await scheduleFastingMilestoneNotifications(startTime, safeDurationHours);
        } catch (error) {
          if (__DEV__) console.error('Error scheduling notification:', error);
        }
      }

      // 更新状态
      activeFastingRef.current = activeState;
      setActiveFasting(activeState);
      const updatedSessions = await getFastingSessions();
      setFastingSessions(updatedSessions);
    } finally {
      fastingActionLockRef.current = false;
    }
  };

  // 取消禁食会话
  const cancelFastingSession = async () => {
    const currentActive = activeFastingRef.current;
    if (!currentActive || fastingActionLockRef.current) return;
    fastingActionLockRef.current = true;
    try {
      // 更新会话状态为取消
      await updateFastingSessionStatus(currentActive.sessionId, 'cancelled', Date.now());
      await saveActiveFastingState(null);

      // 取消通知
      if (Platform.OS !== 'web') {
        try {
          await cancelStoredNotification(FASTING_NOTIFICATION_ID_KEY);
          await cancelFastingMilestoneNotifications();
          // 重新调度每日提醒
          await scheduleDailyReminder();
        } catch (error) {
          if (__DEV__) console.error('Error cancelling notifications:', error);
        }
      }

      // 更新状态
      activeFastingRef.current = null;
      setActiveFasting(null);
      const updatedSessions = await getFastingSessions();
      setFastingSessions(updatedSessions);
    } finally {
      fastingActionLockRef.current = false;
    }
  };

  // 完成禁食会话（达标自动联动今日过午不食打卡）
  const completeFastingSession = async () => {
    const currentActive = activeFastingRef.current;
    if (!currentActive || fastingActionLockRef.current) return;
    fastingActionLockRef.current = true;
    let autoCheckInNote: string | null = null;
    try {
      const elapsedHours = Number.isFinite(currentActive.startTime)
        ? Math.max(0, (Date.now() - currentActive.startTime) / 3600_000)
        : 0;

      // 更新会话状态为完成
      await updateFastingSessionStatus(currentActive.sessionId, 'completed', Date.now());
      await saveActiveFastingState(null);

      // 立即显示完成通知
      if (settings.enableNotifications && Platform.OS !== 'web') {
        try {
          await cancelStoredNotification(FASTING_NOTIFICATION_ID_KEY);
          await cancelFastingMilestoneNotifications();
          const channelId = await ensureAndroidNotificationChannel(language);
          const safeCompletedHours =
            Number.isFinite(currentActive.durationHours) && currentActive.durationHours > 0
              ? currentActive.durationHours
              : 16;
          await Notifications.scheduleNotificationAsync({
            content: {
              title:
                isTraditionalChineseLanguage(language)
                  ? '🎉 禁食結束！'
                  : isChineseLanguage(language)
                  ? '🎉 禁食结束！'
                  : tx(language, 'Fasting Complete!'),
              body:
                isTraditionalChineseLanguage(language)
                  ? `恭喜！你已完成${safeCompletedHours}小時禁食`
                  : isChineseLanguage(language)
                  ? `恭喜！你已完成${safeCompletedHours}小时禁食`
                  : txf(language, "Congratulations! You've completed {0} hours of fasting", safeCompletedHours),
              sound: true,
            },
            trigger: channelId ? { channelId } : null, // Show immediately
          });
          // 重新调度每日提醒
          await scheduleDailyReminder();
        } catch (error) {
          if (__DEV__) console.error('Error presenting completion notification:', error);
        }
      } else {
        // 如果没有启用通知，仍然需要清理已调度的通知
        if (Platform.OS !== 'web') {
          try {
            await cancelStoredNotification(FASTING_NOTIFICATION_ID_KEY);
            await cancelFastingMilestoneNotifications();
            await scheduleDailyReminder();
          } catch (error) {
            if (__DEV__) console.error('Error cancelling scheduled notification:', error);
          }
        }
      }

      if (elapsedHours >= 12) {
        void maybeRequestStoreReview('fast_12h').catch(() => {});
      }

      // 更新状态
      activeFastingRef.current = null;
      setActiveFasting(null);
      const updatedSessions = await getFastingSessions();
      setFastingSessions(updatedSessions);

      try {
        const today = getLocalDateString();
        const existingRecords = await getCheckInRecords();
        const existingToday = existingRecords.find((r) => r.date === today);
        if (
          shouldAutoCheckInOnFastComplete({
            elapsedHours,
            targetDurationHours: currentActive.durationHours,
            alreadyCheckedCompletedToday: Boolean(existingToday?.completed),
          })
        ) {
          const roundedHours = Math.max(1, Math.round(elapsedHours));
          const generatedNote = localizeSundialQuickActionCopy(
            language,
            '13:00',
            currentActive.durationHours
          ).formatAutoCheckInNote(roundedHours);
          autoCheckInNote = existingToday?.notes
            ? `${existingToday.notes}\n${generatedNote}`
            : generatedNote;
        }
      } catch {}
    } finally {
      fastingActionLockRef.current = false;
    }

    if (autoCheckInNote) {
      try {
        await dailyCheckIn(true, autoCheckInNote);
      } catch {}
    }
  };

  // 补改当前活跃断食的开始时间与目标时长（支持前移或后调）
  const adjustActiveFastingStartTime = async (newStartTime: number, newDurationHours?: number) => {
    if (!activeFasting || fastingActionLockRef.current) return;
    fastingActionLockRef.current = true;
    try {
      const now = Date.now();
      const safeStartInput = Number.isFinite(newStartTime) ? newStartTime : activeFasting.startTime;
      const clampedStart = Math.max(now - 72 * 3600 * 1000, Math.min(now - 60000, safeStartInput));
      const targetHours =
        typeof newDurationHours === 'number' &&
        Number.isFinite(newDurationHours) &&
        newDurationHours >= 1 &&
        newDurationHours <= 168
          ? newDurationHours
          : activeFasting.durationHours;
      const newEnd = clampedStart + targetHours * 60 * 60 * 1000;
      const updatedActive: ActiveFastingState = {
        ...activeFasting,
        startTime: clampedStart,
        endTime: newEnd,
        durationHours: targetHours,
      };

      const sessions = await getFastingSessions();
      const existing = sessions.find((s) => s.id === activeFasting.sessionId);
      if (existing) {
        await saveFastingSession({
          ...existing,
          startTime: clampedStart,
          endTime: newEnd,
          durationHours: targetHours,
          date: getLocalDateString(new Date(clampedStart)),
        });
      }

      if (newEnd <= now) {
        await cancelStoredNotification(FASTING_NOTIFICATION_ID_KEY);
        await cancelFastingMilestoneNotifications();
        await updateFastingSessionStatus(activeFasting.sessionId, 'completed', now);
        await saveActiveFastingState(null);
        activeFastingRef.current = null;
        setActiveFasting(null);
      } else {
        if (settings.enableNotifications && Platform.OS !== 'web') {
          try {
            await cancelStoredNotification(FASTING_NOTIFICATION_ID_KEY);
            const channelId = await ensureAndroidNotificationChannel(language);
            const identifier = await Notifications.scheduleNotificationAsync({
              content: {
                title:
                  isTraditionalChineseLanguage(language)
                    ? '🎉 禁食結束！'
                    : isChineseLanguage(language)
                    ? '🎉 禁食结束！'
                    : tx(language, 'Fasting Complete!'),
                body:
                  isTraditionalChineseLanguage(language)
                    ? `恭喜！你已完成${targetHours}小時禁食`
                    : isChineseLanguage(language)
                    ? `恭喜！你已完成${targetHours}小时禁食`
                    : txf(language, "Congratulations! You've completed {0} hours of fasting", targetHours),
                sound: 'default',
                priority: Notifications.AndroidNotificationPriority.HIGH,
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: new Date(newEnd),
                ...(channelId ? { channelId } : {}),
              },
            });
            updatedActive.notificationId = identifier;
            await AsyncStorage.setItem(FASTING_NOTIFICATION_ID_KEY, identifier);
            await scheduleFastingMilestoneNotifications(clampedStart, targetHours);
          } catch (error) {
            if (__DEV__) console.error('Error rescheduling fasting completion notification:', error);
          }
        }
        await saveActiveFastingState(updatedActive);
        activeFastingRef.current = updatedActive;
        setActiveFasting(updatedActive);
        await scheduleFastingMilestoneNotifications(clampedStart, targetHours);
      }
      setFastingSessions(await getFastingSessions());
    } finally {
      fastingActionLockRef.current = false;
    }
  };

  // 修改历史单次断食记录的起止时间
  const updateFastingSessionTimes = async (
    sessionId: string,
    newStartTime: number,
    newEndTime: number
  ) => {
    const validated = validateEditedFastingWindow(newStartTime, newEndTime, Date.now());
    if (!validated.valid) return;
    const sessions = await getFastingSessions();
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;
    await saveFastingSession({
      ...target,
      startTime: validated.startTime,
      endTime: validated.endTime,
      durationHours: validated.durationHours,
      actualDurationMinutes: validated.durationMinutes,
      completedAt: validated.endTime,
      status: 'completed',
      date: getLocalDateString(new Date(validated.endTime)),
    });
    setFastingSessions(await getFastingSessions());
  };

  // 补录已完成的历史单次断食记录
  const logManualFastingSession = async (startTime: number, endTime: number) => {
    const validated = validateEditedFastingWindow(startTime, endTime, Date.now());
    if (!validated.valid) return;
    const session: FastingSession = {
      id: `fasting_manual_${Date.now()}`,
      startTime: validated.startTime,
      endTime: validated.endTime,
      durationHours: validated.durationHours,
      actualDurationMinutes: validated.durationMinutes,
      status: 'completed',
      completedAt: validated.endTime,
      date: getLocalDateString(new Date(validated.endTime)),
    };
    await saveFastingSession(session);
    setFastingSessions(await getFastingSessions());
  };

  const saveDailyWellness = async (input: Omit<WellnessRecord, 'id' | 'date' | 'timestamp'>) => {
    const today = getLocalDateString();
    const existing = wellnessRecords.find((r) => r.date === today);
    const clampScore = (v: number) => (Number.isFinite(v) ? Math.min(5, Math.max(1, Math.round(v))) : 3);
    const record: WellnessRecord = {
      id: existing?.id || `wellness_${today}`,
      date: today,
      energy: clampScore(input.energy),
      hunger: clampScore(input.hunger),
      mood: clampScore(input.mood),
      sleep: clampScore(input.sleep),
      waistCm:
        typeof input.waistCm === 'number' &&
        Number.isFinite(input.waistCm) &&
        input.waistCm > 20 &&
        input.waistCm < 250
          ? Number(input.waistCm.toFixed(1))
          : undefined,
      note: input.note?.trim() || undefined,
      timestamp: Date.now(),
    };
    const next = await saveWellnessRecord(record);
    setWellnessRecords(next);
  };

  const recordCravingEvent = async (input: {
    trigger: CravingTrigger;
    survived: boolean;
    durationSec?: number;
  }): Promise<void> => {
    const now = new Date();
    const shichen = getChineseShichen(now.getHours());
    const event: CravingEvent = {
      id: `craving_${Date.now()}`,
      date: getLocalDateString(now),
      hour: now.getHours(),
      shichenIndex: shichen.index,
      trigger: input.trigger,
      survived: input.survived,
      durationSec: Math.max(0, Math.round(input.durationSec || 0)),
      timestamp: Date.now(),
    };
    const next = await saveCravingEvent(event);
    setCravingEvents(next);
  };

  const recordHungerRescue = async (): Promise<number> => {
    const next = await incrementHungerRescueCount();
    setHungerRescueCount(next);
    return next;
  };

  const recordVitalityReset = async (input: {
    durationSec: number;
    intention: VitalityIntentionId;
  }): Promise<VitalityResetRecord[]> => {
    const now = new Date();
    const rec: VitalityResetRecord = {
      id: `vitality_${Date.now()}`,
      date: getLocalDateString(now),
      timestamp: Date.now(),
      durationSec: Math.max(60, Math.round(input.durationSec || 180)),
      intention: input.intention,
      hour: now.getHours(),
    };
    const next = await saveVitalityResetRecord(rec);
    setVitalityRecords(next);
    const mins = Math.max(1, Math.round(rec.durationSec / 60));
    await addPractice('meditation', mins);
    return next;
  };

  const logStillMindCatch = async (tag: DistractionTag): Promise<void> => {
    const today = getLocalDateString();
    const cur = stillMindStateRef.current;
    const prevLog = cur.logs[today] || {
      date: today,
      dayNumber: stillMindProgress.currentDay,
      caughtCount: 0,
      chantCount: 0,
      minutesPracticed: 0,
      tags: {},
      completed: false,
    };
    const nextLog = {
      ...prevLog,
      caughtCount: prevLog.caughtCount + 1,
      tags: {
        ...prevLog.tags,
        [tag]: (prevLog.tags?.[tag] || 0) + 1,
      },
    };
    const nextState: StillMindState = {
      ...cur,
      active: true,
      startDate: cur.startDate || today,
      logs: { ...cur.logs, [today]: nextLog },
    };
    stillMindStateRef.current = nextState;
    setStillMindState(nextState);
    await saveStillMindState(nextState);
    await syncAutoPracticeToTodayCheckIn({
      meditation: true,
      meditationType: 'cross_leg',
      meditationMinutes: 5,
      scriptureChanting: true,
    });
  };

  const logStillMindChant = async (): Promise<void> => {
    const today = getLocalDateString();
    const cur = stillMindStateRef.current;
    const prevLog = cur.logs[today] || {
      date: today,
      dayNumber: stillMindProgress.currentDay,
      caughtCount: 0,
      chantCount: 0,
      minutesPracticed: 0,
      tags: {},
      completed: false,
    };
    const nextLog = {
      ...prevLog,
      chantCount: (prevLog.chantCount || 0) + 1,
    };
    const nextState: StillMindState = {
      ...cur,
      active: true,
      startDate: cur.startDate || today,
      logs: { ...cur.logs, [today]: nextLog },
    };
    stillMindStateRef.current = nextState;
    setStillMindState(nextState);
    await saveStillMindState(nextState);
    await syncAutoPracticeToTodayCheckIn({
      meditation: true,
      meditationType: 'cross_leg',
      meditationMinutes: 5,
      scriptureChanting: true,
    });
  };

  const completeStillMindPractice = async (minutes: number): Promise<void> => {
    const safeMinutes =
      Number.isFinite(minutes) && minutes > 0 ? Math.max(1, Math.min(360, Math.round(minutes))) : 5;
    const today = getLocalDateString();
    const cur = stillMindStateRef.current;
    const prevLog = cur.logs[today] || {
      date: today,
      dayNumber: stillMindProgress.currentDay,
      caughtCount: 0,
      minutesPracticed: 0,
      tags: {},
      completed: false,
    };
    const wasDone = prevLog.completed;
    const nextLog = {
      ...prevLog,
      minutesPracticed: prevLog.minutesPracticed + safeMinutes,
      completed: true,
    };
    const nextLogs = { ...cur.logs, [today]: nextLog };
    const prevStreak = computeStillMindProgress(cur, today).consecutiveDays;
    const newCompletedCycle = !wasDone && prevStreak + 1 >= 7 && (prevStreak + 1) % 7 === 0 ? 1 : 0;
    const nextState: StillMindState = {
      ...cur,
      active: true,
      startDate: cur.startDate || today,
      completedCycles: (cur.completedCycles || 0) + newCompletedCycle,
      logs: nextLogs,
    };
    stillMindStateRef.current = nextState;
    setStillMindState(nextState);
    await saveStillMindState(nextState);
    await addPractice('meditation', safeMinutes);
    await syncAutoPracticeToTodayCheckIn({
      meditation: true,
      meditationType: 'cross_leg',
      meditationMinutes: safeMinutes,
      scriptureChanting: true,
    });
  };

  const updateStillMindAnchor = async (anchor: StillMindAnchor): Promise<void> => {
    const cur = stillMindStateRef.current;
    const nextState: StillMindState = {
      ...cur,
      anchor,
    };
    stillMindStateRef.current = nextState;
    setStillMindState(nextState);
    await saveStillMindState(nextState);
  };

  const syncAppleHealth = async (): Promise<NativeHealthMetrics> => {
    const metrics =
      Platform.OS === 'android'
        ? await syncAndroidHealthConnectMetrics()
        : await syncAppleHealthMetrics();
    setHealthMetrics(metrics);
    if (metrics.authorized) {
      await updateHealthSync({ healthKitEnabled: true });
      await updateSettings({ appleHealthEnabled: true });
    }
    return metrics;
  };

  const updateLocalHealthMetrics = async (
    patch: Partial<
      Pick<
        NativeHealthMetrics,
        'lastNightSleepHours' | 'todaySteps' | 'restingHeartRateBpm' | 'hrvMs' | 'activeCaloriesKcal' | 'bodyFatPct'
      >
    >
  ): Promise<NativeHealthMetrics> => {
    const next = await saveManualLocalHealthMetrics(patch, healthMetrics);
    setHealthMetrics(next);
    return next;
  };

  const recordScriptureListeningPass = async (event: ScripturePassEvent): Promise<void> => {
    const next = applyScripturePassResult(scriptureListeningStatsRef.current, event);
    scriptureListeningStatsRef.current = next;
    setScriptureListeningStats(next);
    await saveScriptureListeningStats(next);
  };

  const exportBackupJson = async (): Promise<string> => {
    const version = Constants.expoConfig?.version || '1.0.78';
    return exportAllLocalData(version);
  };

  const syncToICloud = async (): Promise<{ success: boolean; message: string }> => {
    const isZh = isChineseLanguage(language);
    const json = await exportBackupJson();
    const res = await pushBackupToICloud(json);
    const isHant = isTraditionalChineseLanguage(language);
    if (res.success) {
      const nextStatus: CloudSyncStatus = {
        available: true,
        hasBackup: true,
        lastSyncedAt: res.lastSyncedAt || Date.now(),
      };
      setCloudSyncStatus(nextStatus);
      return {
        success: true,
        message: isHant
          ? '已加密同步至您的 iCloud 私有帳戶。'
          : isZh
          ? '已加密同步至您的 iCloud 私有账户。'
          : tx(language, 'Encrypted backup synced to your iCloud.'),
      };
    }
    return {
      success: false,
      message: isHant
        ? '當前設備暫未開啟 iCloud 雲同步或處於離線狀態。'
        : isZh
        ? '当前设备暂未开启 iCloud 云同步或处于离线状态。'
        : tx(language, 'iCloud sync is unavailable or offline on this device.'),
    };
  };

  const restoreFromICloud = async (): Promise<{ success: boolean; message: string }> => {
    const isZh = isChineseLanguage(language);
    const isHant = isTraditionalChineseLanguage(language);
    const pulled = await pullBackupFromICloud();
    if (!pulled.found || !pulled.jsonString) {
      return {
        success: false,
        message: isHant
          ? '您的 iCloud 中暫無可恢復的過午不食備份。'
          : isZh
          ? '您的 iCloud 中暂无可恢复的过午不食备份。'
          : tx(language, 'No NoonFast backup found in iCloud.'),
      };
    }
    const res = await importBackupJson(pulled.jsonString);
    if (res.success && pulled.lastSyncedAt) {
      setCloudSyncStatus({
        available: true,
        hasBackup: true,
        lastSyncedAt: pulled.lastSyncedAt,
      });
    }
    return { success: res.success, message: res.message };
  };

  const importBackupJson = async (
    rawJson: string
  ): Promise<{ success: boolean; message: string; summary?: BackupSummary }> => {
    const isZh = isChineseLanguage(language);
    const isHant = isTraditionalChineseLanguage(language);
    const parsed = parseAndValidateBackupPayload(rawJson);
    if (!parsed.ok) {
      return {
        success: false,
        message: isHant
          ? `備份格式無效：${parsed.error}`
          : isZh
          ? `备份格式无效：${parsed.error}`
          : txf(language, 'Invalid backup: {0}', parsed.error),
      };
    }
    await restoreAllLocalData(parsed.payload);
    await initializeData();
    return {
      success: true,
      summary: parsed.summary,
      message: isHant
        ? `恢復成功：${parsed.summary.checkIns} 條打卡、${parsed.summary.fastingSessions} 條斷食、${parsed.summary.wellnessRecords} 條體感記錄`
        : isZh
        ? `恢复成功：${parsed.summary.checkIns} 条打卡、${parsed.summary.fastingSessions} 条断食、${parsed.summary.wellnessRecords} 条体感记录`
        : txf(
            language,
            'Restored {0} check-ins, {1} fasts, {2} wellness logs.',
            parsed.summary.checkIns,
            parsed.summary.fastingSessions,
            parsed.summary.wellnessRecords
          ),
    };
  };

  const updateRetentionState = async (
    updater: (current: RetentionState) => RetentionState
  ): Promise<RetentionState> => {
    const next = normalizeRetentionState(updater(normalizeRetentionState(retentionStateRef.current)));
    retentionStateRef.current = next;
    setRetentionState(next);
    await saveRetentionState(next);
    return next;
  };

  const claimDailyReward = async (): Promise<DailyRewardResult> => {
    const isHant = isTraditionalChineseLanguage(language);
    const isZh = isChineseLanguage(language);
    if (retentionActionLockRef.current) {
      return {
        claimed: false,
        stars: dailyRating.stars,
        energy: 0,
        repairCards: 0,
        message: isHant
          ? '今日星級獎勵已經領取。'
          : isZh
          ? '今日星级奖励已经领取。'
          : tx(language, 'Today reward is already claimed.'),
      };
    }
    retentionActionLockRef.current = true;
    try {
      const today = getDateString();
      const curRetention = retentionStateRef.current;
      const previousStars = Object.prototype.hasOwnProperty.call(curRetention.claimedDailyRewards, today)
        ? curRetention.claimedDailyRewards[today]
        : 0;

      if (dailyRating.stars <= 0) {
        return {
          claimed: false,
          stars: 0,
          energy: 0,
          repairCards: 0,
          message: isHant
            ? '先完成一個今日目標，再領取修行力。'
            : isZh
            ? '先完成一个今日目标，再领取修行力。'
            : tx(language, 'Complete one daily task first.'),
        };
      }

      if (previousStars >= dailyRating.stars) {
        return {
          claimed: false,
          stars: dailyRating.stars,
          energy: 0,
          repairCards: 0,
          message: isHant
            ? '今日星級獎勵已經領取。'
            : isZh
            ? '今日星级奖励已经领取。'
            : tx(language, 'Today reward is already claimed.'),
        };
      }

      const starDelta = dailyRating.stars - previousStars;
      const energy = starDelta * 12 + (previousStars === 0 ? dailyRating.completedCount * 2 : 0);
      const perfectDaysBefore = countPerfectRewardDays(curRetention);
      const repairCards =
        dailyRating.stars >= 5 && previousStars < 5 && (perfectDaysBefore + 1) % 7 === 0 ? 1 : 0;

      await updateRetentionState((current) => ({
        ...current,
        totalEnergy: current.totalEnergy + energy,
        repairCards: current.repairCards + repairCards,
        claimedDailyRewards: {
          ...current.claimedDailyRewards,
          [today]: dailyRating.stars,
        },
      }));

      return {
        claimed: true,
        stars: dailyRating.stars,
        energy,
        repairCards,
        message: isHant
          ? `領取成功：+${energy}修行力${repairCards > 0 ? `，+${repairCards}張補簽卡` : ''}`
          : isZh
          ? `领取成功：+${energy}修行力${repairCards > 0 ? `，+${repairCards}张补签卡` : ''}`
          : repairCards > 0
          ? txf(language, 'Claimed: +{0} energy, +{1} repair card', energy, repairCards)
          : txf(language, 'Claimed: +{0} energy', energy),
      };
    } finally {
      retentionActionLockRef.current = false;
    }
  };

  const useStreakRepairCard = async (): Promise<{ success: boolean; message: string }> => {
    const isHant = isTraditionalChineseLanguage(language);
    const isZh = isChineseLanguage(language);
    if (retentionActionLockRef.current) {
      return {
        success: false,
        message: isHant
          ? '昨天已經完成打卡，不需要補簽。'
          : isZh
          ? '昨天已经完成打卡，不需要补签。'
          : tx(language, 'Yesterday is already checked in.'),
      };
    }
    retentionActionLockRef.current = true;
    try {
      const repair = canRepairYesterday(checkInRecords);
      const curRetention = retentionStateRef.current;
      if (curRetention.repairCards <= 0) {
        return {
          success: false,
          message: isHant
            ? '補簽卡不足，先完成里程碑或滿星週目標。'
            : isZh
            ? '补签卡不足，先完成里程碑或满星周目标。'
            : tx(language, 'No repair cards available.'),
        };
      }
      if (!repair.canRepair) {
        return {
          success: false,
          message: isHant
            ? '昨天已經完成打卡，不需要補簽。'
            : isZh
            ? '昨天已经完成打卡，不需要补签。'
            : tx(language, 'Yesterday is already checked in.'),
        };
      }

      const repairedRecord: DailyCheckIn = {
        id: `checkin_repair_${Date.now()}`,
        date: repair.date,
        completed: true,
        brokeAfterNoon: false,
        checkInTime: Date.now(),
        notes: isHant
          ? '補簽卡恢復連續'
          : isZh
          ? '补签卡恢复连续'
          : tx(language, 'Streak repaired with repair card'),
      };

      await saveCheckInRecord(repairedRecord);
      const updatedRecords = await getCheckInRecords();
      setCheckInRecords(updatedRecords);
      await updateRetentionState((current) => ({
        ...current,
        repairCards: Math.max(0, current.repairCards - 1),
      }));

      return {
        success: true,
        message: isHant
          ? `已補簽 ${repair.date}，連續記錄已恢復。`
          : isZh
          ? `已补签 ${repair.date}，连续记录已恢复。`
          : txf(language, 'Repaired {0}.', repair.date),
      };
    } finally {
      retentionActionLockRef.current = false;
    }
  };

  const claimMilestoneReward = async (milestoneId: string): Promise<{ success: boolean; message: string }> => {
    const isHant = isTraditionalChineseLanguage(language);
    const isZh = isChineseLanguage(language);
    if (retentionActionLockRef.current) {
      return {
        success: false,
        message: isHant
          ? '該里程碑獎勵已領取。'
          : isZh
          ? '该里程碑奖励已领取。'
          : tx(language, 'Milestone already claimed.'),
      };
    }
    retentionActionLockRef.current = true;
    try {
      const milestone = milestoneRewards.find((item) => item.id === milestoneId);
      const curRetention = retentionStateRef.current;
      if (!milestone) {
        return {
          success: false,
          message: isHant
            ? '未找到該里程碑。'
            : isZh
            ? '未找到该里程碑。'
            : tx(language, 'Milestone not found.'),
        };
      }
      if (!milestone.reached) {
        return {
          success: false,
          message: isHant
            ? '里程碑還未達成。'
            : isZh
            ? '里程碑还未达成。'
            : tx(language, 'Milestone is not reached yet.'),
        };
      }
      if (milestone.claimed || curRetention.claimedMilestones.includes(milestone.id)) {
        return {
          success: false,
          message: isHant
            ? '該里程碑獎勵已領取。'
            : isZh
            ? '该里程碑奖励已领取。'
            : tx(language, 'Milestone already claimed.'),
        };
      }

      await updateRetentionState((current) => ({
        ...current,
        totalEnergy: current.totalEnergy + milestone.rewardEnergy,
        repairCards: current.repairCards + milestone.rewardRepairCards,
        claimedMilestones: current.claimedMilestones.includes(milestone.id)
          ? current.claimedMilestones
          : [...current.claimedMilestones, milestone.id],
      }));

      return {
        success: true,
        message: isHant
          ? `領取成功：+${milestone.rewardEnergy}修行力${milestone.rewardRepairCards > 0 ? `，+${milestone.rewardRepairCards}張補簽卡` : ''}`
          : isZh
          ? `领取成功：+${milestone.rewardEnergy}修行力${milestone.rewardRepairCards > 0 ? `，+${milestone.rewardRepairCards}张补签卡` : ''}`
          : milestone.rewardRepairCards > 0
          ? txf(language, 'Claimed: +{0} energy, +{1} repair card', milestone.rewardEnergy, milestone.rewardRepairCards)
          : txf(language, 'Claimed: +{0} energy', milestone.rewardEnergy),
      };
    } finally {
      retentionActionLockRef.current = false;
    }
  };

  const recordShareAction = async (kind: 'daily' | 'weekly' = 'daily'): Promise<void> => {
    const today = getDateString();
    await updateRetentionState((current) => ({
      ...current,
      shareDates: {
        ...current.shareDates,
        [today]: (current.shareDates[today] || 0) + 1,
      },
      weeklyShareDates: kind === 'weekly'
        ? {
          ...current.weeklyShareDates,
          [weeklySummary.weekKey]: (current.weeklyShareDates[weeklySummary.weekKey] || 0) + 1,
        }
        : current.weeklyShareDates,
    }));
  };

  const recordFriendEncouragement = async (toUserId: string): Promise<void> => {
    const today = getDateString();
    await updateRetentionState((current) => {
      const users = current.friendEncouragementsSent[today] || [];
      const nextUsers = users.includes(toUserId) ? users : [...users, toUserId];
      return {
        ...current,
        friendEncouragementsSent: {
          ...current.friendEncouragementsSent,
          [today]: nextUsers,
        },
      };
    });
  };

  const recordReceivedFriendEncouragement = async (encouragement: FriendEncouragement): Promise<void> => {
    if (retentionStateRef.current.friendEncouragementsReceived.some((item) => item.id === encouragement.id)) {
      return;
    }
    await updateRetentionState((current) => {
      return {
        ...current,
        friendEncouragementsReceived: [encouragement, ...current.friendEncouragementsReceived].slice(0, 50),
      };
    });
  };

  const consumeRepairCardForGift = async (): Promise<boolean> => {
    if (retentionStateRef.current.repairCards <= 0) {
      return false;
    }
    await updateRetentionState((current) => ({
      ...current,
      repairCards: Math.max(0, current.repairCards - 1),
    }));
    return true;
  };

  const receiveRepairCardGifts = async (count: number): Promise<void> => {
    if (!Number.isFinite(count) || count <= 0) return;
    const safeCount = Math.min(100, Math.floor(count));
    await updateRetentionState((current) => ({
      ...current,
      repairCards: current.repairCards + safeCount,
    }));
  };

  useEffect(() => {
    proStateRef.current = proState;
  }, [proState]);

  const proProductsRef = useRef(proProducts);
  proProductsRef.current = proProducts;
  const proRefreshInFlightRef = useRef(false);
  const refreshProEntitlementsRef = useRef<() => Promise<void>>(async () => {});

  const refreshProEntitlements = async (): Promise<void> => {
    if (!isBillingEnabled || proRefreshInFlightRef.current) return;
    proRefreshInFlightRef.current = true;
    try {
      const synced = await syncNativeEntitlements(proStateRef.current);
      proStateRef.current = synced;
      setProState(synced);
      if (proProductsRef.current.length === 0) {
        const items = await fetchStoreKitProducts();
        if (items.length > 0) setProProducts(items);
      }
    } catch {
      // Non-fatal store refresh failure
    } finally {
      proRefreshInFlightRef.current = false;
    }
  };
  refreshProEntitlementsRef.current = refreshProEntitlements;

  useEffect(() => {
    if (!isBillingEnabled) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshProEntitlementsRef.current().catch(() => {});
      }
    });
    return () => sub.remove();
  }, [isBillingEnabled]);

  const openProStore = (hint?: string, preferredTier: PaidTier = 'pro') => {
    setProStoreHint(hint || null);
    setProStorePreferredTier(preferredTier);
    setProStoreVisible(true);
    if (isBillingEnabled && proProducts.length === 0) {
      void fetchStoreKitProducts()
        .then((items) => {
          if (items.length > 0) setProProducts(items);
        })
        .catch(() => {});
    }
  };

  const closeProStore = () => {
    setProStoreVisible(false);
    setProStoreHint(null);
  };

  const dismissTeaThankYou = () => setTeaThankYouProductId(null);

  const purchaseProProduct = async (productId: string): Promise<void> => {
    const isZhLang = isChineseLanguage(language);
    const storeName = Platform.OS === 'android' ? 'Google Play' : 'App Store';
    if (!isBillingEnabled) {
      Alert.alert(
        isZhLang ? '提示' : tx(language, 'Notice'),
        isZhLang
          ? '当前直装版本全部功能免费开放，无需内购。'
          : tx(language, 'All features are unlocked for free in this direct edition.')
      );
      return;
    }
    if (proBusyRef.current) return;
    proBusyRef.current = true;
    setProBusy(true);
    try {
      const { result, state } = await purchaseNativeProduct(productId, proStateRef.current);
      proStateRef.current = state;
      setProState(state);

      if (result.status === 'purchased') {
        const isTeaTip = (TEA_TIP_IDS as readonly string[]).includes(productId);
        if (isTeaTip) {
          setProStoreVisible(false);
          setTeaThankYouProductId(productId);
        } else {
          const unlockedTier = resolveSubscriptionTier([productId]);
          setProStoreVisible(false);
          setProStoreHint(null);
          Alert.alert(
            unlockedTier === 'pro'
              ? isZhLang
                ? '🪷 已解锁禅境全享 Pro'
                : tx(language, '🪷 NoonFast Pro Unlocked')
              : isZhLang
              ? '🎋 已解锁雅致清修 Lite'
              : tx(language, '🎋 NoonFast Lite Unlocked'),
            unlockedTier === 'pro'
              ? isZhLang
                ? Platform.OS === 'ios'
                  ? '感谢支持！已解锁全部皮肤日签、双轨混音、30/90日深析、无限暂停券及 iCloud 自动同步。'
                  : '感谢支持！已解锁全部皮肤日签、双轨混音、30/90日深析与无限护航暂停券。'
                : tx(language, 'Thank you! All themes, posters, dual mixer, 30/90d charts, and unlimited Pause Passes are unlocked.')
              : isZhLang
              ? '感谢支持！已解锁全部东方美学皮肤、节气日签与双轨白噪音混音台。'
              : tx(language, 'Thank you! All Eastern skins, solar-term posters & dual ambient mixer are now unlocked.')
          );
        }
      } else if (result.status === 'pending') {
        Alert.alert(
          isZhLang ? '等待确认' : tx(language, 'Purchase Pending'),
          isZhLang
            ? '您的购买正在等待确认，批准后将自动生效。'
            : tx(language, 'Your purchase is awaiting confirmation and will unlock automatically.')
        );
      } else if (result.status === 'unavailable') {
        Alert.alert(
          isZhLang ? '商品暂未就绪' : tx(language, 'Product Unavailable'),
          isZhLang
            ? `未从 ${storeName} 获取到此商品信息，请确认网络及商店账号后重试。`
            : txf(language, 'Unable to load product from {0}. Check network and store account.', storeName)
        );
      } else if (result.status === 'error' || result.status === 'unverified') {
        Alert.alert(
          isZhLang ? '购买未完成' : tx(language, 'Purchase Failed'),
          result.errorMessage || (isZhLang ? '交易验证未通过，请稍后重试。' : tx(language, 'Transaction could not be verified.'))
        );
      }
    } finally {
      proBusyRef.current = false;
      setProBusy(false);
    }
  };

  const restoreProPurchases = async (): Promise<void> => {
    const isZhLang = isChineseLanguage(language);
    const storeName = Platform.OS === 'android' ? 'Google Play' : 'App Store';
    const acctName = Platform.OS === 'android' ? 'Google Play 账号' : 'Apple ID';
    if (!isBillingEnabled) return;
    if (proBusyRef.current) return;
    proBusyRef.current = true;
    setProBusy(true);
    try {
      const { state, ok, error } = await restoreNativePurchases(proStateRef.current);
      proStateRef.current = state;
      setProState(state);
      if (!ok) {
        Alert.alert(
          isZhLang ? '恢复失败' : tx(language, 'Restore Failed'),
          error || (isZhLang ? `无法连接 ${storeName}，请稍后重试。` : txf(language, 'Could not sync with {0}.', storeName))
        );
        return;
      }
      if (state.tier !== 'free') {
        setProStoreVisible(false);
        Alert.alert(
          isZhLang ? '✓ 恢复成功' : tx(language, '✓ Restored'),
          state.tier === 'pro'
            ? isZhLang
              ? '已为您恢复「禅境全享 Pro」订阅权益。'
              : tx(language, 'Your NoonFast Pro subscription has been restored.')
            : isZhLang
            ? '已为您恢复「雅致清修 Lite」订阅权益。'
            : tx(language, 'Your NoonFast Lite subscription has been restored.')
        );
      } else {
        Alert.alert(
          isZhLang ? '未发现有效订阅' : tx(language, 'No Active Subscription'),
          isZhLang
            ? `当前 ${acctName} 名下暂无生效中的订阅。`
            : txf(language, 'No active subscription was found for this {0} account.', storeName)
        );
      }
    } finally {
      proBusyRef.current = false;
      setProBusy(false);
    }
  };

  const canActivatePausePassThisMonth = useMemo(
    () =>
      canUsePausePassThisMonth({
        isProUnlocked,
        usageMonth: proState.pausePassUsageMonth,
        monthlyCount: proState.pausePassMonthlyCount,
      }),
    [isProUnlocked, proState.pausePassUsageMonth, proState.pausePassMonthlyCount]
  );

  // 智能欲念防护与晚间连胜提醒调度
  useEffect(() => {
    if (isLoading) return;
    void syncSmartNotifications({
      enabled: Boolean(settings.enableNotifications),
      cravingGuardEnabled: settings.smartNotifications?.cravingGuard !== false,
      streakRescueEnabled: settings.smartNotifications?.streakRescue !== false,
      language,
      cravingEvents,
      todayCheckedIn: Boolean(todayCheckIn?.completed),
      currentStreak: stats.currentStreak,
      pausePassesRemaining: canActivatePausePassThisMonth ? (isProUnlocked ? 3 : 1) : 0,
      traditionalMode: settings.traditionalMode,
    });
  }, [
    isLoading,
    settings.enableNotifications,
    settings.smartNotifications?.cravingGuard,
    settings.smartNotifications?.streakRescue,
    settings.traditionalMode,
    language,
    cravingEvents,
    todayCheckIn?.completed,
    stats.currentStreak,
    canActivatePausePassThisMonth,
    isProUnlocked,
  ]);

  const recordPausePassUsage = async (): Promise<void> => {
    const next = await incrementMonthlyPausePassUsage(proStateRef.current);
    proStateRef.current = next;
    setProState(next);
  };

  const processedWatchIdsRef = useRef<Set<string>>(new Set());
  const watchIdsLoadedRef = useRef(false);
  const latestWatchSnapshotRef = useRef<ReturnType<typeof buildWatchSyncSnapshot> | null>(null);
  const watchActionHandlerRef = useRef<(action: WatchInboundAction) => Promise<void>>(async () => {});
  const widgetActionHandlerRef = useRef<(rawAction: string) => Promise<void>>(async () => {});

  const todayMeditationMinutes = useMemo(
    () =>
      practiceRecords
        .filter((r) => r.date === todayDate && r.type === 'meditation')
        .reduce(
          (sum, r) =>
            sum + (typeof r.duration === 'number' && Number.isFinite(r.duration) && r.duration > 0 ? r.duration : 0),
          0
        ),
    [practiceRecords, todayDate]
  );

  const todayCravingSurvivedCount = useMemo(
    () => cravingEvents.filter((e) => e.date === todayDate && e.survived).length,
    [cravingEvents, todayDate]
  );

  useEffect(() => {
    const effectiveWindow = resolveEffectiveTierWindow(settings, isProUnlocked);
    void saveWidgetSnapshot({
      tier: settings.fastingTier || 'classic',
      activeFasting,
      currentStreak: stats.currentStreak,
      hasCheckedToday,
      todayWaterMl: todayWater,
      dailyWaterGoalMl: settings.dailyWaterGoal,
      language,
      themeSkin: resolveEffectiveThemeSkin(settings.themeSkin || 'bamboo', isLiteUnlocked),
      customWindow: effectiveWindow,
    }).catch(() => {});

    const watchSnapshot = buildWatchSyncSnapshot({
      tier: settings.fastingTier || 'classic',
      cutoffHour: effectiveWindow?.cutoffHour,
      fastingHours: effectiveWindow?.fastingHours,
      activeFasting,
      currentStreak: stats.currentStreak,
      hasCheckedToday,
      todayWaterMl: todayWater,
      dailyWaterGoalMl: settings.dailyWaterGoal,
      todayMeditationMinutes,
      todayCravingSurvivedCount,
      language,
      subscriptionTier,
    });
    latestWatchSnapshotRef.current = watchSnapshot;
    void pushWatchSnapshot(watchSnapshot);
  }, [
    settings.fastingTier,
    settings.customCutoffHour,
    settings.customFastingHours,
    settings.omadMealCutoffHour,
    isProUnlocked,
    settings.dailyWaterGoal,
    settings.themeSkin,
    subscriptionTier,
    isLiteUnlocked,
    activeFasting,
    stats.currentStreak,
    hasCheckedToday,
    todayDate,
    todayWater,
    todayMeditationMinutes,
    todayCravingSurvivedCount,
    language,
  ]);

  watchActionHandlerRef.current = async (action: WatchInboundAction) => {
    const watchSourceNote = Platform.OS === 'android' ? 'Wear OS' : 'Apple Watch';
    const defaultFastHours = Object.prototype.hasOwnProperty.call(FASTING_TIERS, settings.fastingTier || 'classic')
      ? (settings.customFastingHours ?? FASTING_TIERS[settings.fastingTier || 'classic'].fastingHours)
      : (settings.customFastingHours ?? FASTING_TIERS.classic.fastingHours);
    switch (action.type) {
      case 'sync_request': {
        if (latestWatchSnapshotRef.current) {
          await pushWatchSnapshot(latestWatchSnapshotRef.current);
        }
        return;
      }
      case 'start_fasting': {
        if (!activeFastingRef.current) {
          await startFastingSession(action.durationHours ?? defaultFastHours);
        }
        return;
      }
      case 'complete_fasting': {
        if (activeFastingRef.current) {
          await completeFastingSession();
        } else {
          await dailyCheckIn(true, watchSourceNote);
        }
        return;
      }
      case 'cancel_fasting': {
        if (activeFastingRef.current) {
          await cancelFastingSession();
        }
        return;
      }
      case 'daily_checkin': {
        await dailyCheckIn(action.completed ?? true, watchSourceNote);
        return;
      }
      case 'add_water': {
        await addWater(action.amountMl ?? 250, action.drinkType ?? 'water');
        return;
      }
      case 'record_craving': {
        await recordCravingEvent({
          trigger: 'habit',
          survived: action.survived ?? true,
          durationSec: action.durationSec ?? 60,
        });
        await recordHungerRescue();
        return;
      }
      case 'complete_meditation': {
        const rawMins = action.durationMinutes;
        const minutes =
          typeof rawMins === 'number' && Number.isFinite(rawMins) && rawMins > 0
            ? Math.max(1, Math.min(360, Math.round(rawMins)))
            : 15;
        await addPractice('meditation', minutes, 'cross_leg');
        if (!action.savedToHealthOnWatch && Platform.OS === 'ios' && settings.appleHealthEnabled) {
          const endMs = action.timestamp || Date.now();
          await saveMindfulMinutesToAppleHealth(endMs - minutes * 60_000, endMs);
        }
        return;
      }
    }
  };

  widgetActionHandlerRef.current = async (rawAction: string) => {
    const [kind] = rawAction.split('|');
    if (kind === 'water_250') {
      await addWater(250, 'water');
    } else if (kind === 'toggle_fast') {
      if (activeFastingRef.current) {
        await completeFastingSession();
      } else {
        const defaultFastHours = Object.prototype.hasOwnProperty.call(FASTING_TIERS, settings.fastingTier || 'classic')
          ? (settings.customFastingHours ?? FASTING_TIERS[settings.fastingTier || 'classic'].fastingHours)
          : (settings.customFastingHours ?? FASTING_TIERS.classic.fastingHours);
        await startFastingSession(defaultFastHours);
      }
    }
  };

  const watchWidgetChainRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (isLoading || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;
    let disposed = false;

    const enqueueWatchWidgetTask = (fn: () => Promise<void>) => {
      const next = watchWidgetChainRef.current.then(async () => {
        if (disposed) return;
        await fn();
      }, async () => {
        if (disposed) return;
        await fn();
      });
      watchWidgetChainRef.current = next.then(() => undefined, () => undefined);
    };

    const processBatchInner = async (rawActions: WatchInboundAction[]) => {
      if (disposed) return;
      if (!watchIdsLoadedRef.current) {
        watchIdsLoadedRef.current = true;
        try {
          const stored = await AsyncStorage.getItem('@guowu_watch_processed_ids');
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              for (const id of parsed) {
                if (typeof id === 'string') processedWatchIdsRef.current.add(id);
              }
            }
          }
        } catch {
          // Ignore corrupted dedup storage
        }
      }

      if (disposed) return;
      const fresh = filterUnprocessedWatchActions(rawActions, processedWatchIdsRef.current);
      if (fresh.length === 0) return;

      AsyncStorage.setItem(
        '@guowu_watch_processed_ids',
        JSON.stringify(Array.from(processedWatchIdsRef.current))
      ).catch(() => {});

      for (const item of fresh) {
        if (disposed) return;
        try {
          await watchActionHandlerRef.current(item);
        } catch (err) {
          if (__DEV__) console.error('Error processing Watch inbound action:', err);
        }
      }
    };

    const syncPending = () => {
      enqueueWatchWidgetTask(async () => {
        try {
          const pending = await drainPendingWatchActions();
          if (pending.length > 0) {
            await processBatchInner(pending);
          }
        } catch {
          // Non-fatal watch drain failure
        }
        if (Platform.OS === 'ios' && !disposed) {
          try {
            const widgetActions = await drainPendingWidgetActions();
            for (const raw of widgetActions) {
              if (disposed) return;
              try {
                await widgetActionHandlerRef.current(raw);
              } catch (err) {
                if (__DEV__) console.error('Error processing Widget action:', err);
              }
            }
          } catch {
            // Non-fatal widget drain failure
          }
        }
      });
    };

    syncPending();
    const unsubscribe = subscribeWatchActions((action) => {
      enqueueWatchWidgetTask(() => processBatchInner([action]));
    });
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncPending();
      }
    });

    return () => {
      disposed = true;
      unsubscribe();
      appStateSub.remove();
    };
  }, [isLoading]);

  const [onboardingRerunNonce, setOnboardingRerunNonce] = useState<number>(0);
  const lastCloudFingerprintRef = useRef<string | null>(null);
  const hasPromptedCloudRestoreRef = useRef<boolean>(false);
  const requestOnboardingRerun = () => {
    setOnboardingRerunNonce((n) => n + 1);
  };

  useEffect(() => {
    if (isLoading || hasPromptedCloudRestoreRef.current || Platform.OS !== 'ios') return;
    hasPromptedCloudRestoreRef.current = true;
    let cancelled = false;
    void (async () => {
      try {
        const status = await getICloudStatus();
        if (cancelled) return;
        setCloudSyncStatus(status);
        if (
          shouldOfferCloudRestore({
            localCheckIns: checkInRecords.length,
            localPractices: practiceRecords.length,
            cloudStatus: status,
          })
        ) {
          const isZh = isChineseLanguage(language);
          const isHant = isTraditionalChineseLanguage(language);
          Alert.alert(
            isHant ? '發現 iCloud 修行雲備份' : isZh ? '发现 iCloud 修行云备份' : tx(language, 'iCloud Backup Found'),
            isHant
              ? '檢測到您此前的過午不食與打坐記錄已保存在 iCloud 中，是否一鍵恢復到當前設備？'
              : isZh
              ? '检测到您此前的过午不食与打坐记录已保存在 iCloud 中，是否一键恢复到当前设备？'
              : tx(language, 'Found a previous NoonFast backup in your private iCloud. Restore your history now?'),
            [
              { text: isHant ? '暫不' : isZh ? '暂不' : tx(language, 'Later'), style: 'cancel' },
              {
                text: isHant ? '立即恢復' : isZh ? '立即恢复' : tx(language, 'Restore'),
                onPress: () => {
                  void restoreFromICloud()
                    .then((res) => {
                      Alert.alert('iCloud', res.message);
                    })
                    .catch(() => {});
                },
              },
            ]
          );
        }
      } catch {
        // Non-fatal iCloud status check error
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoading]);

  useEffect(() => {
    if (isLoading || Platform.OS !== 'ios') return;
    const autoEnabled =
      settings.autoCloudSync !== false &&
      (settings.iCloudAutoSync !== false);
    const nextFingerprint = buildCloudSyncFingerprint({
      checkInsCount: checkInRecords.length,
      fastingCount: fastingSessions.length,
      wellnessCount: wellnessRecords.length,
      weightCount: weightRecords.length,
      practiceCount: practiceRecords.length,
      stillMindKeysCount: Object.keys(stillMindState.logs || {}).length,
    });
    if (
      !shouldTriggerAutoCloudSync({
        enabled: autoEnabled,
        lastSyncedAt: cloudSyncStatus.lastSyncedAt,
        lastFingerprint: lastCloudFingerprintRef.current,
        nextFingerprint,
        nowMs: Date.now(),
      })
    ) {
      return;
    }
    const timer = setTimeout(() => {
      lastCloudFingerprintRef.current = nextFingerprint;
      void syncToICloud();
    }, 15000);
    return () => clearTimeout(timer);
  }, [
    isLoading,
    settings.autoCloudSync,
    settings.iCloudAutoSync,
    cloudSyncStatus.lastSyncedAt,
    checkInRecords.length,
    fastingSessions.length,
    wellnessRecords.length,
    weightRecords.length,
    practiceRecords.length,
    stillMindState,
  ]);

  const t = useMemo(() => getTranslations(language), [language]);
  const todayWellness = useMemo(
    () => wellnessRecords.find((r) => r.date === todayDate) || null,
    [wellnessRecords, todayDate]
  );

  const latestActionsRef = useRef({
    toggleTheme,
    updateSettings,
    dailyCheckIn,
    addMeal,
    removeMeal,
    addWeight,
    removeWeight,
    addWater,
    undoLastTodayWater,
    refreshStats,
    updateHealthSync,
    addPractice,
    deleteTodayPracticeAndWater,
    startFastingSession,
    adjustActiveFastingStartTime,
    updateFastingSessionTimes,
    logManualFastingSession,
    cancelFastingSession,
    completeFastingSession,
    saveDailyWellness,
    recordCravingEvent,
    recordHungerRescue,
    recordVitalityReset,
    logStillMindCatch,
    logStillMindChant,
    completeStillMindPractice,
    updateStillMindAnchor,
    syncAppleHealth,
    updateLocalHealthMetrics,
    recordScriptureListeningPass,
    syncToICloud,
    restoreFromICloud,
    requestOnboardingRerun,
    exportBackupJson,
    importBackupJson,
    claimDailyReward,
    useStreakRepairCard,
    claimMilestoneReward,
    recordShareAction,
    recordFriendEncouragement,
    recordReceivedFriendEncouragement,
    consumeRepairCardForGift,
    receiveRepairCardGifts,
    openProStore,
    closeProStore,
    dismissTeaThankYou,
    refreshProEntitlements,
    purchaseProProduct,
    restoreProPurchases,
    recordPausePassUsage,
  });
  latestActionsRef.current = {
    toggleTheme,
    updateSettings,
    dailyCheckIn,
    addMeal,
    removeMeal,
    addWeight,
    removeWeight,
    addWater,
    undoLastTodayWater,
    refreshStats,
    updateHealthSync,
    addPractice,
    deleteTodayPracticeAndWater,
    startFastingSession,
    adjustActiveFastingStartTime,
    updateFastingSessionTimes,
    logManualFastingSession,
    cancelFastingSession,
    completeFastingSession,
    saveDailyWellness,
    recordCravingEvent,
    recordHungerRescue,
    recordVitalityReset,
    logStillMindCatch,
    logStillMindChant,
    completeStillMindPractice,
    updateStillMindAnchor,
    syncAppleHealth,
    updateLocalHealthMetrics,
    recordScriptureListeningPass,
    syncToICloud,
    restoreFromICloud,
    requestOnboardingRerun,
    exportBackupJson,
    importBackupJson,
    claimDailyReward,
    useStreakRepairCard,
    claimMilestoneReward,
    recordShareAction,
    recordFriendEncouragement,
    recordReceivedFriendEncouragement,
    consumeRepairCardForGift,
    receiveRepairCardGifts,
    openProStore,
    closeProStore,
    dismissTeaThankYou,
    refreshProEntitlements,
    purchaseProProduct,
    restoreProPurchases,
    recordPausePassUsage,
  };

  const stableActions = useMemo(
    () => ({
      toggleTheme: () => {
        void latestActionsRef.current.toggleTheme();
      },
      updateSettings: (...args: Parameters<AppContextType['updateSettings']>) =>
        latestActionsRef.current.updateSettings(...args),
      dailyCheckIn: (...args: Parameters<AppContextType['dailyCheckIn']>) =>
        latestActionsRef.current.dailyCheckIn(...args),
      addMeal: (...args: Parameters<AppContextType['addMeal']>) =>
        latestActionsRef.current.addMeal(...args),
      removeMeal: (...args: Parameters<AppContextType['removeMeal']>) =>
        latestActionsRef.current.removeMeal(...args),
      addWeight: (...args: Parameters<AppContextType['addWeight']>) =>
        latestActionsRef.current.addWeight(...args),
      removeWeight: (...args: Parameters<AppContextType['removeWeight']>) =>
        latestActionsRef.current.removeWeight(...args),
      addWater: (...args: Parameters<AppContextType['addWater']>) =>
        latestActionsRef.current.addWater(...args),
      undoLastTodayWater: (...args: Parameters<AppContextType['undoLastTodayWater']>) =>
        latestActionsRef.current.undoLastTodayWater(...args),
      refreshStats: (...args: Parameters<AppContextType['refreshStats']>) =>
        latestActionsRef.current.refreshStats(...args),
      updateHealthSync: (...args: Parameters<AppContextType['updateHealthSync']>) =>
        latestActionsRef.current.updateHealthSync(...args),
      addPractice: (...args: Parameters<AppContextType['addPractice']>) =>
        latestActionsRef.current.addPractice(...args),
      deleteTodayPracticeAndWater: (...args: Parameters<AppContextType['deleteTodayPracticeAndWater']>) =>
        latestActionsRef.current.deleteTodayPracticeAndWater(...args),
      startFastingSession: (...args: Parameters<AppContextType['startFastingSession']>) =>
        latestActionsRef.current.startFastingSession(...args),
      adjustActiveFastingStartTime: (...args: Parameters<AppContextType['adjustActiveFastingStartTime']>) =>
        latestActionsRef.current.adjustActiveFastingStartTime(...args),
      updateFastingSessionTimes: (...args: Parameters<AppContextType['updateFastingSessionTimes']>) =>
        latestActionsRef.current.updateFastingSessionTimes(...args),
      logManualFastingSession: (...args: Parameters<AppContextType['logManualFastingSession']>) =>
        latestActionsRef.current.logManualFastingSession(...args),
      cancelFastingSession: (...args: Parameters<AppContextType['cancelFastingSession']>) =>
        latestActionsRef.current.cancelFastingSession(...args),
      completeFastingSession: (...args: Parameters<AppContextType['completeFastingSession']>) =>
        latestActionsRef.current.completeFastingSession(...args),
      saveDailyWellness: (...args: Parameters<AppContextType['saveDailyWellness']>) =>
        latestActionsRef.current.saveDailyWellness(...args),
      recordCravingEvent: (...args: Parameters<AppContextType['recordCravingEvent']>) =>
        latestActionsRef.current.recordCravingEvent(...args),
      recordHungerRescue: (...args: Parameters<AppContextType['recordHungerRescue']>) =>
        latestActionsRef.current.recordHungerRescue(...args),
      recordVitalityReset: (...args: Parameters<AppContextType['recordVitalityReset']>) =>
        latestActionsRef.current.recordVitalityReset(...args),
      logStillMindCatch: (...args: Parameters<AppContextType['logStillMindCatch']>) =>
        latestActionsRef.current.logStillMindCatch(...args),
      logStillMindChant: (...args: Parameters<AppContextType['logStillMindChant']>) =>
        latestActionsRef.current.logStillMindChant(...args),
      completeStillMindPractice: (...args: Parameters<AppContextType['completeStillMindPractice']>) =>
        latestActionsRef.current.completeStillMindPractice(...args),
      updateStillMindAnchor: (...args: Parameters<AppContextType['updateStillMindAnchor']>) =>
        latestActionsRef.current.updateStillMindAnchor(...args),
      syncAppleHealth: (...args: Parameters<AppContextType['syncAppleHealth']>) =>
        latestActionsRef.current.syncAppleHealth(...args),
      updateLocalHealthMetrics: (...args: Parameters<AppContextType['updateLocalHealthMetrics']>) =>
        latestActionsRef.current.updateLocalHealthMetrics(...args),
      recordScriptureListeningPass: (...args: Parameters<AppContextType['recordScriptureListeningPass']>) =>
        latestActionsRef.current.recordScriptureListeningPass(...args),
      syncToICloud: (...args: Parameters<AppContextType['syncToICloud']>) =>
        latestActionsRef.current.syncToICloud(...args),
      restoreFromICloud: (...args: Parameters<AppContextType['restoreFromICloud']>) =>
        latestActionsRef.current.restoreFromICloud(...args),
      requestOnboardingRerun: (...args: Parameters<AppContextType['requestOnboardingRerun']>) =>
        latestActionsRef.current.requestOnboardingRerun(...args),
      exportBackupJson: (...args: Parameters<AppContextType['exportBackupJson']>) =>
        latestActionsRef.current.exportBackupJson(...args),
      importBackupJson: (...args: Parameters<AppContextType['importBackupJson']>) =>
        latestActionsRef.current.importBackupJson(...args),
      claimDailyReward: (...args: Parameters<AppContextType['claimDailyReward']>) =>
        latestActionsRef.current.claimDailyReward(...args),
      useStreakRepairCard: (...args: Parameters<AppContextType['useStreakRepairCard']>) =>
        latestActionsRef.current.useStreakRepairCard(...args),
      claimMilestoneReward: (...args: Parameters<AppContextType['claimMilestoneReward']>) =>
        latestActionsRef.current.claimMilestoneReward(...args),
      recordShareAction: (...args: Parameters<AppContextType['recordShareAction']>) =>
        latestActionsRef.current.recordShareAction(...args),
      recordFriendEncouragement: (...args: Parameters<AppContextType['recordFriendEncouragement']>) =>
        latestActionsRef.current.recordFriendEncouragement(...args),
      recordReceivedFriendEncouragement: (
        ...args: Parameters<AppContextType['recordReceivedFriendEncouragement']>
      ) => latestActionsRef.current.recordReceivedFriendEncouragement(...args),
      consumeRepairCardForGift: (...args: Parameters<AppContextType['consumeRepairCardForGift']>) =>
        latestActionsRef.current.consumeRepairCardForGift(...args),
      receiveRepairCardGifts: (...args: Parameters<AppContextType['receiveRepairCardGifts']>) =>
        latestActionsRef.current.receiveRepairCardGifts(...args),
      openProStore: (...args: Parameters<AppContextType['openProStore']>) =>
        latestActionsRef.current.openProStore(...args),
      closeProStore: (...args: Parameters<AppContextType['closeProStore']>) =>
        latestActionsRef.current.closeProStore(...args),
      dismissTeaThankYou: (...args: Parameters<AppContextType['dismissTeaThankYou']>) =>
        latestActionsRef.current.dismissTeaThankYou(...args),
      refreshProEntitlements: (...args: Parameters<AppContextType['refreshProEntitlements']>) =>
        latestActionsRef.current.refreshProEntitlements(...args),
      purchaseProProduct: (...args: Parameters<AppContextType['purchaseProProduct']>) =>
        latestActionsRef.current.purchaseProProduct(...args),
      restoreProPurchases: (...args: Parameters<AppContextType['restoreProPurchases']>) =>
        latestActionsRef.current.restoreProPurchases(...args),
      recordPausePassUsage: (...args: Parameters<AppContextType['recordPausePassUsage']>) =>
        latestActionsRef.current.recordPausePassUsage(...args),
    }),
    []
  );

  const contextValue = useMemo<AppContextType>(
    () => ({
      colors,
      isDarkMode,
      settings,
      language,
      t,
      checkInRecords,
      todayCheckIn,
      hasCheckedToday,
      mealRecords,
      todayMeals,
      todayCalories,
      weightRecords,
      waterRecords,
      todayWater,
      stats,
      healthSync,
      practiceRecords,
      activeFasting,
      fastingSessions,
      wellnessRecords,
      todayWellness,
      cravingEvents,
      hungerRescueCount,
      vitalityRecords,
      vitalityStats,
      stillMindState,
      stillMindProgress,
      healthMetrics,
      scriptureListeningStats,
      cloudSyncStatus,
      onboardingRerunNonce,
      retentionState,
      dailyTasks,
      dailyRating,
      growthProfile,
      weeklySummary,
      milestoneRewards,
      proState,
      isBillingEnabled,
      subscriptionTier,
      isLiteUnlocked,
      isProUnlocked,
      proProducts,
      proStoreVisible,
      proStoreHint,
      proStorePreferredTier,
      proBusy,
      teaThankYouProductId,
      canActivatePausePassThisMonth,
      isLoading,
      ...stableActions,
    }),
    [
      colors,
      isDarkMode,
      settings,
      language,
      t,
      checkInRecords,
      todayCheckIn,
      hasCheckedToday,
      mealRecords,
      todayMeals,
      todayCalories,
      weightRecords,
      waterRecords,
      todayWater,
      stats,
      healthSync,
      practiceRecords,
      activeFasting,
      fastingSessions,
      wellnessRecords,
      todayWellness,
      cravingEvents,
      hungerRescueCount,
      vitalityRecords,
      vitalityStats,
      stillMindState,
      stillMindProgress,
      healthMetrics,
      scriptureListeningStats,
      cloudSyncStatus,
      onboardingRerunNonce,
      retentionState,
      dailyTasks,
      dailyRating,
      growthProfile,
      weeklySummary,
      milestoneRewards,
      proState,
      isBillingEnabled,
      subscriptionTier,
      isLiteUnlocked,
      isProUnlocked,
      proProducts,
      proStoreVisible,
      proStoreHint,
      proStorePreferredTier,
      proBusy,
      teaThankYouProductId,
      canActivatePausePassThisMonth,
      isLoading,
      stableActions,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
