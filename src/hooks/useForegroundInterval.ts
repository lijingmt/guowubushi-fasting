import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * Interval hook that automatically pauses when the app moves to background
 * and triggers an immediate refresh when returning to foreground.
 */
export function useForegroundInterval(
  callback: () => void,
  delayMs: number,
  enabled = true
): void {
  const savedCallback = useRef(callback);
  savedCallback.current = callback;

  useEffect(() => {
    if (!enabled || !Number.isFinite(delayMs) || delayMs <= 0) return;

    let interval: ReturnType<typeof setInterval> | null = null;
    const safeInvoke = () => {
      try {
        savedCallback.current();
      } catch {
        // Isolate transient callback errors so interval keep-alive never stalls
      }
    };
    const start = () => {
      if (!interval) {
        interval = setInterval(safeInvoke, delayMs);
      }
    };
    const stop = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };

    if (AppState.currentState === 'active') {
      start();
    }

    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        start();
        safeInvoke();
      } else {
        stop();
      }
    });

    return () => {
      stop();
      sub.remove();
    };
  }, [delayMs, enabled]);
}
