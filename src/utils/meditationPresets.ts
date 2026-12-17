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

const BUILTIN_PRESET_LABEL_ID: Record<string, string> = {
  preset_morning_diamond: 'Pagi · Sutra Intan 30m',
  preset_still_amitabha: 'Namo Amitabha · 15m',
  preset_evening_qingjing: 'Malam · Sutra Qingjing 10m',
};

type MeditationPresetExtendedLocale =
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

export type MixerPresetId = 'rainy_temple' | 'dawn_coast' | 'pine_mist';
export type TimerVisualModeId = 'digital' | 'incense';

export const BACKGROUND_SOUND_LABELS_I18N: Record<
  MeditationPresetExtendedLocale,
  Record<PresetBackgroundSound, string>
> = {
  zh: { none: '无', insects: '虫鸣', ocean: '海潮', rain: '雨声', birds: '鸟鸣' },
  'zh-Hant': { none: '無', insects: '蟲鳴', ocean: '海潮', rain: '雨聲', birds: '鳥鳴' },
  en: { none: 'None', insects: 'Insects', ocean: 'Ocean', rain: 'Rain', birds: 'Birds' },
  es: { none: 'Ninguno', insects: 'Insectos', ocean: 'Océano', rain: 'Lluvia', birds: 'Pájaros' },
  ja: { none: 'なし', insects: '虫の音', ocean: '波の音', rain: '雨の音', birds: '鳥の声' },
  ko: { none: '없음', insects: '풀벌레', ocean: '파도', rain: '빗소리', birds: '새소리' },
  fr: { none: 'Aucun', insects: 'Insectes', ocean: 'Océan', rain: 'Pluie', birds: 'Oiseaux' },
  de: { none: 'Ohne', insects: 'Insekten', ocean: 'Meeresrauschen', rain: 'Regen', birds: 'Vögel' },
  pt: { none: 'Nenhum', insects: 'Insetos', ocean: 'Oceano', rain: 'Chuva', birds: 'Pássaros' },
  it: { none: 'Nessuno', insects: 'Insetti', ocean: 'Oceano', rain: 'Pioggia', birds: 'Uccelli' },
  ru: { none: 'Нет', insects: 'Сверчки', ocean: 'Океан', rain: 'Дождь', birds: 'Птицы' },
  ar: { none: 'بلا', insects: 'حشرات', ocean: 'المحيط', rain: 'المطر', birds: 'الطيور' },
  hi: { none: 'कोई नहीं', insects: 'झींगुर', ocean: 'सागर', rain: 'वर्षा', birds: 'पक्षी' },
  th: { none: 'ไม่มี', insects: 'เสียงแมลง', ocean: 'เสียงคลื่น', rain: 'เสียงฝน', birds: 'เสียงนก' },
  vi: { none: 'Không', insects: 'Tiếng côn trùng', ocean: 'Sóng biển', rain: 'Tiếng mưa', birds: 'Tiếng chim' },
  id: { none: 'Tanpa', insects: 'Serangga', ocean: 'Ombak', rain: 'Hujan', birds: 'Burung' },
};

const POETIC_ZH_SOUND_LABELS: Record<'zh' | 'zh-Hant', Record<PresetBackgroundSound, string>> = {
  zh: { none: '无背景音', rain: '古刹细雨', ocean: '沧海潮声', insects: '夏夜虫鸣', birds: '空山鸟语' },
  'zh-Hant': { none: '無背景音', rain: '古剎細雨', ocean: '滄海潮聲', insects: '夏夜蟲鳴', birds: '空山鳥語' },
};

const SOUND_ICONS: Record<PresetBackgroundSound, string> = {
  none: '',
  insects: '🦗 ',
  ocean: '🌊 ',
  rain: '🌧️ ',
  birds: '🐦 ',
};

function resolveMeditationPresetLocale(language?: string): MeditationPresetExtendedLocale {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const norm = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(BACKGROUND_SOUND_LABELS_I18N, norm)
    ? (norm as MeditationPresetExtendedLocale)
    : 'en';
}

/**
 * Resolves an ambient nature sound label across all 16 locales in either
 * compact icon style (MeditationScreen chips) or poetic label style (Config sheet).
 */
export function localizeBackgroundSoundLabel(
  sound: PresetBackgroundSound,
  language?: string,
  style: 'short_icon' | 'poetic' = 'short_icon'
): string {
  const safeSound: PresetBackgroundSound = VALID_BACKGROUND_SOUNDS.has(sound) ? sound : 'none';
  const loc = resolveMeditationPresetLocale(language);
  if (style === 'poetic' && (loc === 'zh' || loc === 'zh-Hant')) {
    return POETIC_ZH_SOUND_LABELS[loc][safeSound];
  }
  const base = BACKGROUND_SOUND_LABELS_I18N[loc]?.[safeSound] ?? BACKGROUND_SOUND_LABELS_I18N.en[safeSound];
  return style === 'short_icon' ? `${SOUND_ICONS[safeSound]}${base}` : base;
}

export const MIXER_PRESET_I18N: Record<
  MeditationPresetExtendedLocale,
  Record<MixerPresetId, string>
> = {
  zh: { rainy_temple: '雨夜古刹', dawn_coast: '晨林听涛', pine_mist: '清幽山寺' },
  'zh-Hant': { rainy_temple: '雨夜古剎', dawn_coast: '晨林聽濤', pine_mist: '清幽山寺' },
  en: { rainy_temple: 'Rainy Temple', dawn_coast: 'Dawn Coast', pine_mist: 'Pine Mist' },
  es: { rainy_temple: 'Templo Lluvia', dawn_coast: 'Costa Alba', pine_mist: 'Bruma Bosque' },
  ja: { rainy_temple: '雨夜の古寺', dawn_coast: '朝凪の海辺', pine_mist: '霧の松林' },
  ko: { rainy_temple: '비 오는 산사', dawn_coast: '새벽 해변', pine_mist: '안개 낀 솔숲' },
  fr: { rainy_temple: 'Temple sous la pluie', dawn_coast: 'Côte à l’aube', pine_mist: 'Brume des pins' },
  de: { rainy_temple: 'Regentempel', dawn_coast: 'Morgenküste', pine_mist: 'Kiefernnebel' },
  pt: { rainy_temple: 'Templo na Chuva', dawn_coast: 'Costa ao Amanhecer', pine_mist: 'Névoa de Pinheiros' },
  it: { rainy_temple: 'Tempio nella Pioggia', dawn_coast: 'Costa all’Alba', pine_mist: 'Foschia di Pini' },
  ru: { rainy_temple: 'Храм в дождь', dawn_coast: 'Рассветный берег', pine_mist: 'Сосновый туман' },
  ar: { rainy_temple: 'معبد المطر', dawn_coast: 'ساحل الفجر', pine_mist: 'ضباب الصنوبر' },
  hi: { rainy_temple: 'वर्षा मंदिर', dawn_coast: 'भोर का तट', pine_mist: 'चीड़ की धुंध' },
  th: { rainy_temple: 'วัดในสายฝน', dawn_coast: 'ชายฝั่งยามเช้า', pine_mist: 'หมอกป่าสน' },
  vi: { rainy_temple: 'Chùa Đêm Mưa', dawn_coast: 'Biển Bình Minh', pine_mist: 'Sương Rừng Thông' },
  id: { rainy_temple: 'Kuil Hujan', dawn_coast: 'Pantai Fajar', pine_mist: 'Kabut Pinus' },
};

/**
 * Resolves a dual-track ambient soundscape mixer preset name across all 16 locales.
 */
export function localizeMixerPresetLabel(presetId: MixerPresetId, language?: string): string {
  const loc = resolveMeditationPresetLocale(language);
  return MIXER_PRESET_I18N[loc]?.[presetId] ?? MIXER_PRESET_I18N.en[presetId] ?? MIXER_PRESET_I18N.en.rainy_temple;
}

export const TIMER_VISUAL_MODE_I18N: Record<
  MeditationPresetExtendedLocale,
  Record<TimerVisualModeId, string>
> = {
  zh: { digital: '⏱️ 数字禅钟', incense: '🕯️ 一炷沉香' },
  'zh-Hant': { digital: '⏱️ 數字禪鐘', incense: '🕯️ 一炷沉香' },
  en: { digital: '⏱️ Digital', incense: '🕯️ Incense' },
  es: { digital: '⏱️ Temporizador', incense: '🕯️ Incienso' },
  ja: { digital: '⏱️ デジタル', incense: '🕯️ お香タイマー' },
  ko: { digital: '⏱️ 디지털', incense: '🕯️ 향 타이머' },
  fr: { digital: '⏱️ Numérique', incense: '🕯️ Encens' },
  de: { digital: '⏱️ Zeitanzeige', incense: '🕯️ Räucherstab' },
  pt: { digital: '⏱️ Cronômetro', incense: '🕯️ Incenso' },
  it: { digital: '⏱️ Digitale', incense: '🕯️ Incenso' },
  ru: { digital: '⏱️ Таймер', incense: '🕯️ Благовоние' },
  ar: { digital: '⏱️ رقمي', incense: '🕯️ بخور' },
  hi: { digital: '⏱️ डिजिटल', incense: '🕯️ धूपबत्ती' },
  th: { digital: '⏱️ ดิจิทัล', incense: '🕯️ จุดธูป' },
  vi: { digital: '⏱️ Đồng hồ số', incense: '🕯️ Đốt hương' },
  id: { digital: '⏱️ Pengatur Waktu', incense: '🕯️ Dupa' },
};

/**
 * Resolves the Meditation countdown visual mode tab label (Digital vs Incense) across all 16 locales.
 */
export function localizeTimerVisualMode(modeId: TimerVisualModeId, language?: string): string {
  const loc = resolveMeditationPresetLocale(language);
  return TIMER_VISUAL_MODE_I18N[loc]?.[modeId] ?? TIMER_VISUAL_MODE_I18N.en[modeId];
}

export function getMeditationPresetLabel(preset: MeditationPreset, language: Language | string): string {
  if (isTraditionalChineseLanguage(language)) return preset.nameZhHant || preset.nameZh;
  if (isChineseLanguage(language)) return preset.nameZh;
  if (isSpanishLanguage(language)) return preset.nameEs || preset.nameEn || preset.nameZh;
  if (
    resolveMeditationPresetLocale(language) === 'id' &&
    Object.prototype.hasOwnProperty.call(BUILTIN_PRESET_LABEL_ID, preset.id)
  ) {
    return BUILTIN_PRESET_LABEL_ID[preset.id];
  }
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
