import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Tracks OS-level Reduce Motion preference ("Settings -> Accessibility -> Motion -> Reduce Motion")
 * so ambient particle loops and decorative pulses pause cleanly for vestibular comfort and battery savings.
 */
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    try {
      void AccessibilityInfo.isReduceMotionEnabled()
        .then((enabled) => {
          if (mounted) {
            setReduceMotion(Boolean(enabled));
          }
        })
        .catch(() => {});
    } catch {
      // Ignore on unsupported runtimes
    }

    let sub: { remove?: () => void } | undefined;
    try {
      sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
        if (mounted) {
          setReduceMotion(Boolean(enabled));
        }
      });
    } catch {
      // Ignore listener unavailable
    }

    return () => {
      mounted = false;
      try {
        sub?.remove?.();
      } catch {
        // Ignore cleanup failure
      }
    };
  }, []);

  return reduceMotion;
}
