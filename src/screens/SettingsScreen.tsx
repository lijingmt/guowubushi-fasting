import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  Linking,
  Share,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { isAvailableAsync as isSharingAvailableAsync, shareAsync } from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useApp } from '../context/AppContext';
import { useSocial } from '../context/SocialContext';
import { Card } from '../components/Card';
import { PractitionerCardModal } from '../components/PractitionerCardModal';
import { calculatePeriodStats } from '../utils/leaderboardStats';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import {
  checkNicknameAvailability,
  getAvatarVisual,
  getUserHashTag,
  getUserShortTag,
  isPlaceholderNickname,
  normalizeNicknameForCompare,
  pickUniqueCallsignSuggestion,
  resolvePractitionerName,
  stripInvisibleChars,
  type LeaderboardDisplayRow,
} from '../utils/leaderboardDisplay';
import { useNavigation } from '@react-navigation/native';
import type { AppNavigationProp } from '../navigation/types';
import { addLocalDays, getLocalDateString, isChineseLanguage } from '../utils/date';
import { buildLocalHealthAdvice } from '../utils/localHealthAdvisor';
import { getHealthConnectStatus, openAndroidHealthConnect } from '../services/nativeHealth';
import { vs, useResponsiveLayout } from '../theme/responsive';
import { safeHexAlpha, THEME_SKINS } from '../theme/colors';
import {
  FASTING_GOALS,
  FASTING_TIERS,
  PAUSE_REASONS,
  evaluateExtendedFastSafetyLock,
  evaluateOmadEligibility,
  localizeThirdTabMode,
  toZhHantFastingRhythmText,
} from '../utils/fastingRhythm';
import {
  localizeFastingGoal,
  localizeFastingTier,
  localizePauseReason,
} from '../utils/fastingRhythmLocale';
import { localizeOmadSafetyCopy } from '../utils/omadSafetyLocale';
import { getTeaSupporterBadge, isProSkin, toZhHantProCatalogText } from '../utils/proCatalog';
import { parseAndValidateBackupPayload } from '../utils/backup';
import { computePilgrimageProgress } from '../utils/pilgrimage';
import { getSacredSiteById } from '../data/sacredSites';
import { getLocalizedSacredSite } from '../utils/sacredSiteLocale';
import {
  CUSTOM_STATUS_PRESETS,
  formatTempleAffiliationBadge,
  getTempleAffiliationCopy,
  isValidTempleAffiliation,
  localizeCustomStatusPreset,
  normalizeCustomStatus,
  normalizeDharmaTitle,
} from '../utils/templeAffiliation';
import * as Haptics from 'expo-haptics';
import type { FastingGoal, FastingTier } from '../types';
import type { Language } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';

// 开发者模式
const IS_DEV = __DEV__;

// 语言列表 - 包含原生名称
const LANGUAGE_LIST: ReadonlyArray<{ code: Language; name: string; nativeName: string }> = [
  { code: 'zh', name: '中文', nativeName: '简体中文' },
  { code: 'zh-Hant', name: 'Chinese (Traditional)', nativeName: '繁體中文' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Español', nativeName: 'Español' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย' },
];

const parseReminderTime = (raw?: string): { hour: string; minute: string } => {
  const parts = typeof raw === 'string' ? raw.split(':') : [];
  const rawH = Number.parseInt(parts[0] ?? '', 10);
  const rawM = Number.parseInt(parts[1] ?? '', 10);
  const h = Number.isFinite(rawH) ? Math.min(23, Math.max(0, rawH)) : 20;
  const m = Number.isFinite(rawM) ? Math.min(59, Math.max(0, rawM)) : 0;
  return {
    hour: String(h).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
  };
};

interface SettingItemRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  colors: { text: string; textLight: string };
}

const SettingItemRow = React.memo<SettingItemRowProps>(({ label, value, onPress, rightElement, colors }) => (
  <TouchableOpacity
    style={styles.settingItem}
    accessibilityRole={onPress ? 'button' : undefined}
    accessibilityLabel={value ? `${label}, ${value}` : label}
    onPress={() => {
      if (!onPress) return;
      void Haptics.selectionAsync().catch(() => {});
      onPress();
    }}
    disabled={!onPress}
    accessibilityState={{ disabled: !onPress }}
  >
    <Text style={[styles.settingLabel, { color: colors.text, flexShrink: 1 }]} numberOfLines={2}>
      {label}
    </Text>
    {value && (
      <Text
        numberOfLines={2}
        style={[styles.settingValue, { color: colors.textLight, flex: 1, textAlign: 'right' }]}
      >
        {value}
      </Text>
    )}
    {rightElement}
    {onPress && !rightElement && (
      <Text style={[styles.settingValue, { color: colors.textLight }]}>›</Text>
    )}
  </TouchableOpacity>
));

const SettingsDivider = React.memo<{ color: string }>(({ color }) => (
  <View style={[styles.divider, { backgroundColor: color }]} />
));

export const SettingsScreen: React.FC = React.memo(() => {
  const navigation = useNavigation<AppNavigationProp>();
  const {
    t,
    settings,
    updateSettings,
    colors,
    isDarkMode,
    language,
    stats,
    checkInRecords,
    practiceRecords,
    growthProfile,
    retentionState,
    healthMetrics,
    syncAppleHealth,
    updateLocalHealthMetrics,
    cloudSyncStatus,
    syncToICloud,
    restoreFromICloud,
    exportBackupJson,
    importBackupJson,
    proState,
    isBillingEnabled,
    subscriptionTier,
    isLiteUnlocked,
    isProUnlocked,
    openProStore,
    restoreProPurchases,
    requestOnboardingRerun,
  } = useApp();
  const social = useSocial();
  const switchTrackColor = useMemo(
    () => ({ false: colors.border, true: colors.primary }),
    [colors.border, colors.primary]
  );
  const roseSwitchTrackColor = useMemo(
    () => ({ false: colors.border, true: '#D47B96' }),
    [colors.border]
  );
  const initialTime = parseReminderTime(settings.reminderTime);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempHourInput, setTempHourInput] = useState(initialTime.hour);
  const [tempMinuteInput, setTempMinuteInput] = useState(initialTime.minute);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showWeightUnitPicker, setShowWeightUnitPicker] = useState(false);
  const [showTierPicker, setShowTierPicker] = useState(false);
  const [showGoalPicker, setShowGoalPicker] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [isBackupBusy, setIsBackupBusy] = useState(false);
  const [showAffiliationModal, setShowAffiliationModal] = useState(false);
  const [affCustomInput, setAffCustomInput] = useState('');
  const [affDharmaInput, setAffDharmaInput] = useState('');
  const [showLocalHealthModal, setShowLocalHealthModal] = useState(false);
  const [lhSleepInput, setLhSleepInput] = useState('');
  const [lhRhrInput, setLhRhrInput] = useState('');
  const [lhHrvInput, setLhHrvInput] = useState('');
  const [lhStepsInput, setLhStepsInput] = useState('');
  const [showMyCardModal, setShowMyCardModal] = useState(false);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const [nicknameInput, setNicknameInput] = useState('');
  const [nicknameSeed, setNicknameSeed] = useState(() => Date.now());

  const backupBusyRef = useRef(false);
  const cloudSyncBusyRef = useRef(false);
  const tierUpdatingRef = useRef(false);
  const sharingRef = useRef(false);
  const togglingNotifRef = useRef(false);
  const savingLocalHealthRef = useRef(false);
  const savingAffiliationRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#2D6A4F';

  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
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
  const fmtSleep = (val?: number | null) =>
    typeof val === 'number' && Number.isFinite(val) ? val.toFixed(1) : '--';

  const myCardRow = useMemo<LeaderboardDisplayRow>(() => {
    const uid = social.userId || 'local-practitioner';
    const rawNickname = social.nickname || '';
    const entry = calculatePeriodStats(
      uid,
      rawNickname,
      checkInRecords,
      practiceRecords,
      stats.currentStreak
    );
    const lb = social.leaderboardData;
    const medIdx = (lb?.meditation?.yearly || []).findIndex((e) => e.userId === uid);
    const fastIdx = (lb?.fasting?.yearly || []).findIndex((e) => e.userId === uid);
    const rank = medIdx >= 0 ? medIdx + 1 : fastIdx >= 0 ? fastIdx + 1 : 0;
    const baseName = resolvePractitionerName(rawNickname, uid, language);
    const myNorm = normalizeNicknameForCompare(baseName);
    const seenOtherIds = new Set<string>();
    const otherEntries = [
      ...(lb?.meditation?.weekly || []),
      ...(lb?.meditation?.monthly || []),
      ...(lb?.meditation?.yearly || []),
      ...(lb?.fasting?.weekly || []),
      ...(lb?.fasting?.monthly || []),
      ...(lb?.fasting?.yearly || []),
    ].filter((e) => {
      if (!e?.userId || e.userId === uid || seenOtherIds.has(e.userId)) return false;
      seenOtherIds.add(e.userId);
      return true;
    });
    const sameNameOthers = otherEntries.filter(
      (e) =>
        normalizeNicknameForCompare(resolvePractitionerName(e.nickname, e.userId, language)) ===
        myNorm
    );
    const myShort = getUserShortTag(uid);
    const hasShortCollision =
      sameNameOthers.length > 0 && sameNameOthers.some((e) => getUserShortTag(e.userId) === myShort);
    const disambiguator =
      sameNameOthers.length > 0
        ? `#${hasShortCollision ? getUserHashTag(uid) : myShort}`
        : null;
    const visual = getAvatarVisual(uid, baseName);
    return {
      entry: { ...entry, rank },
      rank,
      baseName,
      disambiguator,
      isUnnamed: isPlaceholderNickname(rawNickname),
      avatarBg: visual.bgColor,
      avatarText: visual.textColor,
      avatarInitial: visual.initial,
    };
  }, [
    social.userId,
    social.nickname,
    social.leaderboardData,
    checkInRecords,
    practiceRecords,
    stats.currentStreak,
    language,
  ]);
  const tierKey = settings.fastingTier || 'classic';
  const currentTier = Object.prototype.hasOwnProperty.call(FASTING_TIERS, tierKey)
    ? FASTING_TIERS[tierKey]
    : FASTING_TIERS.classic;
  const currentGoal = FASTING_GOALS.find((g) => g.id === (settings.fastingGoal || 'mindful_discipline')) || FASTING_GOALS[2];
  const pilgrimage = useMemo(
    () => computePilgrimageProgress(stats, settings.selectedPilgrimageRouteId),
    [stats, settings.selectedPilgrimageRouteId]
  );
  const teaBadge = getTeaSupporterBadge(proState.teaTipsCount);

  const allLeaderboardEntries = useMemo(() => {
    const lb = social.leaderboardData;
    if (!lb) return [];
    return [
      ...(lb.meditation?.weekly || []),
      ...(lb.meditation?.monthly || []),
      ...(lb.meditation?.yearly || []),
      ...(lb.fasting?.weekly || []),
      ...(lb.fasting?.monthly || []),
      ...(lb.fasting?.yearly || []),
    ];
  }, [social.leaderboardData]);

  const existingLeaderboardNames = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    const uid = social.userId || '';
    for (const entry of allLeaderboardEntries) {
      if (!entry?.userId || entry.userId === uid || seen.has(entry.userId)) continue;
      seen.add(entry.userId);
      names.push(resolvePractitionerName(entry.nickname, entry.userId, language));
      if (!isPlaceholderNickname(entry.nickname)) {
        names.push((entry.nickname || '').trim());
      }
    }
    return names;
  }, [allLeaderboardEntries, social.userId, language]);

  const nicknameAvailability = useMemo(
    () =>
      checkNicknameAvailability(
        nicknameInput,
        social.userId || 'local-practitioner',
        allLeaderboardEntries,
        language,
      ),
    [nicknameInput, social.userId, allLeaderboardEntries, language],
  );

  const localAdvice = useMemo(
    () => buildLocalHealthAdvice(healthMetrics, language),
    [healthMetrics, language]
  );

  const affiliationView = useMemo(() => {
    const affCopy = getTempleAffiliationCopy(language);
    const aff = isValidTempleAffiliation(settings.templeAffiliation)
      ? settings.templeAffiliation
      : null;
    const affSite = aff?.siteId ? getSacredSiteById(aff.siteId) || null : null;
    const affSiteName = affSite
      ? getLocalizedSacredSite(affSite, language).displayName
      : null;
    const affBadge = formatTempleAffiliationBadge(aff, affSiteName, language);
    return { affCopy, aff, affBadge };
  }, [language, settings.templeAffiliation]);

  const importValidation = useMemo(
    () => (importJsonText.trim() ? parseAndValidateBackupPayload(importJsonText) : null),
    [importJsonText]
  );

  const lastSyncFormatter = useMemo(() => {
    const loc = isHant ? 'zh-TW' : isZh ? 'zh-CN' : language;
    try {
      return new Intl.DateTimeFormat(loc, { dateStyle: 'short', timeStyle: 'short' });
    } catch {
      return null;
    }
  }, [isHant, isZh, language]);

  const formattedLastSync = useMemo(() => {
    if (!cloudSyncStatus.lastSyncedAt) return null;
    const ts = new Date(cloudSyncStatus.lastSyncedAt);
    if (!Number.isFinite(ts.getTime())) return null;
    if (lastSyncFormatter) return lastSyncFormatter.format(ts);
    const loc = isHant ? 'zh-TW' : isZh ? 'zh-CN' : language;
    return ts.toLocaleString(loc);
  }, [cloudSyncStatus.lastSyncedAt, isHant, isZh, language, lastSyncFormatter]);

  const handleToggleNotifications = async (value: boolean) => {
    if (togglingNotifRef.current) return;
    togglingNotifRef.current = true;
    try {
      if (value) {
        const { status } = await Notifications.requestPermissionsAsync();
        if (!isMountedRef.current) return;
        if (status !== 'granted') {
          Alert.alert(t.permissionNeeded, t.notificationPermissionNeeded);
          return;
        }
      }
      await updateSettings({ enableNotifications: value });
    } catch {
      // Ignore permission request failure
    } finally {
      togglingNotifRef.current = false;
    }
  };

  const reminderMinuteInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const lhRhrInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const lhHrvInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const lhStepsInputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const handleSaveTime = () => {
    const rawH = Number.parseInt(tempHourInput, 10);
    const rawM = Number.parseInt(tempMinuteInput, 10);
    const clampedH = Number.isFinite(rawH) ? Math.min(23, Math.max(0, rawH)) : 20;
    const clampedM = Number.isFinite(rawM) ? Math.min(59, Math.max(0, rawM)) : 0;
    const formatted = `${String(clampedH).padStart(2, '0')}:${String(clampedM).padStart(2, '0')}`;
    void updateSettings({ reminderTime: formatted }).catch(() => {});
    setShowTimePicker(false);
  };

  const handleSaveNicknameModal = () => {
    const trimmed = stripInvisibleChars(nicknameInput).replace(/[\u200B-\u200D\uFEFF]/g, '').trim().slice(0, 20);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    void Promise.resolve(social.updateNickname(trimmed)).catch(() => {});
    if (social.userId) {
      const updatedEntry = calculatePeriodStats(
        social.userId,
        trimmed,
        checkInRecords,
        practiceRecords,
        stats.currentStreak,
      );
      void Promise.resolve(social.publishLeaderboardStats(updatedEntry)).catch(() => {});
    }
    setShowNicknameModal(false);
  };

  const handleShareApp = async () => {
    const shareStoreUrl =
      Platform.OS === 'ios'
        ? 'https://apps.apple.com/app/id6762360504'
        : 'https://guowubushi.net';
    const shareMessage = isHant
      ? `我正在使用「過午不食」App 追蹤禁食與靜心習慣，推薦你也試試！\n${shareStoreUrl}`
      : isZh
      ? `我正在使用"过午不食"app来追踪禁食习惯，推荐你也试试！\n${shareStoreUrl}`
      : isEs
      ? `Estoy usando la app "NoonFast · Ayuno Circadiano" para seguir mis hábitos de ayuno. ¡Te la recomiendo!\n${shareStoreUrl}`
      : txf(language, "I'm practicing Circadian Zen Fasting with NoonFast — mindful fasting meets Eastern rhythm!\n{0}", shareStoreUrl);

    const copyAndAlert = async () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      try {
        await Clipboard.setStringAsync(shareStoreUrl);
      } catch {
        // Ignore clipboard failure
      }
      const copyMsg = isHant
        ? '連結已複製到剪貼板'
        : isZh
        ? '链接已复制到剪贴板'
        : isEs
        ? 'Enlace copiado'
        : tx(language, "Link copied to clipboard");
      const openWeChatMsg = isHant
        ? '\n\n請貼上連結分享給朋友或同修'
        : isZh
        ? '\n\n请打开微信，粘贴链接发送给朋友'
        : isEs
        ? '\n\nPega el enlace en WhatsApp, Mensajes o cualquier app para compartir.'
        : tx(language, "\n\nPaste the link in Messages, WhatsApp, or any app to share.");
      if (isMountedRef.current) {
        Alert.alert(copyMsg, openWeChatMsg);
      }
    };

    Alert.alert(
      isHant ? '分享應用' : isZh ? '分享应用' : isEs ? 'Compartir App' : tx(language, "Share App"),
      isHant
        ? '選擇分享方式'
        : isZh
        ? '选择分享方式'
        : isEs
        ? 'Elige cómo compartir'
        : tx(language, "Choose how to share"),
      [
        {
          text: isHant ? '複製連結' : isZh ? '复制链接' : isEs ? 'Copiar enlace' : tx(language, "Copy Link"),
          onPress: () => {
            void copyAndAlert();
          },
        },
        {
          text: isHant ? '系統分享' : isZh ? '系统分享' : isEs ? 'Compartir' : tx(language, "Share"),
          onPress: async () => {
            if (sharingRef.current) return;
            sharingRef.current = true;
            try {
              await Share.share({
                message: shareMessage,
              });
            } catch {
              await copyAndAlert();
            } finally {
              sharingRef.current = false;
            }
          },
        },
        {
          text: isHant ? '取消' : isZh ? '取消' : isEs ? 'Cancelar' : tx(language, "Cancel"),
          style: 'cancel',
        },
      ]
    );
  };

  // 开发者测试功能
  const getDateDaysAgo = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return getLocalDateString(date);
  };

  const generateCheckInRecord = (date: string, completed: boolean) => ({
    id: `checkin-${date}`,
    date,
    completed,
    brokeAfterNoon: !completed,
    checkInTime: new Date(date + 'T20:00:00').getTime(),
    notes: completed ? '完成过午不食' : '未完成',
  });

  const mockFrozenFlame = async () => {
    const today = getDateDaysAgo(0);
    const yesterday = getDateDaysAgo(1);

    const records = [];
    for (let i = 10; i >= 2; i--) {
      records.push(generateCheckInRecord(getDateDaysAgo(i), true));
    }
    records.push(generateCheckInRecord(yesterday, false));
    records.push(generateCheckInRecord(today, false));

    try {
      await AsyncStorage.setItem('@guowu_checkin_records', JSON.stringify(records));
      Alert.alert('🧊 冰冻场景', '已生成冰冻火苗数据！\n\n连续打卡10天后，昨天和今天未打卡。\n\n下拉刷新查看效果！');
    } catch {
      /* ignore storage errors */
    }
  };

  const mockGracePeriod = async () => {
    const today = getDateDaysAgo(0);
    const yesterday = getDateDaysAgo(1);

    const records = [];
    for (let i = 10; i >= 2; i--) {
      records.push(generateCheckInRecord(getDateDaysAgo(i), true));
    }
    records.push(generateCheckInRecord(yesterday, false));
    records.push(generateCheckInRecord(today, true));

    try {
      await AsyncStorage.setItem('@guowu_checkin_records', JSON.stringify(records));
      Alert.alert('🛡️ 宽限期场景', '已生成宽限期数据！\n\n连续打卡9天，昨天未打卡但今天打卡（使用宽限期）。\n\n下拉刷新查看效果！');
    } catch {
      /* ignore storage errors */
    }
  };

  const mockStreakBroken = async () => {
    const today = getDateDaysAgo(0);
    const yesterday = getDateDaysAgo(1);
    const dayBefore = getDateDaysAgo(2);

    const records = [];
    for (let i = 12; i >= 4; i--) {
      records.push(generateCheckInRecord(getDateDaysAgo(i), true));
    }
    records.push(generateCheckInRecord(dayBefore, false));
    records.push(generateCheckInRecord(yesterday, false));
    records.push(generateCheckInRecord(today, true));

    try {
      await AsyncStorage.setItem('@guowu_checkin_records', JSON.stringify(records));
      Alert.alert('💔 连胜中断', '已生成连胜中断数据！\n\n之前连胜10天，但前天和昨天都未打卡（超过宽限期）。\n\n下拉刷新查看效果！');
    } catch {
      /* ignore storage errors */
    }
  };

  const clearMockData = async () => {
    try {
      await AsyncStorage.removeItem('@guowu_checkin_records');
      Alert.alert('🗑️ 数据已清除', '所有打卡数据已删除！');
    } catch {
      /* ignore storage errors */
    }
  };

  const handleCloseMyCardModal = useCallback(() => {
    setShowMyCardModal(false);
  }, []);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Math.max(insets.top + (rl.isCompactHeight ? 6 : vs(10)), rl.isCompactHeight ? 12 : vs(20)),
          paddingBottom: Math.max(vs(28), insets.bottom + vs(18)),
          maxWidth: rl.isDualColumn ? Math.min(rl.contentMaxWidth, 820) : rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
        },
      ]}
    >
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {isHant ? '我的修行檔案' : isZh ? '我的修行档案' : t.settings}
      </Text>

      {/* 个人档案概览卡片 */}
      <Card style={{ marginBottom: 14 }}>
        <TouchableOpacity
          style={styles.profileHeader}
          accessibilityRole="button"
          accessibilityLabel={`${myCardRow.baseName} · ${isHant ? '名片與修行曲線' : isZh ? '名片与修行曲线' : tx(language, 'Tap to view card')}`}
          activeOpacity={0.75}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setShowMyCardModal(true);
          }}
        >
          <View style={[styles.profileSeal, { backgroundColor: safeHexAlpha(primaryHex, '1A'), borderColor: colors.primary }]}>
            <Text style={[styles.profileSealText, { color: colors.primary }]}>Lv.{growthProfile.level}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <Text style={[styles.profileName, { color: colors.text }]}>
                {myCardRow.baseName}
              </Text>
              {myCardRow.disambiguator ? (
                <View
                  style={{
                    backgroundColor: colors.backgroundSecondary,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: 8,
                    paddingHorizontal: 6,
                    paddingVertical: 1.5,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.textSecondary }}>
                    {myCardRow.disambiguator}
                  </Text>
                </View>
              ) : null}
              {teaBadge && (() => {
                const teaBadgeColor = isDarkMode ? '#F28B82' : '#B93A32';
                return (
                <View
                  style={{
                    backgroundColor: safeHexAlpha(teaBadgeColor, '1A', '#B93A32'),
                    borderColor: teaBadgeColor,
                    borderWidth: 1,
                    borderRadius: 8,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: teaBadgeColor }}>
                    {isZh ? (isHant ? toZhHantProCatalogText(teaBadge.titleZh) : teaBadge.titleZh) : isEs ? teaBadge.titleEs : tx(language, teaBadge.titleEn)}
                  </Text>
                </View>
                );
              })()}
            </View>
            <Text style={[styles.profileMeta, { color: colors.textSecondary }]}>
              {isHant
                ? `${growthProfile.title} · 連勝 ${stats.currentStreak} 天 · 行腳 ${pilgrimage.totalKm} km`
                : isZh
                ? `${growthProfile.title} · 连胜 ${stats.currentStreak} 天 · 行脚 ${pilgrimage.totalKm} km`
                : txf(language, "Lv.{0} · {1}d streak · {2} km", growthProfile.level, stats.currentStreak, pilgrimage.totalKm)}
            </Text>
          </View>
          <View
            style={{
              maxWidth: rl.isNarrowCover ? '34%' : '42%',
              flexShrink: 1,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: colors.backgroundSecondary,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text
              style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              {isZh ? '🪪 名片 ›' : `🪪 ${tx(language, 'Tap to view card')} ›`}
            </Text>
          </View>
        </TouchableOpacity>
        <View style={styles.profileStatsRow}>
          <View style={[styles.profileMiniTile, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.profileMiniVal, { color: colors.primary }]}>{retentionState.repairCards}</Text>
            <Text
              style={[styles.profileMiniLbl, { color: colors.textSecondary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              {isHant ? '護航補簽卡' : isZh ? '护航补签卡' : tx(language, "Repair Cards")}
            </Text>
          </View>
          <View style={[styles.profileMiniTile, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.profileMiniVal, { color: colors.error }]}>{pilgrimage.unlockedStamps.length}</Text>
            <Text
              style={[styles.profileMiniLbl, { color: colors.textSecondary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              {isHant ? '已獲印章' : isZh ? '已获印章' : tx(language, "Stamps")}
            </Text>
          </View>
          <View style={[styles.profileMiniTile, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.profileMiniVal, { color: colors.warning }]}>
              {formatMeditationDurationParts(stats.totalMeditationMinutes, language).compact}
            </Text>
            <Text
              style={[styles.profileMiniLbl, { color: colors.textSecondary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              {isHant ? '累計靜坐' : isZh ? '累计静坐' : tx(language, "Zen Min")}
            </Text>
          </View>
        </View>
        <View style={styles.quickNavGrid}>
          {[
            { label: isHant ? '📊 統計' : isZh ? '📊 统计' : tx(language, "📊 Stats"), route: 'Stats', onPress: () => navigation.navigate('Stats') },
            { label: isHant ? '📅 歷史' : isZh ? '📅 历史' : tx(language, "📅 History"), route: 'History', onPress: () => navigation.navigate('History') },
            { label: isHant ? '🍽️ 飲食' : isZh ? '🍽️ 饮食' : tx(language, "🍽️ Meals"), route: 'Meals', onPress: () => navigation.navigate('Meals') },
            { label: isZh ? '✨ 今日修行' : tx(language, "✨ Practice"), route: 'Retention', onPress: () => navigation.navigate('Retention') },
          ].map((item) => (
            <TouchableOpacity
              key={item.route}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={[styles.quickNavBtn, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                item.onPress();
              }}
            >
              <Text
                style={[styles.quickNavText, { color: colors.text }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {isBillingEnabled && (
        <>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {isHant ? '清修會員與隨喜奉茶' : isZh ? '清修会员与随喜奉茶' : isEs ? 'Membresía NoonFast y Té' : tx(language, "NoonFast Membership & Tea")}
          </Text>
          <Card>
            <SettingItemRow
              colors={colors}
              label={
                isProUnlocked
                  ? isHant ? '🪷 禪境全享 Pro 生效中' : isZh ? '🪷 禅境全享 Pro 生效中' : isEs ? '🪷 NoonFast Pro Activo' : tx(language, "🪷 NoonFast Pro Active")
                  : isLiteUnlocked
                  ? isHant ? '🎋 雅緻清修 Lite 生效中' : isZh ? '🎋 雅致清修 Lite 生效中' : isEs ? '🎋 NoonFast Lite Activo' : tx(language, "🎋 NoonFast Lite Active")
                  : isHant ? '🪷 清修會員 · 雅緻 / 全享 Pro' : isZh ? '🪷 清修会员 · 雅致 / 全享 Pro' : isEs ? '🪷 Membresía Lite y Pro' : tx(language, "🪷 NoonFast Lite & Pro Plans")
              }
              value={
                subscriptionTier === 'pro'
                  ? isHant ? '管理與茶禮' : isZh ? '管理与茶礼' : tx(language, "Manage")
                  : subscriptionTier === 'lite'
                  ? isHant ? '升級全享 Pro' : isZh ? '升级全享 Pro' : tx(language, "Upgrade Pro")
                  : isHant ? '雅緻 / 全享 · 7天試用' : isZh ? '雅致 / 全享 · 7天试用' : tx(language, "Lite · Pro")
              }
              onPress={() => openProStore(undefined, isLiteUnlocked ? 'pro' : 'pro')}
            />
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label={isHant ? '🍵 隨喜奉茶 · 支持獨立開發' : isZh ? '🍵 随喜奉茶 · 支持独立开发' : isEs ? '🍵 Invitar un Té al Autor' : tx(language, "🍵 Voluntary Tea Tip")}
              value={proState.teaTipsCount > 0 ? `×${proState.teaTipsCount}` : isHant ? '不鎖功能' : isZh ? '不锁功能' : tx(language, "Optional")}
              onPress={() => openProStore()}
            />
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label={isHant ? '🔄 恢復購買' : isZh ? '🔄 恢复购买' : isEs ? '🔄 Restaurar Compras' : tx(language, "🔄 Restore Purchases")}
              onPress={() => {
                void restoreProPurchases();
              }}
            />
          </Card>
        </>
      )}

      {/* 节律与模式 */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isHant ? '節律與模式' : isZh ? '节律与模式' : isEs ? 'Ritmo y Modo' : tx(language, "Rhythm & Mode")}
      </Text>
      <Card>
        <SettingItemRow
          colors={colors}
          label={isHant ? '當前目標' : isZh ? '当前目标' : isEs ? 'Objetivo Principal' : tx(language, "Main Goal")}
          value={localizeFastingGoal(currentGoal, language).title}
          onPress={() => setShowGoalPicker(true)}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '過午階梯' : isZh ? '过午阶梯' : isEs ? 'Nivel de Ayuno' : tx(language, "Fasting Tier")}
          value={(() => {
            const localizedCurrentTier = localizeFastingTier(currentTier, language);
            return isZh
              ? `${localizedCurrentTier.name} (${localizedCurrentTier.window})`
              : `${localizedCurrentTier.name} (${currentTier.ratio})`;
          })()}
          onPress={() => setShowTierPicker(true)}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={localizeOmadSafetyCopy(language).settingsSafetyRowLabel}
          value={localizeOmadSafetyCopy(language).settingsSafetyRowValue}
          onPress={() => {
            const safetyCopy = localizeOmadSafetyCopy(language);
            Alert.alert(
              safetyCopy.modalTitle,
              safetyCopy.settingsSafetyAlertBody,
              [
                { text: isZh ? '知道了' : tx(language, 'OK'), style: 'default' },
                ...(settings.omadSafetyAcknowledged
                  ? [
                      {
                        text: safetyCopy.settingsSafetyResetBtn,
                        style: 'destructive' as const,
                        onPress: () => {
                          void updateSettings({
                            omadSafetyAcknowledged: false,
                            omadDisclaimerAgreedAt: undefined,
                          }).catch(() => {});
                        },
                      },
                    ]
                  : []),
              ]
            );
          }}
        />
        <SettingsDivider color={colors.divider} />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isHant ? '🏠 首頁極簡專注視圖' : isZh ? '🏠 首页极简专注视图' : isEs ? '🏠 Vista Enfocada de Inicio' : tx(language, "🏠 Home Focus Mode")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isHant
                ? '首屏僅突出時鐘羅盤、4鍵快記與打卡，折疊次要統計卡片'
                : isZh
                ? '首屏仅突出时钟罗盘、4键快记与打卡，折叠次要统计卡片'
                : isEs
                ? 'Muestra reloj, acciones rápidas y registro al frente; colapsa tarjetas extra'
                : tx(language, "Keeps first screen focused on compass, quick actions & check-in")}
            </Text>
          </View>
          <Switch
            accessibilityRole="switch"
            value={settings.homeFocusMode !== false}
            accessibilityLabel={isHant ? '首頁極簡專注視圖' : isZh ? '首页极简专注视图' : tx(language, "🏠 Home Focus Mode")}
            onValueChange={(val) => {
              void Haptics.selectionAsync().catch(() => {});
              void updateSettings({ homeFocusMode: val }).catch(() => {});
            }}
            trackColor={switchTrackColor}
            ios_backgroundColor={colors.border}
            thumbColor="#fff"
          />
        </View>
        <SettingsDivider color={colors.divider} />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isHant ? '傳統過午修行風格' : isZh ? '传统过午修行风格' : isEs ? 'Estilo Tradicional NoonFast' : tx(language, "Traditional Practice Style")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isHant
                ? '開啟後突出傳統典籍與清修稱謂，關閉則偏向現代輕斷食'
                : isZh
                ? '开启后突出传统典籍与清修称谓，关闭则偏向现代轻断食'
                : isEs
                ? 'Destaca términos orientales clásicos o usa un tono moderno de bienestar'
                : tx(language, "Emphasize classical terms or keep modern wellness phrasing")}
            </Text>
          </View>
          <Switch
            accessibilityRole="switch"
            value={Boolean(settings.traditionalMode)}
            accessibilityLabel={isHant ? '傳統過午修行風格' : isZh ? '传统过午修行风格' : tx(language, "Traditional Practice Style")}
            onValueChange={(val) => {
              void Haptics.selectionAsync().catch(() => {});
              void updateSettings({ traditionalMode: val }).catch(() => {});
            }}
            trackColor={switchTrackColor}
            ios_backgroundColor={colors.border}
            thumbColor="#fff"
          />
        </View>
        <SettingsDivider color={colors.divider} />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isHant ? '🏆 職業運動員專業模式' : isZh ? '🏆 职业运动员专业模式' : isEs ? '🏆 Modo Atleta Pro' : tx(language, "🏆 Pro Athlete Rhythm Mode")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isHant
                ? '適配訓練日 / 賽前蓄能 / 比賽日 / 賽後 HRV 修復節律（免費開啟）'
                : isZh
                ? '适配训练日 / 赛前蓄能 / 比赛日 / 赛后 HRV 修复节律（免费开启）'
                : isEs
                ? 'Fases de Entreno, Pre-Juego, Partido y Recuperación HRV (Gratis)'
                : tx(language, "Adapts fueling, box breathing & HRV recovery for Training/Taper/Match (Free)")}
            </Text>
          </View>
          <Switch
            accessibilityRole="switch"
            value={Boolean(settings.athleteMode)}
            accessibilityLabel={isHant ? '職業運動員專業模式' : isZh ? '职业运动员专业模式' : tx(language, "🏆 Pro Athlete Rhythm Mode")}
            onValueChange={(val) => {
              void Haptics.selectionAsync().catch(() => {});
              void updateSettings({
                athleteMode: val,
                athleteDayPhase: settings.athleteDayPhase || 'training',
              }).catch(() => {});
            }}
            trackColor={switchTrackColor}
            ios_backgroundColor={colors.border}
            thumbColor="#fff"
          />
        </View>
        <SettingsDivider color={colors.divider} />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isHant ? '⚖️ 生理節律安全模式' : isZh ? '⚖️ 生理节律安全模式' : isEs ? '⚖️ Perfil Fisiológico' : tx(language, "⚖️ Physiology Mode")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isHant
                ? (settings.vitalityProfile === 'female_cycle'
                    ? '女性護航模式：⛔ 已禁止「煉精化氣」，提供免費 7 天經期暫停與耳根圓通打坐'
                    : '男性節律模式：開放「晨起煉精化氣打坐」與職業運動員封訓輔助（女性請開啟此項）')
                : isZh
                ? (settings.vitalityProfile === 'female_cycle'
                    ? '女性护航模式：⛔ 已禁止「炼精化气」，提供免费 7 天经期暂停与耳根圆通打坐'
                    : '男性节律模式：开放「晨起炼精化气打坐」与职业运动员封训辅助（女性请开启此项）')
                : isEs
                ? (settings.vitalityProfile === 'female_cycle'
                    ? 'Modo femenino: ⛔ Retención desactivada por seguridad y pausa menstrual gratis'
                    : 'Modo masculino: habilita meditación vital matinal y foco atlético')
                : (settings.vitalityProfile === 'female_cycle'
                    ? tx(language, "Female Cycle-Safe: ⛔ Jing-to-Qi disabled for safety; Free 7d Period Pause ready")
                    : tx(language, "Male Rhythm: enables Morning Vitality Meditation & Camp Conservation assist"))}
            </Text>
          </View>
          <Switch
            accessibilityRole="switch"
            value={settings.vitalityProfile === 'female_cycle'}
            accessibilityLabel={isHant ? '生理節律安全模式' : isZh ? '生理节律安全模式' : tx(language, "⚖️ Physiology Mode")}
            onValueChange={(isFemale) => {
              void Haptics.selectionAsync().catch(() => {});
              void updateSettings({
                vitalityProfile: isFemale ? 'female_cycle' : 'classic_male',
                ...(isFemale ? {} : { cyclePauseActive: false, cyclePauseUntilDate: undefined }),
              }).catch(() => {});
              if (isFemale) {
                Alert.alert(
                  isHant
                    ? '已開啟女性生理安全護航'
                    : isZh
                    ? '已开启女性生理安全护航'
                    : isEs
                    ? 'Modo Femenino Seguro Activado'
                    : tx(language, "Female Safety Mode Enabled"),
                  isHant
                    ? '為保護盆底肌與經期節律，已自動禁止「煉精化氣」功能；您仍可免費使用 7 日生理期暫停、7 日一念代萬念與進階「耳根圓通」打坐。'
                    : isZh
                    ? '为保护盆底肌与经期节律，已自动禁止「炼精化气」功能；您仍可免费使用 7 日生理期暂停、7 日一念代万念与进阶「耳根圆通」打坐。'
                    : isEs
                    ? 'Por seguridad del suelo pélvico y equilibrio hormonal, la práctica masculina se ha desactivado automáticamente. Puedes usar gratis la Pausa Menstrual, Mente Serena y Meditación Auditiva.'
                    : tx(language, "For pelvic-floor & hormonal cycle safety, Jing-to-Qi breath-retention is now disabled. Free 7d Period Rest, 7-Day Still-Mind, and Ear-Organ meditation remain available.")
                );
              }
            }}
            trackColor={roseSwitchTrackColor}
            ios_backgroundColor={colors.border}
            thumbColor="#fff"
          />
        </View>
        <SettingsDivider color={colors.divider} />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isHant ? '🩸 女性生理期溫養暫停（免費）' : isZh ? '🩸 女性生理期温养暂停（免费）' : isEs ? '🩸 Pausa Menstrual (Gratis)' : tx(language, "🩸 Period Rest Mode (Free)")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isHant
                ? '經期一鍵暫停煉精化氣與嚴格斷食，自動保留連勝 7 天（不扣暫停券）'
                : isZh
                ? '经期一键暂停炼精化气与严格断食，自动保留连胜 7 天（不扣暂停券）'
                : isEs
                ? 'Pausa gratuita de 7 días con protección de racha y sin respiración intensa'
                : tx(language, "Pauses strict fasts & upward breathwork with free 7-day streak protection")}
            </Text>
          </View>
          <Switch
            accessibilityRole="switch"
            value={Boolean(settings.cyclePauseActive)}
            accessibilityLabel={isHant ? '女性生理期溫養暫停' : isZh ? '女性生理期温养暂停（免费）' : tx(language, "🩸 Period Rest Mode (Free)")}
            onValueChange={(val) => {
              void Haptics.selectionAsync().catch(() => {});
              const today = getLocalDateString();
              void updateSettings({
                cyclePauseActive: val,
                cyclePauseUntilDate: val ? addLocalDays(today, 6) : undefined,
                vitalityProfile: val ? 'female_cycle' : settings.vitalityProfile,
              }).catch(() => {});
            }}
            trackColor={switchTrackColor}
            ios_backgroundColor={colors.border}
            thumbColor="#fff"
          />
        </View>
        {settings.pausePass && (
          <>
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label={isHant ? '🛡️ 護航暫停券生效中' : isZh ? '🛡️ 护航暂停券生效中' : tx(language, "🛡️ Active Pause Pass")}
              value={`${
                (() => {
                  const found = PAUSE_REASONS.find((r) => r.id === settings.pausePass?.reason);
                  return found ? localizePauseReason(found, language) : settings.pausePass.reason;
                })()
              } (${settings.pausePass.startDate} ~ ${settings.pausePass.endDate}) · ${isHant ? '點此解除' : isZh ? '点此解除' : tx(language, "Tap to clear")}`}
              onPress={() => {
                Alert.alert(
                  isHant ? '提前結束護航暫停？' : isZh ? '提前结束护航暂停？' : tx(language, "End Pause Pass Early?"),
                  isHant ? '解除後將恢復正常節律判定，已保護天數繼續保留連勝。' : isZh ? '解除后将恢复正常节律判定，已保护天数继续保留连胜。' : tx(language, "Resume regular schedule while keeping protected streak days."),
                  [
                    { text: t.cancel, style: 'cancel' },
                    {
                      text: isHant ? '確認解除' : isZh ? '确认解除' : tx(language, "Clear"),
                      onPress: () => updateSettings({ pausePass: null }),
                    },
                  ]
                );
              }}
            />
          </>
        )}
      </Card>

      {/* 打卡提醒设置 */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t.checkInReminder}</Text>
      <Card>
        <View style={styles.settingItem}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>{t.enableDailyReminder}</Text>
          <Switch
            accessibilityRole="switch"
            value={settings.enableNotifications}
            accessibilityLabel={t.enableDailyReminder}
            onValueChange={handleToggleNotifications}
            trackColor={switchTrackColor}
            ios_backgroundColor={colors.border}
            thumbColor="#fff"
          />
        </View>
        {settings.enableNotifications && (
          <>
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label={t.notificationTime}
              value={settings.reminderTime || '20:00'}
              onPress={() => {
                const parsed = parseReminderTime(settings.reminderTime);
                setTempHourInput(parsed.hour);
                setTempMinuteInput(parsed.minute);
                setShowTimePicker(true);
              }}
            />
            <SettingsDivider color={colors.divider} />
            <View style={styles.settingItem}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {isHant ? '🌊 欲念高峰前 15 分鐘防護' : isZh ? '🌊 欲念高峰前 15 分钟防护' : isEs ? '🌊 Guardia 15m Pre-Antojo' : tx(language, "🌊 15m Pre-Craving Guard")}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textLight }]}>
                  {isHant
                    ? '按歷史嘴饞高發時辰（預設 20:45）發送溫和喝水呼吸提示'
                    : isZh
                    ? '按历史嘴馋高发时辰（默认 20:45）发送温和喝水呼吸提示'
                    : isEs
                    ? 'Aviso suave 15 min antes de tu franja crítica de antojo'
                    : tx(language, "Gentle hydration & breath cue 15m before your peak craving window")}
                </Text>
              </View>
              <Switch
                accessibilityRole="switch"
                value={settings.smartNotifications?.cravingGuard !== false}
                accessibilityLabel={isHant ? '欲念高峰前 15 分鐘防護' : isZh ? '欲念高峰前 15 分钟防护' : tx(language, "🌊 15m Pre-Craving Guard")}
                onValueChange={(val) => {
                  void Haptics.selectionAsync().catch(() => {});
                  void updateSettings({
                    smartNotifications: {
                      ...(settings.smartNotifications || {}),
                      cravingGuard: val,
                    },
                  }).catch(() => {});
                }}
                trackColor={switchTrackColor}
                ios_backgroundColor={colors.border}
                thumbColor="#fff"
              />
            </View>
            <SettingsDivider color={colors.divider} />
            <View style={styles.settingItem}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {isHant ? '🛡️ 晚間連勝守護提醒' : isZh ? '🛡️ 晚间连胜守护提醒' : isEs ? '🛡️ Rescate Nocturno de Racha' : tx(language, "🛡️ Evening Streak Rescue")}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textLight }]}>
                  {isHant
                    ? '21:30 尚未打卡時溫馨提示完成記錄或使用連勝豁免券'
                    : isZh
                    ? '21:30 尚未打卡时温馨提示完成记录或使用连胜豁免券'
                    : isEs
                    ? 'Aviso a las 21:30 si falta tu registro para no perder tu racha'
                    : tx(language, "21:30 nudge when you have a streak to log or apply a Pause Pass")}
                </Text>
              </View>
              <Switch
                accessibilityRole="switch"
                value={settings.smartNotifications?.streakRescue !== false}
                accessibilityLabel={isHant ? '晚間連勝守護提醒' : isZh ? '晚间连胜守护提醒' : tx(language, "🛡️ Evening Streak Rescue")}
                onValueChange={(val) => {
                  void Haptics.selectionAsync().catch(() => {});
                  void updateSettings({
                    smartNotifications: {
                      ...(settings.smartNotifications || {}),
                      streakRescue: val,
                    },
                  }).catch(() => {});
                }}
                trackColor={switchTrackColor}
                ios_backgroundColor={colors.border}
                thumbColor="#fff"
              />
            </View>
          </>
        )}
      </Card>

      {/* 数据记录 */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isHant ? '數據記錄' : isZh ? '数据记录' : isEs ? 'Registros' : tx(language, "Records")}
      </Text>
      <Card>
        <SettingItemRow
          colors={colors}
          label={isHant ? '📊 統計數據' : isZh ? '📊 统计数据' : isEs ? '📊 Estadísticas' : tx(language, "📊 Statistics")}
          onPress={() => navigation.navigate('Stats')}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '📅 打卡歷史' : isZh ? '📅 打卡历史' : isEs ? '📅 Historial' : tx(language, "📅 History")}
          onPress={() => navigation.navigate('History')}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '🍽️ 飲食記錄' : isZh ? '🍽️ 饮食记录' : isEs ? '🍽️ Comidas' : tx(language, "🍽️ Meals")}
          onPress={() => navigation.navigate('Meals')}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '🪐 七政流注 · 24h 經絡盤' : isZh ? '🪐 七政流注 · 24h 经络盘' : isEs ? '🧭 Reloj Corporal MTC · 24h' : tx(language, "🧭 TCM Body Clock · 24h")}
          value={isHant ? '七政值時 · 旺相 · 臟腑' : isZh ? '七政值时 · 旺相 · 脏腑' : isEs ? 'Circadiano · Elementos · Meridianos' : tx(language, "Circadian · Five Elements · Meridians")}
          onPress={() => navigation.navigate('QiZheng')}
        />
      </Card>

      {/* Social / Community */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isHant ? '同修社區' : isZh ? '同修社区' : isEs ? 'Comunidad' : tx(language, "Community")}
      </Text>
      <Card>
        <SettingItemRow
          colors={colors}
          label={isHant ? '法號/暱稱' : isZh ? '法号/昵称' : tx(language, "Nickname")}
          value={social.nickname?.trim() ? social.nickname.trim() : `${myCardRow.baseName} (${tx(language, 'Not set')})`}
          onPress={() => {
            setNicknameInput(social.nickname || '');
            setNicknameSeed(Date.now());
            setShowNicknameModal(true);
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isZh ? '👥 同修好友' : tx(language, "👥 Friends")}
          value={social.friends.length > 0 ? `${social.friends.length}` : undefined}
          onPress={() => navigation.navigate('Friends')}
        />
        <SettingsDivider color={colors.divider} />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isHant ? '我的同修碼' : isZh ? '我的同修码' : tx(language, "Friend Code")}
            </Text>
            <Text
              style={[styles.settingDesc, { color: colors.textLight, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]}
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {social.userId}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '複製' : isZh ? '复制' : tx(language, "Copy")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{ flexShrink: 0 }}
            onPress={async () => {
              if (!social.userId) return;
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              try {
                await Clipboard.setStringAsync(social.userId);
                if (isMountedRef.current) {
                  Alert.alert(isHant ? '已複製' : isZh ? '已复制' : tx(language, "Copied!"));
                }
              } catch {
                // Ignore clipboard failure
              }
            }}
          >
            <Text style={[styles.settingValue, { color: colors.primary }]}>
              {isHant ? '複製' : isZh ? '复制' : tx(language, "Copy")}
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* 通用设置 */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t.generalSettings}</Text>
      <Card>
        <SettingItemRow
          colors={colors}
          label={t.language}
          value={LANGUAGE_LIST.find(l => l.code === settings.language)?.nativeName || settings.language}
          onPress={() => {
            setShowLanguagePicker(true);
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={t.theme}
          value={
            settings.theme === 'light'
              ? t.themeLight
              : settings.theme === 'dark'
              ? t.themeDark
              : t.themeAuto
          }
          onPress={() => {
            setShowThemePicker(true);
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={t.weightUnit}
          value={settings.weightUnit === 'kg' ? t.kg : t.lb}
          onPress={() => {
            setShowWeightUnitPicker(true);
          }}
        />
        <SettingsDivider color={colors.divider} />
        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <Text style={[styles.settingLabel, { color: colors.text, marginBottom: 8 }]}>
            {isHant ? '🎨 東方美學皮膚' : isZh ? '🎨 东方美学皮肤' : isEs ? '🎨 Tema Oriental' : tx(language, "🎨 Eastern Aesthetic Skin")}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            accessibilityRole="tablist"
            contentContainerStyle={{ gap: 8 }}
          >
            {THEME_SKINS.map((skin) => {
              const locked = !isLiteUnlocked && isProSkin(skin.id);
              const active = !locked && (settings.themeSkin || 'bamboo') === skin.id;
              const skinLabel = isZh ? skin.nameZh : isEs ? skin.nameEs : tx(language, skin.nameEn);
              return (
                <TouchableOpacity
                  key={skin.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active, disabled: locked }}
                  accessibilityLabel={skinLabel}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    if (locked) {
                      openProStore(
                        isHant
                          ? `「${skin.nameZh}」屬於雅緻版 Lite / 全享 Pro 東方美學皮膚`
                          : isZh
                          ? `「${skin.nameZh}」属于雅致版 Lite / 全享 Pro 东方美学皮肤`
                          : isEs
                          ? `El tema "${skin.nameEs}" requiere NoonFast Lite o Pro.`
                          : txf(language, "\"{0}\" is included in NoonFast Lite & Pro.", tx(language, skin.nameEn)),
                        'lite'
                      );
                      return;
                    }
                    void updateSettings({ themeSkin: skin.id }).catch(() => {});
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: active ? skin.swatchPrimary : colors.border,
                    backgroundColor: active
                      ? safeHexAlpha(skin.swatchPrimary, '1A', primaryHex)
                      : colors.backgroundSecondary,
                  }}
                >
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: skin.swatchPrimary,
                      borderWidth: 2,
                      borderColor: skin.swatchBg,
                    }}
                  />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.primary : colors.text }}>
                    {skinLabel}
                    {locked ? ' 🔒' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Card>

      {Platform.OS === 'ios' && (
        <>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {isHant ? 'Apple 生態聯動' : isZh ? 'Apple 生态联动' : isEs ? 'Ecosistema Apple' : tx(language, "Apple Ecosystem Sync")}
          </Text>
          <Card>
            <SettingItemRow
              colors={colors}
              label={isZh ? '❤️ Apple Health 健康同步' : isEs ? '❤️ Apple Health' : tx(language, "❤️ Apple Health Sync")}
              value={
                healthMetrics?.authorized
                  ? isHant
                    ? `已連接 · 睡眠 ${fmtSleep(healthMetrics.lastNightSleepHours)}h`
                    : isZh
                    ? `已连接 · 睡眠 ${fmtSleep(healthMetrics.lastNightSleepHours)}h`
                    : txf(language, "Connected · {0}h", fmtSleep(healthMetrics.lastNightSleepHours))
                  : isHant
                  ? '點擊授權讀取'
                  : isZh
                  ? '点击授权读取'
                  : tx(language, "Tap to connect")
              }
              onPress={async () => {
                if (cloudSyncBusyRef.current) return;
                cloudSyncBusyRef.current = true;
                try {
                  const res = await syncAppleHealth();
                  if (!isMountedRef.current) return;
                  Alert.alert(
                    isHant ? 'Apple Health（僅本機分析）' : isZh ? 'Apple Health（仅本机分析）' : tx(language, "Apple Health (On-Device Only)"),
                    res.authorized
                      ? isHant
                        ? `已安全同步至本機：\n• 昨夜睡眠：${fmtSleep(res.lastNightSleepHours)}h\n• 靜息心率：${res.restingHeartRateBpm ?? '--'} bpm\n• HRV：${res.hrvMs ?? '--'} ms\n• 步數/活動消耗：${res.todaySteps ?? '--'} 步 / ${res.activeCaloriesKcal ?? '--'} kcal\n\n🔒 所有健康指標僅在裝置本地計算建議，絕不上傳任何雲端。`
                        : isZh
                        ? `已安全同步至本机：\n• 昨夜睡眠：${fmtSleep(res.lastNightSleepHours)}h\n• 静息心率：${res.restingHeartRateBpm ?? '--'} bpm\n• HRV：${res.hrvMs ?? '--'} ms\n• 步数/活动消耗：${res.todaySteps ?? '--'} 步 / ${res.activeCaloriesKcal ?? '--'} kcal\n\n🔒 所有健康指标仅在设备本地计算建议，绝不上传任何云端。`
                        : txf(language, "Synced locally:\nSleep: {0}h · RHR: {1} bpm · HRV: {2} ms · Steps: {3}\n\n100% processed locally on your device — never uploaded.", fmtSleep(res.lastNightSleepHours), res.restingHeartRateBpm ?? '--', res.hrvMs ?? '--', res.todaySteps ?? '--')
                      : isHant
                      ? '未能取得健康權限，可在 iPhone「健康」中開啟授權，或直接用下方本機隱私記錄入口。'
                      : isZh
                      ? '未能获取健康权限，可在 iPhone「健康」中开启授权，或直接用下方本机隐私记录入口。'
                      : tx(language, "Health access not granted. Enable in Apple Health or use the local quick log below.")
                  );
                } catch {
                  // Ignore HealthKit read failure
                } finally {
                  cloudSyncBusyRef.current = false;
                }
              }}
            />
            <SettingsDivider color={colors.divider} />
            <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {isHant ? '☁️ iCloud 私有自動備份' : isZh ? '☁️ iCloud 私有自动备份' : isEs ? '☁️ Copia en iCloud' : tx(language, "☁️ iCloud Auto Backup")}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textSecondary, marginTop: 2 }]}>
                  {formattedLastSync
                    ? `${isHant ? '上次同步：' : isZh ? '上次同步：' : tx(language, "Last synced: ")}${formattedLastSync}`
                    : isHant
                    ? '靜默同步打卡與打坐記錄，換機一鍵恢復'
                    : isZh
                    ? '静默同步打卡与打坐记录，换机一键恢复'
                    : tx(language, "Private iCloud sync across your iPhones")}
                </Text>
              </View>
              <Switch
                accessibilityRole="switch"
                value={settings.autoCloudSync !== false && settings.iCloudAutoSync !== false}
                accessibilityLabel={isHant ? 'iCloud 私有自動備份' : isZh ? 'iCloud 私有自动备份' : tx(language, "☁️ iCloud Auto Backup")}
                onValueChange={(val) => {
                  void Haptics.selectionAsync().catch(() => {});
                  void updateSettings({ autoCloudSync: val, iCloudAutoSync: val }).catch(() => {});
                  if (val) {
                    void syncToICloud().catch(() => {});
                  }
                }}
                trackColor={switchTrackColor}
                ios_backgroundColor={colors.border}
                thumbColor={settings.autoCloudSync !== false && settings.iCloudAutoSync !== false ? colors.primary : colors.textLight}
              />
            </View>
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label={
                (isZh ? '⬆️ 立即同步至 iCloud' : isEs ? '⬆️ Sincronizar a iCloud' : tx(language, "⬆️ Sync to iCloud Now")) +
                (!isProUnlocked ? ' (Pro 🔒)' : '')
              }
              onPress={async () => {
                if (!isProUnlocked) {
                  openProStore(
                    isHant
                      ? 'iCloud 私有同步屬於全享 Pro 權益（本地 JSON 備份永久免費）'
                      : isZh
                      ? 'iCloud 私有同步属于全享 Pro 权益（本地 JSON 备份永久免费）'
                      : tx(language, "iCloud sync requires NoonFast Pro (local JSON backup stays free)."),
                    'pro'
                  );
                  return;
                }
                if (cloudSyncBusyRef.current) return;
                cloudSyncBusyRef.current = true;
                try {
                  const res = await syncToICloud();
                  if (isMountedRef.current) {
                    Alert.alert('iCloud', res.message);
                  }
                } catch (e) {
                  if (isMountedRef.current) {
                    Alert.alert('iCloud', e instanceof Error ? e.message : String(e));
                  }
                } finally {
                  cloudSyncBusyRef.current = false;
                }
              }}
            />
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label={
                (isHant ? '⬇️ 從 iCloud 恢復備份' : isZh ? '⬇️ 从 iCloud 恢复备份' : isEs ? '⬇️ Restaurar de iCloud' : tx(language, "⬇️ Restore from iCloud")) +
                (!isProUnlocked ? ' (Pro 🔒)' : '')
              }
              onPress={async () => {
                if (!isProUnlocked) {
                  openProStore(
                    isHant
                      ? '從 iCloud 恢復備份屬於全享 Pro 權益'
                      : isZh
                      ? '从 iCloud 恢复备份属于全享 Pro 权益'
                      : tx(language, "iCloud restore requires NoonFast Pro."),
                    'pro'
                  );
                  return;
                }
                if (cloudSyncBusyRef.current) return;
                cloudSyncBusyRef.current = true;
                try {
                  const res = await restoreFromICloud();
                  if (isMountedRef.current) {
                    Alert.alert('iCloud', res.message);
                  }
                } catch (e) {
                  if (isMountedRef.current) {
                    Alert.alert('iCloud', e instanceof Error ? e.message : String(e));
                  }
                } finally {
                  cloudSyncBusyRef.current = false;
                }
              }}
            />
          </Card>
        </>
      )}

      {/* 100% 本机隐私健康个性化（绝不上云） */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isHant ? '隱私優先 · 本機健康輔助決策' : isZh ? '隐私优先 · 本机健康辅助决策' : isEs ? 'Salud Local (Cero Nube)' : tx(language, "Privacy-First Local Health Coaching")}
      </Text>
      <Card>
        <View style={{ padding: 14, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary, flex: 1 }}>
              {localAdvice.privacyBadge}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '本機錄入 / 更新' : isZh ? '本机录入 / 更新' : tx(language, "Local Input")}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setLhSleepInput(
                  healthMetrics?.lastNightSleepHours != null ? String(healthMetrics.lastNightSleepHours) : ''
                );
                setLhRhrInput(
                  healthMetrics?.restingHeartRateBpm != null ? String(healthMetrics.restingHeartRateBpm) : ''
                );
                setLhHrvInput(healthMetrics?.hrvMs != null ? String(healthMetrics.hrvMs) : '');
                setLhStepsInput(
                  healthMetrics?.todaySteps != null ? String(healthMetrics.todaySteps) : ''
                );
                setShowLocalHealthModal(true);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10,
                backgroundColor: safeHexAlpha(primaryHex, '16'),
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary }}>
                {isHant ? '本機錄入 / 更新' : isZh ? '本机录入 / 更新' : tx(language, "Local Input")}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.text }}>
            {localAdvice.headline}
          </Text>
          {localAdvice.signalPills.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {localAdvice.signalPills.map((sp) => (
                <View
                  key={sp.id}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8,
                    backgroundColor: colors.backgroundSecondary,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
                    {`${sp.label} ${sp.value}`}
                  </Text>
                </View>
              ))}
            </View>
          )}
          <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
            {`${localAdvice.fastingTip}\n${localAdvice.meditationTip}`}
          </Text>
          {Platform.OS === 'android' && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                isHant
                  ? 'Android Health Connect 本機健康聯動'
                  : isZh
                  ? 'Android Health Connect 本机健康联动'
                  : isEs
                  ? 'Android Health Connect (Local)'
                  : tx(language, "❤️ Android Health Connect Local Sync")
              }
              onPress={async () => {
                void Haptics.selectionAsync().catch(() => {});
                if (cloudSyncBusyRef.current) return;
                cloudSyncBusyRef.current = true;
                try {
                  const status = await getHealthConnectStatus();
                  if (!isMountedRef.current) return;
                  if (!status.available) {
                    Alert.alert(
                      isHant ? 'Android Health Connect（僅本機）' : isZh ? 'Android Health Connect（仅本机）' : tx(language, "Android Health Connect (Local)"),
                      isHant
                        ? '目前裝置尚未啟用 Health Connect 服務，您可繼續使用上方「本機錄入 / 更新」記錄睡眠與心率，所有數據均嚴格儲存在本機，絕不上雲。'
                        : isZh
                        ? '当前设备尚未启用 Health Connect 服务，您可继续使用上方「本机录入 / 更新」记录睡眠与心率，所有数据均严格保存在本机，绝不上云。'
                        : tx(language, "Health Connect is not installed on this device yet. Use Local Input above—all health metrics remain 100% on-device.")
                    );
                    return;
                  }
                  const res = await syncAppleHealth();
                  if (!isMountedRef.current) return;
                  if (res.authorized) {
                    Alert.alert(
                      isHant ? 'Health Connect 已在本機讀取' : isZh ? 'Health Connect 已在本机读取' : tx(language, "Health Connect Synced Locally"),
                      isHant
                        ? `已安全讀取至本機：\n• 睡眠：${fmtSleep(res.lastNightSleepHours)}h\n• 步數：${res.todaySteps ?? '--'}\n• 靜息心率：${res.restingHeartRateBpm ?? '--'} bpm · HRV：${res.hrvMs ?? '--'} ms\n\n🔒 全部健康數據僅在本機離線分析，絕不上雲。`
                        : isZh
                        ? `已安全读取至本机：\n• 睡眠：${fmtSleep(res.lastNightSleepHours)}h\n• 步数：${res.todaySteps ?? '--'}\n• 静息心率：${res.restingHeartRateBpm ?? '--'} bpm · HRV：${res.hrvMs ?? '--'} ms\n\n🔒 全部健康数据仅在本机离线分析，绝不上云。`
                        : txf(language, "Synced locally on-device:\nSleep: {0}h · Steps: {1} · RHR: {2} bpm", fmtSleep(res.lastNightSleepHours), res.todaySteps ?? '--', res.restingHeartRateBpm ?? '--')
                    );
                    return;
                  }
                  await openAndroidHealthConnect();
                } catch {
                  // Ignore Health Connect read failure
                } finally {
                  cloudSyncBusyRef.current = false;
                }
              }}
              style={{
                marginTop: 4,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: safeHexAlpha(primaryHex, '40'),
                backgroundColor: safeHexAlpha(primaryHex, '10'),
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                {isHant
                  ? '❤️ Android Health Connect 本機健康聯動'
                  : isZh
                  ? '❤️ Android Health Connect 本机健康联动'
                  : isEs
                  ? '❤️ Android Health Connect (Local)'
                  : tx(language, "❤️ Android Health Connect Local Sync")}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </Card>

      {/* 已上线亮点 & 永久免费承诺 */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isHant ? '清淨修行體驗' : isZh ? '清净修行体验' : isEs ? 'Experiencia Consciente' : tx(language, "Mindful Experience")}
      </Text>
      <Card>
        <Text style={[styles.settingLabel, { color: colors.primary, fontWeight: '700', marginBottom: 6 }]}>
          {isHant ? '零廣告 · 本地隱私優先 · 核心永久免費' : isZh ? '零广告 · 本地隐私优先 · 核心永久免费' : isEs ? 'Cero Anuncios · Privacidad Local · Núcleo Gratis' : tx(language, "Zero Ads · Local Privacy First · Core Always Free")}
        </Text>
        <Text style={[styles.settingDesc, { color: colors.textSecondary, lineHeight: 19 }]}>
          {isHant
            ? '支援東方美學 4 套皮膚、雙軌白噪音混音、閉眼觸覺觀息、節氣日籤、十二時辰欲念潮汐分析，以及 iOS 桌面小工具/靈動島與 Apple Health / iCloud 同步。'
            : isZh
            ? '支持东方美学 4 套皮肤、双轨白噪音混音、闭眼触觉观息、节气日签、十二时辰欲念潮汐分析，以及 iOS 桌面小组件/灵动岛与 Apple Health / iCloud 同步。'
            : isEs
            ? 'Incluye 4 temas orientales, mezclador dual, respiración táctil, marea de antojos y sincronización con Apple Health, iCloud y Widgets.'
            : tx(language, "Includes 4 Eastern skins, dual ambient mixer, eyes-closed haptic breathwork, 12-Shichen Craving Tide, plus Apple Health, iCloud & Widgets.")}
        </Text>
      </Card>

      {/* 本地备份与迁移 */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isHant ? '數據備份與恢復' : isZh ? '数据备份与恢复' : isEs ? 'Copia de Seguridad y Restauración' : tx(language, "Backup & Restore")}
      </Text>
      <Card>
        <SettingItemRow
          colors={colors}
          label={isHant ? '📤 匯出並分享 JSON 備份' : isZh ? '📤 导出并分享 JSON 备份' : tx(language, "📤 Export & Share JSON Backup")}
          value={isBackupBusy ? (isHant ? '處理中…' : isZh ? '处理中…' : tx(language, "Working…")) : (isHant ? '檔案+剪貼板' : isZh ? '文件+剪贴板' : tx(language, "File + Clipboard"))}
          onPress={async () => {
            if (backupBusyRef.current) return;
            backupBusyRef.current = true;
            setIsBackupBusy(true);
            try {
              const json = await exportBackupJson();
              if (!isMountedRef.current) return;
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              await Clipboard.setStringAsync(json).catch(() => {});
              if (!isMountedRef.current) return;
              const fileName = `guowubushi-backup-${getLocalDateString()}.json`;
              const backupFile = new File(Paths.cache, fileName);
              backupFile.create({ overwrite: true });
              backupFile.write(json);
              if (await isSharingAvailableAsync()) {
                await shareAsync(backupFile.uri, {
                  mimeType: 'application/json',
                  dialogTitle: isHant ? '儲存或分享過午不食備份' : isZh ? '保存或分享过午不食备份' : tx(language, "Save or Share Fasting Backup"),
                });
              } else {
                await Share.share({ message: json, title: fileName });
              }
            } catch (e) {
              if (isMountedRef.current) {
                Alert.alert(isHant ? '匯出失敗' : isZh ? '导出失败' : tx(language, "Export Failed"), e instanceof Error ? e.message : String(e));
              }
            } finally {
              backupBusyRef.current = false;
              if (isMountedRef.current) {
                setIsBackupBusy(false);
              }
            }
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '📋 僅複製備份 JSON 到剪貼板' : isZh ? '📋 仅复制备份 JSON 到剪贴板' : tx(language, "📋 Copy Backup JSON")}
          onPress={async () => {
            if (backupBusyRef.current) return;
            backupBusyRef.current = true;
            try {
              const json = await exportBackupJson();
              if (!isMountedRef.current) return;
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              await Clipboard.setStringAsync(json);
              if (isMountedRef.current) {
                Alert.alert(
                  isHant ? '已複製備份' : isZh ? '已复制备份' : tx(language, "Backup Copied"),
                  isHant ? `共 ${json.length} 字元，可貼上到備忘錄或換機恢復。` : isZh ? `共 ${json.length} 字符，可粘贴到备忘录或换机恢复。` : txf(language, "Copied {0} chars to clipboard.", json.length)
                );
              }
            } catch (e) {
              if (isMountedRef.current) {
                Alert.alert(isHant ? '複製失敗' : isZh ? '复制失败' : tx(language, "Copy Failed"), e instanceof Error ? e.message : String(e));
              }
            } finally {
              backupBusyRef.current = false;
            }
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '📥 從 JSON 恢復數據' : isZh ? '📥 从 JSON 恢复数据' : tx(language, "📥 Restore from JSON")}
          value={isHant ? '嚴格校驗覆蓋本地記錄' : isZh ? '严格校验覆盖本地记录' : tx(language, "Validate & restore")}
          onPress={() => {
            setImportJsonText('');
            setShowImportModal(true);
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '🪷 重新運行個人化引導' : isZh ? '🪷 重新运行个性化引导' : isEs ? '🪷 Reconfigurar Guía Inicial' : tx(language, "🪷 Re-run Personalization Onboarding")}
          value={settings.onboardingPersona === 'eastern_zen' ? (isHant ? '東方禪修風' : isZh ? '东方禅修风' : tx(language, "Eastern Zen")) : (isHant ? '現代極簡風' : isZh ? '现代极简风' : tx(language, "Clean Circadian"))}
          onPress={() => {
            requestOnboardingRerun();
          }}
        />
        <SettingsDivider color={colors.divider} />
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>
            {isHant ? '🧭 底部第 3 頁籤切換模式' : isZh ? '🧭 底部第 3 页签切换模式' : isEs ? '🧭 Pestaña 3 Dinámica' : tx(language, "🧭 Dynamic 3rd Tab Mode")}
          </Text>
          <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
            {isHant
              ? '自動按個人化定位展示「飲食營養」或「參同契丹道」，也可手動鎖定（中文版底部已常駐獨立「聽經」頁籤）'
              : isZh
              ? '自动按个性化定位展示「饮食营养」或「参同契丹道」，也可手动锁定（中文版底部已常驻独立「听经」页签）'
              : tx(language, "Follows your persona automatically, or lock Nutrition or Alchemy")}
          </Text>
          <View
            accessibilityRole="tablist"
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 }}
          >
            {(
              [
                { id: 'auto' },
                { id: 'cantongqi' },
                { id: 'meals' },
              ] as const
            ).map((opt) => {
              const currentMode = settings.thirdTabMode || 'auto';
              const active = currentMode === opt.id;
              const optLabel = localizeThirdTabMode(opt.id, language);
              return (
                <TouchableOpacity
                  key={opt.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={optLabel}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    void updateSettings({ thirdTabMode: opt.id }).catch(() => {});
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? safeHexAlpha(primaryHex, '18') : colors.backgroundSecondary,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: active ? '800' : '600',
                      color: active ? colors.primary : colors.textSecondary,
                    }}
                  >
                    {optLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Card>

      {/* 关于 */}
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t.about}</Text>
      <Card>
        <SettingItemRow
          colors={colors}
          label={affiliationView.affCopy.settingsLabel}
          value={affiliationView.affBadge || affiliationView.affCopy.unsetLabel}
          onPress={() => {
            setAffCustomInput(affiliationView.aff?.customStatus || '');
            setAffDharmaInput(affiliationView.aff?.dharmaTitle || '');
            setShowAffiliationModal(true);
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '🪪 我的修行名片與曲線' : isZh ? '🪪 我的修行名片与曲线' : tx(language, 'My Practitioner Card')}
          value={`${myCardRow.baseName} · 📈`}
          onPress={() => {
            setShowMyCardModal(true);
          }}
        />
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '分享應用' : isZh ? '分享应用' : isEs ? 'Compartir App' : tx(language, "Share App")}
          onPress={handleShareApp}
          rightElement={<Text style={{ fontSize: 20 }}>📤</Text>}
        />
        <SettingItemRow colors={colors} label={t.version} value={Constants.expoConfig?.version || '1.0.81'} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '隱私政策' : isZh ? '隐私政策' : tx(language, "Privacy Policy")}
          onPress={() => {
            void Linking.openURL('https://github.com/lijingmt/guowubushi-fasting/blob/main/PRIVACY_POLICY.md').catch(() => {});
          }}
        />
        {isZh && (
          <SettingItemRow
            colors={colors}
            label={isHant ? '📜 原創與版權聲明' : '📜 原创与版权声明'}
            value={isHant ? '《過午不食》原創 · 公版古籍' : '《过午不食》原创 · 公版古籍'}
            onPress={() => {
              Alert.alert(
                isHant ? '《過午不食》原創與版權聲明' : '《过午不食》原创与版权声明',
                isHant
                  ? '本應用「聽經藏經閣」所涉經典原典均取材自全球公有領域古代典籍；全部導讀文稿、古漢語多音字校音及立體聲音頻均由《過午不食》原創製作並享有完整版權，永久免費開放。'
                  : '本应用「听经藏经阁」所涉经典原典均取材自全球公有领域古代典籍；全部导读文稿、古汉语多音字校音及立体声音频均由《过午不食》原创制作并享有完整版权，永久免费开放。'
              );
            }}
          />
        )}
        <SettingsDivider color={colors.divider} />
        <SettingItemRow
          colors={colors}
          label={isHant ? '👋 重置歡迎頁' : isZh ? '👋 重置欢迎页' : tx(language, "👋 Reset Welcome")}
          value={isHant ? '重新顯示用戶協議' : isZh ? '重新显示用户协议' : tx(language, "Show welcome screen again")}
          onPress={async () => {
            try {
              await AsyncStorage.removeItem('@guowu_terms_agreed');
              if (isMountedRef.current) {
                Alert.alert(
                  isHant ? '已重置' : isZh ? '已重置' : tx(language, "Reset Complete"),
                  isHant ? '下次啟動將顯示歡迎頁面' : isZh ? '下次启动将显示欢迎页面' : tx(language, "Welcome screen will show on next launch")
                );
              }
            } catch {
              // Ignore AsyncStorage remove failure
            }
          }}
        />
      </Card>

      {/* 开发者测试选项 - 仅开发模式显示 */}
      {IS_DEV && (
        <>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            🧪 开发者测试
          </Text>
          <Card>
            <SettingItemRow
              colors={colors}
              label="🧊 冰冻火苗"
              value="今天和昨天都没打卡"
              onPress={mockFrozenFlame}
            />
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label="🛡️ 宽限期恢复"
              value="昨天没打卡，今天打卡"
              onPress={mockGracePeriod}
            />
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label="💔 连胜中断"
              value="连续两天未打卡"
              onPress={mockStreakBroken}
            />
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label="🗑️ 清除数据"
              value="删除所有打卡记录"
              onPress={clearMockData}
            />
            <SettingsDivider color={colors.divider} />
            <SettingItemRow
              colors={colors}
              label={isHant ? '👋 重置歡迎頁' : isZh ? '👋 重置欢迎页' : tx(language, "👋 Reset Welcome")}
              value={isHant ? '重新顯示用戶協議' : isZh ? '重新显示用户协议' : tx(language, "Show welcome screen again")}
              onPress={async () => {
                try {
                  await AsyncStorage.removeItem('@guowu_terms_agreed');
                  if (isMountedRef.current) {
                    Alert.alert(
                      isHant ? '已重置' : isZh ? '已重置' : tx(language, "Reset Complete"),
                      isHant ? '下次啟動將顯示歡迎頁面' : isZh ? '下次启动将显示欢迎页面' : tx(language, "Welcome screen will show on next launch")
                    );
                  }
                } catch {
                  // Ignore AsyncStorage remove failure
                }
              }}
            />
          </Card>
        </>
      )}

      {/* App 图标说明 */}
      <View style={styles.iconAttribution}>
        <Text style={[styles.iconAttributionText, { color: colors.textLight }]}>
          {isHant
            ? 'App 圖示由 AI 原創設計 (2026年4月16日)'
            : isZh
            ? 'App图标由AI原创设计 (2026年4月16日)'
            : isEs
            ? 'Icono de la App diseñado originalmente por IA (16 de abril de 2026)'
            : tx(language, "App icon originally designed by AI (April 16, 2026)")}
        </Text>
      </View>

      {/* 时间选择器 */}
      {showTimePicker && (
      <Modal
        visible={showTimePicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowTimePicker(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowTimePicker(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 460), maxHeight: '88%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{t.setReminderTime}</Text>

            <View style={styles.timeInputContainer}>
              <TextInput
                style={[styles.timeInput, { color: colors.text, borderColor: colors.primary }]}
                accessibilityLabel={isHant ? '提醒小時' : isZh ? '提醒小时' : t.setReminderTime}
                placeholder="21"
                placeholderTextColor={colors.textLight}
                value={tempHourInput}
                onChangeText={(text) => setTempHourInput(text.replace(/\D/g, '').slice(0, 2))}
                keyboardType="numeric"
                maxLength={2}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                returnKeyType="next"
                onSubmitEditing={() => reminderMinuteInputRef.current?.focus()}
              />
              <Text style={[styles.timeSeparator, { color: colors.textSecondary }]}>:</Text>
              <TextInput
                ref={reminderMinuteInputRef}
                style={[styles.timeInput, { color: colors.text, borderColor: colors.primary }]}
                accessibilityLabel={isHant ? '提醒分鐘' : isZh ? '提醒分钟' : t.setReminderTime}
                placeholder="00"
                placeholderTextColor={colors.textLight}
                value={tempMinuteInput}
                onChangeText={(text) => setTempMinuteInput(text.replace(/\D/g, '').slice(0, 2))}
                keyboardType="numeric"
                maxLength={2}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                returnKeyType="done"
                onSubmitEditing={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  handleSaveTime();
                }}
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowTimePicker(false);
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.ok}
                style={[styles.modalButton, styles.modalButtonConfirm, { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  handleSaveTime();
                }}
              >
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>{t.ok}</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {/* 语言选择器 */}
      {showLanguagePicker && (
      <Modal
        visible={showLanguagePicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowLanguagePicker(false)}
      >
        <View accessibilityViewIsModal style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowLanguagePicker(false)}
          />
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), marginBottom: Math.max(0, insets.bottom) }]}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{t.language}</Text>

            <ScrollView style={styles.languageList} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              {LANGUAGE_LIST.map((lang) => {
                const selected = settings.language === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={lang.nativeName}
                    style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
                    onPress={async () => {
                      void Haptics.selectionAsync().catch(() => {});
                      await updateSettings({ language: lang.code, languageManuallySelected: true });
                      if (isMountedRef.current) {
                        setShowLanguagePicker(false);
                      }
                    }}
                  >
                    <Text style={[styles.optionText, { color: colors.text }]}>
                      {lang.nativeName}
                    </Text>
                    {selected && (
                      <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowLanguagePicker(false);
              }}
            >
              <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      )}

      {/* 主题选择器 */}
      {showThemePicker && (
      <Modal
        visible={showThemePicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowThemePicker(false)}
      >
        <View accessibilityViewIsModal style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowThemePicker(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 460), maxHeight: '88%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{t.theme}</Text>

            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: settings.theme === 'light' }}
              accessibilityLabel={t.themeLightFull}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={async () => {
                void Haptics.selectionAsync().catch(() => {});
                await updateSettings({ theme: 'light' });
                if (isMountedRef.current) {
                  setShowThemePicker(false);
                }
              }}
            >
              <Text style={[styles.optionText, { color: colors.text }]}>🌞 {t.themeLightFull}</Text>
              {settings.theme === 'light' && <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: settings.theme === 'dark' }}
              accessibilityLabel={t.themeDarkFull}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={async () => {
                void Haptics.selectionAsync().catch(() => {});
                await updateSettings({ theme: 'dark' });
                if (isMountedRef.current) {
                  setShowThemePicker(false);
                }
              }}
            >
              <Text style={[styles.optionText, { color: colors.text }]}>🌙 {t.themeDarkFull}</Text>
              {settings.theme === 'dark' && <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: settings.theme === 'auto' }}
              accessibilityLabel={t.themeAutoFull}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={async () => {
                void Haptics.selectionAsync().catch(() => {});
                await updateSettings({ theme: 'auto' });
                if (isMountedRef.current) {
                  setShowThemePicker(false);
                }
              }}
            >
              <Text style={[styles.optionText, { color: colors.text }]}>🔄 {t.themeAutoFull}</Text>
              {settings.theme === 'auto' && <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowThemePicker(false);
              }}
            >
              <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      {/* Weight Unit Picker Modal */}
      {showWeightUnitPicker && (
      <Modal
        visible={showWeightUnitPicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowWeightUnitPicker(false)}
      >
        <View accessibilityViewIsModal style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowWeightUnitPicker(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 460), maxHeight: '88%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{t.weightUnit}</Text>

            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: settings.weightUnit === 'kg' }}
              accessibilityLabel={t.kg}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                void updateSettings({ weightUnit: 'kg' }).catch(() => {});
                setShowWeightUnitPicker(false);
              }}
            >
              <Text style={[styles.optionText, { color: colors.text }]}>
                {t.kg}
              </Text>
              {settings.weightUnit === 'kg' && (
                <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: settings.weightUnit === 'lb' }}
              accessibilityLabel={t.lb}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                void updateSettings({ weightUnit: 'lb' }).catch(() => {});
                setShowWeightUnitPicker(false);
              }}
            >
              <Text style={[styles.optionText, { color: colors.text }]}>
                {t.lb}
              </Text>
              {settings.weightUnit === 'lb' && (
                <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.cancelButton, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowWeightUnitPicker(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      {/* Practitioner Status / Monastery Affiliation Modal */}
      {showAffiliationModal && (
      <Modal
        visible={showAffiliationModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowAffiliationModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowAffiliationModal(false)}
          />
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), maxHeight: '84%', marginBottom: Math.max(0, insets.bottom) }]}>
            {(() => {
              const { affCopy, aff } = affiliationView;
              const canSaveCustomAff = Boolean(normalizeCustomStatus(affCustomInput));
              return (
                <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
                  <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
                    {affCopy.modalTitle}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={
                      aff?.role === 'home_lay' ? affCopy.homeLayActiveBtn : affCopy.homeLayBtn
                    }
                    accessibilityState={{ selected: aff?.role === 'home_lay' }}
                    style={[
                      styles.optionButton,
                      {
                        backgroundColor:
                          aff?.role === 'home_lay' ? colors.primary : colors.backgroundSecondary,
                      },
                    ]}
                    onPress={async () => {
                      if (savingAffiliationRef.current) return;
                      savingAffiliationRef.current = true;
                      void Haptics.selectionAsync().catch(() => {});
                      try {
                        await updateSettings({
                          templeAffiliation:
                            aff?.role === 'home_lay'
                              ? null
                              : {
                                  role: 'home_lay',
                                  dharmaTitle: normalizeDharmaTitle(affDharmaInput),
                                  updatedAt: Date.now(),
                                },
                        });
                        if (isMountedRef.current) {
                          setShowAffiliationModal(false);
                        }
                      } catch {
                        /* ignore storage errors */
                      } finally {
                        savingAffiliationRef.current = false;
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { color: aff?.role === 'home_lay' ? '#FFFFFF' : colors.text },
                      ]}
                    >
                      {aff?.role === 'home_lay'
                        ? affCopy.homeLayActiveBtn
                        : affCopy.homeLayBtn}
                    </Text>
                  </TouchableOpacity>

                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 10,
                    }}
                  >
                    {CUSTOM_STATUS_PRESETS.map((preset) => {
                      const presetText = localizeCustomStatusPreset(preset, language);
                      const active = aff?.role === 'custom' && aff.customStatus === presetText;
                      return (
                        <TouchableOpacity
                          key={preset.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={presetText}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 999,
                            borderWidth: 1,
                            borderColor: active ? colors.primary : colors.border,
                            backgroundColor: active
                              ? colors.primary
                              : colors.backgroundSecondary,
                          }}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setAffCustomInput(presetText);
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '700',
                              color: active ? '#FFFFFF' : colors.textSecondary,
                            }}
                          >
                            {presetText}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TextInput
                    value={affDharmaInput}
                    onChangeText={setAffDharmaInput}
                    maxLength={24}
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                    placeholder={affCopy.dharmaPlaceholder}
                    placeholderTextColor={colors.textLight}
                    keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                    selectionColor={colors.primary}
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="no"
                    accessibilityLabel={affCopy.dharmaPlaceholder}
                    style={{
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.backgroundSecondary,
                      color: colors.text,
                      borderRadius: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      fontSize: 13,
                      marginBottom: 8,
                    }}
                  />

                  <TextInput
                    value={affCustomInput}
                    onChangeText={setAffCustomInput}
                    maxLength={28}
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                    placeholder={affCopy.customPlaceholder}
                    placeholderTextColor={colors.textLight}
                    keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                    selectionColor={colors.primary}
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="no"
                    accessibilityLabel={affCopy.customPlaceholder}
                    style={{
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.backgroundSecondary,
                      color: colors.text,
                      borderRadius: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      fontSize: 13,
                      marginBottom: 10,
                    }}
                  />

                  <Text
                    style={{
                      fontSize: 11.5,
                      color: colors.textSecondary,
                      marginBottom: 12,
                    }}
                  >
                    {affCopy.mapHint}
                  </Text>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !canSaveCustomAff }}
                      accessibilityLabel={affCopy.saveCustomBtn}
                      disabled={!canSaveCustomAff}
                      style={[
                        styles.cancelButton,
                        {
                          flex: 1,
                          minWidth: rl.isNarrowCover ? '100%' : 120,
                          paddingHorizontal: 10,
                          backgroundColor: colors.primary,
                          opacity: canSaveCustomAff ? 1 : 0.45,
                        },
                      ]}
                      onPress={async () => {
                        const cleaned = normalizeCustomStatus(affCustomInput);
                        if (!cleaned || savingAffiliationRef.current) return;
                        savingAffiliationRef.current = true;
                        void Haptics.selectionAsync().catch(() => {});
                        try {
                          await updateSettings({
                            templeAffiliation: {
                              role: 'custom',
                              customStatus: cleaned,
                              dharmaTitle: normalizeDharmaTitle(affDharmaInput),
                              updatedAt: Date.now(),
                            },
                          });
                          if (isMountedRef.current) {
                            setShowAffiliationModal(false);
                          }
                        } catch {
                          /* ignore storage errors */
                        } finally {
                          savingAffiliationRef.current = false;
                        }
                      }}
                    >
                      <Text
                        style={[styles.cancelButtonText, { color: '#FFFFFF' }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.82}
                      >
                        {affCopy.saveCustomBtn}
                      </Text>
                    </TouchableOpacity>
                    {aff && (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={affCopy.clearBtn}
                        style={[
                          styles.cancelButton,
                          { flexShrink: 0, paddingHorizontal: 14, backgroundColor: colors.divider },
                        ]}
                        onPress={async () => {
                          if (savingAffiliationRef.current) return;
                          savingAffiliationRef.current = true;
                          void Haptics.selectionAsync().catch(() => {});
                          try {
                            await updateSettings({ templeAffiliation: null });
                            if (isMountedRef.current) {
                              setShowAffiliationModal(false);
                            }
                          } catch {
                            /* ignore storage errors */
                          } finally {
                            savingAffiliationRef.current = false;
                          }
                        }}
                      >
                        <Text
                          style={[styles.cancelButtonText, { color: colors.text }]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.82}
                        >
                          {affCopy.clearBtn}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={t.cancel}
                      style={[
                        styles.cancelButton,
                        { flexShrink: 0, paddingHorizontal: 14, backgroundColor: colors.divider },
                      ]}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setShowAffiliationModal(false);
                      }}
                    >
                      <Text
                        style={[styles.cancelButtonText, { color: colors.text }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.82}
                      >
                        {t.cancel}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              );
            })()}
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {/* Fasting Tier Picker */}
      {showTierPicker && (
      <Modal
        visible={showTierPicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowTierPicker(false)}
      >
        <View accessibilityViewIsModal style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowTierPicker(false)}
          />
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), maxHeight: '84%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '選擇過午階梯' : isZh ? '选择过午阶梯' : tx(language, "Choose Fasting Tier")}
            </Text>
            {(['beginner', 'intermediate', 'classic', 'omad'] as FastingTier[]).map((tierId) => {
              const tier = FASTING_TIERS[tierId];
              const localizedTier = localizeFastingTier(tier, language);
              const selected = (settings.fastingTier || 'classic') === tierId;
              const omadCopy = localizeOmadSafetyCopy(language);
              const omadEligibility = evaluateOmadEligibility({
                completedDays: stats.completedDays,
                totalMeditationMinutes: stats.totalMeditationMinutes,
                totalStandingMeditationMinutes: stats.totalStandingMeditationMinutes,
              });
              const tierTitle = isZh ? `${localizedTier.name} · ${localizedTier.window}` : `${localizedTier.name} · ${tier.ratio}`;
              return (
                <TouchableOpacity
                  key={tierId}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={tierTitle}
                  style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
                  onPress={async () => {
                    if (tierUpdatingRef.current) return;
                    void Haptics.selectionAsync().catch(() => {});
                    const safetyLock = evaluateExtendedFastSafetyLock(new Date(), settings);
                    if (tierId === 'omad' && safetyLock.blocked) {
                      Alert.alert(
                        safetyLock.reason === 'menstrual_cycle'
                          ? omadCopy.cycleBlockTitle
                          : omadCopy.recoveryPauseBlockTitle,
                        safetyLock.reason === 'menstrual_cycle'
                          ? omadCopy.cycleBlockBody
                          : omadCopy.recoveryPauseBlockBody
                      );
                      return;
                    }
                    if (tierId === 'omad' && !omadEligibility.unlocked) {
                      Alert.alert(
                        omadCopy.gateAlertTitle,
                        omadCopy.formatGateAlertBody(
                          omadEligibility.meditationHours,
                          omadEligibility.completedDays
                        )
                      );
                      return;
                    }
                    if (tierId === 'omad' && !settings.omadSafetyAcknowledged) {
                      setShowTierPicker(false);
                      Alert.alert(
                        omadCopy.modalTitle,
                        `${omadCopy.contraindicationsTitle}\n${omadCopy.contraindicationsBody}\n\n${omadCopy.redFlagsTitle}\n${omadCopy.redFlagsBody}\n\n${omadCopy.liabilityTitle}\n${omadCopy.liabilityBody}`,
                        [
                          { text: omadCopy.cancelKeepBtn, style: 'cancel' },
                          {
                            text: omadCopy.confirmEnableBtn,
                            onPress: () => {
                              void updateSettings({
                                fastingTier: 'omad',
                                omadMealCutoffHour: settings.omadMealCutoffHour ?? 13,
                                omadSafetyAcknowledged: true,
                                omadDisclaimerAgreedAt: Date.now(),
                                customCutoffHour: undefined,
                                customFastingHours: undefined,
                              }).catch(() => {});
                            },
                          },
                        ]
                      );
                      return;
                    }
                    tierUpdatingRef.current = true;
                    try {
                      await updateSettings({
                        fastingTier: tierId,
                        ...(tierId === 'omad'
                          ? { omadMealCutoffHour: settings.omadMealCutoffHour ?? 13 }
                          : {}),
                      });
                      if (isMountedRef.current) {
                        setShowTierPicker(false);
                      }
                    } catch {
                      /* ignore storage errors */
                    } finally {
                      tierUpdatingRef.current = false;
                    }
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionText, { color: colors.text }]}>
                      {tierTitle}
                      {tierId === 'omad'
                        ? `  ·  ${omadEligibility.unlocked ? omadCopy.freeBadge : omadCopy.lockedBadge}`
                        : ''}
                    </Text>
                    <Text style={[styles.settingDesc, { color: colors.textLight }]}>
                      {localizedTier.desc}
                    </Text>
                    {tierId === 'omad' && !omadEligibility.unlocked && (
                      <Text style={[styles.settingDesc, { color: colors.warning, fontWeight: '700', marginTop: 2 }]}>
                        {omadCopy.formatGateProgressChip(
                          omadEligibility.meditationHours,
                          omadEligibility.completedDays
                        )}
                      </Text>
                    )}
                  </View>
                  {selected && (
                    <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.cancelButton, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowTierPicker(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      {/* Fasting Goal Picker */}
      {showGoalPicker && (
      <Modal
        visible={showGoalPicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowGoalPicker(false)}
      >
        <View accessibilityViewIsModal style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowGoalPicker(false)}
          />
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), maxHeight: '84%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '選擇當前目標' : isZh ? '选择当前目标' : tx(language, "Select Goal")}
            </Text>
            {FASTING_GOALS.map((goal) => {
              const selected = (settings.fastingGoal || 'mindful_discipline') === goal.id;
              const goalTitle = localizeFastingGoal(goal, language).title;
              return (
                <TouchableOpacity
                  key={goal.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={goalTitle}
                  style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
                  onPress={async () => {
                    void Haptics.selectionAsync().catch(() => {});
                    await updateSettings({
                      fastingGoal: goal.id as FastingGoal,
                      traditionalMode: goal.traditionalMode,
                    });
                    if (isMountedRef.current) {
                      setShowGoalPicker(false);
                    }
                  }}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    {goal.icon} {goalTitle}
                  </Text>
                  {selected && (
                    <Text style={[styles.checkIcon, { color: colors.primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.cancelButton, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowGoalPicker(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      {/* Backup Import Modal */}
      {showImportModal && (
      <Modal
        visible={showImportModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowImportModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowImportModal(false)}
          />
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, maxWidth: Math.min(rl.modalMaxWidth, 520), maxHeight: '84%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '📥 從 JSON 恢復備份' : isZh ? '📥 从 JSON 恢复备份' : tx(language, "📥 Restore from Backup JSON")}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '從剪貼板貼上 JSON' : isZh ? '从剪贴板粘贴 JSON' : tx(language, "📋 Paste from Clipboard")}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={async () => {
                void Haptics.selectionAsync().catch(() => {});
                try {
                  const clip = await Clipboard.getStringAsync();
                  if (isMountedRef.current) {
                    setImportJsonText(clip || '');
                  }
                } catch {
                  // Ignore clipboard failure
                }
              }}
            >
              <Text style={[styles.optionText, { color: colors.primary, fontWeight: '600' }]}>
                {isHant ? '📋 從剪貼板貼上 JSON' : isZh ? '📋 从剪贴板粘贴 JSON' : tx(language, "📋 Paste from Clipboard")}
              </Text>
            </TouchableOpacity>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: colors.divider,
                borderRadius: 10,
                padding: 10,
                minHeight: 110,
                maxHeight: 160,
                color: colors.text,
                backgroundColor: colors.background,
                textAlignVertical: 'top',
                fontSize: 12,
                marginBottom: 10,
              }}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              placeholder={isHant ? '在此貼上匯出的 JSON 備份文字...' : isZh ? '在此粘贴导出的 JSON 备份文本...' : tx(language, "Paste exported backup JSON here...")}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '匯入 JSON 備份文字' : isZh ? '导入 JSON 备份文本' : tx(language, "Paste exported backup JSON here...")}
              value={importJsonText}
              onChangeText={setImportJsonText}
              maxLength={2000000}
            />
            {importValidation && (
              <Text
                accessibilityLiveRegion="polite"
                style={{
                  fontSize: 12,
                  marginBottom: 10,
                  color: importValidation.ok ? colors.success : '#D9534F',
                }}
              >
                {importValidation.ok
                  ? isHant
                    ? `✓ 校驗通過：打卡 ${importValidation.summary.checkIns} 天 · 斷食 ${importValidation.summary.fastingSessions} 次 · 飲食 ${importValidation.summary.meals} · 體感 ${importValidation.summary.wellnessRecords}`
                    : isZh
                    ? `✓ 校验通过：打卡 ${importValidation.summary.checkIns} 天 · 断食 ${importValidation.summary.fastingSessions} 次 · 饮食 ${importValidation.summary.meals} · 体感 ${importValidation.summary.wellnessRecords}`
                    : txf(language, "✓ Valid: {0} check-ins, {1} fasts, {2} wellness", importValidation.summary.checkIns, importValidation.summary.fastingSessions, importValidation.summary.wellnessRecords)
                  : `✕ ${importValidation.error}`}
              </Text>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ busy: isBackupBusy, disabled: isBackupBusy }}
              accessibilityLabel={isHant ? '確認校驗並覆蓋恢復' : isZh ? '确认校验并覆盖恢复' : tx(language, "Validate & Restore Now")}
              style={[
                styles.optionButton,
                {
                  backgroundColor: colors.primary,
                  justifyContent: 'center',
                  opacity: isBackupBusy ? 0.6 : 1,
                },
              ]}
              disabled={isBackupBusy}
              onPress={async () => {
                if (backupBusyRef.current) return;
                void Haptics.selectionAsync().catch(() => {});
                const check = parseAndValidateBackupPayload(importJsonText);
                if (!check.ok) {
                  Alert.alert(isHant ? '備份格式無效' : isZh ? '备份格式无效' : tx(language, "Invalid Backup"), check.error);
                  return;
                }
                backupBusyRef.current = true;
                setIsBackupBusy(true);
                try {
                  const res = await importBackupJson(importJsonText);
                  if (!isMountedRef.current) return;
                  Alert.alert(
                    res.success ? (isHant ? '恢復成功' : isZh ? '恢复成功' : tx(language, "Restored")) : (isHant ? '恢復失敗' : isZh ? '恢复失败' : tx(language, "Failed")),
                    res.message
                  );
                  if (res.success) {
                    setShowImportModal(false);
                    setImportJsonText('');
                  }
                } catch {
                  /* ignore storage errors */
                } finally {
                  backupBusyRef.current = false;
                  if (isMountedRef.current) {
                    setIsBackupBusy(false);
                  }
                }
              }}
            >
              {isBackupBusy ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>
                  {isHant ? '確認校驗並覆蓋恢復' : isZh ? '确认校验并覆盖恢复' : tx(language, "Validate & Restore Now")}
                </Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.cancelButton, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowImportModal(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {showLocalHealthModal && (
      <Modal
        visible={showLocalHealthModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowLocalHealthModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowLocalHealthModal(false)}
          />
          <View
            style={[
              styles.modalContentLarge,
              {
                backgroundColor: colors.card,
                width: rl.isNarrowCover ? '92%' : '85%',
                maxWidth: Math.min(rl.modalMaxWidth, 460),
                maxHeight: '84%',
                marginBottom: Math.max(0, insets.bottom),
              },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '🔒 本機健康指標錄入（絕不上傳雲端）' : isZh ? '🔒 本机健康指标录入（绝不上传云端）' : tx(language, "🔒 On-Device Health Log (Zero Cloud)")}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 10 }}>
              {isHant
                ? '僅保存在手機本地，用來在「今日禪意節律教練」為您動態調節斷食窗與推薦經文。'
                : isZh
                ? '仅保存在手机本地，用来在「今日禅意节律教练」为您动态调节断食窗与推荐经文。'
                : tx(language, "Stored strictly locally on-device to tailor your daily fasting & meditation tips.")}
            </Text>
            <TextInput
              value={lhSleepInput}
              onChangeText={setLhSleepInput}
              maxLength={8}
              keyboardType="decimal-pad"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => lhRhrInputRef.current?.focus()}
              placeholder={isHant ? '昨夜睡眠時長（小時，如 7.5）' : isZh ? '昨夜睡眠时长（小时，如 7.5）' : tx(language, "Sleep hours (e.g. 7.5)")}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '昨夜睡眠時長' : isZh ? '昨夜睡眠时长' : tx(language, "Sleep hours (e.g. 7.5)")}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                color: colors.text,
                marginBottom: 8,
              }}
            />
            <TextInput
              ref={lhRhrInputRef}
              value={lhRhrInput}
              onChangeText={setLhRhrInput}
              maxLength={8}
              keyboardType="number-pad"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => lhHrvInputRef.current?.focus()}
              placeholder={isHant ? '靜息心率 RHR（bpm，如 62）' : isZh ? '静息心率 RHR（bpm，如 62）' : tx(language, "Resting HR (bpm, e.g. 62)")}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '靜息心率 RHR' : isZh ? '静息心率 RHR' : tx(language, "Resting HR (bpm, e.g. 62)")}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                color: colors.text,
                marginBottom: 8,
              }}
            />
            <TextInput
              ref={lhHrvInputRef}
              value={lhHrvInput}
              onChangeText={setLhHrvInput}
              maxLength={8}
              keyboardType="number-pad"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => lhStepsInputRef.current?.focus()}
              placeholder={isHant ? '心率變異性 HRV（ms，如 55）' : isZh ? '心率变异性 HRV（ms，如 55）' : tx(language, "HRV SDNN (ms, e.g. 55)")}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '心率變異性 HRV' : isZh ? '心率变异性 HRV' : tx(language, "HRV SDNN (ms, e.g. 55)")}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                color: colors.text,
                marginBottom: 8,
              }}
            />
            <TextInput
              ref={lhStepsInputRef}
              value={lhStepsInput}
              onChangeText={setLhStepsInput}
              maxLength={8}
              keyboardType="number-pad"
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
              placeholder={isHant ? '今日步數（如 8500）' : isZh ? '今日步数（如 8500）' : tx(language, "Today steps (e.g. 8500)")}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '今日步數' : isZh ? '今日步数' : tx(language, "Today steps (e.g. 8500)")}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                color: colors.text,
                marginBottom: 12,
              }}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '儲存至本機並刷新教練洞察' : isZh ? '保存至本机并刷新教练洞察' : tx(language, "Save Locally")}
              style={[styles.optionButton, { backgroundColor: colors.primary, justifyContent: 'center' }]}
              onPress={async () => {
                if (savingLocalHealthRef.current) return;
                savingLocalHealthRef.current = true;
                void Haptics.selectionAsync().catch(() => {});
                try {
                  const parseOpt = (v: string, minVal: number, maxVal: number, roundInt = false) => {
                    const n = parseFloat(v.trim().replace(',', '.'));
                    if (!Number.isFinite(n) || n <= 0) return null;
                    const clamped = Math.max(minVal, Math.min(maxVal, n));
                    return roundInt ? Math.round(clamped) : Number(clamped.toFixed(1));
                  };
                  await updateLocalHealthMetrics({
                    lastNightSleepHours: parseOpt(lhSleepInput, 0.5, 24),
                    restingHeartRateBpm: parseOpt(lhRhrInput, 25, 220, true),
                    hrvMs: parseOpt(lhHrvInput, 1, 300, true),
                    todaySteps: parseOpt(lhStepsInput, 1, 200000, true),
                  });
                  if (isMountedRef.current) {
                    setShowLocalHealthModal(false);
                  }
                } catch {
                  /* ignore storage errors */
                } finally {
                  savingLocalHealthRef.current = false;
                }
              }}
            >
              <Text
                style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {isHant ? '儲存至本機並刷新教練洞察' : isZh ? '保存至本机并刷新教练洞察' : tx(language, "Save Locally")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.cancelButton, { backgroundColor: colors.divider }]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowLocalHealthModal(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {/* Nickname Editor Modal */}
      {showNicknameModal && (
      <Modal
        visible={showNicknameModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowNicknameModal(false)}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowNicknameModal(false)}
          />
          <View
            style={[
              styles.modalContentLarge,
              {
                backgroundColor: colors.card,
                maxWidth: Math.min(rl.modalMaxWidth, 520),
                maxHeight: '84%',
                marginBottom: Math.max(0, insets.bottom),
              },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>
              {isHant ? '設置修行法號 / 暱稱' : isZh ? '设置修行法号 / 昵称' : tx(language, 'Edit Nickname')}
            </Text>
            <TextInput
              value={nicknameInput}
              onChangeText={setNicknameInput}
              maxLength={20}
              returnKeyType="done"
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              onSubmitEditing={handleSaveNicknameModal}
              placeholder={myCardRow.baseName}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={isHant ? '設置修行法號 / 暱稱' : isZh ? '设置修行法号 / 昵称' : tx(language, 'Edit Nickname')}
              style={{
                borderWidth: 1.5,
                borderColor: colors.primary,
                backgroundColor: colors.backgroundSecondary,
                color: colors.text,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 15,
                marginBottom: 8,
              }}
            />
            {nicknameAvailability.status !== 'empty' && (
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  marginBottom: 10,
                  color:
                    nicknameAvailability.status === 'available'
                      ? colors.success || '#2E7D32'
                      : colors.warning || '#C87A19',
                }}
              >
                {nicknameAvailability.status === 'available'
                  ? `✓ ${isHant ? '該法號可用' : isZh ? '该法号可用' : tx(language, 'Name available')}`
                  : nicknameAvailability.status === 'placeholder'
                  ? `⚠ ${isHant ? '通用佔位名將自動分配唯一雅號' : isZh ? '通用占位名将自动分配唯一雅号' : tx(language, 'Generic placeholder name')}`
                  : `⚠ ${isHant ? `排行榜已有 ${nicknameAvailability.takenByCount} 位道友使用此名（將附尾標區分）` : isZh ? `排行榜已有 ${nicknameAvailability.takenByCount} 位道友使用此名（将附尾标区分）` : tx(language, 'Already used on leaderboard')}`}
              </Text>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '隨機生成不重名雅號' : isZh ? '随机生成不重名雅号' : tx(language, 'Random Name')}
              style={[
                styles.optionButton,
                {
                  backgroundColor: colors.backgroundSecondary,
                  borderWidth: 1,
                  borderColor: colors.border,
                  justifyContent: 'center',
                  gap: 6,
                },
              ]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                const nextSeed = nicknameSeed + 101;
                setNicknameSeed(nextSeed);
                const currentDraft = nicknameInput.trim();
                const excludePool = currentDraft
                  ? [...existingLeaderboardNames, currentDraft]
                  : existingLeaderboardNames;
                const picked = pickUniqueCallsignSuggestion(
                  excludePool,
                  language,
                  nextSeed,
                );
                setNicknameInput(picked);
              }}
            >
              <Text style={[styles.optionText, { color: colors.primary, fontWeight: '700' }]}>
                🎲 {isHant ? '隨機不重名雅號' : isZh ? '随机不重名雅号' : tx(language, 'Random Name')}
              </Text>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowNicknameModal(false);
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '儲存' : isZh ? '保存' : tx(language, 'Save')}
                style={[styles.modalButton, styles.modalButtonConfirm, { backgroundColor: colors.primary }]}
                onPress={handleSaveNicknameModal}
              >
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>
                  {isHant ? '儲存' : isZh ? '保存' : tx(language, 'Save')}
                </Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      <PractitionerCardModal
        visible={showMyCardModal}
        row={myCardRow}
        initialMetric="meditation"
        isFriend={false}
        onClose={handleCloseMyCardModal}
      />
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
    paddingTop: 20,
    paddingBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2A24',
    marginTop: 8,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
    marginLeft: 4,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
  },
  settingValue: {
    fontSize: 14,
    color: '#999',
  },
  settingDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginLeft: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '80%',
    maxWidth: 300,
  },
  modalContentLarge: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 360,
    maxHeight: '70%',
  },
  languageList: {
    maxHeight: 350,
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  timeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  timeInput: {
    width: 80,
    height: 60,
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    borderWidth: 2,
    borderColor: '#265947',
    borderRadius: 12,
    color: '#1F2A24',
  },
  timeSeparator: {
    fontSize: 32,
    fontWeight: 'bold',
    marginHorizontal: 12,
    color: '#666',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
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
  optionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 10,
  },
  optionText: {
    fontSize: 16,
  },
  checkIcon: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#265947',
  },
  cancelButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  iconAttribution: {
    marginTop: 20,
    marginBottom: 10,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  iconAttributionText: {
    fontSize: 12,
    textAlign: 'center',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  profileSeal: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileSealText: {
    fontSize: 14,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
  },
  profileMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  profileStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  profileMiniTile: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  profileMiniVal: {
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  profileMiniLbl: {
    fontSize: 11,
    marginTop: 2,
  },
  quickNavGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickNavBtn: {
    width: '48.5%',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  quickNavText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
