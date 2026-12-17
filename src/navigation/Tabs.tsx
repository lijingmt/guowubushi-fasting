import React, { useMemo } from 'react';
import { Text, View, Platform, TouchableOpacity, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type LinkingOptions,
  type NavigatorScreenParams,
} from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackHeaderProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { useSocial } from '../context/SocialContext';
import { HomeScreen } from '../screens/HomeScreen';
import { MealsScreen } from '../screens/MealsScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { FastingScreen } from '../screens/FastingScreen';
import { MeditationScreen } from '../screens/MeditationScreen';
import { FriendsScreen } from '../screens/FriendsScreen';
import { FriendDetailScreen } from '../screens/FriendDetailScreen';
import { LeaderboardScreen } from '../screens/LeaderboardScreen';
import { RetentionScreen } from '../screens/RetentionScreen';
import { TempleMapScreen } from '../screens/TempleMapScreen';
import { JourneyScreen } from '../screens/JourneyScreen';
import { QiZhengScreen } from '../screens/QiZhengScreen';
import { CantongqiScreen } from '../screens/CantongqiScreen';
import { BedtimeListeningScreen } from '../screens/BedtimeListeningScreen';
import { getIntlListeningTabLabel } from '../data/intlClassicsCatalog';
import { ZenIcon } from '../components/ZenIcon';
import { responsiveSize, fs, vs, rs, layout, responsive, useResponsiveLayout } from '../theme/responsive';

import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';

export type RootTabParamList = {
  Home: undefined;
  Meditation:
    | {
        launchMode?: string;
        durationMin?: number;
        autoStart?: boolean;
        launchToken?: number;
        shichenIndex?: number;
        hour?: number;
        recommendedSound?: string;
        scriptureId?: string;
        mokugyoTempo?: string;
      }
    | undefined;
  Listening: undefined;
  Cantongqi: undefined;
  Explore: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Main: NavigatorScreenParams<RootTabParamList> | undefined;
  Stats: undefined;
  History: undefined;
  Meals: undefined;
  Friends: undefined;
  FriendDetail: { userId: string; nickname: string };
  Leaderboard: undefined;
  Retention: undefined;
  TempleMapDetail: undefined;
  Fasting: undefined;
  QiZheng: undefined;
  CantongqiDetail: undefined;
  BedtimeListening: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

interface TabLabels {
  home: string;
  meditation: string;
  meals: string;
  alchemy: string;
  explore: string;
  settings: string;
  back: string;
}

const COMPACT_TAB_LABELS: Record<Language, TabLabels> = {
  zh: { home: '今日', meditation: '静心', meals: '复食', alchemy: '丹道', explore: '行脚', settings: '我的', back: '‹ 返回' },
  'zh-Hant': { home: '今日', meditation: '靜心', meals: '復食', alchemy: '丹道', explore: '行腳', settings: '我的', back: '‹ 返回' },
  en: { home: 'Today', meditation: 'Zen', meals: 'Meals', alchemy: 'Alchemy', explore: 'Journey', settings: 'Me', back: '‹ Back' },
  es: { home: 'Hoy', meditation: 'Calma', meals: 'Dieta', alchemy: 'Alquimia', explore: 'Camino', settings: 'Perfil', back: '‹ Atrás' },
  ja: { home: '今日', meditation: '瞑想', meals: '食事', alchemy: '丹道', explore: '旅路', settings: '設定', back: '‹ 戻る' },
  ko: { home: '오늘', meditation: '명상', meals: '식단', alchemy: '단도', explore: '여정', settings: '내정보', back: '‹ 뒤로' },
  fr: { home: 'Jour', meditation: 'Zen', meals: 'Repas', alchemy: 'Dao', explore: 'Quête', settings: 'Moi', back: '‹ Retour' },
  de: { home: 'Heute', meditation: 'Zen', meals: 'Essen', alchemy: 'Dao', explore: 'Weg', settings: 'Ich', back: '‹ Zurück' },
  pt: { home: 'Hoje', meditation: 'Zen', meals: 'Dieta', alchemy: 'Dao', explore: 'Rota', settings: 'Eu', back: '‹ Voltar' },
  ru: { home: 'День', meditation: 'Дзэн', meals: 'Еда', alchemy: 'Дао', explore: 'Путь', settings: 'Я', back: '‹ Назад' },
  ar: { home: 'اليوم', meditation: 'تأمل', meals: 'وجبات', alchemy: 'طاو', explore: 'رحلة', settings: 'أنا', back: '‹ رجوع' },
  it: { home: 'Oggi', meditation: 'Zen', meals: 'Pasti', alchemy: 'Dao', explore: 'Via', settings: 'Io', back: '‹ Indietro' },
  hi: { home: 'आज', meditation: 'ध्यान', meals: 'आहार', alchemy: 'ताओ', explore: 'यात्रा', settings: 'मैं', back: '‹ वापस' },
  vi: { home: 'Nay', meditation: 'Thiền', meals: 'Ăn', alchemy: 'Đạo', explore: 'Hành', settings: 'Tôi', back: '‹ Quay' },
  th: { home: 'วันนี้', meditation: 'สมาธิ', meals: 'อาหาร', alchemy: 'เต๋า', explore: 'เดินทาง', settings: 'ฉัน', back: '‹ กลับ' },
};

const getCompactTabLabels = (language: Language): TabLabels => {
  if (typeof language !== 'string') return COMPACT_TAB_LABELS.en;
  const raw = language.trim();
  if (Object.prototype.hasOwnProperty.call(COMPACT_TAB_LABELS, raw)) {
    return COMPACT_TAB_LABELS[raw as Language];
  }
  const lower = raw.toLowerCase().replace(/_/g, '-');
  if (lower.startsWith('zh-hans')) {
    return COMPACT_TAB_LABELS.zh;
  }
  if (
    lower === 'zh-hant' ||
    lower.startsWith('zh-hant-') ||
    lower.startsWith('zh-tw') ||
    lower.startsWith('zh-hk') ||
    lower.startsWith('zh-mo')
  ) {
    return COMPACT_TAB_LABELS['zh-Hant'];
  }
  if (lower === 'zh' || lower.startsWith('zh-')) {
    return COMPACT_TAB_LABELS.zh;
  }
  const base = lower.split('-')[0];
  if (Object.prototype.hasOwnProperty.call(COMPACT_TAB_LABELS, base)) {
    return COMPACT_TAB_LABELS[base as Language];
  }
  return COMPACT_TAB_LABELS.en;
};

const TAB_LINKING: LinkingOptions<RootStackParamList> = {
  prefixes: ['com.guowu.fasting://', 'exp+guowubushifasting://'],
  config: {
    screens: {
      Main: {
        screens: {
          Home: 'home',
          Meditation: 'meditation',
          Listening: 'listening',
          Cantongqi: 'cantongqi',
          Explore: 'explore',
          Settings: 'settings',
        },
      },
      Stats: 'stats',
      History: 'history',
      Meals: 'meals',
      Friends: 'friends',
      Leaderboard: 'leaderboard',
      Retention: 'retention',
      Fasting: 'fasting',
      QiZheng: 'qizheng',
      TempleMapDetail: 'temple-map',
      CantongqiDetail: 'cantongqi-detail',
      BedtimeListening: 'bedtime-listening',
    },
  },
};

const handleTabPressHaptic = () => {
  void Haptics.selectionAsync().catch(() => {});
};

const TabNavigator = () => {
  const { colors, language, settings } = useApp();
  const { friendRequests } = useSocial();
  const pendingFriendRequests = friendRequests.length;
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const tabLabels = getCompactTabLabels(language);
  const baseHeight = rl.isCompactHeight ? 54 : 60;
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? (rl.isCompactHeight ? 8 : 18) : 10);
  const tabIconSize = rl.isNarrowCover ? 20 : rl.isTablet ? 24 : 22;
  const tabLabelFontSize = rl.isNarrowCover ? 9 : rl.isTablet ? 11 : 10;
  const baseTabPadX = rl.isDualColumn
    ? Math.max(24, Math.floor((rl.width - Math.min(rl.contentMaxWidth, 760)) / 2))
    : 0;
  const showMealsThirdTab =
    settings.thirdTabMode === 'meals' ||
    ((settings.thirdTabMode ?? 'auto') === 'auto' && settings.onboardingPersona === 'secular_modern');

  const tabScreenOptions = useMemo(
    () => ({
      headerShown: false,
      tabBarAllowFontScaling: false,
      tabBarStyle: {
        backgroundColor: colors.tabBar,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        height: baseHeight + bottomPad,
        paddingBottom: bottomPad,
        paddingTop: rl.isCompactHeight ? 6 : 8,
        paddingLeft: Math.max(baseTabPadX, insets.left),
        paddingRight: Math.max(baseTabPadX, insets.right),
      },
      tabBarActiveTintColor: colors.tabBarActive,
      tabBarInactiveTintColor: colors.tabBarInactive,
      tabBarLabelStyle: {
        fontSize: tabLabelFontSize,
        fontWeight: '600' as const,
        paddingHorizontal: rl.isNarrowCover ? 0 : 2,
      },
      tabBarIconStyle: {
        marginTop: 2,
      },
    }),
    [
      colors.tabBar,
      colors.border,
      colors.tabBarActive,
      colors.tabBarInactive,
      baseHeight,
      bottomPad,
      rl.isCompactHeight,
      rl.isNarrowCover,
      baseTabPadX,
      insets.left,
      insets.right,
      tabLabelFontSize,
    ]
  );

  const exploreBadgeStyle = useMemo(
    () => ({
      backgroundColor: colors.error || '#E53935',
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700' as const,
    }),
    [colors.error]
  );

  return (
    <Tab.Navigator
      screenListeners={{ tabPress: handleTabPressHaptic }}
      screenOptions={tabScreenOptions}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: tabLabels.home,
          tabBarAccessibilityLabel: tabLabels.home,
          tabBarIcon: ({ color, focused }) => (
            <ZenIcon name="sundial" color={color} strokeWidth={focused ? 2.1 : 1.75} size={tabIconSize} />
          ),
        }}
      />
      <Tab.Screen
        name="Meditation"
        component={MeditationScreen}
        options={{
          tabBarLabel: tabLabels.meditation,
          tabBarAccessibilityLabel: tabLabels.meditation,
          tabBarIcon: ({ color, focused }) => (
            <ZenIcon name="lotus" color={color} strokeWidth={focused ? 2.1 : 1.75} size={tabIconSize} />
          ),
        }}
      />
      <Tab.Screen
        name="Listening"
        component={BedtimeListeningScreen}
        options={{
          tabBarLabel: getIntlListeningTabLabel(language),
          tabBarAccessibilityLabel: getIntlListeningTabLabel(language),
          tabBarIcon: ({ color, focused }) => (
            <ZenIcon name="scroll" color={color} strokeWidth={focused ? 2.1 : 1.75} size={tabIconSize} />
          ),
        }}
      />
      <Tab.Screen
        name="Cantongqi"
        component={showMealsThirdTab ? MealsScreen : CantongqiScreen}
        options={{
          tabBarLabel: showMealsThirdTab ? tabLabels.meals : tabLabels.alchemy,
          tabBarAccessibilityLabel: showMealsThirdTab ? tabLabels.meals : tabLabels.alchemy,
          tabBarIcon: ({ color, focused }) => (
            <ZenIcon
              name={showMealsThirdTab ? 'spark' : 'flame'}
              color={color}
              strokeWidth={focused ? 2.1 : 1.75}
              size={tabIconSize}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Explore"
        component={JourneyScreen}
        options={{
          tabBarLabel: tabLabels.explore,
          tabBarAccessibilityLabel: tabLabels.explore,
          tabBarBadge: pendingFriendRequests > 0 ? (pendingFriendRequests > 99 ? '99+' : pendingFriendRequests) : undefined,
          tabBarBadgeStyle: exploreBadgeStyle,
          tabBarIcon: ({ color, focused }) => (
            <ZenIcon name="chart" color={color} strokeWidth={focused ? 2.1 : 1.75} size={tabIconSize} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: tabLabels.settings,
          tabBarAccessibilityLabel: tabLabels.settings,
          tabBarIcon: ({ color, focused }) => (
            <ZenIcon name="settings" color={color} strokeWidth={focused ? 2.1 : 1.75} size={tabIconSize} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const CustomStackHeader: React.FC<NativeStackHeaderProps> = React.memo(({
  navigation,
  route,
  options,
  back,
}) => {
  const { colors, language } = useApp();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const backLabel = getCompactTabLabels(language).back;
  const titleText =
    typeof options.headerTitle === 'string'
      ? options.headerTitle
      : options.title ?? route.name;
  const barHeight = rl.isCompactHeight ? 44 : 48;
  const canReturn = Boolean(back) || navigation.canGoBack();

  return (
    <View
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
        backgroundColor: colors.card,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
      }}
    >
      <View
        style={{
          height: barHeight,
          width: '100%',
          maxWidth: rl.isDualColumn ? rl.contentMaxWidth : undefined,
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: rl.isDualColumn ? rl.horizontalPadding : 8,
        }}
      >
        <View style={{ width: 96, alignItems: 'flex-start', justifyContent: 'center' }}>
          {canReturn && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={backLabel}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                if (navigation.canGoBack()) {
                  navigation.goBack();
                } else {
                  navigation.navigate('Main' as never);
                }
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 16 }}
              activeOpacity={0.65}
              style={{
                height: 40,
                paddingHorizontal: 8,
                justifyContent: 'center',
                alignItems: 'flex-start',
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: colors.primary }} adjustsFontSizeToFit minimumFontScale={0.82} maxFontSizeMultiplier={1.25}>
                {backLabel}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <Text
          accessibilityRole="header"
          numberOfLines={1}
          maxFontSizeMultiplier={1.25}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          style={{
            flex: 1,
            textAlign: 'center',
            fontSize: 17,
            fontWeight: '700',
            color: colors.text,
          }}
        >
          {titleText}
        </Text>

        <View style={{ width: 96 }} />
      </View>
    </View>
  );
});

const renderCustomStackHeader = (props: NativeStackHeaderProps) => <CustomStackHeader {...props} />;

export const AppNavigator = () => {
  const { t, colors, isDarkMode, language } = useApp();
  const langLower = (language || '').toLowerCase().replace(/_/g, '-');
  const isHant =
    !langLower.startsWith('zh-hans') &&
    (langLower === 'zh-hant' ||
      langLower.startsWith('zh-hant-') ||
      langLower.startsWith('zh-tw') ||
      langLower.startsWith('zh-hk') ||
      langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');

  const navigationTheme = useMemo(() => {
    const base = isDarkMode ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDarkMode,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.error || '#E53935',
      },
    };
  }, [isDarkMode, colors.primary, colors.background, colors.card, colors.text, colors.border, colors.error]);

  return (
    <NavigationContainer linking={TAB_LINKING} theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: true,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
          header: renderCustomStackHeader,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen
          name="Main"
          component={TabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Stats"
          component={StatsScreen}
          options={{ title: t.statistics }}
        />
        <Stack.Screen
          name="History"
          component={HistoryScreen}
          options={{ title: t.checkInHistory }}
        />
        <Stack.Screen
          name="Meals"
          component={MealsScreen}
          options={{ title: t.meals }}
        />
        <Stack.Screen
          name="Friends"
          component={FriendsScreen}
          options={{ title: t.friendsTitle || 'Friends' }}
        />
        <Stack.Screen
          name="FriendDetail"
          component={FriendDetailScreen}
          options={{ title: t.friendsTitle || 'Friends' }}
        />
        <Stack.Screen
          name="Leaderboard"
          component={LeaderboardScreen}
          options={{ title: isZh ? '修行排行榜' : isEs ? 'Clasificación' : tx(language, "Leaderboard") }}
        />
        <Stack.Screen
          name="Retention"
          component={RetentionScreen}
          options={{ title: isZh ? '今日修行' : tx(language, "Daily Practice") }}
        />
        <Stack.Screen
          name="TempleMapDetail"
          component={TempleMapScreen}
          options={{ title: isHant ? '聖地行腳' : isZh ? '圣地行脚' : tx(language, "Pilgrimage Map") }}
        />
        <Stack.Screen
          name="Fasting"
          component={FastingScreen}
          options={{ title: isHant ? '單次輕斷食' : isZh ? '单次轻断食' : isEs ? 'Ayuno' : tx(language, "Fasting Timer") }}
        />
        <Stack.Screen
          name="QiZheng"
          component={QiZhengScreen}
          options={{ title: isZh ? '七政流注 · 24h' : isEs ? 'Reloj Corporal 24h' : tx(language, "TCM Body Clock · 24h") }}
        />
        <Stack.Screen
          name="CantongqiDetail"
          component={CantongqiScreen}
          options={{ title: isHant ? '周易參同契' : isZh ? '周易参同契' : tx(language, "Cantongqi Alchemy") }}
        />
        <Stack.Screen
          name="BedtimeListening"
          component={BedtimeListeningScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
