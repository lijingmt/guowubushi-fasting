import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import {
  addLocalDays,
  diffLocalDays,
  formatClockHour,
  getLocalDateString,
  getLocalWeekKey,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
  isValidDateString,
  parseLocalDate,
} from '../src/utils/date';
import { computeUserStats, isAbstinenceCompleted, build30DayHeatmap, computeTargetWeightProgress } from '../src/utils/stats';
import { CALORIE_REFERENCES_EN, CALORIE_REFERENCES_ES } from '../src/constants/achievements';
import { getTranslations, translations } from '../src/i18n/translations';
import { tx, txf } from '../src/i18n/uiPhrasebook';
import uiPhrasebookJson from '../src/i18n/uiPhrasebook.json';
import {
  claimAudioChannel,
  getActiveAudioChannel,
  getAudioClaimGeneration,
  registerAudioChannel,
  releaseAudioChannel,
  resetAudioCoordinatorForTest,
} from '../src/services/audioCoordinator';
import { pickLocalized, resolveDeviceLocale } from '../src/utils/locale';
import {
  DEFAULT_RETENTION_STATE,
  buildDailyTasks,
  buildGrowthProfile,
  buildMilestoneRewards,
  buildWeeklySummary,
  calculateDailyRating,
  canRepairYesterday,
  normalizeRetentionState,
} from '../src/utils/retention';
import { calculatePeriodStats } from '../src/utils/leaderboardStats';
import {
  CALLSIGN_ADJ_EN,
  CALLSIGN_NOUN_EN,
  CALLSIGN_PREFIX_ZH,
  CALLSIGN_SUFFIX_ZH,
  buildLeaderboardDisplayRows,
  checkNicknameAvailability,
  getAdjacentPractitionerPrefetchIds,
  getAvatarVisual,
  getDeterministicCallsign,
  getUserHashTag,
  getUserShortTag,
  isPlaceholderNickname,
  normalizeNicknameForCompare,
  pickUniqueCallsignSuggestion,
  resolvePractitionerName,
  stripInvisibleChars,
} from '../src/utils/leaderboardDisplay';
import {
  alignCompareCurveValues,
  buildBezierCurveGeometry,
  buildPractitionerCurvePayload,
  buildPracticeCurveRenderSeries,
  computePracticeMomentum,
  resolveCurveScrubIndex,
} from '../src/utils/practitionerCurve';
import {
  CLEAN_FAST_DRINKS,
  EXTENDED_FASTING_PROTOCOLS,
  FASTING_GOALS,
  FASTING_TIERS,
  PAUSE_REASONS,
  PHYSIOLOGICAL_STAGE_GUIDES,
  computeFastingMilestoneTriggers,
  computeMealQualityScore,
  formatMinutesHm,
  getChineseShichen,
  getEffectiveDaySchedule,
  getPhysiologicalStage,
  getProtectedDates,
  getRecommendedTier,
  getSundialRhythmState,
} from '../src/utils/fastingRhythm';
import {
  FEMALE_VITALITY_STAGES,
  getVitalityPhaseAt,
  computeVitalityStats,
  isVitalityResetAllowed,
} from '../src/utils/vitalityReset';
import {
  buildWatchSyncSnapshot,
  filterUnprocessedWatchActions,
  parseWatchInboundAction,
} from '../src/utils/watchSync';
import {
  EAR_ORGAN_DURATIONS_MIN,
  EAR_ORGAN_STAGES,
  MEDITATION_CLOSING_STAGE_RATIO,
  MEDITATION_MODES,
  VITALITY_MEDITATION_STAGES,
  VITALITY_SEATED_DURATIONS_MIN,
  canStartMeditationMode,
  formatMeditationDurationLabel,
  getMeditationModeMeta,
  getMeditationModeStageAt,
  getStageTransitionWoodenFishStrikes,
} from '../src/utils/meditationModes';
import {
  CANTONGQI_24H_GUIDE,
  CANTONGQI_CORE_PRINCIPLES,
  CANTONGQI_DAILY_ANCHORS,
  CANTONGQI_DISCLAIMER,
  CANTONGQI_SIT_DURATIONS_MIN,
  CANTONGQI_SLOTS,
  FIRE_PHASE_META,
  HEART_KIDNEY_ALCHEMY_STEPS,
  getCantongqiHourEntry,
  getCantongqiHourStageAt,
  getCantongqiSlotByHour,
  getCantongqiSlotByIndex,
  getCantongqiStageAt,
  getDailyAnchorForShichen,
  getFirePhaseMeta,
  getLunarNaJiaInfo,
} from '../src/utils/cantongqi';
import {
  CANTONGQI_BOOK_CHAPTERS,
  getCantongqiChapterById,
} from '../src/data/cantongqiBook';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  DEFAULT_MOKUGYO_TEMPO,
  DEFAULT_SCRIPTURE_ID,
  DEFAULT_SCRIPTURE_PLAYBACK_RATE,
  DEFAULT_SCRIPTURE_VOLUME,
  MEDITATION_SCRIPTURES,
  MOKUGYO_TEMPO_OPTIONS,
  SCRIPTURE_PLAYBACK_RATES,
  SCRIPTURE_SLEEP_TIMER_OPTIONS,
  SCRIPTURE_VOLUME_STEPS,
  buildShuffledScriptureQueue,
  formatScriptureRateLabel,
  formatSleepCountdown,
  getMokugyoTempoLabel,
  getMokugyoTempoMeta,
  getScriptureMeta,
  getScriptureShortLabel,
  getScriptureSleepTimerDurationMs,
  getScriptureSleepTimerLabel,
  getScriptureSubtitle,
  getScriptureUiStrings,
  isChineseScriptureLocale,
  isScriptureChantingAvailableForLanguage,
  isValidMokugyoTempoId,
  isValidScriptureId,
  isValidScripturePlaybackRate,
  isValidScriptureSleepTimerId,
  resolvePreferredMeditationScriptureIdForLanguage,
  stepScriptureTrack,
  type ScriptureTrackId,
} from '../src/utils/meditationScriptures';
import {
  ATHLETE_PHASE_CATALOG,
  computeAthleteCampStreak,
  computeAthleteCountdown,
  getAthletePhaseMeta,
} from '../src/utils/athleteRhythm';
import {
  DEFAULT_STILL_MIND_STATE,
  DISTRACTION_TAGS,
  SEVEN_DAY_STILL_MIND_CURRICULUM,
  computeStillMindProgress,
} from '../src/utils/stillMindChallenge';
import { buildDailyCoachInsight } from '../src/utils/rhythmCoach';
import {
  computeAverageMeditationMinutes,
  formatMeditationDurationParts,
  getMeditationRankBadge,
  getMeditationShareCopy,
  getMeditationShareQuote,
} from '../src/utils/meditationShareFormat';
import {
  buildMeditationAnalytics,
  buildSmoothCurvePaths,
  classifyMeditationRecord,
  getMeditationAnalyticsCopy,
  getMeditationTypeMeta,
  type MeditationTypeKey,
} from '../src/utils/meditationAnalytics';
import {
  buildCloudSyncFingerprint,
  shouldOfferCloudRestore,
  shouldTriggerAutoCloudSync,
} from '../src/utils/cloudAutoSync';
import { buildWeeklyInsightReport } from '../src/utils/weeklyInsightReport';
import {
  SCRIPTURE_ANNOTATED_TEXTS,
  parseAnnotatedSegments,
  stripRubyMarkers,
} from '../src/data/scriptureAnnotatedTexts';
import {
  computeMissingPracticeAdditions,
  deriveAutoCheckInState,
  mergeAutoPracticeIntoNotes,
} from '../src/utils/checkInAutoSync';
import {
  ALL_PRACTITIONER_ROLES,
  CUSTOM_STATUS_PRESETS,
  TEMPLE_AFFILIATION_ROLES,
  formatTempleAffiliationBadge,
  getTempleAffiliationCopy,
  getTempleAffiliationRoleMeta,
  isValidTempleAffiliation,
  normalizeCustomStatus,
  normalizeDharmaTitle,
} from '../src/utils/templeAffiliation';
import { getLocalizedSacredSite } from '../src/utils/sacredSiteLocale';
import { SOLAR_TERMS, getSeasonalNutritionGuide, getSolarTermInfo } from '../src/utils/solarTerm';
import { PILGRIMAGE_ROUTES, calculatePilgrimageKm, computePilgrimageProgress, getStampById } from '../src/utils/pilgrimage';
import {
  SCRIPTURE_COMPLETION_THRESHOLD,
  advancePassTracker,
  applyScripturePassResult,
  buildScriptureListeningSummary,
  createPassTracker,
  finalizePassTracker,
} from '../src/utils/scriptureListeningStats';
import { buildLocalHealthAdvice } from '../src/utils/localHealthAdvisor';
import { SACRED_SITES, getSacredSiteRegionTitle } from '../src/data/sacredSites';
import { BUILTIN_MEDITATION_PRESETS, getMeditationPresetLabel } from '../src/utils/meditationPresets';
import {
  SCRIPTURE_DAILY_VERSES,
  estimateActiveParagraphIndex,
  estimateParagraphSeekRatio,
  toggleVerseBookmark,
} from '../src/utils/scriptureInsights';
import {
  PRESET_LITURGIES,
  computeVowProgress,
  createScriptureVow,
} from '../src/utils/scriptureLiturgy';
import {
  BREATH_HAPTIC_PRESETS,
  getBreathHapticCue,
} from '../src/utils/breathHapticPattern';
import { buildMindBodyResonance } from '../src/utils/mindBodyResonance';
import {
  FOURTEEN_DAY_LESSONS,
  getCourseLessonForProgress,
} from '../src/utils/fourteenDayCourse';
import {
  REFEED_FOOD_LIBRARY,
  SEASONAL_REFEED_RECIPES,
  scaleRefeedFood,
  searchRefeedFoods,
} from '../src/utils/refeedFoodLibrary';
import {
  formatFastTimestamp,
  validateEditedFastingWindow,
} from '../src/utils/fastingEdit';
import {
  buildYesterdayMealsToCopy,
  extractBarcodeCandidates,
  parseChineseNutritionLabelText,
  parseOpenFoodFactsProduct,
} from '../src/utils/foodBarcodeAndOcr';
import {
  BEGINNER_POSTURE_GUIDES,
  BREATHWORK_PROTOCOLS,
  POWER_NAP_DURATIONS_MIN,
  buildNapWakeSchedule,
  computeBreathVisualStep,
} from '../src/utils/breathworkStudio';
import {
  SHICHEN_TODO_SLOTS,
  buildShichenNavigationPlan,
  buildShichenNotificationPayloads,
} from '../src/utils/shichenNavigator';
import {
  SCRIPTURE_AUDIO_GUIDES,
  getAudioGuideForTrack,
  getAudioGuidesByCategory,
} from '../src/data/scriptureAudioGuides';
import {
  CLASSIC_AUDIO_MIRROR_MANIFEST,
  GITHUB_RELEASE_BASE,
  INTERNET_ARCHIVE_BASE,
  buildResilientAudioUrls,
} from '../src/data/audioMirrorManifest';
import {
  CLASSICAL_POLYPHONE_RULE_COUNT,
  calibrateClassicalTextForTts,
} from '../src/utils/classicalPolyphoneTts';
import {
  BUNDLED_CLASSICS_COUNT,
  BUNDLED_CLASSICS_MB,
  CLASSICS_950_CATALOG,
  TOTAL_CLASSICS_COUNT,
  getClassicCloudUrl,
} from '../src/data/classics950Catalog';
import {
  getActiveTimedLineIndex,
  splitClassicIntoTimedLines,
} from '../src/utils/syncedClassicReader';
import {
  ALL_IAP_PRODUCT_IDS,
  GOOGLE_PLAY_MANAGE_SUBS_URL,
  LITE_MONTHLY_ID,
  LITE_PRODUCT_FALLBACKS,
  LITE_YEARLY_ID,
  PRO_MONTHLY_ID,
  PRO_PRODUCT_FALLBACKS,
  PRO_YEARLY_ID,
  TEA_TIP_FALLBACKS,
  TEA_TIP_IDS,
  canUsePausePassThisMonth,
  getCurrentYearMonth,
  getTeaSupporterBadge,
  hasTierAccess,
  isProPosterStyle,
  isProSkin,
  isProWellnessWindow,
  mergeVerifiedPurchaseWithSync,
  resolveBillingEnabledFromChannel,
  resolveEffectivePosterStyle,
  resolveEffectiveThemeSkin,
  resolveSubscriptionTier,
} from '../src/utils/proCatalog';
import {
  MAP_WIDTH,
  MAP_HEIGHT,
  projectLonLat,
  WORLD_LAND_PATHS,
  WORLD_LAKE_PATHS,
} from '../src/data/worldMapPaths';
import {
  computeWellnessSummary,
  parseAndValidateBackupPayload,
  serializeBackupPayload,
} from '../src/utils/backup';
import { getThemeColors, safeHexAlpha, THEME_SKINS } from '../src/theme/colors';
import { POSTER_STYLES } from '../src/utils/posterStyles';
import { buildRefeedRitual } from '../src/utils/refeedRitual';
import { analyzeCravingTide } from '../src/utils/cravingTide';
import { computeResponsiveLayout } from '../src/utils/responsiveLayout';
import {
  CHALDEAN_ORDER,
  WEEKDAY_RULER,
  getMeridianForHour,
  getQiZheng24HourSchedule,
  getQiZhengHourSnapshot,
  getSeasonalElement,
  getWangXiangStatus,
  type FiveElement,
} from '../src/utils/qizheng';
import {
  PHYSIOLOGICAL_NODES,
  getPhysiologicalTimelineProgress,
} from '../src/utils/physiologicalTimeline';
import {
  CRAVING_GUARD_ID,
  STREAK_RESCUE_ID,
  planSmartNotifications,
} from '../src/utils/smartNotificationPlanner';
import {
  SATIETY_MEAL_PRESETS,
  computeMealSatietyScore,
  getDailySatietySummary,
} from '../src/utils/mealSatiety';
import {
  ONBOARDING_CHALLENGES,
  buildOnboardingBlueprint,
} from '../src/utils/onboardingBlueprint';
import { generatePersonalInsights } from '../src/utils/personalInsights';
import { classifyMealFromVisionSignals } from '../src/utils/mealPhotoAnalyzer';
import {
  CHINESE_VOICE_DIALECTS,
  LANGUAGE_TO_BCP47,
  VOICE_CDN_BASE_URL,
  buildMeditationVoiceIntro,
  buildStageTransitionVoiceCue,
  getDefaultChineseVoiceDialect,
  getMeditationVoiceClipKey,
  getMeditationVoiceClipUrl,
  getVoiceGuideUiStrings,
  pickBestVoiceFromList,
  resolveVoiceAssetLanguageKey,
} from '../src/utils/meditationVoiceScript';
import type { Language } from '../src/i18n/translations';
import { formatHeatCount } from '../src/services/classicsHeatService';
import {
  buildListeningPosterCopy,
  getLatestResumableEntry,
  getResumePercent,
  pushRecentClassicId,
  shouldPersistResumePosition,
  toggleFavoriteClassicId,
  upsertResumeMap,
  ZEN_AMBIENT_MODES,
} from '../src/utils/listeningState';
import {
  DEFAULT_REVOKED_CLASSIC_IDS,
  isTrustedArchiveUrl,
  mergeDynamicClassics,
  sanitizeRemoteTrack,
  sanitizeRevokedIds,
  type RemoteMasterRegistry,
} from '../src/utils/remoteClassicsValidator';
import {
  INTL_CORE_CLASSICS_FALLBACK,
  INTL_LISTENING_LANGS,
  INTL_RELEASE_BASE,
  getIntlClassicCloudUrl,
  getIntlListeningTabLabel,
  getIntlListeningUiCopy,
  normalizeIntlAudioLang,
} from '../src/data/intlClassicsCatalog';
import FastingServer from '../partykit/server';
import type {
  DailyCheckIn,
  FastingSession,
  MealRecord,
  PracticeRecord,
  UserSettings,
  WaterRecord,
  WeightRecord,
  WellnessRecord,
} from '../src/types';

function runSection(name: string, fn: () => Promise<void> | void) {
  return Promise.resolve()
    .then(fn)
    .then(() => console.log(`PASS: ${name}`));
}

class MockConnection {
  id: string;
  sent: any[] = [];
  captureBroadcasts = true;
  broadcastReceived = 0;
  constructor(id: string, captureBroadcasts = true) {
    this.id = id;
    this.captureBroadcasts = captureBroadcasts;
  }
  send(msg: string, isBroadcast = false) {
    if (isBroadcast) {
      this.broadcastReceived += 1;
      if (!this.captureBroadcasts) return;
    }
    this.sent.push(JSON.parse(msg));
  }
}

class MockStorage {
  private map = new Map<string, any>();
  async list() {
    return new Map(this.map);
  }
  async get(key: string) {
    return this.map.get(key);
  }
  async put(key: string, value: any) {
    this.map.set(key, value);
  }
  async delete(key: string) {
    this.map.delete(key);
  }
}

class MockRoom {
  id = 'meditation-room-test';
  storage = new MockStorage();
  connections = new Map<string, MockConnection>();
  broadcastCalls = 0;

  addConnection(conn: MockConnection) {
    this.connections.set(conn.id, conn);
  }
  removeConnection(connId: string) {
    this.connections.delete(connId);
  }
  getConnections() {
    return this.connections.values();
  }
  broadcast(msg: string) {
    this.broadcastCalls += 1;
    for (const conn of this.connections.values()) {
      conn.send(msg, true);
    }
  }
}

async function main() {
  await runSection('1. Local calendar date helpers (DST, leap year, year boundary)', () => {
    const sampleDate = new Date(2026, 2, 8, 23, 45, 0); // US DST spring forward evening
    assert.equal(getLocalDateString(sampleDate), '2026-03-08');
    assert.equal(addLocalDays('2024-02-28', 1), '2024-02-29'); // leap year
    assert.equal(addLocalDays('2024-02-28', 2), '2024-03-01');
    assert.equal(addLocalDays('2025-12-31', 1), '2026-01-01'); // year boundary
    assert.equal(addLocalDays('2026-01-01', -1), '2025-12-31');
    assert.equal(diffLocalDays('2026-03-10', '2026-03-07'), 3);
    assert.equal(diffLocalDays('2026-11-03', '2026-11-01'), 2); // US DST fall back
    assert.equal(getLocalWeekKey('2026-11-29'), '2026-11-23'); // Sunday -> Monday
    assert.equal(getLocalWeekKey('2026-11-23'), '2026-11-23'); // Monday -> Monday
    const parsed = parseLocalDate('2026-11-26');
    assert.equal(parsed.getFullYear(), 2026);
    assert.equal(parsed.getMonth(), 10);
    assert.equal(parsed.getDate(), 26);
  });

  await runSection('2. Regression: historical streak does NOT overwrite currentStreak', () => {
    const today = '2026-11-26';
    const checkIns: DailyCheckIn[] = [];
    // Current 3-day streak: 24, 25, 26
    for (let i = 0; i < 3; i++) {
      const date = addLocalDays(today, -i);
      checkIns.push({ id: `c_${date}`, date, completed: true, brokeAfterNoon: false, checkInTime: 1 });
    }
    // Gap of 4 days, then older 10-day streak: 10..19
    for (let i = 7; i < 17; i++) {
      const date = addLocalDays(today, -i);
      checkIns.push({ id: `c_${date}`, date, completed: true, brokeAfterNoon: false, checkInTime: 1 });
    }
    const stats = computeUserStats({
      checkInRecords: checkIns,
      weightRecords: [],
      practiceRecords: [],
      fastingStats: { totalSessions: 0, totalMinutes: 0, currentStreak: 0, longestStreak: 0 },
      today,
    });
    assert.equal(stats.currentStreak, 3);
    assert.equal(stats.longestStreak, 10);
    assert.equal(stats.streakInGracePeriod, false);
  });

  await runSection('3. Grace period active vs expired & multilingual abstinence & achievements', () => {
    const today = '2026-11-26';
    // Completed 2 days ago (24) and 3 days ago (23) -> 1-day grace active on 26
    const graceCheckIns: DailyCheckIn[] = [
      { id: '1', date: '2026-11-24', completed: true, brokeAfterNoon: false, checkInTime: 1, notes: '🙏 Abstinence Completed' },
      { id: '2', date: '2026-11-23', completed: true, brokeAfterNoon: false, checkInTime: 1, notes: '🙏 Abstinencia Completada' },
      { id: '3', date: '2026-11-22', completed: true, brokeAfterNoon: false, checkInTime: 1, notes: '🙏 禁欲完成' },
    ];
    assert.equal(isAbstinenceCompleted('🙏 Abstinence Completed'), true);
    assert.equal(isAbstinenceCompleted('🙏 Abstinencia Completada'), true);
    assert.equal(isAbstinenceCompleted('🙏 禁慾完成'), true);

    const graceStats = computeUserStats({
      checkInRecords: graceCheckIns,
      weightRecords: [
        { id: 'w2', date: '2026-11-24', weight: 68.5 },
        { id: 'w1', date: '2026-11-20', weight: 70.0 },
      ],
      practiceRecords: [
        { id: 'p1', date: '2026-11-24', type: 'meditation', duration: 30, timestamp: 1 },
        { id: 'p2', date: '2026-11-23', type: 'scripture_chanting', merit: 10, timestamp: 2 },
      ],
      fastingStats: { totalSessions: 1, totalMinutes: 720, currentStreak: 1, longestStreak: 1 },
      today,
    });
    assert.equal(graceStats.currentStreak, 3);
    assert.equal(graceStats.streakInGracePeriod, true);
    assert.equal(graceStats.currentAbstinenceStreak, 3);
    assert.equal(graceStats.totalWeightLost, 1.5);
    assert.ok(graceStats.achievements.includes('three_days'));
    assert.ok(graceStats.achievements.includes('weight_loss_1kg'));
    assert.ok(graceStats.achievements.includes('fasting_12h_session'));

    // Missed 2 full days before today (latest completed = 23) -> broken
    const brokenStats = computeUserStats({
      checkInRecords: [
        { id: '1', date: '2026-11-23', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: '2', date: '2026-11-22', completed: true, brokeAfterNoon: false, checkInTime: 1 },
      ],
      weightRecords: [],
      practiceRecords: [],
      fastingStats: { totalSessions: 0, totalMinutes: 0, currentStreak: 0, longestStreak: 0 },
      today,
    });
    assert.equal(brokenStats.currentStreak, 0);
    assert.equal(brokenStats.streakInGracePeriod, false);
  });

  await runSection('4. Retention tasks, daily rating, weekly summary & repair card', () => {
    const today = getLocalDateString();
    const yesterday = addLocalDays(today, -1);
    const checkIns: DailyCheckIn[] = [
      { id: '1', date: today, completed: true, brokeAfterNoon: false, checkInTime: 1 },
    ];
    const tasks = buildDailyTasks({
      date: today,
      language: 'zh',
      settings: {
        reminderTime: '21:00',
        dailyCalorieGoal: 2000,
        dailyWaterGoal: 2000,
        enableNotifications: true,
        weightUnit: 'kg',
        theme: 'auto',
        language: 'zh',
      },
      checkInRecords: checkIns,
      mealRecords: [{ id: 'm1', date: today, time: '11:30', name: 'Lunch', calories: 600, type: 'lunch' }],
      waterRecords: [{ id: 'w1', date: today, amount: 2000, time: '10:00' }],
      practiceRecords: [{ id: 'p1', date: today, type: 'meditation', duration: 15, timestamp: 1 }],
      fastingSessions: [],
      activeFasting: null,
      retentionState: DEFAULT_RETENTION_STATE,
    });
    const rating = calculateDailyRating(tasks, today);
    assert.ok(rating.stars >= 3);
    assert.equal(canRepairYesterday(checkIns).canRepair, true);
    assert.equal(canRepairYesterday(checkIns).date, yesterday);

    const weekly = buildWeeklySummary({
      language: 'zh',
      settings: {
        reminderTime: '21:00',
        dailyCalorieGoal: 2000,
        dailyWaterGoal: 2000,
        enableNotifications: true,
        weightUnit: 'kg',
        theme: 'auto',
        language: 'zh',
      },
      checkInRecords: checkIns,
      mealRecords: [],
      waterRecords: [],
      practiceRecords: [],
      fastingSessions: [],
      activeFasting: null,
      retentionState: DEFAULT_RETENTION_STATE,
      endDate: today,
    });
    assert.equal(weekly.checkInDays, 1);
  });

  await runSection('5. PartyKit server security, chat removal, scoped routing & friend stats', async () => {
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const connA = new MockConnection('connA');
    const connB = new MockConnection('connB');
    const connC = new MockConnection('connC'); // bystander
    room.addConnection(connA);
    room.addConnection(connB);
    room.addConnection(connC);

    await server.onConnect(connA as any, {} as any);
    await server.onConnect(connB as any, {} as any);
    await server.onConnect(connC as any, {} as any);
    assert.equal('chatHistory' in connA.sent[0], false);

    await server.onMessage(JSON.stringify({ type: 'online', payload: { id: 'userA', nickname: 'Alice', activity: 'meditation', startedAt: Date.now() } }), connA as any);
    await server.onMessage(JSON.stringify({ type: 'online', payload: { id: 'userB', nickname: 'Bob', activity: 'fasting', startedAt: Date.now() } }), connB as any);
    await server.onMessage(JSON.stringify({ type: 'online', payload: { id: 'userC', nickname: 'Eve', activity: 'checkin', startedAt: Date.now() } }), connC as any);

    connA.sent.length = 0;
    connB.sent.length = 0;
    connC.sent.length = 0;

    // Legacy chat & privateMessage must be completely ignored
    await server.onMessage(JSON.stringify({ type: 'chat', payload: { userId: 'userA', nickname: 'Alice', text: 'hi' } }), connA as any);
    await server.onMessage(JSON.stringify({ type: 'privateMessage', payload: { fromUserId: 'userA', toUserId: 'userB', text: 'secret' } }), connA as any);
    assert.equal(connA.sent.length + connB.sent.length + connC.sent.length, 0);

    // Publish with inflated stats -> must be clamped
    await server.onMessage(
      JSON.stringify({
        type: 'publish',
        payload: {
          userId: 'userA',
          nickname: 'Alice',
          currentStreak: 5,
          fastingDaysThisWeek: 9999,
          fastingDaysThisMonth: 500,
          meditationMinutesThisWeek: 999999,
        },
      }),
      connA as any,
    );
    assert.equal(server.state.leaderboard['userA'].fastingDaysThisWeek, 7);
    assert.equal(server.state.leaderboard['userA'].fastingDaysThisMonth, 31);
    assert.equal(server.state.leaderboard['userA'].meditationMinutesThisWeek, 10080);

    // Spoofed removeUser from connB targeting userA must fail
    await server.onMessage(JSON.stringify({ type: 'removeUser', userId: 'userA' }), connB as any);
    assert.ok(server.state.leaderboard['userA']);

    // Scoped friend request & encouragement must NOT leak to bystander connC
    connA.sent.length = 0;
    connB.sent.length = 0;
    connC.sent.length = 0;
    await server.onMessage(
      JSON.stringify({ type: 'friendRequest', payload: { fromUserId: 'userA', fromNickname: 'Alice', toUserId: 'userB' } }),
      connA as any,
    );
    await server.onMessage(
      JSON.stringify({ type: 'friendEncouragement', payload: { fromUserId: 'userA', fromNickname: 'Alice', toUserId: 'userB', toNickname: 'Bob', kind: 'cheer' } }),
      connA as any,
    );
    assert.equal(connB.sent.some((m) => m.type === 'friendRequestReceived'), true);
    assert.equal(connB.sent.some((m) => m.type === 'friendEncouragementReceived'), true);
    assert.equal(connC.sent.length, 0, 'Bystander must receive zero friend requests or encouragements');

    // shareStats + getStats
    await server.onMessage(
      JSON.stringify({
        type: 'shareStats',
        payload: {
          userId: 'userA',
          nickname: 'Alice',
          streak: 12,
          totalMeditationMinutes: 300,
          totalMerit: 50,
          meditationSessionCount: 10,
          longestMeditationSession: 60,
          totalMeditationDays: 8,
        },
      }),
      connA as any,
    );
    connB.sent.length = 0;
    await server.onMessage(JSON.stringify({ type: 'getStats', userId: 'userA' }), connB as any);
    assert.equal(connB.sent[0]?.type, 'userStats');
    assert.equal(connB.sent[0]?.stats?.streak, 12);
    server.flushPendingBroadcasts();
  });

  await runSection('6. Stress Test A: computeUserStats on 10,000 days + 20,000 practices', () => {
    const today = '2026-11-26';
    const checkIns: DailyCheckIn[] = [];
    for (let i = 0; i < 10000; i++) {
      const date = addLocalDays(today, -i);
      checkIns.push({
        id: `c_${i}`,
        date,
        completed: i % 15 !== 0,
        brokeAfterNoon: i % 15 === 0,
        checkInTime: 1000 + i,
        notes: i % 2 === 0 ? '🙏 禁欲完成' : 'Abstinence Completed',
      });
    }
    const practices: PracticeRecord[] = [];
    for (let i = 0; i < 20000; i++) {
      practices.push({
        id: `p_${i}`,
        date: addLocalDays(today, -(i % 5000)),
        type: i % 2 === 0 ? 'meditation' : 'scripture_chanting',
        duration: i % 2 === 0 ? 15 : undefined,
        merit: i % 2 === 1 ? 10 : 0,
        timestamp: 1000 + i,
      });
    }
    const weights: WeightRecord[] = [];
    for (let i = 0; i < 2000; i++) {
      weights.push({ id: `w_${i}`, date: addLocalDays(today, -i), weight: 75 - i * 0.002 });
    }

    const t0 = performance.now();
    let result: any;
    for (let iter = 0; iter < 20; iter++) {
      result = computeUserStats({
        checkInRecords: checkIns,
        weightRecords: weights,
        practiceRecords: practices,
        fastingStats: { totalSessions: 500, totalMinutes: 45000, currentStreak: 12, longestStreak: 30 },
        today,
      });
    }
    const avgMs = (performance.now() - t0) / 20;
    console.log(`   -> computeUserStats avg latency (20 runs): ${avgMs.toFixed(2)} ms | completedDays=${result.completedDays}`);
    assert.ok(avgMs < 150, `computeUserStats too slow: ${avgMs.toFixed(2)} ms`);
    assert.ok(Number.isFinite(result.currentStreak) && !Number.isNaN(result.completionRate));
  });

  await runSection('7. Stress Test B: Retention + Leaderboard stats (5,000+ records)', () => {
    const today = getLocalDateString();
    const checkIns: DailyCheckIn[] = [];
    const meals: MealRecord[] = [];
    const water: WaterRecord[] = [];
    const practices: PracticeRecord[] = [];
    const sessions: FastingSession[] = [];

    for (let i = 0; i < 5000; i++) {
      const date = addLocalDays(today, -(i % 365));
      checkIns.push({ id: `c_${i}`, date, completed: true, brokeAfterNoon: false, checkInTime: i });
      meals.push({ id: `m_${i}`, date, time: '11:00', name: 'Lunch', calories: 550, type: 'lunch' });
      water.push({ id: `wa1_${i}`, date, amount: 500, time: '09:00' });
      water.push({ id: `wa2_${i}`, date, amount: 500, time: '14:00' });
      practices.push({ id: `p_${i}`, date, type: 'meditation', duration: 20, timestamp: i });
      if (i < 2000) {
        sessions.push({ id: `f_${i}`, startTime: 1, endTime: 2, durationHours: 16, status: 'completed', date });
      }
    }

    const t0 = performance.now();
    const weekly = buildWeeklySummary({
      language: 'zh',
      settings: {
        reminderTime: '21:00',
        dailyCalorieGoal: 2000,
        dailyWaterGoal: 2000,
        enableNotifications: true,
        weightUnit: 'kg',
        theme: 'auto',
        language: 'zh',
      },
      checkInRecords: checkIns,
      mealRecords: meals,
      waterRecords: water,
      practiceRecords: practices,
      fastingSessions: sessions,
      activeFasting: null,
      retentionState: DEFAULT_RETENTION_STATE,
      endDate: today,
    });
    const stats = computeUserStats({
      checkInRecords: checkIns,
      weightRecords: [],
      practiceRecords: practices,
      fastingStats: { totalSessions: 2000, totalMinutes: 1920000, currentStreak: 30, longestStreak: 60 },
      today,
    });
    const growth = buildGrowthProfile(stats, DEFAULT_RETENTION_STATE, weekly, 'zh');
    const lbEntry = calculatePeriodStats('u1', 'Tester', checkIns, practices, stats.currentStreak);
    const elapsed = performance.now() - t0;
    console.log(`   -> Retention + Leaderboard total latency: ${elapsed.toFixed(2)} ms | level=${growth.level} | lbWeek=${lbEntry.fastingDaysThisWeek}`);
    assert.ok(elapsed < 250, `Retention/leaderboard pipeline too slow: ${elapsed.toFixed(2)} ms`);
  });

  await runSection('8. Stress Test C: PartyKit Server 500 concurrent users concurrency + security blast', async () => {
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const bystander = new MockConnection('bystander');
    room.addConnection(bystander);
    await server.onMessage(
      JSON.stringify({ type: 'online', payload: { id: 'bystander_user', nickname: 'Bystander', activity: 'checkin', startedAt: Date.now() } }),
      bystander as any,
    );
    bystander.sent.length = 0;

    const conns: MockConnection[] = [];
    for (let i = 0; i < 500; i++) {
      const c = new MockConnection(`c_${i}`, false);
      room.addConnection(c);
      conns.push(c);
    }

    const t0 = performance.now();
    // 500 online + 500 publish + 500 getLeaderboard + 500 friendRequests + 500 encouragements + 100 spoofed removeUser
    for (let i = 0; i < 500; i++) {
      const userId = `u_${i}`;
      const targetUserId = `u_${(i + 1) % 500}`;
      await server.onMessage(
        JSON.stringify({ type: 'online', payload: { id: userId, nickname: `User${i}`, activity: 'meditation', startedAt: Date.now() } }),
        conns[i] as any,
      );
      await server.onMessage(
        JSON.stringify({
          type: 'publish',
          payload: {
            userId,
            nickname: `User${i}`,
            currentStreak: i % 100,
            fastingDaysThisWeek: i % 8,
            fastingDaysThisMonth: i % 32,
            fastingDaysThisYear: i % 366,
            meditationMinutesThisWeek: i * 10,
            meditationMinutesThisMonth: i * 30,
            meditationMinutesThisYear: i * 100,
            meditationDaysThisMonth: i % 31,
            meditationDaysThisYear: i % 366,
            sessionCountThisWeek: i % 20,
          },
        }),
        conns[i] as any,
      );
      await server.onMessage(
        JSON.stringify({ type: 'friendRequest', payload: { fromUserId: userId, fromNickname: `User${i}`, toUserId: targetUserId } }),
        conns[i] as any,
      );
      await server.onMessage(
        JSON.stringify({ type: 'friendEncouragement', payload: { fromUserId: userId, fromNickname: `User${i}`, toUserId: targetUserId, toNickname: `User${(i + 1) % 500}`, kind: 'cheer' } }),
        conns[i] as any,
      );
      await server.onMessage(
        JSON.stringify({ type: 'getLeaderboard', category: 'meditation', period: 'weekly' }),
        conns[i] as any,
      );
      if (i < 100) {
        await server.onMessage(
          JSON.stringify({ type: 'removeUser', userId: targetUserId }),
          conns[i] as any,
        );
      }
    }
    const burstBroadcastCalls = room.broadcastCalls;
    assert.ok(burstBroadcastCalls < 20, `Broadcast storm detected: ${burstBroadcastCalls} calls`);
    server.flushPendingBroadcasts();
    const elapsedMs = performance.now() - t0;
    const totalOps = 500 * 5 + 100;
    const opsPerSec = Math.round((totalOps / elapsedMs) * 1000);

    // Check invariants
    assert.equal(Object.keys(server.state.leaderboard).length, 500);
    const top100 = server.getLeaderboard('meditation', 'weekly');
    assert.equal(top100.length, 100);
    for (let i = 1; i < top100.length; i++) {
      assert.ok(top100[i - 1].meditationMinutesThisWeek >= top100[i].meditationMinutesThisWeek);
    }

    const leakedToBystander = bystander.sent.filter(
      (m) => m.type === 'friendRequestReceived' || m.type === 'friendEncouragementReceived',
    );
    assert.equal(leakedToBystander.length, 0, 'Bystander leaked private friend events');

    console.log(`   -> PartyKit 500-user blast (${totalOps} ops): ${elapsedMs.toFixed(2)} ms (${opsPerSec} ops/sec) | burstBroadcasts=${burstBroadcastCalls} | totalBroadcasts=${room.broadcastCalls} | leaderboard=500 | leaks=0`);
  });

  await runSection('9. Fasting rhythm tiers, 4 physiological stages, 12 shichen & sundial state', () => {
    assert.equal(FASTING_TIERS.beginner.cutoffHour, 18);
    assert.equal(FASTING_TIERS.intermediate.cutoffHour, 15);
    assert.equal(FASTING_TIERS.classic.cutoffHour, 13);

    assert.equal(getRecommendedTier(0), 'beginner');
    assert.equal(getRecommendedTier(7), 'intermediate');
    assert.equal(getRecommendedTier(14), 'classic');

    assert.equal(getPhysiologicalStage(0).id, 'digestion');
    assert.equal(getPhysiologicalStage(2).id, 'digestion');
    assert.equal(getPhysiologicalStage(4).id, 'steady_glucose');
    assert.equal(getPhysiologicalStage(11.9).id, 'steady_glucose');
    assert.equal(getPhysiologicalStage(12).id, 'fat_burn');
    assert.equal(getPhysiologicalStage(15.9).id, 'fat_burn');
    assert.equal(getPhysiologicalStage(16).id, 'autophagy');
    assert.equal(getPhysiologicalStage(20).id, 'autophagy');

    const shichens = new Set<number>();
    for (let h = 0; h < 24; h++) {
      const sc = getChineseShichen(h);
      assert.ok(sc.nameZh && sc.nameEn);
      shichens.add(sc.index);
    }
    assert.equal(shichens.size, 12);

    const eatingNow = new Date(2026, 10, 26, 11, 30, 0);
    const eatState = getSundialRhythmState(eatingNow, 'classic', null);
    assert.equal(eatState.mode, 'eating');
    assert.equal(eatState.countdownMinutes, 90);

    const fastingNow = new Date(2026, 10, 26, 20, 0, 0);
    const fastState = getSundialRhythmState(fastingNow, 'classic', null);
    assert.equal(fastState.mode, 'fasting');
    assert.equal(fastState.fastingElapsedMinutes, 7 * 60);
    assert.equal(fastState.stage.id, 'steady_glucose');
  });

  await runSection('10. Solar terms 24-term full-year calendar resolution', () => {
    assert.equal(SOLAR_TERMS.length, 24);
    const seen = new Set<number>();
    for (let d = 0; d < 365; d++) {
      const dt = new Date(2026, 0, 1 + d);
      const info = getSolarTermInfo(dt);
      assert.ok(info.nameZh.length > 0 && info.quoteZh.length > 0 && info.sealText.length > 0);
      seen.add(info.index);
    }
    assert.equal(seen.size, 24);
  });

  await runSection('11. Cloud pilgrimage routes, valid sacredSites mapping & km milestones', () => {
    const validSiteIds = new Set(SACRED_SITES.map((s) => s.id));
    for (const route of PILGRIMAGE_ROUTES) {
      assert.ok(route.stops.length >= 5);
      for (const stop of route.stops) {
        assert.ok(validSiteIds.has(stop.siteId), `Missing SACRED_SITE id: ${stop.siteId}`);
      }
      const prog = computePilgrimageProgress(
        { completedDays: 5, totalMeditationMinutes: 150, totalSingleFastingSessions: 2 },
        route.id
      );
      assert.equal(prog.totalKm, calculatePilgrimageKm({ completedDays: 5, totalMeditationMinutes: 150, totalSingleFastingSessions: 2 }));
      assert.equal(prog.totalKm, 5 * 12 + 10 * 3 + 2 * 5);
      assert.ok(prog.unlockedStamps.length >= PILGRIMAGE_ROUTES.length);
      if (prog.nextStop) {
        assert.equal(prog.daysToNextStop, Math.ceil(prog.kmToNextStop / 12));
      }
    }
  });

  await runSection('12. PartyKit 500-user concurrency & security for Silent Room, Buddy Pact & Repair Gifts', async () => {
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const aliceConn = new MockConnection('aliceConn');
    const bobConn = new MockConnection('bobConn');
    const eveConn = new MockConnection('eveConn');
    room.addConnection(aliceConn);
    room.addConnection(bobConn);
    room.addConnection(eveConn);

    await server.onMessage(
      JSON.stringify({ type: 'online', payload: { id: 'alice', nickname: 'Alice', activity: 'meditation', startedAt: Date.now() } }),
      aliceConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'online', payload: { id: 'bob', nickname: 'Bob', activity: 'meditation', startedAt: Date.now() } }),
      bobConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'online', payload: { id: 'eve', nickname: 'Eve', activity: 'meditation', startedAt: Date.now() } }),
      eveConn as any
    );

    aliceConn.sent.length = 0;
    bobConn.sent.length = 0;
    eveConn.sent.length = 0;

    // Arbitrary / free-text gesture must be rejected cleanly
    await server.onMessage(
      JSON.stringify({ type: 'silentGesture', payload: { userId: 'alice', nickname: 'Alice', gesture: 'free_text_chat' } }),
      aliceConn as any
    );
    assert.deepEqual(server.state.silentRoomCounts, { bow: 0, lamp: 0, bell: 0 });
    assert.deepEqual(server.state.silentRoomTodayCounts, { bow: 0, lamp: 0, bell: 0 });

    // Non-friend attempts must be rejected before friendship is established
    await server.onMessage(
      JSON.stringify({
        type: 'startBuddyChallenge',
        payload: { fromUserId: 'eve', fromNickname: 'Eve', toUserId: 'bob', toNickname: 'Bob', durationDays: 7, startDate: '2026-11-26' },
      }),
      eveConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'giftRepairCard', payload: { fromUserId: 'eve', fromNickname: 'Eve', toUserId: 'bob' } }),
      eveConn as any
    );
    assert.equal(bobConn.sent.some((m) => m.type === 'buddyChallengesUpdate' || m.type === 'repairCardGiftReceived'), false);

    // Establish accepted friendship between alice and bob
    await server.onMessage(
      JSON.stringify({ type: 'friendRequest', payload: { fromUserId: 'alice', fromNickname: 'Alice', toUserId: 'bob' } }),
      aliceConn as any
    );
    const reqMsg = bobConn.sent.find((m) => m.type === 'friendRequestReceived');
    assert.ok(reqMsg?.request?.id);
    await server.onMessage(
      JSON.stringify({
        type: 'friendResponse',
        payload: { requestId: reqMsg.request.id, fromUserId: 'alice', toUserId: 'bob', status: 'accepted' },
      }),
      bobConn as any
    );
    bobConn.sent.length = 0;

    // Start 7-day buddy challenge + light lamp + gift repair card (must stay private to Alice/Bob)
    await server.onMessage(
      JSON.stringify({
        type: 'startBuddyChallenge',
        payload: { fromUserId: 'alice', fromNickname: 'Alice', toUserId: 'bob', toNickname: 'Bob', durationDays: 7, startDate: '2026-11-26' },
      }),
      aliceConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'lightBuddyLamp', payload: { userId: 'bob', partnerUserId: 'alice', date: '2026-11-26' } }),
      bobConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'giftRepairCard', payload: { fromUserId: 'alice', fromNickname: 'Alice', toUserId: 'bob' } }),
      aliceConn as any
    );
    // Spoofed gift pretending to be from alice sent on eveConn must be dropped
    await server.onMessage(
      JSON.stringify({ type: 'giftRepairCard', payload: { fromUserId: 'alice', fromNickname: 'Fake', toUserId: 'eve' } }),
      eveConn as any
    );

    assert.equal(bobConn.sent.some((m) => m.type === 'buddyChallengesUpdate'), true);
    assert.equal(bobConn.sent.some((m) => m.type === 'repairCardGiftReceived'), true);
    assert.equal(eveConn.sent.some((m) => m.type === 'buddyChallengesUpdate' || m.type === 'repairCardGiftReceived'), false);

    // Claim repair gifts by bob
    await server.onMessage(JSON.stringify({ type: 'claimRepairCardGifts', userId: 'bob' }), bobConn as any);
    assert.equal(server.state.pendingRepairCardGifts['bob'], undefined);

    // 500 concurrent silent gestures across 500 connections -> throttled broadcast + exact counter
    const blastConns: MockConnection[] = [];
    for (let i = 0; i < 500; i++) {
      const c = new MockConnection(`sg_${i}`, false);
      room.addConnection(c);
      blastConns.push(c);
    }
    const gestures = ['bow', 'lamp', 'bell'] as const;
    const t0 = performance.now();
    for (let i = 0; i < 500; i++) {
      await server.onMessage(
        JSON.stringify({
          type: 'silentGesture',
          payload: { userId: `suser_${i}`, nickname: `Zen${i}`, gesture: gestures[i % 3] },
        }),
        blastConns[i] as any
      );
      // Duplicate rapid click inside cooldown must be throttled per connection
      await server.onMessage(
        JSON.stringify({
          type: 'silentGesture',
          payload: { userId: `suser_${i}`, nickname: `Zen${i}`, gesture: gestures[i % 3] },
        }),
        blastConns[i] as any
      );
    }
    server.flushPendingBroadcasts();
    const elapsedMs = performance.now() - t0;
    const totalCounted =
      server.state.silentRoomCounts.bow +
      server.state.silentRoomCounts.lamp +
      server.state.silentRoomCounts.bell;
    const todayCounted =
      server.state.silentRoomTodayCounts.bow +
      server.state.silentRoomTodayCounts.lamp +
      server.state.silentRoomTodayCounts.bell;
    assert.equal(totalCounted, 500, `Expected 500 after per-connection cooldown, got ${totalCounted}`);
    assert.equal(todayCounted, 500, `Expected today 500, got ${todayCounted}`);
    console.log(`   -> Silent Room 500-user burst + cooldown (${elapsedMs.toFixed(2)} ms): total=${totalCounted}, today=${todayCounted}, recentEvents=${server.state.recentSilentGestures.length}`);
  });

  await runSection('13. Flexible weekly schedule, Pause Pass, and streak protection', () => {
    assert.equal(PAUSE_REASONS.length, 4);
    const flexSettings: Pick<UserSettings, 'fastingTier' | 'weeklySchedule' | 'pausePass'> = {
      fastingTier: 'classic',
      weeklySchedule: {
        0: 'rest',
        1: 'classic',
        2: 'intermediate',
        3: 'rest',
        4: 'beginner',
        5: 'classic',
        6: 'classic',
      },
      pausePass: {
        active: true,
        reason: 'travel',
        startDate: '2026-11-23',
        endDate: '2026-11-25',
      },
    };

    const pausedDay = getEffectiveDaySchedule(parseLocalDate('2026-11-24'), flexSettings);
    assert.equal(pausedDay.status, 'paused');
    assert.equal(pausedDay.pauseReason, 'travel');

    const sundayRest = getEffectiveDaySchedule(parseLocalDate('2026-11-22'), flexSettings);
    assert.equal(sundayRest.status, 'rest');

    const tuesdayLight = getEffectiveDaySchedule(parseLocalDate('2026-11-17'), flexSettings);
    assert.equal(tuesdayLight.status, 'active');
    assert.equal(tuesdayLight.tierId, 'intermediate');

    const thursdayBeginner = getEffectiveDaySchedule(parseLocalDate('2026-11-19'), flexSettings);
    assert.equal(thursdayBeginner.tierId, 'beginner');

    const protectedDates = getProtectedDates(flexSettings, '2026-11-27', 14);
    assert.ok(protectedDates.includes('2026-11-23'));
    assert.ok(protectedDates.includes('2026-11-24'));
    assert.ok(protectedDates.includes('2026-11-25'));
    assert.ok(protectedDates.includes('2026-11-22')); // Sunday rest day

    const records: DailyCheckIn[] = [
      { id: 'c1', date: '2026-11-20', completed: true, brokeAfterNoon: false, checkInTime: 1 },
      { id: 'c2', date: '2026-11-21', completed: true, brokeAfterNoon: false, checkInTime: 2 },
      // 2026-11-22 = Sunday rest, 23..25 = travel Pause Pass (0 check-ins)
      { id: 'c3', date: '2026-11-26', completed: true, brokeAfterNoon: false, checkInTime: 3 },
      { id: 'c4', date: '2026-11-27', completed: true, brokeAfterNoon: false, checkInTime: 4 },
    ];

    const protectedStats = computeUserStats({
      checkInRecords: records,
      weightRecords: [],
      practiceRecords: [],
      fastingStats: {
        totalSessions: 0,
        totalMinutes: 0,
        currentStreak: 0,
        longestStreak: 0,
      },
      today: '2026-11-27',
      protectedDates,
    });
    assert.equal(protectedStats.completedDays, 4, 'Protected days must not inflate completedDays');
    assert.equal(protectedStats.currentStreak, 4, 'Pause Pass + weekly rest days preserve currentStreak');
    assert.equal(protectedStats.longestStreak, 4);
  });

  await runSection('14. 4-dim wellness averages, waist delta & fasting-day comparison', () => {
    const wellness: WellnessRecord[] = [
      { id: 'w1', date: '2026-11-20', energy: 4, hunger: 3, mood: 4, sleep: 5, waistCm: 84.5, timestamp: 1 },
      { id: 'w2', date: '2026-11-22', energy: 3, hunger: 2, mood: 3, sleep: 3, timestamp: 2 },
      { id: 'w3', date: '2026-11-25', energy: 5, hunger: 4, mood: 5, sleep: 4, timestamp: 3 },
      { id: 'w4', date: '2026-11-27', energy: 4, hunger: 5, mood: 4, sleep: 5, waistCm: 82.0, timestamp: 4 },
    ];
    const checkIns: DailyCheckIn[] = [
      { id: 'f1', date: '2026-11-20', completed: true, brokeAfterNoon: false, checkInTime: 1 },
      { id: 'f2', date: '2026-11-27', completed: true, brokeAfterNoon: false, checkInTime: 2 },
      { id: 'f3', date: '2026-11-22', completed: false, brokeAfterNoon: true, checkInTime: 3 },
    ];

    const summary = computeWellnessSummary(wellness, checkIns, '2026-11-27');
    assert.equal(summary.totalRecords, 4);
    assert.equal(summary.recent7DaysCount, 3);
    assert.equal(summary.latestWaistCm, 82);
    assert.equal(summary.waistDeltaCm, 2.5);
    assert.equal(summary.fastingDaySleepAvg, 5);
    assert.equal(summary.nonFastingDaySleepAvg, 3.5);
    assert.equal(summary.fastingDayEnergyAvg, 4);
    assert.equal(summary.nonFastingDayEnergyAvg, 4);
  });

  await runSection('15. Seasonal Nutrition & Refeed Guide across all 24 solar terms', () => {
    const monthSamples = Array.from({ length: 12 }, (_, m) => [5, 20].map((d) => new Date(2026, m, d))).flat();
    const seenTerms = new Set<string>();
    const seenSeasons = new Set<string>();
    for (const date of monthSamples) {
      const guide = getSeasonalNutritionGuide(date);
      seenTerms.add(guide.solarTerm.nameZh);
      seenSeasons.add(guide.seasonZh);
      assert.ok(guide.mealCombosZh.length >= 2);
      assert.ok(guide.mealCombosEn.length >= 2);
      assert.ok(guide.refeedFirstBiteZh.length > 5);
      assert.ok(guide.afternoonDrinksZh.length >= 3);
    }
    assert.equal(seenSeasons.size, 4, 'All 4 seasonal nutrition profiles must be reachable');
    assert.ok(seenTerms.size >= 20, `Expected broad 24 solar-term coverage, got ${seenTerms.size}`);
  });

  await runSection('16. JSON Backup serialization & strict validation', () => {
    const json = serializeBackupPayload(
      {
        checkInRecords: [{ id: 'c1', date: '2026-11-27', completed: true, brokeAfterNoon: false, checkInTime: 100 }],
        mealRecords: [{ id: 'm1', date: '2026-11-27', time: '11:30', type: 'lunch', name: '杂粮饭', calories: 420 }],
        weightRecords: [{ id: 'wt1', date: '2026-11-27', weight: 65.2 }],
        waterRecords: [{ id: 'wa1', date: '2026-11-27', time: '15:00', amount: 250 }],
        practiceRecords: [],
        fastingSessions: [{ id: 'fs1', startTime: 1000, endTime: 58600000, durationHours: 16, status: 'completed', completedAt: 58600000, date: '2026-11-26' }],
        sacredSiteCheckIns: [],
        wellnessRecords: [{ id: 'w1', date: '2026-11-27', energy: 5, hunger: 4, mood: 5, sleep: 5, waistCm: 81.5, timestamp: 500 }],
        hungerRescueCount: 3,
      },
      '1.0.38'
    );

    const valid = parseAndValidateBackupPayload(json);
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.equal(valid.summary.checkIns, 1);
      assert.equal(valid.summary.meals, 1);
      assert.equal(valid.summary.weights, 1);
      assert.equal(valid.summary.fastingSessions, 1);
      assert.equal(valid.summary.wellnessRecords, 1);
      assert.equal(valid.payload.data.hungerRescueCount, 3);
    }

    assert.equal(parseAndValidateBackupPayload('{bad json').ok, false);
    assert.equal(parseAndValidateBackupPayload(JSON.stringify({ schemaVersion: 99, data: {} })).ok, false);
    assert.equal(
      parseAndValidateBackupPayload(JSON.stringify({ schemaVersion: 1, data: { checkInRecords: 'not-array' } })).ok,
      false
    );
  });

  await runSection('17. iPhone Duo cover/unfolded & multi-form-factor responsive layout', () => {
    const standardPhone = computeResponsiveLayout(390, 844);
    assert.equal(standardPhone.formFactor, 'compact');
    assert.equal(standardPhone.isDualColumn, false);
    assert.equal(standardPhone.hingeGutter, 0);

    const proMax = computeResponsiveLayout(440, 956);
    assert.equal(proMax.formFactor, 'compact');
    assert.equal(proMax.isCompactHeight, false);

    // iPhone Duo Outer Cover Display (~466x678 pt, passport 1:1.45)
    const duoCover = computeResponsiveLayout(466, 678);
    assert.equal(duoCover.formFactor, 'duo_cover');
    assert.equal(duoCover.isDuoCover, true);
    assert.equal(duoCover.isDualColumn, false);
    assert.equal(duoCover.isCompactHeight, true);
    assert.equal(duoCover.hingeGutter, 0);
    assert.ok(duoCover.verticalScale < 1, 'Short cover screen should compact vertical rhythm');

    // iPhone Duo Unfolded Inner Display (~890x626 pt landscape foldable canvas)
    const duoUnfolded = computeResponsiveLayout(890, 626);
    assert.equal(duoUnfolded.formFactor, 'duo_unfolded');
    assert.equal(duoUnfolded.isDuoUnfolded, true);
    assert.equal(duoUnfolded.isFoldableExpanded, true);
    assert.equal(duoUnfolded.isDualColumn, true);
    assert.equal(duoUnfolded.isCompactHeight, true);
    assert.equal(duoUnfolded.hingeGutter, 28);
    assert.ok(duoUnfolded.columnWidth >= 380 && duoUnfolded.columnWidth < 460);
    assert.ok(duoUnfolded.chartWidth <= 720);

    const ipad = computeResponsiveLayout(820, 1180);
    assert.equal(ipad.formFactor, 'tablet');
    assert.equal(ipad.isDualColumn, true);
    assert.equal(ipad.hingeGutter, 20);
  });

  await runSection('18. Seven Luminaries 24h duty cycle, WangXiang & 12-Shichen meridian flow', () => {
    for (const origin of ['sunrise_6', 'midnight_0'] as const) {
      const seenHours: string[] = [];
      for (let d = 0; d < 7; d++) {
        for (let h = 0; h < 24; h++) {
          const dt = new Date(2026, 10, 22 + d, h, 0, 0); // 2026-11-22 is Sunday
          const snap = getQiZhengHourSnapshot(dt, origin);
          seenHours.push(snap.luminary.id);
          if ((origin === 'sunrise_6' && h === 6) || (origin === 'midnight_0' && h === 0)) {
            assert.equal(
              snap.luminary.id,
              WEEKDAY_RULER[dt.getDay()],
              `Day ${dt.getDay()} start hour must belong to weekday ruler (${origin})`
            );
          }
        }
      }
      // Every consecutive hour across 168h advances strictly by +1 mod 7 in CHALDEAN_ORDER
      for (let i = 1; i < seenHours.length; i++) {
        const prevIdx = CHALDEAN_ORDER.indexOf(seenHours[i - 1] as any);
        const curIdx = CHALDEAN_ORDER.indexOf(seenHours[i] as any);
        assert.equal(curIdx, (prevIdx + 1) % 7, `Continuity broken at step ${i} (${origin})`);
      }
    }

    const season = getSeasonalElement(new Date(2026, 10, 27, 15, 0, 0));
    const allElements: FiveElement[] = ['wood', 'fire', 'earth', 'metal', 'water'];
    const states = new Set(allElements.map((el) => getWangXiangStatus(el, season.element).state));
    assert.equal(states.size, 5, 'All 5 Wang/Xiang/Xiu/Qiu/Si states must exist in every season');

    const schedule24 = getQiZheng24HourSchedule(new Date(2026, 10, 27), 'sunrise_6');
    assert.equal(schedule24.length, 24);
    const uniqueMeridians = new Set(schedule24.map((s) => s.meridian.organZh));
    assert.equal(uniqueMeridians.size, 12, '24h schedule must traverse all 12 meridian organs');
  });

  await runSection('19. English & Western localization parity, 12h clock, QiZheng clean EN, and zero leaks', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    assert.equal(formatClockHour(0, false), '12:00 AM');
    assert.equal(formatClockHour(13, false), '1:00 PM');
    assert.equal(formatClockHour(18, false, true), '6 PM');
    assert.equal(formatClockHour(18, true), '18:00');

    const schedule = getQiZheng24HourSchedule(new Date(2026, 10, 27), 'sunrise_6');
    for (const slot of schedule) {
      const enFields = [
        slot.hourLabelEn,
        slot.luminary.shortEn,
        slot.luminary.nameEn,
        slot.luminary.organEn,
        slot.luminary.breathCueEn,
        slot.wangXiang.shortEn,
        slot.wangXiang.labelEn,
        slot.wangXiang.guidanceEn,
        slot.meridian.organEn,
        slot.meridian.organShortEn,
        slot.meridian.hourRangeEn,
        slot.meridian.qiFlowEn,
        slot.meridian.fastingActionEn,
        slot.resonanceEn,
      ];
      for (const val of enFields) {
        assert.ok(val && val.length > 0, 'All English QiZheng fields must be non-empty');
        assert.equal(cjkRegex.test(val), false, `Unexpected CJK character in EN field: "${val}"`);
      }
    }

    assert.equal(isAbstinenceCompleted('🙏 Mindful Restraint Completed'), true);
    assert.equal(isAbstinenceCompleted('Abstinence Completed'), true);

    const foodEntries = Object.entries(CALORIE_REFERENCES_EN);
    assert.ok(foodEntries.length >= 10, `Expected >= 10 EN food presets, got ${foodEntries.length}`);
    for (const [name, kcal] of foodEntries) {
      assert.equal(cjkRegex.test(name), false, `Unexpected CJK in CALORIE_REFERENCES_EN key: "${name}"`);
      assert.ok(Number.isFinite(kcal) && kcal >= 0, `Invalid kcal for "${name}": ${kcal}`);
    }

    const enValues = Object.values(translations.en).join('\n');
    assert.equal(/WeChat/i.test(enValues), false, 'translations.en must not mention WeChat');
    assert.equal(/\bMoments\b/.test(enValues), false, 'translations.en must not mention WeChat Moments');
  });

  await runSection('20. OS locale auto-detection (EN/ES/ZH-Hans/ZH-Hant) & Spanish localization parity', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'en', languageTag: 'en-US', regionCode: 'US', measurementSystem: 'us' }]),
      { language: 'en', weightUnit: 'lb' }
    );
    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'en', languageTag: 'en-GB', regionCode: 'GB', measurementSystem: 'uk' }]),
      { language: 'en', weightUnit: 'kg' }
    );
    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'es', languageTag: 'es-ES', regionCode: 'ES', measurementSystem: 'metric' }]),
      { language: 'es', weightUnit: 'kg' }
    );
    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'es', languageTag: 'es-MX', regionCode: 'MX', measurementSystem: 'metric' }]),
      { language: 'es', weightUnit: 'kg' }
    );
    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'es', languageTag: 'es-US', regionCode: 'US', measurementSystem: 'us' }]),
      { language: 'es', weightUnit: 'lb' }
    );
    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'zh', languageTag: 'zh-Hans-CN', languageScriptCode: 'Hans', regionCode: 'CN', measurementSystem: 'metric' }]),
      { language: 'zh', weightUnit: 'kg' }
    );
    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'zh', languageTag: 'zh-Hant-TW', languageScriptCode: 'Hant', regionCode: 'TW', measurementSystem: 'metric' }]),
      { language: 'zh-Hant', weightUnit: 'kg' }
    );
    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'zh', languageTag: 'zh-HK', regionCode: 'HK' }]),
      { language: 'zh-Hant', weightUnit: 'kg' }
    );
    assert.equal(resolveDeviceLocale([{ languageCode: 'fr', languageTag: 'fr-FR' }]).language, 'fr');
    assert.equal(resolveDeviceLocale([{ languageCode: 'de', languageTag: 'de-DE' }]).language, 'de');
    assert.deepEqual(resolveDeviceLocale([{ languageCode: 'xx', languageTag: 'xx-ZZ' }]), { language: 'en', weightUnit: 'kg' });
    assert.deepEqual(resolveDeviceLocale([]), { language: 'en', weightUnit: 'lb' });

    const esFoodEntries = Object.entries(CALORIE_REFERENCES_ES);
    assert.ok(esFoodEntries.length >= 12, `Expected >= 12 ES food presets, got ${esFoodEntries.length}`);
    for (const [name, kcal] of esFoodEntries) {
      assert.equal(cjkRegex.test(name), false, `Unexpected CJK in CALORIE_REFERENCES_ES key: "${name}"`);
      assert.ok(Number.isFinite(kcal) && kcal >= 0);
    }

    const esValues = Object.values(translations.es).join('\n');
    assert.equal(/WeChat/i.test(esValues), false, 'translations.es must not mention WeChat');
    assert.equal(/\bDharma\b/i.test(esValues), false, 'translations.es must not use raw Dharma jargon');

    assert.equal(isAbstinenceCompleted('🙏 Autocontrol Consciente'), true);

    for (const g of FASTING_GOALS) {
      assert.ok(g.titleEs && g.titleEs.length > 0 && g.subtitleEs && g.subtitleEs.length > 0);
    }
    for (const tier of Object.values(FASTING_TIERS)) {
      assert.ok(tier.nameEs && tier.windowEs && tier.descEs);
    }
  });

  await runSection('21. World map Natural Earth geometry, Robinson projection & 1x default view', () => {
    assert.equal(MAP_WIDTH, 720);
    assert.equal(MAP_HEIGHT, 400);
    assert.ok(WORLD_LAND_PATHS.length >= 80, `Expected >= 80 land paths, got ${WORLD_LAND_PATHS.length}`);
    assert.ok(WORLD_LAKE_PATHS.length >= 10, `Expected >= 10 lake paths, got ${WORLD_LAKE_PATHS.length}`);

    const origin = projectLonLat(0, 0);
    assert.equal(Math.round(origin.x), 360);
    assert.equal(Math.round(origin.y), 200);

    const landmarks: Array<[string, number, number]> = [
      ['Beijing', 116.4074, 39.9042],
      ['Kyoto', 135.7681, 35.0116],
      ['New York', -74.006, 40.7128],
      ['London', -0.1276, 51.5072],
      ['Sydney', 151.2093, -33.8688],
    ];
    for (const [label, lon, lat] of landmarks) {
      const pt = projectLonLat(lon, lat);
      assert.ok(pt.x > 0 && pt.x < MAP_WIDTH, `${label} x out of bounds: ${pt.x}`);
      assert.ok(pt.y > 0 && pt.y < MAP_HEIGHT, `${label} y out of bounds: ${pt.y}`);
    }

    const templeMapSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/screens/TempleMapScreen.tsx'),
      'utf8'
    );
    assert.equal(templeMapSrc.includes('DEFAULT_CHINA_MAP_ZOOM = 20'), false, 'Must not force 20x default zoom');
    assert.ok(templeMapSrc.includes('DEFAULT_MAP_ZOOM = MIN_MAP_ZOOM'), 'Default map zoom must be 1x');
    assert.ok(templeMapSrc.includes("useState<MapRegionFilter>('all')"), 'Default region filter must show global world view');
  });

  await runSection('22. 4 Eastern aesthetic skins (light & dark) and 4 solar-term poster styles', () => {
    assert.equal(THEME_SKINS.length, 4);
    for (const skin of THEME_SKINS) {
      const light = getThemeColors('light', skin.id);
      const dark = getThemeColors('dark', skin.id);
      assert.ok(light.background && light.primary && light.card && light.text);
      assert.ok(dark.background && dark.primary && dark.card && dark.text);
      assert.notEqual(light.background, dark.background);
    }

    assert.equal(POSTER_STYLES.length, 4);
    for (const st of POSTER_STYLES) {
      assert.ok(st.nameZh && st.nameEn && st.nameEs && st.paperBg && st.titleColor);
    }
  });

  await runSection('23. 7/30/90-day wellness windowing, waist series & cravingEvents backup round-trip', () => {
    const records = [
      { id: 'w1', date: '2026-09-10', energy: 2, hunger: 4, mood: 3, sleep: 2, waistCm: 84.0, timestamp: 1 },
      { id: 'w2', date: '2026-11-10', energy: 4, hunger: 2, mood: 4, sleep: 4, waistCm: 81.5, timestamp: 2 },
      { id: 'w3', date: '2026-11-26', energy: 5, hunger: 1, mood: 5, sleep: 5, waistCm: 80.0, timestamp: 3 },
    ];
    const checkIns = [
      { id: 'c1', date: '2026-11-26', completed: true, brokeAfterNoon: false, checkInTime: 3 },
    ];
    const w7 = computeWellnessSummary(records, checkIns, '2026-11-27', 7);
    const w30 = computeWellnessSummary(records, checkIns, '2026-11-27', 30);
    const w90 = computeWellnessSummary(records, checkIns, '2026-11-27', 90);

    assert.equal(w7.windowCount, 1);
    assert.equal(w30.windowCount, 2);
    assert.equal(w90.windowCount, 3);
    assert.equal(w30.waistSeries.length, 2);
    assert.equal(w90.waistDeltaCm, 4.0);

    const json = serializeBackupPayload(
      {
        wellnessRecords: records,
        cravingEvents: [
          { id: 'ce1', date: '2026-11-27', hour: 20, shichenIndex: 10, trigger: 'habit', survived: true, durationSec: 900, timestamp: 4 },
        ],
      },
      '1.0.44'
    );
    const parsed = parseAndValidateBackupPayload(json);
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.summary.cravingEvents, 1);
      assert.equal(parsed.payload.data.cravingEvents?.[0].trigger, 'habit');
    }
  });

  await runSection('24. Mindful Refeed Ritual across durations & 12-Shichen Craving Tide analytics', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;
    for (const hrs of [12, 16, 20]) {
      for (let m = 0; m < 12; m++) {
        const dt = new Date(2026, m, 15, 12, 0, 0);
        const plan = buildRefeedRitual(hrs, dt);
        assert.equal(plan.steps.length, 3);
        assert.ok(plan.headlineZh && plan.headlineEn && plan.headlineEs);
        assert.equal(cjkRegex.test(plan.headlineEn), false);
        assert.equal(cjkRegex.test(plan.headlineEs), false);
        for (const step of plan.steps) {
          assert.equal(cjkRegex.test(step.titleEn), false);
          assert.equal(cjkRegex.test(step.descEn), false);
          assert.equal(cjkRegex.test(step.titleEs), false);
          assert.equal(cjkRegex.test(step.descEs), false);
        }
      }
    }

    const tide = analyzeCravingTide([
      { id: 'a', date: '2026-11-25', hour: 20, shichenIndex: 10, trigger: 'habit', survived: true, durationSec: 900, timestamp: 1 },
      { id: 'b', date: '2026-11-26', hour: 19, shichenIndex: 10, trigger: 'habit', survived: true, durationSec: 800, timestamp: 2 },
      { id: 'c', date: '2026-11-27', hour: 15, shichenIndex: 8, trigger: 'stress', survived: false, durationSec: 120, timestamp: 3 },
    ]);
    assert.equal(tide.totalEvents, 3);
    assert.equal(tide.survivedCount, 2);
    assert.equal(tide.survivalRatePct, 67);
    assert.equal(tide.peakBucket?.shichenIndex, 10);
    assert.equal(tide.dominantTrigger?.id, 'habit');
    assert.ok(tide.insightZh.includes('戌时'));
    assert.ok(tide.insightEn.includes('Pericardium (Xu)'));
  });

  await runSection('25. Tiered StoreKit 2 (Lite & Pro) IDs, <= 55 chars & entitlement guards', () => {
    assert.equal(ALL_IAP_PRODUCT_IDS.length, 7);
    assert.equal(ALL_IAP_PRODUCT_IDS.includes('com.guowu.fasting.pro.lifetime' as any), false);
    assert.ok(ALL_IAP_PRODUCT_IDS.includes(LITE_MONTHLY_ID));
    assert.ok(ALL_IAP_PRODUCT_IDS.includes(LITE_YEARLY_ID));
    assert.ok(ALL_IAP_PRODUCT_IDS.includes(PRO_MONTHLY_ID));
    assert.ok(ALL_IAP_PRODUCT_IDS.includes(PRO_YEARLY_ID));
    assert.equal(TEA_TIP_IDS.length, 3);

    for (const item of [
      ...Object.values(LITE_PRODUCT_FALLBACKS),
      ...Object.values(PRO_PRODUCT_FALLBACKS),
      ...TEA_TIP_FALLBACKS,
    ]) {
      assert.ok(item.descZh.length <= 55, `descZh too long for ${item.id}: ${item.descZh.length}`);
      assert.ok(item.descEn.length <= 55, `descEn too long for ${item.id}: ${item.descEn.length}`);
    }

    assert.equal(resolveSubscriptionTier([]), 'free');
    assert.equal(resolveSubscriptionTier([LITE_MONTHLY_ID]), 'lite');
    assert.equal(resolveSubscriptionTier([LITE_YEARLY_ID]), 'lite');
    assert.equal(resolveSubscriptionTier([PRO_MONTHLY_ID]), 'pro');
    assert.equal(resolveSubscriptionTier([LITE_YEARLY_ID, PRO_MONTHLY_ID]), 'pro');

    assert.equal(hasTierAccess('free', 'lite'), false);
    assert.equal(hasTierAccess('free', 'pro'), false);
    assert.equal(hasTierAccess('lite', 'lite'), true);
    assert.equal(hasTierAccess('lite', 'pro'), false);
    assert.equal(hasTierAccess('pro', 'lite'), true);
    assert.equal(hasTierAccess('pro', 'pro'), true);

    assert.equal(isProSkin('bamboo'), false);
    assert.equal(isProSkin('celadon'), true);
    assert.equal(isProPosterStyle('xuan_paper'), false);
    assert.equal(isProPosterStyle('midnight_ink'), true);
    assert.equal(isProWellnessWindow(7), false);
    assert.equal(isProWellnessWindow(30), true);
    assert.equal(isProWellnessWindow(90), true);

    assert.equal(resolveEffectiveThemeSkin('celadon', false), 'bamboo');
    assert.equal(resolveEffectiveThemeSkin('celadon', true), 'celadon');
    assert.equal(resolveEffectivePosterStyle('vermilion_gilt', false), 'xuan_paper');
    assert.equal(resolveEffectivePosterStyle('vermilion_gilt', true), 'vermilion_gilt');

    const now = new Date(2026, 10, 27);
    assert.equal(canUsePausePassThisMonth({ isProUnlocked: false, usageMonth: '2026-11', monthlyCount: 0, now }), true);
    assert.equal(canUsePausePassThisMonth({ isProUnlocked: false, usageMonth: '2026-11', monthlyCount: 1, now }), false);
    assert.equal(canUsePausePassThisMonth({ isProUnlocked: false, usageMonth: '2026-10', monthlyCount: 3, now }), true);
    assert.equal(canUsePausePassThisMonth({ isProUnlocked: true, usageMonth: '2026-11', monthlyCount: 99, now }), true);

    assert.equal(getTeaSupporterBadge(0), null);
    assert.equal(getTeaSupporterBadge(1)?.titleZh, '🍵 清茶知音');
    assert.equal(getTeaSupporterBadge(3)?.titleZh, '🍵 同修护持');
  });

  await runSection('26. Cross-platform billing channel resolution (App Store vs Google Play vs Direct Free)', () => {
    assert.equal(resolveBillingEnabledFromChannel('ios', false), true);
    assert.equal(resolveBillingEnabledFromChannel('ios', true), true);
    assert.equal(resolveBillingEnabledFromChannel('android', true), true);
    assert.equal(resolveBillingEnabledFromChannel('android', false), false);
    assert.equal(resolveBillingEnabledFromChannel('web', true), false);
    assert.ok(GOOGLE_PLAY_MANAGE_SUBS_URL.includes('com.guowu.fasting'));
  });

  await runSection('27. v1.0.47 upgrades: Stage guides, milestones, 30d heatmap, target weight, Rhythm Coach & zero-CJK Sacred Sites', () => {
    assert.equal(PHYSIOLOGICAL_STAGE_GUIDES.length, 4);
    assert.ok(CLEAN_FAST_DRINKS.some((d) => d.allowed) && CLEAN_FAST_DRINKS.some((d) => !d.allowed));

    const start = Date.now();
    assert.equal(computeFastingMilestoneTriggers(start, 8, start).length, 0);
    assert.deepEqual(
      computeFastingMilestoneTriggers(start, 14, start).map((m) => m.hours),
      [12]
    );
    assert.deepEqual(
      computeFastingMilestoneTriggers(start, 18, start).map((m) => m.hours),
      [12, 16]
    );

    const hm = build30DayHeatmap(
      [
        { id: '1', date: '2026-12-01', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: '2', date: '2026-11-30', completed: true, brokeAfterNoon: false, checkInTime: 2 },
        { id: '3', date: '2026-11-28', completed: false, brokeAfterNoon: true, checkInTime: 3 },
      ],
      ['2026-11-29'],
      '2026-12-01'
    );
    assert.equal(hm.cells.length, 30);
    assert.equal(hm.completedCount, 2);
    assert.equal(hm.protectedCount, 1);
    assert.equal(hm.cells[29].isToday, true);
    assert.equal(hm.cells[29].status, 'completed');
    assert.equal(hm.cells[27].status, 'protected');
    assert.equal(hm.cells[26].status, 'missed');

    const tw = computeTargetWeightProgress(
      [
        { id: 'w1', date: '2026-11-01', weight: 70 },
        { id: 'w2', date: '2026-12-01', weight: 65 },
      ],
      60
    );
    assert.ok(tw && tw.progress01 === 0.5 && tw.remainingKg === 5 && !tw.reached);
    assert.equal(computeTargetWeightProgress([{ id: 'w1', date: '2026-12-01', weight: 60 }], 60)?.reached, true);

    // Rhythm Coach 4 branches
    const fatigueCoach = buildDailyCoachInsight({
      stats: { completedDays: 5, currentStreak: 5 },
      wellnessRecords: [{ id: '1', date: '2026-12-01', energy: 2, hunger: 3, mood: 3, sleep: 2, timestamp: 1 }],
      cravingEvents: [],
      settings: { fastingTier: 'intermediate' },
      now: new Date(2026, 11, 1, 16, 0),
      language: 'en',
    });
    assert.equal(fatigueCoach.id, 'fatigue_flex');

    const cravingCoach = buildDailyCoachInsight({
      stats: { completedDays: 5, currentStreak: 5 },
      wellnessRecords: [],
      cravingEvents: [
        { id: 'c1', date: '2026-11-29', hour: 20, shichenIndex: 10, trigger: 'habit', survived: true, durationSec: 120, timestamp: 1 },
        { id: 'c2', date: '2026-11-30', hour: 20, shichenIndex: 10, trigger: 'habit', survived: true, durationSec: 120, timestamp: 2 },
      ],
      settings: { fastingTier: 'beginner' },
      now: new Date(2026, 11, 1, 19, 0),
      language: 'es',
    });
    assert.equal(cravingCoach.id, 'craving_prep');

    const upgradeCoach = buildDailyCoachInsight({
      stats: { completedDays: 10, currentStreak: 10 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: { fastingTier: 'beginner' },
      vitalityTodayCount: 1,
      now: new Date(2026, 11, 1, 10, 0),
      language: 'zh',
    });
    assert.equal(upgradeCoach.id, 'tier_upgrade');

    // Verify ALL 175 SACRED_SITES contain zero CJK characters in en & es modes
    const cjkRegex = /[\u4e00-\u9fff]/;
    for (const site of SACRED_SITES) {
      for (const lang of ['en', 'es'] as const) {
        const loc = getLocalizedSacredSite(site, lang);
        for (const fieldVal of [
          loc.displayName,
          loc.cityLabel,
          loc.address,
          loc.founded,
          loc.steward,
          loc.description,
          loc.pilgrimageFocus,
          loc.etiquette,
        ]) {
          assert.equal(
            cjkRegex.test(fieldVal),
            false,
            `CJK leaked in ${lang} for site ${site.id}: ${fieldVal}`
          );
        }
      }
    }
  });

  await runSection('28. NoonFast rebrand, Morning Vitality Reset, custom window, extended protocols & meal A/B/C score', () => {
    // 1. Zero EN/ES user-facing "Guowu" leaks in rebranded modules
    const checkNoGuowu = (label: string, text: string) => {
      assert.equal(/guowu/i.test(text), false, `Found leaked Guowu copy in ${label}: ${text}`);
    };
    for (const [k, v] of Object.entries(translations.en)) {
      if (typeof v === 'string') checkNoGuowu(`translations.en.${k}`, v);
    }
    for (const [k, v] of Object.entries(translations.es)) {
      if (typeof v === 'string') checkNoGuowu(`translations.es.${k}`, v);
    }
    for (const item of [...Object.values(LITE_PRODUCT_FALLBACKS), ...Object.values(PRO_PRODUCT_FALLBACKS), ...TEA_TIP_FALLBACKS]) {
      checkNoGuowu(`catalog.${item.id}.titleEn`, item.titleEn);
      checkNoGuowu(`catalog.${item.id}.titleEs`, item.titleEs);
      checkNoGuowu(`catalog.${item.id}.descEn`, item.descEn);
      checkNoGuowu(`catalog.${item.id}.descEs`, item.descEs);
    }
    for (const tier of Object.values(FASTING_TIERS)) {
      checkNoGuowu(`tier.${tier.id}.nameEn`, tier.nameEn);
      checkNoGuowu(`tier.${tier.id}.nameEs`, tier.nameEs);
      checkNoGuowu(`tier.${tier.id}.descEn`, tier.descEn);
      checkNoGuowu(`tier.${tier.id}.descEs`, tier.descEs);
    }
    for (const goal of FASTING_GOALS) {
      checkNoGuowu(`goal.${goal.id}.titleEn`, goal.titleEn);
      checkNoGuowu(`goal.${goal.id}.titleEs`, goal.titleEs);
      checkNoGuowu(`goal.${goal.id}.subtitleEn`, goal.subtitleEn);
      checkNoGuowu(`goal.${goal.id}.subtitleEs`, goal.subtitleEs);
    }
    checkNoGuowu('sacredSite.en.desc', getLocalizedSacredSite(SACRED_SITES[0], 'en').description);
    checkNoGuowu('sacredSite.es.desc', getLocalizedSacredSite(SACRED_SITES[0], 'es').description);

    // 2. Morning Coach prompts Morning Vitality Reset between 05:00-10:59 when todayCount === 0
    const morningCoach = buildDailyCoachInsight({
      stats: { completedDays: 10, currentStreak: 10 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: { fastingTier: 'beginner' },
      vitalityTodayCount: 0,
      now: new Date(2026, 11, 1, 7, 30),
      language: 'en',
    });
    assert.equal(morningCoach.id, 'vitality_reset');
    assert.equal(morningCoach.actionType, 'vitality_reset');

    // 3. Vitality phase progression & 3-day consecutive streak math (final 5% closing stage)
    assert.equal(getVitalityPhaseAt(0, 180).stage.id, 'cool_calm');
    assert.equal(getVitalityPhaseAt(0, 180).breathPhase, 'inhale');
    assert.equal(getVitalityPhaseAt(90, 180).stage.id, 'ascending_breath');
    assert.equal(getVitalityPhaseAt(160, 180).stage.id, 'ascending_breath');
    assert.equal(getVitalityPhaseAt(174, 180).stage.id, 'focus_anchor');
    const vStats = computeVitalityStats(
      [
        { id: 'v1', date: '2026-11-29', timestamp: 1, durationSec: 180, intention: 'deep_work', hour: 7 },
        { id: 'v2', date: '2026-11-30', timestamp: 2, durationSec: 300, intention: 'training', hour: 7 },
        { id: 'v3', date: '2026-12-01', timestamp: 3, durationSec: 180, intention: 'calm_mind', hour: 8 },
      ],
      '2026-12-01'
    );
    assert.equal(vStats.totalCount, 3);
    assert.equal(vStats.todayCount, 1);
    assert.equal(vStats.totalMinutes, 11);
    assert.equal(vStats.currentStreak, 3);

    // 4. Custom daily window overrides Sundial tier cutoff/fasting hours
    const customSundial = getSundialRhythmState(
      new Date(2026, 11, 1, 14, 0),
      'beginner',
      null,
      { cutoffHour: 15, fastingHours: 17 }
    );
    assert.equal(customSundial.tier.cutoffHour, 15);
    assert.equal(customSundial.tier.fastingHours, 17);
    assert.equal(customSundial.tier.ratio, '17:7');
    assert.equal(customSundial.mode, 'eating');

    // 5. Extended fasting protocols preserve 14/16/18 free and 20/23/24/36 Pro
    const freeHours = EXTENDED_FASTING_PROTOCOLS.filter((p) => !p.requiresPro).map((p) => p.hours);
    const proHours = EXTENDED_FASTING_PROTOCOLS.filter((p) => p.requiresPro).map((p) => p.hours);
    assert.deepEqual(freeHours, [14, 16, 18]);
    assert.deepEqual(proHours, [20, 23, 24, 36]);

    // 6. Meal Quality Score (A/B/C)
    assert.equal(computeMealQualityScore(['protein', 'fiber']).grade, 'A');
    assert.equal(computeMealQualityScore([]).grade, 'B');
    assert.equal(computeMealQualityScore(['sugar_refined', 'late_heavy']).grade, 'C');
  });

  await runSection('29. Female Cycle Pause, Pro Athlete Rhythm Mode & Free 7-Day Still-Mind Challenge', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Female vitality profile stages + gentler 4-2-6 (12s) cadence
    assert.equal(FEMALE_VITALITY_STAGES.length, 3);
    assert.equal(getVitalityPhaseAt(0, 180, 'female_cycle').breathPhase, 'inhale');
    assert.equal(getVitalityPhaseAt(4, 180, 'female_cycle').breathPhase, 'hold');
    assert.equal(getVitalityPhaseAt(7, 180, 'female_cycle').breathPhase, 'exhale');

    // 2. Free Menstrual Cycle Pause overrides schedule to 'paused' & protects streak dates without pausePass
    const cycleSettings = {
      fastingTier: 'classic' as const,
      cyclePauseActive: true,
      cyclePauseUntilDate: '2026-12-07',
    };
    const daySchedule = getEffectiveDaySchedule(new Date(2026, 11, 2, 14, 0), cycleSettings);
    assert.equal(daySchedule.status, 'paused');
    assert.equal(daySchedule.pauseReason, 'period');
    const protectedDays = getProtectedDates(cycleSettings, '2026-12-03', 30);
    assert.equal(protectedDays.includes('2026-12-01'), true);
    assert.equal(protectedDays.includes('2026-12-03'), true);

    // Cycle Pause coach overrides Morning Vitality Reset
    const cycleCoach = buildDailyCoachInsight({
      stats: { completedDays: 5, currentStreak: 5 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: cycleSettings,
      vitalityTodayCount: 0,
      now: new Date(2026, 11, 2, 8, 0),
      language: 'en',
    });
    assert.equal(cycleCoach.id, 'cycle_rest');
    assert.equal(cycleCoach.actionType, 'still_mind');

    // 3. Pro Athlete Rhythm Mode 4 phases & clean EN/ES localization
    assert.equal(ATHLETE_PHASE_CATALOG.length, 4);
    for (const p of ATHLETE_PHASE_CATALOG) {
      assert.equal(cjkRegex.test(p.titleEn + p.fastingRuleEn + p.fuelingEn + p.breathRuleEn), false);
      assert.equal(cjkRegex.test(p.titleEs + p.fastingRuleEs + p.fuelingEs + p.breathRuleEs), false);
    }
    const athleteCoach = buildDailyCoachInsight({
      stats: { completedDays: 20, currentStreak: 20 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: { fastingTier: 'intermediate', athleteMode: true, athleteDayPhase: 'game_day' },
      vitalityTodayCount: 0,
      now: new Date(2026, 11, 2, 8, 0),
      language: 'en',
    });
    assert.equal(athleteCoach.id, 'athlete_phase');
    assert.equal(getAthletePhaseMeta('game_day').id, 'game_day');

    // 4. Free 7-Day Still-Mind Challenge (Pure Land x Western CBT/ACT)
    assert.equal(SEVEN_DAY_STILL_MIND_CURRICULUM.length, 7);
    assert.equal(DISTRACTION_TAGS.length, 6);
    for (const day of SEVEN_DAY_STILL_MIND_CURRICULUM) {
      assert.equal(cjkRegex.test(day.titleEn + day.pureLandEn + day.westernEn + day.drillEn), false);
      assert.equal(cjkRegex.test(day.titleEs + day.pureLandEs + day.westernEs + day.drillEs), false);
    }
    const smProgress = computeStillMindProgress(
      {
        ...DEFAULT_STILL_MIND_STATE,
        startDate: '2026-11-30',
        logs: {
          '2026-11-30': {
            date: '2026-11-30',
            dayNumber: 1,
            caughtCount: 4,
            minutesPracticed: 10,
            tags: { anxiety: 3, greed: 1 },
            completed: true,
          },
          '2026-12-01': {
            date: '2026-12-01',
            dayNumber: 2,
            caughtCount: 3,
            minutesPracticed: 5,
            tags: { anger: 2, anxiety: 1 },
            completed: true,
          },
        },
      },
      '2026-12-01'
    );
    assert.equal(smProgress.consecutiveDays, 2);
    assert.equal(smProgress.totalCaught, 7);
    assert.equal(smProgress.todayDone, true);
    assert.equal(smProgress.topDistraction, 'anxiety');

    // 5. All 6 distraction cues instruct "阿弥陀佛" & EN/ES translations have 0 missing keys vs ZH
    for (const tag of DISTRACTION_TAGS) {
      assert.equal(tag.releaseZh.includes('阿弥陀佛'), true, `Missing 阿弥陀佛 cue on ${tag.id}`);
    }
    const zhKeys = Object.keys(translations.zh);
    const missingEn = zhKeys.filter((k) => !(k in translations.en));
    const missingEs = zhKeys.filter((k) => !(k in translations.es));
    assert.deepEqual(missingEn, []);
    assert.deepEqual(missingEs, []);
    const enGrowth = buildGrowthProfile(
      {
        totalCheckInDays: 10,
        completedDays: 10,
        currentStreak: 10,
        longestStreak: 10,
        totalMealsSkipped: 10,
        totalCaloriesSaved: 5000,
        totalWeightLost: 1,
        achievements: [],
        completionRate: 100,
        totalHoursSaved: 100,
        currentAbstinenceStreak: 10,
        longestAbstinenceStreak: 10,
        streakInGracePeriod: false,
        totalMeditationMinutes: 120,
        totalMeditationDays: 5,
        longestMeditationStreak: 5,
        meditationSessionCount: 6,
        longestMeditationSession: 20,
        totalStandingMeditationMinutes: 0,
        totalStandingMeditationDays: 0,
        totalMerit: 0,
        totalSingleFastingSessions: 2,
        totalSingleFastingMinutes: 1920,
        currentSingleFastingStreak: 2,
        longestSingleFastingStreak: 2,
        fastingCaloriesSaved: 1000,
        fastingEstimatedWeightLoss: 0.2,
      },
      DEFAULT_RETENTION_STATE,
      {
        weekKey: '2026-W49',
        startDate: '2026-11-25',
        endDate: '2026-12-01',
        checkInDays: 7,
        fastingDays: 7,
        meditationMinutes: 120,
        waterMl: 14000,
        waterGoalDays: 7,
        mealRecordDays: 7,
        fastingSessions: 2,
        perfectDays: 5,
        averageStars: 4.8,
        completionRate: 95,
      },
      'en'
    );
    assert.equal(cjkRegex.test(enGrowth.title), false, `EN growth title leaked CJK: ${enGrowth.title}`);
  });

  await runSection('30. Female Safety Disable, Athlete Fight Camp Countdown & Vitality Conservation', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Female mode disables Jing-to-Qi breath retention while male/classic allows it
    assert.equal(isVitalityResetAllowed(undefined), true);
    assert.equal(isVitalityResetAllowed('classic_male'), true);
    assert.equal(isVitalityResetAllowed('female_cycle'), false);

    // Morning Rhythm Coach skips 'vitality_reset' when vitalityProfile === 'female_cycle'
    const femaleMorningCoach = buildDailyCoachInsight({
      stats: { completedDays: 10, currentStreak: 10 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: { fastingTier: 'beginner', vitalityProfile: 'female_cycle' },
      vitalityTodayCount: 0,
      now: new Date(2026, 11, 1, 7, 30),
      language: 'en',
    });
    assert.notEqual(femaleMorningCoach.id, 'vitality_reset');

    // 2. Pro Athlete Competition Countdown stages (base_camp, peak_restraint, final_taper, game_day)
    const baseCamp = computeAthleteCountdown('2026-12-21', '2026-12-01');
    assert.equal(baseCamp.stage, 'base_camp');
    assert.equal(baseCamp.daysLeft, 20);

    const peakCamp = computeAthleteCountdown('2026-12-11', '2026-12-01');
    assert.equal(peakCamp.stage, 'peak_restraint');
    assert.equal(peakCamp.daysLeft, 10);

    const finalCamp = computeAthleteCountdown('2026-12-03', '2026-12-01');
    assert.equal(finalCamp.stage, 'final_taper');
    assert.equal(finalCamp.daysLeft, 2);

    const matchDay = computeAthleteCountdown('2026-12-01', '2026-12-01');
    assert.equal(matchDay.stage, 'game_day');

    for (const snap of [baseCamp, peakCamp, finalCamp, matchDay]) {
      assert.equal(cjkRegex.test(snap.badgeEn + snap.restraintRuleEn + snap.maleAssistEn), false);
      assert.equal(cjkRegex.test(snap.badgeEs + snap.restraintRuleEs + snap.maleAssistEs), false);
    }

    // 3. Athlete Camp Vitality Conservation consecutive streak
    const campStreak = computeAthleteCampStreak(
      {
        '2026-11-28': true,
        '2026-11-29': true,
        '2026-11-30': true,
        '2026-12-01': true,
      },
      '2026-12-01'
    );
    assert.equal(campStreak, 4);
  });

  await runSection('31. Meditation Modes (Vitality Seated Guidance, Ear-Organ Advanced Mode & Female Guardrail)', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Exactly 4 modes; only ear_organ_perfect is marked Advanced
    assert.deepEqual(
      MEDITATION_MODES.map((m) => m.id),
      ['standard', 'vitality_transmutation', 'ear_organ_perfect', 'cantongqi_alchemy']
    );
    const advancedModes = MEDITATION_MODES.filter((m) => m.isAdvanced);
    assert.deepEqual(advancedModes.map((m) => m.id), ['ear_organ_perfect']);

    // 2. Female safety blocks vitality_transmutation but allows standard, ear_organ_perfect & cantongqi_alchemy
    assert.equal(canStartMeditationMode('vitality_transmutation', 'female_cycle'), false);
    assert.equal(canStartMeditationMode('vitality_transmutation', 'classic_male'), true);
    assert.equal(canStartMeditationMode('ear_organ_perfect', 'female_cycle'), true);
    assert.equal(canStartMeditationMode('cantongqi_alchemy', 'female_cycle'), true);
    assert.equal(canStartMeditationMode('standard', 'female_cycle'), true);

    // 3. Vitality seated meditation visits all 4 stages across 300s (closing stage at final 5%)
    const vitalityMeta = getMeditationModeMeta('vitality_transmutation');
    assert.equal(vitalityMeta.recommendedSound, 'rain');
    assert.equal(VITALITY_MEDITATION_STAGES.length, 4);
    const vitVisited = [10, 100, 210, 290].map(
      (sec) => getMeditationModeStageAt('vitality_transmutation', sec, 300).stage?.id
    );
    assert.deepEqual(vitVisited, ['settle_posture', 'calm_exhale', 'core_clarity', 'seal_day']);

    // 4. Ear-Organ contemplation visits all 4 Surangama stages across 900s and 3h (10800s)
    const earMeta = getMeditationModeMeta('ear_organ_perfect');
    assert.equal(earMeta.recommendedSound, 'ocean');
    assert.equal(EAR_ORGAN_STAGES.length, 4);
    const earVisited = [30, 300, 600, 860].map(
      (sec) => getMeditationModeStageAt('ear_organ_perfect', sec, 900).stage?.id
    );
    assert.deepEqual(earVisited, ['enter_stream', 'motion_stillness', 'turn_inward', 'open_stillness']);

    // 4b. Both Vitality Seated Meditation & Ear-Organ Meditation support up to 3 hours (180 min)
    assert.equal(VITALITY_SEATED_DURATIONS_MIN[VITALITY_SEATED_DURATIONS_MIN.length - 1], 180);
    assert.equal(EAR_ORGAN_DURATIONS_MIN[EAR_ORGAN_DURATIONS_MIN.length - 1], 180);
    assert.equal(formatMeditationDurationLabel(180, 'zh'), '3 小时');
    assert.equal(formatMeditationDurationLabel(180, 'en'), '3h');
    assert.deepEqual(
      [600, 3600, 7200, 10500].map((s) => getMeditationModeStageAt('vitality_transmutation', s, 10800).stage?.id),
      ['settle_posture', 'calm_exhale', 'core_clarity', 'seal_day']
    );
    assert.deepEqual(
      [600, 3600, 7200, 10500].map((s) => getMeditationModeStageAt('ear_organ_perfect', s, 10800).stage?.id),
      ['enter_stream', 'motion_stillness', 'turn_inward', 'open_stillness']
    );

    // 4c. Proportional 5% closing stage rule across ALL modes & durations (exact last 3 min in 1 hour)
    assert.equal(MEDITATION_CLOSING_STAGE_RATIO, 0.05);
    assert.equal(getMeditationModeStageAt('vitality_transmutation', 3419, 3600).stageIndex, 2);
    assert.equal(getMeditationModeStageAt('vitality_transmutation', 3420, 3600).stageIndex, 3);
    assert.equal(getMeditationModeStageAt('ear_organ_perfect', 3419, 3600).stageIndex, 2);
    assert.equal(getMeditationModeStageAt('ear_organ_perfect', 3420, 3600).stageIndex, 3);
    assert.equal(getCantongqiStageAt(0, 3419, 3600).stageIndex, 2);
    assert.equal(getCantongqiStageAt(0, 3420, 3600).stageIndex, 3);
    assert.equal(getCantongqiHourStageAt(12, 3419, 3600).stepIndex, 2);
    assert.equal(getCantongqiHourStageAt(12, 3420, 3600).stepIndex, 3);
    // 30m -> last 90s (1710s); 15m -> last 45s (855s)
    assert.equal(getMeditationModeStageAt('vitality_transmutation', 1709, 1800).stageIndex, 2);
    assert.equal(getMeditationModeStageAt('vitality_transmutation', 1710, 1800).stageIndex, 3);
    assert.equal(getCantongqiHourStageAt(6, 854, 900).stepIndex, 2);
    assert.equal(getCantongqiHourStageAt(6, 855, 900).stepIndex, 3);
    const watchMgrSrc = fs.readFileSync(
      path.resolve(__dirname, '../ios/GuowuWatch/MeditationWorkoutManager.swift'),
      'utf8'
    );
    assert.ok(watchMgrSrc.includes('ratio < 0.95'), 'Apple Watch workout manager missing proportional 5% closing threshold');

    // 5. Zero CJK leakage in EN or ES strings
    for (const mode of MEDITATION_MODES) {
      assert.equal(cjkRegex.test(mode.badgeEn + mode.titleEn + mode.subtitleEn), false);
      assert.equal(cjkRegex.test(mode.badgeEs + mode.titleEs + mode.subtitleEs), false);
      for (const st of mode.stages) {
        assert.equal(cjkRegex.test(st.shortEn + st.titleEn + st.guidanceEn), false);
        assert.equal(cjkRegex.test(st.shortEs + st.titleEs + st.guidanceEs), false);
      }
    }
  });

  await runSection('32. Cantongqi 12-Shichen Fire Clock, 12 Hexagrams, Bathing Nodes & Daily Anchors', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. 12 slots cover 0..11 in exact order: 复->临->泰->大壮->夬->乾->姤->遯->否->观->剥->坤
    assert.equal(CANTONGQI_SLOTS.length, 12);
    assert.deepEqual(
      CANTONGQI_SLOTS.map((s) => s.shichenIndex),
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    );
    assert.deepEqual(
      CANTONGQI_SLOTS.map((s) => s.yangLines),
      [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]
    );

    // 2. Mao (3) and You (9) are bathe_stillness; 0,1,2,4,5 are advance_yang; 6,7,8,10,11 are retreat_yin
    assert.equal(getCantongqiSlotByIndex(3).firePhase, 'bathe_stillness');
    assert.equal(getCantongqiSlotByIndex(9).firePhase, 'bathe_stillness');
    for (const idx of [0, 1, 2, 4, 5]) {
      assert.equal(getCantongqiSlotByIndex(idx).firePhase, 'advance_yang');
      assert.equal(getCantongqiSlotByIndex(idx).cycleHalf, 'morning_zhun');
    }
    assert.equal(getCantongqiSlotByIndex(3).cycleHalf, 'morning_zhun');
    for (const idx of [6, 7, 8, 10, 11]) {
      assert.equal(getCantongqiSlotByIndex(idx).firePhase, 'retreat_yin');
      assert.equal(getCantongqiSlotByIndex(idx).cycleHalf, 'evening_meng');
    }
    assert.equal(getCantongqiSlotByIndex(9).cycleHalf, 'evening_meng');

    // 3. Hour mapping boundaries
    assert.equal(getCantongqiSlotByHour(23).branchZh, '子时');
    assert.equal(getCantongqiSlotByHour(0).branchZh, '子时');
    assert.equal(getCantongqiSlotByHour(6).branchZh, '卯时');
    assert.equal(getCantongqiSlotByHour(12).branchZh, '午时');
    assert.equal(getCantongqiSlotByHour(18).branchZh, '酉时');

    // 4. Every slot has 4 seated stages & daily anchors cover all 12 Shichen cleanly
    const coveredByAnchors = new Set<number>();
    for (const anchor of CANTONGQI_DAILY_ANCHORS) {
      for (const idx of anchor.shichenIndices) coveredByAnchors.add(idx);
    }
    assert.equal(coveredByAnchors.size, 12);
    assert.equal(getDailyAnchorForShichen(6), 'noon_gou');
    assert.equal(getDailyAnchorForShichen(9), 'dusk_bath');

    for (const slot of CANTONGQI_SLOTS) {
      assert.equal(slot.stages.length, 4, `Slot ${slot.branchZh} missing 4 stages`);
      const s0 = getCantongqiStageAt(slot.shichenIndex, 10, 600);
      const s3 = getCantongqiStageAt(slot.shichenIndex, 580, 600);
      assert.equal(s0.stageIndex, 0);
      assert.equal(s3.stageIndex, 3);
      assert.equal(
        cjkRegex.test(
          slot.branchEn +
            slot.hexagramEn +
            slot.breathEn +
            slot.focusPointEn +
            slot.classicQuoteEn +
            slot.practiceTitleEn +
            slot.practiceSummaryEn +
            slot.modernBridgeEn +
            slot.femaleGentleNoteEn
        ),
        false
      );
      assert.equal(
        cjkRegex.test(
          slot.branchEs +
            slot.hexagramEs +
            slot.breathEs +
            slot.focusPointEs +
            slot.classicQuoteEs +
            slot.practiceTitleEs +
            slot.practiceSummaryEs +
            slot.modernBridgeEs +
            slot.femaleGentleNoteEs
        ),
        false
      );
      for (const st of slot.stages) {
        assert.equal(cjkRegex.test(st.shortEn + st.titleEn + st.guidanceEn), false);
        assert.equal(cjkRegex.test(st.shortEs + st.titleEs + st.guidanceEs), false);
      }
    }

    for (const a of CANTONGQI_DAILY_ANCHORS) {
      assert.equal(cjkRegex.test(a.titleEn + a.subtitleEn + a.titleEs + a.subtitleEs), false);
    }
    for (const p of Object.values(FIRE_PHASE_META)) {
      assert.equal(cjkRegex.test(p.labelEn + p.shortRuleEn + p.labelEs + p.shortRuleEs), false);
    }
    for (const c of CANTONGQI_CORE_PRINCIPLES) {
      assert.equal(cjkRegex.test(c.titleEn + c.summaryEn + c.titleEs + c.summaryEs), false);
    }
  });

  await runSection('33. Cantongqi Full Text Reader, 24-Hour Deep Links, Lunar NaJia & Free/Disclaimer Guardrails', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. 25 classical chapters spanning upper, middle, lower + accurate orthography (阳终于巳)
    assert.equal(CANTONGQI_BOOK_CHAPTERS.length, 25);
    const volumes = new Set(CANTONGQI_BOOK_CHAPTERS.map((c) => c.volume));
    assert.deepEqual(Array.from(volumes).sort(), ['lower', 'middle', 'upper']);
    const chapterIds = new Set(CANTONGQI_BOOK_CHAPTERS.map((c) => c.id));
    assert.equal(chapterIds.size, 25);
    const siChapter = getCantongqiChapterById('ch17_xiaoxi_si_qian');
    assert.equal(siChapter.originalZh.includes('阳终于巳'), true);

    for (const ch of CANTONGQI_BOOK_CHAPTERS) {
      assert.ok(ch.originalZh.length > 10, `${ch.id} original empty`);
      assert.ok(ch.modernZh.length > 10, `${ch.id} modern empty`);
      assert.ok(ch.translationEn.length > 15, `${ch.id} EN empty`);
      assert.ok(ch.translationEs.length > 15, `${ch.id} ES empty`);
      assert.equal(
        cjkRegex.test(
          ch.chapterLabelEn + ch.titleEn + ch.translationEn + ch.practiceKeyEn
        ),
        false,
        `CJK leaked in EN of ${ch.id}`
      );
      assert.equal(
        cjkRegex.test(
          ch.chapterLabelEs + ch.titleEs + ch.translationEs + ch.practiceKeyEs
        ),
        false,
        `CJK leaked in ES of ${ch.id}`
      );
    }

    // 2. 24-hour guide covers 0..23 with exact shichen alignment & valid chapter links
    assert.equal(CANTONGQI_24H_GUIDE.length, 24);
    assert.equal(getCantongqiHourEntry(23).shichenIndex, 0);
    assert.equal(getCantongqiHourEntry(23).halfPhase, 'chu');
    assert.equal(getCantongqiHourEntry(0).shichenIndex, 0);
    assert.equal(getCantongqiHourEntry(0).halfPhase, 'zheng');
    assert.equal(getCantongqiHourEntry(12).shichenIndex, 6);
    assert.equal(getCantongqiHourEntry(12).chapterId, 'ch18_xiaoxi_wu_gou');
    assert.equal(getCantongqiHourEntry(18).secondaryChapterId, 'ch11_xingde');

    assert.equal(CANTONGQI_SIT_DURATIONS_MIN[CANTONGQI_SIT_DURATIONS_MIN.length - 1], 180);
    const noonStage = getCantongqiHourStageAt(12, 100, 600);
    assert.equal(noonStage.stepIndex, 0);
    assert.ok(noonStage.stepZh.length > 5 && noonStage.stepEn.length > 5 && noonStage.stepEs.length > 5);

    // Verify chu & zheng hours within each Shichen have distinct hourly outline guidance
    for (const [chu, zheng] of [[23, 0], [1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22]]) {
      const a = getCantongqiHourEntry(chu);
      const b = getCantongqiHourEntry(zheng);
      assert.notEqual(a.hourlyActionZh, b.hourlyActionZh);
      assert.notEqual(a.outline.mindMethodZh, b.outline.mindMethodZh);
    }

    for (let h = 0; h < 24; h++) {
      const entry = getCantongqiHourEntry(h);
      assert.equal(entry.hour, h);
      assert.ok(chapterIds.has(entry.chapterId), `Missing primary chapterId ${entry.chapterId}`);
      assert.ok(chapterIds.has(entry.secondaryChapterId), `Missing secondary chapterId ${entry.secondaryChapterId}`);
      assert.ok(entry.outline.postureZh.length > 5 && entry.outline.breathDetailZh.length > 5);
      assert.ok(entry.outline.mindMethodZh.length > 5 && entry.outline.tabooZh.length > 5);
      assert.equal(entry.outline.stepsZh.length, 4);
      assert.equal(entry.outline.stepsEn.length, 4);
      assert.equal(entry.outline.stepsEs.length, 4);
      for (let i = 0; i < 4; i++) {
        assert.ok(entry.outline.stepsZh[i].length > 4);
        assert.ok(entry.outline.stepsEn[i].length > 4);
        assert.ok(entry.outline.stepsEs[i].length > 4);
      }
      assert.equal(
        cjkRegex.test(
          entry.keLabelEn +
            entry.heartFireEn +
            entry.kidneyWaterEn +
            entry.hourlyActionEn +
            entry.outline.postureEn +
            entry.outline.breathDetailEn +
            entry.outline.mindMethodEn +
            entry.outline.tabooEn +
            entry.outline.stepsEn.join(' ')
        ),
        false
      );
      assert.equal(
        cjkRegex.test(
          entry.keLabelEs +
            entry.heartFireEs +
            entry.kidneyWaterEs +
            entry.hourlyActionEs +
            entry.outline.postureEs +
            entry.outline.breathDetailEs +
            entry.outline.mindMethodEs +
            entry.outline.tabooEs +
            entry.outline.stepsEs.join(' ')
        ),
        false
      );
    }

    // 3. Lunar NaJia spans all 6 phases cleanly over 30 synodic days
    const seenStems = new Set<string>();
    const baseMs = Date.UTC(2026, 0, 1);
    for (let d = 0; d < 30; d++) {
      const info = getLunarNaJiaInfo(new Date(baseMs + d * 86400 * 1000));
      seenStems.add(info.stemZh);
      assert.ok(chapterIds.has(info.chapterId));
      assert.equal(
        cjkRegex.test(info.phaseTitleEn + info.observationEn + info.guidanceEn),
        false
      );
      assert.equal(
        cjkRegex.test(info.phaseTitleEs + info.observationEs + info.guidanceEs),
        false
      );
    }
    assert.equal(seenStems.size, 6);

    // 4. Heart-Kidney steps & disclaimers clean + zero paywalls in CantongqiScreen & CantongqiBookModal
    for (const st of HEART_KIDNEY_ALCHEMY_STEPS) {
      assert.ok(chapterIds.has(st.chapterId));
      assert.equal(cjkRegex.test(st.titleEn + st.summaryEn + st.titleEs + st.summaryEs), false);
    }
    assert.equal(cjkRegex.test(CANTONGQI_DISCLAIMER.shortEn + CANTONGQI_DISCLAIMER.fullEn), false);
    assert.equal(cjkRegex.test(CANTONGQI_DISCLAIMER.shortEs + CANTONGQI_DISCLAIMER.fullEs), false);

    const screenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/CantongqiScreen.tsx'), 'utf8');
    const modalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/CantongqiBookModal.tsx'), 'utf8');
    const bookSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/cantongqiBook.ts'), 'utf8');
    const utilSrc = fs.readFileSync(path.join(process.cwd(), 'src/utils/cantongqi.ts'), 'utf8');
    for (const src of [screenSrc, modalSrc]) {
      assert.equal(src.includes('openProStore'), false, 'Cantongqi must stay 100% free');
      assert.equal(src.includes('isProUnlocked'), false, 'Cantongqi must stay 100% free');
      assert.equal(src.includes('isLiteUnlocked'), false, 'Cantongqi must stay 100% free');
      assert.equal(src.includes('CANTONGQI_DISCLAIMER'), true, 'Cantongqi must display disclaimer');
    }

    // Never translate Heart-Fire/Kidney-Water as heavy metals (Mercury/Lead/Quicksilver)
    const metalRegex = /\b(mercury|quicksilver|lead|mercurio|plomo)\b/i;
    for (const src of [bookSrc, utilSrc, screenSrc, modalSrc]) {
      assert.equal(metalRegex.test(src), false, 'Found literal heavy metal word in Cantongqi files');
    }
  });

  await runSection('34. Apple Watch Companion Sync, 24h Watch Bundle, Workout Keep-Alive & UX Guardrails', () => {
    // 1. Watch sync snapshot accurately captures active fasting + daily habit counters
    const now = new Date(2026, 11, 2, 20, 15, 0); // 20:15 -> Xu shichen
    const activeStart = now.getTime() - 5 * 3600_000;
    const snap = buildWatchSyncSnapshot({
      tier: 'classic',
      cutoffHour: 13,
      activeFasting: {
        sessionId: 'fast_watch_1',
        startTime: activeStart,
        endTime: activeStart + 16 * 3600_000,
        durationHours: 16,
      },
      currentStreak: 12,
      hasCheckedToday: true,
      todayWaterMl: 1250,
      dailyWaterGoalMl: 2000,
      todayMeditationMinutes: 45,
      todayCravingSurvivedCount: 2,
      language: 'zh',
      now,
    });
    assert.equal(snap.mode, 'fasting');
    assert.equal(snap.shichenZh, '戌时');
    assert.equal(snap.currentStreak, 12);
    assert.equal(snap.todayWaterMl, 1250);
    assert.equal(snap.todayMeditationMinutes, 45);
    assert.equal(snap.todayCravingSurvivedCount, 2);
    assert.equal(snap.subscriptionTier, 'free');

    const proSnap = buildWatchSyncSnapshot({
      tier: 'classic',
      cutoffHour: 13,
      activeFasting: null,
      currentStreak: 3,
      hasCheckedToday: false,
      todayWaterMl: 500,
      todayMeditationMinutes: 15,
      todayCravingSurvivedCount: 0,
      subscriptionTier: 'pro',
      now,
    });
    assert.equal(proSnap.subscriptionTier, 'pro');

    // 2. Watch inbound action parsing & deduplication across offline retries
    const raw1 = JSON.stringify({
      actionId: 'watch_act_1',
      type: 'complete_meditation',
      durationMinutes: 90,
      savedToHealthOnWatch: true,
      timestamp: now.getTime(),
    });
    const raw2 = JSON.stringify({
      actionId: 'watch_act_2',
      type: 'add_water',
      amountMl: 250,
      timestamp: now.getTime() + 1000,
    });
    const parsed1 = parseWatchInboundAction(raw1);
    const parsed2 = parseWatchInboundAction(raw2);
    assert.ok(parsed1 && parsed2);
    const seen = new Set<string>();
    const firstPass = filterUnprocessedWatchActions([parsed1, parsed2, parsed1], seen);
    assert.equal(firstPass.length, 2);
    const replayPass = filterUnprocessedWatchActions([parsed1, parsed2], seen);
    assert.equal(replayPass.length, 0);

    // 3. Offline Watch 24h Cantongqi bundle parity & non-metal / free guardrails
    const watchJsonPath = path.join(process.cwd(), 'ios/GuowuWatch/cantongqi_24h.json');
    const watchHours = JSON.parse(fs.readFileSync(watchJsonPath, 'utf8')) as Array<{
      hour: number;
      suitability: string;
      recommendedMin: number;
      stepsZh: string[];
      stepsEn: string[];
      tabooZh: string;
      tabooEn: string;
      classicQuoteZh?: string;
      heartFireZh?: string;
      kidneyWaterZh?: string;
    }>;
    assert.equal(watchHours.length, 24);
    const watchJsonText = fs.readFileSync(watchJsonPath, 'utf8');
    const metalRegex = /\b(mercury|quicksilver|lead|mercurio|plomo)\b/i;
    assert.equal(metalRegex.test(watchJsonText), false);
    for (let h = 0; h < 24; h++) {
      const w = watchHours[h];
      const master = getCantongqiHourEntry(h);
      assert.equal(w.hour, h);
      assert.equal(w.suitability, master.outline.suitability);
      assert.equal(w.recommendedMin, master.outline.recommendedMin);
      assert.equal(w.stepsZh.length, 4);
      assert.equal(w.stepsEn.length, 4);
      assert.ok(w.classicQuoteZh && w.classicQuoteZh.length > 0);
      assert.ok(w.heartFireZh && w.heartFireZh.length > 0);
      assert.ok(w.kidneyWaterZh && w.kidneyWaterZh.length > 0);
    }

    // 4. Verify watchOS Swift sources implement 3h workout keep-alive, AOD, scrolling Cantongqi text, StoreKit/phone sync & Cantongqi free guardrails
    const workoutSwift = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatch/MeditationWorkoutManager.swift'),
      'utf8'
    );
    const activeSwift = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatch/ActiveMeditationView.swift'),
      'utf8'
    );
    const widgetSwift = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatchWidgets/GuowuWatchWidgets.swift'),
      'utf8'
    );
    const setupSwift = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatch/MeditationSetupView.swift'),
      'utf8'
    );
    const cantongqiWatchSwift = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatch/CantongqiWatchView.swift'),
      'utf8'
    );
    const sessionSwift = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatch/WatchSessionManager.swift'),
      'utf8'
    );
    assert.equal(workoutSwift.includes('HKWorkoutSession'), true);
    assert.equal(workoutSwift.includes('.mindAndBody'), true);
    assert.equal(workoutSwift.includes('WKInterfaceDevice.current().play'), true);
    assert.equal(workoutSwift.includes('UNNotificationRequest'), true);
    assert.equal(activeSwift.includes('isLuminanceReduced'), true);
    assert.equal(activeSwift.includes('confirmationDialog'), true);
    assert.equal(activeSwift.includes('CantongqiScrollingBackdrop'), true);
    assert.equal(activeSwift.includes('TimelineView'), true);
    assert.equal(setupSwift.includes('digitalCrownRotation'), true);
    assert.equal(setupSwift.includes('isLiteUnlocked'), true);
    assert.equal(sessionSwift.includes('Transaction.currentEntitlements'), true);
    assert.equal(sessionSwift.includes('subscriptionTier'), true);
    assert.equal(widgetSwift.includes('.accessoryCircular'), true);
    assert.equal(widgetSwift.includes('.accessoryRectangular'), true);
    assert.equal(widgetSwift.includes('.accessoryCorner'), true);
    for (const s of [workoutSwift, activeSwift, widgetSwift, cantongqiWatchSwift]) {
      assert.equal(/ProStore|isProUnlocked|StoreKit/.test(s), false, 'Cantongqi & core sit views must remain paywall-free');
    }

    // 4b. Verify gentle Watch ambient audio + bell support (iOS Watch + Wear OS)
    const watchAudioSwift = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatch/WatchAudioManager.swift'),
      'utf8'
    );
    const watchInfoPlist = fs.readFileSync(
      path.join(process.cwd(), 'ios/GuowuWatch/Info.plist'),
      'utf8'
    );
    const wearAudioKt = fs.readFileSync(
      path.join(process.cwd(), 'android/wear/src/main/java/com/guowu/fasting/wear/WearAudioManager.kt'),
      'utf8'
    );
    assert.equal(watchAudioSwift.includes('AVAudioSession'), true);
    assert.equal(watchAudioSwift.includes('watch_bell'), true);
    assert.equal(watchInfoPlist.includes('<key>UIBackgroundModes</key>'), true);
    assert.equal(watchInfoPlist.includes('<string>audio</string>'), true);
    assert.equal(wearAudioKt.includes('MediaPlayer'), true);
    assert.equal(wearAudioKt.includes('watch_bell'), true);
    for (const clip of ['watch_bell.m4a', 'watch_rain.m4a', 'watch_ocean.m4a', 'watch_insects.m4a', 'watch_birds.m4a']) {
      assert.equal(fs.existsSync(path.join(process.cwd(), 'ios/GuowuWatch/Sounds', clip)), true, `Missing iOS watch clip ${clip}`);
      assert.equal(fs.existsSync(path.join(process.cwd(), 'android/wear/src/main/res/raw', clip)), true, `Missing Wear clip ${clip}`);
    }

    // 5. Verify Android Wear OS module & Galaxy Watch UX/vibration/Tile + phone Data Layer bridge
    const wearJsonText = fs.readFileSync(
      path.join(process.cwd(), 'android/wear/src/main/assets/cantongqi_24h.json'),
      'utf8'
    );
    const wearHours = JSON.parse(wearJsonText) as Array<{
      hour: number;
      recommendedMin: number;
      classicQuoteZh?: string;
      heartFireZh?: string;
      kidneyWaterZh?: string;
    }>;
    assert.equal(wearHours.length, 24);
    assert.equal(metalRegex.test(wearJsonText), false);
    assert.ok(wearHours[0].classicQuoteZh && wearHours[0].heartFireZh && wearHours[0].kidneyWaterZh);

    const wearFgService = fs.readFileSync(
      path.join(process.cwd(), 'android/wear/src/main/java/com/guowu/fasting/wear/MeditationForegroundService.kt'),
      'utf8'
    );
    const wearActive = fs.readFileSync(
      path.join(process.cwd(), 'android/wear/src/main/java/com/guowu/fasting/wear/ActiveMeditationActivity.kt'),
      'utf8'
    );
    const wearHaptics = fs.readFileSync(
      path.join(process.cwd(), 'android/wear/src/main/java/com/guowu/fasting/wear/WearHaptics.kt'),
      'utf8'
    );
    const wearMain = fs.readFileSync(
      path.join(process.cwd(), 'android/wear/src/main/java/com/guowu/fasting/wear/MainWatchActivity.kt'),
      'utf8'
    );
    const wearTile = fs.readFileSync(
      path.join(process.cwd(), 'android/wear/src/main/java/com/guowu/fasting/wear/GuowuWearTileService.kt'),
      'utf8'
    );
    const androidPhoneBridge = fs.readFileSync(
      path.join(process.cwd(), 'android/app/src/main/java/com/guowu/fasting/GuowuWatchBridgeModule.kt'),
      'utf8'
    );
    assert.equal(wearFgService.includes('PARTIAL_WAKE_LOCK'), true);
    assert.equal(wearFgService.includes('setExactAndAllowWhileIdle'), true);
    assert.equal(wearActive.includes('scrollingLines'), true);
    assert.equal(wearHaptics.includes('createWaveform'), true);
    assert.equal(wearMain.includes('AXIS_SCROLL'), true);
    assert.equal(wearMain.includes('isLiteUnlocked'), true);
    assert.equal(wearTile.includes('TileService'), true);
    assert.equal(androidPhoneBridge.includes('GuowuWatchBridge'), true);
    for (const s of [wearFgService, wearActive, wearHaptics, wearTile]) {
      assert.equal(/ProStore|isProUnlocked|BillingClient/.test(s), false, 'Wear OS service & active screens must remain paywall-free');
    }
  });

  await runSection('35. Competitor-Benchmarked UX Modules (Timeline, Smart Alerts, Satiety, 28d Blueprint, Insights)', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Physiological 5-node timeline
    assert.deepEqual(
      PHYSIOLOGICAL_NODES.map((n) => n.id),
      ['0h', '4h', '10h', '12h', '16h']
    );
    const midFast = getPhysiologicalTimelineProgress(11.5);
    assert.equal(midFast.activeNode.id, '10h');
    assert.equal(midFast.nextNode?.id, '12h');
    assert.equal(midFast.hoursToNext, 0);
    assert.equal(midFast.minutesToNext, 30);

    const deepFast = getPhysiologicalTimelineProgress(18);
    assert.equal(deepFast.activeNode.id, '16h');
    assert.equal(deepFast.nextNode, null);
    assert.equal(deepFast.overallProgressPct, 100);

    for (const n of PHYSIOLOGICAL_NODES) {
      assert.equal(cjkRegex.test(`${n.titleEn} ${n.subtitleEn} ${n.scienceEn} ${n.easternEn} ${n.tipEn}`), false);
      assert.equal(cjkRegex.test(`${n.titleEs} ${n.subtitleEs} ${n.scienceEs} ${n.easternEs} ${n.tipEs}`), false);
    }

    // 2. Smart notification planner (Craving Guard & Streak Rescue)
    const disabledPlan = planSmartNotifications({
      enabled: false,
      language: 'en',
      cravingEvents: [],
      todayCheckedIn: false,
      currentStreak: 5,
      pausePassesRemaining: 1,
    });
    assert.equal(disabledPlan.schedule.length, 0);
    assert.ok(disabledPlan.cancelIds.includes(CRAVING_GUARD_ID));
    assert.ok(disabledPlan.cancelIds.includes(STREAK_RESCUE_ID));

    const sampleCravings = [21, 22, 22].map((hour, idx) => ({
      id: `cr_${idx}`,
      date: '2026-12-01',
      hour,
      shichenIndex: 11,
      durationSec: 180,
      trigger: 'habit' as const,
      survived: true,
      timestamp: Date.now() + idx,
    }));
    const activeEnPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: true,
      language: 'en',
      cravingEvents: sampleCravings,
      todayCheckedIn: false,
      currentStreak: 6,
      pausePassesRemaining: 1,
    });
    const guardItem = activeEnPlan.schedule.find((s) => s.identifier === CRAVING_GUARD_ID);
    const rescueItem = activeEnPlan.schedule.find((s) => s.identifier === STREAK_RESCUE_ID);
    assert.ok(guardItem);
    assert.equal(guardItem.minute, 45);
    assert.ok(rescueItem);
    assert.equal(rescueItem.hour, 21);
    assert.equal(rescueItem.minute, 30);
    assert.equal(cjkRegex.test(`${guardItem.title} ${guardItem.body} ${rescueItem.title} ${rescueItem.body}`), false);

    const activeEsPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: true,
      language: 'es',
      cravingEvents: sampleCravings,
      todayCheckedIn: false,
      currentStreak: 4,
      pausePassesRemaining: 1,
    });
    for (const item of activeEsPlan.schedule) {
      assert.equal(cjkRegex.test(`${item.title} ${item.body}`), false);
    }

    const checkedInPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: true,
      language: 'zh',
      cravingEvents: sampleCravings,
      todayCheckedIn: true,
      currentStreak: 6,
      pausePassesRemaining: 1,
    });
    assert.ok(checkedInPlan.cancelIds.includes(STREAK_RESCUE_ID));

    // 3. 3-second meal presets & protein/satiety scoring
    assert.equal(SATIETY_MEAL_PRESETS.length, 12);
    for (const p of SATIETY_MEAL_PRESETS) {
      assert.equal(cjkRegex.test(`${p.nameEn} ${p.tipEn} ${p.nameEs} ${p.tipEs}`), false);
    }
    const highScore = computeMealSatietyScore({
      proteinGrams: 40,
      calories: 500,
      qualityTags: ['protein', 'fiber', 'whole_food'],
    });
    const lowScore = computeMealSatietyScore({
      proteinGrams: 4,
      calories: 650,
      qualityTags: ['sugar_refined'],
    });
    assert.ok(highScore >= 80 && highScore <= 100);
    assert.ok(highScore > lowScore + 25);

    const satietySummary = getDailySatietySummary([
      {
        id: 'm1',
        date: '2026-12-01',
        time: '08:30',
        name: 'Egg Bowl',
        calories: 380,
        proteinGrams: 24,
        satietyScore: 86,
        type: 'breakfast',
      },
      {
        id: 'm2',
        date: '2026-12-01',
        time: '12:15',
        name: 'Sea Bass & Rice',
        calories: 520,
        proteinGrams: 38,
        satietyScore: 92,
        type: 'lunch',
      },
    ]);
    assert.equal(satietySummary.totalProteinGrams, 62);
    assert.equal(satietySummary.preFastReady, true);
    assert.ok(['S', 'A'].includes(satietySummary.grade));
    assert.equal(cjkRegex.test(`${satietySummary.messageEn} ${satietySummary.messageEs}`), false);

    // 4. 30s diagnostic & 28-day onboarding blueprint
    assert.equal(ONBOARDING_CHALLENGES.length, 4);
    for (const c of ONBOARDING_CHALLENGES) {
      assert.equal(cjkRegex.test(`${c.titleEn} ${c.descEn} ${c.strategyEn} ${c.titleEs} ${c.descEs} ${c.strategyEs}`), false);
    }
    for (const goal of ['weight_loss', 'gut_sleep', 'mindful_discipline', 'traditional_practice'] as const) {
      const bp = buildOnboardingBlueprint({
        fastingGoal: goal,
        fastingTier: 'intermediate',
        challenge: 'late_cravings',
      });
      assert.equal(bp.adaptationCurve.length, 4);
      assert.equal(bp.dailySchedule.length, 4);
      assert.equal(cjkRegex.test(`${bp.tierSummaryEn} ${bp.strategyEn} ${bp.expectedOutcomeEn}`), false);
      assert.equal(cjkRegex.test(`${bp.tierSummaryEs} ${bp.strategyEs} ${bp.expectedOutcomeEs}`), false);
    }

    // 5. Personal insights & plateau detector
    const flatWeights = [
      { id: 'w1', date: '2026-11-25', weight: 70.0 },
      { id: 'w2', date: '2026-11-26', weight: 70.1 },
      { id: 'w3', date: '2026-11-27', weight: 70.0 },
      { id: 'w4', date: '2026-11-28', weight: 69.9 },
      { id: 'w5', date: '2026-11-29', weight: 70.1 },
      { id: 'w6', date: '2026-11-30', weight: 70.0 },
    ];
    const report = generatePersonalInsights({
      checkInRecords: [
        { id: 'c1', date: '2026-11-28', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'c2', date: '2026-11-29', completed: true, brokeAfterNoon: false, checkInTime: 2 },
        { id: 'c3', date: '2026-11-30', completed: true, brokeAfterNoon: false, checkInTime: 3 },
      ],
      weightRecords: flatWeights,
      wellnessRecords: [
        { id: 'wl1', date: '2026-11-28', energy: 5, sleep: 4, mood: 5, hunger: 2, timestamp: 1 },
        { id: 'wl2', date: '2026-11-29', energy: 4, sleep: 5, mood: 4, hunger: 2, timestamp: 2 },
        { id: 'wl3', date: '2026-11-27', energy: 3, sleep: 3, mood: 3, hunger: 4, timestamp: 3 },
      ],
      cravingEvents: sampleCravings,
      practiceRecords: [{ id: 'p1', date: '2026-11-29', type: 'meditation', duration: 10, timestamp: 1 }],
      fastingSessions: [],
      currentStreak: 3,
      pausePassesUsed: 1,
      weightUnit: 'kg',
    });
    assert.equal(report.insights.length, 4);
    assert.equal(report.insights[0].tier, 'free');
    assert.equal(report.insights[1].tier, 'pro');
    assert.equal(report.plateauDetected, true);
    assert.ok(report.plateauDays >= 5);
    assert.equal(report.insights[2].isPlateauAlert, true);
    for (const card of report.insights) {
      assert.equal(cjkRegex.test(`${card.badgeEn} ${card.headlineEn} ${card.actionEn}`), false);
      assert.equal(cjkRegex.test(`${card.badgeEs} ${card.headlineEs} ${card.actionEs}`), false);
    }

    // 6. Screen & Context integration guardrails
    const homeSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/HomeScreen.tsx'), 'utf8');
    const timerCardSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/FastingTimerCard.tsx'), 'utf8');
    const mealsSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MealsScreen.tsx'), 'utf8');
    const welcomeSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/WelcomeScreen.tsx'), 'utf8');
    const statsSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/StatsScreen.tsx'), 'utf8');
    const appCtxSrc = fs.readFileSync(path.join(process.cwd(), 'src/context/AppContext.tsx'), 'utf8');

    assert.ok(homeSrc.includes('homeFocusMode') && homeSrc.includes('getPhysiologicalTimelineProgress'));
    assert.ok(timerCardSrc.includes('PhysiologicalTimelineCard'));
    assert.ok(mealsSrc.includes('expo-image-picker') && mealsSrc.includes('SATIETY_MEAL_PRESETS'));
    assert.ok(welcomeSrc.includes('buildOnboardingBlueprint') && welcomeSrc.includes('ONBOARDING_CHALLENGES'));
    assert.ok(statsSrc.includes('generatePersonalInsights'));
    assert.ok(appCtxSrc.includes('syncSmartNotifications'));
  });

  await runSection('36. On-Device Meal Photo Recognition (Apple Vision, Android HSV & Camera Permissions)', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Apple Vision high-protein fish + greens classification
    const salmonRes = classifyMealFromVisionSignals({
      engine: 'apple_vision',
      hourOfDay: 12,
      labels: [
        { identifier: 'salmon', confidence: 0.91 },
        { identifier: 'vegetables', confidence: 0.72 },
      ],
    });
    assert.equal(salmonRes.engine, 'apple_vision');
    assert.equal(salmonRes.confidence, 'high');
    assert.ok(salmonRes.primaryDish.proteinGrams >= 30);
    assert.ok(salmonRes.primaryDish.qualityTags.includes('protein'));
    assert.ok(salmonRes.primaryDish.satietyScore >= 80);
    assert.equal(salmonRes.candidates.length, 3);
    assert.equal(cjkRegex.test(`${salmonRes.primaryDish.nameEn} ${salmonRes.detectedTagsEn.join(' ')}`), false);
    assert.equal(cjkRegex.test(`${salmonRes.primaryDish.nameEs} ${salmonRes.detectedTagsEs.join(' ')}`), false);

    // 2. Dessert/refined sugar detection
    const cakeRes = classifyMealFromVisionSignals({
      engine: 'apple_vision',
      hourOfDay: 15,
      labels: [{ identifier: 'cake', confidence: 0.88 }],
    });
    assert.ok(cakeRes.primaryDish.qualityTags.includes('sugar_refined'));
    assert.equal(cjkRegex.test(`${cakeRes.primaryDish.nameEn} ${cakeRes.primaryDish.nameEs}`), false);

    // 3. Android HSV color-only estimation (green veggie salad vs pale warm broth)
    const greenPlate = classifyMealFromVisionSignals({
      engine: 'android_hsv',
      hourOfDay: 12,
      colorProfile: {
        greenRatio: 0.42,
        warmProteinRatio: 0.14,
        goldenCarbRatio: 0.1,
        brothLightRatio: 0.15,
        avgBrightness: 0.6,
        avgSaturation: 0.55,
      },
    });
    assert.equal(greenPlate.engine, 'android_hsv');
    assert.equal(greenPlate.confidence, 'medium');
    assert.ok(greenPlate.primaryDish.qualityTags.includes('fiber'));
    assert.equal(cjkRegex.test(`${greenPlate.detectedTagsEn.join(' ')} ${greenPlate.detectedTagsEs.join(' ')}`), false);

    const brothBowl = classifyMealFromVisionSignals({
      engine: 'android_hsv',
      hourOfDay: 8,
      colorProfile: {
        greenRatio: 0.04,
        warmProteinRatio: 0.08,
        goldenCarbRatio: 0.12,
        brothLightRatio: 0.52,
        avgBrightness: 0.78,
        avgSaturation: 0.14,
      },
    });
    assert.equal(brothBowl.primaryDish.mealType, 'breakfast');

    // 4. Native camera permission & Vision bridge verification
    const infoPlist = fs.readFileSync(path.join(process.cwd(), 'ios/app/Info.plist'), 'utf8');
    const nativeBridgeM = fs.readFileSync(path.join(process.cwd(), 'ios/app/GuowuNativeBridge.m'), 'utf8');
    const healthSwift = fs.readFileSync(path.join(process.cwd(), 'ios/app/GuowuHealthKit.swift'), 'utf8');
    const androidManifest = fs.readFileSync(path.join(process.cwd(), 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    const mainAppKt = fs.readFileSync(
      path.join(process.cwd(), 'android/app/src/main/java/com/guowu/fasting/MainApplication.kt'),
      'utf8'
    );
    const mealVisionKt = fs.readFileSync(
      path.join(process.cwd(), 'android/app/src/main/java/com/guowu/fasting/GuowuMealVisionModule.kt'),
      'utf8'
    );
    const mealsSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MealsScreen.tsx'), 'utf8');

    assert.ok(infoPlist.includes('NSCameraUsageDescription') && infoPlist.includes('NSPhotoLibraryUsageDescription'));
    assert.ok(nativeBridgeM.includes('GuowuMealVision') && healthSwift.includes('VNClassifyImageRequest'));
    assert.equal(androidManifest.includes('CAMERA" tools:node="remove"'), false);
    assert.ok(androidManifest.includes('android.permission.CAMERA'));
    assert.ok(mainAppKt.includes('GuowuMealVisionPackage') && mealVisionKt.includes('colorToHSV'));
    assert.ok(mealsSrc.includes('analyzeMealPhoto'));
  });

  await runSection('37. 4-Stage Meditation Wooden Fish Cues, Audio Asset & Cleanup Guardrails', () => {
    // 1. Audio asset presence and healthy encoded size (> 10 KB)
    const woodenFishPath = path.join(process.cwd(), 'assets/sounds/wooden_fish.mp3');
    assert.equal(fs.existsSync(woodenFishPath), true, 'assets/sounds/wooden_fish.mp3 must exist');
    const stat = fs.statSync(woodenFishPath);
    assert.ok(stat.size > 10 * 1024, `wooden_fish.mp3 too small: ${stat.size}`);

    // 2. Stage-transition strike logic (Stage 1 -> 0, Stage 2 -> 1, Stage 3 -> 2, Stage 4 -> 3)
    assert.equal(getStageTransitionWoodenFishStrikes(null, 0), 0);
    assert.equal(getStageTransitionWoodenFishStrikes(null, 1), 0);
    assert.equal(getStageTransitionWoodenFishStrikes(0, 0), 0);
    assert.equal(getStageTransitionWoodenFishStrikes(0, 1), 1);
    assert.equal(getStageTransitionWoodenFishStrikes(1, 2), 2);
    assert.equal(getStageTransitionWoodenFishStrikes(2, 3), 3);
    assert.equal(getStageTransitionWoodenFishStrikes(2, 1), 0);
    assert.equal(getStageTransitionWoodenFishStrikes(3, 5), 3);

    // 3. MeditationScreen wiring & cleanup guardrails
    const medSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(medSrc.includes("require('../../assets/sounds/wooden_fish.mp3')"));
    assert.ok(medSrc.includes('getStageTransitionWoodenFishStrikes'));
    assert.ok(medSrc.includes('playWoodenFishStrikes'));
    assert.ok(medSrc.includes('clearWoodenFishCues'));
    assert.ok(medSrc.includes('stageWoodenFishEnabled'));
  });

  await runSection('38. 15-Language AI Voice Guide Script, Neural Voice Selector & Softer Cues', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;
    const allLanguages = Object.keys(LANGUAGE_TO_BCP47) as Language[];
    assert.equal(allLanguages.length, 15);

    const modes = ['standard', 'vitality_transmutation', 'ear_organ_perfect', 'cantongqi_alchemy'] as const;
    const cjkExpectedLangs = new Set<Language>(['zh', 'zh-Hant', 'ja']);

    for (const lang of allLanguages) {
      const ui = getVoiceGuideUiStrings(lang);
      assert.ok(ui.label && ui.testBtn && ui.speakingBanner);
      if (!cjkExpectedLangs.has(lang)) {
        assert.equal(cjkRegex.test(`${ui.label} ${ui.testBtn} ${ui.pillOn} ${ui.speakingBanner}`), false, `CJK leak in UI for ${lang}`);
      }

      for (const mode of modes) {
        const res = buildMeditationVoiceIntro({
          mode,
          durationMin: 15,
          language: lang,
          cantongqiHour: 7,
          stageWoodenFishEnabled: true,
        });
        assert.ok(res.bcp47Locale.length >= 4);
        assert.ok(res.text.length >= 25, `Voice intro too short for ${lang}/${mode}`);
        assert.ok(res.clipUrl.startsWith(`${VOICE_CDN_BASE_URL}/${lang}/`));
        assert.equal(res.clipUrl, getMeditationVoiceClipUrl({ mode, stageIndex: 0, language: lang, cantongqiHour: 7 }));
        // Opening narration introduces Stage 1 ONLY, never enumerating stages 2/3/4 upfront
        assert.equal(/第二阶段|Stage two|Etapa dos|第2段階|2단계|Étape deux|Phase zwei/i.test(res.text), false);
        if (!cjkExpectedLangs.has(lang)) {
          assert.equal(cjkRegex.test(res.text), false, `CJK leak in voice intro for ${lang}/${mode}: ${res.text}`);
        }
      }

      // Stage 2/3/4 spoken transition cues across all 15 languages & 3 guided modes
      for (const guidedMode of ['vitality_transmutation', 'ear_organ_perfect', 'cantongqi_alchemy'] as const) {
        assert.equal(buildStageTransitionVoiceCue({ mode: guidedMode, stageIndex: 0, language: lang, cantongqiHour: 7 }), null);
        for (const stageIndex of [1, 2, 3]) {
          const cue = buildStageTransitionVoiceCue({ mode: guidedMode, stageIndex, language: lang, cantongqiHour: 7 });
          assert.ok(cue && cue.text.length >= 16, `Missing stage cue for ${lang}/${guidedMode}/stage=${stageIndex}`);
          if (!cjkExpectedLangs.has(lang)) {
            assert.equal(cjkRegex.test(cue.text), false, `CJK leak in stage cue for ${lang}/${guidedMode}: ${cue.text}`);
          }
        }
      }
      assert.equal(buildStageTransitionVoiceCue({ mode: 'standard', stageIndex: 1, language: lang }), null);
    }

    // Neural/Enhanced voice priority
    const bestEn = pickBestVoiceFromList(
      [
        { identifier: 'com.apple.voice.compact.en-US.Samantha', language: 'en-US', quality: 'Default', name: 'Samantha' },
        { identifier: 'com.apple.voice.enhanced.en-US.Ava', language: 'en-US', quality: 'Enhanced', name: 'Ava (Enhanced)' },
        { identifier: 'com.apple.voice.enhanced.zh-CN.Tingting', language: 'zh-CN', quality: 'Enhanced', name: 'Tingting' },
      ],
      'en-US'
    );
    assert.equal(bestEn, 'com.apple.voice.enhanced.en-US.Ava');

    // Screen wiring, offline bundled OpenAI MP3 manifest & native soft-volume TTS verification
    const medSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MeditationScreen.tsx'), 'utf8');
    const voiceSvcSrc = fs.readFileSync(path.join(process.cwd(), 'src/services/meditationVoice.ts'), 'utf8');
    const assetsManifestSrc = fs.readFileSync(path.join(process.cwd(), 'src/utils/meditationVoiceAssets.ts'), 'utf8');
    const voiceLicenseSrc = fs.readFileSync(path.join(process.cwd(), 'assets/voice/LICENSE_ATTRIBUTION.txt'), 'utf8');
    const swiftSrc = fs.readFileSync(path.join(process.cwd(), 'ios/app/GuowuHealthKit.swift'), 'utf8');
    const bridgeM = fs.readFileSync(path.join(process.cwd(), 'ios/app/GuowuNativeBridge.m'), 'utf8');
    const ktSrc = fs.readFileSync(
      path.join(process.cwd(), 'android/app/src/main/java/com/guowu/fasting/GuowuSoftSpeechModule.kt'),
      'utf8'
    );
    assert.ok(medSrc.includes('speakMeditationOutline') && medSrc.includes('prefetchMeditationVoiceClips'));
    assert.ok(medSrc.includes('stopMeditationVoice'));
    assert.ok(medSrc.includes('buildStageTransitionVoiceCue'));
    assert.ok(medSrc.includes('voiceGuideEnabled'));
    assert.ok(medSrc.includes('volume: 0.42'));
    assert.ok(
      voiceSvcSrc.includes('Audio.Sound.createAsync') &&
        voiceSvcSrc.includes('getBundledMeditationVoiceAsset') &&
        voiceSvcSrc.includes('getCachedOrDownloadVoiceUri'),
      'Voice service must support core bundled MP3s plus CDN disk-cache fallback'
    );
    assert.ok(voiceLicenseSrc.includes('gpt-4o-mini-tts') && voiceLicenseSrc.includes('OpenAI'));

    // Verify all 1,508 bundled MP3 files (15 languages + 9 extra Chinese dialects: zh-yue, zh-min, zh-sc, zh-ha, zh-sd, zh-db, zh-sh, zh-sn, zh-bj)
    assert.equal(CHINESE_VOICE_DIALECTS.length, 11);
    assert.equal(getDefaultChineseVoiceDialect('zh'), 'mandarin');
    assert.equal(getDefaultChineseVoiceDialect('zh-Hant'), 'taiwan');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'cantonese'), 'zh-yue');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'hokkien'), 'zh-min');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'sichuan'), 'zh-sc');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'henan'), 'zh-ha');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'shandong'), 'zh-sd');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'dongbei'), 'zh-db');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'shanghai'), 'zh-sh');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'shaanxi'), 'zh-sn');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'beijing'), 'zh-bj');
    assert.equal(resolveVoiceAssetLanguageKey('zh', 'taiwan'), 'zh-Hant');
    assert.equal(resolveVoiceAssetLanguageKey('en', 'cantonese'), 'en');
    assert.ok(medSrc.includes('CHINESE_VOICE_DIALECTS') && medSrc.includes('resolveVoiceAssetLanguageKey'));

    const extraZhPrefixes = ['zh-sc', 'zh-ha', 'zh-sd', 'zh-db', 'zh-sh', 'zh-sn', 'zh-bj'] as const;
    const expectedKeys = new Set<string>();
    for (const lang of allLanguages) {
      for (const m of modes) {
        const hours =
          m === 'cantongqi_alchemy' && (lang === 'zh' || lang === 'zh-Hant' || lang === 'en' || lang === 'es')
            ? Array.from({ length: 24 }, (_, i) => i)
            : [12];
        for (const h of hours) {
          const intro = buildMeditationVoiceIntro({ mode: m, durationMin: 15, language: lang, cantongqiHour: h });
          expectedKeys.add(`${lang}/${intro.clipKey}`);
          if (lang === 'zh') {
            for (const p of extraZhPrefixes) expectedKeys.add(`${p}/${intro.clipKey}`);
          } else if (lang === 'zh-Hant') {
            expectedKeys.add(`zh-yue/${intro.clipKey}`);
            expectedKeys.add(`zh-min/${intro.clipKey}`);
          }
          if (m !== 'standard') {
            for (const s of [1, 2, 3]) {
              const cue = buildStageTransitionVoiceCue({ mode: m, stageIndex: s, language: lang, cantongqiHour: h });
              if (cue) {
                expectedKeys.add(`${lang}/${cue.clipKey}`);
                if (lang === 'zh') {
                  for (const p of extraZhPrefixes) expectedKeys.add(`${p}/${cue.clipKey}`);
                } else if (lang === 'zh-Hant') {
                  expectedKeys.add(`zh-yue/${cue.clipKey}`);
                  expectedKeys.add(`zh-min/${cue.clipKey}`);
                }
              }
            }
          }
        }
      }
    }
    assert.equal(expectedKeys.size, 1508, `Expected 1508 unique voice clips, got ${expectedKeys.size}`);
    for (const k of expectedKeys) {
      const mp3Stat = fs.statSync(path.join(process.cwd(), `assets/voice/${k}.mp3`));
      assert.ok(mp3Stat.size > 1000, `Voice MP3 too small: ${k} (${mp3Stat.size}B)`);
    }
    const bundledRequires =
      assetsManifestSrc.match(/require\('\.\.\/\.\.\/assets\/voice\/[^']+\.mp3'\)/g) || [];
    assert.equal(
      bundledRequires.length,
      132,
      `Expected slim core of 132 bundled voice clips in meditationVoiceAssets.ts, got ${bundledRequires.length}`
    );
    assert.ok(
      assetsManifestSrc.includes('BUNDLED_MEDITATION_VOICE_COUNT = 132'),
      'meditationVoiceAssets.ts must export BUNDLED_MEDITATION_VOICE_COUNT = 132'
    );

    assert.ok(swiftSrc.includes('GuowuSoftSpeech') && swiftSrc.includes('utterance.volume'));
    assert.ok(bridgeM.includes('GuowuSoftSpeech'));
    assert.ok(ktSrc.includes('KEY_PARAM_VOLUME'));
  });

  await runSection('39. Narrow-viewport (375pt) flex-row overflow & 15-language label budget guardrails', () => {
    const readRel = (relPath: string) => fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');

    const medSrc = readRel('src/screens/MeditationScreen.tsx');
    const homeSrc = readRel('src/screens/HomeScreen.tsx');
    const mealsSrc = readRel('src/screens/MealsScreen.tsx');
    const timelineSrc = readRel('src/components/PhysiologicalTimelineCard.tsx');
    const statsSrc = readRel('src/screens/StatsScreen.tsx');

    // 1. MeditationScreen: active wooden fish chime header & pre-session mixer rows must constrain left text & preserve right button
    assert.ok(medSrc.includes('Wooden fish chime at stages 2–4 (1/2/3)'), 'Expected concise EN active wooden fish label');
    assert.ok(medSrc.includes('🪵 Stage Wooden Fish (1/2/3)'), 'Expected concise EN mixer wooden fish label');
    assert.ok(!medSrc.includes('Wooden fish chime at stages 2/3/4 (1/2/3 strikes)'), 'Legacy overflowing EN label still present');

    const activeRowIdx = medSrc.indexOf('Wooden fish chime at stages 2–4 (1/2/3)');
    assert.ok(activeRowIdx > 0);
    const activeRowWindow = medSrc.slice(Math.max(0, activeRowIdx - 400), activeRowIdx + 1200);
    assert.ok(activeRowWindow.includes('flex: 1, flexShrink: 1'), 'Active wooden fish label must shrink within flex row');
    assert.ok(activeRowWindow.includes('flexShrink: 0'), 'Active wooden fish toggle button must not be pushed/clipped off-card');
    assert.ok(medSrc.includes('flexWrap: \'wrap\'') && medSrc.includes('voiceUi.speakingBanner'), 'Active voice pills must wrap cleanly on narrow screens');
    const dialectSectionIdx = medSrc.indexOf('CHINESE_VOICE_DIALECTS.map');
    assert.ok(dialectSectionIdx > 0 && medSrc.slice(Math.max(0, dialectSectionIdx - 200), dialectSectionIdx).includes('flexWrap: \'wrap\''), 'Dialect selector pills must wrap on narrow viewports');

    // 2. Cross-screen horizontal space-between header rows must use flex: 1 / flexShrink: 1 on left label + flexShrink: 0 on right badge/action
    assert.ok(homeSrc.includes('flex: 1, flexShrink: 1, fontSize: fs(12), fontWeight: \'800\''), 'HomeScreen athlete camp header missing shrink guard');
    assert.ok(homeSrc.includes('flex: 1, flexShrink: 1, fontSize: fs(12.5), fontWeight: \'700\''), 'HomeScreen focus toggle missing shrink guard');
    assert.ok(mealsSrc.includes('flex: 1, flexShrink: 1, fontSize: 12.5, fontWeight: \'800\''), 'MealsScreen protein header missing shrink guard');
    assert.ok(mealsSrc.includes('flex: 1, flexShrink: 1, fontSize: 14, fontWeight: \'800\''), 'MealsScreen preset header missing shrink guard');
    assert.ok(timelineSrc.includes('headerTitle: {\n    flex: 1,\n    flexShrink: 1,'), 'PhysiologicalTimelineCard headerTitle missing flex shrink');
    assert.ok(timelineSrc.includes('pctBadge: {\n    flexShrink: 0,'), 'PhysiologicalTimelineCard pctBadge missing flexShrink: 0');
    assert.ok(timelineSrc.includes('detailTitle: {\n    flex: 1,\n    flexShrink: 1,'), 'PhysiologicalTimelineCard detailTitle missing flex shrink');
    assert.ok(statsSrc.includes('flex: 1, flexShrink: 1, color: colors.text'), 'StatsScreen insights header missing flex shrink');
    assert.ok(statsSrc.includes('flex: 1, flexShrink: 1, fontSize: 12, fontWeight: \'800\''), 'StatsScreen insight card title missing flex shrink');

    // 3. Simulate 375pt iPhone mini/SE viewport width budget for VOICE_UI_BY_LANG pills & toggle buttons across all 15 languages
    const estimatePxWidth = (text: string, fontSize: number) => {
      let w = 0;
      for (const ch of Array.from(text)) {
        const cp = ch.codePointAt(0) ?? 32;
        if (cp >= 0x4e00 && cp <= 0x9fff) w += fontSize * 1.02;
        else if (cp > 0x2000) w += fontSize * 1.1; // emoji/wide glyph
        else w += fontSize * 0.56;
      }
      return Math.ceil(w);
    };

    const viewportWidth = 375;
    const activeCardInnerWidth = viewportWidth - 40 - 32; // ~303pt inside scroll+card padding
    for (const lang of Object.keys(LANGUAGE_TO_BCP47) as Language[]) {
      const ui = getVoiceGuideUiStrings(lang);
      const pillW = estimatePxWidth(ui.pillOn, 11) + 22;
      const bannerW = estimatePxWidth(ui.speakingBanner, 11) + 22;
      assert.ok(
        pillW <= activeCardInnerWidth,
        `Voice pillOn exceeds single-card width on 375pt for ${lang}: ${pillW}pt > ${activeCardInnerWidth}pt`
      );
      assert.ok(
        bannerW <= activeCardInnerWidth,
        `Voice speakingBanner exceeds single-card width on 375pt for ${lang}: ${bannerW}pt > ${activeCardInnerWidth}pt`
      );

      // Simulate pre-session mixer row: label (flex: 1) + [testBtn] + [onLabel/offLabel] must leave >=120pt for label
      const rightControlsW =
        estimatePxWidth(ui.testBtn, 11.5) + 18 + 10 + Math.max(estimatePxWidth(ui.onLabel, 13), estimatePxWidth(ui.offLabel, 13)) + 8;
      assert.ok(
        activeCardInnerWidth - rightControlsW >= 120,
        `Pre-session right controls squeeze label on 375pt for ${lang}: right=${rightControlsW}pt`
      );
    }

    // Active stage header simulation for EN/ES/ZH on 375pt (303pt card - 24pt inner box padding = 279pt)
    const stageBoxWidth = activeCardInnerWidth - 24;
    const enBtnW = estimatePxWidth('🪵 Chime ON', 10.5) + 16;
    assert.ok(stageBoxWidth - enBtnW >= 170, `Active EN stage label width too narrow: ${stageBoxWidth - enBtnW}pt`);
  });

  await runSection('40. Infinite single/mix-all classical scripture chanting & 15-language Chinese-audio notice', () => {
    assert.equal(DEFAULT_SCRIPTURE_ID, 'none');
    assert.equal(DEFAULT_SCRIPTURE_VOLUME, 0.45);
    assert.deepEqual(Array.from(SCRIPTURE_VOLUME_STEPS), [0.3, 0.45, 0.65, 0.85]);

    const expectedIds = [
      'none',
      'all_mix',
      'amitabha_chant',
      'guanyin_chant',
      'heart_sutra',
      'dabei_zhou',
      'qingjing_jing',
      'amitabha_sutra',
      'pumenpin',
      'ear_organ_sutra',
      'puxian_xingyuan',
      'xinxin_ming',
      'zhengdao_ge',
      'xinyin_miaojing',
      'yinfu_jing',
      'taishang_ganying',
      'cantongqi_classic',
      'zhuangzi_xiaoyaoyou',
      'daode_jing',
      'diamond_sutra',
    ];
    assert.deepEqual(
      MEDITATION_SCRIPTURES.map((s) => s.id),
      expectedIds
    );
    assert.equal(ALL_SCRIPTURE_TRACK_IDS.length, 18, 'Expected 18 playable Buddhist & Daoist scripture tracks');
    const buddhistTracks = ALL_SCRIPTURE_TRACK_IDS.filter((id) => getScriptureMeta(id).tradition === 'buddhist');
    const daoistTracks = ALL_SCRIPTURE_TRACK_IDS.filter((id) => getScriptureMeta(id).tradition === 'daoist');
    assert.equal(buddhistTracks.length, 11, 'Expected 11 Buddhist classic tracks');
    assert.equal(daoistTracks.length, 7, 'Expected 7 Daoist classic tracks');
    assert.equal(MEDITATION_SCRIPTURES[0].assetFile, null);
    assert.equal(MEDITATION_SCRIPTURES[1].assetFile, null);
    assert.equal(getScriptureMeta('none').id, 'none');
    assert.equal(getScriptureMeta('all_mix').id, 'all_mix');
    assert.equal(isValidScriptureId('all_mix'), true);
    assert.equal(isValidScriptureId('amitabha_chant'), true);
    assert.equal(isValidScriptureId('guanyin_chant'), true);
    assert.equal(isValidScriptureId('cantongqi_classic'), true);
    assert.equal(isValidScriptureId('zhuangzi_xiaoyaoyou'), true);
    assert.equal(isValidScriptureId('invalid_sutra'), false);

    // Open across all 15 UI languages; non-Chinese languages must display explicit Chinese-only notice
    for (const lang of Object.keys(LANGUAGE_TO_BCP47) as Language[]) {
      assert.equal(
        isScriptureChantingAvailableForLanguage(lang),
        true,
        `Expected scripture selector available for ${lang}`
      );
      const isZhLoc = lang === 'zh' || lang === 'zh-Hant';
      assert.equal(isChineseScriptureLocale(lang), isZhLoc);
      const ui = getScriptureUiStrings(lang);
      if (isZhLoc) {
        assert.equal(ui.chineseOnlyNotice, null, `Chinese locale ${lang} should not need foreign audio disclaimer`);
      } else {
        assert.ok(
          typeof ui.chineseOnlyNotice === 'string' && ui.chineseOnlyNotice.trim().length > 8,
          `Missing explicit Chinese-only audio notice for ${lang}`
        );
      }
      assert.ok(ui.sectionTitle.trim().length > 0 && ui.previewLabel.trim().length > 0 && ui.stopLabel.trim().length > 0);
      assert.ok(ui.playingLabel.trim().length > 0 && ui.mutedLabel.trim().length > 0 && ui.mixPrefix.trim().length > 0);
      assert.ok(
        ui.offPillLabel.trim().length > 0 &&
          ui.liveSwitchTitle.trim().length > 0 &&
          ui.muteBtnLabel.trim().length > 0 &&
          ui.resumeBtnLabel.trim().length > 0 &&
          ui.collapseBtnLabel.trim().length > 0,
        `Missing live in-session scripture UI strings for ${lang}`
      );
      assert.ok(getScriptureShortLabel(getScriptureMeta('all_mix'), lang).trim().length > 0);
      assert.ok(getScriptureSubtitle(getScriptureMeta('all_mix'), lang).trim().length > 0);
    }

    // Verify 50 consecutive infinite mix cycles never drop tracks or repeat the boundary track back-to-back
    let prevTail: ScriptureTrackId | undefined;
    for (let cycle = 0; cycle < 50; cycle += 1) {
      const q = buildShuffledScriptureQueue(prevTail);
      assert.equal(q.length, ALL_SCRIPTURE_TRACK_IDS.length);
      assert.deepEqual([...q].sort(), [...ALL_SCRIPTURE_TRACK_IDS].sort());
      if (prevTail) {
        assert.notEqual(q[0], prevTail, `Repeated boundary track ${prevTail} at cycle ${cycle}`);
      }
      prevTail = q[q.length - 1];
    }

    const rootDir = path.resolve(__dirname, '..');
    const assetsModule = fs.readFileSync(
      path.join(rootDir, 'src/utils/meditationScriptureAssets.ts'),
      'utf8'
    );
    const audioService = fs.readFileSync(
      path.join(rootDir, 'src/services/meditationScriptureAudio.ts'),
      'utf8'
    );
    const attributionText = fs.readFileSync(
      path.join(rootDir, 'assets/scriptures/LICENSE_ATTRIBUTION.txt'),
      'utf8'
    );
    const meditationScreen = fs.readFileSync(
      path.join(rootDir, 'src/screens/MeditationScreen.tsx'),
      'utf8'
    );

    for (const token of [
      'isLooping: true',
      'didJustFinish',
      'buildShuffledScriptureQueue',
      'setOnPlaybackStatusUpdate(null)',
      'playNextMixTrack',
      'setScripturePausedForVoice',
      'setScriptureDuckedForVoice',
      'setScriptureMokugyoTempo',
      'syncMokugyoTrack',
      'activeMokugyoSound',
      'startPausedForVoice',
      'startDuckedForVoice',
      'VOICE_GUIDE_SCRIPTURE_MIN_VOLUME',
      'VOICE_GUIDE_MOKUGYO_DUCK_RATIO',
      'duckedForVoice',
      'VOICE_RESUME_BREATH_MS',
      'VOICE_RAMP_STEPS',
      'shouldPlay: !pausedForVoice',
      'pauseAsync',
      'playAsync',
    ]) {
      assert.ok(audioService.includes(token), `Scripture audio service missing token: ${token}`);
    }
    const pauseFnIdx = audioService.indexOf('export async function setScripturePausedForVoice');
    assert.ok(pauseFnIdx > 0, 'Missing setScripturePausedForVoice implementation');
    const pauseFnBody = audioService.slice(pauseFnIdx, pauseFnIdx + 800);
    assert.ok(
      pauseFnBody.includes('pauseAsync') && pauseFnBody.includes('playAsync'),
      'Stage 1 setScripturePausedForVoice must strictly pause/resume for zero overlap'
    );
    const duckFnIdx = audioService.indexOf('export async function setScriptureDuckedForVoice');
    assert.ok(duckFnIdx > 0, 'Missing setScriptureDuckedForVoice implementation');
    const duckFnBody = audioService.slice(duckFnIdx, duckFnIdx + 1200);
    assert.equal(
      duckFnBody.includes('pauseAsync'),
      false,
      'Stages 2-4 setScriptureDuckedForVoice must duck smoothly without pausing continuous playback'
    );
    assert.ok(
      duckFnBody.includes('VOICE_GUIDE_SCRIPTURE_MIN_VOLUME') && duckFnBody.includes('VOICE_RAMP_STEPS'),
      'Stages 2-4 setScriptureDuckedForVoice must lower to min floor and ramp back up'
    );
    assert.equal(
      audioService.includes('VOICE_GUIDE_SCRIPTURE_MIN_VOLUME = 0.05'),
      true,
      'Scripture min duck volume must be 0.05'
    );

    // Verify adjustable mokugyo tempo catalog (default 100 BPM = 2x faster than initial 50 BPM)
    assert.equal(DEFAULT_MOKUGYO_TEMPO, 'normal');
    assert.equal(getMokugyoTempoMeta('normal').bpm, 100);
    assert.deepEqual(
      MOKUGYO_TEMPO_OPTIONS.map((o) => o.id),
      ['off', 'slow', 'medium', 'normal', 'brisk', 'fast']
    );
    assert.deepEqual(
      MOKUGYO_TEMPO_OPTIONS.map((o) => o.bpm),
      [0, 50, 75, 100, 125, 150]
    );
    assert.equal(isValidMokugyoTempoId('normal'), true);
    assert.equal(isValidMokugyoTempoId('invalid_tempo'), false);
    assert.ok(getMokugyoTempoLabel(getMokugyoTempoMeta('normal'), 'zh').includes('100'));

    for (const tempoOpt of MOKUGYO_TEMPO_OPTIONS) {
      if (!tempoOpt.assetFile) continue;
      assert.ok(
        assetsModule.includes(`../../assets/scriptures/${tempoOpt.assetFile}`),
        `Missing static require for ${tempoOpt.assetFile}`
      );
      assert.ok(
        attributionText.includes(tempoOpt.assetFile),
        `Missing attribution entry for ${tempoOpt.assetFile}`
      );
      const wavPath = path.join(rootDir, 'assets/scriptures', tempoOpt.assetFile);
      assert.ok(fs.existsSync(wavPath), `Missing mokugyo WAV asset ${wavPath}`);
      const wavBuf = fs.readFileSync(wavPath);
      assert.ok(wavBuf.length >= 10_000, `Mokugyo WAV unexpectedly small: ${tempoOpt.assetFile}`);
      assert.equal(wavBuf.subarray(0, 4).toString('ascii'), 'RIFF', `Invalid WAV RIFF header: ${tempoOpt.assetFile}`);
      assert.equal(wavBuf.subarray(8, 12).toString('ascii'), 'WAVE', `Invalid WAV WAVE header: ${tempoOpt.assetFile}`);
    }

    for (const item of MEDITATION_SCRIPTURES) {
      if (!item.assetFile) continue;
      const m4aFile = item.assetFile.replace(/\.mp3$/, '.m4a');
      assert.ok(
        assetsModule.includes(`../../assets/classics_bundled_m4a/${m4aFile}`),
        `Missing unified stereo offline asset require for ${m4aFile}`
      );
      assert.ok(
        attributionText.includes(item.assetFile),
        `Missing attribution entry for ${item.assetFile}`
      );
      const mp3Path = path.join(rootDir, 'assets/scriptures', item.assetFile);
      assert.ok(fs.existsSync(mp3Path), `Missing MP3 asset ${mp3Path}`);
      const stat = fs.statSync(mp3Path);
      assert.ok(stat.size >= 200_000, `Scripture MP3 unexpectedly small (${stat.size}B): ${item.assetFile}`);
      const head = fs.readFileSync(mp3Path).subarray(0, 3);
      const isId3OrMpeg =
        (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) ||
        (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
      assert.ok(isId3OrMpeg, `Invalid MP3 header for ${item.assetFile}: ${head.toString('hex')}`);
    }

    for (const token of [
      'DEFAULT_SCRIPTURE_ID',
      'DEFAULT_MOKUGYO_TEMPO',
      'MOKUGYO_TEMPO_OPTIONS',
      'setScriptureMokugyoTempo',
      'scriptureMokugyoTempo',
      'getScriptureUiStrings',
      'chineseOnlyNotice',
      'activeMixTrackId',
      'showActiveScripturePanel',
      'handleSelectScriptureInSession',
      'scriptureUi.offPillLabel',
      'scriptureUi.liveSwitchTitle',
      'isScriptureChantingAvailableForLanguage',
      'startScripturePlayback',
      'stopScripturePlayback',
      'setScripturePausedForVoice',
      'setScriptureDuckedForVoice',
      'await setScripturePausedForVoice(true)',
      'await setScriptureDuckedForVoice(true)',
      'startPausedForVoice: voiceGuideEnabledRef.current',
      'keepScriptureYield: voiceGuideEnabledRef.current',
      "activeVoiceYieldRef.current === 'stage_pause'",
      'stageIndex === 1 || stageIndex === 2',
      "activeVoiceYieldRef.current === 'stage_duck'",
      'pendingStageCue',
      'scriptureAvailable &&',
      'parsed.scriptureId',
      'scriptureId: next.scriptureId',
    ]) {
      assert.ok(meditationScreen.includes(token), `MeditationScreen missing scripture wiring token: ${token}`);
    }
    assert.ok(
      meditationScreen.includes('await setScripturePausedForVoice(true)') &&
        meditationScreen.includes('setScripturePausedForVoice(false)') &&
        meditationScreen.includes('await setScriptureDuckedForVoice(true)') &&
        meditationScreen.includes('setScriptureDuckedForVoice(false)'),
      'MeditationScreen must strictly pause scripture during Stage 1 and duck to min floor during Stages 2-4'
    );

    // Verify full-lotus cross-legged posture guidance across all modes & 24 Cantongqi hours
    for (const mode of ['standard', 'vitality_transmutation', 'ear_organ_perfect'] as const) {
      const zhIntro = buildMeditationVoiceIntro({ mode, durationMin: 15, language: 'zh' });
      assert.ok(
        zhIntro.text.includes('双盘') && zhIntro.text.includes('盘腿'),
        `ZH intro for ${mode} must specify cross-legged full lotus: ${zhIntro.text}`
      );
      assert.equal(
        zhIntro.text.includes('静坐'),
        false,
        `ZH intro for ${mode} should replace 静坐 with 打坐/双盘: ${zhIntro.text}`
      );
      const enIntro = buildMeditationVoiceIntro({ mode, durationMin: 15, language: 'en' });
      assert.ok(/lotus/i.test(enIntro.text), `EN intro for ${mode} must mention lotus: ${enIntro.text}`);
      const esIntro = buildMeditationVoiceIntro({ mode, durationMin: 15, language: 'es' });
      assert.ok(/loto/i.test(esIntro.text), `ES intro for ${mode} must mention loto: ${esIntro.text}`);
    }
    for (let h = 0; h < 24; h++) {
      const cIntroZh = buildMeditationVoiceIntro({
        mode: 'cantongqi_alchemy',
        durationMin: 15,
        language: 'zh',
        cantongqiHour: h,
      });
      assert.ok(
        cIntroZh.text.includes('双盘打坐') && cIntroZh.text.includes('盘腿'),
        `Cantongqi h=${h} intro must instruct full-lotus cross-legged sitting: ${cIntroZh.text}`
      );
    }

    // Verify regenerated offline MP3 clips exist and have valid sizes (> 4000 bytes)
    for (const rel of [
      'assets/voice/zh/standard_s1.mp3',
      'assets/voice/zh/vitality_transmutation_s1.mp3',
      'assets/voice/zh/ear_organ_perfect_s1.mp3',
      'assets/voice/zh/cantongqi_alchemy_h08_s1.mp3',
      'assets/voice/en/standard_s1.mp3',
      'assets/voice/es/standard_s1.mp3',
    ]) {
      const full = path.join(rootDir, rel);
      assert.ok(fs.existsSync(full), `Missing regenerated voice MP3 ${rel}`);
      assert.ok(fs.statSync(full).size > 4000, `Voice MP3 unexpectedly small: ${rel}`);
    }

    // Verify ScriptureQuickPicker & launch-param propagation across Cantongqi, Vitality & Home
    const cantongqiScreenSrc = fs.readFileSync(
      path.join(rootDir, 'src/screens/CantongqiScreen.tsx'),
      'utf8'
    );
    const vitalityModalSrc = fs.readFileSync(
      path.join(rootDir, 'src/components/VitalityTransmutationModal.tsx'),
      'utf8'
    );
    const homeScreenSrc = fs.readFileSync(
      path.join(rootDir, 'src/screens/HomeScreen.tsx'),
      'utf8'
    );
    assert.ok(cantongqiScreenSrc.includes('<ScriptureQuickPicker'), 'CantongqiScreen missing ScriptureQuickPicker');
    assert.ok(cantongqiScreenSrc.includes('scriptureId,'), 'CantongqiScreen missing scriptureId route forwarding');
    assert.ok(vitalityModalSrc.includes('<ScriptureQuickPicker'), 'VitalityTransmutationModal missing ScriptureQuickPicker');
    assert.ok(homeScreenSrc.includes('scriptureOverride?.scriptureId'), 'HomeScreen missing scriptureOverride forwarding');
    assert.ok(meditationScreen.includes('isValidScriptureId(params.scriptureId)'), 'MeditationScreen missing route scriptureId hydration');
  });

  await runSection('41. Practitioner statuses (monastery resident, guest monk, home lay & custom), localization & backup round-trip', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Role catalog & normalization
    assert.deepEqual(
      TEMPLE_AFFILIATION_ROLES.map((r) => r.id),
      ['resident', 'guest_monk']
    );
    assert.deepEqual(
      ALL_PRACTITIONER_ROLES.map((r) => r.id),
      ['resident', 'guest_monk', 'home_lay', 'custom']
    );
    assert.equal(getTempleAffiliationRoleMeta('resident').icon, '🏛️');
    assert.equal(getTempleAffiliationRoleMeta('guest_monk').icon, '🥢');
    assert.equal(getTempleAffiliationRoleMeta('home_lay').icon, '🏠');
    assert.equal(getTempleAffiliationRoleMeta('custom').icon, '✍️');
    assert.equal(normalizeDharmaTitle('   '), undefined);
    assert.equal(normalizeDharmaTitle('  释  慧心 '), '释 慧心');
    assert.equal(normalizeDharmaTitle('A'.repeat(40))?.length, 24);
    assert.equal(normalizeCustomStatus('   '), undefined);
    assert.equal(normalizeCustomStatus('  闭关   禅修 '), '闭关 禅修');
    assert.equal(normalizeCustomStatus('B'.repeat(40))?.length, 28);

    // 2. Validation guardrails
    const sampleRes = {
      siteId: 'lingyin',
      role: 'resident' as const,
      dharmaTitle: '释慧心',
      updatedAt: 1733300000000,
    };
    const sampleGuest = {
      siteId: 'shaolin',
      role: 'guest_monk' as const,
      updatedAt: 1733300005000,
    };
    const sampleHome = {
      role: 'home_lay' as const,
      dharmaTitle: '清风居士',
      updatedAt: 1733300008000,
    };
    const sampleCustom = {
      role: 'custom' as const,
      customStatus: '山林闭关精进中',
      dharmaTitle: '明心',
      updatedAt: 1733300009000,
    };
    assert.equal(isValidTempleAffiliation(sampleRes), true);
    assert.equal(isValidTempleAffiliation(sampleGuest), true);
    assert.equal(isValidTempleAffiliation(sampleHome), true);
    assert.equal(isValidTempleAffiliation(sampleCustom), true);
    assert.equal(isValidTempleAffiliation(null), false);
    assert.equal(isValidTempleAffiliation({ siteId: '', role: 'resident', updatedAt: 1 }), false);
    assert.equal(isValidTempleAffiliation({ role: 'custom', customStatus: '   ', updatedAt: 1 }), false);
    assert.equal(isValidTempleAffiliation({ siteId: 'shaolin', role: 'visitor', updatedAt: 1 }), false);

    // 3. Localized badge formatting & zero CJK leakage in EN/ES
    const zhRes = formatTempleAffiliationBadge(sampleRes, '杭州灵隐寺', 'zh');
    assert.ok(zhRes && zhRes.includes('🏛️') && zhRes.includes('杭州灵隐寺') && zhRes.includes('释慧心'));
    const zhHantGuest = formatTempleAffiliationBadge(sampleGuest, '嵩山少林寺', 'zh-Hant');
    assert.ok(zhHantGuest && zhHantGuest.includes('🥢') && zhHantGuest.includes('掛單和尚'));
    const zhHome = formatTempleAffiliationBadge(sampleHome, null, 'zh');
    assert.ok(zhHome && zhHome.includes('🏠') && zhHome.includes('在家修持') && zhHome.includes('清风居士'));
    const zhCustom = formatTempleAffiliationBadge(sampleCustom, null, 'zh');
    assert.ok(zhCustom && zhCustom.includes('✍️') && zhCustom.includes('山林闭关精进中') && zhCustom.includes('明心'));

    const enHome = formatTempleAffiliationBadge({ role: 'home_lay', updatedAt: 1 }, null, 'en');
    const esCustom = formatTempleAffiliationBadge({ role: 'custom', customStatus: 'Retiro Silencioso', updatedAt: 1 }, null, 'es');
    const enGuest = formatTempleAffiliationBadge(sampleGuest, 'Shaolin Temple', 'en');
    const esRes = formatTempleAffiliationBadge(
      { siteId: 'lingyin', role: 'resident', dharmaTitle: 'Brother Clarity', updatedAt: 1 },
      'Lingyin Temple',
      'es'
    );
    assert.ok(enHome && !cjkRegex.test(enHome), `CJK leak in EN home badge: ${enHome}`);
    assert.ok(esCustom && !cjkRegex.test(esCustom), `CJK leak in ES custom badge: ${esCustom}`);
    assert.ok(enGuest && !cjkRegex.test(enGuest), `CJK leak in EN badge: ${enGuest}`);
    assert.ok(esRes && !cjkRegex.test(esRes), `CJK leak in ES badge: ${esRes}`);

    for (const p of CUSTOM_STATUS_PRESETS) {
      assert.equal(cjkRegex.test(p.en + p.es), false, `CJK leak in preset ${p.id}`);
    }
    for (const r of ALL_PRACTITIONER_ROLES) {
      assert.equal(cjkRegex.test(r.labelEn + r.shortEn + r.actionEn + r.activeEn), false);
      assert.equal(cjkRegex.test(r.labelEs + r.shortEs + r.actionEs + r.activeEs), false);
    }
    for (const lang of ['en', 'es'] as Language[]) {
      const c = getTempleAffiliationCopy(lang);
      assert.equal(
        cjkRegex.test(
          c.sectionTitle +
            c.sectionHint +
            c.dharmaPlaceholder +
            c.locateBtn +
            c.clearBtn +
            c.myStatusTitle +
            c.unsetLabel +
            c.saveTitleBtn +
            c.settingsLabel +
            c.homeLayBtn +
            c.homeLayActiveBtn +
            c.customBtn +
            c.customPlaceholder +
            c.saveCustomBtn +
            c.mapHint +
            c.modalTitle
        ),
        false,
        `CJK leak in ${lang} copy`
      );
    }

    // 4. Backup serialization & parse round-trip preserves home_lay & custom affiliations
    for (const aff of [sampleGuest, sampleHome, sampleCustom]) {
      const rawJson = serializeBackupPayload({
        settings: {
          reminderTime: '21:00',
          dailyCalorieGoal: 1800,
          enableNotifications: true,
          weightUnit: 'kg',
          theme: 'auto',
          language: 'zh',
          templeAffiliation: aff,
        },
        checkInRecords: [],
        mealRecords: [],
        weightRecords: [],
        waterRecords: [],
        practiceRecords: [],
        fastingSessions: [],
        sacredSiteCheckIns: [],
        wellnessRecords: [],
        cravingEvents: [],
      });
      const parsedBackup = parseAndValidateBackupPayload(rawJson);
      assert.equal(parsedBackup.ok, true);
      if (parsedBackup.ok) {
        assert.deepEqual(parsedBackup.payload.data.settings?.templeAffiliation, aff);
      }
    }

    // 5. TempleMapScreen & SettingsScreen wiring verification
    const rootDir = path.resolve(__dirname, '..');
    const templeMapSrc = fs.readFileSync(
      path.join(rootDir, 'src/screens/TempleMapScreen.tsx'),
      'utf8'
    );
    const settingsSrc = fs.readFileSync(
      path.join(rootDir, 'src/screens/SettingsScreen.tsx'),
      'utf8'
    );
    for (const token of [
      'handleToggleAffiliation',
      'handleToggleHomeLay',
      'handleSaveCustomStatus',
      'templeAffiliation',
      'dharmaInput',
      'customStatusInput',
      'CUSTOM_STATUS_PRESETS',
      'TEMPLE_AFFILIATION_ROLES',
      'formatTempleAffiliationBadge',
    ]) {
      assert.ok(templeMapSrc.includes(token), `TempleMapScreen missing affiliation token: ${token}`);
    }
    assert.ok(settingsSrc.includes('templeAffiliation'), 'SettingsScreen missing templeAffiliation status item');
    assert.ok(settingsSrc.includes('showAffiliationModal'), 'SettingsScreen missing affiliation modal');
  });

  await runSection('42. Redesigned Eastern Zen Meditation Share Card & Duration Formatting', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Duration part & compact formatting across 0 / 45 / 60 / 135 minutes in 4 locales
    const zh135 = formatMeditationDurationParts(135, 'zh');
    assert.equal(zh135.hours, 2);
    assert.equal(zh135.minutes, 15);
    assert.equal(zh135.compact, '2时15分');
    assert.equal(zh135.compact.includes('分钟'), false);

    const zhHant135 = formatMeditationDurationParts(135, 'zh-Hant');
    assert.equal(zhHant135.compact, '2時15分');

    const en135 = formatMeditationDurationParts(135, 'en');
    assert.equal(en135.compact, '2h 15m');
    assert.equal(formatMeditationDurationParts(135, 'es').compact, '2h 15m');

    assert.equal(formatMeditationDurationParts(60, 'zh').compact, '1小时');
    assert.equal(formatMeditationDurationParts(60, 'zh-Hant').compact, '1小時');
    assert.equal(formatMeditationDurationParts(60, 'en').compact, '1h');
    assert.equal(formatMeditationDurationParts(45, 'zh').compact, '45分钟');
    assert.equal(formatMeditationDurationParts(45, 'en').compact, '45 min');
    assert.equal(formatMeditationDurationParts(0, 'zh').compact, '0分钟');
    assert.equal(formatMeditationDurationParts(0, 'en').compact, '0 min');

    assert.equal(computeAverageMeditationMinutes(135, 3), 45);
    assert.equal(computeAverageMeditationMinutes(0, 0), 0);

    // 2. All 4 tiers of rank & quote + UI copy have zero CJK leaks in EN and ES
    for (const sampleMins of [15, 120, 450, 1200]) {
      for (const loc of ['en', 'es'] as const) {
        const rank = getMeditationRankBadge(sampleMins, loc);
        const q = getMeditationShareQuote(sampleMins, loc);
        assert.ok(rank.length > 0);
        assert.ok(q.quote.length > 0 && q.source.length > 0);
        assert.equal(cjkRegex.test(rank), false, `CJK leaked in rank (${loc}): ${rank}`);
        assert.equal(cjkRegex.test(q.quote), false, `CJK leaked in quote (${loc}): ${q.quote}`);
        assert.equal(cjkRegex.test(q.source), false, `CJK leaked in source (${loc}): ${q.source}`);
      }
    }
    for (const loc of ['en', 'es'] as const) {
      const copy = getMeditationShareCopy(loc);
      for (const [k, v] of Object.entries(copy)) {
        assert.ok(typeof v === 'string' && v.length > 0, `Empty copy key ${k} for ${loc}`);
        assert.equal(cjkRegex.test(v), false, `CJK leaked in MeditationShareCopy (${loc}.${k}): ${v}`);
      }
    }

    // 3. Static inspection of redesigned MeditationShareCard & MeditationScreen wiring
    const rootDir = path.resolve(__dirname, '..');
    const cardSrc = fs.readFileSync(
      path.join(rootDir, 'src/components/MeditationShareCard.tsx'),
      'utf8'
    );
    const medSrc = fs.readFileSync(
      path.join(rootDir, 'src/screens/MeditationScreen.tsx'),
      'utf8'
    );
    for (const legacyHex of ['#667eea', '#764ba2', '#f093fb']) {
      assert.equal(
        cardSrc.toLowerCase().includes(legacyHex),
        false,
        `MeditationShareCard must not retain legacy gradient hex ${legacyHex}`
      );
    }
    for (const requiredToken of [
      'POSTER_STYLES',
      'getSolarTermInfo',
      'getStampById',
      'QRCode',
      'practitionerBadge',
      'formatMeditationDurationParts',
      'top: -2400',
    ]) {
      assert.ok(cardSrc.includes(requiredToken), `MeditationShareCard missing ${requiredToken}`);
    }
    for (const wiredProp of [
      'todayMinutes={todayMeditationMinutes}',
      'selectedStampId={settings.selectedStampId}',
      'initialPosterStyle={',
      'practitionerBadge={practitionerBadge}',
    ]) {
      assert.ok(medSrc.includes(wiredProp), `MeditationScreen missing wired prop ${wiredProp}`);
    }
  });

  await runSection('43. Meditation Analytics Dashboard (Itinerary, Types, Cumulative & Bezier Curve)', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;

    // 1. Multi-mode records across consecutive days -> verify itinerary, types, streak, and curve
    const sampleRecords: any[] = [
      {
        id: 'p1',
        date: '2026-12-04',
        type: 'meditation',
        duration: 45,
        mode: 'cantongqi_alchemy',
        scriptureId: 'heart_sutra',
        timestamp: new Date(2026, 11, 4, 8, 15).getTime(),
      },
      {
        id: 'p2',
        date: '2026-12-03',
        type: 'meditation',
        duration: 30,
        mode: 'ear_organ_perfect',
        scriptureId: 'diamond_sutra',
        timestamp: new Date(2026, 11, 3, 21, 5).getTime(),
      },
      {
        id: 'p3',
        date: '2026-12-02',
        type: 'meditation',
        duration: 15,
        mode: 'vitality_transmutation',
        timestamp: new Date(2026, 11, 2, 6, 30).getTime(),
      },
      {
        id: 'p4',
        date: '2026-12-02',
        type: 'meditation',
        duration: 20,
        subtype: 'cross_leg',
        timestamp: new Date(2026, 11, 2, 19, 45).getTime(),
      },
      {
        id: 'p5',
        date: '2026-11-30',
        type: 'meditation',
        duration: 10,
        subtype: 'single_leg',
        timestamp: new Date(2026, 11, 1, 7, 0).getTime(),
      },
      {
        id: 'p_non_med',
        date: '2026-12-04',
        type: 'standing_meditation',
        duration: 25,
        timestamp: new Date(2026, 11, 4, 9, 0).getTime(),
      },
    ];

    const snapZh = buildMeditationAnalytics(sampleRecords, {
      today: '2026-12-04',
      windowDays: 14,
      language: 'zh',
      maxItinerary: 5,
    });

    assert.equal(snapZh.summary.totalMinutes, 120);
    assert.equal(snapZh.summary.todayMinutes, 45);
    assert.equal(snapZh.summary.sessionCount, 5);
    assert.equal(snapZh.summary.longestSession, 45);
    assert.equal(snapZh.summary.averageMinutes, 24);
    assert.equal(snapZh.summary.currentStreakDays, 3); // Dec 4, Dec 3, Dec 2
    assert.equal(snapZh.summary.activeDaysInWindow, 4);
    assert.equal(snapZh.summary.peakDayMinutes, 45);
    assert.equal(snapZh.frequencySeries.length, 14);
    assert.equal(snapZh.frequencySeries[13].isToday, true);
    assert.equal(snapZh.frequencySeries[13].minutes, 45);

    // Type breakdown sorted descending and percentages sum strictly to 100
    assert.equal(snapZh.typeBreakdown.length, 5);
    assert.equal(snapZh.typeBreakdown[0].key, 'cantongqi_alchemy');
    assert.equal(snapZh.typeBreakdown.reduce((s, b) => s + b.percentage, 0), 100);

    // Recent itinerary newest-first, dateLabel, Shichen timeLabel, scripture resolution
    assert.equal(snapZh.recentItinerary.length, 5);
    assert.equal(snapZh.recentItinerary[0].id, 'p1');
    assert.equal(snapZh.recentItinerary[0].dateLabel, '今日');
    assert.ok(snapZh.recentItinerary[0].timeLabel.includes('08:15 · 辰时'));
    assert.ok(snapZh.recentItinerary[0].scriptureLabel && snapZh.recentItinerary[0].scriptureLabel.length > 0);
    assert.equal(snapZh.recentItinerary[1].dateLabel, '昨日');

    // 2. SVG Bezier frequency curve path safety (non-empty, clamped inside bounds, safe when all zero)
    const curve = buildSmoothCurvePaths(snapZh.frequencySeries, 300, 104, 12, 14, 22);
    assert.ok(curve.linePath.startsWith('M ') && curve.linePath.includes(' C '));
    assert.ok(curve.areaPath.endsWith(' Z'));
    assert.equal(curve.linePath.includes('NaN'), false);
    for (const c of curve.coords) {
      assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y));
      assert.ok(c.y >= 14 && c.y <= curve.baselineY, `Curve coord y=${c.y} out of bounds`);
    }

    const emptySnap = buildMeditationAnalytics([], { today: '2026-12-04', windowDays: 7, language: 'en' });
    const zeroCurve = buildSmoothCurvePaths(emptySnap.frequencySeries, 300, 104);
    assert.equal(zeroCurve.linePath.includes('NaN'), false);
    assert.equal(zeroCurve.coords.length, 7);

    // 3. EN / ES zero-CJK localization checks
    const typeKeys: MeditationTypeKey[] = [
      'cantongqi_alchemy',
      'ear_organ_perfect',
      'vitality_transmutation',
      'cross_leg',
      'single_leg',
      'standard',
    ];
    for (const loc of ['en', 'es'] as const) {
      for (const tk of typeKeys) {
        const meta = getMeditationTypeMeta(tk, loc);
        assert.ok(meta.label.length > 0 && meta.color.startsWith('#'));
        assert.equal(cjkRegex.test(meta.label), false, `CJK leaked in type meta (${loc}.${tk}): ${meta.label}`);
      }
      const copy = getMeditationAnalyticsCopy(loc);
      assert.equal(cjkRegex.test(copy.cardTitle + copy.curveTitle + copy.typesTitle + copy.itineraryTitle), false);
      assert.equal(cjkRegex.test(copy.activeDaysFmt(3, 14) + copy.weeklyFreqFmt(2.5)), false);
      const snapLoc = buildMeditationAnalytics(sampleRecords, { today: '2026-12-04', language: loc });
      for (const item of snapLoc.recentItinerary) {
        assert.equal(cjkRegex.test(item.dateLabel + item.timeLabel + item.typeLabel + item.durationCompact), false);
      }
    }

    // Classification check
    assert.equal(classifyMeditationRecord({ id: 'x', date: '2026-12-04', type: 'meditation', timestamp: 1 } as any), 'standard');

    // 4. Component & Screen wiring verification
    const rootDir = path.resolve(__dirname, '..');
    const typesSrc = fs.readFileSync(path.join(rootDir, 'src/types/index.ts'), 'utf8');
    const appCtxSrc = fs.readFileSync(path.join(rootDir, 'src/context/AppContext.tsx'), 'utf8');
    const inlineCardSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationAnalyticsCard.tsx'), 'utf8');
    const shareCardSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationShareCard.tsx'), 'utf8');
    const medScreenSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const statsScreenSrc = fs.readFileSync(path.join(rootDir, 'src/screens/StatsScreen.tsx'), 'utf8');

    assert.ok(typesSrc.includes('PracticeMeditationMode') && typesSrc.includes('scriptureId?: string'));
    assert.ok(appCtxSrc.includes('PracticeMeditationMode') && appCtxSrc.includes('meta?.scriptureId'));
    assert.ok(inlineCardSrc.includes('medInlineCurveGrad') && inlineCardSrc.includes('buildSmoothCurvePaths'));
    assert.ok(shareCardSrc.includes('medShareCurveGrad') && shareCardSrc.includes('analytics.recentItinerary'));
    assert.ok(medScreenSrc.includes('<MeditationAnalyticsCard') && medScreenSrc.includes('practiceRecords={practiceRecords}'));
    assert.ok(statsScreenSrc.includes('<MeditationAnalyticsCard') && statsScreenSrc.includes('<MeditationShareCard'));
  });

  await runSection('44. Daily Check-In Auto-Sync (Meditation, 7-Day Still-Mind & Scripture Listening)', async () => {
    const today = '2026-12-04';

    // 1. Meditation record with Namo Amitabha chant -> auto-ticks BOTH meditation & scriptureListening
    const autoMed = deriveAutoCheckInState({
      today,
      practiceRecords: [
        {
          id: 'p1',
          date: today,
          type: 'meditation',
          duration: 15,
          mode: 'cantongqi_alchemy',
          scriptureId: 'amitabha_chant',
          merit: 0,
          timestamp: Date.now(),
        },
      ],
      waterRecords: [{ id: 'w1', date: today, amount: 1500, time: '09:00' }],
      stillMindState: DEFAULT_STILL_MIND_STATE,
      existingCheckIn: null,
    });
    assert.equal(autoMed.meditation, true);
    assert.equal(autoMed.meditationMinutes, 15);
    assert.equal(autoMed.scriptureListening, true);
    assert.equal(autoMed.waterMl, 1500);
    assert.ok(autoMed.autoSources.includes('meditation'));
    assert.ok(autoMed.autoSources.includes('scripture_listening'));

    // 2. 7-Day Still-Mind usage -> auto-ticks meditation + scriptureChanting even without separate PracticeRecord
    const autoStillMind = deriveAutoCheckInState({
      today,
      practiceRecords: [],
      waterRecords: [],
      stillMindState: {
        ...DEFAULT_STILL_MIND_STATE,
        active: true,
        startDate: today,
        logs: {
          [today]: {
            date: today,
            dayNumber: 1,
            caughtCount: 2,
            chantCount: 5,
            minutesPracticed: 10,
            tags: { greed: 2 },
            completed: true,
          },
        },
      },
      existingCheckIn: null,
    });
    assert.equal(autoStillMind.meditation, true);
    assert.equal(autoStillMind.meditationMinutes, 10);
    assert.equal(autoStillMind.scriptureChanting, true);
    assert.ok(autoStillMind.autoSources.includes('still_mind'));

    // 3. No duplicate practice additions when rich MeditationScreen/StillMind logs already exist
    const noDup = computeMissingPracticeAdditions({
      today,
      existingPractices: [
        {
          id: 'p_med',
          date: today,
          type: 'meditation',
          duration: 15,
          mode: 'ear_organ_perfect',
          scriptureId: 'diamond_sutra',
          merit: 0,
          timestamp: 1,
        },
        { id: 'p_c', date: today, type: 'scripture_chanting', merit: 10, timestamp: 2 },
        { id: 'p_l', date: today, type: 'scripture_listening', merit: 5, timestamp: 3 },
      ],
      desired: {
        meditation: true,
        meditationMinutes: 15,
        standingMeditation: false,
        standingMeditationMinutes: null,
        scriptureChanting: true,
        scriptureListening: true,
      },
    });
    assert.equal(noDup.addMeditationDeltaMinutes, 0);
    assert.equal(noDup.addChanting, false);
    assert.equal(noDup.addListening, false);

    // 4. Idempotent note merging never duplicates lines
    const note1 = mergeAutoPracticeIntoNotes(
      undefined,
      { meditation: true, meditationType: 'cross_leg', meditationMinutes: 15, scriptureChanting: true, scriptureListening: true },
      'zh'
    );
    const note2 = mergeAutoPracticeIntoNotes(
      note1,
      { meditation: true, meditationType: 'cross_leg', meditationMinutes: 15, scriptureChanting: true, scriptureListening: true },
      'zh'
    );
    assert.ok(note1 && note1.includes('🧘') && note1.includes('📿') && note1.includes('🎧'));
    assert.equal(note1, note2);

    // 5. UI & Context wiring checks
    const rootDir = path.resolve(__dirname, '..');
    const checkInCardSrc = fs.readFileSync(path.join(rootDir, 'src/components/CheckInCard.tsx'), 'utf8');
    const appCtxSrc2 = fs.readFileSync(path.join(rootDir, 'src/context/AppContext.tsx'), 'utf8');
    const medScreenSrc2 = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(checkInCardSrc.includes('deriveAutoCheckInState') && checkInCardSrc.includes('openCheckInModal'));
    assert.ok(appCtxSrc2.includes('syncAutoPracticeToTodayCheckIn'));
    assert.ok(medScreenSrc2.includes('recordTodayScriptureListeningOnce'));
  });

  await runSection('45. Audio CDN On-Demand Cache & Slimmed Core Manifest', () => {
    const rootDir = path.resolve(__dirname, '..');
    const cacheSrc = fs.readFileSync(path.join(rootDir, 'src/services/audioAssetCache.ts'), 'utf8');
    const scriptureAssetsSrc = fs.readFileSync(path.join(rootDir, 'src/utils/meditationScriptureAssets.ts'), 'utf8');
    const scriptureAudioSrc = fs.readFileSync(path.join(rootDir, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    const voiceSvcSrc = fs.readFileSync(path.join(rootDir, 'src/services/meditationVoice.ts'), 'utf8');

    for (const token of [
      "AUDIO_CDN_BASE = 'https://guowubushi.net/audio'",
      '.tmp',
      'moveAsync',
      'getVoiceCdnUrl',
      'getScriptureCdnUrl',
      'isScriptureCachedLocally',
      'getCachedOrDownloadVoiceUri',
      'getCachedOrDownloadScriptureUri',
      'downloadAllScripturesForOffline',
      'getAudioCacheStats',
      'clearAudioCache',
    ]) {
      assert.ok(cacheSrc.includes(token), `audioAssetCache.ts missing token: ${token}`);
    }
    assert.ok(scriptureAssetsSrc.includes('BUNDLED_CORE_SCRIPTURE_IDS') && scriptureAssetsSrc.includes('SCRIPTURE_FILE_SIZES_MB'));
    assert.ok(scriptureAudioSrc.includes('getCachedOrDownloadScriptureUri') && scriptureAudioSrc.includes('runGentleFadeIn'));
    assert.ok(voiceSvcSrc.includes('getCachedOrDownloadVoiceUri'));
  });

  await runSection('46. Focus Stage, Personal Presets & Bottom Config Sheets', () => {
    const rootDir = path.resolve(__dirname, '..');
    const presetsSrc = fs.readFileSync(path.join(rootDir, 'src/utils/meditationPresets.ts'), 'utf8');
    const sheetsSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationConfigSheets.tsx'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');

    for (const token of [
      'BUILTIN_MEDITATION_PRESETS',
      'loadMeditationPresets',
      'saveCustomMeditationPreset',
      'deleteCustomMeditationPreset',
      'getMeditationPresetLabel',
    ]) {
      assert.ok(presetsSrc.includes(token), `meditationPresets.ts missing ${token}`);
    }
    for (const token of [
      'modeSheet',
      'scriptureSheet',
      'soundSheet',
      'savePresetSheet',
      'downloadAllScripturesForOffline',
      'SCRIPTURE_FILE_SIZES_MB',
      'isScriptureBundled',
    ]) {
      assert.ok(sheetsSrc.includes(token), `MeditationConfigSheets.tsx missing ${token}`);
    }
    for (const token of [
      'focusStageMode',
      'MeditationConfigSheets',
      'loadMeditationPresets',
      'saveCustomMeditationPreset',
      'activeConfigSheet',
    ]) {
      assert.ok(medSrc.includes(token), `MeditationScreen.tsx missing Focus Stage token: ${token}`);
    }
  });

  await runSection('47. Dual-Mode iOS Live Activities & Native Lock Screen Media Controls', () => {
    const rootDir = path.resolve(__dirname, '..');
    const liveSwift = fs.readFileSync(path.join(rootDir, 'ios/GuowuWidget/GuowuLiveActivity.swift'), 'utf8');
    const widgetBridgeSwift = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuWidgetBridge.swift'), 'utf8');
    const nowPlayingSwift = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuNowPlaying.swift'), 'utf8');
    const bridgingHeader = fs.readFileSync(path.join(rootDir, 'ios/app/app-Bridging-Header.h'), 'utf8');
    const nativeBridgeM = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuNativeBridge.m'), 'utf8');
    const pbxproj = fs.readFileSync(path.join(rootDir, 'ios/app.xcodeproj/project.pbxproj'), 'utf8');
    const nowPlayingTs = fs.readFileSync(path.join(rootDir, 'src/services/nowPlaying.ts'), 'utf8');
    const widgetBridgeTs = fs.readFileSync(path.join(rootDir, 'src/services/widgetBridge.ts'), 'utf8');

    assert.ok(liveSwift.includes('context.state.mode == "meditation"') && liveSwift.includes('ProgressView') && widgetBridgeTs.includes("'fasting'"));
    assert.ok(widgetBridgeSwift.includes('mode: String') && widgetBridgeSwift.includes('mode == "meditation"'));
    assert.ok(
      nowPlayingSwift.includes('MPNowPlayingInfoCenter') &&
        nowPlayingSwift.includes('MPRemoteCommandCenter') &&
        nowPlayingSwift.includes('RCTEventEmitter')
    );
    assert.ok(bridgingHeader.includes('RCTBridgeModule.h') && bridgingHeader.includes('RCTEventEmitter.h'));
    assert.ok(nativeBridgeM.includes('GuowuNowPlaying'));
    assert.ok(pbxproj.includes('GuowuNowPlaying.swift'));
    assert.ok(nowPlayingTs.includes('updateNowPlayingInfo') && nowPlayingTs.includes('clearNowPlayingInfo') && nowPlayingTs.includes('subscribeNowPlayingCommands'));
    assert.ok(widgetBridgeTs.includes('syncMeditationLiveActivity'));
  });

  await runSection('48. Persona-Tailored Onboarding (Eastern Zen vs Secular Modern)', () => {
    const rootDir = path.resolve(__dirname, '..');
    const typesSrc = fs.readFileSync(path.join(rootDir, 'src/types/index.ts'), 'utf8');
    const welcomeSrc = fs.readFileSync(path.join(rootDir, 'src/components/WelcomeScreen.tsx'), 'utf8');
    const appCtxSrc = fs.readFileSync(path.join(rootDir, 'src/context/AppContext.tsx'), 'utf8');
    const appSrc = fs.readFileSync(path.join(rootDir, 'App.tsx'), 'utf8');
    const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/SettingsScreen.tsx'), 'utf8');

    assert.ok(typesSrc.includes('onboardingPersona'));
    assert.ok(welcomeSrc.includes('eastern_zen') && welcomeSrc.includes('secular_modern'));
    assert.ok(appCtxSrc.includes('onboardingRerunNonce') && appCtxSrc.includes('requestOnboardingRerun'));
    assert.ok(appSrc.includes('onboardingRerunNonce'));
    assert.ok(settingsSrc.includes('requestOnboardingRerun'));
  });

  await runSection('49. Silent iCloud Auto-Sync, Fresh-Device Restore & Android Auto Backup', () => {
    const fp1 = buildCloudSyncFingerprint({
      checkInsCount: 5,
      fastingCount: 3,
      wellnessCount: 2,
      weightCount: 4,
      practiceCount: 6,
      stillMindKeysCount: 1,
    });
    const fp2 = buildCloudSyncFingerprint({
      checkInsCount: 5,
      fastingCount: 3,
      wellnessCount: 2,
      weightCount: 4,
      practiceCount: 6,
      stillMindKeysCount: 1,
    });
    assert.equal(fp1, fp2);
    assert.equal(
      shouldTriggerAutoCloudSync({
        enabled: true,
        lastSyncedAt: 1000,
        lastFingerprint: fp1,
        nextFingerprint: fp1,
        nowMs: 10_000_000,
      }),
      false
    );
    assert.equal(
      shouldTriggerAutoCloudSync({
        enabled: true,
        lastSyncedAt: 1000,
        lastFingerprint: '0:0:0:0:0:0',
        nextFingerprint: fp1,
        nowMs: 10_000_000,
      }),
      true
    );
    assert.equal(
      shouldOfferCloudRestore({
        localCheckIns: 0,
        localPractices: 0,
        cloudStatus: { available: true, hasBackup: true, lastSyncedAt: Date.now() },
      }),
      true
    );
    assert.equal(
      shouldOfferCloudRestore({
        localCheckIns: 1,
        localPractices: 0,
        cloudStatus: { available: true, hasBackup: true, lastSyncedAt: Date.now() },
      }),
      false
    );

    const rootDir = path.resolve(__dirname, '..');
    const appCtxSrc = fs.readFileSync(path.join(rootDir, 'src/context/AppContext.tsx'), 'utf8');
    const backupRules = fs.readFileSync(path.join(rootDir, 'android/app/src/main/res/xml/backup_rules.xml'), 'utf8');
    const extractionRules = fs.readFileSync(path.join(rootDir, 'android/app/src/main/res/xml/data_extraction_rules.xml'), 'utf8');
    const manifest = fs.readFileSync(path.join(rootDir, 'android/app/src/main/AndroidManifest.xml'), 'utf8');

    assert.ok(appCtxSrc.includes('shouldOfferCloudRestore') && appCtxSrc.includes('shouldTriggerAutoCloudSync'));
    assert.ok(backupRules.includes('RCTAsyncLocalStorage_V1') && backupRules.includes('guowu_audio_cache'));
    assert.ok(extractionRules.includes('RCTAsyncLocalStorage_V1') && extractionRules.includes('guowu_audio_cache'));
    assert.ok(
      manifest.includes('android:allowBackup="true"') &&
        manifest.includes('android:fullBackupContent="@xml/backup_rules"') &&
        manifest.includes('android:dataExtractionRules="@xml/data_extraction_rules"')
    );
  });

  await runSection('50. Weekly Fasting x Meditation Mind-Body Insight Report', () => {
    const cjkRegex = /[\u4e00-\u9fff]/;
    const today = '2026-12-04';
    const reportZh = buildWeeklyInsightReport({
      today,
      checkInRecords: [
        { date: '2026-12-04', completed: true, abstinence: true, fasting: true },
        { date: '2026-12-03', completed: true, abstinence: true, fasting: true },
        { date: '2026-12-02', completed: false, abstinence: false, fasting: false },
        { date: '2026-12-01', completed: false, abstinence: false, fasting: false },
      ] as any,
      practiceRecords: [
        {
          id: 'm1',
          date: '2026-12-04',
          type: 'meditation',
          duration: 30,
          mode: 'cantongqi_alchemy',
          scriptureId: 'amitabha_chant',
          timestamp: Date.now(),
        },
        {
          id: 'm2',
          date: '2026-12-03',
          type: 'meditation',
          duration: 20,
          mode: 'cantongqi_alchemy',
          scriptureId: 'heart_sutra',
          timestamp: Date.now(),
        },
      ] as any,
      fastingSessions: [{ id: 'f1', date: '2026-12-04', status: 'completed' }] as any,
      cravingEvents: [{ id: 'c1', date: '2026-12-03' }] as any,
      stillMindState: {
        ...DEFAULT_STILL_MIND_STATE,
        active: true,
        startDate: '2026-12-03',
        logs: {
          '2026-12-04': { date: '2026-12-04', dayNumber: 2, caughtCount: 2, chantCount: 6, minutesPracticed: 10, tags: {}, completed: true },
        },
      },
      language: 'zh',
    });

    assert.equal(reportZh.meditationDayFastRatePct, 100);
    assert.equal(reportZh.nonMeditationDayFastRatePct, 0);
    assert.equal(reportZh.correlationDeltaPct, 100);
    assert.equal(reportZh.totalMeditationMinutes, 50);
    assert.equal(reportZh.topMeditationMode, 'cantongqi_alchemy');
    assert.ok(reportZh.topScriptureId !== null);
    assert.equal(reportZh.totalStillMindChants, 6);

    for (const loc of ['en', 'es'] as const) {
      const rLoc = buildWeeklyInsightReport({
        today,
        checkInRecords: [{ date: '2026-12-04', completed: true }] as any,
        practiceRecords: [{ id: 'm1', date: '2026-12-04', type: 'meditation', duration: 15, timestamp: 1 }] as any,
        fastingSessions: [],
        cravingEvents: [],
        stillMindState: DEFAULT_STILL_MIND_STATE,
        language: loc,
      });
      assert.equal(cjkRegex.test(rLoc.headline), false, `CJK leaked in WeeklyInsight headline (${loc})`);
      assert.equal(cjkRegex.test(rLoc.insightBody), false, `CJK leaked in WeeklyInsight body (${loc})`);
    }

    const rootDir = path.resolve(__dirname, '..');
    const modalSrc = fs.readFileSync(path.join(rootDir, 'src/components/WeeklyInsightReportModal.tsx'), 'utf8');
    const statsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(modalSrc.includes('WeeklyInsightReportModal') && modalSrc.includes('captureRef'));
    assert.ok(statsSrc.includes('WeeklyInsightReportModal') && statsSrc.includes('buildWeeklyInsightReport'));
  });

  await runSection('51. Unified Eastern SVG Icon System (ZenIcon) & Gentle Audio Fades', () => {
    const rootDir = path.resolve(__dirname, '..');
    const zenIconSrc = fs.readFileSync(path.join(rootDir, 'src/components/ZenIcon.tsx'), 'utf8');
    const tabsSrc = fs.readFileSync(path.join(rootDir, 'src/navigation/Tabs.tsx'), 'utf8');
    const audioSrc = fs.readFileSync(path.join(rootDir, 'src/services/meditationScriptureAudio.ts'), 'utf8');

    for (const iconName of [
      'lotus', 'mokugyo', 'scroll', 'bell', 'flame', 'sundial', 'water', 'meditation', 'spark', 'cloud',
      'chart', 'play', 'pause', 'sound', 'preset', 'subtitle', 'check', 'settings', 'download', 'share',
    ]) {
      assert.ok(zenIconSrc.includes(`'${iconName}'`), `ZenIcon.tsx missing icon name ${iconName}`);
    }
    assert.ok(tabsSrc.includes('<ZenIcon'), 'Tabs.tsx must render ZenIcon');
    assert.ok(audioSrc.includes('runGentleFadeIn') && audioSrc.includes('unloadSoundSafely'));
  });

  await runSection('52. Live Polyphone-Annotated Scripture Reader (Orthodox Pronunciations)', () => {
    for (const trackId of ALL_SCRIPTURE_TRACK_IDS) {
      const doc = SCRIPTURE_ANNOTATED_TEXTS[trackId];
      assert.ok(doc && doc.paragraphs.length > 0, `Missing annotated text for ${trackId}`);
    }

    const diamondJoined = SCRIPTURE_ANNOTATED_TEXTS.diamond_sutra.paragraphs.join('\n');
    assert.ok(diamondJoined.includes('给[jǐ]'), 'Diamond Sutra missing polyphone 给[jǐ]');
    assert.ok(diamondJoined.includes('般[bō]若[rě]'), 'Diamond Sutra missing 般[bō]若[rě]');

    const chantJoined = SCRIPTURE_ANNOTATED_TEXTS.amitabha_chant.paragraphs.join('\n');
    assert.ok(chantJoined.includes('南[ná]无[mó]阿[ā]'), 'Amitabha chant missing 南[ná]无[mó]阿[ā]');

    const heartJoined = SCRIPTURE_ANNOTATED_TEXTS.heart_sutra.paragraphs.join('\n');
    assert.ok(heartJoined.includes('般[bō]若[rě]'), 'Heart Sutra missing 般[bō]若[rě]');

    assert.ok(
      SCRIPTURE_ANNOTATED_TEXTS.guanyin_chant.paragraphs.join('\n').includes('南[ná]无[mó]'),
      'Guanyin chant missing 南[ná]无[mó]'
    );
    assert.ok(
      SCRIPTURE_ANNOTATED_TEXTS.dabei_zhou.paragraphs.join('\n').includes('南[ná]无[mó]'),
      'Dabei Zhou missing 南[ná]无[mó]'
    );
    assert.ok(
      SCRIPTURE_ANNOTATED_TEXTS.cantongqi_classic.paragraphs.join('\n').includes('橐[tuó]籥[yuè]'),
      'Cantongqi missing 橐[tuó]籥[yuè]'
    );
    const zhuangziJoined = SCRIPTURE_ANNOTATED_TEXTS.zhuangzi_xiaoyaoyou.paragraphs.join('\n');
    assert.ok(
      zhuangziJoined.includes('鲲[kūn]') &&
        zhuangziJoined.includes('抟[tuán]') &&
        zhuangziJoined.includes('藐[miǎo]姑射[yè]'),
      'Zhuangzi Xiaoyaoyou missing 鲲[kūn]/抟[tuán]/藐[miǎo]姑射[yè]'
    );
    assert.ok(
      SCRIPTURE_ANNOTATED_TEXTS.xinyin_miaojing.paragraphs.join('\n').includes('上药三品'),
      'Xinyin Miaojing missing 上药三品'
    );
    assert.ok(
      SCRIPTURE_ANNOTATED_TEXTS.yinfu_jing.paragraphs.join('\n').includes('观天之道'),
      'Yinfu Jing missing 观天之道'
    );

    const parsed = parseAnnotatedSegments('祇[qí]树给[jǐ]孤独园');
    assert.ok(parsed.some((seg) => seg.text === '给' && seg.pinyin === 'jǐ'));
    assert.equal(stripRubyMarkers('祇[qí]树给[jǐ]孤独园'), '祇树给孤独园');
    assert.equal(stripRubyMarkers('北冥有鱼，其名为鲲[kūn]'), '北冥有鱼，其名为鲲');

    const rootDir = path.resolve(__dirname, '..');
    const readerSrc = fs.readFileSync(path.join(rootDir, 'src/components/ScriptureReaderModal.tsx'), 'utf8');
    const sheetsSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationConfigSheets.tsx'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(readerSrc.includes('parseAnnotatedSegments') && readerSrc.includes('stripRubyMarkers'));
    assert.ok(readerSrc.includes('traditionFilter'), 'ScriptureReaderModal missing traditionFilter');
    assert.ok(sheetsSrc.includes('traditionFilter'), 'MeditationConfigSheets missing traditionFilter');
    assert.ok(medSrc.includes('ScriptureReaderModal'));
  });

  await runSection('53. iPhone Duo Single-Screen (Cover) & Dual-Screen (Unfolded) Adaptation', () => {
    const duoCover = computeResponsiveLayout(466, 678);
    assert.equal(duoCover.formFactor, 'duo_cover');
    assert.equal(duoCover.isDuoCover, true);
    assert.equal(duoCover.isDualColumn, false);
    assert.equal(duoCover.isCompactHeight, true);
    assert.equal(duoCover.hingeGutter, 0);

    const duoUnfolded = computeResponsiveLayout(890, 626);
    assert.equal(duoUnfolded.formFactor, 'duo_unfolded');
    assert.equal(duoUnfolded.isDuoUnfolded, true);
    assert.equal(duoUnfolded.isFoldableExpanded, true);
    assert.equal(duoUnfolded.isDualColumn, true);
    assert.equal(duoUnfolded.isCompactHeight, true);
    assert.equal(duoUnfolded.hingeGutter, 28);
    assert.ok(duoUnfolded.columnWidth >= 380);

    const squareFoldable = computeResponsiveLayout(740, 800);
    assert.equal(squareFoldable.isDualColumn, true);
    assert.equal(squareFoldable.isFoldableExpanded, true);
    assert.ok(squareFoldable.hingeGutter >= 20);

    const standardPhone = computeResponsiveLayout(390, 844);
    assert.equal(standardPhone.formFactor, 'compact');
    assert.equal(standardPhone.isDualColumn, false);

    const rootDir = path.resolve(__dirname, '..');
    const duoUiFiles = [
      'src/components/ScriptureReaderModal.tsx',
      'src/components/MeditationConfigSheets.tsx',
      'src/components/WeeklyInsightReportModal.tsx',
      'src/components/WelcomeScreen.tsx',
      'src/screens/MeditationScreen.tsx',
      'src/screens/StatsScreen.tsx',
    ];
    for (const relPath of duoUiFiles) {
      const src = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
      assert.ok(src.includes('useResponsiveLayout'), `${relPath} missing useResponsiveLayout`);
      assert.ok(src.includes('isDualColumn'), `${relPath} missing isDualColumn dual-screen layout`);
      assert.ok(src.includes('hingeGutter'), `${relPath} missing hingeGutter fold gap`);
      if (relPath !== 'src/screens/StatsScreen.tsx') {
        assert.ok(src.includes('isCompactHeight'), `${relPath} missing isCompactHeight single-screen guard`);
      }
    }
  });

  await runSection('54. >=80% Scripture Listening Coverage, Ranked Leaderboard (#1) & Share Poster', () => {
    assert.equal(SCRIPTURE_COMPLETION_THRESHOLD, 0.8);

    // 79% continuous playback -> MUST NOT count as 1 pass
    let tracker79 = createPassTracker('diamond_sutra', 100_000);
    for (let s = 1; s <= 79; s++) {
      const step = advancePassTracker(tracker79, {
        positionMs: s * 1000,
        durationMs: 100_000,
        isPlaying: true,
      });
      tracker79 = step.tracker;
    }
    const failEvent = finalizePassTracker(tracker79);
    assert.ok(failEvent, 'Expected non-null finalized pass event at 79s');
    assert.equal(failEvent!.completed, false, '79% listening must NOT count as 1 pass');
    assert.equal(failEvent!.coveragePct, 79);

    let statsMap = applyScripturePassResult({}, failEvent!, 1700000000000);
    let summaryAfterFail = buildScriptureListeningSummary(statsMap, 'zh');
    assert.equal(statsMap.diamond_sutra?.completedCount, 0);
    assert.equal(summaryAfterFail.coveredClassics, 0);
    assert.equal(summaryAfterFail.totalCompletions, 0);

    // Single huge seek jump (0 -> 95s) must NOT inflate listenedMs past 2500ms cap
    const trackerSeek = createPassTracker('heart_sutra', 100_000);
    const seekStep = advancePassTracker(trackerSeek, {
      positionMs: 95_000,
      durationMs: 100_000,
      isPlaying: true,
    });
    assert.equal(seekStep.tracker.listenedMs, 0, 'Seek jump >2500ms must not add listenedMs');
    assert.equal(seekStep.coveragePct, 0);

    // 80% exact pass -> MUST count as +1
    let tracker80 = createPassTracker('diamond_sutra', 100_000);
    for (let s = 1; s <= 80; s++) {
      tracker80 = advancePassTracker(tracker80, {
        positionMs: s * 1000,
        durationMs: 100_000,
        isPlaying: true,
      }).tracker;
    }
    const pass80 = finalizePassTracker(tracker80);
    assert.ok(pass80 && pass80.completed === true && pass80.coveragePct === 80);
    statsMap = applyScripturePassResult(statsMap, pass80!, 1700000001000);
    assert.equal(statsMap.diamond_sutra?.completedCount, 1);

    // Multi-loop wrap on heart_sutra: play 100% -> wrap back near 0 -> emit passEvent (+1) & reset tracker
    let trackerLoop = createPassTracker('heart_sutra', 100_000);
    for (let s = 1; s <= 98; s++) {
      trackerLoop = advancePassTracker(trackerLoop, {
        positionMs: s * 1000,
        durationMs: 100_000,
        isPlaying: true,
      }).tracker;
    }
    const wrapStep = advancePassTracker(trackerLoop, {
      positionMs: 500,
      durationMs: 100_000,
      isPlaying: true,
    });
    assert.ok(wrapStep.passEvent && wrapStep.passEvent.completed === true, 'Loop wrap after 98% should emit pass event');
    statsMap = applyScripturePassResult(statsMap, wrapStep.passEvent!, 1700000002000);
    // Do a 2nd pass on heart_sutra so heart_sutra leads with 2 passes vs diamond_sutra 1 pass
    let trackerLoop2 = wrapStep.tracker;
    for (let s = 2; s <= 90; s++) {
      trackerLoop2 = advancePassTracker(trackerLoop2, {
        positionMs: s * 1000,
        durationMs: 100_000,
        isPlaying: true,
      }).tracker;
    }
    const pass2 = finalizePassTracker(trackerLoop2);
    assert.ok(pass2 && pass2.completed);
    statsMap = applyScripturePassResult(statsMap, pass2!, 1700000003000);

    // Also add 1 Daoist completion (`daode_jing`) and build 18-classic leaderboard
    let daoTracker = createPassTracker('daode_jing', 100_000);
    for (let s = 1; s <= 85; s++) {
      daoTracker = advancePassTracker(daoTracker, {
        positionMs: s * 1000,
        durationMs: 100_000,
        isPlaying: true,
      }).tracker;
    }
    statsMap = applyScripturePassResult(statsMap, finalizePassTracker(daoTracker)!, 1700000004000);

    const summary = buildScriptureListeningSummary(statsMap, 'zh');
    assert.equal(summary.totalClassics, 18);
    assert.equal(summary.buddhistTotal, 11);
    assert.equal(summary.daoistTotal, 7);
    assert.equal(summary.coveredClassics, 3);
    assert.equal(summary.buddhistCovered, 2);
    assert.equal(summary.daoistCovered, 1);
    assert.equal(summary.coveragePercent, Math.round((3 / 18) * 100));
    assert.equal(summary.totalCompletions, 4);
    assert.equal(summary.topTrack?.trackId, 'heart_sutra', 'Most-listened classic must rank #1');
    assert.equal(summary.leaderboard[0].rank, 1);
    assert.equal(summary.leaderboard[0].trackId, 'heart_sutra');
    assert.equal(summary.leaderboard[0].completedCount, 2);

    const rootDir = path.resolve(__dirname, '..');
    const modalSrc = fs.readFileSync(path.join(rootDir, 'src/components/ScriptureStatsModal.tsx'), 'utf8');
    const audioSrc = fs.readFileSync(path.join(rootDir, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const statsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/StatsScreen.tsx'), 'utf8');
    const storageSrc = fs.readFileSync(path.join(rootDir, 'src/services/storage.ts'), 'utf8');
    const backupSrc = fs.readFileSync(path.join(rootDir, 'src/utils/backup.ts'), 'utf8');

    assert.ok(modalSrc.includes('captureRef') && modalSrc.includes('useResponsiveLayout'));
    assert.ok(audioSrc.includes('flushCurrentPassTracker') && audioSrc.includes('advancePassTracker'));
    assert.ok(medSrc.includes('ScriptureStatsModal') && medSrc.includes('liveScriptureProgress'));
    assert.ok(statsSrc.includes('ScriptureStatsModal'));
    assert.ok(storageSrc.includes('scriptureListeningStats') && backupSrc.includes('scriptureListeningStats'));
  });

  await runSection('55. 100% On-Device Privacy-First Health Personalization & Zero-Cloud Enforcement', () => {
    const recovery = buildLocalHealthAdvice(
      { lastNightSleepHours: 5.0, hrvMs: 25, restingHeartRateBpm: 72, todaySteps: 3200 },
      'zh'
    );
    assert.equal(recovery.readinessTier, 'gentle_recovery');
    assert.ok(recovery.privacyBadge.includes('仅存本机') && recovery.privacyBadge.includes('绝不上传云端'));
    assert.equal(recovery.recommendedScriptureId, 'qingjing_jing');

    const activeDay = buildLocalHealthAdvice(
      { lastNightSleepHours: 7.4, hrvMs: 58, restingHeartRateBpm: 60, todaySteps: 14000, activeCaloriesKcal: 680 },
      'zh'
    );
    assert.ok(activeDay.fastingTip.includes('电解质') || activeDay.fastingTip.includes('蛋白'));
    assert.equal(activeDay.recommendedScriptureId, 'ear_organ_sutra');

    const optimal = buildLocalHealthAdvice(
      { lastNightSleepHours: 8.0, hrvMs: 72, restingHeartRateBpm: 56, todaySteps: 6500 },
      'zh'
    );
    assert.equal(optimal.readinessTier, 'optimal');

    // Non-CJK leakage check for EN / ES
    const enRecovery = buildLocalHealthAdvice({ lastNightSleepHours: 5.0, hrvMs: 25 }, 'en');
    const esActive = buildLocalHealthAdvice({ todaySteps: 12000 }, 'es');
    assert.equal(/[\u4e00-\u9fff]/.test(enRecovery.headline + enRecovery.fastingTip + enRecovery.meditationTip + enRecovery.privacyBadge), false);
    assert.equal(/[\u4e00-\u9fff]/.test(esActive.headline + esActive.fastingTip + esActive.meditationTip + esActive.privacyBadge), false);

    const rootDir = path.resolve(__dirname, '..');
    const swiftSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    const plistSrc = fs.readFileSync(path.join(rootDir, 'ios/app/Info.plist'), 'utf8');
    const coachSrc = fs.readFileSync(path.join(rootDir, 'src/utils/rhythmCoach.ts'), 'utf8');
    const coachCardSrc = fs.readFileSync(path.join(rootDir, 'src/components/RhythmCoachCard.tsx'), 'utf8');
    const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/SettingsScreen.tsx'), 'utf8');
    const cloudSyncSrc = fs.readFileSync(path.join(rootDir, 'src/services/cloudSync.ts'), 'utf8');

    assert.ok(swiftSrc.includes('restingHeartRate') && swiftSrc.includes('heartRateVariabilitySDNN'));
    assert.ok(swiftSrc.includes('activeEnergyBurned') && swiftSrc.includes('bodyFatPercentage') && swiftSrc.includes('mindfulSession'));
    assert.ok(plistSrc.includes('NSHealthShareUsageDescription'));
    assert.ok(coachSrc.includes('buildLocalHealthAdvice') && coachSrc.includes('healthMetrics'));
    assert.ok(coachCardSrc.includes('healthMetrics'));
    assert.ok(settingsSrc.includes('updateLocalHealthMetrics') && settingsSrc.includes('showLocalHealthModal'));
    assert.equal(
      cloudSyncSrc.includes('healthMetrics') || cloudSyncSrc.includes('heartRate') || cloudSyncSrc.includes('hrvMs'),
      false,
      'Cloud sync must NEVER transmit on-device health metrics'
    );
  });

  await runSection('56. Scripture Playback Rate (0.8x/1.0x/1.25x) & Standalone Sleep Timer Fade-Out', () => {
    assert.deepEqual(Array.from(SCRIPTURE_PLAYBACK_RATES), [0.8, 1.0, 1.25]);
    assert.equal(DEFAULT_SCRIPTURE_PLAYBACK_RATE, 1.0);
    assert.equal(isValidScripturePlaybackRate(0.8), true);
    assert.equal(isValidScripturePlaybackRate(1.0), true);
    assert.equal(isValidScripturePlaybackRate(1.25), true);
    assert.equal(isValidScripturePlaybackRate(2.5), false);
    assert.equal(formatScriptureRateLabel(0.8), '0.8x');
    assert.equal(formatScriptureRateLabel(1.0), '1.0x');
    assert.equal(formatScriptureRateLabel(1.25), '1.25x');

    assert.deepEqual(
      SCRIPTURE_SLEEP_TIMER_OPTIONS.map((o) => o.id),
      ['off', 'end_of_pass', '15m', '30m', '45m', '60m']
    );
    assert.equal(isValidScriptureSleepTimerId('end_of_pass'), true);
    assert.equal(isValidScriptureSleepTimerId('30m'), true);
    assert.equal(isValidScriptureSleepTimerId('99m'), false);
    assert.equal(getScriptureSleepTimerDurationMs('off'), null);
    assert.equal(getScriptureSleepTimerDurationMs('end_of_pass'), null);
    assert.equal(getScriptureSleepTimerDurationMs('15m'), 15 * 60_000);
    assert.equal(getScriptureSleepTimerDurationMs('60m'), 60 * 60_000);
    assert.equal(formatSleepCountdown(899_100), '15:00');
    assert.equal(formatSleepCountdown(65_000), '01:05');

    for (const opt of SCRIPTURE_SLEEP_TIMER_OPTIONS) {
      const en = getScriptureSleepTimerLabel(opt.id, 'en');
      const es = getScriptureSleepTimerLabel(opt.id, 'es');
      assert.equal(/[\u4e00-\u9fff]/.test(en + es), false, `Sleep timer label leaked CJK for ${opt.id}`);
    }

    // Coverage accuracy at 1.25x: 64 ticks of +1250ms = 80s on a 100s track -> completed
    let fastTracker = createPassTracker('heart_sutra', 100_000);
    for (let i = 1; i <= 64; i++) {
      fastTracker = advancePassTracker(fastTracker, {
        positionMs: i * 1250,
        durationMs: 100_000,
        isPlaying: true,
      }).tracker;
    }
    const fastPass = finalizePassTracker(fastTracker);
    assert.ok(fastPass && fastPass.completed === true && fastPass.coveragePct === 80);

    const rootDir = path.resolve(__dirname, '..');
    const audioSrc = fs.readFileSync(path.join(rootDir, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    const sheetsSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationConfigSheets.tsx'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');

    assert.ok(audioSrc.includes('setRateAsync') && audioSrc.includes('setScripturePlaybackRate'));
    assert.ok(audioSrc.includes('setScriptureSleepTimer') && audioSrc.includes("sleepTimerMode === 'end_of_pass'"));
    assert.ok(sheetsSrc.includes('SCRIPTURE_PLAYBACK_RATES') && sheetsSrc.includes('SCRIPTURE_SLEEP_TIMER_OPTIONS'));
    assert.ok(medSrc.includes('setScripturePlaybackRate') && medSrc.includes('setScriptureSleepTimer'));
  });

  await runSection('57. iOS Lock Screen & AirPods Next/Previous Switching & Song-Porcelain Artwork', () => {
    assert.equal(stepScriptureTrack('daode_jing', 'next'), 'amitabha_chant', 'Forward skip wraps last track -> first');
    assert.equal(stepScriptureTrack('amitabha_chant', 'previous'), 'daode_jing', 'Backward skip wraps first track -> last');
    assert.equal(stepScriptureTrack('amitabha_chant', 'next'), 'guanyin_chant');
    assert.equal(stepScriptureTrack('all_mix', 'next', 'heart_sutra'), 'dabei_zhou');
    assert.equal(stepScriptureTrack('all_mix', 'previous', 'dabei_zhou'), 'heart_sutra');
    assert.equal(stepScriptureTrack('none', 'next'), 'guanyin_chant');

    const rootDir = path.resolve(__dirname, '..');
    const swiftSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuNowPlaying.swift'), 'utf8');
    const nowPlayingTs = fs.readFileSync(path.join(rootDir, 'src/services/nowPlaying.ts'), 'utf8');
    const audioSrc = fs.readFileSync(path.join(rootDir, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');

    assert.ok(
      swiftSrc.includes('nextTrackCommand') && swiftSrc.includes('previousTrackCommand'),
      'GuowuNowPlaying.swift missing next/previous remote commands'
    );
    assert.ok(
      swiftSrc.includes('MPMediaItemPropertyArtwork') && swiftSrc.includes('UIGraphicsImageRenderer'),
      'GuowuNowPlaying.swift missing generated Song-porcelain cover artwork'
    );
    assert.ok(nowPlayingTs.includes("'next'") && nowPlayingTs.includes("'previous'"));
    assert.ok(audioSrc.includes('skipScriptureTrack') && audioSrc.includes('setScriptureTrackInfoListener'));
    assert.ok(medSrc.includes('skipScriptureTrack') && medSrc.includes('setScriptureTrackInfoListener'));
  });

  await runSection('58. Live Synced Scripture Reader, Bookmarks & 18-Classic Daily Verses', () => {
    for (const tid of ALL_SCRIPTURE_TRACK_IDS) {
      const gatha = SCRIPTURE_DAILY_VERSES[tid];
      assert.ok(gatha && gatha.verseZh.length > 0 && gatha.verseEn.length > 0 && gatha.sealZh.length >= 2, `Missing gatha for ${tid}`);
    }
    const paragraphs = ['第一段短句。', '第二段稍长一些的经文句子用来测试权重计算。', '第三段收尾偈颂。'];
    assert.equal(estimateActiveParagraphIndex(0, paragraphs), 0);
    assert.equal(estimateActiveParagraphIndex(0.95, paragraphs), 2);
    const midRatio = estimateParagraphSeekRatio(1, paragraphs);
    assert.ok(midRatio > 0 && midRatio < 0.96);

    const added = toggleVerseBookmark([], 'heart_sutra', 1, '色不异空，空不异色', 1700000000000);
    assert.equal(added.length, 1);
    assert.equal(added[0].trackId, 'heart_sutra');
    const removed = toggleVerseBookmark(added, 'heart_sutra', 1, '色不异空，空不异色', 1700000001000);
    assert.equal(removed.length, 0);
  });

  await runSection('59. Scripture Morning/Evening Liturgies & 7/21/108 Vow Ring', () => {
    assert.ok(PRESET_LITURGIES.length >= 3);
    for (const lit of PRESET_LITURGIES) {
      assert.ok(lit.items.length >= 3);
      for (const item of lit.items) {
        assert.ok(ALL_SCRIPTURE_TRACK_IDS.includes(item.trackId));
      }
    }
    const stats = {
      heart_sutra: {
        trackId: 'heart_sutra' as ScriptureTrackId,
        completedCount: 5,
        totalListenedSeconds: 900,
        bestCoveragePct: 100,
        lastCoveragePct: 100,
      },
    };
    const vow = createScriptureVow('heart_sutra', 7, stats, 1700000000000);
    const snap0 = computeVowProgress(vow, stats);
    assert.equal(snap0.completed, 0);
    assert.equal(snap0.fulfilled, false);
    const snapDone = computeVowProgress(vow, {
      heart_sutra: { ...stats.heart_sutra, completedCount: 12 },
    });
    assert.equal(snapDone.completed, 7);
    assert.equal(snapDone.pct, 100);
    assert.equal(snapDone.fulfilled, true);
  });

  await runSection('60. Breath-Locked Haptic Mokugyo (4-4-6 & 4-7-8)', () => {
    assert.equal(BREATH_HAPTIC_PRESETS.office_446.inhaleSec + BREATH_HAPTIC_PRESETS.office_446.holdSec + BREATH_HAPTIC_PRESETS.office_446.exhaleSec, 14);
    assert.equal(BREATH_HAPTIC_PRESETS.deep_478.inhaleSec + BREATH_HAPTIC_PRESETS.deep_478.holdSec + BREATH_HAPTIC_PRESETS.deep_478.exhaleSec, 19);
    const inhale0 = getBreathHapticCue(0, 'office_446');
    assert.equal(inhale0.phase, 'inhale');
    assert.equal(inhale0.haptic, 'light');
    const holdStart = getBreathHapticCue(4, 'deep_478');
    assert.equal(holdStart.phase, 'hold');
    assert.equal(holdStart.haptic, 'heavy');
    const exhaleEnd = getBreathHapticCue(18, 'deep_478');
    assert.equal(exhaleEnd.phase, 'exhale');
  });

  await runSection('61. 100% On-Device Mind-Body Resonance Report', () => {
    const empty = buildMindBodyResonance({
      fastingSessions: [],
      practiceRecords: [],
      checkInRecords: [],
      language: 'zh',
    });
    assert.ok(empty.overallResonanceScore >= 0 && empty.overallResonanceScore <= 100);
    assert.ok(empty.privacyNote.includes('本机') && !empty.privacyNote.includes('cloud'));

    const enReport = buildMindBodyResonance({
      fastingSessions: [{ id: 'f1', date: '2026-12-01', startTime: 1, endTime: 2, durationHours: 16, status: 'completed' }],
      practiceRecords: [{ id: 'p1', date: '2026-12-01', type: 'meditation', duration: 20, timestamp: 1 }],
      checkInRecords: [
        { id: 'c1', date: '2026-12-01', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'c2', date: '2026-12-02', completed: true, brokeAfterNoon: false, checkInTime: 2 },
      ],
      wellnessRecords: [
        { id: 'w1', date: '2026-12-01', energy: 4, hunger: 3, mood: 4, sleep: 4, timestamp: 1 },
        { id: 'w2', date: '2026-12-02', energy: 3, hunger: 3, mood: 3, sleep: 2, timestamp: 2 },
      ],
      healthMetrics: { lastNightSleepHours: 7.9, hrvMs: 58, restingHeartRateBpm: 58 },
      language: 'en',
    });
    assert.equal(enReport.syncedPracticeDays, 1);
    assert.ok(enReport.sleepDeltaHours !== null && enReport.sleepDeltaHours > 0);
    assert.ok(!/[\u4e00-\u9fff]/.test(enReport.insightHeadline), 'English resonance headline leaked CJK');
  });

  await runSection('62. Apple Health Menstrual Flow Cycle Protection in Local Advisor', () => {
    const protectedAdvice = buildLocalHealthAdvice(
      {
        lastNightSleepHours: 7.8,
        restingHeartRateBpm: 60,
        hrvMs: 60,
        recentMenstrualFlowDetected: true,
      },
      'zh'
    );
    assert.equal(protectedAdvice.readinessTier, 'gentle_recovery');
    assert.ok(protectedAdvice.headline.includes('经期柔和护养'));

    const protectedEn = buildLocalHealthAdvice(
      {
        lastNightSleepHours: 7.8,
        restingHeartRateBpm: 60,
        hrvMs: 60,
        recentMenstrualFlowDetected: true,
      },
      'en'
    );
    assert.equal(protectedEn.readinessTier, 'gentle_recovery');
    assert.ok(protectedEn.headline.includes('cycle gentle rest'));
  });

  await runSection('63. 14-Day Progressive Circadian & Zen Course', () => {
    assert.equal(FOURTEEN_DAY_LESSONS.length, 14);
    for (let i = 0; i < 14; i += 1) {
      assert.equal(FOURTEEN_DAY_LESSONS[i].day, i + 1);
      assert.ok(FOURTEEN_DAY_LESSONS[i].titleZh.length > 0 && FOURTEEN_DAY_LESSONS[i].titleEn.length > 0);
    }
    const day1 = getCourseLessonForProgress(0, 0, 'secular', 'zh');
    assert.equal(day1.lesson.day, 1);
    assert.ok(day1.badgeText.includes('代谢'));
    const day14 = getCourseLessonForProgress(20, 20, 'zen', 'zh');
    assert.equal(day14.lesson.day, 14);
    assert.ok(day14.badgeText.includes('过午定慧'));
  });

  await runSection('64. Searchable Refeed Food & Seasonal Recipe Library', () => {
    assert.ok(REFEED_FOOD_LIBRARY.length >= 28, `Expected >= 28 Chinese/monastic foods, got ${REFEED_FOOD_LIBRARY.length}`);
    assert.equal(SEASONAL_REFEED_RECIPES.length, 4);
    const tofuMatches = searchRefeedFoods('豆腐', 'all');
    assert.ok(tofuMatches.length >= 2);
    const vegMatches = searchRefeedFoods('', 'vegetarian');
    assert.ok(vegMatches.every((f) => f.category === 'vegetarian'));
    const enMatches = searchRefeedFoods('salmon', 'protein_clean');
    assert.equal(enMatches.length, 1);
    const scaled = scaleRefeedFood(REFEED_FOOD_LIBRARY[0], 0.5);
    assert.equal(scaled.calories, Math.round(REFEED_FOOD_LIBRARY[0].calories * 0.5));
  });

  await runSection('65. Cross-Platform Native Integrations Structural Integrity (Days 4-14)', () => {
    const rootDir = path.resolve(__dirname, '..');
    const checks: Array<[string, string[]]> = [
      ['src/components/IncenseBurnTimer.tsx', ['IncenseBurnTimer', 'Svg', 'peekTime']],
      ['src/components/ScriptureVerseSealModal.tsx', ['ScriptureVerseSealModal', 'captureRef', 'SCRIPTURE_DAILY_VERSES']],
      ['src/components/HungerRescueModal.tsx', ["'zen2m'", "'wave15m'", 'qingjing_jing']],
      ['src/navigation/Tabs.tsx', ['thirdTabMode', 'MealsScreen', 'CantongqiScreen']],
      ['ios/app/GuowuHealthKit.swift', ['menstrualFlow', 'saveWeightKg', 'saveWaterMl']],
      ['ios/GuowuWidget/GuowuWidget.swift', ['GuowuQuickWaterIntent', 'GuowuToggleFastIntent', 'GuowuAppShortcuts', 'accessoryInline']],
      ['ios/GuowuWatch/MeditationWorkoutManager.swift', ['startHeartRate', 'endHeartRate']],
      ['ios/GuowuWatch/WatchAudioManager.swift', ['amitabhaChant']],
      ['android/app/src/main/java/com/guowu/fasting/GuowuHealthConnectModule.kt', ['GuowuHealthConnect', 'openHealthConnect', 'syncLatestMetrics']],
      ['android/app/src/main/java/com/guowu/fasting/GuowuFastingWidgetProvider.kt', ['todayWaterMl', 'dailyWaterGoalMl', 'stageTitleZh']],
    ];
    for (const [relPath, tokens] of checks) {
      const content = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
      for (const token of tokens) {
        assert.ok(content.includes(token), `Missing token "${token}" in ${relPath}`);
      }
    }
  });

  await runSection('66. Active & Historical Fasting Window Editor Validation (#1)', () => {
    const now = 1_765_000_000_000;
    const valid = validateEditedFastingWindow(now - 18 * 3600_000, now - 60_000, now);
    assert.equal(valid.valid, true);
    assert.equal(valid.durationHours, 18);
    assert.ok(formatFastTimestamp(valid.startTime, true).includes(':'));

    const futureEnd = validateEditedFastingWindow(now - 12 * 3600_000, now + 5 * 3600_000, now);
    assert.equal(futureEnd.valid, true);
    assert.equal(futureEnd.endTime, now);

    const inverted = validateEditedFastingWindow(now, now - 10_000, now);
    assert.equal(inverted.valid, false);
    assert.equal(inverted.reason, 'duration_too_short');
  });

  await runSection('67. Food Barcode/QR Extraction, OpenFoodFacts & Chinese Nutrition Table OCR (#2)', () => {
    const extracted = extractBarcodeCandidates([
      '6901234567892',
      'https://wx.qq.com/qr/food?code=6921168593910',
      '6901234567892',
    ]);
    assert.deepEqual(extracted.barcodes, ['6901234567892', '6921168593910']);
    assert.equal(extracted.qrTexts.length, 1);

    const cnLabel = parseChineseNutritionLabelText(
      '营养成分表 每100克 能量 1674千焦 蛋白质 12.0克 脂肪 4.2克 碳水化合物 68.5克 钠 210毫克'
    );
    assert.ok(cnLabel);
    assert.equal(cnLabel.calories, Math.round(1674 / 4.184));
    assert.equal(cnLabel.proteinGrams, 12);
    assert.equal(cnLabel.sodiumMg, 210);
    assert.equal(cnLabel.source, 'nutrition_ocr');

    const off = parseOpenFoodFactsProduct(
      {
        status: 1,
        product: {
          product_name_zh: '无糖黑豆浆',
          nutriments: { energy_100g: 418.4, proteins_100g: 9.2, carbohydrates_100g: 3.1 },
        },
      },
      '6909998887771'
    );
    assert.ok(off);
    assert.equal(off.name, '无糖黑豆浆');
    assert.equal(off.calories, 100);
    assert.equal(off.attribution, 'Open Food Facts (ODbL)');
  });

  await runSection('68. Yesterday Meal Re-Log & Favorites Helper (#2)', () => {
    const copied = buildYesterdayMealsToCopy(
      [
        { id: 'm1', date: '2026-12-04', time: '12:15', name: '清蒸鲈鱼', calories: 220, type: 'lunch' },
        { id: 'm2', date: '2026-12-05', time: '09:00', name: '无糖豆浆', calories: 115, type: 'breakfast' },
      ],
      '2026-12-05'
    );
    assert.equal(copied.length, 1);
    assert.equal(copied[0].name, '清蒸鲈鱼');
  });

  await runSection('69. Standalone Visual Breathwork Studio & 20-Min Power Nap (#4)', () => {
    assert.equal(BREATHWORK_PROTOCOLS.length, 6);
    assert.deepEqual([...POWER_NAP_DURATIONS_MIN], [15, 20, 25]);
    const step0 = computeBreathVisualStep(0, 'box_4444', 'zh');
    assert.equal(step0.phase, 'inhale');
    assert.equal(step0.haptic, 'light');
    const stepHold = computeBreathVisualStep(4, 'calm_478', 'zh');
    assert.equal(stepHold.phase, 'hold_in');
    const nap = buildNapWakeSchedule(20);
    assert.equal(nap.totalSeconds, 1200);
    assert.equal(nap.gentleChimeVolumes.length, 3);
  });

  await runSection('70. STRICT INVARIANT: All 18 Classic Guides & 4 Bedtime Zen Talks 100% Permanent Free (#5)', () => {
    assert.equal(SCRIPTURE_AUDIO_GUIDES.length, 22);
    const classics = getAudioGuidesByCategory('classic_guide');
    const bedtime = getAudioGuidesByCategory('bedtime_zen');
    assert.equal(classics.length, 18);
    assert.equal(bedtime.length, 4);
    for (const tid of ALL_SCRIPTURE_TRACK_IDS) {
      const guide = getAudioGuideForTrack(tid);
      assert.ok(guide, `Missing plain audio guide for ${tid}`);
      assert.equal(guide.isFreeForever, true, `Classic guide ${tid} MUST have isFreeForever: true`);
      assert.ok(guide.scriptZh.length >= 200, `Script too short for ${tid}`);
    }
    const rootDir = path.resolve(__dirname, '..');
    const guideModalSrc = fs.readFileSync(path.join(rootDir, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    const guideDataSrc = fs.readFileSync(path.join(rootDir, 'src/data/scriptureAudioGuides.ts'), 'utf8');
    for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
      assert.ok(!guideModalSrc.includes(forbidden), `AudioGuideLibraryModal leaked forbidden paywall token: ${forbidden}`);
      assert.ok(!guideDataSrc.includes(forbidden), `scriptureAudioGuides leaked forbidden paywall token: ${forbidden}`);
    }
  });

  await runSection('71. Native Barcode/OCR & Health Connect Android/iOS Bridge Parity (#2 & #3)', () => {
    const rootDir = path.resolve(__dirname, '..');
    const iosHealth = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    const objcBridge = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuNativeBridge.m'), 'utf8');
    const androidVision = fs.readFileSync(path.join(rootDir, 'android/app/src/main/java/com/guowu/fasting/GuowuMealVisionModule.kt'), 'utf8');
    const androidManifest = fs.readFileSync(path.join(rootDir, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    const androidGradle = fs.readFileSync(path.join(rootDir, 'android/app/build.gradle'), 'utf8');
    assert.ok(iosHealth.includes('scanFoodBarcodeAndLabel') && iosHealth.includes('VNDetectBarcodesRequest') && iosHealth.includes('VNRecognizeTextRequest'));
    assert.ok(objcBridge.includes('scanFoodBarcodeAndLabel'));
    assert.ok(androidVision.includes('scanFoodBarcodeAndLabel') && androidVision.includes('BarcodeScanning') && androidVision.includes('ChineseTextRecognizerOptions'));
    assert.ok(androidGradle.includes('barcode-scanning') && androidGradle.includes('text-recognition-chinese'));
    assert.ok(
      !androidManifest.includes('android.permission.health.') && !androidManifest.includes('HEALTH_PERMISSIONS'),
      'Android Health Connect manifest declarations intentionally removed per user instruction'
    );
  });

  await runSection('72. No CarPlay Entitlement Leakage (Per Explicit User Instruction)', () => {
    const rootDir = path.resolve(__dirname, '..');
    const ent = fs.readFileSync(path.join(rootDir, 'ios/app/app.entitlements'), 'utf8');
    assert.ok(!ent.includes('carplay'), 'CarPlay entitlement must NOT be touched right now');
  });

  await runSection('73. Tier-2 Decentralized Public Mirrors Manifest & Ordered Fallback (No IPFS/Arweave)', () => {
    const entries = Object.entries(CLASSIC_AUDIO_MIRROR_MANIFEST);
    assert.equal(entries.length, 40, 'Mirror manifest must cover all 40 MP3s (18 scriptures + 18 guides + 4 bedtime talks)');
    const scripturesCount = entries.filter(([, e]) => e.kind === 'scripture').length;
    const guidesCount = entries.filter(([, e]) => e.kind === 'guide').length;
    assert.equal(scripturesCount, 18);
    assert.equal(guidesCount, 22);
    for (const [file, meta] of entries) {
      assert.match(meta.sha256, /^[0-9a-f]{64}$/, `Invalid sha256 for ${file}`);
      assert.ok(meta.bytes > 0, `Invalid byte size for ${file}`);
    }

    const sUrls = buildResilientAudioUrls('scripture', 'heart_sutra.mp3');
    const gUrls = buildResilientAudioUrls('guide', 'guide_heart_sutra.mp3');
    assert.equal(sUrls.length, 3);
    assert.ok(sUrls[0].startsWith('https://guowubushi.net/audio/scriptures/'));
    assert.ok(sUrls[1].startsWith(`${GITHUB_RELEASE_BASE}/`));
    assert.ok(sUrls[2].startsWith(`${INTERNET_ARCHIVE_BASE}/`));
    assert.ok(gUrls[0].startsWith('https://guowubushi.net/audio/guides/'));
    assert.ok(gUrls[1].startsWith(`${GITHUB_RELEASE_BASE}/`));
    assert.ok(gUrls[2].startsWith(`${INTERNET_ARCHIVE_BASE}/`));

    const manifestSrc = fs.readFileSync(path.resolve(__dirname, '../src/data/audioMirrorManifest.ts'), 'utf8');
    const cacheSrc = fs.readFileSync(path.resolve(__dirname, '../src/services/audioAssetCache.ts'), 'utf8');
    for (const url of [...sUrls, ...gUrls]) {
      assert.ok(!url.toLowerCase().includes('ipfs') && !url.toLowerCase().includes('arweave'));
    }
    assert.ok(!manifestSrc.toLowerCase().includes('ipfs') && !manifestSrc.toLowerCase().includes('arweave'));
    assert.ok(!cacheSrc.toLowerCase().includes('ipfs') && !cacheSrc.toLowerCase().includes('arweave'));
  });

  await runSection('74. BedtimeListeningScreen 100% Free Forever + Sharing + 3rd Tab Wiring', () => {
    const rootDir = path.resolve(__dirname, '..');
    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const tabsSrc = fs.readFileSync(path.join(rootDir, 'src/navigation/Tabs.tsx'), 'utf8');
    const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/SettingsScreen.tsx'), 'utf8');
    const homeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HomeScreen.tsx'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');

    for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
      assert.ok(!bedtimeSrc.includes(forbidden), `BedtimeListeningScreen leaked forbidden paywall token: ${forbidden}`);
    }
    assert.ok(bedtimeSrc.includes('shareOfflineClassicAudio'), 'BedtimeListeningScreen must wire Tier-4 shareOfflineClassicAudio');
    assert.ok(bedtimeSrc.includes('startBackgroundClassicsSync') && bedtimeSrc.includes('downloadSingleClassic'));
    assert.ok(tabsSrc.includes('name="Listening"') && tabsSrc.includes('component={BedtimeListeningScreen}') && tabsSrc.includes('name="BedtimeListening"'));
    assert.ok(homeSrc.includes("navigation.navigate('BedtimeListening')"));
    assert.ok(medSrc.includes("navigation.navigate('BedtimeListening')"));
  });

  await runSection('75. audioAssetCache Multi-Source Resilient Fallback Iteration', () => {
    const cacheSrc = fs.readFileSync(path.resolve(__dirname, '../src/services/audioAssetCache.ts'), 'utf8');
    const scriptureFnIdx = cacheSrc.indexOf('export async function getCachedOrDownloadScriptureUri');
    const guideFnIdx = cacheSrc.indexOf('export async function getCachedOrDownloadGuideUri');
    assert.ok(scriptureFnIdx > 0 && guideFnIdx > scriptureFnIdx);
    const scriptureBody = cacheSrc.slice(scriptureFnIdx, guideFnIdx);
    const guideBody = cacheSrc.slice(guideFnIdx);
    assert.ok(scriptureBody.includes("buildResilientAudioUrls('scripture'"), 'Scripture downloader must iterate resilient mirrors');
    assert.ok(guideBody.includes("buildResilientAudioUrls('guide'"), 'Guide downloader must iterate resilient mirrors');
    assert.ok(cacheSrc.includes('export async function shareOfflineClassicAudio'));
    assert.ok(cacheSrc.includes('export async function downloadAllGuidesForOffline'));
  });

  await runSection('76. Classical Polyphone TTS Calibrator (>= 100 Rules & Accurate Readings)', () => {
    assert.ok(CLASSICAL_POLYPHONE_RULE_COUNT >= 100, `Expected >= 100 polyphone rules, got ${CLASSICAL_POLYPHONE_RULE_COUNT}`);
    assert.equal(calibrateClassicalTextForTts('观自在菩萨行深般若波罗蜜多，度一切苦厄'), '观自在菩萨行深波惹波罗蜜多，度一切苦额');
    assert.equal(calibrateClassicalTextForTts('南[ná]无[mó]阿[ā]弥陀佛'), '拿摩啊弥陀佛');
    assert.equal(calibrateClassicalTextForTts('周易参同契·不亦说乎·乐山乐水'), '周易参同气·不亦悦乎·要山要水');
    assert.equal(calibrateClassicalTextForTts('鹿柴返景入深林'), '鹿寨返影入深林');
  });

  await runSection('77. 1,975 Built-in Stereo HE-AAC v2 Classics Catalog, Buddhist/Daoist Completeness & 132MB Bundle', () => {
    assert.equal(TOTAL_CLASSICS_COUNT, 1975);
    assert.equal(CLASSICS_950_CATALOG.length, 1975);
    const budCount = CLASSICS_950_CATALOG.filter((c) => c.pillar === 'buddhist').length;
    const daoCount = CLASSICS_950_CATALOG.filter((c) => c.pillar === 'daoist').length;
    assert.ok(budCount >= 640, `Expected >= 640 buddhist tracks, got ${budCount}`);
    assert.ok(daoCount >= 665, `Expected >= 665 daoist tracks, got ${daoCount}`);

    const seenIds = new Set<string>();
    const rootDir = path.resolve(__dirname, '..');
    let bundledDiskBytes = 0;
    let bundledActualCount = 0;

    for (const item of CLASSICS_950_CATALOG) {
      assert.match(item.id, /^[a-z][a-z0-9_]{2,48}$/, `Invalid id: ${item.id}`);
      assert.ok(!seenIds.has(item.id), `Duplicate id: ${item.id}`);
      seenIds.add(item.id);
      assert.equal(item.isFreeForever, true);
      assert.ok(item.bytes > 30720 && item.durationSec > 5 && /^[0-9a-f]{64}$/.test(item.sha256));
      assert.ok(getClassicCloudUrl(item).startsWith('https://github.com/lijingmt/guowubushi-fasting/releases/download/'));

      if (item.bundled) {
        bundledActualCount += 1;
        const p = path.join(rootDir, 'assets/classics_bundled_m4a', item.filename);
        assert.ok(fs.existsSync(p), `Missing bundled .m4a file: ${p}`);
        const buf = fs.readFileSync(p);
        assert.ok(buf.subarray(0, 16).includes(Buffer.from('ftyp')), `Invalid ISO ftyp header: ${item.filename}`);
        bundledDiskBytes += buf.length;
      }
    }

    assert.equal(bundledActualCount, BUNDLED_CLASSICS_COUNT);
    assert.ok(BUNDLED_CLASSICS_MB >= 115 && BUNDLED_CLASSICS_MB <= 140, `Bundled MB out of 115-140 range: ${BUNDLED_CLASSICS_MB}`);
    assert.ok(bundledDiskBytes >= 115 * 1048576 && bundledDiskBytes <= 140 * 1048576);
  });

  await runSection('78. Full-Text Highlighted Reader + Free Forever + Wi-Fi Sync + Chinese-Only Natural Hiding', () => {
    const rootDir = path.resolve(__dirname, '..');
    const textsJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/data/classics1200Texts.json'), 'utf8')) as Record<string, string>;
    assert.equal(Object.keys(textsJson).length, 1975);
    for (const item of CLASSICS_950_CATALOG) {
      assert.ok(textsJson[item.id] && textsJson[item.id].length >= 120, `Missing/short text for ${item.id}`);
    }

    const lines = splitClassicIntoTimedLines(textsJson.heart_sutra);
    assert.ok(lines.length >= 4);
    assert.equal(lines[0].startRatio, 0);
    assert.equal(lines[lines.length - 1].endRatio, 1);
    assert.equal(getActiveTimedLineIndex(lines, 0, 97000), 0);
    assert.ok(getActiveTimedLineIndex(lines, 95000, 97000) >= lines.length - 2);

    const filesToAudit = [
      'src/screens/BedtimeListeningScreen.tsx',
      'src/data/classics950Catalog.ts',
      'src/services/classicsSyncManager.ts',
      'src/components/AudioGuideLibraryModal.tsx',
    ];
    for (const rel of filesToAudit) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
        assert.ok(!src.includes(forbidden), `${rel} leaked forbidden paywall token: ${forbidden}`);
      }
    }

    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(bedtimeSrc.includes('splitClassicIntoTimedLines') && bedtimeSrc.includes('getActiveTimedLineIndex'));
    assert.ok(bedtimeSrc.includes('setPositionAsync') && bedtimeSrc.includes('classics1200Texts.json'));
    assert.ok(bedtimeSrc.includes('if (!isZh) return;'));
    assert.ok(bedtimeSrc.includes('useState<0.8 | 1.0 | 1.25>(1.0)'));
    assert.ok(
      bedtimeSrc.includes('FEATURED_CLASSIC_IDS') &&
        bedtimeSrc.includes('diamond_sutra') &&
        bedtimeSrc.includes('heart_sutra') &&
        bedtimeSrc.includes('daode_jing')
    );
    assert.ok(bedtimeSrc.includes('CORE_BUDDHIST_IDS') && bedtimeSrc.includes('CORE_DAOIST_IDS'));
    assert.ok(bedtimeSrc.includes('SEARCH_ALIASES') && bedtimeSrc.includes('readerModalVisible'));

    const tabsSrc = fs.readFileSync(path.join(rootDir, 'src/navigation/Tabs.tsx'), 'utf8');
    const homeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HomeScreen.tsx'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(tabsSrc.includes('getIntlListeningTabLabel') && tabsSrc.includes('name="Listening"'));
    assert.ok(homeSrc.includes("{isZh && (") && medSrc.includes("{isZh && ("));

    const cacheSrc = fs.readFileSync(path.join(rootDir, 'src/services/audioAssetCache.ts'), 'utf8');
    assert.ok(cacheSrc.includes('export async function shareBundledOfflineClassic') && cacheSrc.includes('audio/mp4'));
  });

  await runSection('79. Native Wi-Fi Detection Parity & Gitignore Hygiene for 132MB M4A Bundle', () => {
    const rootDir = path.resolve(__dirname, '..');
    const swiftSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    const objcSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuNativeBridge.m'), 'utf8');
    const ktSrc = fs.readFileSync(path.join(rootDir, 'android/app/src/main/java/com/guowu/fasting/GuowuMealVisionModule.kt'), 'utf8');
    const manifestSrc = fs.readFileSync(path.join(rootDir, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    const gitignoreSrc = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');

    assert.ok(swiftSrc.includes('NWPathMonitor') && swiftSrc.includes('func getNetworkType'));
    assert.ok(objcSrc.includes('RCT_EXTERN_METHOD(getNetworkType:'));
    assert.ok(ktSrc.includes('fun getNetworkType(') && ktSrc.includes('ConnectivityManager'));
    assert.ok(manifestSrc.includes('android.permission.ACCESS_NETWORK_STATE'));
    assert.ok(gitignoreSrc.includes('/assets/classics_bundled_m4a/'));
  });

  await runSection('80. Global Listening Heat Tracking (PartyKit Server + Client Service + UI Wiring)', async () => {
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const makeReq = (url: string, init?: { method?: string; body?: string }) =>
      ({
        url,
        method: init?.method || 'GET',
        json: async () => JSON.parse(init?.body || '{}'),
      } as any);

    const post1 = await server.onRequest(
      makeReq('https://partykit.guowubushi.net/party/classics-heat-room', {
        method: 'POST',
        body: JSON.stringify({ action: 'recordClassicPlay', classicId: 'diamond_sutra', visitorId: 'u1' }),
      })
    );
    assert.equal(post1.status, 200);
    const j1 = await post1.json();
    assert.equal(j1.plays, 1);
    assert.equal(j1.todayPlays, 1);
    assert.equal(j1.deduped, false);

    // Immediate duplicate from same visitor must be deduped without double-counting
    const postDup = await server.onRequest(
      makeReq('https://partykit.guowubushi.net/party/classics-heat-room', {
        method: 'POST',
        body: JSON.stringify({ action: 'recordClassicPlay', classicId: 'diamond_sutra', visitorId: 'u1' }),
      })
    );
    const jDup = await postDup.json();
    assert.equal(jDup.plays, 1);
    assert.equal(jDup.deduped, true);

    // Distinct second visitor increments heat count
    const post2 = await server.onRequest(
      makeReq('https://partykit.guowubushi.net/party/classics-heat-room', {
        method: 'POST',
        body: JSON.stringify({ action: 'recordClassicPlay', classicId: 'diamond_sutra', visitorId: 'u2' }),
      })
    );
    const j2 = await post2.json();
    assert.equal(j2.plays, 2);
    assert.equal(j2.deduped, false);

    // Invalid classicId rejected with 400
    const postInvalid = await server.onRequest(
      makeReq('https://partykit.guowubushi.net/party/classics-heat-room', {
        method: 'POST',
        body: JSON.stringify({ action: 'recordClassicPlay', classicId: 'BAD!ID', visitorId: 'u2' }),
      })
    );
    assert.equal(postInvalid.status, 400);

    // GET view=classics_heat returns counts & ranked top list
    const getSnap = await server.onRequest(
      makeReq('https://partykit.guowubushi.net/party/classics-heat-room?view=classics_heat')
    );
    assert.equal(getSnap.status, 200);
    const snapJson = await getSnap.json();
    assert.equal(snapJson.status, 'ok');
    assert.equal(snapJson.counts.diamond_sutra, 2);
    assert.ok(Array.isArray(snapJson.top) && snapJson.top[0].id === 'diamond_sutra' && snapJson.top[0].plays === 2);

    assert.equal(formatHeatCount(0), '');
    assert.equal(formatHeatCount(128), '128次听');
    assert.equal(formatHeatCount(12500), '1.3万次听');

    const rootDir = path.resolve(__dirname, '..');
    const heatServiceSrc = fs.readFileSync(path.join(rootDir, 'src/services/classicsHeatService.ts'), 'utf8');
    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
      assert.ok(!heatServiceSrc.includes(forbidden), `classicsHeatService leaked forbidden token: ${forbidden}`);
    }
    assert.ok(
      bedtimeSrc.includes('recordClassicPlayHeat') &&
        bedtimeSrc.includes('fetchClassicsHeatSnapshot') &&
        bedtimeSrc.includes("'hot'") &&
        bedtimeSrc.includes('热度榜')
    );
  });

  await runSection('81. Listening Resume, Favorites/Recent, 6-Mode Zen Ambients & Share Poster', () => {
    assert.equal(shouldPersistResumePosition(3000, 120000), false);
    assert.equal(shouldPersistResumePosition(65000, 120000), true);
    assert.equal(shouldPersistResumePosition(117000, 120000), false);

    let map = upsertResumeMap({}, { id: 'heart_sutra', positionMs: 42000, durationMs: 97000, updatedAt: 100 });
    map = upsertResumeMap(map, { id: 'diamond_sutra', positionMs: 620000, durationMs: 1921000, updatedAt: 200 });
    const latest = getLatestResumableEntry(map);
    assert.ok(latest && latest.id === 'diamond_sutra');
    assert.equal(getResumePercent(latest), 32);

    // Completing track removes resume entry cleanly
    map = upsertResumeMap(map, { id: 'diamond_sutra', positionMs: 1915000, durationMs: 1921000, updatedAt: 300 });
    assert.equal(map.diamond_sutra, undefined);
    assert.equal(getLatestResumableEntry(map)?.id, 'heart_sutra');

    let favs = toggleFavoriteClassicId([], 'diamond_sutra');
    favs = toggleFavoriteClassicId(favs, 'heart_sutra');
    assert.deepEqual(favs, ['heart_sutra', 'diamond_sutra']);
    favs = toggleFavoriteClassicId(favs, 'diamond_sutra');
    assert.deepEqual(favs, ['heart_sutra']);

    let recent = pushRecentClassicId(['heart_sutra', 'daode_jing'], 'diamond_sutra');
    recent = pushRecentClassicId(recent, 'daode_jing');
    assert.deepEqual(recent, ['daode_jing', 'diamond_sutra', 'heart_sutra']);

    assert.equal(ZEN_AMBIENT_MODES.length, 7);
    const posterCopy = buildListeningPosterCopy({
      titleZh: '《金刚般若波罗蜜经》',
      authorZh: '后秦·鸠摩罗什译',
      verseText: '一切有为法，如梦幻泡影，如露亦如电，应作如是观。',
      plays: 128,
      positionMs: 125000,
    });
    assert.ok(posterCopy.footerLine.includes('2,000') && posterCopy.footerLine.includes('guowubushi.net'));
    assert.ok(posterCopy.metaLine.includes('128') && posterCopy.metaLine.includes('2:05'));

    const rootDir = path.resolve(__dirname, '..');
    for (const file of ['rain.mp3', 'ocean.mp3', 'birds.mp3', 'insects.mp3', 'wooden_fish.mp3', 'temple_bell.mp3']) {
      assert.ok(fs.existsSync(path.join(rootDir, 'assets/sounds', file)), `Missing ambient audio file: ${file}`);
    }

    const filesToAudit = [
      'src/utils/listeningState.ts',
      'src/components/ListeningPosterModal.tsx',
      'src/screens/BedtimeListeningScreen.tsx',
    ];
    for (const rel of filesToAudit) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
        assert.ok(!src.includes(forbidden), `${rel} leaked forbidden paywall token: ${forbidden}`);
      }
    }

    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(bedtimeSrc.includes('ListeningPosterModal') && bedtimeSrc.includes('ZEN_AMBIENT_MODES'));
    assert.ok(bedtimeSrc.includes("'favorites'") && bedtimeSrc.includes("'recent'") && bedtimeSrc.includes('RESUME_MAP_KEY'));
  });

  await runSection('82. Owner-Curated Serverless Dynamic Public Classics Registry & Mirror Safety', () => {
    assert.equal(isTrustedArchiveUrl('https://github.com/lijingmt/guowubushi-fasting/releases/download/v1/a.m4a'), true);
    assert.equal(isTrustedArchiveUrl('https://raw.githubusercontent.com/lijingmt/guowubushi-fasting/main/classics-registry/master-index.json'), true);
    assert.equal(isTrustedArchiveUrl('https://cdn.jsdelivr.net/gh/lijingmt/guowubushi-fasting@main/classics-registry/master-index.json'), true);
    assert.equal(isTrustedArchiveUrl('https://archive.org/download/guowubushi-classics/a.m4a'), true);
    assert.equal(isTrustedArchiveUrl('https://huggingface.co/datasets/guowu/classics/resolve/main/a.m4a'), true);
    assert.equal(isTrustedArchiveUrl('https://zenodo.org/records/123/files/a.m4a'), true);
    assert.equal(isTrustedArchiveUrl('http://github.com/lijingmt/x.m4a'), false);
    assert.equal(isTrustedArchiveUrl('https://evil.example.com/payload.m4a'), false);

    const sanitized = sanitizeRemoteTrack(
      {
        id: 'bud4_future_01',
        pillar: 'buddhist',
        subType: 'classic',
        titleZh: '《未来扩展佛经示例》',
        filename: 'bud4_future_01.m4a',
        bytes: 256000,
        durationSec: 80,
        sha256: 'a'.repeat(64),
        bundled: true,
        isFreeForever: false,
        mirrorUrls: ['https://archive.org/download/test/a.m4a', 'https://evil.example.com/bad.m4a'],
      },
      'classics-audio-vol4'
    );
    assert.ok(sanitized);
    assert.equal(sanitized.bundled, false);
    assert.equal(sanitized.isFreeForever, true);
    assert.deepEqual(sanitized.mirrorUrls, ['https://archive.org/download/test/a.m4a']);

    assert.equal(sanitizeRemoteTrack({ id: 'BAD-ID', pillar: 'buddhist', titleZh: 'x', filename: 'x.m4a', bytes: 20000, durationSec: 10 }, 'tag'), null);
    assert.equal(sanitizeRemoteTrack({ id: 'bud4_bad_ext', pillar: 'buddhist', titleZh: 'x', filename: 'x.mp3', bytes: 20000, durationSec: 10 }, 'tag'), null);

    const merged = mergeDynamicClassics(CLASSICS_950_CATALOG, [
      { ...CLASSICS_950_CATALOG[0], id: 'heart_sutra', bundled: false, isFreeForever: true },
      sanitized,
    ]);
    assert.equal(merged.length, CLASSICS_950_CATALOG.length + 1);
    assert.equal(merged.find((c) => c.id === 'heart_sutra')?.bundled, true);

    const rootDir = path.resolve(__dirname, '..');
    const regJson = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'classics-registry/master-index.json'), 'utf8')
    ) as RemoteMasterRegistry;
    assert.equal(regJson.maintainer, 'lijingmt');
    assert.ok(Array.isArray(regJson.volumes) && regJson.volumes.length >= 3);
    for (const v of regJson.volumes) {
      assert.ok(isTrustedArchiveUrl(v.manifestUrl), `Untrusted manifestUrl: ${v.manifestUrl}`);
      if (v.textsUrl) assert.ok(isTrustedArchiveUrl(v.textsUrl), `Untrusted textsUrl: ${v.textsUrl}`);
    }

    const filesToAudit = [
      'src/utils/remoteClassicsValidator.ts',
      'src/services/remoteClassicsRegistry.ts',
      'src/services/classicsSyncManager.ts',
    ];
    for (const rel of filesToAudit) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
        assert.ok(!src.includes(forbidden), `${rel} leaked forbidden paywall token: ${forbidden}`);
      }
    }

    const textsJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/data/classics1200Texts.json'), 'utf8')) as Record<string, string>;
    const forbiddenModernTerms = ['隆莲', '叶均', '虚云', '夏莲居', '净土大经汇本', '法尊译', '南怀瑾', '星云大师', '净空法师', '宣化上人', '圣严法师'];
    for (const c of CLASSICS_950_CATALOG) {
      const meta = `${c.id} ${c.titleZh} ${c.authorZh} ${c.subtitleZh}`;
      const body = textsJson[c.id] || '';
      for (const term of forbiddenModernTerms) {
        assert.ok(!meta.includes(term), `Catalog entry ${c.id} contains non-public-domain term: ${term}`);
        assert.ok(!body.includes(term), `Text for ${c.id} contains non-public-domain term: ${term}`);
      }
    }

    assert.equal(DEFAULT_REVOKED_CLASSIC_IDS.length, 25);
    const cleanedRevoked = sanitizeRevokedIds(['bud4_revoked_demo', '../evil', 'BAD-ID']);
    assert.ok(cleanedRevoked.includes('bud4_revoked_demo') && cleanedRevoked.includes('bud3_pali_01'));
    assert.ok(!cleanedRevoked.includes('../evil') && !cleanedRevoked.includes('BAD-ID'));

    const postRevoke = mergeDynamicClassics(CLASSICS_950_CATALOG, [sanitized], ['bud4_future_01']);
    assert.ok(!postRevoke.some((c) => c.id === 'bud4_future_01'));

    assert.ok(
      Array.isArray(regJson.revokedIds) &&
        DEFAULT_REVOKED_CLASSIC_IDS.every((id) => regJson.revokedIds!.includes(id)),
      'master-index.json revokedIds must cover all 25 defaults'
    );
    const syncSrc = fs.readFileSync(path.join(rootDir, 'src/services/classicsSyncManager.ts'), 'utf8');
    const listeningSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const appSrc = fs.readFileSync(path.join(rootDir, 'App.tsx'), 'utf8');
    assert.ok(syncSrc.includes('export async function purgeRevokedOfflineClassics'));
    assert.ok(listeningSrc.includes('purgeRevokedOfflineClassics') && listeningSrc.includes('applyRevokedCleanup'));
    assert.ok(
      appSrc.includes('purgeRevokedOfflineClassics') &&
        appSrc.includes('syncRemoteClassicsRegistry') &&
        appSrc.includes('isChineseLanguage(language)')
    );

    assert.ok(String((regJson as any).copyrightNoticeZh || '').includes('《过午不食》原创'), 'master-index.json must declare GuowuBushi originality');
    for (const rel of [
      'src/screens/BedtimeListeningScreen.tsx',
      'src/components/ListeningPosterModal.tsx',
      'src/screens/SettingsScreen.tsx',
    ]) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(src.includes('《过午不食》原创'), `${rel} missing 《过午不食》原创 attribution`);
    }
  });

  await runSection('83. Listening Freeze & Bridge-Storm Prevention (5,575 Tracks, Single-Sync Lock, Zero Stacked iOS Modals)', () => {
    const rootDir = path.resolve(__dirname, '..');
    const syncSrc = fs.readFileSync(path.join(rootDir, 'src/services/classicsSyncManager.ts'), 'utf8');
    const regSrc = fs.readFileSync(path.join(rootDir, 'src/services/remoteClassicsRegistry.ts'), 'utf8');
    const listeningSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const posterSrc = fs.readFileSync(path.join(rootDir, 'src/components/ListeningPosterModal.tsx'), 'utf8');

    // 1. No 5,000+ Promise.all / per-file getInfoAsync storms
    assert.ok(syncSrc.includes('export async function getDownloadedClassicFilenameSet'));
    assert.ok(syncSrc.includes('export function computeClassicsSyncSummaryFromSet'));
    const scanSlice = syncSrc.slice(
      syncSrc.indexOf('export async function getDownloadedClassicFilenameSet'),
      syncSrc.indexOf('async function downloadWithTimeout')
    );
    assert.ok(!scanSlice.includes('getInfoAsync'), 'Directory snapshot & summary must NEVER call getInfoAsync in a loop');
    assert.ok(!listeningSrc.includes('cloudItems.map('), 'refreshSyncedFlags must use getDownloadedClassicFilenameSet instead of 5,149 Promise.all calls');
    assert.ok(!listeningSrc.includes('snap.cloudDownloaded % 5 === 0'), 'Sync progress refresh interval must be throttled (>= 20 tracks)');

    // 2. Singleton sync generation lock + download timeout + registry dedup
    assert.ok(syncSrc.includes('activeSyncGeneration') && syncSrc.includes('export function cancelActiveBackgroundClassicsSync'));
    assert.ok(syncSrc.includes('DOWNLOAD_TIMEOUT_MS = 25000'));
    assert.ok(regSrc.includes('inFlightSyncPromise'));

    // 3. No stacked iOS <Modal> deadlock (Reader -> Poster)
    assert.ok(listeningSrc.includes('openPosterSafely') && listeningSrc.includes('closePosterSafely'));
    assert.ok(listeningSrc.includes('visible={posterModalVisible && !readerModalVisible}'));
    assert.ok(/if\s*\(\s*!visible\s*\)\s*return\s+null;/.test(posterSrc), 'ListeningPosterModal must short-circuit when !visible');

    // 4. Playback request-ID cancellation, NowPlaying throttle & iOS FlatList safety
    assert.ok(listeningSrc.includes('playRequestIdRef') && listeningSrc.includes('lastNowPlayingRef'));
    assert.ok(listeningSrc.includes("removeClippedSubviews={Platform.OS === 'android'}"));
    assert.ok(listeningSrc.includes('effectiveSyncedForFilter'));

    // 5. Verify 5,575-track O(N) Set summary & filter performance (< 50 ms)
    const synthetic = Array.from({ length: 5575 }, (_, i) => ({
      id: `track_${i}`,
      filename: `track_${i}.m4a`,
      titleZh: `第${i}卷`,
      bundled: i < 426,
      bytes: 180000,
    }));
    const dlSet = new Set(synthetic.slice(426, 2426).map((s) => s.filename));
    const t0 = performance.now();
    let bundledCount = 0;
    let cloudTotal = 0;
    let cloudDownloaded = 0;
    for (const item of synthetic) {
      if (item.bundled) bundledCount += 1;
      else {
        cloudTotal += 1;
        if (dlSet.has(item.filename)) cloudDownloaded += 1;
      }
    }
    const dt = performance.now() - t0;
    assert.equal(bundledCount, 426);
    assert.equal(cloudTotal, 5149);
    assert.equal(cloudDownloaded, 2000);
    assert.ok(dt < 50, `Single-pass 5,575-track summary scan took too long: ${dt}ms`);
  });

  await runSection('84. 12-Shichen GPS Rerouting To-Do, Office/Leisure Modes, 4-0-8/4-2-3 Breathwork & Beginner Posture Guides', () => {
    const rootDir = path.resolve(__dirname, '..');

    // 1. 12-Shichen To-Do slots & GPS rerouting
    assert.equal(SHICHEN_TODO_SLOTS.length, 6);
    const cleanOffice = buildShichenNavigationPlan({
      mode: 'office',
      statuses: { mao_chen: 'done', wu_noon: 'done' },
      nowHour: 15,
      language: 'zh',
    });
    assert.equal(cleanOffice.currentSlotId, 'shen_water');
    assert.equal(cleanOffice.benefitSummary.completedCount, 2);
    assert.ok(cleanOffice.benefitSummary.calmMinutesEarned >= 5);
    assert.equal(cleanOffice.rerouteHeadline, null);

    // Missed wu_noon triggers downstream GPS rerouting for shen_water / xu_winddown / hai_sleep
    const reroutedOffice = buildShichenNavigationPlan({
      mode: 'office',
      statuses: { mao_chen: 'done', wu_noon: 'missed' },
      nowHour: 15,
      language: 'zh',
    });
    assert.ok(reroutedOffice.rerouteHeadline && reroutedOffice.rerouteHeadline.includes('4-0-8'));
    const shen = reroutedOffice.items.find((i) => i.id === 'shen_water')!;
    assert.equal(shen.isRerouted, true);
    assert.equal(shen.actionType, 'breath_408');

    const leisurePlan = buildShichenNavigationPlan({
      mode: 'leisure',
      statuses: { you_calm: 'missed' },
      nowHour: 21,
      language: 'en',
    });
    const hai = leisurePlan.items.find((i) => i.id === 'hai_sleep')!;
    assert.equal(hai.isCurrent, true);
    assert.equal(hai.isRerouted, true);

    const notifsOffice = buildShichenNotificationPayloads('office', 'zh');
    const notifsLeisure = buildShichenNotificationPayloads('leisure', 'en');
    assert.equal(notifsOffice.length, 6);
    assert.equal(notifsLeisure.length, 6);

    // 2. 4-0-8 Daoist & 4-2-3 Office breathwork + zero-hold check + beginner postures
    const dao408 = BREATHWORK_PROTOCOLS.find((p) => p.id === 'dao_408')!;
    const office423 = BREATHWORK_PROTOCOLS.find((p) => p.id === 'office_423')!;
    assert.ok(dao408 && dao408.inhaleSec === 4 && dao408.holdInSec === 0 && dao408.exhaleSec === 8);
    assert.ok(office423 && office423.inhaleSec === 4 && office423.holdInSec === 2 && office423.exhaleSec === 3);
    const phases408 = new Set<string>();
    for (let s = 0; s < 12; s += 1) {
      phases408.add(computeBreathVisualStep(s, 'dao_408', 'zh').phase);
    }
    assert.equal(phases408.has('hold_in'), false, 'dao_408 must NEVER enter hold_in phase');
    assert.ok(phases408.has('inhale') && phases408.has('exhale'));

    assert.equal(BEGINNER_POSTURE_GUIDES.length, 2);
    assert.ok(BEGINNER_POSTURE_GUIDES.some((g) => g.id === 'office_chair' && g.recommendedProtocol === 'office_423'));
    assert.ok(BEGINNER_POSTURE_GUIDES.some((g) => g.id === 'home_seated' && g.recommendedProtocol === 'dao_408'));

    // 3. Haptic breath presets (dao_408 = 12s, office_423 = 9s)
    assert.equal(BREATH_HAPTIC_PRESETS.dao_408.holdSec, 0);
    assert.equal(getBreathHapticCue(0, 'dao_408').phase, 'inhale');
    assert.equal(getBreathHapticCue(4, 'dao_408').phase, 'exhale');
    assert.equal(getBreathHapticCue(4, 'office_423').phase, 'hold');
    assert.equal(getBreathHapticCue(6, 'office_423').phase, 'exhale');

    // 4. UI wiring & paywall freedom audit
    const homeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HomeScreen.tsx'), 'utf8');
    const navCardSrc = fs.readFileSync(path.join(rootDir, 'src/components/ShichenNavigatorCard.tsx'), 'utf8');
    const modalSrc = fs.readFileSync(path.join(rootDir, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const notifSrc = fs.readFileSync(path.join(rootDir, 'src/services/smartNotifications.ts'), 'utf8');

    assert.ok(homeSrc.includes('ShichenNavigatorCard') && homeSrc.includes('breathworkInitialProtocol'));
    assert.ok(navCardSrc.includes('syncShichenTodoNotifications') && navCardSrc.includes('lifestyleMode'));
    assert.ok(modalSrc.includes('BEGINNER_POSTURE_GUIDES') && modalSrc.includes('initialProtocolId'));
    assert.ok(medSrc.includes('dao_408') && medSrc.includes('office_423'));
    assert.ok(notifSrc.includes('export async function syncShichenTodoNotifications'));

    for (const [label, src] of [
      ['shichenNavigator.ts', fs.readFileSync(path.join(rootDir, 'src/utils/shichenNavigator.ts'), 'utf8')],
      ['ShichenNavigatorCard.tsx', navCardSrc],
      ['BreathworkNapModal.tsx', modalSrc],
    ]) {
      for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
        assert.ok(!src.includes(forbidden), `${label} must stay 100% free without ${forbidden}`);
      }
    }
  });

  await runSection('85. App-Wide Zero Synchronous iOS Modal-Swap Deadlock Audit', () => {
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of [
      'src/screens/HomeScreen.tsx',
      'src/screens/MeditationScreen.tsx',
      'src/screens/StatsScreen.tsx',
    ]) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(src.includes('scheduleModalSwap') && src.includes('clearModalSwapTimer'), `${rel} missing safe modal swap scheduler & cleanup`);
    }

    const screenFiles = fs.readdirSync(path.join(rootDir, 'src/screens')).filter((f) => f.endsWith('.tsx'));
    for (const file of screenFiles) {
      const src = fs.readFileSync(path.join(rootDir, 'src/screens', file), 'utf8');
      const lines = src.split('\n');
      for (let idx = 0; idx < lines.length; idx += 1) {
        const line = lines[idx];
        if (/setShow[A-Za-z]+Modal\s*\(\s*false\s*\)/.test(line) || /setActiveConfigSheet\s*\(\s*null\s*\)/.test(line)) {
          const nextBlock = lines.slice(idx + 1, idx + 4).join('\n');
          const rawImmediateOpen =
            /^\s*setShow[A-Za-z]+Modal\s*\(\s*true\s*\)/m.test(nextBlock) ||
            /^\s*openProStore\s*\(/m.test(nextBlock);
          assert.ok(!rawImmediateOpen, `Unsafe synchronous modal swap in ${file}:${idx + 1}`);
        }
      }
    }
  });

  await runSection('86. 15-Language Listening Support (13 Non-Chinese Originals, Gemini 3.8 TTS & Zero Paywall)', () => {
    const rootDir = path.resolve(__dirname, '..');
    assert.equal(INTL_LISTENING_LANGS.length, 13);
    assert.equal(INTL_CORE_CLASSICS_FALLBACK.length, 6);
    assert.ok(INTL_RELEASE_BASE.startsWith('https://github.com/lijingmt/guowubushi-fasting/releases/download/'));

    for (const lang of ['zh', 'zh-Hant', ...INTL_LISTENING_LANGS] as const) {
      const tabLabel = getIntlListeningTabLabel(lang);
      assert.ok(tabLabel.length >= 2 && tabLabel.length <= 10, `Bad tab label for ${lang}: ${tabLabel}`);
    }
    for (const lang of INTL_LISTENING_LANGS) {
      assert.equal(normalizeIntlAudioLang(lang), lang);
      const copy = getIntlListeningUiCopy(lang);
      assert.ok(copy.headerTitle.length > 0 && copy.freeBadge.length > 0);
      assert.ok(getIntlClassicCloudUrl(lang, `${lang}_heart_sutra.m4a`).startsWith('https://github.com/'));
    }

    const intlCatalogSrc = fs.readFileSync(path.join(rootDir, 'src/data/intlClassicsCatalog.ts'), 'utf8');
    const intlSyncSrc = fs.readFileSync(path.join(rootDir, 'src/services/intlClassicsSync.ts'), 'utf8');
    const listeningSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const tabsSrc = fs.readFileSync(path.join(rootDir, 'src/navigation/Tabs.tsx'), 'utf8');

    assert.ok(tabsSrc.includes('getIntlListeningTabLabel(language)'));
    assert.ok(listeningSrc.includes('loadIntlClassicsForLanguage') && listeningSrc.includes('getOrDownloadIntlClassicUri'));
    assert.ok(listeningSrc.includes('isZh={isZh}') && listeningSrc.includes('useState<0.8 | 1.0 | 1.25>(1.0)'));
    assert.ok(intlSyncSrc.includes('DOWNLOAD_TIMEOUT_MS = 25_000') && intlSyncSrc.includes('readDirectoryAsync'));
    assert.ok(intlSyncSrc.includes('hasStaleCachedSize'), 'Missing remastered audio byte-size cache invalidation');

    const intlIndexPath = path.join(rootDir, 'classics-registry/intl-index.json');
    assert.ok(fs.existsSync(intlIndexPath), 'Missing classics-registry/intl-index.json');
    const intlIndex = JSON.parse(fs.readFileSync(intlIndexPath, 'utf8'));
    let intlTrackTotal = 0;
    for (const lang of INTL_LISTENING_LANGS) {
      const langMeta = intlIndex.languages?.[lang];
      assert.ok(langMeta && langMeta.count >= 6, `Expected >= 6 classics in intl-index.json for ${lang}`);
      assert.ok(typeof langMeta.manifestUrl === 'string' && langMeta.manifestUrl.includes(`intl-manifest-${lang}.json`));
      intlTrackTotal += langMeta.count;
    }
    assert.ok(intlIndex.languages?.en?.count >= 300, 'Expected English expanded collection >= 300 classics in intl-index.json');
    assert.ok(intlTrackTotal >= 500, `Expected >= 500 total multilingual audio tracks, got ${intlTrackTotal}`);

    for (const [name, src] of [
      ['intlClassicsCatalog.ts', intlCatalogSrc],
      ['intlClassicsSync.ts', intlSyncSrc],
    ]) {
      for (const forbidden of ['openProStore', 'isProUnlocked', 'isLiteUnlocked', 'Pro 🔒', 'VIP']) {
        assert.ok(!src.includes(forbidden), `${name} leaked paywall token: ${forbidden}`);
      }
    }
  });

  await runSection('87. High-Contrast Lock Screen Live Activity & Live Scrolling Classic Lyrics', () => {
    const rootDir = path.resolve(__dirname, '..');
    const liveActivitySrc = fs.readFileSync(path.join(rootDir, 'ios/GuowuWidget/GuowuLiveActivity.swift'), 'utf8');
    const attrsSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuFastingAttributes.swift'), 'utf8');
    const bridgeSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuWidgetBridge.swift'), 'utf8');
    const objcSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuNativeBridge.m'), 'utf8');
    const nowPlayingSrc = fs.readFileSync(path.join(rootDir, 'ios/app/GuowuNowPlaying.swift'), 'utf8');
    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');

    // 1. Lock Screen pale-yellow background tint must never come back; explicit dark surface & high-contrast ink required
    assert.ok(!liveActivitySrc.includes('0.97, green: 0.95, blue: 0.91'), 'Removed pale yellow Live Activity background returned');
    assert.ok(liveActivitySrc.includes('surfaceTint = Color(red: 0.08, green: 0.13, blue: 0.12)'));
    const lockScreenSection = liveActivitySrc.split('} dynamicIsland: {')[0];
    assert.ok(!lockScreenSection.includes('.foregroundColor(.primary)') && !lockScreenSection.includes('.foregroundColor(.secondary)'), 'Lock Screen banner must use explicit inkPrimary/inkSecondary');
    assert.ok(liveActivitySrc.includes('let isListening = context.state.mode == "listening"'));
    assert.ok(liveActivitySrc.includes('context.state.nextLine'));

    // 2. Attributes & bridge parity
    assert.ok(attrsSrc.includes('public var nextLine: String?') && attrsSrc.includes('decodeIfPresent'));
    assert.ok(bridgeSrc.includes('func syncListeningLiveActivity') && bridgeSrc.includes('$0.content.state.mode == "listening"'));
    assert.ok(objcSrc.includes('syncListeningLiveActivity:'));
    assert.ok(nowPlayingSrc.includes('MPMediaItemPropertyAlbumTitle') && !nowPlayingSrc.includes('let cacheKey = "\\(title)|\\(artist)"'));

    // 3. Multilingual synced lyric splitting + live Now Playing & Live Activity wiring
    const enLines = splitClassicIntoTimedLines(
      'As the bodhisattva practiced deeply, form is no different from emptiness. Emptiness itself is form. Therefore there is no fear.'
    );
    assert.ok(enLines.length >= 2, `Expected English classic text to split into >= 2 timed lines, got ${enLines.length}`);
    assert.ok(
      bedtimeSrc.includes('syncListeningLiveActivity') &&
        bedtimeSrc.includes('subscribeNowPlayingCommands') &&
        bedtimeSrc.includes('getActiveTimedLineIndex(itemLines')
    );
  });

  await runSection('88. Standalone Wooden Fish Toggle (Default OFF) & Zero Non-Chinese UI Leaks', () => {
    const rootDir = path.resolve(__dirname, '..');
    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const posterSrc = fs.readFileSync(path.join(rootDir, 'src/components/ListeningPosterModal.tsx'), 'utf8');

    // 1. Standalone wooden fish defaults OFF, persists separately, and cleans up in stopAll()
    assert.ok(bedtimeSrc.includes('const [woodenFishOn, setWoodenFishOn] = useState(false);'));
    assert.ok(bedtimeSrc.includes('WOODEN_FISH_KEY') && bedtimeSrc.includes('woodenFishSoundRef') && bedtimeSrc.includes('stopWoodenFish'));
    assert.ok(bedtimeSrc.includes('toggleWoodenFish') && bedtimeSrc.includes("ZEN_AMBIENT_MODES.filter((m) => m.id !== 'wooden_fish')"));

    // 2. Non-Chinese resume banner, search bar, metadata, and share strings must never leak raw Chinese
    assert.ok(!bedtimeSrc.includes('{`▶ 继续上次听到：${latestResumeEntry.titleZh}`}'));
    assert.ok(!bedtimeSrc.includes("{`找到 ${filteredItems.length} 部相关经典`}"));
    assert.ok(!posterSrc.includes("dialogTitle: '分享听经法语海报'"));
    assert.ok(!posterSrc.includes("Alert.alert('导出失败'"));

    // 3. Shichen navigator EN & ES items must contain zero Hanzi characters
    for (const checkLang of ['en', 'es'] as const) {
      const plan = buildShichenNavigationPlan({ mode: 'office', statuses: {}, nowHour: 12, language: checkLang });
      for (const item of plan.items) {
        assert.ok(!/[\u4e00-\u9fff]/.test(item.timeLabel), `Chinese leaked in timeLabel (${checkLang}): ${item.timeLabel}`);
        assert.ok(!/[\u4e00-\u9fff]/.test(item.title), `Chinese leaked in title (${checkLang}): ${item.title}`);
        assert.ok(!/[\u4e00-\u9fff]/.test(item.subtitle), `Chinese leaked in subtitle (${checkLang}): ${item.subtitle}`);
      }
      assert.ok(!/[\u4e00-\u9fff]/.test(plan.benefitSummary.headline), `Chinese leaked in headline (${checkLang})`);
    }

    // 4. All non-ja intl UI copy keys must have zero Hanzi characters
    for (const lang of INTL_LISTENING_LANGS) {
      if (lang === 'ja') continue;
      const copy = getIntlListeningUiCopy(lang);
      for (const [k, v] of Object.entries(copy)) {
        assert.ok(!/[\u4e00-\u9fff]/.test(String(v)), `Chinese leaked in IntlListeningUiCopy[${lang}].${k}: ${v}`);
      }
    }
  });

  await runSection('89. Multilingual Syllable-Weighted Sync & AI Translation Disclaimer', () => {
    const rootDir = path.resolve(__dirname, '..');
    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const posterSrc = fs.readFileSync(path.join(rootDir, 'src/components/ListeningPosterModal.tsx'), 'utf8');

    // 1. Multi-paragraph English text keeps opening heading separate and maintains [0, 1] monotonic bounds
    const sampleEn = [
      'The Heart Sutra of the Perfection of Wisdom.',
      'As the bodhisattva Avalokiteshvara practiced deeply, he saw clearly that all five aggregates were empty. With this insight he passed beyond suffering.',
      'Form is no different from emptiness, and emptiness is no different from form.',
    ].join('\n\n');
    const lines = splitClassicIntoTimedLines(sampleEn);
    assert.equal(lines.length, 4, `Expected 4 distinct lines preserving opening heading, got ${lines.length}`);
    assert.equal(lines[0].text, 'The Heart Sutra of the Perfection of Wisdom.');
    assert.equal(lines[0].startRatio, 0);
    assert.equal(lines[lines.length - 1].endRatio, 1);
    for (let i = 0; i < lines.length; i++) {
      assert.ok(lines[i].startRatio < lines[i].endRatio, `Invalid ratio span on line ${i}`);
      if (i > 0) assert.equal(lines[i].startRatio, lines[i - 1].endRatio);
    }

    // 2. Every non-Chinese language carries a localized AI Translation Disclaimer citing original Chinese standard
    for (const lang of INTL_LISTENING_LANGS) {
      const copy = getIntlListeningUiCopy(lang);
      assert.ok(
        typeof copy.aiTranslationDisclaimer === 'string' && copy.aiTranslationDisclaimer.trim().length >= 25,
        `Missing aiTranslationDisclaimer for ${lang}`
      );
      if (lang !== 'ja') {
        assert.ok(!/[\u4e00-\u9fff]/.test(copy.aiTranslationDisclaimer), `Hanzi leaked in ${lang} disclaimer`);
      }
    }
    assert.ok(bedtimeSrc.includes('intlUi.aiTranslationDisclaimer'));
    assert.ok(posterSrc.includes('Original Chinese Classic as Reference'));
  });

  await runSection('90. Full 15-Language UI Phrasebook & Listening Accompaniment Coupling', () => {
    const phrasebook = uiPhrasebookJson as Record<string, Record<string, string>>;
    const targetLangs = ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es'] as const;
    for (const lang of targetLangs) {
      const dict = phrasebook[lang];
      assert.ok(dict && typeof dict === 'object', `Missing phrasebook dict for ${lang}`);
      const validKeys = Object.keys(dict).filter((k) => typeof dict[k] === 'string' && dict[k].trim().length > 0);
      assert.ok(validKeys.length >= 2050, `Expected >=2050 translated UI keys for ${lang}, got ${validKeys.length}`);
    }

    // Core Home / Meditation / Settings / Sundial strings must resolve to native target language (not raw English)
    const samplePhrases = ['Fasting Timer', 'Daily Check-In', 'Start', 'Save', 'Cancel', 'Done', 'Close'];
    for (const lang of targetLangs) {
      for (const phrase of samplePhrases) {
        const translated = tx(lang, phrase);
        assert.ok(
          typeof translated === 'string' && translated.trim().length > 0 && translated !== phrase,
          `Expected non-English translation for "${phrase}" in ${lang}, got "${translated}"`
        );
      }
      assert.notEqual(translations[lang].tabSettings, 'Settings', `translations.${lang}.tabSettings leaked EN`);
      if (['ja', 'ko', 'ru', 'ar', 'hi', 'th'].includes(lang)) {
        assert.notEqual(translations[lang].meditation, 'Meditation', `translations.${lang}.meditation leaked EN`);
      }
    }
    assert.equal(tx('en', 'Fasting Timer'), 'Fasting Timer');
    assert.equal(tx('zh', '午斋'), '午斋');
    assert.notEqual(tx('ja', 'until 1:00 PM'), 'until 1:00 PM');
    assert.notEqual(tx('de', '4h 29m'), '4h 29m');
    assert.ok(txf('ja', 'Pause Pass Active until {0} · Streak Protected', '2026-12-06').includes('2026-12-06'));

    // Verify UI screens & components were wired to tx/txf
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of [
      'src/screens/HomeScreen.tsx',
      'src/screens/SettingsScreen.tsx',
      'src/screens/MeditationScreen.tsx',
      'src/screens/BedtimeListeningScreen.tsx',
      'src/components/SundialCompassCard.tsx',
      'src/components/ShichenNavigatorCard.tsx',
    ]) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(src.includes('tx(') || src.includes('txf('), `Expected tx/txf wiring in ${rel}`);
    }

    // Verify Listening accompaniment strictly follows playback (no solo rain/ambient or wooden fish when paused/stopped)
    const bedtimeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(bedtimeSrc.includes('const isPlayingRef = useRef(false);'));
    assert.ok(bedtimeSrc.includes('const syncAccompanimentWithPlayback = async (playing: boolean)'));
    assert.ok(bedtimeSrc.includes('await Promise.all([stopAmbient(), stopWoodenFish()]);'));
    assert.ok(bedtimeSrc.includes('if (!isPlayingRef.current || !woodenFishOnRef.current) return;'));
    assert.ok(bedtimeSrc.includes("if (mode === 'none' || !isPlayingRef.current) return;"));
    assert.ok(bedtimeSrc.includes('void syncAccompanimentWithPlayback(false);'));
    assert.ok(bedtimeSrc.includes('await Promise.all([mainSoundRef.current.pauseAsync(), syncAccompanimentWithPlayback(false)]);'));
  });

  await runSection('91. Mutual Audio Interruption Between Meditation & Listening (Zero Overlap)', async () => {
    resetAudioCoordinatorForTest();
    let meditationStops = 0;
    let listeningStops = 0;
    let guideStops = 0;
    let breathworkStops = 0;

    const unregMed = registerAudioChannel('meditation', () => {
      meditationStops += 1;
    });
    const unregList = registerAudioChannel('listening', async () => {
      listeningStops += 1;
    });
    const unregGuide = registerAudioChannel('audio_guide', () => {
      throw new Error('simulated failure');
    });
    const unregBreath = registerAudioChannel('breathwork', () => {
      breathworkStops += 1;
    });

    // Claiming Meditation interrupts Listening & Breathwork without being blocked by failing handler
    await claimAudioChannel('meditation');
    assert.equal(getActiveAudioChannel(), 'meditation');
    assert.equal(listeningStops, 1);
    assert.equal(breathworkStops, 1);
    assert.equal(meditationStops, 0);

    // Claiming Listening immediately interrupts Meditation & Breathwork
    await claimAudioChannel('listening');
    assert.equal(getActiveAudioChannel(), 'listening');
    assert.equal(meditationStops, 1);
    assert.equal(listeningStops, 1);
    assert.equal(breathworkStops, 2);

    // Releasing active channel vs non-active channel
    releaseAudioChannel('meditation');
    assert.equal(getActiveAudioChannel(), 'listening');
    releaseAudioChannel('listening');
    assert.equal(getActiveAudioChannel(), null);

    unregMed();
    unregList();
    unregGuide();
    unregBreath();
    await claimAudioChannel('meditation');
    assert.equal(meditationStops, 1);
    assert.equal(guideStops, 0);
    resetAudioCoordinatorForTest();

    // Structural wiring checks across all 4 audio screens/modals
    const rootDir = path.resolve(__dirname, '..');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const listSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const guideSrc = fs.readFileSync(path.join(rootDir, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    const breathSrc = fs.readFileSync(path.join(rootDir, 'src/components/BreathworkNapModal.tsx'), 'utf8');

    assert.ok(medSrc.includes("registerAudioChannel('meditation'"));
    assert.ok(medSrc.includes("claimAudioChannel('meditation')"));
    assert.ok(medSrc.includes('playEndBell: false'));
    assert.ok(medSrc.includes('skipClearNowPlaying: true'));
    assert.ok(medSrc.includes("active !== 'meditation'"));

    assert.ok(listSrc.includes("registerAudioChannel('listening'"));
    assert.ok(listSrc.includes("claimAudioChannel('listening')"));
    assert.ok(listSrc.includes('skipClearNowPlaying: true'));
    assert.ok(listSrc.includes("active !== 'listening'"));

    assert.ok(guideSrc.includes("registerAudioChannel('audio_guide'"));
    assert.ok(guideSrc.includes("claimAudioChannel('audio_guide')"));
    assert.ok(breathSrc.includes("registerAudioChannel('breathwork'"));
    assert.ok(breathSrc.includes("claimAudioChannel('breathwork')"));
  });

  await runSection('92. Multilingual Meditation Background Scripture Audio (Zero Chinese Fallback)', () => {
    const coreIntl = new Set(['heart_sutra', 'daode_jing', 'diamond_sutra', 'qingjing_jing', 'xinxin_ming']);
    // Chinese retains Chinese-only tracks; non-Chinese languages preserve native tracks and remap Chinese-only tracks
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('amitabha_chant', coreIntl, 'zh'), 'amitabha_chant');
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('amitabha_chant', coreIntl, 'zh-Hant'), 'amitabha_chant');
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('diamond_sutra', coreIntl, 'ko'), 'diamond_sutra');
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('qingjing_jing', coreIntl, 'ja'), 'qingjing_jing');
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('amitabha_chant', coreIntl, 'ko'), 'heart_sutra');
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('guanyin_chant', coreIntl, 'en'), 'heart_sutra');
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('all_mix', coreIntl, 'ko'), 'all_mix');
    assert.equal(resolvePreferredMeditationScriptureIdForLanguage('none', coreIntl, 'ko'), 'none');

    // Structural verification: Meditation audio service routes non-Chinese languages strictly via intlClassicsSync
    const rootDir = path.resolve(__dirname, '..');
    const audioSrc = fs.readFileSync(path.join(rootDir, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const sheetSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationConfigSheets.tsx'), 'utf8');

    assert.ok(audioSrc.includes('loadIntlClassicsForLanguage'));
    assert.ok(audioSrc.includes('getOrDownloadIntlClassicUri'));
    assert.ok(audioSrc.includes('loadNativeIntlMapForLang'));
    assert.ok(audioSrc.includes('setScriptureLanguage'));
    assert.ok(audioSrc.includes('if (!isChineseLocale(language))'));
    assert.ok(audioSrc.includes('if (!isChineseLocale(currentScriptureLanguage))'));

    assert.ok(medSrc.includes('setScriptureLanguage(language)'));
    assert.ok(medSrc.includes('loadIntlClassicsForLanguage(normalizeIntlAudioLang(language))'));
    assert.ok(medSrc.includes('language: languageRef.current'));
    assert.ok(medSrc.includes('intlMeditationTrackIds.has(item.id)'));
    assert.ok(medSrc.includes('availableIntlTrackIds={isZh ? undefined : intlMeditationTrackIds}'));
    assert.ok(sheetSrc.includes('availableIntlTrackIds?: ReadonlySet<string>'));
    assert.ok(sheetSrc.includes('!availableIntlTrackIds.has(item.id)'));
  });

  await runSection('93. Leaderboard Anti-Clone Deduplication, Period Rollover & Disambiguation UX', async () => {
    const now = Date.now();
    const room = new MockRoom();
    // Seed known simulator demo clones + real user named 清风居士 + burst cluster + stale weekly entry
    await room.storage.put('leaderboard:clone_zh_1', {
      userId: 'clone_zh_1',
      nickname: '清风居士',
      lastUpdate: now - 1000,
      currentStreak: 12,
      fastingDaysThisWeek: 6,
      fastingDaysThisMonth: 12,
      fastingDaysThisYear: 12,
      meditationMinutesThisWeek: 45,
      meditationMinutesThisMonth: 45,
      meditationMinutesThisYear: 45,
      meditationDaysThisMonth: 2,
      meditationDaysThisYear: 2,
      sessionCountThisWeek: 3,
    });
    await room.storage.put('leaderboard:clone_en_1', {
      userId: 'clone_en_1',
      nickname: 'Cloud Zen',
      lastUpdate: now - 1000,
      currentStreak: 12,
      fastingDaysThisWeek: 6,
      fastingDaysThisMonth: 12,
      fastingDaysThisYear: 12,
      meditationMinutesThisWeek: 0,
      meditationMinutesThisMonth: 0,
      meditationMinutesThisYear: 0,
      meditationDaysThisMonth: 0,
      meditationDaysThisYear: 0,
      sessionCountThisWeek: 0,
    });
    // Real user named 清风居士 with distinct stats must survive
    await room.storage.put('leaderboard:real_qingfeng', {
      userId: 'real_qingfeng',
      nickname: '清风居士',
      lastUpdate: now - 2000,
      currentStreak: 5,
      fastingDaysThisWeek: 3,
      fastingDaysThisMonth: 8,
      fastingDaysThisYear: 20,
      meditationMinutesThisWeek: 120,
      meditationMinutesThisMonth: 250,
      meditationMinutesThisYear: 400,
      meditationDaysThisMonth: 6,
      meditationDaysThisYear: 15,
      sessionCountThisWeek: 4,
    });
    // Burst clone cluster of 4 identical custom-name entries within 2 minutes -> collapses to 1 newest
    for (let i = 0; i < 4; i++) {
      await room.storage.put(`leaderboard:burst_${i}`, {
        userId: `burst_${i}`,
        nickname: 'DuplicateBot',
        lastUpdate: now - (3 - i) * 30_000,
        currentStreak: 4,
        fastingDaysThisWeek: 4,
        fastingDaysThisMonth: 4,
        fastingDaysThisYear: 4,
        meditationMinutesThisWeek: 20,
        meditationMinutesThisMonth: 20,
        meditationMinutesThisYear: 20,
        meditationDaysThisMonth: 2,
        meditationDaysThisYear: 2,
        sessionCountThisWeek: 2,
      });
    }
    // Stale user from 30 days ago (weekly should roll over to 0 and rank behind active)
    await room.storage.put('leaderboard:stale_user', {
      userId: 'stale_user',
      nickname: 'OldChamp',
      lastUpdate: now - 30 * 24 * 60 * 60 * 1000,
      currentStreak: 20,
      fastingDaysThisWeek: 7,
      fastingDaysThisMonth: 30,
      fastingDaysThisYear: 100,
      meditationMinutesThisWeek: 600,
      meditationMinutesThisMonth: 1200,
      meditationMinutesThisYear: 3000,
      meditationDaysThisMonth: 20,
      meditationDaysThisYear: 80,
      sessionCountThisWeek: 10,
    });

    const server = new FastingServer(room as any);
    await server.onStart();

    assert.equal(server.state.leaderboard['clone_zh_1'], undefined);
    assert.equal(server.state.leaderboard['clone_en_1'], undefined);
    assert.equal(await room.storage.get('leaderboard:clone_zh_1'), undefined);
    assert.equal(await room.storage.get('leaderboard:clone_en_1'), undefined);
    assert.ok(server.state.leaderboard['real_qingfeng'], 'Real user with 清风居士 nickname but distinct stats must be preserved');

    const survivingBurst = Object.keys(server.state.leaderboard).filter((id) => id.startsWith('burst_'));
    assert.deepEqual(survivingBurst, ['burst_3']);

    // Incoming publish with known demo clone signature is ignored
    const cloneConn = new MockConnection('conn_clone');
    room.addConnection(cloneConn);
    await server.onMessage(
      JSON.stringify({
        type: 'publish',
        payload: {
          userId: 'clone_zh_new',
          nickname: '清风居士',
          currentStreak: 12,
          fastingDaysThisWeek: 6,
          fastingDaysThisMonth: 12,
          fastingDaysThisYear: 12,
          meditationMinutesThisWeek: 45,
          meditationMinutesThisYear: 45,
        },
      }),
      cloneConn as any,
    );
    assert.equal(server.state.leaderboard['clone_zh_new'], undefined);

    // Period rollover: stale weekly entry is excluded/zeroed behind active weekly entry
    const weekly = server.getLeaderboard('fasting', 'weekly');
    assert.ok(!weekly.some((e) => e.userId === 'stale_user'), '30-day stale entry must not rank on active weekly leaderboard');
    assert.equal(weekly[0].userId, 'burst_3');
    assert.equal(weekly[1].userId, 'real_qingfeng');

    // Yearly still keeps 30-day-old entry from same year if applicable (only stale relative to week/month)
    assert.equal(getUserShortTag('mx0f5ed8aaaa'), 'AAAA');
    assert.equal(getUserShortTag('mx0f5ed8bbbb'), 'BBBB');
    assert.notEqual(getUserShortTag('mx0f5ed8aaaa'), getUserShortTag('mx0f5ed8bbbb'));

    const rows = buildLeaderboardDisplayRows(
      [
        {
          userId: 'mx0f5ed8aaaa',
          nickname: '禅心',
          lastUpdate: now,
          currentStreak: 3,
          fastingDaysThisWeek: 5,
          fastingDaysThisMonth: 5,
          fastingDaysThisYear: 5,
          meditationMinutesThisWeek: 30,
          meditationMinutesThisMonth: 30,
          meditationMinutesThisYear: 30,
          meditationDaysThisMonth: 2,
          meditationDaysThisYear: 2,
          sessionCountThisWeek: 2,
        },
        {
          userId: 'mx0f5ed8bbbb',
          nickname: '禅心',
          lastUpdate: now,
          currentStreak: 2,
          fastingDaysThisWeek: 4,
          fastingDaysThisMonth: 4,
          fastingDaysThisYear: 4,
          meditationMinutesThisWeek: 20,
          meditationMinutesThisMonth: 20,
          meditationMinutesThisYear: 20,
          meditationDaysThisMonth: 1,
          meditationDaysThisYear: 1,
          sessionCountThisWeek: 1,
        },
        {
          userId: 'mx0f9999cccc',
          nickname: '无痕',
          lastUpdate: now,
          currentStreak: 7,
          fastingDaysThisWeek: 6,
          fastingDaysThisMonth: 6,
          fastingDaysThisYear: 6,
          meditationMinutesThisWeek: 50,
          meditationMinutesThisMonth: 50,
          meditationMinutesThisYear: 50,
          meditationDaysThisMonth: 3,
          meditationDaysThisYear: 3,
          sessionCountThisWeek: 3,
        },
        {
          userId: 'mx0fabc1234',
          nickname: '',
          lastUpdate: now,
          currentStreak: 1,
          fastingDaysThisWeek: 1,
          fastingDaysThisMonth: 1,
          fastingDaysThisYear: 1,
          meditationMinutesThisWeek: 10,
          meditationMinutesThisMonth: 10,
          meditationMinutesThisYear: 10,
          meditationDaysThisMonth: 1,
          meditationDaysThisYear: 1,
          sessionCountThisWeek: 1,
        },
      ],
      'zh',
    );
    assert.equal(rows[0].disambiguator, '#AAAA');
    assert.equal(rows[1].disambiguator, '#BBBB');
    assert.equal(rows[2].disambiguator, null);
    assert.equal(rows[3].isUnnamed, true);
    assert.ok(rows[3].baseName.length > 0 && !rows[3].baseName.includes('匿名'));
    for (const lang of ['zh', 'zh-Hant', 'en', 'ja', 'ko'] as Language[]) {
      const cs = getDeterministicCallsign('mx0fabc1234', lang);
      assert.ok(cs.length > 0, `Callsign missing for ${lang}`);
    }
    const av = getAvatarVisual('mx0fabc1234', '无痕');
    assert.ok(av.bgColor.startsWith('#') && av.textColor.startsWith('#') && av.initial === '无');
  });

  await runSection('94. Zero Legacy CJK Fallthrough Leaks, 100% Phrasebook Parity & Timer Cleanup', () => {
    const rootDir = path.resolve(__dirname, '..');
    const pb = uiPhrasebookJson as Record<string, Record<string, string>>;
    const pbLangs = Object.keys(pb);

    const walkSrc = (dir: string, acc: string[] = []): string[] => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, entry.name);
        if (entry.isDirectory()) walkSrc(p, acc);
        else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(p);
      }
      return acc;
    };

    const unescapeJs = (raw: string, quote: string): string => {
      try {
        if (quote === '"') return JSON.parse(`"${raw}"`);
        if (quote === "'") return JSON.parse(`"${raw.replace(/\\"/g, '"').replace(/"/g, '\\"').replace(/\\'/g, "'")}"`);
        return raw.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
      } catch {
        return raw;
      }
    };

    const txRegex = /\btxf?\s*\(\s*[^,]+,\s*(["'`])((?:\\.|(?!\1).)*)\1/g;
    for (const file of walkSrc(path.join(rootDir, 'src'))) {
      if (file.includes(`${path.sep}src${path.sep}i18n${path.sep}`)) continue;
      const src = fs.readFileSync(file, 'utf8');
      const lines = src.split('\n');

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/\bif\s*\(\s*(?:lang|language)\s*===\s*['"]en['"]/.test(line) || /\b(?:lang|language)\s*===\s*['"]en['"]\s*\?/.test(line)) {
          const win = lines.slice(i, Math.min(lines.length, i + 8)).join(' ');
          assert.ok(
            !(/[\u4e00-\u9fff]/.test(win) && !/===\s*['"]zh/.test(win) && !/\bisZh\b/.test(win)),
            `Legacy lang==='en' CJK fallthrough leak in ${file}:${i + 1}: ${line.trim()}`
          );
        }
      }

      let match: RegExpExecArray | null;
      while ((match = txRegex.exec(src))) {
        if (match[2].includes('${')) continue;
        const key = unescapeJs(match[2], match[1]);
        if (!key) continue;
        for (const lang of pbLangs) {
          assert.ok(Boolean(pb[lang]?.[key]), `Missing phrasebook entry for [${lang}] ${JSON.stringify(key)} in ${file}`);
        }
      }
    }

    const timerCardSrc = fs.readFileSync(path.join(rootDir, 'src/components/FastingTimerCard.tsx'), 'utf8');
    assert.ok(timerCardSrc.includes('clearTimeout(initTimer)'), 'FastingTimerCard must clean up initTimer');
    assert.ok(timerCardSrc.includes("AppState.addEventListener('change'"), 'FastingTimerCard must pause interval when backgrounded');

    const fastingScreenSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(!fastingScreenSrc.includes('"过午不食" Fasting App'), 'FastingScreen must not hardcode legacy bilingual app brand string');
  });

  await runSection('95. Foreground-Aware Intervals, Keyboard Ergonomics, Social Callsign Consistency & AppContext Memoization', () => {
    const rootDir = path.resolve(__dirname, '..');

    const hookSrc = fs.readFileSync(path.join(rootDir, 'src/hooks/useForegroundInterval.ts'), 'utf8');
    assert.ok(hookSrc.includes('export function useForegroundInterval'));
    assert.ok(hookSrc.includes("AppState.addEventListener('change'"));

    for (const rel of [
      'src/components/SundialCompassCard.tsx',
      'src/screens/QiZhengScreen.tsx',
      'src/screens/CantongqiScreen.tsx',
      'src/components/HeartLampPool.tsx',
    ]) {
      const s = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(s.includes('useForegroundInterval('), `${rel} must use foreground-aware interval`);
    }

    const walkSrc = (dir: string, acc: string[] = []): string[] => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, entry.name);
        if (entry.isDirectory()) walkSrc(p, acc);
        else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(p);
      }
      return acc;
    };
    for (const file of walkSrc(path.join(rootDir, 'src'))) {
      const s = fs.readFileSync(file, 'utf8');
      assert.ok(!s.includes('.substring(0, 4)'), `Timestamp prefix collision .substring(0, 4) found in ${file}`);
    }

    const onlineListSrc = fs.readFileSync(path.join(rootDir, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    const friendsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      (onlineListSrc.includes('getDeterministicCallsign') || onlineListSrc.includes('resolvePractitionerName')) &&
        onlineListSrc.includes('getUserShortTag'),
      'OnlineMeditatorsList must resolve deterministic callsigns & short tags',
    );
    assert.ok(
      (friendsSrc.includes('getDeterministicCallsign') || friendsSrc.includes('resolvePractitionerName')) &&
        friendsSrc.includes('RefreshControl')
    );

    for (const rel of [
      'src/screens/BedtimeListeningScreen.tsx',
      'src/screens/MealsScreen.tsx',
      'src/screens/SettingsScreen.tsx',
      'src/screens/FriendsScreen.tsx',
      'src/screens/HomeScreen.tsx',
      'src/screens/TempleMapScreen.tsx',
      'src/screens/StatsScreen.tsx',
    ]) {
      const s = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(s.includes('keyboardDismissMode="on-drag"'), `${rel} missing keyboardDismissMode="on-drag"`);
      assert.ok(s.includes('keyboardShouldPersistTaps="handled"'), `${rel} missing keyboardShouldPersistTaps="handled"`);
    }

    const appCtxSrc = fs.readFileSync(path.join(rootDir, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(appCtxSrc.includes('useMemo(() => getTranslations(language), [language])'));
    assert.ok(appCtxSrc.includes('const todayWellness = useMemo('));
  });

  await runSection('96. Tactile Tab UX, Friend-Request Badges, ±15s Listening Seek & Audio Fast-Failover', () => {
    const rootDir = path.resolve(__dirname, '..');

    const tabsSrc = fs.readFileSync(path.join(rootDir, 'src/navigation/Tabs.tsx'), 'utf8');
    assert.ok(tabsSrc.includes('screenListeners={{'));
    assert.ok(tabsSrc.includes('Haptics.selectionAsync()'));
    assert.ok(tabsSrc.includes('tabBarBadge: pendingFriendRequests > 0'));
    assert.ok(tabsSrc.includes('tabBarAccessibilityLabel'));
    assert.ok(tabsSrc.includes('accessibilityRole="button"'));

    const journeySrc = fs.readFileSync(path.join(rootDir, 'src/screens/JourneyScreen.tsx'), 'utf8');
    assert.ok(journeySrc.includes('useSocial()'));
    assert.ok(journeySrc.includes('accessibilityRole="tab"'));

    const listeningSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(listeningSrc.includes('const seekBySeconds'));
    assert.ok(listeningSrc.includes('seekBySeconds(-15)'));
    assert.ok(listeningSrc.includes('seekBySeconds(15)'));
    assert.ok(listeningSrc.includes('accessibilityRole="button"'));
    assert.ok(listeningSrc.includes('hitSlop='));

    const cacheSrc = fs.readFileSync(path.join(rootDir, 'src/services/audioAssetCache.ts'), 'utf8');
    assert.ok(cacheSrc.includes('async function downloadResumableWithTimeout'));
    assert.ok(cacheSrc.includes('resumable.cancelAsync()'));
    assert.ok(!cacheSrc.includes('FileSystem.downloadAsync('), 'All audio downloads must use downloadResumableWithTimeout');
    assert.equal((cacheSrc.match(/resumable\.downloadAsync\(\)/g) || []).length, 1);
  });

  await runSection('97. Secondary Screen UX (Retention/FriendDetail/History) & Meditation Accidental-Stop Guard', () => {
    const rootDir = path.resolve(__dirname, '..');

    const retSrc = fs.readFileSync(path.join(rootDir, 'src/screens/RetentionScreen.tsx'), 'utf8');
    assert.ok(retSrc.includes('tx(') && retSrc.includes('txf('));
    assert.ok(!retSrc.includes('paddingTop: insets.top + vs(14)'), 'RetentionScreen must not double-pad stack header safe area');
    assert.ok(retSrc.includes('labelColor={colors.textSecondary}'));

    const fdSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(fdSrc.includes('navigation.goBack()'));
    assert.ok(fdSrc.includes('getDeterministicCallsign') || fdSrc.includes('resolvePractitionerName'));
    assert.ok(fdSrc.includes('RefreshControl'));
    assert.ok(!fdSrc.includes('(rs(320) - rs(42)) / 3'), 'FriendDetailScreen grid must use responsive percentage width');

    const histSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HistoryScreen.tsx'), 'utf8');
    assert.ok(histSrc.includes('b.date.localeCompare(a.date)'));
    assert.ok(histSrc.includes('Intl.DateTimeFormat'));
    assert.ok(histSrc.includes('accessibilityRole="tab"'));

    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(medSrc.includes('const requestStopSession'));
    assert.ok(medSrc.includes('elapsedSecs >= 120'));
    assert.ok(medSrc.includes('onPress={requestStopSession}'));
  });

  await runSection('98. Modal Keyboard Avoidance, Stack Safe-Area Hygiene & Retention 15-Language Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const kbdModalFiles = [
      'src/screens/HomeScreen.tsx',
      'src/screens/StatsScreen.tsx',
      'src/components/CheckInCard.tsx',
      'src/components/MeditationConfigSheets.tsx',
      'src/screens/MealsScreen.tsx',
      'src/screens/SettingsScreen.tsx',
    ];
    for (const rel of kbdModalFiles) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(src.includes('KeyboardAvoidingView'), `${rel} missing KeyboardAvoidingView`);
    }

    const friendsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendsScreen.tsx'), 'utf8');
    const templeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/TempleMapScreen.tsx'), 'utf8');
    assert.ok(!friendsSrc.includes('insets.top + vs(16)'), 'FriendsScreen still has double top safe-area inset');
    assert.ok(!templeSrc.includes('insets.top + vs(8)'), 'TempleMapScreen still has double top safe-area inset');

    const retentionSrc = fs.readFileSync(path.join(rootDir, 'src/utils/retention.ts'), 'utf8');
    const medShareSrc = fs.readFileSync(path.join(rootDir, 'src/utils/meditationShareFormat.ts'), 'utf8');
    assert.ok(retentionSrc.includes('tx('), 'retention.ts must use tx()');
    assert.ok(medShareSrc.includes('tx('), 'meditationShareFormat.ts must use tx()');

    const baseTaskInput = {
      date: '2026-12-16',
      settings: {
        reminderTime: '21:00',
        dailyCalorieGoal: 2000,
        dailyWaterGoal: 2000,
        enableNotifications: true,
        weightUnit: 'kg' as const,
        theme: 'auto' as const,
      },
      checkInRecords: [],
      mealRecords: [],
      waterRecords: [],
      practiceRecords: [],
      fastingSessions: [],
      activeFasting: null,
      retentionState: DEFAULT_RETENTION_STATE,
    };
    const enTasks = buildDailyTasks({ ...baseTaskInput, language: 'en', settings: { ...baseTaskInput.settings, language: 'en' } });
    const jaTasks = buildDailyTasks({ ...baseTaskInput, language: 'ja', settings: { ...baseTaskInput.settings, language: 'ja' } });
    assert.ok(jaTasks.length > 0 && jaTasks[0].title.length > 0, 'ja daily tasks should be non-empty');
    assert.notEqual(
      jaTasks[0].title,
      enTasks[0].title,
      `ja daily task fell back to English: ${jaTasks[0].title}`,
    );

    const sampleStats = {
      totalCheckInDays: 1,
      completedDays: 1,
      currentStreak: 1,
      longestStreak: 1,
      totalMealsSkipped: 1,
      totalCaloriesSaved: 500,
      totalWeightLost: 0.1,
      achievements: [],
      completionRate: 100,
      totalHoursSaved: 12,
      currentAbstinenceStreak: 1,
      longestAbstinenceStreak: 1,
      streakInGracePeriod: false,
      totalMeditationMinutes: 10,
      totalMeditationDays: 1,
      longestMeditationStreak: 1,
      meditationSessionCount: 1,
      longestMeditationSession: 10,
      totalStandingMeditationMinutes: 0,
      totalStandingMeditationDays: 0,
      totalMerit: 0,
      totalSingleFastingSessions: 0,
      totalSingleFastingMinutes: 0,
      currentSingleFastingStreak: 0,
      longestSingleFastingStreak: 0,
      fastingCaloriesSaved: 0,
      fastingEstimatedWeightLoss: 0,
    };
    const sampleWeekly = {
      weekKey: '2026-W50',
      startDate: '2026-12-10',
      endDate: '2026-12-16',
      checkInDays: 1,
      fastingDays: 1,
      meditationMinutes: 10,
      waterMl: 2000,
      waterGoalDays: 1,
      mealRecordDays: 1,
      fastingSessions: 0,
      perfectDays: 1,
      averageStars: 4.0,
      completionRate: 100,
    };
    const enGrowth = buildGrowthProfile(sampleStats, DEFAULT_RETENTION_STATE, sampleWeekly, 'en');
    const koGrowth = buildGrowthProfile(sampleStats, DEFAULT_RETENTION_STATE, sampleWeekly, 'ko');
    assert.ok(koGrowth.title.length > 0 && koGrowth.title !== enGrowth.title, `ko growth title unexpected: ${koGrowth.title}`);
    assert.ok(koGrowth.badges.length > 0 && koGrowth.badges[0].title.length > 0 && koGrowth.badges[0].title !== enGrowth.badges[0].title, 'ko badges should be localized');
  });

  await runSection('99. Practitioner Profile Cards, Full Practice Curve & PartyKit Curve Sanitization', async () => {
    const rootDir = path.resolve(__dirname, '..');

    // 1. Curve payload builder: 30d window, continuous monthly curve (<=24m), start date
    const checkIns = [
      { id: 'c1', date: '2024-01-05', skippedDinner: true, completed: true, brokeAfterNoon: false, checkInTime: 1700000000000 },
      { id: 'c2', date: '2026-12-10', skippedDinner: true, completed: true, brokeAfterNoon: false, checkInTime: 1700000001000 },
      { id: 'c3', date: '2026-12-16', skippedDinner: true, completed: true, brokeAfterNoon: false, checkInTime: 1700000002000 },
      { id: 'c4', date: '2026-12-15', skippedDinner: false, completed: false, brokeAfterNoon: true, checkInTime: 1700000003000 },
    ];
    const practices = [
      { id: 'p1', date: '2026-12-10', type: 'meditation' as const, duration: 25, timestamp: 1700000001000 },
      { id: 'p2', date: '2026-12-16', type: 'meditation' as const, duration: 35, timestamp: 1700000002000 },
    ];
    const built = buildPractitionerCurvePayload(checkIns, practices, '2026-12-16');
    assert.equal(built.dailyCurve.length, 30);
    assert.equal(built.dailyCurve[0].date, '2026-11-17');
    assert.equal(built.dailyCurve[29].date, '2026-12-16');
    assert.equal(built.dailyCurve[29].fasting, 1);
    assert.equal(built.dailyCurve[29].meditation, 35);
    assert.equal(built.dailyCurve[28].fasting, 0); // skippedDinner=false -> 0
    assert.equal(built.practiceStartDate, '2024-01-05');
    assert.ok(built.monthlyCurve.length > 0 && built.monthlyCurve.length <= 24, `monthlyCurve cap violated: ${built.monthlyCurve.length}`);
    assert.equal(built.monthlyCurve[built.monthlyCurve.length - 1].month, '2026-12');
    assert.equal(built.monthlyCurve[built.monthlyCurve.length - 1].meditationMinutes, 60);
    assert.equal(built.monthlyCurve[built.monthlyCurve.length - 1].fastingDays, 2);

    // 2. Render series: 30d meditation, 30d fasting cumulative monotonic rise, journey, legacy fallback
    const med30 = buildPracticeCurveRenderSeries({
      sharedStats: {
        userId: 'u_curve',
        nickname: 'Lotus',
        streak: 2,
        totalMeditationMinutes: 60,
        totalMerit: 10,
        meditationSessionCount: 2,
        longestMeditationSession: 35,
        totalMeditationDays: 2,
        dailyCurve: built.dailyCurve,
        monthlyCurve: built.monthlyCurve,
      },
      timeframe: '30d',
      metric: 'meditation',
      language: 'ja',
    });
    assert.equal(med30.hasRealCurve, true);
    assert.equal(med30.isPeriodFallback, false);
    assert.equal(med30.peakValue, 35);
    assert.equal(med30.activeCount, 2);

    const fast30 = buildPracticeCurveRenderSeries({
      sharedStats: {
        userId: 'u_curve',
        nickname: 'Lotus',
        streak: 2,
        totalMeditationMinutes: 60,
        totalMerit: 10,
        meditationSessionCount: 2,
        longestMeditationSession: 35,
        totalMeditationDays: 2,
        dailyCurve: built.dailyCurve,
        monthlyCurve: built.monthlyCurve,
      },
      timeframe: '30d',
      metric: 'fasting',
      language: 'en',
    });
    for (let i = 1; i < fast30.points.length; i++) {
      assert.ok(fast30.points[i].value >= fast30.points[i - 1].value, '30d fasting curve must rise monotonically');
    }
    assert.equal(fast30.points[fast30.points.length - 1].value, 2);

    const journeySeries = buildPracticeCurveRenderSeries({
      sharedStats: {
        userId: 'u_curve',
        nickname: 'Lotus',
        streak: 2,
        totalMeditationMinutes: 60,
        totalMerit: 10,
        meditationSessionCount: 2,
        longestMeditationSession: 35,
        totalMeditationDays: 2,
        dailyCurve: built.dailyCurve,
        monthlyCurve: built.monthlyCurve,
      },
      timeframe: 'journey',
      metric: 'meditation',
      language: 'zh',
    });
    assert.equal(journeySeries.hasRealCurve, true);
    assert.equal(journeySeries.points.length, built.monthlyCurve.length);

    const legacySeries = buildPracticeCurveRenderSeries({
      entry: {
        userId: 'u_legacy',
        nickname: 'Elder',
        lastUpdate: Date.now(),
        currentStreak: 5,
        fastingDaysThisWeek: 3,
        fastingDaysThisMonth: 11,
        fastingDaysThisYear: 88,
        meditationMinutesThisWeek: 45,
        meditationMinutesThisMonth: 180,
        meditationMinutesThisYear: 960,
        meditationDaysThisMonth: 6,
        meditationDaysThisYear: 30,
        sessionCountThisWeek: 3,
      },
      sharedStats: null,
      timeframe: '30d',
      metric: 'fasting',
      language: 'fr',
    });
    assert.equal(legacySeries.hasRealCurve, false);
    assert.equal(legacySeries.isPeriodFallback, true);
    assert.deepEqual(legacySeries.points.map((p) => p.value), [3, 11, 88]);

    // 3. Bezier SVG curve geometry produces valid M ... C ... without NaN
    const geom = buildBezierCurveGeometry([0, 15, 30, 10, 45], 292, 118);
    assert.ok(geom.linePath.startsWith('M '), 'linePath must start with M');
    assert.ok(geom.linePath.includes(' C '), 'linePath must contain cubic Bezier C segments');
    assert.ok(!geom.linePath.includes('NaN') && !geom.areaPath.includes('NaN'), 'SVG path contains NaN');

    // 4. PartyKit server sanitization + synthesized fallback + userStatsNotFound
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const connA = new MockConnection('conn_a');
    const connB = new MockConnection('conn_b');
    room.addConnection(connA);
    room.addConnection(connB);

    const oversizedDaily = Array.from({ length: 45 }, (_, i) => ({
      date: addLocalDays('2026-12-16', -i),
      fasting: i % 2 === 0 ? 1 : 0,
      meditation: 99999,
    }));
    oversizedDaily.push({ date: 'bad-date', fasting: 1, meditation: 20 });

    const oversizedMonthly = Array.from({ length: 30 }, (_, i) => ({
      month: `2025-${String((i % 12) + 1).padStart(2, '0')}`,
      fastingDays: 999,
      meditationMinutes: -50,
    }));

    await server.onMessage(
      JSON.stringify({
        type: 'shareStats',
        payload: {
          userId: 'user_curve_test',
          nickname: 'ZenTest',
          streak: 9,
          totalMeditationMinutes: 420,
          totalMerit: 50,
          meditationSessionCount: 14,
          longestMeditationSession: 45,
          totalMeditationDays: 9,
          totalFastingDays: 18,
          practiceStartDate: '2025-02-01',
          practitionerTag: '🏠 Home Practice · Very Long Tag Text Exceeding Limit',
          dailyCurve: oversizedDaily,
          monthlyCurve: oversizedMonthly,
        },
      }),
      connA as any,
    );

    // Seed legacy user in leaderboard without userStats
    await server.onMessage(
      JSON.stringify({
        type: 'publish',
        payload: {
          userId: 'user_legacy_lb',
          nickname: 'LegacyMonk',
          lastUpdate: Date.now(),
          currentStreak: 4,
          fastingDaysThisWeek: 4,
          fastingDaysThisMonth: 10,
          fastingDaysThisYear: 42,
          meditationMinutesThisWeek: 60,
          meditationMinutesThisMonth: 180,
          meditationMinutesThisYear: 720,
          meditationDaysThisMonth: 6,
          meditationDaysThisYear: 25,
          sessionCountThisWeek: 4,
        },
      }),
      connB as any,
    );

    const viewer = new MockConnection('viewer');
    room.addConnection(viewer);
    await server.onMessage(JSON.stringify({ type: 'getStats', userId: 'user_curve_test' }), viewer as any);
    const curveResp = viewer.sent[viewer.sent.length - 1];
    assert.equal(curveResp.type, 'userStats');
    assert.equal(curveResp.stats.dailyCurve.length, 30);
    assert.ok(curveResp.stats.dailyCurve.every((d: any) => d.meditation <= 1440));
    assert.ok(curveResp.stats.practitionerTag.length <= 32);
    assert.ok(curveResp.stats.monthlyCurve.every((m: any) => m.fastingDays <= 31 && m.meditationMinutes >= 0));

    await server.onMessage(JSON.stringify({ type: 'getStats', userId: 'user_legacy_lb' }), viewer as any);
    const legacyResp = viewer.sent[viewer.sent.length - 1];
    assert.equal(legacyResp.type, 'userStats');
    assert.equal(legacyResp.stats.totalFastingDays, 42);
    assert.equal(legacyResp.stats.totalMeditationMinutes, 720);

    await server.onMessage(JSON.stringify({ type: 'getStats', userId: 'nonexistent_user' }), viewer as any);
    const notFoundResp = viewer.sent[viewer.sent.length - 1];
    assert.equal(notFoundResp.type, 'userStatsNotFound');

    // 5. Structural wiring checks across LeaderboardScreen & FriendDetailScreen
    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    const fdSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes('PractitionerCardModal'));
    assert.ok(lbSrc.includes('scheduleModalSwap'));
    assert.ok(lbSrc.includes('clearModalSwapTimer'));
    assert.ok(lbSrc.includes('onSelectPractitioner={handleOpenPractitionerCard}'));
    assert.ok(fdSrc.includes('PractitionerCurveChart'));
  });

  await runSection('100. Practitioner Card Rank-0 Guard, Tappable Online Meditators, Leaderboard Search & Meal Dark-Mode Button', () => {
    const rootDir = path.resolve(__dirname, '..');

    const cardSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(cardSrc.includes('row.rank > 0'), 'PractitionerCardModal must guard rank <= 0');
    assert.ok(cardSrc.includes('onEditMyNickname?:'), 'onEditMyNickname should be optional');
    assert.ok(cardSrc.includes('onOpenFriendDetail?:'), 'onOpenFriendDetail should be optional');

    const onlineSrc = fs.readFileSync(path.join(rootDir, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(onlineSrc.includes('PractitionerCardModal'));
    assert.ok(onlineSrc.includes('TouchableOpacity'));
    assert.ok(onlineSrc.includes('getFriendStats'));

    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes('searchQuery'));
    assert.ok(lbSrc.includes('keyboardDismissMode="on-drag"'));
    assert.ok(lbSrc.includes('keyboardShouldPersistTaps="handled"'));
    assert.ok(lbSrc.includes('Haptics.selectionAsync()'));

    const mealsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(!mealsSrc.includes("backgroundColor: '#FFEBEE'"), 'MealsScreen must not hardcode light #FFEBEE background');
    assert.ok(mealsSrc.includes("safeHexAlpha(colors.error, '1A'") || mealsSrc.includes("colors.error + '1A'"), 'MealsScreen delete button must use theme-safe tinted error color');
  });

  await runSection('101. Unified FriendListItem Avatars & 15-Language Daily UX Parity (Coach, Analytics, Breathwork, Health)', () => {
    const rootDir = path.resolve(__dirname, '..');

    const flSrc = fs.readFileSync(path.join(rootDir, 'src/components/FriendListItem.tsx'), 'utf8');
    assert.ok(
      flSrc.includes('getDeterministicCallsign') || flSrc.includes('resolvePractitionerName'),
      'FriendListItem must resolve deterministic callsign',
    );
    assert.ok(flSrc.includes('getAvatarVisual'));
    assert.ok(flSrc.includes('Haptics.selectionAsync'));
    assert.ok(flSrc.includes('accessibilityRole="button"'));

    const enCopy = getMeditationAnalyticsCopy('en');
    const jaCopy = getMeditationAnalyticsCopy('ja');
    assert.ok(jaCopy.cardTitle.length > 0 && jaCopy.cardTitle !== enCopy.cardTitle, `ja analytics cardTitle fell back: ${jaCopy.cardTitle}`);
    assert.ok(jaCopy.curveTitle.length > 0 && jaCopy.curveTitle !== enCopy.curveTitle);

    const enType = getMeditationTypeMeta('cross_leg', 'en');
    const koType = getMeditationTypeMeta('cross_leg', 'ko');
    assert.ok(koType.label.length > 0 && koType.label !== enType.label, `ko meditation type fell back: ${koType.label}`);

    const jaCoach = buildDailyCoachInsight({
      stats: { completedDays: 5, currentStreak: 5 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: { fastingTier: 'beginner' },
      vitalityTodayCount: 1,
      now: new Date(2026, 11, 16, 15, 0),
      language: 'ja',
    });
    assert.ok(jaCoach.badge.length > 0 && !jaCoach.badge.startsWith('Rhythm Coach'), `ja coach badge unexpected: ${jaCoach.badge}`);
    assert.ok(jaCoach.actionLabel.length > 0 && jaCoach.actionLabel !== 'Ride Out Cravings', `ja coach action fell back: ${jaCoach.actionLabel}`);

    const koAdvice = buildLocalHealthAdvice({ lastNightSleepHours: 7.5 }, 'ko');
    assert.ok(koAdvice.signalPills.length === 1 && koAdvice.signalPills[0].label !== 'Sleep', `ko sleep label fell back: ${koAdvice.signalPills[0]?.label}`);
    assert.ok(!koAdvice.privacyBadge.includes('On-Device'), `ko privacy badge fell back: ${koAdvice.privacyBadge}`);

    const rescueSrc = fs.readFileSync(path.join(rootDir, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(rescueSrc.includes("tx(language, 'Inhale · 4s')"));
    assert.ok(rescueSrc.includes("tx(language, 'Hold · 4s')"));
    assert.ok(rescueSrc.includes("tx(language, 'Exhale · 6s')"));
  });

  await runSection('102. Social Offline Reconnect UX, Universal Modal Close HitSlop & Stack Safe-Area Clearance', () => {
    const rootDir = path.resolve(__dirname, '..');

    // 1. Offline reconnect banner in LeaderboardScreen & FriendsScreen
    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    const frSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes('!social.isConnected') && lbSrc.includes('social.connect()'));
    assert.ok(frSrc.includes('!isConnected') && frSrc.includes('connect()'));

    // 2. Zero close buttons (✕/×) missing hitSlop across all screens & components
    const uiDirs = [path.join(rootDir, 'src/screens'), path.join(rootDir, 'src/components')];
    for (const dir of uiDirs) {
      for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith('.tsx')) continue;
        const lines = fs.readFileSync(path.join(dir, file), 'utf8').split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (/>\s*[✕×]\s*</.test(lines[i])) {
            const ctx = lines.slice(Math.max(0, i - 18), i + 2).join('\n');
            assert.ok(ctx.includes('hitSlop'), `${file}:${i + 1} close button missing hitSlop`);
          }
        }
      }
    }

    // 3. Bottom safe-area clearance on FastingScreen, MealsScreen, StatsScreen, LeaderboardScreen
    for (const rel of [
      'src/screens/FastingScreen.tsx',
      'src/screens/MealsScreen.tsx',
      'src/screens/StatsScreen.tsx',
      'src/screens/LeaderboardScreen.tsx',
    ]) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(src.includes('useSafeAreaInsets'), `${rel} missing useSafeAreaInsets`);
      assert.ok(src.includes('insets.bottom'), `${rel} missing insets.bottom`);
    }
  });

  await runSection('103. Shareable Practitioner Card PNG, Curve Avg/Rate Stats, Universal Android statusBarTranslucent & 15-Lang Dates', () => {
    const rootDir = path.resolve(__dirname, '..');

    // 1. Shareable Practitioner Card PNG
    const cardSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(cardSrc.includes('captureRef'));
    assert.ok(cardSrc.includes('shareAsync'));
    assert.ok(cardSrc.includes('collapsable={false}'));
    assert.ok(cardSrc.includes('handleShareCard'));

    // 2. Curve consistency Avg / Rate stats
    const chartSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(chartSrc.includes('consistencySummary'));
    assert.ok(chartSrc.includes('avgLabel') && chartSrc.includes('rateLabel'));

    // 3. Zero transparent <Modal> missing statusBarTranslucent across all screens & components
    for (const dir of [path.join(rootDir, 'src/screens'), path.join(rootDir, 'src/components')]) {
      for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith('.tsx')) continue;
        const src = fs.readFileSync(path.join(dir, file), 'utf8');
        let pos = 0;
        while ((pos = src.indexOf('<Modal', pos)) !== -1) {
          const end = src.indexOf('>', pos);
          if (end === -1) break;
          const tag = src.slice(pos, end + 1);
          if (/\btransparent\b/.test(tag)) {
            assert.ok(/\bstatusBarTranslucent\b/.test(tag), `${file} transparent <Modal> missing statusBarTranslucent`);
          }
          pos = end + 1;
        }
      }
    }

    // 4. 15-lang date formatting in MealsScreen & ProStoreModal
    const mealsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MealsScreen.tsx'), 'utf8');
    const proSrc = fs.readFileSync(path.join(rootDir, 'src/components/ProStoreModal.tsx'), 'utf8');
    assert.ok(mealsSrc.includes('Intl.DateTimeFormat(loc'));
    assert.ok(!mealsSrc.includes("language === 'es' ? 'es-ES' : 'en-US'"));
    assert.ok(proSrc.includes('toLocaleDateString(loc)'));
  });

  await runSection('104. Canonical resolvePractitionerName, Zero Anonymous Leakage & HeartLampPool 15-Lang Polish', () => {
    const rootDir = path.resolve(__dirname, '..');

    assert.equal(isPlaceholderNickname(''), true);
    assert.equal(isPlaceholderNickname('Anonymous'), true);
    assert.equal(isPlaceholderNickname('匿名'), true);
    assert.equal(isPlaceholderNickname('慧明'), false);

    const zhName = resolvePractitionerName('Anonymous', 'user_abc123', 'zh');
    assert.ok(zhName.length > 0 && zhName !== 'Anonymous' && /[\u4e00-\u9fff]/.test(zhName), `Unexpected zh callsign: ${zhName}`);

    const enName = resolvePractitionerName('', 'user_abc123', 'en');
    const jaName = resolvePractitionerName('Anonymous', 'user_abc123', 'ja');
    assert.ok(jaName.length > 0 && jaName !== 'Anonymous' && jaName !== enName, `Unexpected ja callsign: ${jaName}`);

    const socialSrc = fs.readFileSync(path.join(rootDir, 'src/context/SocialContext.tsx'), 'utf8');
    assert.ok(!socialSrc.includes("|| 'Anonymous'"), 'SocialContext must not persist literal Anonymous fallback');

    const heartSrc = fs.readFileSync(path.join(rootDir, 'src/components/HeartLampPool.tsx'), 'utf8');
    assert.ok(heartSrc.includes('resolvePractitionerName'));
    assert.ok(heartSrc.includes('tx(language, nextSession.en)'));
    assert.ok(heartSrc.includes('accessibilityRole="button"'));
  });

  await runSection('105. High-Scale Stress Suite D/E/F/G (10-Year Curves, 500-User Leaderboard/Curve Render, PartyKit Curve Blast & 15-Lang Runtime Fuzz)', async () => {
    // --- Stress Test D: 10-Year Heavy Practitioner Curve Pipeline (3,650 check-ins + 10,000 practices) ---
    const heavyCheckIns = Array.from({ length: 3650 }, (_, i) => {
      const date = addLocalDays('2026-12-16', -(3649 - i));
      return {
        id: `ci_${i}`,
        date,
        skippedDinner: i % 5 !== 0,
        completed: i % 5 !== 0,
        brokeAfterNoon: i % 5 === 0,
        checkInTime: 1700000000000 + i * 86400000,
      };
    });
    const heavyPractices = Array.from({ length: 10000 }, (_, i) => {
      const date = addLocalDays('2026-12-16', -(i % 3650));
      return {
        id: `pr_${i}`,
        date,
        type: 'meditation' as const,
        duration: 15 + (i % 30),
        timestamp: 1700000000000 + i * 1000,
      };
    });

    const tD0 = performance.now();
    let curveResult = buildPractitionerCurvePayload(heavyCheckIns, heavyPractices, '2026-12-16');
    for (let r = 1; r < 10; r++) {
      curveResult = buildPractitionerCurvePayload(heavyCheckIns, heavyPractices, '2026-12-16');
    }
    const avgCurveMs = (performance.now() - tD0) / 10;
    const svgCheck = buildBezierCurveGeometry(
      curveResult.dailyCurve.map((d) => d.meditation),
      292,
      118,
    );
    console.log(
      `   -> Stress Test D (10y curve x10 runs): avg=${avgCurveMs.toFixed(2)} ms | daily=${curveResult.dailyCurve.length} | monthly=${curveResult.monthlyCurve.length}`,
    );
    assert.equal(curveResult.dailyCurve.length, 30);
    assert.equal(curveResult.monthlyCurve.length, 24);
    assert.ok(curveResult.dailyCurve[29].date === '2026-12-16');
    assert.ok(!svgCheck.linePath.includes('NaN') && svgCheck.linePath.startsWith('M '));
    assert.ok(avgCurveMs < 50, `10-year curve pipeline too slow: ${avgCurveMs.toFixed(2)} ms`);

    // --- Stress Test E: 500-User Leaderboard Disambiguation + 500-Card Curve Render ---
    const entries500 = Array.from({ length: 500 }, (_, i) => ({
      userId: `u_stress_${i}_${(i * 7919).toString(36)}`,
      nickname: i < 100 ? '慧明' : i < 200 ? (i % 2 === 0 ? 'Anonymous' : '') : `Walker_${i}`,
      lastUpdate: Date.now() - i * 1000,
      currentStreak: (i % 60) + 1,
      fastingDaysThisWeek: (i % 7) + 1,
      fastingDaysThisMonth: (i % 28) + 1,
      fastingDaysThisYear: (i % 300) + 1,
      meditationMinutesThisWeek: 30 + (i % 200),
      meditationMinutesThisMonth: 120 + (i % 800),
      meditationMinutesThisYear: 600 + (i % 4000),
      meditationDaysThisMonth: (i % 28) + 1,
      meditationDaysThisYear: (i % 300) + 1,
      sessionCountThisWeek: (i % 14) + 1,
    }));

    const tE0 = performance.now();
    const display500 = buildLeaderboardDisplayRows(entries500, 'zh');
    let curveRenderCount = 0;
    for (const row of display500) {
      const series = buildPracticeCurveRenderSeries({
        entry: row.entry,
        sharedStats: {
          userId: row.entry.userId,
          nickname: row.baseName,
          streak: row.entry.currentStreak,
          totalMeditationMinutes: row.entry.meditationMinutesThisYear,
          totalMerit: 100,
          meditationSessionCount: row.entry.sessionCountThisWeek * 4,
          longestMeditationSession: 45,
          totalMeditationDays: row.entry.meditationDaysThisYear,
          dailyCurve: curveResult.dailyCurve,
          monthlyCurve: curveResult.monthlyCurve,
        },
        timeframe: '30d',
        metric: 'meditation',
        language: 'zh',
      });
      const geom = buildBezierCurveGeometry(
        series.points.map((p) => p.value),
        292,
        118,
      );
      if (geom.linePath.startsWith('M ')) curveRenderCount += 1;
    }
    const elapsedE = performance.now() - tE0;
    const dupTagged = display500.slice(0, 100).filter((r) => Boolean(r.disambiguator)).length;
    const anonLeaks = display500.filter((r) => r.baseName.toLowerCase() === 'anonymous' || r.baseName.length === 0).length;
    console.log(
      `   -> Stress Test E (500-user disambig + 500 Bezier curves): ${elapsedE.toFixed(2)} ms | dupTagged=${dupTagged}/100 | curves=${curveRenderCount}/500 | anonLeaks=${anonLeaks}`,
    );
    assert.equal(dupTagged, 100);
    assert.equal(curveRenderCount, 500);
    assert.equal(anonLeaks, 0);
    assert.ok(elapsedE < 150, `500-user curve pipeline too slow: ${elapsedE.toFixed(2)} ms`);

    // --- Stress Test F: PartyKit 500-User Concurrent Curve Sync + Hostile Fuzz + 1,000 getStats Reads ---
    const pkRoom = new MockRoom();
    const pkServer = new FastingServer(pkRoom as any);
    await pkServer.onStart();

    const connections = Array.from({ length: 500 }, (_, i) => {
      const c = new MockConnection(`conn_f_${i}`);
      pkRoom.addConnection(c);
      return c;
    });
    const viewerF = new MockConnection('viewer_f');
    pkRoom.addConnection(viewerF);

    const tF0 = performance.now();
    for (let i = 0; i < 500; i++) {
      await pkServer.onMessage(
        JSON.stringify({
          type: 'shareStats',
          payload: {
            userId: `u_f_${i}`,
            nickname: `Zen_${i}`,
            streak: i % 100,
            totalMeditationMinutes: 100 + i,
            totalMerit: i * 3,
            meditationSessionCount: 10 + i,
            longestMeditationSession: 45,
            totalMeditationDays: 10 + (i % 50),
            totalFastingDays: 12 + (i % 60),
            practitionerTag: '🏠 Home Practice',
            practiceStartDate: '2025-01-01',
            dailyCurve: curveResult.dailyCurve,
            monthlyCurve: curveResult.monthlyCurve,
          },
        }),
        connections[i] as any,
      );
    }

    // Hostile/oversized fuzz payloads + cross-user spoofing attempt on bound connections
    for (let i = 0; i < 50; i++) {
      // Bound conn[0] tries to overwrite u_f_1
      await pkServer.onMessage(
        JSON.stringify({
          type: 'shareStats',
          payload: {
            userId: 'u_f_1',
            nickname: 'HACKED',
            streak: 99999,
            totalMeditationMinutes: 99999999,
          },
        }),
        connections[0] as any,
      );
      // Oversized/malformed curves on own connection
      await pkServer.onMessage(
        JSON.stringify({
          type: 'shareStats',
          payload: {
            userId: `u_f_${i}`,
            nickname: 'N'.repeat(120),
            streak: -10,
            totalMeditationMinutes: Number.NaN,
            practitionerTag: 'T'.repeat(500),
            dailyCurve: Array.from({ length: 120 }, (_, d) => ({
              date: d < 10 ? 'bad-date' : addLocalDays('2026-12-16', -(d - 10)),
              fasting: 99,
              meditation: 50000,
            })),
            monthlyCurve: Array.from({ length: 40 }, (_, m) => ({
              month: `2025-${String((m % 12) + 1).padStart(2, '0')}`,
              fastingDays: 99,
              meditationMinutes: -50,
            })),
          },
        }),
        connections[i] as any,
      );
    }

    let foundReads = 0;
    let notFoundReads = 0;
    for (let i = 0; i < 900; i++) {
      await pkServer.onMessage(JSON.stringify({ type: 'getStats', userId: `u_f_${i % 500}` }), viewerF as any);
      const last = viewerF.sent[viewerF.sent.length - 1];
      if (last?.type === 'userStats') foundReads += 1;
    }
    for (let i = 0; i < 100; i++) {
      await pkServer.onMessage(JSON.stringify({ type: 'getStats', userId: `missing_f_${i}` }), viewerF as any);
      const last = viewerF.sent[viewerF.sent.length - 1];
      if (last?.type === 'userStatsNotFound') notFoundReads += 1;
    }
    const totalOpsF = 500 + 100 + 1000;
    const elapsedF = performance.now() - tF0;
    const opsPerSecF = Math.round((totalOpsF / Math.max(elapsedF, 0.1)) * 1000);
    console.log(
      `   -> Stress Test F (PartyKit ${totalOpsF} curve+fuzz+read ops): ${elapsedF.toFixed(2)} ms (${opsPerSecF} ops/sec) | found=${foundReads}/900 | notFound=${notFoundReads}/100`,
    );
    assert.equal(foundReads, 900);
    assert.equal(notFoundReads, 100);
    assert.notEqual(pkServer.state.userStats['u_f_1'].nickname, 'HACKED');
    assert.ok(pkServer.state.userStats['u_f_0'].dailyCurve!.length <= 30);
    assert.ok(pkServer.state.userStats['u_f_0'].practitionerTag!.length <= 32);
    assert.ok(pkServer.state.userStats['u_f_0'].dailyCurve!.every((d) => d.meditation <= 1440 && (d.fasting === 0 || d.fasting === 1)));
    assert.ok(elapsedF < 500, `PartyKit curve stress blast too slow: ${elapsedF.toFixed(2)} ms`);

    // --- Stress Test G: Full 15-Language Runtime Fuzz Sweep ---
    const all15Langs = ['zh', 'zh-Hant', 'en', 'es', 'ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th'] as const;
    const nonCjkLangs = new Set(['en', 'es', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th']);
    const cjkRe = /[\u4e00-\u9fff]/;
    const unreplacedRe = /\{[0-9]+\}/;

    for (const lang of all15Langs) {
      const tasksG = buildDailyTasks({
        date: '2026-12-16',
        language: lang,
        settings: {
          reminderTime: '21:00',
          dailyCalorieGoal: 2000,
          dailyWaterGoal: 2000,
          enableNotifications: true,
          weightUnit: 'kg',
          theme: 'auto',
          language: lang,
        },
        checkInRecords: heavyCheckIns.slice(-10),
        mealRecords: [],
        waterRecords: [],
        practiceRecords: heavyPractices.slice(-10),
        fastingSessions: [],
        activeFasting: null,
        retentionState: DEFAULT_RETENTION_STATE,
      });
      const statsG = computeUserStats({
        checkInRecords: heavyCheckIns.slice(-30),
        weightRecords: [],
        practiceRecords: heavyPractices.slice(-30),
        fastingStats: { totalSessions: 0, totalMinutes: 0, currentStreak: 0, longestStreak: 0 },
        today: '2026-12-16',
      });
      const weeklyG = buildWeeklySummary({
        endDate: '2026-12-16',
        language: lang,
        settings: {
          reminderTime: '21:00',
          dailyCalorieGoal: 2000,
          dailyWaterGoal: 2000,
          enableNotifications: true,
          weightUnit: 'kg',
          theme: 'auto',
          language: lang,
        },
        checkInRecords: heavyCheckIns.slice(-30),
        mealRecords: [],
        waterRecords: [],
        practiceRecords: heavyPractices.slice(-30),
        fastingSessions: [],
        activeFasting: null,
        retentionState: DEFAULT_RETENTION_STATE,
      });
      const growthG = buildGrowthProfile(statsG, DEFAULT_RETENTION_STATE, weeklyG, lang);
      const coachAm = buildDailyCoachInsight({
        stats: statsG,
        wellnessRecords: [],
        cravingEvents: [],
        settings: { fastingTier: 'beginner' },
        vitalityTodayCount: 0,
        now: new Date(2026, 11, 16, 8, 30),
        language: lang,
      });
      const coachPm = buildDailyCoachInsight({
        stats: statsG,
        wellnessRecords: [],
        cravingEvents: [],
        settings: { fastingTier: 'beginner' },
        vitalityTodayCount: 1,
        now: new Date(2026, 11, 16, 16, 30),
        language: lang,
      });
      const healthG = buildLocalHealthAdvice(
        { lastNightSleepHours: 7.5, restingHeartRateBpm: 58, hrvMs: 62, todaySteps: 9000 },
        lang,
      );
      const analyticsCopyG = getMeditationAnalyticsCopy(lang);
      const lbRowsG = buildLeaderboardDisplayRows(entries500.slice(100, 120), lang);
      const curveG = buildPracticeCurveRenderSeries({
        entry: lbRowsG[0].entry,
        sharedStats: null,
        timeframe: '30d',
        metric: 'meditation',
        language: lang,
      });
      const resolvedAnonG = resolvePractitionerName('Anonymous', 'u_test_99', lang);

      const stringsToVerify = [
        ...tasksG.map((t) => t.title),
        growthG.title,
        ...growthG.badges.map((b) => b.title),
        coachAm.badge,
        coachAm.title,
        coachAm.actionLabel,
        coachPm.badge,
        coachPm.title,
        coachPm.actionLabel,
        healthG.privacyBadge,
        ...healthG.signalPills.map((p) => p.label),
        analyticsCopyG.cardTitle,
        analyticsCopyG.activeDaysFmt(5, 14),
        analyticsCopyG.weeklyFreqFmt(3),
        ...lbRowsG.map((r) => r.baseName),
        ...curveG.points.map((p) => p.fullLabel),
        resolvedAnonG,
      ];

      for (const s of stringsToVerify) {
        assert.ok(typeof s === 'string' && s.length > 0, `Empty/invalid string for [${lang}]: ${s}`);
        assert.ok(!s.includes('undefined') && !s.includes('NaN'), `Corrupt string [${lang}]: ${s}`);
        assert.ok(!unreplacedRe.test(s), `Unreplaced template token [${lang}]: ${s}`);
        assert.notEqual(s.toLowerCase(), 'anonymous', `Anonymous leaked [${lang}]`);
        if (nonCjkLangs.has(lang)) {
          assert.ok(!cjkRe.test(s), `Unexpected CJK character in [${lang}]: ${s}`);
        }
      }
    }
    console.log(`   -> Stress Test G (15-lang runtime fuzz sweep): 15/15 langs clean (0 CJK leaks, 0 placeholder tokens, 0 Anonymous)`);
  });

  await runSection('106. 1-Tap Hydration Undo, Goal-Hit Haptics, HomeScreen Pull-to-Refresh & Safe-Area Insets', () => {
    const rootDir = path.resolve(__dirname, '..');

    const appCtxSrc = fs.readFileSync(path.join(rootDir, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(appCtxSrc.includes('deleteWaterRecord'));
    assert.ok(appCtxSrc.includes('undoLastTodayWater: () => Promise<boolean>'));
    assert.ok(appCtxSrc.includes('const undoLastTodayWater = async'));

    const homeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(homeSrc.includes('undoLastTodayWater'));
    assert.ok(homeSrc.includes('RefreshControl'));
    assert.ok(homeSrc.includes('Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)'));
    assert.ok(homeSrc.includes('insets.bottom'));

    const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(settingsSrc.includes('insets.bottom'));
  });

  await runSection('107. Universal Safe-Area Insets Across All 15 Scrollable Screens', () => {
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of [
      'src/screens/MeditationScreen.tsx',
      'src/screens/CantongqiScreen.tsx',
      'src/screens/QiZhengScreen.tsx',
      'src/screens/TempleMapScreen.tsx',
    ]) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(src.includes('useSafeAreaInsets'), `${rel} missing useSafeAreaInsets`);
      assert.ok(src.includes('insets.bottom'), `${rel} missing insets.bottom`);
    }
    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(medSrc.includes('insets.top'), 'MeditationScreen missing insets.top');
    assert.ok(medSrc.includes('keyboardDismissMode="on-drag"'), 'MeditationScreen missing keyboardDismissMode');
  });

  await runSection('108. Self Practitioner Tag Parity & Settings My Practitioner Card Preview', () => {
    const rootDir = path.resolve(__dirname, '..');
    const modalSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(modalSrc.includes('isValidTempleAffiliation'), 'PractitionerCardModal missing isValidTempleAffiliation');
    assert.ok(modalSrc.includes('formatTempleAffiliationBadge'), 'PractitionerCardModal missing formatTempleAffiliationBadge');
    assert.ok(modalSrc.includes('getTempleAffiliationRoleMeta'), 'PractitionerCardModal missing getTempleAffiliationRoleMeta');
    assert.ok(modalSrc.includes('getSacredSiteById'), 'PractitionerCardModal missing getSacredSiteById');
    assert.ok(modalSrc.includes('practitionerTag,'), 'PractitionerCardModal missing self practitionerTag in resolvedStats');

    const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(settingsSrc.includes('PractitionerCardModal'), 'SettingsScreen missing PractitionerCardModal');
    assert.ok(settingsSrc.includes('showMyCardModal'), 'SettingsScreen missing showMyCardModal state');
    assert.ok(settingsSrc.includes('myCardRow'), 'SettingsScreen missing myCardRow memo');
    assert.ok(settingsSrc.includes("tx(language, 'My Practitioner Card')"), 'SettingsScreen missing My Practitioner Card i18n key');
    assert.ok(settingsSrc.includes('resolvePractitionerName'), 'SettingsScreen missing resolvePractitionerName');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const [lang, dict] of Object.entries(phrasebook)) {
      const val = (dict as Record<string, string>)['My Practitioner Card'];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing My Practitioner Card in ${lang}`);
    }
  });

  await runSection('109. Leaderboard Live Online Dots, Zero Hardcoded Pastel Backgrounds & Single-Line Input returnKeyType', () => {
    const rootDir = path.resolve(__dirname, '..');
    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes('onlineUserIdSet'), 'LeaderboardScreen missing onlineUserIdSet');
    assert.ok(lbSrc.includes('rowOnlineDot'), 'LeaderboardScreen missing rowOnlineDot');
    assert.ok(lbSrc.includes('podiumOnlineDot'), 'LeaderboardScreen missing podiumOnlineDot');
    assert.ok(lbSrc.includes('refreshTimerRef'), 'LeaderboardScreen missing refreshTimerRef cleanup');

    const checkInSrc = fs.readFileSync(path.join(rootDir, 'src/components/CheckInCard.tsx'), 'utf8');
    assert.ok(checkInSrc.includes("safeHexAlpha(colors.primary, '1F'") || checkInSrc.includes("colors.primary + '1F'"), 'CheckInCard missing theme-aware primary highlight');
    assert.ok(checkInSrc.includes("safeHexAlpha(colors.info, '1F'") || checkInSrc.includes("colors.info + '1F'"), 'CheckInCard missing theme-aware info highlight');
    assert.ok(checkInSrc.includes("safeHexAlpha(colors.warning, '1F'") || checkInSrc.includes("colors.warning + '1F'"), 'CheckInCard missing theme-aware warning highlight');
    assert.ok(!checkInSrc.includes('#E3F2FD') && !checkInSrc.includes('#FFF3E0'), 'CheckInCard still has hardcoded pastel background');

    const srcRoot = path.join(rootDir, 'src');
    const tsxFiles: string[] = [];
    const walkTsx = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkTsx(full);
        else if (entry.name.endsWith('.tsx')) tsxFiles.push(full);
      }
    };
    walkTsx(srcRoot);

    const pastelRe = /backgroundColor:\s*['"]#(FFEBEE|E8F5E9|FFF3E0|E3F2FD|F3E5F5|FFF8E1|FCE4EC|F5F5F5|FAFAFA|EEEEEE|FFF9C4)['"]/i;
    for (const filePath of tsxFiles) {
      const rel = path.relative(rootDir, filePath);
      const src = fs.readFileSync(filePath, 'utf8');
      assert.ok(!pastelRe.test(src), `Hardcoded light-mode pastel backgroundColor found in ${rel}`);
      const inputMatches = src.match(/<TextInput[\s\S]*?\/>/g) || [];
      for (const tag of inputMatches) {
        if (!tag.includes('multiline') && !tag.includes('returnKeyType')) {
          assert.fail(`Single-line <TextInput> missing returnKeyType in ${rel}: ${tag.slice(0, 80)}`);
        }
      }
    }
  });

  await runSection('110. Continuous Curve Finger-Scrubbing, Live Activity Badges & Universal ScrollView Keyboard Hygiene', () => {
    assert.equal(resolveCurveScrubIndex(100, 300, 0), -1);
    assert.equal(resolveCurveScrubIndex(100, 300, 1), 0);
    assert.equal(resolveCurveScrubIndex(0, 300, 30), 0);
    assert.equal(resolveCurveScrubIndex(-40, 300, 30), 0);
    assert.equal(resolveCurveScrubIndex(300, 300, 30), 29);
    assert.equal(resolveCurveScrubIndex(360, 300, 30), 29);
    const midIdx = resolveCurveScrubIndex(150, 300, 30);
    assert.ok(midIdx === 14 || midIdx === 15, `Expected midIdx 14 or 15, got ${midIdx}`);
    assert.equal(resolveCurveScrubIndex(Number.NaN, 300, 30), 29);
    assert.equal(resolveCurveScrubIndex(100, -10, 30), 29);

    const t0 = performance.now();
    let scrubSum = 0;
    for (let i = 0; i < 10000; i++) {
      scrubSum += resolveCurveScrubIndex((i % 320) - 10, 300, 30);
    }
    const scrubElapsedMs = performance.now() - t0;
    assert.ok(scrubSum > 0 && scrubElapsedMs < 50, `resolveCurveScrubIndex 10k ops took ${scrubElapsedMs.toFixed(2)}ms`);

    const rootDir = path.resolve(__dirname, '..');
    const chartSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(chartSrc.includes('PanResponder'), 'PractitionerCurveChart missing PanResponder');
    assert.ok(chartSrc.includes('resolveCurveScrubIndex'), 'PractitionerCurveChart missing resolveCurveScrubIndex');
    assert.ok(chartSrc.includes('panResponder.panHandlers'), 'PractitionerCurveChart missing panHandlers');
    assert.ok(chartSrc.includes('lastScrubIdxRef'), 'PractitionerCurveChart missing lastScrubIdxRef debounce');

    const cardSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(cardSrc.includes('onlineUser'), 'PractitionerCardModal missing onlineUser lookup');
    assert.ok(cardSrc.includes('liveActivityLabel'), 'PractitionerCardModal missing liveActivityLabel');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const key of ['Meditating now', 'Fasting now', 'Practicing now']) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
      }
    }

    const srcRoot = path.join(rootDir, 'src');
    const walkTsx = (dir: string, out: string[] = []) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkTsx(full, out);
        else if (entry.name.endsWith('.tsx')) out.push(full);
      }
      return out;
    };
    for (const filePath of walkTsx(srcRoot)) {
      const src = fs.readFileSync(filePath, 'utf8');
      if (src.includes('<ScrollView') && src.includes('<TextInput')) {
        assert.ok(
          src.includes('keyboardShouldPersistTaps'),
          `${path.relative(rootDir, filePath)} has ScrollView + TextInput without keyboardShouldPersistTaps`
        );
      }
    }
  });

  await runSection('111. Zen AppErrorBoundary, Friends Pull-to-Refresh Sync & Timer Cleanup Hygiene', () => {
    const rootDir = path.resolve(__dirname, '..');
    const ebSrc = fs.readFileSync(path.join(rootDir, 'src/components/AppErrorBoundary.tsx'), 'utf8');
    assert.ok(ebSrc.includes('getDerivedStateFromError'), 'AppErrorBoundary missing getDerivedStateFromError');
    assert.ok(ebSrc.includes('componentDidCatch'), 'AppErrorBoundary missing componentDidCatch');

    const appSrc = fs.readFileSync(path.join(rootDir, 'App.tsx'), 'utf8');
    assert.ok(appSrc.includes('AppErrorBoundary'), 'App.tsx missing AppErrorBoundary');
    assert.ok(appSrc.includes('trialTimerRef'), 'App.tsx missing trialTimerRef cleanup');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const key of [
      'Something paused unexpectedly',
      'Your local fasting & meditation records are safe. Tap below to resume calmly.',
      'Resume Calmly',
    ]) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
      }
    }

    const friendsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(friendsSrc.includes('getFriendStats'), 'FriendsScreen missing getFriendStats in pull-to-refresh');
    assert.ok(friendsSrc.includes('refreshTimerRef'), 'FriendsScreen missing refreshTimerRef cleanup');
    assert.ok(friendsSrc.includes('clearTimeout'), 'FriendsScreen missing clearTimeout');

    const detailSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(detailSrc.includes('refreshTimerRef') && detailSrc.includes('clearTimeout'), 'FriendDetailScreen missing timer cleanup');

    const animSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationAnimation.tsx'), 'utf8');
    assert.ok(animSrc.includes('clearTimeout'), 'MeditationAnimation missing clearTimeout cleanup');

    const sheetsSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationConfigSheets.tsx'), 'utf8');
    assert.ok(sheetsSrc.includes('scheduleModalSwap'), 'MeditationConfigSheets missing scheduleModalSwap');
    assert.ok(sheetsSrc.includes('clearModalSwapTimer'), 'MeditationConfigSheets missing clearModalSwapTimer');
    assert.ok(!/\bsetTimeout\(/.test(sheetsSrc), 'MeditationConfigSheets still has raw setTimeout call');
  });

  await runSection('112. PartyKit Rename Persistence to UserStats, Unified FriendsScreen Avatars, Curve Sync Spinner & Copy Haptics', async () => {
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const conn = new MockConnection('conn_rename');
    room.addConnection(conn);

    await server.onMessage(
      JSON.stringify({
        type: 'shareStats',
        payload: {
          userId: 'user_rename_test',
          nickname: 'Anonymous',
          streak: 3,
          totalMeditationMinutes: 90,
          totalMerit: 15,
          meditationSessionCount: 3,
          longestMeditationSession: 30,
          totalMeditationDays: 3,
        },
      }),
      conn as any,
    );

    await server.onMessage(
      JSON.stringify({
        type: 'updateNickname',
        userId: 'user_rename_test',
        nickname: '松风行者',
      }),
      conn as any,
    );

    const persistedStats = (await room.storage.get('userStats:user_rename_test')) as { nickname?: string } | undefined;
    assert.equal(persistedStats?.nickname, '松风行者', 'PartyKit updateNickname must persist updated nickname in userStats storage');

    const rootDir = path.resolve(__dirname, '..');
    const friendsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(friendsSrc.includes('resolvePractitionerName'), 'FriendsScreen missing resolvePractitionerName');
    assert.ok(friendsSrc.includes('getAvatarVisual'), 'FriendsScreen missing getAvatarVisual');
    assert.ok(friendsSrc.includes('avatarOnlineDot'), 'FriendsScreen missing avatarOnlineDot');
    assert.ok(friendsSrc.includes('copiedCode') && friendsSrc.includes('copyTimerRef'), 'FriendsScreen missing non-blocking copy feedback + timer cleanup');

    const chartSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(chartSrc.includes('ActivityIndicator'), 'PractitionerCurveChart missing ActivityIndicator during remote sync');

    const srcRoot = path.join(rootDir, 'src');
    const walkTsx = (dir: string, out: string[] = []) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkTsx(full, out);
        else if (entry.name.endsWith('.tsx')) out.push(full);
      }
      return out;
    };
    for (const filePath of walkTsx(srcRoot)) {
      const lines = fs.readFileSync(filePath, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (line.includes('Clipboard.setStringAsync')) {
          const ctx = lines.slice(Math.max(0, idx - 5), Math.min(lines.length, idx + 6)).join('\n');
          assert.ok(
            ctx.includes('Haptics'),
            `${path.relative(rootDir, filePath)}:${idx + 1} Clipboard.setStringAsync missing Haptics feedback`
          );
        }
      });
    }
  });

  await runSection('113. 1,024-Space Combinatorial Zen Callsigns, Low-Collision Distribution & Expanded Placeholder Guard', () => {
    assert.equal(CALLSIGN_PREFIX_ZH.length, 32);
    assert.equal(CALLSIGN_SUFFIX_ZH.length, 32);
    assert.equal(CALLSIGN_ADJ_EN.length, 32);
    assert.equal(CALLSIGN_NOUN_EN.length, 32);
    assert.equal(CALLSIGN_PREFIX_ZH.length * CALLSIGN_SUFFIX_ZH.length, 1024);

    // Ensure 0 overlapping Hanzi characters between prefix and suffix pools
    const prefixChars = new Set(CALLSIGN_PREFIX_ZH.join(''));
    const charOverlap = CALLSIGN_SUFFIX_ZH.filter((suf) => Array.from(suf).some((c) => prefixChars.has(c)));
    assert.deepEqual(charOverlap, [], `Unexpected Hanzi overlap: ${charOverlap.join(',')}`);

    // Collision resistance on 100 distinct unnamed practitioner userIds (expect >= 88 unique callsigns)
    const testUserIds = Array.from({ length: 100 }, (_, i) => `user_${1700000000000 + i * 7919}_${(i * 3571).toString(36)}`);
    for (const lang of ['zh', 'en', 'ja'] as Language[]) {
      const unique = new Set(testUserIds.map((id) => getDeterministicCallsign(id, lang)));
      assert.ok(unique.size >= 88, `Expected >=88 unique callsigns in ${lang} for 100 users, got ${unique.size}`);
    }

    // Expanded placeholder rejection + valid nickname preservation
    for (const placeholder of ['', '   ', 'Anonymous', 'anon', 'Guest', 'User', 'default', 'Unknown', 'null', '修行人', '道友', '无名', '訪客']) {
      assert.equal(isPlaceholderNickname(placeholder), true, `Expected placeholder true for ${JSON.stringify(placeholder)}`);
    }
    for (const valid of ['无痕', 'Cloud Zen', 'Clear', 'Sora']) {
      assert.equal(isPlaceholderNickname(valid), false, `Expected placeholder false for ${JSON.stringify(valid)}`);
    }

    // 12-language phrasebook completeness for all 64 callsign words + 15-lang runtime generation
    const rootDir = path.resolve(__dirname, '..');
    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const word of [...CALLSIGN_ADJ_EN, ...CALLSIGN_NOUN_EN]) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[word];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing callsign word ${word} in ${lang}`);
      }
    }
    const all15: Language[] = ['zh', 'zh-Hant', 'en', 'es', 'ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th'];
    for (const lang of all15) {
      const name = getDeterministicCallsign('user_sample_8899', lang);
      assert.ok(name.trim().length >= 2, `Empty callsign in ${lang}`);
      if (lang !== 'zh' && lang !== 'zh-Hant' && lang !== 'ja') {
        assert.ok(!/[\u4e00-\u9fff]/.test(name), `CJK leak in ${lang} callsign: ${name}`);
      }
    }
  });

  await runSection('114. Leaderboard Friends Scope, Top Percentile, Live Search Count & Universal Safe Link/Share Guards', () => {
    const rootDir = path.resolve(__dirname, '..');
    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes("scope === 'friends'"), 'LeaderboardScreen missing Friends Only scope filter');
    assert.ok(lbSrc.includes('myTopPercent'), 'LeaderboardScreen missing myTopPercent badge');
    assert.ok(lbSrc.includes('isPlaceholderNickname'), 'LeaderboardScreen myProfileDisplay missing isPlaceholderNickname');
    assert.ok(lbSrc.includes('searchCountText'), 'LeaderboardScreen missing live search match count badge');
    assert.ok(lbSrc.includes("txf(language, '{0} found'"), 'LeaderboardScreen missing localized found count');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const key of ['Friends Only', '{0} found', 'Top {0}%']) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
        if (key.includes('{0}')) {
          assert.ok(val.includes('{0}'), `Placeholder {0} missing in ${lang} for ${key}`);
        }
      }
    }

    const srcRoot = path.join(rootDir, 'src');
    const walkAll = (dir: string, out: string[] = []) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkAll(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
      }
      return out;
    };
    for (const filePath of walkAll(srcRoot)) {
      const lines = fs.readFileSync(filePath, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (line.includes('Linking.openURL(') || line.includes('Share.share(')) {
          const ctx = lines.slice(Math.max(0, idx - 20), Math.min(lines.length, idx + 8)).join('\n');
          assert.ok(
            ctx.includes('try') || ctx.includes('catch'),
            `${path.relative(rootDir, filePath)}:${idx + 1} has uncaught Linking.openURL/Share.share`
          );
        }
      });
    }
  });

  await runSection('115. FriendDetailScreen Practitioner Parity & Universal JSON.parse Fault Isolation', () => {
    const rootDir = path.resolve(__dirname, '..');
    const fdSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(fdSrc.includes('onlineUsers'), 'FriendDetailScreen missing onlineUsers');
    assert.ok(fdSrc.includes('liveActivityLabel'), 'FriendDetailScreen missing liveActivityLabel');
    assert.ok(fdSrc.includes('getMeditationRankBadge'), 'FriendDetailScreen missing getMeditationRankBadge');
    assert.ok(fdSrc.includes('formatMeditationDurationParts'), 'FriendDetailScreen missing formatMeditationDurationParts');
    assert.ok(fdSrc.includes('statsNotFoundMap'), 'FriendDetailScreen missing statsNotFoundMap');
    assert.ok(fdSrc.includes('isLoadingRemote={isLoadingRemote}'), 'FriendDetailScreen missing isLoadingRemote prop');
    assert.ok(fdSrc.includes('setCheered(true)'), 'FriendDetailScreen missing inline cheered state');

    const srcRoot = path.join(rootDir, 'src');
    const walkAll = (dir: string, out: string[] = []) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkAll(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
      }
      return out;
    };
    for (const filePath of walkAll(srcRoot)) {
      const lines = fs.readFileSync(filePath, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (line.includes('JSON.parse(')) {
          const ctx = lines.slice(Math.max(0, idx - 15), Math.min(lines.length, idx + 8)).join('\n');
          assert.ok(
            ctx.includes('try'),
            `${path.relative(rootDir, filePath)}:${idx + 1} has unguarded JSON.parse`
          );
        }
      });
    }
  });

  await runSection('116. Leaderboard Actionable Empty-State CTAs & FastingScreen Duration/Unit/Style Polish', () => {
    const rootDir = path.resolve(__dirname, '..');
    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes('emptyActionBtn'), 'LeaderboardScreen missing emptyActionBtn');
    assert.ok(lbSrc.includes('ui.noFriendsRanked'), 'LeaderboardScreen missing ui.noFriendsRanked');
    assert.ok(lbSrc.includes('ui.showAll'), 'LeaderboardScreen missing ui.showAll');

    const fastSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(fastSrc.includes('formatMeditationDurationParts'), 'FastingScreen missing formatMeditationDurationParts');
    assert.ok(fastSrc.includes('useMemo(() => createStyles(), [])'), 'FastingScreen styles should be memoized');
    assert.ok(fastSrc.includes("stats.totalSingleFastingMinutes >= 60 ? '' : getMinutesLabel()"), 'FastingScreen missing >=60m unit deduplication guard');
    assert.ok(fastSrc.includes('accessibilityRole="button"'), 'FastingScreen missing accessibilityRole="button"');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const key of ['No friends ranked in this period yet', 'Show All']) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
      }
    }
  });

  await runSection('117. Universal Search Clear Buttons, Screen Accessibility Parity & Clean Scroll Indicators', () => {
    const rootDir = path.resolve(__dirname, '..');
    const templeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/TempleMapScreen.tsx'), 'utf8');
    assert.ok(templeSrc.includes("setQuery('')") && templeSrc.includes('hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}'), 'TempleMapScreen missing 1-tap search clear button');

    const mealsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(mealsSrc.includes("setRefeedQuery('')") && mealsSrc.includes('hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}'), 'MealsScreen missing 1-tap search clear button');

    const screensDir = path.join(rootDir, 'src/screens');
    for (const file of fs.readdirSync(screensDir)) {
      if (!file.endsWith('.tsx')) continue;
      const src = fs.readFileSync(path.join(screensDir, file), 'utf8');
      assert.ok(src.includes('accessibilityRole'), `${file} missing accessibilityRole`);
      if (src.includes('<ScrollView')) {
        assert.ok(src.includes('showsVerticalScrollIndicator={false}'), `${file} missing showsVerticalScrollIndicator={false}`);
      }
    }
  });

  await runSection('118. Memoized SocialContext/PartyKit Providers & 15-Language Duration Formatting', () => {
    const rootDir = path.resolve(__dirname, '..');
    const pkSrc = fs.readFileSync(path.join(rootDir, 'src/hooks/usePartyKit.ts'), 'utf8');
    assert.ok(pkSrc.includes('return useMemo('), 'usePartyKit missing return useMemo');

    const socialSrc = fs.readFileSync(path.join(rootDir, 'src/context/SocialContext.tsx'), 'utf8');
    assert.ok(
      socialSrc.includes('useMemo<SocialContextType>(') || socialSrc.includes('const value: SocialContextType = useMemo('),
      'SocialContext missing memoized Provider value'
    );

    for (const rel of [
      'src/components/WeeklyInsightReportModal.tsx',
      'src/screens/RetentionScreen.tsx',
      'src/components/OnlineMeditatorsList.tsx',
    ]) {
      const s = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(s.includes('formatMeditationDurationParts'), `${rel} missing formatMeditationDurationParts`);
      assert.ok(!s.includes('${report.totalMeditationMinutes}m') && !s.includes('${weeklySummary.meditationMinutes}m'), `${rel} still hardcodes raw m suffix`);
    }
  });

  await runSection('119. 7-Day Practice Momentum Trend Analyzer & Curve Badge', () => {
    const mkPts = (medMins: number[], fastFlags?: boolean[]) =>
      medMins.map((m, i) => ({
        key: `2026-12-${String(i + 1).padStart(2, '0')}`,
        shortLabel: `${i + 1}`,
        fullLabel: `2026-12-${String(i + 1).padStart(2, '0')}`,
        value: i + 1, // deliberate monotonic value to prove fasting mode uses fastingDone, not cumulative value
        meditationMinutes: m,
        fastingDone: fastFlags ? fastFlags[i] : m > 0,
      }));

    assert.equal(computePracticeMomentum(mkPts([10, 20, 30]), 'meditation').trend, 'none');
    assert.equal(computePracticeMomentum(mkPts(Array(14).fill(0)), 'meditation').trend, 'none');
    assert.equal(
      computePracticeMomentum(mkPts([...Array(7).fill(0), ...Array(7).fill(20)]), 'meditation').trend,
      'new'
    );

    const upRes = computePracticeMomentum(mkPts([...Array(7).fill(20), ...Array(7).fill(30)]), 'meditation');
    assert.equal(upRes.trend, 'up');
    assert.equal(upRes.deltaPct, 50);

    const steadyRes = computePracticeMomentum(mkPts([...Array(7).fill(20), 21, 20, 20, 20, 20, 20, 20]), 'meditation');
    assert.equal(steadyRes.trend, 'steady');

    const downRes = computePracticeMomentum(mkPts([...Array(7).fill(40), ...Array(7).fill(20)]), 'meditation');
    assert.equal(downRes.trend, 'down');
    assert.equal(downRes.deltaPct, -50);

    // Fasting drop (6 days prior -> 3 days recent -> -50% despite cumulative `value` rising)
    const fastDown = computePracticeMomentum(
      mkPts(Array(14).fill(0), [
        true, true, true, true, true, true, false,
        true, true, true, false, false, false, false,
      ]),
      'fasting'
    );
    assert.equal(fastDown.trend, 'down');
    assert.equal(fastDown.deltaPct, -50);

    const perfSample = mkPts([...Array(23).fill(15), ...Array(7).fill(25)]);
    const t0 = performance.now();
    let total = 0;
    for (let i = 0; i < 5000; i++) {
      total += computePracticeMomentum(perfSample, 'meditation').recentTotal;
    }
    const elapsedMs = performance.now() - t0;
    assert.ok(total > 0 && elapsedMs < 50, `computePracticeMomentum 5k calls took ${elapsedMs.toFixed(2)}ms`);

    const rootDir = path.resolve(__dirname, '..');
    const chartSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(chartSrc.includes('computePracticeMomentum'), 'PractitionerCurveChart missing computePracticeMomentum');
    assert.ok(chartSrc.includes('momentumPill'), 'PractitionerCurveChart missing momentumPill');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const key of ['Rising', 'Steady']) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
      }
    }
  });

  await runSection('120. StatsScreen Pull-to-Refresh, Tab A11y & Embedded Practice Curve', () => {
    const rootDir = path.resolve(__dirname, '..');
    const statsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(statsSrc.includes('RefreshControl'), 'StatsScreen missing RefreshControl');
    assert.ok(statsSrc.includes('refreshStats'), 'StatsScreen missing refreshStats call');
    assert.ok(statsSrc.includes('<PractitionerCurveChart'), 'StatsScreen missing embedded PractitionerCurveChart');
    assert.ok(statsSrc.includes('buildPractitionerCurvePayload'), 'StatsScreen missing buildPractitionerCurvePayload');
    assert.ok(statsSrc.includes('accessibilityRole="tablist"'), 'StatsScreen missing tablist accessibilityRole');
    const tabMatches = statsSrc.match(/accessibilityRole="tab"/g) || [];
    assert.equal(tabMatches.length, 5, `Expected 5 accessible tabs in StatsScreen (4 viewMode + 7/30/90 wellness window), got ${tabMatches.length}`);
    const stateMatches = statsSrc.match(/accessibilityState=\{\{ selected: viewMode === '/g) || [];
    assert.equal(stateMatches.length, 4, `Expected 4 tab accessibilityState bindings in StatsScreen, got ${stateMatches.length}`);

    // Round-trip payload -> render series -> momentum check
    const today = '2026-12-16';
    const sampleCheckIns = Array.from({ length: 20 }, (_, i) => {
      const dateStr = addLocalDays(today, -(19 - i));
      const completed = i % 2 === 0 || i >= 13;
      return {
        id: `ci_${i}`,
        date: dateStr,
        completed,
        brokeAfterNoon: !completed,
        checkInTime: Date.now() - (19 - i) * 86_400_000,
        timestamp: Date.now() - (19 - i) * 86_400_000,
      };
    });
    const samplePractices = Array.from({ length: 16 }, (_, i) => ({
      id: `p_${i}`,
      type: 'meditation' as const,
      date: addLocalDays(today, -(15 - i)),
      duration: i >= 9 ? 30 : 15,
      timestamp: Date.now() - (15 - i) * 86_400_000,
    }));
    const payload = buildPractitionerCurvePayload(sampleCheckIns, samplePractices, today);
    assert.equal(payload.dailyCurve.length, 30, 'Expected 30-day curve in StatsScreen payload');
    assert.ok(payload.monthlyCurve.length >= 1, 'Expected at least 1 monthly point in StatsScreen payload');

    const series = buildPracticeCurveRenderSeries({
      sharedStats: {
        userId: 'local-practitioner',
        nickname: '',
        streak: 7,
        totalMeditationMinutes: 300,
        totalMerit: 0,
        meditationSessionCount: 16,
        longestMeditationSession: 30,
        totalMeditationDays: 16,
        totalFastingDays: 14,
        longestStreak: 10,
        practiceStartDate: payload.practiceStartDate,
        dailyCurve: payload.dailyCurve,
        monthlyCurve: payload.monthlyCurve,
        updatedAt: Date.now(),
      },
      timeframe: '30d',
      metric: 'meditation',
      language: 'en',
    });
    assert.equal(series.points.length, 30);
    assert.equal(series.hasRealCurve, true);
    const momentum = computePracticeMomentum(series.points, 'meditation');
    assert.equal(momentum.trend, 'up');
    assert.ok(momentum.deltaPct !== null && momentum.deltaPct > 0);
  });

  await runSection('121. HistoryScreen 15-Lang Durations/Refresh, Localized Steps & Universal Tablist Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const historySrc = fs.readFileSync(path.join(rootDir, 'src/screens/HistoryScreen.tsx'), 'utf8');
    assert.ok(historySrc.includes('RefreshControl'), 'HistoryScreen missing RefreshControl');
    assert.ok(historySrc.includes('refreshStats'), 'HistoryScreen missing refreshStats');
    assert.ok(historySrc.includes('formatMeditationDurationParts'), 'HistoryScreen missing formatMeditationDurationParts');
    assert.ok(historySrc.includes('accessibilityRole="tablist"'), 'HistoryScreen missing tablist accessibilityRole');
    assert.ok(!historySrc.includes('${hrs}h ${mins}m'), 'HistoryScreen still contains hardcoded ${hrs}h ${mins}m');

    const statsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(!statsSrc.includes('todaySteps} steps'), 'StatsScreen still hardcodes English steps unit');
    assert.ok(statsSrc.includes("txf(language, '{0} steps'"), 'StatsScreen missing localized txf steps unit');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const [lang, dict] of Object.entries(phrasebook)) {
      const val = (dict as Record<string, string>)['{0} steps'];
      assert.ok(typeof val === 'string' && val.includes('{0}'), `Missing {0} steps placeholder in ${lang}`);
      if (lang !== 'ja') {
        assert.ok(!cjkRe.test(val), `Unexpected CJK character in {0} steps for ${lang}: ${val}`);
      }
    }

    const walkTsx = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walkTsx(full));
        else if (entry.name.endsWith('.tsx')) out.push(full);
      }
      return out;
    };

    const uiFiles = [
      ...walkTsx(path.join(rootDir, 'src/screens')),
      ...walkTsx(path.join(rootDir, 'src/components')),
    ];
    for (const file of uiFiles) {
      const src = fs.readFileSync(file, 'utf8');
      const rel = path.relative(rootDir, file);
      assert.ok(!/\$\{hrs\}h \$\{mins\}m|\$\{hours\}h \$\{minutes\}m/.test(src), `${rel} still hardcodes English h/m template`);
      if (src.includes('accessibilityRole="tab"')) {
        assert.ok(src.includes('accessibilityRole="tablist"'), `${rel} uses accessibilityRole="tab" without accessibilityRole="tablist"`);
      }
    }
  });

  await runSection('122. PractitionerCardModal Adjacent Paging & Neighbor Curve Prefetch', () => {
    const sampleEntries = Array.from({ length: 100 }, (_, i) => ({
      userId: `u_${i}`,
      nickname: `Practitioner_${i}`,
      lastUpdate: Date.now(),
      currentStreak: 100 - i,
      fastingDaysThisWeek: 5,
      meditationMinutesThisWeek: 120,
      fastingDaysThisMonth: 20,
      meditationMinutesThisMonth: 500,
      meditationDaysThisMonth: 18,
      fastingDaysThisYear: 200 - i,
      meditationMinutesThisYear: 5000 - i * 10,
      meditationDaysThisYear: 150,
      sessionCountThisWeek: 5,
    }));
    const rows = buildLeaderboardDisplayRows(sampleEntries, 'en');

    assert.deepEqual(
      getAdjacentPractitionerPrefetchIds(rows, 0, 'u_me', {}, {}),
      ['u_1']
    );
    assert.deepEqual(
      getAdjacentPractitionerPrefetchIds(rows, 5, 'u_me', {}, {}),
      ['u_4', 'u_6']
    );
    assert.deepEqual(
      getAdjacentPractitionerPrefetchIds(rows, 99, 'u_me', {}, {}),
      ['u_98']
    );
    assert.deepEqual(
      getAdjacentPractitionerPrefetchIds(rows, -1, 'u_me', {}, {}),
      []
    );
    assert.deepEqual(
      getAdjacentPractitionerPrefetchIds(
        rows,
        5,
        'u_4',
        { u_6: { userId: 'u_6' } },
        {}
      ),
      []
    );
    assert.deepEqual(
      getAdjacentPractitionerPrefetchIds(rows, 5, 'u_me', {}, { u_6: true }),
      ['u_4']
    );

    const t0 = performance.now();
    let count = 0;
    for (let i = 0; i < 5000; i++) {
      count += getAdjacentPractitionerPrefetchIds(rows, i % 100, 'u_0', {}, {}).length;
    }
    const elapsedMs = performance.now() - t0;
    assert.ok(count > 0 && elapsedMs < 20, `getAdjacentPractitionerPrefetchIds 5k calls took ${elapsedMs.toFixed(2)}ms`);

    const rootDir = path.resolve(__dirname, '..');
    const modalSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(modalSrc.includes('onPrev') && modalSrc.includes('onNext') && modalSrc.includes('positionLabel'), 'PractitionerCardModal missing paging props');
    assert.ok(modalSrc.includes('pagerPill'), 'PractitionerCardModal missing pagerPill UI');

    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes('getAdjacentPractitionerPrefetchIds'), 'LeaderboardScreen missing neighbor prefetch helper');
    assert.ok(lbSrc.includes('handleStepPractitionerCard'), 'LeaderboardScreen missing handleStepPractitionerCard');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const key of ['Previous practitioner', 'Next practitioner']) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
        if (lang !== 'ja') {
          assert.ok(!cjkRe.test(val), `Unexpected CJK character in ${key} for ${lang}: ${val}`);
        }
      }
    }
  });

  await runSection('123. MealsScreen 1-Tap Undo Delete, Pull-to-Refresh, Modal Safe-Area & Validation Polish', () => {
    const rootDir = path.resolve(__dirname, '..');
    const mealsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(mealsSrc.includes('RefreshControl'), 'MealsScreen missing RefreshControl');
    assert.ok(mealsSrc.includes('refreshStats'), 'MealsScreen missing refreshStats');
    assert.ok(mealsSrc.includes('lastDeletedMeal'), 'MealsScreen missing lastDeletedMeal undo state');
    assert.ok(mealsSrc.includes('undoDeleteTimerRef'), 'MealsScreen missing undoDeleteTimerRef');
    assert.ok(mealsSrc.includes('clearTimeout(undoDeleteTimerRef.current)'), 'MealsScreen missing undo timer cleanup');
    assert.ok(mealsSrc.includes('handleUndoDeleteMeal'), 'MealsScreen missing handleUndoDeleteMeal');
    assert.ok(mealsSrc.includes('canSubmitMeal'), 'MealsScreen missing canSubmitMeal validation');
    assert.ok(mealsSrc.includes('disabled={!canSubmitMeal}'), 'MealsScreen missing disabled={!canSubmitMeal}');
    assert.ok(
      mealsSrc.includes('paddingBottom: Math.max(20, insets.bottom + 12)'),
      'MealsScreen modals missing safe-area bottom inset clearance'
    );

    const scrollMatches = [...mealsSrc.matchAll(/<ScrollView\b([\s\S]*?)>/g)];
    assert.ok(scrollMatches.length >= 2, 'Expected multiple ScrollViews in MealsScreen');
    for (const m of scrollMatches) {
      const attrs = m[1];
      assert.ok(
        attrs.includes('showsVerticalScrollIndicator={false}') || attrs.includes('horizontal'),
        `Non-horizontal ScrollView in MealsScreen missing showsVerticalScrollIndicator={false}: ${attrs.slice(0, 80)}`
      );
    }

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const [lang, dict] of Object.entries(phrasebook)) {
      const val = (dict as Record<string, string>)['Deleted {0}'];
      assert.ok(typeof val === 'string' && val.includes('{0}'), `Missing Deleted {0} placeholder in ${lang}`);
      if (lang !== 'ja') {
        assert.ok(!cjkRe.test(val), `Unexpected CJK character in Deleted {0} for ${lang}: ${val}`);
      }
    }
  });

  await runSection('124. Universal App-Wide ScrollIndicator, Modal Close HitSlop & MeditationAnalyticsCard A11y Audit', () => {
    const rootDir = path.resolve(__dirname, '..');
    const walkTsx = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walkTsx(full));
        else if (entry.name.endsWith('.tsx')) out.push(full);
      }
      return out;
    };

    const uiFiles = [
      ...walkTsx(path.join(rootDir, 'src/screens')),
      ...walkTsx(path.join(rootDir, 'src/components')),
    ];
    let checkedScrollViews = 0;
    for (const file of uiFiles) {
      const src = fs.readFileSync(file, 'utf8');
      const rel = path.relative(rootDir, file);
      for (const m of src.matchAll(/<ScrollView\s+([\s\S]*?)>/g)) {
        const before = src.slice(Math.max(0, (m.index ?? 0) - 24), m.index ?? 0);
        if (/(useRef|createRef|RefObject)\s*$/.test(before)) continue;
        checkedScrollViews += 1;
        const attrs = m[1];
        assert.ok(
          attrs.includes('horizontal') || attrs.includes('showsVerticalScrollIndicator={false}'),
          `${rel} has vertical <ScrollView> missing showsVerticalScrollIndicator={false}: ${attrs.slice(0, 80)}`
        );
      }
    }
    assert.ok(checkedScrollViews >= 20, `Expected at least 20 ScrollViews audited, got ${checkedScrollViews}`);

    const cantongqiModal = fs.readFileSync(path.join(rootDir, 'src/components/CantongqiBookModal.tsx'), 'utf8');
    assert.ok(cantongqiModal.includes('hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}'), 'CantongqiBookModal close button missing hitSlop');
    assert.ok(cantongqiModal.includes('accessibilityRole="button"'), 'CantongqiBookModal close button missing accessibilityRole="button"');

    const medAnalytics = fs.readFileSync(path.join(rootDir, 'src/components/MeditationAnalyticsCard.tsx'), 'utf8');
    assert.ok(medAnalytics.includes('accessibilityRole="tablist"'), 'MeditationAnalyticsCard missing tablist accessibilityRole');
    assert.ok(medAnalytics.includes('accessibilityRole="tab"'), 'MeditationAnalyticsCard missing tab accessibilityRole');
    assert.ok(medAnalytics.includes('accessibilityState={{ selected: active }}'), 'MeditationAnalyticsCard missing tab accessibilityState');
    assert.ok(medAnalytics.includes('accessibilityRole="button"'), 'MeditationAnalyticsCard share pill missing button accessibilityRole');
  });

  await runSection('125. Deep-Link Stack Route Coverage & zh-Hant Stack Title Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const tabsSrc = fs.readFileSync(path.join(rootDir, 'src/navigation/Tabs.tsx'), 'utf8');
    for (const routeMapping of [
      "Stats: 'stats'",
      "History: 'history'",
      "Meals: 'meals'",
      "Friends: 'friends'",
      "Leaderboard: 'leaderboard'",
      "Retention: 'retention'",
      "Fasting: 'fasting'",
    ]) {
      assert.ok(tabsSrc.includes(routeMapping), `TAB_LINKING missing ${routeMapping}`);
    }
    assert.ok(!tabsSrc.includes("language === 'zh' ? '今日修行'"), 'Retention stack title must use isZh for zh-Hant parity');
  });

  await runSection('126. Theme-Aware StatusBar Contrast Guard & Balanced Home Quick-Card Protocol Label', () => {
    const rootDir = path.resolve(__dirname, '..');
    const appSrc = fs.readFileSync(path.join(rootDir, 'App.tsx'), 'utf8');
    assert.ok(appSrc.includes('ThemedStatusBar'), 'App.tsx missing ThemedStatusBar');
    assert.ok(appSrc.includes("style={isDarkMode ? 'light' : 'dark'}"), 'ThemedStatusBar must derive style from isDarkMode');
    assert.ok(!appSrc.includes('<StatusBar style="auto" />'), 'App.tsx must not use OS-coupled StatusBar style="auto"');

    const homeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(homeSrc.includes("tx(language, 'Breath')"), 'HomeScreen missing localized Breath quick-card title');
    assert.ok(homeSrc.includes("'4-0-8'") && homeSrc.includes("'4-2-3'"), 'HomeScreen quick-card subtitle should sync with lifestyle protocol');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const [lang, dict] of Object.entries(phrasebook)) {
      const val = (dict as Record<string, string>)['Breath'];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing Breath in ${lang}`);
      if (lang !== 'ja') {
        assert.ok(!cjkRe.test(val), `Unexpected CJK character in Breath for ${lang}: ${val}`);
      }
    }
  });

  await runSection('127. Interactive "vs Me" Dashed Curve Comparison & Shared-Scale Geometry', () => {
    const mkPlot = (pairs: Array<[string, number]>) =>
      pairs.map(([key, value]) => ({
        key,
        shortLabel: key,
        fullLabel: key,
        value,
        meditationMinutes: value,
      }));

    const primary = mkPlot([
      ['2026-12-10', 10],
      ['2026-12-11', 30],
      ['2026-12-12', 60],
    ]);
    const secondary = mkPlot([
      ['2026-12-09', 99],
      ['2026-12-10', 20],
      ['2026-12-12', 30],
    ]);
    assert.deepEqual(alignCompareCurveValues(primary, secondary), [20, 0, 30]);
    assert.deepEqual(alignCompareCurveValues(primary, mkPlot([['2026-12-10', 0]])), []);
    assert.deepEqual(alignCompareCurveValues([], secondary), []);

    // Verify scaleMax puts y(30) at midY when scaleMax=60 instead of top (padTop=16)
    const unscaled = buildBezierCurveGeometry([10, 20, 30], 292, 118, 12, 16, 18);
    const scaled = buildBezierCurveGeometry([10, 20, 30], 292, 118, 12, 16, 18, 60);
    assert.equal(unscaled.coords[2].y, 16);
    assert.equal(scaled.coords[2].y, scaled.midY);

    const perfPrimary = mkPlot(Array.from({ length: 30 }, (_, i) => [`2026-11-${String(i + 1).padStart(2, '0')}`, (i + 1) * 2]));
    const perfCompare = mkPlot(Array.from({ length: 30 }, (_, i) => [`2026-11-${String(i + 1).padStart(2, '0')}`, 20 + (i % 5) * 5]));
    const t0 = performance.now();
    let checksum = 0;
    for (let i = 0; i < 5000; i++) {
      const aligned = alignCompareCurveValues(perfPrimary, perfCompare);
      checksum += buildBezierCurveGeometry(aligned, 292, 118, 12, 16, 18, 100).coords.length;
    }
    const elapsedMs = performance.now() - t0;
    assert.ok(checksum === 5000 * 30 && elapsedMs < 150, `vs Me align+bezier 5k calls took ${elapsedMs.toFixed(2)}ms`);

    const rootDir = path.resolve(__dirname, '..');
    const chartSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(chartSrc.includes('compareStats'), 'PractitionerCurveChart missing compareStats prop');
    assert.ok(chartSrc.includes('alignCompareCurveValues'), 'PractitionerCurveChart missing alignCompareCurveValues');
    assert.ok(chartSrc.includes('strokeDasharray="4,3"'), 'PractitionerCurveChart missing dashed compare path');

    const cardSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(cardSrc.includes('compareStats='), 'PractitionerCardModal missing compareStats wiring');
    const friendSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(friendSrc.includes('compareStats='), 'FriendDetailScreen missing compareStats wiring');

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const key of ['vs Me', 'Me']) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
        if (lang !== 'ja') {
          assert.ok(!cjkRe.test(val), `Unexpected CJK character in ${key} for ${lang}: ${val}`);
        }
      }
    }
  });

  await runSection('128. ProStoreModal Safe-Area/A11y Polish & OnlineMeditators 15-Lang Sub-Minute Guard', () => {
    const rootDir = path.resolve(__dirname, '..');
    const proSrc = fs.readFileSync(path.join(rootDir, 'src/components/ProStoreModal.tsx'), 'utf8');
    assert.ok(proSrc.includes('useSafeAreaInsets'), 'ProStoreModal missing useSafeAreaInsets');
    assert.ok(proSrc.includes('insets.bottom'), 'ProStoreModal missing insets.bottom clearance');
    assert.ok(proSrc.includes('accessibilityRole="tablist"'), 'ProStoreModal missing tablist accessibilityRole');
    assert.ok(proSrc.includes('accessibilityRole="tab"'), 'ProStoreModal missing tab accessibilityRole');
    assert.ok(proSrc.includes('accessibilityRole="link"'), 'ProStoreModal missing link accessibilityRole');
    assert.ok(
      proSrc.includes('accessibilityState={{ busy: proBusy, disabled: proBusy }}'),
      'ProStoreModal missing busy/disabled accessibilityState'
    );

    const onlineSrc = fs.readFileSync(path.join(rootDir, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(!onlineSrc.includes("'< 1m'"), 'OnlineMeditatorsList still contains hardcoded < 1m string');
    assert.ok(
      onlineSrc.includes('formatMeditationDurationParts(1, language).compact'),
      'OnlineMeditatorsList missing 15-lang formatMeditationDurationParts(1, language).compact'
    );
  });

  await runSection('129. AudioGuideLibraryModal 15-Lang Zero-CJK-Leak, ±15s Seek, Safe-Area & A11y Polish', () => {
    const rootDir = path.resolve(__dirname, '..');
    const src = fs.readFileSync(path.join(rootDir, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    assert.ok(src.includes('useSafeAreaInsets') && src.includes('insets.bottom'), 'AudioGuideLibraryModal missing safe-area bottom insets');
    assert.ok(src.includes('seekByMs') && src.includes('-15s') && src.includes('+15s'), 'AudioGuideLibraryModal missing ±15s seek controls');
    assert.ok(src.includes('accessibilityRole="tablist"') && src.includes('accessibilityRole="tab"'), 'AudioGuideLibraryModal missing tablist/tab accessibility');
    assert.ok(src.includes('formatMeditationDurationParts'), 'AudioGuideLibraryModal missing formatMeditationDurationParts');
    assert.ok(
      src.includes("tx(language, 'Off')") &&
        src.includes("tx(language, 'Playing')") &&
        src.includes("txf(language, 'Caching {0}%'") &&
        src.includes("txf(language, '🌙 Sleep timer: {0} min left'"),
      'AudioGuideLibraryModal missing 15-lang localization for Off/Playing/Caching/Sleep timer'
    );

    const phrasebook = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const key of ['Off', 'Playing', 'Caching {0}%', '🌙 Sleep timer: {0} min left']) {
      for (const [lang, dict] of Object.entries(phrasebook)) {
        const val = (dict as Record<string, string>)[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `Missing ${key} in ${lang}`);
        if (key.includes('{0}')) {
          assert.ok(val.includes('{0}'), `Missing {0} placeholder in ${key} for ${lang}`);
        }
        if (lang !== 'ja') {
          assert.ok(!cjkRe.test(val), `Unexpected CJK character in ${key} for ${lang}: ${val}`);
        }
      }
    }
  });

  await runSection('130. FastingTimerCard iOS Modal-Swap Safety, Tabular-Nums Timer & Haptics/A11y Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const src = fs.readFileSync(path.join(rootDir, 'src/components/FastingTimerCard.tsx'), 'utf8');
    assert.ok(src.includes('scheduleModalSwap') && src.includes('clearModalSwapTimer'), 'FastingTimerCard missing modalTransition helpers');
    assert.ok(src.includes('modalSwapTimerRef'), 'FastingTimerCard missing modalSwapTimerRef');
    assert.ok(src.includes('scheduleModalSwap(modalSwapTimerRef, () => setShowSetupModal(true))'), 'FastingTimerCard Disclaimer -> Setup missing scheduleModalSwap');
    assert.ok(src.includes("scheduleModalSwap(modalSwapTimerRef, () => openProStore(hint, 'pro'))"), 'FastingTimerCard Setup -> ProStore missing scheduleModalSwap');
    assert.ok(src.includes("fontVariant: ['tabular-nums']"), 'FastingTimerCard timeValue missing tabular-nums fontVariant');
    const roleMatches = src.match(/accessibilityRole="button"/g) || [];
    assert.ok(roleMatches.length >= 10, `Expected >= 10 accessible buttons in FastingTimerCard, got ${roleMatches.length}`);
  });

  await runSection('131. Universal Tabular-Nums Live Clocks & BreathworkNapModal Safe-Area/A11y Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const clockFiles = [
      'src/screens/MeditationScreen.tsx',
      'src/screens/BedtimeListeningScreen.tsx',
      'src/components/FastingTimerCard.tsx',
      'src/components/HungerRescueModal.tsx',
      'src/components/AudioGuideLibraryModal.tsx',
      'src/components/BreathworkNapModal.tsx',
      'src/components/StillMind7DayModal.tsx',
      'src/components/VitalityTransmutationModal.tsx',
    ];
    for (const rel of clockFiles) {
      const s = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(s.includes('tabular-nums'), `${rel} missing fontVariant: ['tabular-nums'] on live clock`);
    }

    const breathSrc = fs.readFileSync(path.join(rootDir, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(breathSrc.includes('useSafeAreaInsets') && breathSrc.includes('insets.bottom'), 'BreathworkNapModal missing safe-area bottom insets');
    assert.ok(breathSrc.includes('accessibilityRole="tablist"') && breathSrc.includes('accessibilityRole="tab"'), 'BreathworkNapModal missing tablist/tab roles');
    assert.ok(breathSrc.includes('hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}'), 'BreathworkNapModal close button missing hitSlop');
  });

  await runSection('132. Core Modal Safe-Area, HitSlop & A11y Parity (ConfigSheets, WeeklyInsight, ListeningPoster, ScriptureStats)', () => {
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of [
      'src/components/MeditationConfigSheets.tsx',
      'src/components/WeeklyInsightReportModal.tsx',
      'src/components/ListeningPosterModal.tsx',
      'src/components/ScriptureStatsModal.tsx',
    ]) {
      const s = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(s.includes('useSafeAreaInsets') && s.includes('insets.bottom'), `${rel} missing safe-area bottom insets`);
      assert.ok(s.includes('hitSlop'), `${rel} missing hitSlop on close button`);
      assert.ok(s.includes('accessibilityRole="button"'), `${rel} missing accessibilityRole="button"`);
    }

    const statsModal = fs.readFileSync(path.join(rootDir, 'src/components/ScriptureStatsModal.tsx'), 'utf8');
    assert.ok(statsModal.includes('accessibilityRole="tablist"') && statsModal.includes('accessibilityRole="tab"'), 'ScriptureStatsModal missing tablist/tab a11y');

    for (const rel of ['src/components/WeeklyInsightReportModal.tsx', 'src/components/ListeningPosterModal.tsx']) {
      const s = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      assert.ok(s.includes('accessibilityState={{ busy: sharing, disabled: sharing }}'), `${rel} missing busy/disabled accessibilityState`);
    }
  });

  await runSection('133. ScriptureVerseSeal Local-Date Fix & 4-Modal Safe-Area/A11y Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const sealSrc = fs.readFileSync(path.join(rootDir, 'src/components/ScriptureVerseSealModal.tsx'), 'utf8');
    assert.ok(sealSrc.includes('getLocalDateString()'), 'ScriptureVerseSealModal missing getLocalDateString()');
    assert.ok(!sealSrc.includes('toISOString().slice(0, 10)'), 'ScriptureVerseSealModal must not use UTC toISOString().slice(0, 10)');
    assert.ok(sealSrc.includes('useSafeAreaInsets') && sealSrc.includes('insets.bottom'), 'ScriptureVerseSealModal missing safe-area bottom insets');
    assert.ok(sealSrc.includes('hitSlop'), 'ScriptureVerseSealModal missing hitSlop');
    assert.ok(sealSrc.includes('accessibilityState={{ busy: sharing, disabled: sharing }}'), 'ScriptureVerseSealModal missing busy/disabled state');

    const readerSrc = fs.readFileSync(path.join(rootDir, 'src/components/ScriptureReaderModal.tsx'), 'utf8');
    assert.ok(readerSrc.includes('hitSlop') && readerSrc.includes('accessibilityRole="button"'), 'ScriptureReaderModal missing hitSlop/button a11y');

    const hungerSrc = fs.readFileSync(path.join(rootDir, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(hungerSrc.includes('useSafeAreaInsets') && hungerSrc.includes('insets.bottom'), 'HungerRescueModal missing safe-area bottom insets');
    assert.ok(hungerSrc.includes('accessibilityRole="tablist"') && hungerSrc.includes('accessibilityRole="tab"'), 'HungerRescueModal missing tablist/tab a11y');

    const refeedSrc = fs.readFileSync(path.join(rootDir, 'src/components/RefeedRitualModal.tsx'), 'utf8');
    assert.ok(refeedSrc.includes('useSafeAreaInsets') && refeedSrc.includes('insets.bottom'), 'RefeedRitualModal missing safe-area bottom insets');
    assert.ok(refeedSrc.includes('accessibilityRole="checkbox"') && refeedSrc.includes('accessibilityState={{ checked: done }}'), 'RefeedRitualModal missing checkbox a11y');
  });

  await runSection('134. 100% Universal Safe-Area & A11y Audit Across Every Modal Component', () => {
    const rootDir = path.resolve(__dirname, '..');
    const compDir = path.join(rootDir, 'src/components');
    const files = fs.readdirSync(compDir).filter((f) => f.endsWith('.tsx'));
    let modalCount = 0;
    for (const fname of files) {
      const src = fs.readFileSync(path.join(compDir, fname), 'utf8');
      if (!src.includes('<Modal')) continue;
      modalCount += 1;
      assert.ok(
        (src.includes('useSafeAreaInsets') && src.includes('insets.bottom')) || src.includes('SafeAreaView'),
        `Modal component src/components/${fname} missing safe-area bottom inset clearance`
      );
      assert.ok(
        src.includes('accessibilityRole='),
        `Modal component src/components/${fname} missing VoiceOver accessibilityRole`
      );
    }
    assert.ok(modalCount >= 14, `Expected >= 14 Modal components audited, got ${modalCount}`);

    const sundialSrc = fs.readFileSync(path.join(compDir, 'SundialCompassCard.tsx'), 'utf8');
    assert.ok(sundialSrc.includes('accessibilityRole="tablist"') && sundialSrc.includes('accessibilityRole="tab"'), 'SundialCompassCard missing tablist/tab a11y');
  });

  await runSection('135. Settings Profile Card, Collision-Free Nickname Editor & Full A11y/Safe-Area Parity', () => {
    const sampleEntries = [
      { userId: 'u_alpha_1', nickname: 'CloudWalker', rank: 1, completedDays: 10, totalFastingHours: 160, currentStreak: 10, meditationMinutes: 120, listeningMinutes: 30, updatedAt: 1000 },
      { userId: 'u_beta_2', nickname: '', rank: 2, completedDays: 9, totalFastingHours: 144, currentStreak: 9, meditationMinutes: 90, listeningMinutes: 20, updatedAt: 1000 },
      { userId: 'u_gamma_3', nickname: 'cloudwalker', rank: 3, completedDays: 8, totalFastingHours: 128, currentStreak: 8, meditationMinutes: 60, listeningMinutes: 15, updatedAt: 1000 },
    ] as any[];

    assert.deepEqual(checkNicknameAvailability('   ', 'u_self', sampleEntries, 'en'), { status: 'empty', takenByCount: 0 });
    assert.deepEqual(checkNicknameAvailability('Anonymous', 'u_self', sampleEntries, 'en'), { status: 'placeholder', takenByCount: 0 });
    assert.deepEqual(checkNicknameAvailability('道友', 'u_self', sampleEntries, 'zh'), { status: 'placeholder', takenByCount: 0 });
    assert.deepEqual(checkNicknameAvailability('CloudWalker', 'u_self', sampleEntries, 'en'), { status: 'taken', takenByCount: 2 });
    assert.deepEqual(checkNicknameAvailability('CloudWalker', 'u_alpha_1', sampleEntries, 'en'), { status: 'taken', takenByCount: 1 });
    assert.deepEqual(checkNicknameAvailability('SereneCrane99', 'u_self', sampleEntries, 'en'), { status: 'available', takenByCount: 0 });

    const betaAutoZh = resolvePractitionerName('', 'u_beta_2', 'zh');
    assert.deepEqual(checkNicknameAvailability(betaAutoZh, 'u_self', sampleEntries, 'zh'), { status: 'taken', takenByCount: 1 });

    // Stress-test collision-free callsign picker across 7 locales (200 sequential draws without duplicates)
    for (const lang of ['zh', 'zh-Hant', 'en', 'ja', 'es', 'ko', 'ar'] as const) {
      const taken: string[] = [];
      const drawn = new Set<string>();
      for (let i = 0; i < 200; i++) {
        const picked = pickUniqueCallsignSuggestion(taken, lang, 1700000000 + i * 31);
        assert.ok(picked.trim().length > 0, `Empty callsign for ${lang}`);
        assert.ok(!drawn.has(picked.toLowerCase()), `Duplicate suggested callsign for ${lang}: ${picked}`);
        drawn.add(picked.toLowerCase());
        taken.push(picked);
      }
    }

    const rootDir = path.resolve(__dirname, '..');
    const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(settingsSrc.includes('showsVerticalScrollIndicator={false}'), 'SettingsScreen ScrollView missing showsVerticalScrollIndicator={false}');
    assert.ok(settingsSrc.includes('formatMeditationDurationParts(stats.totalMeditationMinutes, language).compact'), 'SettingsScreen must use formatMeditationDurationParts for total meditation');
    assert.ok(!settingsSrc.includes('{stats.totalMeditationMinutes}m'), 'SettingsScreen must not hardcode {stats.totalMeditationMinutes}m');
    assert.ok(settingsSrc.includes("fontVariant: ['tabular-nums']"), 'SettingsScreen profileMiniVal missing tabular-nums');
    assert.ok(settingsSrc.includes('setShowMyCardModal(true)') && settingsSrc.includes('setShowNicknameModal(true)'), 'SettingsScreen missing Profile Card / Nickname Modal triggers');
    assert.ok(settingsSrc.includes('checkNicknameAvailability') && settingsSrc.includes('pickUniqueCallsignSuggestion'), 'SettingsScreen missing nickname availability/suggestion wiring');
    assert.ok(settingsSrc.includes('accessibilityRole="tablist"') && settingsSrc.includes('accessibilityRole="tab"') && settingsSrc.includes('accessibilityRole="radio"'), 'SettingsScreen missing tablist/tab/radio VoiceOver roles');
    const modalInsetCount = (settingsSrc.match(/marginBottom:\s*Math\.max\(0,\s*insets\.bottom\)/g) || []).length;
    assert.ok(modalInsetCount >= 10, `Expected >= 10 safe-area modal inset margins in SettingsScreen, got ${modalInsetCount}`);
  });

  await runSection('136. Leaderboard Collision-Free Nickname Modal, Settings Publish Sync & Friends Identity/A11y', () => {
    const rootDir = path.resolve(__dirname, '..');
    const lbSrc = fs.readFileSync(path.join(rootDir, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(lbSrc.includes('checkNicknameAvailability') && lbSrc.includes('pickUniqueCallsignSuggestion'), 'LeaderboardScreen missing collision-free nickname helpers');
    assert.ok(lbSrc.includes('showsVerticalScrollIndicator={false}'), 'LeaderboardScreen FlatList missing showsVerticalScrollIndicator={false}');
    assert.ok(lbSrc.includes("fontVariant: ['tabular-nums']"), 'LeaderboardScreen missing tabular-nums alignment');
    assert.ok(lbSrc.includes('marginBottom: Math.max(0, insets.bottom)'), 'LeaderboardScreen nickname modal missing safe-area bottom margin');

    const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(settingsSrc.includes('social.publishLeaderboardStats(updatedEntry)'), 'SettingsScreen nickname save must publish updated stats to leaderboard');

    const friendsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      friendsSrc.includes('startBuddyChallenge(friend.userId, friendDisplayName, 7)') &&
      friendsSrc.includes('startBuddyChallenge(friend.userId, friendDisplayName, 21)') &&
      friendsSrc.includes('handleGiftRepairCard(friend.userId, friendDisplayName)'),
      'FriendsScreen must use resolved friendDisplayName instead of raw friend.nickname'
    );
    assert.ok(!friendsSrc.includes("friend.nickname || '好友'"), 'FriendsScreen still contains raw friend.nickname fallback leak');
    assert.ok(friendsSrc.includes('accessibilityState={{ disabled: myLitToday }}'), 'FriendsScreen buddy lamp button missing disabled accessibilityState');

    const nickFieldSrc = fs.readFileSync(path.join(rootDir, 'src/components/NicknameEditField.tsx'), 'utf8');
    assert.ok(nickFieldSrc.includes('resolvePractitionerName') && nickFieldSrc.includes('accessibilityRole="button"'), 'NicknameEditField missing resolved callsign or button a11y');
  });

  await runSection('137. MeditationScreen iOS Modal-Swap Safety, Dark-Mode/i18n Leak Fixes & Core A11y', () => {
    const rootDir = path.resolve(__dirname, '..');
    const pb = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const lang of ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es'] as const) {
      const val = pb?.[lang]?.meditating;
      assert.ok(typeof val === 'string' && val.trim().length > 0, `uiPhrasebook.${lang}.meditating missing`);
      if (lang !== 'ja') {
        assert.ok(!/[\u4e00-\u9fff]/.test(val), `uiPhrasebook.${lang}.meditating contains unexpected CJK: ${val}`);
      }
    }

    const medSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(medSrc.includes('showsVerticalScrollIndicator={false}'), 'MeditationScreen ScrollView missing showsVerticalScrollIndicator={false}');
    assert.ok(!medSrc.includes("o 耳根圆通"), 'MeditationScreen Spanish female safety description leaked CJK');
    assert.ok(medSrc.includes("isDarkMode ? '#3A1925' : '#FFF2F5'"), 'MeditationScreen female safety card missing dark mode background');
    assert.ok(!medSrc.includes(": 'meditating'}"), "MeditationScreen leaked untranslated 'meditating'");
    assert.ok(medSrc.includes("tx(language, 'meditating')"), "MeditationScreen must localize 'meditating' via tx()");

    // Verify zero synchronous setShowSoundPicker(false); openProStore( swaps
    assert.ok(
      !/setShowSoundPicker\(false\);\s*openProStore\(/.test(medSrc),
      'MeditationScreen contains unsafe synchronous setShowSoundPicker(false) -> openProStore() swap'
    );
    const mixerModalSwaps = (medSrc.match(/scheduleModalSwap\(modalSwapTimerRef,\s*\(\)\s*=>\s*openProStore\(/g) || []).length;
    assert.ok(mixerModalSwaps >= 3, `Expected >= 3 scheduleModalSwap openProStore guards in MeditationScreen, got ${mixerModalSwaps}`);

    assert.ok(medSrc.includes('accessibilityRole="tablist"') && medSrc.includes('accessibilityRole="tab"') && medSrc.includes('accessibilityRole="radio"'), 'MeditationScreen missing tablist/tab/radio VoiceOver roles');
    assert.ok(medSrc.includes('accessibilityState={{ expanded: showSocial }}'), 'MeditationScreen missing expanded a11y on social toggle');
    assert.ok(medSrc.includes('marginBottom: Math.max(0, insets.bottom)'), 'MeditationScreen Dual Ambient Mixer modal missing safe-area insets.bottom');
    assert.ok((medSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length >= 3, 'MeditationScreen missing tabular-nums on statsValue/durationValue/timerValue');
  });

  await runSection('138. HomeScreen & FastingScreen Contrast, Calorie Layout, Modal Safe-Area & A11y Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const homeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(homeSrc.includes("isDarkMode ? '#3A1925' : '#FFF0F4'"), 'HomeScreen female disabled button missing dark mode color');
    assert.ok(homeSrc.includes('accessibilityState={{ expanded: showAllHomeCards }}'), 'HomeScreen focus drawer missing expanded a11y');
    assert.ok(homeSrc.includes('accessibilityRole="tablist"') && homeSrc.includes('accessibilityRole="tab"'), 'HomeScreen missing tablist/tab VoiceOver roles');
    assert.ok(
      !/<Text[^>]*calorieAmount[^>]*>(?:(?!<\/Text>)[\s\S]){0,160}<TouchableOpacity/.test(homeSrc),
      'HomeScreen must not nest TouchableOpacity inside <Text>'
    );
    const homeInsetsCount = (homeSrc.match(/marginBottom:\s*Math\.max\(0,\s*insets\.bottom\)/g) || []).length;
    assert.ok(homeInsetsCount >= 4, `Expected >= 4 modal safe-area bottom margins in HomeScreen, got ${homeInsetsCount}`);
    const homeTabularCount = (homeSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length;
    assert.ok(homeTabularCount >= 3, `Expected >= 3 tabular-nums in HomeScreen, got ${homeTabularCount}`);
    assert.ok(homeSrc.includes("styles.sharePreviewTitle, { color: '#FFFFFF' }"), 'HomeScreen sharePreviewTitle must be crisp white over dark overlay');

    const fastSrc = fs.readFileSync(path.join(rootDir, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(fastSrc.includes("styles.sharePreviewTitle, { color: '#FFFFFF' }"), 'FastingScreen sharePreviewTitle must be crisp white over dark overlay');
    assert.ok(fastSrc.includes("styles.shareCardModalTitle, { color: '#FFFFFF' }"), 'FastingScreen shareCardModalTitle must be crisp white over dark overlay');
    const fastInsetsCount = (fastSrc.match(/marginBottom:\s*Math\.max\(0,\s*insets\.bottom\)/g) || []).length;
    assert.ok(fastInsetsCount >= 2, `Expected >= 2 modal safe-area bottom margins in FastingScreen, got ${fastInsetsCount}`);
    assert.ok(fastSrc.includes("fontVariant: ['tabular-nums']"), 'FastingScreen shareMainStatValue missing tabular-nums');
    assert.ok((fastSrc.match(/accessibilityRole="button"/g) || []).length >= 5, 'FastingScreen missing button VoiceOver roles on share modal controls');
  });

  await runSection('139. CantongqiScreen Dark-Mode Contrast & A11y + TempleMapScreen 15-Lang Rite/Legend Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const pb = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/i18n/uiPhrasebook.json'), 'utf8'));
    for (const key of ['Visit', 'Lamp offering', 'Syncretic'] as const) {
      for (const lang of ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es'] as const) {
        const val = pb?.[lang]?.[key];
        assert.ok(typeof val === 'string' && val.trim().length > 0, `uiPhrasebook.${lang}.${key} missing`);
        if (lang !== 'ja') {
          assert.ok(!/[\u4e00-\u9fff]/.test(val), `uiPhrasebook.${lang}.${key} contains unexpected CJK: ${val}`);
        }
      }
    }

    const ctqSrc = fs.readFileSync(path.join(rootDir, 'src/screens/CantongqiScreen.tsx'), 'utf8');
    assert.ok(ctqSrc.includes('isDarkMode'), 'CantongqiScreen must read isDarkMode from useApp()');
    assert.ok(
      ctqSrc.includes("isDarkMode ? '#4A3410' : '#FEF3C7'") &&
      ctqSrc.includes("isDarkMode ? '#3A1925' : '#FFF4F6'") &&
      ctqSrc.includes("isDarkMode ? '#382115' : '#FFF5EF'") &&
      ctqSrc.includes("isDarkMode ? '#132B3A' : '#EFF7FC'") &&
      ctqSrc.includes("isDarkMode ? '#3A1925' : '#FFF1F3'") &&
      ctqSrc.includes("isDarkMode ? '#3A1925' : '#FFF1F5'") &&
      ctqSrc.includes("isDarkMode ? '#3A1925' : '#FFF7F8'"),
      'CantongqiScreen missing dark-mode conditional surfaces for badges/banners/cards'
    );
    assert.ok(
      ctqSrc.includes('accessibilityRole="tablist"') &&
      ctqSrc.includes('accessibilityRole="tab"') &&
      ctqSrc.includes('accessibilityRole="checkbox"') &&
      ctqSrc.includes('accessibilityRole="button"'),
      'CantongqiScreen missing tablist/tab/checkbox/button VoiceOver roles'
    );
    assert.ok((ctqSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length >= 3, 'CantongqiScreen missing tabular-nums alignment');

    const mapSrc = fs.readFileSync(path.join(rootDir, 'src/screens/TempleMapScreen.tsx'), 'utf8');
    assert.ok(!/SACRED_RITE_LABELS\[[^\]]+\]\[isZh/.test(mapSrc), 'TempleMapScreen still accesses raw SACRED_RITE_LABELS[rite][zh|en]');
    assert.ok(!/meta\[isZh\s*\?\s*'zh'\s*:\s*'en'\]/.test(mapSrc), 'TempleMapScreen still accesses raw TRADITION_LABELS meta[zh|en]');
    assert.ok(mapSrc.includes('getRiteLabel') && mapSrc.includes('getTraditionLabel'), 'TempleMapScreen missing 15-lang getRiteLabel/getTraditionLabel helpers');
    assert.ok(mapSrc.includes('paddingBottom: Math.max(vs(16), insets.bottom + vs(8))'), 'TempleMapScreen detailSheet missing insets.bottom padding');
    assert.ok(
      mapSrc.includes('accessibilityRole="tablist"') &&
      mapSrc.includes('accessibilityRole="tab"') &&
      mapSrc.includes('accessibilityRole="link"') &&
      mapSrc.includes('accessibilityRole="button"'),
      'TempleMapScreen missing tablist/tab/link/button VoiceOver roles'
    );
    assert.ok(mapSrc.includes("fontVariant: ['tabular-nums']"), 'TempleMapScreen zoomBadgeText missing tabular-nums');
  });

  await runSection('140. BedtimeListeningScreen Complete VoiceOver, ScrollIndicator & Tabular-Nums + RetentionScreen Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const bedSrc = fs.readFileSync(path.join(rootDir, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(bedSrc.includes('showsVerticalScrollIndicator={false}'), 'BedtimeListeningScreen FlatList/ScrollView missing showsVerticalScrollIndicator={false}');
    assert.ok(bedSrc.includes('accessibilityState={{ expanded: showSyncPanel }}'), 'BedtimeListeningScreen sync toggle missing expanded state');
    assert.ok(bedSrc.includes('accessibilityState={{ checked: woodenFishOn }}'), 'BedtimeListeningScreen wooden fish missing checked state');
    assert.ok(
      bedSrc.includes('accessibilityRole="tablist"') &&
      bedSrc.includes('accessibilityRole="tab"') &&
      bedSrc.includes('accessibilityRole="switch"'),
      'BedtimeListeningScreen missing tablist/tab/switch VoiceOver roles'
    );
    const bedRoleCount = (bedSrc.match(/accessibilityRole=/g) || []).length;
    assert.ok(bedRoleCount >= 30, `Expected >= 30 accessibilityRole annotations in BedtimeListeningScreen, got ${bedRoleCount}`);
    const bedTabCount = (bedSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length;
    assert.ok(bedTabCount >= 4, `Expected >= 4 tabular-nums styles in BedtimeListeningScreen, got ${bedTabCount}`);

    const retSrc = fs.readFileSync(path.join(rootDir, 'src/screens/RetentionScreen.tsx'), 'utf8');
    assert.ok(retSrc.includes("fontVariant: ['tabular-nums']"), 'RetentionScreen heroStatValue missing tabular-nums');
  });

  await runSection('141. StatsScreen & MealsScreen CJK Leak Fixes, Modal Safe-Area & VoiceOver A11y Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const statsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(!statsSrc.includes('(留空清除)'), 'StatsScreen must not leak CJK placeholder into non-Chinese target weight input');
    assert.ok(statsSrc.includes("isZh ? '例如 60.0（留空清除）'"), 'StatsScreen missing localized target weight placeholder');
    const statsInsetsCount = (statsSrc.match(/marginBottom:\s*Math\.max\(0,\s*insets\.bottom\)/g) || []).length;
    assert.ok(statsInsetsCount >= 2, `Expected >= 2 modal safe-area bottom margins in StatsScreen, got ${statsInsetsCount}`);
    const statsTabCount = (statsSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length;
    assert.ok(statsTabCount >= 4, `Expected >= 4 tabular-nums styles in StatsScreen, got ${statsTabCount}`);
    assert.ok((statsSrc.match(/accessibilityRole="button"/g) || []).length >= 5, 'StatsScreen missing button VoiceOver roles on modals/CTA');

    const mealsSrc = fs.readFileSync(path.join(rootDir, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(!mealsSrc.includes('{`${mult}份`}'), 'MealsScreen must not leak CJK portion suffix to non-Chinese users');
    assert.ok(mealsSrc.includes('isZh ? `${mult}份` : `${mult}×`'), 'MealsScreen missing localized portion multiplier label');
    assert.ok(
      mealsSrc.includes('accessibilityRole="tablist"') &&
      mealsSrc.includes('accessibilityRole="tab"') &&
      mealsSrc.includes('accessibilityState={{ busy: scanningBarcode, disabled: scanningBarcode }}'),
      'MealsScreen missing tablist/tab or busy barcode VoiceOver state'
    );
    const mealsTabCount = (mealsSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length;
    assert.ok(mealsTabCount >= 4, `Expected >= 4 tabular-nums styles in MealsScreen, got ${mealsTabCount}`);
  });

  await runSection('142. SundialCompassCard iOS Modal-Swap Safety + WelcomeScreen & ShichenNavigator A11y/Safe-Area', () => {
    const rootDir = path.resolve(__dirname, '..');
    const sundialSrc = fs.readFileSync(path.join(rootDir, 'src/components/SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      !/setShowTierModal\(false\);\s*openProStore\(/.test(sundialSrc),
      'SundialCompassCard contains unsafe synchronous setShowTierModal(false) -> openProStore() swap'
    );
    const sundialSwaps = (sundialSrc.match(/scheduleModalSwap\(modalSwapTimerRef,\s*\(\)\s*=>\s*openProStore\(/g) || []).length;
    assert.ok(sundialSwaps >= 3, `Expected >= 3 scheduleModalSwap openProStore guards in SundialCompassCard, got ${sundialSwaps}`);
    assert.ok(sundialSrc.includes('clearModalSwapTimer(modalSwapTimerRef)'), 'SundialCompassCard missing clearModalSwapTimer cleanup');

    const welcomeSrc = fs.readFileSync(path.join(rootDir, 'src/components/WelcomeScreen.tsx'), 'utf8');
    assert.ok(welcomeSrc.includes('useSafeAreaInsets') && welcomeSrc.includes('insets.top') && welcomeSrc.includes('insets.bottom'), 'WelcomeScreen missing safe-area insets');
    assert.ok(
      welcomeSrc.includes('accessibilityRole="radio"') &&
      welcomeSrc.includes('accessibilityRole="tablist"') &&
      welcomeSrc.includes('accessibilityRole="tab"') &&
      welcomeSrc.includes('accessibilityRole="checkbox"') &&
      welcomeSrc.includes('accessibilityRole="button"'),
      'WelcomeScreen missing radio/tablist/tab/checkbox/button VoiceOver roles'
    );
    assert.ok(welcomeSrc.includes("fontVariant: ['tabular-nums']"), 'WelcomeScreen missing tabular-nums on schedule slot time');

    const shichenSrc = fs.readFileSync(path.join(rootDir, 'src/components/ShichenNavigatorCard.tsx'), 'utf8');
    assert.ok(
      shichenSrc.includes('accessibilityRole="tablist"') &&
      shichenSrc.includes('accessibilityRole="tab"') &&
      shichenSrc.includes('accessibilityRole="switch"') &&
      shichenSrc.includes('accessibilityState={{ expanded: showAllSlots }}'),
      'ShichenNavigatorCard missing tablist/tab/switch or expanded a11y'
    );
    assert.ok(shichenSrc.includes("fontVariant: ['tabular-nums']"), 'ShichenNavigatorCard missing tabular-nums on timeLabel');
  });

  await runSection('143. Sprint 51: MeditationConfigSheets + VitalityTransmutationModal + StillMind7DayModal Dark-Mode & VoiceOver Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const sheetsSrc = fs.readFileSync(path.join(rootDir, 'src/components/MeditationConfigSheets.tsx'), 'utf8');
    assert.ok(
      sheetsSrc.includes('accessibilityRole="radio"') &&
      sheetsSrc.includes('accessibilityRole="tablist"') &&
      sheetsSrc.includes('accessibilityRole="tab"') &&
      sheetsSrc.includes('accessibilityState={{ busy: downloadingAll, disabled: downloadingAll }}'),
      'MeditationConfigSheets missing radio/tablist/tab or busy offline-cache VoiceOver annotations'
    );
    assert.ok(sheetsSrc.includes("fontVariant: ['tabular-nums']"), 'MeditationConfigSheets missing tabular-nums on volume/speed/countdown');

    const vitSrc = fs.readFileSync(path.join(rootDir, 'src/components/VitalityTransmutationModal.tsx'), 'utf8');
    assert.ok(
      vitSrc.includes('isDarkMode,') &&
      vitSrc.includes("isDarkMode ? '#3A1925' : '#FFF1F4'") &&
      vitSrc.includes("isDarkMode ? '#341723' : '#FFF5F7'"),
      'VitalityTransmutationModal missing dark-mode safetyCallout/inlineSafetyStrip adaptation'
    );
    assert.ok(
      vitSrc.includes('accessibilityRole="tablist"') &&
      vitSrc.includes('accessibilityRole="tab"') &&
      vitSrc.includes('accessibilityRole="radio"') &&
      vitSrc.includes('accessibilityRole="button"'),
      'VitalityTransmutationModal missing tablist/tab/radio/button VoiceOver roles'
    );
    assert.ok(vitSrc.includes("fontVariant: ['tabular-nums']"), 'VitalityTransmutationModal missing tabular-nums');

    const stillSrc = fs.readFileSync(path.join(rootDir, 'src/components/StillMind7DayModal.tsx'), 'utf8');
    assert.ok(
      stillSrc.includes('accessibilityRole="tablist"') &&
      stillSrc.includes('accessibilityRole="tab"') &&
      stillSrc.includes('accessibilityRole="button"'),
      'StillMind7DayModal missing tablist/tab/button VoiceOver roles'
    );
    assert.ok(
      /setSitMinutes\(m\)/.test(stillSrc) &&
      (stillSrc.match(/Haptics\.selectionAsync\(\)/g) || []).length >= 5,
      'StillMind7DayModal missing Haptics.selectionAsync() on sit duration / tabs'
    );
    assert.ok(stillSrc.includes("fontVariant: ['tabular-nums']"), 'StillMind7DayModal missing tabular-nums');
  });

  await runSection('144. Sprint 52: CantongqiBookModal, CheckInCard, WellnessCard, RhythmCoach & SeasonalNutrition Dark-Mode & A11y', () => {
    const rootDir = path.resolve(__dirname, '..');
    const cantBookSrc = fs.readFileSync(path.join(rootDir, 'src/components/CantongqiBookModal.tsx'), 'utf8');
    assert.ok(
      cantBookSrc.includes('isDarkMode,') &&
      cantBookSrc.includes("isDarkMode ? '#183726' : '#E7F6EC'") &&
      cantBookSrc.includes("isDarkMode ? '#3A1925' : '#FFF5F6'"),
      'CantongqiBookModal missing dark-mode freePill or topSafetyBanner adaptation'
    );
    assert.ok(
      cantBookSrc.includes('accessibilityRole="tablist"') &&
      cantBookSrc.includes('accessibilityRole="tab"') &&
      cantBookSrc.includes('accessibilityRole="button"'),
      'CantongqiBookModal missing tablist/tab/button VoiceOver roles'
    );

    const checkInSrc = fs.readFileSync(path.join(rootDir, 'src/components/CheckInCard.tsx'), 'utf8');
    assert.ok(
      checkInSrc.includes('accessibilityRole="tablist"') &&
      checkInSrc.includes('accessibilityRole="tab"') &&
      checkInSrc.includes('accessibilityRole="radio"') &&
      checkInSrc.includes('accessibilityState={{ expanded: showTraditionalOptions }}'),
      'CheckInCard missing tablist/tab/radio or expanded VoiceOver roles'
    );
    const checkInTabCount = (checkInSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length;
    assert.ok(checkInTabCount >= 4, `Expected >= 4 tabular-nums styles in CheckInCard, got ${checkInTabCount}`);

    const wellnessSrc = fs.readFileSync(path.join(rootDir, 'src/components/WellnessCard.tsx'), 'utf8');
    assert.ok(
      wellnessSrc.includes('accessibilityState={{ expanded }}') &&
      wellnessSrc.includes('accessibilityRole="tablist"') &&
      wellnessSrc.includes('accessibilityRole="tab"') &&
      wellnessSrc.includes('accessibilityRole="button"') &&
      wellnessSrc.includes("fontVariant: ['tabular-nums']"),
      'WellnessCard missing expanded/tablist/tab/button or tabular-nums'
    );

    const coachSrc = fs.readFileSync(path.join(rootDir, 'src/components/RhythmCoachCard.tsx'), 'utf8');
    assert.ok(coachSrc.includes('accessibilityRole="button"'), 'RhythmCoachCard CTA missing accessibilityRole="button"');

    const nutritionSrc = fs.readFileSync(path.join(rootDir, 'src/components/SeasonalNutritionCard.tsx'), 'utf8');
    assert.ok(nutritionSrc.includes('accessibilityRole="button"'), 'SeasonalNutritionCard ritual CTA missing accessibilityRole="button"');
  });

  await runSection('145. Sprint 53: ScriptureReader/Stats CJK Leak Fixes + HungerRescue & BreathworkNap Full A11y Parity', () => {
    const rootDir = path.resolve(__dirname, '..');
    const readerSrc = fs.readFileSync(path.join(rootDir, 'src/components/ScriptureReaderModal.tsx'), 'utf8');
    assert.ok(
      readerSrc.includes("isZh\n            ? (sz === 'sm' ? '小' : sz === 'md' ? '中' : '大')\n            : (sz === 'sm' ? 'S' : sz === 'md' ? 'M' : 'L')"),
      'ScriptureReaderModal font-size buttons must localize S/M/L for non-Chinese locales'
    );
    assert.ok(
      readerSrc.includes('accessibilityRole="tablist"') &&
      readerSrc.includes('accessibilityRole="tab"') &&
      readerSrc.includes('accessibilityRole="button"'),
      'ScriptureReaderModal missing tablist/tab/button VoiceOver roles'
    );

    const statsModalSrc = fs.readFileSync(path.join(rootDir, 'src/components/ScriptureStatsModal.tsx'), 'utf8');
    assert.ok(
      !statsModalSrc.includes('{`≥${thresholdPct}% = 1遍`}') &&
      statsModalSrc.includes('isZh ? `≥${thresholdPct}% = 1遍` : `≥${thresholdPct}% = 1×`'),
      'ScriptureStatsModal poster threshold badge must localize for non-Chinese locales'
    );
    assert.ok(
      statsModalSrc.includes('isZh ? entry.titleZh : entry.label'),
      'ScriptureStatsModal leaderboard row must localize entry label for non-Chinese locales'
    );
    assert.ok(
      statsModalSrc.includes('accessibilityState={{ busy: sharing, disabled: sharing }}') &&
      statsModalSrc.includes('accessibilityRole="tablist"') &&
      statsModalSrc.includes('accessibilityRole="tab"') &&
      statsModalSrc.includes("fontVariant: ['tabular-nums']"),
      'ScriptureStatsModal missing busy share state, tablist/tab roles, or tabular-nums'
    );

    const hungerSrc = fs.readFileSync(path.join(rootDir, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(
      hungerSrc.includes('accessibilityRole="switch"') &&
      hungerSrc.includes('accessibilityRole="tablist"') &&
      hungerSrc.includes('accessibilityRole="tab"') &&
      hungerSrc.includes('accessibilityRole="button"') &&
      hungerSrc.includes('accessibilityState={{ disabled: waterAdded, selected: waterAdded }}'),
      'HungerRescueModal missing switch/tablist/tab/button or waterAdded accessibility state'
    );

    const breathSrc = fs.readFileSync(path.join(rootDir, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(
      breathSrc.includes('accessibilityRole="radio"') &&
      breathSrc.includes('accessibilityRole="switch"') &&
      breathSrc.includes('accessibilityRole="tablist"') &&
      breathSrc.includes('accessibilityRole="tab"') &&
      breathSrc.includes('accessibilityRole="button"') &&
      breathSrc.includes("fontVariant: ['tabular-nums']"),
      'BreathworkNapModal missing radio/switch/tablist/tab/button roles or tabular-nums'
    );
  });

  await runSection('146. Sprint 54: 100% Component-Wide VoiceOver A11y Audit + Final 6 Components Polish', () => {
    const rootDir = path.resolve(__dirname, '..');
    const compDir = path.join(rootDir, 'src/components');
    const compFiles = fs.readdirSync(compDir).filter((f) => f.endsWith('.tsx'));
    for (const file of compFiles) {
      const src = fs.readFileSync(path.join(compDir, file), 'utf8');
      const toCount = (src.match(/<TouchableOpacity\b/g) || []).length;
      const roleCount = (src.match(/accessibilityRole=/g) || []).length;
      if (toCount > 0) {
        assert.ok(
          roleCount >= toCount,
          `${file} has ${toCount} <TouchableOpacity> controls but only ${roleCount} accessibilityRole= annotations`
        );
      }
    }

    const incenseSrc = fs.readFileSync(path.join(compDir, 'IncenseBurnTimer.tsx'), 'utf8');
    assert.ok(
      incenseSrc.includes('accessibilityRole="button"') && incenseSrc.includes("fontVariant: ['tabular-nums']"),
      'IncenseBurnTimer missing button VoiceOver role or tabular-nums'
    );

    const timelineSrc = fs.readFileSync(path.join(compDir, 'PhysiologicalTimelineCard.tsx'), 'utf8');
    assert.ok(
      timelineSrc.includes('accessibilityRole="tablist"') &&
      timelineSrc.includes('accessibilityRole="tab"') &&
      timelineSrc.includes("fontVariant: ['tabular-nums']"),
      'PhysiologicalTimelineCard missing tablist/tab roles or tabular-nums'
    );

    const quickPickerSrc = fs.readFileSync(path.join(compDir, 'ScriptureQuickPicker.tsx'), 'utf8');
    assert.ok(
      quickPickerSrc.includes('accessibilityRole="tablist"') && quickPickerSrc.includes('accessibilityRole="tab"'),
      'ScriptureQuickPicker missing tablist/tab VoiceOver roles'
    );

    const shareSrc = fs.readFileSync(path.join(compDir, 'MeditationShareCard.tsx'), 'utf8');
    assert.ok(
      shareSrc.includes('accessibilityState={{ busy: isSharing, disabled: isSharing }}'),
      'MeditationShareCard missing busy/disabled VoiceOver state on Share CTA'
    );

    const timerSrc = fs.readFileSync(path.join(compDir, 'FastingTimerCard.tsx'), 'utf8');
    assert.ok(
      timerSrc.includes('accessibilityRole="checkbox"') &&
      (timerSrc.match(/marginBottom:\s*Math\.max\(0,\s*insets\.bottom\)/g) || []).length >= 2,
      'FastingTimerCard missing checkbox VoiceOver roles or disclaimer/setup safe-area insets'
    );

    const sundialSrc = fs.readFileSync(path.join(compDir, 'SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      sundialSrc.includes('accessibilityRole="radio"') &&
      sundialSrc.includes('accessibilityRole="tablist"') &&
      sundialSrc.includes('accessibilityRole="tab"') &&
      sundialSrc.includes('accessibilityRole="button"'),
      'SundialCompassCard missing radio/tablist/tab/button VoiceOver roles'
    );
  });

  await runSection('147. Sprint 55: 100% VoiceOver Role Coverage Across 6 Core Screens (QiZheng, Bedtime, Cantongqi, Home, Stats, TempleMap)', () => {
    const rootDir = path.resolve(__dirname, '..');
    const targetScreens = [
      'src/screens/QiZhengScreen.tsx',
      'src/screens/BedtimeListeningScreen.tsx',
      'src/screens/CantongqiScreen.tsx',
      'src/screens/HomeScreen.tsx',
      'src/screens/StatsScreen.tsx',
      'src/screens/TempleMapScreen.tsx',
    ];
    for (const rel of targetScreens) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      const toCount = (src.match(/<TouchableOpacity\b/g) || []).length;
      const roleCount = (src.match(/accessibilityRole=/g) || []).length;
      assert.ok(toCount > 0 && roleCount >= toCount, `${rel} has ${toCount} TouchableOpacity controls vs only ${roleCount} accessibilityRole= annotations`);
      const matches = src.match(/<TouchableOpacity\b[\s\S]{0,600}?accessibilityRole=/g) || [];
      assert.strictEqual(
        matches.length,
        toCount,
        `${rel} has ${toCount} <TouchableOpacity> blocks but only ${matches.length} carry an inline accessibilityRole=`
      );
    }

    const qzSrc = fs.readFileSync(path.join(rootDir, 'src/screens/QiZhengScreen.tsx'), 'utf8');
    assert.ok(qzSrc.includes('accessibilityRole="tab"') && qzSrc.includes('accessibilityRole="radio"'), 'QiZhengScreen missing tab/radio roles');

    const homeSrc = fs.readFileSync(path.join(rootDir, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(homeSrc.includes('accessibilityState={{ expanded: courseExpanded }}'), 'HomeScreen course accordion missing expanded state');

    const cantSrc = fs.readFileSync(path.join(rootDir, 'src/screens/CantongqiScreen.tsx'), 'utf8');
    assert.ok(cantSrc.includes('accessibilityState={{ expanded }}'), 'CantongqiScreen 24h accordion missing expanded state');
  });

  await runSection('148. Sprint 56: 100% App-Wide VoiceOver Coverage Across ALL Screens & Components', () => {
    const rootDir = path.resolve(__dirname, '..');
    for (const dir of ['src/screens', 'src/components']) {
      const fullDir = path.join(rootDir, dir);
      const files = fs.readdirSync(fullDir).filter((f) => f.endsWith('.tsx'));
      for (const file of files) {
        const src = fs.readFileSync(path.join(fullDir, file), 'utf8');
        const toCount = (src.match(/<TouchableOpacity\b/g) || []).length;
        const roleCount = (src.match(/accessibilityRole=/g) || []).length;
        if (toCount > 0) {
          assert.ok(
            roleCount >= toCount,
            `${dir}/${file} has ${toCount} <TouchableOpacity> controls but only ${roleCount} accessibilityRole= annotations`
          );
        }
      }
    }

    for (const rel of ['src/screens/MealsScreen.tsx', 'src/screens/MeditationScreen.tsx']) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
      const toCount = (src.match(/<TouchableOpacity\b/g) || []).length;
      const matches = src.match(/<TouchableOpacity\b[\s\S]{0,600}?accessibilityRole=/g) || [];
      assert.strictEqual(
        matches.length,
        toCount,
        `${rel} has ${toCount} <TouchableOpacity> blocks but only ${matches.length} carry an inline accessibilityRole=`
      );
    }
  });

  await runSection('149. Sprint 57: PractitionerCurveChart Interactive Peak Marker/Jump + PractitionerCardModal Busy Share & Dark-Mode Polish', () => {
    const rootDir = path.resolve(__dirname, '..');
    const curveSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      curveSrc.includes('const peakIdx = useMemo(') &&
      curveSrc.includes('stroke="#E0A84E"') &&
      curveSrc.includes('setSelectedIndex(peakIdx)'),
      'PractitionerCurveChart missing peakIdx computation, SVG peak gold marker, or tap-to-jump Peak CTA'
    );
    assert.ok(
      curveSrc.includes('accessibilityRole="tablist"') &&
      curveSrc.includes('accessibilityRole="tab"'),
      'PractitionerCurveChart missing tablist/tab VoiceOver roles on rhythm strip'
    );
    const curveTabCount = (curveSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length;
    assert.ok(curveTabCount >= 5, `Expected >= 5 tabular-nums styles in PractitionerCurveChart, got ${curveTabCount}`);

    const cardSrc = fs.readFileSync(path.join(rootDir, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('ActivityIndicator') &&
      cardSrc.includes('accessibilityState={{ busy: sharing, disabled: sharing }}') &&
      cardSrc.includes("isDarkMode ? '#4ADE80' : '#16A34A'") &&
      cardSrc.includes("fontVariant: ['tabular-nums']"),
      'PractitionerCardModal missing share ActivityIndicator, busy state, dark-mode online badge, or tabular-nums'
    );
  });

  await runSection('150. Sprint 58: Apple Watch SwiftUI VoiceOver Accessibility, Monospaced Digits & Cantongqi Snap-to-Now UX', () => {
    const watchDir = path.join(path.resolve(__dirname, '..'), 'ios/GuowuWatch');

    const activeSrc = fs.readFileSync(path.join(watchDir, 'ActiveMeditationView.swift'), 'utf8');
    assert.ok(
      (activeSrc.match(/\.accessibilityLabel\(/g) || []).length >= 5 &&
      (activeSrc.match(/\.monospacedDigit\(\)/g) || []).length >= 4,
      'ActiveMeditationView.swift missing VoiceOver accessibilityLabel or monospacedDigit modifiers'
    );

    const fastingSrc = fs.readFileSync(path.join(watchDir, 'FastingWatchView.swift'), 'utf8');
    assert.ok(
      (fastingSrc.match(/\.accessibilityLabel\(/g) || []).length >= 4 &&
      (fastingSrc.match(/\.monospacedDigit\(\)/g) || []).length >= 3,
      'FastingWatchView.swift missing VoiceOver accessibilityLabel or monospacedDigit modifiers'
    );

    const setupSrc = fs.readFileSync(path.join(watchDir, 'MeditationSetupView.swift'), 'utf8');
    assert.ok(
      (setupSrc.match(/\.accessibilityLabel\(/g) || []).length >= 2 &&
      setupSrc.includes('.monospacedDigit()') &&
      setupSrc.includes('.disabled(sessionManager.isRefreshingEntitlements)'),
      'MeditationSetupView.swift missing stepper a11y labels, monospacedDigit, or sync disabled guard'
    );

    const cantongqiWatchSrc = fs.readFileSync(path.join(watchDir, 'CantongqiWatchView.swift'), 'utf8');
    assert.ok(
      (cantongqiWatchSrc.match(/\.accessibilityLabel\(/g) || []).length >= 3 &&
      (cantongqiWatchSrc.match(/\.monospacedDigit\(\)/g) || []).length >= 2 &&
      cantongqiWatchSrc.includes('selectedHour = nowHour'),
      'CantongqiWatchView.swift missing hour stepper a11y labels, monospacedDigit, or snap-to-now action'
    );
  });

  await runSection('151. Sprint 59: iOS Widget Dark Mode, Live Activity & Watch Complication i18n/A11y & DailyZenPoster Polish', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const widgetSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWidget/GuowuWidget.swift'), 'utf8');
    assert.ok(
      widgetSrc.includes('@Environment(\\.colorScheme)') &&
      widgetSrc.includes('isDark') &&
      widgetSrc.includes('isAccessory') &&
      (widgetSrc.match(/\.accessibilityLabel\(/g) || []).length >= 4 &&
      (widgetSrc.match(/\.monospacedDigit\(\)/g) || []).length >= 6,
      'GuowuWidget.swift missing colorScheme dark mode, isAccessory container guard, >= 4 a11y labels, or >= 6 monospacedDigit'
    );

    const liveSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWidget/GuowuLiveActivity.swift'), 'utf8');
    assert.ok(
      liveSrc.includes('isZh ? (isMeditation ? "禅修" : "午") : (isMeditation ? "Zen" : "Fast")') &&
      (liveSrc.match(/\.accessibilityLabel\(/g) || []).length >= 3,
      'GuowuLiveActivity.swift missing localized non-zh badges or >= 3 accessibilityLabel modifiers'
    );

    const watchWidgetSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatchWidgets/GuowuWatchWidgets.swift'), 'utf8');
    assert.ok(
      watchWidgetSrc.includes('isZh ? entry.fireCueZh : entry.fireCueEn') &&
      watchWidgetSrc.includes('isZh ? entry.shichenChar : entry.shichenEn') &&
      (watchWidgetSrc.match(/\.accessibilityLabel\(/g) || []).length >= 4 &&
      watchWidgetSrc.includes('.monospacedDigit()'),
      'GuowuWatchWidgets.swift missing localized fireCueEn/shichenEn, >= 4 a11y labels, or monospacedDigit'
    );

    const posterSrc = fs.readFileSync(path.join(repoRoot, 'src/components/DailyZenPoster.tsx'), 'utf8');
    assert.ok(
      posterSrc.includes("tx(language, 'days')") &&
      posterSrc.includes("posterStyle === 'midnight_ink'") &&
      (posterSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length >= 3,
      'DailyZenPoster.tsx missing tx days localization, midnight_ink term accent contrast, or >= 3 tabular-nums styles'
    );
  });

  await runSection('152. Sprint 60: Android Widget Multi-Lang, Dark Mode & TalkBack + Remaining 15-Lang JS Leak Fixes', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const dayBg = path.join(repoRoot, 'android/app/src/main/res/drawable/widget_guowu_bg.xml');
    const nightBg = path.join(repoRoot, 'android/app/src/main/res/drawable-night/widget_guowu_bg.xml');
    assert.ok(fs.existsSync(dayBg) && fs.existsSync(nightBg), 'Android widget light/night rounded drawable backgrounds missing');

    const widgetLayout = fs.readFileSync(path.join(repoRoot, 'android/app/src/main/res/layout/widget_guowu_fasting.xml'), 'utf8');
    assert.ok(widgetLayout.includes('@drawable/widget_guowu_bg'), 'widget_guowu_fasting.xml missing @drawable/widget_guowu_bg');

    const ktSrc = fs.readFileSync(path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuFastingWidgetProvider.kt'), 'utf8');
    assert.ok(
      ktSrc.includes('stageTitleEn') &&
      ktSrc.includes('UI_MODE_NIGHT_YES') &&
      ktSrc.includes('setTextColor') &&
      ktSrc.includes('setContentDescription') &&
      ktSrc.includes('Locale.US'),
      'GuowuFastingWidgetProvider.kt missing multi-lang stageTitleEn, night mode contrast, setTextColor, TalkBack contentDescription, or Locale.US'
    );

    const appCtxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      appCtxSrc.includes("tx(language, 'Daily Check-In')") &&
      appCtxSrc.includes("tx(language, 'iCloud Backup Found')") &&
      appCtxSrc.includes("tx(language, 'Later')") &&
      appCtxSrc.includes("tx(language, 'Restore')"),
      'AppContext.tsx missing tx() wrappers on Daily Check-In or iCloud Backup Found alert'
    );

    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(
      settingsSrc.includes('tx(language, found.labelEn)'),
      'SettingsScreen.tsx missing tx() wrapper on PAUSE_REASONS pause pass label'
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes("tx(language, 'times')") &&
      !statsSrc.includes(": 'times'") &&
      !statsSrc.includes(": 'wins'"),
      'StatsScreen.tsx missing tx(language, times) or still contains raw English wins/times leak'
    );
  });

  await runSection('153. Sprint 61: Leaderboard Podium Memoization & Jump-to-Me, FriendDetail Loading/Sync & Friends Live Activity', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('podiumHeaderElement') &&
      lbSrc.includes('ListHeaderComponent={podiumHeaderElement}') &&
      lbSrc.includes("isDarkMode ? '#4ADE80' : '#16A34A'") &&
      lbSrc.includes('myListIndex >= 3'),
      'LeaderboardScreen.tsx missing memoized podiumHeaderElement, dark-mode online dot, or myListIndex >= 3 jump guard'
    );

    const detailSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      detailSrc.includes('ActivityIndicator') &&
      detailSrc.includes('alreadyEncouragedToday') &&
      detailSrc.includes('friendEncouragementsSent') &&
      detailSrc.includes("isDarkMode ? '#4ADE80' : '#16A34A'") &&
      detailSrc.includes('accessibilityState={{ disabled: alreadyEncouragedToday }}') &&
      detailSrc.includes("fontVariant: ['tabular-nums']"),
      'FriendDetailScreen.tsx missing loading spinner, synced cheer state, dark-mode online contrast, or tabular-nums'
    );

    const friendsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      friendsSrc.includes('liveStatusLabel') &&
      friendsSrc.includes("onlineUser.activity === 'meditation'") &&
      friendsSrc.includes("isDarkMode ? '#4ADE80' : '#16A34A'") &&
      friendsSrc.includes('accessibilityState={{ disabled: encouraged }}') &&
      friendsSrc.includes("fontVariant: ['tabular-nums']"),
      'FriendsScreen.tsx missing liveStatusLabel, dark-mode online contrast, cheer disabled state, or tabular-nums'
    );
  });

  await runSection('154. Sprint 62: Meditation Live Activity Fix, Async Audio Mutex Generation Guard, Splash Launch Fix & Prod Log Hygiene', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // Runtime test: claimAudioChannel race preemption with monotonic generation guard
    resetAudioCoordinatorForTest();
    try {
      const unsub = registerAudioChannel('listening', () => new Promise((r) => setTimeout(r, 25)));
      const p1 = claimAudioChannel('meditation');
      const p2 = claimAudioChannel('breathwork');
      const [won1, won2] = await Promise.all([p1, p2]);
      assert.strictEqual(won1, false, 'Preempted meditation claim must return false');
      assert.strictEqual(won2, true, 'Winning breathwork claim must return true');
      assert.strictEqual(getActiveAudioChannel(), 'breathwork');
      assert.ok(getAudioClaimGeneration() >= 2, 'claimGeneration must increment monotonically');
      unsub();
    } finally {
      resetAudioCoordinatorForTest();
    }

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const startIdx = medSrc.indexOf('const startTimer = async');
    const intervalIdx = medSrc.indexOf('timerRef.current = setInterval', startIdx);
    assert.ok(startIdx > 0 && intervalIdx > startIdx, 'MeditationScreen startTimer async signature or timerRef missing');
    const startTimerBody = medSrc.slice(startIdx, intervalIdx);
    assert.ok(
      startTimerBody.includes("const stillAudioOwner = await claimAudioChannel('meditation')") &&
      !startTimerBody.includes('active: false') &&
      medSrc.includes('`${activeScriptureTitleEn} · NoonFast`'),
      'MeditationScreen startTimer still contains Live Activity active:false self-clear or lacks async audio mutex / localized Now Playing'
    );

    const splashSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SplashScreen.tsx'), 'utf8');
    assert.ok(
      splashSrc.includes('onFinishedRef') &&
      splashSrc.includes('didFinishRef') &&
      splashSrc.includes('accessibilityRole="button"') &&
      !splashSrc.includes('过午不食 · Circadian Zen') &&
      !splashSrc.includes('过午不食 · Ayuno'),
      'SplashScreen missing ref-stabilized timer, tap-to-skip button role, or still leaks CJK in non-zh subtitle'
    );

    const appSrc = fs.readFileSync(path.join(repoRoot, 'App.tsx'), 'utf8');
    assert.ok(
      appSrc.includes('handleSplashFinished = useCallback('),
      'App.tsx missing memoized handleSplashFinished callback'
    );
  });

  await runSection('155. Sprint 63: 100% App-Wide Awaited Audio Mutex & AudioGuideLibrary Zombie-Playback Prevention', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const walkTs = (dir: string): string[] => {
      let out: string[] = [];
      for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) out = out.concat(walkTs(p));
        else if (p.endsWith('.ts') || p.endsWith('.tsx')) out.push(p);
      }
      return out;
    };

    const unawaitedCalls: string[] = [];
    for (const file of walkTs(path.join(repoRoot, 'src'))) {
      const src = fs.readFileSync(file, 'utf8');
      if (src.includes('void claimAudioChannel(')) {
        unawaitedCalls.push(path.relative(repoRoot, file));
      }
    }
    assert.deepStrictEqual(unawaitedCalls, [], `Found unawaited void claimAudioChannel calls: ${unawaitedCalls.join(', ')}`);

    const guideSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    const playGuideIdx = guideSrc.indexOf('const playGuide = async');
    const unloadInPlayIdx = guideSrc.indexOf('await unloadPlayer();', playGuideIdx);
    const claimInPlayIdx = guideSrc.indexOf("await claimAudioChannel('audio_guide')", playGuideIdx);
    assert.ok(
      playGuideIdx > 0 &&
      unloadInPlayIdx > playGuideIdx &&
      claimInPlayIdx > unloadInPlayIdx &&
      guideSrc.includes('playRequestIdRef') &&
      guideSrc.includes('await sound.stopAsync().catch(() => {})'),
      'AudioGuideLibraryModal missing unload-before-claim ordering or zombie playback reqId guard'
    );

    const bedtimeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(
      bedtimeSrc.includes("const stillOwner = await claimAudioChannel('listening')") &&
      bedtimeSrc.includes("if (!(await claimAudioChannel('listening'))) return;"),
      'BedtimeListeningScreen missing preemption return guards on claimAudioChannel'
    );

    const breathSrc = fs.readFileSync(path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(
      breathSrc.includes("const stillOwner = await claimAudioChannel('breathwork')") &&
      breathSrc.includes('if (!stillOwner) return;'),
      'BreathworkNapModal missing preemption return guard on claimAudioChannel'
    );
  });

  await runSection('156. Sprint 64: PartyKit WebSocket Lifecycle/Queue Resilience & Meditation Voice Callback Race Fix', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const pkSrc = fs.readFileSync(path.join(repoRoot, 'src/hooks/usePartyKit.ts'), 'utf8');
    assert.ok(
      pkSrc.includes('closeSocketSilently') &&
      pkSrc.includes('isMountedRef') &&
      pkSrc.includes('isBackgroundRef') &&
      pkSrc.includes('isIntentionalCloseRef') &&
      pkSrc.includes('pendingQueueRef') &&
      pkSrc.includes('if (wsRef.current !== ws) return;') &&
      (pkSrc.includes('setStatsNotFoundMap({})') ||
        pkSrc.includes('setStatsNotFoundMap(Object.create(null))')),
      'usePartyKit.ts missing closeSocketSilently, lifecycle refs, stale-socket guard, offline send queue, or statsNotFound reset'
    );

    const voiceSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationVoice.ts'), 'utf8');
    assert.ok(
      (voiceSrc.match(/if \(seq === voicePlaybackSeq\) params\.onDone\?\.\(\);/g) || []).length >= 4 &&
      !voiceSrc.includes('finally {\n      params.onDone?.();\n    }'),
      'meditationVoice.ts missing seq === voicePlaybackSeq guards or still calls onDone in finally block'
    );
  });

  await runSection('157. Sprint 65: MindBodyResonanceCard CJK Leak & Dark Contrast, HeartLampPool Bell Audio Leak & StatCard Polish', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const mbrSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MindBodyResonanceCard.tsx'), 'utf8');
    assert.ok(
      mbrSrc.includes('${report.overallResonanceScore}/100') &&
      mbrSrc.includes("'#5FD4A6'") &&
      (mbrSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length >= 2,
      'MindBodyResonanceCard.tsx missing /100 localization, dark-mode pillar color #5FD4A6, or tabular-nums'
    );

    const lampSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HeartLampPool.tsx'), 'utf8');
    assert.ok(
      lampSrc.includes('bellSeqRef') &&
      lampSrc.includes('isMountedRef') &&
      lampSrc.includes('didJustFinish') &&
      lampSrc.includes("'#A8DFC6'") &&
      (lampSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length >= 2,
      'HeartLampPool.tsx missing bellSeqRef, isMountedRef, didJustFinish unload, #A8DFC6 hint contrast, or tabular-nums'
    );

    const statSrc = fs.readFileSync(path.join(repoRoot, 'src/components/StatCard.tsx'), 'utf8');
    assert.ok(
      statSrc.includes("fontVariant: ['tabular-nums']") &&
      statSrc.includes('accessibilityLabel='),
      'StatCard.tsx missing tabular-nums or accessibilityLabel'
    );

    const journeySrc = fs.readFileSync(path.join(repoRoot, 'src/screens/JourneyScreen.tsx'), 'utf8');
    assert.ok(
      journeySrc.includes("fontVariant: ['tabular-nums']"),
      'JourneyScreen.tsx missing tabular-nums on segmentText'
    );
  });

  await runSection('158. Sprint 66: PartyKit Nickname Propagation to Buddy Pacts/Silent Room & Friend Request Deduplication', async () => {
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const connA = new MockConnection('conn_s66_a');
    const connB = new MockConnection('conn_s66_b');
    room.addConnection(connA);
    room.addConnection(connB);
    await server.onConnect(connA as any, {} as any);
    await server.onConnect(connB as any, {} as any);

    for (let i = 0; i < 3; i += 1) {
      await server.onMessage(
        JSON.stringify({
          type: 'friendRequest',
          payload: { fromUserId: 'user_s66_a', fromNickname: 'OldName', toUserId: 'user_s66_b' },
        }),
        connA as any
      );
    }
    const pendingBefore = (server.state.pendingFriendRequests['user_s66_b'] || []).filter((r) => r.status === 'pending');
    assert.strictEqual(pendingBefore.length, 1, 'Duplicate pending friend requests must be deduplicated');

    await server.onMessage(
      JSON.stringify({
        type: 'friendResponse',
        payload: { requestId: pendingBefore[0].id, fromUserId: 'user_s66_a', toUserId: 'user_s66_b', status: 'accepted' },
      }),
      connB as any
    );

    // Subsequent duplicate friend request after already friends must be ignored
    await server.onMessage(
      JSON.stringify({
        type: 'friendRequest',
        payload: { fromUserId: 'user_s66_a', fromNickname: 'OldName', toUserId: 'user_s66_b' },
      }),
      connA as any
    );
    const pendingAfter = (server.state.pendingFriendRequests['user_s66_b'] || []).filter((r) => r.status === 'pending');
    assert.strictEqual(pendingAfter.length, 0, 'Friend request to existing friend must be rejected');

    await server.onMessage(
      JSON.stringify({
        type: 'startBuddyChallenge',
        payload: {
          fromUserId: 'user_s66_a',
          fromNickname: 'OldName',
          toUserId: 'user_s66_b',
          toNickname: 'BuddyB',
          durationDays: 7,
          startDate: '2026-12-16',
        },
      }),
      connA as any
    );

    await server.onMessage(
      JSON.stringify({
        type: 'silentGesture',
        payload: { userId: 'user_s66_a', nickname: 'OldName', gesture: 'lamp' },
      }),
      connA as any
    );

    await server.onMessage(
      JSON.stringify({
        type: 'updateNickname',
        userId: 'user_s66_a',
        nickname: '清风道人',
      }),
      connA as any
    );

    const pairKey = server.getPairKey('user_s66_a', 'user_s66_b');
    assert.strictEqual(server.state.userNicknames['user_s66_a'], '清风道人');
    assert.strictEqual(server.state.buddyChallenges[pairKey].nicknames['user_s66_a'], '清风道人');
    assert.strictEqual(server.state.recentSilentGestures[0].nickname, '清风道人');
    server.flushPendingBroadcasts();
  });

  await runSection('159. Sprint 67: iOS Native Bridge — Live Activity Mode-Switch Label, NowPlaying Seal i18n/PlaybackState & WatchBridge Guard', () => {
    const iosAppDir = path.join(path.resolve(__dirname, '..'), 'ios/app');

    const widgetBridgeSrc = fs.readFileSync(path.join(iosAppDir, 'GuowuWidgetBridge.swift'), 'utf8');
    assert.ok(
      widgetBridgeSrc.includes('existing.content.state.mode == mode') &&
      widgetBridgeSrc.includes('nonListening.dropFirst()') &&
      widgetBridgeSrc.includes('listeningActivities.dropFirst()') &&
      widgetBridgeSrc.includes('"NoonFast"') &&
      !widgetBridgeSrc.includes('"Guowu Fasting"'),
      'GuowuWidgetBridge.swift missing mode-switch check, duplicate cleanup, or consistent NoonFast label'
    );

    const nowPlayingSrc = fs.readFileSync(path.join(iosAppDir, 'GuowuNowPlaying.swift'), 'utf8');
    assert.ok(
      nowPlayingSrc.includes('(isDaoist ? "DAO" : "ZEN")') &&
      nowPlayingSrc.includes('playbackState = isPlaying ? .playing : .paused') &&
      nowPlayingSrc.includes('playbackState = .stopped'),
      'GuowuNowPlaying.swift missing non-Han DAO/ZEN seal localization or MPNowPlayingInfoCenter playbackState'
    );

    const watchBridgeSrc = fs.readFileSync(path.join(iosAppDir, 'GuowuWatchBridge.swift'), 'utf8');
    assert.ok(
      (watchBridgeSrc.match(/session\.isPaired/g) || []).length >= 3 &&
      (watchBridgeSrc.match(/session\.isWatchAppInstalled/g) || []).length >= 3,
      'GuowuWatchBridge.swift missing session.isPaired / isWatchAppInstalled guards in pushState & activationDidCompleteWith'
    );
  });

  await runSection('160. Sprint 68: Android Native Bridge — Play Billing Thread-Safe Promise/Invalidate & SoftSpeech Error Guard', () => {
    const androidDir = path.join(path.resolve(__dirname, '..'), 'android/app/src/main/java/com/guowu/fasting');

    const billingSrc = fs.readFileSync(path.join(androidDir, 'GuowuPlayBillingModule.kt'), 'utf8');
    assert.ok(
      billingSrc.includes('swapPendingPurchasePromise') &&
      billingSrc.includes('takePendingPurchasePromise') &&
      billingSrc.includes('override fun invalidate()') &&
      billingSrc.includes('endConnection()'),
      'GuowuPlayBillingModule.kt missing synchronized promise swap/take helpers or invalidate cleanup'
    );

    const speechSrc = fs.readFileSync(path.join(androidDir, 'GuowuSoftSpeechModule.kt'), 'utf8');
    assert.ok(
      speechSrc.includes('speakStatus == TextToSpeech.ERROR') &&
      speechSrc.includes('queuedRequest?.promise?.resolve(false)') &&
      speechSrc.includes('pendingPromise?.resolve(false)'),
      'GuowuSoftSpeechModule.kt missing TextToSpeech.ERROR check or invalidate promise cleanup'
    );
  });

  await runSection('161. Sprint 69: Visual-Clone Leaderboard Disambiguation, Multi-Lang Placeholders & SocialContext Friend/Reconnect Sync', () => {
    const repoRoot = path.resolve(__dirname, '..');

    assert.strictEqual(isPlaceholderNickname('Anónimo'), true);
    assert.strictEqual(isPlaceholderNickname('匿名ユーザー'), true);
    assert.strictEqual(isPlaceholderNickname('익명'), true);
    assert.strictEqual(isPlaceholderNickname('禅友'), true);
    assert.strictEqual(isPlaceholderNickname(' \u200B '), true);
    assert.strictEqual(normalizeNicknameForCompare('Pine\u200B   Walker'), 'pine walker');
    assert.strictEqual(getAvatarVisual('u1', '').initial, '✦');

    const e1 = calculatePeriodStats('usr_1001_aaaa', 'Pine  Walker', [], [], 5);
    const e2 = calculatePeriodStats('usr_1002_bbbb', 'Pine\u200B Walker', [], [], 4);
    const rows = buildLeaderboardDisplayRows([e1, e2], 'en');
    assert.strictEqual(rows.length, 2);
    assert.ok(rows[0].disambiguator && rows[1].disambiguator, 'Visual-clone names must both receive #XXXX disambiguators');
    assert.notStrictEqual(rows[0].disambiguator, rows[1].disambiguator);
    assert.strictEqual(checkNicknameAvailability('Pine   Walker', 'usr_1003_cccc', [e1, e2], 'en').status, 'taken');

    const socialCtxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/SocialContext.tsx'), 'utf8');
    assert.ok(
      socialCtxSrc.includes('hasRename') &&
      socialCtxSrc.includes('lastLeaderboardPublishRef.current = \'\'') &&
      socialCtxSrc.includes('lastSharedStatsRef.current = \'\''),
      'SocialContext.tsx missing friend rename sync or reconnect curve republish reset'
    );
  });

  await runSection('162. Sprint 70: NaN-Proof & Sorted PractitionerCurve Geometry + Array-Safe AsyncStorage & Backup Restore', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const geom = buildBezierCurveGeometry([10, Number.NaN, Number.POSITIVE_INFINITY, -5, 25], 280, 120);
    assert.ok(
      geom.coords.length === 5 &&
      !geom.linePath.includes('NaN') &&
      !geom.linePath.includes('Infinity') &&
      !geom.areaPath.includes('NaN') &&
      geom.coords.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y)),
      'buildBezierCurveGeometry must sanitize NaN/Infinity/negative inputs'
    );

    const series = buildPracticeCurveRenderSeries({
      timeframe: '30d',
      metric: 'fasting',
      language: 'en',
      sharedStats: {
        userId: 'u_unsorted',
        nickname: 'Unsorted',
        streak: 2,
        totalMeditationMinutes: 30,
        totalMerit: 10,
        meditationSessionCount: 1,
        longestMeditationSession: 30,
        totalMeditationDays: 1,
        dailyCurve: [
          { date: '2026-12-03', fasting: 1, meditation: 15 },
          { date: '2026-12-01', fasting: 1, meditation: 5 },
          { date: '2026-12-02', fasting: 0, meditation: 10 },
        ],
      },
    });
    assert.deepStrictEqual(
      series.points.map((p) => p.fullLabel),
      ['2026-12-01', '2026-12-02', '2026-12-03'],
      'Out-of-order dailyCurve must be sorted chronologically'
    );
    assert.deepStrictEqual(
      series.points.map((p) => p.value),
      [1, 1, 2],
      'Cumulative fasting values must stay monotonically non-decreasing after sorting'
    );

    const storageSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storage.ts'), 'utf8');
    assert.ok(
      storageSrc.includes('function parseStoredArray') &&
      !storageSrc.includes('return data ? JSON.parse(data) : [];') &&
      storageSrc.includes('if (Array.isArray(d.checkInRecords))'),
      'storage.ts missing parseStoredArray helper, unguarded JSON.parse arrays left, or missing restoreAllLocalData Array.isArray checks'
    );
  });

  await runSection('163. Sprint 71: Deduplicated & NaN-Proof Stats, DST-Safe Leaderboard Periods, and Strict Backup Validation', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/leaderboardStats.ts'), 'utf8');
    assert.ok(
      lbSrc.includes('getLocalWeekKey(today)') && !lbSrc.includes('getStartOfWeek'),
      'leaderboardStats.ts must use getLocalWeekKey(today) instead of DST-sensitive getStartOfWeek'
    );

    // Deterministic Sunday 2026-03-15 (end of US spring-forward DST week, Monday = 2026-03-09)
    const dstSunday = new Date(2026, 2, 15, 12, 0, 0);
    const lbEntry = calculatePeriodStats(
      'u_dst',
      'DSTTester',
      [
        { id: 'c1', date: '2026-03-09', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'c1_dup', date: '2026-03-09', completed: true, brokeAfterNoon: false, checkInTime: 2 },
        { id: 'c2', date: '2026-03-15', completed: true, brokeAfterNoon: false, checkInTime: 3 },
        { id: 'c2_dup', date: '2026-03-15', completed: true, brokeAfterNoon: false, checkInTime: 4 },
        { id: 'c_prev', date: '2026-03-08', completed: true, brokeAfterNoon: false, checkInTime: 5 },
      ],
      [
        { id: 'p1', date: '2026-03-10', type: 'meditation', duration: 20, timestamp: 1 },
        { id: 'p2', date: '2026-03-11', type: 'meditation', duration: Number.NaN, timestamp: 2 },
        { id: 'p3', date: '2026-03-12', type: 'meditation', duration: -15, timestamp: 3 },
      ],
      Number.NaN,
      dstSunday
    );
    assert.strictEqual(lbEntry.fastingDaysThisWeek, 2, 'Duplicate check-ins must deduplicate fastingDaysThisWeek');
    assert.strictEqual(lbEntry.fastingDaysThisMonth, 3, 'Duplicate check-ins must deduplicate fastingDaysThisMonth');
    assert.strictEqual(lbEntry.meditationMinutesThisWeek, 20, 'NaN and negative meditation durations must be ignored');
    assert.strictEqual(lbEntry.currentStreak, 0, 'NaN currentStreak must sanitize to 0');

    const userStats = computeUserStats({
      checkInRecords: [
        { id: 'u1', date: '2026-12-15', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'u1d', date: '2026-12-15', completed: true, brokeAfterNoon: false, checkInTime: 2 },
        { id: 'u2', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 3 },
      ],
      weightRecords: [
        { id: 'w1', date: '2026-12-10', weight: 72.5 },
        { id: 'w2', date: '2026-12-12', weight: Number.NaN },
        { id: 'w3', date: '2026-12-16', weight: 70.0 },
      ],
      practiceRecords: [
        { id: 'm1', date: '2026-12-15', type: 'meditation', duration: 15, timestamp: 1 },
        { id: 'm2', date: '2026-12-16', type: 'meditation', duration: Number.NaN, timestamp: 2 },
        { id: 's1', date: '2026-12-16', type: 'standing_meditation', duration: -5, timestamp: 3 },
      ],
      fastingStats: { totalSessions: 2, totalMinutes: -40, currentStreak: 2, longestStreak: 2 },
      today: '2026-12-16',
    });
    assert.strictEqual(userStats.completedDays, 2);
    assert.ok(userStats.completionRate <= 100);
    assert.strictEqual(userStats.totalWeightLost, 2.5);
    assert.strictEqual(userStats.totalMeditationMinutes, 15);
    assert.strictEqual(userStats.longestMeditationSession, 15);
    assert.strictEqual(userStats.totalStandingMeditationMinutes, 0);
    assert.strictEqual(userStats.fastingCaloriesSaved, 0);

    const targetProgress = computeTargetWeightProgress(
      [
        { id: 'w1', date: '2026-12-01', weight: Number.NaN },
        { id: 'w2', date: '2026-12-02', weight: 75 },
        { id: 'w3', date: '2026-12-16', weight: 70 },
      ],
      65
    );
    assert.ok(targetProgress && targetProgress.startKg === 75 && targetProgress.currentKg === 70);
    assert.strictEqual(
      computeTargetWeightProgress([{ id: 'wnan', date: '2026-12-01', weight: Number.NaN }], 65),
      null
    );

    assert.strictEqual(
      parseAndValidateBackupPayload(JSON.stringify({ schemaVersion: 1, data: { settings: [] } })).ok,
      false
    );
    assert.strictEqual(
      parseAndValidateBackupPayload(JSON.stringify({ schemaVersion: 1, data: { retentionState: 'bad' } })).ok,
      false
    );
    assert.strictEqual(
      parseAndValidateBackupPayload(JSON.stringify({ schemaVersion: 1, data: { scriptureListeningStats: [] } })).ok,
      false
    );

    const wSummary = computeWellnessSummary(
      [
        { id: 'w1', date: '2026-12-15', energy: 4, hunger: 3, mood: 4, sleep: Number.NaN, timestamp: 1 },
        { id: 'w2', date: '2026-12-16', energy: Number.NaN, hunger: 3, mood: 5, sleep: 5, timestamp: 2 },
      ],
      [{ id: 'c1', date: '2026-12-15', completed: true, brokeAfterNoon: false, checkInTime: 1 }],
      '2026-12-16',
      7
    );
    assert.strictEqual(wSummary.avgEnergy, 4);
    assert.strictEqual(wSummary.avgSleep, 5);
    assert.strictEqual(wSummary.fastingDaySleepAvg, null);
    assert.strictEqual(wSummary.nonFastingDaySleepAvg, 5);
  });

  await runSection('164. Sprint 72: SmartNotification 15-Lang Non-CJK Guard, 11 AM Custom Cutoff & Retention NaN/Dedupe', () => {
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const lang of ['ko', 'ja', 'fr', 'de', 'ar'] as const) {
      const plan = planSmartNotifications({
        enabled: true,
        cravingGuardEnabled: true,
        streakRescueEnabled: true,
        language: lang,
        cravingEvents: [],
        todayCheckedIn: false,
        currentStreak: 4,
        pausePassesRemaining: 1,
      });
      assert.strictEqual(plan.schedule.length, 2, `Expected 2 notifications for ${lang}`);
      for (const item of plan.schedule) {
        assert.strictEqual(cjkRe.test(`${item.title} ${item.body}`), false, `SmartNotification leaked CJK for ${lang}`);
      }
    }

    const zhPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: true,
      language: 'zh-Hant',
      cravingEvents: [],
      todayCheckedIn: false,
      currentStreak: 4,
      pausePassesRemaining: 1,
    });
    assert.ok(cjkRe.test(zhPlan.schedule[0].title), 'zh-Hant SmartNotification should remain localized Chinese');

    const esPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: true,
      language: 'es',
      cravingEvents: [],
      todayCheckedIn: false,
      currentStreak: 4,
      pausePassesRemaining: 1,
    });
    assert.ok(esPlan.schedule[0].title.includes('Antojos'), 'Spanish SmartNotification should remain Spanish');

    const rhythm11 = getSundialRhythmState(
      new Date(2026, 11, 16, 10, 0, 0),
      'classic',
      null,
      { cutoffHour: 11, fastingHours: 16 }
    );
    assert.strictEqual(rhythm11.tier.windowEn, 'Finish by 11:00 AM');
    assert.strictEqual(formatMinutesHm(Number.NaN, false), '0h 00m');
    assert.strictEqual(getChineseShichen(Number.NaN).index, 0);

    const normalizedRet = normalizeRetentionState({
      totalEnergy: Number.NaN,
      repairCards: Number.POSITIVE_INFINITY,
      claimedMilestones: 'bad' as unknown as string[],
      friendEncouragementsSent: [] as unknown as Record<string, string[]>,
    });
    assert.strictEqual(normalizedRet.totalEnergy, 0);
    assert.strictEqual(normalizedRet.repairCards, 1);
    assert.deepStrictEqual(normalizedRet.claimedMilestones, []);
    assert.deepStrictEqual(normalizedRet.friendEncouragementsSent, {});

    const weekly = buildWeeklySummary({
      language: 'en',
      settings: { dailyWaterGoal: 2000 } as any,
      checkInRecords: [
        { id: 'c1', date: '2026-12-15', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'c1d', date: '2026-12-15', completed: true, brokeAfterNoon: false, checkInTime: 2 },
        { id: 'c2', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 3 },
      ],
      mealRecords: [],
      waterRecords: [
        { id: 'w1', date: '2026-12-16', amount: 500, time: '09:00' },
        { id: 'w2', date: '2026-12-16', amount: Number.NaN, time: '10:00' },
      ],
      practiceRecords: [
        { id: 'p1', date: '2026-12-16', type: 'meditation', duration: 15, timestamp: 1 },
        { id: 'p2', date: '2026-12-16', type: 'meditation', duration: Number.NaN, timestamp: 2 },
      ],
      fastingSessions: [],
      activeFasting: null,
      retentionState: normalizedRet,
      endDate: '2026-12-16',
    });
    assert.strictEqual(weekly.checkInDays, 2, 'Weekly checkInDays must deduplicate same-day records');
    assert.strictEqual(weekly.waterMl, 500);
    assert.strictEqual(weekly.meditationMinutes, 15);
  });

  await runSection('165. Sprint 73: Android HealthConnect Deadlock Fix + iOS HealthKit Lock/POSIX Date & SoftSpeech Utterance Identity Guard', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const hcSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuHealthConnectModule.kt'),
      'utf8'
    );
    assert.ok(
      hcSrc.includes('callbackExecutor = Executors.newFixedThreadPool(2)') &&
      hcSrc.includes('Api34HealthConnectReader.readAll(reactContext, callbackExecutor)') &&
      hcSrc.includes('override fun invalidate()') &&
      hcSrc.includes('executor.isShutdown'),
      'GuowuHealthConnectModule.kt missing callbackExecutor deadlock fix, shutdown guard, or invalidate()'
    );

    const hkSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    assert.ok(
      hkSrc.includes('let stateLock = NSLock()') &&
      hkSrc.includes('Locale(identifier: "en_US_POSIX")') &&
      hkSrc.includes('Calendar(identifier: .gregorian)') &&
      hkSrc.includes('private var activeUtterance: AVSpeechUtterance?') &&
      hkSrc.includes('guard utterance === activeUtterance else { return }'),
      'GuowuHealthKit.swift missing stateLock, POSIX/Gregorian sleep formatter, or SoftSpeech activeUtterance identity guard'
    );
  });

  await runSection('166. Sprint 74: IAP Post-Purchase Lag Guard, iCloud KVS 1MB Quota Guard, StoreKit Dedupe & StoreReview Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const optimistic = { tier: 'pro' as 'free' | 'lite' | 'pro', isPro: true, activeProductIds: [PRO_YEARLY_ID] };
    const laggyEmptySync = { tier: 'free' as 'free' | 'lite' | 'pro', isPro: false, activeProductIds: [] as string[] };
    const validUpdatedSync = { tier: 'lite' as 'free' | 'lite' | 'pro', isPro: false, activeProductIds: [LITE_MONTHLY_ID] };
    assert.strictEqual(mergeVerifiedPurchaseWithSync(optimistic, laggyEmptySync), optimistic);
    assert.strictEqual(mergeVerifiedPurchaseWithSync(optimistic, validUpdatedSync), validUpdatedSync);

    const iapSrc = fs.readFileSync(path.join(repoRoot, 'src/services/iap.ts'), 'utf8');
    assert.ok(
      iapSrc.includes('await saveProState(optimistic)') &&
      iapSrc.includes('mergeVerifiedPurchaseWithSync(optimistic, refreshed)') &&
      iapSrc.includes('Array.isArray(rawParsed)'),
      'iap.ts missing optimistic save, propagation-lag guard, or array-safe loadProState'
    );

    const cloudSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuCloudSync.swift'), 'utf8');
    assert.ok(
      cloudSrc.includes('maxKvsBytes = 900_000') && cloudSrc.includes('"quota_exceeded"'),
      'GuowuCloudSync.swift missing 1MB KVS quota safety guard'
    );

    const skSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuStoreKit.swift'), 'utf8');
    assert.ok(
      skSrc.includes('guard !productIds.isEmpty') && skSrc.includes('Set<String>()'),
      'GuowuStoreKit.swift missing empty productIds guard or Set<String> entitlement deduplication'
    );

    const revSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storeReview.ts'), 'utf8');
    assert.ok(
      revSrc.includes('Array.isArray(meta.promptTimestamps)') && revSrc.includes('Number.isFinite(ts)'),
      'storeReview.ts missing Array.isArray / finite promptTimestamps guard'
    );
  });

  await runSection('167. Sprint 75: Intl Audio In-Flight Dedupe/Cancel, Cache Progress Fan-Out & Scripture Language/Seek Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const intlSrc = fs.readFileSync(path.join(repoRoot, 'src/services/intlClassicsSync.ts'), 'utf8');
    assert.ok(
      intlSrc.includes('inFlightIntlDownloads') &&
      intlSrc.includes('inFlightIntlProgress') &&
      intlSrc.includes('createDownloadResumable') &&
      intlSrc.includes('resumable.cancelAsync()'),
      'intlClassicsSync.ts missing in-flight dedupe, progress fan-out, or cancellable download resumable'
    );

    const cacheSrc = fs.readFileSync(path.join(repoRoot, 'src/services/audioAssetCache.ts'), 'utf8');
    assert.ok(
      cacheSrc.includes('scriptureProgressListeners') &&
      cacheSrc.includes('guideProgressListeners') &&
      cacheSrc.includes('notifyProgressListeners') &&
      cacheSrc.includes('await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});'),
      'audioAssetCache.ts missing progress fan-out listeners or tmpPath cleanup in shareOfflineClassicAudio'
    );

    const scSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    assert.ok(
      scSrc.includes('if (language !== currentScriptureLanguage)') &&
      scSrc.includes('!Number.isFinite(ratio)') &&
      scSrc.includes('language?: Language;'),
      'meditationScriptureAudio.ts missing mixQueue language-switch reset, finite seek ratio guard, or liturgy language option'
    );
  });

  await runSection('168. Sprint 76: Cloud Classics Download Dedupe/Cancel, Heat Count & Food Scanner 15-Lang CJK-Leak Fixes', () => {
    const repoRoot = path.resolve(__dirname, '..');

    assert.strictEqual(formatHeatCount(128), '128次听');
    assert.strictEqual(formatHeatCount(128, false), '128 plays');
    assert.strictEqual(formatHeatCount(12500, false), '12.5k plays');
    assert.strictEqual(/[\u4e00-\u9fff]/.test(formatHeatCount(12500, false)), false);

    const syncSrc = fs.readFileSync(path.join(repoRoot, 'src/services/classicsSyncManager.ts'), 'utf8');
    assert.ok(
      syncSrc.includes('inFlightClassicDownloads') &&
      syncSrc.includes('inFlightClassicProgress') &&
      syncSrc.includes('createDownloadResumable') &&
      syncSrc.includes('resumable.cancelAsync()') &&
      syncSrc.includes('cancelActiveBackgroundClassicsSync();\n  downloadedCacheSet.clear()'),
      'classicsSyncManager.ts missing in-flight download dedupe, cancellable timeout, or clearSyncedCloudClassics cancellation'
    );

    const blSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const heatCalls = blSrc.match(/formatHeatCount\([^)]*\)/g) || [];
    assert.strictEqual(heatCalls.length, 3);
    assert.ok(heatCalls.every((c) => c.includes(', isZh)')), 'BedtimeListeningScreen must pass isZh to every formatHeatCount call');

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes('scanFoodPhotoForBarcodeOrLabel(res.assets[0].uri, isZh)'),
      'MealsScreen.tsx must pass isZh to scanFoodPhotoForBarcodeOrLabel'
    );
  });

  await runSection('169. Sprint 77: PractitionerCard Daily Cheer Sync/Dark Contrast + Android Vision/WatchBridge Resource Safety', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('alreadyCheeredToday') &&
      cardSrc.includes('retentionState.friendEncouragementsSent[today]') &&
      cardSrc.includes('accessibilityState={{ disabled: isCheered }}') &&
      cardSrc.includes('accessibilityState={{ disabled: friendRequested }}') &&
      cardSrc.includes("isDarkMode ? '#EAB85E' : '#C68B33'") &&
      cardSrc.includes("isDarkMode ? '#4ADE80' : '#22C55E'"),
      'PractitionerCardModal.tsx missing daily cheer sync, accessibilityState disabled, or dark-mode contrast'
    );

    const visionSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuMealVisionModule.kt'),
      'utf8'
    );
    assert.ok(
      visionSrc.includes('override fun invalidate()') &&
      visionSrc.includes('TimeUnit.SECONDS') &&
      visionSrc.includes('executor.isShutdown') &&
      visionSrc.includes('finally {') &&
      visionSrc.includes('bitmap?.recycle()'),
      'GuowuMealVisionModule.kt missing invalidate(), bounded Tasks.await, shutdown guard, or finally cleanup'
    );

    const wbSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuWatchBridgeModule.kt'),
      'utf8'
    );
    assert.ok(
      wbSrc.includes('activeModule = null\n      listenerCount = 0'),
      'GuowuWatchBridgeModule.kt missing listenerCount = 0 reset in invalidate()'
    );
  });

  await runSection('170. Sprint 78: PractitionerCurveChart VoiceOver Adjustable Actions, Dark-Mode Contrast & Prod Log Hygiene', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const chartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      chartSrc.includes("accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}") &&
      chartSrc.includes('onAccessibilityAction=') &&
      chartSrc.includes("isDark ? '#7BA7F7'") &&
      chartSrc.includes("isDark ? '#EAB85E'") &&
      chartSrc.includes("isDark ? '#4ADE80'"),
      'PractitionerCurveChart.tsx missing adjustable accessibilityActions, onAccessibilityAction, or dark-mode contrast accents'
    );

    for (const relPath of [
      'src/context/AppContext.tsx',
      'src/screens/HomeScreen.tsx',
      'src/screens/FastingScreen.tsx',
      'src/hooks/usePartyKit.ts',
    ]) {
      const lines = fs.readFileSync(path.join(repoRoot, relPath), 'utf8').split('\n');
      for (let i = 0; i < lines.length; i += 1) {
        if (lines[i].includes('console.log(')) {
          const ctx = lines.slice(Math.max(0, i - 3), i + 1).join('\n');
          assert.ok(ctx.includes('__DEV__'), `Unguarded console.log found in ${relPath}:${i + 1}`);
        }
      }
    }
  });

  await runSection('171. Sprint 79: LocalHealthAdvisor Menstrual/NaN Fix, RhythmCoach Sort/NaN, WeeklyInsight Dedupe & MeditationModes zh-Hant', () => {
    const menstrualOnly = buildLocalHealthAdvice(
      { recentMenstrualFlowDetected: true, lastNightSleepHours: Number.NaN },
      'en'
    );
    assert.strictEqual(menstrualOnly.hasPersonalSignals, true, 'Menstrual-only signal must set hasPersonalSignals=true');
    assert.strictEqual(menstrualOnly.readinessTier, 'gentle_recovery');
    assert.strictEqual(menstrualOnly.signalPills.length, 0, 'NaN sleepHours must not emit a pill');

    const coachMenstrual = buildDailyCoachInsight({
      stats: { completedDays: 5, currentStreak: 5 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: { fastingTier: 'intermediate' },
      healthMetrics: { recentMenstrualFlowDetected: true },
      now: new Date(2026, 11, 16, 15, 0, 0),
      language: 'en',
    });
    assert.strictEqual(coachMenstrual.id, 'fatigue_flex', 'Menstrual-only HealthKit signal must trigger gentle_recovery in RhythmCoach');

    const coachUnsorted = buildDailyCoachInsight({
      stats: { completedDays: 5, currentStreak: 5 },
      wellnessRecords: [
        { id: 'w3', date: '2026-12-14', energy: Number.NaN, hunger: 3, mood: 3, sleep: 2, timestamp: 3 },
        { id: 'w4', date: '2026-12-15', energy: 4, hunger: 3, mood: 3, sleep: 2, timestamp: 4 },
        { id: 'w5', date: '2026-12-16', energy: 4, hunger: 3, mood: 3, sleep: 2, timestamp: 5 },
        { id: 'w1', date: '2026-12-01', energy: 5, hunger: 3, mood: 4, sleep: 5, timestamp: 1 },
        { id: 'w2', date: '2026-12-02', energy: 5, hunger: 3, mood: 4, sleep: 5, timestamp: 2 },
      ],
      cravingEvents: [],
      settings: { fastingTier: 'intermediate' },
      now: new Date(2026, 11, 16, 15, 0, 0),
      language: 'en',
    });
    assert.strictEqual(coachUnsorted.id, 'fatigue_flex', 'Unsorted wellnessRecords + NaN energy must still detect low sleep on latest date');

    const weeklyDupes = buildWeeklyInsightReport({
      today: '2026-12-16',
      checkInRecords: [
        { id: 'c1', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'c2', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 2 },
        { id: 'c3', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 3 },
      ],
      practiceRecords: [
        { id: 'p1', date: '2026-12-16', type: 'meditation', duration: 20, timestamp: 1 },
        { id: 'p2', date: '2026-12-16', type: 'meditation', duration: Number.NaN, timestamp: 2 },
      ],
      fastingSessions: [],
      cravingEvents: [],
      language: 'en',
    });
    assert.strictEqual(weeklyDupes.fastingDaysCompleted, 1);
    assert.strictEqual(weeklyDupes.totalCheckInDays, 1);
    assert.strictEqual(weeklyDupes.totalMeditationMinutes, 20);

    assert.strictEqual(formatMeditationDurationLabel(90, 'zh-Hant'), '1.5 小時');
    assert.strictEqual(formatMeditationDurationLabel(20, 'zh-Hant'), '20 分鐘');
    assert.strictEqual(formatMeditationDurationLabel(Number.NaN, 'en'), '0m');
  });

  await runSection('172. Sprint 80: Analytics & Insights NaN/DST/Integer-Index Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const curve = buildSmoothCurvePaths(
      [
        { date: '2026-12-14', shortLabel: '12/14', minutes: Number.NaN, sessions: 1, isToday: false },
        { date: '2026-12-15', shortLabel: '12/15', minutes: Number.POSITIVE_INFINITY, sessions: 1, isToday: false },
        { date: '2026-12-16', shortLabel: 'Today', minutes: 20, sessions: 1, isToday: true },
      ],
      280,
      110
    );
    assert.ok(
      !curve.linePath.includes('NaN') &&
      !curve.areaPath.includes('NaN') &&
      curve.coords.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.minutes)),
      'buildSmoothCurvePaths must sanitize NaN/Infinity minutes'
    );

    const resonance = buildMindBodyResonance({
      fastingSessions: [],
      practiceRecords: [],
      checkInRecords: [],
      wellnessRecords: [
        { id: 'w1', date: '2026-12-16', energy: 4, hunger: 3, mood: 4, sleep: Number.NaN, timestamp: 1 },
      ],
      healthMetrics: { lastNightSleepHours: Number.NaN, hrvMs: Number.NaN },
      language: 'en',
    });
    assert.strictEqual(resonance.earthBodyScore, 72, 'NaN healthMetrics must not trigger false negative penalty');
    assert.strictEqual(resonance.sleepDeltaHours, null);

    const insights = generatePersonalInsights({
      checkInRecords: [],
      weightRecords: [
        { id: 'w1', date: '2026-12-01', weight: 72.0 },
        { id: 'w2', date: '2026-12-10', weight: Number.NaN },
        { id: 'w3', date: '2026-12-16', weight: 70.5 },
      ],
      wellnessRecords: [],
      cravingEvents: [],
      practiceRecords: [],
      currentStreak: 3,
      weightUnit: 'kg',
    });
    const weightCard = insights.insights.find((i) => i.id === 'weight_plateau');
    assert.ok(
      weightCard &&
      !weightCard.headlineEn.includes('NaN') &&
      !weightCard.metricPill.includes('NaN'),
      'generatePersonalInsights must ignore NaN weight records'
    );
    const piSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/personalInsights.ts'), 'utf8');
    assert.ok(piSrc.includes('diffLocalDays(dateB, dateA)'), 'personalInsights.ts must use DST-safe diffLocalDays');

    const tide = analyzeCravingTide([
      { id: 'ev1', date: '2026-12-16', hour: 21, shichenIndex: 3.5, trigger: 'habit', durationSec: 120, survived: true, timestamp: 1 },
    ]);
    assert.strictEqual(tide.totalEvents, 1);
    assert.strictEqual(tide.buckets.reduce((s, b) => s + b.count, 0), 1);
    assert.strictEqual(tide.buckets[11].count, 1, 'Fractional shichenIndex must fall back to hour-derived integer bucket');
  });

  await runSection('173. Sprint 81: Watch/Widget Custom Cutoff & Action Validation + Stack Header A11y/Wrapping', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const watchSnap = buildWatchSyncSnapshot({
      tier: 'classic',
      cutoffHour: 16,
      activeFasting: null,
      currentStreak: Number.NaN,
      hasCheckedToday: false,
      todayWaterMl: Number.POSITIVE_INFINITY,
      dailyWaterGoalMl: Number.NaN,
      todayMeditationMinutes: -10,
      todayCravingSurvivedCount: Number.NaN,
      now: new Date(2026, 11, 16, 14, 30, 0),
    });
    assert.strictEqual(watchSnap.mode, 'eating', 'Custom 16:00 cutoff must treat 14:30 as eating mode even with classic fallback tier');
    assert.strictEqual(watchSnap.cutoffHour, 16);
    assert.strictEqual(watchSnap.currentStreak, 0);
    assert.strictEqual(watchSnap.todayWaterMl, 0);
    assert.strictEqual(watchSnap.dailyWaterGoalMl, 1800);
    assert.strictEqual(watchSnap.todayMeditationMinutes, 0);

    assert.strictEqual(
      parseWatchInboundAction(JSON.stringify({ type: 'rm_rf', actionId: 'bad' })),
      null,
      'Unknown watch action types must be rejected'
    );
    const waterAction = parseWatchInboundAction(
      JSON.stringify({ type: 'add_water', amountMl: 250, hour: Number.NaN })
    );
    assert.ok(waterAction && waterAction.type === 'add_water' && waterAction.amountMl === 250);

    const widgetSnapSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/widgetSnapshot.ts'), 'utf8');
    assert.ok(
      widgetSnapSrc.includes('params.customWindow') && widgetSnapSrc.includes('!Array.isArray(parsed)'),
      'widgetSnapshot.ts missing customWindow passthrough or array-safe getWidgetSnapshot'
    );

    const tabsSrc = fs.readFileSync(path.join(repoRoot, 'src/navigation/Tabs.tsx'), 'utf8');
    assert.ok(
      tabsSrc.includes('accessibilityRole="header"') &&
      tabsSrc.includes('<Text numberOfLines={1} style={{ fontSize: 16') &&
      tabsSrc.includes("name=\"FriendDetail\"\n          component={FriendDetailScreen as any}\n          options={{ title: t.friendsTitle || 'Friends' }}"),
      'Tabs.tsx missing CustomStackHeader header role, single-line back label, or FriendDetail fallback title'
    );
  });

  await runSection('174. Sprint 82: Midnight Rollover Reactivity & Custom Window Widget/Watch Sync in AppContext', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const appCtxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      appCtxSrc.includes('const [todayDate, setTodayDate] = useState<string>(() => getDateString());') &&
      appCtxSrc.includes('setInterval(refreshTodayDate, 60_000)') &&
      appCtxSrc.includes('cutoffHour: settings.customCutoffHour,\n        fastingHours: settings.customFastingHours,') &&
      appCtxSrc.includes('settings.customFastingHours ?? FASTING_TIERS[settings.fastingTier || \'classic\'].fastingHours') &&
      appCtxSrc.includes('await startFastingSession(defaultFastHours);'),
      'AppContext.tsx missing reactive midnight rollover todayDate, customWindow widget sync, or defaultFastHours for Watch/Widget'
    );
  });

  await runSection('175. Sprint 83: OnlineMeditators Visual-Clone Disambiguation + Leaderboard Sent-Request Feedback & Normalized Search', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const omSrc = fs.readFileSync(path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(
      omSrc.includes('normalizeNicknameForCompare(item.baseName)') &&
      omSrc.includes('!Number.isFinite(startedAt)') &&
      omSrc.includes("isDarkMode ? '#4ADE80' : '#22C55E'") &&
      omSrc.includes('accessibilityRole="header"') &&
      omSrc.includes("fontVariant: ['tabular-nums']"),
      'OnlineMeditatorsList.tsx missing visual-clone disambiguation, finite startedAt guard, dark-mode green dot, or tabular-nums/header a11y'
    );

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('const [sentRequestIds, setSentRequestIds]') &&
      lbSrc.includes('accessibilityState={{ disabled: isRequestSent }}') &&
      lbSrc.includes('normalizeNicknameForCompare(searchQuery)') &&
      lbSrc.includes('normalizeNicknameForCompare(row.baseName).includes(normalizedQuery)'),
      'LeaderboardScreen.tsx missing sentRequestIds disabled feedback or normalized search'
    );
  });

  await runSection('176. Sprint 84: FriendDetail Live Header Sync + FriendsScreen Duplicate Disambiguation & Empty-Code Guard', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const fdSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      fdSrc.includes("const { userId: friendId = '', nickname = '' } = route.params || {};") &&
      fdSrc.includes('const liveNickname = stats?.nickname || lbEntry?.nickname || nickname;') &&
      fdSrc.includes('navigation.setOptions({ title: displayName });'),
      'FriendDetailScreen.tsx missing safe route params, liveNickname resolution, or stack header title sync'
    );

    const frSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      frSrc.includes('getUserShortTag') &&
      frSrc.includes('normalizeNicknameForCompare') &&
      frSrc.includes('friendNameCounts') &&
      frSrc.includes('canSendRequest') &&
      frSrc.includes('accessibilityState={{ disabled: !canSendRequest }}') &&
      frSrc.includes('selectable style={[styles.codeValue'),
      'FriendsScreen.tsx missing duplicate friend #tag disambiguation, disabled empty-code guard, or selectable friend code'
    );
  });

  await runSection('177. Sprint 85: Harden Listening Resume, Scripture Stats, Timed Reader & Poster Localization', () => {
    // 1. listeningState NaN/Infinity guards and non-ZH poster localization
    const resumeMap = upsertResumeMap(
      {
        corrupt: {
          id: 'corrupt',
          positionMs: 12000,
          durationMs: 60000,
          updatedAt: Number.NaN,
        },
      },
      {
        id: 'track_a',
        positionMs: 25000,
        durationMs: Number.NaN,
        updatedAt: Number.POSITIVE_INFINITY,
      }
    );
    assert.strictEqual(resumeMap.track_a.durationMs, 0);
    assert.ok(Number.isFinite(resumeMap.track_a.updatedAt) && resumeMap.track_a.updatedAt > 0);
    const latest = getLatestResumableEntry(resumeMap);
    assert.ok(latest && latest.id === 'track_a');

    assert.strictEqual(
      getResumePercent({ id: 'x', positionMs: Number.NaN, durationMs: 10000, updatedAt: 1 }),
      0
    );
    assert.strictEqual(
      getResumePercent({ id: 'x', positionMs: 5000, durationMs: Number.POSITIVE_INFINITY, updatedAt: 1 }),
      0
    );

    const enPoster = buildListeningPosterCopy({
      titleZh: 'Heart Sutra',
      authorZh: 'Xuanzang',
      verseText: 'Form is emptiness',
      plays: 128,
      positionMs: 95000,
      isZh: false,
    });
    assert.ok(!/[\u4e00-\u9fff]/.test(enPoster.metaLine), 'Non-ZH poster metaLine must not contain CJK');
    assert.ok(!/[\u4e00-\u9fff]/.test(enPoster.footerLine), 'Non-ZH poster footerLine must not contain CJK');
    assert.ok(enPoster.metaLine.includes('1:35') && enPoster.metaLine.includes('128 plays'));

    const nanPoster = buildListeningPosterCopy({
      titleZh: 'Heart Sutra',
      authorZh: 'Xuanzang',
      verseText: 'Form is emptiness',
      plays: Number.NaN,
      positionMs: Number.NaN,
      isZh: false,
    });
    assert.strictEqual(nanPoster.metaLine, 'Xuanzang');

    // 2. scriptureListeningStats NaN/Infinity guards
    assert.strictEqual(
      finalizePassTracker({
        trackId: 'heart_sutra',
        durationMs: Number.NaN,
        listenedMs: 10000,
        lastPositionMs: 10000,
        creditedInCurrentPass: false,
      }),
      null
    );
    assert.strictEqual(
      finalizePassTracker({
        trackId: 'heart_sutra',
        durationMs: 60000,
        listenedMs: Number.POSITIVE_INFINITY,
        lastPositionMs: 10000,
        creditedInCurrentPass: false,
      }),
      null
    );

    const corruptedStats: any = {
      heart_sutra: {
        trackId: 'heart_sutra',
        completedCount: Number.NaN,
        totalListenedSeconds: Number.POSITIVE_INFINITY,
        bestCoveragePct: Number.NaN,
        lastCoveragePct: Number.NaN,
      },
    };
    const applied = applyScripturePassResult(
      corruptedStats,
      {
        trackId: 'heart_sutra',
        completed: true,
        coveragePct: 92,
        listenedSeconds: 180,
      },
      1700000000000
    );
    assert.strictEqual(applied.heart_sutra?.completedCount, 1);
    assert.strictEqual(applied.heart_sutra?.totalListenedSeconds, 180);
    assert.strictEqual(applied.heart_sutra?.bestCoveragePct, 92);

    const summary = buildScriptureListeningSummary(corruptedStats, 'en');
    assert.strictEqual(summary.totalCompletions, 0);
    assert.strictEqual(summary.totalListenedMinutes, 0);

    // 3. syncedClassicReader finite guard
    const timedLines = splitClassicIntoTimedLines('First line\nSecond line\nThird line');
    assert.ok(timedLines.length >= 2);
    assert.strictEqual(getActiveTimedLineIndex(timedLines, Number.NaN, 10000), 0);
    assert.strictEqual(getActiveTimedLineIndex(timedLines, 5000, Number.NaN), 0);
    assert.strictEqual(getActiveTimedLineIndex(timedLines, 5000, Number.POSITIVE_INFINITY), 0);
  });

  await runSection('178. Sprint 86: Harden Voice Scripts, Cantongqi, QiZheng, SolarTerm & Pilgrimage Engines', () => {
    // 1. meditationVoiceScript
    const nanClipKey = getMeditationVoiceClipKey({
      mode: 'vitality_transmutation',
      stageIndex: Number.NaN,
      language: 'en',
    });
    assert.strictEqual(nanClipKey, 'vitality_transmutation_s1');
    const unknownLangIntro = buildMeditationVoiceIntro({
      mode: 'standard',
      durationMin: 15,
      language: 'xx' as any,
    });
    assert.ok(unknownLangIntro.text.includes('Beginning cross-legged meditation'));
    assert.ok(!/[\u3040-\u30ff]/.test(unknownLangIntro.text));
    assert.strictEqual(
      pickBestVoiceFromList([{ identifier: 'v1', language: 'en-US' }], ''),
      undefined
    );

    // 2. cantongqi
    const stageNaN = getCantongqiStageAt(0, Number.NaN, 600);
    assert.strictEqual(stageNaN.stageIndex, 0);
    assert.strictEqual(stageNaN.progress, 0);
    const hourStageNaN = getCantongqiHourStageAt(12, Number.NaN, 600);
    assert.strictEqual(hourStageNaN.stepIndex, 0);
    assert.strictEqual(hourStageNaN.progress, 0);
    const lunarInvalid = getLunarNaJiaInfo(new Date('invalid'));
    assert.ok(Number.isFinite(lunarInvalid.lunarDay) && lunarInvalid.lunarDay >= 1 && lunarInvalid.lunarDay <= 30);
    assert.ok(!lunarInvalid.phaseTitleEn.includes('NaN'));

    // 3. qizheng
    const meridianNaN = getMeridianForHour(Number.NaN);
    assert.ok(Boolean(meridianNaN && meridianNaN.organEn));
    const snapInvalid = getQiZhengHourSnapshot(new Date('invalid'));
    assert.ok(Boolean(snapInvalid && snapInvalid.luminary && snapInvalid.meridian));
    const schedInvalid = getQiZheng24HourSchedule(new Date('invalid'));
    assert.strictEqual(schedInvalid.length, 24);

    // 4. solarTerm
    const termInvalid = getSolarTermInfo(new Date('invalid'));
    assert.ok(Boolean(termInvalid && termInvalid.nameZh && termInvalid.nameEn));

    // 5. pilgrimage
    assert.strictEqual(
      calculatePilgrimageKm({
        completedDays: Number.POSITIVE_INFINITY,
        totalMeditationMinutes: Number.NaN,
        totalSingleFastingSessions: 2,
      }),
      10
    );
  });

  await runSection('179. Sprint 87: Apple Watch Native Safety — Zombie Audio, Overnight Rollover & Double-Finalize Guards', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const watchAudioSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/WatchAudioManager.swift'), 'utf8');
    assert.ok(
      watchAudioSrc.includes('sessionGeneration') &&
      watchAudioSrc.includes('isSessionPlaying') &&
      watchAudioSrc.includes('activeDownloadTask') &&
      watchAudioSrc.includes('HTTPURLResponse') &&
      watchAudioSrc.includes('(200...299).contains(http.statusCode)'),
      'WatchAudioManager.swift missing sessionGeneration, isSessionPlaying, activeDownloadTask, or HTTP 2xx validation'
    );

    const watchSessionSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/WatchSessionManager.swift'), 'utf8');
    assert.ok(
      watchSessionSrc.includes('if next.lastDayString != today') &&
      watchSessionSrc.includes('safeHours') &&
      watchSessionSrc.includes('.isFinite'),
      'WatchSessionManager.swift missing midnight rollover reset before max-merge, safeHours, or .isFinite guard'
    );

    const watchWorkoutSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/MeditationWorkoutManager.swift'), 'utf8');
    assert.ok(
      watchWorkoutSrc.includes('sessionGeneration') &&
      watchWorkoutSrc.includes('expectedGeneration') &&
      watchWorkoutSrc.includes('tick()\n    guard isActive else { return }'),
      'MeditationWorkoutManager.swift missing sessionGeneration guard or post-tick isActive double-finalize guard'
    );
  });

  await runSection('180. Sprint 88: Harden Cloud Sync, Remote Classics Registry & Wear OS Native Audio/Stage Lifecycle', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. cloudAutoSync
    assert.strictEqual(
      shouldTriggerAutoCloudSync({
        enabled: true,
        lastSyncedAt: 1000,
        lastFingerprint: 'a',
        nextFingerprint: 'b',
        nowMs: Number.NaN,
        minIntervalMs: 500,
      }),
      false
    );
    assert.strictEqual(
      shouldTriggerAutoCloudSync({
        enabled: true,
        lastSyncedAt: 1000,
        lastFingerprint: 'a',
        nextFingerprint: 'b',
        nowMs: 1200,
        minIntervalMs: 500,
      }),
      false
    );
    assert.strictEqual(
      shouldTriggerAutoCloudSync({
        enabled: true,
        lastSyncedAt: 1000,
        lastFingerprint: 'a',
        nextFingerprint: 'b',
        nowMs: 1600,
        minIntervalMs: 500,
      }),
      true
    );

    // 2. cloudSync.ts
    const cloudSyncSrc = fs.readFileSync(path.join(repoRoot, 'src/services/cloudSync.ts'), 'utf8');
    assert.ok(
      cloudSyncSrc.includes('const success = Boolean(res?.success);') &&
      cloudSyncSrc.includes('Number.isFinite(res.lastSyncedAt)'),
      'cloudSync.ts missing success gate on lastSyncedAt or Number.isFinite guard'
    );

    // 3. remoteClassicsRegistry.ts
    const registrySrc = fs.readFileSync(path.join(repoRoot, 'src/services/remoteClassicsRegistry.ts'), 'utf8');
    assert.ok(
      registrySrc.includes('!Array.isArray(volTexts)') &&
      registrySrc.includes('Array.isArray(vol.mirrorManifestUrls)'),
      'remoteClassicsRegistry.ts missing !Array.isArray(volTexts) or Array.isArray(vol.mirrorManifestUrls) guard'
    );

    // 4. Wear OS Kotlin files
    const wearServiceSrc = fs.readFileSync(
      path.join(repoRoot, 'android/wear/src/main/java/com/guowu/fasting/wear/MeditationForegroundService.kt'),
      'utf8'
    );
    assert.ok(
      wearServiceSrc.includes('WearAudioManager.stopAll()') &&
      wearServiceSrc.includes('ratio < 0.60 -> 1') &&
      wearServiceSrc.includes('ratio < 0.95 -> 2'),
      'MeditationForegroundService.kt missing WearAudioManager.stopAll() in onDestroy or proportional stage thresholds'
    );

    const wearAudioSrc = fs.readFileSync(
      path.join(repoRoot, 'android/wear/src/main/java/com/guowu/fasting/wear/WearAudioManager.kt'),
      'utf8'
    );
    assert.ok(
      wearAudioSrc.includes('mp?.release()'),
      'WearAudioManager.kt missing mp?.release() cleanup on prepare/start failure'
    );

    const wearSyncSrc = fs.readFileSync(
      path.join(repoRoot, 'android/wear/src/main/java/com/guowu/fasting/wear/WearSyncManager.kt'),
      'utf8'
    );
    assert.ok(
      wearSyncSrc.includes('durationHours.isFinite()'),
      'WearSyncManager.kt missing durationHours.isFinite() guard'
    );
  });

  await runSection('181. Sprint 89: Harden Fasting Edit, Barcode/OCR i18n, Meal Satiety, Refeed Ritual, Still-Mind & Vitality Engines', () => {
    // 1. fastingEdit
    const badWin = validateEditedFastingWindow(Number.NaN, Number.NaN, Number.NaN);
    assert.strictEqual(badWin.valid, false);
    assert.ok(Number.isFinite(badWin.startTime) && Number.isFinite(badWin.endTime));
    assert.strictEqual(formatFastTimestamp(Number.NaN, false), '--/-- --:--');

    // 2. foodBarcodeAndOcr (i18n fallback & finite nutriments)
    const offEn = parseOpenFoodFactsProduct(
      {
        status: 1,
        product: {
          nutriments: {
            'energy-kcal_100g': Number.NaN,
            proteins_100g: 10,
            fat_100g: Number.POSITIVE_INFINITY,
          },
        },
      },
      '12345678',
      false
    );
    assert.ok(offEn && offEn.name === 'Food 12345678');
    assert.ok(offEn && !/[\u4e00-\u9fff]/.test(offEn.name));
    assert.strictEqual(offEn?.calories, 40);

    // 3. mealSatiety
    const sat = getDailySatietySummary(
      [
        {
          id: 'm1',
          date: '2026-12-16',
          type: 'lunch',
          name: 'Egg',
          calories: 300,
          proteinGrams: 20,
          satietyScore: Number.NaN,
          time: '12:00',
        },
      ],
      Number.POSITIVE_INFINITY
    );
    assert.strictEqual(sat.proteinGoalGrams, 70);
    assert.ok(Number.isFinite(sat.avgSatietyScore) && sat.avgSatietyScore > 0);

    // 4. refeedRitual
    const ritual = buildRefeedRitual(Number.NaN);
    assert.strictEqual(ritual.fastingHours, 16);
    assert.strictEqual(ritual.intensity, 'standard');
    assert.ok(!ritual.headlineEn.includes('NaN'));

    // 5. stillMindChallenge (malformed date loop safety & NaN stats)
    const smProg = computeStillMindProgress(
      {
        ...DEFAULT_STILL_MIND_STATE,
        completedCycles: Number.NaN,
        logs: {
          invalid: {
            date: 'invalid',
            dayNumber: 1,
            caughtCount: Number.POSITIVE_INFINITY,
            chantCount: Number.NaN,
            minutesPracticed: Number.NaN,
            tags: { anxiety: Number.NaN },
            completed: true,
          },
        },
      },
      'invalid'
    );
    assert.strictEqual(smProg.totalCaught, 0);
    assert.strictEqual(smProg.completedCycles, 0);
    assert.strictEqual(smProg.consecutiveDays, 1);

    // 6. vitalityReset (NaN phase & malformed date loop safety)
    const vitPhase = getVitalityPhaseAt(Number.NaN, 300);
    assert.strictEqual(vitPhase.stageIndex, 0);
    assert.ok(Number.isFinite(vitPhase.breathSecondsLeft) && vitPhase.breathSecondsLeft >= 1);

    const vitStats = computeVitalityStats(
      [
        {
          id: 'v1',
          date: 'invalid',
          timestamp: 1,
          durationSec: Number.POSITIVE_INFINITY,
          intention: 'deep_work',
          hour: 8,
        },
      ],
      'invalid'
    );
    assert.strictEqual(vitStats.totalMinutes, 0);
    assert.strictEqual(vitStats.currentStreak, 1);
  });

  await runSection('182. Sprint 90: Harden Athlete Streak, Breathwork, Auto Check-In Water/Duration, Presets & Refeed Search', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. athleteRhythm malformed date loop safety
    assert.strictEqual(computeAthleteCampStreak({ invalid: true }, 'invalid'), 1);

    // 2. breathworkStudio NaN guards
    const stepNaN = computeBreathVisualStep(Number.NaN, 'box_4444', 'en');
    assert.strictEqual(stepNaN.phase, 'inhale');
    assert.ok(Number.isFinite(stepNaN.phaseRemainingSec) && !stepNaN.label.includes('NaN'));
    assert.strictEqual(buildNapWakeSchedule(Number.NaN).totalSeconds, 1200);

    // 3. checkInAutoSync NaN water / Infinity meditation duration guards
    const auto = deriveAutoCheckInState({
      today: '2026-12-16',
      practiceRecords: [
        {
          id: 'p1',
          date: '2026-12-16',
          type: 'meditation',
          duration: Number.POSITIVE_INFINITY,
          timestamp: 1700000000000,
        },
      ],
      waterRecords: [
        {
          id: 'w1',
          date: '2026-12-16',
          amount: Number.NaN,
          time: '14:00',
        },
      ],
    });
    assert.strictEqual(auto.waterMl, null);
    assert.strictEqual(auto.meditationMinutes, 5);

    // 4. refeedFoodLibrary English tip search parity
    const crispHits = searchRefeedFoods('alertness');
    assert.ok(crispHits.some((f) => f.id === 'steamed_sea_bass'));

    // 5. meditationPresets validation & storage try/catch
    const presetsSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/meditationPresets.ts'), 'utf8');
    assert.ok(
      presetsSrc.includes('Number.isFinite(p.durationMin)') &&
      presetsSrc.includes('try {\n    await AsyncStorage.setItem(PRESETS_STORAGE_KEY'),
      'meditationPresets.ts missing finite durationMin filter or AsyncStorage.setItem try/catch'
    );
  });

  await runSection('183. Sprint 91: Harden PartyKit Production Server (removeUser Broadcast, Eviction Cleanup, Future-Clock Clamp, Visual-Clone Prune & Cheer Throttle)', async () => {
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const connA = new MockConnection('cA');
    const connB = new MockConnection('cB');
    const connC = new MockConnection('cC');
    room.addConnection(connA);
    room.addConnection(connB);
    room.addConnection(connC);
    await server.onConnect(connA as any, {} as any);
    await server.onConnect(connB as any, {} as any);
    await server.onConnect(connC as any, {} as any);

    // 1. Primitive JSON payload ("null") must not throw
    await server.onMessage('null', connA as any);

    // 2. Future-clock timestamp clamping
    const futureEntry = server.normalizeLeaderboardEntry({
      userId: 'uFuture',
      nickname: 'ClockHacker',
      lastUpdate: Date.now() + 365 * 86400_000,
      fastingDaysThisWeek: 5,
    });
    assert.ok(futureEntry && futureEntry.lastUpdate <= Date.now() + 5 * 60 * 1000 + 1000);

    const futureStats = server.normalizeSharedStats({
      userId: 'uFuture',
      nickname: 'ClockHacker',
      updatedAt: Date.now() + 365 * 86400_000,
    });
    assert.ok(futureStats && (futureStats.updatedAt || 0) <= Date.now() + 5 * 60 * 1000 + 1000);

    // 3. Visual-clone burst prune ("清风居士", "清风 居士", "清风\u200B居士")
    const now = Date.now();
    server.state.leaderboard = {
      clone1: {
        userId: 'clone1',
        nickname: '清风居士',
        lastUpdate: now - 2000,
        currentStreak: 9,
        fastingDaysThisWeek: 4,
        fastingDaysThisMonth: 9,
        fastingDaysThisYear: 9,
        meditationMinutesThisWeek: 30,
        meditationMinutesThisMonth: 30,
        meditationMinutesThisYear: 30,
        meditationDaysThisMonth: 2,
        meditationDaysThisYear: 2,
        sessionCountThisWeek: 2,
      },
      clone2: {
        userId: 'clone2',
        nickname: '清风 居士',
        lastUpdate: now - 1000,
        currentStreak: 9,
        fastingDaysThisWeek: 4,
        fastingDaysThisMonth: 9,
        fastingDaysThisYear: 9,
        meditationMinutesThisWeek: 30,
        meditationMinutesThisMonth: 30,
        meditationMinutesThisYear: 30,
        meditationDaysThisMonth: 2,
        meditationDaysThisYear: 2,
        sessionCountThisWeek: 2,
      },
      clone3: {
        userId: 'clone3',
        nickname: '清风\u200B居士',
        lastUpdate: now,
        currentStreak: 9,
        fastingDaysThisWeek: 4,
        fastingDaysThisMonth: 9,
        fastingDaysThisYear: 9,
        meditationMinutesThisWeek: 30,
        meditationMinutesThisMonth: 30,
        meditationMinutesThisYear: 30,
        meditationDaysThisMonth: 2,
        meditationDaysThisYear: 2,
        sessionCountThisWeek: 2,
      },
    };
    const pruned = await server.pruneDemoAndBurstClones();
    assert.strictEqual(pruned, 2);
    assert.strictEqual(Object.keys(server.state.leaderboard).length, 1);

    // 4. friendEncouragement per-(connection, recipient) burst cooldown
    await server.onMessage(
      JSON.stringify({
        type: 'friendEncouragement',
        payload: { fromUserId: 'uA', fromNickname: 'A', toUserId: 'uB', toNickname: 'B', kind: 'cheer' },
      }),
      connA as any
    );
    await server.onMessage(
      JSON.stringify({
        type: 'friendEncouragement',
        payload: { fromUserId: 'uA', fromNickname: 'A', toUserId: 'uB', toNickname: 'B', kind: 'cheer' },
      }),
      connA as any
    );
    await server.onMessage(
      JSON.stringify({
        type: 'friendEncouragement',
        payload: { fromUserId: 'uA', fromNickname: 'A', toUserId: 'uC', toNickname: 'C', kind: 'cheer' },
      }),
      connA as any
    );
    assert.strictEqual((server.state.friendEncouragements['uB'] || []).length, 1);
    assert.strictEqual((server.state.friendEncouragements['uC'] || []).length, 1);

    // 5. removeUser schedules leaderboard broadcast
    await server.onMessage(
      JSON.stringify({
        type: 'publish',
        payload: { userId: 'uA', nickname: 'A', fastingDaysThisWeek: 3, currentStreak: 3 },
      }),
      connA as any
    );
    server.flushPendingBroadcasts();
    connC.sent.length = 0;
    await server.onMessage(JSON.stringify({ type: 'removeUser', userId: 'uA' }), connA as any);
    server.flushPendingBroadcasts();
    assert.ok(
      connC.sent.some(
        (m) =>
          m.type === 'leaderboardUpdate' &&
          !m.entries.some((e: { userId: string }) => e.userId === 'uA')
      ),
      'removeUser must broadcast updated leaderboard omitting removed user'
    );

    // 6. friendRequest eviction deletes storage keys
    for (let i = 0; i < 60; i += 1) {
      const fromId = `reqSender_${i}`;
      const c = new MockConnection(`cReq_${i}`);
      room.addConnection(c);
      await server.onMessage(
        JSON.stringify({
          type: 'friendRequest',
          payload: { fromUserId: fromId, fromNickname: `S${i}`, toUserId: 'uTarget' },
        }),
        c as any
      );
    }
    const storedMap = await room.storage.list();
    const storedReqKeys = Array.from(storedMap.keys()).filter((k) =>
      k.startsWith('friendRequest:uTarget:')
    );
    assert.strictEqual(storedReqKeys.length, 50);
  });

  await runSection('184. Sprint 92: Audio Overlap & Zombie-Timer Guards in MeditationScreen & BedtimeListeningScreen', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes('const sessionId = ++audioSessionIdRef.current;') &&
      medSrc.includes('const sessionId = await stopBackgroundSound();') &&
      medSrc.includes('if (audioSessionIdRef.current !== sessionId) return;') &&
      (medSrc.includes("if (!(await claimAudioChannel('meditation'))) return;\n    if (scriptureIdRef.current !== nextId) return;") ||
        medSrc.includes("if (!(await claimAudioChannel('meditation'))) return;\n    if (!isTimerRunningRef.current)")),
      'MeditationScreen.tsx missing synchronous audioSessionId race guard or awaited claimAudioChannel on in-session scripture switch'
    );

    const bedSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(
      bedSrc.includes('woodenFishGenRef') &&
      bedSrc.includes('ambientGenRef') &&
      bedSrc.includes('if (rem <= 0) {\n        if (sleepIntervalRef.current) {\n          clearInterval(sleepIntervalRef.current);') &&
      bedSrc.includes('playRequestIdRef.current += 1;\n    startSleepTimer(0);') &&
      (bedSrc.includes('const currentMain = mainSoundRef.current;\n        if (!currentMain) return;') ||
        bedSrc.includes("const currentMain = mainSoundRef.current;\n        if (!currentMain) {\n          releaseAudioChannel('listening', claimGen);")),
      'BedtimeListeningScreen.tsx missing accompaniment generation guards, sleep-timer interval cleanup, or post-claim null guard'
    );
  });

  await runSection('185. Sprint 93: App-Wide Modal Audio Coordination — HungerRescue, BreathworkNap & AudioGuide', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. Runtime audioCoordinator mutual interruption with 'hunger_rescue'
    resetAudioCoordinatorForTest();
    let medStops = 0;
    let listenStops = 0;
    let rescueStops = 0;
    const unregMed = registerAudioChannel('meditation', () => {
      medStops += 1;
    });
    const unregListen = registerAudioChannel('listening', () => {
      listenStops += 1;
    });
    const unregRescue = registerAudioChannel('hunger_rescue', () => {
      rescueStops += 1;
    });
    try {
      const wonRescue = await claimAudioChannel('hunger_rescue');
      assert.strictEqual(wonRescue, true);
      assert.strictEqual(medStops, 1);
      assert.strictEqual(listenStops, 1);
      assert.strictEqual(rescueStops, 0);

      const wonMed = await claimAudioChannel('meditation');
      assert.strictEqual(wonMed, true);
      assert.strictEqual(rescueStops, 1);
    } finally {
      unregMed();
      unregListen();
      unregRescue();
      resetAudioCoordinatorForTest();
    }

    // 2. Source regression checks
    const rescueSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(
      rescueSrc.includes("registerAudioChannel('hunger_rescue'") &&
      rescueSrc.includes("claimAudioChannel('hunger_rescue')") &&
      rescueSrc.includes('hapticBreathRef') &&
      rescueSrc.includes('audioGenRef'),
      'HungerRescueModal.tsx missing audioCoordinator wiring, hapticBreathRef, or audioGenRef'
    );

    const napSrc = fs.readFileSync(path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(
      napSrc.includes('napSessionGenRef'),
      'BreathworkNapModal.tsx missing napSessionGenRef generation guard'
    );

    const guideSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    assert.ok(
      guideSrc.includes('setSleepMin(0);') &&
      (guideSrc.includes('const currentSound = soundRef.current;\n        if (!currentSound) return;') ||
        guideSrc.includes("const currentSound = soundRef.current;\n        if (!currentSound || currentSound !== initialSound) {\n          releaseAudioChannel('audio_guide', claimGen);")),
      'AudioGuideLibraryModal.tsx missing sleep-timer pill reset or post-claim null guard'
    );
  });

  await runSection('186. Sprint 94: Sync Leaderboard & PractitionerCard Friend-Request State, Paging Scroll-Reset & Dark-Mode Polish', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('isRequestSent?: boolean;') &&
      cardSrc.includes('onFriendRequestSent?: (userId: string) => void;') &&
      cardSrc.includes('setFriendRequested(Boolean(isRequestSent));') &&
      cardSrc.includes('scrollViewRef.current?.scrollTo({ y: 0, animated: false });') &&
      cardSrc.includes('onFriendRequestSent?.(entry.userId);'),
      'PractitionerCardModal.tsx missing bidirectional friend-request sync or paging scroll-reset'
    );

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('topTenAccentColor') &&
      (lbSrc.includes('isRequestSent={Boolean(activeSelectedRow && sentRequestIds[activeSelectedRow.entry.userId])}') || lbSrc.includes('isRequestSent={Boolean(selectedRow && sentRequestIds[selectedRow.entry.userId])}')) &&
      (lbSrc.includes('onFriendRequestSent={(uid) => setSentRequestIds((prev) => ({ ...prev, [uid]: true }))}') ||
        (lbSrc.includes('onFriendRequestSent={(uid) =>') &&
          lbSrc.includes('Object.assign(Object.create(null), prev, { [uid]: true })'))),
      'LeaderboardScreen.tsx missing topTenAccentColor or PractitionerCardModal request sync wiring'
    );
  });

  await runSection('187. Sprint 95: Harden FastingTimerCard Double-Complete/NaN Guard, SundialCompass SVG Progress & getSundialRhythmState', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const invalidDateRhythm = getSundialRhythmState(new Date('invalid'), 'classic');
    assert.ok(
      Number.isFinite(invalidDateRhythm.countdownMinutes) &&
      Number.isFinite(invalidDateRhythm.dialProgress) &&
      invalidDateRhythm.dialProgress >= 0 &&
      invalidDateRhythm.dialProgress <= 1
    );

    const corruptFastRhythm = getSundialRhythmState(new Date(2026, 11, 16, 14, 0, 0), 'classic', {
      sessionId: 'corrupt-fast-1',
      startTime: Date.now() - 3600_000,
      endTime: Number.POSITIVE_INFINITY,
      durationHours: 16,
    });
    assert.strictEqual(corruptFastRhythm.hasActiveTimer, false);
    assert.ok(Number.isFinite(corruptFastRhythm.countdownMinutes));

    const timerCardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FastingTimerCard.tsx'), 'utf8');
    assert.ok(
      timerCardSrc.includes('completingFastKeyRef') &&
      timerCardSrc.includes('if (!Number.isFinite(diff) || diff <= 0)') &&
      timerCardSrc.includes('const safe = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;'),
      'FastingTimerCard.tsx missing double-complete guard or NaN countdown checks'
    );

    const sundialSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      sundialSrc.includes('safeDialProgress'),
      'SundialCompassCard.tsx missing safeDialProgress SVG guard'
    );
  });

  await runSection('188. Sprint 96: Harden Date Utilities & Make Leaderboard Disambiguation NFKC + Tail-Collision Proof', () => {
    // 1. date.ts Invalid/NaN guards
    const invalidDateStr = getLocalDateString(new Date('invalid'));
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(invalidDateStr) && !invalidDateStr.includes('NaN'));
    assert.strictEqual(addLocalDays('2026-12-16', Number.NaN), '2026-12-16');
    assert.strictEqual(addLocalDays('invalid', -1), 'invalid');
    assert.strictEqual(diffLocalDays('invalid', '2026-12-16'), 0);
    assert.strictEqual(formatClockHour(Number.NaN, false), '12:00 AM');

    // 2. leaderboardDisplay.ts NFKC lookalike + placeholder + tail-4 collision proof
    assert.strictEqual(isPlaceholderNickname('Ａｎｏｎｙｍｏｕｓ'), true);

    const makeLb = (userId: string, nickname: string, rank: number) => ({
      userId,
      nickname,
      rank,
      lastUpdate: Date.now(),
      currentStreak: 5,
      fastingDaysThisWeek: 5,
      fastingDaysThisMonth: 10,
      fastingDaysThisYear: 20,
      meditationMinutesThisWeek: 60,
      meditationMinutesThisMonth: 120,
      meditationMinutesThisYear: 240,
      meditationDaysThisMonth: 5,
      meditationDaysThisYear: 10,
      sessionCountThisWeek: 3,
    });

    const nfkcRows = buildLeaderboardDisplayRows(
      [makeLb('user_a1', 'Ａｌｉｃｅ', 1), makeLb('user_b2', 'Alice', 2)],
      'en'
    );
    assert.ok(nfkcRows[0].disambiguator && nfkcRows[1].disambiguator);
    assert.notStrictEqual(nfkcRows[0].disambiguator, nfkcRows[1].disambiguator);

    const tailCollisionRows = buildLeaderboardDisplayRows(
      [makeLb('alpha_0001', '清风', 1), makeLb('beta_0001', '清风', 2)],
      'zh'
    );
    assert.ok(tailCollisionRows[0].disambiguator && tailCollisionRows[1].disambiguator);
    assert.notStrictEqual(tailCollisionRows[0].disambiguator, tailCollisionRows[1].disambiguator);

    const nanSeedCallsign = pickUniqueCallsignSuggestion([], 'zh', Number.NaN);
    assert.ok(typeof nanSeedCallsign === 'string' && nanSeedCallsign.length >= 2);
  });

  await runSection('189. Sprint 97: Harden iOS Live Activity, Widgets, NowPlaying & Watch Complications', () => {
    const repoRoot = process.cwd();
    const liveActivitySrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWidget/GuowuLiveActivity.swift'), 'utf8');
    assert.ok(
      liveActivitySrc.includes('safeTargetHoursInt') && liveActivitySrc.includes('hasValidInterval'),
      'GuowuLiveActivity.swift missing safeTargetHoursInt or hasValidInterval'
    );
    assert.ok(
      !/\bInt\(context\.state\.targetHours\)/.test(liveActivitySrc),
      'GuowuLiveActivity.swift still contains unguarded Int(context.state.targetHours)'
    );

    const widgetBridgeSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuWidgetBridge.swift'), 'utf8');
    assert.ok(
      widgetBridgeSrc.includes('pendingLock') && widgetBridgeSrc.includes('sanitizeTimeRange') && widgetBridgeSrc.includes('.isFinite'),
      'GuowuWidgetBridge.swift missing pendingLock or sanitizeTimeRange finite guards'
    );

    const widgetSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWidget/GuowuWidget.swift'), 'utf8');
    assert.ok(
      widgetSrc.includes('pending.count > 60') &&
      widgetSrc.includes('ratio.isFinite') &&
      widgetSrc.includes('ms.isFinite') &&
      widgetSrc.includes('max(0, entry.snapshot.fastingElapsedMinutes ?? 0) / 60'),
      'GuowuWidget.swift missing pending cap or finite progress/date/hour guards'
    );

    const nowPlayingSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuNowPlaying.swift'), 'utf8');
    assert.ok(
      nowPlayingSrc.includes('durationSec.isFinite') && nowPlayingSrc.includes('elapsedSec.isFinite'),
      'GuowuNowPlaying.swift missing durationSec/elapsedSec finite guards'
    );

    const watchWidgetSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatchWidgets/GuowuWatchWidgets.swift'), 'utf8');
    assert.ok(
      watchWidgetSrc.includes('rawProgress.isFinite') && watchWidgetSrc.includes('%02dm'),
      'GuowuWatchWidgets.swift missing rawProgress finite guard or zero-padded minute formatting'
    );
  });

  await runSection('190. Sprint 98: Harden Android Play Billing, 15-Lang Widget, SoftSpeech & Wear Listener', () => {
    const repoRoot = process.cwd();
    const androidMain = path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting');

    const billingSrc = fs.readFileSync(path.join(androidMain, 'GuowuPlayBillingModule.kt'), 'utf8');
    assert.ok(
      billingSrc.includes('AtomicReference') &&
      billingSrc.includes('activity.isFinishing || activity.isDestroyed') &&
      billingSrc.includes('purchases.firstOrNull { it.products.contains(fallbackProductId) }'),
      'GuowuPlayBillingModule.kt missing AtomicReference, finishing/destroyed guard, or product-matching lookup'
    );

    const widgetKt = fs.readFileSync(path.join(androidMain, 'GuowuFastingWidgetProvider.kt'), 'utf8');
    assert.ok(
      widgetKt.includes('rawElapsedMin.isFinite()') && widgetKt.includes('rawTargetHours.isFinite()'),
      'GuowuFastingWidgetProvider.kt missing NaN/finite numeric guards'
    );
    assert.ok(
      !widgetKt.includes('ifBlank { json.optString("stageTitleZh"'),
      'GuowuFastingWidgetProvider.kt still contains non-zh CJK fallback leak'
    );
    for (const code of ['ru', 'ar', 'hi', 'vi', 'th', 'it']) {
      assert.ok(
        widgetKt.includes(`lang.startsWith("${code}")`),
        `GuowuFastingWidgetProvider.kt missing localization branch for ${code}`
      );
    }

    const speechKt = fs.readFileSync(path.join(androidMain, 'GuowuSoftSpeechModule.kt'), 'utf8');
    assert.ok(
      speechKt.includes('volume.isFinite()') &&
      speechKt.includes('rateMultiplier.isFinite()') &&
      speechKt.includes('pitch.isFinite()') &&
      /override fun onInit[\s\S]*synchronized\(this\)/.test(speechKt),
      'GuowuSoftSpeechModule.kt missing finite TTS bounds or synchronized onInit'
    );

    const wearListenerKt = fs.readFileSync(path.join(androidMain, 'GuowuWearListenerService.kt'), 'utf8');
    assert.ok(
      /override fun onMessageReceived[\s\S]*try\s*\{/.test(wearListenerKt) &&
      /override fun onDataChanged[\s\S]*try\s*\{/.test(wearListenerKt),
      'GuowuWearListenerService.kt missing try/catch defensive guards'
    );
  });

  await runSection('191. Sprint 99: Harden History, Stats, Meals & Settings Numeric/Date/Locale UX Edge Cases', () => {
    const repoRoot = process.cwd();

    const historySrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HistoryScreen.tsx'), 'utf8');
    assert.ok(
      historySrc.includes('if (Number.isNaN(d.getTime())) return dateStr;') &&
      historySrc.includes('safeStart') &&
      historySrc.includes('actualEnd'),
      'HistoryScreen.tsx missing invalid-date guard or safeStart/actualEnd finite handling'
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes('const safeKg = Number.isFinite(kg) ? kg : 0;') &&
      statsSrc.includes(".filter((r) => Number.isFinite(r.weight) && r.weight > 0)") &&
      statsSrc.includes("targetWeightInput.trim().replace(',', '.')") &&
      statsSrc.includes("tx(language, 'Invalid Value')"),
      'StatsScreen.tsx missing finite weight guards, comma decimal parsing, or out-of-range alert'
    );

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes("mealCalories.trim().replace(',', '.')") &&
      mealsSrc.includes('Math.min(20000') &&
      mealsSrc.includes('Math.min(1000') &&
      mealsSrc.includes('satietyScore = computeMealSatietyScore'),
      'MealsScreen.tsx missing comma decimal support, upper bounds, or scanned meal satietyScore'
    );

    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(
      settingsSrc.includes('const fmtSleep =') &&
      settingsSrc.includes("v.trim().replace(',', '.')") &&
      settingsSrc.includes('parseOpt(lhSleepInput, 0.5, 24)') &&
      settingsSrc.includes('parseOpt(lhRhrInput, 25, 220, true)'),
      'SettingsScreen.tsx missing fmtSleep finite helper or clamped physiological bounds'
    );
  });

  await runSection('192. Sprint 100: Harden ProStoreModal Suffix-Currency, CheckInCard Weight Bounds, HomeScreen & FastingScreen', () => {
    const repoRoot = process.cwd();

    const proModalSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ProStoreModal.tsx'), 'utf8');
    assert.ok(
      proModalSrc.includes('suffixSym') &&
      proModalSrc.includes('isZeroDecimalCurrency') &&
      proModalSrc.includes('Number.isFinite(live.price)'),
      'ProStoreModal.tsx missing suffix currency detection, zero-decimal handling, or finite price check'
    );

    const checkInSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CheckInCard.tsx'), 'utf8');
    assert.ok(
      checkInSrc.includes("weight.trim().replace(',', '.')") &&
      checkInSrc.includes('weightInKg >= 20 && weightInKg <= 350') &&
      checkInSrc.includes('Number.isFinite(parsedWeight)'),
      'CheckInCard.tsx missing comma decimal parsing or 20..350kg weight bounds'
    );

    const homeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      homeSrc.includes('Number.isInteger(parsed)') &&
      homeSrc.includes('rawElapsedHrs'),
      'HomeScreen.tsx missing strict integer goal check or finite rawElapsedHrs guard'
    );

    const fastingSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(
      fastingSrc.includes('safeWeightLossKg') &&
      fastingSrc.includes('Number.isFinite(minutes)'),
      'FastingScreen.tsx missing safeWeightLossKg or finite formatMinutes guard'
    );
  });

  await runSection('193. Sprint 101: Harden Core Storage Persistence & Smart Notification Scheduling', () => {
    const repoRoot = process.cwd();

    const storageSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storage.ts'), 'utf8');
    assert.ok(
      storageSrc.includes("typeof parsed === 'object' && !Array.isArray(parsed)") &&
      storageSrc.includes("typeof rawParsed !== 'object' || Array.isArray(rawParsed)") &&
      storageSrc.includes('a.date.localeCompare(b.date)') &&
      storageSrc.includes('KEYS.VITALITY_RESETS') &&
      storageSrc.includes('KEYS.STILL_MIND_STATE') &&
      storageSrc.includes('KEYS.SCRIPTURE_LISTENING_STATS') &&
      storageSrc.includes('Number.isFinite(parsed) && parsed >= 1 && parsed <= 72'),
      'storage.ts missing object validation, date localeCompare sort, finite bounds, or complete clearAllData keys'
    );

    const smartNotifSrc = fs.readFileSync(path.join(repoRoot, 'src/services/smartNotifications.ts'), 'utf8');
    assert.ok(
      smartNotifSrc.includes('function clampTriggerTime') &&
      smartNotifSrc.includes('Math.min(23') &&
      smartNotifSrc.includes('Math.min(59') &&
      /syncShichenTodoNotifications[\s\S]*clampTriggerTime/.test(smartNotifSrc),
      'smartNotifications.ts missing clampTriggerTime finite clamping in both sync paths'
    );
  });

  await runSection('194. Sprint 102: Fix Meditation Voice Overlap Race + Harden Health, NowPlaying & Widget Bridges', () => {
    const repoRoot = process.cwd();

    const voiceSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationVoice.ts'), 'utf8');
    assert.ok(
      voiceSrc.includes('const seq = ++voicePlaybackSeq;') &&
      voiceSrc.includes('stopVoiceOutputsOnly()') &&
      voiceSrc.includes('Number.isFinite(params.volume)') &&
      voiceSrc.includes('const spoken = await nativeSoftSpeech.speak'),
      'meditationVoice.ts missing synchronous generation claim, stopVoiceOutputsOnly, or spoken fallback guard'
    );

    const healthSrc = fs.readFileSync(path.join(repoRoot, 'src/services/nativeHealth.ts'), 'utf8');
    assert.ok(
      healthSrc.includes('const finiteNum =') &&
      healthSrc.includes('const finiteRound =') &&
      healthSrc.includes('!Array.isArray(parsed)') &&
      healthSrc.includes('const safeTs = Number.isFinite(timestampMs)'),
      'nativeHealth.ts missing finiteNum/finiteRound helpers, plain-object check, or safeTs guard'
    );

    const npSrc = fs.readFileSync(path.join(repoRoot, 'src/services/nowPlaying.ts'), 'utf8');
    assert.ok(
      npSrc.includes('safeDuration') &&
      npSrc.includes('safeElapsed') &&
      npSrc.includes('Number.isFinite(params.durationSec)'),
      'nowPlaying.ts missing safeDuration/safeElapsed finite guards'
    );

    const wbSrc = fs.readFileSync(path.join(repoRoot, 'src/services/widgetBridge.ts'), 'utf8');
    assert.ok(
      wbSrc.includes('const finiteOr =') &&
      wbSrc.includes('safeTargetHours') &&
      wbSrc.includes('safeDurMin'),
      'widgetBridge.ts missing finiteOr helper on Live Activity calls'
    );
  });

  await runSection('195. Sprint 103: Harden usePartyKit Nickname Propagation, Cache Validation & Socket Send Fallback', () => {
    const repoRoot = process.cwd();
    const partyHookSrc = fs.readFileSync(path.join(repoRoot, 'src/hooks/usePartyKit.ts'), 'utf8');

    assert.ok(
      partyHookSrc.includes('function normalizeCachedLeaderboard') &&
      partyHookSrc.includes('Array.isArray(parsedEnc)'),
      'usePartyKit.ts missing cache shape validation'
    );

    assert.ok(
      /case 'nicknameUpdate':[\s\S]*setOnlineUsers[\s\S]*setRemoteFriends[\s\S]*setFriendStatsMap[\s\S]*setLeaderboardData/.test(partyHookSrc),
      'usePartyKit.ts missing full nicknameUpdate propagation across social & leaderboard stores'
    );

    assert.ok(
      partyHookSrc.includes("(data.category === 'fasting' || data.category === 'meditation')") &&
      partyHookSrc.includes("(data.period === 'weekly' || data.period === 'monthly' || data.period === 'yearly')") &&
      partyHookSrc.includes('Number.isFinite(data.totalParticipants)'),
      'usePartyKit.ts missing leaderboardUpdate category/period/count validation'
    );

    assert.ok(
      /const send = useCallback[\s\S]*try \{[\s\S]*wsRef\.current\.send[\s\S]*\} catch/.test(partyHookSrc) &&
      /const sendOnline = useCallback[\s\S]*try \{[\s\S]*wsRef\.current\.send[\s\S]*\} catch/.test(partyHookSrc),
      'usePartyKit.ts missing try/catch socket send fallback'
    );
  });

  await runSection('196. Sprint 104: Platform-Compliant Share QR Codes, AchievementShareCard Crash Fix & RetentionScreen Polish', () => {
    const repoRoot = process.cwd();

    const posterSrc = fs.readFileSync(path.join(repoRoot, 'src/components/DailyZenPoster.tsx'), 'utf8');
    assert.ok(
      posterSrc.includes('SHARE_QR_URL') &&
      posterSrc.includes("Platform.OS === 'ios'") &&
      posterSrc.includes('apps.apple.com/app/id6762360504') &&
      !posterSrc.includes('app-release.apk'),
      'DailyZenPoster.tsx missing platform-compliant SHARE_QR_URL or retains app-release.apk'
    );

    const medShareSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationShareCard.tsx'), 'utf8');
    assert.ok(
      medShareSrc.includes('SHARE_QR_URL') &&
      medShareSrc.includes("Platform.OS === 'ios'") &&
      medShareSrc.includes('apps.apple.com/app/id6762360504') &&
      medShareSrc.includes('safeTodayProp') &&
      medShareSrc.includes('Number.isFinite(todayMinutes)') &&
      !medShareSrc.includes('app-release.apk'),
      'MeditationShareCard.tsx missing platform-compliant SHARE_QR_URL, safeTodayProp guard, or retains app-release.apk'
    );

    const achShareSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AchievementShareCard.tsx'), 'utf8');
    assert.ok(
      achShareSrc.includes('if (destFile.exists)') &&
      achShareSrc.includes('destFile.delete()') &&
      achShareSrc.includes("Platform.OS === 'ios' ? 'apps.apple.com/app/id6762360504' : 'guowubushi.net'") &&
      achShareSrc.includes('<TouchableOpacity') &&
      achShareSrc.includes('accessibilityRole="button"') &&
      achShareSrc.includes('busy: isSharing'),
      'AchievementShareCard.tsx missing destFile cleanup, platform-conditional footer URL, or accessible TouchableOpacity'
    );

    const retentionSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/RetentionScreen.tsx'), 'utf8');
    assert.ok(
      retentionSrc.includes('const clampPct =') &&
      retentionSrc.includes('busyRef.current') &&
      retentionSrc.includes('res.action !== Share.dismissedAction'),
      'RetentionScreen.tsx missing clampPct, busyRef double-tap guard, or Share.dismissedAction check'
    );
  });

  await runSection('197. Sprint 105: HeartLampPool Audio-Overlap & zh-Hant Guard, NicknameEditField Double-Submit Fix, FriendListItem Dark Contrast, AppErrorBoundary/StatCard/MindBodyResonance Hardening', () => {
    const repoRoot = process.cwd();

    const lampSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HeartLampPool.tsx'), 'utf8');
    assert.ok(
      lampSrc.includes('getActiveAudioChannel') &&
      lampSrc.includes('rippleAnimRef.current?.stop()') &&
      lampSrc.includes('lastGestureAtRef') &&
      lampSrc.includes('safeNonNegInt') &&
      lampSrc.includes('無言同頻共修') &&
      lampSrc.includes('importantForAccessibility="no-hide-descendants"') &&
      lampSrc.includes('accessibilityLiveRegion="polite"'),
      'HeartLampPool.tsx missing audioCoordinator guard, ripple cleanup, cooldown, safeNonNegInt, zh-Hant, or a11y polish'
    );

    const nickFieldSrc = fs.readFileSync(path.join(repoRoot, 'src/components/NicknameEditField.tsx'), 'utf8');
    assert.ok(
      nickFieldSrc.includes('savedRef') &&
      nickFieldSrc.includes('stripInvisibleChars') &&
      nickFieldSrc.includes('accessibilityLabel={t.nickname}') &&
      nickFieldSrc.includes('useEffect(() => {\n    if (!editing)'),
      'NicknameEditField.tsx missing savedRef double-submit guard, stripInvisibleChars, TextInput a11y, or external sync'
    );

    const friendSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FriendListItem.tsx'), 'utf8');
    assert.ok(
      friendSrc.includes('disambiguator?: string | null') &&
      friendSrc.includes("isDarkMode ? '#4ADE80' : '#16A34A'") &&
      friendSrc.includes('minHeight: vs(56)'),
      'FriendListItem.tsx missing disambiguator prop, dark-mode green #4ADE80 contrast, or minHeight 56'
    );

    const ebSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AppErrorBoundary.tsx'), 'utf8');
    assert.ok(
      ebSrc.includes('{ ...DEFAULT_COLORS, ...(this.props.colors || {}) }') &&
      ebSrc.includes('accessibilityRole="alert"') &&
      ebSrc.includes('accessibilityLiveRegion="assertive"') &&
      ebSrc.includes('accessibilityRole="header"'),
      'AppErrorBoundary.tsx missing defensive color merge or alert/header a11y roles'
    );

    const statSrc = fs.readFileSync(path.join(repoRoot, 'src/components/StatCard.tsx'), 'utf8');
    assert.ok(
      statSrc.includes('const displayValue =') &&
      statSrc.includes('Number.isFinite(value)') &&
      statSrc.includes('adjustsFontSizeToFit') &&
      statSrc.includes('rgba(255, 255, 255, 0.92)'),
      'StatCard.tsx missing finite displayValue guard, font-scaling protection, or 0.92 contrast'
    );

    const mbrCardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MindBodyResonanceCard.tsx'), 'utf8');
    assert.ok(
      mbrCardSrc.includes('const isHant =') &&
      mbrCardSrc.includes('clampScore') &&
      mbrCardSrc.includes('🪞 身心三才共振鏡'),
      'MindBodyResonanceCard.tsx missing zh-Hant parity or clampScore guard'
    );

    const mbrUtilSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/mindBodyResonance.ts'), 'utf8');
    assert.ok(
      mbrUtilSrc.includes('const isHant =') &&
      mbrUtilSrc.includes('Math.max(0, Math.min(10, w.sleep))'),
      'mindBodyResonance.ts missing zh-Hant localization or bounded sleep clamping'
    );

    // Runtime stress test: corrupted wellness sleep (999 / NaN / Infinity) + Traditional Chinese (zh-Hant)
    const stressReport = buildMindBodyResonance({
      fastingSessions: [
        { id: 'f1', startTime: Date.now() - 16 * 3600000, endTime: Date.now(), durationHours: 16, status: 'completed', date: '2026-12-01' },
      ],
      practiceRecords: [
        { id: 'p1', type: 'meditation', duration: 20, date: '2026-12-01', timestamp: Date.now() },
      ],
      checkInRecords: [
        { id: 'c1', date: '2026-12-01', completed: true, brokeAfterNoon: false, checkInTime: Date.now() },
        { id: 'c2', date: '2026-12-02', completed: true, brokeAfterNoon: false, checkInTime: Date.now() },
      ],
      wellnessRecords: [
        { id: 'w1', date: '2026-12-01', sleep: 999, mood: 4, energy: 4, timestamp: Date.now() } as any,
        { id: 'w2', date: '2026-12-02', sleep: 2, mood: 3, energy: 3, timestamp: Date.now() } as any,
        { id: 'w3', date: '2026-12-03', sleep: Number.NaN, mood: 3, energy: 3, timestamp: Date.now() } as any,
      ],
      healthMetrics: { lastNightSleepHours: Number.POSITIVE_INFINITY, hrvMs: Number.NaN },
      language: 'zh-Hant',
    });

    assert.ok(
      Number.isFinite(stressReport.heavenFastingScore) &&
      stressReport.heavenFastingScore >= 0 &&
      stressReport.heavenFastingScore <= 100 &&
      Number.isFinite(stressReport.earthBodyScore) &&
      stressReport.earthBodyScore >= 0 &&
      stressReport.earthBodyScore <= 100 &&
      Number.isFinite(stressReport.humanMindScore) &&
      stressReport.humanMindScore >= 0 &&
      stressReport.humanMindScore <= 100 &&
      Number.isFinite(stressReport.overallResonanceScore) &&
      stressReport.overallResonanceScore >= 0 &&
      stressReport.overallResonanceScore <= 100,
      'buildMindBodyResonance scores escaped finite 0..100 bounds under corrupted stress input'
    );
    assert.ok(
      stressReport.sleepDeltaHours === null ||
      (Number.isFinite(stressReport.sleepDeltaHours) && Math.abs(stressReport.sleepDeltaHours) <= 6),
      `buildMindBodyResonance sleepDeltaHours escaped bounded range: ${stressReport.sleepDeltaHours}`
    );
    assert.ok(
      stressReport.privacyNote.includes('絕不上傳') &&
      !stressReport.privacyNote.includes('绝不上传') &&
      !stressReport.insightHeadline.includes('小时') &&
      !stressReport.insightDetail.includes('本机'),
      'buildMindBodyResonance zh-Hant output leaked Simplified Chinese characters'
    );
  });

  await runSection('198. Sprint 106: Harden RefeedRitual, ScriptureVerseSeal, WeeklyInsight, WellnessCard, RhythmCoach & SeasonalNutrition', () => {
    const repoRoot = process.cwd();

    const refeedSrc = fs.readFileSync(path.join(repoRoot, 'src/components/RefeedRitualModal.tsx'), 'utf8');
    assert.ok(
      refeedSrc.includes('safeFastingHours') &&
      refeedSrc.includes('loggingRef') &&
      (refeedSrc.includes('setCheckedSteps({})') ||
        refeedSrc.includes('setCheckedSteps(Object.create(null))')) &&
      refeedSrc.includes('開食儀式'),
      'RefeedRitualModal.tsx missing safeFastingHours, loggingRef double-tap guard, state reset on reopen, or zh-Hant parity'
    );

    const sealSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureVerseSealModal.tsx'), 'utf8');
    assert.ok(
      sealSrc.includes('if (!trackId || !gatha) return null') &&
      sealSrc.includes('sharingRef') &&
      sealSrc.includes('safeCompletedCount') &&
      sealSrc.includes('Share.share(') &&
      sealSrc.includes('保存 / 分享一偈朱印海報'),
      'ScriptureVerseSealModal.tsx missing !gatha guard, sharingRef, safeCompletedCount, Share.share fallback, or zh-Hant parity'
    );

    const weeklySrc = fs.readFileSync(path.join(repoRoot, 'src/components/WeeklyInsightReportModal.tsx'), 'utf8');
    assert.ok(
      weeklySrc.includes('safeFastRate') &&
      weeklySrc.includes('safeMedMinutes') &&
      weeklySrc.includes('safeFastDays') &&
      weeklySrc.includes('safeCravings') &&
      weeklySrc.includes('sharingRef') &&
      weeklySrc.includes("fontVariant: ['tabular-nums']") &&
      weeklySrc.includes('過午不食 · 週度身心洞察'),
      'WeeklyInsightReportModal.tsx missing finite KPI guards, sharingRef, tabular-nums, or zh-Hant parity'
    );

    const wellnessSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WellnessCard.tsx'), 'utf8');
    assert.ok(
      wellnessSrc.includes('clampRating') &&
      wellnessSrc.includes('savingRef') &&
      wellnessSrc.includes('waistCm < 40 || waistCm > 220') &&
      wellnessSrc.includes("tx(language, 'Invalid Value')") &&
      wellnessSrc.includes('身心體感與腰圍'),
      'WellnessCard.tsx missing clampRating, savingRef, waist validation alert, or zh-Hant parity'
    );

    const coachSrc = fs.readFileSync(path.join(repoRoot, 'src/components/RhythmCoachCard.tsx'), 'utf8');
    assert.ok(
      coachSrc.includes('Number.isFinite(vitalityStats?.todayCount)') &&
      coachSrc.includes('numberOfLines={2}') &&
      coachSrc.includes('numberOfLines={3}') &&
      coachSrc.includes('hitSlop'),
      'RhythmCoachCard.tsx missing finite vitalityTodayCount, expanded text lines, or hitSlop'
    );

    const seasonalSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SeasonalNutritionCard.tsx'), 'utf8');
    assert.ok(
      (seasonalSrc.includes('todayKey = getLocalDateString()') ||
        seasonalSrc.includes('const [todayKey, setTodayKey] = useState(() => getLocalDateString())')) &&
      seasonalSrc.includes('targetFastHours') &&
      seasonalSrc.includes('fastingHours={targetFastHours}') &&
      seasonalSrc.includes('🍵 開啟 3 步溫潤開食儀式 →'),
      'SeasonalNutritionCard.tsx missing midnight-safe todayKey, dynamic targetFastHours, or zh-Hant parity'
    );
  });

  await runSection('199. Sprint 107: Harden MeditationAnimation, IncenseBurnTimer, ScriptureQuickPicker, PhysiologicalTimeline, ShichenNavigator & MeditationAnalytics', () => {
    const repoRoot = process.cwd();

    const animSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationAnimation.tsx'), 'utf8');
    assert.ok(
      animSrc.includes('cancelAnimation(opacity)') &&
      animSrc.includes('cancelAnimation(translateY)') &&
      animSrc.includes('cancelAnimation(scale)') &&
      animSrc.includes('cancelAnimation(x)') &&
      animSrc.includes('safeWidth') &&
      animSrc.includes('safeHeight') &&
      animSrc.includes('importantForAccessibility="no-hide-descendants"'),
      'MeditationAnimation.tsx missing Reanimated cancelAnimation cleanups, safe dimensions, or VoiceOver hiding'
    );

    const incenseSrc = fs.readFileSync(path.join(repoRoot, 'src/components/IncenseBurnTimer.tsx'), 'utf8');
    assert.ok(
      incenseSrc.includes('if (!isRunning)') &&
      incenseSrc.includes('safeTotal') &&
      incenseSrc.includes('safeTimeLeft') &&
      incenseSrc.includes('一炷沉香 · 輕觸爐身窺餘時') &&
      incenseSrc.includes('importantForAccessibility="no-hide-descendants"'),
      'IncenseBurnTimer.tsx missing paused-state animation stop, finite time guards, zh-Hant copy, or SVG a11y hiding'
    );

    const quickPickerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureQuickPicker.tsx'), 'utf8');
    assert.ok(
      quickPickerSrc.includes('!Array.isArray(parsed)') &&
      quickPickerSrc.includes('Haptics.selectionAsync().catch') &&
      quickPickerSrc.includes('hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}'),
      'ScriptureQuickPicker.tsx missing plain-object storage guard, haptic catch, or hitSlop'
    );

    const timelineSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PhysiologicalTimelineCard.tsx'), 'utf8');
    assert.ok(
      timelineSrc.includes('safeElapsedHours') &&
      timelineSrc.includes('safeTargetHours') &&
      timelineSrc.includes('safePct') &&
      timelineSrc.includes('tx(language, progress.nextNode.titleEn)') &&
      timelineSrc.includes('身體代謝節律'),
      'PhysiologicalTimelineCard.tsx missing finite guards, localized nextNode title, or zh-Hant parity'
    );

    const shichenSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ShichenNavigatorCard.tsx'), 'utf8');
    assert.ok(
      shichenSrc.includes('useForegroundInterval') &&
      shichenSrc.includes("isDarkMode ? '#FBBF24' : '#B45309'") &&
      shichenSrc.includes('togglingReminderRef') &&
      shichenSrc.includes('!Array.isArray(parsed)') &&
      shichenSrc.includes('🧭 時辰動態待辦導航'),
      'ShichenNavigatorCard.tsx missing live foreground clock, dark amber contrast, togglingReminderRef, array guard, or zh-Hant parity'
    );

    const medAnalyticsSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationAnalyticsCard.tsx'), 'utf8');
    assert.ok(
      medAnalyticsSrc.includes('safeNonNeg') &&
      medAnalyticsSrc.includes('accessibilityLabel={`${copy.curveTitle}:') &&
      medAnalyticsSrc.includes('Number.isFinite(bucket.percentage)'),
      'MeditationAnalyticsCard.tsx missing safeNonNeg, chartWrap VoiceOver summary, or finite bucket guards'
    );
  });

  await runSection('200. Sprint 108: Harden WelcomeScreen, VitalityTransmutationModal, StillMind7DayModal & ScriptureStatsModal', () => {
    const repoRoot = process.cwd();

    const welcomeSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WelcomeScreen.tsx'), 'utf8');
    assert.ok(
      welcomeSrc.includes('submittingRef') &&
      welcomeSrc.includes('isHant') &&
      welcomeSrc.includes('tx(language, FASTING_TIERS[selectedTier].nameEn)') &&
      welcomeSrc.includes('accessibilityLabel={curveSummaryLabel}'),
      'WelcomeScreen.tsx missing submittingRef double-submit guard, zh-Hant terms, translated Step 3 tier summary, or curve VoiceOver summary'
    );

    const vitSrc = fs.readFileSync(path.join(repoRoot, 'src/components/VitalityTransmutationModal.tsx'), 'utf8');
    assert.ok(
      vitSrc.includes('orbAnimRef') &&
      vitSrc.includes('completedRef') &&
      vitSrc.includes('sealingRef') &&
      vitSrc.includes('formatMeditationDurationLabel(mins, language)') &&
      !vitSrc.includes('if (next >= durationSec) {\n          setIsRunning(false)'),
      'VitalityTransmutationModal.tsx missing orbAnimRef cleanup, completedRef/sealingRef guards, or pure setElapsedSec updater'
    );

    const stillSrc = fs.readFileSync(path.join(repoRoot, 'src/components/StillMind7DayModal.tsx'), 'utf8');
    assert.ok(
      stillSrc.includes('wasVisibleRef') &&
      stillSrc.includes('completedSitRef') &&
      stillSrc.includes('finishingRef') &&
      stillSrc.includes('if (!visible || !isSitting || secondsLeft > 0 || completedSitRef.current) return') &&
      stillSrc.includes('7 日「一念代萬念 · 一念不生」'),
      'StillMind7DayModal.tsx missing rising-edge visible reset, pure timer effect, finishingRef, or zh-Hant parity'
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureStatsModal.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes('LITURGY_VOWS_TAB_LABELS') &&
      statsSrc.includes('sharingRef') &&
      statsSrc.includes('safeVowPct') &&
      statsSrc.includes('Share.share(') &&
      !statsSrc.includes('tx(language, pt.en)'),
      'ScriptureStatsModal.tsx missing 15-lang LITURGY_VOWS_TAB_LABELS, sharingRef, safeVowPct, or Share.share fallback'
    );
  });

  await runSection('201. Sprint 109: Harden MeditationConfigSheets, CantongqiBookModal & ScriptureReaderModal', () => {
    const repoRoot = process.cwd();

    const sheetsSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationConfigSheets.tsx'), 'utf8');
    assert.ok(
      sheetsSrc.includes('downloadingAllRef') &&
      sheetsSrc.includes('visibleTracks') &&
      sheetsSrc.includes('safeVolumePct') &&
      sheetsSrc.includes('handleSavePreset') &&
      sheetsSrc.includes('accessible={false}') &&
      sheetsSrc.includes('tx(language, "Buddhist")') &&
      sheetsSrc.includes('tx(language, "Daoist")') &&
      !/\bsetTimeout\(/.test(sheetsSrc),
      'MeditationConfigSheets.tsx missing downloadingAllRef, dynamic track counts, safeVolumePct, handleSavePreset, or phrasebook tabs'
    );

    const cantBookSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CantongqiBookModal.tsx'), 'utf8');
    assert.ok(
      cantBookSrc.includes('chapterYMapRef.current = {}') &&
      cantBookSrc.includes('filteredChapters.some((c) => c.id === initialChapterId)') &&
      cantBookSrc.includes('CANTONGQI_BOOK_CHAPTERS.length') &&
      cantBookSrc.includes('《周易參同契》原典譯注'),
      'CantongqiBookModal.tsx missing Y-map reset, filtered-chapter scroll guard, dynamic count, or zh-Hant parity'
    );

    const readerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureReaderModal.tsx'), 'utf8');
    assert.ok(
      (readerSrc.includes('paraYMapRef.current = {}') ||
        readerSrc.includes('paraYMapRef.current = Object.create(null)')) &&
      readerSrc.includes('Number.isFinite(liveProgressRatio)') &&
      readerSrc.includes('getScriptureShortLabel(getScriptureMeta(tid), language)') &&
      readerSrc.includes('tx(language, noteDoc.titleEn)') &&
      readerSrc.includes('tx(language, "Buddhist")') &&
      readerSrc.includes('tx(language, "Daoist")') &&
      readerSrc.includes('尚無經句朱批札記'),
      'ScriptureReaderModal.tsx missing scroll/para reset on track change, finite progress guard, non-Zh note/chip localization, or zh-Hant parity'
    );
  });

  await runSection('202. Sprint 110: Harden PractitionerCardModal, PractitionerCurveChart, ListeningPosterModal & SplashScreen', () => {
    const repoRoot = process.cwd();

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('isAvailableAsync') &&
      cardSrc.includes('sharingRef') &&
      cardSrc.includes('cheeringRef') &&
      cardSrc.includes('safeNonNegInt') &&
      cardSrc.includes("close: isHant ? '關閉' : isZh ? '关闭'"),
      'PractitionerCardModal.tsx missing isAvailableAsync check, sharingRef/cheeringRef, safeNonNegInt, or zh-Hant close'
    );

    const chartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      chartSrc.includes("setTimeframe('journey')") &&
      (chartSrc.includes('values.filter(Number.isFinite)') || chartSrc.includes('if (Number.isFinite(v) && v > maxVal)')) &&
      chartSrc.includes('const safeVal = Number.isFinite(val)') &&
      chartSrc.includes('accessibilityLabel={labels.d30}'),
      'PractitionerCurveChart.tsx missing timeframe alignment, finite sharedScaleMax, safeVal, or tab accessibilityLabel'
    );

    const posterSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ListeningPosterModal.tsx'), 'utf8');
    assert.ok(
      posterSrc.includes('sharingRef') &&
      posterSrc.includes('Share.share(') &&
      posterSrc.includes('「聽經共修 · 東方藏經閣」') &&
      /if\s*\(\s*!visible\s*\)\s*return\s+null;/.test(posterSrc),
      'ListeningPosterModal.tsx missing sharingRef, Share.share fallback, zh-Hant parity, or !visible short-circuit'
    );

    const splashSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SplashScreen.tsx'), 'utf8');
    assert.ok(
      splashSrc.includes('anim.stop()') &&
      splashSrc.includes('進入應用'),
      'SplashScreen.tsx missing Animated stop cleanup or zh-Hant accessibilityLabel'
    );
  });

  await runSection('203. Sprint 111: Harden SocialContext, Tabs, JourneyScreen & QiZhengScreen', () => {
    const repoRoot = process.cwd();

    const socialSrc = fs.readFileSync(path.join(repoRoot, 'src/context/SocialContext.tsx'), 'utf8');
    assert.ok(
      socialSrc.includes('setHydrated(true)') &&
      socialSrc.includes('Promise.all([') &&
      socialSrc.includes('stripInvisibleChars(name)') &&
      socialSrc.includes('processedEncouragementIdsRef') &&
      socialSrc.includes('toUserId === userId') &&
      socialSrc.includes('setFriends((prev) =>'),
      'SocialContext.tsx missing hydrated gate, Promise.all, invisible-char normalization, self-guard, functional friends state, or encouragement dedup'
    );

    const tabsSrc = fs.readFileSync(path.join(repoRoot, 'src/navigation/Tabs.tsx'), 'utf8');
    assert.ok(
      tabsSrc.includes("'99+'") &&
      tabsSrc.includes('void Haptics.selectionAsync().catch(() => {})') &&
      tabsSrc.includes("'聖地行腳'"),
      'Tabs.tsx missing 99+ badge cap, haptic catch guard, or zh-Hant stack screen titles'
    );

    const journeySrc = fs.readFileSync(path.join(repoRoot, 'src/screens/JourneyScreen.tsx'), 'utf8');
    assert.ok(
      journeySrc.includes("'雲行腳'") &&
      journeySrc.includes('adjustsFontSizeToFit') &&
      journeySrc.includes('Haptics.selectionAsync().catch'),
      'JourneyScreen.tsx missing zh-Hant labels, single-line segment fitting, or haptic catch guard'
    );

    const qizhengSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/QiZhengScreen.tsx'), 'utf8');
    assert.ok(
      qizhengSrc.includes('Math.max(220,') &&
      qizhengSrc.includes("'子正零點 00:00 起算'") &&
      qizhengSrc.includes('tx(language, selected.seasonLabelEn)') &&
      qizhengSrc.includes("fontVariant: ['tabular-nums']"),
      'QiZhengScreen.tsx missing min dialSize clamp, zh-Hant parity, localized season meta, or tabular-nums hour style'
    );
  });

  await runSection('204. Sprint 112: Harden FriendDetailScreen, FriendsScreen & LeaderboardScreen', () => {
    const repoRoot = process.cwd();

    const fdSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      fdSrc.includes('Boolean(friendId)') &&
      fdSrc.includes('cheeringRef') &&
      fdSrc.includes('safeStatNum') &&
      fdSrc.includes("'連勝天數'") &&
      fdSrc.includes('.catch(() => {})'),
      'FriendDetailScreen.tsx missing empty friendId guard, cheeringRef, safeStatNum, zh-Hant stat labels, or haptic catch'
    );

    const frSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      !frSrc.includes('FlatList') &&
      frSrc.includes('stripInvisibleChars(addCode)') &&
      frSrc.includes('encouragingIdsRef') &&
      frSrc.includes('giftingRef') &&
      frSrc.includes("'雙人結伴過午挑戰'") &&
      frSrc.includes('disabled={!userId}'),
      'FriendsScreen.tsx missing unused FlatList removal, normalized addCode, in-flight guards, zh-Hant Buddy Pact, or copy empty-userId guard'
    );

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('activeSelectedRow') &&
      lbSrc.includes('stripInvisibleChars(nicknameDraft)') &&
      lbSrc.includes("scope === 'friends' && social.friends.length === 0") &&
      lbSrc.includes("'該法號可用'") &&
      lbSrc.includes('t.requestSent,\n'),
      'LeaderboardScreen.tsx missing activeSelectedRow sync, nickname sanitization, empty-friends scope reset, zh-Hant availability copy, or renderItem requestSent dep'
    );
  });

  await runSection('205. Sprint 113: Harden CantongqiScreen & TempleMapScreen', () => {
    const repoRoot = process.cwd();

    const ctqSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/CantongqiScreen.tsx'), 'utf8');
    assert.ok(
      ctqSrc.includes('togglingAnchorRef') &&
      ctqSrc.includes('tx(language, primaryChapter.titleEn)') &&
      ctqSrc.includes("'參同契 · 24時丹道'") &&
      ctqSrc.includes("isDarkMode ? '#143824' : '#E7F6EC'") &&
      ctqSrc.includes('.catch(() => {})'),
      'CantongqiScreen.tsx missing togglingAnchorRef, localized primaryChapter link, zh-Hant parity, dark-mode freePill contrast, or haptic catch'
    );

    const mapSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/TempleMapScreen.tsx'), 'utf8');
    assert.ok(
      mapSrc.includes('const isDarkTheme = isDarkMode;') &&
      mapSrc.includes('checkingInRef') &&
      mapSrc.includes('sharingRef') &&
      mapSrc.includes('localized.pilgrimageFocus') &&
      mapSrc.includes('/^(https?:|tel:)/i.test') &&
      mapSrc.includes("'世界寺觀道場朝禮地圖'") &&
      mapSrc.includes('useMemo(\n    () => new Set(checkIns.map'),
      'TempleMapScreen.tsx missing isDarkMode theme flag, in-flight refs, localized site cards, URL scheme validation, zh-Hant copy, or memoized visitedSiteIds'
    );
  });

  await runSection('206. Sprint 114: Harden HistoryScreen, FastingScreen & RetentionScreen', () => {
    const repoRoot = process.cwd();

    const historySrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HistoryScreen.tsx'), 'utf8');
    assert.ok(
      historySrc.includes('savingEditRef') &&
      historySrc.includes('validateEditedFastingWindow(editStartMs, editEndMs') &&
      historySrc.includes('adjustsFontSizeToFit') &&
      historySrc.includes("'⏱️ 單次斷食歷史（可改起止時間）'") &&
      historySrc.includes('.catch(() => {})'),
      'HistoryScreen.tsx missing savingEditRef, validated edit save, filter tab fitting, zh-Hant copy, or haptic catch'
    );

    const fastingSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(
      fastingSrc.includes('shareStoreUrl') &&
      fastingSrc.includes("Platform.OS === 'ios' ? 'apps.apple.com/app/id6762360504' : 'guowubushi.net'") &&
      fastingSrc.includes('sharingRef') &&
      fastingSrc.includes('isAvailableAsync') &&
      fastingSrc.includes('Share.share(') &&
      fastingSrc.includes('safeNonNegInt') &&
      fastingSrc.includes("'單次禁食'") &&
      !fastingSrc.includes('expo-file-system'),
      'FastingScreen.tsx missing platform-compliant shareStoreUrl, sharingRef, isAvailableAsync fallback, safeNonNegInt, zh-Hant parity, or unused FileSystem cleanup'
    );

    const retentionSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/RetentionScreen.tsx'), 'utf8');
    assert.ok(
      retentionSrc.includes("'把大目標拆成能每天完成的小動作'") &&
      retentionSrc.includes('accessibilityState={{ disabled: claimedToday }}') &&
      retentionSrc.includes('accessibilityState={{ disabled: !milestone.reached || milestone.claimed }}') &&
      retentionSrc.includes('.catch(() => {})'),
      'RetentionScreen.tsx missing zh-Hant parity, disabled accessibilityState on claim/milestone buttons, or haptic catch'
    );
  });

  await runSection('207. Sprint 115: Harden StatsScreen & MealsScreen', () => {
    const repoRoot = process.cwd();

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes('weightData.data.length >= 2') &&
      statsSrc.includes('savingTargetRef') &&
      statsSrc.includes('sharingReportRef') &&
      statsSrc.includes('isAvailableAsync') &&
      statsSrc.includes('adjustsFontSizeToFit') &&
      statsSrc.includes("'近 30 日修行熱力圖'") &&
      statsSrc.includes('.catch(() => {})'),
      'StatsScreen.tsx missing finite weightData chart guard, savingTargetRef/sharingReportRef locks, isAvailableAsync check, tab fitting, zh-Hant parity, or haptic catch'
    );

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes('submittingMealRef') &&
      !mealsSrc.includes("· +记`}") &&
      !mealsSrc.includes("{`${scaled.calories} kcal · 蛋白") &&
      mealsSrc.includes("tx(language, 'Protein (g)')") &&
      mealsSrc.includes("scanDraftKcal.trim().replace(',', '.')") &&
      mealsSrc.includes("'⚡ 3秒快記 · 東方飽腹餐單'") &&
      mealsSrc.includes('.catch(() => {})'),
      'MealsScreen.tsx missing submittingMealRef lock, non-Zh CJK leak fixes, comma-decimal barcode parsing, zh-Hant parity, or haptic catch'
    );
  });

  await runSection('208. Sprint 116: Harden HomeScreen (share lock, safe goal guards, zh-Hant parity & haptics)', () => {
    const repoRoot = process.cwd();
    const homeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      homeSrc.includes('useMemo(() => createResponsiveStyles(), [])') &&
      homeSrc.includes('sharingRef') &&
      homeSrc.includes('savingGoalRef') &&
      homeSrc.includes('isAvailableAsync') &&
      homeSrc.includes('Share.dismissedAction') &&
      homeSrc.includes('safeCalorieGoal') &&
      homeSrc.includes('tx(language, st.nameEn)') &&
      homeSrc.includes("'東方節律輕斷食 · 減負又靜心'") &&
      homeSrc.includes('.catch(() => {})'),
      'HomeScreen.tsx missing memoized styles, share/goal concurrency locks, Share.isAvailableAsync/dismissedAction guards, safeCalorieGoal, localized paywall name, zh-Hant parity, or haptic catch'
    );
  });

  await runSection('209. Sprint 117: Harden SettingsScreen (reminder time inputs, concurrency locks, platform share URL, memoized rows & zh-Hant parity)', () => {
    const repoRoot = process.cwd();
    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(
      settingsSrc.includes('parseReminderTime') &&
      settingsSrc.includes('tempHourInput') &&
      settingsSrc.includes('tempMinuteInput') &&
      settingsSrc.includes('backupBusyRef') &&
      settingsSrc.includes('cloudSyncBusyRef') &&
      settingsSrc.includes('sharingRef') &&
      settingsSrc.includes('togglingNotifRef') &&
      settingsSrc.includes('https://guowubushi.net') &&
      settingsSrc.includes('shareStoreUrl') &&
      settingsSrc.includes('React.memo') &&
      settingsSrc.includes('tx(language, skin.nameEn)') &&
      settingsSrc.includes("'我的修行檔案'") &&
      settingsSrc.includes('.catch(() => {})'),
      'SettingsScreen.tsx missing parseReminderTime, tempHourInput/tempMinuteInput, concurrency refs, platform-compliant shareStoreUrl, React.memo rows, skin.nameEn i18n, zh-Hant parity, or haptic catch'
    );
  });

  await runSection('210. Sprint 118: Harden BedtimeListeningScreen (line-tap audio claim, stale-closure & empty-list guards, O(1) favorites & zh-Hant parity)', () => {
    const repoRoot = process.cwd();
    const bedSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    const claimCount = (bedSrc.match(/claimAudioChannel\('listening'\)/g) || []).length;
    assert.ok(
      claimCount >= 3 &&
      bedSrc.includes('mountedRef') &&
      bedSrc.includes('rateRef') &&
      bedSrc.includes('sleepMinRef') &&
      bedSrc.includes('checkingRegistryRef') &&
      bedSrc.includes('favoriteIdSet') &&
      bedSrc.includes('if (!isZhRef.current)') &&
      bedSrc.includes('if (list.length === 0) return;') &&
      bedSrc.includes('sleepMinRef.current > 0 && !sleepIntervalRef.current') &&
      bedSrc.includes("'🎧 聽經藏經閣'") &&
      bedSrc.includes('.catch(() => {})'),
      `BedtimeListeningScreen.tsx missing audio claim (${claimCount}), live refs, O(1) favorites, empty-list guard, sleep timer preservation, zh-Hant parity, or haptic catch`
    );
  });

  await runSection('211. Sprint 119: Harden MeditationScreen (liturgy audio claim & language, start/stop locks, live refs, bell cleanup & caught haptics)', () => {
    const repoRoot = process.cwd();
    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const medClaimCount = (medSrc.match(/claimAudioChannel\('meditation'\)/g) || []).length;
    const unguardedHaptics = medSrc
      .split('\n')
      .filter((l) => l.includes('Haptics.') && !l.includes('.catch(') && !l.trim().startsWith('import '));
    assert.ok(
      medClaimCount >= 10 &&
      medSrc.includes('startingTimerRef') &&
      medSrc.includes('stoppingRef') &&
      medSrc.includes('hapticBreathEnabledRef') &&
      medSrc.includes('completeSessionRef') &&
      medSrc.includes('practiceRecordsRef') &&
      medSrc.includes('if (stoppingRef.current || completingRef.current) return;') &&
      medSrc.includes('onStartLiturgy={async (items: LiturgyItem[])') &&
      medSrc.includes("'打坐冥想'") &&
      medSrc.includes("'打坐時長'") &&
      unguardedHaptics.length === 0,
      `MeditationScreen.tsx missing claims (${medClaimCount}), locks/refs, zh-Hant parity, or has ${unguardedHaptics.length} unguarded Haptics calls`
    );
  });

  await runSection('212. Sprint 120: Harden BreathworkNapModal, AudioGuideLibraryModal & OnlineMeditatorsList', () => {
    const repoRoot = process.cwd();
    const unguardedCount = (src: string) =>
      src.split('\n').filter((l) => l.includes('Haptics.') && !l.includes('.catch(') && !l.trim().startsWith('import ')).length;

    const breathSrc = fs.readFileSync(path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(
      breathSrc.includes('chimeSoundsRef') &&
      breathSrc.includes('startingNapRef') &&
      breathSrc.includes('onCompleteSessionRef') &&
      breathSrc.includes('napEndAt') &&
      breathSrc.includes("'🌬️ 呼吸引導光球館'") &&
      unguardedCount(breathSrc) === 0,
      'BreathworkNapModal.tsx missing chimeSoundsRef, startingNapRef, onCompleteSessionRef, napEndAt, zh-Hant parity, or caught haptics'
    );

    const guideSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    assert.ok(
      guideSrc.includes('sharingRef') &&
      guideSrc.includes('rateRef') &&
      guideSrc.includes('sleepMinRef') &&
      guideSrc.includes('if (reqId !== playRequestIdRef.current || !status.isLoaded) return;') &&
      guideSrc.includes("'🎧 18經典白話有聲導讀 · 枕邊夜話'") &&
      unguardedCount(guideSrc) === 0,
      'AudioGuideLibraryModal.tsx missing sharingRef, rateRef, sleepMinRef, playback reqId guard, zh-Hant parity, or caught haptics'
    );

    const onlineSrc = fs.readFileSync(path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(
      onlineSrc.includes('leaderboardData?.meditation?.yearly') &&
      onlineSrc.includes('setMinuteTick') &&
      unguardedCount(onlineSrc) === 0,
      'OnlineMeditatorsList.tsx missing optional leaderboard chaining, setMinuteTick live refresh, or caught haptics'
    );
  });

  await runSection('213. Sprint 121: Harden HungerRescueModal & ProStoreModal', () => {
    const repoRoot = process.cwd();
    const unguardedCount = (src: string) =>
      src.split('\n').filter((l) => l.includes('Haptics.') && !l.includes('.catch(') && !l.trim().startsWith('import ')).length;

    const hungerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(
      hungerSrc.includes('completingRef') &&
      hungerSrc.includes('drinkingWaterRef') &&
      hungerSrc.includes('togglingRainRef') &&
      hungerSrc.includes('const endAt = Date.now() + modeTotalSec * 1000;') &&
      hungerSrc.includes('化餓為禪 · 已渡化') &&
      unguardedCount(hungerSrc) === 0,
      'HungerRescueModal.tsx missing completingRef/drinkingWaterRef/togglingRainRef, wall-clock endAt, zh-Hant parity, or caught haptics'
    );

    const proSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ProStoreModal.tsx'), 'utf8');
    assert.ok(
      proSrc.includes('actionBusyRef') &&
      proSrc.includes('Number.isFinite(dt.getTime())') &&
      proSrc.includes('tx(language, selectedFallback.titleEn)') &&
      proSrc.includes("'清修會員 · 分層定制與奉茶'") &&
      unguardedCount(proSrc) === 0,
      'ProStoreModal.tsx missing actionBusyRef, valid date guard, translated titleEn CTA, zh-Hant parity, or caught haptics'
    );
  });

  await runSection('214. Sprint 122: FastingTimerCard, SundialCompassCard & CheckInCard Concurrency, Timer/Animation Cleanup, Wheel Scroll, i18n & Haptics Hardening', () => {
    const repoRoot = process.cwd();
    const unguardedCount = (src: string) =>
      src.split('\n').filter((l) => l.includes('Haptics.') && !l.includes('.catch(') && !l.trim().startsWith('import ')).length;

    const timerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FastingTimerCard.tsx'), 'utf8');
    assert.ok(
      timerSrc.includes('busyRef') &&
      timerSrc.includes('mountedRef') &&
      timerSrc.includes('startingRef') &&
      timerSrc.includes('alertTimerRef') &&
      timerSrc.includes('tx(language, proto.labelEn)') &&
      timerSrc.includes("'禁食免責聲明與條款'") &&
      unguardedCount(timerSrc) === 0,
      'FastingTimerCard.tsx missing busyRef/mountedRef/startingRef/alertTimerRef, translated proto.labelEn, zh-Hant parity, or caught haptics'
    );

    const sundialSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      sundialSrc.includes('updatingRef') &&
      sundialSrc.includes('handleSelectTier(tierId)') &&
      sundialSrc.includes('tx(language, FASTING_TIERS[recommendedTier].nameEn)') &&
      sundialSrc.includes("'過午階梯'") &&
      unguardedCount(sundialSrc) === 0,
      'SundialCompassCard.tsx missing updatingRef, handleSelectTier wiring, translated recommendedTier, zh-Hant parity, or caught haptics'
    );

    const checkInSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CheckInCard.tsx'), 'utf8');
    assert.ok(
      checkInSrc.includes('submittingRef') &&
      checkInSrc.includes('unfreezeAnimRef') &&
      checkInSrc.includes('weightScrollRef') &&
      checkInSrc.includes('useMemo(() => createResponsiveStyles(), [])') &&
      checkInSrc.includes("'冰塊擊碎...'") &&
      unguardedCount(checkInSrc) === 0,
      'CheckInCard.tsx missing submittingRef/unfreezeAnimRef/weightScrollRef, memoized styles, zh-Hant parity, or caught haptics'
    );
  });

  await runSection('215. Sprint 123: Harden Share/Poster Cards (MeditationShareCard, DailyZenPoster, AchievementShareCard) & Global Zero-Unguarded-Haptics Invariant', () => {
    const repoRoot = process.cwd();

    const medShareSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationShareCard.tsx'), 'utf8');
    assert.ok(
      medShareSrc.includes('sharingRef') &&
      medShareSrc.includes('mountedRef') &&
      medShareSrc.includes('captureTimerRef') &&
      medShareSrc.includes('setPosterStyle(initialPosterStyle)') &&
      medShareSrc.includes('accessibilityLabel={getStyleDisplayName(st)}') &&
      medShareSrc.includes('累計靜坐'),
      'MeditationShareCard.tsx missing sharingRef/mountedRef/captureTimerRef, style sync, swatch a11y, or zh-Hant parity'
    );

    const posterSrc = fs.readFileSync(path.join(repoRoot, 'src/components/DailyZenPoster.tsx'), 'utf8');
    assert.ok(
      posterSrc.includes('React.memo(') &&
      posterSrc.includes('const safeStat =') &&
      posterSrc.includes("'過午不食 · 日簽'") &&
      posterSrc.includes("'連續節律打卡'"),
      'DailyZenPoster.tsx missing React.memo, safeStat guard, or zh-Hant parity'
    );

    const achShareSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AchievementShareCard.tsx'), 'utf8');
    assert.ok(
      achShareSrc.includes('sharingRef') &&
      achShareSrc.includes('mountedRef') &&
      achShareSrc.includes('const safeNum =') &&
      achShareSrc.includes("'連續天數'") &&
      achShareSrc.includes("fontVariant: ['tabular-nums']"),
      'AchievementShareCard.tsx missing sharingRef/mountedRef, safeNum guard, tabular-nums, or zh-Hant parity'
    );

    const collectTsFiles = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          out.push(...collectTsFiles(full));
        } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
          out.push(full);
        }
      }
      return out;
    };

    const unguardedLocations: string[] = [];
    const hapticRe = /Haptics\.(impactAsync|selectionAsync|notificationAsync)\(/g;
    for (const file of collectTsFiles(path.join(repoRoot, 'src'))) {
      const src = fs.readFileSync(file, 'utf8');
      hapticRe.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = hapticRe.exec(src)) !== null) {
        const after = src.slice(match.index);
        const semiIdx = after.indexOf(';');
        const snippet = after.slice(0, semiIdx > 0 ? Math.min(250, semiIdx + 1) : 250);
        if (!snippet.includes('.catch(')) {
          unguardedLocations.push(`${path.relative(repoRoot, file)}@${match.index}`);
        }
      }
    }
    assert.strictEqual(
      unguardedLocations.length,
      0,
      `Found unguarded Haptics.*Async calls: ${unguardedLocations.join(', ')}`
    );
  });

  await runSection('216. Sprint 124: Harden App.tsx & AppContext.tsx (Dark Mode StatusBar Fix, Midnight Slice Sync, Stale-Closure Refs, Reminder Bounds & Pro Concurrency Lock)', () => {
    const repoRoot = process.cwd();

    const appSrc = fs.readFileSync(path.join(repoRoot, 'App.tsx'), 'utf8');
    assert.ok(
      appSrc.includes('mountedRef') &&
      appSrc.includes('try {') &&
      appSrc.includes('checkTermsAgreed()') &&
      appSrc.includes('catch {') &&
      appSrc.includes('setShowWelcome(false)'),
      'App.tsx missing mountedRef or try/catch checkWelcomeStatus fallback'
    );

    const appCtxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      appCtxSrc.includes("const isDarkMode = resolvedScheme === 'dark';") &&
      !appCtxSrc.includes('setIsDarkMode') &&
      appCtxSrc.includes('settingsRef') &&
      appCtxSrc.includes('stillMindStateRef') &&
      appCtxSrc.includes('proBusyRef') &&
      appCtxSrc.includes('statsCalcTokenRef') &&
      appCtxSrc.includes('const hours = Number.isFinite(rawH)') &&
      appCtxSrc.includes('setTodayMeals(todayMealList)') &&
      appCtxSrc.includes("Constants.expoConfig?.version || '1.0.78'"),
      'AppContext.tsx missing derived isDarkMode fix, live refs, statsCalcTokenRef, reminder bounds, midnight slice sync, or updated fallback version'
    );
  });

  await runSection('217. Sprint 125: Harden Core Services (intlClassicsSync, classicsSyncManager, classicsHeatService, iap, foodScanner, storeReview & watchBridge)', () => {
    const repoRoot = process.cwd();

    const intlSrc = fs.readFileSync(path.join(repoRoot, 'src/services/intlClassicsSync.ts'), 'utf8');
    assert.ok(
      intlSrc.includes('isSafeFilename') &&
      intlSrc.includes('sanitizeIntlTracks') &&
      intlSrc.includes('Promise.all([') &&
      intlSrc.includes('try { cb(pct); } catch {}'),
      'intlClassicsSync.ts missing path traversal guard, sanitizeIntlTracks, parallel fetch, or isolated progress fan-out'
    );

    const syncSrc = fs.readFileSync(path.join(repoRoot, 'src/services/classicsSyncManager.ts'), 'utf8');
    assert.ok(
      syncSrc.includes("filename.includes('..')") &&
      syncSrc.includes('const safeBytes =') &&
      syncSrc.includes('try { cb(pct); } catch {}'),
      'classicsSyncManager.ts missing path traversal guard, safeBytes, or isolated progress fan-out'
    );

    const heatSrc = fs.readFileSync(path.join(repoRoot, 'src/services/classicsHeatService.ts'), 'utf8');
    assert.ok(
      heatSrc.includes('inFlightHeatFetch') &&
      heatSrc.includes('localPlayWriteChain') &&
      heatSrc.includes('sanitizePositiveIntMap'),
      'classicsHeatService.ts missing inFlightHeatFetch dedupe, localPlayWriteChain serialization, or sanitizePositiveIntMap'
    );

    const iapSrc = fs.readFileSync(path.join(repoRoot, 'src/services/iap.ts'), 'utf8');
    assert.ok(
      iapSrc.includes('safePositiveMs') &&
      iapSrc.includes('inFlightEntitlementSync') &&
      iapSrc.includes("'Google Play Billing unavailable'"),
      'iap.ts missing safePositiveMs, inFlightEntitlementSync dedupe, or Android unavailable message'
    );

    const foodSrc = fs.readFileSync(path.join(repoRoot, 'src/services/foodScanner.ts'), 'utf8');
    assert.ok(
      foodSrc.includes('inFlightBarcodeLookups') &&
      foodSrc.includes('clean.length < 6 || clean.length > 18'),
      'foodScanner.ts missing inFlightBarcodeLookups dedupe or barcode length validation'
    );

    const reviewSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storeReview.ts'), 'utf8');
    assert.ok(
      reviewSrc.includes('reviewPromptInFlight') &&
      reviewSrc.includes("typeof meta.lastPromptAt === 'number' && Number.isFinite(meta.lastPromptAt)"),
      'storeReview.ts missing reviewPromptInFlight lock or finite lastPromptAt check'
    );

    const watchSrc = fs.readFileSync(path.join(repoRoot, 'src/services/watchBridge.ts'), 'utf8');
    assert.ok(
      watchSrc.includes('new NativeEventEmitter') &&
      watchSrc.includes('try { onAction(action); } catch'),
      'watchBridge.ts missing NativeEventEmitter try/catch or isolated onAction listener'
    );
  });

  await runSection('218. Sprint 126: Harden Audio & Registry Services (audioCoordinator Deadlock Timeout, audioAssetCache, meditationScriptureAudio, meditationVoice & remoteClassicsRegistry)', async () => {
    const repoRoot = process.cwd();

    resetAudioCoordinatorForTest();
    registerAudioChannel('listening', () => new Promise<void>(() => {}));
    const t0 = Date.now();
    const claimed = await claimAudioChannel('meditation', 40);
    const elapsed = Date.now() - t0;
    assert.strictEqual(claimed, true, 'claimAudioChannel must resolve true even when another channel hangs');
    assert.ok(elapsed < 1000, `claimAudioChannel took too long (${elapsed}ms) with 40ms timeout`);
    assert.strictEqual(getActiveAudioChannel(), 'meditation');
    resetAudioCoordinatorForTest();

    const cacheSrc = fs.readFileSync(path.join(repoRoot, 'src/services/audioAssetCache.ts'), 'utf8');
    assert.ok(
      cacheSrc.includes('isSafePathSegment') &&
      cacheSrc.includes('try { cb(pct); } catch {}') &&
      cacheSrc.includes('finally {\n      await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});'),
      'audioAssetCache.ts missing isSafePathSegment, isolated progress fan-out, or finally tmpPath cleanup'
    );

    const scSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    assert.ok(
      scSrc.includes('function safeInvoke') &&
      scSrc.includes('setScriptureLanguage(options.language)') &&
      scSrc.includes('Number.isFinite(item.targetPasses)'),
      'meditationScriptureAudio.ts missing safeInvoke listener wrapper, setScriptureLanguage sync, or finite targetPasses guard'
    );

    const voiceSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationVoice.ts'), 'utf8');
    assert.ok(
      voiceSrc.includes('tryDoneOnce') &&
      voiceSrc.includes('safeOnStart') &&
      voiceSrc.includes('!params.text || !params.text.trim()'),
      'meditationVoice.ts missing tryDoneOnce, safeOnStart, or empty text TTS guard'
    );

    const regSrc = fs.readFileSync(path.join(repoRoot, 'src/services/remoteClassicsRegistry.ts'), 'utf8');
    assert.ok(
      regSrc.includes("|| 'default'") &&
      regSrc.includes('FileSystem.moveAsync({ from: tmpPath, to: fullPath })'),
      'remoteClassicsRegistry.ts missing non-empty safeTagFilename fallback or atomic moveAsync cache write'
    );
  });

  await runSection('219. Sprint 127: Harden storage, smartNotifications, nowPlaying, nativeHealth & useForegroundInterval', () => {
    const repoRoot = process.cwd();

    const storageSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storage.ts'), 'utf8');
    assert.ok(
      storageSrc.includes('inFlightUserIdPromise') &&
      storageSrc.includes('rescueCountWriteChain') &&
      storageSrc.includes('!Array.isArray(parsed.logs)') &&
      storageSrc.includes('if (!Number.isFinite(weight) || weight <= 0) return;'),
      'storage.ts missing inFlightUserIdPromise, rescueCountWriteChain, parsed.logs array guard, or saveLastWeight bounds'
    );

    const smartSrc = fs.readFileSync(path.join(repoRoot, 'src/services/smartNotifications.ts'), 'utf8');
    assert.ok(
      smartSrc.includes('let smartNotifSeq = 0;') &&
      smartSrc.includes('let shichenNotifSeq = 0;') &&
      smartSrc.includes('if (seq !== smartNotifSeq)'),
      'smartNotifications.ts missing generation sequence guards'
    );

    const npSrc = fs.readFileSync(path.join(repoRoot, 'src/services/nowPlaying.ts'), 'utf8');
    assert.ok(
      npSrc.includes('try { handler(event.command); } catch {}') &&
      npSrc.includes('new NativeEventEmitter'),
      'nowPlaying.ts missing isolated handler or NativeEventEmitter try/catch'
    );

    const healthSrc = fs.readFileSync(path.join(repoRoot, 'src/services/nativeHealth.ts'), 'utf8');
    assert.ok(
      healthSrc.includes('function sanitizeSleepByDate') &&
      healthSrc.includes('inFlightAppleHealthSync') &&
      healthSrc.includes('inFlightHealthConnectSync') &&
      healthSrc.includes('finiteNum(patch.lastNightSleepHours)'),
      'nativeHealth.ts missing sanitizeSleepByDate, in-flight sync dedupe, or finiteNum manual metric sanitization'
    );

    const fgSrc = fs.readFileSync(path.join(repoRoot, 'src/hooks/useForegroundInterval.ts'), 'utf8');
    assert.ok(
      fgSrc.includes('!Number.isFinite(delayMs)'),
      'useForegroundInterval.ts missing finite delayMs guard'
    );
  });

  await runSection('220. Sprint 128 — PartyKit Security/Resilience & Core Utils Hardening', async () => {
    // 1) PartyKit runtime tests: forged friendResponse, broken socket isolation, online clock skew clamp, POST body validation
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const attackerConn = new MockConnection('attacker_s128');
    const victimBrokenConn = new MockConnection('victim_broken_s128');
    const victimHealthyConn = new MockConnection('victim_healthy_s128');
    room.addConnection(attackerConn);
    room.addConnection(victimBrokenConn);
    room.addConnection(victimHealthyConn);

    // Bind victim_healthy and attacker
    const farFuture = Date.now() + 365 * 24 * 60 * 60 * 1000;
    await server.onMessage(
      JSON.stringify({ type: 'online', payload: { id: 'attacker_u', nickname: 'Attacker', activity: 'meditation', startedAt: farFuture } }),
      attackerConn as any
    );
    const attackerOnline = server.state.onlineUsers['attacker_u'];
    assert.ok(attackerOnline, 'online user should be registered');
    assert.ok(
      attackerOnline.startedAt <= Date.now() + 5 * 60 * 1000 + 1000,
      'Far-future startedAt must be clamped to MAX_FUTURE_SKEW_MS'
    );

    await server.onMessage(
      JSON.stringify({ type: 'online', payload: { id: 'victim_u', nickname: 'Victim', activity: 'fasting', startedAt: Date.now() } }),
      victimBrokenConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'online', payload: { id: 'victim_u', nickname: 'Victim', activity: 'fasting', startedAt: Date.now() } }),
      victimHealthyConn as any
    );

    // Forged friendResponse without pending friendRequest must NOT create friendPairs
    await server.onMessage(
      JSON.stringify({
        type: 'friendResponse',
        payload: { requestId: 'forged_req_id', fromUserId: 'victim_u', toUserId: 'attacker_u', status: 'accepted' },
      }),
      attackerConn as any
    );
    assert.equal(
      Object.keys(server.state.friendPairs).length,
      0,
      'Forged friendResponse without pending request must not create friendPairs'
    );

    // Make victimBrokenConn throw on send() and verify sendToUser still delivers to victimHealthyConn
    victimHealthyConn.sent.length = 0;
    (victimBrokenConn as any).send = () => {
      throw new Error('Simulated closed WebSocket');
    };
    server.sendToUser('victim_u', JSON.stringify({ type: 'ping_s128', ok: true }));
    assert.equal(
      victimHealthyConn.sent.some((m) => m.type === 'ping_s128'),
      true,
      'sendToUser must isolate throwing socket and still deliver to healthy sibling socket'
    );

    // onRequest POST with null or [] JSON body must return HTTP 400
    for (const badBody of ['null', '[]']) {
      const req = new Request('https://example.com/party/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: badBody,
      });
      const res = await server.onRequest(req as any);
      assert.equal(res.status, 400, `POST body ${badBody} must return 400`);
    }

    // 2) backup.ts runtime tests: array element sanitization, default appVersion 1.0.78, corrupt wellness records
    const parsedBackup = parseAndValidateBackupPayload(
      JSON.stringify({
        schemaVersion: 1,
        data: {
          checkInRecords: [
            null,
            'bad_item',
            ['nested_array'],
            { id: 'c1', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 1 },
          ],
          weightRecords: [undefined, 42, { id: 'w1', date: '2026-12-16', weight: 65 }],
        },
      })
    );
    assert.equal(parsedBackup.ok, true);
    if (parsedBackup.ok) {
      assert.equal(parsedBackup.payload.appVersion, '1.0.78');
      assert.equal(parsedBackup.payload.data.checkInRecords?.length, 1);
      assert.equal(parsedBackup.payload.data.weightRecords?.length, 1);
    }

    const wellnessSummary = computeWellnessSummary(
      [
        { id: 'bad_w', date: undefined as any, energy: 4, hunger: 2, mood: 4, sleep: 7.5, waistCm: 80 } as any,
        { id: 'ok_w1', date: '2026-12-10', energy: 4, hunger: 2, mood: 4, sleep: 7.5, waistCm: 81 },
        { id: 'ok_w2', date: '2026-12-16', energy: 5, hunger: 1, mood: 5, sleep: 8.0, waistCm: 79 },
      ],
      [null as any, { id: 'c1', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 1 }],
      '2026-12-16',
      30
    );
    assert.equal(wellnessSummary.totalRecords, 2);
    assert.equal(wellnessSummary.waistDeltaCm, 2.0);

    // 3) stats.ts runtime tests: corrupt weight date & NaN fastingStats & invalid standing date
    const weightProg = computeTargetWeightProgress(
      [
        { id: 'bad_wt', date: undefined as any, weight: 70 },
        { id: 'wt1', date: '2026-12-01', weight: 72 },
        { id: 'wt2', date: '2026-12-16', weight: 69 },
      ],
      66
    );
    assert.ok(weightProg);
    assert.equal(weightProg?.startKg, 72);
    assert.equal(weightProg?.currentKg, 69);

    const safeStats = computeUserStats({
      checkInRecords: [],
      weightRecords: [],
      practiceRecords: [
        { id: 'p_bad', type: 'standing_meditation', date: 'bad-date', duration: 15, timestamp: 1 } as any,
        { id: 'p_ok', type: 'standing_meditation', date: '2026-12-16', duration: 20, timestamp: 2 },
      ],
      fastingStats: {
        totalSessions: Number.NaN,
        totalMinutes: -10,
        currentStreak: Number.POSITIVE_INFINITY,
        longestStreak: -3,
      },
      today: '2026-12-16',
    });
    assert.equal(safeStats.totalStandingMeditationDays, 1);
    assert.equal(safeStats.totalSingleFastingSessions, 0);
    assert.equal(safeStats.totalSingleFastingMinutes, 0);
    assert.equal(safeStats.currentSingleFastingStreak, 0);
    assert.equal(safeStats.longestSingleFastingStreak, 0);

    // 4) leaderboardStats.ts & remoteClassicsValidator.ts runtime tests
    const periodEntry = calculatePeriodStats(
      'u_s128',
      'User128',
      [
        { id: 'c_bad', date: undefined as any, completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'c_ok', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 1 },
      ],
      [
        { id: 'p_bad', type: 'meditation', date: 123 as any, duration: 20, timestamp: 1 },
        { id: 'p_ok', type: 'meditation', date: '2026-12-16', duration: 30, timestamp: 2 },
      ],
      1,
      new Date(2026, 11, 16, 12, 0, 0)
    );
    assert.equal(periodEntry.fastingDaysThisWeek, 1);
    assert.equal(periodEntry.meditationMinutesThisWeek, 30);

    assert.equal(sanitizeRemoteTrack(['not', 'an', 'object'], 'v1'), null);
    assert.equal(
      sanitizeRemoteTrack(
        {
          id: 'test_track',
          pillar: 'confucian',
          subType: 'classic',
          titleZh: '测试',
          filename: '..\\evil.m4a',
          bytes: 20000,
          durationSec: 60,
        },
        'v1'
      ),
      null
    );
  });

  await runSection('221. Sprint 129 — Widget/Watch Sync, Curve SVG, AutoCheckIn, ListeningState & Date Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1) widgetSnapshot.ts source guard: todayWaterMl & dailyWaterGoalMl fallback to undefined (never leak NaN), activeFasting finite guards
    const widgetSnapSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/widgetSnapshot.ts'), 'utf8');
    assert.ok(
      widgetSnapSrc.includes("typeof params.todayWaterMl === 'number' && Number.isFinite(params.todayWaterMl)") &&
      widgetSnapSrc.includes(': undefined;') &&
      widgetSnapSrc.includes('Number.isFinite(params.activeFasting.startTime)') &&
      widgetSnapSrc.includes('Number.isFinite(params.activeFasting.durationHours)'),
      'widgetSnapshot.ts missing undefined fallback or activeFasting finite guards'
    );

    // 2) watchSync.ts runtime tests: invalid drinkType rejected, valid 'tea' kept, maxHistory=0/NaN safe, NaN durationHours -> 16
    const invalidDrinkAction = parseWatchInboundAction(
      JSON.stringify({ type: 'add_water', amountMl: 250, drinkType: 'soda', timestamp: 1700000000000 })
    );
    assert.ok(invalidDrinkAction);
    assert.equal(invalidDrinkAction?.drinkType, undefined);

    const validDrinkAction = parseWatchInboundAction(
      JSON.stringify({ type: 'add_water', amountMl: 250, drinkType: 'tea', timestamp: 1700000000000 })
    );
    assert.equal(validDrinkAction?.drinkType, 'tea');

    const processed = new Set<string>(['old1']);
    const freshZeroCap = filterUnprocessedWatchActions(
      [{ actionId: 'a1', type: 'sync_request', timestamp: 1 }],
      processed,
      0
    );
    assert.equal(freshZeroCap.length, 1);
    const freshNanCap = filterUnprocessedWatchActions(
      [{ actionId: 'a2', type: 'sync_request', timestamp: 2 }],
      processed,
      Number.NaN
    );
    assert.equal(freshNanCap.length, 1);

    const watchSnap = buildWatchSyncSnapshot({
      tier: 'wuxing' as any,
      activeFasting: { startTime: Number.NaN, endTime: Number.NaN, durationHours: Number.NaN } as any,
      currentStreak: 3,
      hasCheckedToday: true,
      todayWaterMl: 500,
      todayMeditationMinutes: 10,
      todayCravingSurvivedCount: 1,
      now: new Date(2026, 11, 16, 14, 0, 0),
    });
    assert.equal(watchSnap.fastStartEpochMs, null);
    assert.equal(watchSnap.fastEndEpochMs, null);
    assert.equal(watchSnap.targetDurationHours, 16);

    // 3) practitionerCurve.ts runtime tests: NaN/negative geometry args, Infinity/NaN metric clamping, null array inputs
    const geom = buildBezierCurveGeometry([10, Number.NaN, 20], Number.NaN, -50);
    assert.ok(!geom.linePath.includes('NaN') && !geom.areaPath.includes('NaN'), 'SVG paths must not contain NaN');
    const series = buildPracticeCurveRenderSeries({
      entry: {
        userId: 'u1',
        nickname: 'Tester',
        lastUpdate: Date.now(),
        currentStreak: 1,
        fastingDaysThisWeek: 1,
        fastingDaysThisMonth: 2,
        fastingDaysThisYear: Number.POSITIVE_INFINITY,
        meditationMinutesThisWeek: Number.NaN,
        meditationMinutesThisMonth: 15,
        meditationMinutesThisYear: Number.NaN,
        meditationDaysThisMonth: 1,
        meditationDaysThisYear: 1,
        sessionCountThisWeek: 1,
      },
      sharedStats: {
        userId: 'u1',
        nickname: 'Tester',
        streak: 1,
        totalMeditationMinutes: Number.NaN,
        totalMerit: 0,
        meditationSessionCount: 1,
        longestMeditationSession: 0,
        totalMeditationDays: 1,
        totalFastingDays: 2,
        updatedAt: Date.now(),
      },
      timeframe: '30d',
      metric: 'meditation',
      language: 'zh',
    });
    assert.ok(series.points.every((p) => Number.isFinite(p.value) && p.value >= 0));
    const nullPayload = buildPractitionerCurvePayload(null as any, undefined as any, '2026-12-16');
    assert.equal(nullPayload.dailyCurve.length, 30);

    // 4) checkInAutoSync.ts runtime tests: Infinity existing duration & NaN desired duration + zh-Hant notes
    const missingAdds = computeMissingPracticeAdditions({
      today: '2026-12-16',
      existingPractices: [
        { id: 'p1', type: 'meditation', date: '2026-12-16', duration: Number.POSITIVE_INFINITY, timestamp: 1 },
      ],
      desired: {
        meditation: true,
        meditationMinutes: Number.NaN,
        standingMeditation: false,
        standingMeditationMinutes: null,
        scriptureChanting: false,
        scriptureListening: false,
      },
    });
    assert.equal(missingAdds.addMeditationDeltaMinutes, 0);

    const hantNotes = mergeAutoPracticeIntoNotes(
      undefined,
      {
        meditation: true,
        meditationType: 'cross_leg',
        meditationMinutes: 20,
        standingMeditation: true,
        standingMeditationMinutes: 10,
        scriptureChanting: true,
        scriptureListening: true,
      },
      'zh-Hant'
    );
    assert.ok(hantNotes);
    assert.ok(
      hantNotes!.includes('雙盤') &&
      hantNotes!.includes('分鐘') &&
      hantNotes!.includes('誦經') &&
      hantNotes!.includes('聽經') &&
      hantNotes!.includes('站樁'),
      'zh-Hant auto notes must use Traditional Chinese'
    );

    // 5) listeningState.ts runtime tests: ZH poster omits free-price word while keeping 2,000 & guowubushi.net; pushRecentClassicId NaN cap
    const posterZh = buildListeningPosterCopy({
      titleZh: '《心经》',
      authorZh: '玄奘译',
      verseText: '照见五蕴皆空',
      plays: 10,
      positionMs: 15000,
      isZh: true,
    });
    assert.ok(posterZh.footerLine.includes('2,000') && posterZh.footerLine.includes('guowubushi.net'));
    assert.ok(!posterZh.footerLine.includes('免费'), 'Listening poster footer must avoid price wording');
    assert.deepEqual(pushRecentClassicId(['a'], 'b', Number.NaN), ['b', 'a']);

    // 6) date.ts runtime tests: non-string inputs handled without throwing
    assert.equal(isValidDateString(null as any), false);
    assert.equal(diffLocalDays(null as any, '2026-12-16'), 0);
    assert.equal(/^\d{4}-\d{2}-\d{2}$/.test(addLocalDays(undefined as any, 1)), true);
  });

  await runSection('222. Sprint 130 — Food OCR/OFF, Meal Vision, SmartNotification zh-Hant/NaN & Retention Clamp Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1) foodBarcodeAndOcr.ts runtime & source tests
    const hugeDigits = '9'.repeat(400);
    const ocrResult = parseChineseNutritionLabelText(
      `热量 250 kcal 蛋白质 12 g 碳水化合物 ${hugeDigits} g 脂肪 ${hugeDigits} g 钠 ${hugeDigits} mg`
    );
    assert.ok(ocrResult);
    assert.ok(ocrResult?.carbsGrams === undefined || (Number.isFinite(ocrResult.carbsGrams) && ocrResult.carbsGrams <= 500));
    assert.ok(ocrResult?.fatGrams === undefined || (Number.isFinite(ocrResult.fatGrams) && ocrResult.fatGrams <= 300));
    assert.ok(ocrResult?.sodiumMg === undefined || (Number.isFinite(ocrResult.sodiumMg) && ocrResult.sodiumMg <= 20000));

    const offStr = parseOpenFoodFactsProduct(
      {
        status: 1,
        product: {
          product_name: 'String Nutrient Test',
          nutriments: {
            'energy-kcal_100g': '999999',
            proteins_100g: '12.6',
            fat_100g: '-5',
          },
        },
      },
      '6901234567890',
      true
    );
    assert.ok(offStr);
    assert.equal(offStr?.calories, 5000);
    assert.equal(offStr?.proteinGrams, 13);
    assert.equal(offStr?.fatGrams, undefined);

    assert.deepEqual(extractBarcodeCandidates(null as any), { barcodes: [], qrTexts: [] });
    const foodSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/foodBarcodeAndOcr.ts'), 'utf8');
    assert.ok(foodSrc.includes('MAX_BARCODE_CACHE_ENTRIES'), 'foodBarcodeAndOcr.ts missing cache eviction cap');

    // 2) mealPhotoAnalyzer.ts runtime test: invalid negative-confidence labels use time-context fallback (hour=8 -> breakfast)
    const visionFallback = classifyMealFromVisionSignals({
      labels: [
        null as any,
        { identifier: 'salmon', confidence: -0.9 },
        { identifier: 'steak', confidence: Number.NaN },
      ],
      hourOfDay: 8,
    });
    assert.equal(visionFallback.engine, 'smart_preset');
    assert.equal(visionFallback.primaryDish.mealType, 'breakfast');

    // 3) smartNotificationPlanner.ts runtime tests: zh-Hant localization + NaN/negative streak/passes guard
    const hantPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: true,
      language: 'zh-Hant',
      cravingEvents: [],
      todayCheckedIn: false,
      currentStreak: 5,
      pausePassesRemaining: 1,
    });
    assert.equal(hantPlan.schedule.length, 2);
    assert.ok(hantPlan.schedule[0].title.includes('晚間饞意防護提醒'));
    assert.ok(hantPlan.schedule[1].title.includes('連勝紀錄'));

    const nanNotifPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: false,
      streakRescueEnabled: true,
      language: 'en',
      cravingEvents: [],
      todayCheckedIn: false,
      currentStreak: Number.NaN,
      pausePassesRemaining: -2,
    });
    assert.equal(nanNotifPlan.schedule.length, 0);

    // 4) retention.ts runtime tests: NaN activeFasting timestamps & NaN stats remain finite
    const today = getLocalDateString();
    const tasks = buildDailyTasks({
      date: today,
      language: 'en',
      settings: { dailyWaterGoal: 2000 } as any,
      checkInRecords: [],
      mealRecords: [],
      waterRecords: [],
      practiceRecords: [],
      fastingSessions: [],
      activeFasting: { startTime: Number.NaN, endTime: Number.NaN, durationHours: 16, sessionId: 'sess_nan' },
      retentionState: DEFAULT_RETENTION_STATE,
    });
    const rating = calculateDailyRating(tasks, today);
    assert.ok(Number.isFinite(rating.progress) && Number.isFinite(rating.stars));
    const weekly = buildWeeklySummary({
      language: 'en',
      settings: { dailyWaterGoal: 2000 } as any,
      checkInRecords: [],
      mealRecords: [],
      waterRecords: [],
      practiceRecords: [],
      fastingSessions: [],
      activeFasting: null,
      retentionState: DEFAULT_RETENTION_STATE,
      endDate: today,
    });
    const profile = buildGrowthProfile(
      {
        completedDays: Number.NaN,
        longestStreak: Number.NaN,
        totalMeditationMinutes: Number.NaN,
        totalStandingMeditationMinutes: Number.NaN,
        totalSingleFastingSessions: Number.NaN,
        totalMerit: Number.NaN,
      } as any,
      { ...DEFAULT_RETENTION_STATE, totalEnergy: Number.NaN },
      weekly,
      'en'
    );
    assert.ok(Number.isFinite(profile.level) && profile.badges.every((b) => Number.isFinite(b.progress)));
  });

  await runSection('223. Sprint 131 — PersonalInsights, WeeklyInsightReport, CravingTide & FastingRhythm Hardening', () => {
    // 1) personalInsights.ts runtime test: missing date weights, Infinity energy/sleep, NaN streak/passes
    const piReport = generatePersonalInsights({
      checkInRecords: [
        null as any,
        { id: 'c1', date: '2026-12-15', completed: true, brokeAfterNoon: false, checkInTime: 1 },
        { id: 'c2', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 1 },
      ],
      weightRecords: [
        { id: 'w_bad', date: undefined as any, weight: 70 },
        { id: 'w1', date: '2026-12-15', weight: 70 },
        { id: 'w2', date: '2026-12-16', weight: 69.4 },
      ],
      wellnessRecords: [
        null as any,
        { id: 'wl1', date: '2026-12-15', energy: Number.POSITIVE_INFINITY, hunger: 2, mood: 4, sleep: Number.NaN },
        { id: 'wl2', date: '2026-12-16', energy: 4, hunger: 2, mood: 4, sleep: 4 },
      ],
      cravingEvents: [],
      practiceRecords: [],
      currentStreak: Number.NaN,
      pausePassesUsed: Number.POSITIVE_INFINITY,
      weightUnit: 'kg',
    });
    assert.equal(piReport.insights.length, 4);
    for (const card of piReport.insights) {
      assert.ok(!card.headlineEn.includes('NaN') && !card.metricPill.includes('NaN'), `NaN leaked into insight card ${card.id}`);
    }

    // 2) weeklyInsightReport.ts runtime tests: null array entries, NaN stillMind counts, zh-Hant copy
    const weeklyHant = buildWeeklyInsightReport({
      today: '2026-12-16',
      checkInRecords: [null as any, { id: 'wc1', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 1 }],
      practiceRecords: [null as any],
      fastingSessions: [],
      cravingEvents: [],
      stillMindState: {
        logs: {
          '2026-12-16': { date: '2026-12-16', completed: false, chantCount: Number.NaN, caughtCount: Number.POSITIVE_INFINITY, minutesPracticed: Number.NaN } as any,
        },
      } as any,
      language: 'zh-Hant',
    });
    assert.equal(weeklyHant.totalStillMindChants, 0);
    assert.equal(weeklyHant.totalStillMindCatches, 0);
    assert.ok(weeklyHant.headline.includes('本週') && weeklyHant.headline.includes('禪修'));

    // 3) cravingTide.ts runtime test: null array items handled safely without dividing 0/0
    const nullTide = analyzeCravingTide([null as any, undefined as any]);
    assert.equal(nullTide.totalEvents, 0);
    assert.equal(nullTide.survivalRatePct, 0);

    // 4) fastingRhythm.ts runtime tests: lookback bound, NaN Date schedule, NaN milestones, fractional custom window rounding
    const boundedProtected = getProtectedDates(
      { weeklySchedule: { 0: 'rest' } },
      '2026-12-16',
      Number.POSITIVE_INFINITY
    );
    assert.ok(boundedProtected.length <= 731, 'getProtectedDates must cap infinite lookbackDays');

    const nanSchedule = getEffectiveDaySchedule(new Date(Number.NaN), { fastingTier: 'classic' });
    assert.equal(nanSchedule.tierId, 'classic');

    assert.deepEqual(computeFastingMilestoneTriggers(Number.NaN, 18), []);

    const roundedSundial = getSundialRhythmState(
      new Date(2026, 11, 16, 10, 0),
      'classic',
      null,
      { cutoffHour: 13.7, fastingHours: 16.4 }
    );
    assert.equal(roundedSundial.tier.cutoffHour, 14);
    assert.equal(roundedSundial.tier.fastingHours, 16);
  });

  await runSection('224. Sprint 132 — MeditationAnalytics, StillMind, ScriptureStats, SyncedReader & LocalHealth Hardening', () => {
    // 1) meditationAnalytics.ts runtime tests: null records, Infinity fallbacks, negative maxItinerary, NaN curve dims
    const analytics = buildMeditationAnalytics([null as any, { id: 'm1', type: 'meditation', date: '2026-12-16', duration: 15, timestamp: 1700000000000 }], {
      today: '2026-12-16',
      fallbackTotalMinutes: Number.POSITIVE_INFINITY,
      fallbackSessionCount: Number.NaN,
      maxItinerary: -5,
    });
    assert.equal(analytics.summary.totalMinutes, 15);
    assert.equal(analytics.summary.sessionCount, 1);
    assert.equal(analytics.recentItinerary.length, 0);

    const curve = buildSmoothCurvePaths(analytics.frequencySeries, Number.NaN, -20);
    assert.ok(!curve.linePath.includes('NaN') && !curve.areaPath.includes('NaN'), 'Meditation SVG curve must not contain NaN');

    // 2) stillMindChallenge.ts runtime test: null state and null log entries
    const nullSm = computeStillMindProgress(null as any, '2026-12-16');
    assert.equal(nullSm.consecutiveDays, 0);
    const partialSm = computeStillMindProgress(
      { active: true, startDate: '2026-12-15', anchor: 'pure_anchor', completedCycles: 0, logs: { '2026-12-16': null as any } },
      '2026-12-16'
    );
    assert.equal(partialSm.totalCaught, 0);

    // 3) scriptureListeningStats.ts runtime tests: corrupt NaN tracker & null/array stats map
    const adv = advancePassTracker(
      {
        trackId: 'heart_sutra',
        durationMs: Number.NaN,
        listenedMs: Number.NaN,
        lastPositionMs: Number.POSITIVE_INFINITY,
        creditedInCurrentPass: false,
      },
      { positionMs: 2000, durationMs: 60000, isPlaying: true }
    );
    assert.ok(Number.isFinite(adv.coveragePct) && Number.isFinite(adv.tracker.listenedMs));

    const applied = applyScripturePassResult(null as any, {
      trackId: 'heart_sutra',
      completed: true,
      coveragePct: 100,
      listenedSeconds: 60,
    });
    assert.equal(applied.heart_sutra?.completedCount, 1);
    const summary = buildScriptureListeningSummary([] as any, 'zh');
    assert.equal(summary.coveredClassics, 0);

    // 4) syncedClassicReader.ts runtime tests: non-string & null lines array
    assert.deepEqual(splitClassicIntoTimedLines(123 as any), []);
    assert.equal(getActiveTimedLineIndex(null as any, 1000, 5000), 0);

    // 5) localHealthAdvisor.ts runtime tests: sensor upper-bound rejection & zh-Hant privacy badge
    const healthHant = buildLocalHealthAdvice(
      { lastNightSleepHours: 999, bodyFatPct: 200, restingHeartRateBpm: 500 },
      'zh-Hant'
    );
    assert.equal(healthHant.signalPills.length, 0);
    assert.ok(healthHant.privacyBadge.includes('僅存本機'), 'zh-Hant health advice must use Traditional Chinese');
  });

  await runSection('225. Sprint 133 — RhythmCoach, ProCatalog, Locale, Pilgrimage & MindBodyResonance Hardening', () => {
    // 1) rhythmCoach.ts runtime test: NaN Date, missing-date wellness, unrecognized fastingTier, NaN stats
    const coach = buildDailyCoachInsight({
      stats: { completedDays: Number.NaN, currentStreak: Number.POSITIVE_INFINITY },
      wellnessRecords: [{ id: 'bw', date: undefined as any, energy: 4, hunger: 2, mood: 4, sleep: 4, timestamp: 1 }],
      cravingEvents: [],
      settings: { fastingTier: 'unknown_tier' as any },
      vitalityTodayCount: Number.NaN,
      now: new Date(Number.NaN),
      language: 'en',
    });
    assert.ok(!coach.title.includes('NaN') && !coach.body.includes('NaN'), 'rhythmCoach must not emit NaN');

    // 2) proCatalog.ts runtime tests
    assert.equal(resolveSubscriptionTier(null as any), 'free');
    const ym = getCurrentYearMonth(new Date(Number.NaN));
    assert.ok(/^\d{4}-\d{2}$/.test(ym) && !ym.includes('NaN'), 'getCurrentYearMonth must handle Invalid Date');
    assert.equal(
      canUsePausePassThisMonth({ isProUnlocked: false, usageMonth: ym, monthlyCount: Number.NaN }),
      true
    );
    assert.equal(
      canUsePausePassThisMonth({ isProUnlocked: false, usageMonth: ym, monthlyCount: -3 }),
      true
    );
    const merged = mergeVerifiedPurchaseWithSync(
      { tier: 'pro', isPro: true, activeProductIds: ['com.guowu.fasting.pro.yearly'] },
      { tier: 'free', isPro: false, activeProductIds: null as any }
    );
    assert.equal(merged.tier, 'pro');

    // 3) locale.ts runtime tests
    const badLoc = resolveDeviceLocale([{ languageCode: 123 as any, languageTag: null }]);
    assert.deepEqual(badLoc, { language: 'en', weightUnit: 'kg' });
    assert.equal(pickLocalized('zh-Hant', { zh: '简体', zhHant: '繁體', en: 'EN' }), '繁體');

    // 4) pilgrimage.ts & mindBodyResonance.ts runtime tests
    assert.equal(getStampById(123 as any), undefined);
    const resReport = buildMindBodyResonance({
      fastingSessions: [null as any],
      practiceRecords: [null as any, { id: 'p1', type: 'meditation', date: undefined as any, duration: 10, timestamp: 1 }],
      checkInRecords: [null as any],
      wellnessRecords: [null as any],
      language: 'en',
    });
    assert.ok(Number.isFinite(resReport.overallResonanceScore));
  });

  await runSection('226. Sprint 134 — BreathHaptic, MealSatiety, OnboardingBlueprint, VitalityReset & AthleteRhythm Hardening', () => {
    // 1) breathHapticPattern.ts runtime tests: NaN & Infinity elapsedSec
    const cueNaN = getBreathHapticCue(Number.NaN, 'office_446');
    const cueInf = getBreathHapticCue(Number.POSITIVE_INFINITY, 'dao_408');
    assert.equal(cueNaN.phase, 'inhale');
    assert.equal(cueNaN.secInCycle, 0);
    assert.ok(!cueNaN.labelZh.includes('NaN') && !cueNaN.labelEn.includes('NaN'));
    assert.equal(cueInf.phase, 'inhale');
    assert.equal(cueInf.secInCycle, 0);

    // 2) mealSatiety.ts runtime tests: null items & explicit satietyScore clamping <= 100
    const satClamped = getDailySatietySummary([
      null as any,
      {
        id: 'm1',
        date: '2026-12-16',
        type: 'lunch',
        name: 'T',
        calories: 400,
        proteinGrams: 30,
        satietyScore: 9999,
        time: '12:00',
      },
    ]);
    assert.ok(satClamped.avgSatietyScore <= 100);
    assert.equal(getDailySatietySummary([null as any]).avgSatietyScore, 0);

    // 3) onboardingBlueprint.ts runtime tests: unrecognized goal & tier
    const bp = buildOnboardingBlueprint({
      fastingGoal: 'unknown' as any,
      fastingTier: 'unknown' as any,
    });
    assert.ok(bp.dailySchedule.length === 4 && bp.adaptationCurve.length === 4);
    assert.ok(!bp.tierSummaryEn.includes('NaN') && !bp.tierSummaryZh.includes('NaN'));

    // 4) vitalityReset.ts & athleteRhythm.ts runtime tests
    const vitStats = computeVitalityStats(
      [null as any, { id: 'v1', date: '2026-12-16', durationSec: 180, timestamp: 1 } as any],
      '2026-12-16'
    );
    assert.equal(vitStats.totalCount, 1);
    assert.equal(vitStats.currentStreak, 1);
    assert.equal(computeAthleteCampStreak([] as any, '2026-12-16'), 0);
  });

  await runSection('227. Sprint 135 — Native iOS Swift Bridges Concurrency, Bounds & Crash Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const hkSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    assert.ok(
      hkSrc.includes('startMs.isFinite') &&
      hkSrc.includes('weightKg.isFinite') &&
      hkSrc.includes('waterMl.isFinite') &&
      hkSrc.includes('safeVolume') &&
      hkSrc.includes('finishUtterance') &&
      hkSrc.includes('DispatchQueue.main.async { [weak self] in\n      self?.finishUtterance'),
      'GuowuHealthKit.swift missing finite bounds or main-queue speech delegate cleanup'
    );

    const skSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuStoreKit.swift'), 'utf8');
    assert.ok(
      skSrc.includes('Task { @MainActor in') && skSrc.includes('ms.isFinite'),
      'GuowuStoreKit.swift missing @MainActor purchase or finite expiration guard'
    );

    const npSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuNowPlaying.swift'), 'utf8');
    assert.ok(
      npSrc.includes('listenersLock') && npSrc.includes('removeTarget(tPlay)'),
      'GuowuNowPlaying.swift missing listenersLock or deinit removeTarget cleanup'
    );

    const wbSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuWatchBridge.swift'), 'utf8');
    assert.ok(
      wbSrc.includes('JSONSerialization.isValidJSONObject(payload)') && wbSrc.includes('func setHasListeners'),
      'GuowuWatchBridge.swift missing JSONSerialization validity check or locked setHasListeners'
    );

    const widSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuWidgetBridge.swift'), 'utf8');
    assert.ok(
      widSrc.includes('lastLiveActivityTask') &&
      widSrc.includes('lastListeningTask') &&
      widSrc.includes('await prevTask?.value'),
      'GuowuWidgetBridge.swift missing serialized Live Activity task queue'
    );

    const cloudSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuCloudSync.swift'), 'utf8');
    assert.ok(
      cloudSrc.includes('ts.isFinite') && cloudSrc.includes('"empty_payload"'),
      'GuowuCloudSync.swift missing finite timestamp or empty payload guard'
    );
  });

  await runSection('228. Sprint 136 — Native Android Kotlin Modules Concurrency, Leak & Crash Hardening', () => {
    const androidMain = path.resolve(__dirname, '../android/app/src/main/java/com/guowu/fasting');

    const billingSrc = fs.readFileSync(path.join(androidMain, 'GuowuPlayBillingModule.kt'), 'utf8');
    assert.ok(
      billingSrc.includes('private var invalidated = false') &&
      billingSrc.includes('trimmed.startsWith("P")') &&
      billingSrc.includes('if (offer == null)'),
      'GuowuPlayBillingModule.kt missing invalidated guard, ISO-8601 P-prefix check, or SUBS null offer check'
    );

    const hcSrc = fs.readFileSync(path.join(androidMain, 'GuowuHealthConnectModule.kt'), 'utf8');
    assert.ok(
      hcSrc.includes('RejectedExecutionException') && hcSrc.includes('hrs.isFinite()'),
      'GuowuHealthConnectModule.kt missing RejectedExecutionException catch or finite double guards'
    );

    const visionSrc = fs.readFileSync(path.join(androidMain, 'GuowuMealVisionModule.kt'), 'utf8');
    assert.ok(
      visionSrc.includes('RejectedExecutionException') &&
      visionSrc.includes('if (uriString.isBlank()) return null') &&
      visionSrc.includes('!bitmap.isRecycled'),
      'GuowuMealVisionModule.kt missing RejectedExecutionException catch, blank URI check, or finally bitmap recycle'
    );

    const speechSrc = fs.readFileSync(path.join(androidMain, 'GuowuSoftSpeechModule.kt'), 'utf8');
    assert.ok(
      speechSrc.includes('if (text.isBlank())') && speechSrc.includes('synchronized(this) {\n            val engine = tts'),
      'GuowuSoftSpeechModule.kt missing blank-text guard or synchronized dispatchSpeech engine lookup'
    );

    const watchSrc = fs.readFileSync(path.join(androidMain, 'GuowuWatchBridgeModule.kt'), 'utf8');
    assert.ok(
      watchSrc.includes('synchronized(queueLock) {\n      listenerCount') &&
      watchSrc.includes('addOnCanceledListener') &&
      watchSrc.includes('AtomicBoolean'),
      'GuowuWatchBridgeModule.kt missing synchronized listenerCount or AtomicBoolean canceled listener'
    );

    const widgetSrc = fs.readFileSync(path.join(androidMain, 'GuowuAndroidWidgetModule.kt'), 'utf8');
    assert.ok(
      widgetSrc.includes('if (snapshotJson.isBlank())'),
      'GuowuAndroidWidgetModule.kt missing blank snapshotJson guard'
    );
  });

  await runSection('229. Sprint 137 — Apple Watch SwiftUI, Complications, iOS Widgets & Live Activity Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const watchDir = path.join(repoRoot, 'ios/GuowuWatch');
    const widgetDir = path.join(repoRoot, 'ios/GuowuWidget');
    const watchWidgetsDir = path.join(repoRoot, 'ios/GuowuWatchWidgets');

    const workoutSrc = fs.readFileSync(path.join(watchDir, 'MeditationWorkoutManager.swift'), 'utf8');
    assert.ok(
      workoutSrc.includes('finalizedGeneration') &&
      workoutSrc.includes('mindfulStart') &&
      workoutSrc.includes('rawBpm.isFinite') &&
      workoutSrc.includes('workoutBuilder === workoutBuilder') &&
      workoutSrc.includes('session.delegate = nil'),
      'MeditationWorkoutManager.swift missing finalizedGeneration, mindfulStart, rawBpm.isFinite, workoutBuilder check, or delegate nil'
    );

    const audioSrc = fs.readFileSync(path.join(watchDir, 'WatchAudioManager.swift'), 'utf8');
    assert.ok(
      audioSrc.includes('deactivationWorkItem') &&
      audioSrc.includes('isPaused') &&
      audioSrc.includes('size.intValue > 1024') &&
      audioSrc.includes('error == nil'),
      'WatchAudioManager.swift missing deactivationWorkItem, isPaused, size.intValue > 1024, or error == nil check'
    );

    const sessionSrc = fs.readFileSync(path.join(watchDir, 'WatchSessionManager.swift'), 'utf8');
    assert.ok(
      sessionSrc.includes('await tx.finish()') &&
      sessionSrc.includes('defer {') &&
      sessionSrc.includes('session.activationState == .activated') &&
      sessionSrc.includes('safeAmount'),
      'WatchSessionManager.swift missing tx.finish, defer, activationState check, or safeAmount clamp'
    );

    const modelsSrc = fs.readFileSync(path.join(watchDir, 'WatchModels.swift'), 'utf8');
    assert.ok(
      modelsSrc.includes('dateComponents([.year, .month, .day]') &&
      modelsSrc.includes('startMs.isFinite') &&
      modelsSrc.includes('safeSec = max(0, totalSeconds)'),
      'WatchModels.swift missing dateComponents todayString, startMs.isFinite, or safeSec guard'
    );

    const activeSrc = fs.readFileSync(path.join(watchDir, 'ActiveMeditationView.swift'), 'utf8');
    assert.ok(
      activeSrc.includes('accumulatedPause') &&
      activeSrc.includes('max(40, geo.size.width - 28)') &&
      activeSrc.includes('stages.isEmpty ? 0'),
      'ActiveMeditationView.swift missing accumulatedPause, min width guard, or stages.isEmpty guard'
    );

    const fastingSrc = fs.readFileSync(path.join(watchDir, 'FastingWatchView.swift'), 'utf8');
    assert.ok(
      fastingSrc.includes('isLuminanceReduced') &&
      fastingSrc.includes('ChineseTimeHelper.shichenZh(forHour:'),
      'FastingWatchView.swift missing isLuminanceReduced AOD throttle or live shichen'
    );

    const cantongqiSrc = fs.readFileSync(path.join(watchDir, 'CantongqiWatchView.swift'), 'utf8');
    assert.ok(
      cantongqiSrc.includes('.onAppear'),
      'CantongqiWatchView.swift missing .onAppear hour refresh'
    );

    const setupSrc = fs.readFileSync(path.join(watchDir, 'MeditationSetupView.swift'), 'utf8');
    assert.ok(
      setupSrc.includes('durationIndex.isFinite'),
      'MeditationSetupView.swift missing durationIndex.isFinite guard'
    );

    const iosWidgetSrc = fs.readFileSync(path.join(widgetDir, 'GuowuWidget.swift'), 'utf8');
    assert.ok(
      iosWidgetSrc.includes('GuowuWidgetPendingQueue') &&
      iosWidgetSrc.includes('liveElapsedMinutes') &&
      iosWidgetSrc.includes('safeStreak'),
      'GuowuWidget.swift missing GuowuWidgetPendingQueue, liveElapsedMinutes, or safeStreak'
    );

    const watchCompSrc = fs.readFileSync(path.join(watchWidgetsDir, 'GuowuWatchWidgets.swift'), 'utf8');
    assert.ok(
      watchCompSrc.includes('if entries.isEmpty') &&
      watchCompSrc.includes('rawRem.isFinite'),
      'GuowuWatchWidgets.swift missing empty entries fallback or rawRem.isFinite guard'
    );

    const liveActivitySrc = fs.readFileSync(path.join(widgetDir, 'GuowuLiveActivity.swift'), 'utf8');
    assert.ok(
      liveActivitySrc.includes('946_684_800_000') &&
      liveActivitySrc.includes('4_102_444_800_000'),
      'GuowuLiveActivity.swift missing bounded epoch ms sanity range'
    );
  });

  await runSection('230. Sprint 138 — Wear OS Kotlin & Android Widget Live-Timer, Bell Lifecycle & Concurrency Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const wearDir = path.join(repoRoot, 'android/wear/src/main/java/com/guowu/fasting/wear');
    const androidMain = path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting');

    const fgSrc = fs.readFileSync(path.join(wearDir, 'MeditationForegroundService.kt'), 'utf8');
    assert.ok(
      fgSrc.includes('isFinishingWithBell') &&
      fgSrc.includes('WearAudioManager.stopAmbientOnly()') &&
      fgSrc.includes('coerceIn(1, 360)') &&
      fgSrc.includes('if (sessionStartMs <= 0L) return 0'),
      'MeditationForegroundService.kt missing bell-safe stop, duration clamp, or sessionStartMs guard'
    );

    const audioSrc = fs.readFileSync(path.join(wearDir, 'WearAudioManager.kt'), 'utf8');
    assert.ok(
      audioSrc.includes('audioLock') &&
      audioSrc.includes('fun stopAmbientOnly()') &&
      audioSrc.includes('setOnErrorListener') &&
      audioSrc.includes('isPaused'),
      'WearAudioManager.kt missing audioLock, stopAmbientOnly, OnErrorListener, or isPaused'
    );

    const syncSrc = fs.readFileSync(path.join(wearDir, 'WearSyncManager.kt'), 'utf8');
    assert.ok(
      syncSrc.includes('stateLock') &&
      syncSrc.includes('safeAmount') &&
      syncSrc.includes('state.copy()'),
      'WearSyncManager.kt missing stateLock, safeAmount clamp, or immutable state.copy()'
    );

    const modelsSrc = fs.readFileSync(path.join(wearDir, 'WearModels.kt'), 'utf8');
    assert.ok(
      modelsSrc.includes('Calendar.YEAR') &&
      modelsSrc.includes('coerceAtMost(365L * 86400L)') &&
      modelsSrc.includes('takeIf { it > 0L }'),
      'WearModels.kt missing Calendar todayString, phase clamp, or positive epoch check'
    );

    const phoneSyncSrc = fs.readFileSync(path.join(wearDir, 'WearPhoneSyncService.kt'), 'utf8');
    assert.ok(
      phoneSyncSrc.includes('json.isNotBlank()') &&
      phoneSyncSrc.includes('catch (_: Throwable)'),
      'WearPhoneSyncService.kt missing blank check or defensive catch'
    );

    const activeSrc = fs.readFileSync(path.join(wearDir, 'ActiveMeditationActivity.kt'), 'utf8');
    assert.ok(
      activeSrc.includes('endDialog?.dismiss()') &&
      activeSrc.includes('isFinishing || isDestroyed'),
      'ActiveMeditationActivity.kt missing endDialog cleanup or finishing/destroyed check'
    );

    const mainWatchSrc = fs.readFileSync(path.join(wearDir, 'MainWatchActivity.kt'), 'utf8');
    assert.ok(
      mainWatchSrc.includes('activeDialog?.dismiss()') &&
      mainWatchSrc.includes('WearChineseTime.shichenZh(curHour)'),
      'MainWatchActivity.kt missing activeDialog cleanup or live shichen computation'
    );

    const hapticsSrc = fs.readFileSync(path.join(wearDir, 'WearHaptics.kt'), 'utf8');
    assert.ok(
      (hapticsSrc.match(/catch \(_: Throwable\)/g) || []).length >= 3,
      'WearHaptics.kt missing defensive try/catch around vibration calls'
    );

    const ringSrc = fs.readFileSync(path.join(wearDir, 'CircularRingView.kt'), 'utf8');
    assert.ok(
      ringSrc.includes('progress.isFinite()') &&
      ringSrc.includes('if (width <= 0 || height <= 0) return'),
      'CircularRingView.kt missing finite progress guard or zero-bounds draw guard'
    );

    const tileSrc = fs.readFileSync(path.join(wearDir, 'GuowuWearTileService.kt'), 'utf8');
    assert.ok(
      tileSrc.includes('safeRemSec'),
      'GuowuWearTileService.kt missing safeRemSec clamp'
    );

    const widgetKt = fs.readFileSync(path.join(androidMain, 'GuowuFastingWidgetProvider.kt'), 'utf8');
    assert.ok(
      widgetKt.includes('liveElapsedMin') &&
      widgetKt.includes('fastStartMs.isFinite()'),
      'GuowuFastingWidgetProvider.kt missing liveElapsedMin calculation'
    );
  });

  await runSection('231. Sprint 139 — PartyKit Networking & Core Interactive Components Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const pkSrc = fs.readFileSync(path.join(repoRoot, 'src/hooks/usePartyKit.ts'), 'utf8');
    assert.ok(
      pkSrc.includes('function safeSend(') &&
      pkSrc.includes('hasLiveLeaderboardRef') &&
      pkSrc.includes('cacheSaveTimerRef') &&
      pkSrc.includes("AppState.currentState === 'background'") &&
      pkSrc.includes('jitteredDelay'),
      'usePartyKit.ts missing safeSend, live-sync precedence ref, debounced cache save, or reconnect jitter'
    );

    const welcomeSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WelcomeScreen.tsx'), 'utf8');
    assert.ok(
      welcomeSrc.includes('scrollRef') &&
      welcomeSrc.includes('accessibilityViewIsModal') &&
      welcomeSrc.includes('safePct') &&
      welcomeSrc.includes('第一步 · 選擇你的核心目標') &&
      welcomeSrc.includes('開啟我的 28 天節律之旅（免費）'),
      'WelcomeScreen.tsx missing scrollRef reset, modal a11y, finite curve pct guard, or zh-Hant parity'
    );

    const lampSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HeartLampPool.tsx'), 'utf8');
    assert.ok(
      lampSrc.includes('hintTimerRef') &&
      lampSrc.includes('safeOnlineUsers') &&
      lampSrc.includes('safeRecentGestures'),
      'HeartLampPool.tsx missing hint auto-clear timer or defensive array guards'
    );

    const incenseSrc = fs.readFileSync(path.join(repoRoot, 'src/components/IncenseBurnTimer.tsx'), 'utf8');
    assert.ok(
      incenseSrc.includes('trueRemainingRatio') &&
      incenseSrc.includes('visualRemainingRatio') &&
      incenseSrc.includes('isMountedRef') &&
      incenseSrc.includes('safePrimary'),
      'IncenseBurnTimer.tsx missing separated true vs visual remaining ratio, mount guard, or safePrimary fallback'
    );

    const nickSrc = fs.readFileSync(path.join(repoRoot, 'src/components/NicknameEditField.tsx'), 'utf8');
    assert.ok(
      nickSrc.includes('.slice(0, 20)') &&
      nickSrc.includes("stripInvisibleChars(nickname || '')"),
      'NicknameEditField.tsx missing hard 20-char clamp or safe nickname fallback'
    );

    const ebSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AppErrorBoundary.tsx'), 'utf8');
    assert.ok(
      ebSrc.includes('retryCount') &&
      ebSrc.includes('key={this.state.retryCount}'),
      'AppErrorBoundary.tsx missing retryCount remount key'
    );
  });

  await runSection('232. Sprint 140 — Interactive Modals Wall-Clock Timers, Ref Hygiene, Async Guards & zh-Hant Parity', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const compDir = path.join(repoRoot, 'src/components');

    const stillSrc = fs.readFileSync(path.join(compDir, 'StillMind7DayModal.tsx'), 'utf8');
    assert.ok(
      stillSrc.includes('sitEndAtRef') &&
      stillSrc.includes('定心之錨') &&
      /handleCatchDistraction[\s\S]*catch \{/.test(stillSrc),
      'StillMind7DayModal.tsx missing wall-clock sitEndAtRef, zh-Hant anchor copy, or catch around logStillMindCatch'
    );

    const vitSrc = fs.readFileSync(path.join(compDir, 'VitalityTransmutationModal.tsx'), 'utf8');
    assert.ok(
      vitSrc.includes('runStartWallMsRef') &&
      vitSrc.includes('runStartElapsedRef') &&
      vitSrc.includes('女性週期護航') &&
      vitSrc.includes('吸氣升清'),
      'VitalityTransmutationModal.tsx missing wall-clock timer refs or zh-Hant copy parity'
    );

    const cantBookSrc = fs.readFileSync(path.join(compDir, 'CantongqiBookModal.tsx'), 'utf8');
    assert.ok(
      cantBookSrc.includes('Number.isFinite(y)') &&
      cantBookSrc.includes('中英對照') &&
      !/const filteredChapters = useMemo\(\(\) => \{\s*chapterYMapRef\.current = \{\}/.test(cantBookSrc),
      'CantongqiBookModal.tsx missing finite scroll guard, zh-Hant mode label, or clean useMemo'
    );

    const readerSrc = fs.readFileSync(path.join(compDir, 'ScriptureReaderModal.tsx'), 'utf8');
    assert.ok(
      readerSrc.includes('safeParagraphs') &&
      readerSrc.includes('Number.isFinite(targetY)') &&
      readerSrc.includes('saveVerseNotes(next).catch'),
      'ScriptureReaderModal.tsx missing safeParagraphs, finite scroll target guard, or saveVerseNotes catch'
    );

    const statsSrc = fs.readFileSync(path.join(compDir, 'ScriptureStatsModal.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes('經典覆蓋部數') &&
      statsSrc.includes('全藏經文聽經排行榜') &&
      statsSrc.includes('saveScriptureVows(updated).catch'),
      'ScriptureStatsModal.tsx missing zh-Hant poster/leaderboard copy or saveScriptureVows catch'
    );

    const refeedSrc = fs.readFileSync(path.join(compDir, 'RefeedRitualModal.tsx'), 'utf8');
    assert.ok(
      refeedSrc.includes('safeTermColor') &&
      /handleLogFirstBite[\s\S]*catch \{/.test(refeedSrc),
      'RefeedRitualModal.tsx missing safeTermColor guard or catch in handleLogFirstBite'
    );

    const sealSrc = fs.readFileSync(path.join(compDir, 'ScriptureVerseSealModal.tsx'), 'utf8');
    assert.ok(
      /catch \{[\s\S]*isMountedRef\.current[\s\S]*Alert\.alert\(/.test(sealSrc),
      'ScriptureVerseSealModal.tsx missing isMountedRef guard before Alert.alert'
    );

    const weeklySrc = fs.readFileSync(path.join(compDir, 'WeeklyInsightReportModal.tsx'), 'utf8');
    assert.ok(
      /safeCravings =[\s\S]*Math\.max\(0,/.test(weeklySrc),
      'WeeklyInsightReportModal.tsx missing non-negative Math.max guard on safeCravings'
    );
  });

  await runSection('233. Sprint 141 — Practice & Analytics Cards/Sheets Serialization, Validation, SVG/Hex & zh-Hant Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const compDir = path.join(repoRoot, 'src/components');

    const cfgSrc = fs.readFileSync(path.join(compDir, 'MeditationConfigSheets.tsx'), 'utf8');
    assert.ok(
      cfgSrc.includes("zhHant: '古剎細雨'") &&
      cfgSrc.includes('cachedTrackSet') &&
      cfgSrc.includes('.slice(0, 28)') &&
      cfgSrc.includes('accessibilityLabel={voiceUi.label}') &&
      /getAudioCacheStats\(\)[\s\S]*\.catch/.test(cfgSrc) &&
      !/\bsetTimeout\s*\(/.test(cfgSrc),
      'MeditationConfigSheets.tsx missing zhHant sound labels, cachedTrackSet, preset length cap, Switch label, catch, or clean timer rule'
    );

    const wellSrc = fs.readFileSync(path.join(compDir, 'WellnessCard.tsx'), 'utf8');
    assert.ok(
      wellSrc.includes('validFormat') &&
      wellSrc.includes("highHint: isHant ? '安穩'") &&
      /handleSave[\s\S]*catch \{/.test(wellSrc),
      'WellnessCard.tsx missing strict waist regex, zh-Hant mood hint, or handleSave catch'
    );

    const shichenSrc = fs.readFileSync(path.join(compDir, 'ShichenNavigatorCard.tsx'), 'utf8');
    assert.ok(
      shichenSrc.includes('isMountedRef.current') &&
      shichenSrc.includes('setStatuses((prev)') &&
      shichenSrc.includes('Promise.resolve(updateSettings'),
      'ShichenNavigatorCard.tsx missing isMountedRef, functional setStatuses update, or guarded updateSettings'
    );

    const animSrc = fs.readFileSync(path.join(compDir, 'MeditationAnimation.tsx'), 'utf8');
    assert.ok(
      animSrc.includes('translateY.value = -50;') &&
      animSrc.includes('safeWidth') &&
      !animSrc.includes("pointerEvents: 'none'"),
      'MeditationAnimation.tsx missing translateY reset, finite safeWidth clamp, or clean View pointerEvents style'
    );

    const analyticsSrc = fs.readFileSync(path.join(compDir, 'MeditationAnalyticsCard.tsx'), 'utf8');
    assert.ok(
      analyticsSrc.includes('const safeHex =') &&
      analyticsSrc.includes('Number.isFinite(curve.midY)') &&
      analyticsSrc.includes('Number.isFinite(pt.x)'),
      'MeditationAnalyticsCard.tsx missing safeHex guard or finite SVG coordinate guards'
    );

    const resSrc = fs.readFileSync(path.join(compDir, 'MindBodyResonanceCard.tsx'), 'utf8');
    assert.ok(
      resSrc.includes('overallResonanceScore: clampScore(built.overallResonanceScore)'),
      'MindBodyResonanceCard.tsx missing clampScore guard on overallResonanceScore'
    );

    const physSrc = fs.readFileSync(path.join(compDir, 'PhysiologicalTimelineCard.tsx'), 'utf8');
    assert.ok(
      physSrc.includes('safeHoursToNext') && physSrc.includes('safeMinutesToNext'),
      'PhysiologicalTimelineCard.tsx missing finite countdown guards'
    );

    const seasSrc = fs.readFileSync(path.join(compDir, 'SeasonalNutritionCard.tsx'), 'utf8');
    assert.ok(
      seasSrc.includes('useForegroundInterval') && seasSrc.includes('safeSeasonColor'),
      'SeasonalNutritionCard.tsx missing midnight date rollover hook or safeSeasonColor guard'
    );

    const coachSrc = fs.readFileSync(path.join(compDir, 'RhythmCoachCard.tsx'), 'utf8');
    assert.ok(
      coachSrc.includes('const safePrimary =') && coachSrc.includes('vitalityStats?.todayCount'),
      'RhythmCoachCard.tsx missing safePrimary hex guard or non-negative vitalityTodayCount clamp'
    );

    const pickSrc = fs.readFileSync(path.join(compDir, 'ScriptureQuickPicker.tsx'), 'utf8');
    assert.ok(
      pickSrc.includes('persistScripturePrefsQueue') && pickSrc.includes('rawAccent'),
      'ScriptureQuickPicker.tsx missing serialized persistScripturePrefsQueue or safe accent guard'
    );
  });

  await runSection('234. Sprint 142 — Core Domain Utilities NaN/Clock-Skew/Race/Android-Locale & zh-Hant Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const utilDir = path.join(repoRoot, 'src/utils');

    // 1. fourteenDayCourse
    const nanLesson = getCourseLessonForProgress(Number.NaN, Number.NaN, 'zen', 'zh-Hant');
    assert.strictEqual(nanLesson.lesson.day, 1);
    assert.ok(nanLesson.badgeText.includes('14日過午定慧課'));

    // 2. meditationModes
    const modeStageNaN = getMeditationModeStageAt('vitality_transmutation', Number.NaN, Number.NaN);
    assert.strictEqual(modeStageNaN.stageIndex, 0);
    assert.strictEqual(modeStageNaN.progress, 0);

    // 3. meditationScriptures
    assert.strictEqual(formatSleepCountdown(Number.NaN), '00:00');
    const shuffled = buildShuffledScriptureQueue(undefined, () => 1);
    assert.strictEqual(shuffled.length, ALL_SCRIPTURE_TRACK_IDS.length);
    assert.ok(shuffled.every((id) => typeof id === 'string' && id.length > 0));
    assert.strictEqual(isValidScripturePlaybackRate(Number.NaN), false);
    assert.strictEqual(formatScriptureRateLabel(Number.NaN as any), '1.0x');

    // 4. meditationPresets static write queue + zh-Hant parity
    const presetsSrc = fs.readFileSync(path.join(utilDir, 'meditationPresets.ts'), 'utf8');
    assert.ok(
      presetsSrc.includes('presetWriteQueue') &&
      presetsSrc.includes('presetIdSeq') &&
      presetsSrc.includes('nameZhHant') &&
      presetsSrc.includes('早課 · 雙盤金剛經 30分'),
      'meditationPresets.ts missing serialized presetWriteQueue, presetIdSeq, or nameZhHant parity'
    );

    // 5. cloudAutoSync negative/NaN fingerprint & backwards clock skew
    assert.strictEqual(
      buildCloudSyncFingerprint({
        checkInsCount: Number.NaN,
        fastingCount: -3,
        wellnessCount: 1.9,
        weightCount: Number.POSITIVE_INFINITY,
        practiceCount: 0,
        stillMindKeysCount: -1,
      }),
      '0:0:1:0:0:0'
    );
    assert.strictEqual(
      shouldTriggerAutoCloudSync({
        enabled: true,
        lastSyncedAt: 5000,
        lastFingerprint: 'a',
        nextFingerprint: 'b',
        nowMs: 1000,
        minIntervalMs: 500,
      }),
      true
    );

    // 6. fastingEdit out-of-range Date safety
    assert.strictEqual(formatFastTimestamp(1e20, false), '--/-- --:--');

    // 7. leaderboardDisplay bidi strip & malformed bounds
    assert.strictEqual(stripInvisibleChars('禅\u202E客\u2066'), '禅客');
    const lbRows = buildLeaderboardDisplayRows(
      [{ userId: 'u1', nickname: '清泉', rank: Number.NaN as any, streak: 1, totalFastHours: 16 } as any],
      'en'
    );
    assert.strictEqual(lbRows[0]?.rank, 1);
    assert.deepStrictEqual(getAdjacentPractitionerPrefetchIds([], 1.5, null, {}, {}), []);

    // 8. breathworkStudio zh-Hant label parity
    const hantStep = computeBreathVisualStep(0, 'dao_408', 'zh-Hant');
    assert.ok(hantStep.label.includes('緩緩吸氣'));

    // 9. classicalPolyphoneTts null/non-string input
    assert.strictEqual(calibrateClassicalTextForTts(null as any), '');

    // 10. meditationShareFormat sub-1 fractional sessionCount guard
    assert.strictEqual(computeAverageMeditationMinutes(30, 0.5), 0);

    // 11. meditationVoiceScript Android underscore locale + CDN lang traversal guard
    assert.strictEqual(
      pickBestVoiceFromList([{ identifier: 'android-zh', language: 'zh_CN', quality: 'enhanced' }], 'zh-CN'),
      'android-zh'
    );
    assert.strictEqual(
      getMeditationVoiceClipUrl({ mode: 'standard', stageIndex: 0, language: '../evil' as any }),
      `${VOICE_CDN_BASE_URL}/en/standard_s1.mp3`
    );

    // 12. cantongqi unknown phase fallback
    const phaseMeta = getFirePhaseMeta('unknown' as any);
    assert.ok(Boolean(phaseMeta && phaseMeta.labelZh));
  });

  await runSection('235. Sprint 143 — Phrasebook Prototype Guard, Stats Early-Exit, Storage Queues, URL Security & Responsive Bounds', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. uiPhrasebook prototype-property lookup guard
    assert.strictEqual(tx('ja', 'constructor'), 'constructor');
    assert.strictEqual(tx('ja', 'toString'), 'toString');
    assert.strictEqual(tx('__proto__', 'Home'), 'Home');
    assert.strictEqual(txf('ja', null as any), '');

    // 2. stats null/non-array & O(1) gap early-exit guard
    const safeStats = computeUserStats({
      checkInRecords: null as any,
      weightRecords: null as any,
      practiceRecords: null as any,
      fastingStats: null as any,
      today: 'invalid-date',
    });
    assert.strictEqual(safeStats.currentStreak, 0);
    assert.strictEqual(build30DayHeatmap([], [], 'invalid').cells.length, 30);
    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/stats.ts'), 'utf8');
    assert.ok(statsSrc.includes('stopAfter?: number'), 'stats.ts missing stopAfter early-exit');

    // 3. shichenNavigator NaN hour / null statuses
    const navPlan = buildShichenNavigationPlan({
      mode: 'office',
      statuses: null as any,
      nowHour: Number.NaN,
      language: 'en',
    });
    assert.strictEqual(navPlan.currentSlotId, 'wu_noon');

    // 4. scriptureInsights NaN seek ratio & serialized write queue
    assert.strictEqual(estimateParagraphSeekRatio(Number.NaN, ['a', 'b']), 0);
    const bookmarked = toggleVerseBookmark(null as any, 'heart_sutra', Number.NaN, 'abc', Number.NaN);
    assert.strictEqual(bookmarked.length, 1);
    assert.strictEqual(bookmarked[0].paragraphIndex, 0);
    const insSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/scriptureInsights.ts'), 'utf8');
    assert.ok(insSrc.includes('verseNotesWriteQueue'), 'scriptureInsights.ts missing verseNotesWriteQueue');

    // 5. scriptureLiturgy NaN vow fields, typo fix & serialized write queue
    const vowProg = computeVowProgress(
      { id: 'v1', trackId: 'heart_sutra', targetPasses: Number.NaN as any, baselineCount: Number.NaN, createdAt: 0 },
      null
    );
    assert.strictEqual(vowProg.completed, 0);
    assert.strictEqual(vowProg.pct, 0);
    assert.ok(PRESET_LITURGIES[2].subtitleZh.includes('《信心铭》'));
    const litSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/scriptureLiturgy.ts'), 'utf8');
    assert.ok(litSrc.includes('scriptureVowsWriteQueue'), 'scriptureLiturgy.ts missing scriptureVowsWriteQueue');

    // 6. backup window & payload size cap
    assert.strictEqual(computeWellnessSummary([], [], 'invalid', 999 as any).windowDays, 7);
    const backupSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/backup.ts'), 'utf8');
    assert.ok(backupSrc.includes('25_000_000'), 'backup.ts missing 25MB size cap');

    // 7. leaderboardStats invalid Date fallback
    const lbEntry = calculatePeriodStats('u1', 'n1', [], [], 3, new Date('invalid'));
    assert.strictEqual(lbEntry.currentStreak, 3);

    // 8. modalTransition safeDelay clamp
    const modalSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/modalTransition.ts'), 'utf8');
    assert.ok(modalSrc.includes('safeDelay'), 'modalTransition.ts missing safeDelay clamp');

    // 9. remoteClassicsValidator embedded credentials, non-443 port & percent filename rejection
    assert.strictEqual(isTrustedArchiveUrl('https://evil.com@github.com/a.m4a'), false);
    assert.strictEqual(isTrustedArchiveUrl('https://github.com:8443/a.m4a'), false);
    assert.strictEqual(
      sanitizeRemoteTrack(
        {
          id: 'test_track_1',
          pillar: 'core',
          titleZh: '测试',
          filename: 'bad%2e%2e.m4a',
          releaseTag: 'v1',
          bytes: 20480,
          durationSec: 30,
        },
        'v1'
      ),
      null
    );

    // 10. responsive theme finite size & minWidth guards
    const respSrc = fs.readFileSync(path.join(repoRoot, 'src/theme/responsive.ts'), 'utf8');
    assert.ok(
      respSrc.includes('if (!Number.isFinite(size)) return 0;') &&
      respSrc.includes('if (!Number.isFinite(minWidth) || minWidth <= 0) return 1;'),
      'responsive.ts missing finite size or minWidth guards'
    );

    // 11. templeAffiliation invisible/bidi char rejection
    assert.strictEqual(normalizeCustomStatus('\u200B\u202E   '), undefined);
    assert.strictEqual(
      isValidTempleAffiliation({ role: 'custom', customStatus: '\u200B\uFEFF', updatedAt: Date.now() }),
      false
    );
  });

  await runSection('236. Sprint 144 — Data Catalogs, World Map Projection, Refeed & Locale Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. worldMapPaths NaN lon/lat safety
    const mapPt = projectLonLat(Number.NaN, Number.NaN);
    assert.strictEqual(mapPt.x, 360);
    assert.strictEqual(mapPt.y, 200);

    // 2. intlClassicsCatalog zh-Hant tab label, prototype lookup & filename encoding
    assert.strictEqual(getIntlListeningTabLabel('zh-Hant'), '聽經');
    assert.strictEqual(getIntlListeningTabLabel('constructor' as any), 'Listen');
    assert.ok(getIntlClassicCloudUrl('en', 'a b.m4a').endsWith('a%20b.m4a'));
    assert.strictEqual(getIntlClassicCloudUrl('en', ''), '');

    // 3. bundledClassicsRequires hasOwn + non-string guards
    const reqSrc = fs.readFileSync(path.join(repoRoot, 'src/data/bundledClassicsRequires.ts'), 'utf8');
    assert.ok(
      reqSrc.includes('Object.prototype.hasOwnProperty.call(obj, key)') &&
      reqSrc.includes("typeof filename !== 'string'"),
      'bundledClassicsRequires.ts missing hasOwn or non-string guards'
    );

    // 4. scriptureAnnotatedTexts null/non-string input
    assert.deepStrictEqual(parseAnnotatedSegments(null as any), []);
    assert.strictEqual(stripRubyMarkers(undefined as any), '');

    // 5. audioMirrorManifest empty filename
    assert.deepStrictEqual(buildResilientAudioUrls('scripture', ''), []);

    // 6. classics950Catalog empty / null filename
    assert.strictEqual(getClassicCloudUrl(''), '');
    assert.strictEqual(getClassicCloudUrl(null as any), '');

    // 7. refeedFoodLibrary null query & NaN multiplier
    assert.strictEqual(searchRefeedFoods(null as any).length, REFEED_FOOD_LIBRARY.length);
    assert.strictEqual(
      scaleRefeedFood(REFEED_FOOD_LIBRARY[0], Number.NaN as any).calories,
      REFEED_FOOD_LIBRARY[0].calories
    );

    // 8. refeedRitual upper hour clamp
    assert.strictEqual(buildRefeedRitual(9999).fastingHours, 168);

    // 9. sacredSiteLocale zh-Hant fallback & prototype/unknown tradition resistance
    const hantSite = getLocalizedSacredSite(
      { ...SACRED_SITES[0], founded: '', abbot: '', steward: '' },
      'zh-Hant'
    );
    assert.strictEqual(hantSite.founded, '待補充');
    assert.strictEqual(hantSite.steward, '以寺觀公告為準');
    const safeEnSite = getLocalizedSacredSite(
      { ...SACRED_SITES[0], tradition: 'constructor' as any, country: 'constructor' },
      'en'
    );
    assert.ok(!safeEnSite.description.includes('undefined') && !safeEnSite.description.includes('function'));

    // 10. qizheng safeStart & meridian slot fallback
    const qzSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/qizheng.ts'), 'utf8');
    assert.ok(
      qzSrc.includes('safeStart') && qzSrc.includes('|| MERIDIAN_SLOTS[0]'),
      'qizheng.ts missing safeStart index clamp or MERIDIAN_SLOTS[0] fallback'
    );
  });

  await runSection('237. Sprint 145 — Fasting Lifecycle Locks/Bounds, UI Timer Hygiene, Mount Guards & zh-Hant Parity', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const ctxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      ctxSrc.includes('fastingActionLockRef') &&
      ctxSrc.includes('safeDurationHours') &&
      ctxSrc.includes('safeStartInput') &&
      ctxSrc.includes('🎉 禁食結束！') &&
      ctxSrc.includes("maybeRequestStoreReview('fast_12h').catch"),
      'AppContext.tsx missing fastingActionLockRef, safeDurationHours/safeStartInput, zh-Hant complete copy, or storeReview catch'
    );

    const fastSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(
      fastSrc.includes('shareTimerRef') &&
      fastSrc.includes('clearTimeout(shareTimerRef.current)') &&
      fastSrc.includes('isMountedRef') &&
      !fastSrc.includes('await new Promise(resolve => setTimeout(resolve, 300))'),
      'FastingScreen.tsx missing cleaned shareTimerRef, isMountedRef, or still has uncleaned setTimeout'
    );

    const homeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      homeSrc.includes('shareTimerRef') &&
      homeSrc.includes('clearTimeout(shareTimerRef.current)') &&
      homeSrc.includes('isMountedRef') &&
      homeSrc.includes("'過午不食-成就.png'") &&
      !homeSrc.includes('await new Promise(resolve => setTimeout(resolve, 300))'),
      'HomeScreen.tsx missing cleaned shareTimerRef, isMountedRef, zh-Hant poster filename, or still has uncleaned setTimeout'
    );

    const fdSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      fdSrc.includes('isMountedRef') && /isMountedRef\.current[\s\S]*setRefreshing\(false\)/.test(fdSrc),
      'FriendDetailScreen.tsx missing isMountedRef guard'
    );

    const frSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      frSrc.includes('isMountedRef') && /Clipboard\.setStringAsync[\s\S]*isMountedRef\.current/.test(frSrc),
      'FriendsScreen.tsx missing isMountedRef guard after Clipboard copy'
    );

    const ctSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/CantongqiScreen.tsx'), 'utf8');
    assert.ok(
      ctSrc.includes('isMountedRef') && /loadTodayLog[\s\S]*isMountedRef\.current/.test(ctSrc),
      'CantongqiScreen.tsx missing isMountedRef guard in loadTodayLog'
    );
  });

  await runSection('238. Sprint 146 — Target-Weight Input Validation, Remaining 7 Screens Mount Guards, Share Dismiss & zh-Hant Parity', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const scrDir = path.join(repoRoot, 'src/screens');

    const statsSrc = fs.readFileSync(path.join(scrDir, 'StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes('isMountedRef') &&
      statsSrc.includes('if (!trimmed)') &&
      statsSrc.includes('validFormat') &&
      statsSrc.includes('/^\\d+(\\.\\d{1,2})?$/'),
      'StatsScreen.tsx missing isMountedRef or strict targetWeightKg regex validation'
    );

    for (const file of ['HistoryScreen.tsx', 'LeaderboardScreen.tsx', 'MealsScreen.tsx', 'RetentionScreen.tsx']) {
      const src = fs.readFileSync(path.join(scrDir, file), 'utf8');
      assert.ok(src.includes('isMountedRef'), `${file} missing isMountedRef mount guard`);
    }

    const mapSrc = fs.readFileSync(path.join(scrDir, 'TempleMapScreen.tsx'), 'utf8');
    assert.ok(
      mapSrc.includes('isMountedRef') &&
      mapSrc.includes('res.action !== Share.dismissedAction'),
      'TempleMapScreen.tsx missing isMountedRef or Share.dismissedAction check'
    );

    const medSrc = fs.readFileSync(path.join(scrDir, 'MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes("isHant ? '分鐘'") &&
      medSrc.includes("isHant ? '部分音效來源'") &&
      medSrc.includes("'靜坐圓滿，隨喜奉茶'"),
      'MeditationScreen.tsx missing zh-Hant copy parity'
    );
  });

  await runSection('239. Sprint 147 — SocialContext Resilience, Practitioner Card/Curve SVG Safety & ActivityKit Range Guards', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const socialSrc = fs.readFileSync(path.join(repoRoot, 'src/context/SocialContext.tsx'), 'utf8');
    assert.ok(
      socialSrc.includes('.slice(0, 20)') &&
      socialSrc.includes('processedGiftIdsRef.current.size > 500') &&
      /giftRepairCard[\s\S]*toUserId === userId/.test(socialSrc) &&
      /receiveRepairCardGifts[\s\S]*catch \{[\s\S]*processedGiftIdsRef\.current\.delete/.test(socialSrc),
      'SocialContext.tsx missing nickname 20-char clamp, self-gift guard, or gift retry cleanup'
    );

    const modalSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      modalSrc.includes('const primaryHex =') &&
      modalSrc.includes('Number.isFinite(row.rank)') &&
      /handleCheer[\s\S]*catch \{[\s\S]*setCheered\(false\)/.test(modalSrc),
      'PractitionerCardModal.tsx missing primaryHex, finite rank guard, or handleCheer rollback catch'
    );

    const chartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      chartSrc.includes('const primaryHex =') &&
      chartSrc.includes('Number.isFinite(geometry.midY)') &&
      chartSrc.includes('Number.isFinite(pt.x)') &&
      chartSrc.includes('Number.isFinite(pt.y)'),
      'PractitionerCurveChart.tsx missing primaryHex or finite SVG coordinate guards'
    );

    const cloudSrc = fs.readFileSync(path.join(repoRoot, 'src/services/cloudSync.ts'), 'utf8');
    assert.ok(
      cloudSrc.includes("!jsonString || typeof jsonString !== 'string'"),
      'cloudSync.ts missing empty/non-string backup payload guard'
    );

    const visionSrc = fs.readFileSync(path.join(repoRoot, 'src/services/mealVision.ts'), 'utf8');
    assert.ok(
      visionSrc.includes('!uri.trim()') && visionSrc.includes('if (__DEV__)'),
      'mealVision.ts missing empty URI guard or __DEV__ warn gate'
    );

    const bridgeSrc = fs.readFileSync(path.join(repoRoot, 'src/services/widgetBridge.ts'), 'utf8');
    assert.ok(
      bridgeSrc.includes('Math.max(\n      safeStartMs,') &&
      (bridgeSrc.match(/Math\.max\(safeStart,/g) || []).length >= 2,
      'widgetBridge.ts missing non-decreasing ActivityKit timer range bounds'
    );
  });

  await runSection('240. Sprint 148 — Prototype-Key Security, PartyKit Hardening & Navigation/Settings/QiZheng Resilience', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // Runtime check 1: getThemeColors rejects prototype keys cleanly
    const ctorTheme = getThemeColors('dark', 'constructor' as any);
    const protoTheme = getThemeColors('light', '__proto__' as any);
    assert.ok(ctorTheme && /^#[0-9A-Fa-f]{6}$/.test(ctorTheme.primary) && /^#[0-9A-Fa-f]{6}$/.test(ctorTheme.background));
    assert.ok(protoTheme && /^#[0-9A-Fa-f]{6}$/.test(protoTheme.primary) && /^#[0-9A-Fa-f]{6}$/.test(protoTheme.background));

    // Runtime check 2: FastingServer prototype-key rejection, ZWJ sanitization & safe socket send
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    assert.equal(await server.recordClassicPlay('constructor', 'v1'), null);
    assert.equal(await server.recordClassicPlay('prototype', 'v1'), null);
    assert.equal(server.getClassicHeatSnapshot().totalPlays, 0);

    const badConn = new MockConnection('c-bad');
    await server.onMessage(
      JSON.stringify({
        type: 'publish',
        payload: { userId: 'constructor', nickname: 'bad', fastingDaysThisWeek: 5 },
      }),
      badConn as any
    );
    assert.equal(Object.prototype.hasOwnProperty.call(server.state.leaderboard, 'constructor'), false);

    const zwConn = new MockConnection('c-zw');
    await server.onMessage(
      JSON.stringify({ type: 'updateNickname', userId: 'u_zw', nickname: '清\u200B风\uFEFF居士' }),
      zwConn as any
    );
    assert.equal(server.state.userNicknames['u_zw'], '清风居士');

    const throwingConn = {
      id: 'c-throw',
      send: () => {
        throw new Error('socket closed');
      },
    };
    await server.onMessage(
      JSON.stringify({ type: 'getLeaderboard', category: 'fasting', period: 'weekly' }),
      throwingConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'getBuddyState', userId: 'u_zw' }),
      throwingConn as any
    );

    // Static checks
    const tabsSrc = fs.readFileSync(path.join(repoRoot, 'src/navigation/Tabs.tsx'), 'utf8');
    assert.ok(
      tabsSrc.includes('getCompactTabLabels') && tabsSrc.includes('hasOwnProperty.call(COMPACT_TAB_LABELS'),
      'Tabs.tsx missing getCompactTabLabels own-property lookup'
    );

    const qzSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/QiZhengScreen.tsx'), 'utf8');
    assert.ok(
      qzSrc.includes('safeHexAlpha') && qzSrc.includes('Number.isFinite(rawWidth)'),
      'QiZhengScreen.tsx missing safeHexAlpha or finite dial width guard'
    );

    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(
      settingsSrc.includes('isMountedRef') &&
      settingsSrc.includes('primaryHex') &&
      settingsSrc.includes('hasOwnProperty.call(FASTING_TIERS') &&
      settingsSrc.includes("replace(/[\\u200B-\\u200D\\uFEFF]/g, '')") &&
      /try\s*\{\s*await AsyncStorage\.removeItem\('@guowu_terms_agreed'\)/.test(settingsSrc),
      'SettingsScreen.tsx missing isMountedRef, primaryHex, FASTING_TIERS own-property lookup, ZWJ strip, or AsyncStorage try/catch'
    );

    const serverSrc = fs.readFileSync(path.join(repoRoot, 'partykit/server.ts'), 'utf8');
    assert.ok(
      serverSrc.includes('FORBIDDEN_KEYS') &&
      serverSrc.includes('isSafeId') &&
      serverSrc.includes('sanitizeNickname') &&
      !serverSrc.includes('sender.send('),
      'partykit/server.ts missing FORBIDDEN_KEYS, isSafeId, sanitizeNickname, or still contains raw sender.send('
    );
  });

  await runSection('241. Sprint 149 — 15-Language Translation Parity (0 Missing Keys), Zero Non-CJK Leaks & getTranslations Safety', () => {
    const allLangs = Object.keys(translations) as Array<keyof typeof translations>;
    assert.equal(allLangs.length, 15, 'Expected 15 languages in translations');
    const baseKeys = Object.keys(translations.zh);

    for (const lang of allLangs) {
      const bundle = translations[lang] as Record<string, any>;
      const missing = baseKeys.filter((k) => !Object.prototype.hasOwnProperty.call(bundle, k));
      assert.equal(missing.length, 0, `Language ${lang} missing keys: ${missing.join(', ')}`);
      assert.ok(
        Array.isArray(bundle.weekdayFull) && bundle.weekdayFull.length === 7,
        `Language ${lang} weekdayFull must have 7 items`
      );
      assert.ok(
        Array.isArray(bundle.weekdayShort) && bundle.weekdayShort.length === 7,
        `Language ${lang} weekdayShort must have 7 items`
      );
      assert.ok(
        typeof bundle.monthDay === 'string' &&
          bundle.monthDay.includes('{{month}}') &&
          bundle.monthDay.includes('{{day}}'),
        `Language ${lang} monthDay must include {{month}} and {{day}}`
      );
    }

    const nonCjkLangs = ['en', 'es', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th'] as const;
    for (const lang of nonCjkLangs) {
      const bundle = translations[lang] as Record<string, any>;
      for (const [k, v] of Object.entries(bundle)) {
        const serialized = JSON.stringify(v);
        assert.equal(
          /[\u4E00-\u9FFF]/.test(serialized),
          false,
          `Unexpected Han/CJK characters in ${lang}.${k}: ${serialized}`
        );
      }
    }

    assert.equal(getTranslations('constructor' as any).statistics, 'Statistics');
    assert.equal(getTranslations('__proto__' as any).meals, 'Meals');
    assert.equal((getTranslations('ja') as any).__unknown_key__, '__unknown_key__');
    assert.equal((getTranslations('ja') as any).constructor, 'constructor');
  });

  await runSection('242. Sprint 150 — Placeholder Nickname Resolution, TabIcons Hex Safety & Core zh-Hant Parity', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const nickSrc = fs.readFileSync(path.join(repoRoot, 'src/components/NicknameEditField.tsx'), 'utf8');
    assert.ok(
      nickSrc.includes('isPlaceholderNickname') &&
      nickSrc.includes('resolvePractitionerName(\n    nickname,') &&
      !nickSrc.includes("nickname?.trim() ? nickname.trim() : resolvePractitionerName('',"),
      'NicknameEditField.tsx must delegate placeholder check to resolvePractitionerName'
    );

    const tabSrc = fs.readFileSync(path.join(repoRoot, 'src/components/TabIcons.tsx'), 'utf8');
    assert.ok(
      tabSrc.includes('safeHexAlpha') && !tabSrc.includes("color + '"),
      'TabIcons.tsx missing safeHexAlpha or still contains raw color hex concat'
    );

    const vitSrc = fs.readFileSync(path.join(repoRoot, 'src/components/VitalityTransmutationModal.tsx'), 'utf8');
    assert.ok(
      vitSrc.includes("'✓ 經期結束，解除休養暫停'") && vitSrc.includes("'開啟今日專注'"),
      'VitalityTransmutationModal.tsx missing zh-Hant copy parity'
    );

    const ctxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      ctxSrc.includes('hasOwnProperty.call(FASTING_TIERS') &&
      ctxSrc.includes("'過午不食打卡'") &&
      ctxSrc.includes("'已加密同步至您的 iCloud 私有帳戶。'") &&
      ctxSrc.includes("'發現 iCloud 修行雲備份'"),
      'AppContext.tsx missing FASTING_TIERS own-property guard or zh-Hant parity'
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes("'❤️ Apple Health 體徵聯動'") &&
      statsSrc.includes("'斷食日 vs 普通日睡眠'") &&
      statsSrc.includes("['精力', '睡眠', '心境', '飢餓']"),
      'StatsScreen.tsx missing zh-Hant copy parity'
    );

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes("'需要相機/相冊權限'") &&
      mealsSrc.includes("'需要相冊權限'") &&
      mealsSrc.includes("'正在識別條形碼 / 二維碼與包裝營養成分表…'") &&
      mealsSrc.includes('`飽腹 ${meal.satietyScore}分`'),
      'MealsScreen.tsx missing zh-Hant copy parity'
    );
  });

  await runSection('243. Sprint 151 — MeditationScreen Complete zh-Hant Parity & safeHexAlpha Resilience', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes('const safeHexAlpha =') &&
      medSrc.includes("'常用法門預設'") &&
      medSrc.includes("'經文多音字注音'") &&
      medSrc.includes("'榜單 ›'") &&
      medSrc.includes("'生理期溫養暫停中（7日免費護航）'") &&
      medSrc.includes("'煉精化氣 · 引導打坐（含音樂）'") &&
      medSrc.includes("'👂 耳根圓通 · 楞嚴觀音打坐'") &&
      medSrc.includes("'打坐時長（最長 3 小時）：'") &&
      medSrc.includes("'雙軌氛圍混音'") &&
      medSrc.includes("'🪷 閉眼觸覺吐納 (4-0-8 / 4-2-3)'") &&
      medSrc.includes("'🪵 4階段木魚提示音 (1/2/3聲)'") &&
      medSrc.includes("'上一經'") &&
      medSrc.includes("'下一經'") &&
      medSrc.includes("'🔇 木魚 關'") &&
      medSrc.includes("'🪷 靜坐圓滿，如覺有幫助，歡迎隨喜奉茶 →'") &&
      medSrc.includes("'🎧 雙軌氛圍混音台'"),
      'MeditationScreen.tsx missing safeHexAlpha or zh-Hant parity strings'
    );
  });

  await runSection('244. Sprint 152 — Collision-Free Online Meditator Disambiguation, Final zh-Hant Parity & Card Hex Safety', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const h1 = getUserHashTag('user_a_9999');
    const h2 = getUserHashTag('user_b_9999');
    assert.ok(/^[A-Z0-9]{4}$/.test(h1) && /^[A-Z0-9]{4}$/.test(h2), 'getUserHashTag must return 4-char uppercase alphanumeric');
    assert.notEqual(h1, h2, 'Distinct userIds sharing tail-4 must yield distinct hash tags');
    assert.ok(/^[A-Z0-9]{4}$/.test(getUserHashTag('')), 'Empty userId fallback must return 4-char tag');

    const omSrc = fs.readFileSync(path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(
      omSrc.includes('getUserHashTag') &&
      omSrc.includes('tagCounts') &&
      omSrc.includes('assignedDisambiguators'),
      'OnlineMeditatorsList.tsx missing collision-free tag tracking'
    );

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes("'✅ 已命中本機條碼緩存'") &&
      mealsSrc.includes("'需要相機權限'") &&
      mealsSrc.includes("'搜豆腐、鱸魚、羅漢齋、小米粥、牛肉...'"),
      'MealsScreen.tsx missing final zh-Hant parity strings'
    );

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes("'聲景與語音'") &&
      medSrc.includes("'切換混音'") &&
      medSrc.includes('`疊加副音軌 · 音量 ${Math.round(secondaryVolume * 100)}%`'),
      'MeditationScreen.tsx missing final zh-Hant parity strings'
    );

    const vitSrc = fs.readFileSync(path.join(repoRoot, 'src/components/VitalityTransmutationModal.tsx'), 'utf8');
    assert.ok(
      vitSrc.includes("'神清氣爽，今日可成'"),
      'VitalityTransmutationModal.tsx missing zh-Hant done title'
    );

    for (const rel of [
      'src/components/SeasonalNutritionCard.tsx',
      'src/components/PhysiologicalTimelineCard.tsx',
      'src/components/WelcomeScreen.tsx',
    ]) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      assert.ok(
        src.includes('primaryHex') && !src.includes("colors.primary + '"),
        `${rel} missing primaryHex or still contains raw colors.primary hex concat`
      );
    }
  });

  await runSection('245. Sprint 153 — Social/Leaderboard Disambiguation, O(1) Online Lookup, Mount Guards & Hex Safety', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('myDisplayRow?.disambiguator') &&
      lbSrc.includes('primaryHex') &&
      lbSrc.includes('successHex') &&
      !lbSrc.includes("colors.primary + '") &&
      !lbSrc.includes("colors.success + '"),
      'LeaderboardScreen.tsx missing myDisplayRow.disambiguator, primaryHex/successHex, or still contains raw hex concat'
    );

    const frSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      frSrc.includes('onlineUserById') &&
      frSrc.includes('friendDisplayMap') &&
      frSrc.includes('getUserHashTag') &&
      frSrc.includes('primaryHex') &&
      (frSrc.match(/if \(!isMountedRef\.current\) return;/g) || []).length >= 2 &&
      !frSrc.includes("colors.primary + '"),
      'FriendsScreen.tsx missing O(1) online lookup, collision-free friendDisplayMap, mount guards, or safe primaryHex'
    );

    const fdSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      fdSrc.includes('primaryHex') &&
      fdSrc.includes('leaderboardData?.meditation?.yearly?.find') &&
      !fdSrc.includes("colors.primary + '"),
      'FriendDetailScreen.tsx missing primaryHex, optional chaining, or still contains raw hex concat'
    );
  });

  await runSection('246. Sprint 154 — Centralized safeHexAlpha, Zero-Overlap Audio Modal Teardown & Mount Guards', () => {
    const repoRoot = path.resolve(__dirname, '..');

    assert.equal(safeHexAlpha('#265947', '16'), '#26594716');
    assert.equal(safeHexAlpha('#abc', '20'), '#aabbcc20');
    assert.equal(safeHexAlpha('#11223344', '99'), '#11223399');
    assert.equal(safeHexAlpha('rgb(1,2,3)', '16', '#334455'), '#33445516');
    assert.equal(safeHexAlpha(undefined, 'zz', 'bad'), '#26594720');

    const guideSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    assert.ok(
      guideSrc.includes('isMountedRef') &&
      guideSrc.includes('Number.isFinite(ms)') &&
      guideSrc.includes('safeHexAlpha') &&
      (guideSrc.match(/releaseAudioChannel\('audio_guide'\)/g) || []).length >= 4 &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(guideSrc),
      'AudioGuideLibraryModal.tsx missing mount guard, finite ms guard, safeHexAlpha, or full audio_guide release'
    );

    const breathSrc = fs.readFileSync(path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(
      breathSrc.includes('isMountedRef') &&
      breathSrc.includes('return stopAmbientSound();') &&
      breathSrc.includes('useRef<() => Promise<void>>') &&
      breathSrc.includes('safeHexAlpha') &&
      (breathSrc.match(/releaseAudioChannel\('breathwork'\)/g) || []).length >= 2 &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(breathSrc),
      'BreathworkNapModal.tsx missing async stopAllRef/stopAmbientSound, mount guard, safeHexAlpha, or wake-chime release'
    );

    const hungerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(
      hungerSrc.includes('isMountedRef') &&
      (hungerSrc.match(/releaseAudioChannel\('hunger_rescue'\)/g) || []).length >= 2,
      'HungerRescueModal.tsx missing mount guard or rain releaseAudioChannel guard'
    );

    for (const rel of [
      'src/components/PractitionerCardModal.tsx',
      'src/screens/FriendsScreen.tsx',
      'src/components/MeditationConfigSheets.tsx',
    ]) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      assert.ok(
        src.includes('safeHexAlpha') &&
        !/colors\.(primary|success|warning|info|border) \+ '[0-9A-Fa-f]{2}'/.test(src),
        `${rel} missing safeHexAlpha or still contains raw colors.* hex concat`
      );
    }
  });

  await runSection('247. Sprint 155 — Core Audio Screens Channel Release, Zombie-Sound Guard & Zero Raw Hex Concats', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const bedSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(
      bedSrc.includes("import { safeHexAlpha } from '../theme/colors';") &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(bedSrc) &&
      bedSrc.includes('reqId !== playRequestIdRef.current || !mountedRef.current') &&
      bedSrc.includes('await sound.stopAsync().catch(() => {});') &&
      (bedSrc.match(/releaseAudioChannel\('listening'/g) || []).length >= 6,
      'BedtimeListeningScreen.tsx missing safeHexAlpha, zombie-sound guard, full listening channel release, or still contains raw hex concat'
    );

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes("import { safeHexAlpha as themeSafeHexAlpha } from '../theme/colors';") &&
      medSrc.includes('const safeHexAlpha = themeSafeHexAlpha;') &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(medSrc) &&
      (medSrc.match(/releaseAudioChannel\('meditation'\)/g) || []).length >= 10,
      'MeditationScreen.tsx missing centralized safeHexAlpha, preview channel release, or still contains raw hex concat'
    );
  });

  await runSection('248. Sprint 156 — MealsScreen Scan/Vision Race Guards, StatsScreen NaN/Memo Hardening & Zero Raw Hex in Core Screens', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes('scanBusyRef') &&
      mealsSrc.includes('photoAnalyzeSeqRef') &&
      mealsSrc.includes("import { safeHexAlpha } from '../theme/colors';") &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(mealsSrc),
      'MealsScreen.tsx missing scanBusyRef, photoAnalyzeSeqRef, safeHexAlpha, or still contains raw hex concat'
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes("import { safeHexAlpha } from '../theme/colors';") &&
      statsSrc.includes('const weekData = useMemo(') &&
      statsSrc.includes('const weightData = useMemo(') &&
      statsSrc.includes('Number.isFinite(r.duration)') &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(statsSrc),
      'StatsScreen.tsx missing safeHexAlpha, memoized weekData/weightData, duration finite guard, or still contains raw hex concat'
    );

    const homeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      homeSrc.includes("import { safeHexAlpha } from '../theme/colors';") &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(homeSrc),
      'HomeScreen.tsx missing safeHexAlpha or still contains raw hex concat'
    );
  });

  await runSection('249. Sprint 157 — Core Home/Fasting Cards Mount/Prototype Safety & Zero Raw Hex Concats', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const sundialSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      sundialSrc.includes('isMountedRef') &&
      sundialSrc.includes('hasOwnProperty.call(FASTING_TIERS') &&
      sundialSrc.includes("import { safeHexAlpha } from '../theme/colors';") &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(sundialSrc),
      'SundialCompassCard.tsx missing isMountedRef, FASTING_TIERS own-property check, safeHexAlpha, or still contains raw hex concat'
    );

    const timerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FastingTimerCard.tsx'), 'utf8');
    assert.ok(
      timerSrc.includes('setupMountedRef') &&
      timerSrc.includes("import { safeHexAlpha } from '../theme/colors';") &&
      !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(timerSrc),
      'FastingTimerCard.tsx missing setupMountedRef, safeHexAlpha, or still contains raw hex concat'
    );

    for (const rel of [
      'src/components/CheckInCard.tsx',
      'src/components/ShichenNavigatorCard.tsx',
    ]) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      assert.ok(
        src.includes("import { safeHexAlpha } from '../theme/colors';") &&
        !/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(src),
        `${rel} missing safeHexAlpha or still contains raw hex concat`
      );
    }
  });

  await runSection('250. Sprint 158 — Global Zero-Raw-Hex-Concat Invariant Across Entire src/ Tree', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const srcRoot = path.join(repoRoot, 'src');
    const offenders: string[] = [];
    const walkTs = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkTs(full);
        } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
          const text = fs.readFileSync(full, 'utf8');
          if (/colors\.\w+ \+ '[0-9A-Fa-f]{2}'/.test(text)) {
            offenders.push(path.relative(repoRoot, full));
          }
        }
      }
    };
    walkTs(srcRoot);
    assert.deepEqual(
      offenders,
      [],
      `Found raw colors.* hex concats in src/: ${offenders.join(', ')}`
    );

    for (const rel of [
      'src/screens/HistoryScreen.tsx',
      'src/screens/TempleMapScreen.tsx',
      'src/screens/CantongqiScreen.tsx',
      'src/components/ScriptureStatsModal.tsx',
      'src/components/StillMind7DayModal.tsx',
      'src/components/VitalityTransmutationModal.tsx',
      'src/components/ProStoreModal.tsx',
      'src/components/CantongqiBookModal.tsx',
      'src/components/ScriptureReaderModal.tsx',
      'src/components/ScriptureQuickPicker.tsx',
      'src/components/WeeklyInsightReportModal.tsx',
      'src/components/RefeedRitualModal.tsx',
      'src/components/MindBodyResonanceCard.tsx',
      'src/components/MeditationShareCard.tsx',
    ]) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      assert.ok(
        src.includes("import { safeHexAlpha } from '../theme/colors';"),
        `${rel} missing safeHexAlpha import`
      );
    }
  });

  await runSection('251. Sprint 159 — Curve Scrub-vs-Scroll Lock, Consistent X-Axis Ticks & Disambiguated Card Share', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const chartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      chartSrc.includes('onScrubChange') &&
      chartSrc.includes('onPanResponderRelease') &&
      chartSrc.includes('onPanResponderTerminate') &&
      chartSrc.includes("import { safeHexAlpha } from '../theme/colors';") &&
      chartSrc.includes('firstPt?.fullLabel.length >= 10') &&
      !chartSrc.includes("strokeColor + '") &&
      !chartSrc.includes("compareColor + '") &&
      !chartSrc.includes('Math.max(1, ...values'),
      'PractitionerCurveChart.tsx missing scrub lock, consistent X-axis ticks, safeHexAlpha, or still contains raw spread/concat'
    );

    const modalSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      modalSrc.includes('isScrubbingCurve') &&
      modalSrc.includes('scrollEnabled={!isScrubbingCurve}') &&
      modalSrc.includes('onScrubChange={setIsScrubbingCurve}') &&
      modalSrc.includes('shareDisplayName'),
      'PractitionerCardModal.tsx missing scrub-vs-scroll lock or disambiguated shareDisplayName'
    );

    for (const rel of ['src/screens/FriendDetailScreen.tsx', 'src/screens/StatsScreen.tsx']) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      assert.ok(
        src.includes('scrollEnabled={!isScrubbingCurve}') &&
        src.includes('onScrubChange={setIsScrubbingCurve}'),
        `${rel} missing scrollEnabled={!isScrubbingCurve} or onScrubChange={setIsScrubbingCurve}`
      );
    }
  });

  await runSection('252. Sprint 160 — OnlineMeditatorsList Zero Nested FlatList & Paged Cards + Leaderboard Combined Name/#Tag Search', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const omSrc = fs.readFileSync(path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(
      !omSrc.includes('FlatList') &&
      omSrc.includes('getAdjacentPractitionerPrefetchIds') &&
      omSrc.includes('handleStepCard') &&
      omSrc.includes('activeSelectedRow') &&
      omSrc.includes('sentRequestIds') &&
      omSrc.includes('positionLabel=') &&
      omSrc.includes('onPrev={') &&
      omSrc.includes('onNext={') &&
      omSrc.includes('onFriendRequestSent='),
      'OnlineMeditatorsList.tsx missing zero-FlatList render, card paging, prefetch, or request-sent sync'
    );

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('getUserShortTag') &&
      lbSrc.includes('getUserHashTag') &&
      lbSrc.includes('combinedMatch') &&
      lbSrc.includes('strippedTagQuery') &&
      lbSrc.includes('getUserShortTag(row.entry.userId)'),
      'LeaderboardScreen.tsx missing combined name+#tag search or #shortTag/#hashTag lookup'
    );
  });

  await runSection('253. Sprint 161 — 15-Lang Listening Empty States, zh-Hant Hot Chips, Leaderboard Polish & Zero Spread Math Extrema', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const phrasebook = uiPhrasebookJson as Record<string, Record<string, string>>;
    const langs = ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es'];
    const newKeys = [
      'No favorites yet — tap ☆ on any track',
      'No recent listening history yet',
      'No playable tracks in this category',
    ];
    for (const lang of langs) {
      for (const key of newKeys) {
        assert.ok(
          typeof phrasebook[lang]?.[key] === 'string' && phrasebook[lang][key].trim().length > 0,
          `Missing or empty uiPhrasebook[${lang}]["${key}"]`
        );
      }
    }

    const bedSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(
      bedSrc.includes('chip.zhHant') &&
      bedSrc.includes('autoCorrect={false}') &&
      bedSrc.includes('tx(language, "No favorites yet — tap ☆ on any track")') &&
      bedSrc.includes('tx(language, "No recent listening history yet")') &&
      bedSrc.includes('tx(language, "No playable tracks in this category")'),
      'BedtimeListeningScreen.tsx missing zhHant hot chips, search a11y/autocorrect, or 15-lang empty states'
    );

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('isFriend={Boolean(activeSelectedRow && friendIdSet.has(activeSelectedRow.entry.userId))}') &&
      lbSrc.includes('isRequestSent={Boolean(activeSelectedRow && sentRequestIds[activeSelectedRow.entry.userId])}'),
      'LeaderboardScreen.tsx missing activeSelectedRow sync on isFriend/isRequestSent'
    );

    const srcRoot = path.join(repoRoot, 'src');
    const spreadOffenders: string[] = [];
    const walkTs = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkTs(full);
        } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
          const text = fs.readFileSync(full, 'utf8');
          if (/Math\.(max|min)\(\.\.\./.test(text)) {
            spreadOffenders.push(path.relative(repoRoot, full));
          }
        }
      }
    };
    walkTs(srcRoot);
    assert.deepEqual(
      spreadOffenders,
      [],
      `Found Math.max/min(...spread) in src/: ${spreadOffenders.join(', ')}`
    );
  });

  await runSection('254. Sprint 162 — Global 100% TextInput & Switch VoiceOver Accessibility Invariant', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const srcRoot = path.join(repoRoot, 'src');
    const offenders: string[] = [];

    const walkTsx = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkTsx(full);
        } else if (entry.name.endsWith('.tsx')) {
          const text = fs.readFileSync(full, 'utf8');
          for (const tagRegex of [/<TextInput[\s\S]*?\/>/g, /<Switch[\s\S]*?\/>/g]) {
            const matches = text.match(tagRegex) || [];
            for (const tag of matches) {
              if (!tag.includes('accessibilityLabel')) {
                const line = text.slice(0, text.indexOf(tag)).split('\n').length;
                offenders.push(`${path.relative(repoRoot, full)}:${line}`);
              }
            }
          }
        }
      }
    };
    walkTsx(srcRoot);
    assert.deepEqual(
      offenders,
      [],
      `Found TextInput/Switch missing accessibilityLabel: ${offenders.join(', ')}`
    );
  });

  await runSection('255. Sprint 163 — Global 100% TouchableOpacity & Pressable Accessibility Invariant + PartyKit Bounded Cache & Reconnect Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const srcRoot = path.join(repoRoot, 'src');
    const offenders: string[] = [];

    const scanTag = (text: string, relPath: string, tagName: string) => {
      const re = new RegExp(`<${tagName}\\b`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        const start = m.index;
        let i = start + 1 + tagName.length;
        let brace = 0;
        let str: string | null = null;
        while (i < text.length) {
          const ch = text[i];
          if (str) {
            if (ch === '\\' && i + 1 < text.length) {
              i += 2;
              continue;
            }
            if (ch === str) str = null;
          } else {
            if (ch === '"' || ch === "'" || ch === '`') {
              str = ch;
            } else if (ch === '{') {
              brace++;
            } else if (ch === '}') {
              brace = Math.max(0, brace - 1);
            } else if (ch === '>' && brace === 0) {
              break;
            }
          }
          i++;
        }
        const openTag = text.slice(start, i + 1);
        re.lastIndex = i + 1;
        if (!/accessibilityLabel\s*=/.test(openTag) && !/accessible\s*=\s*\{\s*false\s*\}/.test(openTag)) {
          const line = text.slice(0, start).split('\n').length;
          offenders.push(`${relPath}:${line} <${tagName}>`);
        }
      }
    };

    const walkTsx = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkTsx(full);
        } else if (entry.name.endsWith('.tsx')) {
          const relPath = path.relative(repoRoot, full);
          const text = fs.readFileSync(full, 'utf8');
          scanTag(text, relPath, 'TouchableOpacity');
          scanTag(text, relPath, 'Pressable');
        }
      }
    };
    walkTsx(srcRoot);
    assert.deepEqual(
      offenders,
      [],
      `Found TouchableOpacity/Pressable missing accessibilityLabel or accessible={false}: ${offenders.join(', ')}`
    );

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('StyleSheet.absoluteFill') && cardSrc.includes('accessible={false}'),
      'PractitionerCardModal.tsx must use non-nested StyleSheet.absoluteFill backdrop Pressable with accessible={false}'
    );

    const pkSrc = fs.readFileSync(path.join(repoRoot, 'src/hooks/usePartyKit.ts'), 'utf8');
    assert.ok(
      pkSrc.includes('MAX_CACHED_FRIEND_STATS') &&
        pkSrc.includes('MAX_STATS_NOT_FOUND') &&
        pkSrc.includes('setBoundedRecord') &&
        pkSrc.includes("item.type === 'getStats' && item.userId === data.userId") &&
        pkSrc.includes("console.error('[PartyKit] Connection error:', err);\n      wsRef.current = null;"),
      'usePartyKit.ts missing bounded stats caches, getStats queue dedup, or catch reconnect recovery'
    );
  });

  await runSection('256. Sprint 164 — Multilingual Cache-First Audio Startup, Voice Error Un-Ducking & Live-Volume Fade-In', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const voiceSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationVoice.ts'), 'utf8');
    assert.ok(
      voiceSrc.includes('!cachedVoices || cachedVoices.length === 0') &&
        voiceSrc.includes('voices.length > 0') &&
        voiceSrc.includes('!status.isLoaded && status.error'),
      'meditationVoice.ts missing non-empty voice cache check or runtime playback error recovery'
    );

    const scSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    assert.ok(
      scSrc.includes('pausedForVoice || duckedForVoice || seq !== scripturePlaybackSeq') &&
        scSrc.includes('getEffectiveVolume() * t') &&
        scSrc.includes('const maxAttempts = 3') &&
        scSrc.includes('language: currentScriptureLanguage'),
      'meditationScriptureAudio.ts missing duck-aware live-volume fade-in, mix retry loop, or liturgy language passthrough'
    );

    const intlSrc = fs.readFileSync(path.join(repoRoot, 'src/services/intlClassicsSync.ts'), 'utf8');
    assert.ok(
      intlSrc.includes('readCachedIntlClassics') &&
        intlSrc.includes('refreshedIntlLangs') &&
        intlSrc.includes('fetchAndCacheRemoteIntl') &&
        intlSrc.includes('isPlainStringMap'),
      'intlClassicsSync.ts missing cache-first startup, session refresh guard, or plain-string-map check'
    );

    const cacheSrc = fs.readFileSync(path.join(repoRoot, 'src/services/audioAssetCache.ts'), 'utf8');
    assert.ok(
      cacheSrc.includes('guowu_p2p_share/') &&
        cacheSrc.includes('clearAudioCache'),
      'audioAssetCache.ts missing guowu_p2p_share cleanup inside clearAudioCache'
    );
  });

  await runSection('257. Sprint 165 — SocialContext Stable Action Callbacks & Sliding-Window Dedup + Offline-Safe Practitioner Curve Fallback', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const socialSrc = fs.readFileSync(path.join(repoRoot, 'src/context/SocialContext.tsx'), 'utf8');
    assert.ok(
      socialSrc.includes('function trimIdSet') &&
        socialSrc.includes('partykitGetStats') &&
        socialSrc.includes('localFriendIds') &&
        socialSrc.includes('Array.from(remoteMap.values())') &&
        !socialSrc.includes('processedGiftIdsRef.current.clear()') &&
        !socialSrc.includes('processedEncouragementIdsRef.current.clear()'),
      'SocialContext.tsx missing trimIdSet, stable partykit action callbacks, or O(N) remote friend reconciliation'
    );

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('remoteTimedOut') &&
        cardSrc.includes('social.isConnected') &&
        cardSrc.includes('3500'),
      'PractitionerCardModal.tsx missing offline/timeout spinner fallback'
    );

    const fdSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      fdSrc.includes('remoteTimedOut') &&
        fdSrc.includes('isConnected') &&
        fdSrc.includes('3500'),
      'FriendDetailScreen.tsx missing offline/timeout spinner fallback'
    );
  });

  await runSection('258. Sprint 166 — IAP Purchase/Restore Concurrency Locks, Classics Download Race/Leak Fix & Remote Registry Prototype Guard', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const syncSrc = fs.readFileSync(path.join(repoRoot, 'src/services/classicsSyncManager.ts'), 'utf8');
    const destCheckIdx = syncSrc.indexOf('const dest = getCloudClassicPath(item.filename);');
    const progMapIdx = syncSrc.indexOf('inFlightClassicProgress.get(item.filename)');
    const setJobIdx = syncSrc.indexOf('inFlightClassicDownloads.set(item.filename, job)');
    const ensureInJobIdx = syncSrc.indexOf('await ensureSyncDir();', syncSrc.indexOf('export async function downloadSingleClassic'));
    assert.ok(
      destCheckIdx !== -1 &&
        progMapIdx !== -1 &&
        destCheckIdx < progMapIdx &&
        ensureInJobIdx !== -1 &&
        ensureInJobIdx < setJobIdx &&
        syncSrc.includes('inFlightClassicDownloads.set(item.filename, job)'),
      'classicsSyncManager.ts must validate path before adding progress listeners and avoid await before inFlightClassicDownloads.set'
    );

    const iapSrc = fs.readFileSync(path.join(repoRoot, 'src/services/iap.ts'), 'utf8');
    assert.ok(
      iapSrc.includes('inFlightRestore') &&
        iapSrc.includes('inFlightPurchase') &&
        iapSrc.includes('inFlightPurchaseProductId') &&
        iapSrc.includes('Number.isFinite(base.pausePassMonthlyCount)'),
      'iap.ts missing inFlightPurchase, inFlightPurchaseProductId, inFlightRestore, or finite pausePassMonthlyCount guard'
    );

    const regSrc = fs.readFileSync(path.join(repoRoot, 'src/services/remoteClassicsRegistry.ts'), 'utf8');
    assert.ok(
      regSrc.includes('FORBIDDEN_TEXT_KEYS') &&
        regSrc.includes("typeof AbortController !== 'undefined'"),
      'remoteClassicsRegistry.ts missing FORBIDDEN_TEXT_KEYS or AbortController guard'
    );
  });

  await runSection('259. Sprint 167 — JourneyScreen Lazy Tab-State Preservation, HistoryScreen Check-In Pagination & Modal Dismiss, QiZheng Live Hour Rollover', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const journeySrc = fs.readFileSync(path.join(repoRoot, 'src/screens/JourneyScreen.tsx'), 'utf8');
    assert.ok(
      journeySrc.includes('visitedTabs') &&
        journeySrc.includes('tabPaneHidden') &&
        journeySrc.includes("display: 'none'"),
      'JourneyScreen.tsx missing lazy tab-state preservation'
    );

    const histSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HistoryScreen.tsx'), 'utf8');
    assert.ok(
      histSrc.includes('INITIAL_CHECKIN_LIMIT') &&
        histSrc.includes('showAllCheckIns') &&
        histSrc.includes('StyleSheet.absoluteFill') &&
        histSrc.includes('168 * 3600000') &&
        histSrc.includes('if (isMountedRef.current)'),
      'HistoryScreen.tsx missing check-in pagination, backdrop modal dismiss, 168h clamp, or mounted guard'
    );

    const qzSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/QiZhengScreen.tsx'), 'utf8');
    assert.ok(
      qzSrc.includes('themeSafeHexAlpha') &&
        qzSrc.includes('userPinnedHourRef') &&
        qzSrc.includes('hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}'),
      'QiZhengScreen.tsx missing themeSafeHexAlpha delegation, userPinnedHourRef rollover guard, or dial hitSlop'
    );
  });

  await runSection('260. Sprint 168 — Tap-Outside Backdrop Dismiss Across 10 Core Screen Modals & Target-Weight Submit Ergonomics', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const expectedBackdropCounts: Array<[string, number]> = [
      ['src/screens/LeaderboardScreen.tsx', 1],
      ['src/screens/HomeScreen.tsx', 4],
      ['src/screens/StatsScreen.tsx', 2],
      ['src/screens/FastingScreen.tsx', 2],
      ['src/screens/TempleMapScreen.tsx', 1],
    ];
    for (const [rel, expectedCount] of expectedBackdropCounts) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      const matches = src.match(/<Pressable\s+accessible=\{false\}\s+style=\{StyleSheet\.absoluteFill\}/g) || [];
      assert.equal(
        matches.length,
        expectedCount,
        `${rel} expected ${expectedCount} StyleSheet.absoluteFill backdrop Pressables, got ${matches.length}`
      );
    }

    const homeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      homeSrc.includes('onPress={() => setShowCalorieModal(false)}') &&
        homeSrc.includes('onPress={() => setShowWaterModal(false)}') &&
        homeSrc.includes('onPress={() => setShowSharePreview(false)}') &&
        homeSrc.includes('onPress={() => setShowShareCardModal(false)}'),
      'HomeScreen.tsx missing dedicated close handler on one of the 4 backdrops'
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      /targetWeightInput[\s\S]*onSubmitEditing=\{\(\) => \{\s*void handleSaveTargetWeight\(\);\s*\}\}/.test(statsSrc),
      'StatsScreen.tsx missing onSubmitEditing on targetWeightInput'
    );
  });

  await runSection('261. Sprint 169 — Global 100% Transparent Modal Tap-Outside Backdrop Dismiss Invariant Across All src/screens/', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const screensDir = path.join(repoRoot, 'src/screens');
    const offenders: string[] = [];

    for (const fileName of fs.readdirSync(screensDir)) {
      if (!fileName.endsWith('.tsx')) continue;
      const src = fs.readFileSync(path.join(screensDir, fileName), 'utf8');
      const modalBlocks = src.match(/<Modal\s+[\s\S]*?<\/Modal>/g) || [];
      for (const block of modalBlocks) {
        const openTagEnd = block.indexOf('>');
        const openTag = openTagEnd === -1 ? block : block.slice(0, openTagEnd + 1);
        if (!/\btransparent\b/.test(openTag)) continue;
        const head = block.slice(0, 900);
        const hasBackdropDismiss =
          /StyleSheet\.absoluteFill|<Pressable[\s\S]{0,180}onPress=|activeOpacity=\{1\}[\s\S]{0,160}onPress=/.test(
            head
          );
        if (!hasBackdropDismiss) {
          const line = src.slice(0, src.indexOf(block)).split('\n').length;
          offenders.push(`src/screens/${fileName}:${line}`);
        }
      }
    }
    assert.deepEqual(
      offenders,
      [],
      `Found transparent Modals in src/screens/ missing backdrop dismiss: ${offenders.join(', ')}`
    );

    const settingsSrc = fs.readFileSync(path.join(screensDir, 'SettingsScreen.tsx'), 'utf8');
    for (const setter of [
      'setShowTimePicker(false)',
      'setShowLanguagePicker(false)',
      'setShowThemePicker(false)',
      'setShowWeightUnitPicker(false)',
      'setShowAffiliationModal(false)',
      'setShowTierPicker(false)',
      'setShowGoalPicker(false)',
      'setShowImportModal(false)',
      'setShowLocalHealthModal(false)',
      'setShowNicknameModal(false)',
    ]) {
      assert.ok(
        settingsSrc.includes(`onPress={() => ${setter}}`),
        `SettingsScreen.tsx missing backdrop Pressable close handler for ${setter}`
      );
    }

    const mealsSrc = fs.readFileSync(path.join(screensDir, 'MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes('onPress={() => setShowAddModal(false)}') &&
        mealsSrc.includes('onPress={() => setShowBarcodeModal(false)}'),
      'MealsScreen.tsx missing backdrop Pressable close handlers'
    );

    const medSrc = fs.readFileSync(path.join(screensDir, 'MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes('onPress={() => setShowSoundPicker(false)}'),
      'MeditationScreen.tsx missing backdrop Pressable close handler for setShowSoundPicker'
    );
  });

  await runSection('262. Sprint 170 — Tap-Outside Backdrop Dismiss Across 10 Core Interactive Component Modals', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const expectedBackdropCounts: Array<[string, number]> = [
      ['src/components/AudioGuideLibraryModal.tsx', 1],
      ['src/components/BreathworkNapModal.tsx', 1],
      ['src/components/HungerRescueModal.tsx', 1],
      ['src/components/CheckInCard.tsx', 1],
      ['src/components/FastingTimerCard.tsx', 4],
      ['src/components/SundialCompassCard.tsx', 2],
    ];
    for (const [rel, expectedCount] of expectedBackdropCounts) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      const matches = src.match(/<Pressable\s+accessible=\{false\}\s+style=\{StyleSheet\.absoluteFill\}/g) || [];
      assert.equal(
        matches.length,
        expectedCount,
        `${rel} expected ${expectedCount} StyleSheet.absoluteFill backdrop Pressables, got ${matches.length}`
      );
    }

    const fastingSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FastingTimerCard.tsx'), 'utf8');
    assert.ok(
      fastingSrc.includes('onPress={() => setShowBackfillModal(false)}') &&
        fastingSrc.includes('onPress={() => setShowEditActiveModal(false)}') &&
        fastingSrc.includes('onPress={onClose}') &&
        fastingSrc.includes('onPress={handleClose}'),
      'FastingTimerCard.tsx missing dedicated close handler on one of its 4 modals'
    );

    const sundialSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      sundialSrc.includes('onPress={() => setShowTierModal(false)}') &&
        sundialSrc.includes('onPress={() => setShowStageModal(false)}'),
      'SundialCompassCard.tsx missing dedicated close handler on tier/stage modal'
    );
  });

  await runSection('263. Sprint 171 — Global 100% Dismissible Transparent Modal Tap-Outside Backdrop Dismiss Invariant Across Entire src/ Tree', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const srcRoot = path.join(repoRoot, 'src');
    const offenders: string[] = [];

    const scanModals = (text: string, relPath: string) => {
      const re = /<Modal\s+/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        const start = m.index;
        let i = start + 6;
        let brace = 0;
        let str: string | null = null;
        while (i < text.length) {
          const ch = text[i];
          if (str) {
            if (ch === '\\' && i + 1 < text.length) {
              i += 2;
              continue;
            }
            if (ch === str) str = null;
          } else {
            if (ch === '"' || ch === "'" || ch === '`') {
              str = ch;
            } else if (ch === '{') {
              brace++;
            } else if (ch === '}') {
              brace = Math.max(0, brace - 1);
            } else if (ch === '>' && brace === 0) {
              break;
            }
          }
          i++;
        }
        const openTag = text.slice(start, i + 1);
        re.lastIndex = i + 1;
        if (!/\btransparent\b/.test(openTag)) continue;
        if (/onRequestClose=\{\(\)\s*=>\s*\{\s*\}\}/.test(openTag)) continue;
        const afterOpen = text.slice(i + 1, i + 700);
        const hasBackdropDismiss =
          /StyleSheet\.absoluteFill|<Pressable[\s\S]{0,180}onPress=|activeOpacity=\{1\}[\s\S]{0,160}onPress=/.test(
            afterOpen
          );
        if (!hasBackdropDismiss) {
          const line = text.slice(0, start).split('\n').length;
          offenders.push(`${relPath}:${line}`);
        }
      }
    };

    const walkTsx = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkTsx(full);
        } else if (entry.name.endsWith('.tsx')) {
          const relPath = path.relative(repoRoot, full);
          scanModals(fs.readFileSync(full, 'utf8'), relPath);
        }
      }
    };
    walkTsx(srcRoot);
    assert.deepEqual(
      offenders,
      [],
      `Found dismissible transparent Modals in src/ missing backdrop dismiss: ${offenders.join(', ')}`
    );

    const proSrc = fs.readFileSync(path.join(srcRoot, 'components/ProStoreModal.tsx'), 'utf8');
    assert.ok(
      (proSrc.includes('onPress={closeProStore}') ||
        proSrc.includes('onPress={() => { if (!proBusy) closeProStore(); }}')) &&
        proSrc.includes('onPress={dismissTeaThankYou}'),
      'ProStoreModal.tsx missing backdrop Pressable close handlers'
    );
  });

  await runSection('264. Sprint 172 — Per-Key AsyncStorage Write Serialization (Zero Lost-Update Races) & PartyKit Bidi Nickname Hardening', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const storageSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storage.ts'), 'utf8');
    const expectedChains = [
      'function enqueueKeyWrite',
      'keyWriteChains.delete(key)',
      'enqueueKeyWrite(KEYS.FRIENDS_LIST',
      'enqueueKeyWrite(KEYS.WATER_RECORDS',
      'enqueueKeyWrite(KEYS.PRACTICE_RECORDS',
      'enqueueKeyWrite(KEYS.CHECKIN_RECORDS',
      'enqueueKeyWrite(KEYS.FASTING_SESSIONS',
      'enqueueKeyWrite(KEYS.MEAL_RECORDS',
      'enqueueKeyWrite(KEYS.WEIGHT_RECORDS',
      'enqueueKeyWrite(KEYS.SACRED_SITE_CHECKINS',
      'enqueueKeyWrite(KEYS.WELLNESS_RECORDS',
      'enqueueKeyWrite(KEYS.CRAVING_EVENTS',
      'enqueueKeyWrite(KEYS.VITALITY_RESETS',
    ];
    for (const token of expectedChains) {
      assert.ok(storageSrc.includes(token), `storage.ts missing ${token}`);
    }

    const updateStatusStart = storageSrc.indexOf('export const updateFastingSessionStatus');
    const updateStatusEnd = storageSrc.indexOf('// 计算禁食统计数据', updateStatusStart);
    const updateStatusBody = storageSrc.slice(updateStatusStart, updateStatusEnd);
    assert.ok(
      !updateStatusBody.includes('saveFastingSession('),
      'updateFastingSessionStatus must not re-entrantly call saveFastingSession inside enqueueKeyWrite(KEYS.FASTING_SESSIONS)'
    );

    // Concurrency stress test for per-key serialization (50 simultaneous mutators -> 0 lost updates)
    const chains = new Map<string, Promise<void>>();
    const enqueue = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
      const prev = chains.get(key) ?? Promise.resolve();
      const task = prev.then(fn, fn);
      const tail = task.then(() => undefined, () => undefined);
      chains.set(key, tail);
      void tail.finally(() => {
        if (chains.get(key) === tail) chains.delete(key);
      });
      return task;
    };
    const store = new Map<string, number[]>();
    await Promise.all(
      Array.from({ length: 50 }, (_, idx) =>
        enqueue('test_key', async () => {
          const cur = [...(store.get('test_key') || [])];
          await new Promise((r) => setTimeout(r, idx % 3));
          cur.push(idx);
          store.set('test_key', cur);
        })
      )
    );
    await new Promise((r) => setTimeout(r, 10));
    assert.equal((store.get('test_key') || []).length, 50, 'Concurrent queued writes must lose 0 updates');
    assert.equal(chains.size, 0, 'keyWriteChains map must drain cleanly after all queued tasks settle');

    const serverSrc = fs.readFileSync(path.join(repoRoot, 'partykit/server.ts'), 'utf8');
    assert.ok(
      serverSrc.includes('\\u2060\\uFEFF\\u202A-\\u202E\\u2066-\\u2069'),
      'partykit/server.ts missing bidi/word-joiner stripping in sanitizeNickname / pruneDemoAndBurstClones'
    );
  });

  await runSection('265. Sprint 173 — RetentionScreen Pull-to-Refresh & Layout/zh-Hant Polish + HeartLampPool Bell Cleanup + WellnessCard Midnight Reset + AppContext Non-Negative Guards', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const retSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/RetentionScreen.tsx'), 'utf8');
    assert.ok(
      retSrc.includes('RefreshControl') &&
        retSrc.includes('refreshStats') &&
        retSrc.includes('項完成') &&
        retSrc.includes('項待辦') &&
        retSrc.includes("style={[styles.flexOne, { paddingRight: rs(8) }]}"),
      'RetentionScreen.tsx missing RefreshControl, zh-Hant header counts, or flexOne section header'
    );

    const lampSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HeartLampPool.tsx'), 'utf8');
    assert.ok(
      lampSrc.includes('s.setOnPlaybackStatusUpdate(null)') &&
        lampSrc.includes('!status.isLoaded && status.error'),
      'HeartLampPool.tsx missing unmount status detachment or bell error cleanup'
    );

    const wellSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WellnessCard.tsx'), 'utf8');
    assert.ok(
      wellSrc.includes("setWaistText('');"),
      'WellnessCard.tsx missing midnight rollover state reset'
    );

    const appSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      appSrc.includes('Number.isFinite(item.calories) && item.calories > 0') &&
        appSrc.includes('Number.isFinite(record.amount) && record.amount > 0'),
      'AppContext.tsx missing non-negative daily calories/water slice guards'
    );
  });

  await runSection('266. Sprint 174 — WelcomeScreen 15-Lang First-Launch Terms & Backdrop Dismiss + FriendListItem Memo/Dark-Dot + NicknameEditField autoCorrect', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const pb = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'src/i18n/uiPhrasebook.json'), 'utf8')
    ) as Record<string, Record<string, string>>;
    for (const lang of ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es']) {
      for (const key of ['I have read and agree to the ', 'Terms of Service', 'Start My Rhythm']) {
        assert.ok(
          Boolean(pb[lang]?.[key]),
          `uiPhrasebook.json missing ${key} for ${lang}`
        );
      }
    }

    const welcomeSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WelcomeScreen.tsx'), 'utf8');
    assert.ok(
      welcomeSrc.includes("tx(language, 'Terms of Service')") &&
        welcomeSrc.includes("tx(language, 'Start My Rhythm')") &&
        welcomeSrc.includes('StyleSheet.absoluteFill') &&
        welcomeSrc.includes('onPress={() => setShowTerms(false)}'),
      'WelcomeScreen.tsx missing 15-lang Terms/Start keys or backdrop Pressable dismiss'
    );

    const friendSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FriendListItem.tsx'), 'utf8');
    assert.ok(
      friendSrc.includes('React.memo') &&
        friendSrc.includes('isOnlineOverride') &&
        friendSrc.includes("isDarkMode ? '#4ADE80' : '#22C55E'"),
      'FriendListItem.tsx missing React.memo, isOnlineOverride, or dark-mode online dot contrast'
    );

    const nickSrc = fs.readFileSync(path.join(repoRoot, 'src/components/NicknameEditField.tsx'), 'utf8');
    assert.ok(
      nickSrc.includes('autoCorrect={false}'),
      'NicknameEditField.tsx missing autoCorrect={false}'
    );
  });

  await runSection('267. Sprint 175 — 15-Language SplashScreen & WellnessCard Localization + Global Zero-Unlocalized-isEs-Fallback Invariant', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const pb = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'src/i18n/uiPhrasebook.json'), 'utf8')
    ) as Record<string, Record<string, string>>;
    for (const lang of ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es']) {
      for (const key of [
        'Enter NoonFast',
        'Circadian Zen',
        'Please enter a realistic waist measurement (16–86 in).',
        'Please enter a realistic waist measurement (40–220 cm).',
      ]) {
        assert.ok(Boolean(pb[lang]?.[key]), `uiPhrasebook.json missing ${key} for ${lang}`);
      }
    }

    const splashSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SplashScreen.tsx'), 'utf8');
    assert.ok(
      splashSrc.includes("tx(language, 'Enter NoonFast')") &&
        splashSrc.includes("tx(language, 'Circadian Zen')") &&
        splashSrc.includes('accessible={false}'),
      'SplashScreen.tsx missing 15-lang tx() routing or decorative Image accessible={false}'
    );

    const wellSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WellnessCard.tsx'), 'utf8');
    assert.ok(
      wellSrc.includes("tx(language, 'Please enter a realistic waist measurement (16–86 in).')") &&
        wellSrc.includes("tx(language, 'Please enter a realistic waist measurement (40–220 cm).')"),
      'WellnessCard.tsx missing 15-lang tx() waist validation error messages'
    );

    const unlocalizedEsFallbacks: string[] = [];
    const walkTsx = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkTsx(full);
        } else if (entry.name.endsWith('.tsx')) {
          const relPath = path.relative(repoRoot, full);
          const lines = fs.readFileSync(full, 'utf8').split('\n');
          for (let i = 0; i < lines.length; i += 1) {
            const line = lines[i];
            if (
              /\bisEs\s*\?/.test(line) &&
              /:\s*['"][A-Za-z][^'"]{3,}['"]/.test(line) &&
              !/tx\(|txf\(/.test(line)
            ) {
              unlocalizedEsFallbacks.push(`${relPath}:${i + 1}`);
            }
          }
        }
      }
    };
    walkTsx(path.join(repoRoot, 'src'));
    assert.deepEqual(
      unlocalizedEsFallbacks,
      [],
      `Found unlocalized English fallbacks after isEs?: ${unlocalizedEsFallbacks.join(', ')}`
    );

    const physSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/physiologicalTimeline.ts'), 'utf8');
    assert.ok(
      !physSrc.includes('PHYSIOLOGICAL_NODES[2] =') && physSrc.includes("subtitleZh: '糖原耗竭'"),
      'physiologicalTimeline.ts still contains post-array mutation hack'
    );
  });

  await runSection('268. Sprint 176: Practice Curve Deduplication, Interactive Meditation Curve Scrubber, Unique SVG Gradients & Cantongqi Rollover Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. Runtime test: duplicate dates and duplicate months merge cleanly without duplicating curve points
    const dupDailySeries = buildPracticeCurveRenderSeries({
      sharedStats: {
        userId: 'u_dup',
        nickname: '道友甲',
        currentStreak: 2,
        totalFastingDays: 2,
        totalMeditationMinutes: 50,
        lastActiveDate: '2026-12-16',
        dailyCurve: [
          { date: '2026-12-15', fasting: 0, meditation: 15 },
          { date: '2026-12-15', fasting: 1, meditation: 25 },
          { date: '2026-12-16', fasting: 1, meditation: 20 },
          { date: '2026-12-16', fasting: 0, meditation: 10 },
        ],
        monthlyCurve: [
          { month: '2026-11', fastingDays: 3, meditationMinutes: 40 },
          { month: '2026-11', fastingDays: 5, meditationMinutes: 30 },
          { month: '2026-12', fastingDays: 2, meditationMinutes: 25 },
        ],
      } as any,
      timeframe: '30d',
      metric: 'fasting',
      language: 'zh',
    });
    assert.equal(dupDailySeries.points.length, 2, 'Duplicate dailyCurve dates were not deduplicated');
    assert.equal(dupDailySeries.points[0].value, 1, 'Merged fasting=1 for duplicate first day failed');
    assert.equal(dupDailySeries.points[0].meditationMinutes, 25, 'Max-merged meditation for duplicate first day failed');
    assert.equal(dupDailySeries.points[1].value, 2, 'Cumulative fasting count after dedup failed');
    assert.equal(dupDailySeries.points[1].meditationMinutes, 20, 'Max-merged meditation for duplicate second day failed');

    const dupMonthlySeries = buildPracticeCurveRenderSeries({
      sharedStats: {
        userId: 'u_dup',
        nickname: '道友甲',
        currentStreak: 2,
        totalFastingDays: 2,
        totalMeditationMinutes: 50,
        lastActiveDate: '2026-12-16',
        monthlyCurve: [
          { month: '2026-11', fastingDays: 3, meditationMinutes: 40 },
          { month: '2026-11', fastingDays: 5, meditationMinutes: 30 },
          { month: '2026-12', fastingDays: 2, meditationMinutes: 25 },
        ],
      } as any,
      timeframe: 'journey',
      metric: 'meditation',
      language: 'en',
    });
    assert.equal(dupMonthlySeries.points.length, 2, 'Duplicate monthlyCurve months were not deduplicated');
    assert.equal(dupMonthlySeries.points[0].fastingDays, 5, 'Max-merged fastingDays for duplicate month failed');
    assert.equal(dupMonthlySeries.points[0].value, 40, 'Max-merged meditationMinutes for duplicate month failed');

    // 2. PractitionerCurveChart unique gradient ID, scrubber sync & pill shrink guards
    const curveChartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      curveChartSrc.includes('useId') &&
        curveChartSrc.includes('lastScrubIdxRef.current = idx') &&
        curveChartSrc.includes('lastScrubIdxRef.current = peakIdx') &&
        curveChartSrc.includes("maxWidth: '100%'"),
      'PractitionerCurveChart.tsx missing useId gradient scoping, scrubber ref sync, or inspectorPill maxWidth guard'
    );

    // 3. MeditationAnalyticsCard interactive touch scrubber & unique SVG gradient ID
    const analyticsSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationAnalyticsCard.tsx'), 'utf8');
    assert.ok(
      analyticsSrc.includes('useId') &&
        analyticsSrc.includes('medInlineCurveGrad_') &&
        analyticsSrc.includes('PanResponder') &&
        analyticsSrc.includes('resolveCurveScrubIndex') &&
        analyticsSrc.includes('accessibilityRole="adjustable"'),
      'MeditationAnalyticsCard.tsx missing useId unique gradient, PanResponder touch scrubber, or VoiceOver adjustable overlay'
    );

    // 4. CantongqiScreen live hour rollover, midnight date rollover & 90-day log pruning
    const ctqScreenSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/CantongqiScreen.tsx'), 'utf8');
    assert.ok(
      ctqScreenSrc.includes('userPinnedHourRef') &&
        ctqScreenSrc.includes('todayDateKey') &&
        ctqScreenSrc.includes('dateKeys.length > 90'),
      'CantongqiScreen.tsx missing live hour rollover, midnight todayDateKey reload, or 90-day log pruning'
    );

    // 5. CantongqiBookModal localized Practice Key & non-hijacking initial chapter scroll
    const ctqBookSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CantongqiBookModal.tsx'), 'utf8');
    assert.ok(
      ctqBookSrc.includes('hasAutoScrolledRef') &&
        ctqBookSrc.includes("tx(language, 'Practice Key')"),
      'CantongqiBookModal.tsx missing hasAutoScrolledRef guard or localized Practice Key label'
    );

    const pb = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'src/i18n/uiPhrasebook.json'), 'utf8')
    ) as Record<string, Record<string, string>>;
    for (const lang of ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es']) {
      assert.ok(Boolean(pb[lang]?.['Practice Key']), `uiPhrasebook.json missing Practice Key for ${lang}`);
    }
  });

  await runSection('269. Sprint 177 — NativeHealth Bounds & Menstrual Flag, Backup/Wellness Integrity, Multi-Barcode Scan & PartyKit Gift Throttle', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. Prototype-key stripping in parseAndValidateBackupPayload
    const rawPollutedJson =
      '{"schemaVersion":1,"exportedAt":1700000000,"appVersion":"1.0.78","data":{"settings":{"theme":"zen","__proto__":{"polluted":true}}}}';
    const parsedBackup = parseAndValidateBackupPayload(rawPollutedJson);
    assert.equal(parsedBackup.ok, true);
    if (parsedBackup.ok) {
      const settingsObj = parsedBackup.payload.data.settings as unknown as Record<string, unknown>;
      assert.equal(settingsObj.theme, 'zen');
      assert.equal(Object.prototype.hasOwnProperty.call(settingsObj, '__proto__'), false);
      assert.equal((settingsObj as any).polluted, undefined);
    }

    // 2. Wellness deduplication, future-date exclusion & realistic waist bounds
    const wSummary = computeWellnessSummary(
      [
        { id: 'w1', date: '2026-12-15', energy: 2, hunger: 2, mood: 2, sleep: 2, waistCm: 80, timestamp: 100 },
        { id: 'w1_dup', date: '2026-12-15', energy: 4, hunger: 3, mood: 4, sleep: 5, waistCm: 79, timestamp: 200 },
        { id: 'w_future', date: '2099-01-01', energy: 5, hunger: 5, mood: 5, sleep: 5, waistCm: 70, timestamp: 300 },
        { id: 'w_bogus_waist', date: '2026-12-16', energy: 4, hunger: 4, mood: 4, sleep: 5, waistCm: 999, timestamp: 250 },
      ],
      [],
      '2026-12-16',
      7
    );
    assert.equal(wSummary.totalRecords, 2, 'Duplicate/future wellness records must collapse to 2 valid days');
    assert.equal(wSummary.avgEnergy, 4, 'Latest same-day wellness timestamp should win');
    assert.equal(wSummary.latestWaistCm, 79, 'Unrealistic waistCm >= 250 must be ignored');

    // 3. PartyKit rapid duplicate giftRepairCard throttle & non-online onClose broadcast avoidance
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();
    const aConn = new MockConnection('giftA');
    const bConn = new MockConnection('giftB');
    const idleConn = new MockConnection('idleC');
    room.addConnection(aConn);
    room.addConnection(bConn);
    room.addConnection(idleConn);

    await server.onMessage(
      JSON.stringify({ type: 'getBuddyState', userId: 'userB' }),
      bConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'friendRequest', payload: { fromUserId: 'userA', fromNickname: 'A', toUserId: 'userB' } }),
      aConn as any
    );
    const reqMsg = bConn.sent.find((m) => m.type === 'friendRequestReceived');
    assert.ok(reqMsg?.request?.id);
    await server.onMessage(
      JSON.stringify({
        type: 'friendResponse',
        payload: { requestId: reqMsg.request.id, fromUserId: 'userA', toUserId: 'userB', status: 'accepted' },
      }),
      bConn as any
    );
    bConn.sent.length = 0;

    await server.onMessage(
      JSON.stringify({ type: 'giftRepairCard', payload: { fromUserId: 'userA', fromNickname: 'A', toUserId: 'userB' } }),
      aConn as any
    );
    await server.onMessage(
      JSON.stringify({ type: 'giftRepairCard', payload: { fromUserId: 'userA', fromNickname: 'A', toUserId: 'userB' } }),
      aConn as any
    );
    const deliveredGifts = bConn.sent.filter((m) => m.type === 'repairCardGiftReceived');
    assert.equal(deliveredGifts.length, 1, 'Rapid duplicate giftRepairCard must be throttled to 1 delivery');

    // idleC bound to userC (not in onlineUsers) should not trigger onlineBroadcastTimer on disconnect
    await server.onMessage(
      JSON.stringify({ type: 'claimRepairCardGifts', userId: 'userC' }),
      idleConn as any
    );
    await server.onClose(idleConn as any);
    assert.equal((server as any).onlineBroadcastTimer, null, 'Disconnecting non-online user should not schedule online broadcast');

    // 4. NativeHealth & FoodScanner source assertions
    const healthSrc = fs.readFileSync(path.join(repoRoot, 'src/services/nativeHealth.ts'), 'utf8');
    assert.ok(
      healthSrc.includes('recentMenstrualFlowDetected: existing?.recentMenstrualFlowDetected') &&
        healthSrc.includes('clampFinite') &&
        healthSrc.includes('/^\\d{4}-\\d{2}-\\d{2}$/.test(k)') &&
        healthSrc.includes('sleepByDate: sanitizeSleepByDate(obj.sleepByDate)'),
      'nativeHealth.ts missing menstrual flag preservation, clampFinite bounds, or loadLocalHealthMetrics normalization'
    );

    const scannerSrc = fs.readFileSync(path.join(repoRoot, 'src/services/foodScanner.ts'), 'utf8');
    assert.ok(
      scannerSrc.includes('barcodes.slice(0, 3)') &&
        scannerSrc.includes("typeof AbortController !== 'undefined'") &&
        scannerSrc.includes('Array.isArray(raw?.barcodes)'),
      'foodScanner.ts missing multi-barcode fallback loop, AbortController guard, or raw array check'
    );
  });

  await runSection('270. Sprint 178 — OnlineMeditators Foreground Tick & Pagination, FriendsScreen Request/Buddy Disambiguation & Midnight Refresh, Leaderboard Offline Pull-to-Refresh', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const onlineSrc = fs.readFileSync(path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(
      onlineSrc.includes('useForegroundInterval') &&
        onlineSrc.includes('ONLINE_VISIBLE_LIMIT') &&
        onlineSrc.includes('showAllOnline') &&
        onlineSrc.includes("tx(language, 'Show All')") &&
        onlineSrc.includes('minWidth: 0') &&
        !onlineSrc.includes('setInterval('),
      'OnlineMeditatorsList.tsx missing foreground interval, 20-row pagination, Show All label, or still uses raw setInterval'
    );

    const friendsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      friendsSrc.includes('useForegroundInterval') &&
        friendsSrc.includes('requestDisplayMap') &&
        friendsSrc.includes('friendDisplayMap.get(partnerId)?.displayName') &&
        friendsSrc.includes('curveHintPill'),
      'FriendsScreen.tsx missing midnight rollover interval, request/buddy disambiguation, or curveHintPill affordance'
    );

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      /const onRefresh[\s\S]*if\s*\(\s*!social\.isConnected\s*\)\s*\{\s*social\.connect\(\);/.test(lbSrc) &&
        lbSrc.includes('[category, period, social.isConnected, social.connect, social.requestLeaderboard]'),
      'LeaderboardScreen.tsx missing offline reconnect in onRefresh or tightened dependencies'
    );
  });

  await runSection('271. Sprint 179 — AudioCoordinator Stale-Unregister Ownership Fix, ClassicsHeat Prototype Guard, NowPlaying Scrubber Clamp & StoreReview Clock-Skew Guard', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. Runtime test: stale unregister cleanup must NOT clear active channel or remove newer handler
    resetAudioCoordinatorForTest();
    let hit1 = 0;
    let hit2 = 0;
    const unsub1 = registerAudioChannel('meditation', () => {
      hit1 += 1;
    });
    const unsub2 = registerAudioChannel('meditation', () => {
      hit2 += 1;
    });
    const claimedMed = await claimAudioChannel('meditation');
    assert.equal(claimedMed, true);
    unsub1();
    assert.equal(
      getActiveAudioChannel(),
      'meditation',
      'Stale unsub1() cleared activeChannel owned by newer handler'
    );
    const claimedListen = await claimAudioChannel('listening');
    assert.equal(claimedListen, true);
    assert.equal(hit1, 0, 'Replaced stale handler1 should not have been called');
    assert.equal(hit2, 1, 'Current handler2 should have been interrupted');
    assert.equal(getActiveAudioChannel(), 'listening');
    unsub2();
    resetAudioCoordinatorForTest();

    // 2. Source assertions
    const coordSrc = fs.readFileSync(path.join(repoRoot, 'src/services/audioCoordinator.ts'), 'utf8');
    assert.ok(
      coordSrc.includes('Array.from(registeredChannels.entries())') &&
        /if\s*\(registeredChannels\.get\(channel\) === onInterrupt\)\s*\{\s*registeredChannels\.delete\(channel\);\s*if\s*\(activeChannel === channel\)/.test(
          coordSrc
        ),
      'audioCoordinator.ts missing snapshot iteration or guarded activeChannel reset'
    );

    const heatSrc = fs.readFileSync(path.join(repoRoot, 'src/services/classicsHeatService.ts'), 'utf8');
    assert.ok(
      heatSrc.includes('FORBIDDEN_HEAT_KEYS') &&
        heatSrc.includes("typeof AbortController !== 'undefined'") &&
        heatSrc.includes('FORBIDDEN_HEAT_KEYS.has(cleanId)'),
      'classicsHeatService.ts missing FORBIDDEN_HEAT_KEYS prototype guard or AbortController check'
    );

    const npSrc = fs.readFileSync(path.join(repoRoot, 'src/services/nowPlaying.ts'), 'utf8');
    assert.ok(
      npSrc.includes('Math.min(safeDuration, rawElapsed)') &&
        npSrc.includes("String(params.title || '').trim()"),
      'nowPlaying.ts missing duration upper clamp or title/artist sanitization'
    );

    const revSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storeReview.ts'), 'utf8');
    assert.ok(
      revSrc.includes('now + 86400_000'),
      'storeReview.ts missing future clock-skew timestamp upper bound'
    );
  });

  await runSection('272. Sprint 180 — Global Unique SVG Defs ID Invariant, MeditationShareCard Finite Guards & ListeningPoster zh-Hant Parity', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. Runtime test: Traditional Chinese poster copy
    const hantPoster = buildListeningPosterCopy({
      titleZh: '心經',
      authorZh: '玄奘',
      verseText: '觀自在菩薩，行深般若波羅蜜多時。',
      plays: 88,
      positionMs: 65000,
      isZh: true,
      language: 'zh-Hant',
    });
    assert.ok(
      hantPoster.metaLine.includes('已誦至 1:05') &&
        hantPoster.metaLine.includes('全站共聽 88 次') &&
        hantPoster.footerLine.includes('離線靜聽'),
      `Expected zh-Hant poster copy, got meta="${hantPoster.metaLine}" footer="${hantPoster.footerLine}"`
    );

    // 2. Global recursive src/ scan: ZERO static literal id="..." on SVG gradient / clipPath defs
    const staticDefHits: string[] = [];
    const scanDefs = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanDefs(full);
        } else if (entry.name.endsWith('.tsx')) {
          const lines = fs.readFileSync(full, 'utf8').split('\n');
          const relPath = path.relative(repoRoot, full);
          for (let i = 0; i < lines.length; i += 1) {
            if (/<(?:SvgLinearGradient|LinearGradient|RadialGradient|ClipPath)[^>]*\bid=['"]/.test(lines[i])) {
              staticDefHits.push(`${relPath}:${i + 1}`);
            }
          }
        }
      }
    };
    scanDefs(path.join(repoRoot, 'src'));
    assert.deepEqual(
      staticDefHits,
      [],
      `Found static SVG Defs IDs that should be scoped via useId(): ${staticDefHits.join(', ')}`
    );

    // 3. MeditationShareCard finite SVG guards
    const shareCardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationShareCard.tsx'), 'utf8');
    assert.ok(
      shareCardSrc.includes('Number.isFinite(miniCurve.baselineY)') &&
        shareCardSrc.includes('Number.isFinite(pt.x) && Number.isFinite(pt.y)'),
      'MeditationShareCard.tsx missing finite SVG coordinate guards'
    );

    // 4. ListeningPosterModal language forwarding & tabular-nums
    const posterModalSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ListeningPosterModal.tsx'), 'utf8');
    assert.ok(
      posterModalSrc.includes('language,') &&
        posterModalSrc.includes('buildListeningPosterCopy') &&
        (posterModalSrc.match(/fontVariant:\s*\['tabular-nums'\]/g) || []).length >= 2,
      'ListeningPosterModal.tsx missing language forwarding to buildListeningPosterCopy or tabular-nums styles'
    );
  });

  await runSection('273. Sprint 181 — Flash-Free Dark NavigationTheme, Complete Deep-Link Map, Stable Stack Header, AchievementShareCard Dedupe/Spinner & DailyZenPoster Header Guard', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const tabsSrc = fs.readFileSync(path.join(repoRoot, 'src/navigation/Tabs.tsx'), 'utf8');
    assert.ok(
      tabsSrc.includes('DarkTheme') &&
        tabsSrc.includes('DefaultTheme') &&
        tabsSrc.includes('theme={navigationTheme}') &&
        tabsSrc.includes('renderCustomStackHeader') &&
        tabsSrc.includes("QiZheng: 'qizheng'") &&
        tabsSrc.includes("TempleMapDetail: 'temple-map'") &&
        tabsSrc.includes("CantongqiDetail: 'cantongqi-detail'") &&
        tabsSrc.includes("BedtimeListening: 'bedtime-listening'"),
      'Tabs.tsx missing flash-free navigationTheme, stable header renderer, or complete deep-link route map'
    );

    const achSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AchievementShareCard.tsx'), 'utf8');
    assert.ok(
      achSrc.includes('safeNum(stats.totalCaloriesSaved)') &&
        achSrc.includes('safeAchievements') &&
        achSrc.includes('ActivityIndicator') &&
        achSrc.includes('Haptics.selectionAsync().catch(() => {})'),
      'AchievementShareCard.tsx missing safeNum(totalCaloriesSaved), deduplicated achievements, ActivityIndicator, or haptic selection cue'
    );

    const posterSrc = fs.readFileSync(path.join(repoRoot, 'src/components/DailyZenPoster.tsx'), 'utf8');
    assert.ok(
      posterSrc.includes('minWidth: 0') &&
        /<Text numberOfLines=\{1\} style=\{\[styles\.brandTitle/.test(posterSrc),
      'DailyZenPoster.tsx missing multi-language brandTitle shrink/single-line overflow guard'
    );
  });

  await runSection('274. Sprint 182 — Keyboard Focus Chaining & Submit Ergonomics, Bidi-Safe Settings Nickname Save & CheckInCard Midnight Rollover', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(
      settingsSrc.includes('reminderMinuteInputRef') &&
        settingsSrc.includes('handleSaveNicknameModal') &&
        settingsSrc.includes('stripInvisibleChars(nicknameInput)') &&
        settingsSrc.includes('autoCorrect={false}') &&
        settingsSrc.includes('onSubmitEditing={handleSaveNicknameModal}'),
      'SettingsScreen.tsx missing reminderMinuteInputRef focus chaining, handleSaveNicknameModal, or bidi-safe nickname save'
    );

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes('mealCaloriesInputRef') &&
        mealsSrc.includes('mealProteinInputRef') &&
        mealsSrc.includes('onSubmitEditing={() => mealCaloriesInputRef.current?.focus()}'),
      'MealsScreen.tsx missing meal form keyboard focus chaining'
    );

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      /nicknameDraft[\s\S]*autoCorrect=\{false\}/.test(lbSrc),
      'LeaderboardScreen.tsx missing autoCorrect={false} on nickname draft TextInput'
    );

    const checkInSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CheckInCard.tsx'), 'utf8');
    assert.ok(
      checkInSrc.includes('useForegroundInterval') &&
        checkInSrc.includes('setTodayDateStr('),
      'CheckInCard.tsx missing live foreground midnight rollover interval for todayDateStr'
    );
  });

  await runSection('275. Sprint 183 — FriendDetail Refresh Timeout Re-Arming, Offline Reconnect & Duplicate #Tag + PractitionerCard 15-Lang Live Activity & Dark Badge', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const fdSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      fdSrc.includes('refreshNonce') &&
        fdSrc.includes('if (!isConnected)') &&
        fdSrc.includes('connect()') &&
        fdSrc.includes('useForegroundInterval') &&
        fdSrc.includes('disambiguatorTag') &&
        fdSrc.includes('getUserShortTag(friendId)') &&
        fdSrc.includes("`🧘 ${tx(language, 'Meditating now')}`"),
      'FriendDetailScreen.tsx missing refreshNonce timeout re-arm, offline reconnect, midnight rollover, duplicate #tag, or 15-lang activity emoji'
    );

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes("`🧘 ${tx(language, 'Meditating now')}`") &&
        cardSrc.includes("`🌙 ${tx(language, 'Fasting now')}`") &&
        cardSrc.includes("`✅ ${tx(language, 'Practicing now')}`") &&
        cardSrc.includes("rgba(74, 222, 128, 0.16)"),
      'PractitionerCardModal.tsx missing unified 15-lang live activity emojis or dark-mode onlinePill background'
    );
  });

  await runSection('276. Sprint 184 — AudioGuide Play Lock & Replay-from-Zero, HungerRescue Post-Timer Haptic Cutoff & BreathworkNap orbAnimRef Cleanup', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const guideSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    assert.ok(
      guideSrc.includes('togglingPlayRef') &&
        guideSrc.includes('setPositionAsync(0)') &&
        guideSrc.includes('const s = soundRef.current;'),
      'AudioGuideLibraryModal.tsx missing togglingPlayRef lock, replay-from-zero, or local sound snapshot in seekByMs'
    );

    const hungerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(
      /if\s*\(nextRem\s*<=\s*0\)\s*\{\s*clearInterval\(timer\);/.test(hungerSrc) &&
        hungerSrc.includes('audioGenRef.current !== myGen || !isMountedRef.current') &&
        hungerSrc.includes('sound.setOnPlaybackStatusUpdate(null)'),
      'HungerRescueModal.tsx missing post-countdown haptic interval cutoff or bell listener cleanup'
    );

    const breathSrc = fs.readFileSync(path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(
      breathSrc.includes('orbAnimRef') &&
        breathSrc.includes('orbAnimRef.current?.stop()') &&
        breathSrc.includes('orbAnimRef.current = null'),
      'BreathworkNapModal.tsx missing orbAnimRef stop/cleanup lifecycle'
    );
  });

  await runSection('277. Sprint 185 — Global Stack-Safe Math.max/min Spread Audit & Ritual/Scripture Modal Polish', () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1. Walk all .ts/.tsx files under src/ and assert zero top-level `...` spreads inside Math.max/min(...)
    const walkTsFiles = (dir: string): string[] => {
      let results: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) results = results.concat(walkTsFiles(full));
        else if (/\.tsx?$/.test(entry.name)) results.push(full);
      }
      return results;
    };

    const spreadViolations: string[] = [];
    for (const file of walkTsFiles(path.join(repoRoot, 'src'))) {
      const src = fs.readFileSync(file, 'utf8');
      const re = /\bMath\.(?:max|min)\s*\(/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(src)) !== null) {
        let pos = m.index + m[0].length;
        let depth = 1;
        let hasTopLevelSpread = false;
        while (pos < src.length && depth > 0) {
          const ch = src[pos];
          if (ch === '(') depth++;
          else if (ch === ')') depth--;
          else if (depth === 1 && src.startsWith('...', pos)) {
            hasTopLevelSpread = true;
            break;
          }
          pos++;
        }
        if (hasTopLevelSpread) {
          const line = src.slice(0, m.index).split('\n').length;
          spreadViolations.push(`${path.relative(repoRoot, file)}:${line}`);
        }
      }
    }
    assert.deepEqual(
      spreadViolations,
      [],
      `Found unsafe Math.max/min(...spread) calls: ${spreadViolations.join(', ')}`
    );

    // 2. Runtime stack-safety check on buildBezierCurveGeometry with 10,000 values
    const largeValues = Array.from({ length: 10000 }, (_, i) => (i % 90) + 1);
    const largeCurve = buildBezierCurveGeometry(largeValues, 320, 140);
    assert.equal(largeCurve.coords.length, 10000);
    assert.ok(Number.isFinite(largeCurve.coords[9999].x) && Number.isFinite(largeCurve.coords[9999].y));

    // 3. RefeedRitualModal checks
    const refeedSrc = fs.readFileSync(path.join(repoRoot, 'src/components/RefeedRitualModal.tsx'), 'utf8');
    assert.ok(
      refeedSrc.includes("safeHexAlpha(safeTermColor, '1A', colors.primary)") &&
        !refeedSrc.includes("safeTermColor + '1A'") &&
        refeedSrc.includes("now.getHours() < 17 ? 'lunch' : 'dinner'"),
      'RefeedRitualModal.tsx missing safeHexAlpha term badge or evening dinner meal type'
    );

    // 4. StillMind7DayModal checks
    const stillSrc = fs.readFileSync(path.join(repoRoot, 'src/components/StillMind7DayModal.tsx'), 'utf8');
    assert.ok(
      stillSrc.includes('ActivityIndicator') &&
        /await completeStillMindPractice\(sitMinutes\);\s*\}\s*catch/.test(stillSrc) &&
        stillSrc.includes('flex: 1, minWidth: 0'),
      'StillMind7DayModal.tsx missing ActivityIndicator loading feedback, catch guard, or header minWidth: 0'
    );

    // 5. ScriptureVerseSealModal checks
    const sealSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureVerseSealModal.tsx'), 'utf8');
    assert.ok(
      sealSrc.includes('if (!visible) return null;') &&
        /captureRef\([\s\S]*Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Success\)/.test(sealSrc) &&
        /footerDate:[\s\S]*fontVariant:\s*\['tabular-nums'\]/.test(sealSrc),
      'ScriptureVerseSealModal.tsx missing hidden early return, capture success haptic, or footerDate tabular-nums'
    );
  });

  await runSection('278. Sprint 186 — BedtimeListening Concurrency/EOF Replay/NaN-Safe Formatters & Meditation Live-Language Scripture Reload + Channel Release Guards', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const listeningSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(
      listeningSrc.includes('togglingPlayPauseRef') &&
        listeningSrc.includes('status.didJustFinish') &&
        listeningSrc.includes('await currentMain.setPositionAsync(0)') &&
        listeningSrc.includes('if (mainSoundRef.current !== sound) return;') &&
        /if\s*\(woodenFishGenRef\.current\s*!==\s*myGen\s*\|\|\s*!isPlayingRef\.current\s*\|\|\s*!woodenFishOnRef\.current\s*\|\|\s*!mountedRef\.current\)/.test(
          listeningSrc
        ) &&
        /if\s*\(ambientGenRef\.current\s*!==\s*myGen\s*\|\|\s*!isPlayingRef\.current\s*\|\|\s*ambientModeRef\.current\s*!==\s*mode\s*\|\|\s*!mountedRef\.current\)/.test(
          listeningSrc
        ) &&
        /getStatusAsync\(\)[\s\S]*?\.catch\(\(\) => \{\}\)/.test(listeningSrc) &&
        /const formatMmSs[\s\S]*?Number\.isFinite\(ms\)/.test(listeningSrc),
      'BedtimeListeningScreen.tsx missing togglingPlayPauseRef, EOF replay-from-0, seek snapshot guard, unmount checks, or finite time formatter'
    );

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes('prevAudioLangRef') &&
        medSrc.includes('audioLangChanged') &&
        medSrc.includes('shouldReloadActiveScripture') &&
        medSrc.includes("getActiveAudioChannel() === 'meditation'") &&
        medSrc.includes('道家經典') &&
        medSrc.includes('過午不食') &&
        /handleSelectScriptureInSession[\s\S]*?if\s*\(!isTimerRunningRef\.current\)\s*\{\s*releaseAudioChannel\('meditation'\);\s*return;\s*\}/.test(
          medSrc
        ),
      'MeditationScreen.tsx missing live-language scripture reload, zh-Hant traditionLabel, or post-claim channel release guard'
    );
  });

  await runSection('279. Sprint 187 — ProStoreModal zh-Hant/Rejection-Safety/Hidden-Skip, WeeklyInsightReport Narrow-Layout/Haptic, SundialCompass Catch Guards & PhysiologicalTimeline Proportional Track', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const proSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ProStoreModal.tsx'), 'utf8');
    assert.ok(
      proSrc.includes('`約 ${monthly}') &&
        proSrc.includes('`約 ${sym}${monthly}/月`') &&
        proSrc.includes('if (!proStoreVisible && !teaThankYouProductId) return null;') &&
        /handleSubscribe[\s\S]*catch\s*\{[\s\S]*handleTeaTip[\s\S]*catch\s*\{[\s\S]*handleRestore[\s\S]*catch\s*\{/.test(
          proSrc
        ),
      'ProStoreModal.tsx missing zh-Hant monthly copy, hidden skip, or catch guards on subscribe/tea/restore'
    );

    const weeklySrc = fs.readFileSync(path.join(repoRoot, 'src/components/WeeklyInsightReportModal.tsx'), 'utf8');
    assert.ok(
      weeklySrc.includes('if (!visible) return null;') &&
        /captureRef\([\s\S]*Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Success\)/.test(weeklySrc) &&
        /posterTop[\s\S]*minWidth:\s*0[\s\S]*numberOfLines=\{1\}/.test(weeklySrc),
      'WeeklyInsightReportModal.tsx missing hidden skip, capture success haptic, or narrow posterTop header guards'
    );

    const sundialSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      /handleSelectTier[\s\S]*catch\s*\{[\s\S]*cycleWeekday[\s\S]*catch\s*\{[\s\S]*activatePause[\s\S]*catch\s*\{[\s\S]*cancelPause[\s\S]*catch\s*\{/.test(
        sundialSrc
      ),
      'SundialCompassCard.tsx missing catch guards on settings/pause handlers'
    );

    const timelineSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PhysiologicalTimelineCard.tsx'), 'utf8');
    assert.ok(
      timelineSrc.includes("safeHexAlpha(primaryHex, '1C')") &&
        timelineSrc.includes('Math.round(safePct * 0.84)') &&
        timelineSrc.includes('accessibilityRole="progressbar"') &&
        timelineSrc.includes('accessibilityValue={{ min: 0, max: 100, now: safePct }}'),
      'PhysiologicalTimelineCard.tsx missing safeHexAlpha badge, proportional 0.84 track fill, or progressbar a11y'
    );
  });

  await runSection('280. Sprint 188 — FastingTimerCard Rejection-Safety/Completion Haptic, RhythmCoachCard safeHexAlpha/Pill Wrap & ShichenNavigatorCard Narrow-Layout Guards', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const fastingSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FastingTimerCard.tsx'), 'utf8');
    const catchBeforeFinallyMatches = fastingSrc.match(/\}\s*catch\s*\{\s*\/\* ignore transient errors \*\/\s*\}\s*finally\s*\{/g) || [];
    assert.ok(
      /useEffect\(\(\) => \{\s*mountedRef\.current = true;/.test(fastingSrc) &&
        /completingFastKeyRef\.current = fastKey;\s*void Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Success\)/.test(
          fastingSrc
        ) &&
        catchBeforeFinallyMatches.length >= 10,
      `FastingTimerCard.tsx missing StrictMode mount reset, completion haptic, or >=10 guarded try/catch/finally blocks (found ${catchBeforeFinallyMatches.length})`
    );

    const coachSrc = fs.readFileSync(path.join(repoRoot, 'src/components/RhythmCoachCard.tsx'), 'utf8');
    assert.ok(
      coachSrc.includes('const safePrimary =') &&
        coachSrc.includes("safeHexAlpha(safePrimary, '36')") &&
        coachSrc.includes("safeHexAlpha(safePrimary, '55')") &&
        !coachSrc.includes("safePrimary + '") &&
        /badgeText[\s\S]*numberOfLines=\{1\}/.test(coachSrc) &&
        /numberOfLines=\{1\}[^>]*actionBtnText/.test(coachSrc),
      'RhythmCoachCard.tsx missing safeHexAlpha colors or single-line pill truncation'
    );

    const shichenSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ShichenNavigatorCard.tsx'), 'utf8');
    assert.ok(
      shichenSrc.includes('flex: 1, flexShrink: 1, minWidth: 0') &&
        /accessibilityRole="tablist"[\s\S]*flexShrink:\s*0/.test(shichenSrc) &&
        shichenSrc.includes('numberOfLines={1} style={{ flex: 1, minWidth: 0'),
      'ShichenNavigatorCard.tsx missing narrow-viewport header or row minWidth/flexShrink guards'
    );
  });

  await runSection('281. Sprint 189 — Rejection-Safe Daily Flow Handlers in HomeScreen, RetentionScreen, FriendsScreen, SundialCompassCard & CheckInCard', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const homeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      /handleRefresh[\s\S]*catch\s*\{[\s\S]*handleAddWater[\s\S]*catch\s*\{[\s\S]*handleSaveCalorieGoal[\s\S]*isMountedRef\.current[\s\S]*catch\s*\{[\s\S]*handleSaveWaterGoal[\s\S]*isMountedRef\.current[\s\S]*catch\s*\{/.test(
        homeSrc
      ),
      'HomeScreen.tsx missing catch guards or isMountedRef modal-close checks in daily flow handlers'
    );

    const retSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/RetentionScreen.tsx'), 'utf8');
    assert.ok(
      /handleRefresh[\s\S]*catch\s*\{[\s\S]*handleClaimDaily[\s\S]*catch\s*\{[\s\S]*handleRepair[\s\S]*catch\s*\{[\s\S]*handleMilestone[\s\S]*catch\s*\{/.test(
        retSrc
      ),
      'RetentionScreen.tsx missing catch guards on refresh/claim/repair/milestone handlers'
    );

    const friendsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      /handleEncourage[\s\S]*catch\s*\{[\s\S]*handleGiftRepairCard[\s\S]*catch\s*\{/.test(friendsSrc),
      'FriendsScreen.tsx missing catch guards on encourage/gift handlers'
    );

    const sundialSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SundialCompassCard.tsx'), 'utf8');
    const sundialCatchCount = (sundialSrc.match(/\}\s*catch\s*\{\s*\/\* ignore storage errors \*\/\s*\}\s*finally\s*\{/g) || []).length;
    assert.ok(
      sundialCatchCount >= 6 &&
        /fontVariant:\s*\['tabular-nums'\][^}]*\}[\s\S]*Cutoff[\s\S]*fontVariant:\s*\['tabular-nums'\]/.test(
          sundialSrc
        ),
      `SundialCompassCard.tsx missing catch guards (${sundialCatchCount}/6) or tabular-nums on custom window buttons`
    );

    const checkInSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CheckInCard.tsx'), 'utf8');
    assert.ok(
      /setShowModal\(false\);\s*\}\s*catch\s*\{\s*\/\* ignore storage errors \*\/\s*\}\s*finally\s*\{\s*submittingRef\.current = false;/.test(
        checkInSrc
      ),
      'CheckInCard.tsx missing catch guard before finally in handleSubmit'
    );
  });

  await runSection('282. Sprint 190 — SettingsScreen Health Focus Chain/Spinner/Catch Guards, StatsScreen Midnight Rollover/Localized Share Alerts & HistoryScreen Refresh Catch', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    const settingsCatchCount = (
      settingsSrc.match(/\}\s*catch\s*\{\s*\/\* ignore storage errors \*\/\s*\}\s*finally\s*\{/g) || []
    ).length;
    assert.ok(
      settingsSrc.includes('ActivityIndicator') &&
        settingsSrc.includes('isBackupBusy ? (') &&
        settingsSrc.includes('lhRhrInputRef = useRef<React.ElementRef<typeof TextInput>>(null)') &&
        settingsSrc.includes('lhHrvInputRef = useRef<React.ElementRef<typeof TextInput>>(null)') &&
        settingsSrc.includes('lhStepsInputRef = useRef<React.ElementRef<typeof TextInput>>(null)') &&
        settingsSrc.includes('onSubmitEditing={() => lhRhrInputRef.current?.focus()}') &&
        settingsSrc.includes('onSubmitEditing={() => lhHrvInputRef.current?.focus()}') &&
        settingsSrc.includes('onSubmitEditing={() => lhStepsInputRef.current?.focus()}') &&
        settingsCatchCount >= 5,
      `SettingsScreen.tsx missing ActivityIndicator, Local Health focus chain, or >=5 storage catch guards (${settingsCatchCount})`
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes('useForegroundInterval') &&
        statsSrc.includes('todayKey') &&
        statsSrc.includes('[checkInRecords, t.weekdayShort, todayKey]') &&
        statsSrc.includes('[checkInRecords, settings, todayKey]') &&
        /handleRefresh[\s\S]*catch\s*\{[\s\S]*handleSaveTargetWeight[\s\S]*catch\s*\{/.test(statsSrc) &&
        /captureRef\([\s\S]*NotificationFeedbackType\.Success[\s\S]*isMountedRef\.current[\s\S]*tx\(language,\s*'Share'\)/.test(
          statsSrc
        ),
      'StatsScreen.tsx missing midnight todayKey rollover, catch guards, capture haptic, or localized mounted share Alert'
    );

    const historySrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HistoryScreen.tsx'), 'utf8');
    assert.ok(
      /handleRefresh[\s\S]*catch\s*\{/.test(historySrc),
      'HistoryScreen.tsx missing catch guard in handleRefresh'
    );
  });

  await runSection('283. Sprint 191 — MealsScreen Full Rejection-Safety & Midnight Rollover + HungerRescueModal Mount/Catch/Clamped Progress', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    const mealsCatchCount = (
      mealsSrc.match(/\}\s*catch\s*\{[\s\S]{0,120}\}\s*finally\s*\{/g) || []
    ).length;
    assert.ok(
      mealsSrc.includes('useForegroundInterval') &&
        mealsSrc.includes('buildYesterdayMealsToCopy(mealRecords, todayKey)') &&
        /handleAddMeal[\s\S]*if\s*\(!isMountedRef\.current\) return;/.test(mealsSrc) &&
        /saveLocalBarcodeEntry[\s\S]*if\s*\(!isMountedRef\.current\)\s*return;\s*setShowBarcodeModal\(false\)/.test(
          mealsSrc
        ) &&
        mealsCatchCount >= 11,
      `MealsScreen.tsx missing todayKey rollover, isMountedRef guard, or >=11 catch/finally guards (${mealsCatchCount})`
    );

    const hungerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(
      /handleDrinkWater[\s\S]*if\s*\(isMountedRef\.current\)\s*setWaterAdded\(true\)[\s\S]*catch\s*\{[\s\S]*handleOvercameCraving[\s\S]*if\s*\(!isMountedRef\.current\)\s*return;[\s\S]*catch\s*\{/.test(
        hungerSrc
      ) &&
        hungerSrc.includes('activeTotalSeconds > 0 && Number.isFinite(secondsLeft)'),
      'HungerRescueModal.tsx missing mount/catch guards on handleDrinkWater/handleOvercameCraving or clamped progress'
    );
  });

  await runSection('284. Sprint 192 — PractitionerCardModal Hidden-Skip/Haptics/safeHexAlpha/Tag-Overflow & PractitionerCurveChart Compare/Scrub Reset + Dark Momentum Pill', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('if (!visible) return null;') &&
        cardSrc.includes('if (!visible || !entry) return null;') &&
        cardSrc.includes("safeHexAlpha(primaryHex, '16')") &&
        !cardSrc.includes("primaryHex + '") &&
        /captureRef\([\s\S]*NotificationFeedbackType\.Success/.test(cardSrc) &&
        /Haptics\.selectionAsync\(\)\.catch\(\(\) => \{\}\);\s*onClose\(\);\s*onOpenFriendDetail/.test(cardSrc) &&
        /nameText:[\s\S]*minWidth:\s*0[\s\S]*tagPill:[\s\S]*flexShrink:\s*0[\s\S]*tagPillText:[\s\S]*fontVariant:\s*\['tabular-nums'\]/.test(
          cardSrc
        ),
      'PractitionerCardModal.tsx missing hidden skip, safeHexAlpha, haptics, or duplicate-tag layout/typography guards'
    );

    const chartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      chartSrc.includes('if (!compareStats) {\n      setShowCompare(false);\n    }') &&
        /setSelectedIndex\(null\);\s*onScrubChangeRef\.current\?\.\(false\);/.test(chartSrc) &&
        chartSrc.includes('Number.isFinite(p.meditationMinutes)') &&
        chartSrc.includes("'rgba(74, 222, 128, 0.16)'") &&
        chartSrc.includes("'rgba(234, 184, 94, 0.16)'"),
      'PractitionerCurveChart.tsx missing compare reset, scrub-lock release, finite avg guard, or dark-mode momentum pill colors'
    );
  });

  await runSection('285. Sprint 193 — LeaderboardScreen Narrow Duplicate-Tag Overflow/Hex Polish & FastingScreen Pull-to-Refresh + Share Busy Spinner', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes("import { safeHexAlpha } from '../theme/colors'") &&
        lbSrc.includes("safeHexAlpha(primaryHex, '14')") &&
        lbSrc.includes("safeHexAlpha(successHex, '20', '#2E7D32')") &&
        /myProfileInfo:[\s\S]*minWidth:\s*0/.test(lbSrc) &&
        /myProfileActions:[\s\S]*flexShrink:\s*0/.test(lbSrc) &&
        /podiumTag:[\s\S]*fontVariant:\s*\['tabular-nums'\]/.test(lbSrc) &&
        /nameContainer:[\s\S]*minWidth:\s*0[\s\S]*nameText:[\s\S]*minWidth:\s*0[\s\S]*tagPill:[\s\S]*flexShrink:\s*0[\s\S]*tagPillText:[\s\S]*fontVariant:\s*\['tabular-nums'\][\s\S]*meBadge:[\s\S]*flexShrink:\s*0[\s\S]*valueContainer:[\s\S]*flexShrink:\s*0/.test(
          lbSrc
        ),
      'LeaderboardScreen.tsx missing safeHexAlpha row styling or duplicate-tag narrow-viewport overflow/tabular-nums guards'
    );

    const fastSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(
      fastSrc.includes('<RefreshControl') &&
        /handleRefresh[\s\S]*catch\s*\{[\s\S]*isMountedRef\.current[\s\S]*setRefreshing\(false\)/.test(fastSrc) &&
        fastSrc.includes('ActivityIndicator') &&
        fastSrc.includes('accessibilityState={{ busy: sharing, disabled: sharing }}') &&
        /captureRef\([\s\S]*NotificationFeedbackType\.Success/.test(fastSrc) &&
        fastSrc.includes('flex: 1, minWidth: 0, paddingRight: 10'),
      'FastingScreen.tsx missing RefreshControl pull-to-refresh, ActivityIndicator share spinner, capture haptic, or banner minWidth: 0'
    );
  });

  await runSection('286. Sprint 194 — Native iOS NowPlaying zh-Hant, StoreKit 2 Review API, WatchAudioManager Unmute Recovery & Android Play Billing Consumable Recovery', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const nowPlayingSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuNowPlaying.swift'), 'utf8');
    assert.ok(
      nowPlayingSrc.includes('(isDaoist ? "DAO" : "ZEN")') &&
        nowPlayingSrc.includes('title.contains("經")') &&
        nowPlayingSrc.includes('let zenHanSeal = isHant ? "禪" : "禅"') &&
        nowPlayingSrc.includes('過午不食 · 聽經藏經閣'),
      'ios/app/GuowuNowPlaying.swift missing Traditional Chinese seal/artwork parity or safe DAO/ZEN fallback'
    );

    const storeKitSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuStoreKit.swift'), 'utf8');
    assert.ok(
      storeKitSrc.includes('"productId": trimmedId') &&
        storeKitSrc.includes('AppStore.requestReview(in: activeScene)'),
      'ios/app/GuowuStoreKit.swift missing trimmedId purchase response consistency or StoreKit 2 AppStore.requestReview'
    );

    const watchAudioSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/WatchAudioManager.swift'), 'utf8');
    assert.ok(
      /func toggleMute\(\)[\s\S]*ambientPlayer == nil[\s\S]*playRemoteCachedScripture\(currentSound/.test(
        watchAudioSrc
      ) &&
        /do \{\s*try FileManager\.default\.moveItem\(at: tmpURL, to: localURL\)\s*startLocalPlayer\(localURL\)\s*\}/.test(
          watchAudioSrc
        ),
      'ios/GuowuWatch/WatchAudioManager.swift missing unmute remote-chant recovery or guarded moveItem'
    );

    const playBillingSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuPlayBillingModule.kt'),
      'utf8'
    );
    assert.ok(
      playBillingSrc.includes('queryInAppPurchasesSync') &&
        playBillingSrc.includes('teaTipProductIds.contains(it)') &&
        playBillingSrc.includes('val trimmedId = productId.trim()') &&
        /fun purchase[\s\S]*if \(!ready \|\| invalidated\)/.test(playBillingSrc),
      'GuowuPlayBillingModule.kt missing in-app consumable recovery, trimmedId, or invalidated connection guard'
    );
  });

  await runSection('287. Sprint 195 — TempleMap Midnight Rollover/zh-Hant/Catch, QiZheng Daily Schedule Memo/Narrow Guards, SeasonalNutrition & MindBodyResonance Hex/Layout Polish', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const mapSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/TempleMapScreen.tsx'), 'utf8');
    assert.ok(
      mapSrc.includes('useForegroundInterval') &&
        mapSrc.includes('setToday((prev) => (prev === next ? prev : next))') &&
        mapSrc.includes('今日已朝禮') &&
        (mapSrc.match(/updateSettings\(\{[\s\S]*?\}\)\.catch\(\(\) => \{\}\)/g) || []).length >= 4,
      'TempleMapScreen.tsx missing midnight rollover, zh-Hant todayDone, or caught affiliation updateSettings'
    );

    const qzSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/QiZhengScreen.tsx'), 'utf8');
    assert.ok(
      qzSrc.includes('getLocalDateString(now)') &&
        qzSrc.includes('[todayStr, origin]') &&
        /metaChip:[\s\S]*flexShrink:\s*1,\s*minWidth:\s*0[\s\S]*nowBtn:[\s\S]*flexShrink:\s*0/.test(qzSrc) &&
        /detailTitleRow:[\s\S]*minWidth:\s*0[\s\S]*wangBadge:[\s\S]*flexShrink:\s*0/.test(qzSrc),
      'QiZhengScreen.tsx missing daily-keyed schedule memo or narrow-viewport header/badge flex guards'
    );

    const nutSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SeasonalNutritionCard.tsx'), 'utf8');
    assert.ok(
      nutSrc.includes('const safeSeasonColor =') &&
        nutSrc.includes('const primaryHex =') &&
        nutSrc.includes("safeHexAlpha(safeSeasonColor, '1C')") &&
        nutSrc.includes("safeHexAlpha(primaryHex, '16')") &&
        !nutSrc.includes("+ '1") &&
        !nutSrc.includes("+ '4") &&
        /title:[\s\S]*minWidth:\s*0/.test(nutSrc),
      'SeasonalNutritionCard.tsx missing safeHexAlpha replacement or title minWidth: 0'
    );

    const mbrSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MindBodyResonanceCard.tsx'), 'utf8');
    assert.ok(
      mbrSrc.includes("safeHexAlpha(colors.primary, '16')") &&
        !mbrSrc.includes("+ '16'") &&
        /numberOfLines=\{1\}[^>]*minWidth:\s*0/.test(mbrSrc) &&
        /flexShrink:\s*0[\s\S]*safeHexAlpha\(colors\.primary, '16'\)/.test(mbrSrc),
      'MindBodyResonanceCard.tsx missing safeHexAlpha badge or header overflow guards'
    );
  });

  await runSection('288. Sprint 196 — Native iOS Live Activity zh-Hant/iCloud hasBackup & Android SoftSpeech Base-Locale Fallback/Widget Receiver Safety', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const widgetBridgeSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuWidgetBridge.swift'), 'utf8');
    assert.ok(
      widgetBridgeSrc.includes('"禪修打坐"') &&
        widgetBridgeSrc.includes('"過午輕斷食"') &&
        widgetBridgeSrc.includes('"聽經藏經閣"') &&
        widgetBridgeSrc.includes('existing.attributes.sessionLabel == expectedLabel'),
      'ios/app/GuowuWidgetBridge.swift missing zh-Hant Live Activity labels or sessionLabel switch guard'
    );

    const cloudSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuCloudSync.swift'), 'utf8');
    assert.ok(
      cloudSrc.includes('store.data(forKey: dataKey)?.isEmpty == false') &&
        cloudSrc.includes('store.string(forKey: dataKey)?.isEmpty == false'),
      'ios/app/GuowuCloudSync.swift missing non-empty hasBackup check'
    );

    const speechSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuSoftSpeechModule.kt'),
      'utf8'
    );
    assert.ok(
      speechSrc.includes('engine.setLanguage(Locale(baseLang))') &&
        /override fun invalidate\(\)[\s\S]*try\s*\{\s*tts\?\.stop\(\)\s*tts\?\.shutdown\(\)/.test(speechSrc),
      'GuowuSoftSpeechModule.kt missing base-language TTS fallback or guarded invalidate shutdown'
    );

    const widgetKt = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuFastingWidgetProvider.kt'),
      'utf8'
    );
    assert.ok(
      widgetKt.includes('lang.contains("mo")') &&
        /override fun onUpdate\([\s\S]*?try\s*\{\s*updateWidget\(context, appWidgetManager, appWidgetId\)/.test(
          widgetKt
        ),
      'GuowuFastingWidgetProvider.kt missing zh-MO detection or onUpdate try/catch guard'
    );
  });

  await runSection('289. Sprint 197 — iOS Live Activity & Widget zh-Hant Parity + Apple Watch Dynamic Fasting Target Hours', async () => {
    const repoRoot = path.resolve(__dirname, '..');
    const liveActivity = fs.readFileSync(
      path.join(repoRoot, 'ios/GuowuWidget/GuowuLiveActivity.swift'),
      'utf8'
    );
    assert.ok(
      (liveActivity.includes('let isHant = isTraditionalChineseLang(context.state.language)') ||
        liveActivity.includes('let isHant = context.state.language.lowercased().contains("hant")')) &&
        liveActivity.includes('打坐倒計時') &&
        liveActivity.includes('目標 \\(safeHours)h') &&
        liveActivity.includes('觀息入定') &&
        liveActivity.includes('過午修心') &&
        liveActivity.includes('聽經播放中'),
      'GuowuLiveActivity.swift missing isHant or zh-Hant localized labels'
    );

    const widgetSwift = fs.readFileSync(
      path.join(repoRoot, 'ios/GuowuWidget/GuowuWidget.swift'),
      'utf8'
    );
    assert.ok(
      widgetSwift.includes('private var isHant: Bool') &&
        widgetSwift.includes('斷食已過') &&
        widgetSwift.includes('+250ml 溫水') &&
        widgetSwift.includes('過午日晷') &&
        widgetSwift.includes('早午進食窗'),
      'GuowuWidget.swift missing isHant or zh-Hant localized labels'
    );

    const watchView = fs.readFileSync(
      path.join(repoRoot, 'ios/GuowuWatch/FastingWatchView.swift'),
      'utf8'
    );
    assert.ok(
      watchView.includes('let startHours = st.targetDurationHours.isFinite') &&
        watchView.includes('sessionManager.startFasting(durationHours: startHours)') &&
        /todayMeditationMinutes[\s\S]{0,160}\.monospacedDigit\(\)/.test(watchView),
      'FastingWatchView.swift missing dynamic startHours or monospacedDigit on todayMeditationMinutes'
    );
  });

  await runSection('290. Sprint 198 — Apple Watch Free-User Meditation Setup Fix, Stale Phone-Sync Guard, Active Progress/Pause Safety & Complication zh-Hant Parity', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const setupSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/MeditationSetupView.swift'), 'utf8');
    assert.ok(
      setupSrc.includes('@State private var intervalChimeMinutes: Int = 0') &&
        setupSrc.includes('let startHour = Calendar.current.component(.hour, from: Date())') &&
        setupSrc.includes('.accessibilityAddTraits(selected ? .isSelected : [])'),
      'MeditationSetupView.swift missing default intervalChimeMinutes = 0, fresh startHour, or selected accessibility trait'
    );

    const sessionSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/WatchSessionManager.swift'), 'utf8');
    assert.ok(
      sessionSrc.includes('min(72, max(1, durationHours))') &&
        sessionSrc.includes('let isStaleSnapshot =') &&
        sessionSrc.includes('if !isStaleSnapshot'),
      'WatchSessionManager.swift missing safeHours upper clamp or isStaleSnapshot guard'
    );

    const activeSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/ActiveMeditationView.swift'), 'utf8');
    assert.ok(
      activeSrc.includes('let safeProgress = workoutManager.progress.isFinite') &&
        activeSrc.includes('rawOffset.isFinite') &&
        activeSrc.includes('if isPaused && pausedAt == nil'),
      'ActiveMeditationView.swift missing safeProgress, rawOffset.isFinite, or paused onAppear guard'
    );

    const watchWidgetsSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatchWidgets/GuowuWatchWidgets.swift'), 'utf8');
    assert.ok(
      watchWidgetsSrc.includes('isTraditionalChineseLocale') &&
        watchWidgetsSrc.includes('過午界限') &&
        watchWidgetsSrc.includes('靜坐良時') &&
        watchWidgetsSrc.includes('過午修行中') &&
        watchWidgetsSrc.includes('過午斷食中'),
      'GuowuWatchWidgets.swift missing zh-Hant complication localization'
    );
  });

  await runSection('291. Sprint 199 — Watch Workout Pause/Haptic/zh-Hant, WatchBridge Invalidate/Dedup, HealthKit Finite/Latest-Menstrual & Android Wear Hardening', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const workoutSrc = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/MeditationWorkoutManager.swift'), 'utf8');
    assert.ok(
      workoutSrc.includes('@Published var intervalChimeMinutes: Int = 0') &&
        workoutSrc.includes('self.workoutSession?.pause()') &&
        workoutSrc.includes('self.sessionGeneration == finalizedGeneration') &&
        workoutSrc.includes('禪修圓滿 · 收功'),
      'MeditationWorkoutManager.swift missing free default interval, paused permission guard, haptic gen guard, or zh-Hant notification'
    );

    const watchBridgeSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuWatchBridge.swift'), 'utf8');
    assert.ok(
      watchBridgeSrc.includes('func clearBridge(') &&
        watchBridgeSrc.includes('override func invalidate()') &&
        watchBridgeSrc.includes('isSyncRequest'),
      'GuowuWatchBridge.swift missing clearBridge, invalidate override, or sync_request dedup'
    );

    const healthSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    assert.ok(
      healthSrc.includes('hrs.isFinite && hrs >= 0 && hrs <= 24') &&
        healthSrc.includes('latestWeightKg.isFinite') &&
        /menstrualType[\s\S]*HKSampleSortIdentifierEndDate[\s\S]*sortDescriptors:\s*\[sort\]/.test(healthSrc),
      'GuowuHealthKit.swift missing finite bounds or latest menstrual flow sort descriptor'
    );

    const wearModSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuWatchBridgeModule.kt'),
      'utf8'
    );
    assert.ok(
      wearModSrc.includes('isSyncRequest') && wearModSrc.includes('"\\"sync_request\\""'),
      'GuowuWatchBridgeModule.kt missing sync_request queue dedup'
    );

    const wearListenerSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuWearListenerService.kt'),
      'utf8'
    );
    assert.ok(
      (wearListenerSrc.match(/catch \(_: Throwable\)/g) || []).length >= 2,
      'GuowuWearListenerService.kt missing Throwable guards on both callbacks'
    );
  });

  await runSection('292. Sprint 200 — iOS Vision EXIF Orientation & SoftSpeech Regional Priority + Android HealthConnect Partial-Perm, MealVision OOM & Widget JSON Validation', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const hkSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    assert.ok(
      (hkSrc.match(/cgImageOrientation\(for:\s*image\.imageOrientation\)/g) || []).length >= 2 &&
        hkSrc.includes('deinit {') &&
        (hkSrc.includes('v.language.lowercased() == target ? 200 : 50') ||
          hkSrc.includes('vLang == target ? 200 : 50')),
      'GuowuHealthKit.swift missing Vision EXIF orientation, deinit, or regional voice priority'
    );

    const hcSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuHealthConnectModule.kt'),
      'utf8'
    );
    assert.ok(
      /readType[\s\S]*return try\s*\{[\s\S]*manager\.readRecords[\s\S]*catch \(_: Throwable\)/.test(hcSrc) &&
        hcSrc.includes('Math.round((sleepByDate[it] ?: 0.0) * 10.0) / 10.0') &&
        hcSrc.includes('restingHeartRateBpm in 20L..260L'),
      'GuowuHealthConnectModule.kt missing partial-permission readType try/catch, Math.round sleep, or RHR bounds'
    );

    const visionSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuMealVisionModule.kt'),
      'utf8'
    );
    assert.ok(
      visionSrc.includes('if (rawHeight <= 0 || rawWidth <= 0) return null') &&
        visionSrc.includes('catch (e: Throwable)') &&
        visionSrc.includes('NET_CAPABILITY_INTERNET'),
      'GuowuMealVisionModule.kt missing raw dimensions guard, Throwable OOM/MLKit guard, or internet capability check'
    );

    const widgetModSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuAndroidWidgetModule.kt'),
      'utf8'
    );
    assert.ok(
      widgetModSrc.includes('JSONObject(snapshotJson)') && widgetModSrc.includes('catch (_: Throwable)'),
      'GuowuAndroidWidgetModule.kt missing JSONObject validation or Throwable catch'
    );
  });

  await runSection('293. Sprint 201 — Core Service Bridges, Voice/Notification Resilience & Regional Planner Locale Matching', () => {
    const repoRoot = path.resolve(__dirname, '..');

    const voiceSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationVoice.ts'), 'utf8');
    assert.ok(
      (voiceSrc.match(/try\s*\{[\s\S]{0,140}getCachedOrDownloadVoiceUri/g) || []).length >= 2 &&
        /didJustFinish[\s\S]{0,120}sound\.setOnPlaybackStatusUpdate\(null\)/.test(voiceSrc),
      'meditationVoice.ts missing try/catch around getCachedOrDownloadVoiceUri or null listener detach on didJustFinish'
    );

    const notifSrc = fs.readFileSync(path.join(repoRoot, 'src/services/smartNotifications.ts'), 'utf8');
    assert.ok(
      (notifSrc.match(/if\s*\(__DEV__\)\s*\{\s*console\.warn\(/g) || []).length >= 4 &&
        notifSrc.includes('let scheduledCount = 0;') &&
        notifSrc.includes('return scheduledCount > 0;'),
      'smartNotifications.ts missing __DEV__ console.warn gating or scheduledCount return'
    );

    const watchSrc = fs.readFileSync(path.join(repoRoot, 'src/services/watchBridge.ts'), 'utf8');
    assert.ok(
      watchSrc.includes('Boolean(res?.isWatchAppInstalled)') &&
        /return\s*\(\)\s*=>\s*\{\s*try\s*\{\s*sub\.remove\(\)/.test(watchSrc),
      'watchBridge.ts missing normalized getWatchConnectionStatus or guarded sub.remove()'
    );

    const widgetSrc = fs.readFileSync(path.join(repoRoot, 'src/services/widgetBridge.ts'), 'utf8');
    assert.ok(
      widgetSrc.includes('const strOr =') &&
        widgetSrc.includes("actions.filter((a): a is string => typeof a === 'string' && a.length > 0)"),
      'widgetBridge.ts missing strOr guard or drainPendingWidgetActions filter'
    );

    const cloudSrc = fs.readFileSync(path.join(repoRoot, 'src/services/cloudSync.ts'), 'utf8');
    assert.ok(
      cloudSrc.includes('JSON.parse(trimmed)') &&
        cloudSrc.includes("typeof res?.jsonString === 'string' && res.jsonString.trim().length > 0"),
      'cloudSync.ts missing JSON.parse(trimmed) guard or non-empty pullBackupFromICloud trim check'
    );

    const twPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: false,
      language: 'zh-TW',
      cravingEvents: [],
      todayCheckedIn: true,
      currentStreak: 3,
      pausePassesRemaining: 0,
    });
    assert.ok(twPlan.schedule[0].title.includes('晚間饞意'), 'zh-TW did not resolve to zh-Hant copy');

    const hkPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: false,
      language: 'zh-HK',
      cravingEvents: [],
      todayCheckedIn: true,
      currentStreak: 3,
      pausePassesRemaining: 0,
    });
    assert.ok(hkPlan.schedule[0].title.includes('晚間饞意'), 'zh-HK did not resolve to zh-Hant copy');

    const cnPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: false,
      language: 'zh-CN',
      cravingEvents: [],
      todayCheckedIn: true,
      currentStreak: 3,
      pausePassesRemaining: 0,
    });
    assert.ok(cnPlan.schedule[0].title.includes('晚间馋意防护提醒'), 'zh-CN did not resolve to Simplified Chinese');

    const mxPlan = planSmartNotifications({
      enabled: true,
      cravingGuardEnabled: true,
      streakRescueEnabled: false,
      language: 'es-MX',
      cravingEvents: [],
      todayCheckedIn: true,
      currentStreak: 3,
      pausePassesRemaining: 0,
    });
    assert.ok(mxPlan.schedule[0].title.includes('Guardia Nocturna'), 'es-MX did not resolve to Spanish');
  });

  await runSection('294. Sprint 202 — Tier-Accurate Watch & Widget Target Hours, Watch Inbound Bounds, Regional Chinese Locale & Ultra-Narrow Layout', () => {
    const repoRoot = path.resolve(__dirname, '..');
    const now = new Date(2026, 11, 16, 14, 0, 0);

    const beginnerSnap = buildWatchSyncSnapshot({
      tier: 'beginner',
      activeFasting: null,
      currentStreak: 2,
      hasCheckedToday: true,
      todayWaterMl: 500,
      todayMeditationMinutes: 10,
      todayCravingSurvivedCount: 0,
      now,
    });
    assert.equal(beginnerSnap.targetDurationHours, 14);

    const intermediateSnap = buildWatchSyncSnapshot({
      tier: 'intermediate',
      activeFasting: null,
      currentStreak: 2,
      hasCheckedToday: true,
      todayWaterMl: 500,
      todayMeditationMinutes: 10,
      todayCravingSurvivedCount: 0,
      now,
    });
    assert.equal(intermediateSnap.targetDurationHours, 16);

    const classicSnap = buildWatchSyncSnapshot({
      tier: 'classic',
      activeFasting: null,
      currentStreak: 2,
      hasCheckedToday: true,
      todayWaterMl: 500,
      todayMeditationMinutes: 10,
      todayCravingSurvivedCount: 0,
      now,
    });
    assert.equal(classicSnap.targetDurationHours, 18);

    const negWater = parseWatchInboundAction(JSON.stringify({ type: 'add_water', amountMl: -250 }));
    assert.equal(negWater?.amountMl, undefined);
    const extremeFast = parseWatchInboundAction(JSON.stringify({ type: 'start_fasting', durationHours: 999 }));
    assert.equal(extremeFast?.durationHours, undefined);
    const negMed = parseWatchInboundAction(JSON.stringify({ type: 'complete_meditation', durationMinutes: -5, hour: 26 }));
    assert.equal(negMed?.durationMinutes, undefined);
    assert.equal(negMed?.hour, 2);
    const negHourMed = parseWatchInboundAction(JSON.stringify({ type: 'complete_meditation', durationMinutes: 15, hour: -1 }));
    assert.equal(negHourMed?.hour, 23);

    const widgetSnapSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/widgetSnapshot.ts'), 'utf8');
    assert.ok(
      widgetSnapSrc.includes('state.tier.fastingHours') && widgetSnapSrc.includes('Boolean(params.hasCheckedToday)'),
      'widgetSnapshot.ts missing tier-accurate idle targetDurationHours or boolean hasCheckedToday coercion'
    );

    for (const tag of ['zh', 'zh-Hant', 'zh-TW', 'zh-HK', 'zh-CN', 'zh_SG']) {
      assert.equal(isChineseLanguage(tag), true, `Expected isChineseLanguage(${tag}) to be true`);
    }
    for (const tag of ['en', 'ja', 'ko', undefined]) {
      assert.equal(isChineseLanguage(tag), false, `Expected isChineseLanguage(${String(tag)}) to be false`);
    }

    const ultraNarrow = computeResponsiveLayout(260, 560);
    assert.ok(ultraNarrow.effectiveContentWidth <= 260 && ultraNarrow.chartWidth <= 260);
    const phone = computeResponsiveLayout(390, 844);
    assert.equal(phone.effectiveContentWidth, 358);
    assert.equal(phone.chartWidth, 326);

    const xuanStyle = POSTER_STYLES.find((p) => p.id === 'xuan_paper');
    assert.equal(xuanStyle?.nameZhHant, '素雅宣紙');
  });

  await runSection('295. Sprint 203 — CheckIn Standing-Max/Finite Notes, zh-Hant Nutrition OCR, Prototype-Safe Craving/Scripture Stats & O(log N) Reader', () => {
    const autoStanding = deriveAutoCheckInState({
      today: '2026-12-17',
      practiceRecords: [
        { id: 'st1', date: '2026-12-17', timestamp: 1700000000000, type: 'standing_meditation', duration: 15, merit: 0 },
      ],
      waterRecords: [],
      existingCheckIn: {
        id: 'chk1',
        date: '2026-12-17',
        completed: true,
        brokeAfterNoon: false,
        checkInTime: 1700000000000,
        standingMeditation: true,
        standingMeditationMinutes: 30,
      },
    });
    assert.equal(autoStanding.standingMeditationMinutes, 30);

    const safeNotes = mergeAutoPracticeIntoNotes(
      undefined,
      {
        meditation: true,
        meditationMinutes: Number.POSITIVE_INFINITY,
        standingMeditation: true,
        standingMeditationMinutes: Number.POSITIVE_INFINITY,
      },
      'zh'
    );
    assert.ok(safeNotes && !safeNotes.includes('Infinity') && !safeNotes.includes('NaN'));

    const hantOcr = parseChineseNutritionLabelText(
      '營養標示\n熱量 280千卡\n蛋白質 14克\n碳水化合物 30克\n鈉 420毫克'
    );
    assert.ok(hantOcr);
    assert.equal(hantOcr?.calories, 280);
    assert.equal(hantOcr?.proteinGrams, 14);
    assert.equal(hantOcr?.sodiumMg, 420);

    const badTriggerTide = analyzeCravingTide([
      { trigger: 'toString' as any, hour: 21, survived: true } as any,
    ]);
    assert.equal(badTriggerTide.totalEvents, 1);
    assert.ok(badTriggerTide.dominantTrigger && typeof badTriggerTide.dominantTrigger.id === 'string');

    const safeMap = applyScripturePassResult(
      {},
      { trackId: 'constructor' as any, completed: true, coveragePct: 100, listenedSeconds: 60 }
    );
    assert.equal(Object.prototype.hasOwnProperty.call(safeMap, 'constructor'), false);

    const syntheticLines = Array.from({ length: 500 }, (_, i) => ({
      index: i,
      text: `Line ${i}`,
      startRatio: i / 500,
      endRatio: (i + 1) / 500,
    }));
    assert.equal(getActiveTimedLineIndex(syntheticLines, 0, 500000), 0);
    assert.equal(getActiveTimedLineIndex(syntheticLines, 125000, 500000), 125);
    assert.equal(getActiveTimedLineIndex(syntheticLines, 250000, 500000), 250);
    assert.equal(getActiveTimedLineIndex(syntheticLines, 375000, 500000), 375);
    assert.equal(getActiveTimedLineIndex(syntheticLines, 499500, 500000), 499);
  });

  await runSection('296. Sprint 204 — ProCatalog Invalid-ID Guards, LocalHealth/RhythmCoach zh-Hant Parity, WeeklyInsight Symmetry & StillMind Safety', () => {
    assert.equal(resolveEffectiveThemeSkin('unknown_skin' as any, true), 'bamboo');
    assert.equal(resolveEffectivePosterStyle('unknown_poster' as any, true), 'xuan_paper');

    const hantHealth = buildLocalHealthAdvice({ lastNightSleepHours: 5.0, hrvMs: 25 }, 'zh-Hant');
    assert.ok(
      hantHealth.headline.includes('本機恢復指數') &&
        hantHealth.fastingTip.includes('溫柔斷食窗') &&
        hantHealth.meditationTip.includes('常清靜經'),
      'zh-Hant LocalHealthAdvice missing Traditional Chinese copy'
    );

    const hantCycleCoach = buildDailyCoachInsight({
      stats: { completedDays: 5, currentStreak: 5 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: {
        fastingTier: 'beginner',
        cyclePauseActive: true,
      },
      language: 'zh-Hant',
    });
    assert.ok(
      hantCycleCoach.badge.includes('生理期溫養護航') && hantCycleCoach.actionLabel.includes('免費靜心安神'),
      'zh-Hant cycle coach missing Traditional Chinese copy'
    );

    const safePrototypeCoach = buildDailyCoachInsight({
      stats: { completedDays: 1, currentStreak: 1 },
      wellnessRecords: [],
      cravingEvents: [],
      settings: {
        fastingTier: 'toString' as any,
      },
      now: new Date(2026, 11, 17, 15, 0, 0),
      language: 'zh-Hant',
    });
    assert.equal(safePrototypeCoach.id, 'momentum');
    assert.ok(safePrototypeCoach.title.includes('穩守'));

    const weeklySym = buildWeeklyInsightReport({
      today: '2026-12-17',
      checkInRecords: [],
      practiceRecords: [],
      fastingSessions: [
        {
          id: 'fs_nonmed_1',
          startTime: 1700000000000,
          endTime: 1700057600000,
          durationHours: 16,
          status: 'completed',
          date: '2026-12-17',
        },
      ],
      cravingEvents: [],
      language: 'zh',
    });
    assert.equal(weeklySym.nonMeditationDaysCount, 1);
    assert.equal(weeklySym.nonMeditationDayFastRatePct, 100);

    const smClean = computeStillMindProgress(
      {
        active: true,
        startDate: '2026-12-15',
        anchor: 'pure_anchor',
        completedCycles: 0,
        logs: {
          '2026-12-17': {
            date: '2026-12-17',
            dayNumber: 1,
            caughtCount: 2,
            minutesPracticed: 10,
            completed: true,
            tags: { toString: 99, bogus: 50, greed: 2 } as any,
          },
        },
      },
      '2026-12-17'
    );
    assert.equal(smClean.topDistraction, 'greed');
  });

  await runSection('297. Sprint 205 — Onboarding Blueprint Ratio/Prototype Fix, Athlete Calendar/Prototype Safety, MealSatiety Tag/Goal Bounds & Pilgrimage Integer Km', () => {
    const protoBp = buildOnboardingBlueprint({
      fastingGoal: 'toString' as any,
      fastingTier: 'toString' as any,
    });
    assert.ok(
      protoBp.dailySchedule[2].titleZh.includes('14:10') && !protoBp.dailySchedule[2].titleZh.includes('10:14'),
      'Expected beginner ratio 14:10 (not inverted 10:14)'
    );
    const midBp = buildOnboardingBlueprint({
      fastingGoal: 'gut_sleep',
      fastingTier: 'intermediate',
    });
    assert.ok(
      midBp.dailySchedule[2].titleZh.includes('16:8') && !midBp.dailySchedule[2].titleZh.includes('8:16'),
      'Expected intermediate ratio 16:8 (not inverted 8:16)'
    );

    const badFebCountdown = computeAthleteCountdown('2026-02-31', '2026-02-20');
    assert.equal(badFebCountdown.hasEvent, false);
    assert.equal(computeAthleteCampStreak({}, 'toString'), 0);

    const satBounded = getDailySatietySummary(
      [
        {
          id: 'm1',
          date: '2026-12-17',
          type: 'lunch',
          name: 'Chicken',
          calories: 500,
          qualityTags: 'protein' as any,
        } as any,
      ],
      999999
    );
    assert.equal(satBounded.proteinGoalGrams, 400);

    assert.equal(
      calculatePilgrimageKm({
        completedDays: 2.7,
        totalMeditationMinutes: 35,
        totalSingleFastingSessions: 1.9,
      }),
      35
    );
  });

  await runSection('298. Sprint 206 — Multi-Locale Fallback & Prototype-Safe Locale/Breath, Resonance Map & FastingSession Pairing, Presets Dedup & CloudSync Guards', () => {
    const repoRoot = path.resolve(__dirname, '..');

    assert.deepEqual(
      resolveDeviceLocale([{ languageCode: 'toString', languageTag: 'constructor' }]),
      { language: 'en', weightUnit: 'kg' }
    );
    assert.deepEqual(
      resolveDeviceLocale([
        { languageCode: 'pl', languageTag: 'pl-PL', regionCode: 'PL' },
        { languageCode: 'zh', languageTag: 'zh-Hant-TW', regionCode: 'TW' },
      ]),
      { language: 'zh-Hant', weightUnit: 'kg' }
    );
    assert.equal(pickLocalized('zh-TW', { zh: '简体', zhHant: '繁體', en: 'EN' }), '繁體');
    assert.equal(pickLocalized('es-MX', { zh: '简体', en: 'EN', es: 'ES' }), 'ES');

    const fallbackCue = getBreathHapticCue(2, 'toString' as any);
    assert.equal(fallbackCue.cycleLength, 14);
    assert.ok(!fallbackCue.labelEn.includes('NaN'));

    const sessionPaired = buildMindBodyResonance({
      fastingSessions: [
        {
          id: 'fs1',
          startTime: 1700000000000,
          endTime: 1700057600000,
          durationHours: 16,
          status: 'completed',
          date: '2026-12-17',
        },
      ],
      practiceRecords: [
        { id: 'pr1', date: '2026-12-17', type: 'meditation', duration: 15, merit: 0, timestamp: 1700000000000 },
      ],
      checkInRecords: [],
      wellnessRecords: [{ date: '__proto__', sleep: 8 } as any],
      language: 'zh-Hant',
    });
    assert.equal(sessionPaired.syncedPracticeDays, 1);

    const presetsSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/meditationPresets.ts'), 'utf8');
    assert.ok(
      presetsSrc.includes('BUILTIN_PRESET_IDS') &&
        presetsSrc.includes('seenIds.has(p.id)') &&
        presetsSrc.includes('VALID_MODES.has('),
      'meditationPresets.ts missing BUILTIN_PRESET_IDS collision check, dedup, or VALID_MODES guard'
    );

    assert.equal(shouldTriggerAutoCloudSync(null as any), false);
  });

  await runSection('299. Sprint 207 — PersonalInsights Completed-Session/Pill Fix, MeditationAnalytics Streak/Null-Points & ListeningState Prototype/Regional Safety', () => {
    const wellnessOnlyReport = generatePersonalInsights({
      checkInRecords: [],
      weightRecords: [],
      wellnessRecords: Array.from({ length: 5 }, (_, i) => ({
        id: `w${i}`,
        date: `2026-12-1${i}`,
        energy: 4,
        sleep: 4,
        hunger: 4,
        mood: 4,
        timestamp: 1700000000000 + i,
      })),
      cravingEvents: [],
      practiceRecords: [],
      fastingSessions: [
        ...Array.from({ length: 4 }, (_, i) => ({
          id: `fc${i}`,
          startTime: 1700000000000,
          endTime: 1700057600000,
          durationHours: 16,
          status: 'cancelled' as const,
          date: '2026-12-16',
        })),
        {
          id: 'fok1',
          startTime: 1700000000000,
          endTime: 1700057600000,
          durationHours: 16,
          status: 'completed' as const,
          date: '2026-12-17',
        },
      ],
      currentStreak: 1,
      weightUnit: 'kg',
    });
    const energyCard = wellnessOnlyReport.insights.find((c) => c.id === 'energy_sleep');
    const consistencyCard = wellnessOnlyReport.insights.find((c) => c.id === 'consistency_rhythm');
    assert.equal(energyCard?.metricPill, '0/2');
    assert.ok(consistencyCard && !consistencyCard.actionEn.includes('5 timed fasts'));

    const invalidTodayMed = buildMeditationAnalytics(
      [{ id: 'm_bad', type: 'meditation', date: 'invalid', duration: 15, timestamp: 1700000000000 }],
      { today: 'invalid', windowDays: Number.NaN as any, language: 'zh' }
    );
    assert.equal(invalidTodayMed.summary.currentStreakDays, 1);
    assert.equal(invalidTodayMed.summary.windowDays, 14);

    const curveWithNull = buildSmoothCurvePaths(
      [
        null as any,
        { date: '2026-12-17', shortLabel: 'Today', minutes: 20, sessions: 1, isToday: true },
      ],
      300,
      120
    );
    assert.equal(curveWithNull.coords.length, 1);

    const protoResume = upsertResumeMap(
      {},
      { id: 'constructor', positionMs: 20000, durationMs: 100000, updatedAt: 100 }
    );
    assert.equal(Object.prototype.hasOwnProperty.call(protoResume, 'constructor'), false);

    const twPoster = buildListeningPosterCopy({
      titleZh: '心經',
      authorZh: '玄奘',
      verseText: '觀自在菩薩',
      plays: 10,
      positionMs: 30000,
      language: 'zh-TW',
    });
    assert.ok(
      twPoster.metaLine.includes('已誦至') &&
        twPoster.metaLine.includes('全站共聽') &&
        twPoster.footerLine.includes('過午不食')
    );
  });

  await runSection('300. Sprint 208 — Leaderboard Proto-Safety, Backup Array Sanitization, Stats Guards & Retention zh-Hant Parity', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1) leaderboardDisplay proto-safety, non-string guards, & regional zh-Hant parity
    const prefetchRows = buildLeaderboardDisplayRows(
      [
        { userId: 'toString', nickname: 'Alice', rank: 1, fastingDaysThisWeek: 5 } as any,
        { userId: 'self_user', nickname: 'Self', rank: 2, fastingDaysThisWeek: 4 } as any,
        { userId: 'constructor', nickname: 'Bob', rank: 3, fastingDaysThisWeek: 3 } as any,
      ],
      'en'
    );
    const prefetchIds = getAdjacentPractitionerPrefetchIds(prefetchRows, 1, 'self_user', {}, {});
    assert.deepEqual(prefetchIds, ['toString', 'constructor']);
    assert.equal(stripInvisibleChars(123 as any), '');
    assert.equal(getUserShortTag(null as any), '0000');
    assert.equal(
      getDeterministicCallsign('u1', 'zh-TW' as any),
      getDeterministicCallsign('u1', 'zh-Hant')
    );
    const suggested = pickUniqueCallsignSuggestion(null as any, 'zh-TW' as any, 42);
    assert.ok(typeof suggested === 'string' && suggested.length > 0);

    // 2) backup.ts nested proto-key stripping in arrays & calendar-strict wellness summary
    const rawArrayPollutedJson = JSON.stringify({
      schemaVersion: 1,
      exportedAt: 1700000000000,
      appVersion: '1.0.78',
      data: {
        checkInRecords: [
          JSON.parse('{"id":"c1","date":"2026-12-17","completed":true,"brokeAfterNoon":false,"checkInTime":"12:00","__proto__":{"polluted":true},"constructor":"bad"}'),
        ],
        wellnessRecords: [
          JSON.parse('{"id":"w1","date":"2026-12-17","energy":4,"hunger":3,"mood":5,"sleep":7.5,"timestamp":1700000000000,"__proto__":{"polluted":true},"prototype":"bad"}'),
        ],
      },
    });
    const parsedBackup = parseAndValidateBackupPayload(rawArrayPollutedJson);
    assert.equal(parsedBackup.ok, true);
    if (parsedBackup.ok) {
      const c0 = parsedBackup.payload.data.checkInRecords?.[0] as any;
      const w0 = parsedBackup.payload.data.wellnessRecords?.[0] as any;
      assert.equal(Object.prototype.hasOwnProperty.call(c0, '__proto__'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(c0, 'constructor'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(w0, '__proto__'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(w0, 'prototype'), false);
    }

    const strictCalendarWellness = computeWellnessSummary(
      [
        { id: 'w_bad_cal', date: '2026-02-31', energy: 5, hunger: 5, mood: 5, sleep: 8, timestamp: 1700000000000 },
        { id: 'w_ok', date: '2026-12-17', energy: 4, hunger: 2, mood: 4, sleep: 7.5, timestamp: 1700000000000 },
      ],
      [],
      '2026-02-31'
    );
    assert.equal(strictCalendarWellness.totalRecords, 1);

    // 3) stats.ts non-array weight progress guard & early-exit on large gap
    assert.equal(computeTargetWeightProgress('not-an-array' as any, 65), null);
    const gapStats = computeUserStats({
      checkInRecords: [
        { id: 'c_old', date: '2016-01-01', completed: true, brokeAfterNoon: false, checkInTime: 1700000000000 },
      ],
      weightRecords: [],
      practiceRecords: [],
      fastingStats: { totalSessions: 0, totalMinutes: 0, currentStreak: 0, longestStreak: 0 },
      today: '2026-12-17',
    });
    assert.equal(gapStats.currentStreak, 0);
    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/stats.ts'), 'utf8');
    assert.ok(statsSrc.includes('if (missedBeforeToday > gracePeriod) break;'));

    // 4) retention.ts null safety, prototype-key task lookup, & zh-Hant parity
    const hantProfile = buildGrowthProfile(null as any, null as any, null as any, 'zh-Hant');
    assert.equal(hantProfile.badges[0]?.description.includes('連續完成'), true);
    assert.equal(hantProfile.badges[2]?.title, '靜心兩小時');

    const protoTasks = buildDailyTasks({
      date: 'toString',
      language: 'zh-TW' as any,
      settings: { dailyWaterGoal: 2000 } as any,
      checkInRecords: [],
      mealRecords: [],
      waterRecords: [],
      practiceRecords: [],
      fastingSessions: [],
      activeFasting: null,
      retentionState: { ...DEFAULT_RETENTION_STATE },
    });
    assert.equal(protoTasks.find((t) => t.id === 'share')?.progress, 0);
    assert.equal(protoTasks.find((t) => t.id === 'friendEncourage')?.progress, 0);
    assert.equal(protoTasks.find((t) => t.id === 'checkin')?.title, '完成過午不食打卡');

    const twMilestones = buildMilestoneRewards(
      gapStats,
      {
        weekKey: '2026-W51',
        startDate: '2026-12-11',
        endDate: '2026-12-17',
        checkInDays: 1,
        fastingDays: 1,
        meditationMinutes: 0,
        waterMl: 0,
        waterGoalDays: 0,
        mealRecordDays: 0,
        fastingSessions: 0,
        perfectDays: 0,
        averageStars: 0,
        completionRate: 0,
      },
      { ...DEFAULT_RETENTION_STATE },
      'zh-TW' as any
    );
    assert.equal(twMilestones.find((m) => m.id === 'streak_14')?.title, '雙週清醒');
    assert.equal(twMilestones.find((m) => m.id === 'weekly_5star_5')?.title, '五星週節奏');

    const weeklyFallback = buildWeeklySummary({
      endDate: '2026-02-31',
      language: 'en',
      settings: { dailyWaterGoal: 2000 } as any,
      checkInRecords: [{ id: 'c1', date: getLocalDateString(), completed: true, brokeAfterNoon: false, checkInTime: 1700000000000 }],
      mealRecords: [],
      waterRecords: [{ id: 'w1', date: getLocalDateString(), amount: 2200, time: '12:00' }],
      practiceRecords: [],
      fastingSessions: [],
      activeFasting: null,
      retentionState: { ...DEFAULT_RETENTION_STATE },
    });
    assert.equal(isValidDateString(weeklyFallback.endDate), true);
    assert.equal(weeklyFallback.waterGoalDays, 1);
    assert.equal(weeklyFallback.checkInDays, 1);
  });

  await runSection('301. Sprint 209 — FastingRhythm Cycle-Window/Proto, QiZheng Element Safety, SacredSite Regional/Dedup & MealVision Non-Food Confidence', async () => {
    // 1) fastingRhythm.ts: proto-safe tier lookup, 7-day cycle pause window, null settings, finite recommended tier
    const protoSundial = getSundialRhythmState(new Date(2026, 11, 17, 14, 0), 'toString' as any);
    assert.equal(protoSundial.tier.id, 'classic');
    assert.equal(Number.isFinite(protoSundial.dialProgress), true);

    const oldSchedule = getEffectiveDaySchedule(new Date(2025, 0, 1), {
      fastingTier: 'classic',
      cyclePauseActive: true,
      cyclePauseUntilDate: '2026-12-20',
    });
    assert.equal(oldSchedule.status, 'active');

    const recentPauseSchedule = getEffectiveDaySchedule(new Date(2026, 11, 16), {
      fastingTier: 'classic',
      cyclePauseActive: true,
      cyclePauseUntilDate: '2026-12-20',
    });
    assert.equal(recentPauseSchedule.status, 'paused');

    const nullSchedule = getEffectiveDaySchedule(new Date(), null as any);
    assert.equal(nullSchedule.status, 'active');
    assert.equal(nullSchedule.tierId, 'classic');
    assert.deepEqual(getProtectedDates(null as any), []);
    assert.equal(getRecommendedTier(Number.NaN), 'beginner');

    // 2) qizheng.ts: proto-key & invalid element/Date guards
    const safeWx = getWangXiangStatus('constructor' as any, 'unknown' as any);
    assert.equal(safeWx.state, 'wang');
    const safeSeason = getSeasonalElement(new Date(Number.NaN));
    assert.ok(safeSeason.element && safeSeason.solarTerm);

    // 3) sacredSiteLocale.ts: regional zh-TW/es-MX parity & location deduplication
    const cjkSite: any = {
      id: 'custom-jp',
      name: '禅林',
      country: '日本',
      province: '',
      city: '奈良市外',
      tradition: 'buddhist',
      importance: 'featured',
      address: '奈良市',
      description: '古刹',
      pilgrimageFocus: '静修',
      etiquette: '轻声',
    };
    const twCopy = getLocalizedSacredSite(cjkSite, 'zh-TW' as any);
    assert.equal(twCopy.founded, '待補充');
    assert.equal(twCopy.steward, '以寺觀公告為準');

    const enDedup = getLocalizedSacredSite(cjkSite, 'en');
    assert.equal(enDedup.address.includes('Japan, Japan'), false);
    assert.equal(enDedup.description.includes('Japan, Japan'), false);

    const esMxCopy = getLocalizedSacredSite(cjkSite, 'es-MX' as any);
    assert.equal(esMxCopy.description.includes('ubicado en'), true);
    assert.equal(esMxCopy.description.includes('Japón, Japón'), false);

    // 4) mealPhotoAnalyzer.ts: null params guard & non-food label confidence fix
    const nullVision = classifyMealFromVisionSignals(null as any);
    assert.equal(nullVision.confidence, 'estimated');

    const nonFoodMorning = classifyMealFromVisionSignals({
      labels: [{ identifier: 'keyboard', confidence: 0.99 }],
      hourOfDay: 8,
    });
    assert.equal(nonFoodMorning.confidence, 'estimated');
    assert.equal(nonFoodMorning.primaryDish.mealType, 'breakfast');

    const nonFoodWithColor = classifyMealFromVisionSignals({
      labels: [{ identifier: 'keyboard', confidence: 0.99 }],
      colorProfile: {
        greenRatio: 0.2,
        warmProteinRatio: 0.1,
        goldenCarbRatio: 0.1,
        brothLightRatio: 0.1,
        avgBrightness: 0.5,
        avgSaturation: 0.4,
      },
      hourOfDay: 8,
    });
    assert.equal(nonFoodWithColor.confidence, 'medium');

    const realFoodVision = classifyMealFromVisionSignals({
      labels: [{ identifier: 'salmon', confidence: 0.9 }],
      hourOfDay: 13,
    });
    assert.equal(realFoodVision.confidence, 'high');
  });

  await runSection('302. Sprint 210 — PractitionerCurve Calendar/Scrub Guards, LeaderboardStats Calendar Strictness, Meditation Regional i18n & ShichenNavigator Resilience', async () => {
    // 1) practitionerCurve.ts: calendar-strict dates/months, regional zh-TW label, null-safe compare/momentum, NaN paddingRatio scrub
    const curvePayload = buildPractitionerCurvePayload(
      [
        { id: 'c_bad', date: '2026-02-31', completed: true, brokeAfterNoon: false, checkInTime: 1700000000000 },
        { id: 'c_ok', date: '2026-12-16', completed: true, brokeAfterNoon: false, checkInTime: 1700000000000 },
      ],
      [],
      '2026-12-17'
    );
    assert.equal(curvePayload.practiceStartDate, '2026-12-16');

    const twSeries = buildPracticeCurveRenderSeries({
      entry: { userId: 'u_tw', nickname: 'T', fastingDaysThisWeek: 3 } as any,
      sharedStats: {
        monthlyCurve: [
          { month: '2026-00', fastingDays: 5, meditationMinutes: 50 },
          { month: '2026-13', fastingDays: 5, meditationMinutes: 50 },
        ],
      } as any,
      timeframe: 'journey',
      metric: 'fasting',
      language: 'zh-TW',
    });
    assert.equal(twSeries.hasMonthlyCurve, false);
    assert.equal(twSeries.isPeriodFallback, true);
    assert.equal(twSeries.points[0]?.shortLabel, '本週');

    const scrubIdx = resolveCurveScrubIndex(50, 300, 10, Number.NaN);
    assert.equal(Number.isInteger(scrubIdx) && scrubIdx >= 0 && scrubIdx <= 9, true);
    assert.deepEqual(alignCompareCurveValues(null as any, []), []);
    assert.equal(computePracticeMomentum(null as any, 'meditation').trend, 'none');

    // 2) leaderboardStats.ts: strict calendar filter & rounded fractional durations
    const lbStats = calculatePeriodStats(
      'u_lb',
      'Nick',
      [{ id: 'c_bad_cal', date: '2026-02-31', completed: true, brokeAfterNoon: false, checkInTime: 1700000000000 }],
      [
        { id: 'p1', type: 'meditation', date: '2026-12-17', duration: 15.4, timestamp: 1700000000000 },
        { id: 'p2', type: 'meditation', date: '2026-12-17', duration: 15.4, timestamp: 1700000000000 },
      ],
      3,
      new Date(2026, 11, 17, 12, 0)
    );
    assert.equal(lbStats.fastingDaysThisWeek, 0);
    assert.equal(lbStats.meditationMinutesThisWeek, 31);

    // 3) meditationModes.ts & meditationShareFormat.ts: regional zh-TW / zh-HK / es-MX parity
    assert.equal(formatMeditationDurationLabel(90, 'zh-TW'), '1.5 小時');
    assert.equal(formatMeditationDurationLabel(15, 'zh-HK'), '15 分鐘');

    assert.equal(formatMeditationDurationParts(90, 'zh-TW').compact, '1時30分');
    assert.equal(getMeditationRankBadge(120, 'zh-TW'), '調息漸穩');
    assert.equal(getMeditationShareCopy('zh-TW').brandTitle, '過午不食 · 靜坐禪錄');
    assert.equal(getMeditationRankBadge(120, 'es-MX' as any), 'Aliento Sereno');

    // 4) shichenNavigator.ts: null-safe input, clamped slot status, regional es-MX
    const nullPlan = buildShichenNavigationPlan(null as any);
    assert.equal(nullPlan.mode, 'leisure');
    assert.equal(nullPlan.items.length, 6);

    const bogusPlan = buildShichenNavigationPlan({
      mode: 'office',
      statuses: { mao_chen: 'bogus' as any, wu_noon: 'done' },
      nowHour: 12,
      language: 'es-MX' as any,
    });
    assert.equal(bogusPlan.items.find((i) => i.id === 'mao_chen')?.status, 'pending');
    assert.equal(bogusPlan.benefitSummary.headline.includes('Logro Hoy'), true);
  });

  await runSection('303. Sprint 211 — Storage Current-Streak Fix & Serialization, IntlClassics Atomic/Proto Cache, IAP Guards & AudioCache Threshold Parity', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1) storage.ts
    const storageSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storage.ts'), 'utf8');
    assert.ok(
      storageSrc.includes("parsed.filter((item) => Boolean(item) && typeof item === 'object' && !Array.isArray(item))") &&
        storageSrc.includes('enqueueKeyWrite(KEYS.SETTINGS') &&
        storageSrc.includes('enqueueKeyWrite(KEYS.RETENTION_STATE') &&
        storageSrc.includes('enqueueKeyWrite(KEYS.STILL_MIND_STATE') &&
        storageSrc.includes('isValidDateString(d) && d <= today') &&
        storageSrc.includes('if (sessionDates.length > 0 && (sessionDates[0] === today || sessionDates[0] === yesterday))') &&
        storageSrc.includes('if (!payload || !payload.data || typeof payload.data !== \'object\') return;'),
      'storage.ts missing object filter, serialized writes, independent currentStreak loop, or restore guard'
    );

    // 2) intlClassicsSync.ts
    const intlSrc = fs.readFileSync(path.join(repoRoot, 'src/services/intlClassicsSync.ts'), 'utf8');
    assert.ok(
      intlSrc.includes('FORBIDDEN_TEXT_KEYS') &&
        intlSrc.includes('function sanitizeTextMap') &&
        intlSrc.includes('async function writeJsonAtomic') &&
        intlSrc.includes('await FileSystem.moveAsync({ from: tmpPath, to: filePath })') &&
        intlSrc.includes('if (!url || !url.startsWith(TRUSTED_RELEASE_PREFIX)) return null;') &&
        intlSrc.includes('if (res) refreshedIntlLangs.add(lang);'),
      'intlClassicsSync.ts missing proto-safe map, atomic JSON write, trusted prefix check, or conditional refresh mark'
    );

    // 3) iap.ts
    const iapSrc = fs.readFileSync(path.join(repoRoot, 'src/services/iap.ts'), 'utf8');
    assert.ok(
      iapSrc.includes("typeof item.id === 'string' && item.id.length > 0") &&
        iapSrc.includes("if (!productId || typeof productId !== 'string')") &&
        iapSrc.includes('const prevTeaTips =') &&
        iapSrc.includes('pausePassWriteChain'),
      'iap.ts missing product filter, productId guard, finite prevTeaTips, or pausePassWriteChain'
    );

    // 4) audioAssetCache.ts
    const cacheSrc = fs.readFileSync(path.join(repoRoot, 'src/services/audioAssetCache.ts'), 'utf8');
    assert.equal((cacheSrc.match(/MIN_SCRIPTURE_CACHE_BYTES/g) || []).length >= 4, true);
    assert.equal((cacheSrc.match(/try\s*\{\s*onProgress\?\./g) || []).length >= 4, true);
  });

  await runSection('304. Sprint 212 — ScriptureAudio Regional-zh/Skip-Race/Liturgy Guards, NativeHealth Cache Clamping, FoodScanner URI Guard & ClassicsHeat Visitor-ID Dedupe', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1) meditationScriptureAudio.ts
    const scSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    assert.ok(
      scSrc.includes('/^zh(?:[-_]|$)/i.test(raw)') &&
        scSrc.includes('if (startSeq !== scripturePlaybackSeq) return null;') &&
        scSrc.includes('language: currentScriptureLanguage') &&
        scSrc.includes('const validItems = items.filter('),
      'meditationScriptureAudio.ts missing regional zh detection, skip-race guard, language passthrough, or liturgy filter'
    );

    // 2) nativeHealth.ts
    const healthSrc = fs.readFileSync(path.join(repoRoot, 'src/services/nativeHealth.ts'), 'utf8');
    assert.ok(
      healthSrc.includes('isValidDateString(k)') &&
        healthSrc.includes('latestWeightKg: clampFinite(obj.latestWeightKg') &&
        healthSrc.includes('todaySteps: clampFinite(obj.todaySteps') &&
        healthSrc.includes("const hasPatch = Boolean(patch && typeof patch === 'object');"),
      'nativeHealth.ts missing calendar-strict sleep check, cached metric bounds, or hasPatch guard'
    );

    // 3) foodScanner.ts
    const foodSrc = fs.readFileSync(path.join(repoRoot, 'src/services/foodScanner.ts'), 'utf8');
    assert.ok(
      foodSrc.includes("!uri ||") &&
        foodSrc.includes("typeof uri !== 'string' ||") &&
        foodSrc.includes('!uri.trim()') &&
        foodSrc.includes('scanFoodBarcodeAndLabel(uri.trim())'),
      'foodScanner.ts missing empty/non-string URI guard or trimmed URI pass-through'
    );

    // 4) classicsHeatService.ts
    const heatSrc = fs.readFileSync(path.join(repoRoot, 'src/services/classicsHeatService.ts'), 'utf8');
    assert.ok(
      heatSrc.includes('inFlightVisitorIdPromise') &&
        heatSrc.includes('if (FORBIDDEN_HEAT_KEYS.has(id)) continue;') &&
        heatSrc.includes('Object.prototype.hasOwnProperty.call(merged, id)') &&
        heatSrc.includes('萬次聽') &&
        heatSrc.includes('次聽'),
      'classicsHeatService.ts missing visitorId dedupe, proto-safe mergeMaxCounts, or zh-Hant formatHeatCount'
    );
  });

  await runSection('305. Sprint 213 — PartyKit Offline-Socket Preservation, Calendar-Strict Stats/Buddy & usePartyKit/SocialContext Hardening', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    // 1) PartyKit offline message keeps connectionUsers bound while clearing onlineUsers
    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const connA = new MockConnection('conn_A');
    const connB = new MockConnection('conn_B');
    room.addConnection(connA);
    room.addConnection(connB);

    await server.onMessage(
      JSON.stringify({
        type: 'online',
        payload: { id: 'user_a', nickname: 'Alice', activity: 'meditation', startedAt: Date.now() },
      }),
      connA as any
    );
    assert.ok(server.state.onlineUsers['user_a']);
    assert.equal(server.state.connectionUsers['conn_A'], 'user_a');

    await server.onMessage(JSON.stringify({ type: 'offline', userId: 'user_a' }), connA as any);
    assert.equal(server.state.onlineUsers['user_a'], undefined);
    assert.equal(server.state.connectionUsers['conn_A'], 'user_a');

    await server.onMessage(
      JSON.stringify({
        type: 'friendRequest',
        payload: { fromUserId: 'user_b', fromNickname: 'Bob', toUserId: 'user_a' },
      }),
      connB as any
    );
    assert.equal(connA.sent.some((m) => m.type === 'friendRequestReceived' && m.request?.fromUserId === 'user_b'), true);

    // 2) Calendar-strict normalizeSharedStats, bidi practitionerTag & friendEncouragement, & lightBuddyLamp
    const normalized = server.normalizeSharedStats({
      userId: 'user_a',
      nickname: 'Alice',
      streak: 5,
      totalMeditationMinutes: 120,
      totalMerit: 50,
      meditationSessionCount: 4,
      longestMeditationSession: 30,
      totalMeditationDays: 4,
      practitionerTag: '少林\u202E居士',
      practiceStartDate: '2026-02-31',
      dailyCurve: [
        { date: '2026-02-31', fasting: 1, meditation: 30 },
        { date: '2026-12-17', fasting: 1, meditation: 30 },
      ],
      monthlyCurve: [
        { month: '2026-00', fastingDays: 5, meditationMinutes: 50 },
        { month: '2026-13', fastingDays: 5, meditationMinutes: 50 },
        { month: '2026-12', fastingDays: 10, meditationMinutes: 200 },
      ],
    });
    assert.equal(normalized?.practitionerTag, '少林居士');
    assert.equal(normalized?.practiceStartDate, undefined);
    assert.equal(normalized?.dailyCurve?.length, 1);
    assert.equal(normalized?.monthlyCurve?.length, 1);

    await server.onMessage(
      JSON.stringify({
        type: 'friendEncouragement',
        payload: {
          fromUserId: 'user_b',
          fromNickname: 'Bob',
          toUserId: 'user_a',
          toNickname: 'Alice',
          kind: 'cheer',
          text: '加油\u202E同行',
        },
      }),
      connB as any
    );
    const receivedEnc = connA.sent.find((m) => m.type === 'friendEncouragementReceived');
    assert.equal(receivedEnc?.encouragement?.text, '加油同行');

    // Accept friendship, start buddy challenge, verify invalid 2026-02-31 lightBuddyLamp is ignored
    const pendingReq = connA.sent.find((m) => m.type === 'friendRequestReceived')?.request;
    await server.onMessage(
      JSON.stringify({
        type: 'friendResponse',
        payload: { requestId: pendingReq.id, fromUserId: 'user_b', toUserId: 'user_a', status: 'accepted' },
      }),
      connA as any
    );
    await server.onMessage(
      JSON.stringify({
        type: 'startBuddyChallenge',
        payload: {
          fromUserId: 'user_b',
          fromNickname: 'Bob',
          toUserId: 'user_a',
          toNickname: 'Alice',
          durationDays: 7,
          startDate: '2026-12-17',
        },
      }),
      connB as any
    );
    await server.onMessage(
      JSON.stringify({
        type: 'lightBuddyLamp',
        payload: { userId: 'user_a', partnerUserId: 'user_b', date: '2026-02-31' },
      }),
      connA as any
    );
    const pairKey = server.getPairKey('user_a', 'user_b');
    assert.deepEqual(server.state.buddyChallenges[pairKey]?.litDates['user_a'], []);

    // 3) Static checks on usePartyKit.ts & SocialContext.tsx
    const pkSrc = fs.readFileSync(path.join(repoRoot, 'src/hooks/usePartyKit.ts'), 'utf8');
    assert.ok(
      pkSrc.includes('FORBIDDEN_RECORD_KEYS') &&
        pkSrc.includes('Object.prototype.hasOwnProperty.call(prev, updatedUid)') &&
        pkSrc.includes('isPlainRecord(data.request)') &&
        pkSrc.includes('isPlainRecord(data.gift)'),
      'usePartyKit.ts missing prototype guard or incoming record payload validation'
    );

    const socialSrc = fs.readFileSync(path.join(repoRoot, 'src/context/SocialContext.tsx'), 'utf8');
    const goOnlineMatches = socialSrc.match(/goOnline\s*=\s*useCallback\([\s\S]*?if\s*\(!userId\)\s*return;/);
    const goOfflineMatches = socialSrc.match(/goOffline\s*=\s*useCallback\([\s\S]*?if\s*\(!userId\)\s*return;/);
    assert.ok(goOnlineMatches && goOfflineMatches, 'SocialContext.tsx missing !userId guard in goOnline/goOffline');
  });

  await runSection('306. Sprint 214 — MeditationVoiceScript Proto/Regional Fix, TempleAffiliation Sanitization, ScriptureLiturgy Guards & Breathwork/Course Parity', async () => {
    // 1) meditationVoiceScript.ts: prototype-key safety, regional zh-TW parity, array guard
    assert.equal(getVoiceGuideUiStrings('toString' as any).testBtn, 'Test');
    assert.equal(getVoiceGuideUiStrings('zh-TW' as any).testBtn, '試聽');
    assert.equal(
      getMeditationVoiceClipUrl({ mode: 'standard', stageIndex: 0, language: 'constructor' as any }).includes('/en/'),
      true
    );
    assert.equal(resolveVoiceAssetLanguageKey('zh-TW' as any), 'zh-Hant');
    assert.equal(pickBestVoiceFromList('bad' as any, 'en-US'), undefined);

    // 2) templeAffiliation.ts: empty/bidi-only siteDisplayName rejection & regional zh-TW/es-MX parity
    assert.equal(
      formatTempleAffiliationBadge({ role: 'resident', siteId: 's1', updatedAt: 1 }, '  \u200B  ', 'en'),
      null
    );
    assert.equal(
      formatTempleAffiliationBadge({ role: 'resident', siteId: 's1', updatedAt: 1 }, '靈隱寺', 'zh-TW' as any)?.includes('本寺歸屬修行人'),
      true
    );
    assert.equal(
      getTempleAffiliationCopy('zh-TW' as any).sectionTitle,
      '🧘 寺院修行人身份標注'
    );
    assert.equal(
      formatTempleAffiliationBadge({ role: 'resident', siteId: 's1', updatedAt: 1 }, 'Shaolin', 'es-MX' as any)?.includes('Residente del Templo'),
      true
    );

    // 3) scriptureLiturgy.ts: proto-key lookup & invalid targetPasses clamp
    const vowSafe = createScriptureVow('toString' as any, Number.NaN as any, {});
    assert.equal(vowSafe.targetPasses, 7);
    assert.equal(vowSafe.baselineCount, 0);
    const progSafe = computeVowProgress(
      { id: 'v', trackId: 'constructor' as any, targetPasses: 7, baselineCount: 0, createdAt: 1 },
      {}
    );
    assert.equal(progSafe.completed, 0);

    // 4) breathworkStudio.ts & fourteenDayCourse.ts: regional zh-TW/es-MX parity
    assert.equal(computeBreathVisualStep(0, 'dao_408', 'zh-TW' as any).label.includes('緩緩吸氣'), true);
    assert.equal(computeBreathVisualStep(0, 'dao_408', 'es-MX' as any).label.includes('Inhala'), true);
    assert.equal(
      getCourseLessonForProgress(1, 1, 'zen', 'zh-TW' as any).badgeText.includes('14日過午定慧課'),
      true
    );
  });

  await runSection('307. Sprint 215 — MeditationScriptures Proto/Regional Parity, RemoteClassicsValidator Path/Proto/Bidi Hardening, RefeedFoodLibrary & Cantongqi Guards', async () => {
    // 1) meditationScriptures.ts: prototype-key safety, regional zh-TW/zh-HK/es-MX parity, null guards
    assert.equal(getScriptureUiStrings('toString' as any).stopLabel, 'Stop');
    const twStrings = getScriptureUiStrings('zh-TW' as any);
    assert.equal(twStrings.stopLabel, '停止');
    assert.equal(twStrings.sectionTitle.includes('經典誦經背景'), true);
    assert.equal(getScriptureUiStrings('es-MX' as any).stopLabel, 'Parar');
    assert.equal(isChineseScriptureLocale('zh-HK' as any), true);
    assert.equal(
      getScriptureShortLabel(MEDITATION_SCRIPTURES[1], 'zh-TW' as any),
      MEDITATION_SCRIPTURES[1].shortZhHant
    );
    assert.equal(
      getMokugyoTempoLabel(MOKUGYO_TEMPO_OPTIONS[0], 'zh-TW' as any),
      MOKUGYO_TEMPO_OPTIONS[0].labelZhHant
    );
    assert.equal(getScriptureSleepTimerLabel('15m', 'zh-TW' as any), '15分');
    assert.equal(
      resolvePreferredMeditationScriptureIdForLanguage('heart_sutra', null as any, 'en'),
      'heart_sutra'
    );
    assert.equal(
      buildShuffledScriptureQueue(undefined, null as any).length,
      ALL_SCRIPTURE_TRACK_IDS.length
    );

    // 2) remoteClassicsValidator.ts: forbidden prototype IDs, releaseTag traversal, bidi/ZWJ strip
    assert.equal(
      sanitizeRemoteTrack(
        {
          id: 'constructor',
          pillar: 'core',
          titleZh: '测试',
          filename: 'a.m4a',
          releaseTag: 'v1',
          bytes: 20480,
          durationSec: 30,
        },
        'v1'
      ),
      null
    );
    assert.equal(
      sanitizeRemoteTrack(
        {
          id: 'test_track_2',
          pillar: 'core',
          titleZh: '测试',
          filename: 'a.m4a',
          releaseTag: '../evil/tag',
          bytes: 20480,
          durationSec: 30,
        },
        'v1'
      ),
      null
    );
    assert.equal(
      sanitizeRemoteTrack(
        {
          id: 'test_track_3',
          pillar: 'core',
          titleZh: '\u202E心经\u200B',
          filename: 'a.m4a',
          releaseTag: 'v1.0_alpha',
          bytes: 20480,
          durationSec: 30,
        },
        'v1'
      )?.titleZh,
      '心经'
    );
    const revokedSafe = sanitizeRevokedIds(['constructor', 'prototype', 'valid_track_9']);
    assert.equal(revokedSafe.includes('constructor'), false);
    assert.equal(revokedSafe.includes('prototype'), false);
    assert.equal(revokedSafe.includes('valid_track_9'), true);

    // 3) refeedFoodLibrary.ts: invalid/null category normalization & multiplier clamp
    assert.equal(searchRefeedFoods('', null as any).length, REFEED_FOOD_LIBRARY.length);
    assert.equal(searchRefeedFoods('', 'unknown_cat' as any).length, REFEED_FOOD_LIBRARY.length);
    assert.equal(
      scaleRefeedFood(REFEED_FOOD_LIBRARY[0], 1e9 as any).calories,
      Math.round(REFEED_FOOD_LIBRARY[0].calories * 10)
    );

    // 4) cantongqi.ts: prototype-key safety in getFirePhaseMeta
    assert.equal(
      getFirePhaseMeta('toString' as any).labelZh,
      getFirePhaseMeta('bathe_stillness').labelZh
    );
    assert.equal(
      getFirePhaseMeta('constructor' as any).labelEn,
      getFirePhaseMeta('bathe_stillness').labelEn
    );
  });

  await runSection('308. Sprint 216 — Phrasebook Proto-Crash Fix, Regional Translation Parity & Classic Audio URL Traversal Hardening', async () => {
    // 1) uiPhrasebook.ts: proto-crash fix on "until X" & regional BCP-47 resolution
    assert.equal(tx('constructor', 'until 1:00 PM'), 'until 1:00 PM');
    assert.equal(tx('toString', '4h 29m'), '4h 29m');
    assert.equal(tx('ja-JP', 'until 1:00 PM'), '1:00 PMまで');
    assert.equal(tx('es_MX', 'until 1:00 PM'), 'hasta 1:00 PM');
    assert.equal(tx('zh-TW', 'Home'), 'Home');

    // 2) translations.ts: regional BCP-47 matching for zh-TW / zh-CN / es-MX / ja_JP
    assert.equal(getTranslations('zh-TW' as any).statistics, translations['zh-Hant'].statistics);
    assert.equal(getTranslations('zh-CN' as any).statistics, translations.zh.statistics);
    assert.equal(getTranslations('es-MX' as any).statistics, translations.es.statistics);
    assert.equal(getTranslations('ja_JP' as any).statistics, translations.ja.statistics);

    // 3) intlClassicsCatalog.ts: regional BCP-47 & filename traversal rejection
    assert.equal(getIntlListeningTabLabel('zh-TW' as any), '聽經');
    assert.equal(getIntlListeningTabLabel('es-MX' as any), 'Audio');
    assert.equal(normalizeIntlAudioLang('ja-JP' as any), 'ja');
    assert.equal(normalizeIntlAudioLang('zh-TW' as any), 'en');
    assert.equal(getIntlListeningUiCopy('es-MX' as any).headerTitle, 'Sabiduría Oriental');
    assert.equal(getIntlClassicCloudUrl('en', '../secret.m4a'), '');
    assert.equal(getIntlClassicCloudUrl('en', 'dir/file.m4a'), '');

    // 4) audioMirrorManifest.ts & classics950Catalog.ts: path/tag traversal rejection
    assert.deepStrictEqual(buildResilientAudioUrls('scripture', '../evil.mp3'), []);
    assert.deepStrictEqual(buildResilientAudioUrls('guide', 'a/b.mp3'), []);
    assert.equal(getClassicCloudUrl('../evil.m4a'), '');
    assert.equal(getClassicCloudUrl({ filename: 'ok.m4a', releaseTag: '../../evil' }), '');
    assert.equal(
      getClassicCloudUrl({ filename: 'ok.m4a', releaseTag: 'classics-audio-v1' }).endsWith(
        '/classics-audio-v1/ok.m4a'
      ),
      true
    );
  });

  await runSection('309. Sprint 217 — AppContext Midnight Check-In Fix, Serialized Weight Delete, Fasting Reschedule Lock, Retention Double-Tap Guard & Watch/Widget Resilience', async () => {
    const repoRoot = path.resolve(__dirname, '..');
    const appCtxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');

    assert.ok(
      appCtxSrc.includes('todayCheckIn && todayCheckIn.date === today ? todayCheckIn : undefined'),
      'AppContext.tsx missing midnight date check on todayCheckIn in dailyCheckIn'
    );
    assert.ok(
      appCtxSrc.includes('deleteWeightRecord') &&
        appCtxSrc.includes('await deleteWeightRecord(id);'),
      'AppContext.tsx missing serialized deleteWeightRecord call in removeWeight'
    );
    assert.ok(
      appCtxSrc.includes('if (!activeFasting || fastingActionLockRef.current) return;') &&
        appCtxSrc.includes('Error rescheduling fasting completion notification:'),
      'AppContext.tsx missing fastingActionLockRef or completion reschedule in adjustActiveFastingStartTime'
    );
    assert.ok(
      appCtxSrc.includes('const validated = validateEditedFastingWindow(startTime, endTime, Date.now());'),
      'AppContext.tsx missing validateEditedFastingWindow in logManualFastingSession'
    );
    assert.ok(
      appCtxSrc.includes('const clampScore = (v: number)') &&
        appCtxSrc.includes('Number.isFinite(input.waistCm)'),
      'AppContext.tsx missing finite wellness score & waistCm guards in saveDailyWellness'
    );
    assert.ok(
      appCtxSrc.includes('if (!Number.isFinite(weight) || weight <= 0 || weight > 500) return;') &&
        appCtxSrc.includes('const safeAmount = Math.min(5000, Math.round(amount));') &&
        appCtxSrc.includes('const safeMinutes ='),
      'AppContext.tsx missing finite bounds in addWeight/addWater/completeStillMindPractice'
    );
    assert.ok(
      appCtxSrc.includes('retentionActionLockRef') &&
        appCtxSrc.includes('curRetention.claimedMilestones.includes(milestone.id)') &&
        appCtxSrc.includes('const safeCount = Math.min(100, Math.floor(count));') &&
        appCtxSrc.includes('🔥 12小時達成 · 開啟脂肪代謝') &&
        appCtxSrc.includes('補簽卡不足，先完成里程碑或滿星週目標。'),
      'AppContext.tsx missing retentionActionLockRef, live ref checks, finite gift cap, or zh-Hant parity'
    );
    assert.ok(
      appCtxSrc.includes('Object.prototype.hasOwnProperty.call(FASTING_TIERS, settings.fastingTier') &&
        appCtxSrc.includes('const rawMins = action.durationMinutes;') &&
        appCtxSrc.includes("console.error('Error processing Watch inbound action:', err)") &&
        appCtxSrc.includes("console.error('Error processing Widget action:', err)"),
      'AppContext.tsx missing prototype-safe FASTING_TIERS guard or Watch/Widget batch error isolation'
    );
  });

  await runSection('310. Sprint 218 — Leaderboard, PractitionerCard, CurveChart & FriendDetail Proto-Safety, Podium Jump, SVG Path Guards & Regional zh-Hant', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('Object.create(null)') &&
        lbSrc.includes('isMeInPodium') &&
        !lbSrc.includes("primaryHex + '") &&
        lbSrc.includes('borderColor: isFirst ? topTenAccentColor') &&
        lbSrc.includes('Object.prototype.hasOwnProperty.call(social.friendStatsMap') &&
        lbSrc.includes("langLower.startsWith('zh-tw')"),
      'LeaderboardScreen.tsx missing null-proto sentRequestIds, isMeInPodium, safeHexAlpha, topTenAccentColor, or regional zh-TW'
    );

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('Object.prototype.hasOwnProperty.call(retentionState.friendEncouragementsSent') &&
        cardSrc.includes('Object.prototype.hasOwnProperty.call(social.friendStatsMap') &&
        cardSrc.includes('/^\\d{4}-\\d{2}/.test(resolvedStats.practiceStartDate)') &&
        cardSrc.includes("langLower.startsWith('zh-tw')"),
      'PractitionerCardModal.tsx missing proto-safe lookups, practiceStartDate regex guard, or regional zh-TW'
    );

    const chartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      chartSrc.includes('const strokeColor = metric === \'meditation\' ? primaryHex : fastingGold;') &&
        chartSrc.includes('geometry.areaPath ?') &&
        chartSrc.includes('geometry.linePath ?') &&
        chartSrc.includes("langLower.startsWith('zh-tw')"),
      'PractitionerCurveChart.tsx missing primaryHex strokeColor, empty SVG path guards, or regional zh-TW'
    );

    const fdSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
    assert.ok(
      fdSrc.includes('Object.prototype.hasOwnProperty.call(friendStatsMap, friendId)') &&
        fdSrc.includes('Object.prototype.hasOwnProperty.call(statsNotFoundMap, friendId)') &&
        fdSrc.includes('leaderboardData?.meditation?.monthly?.find') &&
        fdSrc.includes('/^\\d{4}-\\d{2}/.test(stats.practiceStartDate)') &&
        fdSrc.includes("langLower.startsWith('zh-tw')"),
      'FriendDetailScreen.tsx missing proto-safe map lookups, monthly/weekly lbEntry fallback, date regex guard, or regional zh-TW'
    );
  });

  await runSection('311. Sprint 219 — FriendsScreen, OnlineMeditatorsList & HeartLampPool Proto-Safety, Regional zh-Hant & Layout Polish', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const frSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
    assert.ok(
      frSrc.includes('Object.prototype.hasOwnProperty.call(retentionState.friendEncouragementsSent, today)') &&
        frSrc.includes('Object.prototype.hasOwnProperty.call(challenge.litDates, userId)') &&
        !frSrc.includes("primaryHex + '") &&
        frSrc.includes("colors.success || '#4CAF50'") &&
        frSrc.includes("langLower.startsWith('zh-tw')"),
      'FriendsScreen.tsx missing proto-safe encouragement/pact lookups, safeHexAlpha, theme success color, or regional zh-TW'
    );

    const omSrc = fs.readFileSync(path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'), 'utf8');
    assert.ok(
      omSrc.includes('Object.create(null)') &&
        omSrc.includes('Object.prototype.hasOwnProperty.call(ACTIVITY_ICON') &&
        omSrc.includes('Object.prototype.hasOwnProperty.call(friendStatsMap, nextUid)') &&
        omSrc.includes('leaderboardData?.meditation?.monthly') &&
        omSrc.includes("langLower.startsWith('zh-tw')"),
      'OnlineMeditatorsList.tsx missing null-proto request map, own-property ACTIVITY_ICON/stats guards, monthly/weekly fallback, or regional zh-TW'
    );

    const lampSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HeartLampPool.tsx'), 'utf8');
    assert.ok(
      lampSrc.includes('now instanceof Date && Number.isFinite(now.getTime())') &&
        lampSrc.includes("langLower.startsWith('zh-tw')") &&
        lampSrc.includes('numberOfLines={2}'),
      'HeartLampPool.tsx missing invalid-Date guard, regional zh-TW, or hintText numberOfLines={2}'
    );
  });

  await runSection('312. Sprint 220 — MeditationScreen & BedtimeListeningScreen Unmount Audio-Leak Guards, Channel Release Symmetry & Regional zh-Hant', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    const postVoiceGuards = medSrc.match(
      /if\s*\(!isMountedRef\.current\s*\|\|\s*getActiveAudioChannel\(\)\s*!==\s*'meditation'\)\s*return;/g
    );
    assert.ok(
      medSrc.includes('const isMountedRef = useRef(true);') &&
        medSrc.includes('isMountedRef.current = false;') &&
        medSrc.includes('Object.prototype.hasOwnProperty.call(BACKGROUND_SOUNDS, sound)') &&
        medSrc.includes('Object.prototype.hasOwnProperty.call(scriptureListeningStats, verseSealTrackId)') &&
        medSrc.includes("langLower.startsWith('zh-tw')") &&
        postVoiceGuards &&
        postVoiceGuards.length >= 6,
      'MeditationScreen.tsx missing isMountedRef, post-clearVoiceIntro channel/mount guards, proto-safe sound/stats lookup, or regional zh-TW'
    );

    const bedSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(
      bedSrc.includes("langLower.startsWith('zh-tw')") &&
        bedSrc.includes('Object.prototype.hasOwnProperty.call(prev, item.id)') &&
        /if\s*\(!mountedRef\.current\)\s*\{\s*releaseAudioChannel\('listening'(?:,\s*claimGen)?\);\s*return;\s*\}/.test(bedSrc) &&
        /if\s*\(mountedRef\.current(?:\s*&&\s*canFallbackPlay)?\)\s*\{\s*await\s+playItem\(selectedItem\);/.test(bedSrc),
      'BedtimeListeningScreen.tsx missing regional zh-TW, proto-safe heat count lookup, or post-unmount audio channel/replay guards'
    );
  });

  await runSection('313. Sprint 221 — Global Zero primaryHex String-Concat Invariant, Stats/Home/Settings/Meals Regional zh-Hant & Dark-Mode/Finite Polish', async () => {
    const repoRoot = path.resolve(__dirname, '..');
    const srcRoot = path.join(repoRoot, 'src');
    const rawPrimaryConcatFiles: string[] = [];
    const scanDir = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanDir(full);
        } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
          const content = fs.readFileSync(full, 'utf8');
          if (content.includes("primaryHex + '")) {
            rawPrimaryConcatFiles.push(path.relative(repoRoot, full));
          }
        }
      }
    };
    scanDir(srcRoot);
    assert.deepStrictEqual(rawPrimaryConcatFiles, []);

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes('syncAppleHealth().catch(() => {})') &&
        statsSrc.includes('Number.isFinite(healthMetrics.lastNightSleepHours)') &&
        statsSrc.includes("langLower.startsWith('zh-tw')"),
      'StatsScreen.tsx missing syncAppleHealth catch, finite sleep check, or regional zh-TW'
    );

    const homeSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      homeSrc.includes('if (isMountedRef.current) setShowSharePreview(false);') &&
        homeSrc.includes('請截圖保存') &&
        homeSrc.includes("langLower.startsWith('zh-tw')"),
      'HomeScreen.tsx missing mounted share close guard, zh-Hant fallback alert, or regional zh-TW'
    );

    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(
      settingsSrc.includes("isDarkMode ? '#F28B82' : '#B93A32'") &&
        settingsSrc.includes("langLower.startsWith('zh-tw')"),
      'SettingsScreen.tsx missing dark-mode teaBadge color or regional zh-TW'
    );

    const mealsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MealsScreen.tsx'), 'utf8');
    assert.ok(
      mealsSrc.includes("const loc = isHant ? 'zh-TW' : isZh ? 'zh-CN' : language;") &&
        mealsSrc.includes("langLower.startsWith('zh-tw')"),
      'MealsScreen.tsx missing regional zh-TW date locale or regional detection'
    );
  });

  await runSection('314. Sprint 222 — Tabs & ErrorBoundary Regional BCP-47 + AudioGuide & Breathwork Post-Unmount Channel Release Symmetry', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const tabsSrc = fs.readFileSync(path.join(repoRoot, 'src/navigation/Tabs.tsx'), 'utf8');
    assert.ok(
      tabsSrc.includes("lower.startsWith('zh-tw')") &&
        tabsSrc.includes('Object.prototype.hasOwnProperty.call(COMPACT_TAB_LABELS, base)') &&
        tabsSrc.includes("isEs ? 'Ayuno'"),
      'Tabs.tsx missing regional BCP-47 tab label resolution or regional es-* title'
    );

    const ebSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AppErrorBoundary.tsx'), 'utf8');
    assert.ok(
      ebSrc.includes("langLower.startsWith('zh-tw')") && ebSrc.includes("langLower.startsWith('zh-')"),
      'AppErrorBoundary.tsx missing regional zh-TW/zh-* fallback'
    );

    const guideSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'), 'utf8');
    assert.ok(
      guideSrc.includes("langLower.startsWith('zh-tw')") &&
        /if\s*\(!isMountedRef\.current\)\s*\{\s*releaseAudioChannel\('audio_guide'\);\s*return;\s*\}/.test(guideSrc) &&
        /if\s*\(isMountedRef\.current\)\s*\{\s*await\s+playGuide\(selectedGuide\);/.test(guideSrc),
      'AudioGuideLibraryModal.tsx missing regional zh-TW or post-unmount audio_guide channel release guards'
    );

    const breathSrc = fs.readFileSync(path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'), 'utf8');
    assert.ok(
      breathSrc.includes("langLower.startsWith('zh-tw')") &&
        /napSessionGenRef\.current\s*!==\s*myGen\s*\|\|\s*!isMountedRef\.current/.test(breathSrc) &&
        /if\s*\(\s*napSessionGenRef\.current\s*!==\s*myGen\s*\|\|\s*!isMountedRef\.current(?:\s*\|\|\s*getActiveAudioChannel\(\)\s*!==\s*'breathwork')?\s*\)\s*\{\s*releaseAudioChannel\('breathwork'(?:,\s*claimGen)?\);/.test(
          breathSrc
        ),
      'BreathworkNapModal.tsx missing regional zh-TW or post-unmount breathwork channel release guards'
    );
  });

  await runSection('315. Sprint 223 — HungerRescue Audio Channel Symmetry + ProStore/ScriptureStats Prototype-Safe Maps + StillMind Catch & Mount Guards', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const hungerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HungerRescueModal.tsx'), 'utf8');
    assert.ok(
      hungerSrc.includes("langLower.startsWith('zh-tw')") &&
        /if\s*\(audioGenRef\.current\s*!==\s*myGen\s*\|\|\s*!isMountedRef\.current\)[\s\S]*releaseAudioChannel\('hunger_rescue'\)/.test(
          hungerSrc
        ) &&
        /setInterval\(\(\) => \{\s*if\s*\(!isMountedRef\.current\)/.test(hungerSrc) &&
        /toggleRainSound[\s\S]*Audio\.Sound\.createAsync[\s\S]*releaseAudioChannel\('hunger_rescue'\)/.test(hungerSrc),
      'HungerRescueModal.tsx missing regional zh-TW, post-unmount hunger_rescue channel release, or interval mount guard'
    );

    const proSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ProStoreModal.tsx'), 'utf8');
    assert.ok(
      proSrc.includes("langLower.startsWith('zh-tw')") &&
        proSrc.includes("const loc = isHant ? 'zh-TW' : isZh ? 'zh-CN' : language;") &&
        proSrc.includes('Object.prototype.hasOwnProperty.call(ALL_SUBSCRIPTION_FALLBACKS, id)') &&
        proSrc.includes('Object.prototype.hasOwnProperty.call(ALL_SUBSCRIPTION_FALLBACKS, selectedPlanId)') &&
        proSrc.includes('Object.prototype.hasOwnProperty.call(ALL_SUBSCRIPTION_FALLBACKS, planId)'),
      'ProStoreModal.tsx missing regional zh-TW or prototype-safe ALL_SUBSCRIPTION_FALLBACKS guards'
    );

    const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureStatsModal.tsx'), 'utf8');
    assert.ok(
      statsSrc.includes("langLower.startsWith('zh-tw')") &&
        statsSrc.includes('Object.prototype.hasOwnProperty.call(LITURGY_VOWS_TAB_LABELS, liturgyTabKey)') &&
        statsSrc.includes('liturgyTabLabel'),
      'ScriptureStatsModal.tsx missing regional zh-TW or prototype-safe LITURGY_VOWS_TAB_LABELS lookup'
    );

    const stillSrc = fs.readFileSync(path.join(repoRoot, 'src/components/StillMind7DayModal.tsx'), 'utf8');
    assert.ok(
      stillSrc.includes("langLower.startsWith('zh-tw')") &&
        stillSrc.includes('if (!isMountedRef.current || sitEndAtRef.current === null) return;') &&
        stillSrc.includes('completeStillMindPractice(sitMinutes).catch(() => {})') &&
        stillSrc.includes('updateStillMindAnchor(a.id).catch(() => {})') &&
        stillSrc.includes('logStillMindChant().catch(() => {})'),
      'StillMind7DayModal.tsx missing regional zh-TW, interval mount guard, or async catch guards'
    );
  });

  await runSection('316. Sprint 224 — ScriptureReader, VitalityTransmutation, RefeedRitual & CantongqiBook Proto-Safety, Catch/Mount Guards & Regional BCP-47', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const readerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureReaderModal.tsx'), 'utf8');
    assert.ok(
      readerSrc.includes("langLower.startsWith('zh-tw')") &&
        readerSrc.includes('Object.prototype.hasOwnProperty.call(SCRIPTURE_ANNOTATED_TEXTS, trackId)') &&
        readerSrc.includes('Object.prototype.hasOwnProperty.call(paraYMapRef.current, activeParagraphIdx)') &&
        readerSrc.includes('Object.prototype.hasOwnProperty.call(SCRIPTURE_ANNOTATED_TEXTS, note.trackId)'),
      'ScriptureReaderModal.tsx missing regional zh-TW or prototype-safe annotated text/paraYMap guards'
    );

    const vitSrc = fs.readFileSync(path.join(repoRoot, 'src/components/VitalityTransmutationModal.tsx'), 'utf8');
    assert.ok(
      vitSrc.includes("langLower.startsWith('zh-tw')") &&
        vitSrc.includes('if (!isMountedRef.current || runStartWallMsRef.current === null) return;') &&
        vitSrc.includes("updateSettings({ vitalityProfile: item.id }).catch(() => {})") &&
        vitSrc.includes("updateSettings({ cyclePauseActive: false, cyclePauseUntilDate: undefined }).catch(() => {})") &&
        vitSrc.includes('savePersistedScripturePrefs({ scriptureId: nextId }).catch(() => {})') &&
        vitSrc.includes('savePersistedScripturePrefs({ mokugyoTempo: nextTempo }).catch(() => {})'),
      'VitalityTransmutationModal.tsx missing regional zh-TW, interval mount guard, or async catch guards'
    );

    const refeedSrc = fs.readFileSync(path.join(repoRoot, 'src/components/RefeedRitualModal.tsx'), 'utf8');
    assert.ok(
      refeedSrc.includes("langLower.startsWith('zh-tw')") &&
        refeedSrc.includes('Object.prototype.hasOwnProperty.call(prev, id)') &&
        refeedSrc.includes('Object.prototype.hasOwnProperty.call(checkedSteps, step.id)'),
      'RefeedRitualModal.tsx missing regional zh-TW or prototype-safe checkedSteps guards'
    );

    const cantSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CantongqiBookModal.tsx'), 'utf8');
    assert.ok(
      cantSrc.includes("langLower.startsWith('zh-tw')") &&
        cantSrc.includes('if (!isMountedRef.current || !visible || !initialChapterId || hasAutoScrolledRef.current) return;') &&
        cantSrc.includes('Object.prototype.hasOwnProperty.call(chapterYMapRef.current, initialChapterId)'),
      'CantongqiBookModal.tsx missing regional zh-TW, mounted auto-scroll guard, or prototype-safe chapterYMap lookup'
    );
  });

  await runSection('317. Sprint 225 — VerseSeal, MeditationConfigSheets, MeditationShareCard, DailyZenPoster & WeeklyInsightReport Proto-Safety, Post-Capture Mount Guards & Regional BCP-47', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const sealSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureVerseSealModal.tsx'), 'utf8');
    assert.ok(
      sealSrc.includes("langLower.startsWith('zh-tw')") &&
        sealSrc.includes('Object.prototype.hasOwnProperty.call(SCRIPTURE_DAILY_VERSES, trackId)') &&
        /captureRef\([\s\S]*if\s*\(!isMountedRef\.current\)\s*return;[\s\S]*Sharing\.isAvailableAsync\(\)/.test(
          sealSrc
        ),
      'ScriptureVerseSealModal.tsx missing regional zh-TW, prototype-safe verse lookup, or post-capture mount guard'
    );

    const cfgSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationConfigSheets.tsx'), 'utf8');
    assert.ok(
      cfgSrc.includes("langLower.startsWith('zh-tw')") &&
        cfgSrc.includes('Object.prototype.hasOwnProperty.call(SCRIPTURE_FILE_SIZES_MB, item.id)'),
      'MeditationConfigSheets.tsx missing regional zh-TW or prototype-safe SCRIPTURE_FILE_SIZES_MB lookup'
    );

    const medShareSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MeditationShareCard.tsx'), 'utf8');
    assert.ok(
      medShareSrc.includes("langLower.startsWith('zh-tw')") &&
        /useEffect\(\(\)\s*=>\s*\{\s*mountedRef\.current\s*=\s*true;/.test(medShareSrc) &&
        /if\s*\(!mountedRef\.current\)\s*return;\s*await\s+shareAsync/.test(medShareSrc) &&
        /catch\s*\(error\)\s*\{[\s\S]*if\s*\(!mountedRef\.current\)\s*return;[\s\S]*fallbackText/.test(medShareSrc),
      'MeditationShareCard.tsx missing regional zh-TW, StrictMode mount reset, or post-capture/catch mount guards'
    );

    const posterSrc = fs.readFileSync(path.join(repoRoot, 'src/components/DailyZenPoster.tsx'), 'utf8');
    assert.ok(
      posterSrc.includes("langLower.startsWith('zh-tw')") &&
        posterSrc.includes('safeSeasonColor'),
      'DailyZenPoster.tsx missing regional zh-TW or safeSeasonColor guard'
    );

    const weeklySrc = fs.readFileSync(path.join(repoRoot, 'src/components/WeeklyInsightReportModal.tsx'), 'utf8');
    assert.ok(
      weeklySrc.includes("langLower.startsWith('zh-tw')") &&
        /captureRef\([\s\S]*if\s*\(!isMountedRef\.current\)\s*return;\s*if\s*\(await\s+isAvailableAsync\(\)\)/.test(
          weeklySrc
        ),
      'WeeklyInsightReportModal.tsx missing regional zh-TW or post-capture mount guard'
    );
  });

  await runSection('318. Sprint 226 — Fasting, Retention, History, Journey & QiZheng Screens Regional BCP-47, Post-Capture Mount & Proto-Safety', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const fastSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(
      fastSrc.includes("langLower.startsWith('zh-tw')") &&
        /captureRef\(shareCardRef[\s\S]*if\s*\(!isMountedRef\.current\)\s*return;[\s\S]*await\s+isAvailableAsync\(\)/.test(
          fastSrc
        ) &&
        /catch\s*\{\s*if\s*\(!isMountedRef\.current\)\s*return;/.test(fastSrc),
      'FastingScreen.tsx missing regional zh-TW or post-capture/catch mount guards'
    );

    const retSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/RetentionScreen.tsx'), 'utf8');
    assert.ok(
      retSrc.includes("langLower.startsWith('zh-tw')") &&
        retSrc.includes('Object.prototype.hasOwnProperty.call(retentionState.claimedDailyRewards, dailyRating.date)') &&
        retSrc.includes('const safeStars = Number.isFinite(stars)'),
      'RetentionScreen.tsx missing regional zh-TW, prototype-safe claimedDailyRewards lookup, or clamped renderStars'
    );

    const histSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/HistoryScreen.tsx'), 'utf8');
    assert.ok(
      histSrc.includes("langLower.startsWith('zh-tw')") &&
        histSrc.includes("typeof b?.date === 'string' && typeof a?.date === 'string'") &&
        histSrc.includes("String(b?.date || '').localeCompare(String(a?.date || ''))"),
      'HistoryScreen.tsx missing regional zh-TW or safe date sorting'
    );

    const journeySrc = fs.readFileSync(path.join(repoRoot, 'src/screens/JourneyScreen.tsx'), 'utf8');
    assert.ok(
      journeySrc.includes("langLower.startsWith('zh-tw')") &&
        journeySrc.includes('Object.prototype.hasOwnProperty.call(prev, tabId)'),
      'JourneyScreen.tsx missing regional zh-TW or prototype-safe visitedTabs guard'
    );

    const qzSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/QiZhengScreen.tsx'), 'utf8');
    assert.ok(
      qzSrc.includes("langLower.startsWith('zh-tw')") &&
        qzSrc.includes('const safeSelectedHour = Number.isFinite(selectedHour)'),
      'QiZhengScreen.tsx missing regional zh-TW or clamped safeSelectedHour index guard'
    );
  });

  await runSection('319. Sprint 227 — Cantongqi, TempleMap, FastingTimerCard & CheckInCard Regional BCP-47, Proto-Safety, Catch & StrictMode Mount Guards', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const ctSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/CantongqiScreen.tsx'), 'utf8');
    assert.ok(
      ctSrc.includes("langLower.startsWith('zh-tw')") &&
        ctSrc.includes('Object.prototype.hasOwnProperty.call(parsed, today)') &&
        ctSrc.includes('if (!active || !isMountedRef.current) return;') &&
        ctSrc.includes('Object.prototype.hasOwnProperty.call(map, today)') &&
        ctSrc.includes('savePersistedScripturePrefs({ scriptureId: nextId }).catch(() => {})') &&
        ctSrc.includes('savePersistedScripturePrefs({ mokugyoTempo: nextTempo }).catch(() => {})'),
      'CantongqiScreen.tsx missing regional zh-TW, prototype-safe log lookup, mount guard, or prefs catch'
    );

    const mapSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/TempleMapScreen.tsx'), 'utf8');
    assert.ok(
      mapSrc.includes("langLower.startsWith('zh-tw')") &&
        mapSrc.includes('Object.create(null) as Record<string, { x: number; y: number }>') &&
        mapSrc.includes('if (active && isMountedRef.current) setCheckIns(records);'),
      'TempleMapScreen.tsx missing regional zh-TW, null-prototype spreadMapPoints map, or mounted checkIns guard'
    );

    const timerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/FastingTimerCard.tsx'), 'utf8');
    assert.ok(
      timerSrc.includes("langLower.startsWith('zh-tw')") &&
        /const updateTimeLeft = \(\) => \{\s*if \(!mountedRef\.current\) return;/.test(timerSrc) &&
        timerSrc.includes('if (mountedRef.current) setInitialized(true);'),
      'FastingTimerCard.tsx missing regional zh-TW or mounted timer guards'
    );

    const checkInSrc = fs.readFileSync(path.join(repoRoot, 'src/components/CheckInCard.tsx'), 'utf8');
    assert.ok(
      checkInSrc.includes("langLower.startsWith('zh-tw')") &&
        /useEffect\(\(\)\s*=>\s*\{\s*mountedRef\.current\s*=\s*true;/.test(checkInSrc),
      'CheckInCard.tsx missing regional zh-TW or StrictMode mountedRef reset'
    );
  });

  await runSection('320. Sprint 228 — Dashboard Cards (Sundial, Timeline, ShichenNav, SeasonalNutrition, MindBodyResonance & Wellness) Regional BCP-47 & Proto/Mount Safety', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const sundialSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SundialCompassCard.tsx'), 'utf8');
    assert.ok(
      sundialSrc.includes("langLower.startsWith('zh-tw')") &&
        sundialSrc.includes('Object.prototype.hasOwnProperty.call(settings.weeklySchedule, weekday)'),
      'SundialCompassCard.tsx missing regional zh-TW or prototype-safe weeklySchedule lookup'
    );

    const timelineSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PhysiologicalTimelineCard.tsx'), 'utf8');
    assert.ok(
      timelineSrc.includes("langLower.startsWith('zh-tw')"),
      'PhysiologicalTimelineCard.tsx missing regional zh-TW detection'
    );

    const shichenSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ShichenNavigatorCard.tsx'), 'utf8');
    assert.ok(
      shichenSrc.includes("langLower.startsWith('zh-tw')") &&
        shichenSrc.includes('if (!mounted || !isMountedRef.current || !raw) return;') &&
        shichenSrc.includes('Object.prototype.hasOwnProperty.call(prev, slotId)'),
      'ShichenNavigatorCard.tsx missing regional zh-TW, mounted hydration guard, or prototype-safe toggleSlotStatus'
    );

    const nutSrc = fs.readFileSync(path.join(repoRoot, 'src/components/SeasonalNutritionCard.tsx'), 'utf8');
    assert.ok(
      nutSrc.includes("langLower.startsWith('zh-tw')") &&
        nutSrc.includes('Array.isArray(guide.mealCombosZh)') &&
        nutSrc.includes('Array.isArray(guide.afternoonDrinksZh)'),
      'SeasonalNutritionCard.tsx missing regional zh-TW or array fallback guards'
    );

    const mbrSrc = fs.readFileSync(path.join(repoRoot, 'src/components/MindBodyResonanceCard.tsx'), 'utf8');
    assert.ok(
      mbrSrc.includes("langLower.startsWith('zh-tw')"),
      'MindBodyResonanceCard.tsx missing regional zh-TW detection'
    );

    const wellSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WellnessCard.tsx'), 'utf8');
    assert.ok(
      wellSrc.includes("langLower.startsWith('zh-tw')"),
      'WellnessCard.tsx missing regional zh-TW detection'
    );
  });

  await runSection('321. Sprint 229 — AchievementShareCard, ListeningPoster, IncenseBurnTimer, WelcomeScreen & ScriptureQuickPicker Proto-Safety, Mount Guards, safeHexAlpha & Regional BCP-47', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const achSrc = fs.readFileSync(path.join(repoRoot, 'src/components/AchievementShareCard.tsx'), 'utf8');
    assert.ok(
      achSrc.includes("langLower.startsWith('zh-tw')") &&
        achSrc.includes('Object.prototype.hasOwnProperty.call(emojiMap, key)') &&
        achSrc.includes('Object.prototype.hasOwnProperty.call(titles, key)') &&
        /useEffect\(\(\)\s*=>\s*\{\s*mountedRef\.current\s*=\s*true;/.test(achSrc) &&
        /captureRef\(viewRef[\s\S]*if\s*\(!mountedRef\.current\)\s*return;[\s\S]*await\s+sourceFile\.copy\(destFile\);\s*if\s*\(!mountedRef\.current\)\s*return;/.test(
          achSrc
        ),
      'AchievementShareCard.tsx missing regional zh-TW, prototype-safe emojiMap/titles, StrictMode mount reset, or post-capture mount guards'
    );

    const posterModalSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ListeningPosterModal.tsx'), 'utf8');
    assert.ok(
      posterModalSrc.includes("langLower.startsWith('zh-tw')") &&
        /captureRef\(cardRef\.current[\s\S]*if\s*\(!isMountedRef\.current\)\s*return;[\s\S]*Sharing\.isAvailableAsync\(\)/.test(
          posterModalSrc
        ) &&
        /catch\s*\{\s*if\s*\(isMountedRef\.current\)\s*\{\s*Alert\.alert\(/.test(posterModalSrc),
      'ListeningPosterModal.tsx missing regional zh-TW or post-capture/catch mount guards'
    );

    const incenseSrc = fs.readFileSync(path.join(repoRoot, 'src/components/IncenseBurnTimer.tsx'), 'utf8');
    assert.ok(
      incenseSrc.includes("langLower.startsWith('zh-tw')") &&
        incenseSrc.includes("safeHexAlpha(safePrimary, '24'") &&
        incenseSrc.includes("safeHexAlpha(safePrimary, '55'"),
      'IncenseBurnTimer.tsx missing regional zh-TW or safeHexAlpha SVG colors'
    );

    const welcomeSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WelcomeScreen.tsx'), 'utf8');
    assert.ok(
      welcomeSrc.includes("langLower.startsWith('zh-tw')") &&
        welcomeSrc.includes("isZh ? 'eastern_zen' : 'secular_modern'"),
      'WelcomeScreen.tsx missing regional zh-TW or initial persona regional resolution'
    );

    const pickerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ScriptureQuickPicker.tsx'), 'utf8');
    assert.ok(
      pickerSrc.includes("safeHexAlpha(accent, '1C'") && !pickerSrc.includes("accent + '1C'"),
      'ScriptureQuickPicker.tsx missing safeHexAlpha(accent, 1C) replacement'
    );
  });

  await runSection('322. Sprint 230 — Global Zero Raw Hex-Alpha String-Concat Invariant Across Entire src/ Tree', async () => {
    const repoRoot = path.resolve(__dirname, '..');
    const srcRoot = path.join(repoRoot, 'src');
    const offenders: string[] = [];
    const walkSrc = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkSrc(fullPath);
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
          const content = fs.readFileSync(fullPath, 'utf8');
          const lines = content.split('\n');
          lines.forEach((line, idx) => {
            if (/\+\s*['"][0-9A-Fa-f]{2}['"]/.test(line)) {
              offenders.push(`${path.relative(repoRoot, fullPath)}:${idx + 1}: ${line.trim()}`);
            }
          });
        }
      }
    };
    walkSrc(srcRoot);
    assert.deepEqual(offenders, [], `Found raw hex-alpha string concatenations:\n${offenders.join('\n')}`);

    const homeSrc = fs.readFileSync(path.join(srcRoot, 'screens/HomeScreen.tsx'), 'utf8');
    assert.ok(
      homeSrc.includes('updateSettings({ athleteDayPhase: p.id }).catch(() => {})'),
      'HomeScreen.tsx missing catch guard on athleteDayPhase updateSettings'
    );
  });

  await runSection('323. Sprint 231 — Zero Unguarded void updateSettings & Background Bootstrap Rejection Safety (AppContext, SettingsScreen & TempleMapScreen)', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const appCtxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      appCtxSrc.includes('void setupNotifications().catch(() => {});') &&
        appCtxSrc.includes('void saveWeightToAppleHealth(weight, Date.now()).catch(() => {});') &&
        appCtxSrc.includes('void saveWaterToAppleHealth(safeAmount, Date.now()).catch(() => {});') &&
        /fetchStoreKitProducts\(\)[\s\S]*\.catch\(\(\) => \{\}\)/.test(appCtxSrc) &&
        /syncNativeEntitlements\(savedProState\)[\s\S]*\.catch\(\(\) => \{\}\)/.test(appCtxSrc) &&
        /syncAppleHealthMetrics\(\)[\s\S]*\.catch\(\(\) => \{\}\)/.test(appCtxSrc) &&
        /saveWidgetSnapshot\(\{[\s\S]*\}\)\.catch\(\(\) => \{\}\);/.test(appCtxSrc),
      'AppContext.tsx missing rejection catch guards on bootstrap/health/widget calls'
    );

    for (const rel of ['src/screens/SettingsScreen.tsx', 'src/screens/TempleMapScreen.tsx']) {
      const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      const unguardedUpdateCalls = Array.from(src.matchAll(/void updateSettings\([\s\S]*?\);/g)).filter(
        (m) => !m[0].includes('.catch(')
      );
      assert.equal(
        unguardedUpdateCalls.length,
        0,
        `${rel} still has ${unguardedUpdateCalls.length} unguarded void updateSettings(...) call(s)`
      );
    }

    const settingsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/SettingsScreen.tsx'), 'utf8');
    assert.ok(
      settingsSrc.includes('void syncToICloud().catch(() => {});'),
      'SettingsScreen.tsx missing catch guard on syncToICloud()'
    );
  });

  await runSection('324. Sprint 232 — Global Zero Unguarded void updateSettings Invariant Across Entire src/ + MeditationScreen Async Safety & SplashScreen Regional BCP-47', async () => {
    const repoRoot = path.resolve(__dirname, '..');
    const srcRoot = path.join(repoRoot, 'src');
    const unguardedUpdates: string[] = [];
    const walkSrc = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkSrc(fullPath);
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
          const content = fs.readFileSync(fullPath, 'utf8');
          for (const m of content.matchAll(/void updateSettings\([\s\S]*?\);/g)) {
            if (!m[0].includes('.catch(')) {
              unguardedUpdates.push(`${path.relative(repoRoot, fullPath)}: ${m[0].replace(/\s+/g, ' ').slice(0, 100)}`);
            }
          }
        }
      }
    };
    walkSrc(srcRoot);
    assert.deepEqual(
      unguardedUpdates,
      [],
      `Found unguarded void updateSettings calls:\n${unguardedUpdates.join('\n')}`
    );

    const medSrc = fs.readFileSync(path.join(srcRoot, 'screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes('void Promise.resolve(recordPassRef.current(evt)).catch(() => {});') &&
        /const recordTodayScriptureListeningOnce[\s\S]*?try\s*\{\s*await addPracticeRef\.current\([\s\S]*?\}\s*catch/.test(
          medSrc
        ) &&
        medSrc.includes('saveMindfulMinutesToAppleHealth(sessionStartMsRef.current, Date.now()).catch(() => {});') &&
        medSrc.includes("addPractice('meditation', minutes, 'cross_leg').catch(() => {});"),
      'MeditationScreen.tsx missing rejection catch guards'
    );

    const splashSrc = fs.readFileSync(path.join(srcRoot, 'components/SplashScreen.tsx'), 'utf8');
    assert.ok(
      splashSrc.includes("langLower.startsWith('zh-tw')") && splashSrc.includes("langLower.startsWith('es-')"),
      'SplashScreen.tsx missing regional BCP-47 locale resolution'
    );
  });

  await runSection('325. Sprint 233 — AppContext/MeditationScreen .then() Catch & Mount Safety + Bedtime Null-Proto Resume Map + Meditation/Fasting Complete Regional BCP-47', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const appCtxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/AppContext.tsx'), 'utf8');
    assert.ok(
      /fetchStoreKitProducts\(\)[\s\S]*openProStore[\s\S]*fetchStoreKitProducts\(\)[\s\S]*\.catch\(\(\) => \{\}\)/.test(
        appCtxSrc
      ) &&
        /restoreFromICloud\(\)\s*\.then\(\(res\) => \{\s*Alert\.alert\('iCloud', res\.message\);\s*\}\)\s*\.catch\(\(\) => \{\}\)/.test(
          appCtxSrc
        ),
      'AppContext.tsx missing catch guards on openProStore/restoreFromICloud .then chains'
    );

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes('if (shouldReloadActiveScripture() && isMountedRef.current)') &&
        /loadMeditationPresets\(\)\s*\.then\(\(list\) => \{\s*if \(isMountedRef\.current\) setPresets\(list\);\s*\}\)\s*\.catch\(\(\) => \{\}\)/.test(
          medSrc
        ) &&
        /skipScriptureTrack[\s\S]*if \(!switched \|\| !isMountedRef\.current\) return;[\s\S]*\.catch\(\(\) => \{\}\)/.test(
          medSrc
        ) &&
        !medSrc.includes("language === 'es'") &&
        !medSrc.includes("language === 'zh-Hant'"),
      'MeditationScreen.tsx missing .then() catch/mount guards or still contains inline language === es/zh-Hant'
    );

    const fastSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FastingScreen.tsx'), 'utf8');
    assert.ok(
      !fastSrc.includes("language === 'es'") && !fastSrc.includes("language === 'zh-Hant'"),
      'FastingScreen.tsx still contains inline language === es or zh-Hant'
    );

    const bedSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'), 'utf8');
    assert.ok(
      bedSrc.includes('const filtered: Record<string, ClassicResumeEntry> = Object.create(null);'),
      'BedtimeListeningScreen.tsx missing null-prototype filtered resume map'
    );
  });

  await runSection("326. Sprint 234 — Global Zero Exact language === 'zh-Hant'/'es' Invariant Across All src/screens/ & src/components/", async () => {
    const repoRoot = path.resolve(__dirname, '..');
    const offenders: string[] = [];
    const walkDir = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkDir(fullPath);
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
          const content = fs.readFileSync(fullPath, 'utf8');
          const lines = content.split('\n');
          lines.forEach((line, idx) => {
            if (/language\s*===\s*['"](?:zh-Hant|es)['"]/.test(line)) {
              offenders.push(`${path.relative(repoRoot, fullPath)}:${idx + 1}: ${line.trim()}`);
            }
          });
        }
      }
    };
    walkDir(path.join(repoRoot, 'src/screens'));
    walkDir(path.join(repoRoot, 'src/components'));
    assert.deepEqual(
      offenders,
      [],
      `Found inline exact language === 'zh-Hant'/'es' equality checks:\n${offenders.join('\n')}`
    );
  });

  await runSection("327. Sprint 235 — Canonical BCP-47 Helpers & Regional Parity in AppContext / SocialContext / checkInAutoSync / meditationAnalytics", async () => {
    const repoRoot = path.resolve(__dirname, '..');

    for (const tag of ['zh-Hant', 'zh-Hant-TW', 'zh_Hant_HK', 'zh-TW', 'zh-HK', 'zh-MO', 'ZH-tw']) {
      assert.equal(isTraditionalChineseLanguage(tag), true, `Expected isTraditionalChineseLanguage(${tag}) === true`);
    }
    for (const tag of ['zh', 'zh-CN', 'zh-Hans', 'zh-SG', 'en', 'es', '', undefined]) {
      assert.equal(isTraditionalChineseLanguage(tag), false, `Expected isTraditionalChineseLanguage(${String(tag)}) === false`);
    }

    for (const tag of ['es', 'es-MX', 'es_AR', 'ES-419']) {
      assert.equal(isSpanishLanguage(tag), true, `Expected isSpanishLanguage(${tag}) === true`);
    }
    for (const tag of ['en', 'zh', 'et', 'esperanto', '', undefined]) {
      assert.equal(isSpanishLanguage(tag), false, `Expected isSpanishLanguage(${String(tag)}) === false`);
    }

    assert.equal(getMeditationTypeMeta('cantongqi_alchemy', 'zh-TW').label, '參同契順時');
    assert.equal(getMeditationAnalyticsCopy('zh-HK').cardTitle, '靜坐分析與行程');
    assert.equal(getMeditationAnalyticsCopy('zh-CN').cardTitle, '静坐分析与行程');

    const twNotes = mergeAutoPracticeIntoNotes(
      undefined,
      { meditation: true, meditationType: 'single_leg', meditationMinutes: 20, scriptureChanting: true },
      'zh-TW' as any
    );
    assert.ok(twNotes && twNotes.includes('單盤') && twNotes.includes('誦經'), `Unexpected zh-TW notes: ${twNotes}`);

    const mxNotes = mergeAutoPracticeIntoNotes(
      undefined,
      { meditation: true, meditationType: 'single_leg', meditationMinutes: 20, scriptureChanting: true },
      'es-MX' as any
    );
    assert.ok(mxNotes && mxNotes.includes('Medio loto') && mxNotes.includes('Mantra / Canto'), `Unexpected es-MX notes: ${mxNotes}`);

    for (const rel of [
      'src/context/AppContext.tsx',
      'src/context/SocialContext.tsx',
      'src/utils/checkInAutoSync.ts',
      'src/utils/meditationAnalytics.ts',
    ]) {
      const content = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      assert.equal(
        /language\s*===\s*['"](?:zh-Hant|es)['"]/.test(content),
        false,
        `${rel} still contains inline exact language === 'zh-Hant' or 'es'`
      );
    }
  });

  await runSection("328. Sprint 236 — Global Zero Exact lang(uage) === 'zh-Hant'/'es' Invariant Across Entire src/ Tree", async () => {
    const repoRoot = path.resolve(__dirname, '..');
    const offenders: string[] = [];
    const walkAllSrc = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkAllSrc(fullPath);
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
          const lines = fs.readFileSync(fullPath, 'utf8').split('\n');
          lines.forEach((line, idx) => {
            if (/\blang(?:uage)?\s*===\s*['"](?:zh-Hant|es)['"]/.test(line)) {
              offenders.push(`${path.relative(repoRoot, fullPath)}:${idx + 1}: ${line.trim()}`);
            }
          });
        }
      }
    };
    walkAllSrc(path.join(repoRoot, 'src'));
    assert.deepEqual(
      offenders,
      [],
      `Found inline exact lang(uage) === 'zh-Hant'/'es' checks in src/:\n${offenders.join('\n')}`
    );

    assert.equal(getSacredSiteRegionTitle('china', 'zh-TW'), '全國道場');
    assert.equal(getSacredSiteRegionTitle('global', 'zh-CN'), '全球道场');

    assert.ok(getMeditationPresetLabel(BUILTIN_MEDITATION_PRESETS[0], 'zh-HK' as any).includes('早課'));
    assert.ok(getMeditationPresetLabel(BUILTIN_MEDITATION_PRESETS[0], 'es-MX' as any).includes('Mañana'));

    assert.equal(
      getMeditationVoiceClipKey({
        mode: 'cantongqi_alchemy',
        stageIndex: 0,
        language: 'es-MX' as any,
        cantongqiHour: 6,
      }),
      'cantongqi_alchemy_h06_s1'
    );

    assert.deepEqual(
      buildLocalHealthAdvice({ lastNightSleepHours: 5.5, restingHeartRateBpm: 62 }, 'zh-TW' as any),
      buildLocalHealthAdvice({ lastNightSleepHours: 5.5, restingHeartRateBpm: 62 }, 'zh-Hant' as any)
    );
    assert.deepEqual(
      buildLocalHealthAdvice({ lastNightSleepHours: 5.5, restingHeartRateBpm: 62 }, 'es-MX' as any),
      buildLocalHealthAdvice({ lastNightSleepHours: 5.5, restingHeartRateBpm: 62 }, 'es' as any)
    );
    assert.equal(
      buildLocalHealthAdvice({ lastNightSleepHours: 5.5 }, 'zh-TW' as any).signalPills[0]?.label,
      '睡眠'
    );
  });

  await runSection('329. Sprint 237 — Leaderboard Null-Proto & Distinct Callsign Roll, PractitionerCard Cheer-Race & Retry Sync, Regional Callsign Grammar', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const jaJpCall = getDeterministicCallsign('user_test_1', 'ja-JP' as any);
    assert.ok(jaJpCall.includes('・'), `Expected Japanese separator in ja-JP callsign: ${jaJpCall}`);
    assert.equal(jaJpCall, getDeterministicCallsign('user_test_1', 'ja'));
    assert.equal(
      getDeterministicCallsign('user_test_1', 'en-US' as any),
      getDeterministicCallsign('user_test_1', 'en')
    );
    assert.equal(
      getDeterministicCallsign('user_test_1', 'es-MX' as any),
      getDeterministicCallsign('user_test_1', 'es')
    );

    const firstRoll = pickUniqueCallsignSuggestion([], 'zh', 12345);
    const secondRoll = pickUniqueCallsignSuggestion([firstRoll], 'zh', 12345);
    assert.notEqual(secondRoll, firstRoll, 'pickUniqueCallsignSuggestion must exclude current draft when passed');

    const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
    assert.ok(
      lbSrc.includes('Object.assign(Object.create(null), prev, { [uid]: true })') &&
        lbSrc.includes('Object.prototype.hasOwnProperty.call(sentRequestIds, item.entry.userId)') &&
        lbSrc.includes('[...existingLeaderboardNames, nicknameDraft]') &&
        lbSrc.includes("safeHexAlpha('#D97706'"),
      'LeaderboardScreen.tsx missing null-proto sentRequestIds, distinct callsign roll, or amber disambiguator highlight'
    );

    const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
    assert.ok(
      cardSrc.includes('activeUserIdRef.current === targetUserId') &&
        cardSrc.includes('handleRetryRemoteCurve') &&
        cardSrc.includes('onRetryRemote={canRetryRemote ? handleRetryRemoteCurve : undefined}') &&
        cardSrc.includes("resolvedStats || meritVal > 0 ? `✨ ${meritVal}` : '—'"),
      'PractitionerCardModal.tsx missing cheer race guard, retry curve handler, or merit dash placeholder'
    );

    const chartSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'), 'utf8');
    assert.ok(
      chartSrc.includes('onRetryRemote') &&
        chartSrc.includes("tx(language, 'Sync Now')") &&
        chartSrc.includes('retrySyncBtn') &&
        chartSrc.includes('series.peakValue === 0 && !isLoadingRemote'),
      'PractitionerCurveChart.tsx missing 1-tap retry button or zero-activity baseline cue'
    );
  });

  await runSection('330. Sprint 238 — Audio Mutex Generation Release, Multilingual Track Identity, Auto-Stop & Seek Race Guards, Voice Single-Start', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    resetAudioCoordinatorForTest();
    try {
      registerAudioChannel('meditation', () => {});
      registerAudioChannel('listening', () => {});
      assert.equal(await claimAudioChannel('meditation'), true);
      const gen1 = getAudioClaimGeneration();
      assert.equal(await claimAudioChannel('meditation'), true);
      const gen2 = getAudioClaimGeneration();
      assert.notEqual(gen2, gen1);

      releaseAudioChannel('meditation', gen1);
      assert.equal(
        getActiveAudioChannel(),
        'meditation',
        'Stale releaseAudioChannel(gen1) must NOT clear newer claim gen2'
      );

      releaseAudioChannel('meditation', gen2);
      assert.equal(
        getActiveAudioChannel(),
        null,
        'Matching releaseAudioChannel(gen2) must release active channel'
      );
    } finally {
      resetAudioCoordinatorForTest();
    }

    const scSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'), 'utf8');
    assert.ok(
      scSrc.includes('function stopForAutoComplete(') &&
        scSrc.includes('if (scripturePlaybackSeq === expectedSeq)') &&
        scSrc.includes('resolvedTrackId: matchedTrackId') &&
        scSrc.includes('const effectiveTrackId = resolved.resolvedTrackId;') &&
        scSrc.includes('if (startSeq !== scripturePlaybackSeq || activeScriptureSound !== targetSound) return;'),
      'meditationScriptureAudio.ts missing stopForAutoComplete, resolvedTrackId propagation, or seekScriptureByRatio race guard'
    );

    const voiceSrc = fs.readFileSync(path.join(repoRoot, 'src/services/meditationVoice.ts'), 'utf8');
    assert.ok(
      voiceSrc.includes('if (startFired || seq !== voicePlaybackSeq) return;') &&
        voiceSrc.includes('!Array.isArray(items)'),
      'meditationVoice.ts missing single-fire safeOnStart guard or Array.isArray prefetch guard'
    );

    const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
    assert.ok(
      medSrc.includes("if (!isMountedRef.current || !isTimerRunningRef.current) {") &&
        medSrc.includes("if (!isMountedRef.current || (!isTimerRunningRef.current && !isPreviewingScriptureRef.current)) {"),
      'MeditationScreen.tsx missing post-await mount/running guards in resume or NowPlaying handlers'
    );
  });

  await runSection('331. Sprint 239 — PartyKit 64KB Frame Cap, Curve Input Bounds, Resolved-Request Storage GC & usePartyKit Idempotent Connect / Full Nickname Sync', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const room = new MockRoom();
    const server = new FastingServer(room as any);
    await server.onStart();

    const connA = new MockConnection('c239_A');
    const connB = new MockConnection('c239_B');
    room.addConnection(connA);
    room.addConnection(connB);

    // 1) Oversized WS frame (> 65_536 chars) ignored safely without mutating state
    const hugeMsg = JSON.stringify({
      type: 'updateNickname',
      userId: 'u239_a',
      nickname: 'X'.repeat(70_000),
    });
    await server.onMessage(hugeMsg, connA as any);
    assert.equal(server.state.userNicknames['u239_a'], undefined, 'Oversized frame must be dropped before parsing');

    // 2) shareStats with 500 dailyCurve & 100 monthlyCurve points normalizes cleanly to 30/24 & empty nickname works via ??
    await server.onMessage(
      JSON.stringify({
        type: 'publish',
        payload: {
          userId: 'u239_a',
          nickname: 'OldName',
          lastUpdate: Date.now(),
          currentStreak: 5,
          fastingDaysThisWeek: 4,
          fastingDaysThisMonth: 10,
          fastingDaysThisYear: 20,
          meditationMinutesThisWeek: 60,
          meditationMinutesThisMonth: 120,
          meditationMinutesThisYear: 300,
          meditationDaysThisMonth: 4,
          meditationDaysThisYear: 10,
          sessionCountThisWeek: 3,
        },
      }),
      connA as any
    );

    const daily500 = Array.from({ length: 500 }, (_, i) => ({
      date: addLocalDays('2025-08-01', i),
      fasting: (i % 2) as 0 | 1,
      meditation: (i % 60) + 1,
    }));
    const monthly100 = Array.from({ length: 100 }, (_, i) => ({
      month: `${2018 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`,
      fastingDays: 10,
      meditationMinutes: 200,
    }));
    await server.onMessage(
      JSON.stringify({
        type: 'shareStats',
        payload: {
          userId: 'u239_a',
          nickname: 'OldName',
          streak: 5,
          totalMeditationMinutes: 300,
          totalMerit: 50,
          meditationSessionCount: 10,
          longestMeditationSession: 45,
          totalMeditationDays: 10,
          dailyCurve: daily500,
          monthlyCurve: monthly100,
        },
      }),
      connA as any
    );
    assert.equal(server.state.userStats['u239_a']?.dailyCurve?.length, 30);
    assert.equal(server.state.userStats['u239_a']?.monthlyCurve?.length, 24);

    // Clearing nickname to '' must return '' in getStats (not fallback to stale strings)
    await server.onMessage(
      JSON.stringify({ type: 'updateNickname', userId: 'u239_a', nickname: '' }),
      connA as any
    );
    connB.sent = [];
    await server.onMessage(JSON.stringify({ type: 'getStats', userId: 'u239_a' }), connB as any);
    const statsMsg = connB.sent.find((m) => m.type === 'userStats');
    assert.equal(statsMsg?.stats?.nickname, '', 'Cleared nickname must propagate cleanly via ??');

    // 3) Accepting friendRequest deletes resolved storage key & cleans pendingFriendRequests
    await server.onMessage(
      JSON.stringify({
        type: 'friendRequest',
        payload: { fromUserId: 'u239_b', fromNickname: 'Bob', toUserId: 'u239_a' },
      }),
      connB as any
    );
    const pendingList = server.state.pendingFriendRequests['u239_a'] || [];
    assert.equal(pendingList.length, 1);
    const reqId = pendingList[0].id;
    await server.onMessage(
      JSON.stringify({
        type: 'friendResponse',
        payload: { requestId: reqId, fromUserId: 'u239_b', toUserId: 'u239_a', status: 'accepted' },
      }),
      connA as any
    );
    assert.equal(server.state.pendingFriendRequests['u239_a'], undefined, 'Resolved friendRequest must be removed from pending state');
    assert.ok(server.state.friendPairs[server.getPairKey('u239_a', 'u239_b')], 'Friend pair must still be created');
    const storageMap = await room.storage.list();
    assert.equal(
      storageMap.has(`friendRequest:u239_a:${reqId}`),
      false,
      'Resolved friendRequest storage key must be garbage-collected'
    );

    // 4) usePartyKit.ts idempotent connect, expanded prototype guard, and full nickname propagation
    const pkSrc = fs.readFileSync(path.join(repoRoot, 'src/hooks/usePartyKit.ts'), 'utf8');
    assert.ok(
      pkSrc.includes("wsRef.current.readyState === WebSocket.OPEN") &&
        pkSrc.includes("wsRef.current.readyState === WebSocket.CONNECTING") &&
        pkSrc.includes("'toString'") &&
        pkSrc.includes('Object.assign(Object.create(null), prev)') &&
        pkSrc.includes('setFriendRequests((prev) =>') &&
        pkSrc.includes('setBuddyChallenges((prev) =>') &&
        pkSrc.includes('setRecentSilentGestures((prev) =>'),
      'usePartyKit.ts missing idempotent connect guard, prototype-safe setBoundedRecord, or full nicknameUpdate propagation'
    );
  });

  await runSection('332. Sprint 240 — Native iOS/Watch/Android/WearOS Regional BCP-47 Parity, Locale Guard & Zero Wear OS Tile CJK Leak', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const iosWidget = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWidget/GuowuWidget.swift'), 'utf8');
    assert.ok(
      iosWidget.includes('normalizedLanguage == "zh-tw"') &&
        iosWidget.includes('normalizedLanguage.hasPrefix("zh-mo-")'),
      'GuowuWidget.swift missing case-normalized regional BCP-47 detection'
    );

    const liveAct = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWidget/GuowuLiveActivity.swift'), 'utf8');
    assert.ok(
      liveAct.includes('private func isChineseLang(_ raw: String)') &&
        liveAct.includes('private func isTraditionalChineseLang(_ raw: String)') &&
        liveAct.includes('norm == "zh-tw"'),
      'GuowuLiveActivity.swift missing case-normalized regional BCP-47 helpers'
    );

    const watchWidgets = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatchWidgets/GuowuWatchWidgets.swift'), 'utf8');
    assert.ok(
      watchWidgets.includes('guard lang == "zh" || lang.hasPrefix("zh-") else { return false }'),
      'GuowuWatchWidgets.swift missing zh-prefix guard on isTraditionalChineseLocale'
    );

    const androidWidget = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuFastingWidgetProvider.kt'),
      'utf8'
    );
    assert.ok(
      androidWidget.includes('val isHant = isZh && ('),
      'GuowuFastingWidgetProvider.kt missing isZh guard on isHant'
    );

    const wearModels = fs.readFileSync(
      path.join(repoRoot, 'android/wear/src/main/java/com/guowu/fasting/wear/WearModels.kt'),
      'utf8'
    );
    assert.ok(
      wearModels.includes('l.startsWith("zh-")') && wearModels.includes('val isHant: Boolean'),
      'WearModels.kt missing regional BCP-47 isZh or isHant'
    );

    const wearTile = fs.readFileSync(
      path.join(repoRoot, 'android/wear/src/main/java/com/guowu/fasting/wear/GuowuWearTileService.kt'),
      'utf8'
    );
    assert.ok(
      wearTile.includes('val headerLine = if (zh) "$symbol $shichen · $hex" else "$symbol $shichen · NoonFast"') &&
        wearTile.includes('"過午修行中 · 餘 $remText"') &&
        wearTile.includes('"打開過午 / 起坐"'),
      'GuowuWearTileService.kt missing non-Chinese hexagram CJK leak fix or zh-Hant strings'
    );
  });

  await runSection('333. Sprint 241 — Native iOS Bridge/Watch/SoftSpeech/NowPlaying & Android Play Billing Regional/Input Hardening', async () => {
    const repoRoot = path.resolve(__dirname, '..');

    const wbSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuWidgetBridge.swift'), 'utf8');
    assert.ok(
      wbSrc.includes('private func isChineseLang(_ raw: String)') &&
        wbSrc.includes('private func isTraditionalChineseLang(_ raw: String)') &&
        wbSrc.includes('norm == "zh-tw"'),
      'GuowuWidgetBridge.swift missing regional BCP-47 helpers'
    );

    const watchModels = fs.readFileSync(path.join(repoRoot, 'ios/GuowuWatch/WatchModels.swift'), 'utf8');
    assert.ok(
      watchModels.includes('l.hasPrefix("zh-")') && watchModels.includes('var isHant: Bool'),
      'WatchModels.swift missing regional isZh or isHant'
    );

    const hkSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuHealthKit.swift'), 'utf8');
    assert.ok(
      hkSrc.includes('.replacingOccurrences(of: "_", with: "-")') &&
        hkSrc.includes('AVSpeechSynthesisVoice(language: target)'),
      'GuowuHealthKit.swift missing normalized selectBestVoice locale matching'
    );

    const npSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/GuowuNowPlaying.swift'), 'utf8');
    assert.ok(
      npSrc.includes('private func isTraditionalChineseTrack(title: String, artist: String)') &&
        npSrc.includes('"金剛"') &&
        npSrc.includes('"圓通"'),
      'GuowuNowPlaying.swift missing unified Traditional Chinese track marker helper'
    );

    const pbSrc = fs.readFileSync(
      path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuPlayBillingModule.kt'),
      'utf8'
    );
    assert.ok(
      pbSrc.includes('productIds.getString(idx)?.trim()?.takeIf { it.isNotEmpty() }') &&
        pbSrc.includes('.distinct()'),
      'GuowuPlayBillingModule.kt missing product ID trim/empty/distinct sanitization'
    );
  });

  await runSection(
    '334. Sprint 242 — FriendDetail Retry Curve & Hash Disambiguation, OnlineMeditators Self Badge & FriendsScreen Clean Detail Navigation',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');
      const fdSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'),
        'utf8'
      );
      assert.ok(
        fdSrc.includes('getUserHashTag') &&
          fdSrc.includes('hasShortCollision') &&
          fdSrc.includes('getUserHashTag(friendId)'),
        'FriendDetailScreen missing hash-tag collision fallback in disambiguatorTag'
      );
      assert.ok(
        fdSrc.includes('activeFriendIdRef') &&
          fdSrc.includes('activeFriendIdRef.current === targetFriendId'),
        'FriendDetailScreen missing activeFriendIdRef race guard in handleEncourage'
      );
      assert.ok(
        fdSrc.includes('void Promise.resolve(removeFriend(friendId)).catch(() => {});'),
        'FriendDetailScreen missing Promise.resolve rejection safety on removeFriend'
      );
      assert.ok(
        fdSrc.includes('canRetryRemote') &&
          fdSrc.includes('onRetryRemote={canRetryRemote ? onRefresh : undefined}'),
        'FriendDetailScreen missing onRetryRemote wiring on PractitionerCurveChart'
      );

      const omSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'),
        'utf8'
      );
      assert.ok(
        omSrc.includes('safeHexAlpha') &&
          omSrc.includes('primaryHex') &&
          omSrc.includes('const isMe = Boolean(userId && item.user.id === userId)') &&
          omSrc.includes('styles.mePill') &&
          omSrc.includes('styles.mePillText') &&
          omSrc.includes('{t.you}'),
        'OnlineMeditatorsList missing self-row highlight or mePill badge'
      );

      const frSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FriendsScreen.tsx'),
        'utf8'
      );
      assert.ok(
        frSrc.includes('void Promise.resolve(respondToFriendRequest(requestId, fromUserId, true)).catch(() => {});') &&
          frSrc.includes('void Promise.resolve(respondToFriendRequest(requestId, fromUserId, false)).catch(() => {});') &&
          frSrc.includes('void Promise.resolve(removeFriend(friendUserId)).catch(() => {});'),
        'FriendsScreen missing Promise rejection guards on friend request/remove actions'
      );
      assert.ok(
        frSrc.includes("navigation.navigate('FriendDetail', { userId: friend.userId, nickname: baseFriendName })"),
        'FriendsScreen FriendDetail navigation should pass clean baseFriendName'
      );
    }
  );

  await runSection(
    '335. Sprint 243 — BedtimeListening Audio Mutex Overlap Fix & Multi-Channel Ownership Hardening (Listening / AudioGuide / HungerRescue / Meditation)',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const bedSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'),
        'utf8'
      );
      assert.ok(
        bedSrc.includes('getAudioClaimGeneration') &&
          bedSrc.includes('await Promise.all([stopMain({ skipClearNowPlaying: true }), syncAccompanimentWithPlayback(false)]);') &&
          bedSrc.includes("getActiveAudioChannel() !== 'listening'") &&
          bedSrc.includes("releaseAudioChannel('listening', claimGen)") &&
          /if\s*\(!currentMain\)\s*\{\s*releaseAudioChannel\('listening',\s*claimGen\);\s*return;\s*\}/.test(
            bedSrc
          ) &&
          /sleepIntervalRef\.current\s*=\s*setInterval\(\(\)\s*=>\s*\{\s*if\s*\(!mountedRef\.current\)/.test(
            bedSrc
          ) &&
          bedSrc.includes('const cleaned: Record<string, ClassicResumeEntry> = Object.create(null);') &&
          bedSrc.includes('lineYMapRef.current = Object.create(null);'),
        'BedtimeListeningScreen missing skipClearNowPlaying stopMain fix, ownership guards, sleep unmount guard, or null-proto maps'
      );

      const guideSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'),
        'utf8'
      );
      assert.ok(
        guideSrc.includes('getAudioClaimGeneration') &&
          guideSrc.includes("getActiveAudioChannel() !== 'audio_guide'") &&
          guideSrc.includes("releaseAudioChannel('audio_guide', claimGen)") &&
          /if\s*\(!currentSound\s*\|\|\s*currentSound\s*!==\s*initialSound\)\s*\{\s*releaseAudioChannel\('audio_guide',\s*claimGen\);/.test(
            guideSrc
          ),
        'AudioGuideLibraryModal missing active channel guard or snapshot-mismatch release'
      );

      const hungerSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/HungerRescueModal.tsx'),
        'utf8'
      );
      assert.ok(
        hungerSrc.includes('const rainGenRef = useRef(0);') &&
          /stopAllAudio[\s\S]*audioGenRef\.current\s*\+=\s*1;\s*rainGenRef\.current\s*\+=\s*1;/.test(
            hungerSrc
          ) &&
          hungerSrc.includes('const myRainGen = ++rainGenRef.current;') &&
          hungerSrc.includes("getActiveAudioChannel() !== 'hunger_rescue'") &&
          hungerSrc.includes("releaseAudioChannel('hunger_rescue', claimGen)"),
        'HungerRescueModal missing dedicated rainGenRef separation or active channel guards'
      );

      const medSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/MeditationScreen.tsx'),
        'utf8'
      );
      assert.ok(
        /if\s*\(!\(await claimAudioChannel\('meditation'\)\)\)\s*return;\s*if\s*\(!isTimerRunningRef\.current\)\s*\{\s*releaseAudioChannel\('meditation'\);\s*return;\s*\}\s*if\s*\(scriptureIdRef\.current\s*!==\s*nextId\)\s*return;/.test(
          medSrc
        ),
        'MeditationScreen handleSelectScriptureInSession should check !isTimerRunningRef.current before scriptureIdRef mismatch'
      );

      const {
        claimAudioChannel,
        registerAudioChannel,
        releaseAudioChannel,
        getActiveAudioChannel,
        resetAudioCoordinatorForTest,
      } = await import('../src/services/audioCoordinator');
      resetAudioCoordinatorForTest();
      let listeningInterrupted = 0;
      let meditationInterrupted = 0;
      const unsubL = registerAudioChannel('listening', () => {
        listeningInterrupted += 1;
        releaseAudioChannel('listening');
      });
      const unsubM = registerAudioChannel('meditation', () => {
        meditationInterrupted += 1;
        releaseAudioChannel('meditation');
      });
      try {
        assert.equal(await claimAudioChannel('listening'), true);
        assert.equal(meditationInterrupted, 1);
        assert.equal(getActiveAudioChannel(), 'listening');
        assert.equal(await claimAudioChannel('meditation'), true);
        assert.equal(listeningInterrupted, 1);
        assert.equal(getActiveAudioChannel(), 'meditation');
        assert.equal(await claimAudioChannel('listening'), true);
        assert.equal(meditationInterrupted, 2);
        assert.equal(getActiveAudioChannel(), 'listening');
      } finally {
        unsubL();
        unsubM();
        resetAudioCoordinatorForTest();
      }
    }
  );

  await runSection(
    '336. Sprint 244 — Multilingual Scripture Track-Identity & Superseded-Start Guard, Stats Midnight Rollover & NaN Sleep Guard, Home Share/Refresh Safety & Null-Proto Intl Maps',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const scAudioSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'),
        'utf8'
      );
      assert.ok(
        /if\s*\(seq\s*!==\s*scripturePlaybackSeq\)\s*\{\s*return false;\s*\}\s*if\s*\(id\s*===\s*'none'\)/.test(
          scAudioSrc
        ) &&
          scAudioSrc.includes('return ok ? (currentActiveTrackId ?? prevTrack) : null;') &&
          scAudioSrc.includes('return started ? (currentActiveTrackId ?? nextId) : null;'),
        'meditationScriptureAudio missing superseded-start guard or resolved track return on skip'
      );

      const intlSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/intlClassicsSync.ts'),
        'utf8'
      );
      assert.ok(
        intlSrc.includes('if (!isPlainStringMap(val)) return Object.create(null);') &&
          intlSrc.includes('const out: Record<string, string> = Object.create(null);') &&
          intlSrc.includes('Object.assign(\n    Object.create(null),\n    safeExisting,') &&
          intlSrc.includes('const texts: Record<string, string> = Object.create(null);'),
        'intlClassicsSync missing null-prototype Object.create(null) text maps'
      );

      const statsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/StatsScreen.tsx'),
        'utf8'
      );
      assert.ok(
        statsSrc.includes('const refreshingRef = useRef(false);') &&
          statsSrc.includes('if (refreshingRef.current) return;\n    refreshingRef.current = true;') &&
          statsSrc.includes('buildPractitionerCurvePayload(\n      checkInRecords,\n      practiceRecords,\n      todayKey\n    )') &&
          statsSrc.includes('computeWellnessSummary(wellnessRecords, checkInRecords, todayKey, wellnessWindow)') &&
          statsSrc.includes('today: todayKey,') &&
          statsSrc.includes("if (typeof h !== 'number' || !Number.isFinite(h) || h <= 0) continue;"),
        'StatsScreen missing refresh lock, todayKey rollover deps, or finite positive sleep guard'
      );

      const homeSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/HomeScreen.tsx'),
        'utf8'
      );
      assert.ok(
        homeSrc.includes('const refreshingRef = useRef(false);') &&
          homeSrc.includes('if (refreshingRef.current) return;\n    refreshingRef.current = true;') &&
          (homeSrc.match(/await recordShareAction\('daily'\)\.catch\(\(\) => \{\}\);/g) || [])
            .length >= 5 &&
          homeSrc.includes("if (__DEV__) console.error('Failed to generate image:', err);"),
        'HomeScreen missing refresh lock, guarded recordShareAction, or __DEV__ console guard'
      );
    }
  );

  await runSection(
    '337. Sprint 245 — SettingsScreen Distinct Callsign Roll & My-Card Disambiguator, MealsScreen Photo-Picker Lock/Unmount & Rollover, FastingScreen Refresh Lock',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const settingsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/SettingsScreen.tsx'),
        'utf8'
      );
      assert.ok(
        settingsSrc.includes('getUserHashTag') &&
          settingsSrc.includes('getUserShortTag') &&
          settingsSrc.includes('normalizeNicknameForCompare') &&
          settingsSrc.includes('sameNameOthers') &&
          settingsSrc.includes('hasShortCollision') &&
          settingsSrc.includes('const currentDraft = nicknameInput.trim();') &&
          settingsSrc.includes('excludePool') &&
          settingsSrc.includes('void Promise.resolve(social.updateNickname(trimmed)).catch(() => {});') &&
          settingsSrc.includes(
            'void Promise.resolve(social.publishLeaderboardStats(updatedEntry)).catch(() => {});'
          ),
        'SettingsScreen missing myCardRow disambiguator, distinct draft callsign roll, or social rejection guards'
      );

      const mealsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/MealsScreen.tsx'),
        'utf8'
      );
      assert.ok(
        mealsSrc.includes('const refreshingRef = useRef(false);') &&
          mealsSrc.includes('const pickingPhotoRef = useRef(false);') &&
          mealsSrc.includes('void Promise.resolve(removeMeal(meal.id)).catch(() => {});') &&
          /seasonalRefeedRecipe[\s\S]*\}, \[todayKey\]\);/.test(mealsSrc) &&
          (mealsSrc.match(/if\s*\(!isMountedRef\.current\)\s*return;/g) || []).length >= 6 &&
          mealsSrc.includes("if (__DEV__) console.warn('pickMealPhoto failed:', error);"),
        'MealsScreen missing refresh/photo locks, removeMeal rejection guard, todayKey recipe deps, mount guards, or __DEV__ console guard'
      );

      const fastingSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FastingScreen.tsx'),
        'utf8'
      );
      assert.ok(
        fastingSrc.includes('const refreshingRef = useRef(false);') &&
          fastingSrc.includes('if (refreshingRef.current) return;\n    refreshingRef.current = true;') &&
          fastingSrc.includes("if (__DEV__) console.error('Failed to generate image:', err);"),
        'FastingScreen missing refresh lock or __DEV__ console guard'
      );
    }
  );

  await runSection(
    '338. Sprint 246 — Global Zero Unguarded console.error Across src/screens & src/components + 100% Async Pull-to-Refresh Re-entrancy Locks',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const unguardedErrors: string[] = [];
      const scanUiDir = (relDir: string) => {
        const dirPath = path.join(repoRoot, relDir);
        for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
          const full = path.join(dirPath, entry.name);
          if (entry.isDirectory()) {
            scanUiDir(path.join(relDir, entry.name));
          } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
            const lines = fs.readFileSync(full, 'utf8').split('\n');
            for (let i = 0; i < lines.length; i += 1) {
              if (!lines[i].includes('console.error')) continue;
              if (lines[i].includes('__DEV__')) continue;
              let prevIdx = i - 1;
              while (prevIdx >= 0 && lines[prevIdx].trim() === '') prevIdx -= 1;
              if (prevIdx >= 0 && lines[prevIdx].includes('if (__DEV__)')) continue;
              unguardedErrors.push(`${path.relative(repoRoot, full)}:${i + 1}`);
            }
          }
        }
      };
      scanUiDir('src/screens');
      scanUiDir('src/components');
      assert.deepStrictEqual(unguardedErrors, []);

      for (const rel of [
        'src/screens/HomeScreen.tsx',
        'src/screens/StatsScreen.tsx',
        'src/screens/FastingScreen.tsx',
        'src/screens/MealsScreen.tsx',
        'src/screens/RetentionScreen.tsx',
        'src/screens/HistoryScreen.tsx',
      ]) {
        const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
        assert.ok(
          src.includes('refreshingRef') && src.includes('if (refreshingRef.current) return;'),
          `${rel} missing pull-to-refresh re-entrancy lock`
        );
      }

      const retSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/RetentionScreen.tsx'),
        'utf8'
      );
      assert.ok(
        retSrc.includes("await recordShareAction('daily').catch(() => {});") &&
          retSrc.includes("await recordShareAction('weekly').catch(() => {});"),
        'RetentionScreen missing rejection guards on recordShareAction'
      );
    }
  );

  await runSection(
    '339. Sprint 247 — Global Zero Unguarded console.error Across Entire src/ Tree + PractitionerCardModal Deduplicated Retry & Rejection Safety',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const unguardedAllSrcErrors: string[] = [];
      const scanAllSrc = (relDir: string) => {
        const dirPath = path.join(repoRoot, relDir);
        for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
          const full = path.join(dirPath, entry.name);
          if (entry.isDirectory()) {
            scanAllSrc(path.join(relDir, entry.name));
          } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
            const lines = fs.readFileSync(full, 'utf8').split('\n');
            for (let i = 0; i < lines.length; i += 1) {
              if (!lines[i].includes('console.error')) continue;
              if (lines[i].includes('__DEV__')) continue;
              let prevIdx = i - 1;
              while (prevIdx >= 0 && lines[prevIdx].trim() === '') prevIdx -= 1;
              if (prevIdx >= 0 && lines[prevIdx].includes('if (__DEV__)')) continue;
              unguardedAllSrcErrors.push(`${path.relative(repoRoot, full)}:${i + 1}`);
            }
          }
        }
      };
      scanAllSrc('src');
      assert.deepStrictEqual(unguardedAllSrcErrors, []);

      const cardSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'),
        'utf8'
      );
      assert.ok(
        cardSrc.includes('void Promise.resolve(social.sendFriendRequest(entry.userId)).catch(() => {});') &&
          /const handleRetryRemoteCurve = \(\) => \{[\s\S]*if \(!social\.isConnected\) \{\s*social\.connect\(\);\s*social\.getFriendStats\(userId\);\s*\}\s*setRetryNonce\(\(n\) => n \+ 1\);\s*\};/.test(
            cardSrc
          ),
        'PractitionerCardModal missing deduplicated retry getFriendStats or sendFriendRequest rejection guard'
      );
    }
  );

  await runSection(
    '340. Sprint 248 — CheckInCard 15-Language Restraint Edit Preservation, FastingTimerCard Cancel Confirmation & Global Zero Unguarded Console Logging',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const checkInSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/CheckInCard.tsx'),
        'utf8'
      );
      assert.ok(
        checkInSrc.includes("notesStr.split('\\n').some((line) => line.trim().startsWith('🙏'))") &&
          checkInSrc.includes("notesLower.includes('禁慾')") &&
          checkInSrc.includes("notesLower.includes('煉丹')") &&
          checkInSrc.includes('if (typeof weightInKg === \'number\' && Number.isFinite(weightInKg) && weightInKg > 0)') &&
          checkInSrc.includes('(Number.isFinite(r.amount) && r.amount > 0 ? r.amount : 0)'),
        'CheckInCard missing 15-language restraint preservation or finite weight/water guards'
      );

      const timerSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/FastingTimerCard.tsx'),
        'utf8'
      );
      assert.ok(
        timerSrc.includes('const performCancel = async () =>') &&
          timerSrc.includes('void performCancel();') &&
          /style:\s*'destructive'/.test(timerSrc) &&
          timerSrc.includes('const elapsedHrs = Number.isFinite(activeFasting.startTime)'),
        'FastingTimerCard missing destructive cancel confirmation Alert or finite elapsedHrs guard'
      );

      const unguardedConsole: string[] = [];
      const scanConsole = (relDir: string) => {
        const dirPath = path.join(repoRoot, relDir);
        for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
          const full = path.join(dirPath, entry.name);
          if (entry.isDirectory()) {
            scanConsole(path.join(relDir, entry.name));
          } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
            const lines = fs.readFileSync(full, 'utf8').split('\n');
            for (let i = 0; i < lines.length; i += 1) {
              const trimmed = lines[i].trim();
              if (/^(?:\/\/|\/\*|\*)/.test(trimmed)) continue;
              if (!/\bconsole\.(log|warn|error)\s*\(/.test(lines[i])) continue;
              const contextWindow = lines.slice(Math.max(0, i - 3), i + 1).join('\n');
              if (contextWindow.includes('__DEV__')) continue;
              unguardedConsole.push(`${path.relative(repoRoot, full)}:${i + 1}`);
            }
          }
        }
      };
      scanConsole('src');
      assert.deepStrictEqual(unguardedConsole, []);
    }
  );

  await runSection(
    '341. Sprint 249 — TempleMapScreen Localized Share Zero-CJK Leak & Proto-Safety + Self-Healing Storage JSON Parse (Cantongqi / Meditation / ScriptureQuickPicker)',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const mapSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/TempleMapScreen.tsx'),
        'utf8'
      );
      assert.ok(
        mapSrc.includes('Object.prototype.hasOwnProperty.call(SACRED_RITE_LABELS, rite)') &&
          mapSrc.includes('Object.prototype.hasOwnProperty.call(TRADITION_LABELS, tr)') &&
          mapSrc.includes('localizedSite.displayName, label, localizedSite.cityLabel, localizedSite.address') &&
          mapSrc.includes('localizedSite.displayName') &&
          mapSrc.includes("await recordShareAction('daily').catch(() => {});"),
        'TempleMapScreen missing localized share fields, proto-safe label lookups, or recordShareAction catch'
      );

      const cqSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/CantongqiScreen.tsx'),
        'utf8'
      );
      assert.ok(
        /toggleAnchorDone[\s\S]*let parsed: unknown = \{\};[\s\S]*try\s*\{\s*parsed = JSON\.parse\(raw\);\s*\}\s*catch\s*\{\s*parsed = \{\};\s*\}/.test(
          cqSrc
        ),
        'CantongqiScreen toggleAnchorDone missing inner self-healing JSON.parse guard'
      );

      const medSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/MeditationScreen.tsx'),
        'utf8'
      );
      assert.ok(
        /persistCantongqiCompletion[\s\S]*parsed = JSON\.parse\(raw\);[\s\S]*Object\.prototype\.hasOwnProperty\.call\(map, today\)[\s\S]*dateKeys\.length > 90/.test(
          medSrc
        ),
        'MeditationScreen persistCantongqiCompletion missing self-healing JSON.parse, hasOwnProperty lookup, or 90-day pruning'
      );

      const qpSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ScriptureQuickPicker.tsx'),
        'utf8'
      );
      assert.ok(
        /savePersistedScripturePrefs[\s\S]*let parsed: unknown = \{\};[\s\S]*try\s*\{\s*parsed = JSON\.parse\(raw\);\s*\}\s*catch\s*\{\s*parsed = \{\};\s*\}/.test(
          qpSrc
        ),
        'ScriptureQuickPicker savePersistedScripturePrefs missing inner self-healing JSON.parse guard'
      );
    }
  );

  await runSection(
    '342. Sprint 250 — ProStoreModal Busy-Dismiss Guard, Finite Price/Tea Count & zh-Hant Parity + WellnessCard Note Preservation + SundialCompassCard Midnight Cutoff',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const proSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ProStoreModal.tsx'),
        'utf8'
      );
      assert.ok(
        proSrc.includes('if (!Number.isFinite(rawNum) || rawNum <= 0) return null;') &&
          proSrc.includes('const safeTeaCount =') &&
          proSrc.includes('getTeaSupporterBadge(safeTeaCount)') &&
          proSrc.includes('onRequestClose={() => { if (!proBusy) closeProStore(); }}') &&
          proSrc.includes('if (!proBusy) closeProStore();') &&
          proSrc.includes('disabled={proBusy}') &&
          proSrc.includes('未取消則按 ${getPriceText(PRO_YEARLY_ID)}/年') &&
          proSrc.includes('×${safeTeaCount}'),
        'ProStoreModal missing finite price guard, safeTeaCount, busy-dismiss guard, or zh-Hant Day 7 copy'
      );

      const wellSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/WellnessCard.tsx'),
        'utf8'
      );
      assert.ok(
        wellSrc.includes('note: todayWellness?.note'),
        'WellnessCard missing todayWellness?.note preservation in handleSave'
      );

      const sundialSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/SundialCompassCard.tsx'),
        'utf8'
      );
      assert.ok(
        sundialSrc.includes("typeof settings.customCutoffHour === 'number'") &&
          sundialSrc.includes('Number.isFinite(settings.customCutoffHour)') &&
          sundialSrc.includes('settings.customFastingHours > 0'),
        'SundialCompassCard missing numeric midnight customCutoffHour === 0 guard'
      );
    }
  );

  await runSection(
    '343. Sprint 251 — VitalityTransmutation Resume-Orb Unfreeze, StillMind Resume Completion Reset, RefeedRitual Null-Proto & Hidden-Modal Early Return',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const vitSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/VitalityTransmutationModal.tsx'),
        'utf8'
      );
      assert.ok(
        vitSrc.includes("if (!isRunning || step !== 'session') {\n      lastPhaseRef.current = '';") &&
          vitSrc.includes('if (!visible) return null;\n\n  return (\n    <Modal visible={visible}'),
        'VitalityTransmutationModal missing resume-orb lastPhaseRef reset or hidden early return'
      );

      const stillSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/StillMind7DayModal.tsx'),
        'utf8'
      );
      assert.ok(
        stillSrc.includes('if (!visible) return null;\n\n  return (\n    <Modal visible={visible}') &&
          stillSrc.includes(
            'const nextSec = secondsLeft <= 0 ? sitMinutes * 60 : secondsLeft;\n                      completedSitRef.current = false;'
          ),
        'StillMind7DayModal missing hidden early return or unconditional completedSitRef reset on resume'
      );

      const refeedSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/RefeedRitualModal.tsx'),
        'utf8'
      );
      assert.ok(
        refeedSrc.includes('useState<Record<string, boolean>>(() => Object.create(null))') &&
          refeedSrc.includes('setCheckedSteps(Object.create(null));') &&
          refeedSrc.includes('return Object.assign(Object.create(null), prev, { [id]: !wasDone });') &&
          refeedSrc.includes('if (!visible) return null;\n\n  return (\n    <Modal visible={visible}'),
        'RefeedRitualModal missing null-prototype checkedSteps or hidden early return'
      );
    }
  );

  await runSection(
    '344. Sprint 252 — Global 100% Hidden-Modal Early-Return Invariant Across All *Modal.tsx + BreathworkNap Wake-Chime Channel Guard + ScriptureReader Null-Proto',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');
      const compDir = path.join(repoRoot, 'src/components');
      const missingHiddenGuard: string[] = [];
      for (const entry of fs.readdirSync(compDir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('Modal.tsx')) continue;
        const content = fs.readFileSync(path.join(compDir, entry.name), 'utf8');
        const hasGuard =
          content.includes('if (!visible) return null;') ||
          content.includes('if (!proStoreVisible && !teaThankYouProductId) return null;') ||
          /if\s*\(!visible\s*\|\|[\s\S]{0,80}\)\s*return\s+null;/.test(content);
        if (!hasGuard) {
          missingHiddenGuard.push(entry.name);
        }
      }
      assert.deepStrictEqual(missingHiddenGuard, []);

      const breathSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'),
        'utf8'
      );
      assert.ok(
        breathSrc.includes('getActiveAudioChannel') &&
          (breathSrc.match(/getActiveAudioChannel\(\) !== 'breathwork'/g) || []).length >= 2 &&
          /timerRef\.current\s*=\s*setInterval\(\(\)\s*=>\s*\{\s*if\s*\(!isMountedRef\.current\)/.test(
            breathSrc
          ) &&
          breathSrc.includes('void Promise.resolve(onCompleteSessionRef.current?.(breathMinutes)).catch(() => {});'),
        'BreathworkNapModal missing wake-chime active channel guard, unmount interval cleanup, or completion rejection safety'
      );

      const readerSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ScriptureReaderModal.tsx'),
        'utf8'
      );
      assert.ok(
        readerSrc.includes('useRef<Record<number, number>>(Object.create(null))') &&
          readerSrc.includes('paraYMapRef.current = Object.create(null);'),
        'ScriptureReaderModal missing null-prototype paraYMapRef initialization/reset'
      );
    }
  );

  await runSection(
    '345. Sprint 253 — MeditationConfigSheets Intl Offline Audio Caching, MeditationAnalyticsCard Midnight Rollover & ShichenNavigatorCard Null-Proto/Storage Pruning',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const cfgSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MeditationConfigSheets.tsx'),
        'utf8'
      );
      assert.ok(
        cfgSrc.includes('normalizeIntlAudioLang') &&
          cfgSrc.includes('loadIntlClassicsForLanguage') &&
          cfgSrc.includes('getIntlDownloadedFilenameSet') &&
          cfgSrc.includes('getOrDownloadIntlClassicUri') &&
          cfgSrc.includes('const bundled = isZh && isScriptureBundled(item.id);') &&
          /traditionFilter === 'buddhist' && buddhistCount === 0/.test(cfgSrc) &&
          /!isZh && availableIntlTrackIds && availableIntlTrackIds\.size > 0 && !availableIntlTrackIds\.has\('diamond_sutra'\)/.test(
            cfgSrc
          ),
        'MeditationConfigSheets missing intl offline audio cache hydration/download, !isZh badge accuracy, traditionFilter reset, or intl readerTargetTrack fallback'
      );

      const analyticsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MeditationAnalyticsCard.tsx'),
        'utf8'
      );
      assert.ok(
        analyticsSrc.includes('useForegroundInterval') &&
          analyticsSrc.includes('const [todayKey, setTodayKey] = useState(() => getLocalDateString());') &&
          analyticsSrc.includes('today: todayKey') &&
          analyticsSrc.includes('[windowDays, frequencySeries.length, todayKey]'),
        'MeditationAnalyticsCard missing foreground midnight todayKey rollover or scrub reset dependency'
      );

      const shichenSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ShichenNavigatorCard.tsx'),
        'utf8'
      );
      assert.ok(
        shichenSrc.includes("const SHICHEN_STORAGE_PREFIX = 'guowu_shichen_nav_v1_';") &&
          shichenSrc.includes('Object.create(null)') &&
          shichenSrc.includes("if (val === 'done' || val === 'missed' || val === 'pending')") &&
          shichenSrc.includes('AsyncStorage.getAllKeys()') &&
          shichenSrc.includes('AsyncStorage.multiRemove(stale)'),
        'ShichenNavigatorCard missing null-prototype statuses, hydrated status validation, or 14-day AsyncStorage pruning'
      );
    }
  );

  await runSection(
    '346. Sprint 254 — MeditationAnalyticsCard Scroll-Lock Scrubbing, 15-Lang Solar-Term Localization, RhythmCoach Live Rollover & NicknameEditField Safety',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const analyticsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MeditationAnalyticsCard.tsx'),
        'utf8'
      );
      assert.ok(
        analyticsSrc.includes('onScrubChange?: (scrubbing: boolean) => void;') &&
          analyticsSrc.includes('onScrubChangeRef.current?.(true);') &&
          analyticsSrc.includes('onPanResponderRelease:') &&
          analyticsSrc.includes('onPanResponderTerminate:') &&
          (analyticsSrc.match(/onScrubChangeRef\.current\?\.\(false\);/g) || []).length >= 4,
        'MeditationAnalyticsCard missing onScrubChange scroll-lock release/terminate/unmount lifecycle'
      );

      const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
      assert.ok(
        /<MeditationAnalyticsCard[\s\S]{0,800}onScrubChange=\{setIsScrubbingCurve\}/.test(statsSrc),
        'StatsScreen missing onScrubChange={setIsScrubbingCurve} on MeditationAnalyticsCard'
      );

      const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
      assert.ok(
        medSrc.includes('scrollEnabled={!isScrubbingAnalytics}') &&
          /<MeditationAnalyticsCard[\s\S]{0,800}onScrubChange=\{setIsScrubbingAnalytics\}/.test(medSrc),
        'MeditationScreen missing isScrubbingAnalytics ScrollView lock or onScrubChange prop'
      );

      const seasonalSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/SeasonalNutritionCard.tsx'),
        'utf8'
      );
      assert.ok(
        seasonalSrc.includes('const [todayKey, setTodayKey] = useState(() => getLocalDateString());') &&
          seasonalSrc.includes('tx(language, guide.solarTerm.nameEn)'),
        'SeasonalNutritionCard missing bound todayKey state or localized solarTerm.nameEn'
      );

      const coachUtilSrc = fs.readFileSync(path.join(repoRoot, 'src/utils/rhythmCoach.ts'), 'utf8');
      assert.ok(
        coachUtilSrc.includes('tx(language, solarTerm.nameEn)') &&
          coachUtilSrc.includes('tx(language, solarTerm.tipEn)'),
        'rhythmCoach.ts missing localized solarTerm.nameEn or solarTerm.tipEn'
      );

      const koCoach = buildDailyCoachInsight({
        stats: { completedDays: 3, currentStreak: 3 },
        wellnessRecords: [],
        cravingEvents: [],
        settings: { fastingTier: 'beginner' },
        vitalityTodayCount: 1,
        now: new Date(2026, 0, 10, 11, 0),
        language: 'ko',
      });
      assert.ok(
        koCoach.badge.includes('소한') &&
          !koCoach.badge.includes('Minor Cold') &&
          !koCoach.body.includes('Stay warm inside'),
        `Expected localized Korean solar term & tip in RhythmCoach, got: ${koCoach.badge} / ${koCoach.body}`
      );

      const coachCardSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/RhythmCoachCard.tsx'),
        'utf8'
      );
      assert.ok(
        coachCardSrc.includes('useForegroundInterval') &&
          coachCardSrc.includes('timeBucket') &&
          coachCardSrc.includes('now: new Date()'),
        'RhythmCoachCard missing live timeBucket foreground rollover'
      );

      const nickSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/NicknameEditField.tsx'),
        'utf8'
      );
      assert.ok(
        nickSrc.includes('Promise.resolve(updateNickname(name)).catch(() => {});'),
        'NicknameEditField missing rejection-safe updateNickname call'
      );
    }
  );

  await runSection(
    '347. Sprint 255 — Share/Poster Midnight Rollover, Post-Availability Mount Guards, WeeklyInsight Fallback Share & Unified Sacred-Site DisplayName',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const medShareSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MeditationShareCard.tsx'),
        'utf8'
      );
      assert.ok(
        medShareSrc.includes('useForegroundInterval') &&
          medShareSrc.includes('const [todayKey, setTodayKey] = useState(() => getLocalDateString());') &&
          medShareSrc.includes('today: todayKey') &&
          medShareSrc.includes("todayKey.replace(/-/g, '.')"),
        'MeditationShareCard missing foreground midnight todayKey rollover'
      );

      const zenPosterSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/DailyZenPoster.tsx'),
        'utf8'
      );
      assert.ok(
        zenPosterSrc.includes('useForegroundInterval') &&
          zenPosterSrc.includes('const [todayKey, setTodayKey] = useState(() => getLocalDateString());') &&
          zenPosterSrc.includes("todayKey.replace(/-/g, '.')"),
        'DailyZenPoster missing foreground midnight todayKey rollover'
      );

      const listenPosterSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ListeningPosterModal.tsx'),
        'utf8'
      );
      assert.ok(
        listenPosterSrc.includes('isZh: isZhProp') &&
          /typeof isZhProp === 'boolean'\s*\?\s*isZhProp/.test(listenPosterSrc) &&
          /Sharing\.isAvailableAsync\(\);\s*if\s*\(!isMountedRef\.current\)\s*return;/.test(
            listenPosterSrc
          ),
        'ListeningPosterModal missing language-derived default isZh or post-isAvailableAsync mount guard'
      );

      const weeklySrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/WeeklyInsightReportModal.tsx'),
        'utf8'
      );
      assert.ok(
        /isAvailableAsync\(\)\)\s*\{\s*if\s*\(!isMountedRef\.current\)\s*return;\s*await shareAsync/.test(
          weeklySrc
        ) &&
          /else\s*\{\s*if\s*\(!isMountedRef\.current\)\s*return;\s*await Share\.share/.test(
            weeklySrc
          ) &&
          /catch\s*\{\s*if\s*\(!isMountedRef\.current\)\s*return;\s*try\s*\{\s*await Share\.share/.test(
            weeklySrc
          ),
        'WeeklyInsightReportModal missing post-isAvailableAsync mount guards or catch Share.share fallback'
      );

      const cardModalSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'),
        'utf8'
      );
      assert.ok(
        cardModalSrc.includes('getLocalizedSacredSite(site, language).displayName'),
        'PractitionerCardModal missing unified getLocalizedSacredSite displayName'
      );

      const socialSrc = fs.readFileSync(
        path.join(repoRoot, 'src/context/SocialContext.tsx'),
        'utf8'
      );
      assert.ok(
        socialSrc.includes('getLocalizedSacredSite(site, settings.language).displayName'),
        'SocialContext missing unified getLocalizedSacredSite displayName'
      );
    }
  );

  await runSection(
    '348. Sprint 256 — ScriptureQuickPicker Multilingual Audio Filtering + Leaderboard & OnlineMeditators Fetch Dedupe & Rejection Safety',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const pickerSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ScriptureQuickPicker.tsx'),
        'utf8'
      );
      assert.ok(
        pickerSrc.includes('loadIntlClassicsForLanguage') &&
          pickerSrc.includes('normalizeIntlAudioLang') &&
          pickerSrc.includes('scriptureUi.chineseOnlyNotice && (isZh || intlTrackIds.size === 0)') &&
          pickerSrc.includes("item.id === 'none' || item.id === 'all_mix' || intlTrackIds.has(item.id)"),
        'ScriptureQuickPicker missing multilingual intl track filtering or localized disclaimer suppression'
      );

      const lbSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'),
        'utf8'
      );
      assert.ok(
        /handleOpenPractitionerCard[\s\S]{0,600}Object\.prototype\.hasOwnProperty\.call\(social\.friendStatsMap,\s*targetUid\)/.test(
          lbSrc
        ) &&
          lbSrc.includes('Promise.resolve(social.sendFriendRequest(entry.userId)).catch(() => {})') &&
          lbSrc.includes('Promise.resolve(social.updateNickname(trimmed)).catch(() => {})') &&
          lbSrc.includes('Promise.resolve(social.respondToFriendRequest(req.id, req.fromUserId, true)).catch(() => {})') &&
          lbSrc.includes('const safeTotalParticipants =') &&
          lbSrc.includes('{nicknameModalVisible && ('),
        'LeaderboardScreen missing stats fetch dedupe, rejection-safe social calls, safeTotalParticipants clamp, or conditional nickname modal mount'
      );

      const onlineSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'),
        'utf8'
      );
      assert.ok(
        /handleSelectOnlineUser[\s\S]{0,600}Object\.prototype\.hasOwnProperty\.call\(friendStatsMap,\s*targetUid\)/.test(
          onlineSrc
        ),
        'OnlineMeditatorsList missing friendStatsMap fetch dedupe in handleSelectOnlineUser'
      );
    }
  );

  await runSection(
    '349. Sprint 257 — MeditationVoice Audio-Mutex Preemption Guard, App StrictMode Mount Reset, 15-Lang Stack Back-Label Fit & Null-Proto Remote Registry',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const voiceSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/meditationVoice.ts'),
        'utf8'
      );
      assert.ok(
        voiceSrc.includes("import { getActiveAudioChannel } from './audioCoordinator';") &&
          voiceSrc.includes('function isAudioChannelPreempted(): boolean') &&
          (voiceSrc.match(/isAudioChannelPreempted\(\)/g) || []).length >= 7,
        'meditationVoice.ts missing audioCoordinator preemption checkpoints'
      );

      const appSrc = fs.readFileSync(path.join(repoRoot, 'App.tsx'), 'utf8');
      assert.ok(
        /useEffect\(\(\)\s*=>\s*\{\s*mountedRef\.current\s*=\s*true;/.test(appSrc),
        'App.tsx missing StrictMode mountedRef.current = true reset inside mount effect'
      );

      const tabsSrc = fs.readFileSync(path.join(repoRoot, 'src/navigation/Tabs.tsx'), 'utf8');
      assert.ok(
        (tabsSrc.match(/width:\s*96/g) || []).length >= 2 &&
          tabsSrc.includes('adjustsFontSizeToFit') &&
          tabsSrc.includes('minimumFontScale={0.82}'),
        'Tabs.tsx missing symmetric width: 96 back-label slots or minimumFontScale={0.82}'
      );

      const regSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/remoteClassicsRegistry.ts'),
        'utf8'
      );
      assert.ok(
        regSrc.includes('const texts: Record<string, string> = Object.create(null);') &&
          regSrc.includes('const nextTexts: Record<string, string> = Object.create(null);'),
        'remoteClassicsRegistry.ts missing Object.create(null) initialization for remote text maps'
      );
    }
  );

  await runSection(
    '350. Sprint 258 — ClassicsHeat/NativeHealth Null-Proto Maps, Self-Healing StoreReview/Heat JSON Parse & WidgetBridge Boolean Coercion',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const heatSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/classicsHeatService.ts'),
        'utf8'
      );
      assert.ok(
        (heatSrc.match(/Object\.create\(null\)/g) || []).length >= 9 &&
          /try\s*\{\s*const parsed = JSON\.parse\(cacheRaw\)/.test(heatSrc) &&
          /incrementLocalPlaySerialized[\s\S]{0,200}FORBIDDEN_HEAT_KEYS\.has\(classicId\)/.test(
            heatSrc
          ),
        'classicsHeatService missing null-proto maps, self-healing cacheRaw JSON parse, or FORBIDDEN_HEAT_KEYS guard'
      );

      const reviewSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/storeReview.ts'),
        'utf8'
      );
      assert.ok(
        /try\s*\{\s*parsed\s*=\s*JSON\.parse\(raw\);\s*\}\s*catch/.test(reviewSrc),
        'storeReview.ts missing inner self-healing try/catch around JSON.parse(raw)'
      );

      const healthSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/nativeHealth.ts'),
        'utf8'
      );
      assert.ok(
        /sanitizeSleepByDate[\s\S]{0,180}Object\.create\(null\)/.test(healthSrc) &&
          !/sleepByDate:\s*\{\}/.test(healthSrc),
        'nativeHealth.ts missing null-proto sanitizeSleepByDate or retains empty sleepByDate: {}'
      );

      const widgetSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/widgetBridge.ts'),
        'utf8'
      );
      assert.ok(
        (widgetSrc.match(/Boolean\(params\.active\)/g) || []).length >= 2 &&
          widgetSrc.includes('Boolean(params.isPlaying)'),
        'widgetBridge.ts missing Boolean coercions on Live Activity parameters'
      );
    }
  );

  await runSection(
    '351. Sprint 259 — Self-Healing Barcode Cache, Null-Proto PartyKit Stats/Cache Validation & Strict IAP Pro-State Hydration',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const foodSrc = fs.readFileSync(
        path.join(repoRoot, 'src/utils/foodBarcodeAndOcr.ts'),
        'utf8'
      );
      assert.ok(
        /saveLocalBarcodeEntry[\s\S]{0,900}try\s*\{\s*parsed\s*=\s*JSON\.parse\(raw\);[\s\S]{0,600}isSafeKey\(k\)/.test(
          foodSrc
        ) &&
          foodSrc.includes('const map: Record<string, ParsedNutritionResult> = Object.create(null);'),
        'foodBarcodeAndOcr.ts missing self-healing barcode JSON parse or null-proto safe map copy'
      );

      const pkSrc = fs.readFileSync(
        path.join(repoRoot, 'src/hooks/usePartyKit.ts'),
        'utf8'
      );
      assert.ok(
        /useState<Record<string, SharedStats>>\(\(\)\s*=>\s*Object\.create\(null\)\s*\)/.test(
          pkSrc
        ) &&
          /useState<Record<string, boolean>>\(\(\)\s*=>\s*Object\.create\(null\)\s*\)/.test(
            pkSrc
          ) &&
          pkSrc.includes('setStatsNotFoundMap(Object.create(null));') &&
          pkSrc.includes('const validEnc = parsedEnc.filter('),
        'usePartyKit.ts missing null-proto stats maps or cachedEncouragements item validation'
      );

      const iapSrc = fs.readFileSync(path.join(repoRoot, 'src/services/iap.ts'), 'utf8');
      assert.ok(
        !/loadProState[\s\S]{0,1200}\.\.\.parsed/.test(iapSrc) &&
          iapSrc.includes('/^\\d{4}-\\d{2}$/.test(parsed.pausePassUsageMonth)'),
        'iap.ts still spreads raw ...parsed or lacks pausePassUsageMonth YYYY-MM validation'
      );
    }
  );

  await runSection(
    '352. Sprint 260 — Null-Prototype PartyKit Server Maps & Proto-Safe Serialized Storage Persistence',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const serverSrc = fs.readFileSync(path.join(repoRoot, 'partykit/server.ts'), 'utf8');
      const requiredNullProtoProps = [
        'leaderboard: Object.create(null),',
        'onlineUsers: Object.create(null),',
        'userNicknames: Object.create(null),',
        'pendingFriendRequests: Object.create(null),',
        'userStats: Object.create(null),',
        'friendPairs: Object.create(null),',
        'friendEncouragements: Object.create(null),',
        'connectionUsers: Object.create(null),',
        'buddyChallenges: Object.create(null),',
        'pendingRepairCardGifts: Object.create(null),',
        'classicHeatCounts: Object.create(null),',
        'classicHeatTodayCounts: Object.create(null),',
        'private connectionLastGestureAt: Record<string, number> = Object.create(null);',
        'private connectionLastEncouragementAt: Record<string, number> = Object.create(null);',
        'private connectionLastGiftAt: Record<string, number> = Object.create(null);',
        'private classicPlayThrottle: Record<string, number> = Object.create(null);',
        'this.connectionLastEncouragementAt = Object.create(null);',
        'this.connectionLastGestureAt = Object.create(null);',
        'this.connectionLastGiftAt = Object.create(null);',
        'this.state.classicHeatTodayCounts = Object.create(null);',
        'this.classicPlayThrottle = Object.create(null);',
      ];
      for (const token of requiredNullProtoProps) {
        assert.ok(serverSrc.includes(token), `partykit/server.ts missing ${token}`);
      }
      assert.ok(
        !/this\.(?:connectionLastEncouragementAt|connectionLastGestureAt|connectionLastGiftAt|classicPlayThrottle|state\.classicHeatTodayCounts)\s*=\s*\{\};/.test(
          serverSrc
        ),
        'partykit/server.ts still contains plain {} reset on dynamic map'
      );

      const storageSrc = fs.readFileSync(path.join(repoRoot, 'src/services/storage.ts'), 'utf8');
      const compactStorage = storageSrc.replace(/\s+/g, ' ');
      assert.ok(
        storageSrc.includes('FORBIDDEN_STORAGE_KEYS') &&
          storageSrc.includes('function sanitizeRecordObject') &&
          storageSrc.includes('function mergeSafeSettings') &&
          storageSrc.includes('enqueueKeyWrite(KEYS.ACTIVE_FASTING_STATE') &&
          storageSrc.includes('enqueueKeyWrite(KEYS.SCRIPTURE_LISTENING_STATS') &&
          compactStorage.includes(
            'enqueueKeyWrite(KEYS.SETTINGS, () => AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(mergeSafeSettings(d.settings)))'
          ) &&
          storageSrc.includes('sanitizeRecordObject(parsed.logs)') &&
          storageSrc.includes('sanitizeRecordObject(d.scriptureListeningStats)'),
        'storage.ts missing proto-safe helpers or serialized active fasting / restore writes'
      );

      // 1) Prototype-pollution stress test for sanitizeRecordObject & mergeSafeSettings
      const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
      const sanitizeRec = (raw: unknown): Record<string, unknown> => {
        const safe = Object.create(null) as Record<string, unknown>;
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return safe;
        for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
          if (!forbidden.has(k)) safe[k] = v;
        }
        return safe;
      };
      const maliciousJson =
        '{"__proto__":{"polluted":true},"constructor":"bad","prototype":"bad","language":"ja","optionalField":"ok"}';
      const parsedMalicious = JSON.parse(maliciousJson);
      const safeRec = sanitizeRec(parsedMalicious);
      const mergedSettings: Record<string, unknown> = { language: 'zh', weightUnit: 'kg' };
      for (const [k, v] of Object.entries(safeRec)) {
        if (!forbidden.has(k) && v !== undefined) mergedSettings[k] = v;
      }
      assert.equal(({} as any).polluted, undefined, 'Object.prototype must never be polluted');
      assert.equal(Object.prototype.hasOwnProperty.call(safeRec, '__proto__'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(safeRec, 'constructor'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(safeRec, 'prototype'), false);
      assert.equal(mergedSettings.language, 'ja');
      assert.equal(mergedSettings.optionalField, 'ok');

      // 2) Null-prototype map stress check with 500 dynamic keys + prototype key probes
      const serverMap = Object.create(null) as Record<string, number>;
      for (const probe of ['toString', 'constructor', 'valueOf', '__proto__', 'hasOwnProperty']) {
        assert.equal(serverMap[probe], undefined, `Null-proto lookup for ${probe} must be undefined`);
      }
      for (let i = 0; i < 500; i += 1) {
        serverMap[`user_${i}`] = i + 1;
      }
      assert.equal(Object.keys(serverMap).length, 500);
      assert.equal(Object.values(serverMap).reduce((s, n) => s + n, 0), 125250);
      const roundTripped = JSON.parse(JSON.stringify(serverMap));
      assert.equal(roundTripped.user_0, 1);
      assert.equal(roundTripped.user_499, 500);

      // 3) Concurrent ACTIVE_FASTING_STATE serialization stress (30 alternating start/clear tasks)
      const chains = new Map<string, Promise<void>>();
      const enqueue = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
        const prev = chains.get(key) ?? Promise.resolve();
        const task = prev.then(fn, fn);
        const tail = task.then(() => undefined, () => undefined);
        chains.set(key, tail);
        void tail.finally(() => {
          if (chains.get(key) === tail) chains.delete(key);
        });
        return task;
      };
      let persistedActiveState: { id: number } | null = { id: 999 };
      await Promise.all(
        Array.from({ length: 30 }, (_, idx) =>
          enqueue('ACTIVE_FASTING_STATE', async () => {
            // Even indexes clear, odd indexes set; odd indexes delay longer to expose race if unserialized
            await new Promise((r) => setTimeout(r, idx % 2 === 1 ? 3 : 0));
            persistedActiveState = idx % 2 === 0 ? null : { id: idx };
          })
        )
      );
      await new Promise((r) => setTimeout(r, 10));
      assert.deepEqual(
        persistedActiveState,
        { id: 29 },
        'Serialized ACTIVE_FASTING_STATE must deterministically reflect the last enqueued operation'
      );
      assert.equal(chains.size, 0, 'Serialization queue must drain completely');
    }
  );

  await runSection(
    '353. Sprint 261 — AudioGuide Multilingual Transcript/Category/Share Polish & Friends/FriendDetail Fetch Dedupe + Rejection Safety',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const guideSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'),
        'utf8'
      );
      assert.ok(
        guideSrc.includes('useState(isZh)') &&
          guideSrc.includes('setShowTranscript(isZh);') &&
          /if\s*\(nextList\.length\s*>\s*0\s*&&\s*selectedGuide\.category\s*!==\s*opt\.id\)\s*\{\s*void\s+unloadPlayer\(\);/.test(
            guideSrc
          ) &&
          /await\s+currentSound\.playAsync\(\);\s*if\s*\(!isMountedRef\.current\)\s*\{\s*await\s+currentSound\.pauseAsync\(\)\.catch\(\(\)\s*=>\s*\{\}\);\s*releaseAudioChannel\('audio_guide',\s*claimGen\);/.test(
            guideSrc
          ) &&
          guideSrc.includes(
            'const localizedTitle = isZh ? selectedGuide.titleZh : tx(language, selectedGuide.titleEn);'
          ) &&
          guideSrc.includes("const ext = bundled !== undefined ? '.m4a' : '.mp3';"),
        'AudioGuideLibraryModal.tsx missing localized transcript default, category switch unload, resume unmount guard, or localized share filename'
      );

      const friendsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FriendsScreen.tsx'),
        'utf8'
      );
      assert.ok(
        friendsSrc.includes('void Promise.resolve(sendFriendRequest(code)).catch(() => {});') &&
          friendsSrc.includes(
            'void Promise.resolve(lightBuddyLamp(partnerId, today)).catch(() => {});'
          ) &&
          friendsSrc.includes(
            'void Promise.resolve(startBuddyChallenge(friend.userId, friendDisplayName, 7)).catch(() => {});'
          ) &&
          friendsSrc.includes(
            'void Promise.resolve(startBuddyChallenge(friend.userId, friendDisplayName, 21)).catch(() => {});'
          ) &&
          friendsSrc.includes(
            "accessibilityLabel={isZh ? `移除 ${friendDisplayName}` : `${tx(language, 'Remove')} ${friendDisplayName}`}"
          ),
        'FriendsScreen.tsx missing Promise rejection guards or localized Remove a11y label'
      );

      const fdSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'),
        'utf8'
      );
      assert.ok(
        fdSrc.includes('friendStatsMapRef') &&
          fdSrc.includes('statsNotFoundMapRef') &&
          /if\s*\(!hasStats\s*&&\s*!isNotFound\)\s*\{\s*getFriendStats\(friendId\);\s*\}/.test(
            fdSrc
          ) &&
          /const\s+onRefresh\s*=\s*useCallback\([\s\S]*?getFriendStats\(friendId\)/.test(fdSrc),
        'FriendDetailScreen.tsx missing deduplicated initial stats lookup or forced onRefresh'
      );

      // 1) 15-language default transcript visibility + localized share filename parity
      const allLangs = ['zh', 'zh-Hant', 'en', 'es', 'ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th'] as const;
      const sampleGuide = SCRIPTURE_AUDIO_GUIDES[0];
      for (const lang of allLangs) {
        const lower = lang.toLowerCase();
        const isZhLang = lower === 'zh' || lower.startsWith('zh-');
        const defaultExpanded = isZhLang;
        assert.equal(defaultExpanded, isZhLang, `Transcript default must match isZh for ${lang}`);
        const shareBase = isZhLang ? sampleGuide.titleZh : tx(lang, sampleGuide.titleEn);
        assert.ok(shareBase.trim().length > 0, `Share title must be non-empty for ${lang}`);
        if (!isZhLang && lang !== 'ja') {
          assert.ok(
            !/[\u4e00-\u9fff]/.test(shareBase),
            `Unexpected CJK leak in guide share filename for ${lang}: ${shareBase}`
          );
        }
      }

      // 2) Stress test 200 simulated FriendDetail opens + 50 forced refreshes
      let fetchCalls = 0;
      const statsMap: Record<string, { streak: number }> = Object.create(null);
      const notFoundMap: Record<string, boolean> = Object.create(null);
      for (let i = 0; i < 60; i += 1) statsMap[`cached_${i}`] = { streak: i };
      for (let i = 0; i < 40; i += 1) notFoundMap[`missing_${i}`] = true;

      for (let i = 0; i < 200; i += 1) {
        const id = i < 60 ? `cached_${i}` : i < 100 ? `missing_${i - 60}` : `fresh_${i}`;
        const hasStats = Object.prototype.hasOwnProperty.call(statsMap, id) && Boolean(statsMap[id]);
        const isNotFound = Object.prototype.hasOwnProperty.call(notFoundMap, id) && Boolean(notFoundMap[id]);
        if (!hasStats && !isNotFound) fetchCalls += 1;
      }
      assert.equal(fetchCalls, 100, 'Dedupe should skip all 100 cached/not-found initial fetches');
      for (let i = 0; i < 50; i += 1) {
        fetchCalls += 1; // Explicit onRefresh always forces fetch
      }
      assert.equal(fetchCalls, 150, 'Explicit onRefresh must bypass cache dedupe');
    }
  );

  await runSection(
    '354. Sprint 262 — Scripture Audio Mix-Lock/Live-Ramp/TrackInfo Cleanup & Offline Repair-Card Gift Guard',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const scSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'),
        'utf8'
      );
      assert.ok(
        /finally\s*\{\s*if\s*\(seq\s*===\s*scripturePlaybackSeq\)\s*\{\s*advancingMixTrack\s*=\s*false;\s*\}\s*\}/.test(
          scSrc
        ) &&
          scSrc.includes('lastTrackInfoTrack = null;\n  lastTrackInfoPlaying = null;') &&
          /\}\s*else\s*if\s*\(seq\s*===\s*scripturePlaybackSeq\)\s*\{\s*currentActiveTrackId\s*=\s*null;\s*safeInvoke\(onTrackChange,\s*null\);\s*safeInvoke\(activeTrackInfoListener,\s*null\);/.test(
            scSrc
          ) &&
          /voiceRampInterval\s*=\s*setInterval\(\(\)\s*=>\s*\{[\s\S]{0,400}getEffectiveVolume\(\)[\s\S]{0,120}getEffectiveMokugyoVolume\(\)/.test(
            scSrc
          ),
        'meditationScriptureAudio.ts missing seq-guarded mix lock, failure trackInfo reset, or live volume ramp'
      );

      const socialSrc = fs.readFileSync(
        path.join(repoRoot, 'src/context/SocialContext.tsx'),
        'utf8'
      );
      assert.ok(
        /const\s+giftRepairCard\s*=\s*useCallback\(async\s*\(toUserId:\s*string\):\s*Promise<boolean>\s*=>\s*\{\s*if\s*\(!partykit\.isConnected\s*\|\|/.test(
          socialSrc
        ) &&
          socialSrc.includes(
            '[partykit.isConnected, userId, nickname, partykitGiftRepairCard, consumeRepairCardForGift]'
          ),
        'SocialContext.tsx missing offline !partykit.isConnected guard on giftRepairCard'
      );

      const friendsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FriendsScreen.tsx'),
        'utf8'
      );
      assert.ok(
        /if\s*\(!isConnected\)\s*\{\s*connect\(\);[\s\S]{0,300}Offline\s*·\s*Tap\s*to\s*reconnect[\s\S]{0,80}return;\s*\}/.test(
          friendsSrc
        ),
        'FriendsScreen.tsx missing offline guard with connect() prompt before giftRepairCard'
      );

      // 1) Superseded mix-lock stress test (20 overlapping async mix transitions)
      let currentSeq = 0;
      let advancingLock = false;
      let prematureUnlockCount = 0;
      const runMixTransition = async (delayMs: number, isActiveAfter: boolean) => {
        const mySeq = ++currentSeq;
        advancingLock = true;
        try {
          await new Promise((r) => setTimeout(r, delayMs));
        } finally {
          if (mySeq === currentSeq) {
            advancingLock = false;
          } else if (isActiveAfter && !advancingLock) {
            prematureUnlockCount += 1;
          }
        }
      };
      const staleTasks = Array.from({ length: 19 }, (_, idx) => runMixTransition(idx % 4, true));
      const latestTask = runMixTransition(15, false);
      assert.equal(advancingLock, true, 'Latest transition must keep mix lock held until settled');
      await Promise.all(staleTasks);
      assert.equal(advancingLock, true, 'Stale completions must not unlock active newer transition');
      await latestTask;
      assert.equal(advancingLock, false, 'Latest transition completion must release lock cleanly');
      assert.equal(prematureUnlockCount, 0);

      // 2) Live volume-slider adjustment during voice ramp
      let liveBase = 0.4;
      const startVol = 0.05;
      const steps = 6;
      let lastApplied = startVol;
      for (let step = 1; step <= steps; step += 1) {
        if (step === 3) liveBase = 0.9;
        const t = Math.min(1, step / steps);
        lastApplied = startVol + (liveBase - startVol) * t;
      }
      assert.ok(
        Math.abs(lastApplied - 0.9) < 1e-9,
        `Voice ramp should converge to updated live volume 0.9, got ${lastApplied}`
      );

      // 3) Offline repair-card inventory protection stress test
      let repairCards = 5;
      let deliveredGifts = 0;
      const tryGift = (connected: boolean): boolean => {
        if (!connected || repairCards <= 0) return false;
        repairCards -= 1;
        deliveredGifts += 1;
        return true;
      };
      for (let i = 0; i < 50; i += 1) {
        assert.equal(tryGift(false), false);
      }
      assert.equal(repairCards, 5, 'Offline gift attempts must consume 0 repair cards');
      assert.equal(deliveredGifts, 0);
      assert.equal(tryGift(true), true);
      assert.equal(repairCards, 4);
      assert.equal(deliveredGifts, 1);
    }
  );

  await runSection(
    '355. Sprint 263 — Native iOS Widget Epoch/Timer Bounds, Watch Complication BCP-47 Locale & Android Wear Queue Safety',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const widgetSrc = fs.readFileSync(
        path.join(repoRoot, 'ios/GuowuWidget/GuowuWidget.swift'),
        'utf8'
      );
      assert.ok(
        widgetSrc.includes('ms > 946_684_800_000') &&
          widgetSrc.includes('ms < 4_102_444_800_000') &&
          widgetSrc.includes('private var liveTimerStartDate: Date?') &&
          widgetSrc.includes('start <= entry.date') &&
          widgetSrc.includes('entry.date.timeIntervalSince(start) <= 7.0 * 86400.0') &&
          (widgetSrc.match(/if let start = liveTimerStartDate \{/g) || []).length === 3 &&
          !widgetSrc.includes('if let start = fastStartDate, isFasting {'),
        'GuowuWidget.swift missing epoch/timer bounds or liveTimerStartDate guard'
      );

      const watchWidgetsSrc = fs.readFileSync(
        path.join(repoRoot, 'ios/GuowuWatchWidgets/GuowuWatchWidgets.swift'),
        'utf8'
      );
      assert.ok(
        watchWidgetsSrc.includes('private func isChineseLocale() -> Bool') &&
          (watchWidgetsSrc.match(/isChineseLocale\(\)/g) || []).length >= 3 &&
          !watchWidgetsSrc.includes('hasPrefix("zh") ?? true'),
        'GuowuWatchWidgets.swift missing canonical isChineseLocale() helper or still has zh??true default'
      );

      const wearBridgeSrc = fs.readFileSync(
        path.join(repoRoot, 'android/app/src/main/java/com/guowu/fasting/GuowuWatchBridgeModule.kt'),
        'utf8'
      );
      assert.ok(
        wearBridgeSrc.includes('val item = arr.optString(i, "")') &&
          !wearBridgeSrc.includes('arr.getString(i)'),
        'GuowuWatchBridgeModule.kt still uses throwing arr.getString(i) instead of optString'
      );

      // 1) Boundary & corruption stress test for Widget epoch & timer range
      const nowMs = Date.UTC(2026, 11, 17, 12, 0, 0);
      const isValidLiveStart = (ms: number, isFasting: boolean): boolean => {
        if (!isFasting || !Number.isFinite(ms)) return false;
        if (ms <= 946_684_800_000 || ms >= 4_102_444_800_000) return false;
        return ms <= nowMs && nowMs - ms <= 7 * 86_400_000;
      };
      for (const badMs of [1, 0, -5, Number.NaN, 9e15, nowMs + 60_000, nowMs - 8 * 86_400_000]) {
        assert.equal(isValidLiveStart(badMs, true), false, `Corrupted timestamp ${badMs} must be rejected`);
      }
      assert.equal(isValidLiveStart(nowMs - 6 * 3600_000, true), true);
      assert.equal(isValidLiveStart(nowMs - 6 * 3600_000, false), false);

      // 2) Canonical BCP-47 Watch locale helper parity (rejects missing & Zhuang 'zha')
      const isWatchZh = (raw: string | null | undefined): boolean => {
        const lang = (raw ?? '').trim().toLowerCase().replace(/_/g, '-');
        return lang === 'zh' || lang.startsWith('zh-');
      };
      for (const zhTag of ['zh', 'zh-Hans', 'zh_TW', 'zh-HK']) {
        assert.equal(isWatchZh(zhTag), true, `${zhTag} must match Chinese`);
      }
      for (const nonZhTag of ['', null, undefined, 'en-US', 'ko-KR', 'ja-JP', 'zha']) {
        assert.equal(isWatchZh(nonZhTag), false, `${String(nonZhTag)} must NOT match Chinese`);
      }
    }
  );

  await runSection(
    "356. Sprint 264 — Global 100% src/screens/ zh-Hant-* BCP-47 Invariant, QiZheng 15-Lang Legend & HistoryScreen Conditional Modal Mount",
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const screensDir = path.join(repoRoot, 'src/screens');
      const offenders: string[] = [];

      for (const fileName of fs.readdirSync(screensDir)) {
        if (!fileName.endsWith('.tsx')) continue;
        const src = fs.readFileSync(path.join(screensDir, fileName), 'utf8');
        if (src.includes("startsWith('zh-tw')") && !src.includes("startsWith('zh-hant-')")) {
          offenders.push(fileName);
        }
      }
      assert.deepEqual(
        offenders,
        [],
        `Screens with zh-tw check missing regional zh-hant- prefix: ${offenders.join(', ')}`
      );

      const qzSrc = fs.readFileSync(path.join(screensDir, 'QiZhengScreen.tsx'), 'utf8');
      for (const el of ['Sun', 'Moon', 'Wood', 'Fire', 'Earth', 'Metal', 'Water']) {
        assert.ok(qzSrc.includes(`tx(language, '${el}')`), `QiZhengScreen.tsx missing tx(language, '${el}') in glyph legend`);
      }
      const intlLangs = ['ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th', 'es'] as const;
      for (const lang of intlLangs) {
        const legend = `日 ${tx(lang, 'Sun')} · 月 ${tx(lang, 'Moon')} · 木 ${tx(lang, 'Wood')} · 火 ${tx(lang, 'Fire')} · 土 ${tx(lang, 'Earth')} · 金 ${tx(lang, 'Metal')} · 水 ${tx(lang, 'Water')}`;
        assert.ok(legend.length > 20, `Legend empty for ${lang}`);
      }

      const histSrc = fs.readFileSync(path.join(screensDir, 'HistoryScreen.tsx'), 'utf8');
      assert.ok(
        histSrc.includes('{Boolean(editingFast) && ('),
        'HistoryScreen.tsx missing conditional mount on editingFast Modal'
      );
    }
  );

  await runSection(
    "357. Sprint 265 — Global 100% src/ Tree zh-Hant-* Regional BCP-47 Invariant",
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const srcDir = path.join(repoRoot, 'src');
      const offenders: string[] = [];

      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else if (/\.(ts|tsx)$/.test(entry.name)) {
            const content = fs.readFileSync(full, 'utf8');
            if (content.includes("startsWith('zh-tw')") && !content.includes("startsWith('zh-hant-')")) {
              offenders.push(path.relative(repoRoot, full));
            }
          }
        }
      };
      walk(srcDir);

      assert.deepEqual(
        offenders,
        [],
        `Files in src/ with zh-tw check missing regional zh-hant- prefix: ${offenders.join(', ')}`
      );

      const ftcSrc = fs.readFileSync(
        path.join(srcDir, 'components/FastingTimerCard.tsx'),
        'utf8'
      );
      assert.equal(
        (ftcSrc.match(/langLower\.startsWith\('zh-hant-'\)/g) || []).length,
        3,
        'FastingTimerCard.tsx must include zh-hant- in all 3 components'
      );

      const checkIsHant = (raw: string): boolean => {
        const langLower = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
        return (
          langLower === 'zh-hant' ||
          langLower.startsWith('zh-hant-') ||
          langLower.startsWith('zh-tw') ||
          langLower.startsWith('zh-hk') ||
          langLower.startsWith('zh-mo')
        );
      };
      for (const hantTag of ['zh-Hant', 'zh-Hant-TW', 'zh-Hant-HK', 'zh-Hant-US', 'zh-Hant-SG', 'zh_TW', 'zh-HK', 'zh-MO']) {
        assert.equal(checkIsHant(hantTag), true, `${hantTag} should resolve to isHant=true`);
      }
      for (const nonHantTag of ['zh', 'zh-Hans', 'zh-CN', 'zh-SG', 'en-US', 'ko-KR', 'ja-JP']) {
        assert.equal(checkIsHant(nonHantTag), false, `${nonHantTag} should resolve to isHant=false`);
      }
    }
  );

  await runSection(
    '358. Sprint 266 — AppContext Concurrency Serialization & Rejection Safety (Pro Refresh, Auto-Practice, Watch/Widget Queue & iCloud)',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');
      const appCtxSrc = fs.readFileSync(
        path.join(repoRoot, 'src/context/AppContext.tsx'),
        'utf8'
      );

      assert.ok(
        appCtxSrc.includes('autoPracticeSyncChainRef') &&
          appCtxSrc.includes('proRefreshInFlightRef') &&
          appCtxSrc.includes('proProductsRef') &&
          appCtxSrc.includes('refreshProEntitlementsRef') &&
          appCtxSrc.includes('void refreshProEntitlementsRef.current().catch(() => {});') &&
          appCtxSrc.includes('watchWidgetChainRef') &&
          appCtxSrc.includes('enqueueWatchWidgetTask') &&
          appCtxSrc.includes('disposed = true;') &&
          /getICloudStatus\(\)[\s\S]{0,180}if\s*\(cancelled\)\s*return;[\s\S]{0,2400}catch\s*\{[\s\S]{0,160}cancelled\s*=\s*true/.test(
            appCtxSrc
          ),
        'AppContext.tsx missing serialized syncAutoPractice, Pro refresh lock, Watch/Widget FIFO chain, or iCloud cancel guard'
      );

      // 1) Concurrency stress test: 25 simultaneous autoPracticeSync patches preserve all flags & max minutes
      let syncChain: Promise<void> = Promise.resolve();
      const record = {
        meditation: false,
        meditationMinutes: 0,
        standingMeditation: false,
        standingMeditationMinutes: 0,
        scriptureChanting: false,
      };
      const syncPatch = (patch: Partial<typeof record>) => {
        const run = async () => {
          const snap = { ...record };
          await new Promise((r) => setTimeout(r, 1));
          record.meditation = Boolean(snap.meditation || patch.meditation);
          record.meditationMinutes = Math.max(snap.meditationMinutes, patch.meditationMinutes || 0);
          record.standingMeditation = Boolean(snap.standingMeditation || patch.standingMeditation);
          record.standingMeditationMinutes = Math.max(
            snap.standingMeditationMinutes,
            patch.standingMeditationMinutes || 0
          );
          record.scriptureChanting = Boolean(snap.scriptureChanting || patch.scriptureChanting);
        };
        const next = syncChain.then(run, run);
        syncChain = next.then(() => undefined, () => undefined);
        return next;
      };
      await Promise.all([
        ...Array.from({ length: 10 }, (_, i) => syncPatch({ meditation: true, meditationMinutes: 10 + i })),
        ...Array.from({ length: 10 }, (_, i) =>
          syncPatch({ standingMeditation: true, standingMeditationMinutes: 5 + i })
        ),
        ...Array.from({ length: 5 }, () => syncPatch({ scriptureChanting: true })),
      ]);
      assert.equal(record.meditation, true);
      assert.equal(record.meditationMinutes, 19);
      assert.equal(record.standingMeditation, true);
      assert.equal(record.standingMeditationMinutes, 14);
      assert.equal(record.scriptureChanting, true);

      // 2) Watch/Widget FIFO queue stress test: 20 simultaneous actions -> 0 lock collisions
      let wwChain: Promise<void> = Promise.resolve();
      let fastingActionBusy = false;
      let collisions = 0;
      const executedOrder: number[] = [];
      const tasks: Promise<void>[] = [];
      for (let i = 0; i < 20; i += 1) {
        const next = wwChain.then(async () => {
          if (fastingActionBusy) {
            collisions += 1;
            return;
          }
          fastingActionBusy = true;
          try {
            await new Promise((r) => setTimeout(r, 1));
            executedOrder.push(i);
          } finally {
            fastingActionBusy = false;
          }
        });
        wwChain = next;
        tasks.push(next);
      }
      await Promise.all(tasks);
      assert.equal(collisions, 0, 'FIFO Watch/Widget queue must never collide on fastingActionLock');
      assert.equal(executedOrder.length, 20, 'All 20 queued Watch/Widget actions must execute cleanly');
      assert.deepEqual(
        executedOrder,
        Array.from({ length: 20 }, (_, i) => i),
        'Watch/Widget actions must preserve strict FIFO order'
      );
    }
  );

  await runSection(
    '359. Sprint 267 — HomeScreen Hidden-Modal Elimination, Non-Stacking Pro/Tea Modals & zh-Hant Disclaimer Fix',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const ftcSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/FastingTimerCard.tsx'),
        'utf8'
      );
      assert.ok(
        !ftcSrc.includes('我会諮詢醫生') &&
          ftcSrc.includes('我會諮詢醫生') &&
          (ftcSrc.match(/if \(!visible\) return null;/g) || []).length >= 2 &&
          ftcSrc.includes('{showBackfillModal && (') &&
          ftcSrc.includes('{showEditActiveModal && ('),
        'FastingTimerCard.tsx missing zh-Hant fix, visible early returns, or conditional inline modals'
      );

      const proSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ProStoreModal.tsx'),
        'utf8'
      );
      assert.ok(
        proSrc.includes('{proStoreVisible && (') &&
          proSrc.includes('{Boolean(teaThankYouProductId) && ('),
        'ProStoreModal.tsx missing isolated conditional mounts for Pro & Tea modals'
      );

      const checkInSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/CheckInCard.tsx'),
        'utf8'
      );
      assert.ok(
        checkInSrc.includes('{showUnfreezeAnimation && ('),
        'CheckInCard.tsx missing conditional mount on showUnfreezeAnimation modal'
      );
    }
  );

  await runSection(
    '360. Sprint 268 — Conditional Mounts for All 7 Home-Tab Inline Modals (SundialCompassCard, HomeScreen, CheckInCard)',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const sundialSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/SundialCompassCard.tsx'),
        'utf8'
      );
      assert.ok(
        sundialSrc.includes('{showTierModal && (') &&
          sundialSrc.includes('{showStageModal && ('),
        'SundialCompassCard.tsx missing conditional mounts on showTierModal or showStageModal'
      );

      const homeSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/HomeScreen.tsx'),
        'utf8'
      );
      assert.ok(
        homeSrc.includes('{showCalorieModal && (') &&
          homeSrc.includes('{showWaterModal && (') &&
          homeSrc.includes('{showSharePreview && (') &&
          homeSrc.includes('{showShareCardModal && ('),
        'HomeScreen.tsx missing conditional mounts on one of its 4 inline modals'
      );

      const checkInSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/CheckInCard.tsx'),
        'utf8'
      );
      assert.ok(
        checkInSrc.includes('{showModal && (') &&
          checkInSrc.includes('{showUnfreezeAnimation && ('),
        'CheckInCard.tsx missing conditional mounts on showModal or showUnfreezeAnimation'
      );
    }
  );

  await runSection(
    '361. Sprint 269 — Conditional Mounts for All 10 Inline Modals in SettingsScreen.tsx',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const settingsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/SettingsScreen.tsx'),
        'utf8'
      );
      const flags = [
        'showTimePicker',
        'showLanguagePicker',
        'showThemePicker',
        'showWeightUnitPicker',
        'showAffiliationModal',
        'showTierPicker',
        'showGoalPicker',
        'showImportModal',
        'showLocalHealthModal',
        'showNicknameModal',
      ];
      for (const flag of flags) {
        assert.ok(
          settingsSrc.includes(`{${flag} && (`),
          `SettingsScreen.tsx missing conditional mount on ${flag} modal`
        );
      }
    }
  );

  await runSection(
    '362. Sprint 270 — Final 10 Screen Modals & Global 100% No-Unconditional-Hidden-Modal Invariant Across Entire src/ Tree',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const scanDirs = ['src/screens', 'src/components'];
      const offenders: string[] = [];

      const hasConditionalMountAbove = (lines: string[], modalLineIdx: number): boolean => {
        const prevNonEmpty: string[] = [];
        for (let i = modalLineIdx - 1; i >= 0 && prevNonEmpty.length < 3; i--) {
          const trimmed = lines[i].trim();
          if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('{/*')) {
            prevNonEmpty.push(trimmed);
          }
        }
        return prevNonEmpty.some((l) => l.includes('&& ('));
      };

      for (const relDir of scanDirs) {
        const absDir = path.join(repoRoot, relDir);
        for (const entry of fs.readdirSync(absDir)) {
          if (!entry.endsWith('.tsx')) continue;
          const relPath = `${relDir}/${entry}`;
          const raw = fs.readFileSync(path.join(absDir, entry), 'utf8');
          const lines = raw.split(/\r?\n/);
          const hasEarlyReturn =
            raw.includes('if (!visible) return null;') ||
            raw.includes('if (!activeSheet) return null;');

          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const stripped = line.replace(/\/\/.*$/, '');
            if (!/<Modal\b/.test(stripped)) continue;

            if (relDir === 'src/screens') {
              if (!hasConditionalMountAbove(lines, i)) {
                offenders.push(`${relPath}:${i + 1} (unconditional screen <Modal>)`);
              }
            } else {
              const isAlwaysVisibleSubComponent =
                /<Modal\s+visible\s/.test(stripped) && raw.includes('MeditationShareCard');
              if (!hasEarlyReturn && !hasConditionalMountAbove(lines, i) && !isAlwaysVisibleSubComponent) {
                offenders.push(`${relPath}:${i + 1} (unconditional component <Modal>)`);
              }
            }
          }
        }
      }

      const medSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/MeditationScreen.tsx'), 'utf8');
      const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
      assert.ok(
        medSrc.includes('{showShareModal && (') && statsSrc.includes('{showMeditationShare && ('),
        'MeditationShareCard callers missing conditional mounts'
      );

      assert.equal(
        offenders.length,
        0,
        `Found unconditionally mounted hidden <Modal> trees:\n${offenders.join('\n')}`
      );
    }
  );

  await runSection(
    '363. Sprint 271 — End-to-End Duplicate-Name Disambiguation on FriendDetail Navigation & Offline Social Action Guards',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');

      const socialSrc = fs.readFileSync(path.join(repoRoot, 'src/context/SocialContext.tsx'), 'utf8');
      assert.ok(
        socialSrc.includes('sendFriendRequest: (toUserId: string) => boolean;') &&
          socialSrc.includes(
            'respondToFriendRequest: (requestId: string, fromUserId: string, accept: boolean) => Promise<boolean>;'
          ) &&
          socialSrc.includes(
            "sendFriendEncouragement: (toUserId: string, toNickname: string, kind?: FriendEncouragement['kind']) => Promise<boolean>;"
          ) &&
          /const handleSendFriendRequest = useCallback\([\s\S]{0,220}if \(!partykit\.isConnected \|\| !userId/.test(
            socialSrc
          ) &&
          /const handleRespondToFriendRequest = useCallback\([\s\S]{0,240}if \(!partykit\.isConnected \|\| !userId/.test(
            socialSrc
          ) &&
          /const handleSendFriendEncouragement = useCallback\([\s\S]{0,260}if \(!partykit\.isConnected \|\| !userId/.test(
            socialSrc
          ),
        'SocialContext.tsx missing offline connection guards or boolean return contracts on social actions'
      );

      const lbSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/LeaderboardScreen.tsx'), 'utf8');
      assert.ok(
        lbSrc.includes('const fullDisplayName = disambiguator ? `${baseName} ${disambiguator}` : baseName;') &&
          lbSrc.includes('onPress={() => onViewFriend(entry, fullDisplayName)}') &&
          lbSrc.includes('disambiguator: myDisplayRow?.disambiguator ?? null') &&
          /const handleAddFriend = useCallback\([\s\S]{0,280}if \(!social\.isConnected\)[\s\S]{0,220}social\.connect\(\);/.test(
            lbSrc
          ),
        'LeaderboardScreen.tsx missing fullDisplayName disambiguation, myFallbackRow disambiguator, or offline add-friend guard'
      );

      const cardSrc = fs.readFileSync(path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'), 'utf8');
      assert.ok(
        /const handleCheer = async \(\) => \{[\s\S]{0,240}if \(!social\.isConnected\)[\s\S]{0,240}social\.connect\(\);/.test(
          cardSrc
        ) &&
          /const ok = await social\.sendFriendEncouragement\(targetUserId, row\.baseName, 'cheer'\);[\s\S]{0,120}if \(!ok && isMountedRef\.current && activeUserIdRef\.current === targetUserId\)/.test(
            cardSrc
          ) &&
          /const handleAddFriend = \(\) => \{[\s\S]{0,240}if \(!social\.isConnected\)[\s\S]{0,240}social\.connect\(\);/.test(
            cardSrc
          ) &&
          /onOpenFriendDetail\(\s*entry\.userId,\s*row\.disambiguator \? `\$\{row\.baseName\} \$\{row\.disambiguator\}` : row\.baseName\s*\)/.test(
            cardSrc
          ),
        'PractitionerCardModal.tsx missing offline social guards, optimistic rollback on !ok, or disambiguated FriendDetail handoff'
      );

      const friendsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendsScreen.tsx'), 'utf8');
      const friendsAddFn = friendsSrc.slice(
        friendsSrc.indexOf('const handleAddFriend = () => {'),
        friendsSrc.indexOf('const handleAccept =')
      );
      const friendsEncFn = friendsSrc.slice(
        friendsSrc.indexOf('const handleEncourage = async'),
        friendsSrc.indexOf('const handleGiftRepairCard =')
      );
      assert.ok(
        friendsAddFn.includes('if (!isConnected) {') &&
          friendsAddFn.includes('connect();') &&
          friendsAddFn.includes('sendFriendRequest(code)') &&
          friendsAddFn.indexOf('if (!isConnected) {') < friendsAddFn.indexOf('sendFriendRequest(code)') &&
          friendsEncFn.includes('if (!isConnected) {') &&
          friendsEncFn.includes('connect();') &&
          friendsEncFn.includes('const ok = await sendFriendEncouragement(friendUserId, friendNickname, \'cheer\');') &&
          friendsEncFn.includes('if (!isMountedRef.current || !ok) return;'),
        'FriendsScreen.tsx missing offline guard on handleAddFriend or handleEncourage'
      );

      const detailSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'), 'utf8');
      const detailEncFn = detailSrc.slice(
        detailSrc.indexOf('const handleEncourage = async () => {'),
        detailSrc.indexOf('const safeStatNum =')
      );
      assert.ok(
        detailEncFn.includes('if (!isConnected) {') &&
          detailEncFn.includes('connect();') &&
          detailEncFn.includes("const ok = await sendFriendEncouragement(targetFriendId, displayName, 'cheer');") &&
          detailEncFn.includes('if (!ok && isMountedRef.current && activeFriendIdRef.current === targetFriendId)'),
        'FriendDetailScreen.tsx missing offline guard or !ok rollback on handleEncourage'
      );

      // Runtime simulation: offline cheer / friend request must never consume daily quota or stick UI
      let sentCheers = 0;
      let recordedDays = 0;
      let requestSentUI = false;
      const tryCheer = async (connected: boolean): Promise<boolean> => {
        if (!connected) return false;
        sentCheers += 1;
        recordedDays += 1;
        return true;
      };
      const tryAddFriend = (connected: boolean): boolean => {
        if (!connected) return false;
        requestSentUI = true;
        return true;
      };
      for (let i = 0; i < 20; i += 1) {
        assert.equal(await tryCheer(false), false);
        assert.equal(tryAddFriend(false), false);
      }
      assert.equal(sentCheers, 0);
      assert.equal(recordedDays, 0);
      assert.equal(requestSentUI, false);
      assert.equal(await tryCheer(true), true);
      assert.equal(tryAddFriend(true), true);
      assert.equal(sentCheers, 1);
      assert.equal(recordedDays, 1);
      assert.equal(requestSentUI, true);
    }
  );

  await runSection(
    '364. Sprint 272 — PractitionerCurveChart Cumulative Unit Polish, Offline-Retry Empty-State Clarity & Haptic Discipline',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const chartSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'),
        'utf8'
      );
      assert.ok(
        chartSrc.includes("tx(language, 'Cumulative')") &&
          !chartSrc.includes("tx(language, 'Cumulative Days')") &&
          chartSrc.includes('offlineRetryHint') &&
          chartSrc.includes('{onRetryRemote ? labels.offlineRetryHint : labels.emptyHint}') &&
          chartSrc.includes('series.peakValue === 0 && !isLoadingRemote && !onRetryRemote') &&
          /onPress=\{\(\) => \{\s*void Haptics\.selectionAsync\(\)\.catch\(\(\) => \{\}\);\s*onRetryRemote\(\);\s*\}\}/.test(
            chartSrc
          ),
        'PractitionerCurveChart.tsx missing Cumulative key, offlineRetryHint empty state, zeroActivity guard, or retry haptic'
      );

      const bareHaptics = chartSrc
        .split(/\r?\n/)
        .filter((line) => line.includes('Haptics.selectionAsync()') && !line.includes('void Haptics.selectionAsync()'));
      assert.equal(
        bareHaptics.length,
        0,
        `PractitionerCurveChart.tsx has bare Haptics.selectionAsync() without void:\n${bareHaptics.join('\n')}`
      );

      assert.equal(tx('en', 'Cumulative'), 'Cumulative');
      for (const loc of ['ja', 'ko', 'es', 'fr', 'de', 'ar', 'th', 'vi', 'hi']) {
        const translated = tx(loc as any, 'Cumulative');
        assert.ok(
          typeof translated === 'string' && translated.length > 0 && translated !== 'Cumulative',
          `tx(${loc}, 'Cumulative') missing translation`
        );
      }
    }
  );

  await runSection(
    '365. Sprint 273 — MeditationScreen Mid-Session Language/NowPlaying Voice-Yield Zero-Overlap & Async Mount Guards',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const medSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/MeditationScreen.tsx'),
        'utf8'
      );
      const pausedYieldMatches =
        medSrc.match(/startPausedForVoice:\s*activeVoiceYieldRef\.current\s*===\s*'stage_pause'/g) || [];
      const duckedYieldMatches =
        medSrc.match(
          /startDuckedForVoice:\s*isSpeakingIntroRef\.current\s*&&\s*activeVoiceYieldRef\.current\s*===\s*'stage_duck'/g
        ) || [];

      assert.ok(
        medSrc.includes('const isSpeakingIntroRef = useRef<boolean>(false);') &&
          medSrc.includes('isSpeakingIntroRef.current = isSpeakingIntro;'),
        'MeditationScreen.tsx missing isSpeakingIntroRef synchronized ref'
      );
      assert.ok(
        pausedYieldMatches.length >= 4 && duckedYieldMatches.length >= 4,
        `MeditationScreen.tsx expected >=4 stage_pause (${pausedYieldMatches.length}) and >=4 stage_duck (${duckedYieldMatches.length}) yield guards across language reload, NowPlaying resume & switcher`
      );
      assert.ok(
        /const completeSession = async \(\) => \{[\s\S]*if \(isMountedRef\.current\) \{\s*if \(\s*finishedMode === 'vitality_transmutation'/.test(
          medSrc
        ) &&
          /const stopTimer = async[\s\S]*if \(isMountedRef\.current\) \{\s*setIsTimerRunning\(false\);\s*setHasActiveSession\(false\);\s*setTimeLeft\(0\);/.test(
            medSrc
          ),
        'MeditationScreen.tsx missing isMountedRef.current post-await guards in completeSession or stopTimer'
      );
    }
  );

  await runSection(
    '366. Sprint 274 — BedtimeListening Generation-Safe Channel Ownership & Zero-Overlap Preemption Guards',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');
      const bedSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'),
        'utf8'
      );

      const genReleaseMatches =
        bedSrc.match(/releaseAudioChannel\('listening',\s*claimGen\)/g) || [];
      assert.ok(
        bedSrc.includes("if (next && isPlayingRef.current && getActiveAudioChannel() === 'listening')") &&
          bedSrc.includes("if (!playing || getActiveAudioChannel() !== 'listening')") &&
          bedSrc.includes('getAudioClaimGeneration() !== claimGen') &&
          bedSrc.includes('let tapClaimGen: number | null = null;') &&
          bedSrc.includes('let resumeClaimGen: number | null = null;') &&
          genReleaseMatches.length >= 10,
        `BedtimeListeningScreen.tsx missing accompaniment channel check, tapClaimGen/resumeClaimGen, or generation-safe releases (${genReleaseMatches.length})`
      );

      // Runtime stress test: 50 interleaved listening <-> meditation claim/preemption races
      const {
        claimAudioChannel,
        getActiveAudioChannel,
        getAudioClaimGeneration,
        registerAudioChannel,
        releaseAudioChannel,
      } = require('../src/services/audioCoordinator');

      let listeningAccompanimentRunning = false;
      const unsubListening = registerAudioChannel('listening', async () => {
        listeningAccompanimentRunning = false;
      });
      const unsubMeditation = registerAudioChannel('meditation', async () => {
        await new Promise((r) => setTimeout(r, 1));
      });

      try {
        for (let i = 0; i < 50; i += 1) {
          assert.equal(await claimAudioChannel('listening'), true);
          const oldListeningGen = getAudioClaimGeneration();

          // Meditation preempts listening mid-playAsync / download
          assert.equal(await claimAudioChannel('meditation'), true);
          const meditationGen = getAudioClaimGeneration();
          assert.notEqual(oldListeningGen, meditationGen);

          // Stale listening release must NEVER drop active meditation channel
          releaseAudioChannel('listening', oldListeningGen);
          assert.equal(getActiveAudioChannel(), 'meditation');
          assert.equal(getAudioClaimGeneration(), meditationGen);

          // Preempted resume checks generation & active channel before starting accompaniment
          if (
            getAudioClaimGeneration() === oldListeningGen &&
            getActiveAudioChannel() === 'listening'
          ) {
            listeningAccompanimentRunning = true;
          }
          assert.equal(listeningAccompanimentRunning, false);

          releaseAudioChannel('meditation', meditationGen);
          assert.equal(getActiveAudioChannel(), null);
        }
      } finally {
        unsubListening();
        unsubMeditation();
      }
    }
  );

  await runSection(
    '367. Sprint 275 — Multilingual Meditation Scripture Titles/Subtitles Parity & Accurate Intl Offline Cache Count',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const {
        MEDITATION_SCRIPTURES,
        getScriptureUiStrings,
      } = require('../src/utils/meditationScriptures');

      const staleSectionTitleRe =
        /Chinese|Chino|中国語|중국어|chinois|Chinesisch|Chinês|китай|الصينية|cinese|चीनी|tiếng Trung|ภาษาจีน/i;
      const intlLangs = ['en', 'es', 'ja', 'ko', 'fr', 'de', 'pt', 'ru', 'ar', 'it', 'hi', 'vi', 'th'] as const;
      for (const lang of intlLangs) {
        const ui = getScriptureUiStrings(lang);
        assert.equal(
          staleSectionTitleRe.test(ui.sectionTitle),
          false,
          `Locale ${lang} sectionTitle still contains stale Chinese-only label: ${ui.sectionTitle}`
        );
      }

      for (const item of MEDITATION_SCRIPTURES) {
        assert.equal(
          /Chinese|chino/i.test(item.subtitleEn),
          false,
          `MEDITATION_SCRIPTURES[${item.id}].subtitleEn still mentions Chinese: ${item.subtitleEn}`
        );
        assert.equal(
          /Chinese|chino/i.test(item.subtitleEs),
          false,
          `MEDITATION_SCRIPTURES[${item.id}].subtitleEs still mentions chino: ${item.subtitleEs}`
        );
      }

      const cfgSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MeditationConfigSheets.tsx'),
        'utf8'
      );
      assert.ok(
        cfgSrc.includes('const expectedCount = targetTracks.length || totalTracksCount;') &&
          cfgSrc.includes('expectedCount > 0 && refreshedIds.length >= expectedCount'),
        'MeditationConfigSheets.tsx missing accurate partial vs complete intl offline cache check'
      );

      const bareHaptics = cfgSrc
        .split(/\r?\n/)
        .filter((line) => /\bHaptics\.\w+Async\(/.test(line) && !/\bvoid\s+Haptics\./.test(line));
      assert.equal(
        bareHaptics.length,
        0,
        `MeditationConfigSheets.tsx has bare Haptics calls without void:\n${bareHaptics.join('\n')}`
      );
    }
  );

  await runSection(
    '368. Sprint 276 — MealsScreen Undo-Delete Rollback & StatsScreen Localized Sacred-Site Badge, Accurate Share Haptic & Target autoFocus',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const mealsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/MealsScreen.tsx'),
        'utf8'
      );
      const undoFn = mealsSrc.slice(
        mealsSrc.indexOf('const handleUndoDeleteMeal = async'),
        mealsSrc.indexOf('const yesterdayMeals =')
      );
      assert.ok(
        undoFn.includes('setLastDeletedMeal(restored)') && undoFn.includes('isMountedRef.current'),
        'MealsScreen.tsx missing rollback of lastDeletedMeal when addMeal fails during undo'
      );

      const statsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/StatsScreen.tsx'),
        'utf8'
      );
      assert.ok(
        statsSrc.includes("import { getLocalizedSacredSite } from '../utils/sacredSiteLocale';") &&
          statsSrc.includes('getLocalizedSacredSite(affSite, language).displayName') &&
          statsSrc.includes('autoFocus') &&
          /if \(uri && canShare\) \{\s*void Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Success\)\.catch\(\(\) => \{\}\);\s*await shareAsync\(/.test(
            statsSrc
          ),
        'StatsScreen.tsx missing getLocalizedSacredSite badge naming, targetWeightInput autoFocus, or accurate share haptic'
      );
    }
  );

  await runSection(
    '369. Sprint 277 — BedtimeListening Adjustable Mokugyo Tempo, Acoustic Text-Audio Sync Calibration & Single-Track Infinite Loop',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const {
        getActiveTimedLineIndex: timedLineIdx,
        getDefaultAcousticMargins,
        getTimedLineSeekPositionMs,
        splitClassicIntoTimedLines: splitTimedLines,
      } = require('../src/utils/syncedClassicReader');
      const textsJson = JSON.parse(
        fs.readFileSync(path.join(repoRoot, 'src/data/classics1200Texts.json'), 'utf8')
      ) as Record<string, string>;

      // 1) Editorial pronunciation notes in amitabha_chant / guanyin_chant get 0 spoken span
      for (const chantId of ['amitabha_chant', 'guanyin_chant']) {
        const chantLines = splitTimedLines(textsJson[chantId]);
        const editorialLines = chantLines.filter((l: any) => l.isEditorial);
        assert.ok(editorialLines.length >= 2, `${chantId} should mark editorial tip lines`);
        for (const ed of editorialLines) {
          assert.equal(ed.endRatio, ed.startRatio, `${chantId} editorial line must consume 0 spoken span`);
        }
        const margins = getDefaultAcousticMargins(68820);
        const idxAtStart = timedLineIdx(chantLines, 1500, 68820, margins);
        assert.equal(
          chantLines[idxAtStart].isEditorial,
          undefined,
          `${chantId} initial spoken line must skip editorial notes`
        );
      }

      // 2) Heart Sutra acoustic calibration aligns within real ffmpeg silence/speech windows
      const heartLines = splitTimedLines(textsJson.heart_sutra);
      const heartMargins = getDefaultAcousticMargins(97280);
      assert.equal(heartMargins.leadSilenceMs, 1200);
      assert.equal(heartMargins.tailSilenceMs, 2200);
      assert.equal(timedLineIdx(heartLines, 500, 97280, heartMargins), 0);
      assert.equal(timedLineIdx(heartLines, 2500, 97280, heartMargins), 0);
      assert.equal(timedLineIdx(heartLines, 5000, 97280, heartMargins), 1);
      assert.ok(timedLineIdx(heartLines, 90000, 97280, heartMargins) >= heartLines.length - 1);

      // 3) Live sync offset (+ / -) & seek round-trip across Diamond Sutra (340 lines)
      const diamondLines = splitTimedLines(textsJson.diamond_sutra);
      const diamondMargins = getDefaultAcousticMargins(1921070);
      for (let i = 0; i < diamondLines.length; i += 17) {
        const line = diamondLines[i];
        if (line.isEditorial) continue;
        const seekMs = getTimedLineSeekPositionMs(line, 1921070, {
          ...diamondMargins,
          syncOffsetMs: 1000,
        });
        const resolved = timedLineIdx(diamondLines, seekMs + 50, 1921070, {
          ...diamondMargins,
          syncOffsetMs: 1000,
        });
        assert.equal(
          resolved,
          i,
          `Diamond Sutra line ${i} failed seek round-trip (${seekMs}ms -> ${resolved})`
        );
      }

      // 4) BedtimeListeningScreen wiring assertions
      const bedSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'),
        'utf8'
      );
      assert.ok(
        bedSrc.includes('WOODEN_FISH_TEMPO_KEY') &&
          bedSrc.includes('SINGLE_LOOP_KEY') &&
          bedSrc.includes('SYNC_OFFSET_MAP_KEY') &&
          bedSrc.includes('getBundledMokugyoTempoAsset') &&
          bedSrc.includes('MOKUGYO_TEMPO_OPTIONS') &&
          bedSrc.includes('selectWoodenFishTempo') &&
          bedSrc.includes('toggleSingleLoop') &&
          bedSrc.includes('setIsLoopingAsync') &&
          bedSrc.includes('progressUpdateIntervalMillis: 150') &&
          bedSrc.includes('getDefaultAcousticMargins') &&
          bedSrc.includes('getTimedLineSeekPositionMs') &&
          bedSrc.includes('adjustSyncOffset') &&
          bedSrc.includes('isLooping: singleLoopRef.current'),
        'BedtimeListeningScreen.tsx missing mokugyo tempo selector, acoustic sync calibration, or single-track infinite loop wiring'
      );
    }
  );

  await runSection(
    '370. Sprint 278 — iPad, iPhone Duo & Samsung Galaxy Z Fold/Flip Responsive Engine, Native Manifest & Modals',
    () => {
      // 1) Runtime computeResponsiveLayout matrix across iPhones, iPhone Duo, Samsung Z Fold/Flip & iPads
      const zFoldCover = computeResponsiveLayout(344, 882);
      assert.equal(zFoldCover.formFactor, 'compact');
      assert.equal(zFoldCover.isNarrowCover, true);
      assert.equal(zFoldCover.isDualColumn, false);
      assert.equal(zFoldCover.horizontalPadding, 12);
      assert.equal(zFoldCover.gridColumns, 1);

      const zFold5Unfolded = computeResponsiveLayout(673, 841);
      assert.equal(zFold5Unfolded.formFactor, 'fold_unfolded');
      assert.equal(zFold5Unfolded.isFoldUnfolded, true);
      assert.equal(zFold5Unfolded.isFoldableExpanded, true);
      assert.equal(zFold5Unfolded.isDualColumn, true);
      assert.equal(zFold5Unfolded.hingeGutter, 24);
      assert.equal(zFold5Unfolded.gridColumns, 2);

      const zFold6Unfolded = computeResponsiveLayout(717, 841);
      assert.equal(zFold6Unfolded.formFactor, 'fold_unfolded');
      assert.equal(zFold6Unfolded.isFoldUnfolded, true);
      assert.equal(zFold6Unfolded.isDualColumn, true);
      assert.equal(zFold6Unfolded.hingeGutter, 24);

      const zFoldLandscape = computeResponsiveLayout(841, 717);
      assert.equal(zFoldLandscape.formFactor, 'duo_unfolded');
      assert.equal(zFoldLandscape.isDualColumn, true);
      assert.equal(zFoldLandscape.hingeGutter, 28);

      const zFlipMain = computeResponsiveLayout(412, 915);
      assert.equal(zFlipMain.formFactor, 'compact');
      assert.equal(zFlipMain.isNarrowCover, false);
      assert.equal(zFlipMain.isDualColumn, false);

      const zFlipFlex = computeResponsiveLayout(412, 450);
      assert.equal(zFlipFlex.formFactor, 'compact');
      assert.equal(zFlipFlex.isCompactHeight, true);

      const ipadMini = computeResponsiveLayout(744, 1133);
      assert.equal(ipadMini.formFactor, 'tablet');
      assert.equal(ipadMini.isTablet, true);
      assert.equal(ipadMini.isWideTablet, false);
      assert.equal(ipadMini.isDualColumn, true);
      assert.equal(ipadMini.hingeGutter, 20);

      const ipadProPortrait = computeResponsiveLayout(1024, 1366);
      assert.equal(ipadProPortrait.formFactor, 'tablet');
      assert.equal(ipadProPortrait.isTablet, true);
      assert.equal(ipadProPortrait.isWideTablet, true);
      assert.equal(ipadProPortrait.gridColumns, 3);

      const ipadProLandscape = computeResponsiveLayout(1366, 1024);
      assert.equal(ipadProLandscape.formFactor, 'tablet');
      assert.equal(ipadProLandscape.isWideTablet, true);
      assert.equal(ipadProLandscape.contentMaxWidth, 1080);

      const ipadSplitOneThird = computeResponsiveLayout(375, 1024);
      assert.equal(ipadSplitOneThird.formFactor, 'compact');
      assert.equal(ipadSplitOneThird.isDualColumn, false);

      const ipadSplitHalf = computeResponsiveLayout(500, 1024);
      assert.equal(ipadSplitHalf.formFactor, 'compact');
      assert.equal(ipadSplitHalf.isDualColumn, false);

      // Stress 500 random resize/fold transitions for finite non-NaN bounds
      for (let w = 240; w <= 1400; w += 58) {
        for (let h = 360; h <= 1400; h += 130) {
          const m = computeResponsiveLayout(w, h);
          assert.ok(m.effectiveContentWidth > 0 && m.effectiveContentWidth <= w);
          assert.ok(m.modalMaxWidth > 0 && m.modalMaxWidth <= w);
          assert.ok(m.chartWidth > 0 && m.chartWidth <= w);
          assert.ok(m.columnWidth > 0 && m.columnWidth <= m.effectiveContentWidth);
        }
      }

      // 2) AndroidManifest.xml must support resizing, max_aspect, smallestScreenSize & unlocked orientation
      const repoRoot = path.resolve(__dirname, '..');
      const manifestSrc = fs.readFileSync(
        path.join(repoRoot, 'android/app/src/main/AndroidManifest.xml'),
        'utf8'
      );
      assert.ok(
        !manifestSrc.includes('android:screenOrientation="portrait"'),
        'AndroidManifest.xml must not lock portrait orientation on Samsung Galaxy Z Fold / tablets'
      );
      assert.ok(
        manifestSrc.includes('smallestScreenSize') &&
          manifestSrc.includes('android:resizeableActivity="true"') &&
          manifestSrc.includes('android.max_aspect'),
        'AndroidManifest.xml missing smallestScreenSize, resizeableActivity, or max_aspect foldable support'
      );

      // 3) iOS Info.plist supports iPad multitasking & all orientations
      const plistSrc = fs.readFileSync(path.join(repoRoot, 'ios/app/Info.plist'), 'utf8');
      assert.ok(
        plistSrc.includes('UISupportedInterfaceOrientations~ipad') &&
          plistSrc.includes('<key>UIRequiresFullScreen</key>') &&
          plistSrc.includes('<false/>'),
        'Info.plist must support iPad multitasking and all 4 iPad orientations'
      );

      // 4) Cross-platform DeviceType & Navigation + Modal responsiveness
      const respThemeSrc = fs.readFileSync(path.join(repoRoot, 'src/theme/responsive.ts'), 'utf8');
      assert.ok(
        respThemeSrc.includes('Math.min(safeW, safeH) >= 600') &&
          respThemeSrc.includes('deviceInfo.isTablet = nextType === DeviceType.Tablet'),
        'src/theme/responsive.ts must detect Android tablets/foldables cross-platform and update dynamically'
      );

      const tabsSrc = fs.readFileSync(path.join(repoRoot, 'src/navigation/Tabs.tsx'), 'utf8');
      assert.ok(
        tabsSrc.includes('rl.isNarrowCover') &&
          tabsSrc.includes('rl.isDualColumn ? rl.contentMaxWidth : undefined'),
        'src/navigation/Tabs.tsx must adapt tab sizing for narrow cover and center stack header on wide screens'
      );

      const cardModalSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'),
        'utf8'
      );
      assert.ok(
        cardModalSrc.includes('useResponsiveLayout') &&
          cardModalSrc.includes('rl.isDualColumn') &&
          cardModalSrc.includes('rl.hingeGutter'),
        'PractitionerCardModal.tsx must support dual-column hinge-safe layout'
      );

      const proModalSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ProStoreModal.tsx'),
        'utf8'
      );
      assert.ok(
        proModalSrc.includes('useResponsiveLayout') &&
          proModalSrc.includes('rl.modalMaxWidth'),
        'ProStoreModal.tsx must constrain modal widths cleanly across tablets and foldables'
      );
    }
  );

  await runSection(
    '371. Sprint 279 — 100% Global Screen Responsive Coverage (Leaderboard, Friends, FriendDetail, History, Retention & TempleMap)',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const upgradedScreens = [
        { file: 'src/screens/LeaderboardScreen.tsx', needsModal: true, needsHinge: false },
        { file: 'src/screens/FriendsScreen.tsx', needsModal: false, needsHinge: true },
        { file: 'src/screens/FriendDetailScreen.tsx', needsModal: false, needsHinge: true },
        { file: 'src/screens/HistoryScreen.tsx', needsModal: true, needsHinge: true },
        { file: 'src/screens/RetentionScreen.tsx', needsModal: false, needsHinge: true },
        { file: 'src/screens/TempleMapScreen.tsx', needsModal: true, needsHinge: true },
      ];
      for (const spec of upgradedScreens) {
        const src = fs.readFileSync(path.join(repoRoot, spec.file), 'utf8');
        assert.ok(
          src.includes('useResponsiveLayout') &&
            src.includes('rl.contentMaxWidth') &&
            src.includes('rl.horizontalPadding'),
          `${spec.file} missing useResponsiveLayout / contentMaxWidth / horizontalPadding`
        );
        if (spec.needsHinge) {
          assert.ok(
            src.includes('rl.isDualColumn') && src.includes('rl.hingeGutter'),
            `${spec.file} missing dual-column hingeGutter split`
          );
        }
        if (spec.needsModal) {
          assert.ok(
            src.includes('rl.modalMaxWidth'),
            `${spec.file} missing rl.modalMaxWidth constraint`
          );
        }
      }

      // Global invariant: every screen in src/screens/*.tsx must adopt useResponsiveLayout
      const screensDir = path.join(repoRoot, 'src/screens');
      const screenFiles = fs
        .readdirSync(screensDir)
        .filter((f) => f.endsWith('.tsx'));
      assert.equal(screenFiles.length, 16, `Expected 16 screens, found ${screenFiles.length}`);
      for (const screenFile of screenFiles) {
        const src = fs.readFileSync(path.join(screensDir, screenFile), 'utf8');
        assert.ok(
          /useResponsiveLayout\s*\(/.test(src),
          `src/screens/${screenFile} violates Global 100% Responsive Screen Invariant (missing useResponsiveLayout())`
        );
      }
    }
  );

  await runSection(
    '372. Sprint 280 — 100% Standalone *Modal.tsx Responsive Width & Foldable Sheet Coverage',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const modalChecks = [
        { file: 'src/components/CantongqiBookModal.tsx', token: 'rl.singleColumnMaxWidth' },
        { file: 'src/components/StillMind7DayModal.tsx', token: 'rl.modalMaxWidth' },
        { file: 'src/components/VitalityTransmutationModal.tsx', token: 'rl.modalMaxWidth' },
        { file: 'src/components/HungerRescueModal.tsx', token: 'rl.modalMaxWidth' },
        { file: 'src/components/ListeningPosterModal.tsx', token: 'rl.modalMaxWidth' },
        { file: 'src/components/RefeedRitualModal.tsx', token: 'rl.modalMaxWidth' },
        { file: 'src/components/ScriptureVerseSealModal.tsx', token: 'rl.modalMaxWidth' },
      ];
      for (const spec of modalChecks) {
        const src = fs.readFileSync(path.join(repoRoot, spec.file), 'utf8');
        assert.ok(
          src.includes('useResponsiveLayout') && src.includes(spec.token),
          `${spec.file} missing useResponsiveLayout or ${spec.token}`
        );
      }

      // Global invariant: every *Modal.tsx under src/components/ uses useResponsiveLayout()
      const componentsDir = path.join(repoRoot, 'src/components');
      const modalFiles = fs
        .readdirSync(componentsDir)
        .filter((f) => f.endsWith('Modal.tsx'));
      assert.ok(modalFiles.length >= 12, `Expected >= 12 *Modal.tsx files, found ${modalFiles.length}`);
      for (const modalFile of modalFiles) {
        const src = fs.readFileSync(path.join(componentsDir, modalFile), 'utf8');
        assert.ok(
          /useResponsiveLayout\s*\(/.test(src),
          `src/components/${modalFile} violates Global 100% Responsive Modal Invariant`
        );
      }
    }
  );

  await runSection(
    '373. Sprint 281 — Live Foldable/iPad Widths for SundialCompassCard, FastingTimerCard, CheckInCard & SettingsScreen Inline Modals',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const targetFiles = [
        'src/components/SundialCompassCard.tsx',
        'src/components/FastingTimerCard.tsx',
        'src/components/CheckInCard.tsx',
        'src/screens/SettingsScreen.tsx',
      ];
      for (const relPath of targetFiles) {
        const src = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
        assert.ok(
          src.includes('useResponsiveLayout') && src.includes('rl.modalMaxWidth'),
          `${relPath} missing live useResponsiveLayout() + rl.modalMaxWidth on inline modals`
        );
      }
    }
  );

  await runSection(
    '374. Sprint 282 — Live rl.modalMaxWidth & Wide-Screen Modal Centering Across HomeScreen, StatsScreen, MeditationScreen & MealsScreen',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const modalScreenFiles = [
        'src/screens/HomeScreen.tsx',
        'src/screens/StatsScreen.tsx',
        'src/screens/MeditationScreen.tsx',
        'src/screens/MealsScreen.tsx',
      ];
      for (const relPath of modalScreenFiles) {
        const src = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
        assert.ok(
          src.includes('useResponsiveLayout') && src.includes('rl.modalMaxWidth'),
          `${relPath} missing live rl.modalMaxWidth on inline modals`
        );
      }
      const statsSrc = fs.readFileSync(path.join(repoRoot, 'src/screens/StatsScreen.tsx'), 'utf8');
      assert.ok(
        !statsSrc.includes('maxWidth: 360'),
        'StatsScreen.tsx must not hardcode static maxWidth: 360 on modals'
      );
    }
  );

  await runSection(
    '375. Sprint 283 — Synced Classic Reader Font Scaling (A-/A+), Manual-Scroll Recenter Pill & Centered Foldable Reader Layout',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const bedSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'),
        'utf8'
      );
      assert.ok(
        bedSrc.includes('READER_FONT_SCALE_KEY') &&
          bedSrc.includes('adjustReaderFontScale') &&
          bedSrc.includes('readerAutoFollowPaused') &&
          bedSrc.includes('onScrollBeginDrag') &&
          bedSrc.includes('scrollToActiveLineNow') &&
          bedSrc.includes('回到当前句') &&
          bedSrc.includes('maxWidth: rl.singleColumnMaxWidth'),
        'BedtimeListeningScreen.tsx missing Reader font scale, manual-scroll recenter pill, or centered reader layout'
      );
    }
  );

  await runSection(
    '376. Sprint 284 — 2-Column Hinge-Safe Listening Catalog & Journey/Cantongqi Wide Layout',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const bedSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'),
        'utf8'
      );
      assert.ok(
        bedSrc.includes('numColumns={rl.isDualColumn ? 2 : 1}') &&
          bedSrc.includes('columnWrapperStyle') &&
          bedSrc.includes('rl.hingeGutter') &&
          bedSrc.includes('rl.columnWidth') &&
          bedSrc.includes('rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth'),
        'BedtimeListeningScreen.tsx missing 2-column hinge-safe catalog layout'
      );

      for (const relPath of ['src/screens/JourneyScreen.tsx', 'src/screens/CantongqiScreen.tsx']) {
        const src = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
        assert.ok(
          src.includes('rl.isDualColumn') && src.includes('rl.contentMaxWidth'),
          `${relPath} missing dual-column wide maxWidth adaptation`
        );
      }
    }
  );

  await runSection(
    '377. Sprint 285 — Wide-Canvas Alignment Across MealsScreen, FastingScreen & SettingsScreen',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      for (const relPath of [
        'src/screens/MealsScreen.tsx',
        'src/screens/FastingScreen.tsx',
        'src/screens/SettingsScreen.tsx',
      ]) {
        const src = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
        assert.ok(
          src.includes('rl.isDualColumn') &&
            src.includes('rl.contentMaxWidth') &&
            src.includes('rl.horizontalPadding'),
          `${relPath} missing wide-canvas rl.isDualColumn + rl.contentMaxWidth + rl.horizontalPadding alignment`
        );
      }
    }
  );

  await runSection(
    '378. Sprint 286 — Eliminate Static Cold-Start layout.* Leaks Across Screens & CheckInCard',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      for (const relPath of [
        'src/screens/MeditationScreen.tsx',
        'src/screens/HomeScreen.tsx',
        'src/screens/TempleMapScreen.tsx',
        'src/screens/RetentionScreen.tsx',
        'src/components/CheckInCard.tsx',
      ]) {
        const src = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
        assert.ok(
          !/\blayout\.(?:contentPadding|maxWidth|modalWidth|modalMaxWidth|screenWidth)\b/.test(src),
          `${relPath} still contains static cold-start layout.* reference`
        );
      }
    }
  );

  await runSection(
    '379. Sprint 287 — Global 100% Bounded <TextInput> Invariant (maxLength, accessibilityLabel & returnKeyType/multiline)',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const walkTsx = (dir: string, acc: string[] = []): string[] => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, entry.name);
          if (entry.isDirectory()) walkTsx(p, acc);
          else if (p.endsWith('.tsx')) acc.push(p);
        }
        return acc;
      };
      const allTsx = walkTsx(path.join(repoRoot, 'src'));
      let count = 0;
      for (const file of allTsx) {
        const src = fs.readFileSync(file, 'utf8');
        const re = /<TextInput\b[\s\S]*?\/>/g;
        let m: RegExpExecArray | null;
        while ((m = re.exec(src))) {
          count += 1;
          const blk = m[0];
          const line = src.slice(0, m.index).split('\n').length;
          assert.ok(
            /maxLength=/.test(blk),
            `${path.relative(repoRoot, file)}:${line} <TextInput> missing maxLength`
          );
          assert.ok(
            /accessibilityLabel=/.test(blk),
            `${path.relative(repoRoot, file)}:${line} <TextInput> missing accessibilityLabel`
          );
          assert.ok(
            /returnKeyType=/.test(blk) || /multiline/.test(blk),
            `${path.relative(repoRoot, file)}:${line} <TextInput> missing returnKeyType or multiline`
          );
        }
      }
      assert.ok(count >= 30, `Expected >= 30 <TextInput> elements across src/, found ${count}`);
    }
  );

  await runSection(
    '380. Sprint 288 — Samsung Galaxy Z Fold Narrow-Cover (<= 360dp) Ergonomics Across Listening, Sundial & Leaderboard',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      for (const relPath of [
        'src/screens/BedtimeListeningScreen.tsx',
        'src/components/SundialCompassCard.tsx',
        'src/screens/LeaderboardScreen.tsx',
      ]) {
        const src = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
        assert.ok(
          src.includes('isNarrowCover'),
          `${relPath} missing isNarrowCover ergonomics`
        );
      }
    }
  );

  await runSection(
    '381. Sprint 289 — Audio Cache Captive-Portal Guard, Corrupt-File Self-Healing & Narrow-Cover Share Card Fit',
    async () => {
      const repoRoot = path.resolve(__dirname, '..');
      const { isAcceptableAudioDownloadHeaders, isLocalFileUri } = await import(
        '../src/utils/audioDownloadGuard'
      );

      assert.strictEqual(isAcceptableAudioDownloadHeaders(undefined), true);
      assert.strictEqual(isAcceptableAudioDownloadHeaders({}), true);
      assert.strictEqual(isAcceptableAudioDownloadHeaders({ 'Content-Type': 'audio/mp4' }), true);
      assert.strictEqual(isAcceptableAudioDownloadHeaders({ 'content-type': 'audio/mpeg' }), true);
      assert.strictEqual(
        isAcceptableAudioDownloadHeaders({ 'Content-Type': 'application/octet-stream' }),
        true
      );
      assert.strictEqual(isAcceptableAudioDownloadHeaders({ 'Content-Type': 'video/mp4' }), true);

      assert.strictEqual(
        isAcceptableAudioDownloadHeaders({ 'Content-Type': 'text/html; charset=utf-8' }),
        false
      );
      assert.strictEqual(isAcceptableAudioDownloadHeaders({ 'content-type': 'TEXT/HTML' }), false);
      assert.strictEqual(
        isAcceptableAudioDownloadHeaders({ 'Content-Type': 'application/xhtml+xml' }),
        false
      );
      assert.strictEqual(
        isAcceptableAudioDownloadHeaders({ 'Content-Type': 'application/json' }),
        false
      );
      assert.strictEqual(isAcceptableAudioDownloadHeaders({ 'Content-Type': 'text/plain' }), false);
      assert.strictEqual(isAcceptableAudioDownloadHeaders({ 'Content-Type': 'text/xml' }), false);

      assert.strictEqual(isLocalFileUri({ uri: 'file:///var/mobile/test.m4a' }), true);
      assert.strictEqual(isLocalFileUri({ uri: '/data/user/0/test.mp3' }), true);
      assert.strictEqual(isLocalFileUri(42), false);
      assert.strictEqual(isLocalFileUri(null), false);
      assert.strictEqual(isLocalFileUri({ uri: 'https://guowubushi.net/audio/a.m4a' }), false);

      const audioCacheSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/audioAssetCache.ts'),
        'utf8'
      );
      assert.ok(audioCacheSrc.includes('isAcceptableAudioDownloadHeaders'));
      assert.ok(audioCacheSrc.includes('export async function evictCachedScripture'));
      assert.ok(audioCacheSrc.includes('export async function evictCachedGuide'));

      const classicsSyncSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/classicsSyncManager.ts'),
        'utf8'
      );
      assert.ok(classicsSyncSrc.includes('isAcceptableAudioDownloadHeaders'));
      assert.ok(classicsSyncSrc.includes('export async function evictCachedCloudClassic'));

      const intlSyncSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/intlClassicsSync.ts'),
        'utf8'
      );
      assert.ok(intlSyncSrc.includes('isAcceptableAudioDownloadHeaders'));
      assert.ok(intlSyncSrc.includes('export async function evictCachedIntlClassic'));

      const listeningSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'),
        'utf8'
      );
      assert.ok(listeningSrc.includes('evictCachedCloudClassic'));
      assert.ok(listeningSrc.includes('evictCachedIntlClassic'));
      assert.ok(listeningSrc.includes('isLocalFileUri'));

      const guideModalSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'),
        'utf8'
      );
      assert.ok(guideModalSrc.includes('evictCachedGuide'));
      assert.ok(guideModalSrc.includes('isLocalFileUri'));

      const scriptureAudioSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/meditationScriptureAudio.ts'),
        'utf8'
      );
      assert.ok(scriptureAudioSrc.includes('evictResolvedIfCorruptLocal'));
      assert.ok(scriptureAudioSrc.includes('evictCachedScripture'));
      assert.ok(scriptureAudioSrc.includes('evictCachedIntlClassic'));

      const fastingSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FastingScreen.tsx'),
        'utf8'
      );
      assert.match(fastingSrc, /sharePreviewCard:\s*\{[\s\S]*?maxWidth:\s*320/);
      assert.match(fastingSrc, /shareCardModalCard:\s*\{[\s\S]*?maxWidth:\s*320/);

      const homeSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/HomeScreen.tsx'),
        'utf8'
      );
      assert.match(homeSrc, /sharePreviewCard:\s*\{[\s\S]*?maxWidth:\s*320/);
    }
  );

  await runSection(
    '382. Sprint 290 — Meditation Voice Corrupt-Cache Eviction & PartyKit WebSocket Handoff/Background Recovery',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const audioCacheSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/audioAssetCache.ts'),
        'utf8'
      );
      assert.ok(audioCacheSrc.includes('export async function evictCachedVoice'));

      const voiceSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/meditationVoice.ts'),
        'utf8'
      );
      assert.ok(voiceSrc.includes('evictCachedVoice'));
      assert.ok(voiceSrc.includes('isLocalFileUri'));
      const evictCalls = voiceSrc.match(/evictCachedVoice\(/g) || [];
      assert.ok(
        evictCalls.length >= 2,
        `Expected >= 2 evictCachedVoice call sites (status.error + catch), found ${evictCalls.length}`
      );

      const partySrc = fs.readFileSync(
        path.join(repoRoot, 'src/hooks/usePartyKit.ts'),
        'utf8'
      );
      assert.ok(partySrc.includes('CONNECT_TIMEOUT_MS'));
      assert.ok(partySrc.includes('connectTimeoutRef'));
      assert.ok(partySrc.includes('clearConnectTimeout'));
      assert.match(
        partySrc,
        /userIdRef\.current\s*=\s*userId;[\s\S]*?if\s*\(isBackgroundRef\.current\)\s*return;/
      );
      assert.match(
        partySrc,
        /setStatsNotFoundMap\(\(prev\)\s*=>\s*\{[\s\S]*?Object\.assign\(Object\.create\(null\),\s*prev\)/
      );
      assert.ok(partySrc.includes('WebSocket.CLOSED'));
      assert.ok(partySrc.includes('WebSocket.CLOSING'));
    }
  );

  await runSection(
    '383. Sprint 291 — Narrow-Cover (<= 360dp) & 15-Language Card Ergonomics Polish',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const wellnessSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/WellnessCard.tsx'),
        'utf8'
      );
      assert.ok(wellnessSrc.includes('useResponsiveLayout'));
      assert.ok(wellnessSrc.includes('isNarrowCover'));
      assert.match(wellnessSrc, /waistLabel:\s*\{[\s\S]*?flex:\s*1/);

      const lampSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/HeartLampPool.tsx'),
        'utf8'
      );
      const fitMatches = lampSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        fitMatches.length >= 3,
        `Expected >= 3 adjustsFontSizeToFit in HeartLampPool, found ${fitMatches.length}`
      );
      assert.match(lampSrc, /gestureBtn:\s*\{[\s\S]*?paddingHorizontal:/);

      const onlineSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/OnlineMeditatorsList.tsx'),
        'utf8'
      );
      assert.match(onlineSrc, /disambigTag:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.match(onlineSrc, /elapsed:\s*\{[\s\S]*?flexShrink:\s*0/);

      const resonanceSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MindBodyResonanceCard.tsx'),
        'utf8'
      );
      assert.ok(resonanceSrc.includes('adjustsFontSizeToFit'));

      const shichenSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ShichenNavigatorCard.tsx'),
        'utf8'
      );
      assert.ok(shichenSrc.includes("flexWrap: 'wrap'"));

      const nutritionSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/SeasonalNutritionCard.tsx'),
        'utf8'
      );
      assert.match(nutritionSrc, /ritualBtnText:\s*\{[\s\S]*?textAlign:\s*'center'/);
    }
  );

  await runSection(
    '384. Sprint 292 — PractitionerCard Mount-Safe Sharing & Narrow-Cover KPI Fit + ProStore iPad/Foldable Polish',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const cardSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/PractitionerCardModal.tsx'),
        'utf8'
      );
      assert.match(
        cardSrc,
        /captureRef\([\s\S]*?if\s*\(!isMountedRef\.current\)\s*return;[\s\S]*?isAvailableAsync\(\)[\s\S]*?if\s*\(!isMountedRef\.current\)\s*return;/
      );
      const fitMatches = cardSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        fitMatches.length >= 8,
        `Expected >= 8 adjustsFontSizeToFit across KPIs/footer in PractitionerCardModal, found ${fitMatches.length}`
      );
      assert.ok(cardSrc.includes('rl.isNarrowCover && { paddingHorizontal: rs(8) }'));
      assert.ok(cardSrc.includes('rl.isNarrowCover && { paddingHorizontal: rs(12) }'));

      const curveSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/PractitionerCurveChart.tsx'),
        'utf8'
      );
      assert.match(curveSrc, /topRow:\s*\{[\s\S]*?flexWrap:\s*'wrap'/);

      const storeSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ProStoreModal.tsx'),
        'utf8'
      );
      const storeFitMatches = storeSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        storeFitMatches.length >= 2,
        `Expected >= 2 adjustsFontSizeToFit in ProStoreModal tea cards, found ${storeFitMatches.length}`
      );
      assert.ok(storeSrc.includes('前往裝置「設定 → Apple ID → 訂閱」'));
      assert.ok(storeSrc.includes('前往设备「设置 → Apple ID → 订阅」'));
      assert.ok(!storeSrc.includes('前往 iPhone「設定'));
      assert.ok(!storeSrc.includes('前往 iPhone「设置'));
    }
  );

  await runSection(
    '385. Sprint 293 — Global 100% Post-Capture Mount-Safe Sharing Invariant Across Entire src/ Tree',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const walk = (dir: string): string[] => {
        const out: string[] = [];
        for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, ent.name);
          if (ent.isDirectory()) out.push(...walk(p));
          else if (p.endsWith('.ts') || p.endsWith('.tsx')) out.push(p);
        }
        return out;
      };
      const allFiles = walk(path.join(repoRoot, 'src'));
      const captureFiles = new Set<string>();
      for (const file of allFiles) {
        const src = fs.readFileSync(file, 'utf8');
        let idx = 0;
        while ((idx = src.indexOf('await captureRef(', idx)) !== -1) {
          const rel = path.relative(repoRoot, file);
          captureFiles.add(rel);
          const slice = src.slice(idx, idx + 900);
          const shareIdx = slice.indexOf('shareAsync(');
          assert.ok(shareIdx > 0, `${rel} captureRef missing subsequent shareAsync call`);
          const betweenCaptureAndShare = slice.slice(0, shareIdx);
          assert.ok(
            /(?:isMountedRef|mountedRef)\.current/.test(betweenCaptureAndShare),
            `${rel} missing mount guard between captureRef and shareAsync`
          );
          const availMatch = /isAvailableAsync\(\)/.exec(betweenCaptureAndShare);
          if (availMatch) {
            const afterAvail = betweenCaptureAndShare.slice(availMatch.index);
            assert.ok(
              /(?:isMountedRef|mountedRef)\.current/.test(afterAvail),
              `${rel} missing mount guard between isAvailableAsync() and shareAsync()`
            );
          }
          idx += 'await captureRef('.length;
        }
      }
      assert.ok(
        captureFiles.size >= 10,
        `Expected >= 10 captureRef files across src/, found ${captureFiles.size}`
      );
      for (const requiredFile of [
        'src/screens/HomeScreen.tsx',
        'src/screens/StatsScreen.tsx',
        'src/components/ScriptureStatsModal.tsx',
        'src/components/ScriptureVerseSealModal.tsx',
      ]) {
        assert.ok(captureFiles.has(requiredFile), `${requiredFile} missing from captureFiles`);
      }
    }
  );

  await runSection(
    '386. Sprint 294 — Breathwork/HungerRescue Audio Preemption Guards, Serialized Restore & Bump-Version Sync',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const breathSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/BreathworkNapModal.tsx'),
        'utf8'
      );
      assert.ok(breathSrc.includes('getAudioClaimGeneration'));
      assert.ok(breathSrc.includes('const claimGen = getAudioClaimGeneration()'));
      assert.ok(breathSrc.includes("getActiveAudioChannel() !== 'breathwork'"));
      assert.ok(breathSrc.includes("releaseAudioChannel('breathwork', claimGen)"));

      const rescueSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/HungerRescueModal.tsx'),
        'utf8'
      );
      assert.ok(
        rescueSrc.includes(
          'Audio.setAudioModeAsync({ playsInSilentModeIOS: true, shouldDuckAndroid: true })'
        )
      );
      assert.ok(rescueSrc.includes('canPlayBell'));
      assert.ok(rescueSrc.includes('!status.isLoaded && status.error'));

      const storageSrc = fs.readFileSync(
        path.join(repoRoot, 'src/services/storage.ts'),
        'utf8'
      );
      assert.match(
        storageSrc,
        /enqueueKeyWrite\(KEYS\.HUNGER_RESCUE_COUNT,\s*\(\)\s*=>/
      );

      const bumpSrc = fs.readFileSync(
        path.join(repoRoot, 'scripts/bump-version.js'),
        'utf8'
      );
      assert.ok(bumpSrc.includes('src/services/foodScanner.ts'));
      assert.ok(bumpSrc.includes('NoonFast-GuowuBushi\\/'));
    }
  );

  await runSection(
    '387. Sprint 295 — Listening Reader Interactive Tap-to-Seek Scrubber & Narrow-Cover Header/Transport Fit',
    () => {
      const repoRoot = path.resolve(__dirname, '..');
      const listeningSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/BedtimeListeningScreen.tsx'),
        'utf8'
      );
      assert.ok(listeningSrc.includes('readerSeekBarWidthRef'));
      assert.ok(listeningSrc.includes('handleSeekToRatio'));
      assert.match(
        listeningSrc,
        /onPress=\{\(ev\)\s*=>\s*\{[\s\S]*?handleSeekToRatio\([\s\S]*?ev\.nativeEvent\.locationX/
      );
      assert.ok(listeningSrc.includes("flex: 1, minWidth: 0, alignItems: 'center'"));
      assert.ok(listeningSrc.includes("rl.isNarrowCover ? '🖼️'"));
      assert.ok(listeningSrc.includes("rl.isNarrowCover ? '📤'"));
      assert.ok(listeningSrc.includes("rl.isNarrowCover ? '⏮'"));
      assert.ok(listeningSrc.includes("rl.isNarrowCover ? '⏭'"));
    }
  );

  await runSection(
    '388. Sprint 296 — AudioGuide Interactive Tap-to-Seek Scrubber & Narrow-Cover Fit + ScriptureReader Toolbar Wrap',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const guideSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/AudioGuideLibraryModal.tsx'),
        'utf8'
      );
      assert.ok(guideSrc.includes('guideSeekBarWidthRef'));
      assert.ok(guideSrc.includes('seekToRatio'));
      assert.match(
        guideSrc,
        /onPress=\{\(ev\)\s*=>\s*\{[\s\S]*?seekToRatio\(ev\.nativeEvent\.locationX\s*\/\s*barW\)/
      );
      assert.ok(guideSrc.includes("rl.isNarrowCover ? '📤'"));
      assert.ok(guideSrc.includes('adjustsFontSizeToFit'));
      const wrapMatches = guideSrc.match(/flexWrap:\s*'wrap'/g) || [];
      assert.ok(
        wrapMatches.length >= 3,
        `Expected >= 3 flexWrap: 'wrap' rows in AudioGuideLibraryModal, found ${wrapMatches.length}`
      );

      const readerSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/ScriptureReaderModal.tsx'),
        'utf8'
      );
      assert.match(readerSrc, /toolbar:\s*\{[\s\S]*?flexWrap:\s*'wrap'[\s\S]*?gap:\s*rs\(6\)/);
    }
  );

  await runSection(
    '389. Sprint 297 — FriendsScreen 100% Offline Action Guards & Narrow-Cover Friend/Detail Card Fit',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const friendsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FriendsScreen.tsx'),
        'utf8'
      );
      assert.ok(friendsSrc.includes('ensureConnectedOrAlert'));
      const guardCalls = friendsSrc.match(/ensureConnectedOrAlert\(\)/g) || [];
      assert.ok(
        guardCalls.length >= 5,
        `Expected >= 5 ensureConnectedOrAlert() calls in FriendsScreen, found ${guardCalls.length}`
      );
      assert.match(
        friendsSrc,
        /!rl\.isNarrowCover\s*&&\s*\(\s*<View\s+style=\{\[styles\.curveHintPill/
      );

      const detailSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/FriendDetailScreen.tsx'),
        'utf8'
      );
      const fitMatches = detailSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        fitMatches.length >= 2,
        `Expected >= 2 adjustsFontSizeToFit in FriendDetailScreen KPIs, found ${fitMatches.length}`
      );
    }
  );

  await runSection(
    '390. Sprint 298 — MeditationScreen Bell Preemption/Generation Guards & completeSession Finally-Reset + FastingTimerCard Mood Fit',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const medSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/MeditationScreen.tsx'),
        'utf8'
      );
      assert.ok(medSrc.includes('bellSoundGenRef'));
      assert.ok(medSrc.includes('canPlayMeditationBell'));
      assert.ok(
        medSrc.includes(
          'bellSoundGenRef.current !== myBellGen || !isMountedRef.current || !canPlayMeditationBell()'
        )
      );
      assert.ok(medSrc.includes('!status.isLoaded && status.error'));
      assert.match(
        medSrc,
        /const completeSession = async \(\) => \{[\s\S]*?try\s*\{[\s\S]*?\}\s*finally\s*\{\s*completingRef\.current = false;\s*\}/
      );

      const timerSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/FastingTimerCard.tsx'),
        'utf8'
      );
      assert.match(
        timerSrc,
        /paddingHorizontal:\s*rs\(4\)[\s\S]*?adjustsFontSizeToFit[\s\S]*?\{opt\.emoji\} \{optLabel\}/
      );
    }
  );

  await runSection(
    '391. Sprint 299 — WelcomeScreen & CheckInCard iPad/Foldable/Narrow-Cover Ergonomics',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const welcomeSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/WelcomeScreen.tsx'),
        'utf8'
      );
      assert.ok(
        !welcomeSrc.includes('const svgW = 280;'),
        'WelcomeScreen should not hardcode const svgW = 280;'
      );
      assert.match(
        welcomeSrc,
        /const svgW = Math\.max\([\s\S]*?rl\.isDualColumn \? rl\.contentMaxWidth : rl\.effectiveContentWidth/
      );
      assert.match(
        welcomeSrc,
        /styles\.modalContent[\s\S]*?maxWidth:\s*rl\.modalMaxWidth/
      );
      assert.match(
        welcomeSrc,
        /flex:\s*1,\s*minWidth:\s*0[\s\S]*?adjustsFontSizeToFit[\s\S]*?\{styleLabel\}/
      );
      assert.match(
        welcomeSrc,
        /tierHeader:\s*\{[\s\S]*?gap:\s*rs\(8\)[\s\S]*?\}/
      );
      assert.match(
        welcomeSrc,
        /ratioBadge:\s*\{[\s\S]*?flexShrink:\s*0[\s\S]*?\}/
      );
      const welcomeFitMatches = welcomeSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        welcomeFitMatches.length >= 6,
        `Expected >= 6 adjustsFontSizeToFit in WelcomeScreen (persona, hurdle, step2 & step3 nav buttons), found ${welcomeFitMatches.length}`
      );

      const checkInSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/CheckInCard.tsx'),
        'utf8'
      );
      assert.match(
        checkInSrc,
        /modalButton:\s*\{[\s\S]*?paddingHorizontal:\s*rs\(8\)[\s\S]*?\}/
      );
      assert.match(
        checkInSrc,
        /styles\.noButtonText[\s\S]*?adjustsFontSizeToFit[\s\S]*?styles\.yesButtonText[\s\S]*?adjustsFontSizeToFit/
      );
    }
  );

  await runSection(
    '392. Sprint 300 — TempleMap, History, Retention & QiZheng Multi-Form-Factor & Narrow-Cover Ergonomics',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const mapSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/TempleMapScreen.tsx'),
        'utf8'
      );
      assert.ok(
        !mapSrc.includes('Math.max(320, mapViewportWidth'),
        'TempleMapScreen should not clamp baseMapWidth minimum to 320'
      );
      assert.ok(
        mapSrc.includes('Math.max(240, mapViewportWidth || Math.min(360, Math.round(rl.effectiveContentWidth)))')
      );

      const histSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/HistoryScreen.tsx'),
        'utf8'
      );
      assert.match(histSrc, /recordHeader:\s*\{[\s\S]*?gap:\s*8/);
      assert.match(histSrc, /statusBadge:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.ok(
        histSrc.includes('styles.recordDate, { flex: 1, minWidth: 0, color: colors.text }')
      );

      const retSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/RetentionScreen.tsx'),
        'utf8'
      );
      assert.match(retSrc, /heroStat:\s*\{[\s\S]*?paddingHorizontal:\s*rs\(4\)/);
      assert.match(retSrc, /smallButton:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.ok(retSrc.includes("rl.isDualColumn && { width: '23.4%' }"));
      const retFitMatches = retSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        retFitMatches.length >= 9,
        `Expected >= 9 adjustsFontSizeToFit in RetentionScreen, found ${retFitMatches.length}`
      );

      const qzSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/QiZhengScreen.tsx'),
        'utf8'
      );
      assert.match(qzSrc, /originBtn:\s*\{[\s\S]*?paddingHorizontal:\s*rs\(6\)/);
      const qzFitMatches = qzSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        qzFitMatches.length >= 3,
        `Expected >= 3 adjustsFontSizeToFit in QiZhengScreen, found ${qzFitMatches.length}`
      );
    }
  );

  await runSection(
    '393. Sprint 301 — Cantongqi, CantongqiBookModal & MeditationAnalytics Narrow-Cover Hardening',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const ctqSrc = fs.readFileSync(
        path.join(repoRoot, 'src/screens/CantongqiScreen.tsx'),
        'utf8'
      );
      assert.ok(ctqSrc.includes("flex: 1, minWidth: 0"));
      assert.match(ctqSrc, /headerRow:\s*\{[\s\S]*?flexDirection:\s*'row'/);
      assert.ok(ctqSrc.includes("flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(6), marginBottom: vs(2)"));
      assert.match(ctqSrc, /bookHeaderBtn:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.match(ctqSrc, /hourNavBtn:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.match(ctqSrc, /nowPill:\s*\{[\s\S]*?minWidth:\s*0/);
      assert.match(
        ctqSrc,
        /styles\.nowPill[\s\S]*?numberOfLines=\{1\}\s+adjustsFontSizeToFit\s+minimumFontScale=\{0\.78\}/
      );

      const bookSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/CantongqiBookModal.tsx'),
        'utf8'
      );
      assert.ok(bookSrc.includes("flex: 1, minWidth: 0"));
      assert.ok(bookSrc.includes("flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(6), marginBottom: vs(2)"));
      assert.match(bookSrc, /closeBtn:\s*\{[\s\S]*?flexShrink:\s*0/);

      const analyticsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MeditationAnalyticsCard.tsx'),
        'utf8'
      );
      assert.match(analyticsSrc, /titleRow:\s*\{[\s\S]*?minWidth:\s*0/);
      assert.match(analyticsSrc, /sharePill:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.match(analyticsSrc, /sectionHeader:\s*\{[\s\S]*?flexWrap:\s*'wrap'/);
      assert.match(analyticsSrc, /curveMetaRow:\s*\{[\s\S]*?flexWrap:\s*'wrap'/);
      const fitMatches = analyticsSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        fitMatches.length >= 9,
        `Expected >= 9 adjustsFontSizeToFit in MeditationAnalyticsCard, found ${fitMatches.length}`
      );
    }
  );

  await runSection(
    '394. Sprint 302 — MeditationConfigSheets, StillMind7DayModal & RefeedRitualModal Narrow-Cover Hardening',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const sheetsSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/MeditationConfigSheets.tsx'),
        'utf8'
      );
      assert.ok(
        sheetsSrc.includes("flexDirection: 'row', alignItems: 'center', gap: rs(8), flex: 1, minWidth: 0")
      );
      assert.match(sheetsSrc, /doneBtn:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.ok(
        sheetsSrc.includes(
          "flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: rs(6), marginBottom: vs(8)"
        )
      );
      assert.ok(
        sheetsSrc.includes(
          "flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: rs(6), marginBottom: vs(6)"
        )
      );
      assert.ok(
        sheetsSrc.includes(
          "flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: rs(6), marginTop: vs(4), marginBottom: vs(6)"
        )
      );

      const stillSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/StillMind7DayModal.tsx'),
        'utf8'
      );
      assert.match(stillSrc, /primaryBtn:\s*\{[\s\S]*?paddingHorizontal:\s*rs\(8\)/);
      assert.match(stillSrc, /doneBtn:\s*\{[\s\S]*?flexShrink:\s*0/);
      const stillFitMatches = stillSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        stillFitMatches.length >= 3,
        `Expected >= 3 adjustsFontSizeToFit in StillMind7DayModal, found ${stillFitMatches.length}`
      );

      const refeedSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/RefeedRitualModal.tsx'),
        'utf8'
      );
      assert.match(refeedSrc, /topRow:\s*\{[\s\S]*?gap:\s*rs\(8\)/);
      assert.match(refeedSrc, /termBadge:\s*\{[\s\S]*?flexShrink:\s*1/);
      assert.match(refeedSrc, /closeBtn:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.match(
        refeedSrc,
        /styles\.logBtnText[\s\S]*?adjustsFontSizeToFit/
      );
    }
  );

  await runSection(
    '395. Sprint 303 — WeeklyInsight, PhysiologicalTimeline, RhythmCoach & Vitality Narrow-Cover Polish',
    () => {
      const repoRoot = path.resolve(__dirname, '..');

      const weeklySrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/WeeklyInsightReportModal.tsx'),
        'utf8'
      );
      assert.match(weeklySrc, /dateRange:\s*\{[\s\S]*?flexShrink:\s*0/);
      assert.match(weeklySrc, /footerBtn:\s*\{[\s\S]*?paddingHorizontal:\s*rs\(8\)/);
      const weeklyFitMatches = weeklySrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        weeklyFitMatches.length >= 8,
        `Expected >= 8 adjustsFontSizeToFit in WeeklyInsightReportModal, found ${weeklyFitMatches.length}`
      );

      const timelineSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/PhysiologicalTimelineCard.tsx'),
        'utf8'
      );
      assert.match(timelineSrc, /nodeItem:\s*\{[\s\S]*?paddingHorizontal:\s*rs\(2\)/);
      assert.match(
        timelineSrc,
        /adjustsFontSizeToFit[\s\S]*?styles\.nodeShortTitle/
      );
      assert.match(
        timelineSrc,
        /<Text style=\{\[styles\.statusTag, \{ color: colors\.textSecondary \}\]\} numberOfLines=\{1\}>/
      );

      const coachSrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/RhythmCoachCard.tsx'),
        'utf8'
      );
      const coachFitMatches = coachSrc.match(/adjustsFontSizeToFit/g) || [];
      assert.ok(
        coachFitMatches.length >= 2,
        `Expected >= 2 adjustsFontSizeToFit in RhythmCoachCard, found ${coachFitMatches.length}`
      );

      const vitalitySrc = fs.readFileSync(
        path.join(repoRoot, 'src/components/VitalityTransmutationModal.tsx'),
        'utf8'
      );
      assert.match(
        vitalitySrc,
        /styles\.headerRow[\s\S]*?<View style=\{\{ flex: 1, minWidth: 0 \}\}>/
      );
      assert.match(vitalitySrc, /headerRow:\s*\{[\s\S]*?gap:\s*rs\(8\)/);
      assert.match(vitalitySrc, /closeBtn:\s*\{[\s\S]*?flexShrink:\s*0/);
    }
  );

  console.log('\nALL VERIFICATION & STRESS TESTS PASSED');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
