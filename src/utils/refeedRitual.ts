import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
import { getSeasonalNutritionGuide, getSolarTermInfo } from './solarTerm';

export interface RefeedStep {
  id: string;
  order: number;
  icon: string;
  waitMinutes: number;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  descZh: string;
  descEn: string;
  descEs: string;
}

export interface RefeedRitualPlan {
  fastingHours: number;
  intensity: 'short' | 'standard' | 'extended';
  solarTermZh: string;
  solarTermEn: string;
  solarTermColor: string;
  refeedFirstBiteEn?: string;
  headlineZh: string;
  headlineEn: string;
  headlineEs: string;
  suggestedMealZh: string;
  suggestedMealEn: string;
  suggestedMealEs: string;
  suggestedCalories: number;
  steps: RefeedStep[];
}

export interface LocalizedRefeedStep {
  id: string;
  order: number;
  icon: string;
  waitMinutes: number;
  title: string;
  desc: string;
}

export interface LocalizedRefeedRitual {
  solarTermLabel: string;
  headline: string;
  suggestedMeal: string;
  steps: LocalizedRefeedStep[];
}

/**
 * Generates an adaptive 3-step Mindful Refeed Ritual combining completed fasting duration
 * with the current 24 Solar Term nutrition guidance so opening a fast stays calm and gentle.
 */
export function buildRefeedRitual(
  fastingHours: number,
  date: Date = new Date()
): RefeedRitualPlan {
  const finiteHours = Number.isFinite(fastingHours) ? fastingHours : 16;
  const safeHours = Math.max(1, Math.min(168, Math.round(finiteHours * 10) / 10));
  const intensity: RefeedRitualPlan['intensity'] =
    safeHours < 14 ? 'short' : safeHours < 18 ? 'standard' : 'extended';
  const term = getSolarTermInfo(date);
  const guide = getSeasonalNutritionGuide(date);

  const liquidStep =
    intensity === 'extended'
      ? {
          waitMinutes: 10,
          titleZh: '温润米汤或清蔬汤打底',
          titleEn: 'Gentle Broth or Warm Congee',
          titleEs: 'Caldo Suave o Crema Tibia',
          descZh: `${safeHours}h 深度空腹后肠胃更敏锐，先饮半碗清淡米汤/菌菇清汤唤醒脾胃。`,
          descEn: `After a ${safeHours}h fast, wake digestion gently with half a bowl of clear veggie broth or warm oats.`,
          descEs: `Tras ${safeHours}h de ayuno, despierta tu digestión con medio bol de caldo claro tibio.`,
        }
      : {
          waitMinutes: 5,
          titleZh: '应季温食轻启脾胃',
          titleEn: 'Seasonal Warm Starter',
          titleEs: 'Entrada Tibia de Temporada',
          descZh: `${term.nameZh}推荐：${guide.refeedFirstBiteZh}`,
          descEn: `${term.nameEn}: ${guide.refeedFirstBiteEn}`,
          descEs: `${term.nameEn}: comienza con caldo tibio o proteína suave y vegetales.`,
        };

  const mainCalories = intensity === 'extended' ? 220 : intensity === 'standard' ? 320 : 380;

  return {
    fastingHours: safeHours,
    intensity,
    solarTermZh: term.nameZh,
    solarTermEn: term.nameEn,
    solarTermColor: term.seasonColor,
    refeedFirstBiteEn: guide.refeedFirstBiteEn,
    headlineZh:
      intensity === 'extended'
        ? `${safeHours}h 深度修整圆满 · 慢开食护脾胃`
        : `${safeHours}h 节律圆满 · 温润开启第一餐`,
    headlineEn:
      intensity === 'extended'
        ? `${safeHours}h Deep Reset Complete · Gentle Refeed`
        : `${safeHours}h Window Complete · Mindful First Bite`,
    headlineEs:
      intensity === 'extended'
        ? `${safeHours}h Completadas · Reapertura Suave`
        : `${safeHours}h Completadas · Primer Bocado Consciente`,
    suggestedMealZh:
      intensity === 'extended'
        ? `温小米粥与水波蛋（${term.nameZh}开食）`
        : `${term.nameZh}应季温食首餐`,
    suggestedMealEn:
      intensity === 'extended'
        ? `Warm Broth & Soft Egg (${term.nameEn})`
        : `Mindful First Meal (${term.nameEn})`,
    suggestedMealEs:
      intensity === 'extended'
        ? `Caldo Tibio y Huevo Pochado (${term.nameEn})`
        : `Primera Comida Consciente (${term.nameEn})`,
    suggestedCalories: mainCalories,
    steps: [
      {
        id: 'hydrate',
        order: 1,
        icon: '🍵',
        waitMinutes: 3,
        titleZh: '三口温水 · 先润喉胃',
        titleEn: 'Sip Warm Water First',
        titleEs: 'Bebe Agua Tibia Primero',
        descZh: '小口慢饮 150–200ml 温开水或淡陈皮茶，静候 3 分钟，避免冷饮急食。',
        descEn: 'Take slow sips of 150–200 ml warm water or herbal tea for 3 minutes before any solid food.',
        descEs: 'Bebe 150–200 ml de agua tibia o infusión en sorbos lentos durante 3 minutos.',
      },
      {
        id: 'starter',
        order: 2,
        icon: '🥣',
        waitMinutes: liquidStep.waitMinutes,
        titleZh: liquidStep.titleZh,
        titleEn: liquidStep.titleEn,
        titleEs: liquidStep.titleEs,
        descZh: liquidStep.descZh,
        descEn: liquidStep.descEn,
        descEs: liquidStep.descEs,
      },
      {
        id: 'bite',
        order: 3,
        icon: '🥢',
        waitMinutes: 10,
        titleZh: '细嚼七分饱 · 稳住血糖曲线',
        titleEn: 'Chew Slowly · 70% Satisfied',
        titleEs: 'Mastica Despacio · 70% Saciedad',
        descZh: `优先优质蛋白与温热蔬菜，每口咀嚼 15 次，远离高糖冷饮，吃至七八分饱最清朗。`,
        descEn: `Prioritize clean protein & warm greens before refined carbs, and stop comfortably at ~70% full.`,
        descEs: `Prioriza proteína limpia y verdura tibia antes de harinas, y detente al 70% de saciedad.`,
      },
    ],
  };
}

const REFEED_HANT_CHAR_MAP: Record<string, string> = {
  '与': '與',
  '优': '優',
  '处': '處',
  '后': '後',
  '启': '啟',
  '唤': '喚',
  '圆': '圓',
  '应': '應',
  '开': '開',
  '惊': '驚',
  '护': '護',
  '温': '溫',
  '满': '滿',
  '热': '熱',
  '汤': '湯',
  '种': '種',
  '稳': '穩',
  '线': '線',
  '细': '細',
  '肠': '腸',
  '节': '節',
  '荐': '薦',
  '蛰': '蟄',
  '质': '質',
  '谷': '穀',
  '轻': '輕',
  '远': '遠',
  '钟': '鐘',
  '锐': '銳',
  '陈': '陳',
  '静': '靜',
  '饮': '飲',
  '饱': '飽',
};

/**
 * Converts Refeed Ritual Simplified Chinese text (including solar term labels)
 * into Traditional Chinese for `zh-Hant` callers while leaving other inputs intact.
 */
export function toZhHantRefeedText(input: string): string {
  if (!input) return input;
  let out = '';
  for (const ch of input) {
    out += REFEED_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}

type RefeedExtendedLocaleKey =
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

interface RefeedDynamicLocaleBundle {
  headlineExtended: (h: number) => string;
  headlineStandard: (h: number) => string;
  mealExtended: (term: string) => string;
  mealStandard: (term: string) => string;
  starterExtendedDesc: (h: number) => string;
  starterSeasonalFallbackDesc?: (term: string) => string;
  hydrateTitle?: string;
  hydrateDesc?: string;
  starterExtendedTitle?: string;
  starterSeasonalTitle?: string;
  biteTitle?: string;
  biteDesc?: string;
}

const REFEED_DYNAMIC_COPY: Record<RefeedExtendedLocaleKey, RefeedDynamicLocaleBundle> = {
  ja: {
    headlineExtended: (h) => `${h}時間リセット達成 · やさしく開食`,
    headlineStandard: (h) => `${h}時間達成 · 味わう最初の一口`,
    mealExtended: (term) => `温かい出汁と半熟卵（${term}）`,
    mealStandard: (term) => `節気を味わう最初の一食（${term}）`,
    starterExtendedDesc: (h) =>
      `${h}時間の断食後は、澄んだ野菜スープやお粥を半椀ほどいただき、胃腸をやさしく目覚めさせましょう。`,
  },
  ko: {
    headlineExtended: (h) => `${h}시간 깊은 휴식 완료 · 부드러운 보식`,
    headlineStandard: (h) => `${h}시간 완료 · 마음 챙김 첫 끼`,
    mealExtended: (term) => `따뜻한 맑은 국물과 반숙 달걀 (${term})`,
    mealStandard: (term) => `절기에 맞춘 정갈한 첫 식사 (${term})`,
    starterExtendedDesc: (h) =>
      `${h}시간 공복 후에는 맑은 채소 국물이나 따뜻한 오트죽 반 그릇으로 소화를 부드럽게 깨워 주세요.`,
  },
  fr: {
    headlineExtended: (h) => `Jeûne profond de ${h} h terminé · Reprise en douceur`,
    headlineStandard: (h) => `Fenêtre de ${h} h réussie · Premier repas conscient`,
    mealExtended: (term) => `Bouillon chaud et œuf mollet (${term})`,
    mealStandard: (term) => `Premier repas de saison (${term})`,
    starterExtendedDesc: (h) =>
      `Après ${h} h de jeûne, réveillez votre digestion en douceur avec un demi-bol de bouillon clair ou d’avoine tiède.`,
  },
  de: {
    headlineExtended: (h) => `${h} Std. Tiefenpause beendet · Sanfter Kostaufbau`,
    headlineStandard: (h) => `${h} Std. erreicht · Achtsamer erster Bissen`,
    mealExtended: (term) => `Warme Brühe & weiches Ei (${term})`,
    mealStandard: (term) => `Achtsame erste Mahlzeit (${term})`,
    starterExtendedDesc: (h) =>
      `Wecken Sie die Verdauung nach ${h} Std. Fasten sanft mit einer halben Schale klarer Gemüsebrühe oder warmem Haferbrei.`,
  },
  pt: {
    headlineExtended: (h) => `${h}h de descanso profundo concluídas · Reabertura suave`,
    headlineStandard: (h) => `Janela de ${h}h concluída · Primeira refeição consciente`,
    mealExtended: (term) => `Caldo morno e ovo macio (${term})`,
    mealStandard: (term) => `Primeira refeição consciente (${term})`,
    starterExtendedDesc: (h) =>
      `Após ${h}h de jejum, desperte a digestão suavemente com meia tigela de caldo de legumes claro ou aveia morna.`,
  },
  it: {
    headlineExtended: (h) => `Riposo profondo di ${h}h completato · Ripresa delicata`,
    headlineStandard: (h) => `Finestra di ${h}h completata · Primo boccone consapevole`,
    mealExtended: (term) => `Brodo caldo e uovo morbido (${term})`,
    mealStandard: (term) => `Primo pasto consapevole (${term})`,
    starterExtendedDesc: (h) =>
      `Dopo un digiuno di ${h}h, risveglia dolcemente la digestione con mezza ciotola di brodo vegetale chiaro o avena calda.`,
  },
  ru: {
    headlineExtended: (h) => `${h} ч глубокого обновления · Мягкий выход`,
    headlineStandard: (h) => `Окно ${h} ч завершено · Осознанный первый приём`,
    mealExtended: (term) => `Тёплый бульон и яйцо пашот (${term})`,
    mealStandard: (term) => `Осознанный первый приём (${term})`,
    starterExtendedDesc: (h) =>
      `После ${h} ч поста мягко пробудите пищеварение половиной пиалы прозрачного овощного бульона или тёплой овсянки.`,
  },
  ar: {
    headlineExtended: (h) => `اكتمل صيام ${h} ساعة · إفطار لطيف ومتدرّج`,
    headlineStandard: (h) => `اكتملت نافذة ${h} ساعة · أول لقمة بوعي`,
    mealExtended: (term) => `مرق دافئ وبيضة مسلوقة (${term})`,
    mealStandard: (term) => `الوجبة الأولى بوعي موسمي (${term})`,
    starterExtendedDesc: (h) =>
      `بعد صيام ${h} ساعة، أيقظ جهازك الهضمي بلطف بنصف وعاء من مرق الخضار الصافي أو الشوفان الدافئ.`,
  },
  hi: {
    headlineExtended: (h) => `${h} घंटे का गहन विश्राम पूर्ण · सौम्य आहार आरंभ`,
    headlineStandard: (h) => `${h} घंटे पूर्ण · सजग प्रथम ग्रास`,
    mealExtended: (term) => `गुनगुना सूप व नरम अंडा (${term})`,
    mealStandard: (term) => `सजग प्रथम भोजन (${term})`,
    starterExtendedDesc: (h) =>
      `${h} घंटे के उपवास के बाद आधा कटोरा साफ़ सब्ज़ी शोरबा या गुनगुने ओट्स से पाचन को धीरे-धीरे जगाएँ।`,
  },
  th: {
    headlineExtended: (h) => `ครบ ${h} ชม. แห่งการพักลึก · เริ่มมื้อแรกอย่างอ่อนโยน`,
    headlineStandard: (h) => `ครบช่วง ${h} ชม. · คำแรกอย่างมีสติ`,
    mealExtended: (term) => `น้ำซุปอุ่นและไข่ลวก (${term})`,
    mealStandard: (term) => `มื้อแรกอย่างมีสติตามฤดู (${term})`,
    starterExtendedDesc: (h) =>
      `หลังงดอาหาร ${h} ชม. ค่อยๆ ปลุกระบบย่อยด้วยซุปผักใสอุ่นๆ หรือข้าวโอ๊ตอุ่นครึ่งชาม`,
  },
  vi: {
    headlineExtended: (h) => `Hoàn tất ${h} giờ thanh lọc · Khai vị nhẹ nhàng`,
    headlineStandard: (h) => `Hoàn tất ${h} giờ · Miếng đầu tiên tỉnh thức`,
    mealExtended: (term) => `Nước dùng ấm và trứng chần (${term})`,
    mealStandard: (term) => `Bữa đầu tiên tỉnh thức (${term})`,
    starterExtendedDesc: (h) =>
      `Sau ${h} giờ nhịn ăn, hãy đánh thức tiêu hóa nhẹ nhàng bằng nửa bát canh rau thanh đạm hoặc cháo yến mạch ấm.`,
  },
  id: {
    headlineExtended: (h) => `Pemulihan mendalam ${h}j selesai · Buka puasa lembut`,
    headlineStandard: (h) => `Jendela ${h}j selesai · Suapan pertama penuh sadar`,
    mealExtended: (term) => `Kaldu hangat & telur lembut (${term})`,
    mealStandard: (term) => `Hidangan pertama penuh sadar (${term})`,
    starterExtendedDesc: (h) =>
      `Setelah puasa ${h} jam, bangunkan pencernaan perlahan dengan setengah mangkuk kaldu sayur bening atau oat hangat.`,
    starterSeasonalFallbackDesc: (term) =>
      `${term}: mulai dengan kaldu hangat, protein lembut, dan sayuran kukus.`,
    hydrateTitle: 'Minum Air Hangat Terlebih Dahulu',
    hydrateDesc:
      'Minum perlahan 150–200 ml air hangat atau teh herbal selama 3 menit sebelum makanan padat.',
    starterExtendedTitle: 'Kaldu Lembut atau Bubur Hangat',
    starterSeasonalTitle: 'Pembuka Hangat Musiman',
    biteTitle: 'Kunyah Perlahan · 70% Kenyang',
    biteDesc:
      'Utamakan protein bersih & sayuran hangat sebelum karbohidrat olahan, dan berhenti nyaman di ~70% kenyang.',
  },
};

export function localizeRefeedRitual(
  plan: RefeedRitualPlan,
  language: Language | string
): LocalizedRefeedRitual {
  if (isTraditionalChineseLanguage(language)) {
    return {
      solarTermLabel: toZhHantRefeedText(plan.solarTermZh),
      headline: toZhHantRefeedText(plan.headlineZh),
      suggestedMeal: toZhHantRefeedText(plan.suggestedMealZh),
      steps: plan.steps.map((step) => ({
        id: step.id,
        order: step.order,
        icon: step.icon,
        waitMinutes: step.waitMinutes,
        title: toZhHantRefeedText(step.titleZh),
        desc: toZhHantRefeedText(step.descZh),
      })),
    };
  }
  if (isChineseLanguage(language)) {
    return {
      solarTermLabel: plan.solarTermZh,
      headline: plan.headlineZh,
      suggestedMeal: plan.suggestedMealZh,
      steps: plan.steps.map((step) => ({
        id: step.id,
        order: step.order,
        icon: step.icon,
        waitMinutes: step.waitMinutes,
        title: step.titleZh,
        desc: step.descZh,
      })),
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      solarTermLabel: tx(language, plan.solarTermEn),
      headline: plan.headlineEs,
      suggestedMeal: plan.suggestedMealEs,
      steps: plan.steps.map((step) => ({
        id: step.id,
        order: step.order,
        icon: step.icon,
        waitMinutes: step.waitMinutes,
        title: step.titleEs,
        desc: step.descEs,
      })),
    };
  }

  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const extKey = base === 'in' ? 'id' : base;

  if (Object.prototype.hasOwnProperty.call(REFEED_DYNAMIC_COPY, extKey)) {
    const copy = REFEED_DYNAMIC_COPY[extKey as RefeedExtendedLocaleKey];
    const solarTermLabel = extKey === 'id' ? plan.solarTermEn : tx(language, plan.solarTermEn);
    const headline =
      plan.intensity === 'extended'
        ? copy.headlineExtended(plan.fastingHours)
        : copy.headlineStandard(plan.fastingHours);
    const suggestedMeal =
      plan.intensity === 'extended'
        ? copy.mealExtended(solarTermLabel)
        : copy.mealStandard(solarTermLabel);

    return {
      solarTermLabel,
      headline,
      suggestedMeal,
      steps: plan.steps.map((step) => {
        if (step.id === 'hydrate') {
          return {
            id: step.id,
            order: step.order,
            icon: step.icon,
            waitMinutes: step.waitMinutes,
            title: copy.hydrateTitle ?? tx(language, step.titleEn),
            desc: copy.hydrateDesc ?? tx(language, step.descEn),
          };
        }
        if (step.id === 'starter') {
          if (plan.intensity === 'extended') {
            return {
              id: step.id,
              order: step.order,
              icon: step.icon,
              waitMinutes: step.waitMinutes,
              title: copy.starterExtendedTitle ?? tx(language, step.titleEn),
              desc: copy.starterExtendedDesc(plan.fastingHours),
            };
          }
          return {
            id: step.id,
            order: step.order,
            icon: step.icon,
            waitMinutes: step.waitMinutes,
            title: copy.starterSeasonalTitle ?? tx(language, step.titleEn),
            desc:
              extKey !== 'id' && plan.refeedFirstBiteEn
                ? `${solarTermLabel}: ${tx(language, plan.refeedFirstBiteEn)}`
                : copy.starterSeasonalFallbackDesc
                ? copy.starterSeasonalFallbackDesc(solarTermLabel)
                : step.descEn,
          };
        }
        return {
          id: step.id,
          order: step.order,
          icon: step.icon,
          waitMinutes: step.waitMinutes,
          title: copy.biteTitle ?? tx(language, step.titleEn),
          desc: copy.biteDesc ?? tx(language, step.descEn),
        };
      }),
    };
  }

  return {
    solarTermLabel: plan.solarTermEn,
    headline: plan.headlineEn,
    suggestedMeal: plan.suggestedMealEn,
    steps: plan.steps.map((step) => ({
      id: step.id,
      order: step.order,
      icon: step.icon,
      waitMinutes: step.waitMinutes,
      title: step.titleEn,
      desc: step.descEn,
    })),
  };
}
