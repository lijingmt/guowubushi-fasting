import { NativeModules, Platform } from 'react-native';

export type DeviceNetworkType = 'wifi' | 'cellular' | 'none';

/**
 * Zero-dependency native Wi-Fi vs Cellular vs Offline detector backed by
 * Apple NWPathMonitor (iOS) and Android ConnectivityManager.
 */
export async function getDeviceNetworkType(): Promise<DeviceNetworkType> {
  if (Platform.OS === 'web') return 'wifi';
  try {
    const mod = NativeModules.GuowuMealVision;
    if (mod && typeof mod.getNetworkType === 'function') {
      const res = await mod.getNetworkType();
      if (res === 'wifi' || res === 'cellular' || res === 'none') {
        return res;
      }
    }
  } catch {
    // Fall back safely if native module unavailable
  }
  return 'wifi';
}
