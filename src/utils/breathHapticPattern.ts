export type BreathHapticPresetId = 'office_446' | 'deep_478';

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
  const preset = BREATH_HAPTIC_PRESETS[presetId] || BREATH_HAPTIC_PRESETS.office_446;
  const cycleLength = preset.inhaleSec + preset.holdSec + preset.exhaleSec;
  const safeSec = Math.max(0, Math.floor(elapsedSec));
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

  if (secInCycle < preset.inhaleSec + preset.holdSec) {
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
