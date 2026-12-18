import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import { ActivityIndicator, View, Text, StyleSheet, ScrollView, Pressable, TouchableOpacity, Modal, Platform, Share, RefreshControl } from 'react-native';
import { useApp } from '../context/AppContext';
import { FastingTimerCard } from '../components/FastingTimerCard';
import { HungerRescueModal } from '../components/HungerRescueModal';
import { SeasonalNutritionCard } from '../components/SeasonalNutritionCard';
import { Card } from '../components/Card';
import { StatCard } from '../components/StatCard';
import { useResponsiveLayout } from '../theme/responsive';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import { LinearGradient } from 'expo-linear-gradient';
import { captureRef } from 'react-native-view-shot';
import QRCode from 'react-native-qrcode-svg';
import { shareAsync, isAvailableAsync } from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tx, txf } from '../i18n/uiPhrasebook';

const safeNonNegInt = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0;

const FASTING_STAT_COLORS = {
  sessions: ['#FF6B6B', '#FF8E53'] as const,
  totalTime: ['#4CAF50', '#8BC34A'] as const,
  streak: ['#FFA726', '#FB8C00'] as const,
  longestStreak: ['#AB47BC', '#9C27B0'] as const,
  calories: ['#C68B33', '#9F6D22'] as const,
  weightLoss: ['#265947', '#3D7B65'] as const,
};
const FASTING_SHARE_GRADIENT = ['#9C27B0', '#AB47BC', '#BA68C8'] as const;

export const FastingScreen: React.FC = React.memo(() => {
  const { colors, language, settings, stats, refreshStats } = useApp();
  const insets = useSafeAreaInsets();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const useLb = settings.weightUnit === 'lb';
  const safeSessions = safeNonNegInt(stats.totalSingleFastingSessions);
  const safeTotalMinutes = safeNonNegInt(stats.totalSingleFastingMinutes);
  const safeStreak = safeNonNegInt(stats.currentSingleFastingStreak);
  const safeLongestStreak = safeNonNegInt(stats.longestSingleFastingStreak);
  const safeCaloriesSaved = safeNonNegInt(stats.fastingCaloriesSaved);
  const safeWeightLossKg = Number.isFinite(stats.fastingEstimatedWeightLoss)
    ? Math.max(0, stats.fastingEstimatedWeightLoss)
    : 0;
  const displayedWeightLoss = useLb
    ? Number((safeWeightLossKg * 2.20462).toFixed(2))
    : Number(safeWeightLossKg.toFixed(2));
  const shareStoreHost =
    Platform.OS === 'ios' ? 'apps.apple.com/app/id6762360504' : 'guowubushi.net';
  const shareStoreUrl = `https://${shareStoreHost}`;
  const rl = useResponsiveLayout();
  const shareCardRef = useRef<View>(null);
  const sharingRef = useRef(false);
  const refreshingRef = useRef(false);
  const isMountedRef = useRef(true);
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showSharePreview, setShowSharePreview] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (shareTimerRef.current) {
        clearTimeout(shareTimerRef.current);
        shareTimerRef.current = null;
      }
    };
  }, []);

  const handleCloseHungerRescue = useCallback(() => {
    setShowHungerRescue(false);
  }, []);

  const handleRefresh = async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    void Haptics.selectionAsync().catch(() => {});
    try {
      await refreshStats();
    } catch {
      /* ignore transient refresh errors */
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  };
  const [showShareCardModal, setShowShareCardModal] = useState(false);
  const [showHungerRescue, setShowHungerRescue] = useState(false);

  const getScreenTitle = () => (isHant ? '單次禁食' : isZh ? '单次禁食' : tx(language, 'Single Fasting'));
  const getTimesLabel = () => (isZh ? '次' : tx(language, 'times'));
  const getStatsTitle = () => (isHant ? '你的統計' : isZh ? '你的统计' : tx(language, 'Your Stats'));
  const getTotalSessionsLabel = () => (isHant ? '總次數' : isZh ? '总次数' : tx(language, 'Total Sessions'));
  const getTotalTimeLabel = () => (isHant ? '總時長' : isZh ? '总时长' : tx(language, 'Total Time'));
  const getStreakLabel = () => (isHant ? '連續天數' : isZh ? '连续天数' : tx(language, 'Day Streak'));
  const getMinutesLabel = () => (isHant ? '分鐘' : isZh ? '分钟' : tx(language, 'minutes'));
  const getDaysLabel = () => (isZh ? '天' : tx(language, 'days'));
  const getCaloriesSavedLabel = () => (isHant ? '節省卡路里' : isZh ? '节省卡路里' : tx(language, 'Calories Saved'));
  const getWeightLossLabel = () => (isHant ? '預計減重' : isZh ? '预计减重' : tx(language, 'Est. Weight Loss'));
  const getWeightUnitLabel = () => (useLb ? 'lb' : isZh ? '公斤' : 'kg');
  const shareWeightLossLabel = useLb
    ? isHant
      ? '減重磅'
      : isZh
      ? '减重磅'
      : tx(language, 'lb Loss')
    : isHant
    ? '減重公斤'
    : isZh
    ? '减重公斤'
    : tx(language, 'kg Loss');

  const formatMinutes = (minutes: number): string => {
    const mins = Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0;
    if (mins >= 60) {
      return formatMeditationDurationParts(mins, language).compact;
    }
    return `${mins}`;
  };

  const handleShare = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    // Web platform: show preview modal
    if (Platform.OS === 'web') {
      setShowSharePreview(true);
      return;
    }

    // Native platforms: show share card modal
    setShowShareCardModal(true);
  };

  const handleNativeShare = async () => {
    if (sharingRef.current) return;
    sharingRef.current = true;
    setSharing(true);
    const fallbackMessage = isHant
      ? `我已經完成${safeSessions}次禁食，累計${safeTotalMinutes}分鐘！`
      : isZh
      ? `我已经完成${safeSessions}次禁食，累计${safeTotalMinutes}分钟！`
      : txf(language, "I've completed {0} fasting sessions, {1} minutes total!", safeSessions, safeTotalMinutes);
    try {
      // Small delay to ensure card is fully rendered
      await new Promise<void>((resolve) => {
        if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
        shareTimerRef.current = setTimeout(() => {
          shareTimerRef.current = null;
          resolve();
        }, 300);
      });
      if (!isMountedRef.current) return;

      const uri = await captureRef(shareCardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (uri) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      if (!isMountedRef.current) return;

      const sharingAvailable = uri ? await isAvailableAsync() : false;
      if (!isMountedRef.current) return;
      if (uri && sharingAvailable) {
        await shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: isZh ? '分享禁食成就' : isEs ? 'Compartir logro de ayuno' : tx(language, "Share Fasting Achievement"),
        });
      } else {
        await Share.share({ message: fallbackMessage });
      }
      if (isMountedRef.current) {
        setShowShareCardModal(false);
      }
    } catch {
      if (!isMountedRef.current) return;
      try {
        await Share.share({ message: fallbackMessage });
      } catch {
        // user dismissed share sheet
      }
      if (isMountedRef.current) {
        setShowShareCardModal(false);
      }
    } finally {
      sharingRef.current = false;
      if (isMountedRef.current) {
        setSharing(false);
      }
    }
  };

  const handleDownloadImage = async () => {
    // For web: use html2canvas to capture and share/download
    const element = document.getElementById('fasting-share-card-preview');
    if (element) {
      try {
        const { default: html2canvas } = await import('html2canvas');
        const canvas = await html2canvas(element, {
          backgroundColor: null,
          scale: 2,
          useCORS: true,
        });

        // Convert canvas to blob
        canvas.toBlob(async (blob) => {
          if (blob) {
            // Try Web Share API first (mobile devices)
            if (navigator.share && navigator.canShare) {
              const file = new File([blob], isHant ? '過午不食-禁食成就.png' : isZh ? '过午不食-禁食成就.png' : tx(language, "noonfast-fasting-journey.png"), { type: 'image/png' });
              const shareData = {
                title: isHant ? '過午不食 - 禁食成就' : isZh ? '过午不食 - 禁食成就' : tx(language, "Fasting Achievement"),
                text: isHant
                  ? `我已經完成${safeSessions}次禁食，累計${safeTotalMinutes}分鐘！`
                  : isZh
                  ? `我已经完成${safeSessions}次禁食，累计${safeTotalMinutes}分钟！`
                  : txf(language, "I've completed {0} fasting sessions, {1} minutes total!", safeSessions, safeTotalMinutes),
                files: [file],
              };

              try {
                if (navigator.canShare(shareData)) {
                  await navigator.share(shareData);
                  if (isMountedRef.current) setShowSharePreview(false);
                  return;
                }
              } catch (err: unknown) {
                // Share was cancelled or failed, fall through to download
                if (err instanceof Error && err.name !== 'AbortError') {
                  if (__DEV__) {
                    console.log('Share failed:', err);
                  }
                }
              }
            }

            // Fallback: download the image
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = isHant ? '過午不食-禁食成就.png' : isZh ? '过午不食-禁食成就.png' : tx(language, "noonfast-fasting-journey.png");
            link.href = url;
            link.click();
            setTimeout(() => {
              try {
                URL.revokeObjectURL(url);
              } catch {}
            }, 1000);
            if (isMountedRef.current) setShowSharePreview(false);
          }
        }, 'image/png');
      } catch (err) {
        if (__DEV__) console.error('Failed to generate image:', err);
        alert(isHant ? '請截圖保存' : isZh ? '请截图保存' : tx(language, "Please take a screenshot to save"));
      }
    }
  };

  const styles = useMemo(() => createStyles(), []);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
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
            maxWidth: rl.isDualColumn ? Math.min(rl.contentMaxWidth, 860) : rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
            paddingBottom: Math.max(28, insets.bottom + 20),
            ...(rl.isCompactHeight ? { paddingTop: 20 } : {}),
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{getScreenTitle()}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            ⏰ {isHant ? '開始你的禁食之旅' : isZh ? '开始你的禁食之旅' : isEs ? 'Comienza tu viaje de ayuno' : tx(language, "Start your fasting journey")}
          </Text>
        </View>

        {/* Fasting Timer Card */}
        <FastingTimerCard colors={colors} language={language} />

        {/* Craving / Hunger Rescue Entry */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isHant ? '此刻想吃東西？開啟抗餓衝浪' : isZh ? '此刻想吃东西？开启抗饿冲浪' : tx(language, "🌊 Craving Wave? Start 15m Rescue")}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#1F1B14',
            borderColor: '#C8A96B',
            borderWidth: 1,
            borderRadius: 14,
            paddingHorizontal: 16,
            paddingVertical: 14,
            marginBottom: 14,
          }}
          activeOpacity={0.85}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setShowHungerRescue(true);
          }}
        >
          <View style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#F5EFE6' }}>
              {isHant ? '🌊 此刻想吃東西？開啟抗餓衝浪' : isZh ? '🌊 此刻想吃东西？开启抗饿冲浪' : tx(language, "🌊 Craving Wave? Start 15m Rescue")}
            </Text>
            <Text style={{ fontSize: 12, color: '#B7C7C0', marginTop: 3 }}>
              {isHant ? '15分鐘倒計時 · 4-4-6 呼吸引導 · 雨聲伴行' : isZh ? '15分钟倒计时 · 4-4-6 呼吸引导 · 雨声伴行' : tx(language, "15m wave timer · 4-4-6 breathing · Rain ambience")}
            </Text>
          </View>
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#E2C686' }}>
            {isHant ? '進入 ›' : isZh ? '进入 ›' : tx(language, "Open ›")}
          </Text>
        </TouchableOpacity>

        {/* Seasonal Refeed & Solar Term Nutrition Guide */}
        <SeasonalNutritionCard compact />

        {/* Share button - only show if user has fasting data */}
        {safeSessions > 0 && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isZh ? '分享禁食成就' : isEs ? 'Compartir Logro' : tx(language, "Share Achievement")}
            style={[styles.shareButton, { backgroundColor: colors.primary }]}
            onPress={handleShare}
          >
            <Text style={styles.shareButtonText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              📱 {isZh ? '分享禁食成就' : isEs ? 'Compartir Logro' : tx(language, "Share Achievement")}
            </Text>
          </TouchableOpacity>
        )}

        {/* Stats Section */}
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{getStatsTitle()}</Text>

        <View style={styles.statsRow}>
          <StatCard
            title={getTotalSessionsLabel()}
            value={safeSessions}
            unit={getTimesLabel()}
            icon="⏳"
            colors={FASTING_STAT_COLORS.sessions}
          />
          <StatCard
            title={getTotalTimeLabel()}
            value={formatMinutes(safeTotalMinutes)}
            unit={stats.totalSingleFastingMinutes >= 60 ? '' : getMinutesLabel()}
            icon="⏰"
            colors={FASTING_STAT_COLORS.totalTime}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            title={getStreakLabel()}
            value={safeStreak}
            unit={getDaysLabel()}
            icon="🔥"
            colors={FASTING_STAT_COLORS.streak}
          />
          <StatCard
            title={isHant ? '最長連續' : isZh ? '最长连续' : isEs ? 'Racha Más Larga' : tx(language, "Longest Streak")}
            value={safeLongestStreak}
            unit={getDaysLabel()}
            icon="🏆"
            colors={FASTING_STAT_COLORS.longestStreak}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            title={getCaloriesSavedLabel()}
            value={safeCaloriesSaved}
            unit="kcal"
            icon="🔥"
            colors={FASTING_STAT_COLORS.calories}
          />
          <StatCard
            title={getWeightLossLabel()}
            value={displayedWeightLoss}
            unit={getWeightUnitLabel()}
            icon="⚖️"
            colors={FASTING_STAT_COLORS.weightLoss}
          />
        </View>

        {/* Health Tips */}
        <Card style={styles.tipsCard}>
          <Text style={[styles.tipsTitle, { color: colors.warning }]}>
            ⚠️ {isZh ? '健康提示' : isEs ? 'Consejos de Salud' : tx(language, "Health Tips")}
          </Text>
          <Text style={[styles.tipsText, { color: colors.textSecondary }]}>
            {isHant
              ? '• 禁食期間多喝水\n• 感到不適請立即停止\n• 建議從短時間開始\n• 禁食前後避免暴飲暴食'
              : isZh
              ? '• 禁食期间多喝水\n• 感到不适请立即停止\n• 建议从短时间开始\n• 禁食前后避免暴饮暴食'
              : isEs
              ? '• Bebe mucha agua durante el ayuno\n• Detente inmediatamente si te sientes mal\n• Comienza con periodos cortos\n• Evita comer en exceso antes y después'
              : tx(language, "• Drink plenty of water during fasting\n• Stop immediately if you feel unwell\n• Start with shorter periods\n• Avoid overeating before and after")}
          </Text>
        </Card>
      </ScrollView>

      {/* Share Preview Modal (Web) */}
      {showSharePreview && (
      <Modal
        visible={showSharePreview}
        transparent={true}
        statusBarTranslucent
        animationType="slide"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowSharePreview(false)}
      >
        <View accessibilityViewIsModal style={[styles.sharePreviewOverlay, { paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right) }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowSharePreview(false)}
          />
          <View style={[styles.sharePreviewContent, { maxHeight: '92%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false}>
            <Text accessibilityRole="header" style={[styles.sharePreviewTitle, { color: '#FFFFFF' }]}>
              {isZh ? '分享禁食成就' : isEs ? 'Compartir Logro de Ayuno' : tx(language, "Share Fasting Achievement")}
            </Text>

            {/* Share Card Preview */}
            <View id="fasting-share-card-preview" style={styles.sharePreviewCard}>
              <LinearGradient
                colors={FASTING_SHARE_GRADIENT}
                style={styles.shareCardBackground}
              >
                {/* Decorative circles */}
                <View style={[styles.shareCircle, styles.shareCircle1]} />
                <View style={[styles.shareCircle, styles.shareCircle2]} />
                <View style={[styles.shareCircle, styles.shareCircle3]} />

                <View style={styles.shareCardContent}>
                  {/* Header */}
                  <Text style={styles.shareGreeting}>
                    {isZh ? '禁食之路' : tx(language, 'My Fasting Journey')}
                  </Text>
                  <Text style={styles.shareSubtitle}>
                    {isHant ? '通過禁食培養自律' : isZh ? '通过禁食培养自律' : tx(language, 'Building self-discipline through fasting')}
                  </Text>

                  {/* Main Stats */}
                  <View style={styles.shareMainStats}>
                    <View style={styles.shareMainStatItem}>
                      <Text style={styles.shareMainStatValue}>{safeSessions}</Text>
                      <Text style={styles.shareMainStatLabel}>
                        {isHant ? '禁食次數' : isZh ? '禁食次数' : tx(language, 'Sessions')}
                      </Text>
                    </View>
                    <View style={styles.shareStatDivider} />
                    <View style={styles.shareMainStatItem}>
                      <Text style={styles.shareMainStatValue}>{safeStreak}</Text>
                      <Text style={styles.shareMainStatLabel}>
                        {isHant ? '連續' : isZh ? '连续' : tx(language, 'Streak')}
                      </Text>
                    </View>
                    <View style={styles.shareStatDivider} />
                    <View style={styles.shareMainStatItem}>
                      <Text style={styles.shareMainStatValue}>{safeCaloriesSaved}</Text>
                      <Text style={styles.shareMainStatLabel}>
                        {isHant ? '節省熱量' : isZh ? '节省热量' : tx(language, 'kcal Saved')}
                      </Text>
                    </View>
                    <View style={styles.shareStatDivider} />
                    <View style={styles.shareMainStatItem}>
                      <Text style={styles.shareMainStatValue}>{displayedWeightLoss}</Text>
                      <Text style={styles.shareMainStatLabel}>
                        {shareWeightLossLabel}
                      </Text>
                    </View>
                  </View>

                  {/* QR Code */}
                  <View style={styles.qrCodeContainer}>
                    <View style={styles.qrCodeWrapper}>
                      <QRCode
                        value={shareStoreUrl}
                        size={50}
                        color="#000"
                        backgroundColor="#fff"
                      />
                    </View>
                    <Text style={styles.qrCodeText}>
                      {isHant ? '掃碼下載' : isZh ? '扫码下载' : isEs ? 'Escanea' : tx(language, "Scan to Download")}
                    </Text>
                  </View>

                  {/* Footer */}
                  <View style={styles.shareFooter}>
                    <View style={styles.shareFooterLine} />
                    <Text style={styles.shareFooterText}>
                      {isHant ? '下載app：' : isZh ? '下载app：' : isEs ? 'Descarga la app:' : tx(language, "Download the app:")}
                    </Text>
                    <Text style={styles.shareFooterLink}>{shareStoreHost}</Text>
                    <Text style={styles.shareFooterBrand}>
                      {isHant ? '「過午不食」東方節律輕斷食' : isZh ? '「过午不食」东方节律轻断食' : tx(language, "NoonFast · Circadian Zen Fasting")}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </View>

            {/* Action buttons */}
            <View style={styles.sharePreviewActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
                style={[styles.sharePreviewButton, styles.sharePreviewButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowSharePreview(false);
                }}
              >
                <Text style={[styles.sharePreviewButtonText, { color: colors.text }]}>
                  {isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '分享' : tx(language, "Share")}
                style={[styles.sharePreviewButton, styles.sharePreviewButtonDownload, { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  handleDownloadImage();
                }}
              >
                <Text style={styles.sharePreviewButtonTextDownload}>
                  📤 {isZh ? '分享' : tx(language, "Share")}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.sharePreviewHint, { color: 'rgba(255, 255, 255, 0.85)' }]}>
              {isHant ? '提示：也可以直接截圖分享' : isZh ? '提示：也可以直接截图分享' : tx(language, "Tip: You can also take a screenshot")}
            </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      {/* Share Card Modal (Native) */}
      {showShareCardModal && (
      <Modal
        visible={showShareCardModal}
        transparent={true}
        statusBarTranslucent
        animationType="fade"
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => setShowShareCardModal(false)}
      >
        <View accessibilityViewIsModal style={[styles.shareCardModalOverlay, { paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right) }]}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowShareCardModal(false)}
          />
          <View style={[styles.shareCardModalContent, { maxHeight: '92%', width: '100%', marginBottom: Math.max(0, insets.bottom) }]}>
            <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false}>
            <Text accessibilityRole="header" style={[styles.shareCardModalTitle, { color: '#FFFFFF' }]}>
              {isZh ? '分享禁食成就' : isEs ? 'Compartir Logro de Ayuno' : tx(language, "Share Fasting Achievement")}
            </Text>

            {/* Share Card Preview */}
            <View style={styles.shareCardModalCard}>
              {/* Decorative circles */}
              <View style={[styles.shareCircle, styles.shareCircle1]} />
              <View style={[styles.shareCircle, styles.shareCircle2]} />
              <View style={[styles.shareCircle, styles.shareCircle3]} />

              <View style={styles.shareCardContent}>
                {/* Header */}
                <Text style={styles.shareGreeting}>
                  {isZh ? '禁食之路' : tx(language, 'My Fasting Journey')}
                </Text>
                <Text style={styles.shareSubtitle}>
                  {isHant ? '通過禁食培養自律' : isZh ? '通过禁食培养自律' : tx(language, 'Building self-discipline through fasting')}
                </Text>

                {/* Main Stats */}
                <View style={styles.shareMainStats}>
                  <View style={styles.shareMainStatItem}>
                    <Text style={styles.shareMainStatValue}>{safeSessions}</Text>
                    <Text style={styles.shareMainStatLabel}>
                      {isHant ? '禁食次數' : isZh ? '禁食次数' : tx(language, 'Sessions')}
                    </Text>
                  </View>
                  <View style={styles.shareStatDivider} />
                  <View style={styles.shareMainStatItem}>
                    <Text style={styles.shareMainStatValue}>{safeStreak}</Text>
                    <Text style={styles.shareMainStatLabel}>
                      {isHant ? '連續' : isZh ? '连续' : tx(language, 'Streak')}
                    </Text>
                  </View>
                  <View style={styles.shareStatDivider} />
                  <View style={styles.shareMainStatItem}>
                    <Text style={styles.shareMainStatValue}>{safeCaloriesSaved}</Text>
                    <Text style={styles.shareMainStatLabel}>
                      {isHant ? '節省熱量' : isZh ? '节省热量' : tx(language, 'kcal Saved')}
                    </Text>
                  </View>
                  <View style={styles.shareStatDivider} />
                  <View style={styles.shareMainStatItem}>
                    <Text style={styles.shareMainStatValue}>{displayedWeightLoss}</Text>
                    <Text style={styles.shareMainStatLabel}>
                      {shareWeightLossLabel}
                    </Text>
                  </View>
                </View>

                {/* QR Code */}
                <View style={styles.qrCodeContainer}>
                  <View style={styles.qrCodeWrapper}>
                    <QRCode
                      value={shareStoreUrl}
                      size={70}
                      color="#000"
                      backgroundColor="#fff"
                    />
                  </View>
                  <Text style={styles.qrCodeText}>
                    {isHant ? '掃碼下載' : isZh ? '扫码下载' : isEs ? 'Escanea' : tx(language, "Scan to Download")}
                  </Text>
                </View>

                {/* Footer */}
                <View style={styles.shareFooter}>
                  <View style={styles.shareFooterLine} />
                  <Text style={styles.shareFooterText}>
                    {isHant ? '下載app：' : isZh ? '下载app：' : isEs ? 'Descarga la app:' : tx(language, "Download the app:")}
                  </Text>
                  <Text style={styles.shareFooterLink}>{shareStoreHost}</Text>
                  <Text style={styles.shareFooterBrand}>
                    {isHant ? '「過午不食」東方節律輕斷食' : isZh ? '「过午不食」东方节律轻断食' : tx(language, 'NoonFast · Circadian Zen Fasting')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Action buttons */}
            <View style={styles.shareCardModalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '取消' : tx(language, "Cancel")}
                style={[styles.shareCardModalButton, styles.shareCardModalButtonCancel, { backgroundColor: colors.divider }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setShowShareCardModal(false);
                }}
              >
                <Text
                  style={[styles.shareCardModalButtonText, { color: colors.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {isZh ? '取消' : tx(language, "Cancel")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '分享' : tx(language, "Share")}
                accessibilityState={{ busy: sharing, disabled: sharing }}
                disabled={sharing}
                style={[styles.shareCardModalButton, styles.shareCardModalButtonShare, { backgroundColor: colors.primary }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  void handleNativeShare();
                }}
              >
                {sharing ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text
                    style={styles.shareCardModalButtonTextShare}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    📤 {isZh ? '分享' : tx(language, "Share")}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      {/* Hidden Share Card for capture - rendered outside ScrollView */}
      <View
        ref={shareCardRef}
        collapsable={false}
        style={styles.hiddenShareCard}
      >
        <LinearGradient
          colors={FASTING_SHARE_GRADIENT}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Decorative circles */}
          <View style={[styles.shareCircle, styles.shareCircle1]} />
          <View style={[styles.shareCircle, styles.shareCircle2]} />
          <View style={[styles.shareCircle, styles.shareCircle3]} />

          <View style={styles.shareCardContent}>
            {/* Header */}
            <Text style={styles.shareGreeting}>
              {isZh ? '禁食之路' : tx(language, 'My Fasting Journey')}
            </Text>
            <Text style={styles.shareSubtitle}>
              {isHant ? '通過禁食培養自律' : isZh ? '通过禁食培养自律' : tx(language, 'Building self-discipline through fasting')}
            </Text>

            {/* Main Stats */}
            <View style={styles.shareMainStats}>
              <View style={styles.shareMainStatItem}>
                <Text style={styles.shareMainStatValue}>{safeSessions}</Text>
                <Text style={styles.shareMainStatLabel}>
                  {isHant ? '禁食次數' : isZh ? '禁食次数' : tx(language, 'Sessions')}
                </Text>
              </View>
              <View style={styles.shareStatDivider} />
              <View style={styles.shareMainStatItem}>
                <Text style={styles.shareMainStatValue}>{safeStreak}</Text>
                <Text style={styles.shareMainStatLabel}>
                  {isHant ? '連續' : isZh ? '连续' : tx(language, 'Streak')}
                </Text>
              </View>
              <View style={styles.shareStatDivider} />
              <View style={styles.shareMainStatItem}>
                <Text style={styles.shareMainStatValue}>{safeCaloriesSaved}</Text>
                <Text style={styles.shareMainStatLabel}>
                  {isHant ? '節省熱量' : isZh ? '节省热量' : tx(language, 'kcal Saved')}
                </Text>
              </View>
              <View style={styles.shareStatDivider} />
              <View style={styles.shareMainStatItem}>
                <Text style={styles.shareMainStatValue}>{displayedWeightLoss}</Text>
                <Text style={styles.shareMainStatLabel}>
                  {shareWeightLossLabel}
                </Text>
              </View>
            </View>

            {/* QR Code */}
            <View style={styles.qrCodeContainer}>
              <View style={styles.qrCodeWrapper}>
                <QRCode
                  value={shareStoreUrl}
                  size={70}
                  color="#000"
                  backgroundColor="#fff"
                />
              </View>
              <Text style={styles.qrCodeText}>
                {isHant ? '掃碼下載' : isZh ? '扫码下载' : isEs ? 'Escanea' : tx(language, "Scan to Download")}
              </Text>
            </View>

            {/* Footer */}
            <View style={styles.shareFooter}>
              <View style={styles.shareFooterLine} />
              <Text style={styles.shareFooterText}>
                {isHant ? '下載app：' : isZh ? '下载app：' : isEs ? 'Descarga la app:' : tx(language, "Download the app:")}
              </Text>
              <Text style={styles.shareFooterLink}>{shareStoreHost}</Text>
              <Text style={styles.shareFooterBrand}>
                {isHant ? '「過午不食」東方節律輕斷食' : isZh ? '「过午不食」东方节律轻断食' : tx(language, 'NoonFast · Circadian Zen Fasting')}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <HungerRescueModal
        visible={showHungerRescue}
        onClose={handleCloseHungerRescue}
      />
    </View>
  );
});

const createStyles = () => {
  return StyleSheet.create({
    content: {
      padding: 20,
      paddingTop: 60,
      paddingBottom: 40,
    },
    header: {
      marginTop: 20,
      marginBottom: 20,
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
    },
    subtitle: {
      fontSize: 16,
      marginTop: 8,
    },
    shareButton: {
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: 'center',
      marginTop: 16,
      marginBottom: 16,
      shadowColor: '#9C27B0',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 4,
    },
    shareButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      marginTop: 24,
      marginBottom: 12,
    },
    statsRow: {
      flexDirection: 'row',
      marginTop: 12,
      gap: 8,
    },
    tipsCard: {
      marginTop: 20,
      padding: 16,
    },
    tipsTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 12,
    },
    tipsText: {
      fontSize: 14,
      lineHeight: 24,
    },
    // Share card styles
    shareCardBackground: {
      width: '100%',
      height: '100%',
    },
    shareCircle: {
      position: 'absolute',
      borderRadius: 1000,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    shareCircle1: {
      width: 200,
      height: 200,
      top: -50,
      right: -50,
    },
    shareCircle2: {
      width: 150,
      height: 150,
      bottom: 100,
      left: -30,
    },
    shareCircle3: {
      width: 100,
      height: 100,
      bottom: -30,
      right: 50,
    },
    shareCardContent: {
      flex: 1,
      padding: 30,
      alignItems: 'center',
    },
    shareGreeting: {
      fontSize: 32,
      fontWeight: 'bold',
      color: '#fff',
      marginTop: 60,
      marginBottom: 8,
      textAlign: 'center',
    },
    shareSubtitle: {
      fontSize: 14,
      color: 'rgba(255, 255, 255, 0.9)',
      marginBottom: 30,
      textAlign: 'center',
    },
    shareMainStats: {
      flexDirection: 'row',
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderRadius: 20,
      padding: 20,
      width: '100%',
      justifyContent: 'space-around',
    },
    shareMainStatItem: {
      alignItems: 'center',
    },
    shareMainStatValue: {
      fontSize: 28,
      fontWeight: 'bold',
      fontVariant: ['tabular-nums'],
      color: '#fff',
    },
    shareMainStatLabel: {
      fontSize: 11,
      color: 'rgba(255, 255, 255, 0.9)',
      marginTop: 4,
      textAlign: 'center',
    },
    shareStatDivider: {
      width: 1,
      backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    shareFooter: {
      position: 'absolute',
      bottom: 8,
      left: 30,
      right: 30,
      alignItems: 'center',
    },
    shareFooterLine: {
      height: 1,
      backgroundColor: 'rgba(255, 255, 255, 0.3)',
      width: '100%',
      marginBottom: 12,
    },
    shareFooterText: {
      fontSize: 11,
      color: 'rgba(255, 255, 255, 0.8)',
      marginBottom: 4,
    },
    shareFooterLink: {
      fontSize: 12,
      color: '#fff',
      fontWeight: 'bold',
      marginBottom: 4,
    },
    shareFooterBrand: {
      fontSize: 10,
      color: 'rgba(255, 255, 255, 0.7)',
    },
    qrCodeContainer: {
      position: 'absolute',
      top: -2,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    qrCodeWrapper: {
      backgroundColor: '#fff',
      padding: 5,
      borderRadius: 8,
      marginBottom: 5,
    },
    qrCodeText: {
      fontSize: 9,
      color: 'rgba(255, 255, 255, 0.8)',
    },
    // Share Preview Modal styles
    sharePreviewOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    sharePreviewContent: {
      width: '100%',
      maxWidth: 400,
      alignItems: 'center',
    },
    sharePreviewTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 20,
    },
    sharePreviewCard: {
      width: '100%',
      maxWidth: 320,
      height: 450,
      borderRadius: 20,
      overflow: 'hidden',
      marginBottom: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    sharePreviewActions: {
      flexDirection: 'row',
      gap: 12,
      width: '100%',
      maxWidth: 320,
    },
    sharePreviewButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
    },
    sharePreviewButtonCancel: {
      flex: 1,
    },
    sharePreviewButtonDownload: {
      flex: 2,
    },
    sharePreviewButtonAppStore: {
      flex: 2,
    },
    sharePreviewButtonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    sharePreviewButtonTextDownload: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    sharePreviewHint: {
      fontSize: 12,
      marginTop: 16,
      textAlign: 'center',
    },
    // Native share card modal styles
    shareCardModalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    shareCardModalContent: {
      alignItems: 'center',
    },
    shareCardModalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 20,
    },
    shareCardModalCard: {
      width: '100%',
      maxWidth: 320,
      height: 480,
      borderRadius: 20,
      padding: 24,
      marginBottom: 20,
      backgroundColor: '#9C27B0',
    },
    shareCardModalActions: {
      flexDirection: 'row',
      gap: 12,
    },
    shareCardModalButton: {
      paddingVertical: 14,
      paddingHorizontal: 24,
      borderRadius: 12,
      alignItems: 'center',
      minWidth: 100,
    },
    shareCardModalButtonCancel: {},
    shareCardModalButtonAppStore: {},
    shareCardModalButtonShare: {},
    shareCardModalButtonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    shareCardModalButtonTextShare: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    // Hidden share card for capture
    hiddenShareCard: {
      position: 'absolute',
      width: 320,
      height: 550,
      bottom: -2000,
      right: 10,
      backgroundColor: '#9C27B0',
      borderRadius: 20,
      overflow: 'hidden',
    },
  });
};
