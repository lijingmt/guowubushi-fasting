export type BreathHapticPresetId = 'dao_408' | 'office_423' | 'office_446' | 'deep_478';

export interface BreathHapticPreset {
  id: BreathHapticPresetId;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
}

export const BREATH_HAPTIC_PRESETS: Record<BreathHapticPresetId, BreathHapticPreset> = {
  dao_408: {
    id: 'dao_408',
    inhaleSec: 4,
    holdSec: 0,
    exhaleSec: 8,
    titleZh: '4-0-8 道家吐纳',
    titleEn: '4-0-8 Daoist Smooth',
    descZh: '吸4秒·不停顿·呼8秒，顺气消食零憋气，最适合初阶打坐',
    descEn: '4s inhale, 0s hold, 8s smooth exhale for beginners & digestion',
  },
  office_423: {
    id: 'office_423',
    inhaleSec: 4,
    holdSec: 2,
    exhaleSec: 3,
    titleZh: '4-2-3 工位养神',
    titleEn: '4-2-3 Desk Reset',
    descZh: '吸4秒·轻停2秒·呼3秒，上班闭目静坐快速清脑回神',
    descEn: '4s in, 2s pause, 3s out for rapid office chair mental reset',
  },
  office_446: {
    id: 'office_446',
    inhaleSec: 4,
    holdSec: 4,
    exhaleSec: 6,
    titleZh: '4-4-6 静息木鱼',
    titleEn: '4-4-6 Calm Haptic',
    descZh: '吸气渐密→屏息微颤→呼气清叩，闭眼无声入定',
    descEn: 'Inhale ramp, quiet hold, crisp exhale pulse',
  },
  deep_478: {
    id: 'deep_478',
    inhaleSec: 4,
    holdSec: 7,
    exhaleSec: 8,
    titleZh: '4-7-8 安眠共振',
    titleEn: '4-7-8 Deep Unwind',
    descZh: '加长屏息与缓呼降频，午休与睡前快速放松神经',
    descEn: 'Extended hold and exhale cadence for deep parasympathetic calm',
  },
};

export interface BreathHapticCue {
  phase: 'inhale' | 'hold' | 'exhale';
  cycleLength: number;
  secInCycle: number;
  haptic: 'light' | 'medium' | 'heavy' | null;
  labelZh: string;
  labelEn: string;
}

export function getBreathHapticCue(
  elapsedSec: number,
  presetId: BreathHapticPresetId = 'office_446'
): BreathHapticCue {
  const preset =
    typeof presetId === 'string' && Object.prototype.hasOwnProperty.call(BREATH_HAPTIC_PRESETS, presetId)
      ? BREATH_HAPTIC_PRESETS[presetId]
      : BREATH_HAPTIC_PRESETS.office_446;
  const cycleLength = Math.max(1, preset.inhaleSec + preset.holdSec + preset.exhaleSec);
  const safeSec = Number.isFinite(elapsedSec) ? Math.max(0, Math.floor(elapsedSec)) : 0;
  const secInCycle = safeSec % cycleLength;

  if (secInCycle < preset.inhaleSec) {
    const haptic =
      secInCycle === 0
        ? 'light'
        : secInCycle === Math.floor(preset.inhaleSec / 2)
        ? 'medium'
        : null;
    return {
      phase: 'inhale',
      cycleLength,
      secInCycle,
      haptic,
      labelZh: `吸气 · ${preset.inhaleSec - secInCycle}s`,
      labelEn: `Inhale · ${preset.inhaleSec - secInCycle}s`,
    };
  }

  if (preset.holdSec > 0 && secInCycle < preset.inhaleSec + preset.holdSec) {
    const holdElapsed = secInCycle - preset.inhaleSec;
    return {
      phase: 'hold',
      cycleLength,
      secInCycle,
      haptic: holdElapsed === 0 ? 'heavy' : null,
      labelZh: `止观 · ${preset.holdSec - holdElapsed}s`,
      labelEn: `Hold · ${preset.holdSec - holdElapsed}s`,
    };
  }

  const exhaleElapsed = secInCycle - preset.inhaleSec - preset.holdSec;
  const haptic =
    exhaleElapsed === 0 || exhaleElapsed === Math.floor(preset.exhaleSec / 2)
      ? 'light'
      : null;
  return {
    phase: 'exhale',
    cycleLength,
    secInCycle,
    haptic,
    labelZh: `松呼 · ${preset.exhaleSec - exhaleElapsed}s`,
    labelEn: `Exhale · ${preset.exhaleSec - exhaleElapsed}s`,
  };
}

const BREATH_HAPTIC_HANT_CHAR_MAP: Record<string, string> = {
  与: '與',
  声: '聲',
  无: '無',
  松: '鬆',
  气: '氣',
  渐: '漸',
  纳: '納',
  经: '經',
  缓: '緩',
  脑: '腦',
  观: '觀',
  轻: '輕',
  适: '適',
  长: '長',
  闭: '閉',
  阶: '階',
  顿: '頓',
  频: '頻',
  颤: '顫',
  养: '養',
  鱼: '魚',
  顺: '順',
  静: '靜',
};

const BREATH_HAPTIC_HANT_REGEX = new RegExp(
  `[${Object.keys(BREATH_HAPTIC_HANT_CHAR_MAP).join('')}]`,
  'g'
);

/**
 * Converts breath haptic preset titles, descriptions & phase labels into Traditional Chinese cleanly.
 */
export function toZhHantBreathHapticText(text: string): string {
  if (!text) return '';
  return text.replace(BREATH_HAPTIC_HANT_REGEX, (ch) => BREATH_HAPTIC_HANT_CHAR_MAP[ch] ?? ch);
}
