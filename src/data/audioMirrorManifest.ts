export const INTERNET_ARCHIVE_IDENTIFIER = 'guowubushi-eastern-classics-v1';
export const GITHUB_RELEASE_TAG = 'classics-audio-v1';
export const PRIMARY_CDN_AUDIO_BASE = 'https://guowubushi.net/audio';
export const GITHUB_RELEASE_BASE =
  'https://github.com/lijingmt/guowubushi-fasting/releases/download/classics-audio-v1';
export const INTERNET_ARCHIVE_BASE =
  'https://archive.org/download/guowubushi-eastern-classics-v1';

export type ClassicMirrorAudioKind = 'scripture' | 'guide';

export interface ClassicAudioMirrorEntry {
  sha256: string;
  bytes: number;
  kind: ClassicMirrorAudioKind;
}

/**
 * Verifiable SHA-256 checksums for all 40 public-domain classic audio files
 * (18 scriptures + 18 plain-Chinese guides + 4 bedtime Zen talks).
 * Serves as an immortal decentralized fallback across 205 CDN, GitHub Releases, and Internet Archive.
 */
export const CLASSIC_AUDIO_MIRROR_MANIFEST: Record<string, ClassicAudioMirrorEntry> = {
  'amitabha_chant.mp3': {
    sha256: '8aa80119dbffc163b7ffa2a2e04f071993f051d6049579d84b776f4121c92898',
    bytes: 206411,
    kind: 'scripture',
  },
  'amitabha_sutra.mp3': {
    sha256: 'b3d7b294bc0e04f35641f97a1c8b57232dfe05205e64146be05ac12d165798c0',
    bytes: 1919678,
    kind: 'scripture',
  },
  'cantongqi_classic.mp3': {
    sha256: '94cc1e3369b3f85a0845f0683eacb295e6db6679d33855ac6f9f9aa842c64490',
    bytes: 1621647,
    kind: 'scripture',
  },
  'dabei_zhou.mp3': {
    sha256: '0594975fdab4e27440a9719a3943d61d22bd134466704d028b7980113808df3e',
    bytes: 422078,
    kind: 'scripture',
  },
  'daode_jing.mp3': {
    sha256: 'b269ee9b0a4042d37c06a46d975f567f3c2fcbe2d290fbdd5b7ece12f59240a2',
    bytes: 6343593,
    kind: 'scripture',
  },
  'diamond_sutra.mp3': {
    sha256: 'cf8c7d0d2a45c8fea00ab3637abe0e248452463e7cf6efecea153bc0bcd23f73',
    bytes: 5763126,
    kind: 'scripture',
  },
  'ear_organ_sutra.mp3': {
    sha256: '2291a701874ec297bd84824971bc8fed7624605123eb4ca5de1bc41b7e111aa9',
    bytes: 2342783,
    kind: 'scripture',
  },
  'guanyin_chant.mp3': {
    sha256: '52f7142ff98ddfbe36fe2bac6e8857a5b4ced2bcd6cce6c177baf5ba12dc6cff',
    bytes: 220595,
    kind: 'scripture',
  },
  'guide_amitabha_chant.mp3': {
    sha256: 'ae7bc0d8ae393cfa3fdbc709bd4bc3655782c9dc4e27e0d580b0feba080c0fb3',
    bytes: 218401,
    kind: 'guide',
  },
  'guide_amitabha_sutra.mp3': {
    sha256: '87f921349dbcbb17cc364864822d3bd9781b017c824ac9f6a881162325e14e1f',
    bytes: 219263,
    kind: 'guide',
  },
  'guide_bedtime_breath_tide.mp3': {
    sha256: 'af60a231f1d9894ff7d44b256758c753d26cd2f44abf96c62cbf9dc0f74b1040',
    bytes: 279841,
    kind: 'guide',
  },
  'guide_bedtime_emptiness.mp3': {
    sha256: '8f3514f4f613348896996c179d3640c1379fc2c8ce2921383f97327b77e3cd03',
    bytes: 270750,
    kind: 'guide',
  },
  'guide_bedtime_release_day.mp3': {
    sha256: '5b6b53573742fd53c28c0833999fef80862c059ef626ccf3f102838f2c289624',
    bytes: 257036,
    kind: 'guide',
  },
  'guide_bedtime_wuwei_rest.mp3': {
    sha256: 'be0aba63cb0729133ddbe8e99fbaa98057178f65f8d310fddb1a2018e5fcf3a3',
    bytes: 230391,
    kind: 'guide',
  },
  'guide_cantongqi_classic.mp3': {
    sha256: '5a19d4e3306936102f35348c8e6ec20c3bb3d95a67a7ca91fd85e06afc7b396d',
    bytes: 243008,
    kind: 'guide',
  },
  'guide_dabei_zhou.mp3': {
    sha256: '1eb3781e48959a67006d55a44ffa471e6489a85d5f51cc3332443791f2e6c2da',
    bytes: 204295,
    kind: 'guide',
  },
  'guide_daode_jing.mp3': {
    sha256: 'd93e8d7a2d4d6d2cfd451c638389e561aa1beb720d4f892893f0fd02d457e93d',
    bytes: 208918,
    kind: 'guide',
  },
  'guide_diamond_sutra.mp3': {
    sha256: 'd33d3bf0bd3c1d664181de5c711d6c82992935d0e502342e201905f583723866',
    bytes: 200376,
    kind: 'guide',
  },
  'guide_ear_organ_sutra.mp3': {
    sha256: '074b7a31f9fd5c6a7fd0f235fe19173a99f68a0e61aef58302de70c280b7e08b',
    bytes: 224200,
    kind: 'guide',
  },
  'guide_guanyin_chant.mp3': {
    sha256: '607c77d93de416aed9f4289af8add30bf34deb10962db1550ea743717ab90e3e',
    bytes: 233212,
    kind: 'guide',
  },
  'guide_heart_sutra.mp3': {
    sha256: '7cced7fdb252bc5b9ef20295a2775601f0c94f6d4f7f7bde0be7001a2762673f',
    bytes: 201709,
    kind: 'guide',
  },
  'guide_pumenpin.mp3': {
    sha256: 'e02a3dd7bb7a6843ae6bc558db1db1da948dc17e16261f6018c6cc3402133244',
    bytes: 211191,
    kind: 'guide',
  },
  'guide_puxian_xingyuan.mp3': {
    sha256: 'b04ee2b79118e02a303b63b637dc15df5607173da229032d01517a2ddc410d11',
    bytes: 220595,
    kind: 'guide',
  },
  'guide_qingjing_jing.mp3': {
    sha256: '9910b99039ca255451438245594f674cd5f18facd69805b68b1e17327cb0216a',
    bytes: 205940,
    kind: 'guide',
  },
  'guide_taishang_ganying.mp3': {
    sha256: 'fca3bb1b750fee9b8eed00a4b665515ec8ec6ed9ffd6e4f5be3e74355ec9f312',
    bytes: 213699,
    kind: 'guide',
  },
  'guide_xinxin_ming.mp3': {
    sha256: '7311b1523aa4544b2354ba807615f0de86d5549adab240a2b0024f191ba8b3c2',
    bytes: 205940,
    kind: 'guide',
  },
  'guide_xinyin_miaojing.mp3': {
    sha256: '2698cd1d523b7ac880d553ab69d099a5d1fe1a7b956aaa1393c3c631bff2ffc6',
    bytes: 198260,
    kind: 'guide',
  },
  'guide_yinfu_jing.mp3': {
    sha256: '5eac7a18257b5ead9953a3a0075067dea788e8f52032444e86e55c757f0a358f',
    bytes: 189875,
    kind: 'guide',
  },
  'guide_zhengdao_ge.mp3': {
    sha256: '0118ae44c436787ad3ff80bb2e538ee17f44462b3807ea346b1dd23c0c3d1cdb',
    bytes: 204451,
    kind: 'guide',
  },
  'guide_zhuangzi_xiaoyaoyou.mp3': {
    sha256: 'bfb565ce4466b54472d585e0ea5bc962bce2ed37b7cb7f1849eaf036175a94ae',
    bytes: 208918,
    kind: 'guide',
  },
  'heart_sutra.mp3': {
    sha256: '40c7420b52759b1e6d62db523ffe65eac992a9bcd722fa5ca5ea22202e2dfc18',
    bytes: 291753,
    kind: 'scripture',
  },
  'pumenpin.mp3': {
    sha256: 'c108855e9c9be6ebed328466af4fd403d92385b5c69da507cf53b83d07ed0a38',
    bytes: 2118887,
    kind: 'scripture',
  },
  'puxian_xingyuan.mp3': {
    sha256: 'd0861d0f200e09e61a06e4358408ce71edc8b0764146794328d2df09dfe367ea',
    bytes: 1857611,
    kind: 'scripture',
  },
  'qingjing_jing.mp3': {
    sha256: 'f57b73ab154e630b2295691746f56e0158567edf60be4b15b0cbb73832dda5d1',
    bytes: 672383,
    kind: 'scripture',
  },
  'taishang_ganying.mp3': {
    sha256: '68f31ddf18a1a26f6bef5c12791907e0d2d6bec56ee2635d1ecec338c5730d53',
    bytes: 1506133,
    kind: 'scripture',
  },
  'xinxin_ming.mp3': {
    sha256: 'ece8079ffe54f8d62ba4f69c1fa7c702f9a9335e4e352cad65a8585b233f06f9',
    bytes: 718149,
    kind: 'scripture',
  },
  'xinyin_miaojing.mp3': {
    sha256: '8577104bd1b99fca30a7f689a1595334e0e49fe7969b058f7301010c8f2c3087',
    bytes: 276549,
    kind: 'scripture',
  },
  'yinfu_jing.mp3': {
    sha256: 'd38948b9fbf8df853cf02685c1e9ef8f78f13243cfa9dc4d3e8855ee95e0fe58',
    bytes: 539942,
    kind: 'scripture',
  },
  'zhengdao_ge.mp3': {
    sha256: '6093e04cd969f499c7e60f37d3fb2bee7469d6f4cd58fabae28080a1c85bf44f',
    bytes: 1932295,
    kind: 'scripture',
  },
  'zhuangzi_xiaoyaoyou.mp3': {
    sha256: '16cd41ec365488bce6261460ca84216e40ba26a6134ac147d43f8343219db9ea',
    bytes: 1563263,
    kind: 'scripture',
  },
};

/**
 * Returns ordered public resilient URLs for a classic audio file:
 * 1. Primary 205 CDN (fastest in Mainland China)
 * 2. Open-Source GitHub Releases Permanent Mirror (works if private server/domain dies)
 * 3. Non-Profit Internet Archive Library Mirror (century-scale cultural archive)
 */
export function buildResilientAudioUrls(
  kind: ClassicMirrorAudioKind,
  filename: string
): string[] {
  if (!filename || typeof filename !== 'string') return [];
  const clean = filename.trim();
  if (
    !clean ||
    clean.includes('..') ||
    clean.includes('/') ||
    clean.includes('\\') ||
    /[\r\n\0?#]/.test(clean)
  ) {
    return [];
  }
  const safeFile = encodeURIComponent(clean);
  const subFolder = kind === 'scripture' ? 'scriptures' : 'guides';
  return [
    `${PRIMARY_CDN_AUDIO_BASE}/${subFolder}/${safeFile}`,
    `${GITHUB_RELEASE_BASE}/${safeFile}`,
    `${INTERNET_ARCHIVE_BASE}/${safeFile}`,
  ];
}
