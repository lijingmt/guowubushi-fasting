import React, { useEffect, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Language } from '../i18n/translations';
import type { WeeklyInsightReport } from '../utils/weeklyInsightReport';
import { ZenIcon } from './ZenIcon';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { tx } from '../i18n/uiPhrasebook';

interface WeeklyInsightReportModalProps {
  visible: boolean;
  onClose: () => void;
  report: WeeklyInsightReport;
  colors: Colors;
  language: Language;
}

export const WeeklyInsightReportModal: React.FC<WeeklyInsightReportModalProps> = React.memo(({
  visible,
  onClose,
  report,
  colors,
  language,
}) => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const posterRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);
  const sharingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  if (!visible) return null;

  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const safeMedMinutes =
    Number.isFinite(report.totalMeditationMinutes) && report.totalMeditationMinutes >= 0
      ? report.totalMeditationMinutes
      : 0;
  const safeFastDays =
    Number.isFinite(report.fastingDaysCompleted) && report.fastingDaysCompleted >= 0
      ? Math.floor(report.fastingDaysCompleted)
      : 0;
  const safeFastRate = Number.isFinite(report.meditationDayFastRatePct)
    ? Math.max(0, Math.min(100, Math.round(report.meditationDayFastRatePct)))
    : 0;
  const safeCravings =
    (Number.isFinite(report.totalStillMindChants) ? Math.max(0, report.totalStillMindChants) : 0) +
    (Number.isFinite(report.totalStillMindCatches) ? Math.max(0, report.totalStillMindCatches) : 0) +
    (Number.isFinite(report.cravingRescueCount) ? Math.max(0, report.cravingRescueCount) : 0);

  const medCompact = formatMeditationDurationParts(safeMedMinutes, language).compact;
  const fastDaysText = `${safeFastDays} ${isZh ? '天' : tx(language, 'days')}`;
  const shareLabel = isHant
    ? '保存 / 分享週報長圖'
    : isZh
    ? '保存 / 分享周报长图'
    : isEs
    ? 'Compartir Imagen'
    : tx(language, "Share Poster");

  const handleShare = async () => {
    if (sharingRef.current || !posterRef.current) return;
    sharingRef.current = true;
    Haptics.selectionAsync().catch(() => {});
    setSharing(true);
    try {
      const uri = await captureRef(posterRef.current, {
        format: 'png',
        quality: 0.95,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (!isMountedRef.current) return;
      if (await isAvailableAsync()) {
        if (!isMountedRef.current) return;
        await shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: isHant
            ? '分享本週斷食×禪修報告'
            : isZh
            ? '分享本周断食×禅修报告'
            : tx(language, "Share Weekly Insight Report"),
        });
      } else {
        if (!isMountedRef.current) return;
        await Share.share({
          message: `${report?.headline || ''}\n${report?.insightBody || ''}`,
        });
      }
    } catch {
      if (!isMountedRef.current) return;
      try {
        await Share.share({
          message: `${report?.headline || ''}\n${report?.insightBody || ''}`.trim(),
        });
      } catch {
        // Ignore user cancel
      }
    } finally {
      sharingRef.current = false;
      if (isMountedRef.current) {
        setSharing(false);
      }
    }
  };

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View
        accessibilityViewIsModal
        style={[
          styles.overlay,
          {
            paddingLeft: Math.max(rs(16), insets.left),
            paddingRight: Math.max(rs(16), insets.right),
          },
        ]}
      >
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: safeHexAlpha(colors.primary, '44'),
              maxWidth: rl.isDualColumn ? Math.min(rl.effectiveContentWidth, 740) : Math.min(rl.width - 28, 400),
              maxHeight: rl.isCompactHeight ? '92%' : '88%',
              marginBottom: Math.max(0, insets.bottom),
            },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View
              ref={posterRef}
              collapsable={false}
              style={[styles.posterBox, { backgroundColor: '#FAF7F0', borderColor: '#D6CEBA' }]}
            >
              <View style={styles.posterTop}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), flex: 1, minWidth: 0 }}>
                  <ZenIcon name="lotus" size={18} color="#265947" />
                  <Text accessibilityRole="header" style={styles.brandText} numberOfLines={1}>
                    {isHant
                      ? '過午不食 · 週度身心洞察'
                      : isZh
                      ? '过午不食 · 周度身心洞察'
                      : isEs
                      ? 'NoonFast · Resumen Semanal'
                      : tx(language, "NoonFast · Mind-Body Insight")}
                  </Text>
                </View>
                <Text style={styles.dateRange}>{`${report.weekStart} ~ ${report.weekEnd}`}</Text>
              </View>

              {rl.isDualColumn ? (
                <View style={{ flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.headlineCard}>
                      <Text style={styles.headlineText}>{report.headline}</Text>
                    </View>

                    <View style={[styles.kpiRow, { marginBottom: 0 }]}>
                      <View style={styles.kpiBox}>
                        <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{`${safeFastRate}%`}</Text>
                        <Text style={styles.kpiLabel}>
                          {isHant ? '打坐日斷食率' : isZh ? '打坐日断食率' : isEs ? 'Éxito zen' : tx(language, "Zen Day Rate")}
                        </Text>
                      </View>
                      <View style={styles.kpiBox}>
                        <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{medCompact}</Text>
                        <Text style={styles.kpiLabel}>
                          {isHant ? '本週累計打坐' : isZh ? '本周累计打坐' : isEs ? 'Minutos Zen' : tx(language, "Mindful Min")}
                        </Text>
                      </View>
                      <View style={styles.kpiBox}>
                        <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{fastDaysText}</Text>
                        <Text style={styles.kpiLabel}>
                          {isHant ? '本週過午打卡' : isZh ? '本周过午打卡' : isEs ? 'Días Ayuno' : tx(language, "Fasting Days")}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.metaGrid}>
                      <View style={styles.metaRow}>
                        <ZenIcon name="sundial" size={14} color="#265947" />
                        <Text style={styles.metaLabel}>{isHant ? '常修功法：' : isZh ? '常修功法：' : isEs ? 'Método: ' : tx(language, "Top Path: ")}</Text>
                        <Text numberOfLines={1} style={styles.metaVal}>{report.topMeditationModeLabel}</Text>
                      </View>
                      <View style={styles.metaRow}>
                        <ZenIcon name="scroll" size={14} color="#265947" />
                        <Text style={styles.metaLabel}>{isHant ? '常誦經典：' : isZh ? '常诵经典：' : isEs ? 'Sutra: ' : tx(language, "Top Sutra: ")}</Text>
                        <Text numberOfLines={1} style={styles.metaVal}>{report.topScriptureLabel}</Text>
                      </View>
                      <View style={styles.metaRow}>
                        <ZenIcon name="flame" size={14} color="#C68B33" />
                        <Text style={styles.metaLabel}>{isHant ? '化念抗餓：' : isZh ? '化念抗饿：' : isEs ? 'Impulsos: ' : tx(language, "Cravings Surfed: ")}</Text>
                        <Text numberOfLines={1} style={styles.metaVal}>
                          {`${safeCravings}`}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.bodyText}>{report.insightBody}</Text>
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.headlineCard}>
                    <Text style={styles.headlineText}>{report.headline}</Text>
                  </View>

                  <View style={styles.kpiRow}>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{`${safeFastRate}%`}</Text>
                      <Text style={styles.kpiLabel}>
                        {isHant ? '打坐日斷食完成率' : isZh ? '打坐日断食完成率' : isEs ? 'Éxito en meditación' : tx(language, "Meditation Day Rate")}
                      </Text>
                    </View>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{medCompact}</Text>
                      <Text style={styles.kpiLabel}>
                        {isHant ? '本週累計打坐' : isZh ? '本周累计打坐' : isEs ? 'Minutos Zen' : tx(language, "Mindful Minutes")}
                      </Text>
                    </View>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{fastDaysText}</Text>
                      <Text style={styles.kpiLabel}>
                        {isHant ? '本週過午打卡' : isZh ? '本周过午打卡' : isEs ? 'Días Ayuno' : tx(language, "Fasting Days")}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metaGrid}>
                    <View style={styles.metaRow}>
                      <ZenIcon name="sundial" size={14} color="#265947" />
                      <Text style={styles.metaLabel}>{isHant ? '常修功法：' : isZh ? '常修功法：' : isEs ? 'Método: ' : tx(language, "Top Path: ")}</Text>
                      <Text numberOfLines={1} style={styles.metaVal}>{report.topMeditationModeLabel}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <ZenIcon name="scroll" size={14} color="#265947" />
                      <Text style={styles.metaLabel}>{isHant ? '常誦經典：' : isZh ? '常诵经典：' : isEs ? 'Sutra: ' : tx(language, "Top Sutra: ")}</Text>
                      <Text numberOfLines={1} style={styles.metaVal}>{report.topScriptureLabel}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <ZenIcon name="flame" size={14} color="#C68B33" />
                      <Text style={styles.metaLabel}>{isHant ? '化念抗餓：' : isZh ? '化念抗饿：' : isEs ? 'Impulsos: ' : tx(language, "Cravings Surfed: ")}</Text>
                      <Text numberOfLines={1} style={styles.metaVal}>
                        {`${safeCravings}`}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.bodyText}>{report.insightBody}</Text>
                </>
              )}
            </View>
          </ScrollView>

          <View style={styles.footerRow}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, 'Close')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={[styles.footerBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(13), fontWeight: '700', color: colors.text }}>
                {isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, "Close")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={shareLabel}
              accessibilityState={{ busy: sharing, disabled: sharing }}
              onPress={() => {
                void handleShare();
              }}
              disabled={sharing}
              style={[styles.footerBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <ZenIcon name="share" size={15} color="#FFF" />
              )}
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={{ fontSize: fs(13), fontWeight: '800', color: '#FFF' }}>{shareLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(16),
  },
  sheet: {
    width: '100%',
    maxWidth: rs(390),
    maxHeight: '88%',
    borderRadius: rs(22),
    padding: rs(14),
    borderWidth: 1,
  },
  posterBox: {
    borderRadius: rs(18),
    padding: rs(16),
    borderWidth: 1,
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: vs(12),
  },
  brandText: {
    fontSize: fs(13),
    fontWeight: '800',
    color: '#265947',
    flexShrink: 1,
  },
  dateRange: {
    flexShrink: 0,
    fontSize: fs(10.5),
    color: '#6E746D',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  headlineCard: {
    backgroundColor: '#265947',
    borderRadius: rs(12),
    padding: rs(12),
    marginBottom: vs(12),
  },
  headlineText: {
    fontSize: fs(14),
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: fs(20),
  },
  kpiRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(12),
  },
  kpiBox: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#F2ECE0',
    borderRadius: rs(10),
    paddingVertical: vs(10),
    paddingHorizontal: rs(6),
    alignItems: 'center',
  },
  kpiValue: {
    fontSize: fs(18),
    fontWeight: '900',
    color: '#265947',
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: {
    fontSize: fs(10),
    color: '#5C645B',
    marginTop: vs(2),
    textAlign: 'center',
  },
  metaGrid: {
    gap: vs(6),
    marginBottom: vs(12),
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
  },
  metaLabel: {
    fontSize: fs(12),
    color: '#5C645B',
    fontWeight: '700',
  },
  metaVal: {
    fontSize: fs(12),
    color: '#1F2A24',
    fontWeight: '800',
    flex: 1,
    minWidth: 0,
  },
  bodyText: {
    fontSize: fs(12),
    lineHeight: fs(18.5),
    color: '#3F4742',
  },
  footerRow: {
    flexDirection: 'row',
    gap: rs(10),
    marginTop: vs(12),
  },
  footerBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(6),
    paddingHorizontal: rs(8),
    paddingVertical: vs(11),
    borderRadius: rs(12),
    borderWidth: 1,
  },
});
