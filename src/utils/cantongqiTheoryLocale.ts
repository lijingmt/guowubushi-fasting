import {
  FIRE_PHASE_META,
  getFirePhaseMeta,
  toZhHantCantongqiText,
  type CantongqiDailyAnchor,
  type CantongqiDailyAnchorId,
  type CantongqiFirePhase,
  type CantongqiPrincipleCard,
  type HeartKidneyStep,
  type LunarNaJiaInfo,
} from './cantongqi';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export type CantongqiTheoryExtendedLocale =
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

export type CantongqiLunarPhaseId =
  | 'zhen_geng'
  | 'dui_ding'
  | 'qian_jia'
  | 'xun_xin'
  | 'gen_bing'
  | 'kun_yi';

export interface LocalizedCantongqiFirePhase {
  label: string;
  shortRule: string;
}

export interface LocalizedCantongqiAnchor {
  title: string;
  subtitle: string;
}

export interface LocalizedCantongqiStepOrPrinciple {
  title: string;
  summary: string;
}

export interface LocalizedCantongqiLunarNaJiaTemplate {
  phaseTitleTemplate: string;
  observation: string;
  guidance: string;
}

export interface LocalizedCantongqiLunarNaJia {
  phaseTitle: string;
  observation: string;
  guidance: string;
}

export function resolveCantongqiTheoryExtendedLocale(
  language: string | undefined
): CantongqiTheoryExtendedLocale | null {
  if (typeof language !== 'string') return null;
  if (isChineseLanguage(language) || isSpanishLanguage(language)) return null;
  const norm = language.trim().toLowerCase().replace(/_/g, '-');
  if (!norm || norm === 'en' || norm.startsWith('en-')) return null;

  if (norm === 'in' || norm.startsWith('in-') || norm === 'id' || norm.startsWith('id-')) {
    return 'id';
  }
  const exactOrPrefix: readonly CantongqiTheoryExtendedLocale[] = [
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
  for (const loc of exactOrPrefix) {
    if (norm === loc || norm.startsWith(`${loc}-`)) {
      return loc;
    }
  }
  return null;
}

export function getCantongqiLunarPhaseId(lunarDay: number): CantongqiLunarPhaseId {
  const safeDay = Number.isFinite(lunarDay)
    ? Math.max(1, Math.min(30, Math.floor(lunarDay)))
    : 1;
  if (safeDay <= 5) return 'zhen_geng';
  if (safeDay <= 11) return 'dui_ding';
  if (safeDay <= 15) return 'qian_jia';
  if (safeDay <= 20) return 'xun_xin';
  if (safeDay <= 26) return 'gen_bing';
  return 'kun_yi';
}

export const CANTONGQI_FIRE_PHASE_I18N: Record<
  CantongqiTheoryExtendedLocale,
  Record<CantongqiFirePhase, LocalizedCantongqiFirePhase>
> = {
  ja: {
    advance_yang: {
      label: '陽火を進める・穏やかな上昇',
      shortRule: '急がぬ鼻呼吸で、静かに明晰さを養う時間帯',
    },
    bathe_stillness: {
      label: '沐浴の時・静けさの調和',
      shortRule: '力を抜き、ただ澄んだ気づきの中に身を委ねる節目',
    },
    retreat_yin: {
      label: '陰符を退く・鎮静の下降',
      shortRule: '長い呼気で心の熱を鎮め、穏やかな静寂へ戻す時間帯',
    },
  },
  ko: {
    advance_yang: {
      label: '진양화 · 부드러운 상승',
      shortRule: '서두르지 않는 코 호흡으로 맑은 기운을 고요히 모으세요',
    },
    bathe_stillness: {
      label: '목욕의 때 · 고요한 균형',
      shortRule: '애쓰는 조절을 멈추고 맑은 알아차림 속에 편안히 머무세요',
    },
    retreat_yin: {
      label: '퇴음부 · 차분한 하강',
      shortRule: '긴 날숨으로 들뜬 열기를 가라앉히고 깊은 안정을 찾으세요',
    },
  },
  fr: {
    advance_yang: {
      label: 'Montée du Yang · Douce Élévation',
      shortRule: 'Éveillez la clarté par une respiration nasale calme et régulière',
    },
    bathe_stillness: {
      label: 'Bain Solaire · Équilibre Calme',
      shortRule: 'Point d’équilibre : relâchez l’effort et reposez dans une présence paisible',
    },
    retreat_yin: {
      label: 'Retrait du Yin · Descente Sereine',
      shortRule: 'Apaisez la chaleur mentale par de longues expirations posées',
    },
  },
  de: {
    advance_yang: {
      label: 'Yang-Aufstieg · Sanfte Wärme',
      shortRule: 'Kultiviere wache Klarheit durch ruhiges, gleichmäßiges Nasenatmen',
    },
    bathe_stillness: {
      label: 'Sonnenbad · Stilles Gleichgewicht',
      shortRule: 'Tag-Nacht-Ausgleich: Lass Anstrengung los und ruhe in klarer Stille',
    },
    retreat_yin: {
      label: 'Yin-Rückzug · Ruhiges Absinken',
      shortRule: 'Kühle innere Unruhe mit langen, entspannten Ausatmungen herunter',
    },
  },
  pt: {
    advance_yang: {
      label: 'Avanço Yang · Elevação Suave',
      shortRule: 'Desperte a clareza com respiração nasal serena e sem pressa',
    },
    bathe_stillness: {
      label: 'Banho Solar · Equilíbrio Calmo',
      shortRule: 'Ponto de equilíbrio: pause o esforço e repouse em consciência serena',
    },
    retreat_yin: {
      label: 'Recolhimento Yin · Descida Serena',
      shortRule: 'Suavize o calor mental com expirações longas até a quietude',
    },
  },
  it: {
    advance_yang: {
      label: 'Ascesa Yang · Calore Gentile',
      shortRule: 'Nutri la lucidità con un respiro nasale calmo e continuo',
    },
    bathe_stillness: {
      label: 'Bagno Solare · Equilibrio Quieto',
      shortRule: 'Punto d’equilibrio: lascia andare lo sforzo e riposa nella quiete',
    },
    retreat_yin: {
      label: 'Ritiro Yin · Discesa Serena',
      shortRule: 'Raffredda l’irrequietezza con lunghe espirazioni verso la calma',
    },
  },
  ru: {
    advance_yang: {
      label: 'Подъём Ян · Мягкое Тепло',
      shortRule: 'Бережно пробуждайте ясность ровным и неспешным носовым дыханием',
    },
    bathe_stillness: {
      label: 'Солнечное Омовение · Равновесие',
      shortRule: 'Точка равноденствия: отпустите усилие и покойтесь в тихой осознанности',
    },
    retreat_yin: {
      label: 'Отход Инь · Прохладный Спуск',
      shortRule: 'Успокойте внутренний жар долгим выдохом и вернитесь к покою',
    },
  },
  ar: {
    advance_yang: {
      label: 'صعود اليانغ · دفء لطيف',
      shortRule: 'أيقظ الصفاء بتنفس أنفي هادئ دون تعجل أو إجهاد',
    },
    bathe_stillness: {
      label: 'استحمام الاعتدال · توازن السكون',
      shortRule: 'نقطة التوازن: أوقف المجهود واسترح في حضور ذهني هادئ',
    },
    retreat_yin: {
      label: 'تراجع الين · هبوط مطمئن',
      shortRule: 'هدئ حرارة التشتت بزفير طويل وبطيء نحو السكينة',
    },
  },
  hi: {
    advance_yang: {
      label: 'यांग आरोहण · सौम्य उभार',
      shortRule: 'धीमी और सहज नासिका श्वास से शांत स्पष्टता जगाएँ',
    },
    bathe_stillness: {
      label: 'संध्या स्नान · शांत संतुलन',
      shortRule: 'समभाव बिंदु: प्रयास रोकें और निश्चल सजगता में विश्राम करें',
    },
    retreat_yin: {
      label: 'यिन अवरोहण · शीतल विश्राम',
      shortRule: 'लंबे शांत प्रश्वास से मन की ऊष्मा को शांत स्थिरता में लाएँ',
    },
  },
  th: {
    advance_yang: {
      label: 'เดินไฟหยาง · อุ่นขึ้นอย่างนุ่มนวล',
      shortRule: 'ปลุกความกระจ่างใสด้วยการหายใจทางจมูกอย่างช้าและสม่ำเสมอ',
    },
    bathe_stillness: {
      label: 'อาบแสงสมดุล · พักนิ่งสงบ',
      shortRule: 'จุดกึ่งกลางสมดุล: วางความพยายามลงแล้วพักในสติอันสงบใส',
    },
    retreat_yin: {
      label: 'ถอยอิน · ผ่อนคลายเย็นลง',
      shortRule: 'ระบายความร้อนเร่งรีบด้วยลมหายใจออกยาวสู่ความสงบนิ่ง',
    },
  },
  vi: {
    advance_yang: {
      label: 'Tiến Dương Hỏa · Ấm Dịu',
      shortRule: 'Đánh thức sự sáng suốt bằng hơi thở mũi chậm rãi, đều đặn',
    },
    bathe_stillness: {
      label: 'Mộc Dục · Tĩnh Lặng Quân Bình',
      shortRule: 'Điểm cân bằng: buông bỏ gắng sức và an trú trong tỉnh thức',
    },
    retreat_yin: {
      label: 'Thoái Âm Phù · Lắng Dịu Êm',
      shortRule: 'Thở ra chậm dài để hạ hỏa tâm trí và trở về bình yên',
    },
  },
  id: {
    advance_yang: {
      label: 'Naikkan Yang · Hangat Lembut',
      shortRule: 'Tumbuhkan kejernihan perlahan lewat napas hidung yang tenang',
    },
    bathe_stillness: {
      label: 'Basuh Seimbang · Hening Tenang',
      shortRule: 'Titik keseimbangan: hentikan paksaan dan berdiam dalam kesadaran tenang',
    },
    retreat_yin: {
      label: 'Surutkan Yin · Turun Sejuk',
      shortRule: 'Tenangkan gejolak pikiran lewat embusan napas panjang menuju sunyi',
    },
  },
};

export const CANTONGQI_DAILY_ANCHOR_I18N: Record<
  CantongqiTheoryExtendedLocale,
  Record<CantongqiDailyAnchorId, LocalizedCantongqiAnchor>
> = {
  ja: {
    morning_zhun: {
      title: '朝の屯・穏やかな始動',
      subtitle: '5–9時：焦らず優しく心身を目覚めさせ、今日の清らかな一念を定める',
    },
    noon_gou: {
      title: '正午の姤・クールダウンと過午の門',
      subtitle: '11–13時：日中の昂ぶりを鎮め、穏やかに午後の断食モードへ移行する',
    },
    dusk_bath: {
      title: '夕暮れの沐浴・手放して洗う',
      subtitle: '17–19時：呼吸を操らず自然に任せ、夜へ向けて一日の疲れを洗い流す',
    },
    night_seal: {
      title: '夜の蒙・封炉と熟睡の準備',
      subtitle: '19–23時：長い呼気で夜間の食欲や雑念を手放し、深い眠りへ整える',
    },
  },
  ko: {
    morning_zhun: {
      title: '아침 둔괘 · 고요한 시작',
      subtitle: '05–09시: 서두르지 않고 몸과 마음을 깨워 오늘의 맑은 다짐을 세웁니다',
    },
    noon_gou: {
      title: '정오 구괘 · 열기 식히기와 오후 절식 문',
      subtitle: '11–13시: 한낮의 들뜬 열기를 가라앉히고 차분히 오후 공복에 듭니다',
    },
    dusk_bath: {
      title: '해질녘 목욕 · 힘 빼고 씻어내기',
      subtitle: '17–19시: 호흡을 억지로 조절하지 않고 고요히 하루의 피로를 씻어냅니다',
    },
    night_seal: {
      title: '밤 몽괘 · 봉로와 숙면 준비',
      subtitle: '19–23시: 길고 부드러운 날숨으로 야식 충동과 잡념을 내려놓고 숙면을 돕습니다',
    },
  },
  fr: {
    morning_zhun: {
      title: 'Zhun du Matin · Éveil Paisible',
      subtitle: '5h–9h : Réveillez-vous sans hâte et ancrez une intention claire pour la journée',
    },
    noon_gou: {
      title: 'Gou de Midi · Fraîcheur & Porte du Jeûne',
      subtitle: '11h–13h : Apaisez l’élan de la mi-journée et entrez sereinement dans le jeûne',
    },
    dusk_bath: {
      title: 'Bain du Soir · Débrancher & Laver',
      subtitle: '17h–19h : Respirez sans effort pour dissoudre la tension de la journée',
    },
    night_seal: {
      title: 'Sceau de Nuit · Préparer le Sommeil Profond',
      subtitle: '19h–23h : De longues expirations apaisent les envies tardives et préparent la nuit',
    },
  },
  de: {
    morning_zhun: {
      title: 'Morgen-Zhun · Ruhiger Auftakt',
      subtitle: '5–9 Uhr: Sanft und ohne Hektik erwachen und eine klare Tagesabsicht setzen',
    },
    noon_gou: {
      title: 'Mittags-Gou · Abkühlen & Fastentor',
      subtitle: '11–13 Uhr: Mittagshitze beruhigen und gelassen in die Nachmittagsfastenzeit gleiten',
    },
    dusk_bath: {
      title: 'Abendbad · Abschalten & Lösen',
      subtitle: '17–19 Uhr: Mühelos atmen und den Ballast des Arbeitstages vor der Nacht abwaschen',
    },
    night_seal: {
      title: 'Nachtsiegel · Tiefer Schlaf',
      subtitle: '19–23 Uhr: Lange ruhige Ausatmungen lösen späten Appetit und bereiten tiefen Schlaf',
    },
  },
  pt: {
    morning_zhun: {
      title: 'Zhun da Manhã · Ignição Serena',
      subtitle: '5h–9h: Desperte sem pressa e firme uma intenção clara para o dia',
    },
    noon_gou: {
      title: 'Gou do Meio-Dia · Calma & Portal do Jejum',
      subtitle: '11h–13h: Esfrie o ritmo do meio-dia e entre com leveza no jejum da tarde',
    },
    dusk_bath: {
      title: 'Banho do Ocaso · Desconectar & Lavar',
      subtitle: '17h–19h: Respire sem esforço para dissolver a tensão do dia antes da noite',
    },
    night_seal: {
      title: 'Selo Noturno · Preparo do Sono Profundo',
      subtitle: '19h–23h: Expirações longas acalmam vontades noturnas e preparam um sono profundo',
    },
  },
  it: {
    morning_zhun: {
      title: 'Zhun del Mattino · Risveglio Calmo',
      subtitle: '5–9: Svegliati senza fretta e fissa un’intenzione limpida per la giornata',
    },
    noon_gou: {
      title: 'Gou di Mezzogiorno · Freschezza & Soglia del Digiuno',
      subtitle: '11–13: Raffredda l’impeto di mezzodì ed entra con calma nel digiuno pomeridiano',
    },
    dusk_bath: {
      title: 'Bagno del Tramonto · Staccare & Sciogliere',
      subtitle: '17–19: Respira senza sforzo per lavare via la tensione della giornata',
    },
    night_seal: {
      title: 'Sigillo Notturno · Prep al Sonno Profondo',
      subtitle: '19–23: Lunghe espirazioni sciolgono le voglie serali e preparano un sonno profondo',
    },
  },
  ru: {
    morning_zhun: {
      title: 'Утро Чжунь · Спокойный Старт',
      subtitle: '5–9 ч: Просыпайтесь без спешки и задайте одно ясное намерение на день',
    },
    noon_gou: {
      title: 'Полдень Гоу · Прохлада и Врата Поста',
      subtitle: '11–13 ч: Охладите полуденный пыл и спокойно войдите в послеполуденный пост',
    },
    dusk_bath: {
      title: 'Вечернее Омовение · Отпустить Напряжение',
      subtitle: '17–19 ч: Дышите свободно без контроля, смывая дневную усталость перед ночью',
    },
    night_seal: {
      title: 'Ночная Печать · Подготовка ко Сну',
      subtitle: '19–23 ч: Долгий мягкий выдох растворяет вечерний голод и готовит к глубокому сну',
    },
  },
  ar: {
    morning_zhun: {
      title: 'صباح تشون · انطلاقة هادئة',
      subtitle: '5–9 ص: استيقظ بلطف دون عجلة وثبّت نية صافية ليومك',
    },
    noon_gou: {
      title: 'ظهيرة غو · تبريد وبوابة الصيام',
      subtitle: '11 ص–1 م: هدّئ حدة منتصف النهار وانتقل بسلاسة إلى صيام ما بعد الظهر',
    },
    dusk_bath: {
      title: 'غسق السكون · فك الارتباط والتنقية',
      subtitle: '5–7 م: تنفس بلا تكلف لتغسل توتر يوم العمل قبل حلول الليل',
    },
    night_seal: {
      title: 'ختم الليل · تهيئة لنوم عميق',
      subtitle: '7–11 م: الزفير الطويل المريح يهدئ رغبات السهر ويهيئ لنوم هانئ',
    },
  },
  hi: {
    morning_zhun: {
      title: 'प्रातः चुन · शांत आरंभ',
      subtitle: '5–9 बजे: बिना जल्दबाजी कोमलता से जागें और दिन का एक स्पष्ट संकल्प तय करें',
    },
    noon_gou: {
      title: 'मध्याह्न गौ · शीतलता व उपवास द्वार',
      subtitle: '11–1 बजे: दोपहर की उग्रता शांत करें और सहजता से अपराह्न उपवास में प्रवेश करें',
    },
    dusk_bath: {
      title: 'संध्या स्नान · विश्राम व शुद्धि',
      subtitle: '5–7 बजे: बिना प्रयास सहज श्वास से रात से पहले दिन भर का तनाव धो दें',
    },
    night_seal: {
      title: 'रात्रि मुद्रा · गहरी नींद की तैयारी',
      subtitle: '7–11 बजे: लंबे शांत प्रश्वास देर रात की लालसा मिटाकर गहरी नींद के लिए तैयार करते हैं',
    },
  },
  th: {
    morning_zhun: {
      title: 'ยามเช้าฉุน · เริ่มต้นอย่างสงบ',
      subtitle: '5–9 น.: ตื่นอย่างอ่อนโยนไม่เร่งรีบ และตั้งเจตนาที่ชัดเจนให้วันนี้',
    },
    noon_gou: {
      title: 'ยามเที่ยงโก้ว · คลายร้อนสู่ประตูถือศีลอด',
      subtitle: '11–13 น.: ลดความเร่าร้อนยามเที่ยงและก้าวเข้าสู่การอดอาหารช่วงบ่ายอย่างนุ่มนวล',
    },
    dusk_bath: {
      title: 'อาบแสงยามเย็น · วางภาระและชำระใจ',
      subtitle: '17–19 น.: หายใจอย่างเป็นธรรมชาติเพื่อชะล้างความตึงเครียดตลอดวันก่อนค่ำ',
    },
    night_seal: {
      title: 'ผนึกยามค่ำ · เตรียมหลับลึก',
      subtitle: '19–23 น.: ผ่อนลมหายใจออกยาวเพื่อคลายความอยากอาหารยามดึกและเตรียมหลับสนิท',
    },
  },
  vi: {
    morning_zhun: {
      title: 'Sáng Truân · Khởi Tâm An Tĩnh',
      subtitle: '5–9g: Thức dậy nhẹ nhàng không vội vã và giữ một ý niệm sáng rõ cho hôm nay',
    },
    noon_gou: {
      title: 'Ngọ Cấu · Hạ Nhiệt & Cửa Nhịn Ăn',
      subtitle: '11–13g: Dịu bớt sức nóng giữa trưa và nhẹ nhàng bước vào giờ ngọ bất thực',
    },
    dusk_bath: {
      title: 'Hoàng Hôn Mộc Dục · Buông Thư & Gột Rửa',
      subtitle: '17–19g: Thở tự nhiên không gượng ép để gột sạch căng thẳng cả ngày trước đêm',
    },
    night_seal: {
      title: 'Đêm Mông · Thu Lò Ngủ Sâu',
      subtitle: '19–23g: Thở ra chậm dài giúp tan cơn thèm ăn đêm và đưa vào giấc ngủ sâu',
    },
  },
  id: {
    morning_zhun: {
      title: 'Pagi Zhun · Awal yang Tenang',
      subtitle: '5–9 pagi: Bangun perlahan tanpa tergesa dan teguhkan satu niat jernih hari ini',
    },
    noon_gou: {
      title: 'Siang Gou · Sejuk & Gerbang Puasa',
      subtitle: '11–13: Redakan panas tengah hari dan masuk perlahan ke masa puasa siang',
    },
    dusk_bath: {
      title: 'Senja Basuh · Lepaskan & Tenangkan',
      subtitle: '17–19: Bernapas alami tanpa paksaan untuk membasuh penat seharian sebelum malam',
    },
    night_seal: {
      title: 'Segel Malam · Siap Tidur Lelap',
      subtitle: '19–23: Embusan panjang meredakan keinginan makan malam dan menyiapkan tidur pulas',
    },
  },
};

export const CANTONGQI_HEART_KIDNEY_STEP_I18N: Record<
  CantongqiTheoryExtendedLocale,
  Record<string, LocalizedCantongqiStepOrPrinciple>
> = {
  ja: {
    step_three_treasures: {
      title: '1. 三宝を守り、心火を鎮める',
      summary:
        '渇望や焦りは、心火が画面や雑音を追って外へ散ることで生じます。そっと目を閉じ通知を止め、静かに鼻呼吸することで、散っていた火が穏やかに収まります。',
    },
    step_huangpo_kanli: {
      title: '2. 中央の気づきで水火を交わらせる',
      summary:
        '無理に抑え込むのではなく、偏りのない穏やかな気づき（「黄婆」）を下腹部に添えます。温かい心火が腎水を温め、澄んだ静けさが自然と頭へ昇ります。',
    },
    step_fire_and_bath: {
      title: '3. 柔らかな火候・卯酉の沐浴と睡眠安全',
      summary:
        '始めだけ軽く意識を集め、8割は力まない温養に委ねます。5–7時・17–19時は呼吸操作を手放し、睡眠不足や息止めは厳禁（女性も柔息のみで安全に実践）。',
    },
  },
  ko: {
    step_three_treasures: {
      title: '1. 세 관문을 지켜 심화를 가라앉히기',
      summary:
        '갈망과 조급함은 심화가 화면과 소음을 쫓아 바깥으로 흩어질 때 일어납니다. 눈을 부드럽게 감고 알림을 끈 채 코로 고요히 숨 쉬면 들뜬 불길이 저절로 잦아듭니다.',
    },
    step_huangpo_kanli: {
      title: '2. 중도의 알아차림으로 물과 불을 잇기',
      summary:
        '억지로 참기보다 치우침 없는 고요한 알아차림(‘황파’)을 아랫배에 부드럽게 둡니다. 내려온 온기가 신장의 고요함을 데우면 맑은 정신이 자연스레 떠오릅니다.',
    },
    step_fire_and_bath: {
      title: '3. 부드러운 불기운 · 묘유 목욕과 수면 안전',
      summary:
        '처음 잠시만 마음을 모은 뒤 80%는 힘 뺀 온화함으로 이어갑니다. 05–07시와 17–19시에는 호흡 조절을 멈추며, 수면 박탈이나 숨 참기는 피합니다(여성도 순한 호흡만 사용).',
    },
  },
  fr: {
    step_three_treasures: {
      title: '1. Garder les Trois Portes & Calmer le Feu du Cœur',
      summary:
        'Les envies et le stress naissent quand le Feu du Cœur poursuit écrans et bruits. Fermez doucement les yeux, coupez les notifications et respirez par le nez pour calmer la dispersion.',
    },
    step_huangpo_kanli: {
      title: '2. La Présence Centrale Unit Feu et Eau',
      summary:
        'Évitez toute crispation. Posez une attention calme et impartiale (« l’Entremetteuse Jaune ») dans le bas-ventre : la chaleur descendante apaise les Reins et élève une clarté sereine.',
    },
    step_fire_and_bath: {
      title: '3. Flamme Douce, Bains d’Équinoxe & Sommeil Sûr',
      summary:
        'Concentrez-vous brièvement au début, puis laissez 80 % de chaleur sans effort ; suspendez le contrôle du souffle de 5h–7h et 17h–19h ; ne sacrifiez jamais le sommeil et ne bloquez jamais la respiration.',
    },
  },
  de: {
    step_three_treasures: {
      title: '1. Drei Tore hüten & Herzfeuer beruhigen',
      summary:
        'Verlangen und Unruhe entstehen, wenn das Herzfeuer Bildschirmen und Lärm nachjagt. Schließe sanft die Augen, schalte Hinweise stumm und atme ruhig durch die Nase.',
    },
    step_huangpo_kanli: {
      title: '2. Mittlere Achtsamkeit vereint Feuer & Wasser',
      summary:
        'Vermeide hartes Unterdrücken. Lass eine ruhige, unparteiische Wahrnehmung („Gelbe Vermittlerin“) im Unterbauch ruhen: Sanfte Wärme beruhigt die Nierenstille und hebt Klarheit empor.',
    },
    step_fire_and_bath: {
      title: '3. Sanfte Flamme, Dämmerungsbad & Schlafschutz',
      summary:
        'Nur zu Beginn kurz bündeln, dann 80 % mühelose Wärme; zwischen 5–7 Uhr und 17–19 Uhr Atemkontrolle pausieren; niemals Schlaf opfern oder den Atem anhalten.',
    },
  },
  pt: {
    step_three_treasures: {
      title: '1. Guardar as Três Portas & Acalmar o Fogo do Coração',
      summary:
        'A compulsão e o estresse surgem quando o Fogo do Coração persegue telas e ruídos. Feche os olhos com suavidade, silencie alertas e respire pelo nariz para conter a dispersão.',
    },
    step_huangpo_kanli: {
      title: '2. Consciência Central Une Fogo e Água',
      summary:
        'Evite reprimir à força. Pouse uma atenção calma e imparcial (“Casamenteira Amarela”) no baixo-ventre: o calor sereno nutre a quietude dos Rins e eleva a lucidez.',
    },
    step_fire_and_bath: {
      title: '3. Chama Suave, Banho dos Crepúsculos & Sono Seguro',
      summary:
        'Foque apenas no início e siga 80% sem esforço; pause o controle respiratório das 5h–7h e 17h–19h; jamais sacrifique o sono nem prenda a respiração à força.',
    },
  },
  it: {
    step_three_treasures: {
      title: '1. Custodire le Tre Porte & Calmare il Fuoco del Cuore',
      summary:
        'Voglie e stress nascono quando il Fuoco del Cuore insegue schermi e rumori. Chiudi dolcemente gli occhi, silenzia le notifiche e respira dal naso per raccogliere il calore.',
    },
    step_huangpo_kanli: {
      title: '2. La Presenza Centrale Unisce Fuoco e Acqua',
      summary:
        'Niente forzature rigide. Posa una consapevolezza calma e imparziale («Mediatrice Gialla») nel basso ventre: il calore scende a nutrire la quiete dei Reni e la lucidità sale.',
    },
    step_fire_and_bath: {
      title: '3. Fiamma Gentile, Bagni d’Equinozio & Sonno Sicuro',
      summary:
        'Concentrati brevemente all’inizio, poi 80% calore naturale; sospendi il controllo del respiro dalle 5–7 e 17–19; mai togliere ore al sonno o trattenere il respiro con forza.',
    },
  },
  ru: {
    step_three_treasures: {
      title: '1. Оберегать Три Врата и успокоить Огонь Сердца',
      summary:
        'Тяга и тревога вспыхивают, когда Огонь Сердца устремляется вовне за экранами и шумом. Мягко закройте глаза, отключите уведомления и дышите носом, возвращая жар внутрь.',
    },
    step_huangpo_kanli: {
      title: '2. Срединное внимание соединяет Огонь и Воду',
      summary:
        'Откажитесь от жёсткого подавления. Удерживайте спокойное беспристрастное внимание («Жёлтая Сваха») внизу живота: нисходящее тепло питает покой Почек, а ясность мягко поднимается.',
    },
    step_fire_and_bath: {
      title: '3. Мягкое пламя, омовение и защита сна',
      summary:
        'Соберитесь лишь в начале, затем 80% практики — лёгкое тепло без усилия; с 5–7 и 17–19 отпускайте контроль дыхания; никогда не жертвуйте сном и не задерживайте дыхание силой.',
    },
  },
  ar: {
    step_three_treasures: {
      title: '1. حراسة الأبواب الثلاثة وتهدئة نار القلب',
      summary:
        'تشتعل الرغبات والقلق حين تلاحق نار القلب الشاشات والضوضاء. أغمض عينيك بلطف، وأصمت الإشعارات، وتنفس من الأنف حتى يتوقف تشتت الحرارة.',
    },
    step_huangpo_kanli: {
      title: '2. الوعي المركزي يجمع بين النار والماء',
      summary:
        'تجنب الكبت القسري. أرح وعياً هادئاً متوازناً أسفل البطن: الدفء الهابط يسكّن صفاء الكلى، فيرتقي الصفاء الذهني بسلاسة.',
    },
    step_fire_and_bath: {
      title: '3. شعلة لطيفة، استحمام الاعتدال وسلامة النوم',
      summary:
        'ركّز برفق في البداية ثم اترك 80٪ من الجلسة في سكينة بلا تكلف؛ أوقف التحكم بالتنفس من 5–7 صباحاً ومساءً؛ ولا تحرم نفسك النوم أو تحبس النفس أبداً.',
    },
  },
  hi: {
    step_three_treasures: {
      title: '1. तीन द्वार सँभालें व हृदय-अग्नि शांत करें',
      summary:
        'लालसा और तनाव तब बढ़ते हैं जब हृदय-अग्नि बाहर स्क्रीन और शोर के पीछे भागती है। कोमलता से आँखें मूँदें, सूचनाएँ बंद करें और नासिका से शांत श्वास लें।',
    },
    step_huangpo_kanli: {
      title: '2. मध्यस्थ सजगता अग्नि और जल को मिलाती है',
      summary:
        'बलपूर्वक दमन न करें। नाभि के नीचे शांत, निष्पक्ष सजगता टिकाएँ: नीचे उतरती उष्मा वृक्क की स्थिरता को शांत करती है और मन में सहज निर्मलता उठती है।',
    },
    step_fire_and_bath: {
      title: '3. सौम्य अग्नि, संध्या स्नान व सुरक्षित निद्रा',
      summary:
        'शुरुआत में हल्का ध्यान दें, फिर 80% समय बिना प्रयास उष्मा में रहें; सुबह-शाम 5–7 बजे श्वास नियंत्रण छोड़ दें; नींद कम न करें और साँस रोककर जोर न लगाएँ।',
    },
  },
  th: {
    step_three_treasures: {
      title: '1. รักษาสามทวารและดับไฟใจให้สงบ',
      summary:
        'ความอยากและความเครียดเกิดขึ้นเมื่อไฟใจวิ่งตามหน้าจอและเสียงรบกวน ลองหลับตาเบาๆ ปิดเสียงแจ้งเตือน แล้วหายใจทางจมูกอย่างนุ่มนวลเพื่อรวมไฟกลับคืน',
    },
    step_huangpo_kanli: {
      title: '2. สติที่สมดุลเชื่อมไฟและน้ำให้กลมกลืน',
      summary:
        'ไม่ต้องฝืนกดข่ม เพียงวางสติอันเป็นกลางอย่างอ่อนโยนไว้ที่ท้องน้อย ความอบอุ่นที่เคลื่อนลงจะปลอบประโลมความนิ่งของไต และความกระจ่างใสจะค่อยๆ หล่อเลี้ยงจิตใจ',
    },
    step_fire_and_bath: {
      title: '3. ไฟอ่อน อาบแสงสมดุล และความปลอดภัยในการนอน',
      summary:
        'ตั้งจิตเพียงช่วงต้น จากนั้นปล่อยให้ 80% เป็นความอุ่นสบายไม่ฝืน วางการคุมลมหายใจช่วง 5–7 น. และ 17–19 น. ห้ามอดนอนหรือกลั้นลมหายใจโดยเด็ดขาด',
    },
  },
  vi: {
    step_three_treasures: {
      title: '1. Giữ Tam Bảo & Làm Dịu Tâm Hỏa',
      summary:
        'Cơn thèm và lo âu bùng lên khi tâm hỏa chạy theo màn hình và tiếng ồn. Nhẹ nhàng nhắm mắt, tắt thông báo và thở mũi êm ái để ngọn lửa phân tán lắng xuống.',
    },
    step_huangpo_kanli: {
      title: '2. Chánh Niệm Trung Hòa Giao Kết Thủy Hỏa',
      summary:
        'Không gồng mình đè nén. Đặt sự tỉnh thức êm dịu, không thiên lệch ở bụng dưới: hơi ấm đi xuống sưởi tĩnh lặng thận thủy, giúp trí óc sáng trong tự nhiên.',
    },
    step_fire_and_bath: {
      title: '3. Văn Hỏa Dịu, Mộc Dục Mão Dậu & Ngủ Đủ Giấc',
      summary:
        'Chỉ tập trung nhẹ lúc đầu, 80% còn lại giữ ấm tự nhiên không gắng sức; buông điều tức lúc 5–7g sáng và chiều; tuyệt đối không thức khuya hay nín thở.',
    },
  },
  id: {
    step_three_treasures: {
      title: '1. Jaga Tiga Gerbang & Tenangkan Api Hati',
      summary:
        'Keinginan dan stres muncul saat Api Hati mengejar layar dan kebisingan luar. Pejamkan mata perlahan, senyapkan notifikasi, dan bernapas lewat hidung agar api yang berpencar mereda.',
    },
    step_huangpo_kanli: {
      title: '2. Kesadaran Tengah Menyatukan Api & Air',
      summary:
        'Hindari menahan dengan paksa. Istirahatkan kesadaran tenang yang seimbang di perut bawah: hangat yang turun menenangkan hening Ginjal sementara kejernihan naik lembut.',
    },
    step_fire_and_bath: {
      title: '3. Nyala Lembut, Basuh Senja-Fajar & Tidur Aman',
      summary:
        'Fokus singkat di awal, lalu 80% kehangatan tanpa paksa; jeda pengaturan napas pukul 5–7 pagi & sore; jangan kurangi tidur atau menahan napas dengan keras.',
    },
  },
};

export const CANTONGQI_CORE_PRINCIPLE_I18N: Record<
  CantongqiTheoryExtendedLocale,
  Record<string, LocalizedCantongqiStepOrPrinciple>
> = {
  ja: {
    twelve_hexagrams: {
      title: '1. 十二消息卦（概日リズムの鏡）',
      summary:
        '24時間を深夜〜正午の「陽の伸び」と正午〜深夜の「陰の収まり」に分けて捉えることで、日々のリズムが生理的リズムに寄り添います。',
    },
    fire_timing: {
      title: '2. 進陽火と退陰符（穏やかな文火）',
      summary:
        '安全なやさしい呼吸法として整理：午前は無理のない鼻吸気で明晰さを養い、午後は長い呼気でストレスを鎮めます。息止めは不要です。',
    },
    mao_you_bath: {
      title: '3. 卯酉の沐浴（朝夕のひと休み）',
      summary:
        '朝5–7時と夕方17–19時は昼夜の境界。呼吸を良くしようと力むのをやめ、ただ開かれた自然な気づきの中に安らぎます。',
    },
    zhun_meng_fasting: {
      title: '4. 朝の屯・夜の蒙と NoonFast',
      summary:
        '正午（姤卦・11–13時）は午前の活動から午後の節制へ切り替わるちょうど境目。過午不食の NoonFast リズムと美しく重なります。',
    },
  },
  ko: {
    twelve_hexagrams: {
      title: '1. 십이소식괘 (하루 생체리듬의 거울)',
      summary:
        '하루 24시간을 자정~정오의 상승하는 양기와 정오~자정의 가라앉는 음기로 나누어 일과가 자연스레 생체 리듬과 맞물리게 합니다.',
    },
    fire_timing: {
      title: '2. 진양화와 퇴음부 (부드러운 불기운)',
      summary:
        '누구나 안전하게 따라 할 수 있는 호흡법으로 다듬었습니다. 오전에는 편안한 들숨으로 맑아지고, 오후에는 긴 날숨으로 긴장을 낮춥니다.',
    },
    mao_you_bath: {
      title: '3. 묘유 목욕 (새벽과 황혼의 쉼표)',
      summary:
        '05–07시와 17–19시는 밤과 낮이 교차하는 시간입니다. 호흡을 통제하려는 애씀을 멈추고 열린 알아차림 속에 그대로 쉬어 줍니다.',
    },
    zhun_meng_fasting: {
      title: '4. 아침 둔괘 · 저녁 몽괘와 NoonFast',
      summary:
        '정오(구괘·11–13시)는 오전의 활력에서 오후의 절제로 넘어가는 정확한 전환점으로, 정오 이후 금식을 실천하는 NoonFast와 꼭 맞닿아 있습니다.',
    },
  },
  fr: {
    twelve_hexagrams: {
      title: '1. Les 12 Hexagrammes (Miroir Circadien)',
      summary:
        'Organise les 24 heures entre montée du Yang (minuit à midi) et apaisement du Yin (midi à minuit) pour accorder vos habitudes à votre biologie.',
    },
    fire_timing: {
      title: '2. Montée Yang & Retrait Yin (Flamme Douce)',
      summary:
        'Simplifié en respiration sûre et douce : inspirations calmes le matin pour la clarté ; longues expirations le soir pour relâcher la pression sans tension.',
    },
    mao_you_bath: {
      title: '3. Bains de Mao & You (Pauses d’Équinoxe)',
      summary:
        'De 5h–7h et 17h–19h, le jour équilibre la nuit : cessez d’optimiser votre souffle et reposez simplement dans une présence ouverte et naturelle.',
    },
    zhun_meng_fasting: {
      title: '4. Zhun à l’Aube, Meng au Soir & NoonFast',
      summary:
        'Midi (Gou, 11h–13h) marque exactement la bascule de l’élan matinal vers la retenue du soir — en harmonie directe avec le jeûne NoonFast.',
    },
  },
  de: {
    twelve_hexagrams: {
      title: '1. Die 12 Gezeiten-Hexagramme (Biorhythmus)',
      summary:
        'Gliedert den 24-Stunden-Tag in aufsteigendes Yang (Mitternacht bis Mittag) und kühlendes Yin (Mittag bis Mitternacht) im Einklang mit der Biologie.',
    },
    fire_timing: {
      title: '2. Yang mehren & Yin mildern (Sanfte Glut)',
      summary:
        'Als sichere, milde Atemübung vereinfacht: ruhige Morgeneinatmungen für Klarheit; längere Abendausatmungen zum Stressabbau ohne Druck.',
    },
    mao_you_bath: {
      title: '3. Mao- & You-Bad (Dämmerungspausen)',
      summary:
        'Zwischen 5–7 Uhr und 17–19 Uhr halten Licht und Dunkel sich die Waage: Höre auf, den Atem zu steuern, und ruhe in offener Achtsamkeit.',
    },
    zhun_meng_fasting: {
      title: '4. Morgen-Zhun, Abend-Meng & NoonFast',
      summary:
        'Die Mittagszeit (Gou, 11–13 Uhr) bildet den genauen Übergang von morgendlicher Tatkraft zu abendlicher Zurückhaltung — passend zu NoonFast.',
    },
  },
  pt: {
    twelve_hexagrams: {
      title: '1. Os 12 Hexagramas (Espelho Circadiano)',
      summary:
        'Mapeia as 24 horas entre o Yang ascendente (meia-noite ao meio-dia) e o Yin sereno (meio-dia à meia-noite) para alinhar rotina e biologia.',
    },
    fire_timing: {
      title: '2. Avançar Yang & Recolher Yin (Chama Suave)',
      summary:
        'Simplificado em respiração suave e segura: inspirações tranquilas de manhã para lucidez; expirações mais longas à noite para dissolver o estresse.',
    },
    mao_you_bath: {
      title: '3. Banhos de Mao & You (Pausas de Equinócio)',
      summary:
        'Das 5h–7h e 17h–19h a luz equivale à sombra: pare de controlar a respiração e apenas descanse numa presença aberta e natural.',
    },
    zhun_meng_fasting: {
      title: '4. Zhun ao Alvor, Meng ao Ocaso & NoonFast',
      summary:
        'O meio-dia (Gou, 11h–13h) marca a virada exata do vigor matinal para o recolhimento vespertino — alinhado diretamente ao método NoonFast.',
    },
  },
  it: {
    twelve_hexagrams: {
      title: '1. I 12 Esagrammi di Marea (Specchio Circadiano)',
      summary:
        'Organizza le 24 ore tra ascesa Yang (da mezzanotte a mezzogiorno) e quiete Yin (da mezzogiorno a mezzanotte) in sintonia con la tua biologia.',
    },
    fire_timing: {
      title: '2. Avanzare Yang & Ritirare Yin (Fiamma Gentile)',
      summary:
        'Respirazione sicura e naturale: inspirazioni calme al mattino per la lucidità; lunghe espirazioni la sera per sciogliere lo stress senza sforzi.',
    },
    mao_you_bath: {
      title: '3. Bagni di Mao & You (Pause d’Equinozio)',
      summary:
        'Dalle 5–7 e dalle 17–19 luce e buio si equivalgono: smetti di correggere il respiro e riposa semplicemente nella consapevolezza aperta.',
    },
    zhun_meng_fasting: {
      title: '4. Zhun all’Alba, Meng a Sera & NoonFast',
      summary:
        'Mezzogiorno (Gou, 11–13) segna il passaggio esatto dal vigore mattutino alla misura serale — unendosi perfettamente alla pratica NoonFast.',
    },
  },
  ru: {
    twelve_hexagrams: {
      title: '1. Двенадцать гексаграмм прилива (циркадное зеркало)',
      summary:
        'Делит сутки на восходящий Ян (от полуночи до полудня) и охлаждающий Инь (от полудня до полуночи), согласуя режим дня с физиологией.',
    },
    fire_timing: {
      title: '2. Подъём Ян и отход Инь (мягкое пламя)',
      summary:
        'Упрощено до безопасного мягкого дыхания: спокойный утренний вдох даёт ясность, долгий вечерний выдох снимает напряжение без задержек и усилий.',
    },
    mao_you_bath: {
      title: '3. Омовения Мао и Ю (паузы равноденствия)',
      summary:
        'В 5–7 и 17–19 часов свет и тьма равны: перестаньте управлять дыханием и просто покойтесь в открытом, естественном внимании.',
    },
    zhun_meng_fasting: {
      title: '4. Утренний Чжунь, вечерний Мэн и NoonFast',
      summary:
        'Полдень (Гоу, 11–13 ч) обозначает точный переход от утренней бодрости к вечернему воздержанию — в прямом созвучии с режимом NoonFast.',
    },
  },
  ar: {
    twelve_hexagrams: {
      title: '1. الهيكساغرامات الاثنا عشر (مرآة الساعة البيولوجية)',
      summary:
        'ترتب ساعات اليوم بين صعود اليانغ (من منتصف الليل للظهر) وهدوء الين (من الظهر لمنتصف الليل) لتنسجم عاداتك مع الإيقاع الحيوي.',
    },
    fire_timing: {
      title: '2. إيقاد اليانغ وتهدئة الين (شعلة لطيفة)',
      summary:
        'تم تبسيطها لتنفس آمن وهادئ: شهيق صباحي متمهل للصفاء، وزفير مسائي أطول لتبريد التوتر دون أي حبس أو إجهاد للنفس.',
    },
    mao_you_bath: {
      title: '3. استحمام الفجر والغسق (توقفات الاعتدال)',
      summary:
        'من 5–7 صباحاً و5–7 مساءً يتعادل النور والظلام: توقف عن التحكم بالتنفس واسترح ببساطة في حضور طبيعي منفتح.',
    },
    zhun_meng_fasting: {
      title: '4. تشون الفجر، ومنغ المساء و NoonFast',
      summary:
        'يمثل منتصف النهار (غو 11 ص–1 م) نقطة التحول الدقيقة من نشاط الصباح إلى ضبط المساء، متوافقاً تماماً مع صيام NoonFast.',
    },
  },
  hi: {
    twelve_hexagrams: {
      title: '1. बारह ज्वार षट्कोण (दैनिक जैविक दर्पण)',
      summary:
        '24 घंटे को बढ़ते यांग (मध्यरात्रि से दोपहर) और शीतल होते यिन (दोपहर से मध्यरात्रि) में बाँटकर दिनचर्या को शरीर के स्वाभाविक ताल से जोड़ता है।',
    },
    fire_timing: {
      title: '2. यांग वर्धन व यिन शमन (सौम्य ज्योति)',
      summary:
        'सुरक्षित व सरल श्वास अभ्यास: सुबह स्पष्टता के लिए सहज अंतःश्वास; शाम को तनाव शांत करने के लिए लंबा प्रश्वास—बिना किसी ज़ोर या श्वास-रोक के।',
    },
    mao_you_bath: {
      title: '3. माओ व यू स्नान (संध्या विराम)',
      summary:
        'सुबह 5–7 और शाम 5–7 बजे दिन-रात सम होते हैं: श्वास नियंत्रित करना छोड़ दें और खुले, सहज बोध में शांत विश्राम करें।',
    },
    zhun_meng_fasting: {
      title: '4. प्रातः चुन, संध्या मेंग और NoonFast',
      summary:
        'दोपहर (गौ, 11–1 बजे) सुबह की सक्रियता से शाम के संयम की सटीक संधि है—जो NoonFast के मध्याह्नोत्तर उपवास से सीधे जुड़ती है।',
    },
  },
  th: {
    twelve_hexagrams: {
      title: '1. สิบสองฉัตรลักษณ์ (กระจกนาฬิกาชีวภาพ)',
      summary:
        'แบ่ง 24 ชั่วโมงเป็นช่วงหยางเติบโต (เที่ยงคืนถึงเที่ยงวัน) และอินสงบเย็น (เที่ยงวันถึงเที่ยงคืน) เพื่อให้กิจวัตรสอดคล้องกับร่างกาย',
    },
    fire_timing: {
      title: '2. เดินไฟหยางและถอยอิน (ไฟอ่อนปลอดภัย)',
      summary:
        'ปรับเป็นลมหายใจที่ปลอดภัยและนุ่มนวล: ช่วงเช้าหายใจเข้าอย่างสบายเพื่อความแจ่มใส ช่วงบ่าย-เย็นหายใจออกยาวเพื่อคลายเครียดโดยไม่กลั้นลม',
    },
    mao_you_bath: {
      title: '3. อาบแสงยามเช้า-เย็น (จุดหยุดพักสมดุล)',
      summary:
        'ช่วง 5–7 น. และ 17–19 น. กลางวันกับกลางคืนเสมอกัน: วางการบังคับลมหายใจ แล้วพักอยู่ในความตระหนักรู้อย่างเปิดกว้างเป็นธรรมชาติ',
    },
    zhun_meng_fasting: {
      title: '4. ยามเช้าฉุน ค่ำเมิ่ง และ NoonFast',
      summary:
        'ยามเที่ยง (โก้ว 11–13 น.) คือจุดเปลี่ยนพอดีจากความกระฉับกระเฉงช่วงเช้าสู่ความสำรวมยามเย็น ซึ่งรับกันอย่างลงตัวกับการถือศีลอด NoonFast',
    },
  },
  vi: {
    twelve_hexagrams: {
      title: '1. Mười Hai Quẻ Tiêu Tức (Gương Nhịp Sinh Học)',
      summary:
        'Chia 24 giờ thành nửa Dương trưởng (nửa đêm tới trưa) và nửa Âm lắng (trưa tới nửa đêm) giúp nếp sinh hoạt khớp nhịp tự nhiên cơ thể.',
    },
    fire_timing: {
      title: '2. Tiến Dương Hỏa & Thoái Âm Phù (Văn Hỏa Dịu)',
      summary:
        'Đơn giản hóa thành bài thở nhẹ an toàn: buổi sáng hít nhẹ cho tỉnh táo; chiều tối thở ra dài để dịu căng thẳng—không nín thở gắng sức.',
    },
    mao_you_bath: {
      title: '3. Mộc Dục Giờ Mão & Dậu (Điểm Dừng Chuyển Giao)',
      summary:
        'Từ 5–7g sáng và 17–19g chiều, ngày đêm cân bằng: buông việc điều chỉnh hơi thở và chỉ an trú tự nhiên trong tỉnh thức rộng mở.',
    },
    zhun_meng_fasting: {
      title: '4. Sáng Truân, Tối Mông & NoonFast',
      summary:
        'Giờ Ngọ (Cấu, 11–13g) là ranh giới chuyển từ năng động buổi sáng sang thu liễm buổi chiều—hòa hợp trọn vẹn cùng nhịp nhịn ăn NoonFast.',
    },
  },
  id: {
    twelve_hexagrams: {
      title: '1. 12 Heksagram Pasang Surut (Cermin Sirkadian)',
      summary:
        'Memetakan 24 jam menjadi naiknya Yang (tengah malam ke siang) dan turunnya Yin (siang ke tengah malam) agar rutinitas selaras dengan biologi.',
    },
    fire_timing: {
      title: '2. Naikkan Yang & Surutkan Yin (Api Lembut)',
      summary:
        'Disederhanakan menjadi olah napas aman dan lembut: tarik napas pagi yang tenang untuk kejernihan; embusan sore yang panjang untuk meredakan stres tanpa menahan napas.',
    },
    mao_you_bath: {
      title: '3. Basuh Mao & You (Jeda Ekuinoks)',
      summary:
        'Pada pukul 5–7 pagi dan 5–7 sore, terang seimbang dengan gelap: hentikan pengaturan napas dan beristirahat dalam kesadaran alami yang terbuka.',
    },
    zhun_meng_fasting: {
      title: '4. Fajar Zhun, Senja Meng & NoonFast',
      summary:
        'Tengah hari (Gou, 11–13) menandai peralihan tepat dari semangat pagi ke ketenangan sore—selaras langsung dengan praktik puasa NoonFast.',
    },
  },
};

export const CANTONGQI_LUNAR_NAJIA_I18N: Record<
  CantongqiTheoryExtendedLocale,
  Record<CantongqiLunarPhaseId, LocalizedCantongqiLunarNaJiaTemplate>
> = {
  ja: {
    zhen_geng: {
      phaseTitleTemplate: '旧暦約{day}日 · 震庚（新月の三日月）',
      observation: '夕暮れの西空にほのかに浮かぶ三日月のように、新しい決意が静かに芽生えます。',
      guidance: '急がず優しく、清潔な生活習慣を再スタートするのに最適な時期です。',
    },
    dui_ding: {
      phaseTitleTemplate: '旧暦約{day}日 · 兑丁（上弦の月）',
      observation: '弓の弦のようにまっすぐ満ちていく半月。穏やかで安定した前進のときです。',
      guidance: '毎日の静坐を丁寧に続け、日中の節制と集中力を着実に育てましょう。',
    },
    qian_jia: {
      phaseTitleTemplate: '旧暦およそ{day}日 · 乾甲（満月）',
      observation: '澄んだ満月の夜——覚醒度や感情の揺れが自然と高まりやすい時期です。',
      guidance: '満月の前後はゆっくり長めの呼気で静坐し、心のざわつきや睡眠の浅さを防ぎましょう。',
    },
    xun_xin: {
      phaseTitleTemplate: '旧暦約{day}日 · 巽辛（更待月・明けの下弦へ）',
      observation: '夜明けに向けて光が少しずつ和らぎ、外へ押す力から内側を整える時期へ移ります。',
      guidance: '余分な予定を控え、夕方は涼やかで落ち着いた静坐を優先しましょう。',
    },
    gen_bing: {
      phaseTitleTemplate: '旧暦約{day}日 · 艮丙（下弦の月）',
      observation: '山の静寂のとき：喧騒から一歩引き、急がない静けさに心身を委ねましょう。',
      guidance: '言葉少なに争いを避け、早めの回復睡眠を最優先に整えます。',
    },
    kun_yi: {
      phaseTitleTemplate: '旧暦約{day}日 · 坤乙（晦・新月前の深い休息）',
      observation: '闇夜の静けさが深い休養を包み込み、次の新しい月の巡りを健やかに準備します。',
      guidance: '身体の温めと早寝を心がけ、無理をせず静かに次の月齢を待ちましょう。',
    },
  },
  ko: {
    zhen_geng: {
      phaseTitleTemplate: '음력 약 {day}일 · 진경 (초승달)',
      observation: '해질녘 서쪽 하늘에 가늘게 떠오른 초승달처럼 새로운 다짐이 고요히 피어납니다.',
      guidance: '서두르지 않고 부드럽게 맑은 습관을 다시 시작하기에 가장 좋은 때입니다.',
    },
    dui_ding: {
      phaseTitleTemplate: '음력 약 {day}일 · 태정 (상현달)',
      observation: '먹줄처럼 반듯하게 차오른 반달, 차분하고 꾸준한 추진력이 이어지는 시기입니다.',
      guidance: '매일의 정좌를 꾸준히 이어가며 한낮의 절제력을 탄탄하게 다지세요.',
    },
    qian_jia: {
      phaseTitleTemplate: '음력 약 {day}일 · 건갑 (보름달)',
      observation: '환하게 꽉 찬 보름달 시기에는 각성도와 감정 기복이 자연스레 높아집니다.',
      guidance: '보름 전후에는 들뜸이나 불면을 막기 위해 더욱 느린 날숨 정좌를 챙겨 주세요.',
    },
    xun_xin: {
      phaseTitleTemplate: '음력 약 {day}일 · 손신 (기울어 가는 달)',
      observation: '새벽빛 속 달이 서서히 줄어들듯, 바깥으로 밀어붙이기보다 안을 가다듬는 흐름입니다.',
      guidance: '불필요한 일정을 줄이고 해질녘 차분한 정좌에 비중을 두세요.',
    },
    gen_bing: {
      phaseTitleTemplate: '음력 약 {day}일 · 간병 (하현달)',
      observation: '산처럼 고요한 멈춤의 시기: 소란에서 물러나 서두름 없는 침묵으로 몸을 회복하세요.',
      guidance: '말을 줄이고 다툼을 피하며 일찍 잠들어 깊은 회복 수면을 챙기세요.',
    },
    kun_yi: {
      phaseTitleTemplate: '음력 약 {day}일 · 곤을 (그믐 · 깊은 휴식)',
      observation: '그믐달의 고요한 어둠이 깊은 휴식을 감싸며 다음 달의 새 순환을 온전히 준비합니다.',
      guidance: '보온과 이른 취침을 우선하며 무리 없이 다음 달의 시작을 기다리세요.',
    },
  },
  fr: {
    zhen_geng: {
      phaseTitleTemplate: 'Jour Lunaire ~{day} · Zhen-Geng (Premier Croissant)',
      observation: 'Comme le fin croissant émergeant au crépuscule, un nouvel élan clair s’éveille doucement.',
      guidance: 'Idéal pour reprendre des habitudes saines tout en douceur et sans précipitation.',
    },
    dui_ding: {
      phaseTitleTemplate: 'Jour Lunaire ~{day} · Dui-Ding (Premier Quartier)',
      observation: 'Lune à demi éclairée, droite comme un cordeau : moment d’élan régulier et posé.',
      guidance: 'Maintenez vos méditations quotidiennes et consolidez la maîtrise du midi.',
    },
    qian_jia: {
      phaseTitleTemplate: 'Jour Lunaire ~{day} · Qian-Jia (Pleine Lune)',
      observation: 'Disque plein et lumineux : vigilance et intensité émotionnelle culminent naturellement.',
      guidance: 'Prévenez agitation ou mauvais sommeil près de la pleine lune grâce à de longues expirations.',
    },
    xun_xin: {
      phaseTitleTemplate: 'Jour Lunaire ~{day} · Xun-Xin (Lune Décroissante)',
      observation: 'La lumière décroît à l’aube : passez de l’action extérieure au raffinement intérieur.',
      guidance: 'Allégez les engagements superflus et privilégiez des pauses calmes le soir.',
    },
    gen_bing: {
      phaseTitleTemplate: 'Jour Lunaire ~{day} · Gen-Bing (Dernier Quartier)',
      observation: 'Calme de la montagne : prenez du recul sur le bruit et laissez le silence vous restaurer.',
      guidance: 'Parlez moins, apaisez les débats et donnez priorité à un sommeil précoce.',
    },
    kun_yi: {
      phaseTitleTemplate: 'Jour Lunaire ~{day} · Kun-Yi (Lune Noire · Repos)',
      observation: 'L’obscurité paisible de la nouvelle lune abrite un repos profond avant le prochain cycle.',
      guidance: 'Privilégiez chaleur, coucher tôt et effort minimal en attendant le renouveau lunaire.',
    },
  },
  de: {
    zhen_geng: {
      phaseTitleTemplate: 'Mondtag ~{day} · Zhen-Geng (Erste Mondsichel)',
      observation: 'Wie die feine Sichel bei Sonnenuntergang regt sich sanft ein frischer, klarer Entschluss.',
      guidance: 'Ideal, um saubere Gewohnheiten behutsam und ohne Eile neu zu beginnen.',
    },
    dui_ding: {
      phaseTitleTemplate: 'Mondtag ~{day} · Dui-Ding (Erstes Viertel)',
      observation: 'Ausgeglichener Halbmond, gerade wie eine Richtschnur: beständiger ruhiger Vorwärtsfluss.',
      guidance: 'Halte deine täglichen Sitzungen stetig und stärke die mittägliche Disziplin.',
    },
    qian_jia: {
      phaseTitleTemplate: 'Mondtag ~{day} · Qian-Jia (Vollmond)',
      observation: 'Leuchtender Vollmond – Wachheit und emotionale Intensität erreichen ihren natürlichen Höhepunkt.',
      guidance: 'Beuge Unruhe oder unruhigem Schlaf um Vollmond mit extra ruhigen Ausatem-Pausen vor.',
    },
    xun_xin: {
      phaseTitleTemplate: 'Mondtag ~{day} · Xun-Xin (Abnehmend bei Tagesanbruch)',
      observation: 'Das Licht weicht im Morgengrauen langsam zurück – verlagere den Fokus nach innen.',
      guidance: 'Reduziere unnötige Verpflichtungen und bevorzuge abkühlende Abendsitzungen.',
    },
    gen_bing: {
      phaseTitleTemplate: 'Mondtag ~{day} · Gen-Bing (Letztes Viertel)',
      observation: 'Bergstille: Tritt vom Lärm zurück und lass ruhige Stille deine Kräfte erneuern.',
      guidance: 'Sprich weniger, vermeide unnötige Reibung und priorisiere frühen, erholsamen Schlaf.',
    },
    kun_yi: {
      phaseTitleTemplate: 'Mondtag ~{day} · Kun-Yi (Neumond-Ruhe)',
      observation: 'Die tiefe Stille des Dunkelmonds hüllt erholsame Ruhe ein, damit der nächste Zyklus reifen kann.',
      guidance: 'Achte auf Wärme, frühes Schlafengehen und geringe Belastung vor dem Neubeginn.',
    },
  },
  pt: {
    zhen_geng: {
      phaseTitleTemplate: 'Dia Lunar ~{day} · Zhen-Geng (Crescente Inicial)',
      observation: 'Como o fino crescente no pôr do sol, um novo propósito claro desperta suavemente.',
      guidance: 'Momento ideal para recomeçar hábitos limpos com suavidade e sem pressa.',
    },
    dui_ding: {
      phaseTitleTemplate: 'Dia Lunar ~{day} · Dui-Ding (Quarto Crescente)',
      observation: 'Meia-lua equilibrada e reta como fio de prumo: impulso constante e sereno.',
      guidance: 'Mantenha suas práticas diárias e fortaleça a disciplina do meio-dia.',
    },
    qian_jia: {
      phaseTitleTemplate: 'Dia Lunar ~{day} · Qian-Jia (Lua Cheia)',
      observation: 'Disco cheio e luminoso: estado de alerta e intensidade emocional atingem o auge.',
      guidance: 'Previna agitação ou sono leve perto da lua cheia com expirações bem lentas.',
    },
    xun_xin: {
      phaseTitleTemplate: 'Dia Lunar ~{day} · Xun-Xin (Minguante da Alvorada)',
      observation: 'A luz recua suavemente ao amanhecer: passe de empurrar para fora a refinar por dentro.',
      guidance: 'Corte compromissos desnecessários e prefira pausas serenas ao entardecer.',
    },
    gen_bing: {
      phaseTitleTemplate: 'Dia Lunar ~{day} · Gen-Bing (Quarto Minguante)',
      observation: 'Quietude da montanha: afaste-se do barulho e deixe o silêncio restaurar suas forças.',
      guidance: 'Fale menos, evite atritos e priorize dormir cedo com qualidade.',
    },
    kun_yi: {
      phaseTitleTemplate: 'Dia Lunar ~{day} · Kun-Yi (Lua Escura · Repouso)',
      observation: 'A quietude da lua escura guarda um descanso profundo para que o próximo ciclo nasça inteiro.',
      guidance: 'Valorize abrigo, sono cedo e baixo desgaste enquanto aguarda a renovação lunar.',
    },
  },
  it: {
    zhen_geng: {
      phaseTitleTemplate: 'Giorno Lunare ~{day} · Zhen-Geng (Primo Falce)',
      observation: 'Come la sottile falce al tramonto, nasce con dolcezza un nuovo proposito limpido.',
      guidance: 'Ideale per riprendere buone abitudini con delicatezza e senza fretta.',
    },
    dui_ding: {
      phaseTitleTemplate: 'Giorno Lunare ~{day} · Dui-Ding (Primo Quarto)',
      observation: 'Mezza luna equilibrata e diritta come un filo a piombo: slancio stabile e sereno.',
      guidance: 'Mantieni costanti le pause quotidiane e rafforza la disciplina di mezzodì.',
    },
    qian_jia: {
      phaseTitleTemplate: 'Giorno Lunare ~{day} · Qian-Jia (Luna Piena)',
      observation: 'Disco pieno e luminoso: lucidità e reattività emotiva raggiungono il culmine naturale.',
      guidance: 'Previeni irrequietezza o sonno leggero vicino alla luna piena con espirazioni lente.',
    },
    xun_xin: {
      phaseTitleTemplate: 'Giorno Lunare ~{day} · Xun-Xin (Calante all’Alba)',
      observation: 'La luce si attenua all’alba: sposta la priorità dallo spingere fuori all’affinare dentro.',
      guidance: 'Riduci gli impegni superflui e preferisci pause serali rinfrescanti.',
    },
    gen_bing: {
      phaseTitleTemplate: 'Giorno Lunare ~{day} · Gen-Bing (Ultimo Quarto)',
      observation: 'Quiete della montagna: fai un passo indietro dal rumore e lascia che il silenzio ti rigeneri.',
      guidance: 'Parla meno, evita contrasti e metti al primo posto un sonno anticipato.',
    },
    kun_yi: {
      phaseTitleTemplate: 'Giorno Lunare ~{day} · Kun-Yi (Luna Oscura · Riposo)',
      observation: 'La quiete profonda della luna nera custodisce il riposo prima del nuovo ciclo.',
      guidance: 'Cura il tepore, vai a letto presto ed evita sforzi eccessivi in attesa del nuovo mese.',
    },
  },
  ru: {
    zhen_geng: {
      phaseTitleTemplate: 'Лунный день ~{day} · Чжэнь-Гэн (Молодой Серп)',
      observation: 'Как тонкий серп 3-го дня на закате, мягко пробуждается свежая и ясная решимость.',
      guidance: 'Лучшее время, чтобы бережно и без спешки возобновить чистые привычки.',
    },
    dui_ding: {
      phaseTitleTemplate: 'Лунный день ~{day} · Дуй-Дин (Первая Четверть)',
      observation: 'Уравновешенный полумесяц ровен, словно отвес: спокойное и устойчивое движение вперёд.',
      guidance: 'Сохраняйте ежедневные практики тишины и укрепляйте полуденную собранность.',
    },
    qian_jia: {
      phaseTitleTemplate: 'Лунный день ~{day} · Цянь-Цзя (Полнолуние)',
      observation: 'Яркий полный диск: бодрость и эмоциональная восприимчивость достигают пика.',
      guidance: 'Вблизи полнолуния смягчайте беспокойство и берегите сон дополнительным медленным выдохом.',
    },
    xun_xin: {
      phaseTitleTemplate: 'Лунный день ~{day} · Сюнь-Синь (Убывание на Рассвете)',
      observation: 'Свет постепенно отступает на рассвете: переходите от внешнего напора к внутренней тонкости.',
      guidance: 'Сократите лишние дела и отдайте предпочтение прохладным вечерним практикам.',
    },
    gen_bing: {
      phaseTitleTemplate: 'Лунный день ~{day} · Гэнь-Бин (Последняя Четверть)',
      observation: 'Горная тишина: отступите от шума и позвольте неспешному покою восстановить силы.',
      guidance: 'Меньше слов и споров, главный приоритет — ранний восстанавливающий сон.',
    },
    kun_yi: {
      phaseTitleTemplate: 'Лунный день ~{day} · Кунь-И (Тёмная Луна · Покой)',
      observation: 'Тишина новолуния укрывает глубокий отдых, чтобы следующий цикл родился цельным.',
      guidance: 'Берегите тепло, ложитесь рано и избегайте перегрузок в ожидании обновления.',
    },
  },
  ar: {
    zhen_geng: {
      phaseTitleTemplate: 'اليوم القمري ~{day} · تشن-غنغ (الهلال الأول)',
      observation: 'مثل الهلال الدقيق عند الغروب، تنبثق عزيمة صافية وجديدة بكل هدوء.',
      guidance: 'وقت مثالي لاستئناف العادات النقية برفق ودون عجلة.',
    },
    dui_ding: {
      phaseTitleTemplate: 'اليوم القمري ~{day} · دوي-دينغ (التربيع الأول)',
      observation: 'نصف قمر متزن ومستقيم كخيط البناء: زخم ثابت ومتدرج إلى الأمام.',
      guidance: 'حافظ على جلسات التأمل اليومية وعزز انضباط منتصف النهار.',
    },
    qian_jia: {
      phaseTitleTemplate: 'اليوم القمري ~{day} · تشيان-جيا (اكتمال البدر)',
      observation: 'قرص مكتمل مضيء: تبلغ اليقظة والانفعالات ذروتها الطبيعية في هذا الطور.',
      guidance: 'توقَّ القلق أو قلة النوم قرب البدر بجلسات إضافية من الزفير البطيء.',
    },
    xun_xin: {
      phaseTitleTemplate: 'اليوم القمري ~{day} · شون-شين (المحاق المتناقص)',
      observation: 'يتراجع النور تدريجياً عند الفجر: حوّل الأولوية من الاندفاع الخارجي إلى الصفاء الداخلي.',
      guidance: 'خفف الالتزامات غير الضرورية وفضّل جلسات المساء المهدئة.',
    },
    gen_bing: {
      phaseTitleTemplate: 'اليوم القمري ~{day} · غين-بينغ (التربيع الأخير)',
      observation: 'سكون الجبل: ابتعد عن الضجيج ودع الصمت المتمهل يرمم طاقتك.',
      guidance: 'قلل الكلام والجدال، واجعل النوم المبكر المجدد في مقدمة أولوياتك.',
    },
    kun_yi: {
      phaseTitleTemplate: 'اليوم القمري ~{day} · كون-يي (المحاق · سكون عميق)',
      observation: 'يحتضن سكون القمر المظلم راحة عميقة لتبدأ الدورة التالية بكامل عافيتها.',
      guidance: 'اهتم بالدفء والنوم المبكر وتخفيف الجهد بانتظار تجدد الهلال.',
    },
  },
  hi: {
    zhen_geng: {
      phaseTitleTemplate: 'चंद्र दिवस ~{day} · झेन-गेंग (प्रथम बालचंद्र)',
      observation: 'सूर्यास्त पर उगते पतले चंद्र की तरह, मन में एक शांत और नया संकल्प सहज जागता है।',
      guidance: 'बिना जल्दबाजी कोमलता से स्वच्छ आदतें फिर शुरू करने का श्रेष्ठ समय है।',
    },
    dui_ding: {
      phaseTitleTemplate: 'चंद्र दिवस ~{day} · दुइ-डिंग (शुक्ल अष्टमी)',
      observation: 'डोरी जैसा सीधा संतुलित अर्धचंद्र: स्थिर, शांत और निरंतर प्रगति का समय।',
      guidance: 'दैनिक ध्यान बैठक नियमित रखें और दोपहर के संयम को मजबूत बनाएं।',
    },
    qian_jia: {
      phaseTitleTemplate: 'चंद्र दिवस ~{day} · चियान-जिया (पूर्णिमा)',
      observation: 'पूर्ण प्रकाशित चंद्रमा—इन दिनों सतर्कता और भावनात्मक तीव्रता स्वाभाविक शिखर पर रहती है।',
      guidance: 'पूर्णिमा के आसपास बेचैनी या अधूरी नींद से बचने हेतु अतिरिक्त धीमे प्रश्वास का ध्यान करें।',
    },
    xun_xin: {
      phaseTitleTemplate: 'चंद्र दिवस ~{day} · शुन-शिन (कृष्ण पक्ष आरंभ)',
      observation: 'भोर में प्रकाश धीरे-धीरे सिमटता है—बाहरी दौड़ से भीतर के परिष्कार की ओर मुड़ें।',
      guidance: 'अनावश्यक व्यस्तता कम करें और शाम की शीतल ध्यान बैठकों को प्राथमिकता दें।',
    },
    gen_bing: {
      phaseTitleTemplate: 'चंद्र दिवस ~{day} · गेन-बिंग (कृष्ण अष्टमी)',
      observation: 'पर्वत-सी निश्चलता: शोर से एक कदम पीछे हटें और सहज मौन को स्वयं को पुनः सँवारने दें।',
      guidance: 'कम बोलें, व्यर्थ बहस टालें और समय से पहले गहरी विश्रामदायक नींद लें।',
    },
    kun_yi: {
      phaseTitleTemplate: 'चंद्र दिवस ~{day} · कुन-यी (अमावस्या · गहन विश्राम)',
      observation: 'अमावस्या की शांत नीरवता गहरे विश्राम को संजोती है ताकि अगला चक्र पूर्णता से उगे।',
      guidance: 'शरीर की गर्माहट, जल्दी सोने और कम परिश्रम पर ध्यान दें जब तक नया चंद्र उगे।',
    },
  },
  th: {
    zhen_geng: {
      phaseTitleTemplate: 'ดิถีจันทรคติราววันที่ {day} · เจิ้น-เกิง (จันทร์เสี้ยวแรก)',
      observation: 'ดุจจันทร์เสี้ยวบางยามอาทิตย์อัสดง ความตั้งใจใหม่อันผ่องใสค่อยๆ ก่อตัวขึ้นอย่างอ่อนโยน',
      guidance: 'เหมาะอย่างยิ่งสำหรับการเริ่มต้นกิจวัตรที่ดีอย่างนุ่มนวลและไม่เร่งรีบ',
    },
    dui_ding: {
      phaseTitleTemplate: 'ดิถีจันทรคติราววันที่ {day} · ตุ้ย-ติง (ขึ้น 8 ค่ำ)',
      observation: 'พระจันทร์ครึ่งดวงที่ตรงเสมอดุจเส้นบรรทัด เป็นช่วงแห่งความก้าวหน้าอันมั่นคงและสงบ',
      guidance: 'รักษาวินัยการนั่งสมาธิทุกวันและเสริมความสำรวมในช่วงเที่ยงอย่างต่อเนื่อง',
    },
    qian_jia: {
      phaseTitleTemplate: 'ดิถีจันทรคติราววันที่ {day} · เฉียน-เจี่ย (วันเพ็ญ)',
      observation: 'ดวงจันทร์เต็มดวงสว่างไสว ความตื่นตัวและอารมณ์มักขึ้นสู่ระดับสูงสุดตามธรรมชาติ',
      guidance: 'ป้องกันใจฟุ้งซ่านหรือนอนหลับยากช่วงใกล้เพ็ญด้วยการนั่งผ่อนลมหายใจออกช้าๆ เพิ่มขึ้น',
    },
    xun_xin: {
      phaseTitleTemplate: 'ดิถีจันทรคติราววันที่ {day} · ซวิ่น-ซิน (ข้างแรมต้น)',
      observation: 'แสงจันทร์ค่อยๆ ลดลงยามใกล้รุ่ง เป็นเวลาเปลี่ยนจากแรงผลักภายนอกมาขัดเกลาภายใน',
      guidance: 'ลดภาระนัดหมายที่ไม่จำเป็นและเน้นการนั่งสงบคลายร้อนในช่วงเย็น',
    },
    gen_bing: {
      phaseTitleTemplate: 'ดิถีจันทรคติราววันที่ {day} · เกิ้น-ปิ่ง (แรม 8 ค่ำ)',
      observation: 'ความนิ่งดุจขุนเขา: ก้าวถอยจากความวุ่นวายแล้วปล่อยให้ความเงียบช่วยฟื้นฟูกำลัง',
      guidance: 'พูดให้น้อยลง เลี่ยงการโต้เถียง และให้ความสำคัญกับการเข้านอนแต่หัวค่ำเพื่อพักฟื้น',
    },
    kun_yi: {
      phaseTitleTemplate: 'ดิถีจันทรคติราววันที่ {day} · คุน-อี่ (เดือนดับ · พักลึก)',
      observation: 'ความสงบมืดของคืนเดือนดับโอบอุ้มการพักผ่อนอันล้ำลึก เพื่อรอวัฏจักรใหม่เติบโตอย่างสมบูรณ์',
      guidance: 'เน้นความอบอุ่น นอนแต่หัวค่ำ และลดความเหน็ดเหนื่อยระหว่างรอการผลัดเปลี่ยนรอบเดือน',
    },
  },
  vi: {
    zhen_geng: {
      phaseTitleTemplate: 'Ngày Âm ~{day} · Chấn-Canh (Trăng Lưỡi Liềm Đầu Tháng)',
      observation: 'Như vầng trăng non mảnh mai lúc hoàng hôn, quyết tâm mới khẽ khàng nảy nở.',
      guidance: 'Rất thích hợp để khởi động lại thói quen lành mạnh thật êm ái, không vội vàng.',
    },
    dui_ding: {
      phaseTitleTemplate: 'Ngày Âm ~{day} · Đoài-Đinh (Thượng Huyền)',
      observation: 'Trăng bán nguyệt ngay thẳng như dây mực: nhịp tiến triển ổn định và vững vàng.',
      guidance: 'Duy trì đều đặn các buổi tĩnh tọa mỗi ngày và giữ kỷ luật buổi trưa.',
    },
    qian_jia: {
      phaseTitleTemplate: 'Ngày Âm ~{day} · Càn-Giáp (Trăng Tròn)',
      observation: 'Vầng trăng tròn sáng tỏ — sự tỉnh táo và biến động cảm xúc dễ lên cao tự nhiên.',
      guidance: 'Quanh ngày rằm hãy thêm các buổi thở ra chậm dài để tránh bồn chồn và khó ngủ.',
    },
    xun_xin: {
      phaseTitleTemplate: 'Ngày Âm ~{day} · Tốn-Tân (Trăng Khuyết Sớm)',
      observation: 'Ánh trăng thu dần lúc rạng đông: chuyển trọng tâm từ vươn ra ngoài về lắng lọc bên trong.',
      guidance: 'Giảm bớt việc xã giao không cần thiết và ưu tiên các buổi ngồi dịu mát cuối chiều.',
    },
    gen_bing: {
      phaseTitleTemplate: 'Ngày Âm ~{day} · Cấn-Bính (Hạ Huyền)',
      observation: 'Sự tĩnh tại của núi cao: lùi khỏi ồn ào và để sự yên lặng hồi phục sinh lực.',
      guidance: 'Nói ít lại, tránh tranh luận và ưu tiên đi ngủ sớm để hồi phục sâu.',
    },
    kun_yi: {
      phaseTitleTemplate: 'Ngày Âm ~{day} · Khôn-Ất (Sóc Hối · Dưỡng Tĩnh)',
      observation: 'Màn đêm tĩnh mịch cuối tháng ấp ủ giấc nghỉ sâu để chu kỳ mới nảy sinh trọn vẹn.',
      guidance: 'Giữ ấm cơ thể, ngủ sớm và tránh gắng sức trong lúc chờ trăng non tái khởi.',
    },
  },
  id: {
    zhen_geng: {
      phaseTitleTemplate: 'Hari Bulan ~{day} · Zhen-Geng (Sabit Pertama)',
      observation: 'Seperti sabit tipis saat senja, tekad baru yang jernih tumbuh perlahan.',
      guidance: 'Ideal untuk memulai ulang kebiasaan bersih dengan lembut tanpa tergesa.',
    },
    dui_ding: {
      phaseTitleTemplate: 'Hari Bulan ~{day} · Dui-Ding (Perempat Pertama)',
      observation: 'Bulan separuh yang lurus seimbang: momentum maju yang stabil dan tenang.',
      guidance: 'Jaga konsistensi duduk harian dan perkuat ketertiban di tengah hari.',
    },
    qian_jia: {
      phaseTitleTemplate: 'Hari Bulan ~{day} · Qian-Jia (Purnama)',
      observation: 'Cakram penuh bercahaya — kewaspadaan dan intensitas emosi memuncak secara alami.',
      guidance: 'Cegah gelisah atau sulit tidur menjelang purnama dengan embusan napas yang ekstra lambat.',
    },
    xun_xin: {
      phaseTitleTemplate: 'Hari Bulan ~{day} · Xun-Xin (Susut Fajar)',
      observation: 'Cahaya perlahan surut saat fajar: alihkan fokus dari dorongan keluar ke penyelarasan batin.',
      guidance: 'Kurangi agenda yang tidak perlu dan utamakan sesi duduk sore yang menenangkan.',
    },
    gen_bing: {
      phaseTitleTemplate: 'Hari Bulan ~{day} · Gen-Bing (Perempat Akhir)',
      observation: 'Hening gunung: menjauh sejenak dari riuh dan biarkan keheningan memulihkan dirimu.',
      guidance: 'Kurangi bicara, hindari perdebatan, dan utamakan tidur lebih awal yang memulihkan.',
    },
    kun_yi: {
      phaseTitleTemplate: 'Hari Bulan ~{day} · Kun-Yi (Bulan Gelap · Istirahat)',
      observation: 'Keheningan bulan gelap menyimpan istirahat mendalam agar siklus baru lahir utuh.',
      guidance: 'Utamakan kehangatan, tidur cepat, dan beban ringan sambil menanti pembaruan bulan.',
    },
  },
};

export function localizeCantongqiFirePhase(
  phase: CantongqiFirePhase,
  language: string | undefined
): LocalizedCantongqiFirePhase {
  const safePhase: CantongqiFirePhase =
    typeof phase === 'string' && Object.prototype.hasOwnProperty.call(FIRE_PHASE_META, phase)
      ? phase
      : 'bathe_stillness';
  const base = getFirePhaseMeta(safePhase);

  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      label: isHant ? toZhHantCantongqiText(base.labelZh) : base.labelZh,
      shortRule: isHant ? toZhHantCantongqiText(base.shortRuleZh) : base.shortRuleZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return { label: base.labelEs, shortRule: base.shortRuleEs };
  }
  const ext = resolveCantongqiTheoryExtendedLocale(language);
  if (ext) {
    const table = CANTONGQI_FIRE_PHASE_I18N[ext];
    if (table && Object.prototype.hasOwnProperty.call(table, safePhase)) {
      return table[safePhase];
    }
  }
  return { label: base.labelEn, shortRule: base.shortRuleEn };
}

export function localizeCantongqiDailyAnchor(
  anchor: CantongqiDailyAnchor,
  language: string | undefined
): LocalizedCantongqiAnchor {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      title: isHant ? toZhHantCantongqiText(anchor.titleZh) : anchor.titleZh,
      subtitle: isHant ? toZhHantCantongqiText(anchor.subtitleZh) : anchor.subtitleZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return { title: anchor.titleEs, subtitle: anchor.subtitleEs };
  }
  const ext = resolveCantongqiTheoryExtendedLocale(language);
  if (ext) {
    const table = CANTONGQI_DAILY_ANCHOR_I18N[ext];
    if (
      table &&
      typeof anchor.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, anchor.id)
    ) {
      return table[anchor.id];
    }
  }
  return { title: anchor.titleEn, subtitle: anchor.subtitleEn };
}

export function localizeCantongqiHeartKidneyStep(
  step: HeartKidneyStep,
  language: string | undefined
): LocalizedCantongqiStepOrPrinciple {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      title: isHant ? toZhHantCantongqiText(step.titleZh) : step.titleZh,
      summary: isHant ? toZhHantCantongqiText(step.summaryZh) : step.summaryZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return { title: step.titleEs, summary: step.summaryEs };
  }
  const ext = resolveCantongqiTheoryExtendedLocale(language);
  if (ext) {
    const table = CANTONGQI_HEART_KIDNEY_STEP_I18N[ext];
    if (
      table &&
      typeof step.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, step.id)
    ) {
      return table[step.id];
    }
  }
  return { title: step.titleEn, summary: step.summaryEn };
}

export function localizeCantongqiCorePrinciple(
  card: CantongqiPrincipleCard,
  language: string | undefined
): LocalizedCantongqiStepOrPrinciple {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      title: isHant ? toZhHantCantongqiText(card.titleZh) : card.titleZh,
      summary: isHant ? toZhHantCantongqiText(card.summaryZh) : card.summaryZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return { title: card.titleEs, summary: card.summaryEs };
  }
  const ext = resolveCantongqiTheoryExtendedLocale(language);
  if (ext) {
    const table = CANTONGQI_CORE_PRINCIPLE_I18N[ext];
    if (
      table &&
      typeof card.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, card.id)
    ) {
      return table[card.id];
    }
  }
  return { title: card.titleEn, summary: card.summaryEn };
}

export function localizeCantongqiLunarNaJia(
  lunar: LunarNaJiaInfo,
  language: string | undefined
): LocalizedCantongqiLunarNaJia {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      phaseTitle: isHant ? toZhHantCantongqiText(lunar.phaseTitleZh) : lunar.phaseTitleZh,
      observation: isHant ? toZhHantCantongqiText(lunar.observationZh) : lunar.observationZh,
      guidance: isHant ? toZhHantCantongqiText(lunar.guidanceZh) : lunar.guidanceZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      phaseTitle: lunar.phaseTitleEs,
      observation: lunar.observationEs,
      guidance: lunar.guidanceEs,
    };
  }
  const ext = resolveCantongqiTheoryExtendedLocale(language);
  if (ext) {
    const safeDay = Number.isFinite(lunar.lunarDay)
      ? Math.max(1, Math.min(30, Math.floor(lunar.lunarDay)))
      : 1;
    const phaseId = getCantongqiLunarPhaseId(safeDay);
    const table = CANTONGQI_LUNAR_NAJIA_I18N[ext];
    if (table && Object.prototype.hasOwnProperty.call(table, phaseId)) {
      const entry = table[phaseId];
      return {
        phaseTitle: entry.phaseTitleTemplate.replace('{day}', String(safeDay)),
        observation: entry.observation,
        guidance: entry.guidance,
      };
    }
  }
  return {
    phaseTitle: lunar.phaseTitleEn,
    observation: lunar.observationEn,
    guidance: lunar.guidanceEn,
  };
}
