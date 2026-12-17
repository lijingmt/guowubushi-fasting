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

type SmartNotifLang =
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

function getLangKey(lang: string): SmartNotifLang {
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
  const base = norm.split('-')[0];
  if (base === 'in' || base === 'id') return 'id';
  if (
    base === 'es' ||
    base === 'ja' ||
    base === 'ko' ||
    base === 'fr' ||
    base === 'de' ||
    base === 'pt' ||
    base === 'it' ||
    base === 'ru' ||
    base === 'ar' ||
    base === 'hi' ||
    base === 'th' ||
    base === 'vi'
  ) {
    return base;
  }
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
    const copy: Record<SmartNotifLang, { title: string; body: string }> = {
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
      ja: {
        title: peakCravingHour !== null ? '🌊 空腹の波・事前ガード' : '🍵 夜間の食欲ガード通知',
        body:
          peakCravingHour !== null
            ? `記録上 ${hourStr} 前後に空腹の波が来やすい傾向です。白湯を飲み、3分間の呼吸法を試しましょう。`
            : '夜の習慣的な空腹感は約12分で落ち着きます。温かい白湯かお茶で一息つきましょう。',
      },
      ko: {
        title: peakCravingHour !== null ? '🌊 야간 식욕 피크 알림' : '🍵 저녁 식욕 방어 알림',
        body:
          peakCravingHour !== null
            ? `기록상 ${hourStr} 무렵 식욕이 가장 잦습니다. 따뜻한 물을 마시고 3분 호흡을 해보세요.`
            : '저녁 가짜 배고픔은 대개 12분 안에 가라앉습니다. 따뜻한 물이나 차를 드세요.',
      },
      fr: {
        title: peakCravingHour !== null ? '🌊 Pic d’envie alimentaire imminent' : '🍵 Garde nocturne des envies',
        body:
          peakCravingHour !== null
            ? `Vos journaux montrent un pic vers ${hourStr}. Buvez de l’eau tiède ou respirez 3 minutes.`
            : 'Les envies du soir passent souvent en 12 minutes. Buvez une gorgée d’eau tiède.',
      },
      de: {
        title: peakCravingHour !== null ? '🌊 Bevorstehende Heißhunger-Zeit' : '🍵 Abendschutz gegen Gelüste',
        body:
          peakCravingHour !== null
            ? `Deine Daten zeigen einen Peak gegen ${hourStr}. Trinke warmes Wasser oder atme 3 Minuten.`
            : 'Abendliche Gelüste vergehen oft binnen 12 Minuten. Trinke warmes Wasser und bleib ruhig.',
      },
      pt: {
        title: peakCravingHour !== null ? '🌊 Alerta de Pico de Fome' : '🍵 Guarda Noturna de Vontade',
        body:
          peakCravingHour !== null
            ? `Seus registros mostram pico perto de ${hourStr}. Beba água morna ou respire por 3 min.`
            : 'Vontades noturnas costumam passar em 12 minutos. Beba água morna ou chá leve.',
      },
      it: {
        title: peakCravingHour !== null ? '🌊 Picco di Fame in Arrivo' : '🍵 Scudo Serale Voglie',
        body:
          peakCravingHour !== null
            ? `I tuoi dati mostrano un picco verso le ${hourStr}. Bevi acqua tiepida o respira 3 min.`
            : 'Le voglie serali spesso passano in 12 minuti. Bevi acqua tiepida e resta calmo.',
      },
      ru: {
        title: peakCravingHour !== null ? '🌊 Приближается пик аппетита' : '🍵 Вечерняя защита от тяги',
        body:
          peakCravingHour !== null
            ? `По вашим записям пик около ${hourStr}. Выпейте тёплой воды или подышите 3 минуты.`
            : 'Вечерняя тяга часто проходит за 12 минут. Сделайте пару глотков тёплой воды.',
      },
      ar: {
        title: peakCravingHour !== null ? '🌊 تنبيه ذروة الرغبة بالطعام' : '🍵 حماية مسائية من الجوع',
        body:
          peakCravingHour !== null
            ? `تُظهر سجلاتك ذروة قرب ${hourStr}. اشرب ماءً دافئاً وجرّب تنفساً لمدة 3 دقائق.`
            : 'غالباً ما تهدأ الرغبة المسائية خلال 12 دقيقة. اشرب ماءً دافئاً وابقَ ثابتاً.',
      },
      hi: {
        title: peakCravingHour !== null ? '🌊 क्रेविंग पीक समय चेतावनी' : '🍵 संध्या लालसा सुरक्षा',
        body:
          peakCravingHour !== null
            ? `आपके रिकॉर्ड में ${hourStr} के आसपास पीक दिखता है। गुनगुना पानी पिएं और 3 मिनट श्वास अभ्यास करें।`
            : 'शाम की आदतन भूख अक्सर 12 मिनट में शांत हो जाती है। थोड़ा गुनगुना पानी पिएं।',
      },
      th: {
        title: peakCravingHour !== null ? '🌊 แจ้งเตือนช่วงหิวสูงสุด' : '🍵 เตือนรับมือความอยากยามค่ำ',
        body:
          peakCravingHour !== null
            ? `สถิติของคุณมักหิวช่วง ${hourStr} จิบน้ำอุ่นหรือฝึกหายใจ 3 นาทีตอนนี้`
            : 'ความอยากช่วงค่ำมักจางลงใน 12 นาที จิบน้ำอุ่นหรือชาอ่อนๆ แล้วผ่อนคลาย',
      },
      vi: {
        title: peakCravingHour !== null ? '🌊 Cảnh báo giờ thèm ăn cao điểm' : '🍵 Bảo vệ cơn thèm ăn buổi tối',
        body:
          peakCravingHour !== null
            ? `Nhật ký cho thấy đỉnh thèm ăn quanh ${hourStr}. Hãy uống nước ấm hoặc hít thở 3 phút.`
            : 'Cơn thèm ăn buổi tối thường qua sau 12 phút. Hãy nhấp chút nước ấm và giữ vững nhịp.',
      },
      id: {
        title: peakCravingHour !== null ? '🌊 Peringatan Jam Rawan Ngidam' : '🍵 Penjaga Keinginan Makan Malam',
        body:
          peakCravingHour !== null
            ? `Catatanmu memuncak sekitar ${hourStr}. Minum air hangat atau latihan napas 3 menit.`
            : 'Keinginan makan malam biasanya reda dalam 12 menit. Minum air hangat dan tetap tenang.',
      },
    };
    const localizedCopy = copy[lang];

    schedule.push({
      identifier: CRAVING_GUARD_ID,
      hour: schedHour,
      minute: schedMinute,
      title: localizedCopy.title,
      body: localizedCopy.body,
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
    const minStreak = Math.max(1, streakLabel);
    const copy: Record<SmartNotifLang, { title: string; body: string }> = {
      zh: {
        title: streakLabel >= 3 ? `🛡️ 守护 ${streakLabel} 天连胜记录` : '🪷 今日尚未完成打卡',
        body:
          safePasses > 0
            ? `睡前花 3 秒完成今日打卡；若今晚破戒了，还可用「豁免券」护住连胜（剩余 ${safePasses} 张）。`
            : `别让 ${minStreak} 天坚持轻易中断，打开首页顺手点一下今日记录。`,
      },
      'zh-Hant': {
        title: streakLabel >= 3 ? `🛡️ 守護 ${streakLabel} 天連勝紀錄` : '🪷 今日尚未完成打卡',
        body:
          safePasses > 0
            ? `睡前花 3 秒完成今日打卡；若今晚破戒了，還可用「豁免券」護住連勝（剩餘 ${safePasses} 張）。`
            : `別讓 ${minStreak} 天堅持輕易中斷，打開首頁順手點一下今日紀錄。`,
      },
      en: {
        title: streakLabel >= 3 ? `🛡️ Protect Your ${streakLabel}-Day Streak` : '🪷 Quick Evening Check-In',
        body:
          safePasses > 0
            ? `Take 3 seconds to log today, or apply a Pause Pass (${safePasses} left) to shield your streak.`
            : `Keep your ${minStreak}-day rhythm intact with a quick 1-tap evening check-in.`,
      },
      es: {
        title: streakLabel >= 3 ? `🛡️ Protege tu Racha de ${streakLabel} Días` : '🪷 Registro Rápido Nocturno',
        body:
          safePasses > 0
            ? `Toma 3 segundos para registrar hoy o usa un Pase de Pausa (${safePasses} disp.).`
            : `Mantén tu racha de ${minStreak} días con un toque antes de dormir.`,
      },
      ja: {
        title: streakLabel >= 3 ? `🛡️ ${streakLabel}日連続記録を守ろう` : '🪷 夜のクイック記録',
        body:
          safePasses > 0
            ? `3秒で今日の記録を完了、または一時停止パス（残り${safePasses}枚）で連続記録を守れます。`
            : `${minStreak}日間のリズムを途切れさせないよう、就寝前に1タップで記録しましょう。`,
      },
      ko: {
        title: streakLabel >= 3 ? `🛡️ ${streakLabel}일 연속 기록 지키기` : '🪷 저녁 3초 체크인',
        body:
          safePasses > 0
            ? `3초 만에 오늘 체크인을 완료하거나 휴식 패스(잔여 ${safePasses}장)로 연속 기록을 보호하세요.`
            : `${minStreak}일간의 리듬이 끊기지 않도록 잠들기 전 가볍게 체크인하세요.`,
      },
      fr: {
        title: streakLabel >= 3 ? `🛡️ Protégez vos ${streakLabel} jours` : '🪷 Bilan rapide du soir',
        body:
          safePasses > 0
            ? `Validez votre journée en 3 s ou utilisez un laissez-passer (${safePasses} restant(s)).`
            : `Préservez votre série de ${minStreak} jour(s) en un seul geste ce soir.`,
      },
      de: {
        title: streakLabel >= 3 ? `🛡️ Schütze deine ${streakLabel}-Tage-Serie` : '🪷 Kurzer Abend-Check-in',
        body:
          safePasses > 0
            ? `Logge in 3 Sek. oder nutze einen Pausen-Pass (${safePasses} übrig), um die Serie zu halten.`
            : `Bewahre deinen ${minStreak}-Tage-Rhythmus mit einem Tippen vor dem Schlafen.`,
      },
      pt: {
        title: streakLabel >= 3 ? `🛡️ Proteja seus ${streakLabel} dias` : '🪷 Registro Rápido Noturno',
        body:
          safePasses > 0
            ? `Leve 3 segundos para registrar hoje ou use um Passe de Pausa (${safePasses} restante(s)).`
            : `Mantenha seu ritmo de ${minStreak} dia(s) com um toque antes de dormir.`,
      },
      it: {
        title: streakLabel >= 3 ? `🛡️ Proteggi i tuoi ${streakLabel} giorni` : '🪷 Check-in serale rapido',
        body:
          safePasses > 0
            ? `Registra oggi in 3 secondi o usa un Pass Pausa (${safePasses} rimasti) per la serie.`
            : `Mantieni attivo il tuo ritmo di ${minStreak} giorni con un tocco prima di dormire.`,
      },
      ru: {
        title: streakLabel >= 3 ? `🛡️ Защитите серию (${streakLabel} дн.)` : '🪷 Быстрая вечерняя отметка',
        body:
          safePasses > 0
            ? `Отметьтесь за 3 секунды или примените пропуск паузы (осталось ${safePasses}).`
            : `Сохраните серию из ${minStreak} дн. одним нажатием перед сном.`,
      },
      ar: {
        title: streakLabel >= 3 ? `🛡️ حافظ على سلسلتك (${streakLabel} يوم)` : '🪷 تسجيل سريع قبل النوم',
        body:
          safePasses > 0
            ? `سجّل يومك خلال 3 ثوانٍ أو استخدم بطاقة إجازة لحماية سلسلتك (المتبقي ${safePasses}).`
            : `حافظ على وتيرة ${minStreak} يوم بنقرة سريعة قبل النوم.`,
      },
      hi: {
        title: streakLabel >= 3 ? `🛡️ अपनी ${streakLabel}-दिन की स्ट्रीक बचाएं` : '🪷 संध्या त्वरित चेक-इन',
        body:
          safePasses > 0
            ? `आज की प्रविष्टि के लिए 3 सेकंड दें या पॉज़ पास (${safePasses} शेष) से स्ट्रीक सुरक्षित रखें।`
            : `सोने से पहले एक टैप से अपनी ${minStreak}-दिन की लय बनाए रखें।`,
      },
      th: {
        title: streakLabel >= 3 ? `🛡️ รักษาสถิติต่อเนื่อง ${streakLabel} วัน` : '🪷 เช็กอินสั้นๆ ก่อนนอน',
        body:
          safePasses > 0
            ? `ใช้เวลา 3 วินาทีเช็กอินวันนี้ หรือใช้บัตรพักรักษาสถิติ (เหลือ ${safePasses} ใบ)`
            : `รักษาจังหวะ ${minStreak} วันต่อเนื่องของคุณด้วยการแตะครั้งเดียวก่อนนอน`,
      },
      vi: {
        title: streakLabel >= 3 ? `🛡️ Bảo vệ chuỗi ${streakLabel} ngày` : '🪷 Điểm danh nhanh buổi tối',
        body:
          safePasses > 0
            ? `Dành 3 giây điểm danh hôm nay hoặc dùng Thẻ Tạm Nghỉ (còn ${safePasses}) để giữ chuỗi.`
            : `Giữ vững nhịp ${minStreak} ngày của bạn chỉ với một chạm trước khi ngủ.`,
      },
      id: {
        title: streakLabel >= 3 ? `🛡️ Jaga Rekor ${streakLabel} Hari` : '🪷 Check-In Singkat Malam Hari',
        body:
          safePasses > 0
            ? `Luangkan 3 detik untuk mencatat hari ini, atau pakai Pause Pass (tersisa ${safePasses}).`
            : `Pertahankan ritme ${minStreak} harimu dengan 1 ketukan sebelum tidur.`,
      },
    };
    const localizedCopy = copy[lang];

    schedule.push({
      identifier: STREAK_RESCUE_ID,
      hour: 21,
      minute: 30,
      title: localizedCopy.title,
      body: localizedCopy.body,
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
