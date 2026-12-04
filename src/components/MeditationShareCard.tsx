import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Circle, Path } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import { shareAsync } from 'expo-sharing';
import type { PosterStyleId } from '../types';
import { getSolarTermInfo } from '../utils/solarTerm';
import { getStampById } from '../utils/pilgrimage';
import { POSTER_STYLES } from '../utils/posterStyles';
import {
  computeAverageMeditationMinutes,
  formatMeditationDurationParts,
  getMeditationRankBadge,
  getMeditationShareCopy,
  getMeditationShareQuote,
} from '../utils/meditationShareFormat';
import { fs, rs, vs } from '../theme/responsive';

const ANDROID_APK_URL = 'https://guowubushi.net/download/app-release.apk';

interface MeditationShareCardProps {
  totalMinutes: number;
  sessionCount: number;
  longestSession: number;
  language: string;
  colors: any;
  onClose: () => void;
  todayMinutes?: number;
  selectedStampId?: string;
  initialPosterStyle?: PosterStyleId;
  practitionerBadge?: string | null;
}

/**
 * 东方美学「静坐禅录」分享雅笺（4 套水墨宣纸主题 + 节气印章 + 修行身份徽章）
 */
export const MeditationShareCard: React.FC<MeditationShareCardProps> = ({
  totalMinutes,
  sessionCount,
  longestSession,
  language,
  colors,
  onClose,
  todayMinutes = 0,
  selectedStampId,
  initialPosterStyle = 'xuan_paper',
  practitionerBadge = null,
}) => {
  const viewRef = useRef<View>(null);
  const [posterStyle, setPosterStyle] = useState<PosterStyleId>(initialPosterStyle);
  const [isSharing, setIsSharing] = useState(false);

  const palette = POSTER_STYLES.find((p) => p.id === posterStyle) || POSTER_STYLES[0];
  const copy = getMeditationShareCopy(language);
  const heroParts = formatMeditationDurationParts(totalMinutes, language);
  const longestParts = formatMeditationDurationParts(longestSession, language);
  const avgMinutes = computeAverageMeditationMinutes(totalMinutes, sessionCount);
  const avgParts = formatMeditationDurationParts(avgMinutes, language);
  const todayParts = formatMeditationDurationParts(todayMinutes, language);
  const rankBadge = getMeditationRankBadge(totalMinutes, language);
  const quoteObj = getMeditationShareQuote(totalMinutes, language);

  const now = new Date();
  const solarTerm = getSolarTermInfo(now);
  const stamp = getStampById(selectedStampId);
  const isZh = language === 'zh' || language === 'zh-Hant';
  const isEs = language === 'es';

  const sealText = stamp
    ? isZh
      ? stamp.stampTextZh
      : stamp.stampTextEn
    : copy.defaultSeal;

  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

  const getStyleDisplayName = (st: (typeof POSTER_STYLES)[number]) =>
    isZh ? st.nameZh : isEs ? st.nameEs : st.nameEn;

  const shareMeditation = async () => {
    if (isSharing) return;
    setIsSharing(true);
    Haptics.selectionAsync();
    try {
      await new Promise((resolve) => setTimeout(resolve, 120));
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (!uri) {
        throw new Error('captureRef returned empty URI');
      }
      await shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: copy.shareDialogTitle,
      });
    } catch (error) {
      console.error('Error sharing meditation card:', error);
      const fallbackText = isZh
        ? `我在「过午不食」累计静坐 ${heroParts.compact}（${sessionCount}次，最长 ${longestParts.compact}）。少食知足 · 静坐观心：https://guowubushi.net`
        : isEs
        ? `Llevo ${heroParts.compact} de meditación en NoonFast (${sessionCount} sesiones). https://guowubushi.net`
        : `I've completed ${heroParts.compact} of meditation in NoonFast (${sessionCount} sessions). https://guowubushi.net`;
      try {
        await Share.share({ message: fallbackText });
      } catch {
        // user cancelled
      }
    } finally {
      setIsSharing(false);
    }
  };

  const renderPosterCard = () => (
    <View style={[styles.paper, { backgroundColor: palette.paperBg }]}>
      <View
        style={[
          styles.innerFrame,
          { borderColor: palette.border, backgroundColor: palette.innerBg },
        ]}
      >
        {/* Subtle SVG Ink-Wash Layer: Zen Enso + Distant Mountains + Corner Framing */}
        <Svg
          viewBox="0 0 300 420"
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        >
          {/* Open brushed Enso behind upper hero */}
          <Circle
            cx={222}
            cy={126}
            r={64}
            stroke={palette.titleColor}
            strokeOpacity={0.09}
            strokeWidth={11}
            strokeDasharray="340 62"
            strokeLinecap="round"
            fill="none"
          />
          {/* Subtle distant ink mountain silhouettes above footer */}
          <Path
            d="M 0 338 Q 58 294 128 318 T 250 296 L 300 315 L 300 365 L 0 365 Z"
            fill={palette.titleColor}
            fillOpacity={0.045}
          />
          <Path
            d="M 0 348 Q 85 316 172 336 T 300 322 L 300 365 L 0 365 Z"
            fill={palette.titleColor}
            fillOpacity={0.03}
          />
          {/* Four corner L-bracket accents */}
          <Path
            d="M 10 22 L 10 10 L 22 10 M 278 10 L 290 10 L 290 22 M 10 398 L 10 410 L 22 410 M 278 410 L 290 410 L 290 398"
            stroke={palette.border}
            strokeOpacity={0.65}
            strokeWidth={1.5}
            fill="none"
          />
        </Svg>

        {/* Header Row: Brand + Date/Solar Term + Traditional Vermilion Seal */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={[styles.brandTitle, { color: palette.titleColor }]}>
              {copy.brandTitle}
            </Text>
            <View style={styles.metaLine}>
              <Text style={[styles.dateText, { color: palette.mutedColor }]}>{dateStr}</Text>
              <View style={[styles.termPill, { borderColor: palette.border, backgroundColor: palette.tileBg }]}>
                <Text style={[styles.termText, { color: palette.titleColor }]}>
                  {isZh ? solarTerm.nameZh : solarTerm.nameEn}
                </Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.sealBox,
              { borderColor: palette.sealBorder, backgroundColor: palette.sealBg },
            ]}
          >
            <Text style={[styles.sealText, { color: palette.sealText }]}>{sealText}</Text>
          </View>
        </View>

        {/* Optional Practitioner / Monastery Identity Pill */}
        {practitionerBadge ? (
          <View
            style={[
              styles.affiliationPill,
              { backgroundColor: palette.tileBg, borderColor: palette.border },
            ]}
          >
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[styles.affiliationText, { color: palette.bodyColor }]}
            >
              {practitionerBadge}
            </Text>
          </View>
        ) : null}

        {/* Hero Meditation Duration Block */}
        <View style={styles.heroBlock}>
          <View style={styles.heroEyebrowRow}>
            <Text style={[styles.heroLabel, { color: palette.bodyColor }]}>
              {copy.heroLabel}
            </Text>
            <View
              style={[
                styles.rankChip,
                { borderColor: palette.titleColor + '55', backgroundColor: palette.titleColor + '14' },
              ]}
            >
              <Text style={[styles.rankChipText, { color: palette.titleColor }]}>
                {rankBadge}
              </Text>
            </View>
          </View>

          <View style={styles.heroReadoutLine}>
            {heroParts.hours > 0 ? (
              <>
                <Text style={[styles.heroNumber, { color: palette.numberColor }]}>
                  {heroParts.hours}
                </Text>
                <Text style={[styles.heroUnit, { color: palette.titleColor }]}>
                  {heroParts.hoursUnit}
                </Text>
                {heroParts.minutes > 0 ? (
                  <>
                    <Text
                      style={[
                        styles.heroNumber,
                        styles.heroNumberGap,
                        { color: palette.numberColor },
                      ]}
                    >
                      {heroParts.minutes}
                    </Text>
                    <Text style={[styles.heroUnit, { color: palette.titleColor }]}>
                      {heroParts.shortMinutesUnit}
                    </Text>
                  </>
                ) : null}
              </>
            ) : (
              <>
                <Text style={[styles.heroNumber, { color: palette.numberColor }]}>
                  {heroParts.minutes}
                </Text>
                <Text style={[styles.heroUnit, { color: palette.titleColor }]}>
                  {heroParts.minutesUnit}
                </Text>
              </>
            )}
          </View>

          {todayMinutes > 0 ? (
            <View style={[styles.todayPill, { backgroundColor: palette.tileBg }]}>
              <Text style={[styles.todayPillText, { color: palette.bodyColor }]}>
                {copy.todayPrefix} · {todayParts.compact}
              </Text>
            </View>
          ) : null}
        </View>

        {/* 3-Column Metrics Strip */}
        <View style={styles.metricsRow}>
          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text style={[styles.metricVal, { color: palette.numberColor }]}>
              {sessionCount}
            </Text>
            <Text style={[styles.metricLbl, { color: palette.bodyColor }]}>
              {copy.sessionsLabel}
            </Text>
          </View>

          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text style={[styles.metricVal, { color: palette.numberColor }]}>
              {longestParts.compact}
            </Text>
            <Text style={[styles.metricLbl, { color: palette.bodyColor }]}>
              {copy.longestLabel}
            </Text>
          </View>

          <View style={[styles.metricTile, { backgroundColor: palette.tileBg }]}>
            <Text style={[styles.metricVal, { color: palette.numberColor }]}>
              {avgParts.compact}
            </Text>
            <Text style={[styles.metricLbl, { color: palette.bodyColor }]}>
              {copy.averageLabel}
            </Text>
          </View>
        </View>

        {/* Classical Zen Quote Block */}
        <View style={[styles.quoteBlock, { borderColor: palette.border }]}>
          <Text style={[styles.quoteText, { color: palette.titleColor }]}>
            “{quoteObj.quote}”
          </Text>
          <Text style={[styles.quoteSource, { color: palette.mutedColor }]}>
            —— {quoteObj.source}
          </Text>
        </View>

        {/* Footer Brand + Download QR */}
        <View style={styles.footerRow}>
          <View style={styles.footerLeft}>
            <Text style={[styles.footerHeading, { color: palette.numberColor }]}>
              {copy.footerTagline}
            </Text>
            <Text style={[styles.footerSub, { color: palette.mutedColor }]}>
              guowubushi.net
            </Text>
          </View>
          <View
            style={[
              styles.qrFrame,
              { backgroundColor: palette.qrBg, borderColor: palette.border },
            ]}
          >
            <QRCode
              value={ANDROID_APK_URL}
              size={44}
              color={palette.qrColor}
              backgroundColor={palette.qrBg}
            />
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalSheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {/* High-contrast Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {copy.modalTitle}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeButton, { backgroundColor: colors.backgroundSecondary }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.closeButtonText, { color: colors.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Card Preview */}
            <View style={styles.previewWrap}>{renderPosterCard()}</View>

            {/* 4 Eastern Poster Swatches */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.swatchScroll}
              contentContainerStyle={styles.swatchRow}
            >
              {POSTER_STYLES.map((st) => {
                const active = posterStyle === st.id;
                return (
                  <TouchableOpacity
                    key={st.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setPosterStyle(st.id);
                    }}
                    style={[
                      styles.swatchPill,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active
                          ? colors.primary + '1C'
                          : colors.backgroundSecondary,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.swatchDot,
                        { backgroundColor: st.paperBg, borderColor: st.titleColor },
                      ]}
                    />
                    <Text
                      style={[
                        styles.swatchLabel,
                        { color: active ? colors.primary : colors.text },
                      ]}
                    >
                      {getStyleDisplayName(st)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </ScrollView>

          {/* Bottom Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.cancelBtn,
                { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
              ]}
              onPress={onClose}
              disabled={isSharing}
            >
              <Text style={[styles.cancelBtnText, { color: colors.text }]}>
                {copy.cancelBtn}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.shareBtn,
                { backgroundColor: colors.primary },
              ]}
              onPress={shareMeditation}
              disabled={isSharing}
            >
              {isSharing ? (
                <View style={styles.sharingRow}>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text style={styles.shareBtnText}>{copy.sharingBtn}</Text>
                </View>
              ) : (
                <Text style={styles.shareBtnText}>{copy.shareBtn}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Off-screen opaque capture container */}
      <View ref={viewRef} collapsable={false} style={styles.hiddenCard}>
        {renderPosterCard()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 14, 12, 0.64)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: rs(16),
    paddingVertical: vs(20),
  },
  modalSheet: {
    width: '94%',
    maxWidth: rs(382),
    maxHeight: '92%',
    borderRadius: rs(22),
    borderWidth: 1,
    paddingHorizontal: rs(14),
    paddingTop: vs(14),
    paddingBottom: vs(14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: vs(10) },
    shadowOpacity: 0.28,
    shadowRadius: rs(18),
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(10),
    paddingHorizontal: rs(4),
  },
  modalTitle: {
    fontSize: fs(16),
    fontWeight: '800',
  },
  closeButton: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: vs(4),
  },
  previewWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(10),
  },
  swatchScroll: {
    maxHeight: vs(40),
    marginBottom: vs(10),
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    paddingHorizontal: rs(4),
  },
  swatchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
    borderRadius: rs(10),
    borderWidth: 1,
  },
  swatchDot: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    borderWidth: 1,
  },
  swatchLabel: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: rs(10),
    marginTop: vs(2),
  },
  actionBtn: {
    paddingVertical: vs(12),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
  },
  shareBtn: {
    flex: 1.7,
  },
  cancelBtnText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  shareBtnText: {
    color: '#fff',
    fontSize: fs(14),
    fontWeight: '800',
  },
  sharingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
  },
  hiddenCard: {
    position: 'absolute',
    top: -2400,
    left: 0,
    opacity: 1,
    backgroundColor: 'transparent',
  },
  paper: {
    width: rs(316),
    borderRadius: rs(18),
    padding: rs(11),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: vs(6) },
    shadowOpacity: 0.16,
    shadowRadius: rs(12),
    elevation: 6,
  },
  innerFrame: {
    borderWidth: 1,
    borderRadius: rs(12),
    padding: rs(16),
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: vs(10),
  },
  headerLeft: {
    flex: 1,
    paddingRight: rs(8),
  },
  brandTitle: {
    fontSize: fs(13.5),
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    marginTop: vs(4),
  },
  dateText: {
    fontSize: fs(11),
    fontVariant: ['tabular-nums'],
  },
  termPill: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(6),
    paddingVertical: vs(1.5),
  },
  termText: {
    fontSize: fs(10),
    fontWeight: '700',
  },
  sealBox: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(7),
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: rs(3),
  },
  sealText: {
    fontSize: fs(10.5),
    lineHeight: fs(13),
    fontWeight: '900',
    textAlign: 'center',
  },
  affiliationPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(9),
    paddingVertical: vs(4),
    marginBottom: vs(10),
    maxWidth: '100%',
  },
  affiliationText: {
    fontSize: fs(10.5),
    fontWeight: '600',
  },
  heroBlock: {
    marginBottom: vs(12),
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(2),
  },
  heroLabel: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  rankChip: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(7),
    paddingVertical: vs(2),
  },
  rankChipText: {
    fontSize: fs(10),
    fontWeight: '800',
  },
  heroReadoutLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: vs(2),
  },
  heroNumber: {
    fontSize: fs(38),
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    lineHeight: fs(44),
  },
  heroNumberGap: {
    marginLeft: rs(6),
  },
  heroUnit: {
    fontSize: fs(13.5),
    fontWeight: '700',
    marginLeft: rs(3),
  },
  todayPill: {
    alignSelf: 'flex-start',
    borderRadius: rs(8),
    paddingHorizontal: rs(8),
    paddingVertical: vs(3),
    marginTop: vs(4),
  },
  todayPillText: {
    fontSize: fs(10.5),
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: rs(7),
    marginBottom: vs(12),
  },
  metricTile: {
    flex: 1,
    borderRadius: rs(10),
    paddingVertical: vs(8),
    paddingHorizontal: rs(4),
    alignItems: 'center',
  },
  metricVal: {
    fontSize: fs(14),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricLbl: {
    fontSize: fs(10),
    marginTop: vs(2),
    textAlign: 'center',
  },
  quoteBlock: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: vs(9),
    marginBottom: vs(11),
  },
  quoteText: {
    fontSize: fs(12.5),
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: fs(18),
  },
  quoteSource: {
    fontSize: fs(10),
    textAlign: 'center',
    marginTop: vs(3),
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flex: 1,
    paddingRight: rs(8),
  },
  footerHeading: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  footerSub: {
    fontSize: fs(10),
    marginTop: vs(2),
  },
  qrFrame: {
    padding: rs(4),
    borderRadius: rs(8),
    borderWidth: 1,
  },
});
