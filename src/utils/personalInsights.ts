import type {
  DailyCheckIn,
  CravingEvent,
  FastingSession,
  PracticeRecord,
  WeightRecord,
  WellnessRecord,
} from '../types';
import { analyzeCravingTide, toZhHantCravingTideText } from './cravingTide';
import { diffLocalDays, isValidDateString } from './date';

export interface PersonalInsightCard {
  id: string;
  category: 'energy' | 'craving' | 'weight_plateau' | 'consistency';
  tier: 'free' | 'pro';
  icon: string;
  badgeZh: string;
  badgeEn: string;
  badgeEs: string;
  headlineZh: string;
  headlineEn: string;
  headlineEs: string;
  actionZh: string;
  actionEn: string;
  actionEs: string;
  metricPill: string;
  isPlateauAlert?: boolean;
}

export interface PersonalInsightsReport {
  insights: PersonalInsightCard[];
  plateauDetected: boolean;
  plateauDays: number;
}

function toKg(weight: number, unit: 'kg' | 'jin' | 'lb'): number {
  if (unit === 'jin') return weight / 2;
  if (unit === 'lb') return weight * 0.453592;
  return weight;
}

function dayDiff(dateA: string, dateB: string): number {
  const delta = Math.abs(diffLocalDays(dateB, dateA));
  return Number.isFinite(delta) ? delta : 0;
}

const safeScore1To5 = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= 5 ? v : 3;

const safeNonNegInt = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

/**
 * Generates cross-metric single-sentence insights from local fasting, wellness,
 * craving, meditation, and weight logs, including automatic >=5-day plateau detection.
 */
export function generatePersonalInsights(input: {
  checkInRecords: DailyCheckIn[];
  weightRecords: WeightRecord[];
  wellnessRecords: WellnessRecord[];
  cravingEvents: CravingEvent[];
  practiceRecords: PracticeRecord[];
  fastingSessions?: FastingSession[];
  currentStreak: number;
  pausePassesUsed?: number;
  weightUnit: 'kg' | 'jin' | 'lb';
}): PersonalInsightsReport {
  const insights: PersonalInsightCard[] = [];

  const safeCheckIns = Array.isArray(input?.checkInRecords) ? input.checkInRecords : [];
  const checkInSuccessSet = new Set(
    safeCheckIns.filter((c) => Boolean(c) && c.completed && typeof c.date === 'string').map((c) => c.date)
  );

  // 1. Free Card: Fasting x Energy / Sleep Attribution
  const wellness = Array.isArray(input?.wellnessRecords) ? input.wellnessRecords : [];
  let fastWellnessCount = 0;
  let fastEnergySum = 0;
  let fastSleepSum = 0;
  let nonFastWellnessCount = 0;
  let nonFastEnergySum = 0;

  for (const w of wellness) {
    if (!w || typeof w.date !== 'string') continue;
    const energy = safeScore1To5(w.energy);
    const sleep = safeScore1To5(w.sleep);
    if (checkInSuccessSet.has(w.date)) {
      fastWellnessCount += 1;
      fastEnergySum += energy;
      fastSleepSum += sleep;
    } else {
      nonFastWellnessCount += 1;
      nonFastEnergySum += energy;
    }
  }

  if (fastWellnessCount >= 2) {
    const avgFastEnergy = (fastEnergySum / fastWellnessCount).toFixed(1);
    const avgFastSleep = (fastSleepSum / fastWellnessCount).toFixed(1);
    const delta =
      nonFastWellnessCount >= 1
        ? (fastEnergySum / fastWellnessCount - nonFastEnergySum / nonFastWellnessCount).toFixed(1)
        : null;

    insights.push({
      id: 'energy_sleep',
      category: 'energy',
      tier: 'free',
      icon: '✨',
      badgeZh: '身心归因',
      badgeEn: 'Energy Link',
      badgeEs: 'Energía y Sueño',
      headlineZh:
        delta && Number(delta) > 0.1
          ? `守戒日精力均值 ${avgFastEnergy}/5，比未守戒日高 +${delta} 分，睡眠质量 ${avgFastSleep}/5。`
          : `你在守戒日的精力稳定在 ${avgFastEnergy}/5，晚间睡眠评分保持 ${avgFastSleep}/5。`,
      headlineEn:
        delta && Number(delta) > 0.1
          ? `Fasting days average ${avgFastEnergy}/5 energy (+${delta} higher than off-days) with ${avgFastSleep}/5 sleep.`
          : `Your fasting days hold ${avgFastEnergy}/5 energy and ${avgFastSleep}/5 restorative sleep.`,
      headlineEs:
        delta && Number(delta) > 0.1
          ? `Los días de ayuno promedian ${avgFastEnergy}/5 de energía (+${delta}) y ${avgFastSleep}/5 de sueño.`
          : `Tus días de ayuno mantienen ${avgFastEnergy}/5 de energía y ${avgFastSleep}/5 de descanso.`,
      actionZh: '继续在断食结束时顺手点一下「体感微记」，趋势会更精准。',
      actionEn: 'Keep logging your post-fast mood pulse so this trend sharpens weekly.',
      actionEs: 'Sigue registrando tu estado tras cada ayuno para afinar la tendencia.',
      metricPill: `${avgFastEnergy}/5`,
    });
  } else {
    insights.push({
      id: 'energy_sleep',
      category: 'energy',
      tier: 'free',
      icon: '✨',
      badgeZh: '身心归因',
      badgeEn: 'Energy Link',
      badgeEs: 'Energía y Sueño',
      headlineZh: '再记录 2 次断食后精力与睡眠评分，这里会自动算出守戒对你精力的真实加成。',
      headlineEn: 'Log 2 more wellness pulses to unlock your personal fasting-to-energy correlation.',
      headlineEs: 'Registra 2 pulsos más de bienestar para calcular tu mejora real de energía.',
      actionZh: '可在上方切换到「身心体感」或断食结束卡片一键记录。',
      actionEn: 'Use the Wellness tab above or the post-fast prompt to log in 2 seconds.',
      actionEs: 'Usa la pestaña Bienestar arriba o la tarjeta tras terminar tu ayuno.',
      metricPill: `${Math.min(2, fastWellnessCount)}/2`,
    });
  }

  // 2. Pro Card: Craving Peak & Meditation Survival
  const tide = analyzeCravingTide(Array.isArray(input?.cravingEvents) ? input.cravingEvents : []);
  const practiceCount = Array.isArray(input?.practiceRecords) ? input.practiceRecords.length : 0;
  insights.push({
    id: 'craving_meditation',
    category: 'craving',
    tier: 'pro',
    icon: '🌊',
    badgeZh: '潮汐复盘',
    badgeEn: 'Craving Tide',
    badgeEs: 'Marea de Antojo',
    headlineZh:
      tide.totalEvents > 0 && tide.peakBucket
        ? `你抗住欲念的成功率达 ${tide.survivalRatePct}%；高发于 ${tide.peakBucket.nameZh}(${tide.peakBucket.range})，配合 ${practiceCount} 次静修稳心。`
        : `你已完成 ${practiceCount} 次木鱼静坐，多顺手点一次「抗饿冲浪」即可锁定最易嘴馋时段。`,
    headlineEn:
      tide.totalEvents > 0 && tide.peakBucket
        ? `You beat ${tide.survivalRatePct}% of cravings; peak hits at ${tide.peakBucket.nameEn} (${tide.peakBucket.range}) alongside ${practiceCount} calm sessions.`
        : `${practiceCount} mindfulness sessions logged. Tag one craving wave on Home to pinpoint your peak hour.`,
    headlineEs:
      tide.totalEvents > 0 && tide.peakBucket
        ? `Superaste el ${tide.survivalRatePct}% de antojos; pico en ${tide.peakBucket.range} junto a ${practiceCount} sesiones de calma.`
        : `${practiceCount} sesiones de calma registradas. Etiqueta un antojo en Inicio para hallar tu hora crítica.`,
    actionZh: '已可由系统在欲念高发前 15 分钟发出温和喝水呼吸提示。',
    actionEn: 'Smart Craving Guard can alert you 15 minutes before that peak window.',
    actionEs: 'La alerta inteligente puede avisarte 15 minutos antes de esa hora pico.',
    metricPill: tide.totalEvents > 0 ? `${tide.survivalRatePct}%` : `${practiceCount}×`,
  });

  // 3. Pro Card: 14-Day Weight Trend & Plateau Detector (>= 5 days within <= 0.4 kg spread)
  const safeUnit: 'kg' | 'jin' | 'lb' =
    input?.weightUnit === 'jin' || input?.weightUnit === 'lb' ? input.weightUnit : 'kg';
  const safeWeightsInput = Array.isArray(input?.weightRecords) ? input.weightRecords : [];
  const sortedWeights = [...safeWeightsInput]
    .filter(
      (w) =>
        Boolean(w) &&
        isValidDateString(w.date) &&
        typeof w.weight === 'number' &&
        Number.isFinite(w.weight) &&
        w.weight > 0
    )
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.id || '').localeCompare(String(b.id || '')));
  let plateauDetected = false;
  let plateauDays = 0;

  if (sortedWeights.length >= 3) {
    const recentSlice = sortedWeights.slice(-6);
    const spanDays = dayDiff(recentSlice[0].date, recentSlice[recentSlice.length - 1].date);
    const kgs = recentSlice.map((w) => toKg(w.weight, safeUnit));
    let minKg = Infinity;
    let maxKg = -Infinity;
    for (const kg of kgs) {
      if (Number.isFinite(kg)) {
        if (kg < minKg) minKg = kg;
        if (kg > maxKg) maxKg = kg;
      }
    }
    const spreadKg = Number.isFinite(minKg) && Number.isFinite(maxKg) ? maxKg - minKg : 0;
    if (spanDays >= 5 && spreadKg <= 0.45) {
      plateauDetected = true;
      plateauDays = spanDays;
    }
  }

  let weightHeadlineZh = '近 14 天再添几条晨起体重，即可追踪温和代谢曲线与平台期预警。';
  let weightHeadlineEn = 'Add a few morning weigh-ins to track your 14-day curve and plateau alerts.';
  let weightHeadlineEs = 'Añade más pesajes matutinos para seguir tu curva de 14 días y mesetas.';
  let weightActionZh = '建议每周同一时间称重 2-3 次，避免单日水分波动焦虑。';
  let weightActionEn = 'Weigh 2-3 mornings a week at the same hour to smooth out water noise.';
  let weightActionEs = 'Pésate 2 o 3 mañanas por semana a la misma hora para evitar ruido hídrico.';
  let weightMetric = '--';

  if (plateauDetected) {
    weightHeadlineZh = `体重已连续 ${plateauDays} 天在窄幅内波动（平台期信号），代谢正在重新定标。`;
    weightHeadlineEn = `Weight held steady across ${plateauDays} days (plateau signal) as metabolism recalibrates.`;
    weightHeadlineEs = `Peso estable durante ${plateauDays} días (señal de meseta) mientras se ajusta tu metabolismo.`;
    weightActionZh = '破局建议：连续 2 天把封斋提前 1 小时，并将午餐蛋白升至 35g+。';
    weightActionEn = 'Breakthrough tip: move cutoff 1h earlier for 2 days and boost lunch protein to 35g+.';
    weightActionEs = 'Impulso: adelanta el cierre 1h por 2 días y sube la proteína del almuerzo a 35g+.';
    weightMetric = `${plateauDays}d`;
  } else if (sortedWeights.length >= 2) {
    const first = sortedWeights[Math.max(0, sortedWeights.length - 14)];
    const last = sortedWeights[sortedWeights.length - 1];
    const diff = Number((last.weight - first.weight).toFixed(1));
    const unitLabel = safeUnit;
    const sign = diff > 0 ? '+' : '';
    weightHeadlineZh = `近期体重变化 ${sign}${diff} ${unitLabel}，走势整体受「过午止食」节律稳步引导。`;
    weightHeadlineEn = `Recent weight shift is ${sign}${diff} ${unitLabel}, moving steadily with your fasting cadence.`;
    weightHeadlineEs = `Cambio reciente de ${sign}${diff} ${unitLabel}, avanzando con tu ritmo de ayuno.`;
    weightActionZh = '保持平稳复食与饮水，不刻意节食更容易长久守住成果。';
    weightActionEn = 'Stay hydrated and keep gentle refeeds steady rather than cutting calories steeply.';
    weightActionEs = 'Mantén hidratación y comidas equilibradas sin restricciones extremas.';
    weightMetric = `${sign}${diff}${unitLabel}`;
  }

  insights.push({
    id: 'weight_plateau',
    category: 'weight_plateau',
    tier: 'pro',
    icon: plateauDetected ? '🧭' : '⚖️',
    badgeZh: plateauDetected ? '平台破局' : '体重归因',
    badgeEn: plateauDetected ? 'Plateau Tip' : 'Weight Curve',
    badgeEs: plateauDetected ? 'Ajuste Meseta' : 'Curva de Peso',
    headlineZh: weightHeadlineZh,
    headlineEn: weightHeadlineEn,
    headlineEs: weightHeadlineEs,
    actionZh: weightActionZh,
    actionEn: weightActionEn,
    actionEs: weightActionEs,
    metricPill: weightMetric,
    isPlateauAlert: plateauDetected,
  });

  // 4. Pro Card: Consistency & Pause-Pass Protection
  const completedCount = checkInSuccessSet.size;
  const sessionsCount = Array.isArray(input?.fastingSessions)
    ? input.fastingSessions.filter((s) => Boolean(s) && s.status === 'completed').length
    : 0;
  const safeStreak = safeNonNegInt(input?.currentStreak);
  const pauseUsed = safeNonNegInt(input?.pausePassesUsed);
  insights.push({
    id: 'consistency_rhythm',
    category: 'consistency',
    tier: 'pro',
    icon: '🏅',
    badgeZh: '节律护航',
    badgeEn: 'Streak Health',
    badgeEs: 'Consistencia',
    headlineZh: `累计守戒 ${completedCount} 天（当前连胜 ${safeStreak} 天），期间借豁免机制稳住了 ${pauseUsed} 次波动。`,
    headlineEn: `${completedCount} total fast days (${safeStreak}-day active streak) with ${pauseUsed} Pause Pass shields used wisely.`,
    headlineEs: `${completedCount} días logrados (racha de ${safeStreak}d) con ${pauseUsed} Pases de Pausa aplicados.`,
    actionZh:
      sessionsCount >= 3
        ? `已完成 ${sessionsCount} 次完整计时断食，第 ${Math.max(7, safeStreak + 3)} 天连胜近在咫尺。`
        : '即使遇到聚餐日，也可以顺手启用豁免或切换 14h 轻养档位保持连贯。',
    actionEn:
      sessionsCount >= 3
        ? `${sessionsCount} timed fasts completed—your ${Math.max(7, safeStreak + 3)}-day milestone is within reach.`
        : 'On busy social days, drop to 14:10 or apply a Pause Pass instead of breaking rhythm.',
    actionEs:
      sessionsCount >= 3
        ? `${sessionsCount} ayunos cronometrados completados; tu hito de ${Math.max(7, safeStreak + 3)} días está cerca.`
        : 'En días sociales ajusta a 14:10 o usa un Pase de Pausa sin perder el hábito.',
    metricPill: `${safeStreak}d`,
  });

  return {
    insights,
    plateauDetected,
    plateauDays,
  };
}

const PERSONAL_INSIGHTS_HANT_CHAR_MAP: Record<string, string> = {
  与: '與',
  于: '於',
  会: '會',
  体: '體',
  养: '養',
  冲: '衝',
  准: '準',
  几: '幾',
  动: '動',
  势: '勢',
  单: '單',
  发: '發',
  变: '變',
  后: '後',
  启: '啟',
  周: '週',
  复: '復',
  实: '實',
  对: '對',
  导: '導',
  将: '將',
  并: '並',
  归: '歸',
  当: '當',
  录: '錄',
  护: '護',
  换: '換',
  斋: '齋',
  断: '斷',
  时: '時',
  机: '機',
  条: '條',
  标: '標',
  档: '檔',
  欲: '慾',
  温: '溫',
  点: '點',
  盘: '盤',
  称: '稱',
  稳: '穩',
  线: '線',
  结: '結',
  统: '統',
  继: '繼',
  续: '續',
  胜: '勝',
  节: '節',
  虑: '慮',
  计: '計',
  议: '議',
  记: '記',
  评: '評',
  谢: '謝',
  质: '質',
  贯: '貫',
  趋: '趨',
  踪: '蹤',
  轻: '輕',
  达: '達',
  过: '過',
  这: '這',
  连: '連',
  选: '選',
  里: '裡',
  钟: '鐘',
  锁: '鎖',
  键: '鍵',
  长: '長',
  间: '間',
  静: '靜',
  顺: '順',
  预: '預',
  饮: '飲',
  饿: '餓',
  馋: '饞',
  鱼: '魚',
};

const PERSONAL_INSIGHTS_HANT_REGEX = new RegExp(
  `[${Object.keys(PERSONAL_INSIGHTS_HANT_CHAR_MAP).join('')}]`,
  'g'
);

/**
 * Converts Personal Rhythm Insights Chinese copy to Traditional Chinese while preserving 平台 / 系統 / 累計 / 丑時.
 */
export function toZhHantPersonalInsightsText(text: string): string {
  if (!text) return '';
  return toZhHantCravingTideText(
    text.replace(PERSONAL_INSIGHTS_HANT_REGEX, (ch) => PERSONAL_INSIGHTS_HANT_CHAR_MAP[ch] ?? ch)
  );
}
