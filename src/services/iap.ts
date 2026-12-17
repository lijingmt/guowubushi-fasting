import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ALL_IAP_PRODUCT_IDS,
  TEA_TIP_IDS,
  getCurrentYearMonth,
  mergeVerifiedPurchaseWithSync,
  resolveBillingEnabledFromChannel,
  resolveSubscriptionTier,
  type SubscriptionTier,
} from '../utils/proCatalog';

export { mergeVerifiedPurchaseWithSync };

const PRO_STATE_KEY = '@guowu_pro_state';

export interface StoreKitProductInfo {
  id: string;
  displayName: string;
  description: string;
  displayPrice: string;
  price: number;
  type: 'autoRenewable' | 'consumable' | 'other';
  hasFreeTrial: boolean;
  trialDays: number;
}

export interface ProEntitlementState {
  tier: SubscriptionTier;
  isPro: boolean;
  activeProductIds: string[];
  expiresAtMs: number | null;
  teaTipsCount: number;
  lastCheckedAt: number | null;
  pausePassUsageMonth?: string;
  pausePassMonthlyCount?: number;
}

export type PurchaseResultStatus =
  | 'purchased'
  | 'cancelled'
  | 'pending'
  | 'unverified'
  | 'unavailable'
  | 'error';

export interface NativePurchaseResult {
  status: PurchaseResultStatus;
  productId?: string;
  transactionId?: string;
  expirationDateMs?: number | null;
  errorMessage?: string;
}

export const DEFAULT_PRO_STATE: ProEntitlementState = {
  tier: 'free',
  isPro: false,
  activeProductIds: [],
  expiresAtMs: null,
  teaTipsCount: 0,
  lastCheckedAt: null,
};

interface NativeBillingModule {
  isAvailable(): Promise<boolean>;
  getBillingMode?(): Promise<{ enabled: boolean; channel: string; buildMode?: string }>;
  fetchProducts(productIds: string[]): Promise<StoreKitProductInfo[]>;
  purchase(productId: string): Promise<NativePurchaseResult>;
  getCurrentEntitlements(): Promise<{
    tier?: SubscriptionTier;
    isLite?: boolean;
    isPro: boolean;
    activeProductIds: string[];
    expiresAtMs?: number | null;
  }>;
  restorePurchases(): Promise<{
    tier?: SubscriptionTier;
    isLite?: boolean;
    isPro: boolean;
    activeProductIds: string[];
    expiresAtMs?: number | null;
  }>;
}

function getNativeStoreKit(): NativeBillingModule | null {
  const mods = NativeModules as Record<string, unknown>;
  if (Platform.OS === 'ios') {
    return (mods.GuowuStoreKit as NativeBillingModule | undefined) || null;
  }
  if (Platform.OS === 'android') {
    return (mods.GuowuPlayBilling as NativeBillingModule | undefined) || null;
  }
  return null;
}

export async function detectNativeBillingSupport(): Promise<{
  enabled: boolean;
  channel: 'app_store' | 'google_play' | 'direct_free';
}> {
  if (Platform.OS === 'ios') {
    return { enabled: true, channel: 'app_store' };
  }
  if (Platform.OS === 'android') {
    const mod = getNativeStoreKit();
    if (!mod?.getBillingMode) {
      return { enabled: false, channel: 'direct_free' };
    }
    try {
      const mode = await mod.getBillingMode();
      const enabled = resolveBillingEnabledFromChannel('android', Boolean(mode?.enabled));
      return {
        enabled,
        channel: enabled ? 'google_play' : 'direct_free',
      };
    } catch {
      return { enabled: false, channel: 'direct_free' };
    }
  }
  return { enabled: false, channel: 'direct_free' };
}

const safePositiveMs = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;

let inFlightEntitlementSync: Promise<ProEntitlementState> | null = null;
let inFlightRestore: Promise<{ state: ProEntitlementState; ok: boolean; error?: string }> | null = null;
let inFlightPurchase: Promise<{ result: NativePurchaseResult; state: ProEntitlementState }> | null = null;
let inFlightPurchaseProductId: string | null = null;

export async function loadProState(): Promise<ProEntitlementState> {
  try {
    const raw = await AsyncStorage.getItem(PRO_STATE_KEY);
    if (!raw) return DEFAULT_PRO_STATE;
    const rawParsed = JSON.parse(raw) as unknown;
    if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
      return DEFAULT_PRO_STATE;
    }
    const parsed = rawParsed as Partial<ProEntitlementState>;
    const activeIds = Array.isArray(parsed.activeProductIds)
      ? parsed.activeProductIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : [];
    const tier: SubscriptionTier =
      parsed.tier === 'pro' || parsed.tier === 'lite' || parsed.tier === 'free'
        ? parsed.tier
        : parsed.isPro
        ? 'pro'
        : resolveSubscriptionTier(activeIds);
    return {
      tier,
      isPro: tier === 'pro',
      activeProductIds: activeIds,
      expiresAtMs: safePositiveMs(parsed.expiresAtMs),
      lastCheckedAt: safePositiveMs(parsed.lastCheckedAt),
      pausePassUsageMonth:
        typeof parsed.pausePassUsageMonth === 'string' && /^\d{4}-\d{2}$/.test(parsed.pausePassUsageMonth)
          ? parsed.pausePassUsageMonth
          : undefined,
      pausePassMonthlyCount:
        typeof parsed.pausePassMonthlyCount === 'number' && Number.isFinite(parsed.pausePassMonthlyCount)
          ? Math.max(0, Math.floor(parsed.pausePassMonthlyCount))
          : undefined,
      teaTipsCount:
        typeof parsed.teaTipsCount === 'number' && Number.isFinite(parsed.teaTipsCount)
          ? Math.max(0, Math.floor(parsed.teaTipsCount))
          : 0,
    };
  } catch {
    return DEFAULT_PRO_STATE;
  }
}

let pausePassWriteChain: Promise<void> = Promise.resolve();

function enqueueProStateWrite<T>(run: () => Promise<T>): Promise<T> {
  const task = pausePassWriteChain.then(run, run);
  pausePassWriteChain = task.then(() => undefined, () => undefined);
  return task;
}

function mergeLocalUsageFields(
  latest: ProEntitlementState,
  current?: ProEntitlementState
): ProEntitlementState {
  if (!current) return latest;
  const ym = getCurrentYearMonth();
  const latestCount =
    latest.pausePassUsageMonth === ym && typeof latest.pausePassMonthlyCount === 'number' && Number.isFinite(latest.pausePassMonthlyCount)
      ? Math.max(0, Math.floor(latest.pausePassMonthlyCount))
      : 0;
  const currentCount =
    current.pausePassUsageMonth === ym && typeof current.pausePassMonthlyCount === 'number' && Number.isFinite(current.pausePassMonthlyCount)
      ? Math.max(0, Math.floor(current.pausePassMonthlyCount))
      : 0;
  const pausePassUsageMonth =
    latest.pausePassUsageMonth === ym || current.pausePassUsageMonth === ym
      ? ym
      : latest.pausePassUsageMonth ?? current.pausePassUsageMonth;
  const pausePassMonthlyCount =
    pausePassUsageMonth === ym
      ? Math.max(latestCount, currentCount)
      : latest.pausePassMonthlyCount ?? current.pausePassMonthlyCount;
  return {
    ...latest,
    ...current,
    pausePassUsageMonth,
    pausePassMonthlyCount,
    teaTipsCount: Math.max(latest.teaTipsCount, current.teaTipsCount),
  };
}

export async function saveProState(state: ProEntitlementState): Promise<void> {
  try {
    await AsyncStorage.setItem(PRO_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore persistence errors
  }
}

export async function fetchStoreKitProducts(): Promise<StoreKitProductInfo[]> {
  const mod = getNativeStoreKit();
  if (!mod) return [];
  try {
    const items = await mod.fetchProducts([...ALL_IAP_PRODUCT_IDS]);
    return Array.isArray(items)
      ? items
          .filter((item) => Boolean(item) && typeof item === 'object' && typeof item.id === 'string' && item.id.length > 0)
          .map((item) => ({
            ...item,
            price: typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0 ? item.price : 0,
            trialDays:
              typeof item.trialDays === 'number' && Number.isFinite(item.trialDays) && item.trialDays > 0
                ? Math.floor(item.trialDays)
                : 0,
          }))
      : [];
  } catch {
    return [];
  }
}

export async function syncNativeEntitlements(
  current?: ProEntitlementState,
  forceRefresh = false
): Promise<ProEntitlementState> {
  if (!current && !forceRefresh && inFlightEntitlementSync) {
    return inFlightEntitlementSync;
  }

  const run = async (): Promise<ProEntitlementState> => {
    const base = current || (await loadProState());
    const mod = getNativeStoreKit();
    if (!mod) {
      return base;
    }
    try {
      const summary = await mod.getCurrentEntitlements();
      const activeIds = Array.isArray(summary?.activeProductIds)
        ? summary.activeProductIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
        : [];
      const derivedTier = resolveSubscriptionTier(activeIds);
      const tier: SubscriptionTier =
        summary?.tier === 'pro' || summary?.tier === 'lite' ? summary.tier : derivedTier;
      return await enqueueProStateWrite(async () => {
        const latest = await loadProState();
        const mergedBase = mergeLocalUsageFields(latest, current);
        const next: ProEntitlementState = {
          ...mergedBase,
          tier,
          isPro: tier === 'pro',
          activeProductIds: activeIds,
          expiresAtMs: safePositiveMs(summary?.expiresAtMs),
          lastCheckedAt: Date.now(),
        };
        await saveProState(next);
        return next;
      });
    } catch {
      return base;
    }
  };

  if (current || forceRefresh) {
    return run();
  }

  inFlightEntitlementSync = run().finally(() => {
    inFlightEntitlementSync = null;
  });
  return inFlightEntitlementSync;
}

export async function restoreNativePurchases(
  current?: ProEntitlementState
): Promise<{ state: ProEntitlementState; ok: boolean; error?: string }> {
  if (inFlightRestore) {
    return inFlightRestore;
  }
  const job: Promise<{ state: ProEntitlementState; ok: boolean; error?: string }> = (async () => {
    const base = current || (await loadProState());
    const mod = getNativeStoreKit();
    if (!mod) {
      return {
        state: base,
        ok: false,
        error: Platform.OS === 'android' ? 'Google Play Billing unavailable' : 'StoreKit unavailable',
      };
    }
    try {
      const summary = await mod.restorePurchases();
      const activeIds = Array.isArray(summary?.activeProductIds)
        ? summary.activeProductIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
        : [];
      const derivedTier = resolveSubscriptionTier(activeIds);
      const tier: SubscriptionTier =
        summary?.tier === 'pro' || summary?.tier === 'lite' ? summary.tier : derivedTier;
      const next = await enqueueProStateWrite(async () => {
        const latest = await loadProState();
        const mergedBase = mergeLocalUsageFields(latest, current);
        const restored: ProEntitlementState = {
          ...mergedBase,
          tier,
          isPro: tier === 'pro',
          activeProductIds: activeIds,
          expiresAtMs: safePositiveMs(summary?.expiresAtMs),
          lastCheckedAt: Date.now(),
        };
        await saveProState(restored);
        return restored;
      });
      return { state: next, ok: true };
    } catch (err) {
      return {
        state: base,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  })().finally(() => {
    inFlightRestore = null;
  });
  inFlightRestore = job;
  return job;
}

export async function purchaseNativeProduct(
  productId: string,
  current?: ProEntitlementState
): Promise<{ result: NativePurchaseResult; state: ProEntitlementState }> {
  if (!productId || typeof productId !== 'string') {
    return {
      result: { status: 'error', productId: String(productId ?? ''), errorMessage: 'Invalid productId' },
      state: current || (await loadProState()),
    };
  }
  if (inFlightPurchase) {
    if (inFlightPurchaseProductId === productId) {
      return inFlightPurchase;
    }
    return {
      result: { status: 'pending', productId },
      state: current || (await loadProState()),
    };
  }

  inFlightPurchaseProductId = productId;
  const job: Promise<{ result: NativePurchaseResult; state: ProEntitlementState }> = (async (): Promise<{
    result: NativePurchaseResult;
    state: ProEntitlementState;
  }> => {
    const base = current || (await loadProState());
    const mod = getNativeStoreKit();
    if (!mod) {
      return {
        result: { status: 'unavailable', productId },
        state: base,
      };
    }

    try {
      const result = await mod.purchase(productId);
      if (result.status !== 'purchased') {
        return { result, state: base };
      }

      const isTeaTip = (TEA_TIP_IDS as readonly string[]).includes(productId);
      if (isTeaTip) {
        const next = await enqueueProStateWrite(async () => {
          const latest = await loadProState();
          const prevTeaTips = Math.max(
            typeof latest.teaTipsCount === 'number' && Number.isFinite(latest.teaTipsCount) && latest.teaTipsCount > 0
              ? Math.floor(latest.teaTipsCount)
              : 0,
            typeof base.teaTipsCount === 'number' && Number.isFinite(base.teaTipsCount) && base.teaTipsCount > 0
              ? Math.floor(base.teaTipsCount)
              : 0
          );
          const updated: ProEntitlementState = {
            ...latest,
            teaTipsCount: prevTeaTips + 1,
            lastCheckedAt: Date.now(),
          };
          await saveProState(updated);
          return updated;
        });
        return { result, state: next };
      }

      const optimistic = await enqueueProStateWrite(async () => {
        const latest = await loadProState();
        const nextIds = Array.from(new Set([...latest.activeProductIds, ...base.activeProductIds, productId]));
        const derivedTier = resolveSubscriptionTier(nextIds);
        const optimistic: ProEntitlementState = {
          ...latest,
          tier: derivedTier,
          isPro: derivedTier === 'pro',
          activeProductIds: nextIds,
          expiresAtMs: safePositiveMs(result.expirationDateMs) ?? latest.expiresAtMs ?? base.expiresAtMs,
          lastCheckedAt: Date.now(),
        };
        await saveProState(optimistic);
        return optimistic;
      });
      const refreshed = await syncNativeEntitlements(optimistic, true);
      const finalState = mergeVerifiedPurchaseWithSync(optimistic, refreshed);
      if (finalState !== refreshed) {
        await enqueueProStateWrite(() => saveProState(finalState));
      }
      return { result, state: finalState };
    } catch (err) {
      return {
        result: {
          status: 'error',
          productId,
          errorMessage: err instanceof Error ? err.message : String(err),
        },
        state: base,
      };
    }
  })().finally(() => {
    inFlightPurchase = null;
    inFlightPurchaseProductId = null;
  });
  inFlightPurchase = job;
  return job;
}

export async function incrementMonthlyPausePassUsage(
  current?: ProEntitlementState
): Promise<ProEntitlementState> {
  return enqueueProStateWrite(async () => {
    const stored = await loadProState();
    const ym = getCurrentYearMonth();
    const safeCount = (v: unknown) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
    const base = current ? { ...stored, ...current } : stored;
    const storedCountForMonth = stored.pausePassUsageMonth === ym ? safeCount(stored.pausePassMonthlyCount) : 0;
    const currentCountForMonth =
      current && current.pausePassUsageMonth === ym ? safeCount(current.pausePassMonthlyCount) : 0;
    const baseCountForMonth =
      base.pausePassUsageMonth === ym &&
      typeof base.pausePassMonthlyCount === 'number' &&
      Number.isFinite(base.pausePassMonthlyCount)
        ? Math.max(0, Math.floor(base.pausePassMonthlyCount))
        : 0;
    const prevCount = Math.max(storedCountForMonth, currentCountForMonth, baseCountForMonth);
    const next: ProEntitlementState = {
      ...base,
      pausePassUsageMonth: ym,
      pausePassMonthlyCount: prevCount + 1,
    };
    await saveProState(next);
    return next;
  });
}
