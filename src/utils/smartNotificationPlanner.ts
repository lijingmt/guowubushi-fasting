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

/**
 * Builds 15-language localized notification copy for the 30-minute pre-cutoff warning.
 */
export function buildCutoffReminderCopy(
  language: string,
  tierNameZh: string,
  tierNameHant: string,
  tierNameEn: string,
  cutoffLabel: string
): { title: string; body: string } {
  const lang = getLangKey(language);
  const copy: Record<SmartNotifLang, { title: string; body: string }> = {
    zh: {
      title: `即将进入${tierNameZh}止食窗`,
      body: `30分钟后（${cutoffLabel}）开始净空轻断，记得适度补充温水。`,
    },
    'zh-Hant': {
      title: `即將進入${tierNameHant}止食窗`,
      body: `30分鐘後（${cutoffLabel}）開始淨空輕斷，記得適度補充溫水。`,
    },
    en: {
      title: `${tierNameEn} Window Approaching`,
      body: `Fasting begins in 30m at ${cutoffLabel}. Hydrate well!`,
    },
    es: {
      title: `Ventana ${tierNameEn} por comenzar`,
      body: `El ayuno comienza en 30 min (${cutoffLabel}). ¡Hidrátate bien!`,
    },
    ja: {
      title: `まもなく断食開始時間（${cutoffLabel}）`,
      body: `30分後（${cutoffLabel}）から断食が始まります。白湯や水分を補給しましょう。`,
    },
    ko: {
      title: `잠시 후 단식 시작 (${cutoffLabel})`,
      body: `30분 뒤(${cutoffLabel}) 단식이 시작됩니다. 따뜻한 물을 미리 드세요!`,
    },
    fr: {
      title: `Fenêtre de jeûne imminente (${cutoffLabel})`,
      body: `Le jeûne commence dans 30 min à ${cutoffLabel}. Hydratez-vous bien !`,
    },
    de: {
      title: `Fastenfenster beginnt bald (${cutoffLabel})`,
      body: `In 30 Min. um ${cutoffLabel} startet das Fasten. Trinke genug Wasser!`,
    },
    pt: {
      title: `Janela de jejum em breve (${cutoffLabel})`,
      body: `O jejum começa em 30 min às ${cutoffLabel}. Hidrate-se bem!`,
    },
    it: {
      title: `Finestra di digiuno imminente (${cutoffLabel})`,
      body: `Il digiuno inizia tra 30 min alle ${cutoffLabel}. Idratati bene!`,
    },
    ru: {
      title: `Окно поста скоро откроется (${cutoffLabel})`,
      body: `Пост начнётся через 30 мин в ${cutoffLabel}. Выпейте воды заранее!`,
    },
    ar: {
      title: `نافذة الصيام تقترب (${cutoffLabel})`,
      body: `يبدأ الصيام خلال 30 دقيقة عند ${cutoffLabel}. احرص على شرب الماء!`,
    },
    hi: {
      title: `उपवास विंडो जल्द शुरू (${cutoffLabel})`,
      body: `30 मिनट में (${cutoffLabel}) उपवास शुरू होगा। पर्याप्त पानी पिएं!`,
    },
    th: {
      title: `ใกล้เข้าสู่ช่วงอดอาหาร (${cutoffLabel})`,
      body: `อีก 30 นาที (${cutoffLabel}) จะเริ่มช่วงอดอาหาร อย่าลืมจิบน้ำให้เพียงพอ!`,
    },
    vi: {
      title: `Sắp vào khung giờ nhịn ăn (${cutoffLabel})`,
      body: `Bắt đầu nhịn ăn sau 30 phút lúc ${cutoffLabel}. Nhớ uống đủ nước nhé!`,
    },
    id: {
      title: `Jendela puasa segera dimulai (${cutoffLabel})`,
      body: `Puasa dimulai 30 menit lagi pukul ${cutoffLabel}. Cukupi minum air!`,
    },
  };
  return copy[lang];
}

/**
 * Builds 16-locale localized notification copy for 12h, 16h, 20h, and 24h milestones.
 */
export function buildFastingMilestoneCopy(
  language: string,
  hours: 12 | 16 | 20 | 24
): { title: string; body: string } {
  const lang = getLangKey(language);
  const copy12: Record<SmartNotifLang, { title: string; body: string }> = {
    zh: {
      title: '🔥 12小时达成 · 开启脂肪代谢',
      body: '肝糖原逐步清空，身体开始切换至温和燃脂供能，记得多喝温水！',
    },
    'zh-Hant': {
      title: '🔥 12小時達成 · 開啟脂肪代謝',
      body: '肝糖原逐步清空，身體開始切換至溫和燃脂供能，記得多喝溫水！',
    },
    es: {
      title: '🔥 12h alcanzadas · Quema de grasas activa',
      body: 'Tu cuerpo empieza a usar reservas de grasa como energía. Bebe agua tibia.',
    },
    en: {
      title: '🔥 12h Milestone · Fat-Burning Shift',
      body: 'Glycogen is low and fat oxidation is picking up. Sip warm water or plain tea!',
    },
    ja: {
      title: '🔥 12時間達成・脂肪燃焼スイッチオン',
      body: 'グリコーゲンが減り、穏やかな脂肪代謝へ切り替わりました。白湯やお茶をどうぞ！',
    },
    ko: {
      title: '🔥 12시간 달성 · 지방 연소 전환',
      body: '글리코겐이 비워지며 지방 대사가 활발해지고 있습니다. 따뜻한 물이나 차를 드세요!',
    },
    fr: {
      title: '🔥 Cap des 12 h · Combustion des graisses',
      body: 'Le glycogène baisse et l’oxydation des graisses s’active. Buvez de l’eau tiède !',
    },
    de: {
      title: '🔥 12h-Meilenstein · Fettverbrennung aktiv',
      body: 'Glykogen sinkt und die Fettverbrennung läuft an. Trinke warmes Wasser oder Tee!',
    },
    pt: {
      title: '🔥 Marco de 12h · Queima de gordura ativa',
      body: 'O glicogênio está baixo e a queima de gordura acelerou. Beba água morna ou chá!',
    },
    it: {
      title: '🔥 Traguardo 12h · Metabolismo lipidico attivo',
      body: 'Il glicogeno cala e parte l’ossidazione dei grassi. Sorseggia acqua tiepida o tè!',
    },
    ru: {
      title: '🔥 Рубеж 12 ч · Запуск сжигания жира',
      body: 'Запасы гликогена снижаются, организм переходит на жир. Пейте тёплую воду или чай!',
    },
    ar: {
      title: '🔥 إنجاز 12 ساعة · بدء حرق الدهون',
      body: 'ينخفض الجليكوجين ويزداد حرق الدهون. ارتشف ماءً دافئاً أو شاياً سادة!',
    },
    hi: {
      title: '🔥 12 घंटे पूर्ण · फैट-बर्निंग सक्रिय',
      body: 'ग्लाइकोजन कम होकर अब वसा चयापचय शुरू हो गया है। गुनगुना पानी या सादा चाय लें!',
    },
    th: {
      title: '🔥 ครบ 12 ชม. · เริ่มโหมดเผาผลาญไขมัน',
      body: 'ไกลโคเจนลดลงและร่างกายเริ่มใช้ไขมันเป็นพลังงาน จิบน้ำอุ่นหรือชาใสได้เลย!',
    },
    vi: {
      title: '🔥 Đạt mốc 12 giờ · Bật chế độ đốt mỡ',
      body: 'Glycogen đã cạn và cơ thể đang chuyển sang đốt mỡ nhẹ nhàng. Hãy uống nước ấm!',
    },
    id: {
      title: '🔥 Pencapaian 12 Jam · Pembakaran Lemak Aktif',
      body: 'Glikogen menipis dan pembakaran lemak meningkat. Minum air hangat atau teh tawar!',
    },
  };

  const copy16: Record<SmartNotifLang, { title: string; body: string }> = {
    zh: {
      title: '✨ 16小时达成 · 进入深度自噬清明',
      body: '细胞自噬与净空清明感增强，静心守护，结束时记得温润慢咽复食。',
    },
    'zh-Hant': {
      title: '✨ 16小時達成 · 進入深度自噬清明',
      body: '細胞自噬與淨空清明感增強，靜心守護，結束時記得溫潤慢嚥復食。',
    },
    es: {
      title: '✨ 16h alcanzadas · Autofagia profunda',
      body: 'Se intensifica la limpieza celular. Disfruta tu claridad y prepárate para romper el ayuno suavemente.',
    },
    en: {
      title: '✨ 16h Milestone · Deep Autophagy Zone',
      body: 'Cellular cleanup deepens and clarity peaks. Prepare for a gentle mindful refeed later.',
    },
    ja: {
      title: '✨ 16時間達成・深いオートファジー期へ',
      body: '細胞の清掃と澄んだ集中が深まる頃です。終了時は穏やかに少しずつ復食しましょう。',
    },
    ko: {
      title: '✨ 16시간 달성 · 깊은 자가포식 구간',
      body: '세포 정화와 맑은 집중력이 깊어집니다. 종료 후에는 천천히 부드럽게 보식하세요.',
    },
    fr: {
      title: '✨ Cap des 16 h · Autophagie profonde',
      body: 'Le renouvellement cellulaire s’intensifie. Préparez une reprise alimentaire douce.',
    },
    de: {
      title: '✨ 16h-Meilenstein · Tiefe Autophagie',
      body: 'Die Zellreinigung vertieft sich und der Geist wird klar. Plane ein sanftes Fastenbrechen.',
    },
    pt: {
      title: '✨ Marco de 16h · Zona de autofagia profunda',
      body: 'A limpeza celular se aprofunda com clareza mental. Prepare uma realimentação suave.',
    },
    it: {
      title: '✨ Traguardo 16h · Autofagia profonda',
      body: 'La pulizia cellulare si intensifica. Preparati a una ripresa alimentare dolce e lenta.',
    },
    ru: {
      title: '✨ Рубеж 16 ч · Глубокая аутофагия',
      body: 'Клеточное обновление усиливается. Завершайте пост мягким и неспешным приёмом пищи.',
    },
    ar: {
      title: '✨ إنجاز 16 ساعة · التهام ذاتي عميق',
      body: 'يتعمق التنظيف الخلوي وتصفو الذهنية. استعد لكسر الصيام بوجبة لطيفة لاحقاً.',
    },
    hi: {
      title: '✨ 16 घंटे पूर्ण · गहन ऑटोफैजी चरण',
      body: 'कोशिकीय शुद्धि और मानसिक स्पष्टता चरम पर है। बाद में सौम्य रीफ़ीड की तैयारी रखें।',
    },
    th: {
      title: '✨ ครบ 16 ชม. · โซนออโตฟาจีเชิงลึก',
      body: 'การฟื้นฟูระดับเซลล์และความปลอดโปร่งกำลังสูงสุด เตรียมรับประทานมื้อแรกอย่างอ่อนโยน',
    },
    vi: {
      title: '✨ Đạt mốc 16 giờ · Vùng tự thực sâu',
      body: 'Quá trình thanh lọc tế bào và sự tĩnh tại đang đạt đỉnh. Chuẩn bị ăn lại nhẹ nhàng nhé.',
    },
    id: {
      title: '✨ Pencapaian 16 Jam · Zona Autofagi Dalam',
      body: 'Pembersihan seluler dan kejernihan pikiran memuncak. Siapkan santap awal yang lembut nanti.',
    },
  };

  const copy20: Record<SmartNotifLang, { title: string; body: string }> = {
    zh: {
      title: '💧 20小时达成 · 补充电解质与体感自查',
      body: '已进入 20–24h 深度焕新区。适当补水与少量淡盐水/电解质；若头晕心悸请随时温和结束。',
    },
    'zh-Hant': {
      title: '💧 20小時達成 · 補充電解質與體感自查',
      body: '已進入 20–24h 深度煥新區。適當補水與少量淡鹽水/電解質；若頭暈心悸請隨時溫和結束。',
    },
    es: {
      title: '💧 20h alcanzadas · Electrolitos y chequeo',
      body: 'Entraste en la zona 20–24h. Bebe agua y electrolitos; si sientes mareo o palpitaciones, detente con calma.',
    },
    en: {
      title: '💧 20h Milestone · Electrolytes & Body Check',
      body: 'Entered the 20–24h deep zone. Sip water & electrolytes; break your fast gently if dizzy or unwell.',
    },
    ja: {
      title: '💧 20時間達成・電解質と体調チェック',
      body: '20〜24時間の深い区間に入りました。水分と電解質を補給し、めまいや動悸があれば無理せず終了しましょう。',
    },
    ko: {
      title: '💧 20시간 달성 · 전해질 보충 및 컨디션 점검',
      body: '20~24시간 구간에 진입했습니다. 물과 전해질을 챙기시고 어지럼이나 두근거림이 있으면 편히 중단하세요.',
    },
    fr: {
      title: '💧 Cap des 20 h · Électrolytes et écoute du corps',
      body: 'Vous entrez dans la zone 20–24 h. Buvez eau et électrolytes ; arrêtez en douceur en cas de vertige.',
    },
    de: {
      title: '💧 20h-Meilenstein · Elektrolyte & Körpercheck',
      body: 'Du bist in der 20–24h-Zone. Trinke Wasser und Elektrolyte; beende das Fasten sanft bei Schwindel.',
    },
    pt: {
      title: '💧 Marco de 20h · Eletrólitos e checagem corporal',
      body: 'Você entrou na zona 20–24h. Beba água e eletrólitos; pare com calma se sentir tontura ou mal-estar.',
    },
    it: {
      title: '💧 Traguardo 20h · Elettroliti e ascolto del corpo',
      body: 'Sei nella fascia 20–24h. Bevi acqua ed elettroliti; interrompi con calma se avverti capogiri.',
    },
    ru: {
      title: '💧 Рубеж 20 ч · Электролиты и самочувствие',
      body: 'Вы вошли в зону 20–24 ч. Пейте воду с электролитами; при головокружении мягко завершите пост.',
    },
    ar: {
      title: '💧 إنجاز 20 ساعة · الأملاح وفحص الشعور',
      body: 'دخلت نطاق 20–24 ساعة. اشرب ماءً وأملاحاً معدنية، وتوقف بلطف إن شعرت بدوار أو خفقان.',
    },
    hi: {
      title: '💧 20 घंटे पूर्ण · इलेक्ट्रोलाइट्स व शरीर जाँच',
      body: 'आप 20–24 घंटे के गहन चरण में हैं। पानी और इलेक्ट्रोलाइट्स लें; चक्कर आएँ तो तुरंत सौम्यता से रोकें।',
    },
    th: {
      title: '💧 ครบ 20 ชม. · เติมเกลือแร่และเช็กอาการ',
      body: 'เข้าสู่ช่วงลึก 20–24 ชม. จิบน้ำและเกลือแร่ หากเวียนหัวหรือใจสั่นให้หยุดพักอย่างอ่อนโยนทันที',
    },
    vi: {
      title: '💧 Đạt mốc 20 giờ · Bù điện giải & kiểm tra cơ thể',
      body: 'Bạn đã vào vùng 20–24h. Uống nước và điện giải; hãy dừng nhẹ nhàng nếu thấy chóng mặt hay mệt.',
    },
    id: {
      title: '💧 Pencapaian 20 Jam · Elektrolit & Cek Tubuh',
      body: 'Memasuki zona 20–24 jam. Minum air & elektrolit; hentikan dengan tenang bila pusing atau berdebar.',
    },
  };

  const copy24: Record<SmartNotifLang, { title: string; body: string }> = {
    zh: {
      title: '🪷 24小时全日重启达成 · 建议温和复食',
      body: '已完成完整 24 小时肠胃休整。请优先用温水/清汤与优质蛋白温和复食，勿暴食或硬撑。',
    },
    'zh-Hant': {
      title: '🪷 24小時全日重啟達成 · 建議溫和復食',
      body: '已完成完整 24 小時腸胃休整。請優先用溫水/清湯與優質蛋白溫和復食，勿暴食或硬撐。',
    },
    es: {
      title: '🪷 24h completadas · Realimentación suave',
      body: 'Completaste 24h de descanso digestivo. Rompe el ayuno con caldo tibio, proteína y fibra; sin forzar.',
    },
    en: {
      title: '🪷 24h Full-Day Reset Reached · Gentle Refeed',
      body: 'You completed a full 24h reset. Break gently with warm broth, protein & fiber—no need to push past comfort.',
    },
    ja: {
      title: '🪷 24時間リセット達成・穏やかに復食しましょう',
      body: '24時間の休息が完了しました。温かいスープとたんぱく質・野菜からゆっくり始め、無理に延ばさないでください。',
    },
    ko: {
      title: '🪷 24시간 리셋 달성 · 부드럽게 보식하세요',
      body: '온전한 24시간 휴식을 마쳤습니다. 따뜻한 국물과 단백질·채소로 천천히 시작하시고 무리하지 마세요.',
    },
    fr: {
      title: '🪷 Cap des 24 h atteint · Reprise en douceur',
      body: 'Vous avez terminé 24 h de repos digestif. Reprenez avec bouillon chaud, protéines et fibres sans forcer.',
    },
    de: {
      title: '🪷 24h-Reset erreicht · Sanftes Fastenbrechen',
      body: '24 Stunden Erholung geschafft. Starte sanft mit warmer Brühe, Eiweiß und Ballaststoffen ohne Überanstrengung.',
    },
    pt: {
      title: '🪷 Marco de 24h concluído · Realimentação suave',
      body: 'Você completou 24h de descanso digestivo. Retome com caldo morno, proteínas e fibras, sem forçar.',
    },
    it: {
      title: '🪷 Traguardo 24h raggiunto · Ripresa dolce',
      body: 'Hai completato 24h di riposo digestivo. Riparti con brodo caldo, proteine e fibre senza forzare oltre.',
    },
    ru: {
      title: '🪷 Рубеж 24 ч достигнут · Мягкий выход',
      body: 'Вы завершили суточный отдых. Начните с тёплого бульона, белка и клетчатки — без перегрузки.',
    },
    ar: {
      title: '🪷 اكتمال 24 ساعة · عودة لطيفة للأكل',
      body: 'أنهيت 24 ساعة من الراحة الهضمية. ابدأ بمرق دافئ وبروتين وألياف دون مبالغة أو إجهاد.',
    },
    hi: {
      title: '🪷 24 घंटे पूर्ण · सौम्य रीफ़ीड का समय',
      body: 'आपने 24 घंटे का पूर्ण विश्राम पूरा किया। गुनगुने सूप, प्रोटीन व फ़ाइबर से धीरे शुरुआत करें और ज़्यादा ज़ोर न दें।',
    },
    th: {
      title: '🪷 ครบ 24 ชม. · ได้เวลาทานมื้อแรกอย่างอ่อนโยน',
      body: 'พักระบบย่อยครบ 24 ชม. แล้ว เริ่มด้วยซุปอุ่น โปรตีน และผัก ไม่ควรฝืนอดต่อจนเกินพอดี',
    },
    vi: {
      title: '🪷 Hoàn thành 24 giờ · Ăn lại nhẹ nhàng',
      body: 'Bạn đã nghỉ ngơi tiêu hoá đủ 24h. Hãy mở đầu bằng nước dùng ấm, đạm và chất xơ, đừng cố ép thêm.',
    },
    id: {
      title: '🪷 Reset 24 Jam Tercapai · Santap Lembut',
      body: 'Istirahat pencernaan 24 jam selesai. Awali dengan kaldu hangat, protein, dan serat tanpa memaksakan diri.',
    },
  };

  if (hours === 12) return copy12[lang];
  if (hours === 16) return copy16[lang];
  if (hours === 20) return copy20[lang];
  return copy24[lang];
}

export interface DailyReminderBodyInput {
  language: string;
  isInGracePeriod: boolean;
  dailyStars: number;
  currentStreak: number;
  nextTaskTitle?: string;
}

/**
 * Builds 15-language localized notification body copy across all 5 daily reminder states.
 */
export function buildDailyReminderBody(input: DailyReminderBodyInput): string {
  const lang = getLangKey(input.language);
  const safeStars =
    typeof input.dailyStars === 'number' && Number.isFinite(input.dailyStars) && input.dailyStars > 0
      ? Math.floor(input.dailyStars)
      : 0;
  const safeStreak =
    typeof input.currentStreak === 'number' && Number.isFinite(input.currentStreak) && input.currentStreak > 0
      ? Math.floor(input.currentStreak)
      : 0;
  const cleanNextTask = typeof input.nextTaskTitle === 'string' ? input.nextTaskTitle.trim() : '';

  if (input.isInGracePeriod) {
    const graceCopy: Record<SmartNotifLang, string> = {
      'zh-Hant': '今天過午不食完成了嗎？火苗已冰凍！趕快打卡，擊碎冰凍火苗！',
      zh: '今天过午不食完成了吗？火苗已冰冻！赶快打卡，击碎冰冻火苗！',
      es: '¿Completaste el ayuno de hoy? ¡La llama está congelada! ¡Regístrate ahora para romper el hielo!',
      en: 'Did you complete your fasting today? Flame is frozen! Check in now to break the ice!',
      ja: '今日の断食は完了しましたか？炎が凍結中です！今すぐ記録して氷を砕きましょう！',
      ko: '오늘 단식을 완료하셨나요? 불꽃이 얼어붙었어요! 지금 체크인해 얼음을 깨세요!',
      fr: 'Avez-vous terminé votre jeûne aujourd’hui ? La flamme est gelée ! Validez vite !',
      de: 'Fasten heute geschafft? Deine Flamme ist vereist! Jetzt einchecken und das Eis brechen!',
      pt: 'Concluiu seu jejum hoje? A chama congelou! Faça o check-in agora para quebrar o gelo!',
      it: 'Hai completato il digiuno oggi? La fiamma è ghiacciata! Registrati ora per scioglierla!',
      ru: 'Завершили сегодняшний пост? Пламя замёрзло! Отметьтесь сейчас, чтобы растопить лёд!',
      ar: 'هل أنهيت صيام اليوم؟ الشعلة متجمّدة! سجّل الآن لكسر الجليد!',
      hi: 'क्या आज का उपवास पूरा हुआ? लौ जम गई है! बर्फ तोड़ने के लिए अभी चेक-इन करें!',
      th: 'วันนี้ทำภารกิจงดอาหารครบหรือยัง? เปลวไฟกำลังแช่แข็ง! เช็กอินเลยเพื่อละลายน้ำแข็ง!',
      vi: 'Bạn đã hoàn thành nhịn ăn hôm nay chưa? Ngọn lửa đang đóng băng! Điểm danh ngay nhé!',
      id: 'Sudah selesaikan puasa hari ini? Api sedang membeku! Check-in sekarang untuk mencairkannya!',
    };
    return graceCopy[lang];
  }

  if (safeStars >= 5) {
    const fiveStarCopy: Record<SmartNotifLang, string> = {
      'zh-Hant': `今天已滿星，連續${safeStreak}天。睡前看一眼週總結，保持節奏。`,
      zh: `今天已满星，连续${safeStreak}天。睡前看一眼周总结，保持节奏。`,
      es: `Hoy ya tienes 5 estrellas. Revisa tu resumen semanal y mantén el ritmo.`,
      en: `Today is already 5-star. Review your weekly summary and keep the rhythm.`,
      ja: `本日は満点達成（連続${safeStreak}日）。就寝前に週間まとめを確認してリズムを保ちましょう。`,
      ko: `오늘 5성 달성! (${safeStreak}일 연속) 자기 전 주간 요약을 확인하며 리듬을 이어가세요.`,
      fr: `5 étoiles atteintes aujourd’hui (${safeStreak} j). Consultez le bilan hebdo avant de dormir.`,
      de: `Heute bereits 5 Sterne (${safeStreak} Tage)! Sieh dir den Wochenrückblick an und bleib dran.`,
      pt: `Você já alcançou 5 estrelas hoje (${safeStreak} d). Veja o resumo semanal e mantenha o ritmo.`,
      it: `Oggi hai già 5 stelle (${safeStreak} gg). Dai un’occhiata al riepilogo settimanale prima di dormire.`,
      ru: `Сегодня уже 5 звёзд (${safeStreak} дн. подряд). Загляните в итоги недели перед сном.`,
      ar: `أتممت 5 نجوم اليوم (${safeStreak} يوم متتالي). راجع ملخص الأسبوع وحافظ على وتيرتك.`,
      hi: `आज पूरे 5 स्टार हो गए (${safeStreak} दिन लगातार)! सोने से पहले साप्ताहिक सारांश देखें।`,
      th: `วันนี้ครบ 5 ดาวแล้ว (ต่อเนื่อง ${safeStreak} วัน) ดูสรุปรายสัปดาห์ก่อนนอนเพื่อรักษาจังหวะ`,
      vi: `Hôm nay đã đạt 5 sao (liên tiếp ${safeStreak} ngày). Hãy xem tổng kết tuần trước khi ngủ.`,
      id: `Hari ini sudah 5 bintang (rekor ${safeStreak} hari). Cek ringkasan mingguan dan jaga ritmemu.`,
    };
    return fiveStarCopy[lang];
  }

  if (safeStars > 0 && cleanNextTask) {
    const nextTaskCopy: Record<SmartNotifLang, string> = {
      'zh-Hant': `今日${safeStars}星，還差「${cleanNextTask}」就更穩了。`,
      zh: `今日${safeStars}星，还差「${cleanNextTask}」就更稳了。`,
      es: `Hoy tienes ${safeStars} estrellas. Completa: ${cleanNextTask}.`,
      en: `You have ${safeStars} stars today. Next: ${cleanNextTask}.`,
      ja: `本日は${safeStars}つ星です。次は「${cleanNextTask}」を完了しましょう。`,
      ko: `오늘 ${safeStars}성 달성! 다음 목표: 「${cleanNextTask}」.`,
      fr: `Vous avez ${safeStars} étoiles aujourd’hui. À suivre : ${cleanNextTask}.`,
      de: `Heute ${safeStars} Sterne erreicht. Als Nächstes: ${cleanNextTask}.`,
      pt: `Você tem ${safeStars} estrelas hoje. Próximo passo: ${cleanNextTask}.`,
      it: `Hai ${safeStars} stelle oggi. Prossimo passo: ${cleanNextTask}.`,
      ru: `У вас ${safeStars} зв. за сегодня. Далее: ${cleanNextTask}.`,
      ar: `لديك ${safeStars} نجوم اليوم. الخطوة التالية: ${cleanNextTask}.`,
      hi: `आज आपके ${safeStars} स्टार हैं। अगला लक्ष्य: ${cleanNextTask}.`,
      th: `วันนี้คุณมี ${safeStars} ดาวแล้ว ถัดไป: ${cleanNextTask}`,
      vi: `Hôm nay bạn có ${safeStars} sao. Tiếp theo: ${cleanNextTask}.`,
      id: `Kamu punya ${safeStars} bintang hari ini. Berikutnya: ${cleanNextTask}.`,
    };
    return nextTaskCopy[lang];
  }

  if (safeStreak >= 6) {
    const streak6Copy: Record<SmartNotifLang, string> = {
      'zh-Hant': `連續${safeStreak}天了，今天補上主線打卡，不要讓節奏斷掉。`,
      zh: `连续${safeStreak}天了，今天补上主线打卡，不要让节奏断掉。`,
      es: `Llevas ${safeStreak} días. Completa el check-in principal.`,
      en: `${safeStreak}-day streak. Complete the main check-in today.`,
      ja: `連続${safeStreak}日達成中。今日のメイン記録を済ませて連続記録を繋ぎましょう。`,
      ko: `${safeStreak}일 연속 기록 중입니다. 오늘 메인 체크인을 완료해 흐름을 이어가세요.`,
      fr: `Série de ${safeStreak} jours ! Validez votre bilan principal aujourd’hui.`,
      de: `${safeStreak}-Tage-Serie aktiv! Schließe heute noch den Haupt-Check-in ab.`,
      pt: `Sequência de ${safeStreak} dias! Conclua o check-in principal hoje.`,
      it: `Serie di ${safeStreak} giorni! Completa il check-in principale oggi.`,
      ru: `Серия ${safeStreak} дн. подряд! Не забудьте основную отметку за сегодня.`,
      ar: `سلسلة ${safeStreak} أيام متتالية! أكمل التسجيل الرئيسي اليوم للحفاظ عليها.`,
      hi: `${safeStreak} दिनों की स्ट्रीक जारी है! लय बनाए रखने के लिए आज का मुख्य चेक-इन पूरा करें।`,
      th: `ทำต่อเนื่อง ${safeStreak} วันแล้ว! เช็กอินหลักวันนี้เพื่อรักษาจังหวะไว้`,
      vi: `Chuỗi ${safeStreak} ngày liên tiếp! Hãy hoàn thành điểm danh chính hôm nay nhé.`,
      id: `Rekor ${safeStreak} hari beruntun! Selesaikan check-in utama hari ini agar ritme tetap terjaga.`,
    };
    return streak6Copy[lang];
  }

  const normalCopy: Record<SmartNotifLang, string> = {
    'zh-Hant': '今天過午不食完成了嗎？先完成主線打卡，再補一個小目標。',
    zh: '今天过午不食完成了吗？先完成主线打卡，再补一个小目标。',
    es: '¿Completaste el ayuno de hoy? ¡Regístrate ahora!',
    en: 'Did you complete your fasting today? Check in now!',
    ja: '今日の断食は完了しましたか？まずはメインの記録から始めましょう！',
    ko: '오늘 단식을 완료하셨나요? 지금 메인 체크인을 진행해 보세요!',
    fr: 'Avez-vous terminé votre jeûne aujourd’hui ? Validez votre bilan !',
    de: 'Hast du dein Fasten heute abgeschlossen? Checke jetzt ein!',
    pt: 'Concluiu seu jejum hoje? Faça seu check-in agora!',
    it: 'Hai completato il digiuno oggi? Registrati subito!',
    ru: 'Завершили сегодняшний пост? Сделайте отметку прямо сейчас!',
    ar: 'هل أكملت صيامك اليوم؟ سجّل الآن!',
    hi: 'क्या आपने आज का उपवास पूरा किया? अभी चेक-इन करें!',
    th: 'วันนี้คุณงดอาหารสำเร็จหรือยัง? เช็กอินเลยตอนนี้!',
    vi: 'Hôm nay bạn đã hoàn thành nhịn ăn chưa? Hãy điểm danh ngay nhé!',
    id: 'Sudah selesaikan puasa hari ini? Yuk check-in sekarang!',
  };
  return normalCopy[lang];
}
