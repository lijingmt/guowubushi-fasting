import React, { useCallback, useMemo } from 'react';
import { Alert, RefreshControl, Share, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import type { DailyTask } from '../types';
import { fs, responsiveSize, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import { tx, txf } from '../i18n/uiPhrasebook';

interface Props {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Retention'>;
}

const RETENTION_HERO_GRADIENT = ['#173A33', '#2E7D5B', '#F0C24B'] as const;

export const RetentionScreen: React.FC<Props> = React.memo(({ navigation }) => {
  const rl = useResponsiveLayout();
  const {
    colors,
    language,
    stats,
    dailyTasks,
    dailyRating,
    growthProfile,
    weeklySummary,
    milestoneRewards,
    retentionState,
    claimDailyReward,
    useStreakRepairCard,
    claimMilestoneReward,
    recordShareAction,
    refreshStats,
  } = useApp();
  const insets = useSafeAreaInsets();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const zh = isHant || langLower === 'zh' || langLower.startsWith('zh-');

  const text = useMemo(
    () => ({
      title: zh ? '今日修行' : tx(language, 'Daily Practice'),
      subtitle: isHant ? '把大目標拆成能每天完成的小動作' : zh ? '把大目标拆成能每天完成的小动作' : tx(language, 'Small actions that compound daily'),
      level: isHant ? '等級' : zh ? '等级' : tx(language, 'Level'),
      available: zh ? '可用修行力' : tx(language, 'Available energy'),
      repairCards: isHant ? '補簽卡' : zh ? '补签卡' : tx(language, 'Repair cards'),
      todayStars: isHant ? '今日星級' : zh ? '今日星级' : tx(language, 'Today stars'),
      claim: isHant ? '領取獎勵' : zh ? '领取奖励' : tx(language, 'Claim reward'),
      claimed: isHant ? '已領' : zh ? '已领' : tx(language, 'Claimed'),
      tasks: isHant ? '今日任務' : zh ? '今日任务' : tx(language, 'Daily tasks'),
      repairTitle: isHant ? '連續保護' : zh ? '连续保护' : tx(language, 'Streak protection'),
      repairDesc: isHant
        ? '漏掉昨天時，可以消耗 1 張補簽卡恢復連續記錄。只支持補昨天，保證記錄真實。'
        : zh
        ? '漏掉昨天时，可以消耗 1 张补签卡恢复连续记录。只支持补昨天，保证记录真实。'
        : tx(language, 'Use one card to repair yesterday only.'),
      repairAction: isHant ? '使用補簽卡' : zh ? '使用补签卡' : tx(language, 'Use card'),
      milestones: isHant ? '里程碑獎勵' : zh ? '里程碑奖励' : tx(language, 'Milestone rewards'),
      weekly: isHant ? '本週總結' : zh ? '本周总结' : tx(language, 'Weekly summary'),
      shareWeekly: isHant ? '分享週總結' : zh ? '分享周总结' : tx(language, 'Share weekly summary'),
      badges: isHant ? '成長徽章' : zh ? '成长徽章' : tx(language, 'Growth badges'),
    }),
    [isHant, zh, language]
  );

  const claimedStarsToday =
    retentionState.claimedDailyRewards &&
    Object.prototype.hasOwnProperty.call(retentionState.claimedDailyRewards, dailyRating.date)
      ? retentionState.claimedDailyRewards[dailyRating.date] || 0
      : 0;
  const claimedToday = claimedStarsToday >= dailyRating.stars && dailyRating.stars > 0;
  const pendingTasks = useMemo(() => dailyTasks.filter((task) => !task.completed), [dailyTasks]);
  const [refreshing, setRefreshing] = React.useState(false);
  const busyRef = React.useRef(false);
  const refreshingRef = React.useRef(false);
  const isMountedRef = React.useRef(true);

  React.useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleRefresh = useCallback(async () => {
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
  }, [refreshStats]);

  const clampPct = (ratio: number) =>
    Number.isFinite(ratio) ? Math.max(0, Math.min(100, Math.round(ratio * 100))) : 0;

  const handleClaimDaily = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const result = await claimDailyReward();
      if (isMountedRef.current) {
        Alert.alert(result.claimed ? (isHant ? '領取成功' : zh ? '领取成功' : tx(language, 'Claimed')) : (zh ? '提示' : tx(language, 'Notice')), result.message);
      }
    } catch {
      /* ignore transient errors */
    } finally {
      busyRef.current = false;
    }
  }, [claimDailyReward, isHant, zh, language]);

  const handleRepair = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const result = await useStreakRepairCard();
      if (isMountedRef.current) {
        Alert.alert(result.success ? (isHant ? '已恢復' : zh ? '已恢复' : tx(language, 'Repaired')) : (isHant ? '無法補簽' : zh ? '无法补签' : tx(language, 'Cannot repair')), result.message);
      }
    } catch {
      /* ignore transient errors */
    } finally {
      busyRef.current = false;
    }
  }, [useStreakRepairCard, isHant, zh, language]);

  const handleMilestone = async (milestoneId: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const result = await claimMilestoneReward(milestoneId);
      if (isMountedRef.current) {
        Alert.alert(result.success ? (isHant ? '領取成功' : zh ? '领取成功' : tx(language, 'Claimed')) : (zh ? '提示' : tx(language, 'Notice')), result.message);
      }
    } catch {
      /* ignore transient errors */
    } finally {
      busyRef.current = false;
    }
  };

  const handleTaskAction = async (task: DailyTask) => {
    if (task.target === 'Share') {
      if (busyRef.current) return;
      busyRef.current = true;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      try {
        const res = await Share.share({
          message: isHant
            ? `我今天過午不食修行拿到${dailyRating.stars}星，連續${stats.currentStreak}天。`
            : zh
            ? `我今天过午不食修行拿到${dailyRating.stars}星，连续${stats.currentStreak}天。`
            : txf(language, 'I earned {0} stars today and kept a {1}-day fasting streak.', dailyRating.stars, stats.currentStreak),
        });
        if (res.action !== Share.dismissedAction) {
          await recordShareAction('daily').catch(() => {});
        }
      } catch {
        // user dismissed share sheet
      } finally {
        busyRef.current = false;
      }
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (task.target === 'Meditation') {
      navigation.navigate('Main', { screen: 'Meditation' });
      return;
    }
    if (task.target === 'Home') {
      navigation.navigate('Main', { screen: 'Home' });
      return;
    }
    if (task.target === 'Meals') {
      navigation.navigate('Meals');
      return;
    }
    if (task.target === 'Fasting') {
      navigation.navigate('Fasting');
      return;
    }
    navigation.navigate('Friends');
  };

  const handleShareWeekly = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const message = isHant
      ? `本週過午不食${weeklySummary.checkInDays}/7天，滿星${weeklySummary.perfectDays}天，修行${weeklySummary.meditationMinutes}分鐘，飲水達標${weeklySummary.waterGoalDays}天。`
      : zh
      ? `本周过午不食${weeklySummary.checkInDays}/7天，满星${weeklySummary.perfectDays}天，修行${weeklySummary.meditationMinutes}分钟，饮水达标${weeklySummary.waterGoalDays}天。`
      : txf(
          language,
          'This week: {0}/7 fasting days, {1} perfect days, {2} mindful minutes, {3} hydration days.',
          weeklySummary.checkInDays,
          weeklySummary.perfectDays,
          weeklySummary.meditationMinutes,
          weeklySummary.waterGoalDays
        );
    try {
      const res = await Share.share({ message });
      if (res.action !== Share.dismissedAction) {
        await recordShareAction('weekly').catch(() => {});
      }
    } catch {
      // user dismissed share sheet
    } finally {
      busyRef.current = false;
    }
  };

  const renderStars = (stars: number) => {
    const safeStars = Number.isFinite(stars) ? Math.max(0, Math.min(5, Math.round(stars))) : 0;
    return (
      <View style={styles.starsRow}>
        {Array.from({ length: 5 }).map((_, index) => (
          <Text key={index} style={[styles.star, { color: index < safeStars ? '#F5B942' : colors.textTertiary }]}>★</Text>
        ))}
      </View>
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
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
          paddingTop: vs(14),
          paddingBottom: insets.bottom + vs(36),
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
          maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
        },
      ]}
    >
      <LinearGradient
        colors={RETENTION_HERO_GRADIENT}
        style={styles.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.heroEyebrow}>{text.title}</Text>
        <Text accessibilityRole="header" style={styles.heroTitle}>{growthProfile.title}</Text>
        <Text style={styles.heroSubtitle}>{text.subtitle}</Text>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{growthProfile.level}</Text>
            <Text style={styles.heroStatLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{text.level}</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{growthProfile.availableEnergy}</Text>
            <Text style={styles.heroStatLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{text.available}</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{retentionState.repairCards}</Text>
            <Text style={styles.heroStatLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{text.repairCards}</Text>
          </View>
        </View>

        <View style={styles.heroProgressTrack}>
          <View style={[styles.heroProgressFill, { width: `${clampPct(growthProfile.progressToNextLevel)}%` }]} />
        </View>
        <Text style={styles.heroProgressText}>
          {growthProfile.lifetimeEnergy}/{growthProfile.nextLevelEnergy}
        </Text>
      </LinearGradient>

      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={[styles.flexOne, { paddingRight: rs(8) }]}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{text.todayStars}</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              {isHant
                ? `${dailyRating.completedCount}/${dailyRating.taskCount}項完成，${pendingTasks.length}項待辦`
                : zh
                ? `${dailyRating.completedCount}/${dailyRating.taskCount}项完成，${pendingTasks.length}项待办`
                : txf(language, '{0}/{1} done, {2} pending', dailyRating.completedCount, dailyRating.taskCount, pendingTasks.length)}
            </Text>
          </View>
          {renderStars(dailyRating.stars)}
        </View>
        <View style={[styles.progressTrack, { backgroundColor: colors.divider }]}>
          <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${clampPct(dailyRating.progress)}%` }]} />
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={claimedToday ? text.claimed : text.claim}
          accessibilityState={{ disabled: claimedToday }}
          style={[styles.primaryButton, { backgroundColor: claimedToday ? colors.textTertiary : colors.primary }]}
          onPress={handleClaimDaily}
          disabled={claimedToday}
        >
          <Text
            style={styles.primaryButtonText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            {claimedToday ? text.claimed : text.claim}
          </Text>
        </TouchableOpacity>
      </Card>

      <View
        style={
          rl.isDualColumn
            ? { flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }
            : undefined
        }
      >
        <View style={rl.isDualColumn ? { flex: 1, minWidth: 0 } : undefined}>
          <Text style={[styles.blockTitle, { color: colors.text }]}>{text.tasks}</Text>
          {dailyTasks.map((task) => {
            const pct = task.goal > 0 ? Math.min(task.progress / task.goal, 1) : 0;
            return (
              <Card key={task.id} style={styles.taskCard} variant="compact">
                <View style={styles.taskTop}>
                  <Text style={styles.taskIcon}>{task.completed ? '✅' : task.icon}</Text>
                  <View style={styles.taskBody}>
                    <Text style={[styles.taskTitle, { color: colors.text }]}>{task.title}</Text>
                    <Text style={[styles.taskDesc, { color: colors.textSecondary }]}>{task.description}</Text>
                  </View>
                  <Text style={[styles.rewardText, { color: colors.primary }]} numberOfLines={1}>
                    {task.rewardText}
                  </Text>
                </View>
                <View style={[styles.taskProgressTrack, { backgroundColor: colors.divider }]}>
                  <View style={[styles.taskProgressFill, { backgroundColor: task.completed ? colors.success : colors.primary, width: `${clampPct(pct)}%` }]} />
                </View>
                {!task.completed && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={task.actionLabel}
                    style={[styles.taskButton, { borderColor: colors.primary }]}
                    onPress={() => handleTaskAction(task)}
                  >
                    <Text style={[styles.taskButtonText, { color: colors.primary }]}>{task.actionLabel}</Text>
                  </TouchableOpacity>
                )}
              </Card>
            );
          })}
        </View>

        <View style={rl.isDualColumn ? { flex: 1, minWidth: 0 } : undefined}>
          <Card style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.flexOne}>
                <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{text.repairTitle}</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>{text.repairDesc}</Text>
              </View>
              <Text style={[styles.cardCount, { color: colors.primary }]}>{retentionState.repairCards}</Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={text.repairAction}
              style={[styles.outlineButton, { borderColor: colors.warning }]}
              onPress={handleRepair}
            >
              <Text
                style={[styles.outlineButtonText, { color: colors.warning }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {text.repairAction}
              </Text>
            </TouchableOpacity>
          </Card>

          <Text style={[styles.blockTitle, { color: colors.text }]}>{text.milestones}</Text>
          {milestoneRewards.map((milestone) => (
            <Card key={milestone.id} style={styles.milestoneCard} variant="compact">
              <View style={styles.taskTop}>
                <Text style={styles.taskIcon}>{milestone.icon}</Text>
                <View style={styles.taskBody}>
                  <Text style={[styles.taskTitle, { color: colors.text }]}>{milestone.title}</Text>
                  <Text style={[styles.taskDesc, { color: colors.textSecondary }]}>{milestone.description}</Text>
                  <Text style={[styles.milestoneProgress, { color: colors.textSecondary }]}>
                    {milestone.progress}/{milestone.goal}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`${milestone.title} ${milestone.claimed ? text.claimed : text.claim}`}
                  accessibilityState={{ disabled: !milestone.reached || milestone.claimed }}
                  style={[
                    styles.smallButton,
                    { backgroundColor: milestone.reached && !milestone.claimed ? colors.primary : colors.divider },
                  ]}
                  onPress={() => handleMilestone(milestone.id)}
                  disabled={!milestone.reached || milestone.claimed}
                >
                  <Text style={[styles.smallButtonText, { color: milestone.reached && !milestone.claimed ? '#fff' : colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                    {milestone.claimed ? text.claimed : text.claim}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))}

          <Card style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.flexOne, { paddingRight: rs(8) }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{text.weekly}</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                  {weeklySummary.startDate} - {weeklySummary.endDate}
                </Text>
              </View>
              <Text style={[styles.weekScore, { color: colors.primary }]}>{weeklySummary.completionRate}%</Text>
            </View>
            <View style={styles.summaryGrid}>
              <SummaryItem label={isHant ? '過午' : zh ? '过午' : tx(language, 'Fasting')} value={`${weeklySummary.checkInDays}/7`} color={colors.primary} labelColor={colors.textSecondary} />
              <SummaryItem label={isHant ? '滿星' : zh ? '满星' : tx(language, 'Perfect')} value={`${weeklySummary.perfectDays}`} color="#F5B942" labelColor={colors.textSecondary} />
              <SummaryItem label={zh ? '修行' : tx(language, 'Practice')} value={formatMeditationDurationParts(weeklySummary.meditationMinutes, language).compact} color={colors.success} labelColor={colors.textSecondary} />
              <SummaryItem label={isHant ? '飲水' : zh ? '饮水' : tx(language, 'Water')} value={`${weeklySummary.waterGoalDays}/7`} color={colors.info} labelColor={colors.textSecondary} />
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={text.shareWeekly}
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={handleShareWeekly}
            >
              <Text style={styles.primaryButtonText}>{text.shareWeekly}</Text>
            </TouchableOpacity>
          </Card>
        </View>
      </View>

      <Text style={[styles.blockTitle, { color: colors.text }]}>{text.badges}</Text>
      <View style={styles.badgeGrid}>
        {growthProfile.badges.map((badge) => (
          <Card key={badge.id} style={[badge.unlocked ? styles.badgeCard : styles.badgeCardLocked, rl.isDualColumn && { width: '23.4%' }]} variant="compact">
            <Text style={styles.badgeIcon}>{badge.unlocked ? badge.icon : '🔒'}</Text>
            <Text style={[styles.badgeTitle, { color: colors.text }]}>{badge.title}</Text>
            <Text style={[styles.badgeDesc, { color: colors.textSecondary }]}>{badge.progress}/{badge.goal}</Text>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
});

const SummaryItem = React.memo(
  ({ label, value, color, labelColor }: { label: string; value: string; color: string; labelColor: string }) => (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryValue, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>{value}</Text>
      <Text style={[styles.summaryLabel, { color: labelColor }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>{label}</Text>
    </View>
  )
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    width: '100%',
  },
  hero: {
    borderRadius: responsiveSize.borderRadius.xl,
    padding: rs(20),
    overflow: 'hidden',
    marginBottom: vs(16),
  },
  heroEyebrow: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: fs(13),
    fontWeight: '700',
  },
  heroTitle: {
    color: '#fff',
    fontSize: fs(34),
    lineHeight: fs(42),
    fontWeight: '900',
    marginTop: vs(4),
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: fs(14),
    lineHeight: fs(20),
    marginTop: vs(4),
  },
  heroStats: {
    flexDirection: 'row',
    gap: rs(8),
    marginTop: vs(18),
  },
  heroStat: {
    flex: 1,
    minHeight: vs(72),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: rs(4),
    paddingVertical: vs(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatValue: {
    color: '#fff',
    fontSize: fs(22),
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  heroStatLabel: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: fs(11),
    marginTop: vs(4),
    textAlign: 'center',
  },
  heroProgressTrack: {
    height: vs(8),
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderRadius: rs(999),
    marginTop: vs(16),
    overflow: 'hidden',
  },
  heroProgressFill: {
    height: '100%',
    backgroundColor: '#FFF2A8',
    borderRadius: rs(999),
  },
  heroProgressText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: fs(11),
    marginTop: vs(6),
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  section: {
    marginBottom: vs(14),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(12),
  },
  sectionTitle: {
    fontSize: fs(18),
    fontWeight: '800',
  },
  sectionSubtitle: {
    fontSize: fs(12),
    lineHeight: fs(18),
    marginTop: vs(4),
  },
  starsRow: {
    flexDirection: 'row',
  },
  star: {
    fontSize: fs(19),
    marginLeft: rs(1),
  },
  progressTrack: {
    height: vs(9),
    borderRadius: rs(999),
    overflow: 'hidden',
    marginTop: vs(14),
  },
  progressFill: {
    height: '100%',
    borderRadius: rs(999),
  },
  primaryButton: {
    marginTop: vs(14),
    borderRadius: rs(10),
    paddingVertical: vs(12),
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: fs(15),
    fontWeight: '800',
  },
  blockTitle: {
    fontSize: fs(18),
    fontWeight: '900',
    marginBottom: vs(10),
    marginTop: vs(4),
  },
  taskCard: {
    marginBottom: vs(10),
  },
  milestoneCard: {
    marginBottom: vs(10),
  },
  taskTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
  },
  taskIcon: {
    width: rs(34),
    fontSize: fs(24),
    textAlign: 'center',
  },
  taskBody: {
    flex: 1,
    minWidth: 0,
  },
  taskTitle: {
    fontSize: fs(15),
    fontWeight: '800',
  },
  taskDesc: {
    fontSize: fs(12),
    lineHeight: fs(17),
    marginTop: vs(3),
  },
  rewardText: {
    flexShrink: 0,
    fontSize: fs(11),
    fontWeight: '800',
  },
  taskProgressTrack: {
    height: vs(6),
    borderRadius: rs(999),
    overflow: 'hidden',
    marginTop: vs(10),
  },
  taskProgressFill: {
    height: '100%',
    borderRadius: rs(999),
  },
  taskButton: {
    alignSelf: 'flex-end',
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(12),
    paddingVertical: vs(7),
    marginTop: vs(10),
  },
  taskButtonText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
  },
  cardCount: {
    flexShrink: 0,
    fontSize: fs(34),
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  outlineButton: {
    marginTop: vs(14),
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(12),
    paddingHorizontal: rs(10),
    alignItems: 'center',
  },
  outlineButtonText: {
    fontSize: fs(15),
    fontWeight: '800',
  },
  milestoneProgress: {
    fontSize: fs(11),
    marginTop: vs(4),
    fontVariant: ['tabular-nums'],
  },
  smallButton: {
    flexShrink: 0,
    maxWidth: rs(116),
    borderRadius: rs(8),
    paddingHorizontal: rs(12),
    paddingVertical: vs(8),
  },
  smallButtonText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  weekScore: {
    flexShrink: 0,
    fontSize: fs(26),
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
    marginTop: vs(14),
  },
  summaryItem: {
    width: '48%',
    minHeight: vs(72),
    borderRadius: rs(12),
    backgroundColor: 'rgba(128,128,128,0.09)',
    paddingHorizontal: rs(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: fs(21),
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    fontSize: fs(11),
    color: '#777',
    marginTop: vs(3),
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(10),
  },
  badgeCard: {
    width: '47.8%',
    minHeight: vs(112),
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCardLocked: {
    width: '47.8%',
    minHeight: vs(112),
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.62,
  },
  badgeIcon: {
    fontSize: fs(28),
    marginBottom: vs(6),
  },
  badgeTitle: {
    fontSize: fs(14),
    fontWeight: '800',
    textAlign: 'center',
  },
  badgeDesc: {
    fontSize: fs(12),
    marginTop: vs(4),
    fontVariant: ['tabular-nums'],
  },
});
