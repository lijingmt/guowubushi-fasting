export interface TimedClassicLine {
  index: number;
  text: string;
  startRatio: number;
  endRatio: number;
}

function cleanClassicText(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\[[^\]]+\]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function estimateSpokenUnits(line: string, endsParagraph: boolean): number {
  const hasCjk = /[\u4e00-\u9fff\u3040-\u30ff]/.test(line);
  if (hasCjk) {
    let w = Math.max(4, line.length);
    for (const ch of line) {
      if (ch === '。' || ch === '！' || ch === '？' || ch === '\n') w += 3.2;
      else if (ch === '，' || ch === '；' || ch === '：' || ch === '、') w += 1.4;
    }
    if (endsParagraph) w += 4.2;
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
  return Math.max(4, spokenUnits);
}

/**
 * Splits a full classic text into readable lines/sentences with pause- and
 * syllable-weighted cumulative `[startRatio, endRatio]` intervals in `[0, 1]`
 * aligned with pure Gemini narration (zero spoken style-prompt offset).
 */
export function splitClassicIntoTimedLines(rawText: string): TimedClassicLine[] {
  const cleaned = cleanClassicText(rawText);
  if (!cleaned) return [];

  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const merged: Array<{ text: string; endsParagraph: boolean }> = [];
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
      merged.push({
        text: paraLines[i],
        endsParagraph: i === paraLines.length - 1,
      });
    }
  }

  const weights = merged.map((entry) => estimateSpokenUnits(entry.text, entry.endsParagraph));

  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;
  let cursor = 0;

  return merged.map((entry, index) => {
    const span = weights[index] / totalWeight;
    const startRatio = cursor;
    cursor = index === merged.length - 1 ? 1 : Math.min(1, cursor + span);
    return {
      index,
      text: entry.text,
      startRatio,
      endRatio: cursor,
    };
  });
}

export function getActiveTimedLineIndex(
  lines: readonly TimedClassicLine[],
  positionMs: number,
  durationMs: number
): number {
  if (!Array.isArray(lines) || !lines.length) return 0;
  if (
    !Number.isFinite(durationMs) ||
    !Number.isFinite(positionMs) ||
    durationMs <= 0 ||
    positionMs <= 0
  ) {
    return 0;
  }
  const ratio = Math.max(0, Math.min(0.99999, positionMs / durationMs));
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
      return mid;
    }
  }
  return Math.max(0, Math.min(lines.length - 1, lo));
}
