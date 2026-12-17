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
  const safeCount = (n: unknown): number =>
    typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  return [
    safeCount(params?.checkInsCount),
    safeCount(params?.fastingCount),
    safeCount(params?.wellnessCount),
    safeCount(params?.weightCount),
    safeCount(params?.practiceCount),
    safeCount(params?.stillMindKeysCount),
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
  if (!params?.enabled) return false;
  if (!params.nextFingerprint) return false;
  if (typeof params.nowMs !== 'number' || !Number.isFinite(params.nowMs)) return false;
  if (params.lastFingerprint === params.nextFingerprint) return false;
  const minInterval =
    typeof params.minIntervalMs === 'number' && Number.isFinite(params.minIntervalMs) && params.minIntervalMs >= 0
      ? params.minIntervalMs
      : DEFAULT_AUTO_CLOUD_SYNC_INTERVAL_MS;
  if (
    params.lastSyncedAt !== null &&
    typeof params.lastSyncedAt === 'number' &&
    Number.isFinite(params.lastSyncedAt)
  ) {
    const elapsed = params.nowMs - params.lastSyncedAt;
    if (elapsed >= 0 && elapsed < minInterval) {
      return false;
    }
  }
  return true;
}

export function shouldOfferCloudRestore(params: {
  localCheckIns: number;
  localPractices: number;
  cloudStatus: CloudSyncStatus;
}): boolean {
  const checkIns =
    typeof params?.localCheckIns === 'number' && Number.isFinite(params.localCheckIns)
      ? Math.max(0, Math.floor(params.localCheckIns))
      : 0;
  const practices =
    typeof params?.localPractices === 'number' && Number.isFinite(params.localPractices)
      ? Math.max(0, Math.floor(params.localPractices))
      : 0;
  return (
    checkIns === 0 &&
    practices === 0 &&
    Boolean(params?.cloudStatus?.available && params?.cloudStatus?.hasBackup)
  );
}
