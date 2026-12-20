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
  cycleBlockTitle: string;
  cycleBlockBody: string;
  recoveryPauseBlockTitle: string;
  recoveryPauseBlockBody: string;
  consecutiveRecoveryBannerTitle: string;
  formatConsecutiveRecoveryBody: (count: number) => string;
  emergencyStopTitle: string;
  emergencyStopBody: string;
  emergencyStopSaveBtn: string;
  emergencyStopDiscardBtn: string;
  settingsSafetyRowLabel: string;
  settingsSafetyRowValue: string;
  settingsSafetyAlertBody: string;
  settingsSafetyResetBtn: string;
  liabilityTitle: string;
  liabilityBody: string;
  liabilityCheckbox: string;
  shortDisclaimerFoot: string;
}

interface OmadSafetyDictEntry
  extends Omit<
    OmadSafetyCopy,
    'formatGateAlertBody' | 'formatGateProgressChip' | 'formatConsecutiveRecoveryBody'
  > {
  gateAlertBodyTpl: string;
  gateProgressTpl: string;
  consecutiveRecoveryBannerBodyTpl: string;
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
      '为避免新手盲目尝试长断食，满足以下任意一项即可免费解锁 OMAD（23:1）与 24h 协议：\n• 过午不食累计满 100 天（当前 {1}/100 天）\n• 或打坐/站桩累计满 130 小时（当前 {0}/130h）',
    gateProgressTpl: '🔒 百日筑基解锁：🌙 {1}/100天 或 🧘 {0}/130h',
    cycleBlockTitle: '🌸 生理期休养保护生效中',
    cycleBlockBody: '当前处于生理期护航窗口，为保护气血与激素平衡，已暂停开启 OMAD 及 ≥20h 长断食。连胜已自动守护，安心滋养即可。',
    recoveryPauseBlockTitle: '🌿 身体调养休假期',
    recoveryPauseBlockBody: '当前已开启身体调养暂停，暂不建议开启 OMAD 或 ≥20h 长断食。请先以温和作息与均衡饮食恢复体力。',
    consecutiveRecoveryBannerTitle: '🌿 建议今日安排休养 / 16:8 缓冲日',
    consecutiveRecoveryBannerBodyTpl: '近期已密集完成 {0} 次 OMAD/24h 长断食。为保护基础代谢与电解质平衡，建议今日改走 16:8 / 18:6 或开启休养日。',
    emergencyStopTitle: '🩺 倾听身体 · 立即安全结束',
    emergencyStopBody: '提前停止绝无惩罚，倾听身体永远第一：\n1. 立即结束本次计时。\n2. 饮用温水 + 电解质/淡盐水，并进食温和均衡小餐。\n3. 若头晕、心悸、胸闷或昏厥持续，请立即就医。',
    emergencyStopSaveBtn: '安全结束并保存',
    emergencyStopDiscardBtn: '直接取消本次',
    settingsSafetyRowLabel: '🛡️ 断食安全守则与支持资源',
    settingsSafetyRowValue: '查看禁忌与求助指引',
    settingsSafetyAlertBody: '不适用人群：未满18岁、孕期/哺乳期、进食障碍史、低体重、糖尿病、低血压或未获医生指导的服药者。\n\n应急停止：如出现头晕、心悸、出冷汗或恶心，请立刻补水电解质、进食温和均衡小餐并及时就医。\n\n免责与风险自担：本应用仅作生活节律记录，不构成医疗建议。您自愿承担所有断食（含 OMAD / 24h）健康风险，开发者在法律允许范围内不承担相关责任。\n\n进食障碍支持：如需专业协助，请联系当地医疗机构或参考 nationaleatingdisorders.org。',
    settingsSafetyResetBtn: '重置安全确认',
    liabilityTitle: '⚖️ 免责声明与风险自担',
    liabilityBody: 'OMAD（23:1）及 24h+ 长断食具有较高生理负荷（如电解质流失、头晕、低血糖或复食不适）。本应用仅作生活节律记录，并非医疗器械或医疗建议；继续使用即表示您自愿承担全部个人健康风险，在法律允许的最大范围内，应用及开发者不对任何不适、损伤或损失承担责任。',
    liabilityCheckbox: '我明确知晓本工具不构成医疗建议，自愿承担 OMAD / 24h 长断食的全部个人健康风险并同意上述免责声明',
    shortDisclaimerFoot: '⚖️ 仅作生活节律记录，不构成医疗建议；风险自担，不适即停。',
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
    logElectrolyteBtn: '+ 電解質水 250ml',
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
      '為避免新手盲目嘗試長斷食，滿足以下任意一項即可免費解鎖 OMAD（23:1）與 24h 協議：\n• 過午不食累計滿 100 天（當前 {1}/100 天）\n• 或打坐/站樁累計滿 130 小時（當前 {0}/130h）',
    gateProgressTpl: '🔒 百日築基解鎖：🌙 {1}/100天 或 🧘 {0}/130h',
    cycleBlockTitle: '🌸 生理期休養保護生效中',
    cycleBlockBody: '目前處於生理期護航視窗，為保護氣血與荷爾蒙平衡，已暫停開啟 OMAD 及 ≥20h 長斷食。連勝已自動守護，安心滋養即可。',
    recoveryPauseBlockTitle: '🌿 身體調養休假期',
    recoveryPauseBlockBody: '目前已開啟身體調養暫停，暫不建議開啟 OMAD 或 ≥20h 長斷食。請先以溫和作息與均衡飲食恢復體力。',
    consecutiveRecoveryBannerTitle: '🌿 建議今日安排休養 / 16:8 緩衝日',
    consecutiveRecoveryBannerBodyTpl: '近期已密集完成 {0} 次 OMAD/24h 長斷食。為保護基礎代謝與電解質平衡，建議今日改走 16:8 / 18:6 或開啟休養日。',
    emergencyStopTitle: '🩺 傾聽身體 · 立即安全結束',
    emergencyStopBody: '提前停止絕無懲罰，傾聽身體永遠第一：\n1. 立即結束本次計時。\n2. 飲用溫水 + 電解質/淡鹽水，並進食溫和均衡小餐。\n3. 若頭暈、心悸、胸悶或昏厥持續，請立即就醫。',
    emergencyStopSaveBtn: '安全結束並保存',
    emergencyStopDiscardBtn: '直接取消本次',
    settingsSafetyRowLabel: '🛡️ 斷食安全守則與支持資源',
    settingsSafetyRowValue: '查看禁忌與求助指引',
    settingsSafetyAlertBody: '不適用族群：未滿18歲、孕期/哺乳期、進食障礙史、低體重、糖尿病、低血壓或未獲醫師指導的服藥者。\n\n應急停止：如出現頭暈、心悸、冒冷汗或噁心，請立刻補水電解質、進食溫和均衡小餐並及時就醫。\n\n免責與風險自擔：本應用僅作生活節律記錄，不構成醫療建議。您自願承擔所有斷食（含 OMAD / 24h）健康風險，開發者在法律允許範圍內不承擔相關責任。\n\n進食障礙支持：如需專業協助，請聯繫當地醫療機構或參考 nationaleatingdisorders.org。',
    settingsSafetyResetBtn: '重置安全確認',
    liabilityTitle: '⚖️ 免責聲明與風險自擔',
    liabilityBody: 'OMAD（23:1）及 24h+ 長斷食具有較高生理負荷（如電解質流失、頭暈、低血糖或復食不適）。本應用僅作生活節律記錄，並非醫療器械或醫療建議；繼續使用即表示您自願承擔全部個人健康風險，在法律允許的最大範圍內，應用及開發者不對任何不適、損傷或損失承擔責任。',
    liabilityCheckbox: '我明確知曉本工具不構成醫療建議，自願承擔 OMAD / 24h 長斷食的全部個人健康風險並同意上述免責聲明',
    shortDisclaimerFoot: '⚖️ 僅作生活節律記錄，不構成醫療建議；風險自擔，不適即停。',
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
      'To protect beginners from jumping into extended fasts, OMAD (23:1) & 24h unlock free once you reach either:\n• 100 fasting days (currently {1}/100d)\n• OR 130h total meditation (currently {0}/130h)',
    gateProgressTpl: '🔒 Unlock free: 🌙 {1}/100d or 🧘 {0}/130h',
    cycleBlockTitle: '🌸 Cycle Rest Protection Active',
    cycleBlockBody: 'Cycle Pause is active to protect hormones and recovery. OMAD and 20h+ fasts are paused while your streak stays protected.',
    recoveryPauseBlockTitle: '🌿 Recovery Pause Active',
    recoveryPauseBlockBody: 'Recovery Pause is active. OMAD and 20h+ fasts are paused so your body can restore energy gently.',
    consecutiveRecoveryBannerTitle: '🌿 Recovery / 16:8 Buffer Day Suggested',
    consecutiveRecoveryBannerBodyTpl: 'You’ve completed {0} extended (22h+) fasts recently. Consider a balanced 16:8/18:6 or rest day today to support metabolism and electrolytes.',
    emergencyStopTitle: '🩺 Listen to Your Body · Stop Safely',
    emergencyStopBody: 'Stopping early carries zero penalty—your safety comes first:\n1. End the timer right now.\n2. Hydrate with water & electrolytes and eat a gentle balanced snack.\n3. Seek urgent medical care if dizziness, chest pain, fainting, or palpitations persist.',
    emergencyStopSaveBtn: 'End Safely & Save',
    emergencyStopDiscardBtn: 'Discard Fast',
    settingsSafetyRowLabel: '🛡️ Fasting Safety & Support',
    settingsSafetyRowValue: 'Guidelines & Help',
    settingsSafetyAlertBody: 'Not recommended for under 18, pregnancy/nursing, eating-disorder history, underweight, diabetes, low blood pressure, or unsupervised medication.\n\nStop immediately if dizzy, faint, nauseous, or having palpitations—rehydrate with electrolytes, eat a gentle snack, and seek care if persistent.\n\nLegal Disclaimer: Informational rhythm tracker only, not medical advice. You voluntarily assume all risks of fasting (including OMAD / 24h); to the fullest extent permitted by law, the app and developers bear no liability.\n\nEating-disorder support: nationaleatingdisorders.org or your local clinician.',
    settingsSafetyResetBtn: 'Reset Safety Ack',
    liabilityTitle: '⚖️ Legal Disclaimer & Assumption of Risk',
    liabilityBody: 'OMAD (23:1) and 24h+ fasts carry elevated risks including electrolyte loss, dizziness, hypoglycemia, and refeeding discomfort. NoonFast is strictly an informational lifestyle tracker—not a medical device or medical advice. By proceeding, you voluntarily assume all health risks; to the fullest extent permitted by law, the app and its developers bear no liability for any injury, adverse event, or loss.',
    liabilityCheckbox: 'I understand this is not medical advice, voluntarily assume all risks of OMAD / 24h fasting, and agree to the legal disclaimer.',
    shortDisclaimerFoot: '⚖️ Informational tracker only, not medical advice; fast at your own risk & stop if unwell.',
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
      'Para proteger a principiantes, OMAD (23:1) y 24h se desbloquean gratis al lograr cualquiera de estos:\n• 100 días de ayuno ({1}/100d)\n• O 130h de meditación ({0}/130h)',
    gateProgressTpl: '🔒 Desbloqueo gratis: 🌙 {1}/100d o 🧘 {0}/130h',
    cycleBlockTitle: '🌸 Protección de Ciclo Activa',
    cycleBlockBody: 'Tu pausa menstrual está activa para cuidar tus hormonas. OMAD y ayunos de 20h+ están pausados sin afectar tu racha.',
    recoveryPauseBlockTitle: '🌿 Pausa de Recuperación Activa',
    recoveryPauseBlockBody: 'La pausa de recuperación está activa. Los ayunos OMAD y de 20h+ están detenidos para recuperar energía.',
    consecutiveRecoveryBannerTitle: '🌿 Sugerencia: Día Suave 16:8 o Descanso',
    consecutiveRecoveryBannerBodyTpl: 'Completaste {0} ayunos largos (22h+) recientemente. Considera hoy un 16:8/18:6 o descanso para cuidar tu metabolismo.',
    emergencyStopTitle: '🩺 Escucha Tu Cuerpo · Detente Seguro',
    emergencyStopBody: 'Parar antes no tiene penalización:\n1. Termina el temporizador ahora.\n2. Toma agua con electrolitos y una merienda ligera.\n3. Busca atención médica si persisten mareos, palpitaciones o desmayo.',
    emergencyStopSaveBtn: 'Finalizar y Guardar',
    emergencyStopDiscardBtn: 'Descartar Ayuno',
    settingsSafetyRowLabel: '🛡️ Seguridad y Apoyo',
    settingsSafetyRowValue: 'Guía y Ayuda',
    settingsSafetyAlertBody: 'Evitar si eres menor de 18, embarazo/lactancia, trastornos alimentarios, bajo peso, diabetes o medicación sin médico.\n\nSi sientes mareo, palpitaciones o sudor frío, hidrátate con electrolitos, come algo suave y acude al médico si persiste.\n\nDescargo legal: Solo registro informativo, no consejo médico. Asumes voluntariamente todos los riesgos (incl. OMAD / 24h); la app y sus desarrolladores no asumen responsabilidad en la medida permitida por ley.\n\nApoyo: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Restablecer',
    liabilityTitle: '⚖️ Descargo Legal y Asunción de Riesgos',
    liabilityBody: 'OMAD (23:1) y 24h+ implican mayores riesgos (pérdida de electrolitos, mareo, hipoglucemia o molestias al realimentar). NoonFast es solo una herramienta informativa, no un dispositivo ni consejo médico. Al continuar asumes voluntariamente todo riesgo y liberas de responsabilidad a la app y sus desarrolladores en la medida permitida por ley.',
    liabilityCheckbox: 'Entiendo que no es consejo médico, asumo voluntariamente todos los riesgos de OMAD / 24h y acepto el descargo legal.',
    shortDisclaimerFoot: '⚖️ Solo informativo, no consejo médico; uso bajo tu propio riesgo.',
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
      '初心者の無理な長時間断食を防ぐため、OMAD（23:1）と24hは次のいずれかを達成すると無料解放されます：\n• 断食累計100日（現在 {1}/100日）\n• または瞑想累計130時間（現在 {0}/130h）',
    gateProgressTpl: '🔒 無料で解放：🌙 {1}/100日 または 🧘 {0}/130h',
    cycleBlockTitle: '🌸 生理期の休養ガード中',
    cycleBlockBody: '体調とホルモンバランスを守るため、現在はOMADおよび20時間以上の断食を一時停止しています。連続記録は安全に保持されます。',
    recoveryPauseBlockTitle: '🌿 体調回復のお休み中',
    recoveryPauseBlockBody: '回復ポーズが有効なため、OMADおよび20時間以上の断食を一時停止しています。まずは栄養と休養を優先してください。',
    consecutiveRecoveryBannerTitle: '🌿 本日は16:8や休養日がおすすめです',
    consecutiveRecoveryBannerBodyTpl: '最近22時間以上の長時間断食を{0}回完了しました。代謝と電解質を守るため、今日は緩やかな日をお選びください。',
    emergencyStopTitle: '🩺 体調を最優先に安全に終了',
    emergencyStopBody: '早めの終了にペナルティはありません：\n1. 今すぐタイマーを終了します。\n2. 水と電解質を補給し、消化に優しい軽食をとります。\n3. めまい・動悸・胸の違和感が続く場合は受診してください。',
    emergencyStopSaveBtn: '安全に終了して保存',
    emergencyStopDiscardBtn: '今回は破棄する',
    settingsSafetyRowLabel: '🛡️ 断食の安全ガイドと相談窓口',
    settingsSafetyRowValue: '注意点を確認する',
    settingsSafetyAlertBody: '対象外：18歳未満、妊娠・授乳中、摂食障害歴、低体重、糖尿病、低血圧、医師指導のない服薬中の方。\n\n不調時はすぐ終了し、水・電解質と軽食をとって必要に応じ受診してください。\n\n免責と自己責任：本アプリは医療助言ではなく記録ツールです。OMAD・24hを含む一切の健康リスクは利用者ご自身の責任となり、開発者は法令の許容範囲で責任を負いません。\n\n相談先：nationaleatingdisorders.org または医療機関。',
    settingsSafetyResetBtn: '安全確認をリセット',
    liabilityTitle: '⚖️ 免責事項および自己責任の同意',
    liabilityBody: 'OMAD（23:1）および24時間以上の断食は、電解質低下・めまい・低血糖・復食時の不調などのリスクを伴います。本アプリは生活リズムの記録ツールであり医療助言ではありません。続行することで一切の健康リスクを自己責任で引き受けることに同意したものとみなされます。',
    liabilityCheckbox: '医療助言ではないことを理解し、OMAD・24h断食のリスクを自己責任で引き受け免責事項に同意します。',
    shortDisclaimerFoot: '⚖️ 医療助言ではなく記録専用です。自己責任で行い、不調時はすぐ中止してください。',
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
      '초보자의 무리한 장시간 단식을 막기 위해 OMAD(23:1)와 24h는 아래 조건 중 하나를 달성하면 무료 해금됩니다:\n• 단식 누적 100일({1}/100일)\n• 또는 명상 누적 130시간({0}/130h)',
    gateProgressTpl: '🔒 무료 해금: 🌙 {1}/100일 또는 🧘 {0}/130h',
    cycleBlockTitle: '🌸 생리 기간 휴식 보호 활성',
    cycleBlockBody: '호르몬과 회복을 지키기 위해 현재 OMAD 및 20시간 이상 단식이 일시 중지되었습니다. 연속 기록은 안전하게 유지됩니다.',
    recoveryPauseBlockTitle: '🌿 컨디션 회복 휴식 중',
    recoveryPauseBlockBody: '회복 일시정지가 켜져 있어 OMAD 및 20시간 이상 단식을 잠시 멈추고 있습니다. 충분한 휴식을 먼저 챙기세요.',
    consecutiveRecoveryBannerTitle: '🌿 오늘은 16:8 완충일이나 휴식을 권장해요',
    consecutiveRecoveryBannerBodyTpl: '최근 22시간 이상 장시간 단식을 {0}회 마쳤습니다. 대사와 전해질 균형을 위해 오늘은 가볍게 쉬어가 보세요.',
    emergencyStopTitle: '🩺 몸의 신호를 듣고 안전하게 종료',
    emergencyStopBody: '일찍 멈춰도 불이익은 전혀 없습니다:\n1. 지금 타이머를 종료하세요.\n2. 물과 전해질을 마시고 부드러운 간식을 드세요.\n3. 어지럼, 두근거림, 흉통이 지속되면 즉시 진료를 받으세요.',
    emergencyStopSaveBtn: '안전하게 종료 및 저장',
    emergencyStopDiscardBtn: '이번 기록 취소',
    settingsSafetyRowLabel: '🛡️ 단식 안전 수칙 및 지원 안내',
    settingsSafetyRowValue: '금기·도움 보기',
    settingsSafetyAlertBody: '권장 제외: 만 18세 미만, 임신·수유, 섭식장애 병력, 저체중, 당뇨, 저혈압, 의사 지도 없는 약물 복용자.\n\n어지럼·식은땀·두근거림 시 즉시 멈추고 수분·전해질과 가벼운 식사를 챙기며, 증상이 이어지면 진료를 받으세요.\n\n법적 면책: 본 앱은 의료 조언이 아닌 기록 도구입니다. OMAD·24시간 단식의 모든 건강 위험은 본인 부담이며, 개발자는 법이 허용하는 범위에서 책임을 지지 않습니다.\n\n지원: nationaleatingdisorders.org',
    settingsSafetyResetBtn: '안전 확인 초기화',
    liabilityTitle: '⚖️ 법적 면책 및 위험 자발 감수',
    liabilityBody: 'OMAD(23:1) 및 24시간 이상 단식은 전해질 손실, 어지럼, 저혈당, 보식 불편 등의 위험이 따릅니다. NoonFast는 의료기기나 의학적 조언이 아닌 생활 기록 도구입니다. 계속 진행하면 모든 건강 위험을 본인이 감수하며, 법령이 허용하는 범위 내에서 앱과 개발자에게 책임이 없음을 동의합니다.',
    liabilityCheckbox: '의료 조언이 아님을 이해하며 OMAD·24시간 단식의 모든 위험을 감수하고 면책 조항에 동의합니다.',
    shortDisclaimerFoot: '⚖️ 의료 조언이 아닌 기록 전용입니다. 위험은 본인 부담이며 불편 시 즉시 중단하세요.',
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
      'Pour protéger les débutants, OMAD (23:1) et 24h se débloquent gratuitement dès l’un de ces seuils :\n• 100 jours de jeûne ({1}/100j)\n• OU 130h de méditation ({0}/130h)',
    gateProgressTpl: '🔒 Déblocage gratuit : 🌙 {1}/100j ou 🧘 {0}/130h',
    cycleBlockTitle: '🌸 Protection de Cycle Active',
    cycleBlockBody: 'La pause de cycle protège votre équilibre. OMAD et les jeûnes de 20h+ sont suspendus sans casser votre série.',
    recoveryPauseBlockTitle: '🌿 Pause Récupération Active',
    recoveryPauseBlockBody: 'La pause récupération est active. OMAD et les jeûnes de 20h+ sont suspendus pour recharger votre énergie.',
    consecutiveRecoveryBannerTitle: '🌿 Journée Douce 16:8 ou Repos Conseillée',
    consecutiveRecoveryBannerBodyTpl: 'Vous avez terminé {0} longs jeûnes (22h+) récemment. Privilégiez aujourd’hui un rythme 16:8/18:6 ou du repos.',
    emergencyStopTitle: '🩺 Écoutez Votre Corps · Arrêt Sûr',
    emergencyStopBody: 'Arrêter tôt n’entraîne aucune pénalité :\n1. Stoppez le minuteur.\n2. Buvez eau et électrolytes avec une collation douce.\n3. Consultez un médecin si vertiges ou palpitations persistent.',
    emergencyStopSaveBtn: 'Terminer & Enregistrer',
    emergencyStopDiscardBtn: 'Annuler ce jeûne',
    settingsSafetyRowLabel: '🛡️ Sécurité du Jeûne & Aide',
    settingsSafetyRowValue: 'Consignes & Support',
    settingsSafetyAlertBody: 'Déconseillé aux moins de 18 ans, grossesse/allaitement, troubles alimentaires, faible poids, diabète ou traitement non suivi.\n\nEn cas de vertige ou malaise, hydratez-vous, mangez léger et consultez.\n\nClause de non-responsabilité : outil informatif uniquement, non médical. Vous assumez volontairement tous les risques (OMAD / 24h) ; l’app et ses développeurs déclinent toute responsabilité dans la limite de la loi.\n\nAide : nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Réinitialiser',
    liabilityTitle: '⚖️ Avis Légal et Acceptation des Risques',
    liabilityBody: 'L’OMAD (23:1) et le jeûne de 24h+ comportent des risques (électrolytes, vertiges, hypoglycémie, inconfort de reprise). NoonFast est un suivi informatif, non un avis médical. En continuant, vous assumez volontairement tous les risques et dégagez les développeurs de toute responsabilité dans la limite légale.',
    liabilityCheckbox: 'Je reconnais que ce n’est pas un avis médical, j’assume tous les risques de l’OMAD / 24h et j’accepte l’avis légal.',
    shortDisclaimerFoot: '⚖️ Suivi informatif uniquement, non médical ; à vos risques, arrêtez en cas de malaise.',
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
      'Zum Schutz von Einsteigern werden OMAD (23:1) & 24h kostenlos freigeschaltet ab einem der Ziele:\n• 100 Fastentagen ({1}/100T)\n• ODER 130 Std. Meditation ({0}/130h)',
    gateProgressTpl: '🔒 Gratis frei ab: 🌙 {1}/100T oder 🧘 {0}/130h',
    cycleBlockTitle: '🌸 Zyklus-Ruheschutz Aktiv',
    cycleBlockBody: 'Die Zykluspause schützt Hormone und Erholung. OMAD und 20h+-Fasten sind pausiert, deine Serie bleibt sicher.',
    recoveryPauseBlockTitle: '🌿 Erholungspause Aktiv',
    recoveryPauseBlockBody: 'Während deiner Erholungspause sind OMAD und 20h+-Fasten deaktiviert, damit sich dein Körper sanft regeneriert.',
    consecutiveRecoveryBannerTitle: '🌿 Empfehlung: 16:8- oder Ruhetag',
    consecutiveRecoveryBannerBodyTpl: 'Du hast kürzlich {0} lange Fasten (22h+) beendet. Gönne dir heute zur Balance einen 16:8/18:6- oder Ruhetag.',
    emergencyStopTitle: '🩺 Auf den Körper hören · Sicher stoppen',
    emergencyStopBody: 'Frühes Beenden bringt keinen Nachteil:\n1. Timer sofort stoppen.\n2. Wasser & Elektrolyte trinken und etwas Leichtes essen.\n3. Bei anhaltendem Schwindel oder Herzklopfen ärztliche Hilfe holen.',
    emergencyStopSaveBtn: 'Sicher beenden & speichern',
    emergencyStopDiscardBtn: 'Fasten verwerfen',
    settingsSafetyRowLabel: '🛡️ Fasten-Sicherheit & Hilfe',
    settingsSafetyRowValue: 'Hinweise & Support',
    settingsSafetyAlertBody: 'Nicht geeignet für U18, Schwangerschaft/Stillzeit, Essstörungen, Untergewicht, Diabetes oder unbegleitete Medikamente.\n\nBei Schwindel/Herzklopfen sofort beenden, Elektrolyte ergänzen und ggf. Arzt aufsuchen.\n\nHaftungsausschluss: Nur Information, kein medizinischer Rat. Du trägst alle Risiken (OMAD / 24h) selbst; App und Entwickler haften im gesetzlich zulässigen Umfang nicht.\n\nHilfe: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Zurücksetzen',
    liabilityTitle: '⚖️ Haftungsausschluss & Eigenverantwortung',
    liabilityBody: 'OMAD (23:1) und 24h+-Fasten bergen Risiken wie Elektrolytverlust, Schwindel, Unterzuckerung oder Magenbeschwerden. NoonFast ist ein Lifestyle-Tracker und kein medizinischer Rat. Mit dem Fortfahren übernimmst du alle Gesundheitsrisiken eigenverantwortlich.',
    liabilityCheckbox: 'Ich verstehe, dass dies kein ärztlicher Rat ist, trage alle OMAD-/24h-Risiken selbst und stimme dem Haftungsausschluss zu.',
    shortDisclaimerFoot: '⚖️ Kein medizinischer Rat; Nutzung auf eigenes Risiko, bei Unwohlsein sofort stoppen.',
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
      'Para proteger iniciantes, OMAD (23:1) e 24h são liberados grátis ao atingir qualquer um:\n• 100 dias de jejum ({1}/100d)\n• OU 130h de meditação ({0}/130h)',
    gateProgressTpl: '🔒 Liberação grátis: 🌙 {1}/100d ou 🧘 {0}/130h',
    cycleBlockTitle: '🌸 Proteção de Ciclo Ativa',
    cycleBlockBody: 'A pausa do ciclo está ativa para proteger hormônios e recuperação. OMAD e jejuns de 20h+ ficam pausados sem perder sua sequência.',
    recoveryPauseBlockTitle: '🌿 Pausa de Recuperação Ativa',
    recoveryPauseBlockBody: 'Com a pausa de recuperação ativa, jejuns OMAD e 20h+ ficam suspensos para restaurar sua energia.',
    consecutiveRecoveryBannerTitle: '🌿 Sugestão: Dia Leve 16:8 ou Descanso',
    consecutiveRecoveryBannerBodyTpl: 'Você concluiu {0} jejuns longos (22h+) recentemente. Hoje prefira um ritmo 16:8/18:6 ou descanso.',
    emergencyStopTitle: '🩺 Ouça Seu Corpo · Parar com Segurança',
    emergencyStopBody: 'Parar cedo não tem penalidade:\n1. Encerre o cronômetro agora.\n2. Beba água com eletrólitos e faça um lanche leve.\n3. Procure médico se tontura ou palpitação persistir.',
    emergencyStopSaveBtn: 'Encerrar e Salvar',
    emergencyStopDiscardBtn: 'Descartar Jejum',
    settingsSafetyRowLabel: '🛡️ Segurança e Suporte',
    settingsSafetyRowValue: 'Guias e Ajuda',
    settingsSafetyAlertBody: 'Não indicado para <18 anos, gravidez/amamentação, transtornos alimentares, baixo peso, diabetes ou medicação sem médico.\n\nPare ao sentir tontura ou mal-estar e busque ajuda médica se persistir.\n\nIsenção legal: Apenas informativo, não é conselho médico. Você assume voluntariamente todos os riscos (OMAD / 24h); o app e desenvolvedores não se responsabilizam nos limites da lei.\n\nApoio: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Redefinir',
    liabilityTitle: '⚖️ Isenção de Responsabilidade e Riscos',
    liabilityBody: 'OMAD (23:1) e 24h+ trazem riscos elevados (eletrólitos, tontura, hipoglicemia ou desconforto na realimentação). NoonFast é apenas um registro de bem-estar, não conselho médico. Ao continuar, você assume todos os riscos pessoais à saúde nos limites permitidos por lei.',
    liabilityCheckbox: 'Entendo que não é conselho médico, assumo os riscos de OMAD / 24h e aceito a isenção de responsabilidade.',
    shortDisclaimerFoot: '⚖️ Apenas informativo, não é conselho médico; uso por sua conta e risco.',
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
      'Per tutelare i principianti, OMAD (23:1) e 24h si sbloccano gratis raggiungendo uno di questi:\n• 100 giorni di digiuno ({1}/100g)\n• OPPURE 130h di meditazione ({0}/130h)',
    gateProgressTpl: '🔒 Sblocco gratis: 🌙 {1}/100g o 🧘 {0}/130h',
    cycleBlockTitle: '🌸 Protezione Ciclo Attiva',
    cycleBlockBody: 'La pausa ciclo tutela ormoni e recupero. OMAD e digiuni 20h+ sono sospesi mentre la tua serie resta al sicuro.',
    recoveryPauseBlockTitle: '🌿 Pausa Recupero Attiva',
    recoveryPauseBlockBody: 'Con la pausa recupero attiva, OMAD e digiuni 20h+ sono sospesi per recuperare energia con calma.',
    consecutiveRecoveryBannerTitle: '🌿 Suggerimento: Giorno 16:8 o Riposo',
    consecutiveRecoveryBannerBodyTpl: 'Hai completato {0} digiuni lunghi (22h+) di recente. Oggi considera 16:8/18:6 o un giorno di riposo.',
    emergencyStopTitle: '🩺 Ascolta il Corpo · Stop Sicuro',
    emergencyStopBody: 'Fermarsi prima non comporta penalità:\n1. Ferma subito il timer.\n2. Bevi acqua ed elettroliti e fai uno spuntino leggero.\n3. Consulta un medico se capogiri o palpitazioni persistono.',
    emergencyStopSaveBtn: 'Termina e Salva',
    emergencyStopDiscardBtn: 'Scarta Digiuno',
    settingsSafetyRowLabel: '🛡️ Sicurezza e Supporto',
    settingsSafetyRowValue: 'Linee Guida e Aiuto',
    settingsSafetyAlertBody: 'Non consigliato sotto i 18 anni, gravidanza/allattamento, disturbi alimentari, sottopeso, diabete o farmaci senza medico.\n\nIn caso di malessere interrompi subito e rivolgiti al medico se persiste.\n\nNota legale: Solo informativo, non parere medico. Ti assumi volontariamente ogni rischio (OMAD / 24h); app e sviluppatori declinano ogni responsabilità nei limiti di legge.\n\nSupporto: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Reimposta',
    liabilityTitle: '⚖️ Esclusione di Responsabilità e Rischi',
    liabilityBody: 'OMAD (23:1) e 24h+ comportano rischi maggiori (elettroliti, capogiri, ipoglicemia o disagi alla ripresa). NoonFast è un diario informativo e non sostituisce il medico. Proseguendo accetti volontariamente ogni rischio personale per la salute nei limiti di legge.',
    liabilityCheckbox: 'Comprendo che non è parere medico, mi assumo tutti i rischi di OMAD / 24h e accetto il disclaimer legale.',
    shortDisclaimerFoot: '⚖️ Solo informativo, non parere medico; a tuo rischio, fermati se ti senti male.',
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
      'Для безопасности новичков OMAD (23:1) и 24 ч открываются бесплатно при достижении любого условия:\n• 100 дн. поста ({1}/100 дн.)\n• ИЛИ 130 ч медитации ({0}/130 ч)',
    gateProgressTpl: '🔒 Бесплатный доступ: 🌙 {1}/100 дн. или 🧘 {0}/130 ч',
    cycleBlockTitle: '🌸 Защита цикла активна',
    cycleBlockBody: 'Во время паузы цикла OMAD и посты 20 ч+ приостановлены для бережного восстановления. Серия сохраняется.',
    recoveryPauseBlockTitle: '🌿 Активна пауза восстановления',
    recoveryPauseBlockBody: 'Во время паузы восстановления OMAD и посты 20 ч+ временно недоступны — сначала восстановите силы.',
    consecutiveRecoveryBannerTitle: '🌿 Рекомендуем мягкий день 16:8 или отдых',
    consecutiveRecoveryBannerBodyTpl: 'Недавно вы завершили {0} длительных постов (22 ч+). Сегодня лучше выбрать 16:8/18:6 или день отдыха.',
    emergencyStopTitle: '🩺 Слушайте тело · Безопасная остановка',
    emergencyStopBody: 'Раннее завершение без штрафов:\n1. Остановите таймер сейчас.\n2. Выпейте воду с электролитами и легко перекусите.\n3. Обратитесь к врачу при сохранении головокружения или сердцебиения.',
    emergencyStopSaveBtn: 'Завершить и сохранить',
    emergencyStopDiscardBtn: 'Отменить пост',
    settingsSafetyRowLabel: '🛡️ Безопасность и поддержка',
    settingsSafetyRowValue: 'Памятка и помощь',
    settingsSafetyAlertBody: 'Не рекомендуется до 18 лет, при беременности/кормлении, РПП, дефиците веса, диабете, низком давлении и приёме лекарств без врача.\n\nПри недомогании сразу остановитесь и обратитесь к врачу.\n\nОтказ от ответственности: не является мед. советом. Вы добровольно принимаете все риски (OMAD / 24 ч); разработчики не несут ответственности в пределах закона.\n\nПоддержка: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Сбросить',
    liabilityTitle: '⚖️ Отказ от ответственности и принятие рисков',
    liabilityBody: 'OMAD (23:1) и пост 24 ч+ несут повышенные риски (потеря электролитов, головокружение, гипогликемия, дискомфорт при выходе). NoonFast — информационный дневник, не мед. совет. Продолжая, вы принимаете все риски для здоровья на себя в пределах закона.',
    liabilityCheckbox: 'Понимаю, что это не мед. совет, принимаю все риски OMAD / 24 ч и согласен с отказом от ответственности.',
    shortDisclaimerFoot: '⚖️ Информационный дневник, не мед. совет; на свой страх и риск, остановитесь при недомогании.',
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
      'لحماية المبتدئين، يُفتح OMAD (23:1) و24 ساعة مجاناً عند بلوغ أي من الشرطين:\n• 100 يوم صيام ({1}/100 ي)\n• أو 130 ساعة تأمل ({0}/130 س)',
    gateProgressTpl: '🔒 فتح مجاني: 🌙 {1}/100 ي أو 🧘 {0}/130 س',
    cycleBlockTitle: '🌸 حماية الدورة الشهرية نشطة',
    cycleBlockBody: 'تم إيقاف OMAD والصيام لأكثر من 20 ساعة مؤقتاً لحماية توازنك الهرموني مع بقاء سلسلتك محمية.',
    recoveryPauseBlockTitle: '🌿 فترة راحة واستشفاء نشطة',
    recoveryPauseBlockBody: 'تم إيقاف OMAD والصيام لأكثر من 20 ساعة مؤقتاً لاستعادة طاقتك بلطف وتوازن.',
    consecutiveRecoveryBannerTitle: '🌿 نقترح اليوم نظام 16:8 أو راحة',
    consecutiveRecoveryBannerBodyTpl: 'أتممت مؤخراً {0} جلسات صيام طويل (22+ س). جرّب اليوم 16:8/18:6 أو يوم راحة لدعم توازنك.',
    emergencyStopTitle: '🩺 استمع لجسدك · إيقاف آمن فوري',
    emergencyStopBody: 'لا توجد أي عقوبة عند التوقف المبكر:\n1. أنهِ المؤقّت الآن.\n2. اشرب ماءً وأملاحاً معدنية وتناول وجبة خفيفة.\n3. راجع الطبيب إن استمرت الدوخة أو الخفقان.',
    emergencyStopSaveBtn: 'إنهاء آمن وحفظ',
    emergencyStopDiscardBtn: 'إلغاء الصيام',
    settingsSafetyRowLabel: '🛡️ إرشادات السلامة والدعم',
    settingsSafetyRowValue: 'الموانع والمساعدة',
    settingsSafetyAlertBody: 'لا يُنصح به لدون 18 أو الحامل/المرضع أو اضطرابات الأكل أو نقص الوزن أو السكري أو الأدوية دون طبيب.\n\nعند الدوار أو الخفقان توقف فوراً واطلب الرعاية الطبية إن استمرت الأعراض.\n\nإخلاء المسؤولية: أداة معلوماتية فقط وليست نصيحة طبية. تتحمّل طوعاً كافة مخاطر الصيام (بما في ذلك OMAD / 24 ساعة) ولا يتحمل المطورون أي مسؤولية قانونية بالقدر المسموح نظاماً.\n\nالدعم: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'إعادة ضبط',
    liabilityTitle: '⚖️ إخلاء المسؤولية وتحمل المخاطر',
    liabilityBody: 'يحمل OMAD (23:1) والصيام 24+ ساعة مخاطر أعلى مثل فقدان الأملاح والدوخة وهبوط السكر واضطراب العودة للأكل. تطبيق NoonFast أداة تتبّع معلوماتية فقط وليس نصيحة طبية؛ بالمتابعة فإنك تتحمل كامل المخاطر الصحية طوعاً وتُعفي التطبيق والمطورين من المسؤولية بالقدر الذي يسمح به القانون.',
    liabilityCheckbox: 'أفهم أن هذه ليست نصيحة طبية، وأتحمل طوعاً كافة مخاطر OMAD / 24 ساعة وأوافق على إخلاء المسؤولية.',
    shortDisclaimerFoot: '⚖️ للمعلومات فقط وليست نصيحة طبية؛ المسؤولية شخصية وتوقف عند التعب.',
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
      'नए उपयोगकर्ताओं की सुरक्षा हेतु OMAD (23:1) और 24h इनमें से कोई एक लक्ष्य पूरा होने पर निःशुल्क खुलते हैं:\n• 100 दिन उपवास ({1}/100 दि)\n• या 130 घंटे ध्यान ({0}/130h)',
    gateProgressTpl: '🔒 निःशुल्क अनलॉक: 🌙 {1}/100 दि या 🧘 {0}/130h',
    cycleBlockTitle: '🌸 चक्र विश्राम सुरक्षा सक्रिय',
    cycleBlockBody: 'हार्मोन व विश्राम की सुरक्षा हेतु अभी OMAD और 20h+ उपवास रोके गए हैं। आपकी स्ट्रीक सुरक्षित है।',
    recoveryPauseBlockTitle: '🌿 स्वास्थ्य विश्राम विराम सक्रिय',
    recoveryPauseBlockBody: 'विश्राम विराम सक्रिय होने से OMAD और 20h+ उपवास अस्थायी रूप से रोके गए हैं। पहले ऊर्जा लौटने दें।',
    consecutiveRecoveryBannerTitle: '🌿 आज 16:8 या विश्राम दिवस का सुझाव',
    consecutiveRecoveryBannerBodyTpl: 'आपने हाल ही में {0} लंबे उपवास (22h+) पूरे किए हैं। आज 16:8/18:6 या विश्राम दिवस चुनें।',
    emergencyStopTitle: '🩺 शरीर की सुनें · तुरंत सुरक्षित रोकें',
    emergencyStopBody: 'पहले रोकने पर कोई दंड नहीं:\n1. टाइमर अभी बंद करें।\n2. पानी व इलेक्ट्रोलाइट्स लें और हल्का भोजन करें।\n3. चक्कर या धड़कन बनी रहे तो डॉक्टर से मिलें।',
    emergencyStopSaveBtn: 'सुरक्षित रोकें व सहेजें',
    emergencyStopDiscardBtn: 'उपवास रद्द करें',
    settingsSafetyRowLabel: '🛡️ सुरक्षा नियम व सहायता',
    settingsSafetyRowValue: 'गाइड व मदद देखें',
    settingsSafetyAlertBody: '18 से कम, गर्भवती/स्तनपान, खाने के विकार, कम वजन, मधुमेह या बिना डॉक्टर दवा वालों के लिए उपयुक्त नहीं।\n\nचक्कर या अस्वस्थता पर तुरंत रोकें और ज़रूरत हो तो डॉक्टर से संपर्क करें।\n\nकानूनी अस्वीकरण: यह केवल सूचनात्मक ट्रैकर है, चिकित्सीय सलाह नहीं। OMAD/24h के सभी जोखिम आपके अपने होंगे और कानून की सीमा में ऐप/डेवलपर उत्तरदायी नहीं होंगे।\n\nसहायता: nationaleatingdisorders.org।',
    settingsSafetyResetBtn: 'रीसेट करें',
    liabilityTitle: '⚖️ कानूनी अस्वीकरण व जोखिम स्वीकृति',
    liabilityBody: 'OMAD (23:1) व 24h+ उपवास में इलेक्ट्रोलाइट कमी, चक्कर, कम शुगर व रीफ़ीड असुविधा का जोखिम अधिक होता है। NoonFast केवल सूचनात्मक उपकरण है, चिकित्सीय सलाह नहीं। आगे बढ़ने पर आप सभी स्वास्थ्य जोखिम स्वेच्छा से स्वीकार करते हैं।',
    liabilityCheckbox: 'मैं समझता/समझती हूँ कि यह चिकित्सीय सलाह नहीं है और OMAD / 24h उपवास के सभी जोखिम स्वेच्छा से स्वीकार करता/करती हूँ।',
    shortDisclaimerFoot: '⚖️ केवल सूचनात्मक, चिकित्सीय सलाह नहीं; जोखिम स्वयं का, असहज होने पर तुरंत रोकें।',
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
      'เพื่อป้องกันผู้เริ่มต้นอดอาหารหนักเกินไป OMAD (23:1) และ 24 ชม. จะปลดล็อกฟรีเมื่อครบข้อใดข้อหนึ่ง:\n• อดอาหารสะสม 100 วัน ({1}/100 วัน)\n• หรือทำสมาธิสะสม 130 ชม. ({0}/130 ชม.)',
    gateProgressTpl: '🔒 ปลดล็อกฟรี: 🌙 {1}/100 วัน หรือ 🧘 {0}/130 ชม.',
    cycleBlockTitle: '🌸 เปิดการปกป้องช่วงรอบเดือนแล้ว',
    cycleBlockBody: 'หยุดใช้ OMAD และการอด 20 ชม.+ ชั่วคราวเพื่อดูแลฮอร์โมนและการพักฟื้น โดยสถิติต่อเนื่องยังปลอดภัยดี',
    recoveryPauseBlockTitle: '🌿 ช่วงพักฟื้นร่างกายทำงานอยู่',
    recoveryPauseBlockBody: 'ระบบพัก OMAD และการอด 20 ชม.+ ชั่วคราว เพื่อให้ร่างกายฟื้นพลังอย่างอ่อนโยน',
    consecutiveRecoveryBannerTitle: '🌿 แนะนำวันผ่อนคลาย 16:8 หรือวันพักวันนี้',
    consecutiveRecoveryBannerBodyTpl: 'คุณเพิ่งอดอาหารนาน (22 ชม.+) ครบ {0} ครั้ง ลองสลับเป็น 16:8/18:6 หรือวันพักเพื่อรักษาสมดุล',
    emergencyStopTitle: '🩺 ฟังเสียงร่างกาย · หยุดอย่างปลอดภัย',
    emergencyStopBody: 'การหยุดก่อนกำหนดไม่มีบทลงโทษ:\n1. หยุดตัวจับเวลาทันที\n2. ดื่มน้ำและเกลือแร่พร้อมทานของว่างอ่อนๆ\n3. หากยังเวียนหัวหรือใจสั่นให้พบแพทย์ทันที',
    emergencyStopSaveBtn: 'หยุดปลอดภัยและบันทึก',
    emergencyStopDiscardBtn: 'ยกเลิกครั้งนี้',
    settingsSafetyRowLabel: '🛡️ กฎความปลอดภัยและการช่วยเหลือ',
    settingsSafetyRowValue: 'ดูคำแนะนำ',
    settingsSafetyAlertBody: 'ไม่เหมาะสำหรับผู้ที่อายุต่ำกว่า 18 ตั้งครรภ์/ให้นมบุตร ประวัติการกินผิดปกติ น้ำหนักน้อย เบาหวาน หรือใช้ยาไม่ปรึกษาแพทย์\n\nหากเวียนหัวหรือใจสั่นให้หยุดทันทีและพบแพทย์เมื่ออาการไม่ดีขึ้น\n\nข้อจำกัดความรับผิด: แอปนี้เป็นเพียงเครื่องมือบันทึกข้อมูล ไม่ใช่คำแนะนำทางการแพทย์ ผู้ใช้ยอมรับความเสี่ยงจาก OMAD/24 ชม. ด้วยตนเองทั้งหมด\n\nความช่วยเหลือ: nationaleatingdisorders.org',
    settingsSafetyResetBtn: 'รีเซ็ต',
    liabilityTitle: '⚖️ ข้อจำกัดความรับผิดและการยอมรับความเสี่ยง',
    liabilityBody: 'OMAD (23:1) และการอดอาหาร 24 ชม.+ มีความเสี่ยงสูงขึ้น เช่น ขาดเกลือแร่ เวียนหัว น้ำตาลต่ำ หรือไม่สบายท้องหลังทานอาหาร NoonFast เป็นเพียงเครื่องมือติดตามข้อมูล ไม่ใช่คำแนะนำทางการแพทย์ หากดำเนินการต่อถือว่าคุณยอมรับความเสี่ยงด้านสุขภาพด้วยตนเองทั้งหมด',
    liabilityCheckbox: 'ฉันเข้าใจว่าไม่ใช่คำแนะนำทางการแพทย์ และยอมรับความเสี่ยงของ OMAD / 24 ชม. ด้วยตนเองทั้งหมด',
    shortDisclaimerFoot: '⚖️ บันทึกข้อมูลเท่านั้น ไม่ใช่คำแนะนำแพทย์ รับความเสี่ยงเองและหยุดเมื่อไม่สบาย',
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
      'Để bảo vệ người mới khỏi nhịn quá sức, OMAD (23:1) và 24h mở miễn phí khi đạt một trong hai mốc:\n• 100 ngày nhịn ăn ({1}/100n)\n• Hoặc 130 giờ thiền ({0}/130h)',
    gateProgressTpl: '🔒 Mở miễn phí: 🌙 {1}/100n hoặc 🧘 {0}/130h',
    cycleBlockTitle: '🌸 Đang Bảo Vệ Kỳ Kinh Nguyệt',
    cycleBlockBody: 'Đã tạm dừng OMAD và nhịn 20h+ để bảo vệ nội tiết và sức khoẻ. Chuỗi ngày của bạn vẫn được giữ nguyên.',
    recoveryPauseBlockTitle: '🌿 Đang Trong Kỳ Phục Hồi',
    recoveryPauseBlockBody: 'Đã tạm khoá OMAD và nhịn 20h+ để cơ thể có thời gian nạp lại năng lượng nhẹ nhàng.',
    consecutiveRecoveryBannerTitle: '🌿 Gợi ý: Hôm nay nên chọn 16:8 hoặc nghỉ ngơi',
    consecutiveRecoveryBannerBodyTpl: 'Bạn vừa hoàn thành {0} lần nhịn dài (22h+). Hãy cân nhắc ngày 16:8/18:6 hoặc nghỉ để giữ cân bằng.',
    emergencyStopTitle: '🩺 Lắng Nghe Cơ Thể · Dừng An Toàn',
    emergencyStopBody: 'Dừng sớm không hề bị phạt:\n1. Dừng bộ đếm ngay.\n2. Uống nước điện giải và ăn nhẹ cân bằng.\n3. Đi khám ngay nếu chóng mặt hoặc hồi hộp kéo dài.',
    emergencyStopSaveBtn: 'Dừng An Toàn & Lưu',
    emergencyStopDiscardBtn: 'Huỷ Phiên Này',
    settingsSafetyRowLabel: '🛡️ An Toàn & Hỗ Trợ',
    settingsSafetyRowValue: 'Xem Hướng Dẫn',
    settingsSafetyAlertBody: 'Không dùng cho người dưới 18 tuổi, mang thai/cho con bú, rối loạn ăn uống, thiếu cân, tiểu đường hay dùng thuốc tự ý.\n\nNếu chóng mặt hoặc mệt lả, dừng ngay và đi khám khi cần.\n\nMiễn trừ trách nhiệm: Chỉ là công cụ theo dõi thông tin, không phải lời khuyên y tế. Bạn tự nguyện chịu mọi rủi ro khi thực hiện OMAD / 24h.\n\nHỗ trợ: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Đặt lại',
    liabilityTitle: '⚖️ Tuyên Bố Miễn Trừ & Tự Chịu Rủi Ro',
    liabilityBody: 'OMAD (23:1) và nhịn ăn 24h+ có rủi ro cao hơn (mất điện giải, chóng mặt, hạ đường huyết, khó chịu khi ăn lại). NoonFast chỉ là sổ theo dõi lối sống, không phải lời khuyên y khoa. Khi tiếp tục, bạn tự nguyện chấp nhận mọi rủi ro sức khoẻ và miễn trừ trách nhiệm cho nhà phát triển trong phạm vi pháp luật cho phép.',
    liabilityCheckbox: 'Tôi hiểu đây không phải lời khuyên y tế, tự nguyện chịu mọi rủi ro của OMAD / 24h và đồng ý miễn trừ trách nhiệm.',
    shortDisclaimerFoot: '⚖️ Chỉ mang tính tham khảo, không phải y khoa; tự chịu rủi ro và dừng nếu mệt.',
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
      'Untuk melindungi pemula, OMAD (23:1) dan 24 jam terbuka gratis saat mencapai salah satunya:\n• 100 hari puasa ({1}/100h)\n• Atau 130 jam meditasi ({0}/130j)',
    gateProgressTpl: '🔒 Buka gratis: 🌙 {1}/100h atau 🧘 {0}/130j',
    cycleBlockTitle: '🌸 Perlindungan Siklus Aktif',
    cycleBlockBody: 'OMAD dan puasa 20j+ dijeda sementara demi menjaga hormon & pemulihanmu. Rekor harianmu tetap aman.',
    recoveryPauseBlockTitle: '🌿 Jeda Pemulihan Aktif',
    recoveryPauseBlockBody: 'Saat jeda pemulihan aktif, OMAD dan puasa 20j+ dijeda agar tubuhmu kembali bertenaga.',
    consecutiveRecoveryBannerTitle: '🌿 Saran: Hari 16:8 atau Istirahat Hari Ini',
    consecutiveRecoveryBannerBodyTpl: 'Kamu baru menyelesaikan {0} puasa panjang (22j+). Pertimbangkan 16:8/18:6 atau istirahat hari ini.',
    emergencyStopTitle: '🩺 Dengarkan Tubuh · Berhenti Aman',
    emergencyStopBody: 'Berhenti lebih awal tanpa penalti:\n1. Hentikan timer sekarang.\n2. Minum air & elektrolit serta camilan lembut.\n3. Cari bantuan medis bila pusing atau berdebar berlanjut.',
    emergencyStopSaveBtn: 'Hentikan Aman & Simpan',
    emergencyStopDiscardBtn: 'Buang Puasa',
    settingsSafetyRowLabel: '🛡️ Keamanan & Dukungan',
    settingsSafetyRowValue: 'Panduan & Bantuan',
    settingsSafetyAlertBody: 'Tidak disarankan untuk usia <18, hamil/menyusui, gangguan makan, berat kurang, diabetes, atau obat tanpa dokter.\n\nBerhenti segera bila pusing atau mual berat dan periksa ke dokter bila berlanjut.\n\nPenafian hukum: Hanya pelacak informasi, bukan saran medis. Kamu secara sukarela menanggung semua risiko puasa (termasuk OMAD / 24j) sejauh diizinkan hukum.\n\nDukungan: nationaleatingdisorders.org.',
    settingsSafetyResetBtn: 'Atur ulang',
    liabilityTitle: '⚖️ Penafian Hukum & Tanggung Jawab Risiko',
    liabilityBody: 'OMAD (23:1) dan puasa 24j+ membawa risiko lebih tinggi (kekurangan elektrolit, pusing, gula darah rendah, ketidaknyamanan saat makan kembali). NoonFast hanya pelacak informasi gaya hidup, bukan alat atau saran medis. Dengan melanjutkan, kamu menanggung semua risiko kesehatan secara sukarela sejauh diizinkan hukum.',
    liabilityCheckbox: 'Saya memahami ini bukan saran medis, menanggung semua risiko OMAD / 24j secara sukarela, dan menyetujui penafian hukum.',
    shortDisclaimerFoot: '⚖️ Hanya informasi, bukan saran medis; risiko sendiri & berhenti bila tidak enak badan.',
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
    formatConsecutiveRecoveryBody: (count: number) =>
      entry.consecutiveRecoveryBannerBodyTpl.split('{0}').join(String(count)),
  };
}
