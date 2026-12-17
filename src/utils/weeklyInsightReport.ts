import type { Language } from '../i18n/translations';
import type {
  CravingEvent,
  DailyCheckIn,
  FastingSession,
  PracticeRecord,
} from '../types';
import {
  addLocalDays,
  getLocalDateString,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
} from './date';
import { getMeditationModeMeta, type MeditationModeId } from './meditationModes';
import { getScriptureMeta, getScriptureShortLabel, type ScriptureId } from './meditationScriptures';
import type { StillMindState } from './stillMindChallenge';

const safePosInt = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

const MODE_TITLE_HANT: Record<MeditationModeId, string> = {
  standard: '常規靜心打坐',
  vitality_transmutation: '煉精化氣 · 引導打坐',
  ear_organ_perfect: '耳根圓通 · 楞嚴觀音打坐',
  cantongqi_alchemy: '參同契 · 順時火候打坐',
};

export interface WeeklyInsightReport {
  weekStart: string;
  weekEnd: string;
  fastingDaysCompleted: number;
  totalCheckInDays: number;
  fastingSessionsCompleted: number;
  meditationDaysCount: number;
  nonMeditationDaysCount: number;
  meditationDayFastRatePct: number;
  nonMeditationDayFastRatePct: number;
  correlationDeltaPct: number;
  totalMeditationMinutes: number;
  meditationSessionsCount: number;
  topMeditationMode: MeditationModeId | null;
  topMeditationModeLabel: string;
  topScriptureId: ScriptureId | null;
  topScriptureLabel: string;
  totalStillMindChants: number;
  totalStillMindCatches: number;
  cravingRescueCount: number;
  headline: string;
  insightBody: string;
}

export function buildWeeklyInsightReport(params: {
  today: string;
  checkInRecords: DailyCheckIn[];
  practiceRecords: PracticeRecord[];
  fastingSessions: FastingSession[];
  cravingEvents: CravingEvent[];
  stillMindState?: StillMindState | null;
  language: Language;
}): WeeklyInsightReport {
  const {
    today,
    checkInRecords,
    practiceRecords,
    fastingSessions,
    cravingEvents,
    stillMindState,
    language,
  } = params;

  const safeToday = isValidDateString(today) ? today : getLocalDateString();
  const weekStart = addLocalDays(safeToday, -6);
  const inWindow = (d: unknown): d is string => typeof d === 'string' && d >= weekStart && d <= safeToday;

  const safeCheckIns = Array.isArray(checkInRecords) ? checkInRecords : [];
  const safePractices = Array.isArray(practiceRecords) ? practiceRecords : [];
  const safeSessions = Array.isArray(fastingSessions) ? fastingSessions : [];
  const safeCravings = Array.isArray(cravingEvents) ? cravingEvents : [];

  const windowCheckIns = safeCheckIns.filter((r) => r && inWindow(r.date));
  const windowPractices = safePractices.filter((r) => r && inWindow(r.date));
  const windowMedPractices = windowPractices.filter((r) => r.type === 'meditation');
  const windowFasts = safeSessions.filter(
    (s) => s && inWindow(s.date) && s.status === 'completed'
  );
  const windowCravings = safeCravings.filter((c) => c && inWindow(c.date));

  const meditationDateSet = new Set<string>(windowMedPractices.map((p) => p.date));
  if (stillMindState?.logs && typeof stillMindState.logs === 'object') {
    for (const [dateStr, log] of Object.entries(stillMindState.logs)) {
      if (!log || typeof log !== 'object') continue;
      if (
        inWindow(dateStr) &&
        (log.completed || safePosInt(log.chantCount) > 0 || safePosInt(log.minutesPracticed) > 0)
      ) {
        meditationDateSet.add(dateStr);
      }
    }
  }
  for (const c of windowCheckIns) {
    if (c.meditation) {
      meditationDateSet.add(c.date);
    }
  }

  let medDaysTotal = 0;
  let medDaysFastDone = 0;
  let nonMedDaysTotal = 0;
  let nonMedDaysFastDone = 0;

  for (let offset = 0; offset < 7; offset += 1) {
    const dayStr = addLocalDays(weekStart, offset);
    const dayCheckIns = windowCheckIns.filter((r) => r.date === dayStr);
    const hasCompletedSession = windowFasts.some((s) => s.date === dayStr);
    const fastDone = dayCheckIns.some((c) => c.completed) || hasCompletedSession;
    const isMedDay = meditationDateSet.has(dayStr);

    if (isMedDay) {
      medDaysTotal += 1;
      if (fastDone) medDaysFastDone += 1;
    } else if (dayCheckIns.length > 0 || hasCompletedSession) {
      nonMedDaysTotal += 1;
      if (fastDone) nonMedDaysFastDone += 1;
    }
  }

  const meditationDayFastRatePct =
    medDaysTotal > 0 ? Math.round((medDaysFastDone / medDaysTotal) * 100) : 0;
  const nonMeditationDayFastRatePct =
    nonMedDaysTotal > 0 ? Math.round((nonMedDaysFastDone / nonMedDaysTotal) * 100) : 0;
  const correlationDeltaPct =
    medDaysTotal > 0 && nonMedDaysTotal > 0
      ? meditationDayFastRatePct - nonMeditationDayFastRatePct
      : medDaysTotal > 0
      ? meditationDayFastRatePct
      : 0;

  const totalMeditationMinutes = Math.round(
    windowMedPractices.reduce(
      (sum, p) => sum + (typeof p.duration === 'number' && Number.isFinite(p.duration) && p.duration > 0 ? p.duration : 0),
      0
    )
  );

  const modeCounts = new Map<MeditationModeId, number>();
  for (const p of windowMedPractices) {
    const m: MeditationModeId = p.mode || 'standard';
    modeCounts.set(m, (modeCounts.get(m) || 0) + 1);
  }
  let topMeditationMode: MeditationModeId | null = null;
  let bestModeCount = 0;
  for (const [m, count] of modeCounts.entries()) {
    if (count > bestModeCount) {
      topMeditationMode = m;
      bestModeCount = count;
    }
  }

  const scriptureCounts = new Map<ScriptureId, number>();
  for (const p of windowPractices) {
    if (p.scriptureId && p.scriptureId !== 'none') {
      const sid = p.scriptureId as ScriptureId;
      scriptureCounts.set(sid, (scriptureCounts.get(sid) || 0) + 1);
    }
  }
  let topScriptureId: ScriptureId | null = null;
  let bestScriptureCount = 0;
  for (const [sid, count] of scriptureCounts.entries()) {
    if (count > bestScriptureCount) {
      topScriptureId = sid;
      bestScriptureCount = count;
    }
  }

  let totalStillMindChants = 0;
  let totalStillMindCatches = 0;
  if (stillMindState?.logs && typeof stillMindState.logs === 'object') {
    for (const [d, log] of Object.entries(stillMindState.logs)) {
      if (!log || typeof log !== 'object') continue;
      if (inWindow(d)) {
        totalStillMindChants += safePosInt(log.chantCount);
        totalStillMindCatches += safePosInt(log.caughtCount);
      }
    }
  }

  const isHant = isTraditionalChineseLanguage(language);
  const isZh = isChineseLanguage(language);
  const isEs = isSpanishLanguage(language);
  const topMeditationModeLabel = topMeditationMode
    ? isHant
      ? MODE_TITLE_HANT[topMeditationMode] || getMeditationModeMeta(topMeditationMode).titleZh
      : isZh
      ? getMeditationModeMeta(topMeditationMode).titleZh
      : isEs
      ? getMeditationModeMeta(topMeditationMode).titleEs
      : getMeditationModeMeta(topMeditationMode).titleEn
    : isHant
    ? '常規雙盤靜坐'
    : isZh
    ? '常规双盘静坐'
    : isEs
    ? 'Meditación Clásica'
    : 'Classic Sit';

  const topScriptureLabel = topScriptureId
    ? getScriptureShortLabel(getScriptureMeta(topScriptureId), language)
    : isHant
    ? '無聲觀息'
    : isZh
    ? '无声观息'
    : isEs
    ? 'Silencio Puro'
    : 'Silent Breath';

  const fastingDaysCompleted = new Set(windowCheckIns.filter((c) => c.completed).map((c) => c.date)).size;
  const totalCheckInDays = new Set(windowCheckIns.map((c) => c.date)).size;

  let headline = '';
  let insightBody = '';
  const hasValidComparison = medDaysTotal > 0 && nonMedDaysTotal > 0 && correlationDeltaPct > 0;
  if (isHant) {
    headline =
      hasValidComparison
        ? `打坐日的過午不食完成率高達 ${meditationDayFastRatePct}%（比非打坐日高 +${correlationDeltaPct}%）`
        : `本週完成過午不食 ${fastingDaysCompleted} 天 · 禪修 ${totalMeditationMinutes} 分鐘`;
    insightBody =
      medDaysTotal > 0
        ? `本週共打坐 ${windowMedPractices.length} 次合計 ${totalMeditationMinutes} 分鐘，常修功法為「${topMeditationModeLabel}」，伴隨「${topScriptureLabel}」。以定心代妄念共念佛/轉念 ${totalStillMindChants + totalStillMindCatches} 次，每次先定心 10 分鐘，晚間食慾衝動顯著回落。`
        : `本週已完成 ${fastingDaysCompleted} 天過午不食，成功化解嘴饞衝動 ${windowCravings.length} 次。下週建議每日午後搭配 10–15 分鐘雙盤打坐或《南無阿彌陀佛》靜聽，可穩固自律心流。`;
  } else if (isZh) {
    headline =
      hasValidComparison
        ? `打坐日的过午不食完成率高达 ${meditationDayFastRatePct}%（比非打坐日高 +${correlationDeltaPct}%）`
        : `本周完成过午不食 ${fastingDaysCompleted} 天 · 禅修 ${totalMeditationMinutes} 分钟`;
    insightBody =
      medDaysTotal > 0
        ? `本周共打坐 ${windowMedPractices.length} 次合计 ${totalMeditationMinutes} 分钟，常修功法为「${topMeditationModeLabel}」，伴随「${topScriptureLabel}」。以定心代妄念共念佛/转念 ${totalStillMindChants + totalStillMindCatches} 次，每次先定心 10 分钟，晚间食欲冲动显著回落。`
        : `本周已完成 ${fastingDaysCompleted} 天过午不食，成功化解嘴馋冲动 ${windowCravings.length} 次。下周建议每日午后搭配 10–15 分钟双盘打坐或《南无阿弥陀佛》静听，可稳固自律心流。`;
  } else if (isEs) {
    headline =
      hasValidComparison
        ? `${meditationDayFastRatePct}% éxito de ayuno en días de meditación (+${correlationDeltaPct}%)`
        : `${fastingDaysCompleted} días de ayuno · ${totalMeditationMinutes} min de calma esta semana`;
    insightBody =
      medDaysTotal > 0
        ? `${windowMedPractices.length} sesiones (${totalMeditationMinutes} min) con ${topMeditationModeLabel} y ${topScriptureLabel}. La quietud mental redujo impulsos nocturnos (${windowCravings.length} respiro consciente).`
        : `Completaste ${fastingDaysCompleted} días de ayuno y superaste ${windowCravings.length} antojos. Añade 10 min de respiración tranquila para potenciar tu constancia.`;
  } else {
    headline =
      hasValidComparison
        ? `${meditationDayFastRatePct}% fasting completion on meditation days (+${correlationDeltaPct}%)`
        : `${fastingDaysCompleted} fasting days · ${totalMeditationMinutes}m meditation this week`;
    insightBody =
      medDaysTotal > 0
        ? `Logged ${windowMedPractices.length} sits (${totalMeditationMinutes} min) anchored with ${topMeditationModeLabel} & ${topScriptureLabel}. Logged ${totalStillMindChants + totalStillMindCatches} mind-anchor resets and surfed ${windowCravings.length} cravings cleanly.`
        : `Completed ${fastingDaysCompleted} fasting days and surfed ${windowCravings.length} late cravings. Pairing a calm 10-minute sit on tough evenings measurably boosts fasting consistency.`;
  }

  return {
    weekStart,
    weekEnd: safeToday,
    fastingDaysCompleted,
    totalCheckInDays,
    fastingSessionsCompleted: windowFasts.length,
    meditationDaysCount: medDaysTotal,
    nonMeditationDaysCount: nonMedDaysTotal,
    meditationDayFastRatePct,
    nonMeditationDayFastRatePct,
    correlationDeltaPct,
    totalMeditationMinutes,
    meditationSessionsCount: windowMedPractices.length,
    topMeditationMode,
    topMeditationModeLabel,
    topScriptureId,
    topScriptureLabel,
    totalStillMindChants,
    totalStillMindCatches,
    cravingRescueCount: windowCravings.length,
    headline,
    insightBody,
  };
}
