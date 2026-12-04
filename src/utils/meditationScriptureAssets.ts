import type { MokugyoTempoId, ScriptureId, ScriptureTrackId } from './meditationScriptures';

/**
 * Core bundled scriptures kept directly inside the app binary (~1.15 MB total)
 * for instant zero-network playback, plus all 5 wooden-fish rhythm tiles (~160 KB).
 * Larger canonical texts (`amitabha_sutra`, `pumenpin`, `diamond_sutra`, `daode_jing`)
 * stream & cache permanently via `audioAssetCache.ts` from `https://guowubushi.net/audio/`.
 */
export const BUNDLED_CORE_SCRIPTURE_IDS: readonly ScriptureTrackId[] = [
  'amitabha_chant',
  'heart_sutra',
  'qingjing_jing',
] as const;

export const SCRIPTURE_FILE_SIZES_MB: Record<ScriptureTrackId, number> = {
  amitabha_chant: 0.2,
  guanyin_chant: 0.2,
  heart_sutra: 0.3,
  dabei_zhou: 0.4,
  qingjing_jing: 0.7,
  amitabha_sutra: 1.8,
  pumenpin: 2.0,
  ear_organ_sutra: 2.2,
  puxian_xingyuan: 1.8,
  xinxin_ming: 0.7,
  zhengdao_ge: 1.8,
  xinyin_miaojing: 0.2,
  yinfu_jing: 0.5,
  taishang_ganying: 1.4,
  cantongqi_classic: 1.6,
  zhuangzi_xiaoyaoyou: 1.5,
  daode_jing: 6.1,
  diamond_sutra: 5.5,
};

const BUNDLED_SCRIPTURE_ASSETS: Partial<Record<ScriptureTrackId, number>> = {
  amitabha_chant: require('../../assets/scriptures/amitabha_chant.mp3'),
  heart_sutra: require('../../assets/scriptures/heart_sutra.mp3'),
  qingjing_jing: require('../../assets/scriptures/qingjing_jing.mp3'),
};

const BUNDLED_MOKUGYO_TEMPO_ASSETS: Record<Exclude<MokugyoTempoId, 'off'>, number> = {
  slow: require('../../assets/scriptures/mokugyo_50bpm.wav'),
  medium: require('../../assets/scriptures/mokugyo_75bpm.wav'),
  normal: require('../../assets/scriptures/mokugyo_100bpm.wav'),
  brisk: require('../../assets/scriptures/mokugyo_125bpm.wav'),
  fast: require('../../assets/scriptures/mokugyo_150bpm.wav'),
};

export function isScriptureBundled(id: ScriptureId): boolean {
  if (id === 'none' || id === 'all_mix') return true;
  return Boolean(BUNDLED_SCRIPTURE_ASSETS[id]);
}

export function getBundledScriptureAsset(id: ScriptureId): number | null {
  if (id === 'none' || id === 'all_mix') return null;
  return BUNDLED_SCRIPTURE_ASSETS[id] ?? null;
}

export function getBundledMokugyoTempoAsset(tempo: MokugyoTempoId): number | null {
  if (tempo === 'off') return null;
  return BUNDLED_MOKUGYO_TEMPO_ASSETS[tempo] ?? null;
}
