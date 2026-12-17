import type { ScriptureTrackId } from '../utils/meditationScriptures';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from '../utils/date';

export type AudioGuideCategory = 'classic_guide' | 'bedtime_zen';

export interface ScriptureAudioGuide {
  id: string;
  category: AudioGuideCategory;
  trackId?: ScriptureTrackId;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  durationLabel: string;
  cdnFile: string;
  isFreeForever: true;
  takeawayZh: string;
  takeawayEn: string;
  scriptZh: string;
}

/**
 * 18 部佛道核心经典白话有声导读 + 4 集东方枕边夜话（共计 22 集）
 * 严格遵循用户原则：涉及经典的全部功能与内容 100% 永久免费开放，绝不接入任何付费订阅门槛。
 */
export const SCRIPTURE_AUDIO_GUIDES: readonly ScriptureAudioGuide[] = [
  {
    id: 'guide_amitabha_chant',
    category: 'classic_guide',
    trackId: 'amitabha_chant',
    titleZh: '《南无阿弥陀佛圣号》白话导读',
    titleEn: 'Amitabha Chant Plain Guide',
    subtitleZh: '如何借六字洪名安住浮动念头，在过午空腹时守住一颗不乱的心',
    subtitleEn: 'How six calming syllables settle racing thoughts during afternoon fasts',
    durationLabel: '3:00',
    cdnFile: 'guide_amitabha_chant.mp3',
    isFreeForever: true,
    takeawayZh: '不压制杂念，只把注意力温柔挂在一声清净名号上。',
    takeawayEn: 'Never wrestle thoughts—let awareness rest softly on each calm syllable.',
    scriptZh:
      '很多朋友以为念佛一定要懂深奥佛理，其实六字洪名最宝贵的地方，恰恰在于简单二字。南无阿弥陀佛，意思就是无量光与无量寿。当你在午后工作忙碌、肚子微微发空、或者心绪烦躁坐不住的时候，不需要强行要求自己做到没有任何杂念。你只要像在风浪里系住一艘小船那样，把耳朵和心神轻轻挂在这几个字的节奏上。听清第一个字，送走第二个字，不去评判刚才是不是又走了神。走神了，觉察到，轻轻拉回来就行。过午不食锻炼的是身体的轻安，而反复诵念、耳听心受，锻炼的是念头的澄明。一呼一吸之间，心不随食欲、情绪乱跑，当下的这几分钟，就是你自己最安稳的道场。',
  },
  {
    id: 'guide_guanyin_chant',
    category: 'classic_guide',
    trackId: 'guanyin_chant',
    titleZh: '《南无观世音菩萨圣号》白话导读',
    titleEn: 'Guanyin Chant Plain Guide',
    subtitleZh: '返观自己心声的慈悲修法：把对他人的急躁转成向内的温和觉察',
    subtitleEn: 'Turning compassion inward so craving and irritability soften naturally',
    durationLabel: '3:00',
    cdnFile: 'guide_guanyin_chant.mp3',
    isFreeForever: true,
    takeawayZh: '先柔和对待自己这一刻的紧绷与饥饿，慈悲心才能真实流露。',
    takeawayEn: 'Meet your own tension and hunger gently before rushing to fix anything.',
    scriptZh:
      '念诵观世音菩萨圣号，重点常被误会为单纯向外祈求，其实“观世音”三个字，更是在提醒我们学会听见自己内心的声音。现代人一天到晚回复消息、处理人际摩擦、应对业绩压力，心弦绷得极紧，有时午后馋嘴想吃零食，并非身体真缺热量，而是情绪在讨要一点安慰。当你静下来持念圣号时，不妨把双肩微微垂下，像安抚一位疲惫的老朋友一样，关照自己发紧的胃部和胸口。告诉自己，此刻的饿感、焦虑与委屈都被稳稳接住了。音律缓缓流淌，怒火与急躁会先退潮；一个心头柔软、不被小事刺痛的人，不仅更容易守住清净节律，也更能把温和带给身边人。',
  },
  {
    id: 'guide_heart_sutra',
    category: 'classic_guide',
    trackId: 'heart_sutra',
    titleZh: '《般若波罗蜜多心经》白话导读',
    titleEn: 'Heart Sutra Plain Guide',
    subtitleZh: '二百六十个字读懂“照见”的智慧：念头如云过镜面，饿感与烦恼皆无实执',
    subtitleEn: 'Understanding radiant observation: sensations pass like clouds over clear water',
    durationLabel: '3:20',
    cdnFile: 'guide_heart_sutra.mp3',
    isFreeForever: true,
    takeawayZh: '饥饿感、焦虑感也是“受想行识”的暂时显现，看着它起，也看着它散。',
    takeawayEn: 'Cravings and moods are passing weather—witness them arrive and dissolve.',
    scriptZh:
      '《心经》只有短短二百六十个字，却是东方智慧里最清澈的一束光。开篇第一句“照见五蕴皆空，度一切苦厄”，其实是在教我们一种非常具体的日常心理功法。“照见”，就像月光照在清潭水上，清清楚楚地看见，但绝不伸手去抓。身体里的饿感、烦躁、想点外卖的冲动、工作里的懊恼，都是“受、想、行、识”在体内刮起的一阵短风。过去我们习惯把念头当命令，一感到空腹或委屈，立刻就要吃东西或发脾气来回应。但只要退后半步“照见”它，你会惊讶地发现：饥饿感有高峰也有低谷，念头从来站不住脚。看破它的暂时性，心里那根紧绷的弦自然松开，这便是《心经》在今天就能给我们的真正解脱。',
  },
  {
    id: 'guide_dabei_zhou',
    category: 'classic_guide',
    trackId: 'dabei_zhou',
    titleZh: '《大悲咒》白话导读',
    titleEn: 'Great Compassion Mantra Guide',
    subtitleZh: '借密诵的连绵气韵疏通胸中郁结，感受深沉定力与护念安心',
    subtitleEn: 'Unblocking chest tightness through unbroken rhythmic chanting breath',
    durationLabel: '3:10',
    cdnFile: 'guide_dabei_zhou.mp3',
    isFreeForever: true,
    takeawayZh: '不必逐字死记梵译意涵，让平稳拉长的呼气配合诵律先定住心神。',
    takeawayEn: 'Let long steady exhales carry the cadence rather than forcing memorization.',
    scriptZh:
      '很多人初次听《大悲咒》，会觉得字句古老又长，一时记不住意思而望而却步。其实在传统修行里，咒语本来就叫作“总持”，它的威力恰恰在于绕过大脑碎碎念的逻辑纠结，直接用连续、饱满而有韵律的音声，把分散的注意力收拢成一条清澈的河。当你跟读或静听《大悲咒》时，不需要去焦虑某个古音怎么翻译，只需要把气息放低到丹田，伴着低沉稳定的声线匀速呼吸。长而稳的呼气能自然减缓交感神经的亢奋。在过午之后微乏、或者心头压着烦事难以下咽的时候，听上一遍到三遍《大悲咒》，你会感觉胸口憋闷处慢慢松亮下来，整个人恢复稳重而笃定的力量。',
  },
  {
    id: 'guide_amitabha_sutra',
    category: 'classic_guide',
    trackId: 'amitabha_sutra',
    titleZh: '《佛说阿弥陀经》白话导读',
    titleEn: 'Amitabha Sutra Plain Guide',
    subtitleZh: '极乐世界的七重行树与日常修持的“若一日乃至七日，一心不乱”',
    subtitleEn: 'Turning seven-day contemplative consistency into calm everyday resilience',
    durationLabel: '3:20',
    cdnFile: 'guide_amitabha_sutra.mp3',
    isFreeForever: true,
    takeawayZh: '真正厉害的从来不是一天猛修，而是“若一日乃至七日”绵密不间断的平实坚持。',
    takeawayEn: 'Steady seven-day continuity beats occasional bursts of intense willpower.',
    scriptZh:
      '《佛说阿弥陀经》前大半篇用极美、极有画面感的文字，描绘了清净、庄严、黄金为地、诸鸟和雅鸣唱的净土景象。不少现代读者觉得像在读一幅画卷，其实这正是在用最生动的意象，先帮长期被灰暗压力包围的心灵洗一次眼。而全经最核心的落脚点，是后面那句平实却有力量的实践指南：“若一日、若二日……乃至七日，一心不乱。”放到咱们现在的过午不食与静心生活里，这就是在告诉我们：别去比谁某天绝食多久、坐得多狠，真正的功夫在于以七天为一个小周期，每天按时守好自己的窗口，平静做一次简短内观。能把简单正确的小事平平稳稳延续七天、二十一天，内心清凉自在的净土就在你当下的日常里。',
  },
  {
    id: 'guide_pumenpin',
    category: 'classic_guide',
    trackId: 'pumenpin',
    titleZh: '《观世音菩萨普门品》白话导读',
    titleEn: 'Universal Gate Sutra Plain Guide',
    subtitleZh: '应以何身得度即现何身：在最忙碌的人世喧嚣中修出一颗海潮般安稳的心',
    subtitleEn: 'Cultivating tide-like steadiness amid everyday family and workplace turbulence',
    durationLabel: '3:20',
    cdnFile: 'guide_pumenpin.mp3',
    isFreeForever: true,
    takeawayZh: '好状态不必躲进深山寻找，就在应付琐碎工作的那一呼一吸里。',
    takeawayEn: 'True calm does not require leaving the city—it lives inside how you respond.',
    scriptZh:
      '《法华经·观世音菩萨普门品》最动人的精神，就是四个字：入世不染。“普门”，意思是处处皆可入门，不挑场合也不挑身份。在职场被临时改方案、在家照顾一家老小、或在通勤拥挤的人群里，心往往最容易起火、最容易借吃东西来泄愤。而《普门品》提醒我们：风浪来了不是非得逃走，而是观想自己心如深海潮汐，“梵音海潮音，胜彼世间音”。不管外面的手机通知多吵杂，回到你自己这一口平稳呼吸时，就已经回到安全的港湾。过午不食教会我们管理身体的进与止，《普门品》教会我们在俗世里柔和应物、该办的事认真办、办完立刻放手收心，这就是现代人最受用的定海神针。',
  },
  {
    id: 'guide_ear_organ_sutra',
    category: 'classic_guide',
    trackId: 'ear_organ_sutra',
    titleZh: '《楞严经·观世音菩萨耳根圆通章》导读',
    titleEn: 'Shurangama Ear-Organ Sutra Guide',
    subtitleZh: '千古闻听入定第一法门：从“追着声音想事”转为觉察“能听见的澄明”',
    subtitleEn: 'The ancient inward-listening method: rest on the quiet awareness that hears',
    durationLabel: '3:30',
    cdnFile: 'guide_ear_organ_sutra.mp3',
    isFreeForever: true,
    takeawayZh: '初于闻中，入流亡所：别去分辨窗外是什么声，只体会那个“正在听”的清净空间。',
    takeawayEn: 'Stop labeling external sounds—notice the calm spaciousness doing the listening.',
    scriptZh:
      '在所有东方禅定与道家内观法门里，《耳根圆通章》是公认既适合利根深修、又让普通人极易上手的宝典。为什么它被文殊菩萨推举为最契合现代人世间的法门？因为眼睛闭上容易昏沉犯困，唯有“听觉”四面八方通透不断。平时我们听声音，都是“出流逐物”——听见车笛就烦躁，听见微信提示就立刻分心，听见胃咕噜响就想找零食。而“入流亡所”正好反过来：雨声、风声、甚至楼下的车声，你都如实地听，但绝不顺着它编故事、贴好坏标签；把注意的焦点缓缓退回到“是谁在听、那片能够接纳所有声音的清净背景”。不出五分钟，动与静两个边界都会变得透明轻安，头脑如洗过一般清爽。',
  },
  {
    id: 'guide_puxian_xingyuan',
    category: 'classic_guide',
    trackId: 'puxian_xingyuan',
    titleZh: '《普贤行愿品》白话导读',
    titleEn: 'Samantabhadra Vows Sutra Guide',
    subtitleZh: '把飘在空中的理想变成“念念相续无有间断”的日常微行动',
    subtitleEn: 'Turning lofty aspirations into repeatable daily acts and gentle persistence',
    durationLabel: '3:10',
    cdnFile: 'guide_puxian_xingyuan.mp3',
    isFreeForever: true,
    takeawayZh: '不怕发愿小，就怕中断；把善待身体与守住当下一餐做实，便是无上行愿。',
    takeawayEn: 'Small steady vows practiced daily transform discipline into effortless grace.',
    scriptZh:
      '《普贤行愿品》全篇气象极为宏大，提出十种大愿，但对我们普通现代修行人而言，读懂它其实只需要抓住三个字：重实践。许多人年初立一大堆减重、早睡、看书的宏愿，三天不到就全盘放弃，继而陷入深深自责。普贤精神教我们的，恰恰是“恒顺众生”也恒顺自己的现前体况——承认自己会有软弱的下午、会有想破戒的社交饭局，但绝不因一次微小的中断就推翻全部路程，而是立一个小而具体的七天或二十一天微愿：今天少吃那一口精制夜宵，今晚静坐十分钟听一段清音。行愿不是用来吓唬自己的高标尺，而是脚踏实地、一天一天把自己照顾得更清明庄重的温暖陪伴。',
  },
  {
    id: 'guide_xinxin_ming',
    category: 'classic_guide',
    trackId: 'xinxin_ming',
    titleZh: '《信心铭》白话导读',
    titleEn: 'Faith in Mind (Xinxin Ming) Guide',
    subtitleZh: '“至道无难，唯嫌拣择”：放下对饿不饿、坐得好不好的挑剔评判',
    subtitleEn: 'Dropping inner picking-and-choosing about whether a fast feels easy or hard',
    durationLabel: '3:10',
    cdnFile: 'guide_xinxin_ming.mp3',
    isFreeForever: true,
    takeawayZh: '越抗拒的感受越纠缠你；一旦用平常心说“饿一点也没关系”，念头当下解脱。',
    takeawayEn: 'What you resist persists; meet hunger and distraction equally and peace returns.',
    scriptZh:
      '禅宗三祖僧璨大师的《信心铭》，开篇第一句便振聋发聩：“至道无难，唯嫌拣择；但莫憎爱，洞然明白。”放在日常减负和修行里，简直一针见血。我们大多数内耗从何而来？全从“拣择”二字而来。轻断食觉得不饿就暗暗欣喜，稍微有点胃空就开始埋怨焦虑；打坐觉得念头少就是成功，念头翻涌就生气懊恼自己没进步。其实肚子饿是生理激素的正常涨落，念头多只是大脑还没收工，它们本没有好坏之分，全是你贴上去的“讨厌”与“喜欢”把简单事搅浑了。学会像天空容纳晴雨一样，不推开此刻的不适，也不贪恋某次的爽感，心里当下就清亮得像一面透亮的水晶。',
  },
  {
    id: 'guide_zhengdao_ge',
    category: 'classic_guide',
    trackId: 'zhengdao_ge',
    titleZh: '《永嘉证道歌》白话导读',
    titleEn: 'Song of Enlightenment Plain Guide',
    subtitleZh: '“绝学无为闲道人，不除妄想不求真”：松弛自在，才是不折腾的真功夫',
    subtitleEn: 'Effortless wakefulness: stop fighting thoughts or chasing peak meditation states',
    durationLabel: '3:15',
    cdnFile: 'guide_zhengdao_ge.mp3',
    isFreeForever: true,
    takeawayZh: '别把自律做成拧紧螺丝式的苦役；“闲”而不散，才是最高级的自控力。',
    takeawayEn: 'Real discipline feels spacious rather than grim—relaxed clarity sustains itself.',
    scriptZh:
      '读《永嘉证道歌》，最扑面而来的是一种潇洒痛快的风骨。开头“君不见，绝学无为闲道人，不除妄想不求真”，把几百年来许多人咬牙切齿修行的误区一下子点破。现代人工作已经够像上紧发条的机器了，如果回到家连轻断食、连打坐听经也要搞成一场KPI考核，非要把妄想按死、非要把自己饿成苦行僧，那样越努力反而心火越旺、越容易半途暴食反弹。真正的“闲道人”，是该吃午餐时欢喜细嚼每一口好食物，过了午时干干净净擦干桌面喝口清茶，打坐时容许世界和念头在背景里来去，自己安坐中央不迎不拒。这股不拧巴的松弛劲，反而能陪你稳稳走过一年又一年。',
  },
  {
    id: 'guide_diamond_sutra',
    category: 'classic_guide',
    trackId: 'diamond_sutra',
    titleZh: '《金刚般若波罗蜜经》白话导读',
    titleEn: 'Diamond Sutra Plain Guide',
    subtitleZh: '“应无所住而生其心”：从过往懊恼与未来焦虑里解脱出来的智慧利刃',
    subtitleEn: 'Cutting past regrets and future worries: awaken a bright mind resting on nothing',
    durationLabel: '3:30',
    cdnFile: 'guide_diamond_sutra.mp3',
    isFreeForever: true,
    takeawayZh: '过去心不可得，未来心不可得：昨晚不小心多吃了一口早已过去，当下重新清净即好。',
    takeawayEn: 'Last night’s slip is gone; greet right now completely unburdened.',
    scriptZh:
      '如果只用两句话概括《金刚经》对现代生活的帮助，那一定是“三心不可得”和“应无所住而生其心”。过去心不可得，现在心不可得，未来心不可得。想想我们日常的烦恼：昨晚没忍住加了顿夜宵，今天一早还在懊悔；下午刚忙完，晚上还没到就已经替明天的麻烦提前焦虑；因为一点点不完美，觉得破罐子破摔。其实昨日种种都像梦一样早已过去，还没发生的事也只是脑补。“无所住”，不是教人消极躺平，而是不粘着在某一次得失、某一口美食、某一句别人无心的话上。手上一件件做事，事过境迁心里干干净净不留宿怨，“生其心”的清明与行动力自然就涌现出来了。',
  },
  {
    id: 'guide_qingjing_jing',
    category: 'classic_guide',
    trackId: 'qingjing_jing',
    titleZh: '《太上老君说常清静经》白话导读',
    titleEn: 'Daoist Qingjing Jing Plain Guide',
    subtitleZh: '为什么“遣其欲而心自静”？四百字读懂过午减欲与神清气爽的直接关联',
    subtitleEn: 'Why simplifying afternoon desires lets your natural mental brightness shine through',
    durationLabel: '3:15',
    cdnFile: 'guide_qingjing_jing.mp3',
    isFreeForever: true,
    takeawayZh: '人神好清，而心扰之：午后少一口多余食物，省下的脾胃心力全回流成了清朗头脑。',
    takeawayEn: 'Giving afternoon digestion rest frees vast energy back to mental clarity.',
    scriptZh:
      '《太上老君说常清静经》只有四百来字，却几乎像是为「过午不食」量身写就的心法总纲。其中最精妙的四句是：“夫人神好清，而心扰之；人心好静，而欲牵之；常能遣其欲，而心自静；澄其心，而神自清。”我们很多人误以为清静需要外求，其实人本来的神智天然喜欢清爽安静，是被过多冗余的口腹欲望、刷不完的屏幕信息和贪多求全的心思搅浊了。试着在午后关掉进食的闸门，不是在惩罚身体，而是给超负荷运转的脾胃留出半天休假。欲望一旦减少几分，混浊的心水就像静放一夜的井水一样自动澄清，那种无需咖啡提神却耳清目明的通透感，本身就是极高的日常享受。',
  },
  {
    id: 'guide_xinyin_miaojing',
    category: 'classic_guide',
    trackId: 'xinyin_miaojing',
    titleZh: '《高上玉皇心印妙经》白话导读',
    titleEn: 'Xinyin Miaojing (Mind-Seal Sutra) Guide',
    subtitleZh: '“上药三品，神与气精”：不假外补的身心自愈节律与温和内守要诀',
    subtitleEn: 'Nurturing spirit, breath, and vitality from within rather than external stimulants',
    durationLabel: '3:15',
    cdnFile: 'guide_xinyin_miaojing.mp3',
    isFreeForever: true,
    takeawayZh: '最好的补药不在贵重保健品里，而在安稳睡眠、匀深吐纳与节制饮食中。',
    takeawayEn: 'True nourishment lives in steady sleep, calm breath, and unburdened digestion.',
    scriptZh:
      '道家内丹经典里，《心印妙经》素有“一字一珠玑”之誉，开篇即点明全宗要旨：“上药三品，神与气精。”在现代生活里，人们精力透支了总想喝浓缩咖啡、买昂贵补剂“回血”，却常常越补火气越重、晚上越难深睡。《心印妙经》提醒我们回头看看体内原本具足的三件无价之宝：不胡思乱想熬心血，便养住了“神”；不匆忙喘息、长吸长呼，便稳住了“气”；不过度贪食、减少熬夜透支，便守牢了“精”。尤其是通过过午节食与睡前十分钟柔息静坐，让身体夜间把消化能源省下来做深层细胞清修，这种由内而外升起的干净精力，比任何外来兴奋剂都更柔和长久。',
  },
  {
    id: 'guide_yinfu_jing',
    category: 'classic_guide',
    trackId: 'yinfu_jing',
    titleZh: '《黄帝阴符经》白话导读',
    titleEn: 'Huangdi Yinfu Jing Plain Guide',
    subtitleZh: '“观天之道，执天之行，尽矣”：顺应人体昼夜生物钟而非对抗自然节律',
    subtitleEn: 'Aligning daily eating and rest with circadian nature instead of fighting biology',
    durationLabel: '3:15',
    cdnFile: 'guide_yinfu_jing.mp3',
    isFreeForever: true,
    takeawayZh: '太阳升起时进食劳作，日落归藏时净腹入静，顺应节律就是省力又高效。',
    takeawayEn: 'Eat with daylight and wind down with dusk—effortless harmony beats brute force.',
    scriptZh:
      '《黄帝阴符经》仅有三百多字，气魄却极古拙深沉。开篇第一句“观天之道，执天之行，尽矣”，几乎把现代昼夜节律医学的精髓在几千年前一口道尽。天道如何运行？日出光照渐强，体温和代谢随之上扬，是一天消化吸收、积极创造的时段；日落光暗、褪黑素渐升，天地收敛万籁俱寂，夜间本是细胞自噬修复、淋巴清理废物的窗口。可现代人往往反着走——早上匆匆略过正餐，夜里十点重油宵夜追剧。顺应天地昼夜，在白天把优质营养补足，在傍晚与入夜把肠胃关停安静下来，不与自然生物钟较劲，身安神宁几乎水到渠成。',
  },
  {
    id: 'guide_taishang_ganying',
    category: 'classic_guide',
    trackId: 'taishang_ganying',
    titleZh: '《太上感应篇》白话导读',
    titleEn: 'Taishang Ganying Pian Plain Guide',
    subtitleZh: '身心念头的微妙“回声效应”：如何借温和善意化解长期内耗与暴食冲动',
    subtitleEn: 'How daily thoughts and self-kindness echo back as physical ease and steadiness',
    durationLabel: '3:10',
    cdnFile: 'guide_taishang_ganying.mp3',
    isFreeForever: true,
    takeawayZh: '心存苛刻与自我批判最耗元气；把善念落于待己温和、待人厚道，气息自会和畅。',
    takeawayEn: 'Self-compassion and gentle goodwill heal nervous tension better than harsh rules.',
    scriptZh:
      '谈起《太上感应篇》，很多人第一印象是一部讲因果警世的古书，但如果我们把视线收回现代心理学与身心科学，“祸福无门，惟人自召”说的正是心念、行为与生理反应之间毫厘不爽的回声效应。举个最身边的例子：当一个人整天用尖刻、抱怨、比较的心态对待身边人和自己时，体内的交感神经和皮质醇就一直在打仗，胃酸容易紊乱，夜晚格外渴求重糖高脂安慰；相反，只要试着心怀感激地吃一碗干净午饭，工作顺手行个方便，晚上坦然接纳自己的平凡与局限，全身的紧张防御慢慢撤下。善意从来不是吃亏，它是送给自身五脏六腑最安静、最绵长的长效补养。',
  },
  {
    id: 'guide_cantongqi_classic',
    category: 'classic_guide',
    trackId: 'cantongqi_classic',
    titleZh: '《周易参同契》白话导读',
    titleEn: 'Cantongqi Alchemy Classic Guide',
    subtitleZh: '万古丹经王的昼夜火候观：什么时候进功、什么时候“沐浴”休养生息',
    subtitleEn: 'Understanding traditional circadian fire-timing: when to push and when to rest',
    durationLabel: '3:30',
    cdnFile: 'guide_cantongqi_classic.mp3',
    isFreeForever: true,
    takeawayZh: '真功夫全在“火候”与“沐浴”：状态旺时守节进取，睡眠不足与疲乏时果断温和收敛。',
    takeawayEn: 'Mastery lies in timing: advance steadily when rested, rest gently when depleted.',
    scriptZh:
      '东汉魏伯阳真人所著《周易参同契》被尊为“万古丹经王”，辞藻古奥，但拿它来照见我们每天的节律安排，核心其实就是两个字：火候。古人把一昼夜十二时辰、一月三十日，分别喻为阴阳消长的炉鼎节奏。其中最宝贵、也最常被现代自律人群忽略的智慧，叫作“卯酉沐浴”——哪怕火候正旺，行到关键节点也必须停火温养、休整洗心。放到今天的健康节律上也是如此：睡够了、精力充沛时，稳稳跑个 16 小时甚至 18 小时修复窗顺畅自如；一旦熬夜缺觉、工作连轴、或遇到女性生理期与压力峰值，果断缩短断食窗、多喝温汤安静睡一觉，绝不一味猛加猛火。懂进退、知留白，才是长久不衰的大火候。',
  },
  {
    id: 'guide_zhuangzi_xiaoyaoyou',
    category: 'classic_guide',
    trackId: 'zhuangzi_xiaoyaoyou',
    titleZh: '《庄子·逍遥游》白话导读',
    titleEn: 'Zhuangzi Xiaoyaoyou Plain Guide',
    subtitleZh: '借鲲鹏九万里的辽阔视角，把今日秤上斤两和焦虑琐事放回微不足道',
    subtitleEn: 'Zooming out to vast sky perspectives so small scale-weight worries dissolve',
    durationLabel: '3:20',
    cdnFile: 'guide_zhuangzi_xiaoyaoyou.mp3',
    isFreeForever: true,
    takeawayZh: '野马也，尘埃也：换到高空俯瞰视野，今天体重浮动几两实在不值得垂头丧气。',
    takeawayEn: 'From high above the clouds, daily scale fluctuations become tiny ripples.',
    scriptZh:
      '当一个人困在小格间里反复盯着体重秤上那零点二公斤的波动、或者为了某件小事闷闷不乐时，最见效的解药往往不是讲道理，而是读一段《庄子·逍遥游》。庄子先写北海巨鲲化鹏、扶摇直上九万里，再回头俯瞰地面游动的野马与尘埃——同一件让你耿耿于怀、吃不下睡不好的烦恼，站在一天一夜里看天大无比，站在十年二十年和宇宙辽阔的天空里看，不过是微尘吹过。过午不食也怕钻进斤斤计较的死胡同。把节奏交还给宽阔的呼吸，不跟一小段停滞期赌气，“乘天地之正，而御六气之辩”，带着这份辽阔与幽默感去生活，身心自然轻得像长了翅膀。',
  },
  {
    id: 'guide_daode_jing',
    category: 'classic_guide',
    trackId: 'daode_jing',
    titleZh: '《道德经》核心节选白话导读',
    titleEn: 'Dao De Jing Plain Guide',
    subtitleZh: '“为学日益，为道日损”：如何用减法哲学过出更清明、更富足的每一天',
    subtitleEn: 'Less clutter, more clarity: how Laozi’s philosophy of subtraction revitalizes life',
    durationLabel: '3:30',
    cdnFile: 'guide_daode_jing.mp3',
    isFreeForever: true,
    takeawayZh: '现代人的病大多来自做太多加法；少一顿冗余晚餐、少一小时刷屏，反而多出一整片自由清醒。',
    takeawayEn: 'Modern fatigue comes from excess; subtracting unnecessary intake restores vitality.',
    scriptZh:
      '老子《道德经》只有五千言，但“为学日益，为道日损，损之又损，以至于无为”这十六个字，几乎是对现代过劳社会最温柔的一剂处方。追求知识技能往往需要做加法，可恢复身心的清亮和笃定，靠的是勇敢做减法。我们的胃一天被零食外卖添得满满当当，手机屏幕一滑再滑添进无数无效消息，日程表密不透风……结果越添加反而越觉得虚乏迷茫。“日损”并不是贫瘠，而是像雕刻多余石料那样，把真正遮住你神采的东西轻手拿掉。拿掉过午以后不必的饮食负担，拿掉睡前毫无营养的信息轰炸，在剩下的大片空白里，身体会安静地把健康与宁静自己长回来。',
  },
  {
    id: 'bedtime_emptiness',
    category: 'bedtime_zen',
    titleZh: '枕边夜话 · 一：把白天的事轻轻留在门外',
    titleEn: 'Bedtime Talk 1 · Leave the Day Outside',
    subtitleZh: '睡前卸甲呼吸引导：松开牙关、肩颈与思虑，安稳入梦',
    subtitleEn: 'Unclench jaw, drop shoulders, and transition cleanly into restorative sleep',
    durationLabel: '3:15',
    cdnFile: 'guide_bedtime_emptiness.mp3',
    isFreeForever: true,
    takeawayZh: '此刻天已经黑了，任何未解决的问题明天白天处理效率都远高于深夜的胡思乱想。',
    takeawayEn: 'Tonight belongs strictly to cellular rest—tomorrow handles daylight problems far better.',
    scriptZh:
      '夜深了，请把手机调暗放在一旁，舒服地平躺下来，不用再维持任何端正的姿势。先轻轻地长呼一口气，感受头皮、眉心和咬紧了一天的上下牙关慢慢松开，舌尖自然轻抵上腭或平放着。想象自己卧室的门外有一只安静的藤筐，把今天还没写完的邮件、别人一句不中听的话、还没理顺的账单，统统轻轻放进门外的藤筐里。请真心告诉自己：此刻黑夜的任务不是求解，而是修复。今天你在饮食和作息里已经守住了该有的清净边界，肠胃正轻轻松松地休息，心脏正在放缓跳动，千万亿个细胞正趁着这几个小时为你修补能量。吸气，觉察胸腹微微升起；呼气，任由全身的重量一点点沉进温暖松软的床褥之中。好梦。',
  },
  {
    id: 'bedtime_breath_tide',
    category: 'bedtime_zen',
    titleZh: '枕边夜话 · 二：海潮与吐纳之间，身心自清修',
    titleEn: 'Bedtime Talk 2 · Resting Like Night Tides',
    subtitleZh: '配 4-7-8 长呼与温腹觉察的睡前松弛引导，告别深夜越躺越清醒',
    subtitleEn: 'Long smooth exhale and warm belly awareness to melt away bedtime restlessness',
    durationLabel: '3:20',
    cdnFile: 'guide_bedtime_breath_tide.mp3',
    isFreeForever: true,
    takeawayZh: '不用“强迫自己快点睡着”，只需把呼吸放长如缓退的夜潮，睡意自然来敲门。',
    takeawayEn: 'Stop trying to fall asleep; lengthen exhales like receding waves and rest finds you.',
    scriptZh:
      '许多失眠并非不困，而是太着急命令自己立刻睡着。睡意就像一只怕惊动的小鹿，你越紧盯着时钟催它，它越退得远。现在我们换个温柔的方式，把手心轻轻搭在小腹或胸口上，只感受这一阵缓慢起伏的温度。吸气时，数一、二、三、四，想象月光温和地润过咽喉和肺腑；微微屏息一瞬；然后用更长、更细、不带声音的气流缓缓呼出，数一、二、三、四、五、六、七、八，仿佛夜里退潮的海水轻轻从沙滩退回深海。每一次呼气，腰背、大腿小腿、乃至脚底板都再往下沉沉地融化一寸。不必理会脑海里偶尔漂过的一两句杂念，它们只是远处一闪而过的渔火，随着潮声慢慢远去。你就这样安心听着自己平和的心跳，慢慢滑入深沉的黑暗与宁静。',
  },
  {
    id: 'bedtime_wuwei_rest',
    category: 'bedtime_zen',
    titleZh: '枕边夜话 · 三：万缘暂歇，今宵什么都不用证明',
    titleEn: 'Bedtime Talk 3 · Nothing to Prove Tonight',
    subtitleZh: '化解自律完美主义和隐性愧疚感：允许今天“这样就够好了”的道家安眠夜谈',
    subtitleEn: 'Releasing perfectionism and self-judgment so deep parasympathetic recovery switches on',
    durationLabel: '3:15',
    cdnFile: 'guide_bedtime_wuwei_rest.mp3',
    isFreeForever: true,
    takeawayZh: '今晚你不需要变得更优秀、不需要再完成一项清单，安静睡去本身就是极高的修行。',
    takeawayEn: 'Tonight you have nothing to optimize—peaceful rest itself completes today.',
    scriptZh:
      '习惯了努力上进的人，连在深夜合上眼之前，心里也常常挂着没完成的清单，觉得自己还不够自律、体重降得还不够快、今天又有一件事没处理到完美。亲爱的朋友，今晚我想认真对你说一句：足够了。在庄子与老子的眼里，冬天的树木不努力开花，夜间的大地不努力发光，休养生息本来就是生命节奏完整的一半，毫无懒惰或愧疚之理。如果今天你做到过午节制、喝足了水，请无声地感谢自己的身体；就算今天因为应酬破了回例、心情一度起过风波，现在天色已晚，也请同样温柔地把今天的自己一并原谅与拥抱。这八个小时里，什么都不用证明，只需要做个安稳呼吸、慢慢恢复元气的普通睡梦人。祝你今晚一夜安稳到天明。',
  },
  {
    id: 'bedtime_release_day',
    category: 'bedtime_zen',
    titleZh: '枕边夜话 · 四：微火暖腹，夜净而神生',
    titleEn: 'Bedtime Talk 4 · Clear Belly, Quiet Dawn',
    subtitleZh: '过午空腹入睡的身轻体验冥想：观照清净五脏，等待明日神清气爽醒来',
    subtitleEn: 'A soft meditation honoring light evening digestion and refreshed morning clarity',
    durationLabel: '3:10',
    cdnFile: 'guide_bedtime_release_day.mp3',
    isFreeForever: true,
    takeawayZh: '空轻而暖的夜晚是最好的无形良医，安心交给身体去完成整夜深修。',
    takeawayEn: 'A light, calm digestive tract overnight lets your body run silent deep repair.',
    scriptZh:
      '如果今晚你是轻轻松松、带着半空清净的肠胃躺上床，或许会体会到一种老一辈人常说的微妙轻安：没有饱餐压胸口的沉闷，没有反复翻身的燥热，呼吸显得格外顺长清凉。闭上眼睛，温柔地觉察一下从喉咙、胃部到小腹之间那份畅快与空白。我们的脾胃白天替我们消化万物，今夜终于不必连夜加班，于是全身微弱而温暖的血液与能量，可以从从容容流往四肢百骸、关节与头脑，为你抚平白天的微细疲劳。你就这样安心把身体交给夜晚去打理，像种子在冬夜安静的泥土里悄然蓄力。明天一早闹钟未响以前，你会发现嘴里清清爽爽，眼眸亮堂堂的。好了，不再多说，安心闭合双眼，沉沉睡去吧。',
  },
];

export function getAudioGuidesByCategory(
  category: AudioGuideCategory
): ScriptureAudioGuide[] {
  return SCRIPTURE_AUDIO_GUIDES.filter((g) => g.category === category);
}

export function getAudioGuideForTrack(
  trackId: ScriptureTrackId
): ScriptureAudioGuide | undefined {
  return SCRIPTURE_AUDIO_GUIDES.find((g) => g.trackId === trackId);
}

const AUDIO_GUIDE_HANT_CHAR_MAP: Record<string, string> = {
  万: '萬', 与: '與', 业: '業', 东: '東', 丝: '絲', 两: '兩', 严: '嚴', 丧: '喪',
  个: '個', 临: '臨', 为: '為', 举: '舉', 么: '麼', 义: '義', 乐: '樂', 习: '習',
  书: '書', 买: '買', 乱: '亂', 于: '於', 亏: '虧', 云: '雲', 亲: '親', 亿: '億',
  仅: '僅', 从: '從', 们: '們', 价: '價', 众: '眾', 优: '優', 会: '會', 传: '傳',
  体: '體', 余: '餘', 关: '關', 兴: '興', 养: '養', 内: '內', 写: '寫', 冲: '衝',
  决: '決', 况: '況', 净: '淨', 凉: '涼', 减: '減', 几: '幾', 则: '則', 刚: '剛',
  创: '創', 别: '別', 剂: '劑', 剧: '劇', 办: '辦', 务: '務', 动: '動', 劲: '勁',
  劳: '勞', 势: '勢', 匀: '勻', 区: '區', 医: '醫', 华: '華', 单: '單', 卖: '賣',
  卧: '臥', 却: '卻', 厉: '厲', 压: '壓', 厌: '厭', 厘: '釐', 参: '參', 双: '雙',
  发: '發', 变: '變', 号: '號', 后: '後', 吓: '嚇', 听: '聽', 咙: '嚨', 响: '響',
  噜: '嚕', 嚣: '囂', 围: '圍', 圆: '圓', 圣: '聖', 场: '場', 坏: '壞', 坚: '堅',
  声: '聲', 处: '處', 复: '復', 够: '夠', 头: '頭', 奋: '奮', 奥: '奧', 学: '學',
  宁: '寧', 宝: '寶', 实: '實', 宽: '寬', 对: '對', 寻: '尋', 导: '導', 寿: '壽',
  尔: '爾', 尘: '塵', 尽: '盡', 层: '層', 师: '師', 带: '帶', 帮: '幫', 干: '乾',
  并: '並', 庄: '莊', 应: '應', 废: '廢', 开: '開', 弃: '棄', 张: '張', 弥: '彌',
  弹: '彈', 强: '強', 归: '歸', 当: '當', 怀: '懷', 态: '態', 总: '總', 恋: '戀',
  恒: '恆', 恼: '惱', 惊: '驚', 惩: '懲', 惫: '憊', 惯: '慣', 愤: '憤', 愿: '願',
  懒: '懶', 户: '戶', 扑: '撲', 执: '執', 扬: '揚', 扰: '擾', 抚: '撫', 护: '護',
  担: '擔', 拢: '攏', 拣: '揀', 拥: '擁', 拧: '擰', 择: '擇', 挂: '掛', 挤: '擠',
  损: '損', 换: '換', 搅: '攪', 摇: '搖', 敛: '斂', 数: '數', 断: '斷', 无: '無',
  时: '時', 昼: '晝', 显: '顯', 暂: '暫', 机: '機', 杂: '雜', 条: '條', 来: '來',
  极: '極', 标: '標', 树: '樹', 样: '樣', 梦: '夢', 松: '鬆', 楼: '樓', 槛: '檻',
  欢: '歡', 气: '氣', 汉: '漢', 汤: '湯', 没: '沒', 泄: '洩', 洒: '灑', 浊: '濁',
  浑: '渾', 浓: '濃', 涌: '湧', 润: '潤', 涨: '漲', 渐: '漸', 渔: '漁', 温: '溫',
  湾: '灣', 滞: '滯', 满: '滿', 滩: '灘', 潇: '瀟', 灵: '靈', 炉: '爐', 点: '點',
  炼: '煉', 烦: '煩', 热: '熱', 爱: '愛', 牵: '牽', 状: '狀', 玑: '璣', 现: '現',
  琐: '瑣', 画: '畫', 畅: '暢', 盘: '盤', 着: '著', 确: '確', 祸: '禍', 禅: '禪',
  种: '種', 积: '積', 稳: '穩', 笃: '篤', 签: '籤', 简: '簡', 籁: '籟', 紧: '緊',
  纠: '糾', 系: '繫', 级: '級', 纯: '純', 纲: '綱', 纳: '納', 线: '線', 细: '細',
  终: '終', 经: '經', 结: '結', 绕: '繞', 绘: '繪', 给: '給', 绝: '絕', 统: '統',
  继: '繼', 绩: '績', 绪: '緒', 续: '續', 维: '維', 绵: '綿', 绷: '繃', 缓: '緩',
  编: '編', 缘: '緣', 缠: '纏', 缩: '縮', 罗: '羅', 罚: '罰', 聋: '聾', 职: '職',
  联: '聯', 聩: '聵', 肠: '腸', 胜: '勝', 脏: '臟', 脑: '腦', 脚: '腳', 脱: '脫',
  腭: '齶', 腾: '騰', 节: '節', 药: '藥', 营: '營', 萨: '薩', 蕴: '蘊', 虑: '慮',
  虚: '虛', 补: '補', 见: '見', 观: '觀', 视: '視', 觉: '覺', 誉: '譽', 计: '計',
  订: '訂', 认: '認', 讨: '討', 让: '讓', 记: '記', 讲: '講', 讶: '訝', 许: '許',
  诀: '訣', 证: '證', 评: '評', 识: '識', 诉: '訴', 译: '譯', 试: '試', 话: '話',
  该: '該', 语: '語', 误: '誤', 说: '說', 诵: '誦', 请: '請', 诸: '諸', 读: '讀',
  谁: '誰', 调: '調', 谅: '諒', 谈: '談', 谢: '謝', 负: '負', 责: '責', 贤: '賢',
  账: '賬', 质: '質', 贪: '貪', 贫: '貧', 贴: '貼', 贵: '貴', 费: '費', 赌: '賭',
  践: '踐', 车: '車', 转: '轉', 软: '軟', 轰: '轟', 轴: '軸', 轻: '輕', 较: '較',
  辈: '輩', 辑: '輯', 辞: '辭', 辩: '辯', 边: '邊', 辽: '遼', 迁: '遷', 过: '過',
  运: '運', 还: '還', 这: '這', 进: '進', 远: '遠', 里: '裡', 连: '連', 适: '適',
  选: '選', 逻: '邏', 遥: '遙', 邮: '郵', 针: '針', 钟: '鐘', 钻: '鑽', 铭: '銘',
  键: '鍵', 锻: '鍛', 镜: '鏡', 长: '長', 门: '門', 闪: '閃', 闭: '閉', 问: '問',
  闲: '閒', 间: '間', 闷: '悶', 闸: '閘', 闹: '鬧', 闻: '聞', 阅: '閱', 阔: '闊',
  阳: '陽', 阴: '陰', 阵: '陣', 际: '際', 随: '隨', 隐: '隱', 难: '難', 静: '靜',
  韵: '韻', 项: '項', 顺: '順', 须: '須', 顾: '顧', 顿: '頓', 颈: '頸', 颗: '顆',
  题: '題', 风: '風', 飘: '飄', 饥: '飢', 饭: '飯', 饮: '飲', 饱: '飽', 饿: '餓',
  馋: '饞', 马: '馬', 验: '驗', 鲲: '鯤', 鸟: '鳥', 鸣: '鳴', 鹏: '鵬', 黄: '黃',
  齿: '齒',
};

const AUDIO_GUIDE_HANT_REGEX = new RegExp(
  `[${Object.keys(AUDIO_GUIDE_HANT_CHAR_MAP).join('')}]`,
  'g'
);

/**
 * Converts scripture audio guide titles, takeaways & scripts to Traditional Chinese cleanly,
 * preserving 南无 / 神采 / 深沉 / 《周易參同契》 / 遣其欲 / 低谷 / 畫卷 / 鏡面 / 只是.
 */
export function toZhHantAudioGuideText(text: string): string {
  if (!text) return '';
  const guarded = text
    .replace(/南无/g, '__NAMU__')
    .replace(/一只/g, '一隻')
    .replace(/反复/g, '反覆')
    .replace(/周期/g, '週期')
    .replace(/欲望/g, '慾望')
    .replace(/食欲/g, '食慾');
  return guarded
    .replace(AUDIO_GUIDE_HANT_REGEX, (ch) => AUDIO_GUIDE_HANT_CHAR_MAP[ch] ?? ch)
    .replace(/__NAMU__/g, '南无');
}

type AudioGuideLocaleKey =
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

export const AUDIO_GUIDE_CATEGORY_TAB_I18N: Record<
  AudioGuideLocaleKey,
  Record<AudioGuideCategory, string>
> = {
  zh: { classic_guide: '📖 18部经典白话导读', bedtime_zen: '🌌 东方枕边夜话 (4集)' },
  'zh-Hant': { classic_guide: '📖 18部經典白話導讀', bedtime_zen: '🌌 東方枕邊夜話 (4集)' },
  en: { classic_guide: '📖 18 Classic Guides', bedtime_zen: '🌌 Bedtime Zen (4)' },
  es: { classic_guide: '📖 18 Guías Clásicas', bedtime_zen: '🌌 Zen Nocturno (4)' },
  ja: { classic_guide: '📖 18の古典ガイド', bedtime_zen: '🌌 枕元の禅トーク (4)' },
  ko: { classic_guide: '📖 18편 고전 해설', bedtime_zen: '🌌 잠들기 전 선화 (4)' },
  fr: { classic_guide: '📖 18 Guides Classiques', bedtime_zen: '🌌 Zen du Soir (4)' },
  de: { classic_guide: '📖 18 Klassik-Guides', bedtime_zen: '🌌 Abend-Zen (4)' },
  pt: { classic_guide: '📖 18 Guias Clássicos', bedtime_zen: '🌌 Zen Noturno (4)' },
  it: { classic_guide: '📖 18 Guide Classiche', bedtime_zen: '🌌 Zen della Sera (4)' },
  ru: { classic_guide: '📖 18 бесед о классике', bedtime_zen: '🌌 Вечерний дзен (4)' },
  ar: { classic_guide: '📖 18 شرحاً كلاسيكياً', bedtime_zen: '🌌 سكون المساء (4)' },
  hi: { classic_guide: '📖 18 शास्त्र मार्गदर्शिका', bedtime_zen: '🌌 रात्रि शांत संवाद (4)' },
  th: { classic_guide: '📖 18 บทนำคัมภีร์', bedtime_zen: '🌌 นิทานเซนก่อนนอน (4)' },
  vi: { classic_guide: '📖 18 Bài Giảng Cổ Điển', bedtime_zen: '🌌 Đêm Thiền Dịu Êm (4)' },
  id: { classic_guide: '📖 18 Panduan Klasik', bedtime_zen: '🌌 Zen Pengantar Tidur (4)' },
};

function resolveAudioGuideLocale(language?: string): AudioGuideLocaleKey {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const norm = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(AUDIO_GUIDE_CATEGORY_TAB_I18N, norm)
    ? (norm as AudioGuideLocaleKey)
    : 'en';
}

/**
 * Resolves the Audio Guide Library category tab label across all 16 locales.
 */
export function localizeAudioGuideCategoryTab(
  category: AudioGuideCategory,
  language?: string
): string {
  const loc = resolveAudioGuideLocale(language);
  const dict = AUDIO_GUIDE_CATEGORY_TAB_I18N[loc] ?? AUDIO_GUIDE_CATEGORY_TAB_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, category)
    ? dict[category]
    : AUDIO_GUIDE_CATEGORY_TAB_I18N.en.classic_guide;
}
