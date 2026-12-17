export interface FastingWindowValidationResult {
  valid: boolean;
  startTime: number;
  endTime: number;
  durationMinutes: number;
  durationHours: number;
  reason?: string;
}

const MIN_FAST_DURATION_MS = 60_000;
const MAX_FAST_DURATION_MS = 168 * 3600 * 1000;

/**
 * Validates and clamps an edited fasting window (start -> end) so that
 * end <= now and duration stays within [1 minute, 168 hours].
 */
export function validateEditedFastingWindow(
  startTimeMs: number,
  endTimeMs: number,
  nowMs: number = Date.now()
): FastingWindowValidationResult {
  const safeNow = Number.isFinite(nowMs) && Math.abs(nowMs) <= 8.64e15 ? nowMs : Date.now();
  if (
    !Number.isFinite(startTimeMs) ||
    !Number.isFinite(endTimeMs) ||
    Math.abs(startTimeMs) > 8.64e15 ||
    Math.abs(endTimeMs) > 8.64e15
  ) {
    return {
      valid: false,
      startTime: safeNow - 16 * 3600 * 1000,
      endTime: safeNow,
      durationMinutes: 0,
      durationHours: 0,
      reason: 'invalid_timestamp',
    };
  }

  const clampedEnd = Math.min(safeNow, Math.round(endTimeMs));
  const roundedStart = Math.round(startTimeMs);
  const diffMs = clampedEnd - roundedStart;

  if (diffMs < MIN_FAST_DURATION_MS) {
    return {
      valid: false,
      startTime: clampedEnd - MIN_FAST_DURATION_MS,
      endTime: clampedEnd,
      durationMinutes: 1,
      durationHours: 0,
      reason: 'duration_too_short',
    };
  }

  if (diffMs > MAX_FAST_DURATION_MS) {
    const cappedStart = clampedEnd - MAX_FAST_DURATION_MS;
    const mins = Math.round(MAX_FAST_DURATION_MS / 60_000);
    return {
      valid: false,
      startTime: cappedStart,
      endTime: clampedEnd,
      durationMinutes: mins,
      durationHours: 168,
      reason: 'duration_too_long',
    };
  }

  const durationMinutes = Math.max(1, Math.round(diffMs / 60_000));
  const durationHours = Math.max(1, Math.round(durationMinutes / 60));

  return {
    valid: true,
    startTime: roundedStart,
    endTime: clampedEnd,
    durationMinutes,
    durationHours,
  };
}

export function formatFastTimestamp(ms: number, isZh: boolean): string {
  if (!Number.isFinite(ms)) return '--/-- --:--';
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return '--/-- --:--';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return isZh ? `${mm}/${dd} ${hh}:${min}` : `${mm}/${dd} ${hh}:${min}`;
}
