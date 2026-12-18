import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { safeHexAlpha } from '../theme/colors';
import { Card } from '../components/Card';
import {
  getSacredSiteById,
  getSacredSiteRegionTitle,
  SACRED_RITE_LABELS,
  SACRED_SITES,
  TRADITION_LABELS,
} from '../data/sacredSites';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  projectLonLat,
  WORLD_ANTARCTICA_PATHS,
  WORLD_EQUATOR_PATH,
  WORLD_GLOBE_PATH,
  WORLD_GRATICULE_LAT_PATHS,
  WORLD_GRATICULE_LON_PATHS,
  WORLD_LAKE_PATHS,
  WORLD_LAND_PATHS,
  WORLD_TROPIC_PATHS,
} from '../data/worldMapPaths';
import { getSacredSiteCheckIns, saveSacredSiteCheckIn } from '../services/storage';
import { useApp } from '../context/AppContext';
import { getLocalDateString } from '../utils/date';
import { useForegroundInterval } from '../hooks/useForegroundInterval';
import { getLocalizedSacredSite } from '../utils/sacredSiteLocale';
import { PILGRIMAGE_ROUTES, computePilgrimageProgress, toZhHantPilgrimageText } from '../utils/pilgrimage';
import {
  CUSTOM_STATUS_PRESETS,
  TEMPLE_AFFILIATION_ROLES,
  formatTempleAffiliationBadge,
  getTempleAffiliationCopy,
  getTempleAffiliationRoleMeta,
  isValidTempleAffiliation,
  localizeCustomStatusPreset,
  normalizeCustomStatus,
  normalizeDharmaTitle,
  type TempleAffiliationRole,
} from '../utils/templeAffiliation';
import { fs, responsiveSize, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { SacredRegion, SacredRite, SacredSite, SacredSiteCheckIn, SacredTradition } from '../types';
import { tx, txf } from '../i18n/uiPhrasebook';

type FilterTradition = 'all' | SacredTradition;
type MapRegionFilter = 'all' | SacredRegion;

const MIN_MARKER_DISTANCE = 3.2;
const MIN_MAP_ZOOM = 1;
const DEFAULT_MAP_ZOOM = MIN_MAP_ZOOM;
const MAX_MAP_ZOOM = 20;
const SITE_LABEL_MIN_ZOOM = 5;
const PINCH_SENSITIVITY = 1.22;

const RITE_OPTIONS: SacredRite[] = ['visit', 'bow', 'lamp', 'meditation', 'chant'];

const getTodayString = () => getLocalDateString();

const projectWorld = (site: SacredSite) => ({
  ...projectLonLat(site.longitude, site.latitude),
});

const clampPoint = (point: { x: number; y: number }, padding = 18) => ({
  x: Math.max(padding, Math.min(MAP_WIDTH - padding, point.x)),
  y: Math.max(padding, Math.min(MAP_HEIGHT - padding, point.y)),
});

const clampMapTranslationValue = (value: number, size: number, scale: number) => {
  const maxOffset = Math.max(0, (size * (scale - 1)) / 2);
  return Math.max(-maxOffset, Math.min(maxOffset, value));
};

const getMapFocusPoint = (sites: SacredSite[]) => {
  if (sites.length === 0) {
    return { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 };
  }

  const points = sites.map((site) => projectWorld(site));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    if (point.x < minX) minX = point.x;
    if (point.x > maxX) maxX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.y > maxY) maxY = point.y;
  }

  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
};

const spreadMapPoints = (sites: SacredSite[]): Record<string, { x: number; y: number }> => {
  const points = sites.map((site, index) => ({
    id: site.id,
    index,
    ...clampPoint(projectWorld(site), 22),
  }));

  for (let iteration = 0; iteration < 8; iteration += 1) {
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const first = points[i];
        const second = points[j];
        let dx = second.x - first.x;
        let dy = second.y - first.y;
        let distance = Math.sqrt(dx * dx + dy * dy);

        if (distance >= MIN_MARKER_DISTANCE) {
          continue;
        }

        if (distance < 0.01) {
          const angle = ((first.index * 47 + second.index * 23) % 360) * (Math.PI / 180);
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          distance = 1;
        }

        const push = (MIN_MARKER_DISTANCE - distance) / 2;
        const offsetX = (dx / distance) * push;
        const offsetY = (dy / distance) * push;
        const nextFirst = clampPoint({ x: first.x - offsetX, y: first.y - offsetY }, 22);
        const nextSecond = clampPoint({ x: second.x + offsetX, y: second.y + offsetY }, 22);
        first.x = nextFirst.x;
        first.y = nextFirst.y;
        second.x = nextSecond.x;
        second.y = nextSecond.y;
      }
    }
  }

  return points.reduce<Record<string, { x: number; y: number }>>((acc, point) => {
    acc[point.id] = { x: point.x, y: point.y };
    return acc;
  }, Object.create(null) as Record<string, { x: number; y: number }>);
};

export const TempleMapScreen: React.FC<{ embedded?: boolean }> = React.memo(({ embedded = false }) => {
  const insets = useSafeAreaInsets();
  const rl = useResponsiveLayout();
  const rawSvgId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const atlasBackdropId = `atlasBackdrop_${rawSvgId}`;
  const oceanFillId = `oceanFill_${rawSvgId}`;
  const landFillId = `landFill_${rawSvgId}`;
  const globeClipId = `globeClip_${rawSvgId}`;
  const { colors, isDarkMode, language, recordShareAction, stats, settings, updateSettings } = useApp();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isHant || langLower === 'zh' || langLower.startsWith('zh-');
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhText = (s: string) => (isHant ? toZhHantPilgrimageText(s) : s);
  const isDarkTheme = isDarkMode;
  const checkingInRef = useRef(false);
  const sharingRef = useRef(false);
  const isMountedRef = useRef(true);
  const [today, setToday] = useState(() => getTodayString());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useForegroundInterval(() => {
    const next = getTodayString();
    setToday((prev) => (prev === next ? prev : next));
  }, 60000);
  const getSiteDisplayName = (site: SacredSite) => (isZh ? zhText(site.name) : site.localName || site.name);
  const [region, setRegion] = useState<MapRegionFilter>('all');
  const [tradition, setTradition] = useState<FilterTradition>('all');
  const pilgrimage = useMemo(
    () => computePilgrimageProgress(stats, settings.selectedPilgrimageRouteId),
    [stats, settings.selectedPilgrimageRouteId]
  );
  const routePolylinePath = useMemo(() => {
    const coords = pilgrimage.stops
      .filter((s) => region === 'all' || s.site.region === region)
      .map((s) => clampPoint(projectWorld(s.site), 22));
    if (coords.length < 2) return '';
    return coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  }, [pilgrimage.stops, region]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(SACRED_SITES[0]?.id || '');
  const [selectedRite, setSelectedRite] = useState<SacredRite>('bow');
  const [checkIns, setCheckIns] = useState<SacredSiteCheckIn[]>([]);
  const [detailOpen, setDetailOpen] = useState(false);
  const affiliation = isValidTempleAffiliation(settings.templeAffiliation)
    ? settings.templeAffiliation
    : null;
  const affiliatedSite = affiliation?.siteId
    ? getSacredSiteById(affiliation.siteId) || null
    : null;
  const affiliationCopy = getTempleAffiliationCopy(language);
  const [dharmaInput, setDharmaInput] = useState<string>(affiliation?.dharmaTitle || '');
  const [customStatusInput, setCustomStatusInput] = useState<string>(
    affiliation?.customStatus || ''
  );
  const [showCustomStatusEditor, setShowCustomStatusEditor] = useState<boolean>(false);
  const [mapZoom, setMapZoom] = useState(DEFAULT_MAP_ZOOM);
  const [mapViewportWidth, setMapViewportWidth] = useState(0);
  const mapScale = useSharedValue(DEFAULT_MAP_ZOOM);
  const savedMapScale = useSharedValue(DEFAULT_MAP_ZOOM);
  const mapTranslateX = useSharedValue(0);
  const mapTranslateY = useSharedValue(0);
  const savedMapTranslateX = useSharedValue(0);
  const savedMapTranslateY = useSharedValue(0);
  const mapBoundsWidth = useSharedValue(360);
  const mapBoundsHeight = useSharedValue(200);

  const baseMapWidth = Math.max(240, mapViewportWidth || Math.min(360, Math.round(rl.effectiveContentWidth)));
  const baseMapHeight = (baseMapWidth * MAP_HEIGHT) / MAP_WIDTH;
  const animatedMapStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: mapScale.value },
      { translateX: mapTranslateX.value },
      { translateY: mapTranslateY.value },
    ],
  }));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const records = await getSacredSiteCheckIns();
        if (active && isMountedRef.current) setCheckIns(records);
      } catch {
        // ignore check-in hydration failure
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setDharmaInput(affiliation?.dharmaTitle || '');
  }, [affiliation?.dharmaTitle]);

  useEffect(() => {
    setCustomStatusInput(affiliation?.customStatus || '');
  }, [affiliation?.customStatus]);

  const handleToggleHomeLay = () => {
    void Haptics.selectionAsync().catch(() => {});
    if (affiliation?.role === 'home_lay') {
      void updateSettings({ templeAffiliation: null }).catch(() => {});
      return;
    }
    setShowCustomStatusEditor(false);
    void updateSettings({
      templeAffiliation: {
        role: 'home_lay',
        dharmaTitle: normalizeDharmaTitle(dharmaInput),
        updatedAt: Date.now(),
      },
    }).catch(() => {});
  };

  const handleSaveCustomStatus = (overrideText?: string) => {
    void Haptics.selectionAsync().catch(() => {});
    const cleaned = normalizeCustomStatus(overrideText ?? customStatusInput);
    if (!cleaned) return;
    setCustomStatusInput(cleaned);
    setShowCustomStatusEditor(false);
    void updateSettings({
      templeAffiliation: {
        role: 'custom',
        customStatus: cleaned,
        dharmaTitle: normalizeDharmaTitle(dharmaInput),
        updatedAt: Date.now(),
      },
    }).catch(() => {});
  };

  const handleToggleAffiliation = (site: SacredSite, role: TempleAffiliationRole) => {
    void Haptics.selectionAsync().catch(() => {});
    if (affiliation && affiliation.siteId === site.id && affiliation.role === role) {
      void updateSettings({ templeAffiliation: null }).catch(() => {});
      return;
    }
    void updateSettings({
      templeAffiliation: {
        siteId: site.id,
        role,
        dharmaTitle: normalizeDharmaTitle(dharmaInput),
        updatedAt: Date.now(),
      },
    }).catch(() => {});
  };

  const handleSaveDharmaTitleForSite = (site: SacredSite) => {
    if (!affiliation || affiliation.siteId !== site.id) return;
    const nextTitle = normalizeDharmaTitle(dharmaInput);
    if (nextTitle === affiliation.dharmaTitle) return;
    void updateSettings({
      templeAffiliation: {
        ...affiliation,
        dharmaTitle: nextTitle,
        updatedAt: Date.now(),
      },
    }).catch(() => {});
  };

  useEffect(() => {
    mapBoundsWidth.value = baseMapWidth;
    mapBoundsHeight.value = baseMapHeight;
  }, [baseMapHeight, baseMapWidth]);

  const filteredSites = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return SACRED_SITES.filter((site) => {
      const matchesRegion = region === 'all' || site.region === region;
      const matchesTradition = tradition === 'all' || site.tradition === tradition;
      const text = `${site.name} ${site.localName || ''} ${site.country} ${site.province || ''} ${site.city} ${site.address}`.toLowerCase();
      const matchesKeyword = !keyword || text.includes(keyword);
      return matchesRegion && matchesTradition && matchesKeyword;
    });
  }, [query, region, tradition]);

  const sitesForCurrentMap = useMemo(
    () =>
      filteredSites.length > 0
        ? filteredSites
        : region === 'all'
          ? SACRED_SITES
          : SACRED_SITES.filter((site) => site.region === region),
    [filteredSites, region]
  );

  const mapPointsById = useMemo(
    () => spreadMapPoints(sitesForCurrentMap),
    [sitesForCurrentMap]
  );

  useEffect(() => {
    mapScale.value = DEFAULT_MAP_ZOOM;
    savedMapScale.value = DEFAULT_MAP_ZOOM;
    mapTranslateX.value = 0;
    mapTranslateY.value = 0;
    savedMapTranslateX.value = 0;
    savedMapTranslateY.value = 0;
    setMapZoom(DEFAULT_MAP_ZOOM);
  }, [baseMapHeight, baseMapWidth, region]);

  useEffect(() => {
    if (!filteredSites.some((site) => site.id === selectedId)) {
      setSelectedId(filteredSites[0]?.id || SACRED_SITES[0]?.id || '');
    }
  }, [filteredSites, selectedId]);

  const selectedSite = getSacredSiteById(selectedId) || filteredSites[0] || SACRED_SITES[0];
  const todaySiteCheckIn = selectedSite
    ? checkIns.find((item) => item.siteId === selectedSite.id && item.date === today)
    : undefined;
  const visitedSiteIds = useMemo(
    () => new Set(checkIns.map((item) => item.siteId)),
    [checkIns]
  );
  const regionCount =
    region === 'all'
      ? SACRED_SITES.length
      : SACRED_SITES.filter((site) => site.region === region).length;

  const copy = {
    title: isHant ? '地圖' : isZh ? '地图' : isEs ? 'Mapa' : tx(language, "Map"),
    subtitle: isHant ? '世界寺觀道場朝禮地圖' : isZh ? '世界寺观道场朝礼地图' : isEs ? 'Mapa mundial de lugares sagrados' : tx(language, "World temple pilgrimage map"),
    search: isHant ? '搜尋寺名、城市、國家' : isZh ? '搜索寺名、城市、国家' : isEs ? 'Buscar templo, ciudad, país' : tx(language, "Search temple, city, country"),
    all: isZh ? '全部' : isEs ? 'Todos' : tx(language, "All"),
    world: isZh ? '全球' : isEs ? 'Mundo' : tx(language, "World"),
    china: isHant ? '中國' : isZh ? '中国' : tx(language, "China"),
    global: isZh ? '海外' : isEs ? 'Exterior' : tx(language, "Overseas"),
    checked: isZh ? '已打卡' : isEs ? 'Visitados' : tx(language, "Checked in"),
    mapPoints: isHant ? '道場點位' : isZh ? '道场点位' : isEs ? 'Sitios sagrados' : tx(language, "Sacred sites"),
    todayDone: isHant ? '今日已朝禮' : isZh ? '今日已朝礼' : isEs ? 'Visitado hoy' : tx(language, "Done today"),
    checkIn: isZh ? '打卡祭拜' : isEs ? 'Registrar visita' : tx(language, "Check in"),
    share: isHant ? '分享記錄' : isZh ? '分享记录' : isEs ? 'Compartir' : tx(language, "Share"),
    details: isHant ? '詳情' : isZh ? '详情' : isEs ? 'Detalles' : tx(language, "Details"),
    source: isHant ? '資料來源' : isZh ? '资料来源' : isEs ? 'Fuente' : tx(language, "Source"),
    contact: isHant ? '聯繫' : isZh ? '联系' : isEs ? 'Contacto' : tx(language, "Contact"),
    steward: isZh ? '主持/管理' : isEs ? 'Abad / encargado' : tx(language, "Abbot / steward"),
    focus: isHant ? '朝禮重點' : isZh ? '朝礼重点' : isEs ? 'Enfoque' : tx(language, "Pilgrimage focus"),
    etiquette: isHant ? '禮儀' : isZh ? '礼仪' : isEs ? 'Etiqueta' : tx(language, "Etiquette"),
    records: isHant ? '最近打卡' : isZh ? '最近打卡' : isEs ? 'Visitas recientes' : tx(language, "Recent check-ins"),
    noRecords: isHant ? '還沒有寺觀打卡' : isZh ? '还没有寺观打卡' : isEs ? 'Aún no hay visitas registradas' : tx(language, "No temple check-ins yet"),
  };

  const getRiteLabel = (rite: string) => {
    const entry = Object.prototype.hasOwnProperty.call(SACRED_RITE_LABELS, rite)
      ? SACRED_RITE_LABELS[rite]
      : undefined;
    if (!entry) return rite;
    return isZh ? zhText(entry.zh) : tx(language, entry.en);
  };

  const getTraditionLabel = (tr: SacredTradition) => {
    const entry = Object.prototype.hasOwnProperty.call(TRADITION_LABELS, tr)
      ? TRADITION_LABELS[tr]
      : undefined;
    if (!entry) return String(tr);
    return isZh ? zhText(entry.zh) : tx(language, entry.en);
  };

  const handleSelectSite = (site: SacredSite) => {
    void Haptics.selectionAsync().catch(() => {});
    setSelectedId(site.id);
    setDetailOpen(true);
  };

  const handleCheckIn = async () => {
    if (!selectedSite || checkingInRef.current) return;
    checkingInRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      const localizedSite = getLocalizedSacredSite(selectedSite, language);
      const label = getRiteLabel(selectedRite);
      const record: SacredSiteCheckIn = {
        id: `${selectedSite.id}-${today}`,
        siteId: selectedSite.id,
        date: today,
        timestamp: Date.now(),
        rite: selectedRite,
        note: `${getSiteDisplayName(selectedSite)} · ${label}`,
      };
      const nextRecords = await saveSacredSiteCheckIn(record);
      if (!isMountedRef.current) return;
      setCheckIns(nextRecords);
      Alert.alert(
        isHant ? '已完成朝禮打卡' : isZh ? '已完成朝礼打卡' : tx(language, "Check-in saved"),
        isHant
          ? `今天在「${zhText(selectedSite.name)}」記錄了「${label}」。`
          : isZh
          ? `今天在「${selectedSite.name}」记录了「${label}」。`
          : txf(language, "Saved {0} at {1}.", label, localizedSite.displayName)
      );
    } catch {
      // ignore check-in storage failure
    } finally {
      checkingInRef.current = false;
    }
  };

  const handleShare = async () => {
    if (!selectedSite || sharingRef.current) return;
    sharingRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      const localizedSite = getLocalizedSacredSite(selectedSite, language);
      const label = getRiteLabel(todaySiteCheckIn ? todaySiteCheckIn.rite : selectedRite);
      const traditionLabel = getTraditionLabel(selectedSite.tradition);
      const message = isHant
        ? `我在「過午不食」地圖打卡了${traditionLabel}道場「${localizedSite.displayName}」：${label}。\n${localizedSite.cityLabel} · ${localizedSite.address}\n願今日清淨、節制、向善。`
        : isZh
        ? `我在「过午不食」地图打卡了${traditionLabel}道场「${selectedSite.name}」：${label}。\n${selectedSite.city} · ${selectedSite.address}\n愿今日清净、节制、向善。`
        : txf(language, "I checked in at {0} on NoonFast: {1}.\n{2} · {3}\nA quiet moment for discipline and kindness.", localizedSite.displayName, label, localizedSite.cityLabel, localizedSite.address);
      const res = await Share.share({ message });
      if (res.action !== Share.dismissedAction) {
        await recordShareAction('daily').catch(() => {});
      }
    } catch {
      // user dismissed share sheet
    } finally {
      sharingRef.current = false;
    }
  };

  const openUrl = async (url?: string) => {
    const trimmed = url?.trim();
    if (!trimmed || !/^(https?:|tel:)/i.test(trimmed)) return;
    try {
      await Linking.openURL(trimmed);
    } catch {
      if (isMountedRef.current) {
        Alert.alert(
          isHant ? '無法打開連結' : isZh ? '无法打开链接' : tx(language, "Cannot open link"),
          trimmed
        );
      }
    }
  };

  const renderMap = () => {
    const selectedPoint = selectedSite
      ? mapPointsById[selectedSite.id] || clampPoint(projectWorld(selectedSite))
      : null;
    const zoomScale = Math.pow(Math.max(1, mapZoom), 0.85);
    const normalMarkerRadius = 3.5 / zoomScale;
    const checkedMarkerRadius = 4.6 / zoomScale;
    const selectedMarkerRadius = 6.2 / zoomScale;
    const markerInnerRadius = 1.15 / zoomScale;
    const selectedMarkerInnerRadius = 2.0 / zoomScale;
    const selectedHaloRadius = 15 / zoomScale;
    const selectedInnerHaloRadius = 9.5 / zoomScale;
    const markerStrokeWidth = 1.05 / zoomScale;
    const selectedMarkerStrokeWidth = 1.75 / zoomScale;
    const selectedPointerOffsetTop = 8.5 / zoomScale;
    const selectedPointerOffsetBottom = 16 / zoomScale;
    const selectedPointerHalfWidth = 3.8 / zoomScale;
    const labelBoundaryPadding = 6 / zoomScale;
    const mapContentStyle = {
      width: baseMapWidth,
      height: baseMapHeight,
    };

    const getLabelLayout = (name: string, index: number, isSelected: boolean) => {
      const fontSize = (isSelected ? 12 : 10.5) / zoomScale;
      const height = (isSelected ? 22 : 19) / zoomScale;
      const width = Math.min(
        (isSelected ? 148 : 132) / zoomScale,
        Math.max(
          (isSelected ? 54 : 46) / zoomScale,
          (name.length * (isSelected ? 10.5 : 9.2) + (isSelected ? 20 : 16)) / zoomScale
        )
      );
      const gap = (isSelected ? 10 : 7.5) / zoomScale;
      const direction = index % 4;
      const offsetX = isSelected
        ? gap
        : direction === 1 || direction === 3
          ? -(width + gap)
          : gap;
      const offsetY = isSelected
        ? -(height + gap)
        : direction === 2 || direction === 3
          ? -(height + gap)
          : gap;

      return {
        width,
        height,
        offsetX,
        offsetY,
        fontSize,
        radius: 5.5 / zoomScale,
        borderWidth: (isSelected ? 1.5 : 1.1) / zoomScale,
        textStrokeWidth: (isSelected ? 2.6 : 2.2) / zoomScale,
      };
    };

    const applyZoom = (nextZoom: number, focusPoint?: { x: number; y: number } | null) => {
      const clampedZoom = Math.max(MIN_MAP_ZOOM, Math.min(MAX_MAP_ZOOM, Number(nextZoom.toFixed(1))));
      if (clampedZoom <= 1.01) {
        mapScale.value = 1;
        savedMapScale.value = 1;
        mapTranslateX.value = 0;
        mapTranslateY.value = 0;
        savedMapTranslateX.value = 0;
        savedMapTranslateY.value = 0;
        setMapZoom(1);
        return;
      }

      const target = focusPoint || selectedPoint;
      const targetX = target ? (target.x / MAP_WIDTH) * baseMapWidth : baseMapWidth / 2;
      const targetY = target ? (target.y / MAP_HEIGHT) * baseMapHeight : baseMapHeight / 2;
      const nextTranslateX = clampMapTranslationValue(-(targetX - baseMapWidth / 2) * clampedZoom, baseMapWidth, clampedZoom);
      const nextTranslateY = clampMapTranslationValue(-(targetY - baseMapHeight / 2) * clampedZoom, baseMapHeight, clampedZoom);

      mapScale.value = clampedZoom;
      savedMapScale.value = clampedZoom;
      mapTranslateX.value = nextTranslateX;
      mapTranslateY.value = nextTranslateY;
      savedMapTranslateX.value = nextTranslateX;
      savedMapTranslateY.value = nextTranslateY;
      setMapZoom(clampedZoom);
    };

    const clampMapTranslation = (value: number, size: number, scale: number) => {
      'worklet';
      const maxOffset = Math.max(0, (size * (scale - 1)) / 2);
      return Math.max(-maxOffset, Math.min(maxOffset, value));
    };

    const syncZoomBadge = (value: number) => {
      setMapZoom(Number(value.toFixed(1)));
    };

    const pinchGesture = Gesture.Pinch()
      .shouldCancelWhenOutside(false)
      .onBegin(() => {
        savedMapScale.value = mapScale.value;
        savedMapTranslateX.value = mapTranslateX.value;
        savedMapTranslateY.value = mapTranslateY.value;
      })
      .onUpdate((event) => {
        const responsiveScale = Math.pow(event.scale, PINCH_SENSITIVITY);
        const nextScale = Math.max(MIN_MAP_ZOOM, Math.min(MAX_MAP_ZOOM, savedMapScale.value * responsiveScale));
        mapScale.value = nextScale;
        mapTranslateX.value = nextScale <= 1.01 ? 0 : clampMapTranslation(savedMapTranslateX.value, mapBoundsWidth.value, nextScale);
        mapTranslateY.value = nextScale <= 1.01 ? 0 : clampMapTranslation(savedMapTranslateY.value, mapBoundsHeight.value, nextScale);
      })
      .onEnd(() => {
        savedMapScale.value = mapScale.value;
        savedMapTranslateX.value = mapTranslateX.value;
        savedMapTranslateY.value = mapTranslateY.value;
        runOnJS(syncZoomBadge)(mapScale.value);
      });

    const panGesture = Gesture.Pan()
      .enabled(mapZoom > 1.01)
      .minDistance(4)
      .onBegin(() => {
        savedMapTranslateX.value = mapTranslateX.value;
        savedMapTranslateY.value = mapTranslateY.value;
      })
      .onUpdate((event) => {
        if (mapScale.value <= 1.01) {
          mapTranslateX.value = 0;
          mapTranslateY.value = 0;
          return;
        }
        mapTranslateX.value = clampMapTranslation(savedMapTranslateX.value + event.translationX, mapBoundsWidth.value, mapScale.value);
        mapTranslateY.value = clampMapTranslation(savedMapTranslateY.value + event.translationY, mapBoundsHeight.value, mapScale.value);
      })
      .onEnd(() => {
        savedMapTranslateX.value = mapTranslateX.value;
        savedMapTranslateY.value = mapTranslateY.value;
      });

    const mapGesture = Gesture.Simultaneous(pinchGesture, panGesture);
    const graticuleStroke = isDarkTheme ? '#7BA4B8' : '#5E869B';

    return (
      <Card style={styles.mapCard}>
        <View style={styles.mapHeader}>
          <View>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{copy.subtitle}</Text>
            <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
              {copy.mapPoints} · {regionCount} {isHant ? '處地點' : isZh ? '处地点' : isEs ? 'lugares' : tx(language, 'sites')}
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: safeHexAlpha(colors.primary, '18') }]}>
            <Text style={[styles.pillText, { color: colors.primary }]}>{visitedSiteIds.size} {copy.checked}</Text>
          </View>
        </View>

        <View
          style={[
            styles.mapViewport,
            {
              height: baseMapHeight,
              backgroundColor: isDarkTheme ? '#121A22' : '#F6F1E6',
            },
          ]}
          onLayout={(event) => setMapViewportWidth(event.nativeEvent.layout.width)}
        >
          <GestureDetector gesture={mapGesture}>
            <View style={styles.pinchLayer} collapsable={false}>
              <Animated.View style={[styles.mapTransformLayer, mapContentStyle, animatedMapStyle]}>
                <Svg width={mapContentStyle.width} height={mapContentStyle.height} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} accessible={false} importantForAccessibility="no-hide-descendants">
                  <Defs>
                    <SvgLinearGradient id={atlasBackdropId} x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0" stopColor={isDarkTheme ? '#121A22' : '#F6F1E6'} />
                      <Stop offset="1" stopColor={isDarkTheme ? '#18232E' : '#EFE7D8'} />
                    </SvgLinearGradient>
                    <RadialGradient id={oceanFillId} cx="50%" cy="46%" rx="56%" ry="52%">
                      <Stop offset="0" stopColor={isDarkTheme ? '#21394A' : '#DFEFF6'} />
                      <Stop offset="0.62" stopColor={isDarkTheme ? '#182C3B' : '#C6DFEC'} />
                      <Stop offset="1" stopColor={isDarkTheme ? '#12212D' : '#B2D0E2'} />
                    </RadialGradient>
                    <SvgLinearGradient id={landFillId} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={isDarkTheme ? '#3C5646' : '#DFE9D2'} />
                      <Stop offset="1" stopColor={isDarkTheme ? '#2D4337' : '#C6D8B6'} />
                    </SvgLinearGradient>
                    <ClipPath id={globeClipId}>
                      <Path d={WORLD_GLOBE_PATH} />
                    </ClipPath>
                  </Defs>

                  <Rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} rx="24" fill={`url(#${atlasBackdropId})`} />

                  <G clipPath={`url(#${globeClipId})`}>
                    <Path d={WORLD_GLOBE_PATH} fill={`url(#${oceanFillId})`} />

                    <G opacity={isDarkTheme ? 0.2 : 0.22}>
                      {WORLD_GRATICULE_LAT_PATHS.map((d, idx) => (
                        <Path key={`lat-${idx}`} d={d} stroke={graticuleStroke} strokeWidth="0.7" fill="none" />
                      ))}
                      {WORLD_GRATICULE_LON_PATHS.map((d, idx) => (
                        <Path key={`lon-${idx}`} d={d} stroke={graticuleStroke} strokeWidth="0.7" fill="none" />
                      ))}
                    </G>

                    <G opacity="0.24">
                      {WORLD_TROPIC_PATHS.map((d, idx) => (
                        <Path key={`tropic-${idx}`} d={d} stroke={graticuleStroke} strokeWidth="0.7" strokeDasharray="3 4" fill="none" />
                      ))}
                    </G>

                    <Path d={WORLD_EQUATOR_PATH} stroke={graticuleStroke} strokeWidth="0.9" strokeDasharray="5 4" fill="none" opacity="0.32" />

                    <G opacity="0.35">
                      {WORLD_LAND_PATHS.map((d, idx) => (
                        <Path
                          key={`shelf-${idx}`}
                          d={d}
                          fill="none"
                          stroke={isDarkTheme ? '#4A7B8C' : '#96C3D6'}
                          strokeWidth="3.4"
                          strokeLinejoin="round"
                        />
                      ))}
                    </G>

                    <G>
                      {WORLD_ANTARCTICA_PATHS.map((d, idx) => (
                        <Path
                          key={`ant-${idx}`}
                          d={d}
                          fill={isDarkTheme ? '#2A3D49' : '#EAF1EF'}
                          stroke={isDarkTheme ? '#3E5563' : '#B9CCC8'}
                          strokeWidth="0.75"
                          strokeLinejoin="round"
                        />
                      ))}
                    </G>

                    <G>
                      {WORLD_LAND_PATHS.map((d, idx) => (
                        <Path
                          key={`land-${idx}`}
                          d={d}
                          fill={`url(#${landFillId})`}
                          stroke={isDarkTheme ? '#6F9378' : '#719169'}
                          strokeWidth="1.05"
                          strokeLinejoin="round"
                        />
                      ))}
                    </G>

                    <G>
                      {WORLD_LAKE_PATHS.map((d, idx) => (
                        <Path
                          key={`lake-${idx}`}
                          d={d}
                          fill={isDarkTheme ? '#1A2F3E' : '#C4DFEC'}
                          stroke={isDarkTheme ? '#4E7284' : '#85AEC2'}
                          strokeWidth="0.6"
                          strokeLinejoin="round"
                        />
                      ))}
                    </G>

                    {routePolylinePath ? (
                      <Path
                        d={routePolylinePath}
                        stroke="#C68B33"
                        strokeWidth={2 / zoomScale}
                        strokeDasharray="5 3.5"
                        fill="none"
                        opacity="0.9"
                      />
                    ) : null}
                  </G>

                  <Path
                    d={WORLD_GLOBE_PATH}
                    fill="none"
                    stroke={isDarkTheme ? '#49687A' : '#89A3B0'}
                    strokeWidth="1.4"
                  />

                  <G transform="translate(54, 344)" opacity="0.5">
                    <Circle cx="0" cy="0" r="14" stroke={graticuleStroke} strokeWidth="0.8" fill="none" />
                    <Path d="M0 -11 L2.6 -2.6 L11 0 L2.6 2.6 L0 11 L-2.6 2.6 L-11 0 L-2.6 -2.6 Z" fill={graticuleStroke} opacity="0.7" />
                    <Path d="M0 -11 L2.6 -2.6 L0 0 L-2.6 -2.6 Z" fill="#C68B33" opacity="0.9" />
                    <SvgText x="0" y="-16" textAnchor="middle" fontSize="6.5" fontWeight="800" fill={graticuleStroke}>
                      N
                    </SvgText>
                  </G>

                  {sitesForCurrentMap.map((site) => {
                    const point = mapPointsById[site.id] || clampPoint(projectWorld(site));
                    const isSelected = site.id === selectedSite?.id;
                    const checked = visitedSiteIds.has(site.id);
                    const traditionMeta = TRADITION_LABELS[site.tradition];
                    return (
                      <G key={site.id} onPress={() => handleSelectSite(site)}>
                        <Circle
                          cx={point.x}
                          cy={point.y}
                          r={Math.max(6 / zoomScale, normalMarkerRadius * 1.9)}
                          fill="transparent"
                        />
                        {isSelected && (
                          <>
                            <Circle cx={point.x} cy={point.y} r={selectedHaloRadius} fill={traditionMeta.color} opacity="0.14" />
                            <Circle cx={point.x} cy={point.y} r={selectedInnerHaloRadius} fill={traditionMeta.color} opacity="0.22" />
                          </>
                        )}
                        {affiliation?.siteId === site.id && (
                          <Circle
                            cx={point.x}
                            cy={point.y}
                            r={(isSelected ? selectedMarkerRadius : normalMarkerRadius) + 2.4 / zoomScale}
                            fill="none"
                            stroke="#D4A017"
                            strokeWidth={1.6 / zoomScale}
                          />
                        )}
                        <Circle
                          cx={point.x}
                          cy={point.y}
                          r={isSelected ? selectedMarkerRadius : checked ? checkedMarkerRadius : normalMarkerRadius}
                          fill={checked ? '#D0473C' : traditionMeta.color}
                          stroke="#FFFFFF"
                          strokeWidth={isSelected ? selectedMarkerStrokeWidth : markerStrokeWidth}
                        />
                        <Circle
                          cx={point.x}
                          cy={point.y}
                          r={isSelected ? selectedMarkerInnerRadius : markerInnerRadius}
                          fill="#FFFFFF"
                          opacity={isSelected ? 0.95 : 0.78}
                        />
                      </G>
                    );
                  })}

                  {selectedPoint && selectedSite && (
                    <Path
                      d={`M${selectedPoint.x} ${selectedPoint.y + selectedPointerOffsetTop} L${selectedPoint.x - selectedPointerHalfWidth} ${selectedPoint.y + selectedPointerOffsetBottom} L${selectedPoint.x + selectedPointerHalfWidth} ${selectedPoint.y + selectedPointerOffsetBottom} Z`}
                      fill={TRADITION_LABELS[selectedSite.tradition].color}
                      opacity="0.92"
                    />
                  )}

                  {sitesForCurrentMap.map((site, index) => {
                    const point = mapPointsById[site.id] || clampPoint(projectWorld(site));
                    const isSelected = site.id === selectedSite?.id;
                    if (!isSelected && mapZoom < SITE_LABEL_MIN_ZOOM) {
                      return null;
                    }

                    const traditionMeta = TRADITION_LABELS[site.tradition];
                    const siteDisplayName = getSiteDisplayName(site);
                    const label = getLabelLayout(siteDisplayName, index, isSelected);
                    const x = Math.max(
                      labelBoundaryPadding,
                      Math.min(MAP_WIDTH - label.width - labelBoundaryPadding, point.x + label.offsetX)
                    );
                    const y = Math.max(
                      labelBoundaryPadding,
                      Math.min(MAP_HEIGHT - label.height - labelBoundaryPadding, point.y + label.offsetY)
                    );
                    const textX = x + label.width / 2;
                    const textY = y + label.height / 2 + label.fontSize * 0.34;

                    return (
                      <G key={`label-${site.id}`} onPress={() => handleSelectSite(site)} opacity={isSelected ? 1 : 0.96}>
                        <Rect
                          x={x}
                          y={y}
                          width={label.width}
                          height={label.height}
                          rx={label.radius}
                          fill={isSelected ? '#FFF1C8' : '#FFFDF8'}
                          stroke={traditionMeta.color}
                          strokeWidth={label.borderWidth}
                        />
                        <SvgText
                          x={textX}
                          y={textY}
                          textAnchor="middle"
                          fontSize={label.fontSize}
                          fontWeight="900"
                          fill="#FFFFFF"
                          stroke="#FFFFFF"
                          strokeWidth={label.textStrokeWidth}
                        >
                          {siteDisplayName}
                        </SvgText>
                        <SvgText
                          x={textX}
                          y={textY}
                          textAnchor="middle"
                          fontSize={label.fontSize}
                          fontWeight="900"
                          fill="#101820"
                        >
                          {siteDisplayName}
                        </SvgText>
                      </G>
                    );
                  })}
                </Svg>
              </Animated.View>
            </View>
          </GestureDetector>

          <View
            style={[
              styles.zoomControlBar,
              {
                backgroundColor: isDarkTheme ? 'rgba(20, 30, 40, 0.9)' : 'rgba(255, 255, 255, 0.94)',
                borderColor: isDarkTheme ? 'rgba(130, 165, 185, 0.28)' : 'rgba(120, 133, 143, 0.2)',
              },
            ]}
          >
            <TouchableOpacity
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.zoomStepButton}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                applyZoom(mapZoom <= 2 ? 1 : mapZoom / 1.8);
              }}
              accessibilityLabel={isHant ? '縮小地圖' : isZh ? '缩小地图' : tx(language, "Zoom out")}
            >
              <Text style={[styles.zoomStepText, { color: isDarkTheme ? '#E8F0F5' : '#24303A' }]}>−</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.zoomResetButton}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                applyZoom(1);
              }}
              accessibilityLabel={isHant ? '重置為1x全局視圖' : isZh ? '重置为1x全局视图' : tx(language, "Reset to 1x world view")}
            >
              <Text style={[styles.zoomBadgeText, { color: isDarkTheme ? '#E8F0F5' : '#24303A' }]}>
                {mapZoom.toFixed(1)}x
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.zoomStepButton}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                applyZoom(mapZoom < 1.5 ? 2.5 : mapZoom * 1.8);
              }}
              accessibilityLabel={isHant ? '放大地圖' : isZh ? '放大地图' : tx(language, "Zoom in")}
            >
              <Text style={[styles.zoomStepText, { color: isDarkTheme ? '#E8F0F5' : '#24303A' }]}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.mapLegend}>
          {(['buddhist', 'taoist', 'mixed'] as SacredTradition[]).map((item) => {
            const meta = TRADITION_LABELS[item];
            return (
              <View key={item} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: meta.color }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                  {getTraditionLabel(item)}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>
    );
  };

  const renderFilters = () => (
    <Card style={styles.filterCard} variant="compact">
      <View style={[styles.searchBox, { borderColor: colors.border, backgroundColor: colors.backgroundSecondary }]}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          maxLength={60}
          placeholder={copy.search}
          placeholderTextColor={colors.textLight}
          keyboardAppearance={isDarkMode ? 'dark' : 'light'}
          selectionColor={colors.primary}
          autoComplete="off"
          textContentType="none"
          importantForAutofill="no"
          accessibilityLabel={copy.search}
          autoCorrect={false}
          spellCheck={false}
          autoCapitalize="none"
          returnKeyType="search"
          onSubmitEditing={Keyboard.dismiss}
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query.length > 0 && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isHant ? '清除搜尋' : isZh ? '清除搜索' : tx(language, 'Clear search')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setQuery('');
            }}
            style={{ paddingHorizontal: rs(6), paddingVertical: vs(2) }}
          >
            <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.textSecondary }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        contentContainerStyle={styles.filterRow}
      >
        {(['all', 'china', 'global'] as MapRegionFilter[]).map((item) => {
          const rLabel = item === 'all' ? copy.world : item === 'china' ? copy.china : copy.global;
          const active = item === region;
          return (
            <TouchableOpacity
              key={item}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={rLabel}
              style={[
                styles.filterChip,
                { borderColor: colors.border, backgroundColor: active ? colors.primary : colors.backgroundSecondary },
              ]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setRegion(item);
              }}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : colors.text }]}>
                {rLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
        {(['all', 'buddhist', 'taoist', 'mixed'] as FilterTradition[]).map((item) => {
          const active = item === tradition;
          const label = item === 'all' ? copy.all : getTraditionLabel(item);
          return (
            <TouchableOpacity
              key={item}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label}
              style={[
                styles.filterChip,
                { borderColor: colors.border, backgroundColor: active ? '#2F4858' : colors.backgroundSecondary },
              ]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setTradition(item);
              }}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : colors.text }]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </Card>
  );

  const renderSelectedSite = () => {
    if (!selectedSite) return null;
    const traditionMeta = TRADITION_LABELS[selectedSite.tradition];
    const localized = getLocalizedSacredSite(selectedSite, language);
    return (
      <Card style={[styles.selectedCard, { borderColor: safeHexAlpha(traditionMeta.color, '55') }]}>
        <View style={styles.selectedTop}>
          <View style={[styles.siteSeal, { backgroundColor: traditionMeta.color }]}>
            <Text style={styles.siteSealText}>{traditionMeta.icon}</Text>
          </View>
          <View style={styles.selectedTitleBlock}>
            <View style={styles.titleRow}>
              <Text style={[styles.selectedName, { color: colors.text }]} numberOfLines={1}>{localized.displayName}</Text>
              {todaySiteCheckIn && (
                <View style={[styles.todayBadge, { backgroundColor: safeHexAlpha(colors.success, '18', '#2E7D32') }]}>
                  <Text style={[styles.todayBadgeText, { color: colors.success }]}>{copy.todayDone}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.selectedMeta, { color: colors.textSecondary }]} numberOfLines={1}>
              {isZh ? traditionMeta.zh : tx(language, traditionMeta.en)} · {getSacredSiteRegionTitle(selectedSite.region, language)} · {localized.cityLabel}
            </Text>
          </View>
        </View>

        <Text style={[styles.description, { color: colors.text }]}>{localized.description}</Text>

        <View style={styles.infoGrid}>
          <InfoTile label={isZh ? '地址' : isEs ? 'Dirección' : tx(language, "Address")} value={localized.address} colors={colors} />
          <InfoTile label={copy.steward} value={localized.steward} colors={colors} />
          <InfoTile label={isZh ? '始建' : isEs ? 'Fundación' : tx(language, "Founded")} value={localized.founded} colors={colors} />
          <InfoTile label={copy.focus} value={localized.pilgrimageFocus} colors={colors} />
        </View>

        <View
          style={[
            styles.affiliationBox,
            {
              backgroundColor: colors.backgroundSecondary,
              borderColor:
                affiliation?.siteId === selectedSite.id ? '#D4A017' : colors.border,
            },
          ]}
        >
          <Text style={[styles.affiliationTitle, { color: colors.text }]}>
            {affiliationCopy.sectionTitle}
          </Text>
          <Text style={[styles.affiliationHint, { color: colors.textSecondary }]}>
            {affiliationCopy.sectionHint}
          </Text>
          <View style={styles.dharmaRow}>
            <TextInput
              value={dharmaInput}
              onChangeText={setDharmaInput}
              onBlur={() => handleSaveDharmaTitleForSite(selectedSite)}
              onSubmitEditing={() => handleSaveDharmaTitleForSite(selectedSite)}
              maxLength={24}
              returnKeyType="done"
              placeholder={affiliationCopy.dharmaPlaceholder}
              placeholderTextColor={colors.textLight}
              keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              selectionColor={colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              accessibilityLabel={affiliationCopy.dharmaPlaceholder}
              style={[
                styles.dharmaInput,
                {
                  color: colors.text,
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            />
            {affiliation?.siteId === selectedSite.id && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={affiliationCopy.saveTitleBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={[styles.saveTitleBtn, { backgroundColor: safeHexAlpha(colors.primary, '16'), borderColor: safeHexAlpha(colors.primary, '44') }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  handleSaveDharmaTitleForSite(selectedSite);
                }}
              >
                <Text style={{ fontSize: fs(11.5), fontWeight: '700', color: colors.primary }}>
                  {affiliationCopy.saveTitleBtn}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.affiliationActionRow}>
            {TEMPLE_AFFILIATION_ROLES.map((roleMeta) => {
              const active =
                affiliation?.siteId === selectedSite.id && affiliation.role === roleMeta.id;
              const btnLabel = active
                ? isHant
                  ? roleMeta.activeZhHant
                  : isZh
                  ? roleMeta.activeZh
                  : isEs
                  ? roleMeta.activeEs
                  : tx(language, roleMeta.activeEn)
                : isHant
                ? roleMeta.actionZhHant
                : isZh
                ? roleMeta.actionZh
                : isEs
                ? roleMeta.actionEs
                : tx(language, roleMeta.actionEn);
              return (
                <TouchableOpacity
                  key={roleMeta.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={btnLabel}
                  style={[
                    styles.affiliationRoleBtn,
                    {
                      backgroundColor: active ? '#C68B33' : colors.card,
                      borderColor: active ? '#C68B33' : colors.border,
                    },
                  ]}
                  onPress={() => {
                    handleToggleAffiliation(selectedSite, roleMeta.id);
                  }}
                >
                  <Text
                    style={[
                      styles.affiliationRoleText,
                      { color: active ? '#FFFFFF' : colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {btnLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={[styles.etiquette, { color: colors.textSecondary }]}>{localized.etiquette}</Text>

        <View accessibilityRole="tablist" style={styles.riteRow}>
          {RITE_OPTIONS.map((rite) => {
            const active = selectedRite === rite;
            const rLabel = getRiteLabel(rite);
            return (
              <TouchableOpacity
                key={rite}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={rLabel}
                style={[
                  styles.riteChip,
                  {
                    backgroundColor: active ? traditionMeta.color : colors.backgroundSecondary,
                    borderColor: active ? traditionMeta.color : colors.border,
                  },
                ]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setSelectedRite(rite);
                }}
              >
                <Text style={[styles.riteText, { color: active ? '#FFFFFF' : colors.text }]}>
                  {rLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={todaySiteCheckIn ? copy.todayDone : copy.checkIn}
            style={[styles.primaryButton, { backgroundColor: traditionMeta.color }]}
            onPress={handleCheckIn}
          >
            <Text style={styles.primaryButtonText}>{todaySiteCheckIn ? copy.todayDone : copy.checkIn}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={copy.share}
            style={[styles.secondaryButton, { borderColor: colors.border }]}
            onPress={handleShare}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{copy.share}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.linkRow}>
          {selectedSite.contact?.phone && (
            <TouchableOpacity
              accessibilityRole="link"
              accessibilityLabel={copy.contact}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              style={styles.inlineLink}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                const cleaned = (selectedSite.contact?.phone || '').replace(/[^\d+]/g, '');
                if (cleaned) void openUrl(`tel:${cleaned}`);
              }}
            >
              <Text style={[styles.inlineLinkText, { color: colors.primary }]}>{copy.contact}</Text>
            </TouchableOpacity>
          )}
          {selectedSite.contact?.website && (
            <TouchableOpacity
              accessibilityRole="link"
              accessibilityLabel={isHant ? '官網' : isZh ? '官网' : tx(language, "Website")}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              style={styles.inlineLink}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                void openUrl(selectedSite.contact?.website);
              }}
            >
              <Text style={[styles.inlineLinkText, { color: colors.primary }]}>{isHant ? '官網' : isZh ? '官网' : tx(language, "Website")}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            accessibilityRole="link"
            accessibilityLabel={copy.source}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            style={styles.inlineLink}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              void openUrl(selectedSite.sourceUrl);
            }}
          >
            <Text style={[styles.inlineLinkText, { color: colors.primary }]}>{copy.source}</Text>
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  const renderSiteCard = (site: SacredSite) => {
    const traditionMeta = TRADITION_LABELS[site.tradition];
    const localized = getLocalizedSacredSite(site, language);
    const checked = visitedSiteIds.has(site.id);
    const siteRoleMeta =
      affiliation?.siteId === site.id ? getTempleAffiliationRoleMeta(affiliation.role) : null;
    return (
      <TouchableOpacity
        key={site.id}
        accessibilityRole="button"
        accessibilityLabel={localized.displayName}
        style={[
          styles.siteCard,
          {
            backgroundColor: colors.card,
            borderColor:
              affiliation?.siteId === site.id
                ? '#D4A017'
                : site.id === selectedSite?.id
                ? traditionMeta.color
                : colors.border,
          },
        ]}
        onPress={() => handleSelectSite(site)}
      >
        <View style={[styles.siteDot, { backgroundColor: checked ? '#D0473C' : traditionMeta.color }]} />
        <View style={styles.siteCardBody}>
          <View style={styles.siteCardTitleRow}>
            <Text style={[styles.siteCardTitle, { color: colors.text }]} numberOfLines={1}>{localized.displayName}</Text>
            {siteRoleMeta && (
              <View style={styles.siteAffilPill}>
                <Text style={styles.siteAffilPillText}>
                  {`${siteRoleMeta.icon} ${
                    isHant
                      ? siteRoleMeta.shortZhHant
                      : isZh
                      ? siteRoleMeta.shortZh
                      : isEs
                      ? siteRoleMeta.shortEs
                      : tx(language, siteRoleMeta.shortEn)
                  }`}
                </Text>
              </View>
            )}
            <Text style={[styles.siteCardType, { color: traditionMeta.color }]}>
              {getTraditionLabel(site.tradition)}
            </Text>
          </View>
          <Text style={[styles.siteCardSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            {localized.cityLabel}
          </Text>
          <Text style={[styles.siteCardDesc, { color: colors.textSecondary }]} numberOfLines={2}>
            {localized.pilgrimageFocus}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHistory = () => {
    const recent = checkIns.slice(0, 6);
    return (
      <Card style={styles.historyCard}>
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{copy.records}</Text>
        {recent.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{copy.noRecords}</Text>
        ) : (
          recent.map((record) => {
            const site = getSacredSiteById(record.siteId);
            if (!site) return null;
            return (
              <View key={record.id} style={[styles.recordRow, { borderBottomColor: colors.divider }]}>
                <Text style={[styles.recordDate, { color: colors.textSecondary }]}>{record.date}</Text>
                <View style={styles.recordBody}>
                  <Text style={[styles.recordTitle, { color: colors.text }]}>{getSiteDisplayName(site)}</Text>
                  <Text style={[styles.recordMeta, { color: colors.textSecondary }]}>
                    {getRiteLabel(record.rite)} · {site.city}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </Card>
    );
  };

  const renderPilgrimageCard = () => (
    <Card style={styles.pilgrimageCard} variant="compact">
      <View style={styles.pilgrimageTopRow}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>
            {isHant ? '雲行腳 · 聖地集印' : isZh ? '云行脚 · 圣地集印' : isEs ? 'Peregrinaje · Rutas Sagradas' : tx(language, "Cloud Pilgrimage · Sacred Trails")}
          </Text>
          <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
            {isHant
              ? `已行腳 ${pilgrimage.totalKm} km · 當前：${zhText(pilgrimage.currentStop.site.name)}`
              : isZh
              ? `已行脚 ${pilgrimage.totalKm} km · 当前：${pilgrimage.currentStop.site.name}`
              : isEs
                ? `${pilgrimage.totalKm} km recorridos · En ${getSiteDisplayName(pilgrimage.currentStop.site)}`
                : txf(language, "{0} km walked · At {1}", pilgrimage.totalKm, getSiteDisplayName(pilgrimage.currentStop.site))}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: safeHexAlpha(colors.warning, '22', '#C48329') }]}>
          <Text style={[styles.pillText, { color: colors.warning }]}>
            {pilgrimage.unlockedStamps.length} {isZh ? '印章' : isEs ? 'sellos' : tx(language, 'stamps')}
          </Text>
        </View>
      </View>

      <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {PILGRIMAGE_ROUTES.map((route) => {
          const active = route.id === pilgrimage.route.id;
          return (
            <TouchableOpacity
              key={route.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={isZh ? zhText(route.nameZh) : tx(language, route.nameEn)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? route.accentColor : colors.backgroundSecondary,
                  borderColor: active ? route.accentColor : colors.border,
                },
              ]}
              onPress={() => {
                void updateSettings({ selectedPilgrimageRouteId: route.id }).catch(() => {});
                const firstSite = route.stops[0]?.siteId;
                if (firstSite) {
                  setSelectedId(firstSite);
                  const found = getSacredSiteById(firstSite);
                  if (found && region !== 'all' && region !== found.region) {
                    setRegion(found.region);
                  }
                }
              }}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : colors.text }]}>
                {isZh ? zhText(route.nameZh) : tx(language, route.nameEn)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={[styles.pilgrimageTrack, { backgroundColor: colors.divider }]}>
        <View
          style={[
            styles.pilgrimageFill,
            { backgroundColor: pilgrimage.route.accentColor, width: `${Math.round(pilgrimage.progress * 100)}%` },
          ]}
        />
      </View>

      <Text style={[styles.pilgrimageGoalText, { color: colors.textSecondary }]}>
        {pilgrimage.nextStop
          ? isHant
            ? `距下一站「${zhText(pilgrimage.nextStop.site.name)}」還差 ${pilgrimage.kmToNextStop} km（再堅持約 ${pilgrimage.daysToNextStop} 天過午即可抵達蓋印）`
            : isZh
            ? `距下一站「${pilgrimage.nextStop.site.name}」还差 ${pilgrimage.kmToNextStop} km（再坚持约 ${pilgrimage.daysToNextStop} 天过午即可抵达盖印）`
            : txf(language, "{0} km (~{1} days) to unlock {2}", pilgrimage.kmToNextStop, pilgrimage.daysToNextStop, getSiteDisplayName(pilgrimage.nextStop.site))
          : isHant
          ? `本線圓滿！已集齊 ${zhText(pilgrimage.route.nameZh)} 全部聖地印章`
          : isZh
          ? `本线圆满！已集齐 ${pilgrimage.route.nameZh} 全部圣地印章`
          : txf(language, "Trail complete! All seals collected on {0}", tx(language, pilgrimage.route.nameEn))}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {pilgrimage.stops.map((stop) => {
          const isPinned = settings.selectedStampId === stop.stampId;
          return (
            <TouchableOpacity
              key={stop.stampId}
              accessibilityRole="button"
              accessibilityState={{ selected: isPinned }}
              accessibilityLabel={`${isZh ? zhText(stop.stampTextZh) : tx(language, stop.stampTextEn)} (${stop.distanceKm}km)`}
              style={[
                styles.stampPill,
                {
                  backgroundColor: stop.unlocked
                    ? isPinned
                      ? '#B93A3222'
                      : colors.backgroundSecondary
                    : colors.backgroundSecondary,
                  borderColor: stop.unlocked ? (isPinned ? '#B93A32' : colors.primary) : colors.border,
                  opacity: stop.unlocked ? 1 : 0.5,
                },
              ]}
              onPress={() => {
                setSelectedId(stop.site.id);
                if (region !== 'all' && region !== stop.site.region) {
                  setRegion(stop.site.region);
                }
                if (stop.unlocked) {
                  void updateSettings({ selectedStampId: isPinned ? undefined : stop.stampId }).catch(() => {});
                }
              }}
            >
              <Text style={[styles.stampPillText, { color: stop.unlocked ? (isPinned ? '#B93A32' : colors.text) : colors.textLight }]}>
                {stop.unlocked ? '🏮' : '🔒'} {isZh ? zhText(stop.stampTextZh) : tx(language, stop.stampTextEn)} ({stop.distanceKm}km)
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: embedded ? vs(10) : vs(14),
            paddingLeft: Math.max(rl.horizontalPadding, insets.left),
            paddingRight: Math.max(rl.horizontalPadding, insets.right),
            paddingBottom: Math.max(vs(100), insets.bottom + vs(90)),
            maxWidth: rl.isDualColumn ? rl.contentMaxWidth : rl.singleColumnMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{copy.title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {isHant
              ? '把清淨的地點，變成每天可回看的修行足跡。'
              : isZh
              ? '把清净的地点，变成每天可回看的修行足迹。'
              : isEs
                ? 'Convierte cada lugar sagrado en una huella tranquila de tu práctica.'
                : tx(language, "Turn sacred visits into a calm practice record.")}
          </Text>
        </View>

        <Card style={[styles.affiliationCard, { borderColor: affiliation ? '#D4A01766' : colors.border }]} variant="compact">
          <View style={styles.affiliationBannerTop}>
            <View style={{ flex: 1, flexShrink: 1 }}>
              <Text style={[styles.affiliationBannerTitle, { color: affiliation ? '#9A6B12' : colors.textSecondary }]}>
                {affiliationCopy.myStatusTitle}
              </Text>
              <Text style={[styles.affiliationBannerBadge, { color: affiliation ? colors.text : colors.textSecondary }]}>
                {affiliation
                  ? formatTempleAffiliationBadge(
                      affiliation,
                      affiliatedSite ? getSiteDisplayName(affiliatedSite) : null,
                      language
                    ) || affiliationCopy.unsetLabel
                  : affiliationCopy.unsetLabel}
              </Text>
            </View>
            {affiliation && (
              <View style={styles.affiliationBannerBtns}>
                {affiliatedSite && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={affiliationCopy.locateBtn}
                    style={[styles.miniBannerBtn, { backgroundColor: '#C68B3318', borderColor: '#C68B3355' }]}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      if (region !== 'all' && region !== affiliatedSite.region) {
                        setRegion(affiliatedSite.region);
                      }
                      setQuery('');
                      setTradition('all');
                      setSelectedId(affiliatedSite.id);
                      setDetailOpen(true);
                    }}
                  >
                    <Text style={{ fontSize: fs(11), fontWeight: '800', color: '#9A6B12' }}>
                      {affiliationCopy.locateBtn}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={affiliationCopy.clearBtn}
                  style={[styles.miniBannerBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setShowCustomStatusEditor(false);
                    void updateSettings({ templeAffiliation: null }).catch(() => {});
                  }}
                >
                  <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.textSecondary }}>
                    {affiliationCopy.clearBtn}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <View accessibilityRole="tablist" style={styles.affiliationActionRow}>
            <TouchableOpacity
              accessibilityRole="tab"
              accessibilityState={{ selected: affiliation?.role === 'home_lay' }}
              accessibilityLabel={affiliation?.role === 'home_lay' ? affiliationCopy.homeLayActiveBtn : affiliationCopy.homeLayBtn}
              style={[
                styles.affiliationRoleBtn,
                {
                  backgroundColor: affiliation?.role === 'home_lay' ? '#C68B33' : colors.backgroundSecondary,
                  borderColor: affiliation?.role === 'home_lay' ? '#C68B33' : colors.border,
                },
              ]}
              onPress={handleToggleHomeLay}
            >
              <Text
                style={[
                  styles.affiliationRoleText,
                  { color: affiliation?.role === 'home_lay' ? '#FFFFFF' : colors.text },
                ]}
                numberOfLines={1}
              >
                {affiliation?.role === 'home_lay'
                  ? affiliationCopy.homeLayActiveBtn
                  : affiliationCopy.homeLayBtn}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="tab"
              accessibilityState={{ selected: affiliation?.role === 'custom' || showCustomStatusEditor }}
              accessibilityLabel={affiliationCopy.customBtn}
              style={[
                styles.affiliationRoleBtn,
                {
                  backgroundColor:
                    affiliation?.role === 'custom' || showCustomStatusEditor
                      ? '#2F4858'
                      : colors.backgroundSecondary,
                  borderColor:
                    affiliation?.role === 'custom' || showCustomStatusEditor ? '#2F4858' : colors.border,
                },
              ]}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setShowCustomStatusEditor((prev) => !prev);
              }}
            >
              <Text
                style={[
                  styles.affiliationRoleText,
                  {
                    color:
                      affiliation?.role === 'custom' || showCustomStatusEditor
                        ? '#FFFFFF'
                        : colors.text,
                  },
                ]}
                numberOfLines={1}
              >
                {`${affiliationCopy.customBtn} ${showCustomStatusEditor ? '▴' : '▾'}`}
              </Text>
            </TouchableOpacity>
          </View>

          {showCustomStatusEditor && (
            <View style={{ gap: vs(7), paddingTop: vs(4) }}>
              <View accessibilityRole="tablist" style={styles.affiliationActionRow}>
                {CUSTOM_STATUS_PRESETS.map((preset) => {
                  const presetText = localizeCustomStatusPreset(preset, language);
                  const active = affiliation?.role === 'custom' && affiliation.customStatus === presetText;
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={presetText}
                      style={[
                        styles.miniBannerBtn,
                        {
                          backgroundColor: active ? colors.primary : colors.backgroundSecondary,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => handleSaveCustomStatus(presetText)}
                    >
                      <Text
                        style={{
                          fontSize: fs(11),
                          fontWeight: '700',
                          color: active ? '#FFFFFF' : colors.textSecondary,
                        }}
                      >
                        {presetText}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                value={dharmaInput}
                onChangeText={setDharmaInput}
                maxLength={24}
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                placeholder={affiliationCopy.dharmaPlaceholder}
                placeholderTextColor={colors.textLight}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                selectionColor={colors.primary}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                accessibilityLabel={affiliationCopy.dharmaPlaceholder}
                style={[
                  styles.dharmaInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.backgroundSecondary,
                    borderColor: colors.border,
                  },
                ]}
              />
              <View style={styles.dharmaRow}>
                <TextInput
                  value={customStatusInput}
                  onChangeText={setCustomStatusInput}
                  onSubmitEditing={() => handleSaveCustomStatus()}
                  maxLength={28}
                  returnKeyType="done"
                  placeholder={affiliationCopy.customPlaceholder}
                  placeholderTextColor={colors.textLight}
                  keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                  selectionColor={colors.primary}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  accessibilityLabel={affiliationCopy.customPlaceholder}
                  style={[
                    styles.dharmaInput,
                    {
                      color: colors.text,
                      backgroundColor: colors.backgroundSecondary,
                      borderColor: colors.border,
                    },
                  ]}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={affiliationCopy.saveCustomBtn}
                  style={[styles.saveTitleBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  onPress={() => handleSaveCustomStatus()}
                >
                  <Text style={{ fontSize: fs(11.5), fontWeight: '800', color: '#FFFFFF' }}>
                    {affiliationCopy.saveCustomBtn}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <Text style={[styles.affiliationHint, { color: colors.textSecondary }]}>
            {affiliationCopy.mapHint}
          </Text>
        </Card>

        {renderPilgrimageCard()}
        {renderFilters()}
        <View
          style={
            rl.isDualColumn
              ? { flexDirection: 'row', gap: rl.hingeGutter, alignItems: 'flex-start' }
              : undefined
          }
        >
          <View style={rl.isDualColumn ? { flex: 1.15, minWidth: 0 } : undefined}>
            {renderMap()}
          </View>
          <View style={rl.isDualColumn ? { flex: 1, minWidth: 0 } : undefined}>
            {renderSelectedSite()}
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {filteredSites.length} {isHant ? '處地點' : isZh ? '处地点' : isEs ? 'lugares' : tx(language, 'sites')}
          </Text>
          <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
            {isHant ? '點選後可查看詳情' : isZh ? '点选后可查看详情' : isEs ? 'Toca para ver detalles' : tx(language, "Tap for details")}
          </Text>
        </View>

        <View style={styles.siteList}>
          {filteredSites.map(renderSiteCard)}
        </View>

        {renderHistory()}
      </ScrollView>
      </KeyboardAvoidingView>

      {detailOpen && (
      <Modal visible={detailOpen} transparent statusBarTranslucent animationType="fade" supportedOrientations={ALL_MODAL_ORIENTATIONS} onRequestClose={() => setDetailOpen(false)}>
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.detailOverlay, { paddingLeft: insets.left, paddingRight: insets.right }]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setDetailOpen(false)}
          />
          <View
            style={[
              styles.detailSheet,
              {
                backgroundColor: colors.card,
                maxWidth: rl.modalMaxWidth,
                width: '100%',
                alignSelf: 'center',
                paddingBottom: Math.max(vs(16), insets.bottom + vs(8)),
              },
            ]}
          >
            <View style={styles.detailHeader}>
              <Text accessibilityRole="header" style={[styles.detailTitle, { color: colors.text }]}>
                {selectedSite ? getSiteDisplayName(selectedSite) : ''}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  setDetailOpen(false);
                }}
                style={styles.closeButton}
              >
                <Text style={[styles.closeText, { color: colors.text }]}>×</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              {renderSelectedSite()}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}
    </View>
  );
});

const InfoTile = React.memo(({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: { text: string; textSecondary: string; backgroundSecondary: string };
}) => (
  <View style={[styles.infoTile, { backgroundColor: colors.backgroundSecondary }]}>
    <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
    <Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text>
  </View>
));

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: vs(12),
    paddingBottom: vs(128),
    gap: vs(14),
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    paddingTop: vs(8),
  },
  title: {
    fontSize: fs(28),
    fontWeight: '800',
  },
  subtitle: {
    marginTop: vs(4),
    fontSize: fs(13),
    lineHeight: fs(19),
  },
  filterCard: {
    gap: vs(10),
  },
  searchBox: {
    height: vs(44),
    borderWidth: 1,
    borderRadius: rs(12),
    paddingHorizontal: rs(12),
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIcon: {
    fontSize: fs(18),
    color: '#6E7A84',
    marginRight: rs(8),
  },
  searchInput: {
    flex: 1,
    fontSize: fs(14),
    paddingVertical: 0,
  },
  filterRow: {
    gap: rs(8),
    paddingRight: rs(4),
  },
  filterChip: {
    height: vs(34),
    minWidth: rs(64),
    borderRadius: rs(17),
    borderWidth: 1,
    paddingHorizontal: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  mapCard: {
    gap: vs(12),
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: rs(10),
  },
  sectionTitle: {
    fontSize: fs(17),
    fontWeight: '800',
  },
  sectionHint: {
    marginTop: vs(3),
    fontSize: fs(12),
  },
  pill: {
    borderRadius: rs(14),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
  },
  pillText: {
    fontSize: fs(11),
    fontWeight: '800',
  },
  mapViewport: {
    borderRadius: rs(18),
    overflow: 'hidden',
    backgroundColor: '#ECF3FF',
    borderWidth: 1,
    borderColor: 'rgba(120, 133, 143, 0.18)',
  },
  pinchLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapTransformLayer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomControlBar: {
    position: 'absolute',
    right: rs(10),
    top: vs(10),
    flexDirection: 'row',
    alignItems: 'center',
    height: rs(32),
    borderRadius: rs(16),
    borderWidth: 1,
    paddingHorizontal: rs(4),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  zoomStepButton: {
    width: rs(26),
    height: rs(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomStepText: {
    fontSize: fs(15),
    fontWeight: '800',
    lineHeight: fs(17),
  },
  zoomResetButton: {
    minWidth: rs(40),
    height: rs(28),
    paddingHorizontal: rs(4),
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBadgeText: {
    color: '#24303A',
    fontSize: fs(11),
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  mapLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(12),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
  },
  legendDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
  },
  legendText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  selectedCard: {
    borderWidth: 1,
    gap: vs(12),
  },
  selectedTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
  },
  siteSeal: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(16),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 5,
  },
  siteSealText: {
    color: '#FFFFFF',
    fontSize: fs(18),
    fontWeight: '900',
  },
  selectedTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
  },
  selectedName: {
    flex: 1,
    fontSize: fs(20),
    fontWeight: '900',
  },
  todayBadge: {
    borderRadius: rs(10),
    paddingHorizontal: rs(8),
    paddingVertical: vs(4),
  },
  todayBadgeText: {
    fontSize: fs(10),
    fontWeight: '800',
  },
  selectedMeta: {
    marginTop: vs(3),
    fontSize: fs(12),
  },
  description: {
    fontSize: fs(14),
    lineHeight: fs(21),
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  infoTile: {
    width: '48%',
    minHeight: vs(76),
    borderRadius: rs(12),
    padding: rs(10),
  },
  infoLabel: {
    fontSize: fs(11),
    fontWeight: '700',
    marginBottom: vs(5),
  },
  infoValue: {
    fontSize: fs(12),
    lineHeight: fs(17),
    fontWeight: '600',
  },
  etiquette: {
    fontSize: fs(12),
    lineHeight: fs(18),
  },
  riteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  riteChip: {
    minHeight: vs(34),
    borderRadius: rs(17),
    borderWidth: 1,
    paddingHorizontal: rs(11),
    alignItems: 'center',
    justifyContent: 'center',
  },
  riteText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    gap: rs(10),
  },
  primaryButton: {
    flex: 1,
    height: vs(44),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: fs(14),
    fontWeight: '900',
  },
  secondaryButton: {
    width: rs(104),
    height: vs(44),
    borderRadius: rs(14),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: fs(14),
    fontWeight: '800',
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(14),
  },
  inlineLink: {
    paddingVertical: vs(2),
  },
  inlineLinkText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: vs(2),
  },
  siteList: {
    gap: vs(10),
  },
  siteCard: {
    borderWidth: 1,
    borderRadius: rs(16),
    padding: rs(12),
    flexDirection: 'row',
    gap: rs(10),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  siteDot: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    marginTop: vs(5),
  },
  siteCardBody: {
    flex: 1,
    minWidth: 0,
  },
  siteCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
  },
  siteCardTitle: {
    flex: 1,
    fontSize: fs(15),
    fontWeight: '800',
  },
  siteCardType: {
    fontSize: fs(11),
    fontWeight: '900',
  },
  siteCardSubtitle: {
    marginTop: vs(3),
    fontSize: fs(12),
  },
  siteCardDesc: {
    marginTop: vs(6),
    fontSize: fs(12),
    lineHeight: fs(17),
  },
  historyCard: {
    gap: vs(10),
  },
  emptyText: {
    fontSize: fs(13),
    lineHeight: fs(19),
  },
  recordRow: {
    flexDirection: 'row',
    gap: rs(12),
    borderBottomWidth: 1,
    paddingBottom: vs(9),
  },
  recordDate: {
    width: rs(86),
    fontSize: fs(12),
    fontWeight: '700',
  },
  recordBody: {
    flex: 1,
  },
  recordTitle: {
    fontSize: fs(13),
    fontWeight: '800',
  },
  recordMeta: {
    marginTop: vs(2),
    fontSize: fs(12),
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 24, 28, 0.55)',
    justifyContent: 'flex-end',
  },
  detailSheet: {
    maxHeight: '88%',
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    padding: rs(16),
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: vs(10),
  },
  detailTitle: {
    flex: 1,
    flexShrink: 1,
    fontSize: fs(18),
    fontWeight: '900',
  },
  closeButton: {
    flexShrink: 0,
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilgrimageCard: {
    gap: vs(10),
  },
  pilgrimageTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: rs(8),
  },
  pilgrimageTrack: {
    height: vs(7),
    borderRadius: rs(999),
    overflow: 'hidden',
  },
  pilgrimageFill: {
    height: '100%',
    borderRadius: rs(999),
  },
  pilgrimageGoalText: {
    fontSize: fs(12),
    lineHeight: fs(17),
  },
  stampPill: {
    borderWidth: 1,
    borderRadius: rs(12),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
  },
  stampPillText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  closeText: {
    fontSize: fs(26),
    lineHeight: fs(28),
  },
  affiliationCard: {
    borderWidth: 1,
    gap: vs(6),
  },
  affiliationBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  affiliationBannerTitle: {
    fontSize: fs(11),
    fontWeight: '800',
    marginBottom: vs(2),
  },
  affiliationBannerBadge: {
    fontSize: fs(13),
    fontWeight: '800',
  },
  affiliationBannerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    flexShrink: 0,
  },
  miniBannerBtn: {
    borderWidth: 1,
    borderRadius: rs(999),
    paddingHorizontal: rs(9),
    paddingVertical: vs(4),
  },
  affiliationBox: {
    borderWidth: 1,
    borderRadius: rs(12),
    padding: rs(11),
    marginTop: vs(10),
    marginBottom: vs(6),
    gap: vs(7),
  },
  affiliationTitle: {
    fontSize: fs(12.5),
    fontWeight: '800',
  },
  affiliationHint: {
    fontSize: fs(11),
    lineHeight: fs(16),
  },
  dharmaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
  },
  dharmaInput: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: rs(9),
    paddingHorizontal: rs(10),
    paddingVertical: vs(6),
    fontSize: fs(12),
  },
  saveTitleBtn: {
    flexShrink: 0,
    borderWidth: 1,
    borderRadius: rs(9),
    paddingHorizontal: rs(10),
    paddingVertical: vs(7),
  },
  affiliationActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  affiliationRoleBtn: {
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: vs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  affiliationRoleText: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  siteAffilPill: {
    backgroundColor: '#C68B3322',
    borderRadius: rs(999),
    paddingHorizontal: rs(7),
    paddingVertical: vs(2),
  },
  siteAffilPillText: {
    fontSize: fs(10),
    fontWeight: '800',
    color: '#9A6B12',
  },
});
