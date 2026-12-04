import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import type { Language } from '../i18n/translations';
import type { ScriptureTrackId, ScriptureTradition } from '../utils/meditationScriptures';
import {
  SCRIPTURE_COMPLETION_THRESHOLD,
  buildScriptureListeningSummary,
  type ScriptureListeningStatsMap,
} from '../utils/scriptureListeningStats';
import { ZenIcon } from './ZenIcon';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';

interface ScriptureStatsModalProps {
  visible: boolean;
  onClose: () => void;
  statsMap: ScriptureListeningStatsMap;
  colors: any;
  language: Language;
  onSelectScripture?: (id: ScriptureTrackId) => void;
}

export const ScriptureStatsModal: React.FC<ScriptureStatsModalProps> = ({
  visible,
  onClose,
  statsMap,
  colors,
  language,
  onSelectScripture,
}) => {
  const rl = useResponsiveLayout();
  const posterRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);
  const [traditionTab, setTraditionTab] = useState<'all' | ScriptureTradition>('all');

  const isZh = language === 'zh' || language === 'zh-Hant';
  const isEs = language === 'es';
  const thresholdPct = Math.round(SCRIPTURE_COMPLETION_THRESHOLD * 100);

  const summary = useMemo(
    () => buildScriptureListeningSummary(statsMap, language),
    [statsMap, language]
  );

  const filteredLeaderboard = useMemo(() => {
    if (traditionTab === 'all') return summary.leaderboard;
    return summary.leaderboard.filter((e) => e.tradition === traditionTab);
  }, [summary.leaderboard, traditionTab]);

  const maxCount = useMemo(
    () => Math.max(1, ...summary.leaderboard.map((e) => e.completedCount)),
    [summary.leaderboard]
  );

  const handleShare = async () => {
    if (sharing || !posterRef.current) return;
    Haptics.selectionAsync();
    setSharing(true);
    try {
      const uri = await captureRef(posterRef.current, {
        format: 'png',
        quality: 0.95,
      });
      if (await isAvailableAsync()) {
        await shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: isZh ? '分享经典听经覆盖打卡海报' : 'Share Scripture Coverage Check-In',
        });
      }
    } catch {
      // Ignore share cancellation
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.primary + '44',
              maxWidth: rl.isDualColumn ? Math.min(rl.effectiveContentWidth, 820) : Math.min(rl.width - 24, 420),
              maxHeight: rl.isCompactHeight ? '92%' : '88%',
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.divider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, flexShrink: 1 }}>
              <ZenIcon name="scroll" size={20} color={colors.primary} />
              <View style={{ flex: 1, flexShrink: 1 }}>
                <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                  {isZh
                    ? '经典听经覆盖 · 排行榜'
                    : isEs
                    ? 'Cobertura y Ranking de Sutras'
                    : 'Classics Coverage & Leaderboard'}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: fs(11), color: colors.textSecondary }}>
                  {isZh
                    ? `单遍收听达 ${thresholdPct}% 计完整 1 遍 · 听次最多居榜首`
                    : isEs
                    ? `≥${thresholdPct}% por vuelta cuenta 1 lectura completa`
                    : `≥${thresholdPct}% completion per loop counts as 1 full listen`}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closePill, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
            >
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.text }}>
                {isZh ? '关闭' : isEs ? 'Cerrar' : 'Close'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: vs(12) }}>
            <View style={rl.isDualColumn ? { flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' } : undefined}>
              <View style={rl.isDualColumn ? { flex: 1 } : undefined}>
                <View
                  ref={posterRef}
                  collapsable={false}
                  style={[styles.posterCard, { backgroundColor: '#FAF7F0', borderColor: '#D6CEBA' }]}
                >
                  <View style={styles.posterTop}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6) }}>
                      <ZenIcon name="lotus" size={17} color="#265947" />
                      <Text style={{ fontSize: fs(13), fontWeight: '800', color: '#265947' }}>
                        {isZh ? '过午不食 · 佛道经典听修打卡' : isEs ? 'NoonFast · Sutras' : 'NoonFast · Classics'}
                      </Text>
                    </View>
                    <View style={styles.thresholdBadge}>
                      <Text style={{ fontSize: fs(10), fontWeight: '800', color: '#265947' }}>
                        {`≥${thresholdPct}% = 1遍`}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.kpiRow}>
                    <View style={styles.kpiCell}>
                      <Text style={styles.kpiVal}>{`${summary.coveredClassics}/${summary.totalClassics}`}</Text>
                      <Text style={styles.kpiLbl}>{isZh ? '经典覆盖部数' : 'Classics Covered'}</Text>
                    </View>
                    <View style={styles.kpiCell}>
                      <Text style={styles.kpiVal}>{`${summary.coveragePercent}%`}</Text>
                      <Text style={styles.kpiLbl}>{isZh ? '全藏覆盖率' : 'Coverage %'}</Text>
                    </View>
                    <View style={styles.kpiCell}>
                      <Text style={styles.kpiVal}>{`${summary.totalCompletions}`}</Text>
                      <Text style={styles.kpiLbl}>{isZh ? '累计完整遍数' : 'Full Passes'}</Text>
                    </View>
                  </View>

                  <View style={styles.splitRow}>
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: '#395A4C' }}>
                      {isZh
                        ? `☸ 佛法 ${summary.buddhistCovered}/${summary.buddhistTotal} 部`
                        : `Buddhist ${summary.buddhistCovered}/${summary.buddhistTotal}`}
                    </Text>
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: '#7D5C25' }}>
                      {isZh
                        ? `☯ 道家 ${summary.daoistCovered}/${summary.daoistTotal} 部`
                        : `Daoist ${summary.daoistCovered}/${summary.daoistTotal}`}
                    </Text>
                  </View>

                  <View style={styles.topChampionBanner}>
                    <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: '#FFFFFF' }}>
                      {summary.topTrack && summary.topTrack.completedCount > 0
                        ? isZh
                          ? `🏆 当前榜首：${summary.topTrack.label} · 圆满 ${summary.topTrack.completedCount} 遍`
                          : `🏆 #1 Classic: ${summary.topTrack.label} (${summary.topTrack.completedCount}x)`
                        : isZh
                        ? '听完任意一部经文的 80% 即解锁榜首勋章'
                        : 'Listen ≥80% of any classic to claim #1 Rank'}
                    </Text>
                  </View>

                  <View style={styles.sealGrid}>
                    {summary.leaderboard.map((item) => (
                      <View
                        key={item.trackId}
                        style={[
                          styles.sealChip,
                          {
                            backgroundColor: item.covered ? '#265947' : '#EFE8D8',
                            borderColor: item.covered ? '#265947' : '#D5CCB9',
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: fs(10),
                            fontWeight: item.covered ? '800' : '600',
                            color: item.covered ? '#FFFFFF' : '#6A6558',
                          }}
                        >
                          {item.label}
                          {item.completedCount > 0 ? ` ×${item.completedCount}` : ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleShare}
                  disabled={sharing}
                  style={[styles.shareBtn, { backgroundColor: colors.primary }]}
                >
                  {sharing ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <ZenIcon name="share" size={16} color="#FFF" />
                  )}
                  <Text style={{ fontSize: fs(13.5), fontWeight: '800', color: '#FFFFFF' }}>
                    {isZh ? '生成 / 分享听经覆盖打卡海报' : isEs ? 'Compartir Logro' : 'Share Check-In Poster'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={rl.isDualColumn ? { flex: 1 } : { marginTop: vs(12) }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: vs(8), gap: rs(6) }}>
                  <Text style={{ fontSize: fs(13.5), fontWeight: '800', color: colors.text }}>
                    {isZh ? '全藏经文听经排行榜' : isEs ? 'Ranking de Sutras' : 'Scripture Leaderboard'}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: rs(5) }}>
                    {([
                      { id: 'all' as const, zh: '全部', en: 'All', es: 'Todos' },
                      { id: 'buddhist' as const, zh: '佛法', en: 'Buddhist', es: 'Bud.' },
                      { id: 'daoist' as const, zh: '道家', en: 'Daoist', es: 'Tao.' },
                    ]).map((tab) => {
                      const active = traditionTab === tab.id;
                      return (
                        <TouchableOpacity
                          key={tab.id}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setTraditionTab(tab.id);
                          }}
                          style={{
                            paddingHorizontal: rs(8),
                            paddingVertical: vs(3),
                            borderRadius: rs(999),
                            borderWidth: 1,
                            backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                            borderColor: active ? colors.primary : colors.border,
                          }}
                        >
                          <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: active ? '#FFF' : colors.textSecondary }}>
                            {isZh ? tab.zh : isEs ? tab.es : tab.en}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={{ gap: vs(6) }}>
                  {filteredLeaderboard.map((entry) => {
                    const rankBadge =
                      entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `${entry.rank}`;
                    const barRatio =
                      entry.completedCount > 0
                        ? Math.max(0.12, entry.completedCount / maxCount)
                        : entry.bestCoveragePct / 100 * 0.1;

                    return (
                      <TouchableOpacity
                        key={entry.trackId}
                        activeOpacity={onSelectScripture ? 0.78 : 1}
                        onPress={() => {
                          if (!onSelectScripture) return;
                          Haptics.selectionAsync();
                          onSelectScripture(entry.trackId);
                          onClose();
                        }}
                        style={[
                          styles.rankRow,
                          {
                            backgroundColor: entry.rank === 1 && entry.completedCount > 0
                              ? colors.primary + '12'
                              : colors.backgroundSecondary,
                            borderColor: entry.rank === 1 && entry.completedCount > 0
                              ? colors.primary + '55'
                              : colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.rankNum, { color: colors.text }]}>{rankBadge}</Text>
                        <View style={{ flex: 1, flexShrink: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(6) }}>
                            <Text numberOfLines={1} style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                              {entry.titleZh}
                            </Text>
                            <Text style={{ fontSize: fs(12), fontWeight: '800', color: entry.completedCount > 0 ? colors.primary : colors.textSecondary, flexShrink: 0 }}>
                              {entry.completedCount > 0
                                ? isZh
                                  ? `${entry.completedCount} 遍`
                                  : `${entry.completedCount}x`
                                : isZh
                                ? `最高 ${entry.bestCoveragePct}%`
                                : `${entry.bestCoveragePct}%`}
                            </Text>
                          </View>
                          <View style={[styles.barTrack, { backgroundColor: colors.divider }]}>
                            <View
                              style={[
                                styles.barFill,
                                {
                                  width: `${Math.min(100, Math.round(barRatio * 100))}%`,
                                  backgroundColor: entry.completedCount > 0 ? colors.primary : colors.textLight,
                                },
                              ]}
                            />
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.56)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(12),
  },
  sheet: {
    width: '100%',
    borderRadius: rs(22),
    padding: rs(14),
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: vs(10),
    marginBottom: vs(10),
    borderBottomWidth: 1,
    gap: rs(8),
  },
  title: {
    fontSize: fs(15.5),
    fontWeight: '800',
  },
  closePill: {
    paddingHorizontal: rs(12),
    paddingVertical: vs(5),
    borderRadius: rs(999),
    borderWidth: 1,
    flexShrink: 0,
  },
  posterCard: {
    borderRadius: rs(16),
    padding: rs(14),
    borderWidth: 1,
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(10),
  },
  thresholdBadge: {
    backgroundColor: '#E5DFCE',
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
    borderRadius: rs(8),
  },
  kpiRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(10),
  },
  kpiCell: {
    flex: 1,
    backgroundColor: '#EFE9DB',
    borderRadius: rs(10),
    paddingVertical: vs(8),
    paddingHorizontal: rs(6),
    alignItems: 'center',
  },
  kpiVal: {
    fontSize: fs(16.5),
    fontWeight: '900',
    color: '#265947',
  },
  kpiLbl: {
    fontSize: fs(9.5),
    color: '#5B6258',
    marginTop: vs(2),
    textAlign: 'center',
  },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: vs(8),
  },
  topChampionBanner: {
    backgroundColor: '#265947',
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
    marginBottom: vs(10),
    alignItems: 'center',
  },
  sealGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(5),
  },
  sealChip: {
    paddingHorizontal: rs(7),
    paddingVertical: vs(3),
    borderRadius: rs(8),
    borderWidth: 1,
  },
  shareBtn: {
    marginTop: vs(10),
    borderRadius: rs(12),
    paddingVertical: vs(11),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(8),
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    paddingHorizontal: rs(10),
    paddingVertical: vs(8),
    borderRadius: rs(12),
    borderWidth: 1,
  },
  rankNum: {
    width: rs(24),
    fontSize: fs(13),
    fontWeight: '800',
    textAlign: 'center',
  },
  barTrack: {
    height: vs(5),
    borderRadius: rs(3),
    marginTop: vs(5),
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: rs(3),
  },
});
