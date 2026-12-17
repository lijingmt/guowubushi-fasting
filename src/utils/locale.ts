import type { Language } from '../i18n/translations';

export interface DeviceLocaleInput {
  languageCode?: string | null;
  languageTag?: string | null;
  languageScriptCode?: string | null;
  regionCode?: string | null;
  measurementSystem?: string | null;
}

const SUPPORTED_LANGUAGE_CODES: Record<string, Language> = {
  en: 'en',
  es: 'es',
  ja: 'ja',
  ko: 'ko',
  fr: 'fr',
  de: 'de',
  pt: 'pt',
  ru: 'ru',
  ar: 'ar',
  it: 'it',
  hi: 'hi',
  vi: 'vi',
  th: 'th',
};

const TRADITIONAL_CHINESE_REGIONS = new Set(['TW', 'HK', 'MO']);

/**
 * Resolves the device OS locale list into the initial app UI language and weight unit.
 * Checks Chinese script/region variants before mapping 2-letter codes so zh-Hant is reachable.
 */
export function resolveDeviceLocale(
  locales?: readonly DeviceLocaleInput[] | null
): { language: Language; weightUnit: 'kg' | 'lb' } {
  const primary = Array.isArray(locales) && locales.length > 0 ? locales[0] : null;
  if (!primary || typeof primary !== 'object') {
    return { language: 'en', weightUnit: 'lb' };
  }

  const primaryRegion =
    typeof primary.regionCode === 'string' ? primary.regionCode.trim().toUpperCase() : '';
  const primaryMs =
    typeof primary.measurementSystem === 'string'
      ? primary.measurementSystem.trim().toLowerCase()
      : '';
  const weightUnit: 'kg' | 'lb' = primaryMs === 'us' || primaryRegion === 'US' ? 'lb' : 'kg';

  let language: Language = 'en';
  for (const item of locales || []) {
    if (!item || typeof item !== 'object') continue;
    const code = typeof item.languageCode === 'string' ? item.languageCode.trim().toLowerCase() : '';
    const tag = typeof item.languageTag === 'string' ? item.languageTag.trim().toLowerCase() : '';
    const script =
      typeof item.languageScriptCode === 'string' ? item.languageScriptCode.trim().toLowerCase() : '';
    const region = typeof item.regionCode === 'string' ? item.regionCode.trim().toUpperCase() : '';

    if (code === 'zh' || code.startsWith('zh') || tag.startsWith('zh')) {
      const explicitHans = script === 'hans' || /(?:^|[-_])hans(?:[-_]|$)/.test(tag);
      const isTraditional =
        !explicitHans &&
        (script === 'hant' ||
          tag.includes('hant') ||
          TRADITIONAL_CHINESE_REGIONS.has(region) ||
          tag.includes('-tw') ||
          tag.includes('-hk') ||
          tag.includes('-mo') ||
          tag.includes('_tw') ||
          tag.includes('_hk') ||
          tag.includes('_mo'));
      language = isTraditional ? 'zh-Hant' : 'zh';
      break;
    }

    const baseTag = tag.split(/[-_]/)[0];
    const resolvedFromCode = Object.prototype.hasOwnProperty.call(SUPPORTED_LANGUAGE_CODES, code)
      ? SUPPORTED_LANGUAGE_CODES[code]
      : undefined;
    const resolvedFromTag = Object.prototype.hasOwnProperty.call(SUPPORTED_LANGUAGE_CODES, baseTag)
      ? SUPPORTED_LANGUAGE_CODES[baseTag]
      : undefined;
    const lookup = resolvedFromCode || resolvedFromTag;
    if (lookup) {
      language = lookup;
      break;
    }
  }

  return { language, weightUnit };
}

/**
 * Picks localized copy for Simplified/Traditional Chinese, Spanish, or English fallback.
 */
export function pickLocalized<T>(
  language: string,
  copy: { zh: T; zhHant?: T; en: T; es?: T }
): T {
  const norm = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
  if (norm === 'zh' || norm.startsWith('zh-')) {
    if (
      norm === 'zh-hant' ||
      norm.startsWith('zh-hant-') ||
      norm === 'zh-tw' ||
      norm.startsWith('zh-tw-') ||
      norm === 'zh-hk' ||
      norm.startsWith('zh-hk-') ||
      norm === 'zh-mo' ||
      norm.startsWith('zh-mo-')
    ) {
      return copy.zhHant ?? copy.zh;
    }
    return copy.zh;
  }
  if (norm === 'es' || norm.startsWith('es-')) {
    return copy.es ?? copy.en;
  }
  return copy.en;
}
