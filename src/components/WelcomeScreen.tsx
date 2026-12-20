import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import type { Colors } from '../theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import Svg, { Path as SvgPath, Circle as SvgCircle, Line as SvgLine, Text as SvgText } from 'react-native-svg';
import type { Language } from '../i18n/translations';
import type { FastingGoal, FastingTier, OnboardingChallenge } from '../types';
import { FASTING_GOALS, FASTING_TIERS, toZhHantFastingRhythmText } from '../utils/fastingRhythm';
import { localizeFastingGoal, localizeFastingTier } from '../utils/fastingRhythmLocale';
import {
  ONBOARDING_CHALLENGES,
  buildOnboardingBlueprint,
  localizeOnboardingBlueprint,
  toZhHantOnboardingText,
} from '../utils/onboardingBlueprint';
import { ZenIcon } from './ZenIcon';
import { tx, txf } from '../i18n/uiPhrasebook';

const TERMS_AGREED_KEY = '@guowu_terms_agreed';

export interface OnboardingResult {
  fastingGoal: FastingGoal;
  fastingTier: FastingTier;
  traditionalMode: boolean;
  onboardingPersona: 'eastern_zen' | 'secular_modern';
  homeFocusMode: boolean;
  autoCloudSync: boolean;
  onboardingChallenge?: OnboardingChallenge;
}

interface WelcomeScreenProps {
  onDismiss: () => void;
  onComplete?: (prefs: OnboardingResult) => Promise<void> | void;
  showTrialOffer?: boolean;
  onRequestTrial?: () => void;
  colors: Colors;
  language: Language;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = React.memo(({
  onDismiss,
  onComplete,
  showTrialOffer = false,
  onRequestTrial,
  colors,
  language,
}) => {
  const rl = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantFastingRhythmText(s) : s);
  const zhBlueprint = (s: string) => (isHant ? toZhHantOnboardingText(s) : s);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedGoal, setSelectedGoal] = useState<FastingGoal>('mindful_discipline');
  const [selectedTier, setSelectedTier] = useState<FastingTier>('intermediate');
  const [selectedPersona, setSelectedPersona] = useState<'eastern_zen' | 'secular_modern'>(() =>
    isZh ? 'eastern_zen' : 'secular_modern'
  );
  const [selectedChallenge, setSelectedChallenge] = useState<OnboardingChallenge>('late_cravings');
  const [agreed, setAgreed] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [step]);

  const primaryHex = /^#[0-9A-Fa-f]{6}$/.test(colors.primary) ? colors.primary : '#265947';

  const handleGoalSelect = (goalId: FastingGoal) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedGoal(goalId);
    const meta = FASTING_GOALS.find((g) => g.id === goalId);
    if (meta) {
      setSelectedTier(meta.recommendedTier);
      setSelectedPersona(meta.traditionalMode ? 'eastern_zen' : 'secular_modern');
    }
  };

  const persistOnboardingAndFinish = async (openTrialAfter: boolean) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
      const goalMeta = FASTING_GOALS.find((g) => g.id === selectedGoal);
      const isEastern = selectedPersona === 'eastern_zen';
      try {
        await AsyncStorage.setItem(TERMS_AGREED_KEY, 'true');
      } catch {
        // Non-fatal: storage write errors must not trap user on onboarding
      }
      if (onComplete) {
        try {
          await onComplete({
            fastingGoal: selectedGoal,
            fastingTier: selectedTier,
            traditionalMode: isEastern || Boolean(goalMeta?.traditionalMode),
            onboardingPersona: selectedPersona,
            homeFocusMode: !isEastern,
            autoCloudSync: true,
            onboardingChallenge: selectedChallenge,
          });
        } catch {
          // Allow dismissing gracefully even if persistence callback throws
        }
      }
      onDismiss();
      if (openTrialAfter && onRequestTrial) {
        onRequestTrial();
      }
    } finally {
      submittingRef.current = false;
      if (isMountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handleGetStarted = async () => {
    if (!agreed || submittingRef.current) return;
    if (step === 3) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setStep(4);
      return;
    }
    await persistOnboardingAndFinish(false);
  };

  const getTermsCopy = () => {
    if (isEs) {
      return {
        appName: 'NoonFast',
        agreeText: 'He leído y acepto los ',
        termsLink: 'Términos de Servicio',
        getStarted: 'Comenzar Mi Ritmo',
        termsTitle: 'Términos de Servicio',
        terms: [
          {
            title: '⚠️ Descargo de Responsabilidad de Salud',
            color: colors.warning,
            content:
              'Esta aplicación es solo para fines informativos y no sustituye el consejo médico. Consulta a un profesional de la salud calificado antes de iniciar cualquier programa de ayuno, especialmente si eres menor de 18 años, estás embarazada o lactando, tienes diabetes, hipoglucemia, enfermedades cardíacas, trastornos alimentarios o tomas medicamentos recetados.',
          },
          {
            title: '🚨 Detente Si Te Sientes Mal',
            color: colors.error,
            content:
              'Si experimentas mareos, desmayos, dolor en el pecho, palpitaciones, dolor de cabeza severo, debilidad extrema o náuseas, detén el ayuno inmediatamente, aliméntate y busca atención médica si persisten.',
          },
          {
            title: '⚖️ Limitación de Responsabilidad',
            color: colors.textSecondary,
            content:
              'Esta aplicación y sus creadores no se responsabilizan por lesiones, problemas de salud o daños derivados del uso de la aplicación. Úsala de forma racional bajo tu propia responsabilidad.',
          },
          {
            title: '🔒 Privacidad y Datos',
            color: colors.text,
            content:
              'Tus registros de ayuno y salud se guardan localmente en tu dispositivo. Los rankings y funciones sociales opcionales son anónimos.',
          },
        ],
      };
    }
    if (!isZh) {
      return {
        appName: 'NoonFast',
        agreeText: tx(language, 'I have read and agree to the '),
        termsLink: tx(language, 'Terms of Service'),
        getStarted: tx(language, 'Start My Rhythm'),
        termsTitle: tx(language, 'Terms of Service'),
        terms: [
          {
            title: '⚠️ Health Disclaimer',
            color: colors.warning,
            content:
              'This app is for informational purposes only and is not medical advice. Always consult a qualified healthcare professional before starting any fasting program—especially extended fasts such as OMAD (23:1) or 24h protocols—and particularly if under 18, pregnant or nursing, underweight, have diabetes, hypoglycemia, heart disease, eating disorders, or take prescription medications.',
          },
          {
            title: '🚨 Stop If Unwell',
            color: colors.error,
            content:
              'If you experience dizziness, fainting, chest pain, palpitations, severe headache, extreme weakness, or nausea, stop fasting immediately, eat, and seek medical care if needed.',
          },
          {
            title: '⚖️ Limitation of Liability',
            color: colors.textSecondary,
            content:
              'By using this app (including OMAD (23:1) and 24h extended fasting features), you voluntarily assume all personal health risks. To the fullest extent permitted by law, this app and its creators are not liable for any injury, health issue, or damages resulting from use of this app. Listen to your body and use at your own risk.',
          },
          {
            title: '🔒 Privacy & Data',
            color: colors.text,
            content:
              'Your fasting, meal, water, and weight records remain locally on your device. Optional leaderboard and buddy features sync anonymously.',
          },
        ],
      };
    }
    if (isHant) {
      return {
        appName: '過午不食',
        agreeText: '我已閱讀並同意',
        termsLink: '《用戶服務條款》',
        getStarted: '開啟今日節律',
        termsTitle: '用戶服務條款與健康聲明',
        terms: [
          {
            title: '⚠️ 健康免責聲明',
            color: colors.warning,
            content:
              '本應用僅供生活節律與資訊參考，不構成醫療建議或診療意見。開始任何斷食計畫前（尤其是 OMAD (23:1) 及 24h 長斷食等高階協議），請評估自身狀況並建議諮詢醫生，特別是未滿 18 歲、孕期或哺乳期、低體重、糖尿病、低血糖、心臟疾病、飲食失調或正在服用處方藥物族群。',
          },
          {
            title: '🚨 身體不適立即停止',
            color: colors.error,
            content:
              '若出現頭暈、昏厥、胸痛、心慌、劇烈頭痛、極度乏力或噁心等不適症狀，請立即停止禁食並正常進食，症狀持續請及時就醫。',
          },
          {
            title: '⚖️ 責任限制',
            color: colors.textSecondary,
            content:
              '繼續使用本應用（包括 OMAD (23:1) 與 24h 長斷食功能）即代表您自願承擔所有個人健康風險。在法律允許的最大範圍內，本應用及其創作者不對因使用本應用導致的任何傷害、健康問題或損害承擔責任。請結合自身健康狀況理性使用。',
          },
          {
            title: '🔒 隱私與數據安全',
            color: colors.text,
            content:
              '您的打卡、飲食、飲水與體重數據僅保存在本機設備；排行榜與結伴共修採用匿名 ID 同步，絕不出售任何個人資訊。',
          },
        ],
      };
    }
    return {
      appName: '过午不食',
      agreeText: '我已阅读并同意',
      termsLink: '《用户服务条款》',
      getStarted: '开启今日节律',
      termsTitle: '用户服务条款与健康声明',
      terms: [
        {
          title: '⚠️ 健康免责声明',
          color: colors.warning,
          content:
            '本应用仅供生活节律与信息参考，不构成医疗建议或诊疗意见。开始任何断食计划前（尤其是 OMAD (23:1) 及 24h 长断食等高阶协议），请评估自身状况并建议咨询医生，特别是未满 18 岁、孕期或哺乳期、低体重、糖尿病、低血糖、心脏疾病、饮食失调或正在服用处方药物人群。',
        },
        {
          title: '🚨 身体不适立即停止',
          color: colors.error,
          content:
            '若出现头晕、昏厥、胸痛、心慌、剧烈头痛、极度乏力或恶心等不适症状，请立即停止禁食并正常进食，症状持续请及时就医。',
        },
        {
          title: '⚖️ 责任限制',
          color: colors.textSecondary,
          content:
            '继续使用本应用（包括 OMAD (23:1) 与 24h 长断食功能）即代表您自愿承担所有个人健康风险。在法律允许的最大范围内，本应用及其创作者不对因使用本应用导致的任何伤害、健康问题或损害承担责任。请结合自身健康状况理性使用。',
        },
        {
          title: '🔒 隐私与数据安全',
          color: colors.text,
          content:
            '您的打卡、饮食、饮水与体重数据仅保存在本机设备；排行榜与结伴共修采用匿名 ID 同步，绝不出售任何个人信息。',
        },
      ],
    };
  };

  const termsCopy = getTermsCopy();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          {
            maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
            paddingTop: Math.max(insets.top + vs(10), rl.isCompactHeight ? vs(12) : vs(22)),
            paddingBottom: Math.max(vs(24), insets.bottom + vs(14)),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Step Indicator */}
        <View style={styles.stepRow}>
          {[1, 2, 3, 4].map((num) => (
            <View
              key={num}
              style={[
                styles.stepDot,
                {
                  backgroundColor: step >= num ? colors.primary : colors.divider,
                  width: step === num ? rs(28) : rs(10),
                },
              ]}
            />
          ))}
        </View>

        <View style={[styles.emblem, { backgroundColor: safeHexAlpha(primaryHex, '16'), borderColor: safeHexAlpha(primaryHex, '44') }]}>
          <Text style={styles.emblemIcon}>{step === 1 ? '🌿' : step === 2 ? '⏳' : step === 3 ? '🪷' : '✨'}</Text>
        </View>

        <Text style={[styles.appName, { color: colors.primary }]}>{termsCopy.appName}</Text>

        {step === 1 && (
          <>
            <Text accessibilityRole="header" style={[styles.stepTitle, { color: colors.text }]}>
              {isHant ? '第一步 · 選擇你的核心目標' : isZh ? '第一步 · 选择你的核心目标' : isEs ? 'Paso 1 · Tu Objetivo' : tx(language, "Step 1 · Your Main Goal")}
            </Text>
            <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
              {isHant
                ? '30 秒為你定製順應晝夜的東方輕斷食節奏'
                : isZh
                ? '30 秒为你定制顺应昼夜的东方轻断食节奏'
                : isEs
                ? 'Ayuno circadiano con raíces orientales de 2,500 años — listo en 30 s'
                : tx(language, "Modern circadian fasting rooted in 2,500-year-old Eastern rhythm — personalized in 30s")}
            </Text>

            <View
              style={[
                styles.optionsList,
                rl.isDualColumn && {
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: rl.hingeGutter,
                },
              ]}
            >
              {FASTING_GOALS.map((goal) => {
                const active = selectedGoal === goal.id;
                const localizedGoal = localizeFastingGoal(goal, language);
                const goalLabel = localizedGoal.title;
                return (
                  <TouchableOpacity
                    key={goal.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={goalLabel}
                    style={[
                      styles.optionCard,
                      rl.isDualColumn && { width: rl.columnWidth },
                      {
                        backgroundColor: active ? safeHexAlpha(primaryHex, '14') : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleGoalSelect(goal.id)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.optionIcon}>{goal.icon}</Text>
                    <View style={styles.optionBody}>
                      <Text style={[styles.optionTitle, { color: colors.text }]}>
                        {goalLabel}
                      </Text>
                      <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
                        {localizedGoal.subtitle}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: colors.textSecondary, alignSelf: 'flex-start', marginBottom: vs(8) }}>
              {isHant ? '偏好介面與修行風格' : isZh ? '偏好界面与修行风格' : isEs ? 'Estilo de Interfaz' : tx(language, "Preferred Style")}
            </Text>
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: rl.isDualColumn ? rl.hingeGutter : rs(8), width: '100%', marginBottom: vs(14) }}>
              {([
                {
                  id: 'eastern_zen' as const,
                  icon: 'lotus' as const,
                  hant: '東方禪修風',
                  subHant: '開啟傳統誦經、打坐與時辰提示',
                  zh: '东方禅修风',
                  subZh: '开启传统诵经、打坐与时辰提示',
                  en: 'Eastern Zen',
                  subEn: 'Traditional sutras, zen bell & solar rhythm',
                  es: 'Zen Oriental',
                  subEs: 'Sutras clásicos y ritmo solar',
                },
                {
                  id: 'secular_modern' as const,
                  icon: 'sundial' as const,
                  hant: '現代極簡風',
                  subHant: '首頁聚焦計時圓環與輕量打卡',
                  zh: '现代极简风',
                  subZh: '首页聚焦计时圆环与轻量打卡',
                  en: 'Clean Circadian',
                  subEn: 'Minimalist fasting focus & metabolic timer',
                  es: 'Minimal Moderno',
                  subEs: 'Enfoque limpio en reloj circadiano',
                },
              ]).map((p) => {
                const active = selectedPersona === p.id;
                const styleLabel = isHant ? p.hant : isZh ? p.zh : isEs ? p.es : tx(language, p.en);
                return (
                  <TouchableOpacity
                    key={p.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={styleLabel}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedPersona(p.id);
                    }}
                    style={{
                      flex: 1,
                      borderWidth: 1.5,
                      borderRadius: rs(14),
                      padding: rs(10),
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? safeHexAlpha(primaryHex, '14') : colors.card,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(6), marginBottom: vs(4) }}>
                      <ZenIcon name={p.icon} size={16} color={active ? colors.primary : colors.textSecondary} />
                      <Text
                        style={{ flex: 1, minWidth: 0, fontSize: fs(13), fontWeight: '800', color: active ? colors.primary : colors.text }}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.78}
                      >
                        {styleLabel}
                      </Text>
                    </View>
                    <Text style={{ fontSize: fs(11), color: colors.textSecondary, lineHeight: fs(15) }}>
                      {isHant ? p.subHant : isZh ? p.subZh : isEs ? p.subEs : tx(language, p.subEn)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '下一步：選擇斷食階梯' : isZh ? '下一步：选择断食阶梯' : isEs ? 'Siguiente: Elegir Ritmo' : tx(language, "Next: Pick Rhythm")}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                setStep(2);
              }}
            >
              <Text style={styles.primaryBtnText}>
                {isHant ? '下一步：選擇斷食階梯' : isZh ? '下一步：选择断食阶梯' : isEs ? 'Siguiente: Elegir Ritmo' : tx(language, "Next: Pick Rhythm")}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {step === 2 && (
          <>
            <Text accessibilityRole="header" style={[styles.stepTitle, { color: colors.text }]}>
              {isHant ? '第二步 · 選擇過午階梯' : isZh ? '第二步 · 选择过午阶梯' : isEs ? 'Paso 2 · Elige Tu Nivel' : tx(language, "Step 2 · Choose Starting Tier")}
            </Text>
            <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
              {isHant
                ? '不必一刀切過午，順應作息循序漸進更易堅持'
                : isZh
                ? '不必一刀切过午，顺应作息循序渐进更易坚持'
                : isEs
                ? 'Empieza suave y avanza cuando te sientas listo'
                : tx(language, "Start gently and advance whenever you feel ready")}
            </Text>

            <View style={styles.optionsList}>
              {(['beginner', 'intermediate', 'classic'] as FastingTier[]).map((tierId) => {
                const tier = FASTING_TIERS[tierId];
                const localizedTier = localizeFastingTier(tier, language);
                const active = selectedTier === tierId;
                const tierLabel = `${localizedTier.name} · ${localizedTier.window}`;
                return (
                  <TouchableOpacity
                    key={tierId}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={tierLabel}
                    style={[
                      styles.tierCard,
                      {
                        backgroundColor: active ? safeHexAlpha(primaryHex, '14') : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedTier(tierId);
                    }}
                    activeOpacity={0.85}
                  >
                    <View style={styles.tierHeader}>
                      <Text style={[styles.optionTitle, { flex: 1, minWidth: 0, color: colors.text }]}>
                        {tierLabel}
                      </Text>
                      <View style={[styles.ratioBadge, { backgroundColor: safeHexAlpha(primaryHex, '20') }]}>
                        <Text style={[styles.ratioText, { color: colors.primary }]}>{tier.ratio}</Text>
                      </View>
                    </View>
                    <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
                      {localizedTier.desc}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.stepSubtitle, { color: colors.text, fontWeight: '700', marginBottom: vs(8), marginTop: vs(4) }]}>
              {isHant ? '目前最容易打亂節奏的困擾是？' : isZh ? '目前最容易打乱节奏的困扰是？' : isEs ? '¿Cuál es tu mayor obstáculo hoy?' : tx(language, "What is your biggest hurdle today?")}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), width: '100%', marginBottom: vs(14) }}>
              {ONBOARDING_CHALLENGES.map((item) => {
                const active = selectedChallenge === item.id;
                const hurdleLabel = isZh ? zhBlueprint(item.titleZh) : isEs ? item.titleEs : tx(language, item.titleEn);
                return (
                  <TouchableOpacity
                    key={item.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={hurdleLabel}
                    style={{
                      width: '48%',
                      padding: rs(10),
                      borderRadius: rs(12),
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? safeHexAlpha(primaryHex, '16') : colors.card,
                    }}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedChallenge(item.id);
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={{ fontSize: fs(12.5), fontWeight: '700', color: active ? colors.primary : colors.text }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                      {item.icon} {hurdleLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.navRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '上一步' : isEs ? 'Atrás' : tx(language, "Back")}
                style={[styles.backBtn, { backgroundColor: colors.divider }]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setStep(1);
                }}
              >
                <Text style={[styles.backBtnText, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                  {isZh ? '上一步' : isEs ? 'Atrás' : tx(language, "Back")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '下一步：安全確認' : isZh ? '下一步：安全确认' : isEs ? 'Siguiente: Seguridad' : tx(language, "Next: Terms")}
                style={[styles.nextBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setStep(3);
                }}
              >
                <Text style={styles.primaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                  {isHant ? '下一步：安全確認' : isZh ? '下一步：安全确认' : isEs ? 'Siguiente: Seguridad' : tx(language, "Next: Terms")}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {step === 3 && (() => {
          const localizedSelectedTier = localizeFastingTier(FASTING_TIERS[selectedTier], language);
          return (
          <>
            <Text accessibilityRole="header" style={[styles.stepTitle, { color: colors.text }]}>
              {isHant ? '第三步 · 科學安心開始' : isZh ? '第三步 · 科学安心开始' : isEs ? 'Paso 3 · Seguridad Consciente' : tx(language, "Step 3 · Mindful Safety")}
            </Text>
            <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
              {isHant
                ? `已為你配置：${localizedSelectedTier.name} (${localizedSelectedTier.window})`
                : isZh
                ? `已为你配置：${localizedSelectedTier.name} (${localizedSelectedTier.window})`
                : isEs
                ? `Elegido: ${localizedSelectedTier.name} · ${localizedSelectedTier.window} (${FASTING_TIERS[selectedTier].ratio})`
                : txf(
                    language,
                    "Selected: {0} · {1} ({2})",
                    localizedSelectedTier.name,
                    localizedSelectedTier.window,
                    FASTING_TIERS[selectedTier].ratio
                  )}
            </Text>

            <View style={[styles.summaryBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                {isHant
                  ? '· 本應用僅供節律參考，不構成醫療建議，使用風險由您自行承擔\n· 未滿18歲、孕期/哺乳期、糖尿病/低血糖、心臟病、飲食失調或服藥人群請先遵醫囑\n· 若出現頭暈、胸痛、心慌、昏厥等不適，請立即停止禁食並進食，必要時就醫\n· 斷食期間請足量飲水，可在設置中隨時切換方案或開啟護航暫停券'
                  : isZh
                  ? '· 本应用仅供节律参考，不构成医疗建议，使用风险由您自行承担\n· 未满18岁、孕期/哺乳期、糖尿病/低血糖、心脏病、饮食失调或服药人群请先遵医嘱\n· 若出现头晕、胸痛、心慌、昏厥等不适，请立即停止禁食并进食，必要时就医\n· 断食期间请足量饮水，可在设置中随时切换方案或开启护航暂停券'
                  : isEs
                  ? '· Solo fines informativos y de estilo de vida, no consejo médico; úsala bajo tu responsabilidad\n· Menores de 18, embarazo/lactancia, diabetes, hipoglucemia o trastornos alimentarios: consulta a tu médico\n· Detente y aliméntate de inmediato si sientes mareo, dolor en el pecho o palpitaciones\n· Mantente hidratado y ajusta el nivel o la Pausa Protectora cuando quieras en Ajustes'
                  : tx(language, "· Informational lifestyle tool only, not medical advice; use at your own risk\n· Under 18, pregnant/nursing, diabetes/hypoglycemia, heart disease, eating disorders, or on Rx meds: consult a doctor first\n· Stop & eat immediately if dizzy, faint, chest pain, or palpitations occur\n· Hydrate well and adjust tier or Pause Pass anytime in Settings")}
              </Text>
            </View>

            <TouchableOpacity
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}
              accessibilityLabel={`${termsCopy.agreeText}${termsCopy.termsLink}`}
              style={styles.checkboxRow}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setAgreed(!agreed);
              }}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.checkbox,
                  agreed && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
              >
                {agreed && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={[styles.agreeText, { color: colors.text }]}>
                {termsCopy.agreeText}
                <Text
                  style={[styles.termsLink, { color: colors.primary }]}
                  onPress={() => setShowTerms(true)}
                >
                  {termsCopy.termsLink}
                </Text>
              </Text>
            </TouchableOpacity>

            <View style={styles.navRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isZh ? '上一步' : isEs ? 'Atrás' : tx(language, "Back")}
                style={[styles.backBtn, { backgroundColor: colors.divider }]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setStep(2);
                }}
              >
                <Text style={[styles.backBtnText, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                  {isZh ? '上一步' : isEs ? 'Atrás' : tx(language, "Back")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ disabled: !agreed }}
                accessibilityLabel={isHant ? '生成專屬 28 天藍圖' : isZh ? '生成专属 28 天蓝图' : isEs ? 'Ver Plan de 28 Días' : tx(language, "Build 28-Day Blueprint")}
                style={[styles.nextBtn, { backgroundColor: agreed ? colors.primary : colors.divider }]}
                onPress={() => {
                  void handleGetStarted();
                }}
                disabled={!agreed}
              >
                <Text style={styles.primaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                  {isHant ? '生成專屬 28 天藍圖' : isZh ? '生成专属 28 天蓝图' : isEs ? 'Ver Plan de 28 Días' : tx(language, "Build 28-Day Blueprint")}
                </Text>
              </TouchableOpacity>
            </View>
          </>
          );
        })()}

        {step === 4 && (() => {
          const blueprint = buildOnboardingBlueprint({
            fastingGoal: selectedGoal,
            fastingTier: selectedTier,
            challenge: selectedChallenge,
          });
          const localizedBp = localizeOnboardingBlueprint(blueprint, language);
          const pts = localizedBp.adaptationCurve;
          const svgW = Math.max(
            240,
            Math.min(420, Math.round((rl.isDualColumn ? rl.contentMaxWidth : rl.effectiveContentWidth) - rs(36)))
          );
          const svgH = 96;
          const padX = 24;
          const coords = pts.map((pt, i) => {
            const safePct = Number.isFinite(pt.readinessPct) ? Math.max(0, Math.min(100, pt.readinessPct)) : 0;
            return {
              x: padX + (i * (svgW - padX * 2)) / Math.max(1, pts.length - 1),
              y: svgH - 22 - ((safePct / 100) * (svgH - 36)),
              safePct,
              pt,
            };
          });
          const pathD = coords
            .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
            .join(' ');
          const curveSummaryLabel = `${isHant ? '📈 28 天身體適應度與輕鬆度曲線' : isZh ? '📈 28 天身体适应度与轻松度曲线' : isEs ? '📈 Curva de Adaptación (4 Semanas)' : tx(language, "📈 4-Week Adaptation Curve")}: ${coords.map((c) => `${c.safePct}%`).join(' → ')}`;

          return (
            <>
              <Text accessibilityRole="header" style={[styles.stepTitle, { color: colors.text }]}>
                {isHant ? '你的專屬 28 天節律藍圖' : isZh ? '你的专属 28 天节律蓝图' : isEs ? 'Tu Plan de 28 Días Listo' : tx(language, "Your 28-Day Rhythm Blueprint")}
              </Text>
              <Text style={[styles.stepSubtitle, { color: colors.primary, fontWeight: '700' }]}>
                {localizedBp.tierSummary}
              </Text>

              {/* 4-Week Adaptation Curve */}
              <View
                accessible
                accessibilityLabel={curveSummaryLabel}
                style={[styles.summaryBox, { backgroundColor: colors.card, borderColor: colors.border, alignItems: 'center' }]}
              >
                <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.text, alignSelf: 'flex-start', marginBottom: vs(6) }}>
                  {isHant ? '📈 28 天身體適應度與輕鬆度曲線' : isZh ? '📈 28 天身体适应度与轻松度曲线' : isEs ? '📈 Curva de Adaptación (4 Semanas)' : tx(language, "📈 4-Week Adaptation Curve")}
                </Text>
                <Svg width={svgW} height={svgH} accessible={false} importantForAccessibility="no-hide-descendants">
                  <SvgLine x1={padX} y1={svgH - 22} x2={svgW - padX} y2={svgH - 22} stroke={colors.border} strokeWidth={1} />
                  <SvgPath d={pathD} stroke={colors.primary} strokeWidth={2.5} fill="none" />
                  {coords.map(({ x, y, safePct, pt }) => (
                    <React.Fragment key={pt.week}>
                      <SvgCircle cx={x} cy={y} r={4.5} fill={colors.primary} />
                      <SvgText x={x} y={y - 9} fontSize={10} fontWeight="bold" fill={colors.primary} textAnchor="middle">
                        {safePct}%
                      </SvgText>
                      <SvgText x={x} y={svgH - 6} fontSize={9.5} fill={colors.textSecondary} textAnchor="middle">
                        {pt.label}
                      </SvgText>
                    </React.Fragment>
                  ))}
                </Svg>
              </View>

              {/* Tailored Daily Schedule & Hurdle Strategy */}
              <View style={[styles.summaryBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={{ fontSize: fs(12.5), fontWeight: '800', color: colors.text, marginBottom: vs(6) }}>
                  {isHant ? '⏰ 每日定製時間軸' : isZh ? '⏰ 每日定制时间轴' : isEs ? '⏰ Horario Diario Personalizado' : tx(language, "⏰ Daily Rhythm Schedule")}
                </Text>
                {localizedBp.dailySchedule.map((slot) => (
                  <View key={slot.time} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vs(6), gap: rs(8) }}>
                    <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: colors.primary, width: rs(44), fontVariant: ['tabular-nums'] }}>{slot.time}</Text>
                    <Text style={{ fontSize: fs(13) }}>{slot.icon}</Text>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.text }}>
                        {slot.title}
                      </Text>
                      <Text style={{ fontSize: fs(10.5), color: colors.textSecondary }}>
                        {slot.detail}
                      </Text>
                    </View>
                  </View>
                ))}
                <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: vs(8), marginTop: vs(4) }}>
                  <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                    💡 {localizedBp.strategy}
                  </Text>
                  <Text style={{ fontSize: fs(11), color: colors.textSecondary, marginTop: vs(3) }}>
                    ✨ {localizedBp.expectedOutcome}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ busy: submitting, disabled: submitting }}
                accessibilityLabel={isHant ? '開啟我的 28 天節律之旅（免費）' : isZh ? '开启我的 28 天节律之旅（免费）' : isEs ? 'Iniciar Plan Gratis (28 Días)' : tx(language, "Start My Free 28-Day Plan")}
                style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.78 : 1 }]}
                disabled={submitting}
                onPress={() => {
                  void persistOnboardingAndFinish(false);
                }}
              >
                <Text style={styles.primaryBtnText}>
                  {isHant ? '開啟我的 28 天節律之旅（免費）' : isZh ? '开启我的 28 天节律之旅（免费）' : isEs ? 'Iniciar Plan Gratis (28 Días)' : tx(language, "Start My Free 28-Day Plan")}
                </Text>
              </TouchableOpacity>

              {showTrialOffer && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ busy: submitting, disabled: submitting }}
                  accessibilityLabel={isHant ? '免費領 7 天 Pro 體驗' : isZh ? '免费领 7 天 Pro 体验' : isEs ? 'Prueba Pro 7 días gratis' : tx(language, "🎁 Claim Optional 7-Day Free Pro Trial ›")}
                  style={styles.skipTrialBtn}
                  disabled={submitting}
                  onPress={() => {
                    void persistOnboardingAndFinish(true);
                  }}
                >
                  <Text style={[styles.skipTrialText, { color: colors.primary }]}>
                    {isHant ? '🎁 免費領 7 天 Pro 體驗（全皮膚·深度洞察·無廣告）›' : isZh ? '🎁 免费领 7 天 Pro 体验（全皮肤·深度洞察·无广告）›' : isEs ? '🎁 Prueba Pro 7 días gratis ›' : tx(language, "🎁 Claim Optional 7-Day Free Pro Trial ›")}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          );
        })()}
      </ScrollView>

      {showTerms && (
        <View style={styles.modalOverlay} accessibilityViewIsModal>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setShowTerms(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.card, maxWidth: rl.modalMaxWidth, marginBottom: Math.max(0, insets.bottom) }]}>
            <Text accessibilityRole="header" style={[styles.modalTitle, { color: colors.text }]}>{termsCopy.termsTitle}</Text>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {termsCopy.terms.map((section) => (
                <View key={section.title} style={[styles.termsSection, { backgroundColor: colors.backgroundSecondary }]}>
                  <Text style={[styles.termsSectionTitle, { color: section.color }]}>{section.title}</Text>
                  <Text style={[styles.termsSectionText, { color: colors.textSecondary }]}>{section.content}</Text>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, "Close")}
              style={[styles.modalCloseButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setShowTerms(false);
              }}
            >
              <Text style={styles.modalCloseButtonText}>{isHant ? '關閉' : isZh ? '关闭' : isEs ? 'Cerrar' : tx(language, "Close")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(22),
  },
  stepRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(18),
  },
  stepDot: {
    height: vs(8),
    borderRadius: rs(4),
  },
  emblem: {
    width: rs(66),
    height: rs(66),
    borderRadius: rs(33),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(10),
  },
  emblemIcon: {
    fontSize: fs(30),
  },
  appName: {
    fontSize: fs(26),
    fontWeight: '800',
    marginBottom: vs(6),
  },
  stepTitle: {
    fontSize: fs(18),
    fontWeight: '800',
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: fs(13),
    textAlign: 'center',
    marginTop: vs(4),
    marginBottom: vs(18),
  },
  optionsList: {
    width: '100%',
    gap: vs(10),
    marginBottom: vs(18),
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: rs(14),
    padding: rs(13),
    gap: rs(12),
  },
  optionIcon: {
    fontSize: fs(24),
  },
  optionBody: {
    flex: 1,
    minWidth: 0,
  },
  optionTitle: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  optionSub: {
    fontSize: fs(12),
    marginTop: vs(2),
    lineHeight: fs(17),
  },
  tierCard: {
    borderWidth: 1.5,
    borderRadius: rs(14),
    padding: rs(13),
  },
  tierHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: vs(4),
  },
  ratioBadge: {
    flexShrink: 0,
    borderRadius: rs(8),
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
  },
  ratioText: {
    fontSize: fs(11),
    fontWeight: '800',
  },
  summaryBox: {
    width: '100%',
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(14),
    marginBottom: vs(18),
  },
  summaryText: {
    fontSize: fs(13),
    lineHeight: fs(21),
  },
  primaryBtn: {
    width: '100%',
    paddingVertical: vs(15),
    paddingHorizontal: rs(12),
    borderRadius: rs(14),
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: fs(16),
    fontWeight: '700',
  },
  navRow: {
    flexDirection: 'row',
    width: '100%',
    gap: rs(10),
  },
  backBtn: {
    flex: 0.9,
    minWidth: 0,
    paddingVertical: vs(15),
    paddingHorizontal: rs(8),
    borderRadius: rs(14),
    alignItems: 'center',
  },
  backBtnText: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  nextBtn: {
    flex: 1.6,
    minWidth: 0,
    paddingVertical: vs(15),
    paddingHorizontal: rs(8),
    borderRadius: rs(14),
    alignItems: 'center',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: vs(20),
  },
  checkbox: {
    width: rs(26),
    height: rs(26),
    borderRadius: rs(8),
    borderWidth: 2,
    borderColor: '#B8C0BA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: rs(10),
  },
  checkmark: {
    color: '#fff',
    fontSize: fs(16),
    fontWeight: 'bold',
  },
  agreeText: {
    fontSize: fs(14),
    flex: 1,
    minWidth: 0,
  },
  termsLink: {
    textDecorationLine: 'underline',
    fontWeight: '700',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(20),
  },
  modalContent: {
    width: '100%',
    maxWidth: rs(380),
    borderRadius: rs(22),
    padding: rs(22),
    maxHeight: '72%',
  },
  modalTitle: {
    fontSize: fs(19),
    fontWeight: 'bold',
    marginBottom: vs(14),
    textAlign: 'center',
  },
  modalScroll: {
    maxHeight: vs(340),
  },
  termsSection: {
    borderRadius: rs(12),
    padding: rs(14),
    marginBottom: vs(10),
  },
  termsSectionTitle: {
    fontSize: fs(14),
    fontWeight: '700',
    marginBottom: vs(6),
  },
  termsSectionText: {
    fontSize: fs(13),
    lineHeight: vs(20),
  },
  modalCloseButton: {
    marginTop: vs(12),
    paddingVertical: vs(13),
    borderRadius: rs(12),
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: fs(15),
    fontWeight: '600',
  },
  trialHeader: {
    fontSize: fs(15),
    fontWeight: '800',
    marginBottom: vs(8),
  },
  skipTrialBtn: {
    marginTop: vs(12),
    paddingVertical: vs(10),
    alignItems: 'center',
  },
  skipTrialText: {
    fontSize: fs(13.5),
    fontWeight: '600',
  },
});

export const checkTermsAgreed = async (): Promise<boolean> => {
  try {
    const agreed = await AsyncStorage.getItem(TERMS_AGREED_KEY);
    return agreed === 'true';
  } catch {
    return false;
  }
};
