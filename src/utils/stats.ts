import { ACHIEVEMENTS, DINNER_CALORIES } from '../constants/achievements';
import type { DailyCheckIn, PracticeRecord, UserStats, WeightRecord } from '../types';
import { addLocalDays, diffLocalDays, getLocalDateString, isValidDateString } from './date';

export interface FastingStatsInput {
  totalSessions: number;
  totalMinutes: number;
  currentStreak: number;
  longestStreak: number;
}

const ABSTINENCE_MARKERS = [
  '禁欲完成',
  '禁慾完成',
  'abstinence completed',
  'mindful restraint',
  'abstinencia completada',
  'autocontrol consciente',
];

/**
 * Detects whether check-in notes record completed abstinence in any supported language.
 */
export function isAbstinenceCompleted(notes?: string): boolean {
  if (!notes) return false;
  const normalized = notes.toLowerCase();
  return ABSTINENCE_MARKERS.some((marker) => normalized.includes(marker));
}

function countUnprotectedGapDays(
  newerDate: string,
  olderDate: string,
  protectedDates: Set<string>,
  inclusiveToday = false,
  stopAfter?: number
): number {
  const diff = diffLocalDays(newerDate, olderDate);
  if (diff <= (inclusiveToday ? 0 : 1)) return 0;
  let unprotected = 0;
  const maxOffset = inclusiveToday ? diff - 1 : diff - 1;
  const startOffset = inclusiveToday ? 0 : 1;
  for (let offset = startOffset; offset <= maxOffset; offset++) {
    const gapDate = addLocalDays(newerDate, -offset);
    if (!protectedDates.has(gapDate)) {
      unprotected += 1;
      if (stopAfter !== undefined && unprotected > stopAfter) {
        return unprotected;
      }
    }
  }
  return unprotected;
}

function computeStreakWithGrace(
  descendingDates: string[],
  today: string,
  gracePeriod: number,
  protectedDates: Set<string> = new Set(),
): { currentStreak: number; longestStreak: number; inGracePeriod: boolean } {
  if (descendingDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, inGracePeriod: false };
  }

  // Compute longest streak across full history.
  let longestStreak = 1;
  let run = 1;
  let graceUsed = 0;

  for (let i = 1; i < descendingDates.length; i++) {
    const unprotectedGap = countUnprotectedGapDays(
      descendingDates[i - 1],
      descendingDates[i],
      protectedDates,
      false,
      gracePeriod - graceUsed
    );
    if (unprotectedGap === 0) {
      run += 1;
      graceUsed = 0;
    } else if (unprotectedGap + graceUsed <= gracePeriod) {
      run += 1;
      graceUsed += unprotectedGap;
    } else {
      if (run > longestStreak) longestStreak = run;
      run = 1;
      graceUsed = 0;
    }
  }
  if (run > longestStreak) longestStreak = run;

  // Compute current streak anchored at `today` without overwriting from older runs.
  const pastDates = descendingDates.filter((d) => d <= today);
  if (pastDates.length === 0) {
    return { currentStreak: 0, longestStreak, inGracePeriod: false };
  }

  // Gap from yesterday down to pastDates[0] determines whether grace/pause covers missing days before today.
  // Count unprotected days strictly in (pastDates[0], today):
  let missedBeforeToday = 0;
  if (pastDates[0] < today) {
    const yesterday = addLocalDays(today, -1);
    let cursor = yesterday;
    let steps = 0;
    while (cursor > pastDates[0] && steps < 420) {
      if (!protectedDates.has(cursor)) {
        missedBeforeToday += 1;
        if (missedBeforeToday > gracePeriod) break;
      }
      const nextCursor = addLocalDays(cursor, -1);
      if (nextCursor === cursor) break;
      cursor = nextCursor;
      steps += 1;
    }
  }

  // Gap rule matching original semantics:
  // gapFromToday = (today completed ? 0 : (yesterday completed or protected? check unprotected days since pastDates[0]))
  // Specifically: count unprotected days in [pastDates[0]+1 .. today-1]; if today not completed, user still has today open unless yesterday was ALSO missed & unprotected!
  if (missedBeforeToday > gracePeriod) {
    return { currentStreak: 0, longestStreak, inGracePeriod: false };
  }

  let currentStreak = 1;
  let currentGraceUsed = missedBeforeToday;

  for (let i = 1; i < pastDates.length; i++) {
    const unprotectedGap = countUnprotectedGapDays(
      pastDates[i - 1],
      pastDates[i],
      protectedDates,
      false,
      gracePeriod - currentGraceUsed
    );
    if (unprotectedGap === 0) {
      currentStreak += 1;
      currentGraceUsed = 0;
    } else if (unprotectedGap + currentGraceUsed <= gracePeriod) {
      currentStreak += 1;
      currentGraceUsed += unprotectedGap;
    } else {
      break;
    }
  }

  const inGracePeriod = currentStreak > 0 && pastDates[0] < today && missedBeforeToday === gracePeriod && gracePeriod > 0;
  return { currentStreak, longestStreak, inGracePeriod };
}

function getUniqueSortedDatesDesc(dates: string[]): string[] {
  return Array.from(new Set(dates.filter(isValidDateString))).sort((a, b) => b.localeCompare(a));
}

const safePosNum = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

/**
 * Pure statistics calculation engine for check-ins, practice, weight, fasting, and achievements.
 */
export function computeUserStats({
  checkInRecords,
  weightRecords,
  practiceRecords,
  fastingStats,
  today = getLocalDateString(),
  protectedDates = [],
}: {
  checkInRecords: DailyCheckIn[];
  weightRecords: WeightRecord[];
  practiceRecords: PracticeRecord[];
  fastingStats: FastingStatsInput;
  today?: string;
  protectedDates?: string[];
}): UserStats {
  const safeCheckIns = Array.isArray(checkInRecords)
    ? checkInRecords.filter((r): r is DailyCheckIn => Boolean(r) && typeof r === 'object')
    : [];
  const safeWeights = Array.isArray(weightRecords)
    ? weightRecords.filter((w): w is WeightRecord => Boolean(w) && typeof w === 'object')
    : [];
  const safePractices = Array.isArray(practiceRecords)
    ? practiceRecords.filter((p): p is PracticeRecord => Boolean(p) && typeof p === 'object')
    : [];
  const safeProtected = Array.isArray(protectedDates) ? protectedDates : [];
  const safeFastingStats: FastingStatsInput =
    fastingStats && typeof fastingStats === 'object'
      ? fastingStats
      : { totalSessions: 0, totalMinutes: 0, currentStreak: 0, longestStreak: 0 };
  const safeToday = isValidDateString(today) ? today : getLocalDateString();

  const protectedSet = new Set(safeProtected.filter(isValidDateString));
  const uniqueCheckInDates = new Set(safeCheckIns.map((r) => r.date).filter(isValidDateString));
  const totalCheckInDays = uniqueCheckInDates.size > 0 ? uniqueCheckInDates.size : safeCheckIns.length;
  const completedRecords = safeCheckIns.filter((r) => r.completed);

  const completedDatesDesc = getUniqueSortedDatesDesc(completedRecords.map((r) => r.date));
  const completedDays = completedDatesDesc.length > 0 ? completedDatesDesc.length : completedRecords.length;
  const fastingStreak = computeStreakWithGrace(completedDatesDesc, safeToday, 1, protectedSet);

  const abstinenceDatesDesc = getUniqueSortedDatesDesc(
    completedRecords.filter((r) => isAbstinenceCompleted(r.notes)).map((r) => r.date),
  );
  const abstinenceStreak = computeStreakWithGrace(abstinenceDatesDesc, safeToday, 1, protectedSet);

  const totalCaloriesSaved = completedDays * DINNER_CALORIES;
  const totalMealsSkipped = completedDays;
  const totalHoursSaved = completedDays * 2;

  let totalWeightLost = 0;
  const validWeightRecords = safeWeights.filter(
    (w) => isValidDateString(w.date) && typeof w.weight === 'number' && Number.isFinite(w.weight) && w.weight > 0,
  );
  if (validWeightRecords.length >= 2) {
    const sortedWeights = [...validWeightRecords].sort(
      (a, b) => a.date.localeCompare(b.date) || String(a.id || '').localeCompare(String(b.id || ''))
    );
    const diff = sortedWeights[0].weight - sortedWeights[sortedWeights.length - 1].weight;
    totalWeightLost = diff > 0 ? Number(diff.toFixed(2)) : 0;
  }

  const completionRate = totalCheckInDays > 0 ? Math.min(100, Math.round((completedDays / totalCheckInDays) * 100)) : 0;

  const meditationRecords = safePractices.filter((r) => r.type === 'meditation');
  const meditationDatesDesc = getUniqueSortedDatesDesc(meditationRecords.map((r) => r.date));
  const totalMeditationDays = meditationDatesDesc.length;
  let totalMeditationMinutes = 0;
  let longestMeditationSession = 0;
  for (const r of meditationRecords) {
    const dur = safePosNum(r.duration);
    totalMeditationMinutes += dur;
    if (dur > longestMeditationSession) longestMeditationSession = dur;
  }
  const meditationSessionCount = meditationRecords.length;
  const meditationStreak = computeStreakWithGrace(meditationDatesDesc, safeToday, 0);

  const standingRecords = safePractices.filter((r) => r.type === 'standing_meditation');
  const totalStandingMeditationDays = new Set(
    standingRecords.map((r) => r.date).filter(isValidDateString)
  ).size;
  const totalStandingMeditationMinutes = standingRecords.reduce((sum, r) => sum + safePosNum(r.duration), 0);

  const totalMerit = safePractices.reduce((sum, r) => {
    if (r.type === 'scripture_chanting') return sum + 10;
    if (r.type === 'scripture_listening') return sum + 5;
    return sum;
  }, 0);

  const safeFastingMinutes = safePosNum(safeFastingStats.totalMinutes);
  const fastingCaloriesSaved = Math.round(safeFastingMinutes * (70 / 60));
  const fastingEstimatedWeightLoss = parseFloat((fastingCaloriesSaved / 7700).toFixed(2));

  const baseStats: UserStats = {
    totalCheckInDays,
    completedDays,
    currentStreak: fastingStreak.currentStreak,
    longestStreak: fastingStreak.longestStreak,
    totalMealsSkipped,
    totalCaloriesSaved,
    totalWeightLost,
    achievements: [],
    completionRate,
    totalHoursSaved,
    currentAbstinenceStreak: abstinenceStreak.currentStreak,
    longestAbstinenceStreak: abstinenceStreak.longestStreak,
    streakInGracePeriod: fastingStreak.inGracePeriod,
    totalMeditationMinutes,
    totalMeditationDays,
    longestMeditationStreak: meditationStreak.longestStreak,
    meditationSessionCount,
    longestMeditationSession,
    totalStandingMeditationMinutes,
    totalStandingMeditationDays,
    totalMerit,
    totalSingleFastingSessions: Math.floor(safePosNum(safeFastingStats.totalSessions)),
    totalSingleFastingMinutes: safeFastingMinutes,
    currentSingleFastingStreak: Math.floor(safePosNum(safeFastingStats.currentStreak)),
    longestSingleFastingStreak: Math.floor(safePosNum(safeFastingStats.longestStreak)),
    fastingCaloriesSaved,
    fastingEstimatedWeightLoss,
  };

  baseStats.achievements = ACHIEVEMENTS.filter((achievement) => achievement.condition(baseStats)).map(
    (achievement) => achievement.id,
  );

  return baseStats;
}

export interface HeatmapDayCell {
  date: string;
  dayNum: number;
  status: 'completed' | 'protected' | 'missed' | 'empty';
  isToday: boolean;
}

export interface ThirtyDayHeatmap {
  cells: HeatmapDayCell[];
  completedCount: number;
  protectedCount: number;
  ratePercent: number;
}

/**
 * Builds an ordered 30-day calendar matrix ending today for compact streak visualization.
 */
export function build30DayHeatmap(
  checkInRecords: DailyCheckIn[],
  protectedDates: string[] = [],
  today: string = getLocalDateString()
): ThirtyDayHeatmap {
  const safeToday = isValidDateString(today) ? today : getLocalDateString();
  const safeCheckIns = Array.isArray(checkInRecords) ? checkInRecords : [];
  const safeProtected = Array.isArray(protectedDates) ? protectedDates : [];
  const completedSet = new Set(safeCheckIns.filter((r) => r && r.completed && isValidDateString(r.date)).map((r) => r.date));
  const loggedMissedSet = new Set(
    safeCheckIns.filter((r) => r && !r.completed && r.brokeAfterNoon && isValidDateString(r.date)).map((r) => r.date)
  );
  const protectedSet = new Set(safeProtected.filter(isValidDateString));

  const cells: HeatmapDayCell[] = [];
  let completedCount = 0;
  let protectedCount = 0;

  for (let i = 29; i >= 0; i--) {
    const dateStr = addLocalDays(safeToday, -i);
    const dayNum = Number(dateStr.slice(8, 10)) || 1;
    const isToday = i === 0;
    let status: HeatmapDayCell['status'] = 'empty';
    if (completedSet.has(dateStr)) {
      status = 'completed';
      completedCount += 1;
    } else if (protectedSet.has(dateStr)) {
      status = 'protected';
      protectedCount += 1;
    } else if (loggedMissedSet.has(dateStr)) {
      status = 'missed';
    }
    cells.push({ date: dateStr, dayNum, status, isToday });
  }

  const effectiveDenom = Math.max(1, 30 - protectedCount);
  const ratePercent = Math.min(100, Math.round((completedCount / effectiveDenom) * 100));
  return { cells, completedCount, protectedCount, ratePercent };
}

export interface TargetWeightProgress {
  startKg: number;
  currentKg: number;
  targetKg: number;
  remainingKg: number;
  progress01: number;
  reached: boolean;
  isLossGoal: boolean;
}

/**
 * Computes progress toward an optional targetWeightKg using chronological WeightRecord[].
 */
export function computeTargetWeightProgress(
  weightRecords: WeightRecord[],
  targetWeightKg?: number
): TargetWeightProgress | null {
  if (
    !targetWeightKg ||
    !Number.isFinite(targetWeightKg) ||
    targetWeightKg <= 20 ||
    !Array.isArray(weightRecords) ||
    weightRecords.length === 0
  ) {
    return null;
  }
  const sorted = [...weightRecords]
    .filter((w) => w && isValidDateString(w.date) && typeof w.weight === 'number' && Number.isFinite(w.weight) && w.weight > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) {
    return null;
  }
  const startKg = sorted[0].weight;
  const currentKg = sorted[sorted.length - 1].weight;
  const targetKg = Number(targetWeightKg.toFixed(1));
  const isLossGoal = startKg >= targetKg;
  const totalSpan = Math.abs(startKg - targetKg);
  const moved = isLossGoal ? startKg - currentKg : currentKg - startKg;
  const remainingKg = Number(Math.max(0, isLossGoal ? currentKg - targetKg : targetKg - currentKg).toFixed(1));
  const reached = isLossGoal ? currentKg <= targetKg : currentKg >= targetKg;
  const progress01 = reached
    ? 1
    : totalSpan > 0.05
    ? Math.max(0, Math.min(1, moved / totalSpan))
    : 0;

  return { startKg, currentKg, targetKg, remainingKg, progress01, reached, isLossGoal };
}
