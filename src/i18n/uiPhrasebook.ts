import type { Language } from './translations';
import rawPhrasebook from './uiPhrasebook.json';

type PhrasebookDict = Record<string, Record<string, string>>;
const PHRASEBOOK = rawPhrasebook as PhrasebookDict;

const hasOwn = (obj: Record<string, unknown>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(obj, key);

const TIME_UNIT_MAP: Record<string, { h: string; m: string; d: string; s: string; until: (t: string) => string }> = {
  ja: { h: '時間', m: '分', d: '日', s: '秒', until: (t) => `${t}まで` },
  ko: { h: '시간 ', m: '분', d: '일', s: '초', until: (t) => `${t}까지` },
  fr: { h: 'h ', m: 'm', d: 'j', s: 's', until: (t) => `jusqu’à ${t}` },
  de: { h: ' Std ', m: ' Min', d: ' T', s: ' Sek', until: (t) => `bis ${t}` },
  pt: { h: 'h ', m: 'm', d: 'd', s: 's', until: (t) => `até ${t}` },
  ru: { h: ' ч ', m: ' м', d: ' д', s: ' с', until: (t) => `до ${t}` },
  ar: { h: ' س ', m: ' د', d: ' ي', s: ' ث', until: (t) => `حتى ${t}` },
  it: { h: 'h ', m: 'm', d: 'g', s: 's', until: (t) => `fino alle ${t}` },
  hi: { h: ' घं ', m: ' मि', d: ' दि', s: ' से', until: (t) => `${t} तक` },
  vi: { h: ' giờ ', m: ' phút', d: ' ngày', s: ' giây', until: (t) => `đến ${t}` },
  th: { h: ' ชม. ', m: ' น.', d: ' วัน', s: ' วิ', until: (t) => `ถึง ${t}` },
  es: { h: 'h ', m: 'm', d: 'd', s: 's', until: (t) => `hasta ${t}` },
  id: { h: ' j ', m: ' mnt', d: ' hr', s: ' dtk', until: (t) => `hingga ${t}` },
};

function resolvePhrasebookLanguage(language: unknown): string | null {
  if (typeof language !== 'string') return null;
  const lower = language.trim().toLowerCase().replace(/_/g, '-');
  if (
    !lower ||
    lower === 'en' ||
    lower.startsWith('en-') ||
    lower === 'zh' ||
    lower.startsWith('zh-')
  ) {
    return null;
  }
  if (lower === 'in' || lower.startsWith('in-')) {
    return 'id';
  }
  if (hasOwn(PHRASEBOOK, lower) || hasOwn(TIME_UNIT_MAP, lower)) {
    return lower;
  }
  const base = lower.split('-')[0];
  if (hasOwn(PHRASEBOOK, base) || hasOwn(TIME_UNIT_MAP, base)) {
    return base;
  }
  return null;
}

function applyDynamicPatterns(lang: string, input: string): string {
  const cfg = hasOwn(TIME_UNIT_MAP, lang) ? TIME_UNIT_MAP[lang] : undefined;
  if (!cfg) return input;
  let out = input;
  // Translate "until X" (e.g. "until 1:00 PM")
  const untilMatch = out.match(/^until\s+(.+)$/i);
  if (untilMatch) {
    return cfg.until(untilMatch[1].trim());
  }
  // Translate compact durations like "4h 29m" or "18h"
  out = out.replace(/\b(\d+)h\s*(\d+)m\b/g, (_m, h, m) => `${h}${cfg.h}${m}${cfg.m}`.trim());
  out = out.replace(/\b(\d+)h\b/g, (_m, h) => `${h}${cfg.h}`.trim());
  out = out.replace(/\b(\d+)m\b/g, (_m, m) => `${m}${cfg.m}`.trim());
  return out;
}

/**
 * Translate an English UI string into the user's selected non-Chinese language.
 * Falls back cleanly to English if an entry is unavailable.
 */
export function tx(language: Language | string, enText: string): string {
  if (typeof enText !== 'string' || !enText) {
    return typeof enText === 'string' ? enText : '';
  }
  const resolvedLang = resolvePhrasebookLanguage(language);
  if (!resolvedLang) {
    return enText;
  }
  const dict = hasOwn(PHRASEBOOK, resolvedLang) ? PHRASEBOOK[resolvedLang] : undefined;
  if (dict) {
    if (hasOwn(dict, enText) && typeof dict[enText] === 'string' && dict[enText]) {
      return dict[enText];
    }
    const trimmed = enText.trim();
    if (trimmed !== enText && hasOwn(dict, trimmed) && typeof dict[trimmed] === 'string' && dict[trimmed]) {
      return enText.replace(trimmed, () => dict[trimmed]);
    }
    // Composite segment lookup (e.g., "Stomach (Chen) · Minor Snow")
    for (const sep of [' · ', ' — ', ' / ', ': ']) {
      if (enText.includes(sep)) {
        const parts = enText.split(sep);
        const mapped = parts.map((p) => {
          const trimmedPart = p.trim();
          const hit = hasOwn(dict, p)
            ? dict[p]
            : hasOwn(dict, trimmedPart)
            ? dict[trimmedPart]
            : undefined;
          if (typeof hit === 'string' && hit) return hit;
          return applyDynamicPatterns(resolvedLang, p);
        });
        if (mapped.some((m, idx) => m !== parts[idx])) {
          return mapped.join(sep);
        }
      }
    }
  }
  return applyDynamicPatterns(resolvedLang, enText);
}

/**
 * Translate a parameterized English UI template with `{0}`, `{1}`, ... placeholders.
 */
export function txf(
  language: Language | string,
  template: string,
  ...args: Array<string | number | undefined>
): string {
  if (typeof template !== 'string') return '';
  const translated = tx(language, template);
  return translated.replace(/\{(\d+)\}/g, (_match, idxStr) => {
    const idx = Number(idxStr);
    const val = args[idx];
    if (val === undefined || val === null) return '';
    if (typeof val === 'number' && !Number.isFinite(val)) return '0';
    return String(val);
  });
}
