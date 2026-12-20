import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import {
  getPhysiologicalTimelineProgress,
  toZhHantPhysiologicalText,
  type PhysiologicalNodeId,
} from '../utils/physiologicalTimeline';
import {
  localizePhysiologicalNode,
  localizePhysiologicalStatusTag,
} from '../utils/physiologicalTimelineLocale';
import { localizeOmadSafetyCopy } from '../utils/omadSafetyLocale';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';

interface PhysiologicalTimelineCardProps {
  elapsedHours: number;
  targetDurationHours?: number;
}

/**
 * Interactive 5-node physiological stage bar (0h, 4h, 10h, 12h, 16h) showing
 * exact countdown to the next milestone plus trilingual science & Eastern rhythm notes.
 */
export const PhysiologicalTimelineCard: React.FC<PhysiologicalTimelineCardProps> = React.memo(({
  elapsedHours,
  targetDurationHours = 16,
}) => {
  const { colors, language } = useApp();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#265947';

  const safeElapsedHours = Number.isFinite(elapsedHours) && elapsedHours >= 0 ? elapsedHours : 0;
  const safeTargetHours =
    Number.isFinite(targetDurationHours) && targetDurationHours > 0
      ? Math.round(targetDurationHours)
      : 16;

  const progress = getPhysiologicalTimelineProgress(safeElapsedHours, safeTargetHours);
  const omadCopy = localizeOmadSafetyCopy(language);
  const safePct = Number.isFinite(progress.overallProgressPct)
    ? Math.max(0, Math.min(100, Math.round(progress.overallProgressPct)))
    : 0;
  const [selectedId, setSelectedId] = useState<PhysiologicalNodeId>(progress.activeNode.id);

  useEffect(() => {
    setSelectedId(progress.activeNode.id);
  }, [progress.activeNode.id]);

  const inspectedNode =
    progress.nodes.find((n) => n.id === selectedId) || progress.activeNode;
  const localizedInspected = localizePhysiologicalNode(inspectedNode, language);

  const zhText = (s: string) => (isHant ? toZhHantPhysiologicalText(s) : s);

  const getTitle = (n: typeof inspectedNode) =>
    localizePhysiologicalNode(n, language).title;
  const getSubtitle = (n: typeof inspectedNode) =>
    localizePhysiologicalNode(n, language).subtitle;

  const safeHoursToNext =
    Number.isFinite(progress.hoursToNext) ? Math.max(0, Math.floor(progress.hoursToNext)) : 0;
  const safeMinutesToNext =
    Number.isFinite(progress.minutesToNext) ? Math.max(0, Math.floor(progress.minutesToNext)) : 0;

  const nextText = progress.nextNode
    ? isHant
      ? `距下一階段「${zhText(progress.nextNode.titleZh)}」還剩 ${
          safeHoursToNext > 0 ? `${safeHoursToNext}小時` : ''
        }${safeMinutesToNext}分鐘`
      : isZh
      ? `距下一阶段「${progress.nextNode.titleZh}」还剩 ${
          safeHoursToNext > 0 ? `${safeHoursToNext}小时` : ''
        }${safeMinutesToNext}分钟`
      : isEs
      ? `Siguiente hito (${progress.nextNode.titleEs}) en ${
          safeHoursToNext > 0 ? `${safeHoursToNext}h ` : ''
        }${safeMinutesToNext}m`
      : txf(
          language,
          "Next milestone ({0}) in {1}{2}m",
          localizePhysiologicalNode(progress.nextNode, language).title,
          safeHoursToNext > 0 ? `${safeHoursToNext}h ` : '',
          safeMinutesToNext
        )
    : isHant
    ? `已達 16h 自噬深化窗口 · 今日目標 ${safeTargetHours}h`
    : isZh
    ? `已达 16h 自噬深化窗口 · 今日目标 ${safeTargetHours}h`
    : isEs
    ? `Ventana de autofagia 16h alcanzada · Meta ${safeTargetHours}h`
    : txf(language, "Deep 16h autophagy window reached · Goal {0}h", safeTargetHours);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.backgroundSecondary,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text
          accessibilityRole="header"
          style={[styles.headerTitle, { color: colors.text }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
        >
          {isHant
            ? `🧬 身體代謝節律 (${safeElapsedHours.toFixed(1)}h)`
            : isZh
            ? `🧬 身体代谢节律 (${safeElapsedHours.toFixed(1)}h)`
            : isEs
            ? `🧬 Ritmo Metabólico (${safeElapsedHours.toFixed(1)}h)`
            : txf(language, "🧬 Body Stage Timeline ({0}h)", safeElapsedHours.toFixed(1))}
        </Text>
        <View style={[styles.pctBadge, { backgroundColor: safeHexAlpha(primaryHex, '1C') }]}>
          <Text style={[styles.pctBadgeText, { color: colors.primary }]} numberOfLines={1}>
            {safePct}%
          </Text>
        </View>
      </View>

      <Text style={[styles.nextCountdown, { color: colors.primary }]}>
        ⏱ {nextText}
      </Text>

      {/* 5-node interactive progress track */}
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: safePct }}
        style={styles.trackWrapper}
      >
        <View style={[styles.trackLineBg, { backgroundColor: colors.border }]} />
        <View
          style={[
            styles.trackLineFill,
            {
              backgroundColor: colors.primary,
              width: `${Math.max(4, Math.round(safePct * 0.84))}%`,
            },
          ]}
        />
        <View accessibilityRole="tablist" style={styles.nodesRow}>
          {progress.nodes.map((node, index) => {
            const reached = safeElapsedHours >= node.hourThreshold;
            const isActive = index === progress.activeNodeIndex;
            const isSelected = node.id === inspectedNode.id;

            return (
              <TouchableOpacity
                key={node.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${node.id} · ${getSubtitle(node)}`}
                style={styles.nodeItem}
                activeOpacity={0.75}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedId(node.id);
                }}
              >
                <View
                  style={[
                    styles.nodeCircle,
                    {
                      backgroundColor: reached ? colors.primary : colors.card,
                      borderColor: isSelected
                        ? colors.text
                        : isActive
                        ? colors.primary
                        : reached
                        ? colors.primary
                        : colors.border,
                      borderWidth: isSelected ? 2 : 1.5,
                    },
                  ]}
                >
                  <Text style={styles.nodeIcon}>{node.icon}</Text>
                </View>
                <Text
                  style={[
                    styles.nodeHour,
                    {
                      color: isSelected || reached ? colors.primary : colors.textSecondary,
                      fontWeight: isSelected ? '800' : '600',
                    },
                  ]}
                >
                  {node.id}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                  style={[
                    styles.nodeShortTitle,
                    { color: isSelected ? colors.text : colors.textSecondary },
                  ]}
                >
                  {getSubtitle(node)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Detail panel for the inspected physiological node */}
      <View
        style={[
          styles.detailBox,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.detailTitleRow}>
          <Text style={[styles.detailTitle, { color: colors.text }]} numberOfLines={2}>
            {inspectedNode.icon} {inspectedNode.hourThreshold}h · {getTitle(inspectedNode)}
          </Text>
          {safeElapsedHours >= inspectedNode.hourThreshold ? (
            <Text style={[styles.statusTag, { color: colors.success }]} numberOfLines={1}>
              {localizePhysiologicalStatusTag(true, language)}
            </Text>
          ) : (
            <Text style={[styles.statusTag, { color: colors.textSecondary }]} numberOfLines={1}>
              {localizePhysiologicalStatusTag(false, language)}
            </Text>
          )}
        </View>

        <Text style={[styles.detailBody, { color: colors.textSecondary }]}>
          {localizedInspected.science}
        </Text>
        <Text style={[styles.easternLine, { color: colors.primary }]}>
          🎋 {localizedInspected.eastern}
        </Text>
        <Text style={[styles.tipLine, { color: colors.text }]}>
          💡 {localizedInspected.tip}
        </Text>
      </View>

      {(safeTargetHours >= 20 || safeElapsedHours >= 18) && (
        <View
          style={[
            styles.extendedZoneBox,
            {
              backgroundColor: safeHexAlpha(
                safeElapsedHours >= 24 ? colors.success : colors.warning,
                '14',
                safeElapsedHours >= 24 ? '#2E7D32' : '#C48329'
              ),
              borderColor: safeHexAlpha(
                safeElapsedHours >= 24 ? colors.success : colors.warning,
                '44',
                safeElapsedHours >= 24 ? '#2E7D32' : '#C48329'
              ),
            },
          ]}
        >
          <Text
            style={[
              styles.extendedZoneTitle,
              { color: safeElapsedHours >= 24 ? colors.success : colors.warning },
            ]}
          >
            {safeElapsedHours >= 24 ? omadCopy.zone24hReachedTitle : omadCopy.zone20hTitle}
          </Text>
          <Text style={[styles.extendedZoneBody, { color: colors.textSecondary }]}>
            {omadCopy.zone24hBody}
          </Text>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(12),
    marginBottom: vs(10),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
  },
  extendedZoneBox: {
    marginTop: vs(8),
    borderRadius: rs(10),
    borderWidth: 1,
    padding: rs(10),
  },
  extendedZoneTitle: {
    fontSize: fs(12),
    fontWeight: '800',
    marginBottom: vs(3),
  },
  extendedZoneBody: {
    fontSize: fs(11.5),
    lineHeight: fs(16),
  },
  headerTitle: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontSize: fs(13),
    fontWeight: '800',
  },
  pctBadge: {
    flexShrink: 0,
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
    borderRadius: rs(99),
  },
  pctBadgeText: {
    fontSize: fs(11),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  nextCountdown: {
    fontSize: fs(11.5),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: vs(4),
    marginBottom: vs(10),
  },
  trackWrapper: {
    position: 'relative',
    marginBottom: vs(10),
  },
  trackLineBg: {
    position: 'absolute',
    top: rs(16),
    left: '8%',
    right: '8%',
    height: 3,
    borderRadius: 2,
  },
  trackLineFill: {
    position: 'absolute',
    top: rs(16),
    left: '8%',
    maxWidth: '84%',
    height: 3,
    borderRadius: 2,
  },
  nodesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nodeItem: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: rs(2),
    alignItems: 'center',
  },
  nodeCircle: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeIcon: {
    fontSize: fs(14),
  },
  nodeHour: {
    fontSize: fs(10.5),
    fontVariant: ['tabular-nums'],
    marginTop: vs(4),
  },
  nodeShortTitle: {
    fontSize: fs(9.5),
    marginTop: vs(1),
  },
  detailBox: {
    borderRadius: rs(10),
    borderWidth: 1,
    padding: rs(10),
    gap: vs(4),
  },
  detailTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
  },
  detailTitle: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontSize: fs(12.5),
    fontWeight: '800',
  },
  statusTag: {
    flexShrink: 0,
    fontSize: fs(11),
    fontWeight: '700',
  },
  detailBody: {
    fontSize: fs(11.5),
    lineHeight: fs(16),
  },
  easternLine: {
    fontSize: fs(11.5),
    fontWeight: '600',
    lineHeight: fs(16),
  },
  tipLine: {
    fontSize: fs(11),
    lineHeight: fs(15.5),
    opacity: 0.9,
  },
});
