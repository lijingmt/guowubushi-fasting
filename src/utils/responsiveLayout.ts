export type LayoutFormFactor = 'compact' | 'duo_cover' | 'duo_unfolded' | 'fold_unfolded' | 'tablet';

export interface ResponsiveLayoutMetrics {
  width: number;
  height: number;
  formFactor: LayoutFormFactor;
  isNarrowCover: boolean;
  isDuoCover: boolean;
  isDuoUnfolded: boolean;
  isFoldUnfolded: boolean;
  isTablet: boolean;
  isWideTablet: boolean;
  isFoldableExpanded: boolean;
  isDualColumn: boolean;
  isCompactHeight: boolean;
  isLandscape: boolean;
  hingeGutter: number;
  horizontalPadding: number;
  contentMaxWidth: number;
  singleColumnMaxWidth: number;
  modalMaxWidth: number;
  effectiveContentWidth: number;
  columnWidth: number;
  chartWidth: number;
  gridColumns: number;
  verticalScale: number;
}

/**
 * Computes live responsive metrics tailored for iPhone Duo cover/unfolded displays,
 * Samsung Galaxy Z Fold/Flip, standard phones, iPads, and landscape/split-view postures.
 */
export function computeResponsiveLayout(width: number, height: number): ResponsiveLayoutMetrics {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 390;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 844;
  const isLandscape = safeWidth > safeHeight;
  const minDim = Math.min(safeWidth, safeHeight);
  const maxDim = Math.max(safeWidth, safeHeight);
  const aspectRatio = maxDim / Math.max(1, minDim);

  const isDuoUnfolded = safeWidth >= 680 && isLandscape && safeHeight < 760;
  const isFoldUnfolded =
    !isDuoUnfolded && safeWidth >= 600 && safeWidth <= 920 && maxDim < 960 && aspectRatio <= 1.38;
  const isTablet =
    !isDuoUnfolded && !isFoldUnfolded && (safeWidth >= 680 || (safeWidth >= 600 && maxDim >= 960));
  const isDuoCover =
    !isDuoUnfolded && !isFoldUnfolded && !isTablet && safeWidth >= 430 && safeWidth < 680 && safeHeight < 760;
  const formFactor: LayoutFormFactor = isDuoUnfolded
    ? 'duo_unfolded'
    : isFoldUnfolded
    ? 'fold_unfolded'
    : isTablet
    ? 'tablet'
    : isDuoCover
    ? 'duo_cover'
    : 'compact';

  const isNarrowCover = formFactor === 'compact' && safeWidth <= 360;
  const isWideTablet = isTablet && safeWidth >= 1024;
  const isDualColumn = isDuoUnfolded || isFoldUnfolded || isTablet;
  const isFoldableExpanded = isDuoUnfolded || isFoldUnfolded || isTablet;
  const isCompactHeight = safeHeight < 720;

  const hingeGutter = isDuoUnfolded ? 28 : isFoldUnfolded ? 24 : isTablet ? 20 : 0;
  const horizontalPadding = isWideTablet ? 24 : isDualColumn ? 20 : isDuoCover ? 18 : isNarrowCover ? 12 : 16;
  const contentMaxWidth = isWideTablet
    ? Math.min(safeWidth, 1080)
    : isDualColumn
    ? Math.min(safeWidth, 960)
    : Math.min(safeWidth, 540);
  const singleColumnMaxWidth = Math.min(safeWidth, 720);
  const modalMaxWidth = isWideTablet
    ? Math.min(safeWidth - horizontalPadding * 2, 760)
    : isDualColumn
    ? Math.min(safeWidth - horizontalPadding * 2, 680)
    : Math.min(safeWidth - (isNarrowCover ? 16 : 24), 440);
  const effectiveContentWidth = Math.min(
    safeWidth,
    Math.max(Math.min(280, safeWidth), Math.min(safeWidth, contentMaxWidth) - horizontalPadding * 2)
  );
  const columnWidth = isDualColumn
    ? Math.floor((effectiveContentWidth - hingeGutter) / 2)
    : effectiveContentWidth;
  const chartWidth = Math.max(
    Math.min(240, Math.max(120, safeWidth - 16)),
    Math.min(singleColumnMaxWidth - horizontalPadding * 2 - 32, safeWidth - 64)
  );
  const gridColumns = isWideTablet ? 3 : isDualColumn ? 2 : 1;
  const verticalScale = Number(Math.max(0.78, Math.min(safeHeight / 844, 1.12)).toFixed(3));

  return {
    width: safeWidth,
    height: safeHeight,
    formFactor,
    isNarrowCover,
    isDuoCover,
    isDuoUnfolded,
    isFoldUnfolded,
    isTablet,
    isWideTablet,
    isFoldableExpanded,
    isDualColumn,
    isCompactHeight,
    isLandscape,
    hingeGutter,
    horizontalPadding,
    contentMaxWidth,
    singleColumnMaxWidth,
    modalMaxWidth,
    effectiveContentWidth,
    columnWidth,
    chartWidth,
    gridColumns,
    verticalScale,
  };
}
