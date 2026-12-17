import type { Language } from '../i18n/translations';
import type { SacredSite, SacredTradition } from '../types';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export interface LocalizedSacredSiteCopy {
  displayName: string;
  cityLabel: string;
  address: string;
  founded: string;
  steward: string;
  description: string;
  pilgrimageFocus: string;
  etiquette: string;
}

const COUNTRY_EN: Record<string, string> = {
  中国: 'China',
  中国澳门: 'Macau, China',
  中国香港: 'Hong Kong, China',
  新加坡: 'Singapore',
  美国: 'United States',
  澳大利亚: 'Australia',
  印度: 'India',
  缅甸: 'Myanmar',
  泰国: 'Thailand',
  尼泊尔: 'Nepal',
  印度尼西亚: 'Indonesia',
  日本: 'Japan',
  韩国: 'South Korea',
  斯里兰卡: 'Sri Lanka',
  不丹: 'Bhutan',
  柬埔寨: 'Cambodia',
  老挝: 'Laos',
  越南: 'Vietnam',
  马来西亚: 'Malaysia',
  菲律宾: 'Philippines',
  蒙古: 'Mongolia',
  英国: 'United Kingdom',
  法国: 'France',
  巴西: 'Brazil',
  南非: 'South Africa',
};

const COUNTRY_ES: Record<string, string> = {
  中国: 'China',
  中国澳门: 'Macao, China',
  中国香港: 'Hong Kong, China',
  新加坡: 'Singapur',
  美国: 'Estados Unidos',
  澳大利亚: 'Australia',
  印度: 'India',
  缅甸: 'Myanmar',
  泰国: 'Tailandia',
  尼泊尔: 'Nepal',
  印度尼西亚: 'Indonesia',
  日本: 'Japón',
  韩国: 'Corea del Sur',
  斯里兰卡: 'Sri Lanka',
  不丹: 'Bután',
  柬埔寨: 'Camboya',
  老挝: 'Laos',
  越南: 'Vietnam',
  马来西亚: 'Malasia',
  菲律宾: 'Filipinas',
  蒙古: 'Mongolia',
  英国: 'Reino Unido',
  法国: 'Francia',
  巴西: 'Brasil',
  南非: 'Sudáfrica',
};

const PROVINCE_EN: Record<string, string> = {
  河南: 'Henan',
  浙江: 'Zhejiang',
  陕西: 'Shaanxi',
  山西: 'Shanxi',
  安徽: 'Anhui',
  四川: 'Sichuan',
  北京: 'Beijing',
  西藏: 'Tibet',
  上海: 'Shanghai',
  广东: 'Guangdong',
  江苏: 'Jiangsu',
  湖北: 'Hubei',
  江西: 'Jiangxi',
  山东: 'Shandong',
  湖南: 'Hunan',
  辽宁: 'Liaoning',
  云南: 'Yunnan',
  福建: 'Fujian',
  甘肃: 'Gansu',
  台湾: 'Taiwan',
};

const CITY_EN: Record<string, string> = {
  登封: 'Dengfeng', 洛阳: 'Luoyang', 杭州: 'Hangzhou', 宝鸡: 'Baoji', 舟山: 'Zhoushan',
  忻州: 'Xinzhou', 池州: 'Chizhou', 乐山: 'Leshan', 北京: 'Beijing', 拉萨: 'Lhasa',
  上海: 'Shanghai', 西安: "Xi'an", 台州: 'Taizhou', 韶关: 'Shaoguan', 苏州: 'Suzhou',
  南京: 'Nanjing', 成都: 'Chengdu', 十堰: 'Shiyan', 鹰潭: 'Yingtan', 镇江: 'Zhenjiang',
  泰安: "Tai'an", 衡阳: 'Hengyang', 渭南: 'Weinan', 运城: 'Yuncheng', 武汉: 'Wuhan',
  沈阳: 'Shenyang', 青岛: 'Qingdao', 惠州: 'Huizhou', 广州: 'Guangzhou', 周口: 'Zhoukou',
  黄山: 'Huangshan', 昆明: 'Kunming', 大理: 'Dali', 泉州: 'Quanzhou', 南昌: 'Nanchang',
  平凉: 'Pingliang', 鞍山: 'Anshan', 榆林: 'Yulin', 高雄: 'Kaohsiung', 南投: 'Nantou',
  新北: 'New Taipei', 台北: 'Taipei', 花莲: 'Hualien', 彰化: 'Changhua', 台南: 'Tainan',
  云林: 'Yunlin', 澳门: 'Macau', 香港: 'Hong Kong',
};

const TRADITION_EN: Record<SacredTradition, string> = {
  buddhist: 'Buddhist monastery',
  taoist: 'Taoist sanctuary',
  mixed: 'Syncretic sacred sanctuary',
};

const TRADITION_ES: Record<SacredTradition, string> = {
  buddhist: 'Monasterio budista',
  taoist: 'Santuario taoísta',
  mixed: 'Santuario tradicional',
};

interface CuratedEnSite {
  address?: string;
  founded?: string;
  steward?: string;
  description: string;
  focus: string;
  etiquette: string;
}

const FEATURED_EN: Record<string, CuratedEnSite> = {
  'shaolin-temple': {
    address: 'Mount Song Scenic Area, Dengfeng, Zhengzhou, Henan, China',
    founded: '495 CE (Northern Wei)',
    steward: 'Abbot Shi Yinle',
    description: 'Ancestral cradle of Chan Buddhism, celebrated for uniting seated Zen meditation with martial discipline amid Mount Song’s UNESCO heritage monuments.',
    focus: 'Honoring Chan Patriarchs, seated mindfulness, and the ancient Pagoda Forest.',
    etiquette: 'Keep quiet inside meditation halls, do not touch sacred statues, and follow local photo notices.',
  },
  'white-horse-temple': {
    address: '6 Luobai Road, Luolong District, Luoyang, Henan, China',
    founded: '68 CE (Eastern Han)',
    steward: 'White Horse Temple Heritage Office',
    description: 'Recognized as the first state-established Buddhist temple in China, featuring historic Chinese, Thai, Burmese, and Indian halls side by side.',
    focus: 'Exploring early Silk Road Buddhism, Qiyun Pagoda, and quiet hall contemplation.',
    etiquette: 'Follow designated courtyard pathways and observe respectful customs inside each international shrine.',
  },
  'lingyin-temple': {
    address: '1 Fayun Lane, West Lake Scenic Area, Hangzhou, Zhejiang, China',
    founded: '326 CE (Eastern Jin)',
    steward: 'Abbot Shi Guangquan',
    description: 'Iconic Chan monastery nestled against Feilai Peak beside West Lake, renowned for ancient grotto carvings and serene cedar courtyards.',
    focus: 'Walking meditation beneath Feilai Peak cliffs and quiet reflection in the Medicine Buddha Hall.',
    etiquette: 'Park and temple tickets are separate; keep voices low along incense courtyards.',
  },
  'famen-temple': {
    address: 'Famen Town, Fufeng County, Baoji, Shaanxi, China',
    founded: 'Eastern Han to Tang Dynasty',
    steward: 'Famen Temple Cultural Sanctuary',
    description: 'Celebrated across East Asia for its Tang-era underground palace treasury and revered finger-bone relic tradition.',
    focus: 'Quiet contemplation of Tang cultural relics and mindful walking.',
    etiquette: 'Dress respectfully and observe museum rules regarding flash photography and bags.',
  },
  'puji-temple-putuo': {
    address: 'Putuoshan Island, Putuo District, Zhoushan, Zhejiang, China',
    founded: '1080 CE (Northern Song)',
    steward: 'Mount Putuo Sanctuary Council',
    description: 'The principal monastic complex on sacred Mount Putuo facing the sea lotus pond, revered in the Guanyin mindfulness tradition.',
    focus: 'Ocean-breeze walking contemplation, morning bell mindfulness, and lotus-pond stillness.',
    etiquette: 'Remove hats inside main halls and preserve island tranquility.',
  },
  'wudang-purple-cloud': {
    address: 'Mount Wudang, Danjiangkou, Shiyan, Hubei, China',
    founded: 'Ming Dynasty (Yongle era)',
    steward: 'Wudang Taoist Association',
    description: 'UNESCO-listed imperial Taoist complex terraced along Mount Wudang’s mist-cloaked peaks, central to inner breathwork and Taiji heritage.',
    focus: 'Standing stillness, slow Taoist breathing, and mountain courtyard harmony.',
    etiquette: 'Step cleanly over wooden thresholds rather than on them and speak softly.',
  },
  'qingcheng-jianfu': {
    address: 'Mount Qingcheng Entrance, Dujiangyan, Chengdu, Sichuan, China',
    founded: 'Tang Dynasty',
    steward: 'Mount Qingcheng Taoist Sanctuary',
    description: 'Shaded by ancient cypresses at the foot of peaceful Mount Qingcheng, celebrating Taoist longevity practices and quiet simplicity.',
    focus: 'Slow breath cultivation beneath evergreen canopy and mindful fasting stillness.',
    etiquette: 'Preserve forest silence and follow trail safety guidance.',
  },
  'jokhang-temple': {
    address: 'Barkhor Square, Chengguan District, Lhasa, Tibet, China',
    founded: '7th Century (Tubo era)',
    steward: 'Jokhang Monastery Management Committee',
    description: 'Spiritual heart of Lhasa surrounded by the Barkhor pilgrimage circuit, radiating centuries of devotion and golden rooftop light.',
    focus: 'Mindful circumambulation and contemplative stillness.',
    etiquette: 'Walk clockwise along pilgrimage circuits and respect photography restrictions inside chapels.',
  },
  'senso-ji': {
    address: '2-3-1 Asakusa, Taito City, Tokyo, Japan',
    founded: '645 CE',
    steward: 'Senso-ji Temple Stewardship',
    description: 'Tokyo’s oldest Buddhist temple, offering tranquil early-morning courtyard calm beneath iconic lantern gates.',
    focus: 'Dawn incense reflection and mindful urban sanctuary practice.',
    etiquette: 'Avoid blocking walkways when bowing or drawing omikuji.',
  },
  'todai-ji': {
    address: '406-1 Zoshicho, Nara, Japan',
    founded: '752 CE (Nara era)',
    steward: 'Todai-ji Temple Stewardship',
    description: 'Monumental timber Daibutsuden Hall housing the Great Buddha of Nara amid peaceful deer park grounds.',
    focus: 'Spacious breath awareness inside timeless wooden architecture.',
    etiquette: 'Maintain quiet reverence inside the Great Buddha Hall.',
  },
  'wat-pho': {
    address: '2 Sanam Chai Road, Phra Nakhon, Bangkok, Thailand',
    founded: 'Ayutthaya era (restored 1788)',
    steward: 'Wat Phra Chetuphon Royal Monastery',
    description: 'Historic royal monastery beside the Chao Phraya River, celebrated for contemplative cloisters and traditional wellness heritage.',
    focus: 'Mindful walking amidst serene chedis and traditional Thai healing calm.',
    etiquette: 'Cover shoulders and knees before entering ordination halls and remove footwear.',
  },
  'mahabodhi-temple': {
    address: 'Bodh Gaya, Gaya District, Bihar, India',
    founded: '3rd Century BCE (Emperor Ashoka)',
    steward: 'Bodh Gaya Temple Management Committee',
    description: 'UNESCO World Heritage sanctuary marking the historic Bodhi Tree site of awakening and quiet seated contemplation.',
    focus: 'Silent breath meditation beneath the sacred Bodhi canopy.',
    etiquette: 'Leave phones/shoes outside designated inner zones and observe complete silence.',
  },
};

const hasOwn = <T>(obj: Record<string, T>, key: string): boolean =>
  typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);

function asciiOrFallback(str?: string): string {
  if (!str) return '';
  return /[\u4e00-\u9fff]/.test(str) ? '' : str;
}

const SACRED_SITE_HANT_PHRASES: Array<[string, string]> = [
  ['天后', '__TIANHOU__'],
  ['西林后路', '__XILINHOULU__'],
  ['万历', '萬曆'],
  ['延历', '延曆'],
  ['沈阳', '瀋陽'],
  ['联系', '聯繫'],
  ['干扰', '干擾'],
  ['丰富', '豐富'],
];

const SACRED_SITE_HANT_CHAR_MAP: Record<string, string> = {
  '万': '萬', '与': '與', '业': '業', '丛': '叢', '东': '東', '丝': '絲', '严': '嚴', '临': '臨',
  '丽': '麗', '举': '舉', '义': '義', '乌': '烏', '乐': '樂', '习': '習', '乡': '鄉', '于': '於',
  '云': '雲', '亚': '亞', '产': '產', '亲': '親', '从': '從', '仓': '倉', '仪': '儀', '众': '眾',
  '优': '優', '会': '會', '传': '傳', '伦': '倫', '体': '體', '侣': '侶', '兰': '蘭', '关': '關',
  '兴': '興', '养': '養', '冈': '岡', '写': '寫', '农': '農', '冲': '沖', '净': '淨', '准': '準',
  '凉': '涼', '凑': '湊', '凤': '鳳', '则': '則', '刚': '剛', '创': '創', '别': '別', '刹': '剎',
  '办': '辦', '务': '務', '动': '動', '势': '勢', '区': '區', '医': '醫', '华': '華', '协': '協',
  '单': '單', '卢': '盧', '卧': '臥', '卫': '衛', '历': '歷', '厢': '廂', '县': '縣', '参': '參',
  '双': '雙', '发': '發', '变': '變', '叙': '敘', '叠': '疊', '号': '號', '吴': '吳', '后': '後',
  '员': '員', '响': '響', '哗': '嘩', '园': '園', '围': '圍', '国': '國', '图': '圖', '圆': '圓',
  '圣': '聖', '场': '場', '块': '塊', '坛': '壇', '坝': '壩', '墙': '牆', '处': '處', '备': '備',
  '复': '復', '头': '頭', '奖': '獎', '妈': '媽', '宁': '寧', '宝': '寶', '实': '實', '审': '審',
  '宫': '宮', '宾': '賓', '对': '對', '寻': '尋', '导': '導', '寿': '壽', '尔': '爾', '尽': '盡',
  '层': '層', '属': '屬', '岁': '歲', '岗': '崗', '岛': '島', '岭': '嶺', '崂': '嶗', '巅': '巔',
  '师': '師', '带': '帶', '并': '並', '广': '廣', '庄': '莊', '庆': '慶', '应': '應', '庙': '廟',
  '开': '開', '张': '張', '弥': '彌', '强': '強', '当': '當', '录': '錄', '征': '徵', '径': '徑',
  '忆': '憶', '怀': '懷', '态': '態', '总': '總', '惊': '驚', '愿': '願', '户': '戶', '扩': '擴',
  '扬': '揚', '扰': '擾', '护': '護', '报': '報', '挂': '掛', '挡': '擋', '挤': '擠', '摄': '攝',
  '数': '數', '斋': '齋', '无': '無', '旧': '舊', '时': '時', '显': '顯', '晒': '曬', '来': '來',
  '极': '極', '枫': '楓', '构': '構', '栏': '欄', '树': '樹', '栖': '棲', '检': '檢', '楼': '樓',
  '槟': '檳', '欧': '歐', '殡': '殯', '气': '氣', '汇': '匯', '汉': '漢', '沧': '滄', '浅': '淺',
  '测': '測', '济': '濟', '浓': '濃', '涂': '塗', '温': '溫', '游': '遊', '湾': '灣', '湿': '濕',
  '满': '滿', '滩': '灘', '灯': '燈', '灵': '靈', '炉': '爐', '点': '點', '炼': '煉', '烂': '爛',
  '烧': '燒', '热': '熱', '状': '狀', '狭': '狹', '献': '獻', '玛': '瑪', '环': '環', '现': '現',
  '电': '電', '画': '畫', '畅': '暢', '疗': '療', '监': '監', '盖': '蓋', '盘': '盤', '着': '著',
  '礼': '禮', '禅': '禪', '离': '離', '积': '積', '称': '稱', '稳': '穩', '筑': '築', '签': '簽',
  '粤': '粵', '紧': '緊', '红': '紅', '约': '約', '级': '級', '纪': '紀', '纯': '純', '纳': '納',
  '纵': '縱', '纸': '紙', '纽': '紐', '线': '線', '练': '練', '组': '組', '细': '細', '织': '織',
  '终': '終', '经': '經', '结': '結', '绕': '繞', '绘': '繪', '络': '絡', '统': '統', '继': '繼',
  '绪': '緒', '续': '續', '维': '維', '缅': '緬', '缆': '纜', '缘': '緣', '网': '網', '罗': '羅',
  '联': '聯', '肃': '肅', '胜': '勝', '脉': '脈', '脚': '腳', '脱': '脫', '艺': '藝', '节': '節',
  '苏': '蘇', '范': '範', '药': '藥', '莲': '蓮', '获': '獲', '萨': '薩', '蓝': '藍', '虚': '虛',
  '补': '補', '装': '裝', '见': '見', '观': '觀', '规': '規', '视': '視', '览': '覽', '觉': '覺',
  '触': '觸', '订': '訂', '认': '認', '让': '讓', '训': '訓', '议': '議', '记': '記', '讲': '講',
  '许': '許', '论': '論', '设': '設', '访': '訪', '证': '證', '诃': '訶', '诏': '詔', '译': '譯',
  '诗': '詩', '诞': '誕', '语': '語', '说': '說', '诵': '誦', '请': '請', '读': '讀', '课': '課',
  '调': '調', '谈': '談', '谨': '謹', '贞': '貞', '贡': '貢', '财': '財', '贤': '賢', '质': '質',
  '贴': '貼', '贵': '貴', '资': '資', '赏': '賞', '赛': '賽', '赣': '贛', '跃': '躍', '践': '踐',
  '车': '車', '轨': '軌', '轮': '輪', '轴': '軸', '载': '載', '较': '較', '辆': '輛', '边': '邊',
  '辽': '遼', '达': '達', '迁': '遷', '过': '過', '迈': '邁', '运': '運', '进': '進', '远': '遠',
  '连': '連', '适': '適', '选': '選', '遗': '遺', '邻': '鄰', '郑': '鄭', '释': '釋', '銮': '鑾',
  '针': '針', '钟': '鐘', '铁': '鐵', '铜': '銅', '银': '銀', '铸': '鑄', '错': '錯', '锡': '錫',
  '镇': '鎮', '镰': '鐮', '长': '長', '门': '門', '闭': '閉', '问': '問', '间': '間', '闻': '聞',
  '闽': '閩', '阁': '閣', '阅': '閱', '阔': '闊', '队': '隊', '阳': '陽', '阴': '陰', '阶': '階',
  '际': '際', '陈': '陳', '陕': '陝', '随': '隨', '隐': '隱', '难': '難', '雾': '霧', '静': '靜',
  '韩': '韓', '顶': '頂', '顺': '順', '顿': '頓', '预': '預', '题': '題', '额': '額', '风': '風',
  '飞': '飛', '饰': '飾', '饶': '饒', '馆': '館', '马': '馬', '验': '驗', '鱼': '魚', '鲁': '魯',
  '鲤': '鯉', '鸟': '鳥', '鸡': '雞', '鸣': '鳴', '鹤': '鶴', '鹫': '鷲', '鹰': '鷹', '齐': '齊',
  '龄': '齡', '龙': '龍', '龛': '龕',
};

/**
 * Converts SacredSite Simplified Chinese metadata and detail copy to Traditional Chinese
 * while preserving 天后, 西林后路, 台, 松, 斗, 里, 故里, 精舍, 舍利, and 干擾.
 */
export function toZhHantSacredSiteText(input: string): string {
  if (!input) return input;
  let text = input;
  for (const [src, dst] of SACRED_SITE_HANT_PHRASES) {
    if (text.includes(src)) {
      text = text.split(src).join(dst);
    }
  }
  let out = '';
  for (const ch of text) {
    out += SACRED_SITE_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out
    .split('__TIANHOU__').join('天后')
    .split('__XILINHOULU__').join('西林后路');
}

export type SacredSiteExtendedLocale =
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

export interface SacredSiteLocalePack {
  internationalFallback: string;
  traditions: Record<SacredTradition, string>;
  traditionFallback: string;
  foundedEst: (year: string) => string;
  foundedAncestral: string;
  foundedHistoric: string;
  stewardDefault: string;
  description: (tradLabel: string, locationJoin: string) => string;
  focusAncestral: string;
  focusDefault: string;
  etiquette: string;
}

export const SACRED_SITE_I18N: Record<SacredSiteExtendedLocale, SacredSiteLocalePack> = {
  ja: {
    internationalFallback: '世界各地の聖地',
    traditions: {
      buddhist: '仏教の寺院',
      taoist: '道教の道観',
      mixed: '伝統の聖域',
    },
    traditionFallback: '伝統の聖域',
    foundedEst: (year) => `${year}年ごろ創建`,
    foundedAncestral: '由緒ある古刹の祖庭',
    foundedHistoric: '歴史ある静修の聖地',
    stewardDefault: '寺院管理事務局',
    description: (tradLabel, locationJoin) =>
      `${locationJoin}に佇む歴史的な${tradLabel}。NoonFastの世界巡礼マップにて、静かな呼吸・文化への内省・穏やかな日々の節制を育む聖地として紹介されています。`,
    focusAncestral: '先師への静かな回向、坐禅の内観、穏やかな歩行瞑想。',
    focusDefault: '静かな境内の散策、整った呼吸、雑念を手放した静修。',
    etiquette: '境内では静かに過ごし、服装やマナーに配慮して写真撮影の案内を守りましょう。',
  },
  ko: {
    internationalFallback: '세계 성지',
    traditions: {
      buddhist: '불교 사찰',
      taoist: '도교 도관',
      mixed: '전통 성지',
    },
    traditionFallback: '전통 성지',
    foundedEst: (year) => `${year}년경 창건`,
    foundedAncestral: '유서 깊은 고찰 조실 도량',
    foundedHistoric: '역사적인 전통 수행 성지',
    stewardDefault: '사찰 보존 관리회',
    description: (tradLabel, locationJoin) =>
      `${locationJoin}에 자리한 역사 깊은 ${tradLabel}로, NoonFast 세계 성지 순례 지도에서 고요한 호흡과 성찰, 절제 있는 일상을 기르는 도량으로 소개됩니다.`,
    focusAncestral: '선대의 지혜를 기리는 고요한 좌선과 걷기 명상.',
    focusDefault: '고요한 도량 묵상, 고른 호흡, 번잡함 없는 마음챙김.',
    etiquette: '성스러운 공간에서는 정숙을 지키고 현지 복장과 촬영 안내를 존중해 주세요.',
  },
  fr: {
    internationalFallback: 'Sanctuaire international',
    traditions: {
      buddhist: 'Monastère bouddhiste',
      taoist: 'Sanctuaire taoïste',
      mixed: 'Sanctuaire sacré syncrétique',
    },
    traditionFallback: 'Sanctuaire sacré',
    foundedEst: (year) => `Fondé v. ${year}`,
    foundedAncestral: 'Site ancestral historique',
    foundedHistoric: 'Sanctuaire historique',
    stewardDefault: 'Administration du sanctuaire',
    description: (tradLabel, locationJoin) =>
      `${tradLabel} historique situé à ${locationJoin}, mis en avant dans le parcours mondial NoonFast pour cultiver respiration calme, réflexion culturelle et sobriété sereine.`,
    focusAncestral: 'Recueillement de lignée ancestrale, assise silencieuse et marche méditative.',
    focusDefault: 'Contemplation paisible dans la cour, souffle régulier et pleine conscience sans distraction.',
    etiquette: 'Parlez doucement, respectez les espaces sacrés ainsi que la tenue requise et suivez les règles photo.',
  },
  de: {
    internationalFallback: 'Internationales Heiligtum',
    traditions: {
      buddhist: 'Buddhistisches Kloster',
      taoist: 'Daoistisches Heiligtum',
      mixed: 'Synkretisches Heiligtum',
    },
    traditionFallback: 'Heilige Stätte',
    foundedEst: (year) => `Gegründet ca. ${year}`,
    foundedAncestral: 'Historische Ahnenstätte',
    foundedHistoric: 'Historisches Heiligtum',
    stewardDefault: 'Verwaltung des Heiligtums',
    description: (tradLabel, locationJoin) =>
      `Geschichtsträchtiges ${tradLabel} in ${locationJoin}, vorgestellt auf der NoonFast-Weltpilgerkarte für ruhiges Atmen, kulturelle Besinnung und achtsame Mäßigung.`,
    focusAncestral: 'Besinnung auf die Traditionslinie, stilles Sitzen und achtsame Gehmeditation.',
    focusDefault: 'Stille Einkehr im Innenhof, gleichmäßiger Atem und ablenkungsfreie Achtsamkeit.',
    etiquette: 'Sprich leise, achte die heiligen Räume sowie Kleidervorgaben und halte Fotoregeln vor Ort ein.',
  },
  pt: {
    internationalFallback: 'Santuário internacional',
    traditions: {
      buddhist: 'Mosteiro budista',
      taoist: 'Santuário taoista',
      mixed: 'Santuário sagrado sincrético',
    },
    traditionFallback: 'Santuário sagrado',
    foundedEst: (year) => `Fundado em ${year}`,
    foundedAncestral: 'Sítio ancestral histórico',
    foundedHistoric: 'Santuário histórico',
    stewardDefault: 'Administração do santuário',
    description: (tradLabel, locationJoin) =>
      `${tradLabel} histórico localizado em ${locationJoin}, destacado na trilha mundial NoonFast para respiração tranquila, reflexão cultural e moderação consciente.`,
    focusAncestral: 'Contemplação da linhagem ancestral, meditação sentada silenciosa e caminhada atenta.',
    focusDefault: 'Reflexão serena no pátio, respiração estável e atenção plena sem distrações.',
    etiquette: 'Fale baixo, respeite os espaços sagrados e a vestimenta adequada, seguindo as normas locais de fotos.',
  },
  it: {
    internationalFallback: 'Santuario internazionale',
    traditions: {
      buddhist: 'Monastero buddhistico',
      taoist: 'Santuario taoista',
      mixed: 'Santuario sacro sincretico',
    },
    traditionFallback: 'Santuario sacro',
    foundedEst: (year) => `Fondato nel ${year}`,
    foundedAncestral: 'Sito ancestrale storico',
    foundedHistoric: 'Santuario storico',
    stewardDefault: 'Custodia del santuario',
    description: (tradLabel, locationJoin) =>
      `Storico ${tradLabel} situato a ${locationJoin}, presente nel percorso mondiale NoonFast per respirazione calma, riflessione culturale e sobrietà consapevole.`,
    focusAncestral: 'Riflessione sul lignaggio antico, meditazione seduta in silenzio e camminata consapevole.',
    focusDefault: 'Quietudine nel cortile, respiro regolare e presenza mentale priva di distrazioni.',
    etiquette: 'Parla a bassa voce, rispetta gli ambienti sacri, il decoro nel vestire e le regole sulle fotografie.',
  },
  ru: {
    internationalFallback: 'Международная святыня',
    traditions: {
      buddhist: 'Буддийский монастырь',
      taoist: 'Даосская обитель',
      mixed: 'Традиционная святыня',
    },
    traditionFallback: 'Священная обитель',
    foundedEst: (year) => `Основан ок. ${year}`,
    foundedAncestral: 'Древний родовой храм',
    foundedHistoric: 'Историческая обитель',
    stewardDefault: 'Попечительский совет обители',
    description: (tradLabel, locationJoin) =>
      `Исторический комплекс (${tradLabel}) в регионе ${locationJoin}, представленный на карте паломничества NoonFast для спокойного дыхания, культурного созерцания и умеренности.`,
    focusAncestral: 'Почтение древней традиции, тихое сидение и осознанная неспешная ходьба.',
    focusDefault: 'Тихое созерцание во дворе, ровное дыхание и осознанность без суеты.',
    etiquette: 'Говорите тихо, соблюдайте уважение к святыням, дресс-коду и правилам фотосъёмки.',
  },
  ar: {
    internationalFallback: 'مزار عالمي',
    traditions: {
      buddhist: 'دير بوذي',
      taoist: 'معبد طاوي',
      mixed: 'مزار روحي تقليدي',
    },
    traditionFallback: 'مزار مقدس',
    foundedEst: (year) => `تأسس عام ${year}`,
    foundedAncestral: 'موقع أثري عريق',
    foundedHistoric: 'معلم تاريخي عريق',
    stewardDefault: 'إدارة رعاية المزار',
    description: (tradLabel, locationJoin) =>
      `${tradLabel} تاريخي يقع في ${locationJoin}، مدرج ضمن مسار NoonFast العالمي للتأمل الهادئ، والتفكّر الثقافي، وضبط النفس الواعي.`,
    focusAncestral: 'التأمل في الإرث العريق، والجلوس الصامت، والمشي الواعي بسكينة.',
    focusDefault: 'تأمل هادئ في الساحات، وتنفّس منتظم، وحضور ذهني بعيد عن التشتت.',
    etiquette: 'تحدث بهدوء، واحترم قدسية المكان وضوابط اللباس، والتزم بإرشادات التصوير المحلية.',
  },
  hi: {
    internationalFallback: 'अंतरराष्ट्रीय पावन स्थल',
    traditions: {
      buddhist: 'बौद्ध विहार',
      taoist: 'ताओ तीर्थस्थल',
      mixed: 'प्राचीन पावन तीर्थ',
    },
    traditionFallback: 'पावन स्थल',
    foundedEst: (year) => `स्थापना लगभग ${year}`,
    foundedAncestral: 'प्राचीन ऐतिहासिक मूल पीठ',
    foundedHistoric: 'ऐतिहासिक पावन स्थल',
    stewardDefault: 'तीर्थ प्रबंधन न्यास',
    description: (tradLabel, locationJoin) =>
      `${locationJoin} में स्थित ऐतिहासिक ${tradLabel}, जिसे NoonFast विश्व तीर्थ यात्रा मानचित्र में शांत श्वास, सांस्कृतिक चिंतन और सचेत संयम के लिए संकलित किया गया है।`,
    focusAncestral: 'प्राचीन परंपरा का स्मरण, मौन ध्यान आसन और सजग चक्रमण साधना।',
    focusDefault: 'प्रांगण में शांत मनन, स्थिर श्वास और भटकाव-रहित सजगता।',
    etiquette: 'मंदिर परिसर में धीमी वाणी रखें, मर्यादित वस्त्र पहनें और फ़ोटोग्राफ़ी नियमों का पालन करें।',
  },
  th: {
    internationalFallback: 'ศาสนสถานนานาชาติ',
    traditions: {
      buddhist: 'วัดพุทธศาสนา',
      taoist: 'อารามเต๋า',
      mixed: 'ศาสนสถานโบราณ',
    },
    traditionFallback: 'ศาสนสถานศักดิ์สิทธิ์',
    foundedEst: (year) => `สร้างราว ค.ศ. ${year}`,
    foundedAncestral: 'อารามต้นสายประวัติศาสตร์',
    foundedHistoric: 'ศาสนสถานสำคัญทางประวัติศาสตร์',
    stewardDefault: 'คณะผู้ดูแลอาราม',
    description: (tradLabel, locationJoin) =>
      `${tradLabel}เก่าแก่ใน${locationJoin} บนเส้นทางจาริกธรรมโลกของ NoonFast เพื่อฝึกหายใจอย่างสงบ ใคร่ครวญวัฒนธรรม และสำรวมตนอย่างมีสติ`,
    focusAncestral: 'น้อมระลึกสายธรรมดั้งเดิม นั่งสมาธิอย่างสงบ และเดินจงกรมอย่างมีสติ',
    focusDefault: 'ทบทวนจิตใจในลานอารามอันสงบ หายใจสม่ำเสมอ และมีสติปราศจากสิ่งรบกวน',
    etiquette: 'สำรวมวาจา แต่งกายสุภาพ เคารพสถานที่ศักดิ์สิทธิ์ และปฏิบัติตามกติกาการถ่ายภาพ',
  },
  vi: {
    internationalFallback: 'Thánh địa quốc tế',
    traditions: {
      buddhist: 'Tổ đình Phật giáo',
      taoist: 'Đạo quán cổ',
      mixed: 'Thánh tích giao hòa',
    },
    traditionFallback: 'Thánh tích linh thiêng',
    foundedEst: (year) => `Khởi lập khoảng ${year}`,
    foundedAncestral: 'Cổ tự tổ đình lịch sử',
    foundedHistoric: 'Thánh tích lịch sử',
    stewardDefault: 'Ban quản lý di tích tự viện',
    description: (tradLabel, locationJoin) =>
      `${tradLabel} cổ kính tọa lạc tại ${locationJoin}, được giới thiệu trên bản đồ hành hương thế giới NoonFast để nuôi dưỡng hơi thở an tĩnh, chiêm nghiệm văn hóa và tiết chế chánh niệm.`,
    focusAncestral: 'Chiêm nghiệm truyền thừa cổ xưa, tọa thiền tĩnh lặng và thiền hành chánh niệm.',
    focusDefault: 'Tĩnh tâm nơi sân chùa thanh vắng, thở đều nhẹ nhàng và an trú không xao nhãng.',
    etiquette: 'Giữ giọng nhẹ nhàng, tôn trọng không gian tôn nghiêm, trang phục lịch sự và tuân thủ quy định chụp ảnh.',
  },
  id: {
    internationalFallback: 'Situs Suci Internasional',
    traditions: {
      buddhist: 'Wihara Buddhis',
      taoist: 'Kelenteng / Petapaan Taois',
      mixed: 'Situs Suci Sinkretik',
    },
    traditionFallback: 'Situs Suci Tradisional',
    foundedEst: (year) => `Didirikan sekitar ${year}`,
    foundedAncestral: 'Situs Leluhur Bersejarah',
    foundedHistoric: 'Suaka Bersejarah',
    stewardDefault: 'Pengurus Pelestarian Situs',
    description: (tradLabel, locationJoin) =>
      `${tradLabel} bersejarah yang terletak di ${locationJoin}, ditampilkan dalam jalur ziarah dunia NoonFast untuk olah napas tenang, refleksi budaya, dan pengendalian diri berkesadaran.`,
    focusAncestral: 'Menghormati garis silsilah leluhur, duduk hening, dan meditasi jalan penuh kesadaran.',
    focusDefault: 'Refleksi tenang di pelataran, napas teratur, dan kesadaran tanpa gangguan.',
    etiquette: 'Berbicaralah pelan, hormati ruang suci beserta etika busana setempat, dan patuhi aturan fotografi.',
  },
};

/**
 * Maps every SacredSite into fully localized UI copy across all 16 locales.
 */
export function getLocalizedSacredSite(site: SacredSite, language: Language | string): LocalizedSacredSiteCopy {
  const isHant = isTraditionalChineseLanguage(language);
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = isSpanishLanguage(language);

  if (isZh) {
    const zh = (val: string) => (isHant ? toZhHantSacredSiteText(val) : val);
    return {
      displayName: zh(site.name),
      cityLabel: zh(site.city),
      address: zh(site.address),
      founded: site.founded ? zh(site.founded) : isHant ? '待補充' : '待补充',
      steward: site.abbot || site.steward ? zh(site.abbot || site.steward || '') : isHant ? '以寺觀公告為準' : '以寺观公告为准',
      description: zh(site.description),
      pilgrimageFocus: zh(site.pilgrimageFocus),
      etiquette: zh(site.etiquette),
    };
  }

  const rawLang = typeof language === 'string' ? language.trim() : '';
  const baseLang = rawLang.toLowerCase().replace(/_/g, '-').split('-')[0];
  const extKey = baseLang === 'in' ? 'id' : baseLang;
  const extPack = !isEs && hasOwn(SACRED_SITE_I18N, extKey)
    ? SACRED_SITE_I18N[extKey as SacredSiteExtendedLocale]
    : undefined;

  const displayName = site.localName || site.name;
  const countryMap = isEs ? COUNTRY_ES : COUNTRY_EN;
  const countryLabel =
    (hasOwn(countryMap, site.country) ? countryMap[site.country] : undefined) ||
    asciiOrFallback(site.country) ||
    (extPack ? extPack.internationalFallback : 'International');
  const provinceEn =
    site.province
      ? (hasOwn(PROVINCE_EN, site.province) ? PROVINCE_EN[site.province] : undefined) ||
        asciiOrFallback(site.province)
      : '';
  const cityLabel =
    (hasOwn(CITY_EN, site.city) ? CITY_EN[site.city] : undefined) ||
    asciiOrFallback(site.city) ||
    countryLabel;
  const locationParts: string[] = [];
  for (const part of [cityLabel, provinceEn, countryLabel]) {
    if (part && !locationParts.includes(part)) {
      locationParts.push(part);
    }
  }
  const locationJoin = locationParts.join(', ');
  const curated = hasOwn(FEATURED_EN, site.id) ? FEATURED_EN[site.id] : undefined;

  if (isEs) {
    const tradLabel = hasOwn(TRADITION_ES, site.tradition) ? TRADITION_ES[site.tradition] : 'Santuario tradicional';
    return {
      displayName,
      cityLabel,
      address: asciiOrFallback(site.address) || curated?.address || locationJoin,
      founded: asciiOrFallback(site.founded) || (site.importance === 'ancestral' ? 'Sitio ancestral histórico' : 'Patrimonio histórico'),
      steward: asciiOrFallback(site.abbot) || asciiOrFallback(site.steward) || 'Administración oficial del santuario',
      description:
        `${tradLabel} ubicado en ${locationJoin}, destacado dentro del recorrido cultural mundial de NoonFast para cultivar serenidad, respiración consciente y disciplina diaria.`,
      pilgrimageFocus:
        site.importance === 'ancestral'
          ? 'Contemplación en silencio, caminata consciente y estudio del legado espiritual.'
          : 'Silencio interior, respiración tranquila y práctica diaria sin distracciones.',
      etiquette:
        'Mantén el silencio en las salas, viste con respeto y sigue las indicaciones locales del santuario.',
    };
  }

  const yearMatch = site.founded?.match(/\d{3,4}(?:\s*BCE|\s*CE)?/i)?.[0];

  if (extPack) {
    const tradLabel = hasOwn(extPack.traditions, site.tradition)
      ? extPack.traditions[site.tradition]
      : extPack.traditionFallback;
    return {
      displayName,
      cityLabel,
      address: curated?.address || asciiOrFallback(site.address) || locationJoin,
      founded: yearMatch
        ? extPack.foundedEst(yearMatch)
        : site.importance === 'ancestral'
        ? extPack.foundedAncestral
        : extPack.foundedHistoric,
      steward:
        asciiOrFallback(site.abbot) ||
        asciiOrFallback(site.steward) ||
        extPack.stewardDefault,
      description: extPack.description(tradLabel, locationJoin),
      pilgrimageFocus:
        site.importance === 'ancestral' ? extPack.focusAncestral : extPack.focusDefault,
      etiquette: extPack.etiquette,
    };
  }

  const tradLabel = hasOwn(TRADITION_EN, site.tradition) ? TRADITION_EN[site.tradition] : 'Sacred sanctuary';
  return {
    displayName,
    cityLabel,
    address: curated?.address || asciiOrFallback(site.address) || locationJoin,
    founded:
      curated?.founded ||
      asciiOrFallback(site.founded) ||
      (yearMatch ? `Est. ${yearMatch}` : site.importance === 'ancestral' ? 'Historic Ancestral Site' : 'Historic Sanctuary'),
    steward:
      curated?.steward ||
      asciiOrFallback(site.abbot) ||
      asciiOrFallback(site.steward) ||
      'Sanctuary Stewardship',
    description:
      curated?.description ||
      `Historic ${tradLabel} located in ${locationJoin}, featured on the NoonFast World Pilgrimage trail for quiet breathwork, cultural reflection, and mindful restraint.`,
    pilgrimageFocus:
      curated?.focus ||
      (site.importance === 'ancestral'
        ? 'Ancestral lineage reflection, silent sitting, and mindful walking contemplation.'
        : 'Quiet courtyard reflection, steady breathing, and distraction-free mindfulness.'),
    etiquette:
      curated?.etiquette ||
      'Speak softly, respect sacred spaces and local attire guidelines, and observe site photography rules.',
  };
}
