import { addLocalDays, getLocalDateString } from './date';

export type DistractionTag = 'greed' | 'anger' | 'delusion' | 'pride' | 'doubt' | 'anxiety';
export type StillMindAnchor = 'pure_anchor' | 'breath_count' | 'mental_noting';

export interface DistractionMeta {
  id: DistractionTag;
  icon: string;
  zh: string;
  en: string;
  es: string;
  releaseZh: string;
  releaseEn: string;
  releaseEs: string;
}

export interface StillMindCurriculumDay {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  targetDistraction: DistractionTag;
  pureLandZh: string;
  pureLandEn: string;
  pureLandEs: string;
  westernZh: string;
  westernEn: string;
  westernEs: string;
  drillZh: string;
  drillEn: string;
  drillEs: string;
}

export interface StillMindDayLog {
  date: string;
  dayNumber: number;
  caughtCount: number;
  chantCount?: number;
  minutesPracticed: number;
  tags: Partial<Record<DistractionTag, number>>;
  completed: boolean;
}

export interface StillMindState {
  active: boolean;
  startDate: string | null;
  anchor: StillMindAnchor;
  completedCycles: number;
  logs: Record<string, StillMindDayLog>;
}

export interface StillMindProgress {
  active: boolean;
  currentDay: number; // 1..7
  consecutiveDays: number;
  completedCycles: number;
  totalCaught: number;
  todayCaught: number;
  todayChants: number;
  todayMinutes: number;
  todayDone: boolean;
  topDistraction: DistractionTag | null;
}

export const DEFAULT_STILL_MIND_STATE: StillMindState = {
  active: true,
  startDate: null,
  anchor: 'pure_anchor',
  completedCycles: 0,
  logs: {},
};

export const DISTRACTION_TAGS: DistractionMeta[] = [
  {
    id: 'greed',
    icon: '🍎',
    zh: '贪 / 食欲色欲',
    en: 'Craving',
    es: 'Deseo',
    releaseZh: '贪念起 → 立即默念「阿弥陀佛」，以一句清净佛号取代贪爱妄想。',
    releaseEn: 'Craving noticed -> Recite "Namo Amitabha" or anchor into one calm breath to replace the urge.',
    releaseEs: 'Deseo detectado -> Recita "Namo Amitabha" o respira hondo para disolverlo.',
  },
  {
    id: 'anger',
    icon: '🔥',
    zh: '嗔 / 烦躁怒火',
    en: 'Irritation',
    es: 'Enojo',
    releaseZh: '嗔火起 → 立即默念「阿弥陀佛」，一念佛号化怒为清凉。',
    releaseEn: 'Irritation noticed -> Recite "Namo Amitabha" with a slow exhale; let heat dissolve cleanly.',
    releaseEs: 'Irritación detectada -> Recita "Namo Amitabha" exhalando lento.',
  },
  {
    id: 'delusion',
    icon: '🌫️',
    zh: '痴 / 昏沉刷屏',
    en: 'Fog / Scroll',
    es: 'Niebla',
    releaseZh: '昏沉散乱起 → 立即默念「阿弥陀佛」，清醒回到当下这一念。',
    releaseEn: 'Autopilot noticed -> Put distractions down and recite "Namo Amitabha" back into clarity.',
    releaseEs: 'Niebla detectada -> Deja el móvil y vuelve con "Namo Amitabha".',
  },
  {
    id: 'pride',
    icon: '🏔️',
    zh: '慢 / 比较傲慢',
    en: 'Ego',
    es: 'Ego',
    releaseZh: '慢心比较起 → 立即默念「阿弥陀佛」，心平如镜无争无傲。',
    releaseEn: 'Comparison noticed -> Soften your chest with "Namo Amitabha" and drop ego scorekeeping.',
    releaseEs: 'Comparación vista -> Suaviza el ego con "Namo Amitabha".',
  },
  {
    id: 'doubt',
    icon: '❔',
    zh: '疑 / 怀疑动摇',
    en: 'Doubt',
    es: 'Duda',
    releaseZh: '疑心动摇起 → 立即默念「阿弥陀佛」，真信定心不动摇。',
    releaseEn: 'Doubt noticed -> Drop second-guessing; steady your step with "Namo Amitabha".',
    releaseEs: 'Duda vista -> Suelta las dudas y afirma tu calma con "Namo Amitabha".',
  },
  {
    id: 'anxiety',
    icon: '🌀',
    zh: '焦虑 / 内耗担忧',
    en: 'Anxiety',
    es: 'Ansiedad',
    releaseZh: '焦虑内耗起 → 立即默念「阿弥陀佛」，过去未来皆放下，只守这一句。',
    releaseEn: 'Anxiety loop noticed -> Drop past/future overthinking with one single "Namo Amitabha".',
    releaseEs: 'Ansiedad vista -> Suelta el futuro con una frase serena: "Namo Amitabha".',
  },
];

export const SEVEN_DAY_STILL_MIND_CURRICULUM: StillMindCurriculumDay[] = [
  {
    day: 1,
    titleZh: 'Day 1 · 觉察念起（不怕念起，只怕觉迟）',
    titleEn: 'Day 1 · Catch the First Thought',
    titleEs: 'Día 1 · Detectar el Primer Pensamiento',
    targetDistraction: 'anxiety',
    pureLandZh: '净土心法：「不怕念起，只怕觉迟」。念头刚冒头即照破，如猫捕鼠般敏捷。',
    pureLandEn: 'Eastern lens: Thoughts arise naturally; instant awareness dissolves momentum.',
    pureLandEs: 'Oriente: No temas al pensamiento; solo detéctalo apenas nace.',
    westernZh: '西方对照：正念觉察标记（Mental Noting / Vipassana）与 Emmet Fox「7日心理洁食」。',
    westernEn: 'Western parallel: Mental Noting & Emmet Fox’s 7-Day Mental Diet.',
    westernEs: 'Occidente: Etiquetado Mental y Dieta Mental de 7 Días.',
    drillZh: '今天每次分神内耗，立即轻点上方对应按钮标记 1 次 + 静坐 5 分钟。',
    drillEn: 'Tap a distraction button every time your mind drifts + sit quietly 5 min.',
    drillEs: 'Toca un botón cada vez que la mente divague + 5 min de quietud.',
  },
  {
    day: 2,
    titleZh: 'Day 2 · 化贪止欲（淡泊少欲，身轻心清）',
    titleEn: 'Day 2 · Dissolve Craving & Compulsion',
    titleEs: 'Día 2 · Soltar el Deseo Impulsivo',
    targetDistraction: 'greed',
    pureLandZh: '净土心法：看破五欲虚幻不实，一口清茶、一念定锚胜过口腹与多巴胺放纵。',
    pureLandEn: 'Eastern lens: Observe appetite & sensory craving without obediently feeding them.',
    pureLandEs: 'Oriente: Observa el antojo sin alimentarlo por impulso.',
    westernZh: '西方对照：冲浪戒断（Urge Surfing）与多巴胺基线重置（Dopamine Fasting）。',
    westernEn: 'Western parallel: Dopamine Baseline Reset & Urge Surfing CBT.',
    westernEs: 'Occidente: Ayuno de Dopamina y Surf de Impulsos.',
    drillZh: '遇到食欲、刷短视频或感官诱惑时，标记「贪」并静候 60 秒潮汐退去。',
    drillEn: 'Log Craving whenever impulse strikes and watch the wave crest & pass in 60s.',
    drillEs: 'Registra Deseo cuando surja un impulso y obsérvalo pasar en 60s.',
  },
  {
    day: 3,
    titleZh: 'Day 3 · 息嗔平躁（一念嗔起，化怒为水）',
    titleEn: 'Day 3 · Cool Reactivity & Irritation',
    titleEs: 'Día 3 · Calmar Irritación y Reactividad',
    targetDistraction: 'anger',
    pureLandZh: '净土心法：境界来考验时「忍辱波罗蜜」，不让一言不合烧毁三日清净功夫。',
    pureLandEn: 'Eastern lens: Spot irritation in the body before words escape; protect inner peace.',
    pureLandEs: 'Oriente: Nota la chispa de enfado antes de hablar y protege tu calma.',
    westernZh: '西方对照：斯多葛「刺激与回应之间的空隙」（Viktor Frankl Space）+ 迷走神经呼吸。',
    westernEn: 'Western parallel: Stoic Stimulus-Response Gap + Vagal Exhale Brake.',
    westernEs: 'Occidente: Pausa Estoica entre estímulo y respuesta.',
    drillZh: '情绪上头时立即点「嗔」，配合 3 口长呼气将胸口热气归零。',
    drillEn: 'Tap Irritation immediately on frustration and take 3 slow 8s exhales.',
    drillEs: 'Toca Enojo al frustrarte y haz 3 exhalaciones lentas.',
  },
  {
    day: 4,
    titleZh: 'Day 4 · 破痴清醒（离昏沉散乱，如日照雾）',
    titleEn: 'Day 4 · Cut Through Brain Fog & Autopilot',
    titleEs: 'Día 4 · Disipar la Niebla y Piloto Automático',
    targetDistraction: 'delusion',
    pureLandZh: '净土心法：昏沉无明时提起精神，一字一句清清楚楚，从散乱昏睡中唤醒。',
    pureLandEn: 'Eastern lens: Replace mindless drifting with crisp present-moment clarity.',
    pureLandEs: 'Oriente: Sustituye la distracción mecánica por presencia nítida.',
    westernZh: '西方对照：卡尔·纽波特 Digital Minimalism（深度专注）& 默认模式网络（DMN）静音。',
    westernEn: 'Western parallel: Deep Work Attention Restoration & DMN Quieting.',
    westernEs: 'Occidente: Trabajo Profundo y Silencio de Red Neuronal por Defecto.',
    drillZh: '戒除无意识滑手机 1 天，发现手伸向屏幕即刻标记「痴」并回归正念。',
    drillEn: 'Catch reflex phone checking, tap Fog / Scroll, and refocus on one task.',
    drillEs: 'Detecta el gesto de mirar el móvil sin motivo y vuelve a tu tarea.',
  },
  {
    day: 5,
    titleZh: 'Day 5 · 降慢谦和（无比较心，水低成海）',
    titleEn: 'Day 5 · Dissolve Comparison & Ego',
    titleEs: 'Día 5 · Soltar Comparación y Ego',
    targetDistraction: 'pride',
    pureLandZh: '净土心法：不争高下、不生傲慢亦不自卑，心量放平如大海水。',
    pureLandEn: 'Eastern lens: Step off the status treadmill — calm equanimity needs no applause.',
    pureLandEs: 'Oriente: Suelta la carrera de estatus; la mente serena no compite.',
    westernZh: '西方对照：ACT（接纳承诺疗法）自我如背景（Self-as-Context）与非评判正念。',
    westernEn: 'Western parallel: ACT Cognitive Defusion & Non-Judgmental Awareness.',
    westernEs: 'Occidente: Defusión Cognitiva (ACT) y Conciencia sin Juicio.',
    drillZh: '浮现攀比、好胜或委屈念头时标记「慢」，默念「各安其位，心平事顺」。',
    drillEn: 'Notice comparison or defensive pride, tap Ego, and soften your jaw/shoulders.',
    drillEs: 'Al comparar o defender el ego, registra Ego y relaja los hombros.',
  },
  {
    day: 6,
    titleZh: 'Day 6 · 断疑安住（不忧未来，定如磐石）',
    titleEn: 'Day 6 · Drop Doubt & Future Worries',
    titleEs: 'Día 6 · Disolver Dudas y Preocupación',
    targetDistraction: 'doubt',
    pureLandZh: '净土心法：真信切愿，不再三心二意回头张望；只管老实把这一息守定。',
    pureLandEn: 'Eastern lens: End second-guessing; trust the steady rhythm of daily practice.',
    pureLandEs: 'Oriente: Abandona las dudas cíclicas y confía en tu ritmo constante.',
    westernZh: '西方对照：Waking Up / Headspace「Thought-Labeling」与神经可塑性习惯巩固。',
    westernEn: 'Western parallel: Sam Harris “Look for the Thinker” & Anxiety Extinguishment.',
    westernEs: 'Occidente: Observar el pensamiento sin creerle y extinción de ansiedad.',
    drillZh: '发现反复纠结与内耗，点「疑」或「焦虑」后立刻起身做一件 2 分钟微行动。',
    drillEn: 'Catch overthinking loops with Doubt/Anxiety, then act cleanly for 2 min.',
    drillEs: 'Caza bucles mentales y actúa con serenidad durante 2 minutos.',
  },
  {
    day: 7,
    titleZh: 'Day 7 · 净念相继 · 一念不生',
    titleEn: 'Day 7 · Unbroken Stillness (No Stray Thought)',
    titleEs: 'Día 7 · Quietud Continua Sin Distracción',
    targetDistraction: 'anxiety',
    pureLandZh: '净土圆满：「都摄六根，净念相继」。如清水静止，万象映现而不留痕迹。',
    pureLandEn: 'Eastern peak: Six senses gathered inward — continuous stillness beyond noise.',
    pureLandEs: 'Cima oriental: Sentidos recogidos hacia dentro en quietud continua.',
    westernZh: '西方对照：Pure Awareness / Effortless Mindfulness（无为觉知与流心零内耗状态）。',
    westernEn: 'Western parallel: Flow-State Presence & DMN Quieting (Waking Up / Huber Reset).',
    westernEs: 'Occidente: Estado de Flujo Puro y Mente Silenciosa.',
    drillZh: '今日完成 10–15 分钟深静定「净念相继」，体会零内耗的清明自由。',
    drillEn: 'Complete a 10–15 min Still-Mind sit anchoring every sense into quiet clarity.',
    drillEs: 'Completa 10–15 min de quietud profunda sin seguir ningún pensamiento.',
  },
];

const VALID_DISTRACTION_TAGS = new Set<DistractionTag>([
  'greed',
  'anger',
  'delusion',
  'pride',
  'doubt',
  'anxiety',
]);

export function computeStillMindProgress(
  state: StillMindState,
  todayDate: string = getLocalDateString()
): StillMindProgress {
  const safeNonNeg = (n: unknown): number =>
    typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0;

  const safeState = state && typeof state === 'object' ? state : DEFAULT_STILL_MIND_STATE;
  const safeToday = typeof todayDate === 'string' && todayDate.length > 0 ? todayDate : getLocalDateString();
  const logs =
    safeState.logs && typeof safeState.logs === 'object' && !Array.isArray(safeState.logs)
      ? safeState.logs
      : {};
  const todayLog = Object.prototype.hasOwnProperty.call(logs, safeToday) ? logs[safeToday] : undefined;
  const todayCaught = safeNonNeg(todayLog?.caughtCount);
  const todayChants = safeNonNeg(todayLog?.chantCount);
  const todayMinutes = safeNonNeg(todayLog?.minutesPracticed);
  const todayDone = Boolean(todayLog?.completed);

  let consecutiveDays = 0;
  let cursor = todayDone ? safeToday : addLocalDays(safeToday, -1);
  while (Object.prototype.hasOwnProperty.call(logs, cursor) && logs[cursor]?.completed && consecutiveDays < 3650) {
    consecutiveDays += 1;
    const nextCursor = addLocalDays(cursor, -1);
    if (nextCursor === cursor) break;
    cursor = nextCursor;
  }

  let totalCaught = 0;
  const tagTotals: Partial<Record<DistractionTag, number>> = {};
  for (const log of Object.values(logs)) {
    if (!log || typeof log !== 'object') continue;
    totalCaught += safeNonNeg(log.caughtCount);
    if (log.tags && typeof log.tags === 'object' && !Array.isArray(log.tags)) {
      for (const [tag, cnt] of Object.entries(log.tags)) {
        if (!VALID_DISTRACTION_TAGS.has(tag as DistractionTag)) continue;
        const t = tag as DistractionTag;
        tagTotals[t] = (tagTotals[t] || 0) + safeNonNeg(cnt);
      }
    }
  }

  let topDistraction: DistractionTag | null = null;
  let maxTagCount = 0;
  for (const [tag, cnt] of Object.entries(tagTotals)) {
    if ((cnt || 0) > maxTagCount) {
      maxTagCount = cnt || 0;
      topDistraction = tag as DistractionTag;
    }
  }

  // Current challenge day advances based on completed consecutive streak (wraps cleanly into next cycle after 7)
  const completedCount = Object.values(logs).filter((l) => Boolean(l?.completed)).length;
  const cycleDay =
    consecutiveDays > 0
      ? todayDone
        ? ((consecutiveDays - 1) % 7) + 1
        : (consecutiveDays % 7) + 1
      : (completedCount % 7) + (todayDone ? 0 : 1);
  const currentDay = Math.min(7, Math.max(1, cycleDay || 1));

  return {
    active: Boolean(safeState.active),
    currentDay,
    consecutiveDays,
    completedCycles: safeNonNeg(safeState.completedCycles),
    totalCaught,
    todayCaught,
    todayChants,
    todayMinutes,
    todayDone,
    topDistraction,
  };
}

const STILL_MIND_HANT_CHAR_MAP: Record<string, string> = {
  '万': '萬', '与': '與', '专': '專', '为': '為', '习': '習', '乱': '亂', '争': '爭', '会': '會',
  '体': '體', '冲': '衝', '净': '淨', '凉': '涼', '刚': '剛', '动': '動', '发': '發', '号': '號',
  '后': '後', '唤': '喚', '圆': '圓', '复': '復', '头': '頭', '实': '實', '对': '對', '将': '將',
  '巩': '鞏', '并': '並', '应': '應', '张': '張', '弥': '彌', '归': '歸', '当': '當', '忧': '憂',
  '怀': '懷', '态': '態', '惯': '慣', '愿': '願', '摇': '搖', '断': '斷', '无': '無', '时': '時',
  '标': '標', '机': '機', '来': '來', '毁': '毀', '气': '氣', '洁': '潔', '满': '滿', '点': '點',
  '烦': '煩', '烧': '燒', '热': '熱', '爱': '愛', '状': '狀', '现': '現', '疗': '療', '痴': '癡',
  '离': '離', '纠': '糾', '纳': '納', '纵': '縱', '纽': '紐', '线': '線', '经': '經', '结': '結',
  '络': '絡', '继': '繼', '绪': '緒', '网': '網', '罗': '羅', '胜': '勝', '虑': '慮', '虚': '虛',
  '视': '視', '觉': '覺', '认': '認', '让': '讓', '记': '記', '评': '評', '识': '識', '诱': '誘',
  '诺': '諾', '谦': '謙', '贪': '貪', '轻': '輕', '较': '較', '过': '過', '这': '這', '迟': '遲',
  '迹': '跡', '钟': '鐘', '钮': '鈕', '锚': '錨', '镜': '鏡', '长': '長', '间': '間', '雾': '霧',
  '静': '靜', '顺': '順', '频': '頻', '验': '驗',
};

/**
 * Converts 7-Day Still-Mind curriculum & urge-tag Simplified Chinese copy into
 * Traditional Chinese while preserving 只 (只守 / 只怕 / 只管).
 */
export function toZhHantStillMindText(input: string): string {
  if (!input) return input;
  const text = input.includes('反复') ? input.split('反复').join('反覆') : input;
  let out = '';
  for (const ch of text) {
    out += STILL_MIND_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}
