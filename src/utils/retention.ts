import type {
  ActiveFastingState,
  DailyCheckIn,
  DailyRating,
  DailyTask,
  FastingSession,
  GrowthBadge,
  GrowthProfile,
  MealRecord,
  PracticeRecord,
  RetentionMilestone,
  RetentionState,
  UserSettings,
  UserStats,
  WaterRecord,
  WeeklySummary,
} from '../types';

import {
  addLocalDays,
  getLocalDateString,
  getLocalWeekKey,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
} from './date';
import { tx } from '../i18n/uiPhrasebook';

export const DEFAULT_RETENTION_STATE: RetentionState = {
  totalEnergy: 0,
  repairCards: 1,
  claimedDailyRewards: {},
  claimedMilestones: [],
  shareDates: {},
  weeklyShareDates: {},
  friendEncouragementsSent: {},
  friendEncouragementsReceived: [],
};

const clamp = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
const safePos = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

export const getDateString = (date = new Date()): string => getLocalDateString(date);

export const addDays = (dateString: string, days: number): string => addLocalDays(dateString, days);

export const getWeekKey = (dateString = getDateString()): string => getLocalWeekKey(dateString);

const isPlainRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v && typeof v === 'object' && !Array.isArray(v));

export const normalizeRetentionState = (state?: Partial<RetentionState> | null): RetentionState => {
  const rawClaimed = state?.claimedDailyRewards;
  const rawShareDates = state?.shareDates;
  const rawWeeklyShareDates = state?.weeklyShareDates;
  const rawFriendEncouragements = state?.friendEncouragementsSent;
  return {
    ...DEFAULT_RETENTION_STATE,
    ...state,
    totalEnergy:
      typeof state?.totalEnergy === 'number' && Number.isFinite(state.totalEnergy)
        ? Math.max(0, state.totalEnergy)
        : DEFAULT_RETENTION_STATE.totalEnergy,
    repairCards:
      typeof state?.repairCards === 'number' && Number.isFinite(state.repairCards)
        ? Math.max(0, Math.floor(state.repairCards))
        : DEFAULT_RETENTION_STATE.repairCards,
    claimedDailyRewards: isPlainRecord(rawClaimed) ? rawClaimed : {},
    claimedMilestones: Array.isArray(state?.claimedMilestones) ? state.claimedMilestones : [],
    shareDates: isPlainRecord(rawShareDates) ? rawShareDates : {},
    weeklyShareDates: isPlainRecord(rawWeeklyShareDates) ? rawWeeklyShareDates : {},
    friendEncouragementsSent: isPlainRecord(rawFriendEncouragements) ? rawFriendEncouragements : {},
    friendEncouragementsReceived: Array.isArray(state?.friendEncouragementsReceived)
      ? state.friendEncouragementsReceived
      : [],
  };
};

const isHant = (language: UserSettings['language'] | string) => isTraditionalChineseLanguage(language);
const isZh = (language: UserSettings['language'] | string) => isChineseLanguage(language);

type RetentionExtendedLocale =
  | 'ja'
  | 'ko'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'ru'
  | 'ar'
  | 'hi'
  | 'th'
  | 'vi'
  | 'id';

function resolveRetentionExtendedLocale(language: unknown): string {
  const raw = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
  const base = raw.split('-')[0];
  return base === 'in' ? 'id' : base;
}

export const GROWTH_TITLES_I18N: Record<
  RetentionExtendedLocale,
  readonly [string, string, string, string, string, string, string, string, string, string]
> = {
  ja: ['はじまりの心', '道への入門', '戒をまもる', '澄んだ心', 'たゆまぬ精進', '揺るがぬ定力', '澄みわたる心', 'のびやかな自在', '調和の円融', '揺るがぬ不退'],
  ko: ['초심', '입문', '지계', '맑은 마음', '정진', '선정력', '명정', '자재', '원융', '불퇴'],
  fr: ['Débutant', 'Initié', 'Constant', 'Esprit clair', 'Assidu', 'Ancré', 'Rayonnant', 'Serein', 'Unifié', 'Inébranlable'],
  de: ['Anfänger', 'Lehrling', 'Standhaft', 'Klarer Geist', 'Fleißig', 'Verankert', 'Strahlend', 'Gelassen', 'Vereint', 'Unerschütterlich'],
  pt: ['Iniciante', 'Iniciado', 'Firme', 'Mente Clara', 'Diligente', 'Ancorado', 'Radiante', 'Sereno', 'Unificado', 'Inabalável'],
  it: ['Principiante', 'Iniziato', 'Saldo', 'Mente Limpida', 'Diligente', 'Radicato', 'Radioso', 'Sereno', 'Armonico', 'Incrollabile'],
  ru: ['Новичок', 'Ученик', 'Стойкий', 'Ясный ум', 'Усердный', 'Устойчивый', 'Сияющий', 'Безмятежный', 'Гармоничный', 'Непоколебимый'],
  ar: ['مبتدئ', 'مقبل', 'ثابت', 'صافي القلب', 'مجتهد', 'راسخ', 'مشرق', 'مطمئن', 'متناغم', 'لا يتزعزع'],
  hi: ['प्रारंभिक', 'प्रवेश', 'दृढ़', 'निर्मल मन', 'उद्यमी', 'स्थिर', 'दीप्त', 'प्रशांत', 'एकरस', 'अटल'],
  th: ['ผู้เริ่มต้น', 'เข้าสู่แนวทาง', 'มั่นคง', 'ใจกระจ่าง', 'พากเพียร', 'ตั้งมั่น', 'ผ่องแผ้ว', 'อิสระสงบ', 'กลมกลืน', 'ไม่หวั่นไหว'],
  vi: ['Sơ tâm', 'Nhập môn', 'Trì giới', 'Thanh tâm', 'Tinh tấn', 'Định lực', 'Minh tịnh', 'Tự tại', 'Viên dung', 'Bất thối'],
  id: ['Pemula', 'Perintis', 'Teguh', 'Hati Jernih', 'Tekun', 'Mantap', 'Benderang', 'Tenang', 'Selaras', 'Tak Tergoyahkan'],
};

const copy = (language: UserSettings['language'] | string) => {
  const hant = isHant(language);
  const zh = isZh(language);
  if (!zh && resolveRetentionExtendedLocale(language) === 'id') {
    return {
      checkinTitle: 'Selesaikan check-in puasa',
      checkinDesc: 'Jaga target utama harian dan beruntun Anda.',
      checkinAction: 'Check-in',
      waterTitle: 'Capai target air minum',
      waterDesc: 'Tetap terhidrasi dengan baik pada hari makan ringan.',
      waterAction: 'Tambah air',
      mealTitle: 'Catat makanan',
      mealDesc: 'Catat sarapan atau makan siang untuk kesadaran lebih baik.',
      mealAction: 'Catat makan',
      meditationTitle: 'Latih 3 menit berkesadaran',
      meditationDesc: 'Meditasi, berdiri tenang, melafal, atau mendengarkan dihitung.',
      meditationAction: 'Berlatih',
      fastingTitle: 'Mulai sesi puasa',
      fastingDesc: 'Sesi singkat membantu menjaga ritme harian.',
      fastingAction: 'Mulai',
      shareTitle: 'Bagikan kartu hari ini',
      shareDesc: 'Ubah kemajuan menjadi komitmen yang nyata.',
      shareAction: 'Bagikan',
      friendTitle: 'Semangati seorang teman',
      friendDesc: 'Dorongan kecil membantu kedua pihak tetap konsisten.',
      friendAction: 'Semangati',
      reward: 'energi',
    };
  }
  return {
    checkinTitle: hant ? '完成過午不食打卡' : zh ? '完成过午不食打卡' : tx(language, 'Complete fasting check-in'),
    checkinDesc: hant ? '守住今天的主線目標，連續天數會被保護。' : zh ? '守住今天的主线目标，连续天数会被保护。' : tx(language, 'Protect the main daily goal and your streak.'),
    checkinAction: hant ? '去打卡' : zh ? '去打卡' : tx(language, 'Check in'),
    waterTitle: hant ? '飲水達標' : zh ? '饮水达标' : tx(language, 'Reach water goal'),
    waterDesc: hant ? '少食日更要補足水分，目標按你的設定計算。' : zh ? '少食日更要补足水分，目标按你的设置计算。' : tx(language, 'Hydrate well on light-eating days.'),
    waterAction: hant ? '加飲水' : zh ? '加饮水' : tx(language, 'Add water'),
    mealTitle: hant ? '記錄飲食' : zh ? '记录饮食' : tx(language, 'Log food'),
    mealDesc: hant ? '記錄早餐或午餐，減少晚間憑感覺補記。' : zh ? '记录早餐或午餐，减少晚间凭感觉补记。' : tx(language, 'Log breakfast or lunch for better awareness.'),
    mealAction: hant ? '記一餐' : zh ? '记一餐' : tx(language, 'Log meal'),
    meditationTitle: hant ? '靜心修行 3 分鐘' : zh ? '静心修行 3 分钟' : tx(language, 'Practice 3 mindful minutes'),
    meditationDesc: hant ? '打坐、站樁、誦經或聽經任一項都算。' : zh ? '打坐、站桩、诵经或听经任一项都算。' : tx(language, 'Meditation, standing, chanting, or listening counts.'),
    meditationAction: hant ? '去修行' : zh ? '去修行' : tx(language, 'Practice'),
    fastingTitle: hant ? '開啟一次禁食' : zh ? '开启一次禁食' : tx(language, 'Start a fasting session'),
    fastingDesc: hant ? '短禁食也能形成節奏，開始即計入今日目標。' : zh ? '短禁食也能形成节奏，开始即计入今日目标。' : tx(language, 'A short session helps keep the rhythm.'),
    fastingAction: hant ? '開始禁食' : zh ? '开始禁食' : tx(language, 'Start'),
    shareTitle: hant ? '分享今日卡片' : zh ? '分享今日卡片' : tx(language, 'Share today card'),
    shareDesc: hant ? '把完成感外化，給自己一個公開承諾。' : zh ? '把完成感外化，给自己一个公开承诺。' : tx(language, 'Turn progress into a visible commitment.'),
    shareAction: hant ? '去分享' : zh ? '去分享' : tx(language, 'Share'),
    friendTitle: hant ? '鼓勵一位好友' : zh ? '鼓励一位好友' : tx(language, 'Encourage a friend'),
    friendDesc: hant ? '輕量互動能把單人打卡變成互相提醒。' : zh ? '轻量互动能把单人打卡变成互相提醒。' : tx(language, 'Small social nudges help both sides return.'),
    friendAction: hant ? '去鼓勵' : zh ? '去鼓励' : tx(language, 'Encourage'),
    reward: zh ? '修行力' : tx(language, 'energy'),
  };
};

interface DailyTaskInput {
  date: string;
  language: UserSettings['language'] | string;
  settings: UserSettings;
  checkInRecords: DailyCheckIn[];
  mealRecords: MealRecord[];
  waterRecords: WaterRecord[];
  practiceRecords: PracticeRecord[];
  fastingSessions: FastingSession[];
  activeFasting: ActiveFastingState | null;
  retentionState: RetentionState;
}

export const buildDailyTasks = ({
  date,
  language,
  settings,
  checkInRecords,
  mealRecords,
  waterRecords,
  practiceRecords,
  fastingSessions,
  activeFasting,
  retentionState,
}: DailyTaskInput): DailyTask[] => {
  const c = copy(language);
  const today = getDateString();
  const safeCheckIns = Array.isArray(checkInRecords) ? checkInRecords : [];
  const safeWater = Array.isArray(waterRecords) ? waterRecords : [];
  const safeMeals = Array.isArray(mealRecords) ? mealRecords : [];
  const safePractices = Array.isArray(practiceRecords) ? practiceRecords : [];
  const safeSessions = Array.isArray(fastingSessions) ? fastingSessions : [];
  const hasCompletedCheckIn = safeCheckIns.some((r) => Boolean(r && r.date === date && r.completed));
  const waterMl = safeWater
    .filter((r) => r && r.date === date)
    .reduce((sum, item) => sum + safePos(item.amount), 0);
  const waterGoal = safePos(settings?.dailyWaterGoal) || 2000;
  const mealCount = safeMeals.filter((r) => r && r.date === date).length;
  const dayPractices = safePractices.filter((r) => r && r.date === date);
  const practiceMinutes = dayPractices.reduce((sum, item) => sum + safePos(item.duration), 0);
  const hasPractice = dayPractices.length > 0 || practiceMinutes >= 3;
  const dateSessions = safeSessions.filter((session) => session && session.date === date);
  const hasFastingSession = dateSessions.some((session) => session.status === 'active' || session.status === 'completed');
  const activeFastingProgress =
    date === today &&
    activeFasting &&
    Number.isFinite(activeFasting.startTime) &&
    Number.isFinite(activeFasting.endTime)
      ? clamp((Date.now() - activeFasting.startTime) / Math.max(activeFasting.endTime - activeFasting.startTime, 1), 0, 1)
      : 0;
  const shareCount =
    retentionState?.shareDates && Object.prototype.hasOwnProperty.call(retentionState.shareDates, date)
      ? safePos(retentionState.shareDates[date])
      : 0;
  const encouragedList =
    retentionState?.friendEncouragementsSent &&
    Object.prototype.hasOwnProperty.call(retentionState.friendEncouragementsSent, date)
      ? retentionState.friendEncouragementsSent[date]
      : undefined;
  const encouragedCount = Array.isArray(encouragedList) ? encouragedList.length : 0;

  return [
    {
      id: 'checkin',
      title: c.checkinTitle,
      description: c.checkinDesc,
      icon: '🔥',
      weight: 35,
      completed: hasCompletedCheckIn,
      progress: hasCompletedCheckIn ? 1 : 0,
      goal: 1,
      actionLabel: c.checkinAction,
      target: 'Home',
      rewardText: `+35 ${c.reward}`,
    },
    {
      id: 'water',
      title: c.waterTitle,
      description: c.waterDesc,
      icon: '💧',
      weight: 15,
      completed: waterMl >= waterGoal,
      progress: waterMl,
      goal: waterGoal,
      actionLabel: c.waterAction,
      target: 'Home',
      rewardText: `+15 ${c.reward}`,
    },
    {
      id: 'meal',
      title: c.mealTitle,
      description: c.mealDesc,
      icon: '🍚',
      weight: 10,
      completed: mealCount > 0,
      progress: mealCount,
      goal: 1,
      actionLabel: c.mealAction,
      target: 'Meals',
      rewardText: `+10 ${c.reward}`,
    },
    {
      id: 'meditation',
      title: c.meditationTitle,
      description: c.meditationDesc,
      icon: '🧘',
      weight: 15,
      completed: hasPractice,
      progress: Math.max(practiceMinutes, hasPractice ? 3 : 0),
      goal: 3,
      actionLabel: c.meditationAction,
      target: 'Meditation',
      rewardText: `+15 ${c.reward}`,
    },
    {
      id: 'fasting',
      title: c.fastingTitle,
      description: c.fastingDesc,
      icon: '⏰',
      weight: 15,
      completed: hasFastingSession || Boolean(date === today && activeFasting),
      progress: hasFastingSession ? 1 : activeFastingProgress,
      goal: 1,
      actionLabel: c.fastingAction,
      target: 'Fasting',
      rewardText: `+15 ${c.reward}`,
    },
    {
      id: 'share',
      title: c.shareTitle,
      description: c.shareDesc,
      icon: '📣',
      weight: 5,
      completed: shareCount > 0,
      progress: shareCount,
      goal: 1,
      actionLabel: c.shareAction,
      target: 'Share',
      rewardText: `+5 ${c.reward}`,
    },
    {
      id: 'friendEncourage',
      title: c.friendTitle,
      description: c.friendDesc,
      icon: '🤝',
      weight: 5,
      completed: encouragedCount > 0,
      progress: encouragedCount,
      goal: 1,
      actionLabel: c.friendAction,
      target: 'Friends',
      rewardText: `+5 ${c.reward}`,
    },
  ];
};

export const calculateDailyRating = (tasks: DailyTask[], date = getDateString()): DailyRating => {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const totalWeight = safeTasks.reduce((sum, task) => sum + safePos(task?.weight), 0);
  const completedWeight = safeTasks.reduce((sum, task) => {
    const w = safePos(task?.weight);
    const goal = safePos(task?.goal);
    const prog = safePos(task?.progress);
    const ratio = goal > 0 ? clamp(prog / goal, 0, 1) : 0;
    return sum + w * ratio;
  }, 0);
  const progress = totalWeight > 0 ? clamp(completedWeight / totalWeight, 0, 1) : 0;
  const stars = completedWeight <= 0 ? 0 : Math.min(5, Math.max(1, 1 + Math.floor(progress * 4)));

  return {
    date,
    stars,
    completedWeight: Math.round(completedWeight),
    totalWeight,
    completedCount: safeTasks.filter((task) => Boolean(task?.completed)).length,
    taskCount: safeTasks.length,
    progress,
  };
};

export const buildWeeklySummary = (input: Omit<DailyTaskInput, 'date'> & { endDate?: string }): WeeklySummary => {
  const endDate = typeof input.endDate === 'string' && isValidDateString(input.endDate) ? input.endDate : getDateString();
  const dates = Array.from({ length: 7 }, (_, index) => addDays(endDate, index - 6));
  const dateSet = new Set(dates);
  const safeCheckIns = Array.isArray(input.checkInRecords) ? input.checkInRecords : [];
  const safePractices = Array.isArray(input.practiceRecords) ? input.practiceRecords : [];
  const safeWater = Array.isArray(input.waterRecords) ? input.waterRecords : [];
  const safeMeals = Array.isArray(input.mealRecords) ? input.mealRecords : [];
  const safeSessions = Array.isArray(input.fastingSessions) ? input.fastingSessions : [];
  const ratings = dates.map((date) =>
    calculateDailyRating(buildDailyTasks({ ...input, date }), date)
  );

  const checkInDays = new Set(
    safeCheckIns.filter((r) => r && dateSet.has(r.date) && r.completed).map((r) => r.date),
  ).size;
  const fastingDays = checkInDays;
  const meditationMinutes = safePractices
    .filter((r) => r && dateSet.has(r.date))
    .reduce((sum, item) => sum + safePos(item.duration), 0);
  const waterMap = new Map<string, number>();
  for (const r of safeWater) {
    if (r && dateSet.has(r.date)) {
      waterMap.set(r.date, (waterMap.get(r.date) || 0) + safePos(r.amount));
    }
  }
  const waterByDate = dates.map((date) => waterMap.get(date) || 0);
  const waterMl = waterByDate.reduce((sum, amount) => sum + amount, 0);
  const waterGoal = safePos(input.settings?.dailyWaterGoal) || 2000;
  const waterGoalDays = waterByDate.filter((amount) => amount >= waterGoal).length;
  const mealRecordDays = new Set(safeMeals.filter((r) => r && dateSet.has(r.date)).map((r) => r.date)).size;
  const fastingSessions = safeSessions.filter((session) => session && dateSet.has(session.date) && session.status === 'completed').length;
  const perfectDays = ratings.filter((rating) => rating.stars >= 5).length;
  const averageStars = ratings.length > 0
    ? Math.round((ratings.reduce((sum, rating) => sum + rating.stars, 0) / ratings.length) * 10) / 10
    : 0;
  const best = ratings.reduce<DailyRating | null>((current, rating) => {
    if (
      !current ||
      rating.stars > current.stars ||
      (rating.stars === current.stars && rating.progress > current.progress)
    ) {
      return rating;
    }
    return current;
  }, null);

  return {
    weekKey: getWeekKey(endDate),
    startDate: dates[0],
    endDate,
    checkInDays,
    fastingDays,
    meditationMinutes,
    waterMl,
    waterGoalDays,
    mealRecordDays,
    fastingSessions,
    perfectDays,
    averageStars,
    completionRate:
      ratings.length > 0
        ? Math.round((ratings.reduce((sum, rating) => sum + rating.progress, 0) / ratings.length) * 100)
        : 0,
    bestDay: best?.date,
  };
};

const growthTitles = ['初心', '入门', '持戒', '清心', '精进', '定力', '明净', '自在', '圆融', '不退'];
const growthTitlesHant = ['初心', '入門', '持戒', '清心', '精進', '定力', '明淨', '自在', '圓融', '不退'];
const growthTitlesEn = ['Beginner', 'Initiate', 'Steadfast', 'Clear', 'Diligent', 'Anchored', 'Radiant', 'Serene', 'Unified', 'Unshakable'];
const growthTitlesEs = ['Inicio', 'Aprendiz', 'Firme', 'Claro', 'Constante', 'Sereno', 'Radiante', 'Pleno', 'Armonioso', 'Invicto'];
const growthThresholds = [0, 80, 220, 500, 900, 1500, 2400, 3600, 5200, 7500];

export const buildGrowthProfile = (
  stats: UserStats,
  retentionState: RetentionState,
  weeklySummary: WeeklySummary,
  language: UserSettings['language'] | string,
): GrowthProfile => {
  const lifetimeEnergy = Math.round(
    safePos(retentionState?.totalEnergy) +
      safePos(stats?.completedDays) * 10 +
      safePos(stats?.totalMeditationMinutes) * 0.4 +
      safePos(stats?.totalStandingMeditationMinutes) * 0.3 +
      safePos(stats?.totalSingleFastingSessions) * 12 +
      safePos(stats?.totalMerit) * 0.2
  );
  let level = 1;
  for (let index = 0; index < growthThresholds.length; index += 1) {
    if (lifetimeEnergy >= growthThresholds[index]) {
      level = index + 1;
    }
  }
  const currentThreshold = growthThresholds[level - 1] || 0;
  const nextLevelEnergy = growthThresholds[level] || growthThresholds[growthThresholds.length - 1];
  const progressToNextLevel =
    nextLevelEnergy > currentThreshold
      ? clamp((lifetimeEnergy - currentThreshold) / (nextLevelEnergy - currentThreshold), 0, 1)
      : 1;
  const hant = isHant(language);
  const zh = isZh(language);
  const extLocale = resolveRetentionExtendedLocale(language);
  const isId = !zh && extLocale === 'id';
  const sentCount = Object.values(retentionState?.friendEncouragementsSent || {}).reduce(
    (sum, users) => sum + (Array.isArray(users) ? users.length : 0),
    0,
  );
  const safeLongestStreak = safePos(stats?.longestStreak);
  const safeMindMinutes =
    safePos(stats?.totalMeditationMinutes) + safePos(stats?.totalStandingMeditationMinutes);
  const safeWaterGoalDays = safePos(weeklySummary?.waterGoalDays);

  const badges: GrowthBadge[] = [
    {
      id: 'streak7',
      title: hant ? '七日火苗' : zh ? '七日火苗' : isId ? 'Nyala 7 hari' : tx(language, '7-day flame'),
      description: hant ? '連續完成 7 天過午不食。' : zh ? '连续完成 7 天过午不食。' : isId ? 'Selesaikan beruntun puasa 7 hari.' : tx(language, 'Complete a 7-day fasting streak.'),
      icon: '🔥',
      unlocked: safeLongestStreak >= 7,
      progress: Math.min(safeLongestStreak, 7),
      goal: 7,
    },
    {
      id: 'streak30',
      title: hant ? '月度不退' : zh ? '月度不退' : isId ? 'Disiplin 30 hari' : tx(language, '30-day discipline'),
      description: hant ? '最長連續達到 30 天。' : zh ? '最长连续达到 30 天。' : isId ? 'Capai beruntun 30 hari.' : tx(language, 'Reach a 30-day streak.'),
      icon: '🏆',
      unlocked: safeLongestStreak >= 30,
      progress: Math.min(safeLongestStreak, 30),
      goal: 30,
    },
    {
      id: 'meditation120',
      title: hant ? '靜心兩小時' : zh ? '静心两小时' : isId ? '120 menit tenang' : tx(language, '120 mindful minutes'),
      description: hant ? '累計打坐或站樁 120 分鐘。' : zh ? '累计打坐或站桩 120 分钟。' : isId ? 'Berlatih total 120 menit.' : tx(language, 'Practice 120 total minutes.'),
      icon: '🧘',
      unlocked: safeMindMinutes >= 120,
      progress: Math.min(safeMindMinutes, 120),
      goal: 120,
    },
    {
      id: 'water7',
      title: hant ? '清水七日' : zh ? '清水七日' : isId ? 'Pekan terhidrasi' : tx(language, 'Hydrated week'),
      description: hant ? '近 7 天有 7 天飲水達標。' : zh ? '近 7 天有 7 天饮水达标。' : isId ? 'Capai target air minum selama 7 hari.' : tx(language, 'Reach the water goal for 7 days.'),
      icon: '💧',
      unlocked: safeWaterGoalDays >= 7,
      progress: Math.min(safeWaterGoalDays, 7),
      goal: 7,
    },
    {
      id: 'social3',
      title: hant ? '互相提醒' : zh ? '互相提醒' : isId ? 'Dorongan teman' : tx(language, 'Social nudge'),
      description: hant ? '累計鼓勵好友 3 次。' : zh ? '累计鼓励好友 3 次。' : isId ? 'Semangati teman sebanyak 3 kali.' : tx(language, 'Encourage friends 3 times.'),
      icon: '🤝',
      unlocked: sentCount >= 3,
      progress: Math.min(sentCount, 3),
      goal: 3,
    },
  ];

  const titleIdx = Math.min(level - 1, growthTitles.length - 1);
  const resolvedTitle = hant
    ? growthTitlesHant[titleIdx]
    : zh
    ? growthTitles[titleIdx]
    : isSpanishLanguage(language)
    ? growthTitlesEs[titleIdx]
    : Object.prototype.hasOwnProperty.call(GROWTH_TITLES_I18N, extLocale)
    ? GROWTH_TITLES_I18N[extLocale as RetentionExtendedLocale][titleIdx]
    : growthTitlesEn[titleIdx];
  return {
    level,
    title: resolvedTitle,
    lifetimeEnergy,
    availableEnergy: safePos(retentionState?.totalEnergy),
    nextLevelEnergy,
    progressToNextLevel,
    badges,
  };
};

export const buildMilestoneRewards = (
  stats: UserStats,
  weeklySummary: WeeklySummary,
  retentionState: RetentionState,
  language: UserSettings['language'] | string,
): RetentionMilestone[] => {
  const hant = isHant(language);
  const zh = isZh(language);
  const isId = !zh && resolveRetentionExtendedLocale(language) === 'id';
  const claimed = new Set(Array.isArray(retentionState?.claimedMilestones) ? retentionState.claimedMilestones : []);
  const safeLongestStreak = safePos(stats?.longestStreak);
  const safeMindMinutes =
    safePos(stats?.totalMeditationMinutes) + safePos(stats?.totalStandingMeditationMinutes);
  const safePerfectDays = safePos(weeklySummary?.perfectDays);
  const make = (
    id: string,
    title: string,
    description: string,
    icon: string,
    progress: number,
    goal: number,
    rewardEnergy: number,
    rewardRepairCards: number,
  ): RetentionMilestone => {
    const safeProgress = safePos(progress);
    return {
      id,
      title,
      description,
      icon,
      progress: Math.min(safeProgress, goal),
      goal,
      reached: safeProgress >= goal,
      claimed: claimed.has(id),
      rewardEnergy,
      rewardRepairCards,
    };
  };

  return [
    make(
      'streak_3',
      hant ? '三日成勢' : zh ? '三日成势' : isId ? 'Ritme 3 hari' : tx(language, '3-day rhythm'),
      hant ? '連續 3 天完成過午不食。' : zh ? '连续 3 天完成过午不食。' : isId ? 'Selesaikan beruntun puasa 3 hari.' : tx(language, 'Complete a 3-day fasting streak.'),
      '✨',
      safeLongestStreak,
      3,
      30,
      1,
    ),
    make(
      'streak_7',
      hant ? '七日穩住' : zh ? '七日稳住' : isId ? 'Mantap 7 hari' : tx(language, '7-day steady'),
      hant ? '連續 7 天完成過午不食。' : zh ? '连续 7 天完成过午不食。' : isId ? 'Selesaikan beruntun 7 hari.' : tx(language, 'Complete a 7-day streak.'),
      '🔥',
      safeLongestStreak,
      7,
      80,
      1,
    ),
    make(
      'streak_14',
      hant ? '雙週清醒' : zh ? '双周清醒' : isId ? 'Jernih 14 hari' : tx(language, '14-day clarity'),
      hant ? '連續 14 天完成過午不食。' : zh ? '连续 14 天完成过午不食。' : isId ? 'Selesaikan beruntun 14 hari.' : tx(language, 'Complete a 14-day streak.'),
      '🌿',
      safeLongestStreak,
      14,
      140,
      1,
    ),
    make(
      'streak_30',
      hant ? '月度不退' : zh ? '月度不退' : isId ? 'Disiplin 30 hari' : tx(language, '30-day discipline'),
      hant ? '連續 30 天完成過午不食。' : zh ? '连续 30 天完成过午不食。' : isId ? 'Selesaikan beruntun 30 hari.' : tx(language, 'Complete a 30-day streak.'),
      '🏆',
      safeLongestStreak,
      30,
      360,
      2,
    ),
    make(
      'meditation_120',
      hant ? '靜心兩小時' : zh ? '静心两小时' : isId ? '120 menit tenang' : tx(language, '120 mindful minutes'),
      hant ? '累計打坐和站樁達到 120 分鐘。' : zh ? '累计打坐和站桩达到 120 分钟。' : isId ? 'Capai 120 menit latihan berkesadaran.' : tx(language, 'Reach 120 mindful practice minutes.'),
      '🧘',
      safeMindMinutes,
      120,
      120,
      0,
    ),
    make(
      'weekly_5star_5',
      hant ? '五星週節奏' : zh ? '五星周节奏' : isId ? 'Pekan lima bintang' : tx(language, 'Five-star week'),
      hant ? '近 7 天拿到 5 個滿星日。' : zh ? '近 7 天拿到 5 个满星日。' : isId ? 'Raih lima hari sempurna dalam sepekan terakhir.' : tx(language, 'Earn five perfect days in the last week.'),
      '⭐',
      safePerfectDays,
      5,
      160,
      1,
    ),
  ];
};

export const canRepairYesterday = (checkInRecords: DailyCheckIn[]): { canRepair: boolean; date: string } => {
  const date = addDays(getDateString(), -1);
  const safeCheckIns = Array.isArray(checkInRecords) ? checkInRecords : [];
  const hasCompleted = safeCheckIns.some((item) => Boolean(item && item.date === date && item.completed));
  return { canRepair: !hasCompleted, date };
};

export const countPerfectRewardDays = (retentionState: RetentionState): number =>
  isPlainRecord(retentionState?.claimedDailyRewards)
    ? Object.values(retentionState.claimedDailyRewards).filter(
        (stars) => typeof stars === 'number' && Number.isFinite(stars) && stars >= 5
      ).length
    : 0;
