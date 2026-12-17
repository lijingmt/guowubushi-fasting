import { useMemo } from 'react';
import { Dimensions, Platform, PixelRatio, useWindowDimensions } from 'react-native';
import {
  computeResponsiveLayout,
  type LayoutFormFactor,
  type ResponsiveLayoutMetrics,
} from '../utils/responsiveLayout';

export { computeResponsiveLayout, type LayoutFormFactor, type ResponsiveLayoutMetrics };

// 获取设备尺寸
const { width: RAW_SCREEN_WIDTH, height: RAW_SCREEN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Number.isFinite(RAW_SCREEN_WIDTH) && RAW_SCREEN_WIDTH > 0 ? RAW_SCREEN_WIDTH : 390;
const SCREEN_HEIGHT = Number.isFinite(RAW_SCREEN_HEIGHT) && RAW_SCREEN_HEIGHT > 0 ? RAW_SCREEN_HEIGHT : 844;

// 标准设备尺寸 (iPhone 13/14 - 基准)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

// 设备类型检测
export enum DeviceType {
  Phone = 'phone',
  Tablet = 'tablet',
  Watch = 'watch',
}

// 获取设备类型
export const getDeviceType = (width = SCREEN_WIDTH, height = SCREEN_HEIGHT): DeviceType => {
  const safeW = Number.isFinite(width) && width > 0 ? width : SCREEN_WIDTH;
  const safeH = Number.isFinite(height) && height > 0 ? height : SCREEN_HEIGHT;
  if (Platform.OS === 'ios' && safeW < 250) {
    return DeviceType.Watch;
  }
  if (Math.min(safeW, safeH) >= 600 || safeW >= 768) {
    return DeviceType.Tablet;
  }
  return DeviceType.Phone;
};

// 设备类型
export const deviceType = getDeviceType();
let currentWidth = SCREEN_WIDTH;
let currentHeight = SCREEN_HEIGHT;
let currentDeviceType: DeviceType = deviceType;

// 屏幕尺寸分类
export enum ScreenSize {
  Compact = 'compact',      // iPhone SE, iPhone 8
  Small = 'small',          // iPhone 13/14 (390x844)
  Medium = 'medium',        // iPhone 14 Plus/15 Plus (428x926)
  Large = 'large',          // iPhone 14 Pro Max/15 Pro Max (430x932)
  XLarge = 'xlarge',        // iPhone 16 Pro Max (440x956)
  Tablet = 'tablet',        // iPad (768x1024+)
  TabletLarge = 'tablet-large', // iPad Pro 11"/12.9"
}

// 获取屏幕尺寸类型
export const getScreenSize = (
  width = currentWidth,
  type = currentDeviceType
): ScreenSize => {
  if (type === DeviceType.Tablet) {
    return width >= 1024 ? ScreenSize.TabletLarge : ScreenSize.Tablet;
  }
  if (width < 375) return ScreenSize.Compact;
  if (width < 400) return ScreenSize.Small;
  if (width < 420) return ScreenSize.Medium;
  if (width < 430) return ScreenSize.Large;
  return ScreenSize.XLarge;
};

export const screenSize = getScreenSize();
let currentScreenSize: ScreenSize = screenSize;

// 基础缩放比例
const getScaleFactor = (): number => {
  if (currentDeviceType === DeviceType.Watch) return 0.6;
  if (currentDeviceType === DeviceType.Tablet || currentWidth >= 600) {
    // iPad 及折叠屏展开态使用适中温和缩放
    return Math.min(currentWidth / BASE_WIDTH, 1.22);
  }
  // 手机竖屏/外屏根据宽度温和缩放，避免折叠屏超窄外屏元素过小
  return Math.max(0.84, Math.min(currentWidth / BASE_WIDTH, 1.15));
};

const horizontalScale = (size: number): number => {
  if (!Number.isFinite(size)) return 0;
  return PixelRatio.roundToNearestPixel(size * getScaleFactor());
};

const verticalScale = (size: number): number => {
  if (!Number.isFinite(size)) return 0;
  const heightFactor = Math.max(0.82, Math.min(currentHeight / BASE_HEIGHT, 1.15));
  return PixelRatio.roundToNearestPixel(size * heightFactor);
};

const fontScale = (size: number): number => {
  if (!Number.isFinite(size)) return 0;
  // 字体使用更温和的缩放
  const factor = currentDeviceType === DeviceType.Watch ? 0.7 :
                 currentDeviceType === DeviceType.Tablet ? 1.1 :
                 Math.min(getScaleFactor(), 1.15);
  return PixelRatio.roundToNearestPixel(size * factor);
};

// 响应式尺寸函数
export const rs = (size: number): number => horizontalScale(size);
export const vs = (size: number): number => verticalScale(size);
export const fs = (size: number): number => fontScale(size);

// 响应式尺寸对象
export const responsiveSize = {
  // 字体大小
  fontSize: {
    xs: fs(10),
    sm: fs(12),
    base: fs(14),
    lg: fs(16),
    xl: fs(18),
    '2xl': fs(20),
    '3xl': fs(24),
    '4xl': fs(28),
    '5xl': fs(32),
    '6xl': fs(36),
  },
  // 间距
  spacing: {
    xs: rs(4),
    sm: rs(8),
    md: rs(12),
    lg: rs(16),
    xl: rs(20),
    '2xl': rs(24),
    '3xl': rs(32),
    '4xl': rs(40),
    '5xl': rs(48),
  },
  // 圆角
  borderRadius: {
    sm: rs(8),
    md: rs(12),
    lg: rs(16),
    xl: rs(20),
    '2xl': rs(24),
    full: 9999,
  },
  // 图标大小
  iconSize: {
    sm: rs(16),
    md: rs(20),
    lg: rs(24),
    xl: rs(32),
    '2xl': rs(40),
    '3xl': rs(48),
  },
};

// 响应式值 (根据屏幕类型返回不同值)
type ResponsiveValue<T> = {
  compact?: T;
  small?: T;
  medium?: T;
  large?: T;
  xlarge?: T;
  tablet?: T;
  tabletLarge?: T;
  default: T;
};

export const responsive = <T>(config: ResponsiveValue<T>): T => {
  switch (currentScreenSize) {
    case ScreenSize.Compact:
      return config.compact ?? config.small ?? config.default;
    case ScreenSize.Small:
      return config.small ?? config.default;
    case ScreenSize.Medium:
      return config.medium ?? config.large ?? config.default;
    case ScreenSize.Large:
      return config.large ?? config.xlarge ?? config.default;
    case ScreenSize.XLarge:
      return config.xlarge ?? config.large ?? config.default;
    case ScreenSize.Tablet:
      return config.tablet ?? config.default;
    case ScreenSize.TabletLarge:
      return config.tabletLarge ?? config.tablet ?? config.default;
    default:
      return config.default;
  }
};

// 布局相关
export const layout = {
  // 屏幕宽度
  screenWidth: SCREEN_WIDTH,
  screenHeight: SCREEN_HEIGHT,
  // 是否横屏
  isLandscape: SCREEN_WIDTH > SCREEN_HEIGHT,
  // 容器最大宽度 (iPad上限制内容宽度)
  maxWidth: deviceType === DeviceType.Tablet ? Math.min(SCREEN_WIDTH, 960) : SCREEN_WIDTH,
  // 内容水平内边距
  contentPadding: responsive({
    small: rs(16),
    medium: rs(20),
    large: rs(20),
    tablet: rs(32),
    default: rs(16),
  }),
  // 卡片内边距
  cardPadding: responsive({
    small: rs(12),
    tablet: rs(20),
    default: rs(16),
  }),
  // 模态框宽度
  modalWidth: responsive<string | number>({
    small: '90%',
    medium: '85%',
    large: '85%',
    tablet: 500,
    default: '85%',
  }),
  // 模态框最大宽度
  modalMaxWidth: responsive<number>({
    small: 340,
    medium: 380,
    tablet: 500,
    default: 360,
  }),
};

// 获取响应式宽度 (用于Grid布局)
export const getResponsiveColumns = (minWidth: number): number => {
  if (!Number.isFinite(minWidth) || minWidth <= 0) return 1;
  const availableWidth = layout.maxWidth - layout.contentPadding * 2;
  const columns = Math.floor(availableWidth / minWidth);
  return Math.max(1, columns);
};

// 导出设备信息
export const deviceInfo = {
  type: deviceType,
  screenSize,
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  scale: PixelRatio.get(),
  isTablet: deviceType === DeviceType.Tablet,
  isPhone: deviceType === DeviceType.Phone,
  isWatch: deviceType === DeviceType.Watch,
};

/**
 * Live hook reacting immediately to fold/unfold, Split View, and orientation changes.
 */
export const useResponsiveLayout = (): ResponsiveLayoutMetrics => {
  const { width, height } = useWindowDimensions();
  return useMemo(() => computeResponsiveLayout(width, height), [width, height]);
};

/**
 * Synchronize module-level layout metrics & device classification on viewport changes
 * (fold/unfold, iPad Split View / Slide Over, and orientation rotation).
 */
export const syncResponsiveDimensions = (width: number, height: number): void => {
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    return;
  }
  const nextType = getDeviceType(width, height);
  const nextScreenSize = getScreenSize(width, nextType);
  currentWidth = width;
  currentHeight = height;
  currentDeviceType = nextType;
  currentScreenSize = nextScreenSize;

  layout.screenWidth = width;
  layout.screenHeight = height;
  layout.isLandscape = width > height;
  layout.maxWidth = nextType === DeviceType.Tablet ? Math.min(width, 960) : width;
  layout.contentPadding = responsive({
    small: rs(16),
    medium: rs(20),
    large: rs(20),
    tablet: rs(32),
    default: rs(16),
  });
  layout.cardPadding = responsive({
    small: rs(12),
    tablet: rs(20),
    default: rs(16),
  });
  layout.modalWidth = responsive<string | number>({
    small: '90%',
    medium: '85%',
    large: '85%',
    tablet: 500,
    default: '85%',
  });
  layout.modalMaxWidth = responsive<number>({
    small: 340,
    medium: 380,
    tablet: 500,
    default: 360,
  });

  deviceInfo.type = nextType;
  deviceInfo.screenSize = nextScreenSize;
  deviceInfo.width = width;
  deviceInfo.height = height;
  deviceInfo.isTablet = nextType === DeviceType.Tablet;
  deviceInfo.isPhone = nextType === DeviceType.Phone;
  deviceInfo.isWatch = nextType === DeviceType.Watch;
};

// 监听尺寸变化
Dimensions.addEventListener('change', ({ window }) => {
  syncResponsiveDimensions(window.width, window.height);
});
