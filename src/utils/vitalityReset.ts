import {
  addLocalDays,
  getLocalDateString,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export type VitalityProfile = 'classic_male' | 'female_cycle';

/**
 * Guardrail: Upward Jing-to-Qi breath-retention / arousal transmutation targets male circadian
 * morning rhythm; disabled for female cycle-safe mode to protect pelvic-floor & HPO axis balance.
 */
export function isVitalityResetAllowed(profile?: VitalityProfile): boolean {
  return profile !== 'female_cycle';
}
export type VitalityIntentionId = 'deep_work' | 'training' | 'study' | 'calm_mind';
export type VitalityStageId = 'cool_calm' | 'ascending_breath' | 'focus_anchor';
export type BreathCuePhase = 'inhale' | 'hold' | 'exhale';

export interface VitalityResetRecord {
  id: string;
  date: string;
  timestamp: number;
  durationSec: number;
  intention: VitalityIntentionId;
  hour: number;
}

export interface VitalityStageMeta {
  id: VitalityStageId;
  startRatio: number;
  endRatio: number;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  subtitleZh: string;
  subtitleEn: string;
  subtitleEs: string;
}

export interface VitalityIntentionMeta {
  id: VitalityIntentionId;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
}

export interface VitalityPhaseSnapshot {
  stage: VitalityStageMeta;
  stageIndex: number;
  progress: number;
  remainingSec: number;
  breathPhase: BreathCuePhase;
  breathSecondsLeft: number;
}

export interface VitalityStats {
  totalCount: number;
  todayCount: number;
  totalMinutes: number;
  currentStreak: number;
}

export const VITALITY_STAGES: VitalityStageMeta[] = [
  {
    id: 'cool_calm',
    startRatio: 0,
    endRatio: 0.35,
    icon: '🌬️',
    titleZh: '稳息降温 · 安神定心',
    titleEn: 'Calm & Steady Breath',
    titleEs: 'Calma y Respiración',
    subtitleZh: '放缓呼吸至 4-4-8 长呼气，让躁动与杂念随呼气下沉消散',
    subtitleEn: 'Slow 4-4-8 exhale calms nervous-system arousal and settles urge waves',
    subtitleEs: 'Exhala lento en 4-4-8 para calmar el impulso y centrar la mente',
  },
  {
    id: 'ascending_breath',
    startRatio: 0.35,
    endRatio: 0.95,
    icon: '🔆',
    titleZh: '炼精化气 · 升清降浊',
    titleEn: 'Ascending Vitality',
    titleEs: 'Transmutación Vital',
    subtitleZh: '吸气时观想清气沿脊柱轻柔上行至眉心清明，守而不追、转化清明',
    subtitleEn: 'Channel morning vitality up along your posture into calm mental clarity',
    subtitleEs: 'Canaliza la energía matinal hacia tu postura y claridad mental',
  },
  {
    id: 'focus_anchor',
    startRatio: 0.95,
    endRatio: 1.0,
    icon: '🧭',
    titleZh: '凝神立志 · 归于正事',
    titleEn: 'Anchor Daily Focus',
    titleEs: 'Ancla tu Enfoque',
    subtitleZh: '收敛精神准备开启今日创造、训练或专注研习，念起即觉、觉之即转',
    subtitleEn: 'Lock this clean vitality into today’s highest-value focus or training goal',
    subtitleEs: 'Dirige esta vitalidad limpia hacia tu prioridad principal del día',
  },
];

export const VITALITY_INTENTIONS: VitalityIntentionMeta[] = [
  {
    id: 'deep_work',
    icon: '🎯',
    titleZh: '深度创造 · 专注办公',
    titleEn: 'Deep Work',
    titleEs: 'Trabajo Profundo',
  },
  {
    id: 'training',
    icon: '🏋️',
    titleZh: '强身健体 · 挥汗自律',
    titleEn: 'Training',
    titleEs: 'Entreno',
  },
  {
    id: 'study',
    icon: '📚',
    titleZh: '静心研读 · 精进学业',
    titleEn: 'Study & Craft',
    titleEs: 'Estudio',
  },
  {
    id: 'calm_mind',
    icon: '🪷',
    titleZh: '清净定力 · 从容一天',
    titleEn: 'Calm Clarity',
    titleEs: 'Serenidad',
  },
];

export const FEMALE_VITALITY_STAGES: VitalityStageMeta[] = [
  {
    id: 'cool_calm',
    startRatio: 0,
    endRatio: 0.35,
    icon: '🌸',
    titleZh: '温心定息 · 舒肝解郁',
    titleEn: 'Soft Heart Breath',
    titleEs: 'Respiración Suave',
    subtitleZh: '温和的 4-2-6 自然腹式呼吸，抚平晨间焦虑、荷尔蒙起伏与紧绷感',
    subtitleEn: 'Gentle 4-2-6 diaphragmatic flow settles morning tension and mood swings',
    subtitleEs: 'Flujo 4-2-6 suave que calma la tensión matinal',
  },
  {
    id: 'ascending_breath',
    startRatio: 0.35,
    endRatio: 0.95,
    icon: '🌺',
    titleZh: '养血调气 · 温养中焦',
    titleEn: 'Nourish & Balance',
    titleEs: 'Nutrir y Equilibrar',
    subtitleZh: '掌心温热小腹与心口，柔和行气养血（非生理期适用；经期请一键暂停）',
    subtitleEn: 'Soft belly-and-heart warmth balances hormonal rhythm (pause during menstruation)',
    subtitleEs: 'Calma el centro abdominal y equilibra el ciclo (pausar durante la regla)',
  },
  {
    id: 'focus_anchor',
    startRatio: 0.95,
    endRatio: 1.0,
    icon: '🪷',
    titleZh: '清宁归元 · 笃定从容',
    titleEn: 'Radiant Clarity',
    titleEs: 'Claridad Serena',
    subtitleZh: '以不疾不徐的安定心力开启今日工作、创作或温和伸展',
    subtitleEn: 'Step into deep work, creative craft, or gentle movement with grounded calm',
    subtitleEs: 'Inicia tu día de trabajo o movimiento con calma firme',
  },
];

const BREATH_CYCLE_SEC = 16; // Classic 4s inhale + 4s hold + 8s exhale
const FEMALE_BREATH_CYCLE_SEC = 12; // Gentle 4s inhale + 2s pause + 6s exhale

/**
 * Pure snapshot helper for Morning Vitality Reset guided breathwork session.
 */
export function getVitalityPhaseAt(
  elapsedSec: number,
  totalSec: number,
  profile: VitalityProfile = 'classic_male'
): VitalityPhaseSnapshot {
  const safeTotal = Number.isFinite(totalSec) ? Math.max(60, totalSec) : 60;
  const safeElapsed = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const clampedElapsed = Math.max(0, Math.min(safeTotal, safeElapsed));
  const progress = clampedElapsed / safeTotal;
  const stages = profile === 'female_cycle' ? FEMALE_VITALITY_STAGES : VITALITY_STAGES;

  let stageIndex = stages.findIndex(
    (s) => progress >= s.startRatio && progress < s.endRatio
  );
  if (stageIndex < 0) stageIndex = stages.length - 1;

  const isFemale = profile === 'female_cycle';
  const cycleLen = isFemale ? FEMALE_BREATH_CYCLE_SEC : BREATH_CYCLE_SEC;
  const holdEnd = isFemale ? 6 : 8;
  const cyclePos = clampedElapsed % cycleLen;
  let breathPhase: BreathCuePhase = 'exhale';
  let breathSecondsLeft = cycleLen - cyclePos;
  if (cyclePos < 4) {
    breathPhase = 'inhale';
    breathSecondsLeft = Math.max(1, Math.ceil(4 - cyclePos));
  } else if (cyclePos < holdEnd) {
    breathPhase = 'hold';
    breathSecondsLeft = Math.max(1, Math.ceil(holdEnd - cyclePos));
  } else {
    breathPhase = 'exhale';
    breathSecondsLeft = Math.max(1, Math.ceil(cycleLen - cyclePos));
  }

  return {
    stage: stages[stageIndex],
    stageIndex,
    progress,
    remainingSec: Math.max(0, Math.ceil(safeTotal - clampedElapsed)),
    breathPhase,
    breathSecondsLeft,
  };
}

/**
 * Aggregates count, today completions, minutes, and consecutive-day streak for vitality resets.
 */
export function computeVitalityStats(
  records: readonly VitalityResetRecord[],
  todayDate: string = getLocalDateString()
): VitalityStats {
  const safeRecords = Array.isArray(records)
    ? records.filter((r): r is VitalityResetRecord => Boolean(r) && typeof r === 'object' && typeof r.date === 'string')
    : [];
  const safeToday = typeof todayDate === 'string' && todayDate.length > 0 ? todayDate : getLocalDateString();

  const totalCount = safeRecords.length;
  const todayCount = safeRecords.filter((r) => r.date === safeToday).length;
  const totalSeconds = safeRecords.reduce(
    (sum, r) => sum + (typeof r.durationSec === 'number' && Number.isFinite(r.durationSec) && r.durationSec > 0 ? r.durationSec : 0),
    0
  );
  const totalMinutes = Math.round(totalSeconds / 60);

  const uniqueDates = new Set(safeRecords.map((r) => r.date));
  let currentStreak = 0;
  let cursor = uniqueDates.has(safeToday) ? safeToday : addLocalDays(safeToday, -1);
  while (uniqueDates.has(cursor) && currentStreak < 3650) {
    currentStreak += 1;
    const nextCursor = addLocalDays(cursor, -1);
    if (nextCursor === cursor) break;
    cursor = nextCursor;
  }

  return {
    totalCount,
    todayCount,
    totalMinutes,
    currentStreak,
  };
}

const VITALITY_HANT_CHAR_MAP: Record<string, string> = {
  与: '與',
  专: '專',
  业: '業',
  习: '習',
  于: '於',
  从: '從',
  体: '體',
  养: '養',
  净: '淨',
  准: '準',
  创: '創',
  办: '辦',
  动: '動',
  启: '啟',
  备: '備',
  学: '學',
  宁: '寧',
  尔: '爾',
  开: '開',
  强: '強',
  归: '歸',
  敛: '斂',
  时: '時',
  暂: '暫',
  杂: '雜',
  气: '氣',
  浊: '濁',
  温: '溫',
  炼: '煉',
  热: '熱',
  稳: '穩',
  笃: '篤',
  紧: '緊',
  练: '練',
  经: '經',
  绷: '繃',
  缓: '緩',
  虑: '慮',
  观: '觀',
  觉: '覺',
  让: '讓',
  训: '訓',
  请: '請',
  读: '讀',
  调: '調',
  转: '轉',
  轻: '輕',
  进: '進',
  适: '適',
  郁: '鬱',
  键: '鍵',
  长: '長',
  间: '間',
  随: '隨',
  静: '靜',
};

const VITALITY_HANT_REGEX = new RegExp(`[${Object.keys(VITALITY_HANT_CHAR_MAP).join('')}]`, 'g');

/**
 * Converts vitality reset Chinese copy to Traditional Chinese while preserving 荷爾蒙.
 */
export function toZhHantVitalityText(text: string): string {
  if (!text) return '';
  return text.replace(VITALITY_HANT_REGEX, (ch) => VITALITY_HANT_CHAR_MAP[ch] ?? ch);
}

type VitalityLocaleKey =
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

export const VITALITY_PROFILE_TAB_I18N: Record<
  VitalityLocaleKey,
  Record<VitalityProfile, string>
> = {
  zh: { classic_male: '☯️ 男性专属 · 炼精化气', female_cycle: '🌸 女性护航 · 已禁用' },
  'zh-Hant': { classic_male: '☯️ 男性專屬 · 煉精化氣', female_cycle: '🌸 女性護航 · 已禁用' },
  en: { classic_male: '☯️ Male · Vitality', female_cycle: '🌸 Female · Disabled' },
  es: { classic_male: '☯️ Masculino · Vitalidad', female_cycle: '🌸 Femenino · Desactivado' },
  ja: { classic_male: '☯️ 男性向け・養生法', female_cycle: '🌸 女性ケア・停止中' },
  ko: { classic_male: '☯️ 남성 전용 · 정기 수련', female_cycle: '🌸 여성 보호 · 비활성' },
  fr: { classic_male: '☯️ Homme · Vitalité', female_cycle: '🌸 Femme · Désactivé' },
  de: { classic_male: '☯️ Männer · Vitalität', female_cycle: '🌸 Frauen · Deaktiviert' },
  pt: { classic_male: '☯️ Masculino · Vitalidade', female_cycle: '🌸 Feminino · Desativado' },
  it: { classic_male: '☯️ Uomo · Vitalità', female_cycle: '🌸 Donna · Disattivato' },
  ru: { classic_male: '☯️ Мужской · Энергия', female_cycle: '🌸 Женский · Отключено' },
  ar: { classic_male: '☯️ للرجال · الحيوية', female_cycle: '🌸 للنساء · معطّل' },
  hi: { classic_male: '☯️ पुरुष · ऊर्जा साधना', female_cycle: '🌸 महिला · निष्क्रिय' },
  th: { classic_male: '☯️ ชาย · ฟื้นฟูพลัง', female_cycle: '🌸 หญิง · ปิดใช้งาน' },
  vi: { classic_male: '☯️ Nam giới · Dưỡng khí', female_cycle: '🌸 Nữ giới · Đã tắt' },
  id: { classic_male: '☯️ Pria · Vitalitas', female_cycle: '🌸 Wanita · Nonaktif' },
};

function resolveVitalityLocale(language?: string): VitalityLocaleKey {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const norm = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(VITALITY_PROFILE_TAB_I18N, norm)
    ? (norm as VitalityLocaleKey)
    : 'en';
}

/**
 * Resolves the Vitality Transmutation modal profile tab label across all 16 locales.
 */
export function localizeVitalityProfileTab(
  profile: VitalityProfile,
  language?: string
): string {
  const loc = resolveVitalityLocale(language);
  const dict = VITALITY_PROFILE_TAB_I18N[loc] ?? VITALITY_PROFILE_TAB_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, profile)
    ? dict[profile]
    : VITALITY_PROFILE_TAB_I18N.en.classic_male;
}
