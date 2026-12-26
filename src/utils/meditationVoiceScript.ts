import type { Language } from '../i18n/translations';
import { getCantongqiHourEntry } from './cantongqi';
import { isChineseLanguage, isSpanishLanguage } from './date';
import { getMeditationModeMeta, type MeditationModeId } from './meditationModes';

export const LANGUAGE_TO_BCP47: Record<Language, string> = {
  zh: 'zh-CN',
  'zh-Hant': 'zh-TW',
  en: 'en-US',
  es: 'es-ES',
  ja: 'ja-JP',
  ko: 'ko-KR',
  fr: 'fr-FR',
  de: 'de-DE',
  pt: 'pt-BR',
  ru: 'ru-RU',
  ar: 'ar-SA',
  it: 'it-IT',
  hi: 'hi-IN',
  vi: 'vi-VN',
  th: 'th-TH',
};

function resolveVoiceLanguage(language: unknown): Language {
  const raw = typeof language === 'string' ? language.trim() : '';
  if (!raw) return 'en';
  if (Object.prototype.hasOwnProperty.call(LANGUAGE_TO_BCP47, raw)) {
    return raw as Language;
  }
  if (/^zh[-_]hans\b/i.test(raw)) return 'zh';
  if (/^zh[-_](?:hant|tw|hk|mo)\b/i.test(raw)) return 'zh-Hant';
  if (/^zh(?:[-_]|$)/i.test(raw)) return 'zh';
  const base = raw.toLowerCase().split(/[-_]/)[0];
  if (Object.prototype.hasOwnProperty.call(LANGUAGE_TO_BCP47, base)) {
    return base as Language;
  }
  return 'en';
}

export interface SpeechVoiceCandidate {
  identifier: string;
  name?: string;
  language?: string;
  quality?: string;
}

/**
 * Selects the highest-quality on-device neural/enhanced TTS voice matching the target locale.
 */
export function pickBestVoiceFromList(
  voices: SpeechVoiceCandidate[],
  bcp47Locale: string
): string | undefined {
  if (!Array.isArray(voices) || voices.length === 0 || !bcp47Locale || typeof bcp47Locale !== 'string') {
    return undefined;
  }
  const targetLower = bcp47Locale.replace(/_/g, '-').toLowerCase();
  const primaryLang = targetLower.split('-')[0];

  const scored = voices
    .filter((v) => {
      if (!v || !v.identifier) return false;
      const lang = (v.language || '').replace(/_/g, '-').toLowerCase();
      return lang === targetLower || lang.startsWith(`${primaryLang}-`) || lang === primaryLang;
    })
    .map((v) => {
      let score = 0;
      const lang = (v.language || '').replace(/_/g, '-').toLowerCase();
      const name = (v.name || '').toLowerCase();
      const id = (v.identifier || '').toLowerCase();
      const quality = (v.quality || '').toLowerCase();

      if (lang === targetLower) score += 100;
      else if (lang.startsWith(`${primaryLang}-`)) score += 50;

      if (quality === 'enhanced' || quality === 'premium') score += 40;
      if (id.includes('enhanced') || id.includes('premium') || name.includes('enhanced') || name.includes('premium')) {
        score += 35;
      }
      if (id.includes('siri') || name.includes('siri') || id.includes('neural') || id.includes('natural')) {
        score += 25;
      }
      if (name.includes('tingting') || name.includes('lili') || name.includes('meijia') || name.includes('samantha') || name.includes('monica')) {
        score += 10;
      }
      return { id: v.identifier, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0]?.id;
}

export interface VoiceGuideUiStrings {
  label: string;
  testBtn: string;
  stopBtn: string;
  onLabel: string;
  offLabel: string;
  pillOn: string;
  pillOff: string;
  speakingBanner: string;
}

const VOICE_UI_BY_LANG: Record<Language, VoiceGuideUiStrings> = {
  zh: {
    label: '🎙️ AI 轻声导引（纲要+阶段）',
    testBtn: '试听',
    stopBtn: '停止',
    onLabel: '已开启',
    offLabel: '关闭',
    pillOn: '🎙️ 语音 开',
    pillOff: '🔇 语音 关',
    speakingBanner: '🎙️ 正在轻声语音导引 · 轻点暂停',
  },
  'zh-Hant': {
    label: '🎙️ AI 輕聲導引（綱要+階段）',
    testBtn: '試聽',
    stopBtn: '停止',
    onLabel: '已開啟',
    offLabel: '關閉',
    pillOn: '🎙️ 語音 開',
    pillOff: '🔇 語音 關',
    speakingBanner: '🎙️ 正在輕聲語音導引 · 輕點暫停',
  },
  en: {
    label: '🎙️ Soft AI Voice (Intro + Stages)',
    testBtn: 'Test',
    stopBtn: 'Stop',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voice ON',
    pillOff: '🔇 Voice OFF',
    speakingBanner: '🎙️ Voice guiding · Tap to mute',
  },
  es: {
    label: '🎙️ Voz Suave IA (Inicio + Etapas)',
    testBtn: 'Probar',
    stopBtn: 'Parar',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voz ON',
    pillOff: '🔇 Voz OFF',
    speakingBanner: '🎙️ Voz guiando · Toca p/ silenciar',
  },
  ja: {
    label: '🎙️ AI 穏やか音声案内（開始+各段階）',
    testBtn: '試聴',
    stopBtn: '停止',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ 音声 ON',
    pillOff: '🔇 音声 OFF',
    speakingBanner: '🎙️ 音声案内中 · タップで停止',
  },
  ko: {
    label: '🎙️ AI 부드러운 음성 안내 (개요+단계)',
    testBtn: '미리듣기',
    stopBtn: '중지',
    onLabel: '켜짐',
    offLabel: '꺼짐',
    pillOn: '🎙️ 음성 ON',
    pillOff: '🔇 음성 OFF',
    speakingBanner: '🎙️ 음성 안내 중 · 탭하여 중지',
  },
  fr: {
    label: '🎙️ Voix Douce IA (Début + Étapes)',
    testBtn: 'Tester',
    stopBtn: 'Arrêter',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voix ON',
    pillOff: '🔇 Voix OFF',
    speakingBanner: '🎙️ Voix active · Toucher p/ couper',
  },
  de: {
    label: '🎙️ Sanfte KI-Stimme (Start + Phasen)',
    testBtn: 'Testen',
    stopBtn: 'Stopp',
    onLabel: 'AN',
    offLabel: 'AUS',
    pillOn: '🎙️ Stimme AN',
    pillOff: '🔇 AUS',
    speakingBanner: '🎙️ Sprachführung · Tippen = Stumm',
  },
  pt: {
    label: '🎙️ Voz Suave IA (Início + Etapas)',
    testBtn: 'Testar',
    stopBtn: 'Parar',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voz ON',
    pillOff: '🔇 Voz OFF',
    speakingBanner: '🎙️ Voz guiando · Toque p/ silenciar',
  },
  ru: {
    label: '🎙️ Мягкий голос ИИ (старт + этапы)',
    testBtn: 'Тест',
    stopBtn: 'Стоп',
    onLabel: 'ВКЛ',
    offLabel: 'ВЫКЛ',
    pillOn: '🎙️ Голос ВКЛ',
    pillOff: '🔇 Голос ВЫКЛ',
    speakingBanner: '🎙️ Голос · Нажмите для откл.',
  },
  ar: {
    label: '🎙️ صوت هادئ بالذكاء الاصطناعي (البداية + المراحل)',
    testBtn: 'تجربة',
    stopBtn: 'إيقاف',
    onLabel: 'مفعل',
    offLabel: 'مغلق',
    pillOn: '🎙️ صوت ON',
    pillOff: '🔇 صامت',
    speakingBanner: '🎙️ توجيه صوتي · اضغط للإيقاف',
  },
  it: {
    label: '🎙️ Voce Morbida IA (Inizio + Fasi)',
    testBtn: 'Prova',
    stopBtn: 'Stop',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voce ON',
    pillOff: '🔇 Voce OFF',
    speakingBanner: '🎙️ Voce attiva · Tocca p/ tacere',
  },
  hi: {
    label: '🎙️ मधुर AI ध्वनि मार्गदर्शन (आरंभ + चरण)',
    testBtn: 'सुनें',
    stopBtn: 'रोकें',
    onLabel: 'चालू',
    offLabel: 'बंद',
    pillOn: '🎙️ ध्वनि ON',
    pillOff: '🔇 बंद',
    speakingBanner: '🎙️ ध्वनि सक्रिय · टैप से रोकें',
  },
  vi: {
    label: '🎙️ Giọng AI êm dịu (Mở đầu + Giai đoạn)',
    testBtn: 'Nghe thử',
    stopBtn: 'Dừng',
    onLabel: 'BẬT',
    offLabel: 'TẮT',
    pillOn: '🎙️ Giọng BẬT',
    pillOff: '🔇 TẮT',
    speakingBanner: '🎙️ Giọng đang dẫn · Chạm để tắt',
  },
  th: {
    label: '🎙️ เสียง AI นุ่มนวล (เริ่มต้น + ทุกระยะ)',
    testBtn: 'ทดลองฟัง',
    stopBtn: 'หยุด',
    onLabel: 'เปิด',
    offLabel: 'ปิด',
    pillOn: '🎙️ เสียง เปิด',
    pillOff: '🔇 ปิด',
    speakingBanner: '🎙️ กำลังนำเสียง · แตะเพื่อปิด',
  },
};

export function getVoiceGuideUiStrings(language: Language): VoiceGuideUiStrings {
  return VOICE_UI_BY_LANG[resolveVoiceLanguage(language)];
}

export type ChineseVoiceDialect =
  | 'mandarin'
  | 'taiwan'
  | 'cantonese'
  | 'hokkien'
  | 'sichuan'
  | 'henan'
  | 'shandong'
  | 'dongbei'
  | 'shanghai'
  | 'shaanxi'
  | 'beijing';

export interface ChineseVoiceDialectOption {
  id: ChineseVoiceDialect;
  assetKeyPrefix: string;
  labelZh: string;
  labelZhHant: string;
}

export const CHINESE_VOICE_DIALECTS: readonly ChineseVoiceDialectOption[] = [
  { id: 'mandarin', assetKeyPrefix: 'zh', labelZh: '普通话', labelZhHant: '普通話' },
  { id: 'taiwan', assetKeyPrefix: 'zh-Hant', labelZh: '台湾腔', labelZhHant: '台灣腔' },
  { id: 'cantonese', assetKeyPrefix: 'zh-yue', labelZh: '广东话', labelZhHant: '廣東話' },
  { id: 'hokkien', assetKeyPrefix: 'zh-min', labelZh: '福建话', labelZhHant: '福建話' },
  { id: 'sichuan', assetKeyPrefix: 'zh-sc', labelZh: '四川话', labelZhHant: '四川話' },
  { id: 'henan', assetKeyPrefix: 'zh-ha', labelZh: '河南话', labelZhHant: '河南話' },
  { id: 'shandong', assetKeyPrefix: 'zh-sd', labelZh: '山东话', labelZhHant: '山東話' },
  { id: 'dongbei', assetKeyPrefix: 'zh-db', labelZh: '东北话', labelZhHant: '東北話' },
  { id: 'shanghai', assetKeyPrefix: 'zh-sh', labelZh: '上海话', labelZhHant: '上海話' },
  { id: 'shaanxi', assetKeyPrefix: 'zh-sn', labelZh: '陕西话', labelZhHant: '陝西話' },
  { id: 'beijing', assetKeyPrefix: 'zh-bj', labelZh: '北京话', labelZhHant: '北京話' },
];

export function getDefaultChineseVoiceDialect(language: Language): ChineseVoiceDialect {
  return resolveVoiceLanguage(language) === 'zh-Hant' ? 'taiwan' : 'mandarin';
}

export function resolveVoiceAssetLanguageKey(
  language: Language,
  dialect?: ChineseVoiceDialect
): string {
  const safeLang = resolveVoiceLanguage(language);
  if (safeLang === 'zh' || safeLang === 'zh-Hant') {
    const resolvedId = dialect ?? getDefaultChineseVoiceDialect(safeLang);
    const hit = CHINESE_VOICE_DIALECTS.find((d) => d.id === resolvedId);
    if (hit) return hit.assetKeyPrefix;
  }
  return safeLang;
}

export const VOICE_CDN_BASE_URL = 'https://guowubushi.net/voice/v1';

export const DEFAULT_GUIDED_VOICE_VOLUME = 0.45;
export const MIN_GUIDED_VOICE_VOLUME = 0.25;
export const MAX_GUIDED_VOICE_VOLUME = 0.9;

export function resolveMeditationGuidedVoiceVolume(params: {
  scriptureId?: string | null;
  scriptureVolume?: number | null;
  backgroundSound?: string | null;
  primaryVolume?: number | null;
}): number {
  const clamp = (v: number) =>
    Math.round(Math.min(MAX_GUIDED_VOICE_VOLUME, Math.max(MIN_GUIDED_VOICE_VOLUME, v)) * 1000) / 1000;
  const hasScripture =
    typeof params.scriptureId === 'string' &&
    params.scriptureId.trim() !== '' &&
    params.scriptureId !== 'none';
  if (hasScripture) {
    const sv =
      typeof params.scriptureVolume === 'number' && Number.isFinite(params.scriptureVolume)
        ? params.scriptureVolume
        : DEFAULT_GUIDED_VOICE_VOLUME;
    return clamp(sv);
  }
  const hasAmbient =
    typeof params.backgroundSound === 'string' &&
    params.backgroundSound.trim() !== '' &&
    params.backgroundSound !== 'none';
  if (hasAmbient) {
    const pv =
      typeof params.primaryVolume === 'number' && Number.isFinite(params.primaryVolume)
        ? params.primaryVolume
        : 0.5;
    return clamp(pv * 0.9);
  }
  return DEFAULT_GUIDED_VOICE_VOLUME;
}

export function getMeditationVoiceClipKey(params: {
  mode: MeditationModeId;
  stageIndex: number;
  language: Language;
  cantongqiHour?: number;
}): string {
  const safeStageIndex = Number.isFinite(params.stageIndex) ? Math.floor(params.stageIndex) : 0;
  const stageNum = Math.max(1, Math.min(4, safeStageIndex + 1));
  if (params.mode === 'standard') {
    return 'standard_s1';
  }
  if (params.mode === 'cantongqi_alchemy') {
    const resolvedLang = resolveVoiceLanguage(params.language);
    if (
      isChineseLanguage(resolvedLang) ||
      resolvedLang === 'en' ||
      isSpanishLanguage(resolvedLang)
    ) {
      const hour =
        typeof params.cantongqiHour === 'number' && Number.isFinite(params.cantongqiHour)
          ? ((Math.floor(params.cantongqiHour) % 24) + 24) % 24
          : 12;
      return `cantongqi_alchemy_h${String(hour).padStart(2, '0')}_s${stageNum}`;
    }
    return `cantongqi_alchemy_s${stageNum}`;
  }
  return `${params.mode}_s${stageNum}`;
}

export function getMeditationVoiceClipUrl(params: {
  mode: MeditationModeId;
  stageIndex: number;
  language: Language;
  cantongqiHour?: number;
}): string {
  const safeLang = resolveVoiceLanguage(params.language);
  const key = getMeditationVoiceClipKey({ ...params, language: safeLang });
  return `${VOICE_CDN_BASE_URL}/${safeLang}/${key}.mp3`;
}

const OTHER_LANG_INTROS: Record<
  Exclude<Language, 'zh' | 'zh-Hant' | 'en' | 'es'>,
  Record<MeditationModeId, () => string>
> = {
  ja: {
    standard: () =>
      '結跏趺坐で足を組んで坐禅を始めます。背筋を自然に伸ばして肩の力を抜き、目を軽く閉じて、今この瞬間のゆったりとした呼吸に意識を戻しましょう。',
    vitality_transmutation: () =>
      '第1段階、結跏趺坐で足を組み姿勢を整え心を鎮めます。背筋を伸ばして両肩を落とし目を軽く閉じ、背景の静かな響きに耳を傾けながら、朝の落ち着かない感覚を抑えつけずただ静かに見守りましょう。',
    ear_organ_perfect: () =>
      '第1段階、結跏趺坐で足を組み音の入り口から静けさへ入ります。目を閉じて端座し、「聞いている」という働きそのものに意識を安住させ、周囲の波や雨音、微かな物音を良し悪しで分けずそのまま聴き続けましょう。',
    cantongqi_alchemy: () =>
      '第1段階、結跏趺坐で足を組み身と呼吸の調和を整えます。背をまっすぐ伸ばして腹式呼吸をゆるめ、今の時辰のリズムに合わせて無理なく静かに坐禅しましょう。',
  },
  ko: {
    standard: () =>
      '결가부좌로 다리를 꼬고 앉아 좌선을 시작합니다. 허리를 편안히 세우고 어깨의 힘을 뺀 뒤, 눈을 지그시 감고 지금 이 순간의 자연스러운 호흡에 마음을 머물게 하세요.',
    vitality_transmutation: () =>
      '1단계, 결가부좌로 다리를 꼬아 자세를 바로잡고 마음을 가라앉힙니다. 허리를 세우고 어깨 긴장을 푼 채 눈을 가볍게 감고, 주변의 잔잔한 소리를 들으며 떠오르는 조급함이나 잡념을 억누르지 말고 그대로 바라보세요.',
    ear_organ_perfect: () =>
      '1단계, 결가부좌로 다리를 꼬고 소리의 흐름 속으로 들어가 대상을 놓습니다. 고요히 앉아 눈을 감고 듣는 성품 자체에 주의를 두어 파도나 빗소리, 주변의 작은 소리들을 분별하거나 따라가지 말고 있는 그대로 들으세요.',
    cantongqi_alchemy: () =>
      '1단계, 결가부좌로 다리를 꼬아 몸과 호흡을 고릅니다. 허리를 편안히 펴고 고른 숨을 내쉬며 현재 시진의 리듬에 맞춰 잔잔하게 입정하세요.',
  },
  fr: {
    standard: () =>
      'Commençons la méditation assis jambes croisées en posture du lotus complet. Tenez le dos droit sans tension, fermez doucement les yeux et laissez votre attention reposer sur le rythme naturel de la respiration.',
    vitality_transmutation: () =>
      'Première étape : installer la posture jambes croisées en lotus complet et apaiser l’esprit. Gardez le dos droit, épaules relâchées, yeux doucement clos, écoutez l’ambiance sonore et observez toute agitation intérieure sans lutter ni la suivre.',
    ear_organ_perfect: () =>
      'Première étape : asseyez-vous jambes croisées en lotus complet et entrez dans le flux sonore. Reposez dans la pure écoute, en percevant les sons environnants sans les juger ni chercher leur origine.',
    cantongqi_alchemy: () =>
      'Première étape : prenez l’assise jambes croisées en lotus complet et alignez le souffle au rythme présent. Détendez les épaules, fermez les yeux et entrez doucement dans le calme intérieur.',
  },
  de: {
    standard: () =>
      'Wir beginnen die Meditation mit gekreuzten Beinen im vollen Lotussitz. Richte die Wirbelsäule locker auf, schließe sanft die Augen und kehre mit weicher Aufmerksamkeit zum natürlichen Atem zurück.',
    vitality_transmutation: () =>
      'Erste Phase: Mit gekreuzten Beinen im Lotussitz die Haltung finden und Gedanken beruhigen. Sitze aufrecht mit entspannten Schultern, lausche den Umgebungsgeräuschen und nimm morgendliche Unruhe wahr, ohne gegen sie anzukämpfen.',
    ear_organ_perfect: () =>
      'Erste Phase: Nimm den gekreuzten Lotussitz ein und tritt in den Klangstrom ein. Ruhe still im reinen Hören und nimm Regen, Wellen oder Raumklänge wahr, ohne sie zu bewerten oder ihnen nachzujagen.',
    cantongqi_alchemy: () =>
      'Erste Phase: Im gekreuzten Lotussitz den Körper sammeln und den Atem dem gegenwärtigen Rhythmus anpassen. Schließe sanft die Augen und komme ruhig bei dir an.',
  },
  pt: {
    standard: () =>
      'Vamos iniciar a meditação sentados de pernas cruzadas em postura de lótus completo. Mantenha a coluna ereta e solta, feche suavemente os olhos e deixe a atenção repousar em cada respiração natural.',
    vitality_transmutation: () =>
      'Primeira etapa: assentar a postura de pernas cruzadas em lótus completo e suavizar a mente. Sente-se com os ombros relaxados e olhos fechados, ouvindo o som ambiente e observando qualquer inquietação sem resistir.',
    ear_organ_perfect: () =>
      'Primeira etapa: sente-se em lótus completo com pernas cruzadas e entre no fluxo sonoro. Descanse na escuta pura, percebendo ondas, chuva ou ambiente sem rotular nem perseguir sua origem.',
    cantongqi_alchemy: () =>
      'Primeira etapa: alinhe postura em lótus completo de pernas cruzadas e respiração ao ritmo atual. Solte os ombros, feche os olhos e recolha a mente com serenidade.',
  },
  ru: {
    standard: () =>
      'Начинаем практику сидя со скрещёнными ногами в позе полного лотоса. Выпрямите спину без напряжения, мягко закройте глаза и верните внимание к естественному, ровному дыханию.',
    vitality_transmutation: () =>
      'Первый этап: сесть со скрещёнными ногами в позе лотоса, выровнять осанку и успокоить ум. Сядьте ровно с расслабленными плечами, слушайте фоновые звуки и спокойно наблюдайте внутреннее беспокойство без борьбы.',
    ear_organ_perfect: () =>
      'Первый этап: примите позу лотоса со скрещёнными ногами и войдите в поток слушания. Погрузитесь в чистое восприятие звука, слыша дождь или волны без оценки и погони за их источником.',
    cantongqi_alchemy: () =>
      'Первый этап: сядьте в позу лотоса со скрещёнными ногами и настройте дыхание в ладу с текущим часом. Расслабьте плечи, закройте глаза и спокойно входите в тишину.',
  },
  ar: {
    standard: () =>
      'نبدأ الآن جلسة التأمل بتربيع الساقين في وضعية اللوتس الكاملة. اجلس معتدلاً مع إرخاء الكتفين، وأغلق عينيك بلطف، وراقب أنفاسك الطبيعية بسكينة.',
    vitality_transmutation: () =>
      'المرحلة الأولى: الجلوس متربعاً في وضعية اللوتس الكاملة وتهدئة الخواطر. اجلس معتدلاً وأرخِ كتفيك، واستمع إلى الأصوات الهادئة مع ملاحظة أي قلق عابر دون مقاومة.',
    ear_organ_perfect: () =>
      'المرحلة الأولى: اجلس متربعاً في وضعية اللوتس الكاملة وادخل في تيار السمع الصافي. استقر في الاستماع الخالص لأصوات الطبيعة من حولك دون حكم أو ملاحقة.',
    cantongqi_alchemy: () =>
      'المرحلة الأولى: اجلس متربعاً في وضعية اللوتس واضبط الجسد والتنفس بما يناسب إيقاع الوقت الحاضر. أغمض عينيك برفق وابدأ بالاسترخاء.',
  },
  it: {
    standard: () =>
      'Iniziamo la meditazione seduti a gambe incrociate nella postura del loto completo. Tieni la schiena dritta ma rilassata, chiudi dolcemente gli occhi e porta l’attenzione al respiro naturale.',
    vitality_transmutation: () =>
      'Prima fase: stabilizzare la postura a gambe incrociate nel loto completo e acquietare la mente. Siediti con spalle morbide e occhi chiusi, ascoltando i suoni naturali senza contrastare l’irrequietezza.',
    ear_organ_perfect: () =>
      'Prima fase: siediti a gambe incrociate nel loto completo ed entra nel flusso del suono. Riposa nel puro ascolto percependo onde, pioggia o suoni sottili senza giudicare né inseguire la sorgente.',
    cantongqi_alchemy: () =>
      'Prima fase: siediti nel loto completo a gambe incrociate e armonizza respiro e ora attuale. Rilassa il corpo, chiudi gli occhi ed entra dolcemente nella quiete.',
  },
  hi: {
    standard: () =>
      'पद्मासन में दोनों पैर मोड़कर ध्यान शुरू करते हैं। रीढ़ को सहज सीधा रखें, कंधे ढीले छोड़ें, आँखें धीरे से बंद करें और अपनी स्वाभाविक सांस पर ध्यान टिकाएं।',
    vitality_transmutation: () =>
      'पहला चरण: पद्मासन में पैर मोड़कर आसन स्थिर करना और मन शांत करना। कंधों को ढीला छोड़कर सीधे बैठें, परिवेश की शांत ध्वनि सुनें और मन की चंचलता को बिना लड़े सहज देखें।',
    ear_organ_perfect: () =>
      'पहला चरण: पद्मासन में बैठकर ध्वनि प्रवाह में प्रवेश। आँखें बंद कर केवल सुनने के भाव में स्थिर रहें और बिना किसी निर्णय के वर्षा या लहरों की ध्वनि सुनते रहें।',
    cantongqi_alchemy: () =>
      'पहला चरण: पद्मासन में बैठकर शरीर और सांस को वर्तमान समय-चक्र के साथ संतुलित करना। धीरे से आँखें बंद करें और भीतर की शांति में उतरें।',
  },
  vi: {
    standard: () =>
      'Bắt đầu ngồi kiết già xếp bằng hai chân để hành thiền. Giữ lưng thẳng tự nhiên, thả lỏng hai vai, nhắm nhẹ mắt và quay về an trú trong từng hơi thở êm dịu.',
    vitality_transmutation: () =>
      'Giai đoạn một: ngồi kiết già xếp bằng điều thân an tọa và làm dịu tạp niệm. Giữ lưng thẳng, thả lỏng vai, lắng nghe âm thanh nền và quan sát mọi bồn chồn mà không đè nén hay chạy theo.',
    ear_organ_perfect: () =>
      'Giai đoạn một: ngồi kiết già xếp bằng nhập vào dòng âm thanh và buông đối tượng bên ngoài. An trú nơi tánh nghe thanh tịnh, nghe tiếng sóng, tiếng mưa mà không phân biệt hay tìm cầu.',
    cantongqi_alchemy: () =>
      'Giai đoạn một: ngồi kiết già xếp bằng điều hòa thân thế và hơi thở thuận theo thời thần hiện tại. Nhắm mắt nhẹ nhàng và thả lỏng toàn thân vào tĩnh lặng.',
  },
  th: {
    standard: () =>
      'เริ่มต้นนั่งขัดสมาธิเพชรไขว้ขาอย่างสงบ ตั้งกายให้ตรงผ่อนคลาย วางไหล่ให้สบาย หลับตาลงเบาๆ แล้วรับรู้ลมหายใจเข้าออกอย่างเป็นธรรมชาติ',
    vitality_transmutation: () =>
      'ระยะที่หนึ่ง นั่งขัดสมาธิเพชรปรับท่านั่งและผ่อนคลายความคิด นั่งหลังตรงปล่อยไหล่สบาย ฟังเสียงธรรมชาติรอบข้าง และเฝ้าดูความฟุ้งซ่านโดยไม่กดข่มหรือไหลตาม',
    ear_organ_perfect: () =>
      'ระยะที่หนึ่ง นั่งขัดสมาธิเพชรก้าวเข้าสู่กระแสแห่งเสียง นั่งสงบหลับตา วางสติไว้ที่การรับฟังอันบริสุทธิ์ รับรู้เสียงคลื่นหรือสายฝนโดยไม่ปรุงแต่ง',
    cantongqi_alchemy: () =>
      'ระยะที่หนึ่ง นั่งขัดสมาธิเพชรปรับกายและลมหายใจให้กลมกลืนกับจังหวะเวลาปัจจุบัน หลับตาเบาๆ แล้วค่อยๆ เข้าสู่ความสงบ',
  },
};

/**
 * Generates an opening voice script introducing ONLY Stage 1 + its detailed guidance
 * across all 15 app languages, plus the matching CDN Neural MP3 key/URL.
 */
export function buildMeditationVoiceIntro(params: {
  mode: MeditationModeId;
  durationMin: number;
  language: Language;
  cantongqiHour?: number;
  stageWoodenFishEnabled?: boolean;
}): { text: string; bcp47Locale: string; clipKey: string; clipUrl: string } {
  const safeLang = resolveVoiceLanguage(params.language);
  const bcp47Locale = LANGUAGE_TO_BCP47[safeLang];
  const modeMeta = getMeditationModeMeta(params.mode);
  const hour =
    typeof params.cantongqiHour === 'number' && Number.isFinite(params.cantongqiHour)
      ? ((Math.floor(params.cantongqiHour) % 24) + 24) % 24
      : 12;
  const clipKey = getMeditationVoiceClipKey({
    mode: params.mode,
    stageIndex: 0,
    language: safeLang,
    cantongqiHour: hour,
  });
  const clipUrl = getMeditationVoiceClipUrl({
    mode: params.mode,
    stageIndex: 0,
    language: safeLang,
    cantongqiHour: hour,
  });

  if (safeLang !== 'zh' && safeLang !== 'zh-Hant' && safeLang !== 'en' && safeLang !== 'es') {
    const langFns = OTHER_LANG_INTROS[safeLang];
    if (langFns) {
      const fn = langFns[params.mode] || langFns.standard;
      return { text: fn(), bcp47Locale, clipKey, clipUrl };
    }
  }

  if (params.mode === 'cantongqi_alchemy') {
    const entry = getCantongqiHourEntry(hour);
    const o = entry.outline;
    if (safeLang === 'zh' || safeLang === 'zh-Hant') {
      const step0 = o.stepsZh[0] || '';
      const text = `第一阶段，${step0}。双盘打坐要点：${o.postureZh}。呼吸要点：${o.breathDetailZh}。请盘腿双盘打坐，轻闭双眼，安心入定。`;
      return { text, bcp47Locale, clipKey, clipUrl };
    }
    if (safeLang === 'es') {
      const step0 = o.stepsEs[0] || '';
      const text = `Etapa uno: ${step0}. Postura de loto completo: ${o.postureEs}. Respiración: ${o.breathDetailEs}. Siéntate con piernas cruzadas en loto completo, cierra los ojos suavemente y descansa en calma.`;
      return { text, bcp47Locale, clipKey, clipUrl };
    }
    const step0 = o.stepsEn[0] || '';
    const text = `Stage one: ${step0}. Full-lotus seated posture: ${o.postureEn}. Breath: ${o.breathDetailEn}. Sit cross-legged in full lotus, gently close your eyes, and settle into stillness.`;
    return { text, bcp47Locale, clipKey, clipUrl };
  }

  if (modeMeta.stages.length >= 1) {
    const s1 = modeMeta.stages[0];
    if (safeLang === 'zh' || safeLang === 'zh-Hant') {
      const text = `第一阶段，${s1.titleZh}。${s1.guidanceZh}`;
      return { text, bcp47Locale, clipKey, clipUrl };
    }
    if (safeLang === 'es') {
      const text = `Etapa uno: ${s1.titleEs}. ${s1.guidanceEs}`;
      return { text, bcp47Locale, clipKey, clipUrl };
    }
    const text = `Stage one: ${s1.titleEn}. ${s1.guidanceEn}`;
    return { text, bcp47Locale, clipKey, clipUrl };
  }

  // Standard cross-legged lotus meditation
  if (safeLang === 'zh' || safeLang === 'zh-Hant') {
    return {
      text: '现在开始盘腿打坐。请双盘打坐、端身正坐，双肩自然下沉，轻闭双眼，放下杂念，把注意力温柔地带回此刻一呼一吸之间。',
      bcp47Locale,
      clipKey,
      clipUrl,
    };
  }
  if (safeLang === 'es') {
    return {
      text: 'Comenzamos la meditación con piernas cruzadas en postura de loto completo. Mantén la espalda erguida y relajada, cierra los ojos suavemente y descansa tu atención en cada respiración.',
      bcp47Locale,
      clipKey,
      clipUrl,
    };
  }
  return {
    text: 'Beginning cross-legged meditation. Sit upright in full lotus posture with relaxed shoulders, close your eyes gently, and let your awareness rest softly on each natural breath.',
    bcp47Locale,
    clipKey,
    clipUrl,
  };
}

const OTHER_LANG_STAGE_CUES: Record<
  Exclude<Language, 'zh' | 'zh-Hant' | 'en' | 'es'>,
  Record<'vitality_transmutation' | 'ear_organ_perfect' | 'cantongqi_alchemy', [string, string, string]>
> = {
  ja: {
    vitality_transmutation: [
      '第2段階に入りました。4秒吸って4秒保ち、8秒の長い呼気で下腹の力を抜きましょう。',
      '第3段階に入りました。へその下の丹田と眉間に静かに意識を収め、澄んだ安らぎを味わいます。',
      '第4段階に入りました。心を静かに定め、穏やかな集中のまま締めくくりへ向かいます。',
    ],
    ear_organ_perfect: [
      '第2段階に入りました。音が生まれる動きと、音の止んだ静寂を等しく観じます。',
      '第3段階に入りました。外の音ではなく、今聞いている働きそのものへ意識を返しましょう。',
      '第4段階に入りました。内外の境界を解き放ち、澄みきった静けさに安住します。',
    ],
    cantongqi_alchemy: [
      '第2段階に入りました。この時辰のリズムに合わせ、細く長く均一な呼吸を保ちます。',
      '第3段階に入りました。強張りをゆるめ、温かな気が自然に巡るのを感じましょう。',
      '第4段階に入りました。息を調えて収功へ向かい、穏やかに目を開く準備をします。',
    ],
  },
  ko: {
    vitality_transmutation: [
      '2단계로 들어갑니다. 4초 들이마시고 4초 멈춘 뒤 8초간 길게 내쉬며 아랫배의 긴장을 푸세요.',
      '3단계로 들어갑니다. 배꼽 아래 단전과 미간에 부드럽게 마음을 모으고 고요히 머뭅니다.',
      '4단계 마무리입니다. 맑아진 집중력을 고요히 갈무리하며 천천히 마칠 준비를 하세요.',
    ],
    ear_organ_perfect: [
      '2단계로 들어갑니다. 소리가 일어나는 움직임과 멈춘 고요함을 똑같이 바라보세요.',
      '3단계로 들어갑니다. 바깥 소리가 아니라 지금 듣고 있는 주체로 주의를 돌리세요.',
      '4단계로 들어갑니다. 아무런 애씀 없이 맑고 고요한 자리에서 편안히 쉬어 갑니다.',
    ],
    cantongqi_alchemy: [
      '2단계로 들어갑니다. 현재 시진의 흐름에 맞춰 호흡을 가늘고 고르게 유지하세요.',
      '3단계로 들어갑니다. 온몸의 힘을 빼고 따뜻한 기운이 고요히 감도는 것을 느낍니다.',
      '4단계 마무리입니다. 호흡을 가다듬고 차분하게 수공할 준비를 합니다.',
    ],
  },
  fr: {
    vitality_transmutation: [
      'Étape deux. Expirez lentement sur huit secondes en relâchant toute tension du ventre.',
      'Étape trois. Posez doucement votre attention sous le nombril dans une clarté paisible.',
      'Étape quatre. Scellez ce calme profond et préparez un retour lucide et serein.',
    ],
    ear_organ_perfect: [
      'Étape deux. Observez avec équanimité l’apparition du son et les intervalles de silence.',
      'Étape trois. Retournez doucement l’écoute vers l’intérieur : qui entend en cet instant ?',
      'Étape quatre. Reposez naturellement dans une quietude claire, sans aucun effort.',
    ],
    cantongqi_alchemy: [
      'Étape deux. Gardez un souffle fin, régulier et accordé au rythme présent.',
      'Étape trois. Adoucissez l’effort et laissez l’énergie calme circuler doucement.',
      'Étape quatre. Rassemblez votre souffle tranquillement pour clôturer la séance.',
    ],
  },
  de: {
    vitality_transmutation: [
      'Phase zwei. Atme acht Sekunden lang ruhig aus und löse jede Spannung im Bauchraum.',
      'Phase drei. Sammele die Aufmerksamkeit sanft in deiner unteren Körpermitte und bleibe wach.',
      'Phase vier. Bewahre diese stille Klarheit und bereite dich ruhig auf den Abschluss vor.',
    ],
    ear_organ_perfect: [
      'Phase zwei. Nimm Klang und Stille gleichmütig wahr, ohne festzuhalten oder abzuwehren.',
      'Phase drei. Wende das Hören sanft nach innen zu dem, der in diesem Moment lauscht.',
      'Phase vier. Ruhe mühelos in weiter, heller Stille bis zum abschließenden Klang.',
    ],
    cantongqi_alchemy: [
      'Phase zwei. Halte den Atem fein, gleichmäßig und im Einklang mit der jetzigen Tageszeit.',
      'Phase drei. Lasse Anspannung los und spüre ruhige Wärme in deinem Inneren.',
      'Phase vier. Sammele den Atem sanft zum Ausklang deiner Praxis.',
    ],
  },
  pt: {
    vitality_transmutation: [
      'Etapa dois. Solte o ar devagar por oito segundos, relaxando o abdômen e os ombros.',
      'Etapa três. Repouse a atenção com suavidade no centro abaixo do umbigo em calma clareza.',
      'Etapa quatro. Sele essa serenidade firme e prepare-se para encerrar com lucidez.',
    ],
    ear_organ_perfect: [
      'Etapa dois. Observe o som e o silêncio com a mesma calma, sem apego nem resistência.',
      'Etapa três. Volte a escuta para dentro, percebendo silenciosamente quem está ouvindo.',
      'Etapa quatro. Descanse naturalmente em quietude aberta até o sino final.',
    ],
    cantongqi_alchemy: [
      'Etapa dois. Mantenha a respiração fina, uniforme e alinhada com a hora atual.',
      'Etapa três. Suavize qualquer esforço e deixe a energia tranquila se assentar.',
      'Etapa quatro. Recolha a respiração com serenidade para concluir a prática.',
    ],
  },
  ru: {
    vitality_transmutation: [
      'Второй этап. Выдыхайте спокойно восемь секунд, мягко расслабляя низ живота.',
      'Третий этап. Мягко соберите внимание в центре живота и ощутите ясное спокойствие.',
      'Четвёртый этап. Закрепите внутреннюю тишину и готовьтесь плавно завершить практику.',
    ],
    ear_organ_perfect: [
      'Второй этап. Наблюдайте возникновение звука и паузы тишины с ровным спокойствием.',
      'Третий этап. Поверните слушание внутрь и осознайте сам источник внимания.',
      'Четвёртый этап. Пребывайте в чистой невозмутимой тишине без малейшего напряжения.',
    ],
    cantongqi_alchemy: [
      'Второй этап. Сохраняйте тонкое, ровное дыхание в ладу с текущим временем суток.',
      'Третий этап. Отпустите лишнее усилие и позвольте спокойному теплу уравновеситься.',
      'Четвёртый этап. Мягко завершайте дыхательный цикл в тихой собранности.',
    ],
  },
  ar: {
    vitality_transmutation: [
      'ننتقل الآن إلى المرحلة الثانية. أطلق زفيراً بطيئاً لثماني ثوانٍ وأرخِ البطن بلطف.',
      'ننتقل الآن إلى المرحلة الثالثة. ثبّت انتباهك بهدوء في مركز البطن مع صفاء الذهن.',
      'المرحلة الرابعة والأخيرة. استقر في هذا الهدوء العميق واستعد للختام بسكينة.',
    ],
    ear_organ_perfect: [
      'ننتقل الآن إلى المرحلة الثانية. لاحظ الصوت والصمت بهدوء تام دون تمسك أو نفور.',
      'ننتقل الآن إلى المرحلة الثالثة. وجّه السمع نحو الداخل وراقب السكون الواعي.',
      'المرحلة الرابعة والأخيرة. استرح في صفاء السكينة حتى سماع جرس الختام.',
    ],
    cantongqi_alchemy: [
      'ننتقل الآن إلى المرحلة الثانية. حافظ على تنفس هادئ ومنتظم منسجم مع إيقاع الوقت.',
      'ننتقل الآن إلى المرحلة الثالثة. خفف أي جهد ودع السكينة تسري بلطف في الجسد.',
      'المرحلة الرابعة والأخيرة. اجمع أنفاسك بهدوء واستعد لإنهاء الجلسة بصفاء.',
    ],
  },
  it: {
    vitality_transmutation: [
      'Fase due. Espira lentamente per otto secondi rilassando profondamente l’addome.',
      'Fase tre. Posa l’attenzione con dolcezza nel centro interiore in chiara presenza.',
      'Fase quattro. Custodisci questa quiete limpida e preparati a concludere con calma.',
    ],
    ear_organ_perfect: [
      'Fase due. Osserva il sorgere del suono e gli spazi di silenzio con mente equanime.',
      'Fase tre. Rivolgi l’ascolto verso l’interno, dimorando in chi è consapevole.',
      'Fase quattro. Riposa senza sforzo nella quiete aperta fino al suono finale.',
    ],
    cantongqi_alchemy: [
      'Fase due. Mantieni un respiro sottile, regolare e armonizzato con l’ora presente.',
      'Fase tre. Lascia andare ogni tensione e lascia che la calma si diffonda.',
      'Fase quattro. Raccogli il respiro serenamente verso la chiusura della pratica.',
    ],
  },
  hi: {
    vitality_transmutation: [
      'अब दूसरा चरण शुरू होता है। आठ सेकंड का लंबा शांत श्वास छोड़ें और पेट को ढीला करें।',
      'अब तीसरा चरण शुरू होता है। नाभि के नीचे सहज ध्यान टिकाएं और मन को शांत रखें।',
      'अब चौथा चरण शुरू होता है। इस निर्मल स्थिरता को संजोएं और शांति से समापन की ओर बढ़ें।',
    ],
    ear_organ_perfect: [
      'अब दूसरा चरण शुरू होता है। ध्वनि और मौन दोनों को समान भाव से देखते रहें।',
      'अब तीसरा चरण शुरू होता है। बाहर के शोर से ध्यान हटाकर सुनने की चेतना को भीतर मोड़ें।',
      'अब चौथा चरण शुरू होता है। बिना किसी प्रयास के गहरी शांत नीरवता में विश्राम करें।',
    ],
    cantongqi_alchemy: [
      'अब दूसरा चरण शुरू होता है। वर्तमान समय के अनुकूल कोमल और सम श्वास बनाए रखें।',
      'अब तीसरा चरण शुरू होता है। शरीर का सारा तनाव छोड़कर शांत ऊर्जा को सहज रहने दें।',
      'अब चौथा चरण शुरू होता है। धीरे-धीरे श्वास समेटें और शांत समापन के लिए तैयार हों।',
    ],
  },
  vi: {
    vitality_transmutation: [
      'Bước sang giai đoạn hai. Thở ra chậm tám giây và thả lỏng vùng bụng dưới thật nhẹ nhàng.',
      'Bước sang giai đoạn ba. An trú tâm nhẹ ở đan điền và giữa hai chân mày trong tĩnh lặng.',
      'Bước sang giai đoạn bốn. Thu giữ sự thanh tịnh này và chuẩn bị nhẹ nhàng kết thúc.',
    ],
    ear_organ_perfect: [
      'Bước sang giai đoạn hai. Quán chiếu âm thanh và khoảng lặng với tâm bình thản như nhau.',
      'Bước sang giai đoạn ba. Quay sự lắng nghe vào bên trong, nhận biết chính người đang nghe.',
      'Bước sang giai đoạn bốn. An nhiên nghỉ trong sự tĩnh lặng sáng suốt cho đến tiếng chuông kết.',
    ],
    cantongqi_alchemy: [
      'Bước sang giai đoạn hai. Giữ hơi thở nhỏ nhẹ, đều đặn thuận theo nhịp thời thần hiện tại.',
      'Bước sang giai đoạn ba. Buông thư mọi gồng cứng, để nội khí lưu thông êm dịu tự nhiên.',
      'Bước sang giai đoạn bốn. Điều hòa hơi thở về lại tĩnh tại để chuẩn bị thu công.',
    ],
  },
  th: {
    vitality_transmutation: [
      'เข้าสู่ระยะที่สอง ผ่อนลมหายใจออกช้าๆ แปดวินาที พร้อมคลายความตึงบริเวณหน้าท้อง',
      'เข้าสู่ระยะที่สาม ประคองสติไว้เบาๆ ที่จุดศูนย์กลางกายด้วยความสงบผ่องใส',
      'เข้าสู่ระยะที่สี่ สำรวมความสงบนิ่งนี้ไว้และเตรียมปิดท้ายสมาธิอย่างอ่อนโยน',
    ],
    ear_organ_perfect: [
      'เข้าสู่ระยะที่สอง เฝ้าดูทั้งเสียงที่เกิดขึ้นและความเงียบสงบด้วยใจที่เป็นกลาง',
      'เข้าสู่ระยะที่สาม น้อมความรับรู้กลับมาภายใน ดูว่าใครคือผู้ที่กำลังรับฟังอยู่',
      'เข้าสู่ระยะที่สี่ พักอยู่ในความสงบใสสะอาดอย่างเป็นธรรมชาติจนครบเวลา',
    ],
    cantongqi_alchemy: [
      'เข้าสู่ระยะที่สอง รักษาลมหายใจให้ละเอียดสม่ำเสมอตามจังหวะเวลาปัจจุบัน',
      'เข้าสู่ระยะที่สาม ผ่อนคลายความตึงเครียดทั้งหมด ปล่อยให้พลังงานหมุนเวียนอย่างนุ่มนวล',
      'เข้าสู่ระยะที่สี่ ค่อยๆ รวมลมหายใจกลับสู่ความสงบเพื่อเตรียมปิดการฝึก',
    ],
  },
};

/**
 * Generates a soft spoken transition cue when meditation enters Stage 2, 3, or 4 (indexes 1, 2, 3).
 * Returns null for Stage 1 (index 0) or non-staged silent meditation.
 */
export function buildStageTransitionVoiceCue(params: {
  mode: MeditationModeId;
  stageIndex: number;
  language: Language;
  cantongqiHour?: number;
}): { text: string; bcp47Locale: string; clipKey: string; clipUrl: string } | null {
  if (params.mode === 'standard' || !Number.isFinite(params.stageIndex)) return null;
  const idx = Math.floor(params.stageIndex);
  if (idx < 1 || idx > 3) return null;

  const safeLang = resolveVoiceLanguage(params.language);
  const bcp47Locale = LANGUAGE_TO_BCP47[safeLang];
  const stageNum = idx + 1;
  const clipKey = getMeditationVoiceClipKey({
    mode: params.mode,
    stageIndex: idx,
    language: safeLang,
    cantongqiHour: params.cantongqiHour,
  });
  const clipUrl = getMeditationVoiceClipUrl({
    mode: params.mode,
    stageIndex: idx,
    language: safeLang,
    cantongqiHour: params.cantongqiHour,
  });

  if (
    safeLang !== 'zh' &&
    safeLang !== 'zh-Hant' &&
    safeLang !== 'en' &&
    safeLang !== 'es'
  ) {
    const modeCues = OTHER_LANG_STAGE_CUES[safeLang]?.[params.mode];
    const cue = modeCues?.[idx - 1];
    return cue ? { text: cue, bcp47Locale, clipKey, clipUrl } : null;
  }

  if (params.mode === 'cantongqi_alchemy') {
    const hour =
      typeof params.cantongqiHour === 'number' && Number.isFinite(params.cantongqiHour)
        ? ((Math.floor(params.cantongqiHour) % 24) + 24) % 24
        : 12;
    const entry = getCantongqiHourEntry(hour);
    const o = entry.outline;
    if (safeLang === 'zh' || safeLang === 'zh-Hant') {
      return {
        text: `进入第${stageNum}阶段。${o.stepsZh[idx] || o.stepsZh[0] || ''}`,
        bcp47Locale,
        clipKey,
        clipUrl,
      };
    }
    if (safeLang === 'es') {
      return {
        text: `Etapa ${stageNum}. ${o.stepsEs[idx] || o.stepsEs[0] || ''}`,
        bcp47Locale,
        clipKey,
        clipUrl,
      };
    }
    return {
      text: `Stage ${stageNum}. ${o.stepsEn[idx] || o.stepsEn[0] || ''}`,
      bcp47Locale,
      clipKey,
      clipUrl,
    };
  }

  const modeMeta = getMeditationModeMeta(params.mode);
  const stage = modeMeta.stages[idx];
  if (!stage) return null;

  if (safeLang === 'zh' || safeLang === 'zh-Hant') {
    return {
      text: `进入第${stageNum}阶段，${stage.titleZh}。${stage.guidanceZh}`,
      bcp47Locale,
      clipKey,
      clipUrl,
    };
  }
  if (safeLang === 'es') {
    return {
      text: `Etapa ${stageNum}: ${stage.titleEs}. ${stage.guidanceEs}`,
      bcp47Locale,
      clipKey,
      clipUrl,
    };
  }
  return {
    text: `Stage ${stageNum}: ${stage.titleEn}. ${stage.guidanceEn}`,
    bcp47Locale,
    clipKey,
    clipUrl,
  };
}
