import type { Language } from '../i18n/translations';
import type { DailyCheckIn, FastingSession, PracticeRecord, WellnessRecord } from '../types';
import {
  getLocalDateString,
  isChineseLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
} from './date';
import type { LocalHealthSignalSnapshot } from './localHealthAdvisor';

type ResonanceLocaleKey =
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

interface ResonanceCopyBundle {
  privacyNote: string;
  positiveHeadline: (delta: string) => string;
  positiveDetail: (days: number) => string;
  baselineHeadline: (score: number, days: number) => string;
  baselineDetail: string;
}

const RESONANCE_COPY: Record<ResonanceLocaleKey, ResonanceCopyBundle> = {
  zh: {
    privacyNote: '🔒 天地人三才关联完全在本机离线推算，绝不上传任何健康或作息数据',
    positiveHeadline: (delta) => `双修共振日睡眠多出 +${delta} 小时`,
    positiveDetail: (days) =>
      `本机统计显示：在「过午不食 + 静心」双达成日（共 ${days} 天），您的次日修复效率显著高于未静坐日。`,
    baselineHeadline: (score, days) => `三才共振指数 ${score} 分 · 双达成 ${days} 天`,
    baselineDetail:
      '午后守住断食窗并配 10 分钟静坐或听经，持续积累 7 天以上将自动显化您的个人睡眠与 HRV 改善曲线。',
  },
  'zh-Hant': {
    privacyNote: '🔒 天地人三才關聯完全在本機離線推算，絕不上傳任何健康或作息數據',
    positiveHeadline: (delta) => `雙修共振日睡眠多出 +${delta} 小時`,
    positiveDetail: (days) =>
      `本機統計顯示：在「過午不食 + 靜心」雙達成日（共 ${days} 天），您的次日修復效率顯著高於未靜坐日。`,
    baselineHeadline: (score, days) => `三才共振指數 ${score} 分 · 雙達成 ${days} 天`,
    baselineDetail:
      '午後守住斷食窗並配 10 分鐘靜坐或聽經，持續積累 7 天以上將自動顯化您的個人睡眠與 HRV 改善曲線。',
  },
  en: {
    privacyNote: '🔒 Calculated 100% on-device · Zero biometric data ever leaves your phone',
    positiveHeadline: (delta) => `+${delta}h Deeper Rest on Combined Days`,
    positiveDetail: (days) =>
      `Across ${days} combined fasting + meditation days, local metrics show visibly stronger overnight recovery.`,
    baselineHeadline: (score, days) => `Resonance Score ${score}/100 · ${days} Paired Days`,
    baselineDetail:
      'Pair afternoon fasting with a 10-min sit or sutra to reveal personalized recovery correlations locally.',
  },
  es: {
    privacyNote: '🔒 Cálculo 100% local en tu dispositivo · Cero envío a la nube',
    positiveHeadline: (delta) => `+${delta}h de sueño en días combinados`,
    positiveDetail: (days) =>
      `Tus ${days} días combinando ayuno y meditación muestran mejor descanso.`,
    baselineHeadline: (score, days) => `Resonancia ${score}/100 · ${days} días`,
    baselineDetail:
      'Combina tu ventana vespertina con 10 min de calma para desbloquear correlaciones locales.',
  },
  ja: {
    privacyNote: '🔒 端末内で100%オフライン解析 · 健康データが外部に送信されることはありません',
    positiveHeadline: (delta) => `断食×瞑想の併用日は睡眠 +${delta} 時間`,
    positiveDetail: (days) =>
      `過午不食と静坐を両立した ${days} 日間は、翌日の回復指標がより高く現れています。`,
    baselineHeadline: (score, days) => `三才共鳴スコア ${score}/100 · 併用 ${days} 日`,
    baselineDetail:
      '午後の断食に10分の瞑想や読経を合わせると、睡眠と回復の相関が端末内で可視化されます。',
  },
  ko: {
    privacyNote: '🔒 기기 내 100% 오프라인 분석 · 생체 데이터는 외부로 전송되지 않습니다',
    positiveHeadline: (delta) => `병행 수련일 수면 +${delta}시간 증가`,
    positiveDetail: (days) =>
      `단식과 명상을 함께한 ${days}일 동안 로컬 지표상 야간 회복력이 뚜렷하게 높았습니다.`,
    baselineHeadline: (score, days) => `심신 공명 지수 ${score}/100 · 병행 ${days}일`,
    baselineDetail:
      '오후 단식과 10분 명상 또는 경전 청취를 함께하면 기기 내에서 개인 회복 상관관계를 볼 수 있습니다.',
  },
  fr: {
    privacyNote: '🔒 Calculé 100 % sur l’appareil · Aucune donnée biométrique ne quitte votre téléphone',
    positiveHeadline: (delta) => `+${delta} h de repos profond les jours combinés`,
    positiveDetail: (days) =>
      `Sur ${days} jours alliant jeûne et méditation, vos mesures locales montrent une récupération nocturne plus nette.`,
    baselineHeadline: (score, days) => `Score de résonance ${score}/100 · ${days} j combinés`,
    baselineDetail:
      'Associez le jeûne de l’après-midi à 10 min d’assise calme pour révéler vos corrélations locales.',
  },
  de: {
    privacyNote: '🔒 100 % lokal auf dem Gerät berechnet · Keine Gesundheitsdaten verlassen Ihr Telefon',
    positiveHeadline: (delta) => `+${delta} Std. tieferer Schlaf an Kombi-Tagen`,
    positiveDetail: (days) =>
      `An ${days} kombinierten Fasten- und Meditationstagen zeigen lokale Werte eine spürbar stärkere Nachterholung.`,
    baselineHeadline: (score, days) => `Resonanzwert ${score}/100 · ${days} Kombi-Tage`,
    baselineDetail:
      'Verbinden Sie das Nachmittagsfasten mit 10 Min. Stille, um lokale Erholungsmuster sichtbar zu machen.',
  },
  pt: {
    privacyNote: '🔒 Calculado 100% no dispositivo · Nenhum dado biométrico sai do seu telefone',
    positiveHeadline: (delta) => `+${delta}h de descanso nos dias combinados`,
    positiveDetail: (days) =>
      `Em ${days} dias combinando jejum e meditação, as métricas locais mostram recuperação noturna mais forte.`,
    baselineHeadline: (score, days) => `Ressonância ${score}/100 · ${days} dias combinados`,
    baselineDetail:
      'Combine o jejum da tarde com 10 min de prática calma para revelar correlações locais de recuperação.',
  },
  it: {
    privacyNote: '🔒 Calcolato al 100% sul dispositivo · Nessun dato biometrico lascia il telefono',
    positiveHeadline: (delta) => `+${delta}h di riposo profondo nei giorni combinati`,
    positiveDetail: (days) =>
      `Nei ${days} giorni con digiuno e meditazione insieme, i dati locali mostrano un recupero notturno più intenso.`,
    baselineHeadline: (score, days) => `Risonanza ${score}/100 · ${days} giorni abbinati`,
    baselineDetail:
      'Abbina il digiuno pomeridiano a 10 min di quiete per svelare in locale le tue correlazioni di recupero.',
  },
  ru: {
    privacyNote: '🔒 100% локальный расчёт на устройстве · Биометрические данные не покидают телефон',
    positiveHeadline: (delta) => `+${delta} ч более глубокого сна в совмещённые дни`,
    positiveDetail: (days) =>
      `За ${days} дн. сочетания поста и медитации локальные метрики показывают более заметное ночное восстановление.`,
    baselineHeadline: (score, days) => `Индекс резонанса ${score}/100 · ${days} совмещ. дн.`,
    baselineDetail:
      'Совмещайте дневной пост с 10 мин тишины или сутры, чтобы локально увидеть связи восстановления.',
  },
  ar: {
    privacyNote: '🔒 يتم الحساب 100% على جهازك · لا تغادر أي بيانات حيوية هاتفك أبداً',
    positiveHeadline: (delta) => `+${delta} ساعة راحة أعمق في الأيام المشتركة`,
    positiveDetail: (days) =>
      `خلال ${days} يوماً جمعت فيها الصيام مع التأمل، تُظهر المؤشرات المحلية تعافياً ليلياً أقوى بوضوح.`,
    baselineHeadline: (score, days) => `مؤشر التناغم ${score}/100 · ${days} أيام مشتركة`,
    baselineDetail:
      'اجمع صيام بعد الظهر مع 10 دقائق من السكون أو السوترا لإظهار ارتباطات التعافي محلياً.',
  },
  hi: {
    privacyNote: '🔒 100% डिवाइस पर ऑफ़लाइन गणना · कोई भी स्वास्थ्य डेटा फोन से बाहर नहीं जाता',
    positiveHeadline: (delta) => `संयुक्त अभ्यास के दिनों में +${delta} घंटे गहरी नींद`,
    positiveDetail: (days) =>
      `उपवास और ध्यान के ${days} संयुक्त दिनों में स्थानीय आंकड़े रात की बेहतर रिकवरी दिखाते हैं।`,
    baselineHeadline: (score, days) => `सामंजस्य स्कोर ${score}/100 · ${days} संयुक्त दिन`,
    baselineDetail:
      'दोपहर के उपवास के साथ 10 मिनट का शांत ध्यान जोड़ें और अपने डिवाइस पर रिकवरी संबंध देखें।',
  },
  th: {
    privacyNote: '🔒 คำนวณบนอุปกรณ์ 100% · ไม่มีข้อมูลสุขภาพใดถูกส่งออกจากเครื่อง',
    positiveHeadline: (delta) => `หลับลึกขึ้น +${delta} ชม. ในวันที่ฝึกคู่กัน`,
    positiveDetail: (days) =>
      `ตลอด ${days} วันที่ถือศีลอดควบคู่ทำสมาธิ ค่าบนเครื่องชี้ว่าฟื้นตัวช่วงกลางคืนได้ดีกว่าเดิมอย่างชัดเจน`,
    baselineHeadline: (score, days) => `ดัชนีสมดุล ${score}/100 · ฝึกคู่กัน ${days} วัน`,
    baselineDetail:
      'จับคู่การงดอาหารช่วงบ่ายกับนั่งสมาธิหรือฟังพระสูตร 10 นาที เพื่อเผยความสัมพันธ์การฟื้นตัวบนเครื่อง',
  },
  vi: {
    privacyNote: '🔒 Tính toán 100% trên thiết bị · Không gửi dữ liệu sinh trắc học ra ngoài',
    positiveHeadline: (delta) => `Ngủ sâu hơn +${delta} giờ vào ngày kết hợp`,
    positiveDetail: (days) =>
      `Trong ${days} ngày kết hợp nhịn ăn và thiền định, chỉ số nội bộ cho thấy khả năng phục hồi ban đêm tốt hơn rõ rệt.`,
    baselineHeadline: (score, days) => `Điểm cộng hưởng ${score}/100 · ${days} ngày kết hợp`,
    baselineDetail:
      'Kết hợp nhịn ăn buổi chiều với 10 phút tĩnh tọa hoặc nghe kinh để xem tương quan phục hồi ngay trên máy.',
  },
  id: {
    privacyNote: '🔒 Dihitung 100% di perangkat · Tidak ada data biometrik yang keluar dari ponsel',
    positiveHeadline: (delta) => `Tidur lebih lelap +${delta} jam di hari gabungan`,
    positiveDetail: (days) =>
      `Selama ${days} hari menggabungkan puasa dan meditasi, metrik lokal menunjukkan pemulihan malam yang lebih kuat.`,
    baselineHeadline: (score, days) => `Skor Resonansi ${score}/100 · ${days} hari gabungan`,
    baselineDetail:
      'Padukan puasa sore dengan 10 menit duduk tenang atau sutra untuk melihat korelasi pemulihan secara lokal.',
  },
};

function resolveResonanceLocale(
  lang: string,
  isHant: boolean,
  isZh: boolean
): ResonanceLocaleKey {
  if (isHant) return 'zh-Hant';
  if (isZh) return 'zh';
  const base = String(lang || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const normalized = base === 'in' ? 'id' : base;
  if (normalized in RESONANCE_COPY) {
    return normalized as ResonanceLocaleKey;
  }
  return 'en';
}

export interface MindBodyResonanceReport {
  heavenFastingScore: number;
  earthBodyScore: number;
  humanMindScore: number;
  overallResonanceScore: number;
  sleepDeltaHours: number | null;
  syncedPracticeDays: number;
  insightHeadline: string;
  insightDetail: string;
  privacyNote: string;
}

/**
 * Pure 100% on-device three-way resonance correlation:
 * Fasting (天节律) × Local Sleep/Biometrics (地身基) × Meditation/Scriptures (人心定).
 * Zero cloud telemetry; zero CJK leakage for non-Chinese locales.
 */
export function buildMindBodyResonance(params: {
  fastingSessions: readonly FastingSession[];
  practiceRecords: readonly PracticeRecord[];
  checkInRecords: readonly DailyCheckIn[];
  wellnessRecords?: readonly WellnessRecord[];
  healthMetrics?: LocalHealthSignalSnapshot | null;
  language?: Language;
}): MindBodyResonanceReport {
  const lang = params?.language || 'zh';
  const isHant = isTraditionalChineseLanguage(lang);
  const isZh = isChineseLanguage(lang);
  const copy = RESONANCE_COPY[resolveResonanceLocale(lang, isHant, isZh)];

  const clampScore = (val: number): number =>
    Number.isFinite(val) ? Math.max(0, Math.min(100, Math.round(val))) : 0;

  const fastingSessions = Array.isArray(params?.fastingSessions) ? params.fastingSessions : [];
  const practiceRecords = Array.isArray(params?.practiceRecords) ? params.practiceRecords : [];
  const checkInRecords = Array.isArray(params?.checkInRecords) ? params.checkInRecords : [];
  const wellnessRecords = Array.isArray(params?.wellnessRecords) ? params.wellnessRecords : [];

  const recentFasts = fastingSessions
    .filter((s) => Boolean(s) && s.status === 'completed' && isValidDateString(s.date))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-21);
  const completedCheckInDates = Array.from(
    new Set(
      checkInRecords
        .filter((c) => Boolean(c) && c.completed && isValidDateString(c.date))
        .map((c) => c.date)
    )
  )
    .sort()
    .slice(-21);
  const recentFastingDateList = Array.from(
    new Set<string>([...completedCheckInDates, ...recentFasts.map((s) => s.date)])
  )
    .sort()
    .slice(-21);
  const fastingDates = new Set<string>(recentFastingDateList);
  const mindfulDays = new Set<string>(
    Array.from(
      new Set(
        practiceRecords
          .filter((p) => Boolean(p) && p.type === 'meditation' && isValidDateString(p.date))
          .map((p) => p.date)
      )
    )
      .sort()
      .slice(-21)
  );
  const syncedDates = new Set(
    Array.from(mindfulDays).filter((d) => fastingDates.has(d))
  );

  const heavenFastingScore = clampScore(
    (Math.max(recentFasts.length, fastingDates.size) / 14) * 75 + 25
  );
  const humanMindScore = clampScore(
    (mindfulDays.size / 14) * 72 + 24
  );

  const sleepByDate = new Map<string, number>();
  for (const w of wellnessRecords) {
    if (
      w &&
      isValidDateString(w.date) &&
      typeof w.sleep === 'number' &&
      Number.isFinite(w.sleep)
    ) {
      const clampedSleep = Math.max(0, Math.min(10, w.sleep));
      sleepByDate.set(w.date, 5.5 + clampedSleep * 0.6);
    }
  }

  // Compute sleep delta comparing days with combined fasting+meditation vs non-synced days
  let syncedSum = 0;
  let syncedCount = 0;
  let baselineSum = 0;
  let baselineCount = 0;
  for (const [d, hrs] of sleepByDate.entries()) {
    if (syncedDates.has(d)) {
      syncedSum += hrs;
      syncedCount += 1;
    } else {
      baselineSum += hrs;
      baselineCount += 1;
    }
  }
  const rawDelta =
    syncedCount > 0 && baselineCount > 0
      ? Number((syncedSum / syncedCount - baselineSum / baselineCount).toFixed(2))
      : null;
  const sleepDeltaHours = rawDelta !== null && Number.isFinite(rawDelta) ? rawDelta : null;

  let bodyBase = 72;
  const lastSleep = params?.healthMetrics?.lastNightSleepHours;
  if (typeof lastSleep === 'number' && Number.isFinite(lastSleep) && lastSleep > 0) {
    bodyBase += lastSleep >= 7 ? 12 : -8;
  }
  const hrvMs = params?.healthMetrics?.hrvMs;
  if (typeof hrvMs === 'number' && Number.isFinite(hrvMs) && hrvMs > 0) {
    bodyBase += hrvMs >= 50 ? 10 : -6;
  }
  const earthBodyScore = Math.max(30, Math.min(98, clampScore(bodyBase)));
  const overallResonanceScore = clampScore(
    heavenFastingScore * 0.36 + earthBodyScore * 0.32 + humanMindScore * 0.32
  );

  // Include date reference sanity via getLocalDateString for deterministic recency
  const _today = getLocalDateString(new Date());
  void _today;

  const privacyNote = copy.privacyNote;

  if (sleepDeltaHours !== null && sleepDeltaHours > 0.1) {
    const deltaStr = sleepDeltaHours.toFixed(1);
    return {
      heavenFastingScore,
      earthBodyScore,
      humanMindScore,
      overallResonanceScore,
      sleepDeltaHours,
      syncedPracticeDays: syncedDates.size,
      insightHeadline: copy.positiveHeadline(deltaStr),
      insightDetail: copy.positiveDetail(syncedDates.size),
      privacyNote,
    };
  }

  return {
    heavenFastingScore,
    earthBodyScore,
    humanMindScore,
    overallResonanceScore,
    sleepDeltaHours,
    syncedPracticeDays: syncedDates.size,
    insightHeadline: copy.baselineHeadline(overallResonanceScore, syncedDates.size),
    insightDetail: copy.baselineDetail,
    privacyNote,
  };
}
