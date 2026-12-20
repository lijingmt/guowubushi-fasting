import type { ActiveFastingState, FastingGoal, FastingSession, FastingTier, MealQualityTag, PauseReason, UserSettings } from '../types';
import {
  addLocalDays,
  getLocalDateString,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
  parseLocalDate,
} from './date';

export interface FastingTierMeta {
  id: FastingTier;
  cutoffHour: number;
  fastingHours: number;
  eatingHours: number;
  ratio: string;
  unlockDays: number;
  nameZh: string;
  nameEn: string;
  nameEs: string;
  windowZh: string;
  windowEn: string;
  windowEs: string;
  descZh: string;
  descEn: string;
  descEs: string;
}

export const FASTING_TIERS: Record<FastingTier, FastingTierMeta> = {
  beginner: {
    id: 'beginner',
    cutoffHour: 18,
    fastingHours: 14,
    eatingHours: 10,
    ratio: '14:10',
    unlockDays: 0,
    nameZh: '初阶·晚清',
    nameEn: 'Gentle Dusk',
    nameEs: 'Inicio Suave',
    windowZh: '18:00 止食',
    windowEn: 'Finish by 6:00 PM',
    windowEs: 'Hasta las 18:00',
    descZh: '温和适应轻断食节律，戒掉夜宵与晚间高热饮食',
    descEn: 'Ease into circadian fasting by ending late-night eating by 6:00 PM.',
    descEs: 'Empieza el ayuno circadiano terminando de comer antes de las 18:00.',
  },
  intermediate: {
    id: 'intermediate',
    cutoffHour: 15,
    fastingHours: 16,
    eatingHours: 8,
    ratio: '16:8',
    unlockDays: 7,
    nameZh: '中阶·申时',
    nameEn: 'Afternoon Balance',
    nameEs: 'Equilibrio 16:8',
    windowZh: '15:00 止食',
    windowEn: 'Finish by 3:00 PM',
    windowEs: 'Hasta las 15:00',
    descZh: '经典 16:8 代谢区间，平衡燃脂与日常精力（建议满7天进阶）',
    descEn: 'Popular 16:8 early time-restricted window for steady daytime energy.',
    descEs: 'Ventana temprana 16:8 para mantener energía estable durante el día.',
  },
  classic: {
    id: 'classic',
    cutoffHour: 13,
    fastingHours: 18,
    eatingHours: 6,
    ratio: '18:6',
    unlockDays: 14,
    nameZh: '高阶·过午',
    nameEn: 'Classic Noon Fast',
    nameEs: 'NoonFast Clásico',
    windowZh: '13:00 止食',
    windowEn: 'Finish by 1:00 PM',
    windowEs: 'Hasta las 13:00',
    descZh: '古法过午不食，午时后仅饮清水清茶，身轻神明（建议满14天）',
    descEn: 'Classic NoonFast rhythm — only water & herbal tea after midday.',
    descEs: 'Ritmo clásico NoonFast: solo agua e infusiones después del mediodía.',
  },
  omad: {
    id: 'omad',
    cutoffHour: 13,
    fastingHours: 23,
    eatingHours: 1,
    ratio: '23:1',
    unlockDays: 100,
    nameZh: '极简·日中一食',
    nameEn: 'OMAD · One Meal a Day',
    nameEs: 'OMAD · Una Comida',
    windowZh: '12:00–13:00 一餐',
    windowEn: '12:00–1:00 PM Meal',
    windowEs: '12:00–13:00 Comida',
    descZh: '满100天过午不食或打坐满130小时免费解锁（防新手盲目尝试，注意补水电解质）',
    descEn: 'Free unlock at 100 fasting days or 130h meditation (beginner protection).',
    descEs: 'Gratis tras 100 días de ayuno o 130h de meditación (protección para principiantes).',
  },
};

export const OMAD_UNLOCK_MIN_DAYS = 100;
export const OMAD_UNLOCK_MEDITATION_HOURS = 130;
export const OMAD_UNLOCK_COMBO_DAYS = 100;
export const OMAD_UNLOCK_COMBO_MEDITATION_HOURS = 130;

export interface OmadEligibilityStatus {
  unlocked: boolean;
  unlockedByPath: 'none' | 'meditation_mastery' | 'combo_cultivation';
  completedDays: number;
  meditationMinutes: number;
  meditationHours: number;
  pathAMeditationPct: number;
  pathBDaysPct: number;
  pathBMeditationPct: number;
  remainingMeditationHoursForPathA: number;
  remainingDaysForPathB: number;
  remainingMeditationHoursForPathB: number;
}

/**
 * Mastery gate protecting beginners from jumping into OMAD (23:1) or 24h fasting:
 * unlocks when user completes EITHER >= 100 NoonFast days OR >= 130h total meditation + standing meditation (7,800 min).
 */
export function evaluateOmadEligibility(params: {
  completedDays: number;
  totalMeditationMinutes: number;
  totalStandingMeditationMinutes?: number;
}): OmadEligibilityStatus {
  const safeDays =
    params && typeof params.completedDays === 'number' && Number.isFinite(params.completedDays)
      ? Math.max(0, Math.floor(params.completedDays))
      : 0;
  const safeMedMin =
    params &&
    typeof params.totalMeditationMinutes === 'number' &&
    Number.isFinite(params.totalMeditationMinutes)
      ? Math.max(0, params.totalMeditationMinutes)
      : 0;
  const safeStandMin =
    params &&
    typeof params.totalStandingMeditationMinutes === 'number' &&
    Number.isFinite(params.totalStandingMeditationMinutes)
      ? Math.max(0, params.totalStandingMeditationMinutes)
      : 0;

  const totalMin = safeMedMin + safeStandMin;
  const meditationHours = Math.round((totalMin / 60) * 10) / 10;

  const targetMedMin = OMAD_UNLOCK_MEDITATION_HOURS * 60;
  const meetsDays = safeDays >= OMAD_UNLOCK_MIN_DAYS;
  const meetsMeditation = totalMin >= targetMedMin;
  const unlocked = meetsDays || meetsMeditation;
  const unlockedByPath = meetsMeditation
    ? 'meditation_mastery'
    : meetsDays
    ? 'combo_cultivation'
    : 'none';

  return {
    unlocked,
    unlockedByPath,
    completedDays: safeDays,
    meditationMinutes: Math.round(totalMin),
    meditationHours,
    pathAMeditationPct: Math.min(100, Math.round((totalMin / targetMedMin) * 100)),
    pathBDaysPct: Math.min(100, Math.round((safeDays / OMAD_UNLOCK_MIN_DAYS) * 100)),
    pathBMeditationPct: Math.min(100, Math.round((totalMin / targetMedMin) * 100)),
    remainingMeditationHoursForPathA: Math.max(
      0,
      Math.round(((targetMedMin - totalMin) / 60) * 10) / 10
    ),
    remainingDaysForPathB: Math.max(0, OMAD_UNLOCK_MIN_DAYS - safeDays),
    remainingMeditationHoursForPathB: Math.max(
      0,
      Math.round(((targetMedMin - totalMin) / 60) * 10) / 10
    ),
  };
}

export interface ExtendedFastSafetyLock {
  blocked: boolean;
  reason: 'none' | 'menstrual_cycle' | 'recovery_pause';
}

/**
 * Hard-blocks activating or starting OMAD (23:1) or >=20h extended fasts
 * while the user is in active menstrual cycle rest or a recovery pause pass.
 */
export function evaluateExtendedFastSafetyLock(
  date: Date,
  settings: Pick<
    UserSettings,
    'fastingTier' | 'weeklySchedule' | 'pausePass' | 'cyclePauseActive' | 'cyclePauseUntilDate'
  >
): ExtendedFastSafetyLock {
  const daySchedule = getEffectiveDaySchedule(date, settings);
  if (daySchedule.status === 'paused' && daySchedule.pauseReason === 'period') {
    return { blocked: true, reason: 'menstrual_cycle' };
  }
  if (daySchedule.status === 'paused' && daySchedule.pauseReason === 'recovery') {
    return { blocked: true, reason: 'recovery_pause' };
  }
  return { blocked: false, reason: 'none' };
}

export interface ConsecutiveExtendedFastStatus {
  consecutiveDays: number;
  recent7DayCount: number;
  shouldRecommendRecoveryDay: boolean;
}

/**
 * Evaluates consecutive and trailing 7-day completed extended fasts (>= 22h)
 * to gently suggest a 16:8 / 18:6 or rest recovery day before burnout or electrolyte depletion.
 */
export function evaluateConsecutiveExtendedFasts(
  sessions: readonly FastingSession[],
  now: Date = new Date()
): ConsecutiveExtendedFastStatus {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return { consecutiveDays: 0, recent7DayCount: 0, shouldRecommendRecoveryDay: false };
  }
  const safeNow = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const todayStr = getLocalDateString(safeNow);
  const extendedDates = new Set<string>();

  for (const s of sessions) {
    if (!s || typeof s !== 'object' || s.status !== 'completed') continue;
    const rawHours =
      typeof s.endTime === 'number' &&
      Number.isFinite(s.endTime) &&
      typeof s.startTime === 'number' &&
      Number.isFinite(s.startTime) &&
      s.endTime > s.startTime
        ? (s.endTime - s.startTime) / 3600_000
        : typeof s.durationHours === 'number' && Number.isFinite(s.durationHours)
        ? s.durationHours
        : 0;
    if (rawHours < 22) continue;
    const anchorMs =
      typeof s.endTime === 'number' && Number.isFinite(s.endTime) && s.endTime > 0
        ? s.endTime
        : typeof s.startTime === 'number' && Number.isFinite(s.startTime) && s.startTime > 0
        ? s.startTime
        : 0;
    if (anchorMs <= 0) continue;
    extendedDates.add(getLocalDateString(new Date(anchorMs)));
  }

  let recent7DayCount = 0;
  for (let i = 0; i < 7; i += 1) {
    if (extendedDates.has(addLocalDays(todayStr, -i))) {
      recent7DayCount += 1;
    }
  }

  let consecutiveDays = 0;
  const startOffset = extendedDates.has(todayStr) ? 0 : 1;
  for (let i = startOffset; i < 60; i += 1) {
    if (extendedDates.has(addLocalDays(todayStr, -i))) {
      consecutiveDays += 1;
    } else {
      break;
    }
  }

  return {
    consecutiveDays,
    recent7DayCount,
    shouldRecommendRecoveryDay: consecutiveDays >= 3 || recent7DayCount >= 5,
  };
}

export interface OmadMealWindowPreset {
  id: 'noon' | 'afternoon' | 'evening';
  cutoffHour: number;
  startHour: number;
  labelZh: string;
  labelEn: string;
  labelEs: string;
}

export const OMAD_MEAL_WINDOW_PRESETS: OmadMealWindowPreset[] = [
  { id: 'noon', cutoffHour: 13, startHour: 12, labelZh: '午时 12:00–13:00', labelEn: 'Noon 12–1 PM', labelEs: 'Mediodía 12–13h' },
  { id: 'afternoon', cutoffHour: 16, startHour: 15, labelZh: '申时 15:00–16:00', labelEn: 'Late Lunch 3–4 PM', labelEs: 'Tarde 15–16h' },
  { id: 'evening', cutoffHour: 19, startHour: 18, labelZh: '晚间 18:00–19:00', labelEn: 'Dinner 6–7 PM', labelEs: 'Cena 18–19h' },
];

function formatHour12(hour: number): string {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  const period = normalized >= 12 ? 'PM' : 'AM';
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${h12}:00 ${period}`;
}

/**
 * Formats the 1-hour OMAD meal window ending at `cutoffHour` (clamped to 11..21).
 */
export function formatOmadWindowRange(cutoffHour: number, isZh: boolean): string {
  const safeCutoff = Number.isFinite(cutoffHour)
    ? Math.max(11, Math.min(21, Math.round(cutoffHour)))
    : 13;
  const startHour = safeCutoff - 1;
  if (isZh) {
    return `${String(startHour).padStart(2, '0')}:00–${String(safeCutoff).padStart(2, '0')}:00`;
  }
  return `${formatHour12(startHour)}–${formatHour12(safeCutoff)}`;
}

/**
 * Resolves the effective daily window override for either Pro custom windows or free OMAD 1h presets.
 */
export function resolveEffectiveTierWindow(
  settings: Pick<
    UserSettings,
    'fastingTier' | 'omadMealCutoffHour' | 'customCutoffHour' | 'customFastingHours'
  >,
  isProUnlocked: boolean
): { cutoffHour?: number; fastingHours?: number } | undefined {
  if (!settings || typeof settings !== 'object') return undefined;
  if (
    isProUnlocked &&
    typeof settings.customCutoffHour === 'number' &&
    Number.isFinite(settings.customCutoffHour) &&
    settings.customCutoffHour >= 11 &&
    settings.customCutoffHour <= 21 &&
    typeof settings.customFastingHours === 'number' &&
    Number.isFinite(settings.customFastingHours) &&
    settings.customFastingHours >= 12 &&
    settings.customFastingHours <= 23
  ) {
    return {
      cutoffHour: Math.round(settings.customCutoffHour),
      fastingHours: Math.round(settings.customFastingHours),
    };
  }
  if (settings.fastingTier === 'omad') {
    const safeCutoff =
      typeof settings.omadMealCutoffHour === 'number' &&
      Number.isFinite(settings.omadMealCutoffHour)
        ? Math.max(11, Math.min(21, Math.round(settings.omadMealCutoffHour)))
        : 13;
    return {
      cutoffHour: safeCutoff,
      fastingHours: 23,
    };
  }
  return undefined;
}

export interface FastingGoalMeta {
  id: FastingGoal;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  subtitleZh: string;
  subtitleEn: string;
  subtitleEs: string;
  recommendedTier: FastingTier;
  traditionalMode: boolean;
}

export const FASTING_GOALS: FastingGoalMeta[] = [
  {
    id: 'weight_loss',
    icon: '🍃',
    titleZh: '轻体减脂',
    titleEn: 'Metabolic & Weight Balance',
    titleEs: 'Equilibrio Metabólico',
    subtitleZh: '温和控食，降低晚间热量盈余',
    subtitleEn: 'End late-night eating to support natural fat burn',
    subtitleEs: 'Deja las cenas tardías y apoya la quema de grasa natural',
    recommendedTier: 'beginner',
    traditionalMode: false,
  },
  {
    id: 'gut_sleep',
    icon: '🌙',
    titleZh: '调理肠胃与睡眠',
    titleEn: 'Gut Rest & Deeper Sleep',
    titleEs: 'Digestión y Sueño Profundo',
    subtitleZh: '睡前轻腹休养，次日神清气爽',
    subtitleEn: 'Finish meals earlier so digestion rests before bedtime',
    subtitleEs: 'Cena temprano para descansar la digestión antes de dormir',
    recommendedTier: 'intermediate',
    traditionalMode: false,
  },
  {
    id: 'mindful_discipline',
    icon: '🧭',
    titleZh: '戒晚食自律',
    titleEn: 'Circadian Clarity & Focus',
    titleEs: 'Claridad y Ritmo Diario',
    subtitleZh: '顺应昼夜节律，建立日常掌控感',
    subtitleEn: 'Sync meals with daylight for calm, steady energy',
    subtitleEs: 'Sincroniza tus comidas con la luz del día para tener enfoque',
    recommendedTier: 'intermediate',
    traditionalMode: false,
  },
  {
    id: 'traditional_practice',
    icon: '🪷',
    titleZh: '传统过午修行',
    titleEn: 'Eastern Noon-Fast Tradition',
    titleEs: 'Tradición NoonFast',
    subtitleZh: '严守午后不食、静坐观息与云行脚',
    subtitleEn: 'Classic NoonFast rhythm, Zen sitting & sacred trails',
    subtitleEs: 'Ayuno clásico tras el mediodía, meditación Zen y rutas sagradas',
    recommendedTier: 'classic',
    traditionalMode: true,
  },
];

export type PhysiologicalStageId = 'digestion' | 'steady_glucose' | 'fat_burn' | 'autophagy';

export interface PhysiologicalStageInfo {
  id: PhysiologicalStageId;
  index: number;
  minHours: number;
  maxHours: number;
  titleZh: string;
  titleEn: string;
  shortZh: string;
  shortEn: string;
  detailZh: string;
  detailEn: string;
  color: string;
  stageProgress: number;
  overallProgress: number;
}

const STAGE_DEFS: Omit<PhysiologicalStageInfo, 'index' | 'stageProgress' | 'overallProgress'>[] = [
  {
    id: 'digestion',
    minHours: 0,
    maxHours: 4,
    titleZh: '消化蓄能',
    titleEn: 'Digestion',
    shortZh: '消化期',
    shortEn: 'Digest',
    detailZh: '胃部正在消化最近一餐，适度饮温水有助于平稳过渡',
    detailEn: 'Body is finishing digestion; warm water keeps transitions gentle.',
    color: '#6E8F7B',
  },
  {
    id: 'steady_glucose',
    minHours: 4,
    maxHours: 12,
    titleZh: '血糖平稳',
    titleEn: 'Balanced Glucose',
    shortZh: '稳糖期',
    shortEn: 'Steady',
    detailZh: '胰岛素逐渐回落，身体开始动用肝糖原，肠胃进入休整',
    detailEn: 'Insulin eases down as your digestive tract rests comfortably.',
    color: '#3E6B89',
  },
  {
    id: 'fat_burn',
    minHours: 12,
    maxHours: 16,
    titleZh: '脂肪代谢',
    titleEn: 'Fat Burning',
    shortZh: '燃脂期',
    shortEn: 'Burn',
    detailZh: '代谢逐步切换至脂肪供能，身轻不倦，专注度提升',
    detailEn: 'Metabolism shifts toward fat oxidation with steady energy.',
    color: '#C68B33',
  },
  {
    id: 'autophagy',
    minHours: 16,
    maxHours: 24,
    titleZh: '细胞焕新',
    titleEn: 'Deep Renewal',
    shortZh: '清明期',
    shortEn: 'Clear',
    detailZh: '进入深度轻盈节律与温和自噬整理，神清意明',
    detailEn: 'Entered deep cellular housekeeping and calm mental clarity.',
    color: '#265947',
  },
];

/**
 * Returns physiological fasting stage metadata and progress percentages for elapsed hours.
 * When `targetHours` exceeds 18 (e.g. OMAD 23h or 24h), overallProgress scales up to 24h.
 */
export function getPhysiologicalStage(
  elapsedHours: number,
  targetHours?: number
): PhysiologicalStageInfo {
  const safeHours = Number.isFinite(elapsedHours) ? Math.max(0, elapsedHours) : 0;
  let index = 0;
  if (safeHours >= 16) {
    index = 3;
  } else if (safeHours >= 12) {
    index = 2;
  } else if (safeHours >= 4) {
    index = 1;
  }

  const def = STAGE_DEFS[index];
  const span = Math.max(1, def.maxHours - def.minHours);
  const stageProgress = Math.min(1, Math.max(0, (safeHours - def.minHours) / span));
  const denom =
    typeof targetHours === 'number' && Number.isFinite(targetHours) && targetHours > 18
      ? Math.min(24, targetHours)
      : 18;
  const overallProgress = Math.min(1, safeHours / denom);

  return {
    ...def,
    index,
    stageProgress,
    overallProgress,
  };
}

export interface ShichenInfo {
  index: number;
  nameZh: string;
  nameEn: string;
  range: string;
}

const SHICHEN_LIST: ShichenInfo[] = [
  { index: 0, nameZh: '子时', nameEn: 'Gallbladder (Zi)', range: '23:00-01:00' },
  { index: 1, nameZh: '丑时', nameEn: 'Liver (Chou)', range: '01:00-03:00' },
  { index: 2, nameZh: '寅时', nameEn: 'Lung (Yin)', range: '03:00-05:00' },
  { index: 3, nameZh: '卯时', nameEn: 'Large Intestine (Mao)', range: '05:00-07:00' },
  { index: 4, nameZh: '辰时', nameEn: 'Stomach (Chen)', range: '07:00-09:00' },
  { index: 5, nameZh: '巳时', nameEn: 'Spleen (Si)', range: '09:00-11:00' },
  { index: 6, nameZh: '午时', nameEn: 'Heart (Wu)', range: '11:00-13:00' },
  { index: 7, nameZh: '未时', nameEn: 'Small Intestine (Wei)', range: '13:00-15:00' },
  { index: 8, nameZh: '申时', nameEn: 'Bladder (Shen)', range: '15:00-17:00' },
  { index: 9, nameZh: '酉时', nameEn: 'Kidney (You)', range: '17:00-19:00' },
  { index: 10, nameZh: '戌时', nameEn: 'Pericardium (Xu)', range: '19:00-21:00' },
  { index: 11, nameZh: '亥时', nameEn: 'Triple Burner (Hai)', range: '21:00-23:00' },
];

/**
 * Maps a 0-23 hour to its traditional Chinese 2-hour Shichen.
 */
export function getChineseShichen(hour: number): ShichenInfo {
  const safeHour = Number.isFinite(hour) ? hour : 0;
  const normalized = ((Math.floor(safeHour) % 24) + 24) % 24;
  if (normalized === 23 || normalized === 0) return SHICHEN_LIST[0];
  const idx = Math.floor((normalized + 1) / 2);
  return SHICHEN_LIST[idx] || SHICHEN_LIST[0];
}

export interface SundialRhythmState {
  tier: FastingTierMeta;
  shichen: ShichenInfo;
  mode: 'eating' | 'fasting';
  /** Remaining minutes until cutoff when eating, or remaining minutes when active timer is running */
  countdownMinutes: number;
  /** Elapsed fasting minutes since cutoff (or since activeFasting startTime) */
  fastingElapsedMinutes: number;
  /** Dial completion ratio 0..1 */
  dialProgress: number;
  stage: PhysiologicalStageInfo;
  hasActiveTimer: boolean;
}

/**
 * Computes real-time sundial state using active fasting timer if running, else daily circadian tier schedule.
 */
export function getSundialRhythmState(
  now: Date,
  tierId: FastingTier = 'classic',
  activeFasting?: ActiveFastingState | null,
  customWindow?: { cutoffHour?: number; fastingHours?: number }
): SundialRhythmState {
  const safeNow = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const baseTier =
    typeof tierId === 'string' && Object.prototype.hasOwnProperty.call(FASTING_TIERS, tierId)
      ? FASTING_TIERS[tierId]
      : FASTING_TIERS.classic;
  const rawCutoff = customWindow?.cutoffHour;
  const rawFasting = customWindow?.fastingHours;
  const customCutoff =
    typeof rawCutoff === 'number' && Number.isFinite(rawCutoff) ? Math.round(rawCutoff) : undefined;
  const customFasting =
    typeof rawFasting === 'number' && Number.isFinite(rawFasting) ? Math.round(rawFasting) : undefined;
  const tier: FastingTierMeta =
    customCutoff !== undefined &&
    customCutoff >= 11 &&
    customCutoff <= 21 &&
    customFasting !== undefined &&
    customFasting >= 12 &&
    customFasting <= 23
      ? {
          ...baseTier,
          cutoffHour: customCutoff,
          fastingHours: customFasting,
          eatingHours: 24 - customFasting,
          ratio: `${customFasting}:${24 - customFasting}`,
          windowZh:
            customFasting === 23
              ? `${String(customCutoff - 1).padStart(2, '0')}:00–${String(customCutoff).padStart(2, '0')}:00 一餐`
              : `${String(customCutoff).padStart(2, '0')}:00 止食`,
          windowEn:
            customFasting === 23
              ? `${formatHour12(customCutoff - 1)}–${formatHour12(customCutoff)} Meal`
              : `Finish by ${formatHour12(customCutoff)}`,
          windowEs:
            customFasting === 23
              ? `${String(customCutoff - 1).padStart(2, '0')}:00–${String(customCutoff).padStart(2, '0')}:00 Comida`
              : `Hasta las ${String(customCutoff).padStart(2, '0')}:00`,
        }
      : baseTier;
  const shichen = getChineseShichen(safeNow.getHours());

  if (
    activeFasting &&
    Number.isFinite(activeFasting.startTime) &&
    Number.isFinite(activeFasting.endTime) &&
    activeFasting.startTime > 0 &&
    activeFasting.endTime > activeFasting.startTime
  ) {
    const nowMs = safeNow.getTime();
    const totalMs = activeFasting.endTime - activeFasting.startTime;
    const elapsedMs = Math.max(0, nowMs - activeFasting.startTime);
    const remainingMs = Math.max(0, activeFasting.endTime - nowMs);
    const elapsedHours = elapsedMs / (1000 * 60 * 60);

    return {
      tier,
      shichen,
      mode: 'fasting',
      countdownMinutes: Math.ceil(remainingMs / 60000),
      fastingElapsedMinutes: Math.floor(elapsedMs / 60000),
      dialProgress: Math.min(1, Math.max(0, elapsedMs / totalMs)),
      stage: getPhysiologicalStage(elapsedHours, activeFasting.durationHours),
      hasActiveTimer: true,
    };
  }

  const minutesNow = safeNow.getHours() * 60 + safeNow.getMinutes();
  const fastHours = Math.max(12, Math.min(23, Math.round(tier.fastingHours)));
  const eatStartHour = (tier.cutoffHour + fastHours) % 24;
  const eatStartMinutes = eatStartHour * 60;
  const cutoffMinutes = tier.cutoffHour * 60;
  const isEating =
    eatStartMinutes < cutoffMinutes
      ? minutesNow >= eatStartMinutes && minutesNow < cutoffMinutes
      : minutesNow >= eatStartMinutes || minutesNow < cutoffMinutes;

  if (isEating) {
    const totalEatMinutes = Math.max(1, (24 - fastHours) * 60);
    const remainingToCutoff =
      minutesNow < cutoffMinutes
        ? cutoffMinutes - minutesNow
        : 24 * 60 - minutesNow + cutoffMinutes;
    const elapsedEat = Math.max(0, totalEatMinutes - remainingToCutoff);
    return {
      tier,
      shichen,
      mode: 'eating',
      countdownMinutes: remainingToCutoff,
      fastingElapsedMinutes: 0,
      dialProgress: Math.min(1, Math.max(0, elapsedEat / totalEatMinutes)),
      stage: getPhysiologicalStage(0),
      hasActiveTimer: false,
    };
  }

  // Fasting window: after cutoff today or before eatStartHour (continuing from yesterday's cutoff)
  const elapsedMinutes =
    minutesNow >= cutoffMinutes
      ? minutesNow - cutoffMinutes
      : 24 * 60 - cutoffMinutes + minutesNow;
  const targetFastMinutes = Math.max(1, fastHours * 60);
  const elapsedHours = elapsedMinutes / 60;

  return {
    tier,
    shichen,
    mode: 'fasting',
    countdownMinutes: Math.max(0, targetFastMinutes - elapsedMinutes),
    fastingElapsedMinutes: elapsedMinutes,
    dialProgress: Math.min(1, Math.max(0, elapsedMinutes / targetFastMinutes)),
    stage: getPhysiologicalStage(elapsedHours, fastHours),
    hasActiveTimer: false,
  };
}

/**
 * Recommends the highest unlocked tier for the user's completed days.
 */
export function getRecommendedTier(completedDays: number): FastingTier {
  const safeDays = typeof completedDays === 'number' && Number.isFinite(completedDays) ? completedDays : 0;
  if (safeDays >= FASTING_TIERS.classic.unlockDays) return 'classic';
  if (safeDays >= FASTING_TIERS.intermediate.unlockDays) return 'intermediate';
  return 'beginner';
}

export function formatMinutesHm(totalMinutes: number, zh: boolean): string {
  const safe = Number.isFinite(totalMinutes) ? Math.max(0, Math.floor(totalMinutes)) : 0;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (zh) {
    return `${h}小时${String(m).padStart(2, '0')}分`;
  }
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export interface PauseReasonMeta {
  id: PauseReason;
  icon: string;
  labelZh: string;
  labelEn: string;
  labelEs: string;
}

export const PAUSE_REASONS: PauseReasonMeta[] = [
  { id: 'social', icon: '🍲', labelZh: '聚餐应酬', labelEn: 'Social Meal', labelEs: 'Comida Social' },
  { id: 'period', icon: '🌸', labelZh: '生理期休养', labelEn: 'Cycle Rest', labelEs: 'Descanso Mensual' },
  { id: 'travel', icon: '🧳', labelZh: '差旅奔波', labelEn: 'Travel', labelEs: 'Viaje' },
  { id: 'recovery', icon: '🌿', labelZh: '身体调养', labelEn: 'Recovery', labelEs: 'Recuperación' },
];

export interface EffectiveDaySchedule {
  status: 'paused' | 'rest' | 'active';
  tierId: FastingTier;
  pauseReason?: PauseReason;
}

/**
 * Resolves whether a given calendar day is under a Pause Pass, scheduled Rest Day, or active Fasting Tier.
 */
export function getEffectiveDaySchedule(
  date: Date,
  settings: Pick<
    UserSettings,
    'fastingTier' | 'weeklySchedule' | 'pausePass' | 'cyclePauseActive' | 'cyclePauseUntilDate'
  >
): EffectiveDaySchedule {
  const safeDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const safeSettings =
    settings && typeof settings === 'object' ? settings : ({} as Partial<UserSettings>);
  const fallbackTier: FastingTier =
    typeof safeSettings.fastingTier === 'string' &&
    Object.prototype.hasOwnProperty.call(FASTING_TIERS, safeSettings.fastingTier)
      ? safeSettings.fastingTier
      : 'classic';
  const dateStr = getLocalDateString(safeDate);

  const cycleUntil = safeSettings.cyclePauseUntilDate || '';
  if (
    safeSettings.cyclePauseActive &&
    isValidDateString(cycleUntil) &&
    dateStr >= addLocalDays(cycleUntil, -6) &&
    dateStr <= cycleUntil
  ) {
    return {
      status: 'paused',
      tierId: fallbackTier,
      pauseReason: 'period',
    };
  }

  const pausePass = safeSettings.pausePass;
  if (
    pausePass &&
    pausePass.active &&
    isValidDateString(pausePass.startDate) &&
    isValidDateString(pausePass.endDate) &&
    dateStr >= pausePass.startDate &&
    dateStr <= pausePass.endDate
  ) {
    return {
      status: 'paused',
      tierId: fallbackTier,
      pauseReason: pausePass.reason,
    };
  }

  const weekday = safeDate.getDay();
  const weeklySchedule = safeSettings.weeklySchedule;
  const scheduled =
    weeklySchedule &&
    typeof weeklySchedule === 'object' &&
    Object.prototype.hasOwnProperty.call(weeklySchedule, String(weekday))
      ? weeklySchedule[weekday]
      : undefined;
  if (scheduled === 'rest') {
    return { status: 'rest', tierId: fallbackTier };
  }
  if (
    scheduled === 'beginner' ||
    scheduled === 'intermediate' ||
    scheduled === 'classic' ||
    scheduled === 'omad'
  ) {
    return { status: 'active', tierId: scheduled };
  }

  return { status: 'active', tierId: fallbackTier };
}

/**
 * Expands active Pause Pass date range and scheduled weekly 'rest' weekdays into YYYY-MM-DD protected dates.
 */
export function getProtectedDates(
  settings: Pick<
    UserSettings,
    'pausePass' | 'weeklySchedule' | 'cyclePauseActive' | 'cyclePauseUntilDate'
  >,
  referenceToday: string = getLocalDateString(),
  lookbackDays: number = 400
): string[] {
  if (!settings || typeof settings !== 'object') {
    return [];
  }
  const protectedSet = new Set<string>();
  const safeRefToday = isValidDateString(referenceToday) ? referenceToday : getLocalDateString();
  const safeLookback = Number.isFinite(lookbackDays) ? Math.max(1, Math.min(730, Math.floor(lookbackDays))) : 400;
  const startBoundary = addLocalDays(safeRefToday, -safeLookback);

  const pauseUntil = settings.cyclePauseUntilDate;
  if (
    settings.cyclePauseActive &&
    pauseUntil &&
    isValidDateString(pauseUntil)
  ) {
    const cap = pauseUntil > safeRefToday ? safeRefToday : pauseUntil;
    let cur = addLocalDays(pauseUntil, -6);
    if (cur < startBoundary) cur = startBoundary;
    let guard = 0;
    while (cur <= cap && guard < 14) {
      protectedSet.add(cur);
      cur = addLocalDays(cur, 1);
      guard += 1;
    }
  }

  const pausePass = settings.pausePass;
  if (
    pausePass &&
    pausePass.active &&
    isValidDateString(pausePass.startDate) &&
    isValidDateString(pausePass.endDate) &&
    pausePass.startDate <= pausePass.endDate
  ) {
    let cur = pausePass.startDate < startBoundary ? startBoundary : pausePass.startDate;
    const cap = pausePass.endDate > safeRefToday ? safeRefToday : pausePass.endDate;
    let guard = 0;
    while (cur <= cap && guard < 420) {
      protectedSet.add(cur);
      cur = addLocalDays(cur, 1);
      guard += 1;
    }
  }

  const weekly = settings.weeklySchedule;
  if (weekly && typeof weekly === 'object') {
    const restWeekdays = new Set<number>(
      Object.entries(weekly)
        .filter(([, val]) => val === 'rest')
        .map(([k]) => Number(k))
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    );
    if (restWeekdays.size > 0) {
      const refDay = parseLocalDate(safeRefToday).getDay();
      for (let i = 0; i <= safeLookback; i++) {
        const day = (((refDay - i) % 7) + 7) % 7;
        if (restWeekdays.has(day)) {
          protectedSet.add(addLocalDays(safeRefToday, -i));
        }
      }
    }
  }

  return Array.from(protectedSet).sort();
}

export interface PhysiologicalStageGuide {
  id: PhysiologicalStageId;
  hoursLabel: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  mechanismZh: string;
  mechanismEn: string;
  mechanismEs: string;
  signalsZh: string;
  signalsEn: string;
  signalsEs: string;
  tipZh: string;
  tipEn: string;
  tipEs: string;
}

export const PHYSIOLOGICAL_STAGE_GUIDES: PhysiologicalStageGuide[] = [
  {
    id: 'digestion',
    hoursLabel: '0–4h',
    titleZh: '消化吸收期',
    titleEn: 'Digestion & Absorption',
    titleEs: 'Digestión y Absorción',
    mechanismZh: '胃肠消化餐食，血糖与胰岛素上升并逐步回落，身体优先消耗刚摄入的葡萄糖。',
    mechanismEn: 'Your gut digests your last meal while blood glucose and insulin rise and begin tapering down.',
    mechanismEs: 'El estómago digiere la última comida mientras la glucosa y la insulina suben y empiezan a bajar.',
    signalsZh: '温润饱腹、消化系统忙碌，适合温和散步 10–15 分钟助运脾胃。',
    signalsEn: 'Fullness and digestive warmth; a gentle 10–15 min walk supports gut motility.',
    signalsEs: 'Sensación de saciedad; una caminata suave de 10–15 min ayuda a la digestión.',
    tipZh: '避开剧烈运动，可饮少许温水，不必急于补水冲淡胃液。',
    tipEn: 'Avoid intense workouts; sip small amounts of warm water gently.',
    tipEs: 'Evita ejercicio intenso y bebe agua tibia a sorbos pequeños.',
  },
  {
    id: 'steady_glucose',
    hoursLabel: '4–12h',
    titleZh: '稳糖动用期',
    titleEn: 'Steady Glucose & Glycogen',
    titleEs: 'Glucosa Estable',
    mechanismZh: '血糖回归平稳基线，胰岛素明显下降，肝脏开始动员肌糖原与肝糖原供能。',
    mechanismEn: 'Blood sugar settles to baseline as insulin drops; your liver taps stored glycogen for steady fuel.',
    mechanismEs: 'La glucosa vuelve a su base y baja la insulina; el hígado usa el glucógeno almacenado.',
    signalsZh: '部分人会在第 6–10 小时习惯性口馋（非真正饥饿），常源于日常进食记忆。',
    signalsEn: 'Routine cravings often peak around hours 6–10 from habit rather than true caloric deficit.',
    signalsEs: 'Entre las horas 6 y 10 aparecen antojos por rutina, no por hambre real.',
    tipZh: '喝一杯温开水或淡茶，配合 2 分钟正念呼吸引导即可平稳度过波峰。',
    tipEn: 'Drink warm water or plain herbal tea and ride out cravings with 2 minutes of calm breathing.',
    tipEs: 'Bebe agua tibia o té sin calorías y respira con calma durante 2 minutos.',
  },
  {
    id: 'fat_burn',
    hoursLabel: '12–16h',
    titleZh: '脂肪代谢开关',
    titleEn: 'Fat-Burning Shift',
    titleEs: 'Quema de Grasas',
    mechanismZh: '肝糖原逐渐消耗殆尽，身体开启代谢切换：游离脂肪酸释放增加，轻度生酮供能大脑。',
    mechanismEn: 'Glycogen depletes and your body flips the metabolic switch toward lipolysis and mild ketones.',
    mechanismEs: 'Al agotarse el glucógeno, el cuerpo activa la quema de grasas y cetonas suaves.',
    signalsZh: '肢体轻盈、困倦减少、大脑清晰感逐步上升，可能有轻微口干。',
    signalsEn: 'Lightness, fewer energy crashes, and sharper mental clarity alongside mild thirst.',
    signalsEs: 'Ligereza física, menos somnolencia y mayor claridad mental.',
    tipZh: '足量补水；若微感乏力可饮 1 杯 250ml 温水（仅 0 卡无糖无奶饮品）。',
    tipEn: 'Stay well hydrated with plain water, sparkling water, or unsweetened black coffee/tea.',
    tipEs: 'Hidrátate bien con agua natural, agua con gas o té sin azúcar.',
  },
  {
    id: 'autophagy',
    hoursLabel: '16h+',
    titleZh: '深度自噬清明',
    titleEn: 'Deep Autophagy & Calm',
    titleEs: 'Autofagia Profunda',
    mechanismZh: '细胞自噬修复机制增强，炎症标志物水平下行，生长激素脉冲上升保护肌肉。',
    mechanismEn: 'Cellular housekeeping (autophagy) upregulates while oxidative stress eases and focus peaks.',
    mechanismEs: 'Se intensifica la limpieza celular (autofagia) mientras baja la inflamación.',
    signalsZh: '深度宁静、感官敏感，适合静坐观息与轻柔伸展，忌暴食破戒。',
    signalsEn: 'Deep inner stillness and heightened clarity—ideal for meditation and mindful gentle breaking of fast.',
    signalsEs: 'Serenidad profunda ideal para meditar y preparar una ruptura de ayuno suave.',
    tipZh: '结束时用温水或清汤慢咽复食，前 15 分钟先吃易消化蛋白与少油蔬食。',
    tipEn: 'Break your fast gently with warm water, broth, light protein, and well-chewed cooked veggies.',
    tipEs: 'Rompe el ayuno suavemente con agua tibia, caldo ligero y proteína suave.',
  },
];

export interface CleanFastDrinkItem {
  id: string;
  allowed: boolean;
  icon: string;
  zh: string;
  en: string;
  es: string;
  noteZh: string;
  noteEn: string;
  noteEs: string;
}

export const CLEAN_FAST_DRINKS: CleanFastDrinkItem[] = [
  {
    id: 'water',
    allowed: true,
    icon: '💧',
    zh: '温开水 / 气泡水',
    en: 'Plain & Sparkling Water',
    es: 'Agua Natural o con Gas',
    noteZh: '0 热量，全时段无限推荐',
    noteEn: '0 kcal · Always safe and hydrating',
    noteEs: '0 kcal · Siempre seguro',
  },
  {
    id: 'tea',
    allowed: true,
    icon: '🍵',
    zh: '纯清茶 / 草本花茶',
    en: 'Unsweetened Green / Herbal Tea',
    es: 'Té Verde / Infusiones sin Azúcar',
    noteZh: '不加糖、奶、蜂蜜或果干，温和暖胃',
    noteEn: 'Plain leaves only; skip honey, milk, or sweet fruit',
    noteEs: 'Solo hojas puras; sin miel ni leche',
  },
  {
    id: 'black_coffee',
    allowed: true,
    icon: '☕',
    zh: '纯黑咖啡（无糖无奶）',
    en: 'Black Coffee (No Milk/Sugar)',
    es: 'Café Solo (Sin Leche/Azúcar)',
    noteZh: '可抑制饥饿感，避免下午 2 点后饮用以免影响睡眠',
    noteEn: 'Supports alertness; avoid late afternoon to protect sleep',
    noteEs: 'Aporta enfoque; evítalo por la tarde',
  },
  {
    id: 'break_fast',
    allowed: false,
    icon: '🥛',
    zh: '拿铁 / 蜂蜜水 / 果蔬汁',
    en: 'Latte / Honey Water / Juice / Diet Soda',
    es: 'Café con Leche / Miel / Zumos',
    noteZh: '含糖、蛋白质或代糖刺激胰岛素，会中断纯净断食状态',
    noteEn: 'Sugar, milk, broth calories, or sweeteners stimulate insulin',
    noteEs: 'Azúcares, lácteos o edulcorantes rompen el ayuno limpio',
  },
];

export interface FastingMilestoneTrigger {
  hours: 12 | 16 | 20 | 24;
  triggerAtMs: number;
}

/**
 * Computes future physiological milestone notifications (12h Fat-Burning, 16h Autophagy,
 * 20h Electrolyte Check-In, 24h Full-Day Reset) strictly inside an active fast that lasts
 * beyond each milestone.
 */
export function computeFastingMilestoneTriggers(
  startTimeMs: number,
  durationHours: number,
  nowMs: number = Date.now()
): FastingMilestoneTrigger[] {
  if (!Number.isFinite(startTimeMs) || !Number.isFinite(durationHours) || durationHours <= 0) {
    return [];
  }
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const milestones: Array<12 | 16 | 20 | 24> = [12, 16, 20, 24];
  const out: FastingMilestoneTrigger[] = [];
  for (const hrs of milestones) {
    if (durationHours > hrs) {
      const triggerAtMs = startTimeMs + hrs * 3600_000;
      if (triggerAtMs > safeNow + 5000) {
        out.push({ hours: hrs, triggerAtMs });
      }
    }
  }
  return out;
}

export interface ExtendedFastingProtocol {
  hours: number;
  labelZh: string;
  labelEn: string;
  labelEs: string;
  descZh: string;
  descEn: string;
  descEs: string;
  requiresPro: boolean;
}

export const EXTENDED_FASTING_PROTOCOLS: ExtendedFastingProtocol[] = [
  {
    hours: 14,
    labelZh: '14 小时 · 轻柔入门',
    labelEn: '14:10 Gentle Start',
    labelEs: '14:10 Suave',
    descZh: '平稳适应晚间清腹与夜间血糖回稳',
    descEn: 'Easy evening gut rest & steady overnight recovery',
    descEs: 'Descanso digestivo suave y estable',
    requiresPro: false,
  },
  {
    hours: 16,
    labelZh: '16 小时 · 经典 16:8',
    labelEn: '16:8 Classic Lean',
    labelEs: '16:8 Clásico',
    descZh: '公认黄金轻断食窗口，稳步切入脂肪供能',
    descEn: 'Balanced fat-burn switch and clean metabolic rhythm',
    descEs: 'Ventana dorada de quema de grasa',
    requiresPro: false,
  },
  {
    hours: 18,
    labelZh: '18 小时 · 过午 18:6',
    labelEn: '18:6 Deep Noon',
    labelEs: '18:6 Profundo',
    descZh: '古法过午节律，深度清空肠胃与提升神清气爽',
    descEn: 'Signature NoonFast depth for renewal & clarity',
    descEs: 'Ayuno tras mediodía para máxima claridad',
    requiresPro: false,
  },
  {
    hours: 20,
    labelZh: '20 小时 · 战士 20:4',
    labelEn: '20:4 Warrior',
    labelEs: '20:4 Guerrero',
    descZh: '高阶 4 小时进食窗，延长脂肪氧化与细胞整理',
    descEn: 'Focused 4h nourish window · deeper fat oxidation',
    descEs: 'Ventana compacta de 4h · mayor oxidación',
    requiresPro: false,
  },
  {
    hours: 23,
    labelZh: '23 小时 · 一日一餐 OMAD',
    labelEn: '23:1 OMAD',
    labelEs: '23:1 OMAD',
    descZh: '极简一日一餐节律，适合已稳健进阶者',
    descEn: 'One mindful meal a day · peak digestive focus',
    descEs: 'Una comida al día · enfoque total',
    requiresPro: false,
  },
  {
    hours: 24,
    labelZh: '24 小时 · 全日重启',
    labelEn: '24h Full-Day Reset',
    labelEs: '24h Reinicio Total',
    descZh: '完整昼夜消化休息周期，仅饮水清茶电解质',
    descEn: 'Complete 24-hour gut reset with clean hydration',
    descEs: 'Ciclo completo de descanso digestivo',
    requiresPro: false,
  },
  {
    hours: 36,
    labelZh: '36 小时 · 深度焕新',
    labelEn: '36h Extended Clean',
    labelEs: '36h Renovación Profunda',
    descZh: '深度代谢整理模式，注意补充电解质与倾听体感',
    descEn: 'Deep metabolic reset · monitor electrolytes & sleep',
    descEs: 'Ayuno extendido · cuida hidratación y descanso',
    requiresPro: true,
  },
];

export interface MealQualityTagMeta {
  id: MealQualityTag;
  icon: string;
  zh: string;
  en: string;
  es: string;
  delta: number;
}

export const MEAL_QUALITY_TAG_META: MealQualityTagMeta[] = [
  { id: 'protein', icon: '🥚', zh: '优质蛋白', en: 'High Protein', es: 'Proteína', delta: 20 },
  { id: 'fiber', icon: '🥦', zh: '高纤蔬果', en: 'High Fiber', es: 'Fibra', delta: 20 },
  { id: 'whole_food', icon: '🌾', zh: '全食物少加工', en: 'Whole Foods', es: 'Integral', delta: 15 },
  { id: 'sugar_refined', icon: '🧁', zh: '精制糖/甜饮', en: 'Added Sugar', es: 'Azúcar', delta: -25 },
  { id: 'late_heavy', icon: '🍟', zh: '高油盐/重口', en: 'Heavy/Fried', es: 'Pesada', delta: -20 },
];

export interface MealQualityScoreResult {
  grade: 'A' | 'B' | 'C';
  score: number;
  labelZh: string;
  labelEn: string;
  labelEs: string;
  color: string;
}

/**
 * Scores a meal's fasting-friendliness from nutrient & clean-eating tags (A/B/C).
 */
export function computeMealQualityScore(tags?: readonly MealQualityTag[]): MealQualityScoreResult {
  const uniqueTags = Array.isArray(tags) ? Array.from(new Set(tags)) : [];
  let score = 60;
  for (const tagId of uniqueTags) {
    const meta = MEAL_QUALITY_TAG_META.find((m) => m.id === tagId);
    if (meta) score += meta.delta;
  }
  const clamped = Math.max(0, Math.min(100, score));
  if (clamped >= 75) {
    return {
      grade: 'A',
      score: clamped,
      labelZh: 'A · 稳糖护断食',
      labelEn: 'A · Clean & Steady',
      labelEs: 'A · Óptima',
      color: '#2E7D5B',
    };
  }
  if (clamped >= 50) {
    return {
      grade: 'B',
      score: clamped,
      labelZh: 'B · 均衡适中',
      labelEn: 'B · Balanced',
      labelEs: 'B · Equilibrada',
      color: '#C68B33',
    };
  }
  return {
    grade: 'C',
    score: clamped,
    labelZh: 'C · 易升糖馋饿',
    labelEn: 'C · Craving Trigger',
    labelEs: 'C · Antojo Probable',
    color: '#C0524C',
  };
}

const FASTING_RHYTHM_HANT_CHAR_MAP: Record<string, string> = {
  '与': '與', '专': '專', '严': '嚴', '于': '於', '云': '雲', '仅': '僅', '优': '優', '会': '會',
  '传': '傳', '体': '體', '余': '餘', '倾': '傾', '养': '養', '冲': '衝', '减': '減', '刚': '剛', '剧': '劇',
  '动': '動', '区': '區', '员': '員', '响': '響', '后': '後', '宁': '寧', '导': '導', '尽': '盡', '岛': '島',
  '复': '復', '干': '乾', '并': '並', '应': '應', '开': '開', '张': '張', '强': '強', '归': '歸', '态': '態',
  '惯': '慣', '战': '戰', '护': '護', '换': '換', '摄': '攝', '断': '斷', '时': '時', '昼': '晝',
  '显': '顯', '机': '機', '极': '極', '标': '標', '气': '氣', '汤': '湯', '润': '潤', '渐': '漸',
  '温': '溫', '游': '遊', '满': '滿', '热': '熱', '焕': '煥', '状': '狀', '电': '電', '盐': '鹽',
  '离': '離', '稳': '穩', '简': '簡', '纤': '纖', '纯': '純', '线': '線', '细': '細', '经': '經',
  '结': '結', '统': '統', '肠': '腸', '脉': '脈', '脏': '臟', '脑': '腦', '脚': '腳', '节': '節',
  '荐': '薦', '补': '補', '观': '觀', '认': '認', '议': '議', '记': '記', '许': '許', '调': '調',
  '谢': '謝', '质': '質', '轻': '輕', '过': '過', '运': '運', '进': '進', '适': '適', '释': '釋',
  '铁': '鐵', '钟': '鐘', '长': '長', '门': '門', '间': '間', '阶': '階', '静': '靜', '顺': '順',
  '饥': '饑', '饮': '飲', '饱': '飽', '饿': '餓', '馋': '饞', '黄': '黃',
  '费': '費', '锁': '鎖', '试': '試', '尝': '嘗',
};

/**
 * Converts FastingRhythm Simplified Chinese tiers, stages, goals, shichen labels,
 * clean drinks, and meal scores into Traditional Chinese while preserving 丑時,
 * 系統, and 沖淡.
 */
export function toZhHantFastingRhythmText(input: string): string {
  if (!input) return input;
  const text = input.includes('冲淡') ? input.split('冲淡').join('沖淡') : input;
  let out = '';
  for (const ch of text) {
    out += FASTING_RHYTHM_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}

type FastingRhythmExtendedLocale =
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

type FastingRhythmExtendedDictLocale = Exclude<
  FastingRhythmExtendedLocale,
  'zh' | 'zh-Hant' | 'en' | 'es'
>;

function resolveFastingRhythmLocale(language?: string): FastingRhythmExtendedLocale {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const raw = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
  const base = raw.split('-')[0];
  const canonical = base === 'in' ? 'id' : base;
  if (
    canonical === 'ja' ||
    canonical === 'ko' ||
    canonical === 'fr' ||
    canonical === 'de' ||
    canonical === 'pt' ||
    canonical === 'it' ||
    canonical === 'ru' ||
    canonical === 'ar' ||
    canonical === 'hi' ||
    canonical === 'th' ||
    canonical === 'vi' ||
    canonical === 'id'
  ) {
    return canonical;
  }
  return 'en';
}

export const CLEAN_FAST_DRINKS_I18N: Record<
  FastingRhythmExtendedDictLocale,
  Record<string, { label: string; note: string }>
> = {
  ja: {
    water: {
      label: '白湯・炭酸水（無糖）',
      note: '0 kcal · いつでも安心して水分補給',
    },
    tea: {
      label: '無糖の緑茶・ハーブティー',
      note: '茶葉だけで淹れ、はちみつ・ミルク・甘い果物は加えずに',
    },
    black_coffee: {
      label: 'ブラックコーヒー（無糖・無乳）',
      note: '頭をすっきり保つのに役立ちます。睡眠のため、夕方以降は控えましょう。',
    },
    break_fast: {
      label: 'ラテ・はちみつ水・ジュース・ゼロ炭酸',
      note: '砂糖や牛乳、カロリーのあるスープ、甘味料はインスリンの分泌を促します。',
    },
  },
  ko: {
    water: {
      label: '생수 및 탄산수(무가당)',
      note: '0 kcal · 언제나 안심하고 수분 보충',
    },
    tea: {
      label: '무가당 녹차 · 허브티',
      note: '찻잎만 우려 마시고 꿀, 우유, 단 과일은 넣지 않아요',
    },
    black_coffee: {
      label: '블랙커피(설탕·우유 없음)',
      note: '정신을 맑게 하는 데 도움이 돼요. 숙면을 위해 늦은 오후에는 피하세요.',
    },
    break_fast: {
      label: '라떼 · 꿀물 · 주스 · 제로 탄산음료',
      note: '설탕, 우유, 열량이 있는 국물, 감미료는 인슐린 분비를 자극해요.',
    },
  },
  fr: {
    water: {
      label: 'Eau plate ou gazeuse',
      note: '0 kcal · Toujours sans risque et hydratant',
    },
    tea: {
      label: 'Thé vert ou tisane sans sucre',
      note: 'Infusez uniquement des feuilles, sans miel, lait ni fruits sucrés',
    },
    black_coffee: {
      label: 'Café noir (sans lait ni sucre)',
      note: 'Favorise la vigilance. Évitez d’en prendre en fin d’après-midi pour préserver votre sommeil.',
    },
    break_fast: {
      label: 'Latte, eau miellée, jus ou soda light',
      note: 'Le sucre, le lait, les calories du bouillon ou les édulcorants stimulent la sécrétion d’insuline.',
    },
  },
  de: {
    water: {
      label: 'Stilles Wasser & Sprudel',
      note: '0 kcal · Jederzeit unbedenklich und durstlöschend',
    },
    tea: {
      label: 'Ungesüßter Grün- / Kräutertee',
      note: 'Nur reine Teeblätter verwenden, ohne Honig, Milch oder süßes Obst',
    },
    black_coffee: {
      label: 'Schwarzer Kaffee (ohne Milch/Zucker)',
      note: 'Hält dich wach. Verzichte am späten Nachmittag darauf, damit du gut schläfst.',
    },
    break_fast: {
      label: 'Latte / Honigwasser / Saft / Diät-Limo',
      note: 'Zucker, Milch, kalorienhaltige Brühe oder Süßstoffe regen die Insulinausschüttung an.',
    },
  },
  pt: {
    water: {
      label: 'Água pura ou com gás',
      note: '0 kcal · Sempre uma opção segura e hidratante',
    },
    tea: {
      label: 'Chá verde / de ervas sem açúcar',
      note: 'Use apenas folhas puras, sem mel, leite ou frutas doces',
    },
    black_coffee: {
      label: 'Café preto (sem leite/açúcar)',
      note: 'Ajuda a manter a atenção. Evite no fim da tarde para preservar o sono',
    },
    break_fast: {
      label: 'Latte / água com mel / suco / refrigerante zero',
      note: 'Açúcar, leite, caldos com calorias ou adoçantes estimulam a produção de insulina.',
    },
  },
  it: {
    water: {
      label: 'Acqua naturale o frizzante',
      note: '0 kcal · Idrata sempre in sicurezza',
    },
    tea: {
      label: 'Tè verde o tisana senza zucchero',
      note: 'Solo foglie in infusione, senza miele, latte o frutta dolce',
    },
    black_coffee: {
      label: 'Caffè nero (senza latte né zucchero)',
      note: 'Aiuta a mantenere alta l’attenzione. Evita di consumarlo nel tardo pomeriggio per proteggere il sonno.',
    },
    break_fast: {
      label: 'Latte macchiato, acqua e miele, succhi o bibite zero',
      note: 'Zucchero, latte, calorie del brodo o dolcificanti stimolano il rilascio di insulina',
    },
  },
  ru: {
    water: {
      label: 'Обычная или газированная вода',
      note: '0 kcal · Всегда безопасно и помогает утолить жажду',
    },
    tea: {
      label: 'Зелёный или травяной чай без сахара',
      note: 'Только чайные листья. Не добавляйте мёд, молоко или сладкие фрукты',
    },
    black_coffee: {
      label: 'Чёрный кофе (без молока и сахара)',
      note: 'Помогает взбодриться. Ближе к вечеру лучше воздержаться, чтобы сохранить хороший сон.',
    },
    break_fast: {
      label: 'Латте, вода с мёдом, сок и газировка без сахара',
      note: 'Сахар, молоко, калорийный бульон или подсластители стимулируют выработку инсулина.',
    },
  },
  ar: {
    water: {
      label: 'ماء عادي أو فوّار',
      note: '0 kcal · آمن دائمًا ويساعد على الترطيب',
    },
    tea: {
      label: 'شاي أخضر أو أعشاب بدون سكر',
      note: 'استخدم الأوراق وحدها، دون عسل أو حليب أو فاكهة حلوة',
    },
    black_coffee: {
      label: 'قهوة سوداء (بدون حليب أو سكر)',
      note: 'يساعد على اليقظة. تجنّب تناوله في أواخر فترة بعد الظهر حفاظًا على نومك.',
    },
    break_fast: {
      label: 'لاتيه أو ماء بالعسل أو عصير أو مشروب دايت',
      note: 'قد يحفّز السكر أو الحليب أو السعرات الموجودة في المرق أو المحلّيات إفراز الإنسولين.',
    },
  },
  hi: {
    water: {
      label: 'सादा और स्पार्कलिंग पानी',
      note: '0 kcal · हमेशा सुरक्षित, पानी की पूर्ति करे',
    },
    tea: {
      label: 'बिना चीनी ग्रीन / हर्बल चाय',
      note: 'केवल सादी चायपत्ती लें। शहद, दूध या मीठे फल न मिलाएँ',
    },
    black_coffee: {
      label: 'ब्लैक कॉफी (बिना दूध/चीनी)',
      note: 'चुस्त रहने में मदद करता है। नींद अच्छी रखने के लिए ढलती दोपहर में इसे लेने से बचें।',
    },
    break_fast: {
      label: 'लैटे / शहद पानी / जूस / डाइट सोडा',
      note: 'चीनी, दूध, शोरबे की कैलोरी या मिठास देने वाले पदार्थ इंसुलिन का स्राव बढ़ाते हैं।',
    },
  },
  th: {
    water: {
      label: 'น้ำเปล่าและน้ำแร่มีฟอง',
      note: '0 kcal · ปลอดภัยเสมอและช่วยเติมน้ำให้ร่างกาย',
    },
    tea: {
      label: 'ชาเขียว / ชาสมุนไพรไม่ใส่น้ำตาล',
      note: 'ใช้เฉพาะใบชา ไม่เติมน้ำผึ้ง นม หรือผลไม้รสหวาน',
    },
    black_coffee: {
      label: 'กาแฟดำ (ไม่ใส่นม/น้ำตาล)',
      note: 'ช่วยให้ตื่นตัว ควรเลี่ยงช่วงบ่ายแก่ ๆ เพื่อให้นอนหลับได้ดี',
    },
    break_fast: {
      label: 'ลาเต้ / น้ำผึ้ง / น้ำผลไม้ / โซดาไม่มีน้ำตาล',
      note: 'น้ำตาล นม พลังงานจากน้ำซุป หรือสารให้ความหวาน กระตุ้นการหลั่งอินซูลิน',
    },
  },
  vi: {
    water: {
      label: 'Nước lọc & nước khoáng có ga',
      note: '0 kcal · Luôn an toàn và giúp bổ sung nước',
    },
    tea: {
      label: 'Trà xanh / trà thảo mộc không đường',
      note: 'Chỉ dùng lá trà nguyên chất, không thêm mật ong, sữa hay trái cây ngọt.',
    },
    black_coffee: {
      label: 'Cà phê đen (không sữa, không đường)',
      note: 'Giúp tỉnh táo. Tránh dùng vào cuối buổi chiều để dễ ngủ.',
    },
    break_fast: {
      label: 'Latte / nước mật ong / nước ép / soda ăn kiêng',
      note: 'Đường, sữa, calo từ nước dùng hoặc chất tạo ngọt kích thích cơ thể tiết insulin.',
    },
  },
  id: {
    water: {
      label: 'Air mineral & air soda tawar',
      note: '0 kcal · Selalu aman dan menghidrasi',
    },
    tea: {
      label: 'Teh hijau / herbal tanpa gula',
      note: 'Cukup seduh daun teh murni; hindari madu, susu, atau buah manis',
    },
    black_coffee: {
      label: 'Kopi hitam (tanpa susu & gula)',
      note: 'Membantu fokus; hindari sore menjelang malam demi kualitas tidur',
    },
    break_fast: {
      label: 'Latte / air madu / jus / soda diet',
      note: 'Gula, susu, kalori kaldu, atau pemanis memicu lonjakan insulin',
    },
  },
};

/**
 * Resolves a clean-fast beverage item's title and guidance note in all 16 locales.
 */
export function localizeCleanFastDrink(
  drink: CleanFastDrinkItem,
  language?: string
): { label: string; note: string } {
  const loc = resolveFastingRhythmLocale(language);
  if (loc === 'zh-Hant') {
    return {
      label: toZhHantFastingRhythmText(drink.zh),
      note: toZhHantFastingRhythmText(drink.noteZh),
    };
  }
  if (loc === 'zh') return { label: drink.zh, note: drink.noteZh };
  if (loc === 'es') return { label: drink.es, note: drink.noteEs };
  if (loc === 'en') return { label: drink.en, note: drink.noteEn };
  return CLEAN_FAST_DRINKS_I18N[loc]?.[drink.id] ?? { label: drink.en, note: drink.noteEn };
}

export const MEAL_QUALITY_TAG_I18N: Record<
  FastingRhythmExtendedDictLocale,
  Record<MealQualityTag, string>
> = {
  ja: {
    protein: '高たんぱく質',
    fiber: '食物せんい豊富',
    whole_food: '未精製の自然食',
    sugar_refined: '添加糖・甘い飲み物',
    late_heavy: '高脂質・揚げ物',
  },
  ko: {
    protein: '고단백 식단',
    fiber: '식이섬유 풍부',
    whole_food: '자연식품 위주',
    sugar_refined: '정제당 · 단 음료',
    late_heavy: '기름진 음식 · 튀김',
  },
  fr: {
    protein: 'Riche en protéines',
    fiber: 'Riche en fibres',
    whole_food: 'Aliments bruts',
    sugar_refined: 'Sucres ajoutés',
    late_heavy: 'Plat lourd / frit',
  },
  de: {
    protein: 'Proteinreich',
    fiber: 'Ballaststoffreich',
    whole_food: 'Naturbelassen',
    sugar_refined: 'Zuckerzusatz',
    late_heavy: 'Deftig / Frittiert',
  },
  pt: {
    protein: 'Rico em proteína',
    fiber: 'Rico em fibras',
    whole_food: 'Alimentos integrais',
    sugar_refined: 'Açúcar adicionado',
    late_heavy: 'Fritura / Pesada',
  },
  it: {
    protein: 'Ricco di proteine',
    fiber: 'Ricco di fibre',
    whole_food: 'Cibi integrali',
    sugar_refined: 'Zuccheri aggiunti',
    late_heavy: 'Piatto pesante / fritto',
  },
  ru: {
    protein: 'Много белка',
    fiber: 'Много клетчатки',
    whole_food: 'Цельные продукты',
    sugar_refined: 'Добавленный сахар',
    late_heavy: 'Жирное / жареное',
  },
  ar: {
    protein: 'غني بالبروتين',
    fiber: 'غني بالألياف',
    whole_food: 'أطعمة كاملة طبيعية',
    sugar_refined: 'سكر مضاف',
    late_heavy: 'طعام دسم / مقلي',
  },
  hi: {
    protein: 'उच्च प्रोटीन',
    fiber: 'उच्च फाइबर',
    whole_food: 'साबुत प्राकृतिक आहार',
    sugar_refined: 'अतिरिक्त चीनी',
    late_heavy: 'तला-भुना / भारी भोजन',
  },
  th: {
    protein: 'โปรตีนสูง',
    fiber: 'ใยอาหารสูง',
    whole_food: 'อาหารไม่ขัดสี',
    sugar_refined: 'น้ำตาลเติมแต่ง',
    late_heavy: 'ของทอด / อาหารหนักท้อง',
  },
  vi: {
    protein: 'Giàu đạm',
    fiber: 'Giàu chất xơ',
    whole_food: 'Thực phẩm nguyên bản',
    sugar_refined: 'Đường tinh luyện',
    late_heavy: 'Nhiều dầu mỡ / chiên rán',
  },
  id: {
    protein: 'Tinggi Protein',
    fiber: 'Tinggi Serat',
    whole_food: 'Makanan Utuh',
    sugar_refined: 'Gula Tambahan',
    late_heavy: 'Berlemak / Gorengan',
  },
};

/**
 * Resolves a meal quality tag chip label in all 16 locales.
 */
export function localizeMealQualityTag(tag: MealQualityTagMeta, language?: string): string {
  const loc = resolveFastingRhythmLocale(language);
  if (loc === 'zh-Hant') return toZhHantFastingRhythmText(tag.zh);
  if (loc === 'zh') return tag.zh;
  if (loc === 'es') return tag.es;
  if (loc === 'en') return tag.en;
  return MEAL_QUALITY_TAG_I18N[loc]?.[tag.id] ?? tag.en;
}

export const MEAL_QUALITY_GRADE_I18N: Record<
  FastingRhythmExtendedDictLocale,
  Record<'A' | 'B' | 'C', string>
> = {
  ja: {
    A: 'A・すっきり安定',
    B: 'B・バランス型',
    C: 'C・食欲の引き金',
  },
  ko: {
    A: 'A · 깔끔하고 안정적',
    B: 'B · 균형 잡힌 식사',
    C: 'C · 식욕 유발 주의',
  },
  fr: {
    A: 'A · Pur et stable',
    B: 'B · Équilibré',
    C: 'C · Déclencheur d’envie',
  },
  de: {
    A: 'A · Klar & beständig',
    B: 'B · Ausgewogen',
    C: 'C · Auslöser für Heißhunger',
  },
  pt: {
    A: 'A · Leve e constante',
    B: 'B · Equilibrado',
    C: 'C · Gatilho de fome',
  },
  it: {
    A: 'A · Pulito e regolare',
    B: 'B · Equilibrato',
    C: 'C · Stimola l’appetito',
  },
  ru: {
    A: 'A · Чистота и ровный ритм',
    B: 'B · Сбалансированно',
    C: 'C · Провоцирует тягу',
  },
  ar: {
    A: 'A · نقاء وثبات',
    B: 'B · متوازن',
    C: 'C · يحفّز الرغبة في الأكل',
  },
  hi: {
    A: 'A · स्वच्छ और स्थिर',
    B: 'B · संतुलित',
    C: 'C · तलब बढ़ाने वाला',
  },
  th: {
    A: 'A · สะอาดและคงที่',
    B: 'B · สมดุลพอดี',
    C: 'C · กระตุ้นความหิว',
  },
  vi: {
    A: 'A · Thanh nhẹ & ổn định',
    B: 'B · Cân bằng',
    C: 'C · Dễ gây thèm ăn',
  },
  id: {
    A: 'A · Bersih & Stabil',
    B: 'B · Seimbang',
    C: 'C · Pemicu Lapar',
  },
};

/**
 * Resolves a computed meal quality grade badge (`A`, `B`, or `C`) in all 16 locales.
 */
export function localizeMealQualityGrade(
  result: MealQualityScoreResult,
  language?: string
): string {
  const loc = resolveFastingRhythmLocale(language);
  if (loc === 'zh-Hant') return toZhHantFastingRhythmText(result.labelZh);
  if (loc === 'zh') return result.labelZh;
  if (loc === 'es') return result.labelEs;
  if (loc === 'en') return result.labelEn;
  return MEAL_QUALITY_GRADE_I18N[loc]?.[result.grade] ?? result.labelEn;
}

export const PHYSIOLOGICAL_STAGE_SHORT_I18N: Record<
  FastingRhythmExtendedLocale,
  Record<PhysiologicalStageId, string>
> = {
  zh: { digestion: '消化', steady_glucose: '稳糖', fat_burn: '燃脂', autophagy: '清明' },
  'zh-Hant': { digestion: '消化', steady_glucose: '穩糖', fat_burn: '燃脂', autophagy: '清明' },
  en: { digestion: 'Digest', steady_glucose: 'Steady', fat_burn: 'Burn', autophagy: 'Clear' },
  es: { digestion: 'Digest.', steady_glucose: 'Estable', fat_burn: 'Quema', autophagy: 'Claridad' },
  ja: { digestion: '消化', steady_glucose: '安定', fat_burn: '燃焼', autophagy: 'すっきり' },
  ko: { digestion: '소화', steady_glucose: '안정', fat_burn: '연소', autophagy: '맑음' },
  fr: { digestion: 'Digestion', steady_glucose: 'Stable', fat_burn: 'Brûlage', autophagy: 'Clarté' },
  de: { digestion: 'Verdauung', steady_glucose: 'Stabil', fat_burn: 'Fettabbau', autophagy: 'Klarheit' },
  pt: { digestion: 'Digestão', steady_glucose: 'Estável', fat_burn: 'Queima', autophagy: 'Clareza' },
  it: { digestion: 'Digestione', steady_glucose: 'Stabile', fat_burn: 'Brucia', autophagy: 'Chiarezza' },
  ru: { digestion: 'Пищевар.', steady_glucose: 'Ровно', fat_burn: 'Сжигание', autophagy: 'Ясность' },
  ar: { digestion: 'الهضم', steady_glucose: 'مستقر', fat_burn: 'حرق', autophagy: 'صفاء' },
  hi: { digestion: 'पाचन', steady_glucose: 'स्थिर', fat_burn: 'दहन', autophagy: 'निर्मल' },
  th: { digestion: 'ย่อย', steady_glucose: 'คงที่', fat_burn: 'เผาผลาญ', autophagy: 'แจ่มใส' },
  vi: { digestion: 'Tiêu hóa', steady_glucose: 'Ổn định', fat_burn: 'Đốt mỡ', autophagy: 'Thanh lọc' },
  id: { digestion: 'Cerna', steady_glucose: 'Stabil', fat_burn: 'Bakar', autophagy: 'Jernih' },
};

/**
 * Resolves a Sundial Compass 4-stage pill label across all 16 locales without
 * single-word homograph collisions (such as "Clear" -> Delete or "Digest" -> Summary).
 */
export function localizePhysiologicalStageShort(
  stageId: PhysiologicalStageId,
  language?: string
): string {
  const loc = resolveFastingRhythmLocale(language);
  return PHYSIOLOGICAL_STAGE_SHORT_I18N[loc]?.[stageId] ?? PHYSIOLOGICAL_STAGE_SHORT_I18N.en[stageId];
}

export type HydrationQuickAddType = 'water' | 'tea' | 'coffee' | 'electrolyte';

export const HYDRATION_QUICK_ADD_I18N: Record<
  FastingRhythmExtendedLocale,
  Record<HydrationQuickAddType, string>
> = {
  zh: { water: '清水', tea: '清茶', coffee: '黑咖', electrolyte: '电解质' },
  'zh-Hant': { water: '清水', tea: '清茶', coffee: '黑咖', electrolyte: '電解質' },
  en: { water: 'Water', tea: 'Tea', coffee: 'Coffee', electrolyte: 'Salt' },
  es: { water: 'Agua', tea: 'Té', coffee: 'Café', electrolyte: 'Sales' },
  ja: { water: 'お水', tea: 'お茶', coffee: 'コーヒー', electrolyte: 'ミネラル' },
  ko: { water: '생수', tea: '차', coffee: '커피', electrolyte: '전해질' },
  fr: { water: 'Eau', tea: 'Thé', coffee: 'Café', electrolyte: 'Sels' },
  de: { water: 'Wasser', tea: 'Tee', coffee: 'Kaffee', electrolyte: 'Salz' },
  pt: { water: 'Água', tea: 'Chá', coffee: 'Café', electrolyte: 'Sais' },
  it: { water: 'Acqua', tea: 'Tè', coffee: 'Caffè', electrolyte: 'Sali' },
  ru: { water: 'Вода', tea: 'Чай', coffee: 'Кофе', electrolyte: 'Соли' },
  ar: { water: 'ماء', tea: 'شاي', coffee: 'قهوة', electrolyte: 'أملاح' },
  hi: { water: 'पानी', tea: 'चाय', coffee: 'कॉफी', electrolyte: 'नमक' },
  th: { water: 'น้ำ', tea: 'ชา', coffee: 'กาแฟ', electrolyte: 'เกลือแร่' },
  vi: { water: 'Nước', tea: 'Trà', coffee: 'Cà phê', electrolyte: 'Điện giải' },
  id: { water: 'Air', tea: 'Teh', coffee: 'Kopi', electrolyte: 'Elektrolit' },
};

/**
 * Formats a Home quick-hydration action chip across all 16 locales without
 * falling back to unindexed compound phrasebook literals.
 */
export function localizeHydrationQuickAdd(
  type: HydrationQuickAddType,
  amountMl: number,
  language?: string
): string {
  const safeMl = Number.isFinite(amountMl) && amountMl > 0 ? Math.round(amountMl) : 250;
  const loc = resolveFastingRhythmLocale(language);
  const name = HYDRATION_QUICK_ADD_I18N[loc]?.[type] ?? HYDRATION_QUICK_ADD_I18N.en[type];
  return `${name} +${safeMl}`;
}

export const WEEKDAY_COMPACT_I18N: Record<
  FastingRhythmExtendedLocale,
  readonly [string, string, string, string, string, string, string]
> = {
  zh: ['日', '一', '二', '三', '四', '五', '六'],
  'zh-Hant': ['日', '一', '二', '三', '四', '五', '六'],
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  es: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
  ko: ['일', '월', '화', '수', '목', '금', '토'],
  fr: ['Di', 'Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa'],
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  pt: ['Do', 'Se', 'Te', 'Qa', 'Qi', 'Sx', 'Sá'],
  it: ['Do', 'Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  ar: ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'],
  hi: ['रवि', 'सोम', 'मंग', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  th: ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'],
  vi: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  id: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
};

/**
 * Resolves a distinct compact weekday header (0=Sun..6=Sat) across all 16 locales
 * so narrow 7-column schedule cells remain localized and screen-reader unambiguous.
 */
export function localizeCompactWeekday(dayIndex: number, language?: string): string {
  const safeIdx = Number.isFinite(dayIndex) ? ((Math.trunc(dayIndex) % 7) + 7) % 7 : 0;
  const loc = resolveFastingRhythmLocale(language);
  return WEEKDAY_COMPACT_I18N[loc]?.[safeIdx] ?? WEEKDAY_COMPACT_I18N.en[safeIdx];
}

export const WEEKLY_REST_SHORT_I18N: Record<FastingRhythmExtendedLocale, string> = {
  zh: '休',
  'zh-Hant': '休',
  en: 'Rest',
  es: 'Libre',
  ja: '休み',
  ko: '휴식',
  fr: 'Repos',
  de: 'Ruhe',
  pt: 'Folga',
  it: 'Riposo',
  ru: 'Отдых',
  ar: 'راحة',
  hi: 'विश्राम',
  th: 'พัก',
  vi: 'Nghỉ',
  id: 'Libur',
};

/**
 * Resolves the compact "Rest" day badge label in the Sundial flexible weekly schedule across all 16 locales.
 */
export function localizeWeeklyRestShort(language?: string): string {
  const loc = resolveFastingRhythmLocale(language);
  return WEEKLY_REST_SHORT_I18N[loc] ?? WEEKLY_REST_SHORT_I18N.en;
}

export type PostFastEnergyScore = 5 | 4 | 2;

export const POST_FAST_ENERGY_I18N: Record<
  FastingRhythmExtendedLocale,
  Record<PostFastEnergyScore, string>
> = {
  zh: { 5: '神清气爽', 4: '平稳舒适', 2: '略感疲乏' },
  'zh-Hant': { 5: '神清氣爽', 4: '平穩舒適', 2: '略感疲乏' },
  en: { 5: 'Energized', 4: 'Steady', 2: 'Tired' },
  es: { 5: 'Con Energía', 4: 'Estable', 2: 'Cansado' },
  ja: { 5: 'すっきり快調', 4: '穏やかで安定', 2: '少しお疲れ' },
  ko: { 5: '상쾌함', 4: '안정적', 2: '약간 피곤' },
  fr: { 5: 'Énergique', 4: 'Stable', 2: 'Fatigué' },
  de: { 5: 'Energiegeladen', 4: 'Ausgeglichen', 2: 'Müde' },
  pt: { 5: 'Revigorado', 4: 'Estável', 2: 'Cansado' },
  it: { 5: 'Energico', 4: 'Stabile', 2: 'Stanco' },
  ru: { 5: 'Бодрость', 4: 'Ровно', 2: 'Усталость' },
  ar: { 5: 'نشيط', 4: 'مستقر', 2: 'متعب قليلاً' },
  hi: { 5: 'ऊर्जावान', 4: 'स्थिर', 2: 'थका हुआ' },
  th: { 5: 'สดชื่นมีพลัง', 4: 'สงบสมดุล', 2: 'ล้าเล็กน้อย' },
  vi: { 5: 'Tràn năng lượng', 4: 'Ổn định', 2: 'Hơi mệt' },
  id: { 5: 'Bertenaga', 4: 'Stabil', 2: 'Agak Lelah' },
};

/**
 * Resolves a Post-Fast Energy quick-check chip label across all 16 locales.
 */
export function localizePostFastEnergy(
  score: PostFastEnergyScore,
  language?: string
): string {
  const loc = resolveFastingRhythmLocale(language);
  const dict = POST_FAST_ENERGY_I18N[loc] ?? POST_FAST_ENERGY_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, score) ? dict[score] : dict[4];
}

export type ThirdTabModeId = 'auto' | 'cantongqi' | 'meals';

export const THIRD_TAB_MODE_I18N: Record<
  FastingRhythmExtendedLocale,
  Record<ThirdTabModeId, string>
> = {
  zh: { auto: '智能跟随', cantongqi: '丹道参同契', meals: '饮食营养' },
  'zh-Hant': { auto: '智能跟隨', cantongqi: '丹道參同契', meals: '飲食營養' },
  en: { auto: 'Auto Persona', cantongqi: 'Alchemy', meals: 'Nutrition' },
  es: { auto: 'Automático', cantongqi: 'Alquimia', meals: 'Nutrición' },
  ja: { auto: '自動スタイル', cantongqi: '参同契の丹道', meals: '食事と栄養' },
  ko: { auto: '자동 맞춤', cantongqi: '참동계 단도', meals: '식단 영양' },
  fr: { auto: 'Profil auto', cantongqi: 'Alchimie', meals: 'Alimentation' },
  de: { auto: 'Auto-Profil', cantongqi: 'Alchemie', meals: 'Ernährung' },
  pt: { auto: 'Perfil Auto', cantongqi: 'Alquimia', meals: 'Nutrição' },
  it: { auto: 'Profilo Auto', cantongqi: 'Alchimia', meals: 'Nutrizione' },
  ru: { auto: 'Автопрофиль', cantongqi: 'Алхимия', meals: 'Питание' },
  ar: { auto: 'تلقائي', cantongqi: 'الخيمياء', meals: 'التغذية' },
  hi: { auto: 'स्वतः शैली', cantongqi: 'रसायन योग', meals: 'पोषण' },
  th: { auto: 'ตามโหมดอัตโนมัติ', cantongqi: 'คัมภีร์ตันเต๋า', meals: 'โภชนาการ' },
  vi: { auto: 'Tự động theo lối', cantongqi: 'Tham Đồng Khế', meals: 'Dinh dưỡng' },
  id: { auto: 'Otomatis', cantongqi: 'Alkimia', meals: 'Nutrisi' },
};

/**
 * Resolves the Settings third-tab mode selector pill label across all 16 locales.
 */
export function localizeThirdTabMode(
  modeId: ThirdTabModeId,
  language?: string
): string {
  const loc = resolveFastingRhythmLocale(language);
  const dict = THIRD_TAB_MODE_I18N[loc] ?? THIRD_TAB_MODE_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, modeId)
    ? dict[modeId]
    : THIRD_TAB_MODE_I18N.en.auto;
}

/**
 * Resolves the most recent occurrence of `cutoffHour`:00 at or before `now`
 * so late-evening or post-midnight "catch-up from cutoff" starts anchor
 * cleanly to today's (or yesterday's) cutoff hour.
 */
export function computeCutoffStartEpochMs(now: Date, cutoffHour: number): number {
  const safeNow = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const safeCutoff = Number.isFinite(cutoffHour)
    ? Math.max(0, Math.min(23, Math.floor(cutoffHour)))
    : 13;
  const candidate = new Date(
    safeNow.getFullYear(),
    safeNow.getMonth(),
    safeNow.getDate(),
    safeCutoff,
    0,
    0,
    0
  );
  if (candidate.getTime() > safeNow.getTime()) {
    candidate.setDate(candidate.getDate() - 1);
  }
  return candidate.getTime();
}

/**
 * Determines whether finishing an active fasting session should automatically
 * mark today's 「过午不食」 daily check-in as completed without overwriting an
 * already-completed check-in.
 */
export function shouldAutoCheckInOnFastComplete(params: {
  elapsedHours: number;
  targetDurationHours: number;
  alreadyCheckedCompletedToday: boolean;
}): boolean {
  if (params.alreadyCheckedCompletedToday) return false;
  if (!Number.isFinite(params.elapsedHours) || params.elapsedHours <= 0) return false;
  if (params.elapsedHours >= 12) return true;
  if (
    Number.isFinite(params.targetDurationHours) &&
    params.targetDurationHours >= 10 &&
    params.elapsedHours >= params.targetDurationHours * 0.85
  ) {
    return true;
  }
  return false;
}
