import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Modal,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { SeasonalNutritionCard } from '../components/SeasonalNutritionCard';
import { CALORIE_REFERENCES, CALORIE_REFERENCES_EN, CALORIE_REFERENCES_ES, toZhHantCalorieRefText } from '../constants/achievements';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import { MEAL_QUALITY_TAG_META, computeMealQualityScore, toZhHantFastingRhythmText } from '../utils/fastingRhythm';
import {
  SATIETY_MEAL_PRESETS,
  computeMealSatietyScore,
  getDailySatietySummary,
  toZhHantMealSatietyText,
  type MealPresetCategory,
  type SatietyMealPreset,
} from '../utils/mealSatiety';
import { analyzeMealPhoto } from '../services/mealVision';
import { lookupFoodByBarcode, scanFoodPhotoForBarcodeOrLabel } from '../services/foodScanner';
import {
  buildYesterdayMealsToCopy,
  loadFavoriteMeals,
  parseChineseNutritionLabelText,
  saveLocalBarcodeEntry,
  toggleFavoriteMeal,
  toZhHantFoodOcrText,
  type FavoriteMealItem,
} from '../utils/foodBarcodeAndOcr';
import { toZhHantMealPhotoText, type MealPhotoAnalysisResult } from '../utils/mealPhotoAnalyzer';
import {
  REFEED_FOOD_LIBRARY,
  SEASONAL_REFEED_RECIPES,
  getSuggestedMealTypeForRefeed,
  scaleRefeedFood,
  searchRefeedFoods,
  toZhHantRefeedFoodText,
  type RefeedFoodCategory,
} from '../utils/refeedFoodLibrary';
import type { MealQualityTag, MealRecord } from '../types';
import { useResponsiveLayout } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { tx, txf } from '../i18n/uiPhrasebook';

export const MealsScreen: React.FC = React.memo(() => {
  const rl = useResponsiveLayout();
  const {
    t,
    todayMeals,
    mealRecords,
    todayCalories,
    settings,
    addMeal,
    removeMeal,
    refreshStats,
    colors,
    isDarkMode,
    language,
  } = useApp();
  const isZh = isChineseLanguage(language);
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantFastingRhythmText(s) : s);
  const zhSatiety = (s: string) => (isHant ? toZhHantMealSatietyText(s) : s);
  const zhRefeed = (s: string) => (isHant ? toZhHantRefeedFoodText(s) : s);
  const zhMealPhoto = (s: string) => (isHant ? toZhHantMealPhotoText(s) : s);
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#2D6A4F';
  const insets = useSafeAreaInsets();
  const [showAddModal, setShowAddModal] = useState(false);
  const [mealName, setMealName] = useState('');
  const [mealCalories, setMealCalories] = useState('');
  const [mealProtein, setMealProtein] = useState('');
  const mealCaloriesInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const mealProteinInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const [mealType, setMealType] = useState<MealRecord['type']>('lunch');
  const [mealPhotoUri, setMealPhotoUri] = useState<string | undefined>(undefined);
  const [failedPhotoUris, setFailedPhotoUris] = useState<Record<string, true>>({});
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [photoAnalysis, setPhotoAnalysis] = useState<MealPhotoAnalysisResult | null>(null);
  const [mealNotes, setMealNotes] = useState('');
  const [selectedTags, setSelectedTags] = useState<MealQualityTag[]>([]);
  const [presetCategory, setPresetCategory] = useState<MealPresetCategory>('pre_fast_lunch');
  const [refeedQuery, setRefeedQuery] = useState('');
  const [refeedCategory, setRefeedCategory] = useState<'all' | RefeedFoodCategory>('all');
  const [portionMultiplier, setPortionMultiplier] = useState<0.5 | 1 | 1.5>(1);
  const [favoriteMeals, setFavoriteMeals] = useState<FavoriteMealItem[]>([]);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanningBarcode, setScanningBarcode] = useState(false);
  const [scanStatusText, setScanStatusText] = useState('');
  const [scanAttribution, setScanAttribution] = useState<string | null>(null);
  const [scanDraftName, setScanDraftName] = useState('');
  const [scanDraftKcal, setScanDraftKcal] = useState('');
  const [scanDraftProtein, setScanDraftProtein] = useState('');
  const [scanDraftBarcode, setScanDraftBarcode] = useState('');
  const [scanDraftTags, setScanDraftTags] = useState<MealQualityTag[]>(['whole_food']);
  const [refreshing, setRefreshing] = useState(false);
  const [todayKey, setTodayKey] = useState(() => getLocalDateString());
  const [lastDeletedMeal, setLastDeletedMeal] = useState<MealRecord | null>(null);
  const undoDeleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittingMealRef = useRef(false);
  const scanBusyRef = useRef(false);
  const refreshingRef = useRef(false);
  const pickingPhotoRef = useRef(false);
  const photoAnalyzeSeqRef = useRef(0);
  const togglingFavoriteRef = useRef(false);
  const isMountedRef = useRef(true);

  useForegroundInterval(() => {
    const next = getLocalDateString();
    setTodayKey((prev) => (prev === next ? prev : next));
  }, 60000);

  useEffect(() => {
    let active = true;
    void loadFavoriteMeals()
      .then((items) => {
        if (active && isMountedRef.current) setFavoriteMeals(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (undoDeleteTimerRef.current) {
        clearTimeout(undoDeleteTimerRef.current);
        undoDeleteTimerRef.current = null;
      }
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    void Haptics.selectionAsync().catch(() => {});
    try {
      await refreshStats();
    } catch {
      /* ignore transient errors */
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  };

  const handleRemoveMeal = (meal: MealRecord) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    void Promise.resolve(removeMeal(meal.id)).catch(() => {});
    setLastDeletedMeal(meal);
    if (undoDeleteTimerRef.current) {
      clearTimeout(undoDeleteTimerRef.current);
    }
    undoDeleteTimerRef.current = setTimeout(() => {
      undoDeleteTimerRef.current = null;
      if (isMountedRef.current) {
        setLastDeletedMeal(null);
      }
    }, 6000);
  };

  const handleUndoDeleteMeal = async () => {
    if (!lastDeletedMeal || submittingMealRef.current) return;
    submittingMealRef.current = true;
    if (undoDeleteTimerRef.current) {
      clearTimeout(undoDeleteTimerRef.current);
      undoDeleteTimerRef.current = null;
    }
    const restored = lastDeletedMeal;
    setLastDeletedMeal(null);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await addMeal({
        time: restored.time,
        name: restored.name,
        calories: restored.calories,
        proteinGrams: restored.proteinGrams,
        satietyScore: restored.satietyScore,
        photoUri: restored.photoUri,
        type: restored.type,
        notes: restored.notes,
        qualityTags: restored.qualityTags,
      });
    } catch {
      if (isMountedRef.current) {
        setLastDeletedMeal(restored);
      }
    } finally {
      submittingMealRef.current = false;
    }
  };

  const yesterdayMeals = useMemo(
    () => buildYesterdayMealsToCopy(mealRecords, todayKey),
    [mealRecords, todayKey]
  );

  const runBarcodeOrLabelScan = async (source: 'camera' | 'library') => {
    if (scanBusyRef.current) return;
    scanBusyRef.current = true;
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!isMountedRef.current) return;
      if (!perm.granted) {
        if (isMountedRef.current) {
          Alert.alert(
            isHant ? '需要相機/相冊權限' : isZh ? '需要相机/相册权限' : tx(language, "Permission Required"),
            isHant ? '請在系統設置中開啟權限以識別食品條碼與營養成分表。' : isZh ? '请在系统设置中开启权限以识别食品条码与营养成分表。' : tx(language, "Enable permission to scan food packages.")
          );
        }
        return;
      }
      const res =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!isMountedRef.current || res.canceled || !res.assets?.[0]?.uri) return;

      setScanningBarcode(true);
      setScanStatusText(isHant ? '正在識別條形碼 / 二維碼與包裝營養成分表…' : isZh ? '正在识别条形码 / 二维码与包装营养成分表…' : tx(language, "Scanning barcode & nutrition label…"));
      setScanAttribution(null);
      const outcome = await scanFoodPhotoForBarcodeOrLabel(res.assets[0].uri, isZh);
      if (!isMountedRef.current) return;
      if (outcome.barcodes[0]) {
        setBarcodeInput(outcome.barcodes[0]);
        setScanDraftBarcode(outcome.barcodes[0]);
      }
      if (outcome.matched) {
        setScanDraftName(isHant ? toZhHantFoodOcrText(outcome.matched.name) : outcome.matched.name);
        setScanDraftKcal(String(outcome.matched.calories));
        setScanDraftProtein(String(outcome.matched.proteinGrams));
        setScanDraftTags(outcome.matched.qualityTags);
        setScanAttribution(outcome.matched.attribution || null);
        setScanStatusText(
          outcome.matched.source === 'open_food_facts'
            ? isHant
              ? '✅ 已命中 Open Food Facts 公開庫'
              : isZh
              ? '✅ 已命中 Open Food Facts 公开库'
              : tx(language, "✅ Matched Open Food Facts")
            : outcome.matched.source === 'local_cache'
            ? isHant
              ? '✅ 已命中本機條碼記憶庫'
              : isZh
              ? '✅ 已命中本机条码记忆库'
              : tx(language, "✅ Matched local barcode cache")
            : isHant
            ? '✅ 已在本機離線解析背面營養成分表（千焦已自動轉千卡）'
            : isZh
            ? '✅ 已在本机离线解析背面营养成分表（千焦已自动转千卡）'
            : tx(language, "✅ Parsed nutrition table on-device")
        );
      } else {
        setScanStatusText(
          outcome.barcodes.length > 0
            ? isHant
              ? `已掃出條碼 ${outcome.barcodes[0]}（國內小眾商品暫未收錄）。請拍背面「營養成分表」或下方直接填寫，保存後本機永久記住該條碼！`
              : isZh
              ? `已扫出条码 ${outcome.barcodes[0]}（国内小众商品暂未收录）。请拍背面“营养成分表”或下方直接填写，保存后本机永久记住该条码！`
              : txf(language, "Detected {0} (not in public DB). Snap the nutrition label or enter values to cache locally.", outcome.barcodes[0])
            : outcome.recognizedText
            ? isHant
              ? '已提取圖片文字，請在下方補充熱量與蛋白（保存可記入餐食）。'
              : isZh
              ? '已提取图片文字，请在下方补充热量与蛋白（保存可记入餐食）。'
              : tx(language, "Text extracted—adjust calories & protein below.")
            : isHant
            ? '未看清條碼或營養表文字，可對準食品背面營養成分表重拍，或手動輸入 69 開頭條碼。'
            : isZh
            ? '未看清条码或营养表文字，可对准食品背面营养成分表重拍，或手动输入 69 开头条码。'
            : tx(language, "Could not read barcode/label clearly. Retake closeup or enter barcode.")
        );
        const ocrFallback = parseChineseNutritionLabelText(outcome.recognizedText);
        if (ocrFallback) {
          setScanDraftName(isHant ? toZhHantFoodOcrText(ocrFallback.name) : ocrFallback.name);
          setScanDraftKcal(String(ocrFallback.calories));
          setScanDraftProtein(String(ocrFallback.proteinGrams));
          setScanDraftTags(ocrFallback.qualityTags);
        }
      }
    } catch {
      /* ignore transient errors */
    } finally {
      scanBusyRef.current = false;
      if (isMountedRef.current) {
        setScanningBarcode(false);
      }
    }
  };

  const handleManualBarcodeLookup = async () => {
    const clean = barcodeInput.replace(/\D+/g, '');
    if (clean.length < 8) {
      Alert.alert(isZh ? '提示' : tx(language, "Notice"), isHant ? '請輸入至少 8 位食品條形碼數字（如 690...）' : isZh ? '请输入至少 8 位食品条形码数字（如 690...）' : tx(language, "Enter at least 8 digits."));
      return;
    }
    if (scanBusyRef.current) return;
    scanBusyRef.current = true;
    setScanningBarcode(true);
    setScanDraftBarcode(clean);
    setScanStatusText(isHant ? '正在本機緩存與 Open Food Facts 查詢…' : isZh ? '正在本机缓存与 Open Food Facts 查询…' : tx(language, "Looking up barcode…"));
    try {
      const hit = await lookupFoodByBarcode(clean, isZh);
      if (!isMountedRef.current) return;
      if (hit) {
        setScanDraftName(hit.name);
        setScanDraftKcal(String(hit.calories));
        setScanDraftProtein(String(hit.proteinGrams));
        setScanDraftTags(hit.qualityTags);
        setScanAttribution(hit.attribution || null);
        setScanStatusText(
          hit.source === 'local_cache'
            ? isHant ? '✅ 已命中本機條碼緩存' : isZh ? '✅ 已命中本机条码缓存' : tx(language, "✅ Local cache hit")
            : isZh ? '✅ 已命中 Open Food Facts' : tx(language, "✅ Open Food Facts hit")
        );
      } else {
        setScanAttribution(null);
        setScanStatusText(
          isHant
            ? `未查到 ${clean}。可點上方「拍照識營養表」直接拍背面，保存後本機下次掃碼秒出！`
            : isZh
            ? `未查到 ${clean}。可点上方「拍照识营养表」直接拍背面，保存后本机下次扫码秒出！`
            : txf(language, "No match for {0}. Snap the nutrition facts label to cache locally!", clean)
        );
      }
    } catch {
      /* ignore transient errors */
    } finally {
      scanBusyRef.current = false;
      if (isMountedRef.current) {
        setScanningBarcode(false);
      }
    }
  };

  const searchedRefeedFoods = useMemo(
    () => searchRefeedFoods(refeedQuery, refeedCategory),
    [refeedQuery, refeedCategory]
  );

  const seasonalRefeedRecipe = useMemo(() => {
    const month = new Date().getMonth() + 1;
    const key = month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';
    return SEASONAL_REFEED_RECIPES.find((r) => r.seasonKey === key) || SEASONAL_REFEED_RECIPES[0];
  }, [todayKey]);

  const formattedTodayHeader = useMemo(() => {
    const loc = isHant ? 'zh-TW' : isZh ? 'zh-CN' : language;
    try {
      return new Intl.DateTimeFormat(loc, {
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString(loc);
    }
  }, [isHant, isZh, language, todayKey]);

  const applyPhotoAnalysisResult = (analysis: MealPhotoAnalysisResult) => {
    const dish = analysis.primaryDish;
    setMealName(isZh ? zhMealPhoto(dish.nameZh) : isEs ? dish.nameEs : tx(language, dish.nameEn));
    setMealCalories(String(dish.calories));
    setMealProtein(String(dish.proteinGrams));
    setMealType(dish.mealType);
    setSelectedTags(dish.qualityTags);
  };

  const markPhotoUriFailed = useCallback((uri?: string) => {
    if (!uri) return;
    setFailedPhotoUris((prev) => (prev[uri] ? prev : { ...prev, [uri]: true }));
  }, []);

  const runOnDeviceVisionForUri = async (uri: string) => {
    const seq = ++photoAnalyzeSeqRef.current;
    setFailedPhotoUris((prev) => {
      if (!prev[uri]) return prev;
      const next = { ...prev };
      delete next[uri];
      return next;
    });
    setMealPhotoUri(uri);
    setAnalyzingPhoto(true);
    setPhotoAnalysis(null);
    try {
      const analysis = await analyzeMealPhoto(uri);
      if (!isMountedRef.current || seq !== photoAnalyzeSeqRef.current) return;
      setPhotoAnalysis(analysis);
      applyPhotoAnalysisResult(analysis);
    } catch {
      /* ignore transient errors */
    } finally {
      if (isMountedRef.current && seq === photoAnalyzeSeqRef.current) {
        setAnalyzingPhoto(false);
      }
    }
  };

  const satietySummary = useMemo(
    () => getDailySatietySummary(todayMeals, settings.dailyProteinGoalGrams || 70),
    [todayMeals, settings.dailyProteinGoalGrams]
  );

  const recentPhotos = useMemo(
    () =>
      mealRecords
        .filter((m) => Boolean(m.photoUri) && !failedPhotoUris[m.photoUri!])
        .slice(-8)
        .reverse(),
    [mealRecords, failedPhotoUris]
  );

  const filteredPresets = useMemo(
    () => SATIETY_MEAL_PRESETS.filter((p) => p.category === presetCategory),
    [presetCategory]
  );

  const pickMealPhoto = async (source: 'camera' | 'library') => {
    if (pickingPhotoRef.current) return;
    pickingPhotoRef.current = true;
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!isMountedRef.current) return;
        if (!perm.granted) {
          Alert.alert(
            isHant ? '需要相機權限' : isZh ? '需要相机权限' : isEs ? 'Permiso de Cámara' : tx(language, "Camera Permission Needed"),
            isHant
              ? '請在系統設置中開啟相機權限以便拍照記錄餐食。'
              : isZh
              ? '请在系统设置中开启相机权限以便拍照记录餐食。'
              : isEs
              ? 'Habilita la cámara en Ajustes para fotografiar tus comidas.'
              : tx(language, "Enable camera access in Settings to snap a quick meal photo.")
          );
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          allowsEditing: true,
          aspect: [4, 3],
        });
        if (!isMountedRef.current) return;
        if (!res.canceled && res.assets?.[0]?.uri) {
          void Haptics.selectionAsync().catch(() => {});
          await runOnDeviceVisionForUri(res.assets[0].uri);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!isMountedRef.current) return;
        if (!perm.granted) {
          Alert.alert(
            isHant ? '需要相冊權限' : isZh ? '需要相册权限' : isEs ? 'Permiso de Galería' : tx(language, "Photo Library Permission Needed"),
            isHant
              ? '請在系統設置中允許訪問相冊以選擇餐食照片。'
              : isZh
              ? '请在系统设置中允许访问相册以选择餐食照片。'
              : isEs
              ? 'Permite el acceso a fotos para elegir imágenes de tu comida.'
              : tx(language, "Allow photo library access in Settings to attach a meal photo.")
          );
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          allowsEditing: true,
          aspect: [4, 3],
        });
        if (!isMountedRef.current) return;
        if (!res.canceled && res.assets?.[0]?.uri) {
          void Haptics.selectionAsync().catch(() => {});
          await runOnDeviceVisionForUri(res.assets[0].uri);
        }
      }
    } catch (error) {
      if (__DEV__) console.warn('pickMealPhoto failed:', error);
    } finally {
      pickingPhotoRef.current = false;
    }
  };

  const handleQuickPresetAdd = async (preset: SatietyMealPreset) => {
    if (submittingMealRef.current) return;
    submittingMealRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const name = isZh ? zhSatiety(preset.nameZh) : isEs ? preset.nameEs : tx(language, preset.nameEn);
      const score = computeMealSatietyScore({
        proteinGrams: preset.proteinGrams,
        calories: preset.calories,
        qualityTags: preset.qualityTags,
      });
      await addMeal({
        time,
        name,
        calories: preset.calories,
        proteinGrams: preset.proteinGrams,
        satietyScore: score,
        type: preset.mealType,
        notes: isZh ? zhSatiety(preset.tipZh) : isEs ? preset.tipEs : tx(language, preset.tipEn),
        qualityTags: preset.qualityTags,
      });
    } catch {
      /* ignore transient errors */
    } finally {
      submittingMealRef.current = false;
    }
  };

  const parsedCalInput = Number(mealCalories.trim().replace(',', '.'));
  const canSubmitMeal = Boolean(mealName.trim() && Number.isFinite(parsedCalInput) && parsedCalInput > 0);

  const handleAddMeal = async () => {
    if (!canSubmitMeal || submittingMealRef.current) return;
    submittingMealRef.current = true;
    try {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const cal = Math.max(0, Math.min(20000, Math.round(parsedCalInput || 0)));
      const parsedProteinInput = mealProtein.trim()
        ? Number(mealProtein.trim().replace(',', '.'))
        : Number.NaN;
      const protein =
        Number.isFinite(parsedProteinInput) && parsedProteinInput >= 0
          ? Math.min(1000, Math.round(parsedProteinInput))
          : undefined;
      const tags = selectedTags.length > 0 ? selectedTags : undefined;
      const satietyScore = computeMealSatietyScore({
        proteinGrams: protein,
        calories: cal,
        qualityTags: tags,
      });

      await addMeal({
        time,
        name: mealName.trim(),
        calories: cal,
        proteinGrams: protein,
        satietyScore,
        photoUri: mealPhotoUri,
        type: mealType,
        notes: mealNotes || undefined,
        qualityTags: tags,
      });
      if (!isMountedRef.current) return;

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setMealName('');
      setMealCalories('');
      setMealProtein('');
      setMealPhotoUri(undefined);
      setPhotoAnalysis(null);
      setMealNotes('');
      setSelectedTags([]);
      setShowAddModal(false);
    } catch {
      /* ignore transient errors */
    } finally {
      submittingMealRef.current = false;
    }
  };

  const handleQuickAdd = (name: string, calories: number) => {
    void Haptics.selectionAsync().catch(() => {});
    setMealName(name);
    setMealCalories(calories.toString());
  };

  const getMealTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      breakfast: t.breakfast,
      lunch: t.lunch,
      dinner: t.dinner,
      snack: t.snack,
    };
    return labels[type] || type;
  };

  const todayMealCards = todayMeals.map((meal) => {
    const quality = computeMealQualityScore(meal.qualityTags);
    return (
      <Card key={meal.id} style={styles.mealCard}>
        <View style={styles.mealHeader}>
          <Text style={[styles.mealName, { color: colors.text, flex: 1, marginRight: 8 }]} numberOfLines={1}>
            {meal.name}
          </Text>
          <Text style={[styles.mealCalories, { color: colors.textSecondary }]}>
            {meal.calories} kcal{typeof meal.proteinGrams === 'number' ? ` · ${meal.proteinGrams}g` : ''}
          </Text>
        </View>
        {meal.photoUri && !failedPhotoUris[meal.photoUri] && (
          <Image
            accessible
            accessibilityIgnoresInvertColors
            accessibilityLabel={meal.name || t.mealName}
            source={{ uri: meal.photoUri }}
            onError={() => markPhotoUriFailed(meal.photoUri)}
            style={{ width: '100%', height: 132, borderRadius: 12, marginBottom: 8, backgroundColor: colors.backgroundSecondary }}
            resizeMode="cover"
          />
        )}
        <View style={[styles.mealDetails, { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }]}>
          <Text style={[styles.mealTime, { color: colors.textLight }]}>{meal.time}</Text>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 6,
              backgroundColor: safeHexAlpha(quality.color, '1C'),
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '800', color: quality.color }}>
              {isZh ? zhText(quality.labelZh) : isEs ? quality.labelEs : tx(language, quality.labelEn)}
            </Text>
          </View>
          {typeof meal.satietyScore === 'number' && (
            <View
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 6,
                backgroundColor: safeHexAlpha(primaryHex, '18'),
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary }}>
                {isHant ? `飽腹 ${meal.satietyScore}分` : isZh ? `饱腹 ${meal.satietyScore}分` : txf(language, "Satiety {0}", meal.satietyScore)}
              </Text>
            </View>
          )}
          {meal.notes && <Text style={[styles.mealNotes, { color: colors.textSecondary }]}>{meal.notes}</Text>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
          {(() => {
            const isMealFav = favoriteMeals.some(
              (f) => f.name.trim().toLowerCase() === meal.name.trim().toLowerCase()
            );
            const favBtnLabel = isMealFav
              ? isHant ? '★ 已收藏常吃' : isZh ? '★ 已收藏常吃' : tx(language, "★ Favorited")
              : isHant ? '☆ 設為常吃' : isZh ? '☆ 设为常吃' : tx(language, "☆ Favorite");
            return (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={favBtnLabel}
                accessibilityState={{ selected: isMealFav }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: safeHexAlpha(colors.primary, '40'),
                  backgroundColor: safeHexAlpha(colors.primary, '10'),
                }}
                onPress={async () => {
                  if (togglingFavoriteRef.current) return;
                  togglingFavoriteRef.current = true;
                  void Haptics.selectionAsync().catch(() => {});
                  try {
                    const next = await toggleFavoriteMeal(favoriteMeals, {
                      name: meal.name,
                      calories: meal.calories,
                      proteinGrams: meal.proteinGrams,
                      qualityTags: meal.qualityTags || ['whole_food'],
                    });
                    if (isMountedRef.current) {
                      setFavoriteMeals(next);
                    }
                  } catch {
                    // Ignore transient storage toggle error
                  } finally {
                    togglingFavoriteRef.current = false;
                  }
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary }}>
                  {favBtnLabel}
                </Text>
              </TouchableOpacity>
            );
          })()}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t.delete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={[
              styles.deleteButton,
              {
                backgroundColor: safeHexAlpha(colors.error, '1A', '#D94F4F'),
                borderColor: safeHexAlpha(colors.error, '44', '#D94F4F'),
                borderWidth: 1,
              },
            ]}
            onPress={() => handleRemoveMeal(meal)}
          >
            <Text style={[styles.deleteButtonText, { color: colors.error }]}>{t.delete}</Text>
          </TouchableOpacity>
        </View>
      </Card>
    );
  });

  const remainingCalories = settings.dailyCalorieGoal - todayCalories;
  const isOverGoal = todayCalories > settings.dailyCalorieGoal;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.card}
        />
      }
      contentContainerStyle={[
        styles.content,
        {
          maxWidth: rl.isDualColumn ? Math.min(rl.contentMaxWidth, 860) : rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
          paddingBottom: Math.max(28, insets.bottom + 20),
          ...(rl.isCompactHeight ? { paddingTop: 12 } : {}),
        },
      ]}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t.meals}</Text>
        <Text style={[styles.date, { color: colors.textSecondary }]}>
          {formattedTodayHeader}
        </Text>
      </View>

      <SeasonalNutritionCard />

      <Card style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Text style={{ flex: 1, flexShrink: 1, fontSize: 14, fontWeight: '800', color: colors.text }}>
            {isHant ? `🍲 當季破斷食復食推薦 · ${zhRefeed(seasonalRefeedRecipe.titleZh)}` : isZh ? `🍲 当季破断食复食推荐 · ${seasonalRefeedRecipe.titleZh}` : `🍲 ${tx(language, seasonalRefeedRecipe.titleEn)}`}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '一鍵記此餐' : isZh ? '一键记此餐' : tx(language, "+ Quick Log")}
            onPress={async () => {
              if (submittingMealRef.current) return;
              submittingMealRef.current = true;
              void Haptics.selectionAsync().catch(() => {});
              try {
                const qualityTags: MealQualityTag[] = ['protein', 'whole_food'];
                await addMeal({
                  name: isZh ? zhRefeed(seasonalRefeedRecipe.titleZh) : tx(language, seasonalRefeedRecipe.titleEn),
                  calories: seasonalRefeedRecipe.calories,
                  proteinGrams: seasonalRefeedRecipe.proteinGrams,
                  satietyScore: computeMealSatietyScore({
                    proteinGrams: seasonalRefeedRecipe.proteinGrams,
                    calories: seasonalRefeedRecipe.calories,
                    qualityTags,
                  }),
                  type: getSuggestedMealTypeForRefeed(),
                  time: new Date().toTimeString().slice(0, 5),
                  qualityTags,
                });
              } catch {
                /* ignore transient errors */
              } finally {
                submittingMealRef.current = false;
              }
            }}
            style={{
              flexShrink: 0,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: safeHexAlpha(colors.primary, '1A'),
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary }} numberOfLines={1}>
              {isHant ? '+ 一鍵記此餐' : isZh ? '+ 一键记此餐' : tx(language, "+ Quick Log")}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textSecondary, marginBottom: 4 }}>
          {isZh ? zhRefeed(seasonalRefeedRecipe.ingredientsZh) : tx(language, seasonalRefeedRecipe.ingredientsEn)}
        </Text>
        <Text style={{ fontSize: 11.5, color: colors.primary }}>
          {isZh ? zhRefeed(seasonalRefeedRecipe.tipZh) : tx(language, seasonalRefeedRecipe.tipEn)}
        </Text>

        <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.divider, gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text, flex: 1 }}>
              {isHant ? `🔍 中餐 / 素齋 / 輕食快搜庫 (${REFEED_FOOD_LIBRARY.length} 項)` : isZh ? `🔍 中餐 / 素斋 / 轻食快搜库 (${REFEED_FOOD_LIBRARY.length} 项)` : tx(language, "🔍 Clean Refeed Food Search")}
            </Text>
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4 }}>
              {([0.5, 1, 1.5] as const).map((mult) => {
                const active = portionMultiplier === mult;
                const portionLabel = isZh ? `${mult}份` : `${mult}×`;
                return (
                  <TouchableOpacity
                    key={mult}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={portionLabel}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setPortionMultiplier(mult);
                    }}
                    style={{
                      paddingHorizontal: 7,
                      paddingVertical: 3,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
                    }}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '800', fontVariant: ['tabular-nums'], color: active ? colors.primary : colors.textSecondary }}>
                      {portionLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 10,
              paddingHorizontal: 10,
              backgroundColor: colors.backgroundSecondary,
            }}
          >
            <TextInput
              value={refeedQuery}
              onChangeText={setRefeedQuery}
              maxLength={60}
              placeholder={isHant ? '搜豆腐、鱸魚、羅漢齋、小米粥、牛肉...' : isZh ? '搜豆腐、鲈鱼、罗汉斋、小米粥、牛肉...' : tx(language, "Search tofu, bass, broth, eggs...")}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '搜尋開食食材' : isZh ? '搜索开食食材' : tx(language, "Search tofu, bass, broth, eggs...")}
              autoCorrect={false}
              spellCheck={false}
              autoCapitalize="none"
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
              style={{
                flex: 1,
                paddingVertical: 7,
                color: colors.text,
                fontSize: 13,
              }}
            />
            {refeedQuery.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '清除搜尋' : isZh ? '清除搜索' : tx(language, 'Clear search')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setRefeedQuery('');
                }}
                style={{ paddingHorizontal: 4, paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {([
              { id: 'all' as const, zh: '全部', zhHant: '全部', en: 'All' },
              { id: 'chinese_home' as const, zh: '家常中餐', zhHant: '家常中餐', en: 'Chinese' },
              { id: 'vegetarian' as const, zh: '素斋高纤', zhHant: '素齋高纖', en: 'Vegan' },
              { id: 'protein_clean' as const, zh: '高蛋白', zhHant: '高蛋白', en: 'Protein' },
              { id: 'broth_drink' as const, zh: '暖汤温饮', zhHant: '暖湯溫飲', en: 'Broth' },
            ]).map((cat) => {
              const active = refeedCategory === cat.id;
              const catLabel = isHant ? cat.zhHant : isZh ? cat.zh : tx(language, cat.en);
              return (
                <TouchableOpacity
                  key={cat.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={catLabel}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setRefeedCategory(cat.id);
                  }}
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 999,
                    borderWidth: 1,
                    backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                    borderColor: active ? colors.primary : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                    {catLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {searchedRefeedFoods.slice(0, 12).map((food) => {
              const scaled = scaleRefeedFood(food, portionMultiplier);
              return (
                <TouchableOpacity
                  key={food.id}
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? zhRefeed(food.nameZh) : tx(language, food.nameEn)}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setMealName((isZh ? zhRefeed(food.nameZh) : tx(language, food.nameEn)) + (isZh ? scaled.labelSuffixZh : tx(language, scaled.labelSuffixEn)));
                    setMealCalories(String(scaled.calories));
                    setMealProtein(String(scaled.proteinGrams));
                    setMealType(getSuggestedMealTypeForRefeed());
                    setSelectedTags(food.qualityTags);
                    setShowAddModal(true);
                  }}
                  style={{
                    width: 156,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.backgroundSecondary,
                    padding: 10,
                    gap: 4,
                  }}
                >
                  <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '800', color: colors.text }}>
                    {(isZh ? zhRefeed(food.nameZh) : tx(language, food.nameEn)) + (isZh ? scaled.labelSuffixZh : tx(language, scaled.labelSuffixEn))}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                    {isZh
                      ? `${scaled.calories} kcal · 蛋白 ${scaled.proteinGrams}g`
                      : `${scaled.calories} kcal · ${scaled.proteinGrams}g ${tx(language, 'Protein (g)').replace(/\s*[(\uff08].*?[)\uff09]/, '').trim()}`}
                  </Text>
                  <Text numberOfLines={2} style={{ fontSize: 10.5, color: colors.textSecondary }}>
                    {isZh ? zhRefeed(food.refeedTipZh) : tx(language, food.refeedTipEn)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Card>

      {(favoriteMeals.length > 0 || yesterdayMeals.length > 0) && (
        <Card style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, flex: 1, flexShrink: 1 }}>
              {isHant ? '⭐ 我的常吃餐 & 昨日復記' : isZh ? '⭐ 我的常吃餐 & 昨日复记' : tx(language, "⭐ Favorites & Yesterday")}
            </Text>
            {yesterdayMeals.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? `🔁 一鍵復記昨日(${yesterdayMeals.length}項)` : isZh ? `🔁 一键复记昨日(${yesterdayMeals.length}项)` : txf(language, "🔁 Re-log Yesterday ({0})", yesterdayMeals.length)}
                onPress={async () => {
                  if (submittingMealRef.current) return;
                  submittingMealRef.current = true;
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                  try {
                    const nowStr = new Date().toTimeString().slice(0, 5);
                    for (const ym of yesterdayMeals) {
                      await addMeal({
                        name: ym.name,
                        calories: ym.calories,
                        proteinGrams: ym.proteinGrams,
                        satietyScore: computeMealSatietyScore({
                          proteinGrams: ym.proteinGrams,
                          calories: ym.calories,
                          qualityTags: ym.qualityTags,
                        }),
                        type: ym.type,
                        time: nowStr,
                        qualityTags: ym.qualityTags,
                      });
                    }
                  } catch {
                    /* ignore transient errors */
                  } finally {
                    submittingMealRef.current = false;
                  }
                }}
                style={{
                  flexShrink: 0,
                  maxWidth: rl.isNarrowCover ? '52%' : '58%',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 10,
                  backgroundColor: safeHexAlpha(colors.primary, '18'),
                }}
              >
                <Text
                  style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {isHant ? `🔁 一鍵復記昨日(${yesterdayMeals.length}項)` : isZh ? `🔁 一键复记昨日(${yesterdayMeals.length}项)` : txf(language, "🔁 Re-log Yesterday ({0})", yesterdayMeals.length)}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {favoriteMeals.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {favoriteMeals.map((fav) => (
                <TouchableOpacity
                  key={fav.id}
                  accessibilityRole="button"
                  accessibilityLabel={fav.name}
                  onPress={async () => {
                    if (submittingMealRef.current) return;
                    submittingMealRef.current = true;
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    try {
                      await addMeal({
                        name: fav.name,
                        calories: fav.calories,
                        proteinGrams: fav.proteinGrams,
                        satietyScore: computeMealSatietyScore({
                          proteinGrams: fav.proteinGrams,
                          calories: fav.calories,
                          qualityTags: fav.qualityTags,
                        }),
                        type: getSuggestedMealTypeForRefeed(),
                        time: new Date().toTimeString().slice(0, 5),
                        qualityTags: fav.qualityTags,
                      });
                    } catch {
                      /* ignore transient errors */
                    } finally {
                      submittingMealRef.current = false;
                    }
                  }}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 8,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: safeHexAlpha(colors.primary, '36'),
                    backgroundColor: safeHexAlpha(colors.primary, '0C'),
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.text }}>{fav.name}</Text>
                  <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '700' }}>
                    {`${fav.calories} kcal${typeof fav.proteinGrams === 'number' ? ` · ${fav.proteinGrams}g` : ''}${isHant ? ' · +記' : isZh ? ' · +记' : ' · +'}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              {isHant
                ? '在下方已記餐食卡片點「☆ 設為常吃」，下次打開一秒復記。'
                : isZh
                ? '在下方已记餐食卡片点「☆ 设为常吃」，下次打开一秒复记。'
                : tx(language, "Tap Favorite on any logged meal below for 1-tap logging.")}
            </Text>
          )}
        </Card>
      )}

      <Card style={styles.summaryCard}>
        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t.totalCalories}</Text>
        <View style={styles.calorieRow}>
          <Text
            style={[styles.calorieAmount, { color: isOverGoal ? colors.error : colors.warning }, isOverGoal && styles.calorieOver]}
          >
            {todayCalories}
          </Text>
          <Text style={[styles.calorieSeparator, { color: colors.textSecondary }]}> / </Text>
          <Text style={[styles.calorieGoal, { color: colors.textLight }]}>{settings.dailyCalorieGoal}</Text>
        </View>
        <Text style={[styles.remainingLabel, { color: isOverGoal ? colors.error : colors.success }]}>
          {isOverGoal ? t.overGoal : t.remainingCalories}: {Math.abs(remainingCalories)} kcal
        </Text>

        {/* Protein & Satiety Readiness Bar */}
        <View style={{ width: '100%', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Text style={{ flex: 1, flexShrink: 1, fontSize: 12.5, fontWeight: '800', color: colors.text }} numberOfLines={1}>
              {isHant
                ? `💪 蛋白進食 ${satietySummary.totalProteinGrams}g / ${satietySummary.proteinGoalGrams}g`
                : isZh
                ? `💪 蛋白进食 ${satietySummary.totalProteinGrams}g / ${satietySummary.proteinGoalGrams}g`
                : isEs
                ? `💪 Proteína ${satietySummary.totalProteinGrams}g / ${satietySummary.proteinGoalGrams}g`
                : txf(language, "💪 Protein {0}g / {1}g", satietySummary.totalProteinGrams, satietySummary.proteinGoalGrams)}
            </Text>
            <View style={{ flexShrink: 0, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: safeHexAlpha(colors.primary, '1C') }}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }} numberOfLines={1}>
                {isHant ? `飽腹評級 ${satietySummary.grade}` : isZh ? `饱腹评级 ${satietySummary.grade}` : txf(language, "Satiety {0}", satietySummary.grade)}
              </Text>
            </View>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.backgroundSecondary, overflow: 'hidden' }}>
            <View
              style={{
                width: `${satietySummary.proteinGoalProgressPct}%`,
                height: '100%',
                backgroundColor: satietySummary.preFastReady ? colors.success : colors.primary,
                borderRadius: 4,
              }}
            />
          </View>
          <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 6 }}>
            {isZh ? zhSatiety(satietySummary.messageZh) : isEs ? satietySummary.messageEs : tx(language, satietySummary.messageEn)}
          </Text>
        </View>
      </Card>

      {/* 3-Second High-Satiety Preset Strip */}
      <Card style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Text style={{ flex: 1, flexShrink: 1, fontSize: 14, fontWeight: '800', color: colors.text }} numberOfLines={1}>
            {isHant ? '⚡ 3秒快記 · 東方飽腹餐單' : isZh ? '⚡ 3秒快记 · 东方饱腹餐单' : isEs ? '⚡ Registro en 3s · Platos Saciedad' : tx(language, "⚡ 3-Sec Satiety Presets")}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, flexShrink: 0 }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '掃碼/營養表' : isZh ? '扫码/营养表' : tx(language, "Barcode/OCR")}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setScanStatusText('');
                setScanAttribution(null);
                setShowBarcodeModal(true);
              }}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 12,
                backgroundColor: safeHexAlpha(colors.primary, '14'),
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }} numberOfLines={1}>
                📷 {isHant ? '掃碼/營養表' : isZh ? '扫码/营养表' : tx(language, "Barcode/OCR")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '拍餐盤' : isZh ? '拍餐盘' : isEs ? 'Foto' : tx(language, "Snap")}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowAddModal(true);
                void pickMealPhoto('camera');
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 12,
                backgroundColor: safeHexAlpha(colors.primary, '18'),
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }} numberOfLines={1}>
                📸 {isHant ? '拍餐盤' : isZh ? '拍餐盘' : isEs ? 'Foto' : tx(language, "Snap")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
          {([
            { id: 'pre_fast_lunch', zh: '封斋正餐', zhHant: '封齋正餐', en: 'Pre-Fast', es: 'Pre-Ayuno' },
            { id: 'gentle_refeed', zh: '温和复食', zhHant: '溫和復食', en: 'Refeed', es: 'Suave' },
            { id: 'light_snack', zh: '轻量加餐', zhHant: '輕量加餐', en: 'Snack', es: 'Ligero' },
          ] as const).map((cat) => {
            const active = presetCategory === cat.id;
            const catLabel = isHant ? cat.zhHant : isZh ? cat.zh : isEs ? cat.es : tx(language, cat.en);
            return (
              <TouchableOpacity
                key={cat.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={catLabel}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setPresetCategory(cat.id);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 6,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? colors.primary : colors.textSecondary }}>
                  {catLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {filteredPresets.map((preset) => (
              <TouchableOpacity
                key={preset.id}
                accessibilityRole="button"
                accessibilityLabel={isZh ? zhSatiety(preset.nameZh) : isEs ? preset.nameEs : tx(language, preset.nameEn)}
                onPress={() => void handleQuickPresetAdd(preset)}
                style={{
                  width: 152,
                  padding: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }} numberOfLines={1}>
                  {preset.icon} {isZh ? zhSatiety(preset.nameZh) : isEs ? preset.nameEs : tx(language, preset.nameEn)}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary, marginTop: 4 }}>
                  {preset.calories} kcal · {preset.proteinGrams}g {isZh ? '蛋白' : 'pro'}
                </Text>
                <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 3 }} numberOfLines={2}>
                  {isZh ? zhSatiety(preset.tipZh) : isEs ? preset.tipEs : tx(language, preset.tipEn)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </Card>

      {recentPhotos.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text, marginBottom: 8 }}>
            📷 {isHant ? '最近餐盤相冊' : isZh ? '最近餐盘相册' : isEs ? 'Galería Reciente' : tx(language, "Recent Plate Album")}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {recentPhotos.map((m) => (
                <View key={m.id} style={{ width: 84 }}>
                  <Image
                    accessible
                    accessibilityIgnoresInvertColors
                    accessibilityLabel={m.name || t.mealName}
                    source={{ uri: m.photoUri }}
                    onError={() => markPhotoUriFailed(m.photoUri)}
                    style={{ width: 84, height: 64, borderRadius: 10, backgroundColor: colors.backgroundSecondary }}
                  />
                  <Text style={{ fontSize: 10.5, color: colors.textSecondary, marginTop: 3 }} numberOfLines={1}>
                    {m.name}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </Card>
      )}

      {lastDeletedMeal && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: safeHexAlpha(colors.primary, '55'),
            backgroundColor: safeHexAlpha(colors.primary, '14'),
            marginBottom: 12,
          }}
        >
          <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: colors.text }} numberOfLines={1}>
            {isHant ? `已刪除「${lastDeletedMeal.name}」` : isZh ? `已删除「${lastDeletedMeal.name}」` : txf(language, 'Deleted {0}', lastDeletedMeal.name)}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '撤銷' : isZh ? '撤销' : tx(language, 'Undo')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => void handleUndoDeleteMeal()}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: colors.primary,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
              {isHant ? '撤銷' : isZh ? '撤销' : tx(language, 'Undo')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {todayMeals.length > 0 ? (
        <View style={styles.mealsContainer}>{todayMealCards}</View>
      ) : (
        <Card style={styles.emptyCard}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t.noMealsToday}</Text>
        </Card>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t.addMeal}
        style={[styles.addButton, { backgroundColor: colors.primary }]}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          setShowAddModal(true);
        }}
      >
        <Text style={styles.addButtonText}>+ {t.addMeal}</Text>
      </TouchableOpacity>

      {showAddModal && (
      <Modal
        visible={showAddModal}
        transparent
        statusBarTranslucent
        animationType="slide"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowAddModal(false)}
          />
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.card,
                maxWidth: rl.modalMaxWidth,
                width: '100%',
                alignSelf: 'center',
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
              rl.isDualColumn && {
                borderRadius: 22,
                marginBottom: Math.max(20, insets.bottom + 12),
              },
            ]}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{t.addMeal}</Text>

              <TextInput
                style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                placeholder={t.mealName}
                placeholderTextColor={colors.textLight}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                accessibilityLabel={t.mealName}
                value={mealName}
                onChangeText={setMealName}
                maxLength={80}
                returnKeyType="next"
                onSubmitEditing={() => mealCaloriesInputRef.current?.focus()}
              />

              <TextInput
                ref={mealCaloriesInputRef}
                style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                placeholder={t.calories}
                placeholderTextColor={colors.textLight}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                accessibilityLabel={t.calories}
                value={mealCalories}
                onChangeText={setMealCalories}
                maxLength={8}
                keyboardType="numeric"
                returnKeyType="next"
                onSubmitEditing={() => mealProteinInputRef.current?.focus()}
              />

              <TextInput
                ref={mealProteinInputRef}
                style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                placeholder={isHant ? '蛋白質 (g，選填，提升飽腹評分)' : isZh ? '蛋白质 (g，选填，提升饱腹评分)' : isEs ? 'Proteína (g, opcional)' : tx(language, "Protein (g, optional)")}
                placeholderTextColor={colors.textLight}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                accessibilityLabel={isHant ? '蛋白質 (g)' : isZh ? '蛋白质 (g)' : tx(language, "Protein (g)")}
                value={mealProtein}
                onChangeText={setMealProtein}
                maxLength={8}
                keyboardType="numeric"
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
              />

              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '拍照記錄' : isZh ? '拍照记录' : isEs ? 'Cámara' : tx(language, "Camera")}
                  onPress={() => void pickMealPhoto('camera')}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.backgroundSecondary,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text }}>
                    📷 {isHant ? '拍照記錄' : isZh ? '拍照记录' : isEs ? 'Cámara' : tx(language, "Camera")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isHant ? '從相冊選擇' : isZh ? '从相册选择' : isEs ? 'Galería' : tx(language, "Library")}
                  onPress={() => void pickMealPhoto('library')}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.backgroundSecondary,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text }}>
                    🖼️ {isHant ? '從相冊選擇' : isZh ? '从相册选择' : isEs ? 'Galería' : tx(language, "Library")}
                  </Text>
                </TouchableOpacity>
              </View>

              {mealPhotoUri && !failedPhotoUris[mealPhotoUri] && (
                <View style={{ marginBottom: 12 }}>
                  <Image
                    accessible
                    accessibilityIgnoresInvertColors
                    accessibilityLabel={mealName.trim() || t.mealName}
                    source={{ uri: mealPhotoUri }}
                    onError={() => markPhotoUriFailed(mealPhotoUri)}
                    style={{ width: '100%', height: 120, borderRadius: 10 }}
                    resizeMode="cover"
                  />
                  {analyzingPhoto && (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        marginTop: 8,
                        padding: 10,
                        borderRadius: 10,
                        backgroundColor: colors.backgroundSecondary,
                      }}
                    >
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
                        {isZh
                          ? '正在本机离线识别菜品与营养结构…'
                          : isEs
                          ? 'Analizando foto localmente en el dispositivo…'
                          : tx(language, "Analyzing meal privately on-device…")}
                      </Text>
                    </View>
                  )}
                  {!analyzingPhoto && photoAnalysis && (
                    <View
                      style={{
                        marginTop: 8,
                        padding: 10,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: safeHexAlpha(colors.primary, '44'),
                        backgroundColor: safeHexAlpha(colors.primary, '12'),
                      }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>
                        🧠{' '}
                        {photoAnalysis.engine === 'apple_vision'
                          ? isHant
                            ? 'Apple Vision 離線識圖（零上傳）'
                            : isZh
                            ? 'Apple Vision 离线识图（零上传）'
                            : isEs
                            ? 'Apple Vision Local (Sin Nube)'
                            : tx(language, "Apple Vision On-Device (Private)")
                          : photoAnalysis.engine === 'android_hsv'
                          ? isHant
                            ? '本機色彩與營養結構估算（離線）'
                            : isZh
                            ? '本机色彩与营养结构估算（离线）'
                            : isEs
                            ? 'Estimación Visual Local (Sin Nube)'
                            : tx(language, "On-Device Visual Color Analysis")
                          : isHant
                          ? '本機時段智能匹配'
                          : isZh
                          ? '本机时段智能匹配'
                          : isEs
                          ? 'Coincidencia Inteligente Local'
                          : tx(language, "Smart On-Device Match")}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 3 }}>
                        {(isZh
                          ? photoAnalysis.detectedTagsZh.map(zhMealPhoto)
                          : isEs
                          ? photoAnalysis.detectedTagsEs
                          : photoAnalysis.detectedTagsEn.map((s) => tx(language, s))
                        ).join(' · ')}
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
                        {photoAnalysis.candidates.map((cand) => (
                          <TouchableOpacity
                            key={cand.id}
                            accessibilityRole="button"
                            accessibilityLabel={isZh ? zhMealPhoto(cand.nameZh) : isEs ? cand.nameEs : tx(language, cand.nameEn)}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
                              setMealName(isZh ? zhMealPhoto(cand.nameZh) : isEs ? cand.nameEs : tx(language, cand.nameEn));
                              setMealCalories(String(cand.calories));
                              setMealProtein(String(cand.proteinGrams));
                              setMealType(cand.mealType);
                              setSelectedTags(cand.qualityTags);
                            }}
                            style={{
                              paddingHorizontal: 8,
                              paddingVertical: 4,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: colors.border,
                              backgroundColor: colors.card,
                            }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>
                              {cand.icon} {isZh ? zhMealPhoto(cand.nameZh) : isEs ? cand.nameEs : tx(language, cand.nameEn)}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '移除照片' : isZh ? '移除照片' : isEs ? 'Quitar foto' : tx(language, "Remove photo")}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setMealPhotoUri(undefined);
                      setPhotoAnalysis(null);
                    }}
                    style={{ alignSelf: 'flex-end', marginTop: 4 }}
                  >
                    <Text style={{ fontSize: 11.5, color: colors.error, fontWeight: '700' }}>
                      {isHant ? '移除照片' : isZh ? '移除照片' : isEs ? 'Quitar foto' : tx(language, "Remove photo")}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              <TextInput
                style={[styles.input, styles.textArea, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                placeholder={t.notes}
                placeholderTextColor={colors.textLight}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                accessibilityLabel={t.notes}
                value={mealNotes}
                onChangeText={setMealNotes}
                maxLength={240}
                multiline
                textAlignVertical="top"
              />

              <Text style={[styles.quickAddTitle, { color: colors.textSecondary }]}>
                {isHant ? '餐食護斷食標籤（自動評 A / B / C）' : isZh ? '餐食护断食标签（自动评 A / B / C）' : isEs ? 'Calidad de Comida (A/B/C)' : tx(language, "Meal Quality Tags (Auto A/B/C)")}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {MEAL_QUALITY_TAG_META.map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  const tagLabel = isZh ? zhText(tag.zh) : isEs ? tag.es : tx(language, tag.en);
                  return (
                    <TouchableOpacity
                      key={tag.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={tagLabel}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setSelectedTags((prev) =>
                          prev.includes(tag.id) ? prev.filter((id) => id !== tag.id) : [...prev, tag.id]
                        );
                      }}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.primary : colors.text }}>
                        {tag.icon} {tagLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.quickAddTitle, { color: colors.textSecondary }]}>{t.quickAdd}</Text>
              <ScrollView
                horizontal
                style={styles.quickAddScroll}
                showsHorizontalScrollIndicator={false}
              >
                {Object.entries(isZh ? CALORIE_REFERENCES : isEs ? CALORIE_REFERENCES_ES : CALORIE_REFERENCES_EN).slice(0, 10).map(
                  ([name, calories]) => {
                    const displayName = isZh && isHant ? toZhHantCalorieRefText(name) : name;
                    return (
                      <TouchableOpacity
                        key={name}
                        accessibilityRole="button"
                        accessibilityLabel={`${displayName} ${calories}`}
                        style={[styles.quickAddChip, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                        onPress={() => handleQuickAdd(displayName, calories)}
                      >
                        <Text style={[styles.quickAddChipText, { color: colors.text }]}>{displayName}</Text>
                        <Text style={[styles.quickAddChipCalories, { color: colors.textLight }]}>
                          {calories}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </ScrollView>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.cancel}
                  style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider, paddingHorizontal: 8 }]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowAddModal(false);
                  }}
                >
                  <Text
                    style={[styles.modalButtonText, { color: colors.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {t.cancel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.ok}
                  accessibilityState={{ disabled: !canSubmitMeal }}
                  disabled={!canSubmitMeal}
                  style={[
                    styles.modalButton,
                    styles.modalButtonConfirm,
                    { backgroundColor: colors.primary, paddingHorizontal: 8, opacity: canSubmitMeal ? 1 : 0.45 },
                  ]}
                  onPress={handleAddMeal}
                >
                  <Text
                    style={[styles.modalButtonText, { color: '#fff' }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {t.ok}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {showBarcodeModal && (
      <Modal
        visible={showBarcodeModal}
        transparent
        statusBarTranslucent
        animationType="slide"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowBarcodeModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowBarcodeModal(false)}
          />
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.card,
                maxWidth: rl.modalMaxWidth,
                width: '100%',
                alignSelf: 'center',
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
              rl.isDualColumn && {
                borderRadius: 22,
                marginBottom: Math.max(20, insets.bottom + 12),
              },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text, fontSize: 20 }]}>
                {isHant ? '📷 掃食品條碼 / 拍營養成分表' : isZh ? '📷 扫食品条码 / 拍营养成分表' : tx(language, "📷 Barcode & Nutrition Label OCR")}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 12, lineHeight: 17 }}>
                {isHant
                  ? '支援 EAN-13/69 開頭條碼與包裝二維碼（查詢 Open Food Facts 開源庫），也支援本機離線識別包裝背面「營養成分表」中文表格並本地永久記住條碼！'
                  : isZh
                  ? '支持 EAN-13/69 开头条码与包装二维码（查询 Open Food Facts 开源库），也支持本机离线识别包装背面「营养成分表」中文表格并本地永久记住条码！'
                  : tx(language, "Scans barcodes (Open Food Facts) and falls back to 100% on-device nutrition table OCR.")}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ busy: scanningBarcode, disabled: scanningBarcode }}
                  accessibilityLabel={isHant ? '拍照掃碼/識表' : isZh ? '拍照扫码/识表' : tx(language, "📸 Camera Scan")}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void runBarcodeOrLabelScan('camera');
                  }}
                  disabled={scanningBarcode}
                  style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center' }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#FFF' }}>
                    {isHant ? '📸 拍照掃碼/識表' : isZh ? '📸 拍照扫码/识表' : tx(language, "📸 Camera Scan")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ busy: scanningBarcode, disabled: scanningBarcode }}
                  accessibilityLabel={isHant ? '從相冊識別' : isZh ? '从相册识别' : tx(language, "🖼️ From Album")}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void runBarcodeOrLabelScan('library');
                  }}
                  disabled={scanningBarcode}
                  style={{ flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.backgroundSecondary, alignItems: 'center' }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text }}>
                    {isHant ? '🖼️ 從相冊識別' : isZh ? '🖼️ 从相册识别' : tx(language, "🖼️ From Album")}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                <TextInput
                  value={barcodeInput}
                  onChangeText={setBarcodeInput}
                  maxLength={32}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  placeholder={isHant ? '或輸入條形碼數字（如 690...）' : isZh ? '或输入条形码数字（如 690...）' : tx(language, "Enter barcode digits...")}
                  placeholderTextColor={colors.textLight}
                  keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                  selectionColor={colors.primary}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  spellCheck={false}
                  accessibilityLabel={isHant ? '條形碼數字' : isZh ? '条形码数字' : tx(language, "Enter barcode digits...")}
                  onSubmitEditing={() => {
                    void handleManualBarcodeLookup();
                  }}
                  style={[styles.input, { flex: 1, marginBottom: 0, padding: 10, fontSize: 14, color: colors.text, borderColor: colors.border }]}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ busy: scanningBarcode, disabled: scanningBarcode }}
                  accessibilityLabel={isHant ? '查詢' : isZh ? '查询' : tx(language, "Lookup")}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void handleManualBarcodeLookup();
                  }}
                  disabled={scanningBarcode}
                  style={{ paddingHorizontal: 14, borderRadius: 12, backgroundColor: safeHexAlpha(primaryHex, '1A'), justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '800', color: colors.primary }}>{isHant ? '查詢' : isZh ? '查询' : tx(language, "Lookup")}</Text>
                </TouchableOpacity>
              </View>

              {scanningBarcode && (
                <ActivityIndicator
                  size="small"
                  color={colors.primary}
                  accessibilityLabel={isHant ? '正在識別條碼與營養成分表…' : isZh ? '正在识别条码与营养成分表…' : tx(language, 'Scanning barcode & nutrition label…')}
                  style={{ marginVertical: 8 }}
                />
              )}
              {Boolean(scanStatusText) && (
                <Text accessibilityLiveRegion="polite" style={{ fontSize: 12, color: colors.primary, fontWeight: '600', marginBottom: 10 }}>
                  {scanStatusText}
                </Text>
              )}

              <TextInput
                value={scanDraftName}
                onChangeText={setScanDraftName}
                maxLength={80}
                placeholder={isHant ? '食品名稱' : isZh ? '食品名称' : tx(language, "Food name")}
                placeholderTextColor={colors.textLight}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                accessibilityLabel={isHant ? '食品名稱' : isZh ? '食品名称' : tx(language, "Food name")}
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                style={[styles.input, { color: colors.text, borderColor: colors.border, padding: 10, fontSize: 14 }]}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={scanDraftKcal}
                  onChangeText={setScanDraftKcal}
                  maxLength={8}
                  keyboardType="numeric"
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                  placeholder={isHant ? '熱量 (kcal)' : isZh ? '热量 (kcal)' : tx(language, "Calories (kcal)")}
                  placeholderTextColor={colors.textLight}
                  keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                  selectionColor={colors.primary}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  accessibilityLabel={isHant ? '熱量 (kcal)' : isZh ? '热量 (kcal)' : tx(language, "Calories (kcal)")}
                  style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, padding: 10, fontSize: 14 }]}
                />
                <TextInput
                  value={scanDraftProtein}
                  onChangeText={setScanDraftProtein}
                  maxLength={8}
                  keyboardType="numeric"
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                  placeholder={isHant ? '蛋白質 (g)' : isZh ? '蛋白质 (g)' : tx(language, "Protein (g)")}
                  placeholderTextColor={colors.textLight}
                  keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                  selectionColor={colors.primary}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  accessibilityLabel={isHant ? '蛋白質 (g)' : isZh ? '蛋白质 (g)' : tx(language, "Protein (g)")}
                  style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, padding: 10, fontSize: 14 }]}
                />
              </View>

              {scanAttribution && (
                <Text style={{ fontSize: 10.5, color: colors.textLight, marginBottom: 10 }}>
                  Data source: {scanAttribution}
                </Text>
              )}

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.cancel}
                  style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider, paddingHorizontal: 8 }]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowBarcodeModal(false);
                  }}
                >
                  <Text
                    style={[styles.modalButtonText, { color: colors.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {t.cancel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.save}
                  style={[styles.modalButton, styles.modalButtonConfirm, { backgroundColor: colors.primary, paddingHorizontal: 8 }]}
                  onPress={async () => {
                    if (submittingMealRef.current) return;
                    submittingMealRef.current = true;
                    void Haptics.selectionAsync().catch(() => {});
                    try {
                      const name = scanDraftName.trim();
                      const parsedKcal = Number(scanDraftKcal.trim().replace(',', '.'));
                      const kcal = Number.isFinite(parsedKcal) ? Math.max(0, Math.min(20000, Math.round(parsedKcal))) : 0;
                      const parsedProt = Number(scanDraftProtein.trim().replace(',', '.'));
                      const protein = Number.isFinite(parsedProt) ? Math.max(0, Math.min(1000, Math.round(parsedProt))) : 0;
                      if (!name) {
                        Alert.alert(isZh ? '提示' : tx(language, "Notice"), isHant ? '請填寫食品名稱' : isZh ? '请填写食品名称' : tx(language, "Enter food name"));
                        return;
                      }
                      const satietyScore = computeMealSatietyScore({
                        proteinGrams: protein,
                        calories: kcal,
                        qualityTags: scanDraftTags,
                      });
                      if (scanDraftBarcode) {
                        await saveLocalBarcodeEntry(scanDraftBarcode, {
                          name,
                          calories: kcal,
                          proteinGrams: protein,
                          barcode: scanDraftBarcode,
                          source: 'local_cache',
                          qualityTags: scanDraftTags,
                        });
                      }
                      await addMeal({
                        name,
                        calories: kcal,
                        proteinGrams: protein,
                        satietyScore,
                        type: getSuggestedMealTypeForRefeed(),
                        time: new Date().toTimeString().slice(0, 5),
                        qualityTags: scanDraftTags,
                      });
                      if (!isMountedRef.current) return;
                      setShowBarcodeModal(false);
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                    } catch {
                      /* ignore transient errors */
                    } finally {
                      submittingMealRef.current = false;
                    }
                  }}
                >
                  <Text
                    style={[styles.modalButtonText, { color: '#FFF' }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {isHant ? '保存並記餐' : isZh ? '保存并记餐' : tx(language, "Log & Cache")}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F2E9',
  },
  content: {
    padding: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  header: {
    marginTop: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  date: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  summaryCard: {
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  calorieRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  calorieAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
    color: '#265947',
  },
  calorieOver: {
    color: '#F44336',
  },
  calorieSeparator: {
    fontSize: 24,
    color: '#999',
  },
  calorieGoal: {
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    color: '#999',
  },
  remainingLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  mealsContainer: {
    marginBottom: 16,
  },
  mealCard: {
    marginBottom: 12,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  mealCalories: {
    fontSize: 16,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
    color: '#FF9800',
  },
  mealDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealTime: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    color: '#999',
  },
  mealNotes: {
    fontSize: 14,
    color: '#666',
    marginLeft: 12,
    flex: 1,
  },
  deleteButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteButtonText: {
    fontSize: 12,
    color: '#F44336',
    fontWeight: '600',
  },
  emptyCard: {
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: '#265947',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  quickAddTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
  },
  quickAddScroll: {
    marginBottom: 16,
  },
  quickAddChip: {
    backgroundColor: '#EFE9DC',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    minWidth: 100,
  },
  quickAddChipText: {
    fontSize: 12,
    color: '#333',
  },
  quickAddChipCalories: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#E0E0E0',
    marginRight: 8,
  },
  modalButtonConfirm: {
    backgroundColor: '#265947',
    marginLeft: 8,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
});
