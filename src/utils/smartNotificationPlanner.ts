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

function getLangKey(lang: string): 'zh' | 'en' | 'es' {
  if (lang === 'zh' || lang === 'zh-Hant') return 'zh';
  if (lang === 'es') return 'es';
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
  const schedule: PlannedSmartNotification[] = [];
  const cancelIds: string[] = [];

  let peakCravingHour: number | null = null;
  if (input.cravingEvents && input.cravingEvents.length >= 2) {
    const analysis = analyzeCravingTide(input.cravingEvents);
    if (analysis.peakBucket) {
      const idx = analysis.peakBucket.shichenIndex;
      const sampleStart = SHICHEN_START_HOURS[idx] ?? 21;
      peakCravingHour = sampleStart;
    }
  }

  // 1. Personal Craving Peak Guard (15 min before detected peak or 20:45 default)
  if (input.cravingGuardEnabled !== false) {
    const targetHour = peakCravingHour !== null ? peakCravingHour : 21;
    const totalMinutes = (targetHour * 60 - 15 + 1440) % 1440;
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
    (input.currentStreak >= 1 || input.pausePassesRemaining > 0)
  ) {
    const streakLabel = input.currentStreak;
    const copy = {
      zh: {
        title: streakLabel >= 3 ? `🛡️ 守护 ${streakLabel} 天连胜记录` : '🪷 今日尚未完成打卡',
        body:
          input.pausePassesRemaining > 0
            ? `睡前花 3 秒完成今日打卡；若今晚破戒了，还可用「豁免券」护住连胜（剩余 ${input.pausePassesRemaining} 张）。`
            : `别让 ${Math.max(1, streakLabel)} 天坚持轻易中断，打开首页顺手点一下今日记录。`,
      },
      en: {
        title: streakLabel >= 3 ? `🛡️ Protect Your ${streakLabel}-Day Streak` : '🪷 Quick Evening Check-In',
        body:
          input.pausePassesRemaining > 0
            ? `Take 3 seconds to log today, or apply a Pause Pass (${input.pausePassesRemaining} left) to shield your streak.`
            : `Keep your ${Math.max(1, streakLabel)}-day rhythm intact with a quick 1-tap evening check-in.`,
      },
      es: {
        title: streakLabel >= 3 ? `🛡️ Protege tu Racha de ${streakLabel} Días` : '🪷 Registro Rápido Nocturno',
        body:
          input.pausePassesRemaining > 0
            ? `Toma 3 segundos para registrar hoy o usa un Pase de Pausa (${input.pausePassesRemaining} disp.).`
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
