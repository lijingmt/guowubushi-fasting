import type { Language } from '../i18n/translations';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export type ScriptureTrackId =
  | 'amitabha_chant'
  | 'guanyin_chant'
  | 'heart_sutra'
  | 'dabei_zhou'
  | 'amitabha_sutra'
  | 'pumenpin'
  | 'ear_organ_sutra'
  | 'puxian_xingyuan'
  | 'xinxin_ming'
  | 'zhengdao_ge'
  | 'diamond_sutra'
  | 'qingjing_jing'
  | 'xinyin_miaojing'
  | 'yinfu_jing'
  | 'taishang_ganying'
  | 'cantongqi_classic'
  | 'zhuangzi_xiaoyaoyou'
  | 'daode_jing';

export type ScriptureTradition = 'buddhist' | 'daoist';

export type ScriptureId = 'none' | 'all_mix' | ScriptureTrackId;

export type MokugyoTempoId = 'off' | 'slow' | 'medium' | 'normal' | 'brisk' | 'fast';

export const ALL_SCRIPTURE_TRACK_IDS: readonly ScriptureTrackId[] = [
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

export const DEFAULT_SCRIPTURE_ID: ScriptureId = 'none';
export const SCRIPTURE_VOLUME_STEPS = [0.3, 0.45, 0.65, 0.85] as const;
export const DEFAULT_SCRIPTURE_VOLUME = 0.45;
/** Default wooden-fish rhythm is 100 BPM (2x faster than the initial 50 BPM). */
export const DEFAULT_MOKUGYO_TEMPO: MokugyoTempoId = 'normal';

export const SCRIPTURE_PLAYBACK_RATES = [0.8, 1.0, 1.25] as const;
export type ScripturePlaybackRate = (typeof SCRIPTURE_PLAYBACK_RATES)[number];
export const DEFAULT_SCRIPTURE_PLAYBACK_RATE: ScripturePlaybackRate = 1.0;

export type ScriptureSleepTimerId = 'off' | 'end_of_pass' | '15m' | '30m' | '45m' | '60m';

export interface ScriptureSleepTimerOption {
  id: ScriptureSleepTimerId;
  durationMs: number | null;
  labelZh: string;
  labelZhHant: string;
  labelEn: string;
  labelEs: string;
}

export const SCRIPTURE_SLEEP_TIMER_OPTIONS: readonly ScriptureSleepTimerOption[] = [
  { id: 'off', durationMs: null, labelZh: '关闭', labelZhHant: '關閉', labelEn: 'Off', labelEs: 'No' },
  {
    id: 'end_of_pass',
    durationMs: null,
    labelZh: '播完本遍',
    labelZhHant: '播完本遍',
    labelEn: '1 Pass',
    labelEs: '1 Pasada',
  },
  { id: '15m', durationMs: 15 * 60 * 1000, labelZh: '15分', labelZhHant: '15分', labelEn: '15m', labelEs: '15m' },
  { id: '30m', durationMs: 30 * 60 * 1000, labelZh: '30分', labelZhHant: '30分', labelEn: '30m', labelEs: '30m' },
  { id: '45m', durationMs: 45 * 60 * 1000, labelZh: '45分', labelZhHant: '45分', labelEn: '45m', labelEs: '45m' },
  { id: '60m', durationMs: 60 * 60 * 1000, labelZh: '60分', labelZhHant: '60分', labelEn: '60m', labelEs: '60m' },
] as const;

export interface MokugyoTempoOption {
  id: MokugyoTempoId;
  bpm: number;
  labelZh: string;
  labelZhHant: string;
  labelEn: string;
  labelEs: string;
  assetFile: string | null;
}

export const MOKUGYO_TEMPO_OPTIONS: readonly MokugyoTempoOption[] = [
  {
    id: 'off',
    bpm: 0,
    labelZh: '关',
    labelZhHant: '關',
    labelEn: 'Off',
    labelEs: 'No',
    assetFile: null,
  },
  {
    id: 'slow',
    bpm: 50,
    labelZh: '50 慢',
    labelZhHant: '50 慢',
    labelEn: '50 Slow',
    labelEs: '50 Lento',
    assetFile: 'mokugyo_50bpm.wav',
  },
  {
    id: 'medium',
    bpm: 75,
    labelZh: '75 缓',
    labelZhHant: '75 緩',
    labelEn: '75 Mild',
    labelEs: '75 Suave',
    assetFile: 'mokugyo_75bpm.wav',
  },
  {
    id: 'normal',
    bpm: 100,
    labelZh: '100 标准',
    labelZhHant: '100 標準',
    labelEn: '100 Std',
    labelEs: '100 Est.',
    assetFile: 'mokugyo_100bpm.wav',
  },
  {
    id: 'brisk',
    bpm: 125,
    labelZh: '125 快',
    labelZhHant: '125 快',
    labelEn: '125 Brisk',
    labelEs: '125 Ágil',
    assetFile: 'mokugyo_125bpm.wav',
  },
  {
    id: 'fast',
    bpm: 150,
    labelZh: '150 疾',
    labelZhHant: '150 疾',
    labelEn: '150 Fast',
    labelEs: '150 Rápido',
    assetFile: 'mokugyo_150bpm.wav',
  },
];

export interface MeditationScriptureOption {
  id: ScriptureId;
  tradition?: ScriptureTradition;
  titleZh: string;
  titleZhHant: string;
  shortZh: string;
  shortZhHant: string;
  shortEn: string;
  shortEs: string;
  subtitleZh: string;
  subtitleZhHant: string;
  subtitleEn: string;
  subtitleEs: string;
  assetFile: string | null;
}

export const MEDITATION_SCRIPTURES: readonly MeditationScriptureOption[] = [
  {
    id: 'none',
    titleZh: '不开启读经（默认）',
    titleZhHant: '不開啟讀經（預設）',
    shortZh: '无',
    shortZhHant: '無',
    shortEn: 'Off',
    shortEs: 'No',
    subtitleZh: '保持安静或仅播放环境白噪音',
    subtitleZhHant: '保持安靜或僅播放環境白噪音',
    subtitleEn: 'Silence or ambient nature sound only',
    subtitleEs: 'Silencio o sonido ambiental únicamente',
    assetFile: null,
  },
  {
    id: 'all_mix',
    titleZh: '全部十八部佛道经典联播（无限循环）',
    titleZhHant: '全部十八部佛道經典聯播（無限循環）',
    shortZh: '全部联播 ∞',
    shortZhHant: '全部聯播 ∞',
    shortEn: 'Mix All ∞',
    shortEs: 'Mezclar ∞',
    subtitleZh: '十八部佛道经典与圣号随机不间断联播 · 可调木鱼无限循环',
    subtitleZhHant: '十八部佛道經典與聖號隨機不間斷聯播 · 可調木魚無限循環',
    subtitleEn: 'All 18 Buddhist & Daoist classics shuffled in endless loop · adjustable mokugyo',
    subtitleEs: 'Los 18 textos budistas y taoístas en bucle infinito · mokugyo ajustable',
    assetFile: null,
  },
  {
    id: 'amitabha_chant',
    tradition: 'buddhist',
    titleZh: '《南无阿弥陀佛》六字洪名（一念代万念）',
    titleZhHant: '《南無阿彌陀佛》六字洪名（一念代萬念）',
    shortZh: '南无阿弥陀佛',
    shortZhHant: '南無阿彌陀佛',
    shortEn: 'Namo Amitabha',
    shortEs: 'Namo Amitabha',
    subtitleZh: '一念代万念 · 正规佛音 ná mó ā mí tuó fó · 可调木鱼无限循环',
    subtitleZhHant: '一念代萬念 · 正規佛音 ná mó ā mí tuó fó · 可調木魚無限循環',
    subtitleEn: 'One-thought Namo Amitabha chant (ná mó ā mí tuó fó) · adjustable mokugyo ∞',
    subtitleEs: 'Canto Namo Amitabha (ná mó ā mí tuó fó) · mokugyo ajustable ∞',
    assetFile: 'amitabha_chant.mp3',
  },
  {
    id: 'guanyin_chant',
    tradition: 'buddhist',
    titleZh: '《南无观世音菩萨》圣号循环',
    titleZhHant: '《南無觀世音菩薩》聖號循環',
    shortZh: '南无观世音菩萨',
    shortZhHant: '南無觀世音菩薩',
    shortEn: 'Namo Guanyin',
    shortEs: 'Namo Guanyin',
    subtitleZh: '大慈大悲 · 正规佛音 ná mó guān shì yīn pú sà · 可调木鱼无限循环',
    subtitleZhHant: '大慈大悲 · 正規佛音 ná mó guān shì yīn pú sà · 可調木魚無限循環',
    subtitleEn: 'Guanyin Bodhisattva chant (ná mó guān shì yīn pú sà · endless loop)',
    subtitleEs: 'Canto Guanyin Bodhisattva (ná mó guān shì yīn pú sà · bucle ∞)',
    assetFile: 'guanyin_chant.mp3',
  },
  {
    id: 'heart_sutra',
    tradition: 'buddhist',
    titleZh: '《般若波罗蜜多心经》',
    titleZhHant: '《般若波羅蜜多心經》',
    shortZh: '心经',
    shortZhHant: '心經',
    shortEn: 'Heart Sutra',
    shortEs: 'Corazón',
    subtitleZh: '玄奘译 268 字全文 · 可调木鱼节拍无限循环',
    subtitleZhHant: '玄奘譯 268 字全文 · 可調木魚節拍無限循環',
    subtitleEn: 'Heart Sutra (classic chant · adjustable mokugyo ∞)',
    subtitleEs: 'Sutra del Corazón (canto clásico · mokugyo ajustable ∞)',
    assetFile: 'heart_sutra.mp3',
  },
  {
    id: 'dabei_zhou',
    tradition: 'buddhist',
    titleZh: '《大悲咒》八十四句全文',
    titleZhHant: '《大悲咒》八十四句全文',
    shortZh: '大悲咒',
    shortZhHant: '大悲咒',
    shortEn: 'Great Compassion',
    shortEs: 'Gran Compasión',
    subtitleZh: '唐·伽梵达摩译 84 句完整陀罗尼 · 可调木鱼无限循环',
    subtitleZhHant: '唐·伽梵達摩譯 84 句完整陀羅尼 · 可調木魚無限循環',
    subtitleEn: 'Great Compassion Mantra (84-line Dharani · adjustable mokugyo ∞)',
    subtitleEs: 'Mantra de la Gran Compasión (84 líneas · mokugyo ∞)',
    assetFile: 'dabei_zhou.mp3',
  },
  {
    id: 'qingjing_jing',
    tradition: 'daoist',
    titleZh: '《太上老君说常清静经》',
    titleZhHant: '《太上老君說常清靜經》',
    shortZh: '清静经',
    shortZhHant: '清靜經',
    shortEn: 'Qingjing',
    shortEs: 'Qingjing',
    subtitleZh: '正统道藏全文 · 澄心遣欲 · 可调木鱼节拍无限循环',
    subtitleZhHant: '正統道藏全文 · 澄心遣欲 · 可調木魚節拍無限循環',
    subtitleEn: 'Qingjing Jing (Daoist classic chant · adjustable mokugyo ∞)',
    subtitleEs: 'Qingjing Jing (canto taoísta clásico · mokugyo ajustable ∞)',
    assetFile: 'qingjing_jing.mp3',
  },
  {
    id: 'amitabha_sutra',
    tradition: 'buddhist',
    titleZh: '《佛说阿弥陀经》',
    titleZhHant: '《佛說阿彌陀經》',
    shortZh: '阿弥陀经',
    shortZhHant: '阿彌陀經',
    shortEn: 'Amitabha',
    shortEs: 'Amitabha',
    subtitleZh: '鸠摩罗什译全文 · 安详净念 · 可调木鱼节拍无限循环',
    subtitleZhHant: '鳩摩羅什譯全文 · 安詳淨念 · 可調木魚節拍無限循環',
    subtitleEn: 'Amitabha Sutra (classic chant · adjustable mokugyo ∞)',
    subtitleEs: 'Sutra de Amitabha (canto clásico · mokugyo ajustable ∞)',
    assetFile: 'amitabha_sutra.mp3',
  },
  {
    id: 'pumenpin',
    tradition: 'buddhist',
    titleZh: '《观世音菩萨普门品》',
    titleZhHant: '《觀世音菩薩普門品》',
    shortZh: '普门品',
    shortZhHant: '普門品',
    shortEn: 'Pumenpin',
    shortEs: 'Pumenpin',
    subtitleZh: '法华经第二十五品全文 · 慈悲可调木鱼无限循环',
    subtitleZhHant: '法華經第二十五品全文 · 慈悲可調木魚無限循環',
    subtitleEn: 'Guanyin Pumenpin (Lotus Sutra Ch.25 · adjustable mokugyo ∞)',
    subtitleEs: 'Guanyin Pumenpin (Loto Cap.25 · mokugyo ajustable ∞)',
    assetFile: 'pumenpin.mp3',
  },
  {
    id: 'ear_organ_sutra',
    tradition: 'buddhist',
    titleZh: '《楞严经·观世音菩萨耳根圆通章》',
    titleZhHant: '《楞嚴經·觀世音菩薩耳根圓通章》',
    shortZh: '耳根圆通章',
    shortZhHant: '耳根圓通章',
    shortEn: 'Ear-Organ',
    shortEs: 'Órgano Auditivo',
    subtitleZh: '唐·般剌蜜帝译 · 反闻闻自性 · 耳机禅修首推',
    subtitleZhHant: '唐·般剌蜜帝譯 · 反聞聞自性 · 耳機禪修首推',
    subtitleEn: 'Shurangama Ear-Organ Chapter · Ideal for headphone meditation ∞',
    subtitleEs: 'Capítulo de Iluminación Auditiva (Shurangama · bucle ∞)',
    assetFile: 'ear_organ_sutra.mp3',
  },
  {
    id: 'puxian_xingyuan',
    tradition: 'buddhist',
    titleZh: '《普贤行愿品》十大愿王偈颂',
    titleZhHant: '《普賢行願品》十大願王偈頌',
    shortZh: '普贤行愿品',
    shortZhHant: '普賢行願品',
    shortEn: 'Samantabhadra',
    shortEs: 'Samantabhadra',
    subtitleZh: '唐·般若译 · 华严经十大愿王完整重颂 · 木鱼无限循环',
    subtitleZhHant: '唐·般若譯 · 華嚴經十大願王完整重頌 · 木魚無限循環',
    subtitleEn: 'Ten Great Vows of Samantabhadra (Avatamsaka Verse · loop ∞)',
    subtitleEs: 'Diez Grandes Votos de Samantabhadra (verso · bucle ∞)',
    assetFile: 'puxian_xingyuan.mp3',
  },
  {
    id: 'xinxin_ming',
    tradition: 'buddhist',
    titleZh: '《信心铭》禅宗三祖',
    titleZhHant: '《信心銘》禪宗三祖',
    shortZh: '信心铭',
    shortZhHant: '信心銘',
    shortEn: 'Xin Xin Ming',
    shortEs: 'Xin Xin Ming',
    subtitleZh: '三祖僧璨大师 584 字全文 · 至道无难唯嫌拣择',
    subtitleZhHant: '三祖僧璨大師 584 字全文 · 至道無難唯嫌揀擇',
    subtitleEn: 'Faith in Mind (3rd Zen Patriarch Sengcan · adjustable mokugyo ∞)',
    subtitleEs: 'Fe en la Mente (Sengcan · canto Zen · bucle ∞)',
    assetFile: 'xinxin_ming.mp3',
  },
  {
    id: 'zhengdao_ge',
    tradition: 'buddhist',
    titleZh: '《永嘉证道歌》全文',
    titleZhHant: '《永嘉證道歌》全文',
    shortZh: '证道歌',
    shortZhHant: '證道歌',
    shortEn: 'Zhengdao Ge',
    shortEs: 'Zhengdao Ge',
    subtitleZh: '唐·永嘉玄觉禅师 · 绝学无为闲道人 · 顿悟直指',
    subtitleZhHant: '唐·永嘉玄覺禪師 · 絕學無為閑道人 · 頓悟直指',
    subtitleEn: 'Song of Enlightenment (Master Yongjia Xuanjue · Zen loop ∞)',
    subtitleEs: 'Canto del Despertar (Maestro Yongjia · bucle ∞)',
    assetFile: 'zhengdao_ge.mp3',
  },
  {
    id: 'xinyin_miaojing',
    tradition: 'daoist',
    titleZh: '《高上玉皇心印妙经》',
    titleZhHant: '《高上玉皇心印妙經》',
    shortZh: '心印妙经',
    shortZhHant: '心印妙經',
    shortEn: 'Mind-Seal',
    shortEs: 'Sello Mental',
    subtitleZh: '正统道藏 · 上药三品神与气精 · 丹道筑基要诀',
    subtitleZhHant: '正統道藏 · 上藥三品神與氣精 · 丹道築基要訣',
    subtitleEn: 'Jade Emperor Mind-Seal Sutra (Taoist Canon · Sanbao Essence-Qi-Spirit ∞)',
    subtitleEs: 'Sutra del Sello Mental del Emperador de Jade (Canon Taoísta ∞)',
    assetFile: 'xinyin_miaojing.mp3',
  },
  {
    id: 'yinfu_jing',
    tradition: 'daoist',
    titleZh: '《黄帝阴符经》三章全文',
    titleZhHant: '《黃帝陰符經》三章全文',
    shortZh: '阴符经',
    shortZhHant: '陰符經',
    shortEn: 'Yinfu Jing',
    shortEs: 'Yinfu Jing',
    subtitleZh: '正统道藏 · 观天之道执天之行 · 顺天修真宝典',
    subtitleZhHant: '正統道藏 · 觀天之道執天之行 · 順天修真寶典',
    subtitleEn: 'Yellow Emperor Yinfu Jing (Harmony with Heaven & Nature ∞)',
    subtitleEs: 'Clásico del Talismán Oculto (Yinfu Jing taoísta ∞)',
    assetFile: 'yinfu_jing.mp3',
  },
  {
    id: 'taishang_ganying',
    tradition: 'daoist',
    titleZh: '《太上感应篇》全文',
    titleZhHant: '《太上感應篇》全文',
    shortZh: '太上感应篇',
    shortZhHant: '太上感應篇',
    shortEn: 'Ganying Pian',
    shortEs: 'Ganying Pian',
    subtitleZh: '道藏第一劝善修心宝典 · 积德累功静气养神',
    subtitleZhHant: '道藏第一勸善修心寶典 · 積德累功靜氣養神',
    subtitleEn: 'Treatise on Response & Retribution (Taoist Virtue Classic ∞)',
    subtitleEs: 'Tratado sobre Respuesta y Retribución (Taoísmo · bucle ∞)',
    assetFile: 'taishang_ganying.mp3',
  },
  {
    id: 'cantongqi_classic',
    tradition: 'daoist',
    titleZh: '《周易参同契》丹道原文',
    titleZhHant: '《周易參同契》丹道原文',
    shortZh: '参同契原文',
    shortZhHant: '參同契原文',
    shortEn: 'Cantongqi',
    shortEs: 'Cantongqi',
    subtitleZh: '万古丹经王 · 魏伯阳二十四章核心古文诵读 ∞',
    subtitleZhHant: '萬古丹經王 · 魏伯陽二十四章核心古文誦讀 ∞',
    subtitleEn: 'Cantongqi (Seal of the Unity of the Three · Classic Chant ∞)',
    subtitleEs: 'Cantongqi (Clásico Alquímico Taoísta · bucle ∞)',
    assetFile: 'cantongqi_classic.mp3',
  },
  {
    id: 'zhuangzi_xiaoyaoyou',
    tradition: 'daoist',
    titleZh: '《庄子·逍遥游》全文',
    titleZhHant: '《莊子·逍遙遊》全文',
    shortZh: '逍遥游',
    shortZhHant: '逍遙遊',
    shortEn: 'Xiaoyao You',
    shortEs: 'Vuelo Libre',
    subtitleZh: '先秦内篇第一全文 · 北冥有鱼至无何有之乡 · 豁达释怀',
    subtitleZhHant: '先秦內篇第一全文 · 北冥有魚至無何有之鄉 · 豁達釋懷',
    subtitleEn: 'Zhuangzi: Carefree Wandering (Inner Ch.1 Classical Chant ∞)',
    subtitleEs: 'Zhuangzi: Vagabundeo Libre (Cap. 1 taoísta · bucle ∞)',
    assetFile: 'zhuangzi_xiaoyaoyou.mp3',
  },
  {
    id: 'daode_jing',
    tradition: 'daoist',
    titleZh: '《道德经》八十一章全文',
    titleZhHant: '《道德經》八十一章全文',
    shortZh: '道德经',
    shortZhHant: '道德經',
    shortEn: 'Tao Te Ching',
    shortEs: 'Tao Te Ching',
    subtitleZh: '先秦五千言全文 · 沉静可调木鱼节拍无限循环',
    subtitleZhHant: '先秦五千言全文 · 沉靜可調木魚節拍無限循環',
    subtitleEn: 'Tao Te Ching 81 Ch. (classic chant · adjustable mokugyo ∞)',
    subtitleEs: 'Tao Te Ching 81 Cap. (canto clásico · mokugyo ajustable ∞)',
    assetFile: 'daode_jing.mp3',
  },
  {
    id: 'diamond_sutra',
    tradition: 'buddhist',
    titleZh: '《金刚般若波罗蜜经》全文',
    titleZhHant: '《金剛般若波羅蜜經》全文',
    shortZh: '金刚经',
    shortZhHant: '金剛經',
    shortEn: 'Diamond Sutra',
    shortEs: 'Diamante',
    subtitleZh: '鸠摩罗什译三十二分全文 · 可调木鱼节拍无限循环',
    subtitleZhHant: '鳩摩羅什譯三十二分全文 · 可調木魚節拍無限循環',
    subtitleEn: 'Diamond Sutra 32 Sec. (classic chant · adjustable mokugyo ∞)',
    subtitleEs: 'Sutra del Diamante 32 Sec. (canto clásico · mokugyo ajustable ∞)',
    assetFile: 'diamond_sutra.mp3',
  },
];

export interface ScriptureUiStrings {
  sectionTitle: string;
  chineseOnlyNotice: string | null;
  defaultOffLabel: string;
  volumeLabel: string;
  previewLabel: string;
  stopLabel: string;
  playingLabel: string;
  mutedLabel: string;
  mixPrefix: string;
  nowPlayingPrefix: string;
  mokugyoTempoLabel: string;
  mokugyoPillUnit: string;
  offPillLabel: string;
  liveSwitchTitle: string;
  muteBtnLabel: string;
  resumeBtnLabel: string;
  collapseBtnLabel: string;
}

const SCRIPTURE_UI_MAP: Record<Language, ScriptureUiStrings> = {
  zh: {
    sectionTitle: '📜 经典诵经背景（轻木鱼无限循环）',
    chineseOnlyNotice: null,
    defaultOffLabel: '默认关闭',
    volumeLabel: '音量',
    previewLabel: '试听',
    stopLabel: '停止',
    playingLabel: '循环诵经中',
    mutedLabel: '已静音',
    mixPrefix: '联播',
    nowPlayingPrefix: '当前：',
    mokugyoTempoLabel: '🪵 木鱼节奏（默认100拍）',
    mokugyoPillUnit: '拍',
    offPillLabel: '读经：关',
    liveSwitchTitle: '📜 打坐中自由切换经文与木鱼',
    muteBtnLabel: '静音',
    resumeBtnLabel: '继续',
    collapseBtnLabel: '收起',
  },
  'zh-Hant': {
    sectionTitle: '📜 經典誦經背景（輕木魚無限循環）',
    chineseOnlyNotice: null,
    defaultOffLabel: '預設關閉',
    volumeLabel: '音量',
    previewLabel: '試聽',
    stopLabel: '停止',
    playingLabel: '循環誦經中',
    mutedLabel: '已靜音',
    mixPrefix: '聯播',
    nowPlayingPrefix: '當前：',
    mokugyoTempoLabel: '🪵 木魚節奏（預設100拍）',
    mokugyoPillUnit: '拍',
    offPillLabel: '讀經：關',
    liveSwitchTitle: '📜 打坐中自由切換經文與木魚',
    muteBtnLabel: '靜音',
    resumeBtnLabel: '繼續',
    collapseBtnLabel: '收起',
  },
  en: {
    sectionTitle: '📜 Scripture Chanting Loop ∞',
    chineseOnlyNotice: 'Audio note: Chanted only in Classical / Traditional Chinese with adjustable mokugyo beat.',
    defaultOffLabel: 'Off by default',
    volumeLabel: 'Vol',
    previewLabel: 'Preview',
    stopLabel: 'Stop',
    playingLabel: 'Looping ∞',
    mutedLabel: 'Muted',
    mixPrefix: 'Mix ∞',
    nowPlayingPrefix: 'Now: ',
    mokugyoTempoLabel: '🪵 Mokugyo Tempo (100 BPM default)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Scripture: Off',
    liveSwitchTitle: '📜 Switch Scripture & Tempo',
    muteBtnLabel: 'Mute',
    resumeBtnLabel: 'Resume',
    collapseBtnLabel: 'Done',
  },
  es: {
    sectionTitle: '📜 Cantos Clásicos ∞',
    chineseOnlyNotice: 'Nota: Los cantos son únicamente en chino clásico/tradicional con pez de madera ajustable.',
    defaultOffLabel: 'Apagado por defecto',
    volumeLabel: 'Vol',
    previewLabel: 'Probar',
    stopLabel: 'Parar',
    playingLabel: 'En bucle ∞',
    mutedLabel: 'Silenciado',
    mixPrefix: 'Mezcla ∞',
    nowPlayingPrefix: 'Sonando: ',
    mokugyoTempoLabel: '🪵 Ritmo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutras: No',
    liveSwitchTitle: '📜 Cambiar Sutra y Ritmo',
    muteBtnLabel: 'Silenciar',
    resumeBtnLabel: 'Reanudar',
    collapseBtnLabel: 'Listo',
  },
  ja: {
    sectionTitle: '📜 経典読誦ループ ∞',
    chineseOnlyNotice: 'ご注意：経典読誦は中国語（繁体字/古典中国語）音声のみ＋木魚リズム調整可です。',
    defaultOffLabel: '初期設定はオフ',
    volumeLabel: '音量',
    previewLabel: '試聴',
    stopLabel: '停止',
    playingLabel: '無限再生中',
    mutedLabel: '消音',
    mixPrefix: '連続再生',
    nowPlayingPrefix: '再生中：',
    mokugyoTempoLabel: '🪵 木魚テンポ（標準100拍）',
    mokugyoPillUnit: ' BPM',
    offPillLabel: '読誦：オフ',
    liveSwitchTitle: '📜 読誦・木魚テンポ切替',
    muteBtnLabel: '消音',
    resumeBtnLabel: '再開',
    collapseBtnLabel: '閉じる',
  },
  ko: {
    sectionTitle: '📜 경전 독송 반복 ∞',
    chineseOnlyNotice: '안내: 경전 낭송 오디오는 중국어(고전/번체)로만 제공되며 목탁 속도를 조절할 수 있습니다.',
    defaultOffLabel: '기본 꺼짐',
    volumeLabel: '음량',
    previewLabel: '미리듣기',
    stopLabel: '정지',
    playingLabel: '무한 반복 중',
    mutedLabel: '음소거',
    mixPrefix: '전체 반복',
    nowPlayingPrefix: '현재: ',
    mokugyoTempoLabel: '🪵 목탁 속도 (기본 100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: '경전: 끔',
    liveSwitchTitle: '📜 경전·목탁 속도 전환',
    muteBtnLabel: '음소거',
    resumeBtnLabel: '계속',
    collapseBtnLabel: '닫기',
  },
  fr: {
    sectionTitle: '📜 Récitation de Sutras ∞',
    chineseOnlyNotice: 'Remarque : Récitation uniquement en chinois classique/traditionnel avec tempo mokugyo réglable.',
    defaultOffLabel: 'Désactivé par défaut',
    volumeLabel: 'Vol',
    previewLabel: 'Écouter',
    stopLabel: 'Arrêter',
    playingLabel: 'En boucle ∞',
    mutedLabel: 'Muet',
    mixPrefix: 'Tout ∞',
    nowPlayingPrefix: 'En cours : ',
    mokugyoTempoLabel: '🪵 Tempo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutras : Off',
    liveSwitchTitle: '📜 Changer Sutra et Tempo',
    muteBtnLabel: 'Muet',
    resumeBtnLabel: 'Reprendre',
    collapseBtnLabel: 'Fermer',
  },
  de: {
    sectionTitle: '📜 Sutren-Rezitation ∞',
    chineseOnlyNotice: 'Hinweis: Die Rezitation erfolgt ausschließlich auf Chinesisch (klassisch/traditionell) mit einstellbarem Tempo.',
    defaultOffLabel: 'Standardmäßig aus',
    volumeLabel: 'Lautst.',
    previewLabel: 'Anhören',
    stopLabel: 'Stopp',
    playingLabel: 'Endlosschleife',
    mutedLabel: 'Stumm',
    mixPrefix: 'Mix ∞',
    nowPlayingPrefix: 'Läuft: ',
    mokugyoTempoLabel: '🪵 Mokugyo-Tempo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutren: Aus',
    liveSwitchTitle: '📜 Sutra & Tempo wechseln',
    muteBtnLabel: 'Stumm',
    resumeBtnLabel: 'Weiter',
    collapseBtnLabel: 'Fertig',
  },
  pt: {
    sectionTitle: '📜 Recitação de Sutras ∞',
    chineseOnlyNotice: 'Aviso: Os cantos estão disponíveis apenas em chinês clássico/tradicional com mokugyo ajustável.',
    defaultOffLabel: 'Desativado por padrão',
    volumeLabel: 'Vol',
    previewLabel: 'Ouvir',
    stopLabel: 'Parar',
    playingLabel: 'Em loop ∞',
    mutedLabel: 'Mudo',
    mixPrefix: 'Tudo ∞',
    nowPlayingPrefix: 'Agora: ',
    mokugyoTempoLabel: '🪵 Ritmo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutras: Off',
    liveSwitchTitle: '📜 Trocar Sutra e Ritmo',
    muteBtnLabel: 'Silenciar',
    resumeBtnLabel: 'Retomar',
    collapseBtnLabel: 'Fechar',
  },
  ru: {
    sectionTitle: '📜 Чтение сутр ∞',
    chineseOnlyNotice: 'Примечание: Чтение сутр доступно только на китайском языке с настраиваемым ритмом мокугё.',
    defaultOffLabel: 'По умолч. выкл',
    volumeLabel: 'Громк.',
    previewLabel: 'Проба',
    stopLabel: 'Стоп',
    playingLabel: 'Повтор ∞',
    mutedLabel: 'Без звука',
    mixPrefix: 'Микс ∞',
    nowPlayingPrefix: 'Сейчас: ',
    mokugyoTempoLabel: '🪵 Ритм мокугё (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Сутры: Выкл',
    liveSwitchTitle: '📜 Сменить сутру и ритм',
    muteBtnLabel: 'Без звука',
    resumeBtnLabel: 'Продолжить',
    collapseBtnLabel: 'Готово',
  },
  ar: {
    sectionTitle: '📜 تلاوة النصوص الكلاسيكية ∞',
    chineseOnlyNotice: 'ملاحظة: التلاوة الصوتية باللغة الصينية الكلاسيكية/التقليدية فقط مع إيقاع قابل للتعديل.',
    defaultOffLabel: 'إيقاف افتراضياً',
    volumeLabel: 'الصوت',
    previewLabel: 'استماع',
    stopLabel: 'إيقاف',
    playingLabel: 'تكرار لا نهائي',
    mutedLabel: 'مكتوم',
    mixPrefix: 'مزج الكل ∞',
    nowPlayingPrefix: 'الآن: ',
    mokugyoTempoLabel: '🪵 إيقاع الخشب (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'التلاوة: إيقاف',
    liveSwitchTitle: '📜 تبديل السوترا والإيقاع',
    muteBtnLabel: 'كتم',
    resumeBtnLabel: 'استئناف',
    collapseBtnLabel: 'إغلاق',
  },
  it: {
    sectionTitle: '📜 Recitazione Sutra ∞',
    chineseOnlyNotice: 'Nota: I canti sono esclusivamente in cinese classico/tradizionale con tempo mokugyo regolabile.',
    defaultOffLabel: 'Disattivato di base',
    volumeLabel: 'Vol',
    previewLabel: 'Ascolta',
    stopLabel: 'Ferma',
    playingLabel: 'In loop ∞',
    mutedLabel: 'Muto',
    mixPrefix: 'Misto ∞',
    nowPlayingPrefix: 'In onda: ',
    mokugyoTempoLabel: '🪵 Tempo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutra: Off',
    liveSwitchTitle: '📜 Cambia Sutra e Tempo',
    muteBtnLabel: 'Muto',
    resumeBtnLabel: 'Riprendi',
    collapseBtnLabel: 'Chiudi',
  },
  hi: {
    sectionTitle: '📜 शास्त्रीय सूत्र पाठ ∞',
    chineseOnlyNotice: 'नोट: सूत्र पाठ केवल शास्त्रीय/पारंपरिक चीनी ऑडियो और समायोज्य लकड़ी की ताल में उपलब्ध है।',
    defaultOffLabel: 'डिफ़ॉल्ट रूप से बंद',
    volumeLabel: 'आवाज़',
    previewLabel: 'सुनें',
    stopLabel: 'रोकें',
    playingLabel: 'लगातार चालू ∞',
    mutedLabel: 'म्यूट',
    mixPrefix: 'सभी ∞',
    nowPlayingPrefix: 'अभी: ',
    mokugyoTempoLabel: '🪵 मोग्युओ गति (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'सूत्र: बंद',
    liveSwitchTitle: '📜 सूत्र और गति बदलें',
    muteBtnLabel: 'म्यूट',
    resumeBtnLabel: 'जारी रखें',
    collapseBtnLabel: 'बंद करें',
  },
  vi: {
    sectionTitle: '📜 Tụng Kinh Cổ Điển ∞',
    chineseOnlyNotice: 'Lưu ý: Kinh văn chỉ có âm thanh tụng bằng tiếng Trung cổ điển/phồn thể với nhịp mõ tùy chỉnh.',
    defaultOffLabel: 'Mặc định tắt',
    volumeLabel: 'Âm lượng',
    previewLabel: 'Nghe thử',
    stopLabel: 'Dừng',
    playingLabel: 'Lặp vô hạn ∞',
    mutedLabel: 'Đã tắt tiếng',
    mixPrefix: 'Phát hết ∞',
    nowPlayingPrefix: 'Đang phát: ',
    mokugyoTempoLabel: '🪵 Nhịp Mõ (Mặc định 100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Kinh: Tắt',
    liveSwitchTitle: '📜 Đổi kinh & nhịp mõ',
    muteBtnLabel: 'Tắt tiếng',
    resumeBtnLabel: 'Tiếp tục',
    collapseBtnLabel: 'Xong',
  },
  th: {
    sectionTitle: '📜 เสียงสวดพระสูตร ∞',
    chineseOnlyNotice: 'หมายเหตุ: เสียงสวดมีเฉพาะภาษาจีนโบราณ/ตัวเต็ม พร้อมปรับจังหวะเคาะไม้ได้',
    defaultOffLabel: 'ปิดเป็นค่าเริ่มต้น',
    volumeLabel: 'เสียง',
    previewLabel: 'ลองฟัง',
    stopLabel: 'หยุด',
    playingLabel: 'วนซ้ำไม่รู้จบ ∞',
    mutedLabel: 'ปิดเสียง',
    mixPrefix: 'รวมทั้งหมด ∞',
    nowPlayingPrefix: 'กำลังเล่น: ',
    mokugyoTempoLabel: '🪵 จังหวะเคาะไม้ (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'สวดมนต์: ปิด',
    liveSwitchTitle: '📜 เปลี่ยนพระสูตรและจังหวะ',
    muteBtnLabel: 'ปิดเสียง',
    resumeBtnLabel: 'เล่นต่อ',
    collapseBtnLabel: 'ปิด',
  },
};

function resolveScriptureLanguage(language: unknown): Language {
  if (typeof language !== 'string') return 'en';
  const raw = language.trim();
  const lower = raw.toLowerCase().replace(/_/g, '-');
  if (Object.prototype.hasOwnProperty.call(SCRIPTURE_UI_MAP, raw)) {
    return raw as Language;
  }
  if (lower.startsWith('zh-hans')) {
    return 'zh';
  }
  if (
    lower === 'zh-hant' ||
    lower.startsWith('zh-hant-') ||
    lower.startsWith('zh-tw') ||
    lower.startsWith('zh-hk') ||
    lower.startsWith('zh-mo')
  ) {
    return 'zh-Hant';
  }
  if (lower === 'zh' || lower.startsWith('zh-')) {
    return 'zh';
  }
  const base = lower.split('-')[0];
  if (Object.prototype.hasOwnProperty.call(SCRIPTURE_UI_MAP, base)) {
    return base as Language;
  }
  return 'en';
}

export function isChineseScriptureLocale(language: Language): boolean {
  const lang = resolveScriptureLanguage(language);
  return isChineseLanguage(lang);
}

/**
 * Scripture chanting selector is open across all UI languages (non-Chinese UI
 * clearly indicates that the chanted vocal track is in Chinese only).
 */
export function isScriptureChantingAvailableForLanguage(_language: Language): boolean {
  return true;
}

const NATIVE_INTL_PREFERRED_ORDER: readonly ScriptureTrackId[] = [
  'heart_sutra',
  'diamond_sutra',
  'daode_jing',
  'qingjing_jing',
  'xinxin_ming',
];

/**
 * Resolves a requested Meditation scripture ID for the user's active language.
 * For non-Chinese languages, guarantees selection stays on tracks that have native
 * target-language audio rather than falling back to Chinese vocals.
 */
export function resolvePreferredMeditationScriptureIdForLanguage(
  requestedId: ScriptureId,
  availableIntlIds: ReadonlySet<string>,
  language: Language
): ScriptureId {
  if (isChineseScriptureLocale(language) || requestedId === 'none' || requestedId === 'all_mix') {
    return requestedId;
  }
  if (!availableIntlIds || typeof availableIntlIds.has !== 'function') {
    return requestedId;
  }
  if (availableIntlIds.has(requestedId)) {
    return requestedId;
  }
  for (const preferred of NATIVE_INTL_PREFERRED_ORDER) {
    if (availableIntlIds.has(preferred)) {
      return preferred;
    }
  }
  const firstAvailable = Array.from(availableIntlIds).find((id) => isValidScriptureId(id));
  return (firstAvailable as ScriptureId | undefined) || requestedId;
}

function resolveExtendedScriptureI18nKey(language: unknown): string {
  const rawBase =
    typeof language === 'string'
      ? language.trim().toLowerCase().replace(/_/g, '-').split('-')[0]
      : '';
  return rawBase === 'in' ? 'id' : rawBase;
}

const SCRIPTURE_SHORT_LABEL_I18N: Record<string, Record<ScriptureId, string>> = {
  ja: {
    none: 'オフ',
    all_mix: '全18経シャッフル ∞',
    amitabha_chant: '南無阿弥陀仏',
    guanyin_chant: '南無観世音菩薩',
    heart_sutra: '般若心経',
    dabei_zhou: '大悲呪',
    qingjing_jing: '常清静経',
    amitabha_sutra: '阿弥陀経',
    pumenpin: '観音経・普門品',
    ear_organ_sutra: '耳根円通章',
    puxian_xingyuan: '普賢行願品',
    xinxin_ming: '信心銘',
    zhengdao_ge: '証道歌',
    xinyin_miaojing: '心印妙経',
    yinfu_jing: '黄帝陰符経',
    taishang_ganying: '太上感応篇',
    cantongqi_classic: '周易参同契',
    zhuangzi_xiaoyaoyou: '荘子・逍遥遊',
    daode_jing: '老子道徳経',
    diamond_sutra: '金剛般若経',
  },
  ko: {
    none: '끄기',
    all_mix: '전체 18경 순환 ∞',
    amitabha_chant: '나무아미타불',
    guanyin_chant: '나무관세음보살',
    heart_sutra: '반야심경',
    dabei_zhou: '신묘장구대다라니',
    qingjing_jing: '청정경',
    amitabha_sutra: '아미타경',
    pumenpin: '관세음보살 보문품',
    ear_organ_sutra: '이근원통장',
    puxian_xingyuan: '보현행원품',
    xinxin_ming: '신심명',
    zhengdao_ge: '증도가',
    xinyin_miaojing: '심인묘경',
    yinfu_jing: '황제음부경',
    taishang_ganying: '태상감응편',
    cantongqi_classic: '주역참동계',
    zhuangzi_xiaoyaoyou: '장자 소요유',
    daode_jing: '도덕경',
    diamond_sutra: '금강경',
  },
  fr: {
    none: 'Désactivé',
    all_mix: 'Tout mêler ∞',
    amitabha_chant: 'Namo Amitābha',
    guanyin_chant: 'Namo Avalokiteśvara',
    heart_sutra: 'Sūtra du Cœur',
    dabei_zhou: 'Grande Compassion',
    qingjing_jing: 'Sūtra Qingjing',
    amitabha_sutra: 'Sūtra d’Amitābha',
    pumenpin: 'Porte Universelle',
    ear_organ_sutra: 'Écoute Intérieure',
    puxian_xingyuan: 'Vœux de Samantabhadra',
    xinxin_ming: 'Foi en l’Esprit',
    zhengdao_ge: 'Chant de l’Éveil',
    xinyin_miaojing: 'Sceau de l’Esprit',
    yinfu_jing: 'Classique Yinfu',
    taishang_ganying: 'Traité Ganying',
    cantongqi_classic: 'Classique Cantongqi',
    zhuangzi_xiaoyaoyou: 'Zhuangzi · Vol Libre',
    daode_jing: 'Dao De Jing',
    diamond_sutra: 'Sūtra du Diamant',
  },
  de: {
    none: 'Aus',
    all_mix: 'Alle 18 mixen ∞',
    amitabha_chant: 'Namo Amitābha',
    guanyin_chant: 'Namo Avalokiteśvara',
    heart_sutra: 'Herz-Sutra',
    dabei_zhou: 'Großes Mitgefühl',
    qingjing_jing: 'Qingjing-Sutra',
    amitabha_sutra: 'Amitābha-Sutra',
    pumenpin: 'Pumenpin-Kapitel',
    ear_organ_sutra: 'Gehör-Erwachen',
    puxian_xingyuan: 'Samantabhadras Gelübde',
    xinxin_ming: 'Vertrauen im Geist',
    zhengdao_ge: 'Lied des Erwachens',
    xinyin_miaojing: 'Geistes-Siegel',
    yinfu_jing: 'Yinfu-Klassiker',
    taishang_ganying: 'Ganying-Traktat',
    cantongqi_classic: 'Cantongqi-Text',
    zhuangzi_xiaoyaoyou: 'Zhuangzi · Freier Flug',
    daode_jing: 'Daodejing',
    diamond_sutra: 'Diamant-Sutra',
  },
  pt: {
    none: 'Desligado',
    all_mix: 'Misturar 18 ∞',
    amitabha_chant: 'Namo Amitābha',
    guanyin_chant: 'Namo Avalokiteśvara',
    heart_sutra: 'Sutra do Coração',
    dabei_zhou: 'Grande Compaixão',
    qingjing_jing: 'Sutra Qingjing',
    amitabha_sutra: 'Sutra de Amitābha',
    pumenpin: 'Porta Universal',
    ear_organ_sutra: 'Escuta Interior',
    puxian_xingyuan: 'Votos de Samantabhadra',
    xinxin_ming: 'Fé na Mente',
    zhengdao_ge: 'Canto do Despertar',
    xinyin_miaojing: 'Selo da Mente',
    yinfu_jing: 'Clássico Yinfu',
    taishang_ganying: 'Tratado Ganying',
    cantongqi_classic: 'Clássico Cantongqi',
    zhuangzi_xiaoyaoyou: 'Zhuangzi · Voo Livre',
    daode_jing: 'Dao De Jing',
    diamond_sutra: 'Sutra do Diamante',
  },
  it: {
    none: 'Spento',
    all_mix: 'Mischia 18 ∞',
    amitabha_chant: 'Namo Amitābha',
    guanyin_chant: 'Namo Avalokiteśvara',
    heart_sutra: 'Sutra del Cuore',
    dabei_zhou: 'Grande Compassione',
    qingjing_jing: 'Sutra Qingjing',
    amitabha_sutra: 'Sutra di Amitābha',
    pumenpin: 'Porta Universale',
    ear_organ_sutra: 'Ascolto Interiore',
    puxian_xingyuan: 'Voti di Samantabhadra',
    xinxin_ming: 'Fede nella Mente',
    zhengdao_ge: 'Canto del Risveglio',
    xinyin_miaojing: 'Sigillo Mentale',
    yinfu_jing: 'Classico Yinfu',
    taishang_ganying: 'Trattato Ganying',
    cantongqi_classic: 'Classico Cantongqi',
    zhuangzi_xiaoyaoyou: 'Zhuangzi · Volo Libero',
    daode_jing: 'Dao De Jing',
    diamond_sutra: 'Sutra del Diamante',
  },
  ru: {
    none: 'Выкл',
    all_mix: 'Все 18 сутр ∞',
    amitabha_chant: 'Намо Амитабха',
    guanyin_chant: 'Намо Авалокитешвара',
    heart_sutra: 'Сутра Сердца',
    dabei_zhou: 'Великое Сострадание',
    qingjing_jing: 'Сутра Цинцзин',
    amitabha_sutra: 'Сутра Амитабхи',
    pumenpin: 'Глава Пуминьпинь',
    ear_organ_sutra: 'Сутра Слуха (Шурангама)',
    puxian_xingyuan: 'Обеты Самантабхадры',
    xinxin_ming: 'Синьсиньмин (Вера в Ум)',
    zhengdao_ge: 'Песнь Просветления',
    xinyin_miaojing: 'Печать Сознания',
    yinfu_jing: 'Канон Иньфуцзин',
    taishang_ganying: 'Трактат Ганьин',
    cantongqi_classic: 'Цаньтунци (Канон)',
    zhuangzi_xiaoyaoyou: 'Чжуан-цзы · Полёт',
    daode_jing: 'Дао Дэ Цзин',
    diamond_sutra: 'Алмазная Сутра',
  },
  ar: {
    none: 'إيقاف',
    all_mix: 'مزج الـ18 نصاً ∞',
    amitabha_chant: 'نامو أميتابها',
    guanyin_chant: 'نامو غوانين',
    heart_sutra: 'سوترا القلب',
    dabei_zhou: 'مانترا الرحمة العظمى',
    qingjing_jing: 'سوترا الصفاء النقي',
    amitabha_sutra: 'سوترا أميتابها',
    pumenpin: 'فصل بوابة الرحمة',
    ear_organ_sutra: 'وعي السمع الداخلي',
    puxian_xingyuan: 'نذور سامانتابهادرا',
    xinxin_ming: 'الإيمان بالعقل',
    zhengdao_ge: 'أنشودة اليقظة',
    xinyin_miaojing: 'ختم الصفاء الذهني',
    yinfu_jing: 'كلاسيكية ينفو',
    taishang_ganying: 'رسالة غانينغ',
    cantongqi_classic: 'نص تسانتونغتشي',
    zhuangzi_xiaoyaoyou: 'تشوانغتسي · التحليق الحر',
    daode_jing: 'داو دي جينغ',
    diamond_sutra: 'سوترا الماس',
  },
  hi: {
    none: 'बंद',
    all_mix: 'सभी 18 ग्रंथ ∞',
    amitabha_chant: 'नमो अमिताभ',
    guanyin_chant: 'नमो अवलोकितेश्वर',
    heart_sutra: 'हृदय सूत्र',
    dabei_zhou: 'महाकरुणा मंत्र',
    qingjing_jing: 'छिंगजिंग सूत्र',
    amitabha_sutra: 'अमिताभ सूत्र',
    pumenpin: 'पुमेनपिन अध्याय',
    ear_organ_sutra: 'श्रवण बोध (शूरंगम)',
    puxian_xingyuan: 'समंतभद्र महाप्रणिधान',
    xinxin_ming: 'मन में आस्था (सेंगत्सान)',
    zhengdao_ge: 'बोधगान (योंगजिया)',
    xinyin_miaojing: 'मनोमुद्रा सूत्र',
    yinfu_jing: 'यिन्फू चिंग ग्रंथ',
    taishang_ganying: 'ताइशांग गानयिंग ग्रंथ',
    cantongqi_classic: 'त्सांतोंगछी मूल ग्रंथ',
    zhuangzi_xiaoyaoyou: 'च्वांगत्ज़ू · मुक्त विहार',
    daode_jing: 'ताओ ते चिंग',
    diamond_sutra: 'वज्रच्छेदिका सूत्र',
  },
  th: {
    none: 'ปิด',
    all_mix: 'สุ่มครบ 18 บท ∞',
    amitabha_chant: 'นะโม อมิตาภะ',
    guanyin_chant: 'นะโม กวนอิม',
    heart_sutra: 'ปรัชญาปารมิตาหฤทัยสูตร',
    dabei_zhou: 'มหากรุณาธารณี',
    qingjing_jing: 'คัมภีร์ชิงจิ้ง',
    amitabha_sutra: 'อมิตาภสูตร',
    pumenpin: 'ผู่เหมินผิ่น',
    ear_organ_sutra: 'บทโสตอินทรีย์ (ศูรังคมะ)',
    puxian_xingyuan: 'ปณิธานสมันตภัทร',
    xinxin_ming: 'ซิ่นซินหมิง',
    zhengdao_ge: 'บทเพลงแห่งการรู้แจ้ง',
    xinyin_miaojing: 'คัมภีร์ประทับจิต',
    yinfu_jing: 'คัมภีร์อินฝูจิง',
    taishang_ganying: 'ไท่ซ่างกั่นอิ้งเพียน',
    cantongqi_classic: 'คัมภีร์ช่านถงชี่',
    zhuangzi_xiaoyaoyou: 'จวงจื่อ · ท่องอิสระ',
    daode_jing: 'เต๋าเต๋อจิง',
    diamond_sutra: 'วัชรปรัชญาปารมิตาสูตร',
  },
  vi: {
    none: 'Tắt',
    all_mix: 'Phát 18 kinh ∞',
    amitabha_chant: 'Nam Mô A Di Đà Phật',
    guanyin_chant: 'Nam Mô Quán Thế Âm',
    heart_sutra: 'Bát Nhã Tâm Kinh',
    dabei_zhou: 'Chú Đại Bi',
    qingjing_jing: 'Thường Thanh Tĩnh Kinh',
    amitabha_sutra: 'Kinh A Di Đà',
    pumenpin: 'Phẩm Phổ Môn',
    ear_organ_sutra: 'Nhĩ Căn Viên Thông',
    puxian_xingyuan: 'Phổ Hiền Hạnh Nguyện',
    xinxin_ming: 'Tín Tâm Minh',
    zhengdao_ge: 'Chứng Đạo Ca',
    xinyin_miaojing: 'Tâm Ấn Diệu Kinh',
    yinfu_jing: 'Hoàng Đế Âm Phù Kinh',
    taishang_ganying: 'Thái Thượng Cảm Ứng',
    cantongqi_classic: 'Chu Dịch Tham Đồng Khế',
    zhuangzi_xiaoyaoyou: 'Trang Tử · Tiêu Dao Du',
    daode_jing: 'Đạo Đức Kinh',
    diamond_sutra: 'Kinh Kim Cang',
  },
  id: {
    none: 'Mati',
    all_mix: 'Acak Semua 18 ∞',
    amitabha_chant: 'Namo Amitābha',
    guanyin_chant: 'Namo Avalokiteśvara',
    heart_sutra: 'Sutra Hati',
    dabei_zhou: 'Mantra Welas Asih',
    qingjing_jing: 'Sutra Qingjing',
    amitabha_sutra: 'Sutra Amitābha',
    pumenpin: 'Bab Pintu Universal',
    ear_organ_sutra: 'Kesadaran Pendengaran',
    puxian_xingyuan: 'Ikrar Samantabhadra',
    xinxin_ming: 'Keyakinan Batin',
    zhengdao_ge: 'Kidung Pencerahan',
    xinyin_miaojing: 'Segel Kejernihan Batin',
    yinfu_jing: 'Klasik Yinfu Jing',
    taishang_ganying: 'Risalah Ganying Pian',
    cantongqi_classic: 'Teks Cantongqi',
    zhuangzi_xiaoyaoyou: 'Zhuangzi · Terbang Bebas',
    daode_jing: 'Dao De Jing',
    diamond_sutra: 'Sutra Intan',
  },
};

export function getScriptureShortLabel(
  item: MeditationScriptureOption,
  language: Language
): string {
  const lang = resolveScriptureLanguage(language);
  if (isTraditionalChineseLanguage(lang)) return item.shortZhHant;
  if (isChineseLanguage(lang)) return item.shortZh;
  if (isSpanishLanguage(lang)) return item.shortEs;
  const i18nKey = resolveExtendedScriptureI18nKey(language);
  const localizedMap = Object.prototype.hasOwnProperty.call(SCRIPTURE_SHORT_LABEL_I18N, i18nKey)
    ? SCRIPTURE_SHORT_LABEL_I18N[i18nKey]
    : undefined;
  return localizedMap?.[item.id] ?? item.shortEn;
}

const SCRIPTURE_SUBTITLE_I18N: Record<string, Record<ScriptureId, string>> = {
  ja: {
    none: '静寂または自然の環境音のみを再生',
    all_mix: '仏道18経典・聖号を無限シャッフル · 木魚テンポ調整',
    amitabha_chant: '一念代万念・南無阿弥陀仏の聖号 · 木魚テンポ調節 ∞',
    guanyin_chant: '大慈大悲・南無観世音菩薩の聖号 · 無限ループ',
    heart_sutra: '般若心経（伝統読誦 · 木魚テンポ調整 ∞）',
    dabei_zhou: '大悲心陀羅尼 八十四句（木魚テンポ調整 ∞）',
    qingjing_jing: '太上老君の常清静経（道家古典 · 木魚テンポ調整 ∞）',
    amitabha_sutra: '仏説阿弥陀経（伝統読誦 · 木魚テンポ調整 ∞）',
    pumenpin: '観世音菩薩普門品（法華経25章 · 木魚テンポ調整 ∞）',
    ear_organ_sutra: '楞厳経 耳根円通章 · ヘッドホン瞑想に最適 ∞',
    puxian_xingyuan: '普賢行願品・十大願王偈頌（無尽ループ ∞）',
    xinxin_ming: '禅宗三祖 信心銘（木魚テンポ調整 ∞）',
    zhengdao_ge: '永嘉玄覚禅師 証道歌（禅の無限ループ ∞）',
    xinyin_miaojing: '高上玉皇心印妙経（道蔵・精気神の要諦 ∞）',
    yinfu_jing: '黄帝陰符経（天道と自然に順う道家経典 ∞）',
    taishang_ganying: '太上感応篇（静心修養の道家古典ループ ∞）',
    cantongqi_classic: '周易参同契（古典丹道誦読・無限ループ ∞）',
    zhuangzi_xiaoyaoyou: '荘子・逍遥遊（内篇第一の古典朗誦 ∞）',
    daode_jing: '老子道徳経 八十一章（古典読誦 · 木魚テンポ調整 ∞）',
    diamond_sutra: '金剛般若波羅蜜経 三十二分（木魚テンポ調整 ∞）',
  },
  ko: {
    none: '무음 또는 자연 백색소음만 재생',
    all_mix: '불교·도가 18대 경전 무한 셔플 · 목탁 템포 조절',
    amitabha_chant: '일념대만념 · 나무아미타불 염불 · 목탁 박자 ∞',
    guanyin_chant: '대자대비 관세음보살 명호 염송 · 무한 반복',
    heart_sutra: '반야심경 (전통 독송 · 목탁 템포 조절 ∞)',
    dabei_zhou: '천수대비주 84구 전편 (목탁 템포 조절 ∞)',
    qingjing_jing: '태상노군 상청정경 (도가 고전 · 목탁 조절 ∞)',
    amitabha_sutra: '불설아미타경 (전통 독송 · 목탁 템포 조절 ∞)',
    pumenpin: '관세음보살 보문품 (법화경 25품 · 목탁 조절 ∞)',
    ear_organ_sutra: '능엄경 이근원통장 · 이어폰 명상에 최적 ∞',
    puxian_xingyuan: '화엄경 보현행원품 십대원왕 게송 (반복 ∞)',
    xinxin_ming: '선종 3조 승찬대사 신심명 (목탁 템포 조절 ∞)',
    zhengdao_ge: '영가 현각 선사 증도가 (선종 무한 반복 ∞)',
    xinyin_miaojing: '옥황심인묘경 (도장 삼보 정·기·신 요결 ∞)',
    yinfu_jing: '황제음부경 (천도와 자연의 조화 · 고전 독송 ∞)',
    taishang_ganying: '태상감응편 (도가 수양 덕행 고전 · 반복 ∞)',
    cantongqi_classic: '주역 참동계 (고전 단도 낭송 · 무한 반복 ∞)',
    zhuangzi_xiaoyaoyou: '장자 소요유 내편 제1장 (고전 낭송 ∞)',
    daode_jing: '도덕경 81장 전편 (고전 독송 · 목탁 조절 ∞)',
    diamond_sutra: '금강경 32분 전편 (전통 독송 · 목탁 조절 ∞)',
  },
  fr: {
    none: 'Silence ou ambiance naturelle uniquement',
    all_mix: '18 classiques bouddhistes et taoïstes en boucle aléatoire · mokugyo ∞',
    amitabha_chant: 'Chant Namo Amitābha en pleine conscience · mokugyo réglable ∞',
    guanyin_chant: 'Invocation d’Avalokiteśvara (Guanyin) · boucle infinie ∞',
    heart_sutra: 'Sūtra du Cœur (récitation classique · mokugyo réglable ∞)',
    dabei_zhou: 'Mantra de la Grande Compassion en 84 versets · mokugyo ∞',
    qingjing_jing: 'Classique taoïste Qingjing (récitation · mokugyo réglable ∞)',
    amitabha_sutra: 'Sūtra d’Amitābha (récitation classique · mokugyo réglable ∞)',
    pumenpin: 'Porte Universelle de Guanyin (Lotus Ch.25 · mokugyo ∞)',
    ear_organ_sutra: 'Éveil auditif (Śūraṅgama) · idéal au casque ∞',
    puxian_xingyuan: 'Dix Grands Vœux de Samantabhadra (Avataṃsaka · boucle ∞)',
    xinxin_ming: 'Foi en l’Esprit (3e patriarche Sengcan · mokugyo ∞)',
    zhengdao_ge: 'Chant de l’Éveil (Maître Yongjia · boucle zen ∞)',
    xinyin_miaojing: 'Sūtra du Sceau de l’Esprit · Trois Trésors taoïstes ∞',
    yinfu_jing: 'Classique Yinfu Jing (harmonie avec le Ciel et la Nature ∞)',
    taishang_ganying: 'Traité de Réponse et Rétribution (vertu taoïste ∞)',
    cantongqi_classic: 'Cantongqi (Union des Trois · récitation classique ∞)',
    zhuangzi_xiaoyaoyou: 'Zhuangzi : Vagabondage Libre (Ch.1 · boucle ∞)',
    daode_jing: 'Dao De Jing en 81 ch. (récitation · mokugyo réglable ∞)',
    diamond_sutra: 'Sūtra du Diamant en 32 sec. (récitation · mokugyo ∞)',
  },
  de: {
    none: 'Nur Stille oder sanfte Naturklänge',
    all_mix: 'Alle 18 buddhistischen & daoistischen Texte im Zufallsmix · Mokugyo ∞',
    amitabha_chant: 'Einklangs-Gesang Namo Amitābha · Mokugyo anpassbar ∞',
    guanyin_chant: 'Guanyin-Bodhisattva-Gesang · Endlosschleife ∞',
    heart_sutra: 'Herz-Sutra (klassischer Gesang · Mokugyo anpassbar ∞)',
    dabei_zhou: 'Mantra des Großen Mitgefühls (84 Verse · Mokugyo ∞)',
    qingjing_jing: 'Qingjing-Jing (daoistischer Klassiker · Mokugyo ∞)',
    amitabha_sutra: 'Amitābha-Sutra (klassischer Gesang · Mokugyo anpassbar ∞)',
    pumenpin: 'Guanyin Pumenpin (Lotus-Sutra Kap. 25 · Mokugyo ∞)',
    ear_organ_sutra: 'Śūraṅgama Hör-Erwachen · ideal für Kopfhörer-Meditation ∞',
    puxian_xingyuan: 'Zehn Große Gelübde Samantabhadras (Avataṃsaka · Loop ∞)',
    xinxin_ming: 'Vertrauen im Geist (3. Zen-Patriarch Sengcan · Mokugyo ∞)',
    zhengdao_ge: 'Lied des Erwachens (Meister Yongjia · Zen-Loop ∞)',
    xinyin_miaojing: 'Geistes-Siegel-Sutra (Daoistischer Kanon · Sanbao ∞)',
    yinfu_jing: 'Gelber-Kaiser-Yinfu-Jing (Einklang mit der Natur ∞)',
    taishang_ganying: 'Traktat über Resonanz & Wirkung (Daoismus-Klassiker ∞)',
    cantongqi_classic: 'Cantongqi (Siegel der Dreiheit · klassischer Gesang ∞)',
    zhuangzi_xiaoyaoyou: 'Zhuangzi: Sorgenfreies Wandern (Inneres Kap. 1 ∞)',
    daode_jing: 'Daodejing 81 Kap. (klassischer Gesang · Mokugyo ∞)',
    diamond_sutra: 'Diamant-Sutra 32 Abschn. (klassischer Gesang · Mokugyo ∞)',
  },
  pt: {
    none: 'Apenas silêncio ou sons naturais de fundo',
    all_mix: '18 clássicos budistas e taoístas em loop aleatório · mokugyo ∞',
    amitabha_chant: 'Canto Namo Amitābha de atenção plena · mokugyo ajustável ∞',
    guanyin_chant: 'Canto de Guanyin Bodhisattva · repetição contínua ∞',
    heart_sutra: 'Sutra do Coração (canto clássico · mokugyo ajustável ∞)',
    dabei_zhou: 'Mantra da Grande Compaixão (84 versos · mokugyo ∞)',
    qingjing_jing: 'Qingjing Jing (clássico taoísta · mokugyo ajustável ∞)',
    amitabha_sutra: 'Sutra de Amitābha (canto clássico · mokugyo ajustável ∞)',
    pumenpin: 'Guanyin Pumenpin (Sutra do Lótus Cap. 25 · mokugyo ∞)',
    ear_organ_sutra: 'Capítulo Auditivo do Śūraṅgama · ideal com fones ∞',
    puxian_xingyuan: 'Dez Grandes Votos de Samantabhadra (verso · loop ∞)',
    xinxin_ming: 'Fé na Mente (3º Patriarca Zen Sengcan · mokugyo ∞)',
    zhengdao_ge: 'Canto do Despertar (Mestre Yongjia · loop Zen ∞)',
    xinyin_miaojing: 'Sutra do Selo da Mente (Cânone Taoísta · Três Tesouros ∞)',
    yinfu_jing: 'Yinfu Jing do Imperador Amarelo (harmonia com o Céu ∞)',
    taishang_ganying: 'Tratado sobre Resposta e Retribuição (clássico taoísta ∞)',
    cantongqi_classic: 'Cantongqi (União dos Três · canto clássico ∞)',
    zhuangzi_xiaoyaoyou: 'Zhuangzi: Voo Despreocupado (Cap. Interior 1 ∞)',
    daode_jing: 'Dao De Jing 81 Cap. (canto clássico · mokugyo ∞)',
    diamond_sutra: 'Sutra do Diamante 32 Seç. (canto clássico · mokugyo ∞)',
  },
  it: {
    none: 'Solo silenzio o suoni naturali ambientali',
    all_mix: '18 classici buddisti e taoisti in ciclo casuale · mokugyo ∞',
    amitabha_chant: 'Canto Namo Amitābha di presenza mentale · mokugyo regolabile ∞',
    guanyin_chant: 'Invocazione a Guanyin Bodhisattva · ciclo continuo ∞',
    heart_sutra: 'Sutra del Cuore (canto classico · mokugyo regolabile ∞)',
    dabei_zhou: 'Mantra della Grande Compassione (84 versi · mokugyo ∞)',
    qingjing_jing: 'Qingjing Jing (classico taoista · mokugyo regolabile ∞)',
    amitabha_sutra: 'Sutra di Amitābha (canto classico · mokugyo regolabile ∞)',
    pumenpin: 'Guanyin Pumenpin (Sutra del Loto Cap. 25 · mokugyo ∞)',
    ear_organ_sutra: 'Capitolo dell’Ascolto (Śūraṅgama) · ideale in cuffia ∞',
    puxian_xingyuan: 'Dieci Grandi Voti di Samantabhadra (verso · ciclo ∞)',
    xinxin_ming: 'Fede nella Mente (3º Patriarca Zen Sengcan · mokugyo ∞)',
    zhengdao_ge: 'Canto del Risveglio (Maestro Yongjia · ciclo Zen ∞)',
    xinyin_miaojing: 'Sutra del Sigillo Mentale (Canone Taoista · Tre Tesori ∞)',
    yinfu_jing: 'Yinfu Jing dell’Imperatore Giallo (armonia col Cielo ∞)',
    taishang_ganying: 'Trattato su Risposta e Retribuzione (classico taoista ∞)',
    cantongqi_classic: 'Cantongqi (Sigillo dell’Unità dei Tre · canto classico ∞)',
    zhuangzi_xiaoyaoyou: 'Zhuangzi: Vagabondaggio Libero (Cap. Interno 1 ∞)',
    daode_jing: 'Dao De Jing 81 Cap. (canto classico · mokugyo ∞)',
    diamond_sutra: 'Sutra del Diamante 32 Sez. (canto classico · mokugyo ∞)',
  },
  ru: {
    none: 'Только тишина или спокойные звуки природы',
    all_mix: 'Все 18 буддийских и даосских текстов в цикле · мокугё ∞',
    amitabha_chant: 'Непрерывное воспевание Намо Амитабха · мокугё ∞',
    guanyin_chant: 'Воспевание Бодхисаттвы Гуаньинь · бесконечный цикл ∞',
    heart_sutra: 'Сутра Сердца (классическое чтение · мокугё ∞)',
    dabei_zhou: 'Мантра Великого Сострадания (84 строки · мокугё ∞)',
    qingjing_jing: 'Сутра Цинцзин (даосский канон · настройка мокугё ∞)',
    amitabha_sutra: 'Сутра Амитабхи (классическое чтение · мокугё ∞)',
    pumenpin: 'Глава Пуминьпинь (Лотосовая Сутра, гл. 25 · мокугё ∞)',
    ear_organ_sutra: 'Глава о Слухе (Шурангама) · идеально для наушников ∞',
    puxian_xingyuan: 'Десять великих обетов Самантабхадры (цикл сутры ∞)',
    xinxin_ming: 'Вера в Сознание (3-й патриарх Дзен Сэнцань · мокугё ∞)',
    zhengdao_ge: 'Песнь Просветления (мастер Юнцзя · цикл Дзен ∞)',
    xinyin_miaojing: 'Сутра Печати Ума (даосский канон · Три Сокровища ∞)',
    yinfu_jing: 'Иньфуцзин Жёлтого Императора (гармония с Небом ∞)',
    taishang_ganying: 'Трактат об Отклике и Воздаянии (даосская добродетель ∞)',
    cantongqi_classic: 'Цаньтунци (Единство Трёх · классическое чтение ∞)',
    zhuangzi_xiaoyaoyou: 'Чжуан-цзы: Свободное странствие (Внутр. гл. 1 ∞)',
    daode_jing: 'Дао Дэ Цзин, 81 гл. (классическое чтение · мокугё ∞)',
    diamond_sutra: 'Алмазная Сутра, 32 разд. (классическое чтение · мокугё ∞)',
  },
  ar: {
    none: 'صمت تام أو أصوات الطبيعة الهادئة فقط',
    all_mix: 'مزج عشوائي لا نهائي للـ18 نصاً بوذياً وطاوياً · إيقاع الموكوغيو ∞',
    amitabha_chant: 'ترتيل نامو أميتابها لتركيز الذهن · موكوغيو قابل للضبط ∞',
    guanyin_chant: 'ترتيل بوديساتفا غوانين · تكرار لا نهائي هادئ ∞',
    heart_sutra: 'سوترا القلب (ترتيل كلاسيكي · إيقاع الموكوغيو ∞)',
    dabei_zhou: 'مانترا الرحمة العظمى (84 بيتاً · موكوغيو ∞)',
    qingjing_jing: 'كلاسيكية الصفاء النقي الطاوية · إيقاع الموكوغيو ∞',
    amitabha_sutra: 'سوترا أميتابها (ترتيل كلاسيكي · موكوغيو قابل للضبط ∞)',
    pumenpin: 'باب بوابة الرحمة (سوترا اللوتس فصل 25 · موكوغيو ∞)',
    ear_organ_sutra: 'فصل السمع الداخلي (شورانغاما) · مثالي للتأمل بالسماعات ∞',
    puxian_xingyuan: 'النذور العشرة العظمى لسامانتابهادرا · حلقة شعرية ∞',
    xinxin_ming: 'الإيمان بالعقل (البطريرك الثالث سينغتسان · موكوغيو ∞)',
    zhengdao_ge: 'أنشودة اليقظة (الأستاذ يونغجيا · حلقة زن ∞)',
    xinyin_miaojing: 'سوترا ختم الصفاء الذهني (الكنوز الثلاثة الطاوية ∞)',
    yinfu_jing: 'ينفو جينغ للإمبراطور الأصفر (التناغم مع السماء والطبيعة ∞)',
    taishang_ganying: 'رسالة الاستجابة والجزاء (كلاسيكية الفضيلة الطاوية ∞)',
    cantongqi_classic: 'تسانتونغتشي (اتحاد الثلاثة · ترتيل كلاسيكي ∞)',
    zhuangzi_xiaoyaoyou: 'تشوانغتسي: التجوال الحر (الفصل الداخلي الأول ∞)',
    daode_jing: 'داو دي جينغ 81 فصلاً (ترتيل كلاسيكي · موكوغيو ∞)',
    diamond_sutra: 'سوترا الماس 32 قسماً (ترتيل كلاسيكي · موكوغيو ∞)',
  },
  hi: {
    none: 'केवल मौन या शांत प्राकृतिक ध्वनियाँ',
    all_mix: 'सभी 18 बौद्ध व ताओ ग्रंथों का अनंत शफ़ल · मोकुग्यो ताल ∞',
    amitabha_chant: 'एकाग्र नमो अमिताभ जप · समायोज्य मोकुग्यो ∞',
    guanyin_chant: 'अवलोकितेश्वर (ग्वानयिन) करुणा मंत्र · अनंत आवृत्ति ∞',
    heart_sutra: 'हृदय सूत्र (शास्त्रीय पाठ · समायोज्य मोकुग्यो ∞)',
    dabei_zhou: 'महाकरुणा धारणी (84 पद · मोकुग्यो ताल ∞)',
    qingjing_jing: 'छिंगजिंग चिंग (ताओ शास्त्रीय पाठ · मोकुग्यो ∞)',
    amitabha_sutra: 'अमिताभ सूत्र (शास्त्रीय पाठ · समायोज्य मोकुग्यो ∞)',
    pumenpin: 'ग्वानयिन पुमेनपिन (सद्धर्मपुंडरीक अ. 25 · मोकुग्यो ∞)',
    ear_organ_sutra: 'शूरंगम श्रवण-बोध अध्याय · हेडफ़ोन ध्यान हेतु श्रेष्ठ ∞',
    puxian_xingyuan: 'समंतभद्र के दस महाप्रणिधान (अवतंसक छंद ∞)',
    xinxin_ming: 'मन में आस्था (तृतीय ज़ेन आचार्य सेंगत्सान · मोकुग्यो ∞)',
    zhengdao_ge: 'बोधगान (आचार्य योंगजिया शुआनजुए · ज़ेन पाठ ∞)',
    xinyin_miaojing: 'मनोमुद्रा सूत्र (ताओ त्रि-रत्न सार · प्राण व मन ∞)',
    yinfu_jing: 'पीत सम्राट यिन्फू चिंग (प्रकृति से सामंजस्य ∞)',
    taishang_ganying: 'ताइशांग गानयिंग (ताओ सद्गुण शास्त्रीय ग्रंथ ∞)',
    cantongqi_classic: 'त्सांतोंगछी (त्रि-ऐक्य मुद्रिका · शास्त्रीय पाठ ∞)',
    zhuangzi_xiaoyaoyou: 'च्वांगत्ज़ू: मुक्त विहार (अध्याय 1 शास्त्रीय पाठ ∞)',
    daode_jing: 'ताओ ते चिंग 81 अध्याय (शास्त्रीय पाठ · मोकुग्यो ∞)',
    diamond_sutra: 'वज्रच्छेदिका सूत्र 32 खंड (शास्त्रीय पाठ · मोकुग्यो ∞)',
  },
  th: {
    none: 'ความเงียบหรือเสียงธรรมชาติบำบัดเท่านั้น',
    all_mix: 'สุ่มครบ 18 คัมภีร์พุทธ-เต๋าไม่รู้จบ · ปรับจังหวะบักฮื้อ ∞',
    amitabha_chant: 'ภาวนา นะโม อมิตาภะ จิตตั้งมั่นหนึ่งเดียว · ปรับบักฮื้อ ∞',
    guanyin_chant: 'บทสวดพระโพธิสัตว์กวนอิม · วนซ้ำต่อเนื่องไม่รู้จบ ∞',
    heart_sutra: 'ปรัชญาปารมิตาหฤทัยสูตร (สวดดั้งเดิม · ปรับบักฮื้อ ∞)',
    dabei_zhou: 'มหากรุณาธารณี 84 บทเต็ม (ปรับจังหวะบักฮื้อ ∞)',
    qingjing_jing: 'คัมภีร์ชิงจิ้ง (เต๋าดั้งเดิม · ปรับจังหวะบักฮื้อ ∞)',
    amitabha_sutra: 'อมิตาภสูตร (สวดดั้งเดิม · ปรับจังหวะบักฮื้อ ∞)',
    pumenpin: 'ผู่เหมินผิ่น (สัทธรรมปุณฑริกสูตร บท 25 · ปรับบักฮื้อ ∞)',
    ear_organ_sutra: 'บทโสตอินทรีย์ (ศูรังคมะ) · เหมาะทำสมาธิผ่านหูฟัง ∞',
    puxian_xingyuan: 'มหาปณิธาน 10 ประการพระสมันตภัทร · สวดวนซ้ำ ∞',
    xinxin_ming: 'ซิ่นซินหมิง (ศรัทธาแห่งจิต สังฆปริณายกเซนองค์ที่ 3 ∞)',
    zhengdao_ge: 'บทเพลงแห่งการรู้แจ้ง (อาจารย์หย่งเจีย · วนซ้ำเซน ∞)',
    xinyin_miaojing: 'คัมภีร์ประทับจิต (คัมภีร์เต๋า ไตรลักษณ์จิง-ชี่-เสิน ∞)',
    yinfu_jing: 'คัมภีร์อินฝูจิง (ประสานสวรรค์และธรรมชาติ ∞)',
    taishang_ganying: 'ไท่ซ่างกั่นอิ้งเพียน (คัมภีร์เต๋าแห่งคุณธรรม ∞)',
    cantongqi_classic: 'ช่านถงชี่ (เอกภาพแห่งไตรภาค · บทสวดดั้งเดิม ∞)',
    zhuangzi_xiaoyaoyou: 'จวงจื่อ: ท่องเที่ยวอิสระ (บทในที่ 1 · วนซ้ำ ∞)',
    daode_jing: 'เต๋าเต๋อจิง 81 บท (สวดดั้งเดิม · ปรับจังหวะบักฮื้อ ∞)',
    diamond_sutra: 'วัชรปรัชญาปารมิตาสูตร 32 กัณฑ์ (ปรับบักฮื้อ ∞)',
  },
  vi: {
    none: 'Chỉ giữ tĩnh lặng hoặc âm thanh thiên nhiên',
    all_mix: 'Phát ngẫu nhiên 18 kinh điển Phật - Đạo vô tận · chỉnh mõ ∞',
    amitabha_chant: 'Niệm lục tự Nam Mô A Di Đà Phật · chỉnh nhịp mõ ∞',
    guanyin_chant: 'Niệm danh hiệu Quán Thế Âm Bồ Tát · lặp vô tận ∞',
    heart_sutra: 'Bát Nhã Tâm Kinh (tụng truyền thống · chỉnh nhịp mõ ∞)',
    dabei_zhou: 'Chú Đại Bi 84 câu trọn vẹn (chỉnh nhịp mõ ∞)',
    qingjing_jing: 'Thường Thanh Tĩnh Kinh (Đạo gia · chỉnh nhịp mõ ∞)',
    amitabha_sutra: 'Kinh A Di Đà (tụng truyền thống · chỉnh nhịp mõ ∞)',
    pumenpin: 'Phẩm Phổ Môn Quán Thế Âm (Kinh Pháp Hoa ch.25 · mõ ∞)',
    ear_organ_sutra: 'Nhĩ Căn Viên Thông (Kinh Lăng Nghiêm) · hợp đeo tai nghe ∞',
    puxian_xingyuan: 'Mười Đại Nguyện Phổ Hiền (Kinh Hoa Nghiêm · lặp vô tận ∞)',
    xinxin_ming: 'Tín Tâm Minh (Thiền sư Tăng Xán · chỉnh nhịp mõ ∞)',
    zhengdao_ge: 'Chứng Đạo Ca (Thiền sư Huyền Giác · vòng lặp Thiền ∞)',
    xinyin_miaojing: 'Ngọc Hoàng Tâm Ấn Diệu Kinh (Đạo tạng · Tinh Khí Thần ∞)',
    yinfu_jing: 'Hoàng Đế Âm Phù Kinh (thuận đạo trời và tự nhiên ∞)',
    taishang_ganying: 'Thái Thượng Cảm Ứng Thiên (kinh tu tâm tích đức ∞)',
    cantongqi_classic: 'Chu Dịch Tham Đồng Khế (tụng cổ văn đan đạo · lặp ∞)',
    zhuangzi_xiaoyaoyou: 'Trang Tử: Tiêu Dao Du (Nội thiên 1 · tụng lặp ∞)',
    daode_jing: 'Đạo Đức Kinh 81 chương (tụng cổ điển · chỉnh nhịp mõ ∞)',
    diamond_sutra: 'Kinh Kim Cang 32 phân (tụng cổ điển · chỉnh nhịp mõ ∞)',
  },
  id: {
    none: 'Hanya keheningan atau suara alam ambient',
    all_mix: 'Acak tanpa henti semua 18 klasik Buddhis & Taois · mokugyo ∞',
    amitabha_chant: 'Pelafalan Namo Amitābha satu-pikiran · mokugyo dapat diatur ∞',
    guanyin_chant: 'Pelafalan Bodhisattva Guanyin · putaran tanpa henti ∞',
    heart_sutra: 'Sutra Hati (pelafalan klasik · mokugyo dapat diatur ∞)',
    dabei_zhou: 'Mantra Welas Asih Agung (84 baris · mokugyo ∞)',
    qingjing_jing: 'Sutra Qingjing (klasik Taois · mokugyo dapat diatur ∞)',
    amitabha_sutra: 'Sutra Amitābha (pelafalan klasik · mokugyo dapat diatur ∞)',
    pumenpin: 'Guanyin Pumenpin (Sutra Teratai Bab 25 · mokugyo ∞)',
    ear_organ_sutra: 'Bab Kesadaran Pendengaran Śūraṅgama · ideal pakai headphone ∞',
    puxian_xingyuan: 'Sepuluh Ikrar Agung Samantabhadra (bait Avataṃsaka · ∞)',
    xinxin_ming: 'Keyakinan Batin (Patriark Zen ke-3 Sengcan · mokugyo ∞)',
    zhengdao_ge: 'Kidung Pencerahan (Guru Yongjia · putaran Zen ∞)',
    xinyin_miaojing: 'Sutra Segel Batin Kaisar Giok (Kanon Taois · Tiga Harta ∞)',
    yinfu_jing: 'Yinfu Jing Kaisar Kuning (selaras dengan Langit & Alam ∞)',
    taishang_ganying: 'Risalah Respons & Pembalasan (klasik kebajikan Taois ∞)',
    cantongqi_classic: 'Cantongqi (Segel Kesatuan Tiga · pelafalan klasik ∞)',
    zhuangzi_xiaoyaoyou: 'Zhuangzi: Terbang Bebas (Bab Dalam 1 · putaran ∞)',
    daode_jing: 'Dao De Jing 81 Bab (pelafalan klasik · mokugyo ∞)',
    diamond_sutra: 'Sutra Intan 32 Bag. (pelafalan klasik · mokugyo ∞)',
  },
};

export function getScriptureSubtitle(
  item: MeditationScriptureOption,
  language: Language
): string {
  const lang = resolveScriptureLanguage(language);
  if (isTraditionalChineseLanguage(lang)) return item.subtitleZhHant;
  if (isChineseLanguage(lang)) return item.subtitleZh;
  if (isSpanishLanguage(lang)) return item.subtitleEs;
  const i18nKey = resolveExtendedScriptureI18nKey(language);
  const localizedMap = Object.prototype.hasOwnProperty.call(SCRIPTURE_SUBTITLE_I18N, i18nKey)
    ? SCRIPTURE_SUBTITLE_I18N[i18nKey]
    : undefined;
  return localizedMap?.[item.id] ?? item.subtitleEn;
}

export function getScriptureUiStrings(language: Language): ScriptureUiStrings {
  const lang = resolveScriptureLanguage(language);
  return SCRIPTURE_UI_MAP[lang];
}

export function isValidMokugyoTempoId(value: unknown): value is MokugyoTempoId {
  return (
    typeof value === 'string' &&
    MOKUGYO_TEMPO_OPTIONS.some((item) => item.id === value)
  );
}

export function getMokugyoTempoMeta(id: MokugyoTempoId): MokugyoTempoOption {
  return MOKUGYO_TEMPO_OPTIONS.find((item) => item.id === id) || MOKUGYO_TEMPO_OPTIONS[3];
}

const MOKUGYO_TEMPO_I18N: Record<string, Record<MokugyoTempoId, string>> = {
  ja: { off: 'オフ', slow: '50 ゆっくり', medium: '75 穏やか', normal: '100 標準', brisk: '125 軽快', fast: '150 速め' },
  ko: { off: '끄기', slow: '50 느리게', medium: '75 부드럽게', normal: '100 표준', brisk: '125 경쾌', fast: '150 빠르게' },
  fr: { off: 'Arrêt', slow: '50 Lent', medium: '75 Doux', normal: '100 Std', brisk: '125 Vif', fast: '150 Rapide' },
  de: { off: 'Aus', slow: '50 Langsam', medium: '75 Sanft', normal: '100 Standard', brisk: '125 Flott', fast: '150 Schnell' },
  pt: { off: 'Desl.', slow: '50 Lento', medium: '75 Suave', normal: '100 Padrão', brisk: '125 Ágil', fast: '150 Rápido' },
  it: { off: 'Spento', slow: '50 Lento', medium: '75 Mite', normal: '100 Std', brisk: '125 Vivace', fast: '150 Rapido' },
  ru: { off: 'Выкл', slow: '50 Медл.', medium: '75 Мягко', normal: '100 Станд.', brisk: '125 Бодро', fast: '150 Быстро' },
  ar: { off: 'إيقاف', slow: '50 بطيء', medium: '75 هادئ', normal: '100 قياسي', brisk: '125 نشيط', fast: '150 سريع' },
  hi: { off: 'बंद', slow: '50 धीमा', medium: '75 सौम्य', normal: '100 मानक', brisk: '125 स्फूर्त', fast: '150 तेज़' },
  th: { off: 'ปิด', slow: '50 ช้า', medium: '75 นุ่มนวล', normal: '100 มาตรฐาน', brisk: '125 กระฉับ', fast: '150 เร็ว' },
  vi: { off: 'Tắt', slow: '50 Chậm', medium: '75 Dịu', normal: '100 Chuẩn', brisk: '125 Nhanh vừa', fast: '150 Nhanh' },
  id: { off: 'Mati', slow: '50 Lambat', medium: '75 Lembut', normal: '100 Standar', brisk: '125 Sigap', fast: '150 Cepat' },
};

export function getMokugyoTempoLabel(
  item: MokugyoTempoOption,
  language: Language
): string {
  const lang = resolveScriptureLanguage(language);
  if (isTraditionalChineseLanguage(lang)) return item.labelZhHant;
  if (isChineseLanguage(lang)) return item.labelZh;
  if (isSpanishLanguage(lang)) return item.labelEs;
  const i18nKey = resolveExtendedScriptureI18nKey(language);
  const localizedMap = Object.prototype.hasOwnProperty.call(MOKUGYO_TEMPO_I18N, i18nKey)
    ? MOKUGYO_TEMPO_I18N[i18nKey]
    : undefined;
  return localizedMap?.[item.id] ?? item.labelEn;
}

/**
 * Builds a shuffled queue of all 6 scripture tracks and ensures the first track
 * does not repeat the previous cycle's final track back-to-back.
 */
export function buildShuffledScriptureQueue(
  lastTrack?: ScriptureTrackId,
  rng: () => number = Math.random
): ScriptureTrackId[] {
  const safeRng = typeof rng === 'function' ? rng : Math.random;
  const queue: ScriptureTrackId[] = [...ALL_SCRIPTURE_TRACK_IDS];
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const rawRand = safeRng();
    const clampedRand = Number.isFinite(rawRand) ? Math.min(0.999999999, Math.max(0, rawRand)) : 0;
    const j = Math.floor(clampedRand * (i + 1));
    const tmp = queue[i];
    queue[i] = queue[j];
    queue[j] = tmp;
  }
  if (lastTrack && queue.length > 1 && queue[0] === lastTrack) {
    const first = queue[0];
    queue[0] = queue[1];
    queue[1] = first;
  }
  return queue;
}

export function isValidScriptureId(value: unknown): value is ScriptureId {
  return (
    typeof value === 'string' &&
    MEDITATION_SCRIPTURES.some((item) => item.id === value)
  );
}

export function getScriptureMeta(id: ScriptureId): MeditationScriptureOption {
  return MEDITATION_SCRIPTURES.find((item) => item.id === id) || MEDITATION_SCRIPTURES[0];
}

export function isValidScripturePlaybackRate(value: unknown): value is ScripturePlaybackRate {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    SCRIPTURE_PLAYBACK_RATES.some((r) => Math.abs(r - value) < 0.01)
  );
}

export function formatScriptureRateLabel(rate: ScripturePlaybackRate): string {
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 1;
  return safeRate === 1 ? '1.0x' : `${safeRate}x`;
}

export function isValidScriptureSleepTimerId(value: unknown): value is ScriptureSleepTimerId {
  return (
    typeof value === 'string' &&
    SCRIPTURE_SLEEP_TIMER_OPTIONS.some((item) => item.id === value)
  );
}

export function getScriptureSleepTimerDurationMs(id: ScriptureSleepTimerId): number | null {
  return SCRIPTURE_SLEEP_TIMER_OPTIONS.find((item) => item.id === id)?.durationMs ?? null;
}

const SLEEP_TIMER_I18N: Record<string, Record<ScriptureSleepTimerId, string>> = {
  ja: { off: 'オフ', end_of_pass: '1周で終了', '15m': '15分', '30m': '30分', '45m': '45分', '60m': '60分' },
  ko: { off: '끄기', end_of_pass: '1회 후 종료', '15m': '15분', '30m': '30분', '45m': '45분', '60m': '60분' },
  fr: { off: 'Arrêt', end_of_pass: '1 cycle', '15m': '15 min', '30m': '30 min', '45m': '45 min', '60m': '60 min' },
  de: { off: 'Aus', end_of_pass: '1 Durchgang', '15m': '15 Min', '30m': '30 Min', '45m': '45 Min', '60m': '60 Min' },
  pt: { off: 'Desl.', end_of_pass: '1 ciclo', '15m': '15 min', '30m': '30 min', '45m': '45 min', '60m': '60 min' },
  it: { off: 'Spento', end_of_pass: '1 ciclo', '15m': '15 min', '30m': '30 min', '45m': '45 min', '60m': '60 min' },
  ru: { off: 'Выкл', end_of_pass: '1 повтор', '15m': '15 мин', '30m': '30 мин', '45m': '45 мин', '60m': '60 мин' },
  ar: { off: 'إيقاف', end_of_pass: 'دورة واحدة', '15m': '15 د', '30m': '30 د', '45m': '45 د', '60m': '60 د' },
  hi: { off: 'बंद', end_of_pass: '1 पाठ', '15m': '15 मि', '30m': '30 मि', '45m': '45 मि', '60m': '60 मि' },
  th: { off: 'ปิด', end_of_pass: 'จบ 1 รอบ', '15m': '15 น.', '30m': '30 น.', '45m': '45 น.', '60m': '60 น.' },
  vi: { off: 'Tắt', end_of_pass: 'Hết 1 lượt', '15m': '15 phút', '30m': '30 phút', '45m': '45 phút', '60m': '60 phút' },
  id: { off: 'Mati', end_of_pass: '1 putaran', '15m': '15 mnt', '30m': '30 mnt', '45m': '45 mnt', '60m': '60 mnt' },
};

export function getScriptureSleepTimerLabel(
  id: ScriptureSleepTimerId,
  language: Language
): string {
  const item =
    SCRIPTURE_SLEEP_TIMER_OPTIONS.find((opt) => opt.id === id) || SCRIPTURE_SLEEP_TIMER_OPTIONS[0];
  const lang = resolveScriptureLanguage(language);
  if (isTraditionalChineseLanguage(lang)) return item.labelZhHant;
  if (isChineseLanguage(lang)) return item.labelZh;
  if (isSpanishLanguage(lang)) return item.labelEs;
  const i18nKey = resolveExtendedScriptureI18nKey(language);
  const localizedMap = Object.prototype.hasOwnProperty.call(SLEEP_TIMER_I18N, i18nKey)
    ? SLEEP_TIMER_I18N[i18nKey]
    : undefined;
  return localizedMap?.[item.id] ?? item.labelEn;
}

export function formatSleepCountdown(remainingMs: number): string {
  const safeMs = Number.isFinite(remainingMs) ? remainingMs : 0;
  const totalSec = Math.max(0, Math.ceil(safeMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Steps cleanly to the next or previous classic across all 18 Buddhist & Daoist tracks,
 * wrapping at both ends of `ALL_SCRIPTURE_TRACK_IDS`.
 */
export function stepScriptureTrack(
  current: ScriptureId,
  direction: 'next' | 'previous',
  activeMixTrack?: ScriptureTrackId | null
): ScriptureTrackId {
  const baseTrack: ScriptureTrackId =
    current === 'all_mix'
      ? activeMixTrack || ALL_SCRIPTURE_TRACK_IDS[0]
      : current === 'none'
      ? ALL_SCRIPTURE_TRACK_IDS[0]
      : current;
  const idx = ALL_SCRIPTURE_TRACK_IDS.indexOf(baseTrack);
  const safeIdx = idx >= 0 ? idx : 0;
  const delta = direction === 'next' ? 1 : -1;
  const nextIdx =
    (safeIdx + delta + ALL_SCRIPTURE_TRACK_IDS.length) % ALL_SCRIPTURE_TRACK_IDS.length;
  return ALL_SCRIPTURE_TRACK_IDS[nextIdx];
}
