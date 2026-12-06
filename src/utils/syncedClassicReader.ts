export interface TimedClassicLine {
  index: number;
  text: string;
  startRatio: number;
  endRatio: number;
}

function cleanClassicText(input: string): string {
  return (input || '')
    .replace(/\[[^\]]+\]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Splits a full classic text into readable lines/sentences with pause-weighted
 * cumulative `[startRatio, endRatio]` intervals in `[0, 1]` for live synchronized
 * reading highlight & tap-to-seek.
 */
export function splitClassicIntoTimedLines(rawText: string): TimedClassicLine[] {
  const cleaned = cleanClassicText(rawText);
  if (!cleaned) return [];

  const rawSentences = cleaned
    .split(/(?<=[。！？；\n])|(?<=[.!?;؟।])(?=\s|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  // Merge tiny fragments (< 10 chars) with the next sentence so every line reads smoothly
  const merged: string[] = [];
  let buf = '';
  for (const s of rawSentences) {
    buf = buf ? `${buf} ${s}` : s;
    if (buf.length >= 12) {
      merged.push(buf);
      buf = '';
    }
  }
  if (buf) {
    if (merged.length > 0 && buf.length < 8) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${buf}`;
    } else {
      merged.push(buf);
    }
  }

  const weights = merged.map((line) => {
    let w = Math.max(4, line.length);
    for (const ch of line) {
      if (ch === '。' || ch === '！' || ch === '？' || ch === '\n' || ch === '.' || ch === '!' || ch === '?' || ch === '؟' || ch === '।') {
        w += 3.2;
      } else if (ch === '，' || ch === '；' || ch === '：' || ch === '、' || ch === ',' || ch === ';' || ch === ':') {
        w += 1.4;
      }
    }
    return w;
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;
  let cursor = 0;

  return merged.map((text, index) => {
    const span = weights[index] / totalWeight;
    const startRatio = cursor;
    cursor = index === merged.length - 1 ? 1 : Math.min(1, cursor + span);
    return {
      index,
      text,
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
  if (!lines.length) return 0;
  if (durationMs <= 0 || positionMs <= 0) return 0;
  const ratio = Math.max(0, Math.min(0.99999, positionMs / durationMs));
  for (let i = 0; i < lines.length; i++) {
    if (ratio >= lines[i].startRatio && ratio < lines[i].endRatio) {
      return i;
    }
  }
  return lines.length - 1;
}
