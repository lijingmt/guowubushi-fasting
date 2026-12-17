import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import { View, Text, StyleSheet, Pressable, TouchableOpacity, Modal, TextInput, Switch, ScrollView, Dimensions, Animated, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { responsiveSize, fs, rs, vs, responsive, useResponsiveLayout } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { MeditationType } from '../types';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import { getLastWeight, saveLastWeight } from '../services/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocalDateString, isChineseLanguage } from '../utils/date';
import {
  computeMissingPracticeAdditions,
  deriveAutoCheckInState,
  type DailyCheckInPracticePatch,
} from '../utils/checkInAutoSync';
import { tx, txf } from '../i18n/uiPhrasebook';

// Time options for meditation and standing meditation
const TIME_OPTIONS = [
  { label: '5', value: 5 },
  { label: '10', value: 10 },
  { label: '15', value: 15 },
  { label: '20', value: 20 },
  { label: '30', value: 30 },
  { label: '45', value: 45 },
  { label: '60', value: 60 },
];

// Weight ranges
const WEIGHT_KG_MIN = 40;
const WEIGHT_KG_MAX = 120;
const WEIGHT_LB_MIN = 88;  // ~40kg
const WEIGHT_LB_MAX = 264; // ~120kg

// Conversion functions
const kgToLb = (kg: number) => Math.round(kg * 2.20462);
const lbToKg = (lb: number) => Math.round(lb / 2.20462);

const CHECKIN_COMPLETED_GRADIENT = ['#265947', '#3D7B65'] as const;
const CHECKIN_SKIPPED_GRADIENT = ['#8B9690', '#6E7872'] as const;
const CHECKIN_CTA_GRADIENT = ['#265947', '#C68B33'] as const;

export const CheckInCard: React.FC = React.memo(() => {
  const {
    t,
    hasCheckedToday,
    todayCheckIn,
    dailyCheckIn,
    stats,
    addWeight,
    addWater,
    addPractice,
    deleteTodayPracticeAndWater,
    colors,
    isDarkMode,
    language,
    settings,
    updateSettings,
    weightRecords,
    practiceRecords,
    waterRecords,
    stillMindState,
  } = useApp();

  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const reduceMotion = useReduceMotion();
  const weightUnit = settings.weightUnit; // 'kg' or 'lb'
  const weightMin = weightUnit === 'lb' ? WEIGHT_LB_MIN : WEIGHT_KG_MIN;
  const weightMax = weightUnit === 'lb' ? WEIGHT_LB_MAX : WEIGHT_KG_MAX;

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'checkIn' | 'weightPicker'>('checkIn');
  const [notes, setNotes] = useState('');
  const [weight, setWeight] = useState('');
  const [lastWeightKg, setLastWeightKg] = useState<number | null>(null);
  const [tempWeight, setTempWeight] = useState(weightMin);
  const [isAbstinence, setIsAbstinence] = useState(false);
  const [selectedWater, setSelectedWater] = useState<number | null>(null);
  const [showTraditionalOptions, setShowTraditionalOptions] = useState(Boolean(settings.traditionalMode));
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const revealTraditional = Boolean(settings.traditionalMode) || showTraditionalOptions;
  const [todayDateStr, setTodayDateStr] = useState(() => getLocalDateString());
  useForegroundInterval(() => {
    const current = getLocalDateString();
    setTodayDateStr((prev) => (prev === current ? prev : current));
  }, 60000);
  const autoState = useMemo(
    () =>
      deriveAutoCheckInState({
        today: todayDateStr,
        practiceRecords,
        waterRecords,
        stillMindState,
        existingCheckIn: todayCheckIn,
      }),
    [todayDateStr, practiceRecords, waterRecords, stillMindState, todayCheckIn]
  );

  // Unfreeze animation states
  const [showUnfreezeAnimation, setShowUnfreezeAnimation] = useState(false);
  const [unfreezeStage, setUnfreezeStage] = useState<'ice' | 'shattering' | 'fire'>('ice');
  const iceScale = useRef(new Animated.Value(0)).current;
  const iceOpacity = useRef(new Animated.Value(0)).current;
  const fireScale = useRef(new Animated.Value(0)).current;
  const fireOpacity = useRef(new Animated.Value(0)).current;
  const mountedRef = useRef(true);
  const submittingRef = useRef(false);
  const unfreezeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const unfreezeReduceMotionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const weightScrollRef = useRef<ScrollView | null>(null);
  const weightScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const weightUnitRef = useRef(weightUnit);
  weightUnitRef.current = weightUnit;

  // Shards animation values (8 pieces flying outward)
  const shardTranslations = useRef(
    Array.from({ length: 8 }, (_, i) => {
      const angle = (i * 45 * Math.PI) / 180; // 8 directions, 45 degrees apart
      return {
        x: new Animated.Value(0),
        y: new Animated.Value(0),
        rotate: new Animated.Value(0),
        scale: new Animated.Value(1),
        opacity: new Animated.Value(1),
      };
    })
  ).current;

  // Unmount cleanup
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      unfreezeAnimRef.current?.stop();
      if (unfreezeReduceMotionTimerRef.current) {
        clearTimeout(unfreezeReduceMotionTimerRef.current);
        unfreezeReduceMotionTimerRef.current = null;
      }
      if (weightScrollTimerRef.current) {
        clearTimeout(weightScrollTimerRef.current);
        weightScrollTimerRef.current = null;
      }
    };
  }, []);

  // Scroll wheel picker to active tempWeight when opened
  useEffect(() => {
    if (showModal && modalMode === 'weightPicker') {
      if (weightScrollTimerRef.current) clearTimeout(weightScrollTimerRef.current);
      const targetIndex = Math.max(0, Math.min(weightMax - weightMin, Math.round(tempWeight) - weightMin));
      weightScrollTimerRef.current = setTimeout(() => {
        weightScrollTimerRef.current = null;
        weightScrollRef.current?.scrollTo?.({ y: targetIndex * rs(50), animated: false });
      }, 30);
      return () => {
        if (weightScrollTimerRef.current) {
          clearTimeout(weightScrollTimerRef.current);
          weightScrollTimerRef.current = null;
        }
      };
    }
  }, [showModal, modalMode, weightMin, weightMax]);

  // Load last weight on mount
  useEffect(() => {
    void loadLastWeight();
  }, []);

  const loadLastWeight = async () => {
    try {
      const lastWeight = await getLastWeight();
      if (!mountedRef.current) return;
      if (lastWeight && Number.isFinite(lastWeight) && lastWeight > 0) {
        setLastWeightKg(lastWeight);
        // Convert to current unit
        const displayWeight = weightUnitRef.current === 'lb' ? kgToLb(lastWeight) : lastWeight;
        setWeight(displayWeight.toString());
        setTempWeight(displayWeight);
      }
    } catch {}
  };

  // Update displayed weight when unit changes
  useEffect(() => {
    if (lastWeightKg) {
      const displayWeight = weightUnit === 'lb' ? kgToLb(lastWeightKg) : lastWeightKg;
      setWeight(displayWeight.toString());
      setTempWeight(displayWeight);
    }
  }, [weightUnit]);

  // Practice states
  const [isMeditation, setIsMeditation] = useState(false);
  const [meditationType, setMeditationType] = useState<MeditationType>('cross_leg');
  const [selectedMeditationTime, setSelectedMeditationTime] = useState<number | null>(null);
  const [isStandingMeditation, setIsStandingMeditation] = useState(false);
  const [selectedStandingTime, setSelectedStandingTime] = useState<number | null>(null);
  const [isScriptureChanting, setIsScriptureChanting] = useState(false);
  const [isScriptureListening, setIsScriptureListening] = useState(false);

  // Water options
  const waterOptions = [
    { label: '500ml', value: 500 },
    { label: '1000ml', value: 1000 },
    { label: '1500ml', value: 1500 },
    { label: '2000ml', value: 2000 },
    { label: '>2000ml', value: 2500 },
  ];

  const getAbstinenceNote = () => {
    if (isChineseLanguage(language)) return isHant ? '🙏 禁慾完成' : '🙏 禁欲完成';
    return tx(language, '🙏 Mindful Restraint Completed');
  };

  const getWaterNote = (waterText: string) => {
    if (isChineseLanguage(language)) return `💧 ${isHant ? '飲水' : '饮水'} ${waterText}`;
    return txf(language, '💧 Water {0}', waterText);
  };

  const getMeditationNote = () => {
    const typeLabel = meditationType === 'cross_leg' ? t.meditationCrossLeg : t.meditationSingleLeg;
    if (isChineseLanguage(language)) return `🧘 打坐(${typeLabel}) ${selectedMeditationTime}${isHant ? '分鐘' : '分钟'}`;
    return txf(language, '🧘 Meditation ({0}) {1}min', typeLabel, selectedMeditationTime ?? 0);
  };

  const getStandingNote = () => {
    if (isChineseLanguage(language)) return `🧍 ${isHant ? '站樁' : '站桩'} ${selectedStandingTime}${isHant ? '分鐘' : '分钟'}`;
    return txf(language, '🧍 Standing Qigong {0}min', selectedStandingTime ?? 0);
  };

  const getChantingNote = () => {
    if (isChineseLanguage(language)) return isHant ? '📿 誦經 (+10功德)' : '📿 诵经 (+10功德)';
    return tx(language, '📿 Mantra / Chanting (+10 Zen pts)');
  };

  const getListeningNote = () => {
    if (isChineseLanguage(language)) return isHant ? '🎧 聽經 (+5功德)' : '🎧 听经 (+5功德)';
    return tx(language, '🎧 Wisdom Audio (+5 Zen pts)');
  };

  const resetForm = () => {
    // Don't reset weight - keep the current value
    // setNotes('');
    setNotes('');
    setIsAbstinence(false);
    setSelectedWater(null);
    setIsMeditation(false);
    setMeditationType('cross_leg');
    setSelectedMeditationTime(null);
    setIsStandingMeditation(false);
    setSelectedStandingTime(null);
    setIsScriptureChanting(false);
    setIsScriptureListening(false);
  };

  const startUnfreezeAnimation = () => {
    unfreezeAnimRef.current?.stop();
    if (unfreezeReduceMotionTimerRef.current) {
      clearTimeout(unfreezeReduceMotionTimerRef.current);
      unfreezeReduceMotionTimerRef.current = null;
    }
    if (reduceMotion) {
      setShowUnfreezeAnimation(true);
      setUnfreezeStage('fire');
      fireOpacity.setValue(1);
      fireScale.setValue(1);
      unfreezeReduceMotionTimerRef.current = setTimeout(() => {
        unfreezeReduceMotionTimerRef.current = null;
        if (mountedRef.current) {
          setShowUnfreezeAnimation(false);
        }
      }, 650);
      return;
    }
    setShowUnfreezeAnimation(true);
    setUnfreezeStage('ice');

    // Reset all animation values
    iceScale.setValue(0);
    iceOpacity.setValue(0);
    fireScale.setValue(0);
    fireOpacity.setValue(0);
    shardTranslations.forEach(shard => {
      shard.x.setValue(0);
      shard.y.setValue(0);
      shard.rotate.setValue(0);
      shard.scale.setValue(1);
      shard.opacity.setValue(1);
    });

    // Single shake cycle (faster)
    const shakeCycle = Animated.sequence([
      Animated.timing(iceScale, { toValue: 1.15, duration: 30, useNativeDriver: true }),
      Animated.timing(iceScale, { toValue: 0.9, duration: 30, useNativeDriver: true }),
      Animated.timing(iceScale, { toValue: 1, duration: 30, useNativeDriver: true }),
    ]);

    // Complete animation sequence
    const fullAnimation = Animated.sequence([
      // Stage 1: Ice block appears (bounce effect)
      Animated.timing(iceOpacity, { toValue: 1, duration: 100, useNativeDriver: true }),
      Animated.spring(iceScale, { toValue: 1.1, friction: 4, useNativeDriver: true }),
      Animated.spring(iceScale, { toValue: 1, friction: 4, useNativeDriver: true }),
      // Stage 2: Shake 3 times
      shakeCycle,
      shakeCycle,
      shakeCycle,
      // Stage 3: SHATTER!
      Animated.timing(iceOpacity, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]);

    unfreezeAnimRef.current = fullAnimation;
    fullAnimation.start(({ finished }) => {
      if (!finished || !mountedRef.current) return;
      // Stage 3: SHATTER! - Animate shards
      setUnfreezeStage('shattering');

      const shardAnimations = shardTranslations.map((shard, i) => {
        const angle = (i * 45 * Math.PI) / 180;
        const distance = 120 + Math.random() * 30;
        const destX = Math.cos(angle) * distance;
        const destY = Math.sin(angle) * distance;
        const rotation = (Math.random() - 0.5) * 720;

        return Animated.parallel([
          Animated.timing(shard.x, { toValue: destX, duration: 350, useNativeDriver: true }),
          Animated.timing(shard.y, { toValue: destY, duration: 350, useNativeDriver: true }),
          Animated.timing(shard.rotate, { toValue: rotation, duration: 350, useNativeDriver: true }),
          Animated.timing(shard.opacity, { toValue: 0, duration: 250, delay: 100, useNativeDriver: true }),
        ]);
      });

      const shardParallel = Animated.parallel(shardAnimations);
      unfreezeAnimRef.current = shardParallel;
      shardParallel.start(({ finished: shardsFinished }) => {
        if (!shardsFinished || !mountedRef.current) return;
        // Stage 4: Fire appears
        setUnfreezeStage('fire');
        const fireAppearAnimation = Animated.sequence([
          Animated.timing(fireOpacity, { toValue: 1, duration: 100, useNativeDriver: true }),
          Animated.spring(fireScale, { toValue: 1.2, friction: 5, useNativeDriver: true }),
          Animated.spring(fireScale, { toValue: 1, friction: 5, useNativeDriver: true }),
          Animated.delay(300),
          Animated.timing(fireOpacity, { toValue: 0, duration: 250, useNativeDriver: true }),
        ]);

        unfreezeAnimRef.current = fireAppearAnimation;
        fireAppearAnimation.start(({ finished: fireFinished }) => {
          if (!fireFinished || !mountedRef.current) return;
          setShowUnfreezeAnimation(false);
        });
      });
    });
  };

  const openCheckInModal = () => {
    // Reset form first
    resetForm();
    const today = getLocalDateString();
    const latestAuto = deriveAutoCheckInState({
      today,
      practiceRecords,
      waterRecords,
      stillMindState,
      existingCheckIn: todayCheckIn,
    });

    // Load existing check-in notes/abstinence when editing
    if (todayCheckIn) {
      if (todayCheckIn.notes) {
        const notesStr = typeof todayCheckIn.notes === 'string' ? todayCheckIn.notes : JSON.stringify(todayCheckIn.notes);
        const userNotes = notesStr
          .split('\n')
          .filter(line =>
            !line.startsWith('🙏') &&
            !line.startsWith('💧') &&
            !line.startsWith('🧘') &&
            !line.startsWith('🧍') &&
            !line.startsWith('📿') &&
            !line.startsWith('🎧')
          )
          .join('\n')
          .trim();
        setNotes(userNotes);

        const notesLower = notesStr.toLowerCase();
        const hasAbstinence =
          notesStr.split('\n').some((line) => line.trim().startsWith('🙏')) ||
          notesLower.includes('炼丹') ||
          notesLower.includes('煉丹') ||
          notesLower.includes('禁欲') ||
          notesLower.includes('禁慾') ||
          notesLower.includes('abstinence') ||
          notesLower.includes('mindful restraint') ||
          notesLower.includes('abstinencia') ||
          notesLower.includes('autocontrol consciente');
        setIsAbstinence(hasAbstinence);
      }
    }

    // Auto-tick practices from meditation sessions, 7-day still-mind, scripture listening, standing meditation & water
    if (latestAuto.meditation) {
      setIsMeditation(true);
      setMeditationType(latestAuto.meditationType || 'cross_leg');
      setSelectedMeditationTime(latestAuto.meditationMinutes);
    }
    if (latestAuto.standingMeditation) {
      setIsStandingMeditation(true);
      setSelectedStandingTime(latestAuto.standingMeditationMinutes);
    }
    if (latestAuto.scriptureChanting) {
      setIsScriptureChanting(true);
    }
    if (latestAuto.scriptureListening) {
      setIsScriptureListening(true);
    }
    if (latestAuto.scriptureChanting || latestAuto.scriptureListening) {
      setShowTraditionalOptions(true);
    }
    if (latestAuto.waterMl !== null) {
      setSelectedWater(latestAuto.waterMl);
    }

    // Load today's weight or fallback to last recorded weight
    const todayWeightRecord = weightRecords.find(r => r.date === today);
    if (todayWeightRecord) {
      const weightInKg = todayWeightRecord.weight;
      if (typeof weightInKg === 'number' && Number.isFinite(weightInKg) && weightInKg > 0) {
        setLastWeightKg(weightInKg);
        const displayWeight = weightUnit === 'lb' ? kgToLb(weightInKg) : weightInKg;
        setWeight(displayWeight.toString());
        setTempWeight(displayWeight);
      }
    } else {
      const lastWeightRec = weightRecords.length > 0 ? weightRecords[weightRecords.length - 1] : null;
      if (lastWeightRec) {
        const weightInKg = lastWeightRec.weight;
        if (typeof weightInKg === 'number' && Number.isFinite(weightInKg) && weightInKg > 0) {
          setLastWeightKg(weightInKg);
          const displayWeight = weightUnit === 'lb' ? kgToLb(weightInKg) : weightInKg;
          setWeight(displayWeight.toString());
          setTempWeight(displayWeight);
        }
      }
    }

    setShowModal(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };

  const handleCheckIn = async (completed: boolean) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    try {
      const today = getLocalDateString();

      const parsedWeight = parseFloat(weight.trim().replace(',', '.'));
      if (Number.isFinite(parsedWeight) && parsedWeight > 0) {
        let weightInKg = weightUnit === 'lb' ? lbToKg(parsedWeight) : parsedWeight;
        if (Number.isFinite(weightInKg) && weightInKg >= 20 && weightInKg <= 350) {
          weightInKg = Number(weightInKg.toFixed(1));
          await addWeight(weightInKg);
          await saveLastWeight(weightInKg);
          if (mountedRef.current) setLastWeightKg(weightInKg);
        }
      }

      if (selectedWater) {
        const todayWaterTotal = waterRecords
          .filter(r => r.date === today)
          .reduce((sum, r) => sum + (Number.isFinite(r.amount) && r.amount > 0 ? r.amount : 0), 0);
        if (selectedWater > todayWaterTotal) {
          await addWater(selectedWater - todayWaterTotal);
        }
      }

      // Add only missing practice deltas so rich MeditationScreen/StillMind logs (mode/scriptureId) are never wiped or double-counted
      const additions = computeMissingPracticeAdditions({
        today,
        existingPractices: practiceRecords,
        desired: {
          meditation: isMeditation,
          meditationMinutes: selectedMeditationTime,
          standingMeditation: isStandingMeditation,
          standingMeditationMinutes: selectedStandingTime,
          scriptureChanting: isScriptureChanting,
          scriptureListening: isScriptureListening,
        },
      });
      if (additions.addMeditationDeltaMinutes > 0) {
        await addPractice('meditation', additions.addMeditationDeltaMinutes, meditationType);
      }
      if (additions.addStandingDeltaMinutes > 0) {
        await addPractice('standing_meditation', additions.addStandingDeltaMinutes);
      }
      if (additions.addChanting) {
        await addPractice('scripture_chanting');
      }
      if (additions.addListening) {
        await addPractice('scripture_listening');
      }

      let finalNotes = notes;
      if (isAbstinence) {
        finalNotes = finalNotes ? `${finalNotes}\n${getAbstinenceNote()}` : getAbstinenceNote();
      }
      if (selectedWater) {
        const waterText = selectedWater >= 2500 ? '>2000ml' : `${selectedWater}ml`;
        finalNotes = finalNotes ? `${finalNotes}\n${getWaterNote(waterText)}` : getWaterNote(waterText);
      }
      if (isMeditation && selectedMeditationTime) {
        finalNotes = finalNotes ? `${finalNotes}\n${getMeditationNote()}` : getMeditationNote();
      }
      if (isStandingMeditation && selectedStandingTime) {
        finalNotes = finalNotes ? `${finalNotes}\n${getStandingNote()}` : getStandingNote();
      }
      if (isScriptureChanting) {
        finalNotes = finalNotes ? `${finalNotes}\n${getChantingNote()}` : getChantingNote();
      }
      if (isScriptureListening) {
        finalNotes = finalNotes ? `${finalNotes}\n${getListeningNote()}` : getListeningNote();
      }

      const practicePatch: DailyCheckInPracticePatch = {
        meditation: isMeditation,
        meditationType: isMeditation ? meditationType : undefined,
        meditationMinutes: isMeditation ? (selectedMeditationTime || undefined) : undefined,
        standingMeditation: isStandingMeditation,
        standingMeditationMinutes: isStandingMeditation ? (selectedStandingTime || undefined) : undefined,
        scriptureChanting: isScriptureChanting,
        scriptureListening: isScriptureListening,
      };

      await dailyCheckIn(completed, finalNotes || undefined, practicePatch);
      if (!mountedRef.current) return;

      // Check if user was in frozen state and just completed check-in
      const wasFrozen = stats.streakInGracePeriod && completed && !hasCheckedToday;
      if (wasFrozen) {
        startUnfreezeAnimation();
      }

      resetForm();
      setShowModal(false);
    } catch {
      /* ignore storage errors */
    } finally {
      submittingRef.current = false;
    }
  };

  // 响应式样式
  const styles = useMemo(() => createResponsiveStyles(), []);

  // 渲染主内容（根据是否已打卡）
  const renderMainContent = () => {
    if (hasCheckedToday && todayCheckIn) {
      return (
        <>
          <LinearGradient
            colors={todayCheckIn.completed ? CHECKIN_COMPLETED_GRADIENT : CHECKIN_SKIPPED_GRADIENT}
            style={styles.completedContainer}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.completedIcon}>
              {todayCheckIn.completed ? '🔥' : '😔'}
            </Text>
            <Text style={styles.completedTitle}>
              {todayCheckIn.completed ? t.todayCompleted : t.todayNotCompleted}
            </Text>
            <View style={styles.streakRow}>
              <Text style={styles.streakLabel}>{t.streak}</Text>
              <Text style={styles.streakValue}>{stats.currentStreak}</Text>
              <Text style={styles.streakDays}>{t.dayUnit}</Text>
            </View>
            {todayCheckIn.notes && (
              <Text style={styles.notes}>
                {typeof todayCheckIn.notes === 'string' ? todayCheckIn.notes : JSON.stringify(todayCheckIn.notes)}
              </Text>
            )}
          </LinearGradient>

          {/* Edit/Re-check button */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isZh ? '修改打卡' : isEs ? 'Editar registro' : tx(language, 'Edit Check-in')}
            style={[styles.editCheckInButton, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              openCheckInModal();
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.editCheckInButtonText, { color: colors.textSecondary }]}>
              ✏️ {isZh ? '修改打卡' : isEs ? 'Editar registro' : tx(language, "Edit Check-in")}
            </Text>
          </TouchableOpacity>
        </>
      );
    }

    const autoPreviewParts: string[] = [];
    if (autoState.meditation) {
      autoPreviewParts.push(
        isZh ? `打坐 ${autoState.meditationMinutes || 5}${isHant ? '分鐘' : '分钟'}` : txf(language, "Meditation {0}m", autoState.meditationMinutes || 5)
      );
    }
    if (autoState.scriptureChanting) {
      autoPreviewParts.push(isZh ? (isHant ? '誦經' : '诵经') : isEs ? 'Canto' : tx(language, "Chanting"));
    }
    if (autoState.scriptureListening) {
      autoPreviewParts.push(isZh ? (isHant ? '聽經' : '听经') : isEs ? 'Sutra' : tx(language, "Scripture"));
    }

    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${t.checkInToday} · ${t.checkInQuestion}`}
        style={styles.checkInButton}
        onPress={openCheckInModal}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={CHECKIN_CTA_GRADIENT}
          style={styles.checkInGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.checkInTitle}>{t.checkInToday}</Text>
          <Text style={styles.checkInSubtitle}>{t.checkInQuestion}</Text>
          {autoState.hasAutoPractice && autoPreviewParts.length > 0 && (
            <View
              style={{
                marginTop: vs(8),
                paddingHorizontal: rs(10),
                paddingVertical: vs(4),
                borderRadius: rs(999),
                backgroundColor: 'rgba(255,255,255,0.18)',
              }}
            >
              <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: '#FFFFFF' }}>
                {`✓ ${isZh ? (isHant ? '已自動記錄：' : '已自动记录：') : isEs ? 'Auto-marcado: ' : tx(language, "Auto-logged: ")}${autoPreviewParts.join(' · ')}`}
              </Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <>
      {renderMainContent()}

      {showModal && (
      <Modal
        visible={showModal}
        transparent
        statusBarTranslucent
        animationType={modalMode === 'weightPicker' ? 'slide' : 'fade'}
        supportedOrientations={ALL_MODAL_ORIENTATIONS}
        onRequestClose={() => {
          if (modalMode === 'weightPicker') {
            setModalMode('checkIn');
          } else {
            setShowModal(false);
          }
        }}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[
            modalMode === 'weightPicker' ? styles.pickerOverlay : styles.modalOverlay,
            { paddingLeft: insets.left, paddingRight: insets.right },
          ]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (modalMode === 'weightPicker') {
                setModalMode('checkIn');
              } else {
                setShowModal(false);
              }
            }}
          />
          <View
            style={[
              modalMode === 'weightPicker' ? styles.pickerContent : styles.modalContent,
              {
                backgroundColor: colors.card,
                maxWidth: Math.min(rl.modalMaxWidth, 520),
                width: '100%',
                alignSelf: 'center',
                paddingBottom: Math.max(vs(16), insets.bottom + vs(8)),
              },
            ]}
          >
            {modalMode === 'checkIn' ? (
              <>
                <ScrollView
                  style={styles.modalScroll}
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled={true}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                >
                  <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{t.checkInToday}</Text>
                  <Text style={[styles.modalQuestion, { color: colors.text }]}>
                    {t.checkInQuestion}
                  </Text>
                  <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
                    {t.checkInHint}
                  </Text>

                  {/* Weight selector */}
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={t.todaysWeight}
                    style={[styles.weightSection, { backgroundColor: colors.backgroundSecondary }]}
                    onPress={() => {
                      // Use current weight value or last valid weight
                      const parsedCurrent = parseFloat(weight.trim().replace(',', '.'));
                      const currentWeight =
                        Number.isFinite(parsedCurrent) && parsedCurrent > 0
                          ? parsedCurrent
                          : lastWeightKg !== null && Number.isFinite(lastWeightKg)
                          ? weightUnit === 'lb'
                            ? kgToLb(lastWeightKg)
                            : lastWeightKg
                          : weightMin;
                      setTempWeight(Math.round(currentWeight));
                      setModalMode('weightPicker');
                    }}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                <Text style={[styles.weightLabel, { color: colors.textSecondary }]}>{t.todaysWeight}</Text>
                <View style={styles.weightSelectorButton} pointerEvents="none">
                  <Text style={[styles.weightSelectorText, { color: weight ? colors.text : colors.textLight }]}>
                    {weight || `${weightMin}`}
                  </Text>
                  <Text style={[styles.weightUnitLabel, { color: colors.textLight }]}>{weightUnit === 'lb' ? 'lb' : t.kg}</Text>
                  <Text style={[styles.weightSelectorArrow, { color: colors.textLight }]}>▼</Text>
                </View>
              </TouchableOpacity>

              {/* Abstinence toggle (traditional practice item) */}
              {revealTraditional && (
                <View style={[styles.abstinenceSection, { backgroundColor: colors.backgroundSecondary }]}>
                  <View style={styles.abstinenceRow}>
                    <Text style={[styles.abstinenceLabel, { color: colors.text }]}>🙏 {t.todaysAbstinence}</Text>
                    <Switch
                      accessibilityRole="switch"
                      accessibilityLabel={t.todaysAbstinence}
                      value={isAbstinence}
                      onValueChange={setIsAbstinence}
                      trackColor={{ false: colors.divider, true: colors.primary }}
                      ios_backgroundColor={colors.divider}
                      thumbColor="#fff"
                    />
                  </View>
                </View>
              )}

              {/* Water selection */}
              <View style={styles.waterSection}>
                <Text style={[styles.waterLabel, { color: colors.textSecondary }]}>💧 {t.todaysWater}</Text>
                <View accessibilityRole="tablist" style={styles.waterOptionsContainer}>
                  {waterOptions.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: selectedWater === option.value }}
                      accessibilityLabel={option.label}
                      style={[
                        styles.waterOption,
                        { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
                        selectedWater === option.value && {
                          backgroundColor: safeHexAlpha(colors.primary, '1F'),
                          borderColor: colors.primary,
                        },
                      ]}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        setSelectedWater(selectedWater === option.value ? null : option.value);
                      }}
                    >
                      <Text
                        style={[
                          styles.waterOptionText,
                          { color: colors.textSecondary },
                          selectedWater === option.value && [styles.waterOptionTextSelected, { color: colors.primary }],
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* === 修行部分 === */}
              <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>✨ {t.practiceTitle}</Text>
              {autoState.hasAutoPractice && (
                <View
                  style={{
                    backgroundColor: safeHexAlpha(colors.success, '14', '#2E7D32'),
                    borderColor: safeHexAlpha(colors.success, '44', '#2E7D32'),
                    borderWidth: 1,
                    borderRadius: rs(10),
                    paddingHorizontal: rs(10),
                    paddingVertical: vs(6),
                    marginBottom: vs(8),
                  }}
                >
                  <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.success }}>
                    {isZh
                      ? `${isHant ? '✨ 已根據今日修行（' : '✨ 已根据今日修行（'}${[
                          autoState.autoSources.includes('meditation') ? '打坐' : null,
                          autoState.autoSources.includes('still_mind') ? '7日一念不起' : null,
                          autoState.autoSources.includes('scripture_listening') ? (isHant ? '聽經' : '听经') : null,
                        ]
                          .filter(Boolean)
                          .join(' / ') || (isHant ? '修行記錄' : '修行记录')}${isHant ? '）自動勾選' : '）自动勾选'}`
                      : isEs
                      ? '✨ Prácticas del día auto-marcadas automáticamente'
                      : tx(language, "✨ Auto-checked from your meditation / Still-Mind / scripture practice today")}
                  </Text>
                </View>
              )}

              {/* 打坐 Meditation */}
              <View style={[styles.practiceSection, { backgroundColor: colors.backgroundSecondary }]}>
                <View style={styles.practiceHeaderRow}>
                  <Text style={[styles.practiceLabel, { color: colors.text }]}>🧘 {t.meditation}</Text>
                  <Switch
                    accessibilityRole="switch"
                    accessibilityLabel={t.meditation}
                    value={isMeditation}
                    onValueChange={setIsMeditation}
                    trackColor={{ false: colors.divider, true: colors.info }}
                    ios_backgroundColor={colors.divider}
                    thumbColor="#fff"
                  />
                </View>
                {isMeditation && (
                  <>
                    {/* 打坐类型 */}
                    <View style={styles.subOptionSection}>
                      <Text style={[styles.subOptionLabel, { color: colors.textSecondary }]}>{t.meditationType}</Text>
                      <View accessibilityRole="tablist" style={styles.optionButtonsRow}>
                        <TouchableOpacity
                          accessibilityRole="tab"
                          accessibilityState={{ selected: meditationType === 'cross_leg' }}
                          accessibilityLabel={t.meditationCrossLeg}
                          style={[
                            styles.optionButton,
                            { backgroundColor: colors.divider, borderColor: colors.border },
                            meditationType === 'cross_leg' && {
                              backgroundColor: safeHexAlpha(colors.info, '1F', '#4A7C9B'),
                              borderColor: colors.info,
                            },
                          ]}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setMeditationType('cross_leg');
                          }}
                        >
                          <Text
                            style={[
                              styles.optionButtonText,
                              { color: colors.textSecondary },
                              meditationType === 'cross_leg' && [styles.optionButtonTextSelected, { color: colors.info }],
                            ]}
                          >
                            {t.meditationCrossLeg}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="tab"
                          accessibilityState={{ selected: meditationType === 'single_leg' }}
                          accessibilityLabel={t.meditationSingleLeg}
                          style={[
                            styles.optionButton,
                            { backgroundColor: colors.divider, borderColor: colors.border },
                            meditationType === 'single_leg' && {
                              backgroundColor: safeHexAlpha(colors.info, '1F', '#4A7C9B'),
                              borderColor: colors.info,
                            },
                          ]}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setMeditationType('single_leg');
                          }}
                        >
                          <Text
                            style={[
                              styles.optionButtonText,
                              { color: colors.textSecondary },
                              meditationType === 'single_leg' && [styles.optionButtonTextSelected, { color: colors.info }],
                            ]}
                          >
                            {t.meditationSingleLeg}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                    {/* 打坐时长 */}
                    <View style={styles.subOptionSection}>
                      <Text style={[styles.subOptionLabel, { color: colors.textSecondary }]}>{t.meditationMinutes}</Text>
                      <View accessibilityRole="tablist" style={styles.timeOptionsContainer}>
                        {selectedMeditationTime !== null &&
                          !TIME_OPTIONS.some((o) => o.value === selectedMeditationTime) && (
                            <TouchableOpacity
                              key={`custom-${selectedMeditationTime}`}
                              accessibilityRole="tab"
                              accessibilityState={{ selected: true }}
                              accessibilityLabel={`${selectedMeditationTime}${t.minutes}`}
                              style={[
                                styles.timeOption,
                                { backgroundColor: safeHexAlpha(colors.info, '1F', '#4A7C9B'), borderColor: colors.info },
                              ]}
                              onPress={() => {
                                void Haptics.selectionAsync().catch(() => {});
                                setSelectedMeditationTime(null);
                              }}
                            >
                              <Text
                                style={[
                                  styles.timeOptionText,
                                  styles.timeOptionTextSelected,
                                  { color: colors.info },
                                ]}
                              >
                                {selectedMeditationTime}{t.minutes}
                              </Text>
                            </TouchableOpacity>
                          )}
                        {TIME_OPTIONS.map((option) => (
                          <TouchableOpacity
                            key={option.value}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: selectedMeditationTime === option.value }}
                            accessibilityLabel={`${option.label}${t.minutes}`}
                            style={[
                              styles.timeOption,
                              { backgroundColor: colors.divider, borderColor: colors.border },
                              selectedMeditationTime === option.value && {
                                backgroundColor: safeHexAlpha(colors.info, '1F', '#4A7C9B'),
                                borderColor: colors.info,
                              },
                            ]}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
                              setSelectedMeditationTime(selectedMeditationTime === option.value ? null : option.value);
                            }}
                          >
                            <Text
                              style={[
                                styles.timeOptionText,
                                { color: colors.textSecondary },
                                selectedMeditationTime === option.value && [styles.timeOptionTextSelected, { color: colors.info }],
                              ]}
                            >
                              {option.label}{t.minutes}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </>
                )}
              </View>

              {/* 站桩 Standing Meditation */}
              <View style={[styles.practiceSection, { backgroundColor: colors.backgroundSecondary }]}>
                <View style={styles.practiceHeaderRow}>
                  <Text style={[styles.practiceLabel, { color: colors.text }]}>🧍 {t.standingMeditation}</Text>
                  <Switch
                    accessibilityRole="switch"
                    accessibilityLabel={t.standingMeditation}
                    value={isStandingMeditation}
                    onValueChange={setIsStandingMeditation}
                    trackColor={{ false: colors.divider, true: colors.warning }}
                    ios_backgroundColor={colors.divider}
                    thumbColor="#fff"
                  />
                </View>
                {isStandingMeditation && (
                  <View style={styles.subOptionSection}>
                    <Text style={[styles.subOptionLabel, { color: colors.textSecondary }]}>{t.standingMeditationMinutes}</Text>
                    <View accessibilityRole="tablist" style={styles.timeOptionsContainer}>
                      {TIME_OPTIONS.map((option) => (
                        <TouchableOpacity
                          key={option.value}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: selectedStandingTime === option.value }}
                          accessibilityLabel={`${option.label}${t.minutes}`}
                          style={[
                            styles.timeOption,
                            { backgroundColor: colors.divider, borderColor: colors.border },
                            selectedStandingTime === option.value && {
                              backgroundColor: safeHexAlpha(colors.warning, '1F', '#C48329'),
                              borderColor: colors.warning,
                            },
                          ]}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setSelectedStandingTime(selectedStandingTime === option.value ? null : option.value);
                          }}
                        >
                          <Text
                            style={[
                              styles.timeOptionText,
                              { color: colors.textSecondary },
                              selectedStandingTime === option.value && [styles.timeOptionTextSelected, { color: colors.warning }],
                            ]}
                          >
                            {option.label}{t.minutes}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>

              {!settings.traditionalMode && (() => {
                const tradToggleLabel = showTraditionalOptions
                  ? isZh ? (isHant ? '收起傳統修行項 ▴' : '收起传统修行项 ▴') : tx(language, "Hide Traditional Items ▴")
                  : isZh ? (isHant ? '展開傳統修行項（禁慾 / 誦經 / 聽經）▾' : '展开传统修行项（禁欲 / 诵经 / 听经）▾') : tx(language, "More Traditional Practice Items ▾");
                return (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={tradToggleLabel}
                  accessibilityState={{ expanded: showTraditionalOptions }}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowTraditionalOptions(!showTraditionalOptions);
                  }}
                  style={{
                    alignSelf: 'flex-start',
                    paddingVertical: vs(6),
                    paddingHorizontal: rs(10),
                    borderRadius: rs(10),
                    backgroundColor: colors.backgroundSecondary,
                    marginBottom: vs(8),
                  }}
                >
                  <Text style={{ fontSize: fs(12), fontWeight: '600', color: colors.primary }}>
                    {tradToggleLabel}
                  </Text>
                </TouchableOpacity>
                );
              })()}

              {/* 诵经 Scripture Chanting */}
              {revealTraditional && (
                <View style={[styles.practiceSection, { backgroundColor: colors.backgroundSecondary }]}>
                  <View style={styles.practiceHeaderRow}>
                    <Text style={[styles.practiceLabel, { color: colors.text }]}>📿 {t.scriptureChanting}</Text>
                    <Switch
                      accessibilityRole="switch"
                      accessibilityLabel={t.scriptureChanting}
                      value={isScriptureChanting}
                      onValueChange={setIsScriptureChanting}
                      trackColor={{ false: colors.divider, true: colors.primary }}
                      ios_backgroundColor={colors.divider}
                      thumbColor="#fff"
                    />
                  </View>
                  {isScriptureChanting && (
                    <Text style={[styles.meritText, { color: colors.primary }]}>+10 {t.practiceMerit}</Text>
                  )}
                </View>
              )}

              {/* 听经 Scripture Listening */}
              {revealTraditional && (
                <View style={[styles.practiceSection, { backgroundColor: colors.backgroundSecondary }]}>
                  <View style={styles.practiceHeaderRow}>
                    <Text style={[styles.practiceLabel, { color: colors.text }]}>🎧 {t.scriptureListening}</Text>
                    <Switch
                      accessibilityRole="switch"
                      accessibilityLabel={t.scriptureListening}
                      value={isScriptureListening}
                      onValueChange={setIsScriptureListening}
                      trackColor={{ false: colors.divider, true: colors.success }}
                      ios_backgroundColor={colors.divider}
                      thumbColor="#fff"
                    />
                  </View>
                  {isScriptureListening && (
                    <Text style={[styles.meritText, { color: colors.success }]}>+5 {t.practiceMerit}</Text>
                  )}
                </View>
              )}

              <TextInput
                accessibilityLabel={t.addNote}
                style={[styles.notesInput, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                placeholder={t.addNote}
                placeholderTextColor={colors.textLight}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                value={notes}
                onChangeText={setNotes}
                multiline
                textAlignVertical="top"
                maxLength={100}
              />

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.notCompleted}
                  style={[styles.modalButton, styles.noButton, { backgroundColor: colors.divider }]}
                  onPress={() => void handleCheckIn(false)}
                >
                  <Text style={[styles.noButtonText, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>{t.notCompleted} 😔</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.completed}
                  style={[styles.modalButton, styles.yesButton, { backgroundColor: colors.success }]}
                  onPress={() => void handleCheckIn(true)}
                >
                  <Text style={styles.yesButtonText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>{t.completed} 🔥</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                style={styles.cancelButton}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  resetForm();
                  setShowModal(false);
                }}
              >
                <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>{t.cancel}</Text>
              </TouchableOpacity>
            </ScrollView>
              </>
            ) : (
              <>
                {/* Weight Picker Mode */}
                <View style={styles.pickerHeader}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={t.cancel}
                    hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setModalMode('checkIn');
                    }}
                  >
                    <Text style={[styles.pickerCancelText, { color: colors.textSecondary }]}>{t.cancel}</Text>
                  </TouchableOpacity>
                  <Text style={[styles.pickerTitle, { color: colors.text }]}>{t.todaysWeight}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={t.ok}
                    hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setWeight(tempWeight.toString());
                      setModalMode('checkIn');
                    }}
                  >
                    <Text style={[styles.pickerConfirmText, { color: colors.primary }]}>{t.ok}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.wheelPickerContainer}>
                  <View style={[styles.wheelPickerHighlight, { borderColor: colors.divider }]} />

                  <GestureScrollView
                    ref={weightScrollRef}
                    style={styles.wheelPickerScroll}
                    contentContainerStyle={styles.wheelPickerContent}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={rs(50)}
                    decelerationRate="fast"
                    onMomentumScrollEnd={(event) => {
                      const index = Math.round(event.nativeEvent.contentOffset.y / rs(50));
                      const newWeight = weightMin + index;
                      if (newWeight >= weightMin && newWeight <= weightMax) {
                        setTempWeight(newWeight);
                      }
                    }}
                    scrollEventThrottle={16}
                  >
                    <View style={{ height: rs(100) }} />

                    {Array.from({ length: weightMax - weightMin + 1 }, (_, i) => {
                      const value = weightMin + i;
                      return (
                        <TouchableOpacity
                          key={value}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: value === tempWeight }}
                          accessibilityLabel={`${value} ${weightUnit === 'lb' ? 'lb' : t.kg}`}
                          style={styles.wheelPickerItem}
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setTempWeight(value);
                            weightScrollRef.current?.scrollTo?.({ y: i * rs(50), animated: true });
                          }}
                        >
                          <Text style={[
                            styles.wheelPickerItemText,
                            { color: value === tempWeight ? colors.text : colors.textLight },
                            value === tempWeight && styles.wheelPickerItemSelectedText
                          ]}>
                            {value} {weightUnit === 'lb' ? 'lb' : t.kg}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}

                    <View style={{ height: rs(100) }} />
                  </GestureScrollView>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {/* Unfreeze Animation Modal */}
      {showUnfreezeAnimation && (
        <Modal
          visible={showUnfreezeAnimation}
          transparent
          statusBarTranslucent
          animationType="fade"
          supportedOrientations={ALL_MODAL_ORIENTATIONS}
          onRequestClose={() => {}}
        >
          <View accessibilityViewIsModal style={[styles.unfreezeOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}>
            {/* Ice Block Stage */}
            {unfreezeStage === 'ice' && (
              <Animated.View
                style={[
                  styles.unfreezeContent,
                  {
                    opacity: iceOpacity,
                    transform: [{ scale: iceScale }],
                  },
                ]}
              >
                <Animated.Text accessible={false} style={styles.unfreezeEmoji}>🧊</Animated.Text>
                <Animated.Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.unfreezeText}>
                  {isChineseLanguage(language) ? (isHant ? '冰塊擊碎...' : '冰块击碎...') : tx(language, 'Breaking...')}
                </Animated.Text>
              </Animated.View>
            )}

            {/* Shattering Stage - 8 shards flying outward */}
            {unfreezeStage === 'shattering' && (
              <View style={styles.unfreezeContent}>
                {shardTranslations.map((shard, i) => (
                  <Animated.View
                    key={i}
                    style={[
                      styles.shard,
                      {
                        transform: [
                          { translateX: shard.x },
                          { translateY: shard.y },
                          { rotate: shard.rotate.interpolate({
                            inputRange: [-360, 360],
                            outputRange: ['-360deg', '360deg'],
                          })},
                          { scale: shard.scale },
                        ],
                        opacity: shard.opacity,
                      },
                    ]}
                  >
                    <Text style={styles.shardEmoji}>{'🧊'}</Text>
                  </Animated.View>
                ))}
              </View>
            )}

            {/* Fire Stage */}
            {unfreezeStage === 'fire' && (
              <Animated.View
                style={[
                  styles.unfreezeContent,
                  {
                    opacity: fireOpacity,
                    transform: [{ scale: fireScale }],
                  },
                ]}
              >
                <Animated.Text accessible={false} style={styles.unfreezeEmoji}>🔥</Animated.Text>
                <Animated.Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.unfreezeText}>
                  {isChineseLanguage(language) ? (isHant ? '火苗恢復！' : '火苗恢复！') : tx(language, 'Fire Restored!')}
                </Animated.Text>
              </Animated.View>
            )}
          </View>
        </Modal>
      )}
    </>
  );
});

// 创建响应式样式
const createResponsiveStyles = () => {
  return StyleSheet.create({
    checkInButton: {
      borderRadius: responsiveSize.borderRadius.xl,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: vs(4) },
      shadowOpacity: 0.3,
      shadowRadius: rs(8),
      elevation: 8,
    },
    checkInGradient: {
      padding: responsiveSize.spacing['2xl'],
      alignItems: 'center',
    },
    checkInTitle: {
      fontSize: responsive({
        small: fs(24),
        tablet: fs(36),
        default: fs(28),
      }),
      fontWeight: 'bold',
      color: '#fff',
      marginBottom: rs(8),
    },
    checkInSubtitle: {
      fontSize: responsiveSize.fontSize.lg,
      color: 'rgba(255, 255, 255, 0.9)',
    },
    completedContainer: {
      borderRadius: responsiveSize.borderRadius.xl,
      padding: responsiveSize.spacing['2xl'],
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: vs(4) },
      shadowOpacity: 0.3,
      shadowRadius: rs(8),
      elevation: 8,
    },
    completedIcon: {
      fontSize: responsive({
        small: fs(48),
        tablet: fs(72),
        default: fs(56),
      }),
      marginBottom: rs(8),
    },
    completedTitle: {
      fontSize: responsive({
        small: fs(20),
        tablet: fs(28),
        default: fs(24),
      }),
      fontWeight: 'bold',
      color: '#fff',
      marginBottom: rs(12),
    },
    streakRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    streakLabel: {
      fontSize: responsiveSize.fontSize.lg,
      color: 'rgba(255, 255, 255, 0.8)',
      marginRight: rs(8),
    },
    streakValue: {
      fontSize: responsive({
        small: fs(24),
        tablet: fs(36),
        default: fs(28),
      }),
      fontWeight: 'bold',
      fontVariant: ['tabular-nums'],
      color: '#fff',
    },
    streakDays: {
      fontSize: responsiveSize.fontSize.lg,
      color: 'rgba(255, 255, 255, 0.8)',
      marginLeft: rs(4),
    },
    notes: {
      fontSize: responsiveSize.fontSize.base,
      color: 'rgba(255, 255, 255, 0.8)',
      marginTop: rs(8),
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      borderRadius: responsive({
        small: rs(16),
        tablet: rs(24),
        default: rs(20),
      }),
      padding: responsive({
        small: rs(20),
        tablet: rs(40),
        default: rs(28),
      }),
      width: '100%',
      maxHeight: '85%',
    },
    modalScroll: {
      width: '100%',
    },
    modalTitle: {
      fontSize: responsive({
        small: fs(22),
        tablet: fs(32),
        default: fs(28),
      }),
      fontWeight: 'bold',
      color: '#333',
      marginBottom: rs(16),
      textAlign: 'center',
    },
    modalQuestion: {
      fontSize: responsive({
        small: fs(16),
        tablet: fs(20),
        default: fs(18),
      }),
      color: '#333',
      textAlign: 'center',
      marginBottom: rs(4),
    },
    modalHint: {
      fontSize: responsiveSize.fontSize.sm,
      color: '#999',
      textAlign: 'center',
      marginBottom: vs(20),
    },
    weightSection: {
      width: '100%',
      marginBottom: vs(16),
      borderRadius: responsiveSize.borderRadius.md,
      padding: rs(16),
    },
    weightLabel: {
      fontSize: responsiveSize.fontSize.base,
      color: '#666',
      marginBottom: rs(8),
      textAlign: 'left',
      width: '100%',
    },
    weightUnitLabel: {
      fontSize: responsiveSize.fontSize.sm,
    },
    abstinenceSection: {
      width: '100%',
      marginBottom: vs(16),
      borderRadius: responsiveSize.borderRadius.md,
      padding: rs(16),
    },
    abstinenceRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    abstinenceLabel: {
      fontSize: responsiveSize.fontSize.lg,
      color: '#333',
      fontWeight: '500',
    },
    waterSection: {
      width: '100%',
      marginBottom: vs(16),
    },
    waterLabel: {
      fontSize: responsiveSize.fontSize.base,
      color: '#666',
      marginBottom: rs(10),
      textAlign: 'left',
      width: '100%',
    },
    waterOptionsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: rs(8),
    },
    waterOption: {
      flex: 1,
      minWidth: responsive({ small: rs(70), tablet: rs(80), default: rs(70) }),
      paddingVertical: vs(10),
      paddingHorizontal: rs(8),
      borderRadius: responsiveSize.borderRadius.md,
      alignItems: 'center',
      borderWidth: 2,
      borderColor: 'transparent',
    },
    waterOptionText: {
      fontSize: responsiveSize.fontSize.sm,
      color: '#666',
      fontWeight: '500',
    },
    waterOptionTextSelected: {
      color: '#2196F3',
      fontWeight: 'bold',
    },
    // Practice sections
    sectionTitle: {
      fontSize: responsiveSize.fontSize.xl,
      fontWeight: 'bold',
      marginTop: vs(16),
      marginBottom: vs(12),
    },
    practiceSection: {
      width: '100%',
      marginBottom: vs(12),
      borderRadius: responsiveSize.borderRadius.md,
      padding: rs(16),
    },
    practiceHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: rs(8),
    },
    practiceLabel: {
      fontSize: responsiveSize.fontSize.lg,
      fontWeight: '500',
      flex: 1,
      minWidth: 0,
    },
    subOptionSection: {
      marginTop: rs(12),
    },
    subOptionLabel: {
      fontSize: responsiveSize.fontSize.sm,
      marginBottom: rs(8),
    },
    optionButtonsRow: {
      flexDirection: 'row',
      gap: rs(8),
    },
    optionButton: {
      flex: 1,
      minWidth: 0,
      paddingHorizontal: rs(6),
      paddingVertical: vs(10),
      borderRadius: responsiveSize.borderRadius.sm,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    optionButtonText: {
      fontSize: responsiveSize.fontSize.sm,
      fontWeight: '500',
    },
    optionButtonTextSelected: {
      fontWeight: 'bold',
    },
    timeOptionsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: rs(6),
    },
    timeOption: {
      minWidth: rs(50),
      paddingVertical: vs(8),
      paddingHorizontal: rs(10),
      borderRadius: responsiveSize.borderRadius.sm,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    timeOptionText: {
      fontSize: responsiveSize.fontSize.xs,
      fontWeight: '500',
    },
    timeOptionTextSelected: {
      fontWeight: 'bold',
    },
    meritText: {
      fontSize: responsiveSize.fontSize.sm,
      marginTop: rs(8),
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
    notesInput: {
      width: '100%',
      borderWidth: 1,
      borderRadius: responsiveSize.borderRadius.md,
      padding: rs(14),
      fontSize: responsiveSize.fontSize.lg,
      minHeight: vs(80),
      textAlignVertical: 'top',
      marginTop: vs(16),
      marginBottom: vs(24),
    },
    buttonRow: {
      flexDirection: 'row',
      width: '100%',
      gap: rs(12),
    },
    modalButton: {
      flex: 1,
      minWidth: 0,
      paddingVertical: vs(16),
      paddingHorizontal: rs(8),
      borderRadius: responsiveSize.borderRadius.md,
      alignItems: 'center',
    },
    yesButton: {
      backgroundColor: '#4CAF50',
    },
    noButton: {
      backgroundColor: '#9E9E9E',
    },
    yesButtonText: {
      fontSize: responsive({
        small: fs(16),
        tablet: fs(20),
        default: fs(18),
      }),
      fontWeight: 'bold',
      color: '#fff',
    },
    noButtonText: {
      fontSize: responsive({
        small: fs(16),
        tablet: fs(20),
        default: fs(18),
      }),
      fontWeight: 'bold',
      color: '#fff',
    },
    cancelButton: {
      marginTop: vs(16),
      paddingVertical: vs(8),
      alignItems: 'center',
    },
    cancelButtonText: {
      fontSize: responsiveSize.fontSize.lg,
      color: '#999',
    },
    // Edit check-in button styles
    editCheckInButton: {
      marginTop: vs(12),
      paddingVertical: vs(12),
      paddingHorizontal: rs(20),
      borderRadius: responsiveSize.borderRadius.md,
      borderWidth: 1,
      alignItems: 'center',
      alignSelf: 'center',
    },
    editCheckInButtonText: {
      fontSize: responsive({
        small: fs(13),
        tablet: fs(16),
        default: fs(14),
      }),
      fontWeight: '500',
    },

    // Weight selector button styles
    weightSelectorButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: vs(12),
      paddingHorizontal: rs(16),
      borderRadius: responsiveSize.borderRadius.md,
    },
    weightSelectorText: {
      fontSize: responsiveSize.fontSize.xl,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
    weightSelectorArrow: {
      fontSize: responsiveSize.fontSize.sm,
      marginLeft: rs(8),
    },

    // Wheel Picker Modal styles
    pickerOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    pickerContent: {
      borderTopLeftRadius: rs(20),
      borderTopRightRadius: rs(20),
      paddingBottom: vs(40),
    },
    pickerHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: rs(8),
      paddingVertical: vs(16),
      paddingHorizontal: rs(20),
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(0, 0, 0, 0.1)',
    },
    pickerCancelText: {
      fontSize: responsiveSize.fontSize.lg,
    },
    pickerTitle: {
      fontSize: responsiveSize.fontSize.xl,
      fontWeight: '600',
      flexShrink: 1,
      textAlign: 'center',
    },
    pickerConfirmText: {
      fontSize: responsiveSize.fontSize.lg,
      fontWeight: '600',
    },
    wheelPickerContainer: {
      height: rs(250),
      position: 'relative',
      overflow: 'hidden',
    },
    wheelPickerHighlight: {
      position: 'absolute',
      top: rs(100),
      left: 0,
      right: 0,
      height: rs(50),
      borderTopWidth: 1,
      borderBottomWidth: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.05)',
      zIndex: 1,
    },
    wheelPickerScroll: {
      flex: 1,
    },
    wheelPickerContent: {
      paddingHorizontal: rs(20),
    },
    wheelPickerItem: {
      height: rs(50),
      justifyContent: 'center',
      alignItems: 'center',
    },
    wheelPickerItemText: {
      fontSize: responsiveSize.fontSize.xl,
      fontWeight: '500',
      fontVariant: ['tabular-nums'],
    },
    wheelPickerItemSelectedText: {
      fontSize: responsiveSize.fontSize['2xl'],
      fontWeight: '700',
    },
    // Unfreeze animation styles
    unfreezeOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    unfreezeContent: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    unfreezeEmoji: {
      fontSize: responsive({
        small: fs(80),
        tablet: fs(120),
        default: fs(100),
      }),
      marginBottom: rs(20),
    },
    unfreezeText: {
      fontSize: responsive({
        small: fs(24),
        tablet: fs(32),
        default: fs(28),
      }),
      fontWeight: 'bold',
      color: '#fff',
      textShadowColor: 'rgba(0, 0, 0, 0.3)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: rs(4),
    },
    // Shattering ice shards
    shard: {
      position: 'absolute',
      width: rs(40),
      height: rs(40),
      alignItems: 'center',
      justifyContent: 'center',
    },
    shardEmoji: {
      fontSize: rs(35),
    },
  });
};
