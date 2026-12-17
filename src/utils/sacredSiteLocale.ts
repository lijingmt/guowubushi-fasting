import type { Language } from '../i18n/translations';
import type { SacredSite, SacredTradition } from '../types';
import { isChineseLanguage } from './date';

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

/**
 * Maps every SacredSite into fully localized UI copy so non-Chinese users see zero raw CJK leakage.
 */
export function getLocalizedSacredSite(site: SacredSite, language: Language): LocalizedSacredSiteCopy {
  const rawLang = typeof language === 'string' ? language.trim() : '';
  const isHant = rawLang === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(rawLang);
  const isZh = isChineseLanguage(language);
  const isEs = rawLang === 'es' || /^es[-_]/i.test(rawLang);

  if (isZh) {
    return {
      displayName: site.name,
      cityLabel: site.city,
      address: site.address,
      founded: site.founded || (isHant ? '待補充' : '待补充'),
      steward: site.abbot || site.steward || (isHant ? '以寺觀公告為準' : '以寺观公告为准'),
      description: site.description,
      pilgrimageFocus: site.pilgrimageFocus,
      etiquette: site.etiquette,
    };
  }

  const displayName = site.localName || site.name;
  const countryMap = isEs ? COUNTRY_ES : COUNTRY_EN;
  const countryLabel =
    (hasOwn(countryMap, site.country) ? countryMap[site.country] : undefined) ||
    asciiOrFallback(site.country) ||
    'International';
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

  const tradLabel = hasOwn(TRADITION_EN, site.tradition) ? TRADITION_EN[site.tradition] : 'Sacred sanctuary';
  const yearMatch = site.founded?.match(/\d{3,4}(?:\s*BCE|\s*CE)?/i)?.[0];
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
