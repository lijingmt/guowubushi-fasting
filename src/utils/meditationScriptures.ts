import type { Language } from '../i18n/translations';

export type ScriptureTrackId =
  | 'amitabha_chant'
  | 'heart_sutra'
  | 'qingjing_jing'
  | 'amitabha_sutra'
  | 'pumenpin'
  | 'daode_jing'
  | 'diamond_sutra';

export type ScriptureId = 'none' | 'all_mix' | ScriptureTrackId;

export type MokugyoTempoId = 'off' | 'slow' | 'medium' | 'normal' | 'brisk' | 'fast';

export const ALL_SCRIPTURE_TRACK_IDS: readonly ScriptureTrackId[] = [
  'amitabha_chant',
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
/** Default wooden-fish rhythm is 100 BPM (2x faster than the initial 50 BPM). */
export const DEFAULT_MOKUGYO_TEMPO: MokugyoTempoId = 'normal';

export interface MokugyoTempoOption {
  id: MokugyoTempoId;
  bpm: number;
  labelZh: string;
  labelZhHant: string;
  labelEn: string;
  labelEs: string;
  assetFile: string | null;
}

export const MOKUGYO_TEMPO_OPTIONS: readonly MokugyoTempoOption[] = [
  {
    id: 'off',
    bpm: 0,
    labelZh: '关',
    labelZhHant: '關',
    labelEn: 'Off',
    labelEs: 'No',
    assetFile: null,
  },
  {
    id: 'slow',
    bpm: 50,
    labelZh: '50 慢',
    labelZhHant: '50 慢',
    labelEn: '50 Slow',
    labelEs: '50 Lento',
    assetFile: 'mokugyo_50bpm.wav',
  },
  {
    id: 'medium',
    bpm: 75,
    labelZh: '75 缓',
    labelZhHant: '75 緩',
    labelEn: '75 Mild',
    labelEs: '75 Suave',
    assetFile: 'mokugyo_75bpm.wav',
  },
  {
    id: 'normal',
    bpm: 100,
    labelZh: '100 标准',
    labelZhHant: '100 標準',
    labelEn: '100 Std',
    labelEs: '100 Est.',
    assetFile: 'mokugyo_100bpm.wav',
  },
  {
    id: 'brisk',
    bpm: 125,
    labelZh: '125 快',
    labelZhHant: '125 快',
    labelEn: '125 Brisk',
    labelEs: '125 Ágil',
    assetFile: 'mokugyo_125bpm.wav',
  },
  {
    id: 'fast',
    bpm: 150,
    labelZh: '150 疾',
    labelZhHant: '150 疾',
    labelEn: '150 Fast',
    labelEs: '150 Rápido',
    assetFile: 'mokugyo_150bpm.wav',
  },
];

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
    subtitleZh: '七部经典与佛号随机顺序不间断联播 · 可调木鱼节拍无限循环',
    subtitleZhHant: '七部經典與佛號隨機順序不間斷聯播 · 可調木魚節拍無限循環',
    subtitleEn: 'All 7 Chinese scriptures & chants shuffled in endless loop · adjustable mokugyo (Chinese audio)',
    subtitleEs: 'Los 7 textos y cantos en bucle infinito aleatorio · ritmo mokugyo ajustable (audio chino)',
    assetFile: null,
  },
  {
    id: 'amitabha_chant',
    titleZh: '《南无阿弥陀佛》六字洪名（一念代万念）',
    titleZhHant: '《南無阿彌陀佛》六字洪名（一念代萬念）',
    shortZh: '南无阿弥陀佛',
    shortZhHant: '南無阿彌陀佛',
    shortEn: 'Namo Amitabha',
    shortEs: 'Namo Amitabha',
    subtitleZh: '一念代万念 · 正规佛音 ná mó ā mí tuó fó · 可调木鱼无限循环',
    subtitleZhHant: '一念代萬念 · 正規佛音 ná mó ā mí tuó fó · 可調木魚無限循環',
    subtitleEn: 'One-thought Namo Amitabha chant (ná mó ā mí tuó fó) · adjustable mokugyo ∞',
    subtitleEs: 'Canto Namo Amitabha (ná mó ā mí tuó fó) · mokugyo ajustable ∞',
    assetFile: 'amitabha_chant.mp3',
  },
  {
    id: 'heart_sutra',
    titleZh: '《般若波罗蜜多心经》',
    titleZhHant: '《般若波羅蜜多心經》',
    shortZh: '心经',
    shortZhHant: '心經',
    shortEn: 'Heart Sutra',
    shortEs: 'Corazón',
    subtitleZh: '玄奘译 268 字全文 · 可调木鱼节拍无限循环',
    subtitleZhHant: '玄奘譯 268 字全文 · 可調木魚節拍無限循環',
    subtitleEn: 'Heart Sutra (268-char Chinese chant · adjustable mokugyo ∞)',
    subtitleEs: 'Sutra del Corazón (canto en chino · mokugyo ajustable ∞)',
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
    subtitleZh: '正统道藏全文 · 澄心遣欲 · 可调木鱼节拍无限循环',
    subtitleZhHant: '正統道藏全文 · 澄心遣欲 · 可調木魚節拍無限循環',
    subtitleEn: 'Qingjing Jing (Taoist Chinese chant · adjustable mokugyo ∞)',
    subtitleEs: 'Qingjing Jing (canto taoísta chino · mokugyo ajustable ∞)',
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
    subtitleZh: '鸠摩罗什译全文 · 安详净念 · 可调木鱼节拍无限循环',
    subtitleZhHant: '鳩摩羅什譯全文 · 安詳淨念 · 可調木魚節拍無限循環',
    subtitleEn: 'Amitabha Sutra (Chinese chant · adjustable mokugyo ∞)',
    subtitleEs: 'Sutra de Amitabha (canto chino · mokugyo ajustable ∞)',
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
    subtitleZh: '法华经第二十五品全文 · 慈悲可调木鱼无限循环',
    subtitleZhHant: '法華經第二十五品全文 · 慈悲可調木魚無限循環',
    subtitleEn: 'Guanyin Pumenpin (Lotus Sutra Ch.25 Chinese chant · adjustable mokugyo ∞)',
    subtitleEs: 'Guanyin Pumenpin (Loto Cap.25 chino · mokugyo ajustable ∞)',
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
    subtitleZh: '先秦五千言全文 · 沉静可调木鱼节拍无限循环',
    subtitleZhHant: '先秦五千言全文 · 沉靜可調木魚節拍無限循環',
    subtitleEn: 'Tao Te Ching 81 Ch. (Chinese chant · adjustable mokugyo ∞)',
    subtitleEs: 'Tao Te Ching 81 Cap. (canto chino · mokugyo ajustable ∞)',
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
    subtitleZh: '鸠摩罗什译三十二分全文 · 可调木鱼节拍无限循环',
    subtitleZhHant: '鳩摩羅什譯三十二分全文 · 可調木魚節拍無限循環',
    subtitleEn: 'Diamond Sutra 32 Sec. (Chinese chant · adjustable mokugyo ∞)',
    subtitleEs: 'Sutra del Diamante 32 Sec. (canto chino · mokugyo ajustable ∞)',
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
  mokugyoTempoLabel: string;
  mokugyoPillUnit: string;
  offPillLabel: string;
  liveSwitchTitle: string;
  muteBtnLabel: string;
  resumeBtnLabel: string;
  collapseBtnLabel: string;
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
    mokugyoTempoLabel: '🪵 木鱼节奏（默认100拍）',
    mokugyoPillUnit: '拍',
    offPillLabel: '读经：关',
    liveSwitchTitle: '📜 打坐中自由切换经文与木鱼',
    muteBtnLabel: '静音',
    resumeBtnLabel: '继续',
    collapseBtnLabel: '收起',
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
    mokugyoTempoLabel: '🪵 木魚節奏（預設100拍）',
    mokugyoPillUnit: '拍',
    offPillLabel: '讀經：關',
    liveSwitchTitle: '📜 打坐中自由切換經文與木魚',
    muteBtnLabel: '靜音',
    resumeBtnLabel: '繼續',
    collapseBtnLabel: '收起',
  },
  en: {
    sectionTitle: '📜 Scripture Chanting Loop (Chinese Audio)',
    chineseOnlyNotice: 'Audio note: Chanted only in Classical / Traditional Chinese with adjustable mokugyo beat.',
    defaultOffLabel: 'Off by default',
    volumeLabel: 'Vol',
    previewLabel: 'Preview',
    stopLabel: 'Stop',
    playingLabel: 'Looping ∞',
    mutedLabel: 'Muted',
    mixPrefix: 'Mix ∞',
    nowPlayingPrefix: 'Now: ',
    mokugyoTempoLabel: '🪵 Mokugyo Tempo (100 BPM default)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Scripture: Off',
    liveSwitchTitle: '📜 Switch Scripture & Tempo',
    muteBtnLabel: 'Mute',
    resumeBtnLabel: 'Resume',
    collapseBtnLabel: 'Done',
  },
  es: {
    sectionTitle: '📜 Cantos Clásicos (Audio en Chino ∞)',
    chineseOnlyNotice: 'Nota: Los cantos son únicamente en chino clásico/tradicional con pez de madera ajustable.',
    defaultOffLabel: 'Apagado por defecto',
    volumeLabel: 'Vol',
    previewLabel: 'Probar',
    stopLabel: 'Parar',
    playingLabel: 'En bucle ∞',
    mutedLabel: 'Silenciado',
    mixPrefix: 'Mezcla ∞',
    nowPlayingPrefix: 'Sonando: ',
    mokugyoTempoLabel: '🪵 Ritmo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutras: No',
    liveSwitchTitle: '📜 Cambiar Sutra y Ritmo',
    muteBtnLabel: 'Silenciar',
    resumeBtnLabel: 'Reanudar',
    collapseBtnLabel: 'Listo',
  },
  ja: {
    sectionTitle: '📜 経典読誦ループ（中国語音声のみ）',
    chineseOnlyNotice: 'ご注意：経典読誦は中国語（繁体字/古典中国語）音声のみ＋木魚リズム調整可です。',
    defaultOffLabel: '初期設定はオフ',
    volumeLabel: '音量',
    previewLabel: '試聴',
    stopLabel: '停止',
    playingLabel: '無限再生中',
    mutedLabel: '消音',
    mixPrefix: '連続再生',
    nowPlayingPrefix: '再生中：',
    mokugyoTempoLabel: '🪵 木魚テンポ（標準100拍）',
    mokugyoPillUnit: ' BPM',
    offPillLabel: '読誦：オフ',
    liveSwitchTitle: '📜 読誦・木魚テンポ切替',
    muteBtnLabel: '消音',
    resumeBtnLabel: '再開',
    collapseBtnLabel: '閉じる',
  },
  ko: {
    sectionTitle: '📜 경전 독송 반복 (중국어 음성 전용)',
    chineseOnlyNotice: '안내: 경전 낭송 오디오는 중국어(고전/번체)로만 제공되며 목탁 속도를 조절할 수 있습니다.',
    defaultOffLabel: '기본 꺼짐',
    volumeLabel: '음량',
    previewLabel: '미리듣기',
    stopLabel: '정지',
    playingLabel: '무한 반복 중',
    mutedLabel: '음소거',
    mixPrefix: '전체 반복',
    nowPlayingPrefix: '현재: ',
    mokugyoTempoLabel: '🪵 목탁 속도 (기본 100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: '경전: 끔',
    liveSwitchTitle: '📜 경전·목탁 속도 전환',
    muteBtnLabel: '음소거',
    resumeBtnLabel: '계속',
    collapseBtnLabel: '닫기',
  },
  fr: {
    sectionTitle: '📜 Récitation de Sutras (Audio chinois ∞)',
    chineseOnlyNotice: 'Remarque : Récitation uniquement en chinois classique/traditionnel avec tempo mokugyo réglable.',
    defaultOffLabel: 'Désactivé par défaut',
    volumeLabel: 'Vol',
    previewLabel: 'Écouter',
    stopLabel: 'Arrêter',
    playingLabel: 'En boucle ∞',
    mutedLabel: 'Muet',
    mixPrefix: 'Tout ∞',
    nowPlayingPrefix: 'En cours : ',
    mokugyoTempoLabel: '🪵 Tempo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutras : Off',
    liveSwitchTitle: '📜 Changer Sutra et Tempo',
    muteBtnLabel: 'Muet',
    resumeBtnLabel: 'Reprendre',
    collapseBtnLabel: 'Fermer',
  },
  de: {
    sectionTitle: '📜 Sutren-Rezitation (Nur Chinesisch ∞)',
    chineseOnlyNotice: 'Hinweis: Die Rezitation erfolgt ausschließlich auf Chinesisch (klassisch/traditionell) mit einstellbarem Tempo.',
    defaultOffLabel: 'Standardmäßig aus',
    volumeLabel: 'Lautst.',
    previewLabel: 'Anhören',
    stopLabel: 'Stopp',
    playingLabel: 'Endlosschleife',
    mutedLabel: 'Stumm',
    mixPrefix: 'Mix ∞',
    nowPlayingPrefix: 'Läuft: ',
    mokugyoTempoLabel: '🪵 Mokugyo-Tempo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutren: Aus',
    liveSwitchTitle: '📜 Sutra & Tempo wechseln',
    muteBtnLabel: 'Stumm',
    resumeBtnLabel: 'Weiter',
    collapseBtnLabel: 'Fertig',
  },
  pt: {
    sectionTitle: '📜 Recitação de Sutras (Áudio em Chinês ∞)',
    chineseOnlyNotice: 'Aviso: Os cantos estão disponíveis apenas em chinês clássico/tradicional com mokugyo ajustável.',
    defaultOffLabel: 'Desativado por padrão',
    volumeLabel: 'Vol',
    previewLabel: 'Ouvir',
    stopLabel: 'Parar',
    playingLabel: 'Em loop ∞',
    mutedLabel: 'Mudo',
    mixPrefix: 'Tudo ∞',
    nowPlayingPrefix: 'Agora: ',
    mokugyoTempoLabel: '🪵 Ritmo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutras: Off',
    liveSwitchTitle: '📜 Trocar Sutra e Ritmo',
    muteBtnLabel: 'Silenciar',
    resumeBtnLabel: 'Retomar',
    collapseBtnLabel: 'Fechar',
  },
  ru: {
    sectionTitle: '📜 Чтение сутр (только китайский аудио ∞)',
    chineseOnlyNotice: 'Примечание: Чтение сутр доступно только на китайском языке с настраиваемым ритмом мокугё.',
    defaultOffLabel: 'По умолч. выкл',
    volumeLabel: 'Громк.',
    previewLabel: 'Проба',
    stopLabel: 'Стоп',
    playingLabel: 'Повтор ∞',
    mutedLabel: 'Без звука',
    mixPrefix: 'Микс ∞',
    nowPlayingPrefix: 'Сейчас: ',
    mokugyoTempoLabel: '🪵 Ритм мокугё (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Сутры: Выкл',
    liveSwitchTitle: '📜 Сменить сутру и ритм',
    muteBtnLabel: 'Без звука',
    resumeBtnLabel: 'Продолжить',
    collapseBtnLabel: 'Готово',
  },
  ar: {
    sectionTitle: '📜 تلاوة النصوص الكلاسيكية (بالصينية فقط ∞)',
    chineseOnlyNotice: 'ملاحظة: التلاوة الصوتية باللغة الصينية الكلاسيكية/التقليدية فقط مع إيقاع قابل للتعديل.',
    defaultOffLabel: 'إيقاف افتراضياً',
    volumeLabel: 'الصوت',
    previewLabel: 'استماع',
    stopLabel: 'إيقاف',
    playingLabel: 'تكرار لا نهائي',
    mutedLabel: 'مكتوم',
    mixPrefix: 'مزج الكل ∞',
    nowPlayingPrefix: 'الآن: ',
    mokugyoTempoLabel: '🪵 إيقاع الخشب (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'التلاوة: إيقاف',
    liveSwitchTitle: '📜 تبديل السوترا والإيقاع',
    muteBtnLabel: 'كتم',
    resumeBtnLabel: 'استئناف',
    collapseBtnLabel: 'إغلاق',
  },
  it: {
    sectionTitle: '📜 Recitazione Sutra (Solo audio cinese ∞)',
    chineseOnlyNotice: 'Nota: I canti sono esclusivamente in cinese classico/tradizionale con tempo mokugyo regolabile.',
    defaultOffLabel: 'Disattivato di base',
    volumeLabel: 'Vol',
    previewLabel: 'Ascolta',
    stopLabel: 'Ferma',
    playingLabel: 'In loop ∞',
    mutedLabel: 'Muto',
    mixPrefix: 'Misto ∞',
    nowPlayingPrefix: 'In onda: ',
    mokugyoTempoLabel: '🪵 Tempo Mokugyo (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Sutra: Off',
    liveSwitchTitle: '📜 Cambia Sutra e Tempo',
    muteBtnLabel: 'Muto',
    resumeBtnLabel: 'Riprendi',
    collapseBtnLabel: 'Chiudi',
  },
  hi: {
    sectionTitle: '📜 शास्त्रीय सूत्र पाठ (केवल चीनी ऑडियो ∞)',
    chineseOnlyNotice: 'नोट: सूत्र पाठ केवल शास्त्रीय/पारंपरिक चीनी ऑडियो और समायोज्य लकड़ी की ताल में उपलब्ध है।',
    defaultOffLabel: 'डिफ़ॉल्ट रूप से बंद',
    volumeLabel: 'आवाज़',
    previewLabel: 'सुनें',
    stopLabel: 'रोकें',
    playingLabel: 'लगातार चालू ∞',
    mutedLabel: 'म्यूट',
    mixPrefix: 'सभी ∞',
    nowPlayingPrefix: 'अभी: ',
    mokugyoTempoLabel: '🪵 मोग्युओ गति (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'सूत्र: बंद',
    liveSwitchTitle: '📜 सूत्र और गति बदलें',
    muteBtnLabel: 'म्यूट',
    resumeBtnLabel: 'जारी रखें',
    collapseBtnLabel: 'बंद करें',
  },
  vi: {
    sectionTitle: '📜 Tụng Kinh Cổ Điển (Chỉ âm thanh tiếng Trung ∞)',
    chineseOnlyNotice: 'Lưu ý: Kinh văn chỉ có âm thanh tụng bằng tiếng Trung cổ điển/phồn thể với nhịp mõ tùy chỉnh.',
    defaultOffLabel: 'Mặc định tắt',
    volumeLabel: 'Âm lượng',
    previewLabel: 'Nghe thử',
    stopLabel: 'Dừng',
    playingLabel: 'Lặp vô hạn ∞',
    mutedLabel: 'Đã tắt tiếng',
    mixPrefix: 'Phát hết ∞',
    nowPlayingPrefix: 'Đang phát: ',
    mokugyoTempoLabel: '🪵 Nhịp Mõ (Mặc định 100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'Kinh: Tắt',
    liveSwitchTitle: '📜 Đổi kinh & nhịp mõ',
    muteBtnLabel: 'Tắt tiếng',
    resumeBtnLabel: 'Tiếp tục',
    collapseBtnLabel: 'Xong',
  },
  th: {
    sectionTitle: '📜 เสียงสวดพระสูตร (เฉพาะภาษาจีน ∞)',
    chineseOnlyNotice: 'หมายเหตุ: เสียงสวดมีเฉพาะภาษาจีนโบราณ/ตัวเต็ม พร้อมปรับจังหวะเคาะไม้ได้',
    defaultOffLabel: 'ปิดเป็นค่าเริ่มต้น',
    volumeLabel: 'เสียง',
    previewLabel: 'ลองฟัง',
    stopLabel: 'หยุด',
    playingLabel: 'วนซ้ำไม่รู้จบ ∞',
    mutedLabel: 'ปิดเสียง',
    mixPrefix: 'รวมทั้งหมด ∞',
    nowPlayingPrefix: 'กำลังเล่น: ',
    mokugyoTempoLabel: '🪵 จังหวะเคาะไม้ (100 BPM)',
    mokugyoPillUnit: ' BPM',
    offPillLabel: 'สวดมนต์: ปิด',
    liveSwitchTitle: '📜 เปลี่ยนพระสูตรและจังหวะ',
    muteBtnLabel: 'ปิดเสียง',
    resumeBtnLabel: 'เล่นต่อ',
    collapseBtnLabel: 'ปิด',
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

export function isValidMokugyoTempoId(value: unknown): value is MokugyoTempoId {
  return (
    typeof value === 'string' &&
    MOKUGYO_TEMPO_OPTIONS.some((item) => item.id === value)
  );
}

export function getMokugyoTempoMeta(id: MokugyoTempoId): MokugyoTempoOption {
  return MOKUGYO_TEMPO_OPTIONS.find((item) => item.id === id) || MOKUGYO_TEMPO_OPTIONS[3];
}

export function getMokugyoTempoLabel(
  item: MokugyoTempoOption,
  language: Language
): string {
  if (language === 'zh-Hant') return item.labelZhHant;
  if (language === 'zh') return item.labelZh;
  if (language === 'es') return item.labelEs;
  return item.labelEn;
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
