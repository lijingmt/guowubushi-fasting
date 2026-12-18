import {
  toZhHantPhysiologicalText,
  type PhysiologicalNode,
  type PhysiologicalNodeId,
} from './physiologicalTimeline';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export type PhysiologicalExtendedLocale =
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

export interface LocalizedPhysiologicalNode {
  title: string;
  subtitle: string;
  science: string;
  eastern: string;
  tip: string;
}

export function resolvePhysiologicalExtendedLocale(
  language: string | undefined
): PhysiologicalExtendedLocale | null {
  if (typeof language !== 'string') return null;
  if (isChineseLanguage(language) || isSpanishLanguage(language)) return null;
  const norm = language.trim().toLowerCase().replace(/_/g, '-');
  if (!norm || norm === 'en' || norm.startsWith('en-')) return null;

  if (norm === 'in' || norm.startsWith('in-') || norm === 'id' || norm.startsWith('id-')) {
    return 'id';
  }
  const supported: readonly PhysiologicalExtendedLocale[] = [
    'ja',
    'ko',
    'fr',
    'de',
    'pt',
    'it',
    'ru',
    'ar',
    'hi',
    'th',
    'vi',
  ];
  for (const loc of supported) {
    if (norm === loc || norm.startsWith(`${loc}-`)) {
      return loc;
    }
  }
  return null;
}

export const PHYSIOLOGICAL_NODE_I18N: Record<
  PhysiologicalExtendedLocale,
  Record<PhysiologicalNodeId, LocalizedPhysiologicalNode>
> = {
  ja: {
    '0h': {
      title: '胃腸を休める',
      subtitle: 'ひと息',
      science: '食後血糖値がピークを迎え緩やかに下がり始め、胃腸が消化・吸収に集中します。',
      eastern: '正午過ぎに箸を置き余計な負担を絶つことで、脾胃が健やかに働きます。',
      tip: '白湯や薄いお茶を少しずつ飲み、口の中の余韻をさっぱり整えましょう。',
    },
    '4h': {
      title: 'インスリン低下',
      subtitle: '切替え',
      science: 'インスリン値が基準線へ戻り、脂肪の蓄積を止めて貯蔵エネルギーの活用へ移行します。',
      eastern: '食後の重さが抜け、夕暮れどきがより静かで軽やかに整っていきます。',
      tip: '10分ほどの軽い散歩やストレッチで、夕方の習慣的な空腹感を穏やかに流しましょう。',
    },
    '10h': {
      title: 'グリコーゲン切替',
      subtitle: 'シフト',
      science: '肝臓のグリコーゲンが徐々に消費され、細胞が穏やかに脂肪酸をクリーン燃料に使い始めます。',
      eastern: '清らかな気が上へと巡り、朝の目覚めがいつもより冴えて軽やかに感じられます。',
      tip: '起床後は白湯を一杯。ふらつきを感じるときは無糖のミネラル塩水をひと口補いましょう。',
    },
    '12h': {
      title: '脂質燃焼モード',
      subtitle: '燃え始め',
      science: '脂肪分解が進み穏やかなケトン体が上昇し、安定した集中力と代謝の柔軟性を支えます。',
      eastern: '蓄えられた活力が静かで冴えた日中の明晰さへと転じる、過午蓄清の黄金時間です。',
      tip: '深い集中が要る作業はこの時間帯に。誘惑を感じたら3分間の木魚呼吸ガイドをどうぞ。',
    },
    '16h': {
      title: '深いオートファジー',
      subtitle: '深い再生',
      science: 'オートファジー経路が高まり、古くなった細胞成分をリサイクルして健やかな再生を促します。',
      eastern: '内なる静寂が深まります。復食は温かなたんぱく質と食物繊維で優しく迎えましょう。',
      tip: '断食明けは重い糖質の前に、温かいスープや卵・ヨーグルトなどでそっと胃を慣らしましょう。',
    },
  },
  ko: {
    '0h': {
      title: '소화 휴식',
      subtitle: '차분함',
      science: '식후 혈당이 정점을 지나 서서히 내려가며 위장이 온전히 소화에 집중합니다.',
      eastern: '식사를 멈추면 소화 기운이 무리 없이 제 몫을 마칠 여유가 생깁니다.',
      tip: '따뜻한 물이나 맑은 차를 조금씩 마시며 입안의 잔미를 개운하게 헹구세요.',
    },
    '4h': {
      title: '인슐린 하강',
      subtitle: '전환점',
      science: '인슐린이 기저 수준으로 내려오며 에너지 저장을 멈추고 비축 연료를 열기 시작합니다.',
      eastern: '식후의 무거움이 걷히며 저녁 휴식이 한결 가볍고 고요해집니다.',
      tip: '10분간 가볍게 걷거나 스트레칭으로 이른 습관성 허기를 부드럽게 넘기세요.',
    },
    '10h': {
      title: '글리코겐 전환',
      subtitle: '연료 이동',
      science: '간 글리코겐이 점차 소진되고 세포들이 지방산을 깨끗한 연료로 사용하기 시작합니다.',
      eastern: '맑은 기운이 위로 올라 아침 머리가 평소보다 가볍고 또렷하게 느껴집니다.',
      tip: '아침에 따뜻한 물 한 잔으로 시작하고, 어지러우면 미네랄 소금을 아주 살짝 보충하세요.',
    },
    '12h': {
      title: '지방 연소 모드',
      subtitle: '케톤 상승',
      science: '지방 분해가 빨라지고 완만한 케톤이 올라 안정된 집중력과 대사 유연성을 돕습니다.',
      eastern: '보존된 생기가 비축된 자원을 차분하고 맑은 낮의 집중력으로 바꿉니다.',
      tip: '깊은 몰입이 필요한 일은 이때 처리하고, 유혹이 오면 3분 호흡 명상을 켜 보세요.',
    },
    '16h': {
      title: '깊은 자가포식',
      subtitle: '세포 정화',
      science: '자가포식 경로가 활발해져 낡은 세포 성분을 재활용하고 건강한 재생을 돕습니다.',
      eastern: '내면의 고요가 깊어집니다. 따뜻한 단백질과 식이섬유로 부드럽게 첫 식사를 여세요.',
      tip: '단식을 마칠 때는 무거운 탄수화물 대신 따뜻한 국물이나 달걀, 요거트로 천천히 깨우세요.',
    },
  },
  fr: {
    '0h': {
      title: 'Repos Digestif',
      subtitle: 'Apaisement',
      science: 'La glycémie post-repas atteint son pic puis redescend tandis que l’intestin termine la digestion.',
      eastern: 'Cesser de manger laisse le qi digestif achever son travail sans surcharge.',
      tip: 'Buvez une gorgée d’eau tiède ou de thé léger et rincez les saveurs persistantes.',
    },
    '4h': {
      title: 'Baisse d’Insuline',
      subtitle: 'Bascule',
      science: 'L’insuline revient vers son niveau basal, mettant en pause le stockage et ouvrant les réserves.',
      eastern: 'La lourdeur digestive se dissipe, rendant la soirée plus légère et sereine.',
      tip: 'Marchez 10 minutes tranquillement ou étirez-vous pour lisser les envies d’habitude.',
    },
    '10h': {
      title: 'Relais Glycogène',
      subtitle: 'Mobilisation',
      science: 'Le glycogène hépatique diminue et les cellules puisent davantage dans les acides gras.',
      eastern: 'L’énergie claire s’élève : les matinées paraissent souvent plus nettes et légères.',
      tip: 'Commencez le matin par de l’eau tiède ou une pincée de sel minéral si besoin.',
    },
    '12h': {
      title: 'Mode Combustion',
      subtitle: 'Cétose Douce',
      science: 'La lipolyse s’accélère avec une hausse douce des cétones, soutenant clarté et flexibilité.',
      eastern: 'La vitalité préservée transforme vos réserves en lucidité diurne stable et calme.',
      tip: 'Gardez ce créneau pour le travail profond ; essayez 3 min de respiration guidée en cas d’envie.',
    },
    '16h': {
      title: 'Autophagie Profonde',
      subtitle: 'Renouveau',
      science: 'Les voies d’autophagie s’intensifient pour recycler les composants usés et régénérer.',
      eastern: 'Le calme intérieur s’approfondit. Rompez le jeûne avec protéines tièdes et fibres douces.',
      tip: 'Reprenez doucement avec un bouillon chaud, un œuf ou du yaourt avant les glucides denses.',
    },
  },
  de: {
    '0h': {
      title: 'Verdauungsruhe',
      subtitle: 'Abklingen',
      science: 'Der Blutzucker erreicht nach dem Essen seinen Höchststand und sinkt während der Verdauung ruhig ab.',
      eastern: 'Mit dem Essensstopp vollendet die Verdauungskraft ihre Arbeit ohne neue Last.',
      tip: 'Trinke etwas warmes Wasser oder milden Tee und löse Nachgeschmack sanft auf.',
    },
    '4h': {
      title: 'Insulin-Abfall',
      subtitle: 'Umschalten',
      science: 'Insulin sinkt zurück zur Basislinie, stoppt die Speicherung und öffnet eigene Reserven.',
      eastern: 'Schwere weicht aus der Mitte; der Abend fühlt sich ruhiger und leichter an.',
      tip: 'Ein 10-Minuten-Spaziergang oder sanftes Dehnen glättet frühe Gewohnheitsgelüste.',
    },
    '10h': {
      title: 'Glykogen-Wechsel',
      subtitle: 'Mobilmachung',
      science: 'Leberglykogen nimmt allmählich ab und Zellen nutzen vermehrt Fettsäuren als klaren Brennstoff.',
      eastern: 'Klares Qi steigt auf: Der Morgen fühlt sich oft wacher und beschwingter an.',
      tip: 'Starte morgens mit warmem Wasser oder bei Schwindel mit einer Prise Mineralsalz.',
    },
    '12h': {
      title: 'Fettverbrennung',
      subtitle: 'Keton-Schub',
      science: 'Lipolyse beschleunigt sich bei sanftem Ketonanstieg und fördert klaren Fokus.',
      eastern: 'Bewahrte Lebenskraft wandelt Reserven in ruhige, wache Tagesklarheit um.',
      tip: 'Nutze diese Fokusphase für wichtige Arbeit; bei Appetit helfen 3 Minuten Atemführung.',
    },
    '16h': {
      title: 'Tiefe Autophagie',
      subtitle: 'Zellerneuerung',
      science: 'Autophagie-Prozesse fahren hoch, um verbrauchte Zellbestandteile zu recyceln.',
      eastern: 'Innere Stille vertieft sich. Beende das Fasten sanft mit warmem Eiweiß und Ballaststoffen.',
      tip: 'Starte behutsam mit warmer Brühe, Ei oder Joghurt vor schweren Kohlenhydraten.',
    },
  },
  pt: {
    '0h': {
      title: 'Repouso Digestivo',
      subtitle: 'Assentando',
      science: 'A glicose pós-refeição atinge o pico e começa a cair enquanto o intestino conclui a digestão.',
      eastern: 'Cessar o alimento permite que o qi digestivo complete sua tarefa sem peso extra.',
      tip: 'Beba água morna ou chá suave e limpe o paladar dos sabores restantes.',
    },
    '4h': {
      title: 'Queda de Insulina',
      subtitle: 'Virada',
      science: 'A insulina recua à linha de base, pausando o armazenamento e liberando reservas.',
      eastern: 'O peso digestivo se dissipa, deixando a noite mais calma e leve.',
      tip: 'Faça uma caminhada leve de 10 minutos ou alongue-se para suavizar vontades iniciais.',
    },
    '10h': {
      title: 'Troca de Glicogênio',
      subtitle: 'Mobilizando',
      science: 'O glicogênio hepático reduz gradualmente e as células passam a usar ácidos graxos.',
      eastern: 'O qi límpido ascende; as manhãs costumam parecer mais nítidas e leves.',
      tip: 'Comece a manhã com água morna ou uma pitada de sal mineral se sentir tontura.',
    },
    '12h': {
      title: 'Modo Queima',
      subtitle: 'Cetonas',
      science: 'A lipólise acelera com leve alta de cetonas, favorecendo foco estável e flexibilidade.',
      eastern: 'A vitalidade preservada transforma reservas em lucidez serena durante o dia.',
      tip: 'Use essa janela para trabalho focado; se houver tentação, tente 3 min de respiração guiada.',
    },
    '16h': {
      title: 'Autofagia Profunda',
      subtitle: 'Renovação',
      science: 'Vias de autofagia aumentam para reciclar componentes gastos e apoiar a renovação celular.',
      eastern: 'A quietude interior se aprofunda. Quebre o jejum suavemente com proteína morna e fibras.',
      tip: 'Volte a comer devagar com caldo morno, ovo ou iogurte antes de carboidratos pesados.',
    },
  },
  it: {
    '0h': {
      title: 'Riposo Digestivo',
      subtitle: 'Quiete',
      science: 'La glicemia post-pasto raggiunge il picco e inizia a calare mentre l’intestino digerisce.',
      eastern: 'Fermare il cibo lascia completare il lavoro digestivo senza carico aggiuntivo.',
      tip: 'Sorseggia acqua tiepida o tè leggero per detergere il palato dai sapori residui.',
    },
    '4h': {
      title: 'Calo Insulinico',
      subtitle: 'Svolta',
      science: 'L’insulina torna verso la base, sospendendo l’accumulo e aprendo le riserve.',
      eastern: 'La pesantezza si dissolve, rendendo la sera più serena e leggera.',
      tip: 'Fai 10 minuti di camminata dolce o stretching per placare le voglie d’abitudine.',
    },
    '10h': {
      title: 'Cambio Glicogeno',
      subtitle: 'Attivazione',
      science: 'Il glicogeno epatico cala e le cellule attingono sempre più agli acidi grassi puliti.',
      eastern: 'Il qi limpido sale: le mattine risultano spesso più lucide e leggere.',
      tip: 'Inizia la mattina con acqua tiepida o un pizzico di sale minerale in caso di leggerezza.',
    },
    '12h': {
      title: 'Brucia Grassi',
      subtitle: 'Chetosi',
      science: 'La lipolisi accelera con un lieve rialzo di chetoni, sostenendo lucidità e flessibilità.',
      eastern: 'La vitalità conservata trasforma le riserve in chiarezza diurna stabile.',
      tip: 'Dedica questa fascia al lavoro profondo; se tentato, prova 3 minuti di respiro guidato.',
    },
    '16h': {
      title: 'Autofagia Profonda',
      subtitle: 'Rinnovo',
      science: 'I segnali di autofagia crescono per riciclare componenti cellulari logori e rigenerare.',
      eastern: 'La quiete interiore matura. Interrompi dolcemente con proteine tiepide e fibre.',
      tip: 'Riapri lo stomaco con brodo caldo, uovo o yogurt prima di carboidrati complessi.',
    },
  },
  ru: {
    '0h': {
      title: 'Покой пищеварения',
      subtitle: 'Утихание',
      science: 'Уровень глюкозы после еды достигает пика и плавно снижается, пока кишечник завершает работу.',
      eastern: 'Остановка приёма пищи даёт пищеварительной ци спокойно закончить цикл без перегрузки.',
      tip: 'Сделайте несколько глотков тёплой воды или слабого чая, освежите вкус во рту.',
    },
    '4h': {
      title: 'Спад инсулина',
      subtitle: 'Переключ.',
      science: 'Инсулин возвращается к базовому уровню, отключая запасание и открывая внутренние резервы.',
      eastern: 'Тяжесть пищеварения уходит, и вечер становится спокойнее и легче.',
      tip: 'Пройдитесь 10 минут или мягко потянитесь, чтобы сгладить привычную вечернюю тягу.',
    },
    '10h': {
      title: 'Смена гликогена',
      subtitle: 'Мобилиз.',
      science: 'Запасы гликогена в печени снижаются, и клетки всё активнее используют жирные кислоты.',
      eastern: 'Чистая ци поднимается вверх — утро ощущается заметно яснее и легче.',
      tip: 'Начните утро с тёплой воды или щепотки минеральной соли при лёгкой слабости.',
    },
    '12h': {
      title: 'Режим жиросжигания',
      subtitle: 'Кетоны',
      science: 'Липолиз ускоряется с мягким ростом кетонов, поддерживая ясный фокус и гибкость обмена.',
      eastern: 'Сохранённая энергия превращает резервы в ровную дневную ясность ума.',
      tip: 'Используйте это окно для важной работы; при соблазне включите 3-минутное дыхание.',
    },
    '16h': {
      title: 'Глубокая аутофагия',
      subtitle: 'Обновл.',
      science: 'Пути аутофагии усиливаются, перерабатывая изношенные клеточные структуры для обновления.',
      eastern: 'Внутренняя тишина углубляется. Выходите из поста мягко — с тёплым белком и клетчаткой.',
      tip: 'Сначала выпейте тёплого бульона, съешьте яйцо или йогурт до тяжёлых углеводов.',
    },
  },
  ar: {
    '0h': {
      title: 'راحة الهضم',
      subtitle: 'استقرار',
      science: 'يبلغ سكر الدم ذروته بعد الوجبة ثم يبدأ بالانخفاض الهادئ بينما يتم الهضم الأساسي.',
      eastern: 'التوقف عن الطعام يتيح لطاقة الهضم إتمام عملها دون عبء إضافي.',
      tip: 'ارتشف ماءً دافئاً أو شاياً خفيفاً لتنقية الفم من بقايا النكهات.',
    },
    '4h': {
      title: 'هبوط الإنسولين',
      subtitle: 'تحوّل',
      science: 'يعود الإنسولين إلى مستواه الأساسي، فيتوقف التخزين وتُفتح مخازن الطاقة.',
      eastern: 'يتلاشى ثقل الهضم فيغدو المساء أكثر خفة وسكينة.',
      tip: 'امشِ 10 دقائق بهدوء أو تمطط لتهدئة رغبات العادة المبكرة.',
    },
    '10h': {
      title: 'تحوّل الغلايكوجين',
      subtitle: 'تعبئة',
      science: 'يتناقص مخزون غلايكوجين الكبد وتبدأ الخلايا بالاعتماد المتزايد على الأحماض الدهنية.',
      eastern: 'يرتفع الصفاء الذهني فتبدو الصباحات أكثر إشراقاً وخفة.',
      tip: 'ابدأ صباحك بماء دافئ أو برشة ملح معدني عند الشعور بدوار خفيف.',
    },
    '12h': {
      title: 'وضع حرق الدهون',
      subtitle: 'كيتونات',
      science: 'يتسارع تحلل الدهون مع ارتفاع لطيف في الكيتونات يدعم صفاء الذهن ومرونة الأيض.',
      eastern: 'الحيوية المحفوظة تحول المخزون إلى وضوح نهاري ثابت وهادئ.',
      tip: 'استثمر هذه الفترة للعمل العميق، وجرب تنفساً موجهاً لثلاث دقائق عند الإغراء.',
    },
    '16h': {
      title: 'الالتهام الذاتي العميق',
      subtitle: 'تجدد',
      science: 'تنشط مسارات الالتهام الذاتي لإعادة تدوير المكونات التالفة ودعم تجدد الخلايا.',
      eastern: 'يتعمق السكون الداخلي؛ افطر بلطف على بروتين دافئ وألياف خفيفة.',
      tip: 'اكسر الصيام ببطء بمرق دافئ أو بيض أو زبادي قبل الكربوهيدرات الثقيلة.',
    },
  },
  hi: {
    '0h': {
      title: 'पाचन विश्राम',
      subtitle: 'ठहराव',
      science: 'भोजन के बाद रक्त शर्करा शिखर पर पहुँचकर धीरे-धीरे घटती है और पाचन तंत्र कार्य पूरा करता है।',
      eastern: 'भोजन रोकने से पाचन ऊर्जा बिना अतिरिक्त भार के अपना चक्र शांत रूप से पूरा करती है।',
      tip: 'गुनगुना पानी या हल्की चाय घूँट-घूँट पिएँ और मुँह का स्वाद साफ करें।',
    },
    '4h': {
      title: 'इंसुलिन गिरावट',
      subtitle: 'बदलाव',
      science: 'इंसुलिन आधार स्तर पर लौटता है, वसा संचय रुकता है और संचित ऊर्जा खुलती है।',
      eastern: 'पाचन का भारीपन हटता है जिससे शाम अधिक शांत और हल्की लगती है।',
      tip: 'शुरुआती आदतन भूख शांत करने के लिए 10 मिनट टहलें या हल्का खिंचाव करें।',
    },
    '10h': {
      title: 'ग्लाइकोजन बदलाव',
      subtitle: 'सक्रियण',
      science: 'यकृत ग्लाइकोजन घटने लगता है और कोशिकाएँ स्वच्छ ईंधन के लिए फैटी एसिड चुनती हैं।',
      eastern: 'निर्मल प्राण ऊपर उठता है; सुबह अधिक स्पष्ट और हल्की महसूस होती है।',
      tip: 'सुबह गुनगुने पानी से शुरुआत करें और चक्कर लगे तो चुटकी भर खनिज नमक लें।',
    },
    '12h': {
      title: 'फैट-बर्न मोड',
      subtitle: 'कीटोन स्तर',
      science: 'वसा विघटन तेज़ होता है और हल्के कीटोन बढ़कर स्थिर एकाग्रता व चयापचय लचीलापन देते हैं।',
      eastern: 'संरक्षित जीवन-ऊर्जा संचित भंडार को शांत और स्पष्ट दिन की एकाग्रता में बदलती है।',
      tip: 'गहरे कार्य के लिए यह समय उपयोग करें; लालसा उठे तो 3 मिनट निर्देशित श्वास लें।',
    },
    '16h': {
      title: 'गहन ऑटोफैजी',
      subtitle: 'नवसृजन',
      science: 'कोशिकीय ऑटोफैजी सक्रिय होकर पुराने अवयवों की रीसाइक्लिंग व नवीनीकरण करती है।',
      eastern: 'भीतरी मौन गहराता है। गुनगुने प्रोटीन और हल्के फाइबर से सहज उपवास खोलें।',
      tip: 'भारी कार्ब्स से पहले गर्म सूप, अंडे या दही से धीरे-धीरे उपवास तोड़ें।',
    },
  },
  th: {
    '0h': {
      title: 'พักระบบย่อย',
      subtitle: 'สงบตัว',
      science: 'น้ำตาลหลังมื้ออาหารขึ้นสู่จุดสูงสุดแล้วค่อยๆ ลดลง ขณะลำไส้จัดการการย่อยหลัก',
      eastern: 'การหยุดรับประทานช่วยให้พลังย่อยทำงานจนครบวงจรโดยไม่เพิ่มภาระ',
      tip: 'จิบน้ำอุ่นหรือชาอ่อนๆ แล้วกลั้วปากล้างรสชาติที่ตกค้าง',
    },
    '4h': {
      title: 'อินซูลินลดลง',
      subtitle: 'สลับโหมด',
      science: 'อินซูลินลดกลับสู่ระดับฐาน หยุดการสะสมพลังงานและเริ่มเปิดใช้ทุนสำรอง',
      eastern: 'ความอึดอัดหลังมื้อคลายลง ทำให้ช่วงเย็นเบาสบายและสงบขึ้น',
      tip: 'เดินเบาๆ 10 นาทีหรือยืดเหยียดเพื่อผ่อนคลายความหิวจากความเคยชิน',
    },
    '10h': {
      title: 'สลับไกลโคเจน',
      subtitle: 'ระดมพลัง',
      science: 'ไกลโคเจนในตับค่อยๆ พร่องลง และเซลล์เริ่มนำกรดไขมันมาใช้เป็นพลังงานสะอาด',
      eastern: 'พลังใสลอยขึ้น ช่วงเช้าจึงมักรู้สึกปลอดโปร่งและเบาสบายกว่าเดิม',
      tip: 'เริ่มเช้าด้วยน้ำอุ่น หรือจิบน้ำผสมเกลือแร่เล็กน้อยหากรู้สึกโหวง',
    },
    '12h': {
      title: 'โหมดเผาผลาญไขมัน',
      subtitle: 'คีโตนอ่อน',
      science: 'การสลายไขมันเร่งขึ้นพร้อมคีโตนอ่อนๆ ช่วยเสริมสมาธิและความยืดหยุ่นทางเมตาบอลิซึม',
      eastern: 'พลังชีวิตที่สงวนไว้แปรเป็นความแจ่มใสมั่นคงตลอดช่วงกลางวัน',
      tip: 'ใช้ช่วงเวลานี้ทำงานที่ต้องใช้สมาธิสูง หากอยากอาหารลองหายใจตามบักฮื้อ 3 นาที',
    },
    '16h': {
      title: 'ออโตฟาจีเชิงลึก',
      subtitle: 'ฟื้นฟูเซลล์',
      science: 'กลไกออโตฟาจีทำงานมากขึ้นเพื่อรีไซเคิลส่วนประกอบเซลล์ที่เสื่อมและซ่อมแซมใหม่',
      eastern: 'ความสงบภายในลึกซึ้งขึ้น เปิดมื้ออย่างอ่อนโยนด้วยโปรตีนอุ่นและกากใย',
      tip: 'ออกศีลด้วยซุปอุ่น ไข่ หรือโยเกิร์ตช้าๆ ก่อนรับประทานคาร์โบไฮเดรตหนัก',
    },
  },
  vi: {
    '0h': {
      title: 'Nghỉ Tiêu Hóa',
      subtitle: 'Lắng dịu',
      science: 'Đường huyết sau ăn đạt đỉnh rồi giảm dần trong lúc dạ dày hoàn tất tiêu hóa chính.',
      eastern: 'Ngừng nạp thức ăn giúp tỳ vị chuyển hóa trọn vẹn mà không thêm gánh nặng.',
      tip: 'Nhấp ngụm nước ấm hoặc trà nhạt để tráng miệng và làm dịu dư vị.',
    },
    '4h': {
      title: 'Hạ Insulin',
      subtitle: 'Chuyển pha',
      science: 'Insulin hạ về mức nền, tạm dừng tích trữ năng lượng và bắt đầu mở kho dự trữ.',
      eastern: 'Cảm giác nặng bụng tan dần, buổi tối nhẹ nhàng và thư thái hơn.',
      tip: 'Đi bộ chậm 10 phút hoặc vươn vai nhẹ để làm dịu cơn thèm theo thói quen.',
    },
    '10h': {
      title: 'Chuyển Glycogen',
      subtitle: 'Huy động',
      science: 'Glycogen gan giảm dần và tế bào chuyển sang dùng axit béo làm nhiên liệu sạch.',
      eastern: 'Thanh khí đi lên, buổi sáng thường tỉnh táo và nhẹ nhõm hơn hẳn.',
      tip: 'Khởi đầu buổi sáng bằng ly nước ấm hoặc chút muối khoáng nếu thấy hơi choáng.',
    },
    '12h': {
      title: 'Chế Độ Đốt Mỡ',
      subtitle: 'Tăng Xeton',
      science: 'Phân giải mỡ tăng tốc cùng mức xeton dịu, hỗ trợ tập trung ổn định và chuyển hóa.',
      eastern: 'Chính khí được bảo tồn chuyển hóa thành sự minh mẫn vững vàng ban ngày.',
      tip: 'Tận dụng khung giờ này cho việc cần tập trung; nếu thèm ăn hãy thở mõ 3 phút.',
    },
    '16h': {
      title: 'Tự Thực Sâu',
      subtitle: 'Tái tạo',
      science: 'Tín hiệu tự thực tế bào tăng mạnh để tái chế thành phần cũ và phục hồi mô mới.',
      eastern: 'Tĩnh lặng nội tâm sâu hơn. Khai vị nhẹ bằng đạm ấm và chất xơ dịu.',
      tip: 'Kết thúc nhịn ăn chậm rãi với súp ấm, trứng hoặc sữa chua trước tinh bột nặng.',
    },
  },
  id: {
    '0h': {
      title: 'Istirahat Pencernaan',
      subtitle: 'Menenang',
      science: 'Gula darah pascamakan memuncak lalu mulai turun saat lambung menuntaskan cerna utama.',
      eastern: 'Berhenti makan memberi ruang bagi energi cerna menuntaskan tugas tanpa beban baru.',
      tip: 'Sesap air hangat atau teh tawar untuk membilas sisa rasa di mulut.',
    },
    '4h': {
      title: 'Insulin Turun',
      subtitle: 'Alih Mode',
      science: 'Insulin turun menuju garis dasar, menghentikan simpanan lemak dan membuka cadangan.',
      eastern: 'Rasa penuh mulai surut sehingga sore terasa lebih ringan dan tenang.',
      tip: 'Jalan santai 10 menit atau peregangan ringan untuk meredam lapar kebiasaan.',
    },
    '10h': {
      title: 'Peralihan Glikogen',
      subtitle: 'Mobilisasi',
      science: 'Glikogen hati berangsur menipis dan sel mulai memakai asam lemak sebagai bahan bakar bersih.',
      eastern: 'Energi jernih naik; pagi hari sering terasa lebih segar dan ringan.',
      tip: 'Awali pagi dengan air hangat atau sejumput garam mineral bila terasa melayang.',
    },
    '12h': {
      title: 'Mode Bakar Lemak',
      subtitle: 'Keton Naik',
      science: 'Lipolisis meningkat disertai keton ringan yang menopang fokus stabil dan kelenturan metabolik.',
      eastern: 'Vitalitas yang terjaga mengubah cadangan menjadi kejernihan siang yang tenang.',
      tip: 'Manfaatkan jam jernih ini untuk kerja utama; coba napas terpandu 3 menit jika tergoda.',
    },
    '16h': {
      title: 'Autofagi Mendalam',
      subtitle: 'Pembaruan',
      science: 'Jalur autofagi meningkat untuk mendaur ulang komponen sel usang dan mendukung pemulihan.',
      eastern: 'Keheningan batin kian dalam. Buka puasa perlahan dengan protein hangat dan serat.',
      tip: 'Awali makan dengan kaldu hangat, telur, atau yogurt sebelum karbohidrat berat.',
    },
  },
};

export const PHYSIOLOGICAL_STATUS_TAG_I18N: Record<
  PhysiologicalExtendedLocale,
  { active: string; upcoming: string }
> = {
  ja: { active: '達成済み', upcoming: 'これから' },
  ko: { active: '진행 중', upcoming: '예정' },
  fr: { active: 'Actif', upcoming: 'À venir' },
  de: { active: 'Aktiv', upcoming: 'Demnächst' },
  pt: { active: 'Ativo', upcoming: 'Em breve' },
  it: { active: 'Attivo', upcoming: 'In arrivo' },
  ru: { active: 'Активно', upcoming: 'Скоро' },
  ar: { active: 'نشط', upcoming: 'قادم' },
  hi: { active: 'सक्रिय', upcoming: 'आगामी' },
  th: { active: 'เปิดใช้งานแล้ว', upcoming: 'กำลังจะถึง' },
  vi: { active: 'Đang hoạt động', upcoming: 'Sắp tới' },
  id: { active: 'Aktif', upcoming: 'Segera' },
};

export function localizePhysiologicalNode(
  node: PhysiologicalNode,
  language: string | undefined
): LocalizedPhysiologicalNode {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return {
      title: isHant ? toZhHantPhysiologicalText(node.titleZh) : node.titleZh,
      subtitle: isHant ? toZhHantPhysiologicalText(node.subtitleZh) : node.subtitleZh,
      science: isHant ? toZhHantPhysiologicalText(node.scienceZh) : node.scienceZh,
      eastern: isHant ? toZhHantPhysiologicalText(node.easternZh) : node.easternZh,
      tip: isHant ? toZhHantPhysiologicalText(node.tipZh) : node.tipZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      title: node.titleEs,
      subtitle: node.subtitleEs,
      science: node.scienceEs,
      eastern: node.easternEs,
      tip: node.tipEs,
    };
  }
  const ext = resolvePhysiologicalExtendedLocale(language);
  if (ext) {
    const table = PHYSIOLOGICAL_NODE_I18N[ext];
    if (
      table &&
      typeof node.id === 'string' &&
      Object.prototype.hasOwnProperty.call(table, node.id)
    ) {
      return table[node.id];
    }
  }
  return {
    title: node.titleEn,
    subtitle: node.subtitleEn,
    science: node.scienceEn,
    eastern: node.easternEn,
    tip: node.tipEn,
  };
}

export function localizePhysiologicalStatusTag(
  reached: boolean,
  language: string | undefined
): string {
  if (isChineseLanguage(language)) {
    const isHant = isTraditionalChineseLanguage(language);
    return reached ? (isHant ? '已開啟' : '已开启') : isHant ? '即將進入' : '即将进入';
  }
  if (isSpanishLanguage(language)) {
    return reached ? 'Activo' : 'Próximo';
  }
  const ext = resolvePhysiologicalExtendedLocale(language);
  if (ext) {
    const entry = PHYSIOLOGICAL_STATUS_TAG_I18N[ext];
    if (entry) {
      return reached ? entry.active : entry.upcoming;
    }
  }
  return reached ? 'Active' : 'Upcoming';
}
