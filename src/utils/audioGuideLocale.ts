import {
  toZhHantAudioGuideText,
  type ScriptureAudioGuide,
} from '../data/scriptureAudioGuides';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export type AudioGuideExtendedDictLocale =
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

export interface LocalizedAudioGuideCopy {
  title: string;
  subtitle: string;
}

export const AUDIO_GUIDE_COPY_I18N: Record<
  AudioGuideExtendedDictLocale,
  Record<string, LocalizedAudioGuideCopy>
> = {
  es: {
    guide_amitabha_chant: {
      title: 'Guía clara del Nombre de Amitabha',
      subtitle: 'Cómo seis sílabas serenas calman la mente durante el ayuno vespertino',
    },
    guide_guanyin_chant: {
      title: 'Guía clara del Canto de Guanyin',
      subtitle: 'Volver la compasión hacia adentro para suavizar antojos e irritación',
    },
    guide_heart_sutra: {
      title: 'Guía clara del Sutra del Corazón',
      subtitle: 'Comprender la observación luminosa: las sensaciones pasan como nubes sobre el agua',
    },
    guide_dabei_zhou: {
      title: 'Guía del Mantra de la Gran Compasión',
      subtitle: 'Desbloquear la tensión en el pecho mediante un canto rítmico continuo',
    },
    guide_amitabha_sutra: {
      title: 'Guía clara del Sutra de Amitabha',
      subtitle: 'Convertir siete días de constancia contemplativa en serenidad cotidiana',
    },
    guide_pumenpin: {
      title: 'Guía del Capítulo Puerta Universal',
      subtitle: 'Cultivar firmeza como marea serena entre el hogar y el trabajo diario',
    },
    guide_ear_organ_sutra: {
      title: 'Guía de la Atención Auditiva Shurangama',
      subtitle: 'El antiguo método de escucha interior: reposar en la conciencia que escucha',
    },
    guide_puxian_xingyuan: {
      title: 'Guía de los Votos de Samantabhadra',
      subtitle: 'Transformar aspiraciones elevadas en gestos diarios y constancia amable',
    },
    guide_xinxin_ming: {
      title: 'Guía del Poema Fe en la Mente',
      subtitle: 'Soltar la lucha interna sobre si un ayuno parece fácil o difícil',
    },
    guide_zhengdao_ge: {
      title: 'Guía del Canto de la Iluminación',
      subtitle: 'Despertar sin esfuerzo: deja de pelear con los pensamientos o perseguir estados',
    },
    guide_diamond_sutra: {
      title: 'Guía clara del Sutra del Diamante',
      subtitle: 'Cortar arrepentimientos y miedos futuros: despertar una mente clara y libre',
    },
    guide_qingjing_jing: {
      title: 'Guía del Sutra Taoísta Qingjing',
      subtitle: 'Por qué simplificar los deseos de la tarde devuelve claridad natural a tu mente',
    },
    guide_xinyin_miaojing: {
      title: 'Guía del Xinyin Miaojing (Sello Mental)',
      subtitle: 'Nutrir espíritu, aliento y vitalidad desde adentro en lugar de estimulantes',
    },
    guide_yinfu_jing: {
      title: 'Guía del Yinfu Jing del Emperador Amarillo',
      subtitle: 'Alinear descanso y comida con el ritmo circadiano natural sin forzar el cuerpo',
    },
    guide_taishang_ganying: {
      title: 'Guía del Tratado Taishang Ganying',
      subtitle: 'Cómo cada pensamiento amable y gesto noble resuena en paz corporal',
    },
    guide_cantongqi_classic: {
      title: 'Guía del Clásico Cantongqi de Alquimia',
      subtitle: 'Comprender los ciclos tradicionales del fuego interior: cuándo avanzar y descansar',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Guía del Vuelo Libre de Zhuangzi',
      subtitle: 'Ampliar la mirada al cielo inmenso para disolver pequeñas preocupaciones',
    },
    guide_daode_jing: {
      title: 'Guía clara del Dao De Jing',
      subtitle: 'Menos ruido, mayor lucidez: cómo la filosofía de restar renueva tu vida',
    },
    bedtime_emptiness: {
      title: 'Charla Nocturna 1 · Dejar el día afuera',
      subtitle: 'Relaja la mandíbula y los hombros para entrar suavemente en un sueño reparador',
    },
    bedtime_breath_tide: {
      title: 'Charla Nocturna 2 · Reposar como marea',
      subtitle: 'Exhalación larga y abdomen tibio para disolver la inquietud antes de dormir',
    },
    bedtime_wuwei_rest: {
      title: 'Charla Nocturna 3 · Nada que demostrar hoy',
      subtitle: 'Soltar el perfeccionismo y el juicio para activar la calma profunda nocturna',
    },
    bedtime_release_day: {
      title: 'Charla Nocturna 4 · Vientre ligero, alba clara',
      subtitle: 'Meditación suave que honra la digestión ligera y un despertar despejado',
    },
  },
  ja: {
    guide_amitabha_chant: {
      title: '『阿弥陀仏聖号』のやさしい解説',
      subtitle: '午後からの断食時間に浮かぶ雑念を、六文字の響きで穏やかに鎮めるコツ',
    },
    guide_guanyin_chant: {
      title: '『観世音菩薩聖号』の解説',
      subtitle: '慈しみを自分の内側に向け、空腹感やイライラを静かにやわらげます',
    },
    guide_heart_sutra: {
      title: '『般若心経』のやさしい解説',
      subtitle: '清らかな水に映る雲のように、感覚が通り過ぎていく観照の知恵を学びます',
    },
    guide_dabei_zhou: {
      title: '『大悲呪』のやさしい解説',
      subtitle: '途切れないリズムと呼吸の詠唱で、胸のつかえをふっと解きほぐします',
    },
    guide_amitabha_sutra: {
      title: '『仏説阿弥陀経』の解説',
      subtitle: '日々の穏やかな継続を、落ち着いた心の土台へと育てていく実践の知恵',
    },
    guide_pumenpin: {
      title: '『観音経・普門品』の解説',
      subtitle: '家庭や職場の慌ただしさの中でも、潮の満ち引きのように動じない心を養います',
    },
    guide_ear_organ_sutra: {
      title: '『楞厳経・耳根円通章』の解説',
      subtitle: '音そのものではなく「聴いている静かな気づき」に立ち返る古来の聴聞法です',
    },
    guide_puxian_xingyuan: {
      title: '『普賢行願品』の解説',
      subtitle: '高い志を、無理のない毎日の小さな行いと優しい継続に変える知恵を説きます',
    },
    guide_xinxin_ming: {
      title: '『信心銘』のやさしい解説',
      subtitle: '断食が楽か辛いかという心の選り好みを手放し、あるがままに調和します',
    },
    guide_zhengdao_ge: {
      title: '『永嘉証道歌』の解説',
      subtitle: '思考と戦わず特別な境地も追い求めない、自然な目覚めへの道しるべです',
    },
    guide_diamond_sutra: {
      title: '『金剛般若経』のやさしい解説',
      subtitle: '過去の後悔や未来の不安を断ち、どこにも執われない澄んだ心を開きます',
    },
    guide_qingjing_jing: {
      title: '『清静経』のやさしい解説',
      subtitle: '午後の欲求を少し減らすことで、本来の澄みきった明晰さが輝く理由を解きます',
    },
    guide_xinyin_miaojing: {
      title: '『高上玉皇心印妙経』の解説',
      subtitle: '外の刺激に頼らず、内なる神・気・精を静かに養い育てる道家の教えです',
    },
    guide_yinfu_jing: {
      title: '『黄帝陰符経』の解説',
      subtitle: '体のリズムに逆らわず、食と休息を自然の循環に合わせる知恵をひもときます',
    },
    guide_taishang_ganying: {
      title: '『太上感応篇』のやさしい解説',
      subtitle: '日々の思いやりと心のあり方が、そのまま心身の軽やかさへ響き返る理を説きます',
    },
    guide_cantongqi_classic: {
      title: '『周易参同契』のやさしい解説',
      subtitle: '古来の火候リズムから「進むべき刻」と「静かに養う刻」を見極めます',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: '『荘子・逍遥遊』の解説',
      subtitle: '大空の視点へ意識を広げ、体重や小さな悩みを軽やかに手放していきます',
    },
    guide_daode_jing: {
      title: '『道徳経』要旨のやさしい解説',
      subtitle: '足し算ではなく引き算の哲学で、暮らしに余白とみずみずしさを取り戻します',
    },
    bedtime_emptiness: {
      title: '枕元の夜話 1・昼の出来事を外へ預ける',
      subtitle: 'あごや肩の力を抜いて、深い回復の眠りへと穏やかに切り替えます',
    },
    bedtime_breath_tide: {
      title: '枕元の夜話 2・夜の潮と呼吸に委ねる',
      subtitle: '細長く穏やかな呼気と温かいお腹への意識で、就寝前のざわめきを溶かします',
    },
    bedtime_wuwei_rest: {
      title: '枕元の夜話 3・今宵は何も証明しなくてよい',
      subtitle: '完璧主義と自己批判を手放し、副交感神経の深い安らぎをひらきます',
    },
    bedtime_release_day: {
      title: '枕元の夜話 4・お腹を休め、朝の澄みきりへ',
      subtitle: '夜の消化をいたわりながら、爽やかな翌朝の目覚めを迎える静かな瞑想です',
    },
  },
  ko: {
    guide_amitabha_chant: {
      title: '나무아미타불 명호 해설',
      subtitle: '오후 단식 중 일어나는 분주한 생각을 여섯 음절의 울림으로 가라앉히는 법',
    },
    guide_guanyin_chant: {
      title: '관세음보살 명호 해설',
      subtitle: '자비로운 마음을 내면으로 돌려 식탐과 조급함을 부드럽게 누그러뜨립니다',
    },
    guide_heart_sutra: {
      title: '반야심경 쉬운 해설',
      subtitle: '맑은 물 위를 스치는 구름처럼 감각이 흘러가는 밝은 관조의 지혜를 익힙니다',
    },
    guide_dabei_zhou: {
      title: '대비주 쉬운 해설',
      subtitle: '끊어지지 않는 호흡과 운율 있는 독송으로 답답한 가슴을 편안히 풉니다',
    },
    guide_amitabha_sutra: {
      title: '불설아미타경 해설',
      subtitle: '이레 동안 이어 온 고요한 정진의 힘을 일상의 평온함으로 바꾸어 줍니다',
    },
    guide_pumenpin: {
      title: '관세음보살 보문품 해설',
      subtitle: '가정과 일터의 분주한 소란 속에서도 밀물처럼 한결같은 평정을 기릅니다',
    },
    guide_ear_organ_sutra: {
      title: '능엄경 이근원통장 해설',
      subtitle: '소리를 따라가지 않고 소리를 듣는 고요한 자각 자체에 머무는 옛 수행법입니다',
    },
    guide_puxian_xingyuan: {
      title: '보현행원품 쉬운 해설',
      subtitle: '높은 발원을 매일 반복할 수 있는 작고 따뜻한 실천과 꾸준함으로 이끕니다',
    },
    guide_xinxin_ming: {
      title: '신심명 쉬운 해설',
      subtitle: '단식이 편하다 힘들다 나누는 마음속 분별을 내려놓고 편안히 머뭅니다',
    },
    guide_zhengdao_ge: {
      title: '영가증도가 쉬운 해설',
      subtitle: '생각과 싸우거나 특별한 경지를 쫓지 않고도 깨어 있는 자연스러운 알아차림',
    },
    guide_diamond_sutra: {
      title: '금강반야바라밀경 해설',
      subtitle: '지나간 후회와 다가올 걱정을 끊어 내고 어디에도 머물지 않는 맑은 마음을 엽니다',
    },
    guide_qingjing_jing: {
      title: '태상청정경 쉬운 해설',
      subtitle: '오후의 불필요한 욕구를 비울수록 마음 본연의 맑은 빛이 드러나는 이치입니다',
    },
    guide_xinyin_miaojing: {
      title: '고상옥황심인묘경 해설',
      subtitle: '외부 자극이 아닌 내면의 정기와 호흡, 맑은 정신을 고요히 기르는 도가의 비결',
    },
    guide_yinfu_jing: {
      title: '황제음부경 쉬운 해설',
      subtitle: '생체 리듬과 맞서지 않고 식사와 휴식을 자연의 순환에 자연스럽게 맞춥니다',
    },
    guide_taishang_ganying: {
      title: '태상감응편 쉬운 해설',
      subtitle: '날마다 품는 선한 생각과 배려가 어떻게 몸과 마음의 편안함으로 돌아오는지 살핍니다',
    },
    guide_cantongqi_classic: {
      title: '주역참동계 쉬운 해설',
      subtitle: '전통 화후 순환을 통해 언제 나아가고 언제 물러나 쉬어야 하는지 가늠합니다',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: '장자 소요유 쉬운 해설',
      subtitle: '드넓은 하늘의 시야로 마음을 열어 사소한 체중과 일상의 근심을 녹여 냅니다',
    },
    guide_daode_jing: {
      title: '도덕경 핵심 구절 해설',
      subtitle: '채움보다 비움을 택하는 노자의 지혜로 삶에 맑은 여백과 활력을 되찾습니다',
    },
    bedtime_emptiness: {
      title: '잠들기 전 이야기 1 · 낮의 일 문밖에 두기',
      subtitle: '턱과 어깨의 힘을 풀고 깊은 회복의 잠으로 부드럽게 건너갑니다',
    },
    bedtime_breath_tide: {
      title: '잠들기 전 이야기 2 · 밤바다 파도처럼 쉬기',
      subtitle: '길고 고른 날숨과 따뜻한 아랫배의 자각으로 잠자리 뒤척임을 가라앉힙니다',
    },
    bedtime_wuwei_rest: {
      title: '잠들기 전 이야기 3 · 오늘 밤은 증명할 게 없다',
      subtitle: '완벽주의와 자기 판단을 내려놓아 깊은 부교감 회복이 자연스레 깨어납니다',
    },
    bedtime_release_day: {
      title: '잠들기 전 이야기 4 · 비운 속과 맑은 새벽',
      subtitle: '가벼운 저녁 소화를 예우하며 상쾌한 아침 정신으로 이어지는 평온한 명상입니다',
    },
  },
  fr: {
    guide_amitabha_chant: {
      title: 'Guide clair du Nom d’Amitabha',
      subtitle: 'Comment six syllabes paisibles apaisent les pensées lors du jeûne de l’après-midi',
    },
    guide_guanyin_chant: {
      title: 'Guide clair du Chant de Guanyin',
      subtitle: 'Tourner la compassion vers soi pour adoucir envies et irritabilité',
    },
    guide_heart_sutra: {
      title: 'Guide clair du Sutra du Cœur',
      subtitle: 'Comprendre l’observation limpide : les sensations passent comme des nuages sur l’eau',
    },
    guide_dabei_zhou: {
      title: 'Guide du Mantra de Grande Compassion',
      subtitle: 'Libérer les tensions thoraciques grâce à un souffle rythmé continu',
    },
    guide_amitabha_sutra: {
      title: 'Guide clair du Sutra d’Amitabha',
      subtitle: 'Transformer sept jours de régularité contemplative en sérénité durable',
    },
    guide_pumenpin: {
      title: 'Guide du Sutra Porte Universelle',
      subtitle: 'Cultiver une stabilité semblable aux marées au cœur de la vie familiale et pro',
    },
    guide_ear_organ_sutra: {
      title: 'Guide de l’Écoute Intérieure Shurangama',
      subtitle: 'La méthode ancienne : reposer dans la conscience silencieuse qui écoute',
    },
    guide_puxian_xingyuan: {
      title: 'Guide des Vœux de Samantabhadra',
      subtitle: 'Traduire de nobles élans en gestes simples et persévérance bienveillante',
    },
    guide_xinxin_ming: {
      title: 'Guide du Chant de Confiance en l’Esprit',
      subtitle: 'Lâcher le tri intérieur entre ce qui semble facile ou difficile durant le jeûne',
    },
    guide_zhengdao_ge: {
      title: 'Guide du Chant de l’Éveil',
      subtitle: 'Présence sans effort : cesser de lutter contre les pensées ou de courir après des états',
    },
    guide_diamond_sutra: {
      title: 'Guide clair du Sutra du Diamant',
      subtitle: 'Couper regrets passés et soucis futurs : éveiller un esprit clair et libre',
    },
    guide_qingjing_jing: {
      title: 'Guide du Sutra Taoïste Qingjing',
      subtitle: 'Pourquoi alléger ses désirs en soirée révèle naturellement la clarté mentale',
    },
    guide_xinyin_miaojing: {
      title: 'Guide du Xinyin Miaojing (Sceau de l’Esprit)',
      subtitle: 'Nourrir souffle, esprit et vitalité de l’intérieur plutôt que par des excitants',
    },
    guide_yinfu_jing: {
      title: 'Guide du Yinfu Jing de l’Empereur Jaune',
      subtitle: 'Accorder repas et repos au rythme circadien naturel sans forcer le corps',
    },
    guide_taishang_ganying: {
      title: 'Guide du Traité Taishang Ganying',
      subtitle: 'Comment la bienveillance quotidienne résonne en détente physique et stabilité',
    },
    guide_cantongqi_classic: {
      title: 'Guide du Classique Cantongqi',
      subtitle: 'Comprendre les cycles traditionnels du feu intérieur : quand agir et quand reposer',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Guide du Vol Libre de Zhuangzi',
      subtitle: 'Élargir le regard vers le grand ciel pour dissiper les petits tracas quotidiens',
    },
    guide_daode_jing: {
      title: 'Guide clair du Dao De Jing',
      subtitle: 'Moins d’encombrement, plus de clarté : l’art de soustraire selon Laozi',
    },
    bedtime_emptiness: {
      title: 'Veillée Zen 1 · Laisser la journée au seuil',
      subtitle: 'Desserrez mâchoires et épaules pour glisser doucement vers un sommeil profond',
    },
    bedtime_breath_tide: {
      title: 'Veillée Zen 2 · Repos au rythme des marées',
      subtitle: 'Longue expiration et tiédeur abdominale pour apaiser l’agitation nocturne',
    },
    bedtime_wuwei_rest: {
      title: 'Veillée Zen 3 · Rien à prouver cette nuit',
      subtitle: 'Relâcher perfectionnisme et jugement pour activer la récupération nocturne',
    },
    bedtime_release_day: {
      title: 'Veillée Zen 4 · Ventre léger, aube limpide',
      subtitle: 'Une douce contemplation qui honore une digestion sereine et un réveil lucide',
    },
  },
  de: {
    guide_amitabha_chant: {
      title: 'Klarer Leitfaden: Amitabha-Anrufung',
      subtitle: 'Wie sechs ruhige Silben kreisende Gedanken während des Nachmittagsfastens glätten',
    },
    guide_guanyin_chant: {
      title: 'Klarer Leitfaden: Guanyin-Gesang',
      subtitle: 'Mitgefühl nach innen richten, damit Verlangen und Gereiztheit sanft abklingen',
    },
    guide_heart_sutra: {
      title: 'Klarer Leitfaden: Herz-Sutra',
      subtitle: 'Strahlende Betrachtung verstehen: Empfindungen ziehen wie Wolken über klares Wasser',
    },
    guide_dabei_zhou: {
      title: 'Leitfaden: Mantra des Großen Mitgefühls',
      subtitle: 'Enge in der Brust durch ununterbrochenes, rhythmisches Atmen und Rezitieren lösen',
    },
    guide_amitabha_sutra: {
      title: 'Klarer Leitfaden: Amitabha-Sutra',
      subtitle: 'Sieben Tage besonnener Beständigkeit in ruhige Alltagskraft verwandeln',
    },
    guide_pumenpin: {
      title: 'Leitfaden: Universales Tor-Sutra',
      subtitle: 'Gezeitenhafte Ruhe inmitten von Familie und Berufsalltag kultivieren',
    },
    guide_ear_organ_sutra: {
      title: 'Leitfaden: Shurangama-Hörachtsamkeit',
      subtitle: 'Die alte Methode des inneren Lauschens: im stillen Gewahrsein selbst ruhen',
    },
    guide_puxian_xingyuan: {
      title: 'Leitfaden: Gelübde Samantabhadras',
      subtitle: 'Hohe Vorsätze in wiederholbare kleine Alltagsschritte und sanfte Ausdauer umsetzen',
    },
    guide_xinxin_ming: {
      title: 'Leitfaden: Lied vom Vertrauen in den Geist',
      subtitle: 'Das innere Wählen loslassen, ob ein Fastentag leicht oder schwer wirkt',
    },
    guide_zhengdao_ge: {
      title: 'Leitfaden: Gesang der Verwirklichung',
      subtitle: 'Mühelose Wachheit: weder mit Gedanken kämpfen noch Spitzenzuständen nachjagen',
    },
    guide_diamond_sutra: {
      title: 'Klarer Leitfaden: Diamant-Sutra',
      subtitle: 'Alte Reue und Zukunftssorgen durchtrennen für einen freien, wachen Geist',
    },
    guide_qingjing_jing: {
      title: 'Leitfaden: Daoistisches Qingjing Jing',
      subtitle: 'Warum weniger Reize am späten Nachmittag natürliche geistige Helle zurückbringen',
    },
    guide_xinyin_miaojing: {
      title: 'Leitfaden: Xinyin Miaojing (Geistsiegel)',
      subtitle: 'Geist, Atem und Lebenskraft von innen nähren statt auf äußere Reize zu setzen',
    },
    guide_yinfu_jing: {
      title: 'Leitfaden: Yinfu Jing des Gelben Kaisers',
      subtitle: 'Essen und Ruhe an den zirkadianen Biorhythmus anpassen statt gegen den Körper zu arbeiten',
    },
    guide_taishang_ganying: {
      title: 'Leitfaden: Taishang Ganying Pian',
      subtitle: 'Wie tägliche Haltung und Güte als körperliche Leichtigkeit widerhallen',
    },
    guide_cantongqi_classic: {
      title: 'Leitfaden: Cantongqi-Alchemie-Klassiker',
      subtitle: 'Traditionelle Feuerzyklen verstehen: wann Aktivität und wann Sammlung ansteht',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Leitfaden: Zhuangzis Freier Flug',
      subtitle: 'Den Blick auf den weiten Himmel öffnen, sodass kleine Sorgen sich auflösen',
    },
    guide_daode_jing: {
      title: 'Klarer Leitfaden: Dao De Jing',
      subtitle: 'Weniger Ballast, mehr Klarheit: wie Laozis Philosophie des Weglassens belebt',
    },
    bedtime_emptiness: {
      title: 'Abendgespräch 1 · Den Tag vor der Tür lassen',
      subtitle: 'Kiefer lockern, Schultern senken und ruhig in erholsamen Schlaf hinübergleiten',
    },
    bedtime_breath_tide: {
      title: 'Abendgespräch 2 · Ruhen wie Nachtgezeiten',
      subtitle: 'Langes ruhiges Ausatmen und Bauchgefühl lösen abendliche Unruhe auf',
    },
    bedtime_wuwei_rest: {
      title: 'Abendgespräch 3 · Heute nichts beweisen müssen',
      subtitle: 'Perfektionismus und Selbstkritik lösen, damit tiefe nächtliche Erholung einsetzt',
    },
    bedtime_release_day: {
      title: 'Abendgespräch 4 · Leichter Bauch, klarer Morgen',
      subtitle: 'Eine sanfte Meditation für entlastete Abendverdauung und frische Morgenklarheit',
    },
  },
  pt: {
    guide_amitabha_chant: {
      title: 'Guia claro do Nome de Amitabha',
      subtitle: 'Como seis sílabas calmas serenam pensamentos acelerados durante o jejum da tarde',
    },
    guide_guanyin_chant: {
      title: 'Guia claro do Canto de Guanyin',
      subtitle: 'Voltar a compaixão para dentro e suavizar desejos e irritação naturalmente',
    },
    guide_heart_sutra: {
      title: 'Guia claro do Sutra do Coração',
      subtitle: 'Compreender a observação luminosa: sensações passam como nuvens sobre a água limpa',
    },
    guide_dabei_zhou: {
      title: 'Guia do Mantra da Grande Compaixão',
      subtitle: 'Desbloquear a tensão no peito com respiração rítmica contínua',
    },
    guide_amitabha_sutra: {
      title: 'Guia claro do Sutra de Amitabha',
      subtitle: 'Transformar sete dias de constância contemplativa em serenidade diária',
    },
    guide_pumenpin: {
      title: 'Guia do Capítulo Porta Universal',
      subtitle: 'Cultivar firmeza como maré calma entre a vida familiar e o trabalho',
    },
    guide_ear_organ_sutra: {
      title: 'Guia da Escuta Interior Shurangama',
      subtitle: 'O antigo método da escuta interna: repousar na consciência serena que ouve',
    },
    guide_puxian_xingyuan: {
      title: 'Guia dos Votos de Samantabhadra',
      subtitle: 'Converter grandes ideais em gestos diários simples e constância gentil',
    },
    guide_xinxin_ming: {
      title: 'Guia do Poema Fé na Mente',
      subtitle: 'Soltar a preferência interna sobre se o jejum parece fácil ou difícil',
    },
    guide_zhengdao_ge: {
      title: 'Guia do Canto da Iluminação',
      subtitle: 'Lucidez sem esforço: parar de brigar com pensamentos ou perseguir estados',
    },
    guide_diamond_sutra: {
      title: 'Guia claro do Sutra do Diamante',
      subtitle: 'Cortar remorsos passados e receios futuros: despertar mente livre e clara',
    },
    guide_qingjing_jing: {
      title: 'Guia do Sutra Taoísta Qingjing',
      subtitle: 'Por que simplificar desejos à tarde faz brilhar a clareza mental natural',
    },
    guide_xinyin_miaojing: {
      title: 'Guia do Xinyin Miaojing (Selo da Mente)',
      subtitle: 'Nutrir espírito, sopro e vitalidade por dentro em vez de estímulos externos',
    },
    guide_yinfu_jing: {
      title: 'Guia do Yinfu Jing do Imperador Amarelo',
      subtitle: 'Alinhar refeições e descanso ao ritmo circadiano sem lutar contra o corpo',
    },
    guide_taishang_ganying: {
      title: 'Guia do Tratado Taishang Ganying',
      subtitle: 'Como pensamentos gentis e gentileza diária ecoam em leveza física',
    },
    guide_cantongqi_classic: {
      title: 'Guia do Clássico Cantongqi',
      subtitle: 'Compreender os ciclos tradicionais do fogo interior: quando agir e descansar',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Guia do Voo Livre de Zhuangzi',
      subtitle: 'Ampliar o olhar para o céu imenso e dissolver pequenas inquietações',
    },
    guide_daode_jing: {
      title: 'Guia claro do Dao De Jing',
      subtitle: 'Menos excesso, mais lucidez: como a filosofia de subtrair renova a vida',
    },
    bedtime_emptiness: {
      title: 'Conversa Noturna 1 · Deixar o dia lá fora',
      subtitle: 'Solte maxilar e ombros e deslize suavemente para um sono reparador',
    },
    bedtime_breath_tide: {
      title: 'Conversa Noturna 2 · Repousar como maré',
      subtitle: 'Expiração longa e consciência abdominal morna para acalmar a noite',
    },
    bedtime_wuwei_rest: {
      title: 'Conversa Noturna 3 · Nada a provar hoje',
      subtitle: 'Soltar perfeccionismo e autocobrança para ativar o repouso profundo',
    },
    bedtime_release_day: {
      title: 'Conversa Noturna 4 · Ventre leve, manhã clara',
      subtitle: 'Meditação suave que honra a digestão leve e um despertar renovado',
    },
  },
  it: {
    guide_amitabha_chant: {
      title: 'Guida chiara al Nome di Amitabha',
      subtitle: 'Come sei sillabe calme placano i pensieri veloci durante il digiuno serale',
    },
    guide_guanyin_chant: {
      title: 'Guida chiara al Canto di Guanyin',
      subtitle: 'Rivolgere la compassione dentro di sé per sciogliere voglie e irritabilità',
    },
    guide_heart_sutra: {
      title: 'Guida chiara al Sutra del Cuore',
      subtitle: 'Comprendere l’osservazione limpida: le sensazioni passano come nuvole sull’acqua',
    },
    guide_dabei_zhou: {
      title: 'Guida al Mantra della Grande Compassione',
      subtitle: 'Sciogliere la tensione al petto con respiro ritmico e recitazione fluida',
    },
    guide_amitabha_sutra: {
      title: 'Guida chiara al Sutra di Amitabha',
      subtitle: 'Trasformare sette giorni di pratica costante in calma quotidiana stabile',
    },
    guide_pumenpin: {
      title: 'Guida al Sutra Porta Universale',
      subtitle: 'Coltivare stabilità come marea serena tra casa e lavoro',
    },
    guide_ear_organ_sutra: {
      title: 'Guida all’Ascolto Interiore Shurangama',
      subtitle: 'L’antico metodo dell’ascolto profondo: riposare nella presenza che ascolta',
    },
    guide_puxian_xingyuan: {
      title: 'Guida ai Voti di Samantabhadra',
      subtitle: 'Tradurre nobili propositi in gesti quotidiani ripetibili e costanza gentile',
    },
    guide_xinxin_ming: {
      title: 'Guida al Poema Fede nella Mente',
      subtitle: 'Lasciar andare il giudizio interiore su quanto il digiuno sembri facile o duro',
    },
    guide_zhengdao_ge: {
      title: 'Guida al Canto del Risveglio',
      subtitle: 'Presenza naturale: smettere di combattere i pensieri o inseguire stati speciali',
    },
    guide_diamond_sutra: {
      title: 'Guida chiara al Sutra del Diamante',
      subtitle: 'Recidere rimpianti e timori futuri per risvegliare una mente limpida e libera',
    },
    guide_qingjing_jing: {
      title: 'Guida al Sutra Taoista Qingjing',
      subtitle: 'Perché ridurre i desideri del tardo pomeriggio fa splendere la lucidità mentale',
    },
    guide_xinyin_miaojing: {
      title: 'Guida allo Xinyin Miaojing (Sigillo Mentale)',
      subtitle: 'Nutrire spirito, respiro e vitalità dall’interno anziché con stimoli esterni',
    },
    guide_yinfu_jing: {
      title: 'Guida allo Yinfu Jing dell’Imperatore Giallo',
      subtitle: 'Allineare pasti e riposo al ciclo circadiano invece di opporsi alla biologia',
    },
    guide_taishang_ganying: {
      title: 'Guida al Trattato Taishang Ganying',
      subtitle: 'Come i pensieri gentili di ogni giorno risuonano in benessere e calma fisica',
    },
    guide_cantongqi_classic: {
      title: 'Guida al Classico Cantongqi',
      subtitle: 'Comprendere i cicli tradizionali del fuoco interiore: quando agire e riposare',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Guida al Volo Libero di Zhuangzi',
      subtitle: 'Allargare lo sguardo al cielo vasto perché le piccole ansie si dissolvano',
    },
    guide_daode_jing: {
      title: 'Guida chiara al Dao De Jing',
      subtitle: 'Meno rumore, più lucidità: come l’arte del sottrarre secondo Laozi rinnova',
    },
    bedtime_emptiness: {
      title: 'Parole della Sera 1 · Lasciare fuori il giorno',
      subtitle: 'Rilassa mandibola e spalle e scivola dolcemente verso un sonno ristoratore',
    },
    bedtime_breath_tide: {
      title: 'Parole della Sera 2 · Riposo come marea',
      subtitle: 'Espirazione lenta e calore addominale per sciogliere l’irrequietezza serale',
    },
    bedtime_wuwei_rest: {
      title: 'Parole della Sera 3 · Nulla da dimostrare stasera',
      subtitle: 'Sciogliere perfezionismo e giudizio per attivare la calma parasimpatica',
    },
    bedtime_release_day: {
      title: 'Parole della Sera 4 · Ventre leggero, alba chiara',
      subtitle: 'Una meditazione dolce che onora una digestione leggera e un mattino lucido',
    },
  },
  ru: {
    guide_amitabha_chant: {
      title: 'Простое пояснение к Имени Амитабхи',
      subtitle: 'Как шесть спокойных слогов успокаивают поток мыслей во время вечернего поста',
    },
    guide_guanyin_chant: {
      title: 'Простое пояснение к Пению Гуаньинь',
      subtitle: 'Направить сострадание внутрь себя, чтобы тяга к еде и раздражение утихли',
    },
    guide_heart_sutra: {
      title: 'Простое пояснение к Сутре Сердца',
      subtitle: 'Искусство ясного созерцания: ощущения проплывают, как облака над чистой водой',
    },
    guide_dabei_zhou: {
      title: 'Пояснение к Мантре Великого Сострадания',
      subtitle: 'Снять напряжение в груди благодаря ровному, непрерывному ритму дыхания и чтения',
    },
    guide_amitabha_sutra: {
      title: 'Простое пояснение к Сутре Амитабхи',
      subtitle: 'Превратить семь дней спокойной практики в устойчивое внутреннее равновесие',
    },
    guide_pumenpin: {
      title: 'Пояснение к Главе Всеобщих Врат',
      subtitle: 'Взращивать устойчивость морского прилива среди домашних и рабочих забот',
    },
    guide_ear_organ_sutra: {
      title: 'Пояснение к Слушанию Шурангамы',
      subtitle: 'Древний метод внутреннего слуха: опираться на тихое осознавание, которое слышит',
    },
    guide_puxian_xingyuan: {
      title: 'Пояснение к Обетам Самантабхадры',
      subtitle: 'Перевести высокие устремления в простые ежедневные шаги и мягкое постоянство',
    },
    guide_xinxin_ming: {
      title: 'Пояснение к Песни Веры в Ум (Синьсиньмин)',
      subtitle: 'Отпустить внутреннее деление на «лёгкий» или «тяжёлый» день поста',
    },
    guide_zhengdao_ge: {
      title: 'Пояснение к Песне Пробуждения (Чжэндаогэ)',
      subtitle: 'Естественная ясность без борьбы с мыслями и погони за особыми состояниями',
    },
    guide_diamond_sutra: {
      title: 'Простое пояснение к Алмазной Сутре',
      subtitle: 'Отсечь прошлые сожаления и будущие тревоги, пробуждая ясный и свободный ум',
    },
    guide_qingjing_jing: {
      title: 'Пояснение к Даосской Сутре Цинцзин',
      subtitle: 'Почему умеренность во второй половине дня возвращает природную ясность сознания',
    },
    guide_xinyin_miaojing: {
      title: 'Пояснение к Синьинь Мяоцзин (Печать Сердца)',
      subtitle: 'Питать дух, дыхание и жизненную силу изнутри, а не внешними стимуляторами',
    },
    guide_yinfu_jing: {
      title: 'Пояснение к Иньфуцзин Жёлтого Императора',
      subtitle: 'Согласовать питание и сон с природным циркадным ритмом без насилия над телом',
    },
    guide_taishang_ganying: {
      title: 'Пояснение к Трактату Тайшан Ганьин Пянь',
      subtitle: 'Как доброта и чистота мыслей откликаются телесной лёгкостью и покоем',
    },
    guide_cantongqi_classic: {
      title: 'Пояснение к классике Цаньтунци',
      subtitle: 'Понимание древних циклов огня: когда действовать, а когда бережно отдыхать',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Пояснение к «Свободному парению» Чжуанцзы',
      subtitle: 'Подняться на высоту широкого неба, чтобы мелкие тревоги легко растворились',
    },
    guide_daode_jing: {
      title: 'Простое пояснение к Дао Дэ Цзин',
      subtitle: 'Меньше лишнего — больше ясности: философия убавления Лао-цзы обновляет жизнь',
    },
    bedtime_emptiness: {
      title: 'Вечерняя беседа 1 · Оставить день за порогом',
      subtitle: 'Расслабьте челюсть и плечи, мягко переходя к глубокому восстановительному сну',
    },
    bedtime_breath_tide: {
      title: 'Вечерняя беседа 2 · Покой ночного прилива',
      subtitle: 'Долгий плавный выдох и тёплое ощущение живота снимают вечернее беспокойство',
    },
    bedtime_wuwei_rest: {
      title: 'Вечерняя беседа 3 · Нечего доказывать этой ночью',
      subtitle: 'Отпустите перфекционизм и самокритику, чтобы включилось глубокое восстановление',
    },
    bedtime_release_day: {
      title: 'Вечерняя беседа 4 · Лёгкий ужин — ясное утро',
      subtitle: 'Мягкая медитация, дарящая покой лёгкому пищеварению и бодрость на рассвете',
    },
  },
  ar: {
    guide_amitabha_chant: {
      title: 'شرح مبسط لذكر أميتابها',
      subtitle: 'كيف تهدّئ ست مقاطع هادئة تسارع الأفكار خلال صيام المساء',
    },
    guide_guanyin_chant: {
      title: 'شرح مبسط لذكر غوانيين',
      subtitle: 'توجيه الرحمة نحو الداخل لتخفيف الرغبة والانفعال بلطف وطبيعية',
    },
    guide_heart_sutra: {
      title: 'شرح مبسط لسوترا القلب',
      subtitle: 'فهم المراقبة الصافية: تمر المشاعر مثل الغيوم فوق ماء صافٍ',
    },
    guide_dabei_zhou: {
      title: 'دليل تعويذة الرحمة الكبرى',
      subtitle: 'تفكيك ضيق الصدر عبر تنفس إيقاعي متصل وتلاوة هادئة',
    },
    guide_amitabha_sutra: {
      title: 'شرح مبسط لسوترا أميتابها',
      subtitle: 'تحويل سبعة أيام من الثبات التأملي إلى سكينة راسخة في اليوم كله',
    },
    guide_pumenpin: {
      title: 'دليل سوترا الباب الكوني',
      subtitle: 'بناء ثبات هادئ كالموج المتزن وسط ضجيج الأسرة والعمل',
    },
    guide_ear_organ_sutra: {
      title: 'دليل الإصغاء الداخلي لشورانغاما',
      subtitle: 'المنهج القديم للسمع الباطني: السكون في الوعي الصامت الذي يصغي',
    },
    guide_puxian_xingyuan: {
      title: 'دليل نذور سامانتابهادرا',
      subtitle: 'تحويل الغايات النبيلة إلى أفعال يومية ميسرة ومثابرة رحيمة',
    },
    guide_xinxin_ming: {
      title: 'دليل قصيدة الثقة في العقل',
      subtitle: 'ترك التصنيف الداخلي بين كون يوم الصيام سهلاً أو شاقاً',
    },
    guide_zhengdao_ge: {
      title: 'دليل نشيد الاستنارة',
      subtitle: 'يقظة بلا تكلّف: توقف عن صراع الأفكار أو ملاحقة حالات خاصة',
    },
    guide_diamond_sutra: {
      title: 'شرح مبسط لسوترا الماس',
      subtitle: 'قطع ندم الماضي وقلق المستقبل لإيقاظ ذهن صافٍ غير متعلق',
    },
    guide_qingjing_jing: {
      title: 'دليل سوترا الطاو تشينغ جينغ',
      subtitle: 'لماذا يعيد تخفيف رغبات المساء صفاء الذهن الفطري وإشراقه',
    },
    guide_xinyin_miaojing: {
      title: 'دليل كتاب ختم القلب (شينين مياوجينغ)',
      subtitle: 'تغذية الروح والنفس والحيوية من الداخل بدلاً من المنبهات الخارجية',
    },
    guide_yinfu_jing: {
      title: 'دليل ينفو جينغ للإمبراطور الأصفر',
      subtitle: 'مواءمة الطعام والنوم مع الإيقاع البيولوجي الطبيعي دون عنت',
    },
    guide_taishang_ganying: {
      title: 'دليل رسالة تايشانغ غانينغ',
      subtitle: 'كيف تنعكس الأفكار الطيبة واللطف اليومي في راحة الجسد وثباته',
    },
    guide_cantongqi_classic: {
      title: 'دليل كلاسيكية تسان تونغ تشي',
      subtitle: 'فهم دورات التوقيت التقليدية: متى نبذل الجهد ومتى نخلد للسكينة',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'دليل التحليق الحر لجوانغ تسي',
      subtitle: 'توسيع الأفق إلى رحابة السماء كي تتلاشى هموم الوزن اليومية',
    },
    guide_daode_jing: {
      title: 'شرح مبسط لكتاب داو دي جينغ',
      subtitle: 'تشوّش أقل ووضوح أكثر: كيف تجدد فلسفة التخلّي لدى لاوتسي حياتك',
    },
    bedtime_emptiness: {
      title: 'حديث المساء 1 · اترك اليوم خارج الباب',
      subtitle: 'أرخِ الفك والكتفين وانتقل بلطف إلى نوم عميق مرمم للطاقة',
    },
    bedtime_breath_tide: {
      title: 'حديث المساء 2 · سكون مثل مدّ الليل',
      subtitle: 'زفير طويل مريح ووعي دافئ بالبطن لتبديد أرق ما قبل النوم',
    },
    bedtime_wuwei_rest: {
      title: 'حديث المساء 3 · لا شيء لإثباته الليلة',
      subtitle: 'تحرر من الكمالية ونقد الذات لتعمل راحة الجهاز العصبي بعمق',
    },
    bedtime_release_day: {
      title: 'حديث المساء 4 · بطن خفيف وفجر نقي',
      subtitle: 'تأمل لطيف يكرّم خفة الهضم الليلي ويمنحك صفاءً منعشاً في الصباح',
    },
  },
  hi: {
    guide_amitabha_chant: {
      title: 'अमिताभ नाम का सरल परिचय',
      subtitle: 'दोपहर के उपवास में चंचल विचारों को छह शांत अक्षरों से कैसे शांत करें',
    },
    guide_guanyin_chant: {
      title: 'गुआनयिन नाम-जप का सरल बोध',
      subtitle: 'करुणा को भीतर मोड़ें ताकि लालसा और चिड़चिड़ापन सहज ही नरम पड़े',
    },
    guide_heart_sutra: {
      title: 'हृदय सूत्र का सरल परिचय',
      subtitle: 'निर्मल साक्षी भाव को समझें: संवेदनाएँ शांत जल पर बादलों सी गुजर जाती हैं',
    },
    guide_dabei_zhou: {
      title: 'महाकरुणा मंत्र मार्गदर्शिका',
      subtitle: 'अविरल लयबद्ध श्वास और पाठ से छाती की जकड़न को सहज खोलें',
    },
    guide_amitabha_sutra: {
      title: 'अमिताभ सूत्र का सरल परिचय',
      subtitle: 'सात दिनों की ध्यान-निरंतरता को रोज़मर्रा की शांत दृढ़ता में बदलें',
    },
    guide_pumenpin: {
      title: 'विश्व-द्वार सूत्र मार्गदर्शिका',
      subtitle: 'परिवार और कार्य के शोर के बीच समुद्र के ज्वार जैसी शांत स्थिरता विकसित करें',
    },
    guide_ear_organ_sutra: {
      title: 'शूरंगम आंतरिक श्रवण बोध',
      subtitle: 'भीतर से सुनने की प्राचीन विधि: उस शांत सजगता में विश्राम जो सुनती है',
    },
    guide_puxian_xingyuan: {
      title: 'समंतभद्र संकल्प मार्गदर्शिका',
      subtitle: 'ऊँचे संकल्पों को रोज़मर्रा के सरल कर्मों और सौम्य निरंतरता में ढालें',
    },
    guide_xinxin_ming: {
      title: 'मन में आस्था (शिनशिन मिंग) बोध',
      subtitle: 'उपवास सरल लगा या कठिन—इस भीतरी चुनाव और भेदभाव को छोड़ दें',
    },
    guide_zhengdao_ge: {
      title: 'प्रबोधन गीत सरल मार्गदर्शिका',
      subtitle: 'अनायास सजगता: विचारों से लड़ना और विशेष अनुभवों का पीछा करना छोड़ें',
    },
    guide_diamond_sutra: {
      title: 'वज्रच्छेदिका सूत्र सरल परिचय',
      subtitle: 'अतीत के पछतावे और भविष्य की चिंता काटकर निर्मल मुक्त मन जगाएँ',
    },
    guide_qingjing_jing: {
      title: 'ताओ चिंगजिंग सूत्र सरल परिचय',
      subtitle: 'तीसरे पहर इच्छाओं को सरल करने से मन का स्वाभाविक तेज क्यों खिलता है',
    },
    guide_xinyin_miaojing: {
      title: 'शिनयिन म्याओजिंग (मन-मुद्रा सूत्र)',
      subtitle: 'बाहरी उत्तेजनाओं के बजाय भीतर से प्राण, श्वास और ऊर्जा का पोषण करें',
    },
    guide_yinfu_jing: {
      title: 'पीत सम्राट यिनफू जिंग परिचय',
      subtitle: 'शरीर से लड़े बिना भोजन और विश्राम को प्राकृतिक जैविक लय के अनुरूप ढालें',
    },
    guide_taishang_ganying: {
      title: 'ताईशांग गानयिंग ग्रंथ परिचय',
      subtitle: 'कैसे रोज़ के सौम्य विचार और दया शरीर में सहज शांति बनकर लौटते हैं',
    },
    guide_cantongqi_classic: {
      title: 'कांटोंगची रसायन शास्त्र परिचय',
      subtitle: 'पारंपरिक अग्नि-चक्र की समझ: कब प्रयास करें और कब शांत विश्राम लें',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'जुआंगज़ी मुक्त विचरण परिचय',
      subtitle: 'विशाल आकाश की दृष्टि से देखें ताकि वजन व छोटे संताप सहज घुल जाएँ',
    },
    guide_daode_jing: {
      title: 'दाओ दे जिंग सार सरल परिचय',
      subtitle: 'कम बोझ, अधिक स्पष्टता: लाओज़ी का घटाव दर्शन जीवन में नई स्फूर्ति लाता है',
    },
    bedtime_emptiness: {
      title: 'रात्रि संवाद 1 · दिन को बाहर छोड़ दें',
      subtitle: 'जबड़े व कंधे ढीले छोड़ें और गहरी विश्रामकारी नींद में सहज उतरें',
    },
    bedtime_breath_tide: {
      title: 'रात्रि संवाद 2 · रात्रि ज्वार सा विश्राम',
      subtitle: 'लंबा शांत उच्छ्वास और गर्म नाभि सजगता से सोने से पहले की बेचैनी घुलती है',
    },
    bedtime_wuwei_rest: {
      title: 'रात्रि संवाद 3 · आज कुछ सिद्ध नहीं करना',
      subtitle: 'पूर्णतावाद और आत्म-निर्णय छोड़कर गहरे विश्राम तंत्र को सक्रिय करें',
    },
    bedtime_release_day: {
      title: 'रात्रि संवाद 4 · हल्का उदर, निर्मल भोर',
      subtitle: 'शाम के हल्के पाचन और ताज़ा प्रभात स्पष्टता का सम्मान करता सौम्य ध्यान',
    },
  },
  th: {
    guide_amitabha_chant: {
      title: 'บทนำพระนามอมิตาภพุทธะอย่างง่าย',
      subtitle: 'หกพยางค์อันสงบช่วยคลายความคิดฟุ้งซ่านระหว่างการงดอาหารช่วงบ่ายได้อย่างไร',
    },
    guide_guanyin_chant: {
      title: 'บทนำพระนามกวนอิมอย่างง่าย',
      subtitle: 'น้อมความเมตตากลับสู่ภายใน เพื่อให้อารมณ์หงุดหงิดและความอยากค่อย ๆ อ่อนลง',
    },
    guide_heart_sutra: {
      title: 'บทนำปรัชญาปารมิตาหฤทัยสูตร',
      subtitle: 'เข้าใจการเฝ้าดูอย่างผ่องใส: ความรู้สึกทั้งหลายผ่านไปดุจเมฆลอยเหนือผิวน้ำใส',
    },
    guide_dabei_zhou: {
      title: 'บทนำมหากรุณาธารณี',
      subtitle: 'คลายความอึดอัดกลางอกด้วยจังหวะการสวดและลมหายใจอันสม่ำเสมอต่อเนื่อง',
    },
    guide_amitabha_sutra: {
      title: 'บทนำอมิตาภสูตรอย่างง่าย',
      subtitle: 'เปลี่ยนความเพียรต่อเนื่องตลอดเจ็ดวันให้เป็นความมั่นคงสงบใจในชีวิตประจำวัน',
    },
    guide_pumenpin: {
      title: 'บทนำสมันตมุขปริวรรต (ประตูรอบทิศ)',
      subtitle: 'บ่มเพาะความสงบนิ่งดุจกระแสน้ำท่ามกลางภาระครอบครัวและการงาน',
    },
    guide_ear_organ_sutra: {
      title: 'บทนำโสตินทรีย์วิสุทธิ์ แห่งศูรางคมสูตร',
      subtitle: 'วิธีสดับภายในแต่โบราณ: พักจิตอยู่กับความตื่นรู้เงียบ ๆ ที่เป็นผู้ได้ยิน',
    },
    guide_puxian_xingyuan: {
      title: 'บทนำมหาปณิธานพระสมันตภัทร',
      subtitle: 'แปรเปลี่ยนปณิธานอันสูงส่งให้เป็นการกระทำเรียบง่ายและความสม่ำเสมออย่างอ่อนโยน',
    },
    guide_xinxin_ming: {
      title: 'บทนำคัมภีร์ศรัทธาในจิต (ซิ่นซินหมิง)',
      subtitle: 'วางการแบ่งแยกภายในว่าวันอดอาหารนั้นง่ายหรือยาก แล้วอยู่กับปัจจุบันอย่างกลมกลืน',
    },
    guide_zhengdao_ge: {
      title: 'บทนำเพลงแห่งการตรัสรู้ (เจิ้งเต้าเกอ)',
      subtitle: 'ตื่นรู้อย่างไร้ความฝืน: หยุดสู้กับความคิดหรือไล่ล่าสภาวะพิเศษใด ๆ',
    },
    guide_diamond_sutra: {
      title: 'บทนำวัชรปรัชญาปารมิตาสูตรอย่างง่าย',
      subtitle: 'ตัดความเสียดายในอดีตและความกังวลในอนาคต เพื่อปลุกจิตอันใสสว่างไร้เครื่องยึด',
    },
    guide_qingjing_jing: {
      title: 'บทนำคัมภีร์เต๋า ชิงจิ้งจิง',
      subtitle: 'เหตุใดการลดความอยากยามบ่ายจึงช่วยให้ความแจ่มใสตามธรรมชาติเปล่งประกาย',
    },
    guide_xinyin_miaojing: {
      title: 'บทนำซินอิ้นเมี่ยวจิง (ตราประทับจิต)',
      subtitle: 'บำรุงจิตวิญญาณ ลมหายใจ และพลังชีวิตจากภายใน แทนสิ่งกระตุ้นจากภายนอก',
    },
    guide_yinfu_jing: {
      title: 'บทนำอินฝูจิง แห่งจักรพรรดิเหลือง',
      subtitle: 'ปรับการกินและการพักผ่อนให้สอดคล้องกับนาฬิกาชีวภาพโดยไม่ฝืนธรรมชาติ',
    },
    guide_taishang_ganying: {
      title: 'บทนำไท่ซ่างกั่นอิ่งเพียน',
      subtitle: 'ความคิดดีและความเมตตาต่อตนเองในแต่ละวันสะท้อนกลับเป็นความเบาสบายกายใจอย่างไร',
    },
    guide_cantongqi_classic: {
      title: 'บทนำคัมภีร์ตันถงชี่อย่างง่าย',
      subtitle: 'เข้าใจวงจรไฟภายในแบบดั้งเดิม: เมื่อใดควรเดินหน้า และเมื่อใดควรพักบำรุง',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'บทนำจวงจื่อ ภาคท่องเที่ยวอันอิสระ',
      subtitle: 'ขยายมุมมองสู่ท้องฟ้ากว้าง เพื่อให้ความกังวลเรื่องตัวเลขน้ำหนักค่อย ๆ คลายสลาย',
    },
    guide_daode_jing: {
      title: 'บทนำเต้าเต๋อจิงอย่างง่าย',
      subtitle: 'ลดสิ่งรกใจ เพิ่มความกระจ่าง: ปรัชญาแห่งการตัดทอนของเล่าจื๊อคืนความสดชื่นให้ชีวิต',
    },
    bedtime_emptiness: {
      title: 'นิทานเซนก่อนนอน 1 · วางเรื่องราวของวันไว้นอกประตู',
      subtitle: 'คลายขากรรไกรและหัวไหล่ แล้วค่อย ๆ ก้าวเข้าสู่การหลับลึกเพื่อฟื้นฟูร่างกาย',
    },
    bedtime_breath_tide: {
      title: 'นิทานเซนก่อนนอน 2 · พักผ่อนดุจคลื่นยามค่ำ',
      subtitle: 'ลมหายใจออกที่ยาวนุ่มนวลและไออุ่นที่หน้าท้องช่วยละลายความว้าวุ่นก่อนนอน',
    },
    bedtime_wuwei_rest: {
      title: 'นิทานเซนก่อนนอน 3 · คืนนี้ไม่ต้องพิสูจน์สิ่งใด',
      subtitle: 'วางความสมบูรณ์แบบและการตัดสินตนเอง เพื่อเปิดระบบฟื้นฟูยามค่ำคืนอย่างล้ำลึก',
    },
    bedtime_release_day: {
      title: 'นิทานเซนก่อนนอน 4 · ท้องเบาใส ยามเช้าแจ่มจรัส',
      subtitle: 'สมาธิอ่อนโยนที่ให้เกียรติการย่อยอาหารยามค่ำอันเบาสบายและเช้าที่สดใส',
    },
  },
  vi: {
    guide_amitabha_chant: {
      title: 'Giảng giải dễ hiểu Hồng Danh A Di Đà',
      subtitle: 'Cách sáu âm tiết lắng dịu xoa tan suy nghĩ dồn dập trong buổi nhịn ăn chiều',
    },
    guide_guanyin_chant: {
      title: 'Giảng giải Hồng Danh Quan Thế Âm',
      subtitle: 'Xoay lòng từ bi vào bên trong để cơn thèm ăn và cáu gắt dịu lại tự nhiên',
    },
    guide_heart_sutra: {
      title: 'Giảng giải dễ hiểu Bát Nhã Tâm Kinh',
      subtitle: 'Hiểu về sự quán chiếu sáng trong: cảm giác trôi qua như mây lướt trên mặt hồ',
    },
    guide_dabei_zhou: {
      title: 'Hướng dẫn Chú Đại Bi',
      subtitle: 'Tháo gỡ cảm giác tức ngực qua nhịp hơi thở đều đặn trong từng câu trì niệm',
    },
    guide_amitabha_sutra: {
      title: 'Giảng giải Kinh Phật Thuyết A Di Đà',
      subtitle: 'Chuyển hóa 7 ngày quán chiếu bền bỉ thành sự điềm tĩnh trong đời sống thường nhật',
    },
    guide_pumenpin: {
      title: 'Hướng dẫn Kinh Phẩm Phổ Môn',
      subtitle: 'Nuôi dưỡng tâm thế vững chãi như thủy triều giữa bộn bề gia đình và công việc',
    },
    guide_ear_organ_sutra: {
      title: 'Hướng dẫn Nhĩ Căn Viên Thông Kinh Lăng Nghiêm',
      subtitle: 'Phương pháp lắng nghe nội tâm cổ xưa: an trú nơi tánh nghe tĩnh lặng',
    },
    guide_puxian_xingyuan: {
      title: 'Hướng dẫn Phẩm Phổ Hiền Hạnh Nguyện',
      subtitle: 'Biến đại nguyện cao đẹp thành những hành động nhỏ lặp lại với lòng kiên trì dịu dàng',
    },
    guide_xinxin_ming: {
      title: 'Hướng dẫn bài Tín Tâm Minh',
      subtitle: 'Buông bỏ sự phân biệt bên trong xem ngày nhịn ăn hôm nay dễ hay khó',
    },
    guide_zhengdao_ge: {
      title: 'Hướng dẫn Chứng Đạo Ca',
      subtitle: 'Tỉnh thức tự nhiên: ngừng đấu tranh với vọng tưởng hay chạy theo cảnh giới',
    },
    guide_diamond_sutra: {
      title: 'Giảng giải dễ hiểu Kinh Kim Cang',
      subtitle: 'Cắt đứt hối tiếc quá khứ và âu lo tương lai: đánh thức tâm sáng không vướng bận',
    },
    guide_qingjing_jing: {
      title: 'Hướng dẫn Đạo gia Thanh Tĩnh Kinh',
      subtitle: 'Vì sao tiết chế mong muốn buổi chiều giúp trí tuệ tự nhiên bừng sáng trở lại',
    },
    guide_xinyin_miaojing: {
      title: 'Hướng dẫn Cao Thượng Ngọc Hoàng Tâm Ấn Diệu Kinh',
      subtitle: 'Nuôi dưỡng tinh, khí, thần từ bên trong thay vì tìm kiếm kích thích bên ngoài',
    },
    guide_yinfu_jing: {
      title: 'Hướng dẫn Hoàng Đế Âm Phù Kinh',
      subtitle: 'Hòa nhịp ăn uống và nghỉ ngơi theo đồng hồ sinh học thay vì chống lại cơ thể',
    },
    guide_taishang_ganying: {
      title: 'Hướng dẫn Thái Thượng Cảm Ứng Thiên',
      subtitle: 'Cách tâm niệm thiện lành và sự tử tế mỗi ngày vang vọng thành thân tâm nhẹ nhàng',
    },
    guide_cantongqi_classic: {
      title: 'Giảng giải kinh điển Chu Dịch Tham Đồng Khế',
      subtitle: 'Hiểu quy luật hỏa hầu cổ truyền: lúc nào nên tiến bước và lúc nào cần tĩnh dưỡng',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Hướng dẫn Trang Tử Tiêu Dao Du',
      subtitle: 'Mở rộng tầm nhìn ra bầu trời bao la để muộn phiền cân nặng tan biến nhẹ tênh',
    },
    guide_daode_jing: {
      title: 'Giảng giải tinh hoa Đạo Đức Kinh',
      subtitle: 'Ít vướng bận, thêm sáng suốt: triết lý bớt đi của Lão Tử làm mới lại cuộc sống',
    },
    bedtime_emptiness: {
      title: 'Chuyện Đêm Thiền 1 · Để chuyện ban ngày ngoài cửa',
      subtitle: 'Thả lỏng quai hàm, buông nhẹ bờ vai và bước êm ái vào giấc ngủ sâu phục hồi',
    },
    bedtime_breath_tide: {
      title: 'Chuyện Đêm Thiền 2 · Nghỉ ngơi như thủy triều đêm',
      subtitle: 'Hơi thở ra dài êm và cảm nhận bụng ấm giúp xua tan trằn trọc trước lúc ngủ',
    },
    bedtime_wuwei_rest: {
      title: 'Chuyện Đêm Thiền 3 · Đêm nay chẳng cần chứng minh điều gì',
      subtitle: 'Buông chủ nghĩa hoàn hảo và tự phán xét để hệ thần kinh phục hồi sâu sắc',
    },
    bedtime_release_day: {
      title: 'Chuyện Đêm Thiền 4 · Bụng nhẹ êm, bình minh sáng rõ',
      subtitle: 'Bài thiền dịu êm trân trọng giấc tiêu hóa nhẹ nhàng và buổi sáng tinh khôi',
    },
  },
  id: {
    guide_amitabha_chant: {
      title: 'Panduan Jelas Lantunan Amitabha',
      subtitle: 'Bagaimana enam suku kata tenang meredakan pikiran riuh saat puasa sore hari',
    },
    guide_guanyin_chant: {
      title: 'Panduan Jelas Lantunan Guanyin',
      subtitle: 'Mengarahkan welas asih ke dalam diri agar keinginan makan dan gelisah melunak',
    },
    guide_heart_sutra: {
      title: 'Panduan Jelas Sutra Hati',
      subtitle: 'Memahami pengamatan jernih: sensasi berlalu bagai awan di atas air bening',
    },
    guide_dabei_zhou: {
      title: 'Panduan Mantra Welas Asih Agung',
      subtitle: 'Mengurai sesak di dada melalui napas berirama yang mengalir tenang tanpa putus',
    },
    guide_amitabha_sutra: {
      title: 'Panduan Jelas Sutra Amitabha',
      subtitle: 'Mengubah ketekunan kontemplasi tujuh hari menjadi ketenangan harian yang kokoh',
    },
    guide_pumenpin: {
      title: 'Panduan Sutra Pintu Semesta',
      subtitle: 'Menumbuhkan keteguhan setenang pasang surut air di tengah kesibukan rumah dan kerja',
    },
    guide_ear_organ_sutra: {
      title: 'Panduan Kesadaran Mendengar Shurangama',
      subtitle: 'Metode kuno mendengar ke dalam: beristirahat pada kesadaran hening yang mendengar',
    },
    guide_puxian_xingyuan: {
      title: 'Panduan Ikrar Kebajikan Samantabhadra',
      subtitle: 'Mengubah niat luhur menjadi tindakan kecil berulang dengan ketekunan lembut',
    },
    guide_xinxin_ming: {
      title: 'Panduan Syair Iman dalam Batin',
      subtitle: 'Melepas pilah-pilih batin apakah hari puasa terasa mudah ataupun terasa berat',
    },
    guide_zhengdao_ge: {
      title: 'Panduan Nyanyian Pencerahan',
      subtitle: 'Kesadaran tanpa paksaan: berhenti melawan pikiran atau mengejar sensasi khusus',
    },
    guide_diamond_sutra: {
      title: 'Panduan Jelas Sutra Intan',
      subtitle: 'Memutus sesal masa lalu dan cemas masa depan demi membangunkan batin yang merdeka',
    },
    guide_qingjing_jing: {
      title: 'Panduan Sutra Tao Qingjing',
      subtitle: 'Mengapa menyederhanakan keinginan di sore hari memancarkan kejernihan akal alami',
    },
    guide_xinyin_miaojing: {
      title: 'Panduan Kitab Segel Batin (Xinyin Miaojing)',
      subtitle: 'Memupuk semangat, napas, dan vitalitas dari dalam diri bukan dari stimulan luar',
    },
    guide_yinfu_jing: {
      title: 'Panduan Yinfu Jing Kaisar Kuning',
      subtitle: 'Menyelaraskan jam makan dan istirahat dengan ritme sirkadian tanpa memaksa tubuh',
    },
    guide_taishang_ganying: {
      title: 'Panduan Risalah Taishang Ganying',
      subtitle: 'Bagaimana pikiran jernih dan kebaikan diri bergema menjadi kelegaan fisik',
    },
    guide_cantongqi_classic: {
      title: 'Panduan Klasik Alkimia Cantongqi',
      subtitle: 'Memahami siklus api alami tradisional: kapan melangkah aktif dan kapan beristirahat',
    },
    guide_zhuangzi_xiaoyaoyou: {
      title: 'Panduan Pengembaraan Bebas Zhuangzi',
      subtitle: 'Memperluas pandangan ke langit luas agar kecemasan angka timbangan cepat larut',
    },
    guide_daode_jing: {
      title: 'Panduan Jelas Intisari Dao De Jing',
      subtitle: 'Lebih sedikit beban, lebih banyak kejernihan: filosofi pengurangan Laozi menyegarkan',
    },
    bedtime_emptiness: {
      title: 'Obrolan Malam 1 · Tinggalkan hari di luar pintu',
      subtitle: 'Kendurkan rahang dan bahu lalu meluncur perlahan menuju tidur pemulihan nyenyak',
    },
    bedtime_breath_tide: {
      title: 'Obrolan Malam 2 · Istirahat bagai pasang malam',
      subtitle: 'Embusan napas panjang dan kesadaran perut hangat mencairkan gelisah menjelang tidur',
    },
    bedtime_wuwei_rest: {
      title: 'Obrolan Malam 3 · Tak perlu membuktikan apa pun malam ini',
      subtitle: 'Lepaskan perfeksionisme dan penilaian diri agar pemulihan malam bekerja mendalam',
    },
    bedtime_release_day: {
      title: 'Obrolan Malam 4 · Perut ringan, fajar jernih',
      subtitle: 'Meditasi lembut yang menghormati pencernaan malam ringan dan pagi penuh kesegaran',
    },
  },
};

function resolveAudioGuideDictLocale(
  language?: string
): AudioGuideExtendedDictLocale | null {
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const norm = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(AUDIO_GUIDE_COPY_I18N, norm)
    ? (norm as AudioGuideExtendedDictLocale)
    : null;
}

/**
 * Localizes any of the 22 Scripture Audio Guides (18 Classic Guides + 4 Bedtime Zen Talks)
 * across all 16 locales + legacy `in-ID` alias, avoiding phrasebook fallback to raw English.
 */
export function localizeScriptureAudioGuide(
  guide: Pick<ScriptureAudioGuide, 'id' | 'titleZh' | 'titleEn' | 'subtitleZh' | 'subtitleEn'>,
  language?: string
): LocalizedAudioGuideCopy {
  if (isTraditionalChineseLanguage(language)) {
    return {
      title: toZhHantAudioGuideText(guide.titleZh),
      subtitle: toZhHantAudioGuideText(guide.subtitleZh),
    };
  }
  if (isChineseLanguage(language)) {
    return {
      title: guide.titleZh,
      subtitle: guide.subtitleZh,
    };
  }
  const dictLoc = resolveAudioGuideDictLocale(language);
  if (dictLoc) {
    const bundle = AUDIO_GUIDE_COPY_I18N[dictLoc];
    if (Object.prototype.hasOwnProperty.call(bundle, guide.id)) {
      return bundle[guide.id];
    }
  }
  return {
    title: guide.titleEn,
    subtitle: guide.subtitleEn,
  };
}
