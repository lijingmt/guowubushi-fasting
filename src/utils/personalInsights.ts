import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import type {
  DailyCheckIn,
  CravingEvent,
  FastingSession,
  PracticeRecord,
  WeightRecord,
  WellnessRecord,
} from '../types';
import { analyzeCravingTide, toZhHantCravingTideText } from './cravingTide';
import {
  diffLocalDays,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
} from './date';

export type PersonalInsightI18nMeta =
  | { kind: 'energy_delta'; avgFastEnergy: string; delta: string; avgFastSleep: string }
  | { kind: 'energy_steady'; avgFastEnergy: string; avgFastSleep: string }
  | { kind: 'energy_empty' }
  | { kind: 'craving_peak'; survivalRatePct: number; peakNameEn: string; peakRange: string; practiceCount: number }
  | { kind: 'craving_empty'; practiceCount: number }
  | { kind: 'weight_plateau'; plateauDays: number }
  | { kind: 'weight_trend'; signedDiff: string; unitLabel: string }
  | { kind: 'weight_empty' }
  | { kind: 'consistency'; completedCount: number; safeStreak: number; pauseUsed: number; sessionsCount: number; nextMilestone: number };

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
  i18nMeta?: PersonalInsightI18nMeta;
}

export interface LocalizedPersonalInsightCard {
  badge: string;
  headline: string;
  action: string;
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
      i18nMeta:
        delta && Number(delta) > 0.1
          ? { kind: 'energy_delta', avgFastEnergy, delta, avgFastSleep }
          : { kind: 'energy_steady', avgFastEnergy, avgFastSleep },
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
      i18nMeta: { kind: 'energy_empty' },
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
    i18nMeta:
      tide.totalEvents > 0 && tide.peakBucket
        ? {
            kind: 'craving_peak',
            survivalRatePct: tide.survivalRatePct,
            peakNameEn: tide.peakBucket.nameEn,
            peakRange: tide.peakBucket.range,
            practiceCount,
          }
        : { kind: 'craving_empty', practiceCount },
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
  let weightI18nMeta: PersonalInsightI18nMeta = { kind: 'weight_empty' };

  if (plateauDetected) {
    weightHeadlineZh = `体重已连续 ${plateauDays} 天在窄幅内波动（平台期信号），代谢正在重新定标。`;
    weightHeadlineEn = `Weight held steady across ${plateauDays} days (plateau signal) as metabolism recalibrates.`;
    weightHeadlineEs = `Peso estable durante ${plateauDays} días (señal de meseta) mientras se ajusta tu metabolismo.`;
    weightActionZh = '破局建议：连续 2 天把封斋提前 1 小时，并将午餐蛋白升至 35g+。';
    weightActionEn = 'Breakthrough tip: move cutoff 1h earlier for 2 days and boost lunch protein to 35g+.';
    weightActionEs = 'Impulso: adelanta el cierre 1h por 2 días y sube la proteína del almuerzo a 35g+.';
    weightMetric = `${plateauDays}d`;
    weightI18nMeta = { kind: 'weight_plateau', plateauDays };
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
    weightI18nMeta = { kind: 'weight_trend', signedDiff: `${sign}${diff}`, unitLabel };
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
    i18nMeta: weightI18nMeta,
  });

  // 4. Pro Card: Consistency & Pause-Pass Protection
  const completedCount = checkInSuccessSet.size;
  const sessionsCount = Array.isArray(input?.fastingSessions)
    ? input.fastingSessions.filter((s) => Boolean(s) && s.status === 'completed').length
    : 0;
  const safeStreak = safeNonNegInt(input?.currentStreak);
  const pauseUsed = safeNonNegInt(input?.pausePassesUsed);
  const nextMilestone = Math.max(7, safeStreak + 3);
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
        ? `已完成 ${sessionsCount} 次完整计时断食，第 ${nextMilestone} 天连胜近在咫尺。`
        : '即使遇到聚餐日，也可以顺手启用豁免或切换 14h 轻养档位保持连贯。',
    actionEn:
      sessionsCount >= 3
        ? `${sessionsCount} timed fasts completed—your ${nextMilestone}-day milestone is within reach.`
        : 'On busy social days, drop to 14:10 or apply a Pause Pass instead of breaking rhythm.',
    actionEs:
      sessionsCount >= 3
        ? `${sessionsCount} ayunos cronometrados completados; tu hito de ${nextMilestone} días está cerca.`
        : 'En días sociales ajusta a 14:10 o usa un Pase de Pausa sin perder el hábito.',
    metricPill: `${safeStreak}d`,
    i18nMeta: {
      kind: 'consistency',
      completedCount,
      safeStreak,
      pauseUsed,
      sessionsCount,
      nextMilestone,
    },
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

type PersonalInsightsExtendedLocaleKey =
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

interface PersonalInsightsLocaleBundle {
  badges: {
    energy: string;
    craving: string;
    plateau: string;
    weightCurve: string;
    consistency: string;
  };
  energyDelta: (avgEnergy: string, delta: string, avgSleep: string) => string;
  energySteady: (avgEnergy: string, avgSleep: string) => string;
  energyEmpty: string;
  energyActionLogged: string;
  energyActionEmpty: string;
  cravingPeak: (survivalPct: number, peakLabel: string, practiceCount: number) => string;
  cravingEmpty: (practiceCount: number) => string;
  cravingAction: string;
  weightPlateau: (days: number) => string;
  weightPlateauAction: string;
  weightTrend: (signedDiff: string, unitLabel: string) => string;
  weightTrendAction: string;
  weightEmpty: string;
  weightEmptyAction: string;
  consistencyHeadline: (completedCount: number, safeStreak: number, pauseUsed: number) => string;
  consistencyActionActive: (sessionsCount: number, nextMilestone: number) => string;
  consistencyActionGentle: string;
}

const PERSONAL_INSIGHTS_COPY: Record<PersonalInsightsExtendedLocaleKey, PersonalInsightsLocaleBundle> = {
  ja: {
    badges: {
      energy: '心身の相関',
      craving: '食欲の波',
      plateau: '停滞期のヒント',
      weightCurve: '体重の推移',
      consistency: '継続リズム',
    },
    energyDelta: (e, d, s) =>
      `断食日の平均活力は ${e}/5（非断食日より +${d}）、睡眠スコアは ${s}/5 です。`,
    energySteady: (e, s) =>
      `断食日の活力は ${e}/5 を保ち、睡眠の質も ${s}/5 と安定しています。`,
    energyEmpty: '体調記録をあと2回つけると、断食と活力・睡眠の相関がここに表示されます。',
    energyActionLogged: '断食完了時のひとこと体調メモを続けると分析がさらに正確になります。',
    energyActionEmpty: '上の「体調メモ」タブや断食終了カードから2秒で記録できます。',
    cravingPeak: (pct, peakLabel, n) =>
      `食欲の波の ${pct}% を乗り越えました。ピークは「${peakLabel}」、静かな瞑想は ${n} 回記録。`,
    cravingEmpty: (n) =>
      `静心・瞑想を ${n} 回記録。ホームの「食欲SOS」を一度記録するとピーク時間帯が分かります。`,
    cravingAction: '高まりやすい時間帯の15分前に、穏やかなリマインダー通知を受け取れます。',
    weightPlateau: (d) =>
      `体重は ${d} 日間ゆるやかに横ばい（停滞サイン）で、代謝が再調整されています。`,
    weightPlateauAction: '突破のヒント：2日間だけ食事終了を1時間早め、昼のたんぱく質を35g以上に。',
    weightTrend: (diff, unit) =>
      `最近の体重変化は ${diff} ${unit}。過午不食のリズムに沿って穏やかに推移しています。`,
    weightTrendAction: '水分補給と穏やかな復食を保ち、無理なカロリー制限は避けましょう。',
    weightEmpty: '朝の体重をもう少し記録すると、14日推移曲線と停滞期サインが表示されます。',
    weightEmptyAction: '水分のブレを抑えるため、週2〜3回同じ時間に計量するのがおすすめです。',
    consistencyHeadline: (c, s, p) =>
      `累計達成 ${c} 日（現在 ${s} 日連続）、お休みパスで ${p} 回リズムを守りました。`,
    consistencyActionActive: (n, nextM) =>
      `タイマー断食 ${n} 回完了。次の節目 ${nextM} 日連続まであと少しです。`,
    consistencyActionGentle: '外食や忙しい日は 14:10 やお休みパスに切り替えて習慣をつなぎましょう。',
  },
  ko: {
    badges: {
      energy: '활력·수면 연관',
      craving: '식욕 파동',
      plateau: '정체기 팁',
      weightCurve: '체중 곡선',
      consistency: '연속 리듬',
    },
    energyDelta: (e, d, s) =>
      `단식일의 평균 활력은 ${e}/5(휴식일 대비 +${d}), 수면 점수는 ${s}/5입니다.`,
    energySteady: (e, s) =>
      `단식일의 활력이 ${e}/5, 수면 회복 점수가 ${s}/5로 꾸준히 유지되고 있습니다.`,
    energyEmpty: '컨디션 체크를 2회 더 기록하면 나만의 단식·활력 상관관계가 열립니다.',
    energyActionLogged: '단식 종료 직후 컨디션 펄스를 남기면 주간 분석이 더 정교해집니다.',
    energyActionEmpty: '위 ‘컨디션’ 탭이나 단식 종료 카드에서 2초 만에 기록해 보세요.',
    cravingPeak: (pct, peakLabel, n) =>
      `식욕 충동의 ${pct}%를 이겨냈어요 · 정점: ${peakLabel} · 고요한 명상 ${n}회 병행.`,
    cravingEmpty: (n) =>
      `명상 ${n}회 기록됨. 홈에서 공복 구조 태그를 한 번 남기면 식욕 정점 시간을 찾아드려요.`,
    cravingAction: '스마트 식욕 가드가 정점 시간 15분 전에 미리 부드러운 알림을 보내드립니다.',
    weightPlateau: (d) =>
      `${d}일 동안 체중이 안정적으로 유지되며(정체기 신호) 대사가 재조정되고 있습니다.`,
    weightPlateauAction: '돌파 팁: 이틀간 식사 마감을 1시간 앞당기고 점심 단백질을 35g+로 늘려 보세요.',
    weightTrend: (diff, unit) =>
      `최근 체중 변화는 ${diff} ${unit}이며, 단식 리듬에 맞춰 안정적으로 이동 중입니다.`,
    weightTrendAction: '급격한 절식 대신 수분 보충과 부드러운 보식을 꾸준히 이어가세요.',
    weightEmpty: '아침 체중을 몇 차례 더 기록하면 14일 추세선과 정체기 알림이 표시됩니다.',
    weightEmptyAction: '수분 변동을 줄이려면 일주일에 2~3회 같은 시간대에 측정하세요.',
    consistencyHeadline: (c, s, p) =>
      `누적 단식 ${c}일(현재 ${s}일 연속), 휴식 패스 ${p}회로 흐름을 지켜냈습니다.`,
    consistencyActionActive: (n, nextM) =>
      `타이머 단식 ${n}회 완료 — ${nextM}일 연속 달성 목표가 눈앞에 있습니다.`,
    consistencyActionGentle: '모임이 있는 날엔 리듬을 끊지 말고 14:10이나 휴식 패스를 활용해 보세요.',
  },
  fr: {
    badges: {
      energy: 'Lien Énergie',
      craving: 'Marée des Envies',
      plateau: 'Cap Palier',
      weightCurve: 'Courbe de Poids',
      consistency: 'Régularité',
    },
    energyDelta: (e, d, s) =>
      `Les jours de jeûne affichent ${e}/5 d’énergie (+${d} vs sans jeûne) et ${s}/5 de sommeil.`,
    energySteady: (e, s) =>
      `Vos jours de jeûne gardent ${e}/5 d’énergie et ${s}/5 de sommeil réparateur.`,
    energyEmpty: 'Ajoutez 2 suivis de bien-être pour révéler votre lien personnel jeûne-énergie.',
    energyActionLogged: 'Notez votre ressenti après chaque jeûne pour affiner cette tendance.',
    energyActionEmpty: 'Utilisez l’onglet Bien-être ci-dessus pour enregistrer en 2 secondes.',
    cravingPeak: (pct, peakLabel, n) =>
      `Vous avez surmonté ${pct} % des envies · Pic à ${peakLabel} · ${n} séances calmes.`,
    cravingEmpty: (n) =>
      `${n} séances de pleine conscience. Marquez une envie sur l’Accueil pour repérer votre heure clé.`,
    cravingAction: 'La garde anti-fringale peut vous prévenir 15 minutes avant ce créneau de pointe.',
    weightPlateau: (d) =>
      `Poids stable sur ${d} jours (signal de palier) pendant que le métabolisme se recalibre.`,
    weightPlateauAction: 'Astuce : avancez la clôture d’1 h pendant 2 jours et montez les protéines à 35 g+.',
    weightTrend: (diff, unit) =>
      `Variation récente de ${diff} ${unit}, suivant régulièrement votre cadence de jeûne.`,
    weightTrendAction: 'Hydratez-vous bien et gardez des reprises douces plutôt qu’une restriction stricte.',
    weightEmpty: 'Ajoutez quelques pesées matinales pour suivre votre courbe sur 14 jours.',
    weightEmptyAction: 'Pesez-vous 2 à 3 matins par semaine à heure fixe pour lisser les variations hydriques.',
    consistencyHeadline: (c, s, p) =>
      `${c} jours validés au total (série active de ${s} j) et ${p} passes de pause utilisés avec mesure.`,
    consistencyActionActive: (n, nextM) =>
      `${n} jeûnes chronométrés terminés — le cap des ${nextM} jours approche.`,
    consistencyActionGentle: 'Les jours chargés, passez en 14:10 ou activez un Passe de Pause sans rompre le rythme.',
  },
  de: {
    badges: {
      energy: 'Energie-Faktor',
      craving: 'Gelüste-Kurve',
      plateau: 'Plateau-Tipp',
      weightCurve: 'Gewichtsverlauf',
      consistency: 'Serienstärke',
    },
    energyDelta: (e, d, s) =>
      `Fastentage erreichen ${e}/5 Energie (+${d} gegenüber Pausentagen) bei ${s}/5 Schlaf.`,
    energySteady: (e, s) =>
      `Ihre Fastentage halten stabile ${e}/5 Energie und ${s}/5 erholsamen Schlaf.`,
    energyEmpty: 'Erfassen Sie 2 weitere Befindens-Checks für Ihre persönliche Energie-Korrelation.',
    energyActionLogged: 'Loggen Sie nach dem Fasten kurz Ihr Gefühl, um diesen Trend zu schärfen.',
    energyActionEmpty: 'Tippen Sie oben auf Befinden, um in 2 Sekunden zu speichern.',
    cravingPeak: (pct, peakLabel, n) =>
      `${pct} % der Gelüste gemeistert · Spitze bei ${peakLabel} mit ${n} ruhigen Sitzungen.`,
    cravingEmpty: (n) =>
      `${n} Achtsamkeits-Sitzungen erfasst. Markieren Sie einen Impuls auf Start, um Ihr Hoch zu sehen.`,
    cravingAction: 'Der Gelüste-Wächter kann Sie 15 Minuten vor diesem Spitzenfenster erinnern.',
    weightPlateau: (d) =>
      `Gewicht seit ${d} Tagen konstant (Plateau-Signal), während der Stoffwechsel sich neu einpendelt.`,
    weightPlateauAction: 'Durchbruch-Tipp: 2 Tage 1 Std. früher schließen und mittags 35g+ Eiweiß essen.',
    weightTrend: (diff, unit) =>
      `Jüngste Veränderung ${diff} ${unit} — entwickelt sich stetig mit Ihrem Fastenrhythmus.`,
    weightTrendAction: 'Viel trinken und sanft öffnen statt Kalorien stark zu kürzen.',
    weightEmpty: 'Fügen Sie ein paar Morgen-Wiegewerte hinzu, um die 14-Tage-Kurve zu sehen.',
    weightEmptyAction: 'Wiegen Sie sich 2–3× wöchentlich morgens zur selben Zeit.',
    consistencyHeadline: (c, s, p) =>
      `${c} Fastentage gesamt (${s}-Tage-Serie aktiv) und ${p} Pausenpässe klug eingesetzt.`,
    consistencyActionActive: (n, nextM) =>
      `${n} getimte Fasten abgeschlossen — Ihr ${nextM}-Tage-Meilenstein ist greifbar nah.`,
    consistencyActionGentle: 'Wechseln Sie an geselligen Tagen auf 14:10 oder nutzen Sie einen Pausenpass.',
  },
  pt: {
    badges: {
      energy: 'Elo de Energia',
      craving: 'Maré da Fome',
      plateau: 'Dica de Platô',
      weightCurve: 'Curva de Peso',
      consistency: 'Consistência',
    },
    energyDelta: (e, d, s) =>
      `Dias de jejum têm média ${e}/5 de energia (+${d} que dias livres) com ${s}/5 de sono.`,
    energySteady: (e, s) =>
      `Seus dias de jejum mantêm ${e}/5 de energia e ${s}/5 de sono restaurador.`,
    energyEmpty: 'Registre mais 2 pulsos de bem-estar para calcular sua correlação jejum-energia.',
    energyActionLogged: 'Continue registrando como se sente após o jejum para refinar o padrão.',
    energyActionEmpty: 'Use a aba Bem-estar acima para registrar em apenas 2 segundos.',
    cravingPeak: (pct, peakLabel, n) =>
      `Venceu ${pct}% dos desejos · Pico em ${peakLabel} junto de ${n} sessões calmas.`,
    cravingEmpty: (n) =>
      `${n} sessões de calma registradas. Marque um desejo na tela Início para ver seu horário pico.`,
    cravingAction: 'O Guarda de Desejos pode alertá-lo 15 minutos antes desse horário crítico.',
    weightPlateau: (d) =>
      `Peso estável por ${d} dias (sinal de platô) enquanto o metabolismo se recalibra.`,
    weightPlateauAction: 'Dica para destravar: antecipe o corte em 1h por 2 dias e eleve proteína a 35g+.',
    weightTrend: (diff, unit) =>
      `Variação recente de ${diff} ${unit}, evoluindo de forma constante no seu ritmo de jejum.`,
    weightTrendAction: 'Mantenha hidratação e reabertura suave em vez de cortes calóricos bruscos.',
    weightEmpty: 'Adicione algumas pesagens matinais para acompanhar sua curva de 14 dias.',
    weightEmptyAction: 'Pese-se 2 a 3 manhãs por semana no mesmo horário para suavizar ruído hídrico.',
    consistencyHeadline: (c, s, p) =>
      `${c} dias totais concluídos (série de ${s}d) com ${p} Passes de Pausa usados com equilíbrio.`,
    consistencyActionActive: (n, nextM) =>
      `${n} jejuns cronometrados concluídos — sua meta de ${nextM} dias está bem perto.`,
    consistencyActionGentle: 'Em dias sociais, reduza para 14:10 ou aplique um Passe de Pausa sem perder o ritmo.',
  },
  it: {
    badges: {
      energy: 'Legame Energia',
      craving: 'Marea delle Voglie',
      plateau: 'Sblocco Stallo',
      weightCurve: 'Curva Peso',
      consistency: 'Costanza',
    },
    energyDelta: (e, d, s) =>
      `I giorni di digiuno segnano ${e}/5 di energia (+${d} rispetto ai giorni liberi) e ${s}/5 di sonno.`,
    energySteady: (e, s) =>
      `I tuoi giorni di digiuno mantengono ${e}/5 di energia e ${s}/5 di sonno ristoratore.`,
    energyEmpty: 'Registra altri 2 check-in di benessere per sbloccare la correlazione digiuno-energia.',
    energyActionLogged: 'Continua a registrare il benessere dopo il digiuno per affinare il trend.',
    energyActionEmpty: 'Usa la scheda Benessere qui sopra per registrare in 2 secondi.',
    cravingPeak: (pct, peakLabel, n) =>
      `Hai superato il ${pct}% delle voglie · Picco in ${peakLabel} con ${n} sessioni calme.`,
    cravingEmpty: (n) =>
      `${n} sessioni di calma registrate. Segna una voglia nella Home per trovare la tua ora critica.`,
    cravingAction: 'La guardia intelligente può avvisarti 15 minuti prima di quella fascia di picco.',
    weightPlateau: (d) =>
      `Peso stabile per ${d} giorni (segnale di stallo) mentre il metabolismo si ricalibra.`,
    weightPlateauAction: 'Consiglio: anticipa lo stop di 1h per 2 giorni e porta le proteine del pranzo a 35g+.',
    weightTrend: (diff, unit) =>
      `Variazione recente di ${diff} ${unit}, in linea costante con il tuo ritmo di digiuno.`,
    weightTrendAction: 'Resta idratato e mantieni riprese graduali anziché tagli calorici severi.',
    weightEmpty: 'Aggiungi alcune pesate mattutine per seguire la curva a 14 giorni e gli stalli.',
    weightEmptyAction: 'Pesati 2-3 mattine a settimana alla stessa ora per evitare fluttuazioni idriche.',
    consistencyHeadline: (c, s, p) =>
      `${c} giorni totali completati (serie attiva ${s}g) con ${p} Pass Pausa usati con equilibrio.`,
    consistencyActionActive: (n, nextM) =>
      `${n} digiuni cronometrati completati — il traguardo dei ${nextM} giorni è vicino.`,
    consistencyActionGentle: 'Nei giorni sociali passa a 14:10 o usa un Pass Pausa senza spezzare il ritmo.',
  },
  ru: {
    badges: {
      energy: 'Связь с энергией',
      craving: 'Волна тяги',
      plateau: 'Совет при плато',
      weightCurve: 'Кривая веса',
      consistency: 'Устойчивость',
    },
    energyDelta: (e, d, s) =>
      `В дни поста энергия в среднем ${e}/5 (+${d} к обычным дням), а качество сна — ${s}/5.`,
    energySteady: (e, s) =>
      `В дни поста ваша энергия держится на ${e}/5, а ночной сон — на ${s}/5.`,
    energyEmpty: 'Добавьте ещё 2 отметки самочувствия, чтобы открыть личную связь поста и энергии.',
    energyActionLogged: 'Отмечайте самочувствие после завершения поста — прогноз станет точнее.',
    energyActionEmpty: 'Откройте вкладку «Самочувствие» выше, чтобы отметить всё за 2 секунды.',
    cravingPeak: (pct, peakLabel, n) =>
      `Вы преодолели ${pct}% позывов к еде · Пик: ${peakLabel} · ${n} спокойных практик.`,
    cravingEmpty: (n) =>
      `Записано ${n} практик осознанности. Отметьте позыв на Главной, чтобы выявить час пик.`,
    cravingAction: 'Умная защита может предупредить вас за 15 минут до этого пикового окна.',
    weightPlateau: (d) =>
      `Вес держится ровно уже ${d} дн. (сигнал плато), пока обмен веществ перестраивается.`,
    weightPlateauAction: 'Совет: на 2 дня сдвиньте стоп на 1 ч раньше и увеличьте белок в обед до 35 г+.',
    weightTrend: (diff, unit) =>
      `Недавний сдвиг веса: ${diff} ${unit} — плавно движется в унисон с вашим ритмом поста.`,
    weightTrendAction: 'Пейте воду и выходите из поста мягко, без жёсткого урезания калорий.',
    weightEmpty: 'Добавьте несколько утренних взвешиваний, чтобы увидеть 14-дневный график и плато.',
    weightEmptyAction: 'Взвешивайтесь 2–3 утра в неделю в одно время, сглаживая колебания воды.',
    consistencyHeadline: (c, s, p) =>
      `Всего ${c} дн. соблюдения (текущая серия ${s} дн.) и ${p} мудро применённых пауз.`,
    consistencyActionActive: (n, nextM) =>
      `Завершено ${n} постов по таймеру — рубеж в ${nextM} дн. уже совсем близко.`,
    consistencyActionGentle: 'В дни застолий перейдите на 14:10 или примените Пропуск паузы, не ломая ритм.',
  },
  ar: {
    badges: {
      energy: 'رابط الطاقة',
      craving: 'مدّ الشهية',
      plateau: 'تجاوز الثبات',
      weightCurve: 'منحنى الوزن',
      consistency: 'قوة الانتظام',
    },
    energyDelta: (e, d, s) =>
      `متوسط طاقتك في أيام الصيام ${e}/5 (+${d} أعلى من الأيام الأخرى) مع نوم ${s}/5.`,
    energySteady: (e, s) =>
      `تحافظ أيام صيامك على طاقة ${e}/5 وجودة نوم مُرمِّمة ${s}/5.`,
    energyEmpty: 'سجّل نبضتين إضافيتين للعافية لفتح ارتباط الصيام بطاقتك الشخصية.',
    energyActionLogged: 'واصل تسجيل شعورك بعد الصيام لتصبح التوصية أكثر دقة أسبوعياً.',
    energyActionEmpty: 'استخدم تبويب العافية أعلاه للتسجيل خلال ثانيتين فقط.',
    cravingPeak: (pct, peakLabel, n) =>
      `تغلبت على ${pct}% من الرغبات · الذروة في ${peakLabel} مع ${n} جلسات هدوء.`,
    cravingEmpty: (n) =>
      `سُجلت ${n} جلسات حضور ذهني. وسّمْ موجة جوع في الرئيسية لتحديد ساعة الذروة.`,
    cravingAction: 'يمكن للتنبيه الذكي تذكيرك قبل نافذة الذروة تلك بـ15 دقيقة.',
    weightPlateau: (d) =>
      `ثبت الوزن خلال ${d} أيام (إشارة ثبات) بينما يعيد الأيض معايرة توازنه.`,
    weightPlateauAction: 'نصيحة الاختراق: قدّم التوقف ساعة ليومين وارفع بروتين الغداء إلى 35 غ+.',
    weightTrend: (diff, unit) =>
      `تغيّر الوزن الأخير ${diff} ${unit}، متقدماً بثبات مع إيقاع صيامك.`,
    weightTrendAction: 'حافظ على الترطيب والإفطار اللطيف بدلاً من تقليل السعرات بشدة.',
    weightEmpty: 'أضف بضع قياسات صباحية لتتبع منحنى 14 يوماً وتنبيهات الثبات.',
    weightEmptyAction: 'قس وزنك صباحين إلى ثلاثة أسبوعياً في نفس الوقت لتقليل تذبذب السوائل.',
    consistencyHeadline: (c, s, p) =>
      `إجمالي ${c} أيام صيام (سلسلة ${s} أيام نشطة) مع استخدام ${p} بطاقات استراحة بحكمة.`,
    consistencyActionActive: (n, nextM) =>
      `أتممت ${n} صيامات مؤقتة — هدف سلسلة ${nextM} يوماً بات قريباً جداً.`,
    consistencyActionGentle: 'في أيام المناسبات انخفض إلى 14:10 أو استعمل بطاقة استراحة بدل كسر الإيقاع.',
  },
  hi: {
    badges: {
      energy: 'ऊर्जा संबंध',
      craving: 'क्रेविंग तरंग',
      plateau: 'ठहराव उपाय',
      weightCurve: 'वज़न वक्र',
      consistency: 'नियमितता',
    },
    energyDelta: (e, d, s) =>
      `उपवास के दिनों में औसत ऊर्जा ${e}/5 (अन्य दिनों से +${d} अधिक) और नींद ${s}/5 रही।`,
    energySteady: (e, s) =>
      `आपके उपवास के दिन ${e}/5 ऊर्जा और ${s}/5 गहरी नींद बनाए रखते हैं।`,
    energyEmpty: 'अपना व्यक्तिगत उपवास-ऊर्जा संबंध देखने के लिए 2 और वेलनेस पल्स दर्ज करें।',
    energyActionLogged: 'उपवास के बाद अपनी अनुभूति दर्ज करते रहें ताकि ट्रेंड साप्ताहिक निखरे।',
    energyActionEmpty: '2 सेकंड में लॉग करने के लिए ऊपर वेलनेस टैब का उपयोग करें।',
    cravingPeak: (pct, peakLabel, n) =>
      `आपने ${pct}% क्रेविंग पर विजय पाई · चरम समय ${peakLabel}, साथ में ${n} शांत सत्र।`,
    cravingEmpty: (n) =>
      `${n} माइंडफुलनेस सत्र दर्ज। अपना पीक समय पहचानने के लिए होम पर एक क्रेविंग टैग करें।`,
    cravingAction: 'स्मार्ट क्रेविंग गार्ड उस पीक विंडो से 15 मिनट पहले आपको सचेत कर सकता है।',
    weightPlateau: (d) =>
      `${d} दिनों से वज़न स्थिर रहा (प्लेटो संकेत), क्योंकि मेटाबॉलिज़्म पुनः संतुलित हो रहा है।`,
    weightPlateauAction: 'उपाय: 2 दिन भोजन विराम 1 घंटा पहले करें और दोपहर प्रोटीन 35g+ बढ़ाएँ।',
    weightTrend: (diff, unit) =>
      `हालिया वज़न बदलाव ${diff} ${unit} है, जो आपकी उपवास लय संग स्थिर बढ़ रहा है।`,
    weightTrendAction: 'कैलोरी में भारी कटौती के बजाय जल-सेवन और सौम्य रीफ़ीड बनाए रखें।',
    weightEmpty: '14-दिन का वक्र और प्लेटो अलर्ट देखने के लिए कुछ सुबह के वज़न जोड़ें।',
    weightEmptyAction: 'सप्ताह में 2-3 सुबह एक ही समय तौलें ताकि पानी के उतार-चढ़ाव कम हों।',
    consistencyHeadline: (c, s, p) =>
      `कुल ${c} उपवास दिन (${s}-दिन की सक्रिय लय) और ${p} विराम पास का समझदारी से उपयोग।`,
    consistencyActionActive: (n, nextM) =>
      `${n} समयबद्ध उपवास पूर्ण — आपका ${nextM}-दिन का लक्ष्य बिल्कुल करीब है।`,
    consistencyActionGentle: 'व्यस्त दिनों में लय तोड़ने के बजाय 14:10 चुनें या विराम पास लगाएँ।',
  },
  th: {
    badges: {
      energy: 'พลังกายและนิทรา',
      craving: 'คลื่นความอยาก',
      plateau: 'ทางออกช่วงนิ่ง',
      weightCurve: 'กราฟน้ำหนัก',
      consistency: 'วินัยต่อเนื่อง',
    },
    energyDelta: (e, d, s) =>
      `วันที่ถือศีลอดมีพลังเฉลี่ย ${e}/5 (+${d} สูงกว่าวันปกติ) พร้อมคุณภาพการนอน ${s}/5`,
    energySteady: (e, s) =>
      `วันที่ถือศีลอดของคุณรักษาพลังไว้ที่ ${e}/5 และหลับพักฟื้นได้ ${s}/5`,
    energyEmpty: 'บันทึกความรู้สึกหลังถือศีลอดเพิ่มอีก 2 ครั้ง เพื่อปลดล็อกค่าสหสัมพันธ์พลังกาย',
    energyActionLogged: 'บันทึกอารมณ์และพลังหลังจบมื้ออดสม่ำเสมอ เพื่อความแม่นยำรายสัปดาห์',
    energyActionEmpty: 'แตะแท็บสุขภาพด้านบนเพื่อบันทึกใน 2 วินาที',
    cravingPeak: (pct, peakLabel, n) =>
      `คุณเอาชนะความอยากได้ ${pct}% · ช่วงพีคคือ ${peakLabel} ร่วมกับสมาธิ ${n} ครั้ง`,
    cravingEmpty: (n) =>
      `บันทึกการฝึกสติแล้ว ${n} ครั้ง ลองแท็กความอยากหน้าแรกสัก 1 ครั้งเพื่อหาชั่วโมงพีค`,
    cravingAction: 'ระบบเตือนอัจฉริยะสามารถแจ้งเตือนล่วงหน้า 15 นาทีก่อนถึงช่วงพีคได้',
    weightPlateau: (d) =>
      `น้ำหนักคงที่ต่อเนื่อง ${d} วัน (สัญญาณช่วงนิ่ง) ขณะระบบเผาผลาญกำลังปรับสมดุลใหม่`,
    weightPlateauAction: 'เคล็ดลับฝ่าด่าน: ปิดมื้อเร็วขึ้น 1 ชม. นาน 2 วัน และเพิ่มโปรตีนมื้อเที่ยงเป็น 35g+',
    weightTrend: (diff, unit) =>
      `การเปลี่ยนแปลงน้ำหนักล่าสุดคือ ${diff} ${unit} เคลื่อนไหวสอดคล้องกับจังหวะอดอาหารอย่างมั่นคง`,
    weightTrendAction: 'จิบน้ำให้เพียงพอและเปิดมื้ออย่างอ่อนโยน แทนการลดแคลอรีแบบหักโหม',
    weightEmpty: 'เพิ่มการชั่งน้ำหนักตอนเช้าอีกเล็กน้อย เพื่อดูกราฟ 14 วันและสัญญาณช่วงนิ่ง',
    weightEmptyAction: 'ชั่งตอนเช้าสัปดาห์ละ 2–3 วันในเวลาเดิม เพื่อลดความคลาดเคลื่อนจากน้ำ',
    consistencyHeadline: (c, s, p) =>
      `รวมสำเร็จ ${c} วัน (ต่อเนื่อง ${s} วัน) พร้อมใช้บัตรพักอย่างชาญฉลาด ${p} ครั้ง`,
    consistencyActionActive: (n, nextM) =>
      `จับเวลาอดอาหารครบ ${n} ครั้งแล้ว — เป้าหมายต่อเนื่อง ${nextM} วันอยู่ใกล้แค่เอื้อม`,
    consistencyActionGentle: 'วันที่มีงานเลี้ยงให้ลดเป็น 14:10 หรือใช้บัตรพักแทนการหลุดจังหวะ',
  },
  vi: {
    badges: {
      energy: 'Năng lượng & Ngủ',
      craving: 'Thủy triều thèm',
      plateau: 'Mẹo vượt chững',
      weightCurve: 'Biểu đồ cân nặng',
      consistency: 'Độ bền nhịp độ',
    },
    energyDelta: (e, d, s) =>
      `Ngày nhịn ăn đạt năng lượng trung bình ${e}/5 (+${d} so với ngày nghỉ) và giấc ngủ ${s}/5.`,
    energySteady: (e, s) =>
      `Những ngày nhịn ăn của bạn giữ vững ${e}/5 năng lượng và ${s}/5 giấc ngủ phục hồi.`,
    energyEmpty: 'Ghi thêm 2 lần cảm nhận thể chất để mở khóa tương quan nhịn ăn và năng lượng.',
    energyActionLogged: 'Tiếp tục ghi nhận cảm nhận sau mỗi lần nhịn ăn để xu hướng chính xác hơn.',
    energyActionEmpty: 'Chạm tab Thể chất phía trên hoặc thẻ sau nhịn ăn để ghi trong 2 giây.',
    cravingPeak: (pct, peakLabel, n) =>
      `Bạn đã vượt qua ${pct}% cơn thèm · Đỉnh điểm lúc ${peakLabel} cùng ${n} buổi tĩnh tâm.`,
    cravingEmpty: (n) =>
      `Đã ghi ${n} buổi tĩnh tâm. Hãy gắn thẻ một cơn thèm ở Trang chủ để tìm khung giờ cao điểm.`,
    cravingAction: 'Cảnh báo thông minh có thể nhắc bạn trước khung giờ cao điểm đó 15 phút.',
    weightPlateau: (d) =>
      `Cân nặng giữ ổn định suốt ${d} ngày (dấu hiệu chững cân) khi chuyển hóa đang tái cân bằng.`,
    weightPlateauAction: 'Mẹo bứt phá: ngừng ăn sớm hơn 1 giờ trong 2 ngày và tăng đạm trưa lên 35g+.',
    weightTrend: (diff, unit) =>
      `Biến động cân nặng gần đây là ${diff} ${unit}, tiến triển đều đặn theo nhịp nhịn ăn.`,
    weightTrendAction: 'Giữ đủ nước và khai vị nhẹ nhàng thay vì cắt giảm calo quá đột ngột.',
    weightEmpty: 'Thêm vài lần cân buổi sáng để theo dõi biểu đồ 14 ngày và cảnh báo chững cân.',
    weightEmptyAction: 'Cân 2–3 buổi sáng mỗi tuần vào cùng giờ để tránh nhiễu do lượng nước.',
    consistencyHeadline: (c, s, p) =>
      `Tổng ${c} ngày giữ giới (chuỗi hiện tại ${s} ngày) với ${p} Thẻ Tạm Nghỉ được dùng hợp lý.`,
    consistencyActionActive: (n, nextM) =>
      `Đã hoàn thành ${n} lần nhịn có hẹn giờ — cột mốc ${nextM} ngày đang rất gần.`,
    consistencyActionGentle: 'Vào ngày bận rộn, hãy hạ về 14:10 hoặc dùng Thẻ Tạm Nghỉ thay vì bỏ nhịp.',
  },
  id: {
    badges: {
      energy: 'Kaitan Energi',
      craving: 'Arus Mengidam',
      plateau: 'Tips Stagnan',
      weightCurve: 'Kurva Berat',
      consistency: 'Kesehatan Rantai',
    },
    energyDelta: (e, d, s) =>
      `Hari puasa rata-rata ${e}/5 energi (+${d} lebih tinggi dari hari bebas) dengan ${s}/5 tidur.`,
    energySteady: (e, s) =>
      `Hari puasa Anda menjaga ${e}/5 energi dan ${s}/5 tidur yang memulihkan.`,
    energyEmpty: 'Catat 2 kali lagi denyut kebugaran untuk membuka korelasi puasa dan energi Anda.',
    energyActionLogged: 'Terus catat suasana pasca-puasa agar tren mingguan makin tajam.',
    energyActionEmpty: 'Gunakan tab Kebugaran di atas atau kartu pasca-puasa untuk mencatat dalam 2 detik.',
    cravingPeak: (pct, peakLabel, n) =>
      `Anda menaklukkan ${pct}% mengidam · Puncak pada ${peakLabel} bersama ${n} sesi tenang.`,
    cravingEmpty: (n) =>
      `${n} sesi hening tercatat. Tandai satu gelombang mengidam di Beranda untuk temukan jam puncak.`,
    cravingAction: 'Penjaga Mengidam Pintar dapat memberi pengingat 15 menit sebelum jendela puncak itu.',
    weightPlateau: (d) =>
      `Berat stabil selama ${d} hari (sinyal plateau) saat metabolisme menyeimbangkan ulang.`,
    weightPlateauAction: 'Tips terobosan: majukan batas 1 jam selama 2 hari dan naikkan protein siang 35g+.',
    weightTrend: (diff, unit) =>
      `Perubahan berat terkini ${diff} ${unit}, bergerak stabil mengikuti irama puasa Anda.`,
    weightTrendAction: 'Jaga hidrasi dan buka puasa lembut alih-alih memangkas kalori secara ekstrem.',
    weightEmpty: 'Tambahkan beberapa timbangan pagi untuk melacak kurva 14 hari dan peringatan plateau.',
    weightEmptyAction: 'Timbang 2–3 pagi seminggu di jam yang sama untuk meredam fluktuasi air.',
    consistencyHeadline: (c, s, p) =>
      `${c} total hari puasa (rantai aktif ${s}h) dengan ${p} Pause Pass digunakan secara bijak.`,
    consistencyActionActive: (n, nextM) =>
      `${n} puasa terjadwal selesai — target ${nextM} hari Anda sudah dalam jangkauan.`,
    consistencyActionGentle: 'Di hari sibuk sosial, turunkan ke 14:10 atau pakai Pause Pass tanpa memutus ritme.',
  },
};

export function localizePersonalInsightCard(
  card: PersonalInsightCard,
  language: Language | string
): LocalizedPersonalInsightCard {
  if (isTraditionalChineseLanguage(language)) {
    return {
      badge: toZhHantPersonalInsightsText(card.badgeZh),
      headline: toZhHantPersonalInsightsText(card.headlineZh),
      action: toZhHantPersonalInsightsText(card.actionZh),
    };
  }
  if (isChineseLanguage(language)) {
    return {
      badge: card.badgeZh,
      headline: card.headlineZh,
      action: card.actionZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      badge: card.badgeEs,
      headline: card.headlineEs,
      action: card.actionEs,
    };
  }

  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const extKey = base === 'in' ? 'id' : base;

  if (Object.prototype.hasOwnProperty.call(PERSONAL_INSIGHTS_COPY, extKey) && card.i18nMeta) {
    const copy = PERSONAL_INSIGHTS_COPY[extKey as PersonalInsightsExtendedLocaleKey];
    const meta = card.i18nMeta;
    switch (meta.kind) {
      case 'energy_delta':
        return {
          badge: copy.badges.energy,
          headline: copy.energyDelta(meta.avgFastEnergy, meta.delta, meta.avgFastSleep),
          action: copy.energyActionLogged,
        };
      case 'energy_steady':
        return {
          badge: copy.badges.energy,
          headline: copy.energySteady(meta.avgFastEnergy, meta.avgFastSleep),
          action: copy.energyActionLogged,
        };
      case 'energy_empty':
        return {
          badge: copy.badges.energy,
          headline: copy.energyEmpty,
          action: copy.energyActionEmpty,
        };
      case 'craving_peak': {
        const peakName = extKey === 'id' ? meta.peakNameEn : tx(language, meta.peakNameEn);
        const peakLabel = `${peakName} (${meta.peakRange})`;
        return {
          badge: copy.badges.craving,
          headline: copy.cravingPeak(meta.survivalRatePct, peakLabel, meta.practiceCount),
          action: copy.cravingAction,
        };
      }
      case 'craving_empty':
        return {
          badge: copy.badges.craving,
          headline: copy.cravingEmpty(meta.practiceCount),
          action: copy.cravingAction,
        };
      case 'weight_plateau':
        return {
          badge: copy.badges.plateau,
          headline: copy.weightPlateau(meta.plateauDays),
          action: copy.weightPlateauAction,
        };
      case 'weight_trend':
        return {
          badge: copy.badges.weightCurve,
          headline: copy.weightTrend(meta.signedDiff, meta.unitLabel),
          action: copy.weightTrendAction,
        };
      case 'weight_empty':
        return {
          badge: copy.badges.weightCurve,
          headline: copy.weightEmpty,
          action: copy.weightEmptyAction,
        };
      case 'consistency':
        return {
          badge: copy.badges.consistency,
          headline: copy.consistencyHeadline(meta.completedCount, meta.safeStreak, meta.pauseUsed),
          action:
            meta.sessionsCount >= 3
              ? copy.consistencyActionActive(meta.sessionsCount, meta.nextMilestone)
              : copy.consistencyActionGentle,
        };
    }
  }

  return {
    badge: card.badgeEn,
    headline: card.headlineEn,
    action: card.actionEn,
  };
}
