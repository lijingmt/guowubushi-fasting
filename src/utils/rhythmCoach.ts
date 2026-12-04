import type { Language } from '../i18n/translations';
import type { CravingEvent, DailyCheckIn, UserSettings, UserStats, WellnessRecord } from '../types';
import { analyzeCravingTide } from './cravingTide';
import { getAthletePhaseMeta } from './athleteRhythm';
import { getLocalDateString, isChineseLanguage } from './date';
import { FASTING_TIERS, getEffectiveDaySchedule, getRecommendedTier } from './fastingRhythm';
import { getSolarTermInfo } from './solarTerm';
import { isVitalityResetAllowed } from './vitalityReset';
import { buildLocalHealthAdvice, type LocalHealthSignalSnapshot } from './localHealthAdvisor';

export type CoachActionType =
  | 'hunger_rescue'
  | 'flex_pause'
  | 'fasting_timer'
  | 'meditation'
  | 'vitality_reset'
  | 'still_mind';

export interface DailyCoachInsight {
  id:
    | 'cycle_rest'
    | 'athlete_phase'
    | 'vitality_reset'
    | 'craving_prep'
    | 'fatigue_flex'
    | 'tier_upgrade'
    | 'momentum';
  icon: string;
  badge: string;
  title: string;
  body: string;
  actionLabel: string;
  actionType: CoachActionType;
}

/**
 * Pure local algorithmic coach synthesizing craving tide peak hours, recent fatigue/sleep signals,
 * seasonal rhythm, and tier readiness into one actionable daily suggestion (zero cloud cost).
 */
export function buildDailyCoachInsight({
  stats,
  wellnessRecords,
  cravingEvents,
  settings,
  healthMetrics = null,
  vitalityTodayCount = 0,
  now = new Date(),
  language = 'zh',
}: {
  stats: Pick<UserStats, 'completedDays' | 'currentStreak'>;
  checkInRecords?: DailyCheckIn[];
  wellnessRecords: WellnessRecord[];
  cravingEvents: CravingEvent[];
  settings: Pick<
    UserSettings,
    | 'fastingTier'
    | 'weeklySchedule'
    | 'pausePass'
    | 'cyclePauseActive'
    | 'cyclePauseUntilDate'
    | 'athleteMode'
    | 'athleteDayPhase'
    | 'vitalityProfile'
  >;
  healthMetrics?: LocalHealthSignalSnapshot | null;
  vitalityTodayCount?: number;
  now?: Date;
  language?: Language;
}): DailyCoachInsight {
  const isZh = isChineseLanguage(language);
  const isEs = language === 'es';

  const currentHour = now.getHours();
  const todayStr = getLocalDateString(now);

  // -1. Menstrual Cycle Free Sanctuary guard (disables morning vitality reset & strict fasting stress)
  if (
    settings.cyclePauseActive &&
    (!settings.cyclePauseUntilDate || todayStr <= settings.cyclePauseUntilDate)
  ) {
    return {
      id: 'cycle_rest',
      icon: '🌸',
      badge: isZh ? '节律教练 · 生理期温养护航' : isEs ? 'Coach · Descanso Menstrual' : 'Rhythm Coach · Cycle Sanctuary',
      title: isZh
        ? '生理期温养休息中，已免费暂停严格断食与化气功法'
        : isEs
        ? 'Modo descanso menstrual activo (racha protegida gratis)'
        : 'Period Rest Mode active — streak protected for free',
      body: isZh
        ? '经期以保暖补铁与舒缓静心为主，勿强行导气或长时饥饿；可随时点下方进入免费的「一念不生」柔静安神。'
        : isEs
        ? 'Prioriza descanso térmico e hidratación suave. Tu racha permanece 100% protegida.'
        : 'Focus on warm nourishment and gentle rest; intense fasting & upward breathwork are paused safely.',
      actionLabel: isZh ? '免费静心安神' : isEs ? 'Calma Gratis' : 'Free Gentle Stillness',
      actionType: 'still_mind',
    };
  }

  // -0.5 Pro Athlete Mode circadian & fueling phase coach
  if (settings.athleteMode) {
    const phaseMeta = getAthletePhaseMeta(settings.athleteDayPhase || 'training');
    return {
      id: 'athlete_phase',
      icon: phaseMeta.icon,
      badge: isZh ? '职业运动员节律 · 专业模式' : isEs ? 'Modo Atleta Pro' : 'Pro Athlete Mode',
      title: isZh ? phaseMeta.titleZh : isEs ? phaseMeta.titleEs : phaseMeta.titleEn,
      body: isZh ? phaseMeta.fastingRuleZh : isEs ? phaseMeta.fastingRuleEs : phaseMeta.fastingRuleEn,
      actionLabel: isZh ? '练赛前无念专注' : isEs ? 'Enfoque Deportivo' : 'Pre-Start Still Mind',
      actionType: 'still_mind',
    };
  }

  // 0. Morning window (05:00-10:59): suggest Morning Vitality Reset ONLY when male/classic mode is enabled
  if (
    isVitalityResetAllowed(settings.vitalityProfile) &&
    currentHour >= 5 &&
    currentHour <= 10 &&
    vitalityTodayCount === 0
  ) {
    return {
      id: 'vitality_reset',
      icon: '🌅',
      badge: isZh ? '节律教练 · 晨起炼精化气' : isEs ? 'Coach · Ritual Matinal' : 'Rhythm Coach · Morning Reset',
      title: isZh
        ? '晨起元气充盈，3 分钟化躁为清明专注'
        : isEs
        ? 'Canaliza tu energía matinal en 3 min de enfoque'
        : 'Channel morning vitality into 3-min calm focus',
      body: isZh
        ? '清晨阳气初生易见欲望起伏，以 4-4-8 长呼气升清降浊、立下今日正事之志，神清气爽开启高效一天。'
        : isEs
        ? 'La respiración 4-4-8 calma impulsos matinales y transforma la energía en claridad y disciplina.'
        : '4-4-8 slow-exhale breathwork settles morning urges and anchors your vitality into deep work or training.',
      actionLabel: isZh ? '开始 3 分钟化气' : isEs ? 'Iniciar Ritual (3 min)' : 'Start 3-Min Reset',
      actionType: 'vitality_reset',
    };
  }
  const daySchedule = getEffectiveDaySchedule(now, settings);
  const solarTerm = getSolarTermInfo(now);
  const cravingTide = analyzeCravingTide(cravingEvents);
  const localHealthAdvice = buildLocalHealthAdvice(healthMetrics, language);
  const recentWellness = wellnessRecords.slice(-3);
  const avgEnergy =
    recentWellness.length > 0
      ? recentWellness.reduce((sum, r) => sum + r.energy, 0) / recentWellness.length
      : null;
  const avgSleep =
    recentWellness.length > 0
      ? recentWellness.reduce((sum, r) => sum + r.sleep, 0) / recentWellness.length
      : null;

  // 0.8 On-device biometric recovery guard (HRV / RHR / Apple Health sleep stored strictly locally)
  if (localHealthAdvice.hasPersonalSignals && localHealthAdvice.readinessTier === 'gentle_recovery') {
    return {
      id: 'fatigue_flex',
      icon: '🫀',
      badge: isZh ? '本机健康洞察 · 柔和护航' : isEs ? 'Salud Local · Recuperación' : 'On-Device Health · Gentle Day',
      title: localHealthAdvice.headline,
      body: `${localHealthAdvice.fastingTip} ${localHealthAdvice.meditationTip}`,
      actionLabel: isZh ? '10分钟静心调养' : isEs ? 'Meditar 10 min' : '10m Recovery Sit',
      actionType: 'meditation',
    };
  }

  // 1. Fatigue / Sleep dip guard (mirrors BodyFast adaptive Coach + rest-day prevention of burnout)
  if (
    daySchedule.status === 'active' &&
    ((avgEnergy !== null && avgEnergy <= 2.4) || (avgSleep !== null && avgSleep <= 2.4))
  ) {
    return {
      id: 'fatigue_flex',
      icon: '🛟',
      badge: isZh ? '节律教练 · 柔和护航' : isEs ? 'Coach · Recuperación' : 'Rhythm Coach · Recovery',
      title: isZh
        ? '近几日精力或睡眠偏低，今日可启用柔性节律'
        : isEs
        ? 'Energía baja últimamente: prueba hoy un ritmo más suave'
        : 'Low energy detected — consider a gentle day today',
      body: isZh
        ? `${solarTerm.nameZh}之际宜顺势调养：点击首页日晷右上角阶梯，可开启「弹性休养日」或 14:10 初阶窗口，不伤连胜。`
        : isEs
        ? 'Activa un Día Libre o cambia a 14:10 para proteger tu descanso sin perder tu racha.'
        : 'Taking a Scheduled Rest Day or shifting to 14:10 protects recovery without breaking your streak.',
      actionLabel: isZh ? '静心舒缓 10 分钟' : isEs ? 'Meditar 10 min' : '10m Calm Sitting',
      actionType: 'meditation',
    };
  }

  // 2. Craving tide proactive interception near peak hour or evening hunger window
  if (cravingTide.peakBucket && cravingTide.peakBucket.count >= 2 && currentHour >= 14) {
    const pk = cravingTide.peakBucket;
    return {
      id: 'craving_prep',
      icon: '🌊',
      badge: isZh ? '节律教练 · 潮汐预警' : isEs ? 'Coach · Alerta de Antojo' : 'Rhythm Coach · Tide Prep',
      title: isZh
        ? `你常在「${pk.nameZh} (${pk.range})」想进食`
        : isEs
        ? `Tus antojos suelen aparecer en ${pk.shortEn} (${pk.range})`
        : `Cravings often peak around ${pk.shortEn} (${pk.range})`,
      body: isZh
        ? `冲浪成功率已达 ${cravingTide.survivalRatePct}%。提前备好一杯温开水或淡清茶，若馋意来袭可用「抗饿急救」2 分钟呼吸度过。`
        : isEs
        ? `Llevas ${cravingTide.survivalRatePct}% de éxito. Prepara agua tibia o té y usa Rescate 2 min si aparece hambre.`
        : `You've overcome ${cravingTide.survivalRatePct}% of waves. Keep warm water nearby or tap Craving Rescue if hungry.`,
      actionLabel: isZh ? '打开抗饿急救' : isEs ? 'Abrir Rescate' : 'Craving Rescue',
      actionType: 'hunger_rescue',
    };
  }

  // 3. Tier progression suggestion when user unlocked a higher tier
  const curTier = settings.fastingTier || 'beginner';
  const recTier = getRecommendedTier(stats.completedDays);
  const rank: Record<string, number> = { beginner: 0, intermediate: 1, classic: 2 };
  if (rank[recTier] > rank[curTier]) {
    const targetMeta = FASTING_TIERS[recTier];
    return {
      id: 'tier_upgrade',
      icon: '⛰️',
      badge: isZh ? '节律教练 · 进阶提示' : isEs ? 'Coach · Siguiente Nivel' : 'Rhythm Coach · Level Up',
      title: isZh
        ? `已稳步达成 ${stats.completedDays} 天，可挑战「${targetMeta.nameZh} (${targetMeta.ratio})」`
        : isEs
        ? `${stats.completedDays} días completados: listo para ${targetMeta.nameEs} (${targetMeta.ratio})`
        : `${stats.completedDays} days steady — ready for ${targetMeta.nameEn} (${targetMeta.ratio})`,
      body: isZh
        ? `你的身体已逐步适应当前窗口，尝试在日晷卡片右上角切换或仅在工作日体验 ${targetMeta.windowZh}。`
        : isEs
        ? `Tu metabolismo ya se adaptó. Prueba ${targetMeta.windowEs} en tu horario flexible semanal.`
        : `Your circadian rhythm is adapting cleanly. Try ${targetMeta.windowEn} on weekdays via the Sundial tier selector.`,
      actionLabel: isZh ? '开启单次断食计时' : isEs ? 'Abrir Temporizador' : 'Open Fasting Timer',
      actionType: 'fasting_timer',
    };
  }

  // 4. Default balanced seasonal & hydration coaching
  const morningWindow = currentHour < 13;
  return {
    id: 'momentum',
    icon: '🧭',
    badge: isZh ? `节律教练 · ${solarTerm.nameZh}` : isEs ? `Coach · ${solarTerm.nameEn}` : `Rhythm Coach · ${solarTerm.nameEn}`,
    title: morningWindow
      ? isZh
        ? `早午营养蓄能 · ${FASTING_TIERS[curTier].windowZh}`
        : isEs
        ? `Nutrición de mañana · ${FASTING_TIERS[curTier].windowEs}`
        : `Morning nourishment · ${FASTING_TIERS[curTier].windowEn}`
      : isZh
      ? `晚间净腹安神 · 稳守 ${stats.currentStreak} 天连胜`
      : isEs
      ? `Calma nocturna · Protege tu racha de ${stats.currentStreak} días`
      : `Evening stillness · Protecting your ${stats.currentStreak}-day streak`,
    body: isZh
      ? morningWindow
        ? `${solarTerm.tipZh} 进食窗优先保证优质蛋白与膳食纤维，下午更不易馋饿。`
        : '睡前保持 3 小时以上清腹有助于提升深度睡眠质量；微饿时先饮 250ml 温水观察 10 分钟。'
      : isEs
      ? morningWindow
        ? `${solarTerm.tipEn} Prioriza proteína y fibra en tu ventana de comida.`
        : 'Descansa el estómago al menos 3 h antes de dormir para mejorar tu sueño profundo.'
      : morningWindow
      ? `${solarTerm.tipEn} Prioritize clean protein and fiber now for effortless fasting later.`
      : 'Leaving 3+ hours between your last meal and sleep deepens recovery; sip warm water first if tempted.',
    actionLabel: morningWindow
      ? isZh ? '启动单次断食计时' : isEs ? 'Temporizador' : 'Start Fasting Timer'
      : isZh ? '抗饿呼吸急救' : isEs ? 'Respiración Anti-antojo' : 'Ride Out Cravings',
    actionType: morningWindow ? 'fasting_timer' : 'hunger_rescue',
  };
}
