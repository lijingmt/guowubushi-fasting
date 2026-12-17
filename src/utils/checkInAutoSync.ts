import type { Language } from '../i18n/translations';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
import type {
  DailyCheckIn,
  MeditationType,
  PracticeRecord,
  WaterRecord,
} from '../types';
import type { StillMindState } from './stillMindChallenge';

export type AutoCheckInSource =
  | 'meditation'
  | 'still_mind'
  | 'scripture_listening'
  | 'scripture_chanting'
  | 'standing_meditation'
  | 'water';

export interface DailyCheckInPracticePatch {
  meditation?: boolean;
  meditationType?: MeditationType;
  meditationMinutes?: number;
  standingMeditation?: boolean;
  standingMeditationMinutes?: number;
  scriptureChanting?: boolean;
  scriptureListening?: boolean;
}

export interface AutoCheckInState {
  meditation: boolean;
  meditationType: MeditationType;
  meditationMinutes: number | null;
  standingMeditation: boolean;
  standingMeditationMinutes: number | null;
  scriptureChanting: boolean;
  scriptureListening: boolean;
  waterMl: number | null;
  autoSources: AutoCheckInSource[];
  hasAutoPractice: boolean;
  usedStillMind: boolean;
}

const WATER_PRESETS = [500, 1000, 1500, 2000, 2500] as const;

function finitePos(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0;
}

function mapWaterTotalToPreset(totalMl: number): number | null {
  if (!Number.isFinite(totalMl) || totalMl <= 0) return null;
  if (totalMl >= 2500) return 2500;
  if (totalMl >= 2000) return 2000;
  if (totalMl >= 1500) return 1500;
  if (totalMl >= 1000) return 1000;
  return WATER_PRESETS[0];
}

export function deriveAutoCheckInState(params: {
  today: string;
  practiceRecords: PracticeRecord[];
  waterRecords: WaterRecord[];
  stillMindState?: StillMindState | null;
  existingCheckIn?: DailyCheckIn | null;
}): AutoCheckInState {
  const {
    today,
    practiceRecords,
    waterRecords,
    stillMindState,
    existingCheckIn,
  } = params;

  const safePractices = Array.isArray(practiceRecords) ? practiceRecords : [];
  const safeWater = Array.isArray(waterRecords) ? waterRecords : [];
  const todayPractices = safePractices.filter((r) => r && r.date === today);
  const todayStillMind = stillMindState?.logs?.[today];
  const usedStillMind = Boolean(
    todayStillMind &&
      (todayStillMind.completed ||
        (todayStillMind.minutesPracticed || 0) > 0 ||
        (todayStillMind.chantCount || 0) > 0 ||
        (todayStillMind.caughtCount || 0) > 0)
  );

  const meditationPractices = todayPractices.filter((r) => r.type === 'meditation');
  const standingPractices = todayPractices.filter(
    (r) => r.type === 'standing_meditation'
  );
  const hasChantingRecord = todayPractices.some(
    (r) => r.type === 'scripture_chanting'
  );
  const hasListeningRecord = todayPractices.some(
    (r) =>
      r.type === 'scripture_listening' ||
      (r.type === 'meditation' && Boolean(r.scriptureId) && r.scriptureId !== 'none')
  );

  const meditation =
    meditationPractices.length > 0 ||
    usedStillMind ||
    Boolean(existingCheckIn?.meditation);

  let latestSubtype: MeditationType = null;
  for (let i = meditationPractices.length - 1; i >= 0; i -= 1) {
    if (meditationPractices[i].subtype) {
      latestSubtype = meditationPractices[i].subtype ?? null;
      break;
    }
  }
  const meditationType: MeditationType =
    latestSubtype || existingCheckIn?.meditationType || 'cross_leg';

  const recordedMeditationSum = meditationPractices.reduce(
    (sum, r) => sum + finitePos(r.duration),
    0
  );
  const stillMindMinutes = finitePos(todayStillMind?.minutesPracticed);
  const existingMedMin = finitePos(existingCheckIn?.meditationMinutes);
  let meditationMinutes: number | null = null;
  if (recordedMeditationSum > 0) {
    meditationMinutes = Math.max(recordedMeditationSum, existingMedMin);
  } else if (stillMindMinutes > 0) {
    meditationMinutes = Math.max(stillMindMinutes, existingMedMin);
  } else if (existingMedMin > 0) {
    meditationMinutes = existingMedMin;
  } else if (meditation) {
    meditationMinutes = 5;
  }

  const standingMeditation =
    standingPractices.length > 0 || Boolean(existingCheckIn?.standingMeditation);
  const recordedStandingSum = standingPractices.reduce(
    (sum, r) => sum + finitePos(r.duration),
    0
  );
  const existingStandingMin = finitePos(existingCheckIn?.standingMeditationMinutes);
  const standingMeditationMinutes =
    recordedStandingSum > 0
      ? Math.max(recordedStandingSum, existingStandingMin)
      : existingStandingMin > 0
      ? existingStandingMin
      : null;

  const scriptureChanting =
    hasChantingRecord || usedStillMind || Boolean(existingCheckIn?.scriptureChanting);
  const scriptureListening =
    hasListeningRecord || Boolean(existingCheckIn?.scriptureListening);

  const todayWaterTotal = safeWater
    .filter((r) => r && r.date === today)
    .reduce((sum, r) => sum + finitePos(r.amount), 0);
  const waterMl = mapWaterTotalToPreset(todayWaterTotal);

  const autoSources: AutoCheckInSource[] = [];
  if (meditationPractices.length > 0) autoSources.push('meditation');
  if (usedStillMind) autoSources.push('still_mind');
  if (hasListeningRecord) autoSources.push('scripture_listening');
  if (hasChantingRecord || usedStillMind) autoSources.push('scripture_chanting');
  if (standingPractices.length > 0) autoSources.push('standing_meditation');
  if (waterMl !== null) autoSources.push('water');

  return {
    meditation,
    meditationType,
    meditationMinutes,
    standingMeditation,
    standingMeditationMinutes,
    scriptureChanting,
    scriptureListening,
    waterMl,
    autoSources,
    hasAutoPractice:
      meditation || standingMeditation || scriptureChanting || scriptureListening,
    usedStillMind,
  };
}

function formatMeditationSummaryLine(
  type: MeditationType,
  minutes: number,
  language: Language
): string {
  const isHant = isTraditionalChineseLanguage(language);
  const isZh = isChineseLanguage(language);
  if (isSpanishLanguage(language)) {
    const label = type === 'single_leg' ? 'Medio loto' : 'Loto completo';
    return `🧘 Meditación (${label}) ${minutes}min`;
  }
  if (!isZh) {
    const label = type === 'single_leg' ? 'Single-leg' : 'Cross-legged';
    return `🧘 Meditation (${label}) ${minutes}min`;
  }
  const label = isHant
    ? (type === 'single_leg' ? '單盤' : '雙盤')
    : (type === 'single_leg' ? '单盘' : '双盘');
  return isHant ? `🧘 打坐(${label}) ${minutes}分鐘` : `🧘 打坐(${label}) ${minutes}分钟`;
}

function formatChantingSummaryLine(language: Language): string {
  if (isSpanishLanguage(language)) return '📿 Mantra / Canto (+10 pts Zen)';
  if (isTraditionalChineseLanguage(language)) return '📿 誦經 (+10功德)';
  if (isChineseLanguage(language)) return '📿 诵经 (+10功德)';
  return '📿 Mantra / Chanting (+10 Zen pts)';
}

function formatListeningSummaryLine(language: Language): string {
  if (isSpanishLanguage(language)) return '🎧 Audio de Sabiduría (+5 pts Zen)';
  if (isTraditionalChineseLanguage(language)) return '🎧 聽經 (+5功德)';
  if (isChineseLanguage(language)) return '🎧 听经 (+5功德)';
  return '🎧 Wisdom Audio (+5 Zen pts)';
}

function formatStandingSummaryLine(minutes: number, language: Language): string {
  if (isSpanishLanguage(language)) return `🧍 Qigong de Pie ${minutes}min`;
  if (isTraditionalChineseLanguage(language)) return `🧍 站樁 ${minutes}分鐘`;
  if (isChineseLanguage(language)) return `🧍 站桩 ${minutes}分钟`;
  return `🧍 Standing Qigong ${minutes}min`;
}

export function mergeAutoPracticeIntoNotes(
  existingNotes: string | undefined,
  patch: DailyCheckInPracticePatch,
  language: Language
): string | undefined {
  const lines =
    typeof existingNotes === 'string' && existingNotes.length > 0
      ? existingNotes
          .split('\n')
          .map((line) => line.trimEnd())
          .filter((line) => line.trim().length > 0)
      : [];

  if (patch.meditation) {
    const mins = Math.max(1, Math.round(finitePos(patch.meditationMinutes) || 5));
    const nextMedLine = formatMeditationSummaryLine(
      patch.meditationType || 'cross_leg',
      mins,
      language
    );
    const medIdx = lines.findIndex((line) => line.startsWith('🧘'));
    if (medIdx >= 0) {
      lines[medIdx] = nextMedLine;
    } else {
      lines.push(nextMedLine);
    }
  }

  const standMins = Math.round(finitePos(patch.standingMeditationMinutes));
  if (patch.standingMeditation && standMins > 0) {
    const nextStandLine = formatStandingSummaryLine(
      standMins,
      language
    );
    const standIdx = lines.findIndex((line) => line.startsWith('🧍'));
    if (standIdx >= 0) {
      lines[standIdx] = nextStandLine;
    } else {
      lines.push(nextStandLine);
    }
  }

  if (patch.scriptureChanting && !lines.some((line) => line.startsWith('📿'))) {
    lines.push(formatChantingSummaryLine(language));
  }

  if (patch.scriptureListening && !lines.some((line) => line.startsWith('🎧'))) {
    lines.push(formatListeningSummaryLine(language));
  }

  if (lines.length === 0) return undefined;
  return lines.join('\n');
}

export interface MissingPracticeAdditions {
  addMeditationDeltaMinutes: number;
  addStandingDeltaMinutes: number;
  addChanting: boolean;
  addListening: boolean;
}

export function computeMissingPracticeAdditions(params: {
  today: string;
  existingPractices: PracticeRecord[];
  desired: {
    meditation: boolean;
    meditationMinutes: number | null;
    standingMeditation: boolean;
    standingMeditationMinutes: number | null;
    scriptureChanting: boolean;
    scriptureListening: boolean;
  };
}): MissingPracticeAdditions {
  const { today, existingPractices, desired } = params;
  const safeExisting = Array.isArray(existingPractices) ? existingPractices : [];
  const todayPractices = safeExisting.filter((r) => r && r.date === today);

  const existingMedTotal = todayPractices
    .filter((r) => r.type === 'meditation')
    .reduce((sum, r) => sum + finitePos(r.duration), 0);
  const existingStandTotal = todayPractices
    .filter((r) => r.type === 'standing_meditation')
    .reduce((sum, r) => sum + finitePos(r.duration), 0);

  const hasChantingToday = todayPractices.some(
    (r) => r.type === 'scripture_chanting'
  );
  const hasListeningToday = todayPractices.some(
    (r) => r.type === 'scripture_listening'
  );

  const desiredMedMins = desired.meditation ? finitePos(desired.meditationMinutes) : 0;
  const desiredStandMins = desired.standingMeditation
    ? finitePos(desired.standingMeditationMinutes)
    : 0;

  return {
    addMeditationDeltaMinutes:
      desiredMedMins > existingMedTotal ? desiredMedMins - existingMedTotal : 0,
    addStandingDeltaMinutes:
      desiredStandMins > existingStandTotal
        ? desiredStandMins - existingStandTotal
        : 0,
    addChanting: Boolean(desired.scriptureChanting && !hasChantingToday),
    addListening: Boolean(desired.scriptureListening && !hasListeningToday),
  };
}
