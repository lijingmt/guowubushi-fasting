import type { Language } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';
import type { CravingEvent, DailyCheckIn, FastingTier, UserSettings, UserStats, WellnessRecord } from '../types';
import { analyzeCravingTide } from './cravingTide';
import { getAthletePhaseMeta } from './athleteRhythm';
import {
  addLocalDays,
  getLocalDateString,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
} from './date';
import { FASTING_TIERS, getEffectiveDaySchedule, getRecommendedTier } from './fastingRhythm';
import { getSolarTermInfo } from './solarTerm';
import { isVitalityResetAllowed } from './vitalityReset';
import { buildLocalHealthAdvice, type LocalHealthSignalSnapshot } from './localHealthAdvisor';

export type CoachActionType =
  | 'hunger_rescue'
  | 'flex_pause'
  | 'fasting_timer'
  | 'meditation'
  | 'vitality_reset'
  | 'still_mind';

const HANT_CHAR_MAP: Record<string, string> = {
  与: '與', 于: '於', 余: '餘', 养: '養', 净: '淨', 凉: '涼', 减: '減', 动: '動', 后: '後', 围: '圍',
  圆: '圓', 复: '復', 将: '將', 开: '開', 护: '護', 敛: '斂', 无: '無', 时: '時', 昼: '晝', 机: '機',
  杂: '雜', 来: '來', 极: '極', 气: '氣', 温: '溫', 湿: '濕', 滞: '滯', 炉: '爐', 烦: '煩', 热: '熱',
  简: '簡', 缓: '緩', 肃: '肅', 肠: '腸', 腻: '膩', 观: '觀', 规: '規', 让: '讓', 识: '識', 调: '調',
  谢: '謝', 谷: '穀', 贪: '貪', 贴: '貼', 轻: '輕', 过: '過', 适: '適', 间: '間', 阳: '陽', 阴: '陰',
  饮: '飲', 处: '處', 惊: '驚', 满: '滿', 种: '種', 蛰: '蟄', 阶: '階',
};

function toZhHantCoachText(input: string): string {
  return input.replace(/[^\u0000-\u00ff]/g, (ch) => HANT_CHAR_MAP[ch] ?? ch);
}

const HANT_ATHLETE_PHASE_COPY: Record<
  'training' | 'pre_game' | 'game_day' | 'recovery',
  { title: string; body: string }
> = {
  training: {
    title: '封訓日 · 代謝靈活度與精力守恆',
    body: '14:10–16:8 晝夜節律 + 訓後高蛋白；重訓週期減少無謂房事耗散，蓄養爆發力。',
  },
  pre_game: {
    title: '賽前倒計時 · 賽區封訓禁慾與糖原儲備',
    body: '賽前柔化至 12:12 補碳；嚴格賽區禁慾 / 停止夜間縱慾耗精，守住多巴胺敏感度與鬥志。',
  },
  game_day: {
    title: '比賽 / 競賽日 · 巔峰能量釋放',
    body: '競技輸出第一（連勝自動護航）：賽前 2.5–3h 乾淨補能，維持封訓期蓄積的飽滿精氣神。',
  },
  recovery: {
    title: '賽後深度修復 · HRV 與神經系統重啟',
    body: '完賽補充蛋白與多酚後進入 14–16h 夜間修復，清心降腎上腺素殘留，恢復精氣。',
  },
};

export interface DailyCoachInsight {
  id:
    | 'cycle_rest'
    | 'athlete_phase'
    | 'vitality_reset'
    | 'craving_prep'
    | 'fatigue_flex'
    | 'tier_upgrade'
    | 'momentum';
  icon: string;
  badge: string;
  title: string;
  body: string;
  actionLabel: string;
  actionType: CoachActionType;
}

/**
 * Pure local algorithmic coach synthesizing craving tide peak hours, recent fatigue/sleep signals,
 * seasonal rhythm, and tier readiness into one actionable daily suggestion (zero cloud cost).
 */
export function buildDailyCoachInsight({
  stats,
  wellnessRecords,
  cravingEvents,
  settings,
  healthMetrics = null,
  vitalityTodayCount = 0,
  now = new Date(),
  language = 'zh',
}: {
  stats: Pick<UserStats, 'completedDays' | 'currentStreak'>;
  checkInRecords?: DailyCheckIn[];
  wellnessRecords: WellnessRecord[];
  cravingEvents: CravingEvent[];
  settings: Pick<
    UserSettings,
    | 'fastingTier'
    | 'weeklySchedule'
    | 'pausePass'
    | 'cyclePauseActive'
    | 'cyclePauseUntilDate'
    | 'athleteMode'
    | 'athleteDayPhase'
    | 'vitalityProfile'
  >;
  healthMetrics?: LocalHealthSignalSnapshot | null;
  vitalityTodayCount?: number;
  now?: Date;
  language?: Language;
}): DailyCoachInsight {
  const isHant = isTraditionalChineseLanguage(language);
  const isZh = isChineseLanguage(language);
  const isEs = isSpanishLanguage(language);

  const safeNow = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const currentHour = safeNow.getHours();
  const todayStr = getLocalDateString(safeNow);
  const safeCompletedDays =
    typeof stats?.completedDays === 'number' && Number.isFinite(stats.completedDays) && stats.completedDays > 0
      ? Math.floor(stats.completedDays)
      : 0;
  const safeCurrentStreak =
    typeof stats?.currentStreak === 'number' && Number.isFinite(stats.currentStreak) && stats.currentStreak > 0
      ? Math.floor(stats.currentStreak)
      : 0;
  const safeVitalityTodayCount =
    typeof vitalityTodayCount === 'number' && Number.isFinite(vitalityTodayCount) && vitalityTodayCount > 0
      ? Math.floor(vitalityTodayCount)
      : 0;

  // -1. Menstrual Cycle Free Sanctuary guard (disables morning vitality reset & strict fasting stress)
  if (
    settings?.cyclePauseActive &&
    (!settings.cyclePauseUntilDate || todayStr <= settings.cyclePauseUntilDate)
  ) {
    return {
      id: 'cycle_rest',
      icon: '🌸',
      badge: isHant
        ? '節律教練 · 生理期溫養護航'
        : isZh
        ? '节律教练 · 生理期温养护航'
        : tx(language, 'Rhythm Coach · Cycle Sanctuary'),
      title: isHant
        ? '生理期溫養休息中，已免費暫停嚴格斷食與化氣功法'
        : isZh
        ? '生理期温养休息中，已免费暂停严格断食与化气功法'
        : tx(language, 'Period Rest Mode active — streak protected for free'),
      body: isHant
        ? '經期以保暖補鐵與舒緩靜心為主，勿強行導氣或長時飢餓；可隨時點下方進入免費的「一念不生」柔靜安神。'
        : isZh
        ? '经期以保暖补铁与舒缓静心为主，勿强行导气或长时饥饿；可随时点下方进入免费的「一念不生」柔静安神。'
        : tx(language, 'Focus on warm nourishment and gentle rest; intense fasting & upward breathwork are paused safely.'),
      actionLabel: isHant ? '免費靜心安神' : isZh ? '免费静心安神' : tx(language, 'Free Gentle Stillness'),
      actionType: 'still_mind',
    };
  }

  // -0.5 Pro Athlete Mode circadian & fueling phase coach
  if (settings?.athleteMode) {
    const phaseId = (settings.athleteDayPhase || 'training') as keyof typeof HANT_ATHLETE_PHASE_COPY;
    const phaseMeta = getAthletePhaseMeta(phaseId);
    const hantCopy = HANT_ATHLETE_PHASE_COPY[phaseId] || HANT_ATHLETE_PHASE_COPY.training;
    return {
      id: 'athlete_phase',
      icon: phaseMeta.icon,
      badge: isHant ? '職業運動員節律 · 專業模式' : isZh ? '职业运动员节律 · 专业模式' : tx(language, 'Pro Athlete Mode'),
      title: isHant ? hantCopy.title : isZh ? phaseMeta.titleZh : isEs ? phaseMeta.titleEs : tx(language, phaseMeta.titleEn),
      body: isHant ? hantCopy.body : isZh ? phaseMeta.fastingRuleZh : isEs ? phaseMeta.fastingRuleEs : tx(language, phaseMeta.fastingRuleEn),
      actionLabel: isHant ? '練賽前無念專注' : isZh ? '练赛前无念专注' : tx(language, 'Pre-Start Still Mind'),
      actionType: 'still_mind',
    };
  }

  // 0. Morning window (05:00-10:59): suggest Morning Vitality Reset ONLY when male/classic mode is enabled
  if (
    isVitalityResetAllowed(settings?.vitalityProfile) &&
    currentHour >= 5 &&
    currentHour <= 10 &&
    safeVitalityTodayCount === 0
  ) {
    return {
      id: 'vitality_reset',
      icon: '🌅',
      badge: isHant ? '節律教練 · 晨起煉精化氣' : isZh ? '节律教练 · 晨起炼精化气' : tx(language, 'Rhythm Coach · Morning Reset'),
      title: isHant
        ? '晨起元氣充盈，3 分鐘化躁為清明專注'
        : isZh
        ? '晨起元气充盈，3 分钟化躁为清明专注'
        : tx(language, 'Channel morning vitality into 3-min calm focus'),
      body: isHant
        ? '清晨陽氣初生易見慾望起伏，以 4-4-8 長呼氣升清降濁、立下今日正事之志，神清氣爽開啟高效一天。'
        : isZh
        ? '清晨阳气初生易见欲望起伏，以 4-4-8 长呼气升清降浊、立下今日正事之志，神清气爽开启高效一天。'
        : tx(language, '4-4-8 slow-exhale breathwork settles morning urges and anchors your vitality into deep work or training.'),
      actionLabel: isHant ? '開始 3 分鐘化氣' : isZh ? '开始 3 分钟化气' : tx(language, 'Start 3-Min Reset'),
      actionType: 'vitality_reset',
    };
  }
  const daySchedule = getEffectiveDaySchedule(safeNow, settings);
  const solarTerm = getSolarTermInfo(safeNow);
  const cravingTide = analyzeCravingTide(cravingEvents);
  const localHealthAdvice = buildLocalHealthAdvice(healthMetrics, language);
  const safeWellness = Array.isArray(wellnessRecords) ? wellnessRecords : [];
  const wellnessCutoff7d = addLocalDays(todayStr, -6);
  const recentWellness = [...safeWellness]
    .filter(
      (r) =>
        Boolean(r) &&
        typeof r.date === 'string' &&
        isValidDateString(r.date) &&
        r.date >= wellnessCutoff7d &&
        r.date <= todayStr
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-3);
  const finiteEnergies = recentWellness.map((r) => r.energy).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const finiteSleeps = recentWellness.map((r) => r.sleep).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const avgEnergy =
    finiteEnergies.length > 0
      ? finiteEnergies.reduce((sum, v) => sum + v, 0) / finiteEnergies.length
      : null;
  const avgSleep =
    finiteSleeps.length > 0
      ? finiteSleeps.reduce((sum, v) => sum + v, 0) / finiteSleeps.length
      : null;

  // 0.8 On-device biometric recovery guard (HRV / RHR / Apple Health sleep stored strictly locally)
  if (localHealthAdvice.hasPersonalSignals && localHealthAdvice.readinessTier === 'gentle_recovery') {
    return {
      id: 'fatigue_flex',
      icon: '🫀',
      badge: isHant ? '本機健康洞察 · 柔和護航' : isZh ? '本机健康洞察 · 柔和护航' : tx(language, 'On-Device Health · Gentle Day'),
      title: localHealthAdvice.headline,
      body: `${localHealthAdvice.fastingTip} ${localHealthAdvice.meditationTip}`,
      actionLabel: isHant ? '10分鐘靜心調養' : isZh ? '10分钟静心调养' : tx(language, '10m Recovery Sit'),
      actionType: 'meditation',
    };
  }

  const solarNameHant = toZhHantCoachText(solarTerm.nameZh);
  const solarTipHant = toZhHantCoachText(solarTerm.tipZh);

  // 1. Fatigue / Sleep dip guard (mirrors BodyFast adaptive Coach + rest-day prevention of burnout)
  if (
    daySchedule.status === 'active' &&
    ((avgEnergy !== null && avgEnergy <= 2.4) || (avgSleep !== null && avgSleep <= 2.4))
  ) {
    return {
      id: 'fatigue_flex',
      icon: '🛟',
      badge: isHant ? '節律教練 · 柔和護航' : isZh ? '节律教练 · 柔和护航' : tx(language, 'Rhythm Coach · Recovery'),
      title: isHant
        ? '近幾日精力或睡眠偏低，今日可啟用柔性節律'
        : isZh
        ? '近几日精力或睡眠偏低，今日可启用柔性节律'
        : tx(language, 'Low energy detected — consider a gentle day today'),
      body: isHant
        ? `${solarNameHant}之際宜順勢調養：點擊首頁日晷右上角階梯，可開啟「彈性休養日」或 14:10 初階窗口，不傷連勝。`
        : isZh
        ? `${solarTerm.nameZh}之际宜顺势调养：点击首页日晷右上角阶梯，可开启「弹性休养日」或 14:10 初阶窗口，不伤连胜。`
        : tx(language, 'Taking a Scheduled Rest Day or shifting to 14:10 protects recovery without breaking your streak.'),
      actionLabel: isHant ? '靜心舒緩 10 分鐘' : isZh ? '静心舒缓 10 分钟' : tx(language, '10m Calm Sitting'),
      actionType: 'meditation',
    };
  }

  // 2. Craving tide proactive interception near peak hour or evening hunger window
  if (cravingTide.peakBucket && cravingTide.peakBucket.count >= 2 && currentHour >= 14) {
    const pk = cravingTide.peakBucket;
    const pkNameHant = toZhHantCoachText(pk.nameZh);
    return {
      id: 'craving_prep',
      icon: '🌊',
      badge: isHant ? '節律教練 · 潮汐預警' : isZh ? '节律教练 · 潮汐预警' : tx(language, 'Rhythm Coach · Tide Prep'),
      title: isHant
        ? `你常在「${pkNameHant} (${pk.range})」想進食`
        : isZh
        ? `你常在「${pk.nameZh} (${pk.range})」想进食`
        : txf(language, 'Cravings often peak around {0} ({1})', pk.shortEn, pk.range),
      body: isHant
        ? `衝浪成功率已達 ${cravingTide.survivalRatePct}%。提前備好一杯溫開水或淡清茶，若饞意來襲可用「抗餓急救」2 分鐘呼吸度過。`
        : isZh
        ? `冲浪成功率已达 ${cravingTide.survivalRatePct}%。提前备好一杯温开水或淡清茶，若馋意来袭可用「抗饿急救」2 分钟呼吸度过。`
        : txf(language, "You've overcome {0}% of waves. Keep warm water nearby or tap Craving Rescue if hungry.", cravingTide.survivalRatePct),
      actionLabel: isHant ? '打開抗餓急救' : isZh ? '打开抗饿急救' : tx(language, 'Craving Rescue'),
      actionType: 'hunger_rescue',
    };
  }

  // 3. Tier progression suggestion when user unlocked a higher tier
  const curTier: FastingTier =
    settings?.fastingTier &&
    Object.prototype.hasOwnProperty.call(FASTING_TIERS, settings.fastingTier)
      ? settings.fastingTier
      : 'beginner';
  const recTier = getRecommendedTier(safeCompletedDays);
  const rank: Record<string, number> = { beginner: 0, intermediate: 1, classic: 2, omad: 3 };
  if (rank[recTier] > rank[curTier]) {
    const targetMeta = FASTING_TIERS[recTier];
    const targetNameHant = toZhHantCoachText(targetMeta.nameZh);
    return {
      id: 'tier_upgrade',
      icon: '⛰️',
      badge: isHant ? '節律教練 · 進階提示' : isZh ? '节律教练 · 进阶提示' : tx(language, 'Rhythm Coach · Level Up'),
      title: isHant
        ? `已穩步達成 ${safeCompletedDays} 天，可挑戰「${targetNameHant} (${targetMeta.ratio})」`
        : isZh
        ? `已稳步达成 ${safeCompletedDays} 天，可挑战「${targetMeta.nameZh} (${targetMeta.ratio})」`
        : txf(
            language,
            '{0} days steady — ready for {1} ({2})',
            safeCompletedDays,
            isEs ? targetMeta.nameEs : tx(language, targetMeta.nameEn),
            targetMeta.ratio,
          ),
      body: isHant
        ? `你的身體已逐步適應當前窗口，嘗試在日晷卡片右上角切換或僅在工作日體驗 ${targetMeta.windowZh}。`
        : isZh
        ? `你的身体已逐步适应当前窗口，尝试在日晷卡片右上角切换或仅在工作日体验 ${targetMeta.windowZh}。`
        : txf(
            language,
            'Your circadian rhythm is adapting cleanly. Try {0} on weekdays via the Sundial tier selector.',
            isEs ? targetMeta.windowEs : tx(language, targetMeta.windowEn),
          ),
      actionLabel: isHant ? '開啟單次斷食計時' : isZh ? '开启单次断食计时' : tx(language, 'Open Fasting Timer'),
      actionType: 'fasting_timer',
    };
  }

  // 4. Default balanced seasonal & hydration coaching
  const morningWindow = currentHour < 13;
  return {
    id: 'momentum',
    icon: '🧭',
    badge: isHant
      ? `節律教練 · ${solarNameHant}`
      : isZh
      ? `节律教练 · ${solarTerm.nameZh}`
      : txf(language, 'Rhythm Coach · {0}', tx(language, solarTerm.nameEn)),
    title: morningWindow
      ? isHant
        ? `早午營養蓄能 · ${FASTING_TIERS[curTier].windowZh}`
        : isZh
        ? `早午营养蓄能 · ${FASTING_TIERS[curTier].windowZh}`
        : txf(
            language,
            'Morning nourishment · {0}',
            isEs ? FASTING_TIERS[curTier].windowEs : tx(language, FASTING_TIERS[curTier].windowEn),
          )
      : isHant
      ? `晚間淨腹安神 · 穩守 ${safeCurrentStreak} 天連勝`
      : isZh
      ? `晚间净腹安神 · 稳守 ${safeCurrentStreak} 天连胜`
      : txf(language, 'Evening stillness · Protecting your {0}-day streak', safeCurrentStreak),
    body: isHant
      ? morningWindow
        ? `${solarTipHant} 進食窗優先保證優質蛋白與膳食纖維，下午更不易饞餓。`
        : '睡前保持 3 小時以上清腹有助於提升深度睡眠質量；微餓時先飲 250ml 溫水觀察 10 分鐘。'
      : isZh
      ? morningWindow
        ? `${solarTerm.tipZh} 进食窗优先保证优质蛋白与膳食纤维，下午更不易馋饿。`
        : '睡前保持 3 小时以上清腹有助于提升深度睡眠质量；微饿时先饮 250ml 温水观察 10 分钟。'
      : morningWindow
      ? txf(language, '{0} Prioritize clean protein and fiber now for effortless fasting later.', tx(language, solarTerm.tipEn))
      : tx(language, 'Leaving 3+ hours between your last meal and sleep deepens recovery; sip warm water first if tempted.'),
    actionLabel: morningWindow
      ? isHant ? '啟動單次斷食計時' : isZh ? '启动单次断食计时' : tx(language, 'Start Fasting Timer')
      : isHant ? '抗餓呼吸急救' : isZh ? '抗饿呼吸急救' : tx(language, 'Ride Out Cravings'),
    actionType: morningWindow ? 'fasting_timer' : 'hunger_rescue',
  };
}
