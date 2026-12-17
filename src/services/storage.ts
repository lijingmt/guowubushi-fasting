import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  UserSettings,
  DailyCheckIn,
  MealRecord,
  WeightRecord,
  WaterRecord,
  HealthSyncStatus,
  PracticeRecord,
  FastingSession,
  ActiveFastingState,
  Friend,
  RetentionState,
  SacredSiteCheckIn,
  WellnessRecord,
  CravingEvent,
  BackupPayload,
} from '../types';
import type { VitalityResetRecord } from '../utils/vitalityReset';
import { DEFAULT_STILL_MIND_STATE, type StillMindState } from '../utils/stillMindChallenge';
import { DEFAULT_SETTINGS } from '../constants/achievements';
import { addLocalDays, diffLocalDays, getLocalDateString, isValidDateString } from '../utils/date';
import { normalizeRetentionState } from '../utils/retention';
import { serializeBackupPayload } from '../utils/backup';

const KEYS = {
  SETTINGS: '@guowu_settings',
  CHECKIN_RECORDS: '@guowu_checkin_records',
  MEAL_RECORDS: '@guowu_meal_records',
  WEIGHT_RECORDS: '@guowu_weight_records',
  WATER_RECORDS: '@guowu_water_records',
  HEALTH_SYNC: '@guowu_health_sync',
  PRACTICE_RECORDS: '@guowu_practice_records',
  LAST_WEIGHT: '@guowu_last_weight', // 上次选择的体重
  FASTING_SESSIONS: '@guowu_fasting_sessions', // 单次禁食记录
  ACTIVE_FASTING_STATE: '@guowu_active_fasting_state', // 当前活跃的禁食状态
  FASTING_DISCLAIMER_AGREED: '@guowu_fasting_disclaimer_agreed', // 禁食免责声明同意状态
  LAST_FASTING_DURATION: '@guowu_last_fasting_duration', // 上次选择的禁食时长
  USER_ID: '@guowu_user_id', // 持久化用户ID
  NICKNAME: '@guowu_nickname', // 用户昵称/法号
  FRIENDS_LIST: '@guowu_friends', // 好友列表
  RETENTION_STATE: '@guowu_retention_state', // 留存激励状态
  SACRED_SITE_CHECKINS: '@guowu_sacred_site_checkins', // 寺观地图打卡记录
  WELLNESS_RECORDS: '@guowu_wellness_records', // 身心体感与腰围记录
  CRAVING_EVENTS: '@guowu_craving_events', // 十二时辰欲念潮汐记录
  HUNGER_RESCUE_COUNT: '@guowu_hunger_rescue_count', // 抗饿急救成功次数
  VITALITY_RESETS: '@guowu_vitality_resets', // 晨起炼精化气 / 元气转化记录
  STILL_MIND_STATE: '@guowu_still_mind_state', // 连续7天一念不生免费核心功课
  SCRIPTURE_LISTENING_STATS: '@guowu_scripture_listening_stats_v1', // 经典听经覆盖(>=80%计1遍)与排行榜
};

function parseStoredArray<T = any>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? (parsed.filter((item) => Boolean(item) && typeof item === 'object' && !Array.isArray(item)) as T[])
      : [];
  } catch {
    return [];
  }
}

const FORBIDDEN_STORAGE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeRecordObject<T extends Record<string, any>>(raw: unknown): T {
  const safe = Object.create(null) as T;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return safe;
  }
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!FORBIDDEN_STORAGE_KEYS.has(k)) {
      (safe as Record<string, unknown>)[k] = v;
    }
  }
  return safe;
}

function mergeSafeSettings(raw: unknown): UserSettings {
  const merged: UserSettings = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return merged;
  }
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!FORBIDDEN_STORAGE_KEYS.has(k) && v !== undefined) {
      (merged as unknown as Record<string, unknown>)[k] = v;
    }
  }
  return merged;
}

const keyWriteChains = new Map<string, Promise<void>>();

function enqueueKeyWrite<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = keyWriteChains.get(key) ?? Promise.resolve();
  const task = prev.then(fn, fn);
  const tail = task.then(() => undefined, () => undefined);
  keyWriteChains.set(key, tail);
  void tail.finally(() => {
    if (keyWriteChains.get(key) === tail) {
      keyWriteChains.delete(key);
    }
  });
  return task;
}

// 设置相关
export const getSettings = async (): Promise<UserSettings> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.SETTINGS);
    let saved: Partial<UserSettings> | null = null;
    if (data) {
      const parsed = JSON.parse(data);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        saved = sanitizeRecordObject<Partial<UserSettings>>(parsed);
      }
    }

    // 合并默认设置，处理新增字段
    const merged: UserSettings = mergeSafeSettings(saved);

    // 仅当已有存档缺少 weightUnit 时兜底，避免覆盖首次启动的系统地区单位识别
    if (saved && !saved.weightUnit) {
      merged.weightUnit = merged.language === 'en' ? 'lb' : 'kg';
    }

    return merged;
  } catch (error) {
    if (__DEV__) console.error('Error getting settings:', error);
    return { ...DEFAULT_SETTINGS };
  }
};

export const saveSettings = async (settings: UserSettings): Promise<void> =>
  enqueueKeyWrite(KEYS.SETTINGS, async () => {
    try {
      await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    } catch (error) {
      if (__DEV__) console.error('Error saving settings:', error);
    }
  });

// 打卡记录相关
export const getCheckInRecords = async (): Promise<DailyCheckIn[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.CHECKIN_RECORDS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting checkin records:', error);
    return [];
  }
};

export const saveCheckInRecord = async (record: DailyCheckIn): Promise<void> =>
  enqueueKeyWrite(KEYS.CHECKIN_RECORDS, async () => {
    try {
      const records = await getCheckInRecords();
      const existingIndex = records.findIndex((r) => r.date === record.date);
      if (existingIndex >= 0) {
        records[existingIndex] = record;
      } else {
        records.push(record);
      }
      await AsyncStorage.setItem(KEYS.CHECKIN_RECORDS, JSON.stringify(records));
    } catch (error) {
      if (__DEV__) console.error('Error saving checkin record:', error);
    }
  });

export const getTodayCheckIn = async (): Promise<DailyCheckIn | null> => {
  try {
    const records = await getCheckInRecords();
    const today = getLocalDateString();
    return records.find((r) => r.date === today) || null;
  } catch (error) {
    if (__DEV__) console.error('Error getting today checkin:', error);
    return null;
  }
};

export const isTodayCheckedIn = async (): Promise<boolean> => {
  const todayRecord = await getTodayCheckIn();
  return todayRecord !== null;
};

// 饮食记录相关
export const getMealRecords = async (): Promise<MealRecord[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.MEAL_RECORDS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting meal records:', error);
    return [];
  }
};

export const saveMealRecord = async (record: MealRecord): Promise<void> =>
  enqueueKeyWrite(KEYS.MEAL_RECORDS, async () => {
    try {
      const records = await getMealRecords();
      const index = records.findIndex((r) => r.id === record.id);
      if (index >= 0) {
        records[index] = record;
      } else {
        records.push(record);
      }
      await AsyncStorage.setItem(KEYS.MEAL_RECORDS, JSON.stringify(records));
    } catch (error) {
      if (__DEV__) console.error('Error saving meal record:', error);
    }
  });

export const deleteMealRecord = async (id: string): Promise<void> =>
  enqueueKeyWrite(KEYS.MEAL_RECORDS, async () => {
    try {
      const records = await getMealRecords();
      const filtered = records.filter((r) => r.id !== id);
      await AsyncStorage.setItem(KEYS.MEAL_RECORDS, JSON.stringify(filtered));
    } catch (error) {
      if (__DEV__) console.error('Error deleting meal record:', error);
    }
  });

export const getTodayMeals = async (): Promise<MealRecord[]> => {
  try {
    const records = await getMealRecords();
    const today = getLocalDateString();
    return records.filter((r) => r.date === today);
  } catch (error) {
    if (__DEV__) console.error('Error getting today meals:', error);
    return [];
  }
};

export const getTodayCalories = async (): Promise<number> => {
  try {
    const meals = await getTodayMeals();
    return meals.reduce(
      (sum, meal) => sum + (Number.isFinite(meal.calories) && meal.calories > 0 ? meal.calories : 0),
      0
    );
  } catch (error) {
    if (__DEV__) console.error('Error getting today calories:', error);
    return 0;
  }
};

// 体重记录相关
export const getWeightRecords = async (): Promise<WeightRecord[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.WEIGHT_RECORDS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting weight records:', error);
    return [];
  }
};

export const saveWeightRecord = async (record: WeightRecord): Promise<void> =>
  enqueueKeyWrite(KEYS.WEIGHT_RECORDS, async () => {
    try {
      const records = await getWeightRecords();
      const index = records.findIndex((r) => r.id === record.id);
      if (index >= 0) {
        records[index] = record;
      } else {
        records.push(record);
      }
      // 按日期排序
      records.sort((a, b) =>
        typeof a.date === 'string' && typeof b.date === 'string'
          ? a.date.localeCompare(b.date)
          : String(a.date || '').localeCompare(String(b.date || ''))
      );
      await AsyncStorage.setItem(KEYS.WEIGHT_RECORDS, JSON.stringify(records));
    } catch (error) {
      if (__DEV__) console.error('Error saving weight record:', error);
    }
  });

export const deleteWeightRecord = async (id: string): Promise<void> =>
  enqueueKeyWrite(KEYS.WEIGHT_RECORDS, async () => {
    try {
      const records = await getWeightRecords();
      const filtered = records.filter((r) => r.id !== id);
      await AsyncStorage.setItem(KEYS.WEIGHT_RECORDS, JSON.stringify(filtered));
    } catch (error) {
      if (__DEV__) console.error('Error deleting weight record:', error);
    }
  });

// 饮水记录相关
export const getWaterRecords = async (): Promise<WaterRecord[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.WATER_RECORDS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting water records:', error);
    return [];
  }
};

export const saveWaterRecord = async (record: WaterRecord): Promise<void> =>
  enqueueKeyWrite(KEYS.WATER_RECORDS, async () => {
    try {
      const records = await getWaterRecords();
      const index = records.findIndex((r) => r.id === record.id);
      if (index >= 0) {
        records[index] = record;
      } else {
        records.push(record);
      }
      await AsyncStorage.setItem(KEYS.WATER_RECORDS, JSON.stringify(records));
    } catch (error) {
      if (__DEV__) console.error('Error saving water record:', error);
    }
  });

export const deleteWaterRecord = async (id: string): Promise<void> =>
  enqueueKeyWrite(KEYS.WATER_RECORDS, async () => {
    try {
      const records = await getWaterRecords();
      const filtered = records.filter((r) => r.id !== id);
      await AsyncStorage.setItem(KEYS.WATER_RECORDS, JSON.stringify(filtered));
    } catch (error) {
      if (__DEV__) console.error('Error deleting water record:', error);
    }
  });

export const deleteTodayWaterRecords = async (): Promise<void> =>
  enqueueKeyWrite(KEYS.WATER_RECORDS, async () => {
    try {
      const records = await getWaterRecords();
      const today = getLocalDateString();
      const filtered = records.filter((r) => r.date !== today);
      await AsyncStorage.setItem(KEYS.WATER_RECORDS, JSON.stringify(filtered));
    } catch (error) {
      if (__DEV__) console.error('Error deleting today water records:', error);
    }
  });

export const getTodayWaterIntake = async (): Promise<number> => {
  try {
    const records = await getWaterRecords();
    const today = getLocalDateString();
    return records
      .filter((r) => r.date === today)
      .reduce(
        (sum, record) => sum + (Number.isFinite(record.amount) && record.amount > 0 ? record.amount : 0),
        0
      );
  } catch (error) {
    if (__DEV__) console.error('Error getting today water intake:', error);
    return 0;
  }
};

// 健康同步状态相关
export const getHealthSyncStatus = async (): Promise<HealthSyncStatus> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.HEALTH_SYNC);
    if (!data) {
      return {
        healthKitEnabled: false,
        googleFitEnabled: false,
      };
    }
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        healthKitEnabled: false,
        googleFitEnabled: false,
      };
    }
    return parsed as HealthSyncStatus;
  } catch (error) {
    if (__DEV__) console.error('Error getting health sync status:', error);
    return {
      healthKitEnabled: false,
      googleFitEnabled: false,
    };
  }
};

export const saveHealthSyncStatus = async (status: HealthSyncStatus): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.HEALTH_SYNC, JSON.stringify(status));
  } catch (error) {
    if (__DEV__) console.error('Error saving health sync status:', error);
  }
};

// 修行记录相关
export const getPracticeRecords = async (): Promise<PracticeRecord[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.PRACTICE_RECORDS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting practice records:', error);
    return [];
  }
};

export const savePracticeRecord = async (record: PracticeRecord): Promise<void> =>
  enqueueKeyWrite(KEYS.PRACTICE_RECORDS, async () => {
    try {
      const records = await getPracticeRecords();
      const index = records.findIndex((r) => r.id === record.id);
      if (index >= 0) {
        records[index] = record;
      } else {
        records.push(record);
      }
      await AsyncStorage.setItem(KEYS.PRACTICE_RECORDS, JSON.stringify(records));
    } catch (error) {
      if (__DEV__) console.error('Error saving practice record:', error);
    }
  });

export const deletePracticeRecord = async (id: string): Promise<void> =>
  enqueueKeyWrite(KEYS.PRACTICE_RECORDS, async () => {
    try {
      const records = await getPracticeRecords();
      const filtered = records.filter((r) => r.id !== id);
      await AsyncStorage.setItem(KEYS.PRACTICE_RECORDS, JSON.stringify(filtered));
    } catch (error) {
      if (__DEV__) console.error('Error deleting practice record:', error);
    }
  });

export const deleteTodayPracticeRecords = async (): Promise<void> =>
  enqueueKeyWrite(KEYS.PRACTICE_RECORDS, async () => {
    try {
      const records = await getPracticeRecords();
      const today = getLocalDateString();
      const filtered = records.filter((r) => r.date !== today);
      await AsyncStorage.setItem(KEYS.PRACTICE_RECORDS, JSON.stringify(filtered));
    } catch (error) {
      if (__DEV__) console.error('Error deleting today practice records:', error);
    }
  });

export const getTodayPracticeRecords = async (): Promise<PracticeRecord[]> => {
  try {
    const records = await getPracticeRecords();
    const today = getLocalDateString();
    return records.filter((r) => r.date === today);
  } catch (error) {
    if (__DEV__) console.error('Error getting today practice records:', error);
    return [];
  }
};

// 上次选择的体重
export const getLastWeight = async (): Promise<number | null> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.LAST_WEIGHT);
    const parsed = data ? parseFloat(data) : Number.NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch (error) {
    if (__DEV__) console.error('Error getting last weight:', error);
    return null;
  }
};

export const saveLastWeight = async (weight: number): Promise<void> => {
  if (!Number.isFinite(weight) || weight <= 0) return;
  try {
    await AsyncStorage.setItem(KEYS.LAST_WEIGHT, weight.toString());
  } catch (error) {
    if (__DEV__) console.error('Error saving last weight:', error);
  }
};

// 清除所有数据
export const clearAllData = async (): Promise<void> => {
  try {
    const keys = [
      KEYS.SETTINGS,
      KEYS.CHECKIN_RECORDS,
      KEYS.MEAL_RECORDS,
      KEYS.WEIGHT_RECORDS,
      KEYS.WATER_RECORDS,
      KEYS.HEALTH_SYNC,
      KEYS.PRACTICE_RECORDS,
      KEYS.LAST_WEIGHT,
      KEYS.FASTING_SESSIONS,
      KEYS.ACTIVE_FASTING_STATE,
      KEYS.RETENTION_STATE,
      KEYS.SACRED_SITE_CHECKINS,
      KEYS.WELLNESS_RECORDS,
      KEYS.CRAVING_EVENTS,
      KEYS.HUNGER_RESCUE_COUNT,
      KEYS.VITALITY_RESETS,
      KEYS.STILL_MIND_STATE,
      KEYS.SCRIPTURE_LISTENING_STATS,
    ];
    for (const key of keys) {
      await AsyncStorage.removeItem(key);
    }
  } catch (error) {
    if (__DEV__) console.error('Error clearing data:', error);
  }
};

// ============ 单次禁食相关 ============

// 获取所有禁食会话记录
export const getFastingSessions = async (): Promise<FastingSession[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.FASTING_SESSIONS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting fasting sessions:', error);
    return [];
  }
};

// 保存禁食会话记录
export const saveFastingSession = async (session: FastingSession): Promise<void> =>
  enqueueKeyWrite(KEYS.FASTING_SESSIONS, async () => {
    try {
      const sessions = await getFastingSessions();
      const existingIndex = sessions.findIndex((s) => s.id === session.id);
      if (existingIndex >= 0) {
        sessions[existingIndex] = session;
      } else {
        sessions.push(session);
      }
      // 按开始时间排序
      sessions.sort((a, b) =>
        (Number.isFinite(a.startTime) ? a.startTime : 0) - (Number.isFinite(b.startTime) ? b.startTime : 0)
      );
      await AsyncStorage.setItem(KEYS.FASTING_SESSIONS, JSON.stringify(sessions));
    } catch (error) {
      if (__DEV__) console.error('Error saving fasting session:', error);
    }
  });

// 获取今天的禁食会话记录
export const getTodayFastingSessions = async (): Promise<FastingSession[]> => {
  try {
    const sessions = await getFastingSessions();
    const today = getLocalDateString();
    return sessions.filter((s) => s.date === today);
  } catch (error) {
    if (__DEV__) console.error('Error getting today fasting sessions:', error);
    return [];
  }
};

// 获取活跃的禁食状态
export const getActiveFastingState = async (): Promise<ActiveFastingState | null> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.ACTIVE_FASTING_STATE);
    if (!data) return null;
    const parsed = JSON.parse(data);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      !Number.isFinite((parsed as ActiveFastingState).startTime) ||
      !Number.isFinite((parsed as ActiveFastingState).endTime)
    ) {
      await saveActiveFastingState(null);
      return null;
    }
    const state = parsed as ActiveFastingState;
    // 检查是否已过期
    if (state.endTime < Date.now()) {
      // 已过期，清除状态但不在这里更新会话状态（让AppContext处理）
      await saveActiveFastingState(null);
      return null;
    }
    return state;
  } catch (error) {
    if (__DEV__) console.error('Error getting active fasting state:', error);
    return null;
  }
};

// 保存活跃的禁食状态
export const saveActiveFastingState = async (state: ActiveFastingState | null): Promise<void> =>
  enqueueKeyWrite(KEYS.ACTIVE_FASTING_STATE, async () => {
    try {
      if (state) {
        await AsyncStorage.setItem(KEYS.ACTIVE_FASTING_STATE, JSON.stringify(state));
      } else {
        await AsyncStorage.removeItem(KEYS.ACTIVE_FASTING_STATE);
      }
    } catch (error) {
      if (__DEV__) console.error('Error saving active fasting state:', error);
    }
  });

// 更新禁食会话状态
export const updateFastingSessionStatus = async (
  id: string,
  status: FastingSession['status'],
  completedAt?: number
): Promise<void> =>
  enqueueKeyWrite(KEYS.FASTING_SESSIONS, async () => {
    try {
      const sessions = await getFastingSessions();
      const session = sessions.find((s) => s.id === id);
      if (session) {
        session.status = status;
        if (completedAt && Number.isFinite(completedAt)) {
          session.completedAt = completedAt;
          // 计算实际时长（分钟）
          if (Number.isFinite(session.startTime)) {
            session.actualDurationMinutes = Math.max(
              1,
              Math.round((completedAt - session.startTime) / 60000)
            );
          }
        }
        sessions.sort((a, b) =>
          (Number.isFinite(a.startTime) ? a.startTime : 0) - (Number.isFinite(b.startTime) ? b.startTime : 0)
        );
        await AsyncStorage.setItem(KEYS.FASTING_SESSIONS, JSON.stringify(sessions));
      }
    } catch (error) {
      if (__DEV__) console.error('Error updating fasting session status:', error);
    }
  });

// 计算禁食统计数据
export const calculateFastingStats = async (): Promise<{
  totalSessions: number;
  totalMinutes: number;
  currentStreak: number;
  longestStreak: number;
}> => {
  try {
    const sessions = await getFastingSessions();
    // 只计算已完成的会话
    const completedSessions = sessions.filter((s) => s.status === 'completed');

    // 总次数
    const totalSessions = completedSessions.length;

    // 总分钟数
    const totalMinutes = completedSessions.reduce((sum, s) => {
      const mins =
        typeof s.actualDurationMinutes === 'number' &&
        Number.isFinite(s.actualDurationMinutes) &&
        s.actualDurationMinutes > 0
          ? s.actualDurationMinutes
          : Number.isFinite(s.durationHours) && s.durationHours > 0
          ? s.durationHours * 60
          : 0;
      return sum + mins;
    }, 0);

    // 计算连续天数
    const today = getLocalDateString();
    const yesterday = addLocalDays(today, -1);
    const sessionDates = Array.from(
      new Set(
        completedSessions
          .map((s) => s.date)
          .filter((d): d is string => isValidDateString(d) && d <= today)
      )
    ).sort((a, b) => b.localeCompare(a)); // 降序

    let longestStreak = 0;
    let tempStreak = 0;
    for (let i = 0; i < sessionDates.length; i += 1) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const daysDiff = getDaysDifference(sessionDates[i], sessionDates[i - 1]);
        if (daysDiff === 1) {
          tempStreak += 1;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);

    let currentStreak = 0;
    if (sessionDates.length > 0 && (sessionDates[0] === today || sessionDates[0] === yesterday)) {
      currentStreak = 1;
      for (let i = 1; i < sessionDates.length; i += 1) {
        const daysDiff = getDaysDifference(sessionDates[i], sessionDates[i - 1]);
        if (daysDiff === 1) {
          currentStreak += 1;
        } else {
          break;
        }
      }
    }

    return {
      totalSessions,
      totalMinutes,
      currentStreak,
      longestStreak,
    };
  } catch (error) {
    if (__DEV__) console.error('Error calculating fasting stats:', error);
    return {
      totalSessions: 0,
      totalMinutes: 0,
      currentStreak: 0,
      longestStreak: 0,
    };
  }
};

// 辅助函数：获取昨天的日期
const getYesterdayDate = (): string => addLocalDays(getLocalDateString(), -1);

// 辅助函数：计算两个日期之间的天数差
const getDaysDifference = (date1: string, date2: string): number => diffLocalDays(date2, date1);

// 禁食免责声明相关
export const getFastingDisclaimerAgreed = async (): Promise<boolean> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.FASTING_DISCLAIMER_AGREED);
    return data === 'true';
  } catch (error) {
    if (__DEV__) console.error('Error getting disclaimer agreement:', error);
    return false;
  }
};

export const saveFastingDisclaimerAgreed = async (agreed: boolean): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.FASTING_DISCLAIMER_AGREED, agreed ? 'true' : 'false');
  } catch (error) {
    if (__DEV__) console.error('Error saving disclaimer agreement:', error);
  }
};

// 上次禁食时长相关
export const getLastFastingDuration = async (): Promise<number> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.LAST_FASTING_DURATION);
    const parsed = data ? parseInt(data, 10) : Number.NaN;
    return Number.isFinite(parsed) && parsed >= 1 && parsed <= 72 ? parsed : 8; // 默认8小时
  } catch (error) {
    if (__DEV__) console.error('Error getting last fasting duration:', error);
    return 8;
  }
};

export const saveLastFastingDuration = async (hours: number): Promise<void> => {
  if (!Number.isFinite(hours) || hours < 1 || hours > 72) return;
  try {
    await AsyncStorage.setItem(KEYS.LAST_FASTING_DURATION, hours.toString());
  } catch (error) {
    if (__DEV__) console.error('Error saving last fasting duration:', error);
  }
};

// ============ 留存激励相关 ============

export const getRetentionState = async (): Promise<RetentionState> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.RETENTION_STATE);
    return normalizeRetentionState(data ? JSON.parse(data) : null);
  } catch (error) {
    if (__DEV__) console.error('Error getting retention state:', error);
    return normalizeRetentionState(null);
  }
};

export const saveRetentionState = async (state: RetentionState): Promise<void> =>
  enqueueKeyWrite(KEYS.RETENTION_STATE, async () => {
    try {
      await AsyncStorage.setItem(KEYS.RETENTION_STATE, JSON.stringify(normalizeRetentionState(state)));
    } catch (error) {
      if (__DEV__) console.error('Error saving retention state:', error);
    }
  });

// ============ 寺观地图打卡相关 ============

export const getSacredSiteCheckIns = async (): Promise<SacredSiteCheckIn[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.SACRED_SITE_CHECKINS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting sacred site check-ins:', error);
    return [];
  }
};

export const saveSacredSiteCheckIn = async (record: SacredSiteCheckIn): Promise<SacredSiteCheckIn[]> =>
  enqueueKeyWrite(KEYS.SACRED_SITE_CHECKINS, async () => {
    try {
      const records = await getSacredSiteCheckIns();
      const existingIndex = records.findIndex((item) => item.siteId === record.siteId && item.date === record.date);
      const nextRecords = [...records];
      if (existingIndex >= 0) {
        nextRecords[existingIndex] = record;
      } else {
        nextRecords.unshift(record);
      }
      nextRecords.sort((a, b) =>
        (Number.isFinite(b.timestamp) ? b.timestamp : 0) - (Number.isFinite(a.timestamp) ? a.timestamp : 0)
      );
      await AsyncStorage.setItem(KEYS.SACRED_SITE_CHECKINS, JSON.stringify(nextRecords));
      return nextRecords;
    } catch (error) {
      if (__DEV__) console.error('Error saving sacred site check-in:', error);
      return getSacredSiteCheckIns();
    }
  });

// ============ 社交相关 ============

let inFlightUserIdPromise: Promise<string> | null = null;

// 获取或创建用户ID（首次生成UUID，之后保持不变）
export const getOrCreateUserId = async (): Promise<string> => {
  if (inFlightUserIdPromise) return inFlightUserIdPromise;
  inFlightUserIdPromise = (async () => {
    try {
      let id = await AsyncStorage.getItem(KEYS.USER_ID);
      if (!id) {
        id = Date.now().toString(36) + Math.random().toString(36).substring(2, 10);
        await AsyncStorage.setItem(KEYS.USER_ID, id);
      }
      return id;
    } catch (error) {
      if (__DEV__) console.error('Error getting user ID:', error);
      return Date.now().toString(36) + Math.random().toString(36).substring(2, 10);
    }
  })().finally(() => {
    inFlightUserIdPromise = null;
  });
  return inFlightUserIdPromise;
};

export const getUserId = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(KEYS.USER_ID);
  } catch (error) {
    if (__DEV__) console.error('Error getting user ID:', error);
    return null;
  }
};

// 昵称相关
export const getNickname = async (): Promise<string> => {
  try {
    return (await AsyncStorage.getItem(KEYS.NICKNAME)) || '';
  } catch (error) {
    if (__DEV__) console.error('Error getting nickname:', error);
    return '';
  }
};

export const saveNickname = async (nickname: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.NICKNAME, nickname);
  } catch (error) {
    if (__DEV__) console.error('Error saving nickname:', error);
  }
};

// 好友列表相关
export const getFriendsList = async (): Promise<Friend[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.FRIENDS_LIST);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting friends list:', error);
    return [];
  }
};

export const saveFriend = async (friend: Friend): Promise<void> =>
  enqueueKeyWrite(KEYS.FRIENDS_LIST, async () => {
    try {
      const friends = await getFriendsList();
      const existingIndex = friends.findIndex((f) => f.userId === friend.userId);
      if (existingIndex >= 0) {
        friends[existingIndex] = friend;
      } else {
        friends.push(friend);
      }
      await AsyncStorage.setItem(KEYS.FRIENDS_LIST, JSON.stringify(friends));
    } catch (error) {
      if (__DEV__) console.error('Error saving friend:', error);
    }
  });

export const removeFriend = async (userId: string): Promise<void> =>
  enqueueKeyWrite(KEYS.FRIENDS_LIST, async () => {
    try {
      const friends = await getFriendsList();
      const filtered = friends.filter((f) => f.userId !== userId);
      await AsyncStorage.setItem(KEYS.FRIENDS_LIST, JSON.stringify(filtered));
    } catch (error) {
      if (__DEV__) console.error('Error removing friend:', error);
    }
  });

// ============ 身心体感与抗饿急救存储 ============

export const getWellnessRecords = async (): Promise<WellnessRecord[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.WELLNESS_RECORDS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting wellness records:', error);
    return [];
  }
};

export const saveWellnessRecord = async (record: WellnessRecord): Promise<WellnessRecord[]> =>
  enqueueKeyWrite(KEYS.WELLNESS_RECORDS, async () => {
    try {
      const existing = await getWellnessRecords();
      const idx = existing.findIndex((r) => r.date === record.date);
      const next = [...existing];
      if (idx >= 0) {
        next[idx] = record;
      } else {
        next.push(record);
      }
      next.sort((a, b) =>
        typeof a.date === 'string' && typeof b.date === 'string'
          ? a.date.localeCompare(b.date)
          : String(a.date || '').localeCompare(String(b.date || ''))
      );
      await AsyncStorage.setItem(KEYS.WELLNESS_RECORDS, JSON.stringify(next));
      return next;
    } catch (error) {
      if (__DEV__) console.error('Error saving wellness record:', error);
      return getWellnessRecords();
    }
  });

export const getCravingEvents = async (): Promise<CravingEvent[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.CRAVING_EVENTS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting craving events:', error);
    return [];
  }
};

export const saveCravingEvent = async (event: CravingEvent): Promise<CravingEvent[]> =>
  enqueueKeyWrite(KEYS.CRAVING_EVENTS, async () => {
    try {
      const existing = await getCravingEvents();
      const next = [...existing, event].slice(-400);
      await AsyncStorage.setItem(KEYS.CRAVING_EVENTS, JSON.stringify(next));
      return next;
    } catch (error) {
      if (__DEV__) console.error('Error saving craving event:', error);
      return getCravingEvents();
    }
  });

export const getHungerRescueCount = async (): Promise<number> => {
  try {
    const val = await AsyncStorage.getItem(KEYS.HUNGER_RESCUE_COUNT);
    return val ? Math.max(0, parseInt(val, 10) || 0) : 0;
  } catch {
    return 0;
  }
};

let rescueCountWriteChain: Promise<void> = Promise.resolve();

export const incrementHungerRescueCount = async (): Promise<number> => {
  const run = async (): Promise<number> =>
    enqueueKeyWrite(KEYS.HUNGER_RESCUE_COUNT, async () => {
      const next = (await getHungerRescueCount()) + 1;
      await AsyncStorage.setItem(KEYS.HUNGER_RESCUE_COUNT, String(next)).catch(() => {});
      return next;
    });
  const task = rescueCountWriteChain.then(run, run);
  rescueCountWriteChain = task.then(() => undefined, () => undefined);
  return task;
};

export const getVitalityResetRecords = async (): Promise<VitalityResetRecord[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.VITALITY_RESETS);
    return parseStoredArray(data);
  } catch (error) {
    if (__DEV__) console.error('Error getting vitality reset records:', error);
    return [];
  }
};

export const saveVitalityResetRecord = async (
  record: VitalityResetRecord
): Promise<VitalityResetRecord[]> =>
  enqueueKeyWrite(KEYS.VITALITY_RESETS, async () => {
    try {
      const existing = await getVitalityResetRecords();
      const next = [...existing, record].slice(-400);
      await AsyncStorage.setItem(KEYS.VITALITY_RESETS, JSON.stringify(next));
      return next;
    } catch (error) {
      if (__DEV__) console.error('Error saving vitality reset record:', error);
      return getVitalityResetRecords();
    }
  });

export const getStillMindState = async (): Promise<StillMindState> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.STILL_MIND_STATE);
    if (!data) return { ...DEFAULT_STILL_MIND_STATE, logs: Object.create(null) };
    const rawParsed = JSON.parse(data);
    if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
      return { ...DEFAULT_STILL_MIND_STATE, logs: Object.create(null) };
    }
    const parsed = sanitizeRecordObject<Partial<StillMindState>>(rawParsed);
    const merged = sanitizeRecordObject<StillMindState>({ ...DEFAULT_STILL_MIND_STATE, ...parsed });
    merged.logs =
      parsed.logs && typeof parsed.logs === 'object' && !Array.isArray(parsed.logs)
        ? sanitizeRecordObject(parsed.logs)
        : Object.create(null);
    return merged;
  } catch (error) {
    if (__DEV__) console.error('Error getting still mind state:', error);
    return { ...DEFAULT_STILL_MIND_STATE, logs: Object.create(null) };
  }
};

export const saveStillMindState = async (state: StillMindState): Promise<StillMindState> =>
  enqueueKeyWrite(KEYS.STILL_MIND_STATE, async () => {
    try {
      await AsyncStorage.setItem(KEYS.STILL_MIND_STATE, JSON.stringify(state));
    } catch (error) {
      if (__DEV__) console.error('Error saving still mind state:', error);
    }
    return state;
  });

export const getScriptureListeningStats = async (): Promise<Record<string, any>> => {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SCRIPTURE_LISTENING_STATS);
    if (!raw) return Object.create(null);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? sanitizeRecordObject(parsed)
      : Object.create(null);
  } catch {
    return Object.create(null);
  }
};

export const saveScriptureListeningStats = async (stats: Record<string, any>): Promise<void> =>
  enqueueKeyWrite(KEYS.SCRIPTURE_LISTENING_STATS, async () => {
    try {
      await AsyncStorage.setItem(
        KEYS.SCRIPTURE_LISTENING_STATS,
        JSON.stringify(sanitizeRecordObject(stats))
      );
    } catch (error) {
      if (__DEV__) console.error('Error saving scripture listening stats:', error);
    }
  });

// ============ 一键导出/恢复全量本地备份 ============

export const exportAllLocalData = async (appVersion: string): Promise<string> => {
  const [
    settings,
    checkInRecords,
    mealRecords,
    weightRecords,
    waterRecords,
    practiceRecords,
    fastingSessions,
    retentionState,
    sacredSiteCheckIns,
    wellnessRecords,
    cravingEvents,
    hungerRescueCount,
    scriptureListeningStats,
    vitalityResetRecords,
    stillMindState,
  ] = await Promise.all([
    getSettings(),
    getCheckInRecords(),
    getMealRecords(),
    getWeightRecords(),
    getWaterRecords(),
    getPracticeRecords(),
    getFastingSessions(),
    getRetentionState(),
    getSacredSiteCheckIns(),
    getWellnessRecords(),
    getCravingEvents(),
    getHungerRescueCount(),
    getScriptureListeningStats(),
    getVitalityResetRecords(),
    getStillMindState(),
  ]);

  return serializeBackupPayload(
    {
      settings,
      checkInRecords,
      mealRecords,
      weightRecords,
      waterRecords,
      practiceRecords,
      fastingSessions,
      retentionState,
      sacredSiteCheckIns,
      wellnessRecords,
      cravingEvents,
      hungerRescueCount,
      scriptureListeningStats,
      vitalityResetRecords,
      stillMindState,
    },
    appVersion
  );
};

export const restoreAllLocalData = async (payload: BackupPayload): Promise<void> => {
  if (!payload || !payload.data || typeof payload.data !== 'object') return;
  const d = payload.data;
  const writes: Promise<void>[] = [];
  if (d.settings && typeof d.settings === 'object' && !Array.isArray(d.settings)) {
    writes.push(
      enqueueKeyWrite(KEYS.SETTINGS, () =>
        AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(mergeSafeSettings(d.settings)))
      )
    );
  }
  if (Array.isArray(d.checkInRecords)) {
    writes.push(
      enqueueKeyWrite(KEYS.CHECKIN_RECORDS, () =>
        AsyncStorage.setItem(KEYS.CHECKIN_RECORDS, JSON.stringify(d.checkInRecords))
      )
    );
  }
  if (Array.isArray(d.mealRecords)) {
    writes.push(
      enqueueKeyWrite(KEYS.MEAL_RECORDS, () =>
        AsyncStorage.setItem(KEYS.MEAL_RECORDS, JSON.stringify(d.mealRecords))
      )
    );
  }
  if (Array.isArray(d.weightRecords)) {
    writes.push(
      enqueueKeyWrite(KEYS.WEIGHT_RECORDS, () =>
        AsyncStorage.setItem(KEYS.WEIGHT_RECORDS, JSON.stringify(d.weightRecords))
      )
    );
  }
  if (Array.isArray(d.waterRecords)) {
    writes.push(
      enqueueKeyWrite(KEYS.WATER_RECORDS, () =>
        AsyncStorage.setItem(KEYS.WATER_RECORDS, JSON.stringify(d.waterRecords))
      )
    );
  }
  if (Array.isArray(d.practiceRecords)) {
    writes.push(
      enqueueKeyWrite(KEYS.PRACTICE_RECORDS, () =>
        AsyncStorage.setItem(KEYS.PRACTICE_RECORDS, JSON.stringify(d.practiceRecords))
      )
    );
  }
  if (Array.isArray(d.fastingSessions)) {
    writes.push(
      enqueueKeyWrite(KEYS.FASTING_SESSIONS, () =>
        AsyncStorage.setItem(KEYS.FASTING_SESSIONS, JSON.stringify(d.fastingSessions))
      )
    );
  }
  if (d.retentionState && typeof d.retentionState === 'object' && !Array.isArray(d.retentionState)) {
    writes.push(
      enqueueKeyWrite(KEYS.RETENTION_STATE, () =>
        AsyncStorage.setItem(KEYS.RETENTION_STATE, JSON.stringify(normalizeRetentionState(d.retentionState)))
      )
    );
  }
  if (Array.isArray(d.sacredSiteCheckIns)) {
    writes.push(
      enqueueKeyWrite(KEYS.SACRED_SITE_CHECKINS, () =>
        AsyncStorage.setItem(KEYS.SACRED_SITE_CHECKINS, JSON.stringify(d.sacredSiteCheckIns))
      )
    );
  }
  if (Array.isArray(d.wellnessRecords)) {
    writes.push(
      enqueueKeyWrite(KEYS.WELLNESS_RECORDS, () =>
        AsyncStorage.setItem(KEYS.WELLNESS_RECORDS, JSON.stringify(d.wellnessRecords))
      )
    );
  }
  if (Array.isArray(d.cravingEvents)) {
    writes.push(
      enqueueKeyWrite(KEYS.CRAVING_EVENTS, () =>
        AsyncStorage.setItem(KEYS.CRAVING_EVENTS, JSON.stringify(d.cravingEvents))
      )
    );
  }
  if (typeof d.hungerRescueCount === 'number' && Number.isFinite(d.hungerRescueCount)) {
    const safeRescueCount = Math.max(0, Math.floor(d.hungerRescueCount));
    writes.push(
      enqueueKeyWrite(KEYS.HUNGER_RESCUE_COUNT, () =>
        AsyncStorage.setItem(KEYS.HUNGER_RESCUE_COUNT, String(safeRescueCount))
      )
    );
  }
  if (d.scriptureListeningStats && typeof d.scriptureListeningStats === 'object' && !Array.isArray(d.scriptureListeningStats)) {
    writes.push(
      enqueueKeyWrite(KEYS.SCRIPTURE_LISTENING_STATS, () =>
        AsyncStorage.setItem(
          KEYS.SCRIPTURE_LISTENING_STATS,
          JSON.stringify(sanitizeRecordObject(d.scriptureListeningStats))
        )
      )
    );
  }
  if (Array.isArray(d.vitalityResetRecords)) {
    writes.push(
      enqueueKeyWrite(KEYS.VITALITY_RESETS, () =>
        AsyncStorage.setItem(KEYS.VITALITY_RESETS, JSON.stringify(d.vitalityResetRecords))
      )
    );
  }
  if (d.stillMindState && typeof d.stillMindState === 'object' && !Array.isArray(d.stillMindState)) {
    const cleanStill = sanitizeRecordObject<Partial<StillMindState>>(d.stillMindState);
    const mergedStill = sanitizeRecordObject<StillMindState>({ ...DEFAULT_STILL_MIND_STATE, ...cleanStill });
    mergedStill.logs =
      cleanStill.logs && typeof cleanStill.logs === 'object' && !Array.isArray(cleanStill.logs)
        ? sanitizeRecordObject(cleanStill.logs)
        : Object.create(null);
    writes.push(
      enqueueKeyWrite(KEYS.STILL_MIND_STATE, () =>
        AsyncStorage.setItem(KEYS.STILL_MIND_STATE, JSON.stringify(mergedStill))
      )
    );
  }
  await Promise.all(writes);
};
