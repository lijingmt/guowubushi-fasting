import type { Language } from '../i18n/translations';

export type IntlClassicLanguage = Exclude<Language, 'zh' | 'zh-Hant'>;

export interface IntlClassicTrack {
  id: string;
  lang: string;
  pillar: string;
  subType: 'scripture' | 'classic';
  title: string;
  author: string;
  subtitle: string;
  filename: string;
  bytes: number;
  durationSec: number;
  sha256?: string;
  cloudUrl: string;
  isFreeForever: true;
}

export const INTL_RELEASE_TAG = 'classics-audio-intl-v1';
export const INTL_RELEASE_BASE = `https://github.com/lijingmt/guowubushi-fasting/releases/download/${INTL_RELEASE_TAG}`;

export const INTL_LISTENING_LANGS: readonly IntlClassicLanguage[] = [
  'en',
  'es',
  'ja',
  'ko',
  'fr',
  'de',
  'pt',
  'ru',
  'ar',
  'it',
  'hi',
  'vi',
  'th',
] as const;

export const INTL_LISTENING_TAB_LABELS: Record<Language, string> = {
  zh: '听经',
  'zh-Hant': '聽經',
  en: 'Listen',
  es: 'Audio',
  ja: '聴経',
  ko: '경전',
  fr: 'Écoute',
  de: 'Hören',
  pt: 'Ouvir',
  ru: 'Аудио',
  ar: 'استماع',
  it: 'Ascolto',
  hi: 'सुनें',
  vi: 'Nghe',
  th: 'ฟังธรรม',
};

export function getIntlListeningTabLabel(language: Language): string {
  if (typeof language !== 'string') return 'Listen';
  const raw = language.trim();
  if (Object.prototype.hasOwnProperty.call(INTL_LISTENING_TAB_LABELS, raw)) {
    return INTL_LISTENING_TAB_LABELS[raw as Language];
  }
  const lower = raw.toLowerCase().replace(/_/g, '-');
  if (lower.startsWith('zh-hans')) {
    return INTL_LISTENING_TAB_LABELS.zh;
  }
  if (
    lower === 'zh-hant' ||
    lower.startsWith('zh-hant-') ||
    lower.startsWith('zh-tw') ||
    lower.startsWith('zh-hk') ||
    lower.startsWith('zh-mo')
  ) {
    return INTL_LISTENING_TAB_LABELS['zh-Hant'];
  }
  if (lower === 'zh' || lower.startsWith('zh-')) {
    return INTL_LISTENING_TAB_LABELS.zh;
  }
  const base = lower.split('-')[0];
  if (Object.prototype.hasOwnProperty.call(INTL_LISTENING_TAB_LABELS, base)) {
    return INTL_LISTENING_TAB_LABELS[base as Language];
  }
  return 'Listen';
}

export function normalizeIntlAudioLang(language: Language): IntlClassicLanguage {
  if (typeof language !== 'string') return 'en';
  const lower = language.trim().toLowerCase().replace(/_/g, '-');
  if (!lower || lower === 'zh' || lower.startsWith('zh-')) return 'en';
  if ((INTL_LISTENING_LANGS as readonly string[]).includes(lower)) {
    return lower as IntlClassicLanguage;
  }
  const base = lower.split('-')[0];
  if ((INTL_LISTENING_LANGS as readonly string[]).includes(base)) {
    return base as IntlClassicLanguage;
  }
  return 'en';
}

export function getIntlClassicCloudUrl(lang: IntlClassicLanguage, filename: string): string {
  const clean = typeof filename === 'string' ? filename.trim() : '';
  if (
    !clean ||
    clean.includes('..') ||
    clean.includes('/') ||
    clean.includes('\\') ||
    /[\r\n\0?#]/.test(clean)
  ) {
    return '';
  }
  return `${INTL_RELEASE_BASE}/${encodeURIComponent(clean)}`;
}

export interface IntlListeningUiCopy {
  headerTitle: string;
  freeBadge: string;
  searchPlaceholder: string;
  filterAll: string;
  filterBuddhist: string;
  filterDaoist: string;
  filterConfucian: string;
  filterMedical: string;
  filterOffline: string;
  offlineReadyTag: string;
  streamTag: string;
  readerBtn: string;
  posterBtn: string;
  shareBtn: string;
  closeBtn: string;
  tapLineHint: string;
  syncingLabel: string;
  syncDoneLabel: string;
  originalCredit: string;
  ambientNone: string;
  sleepOff: string;
  resumePrefix: string;
  listenedLabel: string;
  tapToResumeHint: string;
  restartBtn: string;
  foundResultsLabel: string;
  searchAllLabel: string;
  resetBtn: string;
  resumeShortTag: string;
  todayPlaysLabel: string;
  loadingPctLabel: string;
  woodenFishOnLabel: string;
  woodenFishOffLabel: string;
  posterShareTitle: string;
  exportFailedTitle: string;
  exportFailedMsg: string;
  aiTranslationDisclaimer: string;
}

const DEFAULT_EN_COPY: IntlListeningUiCopy = {
  headerTitle: 'Eastern Wisdom',
  freeBadge: '100% Free',
  searchPlaceholder: 'Search Heart Sutra, Tao Te Ching, Diamond Sutra...',
  filterAll: 'All',
  filterBuddhist: 'Buddhism',
  filterDaoist: 'Daoism',
  filterConfucian: 'Confucian',
  filterMedical: 'Wellness',
  filterOffline: 'Offline',
  offlineReadyTag: 'Offline',
  streamTag: 'Cloud HD',
  readerBtn: 'Text',
  posterBtn: 'Poster',
  shareBtn: 'Share',
  closeBtn: 'Close',
  tapLineHint: 'Tap any line to jump playback',
  syncingLabel: 'Caching offline audio...',
  syncDoneLabel: 'All classics cached offline',
  originalCredit: 'AI Translation (Original Chinese Classic as Standard) & Gemini Calm Narration · Public Domain',
  ambientNone: 'Mute',
  sleepOff: 'Off',
  resumePrefix: 'Resume',
  listenedLabel: 'Listened',
  tapToResumeHint: 'Tap to continue',
  restartBtn: 'Restart',
  foundResultsLabel: 'tracks matched',
  searchAllLabel: 'Search all',
  resetBtn: 'Reset',
  resumeShortTag: 'Resume',
  todayPlaysLabel: 'Today',
  loadingPctLabel: 'Loading',
  woodenFishOnLabel: '🪵 Mokugyo ON',
  woodenFishOffLabel: '🪵 Mokugyo',
  posterShareTitle: 'Share Wisdom Quote Poster',
  exportFailedTitle: 'Export Failed',
  exportFailedMsg: 'Please try sharing again shortly.',
  aiTranslationDisclaimer:
    'AI Translation Notice: Translated by AI for reference only. If anything seems inaccurate, please refer to the original Chinese classic text as the authoritative standard.',
};

const INTL_UI_OVERRIDES: Partial<Record<IntlClassicLanguage, Partial<IntlListeningUiCopy>>> = {
  es: {
    headerTitle: 'Sabiduría Oriental',
    freeBadge: 'Gratis',
    searchPlaceholder: 'Buscar Sutra del Corazón, Tao Te Ching...',
    filterAll: 'Todos',
    filterBuddhist: 'Budismo',
    filterDaoist: 'Taoísmo',
    filterConfucian: 'Confucio',
    filterMedical: 'Salud',
    filterOffline: 'Sin red',
    offlineReadyTag: 'Offline',
    streamTag: 'Nube HD',
    readerBtn: 'Texto',
    posterBtn: 'Póster',
    shareBtn: 'Compartir',
    closeBtn: 'Cerrar',
    tapLineHint: 'Toca una línea para saltar el audio',
    syncDoneLabel: 'Clásicos guardados sin conexión',
    originalCredit: 'Traducción original NoonFast & Voz Gemini 3.8 · Dominio público',
    ambientNone: 'Silencio',
    sleepOff: 'No',
    resumePrefix: 'Continuar',
    listenedLabel: 'Escuchado',
    tapToResumeHint: 'Toca para seguir',
    restartBtn: 'Reiniciar',
    foundResultsLabel: 'clásicos hallados',
    searchAllLabel: 'Buscar en todos',
    resetBtn: 'Restablecer',
    resumeShortTag: 'Seguir',
    todayPlaysLabel: 'Hoy',
    loadingPctLabel: 'Cargando',
    woodenFishOnLabel: '🪵 Pez ON',
    woodenFishOffLabel: '🪵 Pez',
    posterShareTitle: 'Compartir póster de sabiduría',
    exportFailedTitle: 'Error al exportar',
    exportFailedMsg: 'Intenta compartir de nuevo en unos momentos.',
    aiTranslationDisclaimer:
      'Aviso de traducción por IA: Traducido por IA solo como referencia. Ante cualquier duda, toma como base el texto clásico original en chino.',
  },
  ja: {
    headerTitle: '東洋古典・瞑想朗読',
    freeBadge: '永久無料',
    searchPlaceholder: '般若心経・老子道徳経・金剛経を検索…',
    filterAll: 'すべて',
    filterBuddhist: '仏典',
    filterDaoist: '道家',
    filterConfucian: '儒学',
    filterMedical: '養生',
    filterOffline: 'オフライン',
    readerBtn: '本文',
    posterBtn: 'カード',
    shareBtn: '共有',
    closeBtn: '閉じる',
    tapLineHint: '行をタップして再生位置を移動',
    originalCredit: '過午不食（NoonFast）AI翻訳（中国語原典基準）・Gemini 朗読',
    resumePrefix: '前回の続き',
    listenedLabel: '再生済み',
    tapToResumeHint: 'タップで再開',
    restartBtn: '最初から',
    foundResultsLabel: '件の一致',
    searchAllLabel: '全件検索',
    resetBtn: 'リセット',
    resumeShortTag: '続き',
    todayPlaysLabel: '今日',
    loadingPctLabel: '読込中',
    woodenFishOnLabel: '🪵 木魚 ON',
    woodenFishOffLabel: '🪵 木魚',
    aiTranslationDisclaimer:
      'AI翻訳に関する注記：本翻訳はAIによる参考訳です。意味に不明点がある場合は、中国語古典の原文を基準としてご参照ください。',
  },
  ko: {
    headerTitle: '동양 고전 명상 오디오',
    freeBadge: '평생 무료',
    searchPlaceholder: '반야심경, 도덕경, 금강경 검색…',
    filterAll: '전체',
    filterBuddhist: '불교',
    filterDaoist: '도가',
    filterConfucian: '유학',
    filterMedical: '양생',
    filterOffline: '오프라인',
    readerBtn: '원문',
    posterBtn: '포스터',
    shareBtn: '공유',
    closeBtn: '닫기',
    tapLineHint: '문장을 탭하면 해당 위치로 이동합니다',
    originalCredit: 'NoonFast AI 번역(중국어 원전 기준) 및 Gemini 명상 음성',
    resumePrefix: '이어 듣기',
    restartBtn: '처음부터',
    resetBtn: '초기화',
    woodenFishOnLabel: '🪵 목탁 ON',
    woodenFishOffLabel: '🪵 목탁',
    aiTranslationDisclaimer:
      'AI 번역 안내: 본 번역은 AI가 생성한 참고용입니다. 정확하지 않은 부분이 있다면 원문 한문 고전을 기준으로 삼아 주십시오.',
  },
  fr: {
    headerTitle: 'Sagesse Orientale',
    freeBadge: 'Gratuit',
    searchPlaceholder: 'Sûtra du Cœur, Tao Te King...',
    filterAll: 'Tous',
    filterBuddhist: 'Bouddhisme',
    filterDaoist: 'Taoïsme',
    filterConfucian: 'Confucius',
    filterMedical: 'Santé',
    filterOffline: 'Hors ligne',
    readerBtn: 'Texte',
    posterBtn: 'Affiche',
    shareBtn: 'Partager',
    closeBtn: 'Fermer',
    aiTranslationDisclaimer:
      'Note : Traduction générée par IA à titre indicatif uniquement. En cas d’imprécision, veuillez vous référer au texte classique chinois original.',
  },
  de: {
    headerTitle: 'Östliche Weisheit',
    freeBadge: 'Kostenlos',
    searchPlaceholder: 'Herz-Sutra, Tao Te King suchen...',
    filterAll: 'Alle',
    filterBuddhist: 'Buddhismus',
    filterDaoist: 'Daoismus',
    filterConfucian: 'Konfuzius',
    filterMedical: 'Heilkunde',
    filterOffline: 'Offline',
    readerBtn: 'Text',
    posterBtn: 'Poster',
    shareBtn: 'Teilen',
    closeBtn: 'Schließen',
    aiTranslationDisclaimer:
      'KI-Übersetzungshinweis: Nur zur Orientierung durch KI übersetzt. Maßgeblich ist stets der chinesische Originaltext des Klassikers.',
  },
  pt: {
    headerTitle: 'Sabedoria Oriental',
    freeBadge: 'Grátis',
    searchPlaceholder: 'Buscar Sutra do Coração, Tao Te Ching...',
    filterAll: 'Todos',
    filterBuddhist: 'Budismo',
    filterDaoist: 'Taoísmo',
    filterConfucian: 'Confúcio',
    filterMedical: 'Medicina',
    filterOffline: 'Offline',
    readerBtn: 'Texto',
    posterBtn: 'Pôster',
    shareBtn: 'Compartilhar',
    closeBtn: 'Fechar',
    aiTranslationDisclaimer:
      'Aviso de tradução por IA: Tradução gerada por IA apenas para referência. Em caso de dúvida, considere o texto clássico original em chinês.',
  },
  ru: {
    headerTitle: 'Восточная классика',
    freeBadge: 'Бесплатно',
    searchPlaceholder: 'Поиск: Сутра сердца, Дао дэ цзин...',
    filterAll: 'Все',
    filterBuddhist: 'Буддизм',
    filterDaoist: 'Даосизм',
    filterConfucian: 'Конфуций',
    filterMedical: 'Медицина',
    filterOffline: 'Офлайн',
    readerBtn: 'Текст',
    posterBtn: 'Постер',
    shareBtn: 'Поделиться',
    closeBtn: 'Закрыть',
    aiTranslationDisclaimer:
      'Примечание: перевод выполнен ИИ для ознакомления. При неточностях ориентируйтесь на китайский классический оригинал.',
  },
  ar: {
    headerTitle: 'روائع الحكمة الشرقية',
    freeBadge: 'مجاني',
    searchPlaceholder: 'ابحث عن سوترا القلب أو داو دي جينغ...',
    filterAll: 'الكل',
    filterBuddhist: 'البوذية',
    filterDaoist: 'الطاوية',
    filterConfucian: 'الكونفوشيوسية',
    filterMedical: 'الطب',
    filterOffline: 'دون إنترنت',
    readerBtn: 'النص',
    posterBtn: 'بطاقة',
    shareBtn: 'مشاركة',
    closeBtn: 'إغلاق',
    aiTranslationDisclaimer:
      'ملاحظة: هذه الترجمة بالذكاء الاصطناعي للاسترشاد فقط. عند وجود أي عدم دقة، يُرجى الرجوع إلى النص الكلاسيكي الصيني الأصلي.',
  },
  it: {
    headerTitle: 'Saggezza Orientale',
    freeBadge: 'Gratis',
    searchPlaceholder: 'Cerca Sutra del Cuore, Tao Te Ching...',
    filterAll: 'Tutti',
    filterBuddhist: 'Buddhismo',
    filterDaoist: 'Taoismo',
    filterConfucian: 'Confucio',
    filterMedical: 'Medicina',
    filterOffline: 'Offline',
    readerBtn: 'Testo',
    posterBtn: 'Poster',
    shareBtn: 'Condividi',
    closeBtn: 'Chiudi',
    aiTranslationDisclaimer:
      'Nota: traduzione generata da IA solo a scopo indicativo. In caso di dubbi, fare riferimento al testo classico cinese originale.',
  },
  hi: {
    headerTitle: 'पूर्वी ज्ञान श्रवण',
    freeBadge: 'निःशुल्क',
    searchPlaceholder: 'हृदय सूत्र, ताओ ते चिंग खोजें...',
    filterAll: 'सभी',
    filterBuddhist: 'बौद्ध',
    filterDaoist: 'ताओ',
    filterConfucian: 'कन्फ्यूशियस',
    filterMedical: 'आयुर्विज्ञान',
    filterOffline: 'ऑफ़लाइन',
    readerBtn: 'पाठ',
    posterBtn: 'पोस्टर',
    shareBtn: 'साझा करें',
    closeBtn: 'बंद करें',
    aiTranslationDisclaimer:
      'AI अनुवाद सूचना: यह केवल संदर्भ हेतु AI अनुवाद है। किसी भी संदेह में मूल चीनी शास्त्रीय ग्रंथ को ही प्रामाणिक मानें।',
  },
  vi: {
    headerTitle: 'Kinh Điển Đông Phương',
    freeBadge: 'Miễn phí',
    searchPlaceholder: 'Tìm Tâm Kinh, Đạo Đức Kinh, Kinh Kim Cang...',
    filterAll: 'Tất cả',
    filterBuddhist: 'Phật học',
    filterDaoist: 'Đạo gia',
    filterConfucian: 'Nho gia',
    filterMedical: 'Y học',
    filterOffline: 'Ngoại tuyến',
    readerBtn: 'Văn bản',
    posterBtn: 'Áp phích',
    shareBtn: 'Chia sẻ',
    closeBtn: 'Đóng',
    aiTranslationDisclaimer:
      'Lưu ý dịch AI: Bản dịch do AI thực hiện chỉ mang tính tham khảo. Nếu có sai lệch, vui lòng đối chiếu nguyên bản kinh điển tiếng Trung.',
  },
  th: {
    headerTitle: 'คัมภีร์ปัญญาตะวันออก',
    freeBadge: 'ฟังฟรี',
    searchPlaceholder: 'ค้นหา ปรัชญาปารมิตาหฤทัยสูตร, เต้าเต๋อจิง...',
    filterAll: 'ทั้งหมด',
    filterBuddhist: 'พุทธ',
    filterDaoist: 'เต๋า',
    filterConfucian: 'ขงจื๊อ',
    filterMedical: 'การแพทย์',
    filterOffline: 'ออฟไลน์',
    readerBtn: 'บทอ่าน',
    posterBtn: 'โปสเตอร์',
    shareBtn: 'แชร์',
    closeBtn: 'ปิด',
    aiTranslationDisclaimer:
      'หมายเหตุการแปลโดย AI: แปลโดย AI เพื่อใช้อ้างอิงเท่านั้น หากมีข้อคลาดเคลื่อนโปรดยึดคัมภีร์ภาษาจีนต้นฉบับเป็นหลัก',
  },
};

export function getIntlListeningUiCopy(language: Language): IntlListeningUiCopy {
  const norm = normalizeIntlAudioLang(language);
  const override = Object.prototype.hasOwnProperty.call(INTL_UI_OVERRIDES, norm)
    ? INTL_UI_OVERRIDES[norm]
    : undefined;
  return {
    ...DEFAULT_EN_COPY,
    ...(override || {}),
  };
}

export const INTL_CORE_CLASSICS_FALLBACK: ReadonlyArray<{
  id: string;
  pillar: string;
  subType: 'scripture' | 'classic';
  titleEn: string;
  authorEn: string;
  subtitleEn: string;
  durationSec: number;
  textEn: string;
}> = [
  {
    id: 'heart_sutra',
    pillar: 'buddhist',
    subType: 'scripture',
    titleEn: 'The Heart Sutra of the Perfection of Wisdom',
    authorEn: 'Mahayana Buddhist tradition · NoonFast Original in English',
    subtitleEn: 'Through the perfection of wisdom, the heart comes free of fear.',
    durationSec: 198,
    textEn:
      'The Heart Sutra of the Perfection of Wisdom.\n\nAs the bodhisattva Avalokiteshvara practiced the perfection of wisdom deeply, he saw clearly that all five aggregates were empty. With this insight he passed beyond every suffering and distress.\n\nShariputra, form is no different from emptiness, and emptiness is no different from form. Form itself is emptiness. Emptiness itself is form. The same holds for feeling, perception, mental formations, and consciousness.\n\nShariputra, emptiness is the mark of all things. They neither arise nor cease. They are neither stained nor pure. They neither increase nor diminish.\n\nThus in emptiness there is no form, no feeling, no perception, no mental formations, no consciousness. There is no eye, ear, nose, tongue, body, or mind. There is no visible form, sound, scent, taste, object of touch, or object of mind. There is no realm of the eye, nor any of the realms that follow, down to the realm of mental consciousness. There is no ignorance and no ending of ignorance, and so on down to old age and death. There is no old age and death, and no ending of old age and death. There is no suffering, no origin of suffering, no cessation of suffering, and no path. There is no wisdom and no attainment, for there is nothing to attain.\n\nBodhisattvas rely on the perfection of wisdom, and their minds are free of hindrance. Free of hindrance, they have no fear. They pass far beyond distorted views and dreams, and come at last to nirvana. All Buddhas of the past, present, and future rely on the perfection of wisdom and realize unsurpassed, complete and perfect awakening.\n\nKnow, then, that the perfection of wisdom is a mantra of great power, a mantra of great illumination, a mantra none can surpass, a mantra without equal. It can dispel all suffering. Its promise is true and unfailing.\n\nSo the mantra of the perfection of wisdom is spoken. These are its words.\n\nGone, gone, gone beyond, gone altogether beyond. Awakening. Hail!',
  },
  {
    id: 'daode_jing',
    pillar: 'daoist',
    subType: 'classic',
    titleEn: 'The Classic of the Way and Its Virtue, Chapters One through Nine',
    authorEn: 'Traditionally attributed to Laozi · NoonFast Original in English',
    subtitleEn: 'Water finds the low ground and gives life to all it touches.',
    durationSec: 351,
    textEn:
      'The Classic of the Way and Its Virtue.\n\nChapter One.\n\nThe Way that can be put into words is no abiding Way. The name that can be given is no abiding name. The nameless is the beginning of heaven and earth. The named is the mother of the ten thousand things.\n\nEver free of desire, one sees the subtle wonder. Ever moved by desire, one sees the outer reaches. These two come forth together and bear different names. Both are called mystery. Mystery within mystery is the gate to every wonder.\n\nChapter Two.\n\nWhen all under heaven recognize beauty as beauty, ugliness is already there. When all recognize goodness as goodness, what is unworthy is already there. Being and nonbeing give rise to each other. Hard and easy bring each other to completion. Long and short give each other measure. High and low incline toward each other. Tone and voice sound in harmony. Before and after follow one another.\n\nThus the sage tends to affairs through nonaction and teaches without words. The ten thousand things arise, and the sage turns none away. The sage gives them life without possessing them, acts without presuming on the deed, and claims no place of honor when the work is done. Because the sage makes no claim, the work endures.\n\nChapter Three.\n\nGive no special honor to the gifted, and the people will have no cause to vie with one another. Set no high price on goods hard to come by, and the people will have no cause to steal. Keep the objects of desire from display, and the hearts of the people will be calm.\n\nThus the sage governs by emptying their hearts and filling their bellies, by easing their ambitions and strengthening their bones. The sage keeps the people free of cunning and desire, so that even the clever dare not meddle. Practice nonaction, and all comes into order.\n\nChapter Four.\n\nThe Way is empty. However much one draws on it, it seems never to fill. How fathomless it is, as though it were the ancestor of the ten thousand things. It blunts sharp edges, loosens tangles, softens its radiance, and mingles with the dust. Deep and still, it seems to be there. Whose child it is I do not know. It seems older than the Lord on High.\n\nChapter Five.\n\nHeaven and earth do not act from benevolence. To them the ten thousand things are straw dogs. The sage does not act from benevolence. To the sage the people are straw dogs.\n\nIs the space between heaven and earth like a bellows? Empty, it never gives out. Set it in motion, and it sends forth still more. Many words soon come to an end. Better to hold to the center.\n\nChapter Six.\n\nThe spirit of the valley never dies. It is called the mysterious female. The gate of the mysterious female is called the root of heaven and earth. Like an unbroken thread, it seems scarcely there. Draw on it, and it never tires.\n\nChapter Seven.\n\nHeaven lasts and earth endures. Heaven and earth can endure so long because they do not live for themselves. Thus their life is long.\n\nSo the sage takes the last place and comes to the fore, sets the self aside and survives. Is it not through this very freedom from self-interest that the sage\'s own good is fulfilled?\n\nChapter Eight.\n\nThe highest goodness is like water. Water benefits the ten thousand things and contends with none. It settles in places everyone shuns. In this it comes close to the Way.\n\nIn making a home, choose the ground well. In the heart, cherish depth. In dealings with others, show kindness. In speech, be true to your word. In governing, bring order. In your work, use skill. When you move, choose your moment. One who does not contend gives no cause for blame.\n\nChapter Nine.\n\nBetter to stop pouring than to hold a vessel and fill it to the brim. Hone a blade to the keenest edge, and the edge will not last long. Fill a hall with gold and jade, and no one can guard it. Grow proud of wealth and rank, and you bring trouble upon yourself. When your work is accomplished, step back. Such is the Way of heaven.',
  },
  {
    id: 'diamond_sutra',
    pillar: 'buddhist',
    subType: 'scripture',
    titleEn: 'The Diamond Sutra on the Perfection of Wisdom, Sections One through Four',
    authorEn: 'Shakyamuni Buddha · NoonFast Original in English',
    subtitleEn: 'A bodhisattva gives with a mind as open as the sky.',
    durationSec: 283,
    textEn:
      'The Diamond Sutra on the Perfection of Wisdom.\n\nSection One. How the Gathering Came About.\n\nThis is what I heard. Once, in the land of Shravasti, the Buddha was staying at Jeta’s Grove in the park of Anathapindika, together with twelve hundred and fifty monks.\n\nWhen the hour for the meal came, the World-Honored One put on his robe, took up his bowl, and entered the great city of Shravasti to seek alms. He went from house to house in turn. When he had finished his round, he returned to the grove. After his meal, he put away his robe and bowl, washed his feet, spread his seat, and sat down.\n\nSection Two. Subhuti Asks for Instruction.\n\nThen the elder Subhuti rose from his seat among the assembly. He bared his right shoulder, knelt on his right knee, and joined his palms in reverence. He said to the Buddha, “How rare you are, World-Honored One! How carefully the Tathagata watches over the bodhisattvas, and with what care he entrusts them with their work. World-Honored One, when good men and good women set their hearts on unsurpassed, complete and perfect awakening, how should they abide? How should they bring their minds to rest under their guidance?”\n\nThe Buddha said, “Well said, Subhuti, well said. It is as you say. The Tathagata watches over the bodhisattvas with care and with care entrusts them with their work. Listen closely now, and I will tell you how good men and good women who set their hearts on unsurpassed, complete and perfect awakening should abide, and how they should train their minds.”\n\n“Yes, World-Honored One. I would gladly hear.”\n\nSection Three. The Heart of the Great Vehicle.\n\nThe Buddha said to Subhuti, “Bodhisattvas, those great beings, should train their minds in this way. Let each take this vow. Whatever living beings there are, whether born from an egg, born from a womb, born of moisture, or born by transformation, whether they have form or are without form, whether they have perception, lack perception, or have neither perception nor the absence of perception, I shall lead them all into nirvana without remainder and so bring them to liberation. Yet when these beings, beyond all measure, number, and limit, have thus been liberated, in truth no being has been liberated.\n\n“Why is this, Subhuti? Anyone who holds to the notion of a self, a person, a living being, or a being whose life endures cannot be called a bodhisattva.”\n\nSection Four. The Wondrous Practice of Giving Without Abiding.\n\n“Furthermore, Subhuti, a bodhisattva should practice giving without letting the mind abide in anything at all. Give without abiding in forms. Give without abiding in sounds, scents, tastes, things felt by touch, or objects of the mind. This, Subhuti, is how a bodhisattva should give, without abiding in any mark. Why is this? When a bodhisattva gives without abiding in any mark, the merit of that giving is beyond measure.\n\n“What do you think, Subhuti? Can you measure the reach of space to the east?”\n\n“No, World-Honored One.”\n\n“Subhuti, can you measure the reach of space to the south, the west, or the north, in the four directions between them, or above or below?”\n\n“No, World-Honored One.”\n\n“Subhuti, the merit of a bodhisattva who gives without abiding in any mark is just as far beyond measure. Subhuti, a bodhisattva should simply abide as I have taught.”',
  },
  {
    id: 'qingjing_jing',
    pillar: 'daoist',
    subType: 'scripture',
    titleEn: 'The Scripture of Constant Clarity and Stillness',
    authorEn: 'Attributed to the Most High Lord Lao · NoonFast Original in English',
    subtitleEn: 'In true stillness, the mind answers all that comes.',
    durationSec: 416,
    textEn:
      'The Scripture of Constant Clarity and Stillness, Spoken by the Most High Lord Lao.\n\nLord Lao said, “The great Dao has no form. It gives birth to heaven and earth and nourishes them. The great Dao has no passions. It carries the sun and moon on their courses. The great Dao has no name. It fosters all things and brings them to maturity. I do not know its name. Pressed to name it, I call it the Dao.\n\n“Within the Dao are clarity and turbidity, movement and stillness. Heaven is clear and earth is turbid. Heaven moves and earth is still. The male is clear and the female turbid. The male moves and the female is still. From the root the current descends and flows to the furthest branch. In this way all things are born. Clarity is the source of turbidity, and movement is the foundation of stillness. When a person can remain clear and still, heaven and earth alike return to them.\n\n“The human spirit loves clarity, yet the mind disturbs it. The human mind loves stillness, yet desires draw it away. Let desires go, time and again, and the mind grows still of itself. Let the mind settle until it clears, and the spirit grows clear of itself. Then the six desires naturally cease to arise, and the three poisons die away. When this lies beyond one’s reach, it is because the mind has yet to clear and desires have yet to be released.\n\n“One who can release desire looks inward at the mind and finds no mind there. Looking outward at the body, one finds no bodily form there. Looking farther afield at things, one finds no thing there. Once these three are understood, all that appears is emptiness. Contemplate emptiness, and emptiness too is empty. There is nothing left for emptiness to empty. When what could be emptied is gone, even the absence of absence falls away. When that too is gone, all is limpid and ever quiet. In that quiet there is nothing left to be stilled. How could desire arise?\n\n“When desire no longer arises, there is true stillness. True stillness responds to things. In true constancy, one realizes one’s nature. Always responsive, always still, one abides in constant clarity and stillness. Through such clarity and stillness one gradually enters the true Dao. To enter the true Dao is called attaining the Dao, though in truth there is nothing to attain. For the sake of guiding living beings toward transformation, we speak of attaining the Dao. Those who awaken to this may transmit the sacred Dao.”\n\nLord Lao said, “Those of the highest attainment do not contend. Those of lesser attainment delight in contention. Those of highest virtue give no thought to their virtue. Those of lesser virtue cling to it. Where there is such clinging, one cannot speak of the Dao and its virtue.\n\n“Living beings fail to attain the true Dao because delusion has taken hold of the mind. A deluded mind startles the spirit. Once the spirit is troubled, one clings to the things of the world. From clinging comes the hunger to possess. With that hunger comes affliction. Affliction and deluded thoughts bring grief and suffering to body and mind. One falls into defilement and disgrace and wanders through birth and death, ever sinking in the sea of suffering, the true Dao forever lost.\n\n“Those who awaken to the Dao of true constancy find it for themselves. Those who come to know the Dao in this way are ever clear and still.”\n\nThe immortal Ge Xuan said, “I attained the true Dao. I once recited this scripture ten thousand times. Celestial beings study it. It is not handed down to those of lesser attainment. Long ago I received it from the Imperial Lord of Eastern Radiance. He received it from the Imperial Lord of the Golden Gate, who received it from the Queen Mother of the West. From the Queen Mother onward, each passed it on by word of mouth. No one set it down in writing. Now I make a written record of it here in the world.\n\n“Those of the highest attainment awaken to its meaning and rise to hold office in heaven. Those of middle attainment practice its teaching and take their place among the immortals of the Southern Palace. Those of lesser attainment who receive it enjoy long years in this world, travel freely through the three realms, and ascend through the Golden Portal.”\n\nThe Perfected One of the Left Mystery said, “Those who study the Dao and faithfully recite this scripture at once come under the protection of the benevolent spirits of the ten heavens. Then the jade talisman safeguards the spirit, and the golden liquid refines the body. Body and spirit together become wondrous and enter into true union with the Dao.”\n\nThe Perfected One of Orthodox Unity said, “When a household keeps this scripture and someone there awakens to its meaning, calamities and hindrances cannot touch them. The holy ones guard the door. The spirit ascends to the upper realm and bows before the exalted ones. When the work is complete and virtue has come to fullness, the Imperial Lord responds. Those who persevere in reciting and keeping this scripture rise bodily upon purple clouds.”',
  },
  {
    id: 'xinxin_ming',
    pillar: 'buddhist',
    subType: 'classic',
    titleEn: 'Inscription on Trust in Mind',
    authorEn: 'Attributed to Sengcan · NoonFast Original in English',
    subtitleEn: 'When love and aversion fall quiet, the Way lies clear.',
    durationSec: 499,
    textEn:
      'The utmost Way holds no difficulty. Only the habit of choosing stands in the way. Let hatred and fondness fall away, and all is clear through and through. Yet a difference fine as a hair sets heaven and earth apart.\n\nIf you wish the Way to be present before you, keep no account of what goes with your wishes and what goes against them. Their quarrel is a sickness of the mind. While its subtle meaning escapes you, it is weary work to dwell in thought upon stillness.\n\nWhole as the open sky, it lacks nothing and has nothing to spare. Only because we take one thing and cast another off do we fail to meet things as they are. Do not run after things that arise from conditions. Do not settle into a fixed repose in emptiness. Let the heart rest evenly in this oneness, and distinctions fade away of themselves.\n\nTry to still movement by returning it to rest, and the very effort at rest stirs more movement. Caught at either extreme, how can you know their oneness? As long as this oneness eludes you, your efforts fail on either side. Try to banish being, and you sink into being. Follow emptiness, and you turn your back on emptiness.\n\nThe more you speak and ponder, the further you stray from accord. Let words and deliberation cease, and nowhere is the way barred. Return to the root and you grasp the meaning. Follow the light outward and you lose the source. One moment of turning the light back outshines all the emptiness that lay before you. The changes you saw in that emptiness arose entirely from deluded seeing.\n\nThere is no need to seek the true. Only let your fixed views come to rest. Give opposing views no lodging, and take care not to pursue them. The moment you set right against wrong, the mind loses itself in the throng. The two come to be through the one. Hold no more tightly to the one. When even the thought of oneness does not arise, the myriad things are without fault. With fault gone, no thing stands apart. Where nothing arises, no mind stands apart.\n\nThe one who perceives vanishes with the thing perceived. The thing perceived subsides with the one who perceives. A thing is an object through the one who knows it. One is a knower through the object known. If you wish to understand these two, from the beginning they are one emptiness. The same emptiness belongs to both, and both alike embrace all appearances. Where no division is seen between fine and coarse, how could anyone take sides?\n\nThe great Way is spacious by nature. Ease and difficulty have no place in it. A narrow view breeds misgivings. The greater the haste, the slower the going. Cling to the Way and you lose your bearings. Your feet are sure to stray. Release your hold, and all is so of itself. In its very nature there is neither going nor staying. Give your true nature free course and you are in accord with the Way, wandering at ease with trouble at an end.\n\nTo bind the mind to a thought is to depart from what is true. To sink into dullness is no good either. Such strain wearies the spirit. What use is there in holding some things at a distance and drawing others near? If you wish to enter the One Vehicle, feel no aversion for the objects of the six senses. Free of aversion for them, you are again at one with true awakening.\n\nThe wise are free of contrivance. The foolish tie their own bonds. Among all things there is no difference in their true nature. In delusion we single things out to cherish and cling to. To take the mind in hand and set it to work upon the mind, how great an error that is. Confusion gives rise to the distinction between quiet and turmoil. In awakening, liking and disliking fall away. Every pair of opposites owes its division to our weighing one side against the other. Dreams, conjurations, blossoms in the empty sky. Why weary your hands trying to gather them? Gain and loss, right and wrong, lay them all down together.\n\nWhile the eye remains awake, dreams clear of themselves. When the mind makes no division, the myriad things are one in suchness. The nature of this single suchness is profound. All at once, whatever the mind fastened on is forgotten. Behold the myriad things equally, and you return to what is so of itself. When even the grounds for saying why are effaced, nothing remains with which to make a comparison.\n\nWhen movement comes to rest, movement is gone. When rest begins to move, rest is gone. Since neither of the two stands on its own, what place is there for one? Follow this to the very end, and no rule or measure remains. When the mind accords with this equality, all contrivance comes to rest. The last misgiving clears, and true trust is steady and upright. Nothing is held over. There is no trace for memory to keep.\n\nOpen and luminous, the mind shines of itself, with no exertion of its powers. Thought cannot reach this, and the discerning mind can scarcely fathom it. In the realm of all things as they truly are, there is neither other nor self. If you would come at once into accord, two words will do. Not two. In this nonduality all things are alike, and everything is embraced. The wise throughout the ten directions all enter into this understanding.\n\nIts span is neither short nor long. A single thought is ten thousand years. Neither present in one place nor absent from it, the ten directions lie before your eyes. The very small is one with the great when every boundary is forgotten. The very great is one with the small where no outer edge is seen. Being itself is nonbeing. Nonbeing itself is being. Whatever falls short of this, you have no need to hold.\n\nOne is all, and all is one. If you can simply be thus, why fear that anything remains unfinished? Trust in mind is undivided. This undivided trust is trust in mind. Here the path of words breaks off, beyond past, future, and present.',
  },
  {
    id: 'med_suwen_01',
    pillar: 'tcm',
    subType: 'classic',
    titleEn: 'The Yellow Emperor’s Inner Classic, Basic Questions, Chapter One on the Heaven-Given Vitality of High Antiquity',
    authorEn: 'Yellow Emperor tradition · NoonFast Original in English',
    subtitleEn: 'An even breath and a quiet heart carry the wisdom of the ancients into the night.',
    durationSec: 167,
    textEn:
      'The discourse on the heaven-given vitality of high antiquity opens the Basic Questions of the Yellow Emperor’s Inner Classic. In those ancient days, people who kept the vitality that Heaven had given them lived long lives. Their spirits shone bright, and their bodies were strong and free of illness. Hence the saying, “Those who keep their heaven-given vitality come into the world without knowledge. As knowledge dawns, they are free of confusion. If confusion comes, they do not fret. If worry comes, they do not grow afraid. If fear comes, they do not fall ill.”\n\nThe way of Heaven is ever in accord with the human way. Follow the course of nature, then, and bring yin and yang into harmony. Of all the ways to nourish life, the most precious is to tend the heart. When the heart is quiet, the spirit is at peace. When the spirit is at peace, the vital breath flows freely. When the vital breath flows freely, the body rests at ease.\n\nIn nourishing life, much depends on tempering desire. When desire is kept within measure, body and mind thrive. When body and mind thrive, life is long and youth endures. The ancients used to say, “Eat only to a comfortable fullness. Drink only while your head is clear. Move without wearing yourself out. Rest without slipping into idleness.” Keep due measure in food and drink. Let rising and retiring follow a regular rhythm, and give both work and rest their time. In this way you can preserve your health and lengthen your days.\n\nCherish harmony. Keep kindness in your thoughts and gratitude close to your heart. Body and mind will settle into peace of their own accord.\n\nThe night is deep, and all around you is quiet. May you lay down the cares that have troubled you and enter the stillness within. May you feel the movement of life and wait in peace for tomorrow’s sunlight. May you speak with the ancients in your dreams, draw on their wisdom, and nourish your heart. May you sleep in peace.',
  },
];
