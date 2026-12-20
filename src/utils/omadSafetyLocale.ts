import { isChineseLanguage, isSpanishLanguage, isTraditionalChineseLanguage } from './date';

export type OmadLocaleKey =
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

export interface OmadSafetyCopy {
  freeBadge: string;
  omadWindowLabel: string;
  omadEatingBannerTitle: string;
  omadNutritionTip: string;
  presetNoon: string;
  presetAfternoon: string;
  presetEvening: string;
  modalTitle: string;
  contraindicationsTitle: string;
  contraindicationsBody: string;
  redFlagsTitle: string;
  redFlagsBody: string;
  balanceTipTitle: string;
  balanceTipBody: string;
  ackCheckbox: string;
  confirmEnableBtn: string;
  cancelKeepBtn: string;
  inFastGuardTitle: string;
  inFastGuardBody: string;
  logElectrolyteBtn: string;
  electrolyteLoggedToast: string;
  safeExitBtn: string;
  zone20hTitle: string;
  zone24hReachedTitle: string;
  zone24hBody: string;
  extendedSetupWarnTitle: string;
  extendedSetupWarnBody: string;
  lockedBadge: string;
  gateAlertTitle: string;
  formatGateAlertBody: (medHours: number, days: number) => string;
  formatGateProgressChip: (medHours: number, days: number) => string;
}

interface OmadSafetyDictEntry
  extends Omit<OmadSafetyCopy, 'formatGateAlertBody' | 'formatGateProgressChip'> {
  gateAlertBodyTpl: string;
  gateProgressTpl: string;
}

const OMAD_SAFETY_DICT: Record<OmadLocaleKey, OmadSafetyDictEntry> = {
  zh: {
    freeBadge: '免费',
    omadWindowLabel: '选择每日 1 小时进食窗',
    omadEatingBannerTitle: '今日一餐窗口 · 1h',
    omadNutritionTip: '🥚 优质蛋白 · 🥦 蔬果纤维 · 🥑 健康脂肪 · 🫖 细嚼慢咽',
    presetNoon: '午时 12–13',
    presetAfternoon: '申时 15–16',
    presetEvening: '晚间 18–19',
    modalTitle: 'OMAD / 24h 长断食安全须知',
    contraindicationsTitle: '以下人群请勿使用 OMAD 或 ≥20h 断食',
    contraindicationsBody:
      '未满 18 岁、孕期或哺乳期、有进食障碍史、低体重（BMI 偏低）、1 型或 2 型糖尿病、低血压或正在服用处方药物且未经医生指导者，请勿尝试。',
    redFlagsTitle: '出现以下信号请立即停止断食',
    redFlagsBody:
      '若感到头晕、眼前发黑、心悸、出冷汗、严重恶心或意识模糊，请立即补充清水与电解质并进食温和均衡小餐；症状持续请及时就医。',
    balanceTipTitle: '循序渐进与弹性平衡',
    balanceTipBody:
      '建议先从每周 2–3 天 OMAD 搭配 16:8/18:6 开始，切勿盲目追求更长时长。本应用仅作生活节律记录，不构成医疗建议或诊断。',
    ackCheckbox: '我已阅读上述风险与禁忌提示，确认自身适合并会在不适时立即停止',
    confirmEnableBtn: '确认并启用 OMAD (23:1)',
    cancelKeepBtn: '暂不切换',
    inFastGuardTitle: '💧 18–24h 电解质与安全自查',
    inFastGuardBody:
      '长断食期肾脏排钠加快，请适当补充清水与无糖电解质；若头晕、心悸或出冷汗请立即温和结束。',
    logElectrolyteBtn: '+ 电解质水 250ml',
    electrolyteLoggedToast: '已记录 250ml 电解质水',
    safeExitBtn: '不适立即结束',
    zone20hTitle: '20–24h 深度焕新与电解质护航',
    zone24hReachedTitle: '24h 全日重启达成 · 建议温和复食',
    zone24hBody: '优先温水/清汤 → 优质蛋白与蔬菜 → 避开高糖暴食，倾听身体永远第一。',
    extendedSetupWarnTitle: '⚠️ 长断食安全提醒（≥20h / OMAD / 24h）',
    extendedSetupWarnBody:
      '未满18岁、孕期/哺乳期、进食障碍史、低体重、糖尿病或服药人群请勿尝试。期间请补充电解质，若头晕、心悸或不适请立即停止。本工具仅供参考，不构成医疗建议。',
    lockedBadge: '🔒 进阶解锁',
    gateAlertTitle: '🛡️ 进阶修行门槛 · 保护新手安全',
    gateAlertBodyTpl:
      '为避免新手盲目尝试长断食，OMAD（23:1）与 24h 协议需免费达成以下任一门槛解锁：\n• 静坐/站桩累计满 100 小时（当前 {0}h）\n• 或完成 30 天过午不食 + 30 小时打坐（当前 {1}/30 天 · {0}/30h）',
    gateProgressTpl: '🔒 达标免费解锁：🧘 {0}/100h · 或 {1}/30天+{0}/30h',
  },
  'zh-Hant': {
    freeBadge: '免費',
    omadWindowLabel: '選擇每日 1 小時進食窗',
    omadEatingBannerTitle: '今日一餐窗口 · 1h',
    omadNutritionTip: '🥚 優質蛋白 · 🥦 蔬果纖維 · 🥑 健康脂肪 · 🫖 細嚼慢嚥',
    presetNoon: '午時 12–13',
    presetAfternoon: '申時 15–16',
    presetEvening: '晚間 18–19',
    modalTitle: 'OMAD / 24h 長斷食安全須知',
    contraindicationsTitle: '以下族群請勿使用 OMAD 或 ≥20h 斷食',
    contraindicationsBody:
      '未滿 18 歲、孕期或哺乳期、有進食障礙史、低體重（BMI 偏低）、1 型或 2 型糖尿病、低血壓或正在服用處方藥物且未經醫師指導者，請勿嘗試。',
    redFlagsTitle: '出現以下訊號請立即停止斷食',
    redFlagsBody:
      '若感到頭暈、眼前發黑、心悸、冒冷汗、嚴重噁心或意識模糊，請立即補充清水與電解質並進食溫和均衡小餐；症狀持續請及時就醫。',
    balanceTipTitle: '循序漸進與彈性平衡',
    balanceTipBody:
      '建議先從每週 2–3 天 OMAD 搭配 16:8/18:6 開始，切勿盲目追求更長時長。本應用僅作生活節律記錄，不構成醫療建議或診斷。',
    ackCheckbox: '我已閱讀上述風險與禁忌提示，確認自身適合並會在不適時立即停止',
    confirmEnableBtn: '確認並啟用 OMAD (23:1)',
    cancelKeepBtn: '暫不切換',
    inFastGuardTitle: '💧 18–24h 電解質與安全自查',
    inFastGuardBody:
      '長斷食期腎臟排鈉加快，請適當補充清水與無糖電解質；若頭暈、心悸或冒冷汗請立即溫和結束。',
    logElectrolyteBtn: '+ 電解質を補給 250ml',
    electrolyteLoggedToast: '已記錄 250ml 電解質水',
    safeExitBtn: '不適立即結束',
    zone20hTitle: '20–24h 深度煥新與電解質護航',
    zone24hReachedTitle: '24h 全日重啟達成 · 建議溫和復食',
    zone24hBody: '優先溫水/清湯 → 優質蛋白與蔬菜 → 避開高糖暴食，傾聽身體永遠第一。',
    extendedSetupWarnTitle: '⚠️ 長斷食安全提醒（≥20h / OMAD / 24h）',
    extendedSetupWarnBody:
      '未滿18歲、孕期/哺乳期、進食障礙史、低體重、糖尿病或服藥族群請勿嘗試。期間請補充電解質，若頭暈、心悸或不適請立即停止。本工具僅供參考，不構成醫療建議。',
    lockedBadge: '🔒 進階解鎖',
    gateAlertTitle: '🛡️ 進階修行門檻 · 保護新手安全',
    gateAlertBodyTpl:
      '為避免新手盲目嘗試長斷食，OMAD（23:1）與 24h 協議需免費達成以下任一門檻解鎖：\n• 靜坐/站樁累計滿 100 小時（當前 {0}h）\n• 或完成 30 天過午不食 + 30 小時打坐（當前 {1}/30 天 · {0}/30h）',
    gateProgressTpl: '🔒 達標免費解鎖：🧘 {0}/100h · 或 {1}/30天+{0}/30h',
  },
  en: {
    freeBadge: 'Free',
    omadWindowLabel: 'Choose your 1-hour daily meal window',
    omadEatingBannerTitle: 'OMAD 1h Meal Window',
    omadNutritionTip: '🥚 Quality Protein · 🥦 Fiber & Greens · 🥑 Healthy Fats · 🫖 Chew Slowly',
    presetNoon: 'Noon 12–1 PM',
    presetAfternoon: '3–4 PM',
    presetEvening: 'Dinner 6–7 PM',
    modalTitle: 'OMAD & 24h Fasting Safety Guide',
    contraindicationsTitle: 'Not Recommended For',
    contraindicationsBody:
      'Do not use OMAD or 20h+ fasting if you are under 18, pregnant or breastfeeding, have a history of eating disorders, are underweight, have Type 1/2 diabetes, low blood pressure, or take prescription medication without doctor supervision.',
    redFlagsTitle: 'Stop Immediately If You Feel',
    redFlagsBody:
      'Dizziness, faintness, heart palpitations, cold sweats, severe nausea, or confusion — hydrate with water and electrolytes, eat a gentle balanced snack, and seek medical care if symptoms persist.',
    balanceTipTitle: 'Sustainable Rhythm & Medical Notice',
    balanceTipBody:
      'Consider mixing 2–3 OMAD days per week with 16:8 or 18:6 rather than forcing longer fasts. NoonFast is an informational rhythm tracker only and does not provide medical advice.',
    ackCheckbox: 'I understand these risks and contraindications, and will stop immediately if I feel unwell.',
    confirmEnableBtn: 'Confirm & Enable OMAD (23:1)',
    cancelKeepBtn: 'Keep Current Tier',
    inFastGuardTitle: '💧 18–24h Electrolyte & Body Check',
    inFastGuardBody:
      'Sodium loss speeds up during extended fasts. Sip water and unsweetened electrolytes; end gently if dizzy, faint, or unwell.',
    logElectrolyteBtn: '+ Electrolytes 250ml',
    electrolyteLoggedToast: 'Logged 250ml electrolytes',
    safeExitBtn: 'Stop Safely',
    zone20hTitle: '20–24h Deep Zone & Electrolyte Care',
    zone24hReachedTitle: '24h Reset Reached · Gentle Refeed Time',
    zone24hBody: 'Warm water/broth first → protein & veggies → avoid heavy sugar spikes. Listening to your body always comes first.',
    extendedSetupWarnTitle: '⚠️ Extended Fast Safety Notice (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      'Not suitable if under 18, pregnant/nursing, underweight, with eating-disorder history, diabetes, or unsupervised meds. Hydrate with electrolytes and stop immediately if dizzy or unwell. Informational only, not medical advice.',
    lockedBadge: '🔒 Mastery Lock',
    gateAlertTitle: '🛡️ Advanced Practice Gate',
    gateAlertBodyTpl:
      'To protect beginners from jumping into extended fasts, OMAD (23:1) & 24h unlock free once you reach either:\n• 100h total meditation (currently {0}h)\n• OR 30 fasting days + 30h meditation ({1}/30d · {0}/30h)',
    gateProgressTpl: '🔒 Unlock free: 🧘 {0}/100h · or {1}/30d + {0}/30h',
  },
  es: {
    freeBadge: 'Gratis',
    omadWindowLabel: 'Elige tu ventana diaria de 1 hora',
    omadEatingBannerTitle: 'Ventana OMAD de 1h',
    omadNutritionTip: '🥚 Proteína · 🥦 Fibra y Verdura · 🥑 Grasas Sanas · 🫖 Mastica Lento',
    presetNoon: '12–13h',
    presetAfternoon: '15–16h',
    presetEvening: 'Cena 18–19h',
    modalTitle: 'Guía de Seguridad OMAD y 24h',
    contraindicationsTitle: 'No Recomendado Para',
    contraindicationsBody:
      'Evita OMAD o ayunos de 20h+ si eres menor de 18 años, estás embarazada o lactando, tienes historial de trastornos alimentarios, bajo peso, diabetes tipo 1/2, hipotensión o medicación sin control médico.',
    redFlagsTitle: 'Detente de Inmediato Si Sientes',
    redFlagsBody:
      'Mareo, desmayo, palpitaciones, sudor frío, náuseas intensas o confusión: hidrátate con agua y electrolitos, come algo suave y busca atención médica si persiste.',
    balanceTipTitle: 'Ritmo Sostenible y Aviso Médico',
    balanceTipBody:
      'Prueba alternar 2–3 días OMAD por semana con 16:8 o 18:6 sin forzar tiempos extremos. NoonFast es solo un registro informativo, no consejo médico.',
    ackCheckbox: 'He leído los riesgos y contraindicaciones, y detendré el ayuno si me siento mal.',
    confirmEnableBtn: 'Confirmar y Activar OMAD (23:1)',
    cancelKeepBtn: 'Mantener Actual',
    inFastGuardTitle: '💧 Electrolitos y Control (18–24h)',
    inFastGuardBody:
      'En ayunos largos aumenta la pérdida de sodio. Toma agua y electrolitos sin azúcar; termina con calma ante mareos o palpitaciones.',
    logElectrolyteBtn: '+ Electrolitos 250ml',
    electrolyteLoggedToast: 'Registrados 250ml de electrolitos',
    safeExitBtn: 'Detener Ahora',
    zone20hTitle: 'Zona 20–24h y Cuidado con Electrolitos',
    zone24hReachedTitle: '24h Completadas · Realimentación Suave',
    zone24hBody: 'Primero caldo tibio → proteína y verdura → evita picos de azúcar. Escuchar tu cuerpo va primero.',
    extendedSetupWarnTitle: '⚠️ Aviso de Seguridad (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      'No apto para menores de 18, embarazo/lactancia, trastornos alimentarios, bajo peso, diabetes o medicación sin supervisión. Toma electrolitos y detente si sientes mareo. Solo informativo.',
    lockedBadge: '🔒 Nivel Avanzado',
    gateAlertTitle: '🛡️ Umbral de Práctica Avanzada',
    gateAlertBodyTpl:
      'Para proteger a principiantes, OMAD (23:1) y 24h se desbloquean gratis al lograr:\n• 100h de meditación (actual: {0}h)\n• O 30 días de ayuno + 30h de meditación ({1}/30d · {0}/30h)',
    gateProgressTpl: '🔒 Desbloqueo gratis: 🧘 {0}/100h · o {1}/30d + {0}/30h',
  },
  ja: {
    freeBadge: '無料です',
    omadWindowLabel: '毎日の1時間食事ウィンドウを選択',
    omadEatingBannerTitle: '本日の1食ウィンドウ・1h',
    omadNutritionTip: '🥚 たんぱく質・🥦 食物繊維・🥑 良質な脂質・🫖 よく噛む',
    presetNoon: 'お昼 12–13時',
    presetAfternoon: '午後 15–16時の1食',
    presetEvening: '夜の 18–19時',
    modalTitle: 'OMAD・24時間断食の安全ガイド',
    contraindicationsTitle: '以下の方はOMADや20時間以上の断食をお控えください',
    contraindicationsBody:
      '18歳未満、妊娠中・授乳中、摂食障害の既往歴、低体重、1型/2型糖尿病、低血圧、または医師の指導なく処方薬を服用中の方は使用しないでください。',
    redFlagsTitle: '次の症状が出たら直ちに中止してください',
    redFlagsBody:
      'めまい、立ちくらみ、動悸、冷や汗、強い吐き気、意識のぼんやりを感じた場合は、すぐに水と電解質を補給し、消化に優しい軽食をとってください。続く場合は受診してください。',
    balanceTipTitle: '無理のないペースと医療上の注意',
    balanceTipBody:
      'まずは週2〜3日のOMADと16:8/18:6の組み合わせがおすすめです。本アプリは生活リズムの記録ツールであり、医療助言ではありません。',
    ackCheckbox: '上記のリスクと注意点を確認し、体調不良時は直ちに中止することに同意します。',
    confirmEnableBtn: '確認してOMAD (23:1) を有効化',
    cancelKeepBtn: '今は変更しない',
    inFastGuardTitle: '💧 18〜24時間の電解質・体調チェック',
    inFastGuardBody:
      '長時間の断食中はナトリウムが失われやすくなります。水と無糖の電解質を補給し、めまいや動悸があればすぐに終了してください。',
    logElectrolyteBtn: '+ 電解質を補給 250ml',
    electrolyteLoggedToast: '電解質水 250ml を記録しました',
    safeExitBtn: '今すぐ安全に終了',
    zone20hTitle: '20〜24時間・電解質ケア区間',
    zone24hReachedTitle: '24時間達成・穏やかに復食しましょう',
    zone24hBody: '温かいスープ → たんぱく質と野菜 → 急な糖質摂取を避け、体調を最優先にしてください。',
    extendedSetupWarnTitle: '⚠️ 長時間断食の安全確認（20h以上・OMAD・24h）',
    extendedSetupWarnBody:
      '18歳未満、妊娠・授乳中、摂食障害歴、低体重、糖尿病、服薬中の方はお控えください。電解質を補い、不調時はすぐ中止してください。医療助言ではありません。',
    lockedBadge: '🔒 熟練者ロック',
    gateAlertTitle: '🛡️ 初心者保護のための解放条件',
    gateAlertBodyTpl:
      '初心者の無理な長時間断食を防ぐため、OMAD（23:1）と24hは次のいずれかで無料解放されます：\n• 瞑想累計100時間（現在 {0}h）\n• または断食30日＋瞑想30時間（{1}/30日・{0}/30h）',
    gateProgressTpl: '🔒 無料で解放：🧘 {0}/100h・または {1}/30日+{0}/30h',
  },
  ko: {
    freeBadge: '무료',
    omadWindowLabel: '매일 1시간 식사 시간대를 선택하세요',
    omadEatingBannerTitle: '오늘의 한 끼 창 · 1시간',
    omadNutritionTip: '🥚 양질의 단백질 · 🥦 채소와 식이섬유 · 🥑 건강한 지방 · 🫖 천천히 씹기',
    presetNoon: '점심 12–13시',
    presetAfternoon: '오후 15–16시',
    presetEvening: '저녁 18–19시',
    modalTitle: 'OMAD 및 24시간 단식 안전 안내',
    contraindicationsTitle: '다음에 해당하면 20시간 이상 단식을 피하세요',
    contraindicationsBody:
      '만 18세 미만, 임신·수유 중, 섭식장애 병력, 저체중, 제1/2형 당뇨병, 저혈압이 있거나 의사 상담 없이 처방약을 복용 중인 분은 권장하지 않습니다.',
    redFlagsTitle: '아래 증상이 나타나면 즉시 중단하세요',
    redFlagsBody:
      '어지럼, 실신감, 두근거림, 식은땀, 심한 메스꺼움, 혼란감이 있으면 즉시 물과 전해질을 보충하고 부드러운 간식을 드세요. 증상이 지속되면 진료를 받으세요.',
    balanceTipTitle: '지속 가능한 리듬 및 비의료 안내',
    balanceTipBody:
      '무작정 길게 늘리기보다 주 2~3일 OMAD와 16:8/18:6을 섞어 시작해 보세요. 본 앱은 일상 리듬 기록 도구이며 의학적 조언이 아닙니다.',
    ackCheckbox: '위험 요소와 금기 사항을 확인했으며, 몸이 불편하면 즉시 중단하겠습니다.',
    confirmEnableBtn: '확인 후 OMAD (23:1) 활성화',
    cancelKeepBtn: '현재 단계 유지',
    inFastGuardTitle: '💧 18–24시간 전해질 및 컨디션 점검',
    inFastGuardBody:
      '긴 단식 중에는 나트륨 배출이 빨라집니다. 물과 무가당 전해질을 보충하고 어지럼이나 두근거림이 있으면 즉시 종료하세요.',
    logElectrolyteBtn: '+ 전해질수 250ml',
    electrolyteLoggedToast: '전해질수 250ml 기록 완료',
    safeExitBtn: '안전하게 중단',
    zone20hTitle: '20–24시간 심화 구간 및 전해질 관리',
    zone24hReachedTitle: '24시간 달성 · 부드럽게 보식하세요',
    zone24hBody: '따뜻한 국물 → 단백질과 채소 → 고당분 폭식은 피하고 언제나 몸의 신호를 최우선으로 하세요.',
    extendedSetupWarnTitle: '⚠️ 장시간 단식 안전 알림 (20h 이상 / OMAD / 24h)',
    extendedSetupWarnBody:
      '18세 미만, 임신·수유, 섭식장애 병력, 저체중, 당뇨, 약물 복용자는 피해 주세요. 전해질을 보충하고 어지럼 시 즉시 중단하세요. 의료 조언이 아닙니다.',
    lockedBadge: '🔒 숙련자 잠금',
    gateAlertTitle: '🛡️ 초보자 보호 해금 기준',
    gateAlertBodyTpl:
      '초보자의 무리한 장시간 단식을 막기 위해 OMAD(23:1)와 24h는 아래 조건 중 하나를 달성하면 무료 해금됩니다:\n• 명상 누적 100시간(현재 {0}h)\n• 또는 단식 30일 + 명상 30시간({1}/30일 · {0}/30h)',
    gateProgressTpl: '🔒 무료 해금: 🧘 {0}/100h · 또는 {1}/30일+{0}/30h',
  },
  fr: {
    freeBadge: 'Gratuit',
    omadWindowLabel: 'Choisissez votre fenêtre repas d’1 heure',
    omadEatingBannerTitle: 'Fenêtre OMAD · 1h',
    omadNutritionTip: '🥚 Protéines · 🥦 Fibres & Légumes · 🥑 Bons Lipides · 🫖 Mâchez Lentement',
    presetNoon: 'Midi 12–13h',
    presetAfternoon: '15–16h',
    presetEvening: 'Soir 18–19h',
    modalTitle: 'Guide de Sécurité OMAD & 24h',
    contraindicationsTitle: 'Déconseillé Aux Personnes Suivantes',
    contraindicationsBody:
      'Ne pratiquez pas l’OMAD ni le jeûne de 20h+ si vous avez moins de 18 ans, êtes enceinte ou allaitez, avez des antécédents de troubles alimentaires, un faible poids, un diabète, une hypotension ou un traitement sans avis médical.',
    redFlagsTitle: 'Arrêtez Immédiatement En Cas De',
    redFlagsBody:
      'Vertiges, malaise, palpitations, sueurs froides, nausées intenses ou confusion : hydratez-vous avec eau et électrolytes, mangez une collation douce et consultez si nécessaire.',
    balanceTipTitle: 'Rythme Durable & Avis Médical',
    balanceTipBody:
      'Commencez par 2 à 3 jours OMAD par semaine combinés au 16:8/18:6. NoonFast est un outil de suivi informatif et ne remplace pas un avis médical.',
    ackCheckbox: 'Je comprends ces risques et j’arrêterai immédiatement en cas de malaise.',
    confirmEnableBtn: 'Confirmer & Activer OMAD (23:1)',
    cancelKeepBtn: 'Garder mon rythme',
    inFastGuardTitle: '💧 Électrolytes & Sécurité (18–24h)',
    inFastGuardBody:
      'La perte de sodium augmente lors des longs jeûnes. Buvez eau et électrolytes sans sucre ; arrêtez doucement en cas de vertige.',
    logElectrolyteBtn: '+ Électrolytes 250ml',
    electrolyteLoggedToast: '250ml d’électrolytes ajoutés',
    safeExitBtn: 'Arrêter en douceur',
    zone20hTitle: 'Zone 20–24h & Soin Électrolytes',
    zone24hReachedTitle: '24h Atteintes · Reprise Douce Conseillée',
    zone24hBody: 'Bouillon chaud d’abord → protéines et légumes → évitez les pics sucrés. Écouter votre corps passe avant tout.',
    extendedSetupWarnTitle: '⚠️ Sécurité Jeûne Long (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      'Déconseillé aux moins de 18 ans, grossesse/allaitement, troubles alimentaires, faible poids, diabète ou médicaments sans suivi. Prenez des électrolytes et arrêtez en cas de malaise. Informatif uniquement.',
    lockedBadge: '🔒 Avancé',
    gateAlertTitle: '🛡️ Seuil de Pratique Avancée',
    gateAlertBodyTpl:
      'Pour protéger les débutants, OMAD (23:1) et 24h se débloquent gratuitement dès :\n• 100h de méditation (actuel : {0}h)\n• OU 30j de jeûne + 30h de méditation ({1}/30j · {0}/30h)',
    gateProgressTpl: '🔒 Déblocage gratuit : 🧘 {0}/100h · ou {1}/30j + {0}/30h',
  },
  de: {
    freeBadge: 'Gratis',
    omadWindowLabel: 'Wähle dein tägliches 1-Stunden-Essfenster',
    omadEatingBannerTitle: 'OMAD 1h-Essfenster',
    omadNutritionTip: '🥚 Protein · 🥦 Ballaststoffe · 🥑 Gesunde Fette · 🫖 Langsam Kauen',
    presetNoon: 'Mittag 12–13h',
    presetAfternoon: '15–16h',
    presetEvening: 'Abend 18–19h',
    modalTitle: 'Sicherheitshinweise für OMAD & 24h',
    contraindicationsTitle: 'Nicht Empfohlen Für',
    contraindicationsBody:
      'Nicht geeignet für Personen unter 18 Jahren, Schwangere/Stillende, bei Essstörungen in der Vorgeschichte, Untergewicht, Diabetes Typ 1/2, niedrigem Blutdruck oder Medikamenten ohne ärztliche Rücksprache.',
    redFlagsTitle: 'Sofort Abbrechen Bei',
    redFlagsBody:
      'Schwindel, Schwächegefühl, Herzklopfen, kalter Schweiß, starker Übelkeit oder Verwirrtheit: Wasser & Elektrolyte trinken, etwas Leichtes essen und bei anhaltenden Beschwerden ärztliche Hilfe suchen.',
    balanceTipTitle: 'Nachhaltiger Rhythmus & Hinweis',
    balanceTipBody:
      'Kombiniere besser 2–3 OMAD-Tage pro Woche mit 16:8 oder 18:6. NoonFast dient nur der Selbstbeobachtung und ersetzt keinen ärztlichen Rat.',
    ackCheckbox: 'Ich habe die Risiken verstanden und beende das Fasten sofort bei Unwohlsein.',
    confirmEnableBtn: 'Bestätigen & OMAD (23:1) aktivieren',
    cancelKeepBtn: 'Aktuellen Plan behalten',
    inFastGuardTitle: '💧 18–24h Elektrolyte & Körpercheck',
    inFastGuardBody:
      'Bei längerem Fasten steigt der Natriumverlust. Trinke Wasser und zuckerfreie Elektrolyte; beende sanft bei Schwindel oder Unwohlsein.',
    logElectrolyteBtn: '+ Elektrolyte 250ml',
    electrolyteLoggedToast: '250ml Elektrolyte erfasst',
    safeExitBtn: 'Sicher beenden',
    zone20hTitle: '20–24h Zone & Elektrolyt-Pflege',
    zone24hReachedTitle: '24h Erreicht · Sanftes Fastenbrechen',
    zone24hBody: 'Erst warme Brühe → Protein & Gemüse → starke Zuckerspitzen meiden. Dein Körpergefühl hat immer Vorrang.',
    extendedSetupWarnTitle: '⚠️ Sicherheitshinweis (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      'Nicht für U18, Schwangerschaft/Stillzeit, Essstörungen, Untergewicht, Diabetes oder unbegleitete Medikation. Elektrolyte ergänzen und bei Schwindel sofort abbrechen. Kein medizinischer Rat.',
    lockedBadge: '🔒 Fortgeschritten',
    gateAlertTitle: '🛡️ Sicherheitsschwelle für Anfänger',
    gateAlertBodyTpl:
      'Zum Schutz von Einsteigern werden OMAD (23:1) & 24h kostenlos freigeschaltet ab:\n• 100 Std. Meditation (aktuell {0}h)\n• ODER 30 Fastentagen + 30 Std. Meditation ({1}/30T · {0}/30h)',
    gateProgressTpl: '🔒 Gratis frei ab: 🧘 {0}/100h · oder {1}/30T + {0}/30h',
  },
  pt: {
    freeBadge: 'Grátis',
    omadWindowLabel: 'Escolha sua janela diária de 1 hora',
    omadEatingBannerTitle: 'Janela OMAD de 1h',
    omadNutritionTip: '🥚 Proteína · 🥦 Fibras e Verdes · 🥑 Gorduras Boas · 🫖 Mastigue Devagar',
    presetNoon: '12–13h',
    presetAfternoon: '15–16h',
    presetEvening: 'Jantar 18–19h',
    modalTitle: 'Guia de Segurança OMAD e 24h',
    contraindicationsTitle: 'Não Recomendado Para',
    contraindicationsBody:
      'Evite OMAD ou jejum de 20h+ se tiver menos de 18 anos, estiver grávida ou amamentando, tiver histórico de transtorno alimentar, baixo peso, diabetes tipo 1/2, pressão baixa ou uso de medicamentos sem orientação médica.',
    redFlagsTitle: 'Pare Imediatamente Se Sentir',
    redFlagsBody:
      'Tontura, desmaio, palpitações, suor frio, náusea forte ou confusão: hidrate-se com água e eletrólitos, faça um lanche leve e procure atendimento se persistir.',
    balanceTipTitle: 'Ritmo Sustentável e Aviso Médico',
    balanceTipBody:
      'Experimente alternar 2–3 dias de OMAD por semana com 16:8 ou 18:6. O NoonFast é apenas informativo e não substitui orientação médica.',
    ackCheckbox: 'Li os riscos e contraindicações e encerrarei imediatamente se me sentir mal.',
    confirmEnableBtn: 'Confirmar e Ativar OMAD (23:1)',
    cancelKeepBtn: 'Manter Atual',
    inFastGuardTitle: '💧 Eletrólitos e Controle (18–24h)',
    inFastGuardBody:
      'Em jejuns longos há maior perda de sódio. Beba água e eletrólitos sem açúcar; pare com calma se houver tontura.',
    logElectrolyteBtn: '+ Eletrólitos 250ml',
    electrolyteLoggedToast: '250ml de eletrólitos registrados',
    safeExitBtn: 'Parar com segurança',
    zone20hTitle: 'Zona 20–24h e Cuidado com Eletrólitos',
    zone24hReachedTitle: '24h Alcançadas · Realimentação Suave',
    zone24hBody: 'Comece com caldo morno → proteína e vegetais → evite picos de açúcar. Ouvir seu corpo vem primeiro.',
    extendedSetupWarnTitle: '⚠️ Aviso de Segurança (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      'Não indicado para menores de 18, gravidez/amamentação, transtornos alimentares, baixo peso, diabetes ou medicação sem médico. Repor eletrólitos e parar se passar mal.',
    lockedBadge: '🔒 Avançado',
    gateAlertTitle: '🛡️ Trava de Proteção a Iniciantes',
    gateAlertBodyTpl:
      'Para proteger iniciantes, OMAD (23:1) e 24h são liberados grátis ao atingir:\n• 100h de meditação (atual: {0}h)\n• OU 30 dias de jejum + 30h de meditação ({1}/30d · {0}/30h)',
    gateProgressTpl: '🔒 Liberação grátis: 🧘 {0}/100h · ou {1}/30d + {0}/30h',
  },
  it: {
    freeBadge: 'Gratis',
    omadWindowLabel: 'Scegli la finestra pasto giornaliera di 1 ora',
    omadEatingBannerTitle: 'Finestra OMAD · 1h',
    omadNutritionTip: '🥚 Proteine · 🥦 Fibre e Verdure · 🥑 Grassi Sani · 🫖 Mastica Lentamente',
    presetNoon: '12–13',
    presetAfternoon: '15–16',
    presetEvening: 'Cena 18–19',
    modalTitle: 'Guida Sicurezza OMAD e 24h',
    contraindicationsTitle: 'Non Consigliato A',
    contraindicationsBody:
      'Evita OMAD o digiuni di 20h+ se hai meno di 18 anni, sei in gravidanza o allattamento, hai una storia di disturbi alimentari, sottopeso, diabete, pressione bassa o assumi farmaci senza controllo medico.',
    redFlagsTitle: 'Interrompi Subito Se Avverti',
    redFlagsBody:
      'Capogiri, svenimento, palpitazioni, sudorazione fredda, forte nausea o confusione: bevi acqua ed elettroliti, fai uno spuntino leggero e consulta un medico se i sintomi persistono.',
    balanceTipTitle: 'Ritmo Sostenibile e Nota Medica',
    balanceTipBody:
      'Alterna 2–3 giorni OMAD a settimana con 16:8 o 18:6. NoonFast è uno strumento di tracciamento informativo e non costituisce parere medico.',
    ackCheckbox: 'Ho letto i rischi e le controindicazioni e interromperò subito in caso di malessere.',
    confirmEnableBtn: 'Conferma e Attiva OMAD (23:1)',
    cancelKeepBtn: 'Mantieni Piano Attuale',
    inFastGuardTitle: '💧 Elettroliti e Controllo (18–24h)',
    inFastGuardBody:
      'Nei digiuni lunghi aumenta la perdita di sodio. Bevi acqua ed elettroliti senza zucchero; interrompi con calma se avverti capogiri.',
    logElectrolyteBtn: '+ Elettroliti 250ml',
    electrolyteLoggedToast: 'Registrati 250ml di elettroliti',
    safeExitBtn: 'Ferma in sicurezza',
    zone20hTitle: 'Zona 20–24h e Cura Elettroliti',
    zone24hReachedTitle: '24h Raggiunte · Ripresa Dolce',
    zone24hBody: 'Prima brodo caldo → proteine e verdure → evita picchi di zucchero. Ascoltare il corpo viene prima.',
    extendedSetupWarnTitle: '⚠️ Avviso Sicurezza (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      'Sconsigliato sotto i 18 anni, gravidanza/allattamento, disturbi alimentari, sottopeso, diabete o farmaci senza medico. Integra elettroliti e fermati se ti senti male.',
    lockedBadge: '🔒 Avanzato',
    gateAlertTitle: '🛡️ Soglia per Praticanti Esperti',
    gateAlertBodyTpl:
      'Per tutelare i principianti, OMAD (23:1) e 24h si sbloccano gratis con:\n• 100h di meditazione (attuali {0}h)\n• OPPURE 30 giorni di digiuno + 30h di meditazione ({1}/30g · {0}/30h)',
    gateProgressTpl: '🔒 Sblocco gratis: 🧘 {0}/100h · o {1}/30g + {0}/30h',
  },
  ru: {
    freeBadge: 'Бесплатно',
    omadWindowLabel: 'Выберите ежедневное 1-часовое окно еды',
    omadEatingBannerTitle: 'Окно OMAD · 1 ч',
    omadNutritionTip: '🥚 Белок · 🥦 Клетчатка · 🥑 Полезные жиры · 🫖 Неспешно',
    presetNoon: '12–13 ч',
    presetAfternoon: '15–16 ч',
    presetEvening: 'Ужин 18–19 ч',
    modalTitle: 'Памятка безопасности OMAD и 24 ч',
    contraindicationsTitle: 'Не рекомендуется следующим группам',
    contraindicationsBody:
      'Не используйте OMAD или пост 20ч+, если вам нет 18 лет, вы беременны или кормите грудью, имели расстройства пищевого поведения, низкий вес, диабет 1/2 типа, низкое давление или принимаете лекарства без врача.',
    redFlagsTitle: 'Немедленно остановитесь при симптомах',
    redFlagsBody:
      'Головокружение, обморочное состояние, сердцебиение, холодный пот, сильная тошнота или спутанность сознания — выпейте воды с электролитами, легко перекусите и обратитесь к врачу при сохранении симптомов.',
    balanceTipTitle: 'Умеренность и медицинское уведомление',
    balanceTipBody:
      'Лучше сочетать 2–3 дня OMAD в неделю с 16:8 или 18:6. Приложение ведёт только информационный дневник и не заменяет врача.',
    ackCheckbox: 'Я ознакомился с рисками и противопоказаниями и сразу остановлюсь при ухудшении самочувствия.',
    confirmEnableBtn: 'Подтвердить и включить OMAD (23:1)',
    cancelKeepBtn: 'Оставить текущий режим',
    inFastGuardTitle: '💧 Электролиты и самочувствие (18–24 ч)',
    inFastGuardBody:
      'При длительном посте ускоряется потеря натрия. Пейте воду и электролиты без сахара; при головокружении мягко завершите.',
    logElectrolyteBtn: '+ Электролиты 250 мл',
    electrolyteLoggedToast: 'Записано 250 мл электролитов',
    safeExitBtn: 'Безопасно завершить',
    zone20hTitle: 'Зона 20–24 ч и поддержка электролитами',
    zone24hReachedTitle: '24 ч достигнуто · Мягкий выход',
    zone24hBody: 'Сначала тёплый бульон → белок и овощи → без избытка сахара. Слушать тело важнее всего.',
    extendedSetupWarnTitle: '⚠️ Предупреждение о безопасности (≥20 ч / OMAD / 24 ч)',
    extendedSetupWarnBody:
      'Не подходит до 18 лет, при беременности/кормлении, РПП, дефиците веса, диабете и приёме лекарств без врача. Пейте электролиты и остановитесь при недомогании.',
    lockedBadge: '🔒 Для опытных',
    gateAlertTitle: '🛡️ Порог защиты новичков',
    gateAlertBodyTpl:
      'Для безопасности новичков OMAD (23:1) и 24 ч открываются бесплатно при достижении:\n• 100 ч медитации (сейчас {0} ч)\n• ИЛИ 30 дн. поста + 30 ч медитации ({1}/30 дн. · {0}/30 ч)',
    gateProgressTpl: '🔒 Бесплатный доступ: 🧘 {0}/100 ч · или {1}/30 дн. + {0}/30 ч',
  },
  ar: {
    freeBadge: 'مجاني',
    omadWindowLabel: 'اختر نافذة الوجبة اليومية (ساعة واحدة)',
    omadEatingBannerTitle: 'نافذة وجبة اليوم · ساعة',
    omadNutritionTip: '🥚 بروتين · 🥦 ألياف وخضار · 🥑 دهون صحية · 🫖 مضغ هادئ',
    presetNoon: 'الظهر 12–1 م',
    presetAfternoon: '3–4 م',
    presetEvening: 'العشاء 6–7 م',
    modalTitle: 'إرشادات السلامة لـ OMAD و24 ساعة',
    contraindicationsTitle: 'لا يُنصح به للفئات التالية',
    contraindicationsBody:
      'تجنّب OMAD أو الصيام لمدة 20 ساعة+ إذا كنت دون 18 عاماً، أو حاملاً أو مرضعاً، أو لديك تاريخ اضطرابات أكل، أو نقص وزن، أو سكري، أو هبوط ضغط، أو أدوية دون إشراف طبي.',
    redFlagsTitle: 'توقف فوراً إذا شعرت بـ',
    redFlagsBody:
      'دوخة، إغماء، خفقان، تعرّق بارد، غثيان شديد أو تشوّش: اشرب ماءً وأملاحاً معدنية وتناول وجبة خفيفة متوازنة، وراجع الطبيب إذا استمرت الأعراض.',
    balanceTipTitle: 'تدرّج متوازن وتنبيه طبي',
    balanceTipBody:
      'يُفضّل الجمع بين 2–3 أيام OMAD أسبوعياً مع 16:8 أو 18:6. التطبيق أداة تتبّع معلوماتية فقط ولا يقدّم نصيحة طبية.',
    ackCheckbox: 'فهمت المخاطر والموانع وأتعهد بالتوقف فوراً إذا شعرت بأي تعب.',
    confirmEnableBtn: 'تأكيد وتفعيل OMAD (23:1)',
    cancelKeepBtn: 'الإبقاء على الحالي',
    inFastGuardTitle: '💧 فحص الأملاح والسلامة (18–24 ساعة)',
    inFastGuardBody:
      'يزداد فقدان الصوديوم في الصيام الطويل. اشرب ماءً وأملاحاً دون سكر؛ أنهِ الصيام بلطف عند الدوخة أو الخفقان.',
    logElectrolyteBtn: '+ ماء بأملاح 250مل',
    electrolyteLoggedToast: 'تم تسجيل 250مل ماء بأملاح',
    safeExitBtn: 'إيقاف آمن الآن',
    zone20hTitle: 'نطاق 20–24 ساعة ورعاية الأملاح',
    zone24hReachedTitle: 'اكتمال 24 ساعة · وقت العودة اللطيفة للأكل',
    zone24hBody: 'ابدأ بمرق دافئ ← بروتين وخضار ← تجنّب السكريات الثقيلة. الاستماع لجسدك أولاً دائماً.',
    extendedSetupWarnTitle: '⚠️ تنبيه سلامة الصيام الطويل (≥20 س / OMAD / 24 س)',
    extendedSetupWarnBody:
      'غير مناسب لمن هم دون 18 أو الحامل/المرضع أو اضطرابات الأكل أو نقص الوزن أو السكري أو الأدوية دون طبيب. عوض الأملاح وتوقف عند الدوار.',
    lockedBadge: '🔒 للمتقدمين',
    gateAlertTitle: '🛡️ حاجز حماية المبتدئين',
    gateAlertBodyTpl:
      'لحماية المبتدئين، يُفتح OMAD (23:1) و24 ساعة مجاناً عند بلوغ أحد المسارين:\n• 100 ساعة تأمل (الحالي {0} س)\n• أو 30 يوم صيام + 30 ساعة تأمل ({1}/30 ي · {0}/30 س)',
    gateProgressTpl: '🔒 فتح مجاني: 🧘 {0}/100 س · أو {1}/30 ي + {0}/30 س',
  },
  hi: {
    freeBadge: 'निःशुल्क',
    omadWindowLabel: 'अपनी दैनिक 1 घंटे की भोजन खिड़की चुनें',
    omadEatingBannerTitle: 'आज का एक भोजन · 1 घंटा',
    omadNutritionTip: '🥚 प्रोटीन · 🥦 फ़ाइबर व सब्ज़ियाँ · 🥑 स्वस्थ वसा · 🫖 धीरे चबाएँ',
    presetNoon: 'दोपहर 12–1',
    presetAfternoon: 'अपराह्न 3–4',
    presetEvening: 'शाम 6–7',
    modalTitle: 'OMAD व 24 घंटे उपवास सुरक्षा मार्गदर्शिका',
    contraindicationsTitle: 'इन लोगों के लिए अनुशंसित नहीं',
    contraindicationsBody:
      'यदि आपकी उम्र 18 वर्ष से कम है, गर्भवती या स्तनपान करा रही हैं, खाने के विकार का इतिहास, कम वजन, मधुमेह, निम्न रक्तचाप है या बिना डॉक्टर सलाह दवा चल रही हो तो इसका उपयोग न करें।',
    redFlagsTitle: 'यह लक्षण दिखें तो तुरंत रोकें',
    redFlagsBody:
      'चक्कर, बेहोशी जैसा लगना, धड़कन तेज़ होना, ठंडा पसीना, तेज़ मतली या भ्रम होने पर तुरंत पानी व इलेक्ट्रोलाइट्स लें, हल्का भोजन करें और ज़रूरत पर डॉक्टर से मिलें।',
    balanceTipTitle: 'संतुलित लय व चिकित्सा सूचना',
    balanceTipBody:
      'सप्ताह में 2–3 दिन OMAD को 16:8 या 18:6 के साथ मिलाएँ। यह ऐप केवल सूचनात्मक रिकॉर्ड है, चिकित्सीय सलाह नहीं।',
    ackCheckbox: 'मैंने जोखिम व चेतावनियाँ समझ ली हैं और असहज लगने पर तुरंत रुकूँगा/रुकूँगी।',
    confirmEnableBtn: 'पुष्टि करें व OMAD (23:1) चालू करें',
    cancelKeepBtn: 'वर्तमान रखें',
    inFastGuardTitle: '💧 18–24 घंटे इलेक्ट्रोलाइट्स व जाँच',
    inFastGuardBody:
      'लंबे उपवास में सोडियम की कमी तेज़ होती है। पानी व बिना चीनी के इलेक्ट्रोलाइट्स लें; चक्कर आने पर सौम्यता से बंद करें।',
    logElectrolyteBtn: '+ इलेक्ट्रोलाइट्स 250ml',
    electrolyteLoggedToast: '250ml इलेक्ट्रोलाइट्स दर्ज हुआ',
    safeExitBtn: 'सुरक्षित रोकें',
    zone20hTitle: '20–24 घंटे क्षेत्र व इलेक्ट्रोलाइट्स देखभाल',
    zone24hReachedTitle: '24 घंटे पूर्ण · सौम्य रीफ़ीड समय',
    zone24hBody: 'पहले गुनगुना सूप → प्रोटीन व सब्ज़ियाँ → ज़्यादा चीनी से बचें। शरीर की सुनना हमेशा सर्वोपरि है।',
    extendedSetupWarnTitle: '⚠️ सुरक्षा सूचना (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      '18 से कम, गर्भवती/स्तनपान, खाने के विकार, कम वजन, मधुमेह या बिना डॉक्टर दवा वालों के लिए उपयुक्त नहीं। इलेक्ट्रोलाइट्स लें व असहज होने पर तुरंत रोकें।',
    lockedBadge: '🔒 उन्नत लॉक',
    gateAlertTitle: '🛡️ शुरुआती सुरक्षा सीमा',
    gateAlertBodyTpl:
      'नए उपयोगकर्ताओं की सुरक्षा हेतु OMAD (23:1) और 24h इनमें से कोई एक पूरा करने पर निःशुल्क खुलते हैं:\n• 100 घंटे कुल ध्यान (वर्तमान {0}h)\n• या 30 दिन उपवास + 30 घंटे ध्यान ({1}/30 दि · {0}/30h)',
    gateProgressTpl: '🔒 निःशुल्क अनलॉक: 🧘 {0}/100h · या {1}/30 दि + {0}/30h',
  },
  th: {
    freeBadge: 'ฟรี',
    omadWindowLabel: 'เลือกช่วงเวลาทานอาหาร 1 ชั่วโมงต่อวัน',
    omadEatingBannerTitle: 'ช่วงมื้อเดียว OMAD · 1 ชม.',
    omadNutritionTip: '🥚 โปรตีน · 🥦 ไฟเบอร์และผัก · 🥑 ไขมันดี · 🫖 เคี้ยวช้าๆ',
    presetNoon: 'เที่ยง 12–13',
    presetAfternoon: 'บ่าย 15–16',
    presetEvening: 'เย็น 18–19',
    modalTitle: 'คำแนะนำความปลอดภัย OMAD และ 24 ชม.',
    contraindicationsTitle: 'ไม่แนะนำสำหรับกลุ่มต่อไปนี้',
    contraindicationsBody:
      'หลีกเลี่ยง OMAD หรืออด 20 ชม.+ หากอายุต่ำกว่า 18 ปี ตั้งครรภ์/ให้นมบุตร มีประวัติโรคการกินผิดปกติ น้ำหนักน้อย เบาหวาน ความดันต่ำ หรือใช้ยาโดยไม่มีแพทย์ดูแล',
    redFlagsTitle: 'หยุดทันทีหากมีอาการเหล่านี้',
    redFlagsBody:
      'เวียนหัว หน้ามืด ใจสั่น เหงื่อออกเย็น คลื่นไส้รุนแรง หรือมึนงง ให้ดื่มน้ำและเกลือแร่ ทานของว่างอ่อนๆ และพบแพทย์หากอาการไม่ดีขึ้น',
    balanceTipTitle: 'จังหวะที่ยั่งยืนและหมายเหตุทางการแพทย์',
    balanceTipBody:
      'แนะนำสลับ OMAD 2–3 วัน/สัปดาห์ร่วมกับ 16:8 หรือ 18:6 แอปนี้เป็นเพียงเครื่องมือบันทึกข้อมูล ไม่ใช่คำแนะนำทางการแพทย์',
    ackCheckbox: 'ฉันเข้าใจความเสี่ยงและข้อห้าม และจะหยุดทันทีหากรู้สึกไม่สบาย',
    confirmEnableBtn: 'ยืนยันและเปิดใช้ OMAD (23:1)',
    cancelKeepBtn: 'ใช้ระดับเดิมต่อ',
    inFastGuardTitle: '💧 เช็กเกลือแร่และความปลอดภัย (18–24 ชม.)',
    inFastGuardBody:
      'ช่วงอดอาหารนานร่างกายจะขับโซเดียมมากขึ้น จิบน้ำและเกลือแร่ไร้น้ำตาล และหยุดอย่างอ่อนโยนหากเวียนหัวหรือใจสั่น',
    logElectrolyteBtn: '+ น้ำเกลือแร่ 250ml',
    electrolyteLoggedToast: 'บันทึกน้ำเกลือแร่ 250ml แล้ว',
    safeExitBtn: 'หยุดอย่างปลอดภัย',
    zone20hTitle: 'ช่วง 20–24 ชม. และการดูแลเกลือแร่',
    zone24hReachedTitle: 'ครบ 24 ชม. · ได้เวลาทานมื้อแรกเบาๆ',
    zone24hBody: 'เริ่มด้วยซุปอุ่น → โปรตีนและผัก → เลี่ยงของหวานจัด การฟังร่างกายสำคัญที่สุดเสมอ',
    extendedSetupWarnTitle: '⚠️ คำเตือนความปลอดภัย (≥20 ชม. / OMAD / 24 ชม.)',
    extendedSetupWarnBody:
      'ไม่เหมาะสำหรับผู้อายุต่ำกว่า 18 ตั้งครรภ์/ให้นมบุตร ประวัติการกินผิดปกติ น้ำหนักน้อย เบาหวาน หรือใช้ยาไม่ปรึกษาแพทย์ เติมเกลือแร่และหยุดเมื่อไม่สบาย',
    lockedBadge: '🔒 ระดับสูง',
    gateAlertTitle: '🛡️ เกณฑ์ปกป้องผู้เริ่มต้น',
    gateAlertBodyTpl:
      'เพื่อป้องกันผู้เริ่มต้นอดอาหารหนักเกินไป OMAD (23:1) และ 24 ชม. จะปลดล็อกฟรีเมื่อครบอย่างใดอย่างหนึ่ง:\n• ทำสมาธิสะสม 100 ชม. (ปัจจุบัน {0} ชม.)\n• หรืออด 30 วัน + สมาธิ 30 ชม. ({1}/30 วัน · {0}/30 ชม.)',
    gateProgressTpl: '🔒 ปลดล็อกฟรี: 🧘 {0}/100 ชม. · หรือ {1}/30 วัน + {0}/30 ชม.',
  },
  vi: {
    freeBadge: 'Miễn phí',
    omadWindowLabel: 'Chọn khung giờ ăn 1 tiếng mỗi ngày',
    omadEatingBannerTitle: 'Khung 1 Bữa OMAD · 1h',
    omadNutritionTip: '🥚 Đạm tốt · 🥦 Rau xanh & chất xơ · 🥑 Chất béo lành mạnh · 🫖 Nhai chậm',
    presetNoon: 'Trưa 12–13h',
    presetAfternoon: 'Chiều 15–16h',
    presetEvening: 'Tối 18–19h',
    modalTitle: 'Hướng Dẫn An Toàn OMAD & 24h',
    contraindicationsTitle: 'Không Khuyến Nghị Cho',
    contraindicationsBody:
      'Tránh OMAD hoặc nhịn 20h+ nếu dưới 18 tuổi, đang mang thai/cho con bú, có tiền sử rối loạn ăn uống, thiếu cân, tiểu đường, huyết áp thấp hoặc dùng thuốc không có bác sĩ theo dõi.',
    redFlagsTitle: 'Dừng Ngay Khi Có Dấu Hiệu',
    redFlagsBody:
      'Chóng mặt, choáng váng, tim đập nhanh, vã mồ hôi lạnh, buồn nôn nặng hoặc lú lẫn: uống nước và điện giải, ăn nhẹ cân bằng và đi khám nếu còn triệu chứng.',
    balanceTipTitle: 'Nhịp Bền Vững & Lưu Ý Y Tế',
    balanceTipBody:
      'Nên xen kẽ 2–3 ngày OMAD/tuần cùng 16:8 hoặc 18:6. NoonFast chỉ là sổ theo dõi thông tin, không phải lời khuyên y khoa.',
    ackCheckbox: 'Tôi đã hiểu rủi ro và sẽ dừng ngay nếu cảm thấy không khỏe.',
    confirmEnableBtn: 'Xác Nhận & Bật OMAD (23:1)',
    cancelKeepBtn: 'Giữ Mức Hiện Tại',
    inFastGuardTitle: '💧 Điện Giải & Kiểm Tra (18–24h)',
    inFastGuardBody:
      'Nhịn dài khiến cơ thể mất natri nhanh hơn. Hãy uống nước và điện giải không đường; dừng nhẹ nhàng nếu chóng mặt hay mệt.',
    logElectrolyteBtn: '+ Điện giải 250ml',
    electrolyteLoggedToast: 'Đã ghi 250ml nước điện giải',
    safeExitBtn: 'Dừng an toàn',
    zone20hTitle: 'Vùng 20–24h & Chăm Sóc Điện Giải',
    zone24hReachedTitle: 'Đạt Mốc 24h · Ăn Lại Nhẹ Nhàng',
    zone24hBody: 'Ưu tiên nước dùng ấm → đạm và rau → tránh đường ngọt đột ngột. Lắng nghe cơ thể luôn là số một.',
    extendedSetupWarnTitle: '⚠️ Lưu Ý An Toàn (≥20h / OMAD / 24h)',
    extendedSetupWarnBody:
      'Không dành cho dưới 18 tuổi, mang thai/cho con bú, rối loạn ăn uống, thiếu cân, tiểu đường hay dùng thuốc tự ý. Bù điện giải và dừng nếu chóng mặt.',
    lockedBadge: '🔒 Nâng cao',
    gateAlertTitle: '🛡️ Ngưỡng Bảo Vệ Người Mới',
    gateAlertBodyTpl:
      'Để bảo vệ người mới khỏi nhịn quá sức, OMAD (23:1) và 24h mở miễn phí khi đạt một trong hai mốc:\n• 100 giờ thiền tích luỹ (hiện tại {0}h)\n• Hoặc 30 ngày nhịn ăn + 30 giờ thiền ({1}/30n · {0}/30h)',
    gateProgressTpl: '🔒 Mở miễn phí: 🧘 {0}/100h · hoặc {1}/30n + {0}/30h',
  },
  id: {
    freeBadge: 'Gratis',
    omadWindowLabel: 'Pilih jendela makan 1 jam harianmu',
    omadEatingBannerTitle: 'Jendela Makan OMAD · 1j',
    omadNutritionTip: '🥚 Protein Baik · 🥦 Serat & Sayur · 🥑 Lemak Sehat · 🫖 Kunyah Pelan',
    presetNoon: 'Siang 12–13',
    presetAfternoon: 'Sore 15–16',
    presetEvening: 'Malam 18–19',
    modalTitle: 'Panduan Keamanan OMAD & 24 Jam',
    contraindicationsTitle: 'Tidak Disarankan Untuk',
    contraindicationsBody:
      'Hindari OMAD atau puasa 20j+ bila di bawah 18 tahun, hamil/menyusui, memiliki riwayat gangguan makan, berat badan kurang, diabetes, darah rendah, atau sedang minum obat tanpa pengawasan dokter.',
    redFlagsTitle: 'Hentikan Segera Bila Merasakan',
    redFlagsBody:
      'Pusing, hampir pingsan, jantung berdebar, keringat dingin, mual berat, atau bingung: minum air dan elektrolit, makan camilan lembut seimbang, dan periksakan diri bila berlanjut.',
    balanceTipTitle: 'Ritme Berkelanjutan & Catatan Medis',
    balanceTipBody:
      'Sebaiknya kombinasikan 2–3 hari OMAD per minggu dengan 16:8 atau 18:6. NoonFast hanya pelacak informasi, bukan saran medis.',
    ackCheckbox: 'Saya memahami risiko dan pantangan ini, dan akan berhenti segera bila merasa tidak enak badan.',
    confirmEnableBtn: 'Konfirmasi & Aktifkan OMAD (23:1)',
    cancelKeepBtn: 'Pertahankan Saat Ini',
    inFastGuardTitle: '💧 Elektrolit & Cek Tubuh (18–24j)',
    inFastGuardBody:
      'Kehilangan natrium meningkat saat puasa panjang. Minum air dan elektrolit tanpa gula; hentikan dengan tenang bila pusing atau berdebar.',
    logElectrolyteBtn: '+ Elektrolit 250ml',
    electrolyteLoggedToast: 'Tercatat 250ml elektrolit',
    safeExitBtn: 'Hentikan Aman',
    zone20hTitle: 'Zona 20–24j & Perawatan Elektrolit',
    zone24hReachedTitle: '24 Jam Tercapai · Santap Awal Lembut',
    zone24hBody: 'Kaldu hangat dulu → protein & sayur → hindari lonjakan gula. Mendengarkan tubuh selalu utama.',
    extendedSetupWarnTitle: '⚠️ Peringatan Keamanan (≥20j / OMAD / 24j)',
    extendedSetupWarnBody:
      'Tidak cocok untuk usia <18, hamil/menyusui, gangguan makan, berat badan kurang, diabetes, atau obat tanpa dokter. Penuhi elektrolit dan berhenti bila pusing.',
    lockedBadge: '🔒 Khusus Mahir',
    gateAlertTitle: '🛡️ Batas Keamanan Pemula',
    gateAlertBodyTpl:
      'Untuk melindungi pemula, OMAD (23:1) dan 24 jam terbuka gratis saat mencapai salah satu:\n• 100 jam total meditasi (saat ini {0}j)\n• Atau 30 hari puasa + 30 jam meditasi ({1}/30h · {0}/30j)',
    gateProgressTpl: '🔒 Buka gratis: 🧘 {0}/100j · atau {1}/30h + {0}/30j',
  },
};

export function localizeOmadSafetyCopy(language?: string): OmadSafetyCopy {
  let key: OmadLocaleKey = 'en';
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
  const entry = OMAD_SAFETY_DICT[key];
  return {
    ...entry,
    formatGateAlertBody: (medHours: number, days: number) =>
      entry.gateAlertBodyTpl
        .split('{0}')
        .join(String(medHours))
        .split('{1}')
        .join(String(days)),
    formatGateProgressChip: (medHours: number, days: number) =>
      entry.gateProgressTpl
        .split('{0}')
        .join(String(medHours))
        .split('{1}')
        .join(String(days)),
  };
}
