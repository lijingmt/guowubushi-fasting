import type { Language } from '../i18n/translations';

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
