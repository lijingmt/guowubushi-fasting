import type { Language } from '../i18n/translations';

export type ScriptureId =
  | 'none'
  | 'heart_sutra'
  | 'qingjing_jing'
  | 'amitabha_sutra'
  | 'pumenpin'
  | 'daode_jing'
  | 'diamond_sutra';

export const DEFAULT_SCRIPTURE_ID: ScriptureId = 'none';
export const SCRIPTURE_VOLUME_STEPS = [0.3, 0.45, 0.65, 0.85] as const;
export const DEFAULT_SCRIPTURE_VOLUME = 0.45;

export interface MeditationScriptureOption {
  id: ScriptureId;
  titleZh: string;
  titleZhHant: string;
  shortZh: string;
  shortZhHant: string;
  subtitleZh: string;
  subtitleZhHant: string;
  assetFile: string | null;
}

export const MEDITATION_SCRIPTURES: readonly MeditationScriptureOption[] = [
  {
    id: 'none',
    titleZh: '不开启读经（默认）',
    titleZhHant: '不開啟讀經（預設）',
    shortZh: '无',
    shortZhHant: '無',
    subtitleZh: '保持安静或仅播放环境白噪音',
    subtitleZhHant: '保持安靜或僅播放環境白噪音',
    assetFile: null,
  },
  {
    id: 'heart_sutra',
    titleZh: '《般若波罗蜜多心经》',
    titleZhHant: '《般若波羅蜜多心經》',
    shortZh: '心经',
    shortZhHant: '心經',
    subtitleZh: '玄奘译 268 字全文 · 轻声木鱼 50 拍伴行',
    subtitleZhHant: '玄奘譯 268 字全文 · 輕聲木魚 50 拍伴行',
    assetFile: 'heart_sutra.mp3',
  },
  {
    id: 'qingjing_jing',
    titleZh: '《太上老君说常清静经》',
    titleZhHant: '《太上老君說常清靜經》',
    shortZh: '清静经',
    shortZhHant: '清靜經',
    subtitleZh: '正统道藏全文 · 澄心遣欲 · 轻木鱼伴奏',
    subtitleZhHant: '正統道藏全文 · 澄心遣欲 · 輕木魚伴奏',
    assetFile: 'qingjing_jing.mp3',
  },
  {
    id: 'amitabha_sutra',
    titleZh: '《佛说阿弥陀经》',
    titleZhHant: '《佛說阿彌陀經》',
    shortZh: '阿弥陀经',
    shortZhHant: '阿彌陀經',
    subtitleZh: '鸠摩罗什译全文 · 安详净念 · 轻木鱼节拍',
    subtitleZhHant: '鳩摩羅什譯全文 · 安詳淨念 · 輕木魚節拍',
    assetFile: 'amitabha_sutra.mp3',
  },
  {
    id: 'pumenpin',
    titleZh: '《观世音菩萨普门品》',
    titleZhHant: '《觀世音菩薩普門品》',
    shortZh: '普门品',
    shortZhHant: '普門品',
    subtitleZh: '法华经第二十五品全文 · 慈悲轻木鱼伴行',
    subtitleZhHant: '法華經第二十五品全文 · 慈悲輕木魚伴行',
    assetFile: 'pumenpin.mp3',
  },
  {
    id: 'daode_jing',
    titleZh: '《道德经》八十一章全文',
    titleZhHant: '《道德經》八十一章全文',
    shortZh: '道德经',
    shortZhHant: '道德經',
    subtitleZh: '先秦五千言全文 · 沉静轻木鱼节拍循环',
    subtitleZhHant: '先秦五千言全文 · 沉靜輕木魚節拍循環',
    assetFile: 'daode_jing.mp3',
  },
  {
    id: 'diamond_sutra',
    titleZh: '《金刚般若波罗蜜经》全文',
    titleZhHant: '《金剛般若波羅蜜經》全文',
    shortZh: '金刚经',
    shortZhHant: '金剛經',
    subtitleZh: '鸠摩罗什译三十二分全文 · 轻声木鱼伴行',
    subtitleZhHant: '鳩摩羅什譯三十二分全文 · 輕聲木魚伴行',
    assetFile: 'diamond_sutra.mp3',
  },
];

/**
 * Scripture chanting tracks contain Classical Chinese vocal narration with soft
 * wooden-fish rhythm and are currently enabled exclusively for Chinese UI locales.
 */
export function isScriptureChantingAvailableForLanguage(language: Language): boolean {
  return language === 'zh' || language === 'zh-Hant';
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
