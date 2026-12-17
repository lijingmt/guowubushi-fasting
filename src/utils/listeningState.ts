import {
  isChineseLanguage,
  isTraditionalChineseLanguage,
} from './date';

export interface ClassicResumeEntry {
  id: string;
  positionMs: number;
  durationMs: number;
  updatedAt: number;
}

export type ZenAmbientMode =
  | 'none'
  | 'rain'
  | 'ocean'
  | 'birds'
  | 'insects'
  | 'wooden_fish'
  | 'temple_bell';

export interface ZenAmbientConfig {
  id: ZenAmbientMode;
  labelZh: string;
  shortIcon: string;
  kind: 'none' | 'loop' | 'pulse';
  volume: number;
  intervalMs?: number;
}

export const ZEN_AMBIENT_MODES: readonly ZenAmbientConfig[] = [
  { id: 'none', labelZh: '🔇 无', shortIcon: '🔇', kind: 'none', volume: 0 },
  { id: 'rain', labelZh: '🌧️ 微雨', shortIcon: '🌧️', kind: 'loop', volume: 0.22 },
  { id: 'ocean', labelZh: '🌊 潮汐', shortIcon: '🌊', kind: 'loop', volume: 0.22 },
  { id: 'birds', labelZh: '🐦 林鸟', shortIcon: '🐦', kind: 'loop', volume: 0.2 },
  { id: 'insects', labelZh: '🦗 夜虫', shortIcon: '🦗', kind: 'loop', volume: 0.2 },
  {
    id: 'wooden_fish',
    labelZh: '🪵 轻木鱼',
    shortIcon: '🪵',
    kind: 'pulse',
    volume: 0.18,
    intervalMs: 2200,
  },
  {
    id: 'temple_bell',
    labelZh: '🔔 远钟',
    shortIcon: '🔔',
    kind: 'pulse',
    volume: 0.22,
    intervalMs: 18000,
  },
] as const;

const isSafeKey = (id: unknown): id is string =>
  typeof id === 'string' &&
  id.length > 0 &&
  id !== '__proto__' &&
  id !== 'constructor' &&
  id !== 'prototype';

export function shouldPersistResumePosition(positionMs: number, durationMs: number): boolean {
  if (!Number.isFinite(positionMs) || positionMs < 5000) return false;
  if (Number.isFinite(durationMs) && durationMs > 0 && positionMs / durationMs >= 0.96) {
    return false;
  }
  return true;
}

export function upsertResumeMap(
  map: Record<string, ClassicResumeEntry>,
  entry: ClassicResumeEntry,
  maxEntries = 80
): Record<string, ClassicResumeEntry> {
  const safeMax = Number.isFinite(maxEntries) && maxEntries >= 1 ? Math.floor(maxEntries) : 80;
  const next: Record<string, ClassicResumeEntry> =
    map && typeof map === 'object' && !Array.isArray(map) ? { ...map } : {};
  if (!entry || !isSafeKey(entry.id)) return next;
  if (!shouldPersistResumePosition(entry.positionMs, entry.durationMs)) {
    delete next[entry.id];
    return next;
  }
  const safeDurationMs = Number.isFinite(entry.durationMs)
    ? Math.max(0, Math.floor(entry.durationMs))
    : 0;
  const safeUpdatedAt =
    Number.isFinite(entry.updatedAt) && entry.updatedAt > 0
      ? entry.updatedAt
      : Date.now();
  next[entry.id] = {
    id: entry.id,
    positionMs: Math.floor(entry.positionMs),
    durationMs: safeDurationMs,
    updatedAt: safeUpdatedAt,
  };
  const entries = Object.values(next);
  if (entries.length > safeMax) {
    entries.sort(
      (a, b) =>
        (Number.isFinite(b.updatedAt) ? b.updatedAt : 0) -
        (Number.isFinite(a.updatedAt) ? a.updatedAt : 0)
    );
    const trimmed: Record<string, ClassicResumeEntry> = {};
    for (const item of entries.slice(0, safeMax)) {
      if (item && isSafeKey(item.id)) trimmed[item.id] = item;
    }
    return trimmed;
  }
  return next;
}

export function getLatestResumableEntry(
  map: Record<string, ClassicResumeEntry>
): ClassicResumeEntry | null {
  if (!map || typeof map !== 'object') return null;
  let latest: ClassicResumeEntry | null = null;
  for (const item of Object.values(map)) {
    if (!item) continue;
    if (!shouldPersistResumePosition(item.positionMs, item.durationMs)) continue;
    const itemTs = Number.isFinite(item.updatedAt) ? item.updatedAt : 0;
    const latestTs = latest && Number.isFinite(latest.updatedAt) ? latest.updatedAt : -1;
    if (!latest || itemTs > latestTs) {
      latest = item;
    }
  }
  return latest;
}

export function getResumePercent(entry: ClassicResumeEntry): number {
  if (
    !entry ||
    !Number.isFinite(entry.durationMs) ||
    !Number.isFinite(entry.positionMs) ||
    entry.durationMs <= 0 ||
    entry.positionMs <= 0
  ) {
    return 0;
  }
  return Math.min(99, Math.max(1, Math.round((entry.positionMs / entry.durationMs) * 100)));
}

export function toggleFavoriteClassicId(list: string[], id: string): string[] {
  const safeList = Array.isArray(list) ? list : [];
  if (typeof id !== 'string' || !id.trim()) return safeList;
  if (safeList.includes(id)) {
    return safeList.filter((item) => item !== id);
  }
  return [id, ...safeList];
}

export function pushRecentClassicId(list: string[], id: string, maxEntries = 40): string[] {
  const safeList = Array.isArray(list) ? list : [];
  if (typeof id !== 'string' || !id.trim()) return safeList;
  const safeMax = Number.isFinite(maxEntries) && maxEntries >= 1 ? Math.floor(maxEntries) : 40;
  const filtered = safeList.filter((item) => item !== id);
  return [id, ...filtered].slice(0, safeMax);
}

type ListeningLocaleKey =
  | 'zh'
  | 'zh-Hant'
  | 'en'
  | 'es'
  | 'ja'
  | 'ko'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'ru'
  | 'ar'
  | 'hi'
  | 'th'
  | 'vi'
  | 'id';

interface ListeningLocaleBundle {
  playsFmt: (n: number) => string;
  footerLine: string;
  ambientLabels: Record<ZenAmbientMode, string>;
}

const LISTENING_I18N: Record<ListeningLocaleKey, ListeningLocaleBundle> = {
  zh: {
    playsFmt: (n) => ` · 全站共听 ${n} 次`,
    footerLine: '过午不食 · 2,000 集佛道儒医经典离线静听 · guowubushi.net',
    ambientLabels: {
      none: '🔇 无',
      rain: '🌧️ 微雨',
      ocean: '🌊 潮汐',
      birds: '🐦 林鸟',
      insects: '🦗 夜虫',
      wooden_fish: '🪵 轻木鱼',
      temple_bell: '🔔 远钟',
    },
  },
  'zh-Hant': {
    playsFmt: (n) => ` · 全站共聽 ${n} 次`,
    footerLine: '過午不食 · 2,000 集佛道儒醫經典離線靜聽 · guowubushi.net',
    ambientLabels: {
      none: '🔇 無',
      rain: '🌧️ 微雨',
      ocean: '🌊 潮汐',
      birds: '🐦 林鳥',
      insects: '🦗 夜蟲',
      wooden_fish: '🪵 輕木魚',
      temple_bell: '🔔 遠鐘',
    },
  },
  en: {
    playsFmt: (n) => ` · ${n} plays`,
    footerLine: 'NoonFast · Calm circadian fasting & mindful eastern classics · guowubushi.net',
    ambientLabels: {
      none: 'Off',
      rain: 'Light Rain',
      ocean: 'Ocean Waves',
      birds: 'Forest Birds',
      insects: 'Night Insects',
      wooden_fish: 'Wooden Fish',
      temple_bell: 'Temple Bell',
    },
  },
  es: {
    playsFmt: (n) => ` · ${n} reproducciones`,
    footerLine: 'NoonFast · Ayuno circadiano y clásicos orientales serenos · guowubushi.net',
    ambientLabels: {
      none: 'Sin sonido',
      rain: 'Lluvia suave',
      ocean: 'Olas del mar',
      birds: 'Aves del bosque',
      insects: 'Insectos nocturnos',
      wooden_fish: 'Mokugyo suave',
      temple_bell: 'Campana lejana',
    },
  },
  ja: {
    playsFmt: (n) => ` · これまで ${n} 回再生`,
    footerLine: 'NoonFast · 東洋の古典と穏やかな断食リズム · guowubushi.net',
    ambientLabels: {
      none: 'オフ',
      rain: 'こさめ・雨音',
      ocean: 'さざなみ・潮騒',
      birds: 'もりの小鳥',
      insects: 'よるの虫の声',
      wooden_fish: 'もくぎょ・木魚',
      temple_bell: 'とおくの梵鐘',
    },
  },
  ko: {
    playsFmt: (n) => ` · 총 ${n}회 재생`,
    footerLine: 'NoonFast · 생체 리듬 단식과 동양 고전 명상 · guowubushi.net',
    ambientLabels: {
      none: '끔',
      rain: '가랑비',
      ocean: '파도 소리',
      birds: '숲속 새소리',
      insects: '밤 풀벌레',
      wooden_fish: '잔잔한 목탁',
      temple_bell: '멀리 울리는 종소리',
    },
  },
  fr: {
    playsFmt: (n) => ` · ${n} écoutes`,
    footerLine: 'NoonFast · Jeûne circadien et classiques orientaux apaisants · guowubushi.net',
    ambientLabels: {
      none: 'Désactivé',
      rain: 'Pluie fine',
      ocean: 'Vagues de l’océan',
      birds: 'Oiseaux des bois',
      insects: 'Insectes nocturnes',
      wooden_fish: 'Mokugyo doux',
      temple_bell: 'Cloche du temple',
    },
  },
  de: {
    playsFmt: (n) => ` · ${n} Wiedergaben`,
    footerLine: 'NoonFast · Ruhiges zirkadianes Fasten & fernöstliche Klassiker · guowubushi.net',
    ambientLabels: {
      none: 'Aus',
      rain: 'Sanfter Regen',
      ocean: 'Meereswellen',
      birds: 'Waldvögel',
      insects: 'Nachtgrillen',
      wooden_fish: 'Sanftes Mokugyo',
      temple_bell: 'Tempelglocke',
    },
  },
  pt: {
    playsFmt: (n) => ` · ${n} reproduções`,
    footerLine: 'NoonFast · Jejum circadiano sereno e clássicos orientais · guowubushi.net',
    ambientLabels: {
      none: 'Desligado',
      rain: 'Chuva leve',
      ocean: 'Ondas do mar',
      birds: 'Pássaros da floresta',
      insects: 'Insetos noturnos',
      wooden_fish: 'Peixe de madeira',
      temple_bell: 'Sino do templo',
    },
  },
  it: {
    playsFmt: (n) => ` · ${n} ascolti`,
    footerLine: 'NoonFast · Digiuno circadiano sereno e classici orientali · guowubushi.net',
    ambientLabels: {
      none: 'Spento',
      rain: 'Pioggia leggera',
      ocean: 'Onde dell’oceano',
      birds: 'Uccelli del bosco',
      insects: 'Insetti notturni',
      wooden_fish: 'Pesce di legno',
      temple_bell: 'Campana del tempio',
    },
  },
  ru: {
    playsFmt: (n) => ` · ${n} прослушиваний`,
    footerLine: 'NoonFast · Циркадный пост и восточные классические тексты · guowubushi.net',
    ambientLabels: {
      none: 'Выкл',
      rain: 'Лёгкий дождь',
      ocean: 'Океанский прибой',
      birds: 'Лесные птицы',
      insects: 'Ночные сверчки',
      wooden_fish: 'Деревянная рыбка',
      temple_bell: 'Храмовый колокол',
    },
  },
  ar: {
    playsFmt: (n) => ` · ${n} استماعاً`,
    footerLine: 'NoonFast · صيام إيقاعي هادئ وكلاسيكيات شرقية صافية · guowubushi.net',
    ambientLabels: {
      none: 'إيقاف',
      rain: 'مطر خفيف',
      ocean: 'أمواج البحر',
      birds: 'عصافير الغابة',
      insects: 'أصوات الليل',
      wooden_fish: 'إيقاع موكوغيو هادئ',
      temple_bell: 'جرس المعبد البعيد',
    },
  },
  hi: {
    playsFmt: (n) => ` · ${n} बार सुना गया`,
    footerLine: 'NoonFast · शांत दैनिक उपवास एवं प्राच्य शास्त्रीय श्रवण · guowubushi.net',
    ambientLabels: {
      none: 'बंद',
      rain: 'धीमी वर्षा',
      ocean: 'समुद्री लहरें',
      birds: 'वन के पक्षी',
      insects: 'रात्रि झींगुर',
      wooden_fish: 'मृदु मोकुग्यो',
      temple_bell: 'मंदिर का घंटा',
    },
  },
  th: {
    playsFmt: (n) => ` · ฟังแล้ว ${n} ครั้ง`,
    footerLine: 'NoonFast · ถือศีลอดตามนาฬิกาชีวิตและฟังคัมภีร์สงบใจ · guowubushi.net',
    ambientLabels: {
      none: 'ปิดเสียง',
      rain: 'ฝนปรอยเบาๆ',
      ocean: 'เสียงคลื่นทะเล',
      birds: 'นกร้องในป่า',
      insects: 'แมลงยามค่ำคืน',
      wooden_fish: 'เคาะบักฮื้อเบาๆ',
      temple_bell: 'ระฆังวัดไกลๆ',
    },
  },
  vi: {
    playsFmt: (n) => ` · ${n} lượt nghe`,
    footerLine: 'NoonFast · Nhịn ăn thuận nhịp sinh học và cổ thư an tĩnh · guowubushi.net',
    ambientLabels: {
      none: 'Tắt',
      rain: 'Mưa nhẹ',
      ocean: 'Sóng biển',
      birds: 'Chim rừng',
      insects: 'Côn trùng đêm',
      wooden_fish: 'Tiếng mõ nhẹ',
      temple_bell: 'Chuông chùa xa',
    },
  },
  id: {
    playsFmt: (n) => ` · ${n} pemutaran`,
    footerLine: 'NoonFast · Puasa sirkadian tenang & klasik timur penuh sadar · guowubushi.net',
    ambientLabels: {
      none: 'Mati',
      rain: 'Hujan rintik',
      ocean: 'Ombak laut',
      birds: 'Burung hutan',
      insects: 'Serangga malam',
      wooden_fish: 'Ikan kayu lembut',
      temple_bell: 'Lonceng wihara',
    },
  },
};

function resolveListeningLocale(
  language?: string,
  isZhFallback?: boolean
): ListeningLocaleKey {
  if (typeof language === 'string' && language.trim().length > 0) {
    if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
    if (isChineseLanguage(language)) return 'zh';
    const base = language.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
    const normalized = base === 'in' ? 'id' : base;
    if (Object.prototype.hasOwnProperty.call(LISTENING_I18N, normalized)) {
      return normalized as ListeningLocaleKey;
    }
    return 'en';
  }
  return isZhFallback === false ? 'en' : 'zh';
}

export function getLocalizedZenAmbientLabel(
  mode: ZenAmbientMode,
  language?: string
): string {
  const loc = resolveListeningLocale(language, true);
  return LISTENING_I18N[loc].ambientLabels[mode] ?? LISTENING_I18N.en.ambientLabels[mode];
}

export function buildListeningPosterCopy(params: {
  titleZh: string;
  authorZh: string;
  verseText: string;
  plays: number;
  positionMs: number;
  isZh?: boolean;
  language?: string;
}): {
  headline: string;
  verse: string;
  metaLine: string;
  footerLine: string;
} {
  const locale = resolveListeningLocale(params?.language, params?.isZh);
  const isHant = locale === 'zh-Hant';
  const isZh = locale === 'zh' || isHant;
  const bundle = LISTENING_I18N[locale];
  const safeTitle = typeof params?.titleZh === 'string' ? params.titleZh : '';
  const safeAuthor = typeof params?.authorZh === 'string' ? params.authorZh : '';
  const safeVerseText = typeof params?.verseText === 'string' ? params.verseText : '';
  const cleanVerse = safeVerseText.trim() || safeTitle;
  const safePosMs = Number.isFinite(params?.positionMs) ? Math.max(0, params.positionMs) : 0;
  const safePlays = Number.isFinite(params?.plays) ? Math.max(0, Math.floor(params.plays)) : 0;
  const sec = Math.max(0, Math.floor(safePosMs / 1000));
  const mm = Math.floor(sec / 60);
  const ss = String(sec % 60).padStart(2, '0');
  const posPart =
    sec >= 5
      ? isHant
        ? ` · 已誦至 ${mm}:${ss}`
        : isZh
        ? ` · 已诵至 ${mm}:${ss}`
        : ` · ${mm}:${ss}`
      : '';
  const playsPart = safePlays > 0 ? bundle.playsFmt(safePlays) : '';

  return {
    headline: safeTitle,
    verse: cleanVerse.length > 120 ? `${cleanVerse.slice(0, 118)}…` : cleanVerse,
    metaLine: `${safeAuthor}${posPart}${playsPart}`,
    footerLine: bundle.footerLine,
  };
}
