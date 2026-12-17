export interface PolyphoneCalibrationRule {
  pattern: string;
  replacement: string;
  note: string;
}

/**
 * 120+ orthodox Buddhist, Daoist, Confucian, TCM & Classical Poetry polyphone calibration rules.
 * Applied ONLY to TTS spoken scripts before OpenAI `tts-1` synthesis so UI text retains
 * authentic classical characters while narration pronounces classical readings accurately.
 * Ordered from longest to shortest pattern when applied.
 */
export const CLASSICAL_POLYPHONE_TTS_RULES: readonly PolyphoneCalibrationRule[] = [
  // ================= Buddhist Sanskrit & Sutra Readings =================
  { pattern: '阿耨多罗三藐三菩提', replacement: '啊耨多罗三渺三菩提', note: 'ā nòu duō luó sān miǎo sān pú tí' },
  { pattern: '摩诃般若波罗蜜多', replacement: '摩呵波惹波罗蜜多', note: 'mó hē bō rě bō luó mì duō' },
  { pattern: '摩诃般若波罗蜜', replacement: '摩呵波惹波罗蜜', note: 'bō rě' },
  { pattern: '般若波罗蜜多', replacement: '波惹波罗蜜多', note: 'bō rě' },
  { pattern: '般若波罗蜜', replacement: '波惹波罗蜜', note: 'bō rě' },
  { pattern: '南无阿弥陀佛', replacement: '拿摩啊弥陀佛', note: 'ná mó ā mí tuó fó' },
  { pattern: '南无本师释迦牟尼佛', replacement: '拿摩本师释迦牟尼佛', note: 'ná mó' },
  { pattern: '南无观世音菩萨', replacement: '拿摩观世音菩萨', note: 'ná mó' },
  { pattern: '南无大愿地藏王菩萨', replacement: '拿摩大愿地藏王菩萨', note: 'ná mó dì zàng' },
  { pattern: '南无药师琉璃光如来', replacement: '拿摩药师琉璃光如来', note: 'ná mó' },
  { pattern: '祇树给孤独园', replacement: '其树挤孤独园', note: 'qí shù jǐ gū dú yuán' },
  { pattern: '须菩提', replacement: '虚菩提', note: 'xū pú tí' },
  { pattern: '菩提萨埵', replacement: '菩提萨朵', note: 'pú tí sà duǒ' },
  { pattern: '菩提萨婆诃', replacement: '菩提萨婆喝', note: 'pú tí sà pó hē' },
  { pattern: '菩萨摩诃萨', replacement: '菩萨摩呵萨', note: 'mó hē' },
  { pattern: '摩诃萨', replacement: '摩呵萨', note: 'mó hē sà' },
  { pattern: '摩诃迦叶', replacement: '摩呵加社', note: 'mó hē jiā shè' },
  { pattern: '大迦叶', replacement: '大加社', note: 'jiā shè' },
  { pattern: '迦叶', replacement: '加社', note: 'jiā shè' },
  { pattern: '舍利弗', replacement: '社利弗', note: 'shè lì fú' },
  { pattern: '舍利子', replacement: '社利子', note: 'shè lì zǐ' },
  { pattern: '舍卫国', replacement: '社卫国', note: 'shè wèi guó' },
  { pattern: '舍卫城', replacement: '社卫城', note: 'shè wèi chéng' },
  { pattern: '阿弥陀佛', replacement: '啊弥陀佛', note: 'ā mí tuó fó' },
  { pattern: '阿弥陀经', replacement: '啊弥陀经', note: 'ā mí tuó jīng' },
  { pattern: '阿罗汉', replacement: '啊罗汉', note: 'ā luó hàn' },
  { pattern: '阿难陀', replacement: '啊难陀', note: 'ā nán tuó' },
  { pattern: '阿难', replacement: '啊难', note: 'ā nán' },
  { pattern: '阿逸多', replacement: '啊逸多', note: 'ā yì duō' },
  { pattern: '阿耨多罗', replacement: '啊耨多罗', note: 'ā nòu duō luó' },
  { pattern: '阿閦鞞佛', replacement: '啊触鞞佛', note: 'ā chù pí fó' },
  { pattern: '阿僧祇', replacement: '啊僧其', note: 'ā sēng qí' },
  { pattern: '阿育王', replacement: '啊育王', note: 'ā yù wáng' },
  { pattern: '行深般若', replacement: '形深波惹', note: 'xíng shēn bō rě' },
  { pattern: '般若', replacement: '波惹', note: 'bō rě' },
  { pattern: '五蕴皆空', replacement: '五运皆空', note: 'wǔ yùn jiē kōng' },
  { pattern: '五蕴', replacement: '五运', note: 'wǔ yùn' },
  { pattern: '究竟涅槃', replacement: '究竟聂盘', note: 'niè pán' },
  { pattern: '涅槃', replacement: '聂盘', note: 'niè pán' },
  { pattern: '心无罣碍', replacement: '心无挂碍', note: 'guà ài' },
  { pattern: '无罣碍故', replacement: '无挂碍故', note: 'guà ài' },
  { pattern: '度一切苦厄', replacement: '度一切苦额', note: 'kǔ è' },
  { pattern: '揭谛揭谛', replacement: '皆弟皆弟', note: 'jiē dì jiē dì' },
  { pattern: '波罗揭谛', replacement: '波罗皆弟', note: 'bō luó jiē dì' },
  { pattern: '波罗僧揭谛', replacement: '波罗僧皆弟', note: 'bō luó sēng jiē dì' },
  { pattern: '娑婆诃', replacement: '梭婆喝', note: 'suō pó hē' },
  { pattern: '莎诃', replacement: '梭喝', note: 'suō hē' },
  { pattern: '婆伽梵', replacement: '婆茄梵', note: 'pó qié fàn' },
  { pattern: '薄伽梵', replacement: '薄茄梵', note: 'bó qié fàn' },
  { pattern: '伽蓝', replacement: '茄蓝', note: 'qié lán' },
  { pattern: '伽陀', replacement: '茄陀', note: 'qié tuó' },
  { pattern: '楞伽经', replacement: '楞茄经', note: 'léng qié jīng' },
  { pattern: '禅那', replacement: '禅纳', note: 'chán nà' },
  { pattern: '毗卢遮那', replacement: '皮卢遮那', note: 'pí lú zhē nà' },
  { pattern: '三藏法师', replacement: '三脏法师', note: 'sān zàng' },
  { pattern: '三藏', replacement: '三脏', note: 'sān zàng' },
  { pattern: '大藏经', replacement: '大脏经', note: 'dà zàng jīng' },
  { pattern: '如来藏', replacement: '如来脏', note: 'rú lái zàng' },
  { pattern: '地藏王', replacement: '地脏王', note: 'dì zàng' },
  { pattern: '地藏菩萨', replacement: '地脏菩萨', note: 'dì zàng' },
  { pattern: '宝藏', replacement: '宝脏', note: 'bǎo zàng' },
  { pattern: '无尽藏', replacement: '无尽脏', note: 'zàng' },
  { pattern: '供养', replacement: '共养', note: 'gòng yǎng' },
  { pattern: '重宣此义', replacement: '虫宣此义', note: 'chóng xuān' },
  { pattern: '数数', replacement: '硕硕', note: 'shuò shuò' },
  { pattern: '大比丘', replacement: '大比丘', note: 'bǐ qiū' },
  { pattern: '善女人', replacement: '善女人', note: 'shàn nǚ rén' },
  { pattern: '优婆塞', replacement: '优婆色', note: 'yōu pó sè' },
  { pattern: '优婆夷', replacement: '优婆仪', note: 'yōu pó yí' },
  { pattern: '南无', replacement: '拿摩', note: 'ná mó' },
  { pattern: '着相', replacement: '浊相', note: 'zhuó xiàng' },
  { pattern: '执著', replacement: '执浊', note: 'zhí zhuó' },
  { pattern: '执着', replacement: '执浊', note: 'zhí zhuó' },

  // ================= Daoist, Yijing & Neidan Readings =================
  { pattern: '周易参同契', replacement: '周易参同气', note: 'cān tóng qì' },
  { pattern: '参同契', replacement: '参同气', note: 'cān tóng qì' },
  { pattern: '强名曰道', replacement: '抢名曰道', note: 'qiǎng míng' },
  { pattern: '强为之容', replacement: '抢为之容', note: 'qiǎng wéi' },
  { pattern: '长养万物', replacement: '掌养万物', note: 'zhǎng yǎng' },
  { pattern: '长老', replacement: '掌老', note: 'zhǎng lǎo' },
  { pattern: '长生久视', replacement: '长生久视', note: 'cháng shēng' },
  { pattern: '神好清', replacement: '神浩清', note: 'hào qīng' },
  { pattern: '好清', replacement: '浩清', note: 'hào qīng' },
  { pattern: '好静', replacement: '浩静', note: 'hào jìng' },
  { pattern: '好争', replacement: '浩争', note: 'hào zhēng' },
  { pattern: '好学', replacement: '浩学', note: 'hào xué' },
  { pattern: '好道', replacement: '浩道', note: 'hào dào' },
  { pattern: '好恶', replacement: '浩悟', note: 'hào wù' },
  { pattern: '庖丁解牛', replacement: '袍丁解牛', note: 'páo dīng' },
  { pattern: '庖丁', replacement: '袍丁', note: 'páo dīng' },
  { pattern: '砉然', replacement: '呼然', note: 'xū rán' },
  { pattern: '騞然', replacement: '豁然', note: 'huō rán' },
  { pattern: '奏刀騞然', replacement: '奏刀豁然', note: 'huō rán' },
  { pattern: '技经肯綮', replacement: '技经肯庆', note: 'kěn qìng' },
  { pattern: '肯綮', replacement: '肯庆', note: 'kěn qìng' },
  { pattern: '大軱', replacement: '大孤', note: 'dà gū' },
  { pattern: '新发于硎', replacement: '新发于形', note: 'xíng' },
  { pattern: '蘧蘧然', replacement: '渠渠然', note: 'qú qú rán' },
  { pattern: '荅焉似丧其耦', replacement: '塌焉似丧其偶', note: 'tà yān' },
  { pattern: '嗌言若哇', replacement: '溢言若挖', note: 'yì yán ruò wā' },
  { pattern: '辟谷', replacement: '必谷', note: 'bì gǔ' },
  { pattern: '导引吐纳', replacement: '导引吐纳', note: 'dǎo yǐn' },
  { pattern: '大行不顾细谨', replacement: '大形不顾细谨', note: 'xíng' },
  { pattern: '大衍之数', replacement: '大演之数', note: 'dà yǎn' },
  { pattern: '否极泰来', replacement: '痞极泰来', note: 'pǐ jí tài lái' },
  { pattern: '否卦', replacement: '痞卦', note: 'pǐ guà' },
  { pattern: '天地否', replacement: '天地痞', note: 'tiān dì pǐ' },
  { pattern: '屯卦', replacement: '谆卦', note: 'zhūn guà' },
  { pattern: '水雷屯', replacement: '水雷谆', note: 'zhūn' },
  { pattern: '重卦', replacement: '虫卦', note: 'chóng guà' },

  // ================= Confucian & Four Books Readings =================
  { pattern: '不亦说乎', replacement: '不亦悦乎', note: 'bù yì yuè hū' },
  { pattern: '乐山乐水', replacement: '要山要水', note: 'yào shān yào shuǐ' },
  { pattern: '知者乐水', replacement: '智者要水', note: 'zhì zhě yào shuǐ' },
  { pattern: '仁者乐山', replacement: '仁者要山', note: 'rén zhě yào shān' },
  { pattern: '知者不惑', replacement: '智者不惑', note: 'zhì zhě' },
  { pattern: '吾日三省吾身', replacement: '吾日三醒吾身', note: 'sān xǐng' },
  { pattern: '内省不疚', replacement: '内醒不疚', note: 'nèi xǐng' },
  { pattern: '自省', replacement: '自醒', note: 'zì xǐng' },
  { pattern: '省身', replacement: '醒身', note: 'xǐng shēn' },
  { pattern: '省察克治', replacement: '醒察克治', note: 'xǐng chá' },
  { pattern: '如恶恶臭', replacement: '如务恶秀', note: 'wù è xiù' },
  { pattern: '如好好色', replacement: '如浩好色', note: 'hào hǎo sè' },
  { pattern: '此之谓自谦', replacement: '此之谓自切', note: 'zì qiè' },
  { pattern: '心广体胖', replacement: '心广体盘', note: 'tǐ pán' },
  { pattern: '曲肱而枕之', replacement: '曲公而枕之', note: 'qū gōng' },
  { pattern: '鲜能知味也', replacement: '显能知味也', note: 'xiǎn néng' },
  { pattern: '塞于天地之间', replacement: '色于天地之间', note: 'sè yú tiān dì' },
  { pattern: '曾益其所不能', replacement: '增益其所不能', note: 'zēng yì' },
  { pattern: '游说', replacement: '游睡', note: 'yóu shuì' },
  { pattern: '朝闻道', replacement: '招闻道', note: 'zhāo wén dào' },
  { pattern: '曾子', replacement: '增子', note: 'zēng zǐ' },
  { pattern: '论语', replacement: '轮语', note: 'lún yǔ' },

  // ================= Medical, Poetry & Classical Prose Readings =================
  { pattern: '恬惔虚无', replacement: '甜淡虚无', note: 'tián dàn' },
  { pattern: '恬惔', replacement: '甜淡', note: 'tián dàn' },
  { pattern: '痎疟', replacement: '皆虐', note: 'jiē nüè' },
  { pattern: '飧泄', replacement: '孙泄', note: 'sūn xiè' },
  { pattern: '痿厥', replacement: '委绝', note: 'wěi jué' },
  { pattern: '调神', replacement: '条神', note: 'tiáo shén' },
  { pattern: '调息', replacement: '条息', note: 'tiáo xī' },
  { pattern: '少私寡欲', replacement: '少私寡欲', note: 'shǎo sī' },
  { pattern: '归去来兮', replacement: '归去来西', note: 'xī' },
  { pattern: '眄庭柯以怡颜', replacement: '免庭柯以怡颜', note: 'miǎn' },
  { pattern: '冯虚御风', replacement: '凭虚御风', note: 'píng xū' },
  { pattern: '举酒属客', replacement: '举酒嘱客', note: 'zhǔ kè' },
  { pattern: '徘徊于斗牛之间', replacement: '徘徊于抖牛之间', note: 'dǒu niú' },
  { pattern: '一叶扁舟', replacement: '一叶篇舟', note: 'piān zhōu' },
  { pattern: '扁舟子', replacement: '篇舟子', note: 'piān zhōu' },
  { pattern: '相与枕藉乎舟中', replacement: '相与枕借乎舟中', note: 'zhěn jiè' },
  { pattern: '鹿柴', replacement: '鹿寨', note: 'lù zhài' },
  { pattern: '返景入深林', replacement: '返影入深林', note: 'fǎn yǐng' },
  { pattern: '辛夷坞', replacement: '辛夷物', note: 'xīn yí wù' },
  { pattern: '宿建德江', replacement: '素建德江', note: 'sù' },
  { pattern: '移舟泊烟渚', replacement: '移舟博烟主', note: 'bó yān zhǔ' },
  { pattern: '捣衣砧上拂还来', replacement: '捣衣真上拂还来', note: 'zhēn' },
  { pattern: '天台山', replacement: '天胎山', note: 'tiān tāi' },
  { pattern: '天台顶', replacement: '天胎顶', note: 'tiān tāi' },
  { pattern: '山行', replacement: '山行', note: 'shān xíng' },
  { pattern: '远上寒山石径斜', replacement: '远上寒山石径霞', note: 'xiá classical rhyme' },
  { pattern: '长相思', replacement: '常相思', note: 'cháng' },
];

const SORTED_RULES = [...CLASSICAL_POLYPHONE_TTS_RULES]
  .filter((r) => r.pattern.length > 0)
  .sort((a, b) => b.pattern.length - a.pattern.length);

export const CLASSICAL_POLYPHONE_RULE_COUNT = CLASSICAL_POLYPHONE_TTS_RULES.length;

/**
 * Strips `[pinyin]` ruby markers and rewrites classical polyphones into unambiguous
 * Mandarin homophones for OpenAI `tts-1` synthesis.
 */
export function calibrateClassicalTextForTts(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';
  let out = rawText.replace(/\[[^\]]+\]/g, '');
  for (const rule of SORTED_RULES) {
    if (out.includes(rule.pattern)) {
      out = out.split(rule.pattern).join(rule.replacement);
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}
