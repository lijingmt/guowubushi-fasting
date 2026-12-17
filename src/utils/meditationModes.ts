import { isVitalityResetAllowed, type VitalityProfile } from './vitalityReset';

export type MeditationModeId =
  | 'standard'
  | 'vitality_transmutation'
  | 'ear_organ_perfect'
  | 'cantongqi_alchemy';

/** Proportional closing stage (last 5% of any session: e.g. final 3 min of 1 hour). */
export const MEDITATION_CLOSING_STAGE_RATIO = 0.05;
export const MEDITATION_CLOSING_START_RATIO = 1 - MEDITATION_CLOSING_STAGE_RATIO;

export interface MeditationGuideStage {
  id: string;
  startRatio: number;
  endRatio: number;
  icon: string;
  shortZh: string;
  shortEn: string;
  shortEs: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  guidanceZh: string;
  guidanceEn: string;
  guidanceEs: string;
}

export interface MeditationModeMeta {
  id: MeditationModeId;
  isAdvanced: boolean;
  requiresMaleSafety: boolean;
  defaultDurationMin: number;
  recommendedSound: 'none' | 'rain' | 'ocean' | 'insects' | 'birds';
  icon: string;
  badgeZh: string;
  badgeEn: string;
  badgeEs: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  subtitleZh: string;
  subtitleEn: string;
  subtitleEs: string;
  stages: MeditationGuideStage[];
}

/**
 * 4-stage seated meditation guidance for Male Morning Vitality Reset (炼精化气打坐).
 * Reuses the main MeditationScreen UI (music, dual mixer, temple bell, animation, timer).
 */
export const VITALITY_MEDITATION_STAGES: MeditationGuideStage[] = [
  {
    id: 'settle_posture',
    startRatio: 0,
    endRatio: 0.25,
    icon: '🪑',
    shortZh: '双盘入坐',
    shortEn: 'Posture',
    shortEs: 'Postura',
    titleZh: '双盘打坐 · 松静止念',
    titleEn: 'Settle Posture & Soften',
    titleEs: 'Postura y Calma',
    guidanceZh:
      '盘腿双盘打坐、端身正坐，双肩自然下沉、轻闭双眼，耳听背景静水或雨声。如实觉察晨起欲念或躁动，既不压抑也不随逐。',
    guidanceEn:
      'Sit cross-legged in full lotus posture with an upright spine, relaxed shoulders, and gently closed eyes. Listen to the ambient rain and notice morning restlessness without fighting or feeding it.',
    guidanceEs:
      'Siéntate con las piernas cruzadas en postura de loto completo, espalda erguida, hombros sueltos y ojos cerrados. Escucha el sonido ambiental y observa el impulso matinal sin luchar ni seguirlo.',
  },
  {
    id: 'calm_exhale',
    startRatio: 0.25,
    endRatio: 0.6,
    icon: '🌬️',
    shortZh: '慢呼降躁',
    shortEn: 'Exhale',
    shortEs: 'Exhalar',
    titleZh: '慢呼降躁 · 提息归元',
    titleEs: 'Exhalación Profunda',
    titleEn: 'Calm Exhale & Ground',
    guidanceZh:
      '跟随 4 秒吸气、4 秒停息、8 秒长呼的节律。每次长呼时放松小腹与盆底紧绷感，让浊热随呼气缓缓下沉散去。',
    guidanceEn:
      'Follow the calm 4-4-8 breath rhythm. With each long 8-second exhale, soften tension in the belly and pelvis so heat settles gently.',
    guidanceEs:
      'Sigue el ritmo 4-4-8. Con cada exhalación larga de 8 segundos, suaviza la tensión abdominal y pélvica para aquietar la inquietud.',
  },
  {
    id: 'core_clarity',
    startRatio: 0.6,
    endRatio: 0.95,
    icon: '🔆',
    shortZh: '意守丹田',
    shortEn: 'Alchemize',
    shortEs: 'Claridad',
    titleZh: '意守丹田 · 炼精化气',
    titleEn: 'Lower-Core Clarity',
    titleEs: 'Claridad Interior',
    guidanceZh:
      '不强行憋气。吸气时轻柔意守脐下三寸丹田与眉心清明，觉知饱满元气转化为沉稳定力与清澈脑力，双盘打坐安住当下。',
    guidanceEn:
      'Do not strain breath-holds. Rest soft awareness at your lower core and brow center, letting restless vitality settle into clear mental poise.',
    guidanceEs:
      'Sin forzar la retención, mantén una atención suave en el centro abdominal y el entrecejo, transformando el impulso en calma y lucidez.',
  },
  {
    id: 'seal_day',
    startRatio: 0.95,
    endRatio: 1.0,
    icon: '🧭',
    shortZh: '收功定志',
    shortEn: 'Seal Day',
    shortEs: 'Sellar',
    titleZh: '收功定志 · 归于正事',
    titleEn: 'Seal Clarity & Focus',
    titleEs: 'Sellar Enfoque',
    guidanceZh:
      '待收功钟声响起后，搓热双手轻抚面庞，缓缓睁眼。把这份清净专注直接投入今天的深度创作、研读或体能训练。',
    guidanceEn:
      'At the closing bell, warm your palms over your face, open your eyes slowly, and carry this clean clarity into today’s highest-value work.',
    guidanceEs:
      'Al sonar la campana final, frota tus manos sobre el rostro, abre los ojos despacio y lleva esta claridad hacia tu objetivo principal de hoy.',
  },
];

/**
 * 4 authentic Śūraṅgama Ear-Organ Contemplation (耳根圆通) seated stages.
 * Exclusively shipped as the first Advanced Meditation path in v1.0.49.
 */
export const EAR_ORGAN_STAGES: MeditationGuideStage[] = [
  {
    id: 'enter_stream',
    startRatio: 0,
    endRatio: 0.25,
    icon: '🌊',
    shortZh: '入流亡所',
    shortEn: 'Enter Stream',
    shortEs: 'Entrar',
    titleZh: '初于闻中 · 入流亡所',
    titleEn: 'Enter the Sound Stream',
    titleEs: 'Entrar en el Sonido',
    guidanceZh:
      '盘腿双盘打坐、端身闭目，将注意力安住于「能听闻」本身。听海潮、雨声或四周细微声响，不去分辨好坏与远近，只是如实听见，不向外驰求所缘。',
    guidanceEn:
      'Sit cross-legged in full lotus posture with eyes closed and rest in pure listening. Hear ambient waves, rain, or room tones without labeling or chasing their source.',
    guidanceEs:
      'Siéntate con las piernas cruzadas en postura de loto completo, ojos cerrados, y descansa en el escuchar puro. Percibe las olas, lluvia o sonidos presentes sin juzgar ni buscar su origen.',
  },
  {
    id: 'motion_stillness',
    startRatio: 0.25,
    endRatio: 0.55,
    icon: '🔔',
    shortZh: '动静双泯',
    shortEn: 'Motion & Still',
    shortEs: 'Dualidad',
    titleZh: '动静二相 · 了然不生',
    titleEn: 'Sound & Silence Equal',
    titleEs: 'Sonido y Silencio',
    guidanceZh:
      '声音生起是「动相」，声停间隙是「静相」。无论此刻听见声响还是寂静，心都不起贪著或排斥，了知动静皆是外尘，能闻之性本自不动。',
    guidanceEn:
      'Notice arising sound as motion and the silent pause as stillness. Neither cling to silence nor resist sound—both appear inside steady awareness.',
    guidanceEs:
      'Observa el sonido como movimiento y la pausa como quietud. No rechaces el sonido ni persigas el silencio; ambos surgen en la misma conciencia.',
  },
  {
    id: 'turn_inward',
    startRatio: 0.55,
    endRatio: 0.95,
    icon: '👂',
    shortZh: '反闻自性',
    shortEn: 'Turn Inward',
    shortEs: 'Volver',
    titleZh: '反闻闻自性 · 闻所闻尽',
    titleEn: 'Turn Hearing Inward',
    titleEs: 'Escucha Interior',
    guidanceZh:
      '不再顺着声音向外追逐，轻轻把听觉返照回来：「此刻是谁在听？」连同「我在听」的着力感一并放下，声尘与分别俱寂。',
    guidanceEn:
      'Gently turn listening back onto the listener itself: "Who is hearing?" Let even the effort of listening soften until observer and sound merge cleanly.',
    guidanceEs:
      'Vuelve la atención hacia quien escucha: "¿Quién oye?" Suelta incluso el esfuerzo de escuchar hasta que sonido y testigo reposen en paz.',
  },
  {
    id: 'open_stillness',
    startRatio: 0.95,
    endRatio: 1.0,
    icon: '🪷',
    shortZh: '寂灭圆通',
    shortEn: 'Round Stillness',
    shortEs: 'Plenitud',
    titleZh: '寂灭现前 · 圆通收功',
    titleEn: 'Open Stillness & Return',
    titleEs: 'Quietud y Cierre',
    guidanceZh:
      '于清明澄澈、不执内外之寂静中自然安住，不刻意造作任何境界。待圆功钟声响起，深呼吸两次，带着这份圆融定力起身。',
    guidanceEn:
      'Rest naturally in bright, effortless stillness without forcing any state. When the closing bell chimes, take two slow breaths and return calmly.',
    guidanceEs:
      'Reposar naturalmente en una quietud clara y sin esfuerzo. Al sonar la campana final, respira profundo dos veces y regresa con serenidad.',
  },
];

export const MEDITATION_MODES: MeditationModeMeta[] = [
  {
    id: 'standard',
    isAdvanced: false,
    requiresMaleSafety: false,
    defaultDurationMin: 15,
    recommendedSound: 'none',
    icon: '🪷',
    badgeZh: '日常基础',
    badgeEn: 'Everyday Sit',
    badgeEs: 'Práctica Base',
    titleZh: '常规静心打坐',
    titleEn: 'Classic Silent Meditation',
    titleEs: 'Meditación Clásica',
    subtitleZh: '自由设定打坐时长，支持双轨氛围混音与闭眼触觉观息',
    subtitleEn: 'Flexible silent timer with dual ambient sound mixer and haptic breath cues',
    subtitleEs: 'Temporizador flexible con mezclador dual y guía táctil',
    stages: [],
  },
  {
    id: 'vitality_transmutation',
    isAdvanced: false,
    requiresMaleSafety: true,
    defaultDurationMin: 5,
    recommendedSound: 'rain',
    icon: '🌅',
    badgeZh: '男性晨起打坐 · 女性禁用',
    badgeEn: 'Male Seated · Female Disabled',
    badgeEs: 'Masculino · Desactivado Mujer',
    titleZh: '炼精化气 · 引导打坐',
    titleEn: 'Vitality Reset Meditation',
    titleEs: 'Meditación Vital Matinal',
    subtitleZh: '以双盘打坐为主，复用背景音乐、钵声与 4 阶段还精补脑双盘打坐引导',
    subtitleEn: 'Seated meditation reusing ambient music, bell, and 4-stage calm focus guidance',
    subtitleEs: 'Meditación guiada en 4 etapas con música ambiental y campana',
    stages: VITALITY_MEDITATION_STAGES,
  },
  {
    id: 'ear_organ_perfect',
    isAdvanced: true,
    requiresMaleSafety: false,
    defaultDurationMin: 15,
    recommendedSound: 'ocean',
    icon: '👂',
    badgeZh: '进阶法门 · 耳根圆通',
    badgeEn: 'Advanced · Ear-Organ',
    badgeEs: 'Avanzado · Escucha',
    titleZh: '耳根圆通 · 楞严观音打坐',
    titleEn: 'Ear-Organ Awareness (Śūraṅgama)',
    titleEs: 'Conciencia Auditiva (Śūraṅgama)',
    subtitleZh: '借海潮与雨声入流亡所，体证动静双泯、反闻闻自性的进阶禅修',
    subtitleEn: 'Use natural soundwaves to turn awareness inward from sound to stillness',
    subtitleEs: 'Usa el sonido ambiental para volver la atención del oído hacia la quietud',
    stages: EAR_ORGAN_STAGES,
  },
  {
    id: 'cantongqi_alchemy',
    isAdvanced: false,
    requiresMaleSafety: false,
    defaultDurationMin: 10,
    recommendedSound: 'ocean',
    icon: '☯️',
    badgeZh: '参同契 · 时辰丹道',
    badgeEn: 'Cantongqi · Fire Clock',
    badgeEs: 'Cantongqi · Alquimia',
    titleZh: '参同契 · 顺时火候打坐',
    titleEn: 'Cantongqi · Shichen Meditation',
    titleEs: 'Cantongqi · Meditación Horaria',
    subtitleZh: '依《周易参同契》进阳火、退阴符与卯酉沐浴，温和顺时静养',
    subtitleEn: 'Align gentle breathing and stillness with the 12-Shichen Cantongqi rhythm',
    subtitleEs: 'Alinea la respiración suave y la calma con el ciclo diario del Cantongqi',
    stages: VITALITY_MEDITATION_STAGES,
  },
];

export function getMeditationModeMeta(id: MeditationModeId): MeditationModeMeta {
  return MEDITATION_MODES.find((m) => m.id === id) || MEDITATION_MODES[0];
}

/**
 * Safety guardrail: Female cycle-safe profile disables 炼精化气 seated breathwork
 * while keeping standard silent sit and advanced 耳根圆通 open.
 */
export function canStartMeditationMode(
  id: MeditationModeId,
  profile?: VitalityProfile
): boolean {
  if (id === 'vitality_transmutation') {
    return isVitalityResetAllowed(profile);
  }
  return true;
}

/**
 * Computes active meditation stage at elapsedSec out of totalSec.
 */
export function getMeditationModeStageAt(
  id: MeditationModeId,
  elapsedSec: number,
  totalSec: number
): { stage: MeditationGuideStage | null; stageIndex: number; progress: number } {
  const meta = getMeditationModeMeta(id);
  const stages = meta.stages;
  if (!stages.length) {
    return { stage: null, stageIndex: 0, progress: 0 };
  }
  const safeTotal = Number.isFinite(totalSec) ? Math.max(60, totalSec) : 60;
  const safeElapsed = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const clampedElapsed = Math.max(0, Math.min(safeTotal, safeElapsed));
  const progress = clampedElapsed / safeTotal;
  let stageIndex = stages.findIndex(
    (s) => progress >= s.startRatio && progress < s.endRatio
  );
  if (stageIndex < 0) stageIndex = stages.length - 1;
  return {
    stage: stages[stageIndex],
    stageIndex,
    progress,
  };
}

export const VITALITY_SEATED_DURATIONS_MIN = [5, 15, 30, 60, 90, 120, 180] as const;
export const EAR_ORGAN_DURATIONS_MIN = [15, 30, 60, 90, 120, 180] as const;

const MEDITATION_DURATION_UNITS: Record<string, { h: string; m: string }> = {
  ja: { h: '時間', m: '分' },
  ko: { h: '시간', m: '분' },
  de: { h: ' Std', m: ' Min' },
  ru: { h: ' ч', m: ' мин' },
  ar: { h: ' س', m: ' د' },
  hi: { h: ' घं', m: ' मि' },
  th: { h: ' ชม.', m: ' น.' },
  vi: { h: ' giờ', m: ' phút' },
  id: { h: ' jam', m: ' mnt' },
};

export function formatMeditationDurationLabel(
  mins: number,
  lang: string = 'zh'
): string {
  const safeMins = Number.isFinite(mins) && mins > 0 ? mins : 0;
  const rawLang = typeof lang === 'string' ? lang.trim() : '';
  const isHant =
    !/^zh[-_]hans\b/i.test(rawLang) &&
    (rawLang === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(rawLang));
  const isZh = rawLang === 'zh' || isHant || /^zh(?:[-_]|$)/i.test(rawLang);
  const base = rawLang.toLowerCase().replace(/_/g, '-').split('-')[0];
  const langKey = base === 'in' ? 'id' : base;
  const customUnits = MEDITATION_DURATION_UNITS[langKey];
  if (safeMins >= 60) {
    const hours = Number((safeMins / 60).toFixed(1));
    if (isHant) return `${hours} 小時`;
    if (isZh) return `${hours} 小时`;
    return customUnits ? `${hours}${customUnits.h}` : `${hours}h`;
  }
  if (isHant) return `${safeMins} 分鐘`;
  if (isZh) return `${safeMins} 分钟`;
  return customUnits ? `${safeMins}${customUnits.m}` : `${safeMins}m`;
}

/**
 * Computes how many gentle wooden fish strikes to play when meditation advances
 * into a deeper guided stage (Stage 2 -> 1 strike, Stage 3 -> 2 strikes, Stage 4 -> 3 strikes).
 */
export function getStageTransitionWoodenFishStrikes(
  previousStageIndex: number | null,
  nextStageIndex: number
): number {
  if (previousStageIndex === null) return 0;
  if (!Number.isFinite(previousStageIndex) || !Number.isFinite(nextStageIndex)) return 0;
  if (nextStageIndex < 1 || nextStageIndex <= previousStageIndex) return 0;
  return Math.min(3, Math.floor(nextStageIndex));
}

const MEDITATION_MODE_HANT_CHAR_MAP: Record<string, string> = {
  与: '與', 专: '專', 两: '兩', 严: '嚴', 为: '為', 乐: '樂', 于: '於', 体: '體',
  养: '養', 内: '內', 净: '淨', 创: '創', 别: '別', 动: '動', 压: '壓', 参: '參',
  双: '雙', 后: '後', 听: '聽', 响: '響', 围: '圍', 圆: '圓', 坏: '壞', 声: '聲',
  复: '複', 实: '實', 导: '導', 将: '將', 尘: '塵', 尽: '盡', 带: '帶', 并: '並',
  庞: '龐', 强: '強', 归: '歸', 当: '當', 执: '執', 抚: '撫', 无: '無', 时: '時',
  来: '來', 气: '氣', 松: '鬆', 欲: '慾', 浊: '濁', 温: '溫', 满: '滿', 灭: '滅',
  炼: '煉', 热: '熱', 现: '現', 盘: '盤', 着: '著', 睁: '睜', 础: '礎', 禅: '禪',
  稳: '穩', 紧: '緊', 练: '練', 细: '細', 绷: '繃', 缓: '緩', 缘: '緣', 脐: '臍',
  脑: '腦', 节: '節', 补: '補', 见: '見', 观: '觀', 规: '規', 觉: '覺', 触: '觸',
  让: '讓', 训: '訓', 论: '論', 设: '設', 证: '證', 读: '讀', 谁: '誰', 贪: '貪',
  轨: '軌', 转: '轉', 轻: '輕', 还: '還', 这: '這', 进: '進', 远: '遠', 连: '連',
  钟: '鐘', 钵: '鉢', 长: '長', 门: '門', 闭: '閉', 间: '間', 闻: '聞', 阳: '陽',
  阴: '陰', 阶: '階', 随: '隨', 静: '靜', 顺: '順', 饱: '飽', 驰: '馳',
};

const MEDITATION_MODE_HANT_REGEX = new RegExp(
  `[${Object.keys(MEDITATION_MODE_HANT_CHAR_MAP).join('')}]`,
  'g'
);

/**
 * Converts meditation mode metadata & guided stage copy into Traditional Chinese while preserving 沉 / 周 / 只是 / 面龐.
 */
export function toZhHantMeditationModeText(text: string): string {
  if (!text) return '';
  return text.replace(
    MEDITATION_MODE_HANT_REGEX,
    (ch) => MEDITATION_MODE_HANT_CHAR_MAP[ch] ?? ch
  );
}
