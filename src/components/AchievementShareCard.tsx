import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { captureRef } from 'react-native-view-shot';
import { Paths, File } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { responsiveSize, fs, rs, vs } from '../theme/responsive';
import type { Colors } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';
import { localizeAchievementCopy } from '../utils/achievementLocale';

interface AchievementShareCardProps {
  stats: {
    currentStreak: number;
    totalCompletedDays: number;
    totalCaloriesSaved: number;
    totalMealsSkipped: number;
    longestAbstinenceStreak: number;
  };
  unlockedAchievements: string[];
  language: string;
  colors: Colors;
}

const safeNum = (v: number) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);

const SHARE_CARD_GRADIENT = ['#FF6B6B', '#FF8E53', '#FFA726'] as const;

export const AchievementShareCard: React.FC<AchievementShareCardProps> = React.memo(({
  stats,
  unlockedAchievements,
  language,
  colors,
}) => {
  const viewRef = useRef<View>(null);
  const [isSharing, setIsSharing] = useState(false);
  const mountedRef = useRef(true);
  const sharingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const getAchievementEmoji = (key: string): string => {
    const emojiMap: Record<string, string> = {
      first_day: '🌟',
      streak_3: '🔥',
      streak_7: '⚡',
      streak_14: '💫',
      streak_30: '👑',
      streak_100: '💎',
      calories_1000: '🍎',
      calories_5000: '🥗',
      calories_10000: '🥇',
      perfect_week: '🏆',
      perfect_month: '🎯',
      total_100: '🌈',
    };
    return Object.prototype.hasOwnProperty.call(emojiMap, key)
      ? emojiMap[key]
      : localizeAchievementCopy(key, language).icon;
  };

  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const safeStreak = safeNum(stats.currentStreak);
  const safeCompleted = safeNum(stats.totalCompletedDays);
  const safeMealsSkipped = safeNum(stats.totalMealsSkipped);
  const safeLongestStreak = safeNum(stats.longestAbstinenceStreak);
  const safeAchievements = Array.from(new Set(Array.isArray(unlockedAchievements) ? unlockedAchievements : []));

  const getAchievementTitle = (key: string): string => {
    const localized = localizeAchievementCopy(key, language);
    if (localized.description) {
      return localized.title;
    }
    const titles: Record<string, { zh: string; zhHant: string; en: string }> = {
      first_day: { zh: '初次打卡', zhHant: '初次打卡', en: 'First Day' },
      streak_3: { zh: '连续3天', zhHant: '連續3天', en: '3 Day Streak' },
      streak_7: { zh: '连续7天', zhHant: '連續7天', en: '7 Day Streak' },
      streak_14: { zh: '连续14天', zhHant: '連續14天', en: '14 Day Streak' },
      streak_30: { zh: '连续30天', zhHant: '連續30天', en: '30 Day Streak' },
      streak_100: { zh: '连续100天', zhHant: '連續100天', en: '100 Day Streak' },
      calories_1000: { zh: '节省1000卡', zhHant: '節省1000卡', en: '1000 kcal Saved' },
      calories_5000: { zh: '节省5000卡', zhHant: '節省5000卡', en: '5000 kcal Saved' },
      calories_10000: { zh: '节省10000卡', zhHant: '節省10000卡', en: '10000 kcal Saved' },
      perfect_week: { zh: '完美一周', zhHant: '完美一週', en: 'Perfect Week' },
      perfect_month: { zh: '完美一月', zhHant: '完美一月', en: 'Perfect Month' },
      total_100: { zh: '百日达成', zhHant: '百日達成', en: '100 Days Total' },
    };
    const title = Object.prototype.hasOwnProperty.call(titles, key) ? titles[key] : undefined;
    if (!title) return key;
    return isZh ? (isHant ? title.zhHant : title.zh) : tx(language, title.en);
  };

  const getGreeting = () => (isZh ? '我的禁食之路' : tx(language, 'My Fasting Journey'));

  const getSubtitle = () =>
    isZh ? (isHant ? '培養健康習慣，一天天堅持' : '培养健康习惯，一天天坚持') : tx(language, 'Building healthy habits, one day at a time');

  const getDownloadText = () => (isZh ? (isHant ? '下載 App：' : '下载app：') : tx(language, 'Download the app:'));

  const shareAchievement = async () => {
    if (sharingRef.current) return;
    sharingRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    setIsSharing(true);
    try {
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
      });
      if (!uri) {
        throw new Error('captureRef returned empty URI');
      }
      if (!mountedRef.current) return;

      const sourceFile = new File(uri);
      const destFile = new File(Paths.cache, 'achievement.png');
      if (destFile.exists) {
        destFile.delete();
      }
      await sourceFile.copy(destFile);
      if (!mountedRef.current) return;

      await shareAsync(destFile.uri, {
        mimeType: 'image/png',
        dialogTitle: isZh ? '分享成就' : isEs ? 'Compartir logro' : tx(language, "Share Achievement"),
      });
    } catch (error) {
      if (__DEV__) console.error('Error sharing achievement:', error);
      if (!mountedRef.current) return;
      const fallbackUrl =
        Platform.OS === 'ios'
          ? 'https://apps.apple.com/app/id6762360504'
          : 'https://guowubushi.net';
      try {
        await Share.share({
          message: isZh
            ? (isHant
                ? `我在「過午不食」已連續 ${safeStreak} 天，累計 ${safeCompleted} 天。${fallbackUrl}`
                : `我在「过午不食」已连续 ${safeStreak} 天，累计 ${safeCompleted} 天。${fallbackUrl}`)
            : `${tx(language, 'My Fasting Journey')}: ${safeStreak} (${tx(language, 'Day Streak')}) · ${safeCompleted} (${tx(language, 'Total Days')}) ${fallbackUrl}`,
        });
      } catch {
        // user cancelled share sheet
      }
    } finally {
      sharingRef.current = false;
      if (mountedRef.current) setIsSharing(false);
    }
  };

  // Render the card content (can be used for preview)
  const renderCardContent = () => (
    <View style={styles.cardContainer}>
      {/* Background gradient */}
      <LinearGradient
        colors={SHARE_CARD_GRADIENT}
        style={styles.backgroundGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      <View style={[styles.circle, styles.circle3]} />

      {/* Content */}
      <View style={styles.content}>
        {/* Header */}
        <Text style={styles.greeting}>{getGreeting()}</Text>
        <Text style={styles.subtitle}>{getSubtitle()}</Text>

        {/* Main Stats */}
        <View style={styles.mainStatsContainer}>
          <View style={styles.mainStatItem}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.mainStatValue}>{safeStreak}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.mainStatLabel}>
              {isZh ? (isHant ? '連續天數' : '连续天数') : tx(language, 'Day Streak')}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.mainStatItem}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.mainStatValue}>{safeCompleted}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.mainStatLabel}>
              {isZh ? (isHant ? '累計天數' : '累计天数') : tx(language, 'Total Days')}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.mainStatItem}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.mainStatValue}>
              {safeNum(stats.totalCaloriesSaved).toLocaleString(isHant ? 'zh-TW' : isZh ? 'zh-CN' : language)}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.mainStatLabel}>
              {isZh ? (isHant ? '節省卡路里' : '节省卡路里') : tx(language, 'kcal Saved')}
            </Text>
          </View>
        </View>

        {/* Secondary Stats */}
        <View style={styles.secondaryStats}>
          <View style={styles.secondaryStatItem}>
            <Text style={styles.secondaryStatIcon}>🍽️</Text>
            <Text style={styles.secondaryStatText}>
              {safeMealsSkipped} {isZh ? '餐' : tx(language, 'meals')}
            </Text>
          </View>
          <View style={styles.secondaryStatItem}>
            <Text style={styles.secondaryStatIcon}>🏆</Text>
            <Text style={styles.secondaryStatText}>
              {safeLongestStreak} {isZh ? (isHant ? '天最長' : '天最长') : isEs ? 'días máximo' : tx(language, "days best")}
            </Text>
          </View>
        </View>

        {/* Achievements */}
        {safeAchievements.length > 0 && (
          <View style={styles.achievementsContainer}>
            <Text style={styles.achievementsTitle}>
              {isZh
                ? (isHant ? `已解鎖 ${safeAchievements.length} 個成就` : `已解锁 ${safeAchievements.length} 个成就`)
                : isEs
                ? `${safeAchievements.length} logros`
                : txf(language, "{0} Achievements Unlocked", safeAchievements.length)}
            </Text>
            <View style={styles.achievementsGrid}>
              {safeAchievements.slice(0, 6).map((key) => (
                <View key={key} style={styles.achievementBadge}>
                  <Text style={styles.achievementEmoji}>{getAchievementEmoji(key)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* App Link */}
        <View style={styles.footer}>
          <View style={styles.footerLine} />
          <Text style={styles.footerText}>{getDownloadText()}</Text>
          <Text style={styles.footerLink}>
            {Platform.OS === 'ios' ? 'apps.apple.com/app/id6762360504' : 'guowubushi.net'}
          </Text>
          <Text style={styles.footerBrand}>
            {isZh ? (isHant ? '「過午不食」東方節律輕斷食' : '「过午不食」东方节律轻断食') : tx(language, "NoonFast · Circadian Zen Fasting")}
          </Text>
        </View>
      </View>
    </View>
  );

  const shareLabel =
    isZh
      ? '📤 分享成就'
      : isEs
      ? '📤 Compartir'
      : tx(language, 'Share Achievement');

  return (
    <>
      {/* Hidden view for capture */}
      <View ref={viewRef} collapsable={false} style={styles.hiddenCard}>
        {renderCardContent()}
      </View>

      {/* Preview/Share button */}
      <View style={styles.previewContainer}>
        {renderCardContent()}
      </View>

      {/* Share button */}
      <View style={styles.shareButtonContainer}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={shareLabel}
          accessibilityState={{ disabled: isSharing, busy: isSharing }}
          disabled={isSharing}
          style={[
            styles.shareButtonPill,
            isSharing ? { opacity: 0.65 } : undefined,
          ]}
          onPress={shareAchievement}
          activeOpacity={0.8}
        >
          {isSharing ? (
            <ActivityIndicator size="small" color="#FF6B6B" />
          ) : null}
          <Text style={styles.shareButton}>
            {isZh
              ? '📤 分享成就'
              : isEs
              ? '📤 Compartir'
              : tx(language, '📤 Share Achievement')}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  // Hidden card for capture (fixed size for consistency)
  hiddenCard: {
    position: 'absolute',
    left: -1000,
    width: 375,
    height: 600,
  },
  cardContainer: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  circle: {
    position: 'absolute',
    borderRadius: 1000,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  circle1: {
    width: 200,
    height: 200,
    top: -50,
    right: -50,
  },
  circle2: {
    width: 150,
    height: 150,
    bottom: 100,
    left: -30,
  },
  circle3: {
    width: 100,
    height: 100,
    bottom: -30,
    right: 50,
  },
  content: {
    flex: 1,
    padding: 30,
    alignItems: 'center',
  },
  greeting: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 40,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 30,
    textAlign: 'center',
  },
  mainStatsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    width: '100%',
    justifyContent: 'space-around',
  },
  mainStatItem: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  mainStatValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    fontVariant: ['tabular-nums'],
  },
  mainStatLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  secondaryStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 20,
  },
  secondaryStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  secondaryStatIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  secondaryStatText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  achievementsContainer: {
    width: '100%',
    marginTop: 10,
  },
  achievementsTitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 12,
    textAlign: 'center',
    fontWeight: '600',
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  achievementBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  achievementEmoji: {
    fontSize: 20,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    alignItems: 'center',
  },
  footerLine: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    width: '100%',
    marginBottom: 12,
  },
  footerText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  footerLink: {
    fontSize: 12,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  footerBrand: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  // Preview styles (for visible card)
  previewContainer: {
    width: '100%',
    aspectRatio: 375 / 600,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
  },
  shareButtonContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  shareButtonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  shareButton: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
});
