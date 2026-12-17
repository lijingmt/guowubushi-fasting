import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { isChineseLanguage } from '../utils/date';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { tx, txf } from '../i18n/uiPhrasebook';

const SCORE_LEVELS = [1, 2, 3, 4, 5];

/**
 * 今日身心体感（精力 / 饥饿 / 心情 / 睡眠）+ 腰围快速打点卡
 */
export const WellnessCard: React.FC = React.memo(() => {
  const rl = useResponsiveLayout();
  const { colors, isDarkMode, language, settings, todayWellness, saveDailyWellness } = useApp();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const useInches = !isZh && settings.weightUnit === 'lb';
  const clampRating = (v: unknown, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(1, Math.min(5, Math.round(v))) : fallback;
  const formatWaistDisplay = (waistCm?: number) => {
    if (typeof waistCm !== 'number' || !Number.isFinite(waistCm) || waistCm <= 0 || waistCm > 300) return '';
    return useInches ? `${(waistCm / 2.54).toFixed(1)} in` : `${waistCm.toFixed(1)} cm`;
  };
  const formatWaistInput = (waistCm?: number) => {
    if (typeof waistCm !== 'number' || !Number.isFinite(waistCm) || waistCm <= 0 || waistCm > 300) return '';
    return useInches ? (waistCm / 2.54).toFixed(1) : String(waistCm);
  };

  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const isMountedRef = useRef(true);
  const [energy, setEnergy] = useState(clampRating(todayWellness?.energy, 4));
  const [hunger, setHunger] = useState(clampRating(todayWellness?.hunger, 2));
  const [mood, setMood] = useState(clampRating(todayWellness?.mood, 4));
  const [sleep, setSleep] = useState(clampRating(todayWellness?.sleep, 4));
  const [waistText, setWaistText] = useState(formatWaistInput(todayWellness?.waistCm));

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (todayWellness) {
      setEnergy(clampRating(todayWellness.energy, 4));
      setHunger(clampRating(todayWellness.hunger, 2));
      setMood(clampRating(todayWellness.mood, 4));
      setSleep(clampRating(todayWellness.sleep, 4));
      setWaistText(formatWaistInput(todayWellness.waistCm));
    } else {
      setEnergy(4);
      setHunger(2);
      setMood(4);
      setSleep(4);
      setWaistText('');
    }
  }, [todayWellness, useInches]);

  const handleSave = async () => {
    if (savingRef.current) return;
    const trimmedWaist = waistText.trim();
    let validWaistCm: number | undefined;
    if (trimmedWaist.length > 0) {
      const normalizedWaist = trimmedWaist.replace(',', '.');
      const validFormat = /^\d+(\.\d{1,2})?$/.test(normalizedWaist);
      const parsedInput = validFormat ? parseFloat(normalizedWaist) : NaN;
      const waistCm = useInches ? Math.round(parsedInput * 2.54 * 10) / 10 : parsedInput;
      if (!validFormat || !Number.isFinite(parsedInput) || waistCm < 40 || waistCm > 220) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        Alert.alert(
          isHant ? '數值無效' : isZh ? '数值无效' : tx(language, 'Invalid Value'),
          useInches
            ? (isEs ? 'Introduce una cintura válida (16–86 in).' : tx(language, 'Please enter a realistic waist measurement (16–86 in).'))
            : isHant
            ? '請輸入合理的腰圍數值（40–220 cm）。'
            : isZh
            ? '请输入合理的腰围数值（40–220 cm）。'
            : tx(language, 'Please enter a realistic waist measurement (40–220 cm).')
        );
        return;
      }
      validWaistCm = waistCm;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await saveDailyWellness({
        energy,
        hunger,
        mood,
        sleep,
        waistCm: validWaistCm,
        note: todayWellness?.note,
      });
      if (!isMountedRef.current) return;
      setExpanded(false);
      Alert.alert(
        isHant ? '已記錄今日體感' : isZh ? '已记录今日体感' : isEs ? 'Registro Guardado' : tx(language, "Saved"),
        isHant
          ? '可在「我的 → 統計 → 身心」查看斷食前後狀態對比。'
          : isZh
          ? '可在“我的 → 统计 → 身心”查看断食前后状态对比。'
          : isEs
          ? 'Consulta tus tendencias en Perfil → Estadísticas → Bienestar.'
          : tx(language, "View your trends under Me → Stats → Wellness.")
      );
    } catch {
      if (isMountedRef.current) {
        Alert.alert(
          isHant ? '保存失敗' : isZh ? '保存失败' : tx(language, 'Failed')
        );
      }
    } finally {
      savingRef.current = false;
      if (isMountedRef.current) {
        setSaving(false);
      }
    }
  };

  const rows: {
    key: string;
    label: string;
    val: number;
    set: (v: number) => void;
    lowHint: string;
    highHint: string;
  }[] = [
    {
      key: 'energy',
      label: isZh ? '⚡ 精力清醒' : isEs ? '⚡ Energía' : tx(language, "⚡ Energy"),
      val: energy,
      set: setEnergy,
      lowHint: isZh ? '疲倦' : isEs ? 'Baja' : tx(language, "Low"),
      highHint: isZh ? '清明' : isEs ? 'Alta' : tx(language, "High"),
    },
    {
      key: 'sleep',
      label: isZh ? '🌙 昨夜睡眠' : isEs ? '🌙 Sueño' : tx(language, "🌙 Sleep"),
      val: sleep,
      set: setSleep,
      lowHint: isHant ? '淺眠' : isZh ? '浅眠' : isEs ? 'Ligero' : tx(language, "Poor"),
      highHint: isZh ? '深沉' : isEs ? 'Profundo' : tx(language, "Deep"),
    },
    {
      key: 'mood',
      label: isZh ? '🫧 心境平和' : isEs ? '🫧 Ánimo' : tx(language, "🫧 Mood"),
      val: mood,
      set: setMood,
      lowHint: isZh ? '浮躁' : isEs ? 'Tenso' : tx(language, "Tense"),
      highHint: isHant ? '安穩' : isZh ? '安稳' : isEs ? 'Sereno' : tx(language, "Calm"),
    },
    {
      key: 'hunger',
      label: isHant ? '🍃 飢餓強度' : isZh ? '🍃 饥饿强度' : isEs ? '🍃 Hambre' : tx(language, "🍃 Hunger"),
      val: hunger,
      set: setHunger,
      lowHint: isHant ? '無感' : isZh ? '无感' : isEs ? 'Nula' : tx(language, "None"),
      highHint: isHant ? '較強' : isZh ? '较强' : isEs ? 'Fuerte' : tx(language, "Strong"),
    },
  ];

  const cardLabel = isHant ? '身心體感與腰圍' : isZh ? '身心体感与腰围' : isEs ? 'Cuerpo-Mente y Cintura' : tx(language, 'Mind-Body & Waist');
  const saveLabel = isHant ? '保存今日體感' : isZh ? '保存今日体感' : isEs ? 'Guardar Registro' : tx(language, 'Save Daily Log');

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={cardLabel}
        style={styles.headerRow}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          setExpanded(!expanded);
        }}
        activeOpacity={0.85}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            {cardLabel}
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {todayWellness
              ? isHant
                ? `精力 ${clampRating(todayWellness.energy, 4)}/5 · 睡眠 ${clampRating(todayWellness.sleep, 4)}/5${typeof todayWellness.waistCm === 'number' && Number.isFinite(todayWellness.waistCm) ? ` · 腰圍 ${todayWellness.waistCm}cm` : ''}`
                : isZh
                ? `精力 ${clampRating(todayWellness.energy, 4)}/5 · 睡眠 ${clampRating(todayWellness.sleep, 4)}/5${typeof todayWellness.waistCm === 'number' && Number.isFinite(todayWellness.waistCm) ? ` · 腰围 ${todayWellness.waistCm}cm` : ''}`
                : isEs
                ? `Energía ${clampRating(todayWellness.energy, 4)}/5 · Sueño ${clampRating(todayWellness.sleep, 4)}/5${typeof todayWellness.waistCm === 'number' && Number.isFinite(todayWellness.waistCm) ? ` · ${formatWaistDisplay(todayWellness.waistCm)}` : ''}`
                : txf(language, "Energy {0}/5 · Sleep {1}/5{2}", clampRating(todayWellness.energy, 4), clampRating(todayWellness.sleep, 4), typeof todayWellness.waistCm === 'number' && Number.isFinite(todayWellness.waistCm) ? ` · ${formatWaistDisplay(todayWellness.waistCm)}` : '')
              : isHant
              ? '點此記錄今日精力、睡眠、飢餓與腰圍'
              : isZh
              ? '点此记录今日精力、睡眠、饥饿与腰围'
              : isEs
              ? 'Toca para registrar energía, sueño, hambre y cintura'
              : tx(language, "Tap to log energy, sleep, hunger & waist")}
          </Text>
        </View>
        <Text style={[styles.chevron, { color: colors.primary }]}>
          {expanded
            ? isZh ? '收起 ▴' : isEs ? 'Ocultar ▴' : tx(language, "Hide ▴")
            : todayWellness
            ? isZh ? '修改 ▾' : isEs ? 'Editar ▾' : tx(language, "Edit ▾")
            : isZh ? '打卡 ▾' : isEs ? 'Registrar ▾' : tx(language, "Log ▾")}
        </Text>
      </TouchableOpacity>

      {expanded && (
        <View style={[styles.body, { borderTopColor: colors.divider }]}>
          {rows.map((r) => (
            <View key={r.key} style={styles.metricRow}>
              <View style={styles.metricLabelCol}>
                <Text
                  style={[styles.metricLabel, { color: colors.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {r.label}
                </Text>
                <Text style={[styles.metricScaleHint, { color: colors.textLight }]}>
                  {r.lowHint} → {r.highHint}
                </Text>
              </View>
              <View accessibilityRole="tablist" style={[styles.dotsRow, rl.isNarrowCover && { gap: rs(3) }]}>
                {SCORE_LEVELS.map((num) => {
                  const active = r.val === num;
                  return (
                    <TouchableOpacity
                      key={num}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${r.label} ${num}/5`}
                      hitSlop={{ top: 8, bottom: 8, left: 3, right: 3 }}
                      style={[
                        styles.scoreBtn,
                        rl.isNarrowCover && { width: rs(26), height: rs(26) },
                        {
                          backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        r.set(num);
                      }}
                    >
                      <Text style={[styles.scoreBtnText, { color: active ? '#FFF' : colors.textSecondary }]}>
                        {num}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}

          <View style={styles.waistRow}>
            <Text
              style={[styles.metricLabel, styles.waistLabel, { color: colors.text }]}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {isHant
                ? '📏 今日腰圍 (cm，選填)'
                : isZh
                ? '📏 今日腰围 (cm，选填)'
                : useInches
                ? (isEs ? '📏 Cintura in (opcional)' : tx(language, "📏 Waist in (optional)"))
                : (isEs ? '📏 Cintura cm (opcional)' : tx(language, "📏 Waist cm (optional)"))}
            </Text>
            <TextInput
              accessibilityLabel={isHant ? '腰圍' : isZh ? '腰围' : useInches ? tx(language, "📏 Waist in (optional)") : tx(language, "📏 Waist cm (optional)")}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              style={[
                styles.waistInput,
                rl.isNarrowCover && { width: rs(84) },
                {
                  color: colors.text,
                  backgroundColor: colors.backgroundSecondary,
                  borderColor: colors.border,
                },
              ]}
              value={waistText}
              maxLength={8}
              onChangeText={setWaistText}
              placeholder={useInches ? 'e.g. 30.5' : 'e.g. 74.5'}
              placeholderTextColor={colors.textLight}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
            />
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={saveLabel}
            accessibilityState={{ busy: saving, disabled: saving }}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.78 : 1 }]}
            onPress={() => {
              void handleSave();
            }}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>{saveLabel}</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(16),
    borderWidth: 1,
    padding: rs(14),
    marginTop: vs(12),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  eyebrow: {
    fontSize: fs(11),
    fontWeight: '800',
    marginBottom: vs(2),
  },
  title: {
    fontSize: fs(14),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  chevron: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  body: {
    marginTop: vs(12),
    paddingTop: vs(12),
    borderTopWidth: 1,
    gap: vs(10),
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  metricLabelCol: {
    flex: 1,
    minWidth: 0,
  },
  waistLabel: {
    flex: 1,
    minWidth: 0,
  },
  metricLabel: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  metricScaleHint: {
    fontSize: fs(10),
    marginTop: vs(1),
  },
  dotsRow: {
    flexDirection: 'row',
    gap: rs(5),
  },
  scoreBtn: {
    width: rs(30),
    height: rs(30),
    borderRadius: rs(8),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBtnText: {
    fontSize: fs(12),
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  waistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: vs(4),
    gap: rs(10),
  },
  waistInput: {
    width: rs(100),
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
    fontSize: fs(13),
    textAlign: 'center',
  },
  saveBtn: {
    marginTop: vs(4),
    borderRadius: rs(12),
    paddingVertical: vs(11),
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: fs(14),
    fontWeight: '700',
  },
});
