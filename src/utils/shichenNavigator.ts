import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import type { LifestyleMode } from '../types';

export type ShichenSlotId =
  | 'mao_chen'
  | 'wu_noon'
  | 'shen_water'
  | 'you_calm'
  | 'xu_winddown'
  | 'hai_sleep';

export type ShichenTodoStatus = 'pending' | 'done' | 'missed';

export type ShichenActionType =
  | 'water'
  | 'breath_423'
  | 'breath_408'
  | 'meditation'
  | 'listening'
  | 'fasting';

export interface ShichenTodoItem {
  id: ShichenSlotId;
  startHour: number;
  endHour: number;
  notifyHour: number;
  notifyMinute: number;
  timeLabel: string;
  organZh: string;
  organEn: string;
  organEs: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  actionType: ShichenActionType;
  status: ShichenTodoStatus;
  isCurrent: boolean;
  isRerouted: boolean;
  rerouteReason?: string;
}

export interface ShichenBenefitSummary {
  completedCount: number;
  totalCount: number;
  reroutedCount: number;
  calmMinutesEarned: number;
  headline: string;
}

export interface ShichenNavigationPlan {
  mode: LifestyleMode;
  currentSlotId: ShichenSlotId;
  items: ShichenTodoItem[];
  rerouteHeadline: string | null;
  benefitSummary: ShichenBenefitSummary;
}

export interface ShichenSlotBlueprint {
  id: ShichenSlotId;
  startHour: number;
  endHour: number;
  notifyHour: number;
  notifyMinute: number;
  timeLabel: string;
  timeLabelEn: string;
  timeLabelEs: string;
  organZh: string;
  organEn: string;
  organEs: string;
  office: {
    titleZh: string;
    subtitleZh: string;
    actionZh: string;
    titleEn: string;
    subtitleEn: string;
    actionEn: string;
    titleEs: string;
    subtitleEs: string;
    actionEs: string;
    actionType: ShichenActionType;
    calmMinutes: number;
  };
  leisure: {
    titleZh: string;
    subtitleZh: string;
    actionZh: string;
    titleEn: string;
    subtitleEn: string;
    actionEn: string;
    titleEs: string;
    subtitleEs: string;
    actionEs: string;
    actionType: ShichenActionType;
    calmMinutes: number;
  };
}

export const SHICHEN_TODO_SLOTS: readonly ShichenSlotBlueprint[] = [
  {
    id: 'mao_chen',
    startHour: 5,
    endHour: 11,
    notifyHour: 8,
    notifyMinute: 0,
    timeLabel: '07:30 · 辰时胃经',
    timeLabelEn: '07:30 · Stomach (Chen)',
    timeLabelEs: '07:30 · Estómago (Chen)',
    organZh: '胃经旺相',
    organEn: 'Stomach Peak',
    organEs: 'Estómago',
    office: {
      titleZh: '温水醒脾 · 工位吃好早饭',
      subtitleZh: '早上喝 250ml 温水再吃蛋白质早餐，上午盯屏稳住血糖',
      actionZh: '记饮水',
      titleEn: 'Warm Water & Desk Breakfast',
      subtitleEn: '250ml warm water + protein breakfast for steady morning focus',
      actionEn: '+250ml',
      titleEs: 'Agua Tibia y Desayuno',
      subtitleEs: '250ml de agua tibia y proteína para enfoque matinal',
      actionEs: '+250ml',
      actionType: 'water',
      calmMinutes: 2,
    },
    leisure: {
      titleZh: '晨起调气 · 缓步用早餐',
      subtitleZh: '温水润脾胃，不急躁进食，留出消化裕度',
      actionZh: '记饮水',
      titleEn: 'Morning Hydration & Mindful Meal',
      subtitleEn: 'Warm water first and unhurried morning nourishment',
      actionEn: '+250ml',
      titleEs: 'Hidratación Matinal',
      subtitleEs: 'Agua tibia al despertar y desayuno tranquilo',
      actionEs: '+250ml',
      actionType: 'water',
      calmMinutes: 3,
    },
  },
  {
    id: 'wu_noon',
    startHour: 11,
    endHour: 14,
    notifyHour: 12,
    notifyMinute: 15,
    timeLabel: '12:00 · 午时心经',
    timeLabelEn: '12:00 · Heart (Wu)',
    timeLabelEs: '12:00 · Corazón (Wu)',
    organZh: '心经合阴',
    organEn: 'Heart Noon Shift',
    organEs: 'Corazón',
    office: {
      titleZh: '午后轻食停食 + 闭目养神 3 分钟',
      subtitleZh: '工位靠椅闭眼 4-2-3 呼吸 3 分钟（不用盘腿，不耽误工作）',
      actionZh: '工位4-2-3',
      titleEn: 'Noon Cutoff + 3m Desk Eyes-Closed',
      subtitleEn: 'Lean back in your office chair for 4-2-3 breathing — no cross-legs',
      actionEn: '4-2-3 Desk',
      titleEs: 'Cierre Mediodía + 3m en Silla',
      subtitleEs: 'Respiración 4-2-3 en tu silla con ojos cerrados',
      actionEs: '4-2-3 Silla',
      actionType: 'breath_423',
      calmMinutes: 3,
    },
    leisure: {
      titleZh: '过午停食 + 午间小憩蓄神',
      subtitleZh: '13 点前完成正餐，顺应阳极转阴小憩或道家 4-0-8 吐纳',
      actionZh: '进入计时',
      titleEn: 'Complete Noon Meal & Rest',
      subtitleEn: 'Close eating window on schedule with calm noon reset',
      actionEn: 'Fast Timer',
      titleEs: 'Cierre Mediodía y Descanso',
      subtitleEs: 'Termina tu comida al mediodía y descansa',
      actionEs: 'Temporizador',
      actionType: 'fasting',
      calmMinutes: 5,
    },
  },
  {
    id: 'shen_water',
    startHour: 14,
    endHour: 17,
    notifyHour: 15,
    notifyMinute: 30,
    timeLabel: '15:30 · 申时膀胱经',
    timeLabelEn: '15:30 · Bladder (Shen)',
    timeLabelEs: '15:30 · Vejiga (Shen)',
    organZh: '膀胱经通调',
    organEn: 'Bladder Channel',
    organEs: 'Vejiga',
    office: {
      titleZh: '补水代下午茶 · 4-0-8 抗饿呼气',
      subtitleZh: '下午盯屏易嘴馋：喝 250ml 温水/清茶 + 长呼 8 秒退去假饿',
      actionZh: '4-0-8 抗饿',
      titleEn: 'Tea/Water + 4-0-8 Craving Reset',
      subtitleEn: 'Replace afternoon snacks with warm water and 8s slow exhales',
      actionEn: '4-0-8 Reset',
      titleEs: 'Té + Respiración 4-0-8',
      subtitleEs: 'Calma el antojo de tarde con agua y exhalación 8s',
      actionEs: '4-0-8 Calma',
      actionType: 'breath_408',
      calmMinutes: 3,
    },
    leisure: {
      titleZh: '申时饮茶润津 · 舒展筋骨',
      subtitleZh: '申时排浊蓄水，温茶一小盏并做 4-0-8 调息',
      actionZh: '4-0-8 调息',
      titleEn: 'Afternoon Tea & 4-0-8 Breath',
      subtitleEn: 'Light tea hydration paired with Daoist 4-0-8 exhale rhythm',
      actionEn: '4-0-8 Breath',
      titleEs: 'Té y Respiración 4-0-8',
      subtitleEs: 'Hidratación suave con respiración daoísta 4-0-8',
      actionEs: '4-0-8',
      actionType: 'breath_408',
      calmMinutes: 4,
    },
  },
  {
    id: 'you_calm',
    startHour: 17,
    endHour: 19,
    notifyHour: 17,
    notifyMinute: 45,
    timeLabel: '17:45 · 酉时肾经',
    timeLabelEn: '17:45 · Kidney (You)',
    timeLabelEs: '17:45 · Riñón (You)',
    organZh: '肾经藏精',
    organEn: 'Kidney Channel',
    organEs: 'Riñón',
    office: {
      titleZh: '下班前工位收心 · 4-2-3 护眼舒肩',
      subtitleZh: '闭目坐在椅子上练 2 分钟 4-2-3 呼吸，卸下屏幕疲惫再回家',
      actionZh: '工位养神',
      titleEn: 'End-of-Work Desk Unwind (4-2-3)',
      subtitleEn: '2-minute eyes-closed chair breathwork before commute',
      actionEn: '4-2-3 Unwind',
      titleEs: 'Cierre Laboral 4-2-3',
      subtitleEs: '2 minutos de descanso ocular antes de salir',
      actionEs: '4-2-3',
      actionType: 'breath_423',
      calmMinutes: 2,
    },
    leisure: {
      titleZh: '酉时入静坐忘 · 护肾藏精',
      subtitleZh: '日落收敛浮气，椅子静坐或散盘静修 10 分钟',
      actionZh: '开始静坐',
      titleEn: 'Sunset Seated Quietude',
      subtitleEn: '10-minute gentle chair or seated stillness at dusk',
      actionEn: 'Meditate',
      titleEs: 'Quietud al Atardecer',
      subtitleEs: '10 minutos de calma sentada al ocaso',
      actionEs: 'Meditar',
      actionType: 'meditation',
      calmMinutes: 10,
    },
  },
  {
    id: 'xu_winddown',
    startHour: 19,
    endHour: 21,
    notifyHour: 20,
    notifyMinute: 0,
    timeLabel: '20:00 · 戌时心包经',
    timeLabelEn: '20:00 · Pericardium (Xu)',
    timeLabelEs: '20:00 · Pericardio (Xu)',
    organZh: '心包护心',
    organEn: 'Pericardium Calm',
    organEs: 'Pericardio',
    office: {
      titleZh: '晚间拒宵夜 · 4-0-8 道家吐纳稳胃气',
      subtitleZh: '空腹黄金期：椅子或沙发靠坐 3 分钟 4-0-8 呼吸，轻松抵住外卖诱惑',
      actionZh: '练 4-0-8',
      titleEn: 'Evening Fast Guard · 4-0-8 Breath',
      subtitleEn: 'Lean back comfortably 3m with 4-0-8 exhale to dissolve late hunger',
      actionEn: '4-0-8 Calm',
      titleEs: 'Guardia Nocturna 4-0-8',
      subtitleEs: '3 min de respiración 4-0-8 para frenar antojos nocturnos',
      actionEs: '4-0-8',
      actionType: 'breath_408',
      calmMinutes: 3,
    },
    leisure: {
      titleZh: '戌时微坐内观 · 七政谐调',
      subtitleZh: '跟随当日时辰做 10 分钟微调坐姿或轻呼吸',
      actionZh: '去打坐',
      titleEn: 'Evening Shichen Sitting',
      subtitleEn: 'Follow tonight circadian posture & calm inner breath',
      actionEn: 'Sit Now',
      titleEs: 'Meditación Nocturna',
      subtitleEs: 'Postura suave nocturna y respiración tranquila',
      actionEs: 'Meditar',
      actionType: 'meditation',
      calmMinutes: 10,
    },
  },
  {
    id: 'hai_sleep',
    startHour: 21,
    endHour: 24,
    notifyHour: 21,
    notifyMinute: 30,
    timeLabel: '21:30 · 亥时三焦经',
    timeLabelEn: '21:30 · Triple Burner (Hai)',
    timeLabelEs: '21:30 · Triple Cal. (Hai)',
    organZh: '三焦百脉安',
    organEn: 'Triple Burner Rest',
    organEs: 'Triple Calentador',
    office: {
      titleZh: '熄屏助眠 · 听经 5 分钟沉睡',
      subtitleZh: '不用硬撑坐姿，躺平听一卷原创正音经文自然入眠',
      actionZh: '睡前听经',
      titleEn: 'Lie Back & Sleep Listening',
      subtitleEn: 'Unwind effortlessly in bed with 5m calming audio',
      actionEn: 'Listen',
      titleEs: 'Audio para Dormir',
      subtitleEs: 'Relájate en la cama con 5 min de audio sereno',
      actionEs: 'Escuchar',
      actionType: 'listening',
      calmMinutes: 5,
    },
    leisure: {
      titleZh: '亥时入眠复盘 · 轻听助眠',
      subtitleZh: '百脉入静养阴，听一卷原音经典安眠至天明',
      actionZh: '去听经',
      titleEn: 'Bedtime Scripture Unwind',
      subtitleEn: 'Close the day gently with calming classic audio',
      actionEn: 'Listen',
      titleEs: 'Lectura Nocturna',
      subtitleEs: 'Cierra el día en calma con audio clásico',
      actionEs: 'Escuchar',
      actionType: 'listening',
      calmMinutes: 8,
    },
  },
] as const;

const SHICHEN_HANT_CHAR_MAP: Record<string, string> = {
  为: '為', 养: '養', 减: '減', 动: '動', 卖: '賣', 压: '壓', 发: '發', 后: '後', 听: '聽', 启: '啟',
  复: '復', 宽: '寬', 对: '對', 应: '應', 开: '開', 当: '當', 态: '態', 惫: '憊', 护: '護', 损: '損',
  敛: '斂', 时: '時', 松: '鬆', 极: '極', 气: '氣', 浊: '濁', 温: '溫', 点: '點', 盘: '盤', 纠: '糾',
  纳: '納', 练: '練', 经: '經', 结: '結', 缓: '緩', 肾: '腎', 获: '獲', 补: '補', 观: '觀', 计: '計',
  记: '記', 误: '誤', 诱: '誘', 调: '調', 谐: '諧', 质: '質', 轻: '輕', 转: '轉', 这: '這', 进: '進',
  随: '隨', 静: '靜', 项: '項', 顺: '順', 饭: '飯', 饮: '飲', 饿: '餓', 馋: '饞', 齐: '齊', 钟: '鐘',
  长: '長', 闭: '閉', 间: '間', 阳: '陽', 阴: '陰',
};

function toZhHantShichenText(input: string): string {
  return input.replace(/[^\u0000-\u00ff]/g, (ch) => SHICHEN_HANT_CHAR_MAP[ch] ?? ch);
}

function formatCompletedGainHeadline(
  language: Language,
  completedCount: number,
  totalCount: number,
  calmMinutesEarned: number,
  hasRerouted: boolean
): string {
  const norm = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
  const isHant =
    !norm.startsWith('zh-hans') &&
    (norm === 'zh-hant' ||
      norm.startsWith('zh-hant-') ||
      norm.startsWith('zh-tw') ||
      norm.startsWith('zh-hk') ||
      norm.startsWith('zh-mo'));
  const zhText = `✨ 今日已获益：完成 ${completedCount}/${totalCount} 项 · 静心 +${calmMinutesEarned} 分钟${hasRerouted ? ' · 已自动重算路线' : ''}`;
  if (isHant) return toZhHantShichenText(zhText);
  if (norm === 'zh' || norm.startsWith('zh-')) return zhText;

  const base = norm.split('-')[0];
  const langKey = base === 'in' ? 'id' : base;
  const table: Record<string, string> = {
    es: `✨ Logro Hoy: ${completedCount}/${totalCount} · +${calmMinutesEarned}m calma${hasRerouted ? ' · Ajustado' : ''}`,
    ja: `✨ 本日の成果：${completedCount}/${totalCount} 達成・静心 +${calmMinutesEarned}分${hasRerouted ? '・ルート調整済' : ''}`,
    ko: `✨ 오늘의 성취: ${completedCount}/${totalCount} 완료 · 정심 +${calmMinutesEarned}분${hasRerouted ? ' · 경로 재조정' : ''}`,
    fr: `✨ Progrès du jour : ${completedCount}/${totalCount} · +${calmMinutesEarned} min de calme${hasRerouted ? ' · Réajusté' : ''}`,
    de: `✨ Heutiger Erfolg: ${completedCount}/${totalCount} · +${calmMinutesEarned} Min. Ruhe${hasRerouted ? ' · Angepasst' : ''}`,
    pt: `✨ Ganho de Hoje: ${completedCount}/${totalCount} · +${calmMinutesEarned}m de calma${hasRerouted ? ' · Reajustado' : ''}`,
    it: `✨ Risultato di oggi: ${completedCount}/${totalCount} · +${calmMinutesEarned}m calma${hasRerouted ? ' · Adattato' : ''}`,
    ru: `✨ Успехи дня: ${completedCount}/${totalCount} · +${calmMinutesEarned} мин покоя${hasRerouted ? ' · Маршрут обновлён' : ''}`,
    ar: `✨ إنجاز اليوم: ${completedCount}/${totalCount} · +${calmMinutesEarned} د سكون${hasRerouted ? ' · تم التعديل' : ''}`,
    hi: `✨ आज की उपलब्धि: ${completedCount}/${totalCount} पूर्ण · +${calmMinutesEarned} मि शांत मन${hasRerouted ? ' · मार्ग समायोजित' : ''}`,
    th: `✨ ผลลัพธ์วันนี้: สำเร็จ ${completedCount}/${totalCount} · สงบใจ +${calmMinutesEarned} นาที${hasRerouted ? ' · ปรับเส้นทางแล้ว' : ''}`,
    vi: `✨ Thành quả hôm nay: ${completedCount}/${totalCount} · Tĩnh tâm +${calmMinutesEarned} phút${hasRerouted ? ' · Đã điều chỉnh lộ trình' : ''}`,
    id: `✨ Pencapaian Hari Ini: ${completedCount}/${totalCount} selesai · +${calmMinutesEarned}m tenang${hasRerouted ? ' · Disesuaikan' : ''}`,
  };
  return (
    table[langKey] ??
    `✨ Today's Gain: ${completedCount}/${totalCount} done · +${calmMinutesEarned}m calm${hasRerouted ? ' · Rerouted' : ''}`
  );
}

function pickLang(language: Language, zh: string, en: string, es: string): string {
  const raw = typeof language === 'string' ? language.trim() : '';
  const lower = raw.toLowerCase().replace(/_/g, '-');
  const isHant =
    !lower.startsWith('zh-hans') &&
    (lower === 'zh-hant' ||
      lower.startsWith('zh-hant-') ||
      lower.startsWith('zh-tw') ||
      lower.startsWith('zh-hk') ||
      lower.startsWith('zh-mo'));
  if (isHant) return toZhHantShichenText(zh);
  if (lower === 'zh' || lower.startsWith('zh-')) return zh;
  if (lower === 'es' || lower.startsWith('es-')) return es;
  return tx(language, en);
}

export function resolveCurrentShichenSlotId(hour: number): ShichenSlotId {
  const safeHour = Number.isFinite(hour) ? Math.floor(hour) : 12;
  const h = ((safeHour % 24) + 24) % 24;
  if (h < 11) return 'mao_chen';
  if (h < 14) return 'wu_noon';
  if (h < 17) return 'shen_water';
  if (h < 19) return 'you_calm';
  if (h < 21) return 'xu_winddown';
  return 'hai_sleep';
}

export interface BuildShichenNavigationInput {
  mode: LifestyleMode;
  statuses: Partial<Record<ShichenSlotId, ShichenTodoStatus>>;
  nowHour: number;
  language?: Language;
}

/**
 * Computes the 12-Shichen daily to-do schedule and dynamically recalculates
 * downstream recovery steps whenever an earlier item is marked 'missed'.
 */
export function buildShichenNavigationPlan(
  input: BuildShichenNavigationInput,
): ShichenNavigationPlan {
  const safeInput = input && typeof input === 'object' ? input : ({} as Partial<BuildShichenNavigationInput>);
  const safeMode: LifestyleMode = safeInput.mode === 'office' ? 'office' : 'leisure';
  const safeLang = (safeInput.language || 'zh') as Language;
  const currentSlotId = resolveCurrentShichenSlotId(safeInput.nowHour ?? 12);
  const safeStatuses = safeInput.statuses && typeof safeInput.statuses === 'object' ? safeInput.statuses : {};

  const getSlotStatus = (id: ShichenSlotId): ShichenTodoStatus => {
    const rawStatus = Object.prototype.hasOwnProperty.call(safeStatuses, id)
      ? safeStatuses[id]
      : undefined;
    return rawStatus === 'done' || rawStatus === 'missed' || rawStatus === 'pending'
      ? rawStatus
      : 'pending';
  };

  const missedSet = new Set<ShichenSlotId>(
    SHICHEN_TODO_SLOTS.filter((s) => getSlotStatus(s.id) === 'missed').map((s) => s.id)
  );

  let reroutedCount = 0;
  let calmMinutesEarned = 0;
  let completedCount = 0;
  let latestRerouteHeadline: string | null = null;

  const items: ShichenTodoItem[] = SHICHEN_TODO_SLOTS.map((slot) => {
    const cfg = safeMode === 'office' ? slot.office : slot.leisure;
    const status: ShichenTodoStatus = getSlotStatus(slot.id);
    if (status === 'done') {
      completedCount += 1;
      calmMinutesEarned += cfg.calmMinutes;
    }

    let title = pickLang(safeLang, cfg.titleZh, cfg.titleEn, cfg.titleEs);
    let subtitle = pickLang(safeLang, cfg.subtitleZh, cfg.subtitleEn, cfg.subtitleEs);
    let actionLabel = pickLang(safeLang, cfg.actionZh, cfg.actionEn, cfg.actionEs);
    let actionType: ShichenActionType = cfg.actionType;
    let isRerouted = false;
    let rerouteReason: string | undefined;

    if (status === 'pending') {
      if (slot.id === 'wu_noon' && missedSet.has('mao_chen')) {
        isRerouted = true;
        rerouteReason = pickLang(
          safeLang,
          '早段偏航重算：午饭先喝温水少油，停食宽限 +30 分钟',
          'Morning reroute: hydrate first before lunch & allow +30m cutoff grace',
          'Reajuste matinal: hidrátate antes de comer (+30m margen)'
        );
        title = pickLang(
          safeLang,
          '🧭 补救：先喝温水再午餐 · 停食顺延 30 分钟',
          '🧭 Recovery: Warm Water Lunch + 30m Grace Cutoff',
          '🧭 Ajuste: Agua Antes de Comer + 30m Margen'
        );
        subtitle = rerouteReason;
        actionLabel = pickLang(safeLang, '补水', '+250ml', '+250ml');
        actionType = 'water';
      } else if (slot.id === 'shen_water' && missedSet.has('wu_noon')) {
        isRerouted = true;
        rerouteReason = pickLang(
          safeLang,
          '午后晚食重算：不内疚！改为温水 500ml + 4-0-8 吐纳助消化',
          'Late-lunch reroute: zero guilt — 500ml water + 4-0-8 breath to settle digestion',
          'Reajuste tarde: cero culpa — agua tibia + respiración 4-0-8'
        );
        title = pickLang(
          safeLang,
          '🧭 补救路线：不纠结晚吃，温水消食 + 4-0-8 舒胃 3 分钟',
          '🧭 Recovery Route: Warm Water + 3m 4-0-8 Digestion Reset',
          '🧭 Nueva Ruta: Agua Tibia + 3m Respiración 4-0-8'
        );
        subtitle = rerouteReason;
        actionLabel = pickLang(safeLang, '4-0-8 补救', '4-0-8 Reset', '4-0-8');
        actionType = 'breath_408';
      } else if (slot.id === 'you_calm' && (missedSet.has('shen_water') || missedSet.has('wu_noon'))) {
        isRerouted = true;
        rerouteReason = pickLang(
          safeLang,
          '酉时护航重算：改为 2 分钟工位闭目 4-2-3 呼吸，立刻止损减压',
          'Afternoon reroute: quick 2m eyes-closed 4-2-3 desk reset',
          'Reajuste vespertino: 2 min de calma 4-2-3 con ojos cerrados'
        );
        title = pickLang(
          safeLang,
          '🧭 补救路线：工位闭目 4-2-3 养神 2 分钟，卸掉疲惫',
          '🧭 Recovery Route: 2m Eyes-Closed 4-2-3 Desk Reset',
          '🧭 Nueva Ruta: 2m Ojos Cerrados 4-2-3'
        );
        subtitle = rerouteReason;
        actionLabel = pickLang(safeLang, '4-2-3 养神', '4-2-3 Desk', '4-2-3');
        actionType = 'breath_423';
      } else if (
        (slot.id === 'xu_winddown' || slot.id === 'hai_sleep') &&
        (missedSet.has('wu_noon') || missedSet.has('you_calm') || missedSet.has('xu_winddown'))
      ) {
        isRerouted = true;
        rerouteReason = pickLang(
          safeLang,
          '夜间止损重算：取消硬性静坐，改为躺平 4-0-8 + 睡前听经保明日状态',
          'Night reroute: skip formal sitting — lie back with 4-0-8 breath & audio for tomorrow',
          'Reajuste nocturno: sin postura rígida — recuéstate con audio y 4-0-8'
        );
        if (slot.id === 'xu_winddown') {
          title = pickLang(
            safeLang,
            '🧭 补救路线：明早起重新对齐 · 今晚轻练 3 分钟 4-0-8',
            '🧭 Recovery Route: Light 3m 4-0-8 to Reset Tomorrow',
            '🧭 Nueva Ruta: 3m 4-0-8 para Reiniciar Mañana'
          );
          actionLabel = pickLang(safeLang, '4-0-8 呼吸', '4-0-8 Breath', '4-0-8');
          actionType = 'breath_408';
        } else {
          title = pickLang(
            safeLang,
            '🧭 补救路线：免盘腿直接躺听 5 分钟，养足精神明天重启',
            '🧭 Recovery Route: Lie Down & Listen 5m — Fresh Start Tomorrow',
            '🧭 Nueva Ruta: Escucha 5m Acostado y Reinicia Mañana'
          );
          actionLabel = pickLang(safeLang, '睡前听经', 'Sleep Audio', 'Audio');
          actionType = 'listening';
        }
        subtitle = rerouteReason;
      }
    }

    if (isRerouted) {
      reroutedCount += 1;
      if (!latestRerouteHeadline) {
        latestRerouteHeadline = rerouteReason || title;
      }
    }

    return {
      id: slot.id,
      startHour: slot.startHour,
      endHour: slot.endHour,
      notifyHour: slot.notifyHour,
      notifyMinute: slot.notifyMinute,
      timeLabel: pickLang(safeLang, slot.timeLabel, slot.timeLabelEn, slot.timeLabelEs),
      organZh: slot.organZh,
      organEn: slot.organEn,
      organEs: slot.organEs,
      title,
      subtitle,
      actionLabel,
      actionType,
      status,
      isCurrent: slot.id === currentSlotId,
      isRerouted,
      rerouteReason,
    };
  });

  const headline =
    completedCount > 0
      ? formatCompletedGainHeadline(
          safeLang,
          completedCount,
          items.length,
          calmMinutesEarned,
          reroutedCount > 0
        )
      : pickLang(
          safeLang,
          safeMode === 'office'
            ? '💼 工位免盘腿模式 · 先完成当前这 1 小步，3 分钟见效'
            : '🌿 休养正念模式 · 顺应当前时辰，先点开眼前这一步',
          safeMode === 'office'
            ? '💼 Desk-Friendly Mode · Tap today’s next 3-min micro-step'
            : '🌿 Mindful Rhythm Mode · Start the current meridian step below',
          safeMode === 'office'
            ? '💼 Modo Oficina · Haz solo el paso actual de 3 min'
            : '🌿 Modo Descanso · Empieza por el paso actual'
        );

  return {
    mode: safeMode,
    currentSlotId,
    items,
    rerouteHeadline: latestRerouteHeadline,
    benefitSummary: {
      completedCount,
      totalCount: items.length,
      reroutedCount,
      calmMinutesEarned,
      headline,
    },
  };
}

export function buildShichenNotificationPayloads(
  mode: LifestyleMode,
  language: Language = 'zh'
): Array<{ id: string; hour: number; minute: number; title: string; body: string }> {
  const safeMode: LifestyleMode = mode === 'office' ? 'office' : 'leisure';
  const safeLang = (language || 'zh') as Language;
  return SHICHEN_TODO_SLOTS.map((slot) => {
    const cfg = safeMode === 'office' ? slot.office : slot.leisure;
    const organ = pickLang(safeLang, slot.organZh, slot.organEn, slot.organEs);
    const title = pickLang(safeLang, cfg.titleZh, cfg.titleEn, cfg.titleEs);
    return {
      id: slot.id,
      hour: slot.notifyHour,
      minute: slot.notifyMinute,
      title: `🧭 ${organ} · ${title}`,
      body: pickLang(safeLang, cfg.subtitleZh, cfg.subtitleEn, cfg.subtitleEs),
    };
  });
}
