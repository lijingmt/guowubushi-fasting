import type { ScriptureId, ScriptureTrackId } from './meditationScriptures';

/**
 * Static React Native asset references so all 6 offline scripture chanting tracks
 * bundle inside the iOS & Android binaries and play with zero network latency.
 */
const BUNDLED_SCRIPTURE_ASSETS: Record<ScriptureTrackId, number> = {
  heart_sutra: require('../../assets/scriptures/heart_sutra.mp3'),
  qingjing_jing: require('../../assets/scriptures/qingjing_jing.mp3'),
  amitabha_sutra: require('../../assets/scriptures/amitabha_sutra.mp3'),
  pumenpin: require('../../assets/scriptures/pumenpin.mp3'),
  daode_jing: require('../../assets/scriptures/daode_jing.mp3'),
  diamond_sutra: require('../../assets/scriptures/diamond_sutra.mp3'),
};

export function getBundledScriptureAsset(id: ScriptureId): number | null {
  if (id === 'none' || id === 'all_mix') return null;
  return BUNDLED_SCRIPTURE_ASSETS[id] ?? null;
}
