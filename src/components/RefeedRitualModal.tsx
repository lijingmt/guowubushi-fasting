import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { buildRefeedRitual, toZhHantRefeedText } from '../utils/refeedRitual';
import { isChineseLanguage } from '../utils/date';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';

interface RefeedRitualModalProps {
  visible: boolean;
  fastingHours: number;
  onClose: () => void;
}

/**
 * 「温润开食仪式 · Mindful Refeed Ritual」
 * 根据刚完成的断食时长 + 当日 24 节气生成温和 3 步开食序列，并支持一键记录第一口。
 */
export const RefeedRitualModal: React.FC<RefeedRitualModalProps> = React.memo(({
  visible,
  fastingHours,
  onClose,
}) => {
  const { colors, language, addMeal } = useApp();
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantRefeedText(s) : s);
  const safeFastingHours = Number.isFinite(fastingHours) && fastingHours > 0 ? fastingHours : 16;
  const plan = useMemo(() => buildRefeedRitual(safeFastingHours, new Date()), [safeFastingHours, visible]);
  const safeTermColor =
    typeof plan.solarTermColor === 'string' && plan.solarTermColor.startsWith('#')
      ? plan.solarTermColor
      : colors.primary;
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() => Object.create(null));
  const [loggedMeal, setLoggedMeal] = useState(false);
  const [logging, setLogging] = useState(false);
  const loggingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setCheckedSteps(Object.create(null));
      setLoggedMeal(false);
      setLogging(false);
      loggingRef.current = false;
    }
  }, [visible, safeFastingHours]);

  const toggleStep = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setCheckedSteps((prev) => {
      const wasDone = Object.prototype.hasOwnProperty.call(prev, id) && Boolean(prev[id]);
      return Object.assign(Object.create(null), prev, { [id]: !wasDone });
    });
  };

  const handleLogFirstBite = async () => {
    if (loggedMeal || loggingRef.current) return;
    loggingRef.current = true;
    setLogging(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const mealName = isZh
        ? zhText(plan.suggestedMealZh)
        : isEs
        ? plan.suggestedMealEs
        : tx(language, plan.suggestedMealEn);
      await addMeal({
        time: `${hh}:${mm}`,
        name: mealName,
        calories: plan.suggestedCalories,
        type: now.getHours() < 11 ? 'breakfast' : now.getHours() < 17 ? 'lunch' : 'dinner',
        notes: `${plan.fastingHours}h Refeed`,
      });
      if (!isMountedRef.current) return;
      setLoggedMeal(true);
      Alert.alert(
        isHant
          ? '🍵 已記錄溫潤開食'
          : isZh
          ? '🍵 已记录温润开食'
          : isEs
          ? '🍵 Reapertura Registrada'
          : tx(language, "🍵 First Bite Logged"),
        isHant
          ? `已將「${mealName}」（約 ${plan.suggestedCalories} kcal）記入今日飲食。`
          : isZh
          ? `已将「${mealName}」（约 ${plan.suggestedCalories} kcal）记入今日饮食。`
          : isEs
          ? `Registrado: ${mealName} (~${plan.suggestedCalories} kcal).`
          : txf(language, "Logged {0} (~{1} kcal) in Today's Meals.", mealName, plan.suggestedCalories)
      );
    } catch {
      // Ignore transient meal log failures cleanly
    } finally {
      loggingRef.current = false;
      if (isMountedRef.current) {
        setLogging(false);
      }
    }
  };

  const logBtnLabel = loggedMeal
    ? isHant
      ? '✓ 已記錄開食第一口'
      : isZh
      ? '✓ 已记录开食第一口'
      : isEs
      ? '✓ Registrado'
      : tx(language, "✓ First Bite Logged")
    : isHant
    ? `🥢 一鍵記錄第一餐（~${plan.suggestedCalories} kcal）`
    : isZh
    ? `🥢 一键记录第一餐（~${plan.suggestedCalories} kcal）`
    : isEs
    ? `🥢 Registrar Primera Comida (~${plan.suggestedCalories} kcal)`
    : txf(language, "🥢 Log First Bite (~{0} kcal)", plan.suggestedCalories);

  const laterLabel = isHant
    ? '稍後自己吃 · 完成儀式'
    : isZh
    ? '稍后自己吃 · 完成仪式'
    : isEs
    ? 'Listo · Cerrar'
    : tx(language, "Done · Close");

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View
        accessibilityViewIsModal
        style={[
          styles.overlay,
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
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              maxWidth: Math.min(rl.modalMaxWidth, 520),
              marginBottom: Math.max(0, insets.bottom),
            },
          ]}
        >
          <View style={styles.topRow}>
            <View style={[styles.termBadge, { backgroundColor: safeHexAlpha(safeTermColor, '1A', colors.primary) }]}>
              <Text style={[styles.termBadgeText, { color: safeTermColor }]}>
                {isHant
                  ? `${zhText(plan.solarTermZh)}開食儀式`
                  : isZh
                  ? `${plan.solarTermZh}开食仪式`
                  : txf(language, "{0} Refeed", plan.solarTermEn)}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              style={styles.closeBtn}
            >
              <Text style={[styles.closeText, { color: colors.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {isZh ? zhText(plan.headlineZh) : isEs ? plan.headlineEs : tx(language, plan.headlineEn)}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {isHant
              ? '順應脾胃慢醒節奏，三步溫和復食，護住輕盈代謝與血糖平穩。'
              : isZh
              ? '顺应脾胃慢醒节奏，三步温和复食，护住轻盈代谢与血糖平稳。'
              : isEs
              ? 'Tres pasos suaves para proteger tu digestión y evitar picos de glucosa.'
              : tx(language, "Three calm steps to wake digestion gently and keep post-fast glucose steady.")}
          </Text>

          <ScrollView style={styles.stepsList} showsVerticalScrollIndicator={false}>
            {plan.steps.map((step) => {
              const done = Object.prototype.hasOwnProperty.call(checkedSteps, step.id) && Boolean(checkedSteps[step.id]);
              const stepTitle = isZh ? zhText(step.titleZh) : isEs ? step.titleEs : tx(language, step.titleEn);
              return (
                <TouchableOpacity
                  key={step.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: done }}
                  accessibilityLabel={`${step.order}. ${stepTitle}, ~${step.waitMinutes} ${isHant ? '分鐘節奏' : isZh ? '分钟节奏' : tx(language, "min pace")}`}
                  style={[
                    styles.stepCard,
                    {
                      backgroundColor: done ? safeHexAlpha(colors.primary, '14') : colors.backgroundSecondary,
                      borderColor: done ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => toggleStep(step.id)}
                  activeOpacity={0.85}
                >
                  <View style={styles.stepHeader}>
                    <Text style={styles.stepIcon}>{step.icon}</Text>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.stepTitle, { color: colors.text }]}>
                        {step.order}. {stepTitle}
                      </Text>
                      <Text style={[styles.stepTiming, { color: colors.primary }]}>
                        ~{step.waitMinutes} {isHant ? '分鐘節奏' : isZh ? '分钟节奏' : tx(language, "min pace")}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: done ? colors.primary : 'transparent',
                          borderColor: done ? colors.primary : colors.textLight,
                        },
                      ]}
                    >
                      {done && <Text style={styles.checkMark}>✓</Text>}
                    </View>
                  </View>
                  <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                    {isZh ? zhText(step.descZh) : isEs ? step.descEs : tx(language, step.descEn)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={logBtnLabel}
            accessibilityState={{ disabled: loggedMeal || logging, busy: logging }}
            style={[
              styles.logBtn,
              { backgroundColor: loggedMeal ? colors.success : colors.primary, opacity: logging ? 0.82 : 1 },
            ]}
            onPress={() => {
              void handleLogFirstBite();
            }}
            disabled={loggedMeal || logging}
          >
            {logging ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.logBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{logBtnLabel}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={laterLabel}
            hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
            style={styles.laterBtn}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onClose();
            }}
          >
            <Text style={[styles.laterText, { color: colors.textSecondary }]}>{laterLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 22, 19, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(18),
  },
  card: {
    width: '100%',
    maxWidth: rs(390),
    maxHeight: '86%',
    borderRadius: rs(22),
    borderWidth: 1,
    padding: rs(18),
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: vs(10),
  },
  termBadge: {
    flexShrink: 1,
    minWidth: 0,
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: vs(4),
  },
  termBadgeText: {
    fontSize: fs(11),
    fontWeight: '800',
  },
  closeBtn: {
    flexShrink: 0,
    width: rs(28),
    height: rs(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: fs(16),
    fontWeight: '700',
  },
  title: {
    fontSize: fs(18),
    fontWeight: '900',
    lineHeight: fs(24),
  },
  subtitle: {
    fontSize: fs(12),
    lineHeight: fs(17),
    marginTop: vs(4),
    marginBottom: vs(12),
  },
  stepsList: {
    marginBottom: vs(12),
  },
  stepCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(12),
    marginBottom: vs(8),
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: vs(5),
  },
  stepIcon: {
    fontSize: fs(20),
  },
  stepTitle: {
    fontSize: fs(13.5),
    fontWeight: '800',
    flexShrink: 1,
  },
  stepTiming: {
    fontSize: fs(10.5),
    fontWeight: '700',
    marginTop: vs(1),
  },
  checkCircle: {
    flexShrink: 0,
    width: rs(22),
    height: rs(22),
    borderRadius: rs(11),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: fs(12),
    fontWeight: '900',
  },
  stepDesc: {
    fontSize: fs(12),
    lineHeight: fs(17),
  },
  logBtn: {
    borderRadius: rs(12),
    paddingHorizontal: rs(12),
    paddingVertical: vs(12),
    alignItems: 'center',
  },
  logBtnText: {
    color: '#FFFFFF',
    fontSize: fs(13.5),
    fontWeight: '800',
  },
  laterBtn: {
    paddingVertical: vs(10),
    alignItems: 'center',
  },
  laterText: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
});
