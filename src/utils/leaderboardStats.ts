import type { DailyCheckIn, PracticeRecord, LeaderboardEntry } from '../types';
import { getLocalDateString, getLocalWeekKey } from './date';

const safePositiveDuration = (duration: unknown): number =>
  typeof duration === 'number' && Number.isFinite(duration) && duration > 0 ? duration : 0;

const isValidDateStr = (d: unknown): d is string =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);

export function calculatePeriodStats(
  userId: string,
  nickname: string,
  checkInRecords: DailyCheckIn[],
  practiceRecords: PracticeRecord[],
  currentStreak: number,
  now: Date = new Date(),
): LeaderboardEntry {
  const safeNow = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const safeUserId = typeof userId === 'string' ? userId : '';
  const safeNickname = typeof nickname === 'string' ? nickname : '';
  const today = getLocalDateString(safeNow);
  const safeCheckIns = Array.isArray(checkInRecords)
    ? checkInRecords.filter((r) => Boolean(r) && typeof r === 'object' && isValidDateStr(r.date))
    : [];
  const safePractices = Array.isArray(practiceRecords)
    ? practiceRecords.filter((r) => Boolean(r) && typeof r === 'object' && isValidDateStr(r.date))
    : [];

  // Week: Monday to Sunday (DST-safe via YYYY-MM-DD calendar arithmetic)
  const weekStartStr = getLocalWeekKey(today);

  // Month: 1st to end
  const monthStartStr = `${today.slice(0, 7)}-01`;

  // Year: Jan 1
  const yearStartStr = `${today.slice(0, 4)}-01-01`;

  // Fasting days in each period (deduplicated by calendar date)
  const fastingDaysThisWeek = new Set(
    safeCheckIns
      .filter((r) => r.completed && r.date >= weekStartStr && r.date <= today)
      .map((r) => r.date),
  ).size;

  const fastingDaysThisMonth = new Set(
    safeCheckIns
      .filter((r) => r.completed && r.date >= monthStartStr && r.date <= today)
      .map((r) => r.date),
  ).size;

  const fastingDaysThisYear = new Set(
    safeCheckIns
      .filter((r) => r.completed && r.date >= yearStartStr && r.date <= today)
      .map((r) => r.date),
  ).size;

  // Meditation records in each period
  const meditationRecords = safePractices.filter(
    (r) => r.type === 'meditation'
  );

  const weekMeditation = meditationRecords.filter(
    (r) => r.date >= weekStartStr && r.date <= today
  );
  const monthMeditation = meditationRecords.filter(
    (r) => r.date >= monthStartStr && r.date <= today
  );
  const yearMeditation = meditationRecords.filter(
    (r) => r.date >= yearStartStr && r.date <= today
  );

  const meditationMinutesThisWeek = weekMeditation.reduce(
    (sum, r) => sum + safePositiveDuration(r.duration), 0
  );
  const meditationMinutesThisMonth = monthMeditation.reduce(
    (sum, r) => sum + safePositiveDuration(r.duration), 0
  );
  const meditationMinutesThisYear = yearMeditation.reduce(
    (sum, r) => sum + safePositiveDuration(r.duration), 0
  );

  const meditationDaysThisMonth = new Set(monthMeditation.map((r) => r.date)).size;
  const meditationDaysThisYear = new Set(yearMeditation.map((r) => r.date)).size;
  const sessionCountThisWeek = weekMeditation.length;

  return {
    userId: safeUserId,
    nickname: safeNickname,
    lastUpdate: Date.now(),
    currentStreak: Number.isFinite(currentStreak) && currentStreak > 0 ? Math.floor(currentStreak) : 0,
    fastingDaysThisWeek,
    fastingDaysThisMonth,
    fastingDaysThisYear,
    meditationMinutesThisWeek,
    meditationMinutesThisMonth,
    meditationMinutesThisYear,
    meditationDaysThisMonth,
    meditationDaysThisYear,
    sessionCountThisWeek,
  };
}
