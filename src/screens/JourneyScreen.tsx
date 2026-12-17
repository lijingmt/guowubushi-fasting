import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { useSocial } from '../context/SocialContext';
import { TempleMapScreen } from './TempleMapScreen';
import { LeaderboardScreen } from './LeaderboardScreen';
import { FriendsScreen } from './FriendsScreen';
import { fs, rs, vs, useResponsiveLayout } from '../theme/responsive';
import { tx } from '../i18n/uiPhrasebook';

type JourneyTab = 'pilgrimage' | 'leaderboard' | 'buddies';

const JourneyBuddiesTabButton = React.memo(
  ({
    label,
    active,
    primaryColor,
    inactiveTextColor,
    onSelect,
  }: {
    label: string;
    active: boolean;
    primaryColor: string;
    inactiveTextColor: string;
    onSelect: (tabId: JourneyTab) => void;
  }) => {
    const { friendRequests } = useSocial();
    const badgeCount = friendRequests.length;
    const labelText = badgeCount > 0 ? `${label} (${badgeCount})` : label;
    return (
      <TouchableOpacity
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={labelText}
        style={[
          styles.segmentButton,
          active && { backgroundColor: primaryColor },
        ]}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          onSelect('buddies');
        }}
        activeOpacity={0.8}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          maxFontSizeMultiplier={1.25}
          style={[
            styles.segmentText,
            { color: active ? '#FFFFFF' : inactiveTextColor },
          ]}
        >
          {labelText}
        </Text>
      </TouchableOpacity>
    );
  }
);

export const JourneyScreen: React.FC = React.memo(() => {
  const { colors, language } = useApp();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const [activeTab, setActiveTab] = useState<JourneyTab>('pilgrimage');
  const [visitedTabs, setVisitedTabs] = useState<Record<JourneyTab, boolean>>({
    pilgrimage: true,
    leaderboard: false,
    buddies: false,
  });
  const handleSelectTab = useCallback((tabId: JourneyTab) => {
    setActiveTab(tabId);
    setVisitedTabs((prev) =>
      Object.prototype.hasOwnProperty.call(prev, tabId) && prev[tabId]
        ? prev
        : { ...prev, [tabId]: true }
    );
  }, []);
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');

  const tabs: { id: JourneyTab; label: string }[] = useMemo(
    () => [
      {
        id: 'pilgrimage',
        label: isHant ? '雲行腳' : isZh ? '云行脚' : isEs ? 'Ruta' : tx(language, "Pilgrimage"),
      },
      {
        id: 'leaderboard',
        label: isZh ? '排行榜' : isEs ? 'Ranking' : tx(language, "Ranking"),
      },
      {
        id: 'buddies',
        label: isHant ? '結伴搭子' : isZh ? '结伴搭子' : isEs ? 'Compañeros' : tx(language, "Buddies"),
      },
    ],
    [isHant, isZh, isEs, language]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.segmentWrapper,
          {
            paddingTop: Math.max(insets.top + (rl.isCompactHeight ? 4 : vs(8)), rl.isCompactHeight ? 10 : vs(18)),
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
            backgroundColor: colors.background,
            borderBottomColor: colors.divider,
          },
        ]}
      >
        <View
          accessibilityRole="tablist"
          style={[
            styles.segmentBar,
            {
              backgroundColor: colors.backgroundSecondary,
              borderColor: colors.border,
              maxWidth: (rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth) - rl.horizontalPadding * 2,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            if (tab.id === 'buddies') {
              return (
                <JourneyBuddiesTabButton
                  key={tab.id}
                  label={tab.label}
                  active={active}
                  primaryColor={colors.primary}
                  inactiveTextColor={colors.textSecondary}
                  onSelect={handleSelectTab}
                />
              );
            }
            return (
              <TouchableOpacity
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tab.label}
                style={[
                  styles.segmentButton,
                  active && { backgroundColor: colors.primary },
                ]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  handleSelectTab(tab.id);
                }}
                activeOpacity={0.8}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  maxFontSizeMultiplier={1.25}
                  style={[
                    styles.segmentText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.content}>
        {visitedTabs.pilgrimage && (
          <View style={[styles.tabPane, activeTab !== 'pilgrimage' && styles.tabPaneHidden]}>
            <TempleMapScreen embedded />
          </View>
        )}
        {visitedTabs.leaderboard && (
          <View style={[styles.tabPane, activeTab !== 'leaderboard' && styles.tabPaneHidden]}>
            <LeaderboardScreen embedded />
          </View>
        )}
        {visitedTabs.buddies && (
          <View style={[styles.tabPane, activeTab !== 'buddies' && styles.tabPaneHidden]}>
            <FriendsScreen embedded />
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
  },
  tabPaneHidden: {
    display: 'none',
  },
  segmentWrapper: {
    paddingHorizontal: rs(16),
    paddingBottom: vs(10),
    borderBottomWidth: 1,
  },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: rs(14),
    padding: rs(4),
    borderWidth: 1,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: vs(8),
    borderRadius: rs(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: fs(13),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  content: {
    flex: 1,
  },
});
