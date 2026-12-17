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

type AutoSyncNoteLocaleKey =
  | 'zh'
  | 'zh-Hant'
  | 'en'
  | 'es'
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

interface AutoSyncNoteCopy {
  meditation: (type: MeditationType, minutes: number) => string;
  chanting: string;
  listening: string;
  standing: (minutes: number) => string;
}

const AUTO_SYNC_NOTE_COPY: Record<AutoSyncNoteLocaleKey, AutoSyncNoteCopy> = {
  zh: {
    meditation: (type, minutes) =>
      `🧘 打坐(${type === 'single_leg' ? '单盘' : '双盘'}) ${minutes}分钟`,
    chanting: '📿 诵经 (+10功德)',
    listening: '🎧 听经 (+5功德)',
    standing: (minutes) => `🧍 站桩 ${minutes}分钟`,
  },
  'zh-Hant': {
    meditation: (type, minutes) =>
      `🧘 打坐(${type === 'single_leg' ? '單盤' : '雙盤'}) ${minutes}分鐘`,
    chanting: '📿 誦經 (+10功德)',
    listening: '🎧 聽經 (+5功德)',
    standing: (minutes) => `🧍 站樁 ${minutes}分鐘`,
  },
  en: {
    meditation: (type, minutes) =>
      `🧘 Meditation (${type === 'single_leg' ? 'Single-leg' : 'Cross-legged'}) ${minutes}min`,
    chanting: '📿 Mantra / Chanting (+10 Zen pts)',
    listening: '🎧 Wisdom Audio (+5 Zen pts)',
    standing: (minutes) => `🧍 Standing Qigong ${minutes}min`,
  },
  es: {
    meditation: (type, minutes) =>
      `🧘 Meditación (${type === 'single_leg' ? 'Medio loto' : 'Loto completo'}) ${minutes}min`,
    chanting: '📿 Mantra / Canto (+10 pts Zen)',
    listening: '🎧 Audio de Sabiduría (+5 pts Zen)',
    standing: (minutes) => `🧍 Qigong de Pie ${minutes}min`,
  },
  ja: {
    meditation: (type, minutes) =>
      `🧘 瞑想（${type === 'single_leg' ? '半跏・片脚組み' : '結跏・両脚組み'}）${minutes}分`,
    chanting: '📿 読経・念仏（+10 功徳ポイント）',
    listening: '🎧 経典リスニング（+5 功徳ポイント）',
    standing: (minutes) => `🧍 立ち禅・站椿 ${minutes}分`,
  },
  ko: {
    meditation: (type, minutes) =>
      `🧘 좌선 명상 (${type === 'single_leg' ? '반가부좌' : '결가부좌'}) ${minutes}분`,
    chanting: '📿 독경 · 염불 (+10 선 포인트)',
    listening: '🎧 경전 듣기 (+5 선 포인트)',
    standing: (minutes) => `🧍 기공 서기 명상 ${minutes}분`,
  },
  fr: {
    meditation: (type, minutes) =>
      `🧘 Méditation (${type === 'single_leg' ? 'Demi-lotus' : 'Lotus complet'}) ${minutes} min`,
    chanting: '📿 Mantra / Récitation (+10 pts Zen)',
    listening: '🎧 Audio de Sagesse (+5 pts Zen)',
    standing: (minutes) => `🧍 Qigong debout ${minutes} min`,
  },
  de: {
    meditation: (type, minutes) =>
      `🧘 Meditation (${type === 'single_leg' ? 'Halblotus' : 'Lotussitz'}) ${minutes} Min.`,
    chanting: '📿 Mantra / Rezitation (+10 Zen-Pkt.)',
    listening: '🎧 Weisheits-Audio (+5 Zen-Pkt.)',
    standing: (minutes) => `🧍 Stehendes Qigong ${minutes} Min.`,
  },
  pt: {
    meditation: (type, minutes) =>
      `🧘 Meditação (${type === 'single_leg' ? 'Meio lótus' : 'Lótus completo'}) ${minutes} min`,
    chanting: '📿 Mantra / Recitação (+10 pts Zen)',
    listening: '🎧 Áudio de Sabedoria (+5 pts Zen)',
    standing: (minutes) => `🧍 Qigong em pé ${minutes} min`,
  },
  it: {
    meditation: (type, minutes) =>
      `🧘 Meditazione (${type === 'single_leg' ? 'Mezzo loto' : 'Loto completo'}) ${minutes} min`,
    chanting: '📿 Mantra / Recitazione (+10 pt Zen)',
    listening: '🎧 Audio di Saggezza (+5 pt Zen)',
    standing: (minutes) => `🧍 Qigong in piedi ${minutes} min`,
  },
  ru: {
    meditation: (type, minutes) =>
      `🧘 Медитация (${type === 'single_leg' ? 'Полулотос' : 'Полный лотос'}) ${minutes} мин`,
    chanting: '📿 Мантра / Чтение сутр (+10 очк. Дзен)',
    listening: '🎧 Аудио сутр (+5 очк. Дзен)',
    standing: (minutes) => `🧍 Столбовая практика (Чжанчжуан) ${minutes} мин`,
  },
  ar: {
    meditation: (type, minutes) =>
      `🧘 تأمل (${type === 'single_leg' ? 'نصف لوتس' : 'لوتس كامل'}) ${minutes} د`,
    chanting: '📿 ترتيل / ذكر (+10 نقاط زن)',
    listening: '🎧 استماع للحكمة (+5 نقاط زن)',
    standing: (minutes) => `🧍 تشي كونغ واقف ${minutes} د`,
  },
  hi: {
    meditation: (type, minutes) =>
      `🧘 ध्यान (${type === 'single_leg' ? 'अर्ध पद्मासन' : 'पद्मासन'}) ${minutes} मि`,
    chanting: '📿 मंत्र / पाठ (+10 ज़ेन अंक)',
    listening: '🎧 ज्ञान श्रवण (+5 ज़ेन अंक)',
    standing: (minutes) => `🧍 स्थिर चीगोंग अभ्यास ${minutes} मि`,
  },
  th: {
    meditation: (type, minutes) =>
      `🧘 นั่งสมาธิ (${type === 'single_leg' ? 'พับเพียบ/ขัดสมาธิชั้นเดียว' : 'ขัดสมาธิเพชร'}) ${minutes} นาที`,
    chanting: '📿 สวดมนต์ / ภาวนา (+10 แต้มเซน)',
    listening: '🎧 ฟังพระสูตร (+5 แต้มเซน)',
    standing: (minutes) => `🧍 ยืนสมาธิชี่กง ${minutes} นาที`,
  },
  vi: {
    meditation: (type, minutes) =>
      `🧘 Tọa thiền (${type === 'single_leg' ? 'Bán già' : 'Kiết già'}) ${minutes} phút`,
    chanting: '📿 Tụng kinh / Niệm Phật (+10 điểm Thiền)',
    listening: '🎧 Nghe kinh điển (+5 điểm Thiền)',
    standing: (minutes) => `🧍 Thiền đứng (Trạm trang) ${minutes} phút`,
  },
  id: {
    meditation: (type, minutes) =>
      `🧘 Meditasi (${type === 'single_leg' ? 'Setengah teratai' : 'Teratai penuh'}) ${minutes} mnt`,
    chanting: '📿 Mantra / Pelafalan (+10 poin Zen)',
    listening: '🎧 Audio Kebijaksanaan (+5 poin Zen)',
    standing: (minutes) => `🧍 Qigong berdiri ${minutes} mnt`,
  },
};

function resolveAutoSyncNoteLocale(language: Language | string): AutoSyncNoteLocaleKey {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const normalized = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(AUTO_SYNC_NOTE_COPY, normalized)
    ? (normalized as AutoSyncNoteLocaleKey)
    : 'en';
}

function formatMeditationSummaryLine(
  type: MeditationType,
  minutes: number,
  language: Language
): string {
  return AUTO_SYNC_NOTE_COPY[resolveAutoSyncNoteLocale(language)].meditation(type, minutes);
}

function formatChantingSummaryLine(language: Language): string {
  return AUTO_SYNC_NOTE_COPY[resolveAutoSyncNoteLocale(language)].chanting;
}

function formatListeningSummaryLine(language: Language): string {
  return AUTO_SYNC_NOTE_COPY[resolveAutoSyncNoteLocale(language)].listening;
}

function formatStandingSummaryLine(minutes: number, language: Language): string {
  return AUTO_SYNC_NOTE_COPY[resolveAutoSyncNoteLocale(language)].standing(minutes);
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
