import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import type { TempleAffiliation, TempleAffiliationRole } from '../types';
export type { TempleAffiliationRole } from '../types';

export interface TempleAffiliationRoleMeta {
  id: TempleAffiliationRole;
  requiresSite: boolean;
  icon: string;
  labelZh: string;
  labelZhHant: string;
  labelEn: string;
  labelEs: string;
  shortZh: string;
  shortZhHant: string;
  shortEn: string;
  shortEs: string;
  actionZh: string;
  actionZhHant: string;
  actionEn: string;
  actionEs: string;
  activeZh: string;
  activeZhHant: string;
  activeEn: string;
  activeEs: string;
}

export const ALL_PRACTITIONER_ROLES: readonly TempleAffiliationRoleMeta[] = [
  {
    id: 'resident',
    requiresSite: true,
    icon: '🏛️',
    labelZh: '本寺归属修行人',
    labelZhHant: '本寺歸屬修行人',
    labelEn: 'Resident Practitioner',
    labelEs: 'Residente del Templo',
    shortZh: '归属',
    shortZhHant: '歸屬',
    shortEn: 'Resident',
    shortEs: 'Residente',
    actionZh: '🏛️ 归属本寺（寺院修行人）',
    actionZhHant: '🏛️ 歸屬本寺（寺院修行人）',
    actionEn: '🏛️ Mark Resident Affiliation',
    actionEs: '🏛️ Marcar como Residente',
    activeZh: '🏛️ 已归属本寺 · 修行人',
    activeZhHant: '🏛️ 已歸屬本寺 · 修行人',
    activeEn: '🏛️ Affiliated Resident',
    activeEs: '🏛️ Residente Vinculado',
  },
  {
    id: 'guest_monk',
    requiresSite: true,
    icon: '🥢',
    labelZh: '挂单和尚 / 云水僧',
    labelZhHant: '掛單和尚 / 雲水僧',
    labelEn: 'Guest Monk',
    labelEs: 'Monje Huésped',
    shortZh: '挂单',
    shortZhHant: '掛單',
    shortEn: 'Guest Monk',
    shortEs: 'Huésped',
    actionZh: '🥢 标注挂单和尚',
    actionZhHant: '🥢 標注掛單和尚',
    actionEn: '🥢 Mark Guest Monk',
    actionEs: '🥢 Marcar Monje Huésped',
    activeZh: '🥢 已挂单此寺 · 挂单和尚',
    activeZhHant: '🥢 已掛單此寺 · 掛單和尚',
    activeEn: '🥢 Visiting Guest Monk',
    activeEs: '🥢 Monje Huésped Aquí',
  },
  {
    id: 'home_lay',
    requiresSite: false,
    icon: '🏠',
    labelZh: '在家修持',
    labelZhHant: '在家修持',
    labelEn: 'Home Practice',
    labelEs: 'Práctica en Casa',
    shortZh: '在家修持',
    shortZhHant: '在家修持',
    shortEn: 'At Home',
    shortEs: 'En Casa',
    actionZh: '🏠 在家修持',
    actionZhHant: '🏠 在家修持',
    actionEn: '🏠 Practice at Home',
    actionEs: '🏠 Practicar en Casa',
    activeZh: '🏠 在家修持中',
    activeZhHant: '🏠 在家修持中',
    activeEn: '🏠 Practicing at Home',
    activeEs: '🏠 Practicando en Casa',
  },
  {
    id: 'custom',
    requiresSite: false,
    icon: '✍️',
    labelZh: '自定义修行状态',
    labelZhHant: '自定義修行狀態',
    labelEn: 'Custom Status',
    labelEs: 'Estado Personalizado',
    shortZh: '自定义',
    shortZhHant: '自定義',
    shortEn: 'Custom',
    shortEs: 'Personal',
    actionZh: '✍️ 自定义状态',
    actionZhHant: '✍️ 自定義狀態',
    actionEn: '✍️ Custom Status',
    actionEs: '✍️ Estado Propio',
    activeZh: '✍️ 已设定自定义状态',
    activeZhHant: '✍️ 已設定自定義狀態',
    activeEn: '✍️ Custom Status Active',
    activeEs: '✍️ Estado Activo',
  },
] as const;

/** Monastery-bound roles shown inside each world monastery card. */
export const TEMPLE_AFFILIATION_ROLES: readonly TempleAffiliationRoleMeta[] = [
  ALL_PRACTITIONER_ROLES[0],
  ALL_PRACTITIONER_ROLES[1],
] as const;

export interface CustomStatusPreset {
  id: string;
  zh: string;
  zhHant: string;
  en: string;
  es: string;
}

export const CUSTOM_STATUS_PRESETS: readonly CustomStatusPreset[] = [
  { id: 'retreat', zh: '闭关禅修', zhHant: '閉關禪修', en: 'Solo Retreat', es: 'Retiro' },
  { id: 'mountain', zh: '山林静修', zhHant: '山林靜修', en: 'Mountain Quiet', es: 'Monte' },
  { id: 'wandering', zh: '行脚游方', zhHant: '行腳遊方', en: 'Wandering Practice', es: 'Peregrino' },
  { id: 'vow', zh: '持午精进', zhHant: '持午精進', en: 'Noon-Fast Vow', es: 'Ayuno Mediodía' },
] as const;

const INVISIBLE_STRIP_REGEX = /[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g;

const isHantLang = (lang: unknown): boolean => {
  const s = typeof lang === 'string' ? lang.trim() : '';
  return !/^zh[-_]hans\b/i.test(s) && (s === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(s));
};
const isZhLang = (lang: unknown): boolean => {
  const s = typeof lang === 'string' ? lang.trim() : '';
  return s === 'zh' || isHantLang(s) || /^zh(?:[-_]|$)/i.test(s);
};
const isEsLang = (lang: unknown): boolean => {
  const s = typeof lang === 'string' ? lang.trim() : '';
  return s === 'es' || /^es[-_]/i.test(s);
};

type AffiliationExtendedLocale =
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

type AffiliationExtendedDictLocale = Exclude<
  AffiliationExtendedLocale,
  'zh' | 'zh-Hant' | 'en' | 'es'
>;

function resolveAffiliationExtendedLocale(lang: unknown): AffiliationExtendedLocale {
  if (isHantLang(lang)) return 'zh-Hant';
  if (isZhLang(lang)) return 'zh';
  if (isEsLang(lang)) return 'es';
  const raw = typeof lang === 'string' ? lang.trim().toLowerCase().replace(/_/g, '-') : '';
  const base = raw.split('-')[0];
  const canonical = base === 'in' ? 'id' : base;
  if (
    canonical === 'ja' ||
    canonical === 'ko' ||
    canonical === 'fr' ||
    canonical === 'de' ||
    canonical === 'pt' ||
    canonical === 'it' ||
    canonical === 'ru' ||
    canonical === 'ar' ||
    canonical === 'hi' ||
    canonical === 'th' ||
    canonical === 'vi' ||
    canonical === 'id'
  ) {
    return canonical;
  }
  return 'en';
}

export const TEMPLE_ROLE_LABEL_I18N: Record<
  AffiliationExtendedDictLocale,
  Record<'resident' | 'guest_monk' | 'home_lay', string>
> = {
  ja: {
    resident: '本寺の修行者',
    guest_monk: '滞在中の客僧',
    home_lay: '自宅での修行',
  },
  ko: {
    resident: '사찰 상주 수행자',
    guest_monk: '방문 객승',
    home_lay: '재가 수행',
  },
  fr: {
    resident: 'Pratiquant résident',
    guest_monk: 'Moine visiteur',
    home_lay: 'Pratique à domicile',
  },
  de: {
    resident: 'Ansässiger Praktizierender',
    guest_monk: 'Gastmönch',
    home_lay: 'Praxis zu Hause',
  },
  pt: {
    resident: 'Praticante residente',
    guest_monk: 'Monge visitante',
    home_lay: 'Prática em casa',
  },
  it: {
    resident: 'Praticante residente',
    guest_monk: 'Monaco ospite',
    home_lay: 'Pratica a casa',
  },
  ru: {
    resident: 'Практик монастыря',
    guest_monk: 'Странствующий монах',
    home_lay: 'Домашняя практика',
  },
  ar: {
    resident: 'ممارس مقيم بالدير',
    guest_monk: 'راهب زائر',
    home_lay: 'ممارسة في المنزل',
  },
  hi: {
    resident: 'मठ आवासीय साधक',
    guest_monk: 'अतिथि भिक्षु',
    home_lay: 'घर पर साधना',
  },
  th: {
    resident: 'ผู้ปฏิบัติธรรมประจำวัด',
    guest_monk: 'พระอาคันตุกะ',
    home_lay: 'ปฏิบัติธรรมที่บ้าน',
  },
  vi: {
    resident: 'Hành giả thường trú',
    guest_monk: 'Tăng khách vân du',
    home_lay: 'Tu tập tại gia',
  },
  id: {
    resident: 'Praktisi Tetap Wihara',
    guest_monk: 'Biksu Tamu',
    home_lay: 'Praktik di Rumah',
  },
};

export const CUSTOM_STATUS_PRESETS_I18N: Record<
  AffiliationExtendedDictLocale,
  Record<string, string>
> = {
  ja: {
    retreat: 'ひとり禅リトリート',
    mountain: '山林での静修',
    wandering: '行脚・雲水の修行',
    vow: '正午断食の誓い',
  },
  ko: {
    retreat: '홀로 참선 집중',
    mountain: '산속 고요한 수행',
    wandering: '유랑 행각 수행',
    vow: '정오 단식 서원',
  },
  fr: {
    retreat: 'Retraite solitaire',
    mountain: 'Calme en montagne',
    wandering: 'Pratique itinérante',
    vow: 'Vœu de jeûne de midi',
  },
  de: {
    retreat: 'Stiller Rückzug',
    mountain: 'Bergstille',
    wandering: 'Wanderpraxis',
    vow: 'Mittagsfasten-Gelübde',
  },
  pt: {
    retreat: 'Retiro solitário',
    mountain: 'Silêncio na montanha',
    wandering: 'Prática errante',
    vow: 'Voto de jejum ao meio-dia',
  },
  it: {
    retreat: 'Ritiro solitario',
    mountain: 'Quiete in montagna',
    wandering: 'Pratica itinerante',
    vow: 'Voto del digiuno meridiano',
  },
  ru: {
    retreat: 'Уединённый ретрит',
    mountain: 'Горная тишина',
    wandering: 'Странствующая практика',
    vow: 'Обет полуденного поста',
  },
  ar: {
    retreat: 'خلوة تأمل فردية',
    mountain: 'سكون الجبال',
    wandering: 'ارتحال للتأمل',
    vow: 'عهد صيام ما بعد الظهر',
  },
  hi: {
    retreat: 'एकांत ध्यान साधना',
    mountain: 'पर्वतीय मौन साधना',
    wandering: 'भ्रमणशील साधना',
    vow: 'मध्याह्न उपवास व्रत',
  },
  th: {
    retreat: 'ปลีกวิเวกภาวนา',
    mountain: 'วิเวกกลางขุนเขา',
    wandering: 'ธุดงค์ปฏิบัติธรรม',
    vow: 'อธิษฐานงดหลังเที่ยง',
  },
  vi: {
    retreat: 'Tịnh tu một mình',
    mountain: 'Tĩnh tu nơi núi rừng',
    wandering: 'Du phương hành đạo',
    vow: 'Nguyện quá ngọ bất thực',
  },
  id: {
    retreat: 'Retret Sunyi Mandiri',
    mountain: 'Keheningan Pegunungan',
    wandering: 'Praktik Pengembaraan',
    vow: 'Nazar Puasa Tengah Hari',
  },
};

/**
 * Resolves a custom practitioner status preset pill in all 16 locales.
 */
export function localizeCustomStatusPreset(
  preset: CustomStatusPreset,
  language?: Language | string
): string {
  const loc = resolveAffiliationExtendedLocale(language);
  if (loc === 'zh-Hant') return preset.zhHant;
  if (loc === 'zh') return preset.zh;
  if (loc === 'es') return preset.es;
  if (loc === 'en') return preset.en;
  return CUSTOM_STATUS_PRESETS_I18N[loc]?.[preset.id] ?? preset.en;
}

export function normalizeDharmaTitle(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(INVISIBLE_STRIP_REGEX, '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return undefined;
  return cleaned.slice(0, 24);
}

export function normalizeCustomStatus(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(INVISIBLE_STRIP_REGEX, '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return undefined;
  return cleaned.slice(0, 28);
}

export function isValidTempleAffiliation(value: unknown): value is TempleAffiliation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Partial<TempleAffiliation>;
  if (typeof v.updatedAt !== 'number' || !Number.isFinite(v.updatedAt)) return false;

  if (v.role === 'resident' || v.role === 'guest_monk') {
    return typeof v.siteId === 'string' && v.siteId.trim().length > 0;
  }
  if (v.role === 'custom') {
    return Boolean(normalizeCustomStatus(v.customStatus));
  }
  if (v.role === 'home_lay') {
    return true;
  }
  return false;
}

export function getTempleAffiliationRoleMeta(
  role: TempleAffiliationRole
): TempleAffiliationRoleMeta {
  return ALL_PRACTITIONER_ROLES.find((item) => item.id === role) || ALL_PRACTITIONER_ROLES[0];
}

export function formatTempleAffiliationBadge(
  affiliation: TempleAffiliation | null | undefined,
  siteDisplayName: string | null,
  language: Language | string
): string | null {
  if (!isValidTempleAffiliation(affiliation)) return null;
  const title = normalizeDharmaTitle(affiliation.dharmaTitle);
  const hant = isHantLang(language);
  const zh = isZhLang(language);
  const es = isEsLang(language);
  const loc = resolveAffiliationExtendedLocale(language);

  if (affiliation.role === 'home_lay') {
    const meta = getTempleAffiliationRoleMeta('home_lay');
    if (hant) {
      return `${meta.icon} ${meta.labelZhHant}${title ? `（${title}）` : ''}`;
    }
    if (zh) {
      return `${meta.icon} ${meta.labelZh}${title ? `（${title}）` : ''}`;
    }
    if (es) {
      return `${meta.icon} ${meta.labelEs}${title ? ` (${title})` : ''}`;
    }
    const roleLabel =
      loc === 'zh' || loc === 'zh-Hant' || loc === 'es' || loc === 'en'
        ? meta.labelEn
        : TEMPLE_ROLE_LABEL_I18N[loc].home_lay;
    return `${meta.icon} ${roleLabel}${title ? ` (${title})` : ''}`;
  }

  if (affiliation.role === 'custom') {
    const status = normalizeCustomStatus(affiliation.customStatus);
    if (!status) return null;
    return `✍️ ${status}${title ? (zh ? `（${title}）` : ` (${title})`) : ''}`;
  }

  const cleanSite = typeof siteDisplayName === 'string'
    ? siteDisplayName.replace(INVISIBLE_STRIP_REGEX, '').trim()
    : '';
  if (!cleanSite) return null;
  const meta = getTempleAffiliationRoleMeta(affiliation.role);

  if (hant) {
    return `${meta.icon} ${cleanSite} · ${meta.labelZhHant}${title ? `（${title}）` : ''}`;
  }
  if (zh) {
    return `${meta.icon} ${cleanSite} · ${meta.labelZh}${title ? `（${title}）` : ''}`;
  }
  if (es) {
    return `${meta.icon} ${cleanSite} · ${meta.labelEs}${title ? ` (${title})` : ''}`;
  }
  const roleLabel =
    loc === 'zh' || loc === 'zh-Hant' || loc === 'es' || loc === 'en'
      ? meta.labelEn
      : TEMPLE_ROLE_LABEL_I18N[loc][affiliation.role === 'guest_monk' ? 'guest_monk' : 'resident'];
  return `${meta.icon} ${cleanSite} · ${roleLabel}${title ? ` (${title})` : ''}`;
}

export interface TempleAffiliationCopy {
  sectionTitle: string;
  sectionHint: string;
  dharmaPlaceholder: string;
  locateBtn: string;
  clearBtn: string;
  myStatusTitle: string;
  unsetLabel: string;
  saveTitleBtn: string;
  settingsLabel: string;
  homeLayBtn: string;
  homeLayActiveBtn: string;
  customBtn: string;
  customPlaceholder: string;
  saveCustomBtn: string;
  mapHint: string;
  modalTitle: string;
}

const TEMPLE_AFFILIATION_COPY_ID: TempleAffiliationCopy = {
  sectionTitle: '🧘 Afiliasi Praktisi Wihara',
  sectionHint: 'Tandai wihara suci ini sebagai tempat menetap atau singgah sebagai biksu tamu (ketuk lagi untuk hapus).',
  dharmaPlaceholder: 'Nama Dharma / gelar opsional (maks. 24 karakter)',
  locateBtn: 'Temukan',
  clearBtn: 'Hapus',
  myStatusTitle: 'Status Praktik Saya',
  unsetLabel: 'Belum diatur (Praktik di Rumah, Kustom, atau pilih Wihara)',
  saveTitleBtn: 'Simpan Gelar',
  settingsLabel: 'Status Praktik / Wihara',
  homeLayBtn: '🏠 Praktik di Rumah',
  homeLayActiveBtn: '🏠 Praktik di Rumah ✓',
  customBtn: '✍️ Status Kustom',
  customPlaceholder: 'Masukkan status praktik kustom (mis. Retret Sunyi...)',
  saveCustomBtn: 'Simpan Status',
  mapHint: 'Atau ketuk Praktisi Tetap / Biksu Tamu pada wihara mana pun',
  modalTitle: 'Status Praktik & Wihara',
};

export function getTempleAffiliationCopy(language: Language | string): TempleAffiliationCopy {
  if (resolveAffiliationExtendedLocale(language) === 'id') {
    return TEMPLE_AFFILIATION_COPY_ID;
  }
  if (isHantLang(language)) {
    return {
      sectionTitle: '🧘 寺院修行人身份標注',
      sectionHint: '若您為本寺常住/修行人或行腳掛單和尚，可於下方點選歸屬或掛單此寺（再次點擊取消）',
      dharmaPlaceholder: '選填法號 / 稱呼（如：釋慧心、清風居士）',
      locateBtn: '定位寺院',
      clearBtn: '取消標注',
      myStatusTitle: '我的修行身份 / 駐地',
      unsetLabel: '未標注（可選在家修持、自定義或點擊下方寺院）',
      saveTitleBtn: '更新稱呼',
      settingsLabel: '修行身份 / 寺院歸屬',
      homeLayBtn: '🏠 在家修持',
      homeLayActiveBtn: '🏠 在家修持中 ✓',
      customBtn: '✍️ 自定義狀態',
      customPlaceholder: '輸入自定義修行狀態（如：閉關禪修、茅蓬靜坐…）',
      saveCustomBtn: '儲存狀態',
      mapHint: '亦可於下方全球任意寺院中點擊「歸屬本寺」或「掛單和尚」',
      modalTitle: '修行身份與狀態設定',
    };
  }
  if (isZhLang(language)) {
    return {
      sectionTitle: '🧘 寺院修行人身份标注',
      sectionHint: '若您为本寺常住/修行人或行脚挂单和尚，可在下方点击归属或挂单此寺（再次点击可取消）',
      dharmaPlaceholder: '选填法号 / 称呼（如：释慧心、清风居士）',
      locateBtn: '定位寺院',
      clearBtn: '取消标注',
      myStatusTitle: '我的修行身份 / 驻地',
      unsetLabel: '未标注（可选在家修持、自定义或点击下方寺院）',
      saveTitleBtn: '更新称呼',
      settingsLabel: '修行身份 / 寺院归属',
      homeLayBtn: '🏠 在家修持',
      homeLayActiveBtn: '🏠 在家修持中 ✓',
      customBtn: '✍️ 自定义状态',
      customPlaceholder: '输入自定义修行状态（如：闭关禅修、茅蓬静坐…）',
      saveCustomBtn: '保存状态',
      mapHint: '亦可在下方全球任意寺院中点击「归属本寺」或「挂单和尚」',
      modalTitle: '修行身份与状态设置',
    };
  }
  if (isEsLang(language)) {
    return {
      sectionTitle: '🧘 Afiliación de Practicante en el Templo',
      sectionHint: 'Marca este templo como tu residencia habitual o estancia temporal como monje huésped.',
      dharmaPlaceholder: 'Nombre dhármico o título opcional (máx. 24)',
      locateBtn: 'Ubicar',
      clearBtn: 'Quitar',
      myStatusTitle: 'Mi Estado y Práctica',
      unsetLabel: 'Sin definir (En Casa, Personal o en Templo)',
      saveTitleBtn: 'Guardar',
      settingsLabel: 'Estado de Práctica / Templo',
      homeLayBtn: '🏠 Practicar en Casa',
      homeLayActiveBtn: '🏠 En Casa ✓',
      customBtn: '✍️ Estado Personalizado',
      customPlaceholder: 'Escribe tu estado personalizado (ej. Retiro…)',
      saveCustomBtn: 'Guardar',
      mapHint: 'O elige Residente / Monje Huésped en cualquier templo del mapa',
      modalTitle: 'Configurar Estado de Práctica',
    };
  }
  return {
    sectionTitle: tx(language, '🧘 Monastery Practitioner Affiliation'),
    sectionHint: tx(language, 'Mark this sacred monastery as your home residence or visiting guest-monk stay (tap again to clear).'),
    dharmaPlaceholder: tx(language, 'Optional Dharma name / title (max 24 chars)'),
    locateBtn: tx(language, 'Locate'),
    clearBtn: tx(language, 'Clear'),
    myStatusTitle: tx(language, 'My Practice Status'),
    unsetLabel: tx(language, 'Unset (Home Practice, Custom, or Monastery below)'),
    saveTitleBtn: tx(language, 'Save Title'),
    settingsLabel: tx(language, 'Practice Status / Monastery'),
    homeLayBtn: tx(language, '🏠 Home Practice'),
    homeLayActiveBtn: tx(language, '🏠 Practicing at Home ✓'),
    customBtn: tx(language, '✍️ Custom Status'),
    customPlaceholder: tx(language, 'Enter custom practice status (e.g. Solo Retreat...)'),
    saveCustomBtn: tx(language, 'Save Status'),
    mapHint: tx(language, 'Or tap Resident / Guest Monk on any monastery below'),
    modalTitle: tx(language, 'Practice Status & Monastery'),
  };
}
