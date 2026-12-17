import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
import type { MeditationModeId } from './meditationModes';
import {
  isValidScriptureId,
  type MokugyoTempoId,
  type ScriptureId,
} from './meditationScriptures';

export type PresetBackgroundSound = 'none' | 'insects' | 'ocean' | 'rain' | 'birds';

export interface MeditationPreset {
  id: string;
  nameZh: string;
  nameZhHant?: string;
  nameEn: string;
  nameEs: string;
  mode: MeditationModeId;
  durationMin: number;
  scriptureId: ScriptureId;
  mokugyoTempo: MokugyoTempoId;
  backgroundSound: PresetBackgroundSound;
  voiceGuideEnabled: boolean;
  isBuiltIn?: boolean;
}

const PRESETS_STORAGE_KEY = '@guowu_meditation_presets_v1';
const MAX_CUSTOM_PRESETS = 6;
const VALID_BACKGROUND_SOUNDS = new Set<PresetBackgroundSound>(['none', 'insects', 'ocean', 'rain', 'birds']);
const VALID_MODES = new Set<MeditationModeId>([
  'standard',
  'vitality_transmutation',
  'ear_organ_perfect',
  'cantongqi_alchemy',
]);
const VALID_TEMPOS = new Set<MokugyoTempoId>(['off', 'slow', 'medium', 'normal', 'brisk', 'fast']);
let presetWriteQueue: Promise<unknown> = Promise.resolve();
let presetIdSeq = 0;

export const BUILTIN_MEDITATION_PRESETS: readonly MeditationPreset[] = [
  {
    id: 'preset_morning_diamond',
    nameZh: '早课 · 双盘金刚经 30分',
    nameZhHant: '早課 · 雙盤金剛經 30分',
    nameEn: 'Morning Diamond Sutra · 30m',
    nameEs: 'Mañana · Diamante 30m',
    mode: 'standard',
    durationMin: 30,
    scriptureId: 'diamond_sutra',
    mokugyoTempo: 'normal',
    backgroundSound: 'none',
    voiceGuideEnabled: true,
    isBuiltIn: true,
  },
  {
    id: 'preset_still_amitabha',
    nameZh: '静心 · 南无阿弥陀佛 15分',
    nameZhHant: '靜心 · 南無阿彌陀佛 15分',
    nameEn: 'Namo Amitabha Loop · 15m',
    nameEs: 'Namo Amitabha · 15m',
    mode: 'standard',
    durationMin: 15,
    scriptureId: 'amitabha_chant',
    mokugyoTempo: 'normal',
    backgroundSound: 'none',
    voiceGuideEnabled: true,
    isBuiltIn: true,
  },
  {
    id: 'preset_evening_qingjing',
    nameZh: '睡前 · 清静经养神 10分',
    nameZhHant: '睡前 · 清靜經養神 10分',
    nameEn: 'Evening Qingjing · 10m',
    nameEs: 'Noche · Qingjing 10m',
    mode: 'cantongqi_alchemy',
    durationMin: 10,
    scriptureId: 'qingjing_jing',
    mokugyoTempo: 'slow',
    backgroundSound: 'rain',
    voiceGuideEnabled: true,
    isBuiltIn: true,
  },
];

const BUILTIN_PRESET_IDS = new Set(BUILTIN_MEDITATION_PRESETS.map((p) => p.id));

export function getMeditationPresetLabel(preset: MeditationPreset, language: Language): string {
  if (isTraditionalChineseLanguage(language)) return preset.nameZhHant || preset.nameZh;
  if (isChineseLanguage(language)) return preset.nameZh;
  if (isSpanishLanguage(language)) return preset.nameEs || preset.nameEn || preset.nameZh;
  return tx(language, preset.nameEn || preset.nameZh);
}

export async function loadMeditationPresets(): Promise<MeditationPreset[]> {
  try {
    const raw = await AsyncStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [...BUILTIN_MEDITATION_PRESETS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...BUILTIN_MEDITATION_PRESETS];
    const seenIds = new Set<string>(BUILTIN_PRESET_IDS);
    const custom: MeditationPreset[] = [];
    for (const p of parsed) {
      if (
        !p ||
        typeof p.id !== 'string' ||
        !p.id ||
        seenIds.has(p.id) ||
        typeof p.nameZh !== 'string' ||
        typeof p.durationMin !== 'number' ||
        !Number.isFinite(p.durationMin) ||
        p.durationMin <= 0 ||
        p.durationMin > 720 ||
        p.isBuiltIn
      ) {
        continue;
      }
      seenIds.add(p.id);
      custom.push({
        ...p,
        mode: VALID_MODES.has(p.mode) ? p.mode : 'standard',
        scriptureId: isValidScriptureId(p.scriptureId) ? p.scriptureId : 'none',
        mokugyoTempo: VALID_TEMPOS.has(p.mokugyoTempo) ? p.mokugyoTempo : 'normal',
        nameEn: typeof p.nameEn === 'string' && p.nameEn ? p.nameEn : p.nameZh,
        nameEs: typeof p.nameEs === 'string' && p.nameEs ? p.nameEs : p.nameZh,
        durationMin: Math.max(1, Math.min(720, Math.round(p.durationMin))),
        backgroundSound: VALID_BACKGROUND_SOUNDS.has(p.backgroundSound) ? p.backgroundSound : 'none',
        voiceGuideEnabled: Boolean(p.voiceGuideEnabled),
      });
      if (custom.length >= MAX_CUSTOM_PRESETS) break;
    }
    return [...BUILTIN_MEDITATION_PRESETS, ...custom];
  } catch {
    return [...BUILTIN_MEDITATION_PRESETS];
  }
}

async function persistCustomPresets(nextCustom: MeditationPreset[]): Promise<void> {
  try {
    await AsyncStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(nextCustom));
  } catch {
    // Non-fatal storage error
  }
}

export function saveCustomMeditationPreset(
  preset: Omit<MeditationPreset, 'id' | 'isBuiltIn'>
): Promise<MeditationPreset[]> {
  const op = presetWriteQueue.then(async () => {
    const existing = await loadMeditationPresets();
    const customOnly = existing.filter((p) => !p.isBuiltIn);
    const safeDurationMin =
      typeof preset?.durationMin === 'number' && Number.isFinite(preset.durationMin) && preset.durationMin > 0
        ? Math.max(1, Math.min(720, Math.round(preset.durationMin)))
        : 15;
    const rawZh = typeof preset?.nameZh === 'string' ? preset.nameZh : '';
    const rawEn = typeof preset?.nameEn === 'string' ? preset.nameEn : '';
    const safeNameZh = (rawZh || rawEn || 'Preset').trim().slice(0, 28) || 'Preset';
    const nextItem: MeditationPreset = {
      ...preset,
      mode: VALID_MODES.has(preset?.mode) ? preset.mode : 'standard',
      scriptureId: isValidScriptureId(preset?.scriptureId) ? preset.scriptureId : 'none',
      mokugyoTempo: VALID_TEMPOS.has(preset?.mokugyoTempo) ? preset.mokugyoTempo : 'normal',
      nameZh: safeNameZh,
      nameEn: rawEn || safeNameZh,
      nameEs: (typeof preset?.nameEs === 'string' && preset.nameEs) || rawEn || safeNameZh,
      backgroundSound: VALID_BACKGROUND_SOUNDS.has(preset?.backgroundSound) ? preset.backgroundSound : 'none',
      durationMin: safeDurationMin,
      id: `custom_preset_${Date.now()}_${++presetIdSeq}`,
      isBuiltIn: false,
    };
    const nextCustom = [nextItem, ...customOnly].slice(0, MAX_CUSTOM_PRESETS);
    await persistCustomPresets(nextCustom);
    return [...BUILTIN_MEDITATION_PRESETS, ...nextCustom];
  });
  presetWriteQueue = op.catch(() => {});
  return op;
}

export function deleteCustomMeditationPreset(id: string): Promise<MeditationPreset[]> {
  const op = presetWriteQueue.then(async () => {
    const existing = await loadMeditationPresets();
    const nextCustom = existing.filter((p) => !p.isBuiltIn && p.id !== id);
    await persistCustomPresets(nextCustom);
    return [...BUILTIN_MEDITATION_PRESETS, ...nextCustom];
  });
  presetWriteQueue = op.catch(() => {});
  return op;
}
