import type { CloudSyncStatus } from '../services/cloudSync';

export const DEFAULT_AUTO_CLOUD_SYNC_INTERVAL_MS = 5 * 60 * 1000;

export function buildCloudSyncFingerprint(params: {
  checkInsCount: number;
  fastingCount: number;
  wellnessCount: number;
  weightCount: number;
  practiceCount: number;
  stillMindKeysCount: number;
}): string {
  return [
    params.checkInsCount,
    params.fastingCount,
    params.wellnessCount,
    params.weightCount,
    params.practiceCount,
    params.stillMindKeysCount,
  ].join(':');
}

export function shouldTriggerAutoCloudSync(params: {
  enabled: boolean;
  lastSyncedAt: number | null;
  lastFingerprint: string | null;
  nextFingerprint: string;
  nowMs: number;
  minIntervalMs?: number;
}): boolean {
  if (!params.enabled) return false;
  if (!params.nextFingerprint) return false;
  if (!Number.isFinite(params.nowMs)) return false;
  if (params.lastFingerprint === params.nextFingerprint) return false;
  const minInterval =
    typeof params.minIntervalMs === 'number' && Number.isFinite(params.minIntervalMs) && params.minIntervalMs >= 0
      ? params.minIntervalMs
      : DEFAULT_AUTO_CLOUD_SYNC_INTERVAL_MS;
  if (
    params.lastSyncedAt !== null &&
    Number.isFinite(params.lastSyncedAt) &&
    params.nowMs - params.lastSyncedAt < minInterval
  ) {
    return false;
  }
  return true;
}

export function shouldOfferCloudRestore(params: {
  localCheckIns: number;
  localPractices: number;
  cloudStatus: CloudSyncStatus;
}): boolean {
  return (
    params.localCheckIns === 0 &&
    params.localPractices === 0 &&
    Boolean(params.cloudStatus.available && params.cloudStatus.hasBackup)
  );
}
