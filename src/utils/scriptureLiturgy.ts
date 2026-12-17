import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ScriptureTrackId } from './meditationScriptures';
import type { ScriptureListeningStatsMap } from './scriptureListeningStats';

const SCRIPTURE_VOWS_STORAGE_KEY = '@guowu_scripture_vows_v1';

export interface LiturgyItem {
  trackId: ScriptureTrackId;
  targetPasses: 1 | 3 | 7;
}

export interface LiturgyPlaylist {
  id: string;
  nameZh: string;
  nameEn: string;
  subtitleZh: string;
  subtitleEn: string;
  items: LiturgyItem[];
}

export interface ScriptureVow {
  id: string;
  trackId: ScriptureTrackId;
  targetPasses: 7 | 21 | 108;
  baselineCount: number;
  createdAt: number;
}

export interface VowProgressSnapshot {
  completed: number;
  target: number;
  pct: number;
  fulfilled: boolean;
}

export const PRESET_LITURGIES: readonly LiturgyPlaylist[] = [
  {
    id: 'morning_pureland',
    nameZh: '晨课定慧播单',
    nameEn: 'Morning Clarity Liturgy',
    subtitleZh: '《心经》1遍 → 《大悲咒》3遍 → 《南无阿弥陀佛》1遍',
    subtitleEn: 'Heart Sutra x1 -> Great Compassion x3 -> Amitabha Chant x1',
    items: [
      { trackId: 'heart_sutra', targetPasses: 1 },
      { trackId: 'dabei_zhou', targetPasses: 3 },
      { trackId: 'amitabha_chant', targetPasses: 1 },
    ],
  },
  {
    id: 'evening_daoist',
    nameZh: '晚课清静播单',
    nameEn: 'Evening Stillness Liturgy',
    subtitleZh: '《清静经》1遍 → 《心印妙经》1遍 → 《道德经》1遍',
    subtitleEn: 'Qingjing Jing x1 -> Xinyin Jing x1 -> Dao De Jing x1',
    items: [
      { trackId: 'qingjing_jing', targetPasses: 1 },
      { trackId: 'xinyin_miaojing', targetPasses: 1 },
      { trackId: 'daode_jing', targetPasses: 1 },
    ],
  },
  {
    id: 'noon_rescue_calm',
    nameZh: '过午定心短修',
    nameEn: 'Midday Fast Reset',
    subtitleZh: '《观世音圣号》1遍 → 《信心铭》1遍 → 《金刚经》1遍',
    subtitleEn: 'Guanyin Chant x1 -> Xinxin Ming x1 -> Diamond Sutra x1',
    items: [
      { trackId: 'guanyin_chant', targetPasses: 1 },
      { trackId: 'xinxin_ming', targetPasses: 1 },
      { trackId: 'diamond_sutra', targetPasses: 1 },
    ],
  },
] as const;

export function createScriptureVow(
  trackId: ScriptureTrackId,
  targetPasses: 7 | 21 | 108,
  statsMap: ScriptureListeningStatsMap | null | undefined,
  nowMs: number = Date.now()
): ScriptureVow {
  const rawBase =
    statsMap && typeof trackId === 'string' && Object.prototype.hasOwnProperty.call(statsMap, trackId)
      ? statsMap[trackId]?.completedCount
      : 0;
  const baselineCount =
    typeof rawBase === 'number' && Number.isFinite(rawBase) && rawBase >= 0 ? Math.floor(rawBase) : 0;
  const safeTarget: 7 | 21 | 108 = targetPasses === 21 ? 21 : targetPasses === 108 ? 108 : 7;
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  return {
    id: `vow_${trackId}_${safeTarget}_${safeNow}`,
    trackId,
    targetPasses: safeTarget,
    baselineCount,
    createdAt: safeNow,
  };
}

export function computeVowProgress(
  vow: ScriptureVow,
  statsMap: ScriptureListeningStatsMap | null | undefined
): VowProgressSnapshot {
  const rawTotal =
    vow?.trackId && statsMap && Object.prototype.hasOwnProperty.call(statsMap, vow.trackId)
      ? statsMap[vow.trackId]?.completedCount
      : 0;
  const currentTotal =
    typeof rawTotal === 'number' && Number.isFinite(rawTotal) && rawTotal >= 0 ? Math.floor(rawTotal) : 0;
  const baselineCount =
    typeof vow?.baselineCount === 'number' && Number.isFinite(vow.baselineCount) && vow.baselineCount >= 0
      ? Math.floor(vow.baselineCount)
      : 0;
  const safeTarget =
    typeof vow?.targetPasses === 'number' && Number.isFinite(vow.targetPasses) && vow.targetPasses > 0
      ? Math.floor(vow.targetPasses)
      : 7;
  const completed = Math.max(0, currentTotal - baselineCount);
  const pct = Math.min(100, Math.round((completed / safeTarget) * 100));
  return {
    completed,
    target: safeTarget,
    pct,
    fulfilled: completed >= safeTarget,
  };
}

let scriptureVowsWriteQueue: Promise<void> = Promise.resolve();

export async function loadScriptureVows(): Promise<ScriptureVow[]> {
  try {
    const raw = await AsyncStorage.getItem(SCRIPTURE_VOWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is ScriptureVow =>
        Boolean(
          v &&
            typeof v === 'object' &&
            typeof v.id === 'string' &&
            typeof v.trackId === 'string' &&
            typeof v.targetPasses === 'number' &&
            Number.isFinite(v.targetPasses) &&
            v.targetPasses > 0 &&
            typeof v.baselineCount === 'number' &&
            Number.isFinite(v.baselineCount)
        )
    );
  } catch {
    return [];
  }
}

export function saveScriptureVows(vows: readonly ScriptureVow[]): Promise<void> {
  const op = scriptureVowsWriteQueue.then(async () => {
    try {
      await AsyncStorage.setItem(SCRIPTURE_VOWS_STORAGE_KEY, JSON.stringify(vows));
    } catch {
      // Non-fatal
    }
  });
  scriptureVowsWriteQueue = op.catch(() => {});
  return op;
}

const SCRIPTURE_LITURGY_HANT_CHAR_MAP: Record<string, string> = {
  刚: '剛',
  单: '單',
  号: '號',
  圣: '聖',
  弥: '彌',
  经: '經',
  观: '觀',
  课: '課',
  过: '過',
  铭: '銘',
  静: '靜',
};

const SCRIPTURE_LITURGY_HANT_REGEX = new RegExp(
  `[${Object.keys(SCRIPTURE_LITURGY_HANT_CHAR_MAP).join('')}]`,
  'g'
);

/**
 * Converts liturgy playlist titles & track summaries to Traditional Chinese while preserving 南无.
 */
export function toZhHantScriptureLiturgyText(text: string): string {
  if (!text) return '';
  return text.replace(
    SCRIPTURE_LITURGY_HANT_REGEX,
    (ch) => SCRIPTURE_LITURGY_HANT_CHAR_MAP[ch] ?? ch
  );
}
