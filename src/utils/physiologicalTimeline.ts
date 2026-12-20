export type PhysiologicalNodeId = '0h' | '4h' | '10h' | '12h' | '16h';

export interface PhysiologicalNode {
  id: PhysiologicalNodeId;
  hourThreshold: number;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  subtitleZh: string;
  subtitleEn: string;
  subtitleEs: string;
  scienceZh: string;
  scienceEn: string;
  scienceEs: string;
  easternZh: string;
  easternEn: string;
  easternEs: string;
  tipZh: string;
  tipEn: string;
  tipEs: string;
}

export const PHYSIOLOGICAL_NODES: PhysiologicalNode[] = [
  {
    id: '0h',
    hourThreshold: 0,
    icon: '🍵',
    titleZh: '止食养胃',
    titleEn: 'Digestive Rest',
    titleEs: 'Reposo Digestivo',
    subtitleZh: '停箸静候',
    subtitleEn: 'Settling',
    subtitleEs: 'Asentamiento',
    scienceZh: '餐后血糖到达峰值并开始平缓回落，胃肠专心完成本餐消化吸收。',
    scienceEn: 'Post-meal glucose peaks and begins tapering down while your gut completes primary digestion.',
    scienceEs: 'La glucosa posprandial alcanza su punto máximo y desciende mientras el sistema digestivo procesa la comida.',
    easternZh: '过午止食，不复添薪，先让脾胃腾出运化余地。',
    easternEn: 'Ceasing food lets digestive qi finish its work without extra burden.',
    easternEs: 'Detener la ingesta permite que la energía digestiva complete su ciclo sin sobrecarga.',
    tipZh: '喝几口温开水或淡茶，漱口清理口腔余味。',
    tipEn: 'Sip warm water or plain tea and rinse away lingering flavors.',
    tipEs: 'Bebe agua tibia o té suave para despejar el paladar.',
  },
  {
    id: '4h',
    hourThreshold: 4,
    icon: '🌊',
    titleZh: '胰岛素回落',
    titleEn: 'Insulin Drop',
    titleEs: 'Baja de Insulina',
    subtitleZh: '停储开关',
    subtitleEn: 'Switch Off',
    subtitleEs: 'Cambio Base',
    scienceZh: '胰岛素水平降至基线，身体停止脂肪储存模式，准备动用储备能量。',
    scienceEn: 'Insulin recedes toward baseline, pausing energy storage and unlocking stored reserves.',
    scienceEs: 'La insulina desciende hacia su nivel basal, deteniendo el almacenamiento y abriendo las reservas.',
    easternZh: '食气渐消，浊阴降而清气生，夜晚不易腹胀烦躁。',
    easternEn: 'Digestive heaviness clears, making evening rest calmer and lighter.',
    easternEs: 'La pesadez digestiva se disipa, favoreciendo una tarde más serena y ligera.',
    tipZh: '散步 10 分钟或做轻柔伸展，平稳过渡晚间饥饿错觉。',
    tipEn: 'Take a gentle 10-minute walk or stretch to smooth out early habit cravings.',
    tipEs: 'Camina 10 minutos con calma o estírate para suavizar los antojos tempranos.',
  },
  {
    id: '10h',
    hourThreshold: 10,
    icon: '🎋',
    titleZh: '糖原转换',
    titleEn: 'Glycogen Shift',
    titleEs: 'Giro Metabólico',
    subtitleZh: '糖原耗竭',
    subtitleEn: 'Mobilizing',
    subtitleEs: 'Movilización',
    scienceZh: '肝脏糖原储备大幅下降，全身细胞开始更多调动脂肪酸作为温和燃料。',
    scienceEn: 'Liver glycogen gradually depletes and cells increasingly tap fatty acids for clean fuel.',
    scienceEs: 'El glucógeno hepático disminuye y las células empiezan a usar ácidos grasos como combustible limpio.',
    easternZh: '清气上承，晨起头脑比往日更清明，水肿感减少。',
    easternEn: 'Clear qi rises; mornings often feel sharper with less heaviness.',
    easternEs: 'La energía clara asciende; la mañana suele sentirse más despejada y ligera.',
    tipZh: '晨起喝一杯温水，必要时补一点无糖淡盐水防头晕。',
    tipEn: 'Start your morning with warm water or a pinch of mineral salt if feeling lightheaded.',
    tipEs: 'Empieza la mañana con agua tibia o una pizca de sal mineral si notas ligereza.',
  },
  {
    id: '12h',
    hourThreshold: 12,
    icon: '🔥',
    titleZh: '脂解开启',
    titleEn: 'Fat-Burn Mode',
    titleEs: 'Quema de Grasa',
    subtitleZh: '燃脂酮体',
    subtitleEn: 'Ketone Lift',
    subtitleEs: 'Cetosis Suave',
    scienceZh: '甘油三酯加速分解并产生温和酮体，生长激素与专注力同步上扬。',
    scienceEn: 'Lipolysis accelerates with mild ketone rise, supporting steady focus and metabolic flexibility.',
    scienceEs: 'La lipólisis se acelera con cetonas suaves, impulsando claridad mental y flexibilidad metabólica.',
    easternZh: '阳气敛藏而化浊为用，进入真正的「过午蓄清」黄金时段。',
    easternEn: 'Conserved vitality transforms stored reserves into calm, steady daytime clarity.',
    easternEs: 'La vitalidad conservada transforma reservas en energía estable y lúcida.',
    tipZh: '把重要工作放在此刻，若嘴馋可点开 3 分钟「木鱼呼吸引导」。',
    tipEn: 'Use this focus window for deep work; try 3-minute guided breathing if tempted.',
    tipEs: 'Aprovecha esta claridad para tareas clave; respira 3 minutos si aparece antojo.',
  },
  {
    id: '16h',
    hourThreshold: 16,
    icon: '🪷',
    titleZh: '自噬深化',
    titleEn: 'Deep Autophagy',
    titleEs: 'Autofagia Profunda',
    subtitleZh: '清净自修',
    subtitleEn: 'Cellular Renewal',
    subtitleEs: 'Renovación',
    scienceZh: '细胞自噬信号增强，高效回收受损蛋白与陈旧细胞器，降低低度炎症。',
    scienceEn: 'Autophagy pathways ramp up to recycle worn cellular components and support renewal.',
    scienceEs: 'Las vías de autofagia se activan para reciclar componentes celulares y renovar tejidos.',
    easternZh: '肠胃澄明如镜，周身轻安。复食宜选温热高蛋白清淡之物。',
    easternEn: 'Inner stillness deepens. Break the fast gently with warm protein and fiber.',
    easternEs: 'La quietud interior se profundiza. Rompe el ayuno suavemente con proteína tibia y fibra.',
    tipZh: '结束断食时先喝几口温汤或酸奶，慢嚼细咽，避免高糖暴食。',
    tipEn: 'Break your fast gently with warm broth, eggs, or yogurt before heavier carbs.',
    tipEs: 'Rompe el ayuno despacio con caldo tibio, huevo o yogur antes de carbohidratos densos.',
  },
];

export interface PhysiologicalTimelineProgress {
  nodes: PhysiologicalNode[];
  elapsedHours: number;
  activeNodeIndex: number;
  activeNode: PhysiologicalNode;
  nextNode: PhysiologicalNode | null;
  hoursToNext: number;
  minutesToNext: number;
  overallProgressPct: number;
}

/**
 * Computes which physiological node (0h, 4h, 10h, 12h, 16h) is currently active
 * and exact countdown time remaining until the next metabolic milestone.
 * Passing targetHoursInput > 16 scales overallProgressPct cleanly up to 24h.
 */
export function getPhysiologicalTimelineProgress(
  elapsedHoursInput: number,
  targetHoursInput?: number
): PhysiologicalTimelineProgress {
  const elapsedHours = Number.isFinite(elapsedHoursInput) ? Math.max(0, elapsedHoursInput) : 0;

  let activeNodeIndex = 0;
  for (let i = 0; i < PHYSIOLOGICAL_NODES.length; i += 1) {
    if (elapsedHours >= PHYSIOLOGICAL_NODES[i].hourThreshold) {
      activeNodeIndex = i;
    }
  }

  const activeNode = PHYSIOLOGICAL_NODES[activeNodeIndex];
  const nextNode =
    activeNodeIndex < PHYSIOLOGICAL_NODES.length - 1
      ? PHYSIOLOGICAL_NODES[activeNodeIndex + 1]
      : null;

  const remainingHoursRaw = nextNode ? Math.max(0, nextNode.hourThreshold - elapsedHours) : 0;
  const totalMinutesRemaining = Math.ceil(remainingHoursRaw * 60);
  const hoursToNext = Math.floor(totalMinutesRemaining / 60);
  const minutesToNext = totalMinutesRemaining % 60;

  const denom =
    typeof targetHoursInput === 'number' && Number.isFinite(targetHoursInput) && targetHoursInput > 16
      ? Math.min(24, targetHoursInput)
      : 16;
  const overallProgressPct = Math.max(
    0,
    Math.min(100, Math.round((elapsedHours / denom) * 100))
  );

  return {
    nodes: PHYSIOLOGICAL_NODES,
    elapsedHours,
    activeNodeIndex,
    activeNode,
    nextNode,
    hoursToNext,
    minutesToNext,
    overallProgressPct,
  };
}

const PHYSIO_HANT_CHAR_MAP: Record<string, string> = {
  '与': '與',
  '专': '專',
  '为': '為',
  '产': '產',
  '体': '體',
  '余': '餘',
  '储': '儲',
  '养': '養',
  '净': '淨',
  '准': '準',
  '减': '減',
  '几': '幾',
  '动': '動',
  '号': '號',
  '后': '後',
  '启': '啟',
  '备': '備',
  '复': '復',
  '头': '頭',
  '导': '導',
  '岛': '島',
  '开': '開',
  '强': '強',
  '损': '損',
  '换': '換',
  '敛': '斂',
  '断': '斷',
  '无': '無',
  '旧': '舊',
  '时': '時',
  '汤': '湯',
  '温': '溫',
  '烦': '煩',
  '热': '熱',
  '气': '氣',
  '点': '點',
  '盐': '鹽',
  '稳': '穩',
  '线': '線',
  '细': '細',
  '结': '結',
  '缓': '緩',
  '肠': '腸',
  '肿': '腫',
  '胀': '脹',
  '脏': '臟',
  '脑': '腦',
  '腾': '騰',
  '补': '補',
  '觉': '覺',
  '让': '讓',
  '调': '調',
  '转': '轉',
  '轻': '輕',
  '达': '達',
  '过': '過',
  '运': '運',
  '进': '進',
  '选': '選',
  '钟': '鐘',
  '错': '錯',
  '镜': '鏡',
  '长': '長',
  '间': '間',
  '阳': '陽',
  '阴': '陰',
  '陈': '陳',
  '静': '靜',
  '饥': '饑',
  '饿': '餓',
  '馋': '饞',
  '鱼': '魚',
  '黄': '黃',
};

/**
 * Converts PhysiologicalTimeline Simplified Chinese copy into Traditional Chinese
 * for `zh-Hant` callers while leaving Simplified / non-CJK inputs untouched.
 */
export function toZhHantPhysiologicalText(input: string): string {
  if (!input) return input;
  let out = '';
  for (const ch of input) {
    out += PHYSIO_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}
