import {
  addLocalDays,
  getLocalDateString,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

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
  '体': '體', '内': '內', '冲': '衝', '净': '淨', '凉': '涼', '刚': '剛', '动': '動', '发': '發', '号': '號',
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

type StillMindExtendedLocale =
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

type StillMindExtendedDictLocale = Exclude<
  StillMindExtendedLocale,
  'zh' | 'zh-Hant' | 'en' | 'es'
>;

function resolveStillMindLocale(language?: string): StillMindExtendedLocale {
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

export const DISTRACTION_TAG_I18N: Record<
  StillMindExtendedDictLocale,
  Record<DistractionTag, { label: string; release: string }>
> = {
  ja: {
    greed: {
      label: '食欲・むさぼり',
      release: '食欲に気づいたら、「南無阿弥陀仏」と唱えるか、静かなひと呼吸に意識を向けましょう。',
    },
    anger: {
      label: 'イライラ・怒り',
      release: 'いら立ちに気づいたら、ゆっくり息を吐きながら「南無阿弥陀仏」と唱えましょう。胸の熱がすっと引いていきます。',
    },
    delusion: {
      label: 'ぼんやり・スマホ見',
      release: '無意識に動いていると気づいたら、気を散らすものを置き、「南無阿弥陀仏」と唱えて意識を今に戻しましょう。',
    },
    pride: {
      label: 'プライド・比較',
      release: '人と比べていると気づいたら、「南無阿弥陀仏」と唱えて胸の力を抜きましょう。自分と人の優劣をつけるのはここまで。',
    },
    doubt: {
      label: '迷い・疑い',
      release: '迷いに気づいたら → 考え直すのをいったんやめ、「南無阿弥陀仏」と唱えて落ち着いて一歩を。',
    },
    anxiety: {
      label: '不安・考えすぎ',
      release: '不安が頭の中を巡り始めたら、「南無阿弥陀仏」とひと声。過去や未来への思いを手放しましょう。',
    },
  },
  ko: {
    greed: {
      label: '식탐 · 욕심',
      release: '먹고 싶은 마음이 들면 “나무아미타불”을 외우거나 차분한 한 호흡에 집중하며 식욕이 지나가게 둬요.',
    },
    anger: {
      label: '짜증 · 화남',
      release: '짜증이 올라오면 천천히 숨을 내쉬며 “나무아미타불”을 외워요. 마음의 열기가 가라앉게 둬요.',
    },
    delusion: {
      label: '멍함 · 폰 습관',
      release: '무심코 습관대로 행동하고 있다면 주의를 빼앗는 것을 내려놓고 “나무아미타불”을 외워 마음을 다시 맑혀요.',
    },
    pride: {
      label: '자존심 · 비교',
      release: '남과 비교하는 마음이 들면 “나무아미타불”을 외우며 가슴의 긴장을 풀어요. 누가 더 나은지 따지는 마음도 내려놓아요.',
    },
    doubt: {
      label: '의심 · 흔들림',
      release: '의심이 들면 거듭 따지는 마음을 내려놓고 ‘나무아미타불’을 되뇌며 한 걸음씩 나아가요.',
    },
    anxiety: {
      label: '불안 · 걱정',
      release: '불안한 생각이 맴돌면 “나무아미타불”을 딱 한 번 외워요. 지나간 일과 앞날에 대한 걱정을 내려놓아요.',
    },
  },
  fr: {
    greed: {
      label: 'Envie',
      release: 'Une fringale se manifeste ? Récitez « Namo Amitabha » ou concentrez-vous sur une seule respiration calme pour laisser passer l’envie.',
    },
    anger: {
      label: 'Agacement',
      release: 'L’irritation monte ? Récitez « Namo Amitabha » en expirant lentement et laissez la chaleur se dissiper.',
    },
    delusion: {
      label: 'Brume / Écran',
      release: 'Vous êtes en pilote automatique ? Écartez les distractions et récitez « Namo Amitabha » pour retrouver l’esprit clair.',
    },
    pride: {
      label: 'Égo / Orgueil',
      release: 'Vous vous comparez aux autres ? Dites « Namo Amitabha », relâchez la poitrine et laissez de côté l’envie de compter les points.',
    },
    doubt: {
      label: 'Doute',
      release: 'Un doute surgit → Laissez passer les hésitations et retrouvez un pas assuré en répétant « Namo Amitabha ».',
    },
    anxiety: {
      label: 'Anxiété',
      release: 'L’anxiété tourne en boucle ? Dites une seule fois « Namo Amitabha » pour laisser passer les pensées sur le passé ou l’avenir.',
    },
  },
  de: {
    greed: {
      label: 'Verlangen',
      release: 'Spürst du Heißhunger? Sprich „Namo Amitabha“ oder richte deine Aufmerksamkeit auf einen ruhigen Atemzug, damit der Drang nachlässt.',
    },
    anger: {
      label: 'Reizung',
      release: 'Spürst du Ärger? Atme langsam aus und sprich dabei „Namo Amitabha“. Lass die Hitze des Ärgers abklingen.',
    },
    delusion: {
      label: 'Nebel / Scrollen',
      release: 'Handelst du gerade aus Gewohnheit? Leg beiseite, was dich ablenkt, und sprich „Namo Amitabha“, bis deine Gedanken wieder klar sind.',
    },
    pride: {
      label: 'Ego / Stolz',
      release: 'Vergleichst du dich gerade mit anderen? Sprich „Namo Amitabha“, entspanne deinen Brustraum und lass das innere Aufrechnen los.',
    },
    doubt: {
      label: 'Zweifel',
      release: 'Bemerkst du Zweifel? Lass das Grübeln los und finde mit „Namo Amitabha“ wieder einen sicheren Schritt.',
    },
    anxiety: {
      label: 'Unruhe',
      release: 'Kreisen deine Gedanken aus Sorge um Gestern oder Morgen? Sprich einmal „Namo Amitabha“ und lass sie los.',
    },
  },
  pt: {
    greed: {
      label: 'Desejo',
      release: 'Sentiu vontade de comer? Recite “Namo Amitabha” ou concentre-se em uma respiração tranquila até a vontade passar.',
    },
    anger: {
      label: 'Irritação',
      release: 'Sentiu irritação? Recite “Namo Amitabha” enquanto expira devagar e deixe o calor se dissipar.',
    },
    delusion: {
      label: 'Névoa / Tela',
      release: 'Entrou no piloto automático? Deixe as distrações de lado e recite “Namo Amitabha” para recuperar a clareza.',
    },
    pride: {
      label: 'Orgulho',
      release: 'Percebeu que está se comparando? Relaxe o peito ao recitar “Namo Amitabha” e deixe de contar quem está à frente.',
    },
    doubt: {
      label: 'Dúvida',
      release: 'Percebeu uma dúvida? Deixe a hesitação passar e firme o passo com “Namo Amitabha”.',
    },
    anxiety: {
      label: 'Ansiedade',
      release: 'A ansiedade entrou em ciclo? Recite “Namo Amitabha” uma vez e deixe passar os pensamentos sobre o passado e o futuro.',
    },
  },
  it: {
    greed: {
      label: 'Bramosia',
      release: 'Quando senti voglia di mangiare, recita «Namo Amitabha» o concentrati su un solo respiro tranquillo per lasciare andare l’impulso.',
    },
    anger: {
      label: 'Irritazione',
      release: 'Quando senti salire l’irritazione, recita «Namo Amitabha» durante una lenta espirazione e lascia svanire il calore.',
    },
    delusion: {
      label: 'Nebbia / Schermo',
      release: 'Quando ti accorgi di agire in automatico, metti da parte le distrazioni e recita «Namo Amitabha» per ritrovare lucidità.',
    },
    pride: {
      label: 'Orgoglio',
      release: 'Quando ti accorgi che ti confronti con gli altri, recita «Namo Amitabha», rilassa il petto e smetti di tenere il punteggio.',
    },
    doubt: {
      label: 'Dubbio',
      release: 'Quando affiora un dubbio, lascia andare l’esitazione e ritrova un passo sicuro ripetendo «Namo Amitabha».',
    },
    anxiety: {
      label: 'Ansia',
      release: 'Quando ti accorgi che l’ansia gira in tondo, recita «Namo Amitabha» una sola volta e lascia andare i pensieri sul passato e sul futuro.',
    },
  },
  ru: {
    greed: {
      label: 'Тяга',
      release: 'Потянуло к еде? Произнесите «Намо Амитабха» или сосредоточьтесь на одном спокойном вдохе и выдохе, чтобы отпустить желание.',
    },
    anger: {
      label: 'Раздражение',
      release: 'Чувствуете раздражение? На медленном выдохе произнесите «Намо Амитабха» и позвольте внутреннему жару утихнуть.',
    },
    delusion: {
      label: 'Туман / Экран',
      release: 'Действуете на автомате? Отложите всё, что отвлекает, и произнесите «Намо Амитабха», чтобы вернуть ясность мысли.',
    },
    pride: {
      label: 'Эго',
      release: 'Сравниваете себя с другими? Произнесите «Намо Амитабха», расслабьте грудь и отпустите желание выяснять, кто лучше.',
    },
    doubt: {
      label: 'Сомнение',
      release: 'Заметили сомнение? Отпустите колебания и верните шагу уверенность, повторяя «Намо Амитабха».',
    },
    anxiety: {
      label: 'Тревога',
      release: 'Тревожные мысли ходят по кругу? Один раз произнесите «Намо Амитабха» и отпустите размышления о прошлом и будущем.',
    },
  },
  ar: {
    greed: {
      label: 'رغبة',
      release: 'حين تلاحظ رغبتك في الأكل، ردّد «نامو أميتابها» أو ركّز على نفَس هادئ واحد حتى تنصرف عنها.',
    },
    anger: {
      label: 'انزعاج',
      release: 'حين تلاحظ انزعاجك، ردّد «نامو أميتابها» مع زفير بطيء ودع حرارة الانفعال تتبدّد تمامًا.',
    },
    delusion: {
      label: 'شرود / تصفح',
      release: 'حين تلاحظ أنك تتصرّف بصورة آلية، أبعد المشتّتات وردّد «نامو أميتابها» لتستعيد صفاء ذهنك.',
    },
    pride: {
      label: 'غرور / مقارنة',
      release: 'حين تلاحظ أنك تقارن نفسك بالآخرين، قل «نامو أميتابها»، وأرخِ صدرك ودع عنك حساب من يتفوّق على من.',
    },
    doubt: {
      label: 'شك',
      release: 'حين تلاحظ الشك، دع التردّد وثبّت خطوتك بترديد «نامو أميتابها».',
    },
    anxiety: {
      label: 'قلق',
      release: 'حين تلاحظ أن القلق يدور في حلقة، قل «نامو أميتابها» مرة واحدة ودع التفكير المفرط في الماضي والمستقبل يهدأ.',
    },
  },
  hi: {
    greed: {
      label: 'तलब / लोभ',
      release: 'तलब महसूस हो तो "नमो अमिताभ" जपें या एक सहज साँस पर ध्यान टिकाएँ। तलब को गुज़रने दें।',
    },
    anger: {
      label: 'चिड़चिड़ाहट',
      release: 'चिड़चिड़ाहट महसूस हो तो धीरे-धीरे साँस छोड़ते हुए "नमो अमिताभ" जपें। मन की तपिश मिटने दें।',
    },
    delusion: {
      label: 'भटकाव / स्क्रीन',
      release: 'बेख़याली में काम करते पाएँ तो ध्यान भटकाने वाली चीज़ें अलग रखें। "नमो अमिताभ" जपें और मन को फिर साफ़ होने दें।',
    },
    pride: {
      label: 'अहंकार / तुलना',
      release: 'खुद की तुलना करते पाएँ तो "नमो अमिताभ" कहें। सीने का तनाव ढीला छोड़ें और हार-जीत का हिसाब जाने दें।',
    },
    doubt: {
      label: 'संदेह',
      release: 'संदेह दिखे -> बार-बार अपने फ़ैसले पर सवाल करना छोड़ें। “नमो अमिताभ” कहकर स्थिर मन से अगला कदम बढ़ाएँ।',
    },
    anxiety: {
      label: 'चिंता',
      release: 'चिंता में बार-बार उलझ रहे हैं? एक बार "नमो अमिताभ" कहें और बीते या आने वाले कल की सोच छोड़ दें।',
    },
  },
  th: {
    greed: {
      label: 'ความอยาก',
      release: 'เมื่อรู้ตัวว่าอยากกิน → ภาวนา “นโม อมิตาภพุทธ” หรือกลับมาอยู่กับลมหายใจสงบ ๆ หนึ่งรอบ ให้ความอยากคลายลง',
    },
    anger: {
      label: 'หงุดหงิด',
      release: 'เมื่อรู้ตัวว่าหงุดหงิด → ภาวนา “นโม อมิตาภพุทธ” พร้อมผ่อนลมหายใจออกช้า ๆ ให้ความร้อนใจจางลง',
    },
    delusion: {
      label: 'เหม่อ / ไถจอ',
      release: 'เมื่อรู้ตัวว่ากำลังทำอะไรไปตามความเคยชิน → วางสิ่งรบกวน แล้วภาวนา “นโม อมิตาภพุทธ” ให้ใจกลับมาแจ่มใส',
    },
    pride: {
      label: 'อัตตา / เปรียบเทียบ',
      release: 'เมื่อรู้ตัวว่ากำลังเปรียบเทียบ → ภาวนา “นโม อมิตาภพุทธ” ผ่อนคลายกลางอก แล้ววางความคิดว่าใครเหนือกว่าใคร',
    },
    doubt: {
      label: 'ลังเลสงสัย',
      release: 'เมื่อรู้ตัวว่าลังเล → วางความคิดซ้ำไปมา แล้วก้าวต่ออย่างมั่นคงด้วยคำภาวนา “นะโม อมิตาภะ”',
    },
    anxiety: {
      label: 'กังวลวนซ้ำ',
      release: 'เมื่อรู้ตัวว่ากังวลวนซ้ำ → ภาวนา “นโม อมิตาภพุทธ” หนึ่งจบ แล้ววางความคิดเรื่องอดีตและอนาคต',
    },
  },
  vi: {
    greed: {
      label: 'Thèm muốn',
      release: 'Khi cơn thèm xuất hiện, hãy niệm “Nam mô A Di Đà Phật” hoặc chú tâm vào một hơi thở nhẹ nhàng để cơn thèm lắng xuống.',
    },
    anger: {
      label: 'Cáu giận',
      release: 'Khi thấy bực bội, hãy chậm rãi thở ra và niệm “Nam mô A Di Đà Phật”, để cơn nóng giận dần tan.',
    },
    delusion: {
      label: 'Mê mờ / Lướt máy',
      release: 'Khi thấy mình hành động theo quán tính, hãy đặt những thứ gây xao nhãng xuống và niệm “Nam mô A Di Đà Phật” để lấy lại sự sáng suốt.',
    },
    pride: {
      label: 'Ngã mạn',
      release: 'Khi thấy mình đang so sánh, hãy niệm “Nam mô A Di Đà Phật”, thả lỏng lồng ngực và buông ý hơn thua.',
    },
    doubt: {
      label: 'Nghi ngờ',
      release: 'Nhận ra nghi ngờ -> Buông bớt phân vân, vững bước với câu niệm “Nam mô A Di Đà Phật”.',
    },
    anxiety: {
      label: 'Lo âu',
      release: 'Khi thấy mình cứ lo nghĩ mãi, hãy niệm một câu “Nam mô A Di Đà Phật” để buông những suy tư về chuyện đã qua và chuyện chưa tới.',
    },
  },
  id: {
    greed: {
      label: 'Mengidam',
      release: 'Saat dorongan muncul -> Ucapkan "Namo Amitabha" atau jangkarkan diri pada satu napas tenang untuk meredakan keinginan.',
    },
    anger: {
      label: 'Kejengkelan',
      release: 'Saat jengkel muncul -> Ucapkan "Namo Amitabha" dengan hembusan perlahan agar panas hati mereda.',
    },
    delusion: {
      label: 'Linglung / Layar',
      release: 'Saat autopilot muncul -> Letakkan gangguan dan ucapkan "Namo Amitabha" untuk kembali ke kejernihan.',
    },
    pride: {
      label: 'Gengsi / Ego',
      release: 'Saat membandingkan diri -> Lembutkan dada dengan "Namo Amitabha" dan lepaskan perhitungan ego.',
    },
    doubt: {
      label: 'Keraguan',
      release: 'Saat ragu muncul -> Hentikan keraguan dan mantapkan langkah dengan "Namo Amitabha".',
    },
    anxiety: {
      label: 'Kecemasan',
      release: 'Saat cemas berputar -> Lepaskan pikiran masa lalu dan depan dengan satu ucapan "Namo Amitabha".',
    },
  },
};

/**
 * Resolves a 7-Day Still-Mind distraction button label and release cue across all 16 locales.
 */
export function localizeDistractionTag(
  tag: DistractionMeta,
  language?: string
): { label: string; release: string } {
  const loc = resolveStillMindLocale(language);
  if (loc === 'zh-Hant') {
    return {
      label: toZhHantStillMindText(tag.zh),
      release: toZhHantStillMindText(tag.releaseZh),
    };
  }
  if (loc === 'zh') return { label: tag.zh, release: tag.releaseZh };
  if (loc === 'es') return { label: tag.es, release: tag.releaseEs };
  if (loc === 'en') return { label: tag.en, release: tag.releaseEn };
  return DISTRACTION_TAG_I18N[loc]?.[tag.id] ?? { label: tag.en, release: tag.releaseEn };
}

export const STILL_MIND_ANCHOR_I18N: Record<
  StillMindExtendedLocale,
  Record<StillMindAnchor, string>
> = {
  zh: { pure_anchor: '🙏 念阿弥陀佛', breath_count: '🌬️ 数息观住', mental_noting: '🏷️ 念起标记' },
  'zh-Hant': { pure_anchor: '🙏 念阿彌陀佛', breath_count: '🌬️ 數息觀住', mental_noting: '🏷️ 念起標記' },
  en: { pure_anchor: '🙏 Namo Amitabha', breath_count: '🌬️ Breath Count', mental_noting: '🏷️ Mental Noting' },
  es: { pure_anchor: '🙏 Recitar Amitabha', breath_count: '🌬️ Contar Respiro', mental_noting: '🏷️ Etiquetar' },
  ja: { pure_anchor: '🙏 念仏・あみだ', breath_count: '🌬️ 数息観の呼吸', mental_noting: '🏷️ ラベリング' },
  ko: { pure_anchor: '🙏 나무아미타불', breath_count: '🌬️ 호흡 세기', mental_noting: '🏷️ 생각 알아차림' },
  fr: { pure_anchor: '🙏 Mantra Amitabha', breath_count: '🌬️ Compte souffle', mental_noting: '🏷️ Observation' },
  de: { pure_anchor: '🙏 Amitabha-Ruf', breath_count: '🌬️ Atem zählen', mental_noting: '🏷️ Wahrnehmen' },
  pt: { pure_anchor: '🙏 Mantra Amitabha', breath_count: '🌬️ Contar Sopro', mental_noting: '🏷️ Observar' },
  it: { pure_anchor: '🙏 Mantra Amitabha', breath_count: '🌬️ Conta Respiro', mental_noting: '🏷️ Osservazione' },
  ru: { pure_anchor: '🙏 Намо Амитабха', breath_count: '🌬️ Счёт дыхания', mental_noting: '🏷️ Отметка мыслей' },
  ar: { pure_anchor: '🙏 ذكر أميتابها', breath_count: '🌬️ عدّ الأنفاس', mental_noting: '🏷️ ملاحظة الفكر' },
  hi: { pure_anchor: '🙏 नमो अमिताभ', breath_count: '🌬️ श्वास गणना', mental_noting: '🏷️ विचार बोध' },
  th: { pure_anchor: '🙏 นะโม อมิตาภะ', breath_count: '🌬️ นับลมหายใจ', mental_noting: '🏷️ กำหนดรู้' },
  vi: { pure_anchor: '🙏 Nam Mô A Di Đà', breath_count: '🌬️ Đếm hơi thở', mental_noting: '🏷️ Ghi nhận niệm' },
  id: { pure_anchor: '🙏 Lantun Amitabha', breath_count: '🌬️ Hitung Napas', mental_noting: '🏷️ Amati Pikiran' },
};

/**
 * Resolves a 7-Day Still-Mind Focus Anchor chip label across all 16 locales.
 */
export function localizeStillMindAnchor(
  anchor: StillMindAnchor,
  language?: string
): string {
  const loc = resolveStillMindLocale(language);
  const dict = STILL_MIND_ANCHOR_I18N[loc] ?? STILL_MIND_ANCHOR_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, anchor)
    ? dict[anchor]
    : STILL_MIND_ANCHOR_I18N.en.pure_anchor;
}
