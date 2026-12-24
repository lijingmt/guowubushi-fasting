import { NativeModules, Platform } from 'react-native';
import {
  extractBarcodeCandidates,
  loadLocalBarcodeEntry,
  parseChineseNutritionLabelText,
  parseOpenFoodFactsProduct,
  saveLocalBarcodeEntry,
  type ParsedNutritionResult,
} from '../utils/foodBarcodeAndOcr';
import { isAcceptableJsonResponseHeaders } from '../utils/audioDownloadGuard';

interface NativeBarcodeScanPayload {
  barcodes?: string[];
  qrPayloads?: string[];
  recognizedText?: string;
  engine?: string;
}

const nativeVision = NativeModules.GuowuMealVision as
  | {
      scanFoodBarcodeAndLabel?: (uri: string) => Promise<NativeBarcodeScanPayload>;
    }
  | undefined;

export interface FoodPhotoScanOutcome {
  matched: ParsedNutritionResult | null;
  barcodes: string[];
  qrTexts: string[];
  recognizedText: string;
  needsManualLabelFallback: boolean;
}

const OFF_USER_AGENT = 'NoonFast-GuowuBushi/1.0.84 (https://guowubushi.net)';
const inFlightBarcodeLookups = new Map<string, Promise<ParsedNutritionResult | null>>();

export async function lookupFoodByBarcode(
  barcode: string,
  isZh = true
): Promise<ParsedNutritionResult | null> {
  const clean = String(barcode || '').replace(/\D+/g, '');
  if (!clean || clean.length < 6 || clean.length > 18) return null;

  const cached = await loadLocalBarcodeEntry(clean);
  if (cached) return cached;

  const reqKey = `${clean}:${isZh ? 'zh' : 'en'}`;
  const existing = inFlightBarcodeLookups.get(reqKey);
  if (existing) return existing;

  const job = (async (): Promise<ParsedNutritionResult | null> => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const resp = await fetch(
        `https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(clean)}.json`,
        {
          headers: {
            Accept: 'application/json',
            'User-Agent': OFF_USER_AGENT,
          },
          ...(controller ? { signal: controller.signal } : {}),
        }
      );
      if (!resp.ok || !isAcceptableJsonResponseHeaders(resp.headers, 2 * 1024 * 1024)) return null;
      const json = await resp.json();
      const parsed = parseOpenFoodFactsProduct(json, clean, isZh);
      if (parsed) {
        await saveLocalBarcodeEntry(clean, parsed);
      }
      return parsed;
    } catch {
      return null;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  })().finally(() => {
    inFlightBarcodeLookups.delete(reqKey);
  });

  inFlightBarcodeLookups.set(reqKey, job);
  return job;
}

export async function scanFoodPhotoForBarcodeOrLabel(
  uri: string,
  isZh = true
): Promise<FoodPhotoScanOutcome> {
  if (
    Platform.OS === 'web' ||
    !nativeVision?.scanFoodBarcodeAndLabel ||
    !uri ||
    typeof uri !== 'string' ||
    !uri.trim()
  ) {
    return {
      matched: null,
      barcodes: [],
      qrTexts: [],
      recognizedText: '',
      needsManualLabelFallback: true,
    };
  }

  try {
    const raw = await nativeVision.scanFoodBarcodeAndLabel(uri.trim());
    const rawBarcodes = Array.isArray(raw?.barcodes) ? raw.barcodes : [];
    const rawQrPayloads = Array.isArray(raw?.qrPayloads) ? raw.qrPayloads : [];
    const { barcodes, qrTexts } = extractBarcodeCandidates([
      ...rawBarcodes,
      ...rawQrPayloads,
    ]);
    const recognizedText = String(raw?.recognizedText || '').trim();

    for (const code of barcodes.slice(0, 3)) {
      const hit = await lookupFoodByBarcode(code, isZh);
      if (hit) {
        return {
          matched: hit,
          barcodes,
          qrTexts,
          recognizedText,
          needsManualLabelFallback: false,
        };
      }
    }

    const ocrResult = parseChineseNutritionLabelText(
      recognizedText,
      isZh
        ? barcodes.length > 0
          ? `包装食品 (${barcodes[0]})`
          : '营养成分表识别餐食'
        : barcodes.length > 0
        ? `Packaged Food (${barcodes[0]})`
        : 'Scanned Nutrition Label'
    );
    if (ocrResult) {
      const bound: ParsedNutritionResult = barcodes[0]
        ? { ...ocrResult, barcode: barcodes[0] }
        : ocrResult;
      if (barcodes[0]) {
        await saveLocalBarcodeEntry(barcodes[0], bound);
      }
      return {
        matched: bound,
        barcodes,
        qrTexts,
        recognizedText,
        needsManualLabelFallback: false,
      };
    }

    return {
      matched: null,
      barcodes,
      qrTexts,
      recognizedText,
      needsManualLabelFallback: true,
    };
  } catch {
    return {
      matched: null,
      barcodes: [],
      qrTexts: [],
      recognizedText: '',
      needsManualLabelFallback: true,
    };
  }
}
