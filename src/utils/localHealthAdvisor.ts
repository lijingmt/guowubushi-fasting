import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import type { ScriptureTrackId } from './meditationScriptures';

export interface LocalHealthSignalSnapshot {
  available?: boolean;
  authorized?: boolean;
  latestWeightKg?: number | null;
  lastNightSleepHours?: number | null;
  todaySteps?: number | null;
  restingHeartRateBpm?: number | null;
  hrvMs?: number | null;
  activeCaloriesKcal?: number | null;
  bodyFatPct?: number | null;
  mindfulMinutes7d?: number | null;
  recentMenstrualFlowDetected?: boolean;
  source?: 'apple_health' | 'health_connect' | 'local_manual';
  syncedAt?: number;
}

export type HealthReadinessTier = 'optimal' | 'steady' | 'gentle_recovery';

export interface LocalHealthSignalPill {
  id: string;
  label: string;
  value: string;
}

export interface LocalHealthAdvice {
  readinessScore: number;
  readinessTier: HealthReadinessTier;
  privacyBadge: string;
  headline: string;
  fastingTip: string;
  meditationTip: string;
  recommendedScriptureId: ScriptureTrackId;
  signalPills: LocalHealthSignalPill[];
  hasPersonalSignals: boolean;
}

/**
 * Pure on-device health advisor: derives fasting & meditation adjustments locally from
 * Apple HealthKit / user-entered biometric metrics with zero cloud transmission.
 */
const finiteMetric = (v: unknown, min = 0, max = Number.POSITIVE_INFINITY): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;

export function buildLocalHealthAdvice(
  metrics: LocalHealthSignalSnapshot | null | undefined,
  language: Language = 'zh'
): LocalHealthAdvice {
  const isZhHant = language === 'zh-Hant';
  const isZh = language === 'zh' || isZhHant;
  const isEs = language === 'es';

  const sleep = finiteMetric(metrics?.lastNightSleepHours, 0.1, 24);
  const rhr = finiteMetric(metrics?.restingHeartRateBpm, 25, 220);
  const hrv = finiteMetric(metrics?.hrvMs, 1, 300);
  const steps = finiteMetric(metrics?.todaySteps, 0, 200000);
  const kcal = finiteMetric(metrics?.activeCaloriesKcal, 0, 20000);
  const bodyFat = finiteMetric(metrics?.bodyFatPct, 2, 75);

  const signalPills: LocalHealthSignalPill[] = [];
  if (sleep !== null) {
    signalPills.push({
      id: 'sleep',
      label: isZh ? '睡眠' : tx(language, 'Sleep'),
      value: `${sleep.toFixed(1)}h`,
    });
  }
  if (rhr !== null) {
    signalPills.push({
      id: 'rhr',
      label: isZhHant ? '靜息心率' : isZh ? '静息心率' : tx(language, 'RHR'),
      value: `${Math.round(rhr)} bpm`,
    });
  }
  if (hrv !== null) {
    signalPills.push({
      id: 'hrv',
      label: 'HRV',
      value: `${Math.round(hrv)} ms`,
    });
  }
  if (steps !== null) {
    signalPills.push({
      id: 'steps',
      label: isZhHant ? '步數' : isZh ? '步数' : tx(language, 'Steps'),
      value: `${steps.toLocaleString()}`,
    });
  }
  if (kcal !== null) {
    signalPills.push({
      id: 'kcal',
      label: isZhHant ? '活動消耗' : isZh ? '活动消耗' : tx(language, 'Active'),
      value: `${Math.round(kcal)} kcal`,
    });
  }
  if (bodyFat !== null) {
    signalPills.push({
      id: 'bodyFat',
      label: isZhHant ? '體脂率' : isZh ? '体脂率' : tx(language, 'Body Fat'),
      value: `${bodyFat.toFixed(1)}%`,
    });
  }

  let score = 78;
  const lowSleep = sleep !== null && sleep < 6.0;
  const lowHrv = hrv !== null && hrv < 35;
  const highRhr = rhr !== null && rhr >= 78;
  const menstrualPeriod = Boolean(metrics?.recentMenstrualFlowDetected);
  const highActivity = (steps !== null && steps >= 10000) || (kcal !== null && kcal >= 550);
  const hasSignals = signalPills.length > 0 || menstrualPeriod;

  if (lowSleep) score -= 22;
  else if (sleep !== null && sleep >= 7.2) score += 8;

  if (lowHrv) score -= 18;
  else if (hrv !== null && hrv >= 55) score += 8;

  if (highRhr) score -= 14;
  else if (rhr !== null && rhr <= 62) score += 6;

  if (menstrualPeriod) score -= 15;

  if (highActivity) score += 4;

  const readinessScore = Math.max(25, Math.min(98, score));
  const readinessTier: HealthReadinessTier =
    lowSleep || lowHrv || highRhr || menstrualPeriod || readinessScore < 60
      ? 'gentle_recovery'
      : readinessScore >= 82
      ? 'optimal'
      : 'steady';

  const privacyBadge = isZhHant
    ? '🔒 全部健康資料僅存本機 · 絕不上傳雲端'
    : isZh
    ? '🔒 全部健康数据仅存本机 · 绝不上传云端'
    : tx(language, '🔒 100% On-Device · Never Uploaded to Cloud');

  if (readinessTier === 'gentle_recovery') {
    const reasonPartsZh: string[] = [];
    const reasonPartsEn: string[] = [];
    const reasonPartsEs: string[] = [];
    if (lowSleep && sleep !== null) {
      reasonPartsZh.push(`睡眠仅 ${sleep.toFixed(1)}h`);
      reasonPartsEn.push(`sleep ${sleep.toFixed(1)}h`);
      reasonPartsEs.push(`sueño ${sleep.toFixed(1)}h`);
    }
    if (lowHrv && hrv !== null) {
      reasonPartsZh.push(`HRV 偏低 ${Math.round(hrv)}ms`);
      reasonPartsEn.push(`low HRV ${Math.round(hrv)}ms`);
      reasonPartsEs.push(`HRV baja ${Math.round(hrv)}ms`);
    }
    if (highRhr && rhr !== null) {
      reasonPartsZh.push(`静息心率偏高 ${Math.round(rhr)}bpm`);
      reasonPartsEn.push(`elevated RHR ${Math.round(rhr)}bpm`);
      reasonPartsEs.push(`FCR alta ${Math.round(rhr)}bpm`);
    }
    if (menstrualPeriod) {
      reasonPartsZh.push('经期柔和护养');
      reasonPartsEn.push('cycle gentle rest');
      reasonPartsEs.push('cuidado menstrual');
    }
    return {
      readinessScore,
      readinessTier,
      privacyBadge,
      headline: isZh
        ? `本机恢复指数 ${readinessScore} 分（${reasonPartsZh.join(' · ')}）`
        : isEs
        ? `Recuperación ${readinessScore}/100 (${reasonPartsEs.join(' · ')})`
        : `Recovery ${readinessScore}/100 (${reasonPartsEn.join(' · ')})`,
      fastingTip: isZh
        ? '今日建议启用温柔断食窗（或提前至 14h 收窗），午后多补温水电解质，勿硬扛饥饿消耗心神。'
        : isEs
        ? 'Usa una ventana suave hoy (14h), hidrátate bien y evita el estrés metabólico.'
        : 'Prefer a gentle fasting window today (~14h) with warm electrolytes rather than pushing a long stretch.',
      meditationTip: isZh
        ? '宜修 10–15 分钟《太上老君说常清静经》或《南无阿弥陀佛》低声收摄，助副交感神经恢复。'
        : isEs
        ? 'Haz 10–15 min de reposo suave con Qingjing Jing o respiración tranquila.'
        : 'Take a calm 10–15 min sit with Qingjing Jing or soft breath stillness to restore vagal tone.',
      recommendedScriptureId: 'qingjing_jing',
      signalPills,
      hasPersonalSignals: hasSignals,
    };
  }

  if (highActivity) {
    return {
      readinessScore,
      readinessTier,
      privacyBadge,
      headline: isZh
        ? `今日活动量充足（恢复 ${readinessScore} 分）· 适合高效代谢窗`
        : isEs
        ? `Alta actividad hoy (Recuperación ${readinessScore}/100)`
        : `High Activity Day (Readiness ${readinessScore}/100)`,
      fastingTip: isZh
        ? '活动消耗较高，午食注意优质蛋白+温热复合碳水补足，午后断食期间补充淡盐温水或清茶。'
        : isEs
        ? 'Mayor gasto hoy: prioriza proteína en el almuerzo y electrolitos durante el ayuno.'
        : 'High energy output today—hit solid protein at midday and keep electrolytes steady through the fast.',
      meditationTip: isZh
        ? '晚间建议《耳根圆通章》或《心经》15 分钟放松肌群与心率。'
        : isEs
        ? 'Prueba 15 min del Sutra del Corazón para relajar el cuerpo.'
        : 'Wind down tonight with 15 min of the Heart Sutra or Shurangama Ear-Organ chapter.',
      recommendedScriptureId: 'ear_organ_sutra',
      signalPills,
      hasPersonalSignals: hasSignals,
    };
  }

  if (readinessTier === 'optimal' && hasSignals) {
    return {
      readinessScore,
      readinessTier,
      privacyBadge,
      headline: isZh
        ? `身心状态上佳（本机指数 ${readinessScore} 分）· 黄金专注日`
        : isEs
        ? `Recuperación óptima (${readinessScore}/100)`
        : `Peak Recovery Day (Score ${readinessScore}/100)`,
      fastingTip: isZh
        ? '睡眠与自主神经状态良好，今日非常适合稳步执行标准过午不食（16–18h 洁净断食）。'
        : isEs
        ? 'Buen descanso y balance: día ideal para mantener tu ventana estándar de ayuno.'
        : 'Sleep and autonomic recovery look strong—ideal day for a clean 16–18h fast.',
      meditationTip: isZh
        ? '能量充沛，可挑战 20–30 分钟《金刚经》或《周易参同契》深层观息。'
        : isEs
        ? 'Ideal para una sesión profunda de 20–30 min con Sutra del Diamante.'
        : 'Great energy for a deeper 20–30 min sit paired with the Diamond Sutra or Cantongqi.',
      recommendedScriptureId: 'diamond_sutra',
      signalPills,
      hasPersonalSignals: hasSignals,
    };
  }

  return {
    readinessScore,
    readinessTier,
    privacyBadge,
    headline: isZh
      ? '同步健康指标可获得本机专属作息建议（绝不传云端）'
      : isEs
      ? 'Conecta tus métricas locales para consejos personalizados (cero nube)'
      : 'Sync local health signals for tailored recovery cues (zero cloud)',
    fastingTip: isZh
      ? '保持午后清水、清茶洁净断食，顺应昼夜节律平稳收降。'
      : isEs
      ? 'Mantén agua o té sin azúcar por la tarde siguiendo el ritmo circadiano.'
      : 'Keep a clean afternoon fast with water or plain tea aligned with daylight hours.',
    meditationTip: isZh
      ? '每日 10–15 分钟静态观息或《南无阿弥陀佛》一念代万念，稳固自律心流。'
      : isEs
      ? 'Dedica 10–15 min a respiración tranquila cada tarde.'
      : 'Pair your afternoon with 10–15 min of still breath or soft scripture chanting.',
    recommendedScriptureId: 'amitabha_chant',
    signalPills,
    hasPersonalSignals: hasSignals,
  };
}
