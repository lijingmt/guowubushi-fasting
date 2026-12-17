import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Pressable, Modal, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { safeHexAlpha } from '../theme/colors';
import { useResponsiveLayout } from '../theme/responsive';
import { Card } from '../components/Card';
import { isChineseLanguage, parseLocalDate } from '../utils/date';
import { formatFastTimestamp, validateEditedFastingWindow } from '../utils/fastingEdit';
import { formatMeditationDurationParts } from '../utils/meditationShareFormat';
import type { FastingSession } from '../types';
import { tx } from '../i18n/uiPhrasebook';

type HistoryFilter = 'all' | 'checkins' | 'fasts';

const INITIAL_CHECKIN_LIMIT = 60;

const ZH_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ES_WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const HistoryScreen: React.FC = React.memo(() => {
  const rl = useResponsiveLayout();
  const { checkInRecords, fastingSessions, updateFastingSessionTimes, refreshStats, colors, t, language } = useApp();
  const insets = useSafeAreaInsets();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [showAllCheckIns, setShowAllCheckIns] = useState(false);
  const [editingFast, setEditingFast] = useState<FastingSession | null>(null);
  const [editStartMs, setEditStartMs] = useState(0);
  const [editEndMs, setEditEndMs] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const savingEditRef = useRef(false);
  const refreshingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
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
      /* ignore transient refresh errors */
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [refreshStats]);

  const sortedFastSessions = useMemo(
    () =>
      [...fastingSessions]
        .filter((s) => s.status === 'completed')
        .sort((a, b) => {
          const aEnd = Number.isFinite(a.completedAt)
            ? (a.completedAt as number)
            : Number.isFinite(a.endTime)
            ? a.endTime
            : 0;
          const bEnd = Number.isFinite(b.completedAt)
            ? (b.completedAt as number)
            : Number.isFinite(b.endTime)
            ? b.endTime
            : 0;
          return bEnd - aEnd;
        })
        .slice(0, 30),
    [fastingSessions]
  );

  const sortedRecords = useMemo(
    () =>
      [...checkInRecords].sort((a, b) =>
        typeof b?.date === 'string' && typeof a?.date === 'string'
          ? b.date.localeCompare(a.date)
          : String(b?.date || '').localeCompare(String(a?.date || ''))
      ),
    [checkInRecords]
  );

  const intlDateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(language, {
        month: 'short',
        day: 'numeric',
        weekday: 'short',
      });
    } catch {
      return null;
    }
  }, [language]);

  const formatDate = useCallback(
    (dateStr: string) => {
      try {
        const d = parseLocalDate(dateStr);
        if (Number.isNaN(d.getTime())) return dateStr;
        const month = d.getMonth() + 1;
        const day = d.getDate();
        const dow = d.getDay();
        if (isZh) {
          return `${month}月${day}日 ${ZH_WEEKDAYS[dow]}`;
        }
        if (isEs) {
          return `${day}/${month} · ${ES_WEEKDAYS[dow]}`;
        }
        try {
          if (intlDateFormatter) {
            return intlDateFormatter.format(d);
          }
          return `${EN_MONTHS[d.getMonth()]} ${day} · ${EN_WEEKDAYS[dow]}`;
        } catch {
          return `${EN_MONTHS[d.getMonth()]} ${day} · ${EN_WEEKDAYS[dow]}`;
        }
      } catch {
        return dateStr;
      }
    },
    [isZh, isEs, intlDateFormatter]
  );

  const showFasts = filter === 'all' || filter === 'fasts';
  const showCheckIns = filter === 'all' || filter === 'checkins';
  const displayedRecords = showAllCheckIns
    ? sortedRecords
    : sortedRecords.slice(0, INITIAL_CHECKIN_LIMIT);

  return (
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
          paddingLeft: Math.max(rl.horizontalPadding, insets.left),
          paddingRight: Math.max(rl.horizontalPadding, insets.right),
          paddingBottom: insets.bottom + 28,
          maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
        },
      ]}
    >
      {/* Filter tabs */}
      <View
        accessibilityRole="tablist"
        style={[styles.filterBar, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
      >
        {(
          [
            { id: 'all' as HistoryFilter, label: isZh ? '全部' : tx(language, 'All') },
            {
              id: 'checkins' as HistoryFilter,
              label: `${isZh ? '打卡' : tx(language, 'Check-ins')} (${sortedRecords.length})`,
            },
            {
              id: 'fasts' as HistoryFilter,
              label: `${isHant ? '斷食' : isZh ? '断食' : tx(language, 'Fasts')} (${sortedFastSessions.length})`,
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setFilter(tab.id);
              }}
              style={[
                styles.filterTab,
                active && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[styles.filterTabText, { color: active ? '#FFF' : colors.textSecondary }]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        style={
          rl.isDualColumn && showFasts && showCheckIns && sortedFastSessions.length > 0
            ? { flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }
            : undefined
        }
      >
      {showFasts && sortedFastSessions.length > 0 && (
        <View style={rl.isDualColumn && showCheckIns ? { flex: 1, minWidth: 0, marginBottom: 20 } : { marginBottom: 20 }}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text, fontSize: 20, marginBottom: 10 }]}>
            {isHant ? '⏱️ 單次斷食歷史（可改起止時間）' : isZh ? '⏱️ 单次断食历史（可改起止时间）' : isEs ? '⏱️ Historial de Ayunos (Editable)' : tx(language, "⏱️ Fasting Sessions (Editable)")}
          </Text>
          {sortedFastSessions.map((session) => {
            const actualEnd = Number.isFinite(session.completedAt)
              ? (session.completedAt as number)
              : Number.isFinite(session.endTime)
              ? session.endTime
              : Date.now();
            const safeStart = Number.isFinite(session.startTime)
              ? session.startTime
              : Math.max(0, actualEnd - 3600000);
            const rawMin =
              typeof session.actualDurationMinutes === 'number' &&
              Number.isFinite(session.actualDurationMinutes) &&
              session.actualDurationMinutes > 0
                ? session.actualDurationMinutes
                : Math.round((actualEnd - safeStart) / 60000);
            const totalMin = Number.isFinite(rawMin) ? Math.max(1, rawMin) : 1;
            return (
              <Card key={session.id} style={styles.recordCard}>
                <View style={[styles.recordHeader, { gap: 8 }]}>
                  <View style={{ flex: 1, minWidth: 0, paddingRight: 4 }}>
                    <Text style={[styles.recordDate, { color: colors.text }]}>
                      {formatMeditationDurationParts(totalMin, language).compact}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2, fontVariant: ['tabular-nums'] }}>
                      {`${formatFastTimestamp(safeStart, isZh)} → ${formatFastTimestamp(actualEnd, isZh)}`}
                    </Text>
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '修改斷食時間' : isZh ? '修改断食时间' : tx(language, '✏️ Edit')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setEditingFast(session);
                      setEditStartMs(safeStart);
                      setEditEndMs(actualEnd);
                    }}
                    style={{
                      flexShrink: 0,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: safeHexAlpha(colors.primary, '44'),
                      backgroundColor: safeHexAlpha(colors.primary, '12'),
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }} numberOfLines={1}>
                      {isHant ? '✏️ 改時間' : isZh ? '✏️ 改时间' : tx(language, "✏️ Edit")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {showFasts && !showCheckIns && sortedFastSessions.length === 0 && (
        <Card style={styles.emptyCard}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {isHant ? '暫無完成的單次斷食記錄' : isZh ? '暂无完成的单次断食记录' : tx(language, 'No completed fasting sessions yet')}
          </Text>
        </Card>
      )}

      {showCheckIns && (
        <View style={rl.isDualColumn && showFasts && sortedFastSessions.length > 0 ? { flex: 1, minWidth: 0 } : undefined}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t.checkInHistory}</Text>

          {sortedRecords.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t.noCheckInRecords}</Text>
              <Text style={[styles.emptyHint, { color: colors.textLight }]}>{t.startFirstDay}</Text>
            </Card>
          ) : (
            <>
              {displayedRecords.map((record) => (
                <Card key={record.id} style={styles.recordCard}>
                  <View style={[styles.recordHeader, { gap: 8 }]}>
                    <Text style={[styles.recordDate, { flex: 1, minWidth: 0, color: colors.text }]}>
                      {formatDate(record.date)}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        { flexShrink: 0, backgroundColor: record.completed ? colors.success : colors.divider },
                      ]}
                    >
                      <Text
                        style={[styles.statusText, { color: record.completed ? '#fff' : colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {record.completed ? `✅ ${t.completed}` : `😔 ${t.notCompletedLabel}`}
                      </Text>
                    </View>
                  </View>
                  {record.notes && (
                    <Text style={[styles.recordNotes, { color: colors.textSecondary }]}>
                      {typeof record.notes === 'string' ? record.notes : JSON.stringify(record.notes)}
                    </Text>
                  )}
                </Card>
              ))}
              {!showAllCheckIns && sortedRecords.length > INITIAL_CHECKIN_LIMIT && (() => {
                const showAllLabel = `${isHant ? '顯示全部' : isZh ? '显示全部' : tx(language, 'Show All')} (${sortedRecords.length})`;
                return (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={showAllLabel}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setShowAllCheckIns(true);
                    }}
                    style={{
                      marginTop: 4,
                      marginBottom: 8,
                      paddingVertical: 11,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: safeHexAlpha(colors.primary, '44'),
                      backgroundColor: safeHexAlpha(colors.primary, '12'),
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.primary }}>
                      {showAllLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })()}
            </>
          )}
        </View>
      )}
      </View>

      {Boolean(editingFast) && (
        <Modal
          visible={Boolean(editingFast)}
          transparent
          statusBarTranslucent
          animationType="fade"
          supportedOrientations={ALL_MODAL_ORIENTATIONS}
          onRequestClose={() => setEditingFast(null)}
        >
          <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: 'rgba(17,23,21,0.58)', justifyContent: 'center', alignItems: 'center', padding: 20, paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right) }}>
            <Pressable
              accessible={false}
              style={StyleSheet.absoluteFill}
              onPress={() => setEditingFast(null)}
            />
            <View
              style={{
                width: '100%',
                maxWidth: Math.min(rl.modalMaxWidth, 460),
                maxHeight: '84%',
                marginBottom: Math.max(0, insets.bottom),
                borderRadius: 20,
                padding: 18,
                backgroundColor: colors.card,
              }}
            >
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <Text accessibilityRole="header" style={{ fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: 8 }}>
                {isHant ? '✏️ 修改歷史斷食起止時間' : isZh ? '✏️ 修改历史断食起止时间' : tx(language, "✏️ Edit Fast Window")}
              </Text>
              {(() => {
                const preview = validateEditedFastingWindow(editStartMs, editEndMs, Date.now());
                return (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary, textAlign: 'center', marginBottom: 12, fontVariant: ['tabular-nums'] }}>
                    {`${formatMeditationDurationParts(preview.durationMinutes, language).compact} (${formatFastTimestamp(preview.startTime, isZh)} → ${formatFastTimestamp(preview.endTime, isZh)})`}
                  </Text>
                );
              })()}
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 6 }}>
                {isHant ? '調整開始時間' : isZh ? '调整开始时间' : tx(language, "Shift Start")}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {[
                  { label: '-1h', delta: -3600000 },
                  { label: '-15m', delta: -900000 },
                  { label: '+15m', delta: 900000 },
                  { label: '+1h', delta: 3600000 },
                ].map((b) => (
                  <TouchableOpacity
                    key={`s_${b.label}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${isHant ? '調整開始時間' : isZh ? '调整开始时间' : tx(language, "Shift Start")} ${b.label}`}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setEditStartMs((prev) =>
                        Math.max(editEndMs - 168 * 3600000, Math.min(editEndMs - 60000, prev + b.delta))
                      );
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.backgroundSecondary,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>{b.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 6 }}>
                {isHant ? '調整結束時間' : isZh ? '调整结束时间' : tx(language, "Shift End")}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {[
                  { label: '-1h', delta: -3600000 },
                  { label: '-15m', delta: -900000 },
                  { label: '+15m', delta: 900000 },
                  { label: '+1h', delta: 3600000 },
                ].map((b) => (
                  <TouchableOpacity
                    key={`e_${b.label}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${isHant ? '調整結束時間' : isZh ? '调整结束时间' : tx(language, "Shift End")} ${b.label}`}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      const now = Date.now();
                      setEditEndMs((prev) => Math.max(editStartMs + 60000, Math.min(now, prev + b.delta)));
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.backgroundSecondary,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>{b.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? '取消' : tx(language, "Cancel")}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setEditingFast(null);
                  }}
                  style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 8, borderRadius: 12, backgroundColor: colors.backgroundSecondary, alignItems: 'center' }}
                >
                  <Text
                    style={{ fontSize: 14, fontWeight: '700', color: colors.text }}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {isZh ? '取消' : tx(language, "Cancel")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={isZh ? '保存' : tx(language, "Save")}
                  onPress={async () => {
                    if (!editingFast || savingEditRef.current) return;
                    savingEditRef.current = true;
                    try {
                      const validated = validateEditedFastingWindow(editStartMs, editEndMs, Date.now());
                      await updateFastingSessionTimes(editingFast.id, validated.startTime, validated.endTime);
                      if (isMountedRef.current) {
                        setEditingFast(null);
                      }
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                    } catch {
                      // keep modal open if update fails
                    } finally {
                      savingEditRef.current = false;
                    }
                  }}
                  style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 8, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' }}
                >
                  <Text
                    style={{ fontSize: 14, fontWeight: '700', color: '#FFF' }}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {isZh ? '保存' : tx(language, "Save")}
                  </Text>
                </TouchableOpacity>
              </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F2E9',
  },
  filterBar: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  content: {
    padding: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 20,
  },
  emptyCard: {
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#999',
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 14,
    color: '#ccc',
  },
  recordCard: {
    marginBottom: 12,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  recordDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    fontVariant: ['tabular-nums'],
  },
  statusBadge: {
    flexShrink: 0,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  recordNotes: {
    fontSize: 14,
    color: '#666',
  },
});
