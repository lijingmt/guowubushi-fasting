import type { Language } from '../i18n/translations';
import type { CravingEvent } from '../types';
import { analyzeCravingTide } from './cravingTide';

export const CRAVING_GUARD_ID = 'guowu_smart_craving_guard';
export const STREAK_RESCUE_ID = 'guowu_smart_streak_rescue';

const SHICHEN_START_HOURS = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];

export interface SmartNotificationInput {
  enabled: boolean;
  cravingGuardEnabled?: boolean;
  streakRescueEnabled?: boolean;
  language: Language | string;
  cravingEvents: CravingEvent[];
  todayCheckedIn: boolean;
  currentStreak: number;
  pausePassesRemaining: number;
  traditionalMode?: boolean;
}

export interface PlannedSmartNotification {
  identifier: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
  data: Record<string, string>;
}

export interface SmartNotificationPlan {
  schedule: PlannedSmartNotification[];
  cancelIds: string[];
  peakCravingHour: number | null;
}

function getLangKey(lang: string): 'zh' | 'zh-Hant' | 'en' | 'es' {
  const norm = typeof lang === 'string' ? lang.trim().toLowerCase().replace(/_/g, '-') : '';
  if (norm === 'zh' || norm.startsWith('zh-')) {
    if (norm === 'zh-hans' || norm.startsWith('zh-hans-')) {
      return 'zh';
    }
    if (
      norm === 'zh-hant' ||
      norm.startsWith('zh-hant-') ||
      norm === 'zh-tw' ||
      norm.startsWith('zh-tw-') ||
      norm === 'zh-hk' ||
      norm.startsWith('zh-hk-') ||
      norm === 'zh-mo' ||
      norm.startsWith('zh-mo-')
    ) {
      return 'zh-Hant';
    }
    return 'zh';
  }
  if (norm === 'es' || norm.startsWith('es-')) return 'es';
  return 'en';
}

/**
 * Pure planner computing personalized Craving Guard and Streak Rescue daily notifications.
 * Avoids duplicating cutoff/milestone notifications handled separately in AppContext.
 */
export function planSmartNotifications(input: SmartNotificationInput): SmartNotificationPlan {
  if (!input.enabled) {
    return {
      schedule: [],
      cancelIds: [CRAVING_GUARD_ID, STREAK_RESCUE_ID],
      peakCravingHour: null,
    };
  }

  const lang = getLangKey(input.language);
  const safeStreak =
    typeof input.currentStreak === 'number' && Number.isFinite(input.currentStreak) && input.currentStreak > 0
      ? Math.floor(input.currentStreak)
      : 0;
  const safePasses =
    typeof input.pausePassesRemaining === 'number' && Number.isFinite(input.pausePassesRemaining) && input.pausePassesRemaining > 0
      ? Math.floor(input.pausePassesRemaining)
      : 0;
  const schedule: PlannedSmartNotification[] = [];
  const cancelIds: string[] = [];

  let peakCravingHour: number | null = null;
  if (Array.isArray(input.cravingEvents) && input.cravingEvents.length >= 2) {
    const analysis = analyzeCravingTide(input.cravingEvents);
    if (analysis.peakBucket) {
      const idx = analysis.peakBucket.shichenIndex;
      const sampleStart = SHICHEN_START_HOURS[idx] ?? 21;
      peakCravingHour = sampleStart;
    }
  }

  // 1. Personal Craving Peak Guard (15 min before detected peak, clamped out of 23:00-06:59 sleep hours)
  if (input.cravingGuardEnabled !== false) {
    const targetHour = peakCravingHour !== null ? peakCravingHour : 21;
    const notifTargetHour = targetHour >= 23 || targetHour < 7 ? 22 : targetHour;
    const totalMinutes = (notifTargetHour * 60 - 15 + 1440) % 1440;
    const schedHour = Math.floor(totalMinutes / 60);
    const schedMinute = totalMinutes % 60;

    const hourStr = `${String(targetHour).padStart(2, '0')}:00`;
    const copy = {
      zh: {
        title: peakCravingHour !== null ? '🌊 欲念高发时段预警' : '🍵 晚间馋意防护提醒',
        body:
          peakCravingHour !== null
            ? `你的历史记录显示 ${hourStr} 前后最易嘴馋。先喝半杯温水，试试 3 分钟呼吸抗饿。`
            : '夜色渐深最易假性饥饿。先喝几口温水或淡茶，多数馋意会在 12 分钟内退潮。',
      },
      'zh-Hant': {
        title: peakCravingHour !== null ? '🌊 欲念高發時段預警' : '🍵 晚間饞意防護提醒',
        body:
          peakCravingHour !== null
            ? `你的歷史紀錄顯示 ${hourStr} 前後最易嘴饞。先喝半杯溫水，試試 3 分鐘呼吸抗餓。`
            : '夜色漸深最易假性飢餓。先喝幾口溫水或淡茶，多數饞意會在 12 分鐘內退潮。',
      },
      en: {
        title: peakCravingHour !== null ? '🌊 Peak Craving Window Ahead' : '🍵 Evening Craving Guard',
        body:
          peakCravingHour !== null
            ? `Your tide logs peak around ${hourStr}. Sip warm water now or run a 3-min breathing wave.`
            : 'Evening habit cravings often pass within 12 minutes. Sip warm water and stay steady.',
      },
      es: {
        title: peakCravingHour !== null ? '🌊 Alerta de Hora Crítica' : '🍵 Guardia Nocturna de Antojos',
        body:
          peakCravingHour !== null
            ? `Tus registros muestran pico cerca de las ${hourStr}. Bebe agua tibia o respira 3 minutos.`
            : 'Los antojos nocturnos suelen ceder en 12 minutos. Hidrátate con agua tibia.',
      },
    }[lang];

    schedule.push({
      identifier: CRAVING_GUARD_ID,
      hour: schedHour,
      minute: schedMinute,
      title: copy.title,
      body: copy.body,
      data: { type: 'smart_craving_guard', targetHour: String(targetHour) },
    });
  } else {
    cancelIds.push(CRAVING_GUARD_ID);
  }

  // 2. Evening Streak Rescue (21:30 only when today is not yet checked in and user has streak or pause pass)
  if (
    input.streakRescueEnabled !== false &&
    !input.todayCheckedIn &&
    (safeStreak >= 1 || safePasses > 0)
  ) {
    const streakLabel = safeStreak;
    const copy = {
      zh: {
        title: streakLabel >= 3 ? `🛡️ 守护 ${streakLabel} 天连胜记录` : '🪷 今日尚未完成打卡',
        body:
          safePasses > 0
            ? `睡前花 3 秒完成今日打卡；若今晚破戒了，还可用「豁免券」护住连胜（剩余 ${safePasses} 张）。`
            : `别让 ${Math.max(1, streakLabel)} 天坚持轻易中断，打开首页顺手点一下今日记录。`,
      },
      'zh-Hant': {
        title: streakLabel >= 3 ? `🛡️ 守護 ${streakLabel} 天連勝紀錄` : '🪷 今日尚未完成打卡',
        body:
          safePasses > 0
            ? `睡前花 3 秒完成今日打卡；若今晚破戒了，還可用「豁免券」護住連勝（剩餘 ${safePasses} 張）。`
            : `別讓 ${Math.max(1, streakLabel)} 天堅持輕易中斷，打開首頁順手點一下今日紀錄。`,
      },
      en: {
        title: streakLabel >= 3 ? `🛡️ Protect Your ${streakLabel}-Day Streak` : '🪷 Quick Evening Check-In',
        body:
          safePasses > 0
            ? `Take 3 seconds to log today, or apply a Pause Pass (${safePasses} left) to shield your streak.`
            : `Keep your ${Math.max(1, streakLabel)}-day rhythm intact with a quick 1-tap evening check-in.`,
      },
      es: {
        title: streakLabel >= 3 ? `🛡️ Protege tu Racha de ${streakLabel} Días` : '🪷 Registro Rápido Nocturno',
        body:
          safePasses > 0
            ? `Toma 3 segundos para registrar hoy o usa un Pase de Pausa (${safePasses} disp.).`
            : `Mantén tu racha de ${Math.max(1, streakLabel)} días con un toque antes de dormir.`,
      },
    }[lang];

    schedule.push({
      identifier: STREAK_RESCUE_ID,
      hour: 21,
      minute: 30,
      title: copy.title,
      body: copy.body,
      data: { type: 'smart_streak_rescue' },
    });
  } else {
    cancelIds.push(STREAK_RESCUE_ID);
  }

  return {
    schedule,
    cancelIds,
    peakCravingHour,
  };
}
