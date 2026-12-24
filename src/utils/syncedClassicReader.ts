import { CLASSIC_LINE_TIMINGS } from '../data/classicLineTimings';

export interface TimedClassicLine {
  index: number;
  text: string;
  startRatio: number;
  endRatio: number;
  isEditorial?: boolean;
}

export interface SyncedTimingOptions {
  leadSilenceMs?: number;
  tailSilenceMs?: number;
  syncOffsetMs?: number;
}

function cleanClassicText(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\[[^\]]+\]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function detectEditorialLine(
  text: string,
  inEditorialBlock: boolean
): { isEditorial: boolean; nextInBlock: boolean } {
  const trimmed = text.trim();
  if (/^持[诵誦]要[点點][：:]/.test(trimmed)) {
    return { isEditorial: true, nextInBlock: true };
  }
  if (
    inEditorialBlock &&
    /读作|讀作|意为|意為|开口第一声|開口第一聲|平缓念完|平緩念完|一念诚敬|一念誠敬|耳根返闻|耳根返聞/.test(
      trimmed
    )
  ) {
    return { isEditorial: true, nextInBlock: true };
  }
  return { isEditorial: false, nextInBlock: false };
}

export function isHeadingLine(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 48) return false;
  if (/^第[一二三四五六七八九十百千0-9]+[章分篇回卷节品讲]/.test(trimmed)) return true;
  if (/分第[一二三四五六七八九十百千0-9]+[。.]?$/.test(trimmed)) return true;
  if (/^(上|中|下)篇\b/.test(trimmed)) return true;
  if (/^《[^》]{1,28}》[。.]?$/.test(trimmed)) return true;
  if (/^(Chapter|Section|Part|Book)\s+[0-9A-Za-z]+/i.test(trimmed)) return true;
  if (/^(첫째|둘째|셋째|넷째|다섯째|제[0-9]+[장편분])/.test(trimmed)) return true;
  return false;
}

function estimateSpokenUnits(line: string, endsParagraph: boolean, isEditorial = false): number {
  if (isEditorial) return 0;
  const heading = isHeadingLine(line);
  const hasCjk = /[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff]/.test(line);
  if (hasCjk) {
    const spokenChars = (
      line.match(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7afA-Za-z0-9]/g) || []
    ).length;
    let w = Math.max(2, spokenChars);
    for (const ch of line) {
      if (ch === '。' || ch === '！' || ch === '？' || ch === '\n') w += 2.2;
      else if (ch === '；' || ch === '：') w += 1.6;
      else if (ch === '，' || ch === '、') w += 0.95;
    }
    if (endsParagraph) w += 2.0;
    if (spokenChars > 0 && spokenChars <= 12 && endsParagraph) w += 1.4;
    if (heading) w += 4.2;
    return w;
  }

  let spokenUnits = 0;
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (/^[\uac00-\ud7af]+$/.test(tok)) {
      spokenUnits += Math.max(1, tok.length);
    } else if (/[a-zA-Z]/.test(tok)) {
      const cleanedWord = tok.replace(/[^a-zA-Z\u00C0-\u024F\u1E00-\u1EFF]/g, '').toLowerCase();
      const vowelGroups = cleanedWord.match(/[aeiouy\u00C0-\u00FF]+/gi);
      let syl = vowelGroups ? vowelGroups.length : 1;
      if (cleanedWord.length > 3 && /e$/.test(cleanedWord) && !/[aiouy]e$/.test(cleanedWord)) {
        syl = Math.max(1, syl - 1);
      }
      spokenUnits += Math.max(1, syl) + 0.35;
    } else {
      const bareLen = tok.replace(/[.,!?;:'"()\-—،؛؟।]/g, '').length;
      spokenUnits += Math.max(1, bareLen * 0.55);
    }
  }

  for (const ch of line) {
    if (ch === '.' || ch === '!' || ch === '?' || ch === '؟' || ch === '।' || ch === '。' || ch === '！' || ch === '？') {
      spokenUnits += 4.6;
    } else if (ch === ',' || ch === ';' || ch === ':' || ch === '—' || ch === '،' || ch === '؛') {
      spokenUnits += 2.2;
    }
  }

  if (endsParagraph) spokenUnits += 5.5;
  if (line.trim().length <= 52 && endsParagraph) spokenUnits += 3.5;
  if (heading) spokenUnits += 9.0;
  return Math.max(4, spokenUnits);
}

/**
 * Estimates standard TTS/studio leading intro breath and trailing room-tail silence
 * measured across bundled classics (`heart_sutra`, `diamond_sutra`, `qingjing_jing`, `daode_jing`).
 */
export function getDefaultAcousticMargins(durationMs: number, trackId?: string): {
  leadSilenceMs: number;
  tailSilenceMs: number;
} {
  if (
    trackId &&
    Object.prototype.hasOwnProperty.call(CLASSIC_LINE_TIMINGS, trackId)
  ) {
    return { leadSilenceMs: 0, tailSilenceMs: 0 };
  }
  if (!Number.isFinite(durationMs) || durationMs <= 5000) {
    return { leadSilenceMs: 0, tailSilenceMs: 0 };
  }
  return {
    leadSilenceMs: Math.round(Math.min(1200, durationMs * 0.05)),
    tailSilenceMs: Math.round(Math.min(2200, durationMs * 0.07)),
  };
}

/**
 * Splits a full classic text into readable lines/sentences with pause- and
 * syllable-weighted cumulative `[startRatio, endRatio]` intervals in `[0, 1]`
 * while assigning zero acoustic span to silent editorial pronunciation notes.
 * When `trackId` has an exact ASR forced-alignment entry in `CLASSIC_LINE_TIMINGS`,
 * exact measured audio timestamps are used directly.
 */
export function splitClassicIntoTimedLines(rawText: string, trackId?: string): TimedClassicLine[] {
  const cleaned = cleanClassicText(rawText);
  if (!cleaned) return [];

  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const merged: Array<{ text: string; endsParagraph: boolean; isEditorial: boolean }> = [];
  let inEditorialBlock = false;
  for (const para of paragraphs) {
    const rawSentences = para
      .split(/(?<=[。！？；])|(?<=[.!?;؟।])(?=\s|$)/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const paraLines: string[] = [];
    let buf = '';
    for (const s of rawSentences) {
      buf = buf ? `${buf} ${s}` : s;
      if (buf.length >= 12 || rawSentences.length === 1) {
        paraLines.push(buf);
        buf = '';
      }
    }
    if (buf) {
      if (paraLines.length > 0 && buf.length < 10) {
        paraLines[paraLines.length - 1] = `${paraLines[paraLines.length - 1]} ${buf}`;
      } else {
        paraLines.push(buf);
      }
    }

    for (let i = 0; i < paraLines.length; i++) {
      const det = detectEditorialLine(paraLines[i], inEditorialBlock);
      inEditorialBlock = det.nextInBlock;
      merged.push({
        text: paraLines[i],
        endsParagraph: i === paraLines.length - 1,
        isEditorial: det.isEditorial,
      });
    }
  }

  const exactEntry =
    trackId && Object.prototype.hasOwnProperty.call(CLASSIC_LINE_TIMINGS, trackId)
      ? CLASSIC_LINE_TIMINGS[trackId]
      : undefined;
  if (
    exactEntry &&
    exactEntry.durationSec > 0 &&
    exactEntry.lineStartDs.length === merged.length
  ) {
    const durDs = exactEntry.durationSec * 10;
    const spokenIndices: number[] = [];
    for (let i = 0; i < merged.length; i += 1) {
      if (!merged[i].isEditorial) spokenIndices.push(i);
    }
    const nextSpokenMap = new Map<number, number>();
    for (let k = 0; k < spokenIndices.length - 1; k += 1) {
      nextSpokenMap.set(spokenIndices[k], spokenIndices[k + 1]);
    }
    const lastSpokenIdx = spokenIndices.length > 0 ? spokenIndices[spokenIndices.length - 1] : -1;
    return merged.map((entry, index) => {
      const startRatio = Math.max(0, Math.min(0.999, exactEntry.lineStartDs[index] / durDs));
      if (entry.isEditorial) {
        return { index, text: entry.text, startRatio, endRatio: startRatio, isEditorial: true };
      }
      const nextIdx = nextSpokenMap.get(index);
      const endRatio =
        index === lastSpokenIdx || nextIdx === undefined
          ? 1
          : Math.max(startRatio, Math.min(0.9995, exactEntry.lineStartDs[nextIdx] / durDs));
      return { index, text: entry.text, startRatio, endRatio };
    });
  }

  const weights = merged.map((entry) =>
    estimateSpokenUnits(entry.text, entry.endsParagraph, entry.isEditorial)
  );

  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;
  let lastSpokenIndex = -1;
  for (let i = merged.length - 1; i >= 0; i--) {
    if (!merged[i].isEditorial) {
      lastSpokenIndex = i;
      break;
    }
  }
  let cursor = 0;

  return merged.map((entry, index) => {
    const span = weights[index] / totalWeight;
    const startRatio = cursor;
    cursor = entry.isEditorial
      ? cursor
      : index === lastSpokenIndex
      ? 1
      : Math.min(1, cursor + span);
    return {
      index,
      text: entry.text,
      startRatio,
      endRatio: cursor,
      ...(entry.isEditorial ? { isEditorial: true } : {}),
    };
  });
}

function resolveFirstSpokenIndex(lines: readonly TimedClassicLine[], startFrom = 0): number {
  for (let i = Math.max(0, startFrom); i < lines.length; i += 1) {
    if (!lines[i]?.isEditorial) return i;
  }
  for (let i = Math.min(lines.length - 1, startFrom); i >= 0; i -= 1) {
    if (!lines[i]?.isEditorial) return i;
  }
  return 0;
}

function resolveAcousticMargins(
  durationMs: number,
  options?: SyncedTimingOptions
): { lead: number; tail: number; offset: number; speechSpan: number } {
  const rawLead =
    options && typeof options.leadSilenceMs === 'number' && Number.isFinite(options.leadSilenceMs) && options.leadSilenceMs > 0
      ? options.leadSilenceMs
      : 0;
  const rawTail =
    options && typeof options.tailSilenceMs === 'number' && Number.isFinite(options.tailSilenceMs) && options.tailSilenceMs > 0
      ? options.tailSilenceMs
      : 0;
  const offset =
    options && typeof options.syncOffsetMs === 'number' && Number.isFinite(options.syncOffsetMs)
      ? options.syncOffsetMs
      : 0;
  const safeDur = Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 0;
  const lead = safeDur > 0 ? Math.min(rawLead, Math.floor(safeDur * 0.45)) : 0;
  const tail = safeDur > 0 ? Math.min(rawTail, Math.floor(safeDur * 0.45)) : 0;
  const speechSpan = Math.max(1, safeDur - lead - tail);
  return { lead, tail, offset, speechSpan };
}

export function getActiveTimedLineIndex(
  lines: readonly TimedClassicLine[],
  positionMs: number,
  durationMs: number,
  options?: SyncedTimingOptions
): number {
  if (!Array.isArray(lines) || !lines.length) return 0;
  if (
    !Number.isFinite(durationMs) ||
    !Number.isFinite(positionMs) ||
    durationMs <= 0
  ) {
    return resolveFirstSpokenIndex(lines, 0);
  }
  const hasOpts = options !== undefined;
  const { lead, offset, speechSpan } = resolveAcousticMargins(durationMs, options);
  const effectivePos = positionMs + offset;
  if (!hasOpts && effectivePos <= 0) {
    return resolveFirstSpokenIndex(lines, 0);
  }
  if (hasOpts && effectivePos <= lead) {
    return resolveFirstSpokenIndex(lines, 0);
  }
  const ratio = Math.max(0, Math.min(0.99999, (effectivePos - lead) / speechSpan));
  let lo = 0;
  let hi = lines.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const line = lines[mid];
    if (!line) break;
    if (ratio < line.startRatio) {
      hi = mid - 1;
    } else if (ratio >= line.endRatio) {
      lo = mid + 1;
    } else {
      return line.isEditorial ? resolveFirstSpokenIndex(lines, mid) : mid;
    }
  }
  const clamped = Math.max(0, Math.min(lines.length - 1, lo));
  return lines[clamped]?.isEditorial ? resolveFirstSpokenIndex(lines, clamped) : clamped;
}

export function getTimedLineSeekPositionMs(
  line: TimedClassicLine,
  durationMs: number,
  options?: SyncedTimingOptions
): number {
  if (!line || !Number.isFinite(durationMs) || durationMs <= 0) return 0;
  const { lead, offset, speechSpan } = resolveAcousticMargins(durationMs, options);
  const ratio = Number.isFinite(line.startRatio) ? Math.max(0, Math.min(1, line.startRatio)) : 0;
  const rawMs = Math.round(lead + ratio * speechSpan - offset);
  return Math.max(0, Math.min(Math.max(0, durationMs - 300), rawMs));
}
