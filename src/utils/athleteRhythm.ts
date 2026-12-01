export type AthleteDayPhase = 'training' | 'pre_game' | 'game_day' | 'recovery';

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

export const ATHLETE_PHASE_CATALOG: AthletePhaseMeta[] = [
  {
    id: 'training',
    icon: '🏋️',
    shortZh: '训练日',
    shortEn: 'Train',
    shortEs: 'Entreno',
    titleZh: '常规训练日 · Zone 2 代谢灵活度',
    titleEn: 'Training Day · Metabolic Flexibility',
    titleEs: 'Día de Entreno · Flexibilidad',
    fastingRuleZh: '建议 14:10 或 16:8；高强度力量训练后 45 分钟内补充足量优质蛋白。',
    fastingRuleEn: '14:10–16:8 circadian window · hit high-protein refuel after heavy strength work.',
    fastingRuleEs: 'Ventana 14:10–16:8 · recarga proteína tras entreno de fuerza.',
    fuelingZh: '💧 补液目标 +500ml 电解质；睡前 3 小时清腹以拉高夜间 HRV。',
    fuelingEn: 'Hydration +500ml electrolytes · 3h pre-sleep gut rest boosts overnight HRV.',
    fuelingEs: 'Hidratación +500ml sales · 3h sin comer antes de dormir mejora HRV.',
    breathRuleZh: '训前 2 分钟鼻息专注 · 训后 4-4-8 长呼降交感神经心率。',
    breathRuleEn: '2m nasal warmup · 4-4-8 cooldown breathwork to lower post-session cortisol.',
    breathRuleEs: '2 min calma nasal · respiración 4-4-8 tras entrenar.',
    badgeColor: '#2E7D5B',
  },
  {
    id: 'pre_game',
    icon: '⚡',
    shortZh: '赛前蓄能',
    shortEn: 'Taper',
    shortEs: 'Pre-Juego',
    titleZh: '赛前减量蓄能 · 糖原与神经校准',
    titleEn: 'Pre-Competition Taper · Glycogen Prep',
    titleEs: 'Pre-Competencia · Carga de Glucógeno',
    fastingRuleZh: '自动柔化为 12:12 宽容节律：白天分次补充易消化复合碳水，保障肝/肌糖原充盈。',
    fastingRuleEn: 'Auto-relaxes to 12:12 gentle taper: steady clean carbs for full glycogen stores.',
    fastingRuleEs: 'Ritmo suave 12:12: carbohidratos limpios para cargar glucógeno.',
    fuelingZh: '早点完餐以守住深睡与反应速度；睡前仅可少量温水，忌生冷与刺激饮料。',
    fuelingEn: 'Finish dinner early to lock deep sleep & reaction speed · prioritize sodium/water.',
    fuelingEs: 'Cena temprano para proteger sueño profundo y reflejos.',
    breathRuleZh: '睡前 4-4-4-4 方块呼吸校准神经兴奋度，保持大战前「静水深流」。',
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
    titleZh: '比赛 / 竞赛日 · 巅峰能量供给',
    titleEn: 'Match / Race Day · Peak Output Mode',
    titleEs: 'Día de Partido · Rendimiento Máximo',
    fastingRuleZh: '竞技表现优先，暂停严格时长考核（连胜护航）：赛前 2.5–3 小时稳态进食。',
    fastingRuleEn: 'Performance first (streak protected): fuel clean 2.5–3h pre-start + micro-sips.',
    fastingRuleEs: 'Rendimiento primero (racha protegida): come 2.5–3h antes del inicio.',
    fuelingZh: '分次补水与钠镁钾电解质，避免赛前高脂重油造成胃肠分流缺氧。',
    fuelingEn: 'Steady electrolytes pre/during play · zero heavy fat/fried foods pre-start.',
    fuelingEs: 'Electrolitos continuos · evita grasas pesadas antes de competir.',
    breathRuleZh: '上场前 3 分钟 4-4-4-4 方块呼吸，进入专注无念「心流 Zone」。',
    breathRuleEn: '3-min pre-start 4-4-4-4 Box Breathing to lock into calm Zone focus.',
    breathRuleEs: '3 min respiración 4-4-4-4 pre-partido para entrar en zona de flujo.',
    badgeColor: '#C68B33',
  },
  {
    id: 'recovery',
    icon: '🧊',
    shortZh: '赛后恢复',
    shortEn: 'Recover',
    shortEs: 'Recup',
    titleZh: '赛后深度修复 · HRV 与睡眠重启',
    titleEn: 'Post-Match Recovery · HRV & Sleep Reset',
    titleEs: 'Recuperación · HRV y Sueño Profundo',
    fastingRuleZh: '完赛及时补充蛋白+矿物质后收口，利用晚间 14–16h 轻断食窗口降低炎症与氧化应激。',
    fastingRuleEn: 'Refuel protein + polyphenols post-event, then lock an early 14–16h overnight repair window.',
    fastingRuleEs: 'Recarga proteína + antioxidantes y cierra ventana 14–16h para reparar.',
    fuelingZh: '晚间 3+ 小时清腹让静息心率尽快回落、提升深睡与成长激素脉冲。',
    fuelingEn: '3h+ pre-bed gut rest drops resting HR faster and restores morning HRV.',
    fuelingEs: 'Ayunar 3h+ antes de dormir baja el pulso en reposo y mejora HRV.',
    breathRuleZh: '6-8 分钟「一念不生」长呼放空，清理比赛肾上腺素残留。',
    breathRuleEn: '5–10 min Still-Mind Slow Exhale clears residual adrenaline for deep sleep.',
    breathRuleEs: '5–10 min mente en calma para liberar adrenalina residual.',
    badgeColor: '#5B629E',
  },
];

export function getAthletePhaseMeta(phase: AthleteDayPhase = 'training'): AthletePhaseMeta {
  return ATHLETE_PHASE_CATALOG.find((p) => p.id === phase) || ATHLETE_PHASE_CATALOG[0];
}
