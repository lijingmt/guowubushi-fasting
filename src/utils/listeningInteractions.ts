import { isChineseLanguage, isSpanishLanguage, isTraditionalChineseLanguage } from './date';

export const LISTENING_PLAYBACK_RATES = [0.75, 0.85, 1.0, 1.15, 1.25, 1.5] as const;
export type ListeningPlaybackRate = (typeof LISTENING_PLAYBACK_RATES)[number];

export function sanitizeListeningRate(raw: unknown): ListeningPlaybackRate {
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isFinite(num)) return 1.0;
  for (const r of LISTENING_PLAYBACK_RATES) {
    if (Math.abs(r - num) < 0.001) return r;
  }
  return 1.0;
}

export interface AbLoopState {
  aMs: number | null;
  bMs: number | null;
}

export const EMPTY_AB_LOOP: AbLoopState = { aMs: null, bMs: null };

export function advanceAbLoop(cur: AbLoopState, posMs: number, durationMs: number): AbLoopState {
  const safeDur = Number.isFinite(durationMs) && durationMs > 0 ? Math.round(durationMs) : 0;
  const safePos = Number.isFinite(posMs) && posMs > 0 ? Math.round(posMs) : 0;
  if (safeDur < 3000) return EMPTY_AB_LOOP;

  if (cur.aMs === null) {
    const clampedA = Math.min(safePos, Math.max(0, safeDur - 2000));
    return { aMs: clampedA, bMs: null };
  }
  if (cur.bMs === null) {
    if (safePos >= cur.aMs + 2000) {
      return { aMs: cur.aMs, bMs: Math.min(safeDur, safePos) };
    }
    if (cur.aMs + 5000 <= safeDur) {
      return { aMs: cur.aMs, bMs: cur.aMs + 5000 };
    }
    return EMPTY_AB_LOOP;
  }
  return EMPTY_AB_LOOP;
}

export function shouldWrapAbLoop(loop: AbLoopState, posMs: number): boolean {
  if (loop.aMs === null || loop.bMs === null) return false;
  if (!Number.isFinite(posMs)) return false;
  return loop.bMs > loop.aMs + 1000 && posMs >= loop.bMs;
}

export function computeRelativeSeekMs(posMs: number, deltaMs: number, durationMs: number): number {
  const safeDur = Number.isFinite(durationMs) && durationMs > 0 ? Math.round(durationMs) : 0;
  if (safeDur <= 0) return 0;
  const safePos = Number.isFinite(posMs) ? posMs : 0;
  const safeDelta = Number.isFinite(deltaMs) ? deltaMs : 0;
  const maxMs = Math.max(0, safeDur - 250);
  return Math.max(0, Math.min(maxMs, Math.round(safePos + safeDelta)));
}

export function pickSerendipityClassic<T extends { id: string; pillar?: string }>(
  tracks: readonly T[],
  now: Date = new Date(),
  excludeId?: string,
  rng: () => number = Math.random
): T | null {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;
  const candidates =
    tracks.length > 1 && excludeId ? tracks.filter((t) => t.id !== excludeId) : [...tracks];
  if (candidates.length === 0) return tracks[0] ?? null;

  const safeDate = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const hour = safeDate.getHours();
  let preferredPillars: readonly string[];
  if (hour >= 5 && hour <= 10) {
    preferredPillars = ['confucian', 'daoist', 'yijing', 'core'];
  } else if (hour >= 11 && hour <= 17) {
    preferredPillars = ['buddhist', 'medical', 'daoist', 'shijing_weijin'];
  } else {
    preferredPillars = ['zen_night', 'daoist', 'buddhist', 'tang_poetry', 'song_guwen'];
  }

  const preferred = candidates.filter((t) => t.pillar && preferredPillars.includes(t.pillar));
  const roll = rng();
  const pool = preferred.length > 0 && roll < 0.7 ? preferred : candidates;
  const idxRoll = rng();
  const safeIdx = Math.max(0, Math.min(pool.length - 1, Math.floor(idxRoll * pool.length)));
  return pool[safeIdx] ?? candidates[0] ?? null;
}

export function formatVerseQuoteCopy(lineText: string, trackTitle: string, isZh: boolean): string {
  const cleanLine = typeof lineText === 'string' ? lineText.trim() : '';
  const cleanTitle = typeof trackTitle === 'string' ? trackTitle.trim() : '';
  if (!cleanLine) return cleanTitle;
  if (!cleanTitle) return isZh ? `「${cleanLine}」` : `“${cleanLine}”`;
  return isZh ? `「${cleanLine}」——${cleanTitle}` : `“${cleanLine}” — ${cleanTitle}`;
}

export type ListeningInteractionLocaleKey =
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

export interface ListeningInteractionCopy {
  serendipityBtn: string;
  serendipityA11y: string;
  abLoopIdle: string;
  abLoopSetB: string;
  abLoopActivePrefix: string;
  abLoopClearA11y: string;
  skipBack15Label: string;
  skipFwd15Label: string;
  verseCopiedToast: string;
  longPressQuoteHint: string;
}

const LISTENING_INTERACTION_DICT: Record<ListeningInteractionLocaleKey, ListeningInteractionCopy> = {
  zh: {
    serendipityBtn: '🎲 随缘一经',
    serendipityA11y: '随缘听一卷契合当前时辰的经典',
    abLoopIdle: 'A-B 复读',
    abLoopSetB: '设 B 点',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: '点击清除 A-B 复读',
    skipBack15Label: '-15秒',
    skipFwd15Label: '+15秒',
    verseCopiedToast: '✓ 已摘录此句到剪贴板',
    longPressQuoteHint: '长按经句可摘录复制',
  },
  'zh-Hant': {
    serendipityBtn: '🎲 隨緣一經',
    serendipityA11y: '隨緣聽一卷契合當前時辰的經典',
    abLoopIdle: 'A-B 復讀',
    abLoopSetB: '設 B 點',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: '點擊清除 A-B 復讀',
    skipBack15Label: '-15秒',
    skipFwd15Label: '+15秒',
    verseCopiedToast: '✓ 已摘錄此句到剪貼簿',
    longPressQuoteHint: '長按經句可摘錄複製',
  },
  en: {
    serendipityBtn: '🎲 Serendipity',
    serendipityA11y: 'Play a classic suited to the current hour',
    abLoopIdle: 'A-B Loop',
    abLoopSetB: 'Set B',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: 'Tap to clear A-B loop',
    skipBack15Label: '-15s',
    skipFwd15Label: '+15s',
    verseCopiedToast: '✓ Verse copied to clipboard',
    longPressQuoteHint: 'Long-press any line to copy quote',
  },
  es: {
    serendipityBtn: '🎲 Al azar',
    serendipityA11y: 'Reproducir un clásico acorde a la hora actual',
    abLoopIdle: 'Bucle A-B',
    abLoopSetB: 'Fijar B',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: 'Toca para borrar el bucle A-B',
    skipBack15Label: '-15s',
    skipFwd15Label: '+15s',
    verseCopiedToast: '✓ Frase copiada al portapapeles',
    longPressQuoteHint: 'Mantén pulsada una línea para copiar',
  },
  ja: {
    serendipityBtn: '🎲 ご縁の一経',
    serendipityA11y: '今の時間帯に合う古典をランダムで聴く',
    abLoopIdle: 'A-B くり返し',
    abLoopSetB: 'B点を設定',
    abLoopActivePrefix: 'A-B リピート',
    abLoopClearA11y: 'タップしてA-B再生を解除',
    skipBack15Label: '15秒戻る',
    skipFwd15Label: '15秒進む',
    verseCopiedToast: '✓ この一節をコピーしました',
    longPressQuoteHint: '長押しで一節をコピーできます',
  },
  ko: {
    serendipityBtn: '🎲 인연의 한 권',
    serendipityA11y: '지금 시간대에 맞는 고전을 무작위로 듣기',
    abLoopIdle: 'A-B 반복',
    abLoopSetB: 'B 지점',
    abLoopActivePrefix: 'A-B 중',
    abLoopClearA11y: '탭하여 A-B 반복 해제',
    skipBack15Label: '-15초',
    skipFwd15Label: '+15초',
    verseCopiedToast: '✓ 구절을 복사했습니다',
    longPressQuoteHint: '문장을 길게 눌러 복사하세요',
  },
  fr: {
    serendipityBtn: '🎲 Hasard zen',
    serendipityA11y: 'Écouter un classique adapté à l’heure',
    abLoopIdle: 'Boucle A-B',
    abLoopSetB: 'Fixer B',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: 'Toucher pour effacer la boucle A-B',
    skipBack15Label: '-15s',
    skipFwd15Label: '+15s',
    verseCopiedToast: '✓ Citation copiée',
    longPressQuoteHint: 'Appui long sur une ligne pour copier',
  },
  de: {
    serendipityBtn: '🎲 Zufall',
    serendipityA11y: 'Einen zur Tageszeit passenden Klassiker spielen',
    abLoopIdle: 'A-B Schleife',
    abLoopSetB: 'B setzen',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: 'Tippen zum Löschen der A-B Schleife',
    skipBack15Label: '-15s',
    skipFwd15Label: '+15s',
    verseCopiedToast: '✓ Zitat kopiert',
    longPressQuoteHint: 'Zeile lang drücken zum Kopieren',
  },
  pt: {
    serendipityBtn: '🎲 Acaso zen',
    serendipityA11y: 'Tocar um clássico adequado ao horário atual',
    abLoopIdle: 'Loop A-B',
    abLoopSetB: 'Definir B',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: 'Toque para limpar o loop A-B',
    skipBack15Label: '-15s',
    skipFwd15Label: '+15s',
    verseCopiedToast: '✓ Trecho copiado',
    longPressQuoteHint: 'Segure uma linha para copiar a citação',
  },
  it: {
    serendipityBtn: '🎲 A caso',
    serendipityA11y: 'Riproduci un classico adatto all’ora attuale',
    abLoopIdle: 'Loop A-B',
    abLoopSetB: 'Imposta B',
    abLoopActivePrefix: 'A-B',
    abLoopClearA11y: 'Tocca per rimuovere il loop A-B',
    skipBack15Label: '-15s',
    skipFwd15Label: '+15s',
    verseCopiedToast: '✓ Versetto copiato',
    longPressQuoteHint: 'Tieni premuta una riga per copiare',
  },
  ru: {
    serendipityBtn: '🎲 По случаю',
    serendipityA11y: 'Включить классику по текущему часу',
    abLoopIdle: 'Повтор A-B',
    abLoopSetB: 'Задать B',
    abLoopActivePrefix: 'A-B повтор',
    abLoopClearA11y: 'Нажмите, чтобы сбросить A-B',
    skipBack15Label: '-15 сек',
    skipFwd15Label: '+15 сек',
    verseCopiedToast: '✓ Цитата скопирована',
    longPressQuoteHint: 'Удерживайте строку для копирования',
  },
  ar: {
    serendipityBtn: '🎲 اختيار عشوائي',
    serendipityA11y: 'تشغيل نص كلاسيكي مناسب للوقت الحالي',
    abLoopIdle: 'تكرار A-B',
    abLoopSetB: 'تحديد B',
    abLoopActivePrefix: 'تكرار',
    abLoopClearA11y: 'اضغط لمسح تكرار A-B',
    skipBack15Label: '-15ث',
    skipFwd15Label: '+15ث',
    verseCopiedToast: '✓ تم نسخ الاقتباس',
    longPressQuoteHint: 'اضغط مطولاً على السطر للنسخ',
  },
  hi: {
    serendipityBtn: '🎲 सहज चयन',
    serendipityA11y: 'वर्तमान समय के अनुकूल ग्रंथ चुनें',
    abLoopIdle: 'A-B दोहराएँ',
    abLoopSetB: 'B चुनें',
    abLoopActivePrefix: 'दोहराव',
    abLoopClearA11y: 'A-B दोहराव हटाने हेतु टैप करें',
    skipBack15Label: '-15से',
    skipFwd15Label: '+15से',
    verseCopiedToast: '✓ पंक्ति कॉपी हुई',
    longPressQuoteHint: 'कॉपी करने के लिए पंक्ति दबाए रखें',
  },
  th: {
    serendipityBtn: '🎲 สุ่มฟังธรรม',
    serendipityA11y: 'สุ่มฟังคัมภีร์ที่เหมาะกับช่วงเวลานี้',
    abLoopIdle: 'วนซ้ำ A-B',
    abLoopSetB: 'ตั้งจุด B',
    abLoopActivePrefix: 'วนซ้ำ',
    abLoopClearA11y: 'แตะเพื่อยกเลิกการวนซ้ำ A-B',
    skipBack15Label: '-15วิ',
    skipFwd15Label: '+15วิ',
    verseCopiedToast: '✓ คัดลอกข้อความแล้ว',
    longPressQuoteHint: 'กดค้างที่บรรทัดเพื่อคัดลอก',
  },
  vi: {
    serendipityBtn: '🎲 Tùy duyên',
    serendipityA11y: 'Nghe một kinh điển hợp giờ hiện tại',
    abLoopIdle: 'Lặp A-B',
    abLoopSetB: 'Đặt B',
    abLoopActivePrefix: 'Lặp',
    abLoopClearA11y: 'Chạm để tắt lặp A-B',
    skipBack15Label: '-15g',
    skipFwd15Label: '+15g',
    verseCopiedToast: '✓ Đã sao chép câu kinh',
    longPressQuoteHint: 'Nhấn giữ dòng để sao chép',
  },
  id: {
    serendipityBtn: '🎲 Acak bijak',
    serendipityA11y: 'Putar klasik yang cocok untuk jam ini',
    abLoopIdle: 'Ulang A-B',
    abLoopSetB: 'Atur B',
    abLoopActivePrefix: 'Ulang',
    abLoopClearA11y: 'Ketuk untuk hapus ulang A-B',
    skipBack15Label: '-15d',
    skipFwd15Label: '+15d',
    verseCopiedToast: '✓ Kutipan disalin',
    longPressQuoteHint: 'Tekan lama baris untuk menyalin',
  },
};

export function localizeListeningInteractionCopy(language?: string): ListeningInteractionCopy {
  let key: ListeningInteractionLocaleKey = 'en';
  if (isTraditionalChineseLanguage(language)) {
    key = 'zh-Hant';
  } else if (isChineseLanguage(language)) {
    key = 'zh';
  } else if (isSpanishLanguage(language)) {
    key = 'es';
  } else {
    const raw = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
    const base = raw.split('-')[0];
    const canonical = base === 'in' ? 'id' : base;
    if (
      canonical === 'ja' ||
      canonical === 'ko' ||
      canonical === 'fr' ||
      canonical === 'de' ||
      canonical === 'pt' ||
      canonical === 'it' ||
      canonical === 'ru' ||
      canonical === 'ar' ||
      canonical === 'hi' ||
      canonical === 'th' ||
      canonical === 'vi' ||
      canonical === 'id'
    ) {
      key = canonical;
    }
  }
  return LISTENING_INTERACTION_DICT[key];
}
