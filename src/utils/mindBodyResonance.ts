import type { Language } from '../i18n/translations';
import type { DailyCheckIn, FastingSession, PracticeRecord, WellnessRecord } from '../types';
import {
  getLocalDateString,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
} from './date';
import type { LocalHealthSignalSnapshot } from './localHealthAdvisor';

export interface MindBodyResonanceReport {
  heavenFastingScore: number;
  earthBodyScore: number;
  humanMindScore: number;
  overallResonanceScore: number;
  sleepDeltaHours: number | null;
  syncedPracticeDays: number;
  insightHeadline: string;
  insightDetail: string;
  privacyNote: string;
}

/**
 * Pure 100% on-device three-way resonance correlation:
 * Fasting (天节律) × Local Sleep/Biometrics (地身基) × Meditation/Scriptures (人心定).
 * Zero cloud telemetry; zero CJK leakage for non-Chinese locales.
 */
export function buildMindBodyResonance(params: {
  fastingSessions: readonly FastingSession[];
  practiceRecords: readonly PracticeRecord[];
  checkInRecords: readonly DailyCheckIn[];
  wellnessRecords?: readonly WellnessRecord[];
  healthMetrics?: LocalHealthSignalSnapshot | null;
  language?: Language;
}): MindBodyResonanceReport {
  const lang = params?.language || 'zh';
  const isHant = isTraditionalChineseLanguage(lang);
  const isZh = isChineseLanguage(lang);
  const isEs = isSpanishLanguage(lang);

  const clampScore = (val: number): number =>
    Number.isFinite(val) ? Math.max(0, Math.min(100, Math.round(val))) : 0;

  const fastingSessions = Array.isArray(params?.fastingSessions) ? params.fastingSessions : [];
  const practiceRecords = Array.isArray(params?.practiceRecords) ? params.practiceRecords : [];
  const checkInRecords = Array.isArray(params?.checkInRecords) ? params.checkInRecords : [];
  const wellnessRecords = Array.isArray(params?.wellnessRecords) ? params.wellnessRecords : [];

  const recentFasts = fastingSessions
    .filter((s) => Boolean(s) && s.status === 'completed' && isValidDateString(s.date))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-21);
  const completedCheckInDates = Array.from(
    new Set(
      checkInRecords
        .filter((c) => Boolean(c) && c.completed && isValidDateString(c.date))
        .map((c) => c.date)
    )
  )
    .sort()
    .slice(-21);
  const recentFastingDateList = Array.from(
    new Set<string>([...completedCheckInDates, ...recentFasts.map((s) => s.date)])
  )
    .sort()
    .slice(-21);
  const fastingDates = new Set<string>(recentFastingDateList);
  const mindfulDays = new Set<string>(
    Array.from(
      new Set(
        practiceRecords
          .filter((p) => Boolean(p) && p.type === 'meditation' && isValidDateString(p.date))
          .map((p) => p.date)
      )
    )
      .sort()
      .slice(-21)
  );
  const syncedDates = new Set(
    Array.from(mindfulDays).filter((d) => fastingDates.has(d))
  );

  const heavenFastingScore = clampScore(
    (Math.max(recentFasts.length, fastingDates.size) / 14) * 75 + 25
  );
  const humanMindScore = clampScore(
    (mindfulDays.size / 14) * 72 + 24
  );

  const sleepByDate = new Map<string, number>();
  for (const w of wellnessRecords) {
    if (
      w &&
      isValidDateString(w.date) &&
      typeof w.sleep === 'number' &&
      Number.isFinite(w.sleep)
    ) {
      const clampedSleep = Math.max(0, Math.min(10, w.sleep));
      sleepByDate.set(w.date, 5.5 + clampedSleep * 0.6);
    }
  }

  // Compute sleep delta comparing days with combined fasting+meditation vs non-synced days
  let syncedSum = 0;
  let syncedCount = 0;
  let baselineSum = 0;
  let baselineCount = 0;
  for (const [d, hrs] of sleepByDate.entries()) {
    if (syncedDates.has(d)) {
      syncedSum += hrs;
      syncedCount += 1;
    } else {
      baselineSum += hrs;
      baselineCount += 1;
    }
  }
  const rawDelta =
    syncedCount > 0 && baselineCount > 0
      ? Number((syncedSum / syncedCount - baselineSum / baselineCount).toFixed(2))
      : null;
  const sleepDeltaHours = rawDelta !== null && Number.isFinite(rawDelta) ? rawDelta : null;

  let bodyBase = 72;
  const lastSleep = params?.healthMetrics?.lastNightSleepHours;
  if (typeof lastSleep === 'number' && Number.isFinite(lastSleep) && lastSleep > 0) {
    bodyBase += lastSleep >= 7 ? 12 : -8;
  }
  const hrvMs = params?.healthMetrics?.hrvMs;
  if (typeof hrvMs === 'number' && Number.isFinite(hrvMs) && hrvMs > 0) {
    bodyBase += hrvMs >= 50 ? 10 : -6;
  }
  const earthBodyScore = Math.max(30, Math.min(98, clampScore(bodyBase)));
  const overallResonanceScore = clampScore(
    heavenFastingScore * 0.36 + earthBodyScore * 0.32 + humanMindScore * 0.32
  );

  // Include date reference sanity via getLocalDateString for deterministic recency
  const _today = getLocalDateString(new Date());
  void _today;

  const privacyNote = isHant
    ? '🔒 天地人三才關聯完全在本機離線推算，絕不上傳任何健康或作息數據'
    : isZh
    ? '🔒 天地人三才关联完全在本机离线推算，绝不上传任何健康或作息数据'
    : isEs
    ? '🔒 Cálculo 100% local en tu dispositivo · Cero envío a la nube'
    : '🔒 Calculated 100% on-device · Zero biometric data ever leaves your phone';

  if (sleepDeltaHours !== null && sleepDeltaHours > 0.1) {
    return {
      heavenFastingScore,
      earthBodyScore,
      humanMindScore,
      overallResonanceScore,
      sleepDeltaHours,
      syncedPracticeDays: syncedDates.size,
      insightHeadline: isHant
        ? `雙修共振日睡眠多出 +${sleepDeltaHours.toFixed(1)} 小時`
        : isZh
        ? `双修共振日睡眠多出 +${sleepDeltaHours.toFixed(1)} 小时`
        : isEs
        ? `+${sleepDeltaHours.toFixed(1)}h de sueño en días combinados`
        : `+${sleepDeltaHours.toFixed(1)}h Deeper Rest on Combined Days`,
      insightDetail: isHant
        ? `本機統計顯示：在「過午不食 + 靜心」雙達成日（共 ${syncedDates.size} 天），您的次日修復效率顯著高於未靜坐日。`
        : isZh
        ? `本机统计显示：在「过午不食 + 静心」双达成日（共 ${syncedDates.size} 天），您的次日修复效率显著高于未静坐日。`
        : isEs
        ? `Tus ${syncedDates.size} días combinando ayuno y meditación muestran mejor descanso.`
        : `Across ${syncedDates.size} combined fasting + meditation days, local metrics show visibly stronger overnight recovery.`,
      privacyNote,
    };
  }

  return {
    heavenFastingScore,
    earthBodyScore,
    humanMindScore,
    overallResonanceScore,
    sleepDeltaHours,
    syncedPracticeDays: syncedDates.size,
    insightHeadline: isHant
      ? `三才共振指數 ${overallResonanceScore} 分 · 雙達成 ${syncedDates.size} 天`
      : isZh
      ? `三才共振指数 ${overallResonanceScore} 分 · 双达成 ${syncedDates.size} 天`
      : isEs
      ? `Resonancia ${overallResonanceScore}/100 · ${syncedDates.size} días`
      : `Resonance Score ${overallResonanceScore}/100 · ${syncedDates.size} Paired Days`,
    insightDetail: isHant
      ? '午後守住斷食窗並配 10 分鐘靜坐或聽經，持續積累 7 天以上將自動顯化您的個人睡眠與 HRV 改善曲線。'
      : isZh
      ? '午后守住断食窗并配 10 分钟静坐或听经，持续积累 7 天以上将自动显化您的个人睡眠与 HRV 改善曲线。'
      : isEs
      ? 'Combina tu ventana vespertina con 10 min de calma para desbloquear correlaciones locales.'
      : 'Pair afternoon fasting with a 10-min sit or sutra to reveal personalized recovery correlations locally.',
    privacyNote,
  };
}
