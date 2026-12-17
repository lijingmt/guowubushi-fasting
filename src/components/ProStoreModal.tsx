import React, { useEffect, useRef, useState } from 'react';
import { ALL_MODAL_ORIENTATIONS } from '../utils/modalTransition';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { isChineseLanguage } from '../utils/date';
import {
  ALL_SUBSCRIPTION_FALLBACKS,
  APPLE_EULA_URL,
  APPLE_MANAGE_SUBS_URL,
  GOOGLE_PLAY_MANAGE_SUBS_URL,
  LITE_MONTHLY_ID,
  LITE_PRODUCT_FALLBACKS,
  LITE_YEARLY_ID,
  PRIVACY_POLICY_URL,
  PRO_MONTHLY_ID,
  PRO_PRODUCT_FALLBACKS,
  PRO_YEARLY_ID,
  TEA_TIP_FALLBACKS,
  getTeaSupporterBadge,
  toZhHantProCatalogText,
  type PaidTier,
} from '../utils/proCatalog';
import { fs, rs, useResponsiveLayout, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import { tx, txf } from '../i18n/uiPhrasebook';

export const ProStoreModal: React.FC = React.memo(() => {
  const rl = useResponsiveLayout();
  const {
    colors,
    language,
    proState,
    isBillingEnabled,
    subscriptionTier,
    isProUnlocked,
    proProducts,
    proStoreVisible,
    proStoreHint,
    proStorePreferredTier,
    proBusy,
    teaThankYouProductId,
    closeProStore,
    dismissTeaThankYou,
    purchaseProProduct,
    restoreProPurchases,
  } = useApp();

  const insets = useSafeAreaInsets();
  const langLower = String(language || 'en').trim().toLowerCase().replace(/_/g, '-');
  const isHant = !langLower.startsWith('zh-hans') && (langLower === 'zh-hant' || langLower.startsWith('zh-hant-') || langLower.startsWith('zh-tw') || langLower.startsWith('zh-hk') || langLower.startsWith('zh-mo'));
  const isZh = isChineseLanguage(language) || isHant;
  const isEs = langLower === 'es' || langLower.startsWith('es-');
  const zhPro = (s: string) => (isHant ? toZhHantProCatalogText(s) : s);
  const [activeTierTab, setActiveTierTab] = useState<PaidTier>('pro');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(PRO_YEARLY_ID);
  const actionBusyRef = useRef(false);

  useEffect(() => {
    if (proStoreVisible) {
      const targetTier: PaidTier = proStorePreferredTier === 'lite' ? 'lite' : 'pro';
      setActiveTierTab(targetTier);
      setSelectedPlanId(targetTier === 'lite' ? LITE_YEARLY_ID : PRO_YEARLY_ID);
    }
  }, [proStoreVisible, proStorePreferredTier]);

  const handleSwitchTier = (tier: PaidTier) => {
    void Haptics.selectionAsync().catch(() => {});
    setActiveTierTab(tier);
    setSelectedPlanId(tier === 'lite' ? LITE_YEARLY_ID : PRO_YEARLY_ID);
  };

  const findProduct = (id: string) => proProducts.find((p) => p.id === id);

  const getPriceText = (id: string) => {
    const live = findProduct(id);
    if (live?.displayPrice) return live.displayPrice;
    const fb =
      (Object.prototype.hasOwnProperty.call(ALL_SUBSCRIPTION_FALLBACKS, id)
        ? ALL_SUBSCRIPTION_FALLBACKS[id]
        : undefined) ||
      TEA_TIP_FALLBACKS.find((t) => t.id === id);
    if (!fb) return '--';
    return isZh ? fb.fallbackPriceZh : tx(language, fb.fallbackPriceEn);
  };

  const currentPlanIds =
    activeTierTab === 'lite'
      ? [LITE_YEARLY_ID, LITE_MONTHLY_ID]
      : [PRO_YEARLY_ID, PRO_MONTHLY_ID];
  const currentFallbacks =
    activeTierTab === 'lite' ? LITE_PRODUCT_FALLBACKS : PRO_PRODUCT_FALLBACKS;
  const selectedFallback =
    (Object.prototype.hasOwnProperty.call(ALL_SUBSCRIPTION_FALLBACKS, selectedPlanId)
      ? ALL_SUBSCRIPTION_FALLBACKS[selectedPlanId]
      : undefined) ||
    PRO_PRODUCT_FALLBACKS[PRO_YEARLY_ID];
  const selectedLive = findProduct(selectedPlanId);
  const selectedHasTrial =
    selectedPlanId === PRO_YEARLY_ID && (selectedLive ? selectedLive.hasFreeTrial : true);

  const getMonthlyEquivalentText = (planId: string) => {
    if (planId !== LITE_YEARLY_ID && planId !== PRO_YEARLY_ID) return null;
    const live = findProduct(planId);
    const fb = Object.prototype.hasOwnProperty.call(ALL_SUBSCRIPTION_FALLBACKS, planId)
      ? ALL_SUBSCRIPTION_FALLBACKS[planId]
      : undefined;
    const fallbackNum = fb ? (isZh ? 198 : 29.99) : 0;
    const rawNum =
      typeof live?.price === 'number' && Number.isFinite(live.price) && live.price > 0
        ? live.price
        : planId === PRO_YEARLY_ID
        ? isZh ? 398 : 59.99
        : fallbackNum;
    if (!Number.isFinite(rawNum) || rawNum <= 0) return null;
    const priceStr = getPriceText(planId).trim();
    const prefixSym = priceStr.match(/^[^\d.,\s]+/)?.[0] || '';
    const suffixSym = !prefixSym ? priceStr.match(/[^\d.,\s]+$/)?.[0] || '' : '';
    const sym = prefixSym || suffixSym || (isZh ? '¥' : '$');
    const isZeroDecimalCurrency = rawNum >= 1000 && !/[.,]\d{2}\b/.test(priceStr);
    const monthly = isZeroDecimalCurrency
      ? String(Math.round(rawNum / 12))
      : (rawNum / 12).toFixed(isZh ? 1 : 2);
    if (suffixSym) {
      return isHant
        ? `約 ${monthly} ${suffixSym}/月`
        : isZh
        ? `约 ${monthly} ${suffixSym}/月`
        : txf(language, "≈ {0}{1}/mo", '', `${monthly} ${suffixSym}`);
    }
    return isHant
      ? `約 ${sym}${monthly}/月`
      : isZh
      ? `约 ${sym}${monthly}/月`
      : txf(language, "≈ {0}{1}/mo", sym, monthly);
  };

  const safeTeaCount =
    typeof proState.teaTipsCount === 'number' &&
    Number.isFinite(proState.teaTipsCount) &&
    proState.teaTipsCount > 0
      ? Math.floor(proState.teaTipsCount)
      : 0;
  const supporterBadge = getTeaSupporterBadge(safeTeaCount);

  const liteFeatures = isHant
    ? [
        '🎨 宋瓷天青 / 敦煌泥金 / 水墨清秋 3 套東方美學皮膚',
        '🏮 4 套二十四節氣限定日籤模板與名山印章自由搭配',
        '🌧️ 打坐雙軌氛圍混音台（主音+環境副音疊播+禪意預設）',
      ]
    : isZh
    ? [
        '🎨 宋瓷天青 / 敦煌泥金 / 水墨清秋 3 套东方美学皮肤',
        '🏮 4 套二十四节气限定日签模板与名山印章自由搭配',
        '🌧️ 打坐双轨氛围混音台（主音+环境副音叠播+禅意预设）',
      ]
    : isEs
    ? [
        '🎨 3 temas orientales (Celadón, Dunhuang, Tinta)',
        '🏮 4 estilos de póster Zen de los 24 términos solares',
        '🌧️ Mezclador dual ambiental con preajustes para meditación',
      ]
    : [
        tx(language, "🎨 3 Eastern themes (Celadon, Dunhuang Gold, Ink)"),
        tx(language, "🏮 4 Solar-Term Zen Poster templates + pilgrimage seals"),
        tx(language, "🌧️ Dual-track ambient sound mixer + quick presets"),
      ];

  const proFeatures = isHant
    ? [
        '🎯 自由定制每日止食/斷食窗 + 20:4 / OMAD / 24h / 36h 高階協議',
        '🌅 5 分鐘深度「晨起煉精化氣」引導與專注連續統計',
        '📊 近 30 / 90 日體感腰圍趨勢 + 一鍵生成 30 天蛻變戰報',
        '🛡️ 護航暫停券無限次 · 包含全部 Lite 皮膚/日籤/混音',
        ...(Platform.OS === 'ios'
          ? ['☁️ Apple iCloud 私有自動備份與換機一鍵恢復']
          : ['📤 本地 JSON 完整數據遷移隨身攜行']),
      ]
    : isZh
    ? [
        '🎯 自由定制每日止食/断食窗 + 20:4 / OMAD / 24h / 36h 高阶协议',
        '🌅 5 分钟深度「晨起炼精化气」引导与专注连续统计',
        '📊 近 30 / 90 日体感腰围趋势 + 一键生成 30 天蜕变战报',
        '🛡️ 护航暂停券无限次 · 包含全部 Lite 皮肤/日签/混音',
        ...(Platform.OS === 'ios'
          ? ['☁️ Apple iCloud 私有自动备份与换机一键恢复']
          : ['📤 本地 JSON 完整数据迁移随身携行']),
      ]
    : isEs
    ? [
        '🎯 Ventana diaria personalizada + protocolos 20:4, OMAD y 36h',
        '🌅 Ritual Vital Matinal profundo de 5 min',
        '📊 Tendencias 30/90d y Reporte de Transformación 30 Días',
        '🛡️ Pases de pausa ilimitados + todo NoonFast Lite',
        ...(Platform.OS === 'ios' ? ['☁️ Copia automática y restauración en iCloud'] : []),
      ]
    : [
        tx(language, "🎯 Custom Daily Window + 20:4 / OMAD / 24h / 36h Protocols"),
        tx(language, "🌅 5-Min Deep Morning Vitality Reset (Urge Surfing Pro)"),
        tx(language, "📊 30/90-Day Analytics & Shareable 30-Day Report Card"),
        tx(language, "🛡️ Unlimited Pause Passes + all NoonFast Lite perks"),
        ...(Platform.OS === 'ios' ? [tx(language, "☁️ Private iCloud Auto-Backup & cross-device restore")] : []),
      ];

  const features = activeTierTab === 'lite' ? liteFeatures : proFeatures;

  const alreadyOwnsDisplayedTier =
    subscriptionTier === 'pro' ||
    (subscriptionTier === 'lite' && activeTierTab === 'lite');

  const handleSubscribe = async () => {
    if (proBusy || actionBusyRef.current) return;
    actionBusyRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      await purchaseProProduct(selectedPlanId);
    } catch {
      /* handled inside AppContext */
    } finally {
      actionBusyRef.current = false;
    }
  };

  const handleTeaTip = async (tipId: string) => {
    if (proBusy || actionBusyRef.current) return;
    actionBusyRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      await purchaseProProduct(tipId);
    } catch {
      /* handled inside AppContext */
    } finally {
      actionBusyRef.current = false;
    }
  };

  const handleRestore = async () => {
    if (proBusy || actionBusyRef.current) return;
    actionBusyRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    try {
      await restoreProPurchases();
    } catch {
      /* handled inside AppContext */
    } finally {
      actionBusyRef.current = false;
    }
  };

  if (!proStoreVisible && !teaThankYouProductId) return null;

  return (
    <>
      {proStoreVisible && (
        <Modal
          visible={proStoreVisible}
          transparent
          statusBarTranslucent
          animationType="slide"
          supportedOrientations={ALL_MODAL_ORIENTATIONS}
          onRequestClose={() => { if (!proBusy) closeProStore(); }}
        >
        <View
          accessibilityViewIsModal
          style={[
            styles.overlay,
            {
              paddingLeft: Math.max(rs(14), insets.left),
              paddingRight: Math.max(rs(14), insets.right),
            },
          ]}
        >
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => { if (!proBusy) closeProStore(); }}
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                maxWidth: rl.isDualColumn ? Math.min(rl.effectiveContentWidth, 640) : Math.min(rl.width - (rl.isNarrowCover ? 16 : 24), 440),
                paddingBottom: Math.max(vs(16), insets.bottom + vs(8)),
              },
              rl.isDualColumn && {
                marginBottom: Math.max(vs(20), insets.bottom + vs(12)),
                borderRadius: rs(22),
              },
            ]}
          >
            <View style={styles.headerRow}>
              <Text accessibilityRole="header" style={[styles.headerTitle, { color: colors.text }]}>
                {isHant
                  ? '清修會員 · 分層定制與奉茶'
                  : isZh
                  ? '清修会员 · 分层定制与奉茶'
                  : isEs
                  ? 'Planes NoonFast · Lite y Pro'
                  : tx(language, "NoonFast Lite & Pro")}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '關閉' : isZh ? '关闭' : tx(language, 'Close')}
                accessibilityState={{ disabled: proBusy }}
                disabled={proBusy}
                style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}
                onPress={() => {
                  if (proBusy) return;
                  void Haptics.selectionAsync().catch(() => {});
                  closeProStore();
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.closeText, { color: colors.text }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: vs(12) }}
            >
              <View
                style={[
                  styles.pledgeBanner,
                  { backgroundColor: safeHexAlpha(colors.primary, '14'), borderColor: safeHexAlpha(colors.primary, '40') },
                ]}
              >
                <Text style={[styles.pledgeText, { color: colors.primary }]}>
                  {isHant
                    ? Platform.OS === 'ios'
                      ? '🪷 核心斷食打卡、打坐、Apple Health、小工具與本地匯出永久免費，零廣告'
                      : '🪷 核心斷食打卡、打坐、健康同步、小工具與本地匯出永久免費，零廣告'
                    : isZh
                    ? Platform.OS === 'ios'
                      ? '🪷 核心断食打卡、打坐、Apple Health、小组件与本地导出永久免费，零广告'
                      : '🪷 核心断食打卡、打坐、健康同步、小组件与本地导出永久免费，零广告'
                    : isEs
                    ? '🪷 Núcleo, temporizador, Health, widgets y respaldo JSON son 100% gratis'
                    : tx(language, "🪷 Core fasting tracker, timer, Health, widgets & local export stay free forever")}
                </Text>
              </View>

              {proStoreHint ? (
                <View
                  style={[
                    styles.hintBanner,
                    { backgroundColor: safeHexAlpha(colors.warning, '18', '#C48329'), borderColor: safeHexAlpha(colors.warning, '55', '#C48329') },
                  ]}
                >
                  <Text style={[styles.hintText, { color: colors.text }]}>{proStoreHint}</Text>
                </View>
              ) : null}

              {isBillingEnabled && (
                <>
                  {subscriptionTier !== 'free' && (
                    <View
                      style={[
                        styles.activeBox,
                        { backgroundColor: safeHexAlpha(colors.success, '16', '#2E7D32'), borderColor: colors.success },
                      ]}
                    >
                      <Text style={[styles.activeTitle, { color: colors.success }]}>
                        {isProUnlocked
                          ? isHant ? '✓ 禪境全享 Pro 生效中' : isZh ? '✓ 禅境全享 Pro 生效中' : isEs ? '✓ NoonFast Pro Activo' : tx(language, "✓ NoonFast Pro Active")
                          : isHant ? '✓ 雅緻清修 Lite 生效中' : isZh ? '✓ 雅致清修 Lite 生效中' : isEs ? '✓ NoonFast Lite Activo' : tx(language, "✓ NoonFast Lite Active")}
                      </Text>
                      {typeof proState.expiresAtMs === 'number' && Number.isFinite(proState.expiresAtMs) && proState.expiresAtMs > 0 ? (
                        (() => {
                          const dt = new Date(proState.expiresAtMs);
                          if (!Number.isFinite(dt.getTime())) return null;
                          const loc = isHant ? 'zh-TW' : isZh ? 'zh-CN' : language;
                          const formatted = dt.toLocaleDateString(loc);
                          return (
                            <Text style={[styles.activeMeta, { color: colors.textSecondary }]}>
                              {isHant
                                ? `目前週期至 ${formatted}`
                                : isZh
                                ? `当前周期至 ${formatted}`
                                : txf(language, 'Renews / ends {0}', formatted)}
                            </Text>
                          );
                        })()
                      ) : null}
                      {!isProUnlocked && (
                        <Text style={[styles.activeMeta, { color: colors.primary, fontWeight: '700' }]}>
                          {isHant
                            ? Platform.OS === 'ios'
                              ? '可隨時升級「全享版 Pro」解鎖 30/90日深析與 iCloud 雲備份'
                              : '可隨時升級「全享版 Pro」解鎖 30/90日深析與無限暫停券'
                            : isZh
                            ? Platform.OS === 'ios'
                              ? '可随时升级「全享版 Pro」解锁 30/90日深析与 iCloud 云备份'
                              : '可随时升级「全享版 Pro」解锁 30/90日深析与无限暂停券'
                            : tx(language, "Upgrade below anytime for 30/90d trends & unlimited Pause Passes")}
                        </Text>
                      )}
                      {(() => {
                        const manageLabel =
                          Platform.OS === 'android'
                            ? isHant ? '前往 Google Play 管理訂閱' : isZh ? '前往 Google Play 管理订阅' : isEs ? 'Gestionar en Google Play' : tx(language, "Manage on Google Play")
                            : isHant ? '前往 Apple ID 管理訂閱' : isZh ? '前往 Apple ID 管理订阅' : isEs ? 'Gestionar en Apple ID' : tx(language, "Manage Subscription");
                        return (
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={manageLabel}
                            style={[styles.manageBtn, { borderColor: colors.success }]}
                            onPress={() => {
                              void Haptics.selectionAsync().catch(() => {});
                              void Linking.openURL(
                                Platform.OS === 'android'
                                  ? GOOGLE_PLAY_MANAGE_SUBS_URL
                                  : APPLE_MANAGE_SUBS_URL
                              ).catch(() => {});
                            }}
                          >
                            <Text style={[styles.manageBtnText, { color: colors.success }]}>
                              {manageLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })()}
                    </View>
                  )}

                  {!isProUnlocked && (
                    <>
                      {/* 分层切换：雅致版 Lite vs 全享版 Pro */}
                      <View
                        accessibilityRole="tablist"
                        style={[
                          styles.tierSwitcher,
                          { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
                        ]}
                      >
                        {(['lite', 'pro'] as const).map((tierKey) => {
                          const selected = activeTierTab === tierKey;
                          const tierA11yLabel =
                            tierKey === 'lite'
                              ? isHant ? '雅緻版 Lite' : isZh ? '雅致版 Lite' : tx(language, '🎋 Lite')
                              : isZh
                              ? '全享版 Pro'
                              : tx(language, '🪷 Pro · Full');
                          return (
                            <TouchableOpacity
                              key={tierKey}
                              accessibilityRole="tab"
                              accessibilityState={{ selected }}
                              accessibilityLabel={tierA11yLabel}
                              style={[
                                styles.tierTabBtn,
                                selected && { backgroundColor: colors.primary },
                              ]}
                              onPress={() => handleSwitchTier(tierKey)}
                              activeOpacity={0.85}
                            >
                              <Text
                                style={[
                                  styles.tierTabTitle,
                                  { color: selected ? '#FFFFFF' : colors.text },
                                ]}
                              >
                                {tierKey === 'lite'
                                  ? isHant ? '🎋 雅緻版 Lite' : isZh ? '🎋 雅致版 Lite' : tx(language, "🎋 Lite")
                                  : isHant ? '🪷 全享版 Pro · 推薦' : isZh ? '🪷 全享版 Pro · 推荐' : tx(language, "🪷 Pro · Full")}
                              </Text>
                              <Text
                                style={[
                                  styles.tierTabSub,
                                  { color: selected ? 'rgba(255,255,255,0.88)' : colors.textSecondary },
                                ]}
                              >
                                {tierKey === 'lite'
                                  ? isHant ? `皮膚/日籤/混音 · ${getPriceText(LITE_MONTHLY_ID)}/月` : isZh ? `皮肤/日签/混音 · ${getPriceText(LITE_MONTHLY_ID)}/月` : txf(language, "{0}/yr", getPriceText(LITE_YEARLY_ID))
                                  : isHant
                                  ? Platform.OS === 'ios' ? '含全套+深析+iCloud · 7天試用' : '含全套+深析+暫停券 · 7天試用'
                                  : isZh
                                  ? Platform.OS === 'ios' ? '含全套+深析+iCloud · 7天试用' : '含全套+深析+暂停券 · 7天试用'
                                  : txf(language, "{0}/yr", getPriceText(PRO_YEARLY_ID))}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                  {!alreadyOwnsDisplayedTier && (
                        <View style={styles.planRow}>
                          {currentPlanIds.map((planId) => {
                            const fb = currentFallbacks[planId];
                            const selected = selectedPlanId === planId;
                            const badge = isZh ? (fb.badgeZh ? zhPro(fb.badgeZh) : undefined) : isEs ? fb.badgeEs : (fb.badgeEn ? tx(language, fb.badgeEn) : undefined);
                            const planTitle = isZh ? zhPro(fb.titleZh) : isEs ? fb.titleEs : tx(language, fb.titleEn);
                            const planPrice = getPriceText(planId);
                            return (
                              <TouchableOpacity
                                key={planId}
                                accessibilityRole="radio"
                                accessibilityState={{ selected }}
                                accessibilityLabel={`${planTitle}, ${planPrice}`}
                                style={[
                                  styles.planCard,
                                  {
                                    backgroundColor: selected
                                      ? safeHexAlpha(colors.primary, '16')
                                      : colors.backgroundSecondary,
                                    borderColor: selected ? colors.primary : colors.border,
                                  },
                                ]}
                                onPress={() => {
                                  void Haptics.selectionAsync().catch(() => {});
                                  setSelectedPlanId(planId);
                                }}
                                activeOpacity={0.85}
                              >
                                {badge ? (
                                  <View style={[styles.planBadge, { backgroundColor: colors.primary }]}>
                                    <Text style={styles.planBadgeText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                                      {badge}
                                    </Text>
                                  </View>
                                ) : (
                                  <View style={{ height: vs(18) }} />
                                )}
                                <Text style={[styles.planTitle, { color: colors.text }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
                                  {planTitle}
                                </Text>
                                <Text style={[styles.planPrice, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                                  {planPrice}
                                </Text>
                                <Text style={[styles.planSub, { color: colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                                  {isZh ? (fb.periodLabelZh ? zhPro(fb.periodLabelZh) : '') : isEs ? fb.periodLabelEs : (fb.periodLabelEn ? tx(language, fb.periodLabelEn) : '')}
                                </Text>
                                {getMonthlyEquivalentText(planId) ? (
                                  <Text style={[styles.planMonthlyHint, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                                    {getMonthlyEquivalentText(planId)}
                                  </Text>
                                ) : null}
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}
                    </>
                  )}

                  <View
                    style={[
                      styles.featuresBox,
                      { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.featuresHeading, { color: colors.text }]}>
                      {activeTierTab === 'lite'
                        ? isHant ? '🎋 雅緻版 Lite 包含以下 3 項美學靜心體驗' : isZh ? '🎋 雅致版 Lite 包含以下 3 项美学静心体验' : isEs ? 'Incluye 3 funciones Lite' : tx(language, "NoonFast Lite Aesthetics")
                        : isHant ? '🪷 全享版 Pro 包含以下全套進階權益' : isZh ? '🪷 全享版 Pro 包含以下全套进阶权益' : isEs ? 'Incluye todo NoonFast Pro' : tx(language, "NoonFast Pro Complete Suite")}
                    </Text>
                    {features.map((line, i) => (
                      <Text key={i} style={[styles.featureItem, { color: colors.textSecondary }]}>
                        {line}
                      </Text>
                    ))}
                  </View>

                  {selectedHasTrial && !alreadyOwnsDisplayedTier && (
                    <View
                      style={[
                        styles.timelineBox,
                        { backgroundColor: safeHexAlpha(colors.primary, '0E'), borderColor: safeHexAlpha(colors.primary, '36') },
                      ]}
                    >
                      <Text style={[styles.timelineHeading, { color: colors.primary }]}>
                        {isHant
                          ? '✨ 7 天零風險免費試用流程（隨時可在設定取消）'
                          : isZh
                          ? '✨ 7 天零风险免费试用流程（随时可在设置取消）'
                          : isEs
                          ? '✨ Cómo funciona tu prueba gratis de 7 días'
                          : tx(language, "✨ How Your 7-Day Free Trial Works")}
                      </Text>
                      <View style={styles.timelineStepsRow}>
                        <View style={styles.timelineStep}>
                          <Text style={[styles.timelineDay, { color: colors.primary }]}>
                            {isZh ? '今日 ¥0' : isEs ? 'Hoy $0' : tx(language, "Today $0")}
                          </Text>
                          <Text style={[styles.timelineDesc, { color: colors.textSecondary }]}>
                            {isHant
                              ? Platform.OS === 'ios' ? '解鎖全套皮膚/深析/iCloud' : '解鎖全套皮膚/深析/暫停券'
                              : isZh
                              ? Platform.OS === 'ios' ? '解锁全套皮肤/深析/iCloud' : '解锁全套皮肤/深析/暂停券'
                              : isEs ? 'Acceso Pro inmediato' : tx(language, "Instant full Pro unlock")}
                          </Text>
                        </View>
                        <View style={[styles.timelineSep, { backgroundColor: colors.divider }]} />
                        <View style={styles.timelineStep}>
                          <Text style={[styles.timelineDay, { color: colors.text }]}>
                            {isZh ? '第 5 天' : isEs ? 'Día 5' : tx(language, "Day 5")}
                          </Text>
                          <Text style={[styles.timelineDesc, { color: colors.textSecondary }]}>
                            {isHant ? '系統到期前通知提醒' : isZh ? '系统到期前通知提醒' : isEs ? 'Aviso antes de cobrar' : tx(language, "Pre-renewal reminder")}
                          </Text>
                        </View>
                        <View style={[styles.timelineSep, { backgroundColor: colors.divider }]} />
                        <View style={styles.timelineStep}>
                          <Text style={[styles.timelineDay, { color: colors.text }]}>
                            {isZh ? '第 7 天' : isEs ? 'Día 7' : tx(language, "Day 7")}
                          </Text>
                          <Text style={[styles.timelineDesc, { color: colors.textSecondary }]}>
                            {isHant
                              ? `未取消則按 ${getPriceText(PRO_YEARLY_ID)}/年`
                              : isZh
                              ? `未取消则按 ${getPriceText(PRO_YEARLY_ID)}/年`
                              : isEs
                              ? `${getPriceText(PRO_YEARLY_ID)}/año`
                              : txf(language, "Billed {0}/yr", getPriceText(PRO_YEARLY_ID))}
                          </Text>
                        </View>
                      </View>
                    </View>
                  )}

                  {!alreadyOwnsDisplayedTier && (() => {
                    const subscribeCta = selectedHasTrial
                      ? isHant
                        ? `開啟 7 天免費試用（後 ${getPriceText(selectedPlanId)}/年）`
                        : isZh
                        ? `开启 7 天免费试用（后 ${getPriceText(selectedPlanId)}/年）`
                        : isEs
                        ? `Probar 7 días gratis (luego ${getPriceText(selectedPlanId)}/año)`
                        : txf(language, "Start 7-Day Free Trial (then {0}/yr)", getPriceText(selectedPlanId))
                      : isHant
                      ? `訂閱${zhPro(selectedFallback.titleZh)} (${getPriceText(selectedPlanId)})`
                      : isZh
                      ? `订阅${selectedFallback.titleZh} (${getPriceText(selectedPlanId)})`
                      : txf(language, "Subscribe {0} ({1})", isEs ? selectedFallback.titleEs : tx(language, selectedFallback.titleEn), getPriceText(selectedPlanId));
                    return (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={subscribeCta}
                        accessibilityState={{ busy: proBusy, disabled: proBusy }}
                        style={[styles.subscribeBtn, { backgroundColor: colors.primary }]}
                        onPress={handleSubscribe}
                        disabled={proBusy}
                        activeOpacity={0.86}
                      >
                        {proBusy ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text
                            style={styles.subscribeBtnText}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.8}
                          >
                            {subscribeCta}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })()}

                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isHant ? '恢復購買 (Restore Purchases)' : isZh ? '恢复购买 (Restore Purchases)' : isEs ? 'Restaurar Compras' : tx(language, "Restore Purchases")}
                    accessibilityState={{ busy: proBusy, disabled: proBusy }}
                    hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                    style={styles.restoreBtn}
                    onPress={handleRestore}
                    disabled={proBusy}
                  >
                    <Text style={[styles.restoreText, { color: colors.primary }]}>
                      {isHant ? '恢復購買 (Restore Purchases)' : isZh ? '恢复购买 (Restore Purchases)' : isEs ? 'Restaurar Compras' : tx(language, "Restore Purchases")}
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {/* 随喜奉茶 */}
              <View style={styles.teaDividerRow}>
                <View style={[styles.teaDividerLine, { backgroundColor: colors.divider }]} />
                <Text style={[styles.teaDividerLabel, { color: colors.textSecondary }]}>
                  {isHant
                    ? '🍵 隨喜奉茶 · 純屬自願讚賞'
                    : isZh
                    ? '🍵 随喜奉茶 · 纯属自愿赞赏'
                    : isEs
                    ? '🍵 Invitar un Té · Apoyo Voluntario'
                    : tx(language, "🍵 Voluntary Tea Tip")}
                </Text>
                <View style={[styles.teaDividerLine, { backgroundColor: colors.divider }]} />
              </View>

              <Text style={[styles.teaNote, { color: colors.textSecondary }]}>
                {isHant
                  ? '純屬自願支持獨立開發，不解鎖亦不鎖定任何軟體功能。'
                  : isZh
                  ? '纯属自愿支持独立开发，不解锁亦不锁定任何软件功能。'
                  : isEs
                  ? 'Propinas 100% voluntarias sin bloquear funciones.'
                  : tx(language, "100% voluntary indie support — unlocks no hidden gates.")}
                {supporterBadge
                  ? ` (${isZh ? zhPro(supporterBadge.titleZh) : isEs ? supporterBadge.titleEs : tx(language, supporterBadge.titleEn)} ×${safeTeaCount})`
                  : ''}
              </Text>

              <View style={styles.teaRow}>
                {TEA_TIP_FALLBACKS.map((tip) => {
                  const tipTitle = isZh ? zhPro(tip.titleZh) : isEs ? tip.titleEs : tx(language, tip.titleEn);
                  const tipPrice = getPriceText(tip.id);
                  return (
                    <TouchableOpacity
                      key={tip.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${tipTitle}, ${tipPrice}`}
                      accessibilityState={{ disabled: proBusy }}
                      style={[
                        styles.teaCard,
                        { backgroundColor: colors.backgroundSecondary, borderColor: colors.border },
                      ]}
                      onPress={() => handleTeaTip(tip.id)}
                      disabled={proBusy}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.teaIcon}>{tip.icon}</Text>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={[styles.teaTitle, { color: colors.text }]}>
                        {tipTitle}
                      </Text>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={[styles.teaPrice, { color: colors.warning }]}>
                        {tipPrice}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {isBillingEnabled && (
                <View style={[styles.legalBox, { borderColor: colors.divider }]}>
                  <Text style={[styles.legalText, { color: colors.textLight }]}>
                    {Platform.OS === 'android'
                      ? isHant
                        ? '自動續期說明：確認購買（或免費試用期滿後）將透過您的 Google Play 帳戶扣款。訂閱結束前 24 小時內將自動續費；您可隨時在「Google Play → 付款和訂閱 → 訂閱」中管理或取消。本訂閱僅提供當前週期本地進階功能使用權，不包含終身或永久雲端承諾。'
                        : isZh
                        ? '自动续期说明：确认购买（或免费试用期满后）将通过您的 Google Play 账户扣款。订阅结束前 24 小时内将自动续费；您可随时在「Google Play → 付款和订阅 → 订阅」中管理或取消。本订阅仅提供当前周期本地进阶功能使用权，不包含终身或永久云端承诺。'
                        : isEs
                        ? 'El pago se carga a tu cuenta de Google Play al confirmar. Se renueva automáticamente salvo cancelación previa en Google Play → Suscripciones. Sin compromiso vitalicio.'
                        : tx(language, "Payment is charged to your Google Play account. Subscriptions auto-renew unless cancelled before period end in Google Play → Payments & subscriptions. Unlocks selected local features for the current period only (no lifetime obligation).")
                      : isHant
                      ? '自動續期說明：確認購買（或試用期滿後）將透過 Apple ID 帳戶扣款。訂閱結束前 24 小時內將自動續費；您可隨時前往裝置「設定 → Apple ID → 訂閱」管理或取消。本訂閱僅提供當前週期內本地進階功能使用權，不包含終身或永久雲端承諾。'
                      : isZh
                      ? '自动续期说明：确认购买（或试用期满后）将通过 Apple ID 账户扣款。订阅结束前 24 小时内将自动续费；您可随时前往设备「设置 → Apple ID → 订阅」管理或取消。本订阅仅提供当前周期内本地进阶功能使用权，不包含终身或永久云端承诺。'
                      : isEs
                      ? 'El pago se carga a tu Apple ID al confirmar. Se renueva automáticamente salvo cancelación 24h antes en Ajustes → Apple ID → Suscripciones. Sin compromiso vitalicio.'
                      : tx(language, "Payment is charged to your Apple ID account. Subscriptions auto-renew unless cancelled at least 24 hours before period end in iPhone Settings → Apple ID → Subscriptions. Billing unlocks selected features for the current period only (no lifetime obligation).")}
                  </Text>
                  <View style={styles.legalLinksRow}>
                    <TouchableOpacity
                      accessibilityRole="link"
                      accessibilityLabel={isHant ? '《隱私政策》' : isZh ? '《隐私政策》' : isEs ? 'Privacidad' : tx(language, "Privacy Policy")}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        void Linking.openURL(PRIVACY_POLICY_URL).catch(() => {});
                      }}
                    >
                      <Text style={[styles.legalLink, { color: colors.primary }]}>
                        {isHant ? '《隱私政策》' : isZh ? '《隐私政策》' : isEs ? 'Privacidad' : tx(language, "Privacy Policy")}
                      </Text>
                    </TouchableOpacity>
                    <Text style={{ color: colors.textLight }}> · </Text>
                    <TouchableOpacity
                      accessibilityRole="link"
                      accessibilityLabel={isHant ? '《使用條款 (EULA)》' : isZh ? '《使用条款 (EULA)》' : isEs ? 'Términos (EULA)' : tx(language, "Terms (EULA)")}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => {});
                        void Linking.openURL(APPLE_EULA_URL).catch(() => {});
                      }}
                    >
                      <Text style={[styles.legalLink, { color: colors.primary }]}>
                        {isHant ? '《使用條款 (EULA)》' : isZh ? '《使用条款 (EULA)》' : isEs ? 'Términos (EULA)' : tx(language, "Terms (EULA)")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
        </Modal>
      )}

      {/* 感谢茶笺弹窗 */}
      {Boolean(teaThankYouProductId) && (
        <Modal
          visible={Boolean(teaThankYouProductId)}
          transparent
          statusBarTranslucent
          animationType="fade"
          supportedOrientations={ALL_MODAL_ORIENTATIONS}
          onRequestClose={dismissTeaThankYou}
        >
          <View
            accessibilityViewIsModal
            style={[
              styles.overlay,
              {
                paddingLeft: Math.max(rs(14), insets.left),
                paddingRight: Math.max(rs(14), insets.right),
              },
            ]}
          >
            <Pressable
              accessible={false}
              style={StyleSheet.absoluteFill}
              onPress={dismissTeaThankYou}
            />
            <View
              style={[
                styles.thankCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.warning,
                  maxWidth: Math.min(rl.modalMaxWidth, 420),
                  maxHeight: '88%',
                  marginBottom: Math.max(0, insets.bottom),
                },
              ]}
            >
              <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false}>
              <Text style={styles.thankIcon}>🍵</Text>
              <Text accessibilityRole="header" style={[styles.thankTitle, { color: colors.text }]}>
                {isHant ? '感恩奉茶 · 清心同修' : isZh ? '感恩奉茶 · 清心同修' : isEs ? '¡Gracias por el Té!' : tx(language, "Thank You for the Tea")}
              </Text>
              <Text style={[styles.thankBody, { color: colors.textSecondary }]}>
                {isHant
                  ? `已收到您的誠摯茶禮，感謝支持《過午不食》堅持零廣告獨立更新！「${supporterBadge ? toZhHantProCatalogText(supporterBadge.titleZh) : '🍵 清茶知音'}」榮譽小印已在您的個人檔案點亮。`
                  : isZh
                  ? `已收到您的诚挚茶礼，感谢支持《过午不食》坚持零广告独立更新！「${supporterBadge?.titleZh || '🍵 清茶知音'}」荣誉小印已在您的个人档案点亮。`
                  : isEs
                  ? 'Tu apoyo mantiene NoonFast libre de anuncios. Tu sello de honor ya brilla en tu perfil.'
                  : tx(language, "Your kindness helps keep NoonFast ad-free and open. Your Supporter Seal is now lit in Settings.")}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isHant ? '收下謝意' : isZh ? '收下谢意' : isEs ? 'Con gusto' : tx(language, "With Gratitude")}
                style={[styles.subscribeBtn, { backgroundColor: colors.primary, width: '100%' }]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  dismissTeaThankYou();
                }}
              >
                <Text style={styles.subscribeBtnText}>
                  {isHant ? '收下謝意' : isZh ? '收下谢意' : isEs ? 'Con gusto' : tx(language, "With Gratitude")}
                </Text>
              </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(13, 20, 18, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rs(14),
  },
  sheet: {
    width: '100%',
    maxWidth: rs(420),
    maxHeight: '90%',
    borderRadius: rs(22),
    borderWidth: 1,
    padding: rs(18),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: vs(10),
  },
  headerTitle: {
    flex: 1,
    flexShrink: 1,
    fontSize: fs(17.5),
    fontWeight: '800',
  },
  closeBtn: {
    flexShrink: 0,
    width: rs(30),
    height: rs(30),
    borderRadius: rs(15),
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  pledgeBanner: {
    borderRadius: rs(12),
    borderWidth: 1,
    paddingHorizontal: rs(12),
    paddingVertical: vs(8),
    marginBottom: vs(10),
  },
  pledgeText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: fs(16.5),
  },
  hintBanner: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(12),
    paddingVertical: vs(7),
    marginBottom: vs(10),
  },
  hintText: {
    fontSize: fs(12),
    fontWeight: '600',
    textAlign: 'center',
  },
  activeBox: {
    borderRadius: rs(14),
    borderWidth: 1.5,
    padding: rs(14),
    alignItems: 'center',
    marginBottom: vs(12),
  },
  activeTitle: {
    fontSize: fs(15.5),
    fontWeight: '800',
  },
  activeMeta: {
    fontSize: fs(11.5),
    marginTop: vs(4),
    textAlign: 'center',
  },
  manageBtn: {
    marginTop: vs(10),
    paddingHorizontal: rs(14),
    paddingVertical: vs(6),
    borderRadius: rs(10),
    borderWidth: 1,
  },
  manageBtnText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  tierSwitcher: {
    flexDirection: 'row',
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(4),
    gap: rs(6),
    marginBottom: vs(10),
  },
  tierTabBtn: {
    flex: 1,
    borderRadius: rs(10),
    paddingVertical: vs(8),
    paddingHorizontal: rs(6),
    alignItems: 'center',
  },
  tierTabTitle: {
    fontSize: fs(12.5),
    fontWeight: '800',
  },
  tierTabSub: {
    fontSize: fs(10),
    marginTop: vs(2),
    textAlign: 'center',
  },
  planRow: {
    flexDirection: 'row',
    gap: rs(10),
    marginBottom: vs(12),
  },
  planCard: {
    flex: 1,
    borderRadius: rs(14),
    borderWidth: 1.5,
    padding: rs(12),
    alignItems: 'center',
  },
  planBadge: {
    paddingHorizontal: rs(8),
    paddingVertical: vs(2),
    borderRadius: rs(8),
    marginBottom: vs(4),
  },
  planBadgeText: {
    color: '#FFFFFF',
    fontSize: fs(10),
    fontWeight: '800',
  },
  planTitle: {
    fontSize: fs(13),
    fontWeight: '800',
    marginTop: vs(4),
    textAlign: 'center',
  },
  planPrice: {
    fontSize: fs(21),
    fontWeight: '900',
    marginTop: vs(4),
  },
  planSub: {
    fontSize: fs(11),
    marginTop: vs(2),
    textAlign: 'center',
  },
  planMonthlyHint: {
    fontSize: fs(10.5),
    fontWeight: '700',
    marginTop: vs(3),
  },
  timelineBox: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(12),
    marginBottom: vs(12),
  },
  timelineHeading: {
    fontSize: fs(12),
    fontWeight: '800',
    marginBottom: vs(8),
    textAlign: 'center',
  },
  timelineStepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timelineStep: {
    flex: 1,
    alignItems: 'center',
  },
  timelineSep: {
    width: 1,
    height: vs(28),
    marginHorizontal: rs(4),
  },
  timelineDay: {
    fontSize: fs(12),
    fontWeight: '800',
  },
  timelineDesc: {
    fontSize: fs(10),
    marginTop: vs(2),
    textAlign: 'center',
  },
  featuresBox: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(12),
    marginBottom: vs(12),
    gap: vs(5),
  },
  featuresHeading: {
    fontSize: fs(12.5),
    fontWeight: '800',
    marginBottom: vs(2),
  },
  featureItem: {
    fontSize: fs(12),
    lineHeight: fs(18),
  },
  subscribeBtn: {
    borderRadius: rs(14),
    paddingVertical: vs(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscribeBtnText: {
    color: '#FFFFFF',
    fontSize: fs(14.5),
    fontWeight: '800',
  },
  restoreBtn: {
    alignItems: 'center',
    paddingVertical: vs(8),
    marginTop: vs(2),
  },
  restoreText: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
  teaDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    marginTop: vs(8),
    marginBottom: vs(6),
  },
  teaDividerLine: {
    flex: 1,
    height: 1,
  },
  teaDividerLabel: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  teaNote: {
    fontSize: fs(11),
    textAlign: 'center',
    marginBottom: vs(8),
  },
  teaRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginBottom: vs(12),
  },
  teaCard: {
    flex: 1,
    borderRadius: rs(12),
    borderWidth: 1,
    paddingVertical: vs(10),
    paddingHorizontal: rs(6),
    alignItems: 'center',
  },
  teaIcon: {
    fontSize: fs(20),
  },
  teaTitle: {
    fontSize: fs(11.5),
    fontWeight: '700',
    marginTop: vs(4),
    textAlign: 'center',
  },
  teaPrice: {
    fontSize: fs(14),
    fontWeight: '800',
    marginTop: vs(2),
  },
  legalBox: {
    borderTopWidth: 1,
    paddingTop: vs(10),
  },
  legalText: {
    fontSize: fs(10.5),
    lineHeight: fs(15),
    textAlign: 'center',
  },
  legalLinksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: vs(6),
  },
  legalLink: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  thankCard: {
    width: '100%',
    maxWidth: rs(340),
    borderRadius: rs(20),
    borderWidth: 1.5,
    padding: rs(22),
    alignItems: 'center',
  },
  thankIcon: {
    fontSize: fs(42),
    marginBottom: vs(8),
  },
  thankTitle: {
    fontSize: fs(18),
    fontWeight: '800',
    marginBottom: vs(8),
    textAlign: 'center',
  },
  thankBody: {
    fontSize: fs(13),
    lineHeight: fs(20),
    textAlign: 'center',
    marginBottom: vs(16),
  },
});
