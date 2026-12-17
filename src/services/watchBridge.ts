import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import {
  buildWatchSyncSnapshot,
  filterUnprocessedWatchActions,
  parseWatchInboundAction,
  type WatchActionType,
  type WatchConnectionStatus,
  type WatchInboundAction,
  type WatchSyncSnapshot,
} from '../utils/watchSync';

export {
  buildWatchSyncSnapshot,
  filterUnprocessedWatchActions,
  parseWatchInboundAction,
  type WatchActionType,
  type WatchConnectionStatus,
  type WatchInboundAction,
  type WatchSyncSnapshot,
};

interface GuowuWatchBridgeNative {
  pushWatchState(jsonString: string): Promise<boolean>;
  drainPendingWatchActions(): Promise<string[]>;
  getWatchStatus(): Promise<WatchConnectionStatus>;
  addListener?(eventName: string): void;
  removeListeners?(count: number): void;
}

const nativeModule = NativeModules.GuowuWatchBridge as GuowuWatchBridgeNative | undefined;

const isWatchSupportedPlatform = () => Platform.OS === 'ios' || Platform.OS === 'android';

export async function pushWatchSnapshot(snapshot: WatchSyncSnapshot): Promise<boolean> {
  if (!isWatchSupportedPlatform() || !nativeModule?.pushWatchState) return false;
  try {
    return Boolean(await nativeModule.pushWatchState(JSON.stringify(snapshot)));
  } catch {
    return false;
  }
}

export async function drainPendingWatchActions(): Promise<WatchInboundAction[]> {
  if (!isWatchSupportedPlatform() || !nativeModule?.drainPendingWatchActions) return [];
  try {
    const rawList = await nativeModule.drainPendingWatchActions();
    if (!Array.isArray(rawList)) return [];
    const parsed: WatchInboundAction[] = [];
    for (const raw of rawList) {
      if (typeof raw === 'string') {
        const item = parseWatchInboundAction(raw);
        if (item) parsed.push(item);
      }
    }
    return parsed;
  } catch {
    return [];
  }
}

export async function getWatchConnectionStatus(): Promise<WatchConnectionStatus> {
  if (!isWatchSupportedPlatform() || !nativeModule?.getWatchStatus) {
    return {
      isSupported: false,
      isPaired: false,
      isWatchAppInstalled: false,
      isReachable: false,
    };
  }
  try {
    const res = await nativeModule.getWatchStatus();
    return {
      isSupported: Boolean(res?.isSupported),
      isPaired: Boolean(res?.isPaired),
      isWatchAppInstalled: Boolean(res?.isWatchAppInstalled),
      isReachable: Boolean(res?.isReachable),
    };
  } catch {
    return {
      isSupported: false,
      isPaired: false,
      isWatchAppInstalled: false,
      isReachable: false,
    };
  }
}

export function subscribeWatchActions(
  onAction: (action: WatchInboundAction) => void
): () => void {
  if (!isWatchSupportedPlatform() || !nativeModule) return () => {};
  try {
    const emitter = new NativeEventEmitter(
      nativeModule as unknown as ConstructorParameters<typeof NativeEventEmitter>[0]
    );
    const sub = emitter.addListener('GuowuWatchAction', (event: { json?: string }) => {
      if (typeof event?.json !== 'string') return;
      const action = parseWatchInboundAction(event.json);
      if (action) {
        try { onAction(action); } catch {}
      }
    });
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}
