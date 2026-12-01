import type { MeditationGuideStage } from './meditationModes';

export type CantongqiFirePhase = 'advance_yang' | 'bathe_stillness' | 'retreat_yin';
export type CantongqiCycleHalf = 'morning_zhun' | 'evening_meng';
export type CantongqiSoundId = 'rain' | 'ocean' | 'insects' | 'birds';
export type CantongqiDailyAnchorId = 'morning_zhun' | 'noon_gou' | 'dusk_bath' | 'night_seal';

export interface CantongqiSlot {
  shichenIndex: number; // 0=子..11=亥
  branchZh: string;
  branchEn: string;
  branchEs: string;
  range: string;
  hexagramSymbol: string;
  hexagramZh: string;
  hexagramEn: string;
  hexagramEs: string;
  yangLines: number; // 0..6
  firePhase: CantongqiFirePhase;
  cycleHalf: CantongqiCycleHalf;
  recommendedMin: number;
  recommendedSound: CantongqiSoundId;
  breathZh: string;
  breathEn: string;
  breathEs: string;
  focusPointZh: string;
  focusPointEn: string;
  focusPointEs: string;
  classicQuoteZh: string;
  classicQuoteEn: string;
  classicQuoteEs: string;
  practiceTitleZh: string;
  practiceTitleEn: string;
  practiceTitleEs: string;
  practiceSummaryZh: string;
  practiceSummaryEn: string;
  practiceSummaryEs: string;
  modernBridgeZh: string;
  modernBridgeEn: string;
  modernBridgeEs: string;
  femaleGentleNoteZh: string;
  femaleGentleNoteEn: string;
  femaleGentleNoteEs: string;
  stages: MeditationGuideStage[];
}

export interface CantongqiDailyAnchor {
  id: CantongqiDailyAnchorId;
  shichenIndices: number[];
  defaultShichenIndex: number;
  icon: string;
  timeWindow: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  subtitleZh: string;
  subtitleEn: string;
  subtitleEs: string;
}

export interface CantongqiPrincipleCard {
  id: string;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  summaryZh: string;
  summaryEn: string;
  summaryEs: string;
}

export const CANTONGQI_DAILY_LOG_KEY = '@guowu_cantongqi_daily_log';

export const FIRE_PHASE_META: Record<
  CantongqiFirePhase,
  {
    color: string;
    icon: string;
    labelZh: string;
    labelEn: string;
    labelEs: string;
    shortRuleZh: string;
    shortRuleEn: string;
    shortRuleEs: string;
  }
> = {
  advance_yang: {
    color: '#C86D2D',
    icon: '🔥',
    labelZh: '进阳火 · 文火温养',
    labelEn: 'Advance Yang · Warm Rise',
    labelEs: 'Avance Yang · Fuego Suave',
    shortRuleZh: '顺应生发之机，绵绵细息轻聚神气',
    shortRuleEn: 'Gently kindle clarity with unhurried nasal breathing',
    shortRuleEs: 'Aviva la claridad con respiración nasal suave y continua',
  },
  bathe_stillness: {
    color: '#2A8C72',
    icon: '🌊',
    labelZh: '卯酉沐浴 · 停火涤尘',
    labelEn: 'Solar Bathing · Equilibrium',
    labelEs: 'Baño Solar · Equilibrio',
    shortRuleZh: '阴阳相半停炉温养，勿强催促，只做清净观照',
    shortRuleEn: 'Equinox balance point: pause effort and bathe awareness in calm stillness',
    shortRuleEs: 'Punto de equilibrio: detén el esfuerzo y reposa en calma serena',
  },
  retreat_yin: {
    color: '#3E689A',
    icon: '💧',
    labelZh: '退阴符 · 收敛安神',
    labelEn: 'Retreat Yin · Cool Descent',
    labelEs: 'Retiro Yin · Descenso Sereno',
    shortRuleZh: '长呼降火收敛心神，外境渐退归于宁静',
    shortRuleEn: 'Lengthen exhales to cool tension and settle attention inward',
    shortRuleEs: 'Alarga la exhalación para calmar y recoger la mente hacia dentro',
  },
};

const buildCantongqiStages = (opts: {
  firePhase: CantongqiFirePhase;
  branchZh: string;
  branchEn: string;
  branchEs: string;
  hexagramZh: string;
  hexagramEn: string;
  hexagramEs: string;
  breathZh: string;
  breathEn: string;
  breathEs: string;
  focusZh: string;
  focusEn: string;
  focusEs: string;
  actionZh: string;
  actionEn: string;
  actionEs: string;
}): MeditationGuideStage[] => {
  if (opts.firePhase === 'advance_yang') {
    return [
      {
        id: 'zhun_settle',
        startRatio: 0,
        endRatio: 0.25,
        icon: '🪑',
        shortZh: '调身入炉',
        shortEn: 'Settle',
        shortEs: 'Postura',
        titleZh: `调身正脊 · 立${opts.hexagramZh}鼎基`,
        titleEn: `Align Spine · ${opts.hexagramEn}`,
        titleEs: `Alinear Postura · ${opts.hexagramEs}`,
        guidanceZh: `${opts.branchZh}顺应阳气初生或渐旺之机。轻竖脊柱、垂肩松胯，含光默默，不急于求效。`,
        guidanceEn: `At ${opts.branchEn}, align your spine gently, drop shoulders, and close eyes softly without forcing any sensation.`,
        guidanceEs: `En ${opts.branchEs}, endereza la columna suavemente, suelta los hombros y cierra los ojos sin forzar nada.`,
      },
      {
        id: 'advance_breath',
        startRatio: 0.25,
        endRatio: 0.6,
        icon: '🔥',
        shortZh: '文火进气',
        shortEn: 'Warm Breath',
        shortEs: 'Respirar',
        titleZh: `进阳火 · ${opts.breathZh}`,
        titleEn: `Advance Yang · ${opts.breathEn}`,
        titleEs: `Avance Yang · ${opts.breathEs}`,
        guidanceZh: `行「文火」细息：吸气绵长柔和，如春风拂水；${opts.actionZh}`,
        guidanceEn: `Use soft, steady nasal breaths like a gentle pilot flame: ${opts.actionEn}`,
        guidanceEs: `Usa una respiración nasal suave y constante: ${opts.actionEs}`,
      },
      {
        id: 'nurture_core',
        startRatio: 0.6,
        endRatio: 0.85,
        icon: '☯️',
        shortZh: '意守温养',
        shortEn: 'Nurture',
        shortEs: 'Nutrir',
        titleZh: `神气相抱 · 安住${opts.focusZh}`,
        titleEn: `Rest at ${opts.focusEn}`,
        titleEs: `Reposo en ${opts.focusEs}`,
        guidanceZh: `勿忘勿助，意念若有若无安住于「${opts.focusZh}」，让清和元气自然充盈脏腑。`,
        guidanceEn: `Rest light, effortless attention at ${opts.focusEn}. Neither strain nor drift away.`,
        guidanceEs: `Mantén una atención ligera y sin tensión en ${opts.focusEs}, sin esforzarte ni dispersarte.`,
      },
      {
        id: 'seal_yang',
        startRatio: 0.85,
        endRatio: 1.0,
        icon: '🌅',
        shortZh: '收功行道',
        shortEn: 'Carry Calm',
        shortEs: 'Integrar',
        titleZh: '收功散郁 · 从容入世',
        titleEn: 'Seal & Step Forward',
        titleEs: 'Sellar y Continuar',
        guidanceZh: '鸣钟后深吸一口清气、轻搓掌面，将这份不躁不倦的阳和定力带入接下来的行动。',
        guidanceEn: 'At the closing bell, warm your hands over your face and bring steady vitality into your next task.',
        guidanceEs: 'Al sonar la campana, frota tus manos sobre el rostro y lleva esta claridad serena a tu siguiente actividad.',
      },
    ];
  }

  if (opts.firePhase === 'bathe_stillness') {
    return [
      {
        id: 'bath_stop',
        startRatio: 0,
        endRatio: 0.25,
        icon: '🪑',
        shortZh: '停炉歇心',
        shortEn: 'Pause Effort',
        shortEs: 'Pausar',
        titleZh: `卯酉沐浴 · ${opts.hexagramZh}平调`,
        titleEn: `Solar Bathing · ${opts.hexagramEn}`,
        titleEs: `Baño Solar · ${opts.hexagramEs}`,
        guidanceZh: `《参同契》云「卯酉沐浴」。此时昼夜阴阳交半，放下一切进退掌控，只做如实坐忘。`,
        guidanceEn: `In Cantongqi, ${opts.branchEn} is a sacred bathing pause between light and dark. Release all breath control.`,
        guidanceEs: `En ${opts.branchEs}, el cuerpo cruza el punto de equilibrio. Suelta todo control y descansa sentado.`,
      },
      {
        id: 'bath_wash',
        startRatio: 0.25,
        endRatio: 0.6,
        icon: '🌊',
        shortZh: '涤尘清心',
        shortEn: 'Wash Mind',
        shortEs: 'Limpiar',
        titleZh: `停火温养 · ${opts.breathZh}`,
        titleEn: `Soft Rinse · ${opts.breathEn}`,
        titleEs: `Calma Suave · ${opts.breathEs}`,
        guidanceZh: `倾听自然水流或海潮声，任呼吸自行出入。${opts.actionZh}`,
        guidanceEn: `Listen to natural water or ocean waves while breath flows by itself: ${opts.actionEn}`,
        guidanceEs: `Escucha las olas o el agua mientras respiras sin esfuerzo: ${opts.actionEs}`,
      },
      {
        id: 'bath_center',
        startRatio: 0.6,
        endRatio: 0.85,
        icon: '⚖️',
        shortZh: '中平守一',
        shortEn: 'Equilibrium',
        shortEs: 'Equilibrio',
        titleZh: `洗心退藏 · 归于${opts.focusZh}`,
        titleEn: `Center in ${opts.focusEn}`,
        titleEs: `Centrarse en ${opts.focusEs}`,
        guidanceZh: `如春水澄澈，既不昏沉也不亢奋。把注意力柔和放回「${opts.focusZh}」。`,
        guidanceEn: `Like clear spring water—neither drowsy nor agitated—rest lightly inside ${opts.focusEn}.`,
        guidanceEs: `Como agua clara de manantial, sin somnolencia ni prisa, reposa suavemente en ${opts.focusEs}.`,
      },
      {
        id: 'bath_close',
        startRatio: 0.85,
        endRatio: 1.0,
        icon: '🪷',
        shortZh: '温润收功',
        shortEn: 'Complete',
        shortEs: 'Cierre',
        titleZh: '沐浴圆满 · 气平神宁',
        titleEn: 'Balanced & Renewed',
        titleEs: 'Renovado en Calma',
        guidanceZh: '钟声起时先吞咽生津三次，再缓缓睁眼。此时过渡最忌急躁，起身宜缓。',
        guidanceEn: 'When the bell sounds, take two unhurried breaths and open your eyes slowly, preserving equilibrium.',
        guidanceEs: 'Al sonar la campana, respira dos veces con calma y abre los ojos despacio.',
      },
    ];
  }

  return [
    {
      id: 'yin_collect',
      startRatio: 0,
      endRatio: 0.25,
      icon: '🪑',
      shortZh: '收神敛迹',
      shortEn: 'Collect',
      shortEs: 'Recoger',
      titleZh: `日入晦藏 · 观${opts.hexagramZh}象`,
      titleEn: `Cool & Collect · ${opts.hexagramEn}`,
      titleEs: `Recogerse · ${opts.hexagramEs}`,
      guidanceZh: `${opts.branchZh}阴气渐长、阳气当藏。从外务与思虑中抽身收回，「含光默默」安静入坐。`,
      guidanceEn: `At ${opts.branchEn}, external energy winds down. Withdraw attention from tasks and screens into quiet stillness.`,
      guidanceEs: `En ${opts.branchEs}, la energía se recoge. Retira la mente de tareas y preocupaciones hacia la quietud.`,
    },
    {
      id: 'retreat_exhale',
      startRatio: 0.25,
      endRatio: 0.6,
      icon: '💧',
      shortZh: '退符长呼',
      shortEn: 'Cool Exhale',
      shortEs: 'Exhalar',
      titleZh: `退阴符 · ${opts.breathZh}`,
      titleEn: `Retreat Yin · ${opts.breathEn}`,
      titleEs: `Retiro Yin · ${opts.breathEs}`,
      guidanceZh: `重在「慢呼」而非深吸，每吐一口气就把浮火与焦虑向下送散。${opts.actionZh}`,
      guidanceEn: `Emphasize slow exhales over deep inhales, letting residual tension melt downward: ${opts.actionEn}`,
      guidanceEs: `Prioriza exhalar largo en lugar de inhalar fuerte, disolviendo la tensión hacia abajo: ${opts.actionEs}`,
    },
    {
      id: 'yin_hide',
      startRatio: 0.6,
      endRatio: 0.85,
      icon: '🌙',
      shortZh: '归根静寂',
      shortEn: 'Deep Rest',
      shortEs: 'Quietud',
      titleZh: `伏藏封固 · 静守${opts.focusZh}`,
      titleEn: `Deep Rest at ${opts.focusEn}`,
      titleEs: `Reposo en ${opts.focusEs}`,
      guidanceZh: `不念过去、不计未来，神居其室、守于「${opts.focusZh}」，让副交感神经充分修复。`,
      guidanceEn: `Let go of planning and rumination. Rest softly in ${opts.focusEn} so parasympathetic recovery deepens.`,
      guidanceEs: `Suelta la preocupación y descansa en ${opts.focusEs} para profundizar la recuperación nocturna.`,
    },
    {
      id: 'seal_night',
      startRatio: 0.85,
      endRatio: 1.0,
      icon: '🪷',
      shortZh: '安炉收功',
      shortEn: 'Seal Stillness',
      shortEs: 'Sellar',
      titleZh: '暮蒙封炉 · 归元安适',
      titleEn: 'Vessel Sealed in Peace',
      titleEs: 'Sellado en Paz',
      guidanceZh: '待钟声消融于寂静，轻抚小腹三周即可。夜间若已倦意自然，可直接熄灯安眠。',
      guidanceEn: 'As the bell fades into silence, rest your palms lightly on your lower belly for three breaths and carry peace forward.',
      guidanceEs: 'Al desvanecerse la campana, apoya las palmas suavemente en el abdomen tres respiraciones y conserva la paz.',
    },
  ];
};

export const CANTONGQI_SLOTS: CantongqiSlot[] = [
  {
    shichenIndex: 0,
    branchZh: '子时',
    branchEn: 'Zi (11 PM–1 AM)',
    branchEs: 'Zi (23–01h)',
    range: '23:00-01:00',
    hexagramSymbol: '䷗',
    hexagramZh: '地雷复 · 复卦',
    hexagramEn: 'Return (Fu · 1 Yang)',
    hexagramEs: 'Retorno (Fu · 1 Yang)',
    yangLines: 1,
    firePhase: 'advance_yang',
    cycleHalf: 'morning_zhun',
    recommendedMin: 10,
    recommendedSound: 'insects',
    breathZh: '微息 4-2-6 · 如护初阳微火',
    breathEn: 'Soft 4-2-6 breath · Protect the first spark',
    breathEs: 'Respiración suave 4-2-6',
    focusPointZh: '脐下丹田（若醒坐）或闭目静卧',
    focusPointEn: 'Lower belly warmth (seated or resting)',
    focusPointEs: 'Calor suave en bajo vientre',
    classicQuoteZh: '冬至子之半，天心无改移；一阳初动处，宜静护微芽。',
    classicQuoteEn: 'At midnight Return, the first spark of renewal stirs beneath stillness.',
    classicQuoteEs: 'A medianoche surge la primera chispa silenciosa de renovación.',
    practiceTitleZh: '一阳来复 · 静坐护萌芽（勿熬夜）',
    practiceTitleEn: 'Midnight Renewal · Protect the Quiet Spark',
    practiceTitleEs: 'Renovación Silenciosa de Medianoche',
    practiceSummaryZh: '子时一阳初生，若已卧床则深睡即是最上丹道；若尚未眠，端坐 10 分钟微息护持初阳后立即就寝。',
    practiceSummaryEn: 'If asleep, deep sleep is the highest alchemy. If still awake, sit gently for 10 minutes with whisper-soft breathing, then sleep.',
    practiceSummaryEs: 'Si ya duermes, el descanso es la mejor práctica; si estás despierto, medita 10 min con calma y ve a dormir.',
    modernBridgeZh: '对应生长激素分泌与深睡修复开启窗口，低刺激鼻息有助于心率平稳入眠。',
    modernBridgeEn: 'Aligns with early-night growth-hormone & vagal recovery; gentle nasal breathing supports deep sleep onset.',
    modernBridgeEs: 'Acompaña el pico nocturno de reparación celular y tono vagal previo al sueño profundo.',
    femaleGentleNoteZh: '女性用户若已休息，直接安眠即可；经期宜躺卧保暖，无需夜半起坐。',
    femaleGentleNoteEn: 'Female users: rest and stay warm—sleep itself completes midnight restoration.',
    femaleGentleNoteEs: 'Usuarias femeninas: dormir abrigada y sin esfuerzo ya cumple plenamente este horario.',
    stages: buildCantongqiStages({
      firePhase: 'advance_yang',
      branchZh: '子时',
      branchEn: 'Zi (11 PM–1 AM)',
      branchEs: 'Zi',
      hexagramZh: '复卦',
      hexagramEn: 'Return (Fu)',
      hexagramEs: 'Retorno',
      breathZh: '微息 4-2-6',
      breathEn: '4-2-6 whisper breath',
      breathEs: '4-2-6 suave',
      focusZh: '下丹田温润处',
      focusEn: 'soft lower core',
      focusEs: 'bajo vientre',
      actionZh: '只用一分轻柔微意暖照小腹，切忌猛吸猛提，护住一点生机即可。',
      actionEn: 'Keep awareness whisper-light at your lower belly; never force deep inhales.',
      actionEs: 'Mantén una atención sutil en el bajo vientre sin forzar la inhalación.',
    }),
  },
  {
    shichenIndex: 1,
    branchZh: '丑时',
    branchEn: 'Chou (1–3 AM)',
    branchEs: 'Chou (01–03h)',
    range: '01:00-03:00',
    hexagramSymbol: '䷒',
    hexagramZh: '地泽临 · 临卦',
    hexagramEn: 'Approach (Lin · 2 Yang)',
    hexagramEs: 'Acercamiento (Lin · 2 Yang)',
    yangLines: 2,
    firePhase: 'advance_yang',
    cycleHalf: 'morning_zhun',
    recommendedMin: 5,
    recommendedSound: 'insects',
    breathZh: '极缓腹式呼吸 4-0-6',
    breathEn: 'Slow belly breath 4-0-6',
    breathEs: 'Respiración abdominal 4-0-6',
    focusPointZh: '右胁与全身松沉',
    focusPointEn: 'Whole-body heaviness & soft ribs',
    focusPointEs: 'Relajación corporal profunda',
    classicQuoteZh: '二阳渐临长，藏血归于肝；静卧即真功，安神莫扰烟。',
    classicQuoteEn: 'Two Yang lines grow quietly in stillness while blood and liver restore.',
    classicQuoteEs: 'La energía crece en silencio mientras cuerpo e hígado se restauran.',
    practiceTitleZh: '丑时临卦 · 深眠归血即修持',
    practiceTitleEn: 'Restorative Stillness · Sleep-First Reset',
    practiceTitleEs: 'Descanso Reparador de Madrugada',
    practiceSummaryZh: '丑时肝血回流净毒，日常应安稳熟睡；若夜醒难眠，做 5 分钟慢呼松身静坐即返卧休息。',
    practiceSummaryEn: 'Meant for deep slumber; if you wake briefly, use a 5-minute soft exhale sit to dissolve racing thoughts and return to sleep.',
    practiceSummaryEs: 'Horario de sueño profundo; si despiertas, haz 5 minutos de exhalación lenta para volver a dormir.',
    modernBridgeZh: '夜间肝脏代谢与神经胶质淋巴清理高峰，松弛呼吸可降低半夜皮质醇惊醒。',
    modernBridgeEn: 'Matches peak hepatic detox and glymphatic brain clearance; slows cortisol spikes on night waking.',
    modernBridgeEs: 'Coincide con la depuración hepática nocturna y ayuda a bajar el cortisol si despiertas.',
    femaleGentleNoteZh: '此阶段以熟睡保暖为第一要义，半夜不必起身。',
    femaleGentleNoteEn: 'Deep uninterrupted rest is always prioritized over waking to sit.',
    femaleGentleNoteEs: 'El descanso continuo nocturno siempre es prioritario.',
    stages: buildCantongqiStages({
      firePhase: 'advance_yang',
      branchZh: '丑时',
      branchEn: 'Chou (1–3 AM)',
      branchEs: 'Chou',
      hexagramZh: '临卦',
      hexagramEn: 'Approach (Lin)',
      hexagramEs: 'Acercamiento',
      breathZh: '慢呼 4-0-6',
      breathEn: '4-0-6 rest breath',
      breathEs: '4-0-6 calma',
      focusZh: '全身温沉感',
      focusEn: 'calm weighted body',
      focusEs: 'cuerpo relajado',
      actionZh: '借微弱虫鸣声把注意力从杂念引回呼吸，令身心迅速松沉重入梦乡。',
      actionEn: 'Let the quiet cricket sound anchor your attention until alertness softens into rest.',
      actionEs: 'Usa el sonido nocturno para soltar pensamientos y volver al sueño tranquilo.',
    }),
  },
  {
    shichenIndex: 2,
    branchZh: '寅时',
    branchEn: 'Yin (3–5 AM)',
    branchEs: 'Yin (03–05h)',
    range: '03:00-05:00',
    hexagramSymbol: '䷊',
    hexagramZh: '地天泰 · 泰卦',
    hexagramEn: 'Peace (Tai · 3 Yang)',
    hexagramEs: 'Paz (Tai · 3 Yang)',
    yangLines: 3,
    firePhase: 'advance_yang',
    cycleHalf: 'morning_zhun',
    recommendedMin: 15,
    recommendedSound: 'birds',
    breathZh: '匀净鼻息 4-2-6 · 吞津纳清',
    breathEn: 'Crisp nasal breath 4-2-6',
    breathEs: 'Respiración nasal limpia 4-2-6',
    focusPointZh: '胸中膻中与肺系清气',
    focusPointEn: 'Open chest center & clean air',
    focusPointEs: 'Centro del pecho abierto',
    classicQuoteZh: '天地交而泰，寅时肺气先；三阳开泰候，静坐纳清天。',
    classicQuoteEn: 'Heaven and earth harmonize in Peace (Tai): three Yang lines open the lungs at dawn.',
    classicQuoteEs: 'Cielo y tierra se unen en Paz (Tai): el aliento fresco del alba despierta el cuerpo.',
    practiceTitleZh: '三阳开泰 · 黎明功课第一坐',
    practiceTitleEn: 'Dawn Harmony · Clear-Lung Sit',
    practiceTitleEs: 'Meditación del Alba (Paz)',
    practiceSummaryZh: '早起修行人最佳开坐时辰（若自然早醒于 4:30–5:00）：天地清气交泰，净坐 15 分钟神清一整天。',
    practiceSummaryEn: 'Traditional early-riser sit: when waking before dawn, spend 15 quiet minutes opening the chest and setting clean intent.',
    practiceSummaryEs: 'Clásica práctica del alba: 15 minutos respirando aire puro para empezar el día con claridad.',
    modernBridgeZh: '肺经值时与晨间皮质醇自然平缓爬升前奏，清净坐姿显著提升全天情绪稳定性。',
    modernBridgeEn: 'Supports morning respiratory awakening before daytime stressors arrive.',
    modernBridgeEs: 'Prepara la claridad respiratoria y emocional antes de iniciar la jornada.',
    femaleGentleNoteZh: '黎明打坐宜加披肩护住肩颈腰腹，避免受凉。',
    femaleGentleNoteEn: 'Keep shoulders and lower abdomen warm with a light shawl if sitting at dawn.',
    femaleGentleNoteEs: 'Abriga bien hombros y abdomen si meditas temprano al amanecer.',
    stages: buildCantongqiStages({
      firePhase: 'advance_yang',
      branchZh: '寅时',
      branchEn: 'Yin (3–5 AM)',
      branchEs: 'Yin',
      hexagramZh: '泰卦',
      hexagramEn: 'Peace (Tai)',
      hexagramEs: 'Paz',
      breathZh: '4-2-6 纳清气',
      breathEn: '4-2-6 clean inhale',
      breathEs: '4-2-6 aire fresco',
      focusZh: '膻中与鼻端出入息',
      focusEn: 'nostrils & open chest',
      focusEs: 'fosas nasales y pecho',
      actionZh: '鼻吸清凉空气润泽肺腑，胸口如天地舒展般柔和化开。',
      actionEn: 'Inhale cool morning air gently, sensing spacious ease across the ribcage.',
      actionEs: 'Inhala aire limpio sintiendo espacio y ligereza en el pecho.',
    }),
  },
  {
    shichenIndex: 3,
    branchZh: '卯时',
    branchEn: 'Mao (5–7 AM)',
    branchEs: 'Mao (05–07h)',
    range: '05:00-07:00',
    hexagramSymbol: '䷡',
    hexagramZh: '雷天大壮 · 大壮',
    hexagramEn: 'Great Power (Dazhuang · 4 Yang)',
    hexagramEs: 'Gran Fuerza (Dazhuang · 4 Yang)',
    yangLines: 4,
    firePhase: 'bathe_stillness',
    cycleHalf: 'morning_zhun',
    recommendedMin: 10,
    recommendedSound: 'ocean',
    breathZh: '自然顺息 · 停火不催',
    breathEn: 'Natural unforced breath · Pause effort',
    breathEs: 'Respiración natural sin esfuerzo',
    focusPointZh: '全身沐浴清净感',
    focusPointEn: 'Even, unforced body presence',
    focusPointEs: 'Presencia corporal uniforme',
    classicQuoteZh: '卯酉为沐浴，刑德正相平；到此宜停火，温养自光明。',
    classicQuoteEn: 'At Mao sunrise, halt forceful fire—bathe awareness in balanced, unstrained clarity.',
    classicQuoteEs: 'Al amanecer Mao, detén el empuje y baña la mente en claridad equilibrada.',
    practiceTitleZh: '🌅 卯时沐浴 · 停火调匀晨心',
    practiceTitleEn: '🌅 Sunrise Bathing · Balanced Start',
    practiceTitleEs: '🌅 Baño del Amanecer · Equilibrio',
    practiceSummaryZh: '《参同契》「卯酉沐浴」第一关：晨光破晓时不急躁催逼，喝一杯温水后静坐 10 分钟「洗心涤虑」。',
    practiceSummaryEn: 'The morning Cantongqi Bathing Gate: sip warm water after waking, then sit 10 min with zero forced breathing to start calmly.',
    practiceSummaryEs: 'Primer punto de baño solar: toma agua tibia y medita 10 min sin forzar la respiración para empezar en paz.',
    modernBridgeZh: '晨起交感激活与胃结肠反射期，温和沐浴打坐避免一起床就被手机焦躁劫持。',
    modernBridgeEn: 'Buffers the morning cortisol awakening spike so you begin the day focused instead of frantic.',
    modernBridgeEs: 'Suaviza el pico matinal de cortisol para evitar comenzar el día con prisa o ansiedad.',
    femaleGentleNoteZh: '卯时沐浴纯以自然呼吸安坐，无任何提气憋气，女性与经期皆十分舒适。',
    femaleGentleNoteEn: 'Purely natural, unforced breathing makes Sunrise Bathing gentle for every phase.',
    femaleGentleNoteEs: 'Respiración totalmente natural y gentil, ideal para cualquier día del mes.',
    stages: buildCantongqiStages({
      firePhase: 'bathe_stillness',
      branchZh: '卯时',
      branchEn: 'Mao (5–7 AM)',
      branchEs: 'Mao',
      hexagramZh: '大壮卦',
      hexagramEn: 'Great Power',
      hexagramEs: 'Gran Fuerza',
      breathZh: '自然顺息不加意',
      breathEn: 'natural effortless rhythm',
      breathEs: 'ritmo natural',
      focusZh: '眉心与全身清凉意',
      focusEn: 'calm open awareness',
      focusEs: 'conciencia serena',
      actionZh: '放下「我要把呼吸练好」的用劲，如沐晨露般安静观照片刻。',
      actionEn: 'Let go of trying to optimize breath; simply rest like grass bathed in morning dew.',
      actionEs: 'Suelta cualquier esfuerzo de control; descansa como bajo el rocío de la mañana.',
    }),
  },
  {
    shichenIndex: 4,
    branchZh: '辰时',
    branchEn: 'Chen (7–9 AM)',
    branchEs: 'Chen (07–09h)',
    range: '07:00-09:00',
    hexagramSymbol: '䷪',
    hexagramZh: '泽天夬 · 夬卦',
    hexagramEn: 'Breakthrough (Guai · 5 Yang)',
    hexagramEs: 'Resolución (Guai · 5 Yang)',
    yangLines: 5,
    firePhase: 'advance_yang',
    cycleHalf: 'morning_zhun',
    recommendedMin: 5,
    recommendedSound: 'birds',
    breathZh: '轻快吸气 4-1-5 · 健脾醒神',
    breathEn: 'Crisp 4-1-5 nasal breath',
    breathEs: 'Respiración 4-1-5 clara',
    focusPointZh: '中焦胃脘与今日第一要务',
    focusPointEn: 'Mid-core warmth & top daily task',
    focusPointEs: 'Centro abdominal y foco del día',
    classicQuoteZh: '五阳决阴翳，辰时阳气充；食前坐五息，神定始立功。',
    classicQuoteEn: 'Five Yang lines clear lingering fog; sit briefly before fueling to anchor today’s work.',
    classicQuoteEs: 'Cinco líneas Yang despejan la niebla matinal antes de comenzar tus labores.',
    practiceTitleZh: '朝屯立志 · 辰时 5 分钟定神入行',
    practiceTitleEn: 'Morning Focus Sit · Clear Decisiveness',
    practiceTitleEs: 'Claridad Matinal · Enfoque del Día',
    practiceSummaryZh: '早饭或进入工作前花 5 分钟清心定神，既助中焦气机舒畅，也锁定今日最重要的 1 件正事。',
    practiceSummaryEn: 'Spend 5 focused minutes before breakfast or deep work to settle digestion and lock in today’s top priority.',
    practiceSummaryEs: 'Dedica 5 minutos antes del trabajo intenso para asentar el ánimo y fijar tu prioridad del día.',
    modernBridgeZh: '辰时胃经当令、认知警觉度攀升，短时正念可大幅减少早间拖延与分心。',
    modernBridgeEn: 'Pairs morning digestive readiness with sharp prefrontal focus before opening your inbox.',
    modernBridgeEs: 'Aprovecha la activación matinal para entrar en foco sin distracciones.',
    femaleGentleNoteZh: '可搭配温和早餐后静坐 5 分钟，切勿在过饥头晕时勉强。',
    femaleGentleNoteEn: 'Pair easily after a warm breakfast; avoid sitting strained if feeling lightheaded.',
    femaleGentleNoteEs: 'Se puede practicar cómodamente tras un desayuno tibio.',
    stages: buildCantongqiStages({
      firePhase: 'advance_yang',
      branchZh: '辰时',
      branchEn: 'Chen (7–9 AM)',
      branchEs: 'Chen',
      hexagramZh: '夬卦',
      hexagramEn: 'Breakthrough',
      hexagramEs: 'Resolución',
      breathZh: '4-1-5 醒神呼吸',
      breathEn: '4-1-5 clear breath',
      breathEs: '4-1-5 claridad',
      focusZh: '中焦温融感与明朗念头',
      focusEn: 'warm center & clear intent',
      focusEs: 'centro tibio e intención',
      actionZh: '每一口气洗去拖延与犹豫，令神气凝聚准备迎接上午高峰。',
      actionEn: 'Sweep away morning sluggishness and gather bright steadiness for your morning work.',
      actionEs: 'Despeja la pereza matinal y reúne firmeza tranquila para tu mañana.',
    }),
  },
  {
    shichenIndex: 5,
    branchZh: '巳时',
    branchEn: 'Si (9–11 AM)',
    branchEs: 'Si (09–11h)',
    range: '09:00-11:00',
    hexagramSymbol: '䷀',
    hexagramZh: '乾为天 · 乾卦',
    hexagramEn: 'Creative Heaven (Qian · 6 Yang)',
    hexagramEs: 'Cielo Creativo (Qian · 6 Yang)',
    yangLines: 6,
    firePhase: 'advance_yang',
    cycleHalf: 'morning_zhun',
    recommendedMin: 5,
    recommendedSound: 'birds',
    breathZh: '从容深呼吸 4-2-6 · 勿亢勿急',
    breathEn: 'Measured 4-2-6 breath · Unhurried',
    breathEs: 'Respiración pausada 4-2-6',
    focusPointZh: '眉心清明而不紧绷',
    focusPointEn: 'Soft brow clarity without tension',
    focusPointEs: 'Entrecejo despejado sin tensión',
    classicQuoteZh: '纯阳居巳位，乾健贵有节；亢龙须知戒，满而不溢绝。',
    classicQuoteEn: 'Pure Yang fills Si: stay potent yet measured so fullness never turns into burnout.',
    classicQuoteEs: 'Plenitud Yang en Si: mantén la claridad sin caer en exceso ni desgaste.',
    practiceTitleZh: '纯阳巳时 · 高峰防躁 5 分钟定力',
    practiceTitleEn: 'Peak Vitality · Stay Grounded Under Load',
    practiceTitleEs: 'Plenitud Serena · Enfoque Sin Prisa',
    practiceSummaryZh: '上午事务最繁忙时（乾卦纯阳极盛），小坐 5 分钟防止「亢龙有悔」——用从容定力代替焦虑赶工。',
    practiceSummaryEn: 'At peak daytime energy (6 Yang), take a 5-minute reset so high drive stays calm rather than anxious or overheated.',
    practiceSummaryEs: 'En el pico de actividad matinal, pausa 5 min para transformar la prisa en productividad serena.',
    modernBridgeZh: '上午认知高峰的微休息（Ultradian Reset），防止注意力过载与肩颈紧张。',
    modernBridgeEn: 'Mid-morning ultradian reset prevents sympathetic overdrive during busy work blocks.',
    modernBridgeEs: 'Pausa ultradiana de media mañana para evitar sobrecarga simpática.',
    femaleGentleNoteZh: '办公间隙靠椅闭目 5 分钟即可，松肩放颌非常解压。',
    femaleGentleNoteEn: 'Simply sit tall in your chair, drop jaw and shoulders, and breathe softly.',
    femaleGentleNoteEs: 'Ideal incluso sentado en tu silla de trabajo relajando mandíbula y hombros.',
    stages: buildCantongqiStages({
      firePhase: 'advance_yang',
      branchZh: '巳时',
      branchEn: 'Si (9–11 AM)',
      branchEs: 'Si',
      hexagramZh: '乾卦',
      hexagramEn: 'Heaven (Qian)',
      hexagramEs: 'Cielo',
      breathZh: '4-2-6 定力呼吸',
      breathEn: '4-2-6 poised breath',
      breathEs: '4-2-6 estable',
      focusZh: '沉稳重心与松弛眉宇',
      focusEn: 'soft jaw & steady base',
      focusEs: 'mandíbula suelta y centro',
      actionZh: '精力越旺越要沉稳不浮躁，让创造力如流水般自然流淌。',
      actionEn: 'Keep peak focus grounded and smooth so energy serves clarity instead of stress.',
      actionEs: 'Mantén la energía firme y serena para trabajar sin tensión.',
    }),
  },
  {
    shichenIndex: 6,
    branchZh: '午时',
    branchEn: 'Wu (11 AM–1 PM)',
    branchEs: 'Wu (11–13h)',
    range: '11:00-13:00',
    hexagramSymbol: '䷫',
    hexagramZh: '天风姤 · 姤卦',
    hexagramEn: 'Coming to Meet (Gou · 1 Yin)',
    hexagramEs: 'Encuentro (Gou · 1 Yin)',
    yangLines: 5,
    firePhase: 'retreat_yin',
    cycleHalf: 'evening_meng',
    recommendedMin: 10,
    recommendedSound: 'rain',
    breathZh: '退符慢呼 4-0-8 · 降心火安神',
    breathEn: 'Cooling 4-0-8 exhale · Settle heart fire',
    breathEs: 'Exhalación fresca 4-0-8',
    focusPointZh: '心窝膻中温凉舒展',
    focusPointEn: 'Soft, cool chest center',
    focusPointEs: 'Pecho fresco y tranquilo',
    classicQuoteZh: '夏至午一阴，姤象示收兵；过午宜止食，退符养心灯。',
    classicQuoteEn: 'At Noon (Gou), the first Yin breeze arrives: pause eating, cool heart fire, and turn inward.',
    classicQuoteEs: 'Al mediodía llega la primera brisa Yin: momento de cerrar comidas y calmar el corazón.',
    practiceTitleZh: '☀️ 午姤养心 · 过午收口止食第一坐',
    practiceTitleEn: '☀️ Midday Gou · Cooling Heart & Fasting Gate',
    practiceTitleEs: '☀️ Mediodía Gou · Calma y Cierre de Ventana',
    practiceSummaryZh: '《参同契》「进阳火退阴符」分水岭！恰与「过午不食」高度契合：午膳后、断食窗开启时静坐 10 分钟退火养心。',
    practiceSummaryEn: 'The daily turning point from advancing to retreating! Pairs directly with NoonFast: sit 10 min as your afternoon fast begins to cool heart & gut.',
    practiceSummaryEs: 'El punto clave donde inicia el retiro Yin y tu ayuno tras el mediodía: 10 min para serenar corazón y digestión.',
    modernBridgeZh: '午后心火/消化后嗜睡波动期，10 分钟闭目退阴符静坐相当于温和「午间养心闭目」。',
    modernBridgeEn: 'Replaces the post-lunch slump with 10 minutes of parasympathetic heart-rate recovery.',
    modernBridgeEs: 'Sustituye la pesadez de la tarde por 10 minutos de descanso parasimpático.',
    femaleGentleNoteZh: '过午后若选择灵活断食，只做温和闭目养心 10 分钟即可，舒服自在。',
    femaleGentleNoteEn: 'Simply rest your eyes and breathe slowly—calm restorative heart care.',
    femaleGentleNoteEs: 'Descanso cardíaco suave con respiración tranquila sin ningún esfuerzo.',
    stages: buildCantongqiStages({
      firePhase: 'retreat_yin',
      branchZh: '午时',
      branchEn: 'Wu (11 AM–1 PM)',
      branchEs: 'Wu',
      hexagramZh: '姤卦',
      hexagramEn: 'Meeting (Gou)',
      hexagramEs: 'Encuentro',
      breathZh: '4-0-8 退火慢呼',
      breathEn: '4-0-8 cooling exhale',
      breathEs: '4-0-8 exhalar lento',
      focusZh: '心窝清凉安适处',
      focusEn: 'cool, relaxed chest center',
      focusEs: 'centro del pecho en calma',
      actionZh: '随着 8 秒缓呼，感觉得心口躁热融化成清凉甘霖，安然进入下午。',
      actionEn: 'Feel midday agitation melt out with every 8-second exhale, easing cleanly into your fasting window.',
      actionEs: 'Siente disiparse el calor del mediodía con cada exhalación de 8 segundos.',
    }),
  },
  {
    shichenIndex: 7,
    branchZh: '未时',
    branchEn: 'Wei (1–3 PM)',
    branchEs: 'Wei (13–15h)',
    range: '13:00-15:00',
    hexagramSymbol: '䷠',
    hexagramZh: '天山遯 · 遯卦',
    hexagramEn: 'Retreat (Dun · 2 Yin)',
    hexagramEs: 'Retirada (Dun · 2 Yin)',
    yangLines: 4,
    firePhase: 'retreat_yin',
    cycleHalf: 'evening_meng',
    recommendedMin: 10,
    recommendedSound: 'rain',
    breathZh: '柔缓细呼 4-0-7 · 避躁静守',
    breathEn: 'Smooth 4-0-7 exhale · Step back calmly',
    breathEs: 'Exhalación 4-0-7 serena',
    focusPointZh: '肩背放松与下腹安稳',
    focusPointEn: 'Relaxed upper back & grounded belly',
    focusPointEs: 'Espalda suelta y abdomen estable',
    classicQuoteZh: '二阴渐遯藏，外务不可追；守默少言笑，元气不轻亏。',
    classicQuoteEn: 'Two Yin lines teach wise retreat: speak less, stay unhurried, and conserve vitality.',
    classicQuoteEs: 'La retirada sabia enseña a hablar menos, soltar la prisa y conservar energía.',
    practiceTitleZh: '未时遯卦 · 抗午后馋念与倦意静坐',
    practiceTitleEn: 'Afternoon Retreat · Steady Focus Beyond Cravings',
    practiceTitleEs: 'Retirada Vespertina · Calma Sin Antojos',
    practiceSummaryZh: '下午易犯困或起嘴馋念头时，做 10 分钟「遯卦」收神静坐：让念头如雨滴过窗而不随逐。',
    practiceSummaryEn: 'Ideal when afternoon cravings or fatigue arise: step back inwardly for 10 min and watch urges pass like rain.',
    practiceSummaryEs: 'Ideal si aparece cansancio o apetito por la tarde: 10 minutos observando los impulsos pasar como la lluvia.',
    modernBridgeZh: '小肠经吸收期与血糖平稳过渡窗，短时静坐可有效抚平假性饥饿脉冲。',
    modernBridgeEn: 'Helps ride out afternoon glucose dips and habitual snack cravings cleanly.',
    modernBridgeEs: 'Ayuda a atravesar bajones de la tarde y antojos habituales con tranquilidad.',
    femaleGentleNoteZh: '若工作疲累，闭目静听雨声 10 分钟比狂喝咖啡更养护精神。',
    femaleGentleNoteEn: 'Rest with gentle rain audio instead of relying on late afternoon caffeine.',
    femaleGentleNoteEs: 'Descansa con lluvia suave en lugar de forzar más cafeína.',
    stages: buildCantongqiStages({
      firePhase: 'retreat_yin',
      branchZh: '未时',
      branchEn: 'Wei (1–3 PM)',
      branchEs: 'Wei',
      hexagramZh: '遯卦',
      hexagramEn: 'Retreat (Dun)',
      hexagramEs: 'Retirada',
      breathZh: '4-0-7 退神呼吸',
      breathEn: '4-0-7 settling breath',
      breathEs: '4-0-7 suave',
      focusZh: '肩背落沉处',
      focusEn: 'relaxed shoulders & lower ribs',
      focusEs: 'hombros sueltos',
      actionZh: '对嘴馋或疲惫保持半分旁观距离，呼气时彻底放松双肩。',
      actionEn: 'Step back half a pace from cravings or tiredness, letting shoulders drop on every exhale.',
      actionEs: 'Toma distancia de cualquier antojo o fatiga relajando los hombros al exhalar.',
    }),
  },
  {
    shichenIndex: 8,
    branchZh: '申时',
    branchEn: 'Shen (3–5 PM)',
    branchEs: 'Shen (15–17h)',
    range: '15:00-17:00',
    hexagramSymbol: '䷋',
    hexagramZh: '天地否 · 否卦',
    hexagramEn: 'Standstill (Pi · 3 Yin)',
    hexagramEs: 'Estancamiento (Pi · 3 Yin)',
    yangLines: 3,
    firePhase: 'retreat_yin',
    cycleHalf: 'evening_meng',
    recommendedMin: 10,
    recommendedSound: 'ocean',
    breathZh: '清润呼息 4-0-7 · 饮水润下',
    breathEn: 'Smooth 4-0-7 breath · Hydrate & release',
    breathEs: 'Respiración 4-0-7 · Hidratar',
    focusPointZh: '腰背命门温通感',
    focusPointEn: 'Warm low back & fluid ease',
    focusPointEs: 'Zona lumbar tibia y suelta',
    classicQuoteZh: '天地不交否，申时津液珍；清茶静一坐，涤去俗尘氛。',
    classicQuoteEn: 'When heaven and earth pause apart, drink clean water and re-establish inner flow.',
    classicQuoteEs: 'Bebe agua pura por la tarde y devuelve fluidez serena al cuerpo.',
    practiceTitleZh: '申时否卦 · 补水疏通久坐滞涩',
    practiceTitleEn: 'Late-Afternoon Unblock · Hydrate & Clear',
    practiceTitleEs: 'Fluidez de Tarde · Hidratar y Soltar',
    practiceSummaryZh: '申时膀胱经当令、一天水液代谢关键期：先喝足温水，再端坐 10 分钟舒展腰背、疏解下午滞闷。',
    practiceSummaryEn: 'Drink a full glass of water first, then sit 10 minutes to release lower-back stiffness and late-afternoon stagnation.',
    practiceSummaryEs: 'Bebe agua tibia y medita 10 min soltando la rigidez lumbar de la tarde.',
    modernBridgeZh: '纠正久坐交感滞留并保持高效水合作用，是全天第二波专注续航良机。',
    modernBridgeEn: 'Counteracts desk stagnation and prepares steady late-day clarity.',
    modernBridgeEs: 'Contrarresta el sedentarismo y recupera claridad antes de terminar la tarde.',
    femaleGentleNoteZh: '久坐办公女性做此坐前可先起立伸懒腰一次，腰腹更舒畅。',
    femaleGentleNoteEn: 'Stand and stretch gently once before sitting to release hip and lower-back tightness.',
    femaleGentleNoteEs: 'Estira suavemente caderas y espalda antes de sentarte.',
    stages: buildCantongqiStages({
      firePhase: 'retreat_yin',
      branchZh: '申时',
      branchEn: 'Shen (3–5 PM)',
      branchEs: 'Shen',
      hexagramZh: '否卦',
      hexagramEn: 'Standstill (Pi)',
      hexagramEs: 'Estancamiento',
      breathZh: '4-0-7 疏通息',
      breathEn: '4-0-7 clearing breath',
      breathEs: '4-0-7 fluida',
      focusZh: '腰际微暖松活处',
      focusEn: 'warm, relaxed low back',
      focusEs: 'zona lumbar relajada',
      actionZh: '吸气略展腰背，呼气如海浪退潮带走一整天积累的僵硬感。',
      actionEn: 'Soften lumbar stiffness with every slow ocean-like exhale.',
      actionEs: 'Suelta la rigidez de la espalda con cada exhalación fluida.',
    }),
  },
  {
    shichenIndex: 9,
    branchZh: '酉时',
    branchEn: 'You (5–7 PM)',
    branchEs: 'You (17–19h)',
    range: '17:00-19:00',
    hexagramSymbol: '䷓',
    hexagramZh: '风地观 · 观卦',
    hexagramEn: 'Contemplation (Guan · 4 Yin)',
    hexagramEs: 'Contemplación (Guan · 4 Yin)',
    yangLines: 2,
    firePhase: 'bathe_stillness',
    cycleHalf: 'evening_meng',
    recommendedMin: 15,
    recommendedSound: 'ocean',
    breathZh: '自然顺息 · 不迎不拒',
    breathEn: 'Natural effortless breath · Pure observation',
    breathEs: 'Respiración natural · Pura observación',
    focusPointZh: '听觉与静寂观照（可接耳根圆通）',
    focusPointEn: 'Open awareness & calm sunset transition',
    focusPointEs: 'Atención serena del atardecer',
    classicQuoteZh: '酉时再沐浴，日落洗风尘；观卦明静照，收心归家门。',
    classicQuoteEn: 'At You sunset, bathe again: wash away the day’s dust and step into evening unburdened.',
    classicQuoteEs: 'Al caer la tarde, realiza el segundo baño interior y suelta el peso del día.',
    practiceTitleZh: '🌆 酉时沐浴 · 卸下昼劳归于静观',
    practiceTitleEn: '🌆 Sunset Bathing · Wash Away the Workday',
    practiceTitleEs: '🌆 Baño del Ocaso · Soltar el Día',
    practiceSummaryZh: '《参同契》「卯酉沐浴」第二关：下班黄昏切勿直接带着焦虑过夜，用 15 分钟自然观照把白日纷扰洗净。',
    practiceSummaryEn: 'Second daily Bathing Gate: before transitioning into evening, spend 15 unhurried minutes washing off work stress.',
    practiceSummaryEs: 'Segundo punto de baño: 15 minutos serenos al atardecer para dejar atrás el estrés laboral.',
    modernBridgeZh: '对应肾经值时与昼夜交替边界，充当「工作与家庭/休息」之间的心理减压阀。',
    modernBridgeEn: 'Creates a crisp psychological boundary between daytime responsibilities and evening recovery.',
    modernBridgeEs: 'Crea una transición limpia entre la jornada activa y el descanso nocturno.',
    femaleGentleNoteZh: '纯自然静观最养阴血，经期或产后恢复期同样温和无负担。',
    femaleGentleNoteEn: 'Pure, effortless observation nurtures calm recovery with zero strain.',
    femaleGentleNoteEs: 'Observación serena sin esfuerzo, muy reconfortante en cualquier etapa.',
    stages: buildCantongqiStages({
      firePhase: 'bathe_stillness',
      branchZh: '酉时',
      branchEn: 'You (5–7 PM)',
      branchEs: 'You',
      hexagramZh: '观卦',
      hexagramEn: 'Contemplation',
      hexagramEs: 'Contemplación',
      breathZh: '自然顺息',
      breathEn: 'effortless breath',
      breathEs: 'respiración libre',
      focusZh: '耳边海潮声与心底空明',
      focusEn: 'quiet evening stillness',
      focusEs: 'quietud del atardecer',
      actionZh: '把今日是非得失交还夕阳，只如实听海潮来去，心无所住。',
      actionEn: 'Hand today’s worries over to the sunset and simply witness sound and silence.',
      actionEs: 'Entrega al ocaso las preocupaciones del día y descansa escuchando.',
    }),
  },
  {
    shichenIndex: 10,
    branchZh: '戌时',
    branchEn: 'Xu (7–9 PM)',
    branchEs: 'Xu (19–21h)',
    range: '19:00-21:00',
    hexagramSymbol: '䷖',
    hexagramZh: '山地剥 · 剥卦',
    hexagramEn: 'Splitting Apart (Bo · 5 Yin)',
    hexagramEs: 'Despojo (Bo · 5 Yin)',
    yangLines: 1,
    firePhase: 'retreat_yin',
    cycleHalf: 'evening_meng',
    recommendedMin: 15,
    recommendedSound: 'rain',
    breathZh: '慢呼 4-0-8 · 剥落万虑',
    breathEn: 'Slow 4-0-8 exhale · Peel away chatter',
    breathEs: 'Exhalación lenta 4-0-8',
    focusPointZh: '双掌温抚小腹与足底沉意',
    focusPointEn: 'Warm belly & heavy grounded feet',
    focusPointEs: 'Abdomen tibio y calma profunda',
    classicQuoteZh: '五阴剥尽噪，戌时心包护；暮蒙静守炉，欢喜熄百虑。',
    classicQuoteEn: 'Five Yin lines peel away clutter; guard the heart-protector and calm the evening hearth.',
    classicQuoteEs: 'Despójate del ruido mental y guarda la serenidad interior al anochecer.',
    practiceTitleZh: '🌙 暮蒙封炉 · 戌时 15 分钟熄虑安神',
    practiceTitleEn: '🌙 Night Seal · Peel Away Mental Clutter',
    practiceTitleEs: '🌙 Sello Nocturno · Calmar la Mente',
    practiceSummaryZh: '「朝屯暮蒙」的晚间总收功！剥落多余思虑与晚间馋意，伴雨声静坐 15 分钟，为深度睡眠做好封炉准备。',
    practiceSummaryEn: 'The Evening Meng closure of the day: peel away late-night thoughts and appetite for 15 minutes before winding down.',
    practiceSummaryEs: 'Cierre vespertino de la jornada: 15 minutos soltando pensamientos y apetito nocturno antes de dormir.',
    modernBridgeZh: '心包经当令且褪黑素即将分泌，放下蓝光刺激、延长呼气能显著提升深睡比例。',
    modernBridgeEn: 'Protects melatonin onset by stepping off screens and lowering evening sympathetic tone.',
    modernBridgeEs: 'Protege la melatonina nocturna bajando el ritmo nervioso antes de acostarte.',
    femaleGentleNoteZh: '极适合晚间温水泡脚后静坐 15 分钟，助眠养颜。',
    femaleGentleNoteEn: 'Pairs wonderfully after a warm bath or foot soak to deepen restorative sleep.',
    femaleGentleNoteEs: 'Excelente tras un baño tibio para conciliar un sueño profundo.',
    stages: buildCantongqiStages({
      firePhase: 'retreat_yin',
      branchZh: '戌时',
      branchEn: 'Xu (7–9 PM)',
      branchEs: 'Xu',
      hexagramZh: '剥卦',
      hexagramEn: 'Peeling Away (Bo)',
      hexagramEs: 'Despojo',
      breathZh: '4-0-8 安眠慢呼',
      breathEn: '4-0-8 sleep prep',
      breathEs: '4-0-8 nocturna',
      focusZh: '暖融融的小腹归处',
      focusEn: 'warm peaceful belly',
      focusEs: 'abdomen tibio y calmo',
      actionZh: '每呼出一口气，就像剥去一层繁杂外壳，只留下清净安暖。',
      actionEn: 'With every long exhale, peel off one layer of worry until only quiet warmth remains.',
      actionEs: 'Con cada exhalación suelta una capa de preocupación hasta quedar en paz.',
    }),
  },
  {
    shichenIndex: 11,
    branchZh: '亥时',
    branchEn: 'Hai (9–11 PM)',
    branchEs: 'Hai (21–23h)',
    range: '21:00-23:00',
    hexagramSymbol: '䷁',
    hexagramZh: '坤为地 · 坤卦',
    hexagramEn: 'Pure Yin Earth (Kun · 0 Yang)',
    hexagramEs: 'Tierra Receptiva (Kun · 0 Yang)',
    yangLines: 0,
    firePhase: 'retreat_yin',
    cycleHalf: 'evening_meng',
    recommendedMin: 10,
    recommendedSound: 'insects',
    breathZh: '极轻柔 4-0-8 · 归眠忘机',
    breathEn: 'Feather-soft 4-0-8 · Prepare for sleep',
    breathEs: 'Respiración muy suave 4-0-8',
    focusPointZh: '大地承托感与全身放空',
    focusPointEn: 'Supported by earth · Total release',
    focusPointEs: 'Entrega y descanso total',
    classicQuoteZh: '纯坤万物藏，亥时三焦宁；含光归大定，睡即真修真。',
    classicQuoteEn: 'In Pure Kun, all things rest safely in dark stillness—good sleep is itself alchemy.',
    classicQuoteEs: 'En Tierra Pura todo descansa en silencio; dormir bien es alquimia real.',
    practiceTitleZh: '亥时归坤 · 全身放空 10 分钟入眠',
    practiceTitleEn: 'Pure Yin Sleep Entry · Total Release',
    practiceTitleEs: 'Entrega Nocturna · Sueño Profundo',
    practiceSummaryZh: '三焦百脉安宁、纯阴封藏之时。盘坐或斜靠 10 分钟彻底松开眼皮、舌根与四肢，之后立刻熄灯入睡。',
    practiceSummaryEn: 'End of the 24-hour loop: sit or recline for 10 soft minutes releasing jaw, eyelids, and limbs, then lights out.',
    practiceSummaryEs: 'Cierre del ciclo diario: 10 minutos soltando párpados, mandíbula y cuerpo entero para dormir.',
    modernBridgeZh: '配合 22:30 前入睡窗口，把夜宵与刷手机焦虑转化为高质量 REM 与深睡周期。',
    modernBridgeEn: 'Prepares timely sleep onset before midnight for higher deep-sleep and HRV recovery.',
    modernBridgeEs: 'Prepara el sueño antes de medianoche para maximizar recuperación nocturna.',
    femaleGentleNoteZh: '可直接靠床温敷腹背做 10 分钟松静息，随后安然入睡。',
    femaleGentleNoteEn: 'Can be practiced gently propped in bed right before drifting off to sleep.',
    femaleGentleNoteEs: 'Puede practicarse cómodamente recostada justo antes de dormir.',
    stages: buildCantongqiStages({
      firePhase: 'retreat_yin',
      branchZh: '亥时',
      branchEn: 'Hai (9–11 PM)',
      branchEs: 'Hai',
      hexagramZh: '坤卦',
      hexagramEn: 'Earth (Kun)',
      hexagramEs: 'Tierra',
      breathZh: '4-0-8 眠息',
      breathEn: '4-0-8 sleep breath',
      breathEs: '4-0-8 sueño',
      focusZh: '大地稳稳承托之感',
      focusEn: 'weight held by the earth',
      focusEs: 'cuerpo sostenido en calma',
      actionZh: '彻底放开肌肉与念头控制，像大地接纳万物一样安住静夜。',
      actionEn: 'Release every muscle and thought into stillness as night folds gently around you.',
      actionEs: 'Suelta músculos y pensamientos en la quietud tranquila de la noche.',
    }),
  },
];

/**
 * Simplified 4-Anchor Daily Routine summarizing the 12 Shichen of Cantongqi
 * so ordinary users only need 1-4 realistic daily sits.
 */
export const CANTONGQI_DAILY_ANCHORS: CantongqiDailyAnchor[] = [
  {
    id: 'morning_zhun',
    shichenIndices: [2, 3, 4],
    defaultShichenIndex: 3, // 卯时沐浴 / 辰时朝屯
    icon: '🌅',
    timeWindow: '05:00-09:00',
    titleZh: '朝屯起火 · 晨醒定心',
    titleEn: 'Morning Zhun · Calm Ignition',
    titleEs: 'Mañana Zhun · Inicio Sereno',
    subtitleZh: '卯辰之间（5–9点）：温柔唤醒身心，停躁起火立定今日一念',
    subtitleEn: '5–9 AM: Wake gently without urgency and anchor one clear intention',
    subtitleEs: '05–09h: Despierta sin prisa y fija una intención clara del día',
  },
  {
    id: 'noon_gou',
    shichenIndices: [5, 6, 7],
    defaultShichenIndex: 6, // 午时姤卦
    icon: '☀️',
    timeWindow: '11:00-15:00',
    titleZh: '午姤退符 · 过午养心',
    titleEn: 'Midday Gou · Cool & Fast Gate',
    titleEs: 'Mediodía Gou · Calma y Ayuno',
    subtitleZh: '午时一阴生（11–13点）：退火慢呼、配合过午止食护心神',
    subtitleEn: '11 AM–1 PM: Cool midday heat and ease into your afternoon fast',
    subtitleEs: '11–13h: Enfría el ritmo cardíaco e inicia en calma el ayuno',
  },
  {
    id: 'dusk_bath',
    shichenIndices: [8, 9],
    defaultShichenIndex: 9, // 酉时沐浴
    icon: '🌊',
    timeWindow: '17:00-19:00',
    titleZh: '酉时沐浴 · 停火涤尘',
    titleEn: 'Sunset Bath · Unplug & Wash',
    titleEs: 'Atardecer · Baño de Calma',
    subtitleZh: '酉时归静（17–19点）：不控制呼吸，静坐洗去全天工作压力',
    subtitleEn: '5–7 PM: Effortless breathing to wash off workday tension before night',
    subtitleEs: '17–19h: Respiración sin esfuerzo para soltar la carga del día',
  },
  {
    id: 'night_seal',
    shichenIndices: [10, 11, 0, 1],
    defaultShichenIndex: 10, // 戌时暮蒙封炉
    icon: '🌙',
    timeWindow: '19:00-23:00',
    titleZh: '暮蒙封炉 · 归根安眠',
    titleEn: 'Night Seal · Deep Sleep Prep',
    titleEs: 'Noche Meng · Sello de Sueño',
    subtitleZh: '戌亥收敛（19–23点）：长呼剥落杂念与夜食欲，安稳入眠',
    subtitleEn: '7–11 PM: Long soothing exhales release late cravings & prep deep sleep',
    subtitleEs: '19–23h: Exhalaciones largas para disolver antojos y dormir profundo',
  },
];

export const CANTONGQI_CORE_PRINCIPLES: CantongqiPrincipleCard[] = [
  {
    id: 'twelve_hexagrams',
    icon: '☯️',
    titleZh: '1. 十二消息卦（天地同步节律）',
    titleEn: '1. 12 Tidal Hexagrams (Circadian Mirror)',
    titleEs: '1. Los 12 Hexagramas (Ritmo Circadiano)',
    summaryZh: '《参同契》以复至乾为阳长、姤至坤为阴长。无需死记卦象，只要记住：上午重「清聚向上」，下午与夜晚重「沉降收敛」。',
    summaryEn: 'Maps the 24-hour day into rising Yang (midnight to noon) and cooling Yin (noon to midnight) so your routine matches biology.',
    summaryEs: 'Organiza el día en ascenso Yang (hasta mediodía) y recogimiento Yin (tarde-noche) en sintonía con tu biología.',
  },
  {
    id: 'fire_timing',
    icon: '🔥',
    titleZh: '2. 进阳火与退阴符（文火无伤）',
    titleEn: '2. Advance Yang & Retreat Yin (Gentle Flame)',
    titleEs: '2. Avance Yang y Retiro Yin (Fuego Suave)',
    summaryZh: '本版专为日常养生简化为「温和文火」：上午进阳火重匀净轻柔鼻吸；午后退阴符重 7–8 秒慢呼降躁，严禁憋气硬提。',
    summaryEn: 'Simplified as safe gentle breathwork: unhurried morning inhales for clarity; longer evening exhales to cool stress—zero breath strain.',
    summaryEs: 'Simplificado con respiración segura: mañanas de claridad suave y tardes de exhalación larga para bajar estrés sin retenciones forzadas.',
  },
  {
    id: 'mao_you_bath',
    icon: '🌊',
    titleZh: '3. 卯酉沐浴（清晨与黄昏暂停键）',
    titleEn: '3. Mao & You Bathing (Equinox Pauses)',
    titleEs: '3. Baños de Amanecer y Ocaso',
    summaryZh: '卯时（5–7点）与酉时（17–19点）昼夜交半，最忌急躁用力。只需放下呼吸掌控、顺其自然静听水声，即为「沐浴温养」。',
    summaryEn: 'At 5–7 AM and 5–7 PM, light equals dark: stop optimizing breath and simply rest in open natural awareness.',
    summaryEs: 'De 05–07h y 17–19h detén todo control respiratorio y reposa simplemente en conciencia abierta.',
  },
  {
    id: 'zhun_meng_fasting',
    icon: '☀️',
    titleZh: '4. 朝屯暮蒙 + 过午不食天作之合',
    titleEn: '4. Dawn Zhun, Dusk Meng & NoonFast',
    titleEs: '4. Ciclo Completo y Ayuno NoonFast',
    summaryZh: '《参同契》「朔旦屯直事，至暮蒙当受」，又以午时姤卦为一阴初生之界——正好呼应「过午不食」止食收心、夜晚清净安眠。',
    summaryEn: 'Noon (Gou, 11 AM–1 PM) marks the exact transition from morning vigor to evening restraint—aligning directly with NoonFast.',
    summaryEs: 'El mediodía (Gou) marca la transición exacta hacia el recogimiento vespertino, uniendo la alquimia diaria con NoonFast.',
  },
];

export function getCantongqiSlotByIndex(index: number): CantongqiSlot {
  const normalized = ((Math.floor(index) % 12) + 12) % 12;
  return CANTONGQI_SLOTS[normalized] || CANTONGQI_SLOTS[0];
}

export function getCantongqiSlotByHour(hour: number): CantongqiSlot {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  if (normalized === 23 || normalized === 0) return CANTONGQI_SLOTS[0];
  const idx = Math.floor((normalized + 1) / 2);
  return getCantongqiSlotByIndex(idx);
}

export function getFirePhaseMeta(phase: CantongqiFirePhase) {
  return FIRE_PHASE_META[phase];
}

export function getDailyAnchorForShichen(shichenIndex: number): CantongqiDailyAnchorId {
  const normalized = ((Math.floor(shichenIndex) % 12) + 12) % 12;
  const found = CANTONGQI_DAILY_ANCHORS.find((a) => a.shichenIndices.includes(normalized));
  return found ? found.id : 'morning_zhun';
}

export function getCantongqiStageAt(
  shichenIndex: number,
  elapsedSec: number,
  totalSec: number
): { stage: MeditationGuideStage; stageIndex: number; progress: number } {
  const slot = getCantongqiSlotByIndex(shichenIndex);
  const safeTotal = Math.max(60, totalSec);
  const clamped = Math.max(0, Math.min(safeTotal, elapsedSec));
  const progress = clamped / safeTotal;
  let stageIndex = slot.stages.findIndex(
    (s) => progress >= s.startRatio && progress < s.endRatio
  );
  if (stageIndex < 0) stageIndex = slot.stages.length - 1;
  return {
    stage: slot.stages[stageIndex],
    stageIndex,
    progress,
  };
}

export interface CantongqiHourEntry {
  hour: number; // 0..23
  timeRange: string;
  shichenIndex: number;
  halfPhase: 'chu' | 'zheng';
  keLabelZh: string;
  keLabelEn: string;
  keLabelEs: string;
  isKeyHour: boolean;
  heartFireZh: string;
  heartFireEn: string;
  heartFireEs: string;
  kidneyWaterZh: string;
  kidneyWaterEn: string;
  kidneyWaterEs: string;
  hourlyActionZh: string;
  hourlyActionEn: string;
  hourlyActionEs: string;
  chapterId: string;
  secondaryChapterId: string;
}

export interface LunarNaJiaInfo {
  lunarDay: number; // 1..30 approximate synodic day
  trigramSymbol: string;
  stemZh: string;
  phaseTitleZh: string;
  phaseTitleEn: string;
  phaseTitleEs: string;
  observationZh: string;
  observationEn: string;
  observationEs: string;
  guidanceZh: string;
  guidanceEn: string;
  guidanceEs: string;
  chapterId: string;
}

export interface HeartKidneyStep {
  id: string;
  stepNo: number;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  summaryZh: string;
  summaryEn: string;
  summaryEs: string;
  chapterId: string;
}

const HOUR_CHAPTER_MAP: Record<number, { primary: string; secondary: string }> = {
  0: { primary: 'ch12_xiaoxi_zi_fu', secondary: 'ch25_bianwei_dingqi' },
  1: { primary: 'ch13_xiaoxi_chou_lin', secondary: 'ch07_zhibai' },
  2: { primary: 'ch14_xiaoxi_yin_tai', secondary: 'ch05_sanbao' },
  3: { primary: 'ch15_xiaoxi_mao_dazhuang', secondary: 'ch11_xingde' },
  4: { primary: 'ch16_xiaoxi_chen_guai', secondary: 'ch02_zhunmeng' },
  5: { primary: 'ch17_xiaoxi_si_qian', secondary: 'ch09_kanli' },
  6: { primary: 'ch18_xiaoxi_wu_gou', secondary: 'ch09_kanli' },
  7: { primary: 'ch19_xiaoxi_wei_dun', secondary: 'ch24_liuzhu_chanv' },
  8: { primary: 'ch20_xiaoxi_shen_pi', secondary: 'ch08_guixing' },
  9: { primary: 'ch21_xiaoxi_you_guan', secondary: 'ch11_xingde' },
  10: { primary: 'ch22_xiaoxi_xu_bo', secondary: 'ch06_yangji' },
  11: { primary: 'ch23_xiaoxi_hai_kun', secondary: 'ch10_huishuo' },
};

const HOUR_OVERRIDES: Record<
  number,
  {
    isKeyHour: boolean;
    heartFireZh: string;
    heartFireEn: string;
    heartFireEs: string;
    kidneyWaterZh: string;
    kidneyWaterEn: string;
    kidneyWaterEs: string;
    hourlyActionZh: string;
    hourlyActionEn: string;
    hourlyActionEs: string;
  }
> = {
  0: {
    isKeyHour: false,
    heartFireZh: '潜藏归寂，勿看手机耗神',
    heartFireEn: 'Hidden deep; protect mind from blue light',
    heartFireEs: 'Oculto en quietud; evita pantallas',
    kidneyWaterZh: '正子一阳初萌，深睡即最上蓄铅',
    kidneyWaterEn: 'First midnight spark; deep sleep seals Kidney reserve',
    kidneyWaterEs: 'Primer brote vital; dormir profundo sella la reserva',
    hourlyActionZh: '安眠护微阳；若尚未睡，坐 5 分钟极柔呼吸后立即就寝。',
    hourlyActionEn: 'Sleep deeply to protect renewal; if still awake, sit 5 min gently and sleep.',
    hourlyActionEs: 'Duerme en paz; si sigues despierto, medita 5 min muy suave y acuéstate.',
  },
  1: {
    isKeyHour: false,
    heartFireZh: '心神全休，不兴念想',
    heartFireEn: 'Heart-mind resting in silence',
    heartFireEs: 'Mente cardíaca en reposo total',
    kidneyWaterZh: '肝血归藏，肾水阴精静润全身',
    kidneyWaterEn: 'Deep hepatic restoration nourishing Kidney Yin',
    kidneyWaterEs: 'Reparación nocturna que nutre la reserva profunda',
    hourlyActionZh: '保持全黑深睡，切勿起夜看消息或刻意行功。',
    hourlyActionEn: 'Keep room dark and sleep continuously without forcing any wakeful drill.',
    hourlyActionEs: 'Mantén oscuridad y sueño continuo sin forzar prácticas nocturnas.',
  },
  2: {
    isKeyHour: false,
    heartFireZh: '半夜若醒，勿起焦虑念头',
    heartFireEn: 'If waking briefly, avoid anxious checking',
    heartFireEs: 'Si despiertas, evita revisar reloj o móvil',
    kidneyWaterZh: '二阳潜温，沉静回眠最养元精',
    kidneyWaterEn: 'Quiet warmth; calm exhale guides back to sleep',
    kidneyWaterEs: 'Calma tibia; exhalar lento devuelve al sueño',
    hourlyActionZh: '若半夜惊醒，仰卧手贴丹田慢呼 4-0-6 十息立即复睡。',
    hourlyActionEn: 'If awake briefly, rest palm on lower belly with 10 soft 4-0-6 breaths.',
    hourlyActionEs: 'Si despiertas, apoya la mano en el abdomen y haz 10 respiraciones 4-0-6.',
  },
  3: {
    isKeyHour: false,
    heartFireZh: '清静待旦，神气微舒',
    heartFireEn: 'Pre-dawn quietness softening chest',
    heartFireEs: 'Quietud previa al alba',
    kidneyWaterZh: '肾水温充肺金，自然安眠勿扰',
    kidneyWaterEn: 'Quiet Lung-Kidney synergy during late sleep',
    kidneyWaterEs: 'Sinergia suave Pulmón-Riñón al final del sueño',
    hourlyActionZh: '一般人安眠至天亮；早起者温水漱口、披衣保暖准备早课。',
    hourlyActionEn: 'Continue resting; habitual early risers rinse with warm water first.',
    hourlyActionEs: 'Sigue descansando; si madrugas, abrígate y bebe agua tibia.',
  },
  4: {
    isKeyHour: false,
    heartFireZh: '黎明清亮，识神未杂',
    heartFireEn: 'Crystal pre-dawn mind before daytime clutter',
    heartFireEs: 'Mente despejada antes del bullicio diario',
    kidneyWaterZh: '三阳开泰，肾气上承肺系化清气',
    kidneyWaterEn: 'Morning vitality rises naturally through deep breath',
    kidneyWaterEs: 'Vitalidad matinal ascendiendo con aire limpio',
    hourlyActionZh: '自然早醒者静坐 15 分钟纳清气；未醒者安睡至卯时。',
    hourlyActionEn: 'If naturally awake, take a 15-min crisp dawn sit; otherwise keep sleeping.',
    hourlyActionEs: 'Si despiertas natural, medita 15 min al alba; si no, duerme hasta el amanecer.',
  },
  5: {
    isKeyHour: true,
    heartFireZh: '晨醒易起急躁或欲火，宜降勿压',
    heartFireEn: 'Waking surge: settle restlessness without fighting it',
    heartFireEs: 'Al despertar, suaviza prisa o impulsos sin luchar',
    kidneyWaterZh: '活子时或晨起阳动，温和长呼即可化气',
    kidneyWaterEn: 'Morning vitality available; soothe smoothly via calm breathing',
    kidneyWaterEs: 'Energía matinal lista para transformarse en calma',
    hourlyActionZh: '★ 清晨关键小时：喝温水后静坐 10 分钟；男性可进「炼精化气打坐」，女性自然观息。',
    hourlyActionEn: '★ Key Hour: sip warm water and sit 10 min calmly before checking your phone.',
    hourlyActionEs: '★ Hora clave: bebe agua tibia y medita 10 min antes de mirar el teléfono.',
  },
  6: {
    isKeyHour: false,
    heartFireZh: '卯正停火沐浴，心境如洗',
    heartFireEn: 'Mao Bathing pause—unhurried heart brightness',
    heartFireEs: 'Baño solar matinal con mente limpia',
    kidneyWaterZh: '呼吸顺其自然，水升火降不费力',
    kidneyWaterEn: 'Effortless natural breath keeps balance smoothly',
    kidneyWaterEs: 'Respiración natural sin esfuerzo ni tensión',
    hourlyActionZh: '不控呼吸听海潮/鸟鸣 10 分钟并柔和拉伸，从容进入白天。',
    hourlyActionEn: 'Drop breath control for 10 min of natural ocean/bird mindfulness and gentle stretch.',
    hourlyActionEs: 'Suelta todo control durante 10 min con sonidos naturales y estiramiento suave.',
  },
  7: {
    isKeyHour: false,
    heartFireZh: '中宫戊己胃气受纳，心安食香',
    heartFireEn: 'Mindful morning fuel honors central Earth',
    heartFireEs: 'Desayuno tranquilo que nutre el centro',
    kidneyWaterZh: '温热早膳护胃阳，避免冰饮伤水火',
    kidneyWaterEn: 'Warm breakfast protects inner core from cold shocks',
    kidneyWaterEs: 'Desayuno tibio para cuidar el núcleo digestivo',
    hourlyActionZh: '静心用完营养早膳，忌边看消息边狼吞虎咽。',
    hourlyActionEn: 'Eat a warm, unhurried breakfast free from screen stress.',
    hourlyActionEs: 'Toma un desayuno tibio y pausado sin distracciones digitales.',
  },
  8: {
    isKeyHour: true,
    heartFireZh: '朝屯立志，收敛散乱杂念',
    heartFireEn: 'Gather scattered focus onto one top priority',
    heartFireEs: 'Reúne la atención en tu prioridad principal',
    kidneyWaterZh: '五阳决阴，底气转化为创造行动力',
    kidneyWaterEn: 'Grounded vitality fuels deep productive output',
    kidneyWaterEs: 'Vitalidad serena convertida en acción creativa',
    hourlyActionZh: '★ 朝屯定神：开工前坐 5 分钟（4-1-5），锁定今日最重要的 1 件正事。',
    hourlyActionEn: '★ Key Hour: take 5 focused minutes (4-1-5) before deep work to lock one goal.',
    hourlyActionEs: '★ Hora clave: 5 min (4-1-5) antes del trabajo profundo para fijar una meta clara.',
  },
  9: {
    isKeyHour: false,
    heartFireZh: '乾卦盛明，宜一念专攻勿分心',
    heartFireEn: 'Bright QIAN clarity—single-task steadily',
    heartFireEs: 'Claridad plena—enfócate en una sola tarea',
    kidneyWaterZh: '肾水上奉滋目，专注而不焦灼',
    kidneyWaterEn: 'Cool poise keeps intense focus sustainable',
    kidneyWaterEs: 'Serenidad de fondo para sostener la concentración',
    hourlyActionZh: '全力投入深度创作或核心工作，守住「口宝」少闲聊。',
    hourlyActionEn: 'Execute deep work cleanly while keeping idle chatter minimal.',
    hourlyActionEs: 'Dedícate a tu tarea principal evitando charlas y distracciones innecesarias.',
  },
  10: {
    isKeyHour: false,
    heartFireZh: '阳终于巳，最防亢躁上火',
    heartFireEn: 'Peak Yang warns against overheating & impatience',
    heartFireEs: 'Máximo Yang: evita impaciencia o exceso de tensión',
    kidneyWaterZh: '微补水润津，防心火过盛烧干津液',
    kidneyWaterEn: 'Drink clean water and soften upper-chest tension',
    kidneyWaterEs: 'Bebe agua y suelta la tensión de hombros y pecho',
    hourlyActionZh: '离座远眺或闭目 5 分钟放颌松肩，忌怒忌急躁。',
    hourlyActionEn: 'Step away for 5 min to drop shoulders, relax jaw, and drink water.',
    hourlyActionEs: 'Descansa 5 min lejos de la pantalla relajando mandíbula y hombros.',
  },
  11: {
    isKeyHour: true,
    heartFireZh: '午初正午，心火极盛待交肾水',
    heartFireEn: 'Noon fire peaks—ready to cool and ground',
    heartFireEs: 'Fuego del mediodía listo para templarse',
    kidneyWaterZh: '井底寒泉欲动，宜细嚼七八分饱',
    kidneyWaterEn: 'Eat balanced midday meal cleanly without overfilling',
    kidneyWaterEs: 'Almuerzo equilibrado al 80% antes de cerrar ventana',
    hourlyActionZh: '★ 过午收口准备：温和吃完正午主餐，不暴食、不配冰冷刺激。',
    hourlyActionEn: '★ Key Hour: enjoy a calm midday meal, stopping at comfortable fullness.',
    hourlyActionEs: '★ Hora clave: almuerza con calma sin llenarte en exceso ni beber muy frío.',
  },
  12: {
    isKeyHour: true,
    heartFireZh: '姤卦一阴生，心火当往下沉降',
    heartFireEn: 'First Yin turns Heart-Fire gently downward',
    heartFireEs: 'El primer Yin desciende el fuego cardíaco',
    kidneyWaterZh: '水火既济枢纽，过午止食开启轻断食',
    kidneyWaterEn: 'NoonFast window opens cleanly; ease digestive load',
    kidneyWaterEs: 'Se abre la ventana del ayuno ligero vespertino',
    hourlyActionZh: '★ 每日最关键交合：止食后坐 10 分钟（4-0-8 慢呼退心火），神气立清。',
    hourlyActionEn: '★ Key Hour: begin fasting and sit 10 min with 4-0-8 exhales to cool Heart-Fire.',
    hourlyActionEs: '★ Hora clave: inicia tu ayuno y medita 10 min exhalando lento (4-0-8).',
  },
  13: {
    isKeyHour: false,
    heartFireZh: '午后心火渐敛，切忌重糖强提神',
    heartFireEn: 'Heart-Fire cools; skip sugar crashes',
    heartFireEs: 'El fuego se calma; evita picos de azúcar',
    kidneyWaterZh: '小肠泌别清浊，微步消散食困',
    kidneyWaterEn: 'Short gentle walk restores circulation smoothly',
    kidneyWaterEs: 'Camina suave 5 min para despejar la digestión',
    hourlyActionZh: '喝半杯温水、轻走 5 分钟，顺应「遯卦」收锋而不昏沉。',
    hourlyActionEn: 'Take a light 5-min walk and warm water instead of rushing back to stress.',
    hourlyActionEs: 'Camina 5 minutos con calma y bebe agua tibia sin prisas.',
  },
  14: {
    isKeyHour: false,
    heartFireZh: '易起分心与午后嘴馋心火',
    heartFireEn: 'Watch afternoon boredom or snack urges calmly',
    heartFireEs: 'Observa el tedio o antojos vespertinos sin reaccionar',
    kidneyWaterZh: '守默养精，念起即以慢呼平复',
    kidneyWaterEn: 'Notice craving waves pass with unhurried 4-0-7 exhales',
    kidneyWaterEs: 'Deja pasar los antojos con exhalaciones serenas 4-0-7',
    hourlyActionZh: '若生馋意或困倦，做 5–10 分钟遯卦雨声静坐，看念头自动消退。',
    hourlyActionEn: 'Ride out mid-afternoon dips or cravings with 10 min of rain-sound stillness.',
    hourlyActionEs: 'Supera el bajón de la tarde con 10 min de quietud y lluvia suave.',
  },
  15: {
    isKeyHour: false,
    heartFireZh: '收神专注下午工作收尾',
    heartFireEn: 'Calm second focus wave without agitation',
    heartFireEs: 'Segunda ola de enfoque sereno en la tarde',
    kidneyWaterZh: '膀胱经当令，急需足量净水润下',
    kidneyWaterEn: 'Peak hydration hour to unblock stagnation',
    kidneyWaterEs: 'Hora clave de hidratación y fluidez vespertina',
    hourlyActionZh: '先喝 300ml 温水润下焦，保持腰背舒展工作。',
    hourlyActionEn: 'Drink 300 ml pure water and straighten posture for clean afternoon finishing.',
    hourlyActionEs: 'Bebe 300 ml de agua pura y corrige la postura para cerrar la tarde.',
  },
  16: {
    isKeyHour: false,
    heartFireZh: '否卦防闷，把日间委屈/焦虑排空',
    heartFireEn: 'Discharge accumulated daytime frustration cleanly',
    heartFireEs: 'Libera la tensión acumulada de la jornada',
    kidneyWaterZh: '活动腰际命门，解除久坐滞涩',
    kidneyWaterEn: 'Loosen lower back to restore fluid circulation',
    kidneyWaterEs: 'Moviliza la zona lumbar tras horas sentado',
    hourlyActionZh: '起立伸腰后静坐 5–10 分钟（4-0-7 呼气如退潮），准备收工。',
    hourlyActionEn: 'Stand, stretch lumbar back, and take 5–10 min to clear desk tension.',
    hourlyActionEs: 'Estira la espalda y medita 5–10 min para soltar el estrés laboral.',
  },
  17: {
    isKeyHour: true,
    heartFireZh: '酉初停火：不再制造新压力与新烦恼',
    heartFireEn: 'Pause daytime drive—stop creating fresh stress',
    heartFireEs: 'Detén la prisa laboral y no sumes nuevas cargas',
    kidneyWaterZh: '肾经当令！全天滋养肾水最佳起点',
    kidneyWaterEn: 'Traditional Kidney hour begins—prioritize gentle calm',
    kidneyWaterEs: 'Inicia el horario renal: prioriza suavidad y descanso',
    hourlyActionZh: '★ 日落沐浴起手：关闭多余工作消息，饮温水准备身心切换。',
    hourlyActionEn: '★ Key Hour: mute work notifications and switch cleanly into evening recovery.',
    hourlyActionEs: '★ Hora clave: silencia notificaciones laborales y transita al descanso.',
  },
  18: {
    isKeyHour: true,
    heartFireZh: '酉正沐浴观照，洗净白日浮尘',
    heartFireEn: 'Pure sunset observation dissolves remaining mental static',
    heartFireEs: 'Observación vespertina que limpia el ruido del día',
    kidneyWaterZh: '纯自然静息最养肾水阴津',
    kidneyWaterEn: 'Unforced breathing replenishes deep parasympathetic tone',
    kidneyWaterEs: 'Respiración natural que recarga el sistema parasimpático',
    hourlyActionZh: '★ 酉时沐浴主坐：静坐 15 分钟听海潮（可搭「耳根圆通」），彻底放下白昼。',
    hourlyActionEn: '★ Key Hour: sit 15 min with Ocean sound (pairs nicely with Ear-Organ practice).',
    hourlyActionEs: '★ Hora clave: 15 min con sonido del océano para cerrar en paz el día.',
  },
  19: {
    isKeyHour: false,
    heartFireZh: '心包经护心，远离暴怒与宵夜诱惑',
    heartFireEn: 'Warm social connection; protect evening peace',
    heartFireEs: 'Calma afectiva; protege la serenidad nocturna',
    kidneyWaterZh: '轻散步促循环而不剧烈耗汗',
    kidneyWaterEn: 'Easy evening stroll without exhausting workouts',
    kidneyWaterEs: 'Paseo ligero nocturno sin ejercicio extenuante',
    hourlyActionZh: '晚间暮蒙开启：与家人静聊或温和散步，切忌晚间暴食刺激。',
    hourlyActionEn: 'Take a light stroll and keep screens/heavy evening snacks turned off.',
    hourlyActionEs: 'Da un paseo suave y evita pantallas intensas o comidas tardías.',
  },
  20: {
    isKeyHour: true,
    heartFireZh: '剥卦剥落万虑，离火甘愿下归丹田',
    heartFireEn: 'Peel off planning & let mind settle downward',
    heartFireEs: 'Despójate de pendientes y recoge la mente hacia abajo',
    kidneyWaterZh: '水火将合封炉，深度降躁迎好眠',
    kidneyWaterEn: 'Deep cooling calm opens restorative night sleep',
    kidneyWaterEs: 'La calma profunda abre la puerta al descanso reparador',
    hourlyActionZh: '★ 暮蒙封炉主坐：温水泡脚后静坐 15 分钟（4-0-8 慢呼），剥净杂念。',
    hourlyActionEn: '★ Key Hour: after a warm bath/soak, sit 15 min with slow 4-0-8 exhales.',
    hourlyActionEs: '★ Hora clave: tras agua tibia en los pies, medita 15 min exhalando en 4-0-8.',
  },
  21: {
    isKeyHour: false,
    heartFireZh: '闭目宝，调暗灯光脱离强蓝光刺激',
    heartFireEn: 'Dim lights—protect eyes and melatonin rise',
    heartFireEs: 'Atenúa luces y suelta pantallas para cuidar melatonina',
    kidneyWaterZh: '纯坤蓄阴，掌心温覆下腹培根',
    kidneyWaterEn: 'Warm palms over lower belly signal safety & rest',
    kidneyWaterEs: 'Palmas tibias en el abdomen inducen calma profunda',
    hourlyActionZh: '三焦归宁：收起手机，静阅读纸质书或听轻缓雨声准备入眠。',
    hourlyActionEn: 'Screens off; dim warm lighting and unwind gently toward bedtime.',
    hourlyActionEs: 'Apaga pantallas, baja la intensidad de la luz y prepárate para dormir.',
  },
  22: {
    isKeyHour: false,
    heartFireZh: '含光默默，念头全数交还虚空',
    heartFireEn: 'Hand every unfinished worry back into silence',
    heartFireEs: 'Entrega cualquier preocupación pendiente al silencio',
    kidneyWaterZh: '全身肌肉彻底放沉，归乎坤元大地',
    kidneyWaterEn: 'Full somatic release before 11 PM lights out',
    kidneyWaterEs: 'Relajación muscular total antes de apagar la luz',
    hourlyActionZh: '靠床做 5–10 分钟卧禅放空，务必在 23:00 前熄灯安眠！',
    hourlyActionEn: 'Do 5–10 min gentle body-scan in bed and lights out before 11 PM.',
    hourlyActionEs: 'Relajación corporal de 5–10 min en la cama y luz apagada antes de las 23h.',
  },
  23: {
    isKeyHour: false,
    heartFireZh: '夜子时离火退尽，神游清净之乡',
    heartFireEn: 'Night Zi threshold: active thoughts fully powered down',
    heartFireEs: 'Umbral de medianoche: mente completamente en reposo',
    kidneyWaterZh: '坎水沉渊暗自蓄铅，睡越沉功越厚',
    kidneyWaterEn: 'Deep unconscious rest replenishes foundational vitality',
    kidneyWaterEs: 'El sueño profundo recarga la energía esencial del organismo',
    hourlyActionZh: '夜子初候：此时已在睡梦中即是最上丹道；切忌熬夜打坐硬撑！',
    hourlyActionEn: 'Being sound asleep by now IS real mastery—never stay up forcing late sits.',
    hourlyActionEs: 'Estar ya dormido a esta hora es la verdadera maestría; jamás trasnoches.',
  },
};

export const CANTONGQI_24H_GUIDE: CantongqiHourEntry[] = Array.from({ length: 24 }, (_, hour) => {
  const slot = getCantongqiSlotByHour(hour);
  // 23=子初(chu), 0=子正(zheng), 1=丑初(chu), 2=丑正(zheng), ...
  const halfPhase: 'chu' | 'zheng' = hour % 2 === 1 ? 'chu' : 'zheng';
  const branchChar = slot.branchZh.replace('时', '');
  const branchShortEn = slot.branchEn.split(' ')[0];
  const branchShortEs = slot.branchEs.split(' ')[0];
  const chapters = HOUR_CHAPTER_MAP[slot.shichenIndex] || HOUR_CHAPTER_MAP[0];
  const detail = HOUR_OVERRIDES[hour];

  return {
    hour,
    timeRange: `${String(hour).padStart(2, '0')}:00-${String((hour + 1) % 24).padStart(2, '0')}:00`,
    shichenIndex: slot.shichenIndex,
    halfPhase,
    keLabelZh: `${branchChar}${halfPhase === 'chu' ? '初（起势候）' : '正（正修候）'}`,
    keLabelEn: `${branchShortEn} · ${halfPhase === 'chu' ? 'Opening Half' : 'Core Half'}`,
    keLabelEs: `${branchShortEs} · ${halfPhase === 'chu' ? 'Inicio' : 'Centro'}`,
    isKeyHour: detail.isKeyHour,
    heartFireZh: detail.heartFireZh,
    heartFireEn: detail.heartFireEn,
    heartFireEs: detail.heartFireEs,
    kidneyWaterZh: detail.kidneyWaterZh,
    kidneyWaterEn: detail.kidneyWaterEn,
    kidneyWaterEs: detail.kidneyWaterEs,
    hourlyActionZh: detail.hourlyActionZh,
    hourlyActionEn: detail.hourlyActionEn,
    hourlyActionEs: detail.hourlyActionEs,
    chapterId: chapters.primary,
    secondaryChapterId: chapters.secondary,
  };
});

export function getCantongqiHourEntry(hour: number): CantongqiHourEntry {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  return CANTONGQI_24H_GUIDE[normalized] || CANTONGQI_24H_GUIDE[0];
}

const SYNODIC_MONTH_MS = 29.530588853 * 86400 * 1000;
const REFERENCE_NEW_MOON_UTC = Date.UTC(2000, 0, 6, 18, 14, 0);

/**
 * Pure synodic lunar phase calculator mapped to Wei Boyang's Lunar NaJia (月体纳甲):
 * Zhen-Geng (3) -> Dui-Ding (8) -> Qian-Jia (15) -> Xun-Xin (16) -> Gen-Bing (23) -> Kun-Yi (30).
 */
export function getLunarNaJiaInfo(date: Date = new Date()): LunarNaJiaInfo {
  const diffMs = date.getTime() - REFERENCE_NEW_MOON_UTC;
  const phaseRatio = ((diffMs % SYNODIC_MONTH_MS) + SYNODIC_MONTH_MS) % SYNODIC_MONTH_MS;
  const ageDays = phaseRatio / (86400 * 1000);
  const lunarDay = Math.max(1, Math.min(30, Math.floor(ageDays) + 1));

  if (lunarDay >= 1 && lunarDay <= 5) {
    return {
      lunarDay,
      trigramSymbol: '☳',
      stemZh: '震纳庚 · 西方初明',
      phaseTitleZh: `农历约初${lunarDay} · 震庚一阳始生`,
      phaseTitleEn: `Lunar Day ~${lunarDay} · Zhen-Geng (First Crescent)`,
      phaseTitleEs: `Día Lunar ~${lunarDay} · Zhen-Geng (Creciente)`,
      observationZh: '「三日出为爽，震庚受西方」——晦极生明，弯月始见于黄昏西天。',
      observationEn: 'Like the fine Day-3 crescent emerging at sunset, fresh resolve stirs gently.',
      observationEs: 'Como la fina luna creciente del día 3 al ocaso, nace un nuevo impulso sereno.',
      guidanceZh: '最宜重启作息与新周期打卡，进火宜柔、忌求快求猛。',
      guidanceEn: 'Ideal for restarting clean habits softly without rushing.',
      guidanceEs: 'Ideal para reiniciar hábitos con suavidad y sin prisa.',
      chapterId: 'ch03_najia',
    };
  }
  if (lunarDay >= 6 && lunarDay <= 11) {
    return {
      lunarDay,
      trigramSymbol: '☱',
      stemZh: '兑纳丁 · 南方上弦',
      phaseTitleZh: `农历约${lunarDay}日 · 兑丁上弦阳进`,
      phaseTitleEn: `Lunar Day ~${lunarDay} · Dui-Ding (First Quarter)`,
      phaseTitleEs: `Día Lunar ~${lunarDay} · Dui-Ding (Cuarto Creciente)`,
      observationZh: '「八日兑受丁，上弦平如绳」——阴阳半壁平直，阳气稳步增强。',
      observationEn: 'Balanced half-lit moon straight as a carpenter’s line; steady forward momentum.',
      observationEs: 'Media luna equilibrada en el cielo; momento de constancia estable.',
      guidanceZh: '保持每日朝屯与午姤定心坐，逐步积累神气与自制力。',
      guidanceEn: 'Maintain steady daily sits and strengthen midday discipline.',
      guidanceEs: 'Mantén tus pausas diarias y refuerza la constancia.',
      chapterId: 'ch03_najia',
    };
  }
  if (lunarDay >= 12 && lunarDay <= 15) {
    return {
      lunarDay,
      trigramSymbol: '☰',
      stemZh: '乾纳甲 · 东方满盈',
      phaseTitleZh: `农历约${lunarDay}日 · 乾甲月圆阳满`,
      phaseTitleEn: `Lunar Day ~${lunarDay} · Qian-Jia (Full Moon)`,
      phaseTitleEs: `Día Lunar ~${lunarDay} · Qian-Jia (Luna Llena)`,
      observationZh: '「十五乾体就，盛满甲东方」——满月高照，阳气充盈之极。',
      observationEn: 'Full luminous disk—alertness and emotional intensity peak naturally.',
      observationEs: 'Luna llena luminosa: energía y reactividad emocional alcanzan su pico.',
      guidanceZh: '★ 月圆防心火浮躁：晚间务必做酉时/戌时慢呼静坐，防冲动与失眠。',
      guidanceEn: 'Guard against restlessness or poor sleep near full moon with extra slow-exhale sits.',
      guidanceEs: 'Cuida el exceso de impulso cerca de luna llena con exhalaciones largas.',
      chapterId: 'ch03_najia',
    };
  }
  if (lunarDay >= 16 && lunarDay <= 20) {
    return {
      lunarDay,
      trigramSymbol: '☴',
      stemZh: '巽纳辛 · 平明退阴',
      phaseTitleZh: `农历约${lunarDay}日 · 巽辛月亏退符`,
      phaseTitleEn: `Lunar Day ~${lunarDay} · Xun-Xin (Waning Dawn)`,
      phaseTitleEs: `Día Lunar ~${lunarDay} · Xun-Xin (Menguante)`,
      observationZh: '「十六转受统，巽辛见平明」——月满则亏，一阴始生于清晓。',
      observationEn: 'Light gradually recedes at dawn—shift priority from pushing outward to refining within.',
      observationEs: 'La luz empieza a menguar al alba: pasa de empujar hacia fuera a afinar el interior.',
      guidanceZh: '收摄多余应酬，下午与傍晚多用 4-0-8 退阴符养神护津。',
      guidanceEn: 'Trim unnecessary commitments and favor cooling evening sits.',
      guidanceEs: 'Reduce compromisos innecesarios y prioriza tardes tranquilas.',
      chapterId: 'ch03_najia',
    };
  }
  if (lunarDay >= 21 && lunarDay <= 26) {
    return {
      lunarDay,
      trigramSymbol: '☶',
      stemZh: '艮纳丙 · 南方下弦',
      phaseTitleZh: `农历约${lunarDay}日 · 艮丙下弦止念`,
      phaseTitleEn: `Lunar Day ~${lunarDay} · Gen-Bing (Last Quarter)`,
      phaseTitleEs: `Día Lunar ~${lunarDay} · Gen-Bing (Cuarto Menguante)`,
      observationZh: '「艮直于丙南，下弦二十三」——阳减阴增，山止万物归静。',
      observationEn: 'Mountain stillness: step back from noise and let unhurried silence restore you.',
      observationEs: 'Quietud de montaña: retírate del ruido y deja que el silencio reponga tus fuerzas.',
      guidanceZh: '止念少争，重点保障早睡与过午后清淡减负。',
      guidanceEn: 'Speak less, settle debates, and prioritize early restorative sleep.',
      guidanceEs: 'Habla menos, evita discusiones y prioriza acostarte temprano.',
      chapterId: 'ch03_najia',
    };
  }
  return {
    lunarDay,
    trigramSymbol: '☷',
    stemZh: '坤纳乙 · 晦日归藏',
    phaseTitleZh: `农历约${lunarDay}日 · 坤乙晦朔蓄铅`,
    phaseTitleEn: `Lunar Day ~${lunarDay} · Kun-Yi (Dark Moon Rest)`,
    phaseTitleEs: `Día Lunar ~${lunarDay} · Kun-Yi (Luna Oscura)`,
    observationZh: '「坤乙三十日，东北丧其朋……继体复生龙」——纯阴深藏，以待新月再起。',
    observationEn: 'Dark moon stillness conceals deep rest so the next fresh cycle can emerge whole.',
    observationEs: 'La oscuridad serena de luna nueva prepara la renovación del próximo mes.',
    guidanceZh: '极宜早睡温养、不熬夜硬撑；女性经期重叠时更需全休保护。',
    guidanceEn: 'Emphasize warmth, early sleep, and low strain while awaiting lunar renewal.',
    guidanceEs: 'Prioriza abrigo, descanso temprano y suavidad total en estos días.',
    chapterId: 'ch03_najia',
  };
}

export const HEART_KIDNEY_ALCHEMY_STEPS: HeartKidneyStep[] = [
  {
    id: 'step_three_treasures',
    stepNo: 1,
    icon: '🔥',
    titleZh: '第一步 · 闭三宝降心火（制离汞）',
    titleEn: '1. Guard Three Gates & Calm Heart-Fire',
    titleEs: '1. Cerrar las Puertas y Calmar el Fuego',
    summaryZh:
      '欲念、焦虑皆因心火（离汞/流珠）逐耳目口鼻向外乱飞。坐前闭眼、远屏、闭口微呼吸，先截断外耗，让「太阳流珠」自动掉头下沉。',
    summaryEn:
      'Craving and stress spark when Heart-Fire chases screens and noise outward. Close your eyes gently, silence notifications, and breathe nasally so wandering fire stops scattering.',
    summaryEs:
      'El deseo y la ansiedad crecen cuando la mente persigue pantallas y ruido. Cierra los ojos con suavidad, guarda silencio y respira por la nariz.',
    chapterId: 'ch05_sanbao',
  },
  {
    id: 'step_huangpo_kanli',
    stepNo: 2,
    icon: '☯️',
    titleZh: '第二步 · 黄婆为媒交水火（取坎填离）',
    titleEn: '2. Central Awareness Unites Fire & Water',
    titleEs: '2. Atención Ecuánime Une Fuego y Agua',
    summaryZh:
      '不靠咬牙忍耐，而用「戊己黄婆」（不偏不倚的温和觉察）轻照下丹田：心火下温肾水（坎铅），水得热化清气上润脑神，躁热立成清明定力。',
    summaryEn:
      'Skip forceful suppression. Rest calm, impartial awareness ("Yellow Matchmaker") gently in the lower belly: descending warmth settles Kidney stillness while clarity rises smoothly.',
    summaryEs:
      'Evita la represión tensa. Descansa una atención serena e imparcial en el abdomen bajo para unir el calor suave con la quietud profunda.',
    chapterId: 'ch09_kanli',
  },
  {
    id: 'step_fire_and_bath',
    stepNo: 3,
    icon: '🌊',
    titleZh: '第三步 · 首尾武、中间文，卯酉必沐浴',
    titleEn: '3. Gentle Flame, Equinox Bathing & Sleep Safety',
    titleEs: '3. Fuego Suave, Baño Solar y Sueño Seguro',
    summaryZh:
      '牢记《鼎器歌》「首尾武、中间文」与「卯酉沐浴」：起手长呼收心后，八成时间顺息温养；早晚卯酉彻底放手；绝不熬夜与憋气，女性全程仅用柔息安全修持。',
    summaryEn:
      'Use brief focus only to settle, then 80% effortless warmth; pause breath control during 5–7 AM/PM; never sacrifice sleep or force breath-holds (gentle-only for female safety).',
    summaryEs:
      'Usa enfoque breve solo al inicio, luego suavidad total; pausa el control en los crepúsculos y jamás sacrifiques sueño ni fuerces retenciones.',
    chapterId: 'ch24_liuzhu_chanv',
  },
];

export const CANTONGQI_DISCLAIMER = {
  shortZh:
    '⚠️ 免费典籍与安全声明：本模块 100% 永久免费，仅供传统文化研读与温和正念放松参考，不构成医疗诊断或治疗；严禁熬夜硬坐、强行憋气或吞气，女性用户请勿练习强提导气法。',
  shortEn:
    '⚠️ Free Cultural & Safety Notice: 100% free classical study & gentle mindfulness only—NOT medical advice. Never deprive sleep or force breath-holds; female users stay on gentle unforced breathing.',
  shortEs:
    '⚠️ Aviso Gratuito y de Seguridad: Estudio cultural y mindfulness suave 100% gratuito; NO es consejo médico. Jamás trasnoches ni fuerces retenciones de aire.',
  fullZh:
    '【健康、修持与文化研读免责声明】\n' +
    '1. 完全免费与非医疗性质：本模块收录之《周易参同契》经文、白话英西译注及 24 小时正念节律指南 100% 永久免费开放，仅供中国传统文化研读、昼夜作息参考与日常呼吸放松练习之用，不构成任何医疗建议、临床诊断或疾病治疗方案。\n' +
    '2. 严守古今安全底线：遵《参同契》「食气鸣肠胃、昼夜不卧寐」之戒与现代医学常识，本应用坚决反对熬夜枯坐、长时间强行屏气、吞气或任何极端练功行为；子丑亥时请始终以足额深睡为先。\n' +
    '3. 女性与特殊人群安全提示：高阶导气或闭气法不适用于女性及生理期/孕期/产后阶段；女性用户在本模块可安全使用温和自然呼吸、闭目静听与「卯酉沐浴」放松，亦请勿在过饥、头晕、心悸、高血压未控或术后身体不适时强行练习。\n' +
    '4. 如练习中出现头晕、胸闷、气短或腹痛等任何不适，请立即停止静坐、恢复正常活动，并及时咨询专业医生。',
  fullEn:
    'Health, Practice & Cultural Study Disclaimer\n' +
    '1. 100% Free & Educational Only: All Cantongqi classical texts, translations, and 24-hour mindfulness guides in this module are permanently free and provided solely for historical study, circadian wellness reflection, and gentle relaxation. Nothing here constitutes medical advice, diagnosis, or treatment.\n' +
    '2. Zero Extreme Practices: Directly echoing Wei Boyang’s own warning against sleep deprivation and forced air-swallowing, this app strictly discourages staying up overnight to meditate, aggressive breath-holds, or any straining pelvic maneuvers. Adequate sleep always takes priority during late-night hours.\n' +
    '3. Female & Medical Precautions: Breath-retention drills are disabled for female safety. Female users—and anyone fasting deeply—should stay exclusively with gentle, unforced nasal breathing and rest completely during menstruation, pregnancy, dizziness, uncontrolled hypertension, or illness.\n' +
    '4. Stop immediately and consult a licensed healthcare professional if you feel lightheaded, short of breath, chest tightness, or unwell at any time.',
  fullEs:
    'Descargo de Responsabilidad de Salud y Estudio Cultural\n' +
    '1. 100% Gratuito y Educativo: Los textos clásicos del Cantongqi, sus traducciones y la guía horaria son completamente gratuitos y tienen fines culturales y de relajación suave. No constituyen consejo, diagnóstico ni tratamiento médico.\n' +
    '2. Sin Prácticas Extremas: Tal como advierte la propia obra contra la privación de sueño, queda estrictamente desaconsejado trasnochar para meditar, forzar apneas prolongadas o realizar maniobras de presión interna. Dormir bien siempre es prioritario.\n' +
    '3. Seguridad Femenina y Médica: Las prácticas intensas de retención están desactivadas por seguridad femenina. Usa únicamente respiración nasal suave y detente ante cualquier mareo, embarazo, menstruación molesta o condición médica; consulta a un médico si tienes dudas.',
};

