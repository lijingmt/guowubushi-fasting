import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

export type ZenIconName =
  | 'lotus'
  | 'mokugyo'
  | 'scroll'
  | 'bell'
  | 'flame'
  | 'sundial'
  | 'water'
  | 'meditation'
  | 'spark'
  | 'cloud'
  | 'chart'
  | 'play'
  | 'pause'
  | 'sound'
  | 'preset'
  | 'subtitle'
  | 'check'
  | 'settings'
  | 'download'
  | 'share';

interface ZenIconProps {
  name: ZenIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const ZenIcon: React.FC<ZenIconProps> = React.memo(({
  name,
  size = 20,
  color = '#265947',
  strokeWidth = 1.75,
}) => {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no-hide-descendants">
      {name === 'lotus' && (
        <>
          <Path
            d="M12 4C9.5 7.5 9 11.2 12 15C15 11.2 14.5 7.5 12 4Z"
            {...common}
          />
          <Path
            d="M12 15C8.5 14 5.5 11.4 5 7.5C7.6 8.2 9.8 10 11 12.6"
            {...common}
          />
          <Path
            d="M12 15C15.5 14 18.5 11.4 19 7.5C16.4 8.2 14.2 10 13 12.6"
            {...common}
          />
          <Path d="M4 16.5C7 18.2 17 18.2 20 16.5" {...common} />
          <Path d="M6.5 19.5H17.5" {...common} />
        </>
      )}

      {name === 'mokugyo' && (
        <>
          <Path
            d="M12 5C7.2 5 4 8.2 4 12.2C4 16.2 7.2 19 12 19C16.8 19 20 16.2 20 12.2C20 8.2 16.8 5 12 5Z"
            {...common}
          />
          <Path d="M8.5 12.5H15.5" {...common} />
          <Circle cx="16.5" cy="12.5" r="1.1" fill={color} />
          <Path d="M10 19V21M14 19V21" {...common} />
        </>
      )}

      {name === 'scroll' && (
        <>
          <Path
            d="M7 5H17C18.7 5 20 6.3 20 8V9.5C20 10.6 19.1 11.5 18 11.5H17V16.5C17 18.2 15.7 19.5 14 19.5H6C4.9 19.5 4 18.6 4 17.5V8C4 6.3 5.3 5 7 5Z"
            {...common}
          />
          <Line x1="8" y1="9.5" x2="14" y2="9.5" {...common} />
          <Line x1="8" y1="13" x2="13.5" y2="13" {...common} />
          <Line x1="8" y1="16.2" x2="11.5" y2="16.2" {...common} />
        </>
      )}

      {name === 'bell' && (
        <>
          <Path
            d="M6.5 16.5C6.5 11.5 8 7 12 7C16 7 17.5 11.5 17.5 16.5H6.5Z"
            {...common}
          />
          <Path d="M5 16.5H19" {...common} />
          <Path d="M10.2 16.5C10.5 18 11.2 19 12 19C12.8 19 13.5 18 13.8 16.5" {...common} />
          <Line x1="12" y1="4.5" x2="12" y2="7" {...common} />
        </>
      )}

      {name === 'flame' && (
        <Path
          d="M12.5 3.5C12.5 7 9.5 8.8 9.5 12.2C9.5 14 10.7 15.2 12 15.2C13.7 15.2 14.8 13.6 14.5 11.5C16.7 12.7 18 14.9 18 17.2C18 20.1 15.3 21.5 12 21.5C8.5 21.5 6 19.1 6 15.6C6 11.2 9.4 7.7 12.5 3.5Z"
          {...common}
        />
      )}

      {name === 'sundial' && (
        <>
          <Circle cx="12" cy="12" r="8.5" {...common} />
          <Circle cx="12" cy="12" r="2" {...common} />
          <Line x1="12" y1="3.5" x2="12" y2="6" {...common} />
          <Line x1="12" y1="12" x2="15.8" y2="8.8" {...common} />
          <Path d="M6.5 16.5H17.5" {...common} />
        </>
      )}

      {name === 'water' && (
        <Path
          d="M12 3.5C9 7.8 6.5 11.2 6.5 14.5C6.5 17.8 9 20.5 12 20.5C15 20.5 17.5 17.8 17.5 14.5C17.5 11.2 15 7.8 12 3.5Z"
          {...common}
        />
      )}

      {name === 'meditation' && (
        <>
          <Circle cx="12" cy="6.2" r="2.2" {...common} />
          <Path d="M12 9.5V15.5" {...common} />
          <Path d="M8 12.5C9.5 11 10.8 10.5 12 10.5C13.2 10.5 14.5 11 16 12.5" {...common} />
          <Path d="M5.5 18.2C7.2 16 9.5 15.5 12 15.5C14.5 15.5 16.8 16 18.5 18.2" {...common} />
          <Path d="M6.5 19.5H17.5" {...common} />
        </>
      )}

      {name === 'spark' && (
        <Path
          d="M12 3L14.2 9.8L21 12L14.2 14.2L12 21L9.8 14.2L3 12L9.8 9.8L12 3Z"
          {...common}
        />
      )}

      {name === 'cloud' && (
        <>
          <Path
            d="M7.5 18H17C19.2 18 21 16.3 21 14.2C21 12.2 19.5 10.6 17.5 10.4C16.8 7.5 14.2 5.5 11.2 5.5C7.8 5.5 5 8.1 4.8 11.5C3.6 12.1 3 13.3 3 14.6C3 16.5 4.8 18 7.5 18Z"
            {...common}
          />
          <Path d="M9.5 13.5L11.2 15.2L14.8 11.6" {...common} />
        </>
      )}

      {name === 'chart' && (
        <>
          <Path d="M4 19.5H20" {...common} />
          <Path d="M5.5 15.5L9.5 11.5L13 13.8L18.5 7.5" {...common} />
          <Circle cx="18.5" cy="7.5" r="1.2" fill={color} />
        </>
      )}

      {name === 'play' && (
        <Path d="M8 5.5L18.5 12L8 18.5V5.5Z" {...common} />
      )}

      {name === 'pause' && (
        <>
          <Rect x="7" y="5.5" width="3.5" height="13" rx="1" {...common} />
          <Rect x="13.5" y="5.5" width="3.5" height="13" rx="1" {...common} />
        </>
      )}

      {name === 'sound' && (
        <>
          <Path d="M4.5 10V14H8L12.5 17.5V6.5L8 10H4.5Z" {...common} />
          <Path d="M16 9C17 10.2 17 13.8 16 15" {...common} />
          <Path d="M18.5 7C20.2 9.4 20.2 14.6 18.5 17" {...common} />
        </>
      )}

      {name === 'preset' && (
        <>
          <Path
            d="M7 4.5H17C17.8 4.5 18.5 5.2 18.5 6V19.5L12 15.5L5.5 19.5V6C5.5 5.2 6.2 4.5 7 4.5Z"
            {...common}
          />
        </>
      )}

      {name === 'subtitle' && (
        <>
          <Rect x="3.5" y="5.5" width="17" height="13" rx="2.5" {...common} />
          <Line x1="7" y1="10.5" x2="13" y2="10.5" {...common} />
          <Line x1="15.5" y1="10.5" x2="17" y2="10.5" {...common} />
          <Line x1="7" y1="14" x2="10.5" y2="14" {...common} />
          <Line x1="13" y1="14" x2="17" y2="14" {...common} />
        </>
      )}

      {name === 'check' && (
        <>
          <Circle cx="12" cy="12" r="8.5" {...common} />
          <Path d="M8.5 12.2L10.8 14.5L15.8 9.5" {...common} />
        </>
      )}

      {name === 'settings' && (
        <>
          <Circle cx="12" cy="12" r="3" {...common} />
          <Path
            d="M12 3.8V5.5M12 18.5V20.2M5.5 12H3.8M20.2 12H18.5M6.2 6.2L7.4 7.4M16.6 16.6L17.8 17.8M17.8 6.2L16.6 7.4M7.4 16.6L6.2 17.8"
            {...common}
          />
        </>
      )}

      {name === 'download' && (
        <>
          <Line x1="12" y1="4.5" x2="12" y2="15" {...common} />
          <Path d="M8 11.5L12 15.5L16 11.5" {...common} />
          <Path d="M5 18.5H19" {...common} />
        </>
      )}

      {name === 'share' && (
        <>
          <Path d="M12 15V4.5" {...common} />
          <Path d="M8.5 8L12 4.5L15.5 8" {...common} />
          <Path d="M5.5 13.5V18.5C5.5 19.3 6.2 20 7 20H17C17.8 20 18.5 19.3 18.5 18.5V13.5" {...common} />
        </>
      )}
    </Svg>
  );
});
