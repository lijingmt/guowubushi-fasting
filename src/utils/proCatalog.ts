import type { PosterStyleId, ThemeSkinId } from '../types';

export type SubscriptionTier = 'free' | 'lite' | 'pro';
export type PaidTier = 'lite' | 'pro';

export const LITE_MONTHLY_ID = 'com.guowu.fasting.lite.monthly';
export const LITE_YEARLY_ID = 'com.guowu.fasting.lite.yearly';
export const PRO_MONTHLY_ID = 'com.guowu.fasting.pro.monthly';
export const PRO_YEARLY_ID = 'com.guowu.fasting.pro.yearly';

export const LITE_SUBSCRIPTION_IDS = [LITE_YEARLY_ID, LITE_MONTHLY_ID] as const;
export const PRO_SUBSCRIPTION_IDS = [PRO_YEARLY_ID, PRO_MONTHLY_ID] as const;
export const ALL_SUBSCRIPTION_IDS = [
  ...PRO_SUBSCRIPTION_IDS,
  ...LITE_SUBSCRIPTION_IDS,
] as const;

export const TEA_TIP_6_ID = 'com.guowu.fasting.tip.tea6';
export const TEA_TIP_18_ID = 'com.guowu.fasting.tip.tea18';
export const TEA_TIP_68_ID = 'com.guowu.fasting.tip.tea68';

export const TEA_TIP_IDS = [TEA_TIP_6_ID, TEA_TIP_18_ID, TEA_TIP_68_ID] as const;

export const ALL_IAP_PRODUCT_IDS = [
  ...ALL_SUBSCRIPTION_IDS,
  ...TEA_TIP_IDS,
] as const;

export const APPLE_EULA_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
export const PRIVACY_POLICY_URL = 'https://github.com/lijingmt/guowubushi-fasting/blob/main/PRIVACY_POLICY.md';
export const APPLE_MANAGE_SUBS_URL = 'https://apps.apple.com/account/subscriptions';
export const GOOGLE_PLAY_MANAGE_SUBS_URL = 'https://play.google.com/store/account/subscriptions?package=com.guowu.fasting';

export function resolveBillingEnabledFromChannel(
  platform: string,
  nativeChannelEnabled: boolean
): boolean {
  if (platform === 'ios') return true;
  if (platform === 'android') return Boolean(nativeChannelEnabled);
  return false;
}

export interface ProductCatalogFallback {
  id: string;
  tier?: PaidTier;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  descZh: string;
  descEn: string;
  descEs: string;
  fallbackPriceZh: string;
  fallbackPriceEn: string;
  periodLabelZh?: string;
  periodLabelEn?: string;
  periodLabelEs?: string;
  icon: string;
  badgeZh?: string;
  badgeEn?: string;
  badgeEs?: string;
}

export const LITE_PRODUCT_FALLBACKS: Record<string, ProductCatalogFallback> = {
  [LITE_YEARLY_ID]: {
    id: LITE_YEARLY_ID,
    tier: 'lite',
    titleZh: '雅致清修 年卡',
    titleEn: 'NoonFast Lite Yearly',
    titleEs: 'NoonFast Lite Anual',
    descZh: '年度雅致：解锁全部东方皮肤、节气日签与双轨混音。',
    descEn: 'Yearly themes, Zen posters & dual ambient mixer.',
    descEs: 'Temas, pósters Zen y mezclador dual por un año.',
    fallbackPriceZh: '¥198',
    fallbackPriceEn: '$29.99',
    periodLabelZh: '1 年 · 省 50%',
    periodLabelEn: '1 Year · Save 50%',
    periodLabelEs: '1 Año · -50%',
    icon: '🎋',
    badgeZh: '雅致年卡 · 省 50%',
    badgeEn: 'Save 50%',
    badgeEs: 'Ahorra 50%',
  },
  [LITE_MONTHLY_ID]: {
    id: LITE_MONTHLY_ID,
    tier: 'lite',
    titleZh: '雅致清修 月卡',
    titleEn: 'NoonFast Lite Monthly',
    titleEs: 'NoonFast Lite Mensual',
    descZh: '月度雅致：解锁东方美学皮肤、节气日签与双轨混音。',
    descEn: 'Monthly themes, Zen posters & dual sound mixer.',
    descEs: 'Temas, pósters Zen y mezclador dual al mes.',
    fallbackPriceZh: '¥38',
    fallbackPriceEn: '$4.99',
    periodLabelZh: '1 个月 · 随用随停',
    periodLabelEn: '1 Month',
    periodLabelEs: '1 Mes',
    icon: '🍃',
  },
};

export const PRO_PRODUCT_FALLBACKS: Record<string, ProductCatalogFallback> = {
  [PRO_YEARLY_ID]: {
    id: PRO_YEARLY_ID,
    tier: 'pro',
    titleZh: '清修 Pro 年卡',
    titleEn: 'NoonFast Pro Yearly',
    titleEs: 'NoonFast Pro Anual',
    descZh: '年度会员：解锁全部皮肤日签、深析与无限暂停券。',
    descEn: 'Yearly access to all Pro themes, stats & pass.',
    descEs: 'Acceso anual a temas, gráficos y pases ilimitados.',
    fallbackPriceZh: '¥398',
    fallbackPriceEn: '$59.99',
    periodLabelZh: '1 年 · 7天免费试用',
    periodLabelEn: '1 Year · 7-day trial',
    periodLabelEs: '1 Año · Prueba 7 días',
    icon: '🪷',
    badgeZh: '推荐 · 省 50%',
    badgeEn: 'Save 50%',
    badgeEs: 'Recomendado · -50%',
  },
  [PRO_MONTHLY_ID]: {
    id: PRO_MONTHLY_ID,
    tier: 'pro',
    titleZh: '清修 Pro 月卡',
    titleEn: 'NoonFast Pro Monthly',
    titleEs: 'NoonFast Pro Mensual',
    descZh: '月度会员：解锁美学皮肤、节气日签与双轨混音。',
    descEn: 'Monthly access to skins, posters & sound mixer.',
    descEs: 'Acceso mensual a temas, pósters y mezclador.',
    fallbackPriceZh: '¥68',
    fallbackPriceEn: '$9.99',
    periodLabelZh: '1 个月 · 随用随停',
    periodLabelEn: '1 Month',
    periodLabelEs: '1 Mes',
    icon: '🌙',
  },
};

export const ALL_SUBSCRIPTION_FALLBACKS: Record<string, ProductCatalogFallback> = {
  ...LITE_PRODUCT_FALLBACKS,
  ...PRO_PRODUCT_FALLBACKS,
};

export const TEA_TIP_FALLBACKS: ProductCatalogFallback[] = [
  {
    id: TEA_TIP_6_ID,
    titleZh: '一杯清茶',
    titleEn: 'Cup of Tea',
    titleEs: 'Taza de Té',
    descZh: '请独立开发者喝一杯清茶，支持《过午不食》更新。',
    descEn: 'Buy the indie developer a cup of tea.',
    descEs: 'Invita al creador a una taza de té.',
    fallbackPriceZh: '¥22',
    fallbackPriceEn: '$2.99',
    icon: '🍵',
  },
  {
    id: TEA_TIP_18_ID,
    titleZh: '一壶好茶',
    titleEn: 'Pot of Tea',
    titleEs: 'Tetera',
    descZh: '请开发者喝一壶好茶，支持清净无广告开源项目。',
    descEn: 'Treat the developer to a pot of tea.',
    descEs: 'Apoya el proyecto libre de anuncios.',
    fallbackPriceZh: '¥58',
    fallbackPriceEn: '$7.99',
    icon: '🫖',
  },
  {
    id: TEA_TIP_68_ID,
    titleZh: '一席茶礼',
    titleEn: 'Tea Ceremony Gift',
    titleEs: 'Ceremonia de Té',
    descZh: '诚挚感谢您的慷慨赞赏，助力《过午不食》长久陪伴。',
    descEn: 'Generous supporter tip for NoonFast.',
    descEs: 'Generoso apoyo para NoonFast.',
    fallbackPriceZh: '¥148',
    fallbackPriceEn: '$19.99',
    icon: '🏮',
  },
];

export const FREE_MONTHLY_PAUSE_PASS_LIMIT = 1;

export function resolveSubscriptionTier(activeProductIds: readonly string[]): SubscriptionTier {
  if (!Array.isArray(activeProductIds)) return 'free';
  if (activeProductIds.some((id) => (PRO_SUBSCRIPTION_IDS as readonly string[]).includes(id))) {
    return 'pro';
  }
  if (activeProductIds.some((id) => (LITE_SUBSCRIPTION_IDS as readonly string[]).includes(id))) {
    return 'lite';
  }
  return 'free';
}

export function hasTierAccess(
  currentTier: SubscriptionTier,
  requiredTier: PaidTier
): boolean {
  if (requiredTier === 'lite') {
    return currentTier === 'lite' || currentTier === 'pro';
  }
  return currentTier === 'pro';
}

export function isProSkin(skin: ThemeSkinId | undefined): boolean {
  return skin === 'celadon' || skin === 'dunhuang' || skin === 'ink';
}

export function isProPosterStyle(style: PosterStyleId | undefined): boolean {
  return style === 'song_celadon' || style === 'vermilion_gilt' || style === 'midnight_ink';
}

export function isProWellnessWindow(days: 7 | 30 | 90): boolean {
  return days === 30 || days === 90;
}

export function resolveEffectiveThemeSkin(
  skin: ThemeSkinId | undefined,
  hasLiteOrProAccess: boolean
): ThemeSkinId {
  if (!skin || (skin !== 'bamboo' && !isProSkin(skin)) || (isProSkin(skin) && !hasLiteOrProAccess)) {
    return 'bamboo';
  }
  return skin;
}

export function resolveEffectivePosterStyle(
  style: PosterStyleId | undefined,
  hasLiteOrProAccess: boolean
): PosterStyleId {
  if (!style || (style !== 'xuan_paper' && !isProPosterStyle(style)) || (isProPosterStyle(style) && !hasLiteOrProAccess)) {
    return 'xuan_paper';
  }
  return style;
}

export function getCurrentYearMonth(date: Date = new Date()): string {
  const safeDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const y = safeDate.getFullYear();
  const m = String(safeDate.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function canUsePausePassThisMonth(params: {
  isProUnlocked: boolean;
  usageMonth?: string;
  monthlyCount?: number;
  now?: Date;
}): boolean {
  if (params.isProUnlocked) return true;
  const currentMonth = getCurrentYearMonth(params.now);
  if (params.usageMonth !== currentMonth) return true;
  const usedCount =
    typeof params.monthlyCount === 'number' && Number.isFinite(params.monthlyCount) && params.monthlyCount > 0
      ? Math.floor(params.monthlyCount)
      : 0;
  return usedCount < FREE_MONTHLY_PAUSE_PASS_LIMIT;
}

export function getTeaSupporterBadge(
  teaTipsCount: number
): { titleZh: string; titleEn: string; titleEs: string } | null {
  if (!Number.isFinite(teaTipsCount) || teaTipsCount <= 0) return null;
  if (teaTipsCount >= 3) {
    return {
      titleZh: '🍵 同修护持',
      titleEn: '🍵 Zen Patron',
      titleEs: '🍵 Mecenas Zen',
    };
  }
  return {
    titleZh: '🍵 清茶知音',
    titleEn: '🍵 Tea Supporter',
    titleEs: '🍵 Amigo del Té',
  };
}

const SUBSCRIPTION_TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  lite: 1,
  pro: 2,
};

/**
 * Prevents StoreKit 2 / Play Billing propagation lag right after a verified purchase
 * from temporarily overwriting an active optimistic entitlement with an empty or lower-tier sync result.
 */
export function mergeVerifiedPurchaseWithSync<
  T extends { tier: SubscriptionTier; isPro: boolean; activeProductIds: string[] }
>(optimistic: T, synced: T): T {
  const syncedIds = Array.isArray(synced?.activeProductIds) ? synced.activeProductIds : [];
  const optIds = Array.isArray(optimistic?.activeProductIds) ? optimistic.activeProductIds : [];
  if (syncedIds.length === 0 && optIds.length > 0) {
    return optimistic;
  }
  const optRank = SUBSCRIPTION_TIER_RANK[optimistic?.tier ?? 'free'] ?? 0;
  const syncedRank = SUBSCRIPTION_TIER_RANK[synced?.tier ?? 'free'] ?? 0;
  const isStrictSubset =
    syncedIds.length < optIds.length && syncedIds.every((id) => optIds.includes(id));
  if (isStrictSubset && optRank > syncedRank) {
    return optimistic;
  }
  return synced;
}

const PRO_CATALOG_HANT_CHAR_MAP: Record<string, string> = {
  与: '與',
  东: '東',
  个: '個',
  会: '會',
  净: '淨',
  双: '雙',
  发: '發',
  员: '員',
  壶: '壺',
  学: '學',
  广: '廣',
  开: '開',
  护: '護',
  挚: '摯',
  无: '無',
  暂: '暫',
  气: '氣',
  独: '獨',
  礼: '禮',
  签: '籤',
  节: '節',
  荐: '薦',
  试: '試',
  诚: '誠',
  请: '請',
  谢: '謝',
  费: '費',
  赏: '賞',
  赞: '讚',
  轨: '軌',
  过: '過',
  锁: '鎖',
  长: '長',
  随: '隨',
  项: '項',
};

const PRO_CATALOG_HANT_REGEX = new RegExp(`[${Object.keys(PRO_CATALOG_HANT_CHAR_MAP).join('')}]`, 'g');

/**
 * Converts Pro/Lite catalog & tea supporter Chinese copy to Traditional Chinese cleanly.
 */
export function toZhHantProCatalogText(text: string): string {
  if (!text) return '';
  return text.replace(PRO_CATALOG_HANT_REGEX, (ch) => PRO_CATALOG_HANT_CHAR_MAP[ch] ?? ch);
}
