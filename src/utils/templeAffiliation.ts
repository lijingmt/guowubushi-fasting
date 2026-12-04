import type { Language } from '../i18n/translations';
import type { TempleAffiliation, TempleAffiliationRole } from '../types';
export type { TempleAffiliationRole } from '../types';

export interface TempleAffiliationRoleMeta {
  id: TempleAffiliationRole;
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

export const TEMPLE_AFFILIATION_ROLES: readonly TempleAffiliationRoleMeta[] = [
  {
    id: 'resident',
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
] as const;

export function normalizeDharmaTitle(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return undefined;
  return cleaned.slice(0, 24);
}

export function isValidTempleAffiliation(value: unknown): value is TempleAffiliation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Partial<TempleAffiliation>;
  return (
    typeof v.siteId === 'string' &&
    v.siteId.trim().length > 0 &&
    (v.role === 'resident' || v.role === 'guest_monk') &&
    typeof v.updatedAt === 'number' &&
    Number.isFinite(v.updatedAt)
  );
}

export function getTempleAffiliationRoleMeta(
  role: TempleAffiliationRole
): TempleAffiliationRoleMeta {
  return TEMPLE_AFFILIATION_ROLES.find((item) => item.id === role) || TEMPLE_AFFILIATION_ROLES[0];
}

export function formatTempleAffiliationBadge(
  affiliation: TempleAffiliation | null | undefined,
  siteDisplayName: string | null,
  language: Language
): string | null {
  if (!isValidTempleAffiliation(affiliation) || !siteDisplayName) return null;
  const meta = getTempleAffiliationRoleMeta(affiliation.role);
  const title = normalizeDharmaTitle(affiliation.dharmaTitle);

  if (language === 'zh-Hant') {
    return `${meta.icon} ${siteDisplayName} · ${meta.labelZhHant}${title ? `（${title}）` : ''}`;
  }
  if (language === 'zh') {
    return `${meta.icon} ${siteDisplayName} · ${meta.labelZh}${title ? `（${title}）` : ''}`;
  }
  if (language === 'es') {
    return `${meta.icon} ${siteDisplayName} · ${meta.labelEs}${title ? ` (${title})` : ''}`;
  }
  return `${meta.icon} ${siteDisplayName} · ${meta.labelEn}${title ? ` (${title})` : ''}`;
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
}

export function getTempleAffiliationCopy(language: Language): TempleAffiliationCopy {
  if (language === 'zh-Hant') {
    return {
      sectionTitle: '🧘 寺院修行人身份標注',
      sectionHint: '若您為本寺常住/修行人或行腳掛單和尚，可於下方點選歸屬或掛單此寺（再次點擊取消）',
      dharmaPlaceholder: '選填法號 / 稱呼（如：釋慧心、清風道人）',
      locateBtn: '定位寺院',
      clearBtn: '取消標注',
      myStatusTitle: '我的寺院修行身份',
      unsetLabel: '未標注（於全球寺院地圖任選歸屬/掛單）',
      saveTitleBtn: '更新稱呼',
      settingsLabel: '寺院歸屬 / 掛單身份',
    };
  }
  if (language === 'zh') {
    return {
      sectionTitle: '🧘 寺院修行人身份标注',
      sectionHint: '若您为本寺常住/修行人或行脚挂单和尚，可在下方点击归属或挂单此寺（再次点击可取消）',
      dharmaPlaceholder: '选填法号 / 称呼（如：释慧心、清风道人）',
      locateBtn: '定位寺院',
      clearBtn: '取消标注',
      myStatusTitle: '我的寺院修行身份',
      unsetLabel: '未标注（可在全球寺院地图任选归属/挂单）',
      saveTitleBtn: '更新称呼',
      settingsLabel: '寺院归属 / 挂单身份',
    };
  }
  if (language === 'es') {
    return {
      sectionTitle: '🧘 Afiliación de Practicante en el Templo',
      sectionHint: 'Marca este templo como tu residencia habitual o estancia temporal como monje huésped.',
      dharmaPlaceholder: 'Nombre dhármico o título opcional (máx. 24 caracteres)',
      locateBtn: 'Ubicar',
      clearBtn: 'Quitar',
      myStatusTitle: 'Mi Afiliación Monástica',
      unsetLabel: 'Sin definir (elígelo en el Mapa de Templos)',
      saveTitleBtn: 'Guardar',
      settingsLabel: 'Templo / Afiliación Monástica',
    };
  }
  return {
    sectionTitle: '🧘 Monastery Practitioner Affiliation',
    sectionHint: 'Mark this sacred monastery as your home residence or visiting guest-monk stay (tap again to clear).',
    dharmaPlaceholder: 'Optional Dharma name / title (max 24 chars)',
    locateBtn: 'Locate',
    clearBtn: 'Clear',
    myStatusTitle: 'My Monastery Affiliation',
    unsetLabel: 'Unset (choose Resident or Guest Monk on World Map)',
    saveTitleBtn: 'Save Title',
    settingsLabel: 'Monastery Affiliation',
  };
}
