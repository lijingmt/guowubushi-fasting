import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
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
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { isChineseLanguage } from '../utils/date';
import {
  DISTRACTION_TAGS,
  SEVEN_DAY_STILL_MIND_CURRICULUM,
  toZhHantStillMindText,
  type DistractionTag,
  type StillMindAnchor,
} from '../utils/stillMindChallenge';
import { tx, txf } from '../i18n/uiPhrasebook';

interface StillMind7DayModalProps {
  visible: boolean;
  onClose: () => void;
}

export const StillMind7DayModal: React.FC<StillMind7DayModalProps> = React.memo(({
  visible,
  onClose,
}) => {
  const {
    colors,
    language,
    stillMindState,
    stillMindProgress,
    logStillMindCatch,
    logStillMindChant,
    completeStillMindPractice,
    updateStillMindAnchor,
  } = useApp();

  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantStillMindText(s) : s);
  const [selectedDay, setSelectedDay] = useState<number>(stillMindProgress.currentDay || 1);
  const [sitMinutes, setSitMinutes] = useState<5 | 10 | 15>(5);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [isSitting, setIsSitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [lastReleaseCue, setLastReleaseCue] = useState<string | null>(null);

  const wasVisibleRef = useRef(false);
  const completedSitRef = useRef(false);
  const finishingRef = useRef(false);
  const isMountedRef = useRef(true);
  const sitEndAtRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      sitEndAtRef.current = null;
    };
  }, []);

  useEffect(() => {
    const justOpened = visible && !wasVisibleRef.current;
    wasVisibleRef.current = visible;
    if (!visible) {
      sitEndAtRef.current = null;
      setIsSitting(false);
      return;
    }
    if (justOpened) {
      sitEndAtRef.current = null;
      setSelectedDay(stillMindProgress.currentDay || 1);
      setIsSitting(false);
      setSecondsLeft(sitMinutes * 60);
      setLastReleaseCue(null);
      completedSitRef.current = false;
      finishingRef.current = false;
      setFinishing(false);
    }
  }, [visible, stillMindProgress.currentDay, sitMinutes]);

  useEffect(() => {
    if (!visible || !isSitting) {
      sitEndAtRef.current = null;
      return;
    }
    if (sitEndAtRef.current === null) {
      sitEndAtRef.current = Date.now() + sitMinutes * 60 * 1000;
    }
    const tick = () => {
      if (!isMountedRef.current || sitEndAtRef.current === null) return;
      const nextLeft = Math.max(0, Math.ceil((sitEndAtRef.current - Date.now()) / 1000));
      setSecondsLeft(nextLeft);
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [visible, isSitting, sitMinutes]);

  useEffect(() => {
    if (!visible || !isSitting || secondsLeft > 0 || completedSitRef.current) return;
    completedSitRef.current = true;
    sitEndAtRef.current = null;
    setIsSitting(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    void completeStillMindPractice(sitMinutes).catch(() => {});
  }, [visible, isSitting, secondsLeft, sitMinutes, completeStillMindPractice]);

  const curriculumDay = useMemo(
    () =>
      SEVEN_DAY_STILL_MIND_CURRICULUM.find((d) => d.day === selectedDay) ||
      SEVEN_DAY_STILL_MIND_CURRICULUM[0],
    [selectedDay]
  );

  const handleCatchDistraction = async (tag: DistractionTag) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const meta = DISTRACTION_TAGS.find((m) => m.id === tag);
    if (meta) {
      setLastReleaseCue(isZh ? zhText(meta.releaseZh) : isEs ? meta.releaseEs : tx(language, meta.releaseEn));
    }
    try {
      await logStillMindCatch(tag);
    } catch {
      // ignore storage errors
    }
  };

  const formatTimer = (sec: number) => {
    const safe = Number.isFinite(sec) && sec >= 0 ? Math.floor(sec) : 0;
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={onClose}>
      <View accessibilityViewIsModal style={[styles.overlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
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
              maxWidth: rl.modalMaxWidth,
              width: '100%',
              alignSelf: 'center',
              paddingBottom: Math.max(vs(16), insets.bottom + vs(8)),
            },
            rl.isDualColumn && {
              borderRadius: rs(22),
              marginBottom: Math.max(vs(20), insets.bottom + vs(12)),
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={{ flex: 1, minWidth: 0, marginRight: rs(10) }}>
              <Text style={[styles.eyebrow, { color: colors.primary }]}>
                {isHant
                  ? `🪷 核心心法 · 一念代萬念 · 永久免費 · 連貫 ${stillMindProgress.consecutiveDays}/7 天`
                  : isZh
                  ? `🪷 核心心法 · 一念代万念 · 永久免费 · 连贯 ${stillMindProgress.consecutiveDays}/7 天`
                  : isEs
                  ? `🪷 ANCLA ÚNICA · 100% GRATIS · RACHA ${stillMindProgress.consecutiveDays}/7 DÍAS`
                  : txf(language, "🪷 ONE ANCHOR · 100% FREE · {0}/7D", stillMindProgress.consecutiveDays)}
              </Text>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
                {isHant
                  ? '7 日「一念代萬念 · 一念不生」'
                  : isZh
                  ? '7 日「一念代万念 · 一念不生」'
                  : isEs
                  ? 'Reto 7D · Un Pensamiento Puro'
                  : tx(language, "7-Day Still-Mind · One Anchor")}
              </Text>
              <Text style={{ fontSize: fs(11.5), color: colors.textSecondary, marginTop: vs(2), lineHeight: fs(16) }}>
                {isHant
                  ? '心法：不壓制、不對抗，貪嗔癡慢疑來時，以一句「阿彌陀佛」取代萬千妄念。'
                  : isZh
                  ? '心法：不压制、不对抗，贪嗔痴慢疑来时，以一句「阿弥陀佛」取代万千妄念。'
                  : isEs
                  ? 'Principio: no luches contra el impulso; sustituye mil distracciones con un ancla serena.'
                  : tx(language, "One Anchor replaces 10,000 thoughts — never fight urges, swap them calmly.")}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
            >
              <Text style={[styles.closeText, { color: colors.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: vs(12) }}>
            <View accessibilityRole="tablist" style={styles.dayRow}>
              {SEVEN_DAY_STILL_MIND_CURRICULUM.map((d) => {
                const selected = selectedDay === d.day;
                const isDone = d.day <= stillMindProgress.consecutiveDays;
                return (
                  <TouchableOpacity
                    key={d.day}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`D${d.day}`}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : isDone
                          ? safeHexAlpha(colors.success, '22', '#2E7D32')
                          : colors.backgroundSecondary,
                        borderColor: selected ? colors.primary : isDone ? colors.success : colors.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedDay(d.day);
                    }}
                  >
                    <Text
                      style={{
                        fontSize: fs(11.5),
                        fontWeight: '800',
                        fontVariant: ['tabular-nums'],
                        color: selected ? '#FFFFFF' : isDone ? colors.success : colors.text,
                      }}
                    >
                      D{d.day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.lessonCard, { backgroundColor: colors.backgroundSecondary }]}>
              <Text style={[styles.lessonTitle, { color: colors.text }]}>
                {isZh ? zhText(curriculumDay.titleZh) : isEs ? curriculumDay.titleEs : tx(language, curriculumDay.titleEn)}
              </Text>
              <Text style={[styles.lessonLine, { color: colors.primary }]}>
                🏮 {isZh ? zhText(curriculumDay.pureLandZh) : isEs ? curriculumDay.pureLandEs : tx(language, curriculumDay.pureLandEn)}
              </Text>
              <Text style={[styles.lessonLine, { color: colors.textSecondary }]}>
                🧠 {isZh ? zhText(curriculumDay.westernZh) : isEs ? curriculumDay.westernEs : tx(language, curriculumDay.westernEn)}
              </Text>
              <Text style={[styles.lessonDrill, { color: colors.text }]}>
                {isZh ? zhText(curriculumDay.drillZh) : isEs ? curriculumDay.drillEs : tx(language, curriculumDay.drillEn)}
              </Text>
            </View>

            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              {isHant
                ? '定心之錨（念起即念阿彌陀佛 · 以一念代萬念）'
                : isZh
                ? '定心之锚（念起即念阿弥陀佛 · 以一念代万念）'
                : isEs
                ? 'Ancla Mental (Namo Amitabha)'
                : tx(language, "Focus Anchor (Free)")}
            </Text>
            <View accessibilityRole="tablist" style={styles.anchorRow}>
              {([
                { id: 'pure_anchor' as StillMindAnchor, zhHant: '🙏 念阿彌陀佛', zh: '🙏 念阿弥陀佛', en: '🙏 Namo Amitabha', es: '🙏 Namo Amitabha' },
                { id: 'breath_count' as StillMindAnchor, zhHant: '🌬️ 數息觀住', zh: '🌬️ 数息观住', en: '🌬️ Breath Count', es: '🌬️ Contar Respiro' },
                { id: 'mental_noting' as StillMindAnchor, zhHant: '🏷️ 念起標記', zh: '🏷️ 念起标记', en: '🏷️ Mental Noting', es: '🏷️ Etiquetar' },
              ]).map((a) => {
                const active = stillMindState.anchor === a.id;
                const anchorLabel = isHant ? a.zhHant : isZh ? a.zh : isEs ? a.es : tx(language, a.en);
                return (
                  <TouchableOpacity
                    key={a.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={anchorLabel}
                    style={[
                      styles.anchorChip,
                      {
                        backgroundColor: active ? safeHexAlpha(colors.primary, '16') : colors.backgroundSecondary,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      void updateStillMindAnchor(a.id).catch(() => {});
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: fs(11.5),
                        fontWeight: '700',
                        color: active ? colors.primary : colors.textSecondary,
                      }}
                    >
                      {anchorLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {stillMindState.anchor === 'pure_anchor' && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '🙏 默念一聲「阿彌陀佛」轉念' : isZh ? '🙏 默念一声「阿弥陀佛」转念' : isEs ? '🙏 Recitar "Namo Amitabha"' : tx(language, '🙏 Recite "Namo Amitabha"')}
                style={[
                  styles.chantBtn,
                  {
                    backgroundColor: safeHexAlpha(colors.primary, '12'),
                    borderColor: safeHexAlpha(colors.primary, '44'),
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setLastReleaseCue(
                    isHant
                      ? '「阿彌陀佛」—— 一句清淨佛號，妄念當下化空。'
                      : isZh
                      ? '「阿弥陀佛」—— 一句清净佛号，妄念当下化空。'
                      : isEs
                      ? '"Namo Amitabha" — un solo pensamiento sereno reemplaza la distracción.'
                      : tx(language, "\"Namo Amitabha\" — one clear anchor dissolves stray noise.")
                  );
                  void logStillMindChant().catch(() => {});
                }}
              >
                <Text style={[styles.chantBtnTitle, { color: colors.primary }]}>
                  {isHant ? '🙏 默念一聲「阿彌陀佛」轉念' : isZh ? '🙏 默念一声「阿弥陀佛」转念' : isEs ? '🙏 Recitar "Namo Amitabha"' : tx(language, "🙏 Recite \"Namo Amitabha\"")}
                </Text>
                <Text style={[styles.chantBtnSub, { color: colors.textSecondary }]}>
                  {isHant
                    ? `今日已念 ${stillMindProgress.todayChants} 聲 · 以此一念代萬念（貪嗔癡慢疑起時即點）`
                    : isZh
                    ? `今日已念 ${stillMindProgress.todayChants} 声 · 以此一念代万念（贪嗔痴慢疑起时即点）`
                    : isEs
                    ? `Hoy: ${stillMindProgress.todayChants} veces · Sustituye cualquier impulso`
                    : txf(language, "Today: {0}x · Replace craving, anger, ego & anxiety", stillMindProgress.todayChants)}
                </Text>
              </TouchableOpacity>
            )}

            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              {isHant
                ? `⚡ 貪嗔癡慢疑來襲 → 念阿彌陀佛化念（今日 ${stillMindProgress.todayCaught} 次）`
                : isZh
                ? `⚡ 贪嗔痴慢疑来袭 → 念阿弥陀佛化念（今日 ${stillMindProgress.todayCaught} 次）`
                : isEs
                ? `⚡ Toca al notar impulso → "Namo Amitabha" (Hoy: ${stillMindProgress.todayCaught})`
                : txf(language, "⚡ Catch Urges → Drop with Focus Anchor (Today: {0})", stillMindProgress.todayCaught)}
            </Text>
            <View style={styles.tagGrid}>
              {DISTRACTION_TAGS.map((tag) => {
                const tagLabel = isZh ? zhText(tag.zh) : isEs ? tag.es : tx(language, tag.en);
                return (
                  <TouchableOpacity
                    key={tag.id}
                    accessibilityRole="button"
                    accessibilityLabel={tagLabel}
                    style={[
                      styles.tagBtn,
                      {
                        backgroundColor: colors.backgroundSecondary,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => {
                      void handleCatchDistraction(tag.id);
                    }}
                  >
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={[styles.tagBtnText, { color: colors.text }]}>
                      {tag.icon} {tagLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {lastReleaseCue && (
              <View style={[styles.cueBanner, { backgroundColor: safeHexAlpha(colors.success, '14', '#2E7D32'), borderColor: safeHexAlpha(colors.success, '50', '#2E7D32') }]}>
                <Text style={[styles.cueText, { color: colors.success }]}>✓ {lastReleaseCue}</Text>
              </View>
            )}

            <View style={[styles.sitCard, { backgroundColor: colors.backgroundSecondary }]}>
              <View style={styles.sitHeaderRow}>
                <Text style={[styles.sitTimerText, { color: colors.primary }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {formatTimer(secondsLeft)}
                </Text>
                <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rs(6) }}>
                  {([5, 10, 15] as const).map((m) => (
                    <TouchableOpacity
                      key={m}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: sitMinutes === m }}
                      accessibilityLabel={`${m}m`}
                      style={[
                        styles.minChip,
                        {
                          backgroundColor: sitMinutes === m ? colors.primary : colors.card,
                          borderColor: sitMinutes === m ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        completedSitRef.current = false;
                        sitEndAtRef.current = null;
                        setIsSitting(false);
                        setSitMinutes(m);
                        setSecondsLeft(m * 60);
                      }}
                    >
                      <Text style={{ fontSize: fs(11), fontWeight: '700', fontVariant: ['tabular-nums'], color: sitMinutes === m ? '#FFF' : colors.text }}>
                        {m}m
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: rs(8), marginTop: vs(8) }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    isSitting
                      ? isHant ? '⏸ 暫停靜守' : isZh ? '⏸ 暂停静守' : isEs ? '⏸ Pausar' : tx(language, "⏸ Pause")
                      : isHant ? '▶ 開始淨念靜定' : isZh ? '▶ 开始净念静定' : isEs ? '▶ Iniciar Quietud' : tx(language, "▶ Start Still Sit")
                  }
                  style={[styles.primaryBtn, { backgroundColor: colors.primary, flex: 1 }]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    if (isSitting) {
                      sitEndAtRef.current = null;
                      setIsSitting(false);
                    } else {
                      const nextSec = secondsLeft <= 0 ? sitMinutes * 60 : secondsLeft;
                      completedSitRef.current = false;
                      if (secondsLeft <= 0) {
                        setSecondsLeft(nextSec);
                      }
                      sitEndAtRef.current = Date.now() + nextSec * 1000;
                      setIsSitting(true);
                    }
                  }}
                >
                  <Text style={styles.primaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                    {isSitting
                      ? isHant ? '⏸ 暫停靜守' : isZh ? '⏸ 暂停静守' : isEs ? '⏸ Pausar' : tx(language, "⏸ Pause")
                      : isHant ? '▶ 開始淨念靜定' : isZh ? '▶ 开始净念静定' : isEs ? '▶ Iniciar Quietud' : tx(language, "▶ Start Still Sit")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    stillMindProgress.todayDone
                      ? isHant ? '今日 ✓' : isZh ? '今日 ✓' : tx(language, "Done ✓")
                      : isHant ? '完成今日' : isZh ? '完成今日' : tx(language, "Finish")
                  }
                  accessibilityState={{ selected: stillMindProgress.todayDone, busy: finishing, disabled: finishing }}
                  disabled={finishing}
                  style={[
                    styles.doneBtn,
                    {
                      borderColor: colors.primary,
                      backgroundColor: stillMindProgress.todayDone ? safeHexAlpha(colors.success, '18', '#2E7D32') : 'transparent',
                      opacity: finishing ? 0.7 : 1,
                    },
                  ]}
                  onPress={async () => {
                    if (finishingRef.current) return;
                    finishingRef.current = true;
                    sitEndAtRef.current = null;
                    setFinishing(true);
                    try {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                      completedSitRef.current = true;
                      setIsSitting(false);
                      await completeStillMindPractice(sitMinutes);
                    } catch {
                      // ignore storage errors
                    } finally {
                      finishingRef.current = false;
                      if (isMountedRef.current) {
                        setFinishing(false);
                      }
                    }
                  }}
                >
                  {finishing ? (
                    <ActivityIndicator size="small" color={stillMindProgress.todayDone ? colors.success : colors.primary} />
                  ) : (
                    <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: stillMindProgress.todayDone ? colors.success : colors.primary }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                      {stillMindProgress.todayDone
                        ? isHant ? '今日 ✓' : isZh ? '今日 ✓' : tx(language, "Done ✓")
                        : isHant ? '完成今日' : isZh ? '完成今日' : tx(language, "Finish")}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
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
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    borderWidth: 1,
    padding: rs(18),
    maxHeight: '90%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(10),
  },
  eyebrow: {
    fontSize: fs(11),
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: vs(2),
  },
  title: {
    fontSize: fs(19),
    fontWeight: '800',
  },
  closeBtn: {
    flexShrink: 0,
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  dayRow: {
    flexDirection: 'row',
    gap: rs(6),
    marginBottom: vs(10),
  },
  dayChip: {
    flex: 1,
    minWidth: 0,
    paddingVertical: vs(7),
    borderRadius: rs(9),
    borderWidth: 1,
    alignItems: 'center',
  },
  lessonCard: {
    borderRadius: rs(14),
    padding: rs(12),
    marginBottom: vs(10),
    gap: vs(5),
  },
  lessonTitle: {
    fontSize: fs(14),
    fontWeight: '800',
  },
  lessonLine: {
    fontSize: fs(12),
    lineHeight: fs(17),
  },
  lessonDrill: {
    fontSize: fs(12),
    fontWeight: '600',
    marginTop: vs(2),
  },
  sectionLabel: {
    fontSize: fs(12),
    fontWeight: '700',
    marginBottom: vs(6),
    marginTop: vs(4),
  },
  anchorRow: {
    flexDirection: 'row',
    gap: rs(6),
    marginBottom: vs(10),
  },
  anchorChip: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(7),
    paddingHorizontal: rs(4),
    alignItems: 'center',
  },
  chantBtn: {
    borderWidth: 1,
    borderRadius: rs(12),
    paddingVertical: vs(9),
    paddingHorizontal: rs(12),
    alignItems: 'center',
    marginBottom: vs(10),
  },
  chantBtnTitle: {
    fontSize: fs(14),
    fontWeight: '800',
  },
  chantBtnSub: {
    fontSize: fs(11),
    marginTop: vs(2),
    textAlign: 'center',
  },
  tagGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(7),
    marginBottom: vs(10),
  },
  tagBtn: {
    width: '48%',
    minWidth: 0,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingVertical: vs(8),
    paddingHorizontal: rs(8),
    alignItems: 'center',
  },
  tagBtnText: {
    fontSize: fs(12),
    fontWeight: '700',
    textAlign: 'center',
  },
  cueBanner: {
    borderWidth: 1,
    borderRadius: rs(10),
    padding: rs(9),
    marginBottom: vs(10),
  },
  cueText: {
    fontSize: fs(12),
    fontWeight: '700',
    lineHeight: fs(17),
  },
  sitCard: {
    borderRadius: rs(14),
    padding: rs(12),
  },
  sitHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  sitTimerText: {
    fontSize: fs(26),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  minChip: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(10),
    paddingVertical: vs(5),
  },
  primaryBtn: {
    borderRadius: rs(12),
    paddingHorizontal: rs(8),
    paddingVertical: vs(11),
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: fs(13.5),
    fontWeight: '800',
  },
  doneBtn: {
    flexShrink: 0,
    borderWidth: 1.5,
    borderRadius: rs(12),
    paddingHorizontal: rs(14),
    paddingVertical: vs(11),
    justifyContent: 'center',
    alignItems: 'center',
  },
});
