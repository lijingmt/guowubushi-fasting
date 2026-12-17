import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import type { LifestyleMode } from '../types';
import { addLocalDays, getLocalDateString, isChineseLanguage } from '../utils/date';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import {
  buildShichenNotificationPayloads,
  buildShichenNavigationPlan,
  type ShichenActionType,
  type ShichenSlotId,
  type ShichenTodoStatus,
} from '../utils/shichenNavigator';
import { syncShichenTodoNotifications } from '../services/smartNotifications';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { tx, txf } from '../i18n/uiPhrasebook';

const SHICHEN_STORAGE_PREFIX = 'guowu_shichen_nav_v1_';
const createEmptyStatuses = (): Partial<Record<ShichenSlotId, ShichenTodoStatus>> =>
  Object.create(null);

interface ShichenNavigatorCardProps {
  onLaunchAction: (actionType: ShichenActionType) => void;
}

export const ShichenNavigatorCard: React.FC<ShichenNavigatorCardProps> = React.memo(({ onLaunchAction }) => {
  const { colors, language, settings, updateSettings, isDarkMode } = useApp();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const amberTextColor = isDarkMode ? '#FBBF24' : '#B45309';

  const [now, setNow] = useState(() => new Date());
  useForegroundInterval(() => {
    const nextNow = new Date();
    setNow((prev) =>
      prev.getHours() === nextNow.getHours() &&
      prev.getDate() === nextNow.getDate() &&
      prev.getMonth() === nextNow.getMonth()
        ? prev
        : nextNow
    );
  }, 60000);
  const todayStr = getLocalDateString(now);
  const storageKey = `${SHICHEN_STORAGE_PREFIX}${todayStr}`;

  const mode: LifestyleMode = settings.lifestyleMode || 'office';
  const notifEnabled = Boolean(settings.shichenTodoNotifications);

  const [statuses, setStatuses] = useState<Partial<Record<ShichenSlotId, ShichenTodoStatus>>>(
    createEmptyStatuses
  );
  const [showAllSlots, setShowAllSlots] = useState(false);
  const togglingReminderRef = useRef(false);
  const lastSyncedNotifLangRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    if (!notifEnabled) {
      lastSyncedNotifLangRef.current = null;
      return;
    }
    if (lastSyncedNotifLangRef.current === null) {
      lastSyncedNotifLangRef.current = language;
      return;
    }
    if (lastSyncedNotifLangRef.current !== language) {
      lastSyncedNotifLangRef.current = language;
      const payloads = buildShichenNotificationPayloads(mode, language);
      void syncShichenTodoNotifications(payloads, true, false, language).catch(() => {});
    }
  }, [notifEnabled, language, mode]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    setStatuses(createEmptyStatuses());
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!mounted || !isMountedRef.current || !raw) return;
        try {
          const parsed = JSON.parse(raw) as Partial<Record<ShichenSlotId, ShichenTodoStatus>>;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const clean = createEmptyStatuses();
            for (const key of Object.keys(parsed)) {
              const val = (parsed as Record<string, unknown>)[key];
              if (val === 'done' || val === 'missed' || val === 'pending') {
                (clean as Record<string, ShichenTodoStatus>)[key] = val;
              }
            }
            setStatuses(clean);
          }
        } catch {
          // ignore corrupted shichen cache
        }
      })
      .catch(() => {});

    const cutoffKey = `${SHICHEN_STORAGE_PREFIX}${addLocalDays(todayStr, -14)}`;
    void AsyncStorage.getAllKeys()
      .then((keys) => {
        const stale = keys.filter(
          (k) => k.startsWith(SHICHEN_STORAGE_PREFIX) && k < cutoffKey
        );
        if (stale.length > 0) {
          return AsyncStorage.multiRemove(stale);
        }
        return undefined;
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [storageKey, todayStr]);

  const persistStatuses = (next: Partial<Record<ShichenSlotId, ShichenTodoStatus>>) => {
    void AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
  };

  const toggleSlotStatus = (slotId: ShichenSlotId, target: 'done' | 'missed') => {
    Haptics.selectionAsync().catch(() => {});
    setStatuses((prev) => {
      const cur = Object.prototype.hasOwnProperty.call(prev, slotId) ? prev[slotId] || 'pending' : 'pending';
      const nextVal: ShichenTodoStatus = cur === target ? 'pending' : target;
      const next = Object.assign(createEmptyStatuses(), prev, { [slotId]: nextVal });
      persistStatuses(next);
      return next;
    });
  };

  const nowHour = now.getHours();
  const plan = useMemo(
    () =>
      buildShichenNavigationPlan({
        mode,
        statuses,
        nowHour,
        language,
      }),
    [mode, statuses, nowHour, language]
  );

  const visibleItems = useMemo(() => {
    if (showAllSlots) return plan.items;
    const curIdx = plan.items.findIndex((i) => i.isCurrent);
    if (curIdx < 0) return plan.items.slice(0, 3);
    const start = Math.min(Math.max(0, curIdx), Math.max(0, plan.items.length - 3));
    return plan.items.slice(start, start + 3);
  }, [plan.items, showAllSlots]);

  const handleToggleMode = (nextMode: LifestyleMode) => {
    if (nextMode === mode) return;
    Haptics.selectionAsync().catch(() => {});
    Promise.resolve(updateSettings({ lifestyleMode: nextMode })).catch(() => {});
    if (notifEnabled) {
      const payloads = buildShichenNotificationPayloads(nextMode, language);
      void syncShichenTodoNotifications(payloads, true, false, language).catch(() => {});
    }
  };

  const handleToggleReminder = async () => {
    if (togglingReminderRef.current) return;
    togglingReminderRef.current = true;
    try {
      Haptics.selectionAsync().catch(() => {});
      const next = !notifEnabled;
      if (!next) {
        await syncShichenTodoNotifications([], false, false, language);
        if (isMountedRef.current) {
          Promise.resolve(updateSettings({ shichenTodoNotifications: false })).catch(() => {});
        }
        return;
      }
      const payloads = buildShichenNotificationPayloads(mode, language);
      const ok = await syncShichenTodoNotifications(payloads, true, true, language);
      if (isMountedRef.current) {
        Promise.resolve(updateSettings({ shichenTodoNotifications: ok })).catch(() => {});
      }
    } catch {
      // Ignore notification permission / scheduling failures
    } finally {
      togglingReminderRef.current = false;
    }
  };

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: rs(18),
        borderWidth: 1,
        borderColor: safeHexAlpha(colors.primary, '36'),
        padding: rs(14),
        marginBottom: vs(12),
        gap: vs(8),
      }}
    >
      {/* Top Row: Title + Office/Leisure 1-Tap Switch + Bell */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: rs(6) }}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.78}
          style={{ flex: 1, flexShrink: 1, minWidth: 0, fontSize: fs(14), fontWeight: '800', color: colors.text }}
        >
          {isHant
            ? '🧭 時辰動態待辦導航'
            : isZh
            ? '🧭 时辰动态待办导航'
            : isEs
            ? '🧭 Ruta Circadiana'
            : tx(language, "🧭 Shichen To-Do Nav")}
        </Text>

        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: 'row',
            flexShrink: 0,
            backgroundColor: colors.backgroundSecondary,
            borderRadius: rs(999),
            padding: 2,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {(
            [
              { id: 'office' as const, zh: '💼 上班族', zhHant: '💼 上班族', en: '💼 Desk', es: '💼 Oficina' },
              { id: 'leisure' as const, zh: '🌿 休养', zhHant: '🌿 休養', en: '🌿 Calm', es: '🌿 Calma' },
            ] as const
          ).map((opt) => {
            const active = mode === opt.id;
            const optLabel = isHant ? opt.zhHant : isZh ? opt.zh : isEs ? opt.es : tx(language, opt.en);
            return (
              <TouchableOpacity
                key={opt.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={optLabel}
                onPress={() => handleToggleMode(opt.id)}
                style={{
                  paddingHorizontal: rs(8),
                  paddingVertical: vs(4),
                  borderRadius: rs(999),
                  backgroundColor: active ? colors.primary : 'transparent',
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: fs(10.5),
                    fontWeight: '800',
                    color: active ? '#FFF' : colors.textSecondary,
                  }}
                >
                  {optLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          accessibilityRole="switch"
          accessibilityState={{ checked: notifEnabled }}
          accessibilityLabel={isHant ? '時辰提醒開關' : isZh ? '时辰提醒开关' : tx(language, '🧭 Shichen To-Do Nav')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => {
            void handleToggleReminder();
          }}
          style={{
            flexShrink: 0,
            paddingHorizontal: rs(8),
            paddingVertical: vs(4),
            borderRadius: rs(999),
            borderWidth: 1,
            borderColor: notifEnabled ? colors.primary : colors.border,
            backgroundColor: notifEnabled ? safeHexAlpha(colors.primary, '18') : colors.backgroundSecondary,
          }}
        >
          <Text style={{ fontSize: fs(11), fontWeight: '800', color: notifEnabled ? colors.primary : colors.textSecondary }}>
            {notifEnabled ? '🔔' : '🔕'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Instant Day-1 Benefit Strip */}
      <View
        style={{
          backgroundColor: safeHexAlpha(colors.primary, '12'),
          borderRadius: rs(10),
          paddingHorizontal: rs(10),
          paddingVertical: vs(6),
        }}
      >
        <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
          {plan.benefitSummary.headline}
        </Text>
      </View>

      {/* GPS Reroute Callout */}
      {plan.rerouteHeadline && (
        <View
          style={{
            backgroundColor: '#D9770618',
            borderRadius: rs(10),
            borderWidth: 1,
            borderColor: '#D9770644',
            paddingHorizontal: rs(10),
            paddingVertical: vs(6),
          }}
        >
          <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: amberTextColor, lineHeight: fs(16) }}>
            {isHant
              ? `🧭 已為你重新規劃路線：${plan.rerouteHeadline}`
              : isZh
              ? `🧭 已为你重新规划路线：${plan.rerouteHeadline}`
              : txf(language, "🧭 Rerouted: {0}", plan.rerouteHeadline)}
          </Text>
        </View>
      )}

      {/* Actionable Task Rows (clean 1-line title + Done/Missed/Action buttons) */}
      <View style={{ gap: vs(7) }}>
        {visibleItems.map((item) => {
          const isDone = item.status === 'done';
          const isMissed = item.status === 'missed';
          return (
            <View
              key={item.id}
              style={{
                borderRadius: rs(12),
                borderWidth: 1,
                borderColor: item.isCurrent
                  ? colors.primary
                  : item.isRerouted
                  ? '#D9770660'
                  : colors.border,
                backgroundColor: isDone
                  ? safeHexAlpha(colors.success, '10', '#2E7D32')
                  : isMissed
                  ? colors.backgroundSecondary
                  : item.isCurrent
                  ? safeHexAlpha(colors.primary, '0C')
                  : colors.backgroundSecondary,
                paddingHorizontal: rs(10),
                paddingVertical: vs(8),
                gap: vs(5),
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(6) }}>
                <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: fs(10.5), fontWeight: '700', fontVariant: ['tabular-nums'], color: item.isCurrent ? colors.primary : colors.textSecondary }}>
                  {item.timeLabel}
                  {item.isCurrent ? (isHant ? ' · 當前' : isZh ? ' · 当前' : tx(language, " · Now")) : ''}
                  {item.isRerouted ? (isHant ? ' · 新路線' : isZh ? ' · 新路线' : tx(language, " · Rerouted")) : ''}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={item.actionLabel}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onLaunchAction(item.actionType);
                  }}
                  style={{
                    flexShrink: 0,
                    paddingHorizontal: rs(8),
                    paddingVertical: vs(3),
                    borderRadius: rs(8),
                    backgroundColor: safeHexAlpha(colors.primary, '1A'),
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: colors.primary }}>
                    {item.actionLabel} ›
                  </Text>
                </TouchableOpacity>
              </View>

              <Text
                numberOfLines={2}
                style={{
                  fontSize: fs(13),
                  fontWeight: '800',
                  color: isMissed ? colors.textSecondary : colors.text,
                  textDecorationLine: isDone ? 'line-through' : 'none',
                }}
              >
                {item.title}
              </Text>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(6) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ checked: isDone }}
                  accessibilityLabel={
                    isDone
                      ? isHant ? '已做到' : isZh ? '已做到' : tx(language, "✅ Done")
                      : isHant ? '按要求做了' : isZh ? '按要求做了' : tx(language, "✅ Did It")
                  }
                  onPress={() => toggleSlotStatus(item.id, 'done')}
                  style={{
                    paddingHorizontal: rs(9),
                    paddingVertical: vs(4),
                    borderRadius: rs(8),
                    borderWidth: 1,
                    borderColor: isDone ? colors.success : colors.border,
                    backgroundColor: isDone ? safeHexAlpha(colors.success, '20', '#2E7D32') : colors.card,
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '800', color: isDone ? colors.success : colors.textSecondary }}>
                    {isDone
                      ? isHant ? '✅ 已做到' : isZh ? '✅ 已做到' : tx(language, "✅ Done")
                      : isHant ? '✅ 按要求做了' : isZh ? '✅ 按要求做了' : tx(language, "✅ Did It")}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ checked: isMissed }}
                  accessibilityLabel={
                    isMissed
                      ? isHant ? '已偏航重算' : isZh ? '已偏航重算' : tx(language, "⏭ Rerouted")
                      : isHant ? '沒做到' : isZh ? '没做到' : tx(language, "⏭ Missed")
                  }
                  onPress={() => toggleSlotStatus(item.id, 'missed')}
                  style={{
                    paddingHorizontal: rs(9),
                    paddingVertical: vs(4),
                    borderRadius: rs(8),
                    borderWidth: 1,
                    borderColor: isMissed ? '#D97706' : colors.border,
                    backgroundColor: isMissed ? '#D9770620' : colors.card,
                  }}
                >
                  <Text style={{ fontSize: fs(10.5), fontWeight: '700', color: isMissed ? amberTextColor : colors.textSecondary }}>
                    {isMissed
                      ? isHant ? '⏭ 已偏航重算' : isZh ? '⏭ 已偏航重算' : tx(language, "⏭ Rerouted")
                      : isHant ? '⏭ 沒做到' : isZh ? '⏭ 没做到' : tx(language, "⏭ Missed")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: showAllSlots }}
        accessibilityLabel={
          showAllSlots
            ? isHant ? '收起，僅看當前重點' : isZh ? '收起，仅看当前重点' : tx(language, "Show Current Focus Only ▴")
            : isHant ? `展開全天 ${plan.items.length} 個時辰計劃` : isZh ? `展开全天 ${plan.items.length} 个时辰计划` : txf(language, "View All {0} Shichen Steps ▾", plan.items.length)
        }
        hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          setShowAllSlots((prev) => !prev);
        }}
        style={{ alignItems: 'center', paddingTop: vs(2) }}
      >
        <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.primary }}>
          {showAllSlots
            ? isHant ? '收起，僅看當前重點 ▴' : isZh ? '收起，仅看当前重点 ▴' : tx(language, "Show Current Focus Only ▴")
            : isHant ? `展開全天 ${plan.items.length} 個時辰計劃 ▾` : isZh ? `展开全天 ${plan.items.length} 个时辰计划 ▾` : txf(language, "View All {0} Shichen Steps ▾", plan.items.length)}
        </Text>
      </TouchableOpacity>
    </View>
  );
});
