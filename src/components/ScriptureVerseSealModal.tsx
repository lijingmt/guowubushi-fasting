import React, { useEffect, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import type { Colors } from '../theme/colors';
import {
  ActivityIndicator,
  Alert,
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
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Language } from '../i18n/translations';
import {
  getScriptureMeta,
  getScriptureShortLabel,
  type ScriptureTrackId,
} from '../utils/meditationScriptures';
import { SCRIPTURE_DAILY_VERSES, toZhHantScriptureInsightText } from '../utils/scriptureInsights';
import { getLocalDateString } from '../utils/date';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { tx, txf } from '../i18n/uiPhrasebook';

interface ScriptureVerseSealModalProps {
  visible: boolean;
  trackId: ScriptureTrackId | null;
  completedCount?: number;
  onClose: () => void;
  colors: Colors;
  language: Language;
}

/**
 * 听经圆满朱印「今夕受持一偈」导读与分享海报卡
 */
export const ScriptureVerseSealModal: React.FC<ScriptureVerseSealModalProps> = React.memo(({
  visible,
  trackId,
  completedCount = 1,
  onClose,
  colors,
  language,
}) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const cardRef = useRef<View | null>(null);
  const [sharing, setSharing] = useState(false);
  const sharingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const gatha =
    trackId && Object.prototype.hasOwnProperty.call(SCRIPTURE_DAILY_VERSES, trackId)
      ? SCRIPTURE_DAILY_VERSES[trackId]
      : undefined;
  if (!visible) return null;
  if (!trackId || !gatha) return null;

  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const zhInsight = (s: string) => (isHant ? toZhHantScriptureInsightText(s) : s);
  const meta = getScriptureMeta(trackId);
  const safeCompletedCount =
    typeof completedCount === 'number' && Number.isFinite(completedCount) && completedCount > 0
      ? Math.floor(completedCount)
      : 1;
  const title = isZh
    ? isHant
      ? meta.titleZhHant
      : meta.titleZh
    : getScriptureShortLabel(meta, language);

  const shareBtnLabel = isHant
    ? '保存 / 分享一偈朱印海報'
    : isZh
    ? '保存 / 分享一偈朱印海报'
    : tx(language, "Share Insight Seal Card");

  const handleShare = async () => {
    if (sharingRef.current || !cardRef.current) return;
    sharingRef.current = true;
    setSharing(true);
    try {
      const uri = await captureRef(cardRef.current, { format: 'png', quality: 0.96 });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (!isMountedRef.current) return;
      const available = await Sharing.isAvailableAsync();
      if (!isMountedRef.current) return;
      if (available) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png' });
      } else {
        await Share.share({
          message: `${title}\n「${isZh ? zhInsight(gatha.verseZh) : tx(language, gatha.verseEn)}」`,
        });
      }
    } catch {
      if (isMountedRef.current) {
        Alert.alert(
          isHant ? '分享失敗' : isZh ? '分享失败' : tx(language, "Share Failed"),
          isHant ? '請稍後再試。' : isZh ? '请稍后再试。' : tx(language, "Please try again.")
        );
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
            paddingLeft: Math.max(rs(20), insets.left),
            paddingRight: Math.max(rs(20), insets.right),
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
            styles.wrap,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              maxWidth: Math.min(rl.modalMaxWidth, 500),
              maxHeight: '88%',
              marginBottom: Math.max(0, insets.bottom),
            },
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={{ gap: vs(14) }}
          >
          <View ref={cardRef} collapsable={false} style={[styles.poster, rl.isNarrowCover && { padding: rs(14) }]}>
            <View style={styles.posterHeader}>
              <Text style={styles.posterKicker}>
                {meta.tradition === 'daoist'
                  ? isHant
                    ? '☯ 道家經典 · 受持一偈'
                    : isZh
                    ? '☯ 道家经典 · 受持一偈'
                    : tx(language, "☯ Daoist Daily Insight")
                  : isHant
                  ? '☸ 佛法經典 · 受持一偈'
                  : isZh
                  ? '☸ 佛法经典 · 受持一偈'
                  : tx(language, "☸ Buddhist Daily Insight")}
              </Text>
              <View style={styles.sealBadge}>
                <Text style={styles.sealBadgeText}>{zhInsight(gatha.sealZh)}</Text>
              </View>
            </View>

            <Text accessibilityRole="header" style={styles.classicTitle}>{title}</Text>
            <Text style={styles.verseQuote}>
              「{isZh ? zhInsight(gatha.verseZh) : tx(language, gatha.verseEn)}」
            </Text>

            <View style={styles.divider} />

            <Text style={styles.commentaryText}>
              {isZh ? zhInsight(gatha.commentaryZh) : tx(language, gatha.commentaryEn)}
            </Text>

            <View style={styles.posterFooter}>
              <Text style={styles.footerMeta}>
                {isHant
                  ? `過午不食 · 本經已圓滿 ${safeCompletedCount} 遍`
                  : isZh
                  ? `过午不食 · 本经已圆满 ${safeCompletedCount} 遍`
                  : txf(language, "NoonFast · {0} pass(es)", safeCompletedCount)}
              </Text>
              <Text style={styles.footerDate}>{getLocalDateString()}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={shareBtnLabel}
              accessibilityState={{ busy: sharing, disabled: sharing }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                void handleShare();
              }}
              disabled={sharing}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={styles.primaryBtnText}>
                  {shareBtnLabel}
                </Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isZh ? '合十收持' : tx(language, 'Close')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={{ fontSize: fs(13), fontWeight: '700', color: colors.text }}>
                {isZh ? '合十收持' : tx(language, "Close")}
              </Text>
            </TouchableOpacity>
          </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 16, 14, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(20),
  },
  wrap: {
    width: '100%',
    maxWidth: 420,
    borderRadius: rs(20),
    borderWidth: 1,
    padding: rs(16),
    gap: vs(14),
  },
  poster: {
    backgroundColor: '#F6F1E7',
    borderRadius: rs(16),
    borderWidth: 1.5,
    borderColor: '#D6C6A6',
    padding: rs(20),
    gap: vs(10),
  },
  posterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  posterKicker: {
    fontSize: fs(11.5),
    fontWeight: '700',
    color: '#2B5B4A',
    flex: 1,
    flexShrink: 1,
  },
  sealBadge: {
    backgroundColor: '#A93226',
    paddingHorizontal: rs(8),
    paddingVertical: vs(3),
    borderRadius: rs(6),
    borderWidth: 1,
    borderColor: '#E8D2AA',
    flexShrink: 0,
  },
  sealBadgeText: {
    color: '#FFF9F0',
    fontSize: fs(11),
    fontWeight: '800',
  },
  classicTitle: {
    fontSize: fs(15),
    fontWeight: '800',
    color: '#1F2A24',
  },
  verseQuote: {
    fontSize: fs(18),
    lineHeight: fs(28),
    fontWeight: '800',
    color: '#1D4234',
  },
  divider: {
    height: 1,
    backgroundColor: '#DFD2BC',
    marginVertical: vs(2),
  },
  commentaryText: {
    fontSize: fs(13),
    lineHeight: fs(21),
    color: '#46524C',
    fontWeight: '500',
  },
  posterFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
    marginTop: vs(6),
  },
  footerMeta: {
    fontSize: fs(11),
    fontWeight: '700',
    color: '#7B6F5C',
    flex: 1,
    flexShrink: 1,
  },
  footerDate: {
    fontSize: fs(11),
    color: '#7B6F5C',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  actions: {
    gap: vs(8),
  },
  primaryBtn: {
    borderRadius: rs(12),
    paddingVertical: vs(12),
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: fs(14),
    fontWeight: '800',
  },
  closeBtn: {
    borderRadius: rs(12),
    borderWidth: 1,
    paddingVertical: vs(10),
    alignItems: 'center',
  },
});
