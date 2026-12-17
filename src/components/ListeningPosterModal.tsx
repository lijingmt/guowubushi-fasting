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
import { useApp } from '../context/AppContext';
import { buildListeningPosterCopy } from '../utils/listeningState';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { tx } from '../i18n/uiPhrasebook';

interface ListeningPosterModalProps {
  visible: boolean;
  onClose: () => void;
  titleZh: string;
  authorZh: string;
  verseText: string;
  plays: number;
  positionMs: number;
  colors: Colors;
  isZh?: boolean;
}

/**
 * 听经日签分享海报弹窗（100% 永久免费，无任何付费墙）
 */
export const ListeningPosterModal: React.FC<ListeningPosterModalProps> = React.memo(({
  visible,
  onClose,
  titleZh,
  authorZh,
  verseText,
  plays,
  positionMs,
  colors,
  isZh: isZhProp,
}) => {
  const { language } = useApp();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh =
    typeof isZhProp === 'boolean'
      ? isZhProp
      : isHant || langLower === 'zh' || langLower.startsWith('zh-');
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

  const copy = buildListeningPosterCopy({
    titleZh,
    authorZh,
    verseText,
    plays,
    positionMs,
    isZh,
    language,
  });

  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  })();

  const shareLabel = isHant
    ? '📤 保存 / 分享經句海報'
    : isZh
    ? '📤 保存 / 分享经句海报'
    : tx(language, "📤 Save / Share Quote Poster");

  const handleShare = async () => {
    if (!cardRef.current || sharingRef.current || sharing) return;
    sharingRef.current = true;
    setSharing(true);
    try {
      const uri = await captureRef(cardRef.current, { format: 'png', quality: 0.96 });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (!isMountedRef.current) return;
      const canShare = await Sharing.isAvailableAsync();
      if (!isMountedRef.current) return;
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: isHant ? '分享聽經法語海報' : isZh ? '分享听经法语海报' : tx(language, "Share Wisdom Quote Poster"),
        });
      } else {
        await Share.share({
          message: `${isZh ? copy.headline : titleZh}\n“${copy.verse}”`,
        });
      }
    } catch {
      if (isMountedRef.current) {
        Alert.alert(
          isHant ? '導出失敗' : isZh ? '导出失败' : tx(language, "Export Failed"),
          isHant ? '請稍後重試截圖分享' : isZh ? '请稍后重试截图分享' : tx(language, "Please try sharing again shortly.")
        );
      }
    } finally {
      sharingRef.current = false;
      if (isMountedRef.current) {
        setSharing(false);
      }
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View
        accessibilityViewIsModal
        style={[
          styles.backdrop,
          {
            paddingLeft: Math.max(rs(18), insets.left),
            paddingRight: Math.max(rs(18), insets.right),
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
              borderColor: colors.border,
              maxWidth: Math.min(rl.modalMaxWidth, 480),
              maxHeight: '88%',
              marginBottom: Math.max(0, insets.bottom),
            },
            rl.isNarrowCover && { padding: rs(10) },
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={{ gap: vs(12) }}
          >
          <View
            ref={cardRef}
            collapsable={false}
            style={[
              styles.poster,
              rl.isNarrowCover && { padding: rs(13) },
              {
                backgroundColor: '#FBF7EF',
                borderColor: '#D6C7AE',
              },
            ]}
          >
            <View style={styles.topMetaRow}>
              <Text style={styles.headerBadge}>
                {isHant ? '「聽經共修 · 東方藏經閣」' : isZh ? '「听经共修 · 东方藏经阁」' : tx(language, "「NoonFast · Eastern Wisdom」")}
              </Text>
              <Text style={styles.dateText}>{todayStr}</Text>
            </View>

            <Text accessibilityRole="header" numberOfLines={2} style={styles.classicTitle}>
              {isZh ? copy.headline : titleZh}
            </Text>
            <Text style={styles.metaText}>{copy.metaLine}</Text>

            <View style={styles.quoteBox}>
              <View style={[styles.quoteAccent, { backgroundColor: '#9E382E' }]} />
              <Text style={styles.quoteText}>{`“${copy.verse}”`}</Text>
            </View>

            <View style={styles.pillRow}>
              <View style={styles.pillTag}>
                <Text style={styles.pillTagText}>
                  {isHant
                    ? '📜 《過午不食》原創正音 · 公版古籍永久免費'
                    : isZh
                    ? '📜 《过午不食》原创正音 · 公版古籍永久免费'
                    : tx(language, "📜 AI Translation · Original Chinese Classic as Reference · Free Forever")}
                </Text>
              </View>
            </View>

            <View style={styles.footerRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.footerHeadline}>
                  {isHant ? '過午不食 App' : isZh ? '过午不食 App' : tx(language, "NoonFast App")}
                </Text>
                <Text style={styles.footerSub}>
                  {isZh ? copy.footerLine : tx(language, "Calm circadian fasting & mindful eastern classics")}
                </Text>
              </View>
              <View style={[styles.sealStamp, { flexShrink: 0 }]}>
                <Text style={styles.sealText}>
                  {isHant ? '聞\n思' : isZh ? '闻\n思' : tx(language, "ZEN")}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={shareLabel}
              accessibilityState={{ busy: sharing, disabled: sharing }}
              onPress={() => void handleShare()}
              disabled={sharing}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={styles.primaryBtnText}>{shareLabel}</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={[styles.closeBtnText, { color: colors.textSecondary }]}>
                {isHant ? '關閉' : isZh ? '关闭' : tx(language, "Close")}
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(18),
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    borderRadius: rs(22),
    padding: rs(14),
    borderWidth: 1,
    gap: vs(12),
  },
  poster: {
    borderRadius: rs(18),
    borderWidth: 1.5,
    padding: rs(18),
    gap: vs(10),
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  headerBadge: {
    fontSize: fs(11.5),
    fontWeight: '800',
    color: '#9E382E',
    flex: 1,
    flexShrink: 1,
  },
  dateText: {
    fontSize: fs(11),
    fontWeight: '700',
    color: '#7C6D59',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  classicTitle: {
    fontSize: fs(19),
    fontWeight: '800',
    color: '#2A2218',
    lineHeight: fs(26),
  },
  metaText: {
    fontSize: fs(11.5),
    fontWeight: '600',
    color: '#6B5D4A',
    fontVariant: ['tabular-nums'],
  },
  quoteBox: {
    flexDirection: 'row',
    gap: rs(10),
    backgroundColor: '#F3EBDD',
    borderRadius: rs(12),
    padding: rs(13),
    marginVertical: vs(4),
  },
  quoteAccent: {
    width: 3.5,
    borderRadius: 99,
  },
  quoteText: {
    flex: 1,
    fontSize: fs(15),
    fontWeight: '700',
    lineHeight: fs(23),
    color: '#2B2318',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  pillTag: {
    paddingHorizontal: rs(9),
    paddingVertical: vs(4),
    borderRadius: rs(999),
    backgroundColor: '#EAE0CE',
  },
  pillTagText: {
    fontSize: fs(10.5),
    fontWeight: '700',
    color: '#5B4C38',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E2D6C1',
    paddingTop: vs(10),
    gap: rs(10),
  },
  footerHeadline: {
    fontSize: fs(12.5),
    fontWeight: '800',
    color: '#2B2318',
  },
  footerSub: {
    fontSize: fs(10),
    fontWeight: '600',
    color: '#756651',
    marginTop: 2,
  },
  sealStamp: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(8),
    borderWidth: 1.8,
    borderColor: '#9E382E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealText: {
    fontSize: fs(10.5),
    fontWeight: '800',
    color: '#9E382E',
    lineHeight: fs(12),
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: rs(8),
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: vs(11),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: fs(13.5),
    fontWeight: '800',
    color: '#FFF',
  },
  closeBtn: {
    paddingHorizontal: rs(16),
    paddingVertical: vs(11),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
});
