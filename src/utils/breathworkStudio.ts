import type { Language } from '../i18n/translations';
import { isChineseLanguage, isSpanishLanguage, isTraditionalChineseLanguage } from './date';

export type BreathworkProtocolId =
  | 'dao_408'
  | 'office_423'
  | 'box_4444'
  | 'calm_478'
  | 'resonance_55'
  | 'sigh_physio';

export interface BreathworkProtocol {
  id: BreathworkProtocolId;
  inhaleSec: number;
  holdInSec: number;
  exhaleSec: number;
  holdOutSec: number;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  subtitleZh: string;
  subtitleEn: string;
  subtitleEs: string;
}

export const BREATHWORK_PROTOCOLS: readonly BreathworkProtocol[] = [
  {
    id: 'dao_408',
    inhaleSec: 4,
    holdInSec: 0,
    exhaleSec: 8,
    holdOutSec: 0,
    titleZh: '道家 4-0-8 · 舒缓吐纳',
    titleEn: 'Daoist 4-0-8 · Smooth Exhale',
    titleEs: 'Daoísta 4-0-8 · Exhalación Larga',
    subtitleZh: '吸4秒 · 不屏息 · 呼8秒，顺气消食、新手最易坚持的道家吐纳法',
    subtitleEn: 'Inhale 4s, zero breath-hold, smooth 8s exhale — gentle Daoist calm',
    subtitleEs: 'Inhala 4s sin retención y exhala 8s suave para calmar al instante',
  },
  {
    id: 'office_423',
    inhaleSec: 4,
    holdInSec: 2,
    exhaleSec: 3,
    holdOutSec: 0,
    titleZh: '工位 4-2-3 · 闭目养神',
    titleEn: 'Desk 4-2-3 · Quick Eyes-Closed Reset',
    titleEs: 'Oficina 4-2-3 · Descanso Visual',
    subtitleZh: '吸4秒 · 停2秒 · 呼3秒，上班族盯屏累了直接靠椅闭眼 2 分钟回神',
    subtitleEn: '4s in, 2s pause, 3s out — fast chair-based energy & eye recovery at work',
    subtitleEs: '4s in, 2s pausa, 3s out — recarga rápida en tu silla sin cruzar piernas',
  },
  {
    id: 'box_4444',
    inhaleSec: 4,
    holdInSec: 4,
    exhaleSec: 4,
    holdOutSec: 4,
    titleZh: '箱式 4-4-4-4 · 专注定心',
    titleEn: 'Box 4-4-4-4 · Focus',
    titleEs: 'Caja 4-4-4-4 · Enfoque',
    subtitleZh: '吸4秒 · 屏4秒 · 呼4秒 · 空4秒，3 分钟快速恢复清明与自控',
    subtitleEn: 'Equal 4s sides settle stress spikes and sharpen midday focus',
    subtitleEs: '4s inhalar, retener, exhalar y pausa para enfocar la mente',
  },
  {
    id: 'calm_478',
    inhaleSec: 4,
    holdInSec: 7,
    exhaleSec: 8,
    holdOutSec: 0,
    titleZh: '4-7-8 · 深度降噪助眠',
    titleEn: '4-7-8 · Deep Unwind',
    titleEs: '4-7-8 · Relajación Profunda',
    subtitleZh: '长呼气激活迷走神经，适合焦虑、午后饥饿冲动与睡前放松',
    subtitleEn: 'Long 8s exhale shifts autonomic tone toward deep parasympathetic rest',
    subtitleEs: 'Exhalación larga para activar el sistema parasimpático',
  },
  {
    id: 'resonance_55',
    inhaleSec: 6,
    holdInSec: 0,
    exhaleSec: 6,
    holdOutSec: 0,
    titleZh: '心肺共振 6-6 · 平衡 HRV',
    titleEn: 'Resonance 6-6 · HRV Balance',
    titleEs: 'Resonancia 6-6 · Equilibrio HRV',
    subtitleZh: '每分钟约 5 次匀深呼吸，温和同步心率变异性与呼吸节律',
    subtitleEn: 'Smooth 6s in / 6s out cadence harmonizes breath and heart rhythm',
    subtitleEs: 'Respiración coherente de 5 ciclos por minuto para equilibrar HRV',
  },
  {
    id: 'sigh_physio',
    inhaleSec: 3,
    holdInSec: 1,
    exhaleSec: 6,
    holdOutSec: 0,
    titleZh: '生理性深叹息 · 急刹减压',
    titleEn: 'Physiological Sigh · Fast Reset',
    titleEs: 'Suspiro Fisiológico · Reinicio',
    subtitleZh: '快充吐尽肺泡余气，1 分钟迅速压低心悸、烦躁与嘴馋波',
    subtitleEn: 'Rapid alveolar offload drops acute tension in 60 seconds',
    subtitleEs: 'Descarga rápida de tensión aguda en apenas un minuto',
  },
] as const;

export const POWER_NAP_DURATIONS_MIN = [15, 20, 25] as const;

export interface BreathVisualStep {
  phase: 'inhale' | 'hold_in' | 'exhale' | 'hold_out';
  phaseDurationSec: number;
  phaseRemainingSec: number;
  orbScale: number;
  haptic: 'light' | 'medium' | 'soft' | null;
  label: string;
}

const BREATH_PHASE_LABELS: Record<
  string,
  { inhale: string; hold_in: string; exhale: string; hold_out: string; sec: string }
> = {
  zh: { inhale: '缓缓吸气', hold_in: '轻屏止观', exhale: '松肩长呼', hold_out: '静悬放空', sec: 's' },
  'zh-hant': { inhale: '緩緩吸氣', hold_in: '輕屏止觀', exhale: '鬆肩長呼', hold_out: '靜懸放空', sec: 's' },
  en: { inhale: 'Inhale', hold_in: 'Hold', exhale: 'Exhale', hold_out: 'Rest', sec: 's' },
  es: { inhale: 'Inhala', hold_in: 'Mantén', exhale: 'Exhala', hold_out: 'Reposa', sec: 's' },
  ja: { inhale: '吸う', hold_in: '止める', exhale: '吐く', hold_out: '休む', sec: '秒' },
  ko: { inhale: '들이마시기', hold_in: '멈추기', exhale: '내쉬기', hold_out: '휴식', sec: '초' },
  fr: { inhale: 'Inspirez', hold_in: 'Retenez', exhale: 'Expirez', hold_out: 'Repos', sec: 's' },
  de: { inhale: 'Einatmen', hold_in: 'Halten', exhale: 'Ausatmen', hold_out: 'Ruhen', sec: 's' },
  pt: { inhale: 'Inspire', hold_in: 'Segure', exhale: 'Expire', hold_out: 'Repouse', sec: 's' },
  it: { inhale: 'Inspira', hold_in: 'Trattieni', exhale: 'Espira', hold_out: 'Riposa', sec: 's' },
  ru: { inhale: 'Вдох', hold_in: 'Задержка', exhale: 'Выдох', hold_out: 'Пауза', sec: 'с' },
  ar: { inhale: 'شهيق', hold_in: 'احبس', exhale: 'زفير', hold_out: 'راحة', sec: 'ث' },
  hi: { inhale: 'श्वास लें', hold_in: 'रोकें', exhale: 'छोड़ें', hold_out: 'विश्राम', sec: 'से' },
  th: { inhale: 'หายใจเข้า', hold_in: 'กลั้นไว้', exhale: 'หายใจออก', hold_out: 'พักนิ่ง', sec: 'วิ' },
  vi: { inhale: 'Hít vào', hold_in: 'Giữ hơi', exhale: 'Thở ra', hold_out: 'Thư giãn', sec: 'giây' },
  id: { inhale: 'Tarik Napas', hold_in: 'Tahan', exhale: 'Hembuskan', hold_out: 'Istirahat', sec: 'dtk' },
};

export function computeBreathVisualStep(
  elapsedSec: number,
  protocolId: BreathworkProtocolId,
  language: Language = 'zh'
): BreathVisualStep {
  const proto =
    BREATHWORK_PROTOCOLS.find((p) => p.id === protocolId) || BREATHWORK_PROTOCOLS[0];
  const cycle = proto.inhaleSec + proto.holdInSec + proto.exhaleSec + proto.holdOutSec;
  const safeElapsed = Number.isFinite(elapsedSec) ? Math.max(0, Math.floor(elapsedSec)) : 0;
  const s = safeElapsed % Math.max(1, cycle);
  const rawLang = typeof language === 'string' ? language.trim() : '';
  const isHant = !/^zh[-_]hans\b/i.test(rawLang) && (rawLang === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(rawLang));
  const isZh = rawLang === 'zh' || isHant || /^zh(?:[-_]|$)/i.test(rawLang);
  const isEs = rawLang === 'es' || /^es[-_]/i.test(rawLang);
  const baseLang = rawLang.toLowerCase().replace(/_/g, '-').split('-')[0];
  const langKey = isHant ? 'zh-hant' : isZh ? 'zh' : isEs ? 'es' : baseLang === 'in' ? 'id' : baseLang;
  const phaseCopy = BREATH_PHASE_LABELS[langKey] ?? BREATH_PHASE_LABELS.en;
  const safeInhale = Math.max(1, proto.inhaleSec);
  const safeExhale = Math.max(1, proto.exhaleSec);

  if (s < proto.inhaleSec) {
    const progress = (s + 1) / safeInhale;
    return {
      phase: 'inhale',
      phaseDurationSec: proto.inhaleSec,
      phaseRemainingSec: proto.inhaleSec - s,
      orbScale: Number((0.72 + progress * 0.48).toFixed(3)),
      haptic: s === 0 ? 'light' : null,
      label: `${phaseCopy.inhale} · ${proto.inhaleSec - s}${phaseCopy.sec}`,
    };
  }

  const afterIn = s - proto.inhaleSec;
  if (proto.holdInSec > 0 && afterIn < proto.holdInSec) {
    return {
      phase: 'hold_in',
      phaseDurationSec: proto.holdInSec,
      phaseRemainingSec: proto.holdInSec - afterIn,
      orbScale: 1.2,
      haptic: afterIn === 0 ? 'medium' : null,
      label: `${phaseCopy.hold_in} · ${proto.holdInSec - afterIn}${phaseCopy.sec}`,
    };
  }

  const afterHoldIn = afterIn - proto.holdInSec;
  if (afterHoldIn < proto.exhaleSec) {
    const progress = (afterHoldIn + 1) / safeExhale;
    return {
      phase: 'exhale',
      phaseDurationSec: proto.exhaleSec,
      phaseRemainingSec: proto.exhaleSec - afterHoldIn,
      orbScale: Number((1.2 - progress * 0.48).toFixed(3)),
      haptic: afterHoldIn === 0 ? 'soft' : null,
      label: `${phaseCopy.exhale} · ${proto.exhaleSec - afterHoldIn}${phaseCopy.sec}`,
    };
  }

  const afterEx = afterHoldIn - proto.exhaleSec;
  const rem = Math.max(1, proto.holdOutSec - afterEx);
  return {
    phase: 'hold_out',
    phaseDurationSec: proto.holdOutSec,
    phaseRemainingSec: rem,
    orbScale: 0.72,
    haptic: null,
    label: `${phaseCopy.hold_out} · ${rem}${phaseCopy.sec}`,
  };
}

export function buildNapWakeSchedule(durationMin: number): {
  totalSeconds: number;
  fadeOutStartSecRemaining: number;
  gentleChimeVolumes: readonly number[];
} {
  const finiteMin = Number.isFinite(durationMin) ? durationMin : 20;
  const safeMin = Math.max(1, Math.min(60, Math.round(finiteMin)));
  return {
    totalSeconds: safeMin * 60,
    fadeOutStartSecRemaining: 12,
    gentleChimeVolumes: [0.22, 0.45, 0.72],
  };
}

export interface BeginnerPostureGuide {
  id: 'office_chair' | 'home_seated';
  icon: string;
  recommendedProtocol: BreathworkProtocolId;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  badgeZh: string;
  badgeEn: string;
  badgeEs: string;
  stepsZh: readonly string[];
  stepsEn: readonly string[];
  stepsEs: readonly string[];
}

export const BEGINNER_POSTURE_GUIDES: readonly BeginnerPostureGuide[] = [
  {
    id: 'office_chair',
    icon: '💼',
    recommendedProtocol: 'office_423',
    titleZh: '工位靠椅静坐（免盘腿）',
    titleEn: 'Office Chair Reset (No Cross-Legs)',
    titleEs: 'Postura en Silla de Oficina',
    badgeZh: '适合上班族 · 对屏也能练',
    badgeEn: 'Desk-Friendly · 2-3m',
    badgeEs: 'Apto para Oficina · 2-3m',
    stepsZh: [
      '1. 双脚平踩地面、腰背轻贴椅背，臀部坐满椅面 2/3，完全不需要盘腿；',
      '2. 双手掌心向下轻放膝盖或大腿上，双肩自然下沉、下巴微收，轻闭双眼；',
      '3. 专注「4-2-3 呼吸」，呼气时默想眼皮与肩颈跟着松下来，2 分钟即可回神。',
    ],
    stepsEn: [
      '1. Keep both feet flat on the floor with lower back gently supported — never force cross-legs;',
      '2. Rest palms lightly on your thighs, drop both shoulders down, and soften your jaw;',
      '3. Gently close your eyes (or soften gaze) and follow 4-2-3 breathing for 2-3 minutes.',
    ],
    stepsEs: [
      '1. Mantén ambos pies firmes en el suelo y la espalda apoyada sin cruzar las piernas;',
      '2. Apoya las manos sobre los muslos y relaja los hombros hacia abajo;',
      '3. Cierra los ojos con suavidad y sigue el ritmo 4-2-3 durante 2-3 minutos.',
    ],
  },
  {
    id: 'home_seated',
    icon: '🌿',
    recommendedProtocol: 'dao_408',
    titleZh: '居家初阶散盘 / 床边正坐',
    titleEn: 'Beginner Loose Sit or Bedside Seated',
    titleEs: 'Postura Inicial en Casa',
    badgeZh: '适合新手 · 舒适不麻腿',
    badgeEn: 'Beginner · Zero Knee Strain',
    badgeEs: 'Principiantes · Sin Tensión',
    stepsZh: [
      '1. 臀下垫 4–6 厘米折叠毛巾或软枕，双小腿前后自然交叠（散盘）或坐床沿垂足；',
      '2. 脊柱像一串温和吊起的玉珠自然舒展即可，切忌僵硬挺胸憋气；',
      '3. 配合「道家 4-0-8 吐纳」只练一呼一吸：鼻吸 4 秒、口/鼻缓呼 8 秒不憋气。',
    ],
    stepsEn: [
      '1. Sit on a 5cm folded towel or cushion with ankles loosely crossed (or seated at bedside);',
      '2. Let the spine lengthen naturally without forcing your chest stiff;',
      '3. Follow Daoist 4-0-8 cadence: effortless 4s inhale and long 8s exhale with zero breath hold.',
    ],
    stepsEs: [
      '1. Siéntate sobre un cojín bajo con los tobillos sueltos o al borde de la cama;',
      '2. Alarga la espalda con naturalidad sin tensar el pecho;',
      '3. Sigue el ritmo 4-0-8: inhala 4s suave y exhala 8s continuo sin retener.',
    ],
  },
] as const;

const BREATHWORK_HANT_CHAR_MAP: Record<string, string> = {
  '与': '與',
  '专': '專',
  '两': '兩',
  '余': '餘',
  '养': '養',
  '冲': '衝',
  '减': '減',
  '动': '動',
  '双': '雙',
  '变': '變',
  '叠': '疊',
  '叹': '嘆',
  '后': '後',
  '复': '復',
  '头': '頭',
  '宁': '寧',
  '对': '對',
  '尽': '盡',
  '处': '處',
  '异': '異',
  '来': '來',
  '松': '鬆',
  '时': '時',
  '气': '氣',
  '温': '溫',
  '烦': '煩',
  '满': '滿',
  '着': '著',
  '盘': '盤',
  '练': '練',
  '缓': '緩',
  '经': '經',
  '约': '約',
  '纳': '納',
  '节': '節',
  '虑': '慮',
  '贴': '貼',
  '轻': '輕',
  '边': '邊',
  '适': '適',
  '钟': '鐘',
  '长': '長',
  '闭': '閉',
  '阶': '階',
  '静': '靜',
  '颈': '頸',
  '顺': '順',
  '饥': '饑',
  '饿': '餓',
  '馋': '饞',
};

/**
 * Converts Breathwork & Posture Simplified Chinese guidance copy to Traditional
 * Chinese while preserving 只, 椅面/地面, and 累了.
 */
export function toZhHantBreathworkText(input: string): string {
  if (!input) return input;
  let out = '';
  for (const ch of input) {
    out += BREATHWORK_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}

type BreathworkExtendedLocale =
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

type BreathworkExtendedDictLocale = Exclude<
  BreathworkExtendedLocale,
  'zh' | 'zh-Hant' | 'en' | 'es'
>;

function resolveBreathworkExtendedLocale(language?: string): BreathworkExtendedLocale {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const raw = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
  const base = raw.split('-')[0];
  const canonical = base === 'in' ? 'id' : base;
  if (
    canonical === 'ja' ||
    canonical === 'ko' ||
    canonical === 'fr' ||
    canonical === 'de' ||
    canonical === 'pt' ||
    canonical === 'it' ||
    canonical === 'ru' ||
    canonical === 'ar' ||
    canonical === 'hi' ||
    canonical === 'th' ||
    canonical === 'vi' ||
    canonical === 'id'
  ) {
    return canonical;
  }
  return 'en';
}

export const BEGINNER_POSTURE_I18N: Record<
  BreathworkExtendedDictLocale,
  Record<
    BeginnerPostureGuide['id'],
    { title: string; badge: string; steps: readonly [string, string, string] }
  >
> = {
  ja: {
    office_chair: {
      title: 'オフィスチェアで気分転換（あぐら不要）',
      badge: 'デスクでできる・2〜3分',
      steps: [
        '1. 両足をしっかり床につけ、腰を背もたれに軽く預けます（あぐらは不要です）。',
        '2. 手のひらを太ももにそっと置き、両肩の力を抜いてあごの緊張も緩めます。',
        '3. やさしく目を閉じるか視線を和らげ、4-2-3呼吸法を2〜3分続けましょう。',
      ],
    },
    home_seated: {
      title: '初心者向け · 楽に座るか、ベッドの端に腰かける',
      badge: '初心者向け・膝に負担のかからない姿勢',
      steps: [
        '1. 約5cmの畳んだタオルやクッションに腰を下ろし、足首をゆるく組むかベッドの端に座ります。',
        '2. 胸を張りすぎず、背骨を自然でラクな位置にすっと伸ばしましょう。',
        '3. 道家の4-0-8呼吸法に合わせ、息を止めずに4秒吸い、8秒かけて長く吐きます。',
      ],
    },
  },
  ko: {
    office_chair: {
      title: '사무용 의자에서 몸 풀기 (다리 꼬지 않고)',
      badge: '책상에서 간편하게 · 2~3분',
      steps: [
        '1. 두 발을 바닥에 평평히 대고 허리를 등받이에 가볍게 기대며 억지로 가부좌를 틀지 마세요.',
        '2. 손바닥을 허벅지 위에 가볍게 올리고 양쪽 어깨를 내리며 턱의 힘을 풀어 줍니다.',
        '3. 눈을 부드럽게 감거나 시선을 낮춘 채 4-2-3 호흡을 2~3분간 이어 가세요.',
      ],
    },
    home_seated: {
      title: '초보자용 · 편히 앉거나 침대 가장자리에 앉기',
      badge: '초급 · 무릎 부담 없이',
      steps: [
        '1. 5cm 정도 접은 수건이나 방석 위에 앉아 발목을 가볍게 교차하거나 침대 가장자리에 걸터앉으세요.',
        '2. 가슴을 억지로 뻣뻣하게 펴지 말고 척추가 자연스럽게 길어지도록 둡니다.',
        '3. 도가 4-0-8 리듬에 맞춰 숨 참기 없이 4초간 편히 들이마시고 8초간 길게 내쉬세요.',
      ],
    },
  },
  fr: {
    office_chair: {
      title: 'Pause sur une chaise de bureau, jambes décroisées',
      badge: 'Au bureau · 2 à 3 min',
      steps: [
        '1. Gardez les deux pieds à plat au sol, le bas du dos légèrement soutenu — sans jamais forcer le tailleur.',
        '2. Posez les paumes doucement sur vos cuisses, relâchez les épaules et desserrez la mâchoire.',
        '3. Fermez doucement les yeux ou adoucissez le regard et suivez la respiration 4-2-3 pendant 2 à 3 minutes.',
      ],
    },
    home_seated: {
      title: 'Pour débuter, asseyez-vous à l’aise ou au bord du lit',
      badge: 'Débutant · Sans solliciter les genoux',
      steps: [
        '1. Asseyez-vous sur une serviette pliée ou un coussin de 5 cm, chevilles croisées souplement ou au bord du lit.',
        '2. Laissez la colonne s’allonger naturellement sans raidir ni bomber la poitrine.',
        '3. Suivez le rythme taoïste 4-0-8 : inspirez sans effort en 4 s puis expirez longuement en 8 s sans apnée.',
      ],
    },
  },
  de: {
    office_chair: {
      title: 'Pause auf dem Bürostuhl (ohne Schneidersitz)',
      badge: 'Am Schreibtisch · 2–3 Min.',
      steps: [
        '1. Stelle beide Füße flach auf den Boden und lehne den unteren Rücken sanft an — kein Schneidersitz nötig.',
        '2. Lege die Handflächen locker auf die Oberschenkel, lass die Schultern sinken und löse den Kiefer.',
        '3. Schließe sanft die Augen (oder weicher Blick) und atme 2–3 Minuten lang im 4-2-3-Rhythmus.',
      ],
    },
    home_seated: {
      title: 'Für Einsteiger · Locker oder auf der Bettkante sitzen',
      badge: 'Für Einsteiger · Ohne Kniebelastung',
      steps: [
        '1. Setze dich auf ein 5 cm gefaltetes Handtuch oder Kissen mit locker gekreuzten Knöcheln oder an die Bettkante.',
        '2. Lass die Wirbelsäule natürlich aufrichten, ohne den Brustkorb steif herauszudrücken.',
        '3. Folge der daoistischen 4-0-8-Kadenz: 4 Sek. mühelos einatmen und 8 Sek. ruhig ausatmen ohne Luftanhalten.',
      ],
    },
  },
  pt: {
    office_chair: {
      title: 'Pausa na cadeira de escritório (sem cruzar as pernas)',
      badge: 'Para fazer à mesa · 2–3 min',
      steps: [
        '1. Mantenha os dois pés apoiados no chão com a lombar bem sustentada — nunca force pernas cruzadas.',
        '2. Repouse as palmas suavemente nas coxas, solte os ombros para baixo e relaxe a mandíbula.',
        '3. Feche os olhos com delicadeza (ou suavize o olhar) e siga a respiração 4-2-3 por 2–3 minutos.',
      ],
    },
    home_seated: {
      title: 'Para iniciantes: sente-se à vontade ou na beira da cama',
      badge: 'Iniciante · Sem sobrecarga nos joelhos',
      steps: [
        '1. Sente-se sobre uma toalha dobrada ou almofada de 5 cm com os tornozelos soltos, ou na beira da cama.',
        '2. Deixe a coluna se alongar naturalmente sem enrijecer o peito.',
        '3. Siga o ritmo taoista 4-0-8: inspire sem esforço por 4 s e expire longo por 8 s, sem prender o ar.',
      ],
    },
  },
  it: {
    office_chair: {
      title: 'Pausa sulla sedia da ufficio (senza incrociare le gambe)',
      badge: 'Alla scrivania · 2–3 min',
      steps: [
        '1. Tieni entrambi i piedi ben appoggiati a terra con la zona lombare sostenuta, senza forzare gambe incrociate.',
        '2. Appoggia i palmi leggeri sulle cosce, lascia scendere le spalle e rilassa la mascella.',
        '3. Chiudi dolcemente gli occhi (o addolcisci lo sguardo) e segui il respiro 4-2-3 per 2–3 minuti.',
      ],
    },
    home_seated: {
      title: 'Per iniziare, siediti in una posizione comoda o sul bordo del letto',
      badge: 'Per principianti · Nessuno sforzo per le ginocchia',
      steps: [
        '1. Siediti su un asciugamano piegato o un cuscino di 5 cm con le caviglie incrociate morbide o sul bordo del letto.',
        '2. Lascia che la colonna si distenda in modo naturale senza irrigidire il petto.',
        '3. Segui il ritmo taoista 4-0-8: inspiro leggero di 4 s e lunga espiro di 8 s senza apnee.',
      ],
    },
  },
  ru: {
    office_chair: {
      title: 'Передышка на офисном стуле (не скрещивая ноги)',
      badge: 'За рабочим столом · 2–3 мин',
      steps: [
        '1. Поставьте обе стопы ровно на пол и слегка обопритесь поясницей о спинку — скрещивать ноги не нужно.',
        '2. Мягко положите ладони на бёдра, опустите плечи и расслабьте челюсть.',
        '3. Прикройте глаза (или смягчите взгляд) и дышите в ритме 4-2-3 в течение 2–3 минут.',
      ],
    },
    home_seated: {
      title: 'Для начинающих: свободная поза сидя или на краю кровати',
      badge: 'Для начинающих · Без нагрузки на колени',
      steps: [
        '1. Сядьте на сложенное полотенце или подушку высотой 5 см, свободно скрестив щиколотки, либо на край кровати.',
        '2. Позвольте позвоночнику мягко вытянуться вверх без напряжения в грудной клетке.',
        '3. Следуйте даосскому ритму 4-0-8: спокойный вдох 4 с и плавный выдох 8 с без задержки дыхания.',
      ],
    },
  },
  ar: {
    office_chair: {
      title: 'استراحة على كرسي المكتب (دون تربيع الساقين)',
      badge: 'مناسب للمكتب · ٢–٣ دقائق',
      steps: [
        '1. ثبّت قدميك مسطحتين على الأرض مع إسناد لطيف لأسفل الظهر — دون إجبار نفسك على التربيع.',
        '2. أرح كفيك بخفة على فخذيك، أنزل كتفيك للأسفل، وأرخِ فكك.',
        '3. أغمض عينيك برفق أو ليّن نظرك وتابع تنفّس 4-2-3 لمدة دقيقتين إلى ثلاث دقائق.',
      ],
    },
    home_seated: {
      title: 'للمبتدئين: اجلس بوضعية مريحة أو على حافة السرير',
      badge: 'للمبتدئين · بلا إجهاد للركبتين',
      steps: [
        '1. اجلس على منشفة مطوية أو وسادة بارتفاع 5 سم مع تقاطع مريح للكاحلين أو على حافة السرير.',
        '2. دع عمودك الفقري يستطيل بطبيعية دون شدّ الصدر أو تيبّسه.',
        '3. اتبع الإيقاع الطاوي 4-0-8: شهيق مريح 4 ثوانٍ ثم زفير طويل 8 ثوانٍ دون حبس النفس.',
      ],
    },
  },
  hi: {
    office_chair: {
      title: 'दफ़्तर की कुर्सी पर तरोताज़ा हों (बिना पालथी लगाए)',
      badge: 'मेज़ पर बैठे-बैठे · 2–3 मिनट',
      steps: [
        '1. दोनों पैर ज़मीन पर सपाट रखें और कमर को हल्का सहारा दें — पालथी लगाने का दबाव न डालें।',
        '2. हथेलियाँ जाँघों पर हल्के से रखें, दोनों कंधे ढीले छोड़ें और जबड़ा शांत करें।',
        '3. धीरे से आँखें बंद करें (या दृष्टि कोमल रखें) और 2–3 मिनट तक 4-2-3 श्वास का अभ्यास करें।',
      ],
    },
    home_seated: {
      title: 'शुरुआत के लिए सहज आसन या बिस्तर के किनारे बैठें',
      badge: 'शुरुआती अभ्यास · घुटनों पर कोई दबाव नहीं',
      steps: [
        '1. 5 सेमी मुड़े तौलिये या गद्दी पर टखनों को सहज ढीला रखकर बैठें (या बिस्तर के किनारे बैठें)।',
        '2. सीने को बिना सख्त किए रीढ़ को सहज रूप से सीधा और लंबा होने दें।',
        '3. ताओवादी 4-0-8 लय अपनाएँ: बिना साँस रोके 4 सेकंड सहज श्वास लें और 8 सेकंड लंबा छोड़ें।',
      ],
    },
  },
  th: {
    office_chair: {
      title: 'นั่งพักบนเก้าอี้ทำงาน (ไม่ต้องขัดสมาธิ)',
      badge: 'ฝึกที่โต๊ะทำงาน · 2-3 นาที',
      steps: [
        '1. วางเท้าทั้งสองราบบนพื้นและพิงหลังส่วนล่างเบา ๆ — ไม่ต้องฝืนนั่งขัดสมาธิ',
        '2. วางฝ่ามือเบา ๆ บนหน้าตัก ผ่อนไหล่ลงทั้งสองข้าง และคลายกรามให้สบาย',
        '3. หลับตาเบา ๆ (หรือผ่อนสายตา) แล้วหายใจตามจังหวะ 4-2-3 นาน 2-3 นาที',
      ],
    },
    home_seated: {
      title: 'ท่านั่งสำหรับผู้เริ่มต้น: นั่งสบาย ๆ หรือนั่งขอบเตียง',
      badge: 'สำหรับมือใหม่ · ไม่ลงน้ำหนักที่เข่า',
      steps: [
        '1. นั่งบนผ้าขนหนูพับหรือเบาะหนา 5 ซม. โดยไขว้ข้อเท้าหลวม ๆ หรือนั่งที่ขอบเตียง',
        '2. ปล่อยให้แนวกระดูกสันหลังยืดตรงอย่างเป็นธรรมชาติโดยไม่เกร็งหน้าอก',
        '3. หายใจตามจังหวะเต๋า 4-0-8: สูดเข้าสบาย ๆ 4 วินาที แล้วผ่อนออกยาว 8 วินาทีโดยไม่กลั้นลมหายใจ',
      ],
    },
  },
  vi: {
    office_chair: {
      title: 'Thư giãn trên ghế văn phòng (không cần ngồi xếp bằng)',
      badge: 'Tập tại bàn · 2-3 phút',
      steps: [
        '1. Đặt hai bàn chân phẳng trên sàn, tựa nhẹ thắt lưng — không cần ép ngồi xếp bằng.',
        '2. Đặt nhẹ lòng bàn tay lên đùi, thả lỏng hai vai và thư giãn quai hàm.',
        '3. Khép nhẹ mắt (hoặc hạ dịu ánh nhìn) và hít thở theo nhịp 4-2-3 trong 2-3 phút.',
      ],
    },
    home_seated: {
      title: 'Người mới: Ngồi thả lỏng hoặc ngồi ở mép giường',
      badge: 'Cho người mới · Không gây áp lực lên gối',
      steps: [
        '1. Ngồi lên khăn gấp hoặc đệm cao 5 cm, bắt chéo cổ chân nhẹ nhàng hoặc ngồi ở mép giường.',
        '2. Giữ cột sống vươn thẳng tự nhiên mà không gồng cứng lồng ngực.',
        '3. Theo nhịp Đạo gia 4-0-8: hít vào nhẹ nhàng 4 giây rồi thở ra chậm 8 giây, không nín thở.',
      ],
    },
  },
  id: {
    office_chair: {
      title: 'Duduk Santai di Kursi Kerja (Tanpa Bersila)',
      badge: 'Ramah Meja Kerja · 2-3m',
      steps: [
        '1. Pijakan kedua kaki rata di lantai dengan punggung bawah tertopang lembut — jangan paksakan bersila.',
        '2. Letakkan telapak tangan ringan di paha, turunkan kedua bahu, dan lemaskan rahang.',
        '3. Pejamkan mata perlahan (atau lembutkan tatapan) lalu ikuti napas 4-2-3 selama 2-3 menit.',
      ],
    },
    home_seated: {
      title: 'Duduk Longgar Pemula atau di Tepi Kasur',
      badge: 'Pemula · Tanpa Beban Lutut',
      steps: [
        '1. Duduk di atas handuk lipat atau bantal tipis 5 cm dengan pergelangan kaki menyilang longgar (atau di tepi kasur).',
        '2. Biarkan tulang belakang memanjang alami tanpa membusungkan dada secara kaku.',
        '3. Ikuti irama Dao 4-0-8: tarik napas ringan 4 detik lalu hembuskan panjang 8 detik tanpa menahan napas.',
      ],
    },
  },
};

/**
 * Resolves a beginner seated posture guide (title, badge, and steps) in all 16 locales.
 */
export function localizeBeginnerPostureGuide(
  guide: BeginnerPostureGuide,
  language?: string
): { title: string; badge: string; steps: readonly string[] } {
  const loc = resolveBreathworkExtendedLocale(language);
  if (loc === 'zh-Hant') {
    return {
      title: toZhHantBreathworkText(guide.titleZh),
      badge: toZhHantBreathworkText(guide.badgeZh),
      steps: guide.stepsZh.map(toZhHantBreathworkText),
    };
  }
  if (loc === 'zh') {
    return { title: guide.titleZh, badge: guide.badgeZh, steps: guide.stepsZh };
  }
  if (loc === 'es') {
    return { title: guide.titleEs, badge: guide.badgeEs, steps: guide.stepsEs };
  }
  if (loc === 'en') {
    return { title: guide.titleEn, badge: guide.badgeEn, steps: guide.stepsEn };
  }
  return (
    BEGINNER_POSTURE_I18N[loc]?.[guide.id] ?? {
      title: guide.titleEn,
      badge: guide.badgeEn,
      steps: guide.stepsEn,
    }
  );
}

export const BREATHWORK_PROTOCOL_I18N: Record<
  BreathworkExtendedDictLocale,
  Record<BreathworkProtocolId, { title: string; subtitle: string }>
> = {
  ja: {
    dao_408: {
      title: '道教の4-0-8呼吸法・なめらかに吐く',
      subtitle: '4秒吸い、息を止めずに8秒かけてなめらかに吐きます。道家の呼吸法で心を穏やかに。',
    },
    office_423: {
      title: 'デスクで4-2-3呼吸 · 目を閉じて手軽に気分転換',
      subtitle: '4秒吸って、2秒止めて、3秒吐きます。仕事の合間に椅子に座ったまま目を休め、手軽に元気を取り戻しましょう。',
    },
    box_4444: {
      title: 'ボックス呼吸 4-4-4-4・集中',
      subtitle: '吸う・止める・吐く・止めるを各4秒。急な緊張を和らげ、昼の集中力を整えます。',
    },
    calm_478: {
      title: '4-7-8・深くくつろぐ呼吸',
      subtitle: '8秒かけて長く息を吐くと、副交感神経が優位になり、体が深く休まります。',
    },
    resonance_55: {
      title: '6-6共鳴呼吸・心拍変動を整える',
      subtitle: '6秒吸って6秒吐く、なめらかな呼吸で、呼吸と鼓動のリズムを整えましょう。',
    },
    sigh_physio: {
      title: '生理的ため息 · すばやく気持ちを整える',
      subtitle: '肺にたまった息をすばやく吐き出し、60秒で急な緊張を和らげます。',
    },
  },
  ko: {
    dao_408: {
      title: '도교식 4-0-8 호흡 · 부드럽게 내쉬기',
      subtitle: '4초간 들이쉬고 멈추지 말고 8초간 부드럽게 내쉬는 도가의 평온 호흡',
    },
    office_423: {
      title: '책상에서 4-2-3 호흡 · 잠깐 눈 감고 쉬기',
      subtitle: '4초 들이쉬고 2초 멈췄다가 3초 내쉬어요. 일하다 의자에 앉은 채 눈을 쉬고 기운을 되찾아요.',
    },
    box_4444: {
      title: '사각 호흡 4-4-4-4 · 집중',
      subtitle: '호흡의 네 단계를 각각 4초씩 이어 가면 갑자기 높아진 긴장이 가라앉고 한낮에 집중하기 쉬워져요.',
    },
    calm_478: {
      title: '4-7-8 · 깊은 이완',
      subtitle: '8초 동안 길게 내쉬면 부교감신경이 활성화되어 몸이 깊이 쉬는 데 도움이 돼요.',
    },
    resonance_55: {
      title: '6-6 공명 호흡 · 심박 변이도 균형',
      subtitle: '6초 들이쉬고 6초 내쉬는 부드러운 호흡으로 숨과 심장 박동의 리듬을 맞춰요.',
    },
    sigh_physio: {
      title: '생리적 한숨 · 빠르게 긴장 풀기',
      subtitle: '폐포에 쌓인 공기를 빠르게 내보내면 60초 만에 긴장이 가라앉아요.',
    },
  },
  fr: {
    dao_408: {
      title: 'Respiration taoïste 4-0-8 · Expirez en douceur',
      subtitle: 'Inspirez 4 s, puis expirez doucement 8 s, sans pause, pour retrouver le calme taoïste.',
    },
    office_423: {
      title: 'Respiration 4-2-3 au bureau · Pause express les yeux fermés',
      subtitle: 'Inspirez 4 s, marquez une pause de 2 s, expirez 3 s. Une pause express sur votre chaise pour retrouver de l’énergie et reposer les yeux.',
    },
    box_4444: {
      title: 'Respiration carrée 4-4-4-4 · Concentration',
      subtitle: 'Quatre temps de 4 s chacun pour apaiser les pics de stress et mieux se concentrer à la mi-journée.',
    },
    calm_478: {
      title: '4-7-8 · Détente profonde',
      subtitle: 'Une longue expiration de 8 s favorise l’activité parasympathique et un repos profond.',
    },
    resonance_55: {
      title: 'Résonance 6-6 · Équilibre de la VFC',
      subtitle: 'Inspirez doucement 6 s, puis expirez 6 s pour harmoniser le souffle et le rythme cardiaque.',
    },
    sigh_physio: {
      title: 'Soupir physiologique · Retour rapide au calme',
      subtitle: 'L’évacuation rapide de l’air des alvéoles apaise la tension aiguë en 60 secondes.',
    },
  },
  de: {
    dao_408: {
      title: 'Daoistische 4-0-8-Atmung · Sanft ausatmen',
      subtitle: 'Atme 4 Sekunden ein und ohne Pause gleichmäßig 8 Sekunden aus. Finde so zur daoistischen Ruhe.',
    },
    office_423: {
      title: '4-2-3-Atmung am Schreibtisch · Kurz die Augen schließen und durchatmen',
      subtitle: '4 Sek. einatmen, 2 Sek. halten, 3 Sek. ausatmen – so tankst du am Arbeitsplatz im Sitzen neue Kraft und entspannst die Augen.',
    },
    box_4444: {
      title: 'Quadratatmung 4-4-4-4 · Konzentration',
      subtitle: 'Vier Atemschritte à 4 Sek. dämpfen Stressspitzen und fördern mittags die Konzentration.',
    },
    calm_478: {
      title: '4-7-8 · Tief entspannen',
      subtitle: 'Acht Sekunden lang auszuatmen aktiviert den Parasympathikus und fördert tiefe Ruhe.',
    },
    resonance_55: {
      title: 'Resonanzatmung 6-6 · HRV im Gleichgewicht',
      subtitle: 'Atme gleichmäßig 6 Sek. ein und 6 Sek. aus, um Atem und Herzrhythmus in Einklang zu bringen.',
    },
    sigh_physio: {
      title: 'Physiologischer Seufzer · Schnell zur Ruhe kommen',
      subtitle: 'Zügiges Ausatmen entlastet die Lungenbläschen und lindert akute Anspannung in 60 Sekunden.',
    },
  },
  pt: {
    dao_408: {
      title: 'Respiração taoista 4-0-8 · Expiração suave',
      subtitle: 'Inspire por 4 s e, sem prender o ar, expire suavemente por 8 s para cultivar a calma taoista.',
    },
    office_423: {
      title: 'Respiração 4-2-3 à mesa · Pausa rápida de olhos fechados',
      subtitle: 'Inspire por 4 s, pause por 2 s e expire por 3 s. Uma pausa rápida na cadeira para recuperar a energia e descansar os olhos no trabalho.',
    },
    box_4444: {
      title: 'Respiração quadrada 4-4-4-4 · Foco',
      subtitle: 'Dedicar 4 s a cada etapa da respiração alivia os picos de estresse e melhora o foco ao meio-dia.',
    },
    calm_478: {
      title: '4-7-8 · Relaxamento profundo',
      subtitle: 'Expirar lentamente por 8 s favorece a ação do sistema parassimpático e o repouso profundo.',
    },
    resonance_55: {
      title: 'Ressonância 6-6 · Equilíbrio da VFC',
      subtitle: 'Inspirar e expirar suavemente por 6 s cada ajuda a harmonizar a respiração com o ritmo cardíaco.',
    },
    sigh_physio: {
      title: 'Suspiro fisiológico · Recupere a calma',
      subtitle: 'Esvaziar rapidamente os alvéolos na expiração alivia a tensão aguda em 60 segundos',
    },
  },
  it: {
    dao_408: {
      title: 'Respiro taoista 4-0-8 · Espira con dolcezza',
      subtitle: 'Inspira per 4 secondi e, senza trattenere il respiro, espira dolcemente per 8. Ritrova la calma della pratica taoista.',
    },
    office_423: {
      title: 'Respiro 4-2-3 alla scrivania · Breve pausa a occhi chiusi',
      subtitle: 'Inspira per 4 s, pausa di 2 s, espira per 3 s. Una breve pausa da seduti per ritrovare energia e riposare gli occhi al lavoro.',
    },
    box_4444: {
      title: 'Respiro quadrato 4-4-4-4 · Concentrazione',
      subtitle: 'Quattro fasi da 4 s aiutano a calmare i picchi di stress e a concentrarsi a metà giornata',
    },
    calm_478: {
      title: '4-7-8 · Rilassamento profondo',
      subtitle: 'Una lunga espirazione di 8 secondi favorisce l’attività parasimpatica e il riposo profondo.',
    },
    resonance_55: {
      title: 'Respiro di risonanza 6-6 · Equilibrio della HRV',
      subtitle: 'Inspira per 6 s ed espira per 6 s con un ritmo fluido per armonizzare respiro e battito cardiaco',
    },
    sigh_physio: {
      title: 'Sospiro fisiologico · Ritrova subito la calma',
      subtitle: 'Svuotare rapidamente gli alveoli riduce la tensione acuta in 60 secondi.',
    },
  },
  ru: {
    dao_408: {
      title: 'Даосское дыхание 4-0-8 · Плавный выдох',
      subtitle: 'Вдох 4 с и плавный выдох 8 с без задержки дыхания — мягкая даосская практика для спокойствия.',
    },
    office_423: {
      title: 'Дыхание 4-2-3 за столом · Короткая пауза с закрытыми глазами',
      subtitle: 'Вдох 4 с, пауза 2 с, выдох 3 с. Короткая практика сидя поможет взбодриться на работе и дать глазам отдых.',
    },
    box_4444: {
      title: 'Дыхание по квадрату 4-4-4-4 · Концентрация',
      subtitle: 'Все четыре фазы по 4 с — чтобы снять внезапное напряжение и сосредоточиться в середине дня.',
    },
    calm_478: {
      title: '4-7-8 · Глубокое расслабление',
      subtitle: 'Долгий выдох на 8 секунд активизирует парасимпатическую нервную систему и помогает глубже расслабиться.',
    },
    resonance_55: {
      title: 'Резонансное дыхание 6-6 · Баланс ВСР',
      subtitle: 'Плавный вдох на 6 с и выдох на 6 с помогают согласовать дыхание и сердечный ритм.',
    },
    sigh_physio: {
      title: 'Физиологический вздох · Быстро успокоиться',
      subtitle: 'Быстрое выведение углекислого газа через лёгкие помогает снять острое напряжение за 60 секунд.',
    },
  },
  ar: {
    dao_408: {
      title: 'تنفّس طاوي 4-0-8 · زفير سلس',
      subtitle: 'استنشق 4 ثوانٍ، ثم ازفر بسلاسة 8 ثوانٍ دون حبس النفَس، لتستشعر سكينة التأمل الطاوي.',
    },
    office_423: {
      title: 'تنفّس 4-2-3 على المكتب · استراحة قصيرة بعينين مغمضتين',
      subtitle: 'شهيق ٤ ثوانٍ، توقّف ثانيتين، زفير ٣ ثوانٍ — تمرين سريع على كرسي العمل لتجديد النشاط وإراحة العينين.',
    },
    box_4444: {
      title: 'تنفّس مربّع 4-4-4-4 · تركيز',
      subtitle: 'خصّص ٤ ثوانٍ لكل مرحلة من التنفّس لتخفيف التوتر المفاجئ وتحسين تركيزك ظهرًا.',
    },
    calm_478: {
      title: '4-7-8 · استرخاء عميق',
      subtitle: 'زفير طويل يدوم ٨ ثوانٍ يعزّز نشاط الجهاز العصبي نظير الودي ويساعد على الاسترخاء العميق.',
    },
    resonance_55: {
      title: 'تنفّس رنيني ٦-٦ · توازن تباين معدّل ضربات القلب',
      subtitle: 'شهيق سلس لمدة ٦ ثوانٍ وزفير للمدة نفسها يساعدان على تناغم التنفّس مع إيقاع القلب.',
    },
    sigh_physio: {
      title: 'التنهيدة الفسيولوجية · استعادة الهدوء بسرعة',
      subtitle: 'يخفّف إخراج الهواء سريعًا من الحويصلات الهوائية التوتّر الحاد خلال ٦٠ ثانية.',
    },
  },
  hi: {
    dao_408: {
      title: 'ताओवादी 4-0-8 श्वास · सहजता से साँस छोड़ें',
      subtitle: 'शांति का सहज ताओवादी अभ्यास: 4 सेकंड साँस लें और बिना रोके 8 सेकंड में धीरे से छोड़ें।',
    },
    office_423: {
      title: 'मेज़ पर 4-2-3 श्वास अभ्यास · पल भर आँखें बंद कर तरोताज़ा हों',
      subtitle: '4 सेकंड साँस लें, 2 सेकंड रुकें, 3 सेकंड साँस छोड़ें। काम के बीच कुर्सी पर बैठे-बैठे फुर्ती पाएँ और आँखों को आराम दें।',
    },
    box_4444: {
      title: 'चार समान चरण 4-4-4-4 · एकाग्रता',
      subtitle: 'साँस के चारों चरण 4-4 सेकंड के रखें। इससे अचानक बढ़ा तनाव घटता है और दोपहर में ध्यान बेहतर लगता है।',
    },
    calm_478: {
      title: '4-7-8 · गहरा विश्राम',
      subtitle: '8 सेकंड तक धीरे साँस छोड़ने से स्वायत्त तंत्रिका तंत्र का विश्राम वाला हिस्सा सक्रिय होता है और शरीर गहरे आराम की ओर जाता है।',
    },
    resonance_55: {
      title: 'लयबद्ध श्वास 6-6 · हृदयगति परिवर्तनशीलता का संतुलन',
      subtitle: '6 सेकंड में सहजता से साँस लें और 6 सेकंड में छोड़ें। इससे साँस और धड़कन की लय में तालमेल आता है।',
    },
    sigh_physio: {
      title: 'सहज गहरी आह · तुरंत सहज होने का अभ्यास',
      subtitle: 'फेफड़ों की वायुकोषिकाओं से तेज़ी से हवा निकलने पर 60 सेकंड में तीव्र तनाव घटता है।',
    },
  },
  th: {
    dao_408: {
      title: 'หายใจแบบเต๋า 4-0-8 · ผ่อนลมออกสม่ำเสมอ',
      subtitle: 'หายใจเข้า 4 วินาที แล้วผ่อนออกช้า ๆ 8 วินาทีโดยไม่กลั้น ให้ใจสงบตามวิถีเต๋า',
    },
    office_423: {
      title: 'หายใจแบบ 4-2-3 ที่โต๊ะ · หลับตาพักสักครู่',
      subtitle: 'หายใจเข้า 4 วินาที พัก 2 วินาที หายใจออก 3 วินาที นั่งทำที่โต๊ะทำงานเพื่อพักสายตาและเติมพลังได้ในเวลาสั้น ๆ',
    },
    box_4444: {
      title: 'หายใจแบบกล่อง 4-4-4-4 · ฝึกสมาธิ',
      subtitle: 'ให้แต่ละช่วงของการหายใจยาวเท่ากันช่วงละ 4 วินาที ช่วยคลายความเครียดฉับพลันและเพิ่มสมาธิตอนเที่ยง',
    },
    calm_478: {
      title: '4-7-8 · ผ่อนคลายอย่างล้ำลึก',
      subtitle: 'การผ่อนลมหายใจออกยาว 8 วินาทีช่วยให้ระบบประสาทพาราซิมพาเทติกพาร่างกายเข้าสู่ภาวะพักลึก',
    },
    resonance_55: {
      title: 'หายใจเข้า–ออก 6-6 · ปรับสมดุลความแปรปรวนของอัตราการเต้นหัวใจ',
      subtitle: 'หายใจเข้า 6 วินาที ออก 6 วินาทีอย่างสม่ำเสมอ ให้ลมหายใจกับจังหวะหัวใจสอดคล้องกัน',
    },
    sigh_physio: {
      title: 'หายใจเข้าสองจังหวะแล้วถอนหายใจ · ผ่อนคลายทันใจ',
      subtitle: 'การระบายลมออกจากถุงลมปอดอย่างรวดเร็วช่วยคลายความตึงเครียดเฉียบพลันใน 60 วินาที',
    },
  },
  vi: {
    dao_408: {
      title: 'Thở 4-0-8 theo Đạo gia · Thở ra nhẹ và đều',
      subtitle: 'Hít vào 4 giây, không nín thở, thở ra êm trong 8 giây để tĩnh tâm theo cách của Đạo gia.',
    },
    office_423: {
      title: 'Thở 4-2-3 tại bàn · Nhắm mắt thư giãn nhanh',
      subtitle: 'Hít vào 4 giây, giữ 2 giây, thở ra 3 giây ngay tại ghế làm việc để nhanh chóng lấy lại sức và cho mắt nghỉ ngơi.',
    },
    box_4444: {
      title: 'Thở vuông 4-4-4-4 · Tập trung',
      subtitle: 'Mỗi nhịp kéo dài 4 giây giúp làm dịu căng thẳng đột ngột và tăng tập trung vào buổi trưa.',
    },
    calm_478: {
      title: '4-7-8 · Thư giãn sâu',
      subtitle: 'Thở ra chậm trong 8 giây giúp hệ phó giao cảm đưa cơ thể vào trạng thái nghỉ ngơi sâu.',
    },
    resonance_55: {
      title: 'Thở cộng hưởng 6-6 · Cân bằng biến thiên nhịp tim',
      subtitle: 'Hít vào 6 giây, thở ra 6 giây thật đều để nhịp thở hài hòa với nhịp tim.',
    },
    sigh_physio: {
      title: 'Thở dài sinh lý · Nhanh chóng lấy lại bình tĩnh',
      subtitle: 'Nhanh chóng đẩy khí ra khỏi phế nang giúp dịu cơn căng thẳng trong 60 giây.',
    },
  },
  id: {
    dao_408: {
      title: 'Daois 4-0-8 · Hembusan Halus',
      subtitle: 'Tarik napas 4 detik, tanpa menahan napas, hembuskan lembut 8 detik — ketenangan ala Daois',
    },
    office_423: {
      title: 'Meja Kerja 4-2-3 · Istirahat Mata Cepat',
      subtitle: '4 detik tarik, 2 detik jeda, 3 detik hembus — pemulihan energi dan mata cepat sambil duduk di kursi',
    },
    box_4444: {
      title: 'Kotak 4-4-4-4 · Fokus',
      subtitle: 'Keempat sisi 4 detik yang seimbang meredakan stres mendadak dan menajamkan fokus siang hari',
    },
    calm_478: {
      title: '4-7-8 · Relaksasi Mendalam',
      subtitle: 'Hembusan panjang 8 detik mengaktifkan sistem saraf parasimpatis menuju istirahat mendalam',
    },
    resonance_55: {
      title: 'Resonansi 6-6 · Keseimbangan HRV',
      subtitle: 'Irama halus 6 detik tarik / 6 detik hembus menyelaraskan napas dengan irama jantung',
    },
    sigh_physio: {
      title: 'Helas Fisiologis · Reset Cepat',
      subtitle: 'Pelepasan napas paru yang cepat menurunkan ketegangan akut hanya dalam 60 detik',
    },
  },
};

/**
 * Resolves a breathwork protocol's title and subtitle in all 16 locales.
 */
export function localizeBreathworkProtocol(
  proto: BreathworkProtocol,
  language?: string
): { title: string; subtitle: string } {
  const loc = resolveBreathworkExtendedLocale(language);
  if (loc === 'zh-Hant') {
    return {
      title: toZhHantBreathworkText(proto.titleZh),
      subtitle: toZhHantBreathworkText(proto.subtitleZh),
    };
  }
  if (loc === 'zh') return { title: proto.titleZh, subtitle: proto.subtitleZh };
  if (loc === 'es') return { title: proto.titleEs, subtitle: proto.subtitleEs };
  if (loc === 'en') return { title: proto.titleEn, subtitle: proto.subtitleEn };
  return BREATHWORK_PROTOCOL_I18N[loc]?.[proto.id] ?? { title: proto.titleEn, subtitle: proto.subtitleEn };
}

export type BreathworkModalTabId = 'breathwork' | 'posture' | 'nap';
export type NapAmbientId = 'rain' | 'ocean' | 'insects' | 'none';

export const BREATHWORK_MODAL_TAB_I18N: Record<
  BreathworkExtendedLocale,
  Record<BreathworkModalTabId, string>
> = {
  zh: { breathwork: '🌬️ 呼吸动画', posture: '🪑 免盘腿坐姿', nap: '🌙 午休小憩' },
  'zh-Hant': { breathwork: '🌬️ 呼吸動畫', posture: '🪑 免盤腿坐姿', nap: '🌙 午休小憩' },
  en: { breathwork: '🌬️ Breathe', posture: '🪑 Posture', nap: '🌙 Nap' },
  es: { breathwork: '🌬️ Respirar', posture: '🪑 Postura', nap: '🌙 Siesta' },
  ja: { breathwork: '🌬️ 呼吸ガイド', posture: '🪑 やさしい姿勢', nap: '🌙 ひと休み' },
  ko: { breathwork: '🌬️ 호흡 가이드', posture: '🪑 편안한 자세', nap: '🌙 짧은 낮잠' },
  fr: { breathwork: '🌬️ Respirer', posture: '🪑 Assise', nap: '🌙 Sieste' },
  de: { breathwork: '🌬️ Atmen', posture: '🪑 Haltung', nap: '🌙 Kurzschlaf' },
  pt: { breathwork: '🌬️ Respirar', posture: '🪑 Postura', nap: '🌙 Soneca' },
  it: { breathwork: '🌬️ Respira', posture: '🪑 Postura', nap: '🌙 Riposino' },
  ru: { breathwork: '🌬️ Дыхание', posture: '🪑 Поза', nap: '🌙 Дрёма' },
  ar: { breathwork: '🌬️ التنفس', posture: '🪑 الجلسة', nap: '🌙 قيلولة' },
  hi: { breathwork: '🌬️ श्वास', posture: '🪑 आसन', nap: '🌙 झपकी' },
  th: { breathwork: '🌬️ ลมหายใจ', posture: '🪑 ท่านั่ง', nap: '🌙 งีบพัก' },
  vi: { breathwork: '🌬️ Hơi thở', posture: '🪑 Tư thế', nap: '🌙 Nghỉ trưa' },
  id: { breathwork: '🌬️ Napas', posture: '🪑 Postur', nap: '🌙 Tidur Siang' },
};

/**
 * Resolves a Breathwork & Nap Modal top tab label across all 16 locales.
 */
export function localizeBreathworkModalTab(
  tabId: BreathworkModalTabId,
  language?: string
): string {
  const loc = resolveBreathworkExtendedLocale(language);
  const dict = BREATHWORK_MODAL_TAB_I18N[loc] ?? BREATHWORK_MODAL_TAB_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, tabId)
    ? dict[tabId]
    : BREATHWORK_MODAL_TAB_I18N.en.breathwork;
}

export const NAP_AMBIENT_I18N: Record<
  BreathworkExtendedLocale,
  Record<NapAmbientId, string>
> = {
  zh: { rain: '🌧️ 微雨', ocean: '🌊 海浪', insects: '🦗 夏虫', none: '🤫 静音' },
  'zh-Hant': { rain: '🌧️ 微雨', ocean: '🌊 海浪', insects: '🦗 夏蟲', none: '🤫 靜音' },
  en: { rain: '🌧️ Rain', ocean: '🌊 Ocean', insects: '🦗 Night', none: '🤫 Silent' },
  es: { rain: '🌧️ Lluvia', ocean: '🌊 Océano', insects: '🦗 Noche', none: '🤫 Silencio' },
  ja: { rain: '🌧️ 雨の音', ocean: '🌊 波の音', insects: '🦗 虫の音', none: '🤫 サイレント' },
  ko: { rain: '🌧️ 빗소리', ocean: '🌊 파도', insects: '🦗 밤벌레', none: '🤫 무음' },
  fr: { rain: '🌧️ Pluie', ocean: '🌊 Océan', insects: '🦗 Nuit', none: '🤫 Silence' },
  de: { rain: '🌧️ Regen', ocean: '🌊 Wellen', insects: '🦗 Nacht', none: '🤫 Stille' },
  pt: { rain: '🌧️ Chuva', ocean: '🌊 Oceano', insects: '🦗 Noite', none: '🤫 Silêncio' },
  it: { rain: '🌧️ Pioggia', ocean: '🌊 Oceano', insects: '🦗 Notte', none: '🤫 Silenzio' },
  ru: { rain: '🌧️ Дождь', ocean: '🌊 Волны', insects: '🦗 Ночь', none: '🤫 Тишина' },
  ar: { rain: '🌧️ مطر', ocean: '🌊 محيط', insects: '🦗 ليل', none: '🤫 صامت' },
  hi: { rain: '🌧️ वर्षा', ocean: '🌊 लहरें', insects: '🦗 रात्रि', none: '🤫 मौन' },
  th: { rain: '🌧️ เสียงฝน', ocean: '🌊 เสียงคลื่น', insects: '🦗 ยามค่ำ', none: '🤫 เงียบสงบ' },
  vi: { rain: '🌧️ Tiếng mưa', ocean: '🌊 Sóng biển', insects: '🦗 Đêm hè', none: '🤫 Yên tĩnh' },
  id: { rain: '🌧️ Hujan', ocean: '🌊 Ombak', insects: '🦗 Malam', none: '🤫 Hening' },
};

/**
 * Resolves a Power Nap ambient sound chip label across all 16 locales.
 */
export function localizeNapAmbient(ambientId: NapAmbientId, language?: string): string {
  const loc = resolveBreathworkExtendedLocale(language);
  const dict = NAP_AMBIENT_I18N[loc] ?? NAP_AMBIENT_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, ambientId)
    ? dict[ambientId]
    : NAP_AMBIENT_I18N.en.none;
}
