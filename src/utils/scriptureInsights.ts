import AsyncStorage from '@react-native-async-storage/async-storage';
import { CORE_PARAGRAPH_START_RATIOS } from '../data/classicLineTimings';
import type { ScriptureTrackId } from './meditationScriptures';

const VERSE_NOTES_STORAGE_KEY = '@guowu_scripture_verse_notes_v1';

export interface ScriptureDailyVerse {
  verseZh: string;
  commentaryZh: string;
  verseEn: string;
  commentaryEn: string;
  sealZh: string;
}

export interface ScriptureVerseNote {
  id: string;
  trackId: ScriptureTrackId;
  paragraphIndex: number;
  excerpt: string;
  createdAt: number;
}

export const SCRIPTURE_DAILY_VERSES: Record<ScriptureTrackId, ScriptureDailyVerse> = {
  amitabha_chant: {
    verseZh: '一句弥陀无别念，不劳弹指到西方。',
    commentaryZh: '万念纷飞时只提起这一句平缓圣号，心自然从散乱归于清朗定境。',
    verseEn: 'One calm name gathers ten thousand wandering thoughts back into stillness.',
    commentaryEn: 'Anchor scattered attention gently in a single steady syllable until quiet clarity returns.',
    sealZh: '一念清净',
  },
  guanyin_chant: {
    verseZh: '千处祈求千处应，苦海常作度人舟。',
    commentaryZh: '念念反照自心慈悲，浮躁与焦虑便在柔和呼吸中悄然化开。',
    verseEn: 'Compassion listens inward and turns agitation into a quiet harbor.',
    commentaryEn: 'Soften inner urgency by resting awareness on gentle kindness toward yourself.',
    sealZh: '闻声救苦',
  },
  heart_sutra: {
    verseZh: '照见五蕴皆空，度一切苦厄。',
    commentaryZh: '饿感与杂念皆如浮云生灭，不迎不拒，只静静观照它自然消散。',
    verseEn: 'Observe passing sensations without clinging, and tension loosens on its own.',
    commentaryEn: 'Treat hunger waves and restlessness as temporary weather rather than commands.',
    sealZh: '般若自在',
  },
  dabei_zhou: {
    verseZh: '大悲心是平等心，是无为心，是无染著心。',
    commentaryZh: '持诵之际舒展双肩、放缓吐纳，让紧绷的神经随音律慢慢放松。',
    verseEn: 'An ungrasping heart meets the afternoon with steadiness and ease.',
    commentaryEn: 'Let long exhales and rhythmic chanting unwind sympathetic stress.',
    sealZh: '大悲护念',
  },
  amitabha_sutra: {
    verseZh: '执持名号，若一日乃至七日，一心不乱。',
    commentaryZh: '节律不在求快求猛，而在七日复七日、平实不间断的守持。',
    verseEn: 'Quiet continuity over days outweighs any single burst of intensity.',
    commentaryEn: 'Consistency in fasting and stillness compounds softly day by day.',
    sealZh: '净念相继',
  },
  pumenpin: {
    verseZh: '妙音观世音，梵音海潮音，胜彼世间音。',
    commentaryZh: '把外界喧嚣留给世界，把这一呼一吸的海潮般安稳留给自己。',
    verseEn: 'Let outer noise pass by while your breath keeps the steady rhythm of the tide.',
    commentaryEn: 'Return to bodily breath whenever workday noise pulls you outward.',
    sealZh: '海潮安住',
  },
  ear_organ_sutra: {
    verseZh: '初于闻中，入流亡所，动静二相了然不生。',
    commentaryZh: '耳根不追逐声音内容，只觉知“能听”的虚明本身，最易破除昏沉。',
    verseEn: 'Turn listening inward toward awareness itself rather than chasing external sound.',
    commentaryEn: 'Notice the quiet space that hears the sound rather than reacting to every thought.',
    sealZh: '返闻闻性',
  },
  puxian_xingyuan: {
    verseZh: '恒顺众生，常随佛学，念念相续无有间断。',
    commentaryZh: '修行不在避世，而在把每一个日常微愿稳稳落到眼前的行动上。',
    verseEn: 'Steady vows lived out in ordinary hours turn discipline into grace.',
    commentaryEn: 'Translate lofty intentions into one gentle, repeatable action today.',
    sealZh: '行愿圆满',
  },
  xinxin_ming: {
    verseZh: '至道无难，唯嫌拣择；但莫憎爱，洞然明白。',
    commentaryZh: '不去分别“饿了好不好”“坐得好不好”，平常心当下便是清晰明白。',
    verseEn: 'The great way is simple once you stop fighting present sensations.',
    commentaryEn: 'Drop judgment of how easy or hard a sit feels; notice clarity right here.',
    sealZh: '莫嫌拣择',
  },
  zhengdao_ge: {
    verseZh: '绝学无为闲道人，不除妄想不求真。',
    commentaryZh: '不必用力压制念头，松下来如实觉察，身心反而立刻轻安。',
    verseEn: 'Neither suppress thought nor chase perfection; rest in effortless wakefulness.',
    commentaryEn: 'Loosen effort around meditation and let quiet poise emerge naturally.',
    sealZh: '无为闲道',
  },
  diamond_sutra: {
    verseZh: '应无所住而生其心。',
    commentaryZh: '上一刻已成过去，下一刻尚未到来；不粘滞于念头，心便轻快无碍。',
    verseEn: 'Awaken a clear mind that rests upon nothing at all.',
    commentaryEn: 'Release attachment to outcomes and meet this moment fresh and light.',
    sealZh: '无住生心',
  },
  qingjing_jing: {
    verseZh: '夫人神好清，而心扰之；常能遣其欲，而心自静。',
    commentaryZh: '过午之后减少口腹招扰，神清气爽往往在少吃一点的那一刻显现。',
    verseEn: 'The spirit naturally loves clarity when fewer cravings stir it.',
    commentaryEn: 'Giving digestion rest after midday restores mental brightness naturally.',
    sealZh: '常清常静',
  },
  xinyin_miaojing: {
    verseZh: '上药三品，神与气精；存无守有，顷刻而成。',
    commentaryZh: '调匀呼吸即是养气，收摄目光即是养神，三五分钟亦可得益良多。',
    verseEn: 'Three treasures rest within: spirit, breath, and vital poise gathered gently.',
    commentaryEn: 'Calm nasal breathing and soft gaze settle nervous energy within minutes.',
    sealZh: '三品归元',
  },
  yinfu_jing: {
    verseZh: '观天之道，执天之行，尽矣。',
    commentaryZh: '顺应昼夜节律进食与休憩，便是与天地呼吸同频的养生大道。',
    verseEn: 'Observe the rhythm of nature and align your daily habits with its tide.',
    commentaryEn: 'Honoring circadian daylight feeding and evening rest keeps physiology effortless.',
    sealZh: '顺天执象',
  },
  taishang_ganying: {
    verseZh: '祸福无门，惟人自召；日行一善，积德累功。',
    commentaryZh: '每日对自己的身体温和守信、不纵欲暴食，也是最切实的修福积善。',
    verseEn: 'Gentle self-respect in small daily choices quietly transforms your path.',
    commentaryEn: 'Treat kindness toward your body and patience toward others as daily practice.',
    sealZh: '积微成德',
  },
  cantongqi_classic: {
    verseZh: '晦朔之间，合符行中；坎离交媾，周流不穷。',
    commentaryZh: '一呼一吸之间调和动静水火，晚间减食静守，次晨神气最足。',
    verseEn: 'Balance activity and stillness in rhythmic harmony so energy circulates cleanly.',
    commentaryEn: 'Pair lighter evenings with serene breathwork for deep overnight renewal.',
    sealZh: '坎离和合',
  },
  zhuangzi_xiaoyaoyou: {
    verseZh: '乘天地之正，而御六气之辩，以游无穷者，彼且恶乎待哉。',
    commentaryZh: '不必被外物与口腹牵着鼻子走，内心宽阔从容，处处都是逍遥。',
    verseEn: 'Move in harmony with natural cycles and travel lightly without dependence.',
    commentaryEn: 'Freedom grows when mood is no longer tethered to constant snacking.',
    sealZh: '逍遥无待',
  },
  daode_jing: {
    verseZh: '致虚极，守静笃，万物并作，吾以观复。',
    commentaryZh: '腹中虚灵七分，心中沉静笃定，反倒能看见精力生发、复苏回流。',
    verseEn: 'Attain deep emptiness and steadfast quiet to watch vitality renew from within.',
    commentaryEn: 'Leave space in both stomach and schedule so deep restoration can arise.',
    sealZh: '致虚守静',
  },
};

/**
 * Character-weighted proportional mapping from audio playback ratio (0..1) to active paragraph index.
 */
export function estimateActiveParagraphIndex(
  progressRatio: number,
  paragraphs: readonly string[],
  trackId?: string
): number {
  if (!Array.isArray(paragraphs) || paragraphs.length === 0) return 0;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progressRatio) ? progressRatio : 0));
  const exactRatios =
    trackId && Object.prototype.hasOwnProperty.call(CORE_PARAGRAPH_START_RATIOS, trackId)
      ? CORE_PARAGRAPH_START_RATIOS[trackId]
      : undefined;
  if (exactRatios && exactRatios.length === paragraphs.length) {
    let idx = 0;
    for (let i = 0; i < exactRatios.length; i += 1) {
      if (clamped >= exactRatios[i]) idx = i;
      else break;
    }
    return idx;
  }
  const weights = paragraphs.map((p) =>
    Math.max(1, (typeof p === 'string' ? p : '').replace(/\[[^\]]+\]/g, '').trim().length)
  );
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return 0;
  const target = clamped * total;
  let acc = 0;
  for (let i = 0; i < weights.length; i += 1) {
    acc += weights[i];
    if (target <= acc) return i;
  }
  return paragraphs.length - 1;
}

/**
 * Estimates starting playback ratio (0..0.96) for tapping a specific paragraph in the reader.
 */
export function estimateParagraphSeekRatio(
  paragraphIndex: number,
  paragraphs: readonly string[],
  trackId?: string
): number {
  if (!Array.isArray(paragraphs) || paragraphs.length <= 1 || !Number.isFinite(paragraphIndex) || paragraphIndex <= 0) {
    return 0;
  }
  const idx = Math.min(Math.floor(paragraphIndex), paragraphs.length - 1);
  const exactRatios =
    trackId && Object.prototype.hasOwnProperty.call(CORE_PARAGRAPH_START_RATIOS, trackId)
      ? CORE_PARAGRAPH_START_RATIOS[trackId]
      : undefined;
  if (exactRatios && exactRatios.length === paragraphs.length) {
    return Math.max(0, Math.min(0.96, Number(exactRatios[idx].toFixed(4))));
  }
  const weights = paragraphs.map((p) =>
    Math.max(1, (typeof p === 'string' ? p : '').replace(/\[[^\]]+\]/g, '').trim().length)
  );
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return 0;
  let before = 0;
  for (let i = 0; i < idx; i += 1) {
    before += weights[i];
  }
  return Math.max(0, Math.min(0.96, Number((before / total).toFixed(4))));
}

export function toggleVerseBookmark(
  notes: readonly ScriptureVerseNote[],
  trackId: ScriptureTrackId,
  paragraphIndex: number,
  excerpt: string,
  nowMs: number = Date.now()
): ScriptureVerseNote[] {
  const safeNotes = Array.isArray(notes) ? notes : [];
  const safeIdx = Number.isFinite(paragraphIndex) ? Math.max(0, Math.floor(paragraphIndex)) : 0;
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const safeExcerpt = typeof excerpt === 'string' ? excerpt : '';

  const existingIdx = safeNotes.findIndex(
    (n) => n && n.trackId === trackId && n.paragraphIndex === safeIdx
  );
  if (existingIdx >= 0) {
    return safeNotes.filter((_, i) => i !== existingIdx);
  }
  const cleanExcerpt = safeExcerpt.replace(/\s+/g, ' ').trim().slice(0, 120);
  const entry: ScriptureVerseNote = {
    id: `${trackId}_${safeIdx}_${safeNow}`,
    trackId,
    paragraphIndex: safeIdx,
    excerpt: cleanExcerpt,
    createdAt: safeNow,
  };
  return [entry, ...safeNotes].slice(0, 120);
}

let verseNotesWriteQueue: Promise<void> = Promise.resolve();

export async function loadVerseNotes(): Promise<ScriptureVerseNote[]> {
  try {
    const raw = await AsyncStorage.getItem(VERSE_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is ScriptureVerseNote =>
        Boolean(
          n &&
            typeof n === 'object' &&
            typeof n.id === 'string' &&
            typeof n.trackId === 'string' &&
            typeof n.paragraphIndex === 'number' &&
            Number.isFinite(n.paragraphIndex)
        )
    );
  } catch {
    return [];
  }
}

export function saveVerseNotes(notes: readonly ScriptureVerseNote[]): Promise<void> {
  const op = verseNotesWriteQueue.then(async () => {
    try {
      await AsyncStorage.setItem(VERSE_NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Non-fatal storage error
    }
  });
  verseNotesWriteQueue = op.catch(() => {});
  return op;
}

const SCRIPTURE_INSIGHT_HANT_CHAR_MAP: Record<string, string> = {
  '万': '萬', '与': '與', '严': '嚴', '为': '為', '义': '義', '乡': '鄉', '乱': '亂', '云': '雲',
  '众': '眾', '传': '傳', '体': '體', '养': '養', '净': '淨', '减': '減', '刚': '剛', '劝': '勸',
  '劳': '勞', '动': '動', '华': '華', '参': '參', '双': '雙', '发': '發', '号': '號', '后': '後',
  '听': '聽', '响': '響', '嚣': '囂', '圆': '圓', '圣': '聖', '处': '處', '复': '復', '头': '頭',
  '实': '實', '宽': '寬', '对': '對', '尽': '盡', '师': '師', '并': '並', '庄': '莊', '应': '應',
  '开': '開', '弥': '彌', '弹': '彈', '归': '歸', '当': '當', '恒': '恆', '恶': '惡', '愿': '願',
  '扰': '擾', '护': '護', '摄': '攝', '断': '斷', '无': '無', '时': '時', '昼': '晝', '显': '顯',
  '杂': '雜', '极': '極', '来': '來', '松': '鬆', '乐': '樂', '气': '氣', '汉': '漢', '温': '溫',
  '游': '遊', '滞': '滯', '满': '滿', '灭': '滅', '灵': '靈', '点': '點', '爱': '愛', '现': '現',
  '碍': '礙', '祸': '禍', '禅': '禪', '离': '離', '积': '積', '稳': '穩', '穷': '窮', '笃': '篤',
  '紧': '緊', '纳': '納', '纵': '縱', '纷': '紛', '经': '經', '给': '給', '绝': '絕', '统': '統',
  '继': '繼', '续': '續', '绷': '繃', '缓': '緩', '胜': '勝', '节': '節', '苏': '蘇', '莲': '蓮',
  '药': '藥', '萨': '薩', '蕴': '蘊', '虑': '慮', '虚': '虛', '观': '觀', '规': '規', '觉': '覺',
  '让': '讓', '证': '證', '译': '譯', '诵': '誦', '调': '調', '轻': '輕', '辩': '辯', '达': '達',
  '过': '過', '这': '這', '进': '進', '选': '選', '遥': '遙', '读': '讀', '贤': '賢', '钟': '鐘', '铭': '銘',
  '门': '門', '闲': '閒', '间': '間', '闻': '聞', '阔': '闊', '阳': '陽', '阴': '陰', '际': '際',
  '随': '隨', '难': '難', '静': '靜', '顷': '頃', '顺': '順', '频': '頻', '飞': '飛', '饿': '餓',
  '鱼': '魚', '着': '著',
};

/**
 * Converts Scripture daily gatha/commentary and reader title/subtitle Simplified Chinese
 * copy to Traditional Chinese while preserving 南无 (ná mó), 只, and 累.
 */
export function toZhHantScriptureInsightText(input: string): string {
  if (!input) return input;
  let text = input
    .split('南无').join('__NAMO__')
    .split('复苏').join('復甦')
    .split('粘滞').join('黏滯');
  let out = '';
  for (const ch of text) {
    out += SCRIPTURE_INSIGHT_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out.split('__NAMO__').join('南无');
}
