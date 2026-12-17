import type { Language } from '../i18n/translations';
import type {
  CravingEvent,
  DailyCheckIn,
  FastingSession,
  PracticeRecord,
} from '../types';
import {
  addLocalDays,
  getLocalDateString,
  isChineseLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
} from './date';
import { getMeditationModeMeta, type MeditationModeId } from './meditationModes';
import { getScriptureMeta, getScriptureShortLabel, type ScriptureId } from './meditationScriptures';
import type { StillMindState } from './stillMindChallenge';

const safePosInt = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

type WeeklyInsightLocaleKey =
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

interface WeeklyInsightCopyBundle {
  modeTitles: Record<MeditationModeId, string>;
  fallbackModeLabel: string;
  fallbackScriptureLabel: string;
  comparisonHeadline: (medRatePct: number, deltaPct: number) => string;
  defaultHeadline: (fastDays: number, medMinutes: number) => string;
  meditationBody: (
    sessions: number,
    minutes: number,
    modeLabel: string,
    scriptureLabel: string,
    mindResets: number,
    cravings: number
  ) => string;
  nonMeditationBody: (fastDays: number, cravings: number) => string;
}

const WEEKLY_INSIGHT_COPY: Record<WeeklyInsightLocaleKey, WeeklyInsightCopyBundle> = {
  zh: {
    modeTitles: {
      standard: '常规静心打坐',
      vitality_transmutation: '炼精化气 · 引导打坐',
      ear_organ_perfect: '耳根圆通 · 楞严观音打坐',
      cantongqi_alchemy: '参同契 · 顺时火候打坐',
    },
    fallbackModeLabel: '常规双盘静坐',
    fallbackScriptureLabel: '无声观息',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `打坐日的过午不食完成率高达 ${medRatePct}%（比非打坐日高 +${deltaPct}%）`,
    defaultHeadline: (fastDays, medMinutes) =>
      `本周完成过午不食 ${fastDays} 天 · 禅修 ${medMinutes} 分钟`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, _cravings) =>
      `本周共打坐 ${sessions} 次合计 ${minutes} 分钟，常修功法为「${modeLabel}」，伴随「${scriptureLabel}」。以定心代妄念共念佛/转念 ${mindResets} 次，每次先定心 10 分钟，晚间食欲冲动显著回落。`,
    nonMeditationBody: (fastDays, cravings) =>
      `本周已完成 ${fastDays} 天过午不食，成功化解嘴馋冲动 ${cravings} 次。下周建议每日午后搭配 10–15 分钟双盘打坐或《南无阿弥陀佛》静听，可稳固自律心流。`,
  },
  'zh-Hant': {
    modeTitles: {
      standard: '常規靜心打坐',
      vitality_transmutation: '煉精化氣 · 引導打坐',
      ear_organ_perfect: '耳根圓通 · 楞嚴觀音打坐',
      cantongqi_alchemy: '參同契 · 順時火候打坐',
    },
    fallbackModeLabel: '常規雙盤靜坐',
    fallbackScriptureLabel: '無聲觀息',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `打坐日的過午不食完成率高達 ${medRatePct}%（比非打坐日高 +${deltaPct}%）`,
    defaultHeadline: (fastDays, medMinutes) =>
      `本週完成過午不食 ${fastDays} 天 · 禪修 ${medMinutes} 分鐘`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, _cravings) =>
      `本週共打坐 ${sessions} 次合計 ${minutes} 分鐘，常修功法為「${modeLabel}」，伴隨「${scriptureLabel}」。以定心代妄念共念佛/轉念 ${mindResets} 次，每次先定心 10 分鐘，晚間食慾衝動顯著回落。`,
    nonMeditationBody: (fastDays, cravings) =>
      `本週已完成 ${fastDays} 天過午不食，成功化解嘴饞衝動 ${cravings} 次。下週建議每日午後搭配 10–15 分鐘雙盤打坐或《南無阿彌陀佛》靜聽，可穩固自律心流。`,
  },
  en: {
    modeTitles: {
      standard: 'Classic Silent Meditation',
      vitality_transmutation: 'Vitality Reset Meditation',
      ear_organ_perfect: 'Ear-Organ Awareness (Śūraṅgama)',
      cantongqi_alchemy: 'Cantongqi · Shichen Meditation',
    },
    fallbackModeLabel: 'Classic Sit',
    fallbackScriptureLabel: 'Silent Breath',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct}% fasting completion on meditation days (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} fasting days · ${medMinutes}m meditation this week`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `Logged ${sessions} sits (${minutes} min) anchored with ${modeLabel} & ${scriptureLabel}. Logged ${mindResets} mind-anchor resets and surfed ${cravings} cravings cleanly.`,
    nonMeditationBody: (fastDays, cravings) =>
      `Completed ${fastDays} fasting days and surfed ${cravings} late cravings. Pairing a calm 10-minute sit on tough evenings measurably boosts fasting consistency.`,
  },
  es: {
    modeTitles: {
      standard: 'Meditación Clásica',
      vitality_transmutation: 'Meditación Vital Matinal',
      ear_organ_perfect: 'Conciencia Auditiva (Śūraṅgama)',
      cantongqi_alchemy: 'Cantongqi · Meditación Horaria',
    },
    fallbackModeLabel: 'Meditación Clásica',
    fallbackScriptureLabel: 'Silencio Puro',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct}% éxito de ayuno en días de meditación (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} días de ayuno · ${medMinutes} min de calma esta semana`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, _mindResets, cravings) =>
      `${sessions} sesiones (${minutes} min) con ${modeLabel} y ${scriptureLabel}. La quietud mental redujo impulsos nocturnos (${cravings} respiro consciente).`,
    nonMeditationBody: (fastDays, cravings) =>
      `Completaste ${fastDays} días de ayuno y superaste ${cravings} antojos. Añade 10 min de respiración tranquila para potenciar tu constancia.`,
  },
  ja: {
    modeTitles: {
      standard: '通常のもく想・静坐',
      vitality_transmutation: '養生・呼吸の誘導瞑想',
      ear_organ_perfect: '耳根円通の観音瞑想',
      cantongqi_alchemy: '参同契・十二時辰の瞑想',
    },
    fallbackModeLabel: '通常の静坐瞑想',
    fallbackScriptureLabel: '無音の観息',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `瞑想日の断食達成率は ${medRatePct}%（非瞑想日より +${deltaPct}%）`,
    defaultHeadline: (fastDays, medMinutes) =>
      `今週の断食 ${fastDays} 日 · 瞑想 ${medMinutes} 分`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `今週は「${modeLabel}」と「${scriptureLabel}」で ${sessions} 回・計 ${minutes} 分静坐しました。心のリセット ${mindResets} 回を重ね、夜間の空腹衝動を ${cravings} 回穏やかにやり過ごしました。`,
    nonMeditationBody: (fastDays, cravings) =>
      `今週は ${fastDays} 日の断食を達成し、空腹の波を ${cravings} 回乗り越えました。夕方に10分の静坐を加えるとリズムがさらに安定します。`,
  },
  ko: {
    modeTitles: {
      standard: '기본 고요 좌선 명상',
      vitality_transmutation: '원기 회복 · 유도 명상',
      ear_organ_perfect: '이근원통 · 능엄 관음 명상',
      cantongqi_alchemy: '참동계 · 십이시진 명상',
    },
    fallbackModeLabel: '기본 좌선 명상',
    fallbackScriptureLabel: '무음 호흡 관찰',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `명상일의 단식 성공률 ${medRatePct}% (비명상일 대비 +${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `이번 주 단식 ${fastDays}일 · 명상 ${medMinutes}분`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `${modeLabel} 및 ${scriptureLabel}와 함께 총 ${sessions}회(${minutes}분) 명상을 실천했습니다. 마음 다잡기 ${mindResets}회를 기록하고 야간 식욕 충동 ${cravings}회를 차분히 넘겼습니다.`,
    nonMeditationBody: (fastDays, cravings) =>
      `이번 주 ${fastDays}일 단식을 완료하고 식욕 충동 ${cravings}회를 이겨냈습니다. 저녁에 10분 좌선을 곁들이면 꾸준함이 눈에 띄게 높아집니다.`,
  },
  fr: {
    modeTitles: {
      standard: 'Méditation silencieuse classique',
      vitality_transmutation: 'Méditation vitalité guidée',
      ear_organ_perfect: 'Écoute intérieure (Śūraṅgama)',
      cantongqi_alchemy: 'Cantongqi · Méditation horaire',
    },
    fallbackModeLabel: 'Assise classique',
    fallbackScriptureLabel: 'Souffle silencieux',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct} % de réussite du jeûne les jours de méditation (+${deltaPct} %)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} jours de jeûne · ${medMinutes} min de méditation cette semaine`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `${sessions} séances (${minutes} min) avec ${modeLabel} et ${scriptureLabel}. ${mindResets} recentrages effectués et ${cravings} fringales traversées calmement.`,
    nonMeditationBody: (fastDays, cravings) =>
      `Vous avez accompli ${fastDays} jours de jeûne et surmonté ${cravings} fringales. Ajouter 10 min de méditation le soir renforce nettement votre régularité.`,
  },
  de: {
    modeTitles: {
      standard: 'Klassische Stille Meditation',
      vitality_transmutation: 'Vitalitäts-Fokus Meditation',
      ear_organ_perfect: 'Klang-Achtsamkeit (Śūraṅgama)',
      cantongqi_alchemy: 'Cantongqi · Shichen-Meditation',
    },
    fallbackModeLabel: 'Klassischer Sitz',
    fallbackScriptureLabel: 'Stiller Atem',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct} % Fastenerfolg an Meditationstagen (+${deltaPct} %)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} Fastentage · ${medMinutes} Min. Meditation diese Woche`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `${sessions} Sitzungen (${minutes} Min.) mit ${modeLabel} & ${scriptureLabel}. ${mindResets} Achtsamkeits-Resets erfasst und ${cravings} Gelüste ruhig gemeistert.`,
    nonMeditationBody: (fastDays, cravings) =>
      `${fastDays} Fastentage abgeschlossen und ${cravings} späte Gelüste gemeistert. 10 Min. ruhiges Sitzen am Abend stärkt Ihre Beständigkeit spürbar.`,
  },
  pt: {
    modeTitles: {
      standard: 'Meditação Silenciosa Clássica',
      vitality_transmutation: 'Meditação Vital Matinal',
      ear_organ_perfect: 'Consciência Auditiva (Śūraṅgama)',
      cantongqi_alchemy: 'Cantongqi · Meditação Horária',
    },
    fallbackModeLabel: 'Meditação Clássica',
    fallbackScriptureLabel: 'Respiração Silenciosa',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct}% de sucesso no jejum em dias de meditação (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} dias de jejum · ${medMinutes} min de meditação esta semana`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `${sessions} sessões (${minutes} min) com ${modeLabel} e ${scriptureLabel}. Registou ${mindResets} retornos à atenção plena e superou ${cravings} impulsos com serenidade.`,
    nonMeditationBody: (fastDays, cravings) =>
      `Completou ${fastDays} dias de jejum e superou ${cravings} desejos noturnos. Combinar 10 min de prática calma à tarde fortalece a consistência.`,
  },
  it: {
    modeTitles: {
      standard: 'Meditazione Silenziosa Classica',
      vitality_transmutation: 'Meditazione Vitale Guidata',
      ear_organ_perfect: 'Ascolto Interiore (Śūraṅgama)',
      cantongqi_alchemy: 'Cantongqi · Meditazione Oraria',
    },
    fallbackModeLabel: 'Seduta Classica',
    fallbackScriptureLabel: 'Respiro Silenzioso',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct}% di completamento del digiuno nei giorni di meditazione (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} giorni di digiuno · ${medMinutes} min di meditazione questa settimana`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `${sessions} sessioni (${minutes} min) con ${modeLabel} e ${scriptureLabel}. ${mindResets} richiami di presenza mentale e ${cravings} voglie serali gestite con calma.`,
    nonMeditationBody: (fastDays, cravings) =>
      `Completati ${fastDays} giorni di digiuno e superate ${cravings} voglie tardive. Unire 10 min di quiete alla sera migliora sensibilmente la costanza.`,
  },
  ru: {
    modeTitles: {
      standard: 'Классическая тихая медитация',
      vitality_transmutation: 'Медитация жизненной энергии',
      ear_organ_perfect: 'Осознанность звука (Шурангама)',
      cantongqi_alchemy: 'Цаньтунци · медитация по стражам',
    },
    fallbackModeLabel: 'Классическая сидячая практика',
    fallbackScriptureLabel: 'Тихое дыхание',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct}% выполнения поста в дни медитации (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} дн. поста · ${medMinutes} мин медитации за неделю`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `Проведено ${sessions} сеансов (${minutes} мин) с практикой «${modeLabel}» и «${scriptureLabel}». Зафиксировано ${mindResets} возвратов внимания, спокойно преодолено ${cravings} позывов к еде.`,
    nonMeditationBody: (fastDays, cravings) =>
      `Завершено ${fastDays} дн. поста и преодолено ${cravings} вечерних позывов. 10 минут тихой медитации вечером заметно укрепляют устойчивость ритма.`,
  },
  ar: {
    modeTitles: {
      standard: 'التأمل الصامت الكلاسيكي',
      vitality_transmutation: 'تأمل تجديد الحيوية الموجّه',
      ear_organ_perfect: 'وعي السمع الداخلي (شورانغاما)',
      cantongqi_alchemy: 'تأمل تسانتونغتشي الزمني',
    },
    fallbackModeLabel: 'جلسة تأمل كلاسيكية',
    fallbackScriptureLabel: 'تنفّس صامت',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `نسبة إتمام الصيام ${medRatePct}% في أيام التأمل (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} أيام صيام · ${medMinutes} دقيقة تأمل هذا الأسبوع`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `تم تسجيل ${sessions} جلسات (${minutes} د) مع ${modeLabel} و${scriptureLabel}، مع ${mindResets} وقفات لتركيز الذهن وتجاوز ${cravings} نوبات شهية بهدوء.`,
    nonMeditationBody: (fastDays, cravings) =>
      `أتممت ${fastDays} أيام صيام وتجاوزت ${cravings} نوبات جوع متأخرة. إضافة 10 دقائق من السكون مساءً يعزز ثباتك بوضوح.`,
  },
  hi: {
    modeTitles: {
      standard: 'पारंपरिक मौन ध्यान',
      vitality_transmutation: 'ऊर्जा संतुलन · निर्देशित ध्यान',
      ear_organ_perfect: 'श्रवण सजगता ध्यान (शूरंगम)',
      cantongqi_alchemy: 'त्सांतोंगछी · प्रहर ध्यान',
    },
    fallbackModeLabel: 'पारंपरिक आसन ध्यान',
    fallbackScriptureLabel: 'मौन श्वास साधना',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `ध्यान वाले दिनों में उपवास सफलता ${medRatePct}% (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `इस सप्ताह ${fastDays} दिन उपवास · ${medMinutes} मिनट ध्यान`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `${modeLabel} और ${scriptureLabel} के साथ ${sessions} सत्र (${minutes} मि) पूरे किए। ${mindResets} बार मन को स्थिर किया और ${cravings} शाम की क्रेविंग को शांति से संभाला।`,
    nonMeditationBody: (fastDays, cravings) =>
      `${fastDays} दिन उपवास पूरे किए और ${cravings} देर शाम की क्रेविंग को संभाला। शाम को 10 मिनट का शांत ध्यान नियमितता को काफ़ी बढ़ाता है।`,
  },
  th: {
    modeTitles: {
      standard: 'นั่งสมาธิความสงบแบบดั้งเดิม',
      vitality_transmutation: 'สมาธิฟื้นฟูพลังชีวิต (นำฝึก)',
      ear_organ_perfect: 'สมาธิฟังเสียงย้อนจิต (ศูรังคมะ)',
      cantongqi_alchemy: 'สมาธิช่านถงชี่ตามยาม 12 ชั่วยาม',
    },
    fallbackModeLabel: 'นั่งสมาธิแบบดั้งเดิม',
    fallbackScriptureLabel: 'ดูลมหายใจไร้เสียง',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `ความสำเร็จงดอาหาร ${medRatePct}% ในวันทำสมาธิ (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `สัปดาห์นี้งดอาหาร ${fastDays} วัน · นั่งสมาธิ ${medMinutes} นาที`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `ทำสมาธิ ${sessions} ครั้ง (${minutes} นาที) ด้วย${modeLabel} คู่กับ${scriptureLabel} ตั้งสติกลับมา ${mindResets} ครั้ง และผ่านความอยากอาหาร ${cravings} ครั้งอย่างสงบ`,
    nonMeditationBody: (fastDays, cravings) =>
      `ทำครบ ${fastDays} วันงดอาหาร และผ่านความอยากช่วงค่ำ ${cravings} ครั้ง ลองเพิ่มสมาธิ 10 นาทีช่วงเย็นเพื่อเสริมความสม่ำเสมอให้มั่นคงขึ้น`,
  },
  vi: {
    modeTitles: {
      standard: 'Thiền tĩnh tâm truyền thống',
      vitality_transmutation: 'Thiền điều tức dưỡng sinh',
      ear_organ_perfect: 'Nhĩ căn viên thông (Lăng Nghiêm)',
      cantongqi_alchemy: 'Tham Đồng Khế · Thiền theo thời thần',
    },
    fallbackModeLabel: 'Tọa thiền truyền thống',
    fallbackScriptureLabel: 'Quán tức vô thanh',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `Hoàn thành nhịn ăn ${medRatePct}% vào ngày có thiền (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} ngày nhịn ăn · ${medMinutes} phút thiền tuần này`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `Đã ghi nhận ${sessions} buổi thiền (${minutes} phút) với ${modeLabel} và ${scriptureLabel}. Thực hiện ${mindResets} lần nhiếp tâm và vượt qua ${cravings} cơn thèm ăn nhẹ nhàng.`,
    nonMeditationBody: (fastDays, cravings) =>
      `Hoàn thành ${fastDays} ngày nhịn ăn và vượt qua ${cravings} cơn thèm ăn tối. Kết hợp 10 phút ngồi tĩnh lặng mỗi chiều giúp duy trì kỷ luật bền vững hơn.`,
  },
  id: {
    modeTitles: {
      standard: 'Meditasi Hening Klasik',
      vitality_transmutation: 'Meditasi Pemulihan Vitalitas',
      ear_organ_perfect: 'Kesadaran Batin (Śūraṅgama)',
      cantongqi_alchemy: 'Cantongqi · Meditasi Shichen',
    },
    fallbackModeLabel: 'Duduk Meditasi Klasik',
    fallbackScriptureLabel: 'Napas Hening',
    comparisonHeadline: (medRatePct, deltaPct) =>
      `${medRatePct}% keberhasilan puasa di hari meditasi (+${deltaPct}%)`,
    defaultHeadline: (fastDays, medMinutes) =>
      `${fastDays} hari puasa · ${medMinutes} mnt meditasi minggu ini`,
    meditationBody: (sessions, minutes, modeLabel, scriptureLabel, mindResets, cravings) =>
      `Mencatat ${sessions} sesi (${minutes} mnt) dengan ${modeLabel} & ${scriptureLabel}. Melakukan ${mindResets} penjangkaran batin dan melewati ${cravings} dorongan makan dengan tenang.`,
    nonMeditationBody: (fastDays, cravings) =>
      `Menyelesaikan ${fastDays} hari puasa dan melewati ${cravings} godaan malam. Menambah 10 menit duduk tenang di sore hari memperkuat konsistensi puasa.`,
  },
};

function resolveWeeklyInsightLocale(
  language: Language | string,
  isHant: boolean,
  isZh: boolean
): WeeklyInsightLocaleKey {
  if (isHant) return 'zh-Hant';
  if (isZh) return 'zh';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const normalized = base === 'in' ? 'id' : base;
  if (normalized in WEEKLY_INSIGHT_COPY) {
    return normalized as WeeklyInsightLocaleKey;
  }
  return 'en';
}

export interface WeeklyInsightReport {
  weekStart: string;
  weekEnd: string;
  fastingDaysCompleted: number;
  totalCheckInDays: number;
  fastingSessionsCompleted: number;
  meditationDaysCount: number;
  nonMeditationDaysCount: number;
  meditationDayFastRatePct: number;
  nonMeditationDayFastRatePct: number;
  correlationDeltaPct: number;
  totalMeditationMinutes: number;
  meditationSessionsCount: number;
  topMeditationMode: MeditationModeId | null;
  topMeditationModeLabel: string;
  topScriptureId: ScriptureId | null;
  topScriptureLabel: string;
  totalStillMindChants: number;
  totalStillMindCatches: number;
  cravingRescueCount: number;
  headline: string;
  insightBody: string;
}

export function buildWeeklyInsightReport(params: {
  today: string;
  checkInRecords: DailyCheckIn[];
  practiceRecords: PracticeRecord[];
  fastingSessions: FastingSession[];
  cravingEvents: CravingEvent[];
  stillMindState?: StillMindState | null;
  language: Language;
}): WeeklyInsightReport {
  const {
    today,
    checkInRecords,
    practiceRecords,
    fastingSessions,
    cravingEvents,
    stillMindState,
    language,
  } = params;

  const safeToday = isValidDateString(today) ? today : getLocalDateString();
  const weekStart = addLocalDays(safeToday, -6);
  const inWindow = (d: unknown): d is string => typeof d === 'string' && d >= weekStart && d <= safeToday;

  const safeCheckIns = Array.isArray(checkInRecords) ? checkInRecords : [];
  const safePractices = Array.isArray(practiceRecords) ? practiceRecords : [];
  const safeSessions = Array.isArray(fastingSessions) ? fastingSessions : [];
  const safeCravings = Array.isArray(cravingEvents) ? cravingEvents : [];

  const windowCheckIns = safeCheckIns.filter((r) => r && inWindow(r.date));
  const windowPractices = safePractices.filter((r) => r && inWindow(r.date));
  const windowMedPractices = windowPractices.filter((r) => r.type === 'meditation');
  const windowFasts = safeSessions.filter(
    (s) => s && inWindow(s.date) && s.status === 'completed'
  );
  const windowCravings = safeCravings.filter((c) => c && inWindow(c.date));

  const meditationDateSet = new Set<string>(windowMedPractices.map((p) => p.date));
  if (stillMindState?.logs && typeof stillMindState.logs === 'object') {
    for (const [dateStr, log] of Object.entries(stillMindState.logs)) {
      if (!log || typeof log !== 'object') continue;
      if (
        inWindow(dateStr) &&
        (log.completed || safePosInt(log.chantCount) > 0 || safePosInt(log.minutesPracticed) > 0)
      ) {
        meditationDateSet.add(dateStr);
      }
    }
  }
  for (const c of windowCheckIns) {
    if (c.meditation) {
      meditationDateSet.add(c.date);
    }
  }

  let medDaysTotal = 0;
  let medDaysFastDone = 0;
  let nonMedDaysTotal = 0;
  let nonMedDaysFastDone = 0;

  for (let offset = 0; offset < 7; offset += 1) {
    const dayStr = addLocalDays(weekStart, offset);
    const dayCheckIns = windowCheckIns.filter((r) => r.date === dayStr);
    const hasCompletedSession = windowFasts.some((s) => s.date === dayStr);
    const fastDone = dayCheckIns.some((c) => c.completed) || hasCompletedSession;
    const isMedDay = meditationDateSet.has(dayStr);

    if (isMedDay) {
      medDaysTotal += 1;
      if (fastDone) medDaysFastDone += 1;
    } else if (dayCheckIns.length > 0 || hasCompletedSession) {
      nonMedDaysTotal += 1;
      if (fastDone) nonMedDaysFastDone += 1;
    }
  }

  const meditationDayFastRatePct =
    medDaysTotal > 0 ? Math.round((medDaysFastDone / medDaysTotal) * 100) : 0;
  const nonMeditationDayFastRatePct =
    nonMedDaysTotal > 0 ? Math.round((nonMedDaysFastDone / nonMedDaysTotal) * 100) : 0;
  const correlationDeltaPct =
    medDaysTotal > 0 && nonMedDaysTotal > 0
      ? meditationDayFastRatePct - nonMeditationDayFastRatePct
      : medDaysTotal > 0
      ? meditationDayFastRatePct
      : 0;

  const totalMeditationMinutes = Math.round(
    windowMedPractices.reduce(
      (sum, p) => sum + (typeof p.duration === 'number' && Number.isFinite(p.duration) && p.duration > 0 ? p.duration : 0),
      0
    )
  );

  const modeCounts = new Map<MeditationModeId, number>();
  for (const p of windowMedPractices) {
    const m: MeditationModeId = p.mode || 'standard';
    modeCounts.set(m, (modeCounts.get(m) || 0) + 1);
  }
  let topMeditationMode: MeditationModeId | null = null;
  let bestModeCount = 0;
  for (const [m, count] of modeCounts.entries()) {
    if (count > bestModeCount) {
      topMeditationMode = m;
      bestModeCount = count;
    }
  }

  const scriptureCounts = new Map<ScriptureId, number>();
  for (const p of windowPractices) {
    if (p.scriptureId && p.scriptureId !== 'none') {
      const sid = p.scriptureId as ScriptureId;
      scriptureCounts.set(sid, (scriptureCounts.get(sid) || 0) + 1);
    }
  }
  let topScriptureId: ScriptureId | null = null;
  let bestScriptureCount = 0;
  for (const [sid, count] of scriptureCounts.entries()) {
    if (count > bestScriptureCount) {
      topScriptureId = sid;
      bestScriptureCount = count;
    }
  }

  let totalStillMindChants = 0;
  let totalStillMindCatches = 0;
  if (stillMindState?.logs && typeof stillMindState.logs === 'object') {
    for (const [d, log] of Object.entries(stillMindState.logs)) {
      if (!log || typeof log !== 'object') continue;
      if (inWindow(d)) {
        totalStillMindChants += safePosInt(log.chantCount);
        totalStillMindCatches += safePosInt(log.caughtCount);
      }
    }
  }

  const isHant = isTraditionalChineseLanguage(language);
  const isZh = isChineseLanguage(language);
  const copy = WEEKLY_INSIGHT_COPY[resolveWeeklyInsightLocale(language, isHant, isZh)];

  const topMeditationModeLabel = topMeditationMode
    ? copy.modeTitles[topMeditationMode] || getMeditationModeMeta(topMeditationMode).titleEn
    : copy.fallbackModeLabel;

  const topScriptureLabel = topScriptureId
    ? getScriptureShortLabel(getScriptureMeta(topScriptureId), language)
    : copy.fallbackScriptureLabel;

  const fastingDaysCompleted = new Set(windowCheckIns.filter((c) => c.completed).map((c) => c.date)).size;
  const totalCheckInDays = new Set(windowCheckIns.map((c) => c.date)).size;

  const hasValidComparison = medDaysTotal > 0 && nonMedDaysTotal > 0 && correlationDeltaPct > 0;
  const headline = hasValidComparison
    ? copy.comparisonHeadline(meditationDayFastRatePct, correlationDeltaPct)
    : copy.defaultHeadline(fastingDaysCompleted, totalMeditationMinutes);
  const insightBody =
    medDaysTotal > 0
      ? copy.meditationBody(
          windowMedPractices.length,
          totalMeditationMinutes,
          topMeditationModeLabel,
          topScriptureLabel,
          totalStillMindChants + totalStillMindCatches,
          windowCravings.length
        )
      : copy.nonMeditationBody(fastingDaysCompleted, windowCravings.length);

  return {
    weekStart,
    weekEnd: safeToday,
    fastingDaysCompleted,
    totalCheckInDays,
    fastingSessionsCompleted: windowFasts.length,
    meditationDaysCount: medDaysTotal,
    nonMeditationDaysCount: nonMedDaysTotal,
    meditationDayFastRatePct,
    nonMeditationDayFastRatePct,
    correlationDeltaPct,
    totalMeditationMinutes,
    meditationSessionsCount: windowMedPractices.length,
    topMeditationMode,
    topMeditationModeLabel,
    topScriptureId,
    topScriptureLabel,
    totalStillMindChants,
    totalStillMindCatches,
    cravingRescueCount: windowCravings.length,
    headline,
    insightBody,
  };
}
