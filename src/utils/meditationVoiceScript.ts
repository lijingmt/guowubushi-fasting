import type { Language } from '../i18n/translations';
import { getCantongqiHourEntry } from './cantongqi';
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
  if (!voices || voices.length === 0) return undefined;
  const targetLower = bcp47Locale.toLowerCase();
  const primaryLang = targetLower.split('-')[0];

  const scored = voices
    .filter((v) => {
      const lang = (v.language || '').toLowerCase();
      return lang === targetLower || lang.startsWith(`${primaryLang}-`) || lang === primaryLang;
    })
    .map((v) => {
      let score = 0;
      const lang = (v.language || '').toLowerCase();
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
    speakingBanner: '🎙️ Soft voice guiding · Tap to silence',
  },
  es: {
    label: '🎙️ Voz Suave IA (Inicio + Etapas)',
    testBtn: 'Probar',
    stopBtn: 'Parar',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voz ON',
    pillOff: '🔇 Voz OFF',
    speakingBanner: '🎙️ Guía suave en curso · Toca para silenciar',
  },
  ja: {
    label: '🎙️ AI 穏やか音声案内（開始+各段階）',
    testBtn: '試聴',
    stopBtn: '停止',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ 音声 ON',
    pillOff: '🔇 音声 OFF',
    speakingBanner: '🎙️ 優しい音声で案内中・タップで停止',
  },
  ko: {
    label: '🎙️ AI 부드러운 음성 안내 (개요+단계)',
    testBtn: '미리듣기',
    stopBtn: '중지',
    onLabel: '켜짐',
    offLabel: '꺼짐',
    pillOn: '🎙️ 음성 ON',
    pillOff: '🔇 음성 OFF',
    speakingBanner: '🎙️ 부드러운 음성 안내 중 · 탭하여 중지',
  },
  fr: {
    label: '🎙️ Voix Douce IA (Début + Étapes)',
    testBtn: 'Tester',
    stopBtn: 'Arrêter',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voix ON',
    pillOff: '🔇 Voix OFF',
    speakingBanner: '🎙️ Voix douce en cours · Toucher pour couper',
  },
  de: {
    label: '🎙️ Sanfte KI-Stimme (Start + Phasen)',
    testBtn: 'Testen',
    stopBtn: 'Stopp',
    onLabel: 'AN',
    offLabel: 'AUS',
    pillOn: '🎙️ Stimme AN',
    pillOff: '🔇 AUS',
    speakingBanner: '🎙️ Sanfte Sprachführung · Tippen zum Stummschalten',
  },
  pt: {
    label: '🎙️ Voz Suave IA (Início + Etapas)',
    testBtn: 'Testar',
    stopBtn: 'Parar',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voz ON',
    pillOff: '🔇 Voz OFF',
    speakingBanner: '🎙️ Voz suave em curso · Toque para silenciar',
  },
  ru: {
    label: '🎙️ Мягкий голос ИИ (старт + этапы)',
    testBtn: 'Тест',
    stopBtn: 'Стоп',
    onLabel: 'ВКЛ',
    offLabel: 'ВЫКЛ',
    pillOn: '🎙️ Голос ВКЛ',
    pillOff: '🔇 Голос ВЫКЛ',
    speakingBanner: '🎙️ Мягкое голосовое ведение · Нажмите, чтобы выключить',
  },
  ar: {
    label: '🎙️ صوت هادئ بالذكاء الاصطناعي (البداية + المراحل)',
    testBtn: 'تجربة',
    stopBtn: 'إيقاف',
    onLabel: 'مفعل',
    offLabel: 'مغلق',
    pillOn: '🎙️ صوت ON',
    pillOff: '🔇 صامت',
    speakingBanner: '🎙️ التوجيه الصوتي الهادئ قيد التشغيل · اضغط للإيقاف',
  },
  it: {
    label: '🎙️ Voce Morbida IA (Inizio + Fasi)',
    testBtn: 'Prova',
    stopBtn: 'Stop',
    onLabel: 'ON',
    offLabel: 'OFF',
    pillOn: '🎙️ Voce ON',
    pillOff: '🔇 Voce OFF',
    speakingBanner: '🎙️ Guida morbida in corso · Tocca per silenziare',
  },
  hi: {
    label: '🎙️ मधुर AI ध्वनि मार्गदर्शन (आरंभ + चरण)',
    testBtn: 'सुनें',
    stopBtn: 'रोकें',
    onLabel: 'चालू',
    offLabel: 'बंद',
    pillOn: '🎙️ ध्वनि ON',
    pillOff: '🔇 बंद',
    speakingBanner: '🎙️ मधुर आवाज चल रही है · रोकने के लिए टैप करें',
  },
  vi: {
    label: '🎙️ Giọng AI êm dịu (Mở đầu + Giai đoạn)',
    testBtn: 'Nghe thử',
    stopBtn: 'Dừng',
    onLabel: 'BẬT',
    offLabel: 'TẮT',
    pillOn: '🎙️ Giọng BẬT',
    pillOff: '🔇 TẮT',
    speakingBanner: '🎙️ Đang dẫn giọng êm dịu · Chạm để tắt tiếng',
  },
  th: {
    label: '🎙️ เสียง AI นุ่มนวล (เริ่มต้น + ทุกระยะ)',
    testBtn: 'ทดลองฟัง',
    stopBtn: 'หยุด',
    onLabel: 'เปิด',
    offLabel: 'ปิด',
    pillOn: '🎙️ เสียง เปิด',
    pillOff: '🔇 ปิด',
    speakingBanner: '🎙️ กำลังแนะนำด้วยเสียงเบาๆ · แตะเพื่อปิด',
  },
};

export function getVoiceGuideUiStrings(language: Language): VoiceGuideUiStrings {
  return VOICE_UI_BY_LANG[language] || VOICE_UI_BY_LANG.en;
}

const OTHER_LANG_INTROS: Record<
  Exclude<Language, 'zh' | 'zh-Hant' | 'en' | 'es'>,
  Record<MeditationModeId, (dur: number) => string>
> = {
  ja: {
    standard: (d) =>
      `これから${d}分間の静かな瞑想を始めます。背筋を自然に伸ばし、肩の力を抜いて目を軽く閉じ、ゆっくりとした呼吸に意識を戻しましょう。`,
    vitality_transmutation: (d) =>
      `これから${d}分間の養生調息瞑想を始めます。4段階の流れで進みます。第1に姿勢を整え、第2に長い呼気で落ち着き、第3に丹田に静かに意識を収め、第4に澄んだ心で締めくくります。各段階の切り替わりは柔らかな木魚でお知らせします。`,
    ear_organ_perfect: (d) =>
      `これから${d}分間の楞厳耳根円通瞑想を始めます。第1に入流亡所、第2に動静を等しく観じ、第3に聞く働きそのものへ意識を返し、第4に静寂に安住します。段階ごとに柔らかな木魚が響きます。`,
    cantongqi_alchemy: (d) =>
      `これから${d}分間の参同契・十二時辰調和瞑想を始めます。第1に身と呼吸を調え、第2に節度ある火候で保ち、第3に穏やかに退き養い、第4に静かに収功します。木魚の音を目印にゆったりお続けください。`,
  },
  ko: {
    standard: (d) =>
      `지금부터 ${d}분간 고요한 명상을 시작합니다. 허리를 편안히 세우고 어깨의 힘을 뺀 뒤, 자연스러운 호흡에 마음을 머물게 하세요.`,
    vitality_transmutation: (d) =>
      `지금부터 ${d}분간 4단계 활력 명상을 시작합니다. 1단계 자세 안정, 2단계 깊은 내쉼으로 이완, 3단계 단전 집중, 4단계 고요한 마무리 순으로 진행되며, 단계 전환 시 부드러운 목탁 소리가 울립니다.`,
    ear_organ_perfect: (d) =>
      `지금부터 ${d}분간 이근원통 명상을 시작합니다. 1단계 소리의 흐름에 들기, 2단계 움직임과 고요함 바라보기, 3단계 듣는 성품으로 돌이키기, 4단계 맑은 고요에 머물기로 이어지며 단계마다 목탁이 울립니다.`,
    cantongqi_alchemy: (d) =>
      `지금부터 ${d}분간 참동계 시진 조화 명상을 시작합니다. 1단계 몸과 호흡 고르기, 2단계 고른 숨 유지, 3단계 온화한 이완, 4단계 차분한 마무리 순서로 진행됩니다.`,
  },
  fr: {
    standard: (d) =>
      `Nous commençons une méditation silencieuse de ${d} minutes. Tenez le dos droit sans tension, fermez doucement les yeux et reposez votre attention sur le souffle.`,
    vitality_transmutation: (d) =>
      `Méditation guidée en 4 étapes de ${d} minutes : 1, installer la posture ; 2, apaiser par une longue expiration ; 3, centrer l’attention au bas du ventre ; 4, sceller votre clarté. Un bloc de bois doux signalera chaque étape.`,
    ear_organ_perfect: (d) =>
      `Contemplation auditive en 4 étapes pendant ${d} minutes : entrer dans le flux sonore, observer son et silence, retourner l’écoute vers l’intérieur, puis reposer dans le calme ouvert.`,
    cantongqi_alchemy: (d) =>
      `Méditation circadienne Cantongqi de ${d} minutes en 4 temps : aligner le corps, équilibrer le souffle, adoucir l’effort, puis revenir sereinement.`,
  },
  de: {
    standard: (d) =>
      `Wir beginnen eine ruhige ${d}-minütige Meditation. Richte die Wirbelsäule locker auf, schließe sanft die Augen und kehre zum natürlichen Atem zurück.`,
    vitality_transmutation: (d) =>
      `Geführte ${d}-Minuten-Meditation in 4 Phasen: Haltung finden, ruhig ausatmen, innere Mitte sammeln und Klarheit bewahren. Ein sanfter Holzblock begleitet jeden Übergang.`,
    ear_organ_perfect: (d) =>
      `Achtsame Klangmeditation in 4 Stufen für ${d} Minuten: in den Klangstrom treten, Klang und Stille beobachten, das Hören nach innen wenden und in weiter Ruhe verweilen.`,
    cantongqi_alchemy: (d) =>
      `Rhythmische ${d}-Minuten-Praxis nach dem Cantongqi in 4 Schritten: Körper sammeln, Atem harmonisieren, Spannung lösen und ruhig abschließen.`,
  },
  pt: {
    standard: (d) =>
      `Vamos iniciar uma meditação silenciosa de ${d} minutos. Mantenha a coluna ereta e relaxada, feche os olhos suavemente e observe a respiração natural.`,
    vitality_transmutation: (d) =>
      `Meditação guiada em 4 etapas durante ${d} minutos: ajustar a postura, soltar com expiração longa, repousar a atenção no centro interior e selar a clareza do dia. Um toque suave de bloco de madeira indicará cada etapa.`,
    ear_organ_perfect: (d) =>
      `Meditação auditiva em 4 fases por ${d} minutos: entrar no fluxo sonoro, observar som e silêncio, voltar a escuta para dentro e descansar na quietude.`,
    cantongqi_alchemy: (d) =>
      `Prática horária Cantongqi de ${d} minutos em 4 passos: assentar o corpo, equilibrar o ritmo respiratório, suavizar e encerrar com serenidade.`,
  },
  ru: {
    standard: (d) =>
      `Мы начинаем спокойную медитацию на ${d} минут. Держите спину ровно без напряжения, мягко закройте глаза и наблюдайте естественное дыхание.`,
    vitality_transmutation: (d) =>
      `Управляемая медитация из 4 этапов на ${d} минут: выравнивание осанки, долгий спокойный выдох, мягкая концентрация в центре живота и тихое завершение. Мягкий звук деревянной рыбки отметит каждый переход.`,
    ear_organ_perfect: (d) =>
      `Медитация осознавания звука из 4 этапов на ${d} минут: вход в поток звуков, равенство звука и тишины, обращение внимания внутрь и пребывание в покое.`,
    cantongqi_alchemy: (d) =>
      `Гармонизирующая практика Цаньтунци на ${d} минут в 4 шага: успокоить позу, выровнять дыхание, мягко отпустить усилие и спокойно завершить.`,
  },
  ar: {
    standard: (d) =>
      `نبدأ الآن جلسة تأمل هادئة لمدة ${d} دقيقة. اجلس باعتدال واسترخِ وأغلق عينيك بلطف وراقب أنفاسك الطبيعية.`,
    vitality_transmutation: (d) =>
      `تأمل موجه من أربع مراحل لمدة ${d} دقيقة: تهيئة الجلسة، زفير هادئ، تركيز لطيف في المركز الداخلي، وختام صافٍ. سيصدر صوت إيقاع خشبي خفيف عند كل مرحلة.`,
    ear_organ_perfect: (d) =>
      `تأمل سمعي من أربع مراحل لمدة ${d} دقيقة: الاستماع الهادئ، إدراك الصوت والصمت، توجيه الانتباه للداخل، والاستقرار في السكينة.`,
    cantongqi_alchemy: (d) =>
      `جلسة توازن إيقاعي لمدة ${d} دقيقة بأربع خطوات: تهدئة الجسد، تنظيم التنفس، التخفيف اللطيف، والختام المطمئن.`,
  },
  it: {
    standard: (d) =>
      `Iniziamo una meditazione silenziosa di ${d} minuti. Mantieni la schiena dritta e rilassata, chiudi dolcemente gli occhi e torna al respiro naturale.`,
    vitality_transmutation: (d) =>
      `Meditazione guidata in 4 fasi da ${d} minuti: posizione serena, espirazione lunga e calma, attenzione al centro interiore e chiusura lucida. Un lieve tocco di legno segnerà ogni passaggio.`,
    ear_organ_perfect: (d) =>
      `Meditazione sull’ascolto in 4 fasi per ${d} minuti: entrare nel suono, osservare suono e silenzio, rivolgere l’ascolto all’interno e riposare nella quiete.`,
    cantongqi_alchemy: (d) =>
      `Pratica armonica Cantongqi di ${d} minuti in 4 tappe: stabilizzare il corpo, regolare il respiro, lasciare andare e concludere con calma.`,
  },
  hi: {
    standard: (d) =>
      `अब हम ${d} मिनट का शांत ध्यान शुरू करते हैं। रीढ़ सीधी और सहज रखें, आँखें धीरे से बंद करें और अपनी स्वाभाविक सांस पर ध्यान टिकाएं।`,
    vitality_transmutation: (d) =>
      `अब ${d} मिनट का 4 चरणों वाला मार्गदर्शन ध्यान शुरू होता है: आसन स्थिर करना, लंबा शांत श्वास छोड़ना, नाभि केंद्र में सहज एकाग्रता और शांत समापन। हर नए चरण पर हल्की काष्ठ ध्वनि सुनाई देगी।`,
    ear_organ_perfect: (d) =>
      `अब ${d} मिनट का श्रवण जागरूकता ध्यान 4 चरणों में शुरू होता है: ध्वनि प्रवाह में प्रवेश, ध्वनि और मौन का समभाव, सुनने की चेतना को भीतर मोड़ना और गहरी शांति में विश्राम।`,
    cantongqi_alchemy: (d) =>
      `अब ${d} मिनट का संतुलित समय-चक्र ध्यान 4 चरणों में शुरू होता है: शरीर शांत करना, सहज श्वास संतुलन, कोमल विश्रांति और स्थिर समापन।`,
  },
  vi: {
    standard: (d) =>
      `Bắt đầu bài thiền tĩnh tâm ${d} phút. Giữ lưng thẳng tự nhiên, thả lỏng vai, nhắm nhẹ mắt và quay về với hơi thở êm dịu.`,
    vitality_transmutation: (d) =>
      `Bài thiền 4 giai đoạn trong ${d} phút: ổn định tư thế, thở ra chậm thư giãn, an trú vùng đan điền và thu công thanh tịnh. Tiếng mõ gỗ nhẹ sẽ báo hiệu khi chuyển sang mỗi giai đoạn.`,
    ear_organ_perfect: (d) =>
      `Bài thiền nhĩ căn viên thông 4 giai đoạn trong ${d} phút: nhập dòng âm thanh, quán chiếu động tĩnh, phản văn tự tính và an trú thanh tịnh.`,
    cantongqi_alchemy: (d) =>
      `Bài thiền điều hòa theo thời thần ${d} phút gồm 4 bước: điều thân an tọa, điều tức êm dịu, thư giãn tự nhiên và thu công nhẹ nhàng.`,
  },
  th: {
    standard: (d) =>
      `เริ่มต้นการนั่งสมาธิอย่างสงบเป็นเวลา ${d} นาที ตั้งกายให้ตรงผ่อนคลาย หลับตาลงเบาๆ แล้วรับรู้ลมหายใจเข้าออกอย่างเป็นธรรมชาติ`,
    vitality_transmutation: (d) =>
      `เริ่มต้นสมาธิแบบ 4 ระยะเป็นเวลา ${d} นาที ได้แก่ ปรับท่านั่งให้ผ่อนคลาย ผ่อนลมหายใจยาวอย่างสงบ รวมสติไว้ที่ศูนย์กลางกาย และปิดท้ายอย่างแจ่มใส โดยจะมีเสียงเคาะไม้เบาๆ เตือนเมื่อเปลี่ยนระยะ`,
    ear_organ_perfect: (d) =>
      `เริ่มต้นสมาธิการรับฟัง 4 ระยะเป็นเวลา ${d} นาที ตั้งแต่เข้าสู่กระแสเสียง สังเกตความเคลื่อนไหวและความสงบ ย้อนสติกลับมาภายใน และพักในความเงียบสงบ`,
    cantongqi_alchemy: (d) =>
      `เริ่มต้นสมาธิปรับสมดุลเวลา 4 ขั้นตอนเป็นเวลา ${d} นาที จัดระเบียบกาย ปรับลมหายใจอย่างอ่อนโยน ผ่อนคลาย และปิดท้ายด้วยความสงบ`,
  },
};

/**
 * Generates an AI TTS opening script summarizing the active meditation outline in all 15 app languages.
 */
export function buildMeditationVoiceIntro(params: {
  mode: MeditationModeId;
  durationMin: number;
  language: Language;
  cantongqiHour?: number;
  stageWoodenFishEnabled?: boolean;
}): { text: string; bcp47Locale: string } {
  const bcp47Locale = LANGUAGE_TO_BCP47[params.language] || 'en-US';
  const duration = Math.max(1, Math.round(params.durationMin));
  const modeMeta = getMeditationModeMeta(params.mode);
  const hour =
    typeof params.cantongqiHour === 'number' && Number.isFinite(params.cantongqiHour)
      ? ((Math.floor(params.cantongqiHour) % 24) + 24) % 24
      : 12;

  if (params.language !== 'zh' && params.language !== 'zh-Hant' && params.language !== 'en' && params.language !== 'es') {
    const langFns = OTHER_LANG_INTROS[params.language];
    const fn = langFns?.[params.mode] || OTHER_LANG_INTROS.ja.standard;
    return { text: fn(duration), bcp47Locale };
  }

  const cueNoteZh = params.stageWoodenFishEnabled !== false ? '进入第2、3、4阶段时，将分别以一、二、三声轻柔木鱼提示。' : '';
  const cueNoteEn =
    params.stageWoodenFishEnabled !== false
      ? 'Gentle wooden fish strikes will softly cue stages two, three, and four.'
      : '';
  const cueNoteEs =
    params.stageWoodenFishEnabled !== false
      ? 'Un toque suave de pez de madera indicará las etapas dos, tres y cuatro.'
      : '';

  if (params.mode === 'cantongqi_alchemy') {
    const entry = getCantongqiHourEntry(hour);
    const o = entry.outline;
    if (params.language === 'zh' || params.language === 'zh-Hant') {
      const text = `即将开始 ${duration} 分钟参同契顺时火候打坐，当前时段为 ${entry.timeRange}。本时纲要共四步：第一步，${o.stepsZh[0]}；第二步，${o.stepsZh[1]}；第三步，${o.stepsZh[2]}；第四步，${o.stepsZh[3]}。坐姿要点：${o.postureZh}。呼吸要点：${o.breathDetailZh}。${cueNoteZh}现在请轻闭双眼，安心入静。`;
      return { text, bcp47Locale };
    }
    if (params.language === 'es') {
      const text = `Iniciando ${duration} minutos de meditación Cantongqi para la franja ${entry.timeRange}. Guion de cuatro pasos: primero, ${o.stepsEs[0]}; segundo, ${o.stepsEs[1]}; tercero, ${o.stepsEs[2]}; cuarto, ${o.stepsEs[3]}. ${cueNoteEs} Cierra los ojos suavemente y descansa en calma.`;
      return { text, bcp47Locale };
    }
    const text = `Beginning your ${duration}-minute Cantongqi seasonal meditation for ${entry.timeRange}. Four-step outline: first, ${o.stepsEn[0]}; second, ${o.stepsEn[1]}; third, ${o.stepsEn[2]}; fourth, ${o.stepsEn[3]}. Posture: ${o.postureEn}. Breath: ${o.breathDetailEn}. ${cueNoteEn} Gently close your eyes and settle into stillness.`;
    return { text, bcp47Locale };
  }

  if (modeMeta.stages.length >= 4) {
    const [s1, s2, s3, s4] = modeMeta.stages;
    if (params.language === 'zh' || params.language === 'zh-Hant') {
      const text = `即将开始 ${duration} 分钟${modeMeta.titleZh}。本次静坐分为四个阶段：第一阶段，${s1.shortZh}；第二阶段，${s2.shortZh}；第三阶段，${s3.shortZh}；第四阶段，${s4.shortZh}。${cueNoteZh}现在请端身正坐，轻闭双眼，缓缓呼气入静。`;
      return { text, bcp47Locale };
    }
    if (params.language === 'es') {
      const text = `Iniciando ${duration} minutos de ${modeMeta.titleEs}. Cuatro etapas: primera, ${s1.titleEs}; segunda, ${s2.titleEs}; tercera, ${s3.titleEs}; cuarta, ${s4.titleEs}. ${cueNoteEs} Siéntate cómodo y respira con suavidad.`;
      return { text, bcp47Locale };
    }
    const text = `Beginning ${duration} minutes of ${modeMeta.titleEn}. Four guided stages: first, ${s1.titleEn}; second, ${s2.titleEn}; third, ${s3.titleEn}; fourth, ${s4.titleEn}. ${cueNoteEn} Relax your shoulders, close your eyes gently, and begin.`;
    return { text, bcp47Locale };
  }

  // Standard silent meditation
  if (params.language === 'zh' || params.language === 'zh-Hant') {
    return {
      text: `即将开始 ${duration} 分钟常规静心打坐。请端身正坐，双肩自然下沉，轻闭双眼，放下杂念，把注意力温柔地带回此刻一呼一吸之间。`,
      bcp47Locale,
    };
  }
  if (params.language === 'es') {
    return {
      text: `Comenzando ${duration} minutos de meditación silenciosa clásica. Mantén la espalda relajada, cierra los ojos suavemente y descansa tu atención en cada respiración.`,
      bcp47Locale,
    };
  }
  return {
    text: `Beginning ${duration} minutes of classic silent meditation. Sit upright with relaxed shoulders, close your eyes gently, and let your awareness rest softly on each natural breath.`,
    bcp47Locale,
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
}): { text: string; bcp47Locale: string } | null {
  if (params.mode === 'standard' || !Number.isFinite(params.stageIndex)) return null;
  const idx = Math.floor(params.stageIndex);
  if (idx < 1 || idx > 3) return null;

  const bcp47Locale = LANGUAGE_TO_BCP47[params.language] || 'en-US';
  const stageNum = idx + 1;

  if (
    params.language !== 'zh' &&
    params.language !== 'zh-Hant' &&
    params.language !== 'en' &&
    params.language !== 'es'
  ) {
    const modeCues = OTHER_LANG_STAGE_CUES[params.language]?.[params.mode];
    const cue = modeCues?.[idx - 1];
    return cue ? { text: cue, bcp47Locale } : null;
  }

  if (params.mode === 'cantongqi_alchemy') {
    const hour =
      typeof params.cantongqiHour === 'number' && Number.isFinite(params.cantongqiHour)
        ? ((Math.floor(params.cantongqiHour) % 24) + 24) % 24
        : 12;
    const entry = getCantongqiHourEntry(hour);
    const o = entry.outline;
    if (params.language === 'zh' || params.language === 'zh-Hant') {
      return {
        text: `进入第${stageNum}阶段。${o.stepsZh[idx]}`,
        bcp47Locale,
      };
    }
    if (params.language === 'es') {
      return {
        text: `Etapa ${stageNum}. ${o.stepsEs[idx]}`,
        bcp47Locale,
      };
    }
    return {
      text: `Stage ${stageNum}. ${o.stepsEn[idx]}`,
      bcp47Locale,
    };
  }

  const modeMeta = getMeditationModeMeta(params.mode);
  const stage = modeMeta.stages[idx];
  if (!stage) return null;

  if (params.language === 'zh' || params.language === 'zh-Hant') {
    return {
      text: `进入第${stageNum}阶段，${stage.titleZh}。${stage.guidanceZh}`,
      bcp47Locale,
    };
  }
  if (params.language === 'es') {
    return {
      text: `Etapa ${stageNum}: ${stage.titleEs}. ${stage.guidanceEs}`,
      bcp47Locale,
    };
  }
  return {
    text: `Stage ${stageNum}: ${stage.titleEn}. ${stage.guidanceEn}`,
    bcp47Locale,
  };
}
