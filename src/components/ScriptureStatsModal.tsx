import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import type { Language } from '../i18n/translations';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  getScriptureMeta,
  getScriptureShortLabel,
  type ScriptureTrackId,
  type ScriptureTradition,
} from '../utils/meditationScriptures';
import {
  SCRIPTURE_COMPLETION_THRESHOLD,
  buildScriptureListeningSummary,
  type ScriptureListeningStatsMap,
} from '../utils/scriptureListeningStats';
import {
  PRESET_LITURGIES,
  computeVowProgress,
  createScriptureVow,
  loadScriptureVows,
  saveScriptureVows,
  toZhHantScriptureLiturgyText,
  type LiturgyItem,
  type ScriptureVow,
} from '../utils/scriptureLiturgy';
import { ZenIcon } from './ZenIcon';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { tx, txf } from '../i18n/uiPhrasebook';

interface ScriptureStatsModalProps {
  visible: boolean;
  onClose: () => void;
  statsMap: ScriptureListeningStatsMap;
  colors: Colors;
  language: Language;
  onSelectScripture?: (id: ScriptureTrackId) => void;
  onStartLiturgy?: (items: LiturgyItem[]) => void;
  onOpenVerseSeal?: (id: ScriptureTrackId) => void;
}

const LITURGY_VOWS_TAB_LABELS: Record<Language, string> = {
  zh: '早晚课播单 & 发愿',
  'zh-Hant': '早晚課播單 & 發願',
  en: 'Liturgy & Vows',
  es: 'Liturgia y Votos',
  ja: 'お勤め・発願',
  ko: '예불 · 서원',
  fr: 'Liturgie & Vœux',
  de: 'Liturgie & Gelübde',
  pt: 'Liturgia e Votos',
  ru: 'Обряд и обеты',
  ar: 'الأوراد والنذور',
  it: 'Liturgia e Voti',
  hi: 'नित्य उपासना व संकल्प',
  vi: 'Khóa lễ & Phát nguyện',
  th: 'บทสวดและปณิธาน',
};

export const ScriptureStatsModal: React.FC<ScriptureStatsModalProps> = React.memo(({
  visible,
  onClose,
  statsMap,
  colors,
  language,
  onSelectScripture,
  onStartLiturgy,
  onOpenVerseSeal,
}) => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const posterRef = useRef<View>(null);
  const sharingRef = useRef(false);
  const isMountedRef = useRef(true);
  const [sharing, setSharing] = useState(false);
  const [traditionTab, setTraditionTab] = useState<'all' | ScriptureTradition>('all');
  const [panelTab, setPanelTab] = useState<'leaderboard' | 'liturgy'>('leaderboard');
  const [vows, setVows] = useState<ScriptureVow[]>([]);
  const [vowTrack, setVowTrack] = useState<ScriptureTrackId>('heart_sutra');
  const [vowTarget, setVowTarget] = useState<7 | 21 | 108>(21);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void loadScriptureVows()
      .then((list) => {
        if (active && isMountedRef.current) {
          setVows(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const liturgyTabKey = isHant ? 'zh-Hant' : isZh ? 'zh' : langLower.split('-')[0];
  const liturgyTabLabel = Object.prototype.hasOwnProperty.call(LITURGY_VOWS_TAB_LABELS, liturgyTabKey)
    ? LITURGY_VOWS_TAB_LABELS[liturgyTabKey as Language]
    : LITURGY_VOWS_TAB_LABELS.en;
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
    () =>
      summary.leaderboard.reduce((acc, e) => {
        const count = Number.isFinite(e.completedCount) && e.completedCount >= 0 ? e.completedCount : 0;
        return count > acc ? count : acc;
      }, 1),
    [summary.leaderboard]
  );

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
      if (!isMountedRef.current) return;
      const sharingAvailable = await isAvailableAsync();
      if (!isMountedRef.current) return;
      if (sharingAvailable) {
        await shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: isHant
            ? '分享經典聽經覆蓋打卡海報'
            : isZh
            ? '分享经典听经覆盖打卡海报'
            : tx(language, "Share Scripture Coverage Check-In"),
        });
      } else {
        await Share.share({
          message: `${isHant ? '過午不食 · 佛道經典聽修打卡' : isZh ? '过午不食 · 佛道经典听修打卡' : tx(language, "NoonFast · Classics")} (${summary.coveredClassics}/${summary.totalClassics})`,
        });
      }
    } catch {
      // Ignore share cancellation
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
          styles.overlay,
          {
            paddingLeft: Math.max(rs(12), insets.left),
            paddingRight: Math.max(rs(12), insets.right),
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
              maxWidth: rl.isDualColumn ? Math.min(rl.effectiveContentWidth, 820) : Math.min(rl.width - 24, 420),
              maxHeight: rl.isCompactHeight ? '92%' : '88%',
              paddingBottom: Math.max(vs(14), insets.bottom + vs(8)),
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.divider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, flexShrink: 1, minWidth: 0 }}>
              <ZenIcon name="scroll" size={20} color={colors.primary} />
              <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
                <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                  {isHant
                    ? '經典聽經覆蓋 · 排行榜'
                    : isZh
                    ? '经典听经覆盖 · 排行榜'
                    : isEs
                    ? 'Cobertura y Ranking de Sutras'
                    : tx(language, "Classics Coverage & Leaderboard")}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: fs(11), color: colors.textSecondary }}>
                  {isHant
                    ? `單遍收聽達 ${thresholdPct}% 計完整 1 遍 · 聽次最多居榜首`
                    : isZh
                    ? `单遍收听达 ${thresholdPct}% 计完整 1 遍 · 听次最多居榜首`
                    : isEs
                    ? `≥${thresholdPct}% por vuelta cuenta 1 lectura completa`
                    : txf(language, "≥{0}% completion per loop counts as 1 full listen", thresholdPct)}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, 'Close')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={[styles.closePill, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
            >
              <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.text }}>
                {isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, "Close")}
              </Text>
            </TouchableOpacity>
          </View>

          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(8), marginBottom: vs(10) }}>
            {([
              {
                id: 'leaderboard' as const,
                label: isHant ? '覆蓋與排行榜' : isZh ? '覆盖与排行榜' : tx(language, "Scripture Leaderboard"),
              },
              {
                id: 'liturgy' as const,
                label: `${liturgyTabLabel} (${vows.length})`,
              },
            ]).map((pt) => {
              const active = panelTab === pt.id;
              return (
                <TouchableOpacity
                  key={pt.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={pt.label}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setPanelTab(pt.id);
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: vs(7),
                    borderRadius: rs(10),
                    borderWidth: 1,
                    alignItems: 'center',
                    backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                    borderColor: active ? colors.primary : colors.border,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                    style={{ fontSize: fs(12), fontWeight: '800', color: active ? '#FFF' : colors.textSecondary }}
                  >
                    {pt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: vs(12) }}>
            {panelTab === 'liturgy' ? (
              <View style={{ gap: vs(12) }}>
                <Text style={{ fontSize: fs(13.5), fontWeight: '800', color: colors.text }}>
                  {isHant ? '🕯 預設早晚課功課播單（按遍自動流轉）' : isZh ? '🕯 预设早晚课功课播单（按遍自动流转）' : tx(language, "🕯 Daily Liturgy Playlists")}
                </Text>
                {PRESET_LITURGIES.map((lit) => (
                  <View
                    key={lit.id}
                    style={{
                      borderRadius: rs(14),
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.backgroundSecondary,
                      padding: rs(12),
                      gap: vs(6),
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: rs(8) }}>
                      <Text style={{ fontSize: fs(13.5), fontWeight: '800', color: colors.text, flex: 1 }}>
                        {isZh ? (isHant ? toZhHantScriptureLiturgyText(lit.nameZh) : lit.nameZh) : tx(language, lit.nameEn)}
                      </Text>
                      {onStartLiturgy && (
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={isHant ? '一鍵開課' : isZh ? '一键开课' : tx(language, "Start")}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            onStartLiturgy(lit.items);
                            onClose();
                          }}
                          style={{
                            paddingHorizontal: rs(12),
                            paddingVertical: vs(5),
                            borderRadius: rs(999),
                            backgroundColor: colors.primary,
                          }}
                        >
                          <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: '#FFF' }}>
                            {isHant ? '一鍵開課' : isZh ? '一键开课' : tx(language, "Start")}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <Text style={{ fontSize: fs(11.5), color: colors.textSecondary }}>
                      {isZh ? (isHant ? toZhHantScriptureLiturgyText(lit.subtitleZh) : lit.subtitleZh) : tx(language, lit.subtitleEn)}
                    </Text>
                  </View>
                ))}

                <View style={{ height: 1, backgroundColor: colors.divider, marginVertical: vs(2) }} />

                <Text style={{ fontSize: fs(13.5), fontWeight: '800', color: colors.text }}>
                  {isHant ? '📿 7日 / 21日 / 108遍發願圓滿環' : isZh ? '📿 7日 / 21日 / 108遍发愿圆满环' : tx(language, "📿 Scripture Completion Vow Ring")}
                </Text>
                <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rs(6) }}>
                  {ALL_SCRIPTURE_TRACK_IDS.map((tid) => {
                    const meta = getScriptureMeta(tid);
                    const active = vowTrack === tid;
                    return (
                      <TouchableOpacity
                        key={tid}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={getScriptureShortLabel(meta, language)}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setVowTrack(tid);
                        }}
                        style={{
                          paddingHorizontal: rs(10),
                          paddingVertical: vs(5),
                          borderRadius: rs(999),
                          borderWidth: 1,
                          backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                          borderColor: active ? colors.primary : colors.border,
                        }}
                      >
                        <Text style={{ fontSize: fs(11), fontWeight: active ? '800' : '600', color: active ? colors.primary : colors.textSecondary }}>
                          {getScriptureShortLabel(meta, language)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flexWrap: 'wrap' }}>
                  <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8), flexWrap: 'wrap' }}>
                    {([7, 21, 108] as const).map((cnt) => {
                      const active = vowTarget === cnt;
                      const vowLabel = isHant ? `${cnt} 遍小願` : isZh ? `${cnt} 遍小愿` : txf(language, "{0}x Vow", cnt);
                      return (
                        <TouchableOpacity
                          key={cnt}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={vowLabel}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setVowTarget(cnt);
                          }}
                          style={{
                            paddingHorizontal: rs(12),
                            paddingVertical: vs(6),
                            borderRadius: rs(10),
                            borderWidth: 1,
                            backgroundColor: active ? safeHexAlpha(colors.primary, '1C') : colors.backgroundSecondary,
                            borderColor: active ? colors.primary : colors.border,
                          }}
                        >
                          <Text style={{ fontSize: fs(12), fontWeight: '800', fontVariant: ['tabular-nums'], color: active ? colors.primary : colors.text }}>
                            {vowLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '+ 立願啟修' : isZh ? '+ 立愿启修' : tx(language, "+ Add Vow")}
                    onPress={() => {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                      const nextVow = createScriptureVow(vowTrack, vowTarget, statsMap);
                      setVows((prev) => {
                        const updated = [nextVow, ...prev].slice(0, 12);
                        void saveScriptureVows(updated).catch(() => {});
                        return updated;
                      });
                    }}
                    style={{
                      marginLeft: 'auto',
                      paddingHorizontal: rs(14),
                      paddingVertical: vs(6),
                      borderRadius: rs(10),
                      backgroundColor: '#A93226',
                    }}
                  >
                    <Text style={{ fontSize: fs(12), fontWeight: '800', color: '#FFF' }}>
                      {isHant ? '+ 立願啟修' : isZh ? '+ 立愿启修' : tx(language, "+ Add Vow")}
                    </Text>
                  </TouchableOpacity>
                </View>

                {vows.map((vow) => {
                  const prog = computeVowProgress(vow, statsMap);
                  const meta = getScriptureMeta(vow.trackId);
                  const safeVowPct = Number.isFinite(prog.pct) ? Math.max(0, Math.min(100, Math.round(prog.pct))) : 0;
                  return (
                    <View
                      key={vow.id}
                      style={{
                        borderRadius: rs(12),
                        borderWidth: 1,
                        borderColor: prog.fulfilled ? colors.success : colors.border,
                        backgroundColor: colors.backgroundSecondary,
                        padding: rs(10),
                        gap: vs(6),
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: rs(8) }}>
                        <Text style={{ flex: 1, minWidth: 0, fontSize: fs(12.5), fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] }}>
                          {`${getScriptureShortLabel(meta, language)} · ${prog.completed}/${prog.target} ${isZh ? '遍' : 'x'}`}
                          {prog.fulfilled ? (isHant ? ' · ✨ 圓滿' : isZh ? ' · ✨ 圆满' : tx(language, " · Fulfilled")) : ''}
                        </Text>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={isHant ? '撤願' : isZh ? '撤愿' : tx(language, "Del")}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setVows((prev) => {
                              const next = prev.filter((item) => item.id !== vow.id);
                              void saveScriptureVows(next).catch(() => {});
                              return next;
                            });
                          }}
                        >
                          <Text style={{ fontSize: fs(11), color: colors.textLight }}>{isHant ? '撤願' : isZh ? '撤愿' : tx(language, "Del")}</Text>
                        </TouchableOpacity>
                      </View>
                      <View style={[styles.barTrack, { backgroundColor: colors.divider }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              width: `${safeVowPct}%`,
                              backgroundColor: prog.fulfilled ? colors.success : colors.primary,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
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
                        {isHant ? '過午不食 · 佛道經典聽修打卡' : isZh ? '过午不食 · 佛道经典听修打卡' : isEs ? 'NoonFast · Sutras' : tx(language, "NoonFast · Classics")}
                      </Text>
                    </View>
                    <View style={styles.thresholdBadge}>
                      <Text style={{ fontSize: fs(10), fontWeight: '800', color: '#265947', fontVariant: ['tabular-nums'] }}>
                        {isZh ? `≥${thresholdPct}% = 1遍` : `≥${thresholdPct}% = 1×`}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.kpiRow}>
                    <View style={styles.kpiCell}>
                      <Text style={styles.kpiVal}>{`${summary.coveredClassics}/${summary.totalClassics}`}</Text>
                      <Text style={styles.kpiLbl}>{isHant ? '經典覆蓋部數' : isZh ? '经典覆盖部数' : tx(language, "Classics Covered")}</Text>
                    </View>
                    <View style={styles.kpiCell}>
                      <Text style={styles.kpiVal}>{`${summary.coveragePercent}%`}</Text>
                      <Text style={styles.kpiLbl}>{isHant ? '全藏覆蓋率' : isZh ? '全藏覆盖率' : tx(language, "Coverage %")}</Text>
                    </View>
                    <View style={styles.kpiCell}>
                      <Text style={styles.kpiVal}>{`${summary.totalCompletions}`}</Text>
                      <Text style={styles.kpiLbl}>{isHant ? '累計完整遍數' : isZh ? '累计完整遍数' : tx(language, "Full Passes")}</Text>
                    </View>
                  </View>

                  <View style={styles.splitRow}>
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: '#395A4C' }}>
                      {isZh
                        ? `☸ 佛法 ${summary.buddhistCovered}/${summary.buddhistTotal} 部`
                        : txf(language, "Buddhist {0}/{1}", summary.buddhistCovered, summary.buddhistTotal)}
                    </Text>
                    <Text style={{ fontSize: fs(11), fontWeight: '700', color: '#7D5C25' }}>
                      {isZh
                        ? `☯ 道家 ${summary.daoistCovered}/${summary.daoistTotal} 部`
                        : txf(language, "Daoist {0}/{1}", summary.daoistCovered, summary.daoistTotal)}
                    </Text>
                  </View>

                  <View style={styles.topChampionBanner}>
                    <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: '#FFFFFF' }}>
                      {summary.topTrack && summary.topTrack.completedCount > 0
                        ? isHant
                          ? `🏆 當前榜首：${summary.topTrack.label} · 圓滿 ${summary.topTrack.completedCount} 遍`
                          : isZh
                          ? `🏆 当前榜首：${summary.topTrack.label} · 圆满 ${summary.topTrack.completedCount} 遍`
                          : txf(language, "🏆 #1 Classic: {0} ({1}x)", summary.topTrack.label, summary.topTrack.completedCount)
                        : isHant
                        ? '聽完任意一部經文的 80% 即解鎖榜首勳章'
                        : isZh
                        ? '听完任意一部经文的 80% 即解锁榜首勋章'
                        : tx(language, "Listen ≥80% of any classic to claim #1 Rank")}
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
                  accessibilityRole="button"
                  accessibilityState={{ busy: sharing, disabled: sharing }}
                  accessibilityLabel={isHant ? '生成 / 分享聽經覆蓋打卡海報' : isZh ? '生成 / 分享听经覆盖打卡海报' : isEs ? 'Compartir Logro' : tx(language, "Share Check-In Poster")}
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
                    {isHant ? '生成 / 分享聽經覆蓋打卡海報' : isZh ? '生成 / 分享听经覆盖打卡海报' : isEs ? 'Compartir Logro' : tx(language, "Share Check-In Poster")}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={rl.isDualColumn ? { flex: 1 } : { marginTop: vs(12) }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: vs(8), gap: rs(6) }}>
                  <Text style={{ fontSize: fs(13.5), fontWeight: '800', color: colors.text }}>
                    {isHant ? '全藏經文聽經排行榜' : isZh ? '全藏经文听经排行榜' : isEs ? 'Ranking de Sutras' : tx(language, "Scripture Leaderboard")}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6) }}>
                    {onOpenVerseSeal && (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={isZh ? '一偈印' : tx(language, "Seal")}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          onOpenVerseSeal(summary.topTrack?.trackId || 'heart_sutra');
                        }}
                        style={{
                          paddingHorizontal: rs(8),
                          paddingVertical: vs(3),
                          borderRadius: rs(999),
                          borderWidth: 1,
                          borderColor: '#A93226',
                          backgroundColor: '#A9322614',
                        }}
                      >
                        <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: '#A93226' }}>
                          {isZh ? '一偈印' : tx(language, "Seal")}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(5) }}>
                      {([
                        { id: 'all' as const, zh: '全部', en: 'All', es: 'Todos' },
                        { id: 'buddhist' as const, zh: '佛法', en: 'Buddhist', es: 'Bud.' },
                        { id: 'daoist' as const, zh: '道家', en: 'Daoist', es: 'Tao.' },
                      ]).map((tab) => {
                        const active = traditionTab === tab.id;
                        const tabLabel = isZh ? tab.zh : isEs ? tab.es : tx(language, tab.en);
                        return (
                          <TouchableOpacity
                            key={tab.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={tabLabel}
                            onPress={() => {
                              Haptics.selectionAsync().catch(() => {});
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
                              {tabLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>

                <View style={{ gap: vs(6) }}>
                  {filteredLeaderboard.map((entry) => {
                    const rankBadge =
                      entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `${entry.rank}`;
                    const rawRatio =
                      entry.completedCount > 0
                        ? Math.max(0.12, entry.completedCount / maxCount)
                        : (Number.isFinite(entry.bestCoveragePct) ? entry.bestCoveragePct : 0) / 100 * 0.1;
                    const barPct = Number.isFinite(rawRatio) ? Math.max(0, Math.min(100, Math.round(rawRatio * 100))) : 0;

                    return (
                      <TouchableOpacity
                        key={entry.trackId}
                        accessibilityRole="button"
                        accessibilityLabel={isZh ? entry.titleZh : entry.label}
                        activeOpacity={onSelectScripture ? 0.78 : 1}
                        onPress={() => {
                          if (!onSelectScripture) return;
                          Haptics.selectionAsync().catch(() => {});
                          onSelectScripture(entry.trackId);
                          onClose();
                        }}
                        style={[
                          styles.rankRow,
                          {
                            backgroundColor: entry.rank === 1 && entry.completedCount > 0
                              ? safeHexAlpha(colors.primary, '12')
                              : colors.backgroundSecondary,
                            borderColor: entry.rank === 1 && entry.completedCount > 0
                              ? safeHexAlpha(colors.primary, '55')
                              : colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.rankNum, { color: colors.text }]}>{rankBadge}</Text>
                        <View style={{ flex: 1, flexShrink: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(6) }}>
                            <Text numberOfLines={1} style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.text, flex: 1 }}>
                              {isZh ? entry.titleZh : entry.label}
                            </Text>
                            <Text style={{ fontSize: fs(12), fontWeight: '800', fontVariant: ['tabular-nums'], color: entry.completedCount > 0 ? colors.primary : colors.textSecondary, flexShrink: 0 }}>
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
                                  width: `${barPct}%`,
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
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});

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
    minWidth: 0,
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
    fontVariant: ['tabular-nums'],
  },
  kpiLbl: {
    fontSize: fs(9.5),
    color: '#5B6258',
    marginTop: vs(2),
    textAlign: 'center',
  },
  splitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: rs(8),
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
    fontVariant: ['tabular-nums'],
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
