import type { MutableRefObject } from 'react';

export const IOS_MODAL_SWAP_DELAY_MS = 320;

/**
 * Defers presenting a second React Native <Modal> until iOS UIKit finishes
 * dismissing the previous modal view controller, preventing touch-swallowing deadlocks.
 */
export function scheduleModalSwap(
  timerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>,
  action: () => void,
  delayMs: number = IOS_MODAL_SWAP_DELAY_MS
): void {
  if (timerRef.current) {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
  const safeDelay =
    Number.isFinite(delayMs) && delayMs >= 0
      ? Math.min(5000, delayMs)
      : IOS_MODAL_SWAP_DELAY_MS;
  timerRef.current = setTimeout(() => {
    timerRef.current = null;
    action();
  }, safeDelay);
}

export function clearModalSwapTimer(
  timerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>
): void {
  if (timerRef.current) {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}
