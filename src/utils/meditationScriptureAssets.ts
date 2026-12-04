import type { MokugyoTempoId, ScriptureId, ScriptureTrackId } from './meditationScriptures';

/**
 * Static React Native asset references so all 7 offline pure-voice scripture/chant tracks
 * and all 5 wooden-fish tempo rhythm tiles bundle inside the iOS & Android binaries.
 */
const BUNDLED_SCRIPTURE_ASSETS: Record<ScriptureTrackId, number> = {
  amitabha_chant: require('../../assets/scriptures/amitabha_chant.mp3'),
  heart_sutra: require('../../assets/scriptures/heart_sutra.mp3'),
  qingjing_jing: require('../../assets/scriptures/qingjing_jing.mp3'),
  amitabha_sutra: require('../../assets/scriptures/amitabha_sutra.mp3'),
  pumenpin: require('../../assets/scriptures/pumenpin.mp3'),
  daode_jing: require('../../assets/scriptures/daode_jing.mp3'),
  diamond_sutra: require('../../assets/scriptures/diamond_sutra.mp3'),
};

const BUNDLED_MOKUGYO_TEMPO_ASSETS: Record<Exclude<MokugyoTempoId, 'off'>, number> = {
  slow: require('../../assets/scriptures/mokugyo_50bpm.wav'),
  medium: require('../../assets/scriptures/mokugyo_75bpm.wav'),
  normal: require('../../assets/scriptures/mokugyo_100bpm.wav'),
  brisk: require('../../assets/scriptures/mokugyo_125bpm.wav'),
  fast: require('../../assets/scriptures/mokugyo_150bpm.wav'),
};

export function getBundledScriptureAsset(id: ScriptureId): number | null {
  if (id === 'none' || id === 'all_mix') return null;
  return BUNDLED_SCRIPTURE_ASSETS[id] ?? null;
}

export function getBundledMokugyoTempoAsset(tempo: MokugyoTempoId): number | null {
  if (tempo === 'off') return null;
  return BUNDLED_MOKUGYO_TEMPO_ASSETS[tempo] ?? null;
}
