import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

export type StoreReviewTrigger = 'streak_3' | 'streak_7' | 'fast_12h';

const REVIEW_META_KEY = '@guowu_store_review_meta';
const COOLDOWN_MS = 90 * 86400_000;
const YEAR_MS = 365 * 86400_000;

interface StoreReviewMeta {
  lastPromptAt?: number;
  promptTimestamps?: number[];
}

let reviewPromptInFlight = false;

/**
 * Triggers native SKStoreReviewController on iOS at joyful milestones with strict 90d cooldown
 * and <= 3 prompts/year cap; skips during screenshot capture runs.
 */
export async function maybeRequestStoreReview(trigger: StoreReviewTrigger): Promise<boolean> {
  if (Platform.OS !== 'ios' || reviewPromptInFlight) return false;
  reviewPromptInFlight = true;
  try {
    const shotRoute = await AsyncStorage.getItem('@guowu_screenshot_route');
    if (shotRoute) return false;

    const mod = NativeModules?.GuowuStoreKit;
    if (!mod || typeof mod.requestReview !== 'function') return false;

    const now = Date.now();
    const raw = await AsyncStorage.getItem(REVIEW_META_KEY);
    let parsed: unknown = {};
    if (raw) {
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = {};
      }
    }
    const meta: StoreReviewMeta = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    const recent = Array.isArray(meta.promptTimestamps)
      ? meta.promptTimestamps.filter(
          (ts) => typeof ts === 'number' && Number.isFinite(ts) && ts <= now + 86400_000 && now - ts < YEAR_MS
        )
      : [];
    if (recent.length >= 3) return false;
    if (
      typeof meta.lastPromptAt === 'number' && Number.isFinite(meta.lastPromptAt) &&
      meta.lastPromptAt <= now + 86400_000 &&
      now - meta.lastPromptAt < COOLDOWN_MS
    ) {
      return false;
    }

    const invoked = Boolean(await mod.requestReview());
    if (invoked) {
      await AsyncStorage.setItem(
        REVIEW_META_KEY,
        JSON.stringify({
          lastPromptAt: now,
          promptTimestamps: [...recent, now],
          lastTrigger: trigger,
        })
      );
    }
    return invoked;
  } catch {
    return false;
  } finally {
    reviewPromptInFlight = false;
  }
}
