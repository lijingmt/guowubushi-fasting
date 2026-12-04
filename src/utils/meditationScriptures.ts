import type { Language } from '../i18n/translations';

export type ScriptureTrackId =
  | 'heart_sutra'
  | 'qingjing_jing'
  | 'amitabha_sutra'
  | 'pumenpin'
  | 'daode_jing'
  | 'diamond_sutra';

export type ScriptureId = 'none' | 'all_mix' | ScriptureTrackId;

export const ALL_SCRIPTURE_TRACK_IDS: readonly ScriptureTrackId[] = [
  'heart_sutra',
  'qingjing_jing',
  'amitabha_sutra',
  'pumenpin',
  'daode_jing',
  'diamond_sutra',
] as const;

export const DEFAULT_SCRIPTURE_ID: ScriptureId = 'none';
export const SCRIPTURE_VOLUME_STEPS = [0.3, 0.45, 0.65, 0.85] as const;
export const DEFAULT_SCRIPTURE_VOLUME = 0.45;

export interface MeditationScriptureOption {
  id: ScriptureId;
  titleZh: string;
  titleZhHant: string;
  shortZh: string;
  shortZhHant: string;
  shortEn: string;
  shortEs: string;
  subtitleZh: string;
  subtitleZhHant: string;
  subtitleEn: string;
  subtitleEs: string;
  assetFile: string | null;
}

export const MEDITATION_SCRIPTURES: readonly MeditationScriptureOption[] = [
  {
    id: 'none',
    titleZh: '不开启读经（默认）',
    titleZhHant: '不開啟讀經（預設）',
    shortZh: '无',
    shortZhHant: '無',
    shortEn: 'Off',
    shortEs: 'No',
    subtitleZh: '保持安静或仅播放环境白噪音',
    subtitleZhHant: '保持安靜或僅播放環境白噪音',
    subtitleEn: 'Silence or ambient nature sound only',
    subtitleEs: 'Silencio o sonido ambiental únicamente',
    assetFile: null,
  },
  {
    id: 'all_mix',
    titleZh: '全部经文随机联播（无限循环）',
    titleZhHant: '全部經文隨機聯播（無限循環）',
    shortZh: '全部联播 ∞',
    shortZhHant: '全部聯播 ∞',
    shortEn: 'Mix All ∞',
    shortEs: 'Mezclar ∞',
    subtitleZh: '六部经典随机顺序不间断联播 · 轻声木鱼50拍无限循环',
    subtitleZhHant: '六部經典隨機順序不間斷聯播 · 輕聲木魚50拍無限循環',
    subtitleEn: 'All 6 Chinese scriptures shuffled in endless loop · soft mokugyo beat (Chinese audio)',
    subtitleEs: 'Los 6 textos en bucle infinito aleatorio · pez de madera suave (audio en chino)',
    assetFile: null,
  },
  {
    id: 'heart_sutra',
    titleZh: '《般若波罗蜜多心经》',
    titleZhHant: '《般若波羅蜜多心經》',
    shortZh: '心经',
    shortZhHant: '心經',
    shortEn: 'Heart Sutra',
    shortEs: 'Corazón',
    subtitleZh: '玄奘译 268 字全文 · 轻声木鱼 50 拍无限循环',
    subtitleZhHant: '玄奘譯 268 字全文 · 輕聲木魚 50 拍無限循環',
    subtitleEn: 'Heart Sutra (268-char Chinese chant · soft mokugyo ∞)',
    subtitleEs: 'Sutra del Corazón (canto en chino · pez de madera ∞)',
    assetFile: 'heart_sutra.mp3',
  },
  {
    id: 'qingjing_jing',
    titleZh: '《太上老君说常清静经》',
    titleZhHant: '《太上老君說常清靜經》',
    shortZh: '清静经',
    shortZhHant: '清靜經',
    shortEn: 'Qingjing',
    shortEs: 'Qingjing',
    subtitleZh: '正统道藏全文 · 澄心遣欲 · 轻木鱼无限循环',
    subtitleZhHant: '正統道藏全文 · 澄心遣欲 · 輕木魚無限循環',
    subtitleEn: 'Qingjing Jing (Taoist Chinese chant · soft mokugyo ∞)',
    subtitleEs: 'Qingjing Jing (canto taoísta en chino · pulso suave ∞)',
    assetFile: 'qingjing_jing.mp3',
  },
  {
    id: 'amitabha_sutra',
    titleZh: '《佛说阿弥陀经》',
    titleZhHant: '《佛說阿彌陀經》',
    shortZh: '阿弥陀经',
    shortZhHant: '阿彌陀經',
    shortEn: 'Amitabha',
    shortEs: 'Amitabha',
    subtitleZh: '鸠摩罗什译全文 · 安详净念 · 轻木鱼无限循环',
    subtitleZhHant: '鳩摩羅什譯全文 · 安詳淨念 · 輕木魚無限循環',
    subtitleEn: 'Amitabha Sutra (Chinese chant · soft mokugyo ∞)',
    subtitleEs: 'Sutra de Amitabha (canto en chino · pez de madera ∞)',
    assetFile: 'amitabha_sutra.mp3',
  },
  {
    id: 'pumenpin',
    titleZh: '《观世音菩萨普门品》',
    titleZhHant: '《觀世音菩薩普門品》',
    shortZh: '普门品',
    shortZhHant: '普門品',
    shortEn: 'Pumenpin',
    shortEs: 'Pumenpin',
    subtitleZh: '法华经第二十五品全文 · 慈悲轻木鱼无限循环',
    subtitleZhHant: '法華經第二十五品全文 · 慈悲輕木魚無限循環',
    subtitleEn: 'Guanyin Pumenpin (Lotus Sutra Ch.25 Chinese chant ∞)',
    subtitleEs: 'Guanyin Pumenpin (Sutra del Loto Cap.25 en chino ∞)',
    assetFile: 'pumenpin.mp3',
  },
  {
    id: 'daode_jing',
    titleZh: '《道德经》八十一章全文',
    titleZhHant: '《道德經》八十一章全文',
    shortZh: '道德经',
    shortZhHant: '道德經',
    shortEn: 'Tao Te Ching',
    shortEs: 'Tao Te Ching',
    subtitleZh: '先秦五千言全文 · 沉静轻木鱼无限循环',
    subtitleZhHant: '先秦五千言全文 · 沉靜輕木魚無限循環',
    subtitleEn: 'Tao Te Ching 81 Ch. (Chinese chant · soft mokugyo ∞)',
    subtitleEs: 'Tao Te Ching 81 Cap. (canto en chino · pulso suave ∞)',
    assetFile: 'daode_jing.mp3',
  },
  {
    id: 'diamond_sutra',
    titleZh: '《金刚般若波罗蜜经》全文',
    titleZhHant: '《金剛般若波羅蜜經》全文',
    shortZh: '金刚经',
    shortZhHant: '金剛經',
    shortEn: 'Diamond Sutra',
    shortEs: 'Diamante',
    subtitleZh: '鸠摩罗什译三十二分全文 · 轻声木鱼无限循环',
    subtitleZhHant: '鳩摩羅什譯三十二分全文 · 輕聲木魚無限循環',
    subtitleEn: 'Diamond Sutra 32 Sec. (Chinese chant · soft mokugyo ∞)',
    subtitleEs: 'Sutra del Diamante 32 Sec. (canto en chino · ritmo suave ∞)',
    assetFile: 'diamond_sutra.mp3',
  },
];

export interface ScriptureUiStrings {
  sectionTitle: string;
  chineseOnlyNotice: string | null;
  defaultOffLabel: string;
  volumeLabel: string;
  previewLabel: string;
  stopLabel: string;
  playingLabel: string;
  mutedLabel: string;
  mixPrefix: string;
  nowPlayingPrefix: string;
}

const SCRIPTURE_UI_MAP: Record<Language, ScriptureUiStrings> = {
  zh: {
    sectionTitle: '📜 经典诵经背景（轻木鱼无限循环）',
    chineseOnlyNotice: null,
    defaultOffLabel: '默认关闭',
    volumeLabel: '音量',
    previewLabel: '试听',
    stopLabel: '停止',
    playingLabel: '循环诵经中',
    mutedLabel: '已静音',
    mixPrefix: '联播',
    nowPlayingPrefix: '当前：',
  },
  'zh-Hant': {
    sectionTitle: '📜 經典誦經背景（輕木魚無限循環）',
    chineseOnlyNotice: null,
    defaultOffLabel: '預設關閉',
    volumeLabel: '音量',
    previewLabel: '試聽',
    stopLabel: '停止',
    playingLabel: '循環誦經中',
    mutedLabel: '已靜音',
    mixPrefix: '聯播',
    nowPlayingPrefix: '當前：',
  },
  en: {
    sectionTitle: '📜 Scripture Chanting Loop (Chinese Audio)',
    chineseOnlyNotice: 'Audio note: Chanted only in Classical / Traditional Chinese with soft mokugyo beat.',
    defaultOffLabel: 'Off by default',
    volumeLabel: 'Vol',
    previewLabel: 'Preview',
    stopLabel: 'Stop',
    playingLabel: 'Looping ∞',
    mutedLabel: 'Muted',
    mixPrefix: 'Mix ∞',
    nowPlayingPrefix: 'Now: ',
  },
  es: {
    sectionTitle: '📜 Cantos Clásicos (Audio en Chino ∞)',
    chineseOnlyNotice: 'Nota: Los cantos son únicamente en chino clásico/tradicional con pez de madera.',
    defaultOffLabel: 'Apagado por defecto',
    volumeLabel: 'Vol',
    previewLabel: 'Probar',
    stopLabel: 'Parar',
    playingLabel: 'En bucle ∞',
    mutedLabel: 'Silenciado',
    mixPrefix: 'Mezcla ∞',
    nowPlayingPrefix: 'Sonando: ',
  },
  ja: {
    sectionTitle: '📜 経典読誦ループ（中国語音声のみ）',
    chineseOnlyNotice: 'ご注意：経典読誦は中国語（繁体字/古典中国語）音声のみ＋木魚リズムです。',
    defaultOffLabel: '初期設定はオフ',
    volumeLabel: '音量',
    previewLabel: '試聴',
    stopLabel: '停止',
    playingLabel: '無限再生中',
    mutedLabel: '消音',
    mixPrefix: '連続再生',
    nowPlayingPrefix: '再生中：',
  },
  ko: {
    sectionTitle: '📜 경전 독송 반복 (중국어 음성 전용)',
    chineseOnlyNotice: '안내: 경전 낭송 오디오는 중국어(고전/번체)로만 제공되며 목탁 박자가 함께합니다.',
    defaultOffLabel: '기본 꺼짐',
    volumeLabel: '음량',
    previewLabel: '미리듣기',
    stopLabel: '정지',
    playingLabel: '무한 반복 중',
    mutedLabel: '음소거',
    mixPrefix: '전체 반복',
    nowPlayingPrefix: '현재: ',
  },
  fr: {
    sectionTitle: '📜 Récitation de Sutras (Audio chinois ∞)',
    chineseOnlyNotice: 'Remarque : Récitation uniquement en chinois classique/traditionnel avec mokugyo.',
    defaultOffLabel: 'Désactivé par défaut',
    volumeLabel: 'Vol',
    previewLabel: 'Écouter',
    stopLabel: 'Arrêter',
    playingLabel: 'En boucle ∞',
    mutedLabel: 'Muet',
    mixPrefix: 'Tout ∞',
    nowPlayingPrefix: 'En cours : ',
  },
  de: {
    sectionTitle: '📜 Sutren-Rezitation (Nur Chinesisch ∞)',
    chineseOnlyNotice: 'Hinweis: Die Rezitation erfolgt ausschließlich auf Chinesisch (klassisch/traditionell).',
    defaultOffLabel: 'Standardmäßig aus',
    volumeLabel: 'Lautst.',
    previewLabel: 'Anhören',
    stopLabel: 'Stopp',
    playingLabel: 'Endlosschleife',
    mutedLabel: 'Stumm',
    mixPrefix: 'Mix ∞',
    nowPlayingPrefix: 'Läuft: ',
  },
  pt: {
    sectionTitle: '📜 Recitação de Sutras (Áudio em Chinês ∞)',
    chineseOnlyNotice: 'Aviso: Os cantos estão disponíveis apenas em chinês clássico/tradicional com mokugyo.',
    defaultOffLabel: 'Desativado por padrão',
    volumeLabel: 'Vol',
    previewLabel: 'Ouvir',
    stopLabel: 'Parar',
    playingLabel: 'Em loop ∞',
    mutedLabel: 'Mudo',
    mixPrefix: 'Tudo ∞',
    nowPlayingPrefix: 'Agora: ',
  },
  ru: {
    sectionTitle: '📜 Чтение сутр (только китайский аудио ∞)',
    chineseOnlyNotice: 'Примечание: Чтение сутр доступно только на китайском языке с мягким ритмом мокугё.',
    defaultOffLabel: 'По умолч. выкл',
    volumeLabel: 'Громк.',
    previewLabel: 'Проба',
    stopLabel: 'Стоп',
    playingLabel: 'Повтор ∞',
    mutedLabel: 'Без звука',
    mixPrefix: 'Микс ∞',
    nowPlayingPrefix: 'Сейчас: ',
  },
  ar: {
    sectionTitle: '📜 تلاوة النصوص الكلاسيكية (بالصينية فقط ∞)',
    chineseOnlyNotice: 'ملاحظة: التلاوة الصوتية باللغة الصينية الكلاسيكية/التقليدية فقط مع إيقاع خشبي خفيف.',
    defaultOffLabel: 'إيقاف افتراضياً',
    volumeLabel: 'الصوت',
    previewLabel: 'استماع',
    stopLabel: 'إيقاف',
    playingLabel: 'تكرار لا نهائي',
    mutedLabel: 'مكتوم',
    mixPrefix: 'مزج الكل ∞',
    nowPlayingPrefix: 'الآن: ',
  },
  it: {
    sectionTitle: '📜 Recitazione Sutra (Solo audio cinese ∞)',
    chineseOnlyNotice: 'Nota: I canti sono esclusivamente in cinese classico/tradizionale con mokugyo.',
    defaultOffLabel: 'Disattivato di base',
    volumeLabel: 'Vol',
    previewLabel: 'Ascolta',
    stopLabel: 'Ferma',
    playingLabel: 'In loop ∞',
    mutedLabel: 'Muto',
    mixPrefix: 'Misto ∞',
    nowPlayingPrefix: 'In onda: ',
  },
  hi: {
    sectionTitle: '📜 शास्त्रीय सूत्र पाठ (केवल चीनी ऑडियो ∞)',
    chineseOnlyNotice: 'नोट: सूत्र पाठ केवल शास्त्रीय/पारंपरिक चीनी ऑडियो और हल्की लकड़ी की ताल में उपलब्ध है।',
    defaultOffLabel: 'डिफ़ॉल्ट रूप से बंद',
    volumeLabel: 'आवाज़',
    previewLabel: 'सुनें',
    stopLabel: 'रोकें',
    playingLabel: 'लगातार चालू ∞',
    mutedLabel: 'म्यूट',
    mixPrefix: 'सभी ∞',
    nowPlayingPrefix: 'अभी: ',
  },
  vi: {
    sectionTitle: '📜 Tụng Kinh Cổ Điển (Chỉ âm thanh tiếng Trung ∞)',
    chineseOnlyNotice: 'Lưu ý: Kinh văn chỉ có âm thanh tụng bằng tiếng Trung cổ điển/phồn thể kèm nhịp mõ nhẹ.',
    defaultOffLabel: 'Mặc định tắt',
    volumeLabel: 'Âm lượng',
    previewLabel: 'Nghe thử',
    stopLabel: 'Dừng',
    playingLabel: 'Lặp vô hạn ∞',
    mutedLabel: 'Đã tắt tiếng',
    mixPrefix: 'Phát hết ∞',
    nowPlayingPrefix: 'Đang phát: ',
  },
  th: {
    sectionTitle: '📜 เสียงสวดพระสูตร (เฉพาะภาษาจีน ∞)',
    chineseOnlyNotice: 'หมายเหตุ: เสียงสวดมีเฉพาะภาษาจีนโบราณ/ตัวเต็ม พร้อมจังหวะเคาะไม้เบาๆ เท่านั้น',
    defaultOffLabel: 'ปิดเป็นค่าเริ่มต้น',
    volumeLabel: 'เสียง',
    previewLabel: 'ลองฟัง',
    stopLabel: 'หยุด',
    playingLabel: 'วนซ้ำไม่รู้จบ ∞',
    mutedLabel: 'ปิดเสียง',
    mixPrefix: 'รวมทั้งหมด ∞',
    nowPlayingPrefix: 'กำลังเล่น: ',
  },
};

export function isChineseScriptureLocale(language: Language): boolean {
  return language === 'zh' || language === 'zh-Hant';
}

/**
 * Scripture chanting selector is open across all UI languages (non-Chinese UI
 * clearly indicates that the chanted vocal track is in Chinese only).
 */
export function isScriptureChantingAvailableForLanguage(_language: Language): boolean {
  return true;
}

export function getScriptureShortLabel(
  item: MeditationScriptureOption,
  language: Language
): string {
  if (language === 'zh-Hant') return item.shortZhHant;
  if (language === 'zh') return item.shortZh;
  if (language === 'es') return item.shortEs;
  return item.shortEn;
}

export function getScriptureSubtitle(
  item: MeditationScriptureOption,
  language: Language
): string {
  if (language === 'zh-Hant') return item.subtitleZhHant;
  if (language === 'zh') return item.subtitleZh;
  if (language === 'es') return item.subtitleEs;
  return item.subtitleEn;
}

export function getScriptureUiStrings(language: Language): ScriptureUiStrings {
  return SCRIPTURE_UI_MAP[language] || SCRIPTURE_UI_MAP.en;
}

/**
 * Builds a shuffled queue of all 6 scripture tracks and ensures the first track
 * does not repeat the previous cycle's final track back-to-back.
 */
export function buildShuffledScriptureQueue(
  lastTrack?: ScriptureTrackId,
  rng: () => number = Math.random
): ScriptureTrackId[] {
  const queue: ScriptureTrackId[] = [...ALL_SCRIPTURE_TRACK_IDS];
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = queue[i];
    queue[i] = queue[j];
    queue[j] = tmp;
  }
  if (lastTrack && queue.length > 1 && queue[0] === lastTrack) {
    const first = queue[0];
    queue[0] = queue[1];
    queue[1] = first;
  }
  return queue;
}

export function isValidScriptureId(value: unknown): value is ScriptureId {
  return (
    typeof value === 'string' &&
    MEDITATION_SCRIPTURES.some((item) => item.id === value)
  );
}

export function getScriptureMeta(id: ScriptureId): MeditationScriptureOption {
  return MEDITATION_SCRIPTURES.find((item) => item.id === id) || MEDITATION_SCRIPTURES[0];
}
