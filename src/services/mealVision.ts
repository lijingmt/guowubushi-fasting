import { NativeModules, Platform } from 'react-native';
import {
  classifyMealFromVisionSignals,
  type MealPhotoAnalysisResult,
  type PlateColorProfile,
  type VisionLabel,
} from '../utils/mealPhotoAnalyzer';

interface NativeVisionPayload {
  engine?: 'apple_vision' | 'android_hsv';
  labels?: VisionLabel[];
  colorProfile?: PlateColorProfile;
}

const nativeVision = NativeModules.GuowuMealVision as
  | { analyzePhoto: (uri: string) => Promise<NativeVisionPayload> }
  | undefined;

/**
 * Analyzes a captured or selected meal photo completely on-device:
 * - iOS: Apple Vision VNClassifyImageRequest + 48x48 HSV color composition
 * - Android: 48x48 Bitmap HSV color composition
 * - Web / fallback: mealtime smart preset estimation
 */
export async function analyzeMealPhoto(uri: string): Promise<MealPhotoAnalysisResult> {
  const hourOfDay = new Date().getHours();

  if (Platform.OS === 'web' || !nativeVision?.analyzePhoto || !uri || typeof uri !== 'string' || !uri.trim()) {
    return classifyMealFromVisionSignals({
      hourOfDay,
      engine: 'smart_preset',
    });
  }

  try {
    const payload = await nativeVision.analyzePhoto(uri);
    return classifyMealFromVisionSignals({
      labels: payload?.labels || [],
      colorProfile: payload?.colorProfile,
      hourOfDay,
      engine: payload?.engine || (Platform.OS === 'ios' ? 'apple_vision' : 'android_hsv'),
    });
  } catch (error) {
    if (__DEV__) {
      console.warn('On-device meal photo analysis fell back to smart preset:', error);
    }
    return classifyMealFromVisionSignals({
      hourOfDay,
      engine: 'smart_preset',
    });
  }
}
