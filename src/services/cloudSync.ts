import { NativeModules, Platform } from 'react-native';

export interface CloudSyncStatus {
  available: boolean;
  hasBackup: boolean;
  lastSyncedAt: number | null;
}

interface GuowuCloudSyncNative {
  getStatus(): Promise<{ available?: boolean; hasBackup?: boolean; lastSyncedAt?: number | null }>;
  saveBackup(jsonString: string): Promise<{ success?: boolean; lastSyncedAt?: number }>;
  loadBackup(): Promise<{ found?: boolean; jsonString?: string | null; lastSyncedAt?: number | null }>;
}

const nativeModule = NativeModules.GuowuCloudSync as GuowuCloudSyncNative | undefined;

export async function getICloudStatus(): Promise<CloudSyncStatus> {
  if (Platform.OS !== 'ios' || !nativeModule?.getStatus) {
    return { available: false, hasBackup: false, lastSyncedAt: null };
  }
  try {
    const res = await nativeModule.getStatus();
    return {
      available: Boolean(res?.available),
      hasBackup: Boolean(res?.hasBackup),
      lastSyncedAt:
        typeof res?.lastSyncedAt === 'number' && Number.isFinite(res.lastSyncedAt) && res.lastSyncedAt > 0
          ? res.lastSyncedAt
          : null,
    };
  } catch {
    return { available: false, hasBackup: false, lastSyncedAt: null };
  }
}

export async function pushBackupToICloud(
  jsonString: string
): Promise<{ success: boolean; lastSyncedAt: number | null }> {
  if (Platform.OS !== 'ios' || !nativeModule?.saveBackup || !jsonString || typeof jsonString !== 'string') {
    return { success: false, lastSyncedAt: null };
  }
  const trimmed = jsonString.trim();
  if (!trimmed) {
    return { success: false, lastSyncedAt: null };
  }
  try {
    JSON.parse(trimmed);
  } catch {
    return { success: false, lastSyncedAt: null };
  }
  try {
    const res = await nativeModule.saveBackup(trimmed);
    const success = Boolean(res?.success);
    return {
      success,
      lastSyncedAt: success
        ? typeof res?.lastSyncedAt === 'number' && Number.isFinite(res.lastSyncedAt) && res.lastSyncedAt > 0
          ? res.lastSyncedAt
          : Date.now()
        : null,
    };
  } catch {
    return { success: false, lastSyncedAt: null };
  }
}

export async function pullBackupFromICloud(): Promise<{
  found: boolean;
  jsonString: string | null;
  lastSyncedAt: number | null;
}> {
  if (Platform.OS !== 'ios' || !nativeModule?.loadBackup) {
    return { found: false, jsonString: null, lastSyncedAt: null };
  }
  try {
    const res = await nativeModule.loadBackup();
    const raw = typeof res?.jsonString === 'string' && res.jsonString.trim().length > 0 ? res.jsonString : null;
    return {
      found: Boolean(res?.found && raw),
      jsonString: raw,
      lastSyncedAt:
        typeof res?.lastSyncedAt === 'number' && Number.isFinite(res.lastSyncedAt) && res.lastSyncedAt > 0
          ? res.lastSyncedAt
          : null,
    };
  } catch {
    return { found: false, jsonString: null, lastSyncedAt: null };
  }
}
