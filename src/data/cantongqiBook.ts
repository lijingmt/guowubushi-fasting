export type CantongqiVolume = 'upper' | 'middle' | 'lower';

export interface CantongqiChapter {
  id: string;
  order: number;
  volume: CantongqiVolume;
  chapterLabelZh: string;
  chapterLabelEn: string;
  chapterLabelEs: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  originalZh: string;
  modernZh: string;
  translationEn: string;
  translationEs: string;
  practiceKeyZh: string;
  practiceKeyEn: string;
  practiceKeyEs: string;
  linkedShichenIndices?: number[];
}

export const CANTONGQI_BOOK_CHAPTERS: CantongqiChapter[] = [
  {
    id: 'ch01_qiankun',
    order: 1,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第一章',
    chapterLabelEn: 'Upper Vol · Ch. 1',
    chapterLabelEs: 'Vol. Superior · Cap. 1',
    titleZh: '乾坤门户 · 坎离匡郭',
    titleEn: 'Qian & Kun Gateway · Kan & Li Axis',
    titleEs: 'Puerta Qian-Kun · Eje Kan-Li',
    originalZh:
      '乾坤者，易之门户，众卦之父母。坎离匡郭，运毂正轴，牝牡四卦，以为橐籥。覆冒阴阳之道，犹工御者，准绳墨，执衔辔，正规矩，随轨辙。',
    modernZh:
      '乾（天/阳）与坤（地/阴）是天地万物与人体炉鼎的门户根本；坎（水/肾）与离（火/心）则像车轮的轮轴和风箱，推动全身气机昼夜运转。修炼不必求于体外，先认准自身就是炉鼎，心火肾水即是药物。',
    translationEn:
      'Qian (Heaven/Yang) and Kun (Earth/Yin) form the doorway of all transformation and the parent frame of the 64 hexagrams. Kan (Water/Kidney) and Li (Fire/Heart) act as the wheel hub and bellows driving inner vitality—just as a skilled driver keeps aligned with compass and reins.',
    translationEs:
      'Qian (Cielo) y Kun (Tierra) son la puerta de todo cambio y el crisol del cuerpo. Kan (Agua/Riñón) y Li (Fuego/Corazón) operan como el eje de la rueda y el fuelle que mueven el ritmo vital con equilibrio y precisión.',
    practiceKeyZh: '端坐正脊即立「乾坤鼎器」；定心垂帘即起「坎离橐籥」。',
    practiceKeyEn: 'Upright posture forms the Qian-Kun vessel; calm eyes and natural breath engage the Kan-Li bellows.',
    practiceKeyEs: 'La postura erguida establece el crisol; la respiración tranquila activa el intercambio Agua-Fuego.',
  },
  {
    id: 'ch02_zhunmeng',
    order: 2,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第二章',
    chapterLabelEn: 'Upper Vol · Ch. 2',
    chapterLabelEs: 'Vol. Superior · Cap. 2',
    titleZh: '朝屯暮蒙 · 六十卦直日',
    titleEn: 'Morning Zhun, Evening Meng · 60-Hexagram Cycle',
    titleEs: 'Zhun al Alba, Meng al Ocaso · Ciclo 60',
    originalZh:
      '刚柔有表里。朔旦屯直事，至暮蒙当受。昼夜各一卦，用之依次序。既未至晦爽，终则复更始。日月为期度，动静有早晚。春夏据内体，从子到辰巳；秋冬当外用，自午讫戌亥。',
    modernZh:
      '64 卦除去乾坤坎离 4 卦作鼎药，其余 60 卦掌管每月 30 日、每日昼夜各 1 卦：初一早上「屯」卦起势，傍晚「蒙」卦收持；到月底既济、未济后循环复始。落实到一日节律：子至巳（上午段）重阳气生发，午至亥（午后与夜晚）重阴气收敛。',
    translationEn:
      'Excluding Qian, Kun, Kan, and Li as the vessel and medicines, the remaining 60 hexagrams govern time in day-night pairs—starting with Zhun at dawn and Meng at dusk—cycling across 30 days. Inside each 24-hour loop, hours Zi through Si cultivate rising warmth, while Wu through Hai govern cooling, fasting, and rest.',
    translationEs:
      'Descontando cuatro hexagramas base, sesenta hexagramas rigen el tiempo en pares de día y noche: Zhun al amanecer y Meng al anochecer. En el día, de Zi a Si se cultiva el despertar; de Wu a Hai se favorece el recogimiento y el reposo.',
    practiceKeyZh: '清晨「朝屯」立志振作，晚间「暮蒙」退火安神；午后「过午不食」正顺秋冬外用收降之道。',
    practiceKeyEn: 'Morning Zhun sets clear intent; Evening Meng releases stimulation; NoonFast follows the cooling half of the day.',
    practiceKeyEs: 'Mañana Zhun fija el propósito; noche Meng suelta el estímulo y acompaña el ayuno vespertino.',
  },
  {
    id: 'ch03_najia',
    order: 3,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第三章',
    chapterLabelEn: 'Upper Vol · Ch. 3',
    chapterLabelEs: 'Vol. Superior · Cap. 3',
    titleZh: '月体纳甲 · 一月六卦盈亏',
    titleEn: 'Lunar NaJia · Six Trigrams Across the Month',
    titleEs: 'NaJia Lunar · Los 6 Trigramas del Mes',
    originalZh:
      '三日出为爽，震庚受西方；八日兑受丁，上弦平如绳；十五乾体就，盛满甲东方；十六转受统，巽辛见平明；艮直于丙南，下弦二十三；坤乙三十日，东北丧其朋。节尽相禅与，继体复生龙。壬癸配甲乙，乾坤括始终。',
    modernZh:
      '这是魏伯阳著名的「月体纳甲」天文学密码：把农历一个月月亮从黑到满再到黑，配以八卦方位与天干：初三蛾眉月（震庚见西方）、初八上弦（兑丁见南方）、十五满月（乾甲盈东方）、十六生魄（巽辛见平明西方）、廿三下弦（艮丙见平明南方）、三十晦日全黑（坤乙藏于东北）。修行者借看月亮盈亏来省察身心盛衰：月初蓄养、月圆戒躁、月末归藏。',
    translationEn:
      'Wei Boyang maps the 30-day lunar cycle onto six trigrams and Celestial Stems: on day 3 the crescent appears in the west (Zhen-Geng); day 8 first quarter due south (Dui-Ding); day 15 full moon in the east (Qian-Jia); day 16 waning begins at dawn (Xun-Xin); day 23 last quarter (Gen-Bing); day 30 dark moon disappears in the northeast (Kun-Yi). Watch lunar waxing and waning to avoid arrogance at full vigor and protect rest at month-end.',
    translationEs:
      'Wei Boyang vincula las fases lunares con seis trigramas: día 3 creciente al oeste (Zhen-Geng), día 8 cuarto creciente al sur (Dui-Ding), día 15 luna llena al este (Qian-Jia), día 16 menguante al alba (Xun-Xin), día 23 cuarto menguante (Gen-Bing) y día 30 luna nueva oscura (Kun-Yi), recordándonos alternar impulso y recogimiento.',
    practiceKeyZh: '十五满月防心火亢盛（戒躁戒欲）；晦朔前后宜静坐早睡以续生机。',
    practiceKeyEn: 'Beware restlessness around full moon (day 15); prioritize deep sleep and quiet sits near new moon.',
    practiceKeyEs: 'Modera el impulso cerca de luna llena y prioriza descanso profundo cerca de luna nueva.',
  },
  {
    id: 'ch04_fujian',
    order: 4,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第四章',
    chapterLabelEn: 'Upper Vol · Ch. 4',
    chapterLabelEs: 'Vol. Superior · Cap. 4',
    titleZh: '易统天心 · 复卦建始',
    titleEn: 'Return (Fu) · Origin of Renewal',
    titleEs: 'Retorno (Fu) · Origen de la Renovación',
    originalZh:
      '圣人不虚生，上观显天符。天符有进退，屈伸以应时。故易统天心，复卦建始萌，长子继父体，因母立兆基。消息应中律，升降据斗枢。',
    modernZh:
      '圣贤修行绝不违背自然节律：观察天道进退屈伸，「复卦（一阳初生于五阴之下）」就是一切复苏与生机的起点。抓准体内清明念头与元气初萌的契机，顺时轻护，切忌乱折腾。',
    translationEn:
      'Real cultivation never fights nature. It follows cosmic expansion and contraction, beginning with Hexagram Return (Fu)—the single spark of Yang arising beneath quiet Yin—moving smoothly as the Big Dipper turns.',
    translationEs:
      'La práctica auténtica nunca fuerza la naturaleza. Sigue el ritmo de expansión y calma desde el hexagrama Retorno (Fu): una sola chispa de renovación bajo la quietud.',
    practiceKeyZh: '复卦之理在「静极生动」：先彻底静下来，生机自回，不在混乱中强求。',
    practiceKeyEn: 'Vitality returns only out of genuine stillness—settle first instead of straining.',
    practiceKeyEs: 'La vitalidad auténtica nace de la quietud profunda, nunca del esfuerzo forzado.',
  },
  {
    id: 'ch05_sanbao',
    order: 5,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第七章',
    chapterLabelEn: 'Upper Vol · Ch. 7',
    chapterLabelEs: 'Vol. Superior · Cap. 7',
    titleZh: '耳目口三宝 · 真人守中',
    titleEn: 'Guard the Three Treasures: Ears, Eyes, Mouth',
    titleEs: 'Los Tres Tesoros: Oído, Ojos y Boca',
    originalZh:
      '耳目口三宝，闭塞勿发通。真人潜深渊，浮游守规中。旋曲以视听，开阖皆合同。为己之枢辖，动静不竭穷。',
    modernZh:
      '降伏躁动「心火」的第一步硬功夫：收摄耳（少听杂音与挑逗）、目（闭眼或垂帘不乱看）、口（静坐时闭口唇齿相轻合、平时少废话妄语）。把向外泄漏的神光全部收回到丹田深渊之中，自然神清气足。',
    translationEn:
      'Keep the three treasures—ears, eyes, and mouth—gently closed against scattered outward chasing. When sight, hearing, and speech turn inward to the calm center, restless Heart-Fire subsides naturally without depletion.',
    translationEs:
      'Resguarda los tres tesoros: oídos, ojos y boca. Al recoger la atención hacia el centro interior en lugar de dispersarla fuera, el fuego inquieto del corazón se aquieta sin esfuerzo.',
    practiceKeyZh: '打坐及晨昏定省前，先「闭三宝」——收起手机、垂帘瞑目、鼻吸鼻呼。',
    practiceKeyEn: 'Before sitting, guard the three gates: put away screens, soften gaze, and breathe solely through the nose.',
    practiceKeyEs: 'Antes de sentarte, cierra las puertas externas: sin pantallas, mirada suave y respiración nasal.',
  },
  {
    id: 'ch06_yangji',
    order: 6,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第六章',
    chapterLabelEn: 'Upper Vol · Ch. 6',
    chapterLabelEs: 'Vol. Superior · Cap. 6',
    titleZh: '炼己立基 · 安静虚无',
    titleEn: 'Foundation of Stillness & Emptiness',
    titleEs: 'Base de Quietud y Vacío Sereno',
    originalZh:
      '内以养己，安静虚无。原本隐明，内照形躯。闭塞其兑，筑固灵株。三光陆沉，温养子珠。',
    modernZh:
      '一切丹道炼精化气的根基都在「炼己」——先让心彻底安静虚无下来，不攀缘焦虑，将向外逐物的视线收回来内照己身、口舌闭藏不泄（闭塞其兑），筑牢精气神的根株。',
    translationEn:
      'Cultivate yourself inwardly in quiet stillness and spacious ease. Turn the subtle light inward to illuminate the body calmly, guard the mouth from idle scatter, and nourish the quiet core without strain.',
    translationEs:
      'Cultiva el interior en quietud y calma espaciosa. Vuelve la luz atenta hacia el cuerpo en paz y fortalece tus raíces sin agitarte.',
    practiceKeyZh: '性功不清静，命功无处立；每日静坐先求「心安」，再谈「化气」。',
    practiceKeyEn: 'Quiet the mind before working with breath or energy—stillness is the foundation of vitality.',
    practiceKeyEs: 'La serenidad mental siempre precede a cualquier cultivo de energía o respiración.',
  },
  {
    id: 'ch07_zhibai',
    order: 7,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第八章',
    chapterLabelEn: 'Upper Vol · Ch. 8',
    chapterLabelEs: 'Vol. Superior · Cap. 8',
    titleZh: '知白守黑 · 坎水肾精',
    titleEn: 'Know the White, Guard the Black · Kidney Water',
    titleEs: 'Conocer lo Blanco y Guardar lo Oscuro',
    originalZh:
      '知白守黑，神明自来。白者金精，黑者水基。水者道枢，其数名一。阴阳之始，玄含黄芽。五金之主，北方河车。故铅外黑，内怀金华。被褐怀玉，外为狂夫。',
    modernZh:
      '化用《道德经》「知其白，守其黑」：原文所借「黑铅」，并非现实金属，而是专指沉潜安静的**「肾水元精根基」**。明知清明灵光的可贵，却甘心稳稳守住内敛沉稳的肾水定力，神明清明自会生发。',
    translationEn:
      'Know bright clarity yet anchor yourself in dark quietude—that is how clarity naturally stays. Water (Kidney/Kan) is the pivot of the Way, seemingly dark and humble on the outside while holding luminous potential within.',
    translationEs:
      'Conoce la lucidez pero permanece arraigado en la quietud profunda. El agua del riñón es el eje silencioso que guarda fuerza vital bajo una apariencia serena y humilde.',
    practiceKeyZh: '少虚浮、重蓄养：早睡深睡与盘坐下沉感正是「守黑培肾水」的现成功夫。',
    practiceKeyEn: 'Deep sleep, grounded posture, and unhurried humility actively replenish deep Kidney-Water reserves.',
    practiceKeyEs: 'Dormir temprano y mantener la atención arraigada nutren la reserva profunda de calma vital.',
  },
  {
    id: 'ch08_guixing',
    order: 8,
    volume: 'upper',
    chapterLabelZh: '上篇 · 第九章',
    chapterLabelEn: 'Upper Vol · Ch. 9',
    chapterLabelEs: 'Vol. Superior · Cap. 9',
    titleZh: '水火相激 · 金来归性',
    titleEn: 'Water & Fire Temper Each Other',
    titleEs: 'Agua y Fuego en Equilibrio Mutuo',
    originalZh:
      '推演五行数，较约而不繁。举水以激火，奄然灭光明。日月相薄蚀，常在晦朔间。水盛坎侵阳，火衰离昼昏。阴阳相饮食，交感道自然。名者以定情，字者缘性言。金来归性初，乃得称还丹。',
    modernZh:
      '水火（肾水与心火）必须互相滋养平衡，切不可水太寒压灭心阳，也不可心火太燥烧干肾水。唯有精气与神识像日月交会般自然和合、令浮躁归于本来清净本性（金来归性初），才算真正调和。',
    translationEn:
      'When excess water douses fire, clarity dims; when unchecked fire boils water dry, agitation burns out strength. Yin and Yang nourish each other naturally so scattered impulses return home to original stillness.',
    translationEs:
      'Si el agua apaga el fuego surge torpeza; si el fuego consume el agua surge ansiedad. Solo cuando ambos se nutren mutuamente la mente regresa a su serenidad original.',
    practiceKeyZh: '欲念与焦虑皆是「离火无水制」；用长呼气引肾水济心火，燥烈立平。',
    practiceKeyEn: 'Agitation and craving reflect uncooled Heart-Fire; slow exhales invite cooling balance back in.',
    practiceKeyEs: 'La ansiedad es fuego sin templar; exhalar lento devuelve frescura y equilibrio.',
  },
  {
    id: 'ch09_kanli',
    order: 9,
    volume: 'middle',
    chapterLabelZh: '中篇 · 第一章',
    chapterLabelEn: 'Middle Vol · Ch. 1',
    chapterLabelEs: 'Vol. Medio · Cap. 1',
    titleZh: '坎戊月精 · 离己日光',
    titleEn: 'Kan-Wu Moon Essence · Li-Ji Sun Light',
    titleEs: 'Esencia Lunar Kan · Luz Solar Li',
    originalZh:
      '坎戊月精，离己日光，日月为易，刚柔相当，土旺四季，罗络始终。青赤黑白，各居一方，皆禀中宫，戊己之功。',
    modernZh:
      '全书核心密码之一：**坎（肾水·精）配戊土，离（心火·神）配己土**；心肾、水火之所以能相交而不互相伤害，全靠中宫「戊己土（黄婆——清醒平和的真意觉察）」。不偏不倚的觉察力，把肾水与心火温柔撮合为一。',
    translationEn:
      'Kan (Moon/Kidney-Water) pairs with Wu Earth, while Li (Sun/Heart-Fire) pairs with Ji Earth. Together Sun and Moon form the character Yi (Change). Heart-Fire and Kidney-Water can only unite through central Earth—steady, unforced mindful awareness.',
    translationEs:
      'Kan (Agua/Luna) se enlaza con Wu y Li (Fuego/Sol) con Ji. Fuego cardíaco y agua renal solo se armonizan mediante la Tierra central: la atención serena, imparcial y sin prisa.',
    practiceKeyZh: '高阶炼精化气靠的不是狠劲，而是「戊己黄婆」——温柔稳重的觉察在中间做媒。',
    practiceKeyEn: 'Advanced alchemy relies not on force, but on central calm awareness mediating between stillness and vitality.',
    practiceKeyEs: 'La alquimia avanzada no usa fuerza bruta, sino una conciencia ecuánime como puente.',
  },
  {
    id: 'ch10_huishuo',
    order: 10,
    volume: 'middle',
    chapterLabelZh: '中篇 · 第二章',
    chapterLabelEn: 'Middle Vol · Ch. 2',
    chapterLabelEs: 'Vol. Medio · Cap. 2',
    titleZh: '晦朔合符 · 混沌相从',
    titleEn: 'New Moon Union · Deep Quiet Merger',
    titleEs: 'Unión en Luna Nueva · Quietud Profunda',
    originalZh:
      '晦朔之间，合符行中。混沌鸿蒙，牝牡相从。滋液润泽，施化流通。天地神明，不可度量。利用安身，隐形而藏。',
    modernZh:
      '形容心肾真正相交（水火既济）时的内在体感：像月初日月相合般毫无杂念与对立，口中生津（滋液润泽）、全身温润畅通、心神安静得仿佛融化在虚空之中，此时切忌生欢喜心或分析念头，只管「利用安身」静享。',
    translationEn:
      'Between dark moon and new moon, Sun and Moon align at the center. When thoughts subside into effortless unity, gentle saliva rises, tightness melts, and vitality circulates quietly—simply rest safely without over-analyzing.',
    translationEs:
      'Entre luna oscura y luna nueva todo se alinea en el centro. Al disolverse la lucha mental, la calma nutre e hidrata todo el organismo sin esfuerzo.',
    practiceKeyZh: '静坐时口中生津（玉液），咽下润腹后继续安住清静，不攀求奇景。',
    practiceKeyEn: 'If warm calm or gentle saliva arises during sitting, swallow calmly and remain unattached.',
    practiceKeyEs: 'Si sientes calidez serena o quietud profunda al meditar, acógela con sencillez sin apegarte.',
  },
  {
    id: 'ch11_xingde',
    order: 11,
    volume: 'middle',
    chapterLabelZh: '中篇 · 卯酉沐浴章',
    chapterLabelEn: 'Middle Vol · Mao-You Gate',
    chapterLabelEs: 'Vol. Medio · Puerta Mao-You',
    titleZh: '卯酉刑德 · 二八沐浴',
    titleEn: 'Mao & You Solar Bathing · Balance of Equinox',
    titleEs: 'Equinoccio Mao-You · Baño Solar',
    originalZh:
      '刚柔迭兴，更历分布。龙西虎东，建纬卯酉，刑德并会，相见欢喜，刑主伏杀，德主生起。二月榆落，魁临于卯，八月麦生，天罡据酉。子南午北，互为纲纪。',
    modernZh:
      '「卯酉沐浴」的经文依据：卯（春分/晨5-7点）与酉（秋分/晚5-7点）是昼夜平分、阴阳交会的大门（龙虎相见）。此时刚柔并会、刑德相平，修行人应当**停火沐浴**，不可再用进火或退符去人为催动，只需静听自然、洗涤身心。',
    translationEn:
      'At Mao (spring equinox / 5–7 AM) and You (autumn equinox / 5–7 PM), growth and restraint meet in perfect equilibrium. These two twilight gates are meant for "Bathing": suspend active breath manipulation and simply rest in clean, balanced awareness.',
    translationEs:
      'En Mao (05–07h) y You (17–19h), impulso y recogimiento alcanzan el equilibrio exacto. Son las horas del Baño: detén toda técnica intensa y descansa en presencia limpia.',
    practiceKeyZh: '每天早 5–7 点与晚 5–7 点两段，禁止刻意催火憋气，只做天然顺息观照。',
    practiceKeyEn: 'During 5–7 AM and 5–7 PM, drop forced breathing rules—just sit, listen, and unwind.',
    practiceKeyEs: 'Entre 05–07h y 17–19h evita cualquier respiración forzada; solo observa en calma.',
    linkedShichenIndices: [3, 9],
  },
  {
    id: 'ch12_xiaoxi_zi_fu',
    order: 12,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 子时',
    chapterLabelEn: 'Middle Vol · Zi (11 PM–1 AM)',
    chapterLabelEs: 'Vol. Medio · Zi (23–01h)',
    titleZh: '子时复卦 · 一阳始通',
    titleEn: 'Zi Hour · Return (Fu): First Spark of Yang',
    titleEs: 'Hora Zi · Retorno (Fu): Primera Chispa',
    originalZh:
      '朔旦为复，阳气始通。出入无疾，立表微刚。黄钟建子，兆乃滋彰。播施柔暖，黎蒸得常。',
    modernZh:
      '子时（23:00-01:00）对应地雷《复》卦：至阴之夜生出第一线初阳。要诀在于「出入无疾、播施柔暖」——呼吸极微极柔，绝不可猛冲熬夜。现代人此时熟睡即是最真切的温养微阳。',
    translationEn:
      'Return (Fu) opens the cycle: the first faint thread of warmth stirs gently without haste ("moving in and out without strain"). Protect it with calm quietness and deep restorative sleep.',
    translationEs:
      'Retorno (Fu) abre el ciclo: el primer hilo de renovación surge sin prisa. Protégelo con quietud suave y sueño profundo.',
    practiceKeyZh: '子时核心：勿熬夜刷手机，安睡（或微息 10 分钟即眠）护住一阳微芽。',
    practiceKeyEn: 'Avoid late screens; deep sleep (or a 10-min ultra-soft unwind before bed) protects this delicate spark.',
    practiceKeyEs: 'Evita pantallas tarde; dormir profundo o meditar suave 10 min protege la renovación nocturna.',
    linkedShichenIndices: [0],
  },
  {
    id: 'ch13_xiaoxi_chou_lin',
    order: 13,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 丑时',
    chapterLabelEn: 'Middle Vol · Chou (1–3 AM)',
    chapterLabelEs: 'Vol. Medio · Chou (01–03h)',
    titleZh: '丑时临卦 · 光耀渐长',
    titleEn: 'Chou Hour · Approach (Lin): Quiet Growth',
    titleEs: 'Hora Chou · Acercamiento (Lin): Cultivo Oculto',
    originalZh:
      '临炉施条，开路正光。光耀渐进，日以益长。丑之大吕，结正低昂。',
    modernZh:
      '丑时（01:00-03:00）对应地泽《临》卦（二阳）：阳气在潜伏深睡中稳步扩大，肝血归藏解毒。日常无需起床，若偶有夜醒，轻放手机做 5 分钟慢呼复眠即可。',
    translationEn:
      'In Approach (Lin), two Yang lines grow silently beneath darkness like a hidden furnace warming evenly. Remain in deep sleep; if you wake briefly, settle back with slow belly breaths instead of checking a screen.',
    translationEs:
      'En Acercamiento (Lin), la vitalidad crece oculta en la oscuridad. Permanece dormido; si despiertas, vuelve al sueño con exhalaciones suaves sin mirar el móvil.',
    practiceKeyZh: '深睡养肝血即丑时最高丹道；夜醒忌看强光。',
    practiceKeyEn: 'Uninterrupted sleep restores liver and nervous reserves; zero bright screens on night waking.',
    practiceKeyEs: 'El sueño continuo restaura sangre y calma; nunca uses pantallas si despiertas de madrugada.',
    linkedShichenIndices: [1],
  },
  {
    id: 'ch14_xiaoxi_yin_tai',
    order: 14,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 寅时',
    chapterLabelEn: 'Middle Vol · Yin (3–5 AM)',
    chapterLabelEs: 'Vol. Medio · Yin (03–05h)',
    titleZh: '寅时泰卦 · 刚柔并隆',
    titleEn: 'Yin Hour · Peace (Tai): Dawn Equilibrium',
    titleEs: 'Hora Yin · Paz (Tai): Armonía del Alba',
    originalZh:
      '仰以成泰，刚柔并隆。远游交接，小往大来。辐辏于寅，运而趋时。',
    modernZh:
      '寅时（03:00-05:00）对应地天《泰》卦（三阳）：阴阳各半交泰，肺经值时。自然早起者若在黎明前醒来，天地清气最盛，坐一坐「三阳开泰」鼻息纳清，能养出全天不燥的清气。',
    translationEn:
      'In Peace (Tai), Heaven and Earth interlock in three-Yang harmony as morning breath awakens. Early risers who wake naturally before dawn can sit briefly to welcome clean air and poised intention.',
    translationEs:
      'En Paz (Tai), cielo y tierra armonizan antes del amanecer. Quienes despiertan temprano naturalmente pueden respirar aire fresco en quietud.',
    practiceKeyZh: '未自然醒者安睡无妨；自然早醒者静坐纳清气，肩腹注意保暖。',
    practiceKeyEn: 'Sleep if still resting; if naturally awake before dawn, breathe cleanly while keeping shoulders warm.',
    practiceKeyEs: 'Sigue durmiendo si descansas; si despiertas temprano, respira suavemente manteniendo el abrigo.',
    linkedShichenIndices: [2],
  },
  {
    id: 'ch15_xiaoxi_mao_dazhuang',
    order: 15,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 卯时',
    chapterLabelEn: 'Middle Vol · Mao (5–7 AM)',
    chapterLabelEs: 'Vol. Medio · Mao (05–07h)',
    titleZh: '卯时大壮 · 侠列卯门',
    titleEn: 'Mao Hour · Great Power (Dazhuang): Morning Bath Gate',
    titleEs: 'Hora Mao · Gran Fuerza (Dazhuang): Puerta Matinal',
    originalZh:
      '渐历大壮，侠列卯门。榆荚堕落，还归本根。刑德相负，昼夜始分。',
    modernZh:
      '卯时（05:00-07:00）对应雷天《大壮》（四阳）：破晓时分昼夜平分，正是清晨「沐浴」要津。喝温水后静坐 10 分钟、放下急切规划，让心身平稳跨入白天。',
    translationEn:
      'Great Power arrives at the Mao sunrise gate where light and dark balance equally. Pause active control ("bathe" the mind), sip warm water, and step smoothly into the day without frantic hurry.',
    translationEs:
      'Gran Fuerza llega al umbral del amanecer Mao, donde luz y sombra se equilibran. Bebe agua tibia y medita sin forzar el aliento para comenzar sin prisa.',
    practiceKeyZh: '卯时只修柔和沐浴与自然观息；男性若遇晨动，亦以舒缓长呼化之，切忌强憋。',
    practiceKeyEn: 'Keep morning sits unhurried and natural—soothe any restlessness with slow, smooth exhales.',
    practiceKeyEs: 'Mantén la práctica matinal natural y sin prisa, suavizando impulsos con exhalaciones largas.',
    linkedShichenIndices: [3],
  },
  {
    id: 'ch16_xiaoxi_chen_guai',
    order: 16,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 辰时',
    chapterLabelEn: 'Middle Vol · Chen (7–9 AM)',
    chapterLabelEs: 'Vol. Medio · Chen (07–09h)',
    titleZh: '辰时夬卦 · 振索宿尘',
    titleEn: 'Chen Hour · Breakthrough (Guai): Clear Morning Dust',
    titleEs: 'Hora Chen · Resolución (Guai): Despejar la Niebla',
    originalZh:
      '夬阴以退，阳升而前。洗涤羽翮，振索宿尘。',
    modernZh:
      '辰时（07:00-09:00）对应泽天《夬》卦（五阳）：如飞鸟振翅抖落宿夜尘灰，阴沉睡意已退。早膳温和不伤中宫戊己胃土后，花 5 分钟定神立志，直入今日核心工作。',
    translationEn:
      'Like a bird shaking off overnight dust from its wings, five Yang lines clear morning fog. After gentle nourishment that honors digestive Earth, take 5 calm minutes to decide your primary focus.',
    translationEs:
      'Como un ave que sacude el polvo nocturno de sus alas, la claridad asciende. Tras nutrirte con suavidad, dedica 5 minutos a fijar tu enfoque principal.',
    practiceKeyZh: '辰时朝屯立志，食温勿冷，简坐 5 分钟可省却两小时心烦散乱。',
    practiceKeyEn: 'Favor warm breakfast and a crisp 5-minute sit to prevent morning scatteredness.',
    practiceKeyEs: 'Prefiere desayuno tibio y 5 minutos de calma para evitar dispersarte toda la mañana.',
    linkedShichenIndices: [4],
  },
  {
    id: 'ch17_xiaoxi_si_qian',
    order: 17,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 巳时',
    chapterLabelEn: 'Middle Vol · Si (9–11 AM)',
    chapterLabelEs: 'Vol. Medio · Si (09–11h)',
    titleZh: '巳时乾卦 · 乾健盛明',
    titleEn: 'Si Hour · Creative Heaven (Qian): Full Brightness',
    titleEs: 'Hora Si · Cielo Creativo (Qian): Máxima Claridad',
    originalZh:
      '乾健盛明，广被四邻。阳终于巳，中而相干。',
    modernZh:
      '巳时（09:00-11:00）对应纯阳《乾》卦（六阳）：全天精力与阳气达到极盛（「阳终于巳」）。此时适宜攻坚核心创造任务，但同时最防「盛极生躁」，抽 5 分钟闭目松肩，守住从容不迫。',
    translationEn:
      'Pure Qian radiates full clarity across late morning ("Yang culminates at Si"). Channel this peak alertness into deep creative craft, while taking brief 5-minute posture pauses so intensity does not harden into stress.',
    translationEs:
      'Qian pleno irradia máxima lucidez a media mañana. Canaliza este pico en tu obra principal, haciendo pausas de 5 minutos para no tensarte.',
    practiceKeyZh: '巳时「阳终于巳」，盛而戒亢——专注干事但勿心火上冲。',
    practiceKeyEn: 'Use peak clarity wisely while keeping jaw, shoulders, and breath unstrained.',
    practiceKeyEs: 'Aprovecha la lucidez plena manteniendo mandíbula, hombros y mente relajados.',
    linkedShichenIndices: [5],
  },
  {
    id: 'ch18_xiaoxi_wu_gou',
    order: 18,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 午时',
    chapterLabelEn: 'Middle Vol · Wu (11 AM–1 PM)',
    chapterLabelEs: 'Vol. Medio · Wu (11–13h)',
    titleZh: '午时姤卦 · 阴为主人',
    titleEn: 'Wu Hour · Meeting (Gou): Noon Turning Point',
    titleEs: 'Hora Wu · Encuentro (Gou): Giro del Mediodía',
    originalZh:
      '姤始纪绪，履霜最先。井底寒泉，午为蕤宾。宾服于阴，阴为主人。',
    modernZh:
      '午时（11:00-13:00）对应天风《姤》卦（一阴初生）：全书进阳火至此转为退阴符！经文精妙指出看似烈日当空，其实地底深井已现第一丝清凉寒泉（「阴为主人」）。恰与「过午不食」止食收心完美同频：午饭不过饱、随即止食开启轻断食，并静坐 10 分钟退心火以养肾水。',
    translationEn:
      'At high noon, even beneath bright sunlight, a cool spring stirs deep inside the well—Yin becomes the quiet host for the afternoon half. This exact pivot aligns directly with NoonFast: finish your balanced midday meal, close the eating window, and sit 10 minutes with slow exhales to cool Heart-Fire.',
    translationEs:
      'Al mediodía, bajo el sol pleno, nace un manantial fresco en lo profundo: inicia el retiro Yin. Coincide exactamente con el ayuno NoonFast: concluye tu comida principal y medita 10 min exhalando lento para serenar el corazón.',
    practiceKeyZh: '每日最核心分水岭：午时止食 + 10 分钟 4-0-8 慢呼退心火。',
    practiceKeyEn: 'Key daily pivot: end eating by noon and cool Heart-Fire with 10 minutes of 4-0-8 exhales.',
    practiceKeyEs: 'Punto clave diario: cierra la ventana alimentaria al mediodía y calma el corazón con 10 min de 4-0-8.',
    linkedShichenIndices: [6],
  },
  {
    id: 'ch19_xiaoxi_wei_dun',
    order: 19,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 未时',
    chapterLabelEn: 'Middle Vol · Wei (1–3 PM)',
    chapterLabelEs: 'Vol. Medio · Wei (13–15h)',
    titleZh: '未时遯卦 · 收敛其精',
    titleEn: 'Wei Hour · Retreat (Dun): Conserve Vitality',
    titleEs: 'Hora Wei · Retirada (Dun): Conservar Energía',
    originalZh:
      '遁世去位，收敛其精。怀德俟时，栖迟昧冥。',
    modernZh:
      '未时（13:00-15:00）对应天山《遯》卦（二阴）：懂得智慧地「退一步收藏精神」。下午容易困乏或嘴馋时，不硬抗、不乱吃零食，静坐 10 分钟「收敛其精」，观察嘴馋如过客。',
    translationEn:
      'Retreat (Dun) teaches strategic conservation: step back quietly and gather your vitality inward. When afternoon fatigue or snack cravings tempt you, observe them calmly for 10 minutes instead of reacting.',
    translationEs:
      'Retirada (Dun) enseña a conservar fuerzas con sabiduría. Ante el cansancio o antojos vespertinos, tómate 10 minutos de calma en lugar de picar por inercia.',
    practiceKeyZh: '未时抗馋定心法：喝温水 + 听雨声 10 分钟，不吃午后杂食。',
    practiceKeyEn: 'Afternoon craving buffer: warm water plus 10 minutes listening to gentle rain.',
    practiceKeyEs: 'Para el apetito vespertino: agua tibia y 10 minutos con lluvia suave.',
    linkedShichenIndices: [7],
  },
  {
    id: 'ch20_xiaoxi_shen_pi',
    order: 20,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 申时',
    chapterLabelEn: 'Middle Vol · Shen (3–5 PM)',
    chapterLabelEs: 'Vol. Medio · Shen (15–17h)',
    titleZh: '申时否卦 · 阴伸阳屈',
    titleEn: 'Shen Hour · Standstill (Pi): Unblock & Hydrate',
    titleEs: 'Hora Shen · Estancamiento (Pi): Hidratar y Fluir',
    originalZh:
      '否塞不通，萌芽不生。阴伸阳屈，没阳姓名。',
    modernZh:
      '申时（15:00-17:00）对应天地《否》卦（三阴）：阴阳渐行渐远、久坐最易胸闷腰僵（「否塞不通」）。趁膀胱经当令饮足温水，起立拉伸腰背后再坐 10 分钟慢呼疏通，破除滞闷。',
    translationEn:
      'When upper and lower fail to communicate, stagnation sets in—especially after hours at a desk. Drink pure water, stretch your spine briefly, and use smooth 4-0-7 exhales to restore afternoon circulation.',
    translationEs:
      'Cuando arriba y abajo dejan de fluir aparece el estancamiento tras horas sentado. Hidrátate, estira la espalda y exhala largo para recuperar fluidez.',
    practiceKeyZh: '申时重在「饮水 + 通腰背」，莫让久坐阻塞下焦与膀胱经气化。',
    practiceKeyEn: 'Hydrate well and release lumbar tightness before sitting quietly for 10 minutes.',
    practiceKeyEs: 'Bebe agua y libera la zona lumbar antes de una breve meditación vespertina.',
    linkedShichenIndices: [8],
  },
  {
    id: 'ch21_xiaoxi_you_guan',
    order: 21,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 酉时',
    chapterLabelEn: 'Middle Vol · You (5–7 PM)',
    chapterLabelEs: 'Vol. Medio · You (17–19h)',
    titleZh: '酉时观卦 · 任畜微稚',
    titleEn: 'You Hour · Contemplation (Guan): Evening Bath Gate',
    titleEs: 'Hora You · Contemplación (Guan): Baño del Ocaso',
    originalZh:
      '观其权量，察众秋情。任畜微稚，老枯复荣。荠麦芽蘖，因冒以生。',
    modernZh:
      '酉时（17:00-19:00）对应风地《观》卦（四阴），肾经值时，也是第二道**「酉时沐浴」**大门！放下白日工作是非与体重焦虑，纯粹「观照」听海潮 15 分钟（极适合配合「耳根圆通」），让枯竭精神复萌生机。',
    translationEn:
      'Contemplation (Guan) governs the sunset You Bathing Gate: measure the day gently without harsh judgment, wash off work exhaustion with 15 minutes of effortless ocean-sound listening, and let tired vitality renew.',
    translationEs:
      'Contemplación (Guan) rige el baño sereno del atardecer You: suelta las preocupaciones laborales escuchando olas durante 15 minutos sin juzgar ni controlar.',
    practiceKeyZh: '酉时停火沐浴，可直接衔接「耳根圆通」反闻静坐，洗去全天疲惫。',
    practiceKeyEn: 'Sunset bathing pairs seamlessly with Ear-Organ stillness to clear accumulated mental dust.',
    practiceKeyEs: 'El baño del ocaso armoniza de maravilla con la escucha interior para limpiar el cansancio.',
    linkedShichenIndices: [9],
  },
  {
    id: 'ch22_xiaoxi_xu_bo',
    order: 22,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 戌时',
    chapterLabelEn: 'Middle Vol · Xu (7–9 PM)',
    chapterLabelEs: 'Vol. Medio · Xu (19–21h)',
    titleZh: '戌时剥卦 · 剥落繁虑',
    titleEn: 'Xu Hour · Splitting Apart (Bo): Peel Away Noise',
    titleEs: 'Hora Xu · Despojo (Bo): Soltar el Ruido',
    originalZh:
      '剥烂肢体，消减其形。化气既竭，亡失至神。',
    modernZh:
      '戌时（19:00-21:00）对应山地《剥》卦（五阴）：表面繁枝腐叶尽行剥落——告诫若晚间仍贪图宵夜、强刺激娱乐就会消耗至神。反向妙用即「剥除万虑」：趁暮蒙封炉坐 15 分钟，一层层剥下焦虑与夜食欲。',
    translationEn:
      'Peeling Away (Bo) strips excess outward display down to bare essentials. Instead of burning late-night energy on heavy snacks or anxious scrolling, sit for 15 calming minutes to peel off mental clutter before sleep.',
    translationEs:
      'Despojo (Bo) retira todo lo superfluo. En lugar de gastar energía con cenas tardías o pantallas, dedica 15 minutos a soltar preocupaciones antes de dormir.',
    practiceKeyZh: '戌时「暮蒙封炉」主座：防晚间失控进食，护心包经宁静迎睡眠。',
    practiceKeyEn: 'Primary evening closure sit: calm late cravings and lower stimulation ahead of rest.',
    practiceKeyEs: 'Cierre vespertino ideal: disuelve antojos nocturnos y prepara el descanso.',
    linkedShichenIndices: [10],
  },
  {
    id: 'ch23_xiaoxi_hai_kun',
    order: 23,
    volume: 'middle',
    chapterLabelZh: '中篇 · 十二消息 · 亥时',
    chapterLabelEn: 'Middle Vol · Hai (9–11 PM)',
    chapterLabelEs: 'Vol. Medio · Hai (21–23h)',
    titleZh: '亥时坤卦 · 归根复命',
    titleEn: 'Hai Hour · Pure Earth (Kun): Return to Root',
    titleEs: 'Hora Hai · Tierra Pura (Kun): Regresar al Origen',
    originalZh:
      '道穷则反，归乎坤元。含光默默，内照形躯。',
    modernZh:
      '亥时（21:00-23:00）对应纯阴《坤》卦（六阴）：百脉归于安宁，万事归根封藏。「含光默默」——灯光调暗、思绪放空、手暖小腹斜靠或端坐 10 分钟后立刻安睡，在坤元大定中等待子时复生。',
    translationEn:
      'When the cycle completes, all energy returns softly to Receptive Earth (Kun). Dim the lights, rest in wordless warmth, and sink into restorative sleep before midnight so renewal can dawn cleanly.',
    translationEs:
      'Al cerrarse el ciclo, todo vuelve a la Tierra Receptiva (Kun). Atenúa las luces, reposa en silencio y duerme antes de medianoche.',
    practiceKeyZh: '22:30 前熄灯安眠即最上坤道，绝不提倡深夜硬坐熬夜。',
    practiceKeyEn: 'Lights out before 11 PM honors Pure Kun—sleep is non-negotiable in safe practice.',
    practiceKeyEs: 'Apagar luces antes de las 23h honra a Kun; jamás trasnoches forzando meditación.',
    linkedShichenIndices: [11],
  },
  {
    id: 'ch24_liuzhu_chanv',
    order: 24,
    volume: 'lower',
    chapterLabelZh: '下篇 · 药物核心章',
    chapterLabelEn: 'Lower Vol · Alchemy Core',
    chapterLabelEs: 'Vol. Inferior · Núcleo Alquímico',
    titleZh: '太阳流珠 · 河上姹女（心火与肾水制化）',
    titleEn: 'Heart-Fire & Kidney-Water: Grounding the Wandering Mind',
    titleEs: 'Fuego Cardíaco y Agua Renal: Serenar la Mente',
    originalZh:
      '太阳流珠，常欲去人。卒得金华，转而相因。化为白液，凝而至坚。……河上姹女，灵而最神。得火则飞，不见埃尘。鬼隐龙匿，莫知所存。将欲制之，黄芽为根。火动炎上，水流润下，非有师导，使其然也。',
    modernZh:
      '魏伯阳用最生动的寓言写「高阶炼精化气」（注：原文借喻皆指人体心肾气机，绝非现实重金属）：**太阳流珠 / 河上姹女** 专指人心浮躁飘忽的**「心火与识神」**，最爱往外乱飞（情绪、欲念、焦虑，一躁动就如流珠飞散）；想留住它，必须靠北方**「肾水元精（金华/黄芽）」**作根基，把向上窜的心火引下温润肾水，把向下流漏的肾水化作清明之气，水火交感方能凝定神气。',
    translationEn:
      'In classical inner-alchemy metaphor (never literal metals), the "Radiant Flowing Pearl" and "Maiden on the River" symbolize restless Heart-Fire—wandering thoughts and fleeting impulses that scatter the moment agitation rises. Grounded Kidney-Water vitality ("Yellow Sprout / Golden Flower") anchors this wandering fire, drawing heat gently downward into calm stillness and lifting steady clarity upward.',
    translationEs:
      'En la metáfora clásica de la alquimia interior (nunca metales reales), la «Perla Radiante» simboliza el Fuego Cardíaco inquieto que se dispersa ante cualquier agitación. Solo la reserva serena del Agua Renal sirve de raíz para anclar ese fuego y convertir el impulso en lucidez tranquila.',
    practiceKeyZh: '高阶炼精化气口诀：火不上炎、水不下漏；欲起即以「黄芽觉察」下照丹田。',
    practiceKeyEn: 'Do not fight desire with tension; anchor wandering Heart-Fire smoothly down into calm lower-belly breathing.',
    practiceKeyEs: 'No luches con rigidez contra el impulso; desciende la atención agitada hacia una respiración abdominal serena.',
  },
  {
    id: 'ch25_bianwei_dingqi',
    order: 25,
    volume: 'lower',
    chapterLabelZh: '下篇 · 辨伪与鼎器歌',
    chapterLabelEn: 'Lower Vol · Caution & Vessel Song',
    chapterLabelEs: 'Vol. Inferior · Prudencia y Crisol',
    titleZh: '辨伪戒偏 · 鼎器歌诀（严禁盲修熬夜憋气）',
    titleEn: 'Avoid False Extremes · Song of the Vessel',
    titleEs: 'Evitar Extremos · Canto del Crisol',
    originalZh:
      '是非历藏法，内视有所思。履行步斗宿，六甲以日辰。食气鸣肠胃，吐正吸外邪。昼夜不卧寐，晦朔未尝休。身体日疲倦，恍惚状若痴。……【鼎器歌】圆三五，寸一分，口四八，两寸唇，长尺二，厚薄均。腹齐三，坐垂温。阴在上，阳下奔。首尾武，中间文。始七十，终三旬，三百六，善调均。',
    modernZh:
      '极重要的古代医学避坑警钟！魏伯阳严厉斥责**硬吞空气导致肠鸣腹胀、强行熬夜「昼夜不卧寐」、乱想乱憋导致精神恍惚**等伪丹法！并在《鼎器歌》最后总结火候真传：**「首尾武，中间文」**——起手短促收心（武火）+ 收功略敛，中间全靠温和绵长、若存若无的「文火」调匀周天（360°）。',
    translationEn:
      'Wei Boyang explicitly warns against harmful extremes: never swallow air blindly, never deprive yourself of sleep day and night ("causing exhaustion and confusion"), and never force strained visualizations. In the closing Vessel Song he reveals true balance: brief focus at start and close, gentle effortless warmth ("soft fire") throughout the middle—harmonizing the full 360-degree rhythm safely.',
    translationEs:
      'Wei Boyang advierte explícitamente contra los excesos peligrosos: jamás tragues aire ni te prives de sueño día y noche. El verdadero método usa un breve enfoque al inicio y cierre, y fuego suave y sin esfuerzo en todo el centro.',
    practiceKeyZh: '终极安全准则：绝不熬夜、绝不吞气憋气、中间八成靠温和文火自然安坐。',
    practiceKeyEn: 'Golden safety rule: never sacrifice sleep or strain breath—80% of practice is gentle, unforced warmth.',
    practiceKeyEs: 'Regla de oro de seguridad: nunca sacrifiques el sueño ni fuerces la respiración; prioriza la suavidad.',
  },
];

export function getCantongqiChapterById(id: string): CantongqiChapter {
  return CANTONGQI_BOOK_CHAPTERS.find((c) => c.id === id) || CANTONGQI_BOOK_CHAPTERS[0];
}
