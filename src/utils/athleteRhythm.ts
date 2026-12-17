import { addLocalDays, diffLocalDays, getLocalDateString, isValidDateString } from './date';

export type AthleteDayPhase = 'training' | 'pre_game' | 'game_day' | 'recovery';
export type AthleteCampStage = 'base_camp' | 'peak_restraint' | 'final_taper' | 'game_day';

export interface AthletePhaseMeta {
  id: AthleteDayPhase;
  icon: string;
  shortZh: string;
  shortEn: string;
  shortEs: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  fastingRuleZh: string;
  fastingRuleEn: string;
  fastingRuleEs: string;
  fuelingZh: string;
  fuelingEn: string;
  fuelingEs: string;
  breathRuleZh: string;
  breathRuleEn: string;
  breathRuleEs: string;
  badgeColor: string;
}

export interface AthleteCountdownSnapshot {
  hasEvent: boolean;
  daysLeft: number | null;
  stage: AthleteCampStage;
  badgeZh: string;
  badgeEn: string;
  badgeEs: string;
  restraintRuleZh: string;
  restraintRuleEn: string;
  restraintRuleEs: string;
  maleAssistZh: string;
  maleAssistEn: string;
  maleAssistEs: string;
}

export const ATHLETE_PHASE_CATALOG: AthletePhaseMeta[] = [
  {
    id: 'training',
    icon: '🏋️',
    shortZh: '训练日',
    shortEn: 'Train',
    shortEs: 'Entreno',
    titleZh: '封训日 · 代谢灵活度与精力守恒',
    titleEn: 'Training Camp · Metabolic & CNS Focus',
    titleEs: 'Campamento · Flexibilidad y Enfoque',
    fastingRuleZh: '14:10–16:8 昼夜节律 + 训后高蛋白；重训周期减少无谓房事耗散，蓄养爆发力。',
    fastingRuleEn: '14:10–16:8 circadian window · Fight Camp Discipline protects CNS drive & power output.',
    fastingRuleEs: 'Ventana 14:10–16:8 · Disciplina de campamento protege tu energía neuromuscular.',
    fuelingZh: '💧 补液 +500ml 电解质 · 睡前 3h 清腹保深睡 HRV；少消耗、重恢复。',
    fuelingEn: 'Hydration +500ml electrolytes · 3h pre-bed gut rest & evening arousal conservation for HRV.',
    fuelingEs: '+500ml electrolitos · 3h sin cenar ni desgaste nocturno para mejorar HRV.',
    breathRuleZh: '训前 2 分钟鼻息专注 · 训后 4-4-8 长呼降低皮质醇。',
    breathRuleEn: '2m nasal warmup · 4-4-8 cooldown breathwork to drop post-session cortisol.',
    breathRuleEs: '2 min calma nasal · respiración 4-4-8 tras entrenar.',
    badgeColor: '#2E7D5B',
  },
  {
    id: 'pre_game',
    icon: '⚡',
    shortZh: '赛前蓄能',
    shortEn: 'Taper',
    shortEs: 'Pre-Juego',
    titleZh: '赛前倒计时 · 赛区封训禁欲与糖原储备',
    titleEn: 'Pre-Competition Taper · Peak Vitality Conservation',
    titleEs: 'Cuenta Regresiva · Conservación Vital',
    fastingRuleZh: '赛前柔化至 12:12 补碳；严格赛区禁欲 / 停止夜间纵欲耗精，守住多巴胺敏感度与斗志。',
    fastingRuleEn: 'Relaxes to 12:12 glycogen taper · Strict intimate restraint preserves catecholamines & edge.',
    fastingRuleEs: 'Taper 12:12 de glucógeno · Abstinencia pre-competencia preserva tu empuje nervioso.',
    fuelingZh: '守住早睡与电解质平衡；男性选手清晨配合「炼精化气」将充沛元气转为爆发专注。',
    fuelingEn: 'Lock early sleep & sodium balance · Channel morning drive into calm pre-start readiness.',
    fuelingEs: 'Sueño temprano y electrolitos · Canaliza tu vitalidad matinal hacia la competencia.',
    breathRuleZh: '睡前 4-4-4-4 方块呼吸校准交感神经，消除赛前焦虑兴奋。',
    breathRuleEn: 'Pre-sleep 4-4-4-4 Navy-SEAL Box Breathing to steady pre-competition nerves.',
    breathRuleEs: 'Respiración cuadrada 4-4-4-4 antes de dormir para templar nervios.',
    badgeColor: '#3E6B89',
  },
  {
    id: 'game_day',
    icon: '🏆',
    shortZh: '比赛日',
    shortEn: 'Match',
    shortEs: 'Partido',
    titleZh: '比赛 / 竞赛日 · 巅峰能量释放',
    titleEn: 'Match / Race Day · Peak Output Mode',
    titleEs: 'Día de Partido · Rendimiento Máximo',
    fastingRuleZh: '竞技输出第一（连胜自动护航）：赛前 2.5–3h 干净补能，维持封训期蓄积的饱满精气神。',
    fastingRuleEn: 'Performance first (streak protected): fuel clean 2.5–3h pre-start + defend conserved focus.',
    fastingRuleEs: 'Rendimiento primero (racha protegida): come 2.5–3h antes del inicio.',
    fuelingZh: '分次补水与钠镁钾电解质，忌高脂重油造成胃肠分流缺氧。',
    fuelingEn: 'Steady electrolytes pre/during play · zero heavy fat/fried foods pre-start.',
    fuelingEs: 'Electrolitos continuos · evita grasas pesadas antes de competir.',
    breathRuleZh: '上场前 3 分钟 4-4-4-4 方块呼吸 + 「一念代万念」，进入无念心流 Zone。',
    breathRuleEn: '3-min pre-start 4-4-4-4 Box Breathing + One-Anchor focus to lock into Zone flow.',
    breathRuleEs: '3 min respiración 4-4-4-4 pre-partido para entrar en zona de flujo.',
    badgeColor: '#C68B33',
  },
  {
    id: 'recovery',
    icon: '🧊',
    shortZh: '赛后恢复',
    shortEn: 'Recover',
    shortEs: 'Recup',
    titleZh: '赛后深度修复 · HRV 与神经系统重启',
    titleEn: 'Post-Match Recovery · HRV & Neural Reset',
    titleEs: 'Recuperación · HRV y Reinicio Neural',
    fastingRuleZh: '完赛补充蛋白与多酚后进入 14–16h 夜间修复，清心降肾上腺素残留，恢复精气。',
    fastingRuleEn: 'Refuel protein + polyphenols post-event, then lock a 14–16h repair window for deep HRV.',
    fastingRuleEs: 'Recarga proteína + antioxidantes y cierra ventana 14–16h para reparar.',
    fuelingZh: '睡前 3h+ 清腹配合温热电解质与镁，让静息心率尽快回落。',
    fuelingEn: '3h+ pre-bed gut rest drops resting HR faster and restores morning HRV readiness.',
    fuelingEs: 'Ayunar 3h+ antes de dormir baja el pulso en reposo y mejora HRV.',
    breathRuleZh: '5–10 分钟「一念不生」长呼放空，清理比赛亢奋余波。',
    breathRuleEn: '5–10 min Still-Mind Slow Exhale clears residual adrenaline for deep sleep.',
    breathRuleEs: '5–10 min mente en calma para liberar adrenalina residual.',
    badgeColor: '#5B629E',
  },
];

export function getAthletePhaseMeta(phase: AthleteDayPhase = 'training'): AthletePhaseMeta {
  return ATHLETE_PHASE_CATALOG.find((p) => p.id === phase) || ATHLETE_PHASE_CATALOG[0];
}

/**
 * Pure sports-science helper translating days-to-competition into Camp Vitality Conservation
 * (Fight Camp Discipline) guidance — framed for global Western sports acceptance & App Store safety.
 */
export function computeAthleteCountdown(
  eventDate?: string,
  today: string = getLocalDateString()
): AthleteCountdownSnapshot {
  if (!eventDate || !isValidDateString(eventDate)) {
    return {
      hasEvent: false,
      daysLeft: null,
      stage: 'base_camp',
      badgeZh: '封训周期未设定（点右侧设定倒计时）',
      badgeEn: 'Set Fight Camp Countdown (7d / 14d / 30d)',
      badgeEs: 'Fija tu Cuenta Regresiva (7d / 14d / 30d)',
      restraintRuleZh: '常规训练期节制私欲与熬夜消耗，保护深睡 HRV、专注敏锐度与下肢爆发力。',
      restraintRuleEn: 'Fight Camp Discipline: limit late-night drains to protect sleep HRV & neural drive.',
      restraintRuleEs: 'Disciplina de campamento: cuida el descanso nocturno y la energía neuromuscular.',
      maleAssistZh: '男性选手可用 3 分钟「炼精化气」把晨起冲动转化为训前专注动力。',
      maleAssistEn: 'Male athletes: use 3-min Vitality Reset to channel morning drive into training.',
      maleAssistEs: 'Atletas masculinos: usa 3 min de Ritual Vital para enfocar tu impulso matinal.',
    };
  }

  const safeToday = isValidDateString(today) ? today : getLocalDateString();
  const daysLeft = diffLocalDays(eventDate, safeToday);

  if (daysLeft <= 0) {
    return {
      hasEvent: true,
      daysLeft: Math.max(0, daysLeft),
      stage: 'game_day',
      badgeZh: '🏆 今日比赛日 · T-0',
      badgeEn: '🏆 Competition Day · T-0',
      badgeEs: '🏆 Día de Competencia · T-0',
      restraintRuleZh: '封训蓄能已至顶点：赛前严守清心定气、远离分神耗能，用「方块呼吸」直接上场。',
      restraintRuleEn: 'Peak conservation complete: stay locked in pre-start, save every ounce of neural drive.',
      restraintRuleEs: 'Conservación al máximo: protege tu concentración total antes de competir.',
      maleAssistZh: '赛前 3 分钟「方块呼吸 + 一念代万念」稳住肾上腺素，切忌紧张耗神。',
      maleAssistEn: '3-min Pre-Start Vitality & Box Breathing keeps adrenaline sharp and grounded.',
      maleAssistEs: '3 min de respiración cuadrada previa mantienen la adrenalina enfocada.',
    };
  }

  if (daysLeft <= 3) {
    return {
      hasEvent: true,
      daysLeft,
      stage: 'final_taper',
      badgeZh: `🔥 赛前锁定期 · T-${daysLeft} 天`,
      badgeEn: `🔥 Final Lockdown · T-${daysLeft}d`,
      badgeEs: `🔥 Recta Final · T-${daysLeft}d`,
      restraintRuleZh: `距开赛仅 ${daysLeft} 天：全天候严格禁欲保元气、零熬夜零损耗，保障赛前睾酮与反应速度峰值。`,
      restraintRuleEn: `T-${daysLeft}d strict intimate restraint & zero late nights — protect explosive readiness & reaction speed.`,
      restraintRuleEs: `T-${daysLeft}d abstinencia estricta y cero trasnoches — protege explosividad y reflejos.`,
      maleAssistZh: '若晨间躁动强烈，立即做 3 分钟「炼精化气 4-4-8」，升清降躁转化备战定力。',
      maleAssistEn: 'Male assist: run 3-min Vitality Reset on morning restlessness to keep camp discipline clean.',
      maleAssistEs: 'Asistencia masculina: realiza 3 min de respiración 4-4-8 para mantener el enfoque.',
    };
  }

  if (daysLeft <= 14) {
    return {
      hasEvent: true,
      daysLeft,
      stage: 'peak_restraint',
      badgeZh: `⚡ 赛区封训蓄能期 · T-${daysLeft} 天`,
      badgeEn: `⚡ Peak Vitality Conservation · T-${daysLeft}d`,
      badgeEs: `⚡ Conservación de Campamento · T-${daysLeft}d`,
      restraintRuleZh: `赛前 14 天黄金封训期（T-${daysLeft}天）：建议严格赛前禁欲或大幅减少消耗，守住神经兴奋度与饥饿斗志。`,
      restraintRuleEn: `14-day Fight Camp Conservation (T-${daysLeft}d): minimize intimate drain to protect dopamine sensitivity & CNS drive.`,
      restraintRuleEs: `Ventana de 14 días (T-${daysLeft}d): reduce desgaste para proteger impulso nervioso y dopamina.`,
      maleAssistZh: '每日清晨配合 3 分钟「炼精化气」，以静坐导气把欲望化为高强度训练能量。',
      maleAssistEn: 'Pair daily with 3-min Vitality Reset to transmute conserved drive into peak training output.',
      maleAssistEs: 'Combina cada mañana con 3 min de Ritual Vital para canalizar tu energía.',
    };
  }

  return {
    hasEvent: true,
    daysLeft,
    stage: 'base_camp',
    badgeZh: `🏔️ 基础封训期 · T-${daysLeft} 天`,
    badgeEn: `🏔️ Base Camp Discipline · T-${daysLeft}d`,
    badgeEs: `🏔️ Base de Campamento · T-${daysLeft}d`,
    restraintRuleZh: `距赛事 ${daysLeft} 天：有节制减少夜间消耗，稳固睡眠深度、规律补液与渐进专注力。`,
    restraintRuleEn: `T-${daysLeft}d Base Camp: space out intimate drain, protect deep-sleep recovery & circadian discipline.`,
    restraintRuleEs: `T-${daysLeft}d Base: espacia el desgaste y cuida el sueño profundo cada noche.`,
    maleAssistZh: '配合规律「炼精化气」打底，逐步培养念起不随、精力充沛的冠军体质。',
    maleAssistEn: 'Build baseline control with 3-min Vitality Reset to turn surplus energy into training consistency.',
    maleAssistEs: 'Construye control base con 3 min de Ritual Vital para entrenar con constancia.',
  };
}

/**
 * Counts consecutive daily Camp Vitality Conservation check-ins up to today (or yesterday).
 */
export function computeAthleteCampStreak(
  campCheckIns?: Record<string, boolean>,
  today: string = getLocalDateString()
): number {
  if (!campCheckIns || typeof campCheckIns !== 'object' || Array.isArray(campCheckIns)) return 0;
  const safeToday = typeof today === 'string' && today.length > 0 ? today : getLocalDateString();
  let streak = 0;
  let cursor =
    Object.prototype.hasOwnProperty.call(campCheckIns, safeToday) && campCheckIns[safeToday]
      ? safeToday
      : addLocalDays(safeToday, -1);
  while (Object.prototype.hasOwnProperty.call(campCheckIns, cursor) && campCheckIns[cursor] && streak < 3650) {
    streak += 1;
    const nextCursor = addLocalDays(cursor, -1);
    if (nextCursor === cursor) break;
    cursor = nextCursor;
  }
  return streak;
}

const ATHLETE_HANT_CHAR_MAP: Record<string, string> = {
  万: '萬',
  与: '與',
  严: '嚴',
  专: '專',
  为: '為',
  仅: '僅',
  体: '體',
  余: '餘',
  储: '儲',
  兴: '興',
  养: '養',
  军: '軍',
  冲: '衝',
  净: '淨',
  准: '準',
  减: '減',
  侧: '側',
  场: '場',
  残: '殘',
  渐: '漸',
  电: '電',
  欲: '慾',
  周: '週',
  动: '動',
  区: '區',
  发: '發',
  后: '後',
  启: '啟',
  块: '塊',
  备: '備',
  复: '復',
  奋: '奮',
  导: '導',
  将: '將',
  尽: '盡',
  巅: '巔',
  干: '乾',
  应: '應',
  开: '開',
  张: '張',
  强: '強',
  恒: '恆',
  战: '戰',
  护: '護',
  损: '損',
  斗: '鬥',
  无: '無',
  时: '時',
  昼: '晝',
  气: '氣',
  温: '溫',
  满: '滿',
  灵: '靈',
  点: '點',
  炼: '煉',
  热: '熱',
  础: '礎',
  离: '離',
  积: '積',
  稳: '穩',
  竞: '競',
  紧: '緊',
  纵: '縱',
  练: '練',
  经: '經',
  统: '統',
  维: '維',
  肠: '腸',
  肾: '腎',
  胜: '勝',
  节: '節',
  虑: '慮',
  补: '補',
  规: '規',
  计: '計',
  让: '讓',
  训: '訓',
  议: '議',
  设: '設',
  谓: '謂',
  谢: '謝',
  质: '質',
  赛: '賽',
  转: '轉',
  输: '輸',
  进: '進',
  远: '遠',
  连: '連',
  选: '選',
  释: '釋',
  钟: '鐘',
  钠: '鈉',
  钾: '鉀',
  锁: '鎖',
  锐: '銳',
  镁: '鎂',
  长: '長',
  间: '間',
  随: '隨',
  静: '靜',
  顶: '頂',
  饥: '饑',
  饱: '飽',
  饿: '餓',
  黄: '黃',
};

const ATHLETE_HANT_REGEX = new RegExp(`[${Object.keys(ATHLETE_HANT_CHAR_MAP).join('')}]`, 'g');

/**
 * Converts athlete camp rhythm Chinese copy to Traditional Chinese while keeping 神經系統 intact.
 */
export function toZhHantAthleteRhythmText(text: string): string {
  if (!text) return '';
  return text.replace(ATHLETE_HANT_REGEX, (ch) => ATHLETE_HANT_CHAR_MAP[ch] ?? ch);
}
