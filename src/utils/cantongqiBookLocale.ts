import type { CantongqiChapter } from '../data/cantongqiBook';
import { toZhHantCantongqiText } from './cantongqi';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export type CantongqiBookExtendedLocale =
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

export interface LocalizedCantongqiChapterMeta {
  label: string;
  title: string;
}

export const CANTONGQI_BOOK_CHAPTER_I18N: Record<
  CantongqiBookExtendedLocale,
  Record<string, LocalizedCantongqiChapterMeta>
> = {
  ja: {
    ch01_qiankun: { label: '上篇・その1', title: '乾坤の門戸・坎離の匡郭' },
    ch02_zhunmeng: { label: '上篇・その2', title: '朝は屯・暮は蒙の60卦巡り' },
    ch03_najia: { label: '上篇・その3', title: '月のナジャ・ひと月六卦の盈虚' },
    ch04_fujian: { label: '上篇・その4', title: '易と天心・一陽の始まり（復卦）' },
    ch05_sanbao: { label: '上篇・その7', title: '耳目口の三宝を護り中を保つ' },
    ch06_yangji: { label: '上篇・その6', title: '自己を調える土台・安らかな無為' },
    ch07_zhibai: { label: '上篇・その8', title: '白を知り黒を守る・腎水の養生' },
    ch08_guixing: { label: '上篇・その9', title: '水火が相激し・金と性へ帰る' },
    ch09_kanli: { label: '中篇・その1', title: '坎戊の月の精・離己の日の光' },
    ch10_huishuo: { label: '中篇・その2', title: '晦朔に合符し・混沌と一つに' },
    ch11_xingde: { label: '中篇・卯酉の沐浴', title: '卯酉の刑徳・春分と秋分の沐浴' },
    ch12_xiaoxi_zi_fu: { label: '中篇・子の刻 (23–1時)', title: '子の刻 復卦・ひとすじの陽の目覚め' },
    ch13_xiaoxi_chou_lin: { label: '中篇・丑の刻 (1–3時)', title: '丑の刻 臨卦・静かな光の育み' },
    ch14_xiaoxi_yin_tai: { label: '中篇・寅の刻 (3–5時)', title: '寅の刻 泰卦・剛柔の夜明け調和' },
    ch15_xiaoxi_mao_dazhuang: { label: '中篇・卯の刻 (5–7時)', title: '卯の刻 大壮・朝の沐浴の門' },
    ch16_xiaoxi_chen_guai: { label: '中篇・辰の刻 (7–9時)', title: '辰の刻 夬卦・朝の澄みきった決断' },
    ch17_xiaoxi_si_qian: { label: '中篇・巳の刻 (9–11時)', title: '巳の刻 乾卦・健やかな昼の光' },
    ch18_xiaoxi_wu_gou: { label: '中篇・午の刻 (11–13時)', title: '午の刻 姤卦・正午の陰陽の転機' },
    ch19_xiaoxi_wei_dun: { label: '中篇・未の刻 (13–15時)', title: '未の刻 遯卦・精を収め守る静養' },
    ch20_xiaoxi_shen_pi: { label: '中篇・申の刻 (15–17時)', title: '申の刻 否卦・滞りを解く巡り' },
    ch21_xiaoxi_you_guan: { label: '中篇・酉の刻 (17–19時)', title: '酉の刻 観卦・夕暮れの沐浴の門' },
    ch22_xiaoxi_xu_bo: { label: '中篇・戌の刻 (19–21時)', title: '戌の刻 剥卦・雑念をはがす夕べ' },
    ch23_xiaoxi_hai_kun: { label: '中篇・亥の刻 (21–23時)', title: '亥の刻 坤卦・根へ還り眠りに安らぐ' },
    ch24_liuzhu_chanv: { label: '下篇・薬物の核心', title: '太陽の流珠と河上の姹女・心火と腎水' },
    ch25_bianwei_dingqi: { label: '下篇・弁偽と鼎器歌', title: '誤りを戒め鼎器を調える歌' },
  },
  ko: {
    ch01_qiankun: { label: '상편 · 제1장', title: '건곤의 문호 · 감리의 울타리' },
    ch02_zhunmeng: { label: '상편 · 제2장', title: '아침 둔괘 저녁 몽괘 · 육십괘 순환' },
    ch03_najia: { label: '상편 · 제3장', title: '달의 납갑 · 한 달 여섯 괘의 차고 기욺' },
    ch04_fujian: { label: '상편 · 제4장', title: '역의 천심 · 일양이 처음 피어나는 복괘' },
    ch05_sanbao: { label: '상편 · 제7장', title: '귀·눈·입 세 보배를 지키고 중심을 세우다' },
    ch06_yangji: { label: '상편 · 제6장', title: '고요함과 비움으로 자기 수양의 터를 세우다' },
    ch07_zhibai: { label: '상편 · 제8장', title: '밝음을 알고 어둠을 지킴 · 신장의 정수를 기르다' },
    ch08_guixing: { label: '상편 · 제9장', title: '물과 불이 서로 어우러져 참된 본성으로 돌아오다' },
    ch09_kanli: { label: '중편 · 제1장', title: '감무의 달 정기와 리기의 햇빛이 조화를 이루다' },
    ch10_huishuo: { label: '중편 · 제2장', title: '그믐과 초하루가 맞닿아 깊은 고요 속에 하나가 되다' },
    ch11_xingde: { label: '중편 · 묘유 목욕장', title: '묘유의 형덕 · 봄과 가을 균형의 목욕문' },
    ch12_xiaoxi_zi_fu: { label: '중편 · 자시 (오후 11–1시)', title: '자시 복괘 · 첫 양기의 고요한 깨어남' },
    ch13_xiaoxi_chou_lin: { label: '중편 · 축시 (오전 1–3시)', title: '축시 임괘 · 맑은 빛이 점차 자라나다' },
    ch14_xiaoxi_yin_tai: { label: '중편 · 인시 (오전 3–5시)', title: '인시 태괘 · 강함과 부드러움이 새벽에 어우러지다' },
    ch15_xiaoxi_mao_dazhuang: { label: '중편 · 묘시 (오전 5–7시)', title: '묘시 대장괘 · 아침 목욕의 열린 문' },
    ch16_xiaoxi_chen_guai: { label: '중편 · 진시 (오전 7–9시)', title: '진시 쾌괘 · 묵은 탁기를 걷어내는 맑은 아침' },
    ch17_xiaoxi_si_qian: { label: '중편 · 사시 (오전 9–11시)', title: '사시 건괘 · 건장하고 밝게 빛나는 한낮' },
    ch18_xiaoxi_wu_gou: { label: '중편 · 오시 (오전 11–오후 1시)', title: '오시 구괘 · 정오를 지나며 음양이 전환되다' },
    ch19_xiaoxi_wei_dun: { label: '중편 · 미시 (오후 1–3시)', title: '미시 둔괘 · 정기를 거두어 고요히 보존하다' },
    ch20_xiaoxi_shen_pi: { label: '중편 · 신시 (오후 3–5시)', title: '신시 비괘 · 막힘을 틔우고 따뜻한 물을 보태다' },
    ch21_xiaoxi_you_guan: { label: '중편 · 유시 (오후 5–7시)', title: '유시 관괘 · 황혼에 마음을 비추는 저녁 목욕문' },
    ch22_xiaoxi_xu_bo: { label: '중편 · 술시 (오후 7–9시)', title: '술시 박괘 · 번잡한 생각을 한 꺼풀씩 벗기다' },
    ch23_xiaoxi_hai_kun: { label: '중편 · 해시 (오후 9–11시)', title: '해시 곤괘 · 근원으로 돌아가 깊은 잠에 들다' },
    ch24_liuzhu_chanv: { label: '하편 · 약물 핵심장', title: '심장의 불과 신장의 수가 서로 다스려 흔들림을 멈추다' },
    ch25_bianwei_dingqi: { label: '하편 · 변위와 정기가', title: '그릇된 극단을 경계하고 몸의 그릇을 지키는 노래' },
  },
  fr: {
    ch01_qiankun: { label: 'Tome I · Ch. 1', title: 'Porte Qian et Kun · Axe Kan et Li' },
    ch02_zhunmeng: { label: 'Tome I · Ch. 2', title: 'Zhun à l’aube, Meng au soir · Cycle 60' },
    ch03_najia: { label: 'Tome I · Ch. 3', title: 'NaJia lunaire · Six trigrammes du mois' },
    ch04_fujian: { label: 'Tome I · Ch. 4', title: 'Retour (Fu) · Origine du renouveau' },
    ch05_sanbao: { label: 'Tome I · Ch. 7', title: 'Préserver les Trois Trésors : ouïe, vue, parole' },
    ch06_yangji: { label: 'Tome I · Ch. 6', title: 'Socle de quiétude et de vacuité intérieure' },
    ch07_zhibai: { label: 'Tome I · Ch. 8', title: 'Connaître la lumière, garder l’ombre · Eau des reins' },
    ch08_guixing: { label: 'Tome I · Ch. 9', title: 'Eau et feu s’apaisent dans l’unité du cœur' },
    ch09_kanli: { label: 'Tome II · Ch. 1', title: 'Essence lunaire Kan · Clarté solaire Li' },
    ch10_huishuo: { label: 'Tome II · Ch. 2', title: 'Union de nouvelle lune · Fusion silencieuse' },
    ch11_xingde: { label: 'Tome II · Porte Mao-You', title: 'Équinoxes Mao-You · Bain solaire d’équilibre' },
    ch12_xiaoxi_zi_fu: { label: 'Tome II · Zi (23h–1h)', title: 'Heure Zi · Retour (Fu) : première étincelle Yang' },
    ch13_xiaoxi_chou_lin: { label: 'Tome II · Chou (1h–3h)', title: 'Heure Chou · Approche (Lin) : croissance calme' },
    ch14_xiaoxi_yin_tai: { label: 'Tome II · Yin (3h–5h)', title: 'Heure Yin · Paix (Tai) : harmonie de l’aube' },
    ch15_xiaoxi_mao_dazhuang: { label: 'Tome II · Mao (5h–7h)', title: 'Heure Mao · Grande Force : porte du bain matinal' },
    ch16_xiaoxi_chen_guai: { label: 'Tome II · Chen (7h–9h)', title: 'Heure Chen · Percée (Guai) : dissiper la brume' },
    ch17_xiaoxi_si_qian: { label: 'Tome II · Si (9h–11h)', title: 'Heure Si · Ciel Créatif (Qian) : pleine clarté' },
    ch18_xiaoxi_wu_gou: { label: 'Tome II · Wu (11h–13h)', title: 'Heure Wu · Rencontre (Gou) : pivot du midi' },
    ch19_xiaoxi_wei_dun: { label: 'Tome II · Wei (13h–15h)', title: 'Heure Wei · Retraite (Dun) : préserver l’énergie' },
    ch20_xiaoxi_shen_pi: { label: 'Tome II · Shen (15h–17h)', title: 'Heure Shen · Stagnation (Pi) : hydrater et fluidifier' },
    ch21_xiaoxi_you_guan: { label: 'Tome II · You (17h–19h)', title: 'Heure You · Contemplation : porte du bain du soir' },
    ch22_xiaoxi_xu_bo: { label: 'Tome II · Xu (19h–21h)', title: 'Heure Xu · Épluchure (Bo) : déposer les soucis' },
    ch23_xiaoxi_hai_kun: { label: 'Tome II · Hai (21h–23h)', title: 'Heure Hai · Terre Pure (Kun) : retour à la racine' },
    ch24_liuzhu_chanv: { label: 'Tome III · Cœur alchimique', title: 'Feu du cœur et Eau des reins : ancrer l’esprit' },
    ch25_bianwei_dingqi: { label: 'Tome III · Prudence & Chant', title: 'Éviter les excès · Chant du creuset intérieur' },
  },
  de: {
    ch01_qiankun: { label: 'Teil I · Kap. 1', title: 'Pforte Qian und Kun · Achse Kan und Li' },
    ch02_zhunmeng: { label: 'Teil I · Kap. 2', title: 'Zhun am Morgen, Meng am Abend · 60-Zyklus' },
    ch03_najia: { label: 'Teil I · Kap. 3', title: 'Mond-NaJia · Sechs Trigramme im Monatslauf' },
    ch04_fujian: { label: 'Teil I · Kap. 4', title: 'Wiederkehr (Fu) · Ursprung der Erneuerung' },
    ch05_sanbao: { label: 'Teil I · Kap. 7', title: 'Drei Schätze hüten: Ohr, Auge, Wort' },
    ch06_yangji: { label: 'Teil I · Kap. 6', title: 'Fundament aus Stille und klarer Leere' },
    ch07_zhibai: { label: 'Teil I · Kap. 8', title: 'Das Helle kennen, das Dunkle wahren · Nierenwasser' },
    ch08_guixing: { label: 'Teil I · Kap. 9', title: 'Wasser und Feuer läutern einander zur Ruhe' },
    ch09_kanli: { label: 'Teil II · Kap. 1', title: 'Mondessenz Kan · Sonnenlicht Li im Ausgleich' },
    ch10_huishuo: { label: 'Teil II · Kap. 2', title: 'Neumond-Einklang · Tiefe Stille der Einheit' },
    ch11_xingde: { label: 'Teil II · Tor Mao-You', title: 'Mao-You-Tagundnachtgleiche · Sonnenbad' },
    ch12_xiaoxi_zi_fu: { label: 'Teil II · Zi (23–1 Uhr)', title: 'Zi-Stunde · Wiederkehr (Fu): erster Funke' },
    ch13_xiaoxi_chou_lin: { label: 'Teil II · Chou (1–3 Uhr)', title: 'Chou-Stunde · Annäherung (Lin): stilles Wachstum' },
    ch14_xiaoxi_yin_tai: { label: 'Teil II · Yin (3–5 Uhr)', title: 'Yin-Stunde · Friede (Tai): Morgengleichgewicht' },
    ch15_xiaoxi_mao_dazhuang: { label: 'Teil II · Mao (5–7 Uhr)', title: 'Mao-Stunde · Große Kraft: Morgen-Badetor' },
    ch16_xiaoxi_chen_guai: { label: 'Teil II · Chen (7–9 Uhr)', title: 'Chen-Stunde · Durchbruch (Guai): Nebel klären' },
    ch17_xiaoxi_si_qian: { label: 'Teil II · Si (9–11 Uhr)', title: 'Si-Stunde · Schöpferischer Himmel: volle Helle' },
    ch18_xiaoxi_wu_gou: { label: 'Teil II · Wu (11–13 Uhr)', title: 'Wu-Stunde · Begegnung (Gou): Mittagswende' },
    ch19_xiaoxi_wei_dun: { label: 'Teil II · Wei (13–15 Uhr)', title: 'Wei-Stunde · Rückzug (Dun): Kraft bewahren' },
    ch20_xiaoxi_shen_pi: { label: 'Teil II · Shen (15–17 Uhr)', title: 'Shen-Stunde · Stockung (Pi): wässern und lösen' },
    ch21_xiaoxi_you_guan: { label: 'Teil II · You (17–19 Uhr)', title: 'You-Stunde · Betrachtung: Abend-Badetor' },
    ch22_xiaoxi_xu_bo: { label: 'Teil II · Xu (19–21 Uhr)', title: 'Xu-Stunde · Abschälen (Bo): Unruhe abstreifen' },
    ch23_xiaoxi_hai_kun: { label: 'Teil II · Hai (21–23 Uhr)', title: 'Hai-Stunde · Reine Erde (Kun): Heimkehr zur Wurzel' },
    ch24_liuzhu_chanv: { label: 'Teil III · Kernkapitel', title: 'Herzfeuer und Nierenwasser · Den Geist erden' },
    ch25_bianwei_dingqi: { label: 'Teil III · Maß & Gefäßlied', title: 'Falsche Extreme meiden · Lied vom inneren Gefäß' },
  },
  pt: {
    ch01_qiankun: { label: 'Vol. Superior · Cap. 1', title: 'Portal Qian e Kun · Eixo Kan e Li' },
    ch02_zhunmeng: { label: 'Vol. Superior · Cap. 2', title: 'Zhun ao Amanhecer, Meng ao Ocaso · Ciclo 60' },
    ch03_najia: { label: 'Vol. Superior · Cap. 3', title: 'NaJia Lunar · Seis Trigramas do Mês' },
    ch04_fujian: { label: 'Vol. Superior · Cap. 4', title: 'Retorno (Fu) · Origem da Renovação' },
    ch05_sanbao: { label: 'Vol. Superior · Cap. 7', title: 'Guardar os Três Tesouros: Ouvidos, Olhos, Boca' },
    ch06_yangji: { label: 'Vol. Superior · Cap. 6', title: 'Base de Quietude e Vacuidade Serena' },
    ch07_zhibai: { label: 'Vol. Superior · Cap. 8', title: 'Conhecer o Claro, Guardar o Escuro · Água Renal' },
    ch08_guixing: { label: 'Vol. Superior · Cap. 9', title: 'Água e Fogo Temperam-se em Equilíbrio' },
    ch09_kanli: { label: 'Vol. Médio · Cap. 1', title: 'Essência Lunar Kan · Luz Solar Li' },
    ch10_huishuo: { label: 'Vol. Médio · Cap. 2', title: 'União da Lua Nova · Fusão em Quietude' },
    ch11_xingde: { label: 'Vol. Médio · Porta Mao-You', title: 'Equinócio Mao-You · Banho Solar' },
    ch12_xiaoxi_zi_fu: { label: 'Vol. Médio · Zi (23h–1h)', title: 'Hora Zi · Retorno (Fu): Primeira Faísca Yang' },
    ch13_xiaoxi_chou_lin: { label: 'Vol. Médio · Chou (1h–3h)', title: 'Hora Chou · Aproximação (Lin): Cultivo Oculto' },
    ch14_xiaoxi_yin_tai: { label: 'Vol. Médio · Yin (3h–5h)', title: 'Hora Yin · Paz (Tai): Equilíbrio da Aurora' },
    ch15_xiaoxi_mao_dazhuang: { label: 'Vol. Médio · Mao (5h–7h)', title: 'Hora Mao · Grande Força: Porta Matinal' },
    ch16_xiaoxi_chen_guai: { label: 'Vol. Médio · Chen (7h–9h)', title: 'Hora Chen · Rompimento (Guai): Dissipar a Névoa' },
    ch17_xiaoxi_si_qian: { label: 'Vol. Médio · Si (9h–11h)', title: 'Hora Si · Céu Criativo (Qian): Plena Claridade' },
    ch18_xiaoxi_wu_gou: { label: 'Vol. Médio · Wu (11h–13h)', title: 'Hora Wu · Encontro (Gou): Giro do Meio-Dia' },
    ch19_xiaoxi_wei_dun: { label: 'Vol. Médio · Wei (13h–15h)', title: 'Hora Wei · Recolhimento (Dun): Poupar Energia' },
    ch20_xiaoxi_shen_pi: { label: 'Vol. Médio · Shen (15h–17h)', title: 'Hora Shen · Estagnação (Pi): Hidratar e Fluir' },
    ch21_xiaoxi_you_guan: { label: 'Vol. Médio · You (17h–19h)', title: 'Hora You · Contemplação: Banho do Ocaso' },
    ch22_xiaoxi_xu_bo: { label: 'Vol. Médio · Xu (19h–21h)', title: 'Hora Xu · Despojo (Bo): Soltar o Ruído' },
    ch23_xiaoxi_hai_kun: { label: 'Vol. Médio · Hai (21h–23h)', title: 'Hora Hai · Terra Pura (Kun): Volta à Raiz' },
    ch24_liuzhu_chanv: { label: 'Vol. Inferior · Núcleo', title: 'Fogo Cardíaco e Água Renal · Aterrar a Mente' },
    ch25_bianwei_dingqi: { label: 'Vol. Inferior · Cautela', title: 'Evitar Extremos · Canto do Vaso Alquímico' },
  },
  it: {
    ch01_qiankun: { label: 'Vol. Superiore · Cap. 1', title: 'Portale Qian e Kun · Asse Kan e Li' },
    ch02_zhunmeng: { label: 'Vol. Superiore · Cap. 2', title: 'Zhun all’Alba, Meng alla Sera · Ciclo 60' },
    ch03_najia: { label: 'Vol. Superiore · Cap. 3', title: 'NaJia Lunare · Sei Trigrammi del Mese' },
    ch04_fujian: { label: 'Vol. Superiore · Cap. 4', title: 'Ritorno (Fu) · Origine del Rinnovamento' },
    ch05_sanbao: { label: 'Vol. Superiore · Cap. 7', title: 'Custodire i Tre Tesori: Udito, Vista, Parola' },
    ch06_yangji: { label: 'Vol. Superiore · Cap. 6', title: 'Fondamento di Quiete e Vuoto Sereno' },
    ch07_zhibai: { label: 'Vol. Superiore · Cap. 8', title: 'Conoscere il Chiaro, Custodire il Buio · Acqua Renale' },
    ch08_guixing: { label: 'Vol. Superiore · Cap. 9', title: 'Acqua e Fuoco si Temprano in Equilibrio' },
    ch09_kanli: { label: 'Vol. Medio · Cap. 1', title: 'Essenza Lunare Kan · Luce Solare Li' },
    ch10_huishuo: { label: 'Vol. Medio · Cap. 2', title: 'Unione di Luna Nuova · Fusione Silenziosa' },
    ch11_xingde: { label: 'Vol. Medio · Porta Mao-You', title: 'Equinozio Mao-You · Bagno Solare' },
    ch12_xiaoxi_zi_fu: { label: 'Vol. Medio · Zi (23–01)', title: 'Ora Zi · Ritorno (Fu): Prima Scintilla Yang' },
    ch13_xiaoxi_chou_lin: { label: 'Vol. Medio · Chou (01–03)', title: 'Ora Chou · Avvicinamento (Lin): Crescita Calma' },
    ch14_xiaoxi_yin_tai: { label: 'Vol. Medio · Yin (03–05)', title: 'Ora Yin · Pace (Tai): Armonia dell’Alba' },
    ch15_xiaoxi_mao_dazhuang: { label: 'Vol. Medio · Mao (05–07)', title: 'Ora Mao · Grande Forza: Porta Mattutina' },
    ch16_xiaoxi_chen_guai: { label: 'Vol. Medio · Chen (07–09)', title: 'Ora Chen · Svolta (Guai): Diradare la Nebbia' },
    ch17_xiaoxi_si_qian: { label: 'Vol. Medio · Si (09–11)', title: 'Ora Si · Cielo Creativo (Qian): Piena Chiara Luce' },
    ch18_xiaoxi_wu_gou: { label: 'Vol. Medio · Wu (11–13)', title: 'Ora Wu · Incontro (Gou): Svolta del Mezzogiorno' },
    ch19_xiaoxi_wei_dun: { label: 'Vol. Medio · Wei (13–15)', title: 'Ora Wei · Ritiro (Dun): Conservare Energia' },
    ch20_xiaoxi_shen_pi: { label: 'Vol. Medio · Shen (15–17)', title: 'Ora Shen · Ristagno (Pi): Idratare e Sbloccare' },
    ch21_xiaoxi_you_guan: { label: 'Vol. Medio · You (17–19)', title: 'Ora You · Contemplazione: Bagno del Tramonto' },
    ch22_xiaoxi_xu_bo: { label: 'Vol. Medio · Xu (19–21)', title: 'Ora Xu · Spoliazione (Bo): Lasciare il Rumore' },
    ch23_xiaoxi_hai_kun: { label: 'Vol. Medio · Hai (21–23)', title: 'Ora Hai · Terra Pura (Kun): Ritorno alla Radice' },
    ch24_liuzhu_chanv: { label: 'Vol. Inferiore · Nucleo', title: 'Fuoco del Cuore e Acqua dei Reni · Radicare la Mente' },
    ch25_bianwei_dingqi: { label: 'Vol. Inferiore · Cautela', title: 'Evitare gli Eccessi · Canto del Crogiolo' },
  },
  ru: {
    ch01_qiankun: { label: 'Часть I · Гл. 1', title: 'Врата Цянь и Кунь · Ось Кань и Ли' },
    ch02_zhunmeng: { label: 'Часть I · Гл. 2', title: 'Чжунь на рассвете, Мэн на закате · Цикл 60' },
    ch03_najia: { label: 'Часть I · Гл. 3', title: 'Лунная НаЦзя · Шесть триграмм месяца' },
    ch04_fujian: { label: 'Часть I · Гл. 4', title: 'Возврат (Фу) · Исток обновления' },
    ch05_sanbao: { label: 'Часть I · Гл. 7', title: 'Хранить три сокровища: слух, зрение, речь' },
    ch06_yangji: { label: 'Часть I · Гл. 6', title: 'Опора тишины и светлой пустоты' },
    ch07_zhibai: { label: 'Часть I · Гл. 8', title: 'Знать светлое, беречь сокрытое · Вода почек' },
    ch08_guixing: { label: 'Часть I · Гл. 9', title: 'Вода и огонь закаляют друг друга в покое' },
    ch09_kanli: { label: 'Часть II · Гл. 1', title: 'Лунная суть Кань · Солнечный свет Ли' },
    ch10_huishuo: { label: 'Часть II · Гл. 2', title: 'Соединение новолуния · Тихое слияние' },
    ch11_xingde: { label: 'Часть II · Врата Мао-Ю', title: 'Равноденствие Мао-Ю · Солнечное омовение' },
    ch12_xiaoxi_zi_fu: { label: 'Часть II · Цзы (23–01)', title: 'Час Цзы · Возврат (Фу): первая искра Ян' },
    ch13_xiaoxi_chou_lin: { label: 'Часть II · Чоу (01–03)', title: 'Час Чоу · Приближение (Линь): тихий рост' },
    ch14_xiaoxi_yin_tai: { label: 'Часть II · Инь (03–05)', title: 'Час Инь · Мир (Тай): гармония рассвета' },
    ch15_xiaoxi_mao_dazhuang: { label: 'Часть II · Мао (05–07)', title: 'Час Мао · Великая сила: утренние врата' },
    ch16_xiaoxi_chen_guai: { label: 'Часть II · Чэнь (07–09)', title: 'Час Чэнь · Прорыв (Гуай): развеять туман' },
    ch17_xiaoxi_si_qian: { label: 'Часть II · Сы (09–11)', title: 'Час Сы · Творческое небо (Цянь): полная ясность' },
    ch18_xiaoxi_wu_gou: { label: 'Часть II · У (11–13)', title: 'Час У · Встреча (Гоу): поворот полудня' },
    ch19_xiaoxi_wei_dun: { label: 'Часть II · Вэй (13–15)', title: 'Час Вэй · Уединение (Дунь): сберечь силы' },
    ch20_xiaoxi_shen_pi: { label: 'Часть II · Шэнь (15–17)', title: 'Час Шэнь · Застой (Пи): пить и двигаться мягко' },
    ch21_xiaoxi_you_guan: { label: 'Часть II · Ю (17–19)', title: 'Час Ю · Созерцание (Гуань): вечерние врата' },
    ch22_xiaoxi_xu_bo: { label: 'Часть II · Сюй (19–21)', title: 'Час Сюй · Очищение (Бо): отпустить суету' },
    ch23_xiaoxi_hai_kun: { label: 'Часть II · Хай (21–23)', title: 'Час Хай · Чистая земля (Кунь): возврат к корню' },
    ch24_liuzhu_chanv: { label: 'Часть III · Сердце учения', title: 'Огонь сердца и Вода почек · Успокоить ум' },
    ch25_bianwei_dingqi: { label: 'Часть III · Остережение', title: 'Избегать крайностей · Песнь сосуда' },
  },
  ar: {
    ch01_qiankun: { label: 'الجزء الأول · الفصل 1', title: 'بوابة تشيان وكون · محور كان ولي' },
    ch02_zhunmeng: { label: 'الجزء الأول · الفصل 2', title: 'جون فجراً ومونغ مساءً · دورة الستين' },
    ch03_najia: { label: 'الجزء الأول · الفصل 3', title: 'ناجيا القمرية · ثلاثيات الشهر الست' },
    ch04_fujian: { label: 'الجزء الأول · الفصل 4', title: 'العودة (فو) · أصل التجدد الداخلي' },
    ch05_sanbao: { label: 'الجزء الأول · الفصل 7', title: 'حفظ الكنوز الثلاثة: السمع والبصر واللسان' },
    ch06_yangji: { label: 'الجزء الأول · الفصل 6', title: 'أساس السكينة والخلو الذهني الصافي' },
    ch07_zhibai: { label: 'الجزء الأول · الفصل 8', title: 'اعرف النور واحفظ الخفاء · ماء الكلى' },
    ch08_guixing: { label: 'الجزء الأول · الفصل 9', title: 'توازن الماء والنار وعودتهما للسكينة' },
    ch09_kanli: { label: 'الجزء الأوسط · الفصل 1', title: 'جوهر القمر كان · ضوء الشمس لي' },
    ch10_huishuo: { label: 'الجزء الأوسط · الفصل 2', title: 'اتحاد الهلال · اندماج السكون العميق' },
    ch11_xingde: { label: 'الجزء الأوسط · باب ماو-يو', title: 'اعتدال ماو-يو · اغتسال الشمس المتزن' },
    ch12_xiaoxi_zi_fu: { label: 'الجزء الأوسط · زي (11م–1ص)', title: 'ساعة زي · العودة (فو): أول شرارة يانغ' },
    ch13_xiaoxi_chou_lin: { label: 'الجزء الأوسط · تشو (1–3ص)', title: 'ساعة تشو · الدنو (لين): نمو هادئ' },
    ch14_xiaoxi_yin_tai: { label: 'الجزء الأوسط · يين (3–5ص)', title: 'ساعة يين · السلام (تاي): توازن الفجر' },
    ch15_xiaoxi_mao_dazhuang: { label: 'الجزء الأوسط · ماو (5–7ص)', title: 'ساعة ماو · القوة الكبرى: باب الفجر' },
    ch16_xiaoxi_chen_guai: { label: 'الجزء الأوسط · تشين (7–9ص)', title: 'ساعة تشين · الحسم (غواي): جلاء الضباب' },
    ch17_xiaoxi_si_qian: { label: 'الجزء الأوسط · سي (9–11ص)', title: 'ساعة سي · السماء الخلاقة (تشيان): تمام الصفاء' },
    ch18_xiaoxi_wu_gou: { label: 'الجزء الأوسط · وو (11ص–1م)', title: 'ساعة وو · اللقاء (غو): تحول الظهيرة' },
    ch19_xiaoxi_wei_dun: { label: 'الجزء الأوسط · وي (1–3م)', title: 'ساعة وي · التراجع (دون): حفظ الحيوية' },
    ch20_xiaoxi_shen_pi: { label: 'الجزء الأوسط · شين (3–5م)', title: 'ساعة شين · الركود (بي): ترطيب وانسياب' },
    ch21_xiaoxi_you_guan: { label: 'الجزء الأوسط · يو (5–7م)', title: 'ساعة يو · التأمل (غوان): باب المساء' },
    ch22_xiaoxi_xu_bo: { label: 'الجزء الأوسط · شو (7–9م)', title: 'ساعة شو · التجرد (بو): إزالة الضجيج' },
    ch23_xiaoxi_hai_kun: { label: 'الجزء الأوسط · هاي (9–11م)', title: 'ساعة هاي · الأرض النقية (كون): العودة للجذر' },
    ch24_liuzhu_chanv: { label: 'الجزء السفلي · جوهر الخيمياء', title: 'نار القلب وماء الكلى · تهدئة الذهن الهائم' },
    ch25_bianwei_dingqi: { label: 'الجزء السفلي · التنبيه والنشيد', title: 'تجنب التطرف · نشيد الإناء الداخلي' },
  },
  hi: {
    ch01_qiankun: { label: 'प्रथम खंड · अ. 1', title: 'छ्यान और कुन द्वार · कान और ली धुरी' },
    ch02_zhunmeng: { label: 'प्रथम खंड · अ. 2', title: 'प्रातः झुन, सायं मोंग · साठ षट्क चक्र' },
    ch03_najia: { label: 'प्रथम खंड · अ. 3', title: 'चंद्र नाजिया · माह के छह त्रिक घट-बढ़' },
    ch04_fujian: { label: 'प्रथम खंड · अ. 4', title: 'प्रत्यावर्तन (फू) · नवचेतना का उद्गम' },
    ch05_sanbao: { label: 'प्रथम खंड · अ. 7', title: 'तीन रत्नों की रक्षा: कान, नेत्र और वाणी' },
    ch06_yangji: { label: 'प्रथम खंड · अ. 6', title: 'मौन, स्थिरता और निर्मल शून्यता की नींव' },
    ch07_zhibai: { label: 'प्रथम खंड · अ. 8', title: 'उजले को जानें, गूढ़ को संभालें · वृक्क जल' },
    ch08_guixing: { label: 'प्रथम खंड · अ. 9', title: 'जल और अग्नि का पारस्परिक संतुलन व शांति' },
    ch09_kanli: { label: 'मध्य खंड · अ. 1', title: 'कान चंद्र सार · ली सूर्य प्रकाश समन्वय' },
    ch10_huishuo: { label: 'मध्य खंड · अ. 2', title: 'अमावस मिलन · गहन शांत विलय' },
    ch11_xingde: { label: 'मध्य खंड · माओ-यू द्वार', title: 'माओ व यू विषुव स्नान · संतुलित मध्य' },
    ch12_xiaoxi_zi_fu: { label: 'मध्य · ज़ी प्रहर (11म–1ब)', title: 'ज़ी प्रहर · फू षट्क: यांग की प्रथम चिंगारी' },
    ch13_xiaoxi_chou_lin: { label: 'मध्य · चोउ प्रहर (1–3ब)', title: 'चोउ प्रहर · लिन षट्क: शांत आंतरिक वृद्धि' },
    ch14_xiaoxi_yin_tai: { label: 'मध्य · यिन प्रहर (3–5ब)', title: 'यिन प्रहर · ताई षट्क: भोर का संतुलन' },
    ch15_xiaoxi_mao_dazhuang: { label: 'मध्य · माओ प्रहर (5–7ब)', title: 'माओ प्रहर · दाजुआंग: प्रातः स्नान द्वार' },
    ch16_xiaoxi_chen_guai: { label: 'मध्य · चेन प्रहर (7–9ब)', title: 'चेन प्रहर · गुआई: प्रातः धुंध विसर्जन' },
    ch17_xiaoxi_si_qian: { label: 'मध्य · सी प्रहर (9–11ब)', title: 'सी प्रहर · छ्यान: पूर्ण तेजस्वी स्पष्टता' },
    ch18_xiaoxi_wu_gou: { label: 'मध्य · वू प्रहर (11–1म)', title: 'वू प्रहर · गोउ: मध्याह्न संधि मोड़' },
    ch19_xiaoxi_wei_dun: { label: 'मध्य · वेई प्रहर (1–3म)', title: 'वेई प्रहर · दुन: प्राण-शक्ति संरक्षण' },
    ch20_xiaoxi_shen_pi: { label: 'मध्य · शेन प्रहर (3–5म)', title: 'शेन प्रहर · पी: जलयोजन और सहज प्रवाह' },
    ch21_xiaoxi_you_guan: { label: 'मध्य · यू प्रहर (5–7म)', title: 'यू प्रहर · गुआन: सायंकाल स्नान द्वार' },
    ch22_xiaoxi_xu_bo: { label: 'मध्य · शू प्रहर (7–9म)', title: 'शू प्रहर · बो: अनावश्यक कोलाहल उतारना' },
    ch23_xiaoxi_hai_kun: { label: 'मध्य · हाई प्रहर (9–11म)', title: 'हाई प्रहर · कुन: मूल में विश्राम व वापसी' },
    ch24_liuzhu_chanv: { label: 'अंतिम खंड · रसायन सार', title: 'हृदय-अग्नि व वृक्क-जल · चंचल मन का स्थिरीकरण' },
    ch25_bianwei_dingqi: { label: 'अंतिम खंड · सावधानी व गीत', title: 'अति से बचें · आंतरिक पात्र का गीत' },
  },
  th: {
    ch01_qiankun: { label: 'ภาคต้น · บท 1', title: 'ทวารเฉียนคุน · แกนคั่นและหลี่' },
    ch02_zhunmeng: { label: 'ภาคต้น · บท 2', title: 'จุนยามเช้า เหมิงยามค่ำ · รอบ 60 กว้า' },
    ch03_najia: { label: 'ภาคต้น · บท 3', title: 'น่าเจี่ยจันทรคติ · หกตรีลักษณ์รอบเดือน' },
    ch04_fujian: { label: 'ภาคต้น · บท 4', title: 'หวนคืน (ฟู่) · ต้นกำเนิดความสดใหม่' },
    ch05_sanbao: { label: 'ภาคต้น · บท 7', title: 'รักษารัตนะทั้งสาม: หู ตา และวาจา' },
    ch06_yangji: { label: 'ภาคต้น · บท 6', title: 'รากฐานแห่งความสงบและความว่างแจ่มใส' },
    ch07_zhibai: { label: 'ภาคต้น · บท 8', title: 'รู้สว่างรักษามืด · ถนอมธาตุน้ำแห่งไต' },
    ch08_guixing: { label: 'ภาคต้น · บท 9', title: 'น้ำและไฟหล่อหลอมกันคืนสู่สมดุลจิต' },
    ch09_kanli: { label: 'ภาคกลาง · บท 1', title: 'สารัตถะจันทราคั่น · แสงสุริยาหลี่' },
    ch10_huishuo: { label: 'ภาคกลาง · บท 2', title: 'เดือนดับผสานแสง · รวมเป็นหนึ่งอันสงบ' },
    ch11_xingde: { label: 'ภาคกลาง · ประตูเหม่า-โหย่ว', title: 'เหม่าโหย่ววิษุวัต · อาบแสงสมดุล' },
    ch12_xiaoxi_zi_fu: { label: 'ภาคกลาง · จื่อ (23–01 น.)', title: 'ยามจื่อ · กว้าฟู่: ประกายหยางแรกตื่น' },
    ch13_xiaoxi_chou_lin: { label: 'ภาคกลาง · โฉ่ว (01–03 น.)', title: 'ยามโฉ่ว · กว้าหลิน: แสงเงียบค่อยเติบโต' },
    ch14_xiaoxi_yin_tai: { label: 'ภาคกลาง · อิ๋น (03–05 น.)', title: 'ยามอิ๋น · กว้าไท่: สมดุลแห่งรุ่งอรุณ' },
    ch15_xiaoxi_mao_dazhuang: { label: 'ภาคกลาง · เหม่า (05–07 น.)', title: 'ยามเหม่า · ต้าจ้วง: ประตูอาบแสงเช้า' },
    ch16_xiaoxi_chen_guai: { label: 'ภาคกลาง · เฉิน (07–09 น.)', title: 'ยามเฉิน · กว้าไกว่: สลายหมอกยามเช้า' },
    ch17_xiaoxi_si_qian: { label: 'ภาคกลาง · ซื่อ (09–11 น.)', title: 'ยามซื่อ · กว้าเฉียน: สว่างไสวเต็มที่' },
    ch18_xiaoxi_wu_gou: { label: 'ภาคกลาง · อู่ (11–13 น.)', title: 'ยามอู่ · กว้าโก้ว: จุดพลิกผันเที่ยงวัน' },
    ch19_xiaoxi_wei_dun: { label: 'ภาคกลาง · เว่ย (13–15 น.)', title: 'ยามเว่ย · กว้าตุ้น: เก็บงำถนอมพลัง' },
    ch20_xiaoxi_shen_pi: { label: 'ภาคกลาง · เซิน (15–17 น.)', title: 'ยามเซิน · กว้าผี่: เติมน้ำคลายติดขัด' },
    ch21_xiaoxi_you_guan: { label: 'ภาคกลาง · โหย่ว (17–19 น.)', title: 'ยามโหย่ว · กว้ากวน: ประตูอาบแสงเย็น' },
    ch22_xiaoxi_xu_bo: { label: 'ภาคกลาง · ซวี (19–21 น.)', title: 'ยามซวี · กว้าปอ: ปลดเปลื้องความฟุ้งซ่าน' },
    ch23_xiaoxi_hai_kun: { label: 'ภาคกลาง · ไห่ (21–23 น.)', title: 'ยามไห่ · กว้าคุน: คืนสู่รากเหง้าสงบ' },
    ch24_liuzhu_chanv: { label: 'ภาคปลาย · แก่นโอสถ', title: 'ไฟหัวใจกับน้ำไต · ตรึงจิตที่ซัดส่ายให้นิ่ง' },
    ch25_bianwei_dingqi: { label: 'ภาคปลาย · คำเตือนและบทเพลง', title: 'ละเว้นความสุดโต่ง · บทเพลงแห่งภาชนะใน' },
  },
  vi: {
    ch01_qiankun: { label: 'Thượng · Ch. 1', title: 'Cửa Càn Khôn · Khung Khảm Ly' },
    ch02_zhunmeng: { label: 'Thượng · Ch. 2', title: 'Sáng Truân tối Mông · Chu kỳ 60 quẻ' },
    ch03_najia: { label: 'Thượng · Ch. 3', title: 'Nguyệt Thể Nạp Giáp · Sáu quái tròn khuyết' },
    ch04_fujian: { label: 'Thượng · Ch. 4', title: 'Quẻ Phục · Khởi nguồn sinh khí đổi mới' },
    ch05_sanbao: { label: 'Thượng · Ch. 7', title: 'Giữ Tam Bảo Tai-Mắt-Miệng an trụ trung tâm' },
    ch06_yangji: { label: 'Thượng · Ch. 6', title: 'Lập nền tĩnh lặng và hư vô sáng suốt' },
    ch07_zhibai: { label: 'Thượng · Ch. 8', title: 'Biết sáng giữ tối · Dưỡng tinh thủy của thận' },
    ch08_guixing: { label: 'Thượng · Ch. 9', title: 'Thủy Hỏa tôi luyện đưa Kim trở về bản tánh' },
    ch09_kanli: { label: 'Trung · Ch. 1', title: 'Tinh trăng Khảm Mậu · Ánh mặt trời Ly Kỷ' },
    ch10_huishuo: { label: 'Trung · Ch. 2', title: 'Hối Sóc hợp phù · Hòa nhập trong tĩnh sâu' },
    ch11_xingde: { label: 'Trung · Cửa Mão-Dậu', title: 'Mão Dậu hình đức · Nhị bát mộc dục cân bằng' },
    ch12_xiaoxi_zi_fu: { label: 'Trung · Tý (23h–1h)', title: 'Giờ Tý · Quẻ Phục: Tia dương khí đầu tiên' },
    ch13_xiaoxi_chou_lin: { label: 'Trung · Sửu (1h–3h)', title: 'Giờ Sửu · Quẻ Lâm: Ánh sáng lặng lẽ lớn dần' },
    ch14_xiaoxi_yin_tai: { label: 'Trung · Dần (3h–5h)', title: 'Giờ Dần · Quẻ Thái: Cương nhu giao hòa bình minh' },
    ch15_xiaoxi_mao_dazhuang: { label: 'Trung · Mão (5h–7h)', title: 'Giờ Mão · Quẻ Đại Tráng: Cửa mộc dục buổi sáng' },
    ch16_xiaoxi_chen_guai: { label: 'Trung · Thìn (7h–9h)', title: 'Giờ Thìn · Quẻ Quải: Quét sạch bụi mờ sớm mai' },
    ch17_xiaoxi_si_qian: { label: 'Trung · Tỵ (9h–11h)', title: 'Giờ Tỵ · Quẻ Càn: Trời sáng khỏe rạng ngời' },
    ch18_xiaoxi_wu_gou: { label: 'Trung · Ngọ (11h–13h)', title: 'Giờ Ngọ · Quẻ Cấu: Điểm chuyển chính ngọ' },
    ch19_xiaoxi_wei_dun: { label: 'Trung · Mùi (13h–15h)', title: 'Giờ Mùi · Quẻ Độn: Thu liễm giữ gìn nguyên tinh' },
    ch20_xiaoxi_shen_pi: { label: 'Trung · Thân (15h–17h)', title: 'Giờ Thân · Quẻ Bĩ: Bổ thủy khai thông trệ khí' },
    ch21_xiaoxi_you_guan: { label: 'Trung · Dậu (17h–19h)', title: 'Giờ Dậu · Quẻ Quan: Cửa mộc dục lúc hoàng hôn' },
    ch22_xiaoxi_xu_bo: { label: 'Trung · Tuất (19h–21h)', title: 'Giờ Tuất · Quẻ Bác: Bóc tách tạp niệm buổi tối' },
    ch23_xiaoxi_hai_kun: { label: 'Trung · Hợi (21h–23h)', title: 'Giờ Hợi · Quẻ Khôn: Về gốc an nghỉ phục mạng' },
    ch24_liuzhu_chanv: { label: 'Hạ · Cốt lõi đan đạo', title: 'Tâm hỏa và Thận thủy chế hóa · Định tâm dao động' },
    ch25_bianwei_dingqi: { label: 'Hạ · Biện ngụy & Đỉnh khí', title: 'Tránh sai lệch cực đoan · Bài ca Đỉnh Khí' },
  },
  id: {
    ch01_qiankun: { label: 'Atas · Bab 1', title: 'Gerbang Qian & Kun · Poros Kan & Li' },
    ch02_zhunmeng: { label: 'Atas · Bab 2', title: 'Zhun di Fajar, Meng di Senja · Siklus 60' },
    ch03_najia: { label: 'Atas · Bab 3', title: 'NaJia Bulan · Enam Trigram Sepanjang Bulan' },
    ch04_fujian: { label: 'Atas · Bab 4', title: 'Kembali (Fu) · Awal Pembaruan Batin' },
    ch05_sanbao: { label: 'Atas · Bab 7', title: 'Jaga Tiga Pusaka: Telinga, Mata, Mulut' },
    ch06_yangji: { label: 'Atas · Bab 6', title: 'Fondasi Keheningan dan Kelapangan Batin' },
    ch07_zhibai: { label: 'Atas · Bab 8', title: 'Kenali yang Terang, Jaga yang Teduh · Air Ginjal' },
    ch08_guixing: { label: 'Atas · Bab 9', title: 'Air & Api Saling Menyeimbangkan menuju Ketenangan' },
    ch09_kanli: { label: 'Tengah · Bab 1', title: 'Sari Bulan Kan · Cahaya Surya Li' },
    ch10_huishuo: { label: 'Tengah · Bab 2', title: 'Penyatuan Bulan Baru · Kesatuan Hening' },
    ch11_xingde: { label: 'Tengah · Pintu Mao-You', title: 'Ekuinoks Mao-You · Pemandian Surya Seimbang' },
    ch12_xiaoxi_zi_fu: { label: 'Tengah · Zi (23.00–01.00)', title: 'Jam Zi · Kembali (Fu): Percikan Pertama Yang' },
    ch13_xiaoxi_chou_lin: { label: 'Tengah · Chou (01.00–03.00)', title: 'Jam Chou · Mendekat (Lin): Tumbuh Tenang' },
    ch14_xiaoxi_yin_tai: { label: 'Tengah · Yin (03.00–05.00)', title: 'Jam Yin · Damai (Tai): Harmoni Subuh' },
    ch15_xiaoxi_mao_dazhuang: { label: 'Tengah · Mao (05.00–07.00)', title: 'Jam Mao · Daya Besar: Gerbang Pagi' },
    ch16_xiaoxi_chen_guai: { label: 'Tengah · Chen (07.00–09.00)', title: 'Jam Chen · Terobosan (Guai): Singkap Kabut Pagi' },
    ch17_xiaoxi_si_qian: { label: 'Tengah · Si (09.00–11.00)', title: 'Jam Si · Langit Kreatif (Qian): Terang Penuh' },
    ch18_xiaoxi_wu_gou: { label: 'Tengah · Wu (11.00–13.00)', title: 'Jam Wu · Pertemuan (Gou): Titik Balik Siang' },
    ch19_xiaoxi_wei_dun: { label: 'Tengah · Wei (13.00–15.00)', title: 'Jam Wei · Mundur (Dun): Hemat Vitalitas' },
    ch20_xiaoxi_shen_pi: { label: 'Tengah · Shen (15.00–17.00)', title: 'Jam Shen · Terhenti (Pi): Hidrasi & Lancarkan' },
    ch21_xiaoxi_you_guan: { label: 'Tengah · You (17.00–19.00)', title: 'Jam You · Perenungan (Guan): Gerbang Senja' },
    ch22_xiaoxi_xu_bo: { label: 'Tengah · Xu (19.00–21.00)', title: 'Jam Xu · Melucuti (Bo): Lepaskan Pikiran Riuh' },
    ch23_xiaoxi_hai_kun: { label: 'Tengah · Hai (21.00–23.00)', title: 'Jam Hai · Bumi Murni (Kun): Pulang ke Akar' },
    ch24_liuzhu_chanv: { label: 'Bawah · Inti Alkimia', title: 'Api Jantung & Air Ginjal · Menenangkan Batin Liar' },
    ch25_bianwei_dingqi: { label: 'Bawah · Peringatan & Syair', title: 'Hindari Ekstrem Palsu · Nyanyian Wadah Batin' },
  },
};

function resolveCantongqiBookExtendedLocale(
  language?: string
): CantongqiBookExtendedLocale | null {
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const norm = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(CANTONGQI_BOOK_CHAPTER_I18N, norm)
    ? (norm as CantongqiBookExtendedLocale)
    : null;
}

/**
 * Localizes any of the 25 Cantongqi Classic Book chapters' volume/chapter labels and titles
 * across all 16 locales + legacy `in-ID` alias, preventing English phrasebook fallbacks.
 */
export function localizeCantongqiBookChapter(
  chapter: Pick<
    CantongqiChapter,
    'id' | 'chapterLabelZh' | 'chapterLabelEn' | 'chapterLabelEs' | 'titleZh' | 'titleEn' | 'titleEs'
  >,
  language?: string
): LocalizedCantongqiChapterMeta {
  if (isTraditionalChineseLanguage(language)) {
    return {
      label: toZhHantCantongqiText(chapter.chapterLabelZh),
      title: toZhHantCantongqiText(chapter.titleZh),
    };
  }
  if (isChineseLanguage(language)) {
    return {
      label: chapter.chapterLabelZh,
      title: chapter.titleZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      label: chapter.chapterLabelEs,
      title: chapter.titleEs,
    };
  }
  const ext = resolveCantongqiBookExtendedLocale(language);
  if (ext) {
    const bundle = CANTONGQI_BOOK_CHAPTER_I18N[ext];
    if (Object.prototype.hasOwnProperty.call(bundle, chapter.id)) {
      return bundle[chapter.id];
    }
  }
  return {
    label: chapter.chapterLabelEn,
    title: chapter.titleEn,
  };
}
