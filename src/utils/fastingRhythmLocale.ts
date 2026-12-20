import type { FastingGoal, FastingTier, PauseReason } from '../types';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
import {
  localizePhysiologicalStageShort,
  toZhHantFastingRhythmText,
  type FastingGoalMeta,
  type FastingTierMeta,
  type PauseReasonMeta,
  type PhysiologicalStageId,
  type PhysiologicalStageInfo,
} from './fastingRhythm';

export type FastingRhythmExtendedLocale =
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

export type SundialStageNonZhEnLocale = 'es' | FastingRhythmExtendedLocale;

export function resolveFastingRhythmExtendedLocale(
  language: string | undefined
): FastingRhythmExtendedLocale | null {
  if (typeof language !== 'string') return null;
  if (isChineseLanguage(language) || isSpanishLanguage(language)) return null;
  const norm = language.trim().toLowerCase().replace(/_/g, '-');
  if (!norm || norm === 'en' || norm.startsWith('en-')) return null;

  if (norm === 'in' || norm.startsWith('in-') || norm === 'id' || norm.startsWith('id-')) {
    return 'id';
  }
  const supported: readonly FastingRhythmExtendedLocale[] = [
    'ja',
    'ko',
    'fr',
    'de',
    'pt',
    'it',
    'ru',
    'ar',
    'hi',
    'th',
    'vi',
  ];
  for (const loc of supported) {
    if (norm === loc || norm.startsWith(`${loc}-`)) {
      return loc;
    }
  }
  return null;
}

export const FASTING_GOAL_I18N: Record<
  FastingRhythmExtendedLocale,
  Record<FastingGoal, { title: string; subtitle: string }>
> = {
  ja: {
    weight_loss: {
      title: '代謝と体重のバランス',
      subtitle: '夜遅い食事を控え、自然な脂肪燃焼のリズムを支えます',
    },
    gut_sleep: {
      title: '胃腸の休息と深い眠り',
      subtitle: '早めに食事を終えて、就寝前の内臓を静かに休ませます',
    },
    mindful_discipline: {
      title: '体内時計の整えと集中',
      subtitle: '日中の光に合わせて食事を終え、穏やかな活力を保ちます',
    },
    traditional_practice: {
      title: '伝統的な過午不食の実践',
      subtitle: '正午以降の断食・静坐観息・雲行脚の伝統リズム',
    },
  },
  ko: {
    weight_loss: {
      title: '대사와 체중 균형',
      subtitle: '늦은 밤 식사를 줄여 자연스러운 지방 연소를 돕습니다',
    },
    gut_sleep: {
      title: '장 휴식과 깊은 숙면',
      subtitle: '이른 시간에 식사를 마쳐 잠들기 전 소화를 편안히 쉬게 합니다',
    },
    mindful_discipline: {
      title: '생체리듬 맑음과 집중',
      subtitle: '낮의 빛에 맞춰 식사를 조율해 차분하고 꾸준한 에너지를 유지합니다',
    },
    traditional_practice: {
      title: '전통 과오불식 수련',
      subtitle: '고전 정오 이후 절식 리듬 · 선 정좌 · 성지 순례 여정',
    },
  },
  fr: {
    weight_loss: {
      title: 'Équilibre Métabolique & Poids',
      subtitle: 'Arrêtez les repas tardifs pour soutenir la combustion naturelle des graisses',
    },
    gut_sleep: {
      title: 'Repos Digestif & Sommeil Profond',
      subtitle: 'Terminez vos repas plus tôt pour reposer la digestion avant le coucher',
    },
    mindful_discipline: {
      title: 'Clarté Circadienne & Focus',
      subtitle: 'Synchronisez les repas sur le jour pour une énergie calme et constante',
    },
    traditional_practice: {
      title: 'Tradition Orientale NoonFast',
      subtitle: 'Rythme classique de midi, assise Zen et parcours sacrés',
    },
  },
  de: {
    weight_loss: {
      title: 'Stoffwechsel & Gewichtsbalance',
      subtitle: 'Späte Mahlzeiten beenden und natürliche Fettverbrennung unterstützen',
    },
    gut_sleep: {
      title: 'Magenruhe & Tiefer Schlaf',
      subtitle: 'Mahlzeiten früher beenden, damit die Verdauung vor dem Schlaf ruht',
    },
    mindful_discipline: {
      title: 'Zirkadiane Klarheit & Fokus',
      subtitle: 'Mahlzeiten am Tageslicht ausrichten für ruhige, stetige Energie',
    },
    traditional_practice: {
      title: 'Traditionelles NoonFast-Fasten',
      subtitle: 'Klassischer Mittags-Rhythmus, Zen-Sitzen & Pilgerpfade',
    },
  },
  pt: {
    weight_loss: {
      title: 'Metabolismo & Peso Equilibrado',
      subtitle: 'Encerre refeições noturnas para apoiar a queima natural de gordura',
    },
    gut_sleep: {
      title: 'Repouso Digestivo & Sono Profundo',
      subtitle: 'Termine as refeições mais cedo para o intestino descansar antes de dormir',
    },
    mindful_discipline: {
      title: 'Clareza Circadiana & Foco',
      subtitle: 'Sincronize refeições à luz do dia para energia calma e estável',
    },
    traditional_practice: {
      title: 'Tradição Oriental NoonFast',
      subtitle: 'Ritmo clássico do meio-dia, meditação Zen e trilhas sagradas',
    },
  },
  it: {
    weight_loss: {
      title: 'Equilibrio Metabolico & Peso',
      subtitle: 'Smetti di mangiare tardi per favorire il consumo naturale dei grassi',
    },
    gut_sleep: {
      title: 'Riposo Intestinale & Sonno Profondo',
      subtitle: 'Concludi i pasti prima per far riposare la digestione prima di dormire',
    },
    mindful_discipline: {
      title: 'Chiarezza Circadiana & Focus',
      subtitle: 'Allinea i pasti alla luce del giorno per energia calma e costante',
    },
    traditional_practice: {
      title: 'Tradizione Orientale NoonFast',
      subtitle: 'Ritmo classico di mezzogiorno, pratica Zen e cammini sacri',
    },
  },
  ru: {
    weight_loss: {
      title: 'Метаболизм и баланс веса',
      subtitle: 'Отказ от поздней еды помогает естественному сжиганию жира',
    },
    gut_sleep: {
      title: 'Покой ЖКТ и глубокий сон',
      subtitle: 'Завершайте еду раньше, чтобы пищеварение отдыхало перед сном',
    },
    mindful_discipline: {
      title: 'Циркадная ясность и фокус',
      subtitle: 'Синхронизируйте приёмы пищи со световым днём для ровной энергии',
    },
    traditional_practice: {
      title: 'Традиция поста NoonFast',
      subtitle: 'Классический полуденный ритм, дзэн-сидение и священные маршруты',
    },
  },
  ar: {
    weight_loss: {
      title: 'توازن الأيض والوزن',
      subtitle: 'أوقف الأكل الليلي المتأخر لدعم الحرق الطبيعي للدهون',
    },
    gut_sleep: {
      title: 'راحة المعدة ونوم أعمق',
      subtitle: 'أنهِ وجباتك مبكراً ليرتاح الهضم قبل موعد النوم',
    },
    mindful_discipline: {
      title: 'صفاء الإيقاع الحيوي والتركيز',
      subtitle: 'وافق وجباتك مع ضوء النهار لطاقة هادئة وثابتة',
    },
    traditional_practice: {
      title: 'تقليد صيام ما بعد الظهر NoonFast',
      subtitle: 'إيقاع NoonFast الكلاسيكي، والجلوس الهادئ والمسارات المقدسة',
    },
  },
  hi: {
    weight_loss: {
      title: 'चयापचय व वज़न संतुलन',
      subtitle: 'देर रात का भोजन छोड़कर स्वाभाविक वसा-दहन को सहारा दें',
    },
    gut_sleep: {
      title: 'पाचन विश्राम व गहरी नींद',
      subtitle: 'सोने से पहले भोजन जल्दी पूरा करें ताकि पाचन को विश्राम मिले',
    },
    mindful_discipline: {
      title: 'दैनिक जैविक स्पष्टता व एकाग्रता',
      subtitle: 'शांत व स्थिर ऊर्जा के लिए भोजन को दिन के प्रकाश के अनुरूप रखें',
    },
    traditional_practice: {
      title: 'पारंपरिक मध्याह्नोत्तर NoonFast साधना',
      subtitle: 'क्लासिक NoonFast ताल, ज़ेन ध्यान और पावन पदयात्रा पथ',
    },
  },
  th: {
    weight_loss: {
      title: 'สมดุลการเผาผลาญและน้ำหนัก',
      subtitle: 'งดมื้อดึกเพื่อส่งเสริมการเผาผลาญไขมันตามธรรมชาติ',
    },
    gut_sleep: {
      title: 'พักระบบย่อยและหลับลึกขึ้น',
      subtitle: 'จบมื้ออาหารให้เร็วขึ้นเพื่อให้ลำไส้ได้พักก่อนเข้านอน',
    },
    mindful_discipline: {
      title: 'ความแจ่มใสตามนาฬิกาชีวภาพและสมาธิ',
      subtitle: 'ปรับมื้ออาหารให้สอดคล้องกับแสงกลางวันเพื่อพลังงานที่มั่นคงและสงบ',
    },
    traditional_practice: {
      title: 'วิถีถือศีลหลังเที่ยง NoonFast ดั้งเดิม',
      subtitle: 'จังหวะ NoonFast คลาสสิก นั่งสมาธิเซน และเส้นทางจาริกบุญ',
    },
  },
  vi: {
    weight_loss: {
      title: 'Cân Bằng Chuyển Hóa & Cân Nặng',
      subtitle: 'Dừng ăn khuya để hỗ trợ đốt mỡ tự nhiên nhẹ nhàng',
    },
    gut_sleep: {
      title: 'Nghỉ Đường Ruột & Ngủ Sâu Hơn',
      subtitle: 'Kết thúc bữa ăn sớm hơn để tiêu hóa nghỉ ngơi trước giờ ngủ',
    },
    mindful_discipline: {
      title: 'Minh Mẫn Nhịp Sinh Học & Tập Trung',
      subtitle: 'Đồng bộ bữa ăn với ánh sáng ban ngày cho năng lượng êm dịu bền bỉ',
    },
    traditional_practice: {
      title: 'Truyền Thống Ngọ Bất Thực NoonFast',
      subtitle: 'Nhịp NoonFast cổ điển, tĩnh tọa thiền định & hành hương thánh tích',
    },
  },
  id: {
    weight_loss: {
      title: 'Keseimbangan Metabolisme & Berat',
      subtitle: 'Hentikan makan larut malam untuk mendukung pembakaran lemak alami',
    },
    gut_sleep: {
      title: 'Istirahat Pencernaan & Tidur Pulas',
      subtitle: 'Akhiri makan lebih awal agar pencernaan beristirahat sebelum tidur',
    },
    mindful_discipline: {
      title: 'Kejernihan Sirkadian & Fokus',
      subtitle: 'Selaraskan jam makan dengan cahaya siang demi energi tenang stabil',
    },
    traditional_practice: {
      title: 'Tradisi Puasa Tengah Hari NoonFast',
      subtitle: 'Irama klasik NoonFast, duduk Zen & jejak ziarah suci',
    },
  },
};

export const FASTING_TIER_I18N: Record<
  FastingRhythmExtendedLocale,
  Record<FastingTier, { name: string; window: string; desc: string }>
> = {
  ja: {
    beginner: {
      name: '初級・夕刻の部',
      window: '18:00まで',
      desc: '18:00までに食事を終え、夜食を手放して穏やかに体内時計へ慣らします。',
    },
    intermediate: {
      name: '中級・昼下がり',
      window: '15:00まで',
      desc: '日中の安定した活力を保つ定番の16:8早め時間制限スタイルです。',
    },
    classic: {
      name: '上級・伝統の過午',
      window: '13:00まで',
      desc: '伝統的なNoonFastリズム。正午以降は水とお茶のみで過ごします。',
    },
    omad: {
      name: '極簡・一日一食 OMAD',
      window: '12:00–13:00の1食',
      desc: '瞑想100時間、または断食30日＋瞑想30時間で無料解放されます（初心者保護・電解質補給推奨）。',
    },
  },
  ko: {
    beginner: {
      name: '초급 · 부드러운 저녁',
      window: '18:00 마감',
      desc: '오후 6시 전에 식사를 마쳐 야식을 줄이고 순하게 리듬에 적응합니다.',
    },
    intermediate: {
      name: '중급 · 오후 균형',
      window: '15:00 마감',
      desc: '낮 동안 안정된 활력을 유지하는 검증된 16:8 이른 시간제한 창입니다.',
    },
    classic: {
      name: '고급 · 전통 과오',
      window: '13:00 마감',
      desc: '정오 이후에는 물과 맑은 차만 마시는 정통 NoonFast 수련 리듬입니다.',
    },
    omad: {
      name: '미니멀 · 하루 한 끼 OMAD',
      window: '12:00–13:00 한 끼',
      desc: '명상 100시간 또는 단식 30일+명상 30시간 달성 시 무료 해금됩니다(초보자 보호 및 전해질 보충 권장).',
    },
  },
  fr: {
    beginner: {
      name: 'Crépuscule Doux',
      window: 'Fin à 18h00',
      desc: 'Entrez en douceur dans le jeûne circadien en arrêtant de manger avant 18h00.',
    },
    intermediate: {
      name: 'Équilibre 16:8',
      window: 'Fin à 15h00',
      desc: 'Fenêtre matinale 16:8 populaire pour une énergie stable toute la journée.',
    },
    classic: {
      name: 'NoonFast Classique',
      window: 'Fin à 13h00',
      desc: 'Rythme NoonFast traditionnel : eau et tisanes uniquement après midi.',
    },
    omad: {
      name: 'OMAD · Un Repas par Jour',
      window: 'Repas 12h00–13h00',
      desc: 'Débloqué gratuitement dès 100h de méditation ou 30j de jeûne + 30h de méditation (protection débutants).',
    },
  },
  de: {
    beginner: {
      name: 'Sanfter Abend',
      window: 'Ende 18:00 Uhr',
      desc: 'Sanfter Einstieg ins zirkadiane Fasten durch Essensende bis 18:00 Uhr.',
    },
    intermediate: {
      name: 'Nachmittags-Balance',
      window: 'Ende 15:00 Uhr',
      desc: 'Beliebtes 16:8-Zeitfenster für gleichmäßige Energie über den ganzen Tag.',
    },
    classic: {
      name: 'Klassisches NoonFast',
      window: 'Ende 13:00 Uhr',
      desc: 'Klassischer NoonFast-Rhythmus: nach dem Mittag nur noch Wasser und Tee.',
    },
    omad: {
      name: 'OMAD · Eine Mahlzeit',
      window: '12:00–13:00 Uhr Essen',
      desc: 'Kostenlos ab 100 Std. Meditation oder 30 Fastentagen + 30 Std. Meditation (Anfängerschutz).',
    },
  },
  pt: {
    beginner: {
      name: 'Crepúsculo Suave',
      window: 'Até 18:00',
      desc: 'Adapte-se ao jejum circadiano encerrando a alimentação noturna até 18h00.',
    },
    intermediate: {
      name: 'Equilíbrio 16:8',
      window: 'Até 15:00',
      desc: 'Janela matinal 16:8 popular para manter energia estável durante o dia.',
    },
    classic: {
      name: 'NoonFast Clássico',
      window: 'Até 13:00',
      desc: 'Ritmo clássico NoonFast — apenas água e chás leves após o meio-dia.',
    },
    omad: {
      name: 'OMAD · Uma Refeição ao Dia',
      window: 'Refeição 12:00–13:00',
      desc: 'Desbloqueio grátis com 100h de meditação ou 30 dias de jejum + 30h de meditação (proteção a iniciantes).',
    },
  },
  it: {
    beginner: {
      name: 'Tramonto Gentile',
      window: 'Entro le 18:00',
      desc: 'Avvicinati al digiuno circadiano terminando i pasti serali entro le 18:00.',
    },
    intermediate: {
      name: 'Equilibrio 16:8',
      window: 'Entro le 15:00',
      desc: 'Popolare finestra precoce 16:8 per un’energia diurna stabile e leggera.',
    },
    classic: {
      name: 'NoonFast Classico',
      window: 'Entro le 13:00',
      desc: 'Ritmo classico NoonFast: solo acqua e tisane leggere dopo mezzogiorno.',
    },
    omad: {
      name: 'OMAD · Un Pasto al Giorno',
      window: 'Pasto 12:00–13:00',
      desc: 'Sblocco gratuito con 100h di meditazione o 30 giorni di digiuno + 30h di meditazione (tutela principianti).',
    },
  },
  ru: {
    beginner: {
      name: 'Мягкий вечер',
      window: 'До 18:00',
      desc: 'Плавный вход в циркадный пост: завершайте приём пищи к 18:00.',
    },
    intermediate: {
      name: 'Дневной баланс',
      window: 'До 15:00',
      desc: 'Популярное раннее окно 16:8 для стабильной энергии в течение дня.',
    },
    classic: {
      name: 'Классика NoonFast',
      window: 'До 13:00',
      desc: 'Классический ритм NoonFast — только вода и травяной чай после полудня.',
    },
    omad: {
      name: 'OMAD · Один приём пищи',
      window: 'Приём 12:00–13:00',
      desc: 'Бесплатный доступ от 100 ч медитации или 30 дн. поста + 30 ч медитации (защита новичков).',
    },
  },
  ar: {
    beginner: {
      name: 'غسق هادئ',
      window: 'الانتهاء 6:00 م',
      desc: 'ابدأ الصيام الإيقاعي بلطف عبر إنهاء الأكل الليلي بحلول السادسة مساءً.',
    },
    intermediate: {
      name: 'توازن العصر 16:8',
      window: 'الانتهاء 3:00 م',
      desc: 'نافذة مبكرة شائعة 16:8 للحفاظ على طاقة نهارية مستقرة ومتوازنة.',
    },
    classic: {
      name: 'NoonFast الكلاسيكي',
      window: 'الانتهاء 1:00 م',
      desc: 'إيقاع NoonFast الأصيل — ماء وشاي أعشاب فقط بعد منتصف النهار.',
    },
    omad: {
      name: 'OMAD · وجبة واحدة يومياً',
      window: 'وجبة 12:00–1:00 م',
      desc: 'يُفتح مجاناً عند 100 ساعة تأمل أو 30 يوم صيام + 30 ساعة تأمل (لحماية المبتدئين).',
    },
  },
  hi: {
    beginner: {
      name: 'सौम्य संध्या',
      window: 'शाम 6:00 तक',
      desc: 'शाम 6:00 बजे तक भोजन समाप्त कर सहज रूप से दैनिक उपवास ताल अपनाएँ।',
    },
    intermediate: {
      name: 'अपराह्न संतुलन',
      window: 'दोपहर 3:00 तक',
      desc: 'स्थिर दिनभर ऊर्जा के लिए लोकप्रिय 16:8 प्रारंभिक भोजन समय सीमा।',
    },
    classic: {
      name: 'क्लासिक NoonFast',
      window: 'दोपहर 1:00 तक',
      desc: 'पारंपरिक NoonFast ताल — दोपहर के बाद केवल पानी व हर्बल चाय।',
    },
    omad: {
      name: 'OMAD · दिन में एक भोजन',
      window: 'भोजन 12:00–1:00',
      desc: '100 घंटे ध्यान या 30 दिन उपवास + 30 घंटे ध्यान पर निःशुल्क अनलॉक (शुरुआती सुरक्षा हेतु)।',
    },
  },
  th: {
    beginner: {
      name: 'พลบค่ำอ่อนโยน',
      window: 'จบภายใน 18:00 น.',
      desc: 'เริ่มต้นอดอาหารตามนาฬิกาชีวภาพอย่างนุ่มนวล โดยงดมื้อดึกหลัง 18:00 น.',
    },
    intermediate: {
      name: 'สมดุลช่วงบ่าย',
      window: 'จบภายใน 15:00 น.',
      desc: 'ช่วงเวลา 16:8 ยอดนิยมที่ช่วยให้มีพลังงานคงที่ตลอดช่วงกลางวัน',
    },
    classic: {
      name: 'NoonFast คลาสสิก',
      window: 'จบภายใน 13:00 น.',
      desc: 'จังหวะ NoonFast ดั้งเดิม — ดื่มเพียงน้ำเปล่าหรือชาสมุนไพรหลังเที่ยงวัน',
    },
    omad: {
      name: 'OMAD · วันละหนึ่งมื้อ',
      window: 'มื้ออาหาร 12:00–13:00',
      desc: 'ปลดล็อกฟรีเมื่อทำสมาธิครบ 100 ชม. หรืออด 30 วัน + สมาธิ 30 ชม. (ปกป้องผู้เริ่มต้น)',
    },
  },
  vi: {
    beginner: {
      name: 'Hoàng Hôn Êm Dịu',
      window: 'Dừng lúc 18:00',
      desc: 'Làm quen nhẹ nhàng nhịp sinh học bằng cách ngừng ăn trước 18:00 tối.',
    },
    intermediate: {
      name: 'Quân Bình Buổi Chiều',
      window: 'Dừng lúc 15:00',
      desc: 'Khung 16:8 sớm được ưa chuộng giúp giữ năng lượng ban ngày ổn định.',
    },
    classic: {
      name: 'NoonFast Cổ Điển',
      window: 'Dừng lúc 13:00',
      desc: 'Nhịp NoonFast truyền thống — sau giờ Ngọ chỉ dùng nước lọc và trà thanh.',
    },
    omad: {
      name: 'OMAD · Một Bữa Mỗi Ngày',
      window: 'Bữa ăn 12:00–13:00',
      desc: 'Mở khoá miễn phí khi thiền đủ 100h hoặc 30 ngày nhịn ăn + 30h thiền (bảo vệ người mới).',
    },
  },
  id: {
    beginner: {
      name: 'Senja Lembut',
      window: 'Selesai 18:00',
      desc: 'Masuki puasa sirkadian secara lembut dengan mengakhiri makan sebelum pukul 18:00.',
    },
    intermediate: {
      name: 'Seimbang Sore',
      window: 'Selesai 15:00',
      desc: 'Pola jendela awal 16:8 yang populer untuk energi siang yang stabil.',
    },
    classic: {
      name: 'NoonFast Klasik',
      window: 'Selesai 13:00',
      desc: 'Irama klasik NoonFast — hanya air putih & teh herbal setelah tengah hari.',
    },
    omad: {
      name: 'OMAD · Satu Kali Makan',
      window: 'Makan 12:00–13:00',
      desc: 'Buka gratis di 100 jam meditasi atau 30 hari puasa + 30 jam meditasi (perlindungan pemula).',
    },
  },
};

export const PAUSE_REASON_I18N: Record<
  FastingRhythmExtendedLocale,
  Record<PauseReason, string>
> = {
  ja: {
    social: '会食・お付き合い',
    period: '生理のお休み',
    travel: 'ご旅行・出張',
    recovery: '体調のケア',
  },
  ko: {
    social: '모임 식사',
    period: '생리 휴식',
    travel: '여행 · 출장',
    recovery: '컨디션 회복',
  },
  fr: {
    social: 'Repas Social',
    period: 'Repos du Cycle',
    travel: 'Voyage',
    recovery: 'Récupération',
  },
  de: {
    social: 'Gemeinsames Essen',
    period: 'Zyklus-Pause',
    travel: 'Reise',
    recovery: 'Erholung',
  },
  pt: {
    social: 'Refeição Social',
    period: 'Descanso do Ciclo',
    travel: 'Viagem',
    recovery: 'Recuperação',
  },
  it: {
    social: 'Pasto Sociale',
    period: 'Pausa Ciclo',
    travel: 'Viaggio',
    recovery: 'Recupero',
  },
  ru: {
    social: 'Встреча с едой',
    period: 'Пауза цикла',
    travel: 'Поездка',
    recovery: 'Восстановление',
  },
  ar: {
    social: 'وجبة اجتماعية',
    period: 'راحة الدورة',
    travel: 'سفر',
    recovery: 'تعافٍ واستشفاء',
  },
  hi: {
    social: 'सामाजिक भोजन',
    period: 'मासिक विश्राम',
    travel: 'यात्रा',
    recovery: 'स्वास्थ्य विश्राम',
  },
  th: {
    social: 'มื้อสังสรรค์',
    period: 'พักช่วงรอบเดือน',
    travel: 'เดินทาง',
    recovery: 'พักฟื้นร่างกาย',
  },
  vi: {
    social: 'Dùng Bữa Xã Giao',
    period: 'Nghỉ Chu Kỳ',
    travel: 'Đi Công Tác / Du Lịch',
    recovery: 'Phục Hồi Sức Khỏe',
  },
  id: {
    social: 'Makan Bersama',
    period: 'Istirahat Siklus',
    travel: 'Perjalanan',
    recovery: 'Pemulihan',
  },
};

export const SUNDIAL_STAGE_I18N: Record<
  SundialStageNonZhEnLocale,
  Record<PhysiologicalStageId, { title: string; detail: string }>
> = {
  es: {
    digestion: {
      title: 'Digestión',
      detail: 'El cuerpo completa la digestión; beber agua tibia suaviza la transición.',
    },
    steady_glucose: {
      title: 'Glucosa Estable',
      detail: 'La insulina desciende con suavidad mientras tu sistema digestivo descansa.',
    },
    fat_burn: {
      title: 'Quema de Grasa',
      detail: 'El metabolismo pasa hacia oxidación de grasas con energía estable y clara.',
    },
    autophagy: {
      title: 'Renovación Celular',
      detail: 'Entras en limpieza celular profunda y claridad mental serena.',
    },
  },
  ja: {
    digestion: {
      title: '消化の休息',
      detail: '食後の消化を整えています。白湯を少しずつ飲むと移行が穏やかになります。',
    },
    steady_glucose: {
      title: '血糖の安定',
      detail: 'インスリンが落ち着き、消化器官が心地よく休息モードに入ります。',
    },
    fat_burn: {
      title: '脂肪の燃焼',
      detail: '代謝が脂質利用へと切り替わり、安定した穏やかな活力が続きます。',
    },
    autophagy: {
      title: '深いめぐり',
      detail: '細胞の穏やかなお掃除と、静かで澄んだ集中状態に入りました。',
    },
  },
  ko: {
    digestion: {
      title: '소화 안정기',
      detail: '최근 식사를 소화하는 중입니다. 따뜻한 물을 마시면 전환이 한결 부드럽습니다.',
    },
    steady_glucose: {
      title: '혈당 평온기',
      detail: '인슐린이 서서히 내려가고 소화기관이 편안한 휴식에 들어갑니다.',
    },
    fat_burn: {
      title: '지방 대사기',
      detail: '대사가 지방 산화 쪽으로 이동해 차분하고 꾸준한 에너지가 이어집니다.',
    },
    autophagy: {
      title: '세포 정화기',
      detail: '깊은 세포 정비와 고요하고 맑은 집중 상태에 들어섰습니다.',
    },
  },
  fr: {
    digestion: {
      title: 'Phase Digestive',
      detail: 'Le corps termine la digestion ; l’eau tiède assure une transition douce.',
    },
    steady_glucose: {
      title: 'Glycémie Stable',
      detail: 'L’insuline redescend calmement tandis que l’appareil digestif se repose.',
    },
    fat_burn: {
      title: 'Combustion des Graisses',
      detail: 'Le métabolisme bascule vers l’oxydation des lipides avec une énergie régulière.',
    },
    autophagy: {
      title: 'Renouveau Profond',
      detail: 'Entrée en nettoyage cellulaire profond et clarté mentale apaisée.',
    },
  },
  de: {
    digestion: {
      title: 'Verdauung',
      detail: 'Der Körper schließt die Verdauung ab; warmes Wasser macht den Übergang sanft.',
    },
    steady_glucose: {
      title: 'Stabile Glukose',
      detail: 'Insulin sinkt ruhig ab, während sich dein Verdauungstrakt erholt.',
    },
    fat_burn: {
      title: 'Fettverbrennung',
      detail: 'Der Stoffwechsel wechselt zu Fett-Oxidation mit ruhiger, gleichmäßiger Energie.',
    },
    autophagy: {
      title: 'Tiefe Erneuerung',
      detail: 'Tiefe Zellreinigung und ruhige geistige Klarheit haben eingesetzt.',
    },
  },
  pt: {
    digestion: {
      title: 'Digestão',
      detail: 'O corpo finaliza a digestão; água morna mantém a transição suave.',
    },
    steady_glucose: {
      title: 'Glicose Equilibrada',
      detail: 'A insulina reduz calmamente enquanto o trato digestivo descansa.',
    },
    fat_burn: {
      title: 'Queima de Gordura',
      detail: 'O metabolismo migra para oxidação de gorduras com energia constante.',
    },
    autophagy: {
      title: 'Renovação Profunda',
      detail: 'Início de limpeza celular profunda e serenidade mental lúcida.',
    },
  },
  it: {
    digestion: {
      title: 'Digestione',
      detail: 'Il corpo completa la digestione; l’acqua tiepida rende dolce il passaggio.',
    },
    steady_glucose: {
      title: 'Glicemia Stabile',
      detail: 'L’insulina scende dolcemente mentre l’apparato digerente riposa comodo.',
    },
    fat_burn: {
      title: 'Consumo Grassi',
      detail: 'Il metabolismo passa all’ossidazione dei grassi con energia costante.',
    },
    autophagy: {
      title: 'Rinnovo Profondo',
      detail: 'Avviato il riordino cellulare profondo con calma lucidità mentale.',
    },
  },
  ru: {
    digestion: {
      title: 'Пищеварение',
      detail: 'Организм завершает пищеварение; тёплая вода делает переход мягким.',
    },
    steady_glucose: {
      title: 'Ровная глюкоза',
      detail: 'Инсулин плавно снижается, пока пищеварительный тракт отдыхает.',
    },
    fat_burn: {
      title: 'Жиросжигание',
      detail: 'Обмен веществ смещается к окислению жиров со стабильной энергией.',
    },
    autophagy: {
      title: 'Глубокое обновление',
      detail: 'Включилось глубокое клеточное обновление и ясный внутренний покой.',
    },
  },
  ar: {
    digestion: {
      title: 'الهضم',
      detail: 'يُنهي الجسم عملية الهضم؛ والماء الدافئ يجعل الانتقال لطيفاً ومريحاً.',
    },
    steady_glucose: {
      title: 'توازن السكر',
      detail: 'ينخفض الإنسولين بهدوء بينما يرتاح الجهاز الهضمي بأمان.',
    },
    fat_burn: {
      title: 'حرق الدهون',
      detail: 'يتحول الأيض نحو أكسدة الدهون مع طاقة ذهنية ثابتة وصافية.',
    },
    autophagy: {
      title: 'التجدد العميق',
      detail: 'دخلت مرحلة التنظيف الخلوي العميق والصفاء الذهني الهادئ.',
    },
  },
  hi: {
    digestion: {
      title: 'पाचन चरण',
      detail: 'शरीर पिछला भोजन पचा रहा है; गुनगुना पानी इस संक्रमण को सहज रखता है।',
    },
    steady_glucose: {
      title: 'संतुलित ग्लूकोज़',
      detail: 'इंसुलिन धीरे-धीरे शांत होता है और पाचन तंत्र आराम से विश्राम करता है।',
    },
    fat_burn: {
      title: 'वसा दहन',
      detail: 'चयापचय स्थिर ऊर्जा के साथ वसा ऑक्सीकरण की ओर मुड़ता है।',
    },
    autophagy: {
      title: 'गहन नवसृजन',
      detail: 'गहरी कोशिकीय स्वच्छता और शांत मानसिक स्पष्टता सक्रिय हो गई है।',
    },
  },
  th: {
    digestion: {
      title: 'ระยะย่อยอาหาร',
      detail: 'ร่างกายกำลังย่อยมื้อล่าสุด การจิบน้ำอุ่นช่วยให้การเปลี่ยนผ่านนุ่มนวล',
    },
    steady_glucose: {
      title: 'น้ำตาลในเลือดสมดุล',
      detail: 'อินซูลินค่อยๆ ลดลง ขณะที่ระบบย่อยอาหารได้พักผ่อนอย่างสบาย',
    },
    fat_burn: {
      title: 'เผาผลาญไขมัน',
      detail: 'ระบบเผาผลาญสลับสู่การใช้ไขมัน พร้อมพลังงานที่นิ่งและต่อเนื่อง',
    },
    autophagy: {
      title: 'ฟื้นฟูระดับลึก',
      detail: 'เข้าสู่การทำความสะอาดเซลล์เชิงลึกและความปลอดโปร่งทางจิตใจ',
    },
  },
  vi: {
    digestion: {
      title: 'Tiêu Hóa Nhẹ',
      detail: 'Cơ thể đang hoàn tất tiêu hóa; nhấp nước ấm giúp chuyển tiếp êm ái.',
    },
    steady_glucose: {
      title: 'Đường Huyết Ổn Định',
      detail: 'Insulin hạ dần trong lúc hệ tiêu hóa nghỉ ngơi thoải mái.',
    },
    fat_burn: {
      title: 'Đốt Mỡ Chuyển Hóa',
      detail: 'Chuyển hóa dịch chuyển sang đốt chất béo với nguồn năng lượng bền bỉ.',
    },
    autophagy: {
      title: 'Tái Tạo Tế Bào Sâu',
      detail: 'Bước vào chu trình tự làm sạch tế bào sâu và tâm trí sáng rõ.',
    },
  },
  id: {
    digestion: {
      title: 'Pencernaan',
      detail: 'Tubuh menuntaskan pencernaan; air hangat menjaga peralihan tetap lembut.',
    },
    steady_glucose: {
      title: 'Glukosa Seimbang',
      detail: 'Insulin melandai dengan tenang saat saluran cerna beristirahat nyaman.',
    },
    fat_burn: {
      title: 'Pembakaran Lemak',
      detail: 'Metabolisme bergeser ke oksidasi lemak dengan energi stabil dan jernih.',
    },
    autophagy: {
      title: 'Pembaruan Mendalam',
      detail: 'Memasuki pembersihan sel mendalam dan kejernihan pikiran yang tenang.',
    },
  },
};

export function localizeFastingGoal(
  goal: FastingGoalMeta,
  language: string | undefined
): { title: string; subtitle: string } {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      title: isHant ? toZhHantFastingRhythmText(goal.titleZh) : goal.titleZh,
      subtitle: isHant ? toZhHantFastingRhythmText(goal.subtitleZh) : goal.subtitleZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return { title: goal.titleEs, subtitle: goal.subtitleEs };
  }
  const ext = resolveFastingRhythmExtendedLocale(language);
  if (ext) {
    const table = FASTING_GOAL_I18N[ext];
    if (
      table &&
      typeof goal.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, goal.id)
    ) {
      return table[goal.id];
    }
  }
  return { title: goal.titleEn, subtitle: goal.subtitleEn };
}

export function localizeFastingTier(
  tier: FastingTierMeta,
  language: string | undefined
): { name: string; window: string; desc: string } {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      name: isHant ? toZhHantFastingRhythmText(tier.nameZh) : tier.nameZh,
      window: isHant ? toZhHantFastingRhythmText(tier.windowZh) : tier.windowZh,
      desc: isHant ? toZhHantFastingRhythmText(tier.descZh) : tier.descZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return { name: tier.nameEs, window: tier.windowEs, desc: tier.descEs };
  }
  const ext = resolveFastingRhythmExtendedLocale(language);
  if (ext) {
    const table = FASTING_TIER_I18N[ext];
    if (
      table &&
      typeof tier.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, tier.id)
    ) {
      return table[tier.id];
    }
  }
  return { name: tier.nameEn, window: tier.windowEn, desc: tier.descEn };
}

export function localizePauseReason(
  reason: PauseReasonMeta,
  language: string | undefined
): string {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return isHant ? toZhHantFastingRhythmText(reason.labelZh) : reason.labelZh;
  }
  if (isSpanishLanguage(language)) {
    return reason.labelEs;
  }
  const ext = resolveFastingRhythmExtendedLocale(language);
  if (ext) {
    const table = PAUSE_REASON_I18N[ext];
    if (
      table &&
      typeof reason.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, reason.id)
    ) {
      return table[reason.id];
    }
  }
  return reason.labelEn;
}

export function localizeSundialStage(
  stage: PhysiologicalStageInfo,
  language: string | undefined
): { short: string; title: string; detail: string } {
  const short = localizePhysiologicalStageShort(stage.id, language);
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      short,
      title: isHant ? toZhHantFastingRhythmText(stage.titleZh) : stage.titleZh,
      detail: isHant ? toZhHantFastingRhythmText(stage.detailZh) : stage.detailZh,
    };
  }
  if (isSpanishLanguage(language)) {
    const esTable = SUNDIAL_STAGE_I18N.es;
    const entry = Object.prototype.hasOwnProperty.call(esTable, stage.id)
      ? esTable[stage.id]
      : null;
    return {
      short,
      title: entry ? entry.title : stage.titleEn,
      detail: entry ? entry.detail : stage.detailEn,
    };
  }
  const ext = resolveFastingRhythmExtendedLocale(language);
  if (ext) {
    const table = SUNDIAL_STAGE_I18N[ext];
    if (
      table &&
      typeof stage.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, stage.id)
    ) {
      return {
        short,
        title: table[stage.id].title,
        detail: table[stage.id].detail,
      };
    }
  }
  return {
    short,
    title: stage.titleEn,
    detail: stage.detailEn,
  };
}

export interface SundialQuickActionCopy {
  dialNotStartedTag: string;
  dialRhythmRefSub: string;
  stagePrefixActive: string;
  stagePrefixRef: string;
  startFromCutoffBtn: string;
  startNowShortBtn: string;
  startFromEatingBtn: string;
  endFastBtn: string;
  endFastAlertTitle: string;
  endFastConfirmComplete: string;
  endFastConfirmCancel: string;
  endFastKeepGoing: string;
  formatEndAlertBodyAuto: (elapsedLabel: string) => string;
  formatEndAlertBodyShort: (elapsedLabel: string) => string;
  formatAutoCheckInNote: (hours: number) => string;
}

interface SundialQuickActionTemplate {
  dialNotStartedTag: string;
  dialRhythmRefSub: string;
  stagePrefixActive: string;
  stagePrefixRef: string;
  startFromCutoffTpl: string;
  startNowShortBtn: string;
  startFromEatingBtn: string;
  endFastBtn: string;
  endFastAlertTitle: string;
  endFastConfirmComplete: string;
  endFastConfirmCancel: string;
  endFastKeepGoing: string;
  endAlertBodyAutoTpl: string;
  endAlertBodyShortTpl: string;
  autoCheckInNoteTpl: string;
}

const SUNDIAL_QUICK_ACTION_DICT: Record<
  'zh' | 'zh-Hant' | 'en' | 'es' | FastingRhythmExtendedLocale,
  SundialQuickActionTemplate
> = {
  zh: {
    dialNotStartedTag: '待开启',
    dialRhythmRefSub: '节律参考',
    stagePrefixActive: '计时中',
    stagePrefixRef: '未开启参考',
    startFromCutoffTpl: '▶ 开启过午 ({0}起算)',
    startNowShortBtn: '此刻起计',
    startFromEatingBtn: '▶ 午膳已毕 · 开启今日过午',
    endFastBtn: '✓ 完成 / 收功本次过午',
    endFastAlertTitle: '结束本次过午不食？',
    endFastConfirmComplete: '完成并打卡',
    endFastConfirmCancel: '取消计时',
    endFastKeepGoing: '继续坚持',
    endAlertBodyAutoTpl: '本次已坚持 {0}，达标后将自动为您记录今日过午打卡。',
    endAlertBodyShortTpl: '本次已坚持 {0}（不足12h，不计入自动打卡）。可仅保存本次记录或取消。',
    autoCheckInNoteTpl: '🍽️ 过午不食已完成（{0}小时自动打卡）',
  },
  'zh-Hant': {
    dialNotStartedTag: '待開啟',
    dialRhythmRefSub: '節律參考',
    stagePrefixActive: '計時中',
    stagePrefixRef: '未開啟參考',
    startFromCutoffTpl: '▶ 開啟過午 ({0}起算)',
    startNowShortBtn: '此刻起計',
    startFromEatingBtn: '▶ 午膳已畢 · 開啟今日過午',
    endFastBtn: '✓ 完成 / 收功本次過午',
    endFastAlertTitle: '結束本次過午不食？',
    endFastConfirmComplete: '完成並打卡',
    endFastConfirmCancel: '取消計時',
    endFastKeepGoing: '繼續堅持',
    endAlertBodyAutoTpl: '本次已堅持 {0}，達標後將自動為您記錄今日過午打卡。',
    endAlertBodyShortTpl: '本次已堅持 {0}（不足12h，不計入自動打卡）。可僅保存本次記錄或取消。',
    autoCheckInNoteTpl: '🍽️ 過午不食已完成（{0}小時自動打卡）',
  },
  en: {
    dialNotStartedTag: 'Not Started',
    dialRhythmRefSub: 'Rhythm Ref',
    stagePrefixActive: 'Live Fast',
    stagePrefixRef: 'Preview',
    startFromCutoffTpl: '▶ Start Fast (from {0})',
    startNowShortBtn: 'Now',
    startFromEatingBtn: '▶ Start Today’s Fast Now',
    endFastBtn: '✓ Finish / End Fast',
    endFastAlertTitle: 'Finish Fasting Session?',
    endFastConfirmComplete: 'Finish & Log',
    endFastConfirmCancel: 'Discard',
    endFastKeepGoing: 'Keep Fasting',
    endAlertBodyAutoTpl: 'You’ve fasted {0}. Finishing will also mark today’s Check-In Done.',
    endAlertBodyShortTpl: 'You’ve fasted {0} (under 12h). Save this session or discard?',
    autoCheckInNoteTpl: '🍽️ Fast completed ({0}h auto check-in)',
  },
  es: {
    dialNotStartedTag: 'Sin Iniciar',
    dialRhythmRefSub: 'Ref. Ritmo',
    stagePrefixActive: 'En Curso',
    stagePrefixRef: 'Vista Previa',
    startFromCutoffTpl: '▶ Iniciar Ayuno ({0})',
    startNowShortBtn: 'Ahora',
    startFromEatingBtn: '▶ Iniciar Ayuno de Hoy',
    endFastBtn: '✓ Terminar Ayuno',
    endFastAlertTitle: '¿Finalizar sesión de ayuno?',
    endFastConfirmComplete: 'Completar',
    endFastConfirmCancel: 'Descartar',
    endFastKeepGoing: 'Seguir',
    endAlertBodyAutoTpl: 'Llevas {0} de ayuno. Al finalizar se marcará tu registro diario.',
    endAlertBodyShortTpl: 'Llevas {0} (menos de 12h). ¿Guardar sesión o descartar?',
    autoCheckInNoteTpl: '🍽️ Ayuno completado ({0}h registro automático)',
  },
  ja: {
    dialNotStartedTag: '未スタート',
    dialRhythmRefSub: 'リズム目安',
    stagePrefixActive: 'タイマー中',
    stagePrefixRef: '未開始の目安',
    startFromCutoffTpl: '▶ 断食を開始 ({0}から)',
    startNowShortBtn: '今から',
    startFromEatingBtn: '▶ 食事を終えて断食開始',
    endFastBtn: '✓ 今回の断食を終了',
    endFastAlertTitle: '今回の断食を終了しますか？',
    endFastConfirmComplete: '完了して記録',
    endFastConfirmCancel: '破棄する',
    endFastKeepGoing: '続ける',
    endAlertBodyAutoTpl: '現在 {0} 経過しました。終了すると本日のチェックインも自動で記録されます。',
    endAlertBodyShortTpl: '現在 {0}（12時間未満）。この記録を保存しますか、破棄しますか？',
    autoCheckInNoteTpl: '🍽️ 断食完了（{0}時間の自動記録）',
  },
  ko: {
    dialNotStartedTag: '시작 전',
    dialRhythmRefSub: '리듬 참고',
    stagePrefixActive: '진행 중',
    stagePrefixRef: '예시 리듬',
    startFromCutoffTpl: '▶ 단식 시작 ({0} 기준)',
    startNowShortBtn: '지금부터',
    startFromEatingBtn: '▶ 식사 마치고 단식 시작',
    endFastBtn: '✓ 오늘 단식 마치기',
    endFastAlertTitle: '이번 단식을 마칠까요?',
    endFastConfirmComplete: '완료 및 기록',
    endFastConfirmCancel: '취소',
    endFastKeepGoing: '계속하기',
    endAlertBodyAutoTpl: '지금까지 {0} 진행했습니다. 완료하면 오늘 출석 체크인도 자동 기록됩니다.',
    endAlertBodyShortTpl: '지금까지 {0} 진행했습니다(12시간 미만). 세션을 저장할까요?',
    autoCheckInNoteTpl: '🍽️ 단식 완료 ({0}시간 자동 체크인)',
  },
  fr: {
    dialNotStartedTag: 'Non lancé',
    dialRhythmRefSub: 'Réf. Rythme',
    stagePrefixActive: 'En cours',
    stagePrefixRef: 'Aperçu',
    startFromCutoffTpl: '▶ Lancer (depuis {0})',
    startNowShortBtn: 'Maint.',
    startFromEatingBtn: '▶ Démarrer le jeûne du jour',
    endFastBtn: '✓ Terminer le jeûne',
    endFastAlertTitle: 'Terminer la session de jeûne ?',
    endFastConfirmComplete: 'Valider',
    endFastConfirmCancel: 'Annuler',
    endFastKeepGoing: 'Continuer',
    endAlertBodyAutoTpl: 'Vous jeûnez depuis {0}. La validation cochera automatiquement le suivi du jour.',
    endAlertBodyShortTpl: 'Vous jeûnez depuis {0} (moins de 12h). Enregistrer ou annuler ?',
    autoCheckInNoteTpl: '🍽️ Jeûne terminé ({0}h validé automatiquement)',
  },
  de: {
    dialNotStartedTag: 'Nicht aktiv',
    dialRhythmRefSub: 'Rhythmus-Info',
    stagePrefixActive: 'Läuft',
    stagePrefixRef: 'Vorschau',
    startFromCutoffTpl: '▶ Starten (ab {0})',
    startNowShortBtn: 'Jetzt',
    startFromEatingBtn: '▶ Heutiges Fasten starten',
    endFastBtn: '✓ Fasten beenden',
    endFastAlertTitle: 'Fastensitzung beenden?',
    endFastConfirmComplete: 'Abschließen',
    endFastConfirmCancel: 'Verwerfen',
    endFastKeepGoing: 'Weiterfasten',
    endAlertBodyAutoTpl: 'Bisher {0} gefastet. Beim Abschließen wird der Tages-Check-in automatisch markiert.',
    endAlertBodyShortTpl: 'Bisher {0} (unter 12 Std.). Sitzung speichern oder verwerfen?',
    autoCheckInNoteTpl: '🍽️ Fasten beendet ({0} Std. Auto-Check-in)',
  },
  pt: {
    dialNotStartedTag: 'Não iniciado',
    dialRhythmRefSub: 'Ref. Ritmo',
    stagePrefixActive: 'Em curso',
    stagePrefixRef: 'Prévia',
    startFromCutoffTpl: '▶ Iniciar (desde {0})',
    startNowShortBtn: 'Agora',
    startFromEatingBtn: '▶ Iniciar Jejum de Hoje',
    endFastBtn: '✓ Concluir Jejum',
    endFastAlertTitle: 'Encerrar sessão de jejum?',
    endFastConfirmComplete: 'Concluir',
    endFastConfirmCancel: 'Descartar',
    endFastKeepGoing: 'Continuar',
    endAlertBodyAutoTpl: 'Você jejuou {0}. Ao concluir, o check-in de hoje será marcado automaticamente.',
    endAlertBodyShortTpl: 'Você jejuou {0} (menos de 12h). Salvar ou descartar?',
    autoCheckInNoteTpl: '🍽️ Jejum concluído ({0}h check-in automático)',
  },
  it: {
    dialNotStartedTag: 'Non avviato',
    dialRhythmRefSub: 'Rif. Ritmo',
    stagePrefixActive: 'In corso',
    stagePrefixRef: 'Anteprima',
    startFromCutoffTpl: '▶ Avvia (da {0})',
    startNowShortBtn: 'Ora',
    startFromEatingBtn: '▶ Avvia Digiuno di Oggi',
    endFastBtn: '✓ Termina Digiuno',
    endFastAlertTitle: 'Terminare la sessione?',
    endFastConfirmComplete: 'Completa',
    endFastConfirmCancel: 'Scarta',
    endFastKeepGoing: 'Continua',
    endAlertBodyAutoTpl: 'Hai digiunato {0}. Completando verrà registrato anche il check-in di oggi.',
    endAlertBodyShortTpl: 'Hai digiunato {0} (sotto 12h). Salvare o scartare?',
    autoCheckInNoteTpl: '🍽️ Digiuno completato ({0}h check-in automatico)',
  },
  ru: {
    dialNotStartedTag: 'Не начато',
    dialRhythmRefSub: 'Ориентир',
    stagePrefixActive: 'Идёт пост',
    stagePrefixRef: 'План дня',
    startFromCutoffTpl: '▶ Начать пост (с {0})',
    startNowShortBtn: 'Сейчас',
    startFromEatingBtn: '▶ Начать пост на сегодня',
    endFastBtn: '✓ Завершить пост',
    endFastAlertTitle: 'Завершить сеанс поста?',
    endFastConfirmComplete: 'Завершить',
    endFastConfirmCancel: 'Сбросить',
    endFastKeepGoing: 'Продолжить',
    endAlertBodyAutoTpl: 'Прошло {0}. При завершении отметка дня зачтётся автоматически.',
    endAlertBodyShortTpl: 'Прошло {0} (менее 12ч). Сохранить или сбросить?',
    autoCheckInNoteTpl: '🍽️ Пост завершён ({0}ч автоотметка)',
  },
  ar: {
    dialNotStartedTag: 'لم يبدأ',
    dialRhythmRefSub: 'إرشاد الإيقاع',
    stagePrefixActive: 'نشط الآن',
    stagePrefixRef: 'معاينة',
    startFromCutoffTpl: '▶ ابدأ الصيام (من {0})',
    startNowShortBtn: 'الآن',
    startFromEatingBtn: '▶ ابدأ صيام اليوم',
    endFastBtn: '✓ إنهاء الصيام',
    endFastAlertTitle: 'إنهاء جلسة الصيام؟',
    endFastConfirmComplete: 'إتمام وتسجيل',
    endFastConfirmCancel: 'إلغاء',
    endFastKeepGoing: 'متابعة',
    endAlertBodyAutoTpl: 'أتممت {0}. عند الإنهاء سيتم تسجيل الحضور اليومي تلقائياً.',
    endAlertBodyShortTpl: 'أتممت {0} (أقل من 12س). هل تريد الحفظ أم الإلغاء؟',
    autoCheckInNoteTpl: '🍽️ اكتمل الصيام ({0}س تسجيل تلقائي)',
  },
  hi: {
    dialNotStartedTag: 'शुरू नहीं',
    dialRhythmRefSub: 'लय संदर्भ',
    stagePrefixActive: 'सक्रिय',
    stagePrefixRef: 'पूर्वावलोकन',
    startFromCutoffTpl: '▶ उपवास शुरू ({0} से)',
    startNowShortBtn: 'अभी',
    startFromEatingBtn: '▶ आज का उपवास शुरू करें',
    endFastBtn: '✓ उपवास पूर्ण करें',
    endFastAlertTitle: 'उपवास सत्र समाप्त करें?',
    endFastConfirmComplete: 'पूर्ण व दर्ज करें',
    endFastConfirmCancel: 'हटाएँ',
    endFastKeepGoing: 'जारी रखें',
    endAlertBodyAutoTpl: 'आपने {0} उपवास किया है। पूर्ण करने पर आज की उपस्थिति स्वतः दर्ज होगी।',
    endAlertBodyShortTpl: 'आपने {0} उपवास किया है (12घं से कम)। सहेजें या हटाएँ?',
    autoCheckInNoteTpl: '🍽️ उपवास पूर्ण ({0}घं स्वतः चेक-इन)',
  },
  th: {
    dialNotStartedTag: 'ยังไม่เริ่ม',
    dialRhythmRefSub: 'กรอบเวลาอ้างอิง',
    stagePrefixActive: 'กำลังจับเวลา',
    stagePrefixRef: 'ตัวอย่างรอบ',
    startFromCutoffTpl: '▶ เริ่มอดอาหาร (นับจาก {0})',
    startNowShortBtn: 'ตอนนี้',
    startFromEatingBtn: '▶ เริ่มอดอาหารวันนี้',
    endFastBtn: '✓ จบรอบอดอาหาร',
    endFastAlertTitle: 'สิ้นสุดรอบการอดอาหารหรือไม่?',
    endFastConfirmComplete: 'บันทึกผล',
    endFastConfirmCancel: 'ยกเลิก',
    endFastKeepGoing: 'ทำต่อ',
    endAlertBodyAutoTpl: 'คุณอดอาหารมาแล้ว {0} เมื่อบันทึกจบระบบจะเช็กอินวันนี้ให้อัตโนมัติ',
    endAlertBodyShortTpl: 'คุณอดอาหารมาแล้ว {0} (ยังไม่ถึง 12 ชม.) ต้องการบันทึกหรือยกเลิก?',
    autoCheckInNoteTpl: '🍽️ อดอาหารสำเร็จ ({0} ชม. เช็กอินอัตโนมัติ)',
  },
  vi: {
    dialNotStartedTag: 'Chưa bắt đầu',
    dialRhythmRefSub: 'Tham chiếu',
    stagePrefixActive: 'Đang chạy',
    stagePrefixRef: 'Xem trước',
    startFromCutoffTpl: '▶ Bắt đầu (từ {0})',
    startNowShortBtn: 'Ngay',
    startFromEatingBtn: '▶ Bắt đầu nhịn ăn hôm nay',
    endFastBtn: '✓ Hoàn thành phiên',
    endFastAlertTitle: 'Kết thúc phiên nhịn ăn?',
    endFastConfirmComplete: 'Hoàn tất',
    endFastConfirmCancel: 'Hủy bỏ',
    endFastKeepGoing: 'Tiếp tục',
    endAlertBodyAutoTpl: 'Bạn đã nhịn được {0}. Hoàn tất sẽ tự động điểm danh hôm nay.',
    endAlertBodyShortTpl: 'Bạn đã nhịn được {0} (dưới 12g). Lưu lại hay hủy bỏ?',
    autoCheckInNoteTpl: '🍽️ Hoàn thành nhịn ăn ({0}g tự động điểm danh)',
  },
  id: {
    dialNotStartedTag: 'Belum Mulai',
    dialRhythmRefSub: 'Info Ritme',
    stagePrefixActive: 'Berjalan',
    stagePrefixRef: 'Pratinjau',
    startFromCutoffTpl: '▶ Mulai Puasa (dari {0})',
    startNowShortBtn: 'Sekarang',
    startFromEatingBtn: '▶ Mulai Puasa Hari Ini',
    endFastBtn: '✓ Selesaikan Puasa',
    endFastAlertTitle: 'Akhiri Sesi Puasa?',
    endFastConfirmComplete: 'Selesaikan',
    endFastConfirmCancel: 'Buang',
    endFastKeepGoing: 'Lanjut',
    endAlertBodyAutoTpl: 'Sudah berjalan {0}. Menyelesaikan otomatis menandai Check-In hari ini.',
    endAlertBodyShortTpl: 'Sudah berjalan {0} (di bawah 12j). Simpan atau buang?',
    autoCheckInNoteTpl: '🍽️ Puasa selesai ({0}j check-in otomatis)',
  },
};

export function localizeSundialQuickActionCopy(
  language: string | undefined,
  cutoffLabel: string,
  _targetHours: number
): SundialQuickActionCopy {
  let key: 'zh' | 'zh-Hant' | 'en' | 'es' | FastingRhythmExtendedLocale = 'en';
  if (isTraditionalChineseLanguage(language)) {
    key = 'zh-Hant';
  } else if (isChineseLanguage(language)) {
    key = 'zh';
  } else if (isSpanishLanguage(language)) {
    key = 'es';
  } else {
    const ext = resolveFastingRhythmExtendedLocale(language);
    if (ext) key = ext;
  }
  const entry = SUNDIAL_QUICK_ACTION_DICT[key] || SUNDIAL_QUICK_ACTION_DICT.en;
  return {
    dialNotStartedTag: entry.dialNotStartedTag,
    dialRhythmRefSub: entry.dialRhythmRefSub,
    stagePrefixActive: entry.stagePrefixActive,
    stagePrefixRef: entry.stagePrefixRef,
    startFromCutoffBtn: entry.startFromCutoffTpl.replace('{0}', cutoffLabel),
    startNowShortBtn: entry.startNowShortBtn,
    startFromEatingBtn: entry.startFromEatingBtn,
    endFastBtn: entry.endFastBtn,
    endFastAlertTitle: entry.endFastAlertTitle,
    endFastConfirmComplete: entry.endFastConfirmComplete,
    endFastConfirmCancel: entry.endFastConfirmCancel,
    endFastKeepGoing: entry.endFastKeepGoing,
    formatEndAlertBodyAuto: (elapsedLabel: string) =>
      entry.endAlertBodyAutoTpl.replace('{0}', elapsedLabel),
    formatEndAlertBodyShort: (elapsedLabel: string) =>
      entry.endAlertBodyShortTpl.replace('{0}', elapsedLabel),
    formatAutoCheckInNote: (hours: number) =>
      entry.autoCheckInNoteTpl.replace('{0}', String(hours)),
  };
}
