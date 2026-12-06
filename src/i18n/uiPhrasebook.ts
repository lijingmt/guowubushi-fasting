import type { Language } from './translations';
import rawPhrasebook from './uiPhrasebook.json';

type PhrasebookDict = Record<string, Record<string, string>>;
const PHRASEBOOK = rawPhrasebook as PhrasebookDict;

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
};

function applyDynamicPatterns(lang: string, input: string): string {
  const cfg = TIME_UNIT_MAP[lang];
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
  if (!enText || language === 'en' || language === 'zh' || language === 'zh-Hant') {
    return enText;
  }
  const dict = PHRASEBOOK[language];
  if (dict) {
    const exact = dict[enText];
    if (exact) return exact;
    const trimmed = enText.trim();
    if (trimmed !== enText && dict[trimmed]) {
      return enText.replace(trimmed, dict[trimmed]);
    }
    // Composite segment lookup (e.g., "Stomach (Chen) · Minor Snow")
    for (const sep of [' · ', ' — ', ' / ', ': ']) {
      if (enText.includes(sep)) {
        const parts = enText.split(sep);
        const mapped = parts.map((p) => {
          const hit = dict[p] || dict[p.trim()];
          if (hit) return hit;
          return applyDynamicPatterns(language, p);
        });
        if (mapped.some((m, idx) => m !== parts[idx])) {
          return mapped.join(sep);
        }
      }
    }
  }
  return applyDynamicPatterns(language, enText);
}

/**
 * Translate a parameterized English UI template with `{0}`, `{1}`, ... placeholders.
 */
export function txf(
  language: Language | string,
  template: string,
  ...args: Array<string | number | undefined>
): string {
  const translated = tx(language, template);
  return translated.replace(/\{(\d+)\}/g, (_match, idxStr) => {
    const idx = Number(idxStr);
    const val = args[idx];
    return val === undefined || val === null ? '' : String(val);
  });
}
