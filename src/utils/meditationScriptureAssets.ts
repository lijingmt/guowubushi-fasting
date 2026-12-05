import type { MokugyoTempoId, ScriptureId, ScriptureTrackId } from './meditationScriptures';

/**
 * All 18 core scriptures bundled directly inside the app binary as unified
 * HE-AAC v2 24kbps Parametric Stereo (.m4a) with classical polyphone calibration,
 * plus all 5 wooden-fish rhythm tiles (~160 KB).
 */
export const BUNDLED_CORE_SCRIPTURE_IDS: readonly ScriptureTrackId[] = [
  'amitabha_chant',
  'guanyin_chant',
  'heart_sutra',
  'dabei_zhou',
  'amitabha_sutra',
  'pumenpin',
  'ear_organ_sutra',
  'puxian_xingyuan',
  'xinxin_ming',
  'zhengdao_ge',
  'diamond_sutra',
  'qingjing_jing',
  'xinyin_miaojing',
  'yinfu_jing',
  'taishang_ganying',
  'cantongqi_classic',
  'zhuangzi_xiaoyaoyou',
  'daode_jing',
] as const;

export const SCRIPTURE_FILE_SIZES_MB: Record<ScriptureTrackId, number> = {
  amitabha_chant: 0.2,
  guanyin_chant: 0.2,
  heart_sutra: 0.3,
  dabei_zhou: 0.4,
  qingjing_jing: 0.7,
  amitabha_sutra: 1.9,
  pumenpin: 2.1,
  ear_organ_sutra: 2.3,
  puxian_xingyuan: 1.9,
  xinxin_ming: 0.7,
  zhengdao_ge: 1.9,
  xinyin_miaojing: 0.3,
  yinfu_jing: 0.5,
  taishang_ganying: 1.5,
  cantongqi_classic: 1.6,
  zhuangzi_xiaoyaoyou: 1.6,
  daode_jing: 6.3,
  diamond_sutra: 5.8,
};

const BUNDLED_SCRIPTURE_ASSETS: Partial<Record<ScriptureTrackId, number>> = {
  amitabha_chant: require('../../assets/classics_bundled_m4a/amitabha_chant.m4a'),
  guanyin_chant: require('../../assets/classics_bundled_m4a/guanyin_chant.m4a'),
  heart_sutra: require('../../assets/classics_bundled_m4a/heart_sutra.m4a'),
  dabei_zhou: require('../../assets/classics_bundled_m4a/dabei_zhou.m4a'),
  amitabha_sutra: require('../../assets/classics_bundled_m4a/amitabha_sutra.m4a'),
  pumenpin: require('../../assets/classics_bundled_m4a/pumenpin.m4a'),
  ear_organ_sutra: require('../../assets/classics_bundled_m4a/ear_organ_sutra.m4a'),
  puxian_xingyuan: require('../../assets/classics_bundled_m4a/puxian_xingyuan.m4a'),
  xinxin_ming: require('../../assets/classics_bundled_m4a/xinxin_ming.m4a'),
  zhengdao_ge: require('../../assets/classics_bundled_m4a/zhengdao_ge.m4a'),
  diamond_sutra: require('../../assets/classics_bundled_m4a/diamond_sutra.m4a'),
  qingjing_jing: require('../../assets/classics_bundled_m4a/qingjing_jing.m4a'),
  xinyin_miaojing: require('../../assets/classics_bundled_m4a/xinyin_miaojing.m4a'),
  yinfu_jing: require('../../assets/classics_bundled_m4a/yinfu_jing.m4a'),
  taishang_ganying: require('../../assets/classics_bundled_m4a/taishang_ganying.m4a'),
  cantongqi_classic: require('../../assets/classics_bundled_m4a/cantongqi_classic.m4a'),
  zhuangzi_xiaoyaoyou: require('../../assets/classics_bundled_m4a/zhuangzi_xiaoyaoyou.m4a'),
  daode_jing: require('../../assets/classics_bundled_m4a/daode_jing.m4a'),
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
