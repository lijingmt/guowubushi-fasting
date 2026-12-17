import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  Linking,
  Share,
  Platform,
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
  isPlaceholderNickname,
  pickUniqueCallsignSuggestion,
  resolvePractitionerName,
  type LeaderboardDisplayRow,
} from '../utils/leaderboardDisplay';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { addLocalDays, getLocalDateString, isChineseLanguage } from '../utils/date';
import { buildLocalHealthAdvice } from '../utils/localHealthAdvisor';
import { getHealthConnectStatus, openAndroidHealthConnect } from '../services/nativeHealth';
import { vs, useResponsiveLayout } from '../theme/responsive';
import { THEME_SKINS } from '../theme/colors';
import { FASTING_GOALS, FASTING_TIERS, PAUSE_REASONS } from '../utils/fastingRhythm';
import { getTeaSupporterBadge, isProSkin } from '../utils/proCatalog';
import { parseAndValidateBackupPayload } from '../utils/backup';
import { computePilgrimageProgress } from '../utils/pilgrimage';
import { getSacredSiteById } from '../data/sacredSites';
import {
  CUSTOM_STATUS_PRESETS,
  formatTempleAffiliationBadge,
  getTempleAffiliationCopy,
  isValidTempleAffiliation,
  normalizeCustomStatus,
  normalizeDharmaTitle,
} from '../utils/templeAffiliation';
import * as Haptics from 'expo-haptics';
import type { FastingGoal, FastingTier } from '../types';
import { tx, txf } from '../i18n/uiPhrasebook';

// 开发者模式
const IS_DEV = __DEV__;

// 语言列表 - 包含原生名称
const LANGUAGE_LIST = [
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

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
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
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempTime, setTempTime] = useState(settings.reminderTime);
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

  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const isZh = isChineseLanguage(language);
  const isEs = language === 'es';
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
    const visual = getAvatarVisual(uid, baseName);
    return {
      entry: { ...entry, rank },
      rank,
      baseName,
      disambiguator: null,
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
  const currentTier = FASTING_TIERS[settings.fastingTier || 'classic'];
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

  const handleToggleNotifications = async (value: boolean) => {
    if (value) {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t.permissionNeeded, t.notificationPermissionNeeded);
        return;
      }
    }
    await updateSettings({ enableNotifications: value });
  };

  const handleSaveTime = () => {
    updateSettings({ reminderTime: tempTime });
    setShowTimePicker(false);
  };

  const handleShareApp = async () => {
    const appUrl = 'https://apps.apple.com/app/id6762360504';
    const shareMessage = (language === 'zh' || language === 'zh-Hant')
      ? `我正在使用"过午不食"app来追踪禁食习惯，推荐你也试试！\n${appUrl}`
      : language === 'es'
      ? `Estoy usando la app "NoonFast · Ayuno Circadiano" para seguir mis hábitos de ayuno. ¡Te la recomiendo!\n${appUrl}`
      : txf(language, "I'm practicing Circadian Zen Fasting with NoonFast — mindful fasting meets Eastern rhythm!\n{0}", appUrl);

    const copyAndAlert = async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await Clipboard.setStringAsync(appUrl);
      const copyMsg = (language === 'zh' || language === 'zh-Hant') ? '链接已复制到剪贴板' : language === 'es' ? 'Enlace copiado' : tx(language, "Link copied to clipboard");
      const openWeChatMsg = (language === 'zh' || language === 'zh-Hant')
        ? '\n\n请打开微信，粘贴链接发送给朋友'
        : language === 'es'
        ? '\n\nPega el enlace en WhatsApp, Mensajes o cualquier app para compartir.'
        : tx(language, "\n\nPaste the link in Messages, WhatsApp, or any app to share.");
      Alert.alert(copyMsg, openWeChatMsg);
    };

    // Show options
    Alert.alert(
      (language === 'zh' || language === 'zh-Hant') ? '分享应用' : language === 'es' ? 'Compartir App' : tx(language, "Share App"),
      (language === 'zh' || language === 'zh-Hant')
        ? '选择分享方式'
        : language === 'es'
        ? 'Elige cómo compartir'
        : tx(language, "Choose how to share"),
      [
        {
          text: (language === 'zh' || language === 'zh-Hant') ? '复制链接' : language === 'es' ? 'Copiar enlace' : tx(language, "Copy Link"),
          onPress: copyAndAlert,
        },
        {
          text: (language === 'zh' || language === 'zh-Hant') ? '系统分享' : language === 'es' ? 'Compartir' : tx(language, "Share"),
          onPress: async () => {
            try {
              await Share.share({
                message: shareMessage,
                url: appUrl,
              });
            } catch (error) {
              await copyAndAlert();
            }
          },
        },
        {
          text: (language === 'zh' || language === 'zh-Hant') ? '取消' : language === 'es' ? 'Cancelar' : tx(language, "Cancel"),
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

    await AsyncStorage.setItem('@guowu_checkin_records', JSON.stringify(records));
    Alert.alert('🧊 冰冻场景', '已生成冰冻火苗数据！\n\n连续打卡10天后，昨天和今天未打卡。\n\n下拉刷新查看效果！');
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

    await AsyncStorage.setItem('@guowu_checkin_records', JSON.stringify(records));
    Alert.alert('🛡️ 宽限期场景', '已生成宽限期数据！\n\n连续打卡9天，昨天未打卡但今天打卡（使用宽限期）。\n\n下拉刷新查看效果！');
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

    await AsyncStorage.setItem('@guowu_checkin_records', JSON.stringify(records));
    Alert.alert('💔 连胜中断', '已生成连胜中断数据！\n\n之前连胜10天，但前天和昨天都未打卡（超过宽限期）。\n\n下拉刷新查看效果！');
  };

  const clearMockData = async () => {
    await AsyncStorage.removeItem('@guowu_checkin_records');
    Alert.alert('🗑️ 数据已清除', '所有打卡数据已删除！');
  };

  const SettingItem = ({
    label,
    value,
    onPress,
    rightElement,
  }: {
    label: string;
    value?: string;
    onPress?: () => void;
    rightElement?: React.ReactNode;
  }) => (
    <TouchableOpacity
      style={styles.settingItem}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={() => {
        if (!onPress) return;
        Haptics.selectionAsync();
        onPress();
      }}
      disabled={!onPress}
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
  );

  const Divider = () => <View style={[styles.divider, { backgroundColor: colors.divider }]} />;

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
          maxWidth: rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
          paddingHorizontal: rl.horizontalPadding,
        },
      ]}
    >
      <Text style={[styles.title, { color: colors.text }]}>{isZh ? '我的修行档案' : t.settings}</Text>

      {/* 个人档案概览卡片 */}
      <Card style={{ marginBottom: 14 }}>
        <TouchableOpacity
          style={styles.profileHeader}
          accessibilityRole="button"
          accessibilityLabel={`${myCardRow.baseName} · ${isZh ? '名片与修行曲线' : tx(language, 'Tap to view card')}`}
          activeOpacity={0.75}
          onPress={() => {
            Haptics.selectionAsync();
            setShowMyCardModal(true);
          }}
        >
          <View style={[styles.profileSeal, { backgroundColor: colors.primary + '1A', borderColor: colors.primary }]}>
            <Text style={[styles.profileSealText, { color: colors.primary }]}>Lv.{growthProfile.level}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <Text style={[styles.profileName, { color: colors.text }]}>
                {myCardRow.baseName}
              </Text>
              {teaBadge && (
                <View
                  style={{
                    backgroundColor: '#B93A321A',
                    borderColor: '#B93A32',
                    borderWidth: 1,
                    borderRadius: 8,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#B93A32' }}>
                    {isZh ? teaBadge.titleZh : isEs ? teaBadge.titleEs : tx(language, teaBadge.titleEn)}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.profileMeta, { color: colors.textSecondary }]}>
              {isZh
                ? `${growthProfile.title} · 连胜 ${stats.currentStreak} 天 · 行脚 ${pilgrimage.totalKm} km`
                : txf(language, "Lv.{0} · {1}d streak · {2} km", growthProfile.level, stats.currentStreak, pilgrimage.totalKm)}
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: colors.backgroundSecondary,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }} numberOfLines={1}>
              {isZh ? '🪪 名片 ›' : `🪪 ${tx(language, 'Tap to view card')} ›`}
            </Text>
          </View>
        </TouchableOpacity>
        <View style={styles.profileStatsRow}>
          <View style={[styles.profileMiniTile, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.profileMiniVal, { color: colors.primary }]}>{retentionState.repairCards}</Text>
            <Text style={[styles.profileMiniLbl, { color: colors.textSecondary }]}>{isZh ? '护航补签卡' : tx(language, "Repair Cards")}</Text>
          </View>
          <View style={[styles.profileMiniTile, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.profileMiniVal, { color: colors.error }]}>{pilgrimage.unlockedStamps.length}</Text>
            <Text style={[styles.profileMiniLbl, { color: colors.textSecondary }]}>{isZh ? '已获印章' : tx(language, "Stamps")}</Text>
          </View>
          <View style={[styles.profileMiniTile, { backgroundColor: colors.backgroundSecondary }]}>
            <Text style={[styles.profileMiniVal, { color: colors.warning }]}>
              {formatMeditationDurationParts(stats.totalMeditationMinutes, language).compact}
            </Text>
            <Text style={[styles.profileMiniLbl, { color: colors.textSecondary }]}>{isZh ? '累计静坐' : tx(language, "Zen Min")}</Text>
          </View>
        </View>
        <View style={styles.quickNavGrid}>
          {[
            { label: isZh ? '📊 统计' : tx(language, "📊 Stats"), route: 'Stats' },
            { label: isZh ? '📅 历史' : tx(language, "📅 History"), route: 'History' },
            { label: isZh ? '🍽️ 饮食' : tx(language, "🍽️ Meals"), route: 'Meals' },
            { label: isZh ? '✨ 今日修行' : tx(language, "✨ Practice"), route: 'Retention' },
          ].map((item) => (
            <TouchableOpacity
              key={item.route}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={[styles.quickNavBtn, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                Haptics.selectionAsync();
                navigation.navigate(item.route);
              }}
            >
              <Text style={[styles.quickNavText, { color: colors.text }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {isBillingEnabled && (
        <>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {isZh ? '清修会员与随喜奉茶' : isEs ? 'Membresía NoonFast y Té' : tx(language, "NoonFast Membership & Tea")}
          </Text>
          <Card>
            <SettingItem
              label={
                isProUnlocked
                  ? isZh ? '🪷 禅境全享 Pro 生效中' : isEs ? '🪷 NoonFast Pro Activo' : tx(language, "🪷 NoonFast Pro Active")
                  : isLiteUnlocked
                  ? isZh ? '🎋 雅致清修 Lite 生效中' : isEs ? '🎋 NoonFast Lite Activo' : tx(language, "🎋 NoonFast Lite Active")
                  : isZh ? '🪷 清修会员 · 雅致 / 全享 Pro' : isEs ? '🪷 Membresía Lite y Pro' : tx(language, "🪷 NoonFast Lite & Pro Plans")
              }
              value={
                subscriptionTier === 'pro'
                  ? isZh ? '管理与茶礼' : tx(language, "Manage")
                  : subscriptionTier === 'lite'
                  ? isZh ? '升级全享 Pro' : tx(language, "Upgrade Pro")
                  : isZh ? '雅致 / 全享 · 7天试用' : tx(language, "Lite · Pro")
              }
              onPress={() => openProStore(undefined, isLiteUnlocked ? 'pro' : 'pro')}
            />
            <Divider />
            <SettingItem
              label={isZh ? '🍵 随喜奉茶 · 支持独立开发' : isEs ? '🍵 Invitar un Té al Autor' : tx(language, "🍵 Voluntary Tea Tip")}
              value={proState.teaTipsCount > 0 ? `×${proState.teaTipsCount}` : isZh ? '不锁功能' : tx(language, "Optional")}
              onPress={() => openProStore()}
            />
            <Divider />
            <SettingItem
              label={isZh ? '🔄 恢复购买' : isEs ? '🔄 Restaurar Compras' : tx(language, "🔄 Restore Purchases")}
              onPress={() => {
                Haptics.selectionAsync();
                void restoreProPurchases();
              }}
            />
          </Card>
        </>
      )}

      {/* 节律与模式 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isZh ? '节律与模式' : isEs ? 'Ritmo y Modo' : tx(language, "Rhythm & Mode")}
      </Text>
      <Card>
        <SettingItem
          label={isZh ? '当前目标' : isEs ? 'Objetivo Principal' : tx(language, "Main Goal")}
          value={isZh ? currentGoal.titleZh : isEs ? currentGoal.titleEs : tx(language, currentGoal.titleEn)}
          onPress={() => setShowGoalPicker(true)}
        />
        <Divider />
        <SettingItem
          label={isZh ? '过午阶梯' : isEs ? 'Nivel de Ayuno' : tx(language, "Fasting Tier")}
          value={isZh ? `${currentTier.nameZh} (${currentTier.windowZh})` : isEs ? `${currentTier.nameEs} (${currentTier.ratio})` : `${tx(language, currentTier.nameEn)} (${currentTier.ratio})`}
          onPress={() => setShowTierPicker(true)}
        />
        <Divider />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isZh ? '🏠 首页极简专注视图' : isEs ? '🏠 Vista Enfocada de Inicio' : tx(language, "🏠 Home Focus Mode")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isZh
                ? '首屏仅突出时钟罗盘、4键快记与打卡，折叠次要统计卡片'
                : isEs
                ? 'Muestra reloj, acciones rápidas y registro al frente; colapsa tarjetas extra'
                : tx(language, "Keeps first screen focused on compass, quick actions & check-in")}
            </Text>
          </View>
          <Switch
            value={settings.homeFocusMode !== false}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              void updateSettings({ homeFocusMode: val });
            }}
            trackColor={{ false: '#ccc', true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        <Divider />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isZh ? '传统过午修行风格' : isEs ? 'Estilo Tradicional NoonFast' : tx(language, "Traditional Practice Style")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isZh
                ? '开启后突出传统典籍与清修称谓，关闭则偏向现代轻断食'
                : isEs
                ? 'Destaca términos orientales clásicos o usa un tono moderno de bienestar'
                : tx(language, "Emphasize classical terms or keep modern wellness phrasing")}
            </Text>
          </View>
          <Switch
            value={Boolean(settings.traditionalMode)}
            onValueChange={(val) => updateSettings({ traditionalMode: val })}
            trackColor={{ false: '#ccc', true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        <Divider />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isZh ? '🏆 职业运动员专业模式' : isEs ? '🏆 Modo Atleta Pro' : tx(language, "🏆 Pro Athlete Rhythm Mode")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isZh
                ? '适配训练日 / 赛前蓄能 / 比赛日 / 赛后 HRV 修复节律（免费开启）'
                : isEs
                ? 'Fases de Entreno, Pre-Juego, Partido y Recuperación HRV (Gratis)'
                : tx(language, "Adapts fueling, box breathing & HRV recovery for Training/Taper/Match (Free)")}
            </Text>
          </View>
          <Switch
            value={Boolean(settings.athleteMode)}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              void updateSettings({
                athleteMode: val,
                athleteDayPhase: settings.athleteDayPhase || 'training',
              });
            }}
            trackColor={{ false: '#ccc', true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        <Divider />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isZh ? '⚖️ 生理节律安全模式' : isEs ? '⚖️ Perfil Fisiológico' : tx(language, "⚖️ Physiology Mode")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isZh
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
            value={settings.vitalityProfile === 'female_cycle'}
            onValueChange={(isFemale) => {
              Haptics.selectionAsync();
              void updateSettings({
                vitalityProfile: isFemale ? 'female_cycle' : 'classic_male',
                ...(isFemale ? {} : { cyclePauseActive: false, cyclePauseUntilDate: undefined }),
              });
              if (isFemale) {
                Alert.alert(
                  isZh
                    ? '已开启女性生理安全护航'
                    : isEs
                    ? 'Modo Femenino Seguro Activado'
                    : tx(language, "Female Safety Mode Enabled"),
                  isZh
                    ? '为保护盆底肌与经期节律，已自动禁止「炼精化气」功能；您仍可免费使用 7 日生理期暂停、7 日一念代万念与进阶「耳根圆通」打坐。'
                    : isEs
                    ? 'Por seguridad del suelo pélvico y equilibrio hormonal, la práctica masculina se ha desactivado automáticamente. Puedes usar gratis la Pausa Menstrual, Mente Serena y Meditación Auditiva.'
                    : tx(language, "For pelvic-floor & hormonal cycle safety, Jing-to-Qi breath-retention is now disabled. Free 7d Period Rest, 7-Day Still-Mind, and Ear-Organ meditation remain available.")
                );
              }
            }}
            trackColor={{ false: '#ccc', true: '#D47B96' }}
            thumbColor="#fff"
          />
        </View>
        <Divider />
        <View style={styles.settingItem}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {isZh ? '🩸 女性生理期温养暂停（免费）' : isEs ? '🩸 Pausa Menstrual (Gratis)' : tx(language, "🩸 Period Rest Mode (Free)")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight }]}>
              {isZh
                ? '经期一键暂停炼精化气与严格断食，自动保留连胜 7 天（不扣暂停券）'
                : isEs
                ? 'Pausa gratuita de 7 días con protección de racha y sin respiración intensa'
                : tx(language, "Pauses strict fasts & upward breathwork with free 7-day streak protection")}
            </Text>
          </View>
          <Switch
            value={Boolean(settings.cyclePauseActive)}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              const today = getLocalDateString();
              void updateSettings({
                cyclePauseActive: val,
                cyclePauseUntilDate: val ? addLocalDays(today, 6) : undefined,
                vitalityProfile: val ? 'female_cycle' : settings.vitalityProfile,
              });
            }}
            trackColor={{ false: '#ccc', true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        {settings.pausePass && (
          <>
            <Divider />
            <SettingItem
              label={isZh ? '🛡️ 护航暂停券生效中' : tx(language, "🛡️ Active Pause Pass")}
              value={`${
                (() => {
                  const found = PAUSE_REASONS.find((r) => r.id === settings.pausePass?.reason);
                  return found ? (isZh ? found.labelZh : tx(language, found.labelEn)) : settings.pausePass.reason;
                })()
              } (${settings.pausePass.startDate} ~ ${settings.pausePass.endDate}) · ${isZh ? '点此解除' : tx(language, "Tap to clear")}`}
              onPress={() => {
                Alert.alert(
                  isZh ? '提前结束护航暂停？' : tx(language, "End Pause Pass Early?"),
                  isZh ? '解除后将恢复正常节律判定，已保护天数继续保留连胜。' : tx(language, "Resume regular schedule while keeping protected streak days."),
                  [
                    { text: t.cancel, style: 'cancel' },
                    {
                      text: isZh ? '确认解除' : tx(language, "Clear"),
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
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t.checkInReminder}</Text>
      <Card>
        <View style={styles.settingItem}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>{t.enableDailyReminder}</Text>
          <Switch
            value={settings.enableNotifications}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: '#ccc', true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        {settings.enableNotifications && (
          <>
            <Divider />
            <SettingItem
              label={t.notificationTime}
              value={tempTime}
              onPress={() => {
                setTempTime(settings.reminderTime);
                setShowTimePicker(true);
              }}
            />
            <Divider />
            <View style={styles.settingItem}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {isZh ? '🌊 欲念高峰前 15 分钟防护' : isEs ? '🌊 Guardia 15m Pre-Antojo' : tx(language, "🌊 15m Pre-Craving Guard")}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textLight }]}>
                  {isZh
                    ? '按历史嘴馋高发时辰（默认 20:45）发送温和喝水呼吸提示'
                    : isEs
                    ? 'Aviso suave 15 min antes de tu franja crítica de antojo'
                    : tx(language, "Gentle hydration & breath cue 15m before your peak craving window")}
                </Text>
              </View>
              <Switch
                value={settings.smartNotifications?.cravingGuard !== false}
                onValueChange={(val) => {
                  Haptics.selectionAsync();
                  void updateSettings({
                    smartNotifications: {
                      ...(settings.smartNotifications || {}),
                      cravingGuard: val,
                    },
                  });
                }}
                trackColor={{ false: '#ccc', true: colors.primary }}
                thumbColor="#fff"
              />
            </View>
            <Divider />
            <View style={styles.settingItem}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {isZh ? '🛡️ 晚间连胜守护提醒' : isEs ? '🛡️ Rescate Nocturno de Racha' : tx(language, "🛡️ Evening Streak Rescue")}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textLight }]}>
                  {isZh
                    ? '21:30 尚未打卡时温馨提示完成记录或使用连胜豁免券'
                    : isEs
                    ? 'Aviso a las 21:30 si falta tu registro para no perder tu racha'
                    : tx(language, "21:30 nudge when you have a streak to log or apply a Pause Pass")}
                </Text>
              </View>
              <Switch
                value={settings.smartNotifications?.streakRescue !== false}
                onValueChange={(val) => {
                  Haptics.selectionAsync();
                  void updateSettings({
                    smartNotifications: {
                      ...(settings.smartNotifications || {}),
                      streakRescue: val,
                    },
                  });
                }}
                trackColor={{ false: '#ccc', true: colors.primary }}
                thumbColor="#fff"
              />
            </View>
          </>
        )}
      </Card>

      {/* 数据记录 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {(language === 'zh' || language === 'zh-Hant') ? '数据记录' : language === 'es' ? 'Registros' : tx(language, "Records")}
      </Text>
      <Card>
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '📊 统计数据' : language === 'es' ? '📊 Estadísticas' : tx(language, "📊 Statistics")}
          onPress={() => navigation.navigate('Stats')}
        />
        <Divider />
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '📅 打卡历史' : language === 'es' ? '📅 Historial' : tx(language, "📅 History")}
          onPress={() => navigation.navigate('History')}
        />
        <Divider />
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '🍽️ 饮食记录' : language === 'es' ? '🍽️ Comidas' : tx(language, "🍽️ Meals")}
          onPress={() => navigation.navigate('Meals')}
        />
        <Divider />
        <SettingItem
          label={isZh ? '🪐 七政流注 · 24h 经络盘' : isEs ? '🧭 Reloj Corporal MTC · 24h' : tx(language, "🧭 TCM Body Clock · 24h")}
          value={isZh ? '七政值时 · 旺相 · 脏腑' : isEs ? 'Circadiano · Elementos · Meridianos' : tx(language, "Circadian · Five Elements · Meridians")}
          onPress={() => navigation.navigate('QiZheng')}
        />
      </Card>

      {/* Social / Community */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {(language === 'zh' || language === 'zh-Hant') ? '同修社区' : language === 'es' ? 'Comunidad' : tx(language, "Community")}
      </Text>
      <Card>
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '法号/昵称' : tx(language, "Nickname")}
          value={social.nickname?.trim() ? social.nickname.trim() : `${myCardRow.baseName} (${tx(language, 'Not set')})`}
          onPress={() => {
            setNicknameInput(social.nickname || '');
            setNicknameSeed(Date.now());
            setShowNicknameModal(true);
          }}
        />
        <Divider />
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '👥 同修好友' : tx(language, "👥 Friends")}
          value={social.friends.length > 0 ? `${social.friends.length}` : undefined}
          onPress={() => navigation.navigate('Friends')}
        />
        <Divider />
        <View style={styles.settingItem}>
          <View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {(language === 'zh' || language === 'zh-Hant') ? '我的同修码' : tx(language, "Friend Code")}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textLight, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]}>
              {social.userId}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={(language === 'zh' || language === 'zh-Hant') ? '复制' : tx(language, "Copy")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={async () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await Clipboard.setStringAsync(social.userId);
              Alert.alert((language === 'zh' || language === 'zh-Hant') ? '已复制' : tx(language, "Copied!"));
            }}
          >
            <Text style={[styles.settingValue, { color: colors.primary }]}>
              {(language === 'zh' || language === 'zh-Hant') ? '复制' : tx(language, "Copy")}
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* 通用设置 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t.generalSettings}</Text>
      <Card>
        <SettingItem
          label={t.language}
          value={LANGUAGE_LIST.find(l => l.code === settings.language)?.nativeName || settings.language}
          onPress={() => {
            setShowLanguagePicker(true);
          }}
        />
        <Divider />
        <SettingItem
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
        <Divider />
        <SettingItem
          label={t.weightUnit}
          value={settings.weightUnit === 'kg' ? t.kg : t.lb}
          onPress={() => {
            setShowWeightUnitPicker(true);
          }}
        />
        <Divider />
        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <Text style={[styles.settingLabel, { color: colors.text, marginBottom: 8 }]}>
            {isZh ? '🎨 东方美学皮肤' : isEs ? '🎨 Tema Oriental' : tx(language, "🎨 Eastern Aesthetic Skin")}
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
                    Haptics.selectionAsync();
                    if (locked) {
                      openProStore(
                        isZh
                          ? `「${skin.nameZh}」属于雅致版 Lite / 全享 Pro 东方美学皮肤`
                          : isEs
                          ? `El tema "${skin.nameEs}" requiere NoonFast Lite o Pro.`
                          : txf(language, "\"{0}\" is included in NoonFast Lite & Pro.", skin.nameEn),
                        'lite'
                      );
                      return;
                    }
                    void updateSettings({ themeSkin: skin.id });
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
                    backgroundColor: active ? skin.swatchPrimary + '1A' : colors.backgroundSecondary,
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
                    {isZh ? skin.nameZh : isEs ? skin.nameEs : tx(language, skin.nameEn)}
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
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {isZh ? 'Apple 生态联动' : isEs ? 'Ecosistema Apple' : tx(language, "Apple Ecosystem Sync")}
          </Text>
          <Card>
            <SettingItem
              label={isZh ? '❤️ Apple Health 健康同步' : isEs ? '❤️ Apple Health' : tx(language, "❤️ Apple Health Sync")}
              value={
                healthMetrics?.authorized
                  ? isZh
                    ? `已连接 · 睡眠 ${fmtSleep(healthMetrics.lastNightSleepHours)}h`
                    : txf(language, "Connected · {0}h", fmtSleep(healthMetrics.lastNightSleepHours))
                  : isZh
                  ? '点击授权读取'
                  : tx(language, "Tap to connect")
              }
              onPress={async () => {
                Haptics.selectionAsync();
                const res = await syncAppleHealth();
                Alert.alert(
                  isZh ? 'Apple Health（仅本机分析）' : tx(language, "Apple Health (On-Device Only)"),
                  res.authorized
                    ? isZh
                      ? `已安全同步至本机：\n• 昨夜睡眠：${fmtSleep(res.lastNightSleepHours)}h\n• 静息心率：${res.restingHeartRateBpm ?? '--'} bpm\n• HRV：${res.hrvMs ?? '--'} ms\n• 步数/活动消耗：${res.todaySteps ?? '--'} 步 / ${res.activeCaloriesKcal ?? '--'} kcal\n\n🔒 所有健康指标仅在设备本地计算建议，绝不上传任何云端。`
                      : txf(language, "Synced locally:\nSleep: {0}h · RHR: {1} bpm · HRV: {2} ms · Steps: {3}\n\n100% processed locally on your device — never uploaded.", fmtSleep(res.lastNightSleepHours), res.restingHeartRateBpm ?? '--', res.hrvMs ?? '--', res.todaySteps ?? '--')
                    : isZh
                    ? '未能获取健康权限，可在 iPhone「健康」中开启授权，或直接用下方本机隐私记录入口。'
                    : tx(language, "Health access not granted. Enable in Apple Health or use the local quick log below.")
                );
              }}
            />
            <Divider />
            <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {isZh ? '☁️ iCloud 私有自动备份' : isEs ? '☁️ Copia en iCloud' : tx(language, "☁️ iCloud Auto Backup")}
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textSecondary, marginTop: 2 }]}>
                  {cloudSyncStatus.lastSyncedAt
                    ? `${isZh ? '上次同步：' : tx(language, "Last synced: ")}${new Date(cloudSyncStatus.lastSyncedAt).toLocaleString()}`
                    : isZh
                    ? '静默同步打卡与打坐记录，换机一键恢复'
                    : tx(language, "Private iCloud sync across your iPhones")}
                </Text>
              </View>
              <Switch
                value={settings.autoCloudSync !== false && settings.iCloudAutoSync !== false}
                onValueChange={(val) => {
                  Haptics.selectionAsync();
                  void updateSettings({ autoCloudSync: val, iCloudAutoSync: val });
                  if (val) {
                    void syncToICloud();
                  }
                }}
                trackColor={{ false: colors.divider, true: colors.primary + '80' }}
                thumbColor={settings.autoCloudSync !== false && settings.iCloudAutoSync !== false ? colors.primary : colors.textLight}
              />
            </View>
            <Divider />
            <SettingItem
              label={
                (isZh ? '⬆️ 立即同步至 iCloud' : isEs ? '⬆️ Sincronizar a iCloud' : tx(language, "⬆️ Sync to iCloud Now")) +
                (!isProUnlocked ? ' (Pro 🔒)' : '')
              }
              onPress={async () => {
                Haptics.selectionAsync();
                if (!isProUnlocked) {
                  openProStore(
                    isZh
                      ? 'iCloud 私有同步属于全享 Pro 权益（本地 JSON 备份永久免费）'
                      : tx(language, "iCloud sync requires NoonFast Pro (local JSON backup stays free)."),
                    'pro'
                  );
                  return;
                }
                const res = await syncToICloud();
                Alert.alert('iCloud', res.message);
              }}
            />
            <Divider />
            <SettingItem
              label={
                (isZh ? '⬇️ 从 iCloud 恢复备份' : isEs ? '⬇️ Restaurar de iCloud' : tx(language, "⬇️ Restore from iCloud")) +
                (!isProUnlocked ? ' (Pro 🔒)' : '')
              }
              onPress={async () => {
                Haptics.selectionAsync();
                if (!isProUnlocked) {
                  openProStore(
                    isZh
                      ? '从 iCloud 恢复备份属于全享 Pro 权益'
                      : tx(language, "iCloud restore requires NoonFast Pro."),
                    'pro'
                  );
                  return;
                }
                const res = await restoreFromICloud();
                Alert.alert('iCloud', res.message);
              }}
            />
          </Card>
        </>
      )}

      {/* 100% 本机隐私健康个性化（绝不上云） */}
      {(() => {
        const localAdvice = buildLocalHealthAdvice(healthMetrics, language);
        return (
          <>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              {isZh ? '隐私优先 · 本机健康辅助决策' : isEs ? 'Salud Local (Cero Nube)' : tx(language, "Privacy-First Local Health Coaching")}
            </Text>
            <Card>
              <View style={{ padding: 14, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary, flex: 1 }}>
                    {localAdvice.privacyBadge}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isZh ? '本机录入 / 更新' : tx(language, "Local Input")}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                      Haptics.selectionAsync();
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
                      backgroundColor: colors.primary + '16',
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary }}>
                      {isZh ? '本机录入 / 更新' : tx(language, "Local Input")}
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
                      isZh
                        ? 'Android Health Connect 本机健康联动'
                        : isEs
                        ? 'Android Health Connect (Local)'
                        : tx(language, "❤️ Android Health Connect Local Sync")
                    }
                    onPress={async () => {
                      Haptics.selectionAsync();
                      const status = await getHealthConnectStatus();
                      if (!status.available) {
                        Alert.alert(
                          isZh ? 'Android Health Connect（仅本机）' : tx(language, "Android Health Connect (Local)"),
                          isZh
                            ? '当前设备尚未启用 Health Connect 服务，您可继续使用上方「本机录入 / 更新」记录睡眠与心率，所有数据均严格保存在本机，绝不上云。'
                            : tx(language, "Health Connect is not installed on this device yet. Use Local Input above—all health metrics remain 100% on-device.")
                        );
                        return;
                      }
                      const res = await syncAppleHealth();
                      if (res.authorized) {
                        Alert.alert(
                          isZh ? 'Health Connect 已在本机读取' : tx(language, "Health Connect Synced Locally"),
                          isZh
                            ? `已安全读取至本机：\n• 睡眠：${fmtSleep(res.lastNightSleepHours)}h\n• 步数：${res.todaySteps ?? '--'}\n• 静息心率：${res.restingHeartRateBpm ?? '--'} bpm · HRV：${res.hrvMs ?? '--'} ms\n\n🔒 全部健康数据仅在本机离线分析，绝不上云。`
                            : txf(language, "Synced locally on-device:\nSleep: {0}h · Steps: {1} · RHR: {2} bpm", fmtSleep(res.lastNightSleepHours), res.todaySteps ?? '--', res.restingHeartRateBpm ?? '--')
                        );
                        return;
                      }
                      await openAndroidHealthConnect();
                    }}
                    style={{
                      marginTop: 4,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.primary + '40',
                      backgroundColor: colors.primary + '10',
                      alignSelf: 'flex-start',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                      {isZh
                        ? '❤️ Android Health Connect 本机健康联动'
                        : isEs
                        ? '❤️ Android Health Connect (Local)'
                        : tx(language, "❤️ Android Health Connect Local Sync")}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </Card>
          </>
        );
      })()}

      {/* 已上线亮点 & 永久免费承诺 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isZh ? '清净修行体验' : isEs ? 'Experiencia Consciente' : tx(language, "Mindful Experience")}
      </Text>
      <Card>
        <Text style={[styles.settingLabel, { color: colors.primary, fontWeight: '700', marginBottom: 6 }]}>
          {isZh ? '零广告 · 本地隐私优先 · 核心永久免费' : isEs ? 'Cero Anuncios · Privacidad Local · Núcleo Gratis' : tx(language, "Zero Ads · Local Privacy First · Core Always Free")}
        </Text>
        <Text style={[styles.settingDesc, { color: colors.textSecondary, lineHeight: 19 }]}>
          {isZh
            ? '支持东方美学 4 套皮肤、双轨白噪音混音、闭眼触觉观息、节气日签、十二时辰欲念潮汐分析，以及 iOS 桌面小组件/灵动岛与 Apple Health / iCloud 同步。'
            : isEs
            ? 'Incluye 4 temas orientales, mezclador dual, respiración táctil, marea de antojos y sincronización con Apple Health, iCloud y Widgets.'
            : tx(language, "Includes 4 Eastern skins, dual ambient mixer, eyes-closed haptic breathwork, 12-Shichen Craving Tide, plus Apple Health, iCloud & Widgets.")}
        </Text>
      </Card>

      {/* 本地备份与迁移 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {isZh ? '数据备份与恢复' : isEs ? 'Copia de Seguridad y Restauración' : tx(language, "Backup & Restore")}
      </Text>
      <Card>
        <SettingItem
          label={isZh ? '📤 导出并分享 JSON 备份' : tx(language, "📤 Export & Share JSON Backup")}
          value={isBackupBusy ? (isZh ? '处理中…' : tx(language, "Working…")) : (isZh ? '文件+剪贴板' : tx(language, "File + Clipboard"))}
          onPress={async () => {
            if (isBackupBusy) return;
            setIsBackupBusy(true);
            try {
              const json = await exportBackupJson();
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await Clipboard.setStringAsync(json);
              const fileName = `guowubushi-backup-${getLocalDateString()}.json`;
              const backupFile = new File(Paths.cache, fileName);
              backupFile.create({ overwrite: true });
              backupFile.write(json);
              if (await isSharingAvailableAsync()) {
                await shareAsync(backupFile.uri, {
                  mimeType: 'application/json',
                  dialogTitle: isZh ? '保存或分享过午不食备份' : tx(language, "Save or Share Fasting Backup"),
                });
              } else {
                await Share.share({ message: json, title: fileName });
              }
            } catch (e) {
              Alert.alert(isZh ? '导出失败' : tx(language, "Export Failed"), e instanceof Error ? e.message : String(e));
            } finally {
              setIsBackupBusy(false);
            }
          }}
        />
        <Divider />
        <SettingItem
          label={isZh ? '📋 仅复制备份 JSON 到剪贴板' : tx(language, "📋 Copy Backup JSON")}
          onPress={async () => {
            try {
              const json = await exportBackupJson();
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await Clipboard.setStringAsync(json);
              Alert.alert(
                isZh ? '已复制备份' : tx(language, "Backup Copied"),
                isZh ? `共 ${json.length} 字符，可粘贴到备忘录或换机恢复。` : txf(language, "Copied {0} chars to clipboard.", json.length)
              );
            } catch (e) {
              Alert.alert(isZh ? '复制失败' : tx(language, "Copy Failed"), e instanceof Error ? e.message : String(e));
            }
          }}
        />
        <Divider />
        <SettingItem
          label={isZh ? '📥 从 JSON 恢复数据' : tx(language, "📥 Restore from JSON")}
          value={isZh ? '严格校验覆盖本地记录' : tx(language, "Validate & restore")}
          onPress={() => {
            setImportJsonText('');
            setShowImportModal(true);
          }}
        />
        <Divider />
        <SettingItem
          label={isZh ? '🪷 重新运行个性化引导' : isEs ? '🪷 Reconfigurar Guía Inicial' : tx(language, "🪷 Re-run Personalization Onboarding")}
          value={settings.onboardingPersona === 'eastern_zen' ? (isZh ? '东方禅修风' : tx(language, "Eastern Zen")) : (isZh ? '现代极简风' : tx(language, "Clean Circadian"))}
          onPress={() => {
            Haptics.selectionAsync();
            requestOnboardingRerun();
          }}
        />
        <Divider />
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>
            {isZh ? '🧭 底部第 3 页签切换模式' : isEs ? '🧭 Pestaña 3 Dinámica' : tx(language, "🧭 Dynamic 3rd Tab Mode")}
          </Text>
          <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
            {isZh
              ? '自动按个性化定位展示「饮食营养」或「参同契丹道」，也可手动锁定（中文版底部已常驻独立「听经」页签）'
              : tx(language, "Follows your persona automatically, or lock Nutrition or Alchemy")}
          </Text>
          <View
            accessibilityRole="tablist"
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 }}
          >
            {(
              [
                { id: 'auto', zh: '智能跟随', en: 'Auto Persona' },
                { id: 'cantongqi', zh: '丹道参同契', en: 'Alchemy' },
                { id: 'meals', zh: '饮食营养', en: 'Nutrition' },
              ] as const
            ).map((opt) => {
              const currentMode = settings.thirdTabMode || 'auto';
              const active = currentMode === opt.id;
              const optLabel = isZh ? opt.zh : tx(language, opt.en);
              return (
                <TouchableOpacity
                  key={opt.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={optLabel}
                  onPress={() => {
                    Haptics.selectionAsync();
                    void updateSettings({ thirdTabMode: opt.id });
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? colors.primary + '18' : colors.backgroundSecondary,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: active ? '800' : '600',
                      color: active ? colors.primary : colors.textSecondary,
                    }}
                  >
                    {isZh ? opt.zh : tx(language, opt.en)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Card>

      {/* 关于 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t.about}</Text>
      <Card>
        {(() => {
          const affCopy = getTempleAffiliationCopy(language);
          const aff = isValidTempleAffiliation(settings.templeAffiliation)
            ? settings.templeAffiliation
            : null;
          const affSite = aff?.siteId ? getSacredSiteById(aff.siteId) || null : null;
          const affSiteName = affSite
            ? isZh
              ? affSite.name
              : affSite.localName || affSite.name
            : null;
          const affBadge = formatTempleAffiliationBadge(aff, affSiteName, language);
          return (
            <>
              <SettingItem
                label={affCopy.settingsLabel}
                value={affBadge || affCopy.unsetLabel}
                onPress={() => {
                  setAffCustomInput(aff?.customStatus || '');
                  setAffDharmaInput(aff?.dharmaTitle || '');
                  setShowAffiliationModal(true);
                }}
              />
              <Divider />
              <SettingItem
                label={isZh ? '🪪 我的修行名片与曲线' : tx(language, 'My Practitioner Card')}
                value={`${myCardRow.baseName} · 📈`}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShowMyCardModal(true);
                }}
              />
              <Divider />
            </>
          );
        })()}
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '分享应用' : language === 'es' ? 'Compartir App' : tx(language, "Share App")}
          onPress={handleShareApp}
          rightElement={<Text style={{ fontSize: 20 }}>📤</Text>}
        />
        <SettingItem label={t.version} value={Constants.expoConfig?.version || '1.0.77'} />
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '隐私政策' : tx(language, "Privacy Policy")}
          onPress={() => {
            void Linking.openURL('https://github.com/lijingmt/guowubushi-fasting/blob/main/PRIVACY_POLICY.md').catch(() => {});
          }}
        />
        {isZh && (
          <SettingItem
            label={'📜 原创与版权声明'}
            value={'《过午不食》原创 · 公版古籍'}
            onPress={() => {
              Alert.alert(
                '《过午不食》原创与版权声明',
                '本应用「听经藏经阁」所涉经典原典均取材自全球公有领域古代典籍；全部导读文稿、古汉语多音字校音及立体声音频均由《过午不食》原创制作并享有完整版权，永久免费开放。'
              );
            }}
          />
        )}
        <Divider />
        <SettingItem
          label={(language === 'zh' || language === 'zh-Hant') ? '👋 重置欢迎页' : tx(language, "👋 Reset Welcome")}
          value={(language === 'zh' || language === 'zh-Hant') ? '重新显示用户协议' : tx(language, "Show welcome screen again")}
          onPress={async () => {
            await AsyncStorage.removeItem('@guowu_terms_agreed');
            Alert.alert(
              (language === 'zh' || language === 'zh-Hant') ? '已重置' : tx(language, "Reset Complete"),
              (language === 'zh' || language === 'zh-Hant') ? '下次启动将显示欢迎页面' : tx(language, "Welcome screen will show on next launch")
            );
          }}
        />
      </Card>

      {/* 开发者测试选项 - 仅开发模式显示 */}
      {IS_DEV && (
        <>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            🧪 开发者测试
          </Text>
          <Card>
            <SettingItem
              label="🧊 冰冻火苗"
              value="今天和昨天都没打卡"
              onPress={mockFrozenFlame}
            />
            <Divider />
            <SettingItem
              label="🛡️ 宽限期恢复"
              value="昨天没打卡，今天打卡"
              onPress={mockGracePeriod}
            />
            <Divider />
            <SettingItem
              label="💔 连胜中断"
              value="连续两天未打卡"
              onPress={mockStreakBroken}
            />
            <Divider />
            <SettingItem
              label="🗑️ 清除数据"
              value="删除所有打卡记录"
              onPress={clearMockData}
            />
            <Divider />
            <SettingItem
              label={(language === 'zh' || language === 'zh-Hant') ? '👋 重置欢迎页' : tx(language, "👋 Reset Welcome")}
              value={(language === 'zh' || language === 'zh-Hant') ? '重新显示用户协议' : tx(language, "Show welcome screen again")}
              onPress={async () => {
                await AsyncStorage.removeItem('@guowu_terms_agreed');
                Alert.alert(
                  (language === 'zh' || language === 'zh-Hant') ? '已重置' : tx(language, "Reset Complete"),
                  (language === 'zh' || language === 'zh-Hant') ? '下次启动将显示欢迎页面' : tx(language, "Welcome screen will show on next launch")
                );
              }}
            />
          </Card>
        </>
      )}

      {/* App 图标说明 */}
      <View style={styles.iconAttribution}>
        <Text style={[styles.iconAttributionText, { color: colors.textLight }]}>
          {(language === 'zh' || language === 'zh-Hant')
            ? 'App图标由AI原创设计 (2026年4月16日)'
            : language === 'es'
            ? 'Icono de la App diseñado originalmente por IA (16 de abril de 2026)'
            : tx(language, "App icon originally designed by AI (April 16, 2026)")}
        </Text>
      </View>

      {/* 时间选择器 */}
      <Modal
        visible={showTimePicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t.setReminderTime}</Text>

            <View style={styles.timeInputContainer}>
              <TextInput
                style={[styles.timeInput, { color: colors.text, borderColor: colors.primary }]}
                value={tempTime.split(':')[0]}
                onChangeText={(text) => {
                  const mins = tempTime.split(':')[1];
                  setTempTime(
                    `${Math.min(23, Math.max(0, parseInt(text) || 0))
                      .toString()
                      .padStart(2, '0')}:${mins}`
                  );
                }}
                keyboardType="numeric"
                maxLength={2}
                returnKeyType="done"
              />
              <Text style={[styles.timeSeparator, { color: colors.textSecondary }]}>:</Text>
              <TextInput
                style={[styles.timeInput, { color: colors.text, borderColor: colors.primary }]}
                value={tempTime.split(':')[1]}
                onChangeText={(text) => {
                  const hrs = tempTime.split(':')[0];
                  setTempTime(
                    `${hrs}:${Math.min(59, Math.max(0, parseInt(text) || 0))
                      .toString()
                      .padStart(2, '0')}`
                  );
                }}
                keyboardType="numeric"
                maxLength={2}
                returnKeyType="done"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  Haptics.selectionAsync();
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
                  Haptics.selectionAsync();
                  handleSaveTime();
                }}
              >
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>{t.ok}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 语言选择器 */}
      <Modal
        visible={showLanguagePicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowLanguagePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t.language}</Text>

            <ScrollView style={styles.languageList} showsVerticalScrollIndicator={false}>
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
                      Haptics.selectionAsync();
                      await updateSettings({ language: lang.code as any, languageManuallySelected: true });
                      setShowLanguagePicker(false);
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
                Haptics.selectionAsync();
                setShowLanguagePicker(false);
              }}
            >
              <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 主题选择器 */}
      <Modal
        visible={showThemePicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowThemePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t.theme}</Text>

            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: settings.theme === 'light' }}
              accessibilityLabel={t.themeLightFull}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={async () => {
                Haptics.selectionAsync();
                await updateSettings({ theme: 'light' });
                setShowThemePicker(false);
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
                Haptics.selectionAsync();
                await updateSettings({ theme: 'dark' });
                setShowThemePicker(false);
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
                Haptics.selectionAsync();
                await updateSettings({ theme: 'auto' });
                setShowThemePicker(false);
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
                Haptics.selectionAsync();
                setShowThemePicker(false);
              }}
            >
              <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Weight Unit Picker Modal */}
      <Modal
        visible={showWeightUnitPicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowWeightUnitPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t.weightUnit}</Text>

            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: settings.weightUnit === 'kg' }}
              accessibilityLabel={t.kg}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                Haptics.selectionAsync();
                updateSettings({ weightUnit: 'kg' });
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
                Haptics.selectionAsync();
                updateSettings({ weightUnit: 'lb' });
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
                Haptics.selectionAsync();
                setShowWeightUnitPicker(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Practitioner Status / Monastery Affiliation Modal */}
      <Modal
        visible={showAffiliationModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowAffiliationModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            {(() => {
              const affCopy = getTempleAffiliationCopy(language);
              const aff = isValidTempleAffiliation(settings.templeAffiliation)
                ? settings.templeAffiliation
                : null;
              return (
                <>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    {affCopy.modalTitle}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ selected: aff?.role === 'home_lay' }}
                    style={[
                      styles.optionButton,
                      {
                        backgroundColor:
                          aff?.role === 'home_lay' ? colors.primary : colors.backgroundSecondary,
                      },
                    ]}
                    onPress={async () => {
                      Haptics.selectionAsync();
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
                      setShowAffiliationModal(false);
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
                      const presetText =
                        language === 'zh-Hant'
                          ? preset.zhHant
                          : language === 'zh'
                          ? preset.zh
                          : language === 'es'
                          ? preset.es
                          : tx(language, preset.en);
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
                            Haptics.selectionAsync();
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
                    placeholder={affCopy.dharmaPlaceholder}
                    placeholderTextColor={colors.textLight}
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
                    placeholder={affCopy.customPlaceholder}
                    placeholderTextColor={colors.textLight}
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

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={affCopy.saveCustomBtn}
                      style={[
                        styles.cancelButton,
                        { flex: 1, backgroundColor: colors.primary },
                      ]}
                      onPress={async () => {
                        const cleaned = normalizeCustomStatus(affCustomInput);
                        if (!cleaned) return;
                        Haptics.selectionAsync();
                        await updateSettings({
                          templeAffiliation: {
                            role: 'custom',
                            customStatus: cleaned,
                            dharmaTitle: normalizeDharmaTitle(affDharmaInput),
                            updatedAt: Date.now(),
                          },
                        });
                        setShowAffiliationModal(false);
                      }}
                    >
                      <Text style={[styles.cancelButtonText, { color: '#FFFFFF' }]}>
                        {affCopy.saveCustomBtn}
                      </Text>
                    </TouchableOpacity>
                    {aff && (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={affCopy.clearBtn}
                        style={[
                          styles.cancelButton,
                          { paddingHorizontal: 14, backgroundColor: colors.divider },
                        ]}
                        onPress={async () => {
                          Haptics.selectionAsync();
                          await updateSettings({ templeAffiliation: null });
                          setShowAffiliationModal(false);
                        }}
                      >
                        <Text style={[styles.cancelButtonText, { color: colors.text }]}>
                          {affCopy.clearBtn}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={t.cancel}
                      style={[
                        styles.cancelButton,
                        { paddingHorizontal: 14, backgroundColor: colors.divider },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setShowAffiliationModal(false);
                      }}
                    >
                      <Text style={[styles.cancelButtonText, { color: colors.text }]}>
                        {t.cancel}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Fasting Tier Picker */}
      <Modal
        visible={showTierPicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowTierPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {isZh ? '选择过午阶梯' : tx(language, "Choose Fasting Tier")}
            </Text>
            {(['beginner', 'intermediate', 'classic'] as FastingTier[]).map((tierId) => {
              const tier = FASTING_TIERS[tierId];
              const selected = (settings.fastingTier || 'classic') === tierId;
              const tierTitle = isZh ? `${tier.nameZh} · ${tier.windowZh}` : `${tx(language, tier.nameEn)} · ${tier.ratio}`;
              return (
                <TouchableOpacity
                  key={tierId}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={tierTitle}
                  style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
                  onPress={async () => {
                    Haptics.selectionAsync();
                    await updateSettings({ fastingTier: tierId });
                    setShowTierPicker(false);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionText, { color: colors.text }]}>
                      {tierTitle}
                    </Text>
                    <Text style={[styles.settingDesc, { color: colors.textLight }]}>
                      {isZh ? tier.descZh : tx(language, tier.descEn)}
                    </Text>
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
                Haptics.selectionAsync();
                setShowTierPicker(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Fasting Goal Picker */}
      <Modal
        visible={showGoalPicker}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowGoalPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {isZh ? '选择当前目标' : tx(language, "Select Goal")}
            </Text>
            {FASTING_GOALS.map((goal) => {
              const selected = (settings.fastingGoal || 'mindful_discipline') === goal.id;
              const goalTitle = isZh ? goal.titleZh : tx(language, goal.titleEn);
              return (
                <TouchableOpacity
                  key={goal.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={goalTitle}
                  style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
                  onPress={async () => {
                    Haptics.selectionAsync();
                    await updateSettings({
                      fastingGoal: goal.id as FastingGoal,
                      traditionalMode: goal.traditionalMode,
                    });
                    setShowGoalPicker(false);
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
                Haptics.selectionAsync();
                setShowGoalPicker(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Backup Import Modal */}
      <Modal
        visible={showImportModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowImportModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContentLarge, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {isZh ? '📥 从 JSON 恢复备份' : tx(language, "📥 Restore from Backup JSON")}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '从剪贴板粘贴 JSON' : tx(language, "📋 Paste from Clipboard")}
              style={[styles.optionButton, { backgroundColor: colors.backgroundSecondary }]}
              onPress={async () => {
                Haptics.selectionAsync();
                const clip = await Clipboard.getStringAsync();
                setImportJsonText(clip || '');
              }}
            >
              <Text style={[styles.optionText, { color: colors.primary, fontWeight: '600' }]}>
                {isZh ? '📋 从剪贴板粘贴 JSON' : tx(language, "📋 Paste from Clipboard")}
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
              placeholder={isZh ? '在此粘贴导出的 JSON 备份文本...' : tx(language, "Paste exported backup JSON here...")}
              placeholderTextColor={colors.textLight}
              value={importJsonText}
              onChangeText={setImportJsonText}
            />
            {(() => {
              if (!importJsonText.trim()) return null;
              const check = parseAndValidateBackupPayload(importJsonText);
              return (
                <Text
                  style={{
                    fontSize: 12,
                    marginBottom: 10,
                    color: check.ok ? colors.success : '#D9534F',
                  }}
                >
                  {check.ok
                    ? isZh
                      ? `✓ 校验通过：打卡 ${check.summary.checkIns} 天 · 断食 ${check.summary.fastingSessions} 次 · 饮食 ${check.summary.meals} · 体感 ${check.summary.wellnessRecords}`
                      : txf(language, "✓ Valid: {0} check-ins, {1} fasts, {2} wellness", check.summary.checkIns, check.summary.fastingSessions, check.summary.wellnessRecords)
                    : `✕ ${check.error}`}
                </Text>
              );
            })()}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ busy: isBackupBusy, disabled: isBackupBusy }}
              accessibilityLabel={isZh ? '确认校验并覆盖恢复' : tx(language, "Validate & Restore Now")}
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
                Haptics.selectionAsync();
                const check = parseAndValidateBackupPayload(importJsonText);
                if (!check.ok) {
                  Alert.alert(isZh ? '备份格式无效' : tx(language, "Invalid Backup"), check.error);
                  return;
                }
                setIsBackupBusy(true);
                try {
                  const res = await importBackupJson(importJsonText);
                  Alert.alert(
                    res.success ? (isZh ? '恢复成功' : tx(language, "Restored")) : (isZh ? '恢复失败' : tx(language, "Failed")),
                    res.message
                  );
                  if (res.success) {
                    setShowImportModal(false);
                    setImportJsonText('');
                  }
                } finally {
                  setIsBackupBusy(false);
                }
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>
                {isZh ? '确认校验并覆盖恢复' : tx(language, "Validate & Restore Now")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.cancelButton, { backgroundColor: colors.divider }]}
              onPress={() => {
                Haptics.selectionAsync();
                setShowImportModal(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showLocalHealthModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowLocalHealthModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {isZh ? '🔒 本机健康指标录入（绝不上传云端）' : tx(language, "🔒 On-Device Health Log (Zero Cloud)")}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 10 }}>
              {isZh
                ? '仅保存在手机本地，用来在「今日禅意节律教练」为您动态调节断食窗与推荐经文。'
                : tx(language, "Stored strictly locally on-device to tailor your daily fasting & meditation tips.")}
            </Text>
            <TextInput
              value={lhSleepInput}
              onChangeText={setLhSleepInput}
              keyboardType="decimal-pad"
              returnKeyType="done"
              placeholder={isZh ? '昨夜睡眠时长（小时，如 7.5）' : tx(language, "Sleep hours (e.g. 7.5)")}
              placeholderTextColor={colors.textLight}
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
              value={lhRhrInput}
              onChangeText={setLhRhrInput}
              keyboardType="number-pad"
              returnKeyType="done"
              placeholder={isZh ? '静息心率 RHR（bpm，如 62）' : tx(language, "Resting HR (bpm, e.g. 62)")}
              placeholderTextColor={colors.textLight}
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
              value={lhHrvInput}
              onChangeText={setLhHrvInput}
              keyboardType="number-pad"
              returnKeyType="done"
              placeholder={isZh ? '心率变异性 HRV（ms，如 55）' : tx(language, "HRV SDNN (ms, e.g. 55)")}
              placeholderTextColor={colors.textLight}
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
              value={lhStepsInput}
              onChangeText={setLhStepsInput}
              keyboardType="number-pad"
              returnKeyType="done"
              placeholder={isZh ? '今日步数（如 8500）' : tx(language, "Today steps (e.g. 8500)")}
              placeholderTextColor={colors.textLight}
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
              accessibilityLabel={isZh ? '保存至本机并刷新教练洞察' : tx(language, "Save Locally")}
              style={[styles.optionButton, { backgroundColor: colors.primary, justifyContent: 'center' }]}
              onPress={async () => {
                Haptics.selectionAsync();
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
                setShowLocalHealthModal(false);
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                {isZh ? '保存至本机并刷新教练洞察' : tx(language, "Save Locally")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
              style={[styles.cancelButton, { backgroundColor: colors.divider }]}
              onPress={() => {
                Haptics.selectionAsync();
                setShowLocalHealthModal(false);
              }}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Nickname Editor Modal */}
      <Modal
        visible={showNicknameModal}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowNicknameModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View
            style={[
              styles.modalContentLarge,
              { backgroundColor: colors.card, marginBottom: Math.max(0, insets.bottom) },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {isZh ? '设置修行法号 / 昵称' : tx(language, 'Edit Nickname')}
            </Text>
            <TextInput
              value={nicknameInput}
              onChangeText={setNicknameInput}
              maxLength={20}
              returnKeyType="done"
              autoFocus
              placeholder={myCardRow.baseName}
              placeholderTextColor={colors.textLight}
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
                  ? `✓ ${isZh ? '该法号可用' : tx(language, 'Name available')}`
                  : nicknameAvailability.status === 'placeholder'
                  ? `⚠ ${isZh ? '通用占位名将自动分配唯一雅号' : tx(language, 'Generic placeholder name')}`
                  : `⚠ ${isZh ? `排行榜已有 ${nicknameAvailability.takenByCount} 位道友使用此名（将附尾标区分）` : tx(language, 'Already used on leaderboard')}`}
              </Text>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '随机生成不重名雅号' : tx(language, 'Random Name')}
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
                Haptics.selectionAsync();
                const nextSeed = nicknameSeed + 101;
                setNicknameSeed(nextSeed);
                const picked = pickUniqueCallsignSuggestion(
                  existingLeaderboardNames,
                  language,
                  nextSeed,
                );
                setNicknameInput(picked);
              }}
            >
              <Text style={[styles.optionText, { color: colors.primary, fontWeight: '700' }]}>
                🎲 {isZh ? '随机不重名雅号' : tx(language, 'Random Name')}
              </Text>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                style={[styles.modalButton, styles.modalButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShowNicknameModal(false);
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '保存' : tx(language, 'Save')}
                style={[styles.modalButton, styles.modalButtonConfirm, { backgroundColor: colors.primary }]}
                onPress={() => {
                  const trimmed = nicknameInput.trim();
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  social.updateNickname(trimmed);
                  if (social.userId) {
                    const updatedEntry = calculatePeriodStats(
                      social.userId,
                      trimmed,
                      checkInRecords,
                      practiceRecords,
                      stats.currentStreak,
                    );
                    social.publishLeaderboardStats(updatedEntry);
                  }
                  setShowNicknameModal(false);
                }}
              >
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>
                  {isZh ? '保存' : tx(language, 'Save')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <PractitionerCardModal
        visible={showMyCardModal}
        row={myCardRow}
        initialMetric="meditation"
        isFriend={false}
        onClose={() => setShowMyCardModal(false)}
      />
    </ScrollView>
  );
};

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
    alignItems: 'center',
  },
  quickNavText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
