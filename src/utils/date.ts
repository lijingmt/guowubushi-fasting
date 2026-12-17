const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Formats a Date into local calendar YYYY-MM-DD (avoiding UTC day shifts).
 */
export function getLocalDateString(date: Date = new Date()): string {
  const safeDate =
    date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const year = safeDate.getFullYear();
  const month = String(safeDate.getMonth() + 1).padStart(2, '0');
  const day = String(safeDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Checks whether a string is a valid YYYY-MM-DD calendar date.
 */
export function isValidDateString(dateStr: string): boolean {
  if (typeof dateStr !== 'string') return false;
  const match = DATE_REGEX.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day, 12, 0, 0, 0);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

/**
 * Parses YYYY-MM-DD into local noon to avoid DST midnight shifts.
 */
export function parseLocalDate(dateStr: string): Date {
  if (typeof dateStr !== 'string') {
    return new Date(Number.NaN);
  }
  const match = DATE_REGEX.exec(dateStr);
  if (!match) {
    return new Date(dateStr);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

/**
 * Adds a signed integer number of calendar days to a YYYY-MM-DD date.
 */
export function addLocalDays(dateStr: string, days: number): string {
  if (typeof dateStr !== 'string') return getLocalDateString();
  const date = parseLocalDate(dateStr);
  if (!Number.isFinite(date.getTime())) return dateStr;
  const safeDays = Number.isFinite(days) ? Math.trunc(days) : 0;
  date.setDate(date.getDate() + safeDays);
  return getLocalDateString(date);
}

/**
 * Returns the exact signed calendar day difference: laterDateStr - earlierDateStr.
 */
export function diffLocalDays(laterDateStr: string, earlierDateStr: string): number {
  if (typeof laterDateStr !== 'string' || typeof earlierDateStr !== 'string') return 0;
  const m1 = DATE_REGEX.exec(laterDateStr);
  const m2 = DATE_REGEX.exec(earlierDateStr);
  if (!m1 || !m2) {
    const diff = Math.round(
      (parseLocalDate(laterDateStr).getTime() - parseLocalDate(earlierDateStr).getTime()) / MS_PER_DAY
    );
    return Number.isFinite(diff) ? diff : 0;
  }
  const utc1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const utc2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  return Math.round((utc1 - utc2) / MS_PER_DAY);
}

/**
 * Returns the local Monday YYYY-MM-DD key for the week containing dateStr.
 */
export function getLocalWeekKey(dateStr: string = getLocalDateString()): string {
  const safeInput = typeof dateStr === 'string' ? dateStr : getLocalDateString();
  const parsed = parseLocalDate(safeInput);
  const safeStr = Number.isFinite(parsed.getTime()) ? safeInput : getLocalDateString();
  const date = parseLocalDate(safeStr);
  const day = date.getDay() || 7; // Sunday=7, Monday=1
  return addLocalDays(safeStr, -(day - 1));
}

/**
 * Checks whether the active UI language is Simplified or Traditional Chinese.
 */
export function isChineseLanguage(lang?: string): boolean {
  if (typeof lang !== 'string') return false;
  const lower = lang.trim().toLowerCase();
  return lower === 'zh' || lower.startsWith('zh-') || lower.startsWith('zh_');
}

/**
 * Checks whether the active UI language is Traditional Chinese (including zh-TW / zh-HK / zh-MO / zh-Hant-*).
 */
export function isTraditionalChineseLanguage(lang?: string): boolean {
  if (typeof lang !== 'string') return false;
  const normalized = lang.trim().toLowerCase().replace(/_/g, '-');
  return (
    normalized === 'zh-hant' ||
    normalized.startsWith('zh-hant-') ||
    normalized === 'zh-tw' ||
    normalized.startsWith('zh-tw-') ||
    normalized === 'zh-hk' ||
    normalized.startsWith('zh-hk-') ||
    normalized === 'zh-mo' ||
    normalized.startsWith('zh-mo-')
  );
}

/**
 * Checks whether the active UI language is Spanish (including regional es-* tags like es-MX, es-AR).
 */
export function isSpanishLanguage(lang?: string): boolean {
  if (typeof lang !== 'string') return false;
  const normalized = lang.trim().toLowerCase().replace(/_/g, '-');
  return normalized === 'es' || normalized.startsWith('es-');
}

/**
 * Formats an integer 0..23 clock hour into 24h ("18:00") for Chinese or 12h AM/PM ("6:00 PM" / "6 PM") for English.
 */
export function formatClockHour(hour: number, isZh: boolean, compact = false): string {
  const safeHour = Number.isFinite(hour) ? Math.floor(hour) : 0;
  const normalized = ((safeHour % 24) + 24) % 24;
  if (isZh) {
    return `${String(normalized).padStart(2, '0')}:00`;
  }
  const period = normalized >= 12 ? 'PM' : 'AM';
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return compact ? `${h12} ${period}` : `${h12}:00 ${period}`;
}
