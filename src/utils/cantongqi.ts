import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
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
        endRatio: 0.95,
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
        startRatio: 0.95,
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
        endRatio: 0.95,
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
        startRatio: 0.95,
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
      endRatio: 0.95,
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
      startRatio: 0.95,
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
  const safeIndex = Number.isFinite(index) ? Math.floor(index) : 0;
  const normalized = ((safeIndex % 12) + 12) % 12;
  return CANTONGQI_SLOTS[normalized] || CANTONGQI_SLOTS[0];
}

export function getCantongqiSlotByHour(hour: number): CantongqiSlot {
  const safeHour = Number.isFinite(hour) ? Math.floor(hour) : 0;
  const normalized = ((safeHour % 24) + 24) % 24;
  if (normalized === 23 || normalized === 0) return CANTONGQI_SLOTS[0];
  const idx = Math.floor((normalized + 1) / 2);
  return getCantongqiSlotByIndex(idx);
}

export function getFirePhaseMeta(phase: CantongqiFirePhase) {
  return typeof phase === 'string' && Object.prototype.hasOwnProperty.call(FIRE_PHASE_META, phase)
    ? FIRE_PHASE_META[phase]
    : FIRE_PHASE_META.bathe_stillness;
}

export function getDailyAnchorForShichen(shichenIndex: number): CantongqiDailyAnchorId {
  const safeIdx = Number.isFinite(shichenIndex) ? Math.floor(shichenIndex) : 0;
  const normalized = ((safeIdx % 12) + 12) % 12;
  const found = CANTONGQI_DAILY_ANCHORS.find((a) => a.shichenIndices.includes(normalized));
  return found ? found.id : 'morning_zhun';
}

export function getCantongqiStageAt(
  shichenIndex: number,
  elapsedSec: number,
  totalSec: number
): { stage: MeditationGuideStage; stageIndex: number; progress: number } {
  const slot = getCantongqiSlotByIndex(shichenIndex);
  const safeTotal = Number.isFinite(totalSec) ? Math.max(60, totalSec) : 60;
  const safeElapsed = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const clamped = Math.max(0, Math.min(safeTotal, safeElapsed));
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

export type CantongqiSitSuitability = 'recommended' | 'optional_light' | 'sleep_priority';

export interface CantongqiHourOutline {
  suitability: CantongqiSitSuitability;
  recommendedMin: number;
  postureZh: string;
  postureEn: string;
  postureEs: string;
  breathDetailZh: string;
  breathDetailEn: string;
  breathDetailEs: string;
  mindMethodZh: string;
  mindMethodEn: string;
  mindMethodEs: string;
  tabooZh: string;
  tabooEn: string;
  tabooEs: string;
  stepsZh: [string, string, string, string];
  stepsEn: [string, string, string, string];
  stepsEs: [string, string, string, string];
}

export const CANTONGQI_SIT_DURATIONS_MIN = [5, 10, 15, 30, 60, 90, 120, 180] as const;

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
  outline: CantongqiHourOutline;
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
    kidneyWaterZh: '正子一阳初萌，深睡即最上蓄肾水',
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
    kidneyWaterZh: '坎水沉渊暗自蓄肾水，睡越沉功越厚',
    kidneyWaterEn: 'Deep unconscious rest replenishes foundational vitality',
    kidneyWaterEs: 'El sueño profundo recarga la energía esencial del organismo',
    hourlyActionZh: '夜子初候：此时已在睡梦中即是最上丹道；切忌熬夜打坐硬撑！',
    hourlyActionEn: 'Being sound asleep by now IS real mastery—never stay up forcing late sits.',
    hourlyActionEs: 'Estar ya dormido a esta hora es la verdadera maestría; jamás trasnoches.',
  },
};

const HOUR_OUTLINES: Record<number, CantongqiHourOutline> = {
  0: {
    suitability: 'sleep_priority',
    recommendedMin: 5,
    postureZh: '若入坐则温暖盘腿双盘打坐，未入坐则安稳吉祥卧熟睡，腰腹盖暖。',
    postureEn: 'Sit warmly cross-legged in full lotus if awake, or sleep undisturbed in side-lying rest.',
    postureEs: 'Siéntate abrigado en loto completo con piernas cruzadas si meditas, o descansa dormido.',
    breathDetailZh: '极细微鼻息 4-2-6，出入无声、如羽毛拂过鼻端。',
    breathDetailEn: 'Whisper-soft 4-2-6 nasal breath, nearly silent at the nostrils.',
    breathDetailEs: 'Respiración nasal 4-2-6 muy sutil y silenciosa.',
    mindMethodZh: '「复卦」一阳初动于深睡中：闭三宝熄心火，仅以微意轻暖脐下，随即入眠。',
    mindMethodEn: 'First spark of midnight renewal grows best in unconscious sleep; release phone and drift off.',
    mindMethodEs: 'La renovación de medianoche florece dormido; suelta pantallas y descansa.',
    tabooZh: '严禁熬夜打坐到凌晨一点！刷短视频或强行提气会瞬间打散初阳。',
    tabooEn: 'Never stay up past midnight forcing sits or scrolling—sleep IS the alchemy now.',
    tabooEs: 'Jamás trasnoches ni uses el móvil a esta hora; dormir es la práctica.',
    stepsZh: [
      '熄灭手机屏幕并调暗卧室温光（闭目宝）',
      '仰卧或吉祥卧，双掌轻覆脐下小腹',
      '跟随 5 分钟极柔 4-2-6 鼻息褪去思虑',
      '任呼吸自行变浅，安然进入深睡养元',
    ],
    stepsEn: [
      'Turn off screens and keep the bedroom completely dark',
      'Recline warmly with light palms resting over your lower belly',
      'Follow 5 minutes of feather-soft 4-2-6 breaths to let thoughts fade',
      'Let awareness melt naturally into deep restorative sleep',
    ],
    stepsEs: [
      'Apaga pantallas y deja la habitación oscura y tranquila',
      'Recuéstate abrigado con las palmas suaves sobre el abdomen bajo',
      'Sigue 5 minutos de respiración 4-2-6 muy ligera',
      'Entrégate de forma natural al sueño reparador profundo',
    ],
  },
  1: {
    suitability: 'sleep_priority',
    recommendedMin: 5,
    postureZh: '保持全卧熟睡；唯有夜醒难睡时方温暖盘腿双盘打坐片刻，再安眠。',
    postureEn: 'Remain asleep; only sit cross-legged in full lotus warmly if insomnia wakes you.',
    postureEs: 'Permanece dormido; solo siéntate abrigado en loto completo si despiertas sin sueño.',
    breathDetailZh: '无声腹式慢呼 4-0-6，呼尽不憋气、下颌完全放松。',
    breathDetailEn: 'Silent belly breath 4-0-6 with zero holding and relaxed jaw.',
    breathDetailEs: 'Respiración abdominal 4-0-6 silenciosa y sin apneas.',
    mindMethodZh: '丑初临卦：肝血归藏，意守两足心或被窝温热处，令虚浮心火降入坎渊。',
    mindMethodEn: 'Let liver & blood restore uninterrupted; notice warm bed contact rather than thoughts.',
    mindMethodEs: 'Deja que cuerpo e hígado descansen; siente el abrigo tranquilo sin pensar.',
    tabooZh: '切忌夜半看表计较睡眠时长，也不要开亮灯。',
    tabooEn: 'Do not check the clock or turn on overhead lights.',
    tabooEs: 'No mires la hora ni enciendas luces brillantes.',
    stepsZh: [
      '若熟睡中请勿打扰；夜醒时保持闭眼勿看时钟',
      '将双手叠放脐下，感受腹壁随吸气微隆、呼气微落',
      '默数十息「呼气松肩放胯」',
      '身心温沉后顺势翻身继续深睡',
    ],
    stepsEn: [
      'Stay asleep if undisturbed; if awake, keep eyes gently closed',
      'Rest hands over your navel feeling slow rhythmic rise and fall',
      'Count ten unhurried 4-0-6 exhales releasing shoulder tension',
      'Settle back onto your pillow as drowsiness returns',
    ],
    stepsEs: [
      'Si duermes no interrumpas; si despiertas mantén los ojos cerrados',
      'Coloca las manos sobre el ombligo sintiendo el vaivén suave',
      'Cuenta diez exhalaciones lentas 4-0-6 soltando los hombros',
      'Vuelve a acomodarte en la almohada para dormir',
    ],
  },
  2: {
    suitability: 'sleep_priority',
    recommendedMin: 5,
    postureZh: '以卧养神为主；若入坐调息则保暖盘腿双盘打坐 5 分钟，之后重返深睡。',
    postureEn: 'Full horizontal rest; if sitting awake, take a warm 5-min cross-legged full-lotus sit then sleep.',
    postureEs: 'Descanso horizontal total; si meditas despierto, haz 5 min en loto completo abrigado.',
    breathDetailZh: '慢呼 4-0-6，呼气时感觉腰背深陷床垫之中。',
    breathDetailEn: 'Slow 4-0-6 exhales feeling upper back melt deeper into the mattress.',
    breathDetailEs: 'Exhalaciones 4-0-6 sintiendo el peso descansar en el colchón.',
    mindMethodZh: '丑正固潜：二阳渐长而不露形，心不逐梦境，稳守肾水清宁之根。',
    mindMethodEn: 'Two Yang lines strengthen invisibly in darkness; do not analyze dreams.',
    mindMethodEs: 'La fuerza interna crece en silencio; no analices sueños ni pendientes.',
    tabooZh: '忌深夜思考白天未完账目或情绪争执。',
    tabooEn: 'Avoid rehearsing next-day to-do lists during early-morning stillness.',
    tabooEs: 'Evita repasar tareas pendientes durante la madrugada.',
    stepsZh: [
      '觉察醒来时不懊恼，先轻吐一口浊气',
      '意想热流从额头缓缓滑向肚脐与脚心',
      '听夜间虫鸣白噪音，不再分辨任何念头',
      '在平稳暖意中重返安眠',
    ],
    stepsEn: [
      'If waking before dawn, exhale once without frustration',
      'Imagine warm heaviness draining gently from forehead to feet',
      'Rest hearing softly on quiet night ambient tones',
      'Drift smoothly back into deep slumber',
    ],
    stepsEs: [
      'Si despiertas antes del alba, suelta una exhalación tranquila',
      'Siente descender el calor desde la frente hacia los pies',
      'Descansa escuchando el sonido suave nocturno',
      'Regresa con serenidad al sueño profundo',
    ],
  },
  3: {
    suitability: 'sleep_priority',
    recommendedMin: 10,
    postureZh: '多数人继续熟睡；惯常早起入坐者披好坎肩直背盘腿双盘打坐（护腰膝）。',
    postureEn: 'Keep sleeping; dawn risers sit upright cross-legged in full lotus wrapped warmly around knees.',
    postureEs: 'Sigue durmiendo; quienes madrugan se sientan en loto completo con piernas cruzadas bien abrigados.',
    breathDetailZh: '轻柔鼻吸 4-2-6，胸腔微开不耸肩，顺应肺经初醒。',
    breathDetailEn: 'Gentle 4-2-6 nasal breath expanding lower ribs without lifting shoulders.',
    breathDetailEs: 'Respiración nasal suave 4-2-6 expandiendo costillas sin tensar hombros.',
    mindMethodZh: '寅初泰卦将启：天地静待黎明交泰，心火温和而不躁，肺水相生。',
    mindMethodEn: 'Calm dawn harmony prepares clean respiratory circulation before sunlight.',
    mindMethodEs: 'Armonía previa al alba preparando respiración limpia sin agitarte.',
    tabooZh: '切忌天未亮时赤膊迎风打坐，肺经值时极怕肩背受寒。',
    tabooEn: 'Never sit in cold drafts with uncovered shoulders before sunrise.',
    tabooEs: 'Nunca medites con corriente fría o sin abrigar los hombros.',
    stepsZh: [
      '若属正常作息时间，继续安眠即合天道',
      '早起者先饮半杯温开水并披暖肩膝',
      '轻竖腰脊闭三宝，感觉晨间微凉空气入肺',
      '安住 10 分钟清净无念，静候晨光微露',
    ],
    stepsEn: [
      'Keep sleeping if your schedule rises later',
      'Early risers sip warm water and drape a warm layer over shoulders',
      'Sit upright with soft closed eyes noticing crisp dawn breath',
      'Rest peacefully for 10 unhurried minutes before dawn',
    ],
    stepsEs: [
      'Sigue durmiendo si tu horario habitual es más tarde',
      'Quienes madrugan beben agua tibia y cubren bien hombros y rodillas',
      'Siéntate erguido percibiendo el aire limpio entrar sin prisa',
      'Permanece 10 minutos en calma silenciosa antes del amanecer',
    ],
  },
  4: {
    suitability: 'recommended',
    recommendedMin: 15,
    postureZh: '盘腿双盘打坐，脊柱如松垂悬，下颌微收、舌抵上腭，双手安放丹田或膝头。',
    postureEn: 'Sit cross-legged in full lotus with lifted spine, relaxed shoulders, and tongue lightly on upper palate.',
    postureEs: 'Sentado en postura de loto completo con piernas cruzadas, columna erguida y lengua relajada.',
    breathDetailZh: '寅正进阳火 4-2-6：鼻吸清气至肺底微停 2 秒，缓呼沉至小腹。',
    breathDetailEn: 'Sunrise Yang breath 4-2-6: crisp 4s inhale, brief 2s settle, smooth 6s release to lower belly.',
    breathDetailEs: 'Respiración 4-2-6 del alba: inhala 4s claro, reposa 2s y exhala 6s hacia el vientre.',
    mindMethodZh: '三阳开泰核心课：借黎明清气滋肺，令心火朗照膻中与丹田，开一日光明气象。',
    mindMethodEn: 'Three-Yang Peace: clean dawn air meets bright calm intent across chest and core.',
    mindMethodEs: 'Paz de tres líneas Yang: aire fresco y mente luminosa para abrir la jornada.',
    tabooZh: '忌刚睡醒未活动筋骨就死盘硬掰，先轻转腰肩再入坐。',
    tabooEn: 'Warm up stiff joints lightly before sitting deep into crossed legs.',
    tabooEs: 'Moviliza suavemente caderas y espalda antes de cruzar las piernas.',
    stepsZh: [
      '起床洗漱、喝温水 200ml，轻甩手转腰半分钟',
      '安坐闭目闭口，耳听鸟鸣或静夜微风（闭三宝）',
      '行 4-2-6 清明鼻息 10 分钟，吸清呼浊舒展胸中膻中',
      '口中生津分三口缓缓咽下入丹田，搓手抚面收功',
    ],
    stepsEn: [
      'Rinse, sip 200 ml warm water, and loosen spine gently',
      'Sit tall, close eyes softly, and listen to dawn bird tones',
      'Practice 4-2-6 clean nasal breathing expanding chest ease',
      'Swallow calm saliva gently and warm palms over face to finish',
    ],
    stepsEs: [
      'Limpia boca, bebe 200 ml de agua tibia y suelta la espalda',
      'Siéntate erguido escuchando cantos suaves del amanecer',
      'Practica respiración nasal limpia 4-2-6 abriendo el pecho',
      'Traga saliva en calma y frota manos tibias en el rostro al cerrar',
    ],
  },
  5: {
    suitability: 'recommended',
    recommendedMin: 15,
    postureZh: '盘腿双盘打坐、端身正坐，两手合抱或掌心朝下轻放膝上，头颈中正。',
    postureEn: 'Upright cross-legged full-lotus sit with hands resting palms-down on knees or cupped softly at lap.',
    postureEs: 'Postura erguida en loto completo con piernas cruzadas y manos relajadas sobre rodillas o regazo.',
    breathDetailZh: '卯初过渡（大壮启门）：前 3 分钟用 4-0-8 长呼收躁，之后转纯自然柔息。',
    breathDetailEn: 'First 3 min use 4-0-8 soothing exhale to settle waking heat, then pure effortless natural breath.',
    breathDetailEs: 'Primeros 3 min con exhalación 4-0-8 para bajar impulsos; luego respiración libre y natural.',
    mindMethodZh: '★ 清晨核心实修：男性若遇晨间阳动/欲火，切忌强憋硬忍，按「闭三宝→长呼降心火→温柔化清气」安坐 15 分钟；女性纯自然观息。',
    mindMethodEn: '★ Key morning sit: calm waking restlessness smoothly via long exhales and soft lower-core poise—never strained.',
    mindMethodEs: '★ Pausa matinal clave: calma la inquietud al despertar mediante exhalaciones lentas sin rigidez.',
    tabooZh: '严禁强提盆底憋气！女性用户绝对禁止任何上冲导气动作。',
    tabooEn: 'Never strain pelvic floor or force breath-holds; female users stay strictly on soft natural flow.',
    tabooEs: 'Nunca fuerces retenciones ni suelo pélvico; usuarias femeninas usan solo flujo suave.',
    stepsZh: [
      '醒后不下猛床、不看手机推送，饮温水一杯',
      '端坐闭目，做 5~10 次 4-0-8 缓长呼气退散晨间躁火',
      '转入顺其自然的均匀呼吸，轻照丹田安稳如山',
      '设定今日最重要专注，从容睁眼起身',
    ],
    stepsEn: [
      'Wake unhurriedly without grabbing notifications; sip warm water',
      'Sit tall and take 5–10 slow 4-0-8 exhales to cool waking restlessness',
      'Transition into effortless natural breathing grounded in calm core stillness',
      'Anchor one clear priority for today before standing up',
    ],
    stepsEs: [
      'Despierta sin revisar el teléfono al instante y bebe agua tibia',
      'Siéntate y realiza 5–10 exhalaciones 4-0-8 para calmar impulsos',
      'Pasa a una respiración natural sin esfuerzo arraigada en el centro',
      'Fija una sola prioridad clara para tu día antes de levantarte',
    ],
  },
  6: {
    suitability: 'recommended',
    recommendedMin: 10,
    postureZh: '于晨光禅垫上盘腿双盘打坐，松肩垂肘，双手掌心微仰置大腿，胸腹毫不用力。',
    postureEn: 'Sit cross-legged in full lotus near morning daylight, shoulders soft and palms upturned on thighs.',
    postureEs: 'Siéntate en postura de loto completo con piernas cruzadas ante la luz matinal, palmas arriba.',
    breathDetailZh: '「卯酉沐浴」真诀：完全不计秒、不调控深浅，如沐春风任呼吸自动来去。',
    breathDetailEn: 'True Mao Bathing: drop all counting and breath control; let breathing flow by itself.',
    breathDetailEs: 'Auténtico Baño Mao: suelta todo conteo y deja que el aliento fluya solo.',
    mindMethodZh: '刑德并会停火涤尘：清晨最怕「刚起床就焦急赶路」，静坐 10 分钟洗去急躁，令神气平润。',
    mindMethodEn: 'Pause pushing before the workday starts—bathe mind and body in equal twilight stillness.',
    mindMethodEs: 'Detén la prisa antes de iniciar el día y báñate en calma equilibrada.',
    tabooZh: '忌在卯时沐浴强行做深吸憋气或激烈「武火」，违背停火本义。',
    tabooEn: 'Do NOT practice aggressive breath-holds or intense fiery counts during Bathing hours.',
    tabooEs: 'NO practiques retenciones intensas ni conteos forzados en esta hora de baño.',
    stepsZh: [
      '端坐松开双肩与眉头，先完整听 1 分钟海潮声',
      '彻底放弃控制呼吸长短，只旁观鼻息自动进出',
      '感受晨光与空气温润包裹全身（沐浴涤尘意）',
      '伸展双臂轻转颈肩，温和开始早间饮食与活动',
    ],
    stepsEn: [
      'Drop shoulders and forehead tension while listening cleanly for 1 minute',
      'Release every urge to lengthen or force breath—simply witness it',
      'Sense quiet morning light washing over your posture like clear water',
      'Stretch arms overhead softly to transition into your morning',
    ],
    stepsEs: [
      'Suelta hombros y frente escuchando el sonido del océano 1 minuto',
      'Renuncia a controlar la duración del aire; solo obsérvalo fluir',
      'Siente la claridad matinal lavar cualquier prisa o rigidez',
      'Estira suavemente brazos y cuello al concluir',
    ],
  },
  7: {
    suitability: 'optional_light',
    recommendedMin: 5,
    postureZh: '饭后稍立缓步 5 分钟，再于禅垫盘腿双盘打坐静养，脊背松直不压胃腹。',
    postureEn: 'Wait 5 min after breakfast, then sit upright cross-legged in full lotus without compressing the belly.',
    postureEs: 'Espera 5 min tras desayunar y siéntate erguido en loto completo sin comprimir el vientre.',
    breathDetailZh: '轻柔 4-1-5 鼻息，气到胸腹自然即止，助中宫戊己土受纳运化。',
    breathDetailEn: 'Light 4-1-5 nasal breath without deep abdominal compression.',
    breathDetailEs: 'Respiración nasal ligera 4-1-5 sin presión abdominal profunda.',
    mindMethodZh: '辰初夬卦决阴翳：护胃气就是护「黄婆戊己土」——吃温热干净食物，收心不受杂讯扰胃。',
    mindMethodEn: 'Breakfast mindfulness protects digestive Earth (Huangpo) before work begins.',
    mindMethodEs: 'Comer tranquilo protege tu centro digestivo antes del trabajo.',
    tabooZh: '忌冰饮空腹猛灌或边吃早饭边回复工作急件。',
    tabooEn: 'Avoid ice-cold drinks on an empty stomach or frantic multitasking while eating.',
    tabooEs: 'Evita bebidas heladas en ayunas o revisar mensajes estresantes comiendo.',
    stepsZh: [
      '慢嚼温热早餐，少油少糖保持神清',
      '餐毕轻靠椅背，双手温摩腹中十下（顺时针）',
      '双盘打坐 5 分钟 4-1-5 柔和呼吸稳住中焦胃气',
      '理清上午唯一关键任务，准备开干',
    ],
    stepsEn: [
      'Enjoy a warm unhurried breakfast free of screen stress',
      'Rest upright on a chair with palms gently warming upper belly',
      'Take 5 minutes of light 4-1-5 calm breathing to aid digestion',
      'Clarify your #1 morning priority',
    ],
    stepsEs: [
      'Desayuna tibio y despacio sin pantallas ni tensión',
      'Recuéstate erguido en la silla con manos tibias sobre el estómago',
      'Haz 5 minutos de respiración 4-1-5 suave para acompañar la digestión',
      'Define tu única prioridad esencial de la mañana',
    ],
  },
  8: {
    suitability: 'recommended',
    recommendedMin: 5,
    postureZh: '于禅垫盘腿双盘打坐，脊柱端直不驼背，掌心覆膝、眼神内收定神。',
    postureEn: 'Sit upright cross-legged in full lotus on cushion with palms resting steadily on knees.',
    postureEs: 'Sentado en loto completo con piernas cruzadas, columna erguida y palmas firmes sobre rodillas.',
    breathDetailZh: '辰正进阳火 4-1-5：吸气明朗提神、短停定志、呼气沉稳落地。',
    breathDetailEn: 'Bright 4-1-5 focus breath: crisp inhale, 1s anchor, steady grounded exhale.',
    breathDetailEs: 'Respiración 4-1-5 de enfoque claro y asentado.',
    mindMethodZh: '★ 朝屯定神：夬卦振索宿尘——用 5 分钟把散在群聊、焦虑上的心火全数收束为一根金针。',
    mindMethodEn: '★ Morning Focus Sit: pull wandering attention back from chat feeds into one clean beam.',
    mindMethodEs: '★ Pausa matinal de enfoque: recoge la atención dispersa en un solo propósito claro.',
    tabooZh: '忌一上午被琐事割裂，未定志先看十几个软件通知。',
    tabooEn: 'Do not dive straight into reactive messages before setting your anchor.',
    tabooEs: 'No entres directo en mensajes reactivos sin antes centrar tu intención.',
    stepsZh: [
      '闭上桌面多余窗口，手放膝上坐正 10 秒',
      '行 4-1-5 清醒呼吸，随每次呼气抖落残留慵懒',
      '内心默定上午只专心做好的那 1 件事',
      '铃响睁眼，一鼓作气进入专注状态',
    ],
    stepsEn: [
      'Clear clutter and plant both feet solidly on the floor',
      'Practice crisp 4-1-5 breaths shaking off lingering grogginess',
      'State silently the single deep-work task you own this morning',
      'Open eyes cleanly and execute without multitasking',
    ],
    stepsEs: [
      'Limpia distracciones y apoya ambos pies firmes en el suelo',
      'Practica respiración 4-1-5 despejando cualquier pesadez',
      'Nombra en silencio la única tarea clave de esta mañana',
      'Abre los ojos y empieza sin multitarea',
    ],
  },
  9: {
    suitability: 'optional_light',
    recommendedMin: 5,
    postureZh: '伏案间隙转至禅垫盘腿双盘打坐调姿，头正肩沉勿前倾探颈。',
    postureEn: 'Step onto your cushion for a cross-legged full-lotus reset, ears aligned gently over shoulders.',
    postureEs: 'Toma una pausa en cojín en loto completo con piernas cruzadas, alineando cabeza y hombros.',
    breathDetailZh: '平稳 4-2-6 鼻息，使大脑充氧清醒同时心跳保持慢拍。',
    breathDetailEn: 'Measured 4-2-6 nasal breathing keeping mind sharp while pulse stays calm.',
    breathDetailEs: 'Respiración nasal 4-2-6 para mantener lucidez con pulso tranquilo.',
    mindMethodZh: '巳初乾健盛明：全天创造力巅峰！把心火化为高度定力，少闲言（守口宝）以防漏气。',
    mindMethodEn: 'Creative peak hour: guard speech and use steady breath to sustain flow without tension.',
    mindMethodEs: 'Pico creativo: cuida la palabra inútil y sostén la calma en tu flujo laboral.',
    tabooZh: '忌久坐驼背憋气盯屏幕，易引发肩颈火郁头痛。',
    tabooEn: 'Avoid hunched shoulders and unconscious screen-apnea (holding breath while typing).',
    tabooEs: 'Evita encorvarte o contener el aire sin darte cuenta frente a la pantalla.',
    stepsZh: [
      '暂停打字 3 分钟，双肩后绕三圈下沉',
      '闭目护目宝，看远方或内视黑暗处放空视神经',
      '做 4-2-6 平稳鼻息让紧张眉宇化开',
      '继续投入核心工作，保持语缓心定',
    ],
    stepsEn: [
      'Pause typing, roll shoulders back smoothly three times, and drop them',
      'Close eyes for 60 seconds to rest visual nerve fatigue',
      'Take steady 4-2-6 breaths until brow tension softens completely',
      'Return cleanly to your highest-value craft',
    ],
    stepsEs: [
      'Pausa el teclado y rota los hombros suavemente tres veces',
      'Cierra los ojos un minuto para descansar la vista',
      'Haz respiraciones 4-2-6 soltando el entrecejo',
      'Retoma tu labor con ritmo constante y sin prisa',
    ],
  },
  10: {
    suitability: 'optional_light',
    recommendedMin: 5,
    postureZh: '站起远眺一分钟后盘腿双盘打坐，咬肌彻底松开（上下牙微留隙），防肝心火亢。',
    postureEn: 'Stand briefly to look far outside, then sit cross-legged in full lotus with relaxed jaw and parted teeth.',
    postureEs: 'Mira lejos un minuto y siéntate en loto completo con piernas cruzadas soltando por completo la mandíbula.',
    breathDetailZh: '转用轻微降温呼气 4-0-7：重点放慢呼出，泄去上午积累的燥热。',
    breathDetailEn: 'Switch to 4-0-7 cooling exhale to vent late-morning mental overheating.',
    breathDetailEs: 'Cambia a exhalación 4-0-7 para disipar el calor y la impaciencia acumulada.',
    mindMethodZh: '巳正「阳终于巳」：亢龙必须知戒！用 5 分钟把浮起的心火撤回胸腹，不为小事发火。',
    mindMethodEn: 'Peak Yang warns against burnout: cool rising impatience before midday.',
    mindMethodEs: 'Máximo Yang: frena la irritabilidad antes del mediodía.',
    tabooZh: '忌接近正午仍猛灌浓黑咖啡叠加精神焦灼，伤心阴耗肾水。',
    tabooEn: 'Avoid stacking extra espresso over stress-induced restlessness right before noon.',
    tabooEs: 'Evita acumular más cafeína sobre nerviosismo justo antes del mediodía.',
    stepsZh: [
      '喝几口常温白开水润泽咽喉（防津伤）',
      '松开紧咬的牙关与握拳手指，垂手安坐',
      '慢做 4-0-7 呼气 5 分钟，令浮躁热气从胸口降下',
      '带着平和心情准备正午主餐，莫带怒气吃饭',
    ],
    stepsEn: [
      'Sip room-temperature water to moisten dry throat',
      'Unclench jaw, tongue, and hands completely while seated upright',
      'Breathe 4-0-7 for 5 minutes letting upper-chest heat settle',
      'Transition peacefully toward your midday meal',
    ],
    stepsEs: [
      'Toma unos sorbos de agua natural para hidratar garganta',
      'Suelta mandíbula, lengua y manos sentado con espalda recta',
      'Respira 4-0-7 durante 5 minutos bajando la tensión del pecho',
      'Prepárate en paz para la comida principal sin prisas',
    ],
  },
  11: {
    suitability: 'optional_light',
    recommendedMin: 5,
    postureZh: '饭前先盘腿双盘打坐 2 分钟感恩安神，随后细嚼慢咽，忌狼吞虎咽。',
    postureEn: 'Sit cross-legged in full lotus for 2 quiet minutes before eating, then chew unhurriedly.',
    postureEs: 'Siéntate 2 min en loto completo con piernas cruzadas antes de comer y mastica sin prisa.',
    breathDetailZh: '餐前轻缓 3~5 次 4-0-6 呼气，调出消化副交感模式后再动筷。',
    breathDetailEn: 'Take 3–5 slow 4-0-6 exhales pre-meal to activate relaxed parasympathetic digestion.',
    breathDetailEs: 'Haz 3–5 exhalaciones 4-0-6 antes de comer para activar la digestión serena.',
    mindMethodZh: '午初正餐与心火极盛之界：知足七八分饱最养中宫戊己；心平则午后不困、断食窗顺滑。',
    mindMethodEn: 'Balanced midday nourishment sets up effortless afternoon fasting clarity.',
    mindMethodEs: 'Un almuerzo equilibrado prepara un ayuno vespertino sereno.',
    tabooZh: '严禁暴饮暴食撑满腹腔，也忌边吃边生闷气。',
    tabooEn: 'Never overeat heavily out of fear of afternoon fasting, or eat while upset.',
    tabooEs: 'Nunca comas en exceso por miedo al ayuno ni discutas durante la comida.',
    stepsZh: [
      '动筷前停下手机工作，做 5 次 4-0-6 深缓呼吸',
      '细嚼慢咽营养均衡的正餐至七八分饱即可',
      '餐后轻缓站立或散步 5~10 分钟',
      '核对过午止食时间点，平稳切入下午节律',
    ],
    stepsEn: [
      'Put devices away and take 5 calm 4-0-6 breaths before eating',
      'Chew a balanced, nourishing lunch slowly to 80% fullness',
      'Take an easy 5–10 min post-meal stroll',
      'Prepare smoothly to open your NoonFast window at noon',
    ],
    stepsEs: [
      'Aparta dispositivos y haz 5 respiraciones 4-0-6 antes del primer bocado',
      'Mastica despacio un almuerzo equilibrado hasta el 80% de saciedad',
      'Camina suave 5–10 minutos tras terminar',
      'Prepárate con calma para iniciar tu ventana de ayuno al mediodía',
    ],
  },
  12: {
    suitability: 'recommended',
    recommendedMin: 10,
    postureZh: '盘腿双盘打坐，脊背松直、头顶微悬，双手暖交脐下（过午止食第一坐）。',
    postureEn: 'Sit upright cross-legged in full lotus, hands softly folded over lower belly as fasting begins.',
    postureEs: 'Sentado en loto completo con piernas cruzadas al iniciar tu ayuno, manos tibias sobre el abdomen.',
    breathDetailZh: '午正退阴符主节奏 4-0-8：不刻意大吸，把 8 秒长呼送入清凉深处。',
    breathDetailEn: 'Noon Cooling Breath 4-0-8: soft 4s inhale, unhurried 8s cooling exhale settling chest.',
    breathDetailEs: 'Respiración refrescante 4-0-8 del mediodía: inhala 4s y suelta el calor en 8s.',
    mindMethodZh: '★ 每日第一重要交合（姤卦·井底寒泉）：阳极一阴生，过午收口止食，以 4-0-8 长呼引心火下交肾水，化午困为清凉神采。',
    mindMethodEn: '★ #1 Daily Turning Point (Noon Gou): begin NoonFast and let 4-0-8 exhales draw midday Heart-Fire downward into cool Kidney stillness.',
    mindMethodEs: '★ Giro clave diario: inicia el ayuno y desciende el fuego cardíaco con exhalaciones 4-0-8.',
    tabooZh: '饭后切勿深憋气猛压腹部，全程只需柔和松沉降火。',
    tabooEn: 'Never compress a recently fed belly with forceful breath retention.',
    tabooEs: 'Nunca presiones el abdomen tras comer ni fuerces retenciones.',
    stepsZh: [
      '止食漱口，开启下午轻断食窗口并远离零嘴',
      '端坐或舒适靠背闭目，听雨声白噪音降噪',
      '行 4-0-8 长呼气 10 分钟，觉知胸口燥热溶化为清凉甘霖',
      '感受精力轻盈回升，安然进入下午事务',
    ],
    stepsEn: [
      'Close eating window, rinse mouth cleanly, and sit undisturbed',
      'Rest upright with closed eyes on gentle rain sounds',
      'Breathe 4-0-8 for 10 min feeling midday chest heat melt into coolness',
      'Rise refreshed without afternoon heaviness',
    ],
    stepsEs: [
      'Cierra comidas, enjuaga la boca y siéntate sin distracciones',
      'Descansa erguido escuchando lluvia suave con los ojos cerrados',
      'Respira 4-0-8 por 10 min disolviendo la pesadez en frescura',
      'Levántate despejado para continuar la tarde',
    ],
  },
  13: {
    suitability: 'optional_light',
    recommendedMin: 5,
    postureZh: '缓步消食后盘腿双盘打坐调息，避免刚用完午餐就窝在沙发弯腰低头。',
    postureEn: 'Take a short easy stroll, then sit upright cross-legged in full lotus—avoid slumping folded over a sofa.',
    postureEs: 'Camina suave primero y luego siéntate en loto completo con piernas cruzadas; evita encorvarte.',
    breathDetailZh: '顺畅 4-0-7 鼻息，如丝缓吐，不急不躁。',
    breathDetailEn: 'Smooth 4-0-7 nasal flow with zero strain.',
    breathDetailEs: 'Flujo nasal suave 4-0-7 sin esfuerzo.',
    mindMethodZh: '未初遯卦收锋：小肠分清浊之时，不与低效琐事纠缠，保住午休后的一点清醒元气。',
    mindMethodEn: 'Early afternoon conservation: avoid reactive busywork and keep vitality unhurried.',
    mindMethodEs: 'Conservación temprana de la tarde: evita el desgaste reactivo.',
    tabooZh: '忌靠含糖奶茶、甜点强行对抗午困（会直接破坏过午节律）。',
    tabooEn: 'Never reach for sugary snacks or sweetened drinks to beat afternoon sleepiness.',
    tabooEs: 'Evita dulces o bebidas azucaradas para combatir el sueño vespertino.',
    stepsZh: [
      '喝半杯温水润胃清口',
      '闭目靠坐 5 分钟 4-0-7 呼吸，让血液温和流回大脑',
      '过滤下午无关紧要的干扰请求',
      '以从容稳步重启工作',
    ],
    stepsEn: [
      'Drink half a glass of plain warm water',
      'Sit resting softly for 5 min with 4-0-7 breaths',
      'Decline low-value distractions calmly',
      'Step steadily into afternoon tasks',
    ],
    stepsEs: [
      'Bebe medio vaso de agua tibia natural',
      'Reposa sentado 5 min respirando suavemente 4-0-7',
      'Filtra distracciones menores de la tarde',
      'Retoma tu labor con calma firme',
    ],
  },
  14: {
    suitability: 'optional_light',
    recommendedMin: 10,
    postureZh: '于禅垫直腰盘腿双盘打坐，双肩刻意向下垂落一寸，释放下午焦躁。',
    postureEn: 'Sit tall cross-legged in full lotus letting shoulders drop downward on every exhale.',
    postureEs: 'Siéntate en loto completo con piernas cruzadas dejando caer los hombros al exhalar.',
    breathDetailZh: '4-0-7 退符观馋呼吸：馋念或倦意升起时，只加长呼气而不对抗。',
    breathDetailEn: '4-0-7 urge-surfing breath: lengthen each exhale whenever afternoon snack urges arise.',
    breathDetailEs: 'Respiración 4-0-7 para surfear antojos vespertinos sin luchar.',
    mindMethodZh: '未正「遁世去位」：把想吃零食、想摸鱼刷屏的那股心火当成窗外雨水——只看不追，念自平。',
    mindMethodEn: 'Watch late-afternoon boredom or cravings like rain outside a window until the wave fades.',
    mindMethodEs: 'Observa el tedio o el apetito pasar como la lluvia sin ceder por impulso.',
    tabooZh: '忌因一点假性饥饿或无聊就破戒啃食。',
    tabooEn: 'Do not mistake habitual afternoon boredom for true nutritional hunger.',
    tabooEs: 'No confundas el aburrimiento vespertino con hambre física real.',
    stepsZh: [
      '喝一杯温水或淡白水，稳住胃壁节律',
      '闭眼听雨声 10 分钟，给浮起的欲望贴上「过客」标签',
      '做 4-0-7 慢呼直至喉舌与腹部重新松软',
      '带着更清醒的自控感继续工作',
    ],
    stepsEn: [
      'Sip a full glass of clean warm water first',
      'Close eyes for 10 min labeling snack urges as passing waves',
      'Hold 4-0-7 slow exhales until stomach and jaw soften',
      'Return with renewed self-command',
    ],
    stepsEs: [
      'Toma un vaso de agua limpia tibia primero',
      'Cierra los ojos 10 min observando los impulsos como olas pasajeras',
      'Mantén exhalaciones 4-0-7 hasta relajar abdomen y mandíbula',
      'Continúa tu tarde con mayor claridad y dominio',
    ],
  },
  15: {
    suitability: 'optional_light',
    recommendedMin: 10,
    postureZh: '先站立伸臂拔背一次，再盘腿双盘打坐，脊柱自然竖直防塌腰。',
    postureEn: 'Stand to lengthen your spine once, then sit cross-legged in full lotus with upright posture.',
    postureEs: 'Estira la espalda de pie una vez y siéntate en loto completo con piernas cruzadas cuidando la postura.',
    breathDetailZh: '清润 4-0-7 呼吸，吸气略微舒展腰背，呼气松开胯与膝。',
    breathDetailEn: 'Smooth 4-0-7 breaths gently broadening the lower back on inhale and releasing hips on exhale.',
    breathDetailEs: 'Respiración 4-0-7 abriendo zona lumbar al inhalar y soltando caderas al exhalar.',
    mindMethodZh: '申初膀胱经当令（天地否转通）：全天水液代谢关键小时！借净水润下、静坐舒通久坐滞闷。',
    mindMethodEn: 'Hydration & circulation reset: water and stillness unblock stale desk energy.',
    mindMethodEs: 'Hidratación y fluidez: agua pura y quietud liberan el estancamiento de oficina.',
    tabooZh: '忌从下午坐到傍晚一滴水不喝且憋尿忍便。',
    tabooEn: 'Never go hours without drinking water or ignore natural bathroom breaks.',
    tabooEs: 'Nunca pases la tarde sin hidratarte ni retrases ir al baño.',
    stepsZh: [
      '先喝 300ml 温水（过午纯净水不破断食）',
      '起立轻扣后腰八髎与命门一分钟',
      '回坐行 4-0-7 疏通呼吸 10 分钟（配海潮声）',
      '清空疲惫，轻松收尾今日核心工作',
    ],
    stepsEn: [
      'Drink 300 ml clean water (keeps fasting clean)',
      'Stand and tap lower back gently for 60 seconds',
      'Sit for 10 min of 4-0-7 fluid breathing with ocean sounds',
      'Finish afternoon priorities with light clarity',
    ],
    stepsEs: [
      'Bebe 300 ml de agua pura',
      'De pie, da palmaditas suaves en la zona lumbar un minuto',
      'Siéntate 10 min respirando 4-0-7 con sonido oceánico',
      'Concluye tus tareas vespertinas con ligereza',
    ],
  },
  16: {
    suitability: 'optional_light',
    recommendedMin: 10,
    postureZh: '收工转至禅垫盘腿双盘打坐，双肩向后展开、两手搓热温腰后再正放膝面。',
    postureEn: 'Sit cross-legged in full lotus with open chest after rubbing palms warmly over your low back.',
    postureEs: 'Siéntate en loto completo con piernas cruzadas y pecho abierto tras calentar la zona lumbar.',
    breathDetailZh: '4-0-7 退潮长呼，每呼气一次便默放掉一件今天遇到的烦心事。',
    breathDetailEn: '4-0-7 tide-ebbing exhale: release one daytime worry per slow breath.',
    breathDetailEs: 'Exhalación 4-0-7 como marea baja, soltando una preocupación por respiración.',
    mindMethodZh: '申正破否：打通上下淤堵——别把工作上的郁气心火憋到回家后向家人爆发，先在坐中消融。',
    mindMethodEn: 'Discharge desk frustration cleanly before heading home so stress stays at work.',
    mindMethodEs: 'Libera frustraciones laborales antes de regresar a casa para cuidar tu paz familiar.',
    tabooZh: '忌带着满腔火气与赶路焦虑直接切换进家庭与晚间。',
    tabooEn: 'Do not carry raw work irritation directly into your evening home life.',
    tabooEs: 'No traslades la tensión laboral directamente a tu entorno nocturno.',
    stepsZh: [
      '列出明天待办并合上工作笔记本（封存日事）',
      '掌心搓热贴敷后腰命门 30 秒',
      '双盘打坐 10 分钟 4-0-7 呼气排空残留烦躁',
      '心轻神明，准时切换至下班状态',
    ],
    stepsEn: [
      'Jot down tomorrow’s list and close work apps deliberately',
      'Warm lower back briefly with rubbed palms',
      'Sit 10 min exhaling lingering pressure via 4-0-7 pace',
      'Close the workday cleanly and cleanly detached',
    ],
    stepsEs: [
      'Anota pendientes de mañana y cierra aplicaciones laborales',
      'Calienta brevemente la zona lumbar con tus palmas',
      'Medita 10 min exhalando presiones en ritmo 4-0-7',
      'Cierra la jornada laboral en paz',
    ],
  },
  17: {
    suitability: 'recommended',
    recommendedMin: 10,
    postureZh: '归家洗净面手后于安静角落盘腿双盘打坐，脊背轻直、下腹舒展无束缚。',
    postureEn: 'Wash hands and face on arriving home, loosen tight belts, and sit quietly cross-legged in full lotus.',
    postureEs: 'Limpia cara y manos al llegar a casa, afloja ropa ajustada y siéntate en loto completo.',
    breathDetailZh: '酉初进入「酉时沐浴」前导：停止一切急促控制，转为柔润自然鼻息。',
    breathDetailEn: 'Enter the Dusk Bathing threshold: soften into unhurried natural nasal flow.',
    breathDetailEs: 'Inicia el umbral del baño vespertino con respiración nasal natural sin prisas.',
    mindMethodZh: '★ 肾经值时起点（观卦）：停止对外追逐，不再制造新焦虑——把散在世界里的心神全部喊回家。',
    mindMethodEn: '★ Key Sunset Shift: stop generating fresh stress and call attention home to nourish Kidney reserves.',
    mindMethodEs: '★ Cambio clave al ocaso: deja de crear estrés nuevo y recoge tu mente a casa.',
    tabooZh: '忌傍晚因贪嘴吃夜宵或空腹剧烈狂练耗伤肾精。',
    tabooEn: 'Avoid impulsive evening snacking or draining high-intensity workouts late in the day.',
    tabooEs: 'Evita atracones nocturnos o entrenamientos extenuantes que desgasten la calma.',
    stepsZh: [
      '换上宽松居家服，洗去面手尘灰（外沐浴）',
      '喝少量温水后安坐 10 分钟远离工作群',
      '任呼吸轻缓出入，不做任何刻意计数',
      '体会黄昏降临的宁静过渡，安稳承接夜晚',
    ],
    stepsEn: [
      'Change into loose comfortable clothes and wash hands/face',
      'Drink a sip of warm water and step off work chats for 10 min',
      'Let breath move lightly without forcing length or counting',
      'Sense evening stillness replacing daytime noise',
    ],
    stepsEs: [
      'Ponte ropa cómoda y limpia rostro y manos al volver a casa',
      'Toma agua tibia y aléjate del teléfono 10 minutos',
      'Deja fluir el aire sin conteos ni rigidez',
      'Acoge la transición tranquila hacia la noche',
    ],
  },
  18: {
    suitability: 'recommended',
    recommendedMin: 15,
    postureZh: '盘腿双盘打坐，垂肩闭目，手结子午诀或轻放膝头，心如秋水明镜。',
    postureEn: 'Sit cross-legged in full lotus with eyes closed, hands relaxed on thighs, mind like a still lake.',
    postureEs: 'Sentado en loto completo con piernas cruzadas, ojos cerrados y mente como lago tranquilo.',
    breathDetailZh: '「酉正沐浴」核心：彻底放下呼吸技术！如观夕阳落海，听自然海潮声自行调匀。',
    breathDetailEn: 'Pure You Bathing: ZERO forced counts—rest awareness in ocean waves and let breath regulate itself.',
    breathDetailEs: 'Baño You puro: cero conteos forzados; descansa oyendo olas del mar.',
    mindMethodZh: '★ 黄昏第一洗心法（观卦 + 耳根圆通绝配）：不迎不拒白日记忆，纯观声音与寂静，肾水自充、神气自清。',
    mindMethodEn: '★ Master Sunset Bath (pairs with Ear-Organ): witness sound and silence equally until daytime fatigue dissolves completely.',
    mindMethodEs: '★ Baño maestro del ocaso: observa sonido y silencio por igual hasta disolver el cansancio.',
    tabooZh: '严禁酉时行强烈武火催气或边复盘白日仇怨边打坐。',
    tabooEn: 'Never replay daytime arguments or force fiery breath drills during twilight bathing.',
    tabooEs: 'Jamás revivas discusiones del día ni fuerces técnicas respiratorias intensas.',
    stepsZh: [
      '闭上眼耳口三宝，开启海潮白噪音（或直开耳根圆通）',
      '放下呼吸控制，像洗澡一样让声音洗净今日心尘',
      '察觉声音生起又寂灭，能闻之心原本澄澈不动',
      '15 分钟后静静吞津，面带微暖与轻松结束晚课',
    ],
    stepsEn: [
      'Close outer gates and listen effortlessly to ocean waves',
      'Drop every breath-control habit and let sound rinse the mind',
      'Notice noise rising and fading inside steady quiet awareness',
      'Finish after 15 min calm, washed clean of workday residue',
    ],
    stepsEs: [
      'Cierra puertas externas y escucha olas del mar sin esfuerzo',
      'Suelta todo control respiratorio y deja que el sonido limpie la mente',
      'Percibe cómo surgen y pasan los sonidos sobre una calma inmóvil',
      'Finaliza tras 15 min renovado y sin peso del día',
    ],
  },
  19: {
    suitability: 'optional_light',
    recommendedMin: 10,
    postureZh: '温和散步后上禅垫盘腿双盘打坐 10 分钟，脊柱微舒、双腿松放自然。',
    postureEn: 'After an easy evening stroll, sit cross-legged in full lotus on your cushion for 10 unhurried minutes.',
    postureEs: 'Tras un paseo ligero, siéntate en loto completo con piernas cruzadas 10 minutos sin rigidez.',
    breathDetailZh: '柔缓 4-0-8 晚间长呼，逐渐把交感兴奋拉向夜间休息档。',
    breathDetailEn: 'Soft 4-0-8 evening exhales gradually shifting nervous tone into night rest.',
    breathDetailEs: 'Exhalaciones suaves 4-0-8 bajando la activación hacia el descanso nocturno.',
    mindMethodZh: '戌初心包经护心：暮蒙降临，少看冲突争吵新闻、少刷短视频，用温暖平和护住一腔清明。',
    mindMethodEn: 'Protect heart-peace under Evening Meng: step away from inflammatory feeds and loud stimulation.',
    mindMethodEs: 'Protege la paz cardíaca en Meng vespertino: evita noticias estridentes y estímulos intensos.',
    tabooZh: '忌睡前三小时看血腥刺激影视或暴食重油夜宵。',
    tabooEn: 'Avoid distressing thrillers, heated debates, or heavy late-night snacks.',
    tabooEs: 'Evita series estresantes, discusiones intensas o cenas pesadas.',
    stepsZh: [
      '远离电子喧嚣，室外缓走 15 分钟后再坐',
      '正坐闭目做 4-0-8 慢呼 10 分钟',
      '让白天的胜负心与焦虑像落叶般静静沉落',
      '保持柔和微笑安度晚间时光',
    ],
    stepsEn: [
      'Step away from noisy feeds for a gentle 15-min walk first',
      'Sit calmly with eyes closed following 4-0-8 slow exhales',
      'Let daytime competitiveness settle like autumn leaves',
      'Spend the evening in warm, unhurried quietness',
    ],
    stepsEs: [
      'Aléjate del ruido digital dando primero un paseo tranquilo',
      'Siéntate con ojos cerrados siguiendo exhalaciones 4-0-8',
      'Deja caer la competitividad del día como hojas suaves',
      'Disfruta el resto de la tarde-noche en serenidad',
    ],
  },
  20: {
    suitability: 'recommended',
    recommendedMin: 15,
    postureZh: '睡前最佳「暮蒙封炉」大坐：温水泡脚后穿袜保暖，盘腿双盘打坐，掌心贴暖丹田。',
    postureEn: 'Primary Night Seal sit: after warm foot-soak, sit cross-legged in full lotus with hands cupped over belly.',
    postureEs: 'Cierre nocturno principal: tras remojar pies, siéntate abrigado en loto completo con manos en el vientre.',
    breathDetailZh: '核心 4-0-8 剥虑长呼：每呼气 8 秒时自觉烦忧层层剥落、热气从心窝下流丹田。',
    breathDetailEn: 'Core 4-0-8 unwinding breath: peel away one layer of mental chatter on each 8s exhale.',
    breathDetailEs: 'Respiración 4-0-8 de cierre: suelta una capa de preocupaciones en cada exhalación de 8s.',
    mindMethodZh: '★ 暮蒙总收功（剥卦）：一阴到五阴，把所有杂念与晚间食欲剥洗干净——心火（离）甘愿下归肾水（坎）深渊安住。',
    mindMethodEn: '★ Master Night Closure (Peeling Away): strip off thoughts and late-night cravings cleanly so Heart-Fire returns peacefully into Kidney stillness.',
    mindMethodEs: '★ Cierre maestro nocturno: limpia pensamientos y antojos tardíos llevando el fuego al reposo profundo.',
    tabooZh: '忌此时强提兴奋神经（禁打激战游戏、禁复盘明天难题）。',
    tabooEn: 'Strictly avoid intense gaming, stressful planning, or late-night stimulation now.',
    tabooEs: 'Evita videojuegos intensos, estrés o estimulación mental en esta hora.',
    stepsZh: [
      '温水泡脚 10 分钟引火下行，随即安坐调匀身姿',
      '伴随绵柔雨声做 15 分钟 4-0-8 慢呼剥落杂念',
      '若念头仍来，可轻持一念（如阿弥陀佛或观呼吸）收摄回中',
      '钟响后双掌轻摩小腹三周，心如止水准备入睡',
    ],
    stepsEn: [
      'Warm feet in water 10 min to draw head-heat downward, then sit',
      'Follow 15 min of 4-0-8 soothing exhales over gentle rain audio',
      'If thoughts linger, anchor gently on breath or one peaceful phrase',
      'Finish with warm palms resting over lower belly ahead of sleep',
    ],
    stepsEs: [
      'Remoja pies en agua tibia 10 min para descender tensión y siéntate',
      'Haz 15 min de exhalaciones 4-0-8 con sonido suave de lluvia',
      'Si persisten ideas, vuelve con suavidad al aire o a una frase serena',
      'Cierra apoyando las palmas tibias sobre el bajo vientre',
    ],
  },
  21: {
    suitability: 'optional_light',
    recommendedMin: 10,
    postureZh: '调暗室内灯光，盖暖双膝于床上或禅垫盘腿双盘打坐，准备熄灯安息。',
    postureEn: 'Dim warm lights and sit cross-legged in full lotus wrapped under a light blanket before lights out.',
    postureEs: 'Atenúa la iluminación y siéntate abrigado en loto completo con piernas cruzadas antes de acostarte.',
    breathDetailZh: '极缓 4-0-8 晚安呼吸，嘴微闭而舌松落、眼皮自然沉重。',
    breathDetailEn: 'Gentle 4-0-8 bedtime breath letting eyelids and tongue grow naturally heavy.',
    breathDetailEs: 'Respiración nocturna 4-0-8 dejando pesados los párpados y la lengua.',
    mindMethodZh: '亥初归坤：三焦百脉渐归大定，彻底放下手机蓝光——让褪黑素顺利接管夜晚修复。',
    mindMethodEn: 'Pure Yin welcomes sleep: drop blue screens so melatonin and deep recovery take over.',
    mindMethodEs: 'La quietud Yin invita al sueño: cero pantallas para proteger tu melatonina.',
    tabooZh: '严禁把手机带入被窝刷到十一点半以后，彻底破功耗神。',
    tabooEn: 'Never bring scrolling screens into bed—blue light shatters deep Kidney restoration.',
    tabooEs: 'Jamás lleves el móvil a la cama; la luz azul rompe el descanso profundo.',
    stepsZh: [
      '开启手机睡眠勿扰模式并放离床头一臂外',
      '依靠软枕闭目做 10 分钟 4-0-8 松全身呼吸',
      '从头皮、眼周、肩臂到脚趾逐段彻底放重',
      '神气归根后直接躺平盖被安寝',
    ],
    stepsEn: [
      'Enable Sleep Focus and set phone outside arm’s reach',
      'Rest propped gently for 10 min of 4-0-8 full-body softening',
      'Release scalp, jaw, shoulders, hips, and toes segment by segment',
      'Lie back smoothly into darkness',
    ],
    stepsEs: [
      'Activa modo sueño y deja el móvil lejos de la cama',
      'Descansa sentado suavemente 10 min con respiración 4-0-8',
      'Relaja cuero cabelludo, mandíbula, hombros, caderas y pies',
      'Recuéstate en silencio para dormir',
    ],
  },
  22: {
    suitability: 'recommended',
    recommendedMin: 10,
    postureZh: '若未眠先盖暖盘腿双盘打坐收摄心火，结束即躺下准备 23:00 前进入深睡。',
    postureEn: 'Sit warmly cross-legged in full lotus if awake to settle before sleep, then lie down before 11 PM.',
    postureEs: 'Siéntate abrigado en loto completo si aún estás despierto y recuéstate antes de las 23h.',
    breathDetailZh: '纯坤无为呼吸：呼气比吸气略长且极轻柔，做到几乎忘掉自己在呼吸。',
    breathDetailEn: 'Effortless Kun breathing—exhales softly longer than inhales until counting fades away.',
    breathDetailEs: 'Respiración sin esfuerzo—exhalaciones largas y suaves hasta olvidarte de contar.',
    mindMethodZh: '★ 睡前归坤（亥正封炉）：一切得失交托大地承托——含光默默、睡前最后 10 分钟静躺即全天最高封炉。',
    mindMethodEn: '★ Final Sleep Entry: entrust every worry to silence—these 10 dark bed-minutes seal the entire 24-hour cycle.',
    mindMethodEs: '★ Sello final antes de dormir: entrega todo al silencio y entra en sueño antes de medianoche.',
    tabooZh: '切勿喝茶咖啡或看高刺激剧情；确保在子时前闭眼入睡。',
    tabooEn: 'No caffeine or stimulating thoughts; aim to be asleep before 23:00.',
    tabooEs: 'Sin estimulantes ni preocupaciones; procura dormir antes de las 23:00.',
    stepsZh: [
      '全部关灯，室内静听微弱夜间虫鸣',
      '感觉身体重量完全交由床垫承托（坤厚载物）',
      '呼气时在心中轻念一声「放」，手心感受小腹微暖',
      '不求完成计时，睡意一来直接自然熟睡',
    ],
    stepsEn: [
      'Turn out all lights and let night crickets settle the room',
      'Feel every ounce of body weight held safely by the bed',
      'Breathe warmth calmly under resting palms over lower belly',
      'If sleep arrives mid-session, surrender straight into rest',
    ],
    stepsEs: [
      'Apaga todas las luces escuchando calma nocturna',
      'Siente el cuerpo entero sostenido con seguridad por la cama',
      'Respira calidez tranquila bajo tus palmas en el abdomen',
      'Si llega el sueño a mitad de la práctica, déjate dormir',
    ],
  },
  23: {
    suitability: 'sleep_priority',
    recommendedMin: 5,
    postureZh: '夜子初候：若已安卧熟睡即合丹道；若偶发晚归未睡，仅温暖盘腿双盘打坐 5 分钟即眠。',
    postureEn: 'Already sound asleep is gold standard; if returning late, take only 5 gentle minutes in full lotus before sleep.',
    postureEs: 'Estar dormido ya cumple el ciclo; si aún estás despierto, haz solo 5 min en loto completo antes de dormir.',
    breathDetailZh: '极微细 4-0-8 睡息，不深吸、不提气、全程松净。',
    breathDetailEn: 'Ultra-soft 4-0-8 sleep breath with zero deep striving.',
    breathDetailEs: 'Respiración 4-0-8 sumamente suave sin forzar.',
    mindMethodZh: '阴尽阳将转（子初护炉）：遵《参同契》「昼夜不卧寐」之大戒，睡沉本身就是在为明日暗蓄真阳。',
    mindMethodEn: 'Obey Wei Boyang’s warning against sleep deprivation: deep unconscious rest rebuilds tomorrow’s vitality.',
    mindMethodEs: 'Cumple la advertencia contra el desvelo: el sueño profundo construye tu vitalidad de mañana.',
    tabooZh: '严格禁止凌晨熬夜练功！熬夜耗尽肾水心阴，绝非参同契正道。',
    tabooEn: 'NEVER sacrifice midnight sleep for late-night practice—sleep deprivation directly depletes vitality.',
    tabooEs: 'JAMÁS sacrifiques sueño de medianoche; trasnochar desgasta directamente la vitalidad.',
    stepsZh: [
      '若已入睡请继续安睡（无需醒来）',
      '若仍未睡，立刻放下一切事物躺上床',
      '掌心暖脐听虫鸣做 5 分钟极柔 4-0-8 呼吸',
      '彻底放空，立刻入眠迎接子正一阳来复',
    ],
    stepsEn: [
      'If already asleep, keep sleeping undisturbed',
      'If still awake, stop all tasks and lie down immediately',
      'Rest warm palms on belly for 5 min of ultra-soft 4-0-8 breathing',
      'Drift straight into sleep ahead of midnight renewal',
    ],
    stepsEs: [
      'Si ya duermes, sigue descansando sin interrupción',
      'Si sigues despierto, deja todo y acuéstate de inmediato',
      'Descansa manos tibias en el abdomen 5 min respirando 4-0-8 suave',
      'Entrégate al sueño profundo para recibir el nuevo ciclo',
    ],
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
  const outline = HOUR_OUTLINES[hour];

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
    outline,
  };
});

export function getCantongqiHourEntry(hour: number): CantongqiHourEntry {
  const safeHour = Number.isFinite(hour) ? Math.floor(hour) : 0;
  const normalized = ((safeHour % 24) + 24) % 24;
  return CANTONGQI_24H_GUIDE[normalized] || CANTONGQI_24H_GUIDE[0];
}

export function getCantongqiHourStageAt(
  hour: number,
  elapsedSec: number,
  totalSec: number
): {
  hourEntry: CantongqiHourEntry;
  stepIndex: number;
  stepZh: string;
  stepEn: string;
  stepEs: string;
  progress: number;
} {
  const hourEntry = getCantongqiHourEntry(hour);
  const safeTotal = Number.isFinite(totalSec) ? Math.max(60, totalSec) : 60;
  const safeElapsed = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const clamped = Math.max(0, Math.min(safeTotal, safeElapsed));
  const progress = clamped / safeTotal;
  const stepIndex =
    progress < 0.25 ? 0 : progress < 0.6 ? 1 : progress < 0.95 ? 2 : 3;
  return {
    hourEntry,
    stepIndex,
    stepZh: hourEntry.outline.stepsZh[stepIndex] || hourEntry.outline.stepsZh[0] || '',
    stepEn: hourEntry.outline.stepsEn[stepIndex] || hourEntry.outline.stepsEn[0] || '',
    stepEs: hourEntry.outline.stepsEs[stepIndex] || hourEntry.outline.stepsEs[0] || '',
    progress,
  };
}

const SYNODIC_MONTH_MS = 29.530588853 * 86400 * 1000;
const REFERENCE_NEW_MOON_UTC = Date.UTC(2000, 0, 6, 18, 14, 0);

/**
 * Pure synodic lunar phase calculator mapped to Wei Boyang's Lunar NaJia (月体纳甲):
 * Zhen-Geng (3) -> Dui-Ding (8) -> Qian-Jia (15) -> Xun-Xin (16) -> Gen-Bing (23) -> Kun-Yi (30).
 */
export function getLunarNaJiaInfo(date: Date = new Date()): LunarNaJiaInfo {
  const safeMs =
    date instanceof Date && Number.isFinite(date.getTime()) ? date.getTime() : Date.now();
  const diffMs = safeMs - REFERENCE_NEW_MOON_UTC;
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
    phaseTitleZh: `农历约${lunarDay}日 · 坤乙晦朔蓄肾水`,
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
    titleZh: '第一步 · 闭三宝降心火（收心定神）',
    titleEn: '1. Guard Three Gates & Calm Heart-Fire',
    titleEs: '1. Cerrar las Puertas y Calmar el Fuego',
    summaryZh:
      '欲念、焦虑皆因心火与神识逐耳目口鼻向外乱飞。坐前闭眼、远屏、闭口微呼吸，先截断外耗，让浮躁心火自动掉头下沉。',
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
      '不靠咬牙忍耐，而用「戊己黄婆」（不偏不倚的温和觉察）轻照下丹田：心火下温肾水元精，水得热化清气上润脑神，躁热立成清明定力。',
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

const CANTONGQI_HANT_PHRASES: Array<[string, string]> = [
  ['干净', '乾淨'],
  ['干燥', '乾燥'],
  ['干渴', '乾渴'],
  ['口干', '口乾'],
  ['咽干', '咽乾'],
  ['烧干', '燒乾'],
  ['开干', '開幹'],
  ['农历', '農曆'],
  ['日历', '日曆'],
  ['阳历', '陽曆'],
  ['阴历', '陰曆'],
  ['回复', '回覆'],
  ['看表', '看錶'],
  ['随着', '隨著'],
  ['带着', '帶著'],
  ['复苏', '復甦'],
];

const CANTONGQI_HANT_CHAR_MAP: Record<string, string> = {
  '万': '萬', '与': '與', '专': '專', '业': '業', '东': '東', '丝': '絲', '两': '兩', '严': '嚴',
  '丧': '喪', '个': '個', '临': '臨', '举': '舉', '为': '為', '义': '義', '乐': '樂', '习': '習',
  '乡': '鄉', '书': '書', '乱': '亂', '争': '爭', '于': '於', '亏': '虧', '仅': '僅', '从': '從',
  '众': '眾', '会': '會', '传': '傳', '伤': '傷', '伪': '偽', '体': '體', '余': '餘', '侠': '俠',
  '倾': '傾', '养': '養', '内': '內', '农': '農', '冲': '衝', '决': '決', '净': '淨', '准': '準',
  '减': '減', '几': '幾', '刚': '剛', '创': '創', '别': '別', '划': '劃', '则': '則', '剥': '剝',
  '剧': '劇', '办': '辦', '务': '務', '动': '動', '劲': '勁', '劳': '勞', '势': '勢', '医': '醫',
  '华': '華', '参': '參', '双': '雙', '发': '發', '变': '變', '叠': '疊', '叶': '葉', '后': '後',
  '听': '聽', '启': '啟', '响': '響', '唤': '喚', '嚣': '囂', '压': '壓', '却': '卻', '历': '歷',
  '厉': '厲', '国': '國', '图': '圖', '圆': '圓', '坏': '壞', '块': '塊', '圣': '聖', '坚': '堅',
  '堕': '墮', '垫': '墊', '声': '聲', '壳': '殼', '处': '處', '备': '備', '复': '復', '头': '頭',
  '奋': '奮', '壮': '壯', '学': '學', '宁': '寧', '实': '實', '宝': '寶', '宫': '宮', '宽': '寬',
  '宾': '賓', '寝': '寢', '对': '對', '导': '導', '将': '將', '尘': '塵', '尽': '盡', '尝': '嘗',
  '层': '層', '属': '屬', '岭': '嶺', '巅': '巔', '师': '師', '带': '帶', '帘': '簾', '并': '並',
  '广': '廣', '废': '廢', '应': '應', '开': '開', '弃': '棄', '张': '張', '弥': '彌', '弯': '彎',
  '强': '強', '归': '歸', '当': '當', '录': '錄', '彻': '徹', '怀': '懷', '忧': '憂', '态': '態',
  '忆': '憶', '总': '總', '恼': '惱', '悬': '懸', '惊': '驚', '惫': '憊', '惯': '慣', '愿': '願',
  '懒': '懶', '戏': '戲', '战': '戰', '户': '戶', '执': '執', '扩': '擴', '扰': '擾', '护': '護',
  '担': '擔', '择': '擇', '换': '換', '据': '據', '摄': '攝', '撑': '撐', '敛': '斂', '数': '數',
  '断': '斷', '无': '無', '时': '時', '昼': '晝', '显': '顯', '晓': '曉', '晕': '暈', '暂': '暫',
  '术': '術', '机': '機', '杀': '殺', '杂': '雜', '权': '權', '条': '條', '来': '來', '松': '鬆',
  '极': '極', '构': '構', '栖': '棲', '枢': '樞', '标': '標', '样': '樣', '档': '檔', '梦': '夢',
  '欢': '歡', '残': '殘', '毕': '畢', '气': '氣', '泽': '澤', '浅': '淺', '浊': '濁', '济': '濟',
  '浓': '濃', '渊': '淵', '涤': '滌', '润': '潤', '涩': '澀', '渐': '漸', '温': '溫', '游': '遊',
  '滞': '滯', '满': '滿', '滤': '濾', '潜': '潛', '灭': '滅', '灯': '燈', '灵': '靈', '炉': '爐',
  '烂': '爛', '点': '點', '炼': '煉', '烦': '煩', '烧': '燒', '热': '熱', '爱': '愛', '状': '狀',
  '犹': '猶', '环': '環', '现': '現', '琐': '瑣', '电': '電', '畅': '暢', '疗': '療', '痴': '癡',
  '盖': '蓋', '盘': '盤', '睁': '睜', '码': '碼', '确': '確', '禅': '禪', '离': '離', '积': '積',
  '称': '稱', '稳': '穩', '穷': '窮', '窜': '竄', '窝': '窩', '竖': '豎', '笔': '筆', '筑': '築',
  '签': '簽', '简': '簡', '紧': '緊', '纠': '糾', '纪': '紀', '约': '約', '纯': '純', '纳': '納',
  '纷': '紛', '纸': '紙', '纽': '紐', '线': '線', '练': '練', '细': '細', '终': '終', '经': '經',
  '结': '結', '绕': '繞', '给': '給', '绝': '絕', '统': '統', '继': '繼', '绪': '緒', '续': '續',
  '绳': '繩', '维': '維', '绵': '綿', '绷': '繃', '绸': '綢', '绿': '綠', '缓': '緩', '纬': '緯',
  '缚': '縛', '纲': '綱', '网': '網', '罗': '羅', '缠': '纏', '缭': '繚', '耸': '聳', '肠': '腸',
  '肤': '膚', '肾': '腎', '胀': '脹', '胁': '脅', '胜': '勝', '胶': '膠', '脉': '脈', '脏': '臟',
  '脐': '臍', '脑': '腦', '脚': '腳', '脱': '脫', '腾': '騰', '节': '節', '苏': '蘇', '荣': '榮',
  '药': '藥', '营': '營', '蓝': '藍', '虑': '慮', '虚': '虛', '虫': '蟲', '蚀': '蝕', '补': '補',
  '袜': '襪', '见': '見', '观': '觀', '规': '規', '视': '視', '觉': '覺', '讫': '訖', '计': '計',
  '认': '認', '让': '讓', '议': '議', '讯': '訊', '记': '記', '设': '設', '诀': '訣', '识': '識',
  '诊': '診', '诉': '訴', '译': '譯', '话': '話', '询': '詢', '语': '語', '误': '誤', '诱': '誘',
  '请': '請', '读': '讀', '课': '課', '调': '調', '谈': '談', '谢': '謝', '诫': '誡', '负': '負',
  '责': '責', '贤': '賢', '账': '賬', '质': '質', '贪': '貪', '贴': '貼', '贵': '貴', '费': '費',
  '赶': '趕', '趋': '趨', '跃': '躍', '躯': '軀', '车': '車', '轨': '軌', '转': '轉', '轮': '輪',
  '软': '軟', '轻': '輕', '载': '載', '较': '較', '轴': '軸', '辏': '輳', '辐': '輻', '辔': '轡',
  '辖': '轄', '辙': '轍', '边': '邊', '达': '達', '过': '過', '运': '運', '还': '還', '这': '這',
  '进': '進', '远': '遠', '违': '違', '迟': '遲', '迹': '跡', '适': '適', '选': '選', '邻': '鄰',
  '释': '釋', '里': '裡', '针': '針', '钟': '鐘', '铃': '鈴', '铅': '鉛', '锁': '鎖', '锋': '鋒',
  '键': '鍵', '镜': '鏡', '长': '長', '门': '門', '闭': '閉', '闲': '閒', '间': '間', '闷': '悶',
  '闻': '聞', '阀': '閥', '阅': '閱', '阖': '闔', '防': '防', '阳': '陽', '阴': '陰', '陆': '陸',
  '阶': '階', '际': '際', '随': '隨', '隐': '隱', '难': '難', '静': '靜', '顶': '頂', '顺': '順',
  '须': '須', '颈': '頸', '颌': '頜', '频': '頻', '题': '題', '颜': '顏', '额': '額', '风': '風',
  '飘': '飄', '飞': '飛', '饥': '饑', '饭': '飯', '饮': '飲', '饱': '飽', '饿': '餓', '馋': '饞',
  '驼': '駝', '鱼': '魚', '鸟': '鳥', '鸣': '鳴', '鸿': '鴻', '麦': '麥', '黄': '黃', '齐': '齊',
  '龙': '龍',
};

/**
 * Converts Cantongqi Simplified Chinese schedule, fire-clock, NaJia, anchor,
 * and disclaimer copy into Traditional Chinese while preserving 丑時, 暮蒙,
 * 只, 掌面, 干擾, 疲累, and 系.
 */
export function toZhHantCantongqiText(input: string): string {
  if (!input) return input;
  let text = input;
  for (const [src, dst] of CANTONGQI_HANT_PHRASES) {
    if (text.includes(src)) {
      text = text.split(src).join(dst);
    }
  }
  let out = '';
  for (const ch of text) {
    out += CANTONGQI_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}

type CantongqiDisclaimerLocaleKey =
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

const CANTONGQI_DISCLAIMER_I18N: Record<
  CantongqiDisclaimerLocaleKey,
  { short: string; full: string }
> = {
  ja: {
    short:
      '⚠️ 無料の古典学習と安全案内：本機能は100%無料で、伝統文化の学習と穏やかな呼吸ケアを目的としています（医療助言ではありません）。夜ふかしや無理な息止めは厳禁です。',
    full:
      '【健康・実践・古典学習に関する免責事項】\n' +
      '1. 完全無料・非医療：本コーナーに収録された『周易参同契』原文・解説および24時間リズム指針はすべて100%無料です。文化学習と穏やかなリラックスを目的としており、医療上の助言・診断・治療を行うものではありません。\n' +
      '2. 極端な実践の禁止：深夜に無理をして起き続けたり、強い息止めや腹圧をかける行法は固く禁じます。夜間の十分な睡眠を常に最優先してください。\n' +
      '3. 女性と体調への配慮：強い息止めを伴う案内は安全のため女性向けに無効化されています。女性や深い断食中の方は穏やかな自然呼吸のみを行い、生理中・妊娠中・めまい・持病がある場合は安静にしてください。\n' +
      '4. 練習中にふらつき・胸の圧迫感・息切れなど違和感を感じた場合は直ちに中止し、医師にご相談ください。',
  },
  ko: {
    short:
      '⚠️ 무료 고전 학습 및 안전 안내: 100% 무료 문화 학습과 부드러운 마음챙김용이며 의학적 조언이 아닙니다. 밤샘 좌선이나 무리한 호흡 정지는 삼가고 자연스러운 호흡을 유지하세요.',
    full:
      '【건강·수련·고전 학습 면책 고지】\n' +
      '1. 100% 무료 및 교육 목적: 본 모듈의 참동계 원문, 해설 및 24시간 리듬 가이드는 영구 무료이며 역사적 연구와 부드러운 휴식을 위한 것으로, 의학적 조언·진단·치료가 아닙니다.\n' +
      '2. 극단적 수련 금지: 수면을 박탈하며 밤새 앉아 있거나, 무리하게 숨을 참거나 복압을 가하는 행위는 엄격히 권하지 않습니다. 늦은 밤에는 충분한 수면이 최우선입니다.\n' +
      '3. 여성 및 건강 유의사항: 호흡 정지 수련은 여성 안전을 위해 비활성화됩니다. 여성과 장기 단식자는 부드러운 자연 코호흡만 유지하고, 생리·임신·어지럼증·고혈압·질환 시에는 완전히 휴식하세요.\n' +
      '4. 어지러움, 호흡 곤란, 가슴 답답함 또는 불편감이 느껴지면 즉시 중단하고 전문 의료진과 상담하세요.',
  },
  fr: {
    short:
      '⚠️ Avis Culturel Gratuit & Sécurité : étude classique et pleine conscience douce 100 % gratuites — PAS un avis médical. Ne privez jamais votre sommeil et ne forcez pas l’apnée.',
    full:
      'Avertissement Santé, Pratique & Étude Culturelle\n' +
      '1. 100 % Gratuit & Éducatif : Tous les textes du Cantongqi, leurs traductions et les repères horaires sont gratuits à vie et fournis uniquement pour l’étude culturelle, la réflexion circadienne et la détente douce. Ceci ne constitue ni un avis, ni un diagnostic, ni un traitement médical.\n' +
      '2. Zéro Pratique Extrême : L’application déconseille strictement de veiller la nuit pour méditer, de forcer des apnées prolongées ou d’exercer des pressions internes. Un sommeil suffisant reste prioritaire la nuit.\n' +
      '3. Précautions Féminines & Médicales : Les exercices de rétention d’air sont désactivés pour la sécurité des femmes. Privilégiez une respiration nasale douce et reposez-vous complètement en cas de règles, grossesse, vertiges, hypertension ou malaise.\n' +
      '4. Arrêtez immédiatement et consultez un professionnel de santé en cas d’étourdissement, d’essoufflement ou d’oppression thoracique.',
  },
  de: {
    short:
      '⚠️ Kostenloser Kultur- & Sicherheitshinweis: 100 % kostenloses Klassiker-Studium & sanfte Achtsamkeit — KEIN medizinischer Rat. Schlaf nicht entziehen und Atem anhalten vermeiden.',
    full:
      'Hinweis zu Gesundheit, Praxis & Kulturstudium\n' +
      '1. 100 % Kostenlos & Kulturell: Alle Cantongqi-Texte, Übersetzungen und 24h-Achtsamkeits Impulse sind dauerhaft kostenlos und dienen ausschließlich dem kulturellen Studium und sanfter Entspannung — keine medizinische Beratung, Diagnose oder Therapie.\n' +
      '2. Keine Extrempraktiken: Das Wachbleiben zur Meditation über Nacht, erzwungene lange Atempausen oder angespannte Körpermanöver werden strikt abgelehnt. Ausreichender Nachtschlaf hat stets Vorrang.\n' +
      '3. Schutz für Frauen & Gesundheit: Atemanhaltetechniken sind aus Sicherheitsgründen für Frauen deaktiviert. Bleiben Sie bei sanfter, unangestrengter Nasenatmung und ruhen Sie bei Menstruation, Schwangerschaft, Schwindel oder Bluthochdruck.\n' +
      '4. Bei Schwindel, Atemnot oder Brustenge sofort abbrechen und ärztlichen Rat einholen.',
  },
  pt: {
    short:
      '⚠️ Aviso Gratuito e de Segurança: estudo clássico e atenção plena suave 100% gratuitos — NÃO é aconselhamento médico. Nunca prive o sono nem force retenções de ar.',
    full:
      'Aviso de Saúde, Prática e Estudo Cultural\n' +
      '1. 100% Gratuito e Educativo: Todos os textos clássicos do Cantongqi, traduções e guias de 24 horas são permanentemente gratuitos apenas para estudo cultural e relaxamento leve. Não constituem orientação, diagnóstico ou tratamento médico.\n' +
      '2. Zero Práticas Extremas: O aplicativo desencoraja estritamente virar a noite meditando, forçar apneias prolongadas ou realizar manobras intensas. Dormir bem à noite é sempre prioridade.\n' +
      '3. Precauções Femininas e Médicas: Retenções respiratórias são desativadas por segurança feminina. Mantenha respiração nasal suave e descanse durante menstruação, gravidez, tontura ou hipertensão não controlada.\n' +
      '4. Pare imediatamente e consulte um profissional de saúde ao sentir tontura, falta de ar ou aperto no peito.',
  },
  it: {
    short:
      '⚠️ Avviso Culturale Gratuito e Sicurezza: studio classico e mindfulness dolce 100% gratuiti — NON è consiglio medico. Non togliere ore al sonno e non forzare apnee.',
    full:
      'Informativa su Salute, Pratica e Studio Culturale\n' +
      '1. 100% Gratuito ed Educativo: Tutti i testi classici del Cantongqi, le traduzioni e le guide sulle 24 ore sono gratuiti per sempre a solo scopo di studio culturale e rilassamento leggero. Non sostituiscono pareri, diagnosi o cure mediche.\n' +
      '2. Nessuna Pratica Estrema: È fortemente sconsigliato restare svegli la notte per meditare o forzare lunghe apnee. Il riposo notturno adeguato ha sempre la priorità.\n' +
      '3. Precauzioni Femminili e Mediche: Gli esercizi di ritenzione del respiro sono disattivati per la sicurezza femminile. Mantieni un respiro nasale naturale e riposa in caso di ciclo, gravidanza, capogiri o ipertensione.\n' +
      '4. Interrompi subito e consulta un medico in caso di capogiri, fiato corto o oppressione toracica.',
  },
  ru: {
    short:
      '⚠️ Бесплатное культурное чтение и безопасность: тексты и мягкая осознанность 100% бесплатны — НЕ медицинский совет. Не жертвуйте сном и не задерживайте дыхание силой.',
    full:
      'Уведомление о здоровье, практике и культурном изучении\n' +
      '1. 100% бесплатно и в образовательных целях: Все тексты трактата Цаньтунци, переводы и суточные ориентиры полностью бесплатны и предназначены только для культурного чтения и мягкого отдыха. Они не являются медицинской консультацией, диагнозом или лечением.\n' +
      '2. Никаких экстремальных практик: Строго не рекомендуется бодрствовать по ночам ради медитации или насильно задерживать дыхание. Полноценный ночной сон всегда на первом месте.\n' +
      '3. Меры предосторожности: Задержки дыхания отключены для женской безопасности. Сохраняйте мягкое естественное носовое дыхание и отдыхайте при беременности, менструации, головокружении или недомогании.\n' +
      '4. При головокружении, одышке или дискомфорте в груди немедленно остановитесь и обратитесь к врачу.',
  },
  ar: {
    short:
      '⚠️ إشعار ثقافي مجاني للسلامة: المحتوى مجاني 100% للدراسة الكلاسيكية والاسترخاء اللطيف فقط — وليس نصيحة طبية. لا تحرم نفسك من النوم ولا تجبر حبس النفس.',
    full:
      'إخلاء مسؤولية حول الصحة والممارسة والدراسة الثقافية\n' +
      '1. مجاني 100% ولأغراض ثقافية فقط: جميع نصوص تسانتونغتشي الكلاسيكية وترجماتها وإرشادات الـ24 ساعة مجانية دائماً للتأمل الثقافي والهدوء اللطيف، ولا تمثل نصيحة أو تشخيصاً أو علاجاً طبياً.\n' +
      '2. منع الممارسات القاسية: يُمنع تماماً السهر الليلي للتأمل أو حبس النفس القسري أو أي مجهود بدني شاق؛ يظل النوم الليلي الكافي أولوية دائماً.\n' +
      '3. احتياطات السلامة للنساء والحالات الصحية: تم تعطيل تمارين حبس النفس لحماية النساء. التزمي بالتنفس الأنفي اللطيف وتوقفي للراحة أثناء الحيض أو الحمل أو الدوار أو ارتفاع الضغط.\n' +
      '4. توقف فوراً واستشر طبيباً مختصاً إذا شعرت بدوار أو ضيق في التنفس أو ألم في الصدر.',
  },
  hi: {
    short:
      '⚠️ निःशुल्क सांस्कृतिक अध्ययन एवं सुरक्षा सूचना: यह 100% निःशुल्क सांस्कृतिक पठन और सौम्य सजगता हेतु है — चिकित्सीय सलाह नहीं। नींद न त्यागें और श्वास बलपूर्वक न रोकें।',
    full:
      'स्वास्थ्य, अभ्यास एवं सांस्कृतिक अध्ययन अस्वीकरण\n' +
      '1. 100% निःशुल्क और शैक्षिक: त्सांतोंगछी के सभी शास्त्रीय पाठ, अनुवाद और 24-घंटे की मार्गदर्शिका सदैव निःशुल्क हैं तथा केवल सांस्कृतिक अध्ययन व शांत विश्राम हेतु हैं। यह चिकित्सीय परामर्श, निदान या उपचार नहीं है।\n' +
      '2. चरम अभ्यास निषेध: रात में जागकर ध्यान करना या बलपूर्वक श्वास रोकना पूर्णतः वर्जित है। रात्रि में पर्याप्त गहरी नींद सदैव सर्वोपरि है।\n' +
      '3. महिला एवं स्वास्थ्य सावधानियाँ: महिला सुरक्षा हेतु श्वास-रोक अभ्यास अक्षम हैं। केवल सहज नासिका श्वास रखें तथा मासिक धर्म, गर्भावस्था, चक्कर या अस्वस्थता में विश्राम करें।\n' +
      '4. चक्कर, सांस फूलने या सीने में जकड़न महसूस होने पर तुरंत अभ्यास रोकें और चिकित्सक से परामर्श लें।',
  },
  th: {
    short:
      '⚠️ ประกาศการเรียนรู้และปลอดภัยฟรี 100%: เนื้อหาคัมภีร์และการฝึกสติอย่างอ่อนโยนนี้ฟรีตลอดชีพ — ไม่ใช่คำแนะนำทางการแพทย์ ห้ามอดนอนหรือกลั้นหายใจฝืนร่างกาย',
    full:
      'คำชี้แจงด้านสุขภาพ การฝึกปฏิบัติ และการศึกษาทางวัฒนธรรม\n' +
      '1. ฟรี 100% เพื่อการศึกษาทางวัฒนธรรม: คัมภีร์ช่านถงชี่ คำแปล และแนวทางจังหวะ 24 ชั่วโมงเปิดให้ใช้งานฟรีตลอดไป เพื่อการเรียนรู้และผ่อนคลายอย่างอ่อนโยนเท่านั้น ไม่ถือเป็นคำแนะนำ การวินิจฉัย หรือการรักษาทางการแพทย์\n' +
      '2. งดการฝึกแบบหักโหม: ไม่สนับสนุนการอดนอนเพื่อนั่งสมาธิ การกลั้นลมหายใจฝืนร่างกาย หรือการฝึกที่ก่อให้เกิดแรงกดดันภายใน การนอนหลับพักผ่อนยามค่ำคืนสำคัญที่สุดเสมอ\n' +
      '3. ข้อควรระวังสำหรับสตรีและสุขภาพ: ปิดการฝึกกลั้นลมหายใจเพื่อความปลอดภัยของสตรี ควรหายใจทางจมูกตามธรรมชาติอย่างนุ่มนวล และพักผ่อนเต็มที่ระหว่างมีประจำเดือน ตั้งครรภ์ หรือมีอาการเวียนศีรษะ\n' +
      '4. หากรู้สึกหน้ามืด หายใจลำบาก หรือแน่นหน้าอก ให้หยุดฝึกทันทีและปรึกษาแพทย์ผู้เชี่ยวชาญ',
  },
  vi: {
    short:
      '⚠️ Lưu ý Văn hóa Miễn phí & An toàn: học cổ thư và tĩnh tâm nhẹ nhàng miễn phí 100% — KHÔNG phải lời khuyên y tế. Tuyệt đối không thức khuya hay ép nín thở.',
    full:
      'Tuyên bố Miễn trừ Trách nhiệm Sức khỏe & Nghiên cứu Văn hóa\n' +
      '1. Miễn phí 100% & Mang tính Giáo dục: Toàn bộ văn bản Tham Đồng Khế, bản dịch và hướng dẫn 24 giờ đều miễn phí vĩnh viễn, chỉ phục vụ nghiên cứu văn hóa và thư giãn nhẹ nhàng, không thay thế tư vấn, chẩn đoán hay điều trị y khoa.\n' +
      '2. Không Thực hành Cực đoan: Ứng dụng phản đối việc thức thâu đêm ngồi thiền, ép nín thở kéo dài hay gắng sức quá mức. Giấc ngủ ban đêm luôn là ưu tiên hàng đầu.\n' +
      '3. Lưu ý Cho Phụ nữ & Sức khỏe: Các bài nín thở được tắt vì an toàn cho phụ nữ. Hãy thở mũi tự nhiên nhẹ nhàng và nghỉ ngơi hoàn toàn khi hành kinh, mang thai, chóng mặt hoặc huyết áp cao.\n' +
      '4. Dừng ngay lập tức và hỏi ý kiến bác sĩ nếu bạn thấy choáng váng, khó thở hoặc tức ngực.',
  },
  id: {
    short:
      '⚠️ Pemberitahuan Budaya Gratis & Keamanan: studi klasik & mindfulness lembut 100% gratis — BUKAN saran medis. Jangan kurangi jam tidur atau memaksa tahan napas.',
    full:
      'Penafian Kesehatan, Praktik & Studi Budaya\n' +
      '1. 100% Gratis & Edukatif: Seluruh teks klasik Cantongqi, terjemahan, dan panduan 24 jam gratis selamanya hanya untuk studi budaya, refleksi ritme harian, dan relaksasi lembut — bukan nasihat, diagnosis, atau pengobatan medis.\n' +
      '2. Tanpa Praktik Ekstrem: Aplikasi melarang begadang demi meditasi atau memaksa menahan napas secara agresif. Tidur malam yang cukup selalu menjadi prioritas utama.\n' +
      '3. Perhatian Wanita & Medis: Latihan menahan napas dinonaktifkan demi keamanan wanita. Gunakan pernapasan hidung yang lembut dan beristirahatlah penuh saat menstruasi, hamil, pusing, atau hipertensi.\n' +
      '4. Hentikan segera dan konsultasikan dengan tenaga medis jika Anda merasa pusing, sesak napas, atau tidak nyaman di dada.',
  },
};

export function localizeCantongqiDisclaimer(
  language: Language | string
): { short: string; full: string } {
  if (isTraditionalChineseLanguage(language)) {
    return {
      short: toZhHantCantongqiText(CANTONGQI_DISCLAIMER.shortZh),
      full: toZhHantCantongqiText(CANTONGQI_DISCLAIMER.fullZh),
    };
  }
  if (isChineseLanguage(language)) {
    return {
      short: CANTONGQI_DISCLAIMER.shortZh,
      full: CANTONGQI_DISCLAIMER.fullZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      short: CANTONGQI_DISCLAIMER.shortEs,
      full: CANTONGQI_DISCLAIMER.fullEs,
    };
  }
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const key = base === 'in' ? 'id' : base;
  if (Object.prototype.hasOwnProperty.call(CANTONGQI_DISCLAIMER_I18N, key)) {
    return CANTONGQI_DISCLAIMER_I18N[key as CantongqiDisclaimerLocaleKey];
  }
  return {
    short: CANTONGQI_DISCLAIMER.shortEn,
    full: CANTONGQI_DISCLAIMER.fullEn,
  };
}

export type CantongqiStageId =
  | 'zhun_settle'
  | 'advance_breath'
  | 'nurture_core'
  | 'seal_yang'
  | 'bath_stop'
  | 'bath_wash'
  | 'bath_center'
  | 'bath_close'
  | 'yin_collect'
  | 'retreat_exhale'
  | 'yin_hide'
  | 'seal_night';

interface CantongqiStageTemplateVars {
  branch: string;
  hexagram: string;
  breath: string;
  focus: string;
  action: string;
}

interface CantongqiStageTemplate {
  short: string;
  title: (v: CantongqiStageTemplateVars) => string;
  guidance: (v: CantongqiStageTemplateVars) => string;
}

const CANTONGQI_SLOT_ID_META: Record<number, CantongqiStageTemplateVars> = {
  0: {
    branch: 'Zi (23.00–01.00)',
    hexagram: 'Kembali (Fu · 1 Yang)',
    breath: 'Napas lembut 4-2-6 · Jaga percikan awal',
    focus: 'Kehangatan perut bawah (duduk atau berbaring)',
    action: 'Jika sudah tidur, tidur nyenyak adalah alkimia tertinggi. Jika masih terjaga, duduk lembut 10 menit dengan napas halus lalu tidur.',
  },
  1: {
    branch: 'Chou (01.00–03.00)',
    hexagram: 'Mendekat (Lin · 2 Yang)',
    breath: 'Napas perut lambat 4-0-6',
    focus: 'Berat tubuh menyeluruh & rusuk rileks',
    action: 'Waktu untuk tidur lelap; jika terbangun sebentar, duduk tenang 5 menit dengan hembusan lembut agar pikiran mereda dan kembali tidur.',
  },
  2: {
    branch: 'Yin (03.00–05.00)',
    hexagram: 'Damai (Tai · 3 Yang)',
    breath: 'Napas hidung jernih 4-2-6',
    focus: 'Tengah dada lapang & udara segar',
    action: 'Latihan bangun pagi tradisional: saat bangun sebelum fajar, luangkan 15 menit hening membuka dada dan menata niat jernih.',
  },
  3: {
    branch: 'Mao (05.00–07.00)',
    hexagram: 'Kuasa Agung (Dazhuang · 4 Yang)',
    breath: 'Napas alami tanpa paksa · Hentikan kendali',
    focus: 'Keberadaan tubuh seimbang tanpa paksa',
    action: 'Gerbang Pembasuhan Pagi Cantongqi: minum air hangat setelah bangun, lalu duduk 10 menit tanpa memaksa napas agar hari dimulai tenang.',
  },
  4: {
    branch: 'Chen (07.00–09.00)',
    hexagram: 'Terobosan (Guai · 5 Yang)',
    breath: 'Napas hidung jernih 4-1-5',
    focus: 'Kehangatan ulu hati & fokus utama hari ini',
    action: 'Luangkan 5 menit fokus sebelum sarapan atau kerja mendalam untuk menenangkan pencernaan dan mengunci prioritas utama hari ini.',
  },
  5: {
    branch: 'Si (09.00–11.00)',
    hexagram: 'Langit Kreatif (Qian · 6 Yang)',
    breath: 'Napas terukur 4-2-6 · Tidak tergesa',
    focus: 'Kejernihan dahi lembut tanpa tegang',
    action: 'Pada puncak energi siang (6 Yang), jeda 5 menit agar semangat tinggi tetap tenang, tidak gelisah atau terlalu panas.',
  },
  6: {
    branch: 'Wu (11.00–13.00)',
    hexagram: 'Berjumpa (Gou · 1 Yin)',
    breath: 'Hembusan sejuk 4-0-8 · Tenangkan api hati',
    focus: 'Pusat dada lembut dan sejuk',
    action: 'Titik balik harian dari maju ke surut! Selaras dengan NoonFast: duduk 10 menit saat puasa sore dimulai untuk menyejukkan hati dan perut.',
  },
  7: {
    branch: 'Wei (13.00–15.00)',
    hexagram: 'Mundur (Dun · 2 Yin)',
    breath: 'Hembusan halus 4-0-7 · Melangkah mundur tenang',
    focus: 'Punggung atas rileks & perut membumi',
    action: 'Cocok saat rasa ingin makan atau lelah sore muncul: tarik perhatian ke dalam selama 10 menit dan amati dorongan berlalu seperti hujan.',
  },
  8: {
    branch: 'Shen (15.00–17.00)',
    hexagram: 'Terhenti (Pi · 3 Yin)',
    breath: 'Napas halus 4-0-7 · Hidrasi & lepas kaku',
    focus: 'Punggung bawah hangat & aliran lancar',
    action: 'Minum segelas penuh air putih lebih dulu, lalu duduk 10 menit untuk melepaskan kaku punggung bawah dan kejenuhan sore.',
  },
  9: {
    branch: 'You (17.00–19.00)',
    hexagram: 'Perenungan (Guan · 4 Yin)',
    breath: 'Napas alami tanpa upaya · Pengamatan murni',
    focus: 'Kesadaran lapang & transisi senja yang tenang',
    action: 'Gerbang Pembasuhan Kedua: sebelum beralih ke malam, luangkan 15 menit tenang membasuh sisa stres kerja hari ini.',
  },
  10: {
    branch: 'Xu (19.00–21.00)',
    hexagram: 'Terbelah (Bo · 5 Yin)',
    breath: 'Hembusan lambat 4-0-8 · Kupas bising pikiran',
    focus: 'Perut hangat & kaki membumi tenang',
    action: 'Penutupan Meng petang hari: kupas perlahan pikiran larut malam dan selera makan selama 15 menit sebelum beristirahat.',
  },
  11: {
    branch: 'Hai (21.00–23.00)',
    hexagram: 'Bumi Yin Murni (Kun · 0 Yang)',
    breath: 'Napas selembut bulu 4-0-8 · Siap tidur',
    focus: 'Ditemani bumi · Pelepasan total',
    action: 'Akhir siklus 24 jam: duduk atau berbaring 10 menit melepas rahang, kelopak mata, dan anggota tubuh, lalu padamkan lampu.',
  },
};

export const CANTONGQI_STAGE_TEMPLATES_I18N: Record<
  CantongqiDisclaimerLocaleKey,
  Record<CantongqiStageId, CantongqiStageTemplate>
> = {
  ja: {
    zhun_settle: {
      short: '静かに整える',
      title: (v) => `姿勢を整える · ${v.hexagram}`,
      guidance: (v) => `${v.branch}は背筋をやさしく伸ばし、肩の力を抜いて、感覚を無理に追わずそっと目を閉じます。`,
    },
    advance_breath: {
      short: '温かな呼吸',
      title: (v) => `陽気を育む · ${v.breath}`,
      guidance: (v) => `とろ火を保つように穏やかな鼻呼吸を続けましょう：${v.action}`,
    },
    nurture_core: {
      short: 'やさしく育む',
      title: (v) => `${v.focus}に安住する`,
      guidance: (v) => `「${v.focus}」に力みのない軽やかな意識を置きます。頑張りすぎず、散乱もさせずに保ちます。`,
    },
    seal_yang: {
      short: '安らぎを保つ',
      title: () => '締めくくって次の一歩へ',
      guidance: () => '終わりの鐘が鳴ったら、両手で顔を包んでぬくもりを感じ、澄んだ活力を次の行動へつなげましょう。',
    },
    bath_stop: {
      short: 'ひと休みする',
      title: (v) => `卯酉の沐浴 · ${v.hexagram}`,
      guidance: (v) => `『参同契』において${v.branch}は陰陽が交わる沐浴の節。呼吸を操る意識をすべて手放します。`,
    },
    bath_wash: {
      short: '心を清める',
      title: (v) => `心を洗い流す · ${v.breath}`,
      guidance: (v) => `自然な水流や波音に耳を傾け、呼吸に任せましょう：${v.action}`,
    },
    bath_center: {
      short: 'バランスの均衡',
      title: (v) => `${v.focus}の中庸に戻る`,
      guidance: (v) => `澄んだ泉水のように、眠気にも焦りにも傾かず、「${v.focus}」に静かに落ち着きます。`,
    },
    bath_close: {
      short: 'おだやかに完了',
      title: () => '調和して新たに整う',
      guidance: () => '鐘が鳴ったら焦らず二度深呼吸し、心の均衡を保ったままゆっくり目を開きましょう。',
    },
    yin_collect: {
      short: '心を収める',
      title: (v) => `静かに収める · ${v.hexagram}`,
      guidance: (v) => `${v.branch}は外の陽気が退き始める時。仕事や画面から意識を離し、静寂の中へ戻ります。`,
    },
    retreat_exhale: {
      short: '涼しく吐く',
      title: (v) => `退陰符 · ${v.breath}`,
      guidance: (v) => `深く吸うことよりも長い吐息を大切にし、残った緊張を下へ溶かします：${v.action}`,
    },
    yin_hide: {
      short: '深い休息',
      title: (v) => `${v.focus}で深く休む`,
      guidance: (v) => `明日の計画や考えごとを手放し、「${v.focus}」にゆったり委ねて副交感神経の回復を深めます。`,
    },
    seal_night: {
      short: '静けさを刻む',
      title: () => '静寂のうちに納める',
      guidance: () => '鐘の音が静けさに溶けたら、下腹に掌をそっと添えて三呼吸し、そのまま深い安らぎを保ちます。',
    },
  },
  ko: {
    zhun_settle: {
      short: '자리 잡기',
      title: (v) => `자세 정돈 · ${v.hexagram}`,
      guidance: (v) => `${v.branch}에는 척추를 부드럽게 세우고 어깨 힘을 뺀 뒤 어떤 감각도 억지로 추구하지 않고 눈을 살포시 감습니다.`,
    },
    advance_breath: {
      short: '온화한 호흡',
      title: (v) => `양화 불 지피기 · ${v.breath}`,
      guidance: (v) => `은은한 불씨를 지키듯 고른 코호흡을 이어 갑니다: ${v.action}`,
    },
    nurture_core: {
      short: '고요히 기르기',
      title: (v) => `${v.focus}에 머물기`,
      guidance: (v) => `‘${v.focus}’에 힘 주지 않은 가벼운 알아차림을 둡니다. 애쓰지도 흩어지지도 마세요.`,
    },
    seal_yang: {
      short: '평온 이어가기',
      title: () => '마무리하고 나아가기',
      guidance: () => '마침 종이 울리면 양손을 비벼 얼굴을 감싸고, 고요하고 맑은 활력을 다음 일상으로 가져가세요.',
    },
    bath_stop: {
      short: '힘 빼기',
      title: (v) => `일월 목욕 · ${v.hexagram}`,
      guidance: (v) => `참동계에서 ${v.branch}는 빛과 어둠이 균형을 이루는 목욕의 관문입니다. 호흡 조절을 완전히 내려놓으세요.`,
    },
    bath_wash: {
      short: '마음 씻기',
      title: (v) => `부드러운 씻음 · ${v.breath}`,
      guidance: (v) => `물결과 파도 소리에 귀를 기울이며 호흡이 저절로 흐르게 둡니다: ${v.action}`,
    },
    bath_center: {
      short: '균형 맞추기',
      title: (v) => `${v.focus}에 중심 잡기`,
      guidance: (v) => `맑은 샘물처럼 졸음에도 조급함에도 치우치지 않고 ‘${v.focus}’ 안에 가볍게 머뭅니다.`,
    },
    bath_close: {
      short: '마무리 완료',
      title: () => '균형과 새로움으로 마감',
      guidance: () => '종소리가 울리면 여유롭게 두 번 숨을 쉰 뒤 균형을 유지하며 천천히 눈을 뜹니다.',
    },
    yin_collect: {
      short: '마음 거두기',
      title: (v) => `기운 거두기 · ${v.hexagram}`,
      guidance: (v) => `${v.branch}에는 바깥 활동의 기운이 가라앉습니다. 할 일과 화면에서 마음을 거두어 고요함으로 들어갑니다.`,
    },
    retreat_exhale: {
      short: '서늘히 내쉬기',
      title: (v) => `퇴음부 · ${v.breath}`,
      guidance: (v) => `깊이 들이쉬기보다 긴 날숨에 집중해 남은 긴장을 아래로 녹여 냅니다: ${v.action}`,
    },
    yin_hide: {
      short: '깊은 휴식',
      title: (v) => `${v.focus}에서 깊은 안식`,
      guidance: (v) => `계획과 곱씹기를 내려놓고 ‘${v.focus}’에 부드럽게 기대어 부교감신경의 회복을 깊게 합니다.`,
    },
    seal_night: {
      short: '고요 봉인',
      title: () => '평온 속에 단정히 갈무리',
      guidance: () => '종소리가 고요 속으로 잦아들면 아랫배 위에 손을 가볍게 얹고 세 번 숨 쉰 뒤 평온을 이어갑니다.',
    },
  },
  fr: {
    zhun_settle: {
      short: 'Poser le corps',
      title: (v) => `Aligner la posture · ${v.hexagram}`,
      guidance: (v) => `À ${v.branch}, redressez doucement la colonne, relâchez les épaules et fermez les yeux sans rien forcer.`,
    },
    advance_breath: {
      short: 'Souffle doux',
      title: (v) => `Nourrir le Yang · ${v.breath}`,
      guidance: (v) => `Adoptez une respiration nasale douce comme une veilleuse calme : ${v.action}`,
    },
    nurture_core: {
      short: 'Nourrir',
      title: (v) => `Reposer en ${v.focus}`,
      guidance: (v) => `Gardez une attention légère et sans effort sur « ${v.focus} », sans tension ni distraction.`,
    },
    seal_yang: {
      short: 'Garder la paix',
      title: () => 'Sceller et avancer',
      guidance: () => 'Au son de la cloche, réchauffez le visage de vos paumes et emportez cette vitalité calme vers la suite.',
    },
    bath_stop: {
      short: 'Lâcher prise',
      title: (v) => `Bain solaire · ${v.hexagram}`,
      guidance: (v) => `Dans le Cantongqi, ${v.branch} est une pause sacrée d’équilibre entre lumière et ombre. Relâchez tout contrôle du souffle.`,
    },
    bath_wash: {
      short: 'Clarifier',
      title: (v) => `Rinçage doux · ${v.breath}`,
      guidance: (v) => `Écoutez l’eau ou les vagues pendant que la respiration coule d’elle-même : ${v.action}`,
    },
    bath_center: {
      short: 'Équilibre',
      title: (v) => `Se centrer sur ${v.focus}`,
      guidance: (v) => `Comme une eau de source claire — ni somnolente ni agitée — reposez doucement dans « ${v.focus} ».`,
    },
    bath_close: {
      short: 'Accompli',
      title: () => 'Équilibré et renouvelé',
      guidance: () => 'À la cloche finale, prenez deux respirations paisibles puis ouvrez lentement les yeux en préservant cet équilibre.',
    },
    yin_collect: {
      short: 'Recueillir',
      title: (v) => `Calme et recueil · ${v.hexagram}`,
      guidance: (v) => `À ${v.branch}, l’élan extérieur redescend. Retirez votre esprit des tâches et des écrans vers le silence.`,
    },
    retreat_exhale: {
      short: 'Longue expire',
      title: (v) => `Retrait Yin · ${v.breath}`,
      guidance: (v) => `Privilégiez des expirations lentes aux grandes inspirations, laissant la tension fondre vers le bas : ${v.action}`,
    },
    yin_hide: {
      short: 'Calme profond',
      title: (v) => `Repos profond en ${v.focus}`,
      guidance: (v) => `Laissez la rumination et la planification. Reposez dans « ${v.focus} » pour approfondir la récupération.`,
    },
    seal_night: {
      short: 'Sceller la nuit',
      title: () => 'Scellé dans la paix',
      guidance: () => 'Alors que la cloche s’éteint dans le silence, posez les paumes sur le bas-ventre trois souffles durant.',
    },
  },
  de: {
    zhun_settle: {
      short: 'Ankommen',
      title: (v) => `Wirbelsäule aufrichten · ${v.hexagram}`,
      guidance: (v) => `Zu ${v.branch} richte die Wirbelsäule sanft auf, lass die Schultern sinken und schließe die Augen ohne Druck.`,
    },
    advance_breath: {
      short: 'Sanfter Atem',
      title: (v) => `Yang stärken · ${v.breath}`,
      guidance: (v) => `Atme weich und gleichmäßig durch die Nase wie eine ruhige Flamme: ${v.action}`,
    },
    nurture_core: {
      short: 'Nähren',
      title: (v) => `Ruhen in ${v.focus}`,
      guidance: (v) => `Halte eine leichte, mühelose Aufmerksamkeit auf „${v.focus}“ — ohne Anstrengung und ohne Abschweifen.`,
    },
    seal_yang: {
      short: 'Ruhe bewahren',
      title: () => 'Abschließen & weitergehen',
      guidance: () => 'Wenn die Glocke klingt, wärme dein Gesicht sanft mit den Händen und nimm ruhige Klarheit mit in die nächste Aufgabe.',
    },
    bath_stop: {
      short: 'Innehalten',
      title: (v) => `Sonnenbad-Tor · ${v.hexagram}`,
      guidance: (v) => `Im Cantongqi ist ${v.branch} eine heilige Ruhepause zwischen Hell und Dunkel. Lass jede Atemkontrolle los.`,
    },
    bath_wash: {
      short: 'Geist klären',
      title: (v) => `Sanfte Klärung · ${v.breath}`,
      guidance: (v) => `Lausche dem Wasser oder den Wellen, während dein Atem von selbst fließt: ${v.action}`,
    },
    bath_center: {
      short: 'Ausgleich',
      title: (v) => `Zentriert in ${v.focus}`,
      guidance: (v) => `Wie klares Quellwasser — weder müde noch unruhig — ruhe leicht in „${v.focus}“.`,
    },
    bath_close: {
      short: 'Vollendet',
      title: () => 'Ausgeglichen & erneuert',
      guidance: () => 'Nimm beim Glockenton zwei ruhige Atemzüge und öffne langsam die Augen im Gleichgewicht.',
    },
    yin_collect: {
      short: 'Sammeln',
      title: (v) => `Kühlen & Sammeln · ${v.hexagram}`,
      guidance: (v) => `Zu ${v.branch} klingt äußere Unruhe ab. Zieh den Geist von Aufgaben und Bildschirmen in die Stille zurück.`,
    },
    retreat_exhale: {
      short: 'Kühl ausatmen',
      title: (v) => `Yin-Rückzug · ${v.breath}`,
      guidance: (v) => `Betone langes Ausatmen statt tiefes Einatmen und lass Restspannung nach unten abfließen: ${v.action}`,
    },
    yin_hide: {
      short: 'Tiefe Ruhe',
      title: (v) => `Tiefe Ruhe in ${v.focus}`,
      guidance: (v) => `Lass Planen und Grübeln los. Ruhe weich in „${v.focus}“, damit tiefe Erholung einsetzen kann.`,
    },
    seal_night: {
      short: 'Stille bewahren',
      title: () => 'In Frieden versiegelt',
      guidance: () => 'Wenn der Klang verebbt, lege die Hände drei Atemzüge sanft auf den Unterbauch und bewahre den Frieden.',
    },
  },
  pt: {
    zhun_settle: {
      short: 'Acomodar',
      title: (v) => `Alinhar Coluna · ${v.hexagram}`,
      guidance: (v) => `Em ${v.branch}, alinhe a coluna suavemente, solte os ombros e feche os olhos sem forçar nenhuma sensação.`,
    },
    advance_breath: {
      short: 'Sopro morno',
      title: (v) => `Avançar Yang · ${v.breath}`,
      guidance: (v) => `Mantenha uma respiração nasal calma e estável como chama branda: ${v.action}`,
    },
    nurture_core: {
      short: 'Cultivar',
      title: (v) => `Repousar em ${v.focus}`,
      guidance: (v) => `Pouse uma atenção leve e sem esforço em «${v.focus}», sem tensão nem dispersão.`,
    },
    seal_yang: {
      short: 'Levar calma',
      title: () => 'Selar e prosseguir',
      guidance: () => 'Ao soar o sino, aqueça o rosto com as palmas e leve essa serenidade para a próxima atividade.',
    },
    bath_stop: {
      short: 'Pausar esforço',
      title: (v) => `Banho Solar · ${v.hexagram}`,
      guidance: (v) => `No Cantongqi, ${v.branch} é uma pausa sagrada entre luz e sombra. Solte todo controle da respiração.`,
    },
    bath_wash: {
      short: 'Lavar a mente',
      title: (v) => `Enxágue suave · ${v.breath}`,
      guidance: (v) => `Ouça a água ou as ondas enquanto o ar flui sozinho: ${v.action}`,
    },
    bath_center: {
      short: 'Equilíbrio',
      title: (v) => `Centrar em ${v.focus}`,
      guidance: (v) => `Como água límpida de nascente — nem sonolento nem agitado — descanse suavemente em «${v.focus}».`,
    },
    bath_close: {
      short: 'Concluído',
      title: () => 'Equilibrado e renovado',
      guidance: () => 'Ao toque do sino, respire fundo duas vezes com calma e abra os olhos devagar mantendo o equilíbrio.',
    },
    yin_collect: {
      short: 'Recolher',
      title: (v) => `Esfriar e recolher · ${v.hexagram}`,
      guidance: (v) => `Em ${v.branch}, a energia externa desacelera. Retire a atenção de tarefas e telas rumo à quietude.`,
    },
    retreat_exhale: {
      short: 'Expirar lento',
      title: (v) => `Recuo Yin · ${v.breath}`,
      guidance: (v) => `Priorize expirações longas em vez de inspirações fundas, deixando a tensão dissolver para baixo: ${v.action}`,
    },
    yin_hide: {
      short: 'Repouso fundo',
      title: (v) => `Repouso fundo em ${v.focus}`,
      guidance: (v) => `Solte planos e ruminações. Descanse com doçura em «${v.focus}» para aprofundar a recuperação.`,
    },
    seal_night: {
      short: 'Selar silêncio',
      title: () => 'Vaso selado em paz',
      guidance: () => 'Quando o sino silenciar, apoie as palmas sobre o baixo-ventre por três respirações e leve a paz adiante.',
    },
  },
  it: {
    zhun_settle: {
      short: 'Sistemarsi',
      title: (v) => `Allinea la schiena · ${v.hexagram}`,
      guidance: (v) => `In ${v.branch}, distendi dolcemente la colonna, lascia scendere le spalle e chiudi gli occhi senza forzare.`,
    },
    advance_breath: {
      short: 'Respiro caldo',
      title: (v) => `Nutrire lo Yang · ${v.breath}`,
      guidance: (v) => `Respira dal naso in modo lieve e costante come una fiamma tranquilla: ${v.action}`,
    },
    nurture_core: {
      short: 'Nutrire',
      title: (v) => `Riposa in ${v.focus}`,
      guidance: (v) => `Posa un’attenzione leggera e naturale su «${v.focus}», senza sforzo né distrazione.`,
    },
    seal_yang: {
      short: 'Portare calma',
      title: () => 'Sigilla e riparti',
      guidance: () => 'Al suono della campana, scalda il viso con le mani e porta questa calma lucida nella tua prossima azione.',
    },
    bath_stop: {
      short: 'Sostare',
      title: (v) => `Bagno Solare · ${v.hexagram}`,
      guidance: (v) => `Nel Cantongqi, ${v.branch} è una pausa sacra di passaggio tra luce e buio. Lascia ogni controllo del respiro.`,
    },
    bath_wash: {
      short: 'Lavare mente',
      title: (v) => `Risciacquo dolce · ${v.breath}`,
      guidance: (v) => `Ascolta l’acqua o le onde mentre il respiro scorre da sé: ${v.action}`,
    },
    bath_center: {
      short: 'Equilibrio',
      title: (v) => `Centrarsi in ${v.focus}`,
      guidance: (v) => `Come acqua limpida di sorgente — né assonnato né agitato — riposa con naturalezza in «${v.focus}».`,
    },
    bath_close: {
      short: 'Concluso',
      title: () => 'Equilibrato e rinnovato',
      guidance: () => 'Al suono finale fai due respiri calmi e riapri gli occhi piano custodendo l’equilibrio.',
    },
    yin_collect: {
      short: 'Raccogliere',
      title: (v) => `Rinfrescare e raccogliere · ${v.hexagram}`,
      guidance: (v) => `In ${v.branch}, la spinta esterna rallenta. Ritira la mente da impegni e schermi verso la quiete.`,
    },
    retreat_exhale: {
      short: 'Espiro lento',
      title: (v) => `Ritiro Yin · ${v.breath}`,
      guidance: (v) => `Privilegia espirazioni lente anziché inspirazioni profonde, sciogliendo la tensione verso il basso: ${v.action}`,
    },
    yin_hide: {
      short: 'Riposo fondo',
      title: (v) => `Riposo profondo in ${v.focus}`,
      guidance: (v) => `Lascia piani e pensieri circolari. Riposa dolcemente in «${v.focus}» per favorire il recupero notturno.`,
    },
    seal_night: {
      short: 'Sigilla pace',
      title: () => 'Custodito nella pace',
      guidance: () => 'Mentre la campana sfuma nel silenzio, posa le mani sul basso ventre per tre respiri lenti.',
    },
  },
  ru: {
    zhun_settle: {
      short: 'Устроиться',
      title: (v) => `Выровнять спину · ${v.hexagram}`,
      guidance: (v) => `В час ${v.branch} мягко вытяните позвоночник, опустите плечи и спокойно закройте глаза без напряжения.`,
    },
    advance_breath: {
      short: 'Тёплый вдох',
      title: (v) => `Питание Ян · ${v.breath}`,
      guidance: (v) => `Дышите ровно и мягко через нос, словно бережёте тихий огонёк: ${v.action}`,
    },
    nurture_core: {
      short: 'Питание',
      title: (v) => `Покой в точке: ${v.focus}`,
      guidance: (v) => `Удерживайте лёгкое, свободное от усилий внимание в области «${v.focus}» — без зажима и рассеянности.`,
    },
    seal_yang: {
      short: 'Сохранить покой',
      title: () => 'Завершить и идти дальше',
      guidance: () => 'После финального колокола согрейте лицо ладонями и перенесите ровную ясность в следующее дело.',
    },
    bath_stop: {
      short: 'Отпустить',
      title: (v) => `Солнечное омовение · ${v.hexagram}`,
      guidance: (v) => `В «Цаньтунци» ${v.branch} — это священная пауза равновесия между светом и тьмой. Отпустите любой контроль дыхания.`,
    },
    bath_wash: {
      short: 'Очистить ум',
      title: (v) => `Мягкое очищение · ${v.breath}`,
      guidance: (v) => `Слушайте течение воды или волны, позволяя дыханию идти само собой: ${v.action}`,
    },
    bath_center: {
      short: 'Равновесие',
      title: (v) => `Центр в точке: ${v.focus}`,
      guidance: (v) => `Как чистый родник — без сонливости и суеты — спокойно покойтесь в области «${v.focus}».`,
    },
    bath_close: {
      short: 'Завершено',
      title: () => 'Уравновешенность и обновление',
      guidance: () => 'Когда прозвучит колокол, сделайте два неспешных вдоха и медленно откройте глаза, сохраняя равновесие.',
    },
    yin_collect: {
      short: 'Собраться',
      title: (v) => `Остывание и сбор · ${v.hexagram}`,
      guidance: (v) => `В час ${v.branch} внешняя активность стихает. Отведите внимание от дел и экранов в тишину.`,
    },
    retreat_exhale: {
      short: 'Долгий выдох',
      title: (v) => `Отступление Инь · ${v.breath}`,
      guidance: (v) => `Делайте ставку на плавный выдох, а не глубокий вдох, отпуская остаточное напряжение вниз: ${v.action}`,
    },
    yin_hide: {
      short: 'Глубокий покой',
      title: (v) => `Глубокий покой: ${v.focus}`,
      guidance: (v) => `Отпустите планы и навязчивые мысли. Мягко отдохните в области «${v.focus}» для ночного восстановления.`,
    },
    seal_night: {
      short: 'Закрепить мир',
      title: () => 'Запечатано в покое',
      guidance: () => 'Когда звон растает в тишине, положите ладони на низ живота на три спокойных вдоха.',
    },
  },
  ar: {
    zhun_settle: {
      short: 'استقرار',
      title: (v) => `استقامة الظهر · ${v.hexagram}`,
      guidance: (v) => `في وقت ${v.branch}، استقم بظهرك برفق، أرخِ كتفيك وأغمض عينيك دون تكلف أو شد.`,
    },
    advance_breath: {
      short: 'تنفس دافئ',
      title: (v) => `تغذية اليانغ · ${v.breath}`,
      guidance: (v) => `تنفس من الأنف بهدوء وثبات كشعلة لطيفة: ${v.action}`,
    },
    nurture_core: {
      short: 'رعاية',
      title: (v) => `السكون في ${v.focus}`,
      guidance: (v) => `أبقِ انتباهك خفيفًا بلا جهد على «${v.focus}» دون توتر أو شرود.`,
    },
    seal_yang: {
      short: 'حفظ السكينة',
      title: () => 'الختم والمضي قدمًا',
      guidance: () => 'عند جرس الختام، دفّئ وجهك براحتيك واحمل هذا الصفاء المتزن إلى مهمتك التالية.',
    },
    bath_stop: {
      short: 'توقف برفق',
      title: (v) => `بوابة التطهير · ${v.hexagram}`,
      guidance: (v) => `في كتاب تسانتونغتشي، يمثل ${v.branch} وقفة توازن بين النور والظلام. دع أي تحكم بالتنفس.`,
    },
    bath_wash: {
      short: 'صفاء الذهن',
      title: (v) => `شطف لطيف · ${v.breath}`,
      guidance: (v) => `أنصت إلى خرير الماء أو الموج بينما ينساب نفسك تلقائيًا: ${v.action}`,
    },
    bath_center: {
      short: 'توازن',
      title: (v) => `التمركز في ${v.focus}`,
      guidance: (v) => `كماء نبع صافٍ — بلا نعاس ولا اضطراب — استرح بلطف في «${v.focus}».`,
    },
    bath_close: {
      short: 'اكتمل',
      title: () => 'توازن وتجدد',
      guidance: () => 'عند رنين الجرس، خذ نفسين هادئين وافتح عينيك ببطء محافظًا على توازنك.',
    },
    yin_collect: {
      short: 'تجميع الوعي',
      title: (v) => `تهدئة وجمع · ${v.hexagram}`,
      guidance: (v) => `في وقت ${v.branch} تهدأ الطاقة الخارجية. اسحب انتباهك من الشاشات والمهام إلى السكون.`,
    },
    retreat_exhale: {
      short: 'زفير هادئ',
      title: (v) => `انسحاب الين · ${v.breath}`,
      guidance: (v) => `ركّز على الزفير البطيء بدل الشهيق العميق، ودع التوتر المتبقي يذوب للأسفل: ${v.action}`,
    },
    yin_hide: {
      short: 'راحة عميقة',
      title: (v) => `راحة عميقة في ${v.focus}`,
      guidance: (v) => `دع التخطيط والاجترار، واسترح برفق في «${v.focus}» ليتعمق التعافي الليلي.`,
    },
    seal_night: {
      short: 'ختم السكون',
      title: () => 'مختوم بالسلام',
      guidance: () => 'مع تلاشي الجرس في الصمت، ضع راحتيك برفق على أسفل البطن لثلاثة أنفاس هادئة.',
    },
  },
  hi: {
    zhun_settle: {
      short: 'स्थिर हों',
      title: (v) => `मेरुदंड सीधा करें · ${v.hexagram}`,
      guidance: (v) => `${v.branch} में रीढ़ को कोमलता से सीधा करें, कंधे ढीले छोड़ें और बिना किसी दबाव के आँखें बंद करें।`,
    },
    advance_breath: {
      short: 'सौम्य श्वास',
      title: (v) => `यांग संवर्धन · ${v.breath}`,
      guidance: (v) => `एक धीमे दीपक की लौ की तरह नाक से सहज और स्थिर श्वास लें: ${v.action}`,
    },
    nurture_core: {
      short: 'पोषण',
      title: (v) => `${v.focus} में विश्राम`,
      guidance: (v) => `«${v.focus}» पर हल्का, सहज ध्यान टिकाएँ — न तनाव करें और न ही भटकें।`,
    },
    seal_yang: {
      short: 'शांति संजोएँ',
      title: () => 'समापन और आगे बढ़ें',
      guidance: () => 'अंतिम घंटी बजने पर हथेलियों से चेहरे को हल्की गर्माहट दें और यह शांत ऊर्जा अगले कार्य में ले जाएँ।',
    },
    bath_stop: {
      short: 'प्रयास रोकें',
      title: (v) => `सूर्य स्नान द्वार · ${v.hexagram}`,
      guidance: (v) => `कांटोंगकी में ${v.branch} दिन और रात के संतुलन का पावन विराम है। श्वास पर सारा नियंत्रण छोड़ दें।`,
    },
    bath_wash: {
      short: 'मन शुद्ध करें',
      title: (v) => `कोमल प्रक्षालन · ${v.breath}`,
      guidance: (v) => `प्राकृतिक जल या समुद्र की लहरों को सुनें और श्वास को स्वतः बहने दें: ${v.action}`,
    },
    bath_center: {
      short: 'संतुलन',
      title: (v) => `${v.focus} में केंद्रित हों`,
      guidance: (v) => `स्वच्छ झरने के जल की तरह — न आलस्य न बेचैनी — «${v.focus}» में सहज ठहरें।`,
    },
    bath_close: {
      short: 'पूर्ण',
      title: () => 'संतुलित और तरोताज़ा',
      guidance: () => 'घंटी बजने पर दो शांत साँसें लें और संतुलन बनाए रखते हुए धीरे-धीरे आँखें खोलें।',
    },
    yin_collect: {
      short: 'समेटें',
      title: (v) => `शीतल व संकलित · ${v.hexagram}`,
      guidance: (v) => `${v.branch} में बाहरी ऊर्जा शांत होती है। कार्यों और स्क्रीन से ध्यान हटाकर नीरव शांति में आएँ।`,
    },
    retreat_exhale: {
      short: 'धीमा प्रश्वास',
      title: (v) => `यिन विश्राम · ${v.breath}`,
      guidance: (v) => `गहरे श्वास की बजाय धीमे प्रश्वास को प्रमुखता दें ताकि बचा हुआ तनाव नीचे घुल जाए: ${v.action}`,
    },
    yin_hide: {
      short: 'गहन विश्राम',
      title: (v) => `${v.focus} में गहन विश्राम`,
      guidance: (v) => `योजना और चिंतन छोड़ दें। रात्रिकालीन विश्राम गहरा करने के लिए «${v.focus}» में आराम करें।`,
    },
    seal_night: {
      short: 'शांति मुहर',
      title: () => 'शांति में सुरक्षित समापन',
      guidance: () => 'जैसे ही घंटी मौन में विलीन हो, तीन साँसों के लिए निचले पेट पर हथेलियाँ हल्के से टिकाएँ।',
    },
  },
  th: {
    zhun_settle: {
      short: 'จัดท่าสงบ',
      title: (v) => `ตั้งแนวกระดูกสันหลัง · ${v.hexagram}`,
      guidance: (v) => `ในยาม ${v.branch} ยืดสันหลังอย่างนุ่มนวล ปล่อยไหล่ลง และหลับตาเบา ๆ โดยไม่ฝืนความรู้สึกใด ๆ`,
    },
    advance_breath: {
      short: 'ลมหายใจอุ่น',
      title: (v) => `หนุนพลังหยาง · ${v.breath}`,
      guidance: (v) => `หายใจทางจมูกอย่างนุ่มนวลสม่ำเสมอราวประคองเปลวไฟอ่อน ๆ: ${v.action}`,
    },
    nurture_core: {
      short: 'หล่อเลี้ยง',
      title: (v) => `พักใจที่ ${v.focus}`,
      guidance: (v) => `วางสติอย่างแผ่วเบาไร้ความพยายามไว้ที่ «${v.focus}» ไม่เร่งรัดและไม่เหม่อลอย`,
    },
    seal_yang: {
      short: 'รักษาความสงบ',
      title: () => 'ปิดสมาธิและก้าวต่อ',
      guidance: () => 'เมื่อเสียงระฆังจบลง ประกบฝ่ามืออุ่นบนใบหน้า แล้วนำพลังความสงบมั่นคงไปใช้ในภารกิจถัดไป',
    },
    bath_stop: {
      short: 'พักการควบคุม',
      title: (v) => `ทวารชะล้าง · ${v.hexagram}`,
      guidance: (v) => `ในคัมภีร์ซานถงชี่ ${v.branch} คือช่วงพักสมดุลระหว่างกลางวันและกลางคืน จงปล่อยวางการบังคับลมหายใจทั้งหมด`,
    },
    bath_wash: {
      short: 'ชำระจิต',
      title: (v) => `ชะล้างแผ่วเบา · ${v.breath}`,
      guidance: (v) => `ฟังเสียงสายน้ำหรือคลื่นทะเล พร้อมปล่อยให้ลมหายใจไหลไปเอง: ${v.action}`,
    },
    bath_center: {
      short: 'สมดุล',
      title: (v) => `ตั้งศูนย์กลางที่ ${v.focus}`,
      guidance: (v) => `ดั่งน้ำพุใส ไม่ง่วงซึมและไม่เร่งร้อน พักใจเบา ๆ อยู่ที่ «${v.focus}»`,
    },
    bath_close: {
      short: 'สมบูรณ์',
      title: () => 'สมดุลและสดชื่นอีกครั้ง',
      guidance: () => 'เมื่อได้ยินเสียงระฆัง หายใจสบาย ๆ สองรอบ แล้วค่อย ๆ ลืมตาขึ้นอย่างคงสมดุล',
    },
    yin_collect: {
      short: 'สำรวมจิต',
      title: (v) => `ผ่อนเย็นและรวมจิต · ${v.hexagram}`,
      guidance: (v) => `ในยาม ${v.branch} พลังภายนอกเริ่มคลายลง ถอนความสนใจจากงานและหน้าจอเข้าสู่ความเงียบสงบ`,
    },
    retreat_exhale: {
      short: 'ผ่อนลมยาว',
      title: (v) => `ถอยพลังหยิน · ${v.breath}`,
      guidance: (v) => `เน้นการผ่อนลมหายใจออกช้า ๆ มากกว่าการสูดเข้าลึก เพื่อสลายความตึงลงสู่ด้านล่าง: ${v.action}`,
    },
    yin_hide: {
      short: 'พักผ่อนลึก',
      title: (v) => `พักลึกที่ ${v.focus}`,
      guidance: (v) => `วางการวางแผนและความกังวลลง พักอย่างอ่อนโยนที่ «${v.focus}» เพื่อฟื้นฟูระบบประสาทอย่างล้ำลึก`,
    },
    seal_night: {
      short: 'ผนึกความนิ่ง',
      title: () => 'ปิดท้ายอย่างสงบสุข',
      guidance: () => 'เมื่อเสียงระฆังจางหายไปในความเงียบ วางฝ่ามือเบา ๆ บนท้องน้อยสามรอบลมหายใจแล้วพกความสงบติดตัวไป',
    },
  },
  vi: {
    zhun_settle: {
      short: 'An tọa',
      title: (v) => `Chỉnh cột sống · ${v.hexagram}`,
      guidance: (v) => `Vào giờ ${v.branch}, nhẹ nhàng giữ thẳng cột sống, thả lỏng hai vai và khép mắt êm ái, không gượng ép.`,
    },
    advance_breath: {
      short: 'Hơi thở ấm',
      title: (v) => `Tiến dương hỏa · ${v.breath}`,
      guidance: (v) => `Giữ hơi thở mũi êm đều như ngọn đèn nhỏ dịu dàng: ${v.action}`,
    },
    nurture_core: {
      short: 'Ôn dưỡng',
      title: (v) => `An trú tại ${v.focus}`,
      guidance: (v) => `Đặt sự chú tâm nhẹ nhàng, không gắng sức vào «${v.focus}» — không căng thẳng cũng chẳng buông trôi.`,
    },
    seal_yang: {
      short: 'Giữ định tĩnh',
      title: () => 'Thu công và bước tiếp',
      guidance: () => 'Khi chuông kết thúc vang lên, áp hai bàn tay ấm lên mặt rồi mang theo sinh lực điềm tĩnh vào việc tiếp theo.',
    },
    bath_stop: {
      short: 'Ngưng gồng',
      title: (v) => `Mộc dục giao thời · ${v.hexagram}`,
      guidance: (v) => `Trong Tham Đồng Khế, ${v.branch} là điểm dừng cân bằng giữa sáng và tối. Hãy buông hoàn toàn việc điều khiển hơi thở.`,
    },
    bath_wash: {
      short: 'Tẩy trần tâm',
      title: (v) => `Rửa tâm dịu nhẹ · ${v.breath}`,
      guidance: (v) => `Lắng nghe tiếng suối hay sóng biển để hơi thở tự nhiên ra vào: ${v.action}`,
    },
    bath_center: {
      short: 'Quân bình',
      title: (v) => `An trung tại ${v.focus}`,
      guidance: (v) => `Như làn nước suối trong — chẳng hôn trầm cũng chẳng vội vàng — nhẹ nhàng nghỉ ngơi nơi «${v.focus}».`,
    },
    bath_close: {
      short: 'Viên mãn',
      title: () => 'Cân bằng & tươi mới',
      guidance: () => 'Khi tiếng chuông ngân lên, thở chậm hai nhịp rồi mở mắt thật nhẹ để giữ trọn sự quân bình.',
    },
    yin_collect: {
      short: 'Thu liễm',
      title: (v) => `Làm dịu & thu tâm · ${v.hexagram}`,
      guidance: (v) => `Vào giờ ${v.branch}, năng lượng bên ngoài lắng xuống. Rút tâm khỏi công việc và màn hình về chốn tĩnh lặng.`,
    },
    retreat_exhale: {
      short: 'Thở ra chậm',
      title: (v) => `Thoái âm phù · ${v.breath}`,
      guidance: (v) => `Chú trọng thở ra chậm rãi thay vì hít sâu, để mọi căng thẳng tan dần xuống dưới: ${v.action}`,
    },
    yin_hide: {
      short: 'Nghỉ sâu',
      title: (v) => `Nghỉ sâu tại ${v.focus}`,
      guidance: (v) => `Buông mọi toan tính và lo âu, an nghỉ êm ái tại «${v.focus}» để phục hồi sâu hơn.`,
    },
    seal_night: {
      short: 'Khóa tĩnh lặng',
      title: () => 'An nhiên thu công',
      guidance: () => 'Khi tiếng chuông tan vào thinh không, đặt nhẹ lòng bàn tay lên bụng dưới ba nhịp thở và giữ trọn bình an.',
    },
  },
  id: {
    zhun_settle: {
      short: 'Tenangkan Diri',
      title: (v) => `Luruskan Tulang Belakang · ${v.hexagram}`,
      guidance: (v) => `Pada ${v.branch}, luruskan tulang belakang lembut, turunkan bahu, dan pejamkan mata tanpa memaksakan sensasi apa pun.`,
    },
    advance_breath: {
      short: 'Napas Hangat',
      title: (v) => `Majukan Yang · ${v.breath}`,
      guidance: (v) => `Gunakan napas hidung yang lembut dan stabil bagai nyala api kecil: ${v.action}`,
    },
    nurture_core: {
      short: 'Rawat Inti',
      title: (v) => `Beristirahat di ${v.focus}`,
      guidance: (v) => `Sandarkan perhatian ringan tanpa upaya pada "${v.focus}" — tanpa menegang dan tanpa melamun.`,
    },
    seal_yang: {
      short: 'Bawa Ketenangan',
      title: () => 'Tutup & Melangkah Maju',
      guidance: () => 'Saat bel penutup berbunyi, hangatkan wajah dengan telapak tangan dan bawa vitalitas tenang ke aktivitas berikutnya.',
    },
    bath_stop: {
      short: 'Hentikan Upaya',
      title: (v) => `Pembasuhan Surya · ${v.hexagram}`,
      guidance: (v) => `Dalam Cantongqi, ${v.branch} adalah jeda sakral keseimbangan antara terang dan gelap. Lepaskan seluruh kendali napas.`,
    },
    bath_wash: {
      short: 'Basuh Batin',
      title: (v) => `Bilasan Lembut · ${v.breath}`,
      guidance: (v) => `Dengarkan suara air alami atau ombak laut sembari napas mengalir sendiri: ${v.action}`,
    },
    bath_center: {
      short: 'Seimbang',
      title: (v) => `Pusatkan di ${v.focus}`,
      guidance: (v) => `Bagai mata air jernih — tidak mengantuk dan tidak gelisah — beristirahatlah ringan di "${v.focus}".`,
    },
    bath_close: {
      short: 'Selesai',
      title: () => 'Seimbang & Segar Kembali',
      guidance: () => 'Saat bel berbunyi, tarik dua napas tenang lalu buka mata perlahan sambil menjaga keseimbangan.',
    },
    yin_collect: {
      short: 'Kumpulkan Jiwa',
      title: (v) => `Sejukkan & Kumpulkan · ${v.hexagram}`,
      guidance: (v) => `Pada ${v.branch}, energi luar mereda. Tarik perhatian dari pekerjaan dan layar menuju keheningan.`,
    },
    retreat_exhale: {
      short: 'Hembusan Sejuk',
      title: (v) => `Surut Yin · ${v.breath}`,
      guidance: (v) => `Utamakan hembusan lambat daripada tarikan dalam agar sisa ketegangan meleleh ke bawah: ${v.action}`,
    },
    yin_hide: {
      short: 'Istirahat Dalam',
      title: (v) => `Istirahat Dalam di ${v.focus}`,
      guidance: (v) => `Lepaskan rencana dan pikiran berulang. Beristirahatlah lembut di "${v.focus}" agar pemulihan malam semakin dalam.`,
    },
    seal_night: {
      short: 'Segel Hening',
      title: () => 'Tertutup dalam Kedamaian',
      guidance: () => 'Saat bel memudar ke dalam sunyi, tempelkan telapak tangan di perut bawah selama tiga tarikan napas tenang.',
    },
  },
};

/**
 * Resolves a Cantongqi Shichen guided-meditation stage (`short`, `title`, and `guidance`)
 * across all 16 locales without dynamic English tx() leakage or Simplified zh-Hant leaks.
 */
export function localizeCantongqiStage(
  slot: CantongqiSlot,
  stage: MeditationGuideStage,
  language: Language | string
): { short: string; title: string; guidance: string } {
  if (isTraditionalChineseLanguage(language)) {
    return {
      short: toZhHantCantongqiText(stage.shortZh),
      title: toZhHantCantongqiText(stage.titleZh),
      guidance: toZhHantCantongqiText(stage.guidanceZh),
    };
  }
  if (isChineseLanguage(language)) {
    return {
      short: stage.shortZh,
      title: stage.titleZh,
      guidance: stage.guidanceZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      short: stage.shortEs,
      title: stage.titleEs,
      guidance: stage.guidanceEs,
    };
  }
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const key = base === 'in' ? 'id' : base;
  if (Object.prototype.hasOwnProperty.call(CANTONGQI_STAGE_TEMPLATES_I18N, key)) {
    const locTemplates = CANTONGQI_STAGE_TEMPLATES_I18N[key as CantongqiDisclaimerLocaleKey];
    const tpl = Object.prototype.hasOwnProperty.call(locTemplates, stage.id)
      ? locTemplates[stage.id as CantongqiStageId]
      : undefined;
    if (tpl) {
      const vars: CantongqiStageTemplateVars =
        key === 'id'
          ? CANTONGQI_SLOT_ID_META[slot.shichenIndex] ?? CANTONGQI_SLOT_ID_META[0]
          : {
              branch: tx(language, slot.branchEn),
              hexagram: tx(language, slot.hexagramEn),
              breath: tx(language, slot.breathEn),
              focus: tx(language, slot.focusPointEn),
              action: tx(language, slot.practiceSummaryEn),
            };
      return {
        short: tpl.short,
        title: tpl.title(vars),
        guidance: tpl.guidance(vars),
      };
    }
  }
  return {
    short: stage.shortEn,
    title: stage.titleEn,
    guidance: stage.guidanceEn,
  };
}

export type CantongqiSectionTabId = 'hourly' | 'schedule24' | 'library';
export type CantongqiScheduleFilterId = 'all' | 'recommended' | 'sleep_priority' | 'shichen12';
export type CantongqiVolumeTabId = 'all' | 'upper' | 'middle' | 'lower';

type CantongqiFullLocaleKey =
  | 'zh'
  | 'zh-Hant'
  | 'en'
  | 'es'
  | CantongqiDisclaimerLocaleKey;

export const CANTONGQI_SECTION_TAB_I18N: Record<
  CantongqiFullLocaleKey,
  Record<CantongqiSectionTabId, string>
> = {
  zh: { hourly: '🕰️ 此时纲要', schedule24: '📋 24时总表', library: '📜 原典心法' },
  'zh-Hant': { hourly: '🕰️ 此時綱要', schedule24: '📋 24時總表', library: '📜 原典心法' },
  en: { hourly: '🕰️ Now & Outline', schedule24: '📋 24h Schedule', library: '📜 Book & Laws' },
  es: { hourly: '🕰️ Ahora', schedule24: '📋 Tabla 24h', library: '📜 Libro y Leyes' },
  ja: { hourly: '🕰️ 今の要領', schedule24: '📋 24時間の表', library: '📜 原典と心法' },
  ko: { hourly: '🕰️ 지금 요점', schedule24: '📋 24시간 표', library: '📜 원전과 심법' },
  fr: { hourly: '🕰️ Maintenant', schedule24: '📋 Programme 24h', library: '📜 Livre & Lois' },
  de: { hourly: '🕰️ Jetzt', schedule24: '📋 24h-Plan', library: '📜 Buch & Regeln' },
  pt: { hourly: '🕰️ Agora', schedule24: '📋 Tabela 24h', library: '📜 Livro e Leis' },
  it: { hourly: '🕰️ Ora', schedule24: '📋 Tabella 24h', library: '📜 Libro e Leggi' },
  ru: { hourly: '🕰️ Сейчас', schedule24: '📋 График 24ч', library: '📜 Книга и суть' },
  ar: { hourly: '🕰️ الآن', schedule24: '📋 جدول 24س', library: '📜 الكتاب والأصول' },
  hi: { hourly: '🕰️ वर्तमान', schedule24: '📋 24घं तालिका', library: '📜 ग्रंथ और नियम' },
  th: { hourly: '🕰️ ตอนนี้', schedule24: '📋 ตาราง 24 ชม.', library: '📜 คัมภีร์และหลัก' },
  vi: { hourly: '🕰️ Hiện tại', schedule24: '📋 Bảng 24 giờ', library: '📜 Nguyên điển' },
  id: { hourly: '🕰️ Saat Ini', schedule24: '📋 Jadwal 24 Jam', library: '📜 Kitab & Inti' },
};

function resolveCantongqiFullLocale(language?: string): CantongqiFullLocaleKey {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const norm = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(CANTONGQI_SECTION_TAB_I18N, norm)
    ? (norm as CantongqiFullLocaleKey)
    : 'en';
}

/**
 * Resolves a Cantongqi top section tab label across all 16 locales.
 */
export function localizeCantongqiSectionTab(
  tabId: CantongqiSectionTabId,
  language?: string
): string {
  const loc = resolveCantongqiFullLocale(language);
  const dict = CANTONGQI_SECTION_TAB_I18N[loc] ?? CANTONGQI_SECTION_TAB_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, tabId)
    ? dict[tabId]
    : CANTONGQI_SECTION_TAB_I18N.en.hourly;
}

export const CANTONGQI_SCHEDULE_FILTER_I18N: Record<
  CantongqiFullLocaleKey,
  Record<CantongqiScheduleFilterId, string>
> = {
  zh: { all: '全部 24h', recommended: '⭐ 宜静坐 (8h)', sleep_priority: '🌙 夜间深睡 (5h)', shichen12: '☯️ 12 时辰卦盘' },
  'zh-Hant': { all: '全部 24h', recommended: '⭐ 宜靜坐 (8h)', sleep_priority: '🌙 夜間深睡 (5h)', shichen12: '☯️ 12 時辰卦盤' },
  en: { all: 'All 24h', recommended: '⭐ Prime Sits', sleep_priority: '🌙 Sleep Hours', shichen12: '☯️ 12-Shichen Grid' },
  es: { all: 'Todas 24h', recommended: '⭐ Ideales', sleep_priority: '🌙 Sueño', shichen12: '☯️ 12 Horarios' },
  ja: { all: 'すべて 24h', recommended: '⭐ おすすめ静坐', sleep_priority: '🌙 深い睡眠帯', shichen12: '☯️ 十二時辰の卦盤' },
  ko: { all: '전체 24시간', recommended: '⭐ 추천 좌선', sleep_priority: '🌙 깊은 수면', shichen12: '☯️ 12시진 괘판' },
  fr: { all: 'Tout 24h', recommended: '⭐ Moments clés', sleep_priority: '🌙 Sommeil', shichen12: '☯️ Grille 12 heures' },
  de: { all: 'Alle 24h', recommended: '⭐ Beste Zeiten', sleep_priority: '🌙 Schlafzeit', shichen12: '☯️ 12-Phasen-Raster' },
  pt: { all: 'Todas 24h', recommended: '⭐ Ideais', sleep_priority: '🌙 Sono', shichen12: '☯️ Grade 12 Horas' },
  it: { all: 'Tutte 24h', recommended: '⭐ Ideali', sleep_priority: '🌙 Sonno', shichen12: '☯️ Griglia 12 Ore' },
  ru: { all: 'Все 24ч', recommended: '⭐ Лучшие часы', sleep_priority: '🌙 Часы сна', shichen12: '☯️ Сетка 12 страж' },
  ar: { all: 'كل 24 ساعة', recommended: '⭐ أفضل الجلسات', sleep_priority: '🌙 ساعات النوم', shichen12: '☯️ شبكة 12 فترة' },
  hi: { all: 'सभी 24घं', recommended: '⭐ श्रेष्ठ समय', sleep_priority: '🌙 निद्रा समय', shichen12: '☯️ 12-प्रहर चक्र' },
  th: { all: 'ครบ 24 ชม.', recommended: '⭐ ช่วงเหมาะนั่ง', sleep_priority: '🌙 ช่วงหลับลึก', shichen12: '☯️ ผัง 12 ยาม' },
  vi: { all: 'Cả 24 giờ', recommended: '⭐ Giờ tọa tốt', sleep_priority: '🌙 Giờ ngủ sâu', shichen12: '☯️ Lưới 12 canh giờ' },
  id: { all: 'Semua 24 Jam', recommended: '⭐ Jam Utama', sleep_priority: '🌙 Jam Tidur', shichen12: '☯️ Bagan 12 Shichen' },
};

/**
 * Resolves a Cantongqi 24h schedule filter tab label across all 16 locales.
 */
export function localizeCantongqiScheduleFilter(
  filterId: CantongqiScheduleFilterId,
  language?: string
): string {
  const loc = resolveCantongqiFullLocale(language);
  const dict = CANTONGQI_SCHEDULE_FILTER_I18N[loc] ?? CANTONGQI_SCHEDULE_FILTER_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, filterId)
    ? dict[filterId]
    : CANTONGQI_SCHEDULE_FILTER_I18N.en.all;
}

export const CANTONGQI_VOLUME_TAB_I18N: Record<
  CantongqiFullLocaleKey,
  {
    allWord: string;
    allBookWord: string;
    screen: Record<'upper' | 'middle' | 'lower', string>;
    book: Record<'upper' | 'middle' | 'lower', string>;
  }
> = {
  zh: {
    allWord: '全部',
    allBookWord: '全本',
    screen: { upper: '上篇·易理', middle: '中篇·十二消息', lower: '下篇·水火鼎器' },
    book: { upper: '上篇·易理纳甲', middle: '中篇·十二消息', lower: '下篇·水火鼎器' },
  },
  'zh-Hant': {
    allWord: '全部',
    allBookWord: '全本',
    screen: { upper: '上篇·易理', middle: '中篇·十二消息', lower: '下篇·水火鼎器' },
    book: { upper: '上篇·易理納甲', middle: '中篇·十二消息', lower: '下篇·水火鼎器' },
  },
  en: {
    allWord: 'All',
    allBookWord: 'All',
    screen: { upper: 'Upper', middle: 'Middle', lower: 'Lower' },
    book: { upper: 'Upper·Yijing', middle: 'Middle·12 Hours', lower: 'Lower·Alchemy' },
  },
  es: {
    allWord: 'Todo',
    allBookWord: 'Todo',
    screen: { upper: 'Superior', middle: 'Medio', lower: 'Inferior' },
    book: { upper: 'Vol. Superior', middle: 'Vol. Medio', lower: 'Vol. Inferior' },
  },
  ja: {
    allWord: 'すべて',
    allBookWord: '全篇すべて',
    screen: { upper: '上篇・易の理', middle: '中篇・12の消息', lower: '下篇・水火の鼎' },
    book: { upper: '上篇・易理と納甲', middle: '中篇・12の時辰', lower: '下篇・水火の丹道' },
  },
  ko: {
    allWord: '전체',
    allBookWord: '전편',
    screen: { upper: '상편·역리', middle: '중편·12소식', lower: '하편·수화정기' },
    book: { upper: '상편·역리납갑', middle: '중편·12시진', lower: '하편·수화단도' },
  },
  fr: {
    allWord: 'Tout',
    allBookWord: 'Tout',
    screen: { upper: 'Tome I', middle: 'Tome II', lower: 'Tome III' },
    book: { upper: 'Tome I · Yijing', middle: 'Tome II · 12 Heures', lower: 'Tome III · Alchimie' },
  },
  de: {
    allWord: 'Alle',
    allBookWord: 'Alle',
    screen: { upper: 'Teil I', middle: 'Teil II', lower: 'Teil III' },
    book: { upper: 'Teil I · Yijing', middle: 'Teil II · 12 Phasen', lower: 'Teil III · Alchemie' },
  },
  pt: {
    allWord: 'Tudo',
    allBookWord: 'Tudo',
    screen: { upper: 'Superior', middle: 'Médio', lower: 'Inferior' },
    book: { upper: 'Vol. Superior', middle: 'Vol. Médio', lower: 'Vol. Inferior' },
  },
  it: {
    allWord: 'Tutto',
    allBookWord: 'Tutto',
    screen: { upper: 'Superiore', middle: 'Medio', lower: 'Inferiore' },
    book: { upper: 'Vol. Superiore', middle: 'Vol. Medio', lower: 'Vol. Inferiore' },
  },
  ru: {
    allWord: 'Все',
    allBookWord: 'Все',
    screen: { upper: 'Часть I', middle: 'Часть II', lower: 'Часть III' },
    book: { upper: 'Ч. I · И-Цзин', middle: 'Ч. II · 12 страж', lower: 'Ч. III · Алхимия' },
  },
  ar: {
    allWord: 'الكل',
    allBookWord: 'الكل',
    screen: { upper: 'الأول', middle: 'الأوسط', lower: 'السفلي' },
    book: { upper: 'الأول · يي جينغ', middle: 'الأوسط · 12 فترة', lower: 'السفلي · الخيمياء' },
  },
  hi: {
    allWord: 'सभी',
    allBookWord: 'सभी',
    screen: { upper: 'प्रथम खंड', middle: 'मध्य खंड', lower: 'अंतिम खंड' },
    book: { upper: 'प्रथम · यीजिंग', middle: 'मध्य · 12 प्रहर', lower: 'अंतिम · रसायन' },
  },
  th: {
    allWord: 'ทั้งหมด',
    allBookWord: 'ทั้งหมด',
    screen: { upper: 'ภาคต้น', middle: 'ภาคกลาง', lower: 'ภาคปลาย' },
    book: { upper: 'ภาคต้น · อี้จิง', middle: 'ภาคกลาง · 12 ยาม', lower: 'ภาคปลาย · โอสถ' },
  },
  vi: {
    allWord: 'Tất cả',
    allBookWord: 'Toàn tập',
    screen: { upper: 'Thượng thiên', middle: 'Trung thiên', lower: 'Hạ thiên' },
    book: { upper: 'Thượng · Dịch lý', middle: 'Trung · 12 canh', lower: 'Hạ · Đan đạo' },
  },
  id: {
    allWord: 'Semua',
    allBookWord: 'Semua',
    screen: { upper: 'Bagian Atas', middle: 'Bagian Tengah', lower: 'Bagian Bawah' },
    book: { upper: 'Atas · Yijing', middle: 'Tengah · 12 Jam', lower: 'Bawah · Alkimia' },
  },
};

/**
 * Resolves a Cantongqi 3-volume filter tab label across all 16 locales
 * for both CantongqiScreen and CantongqiBookModal.
 */
export function localizeCantongqiVolumeTab(
  volId: CantongqiVolumeTabId,
  language?: string,
  variant: 'screen' | 'book' = 'screen',
  totalCount = 25
): string {
  const loc = resolveCantongqiFullLocale(language);
  const bundle = CANTONGQI_VOLUME_TAB_I18N[loc] ?? CANTONGQI_VOLUME_TAB_I18N.en;
  if (volId === 'all') {
    const safeCount = Number.isFinite(totalCount) && totalCount > 0 ? Math.round(totalCount) : 25;
    return `${variant === 'book' ? bundle.allBookWord : bundle.allWord} (${safeCount})`;
  }
  const map = bundle[variant];
  return Object.prototype.hasOwnProperty.call(map, volId)
    ? map[volId]
    : CANTONGQI_VOLUME_TAB_I18N.en[variant].upper;
}

