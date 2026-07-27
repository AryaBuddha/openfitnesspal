/**
 * Minimal SVG line-icon set (24x24, stroke-based) so we avoid pulling in a
 * heavy icon font. Add new glyphs to PATHS as needed.
 */
import React from 'react';
import Svg, { Circle, Path, Rect, Line, G } from 'react-native-svg';
import { colors } from '../lib/theme';

export type IconName =
  | 'home'
  | 'diary'
  | 'plus'
  | 'progress'
  | 'more'
  | 'search'
  | 'barcode'
  | 'camera'
  | 'water'
  | 'dumbbell'
  | 'scale'
  | 'flame'
  | 'chevron-right'
  | 'chevron-left'
  | 'chevron-down'
  | 'close'
  | 'check'
  | 'trash'
  | 'edit'
  | 'calendar'
  | 'clock'
  | 'copy'
  | 'star'
  | 'star-filled'
  | 'user'
  | 'settings'
  | 'ruler'
  | 'food'
  | 'info'
  | 'target'
  | 'bolt'
  | 'book'
  | 'logout'
  | 'sync'
  | 'bell';

export function Icon({
  name,
  size = 24,
  color = colors.text,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const common = {
    stroke: color,
    strokeWidth,
    fill: 'none' as const,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {renderIcon(name, color, common)}
    </Svg>
  );
}

function renderIcon(
  name: IconName,
  color: string,
  c: {
    stroke: string;
    strokeWidth: number;
    fill: 'none';
    strokeLinecap: 'round';
    strokeLinejoin: 'round';
  },
) {
  switch (name) {
    case 'home':
      return <Path {...c} d="M3 11l9-8 9 8M5 10v10h14V10" />;
    case 'diary':
    case 'book':
      return (
        <G>
          <Path {...c} d="M4 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V4z" />
          <Path {...c} d="M4 18a2 2 0 0 1 2-2h13" />
          <Line {...c} x1={9} y1={8} x2={14} y2={8} />
        </G>
      );
    case 'plus':
      return <Path {...c} d="M12 5v14M5 12h14" />;
    case 'progress':
      return <Path {...c} d="M4 20V10M10 20V4M16 20v-8M4 20h16" />;
    case 'more':
      return (
        <G>
          <Circle cx={5} cy={12} r={1.6} fill={color} stroke="none" />
          <Circle cx={12} cy={12} r={1.6} fill={color} stroke="none" />
          <Circle cx={19} cy={12} r={1.6} fill={color} stroke="none" />
        </G>
      );
    case 'search':
      return (
        <G>
          <Circle {...c} cx={11} cy={11} r={7} />
          <Line {...c} x1={16.5} y1={16.5} x2={21} y2={21} />
        </G>
      );
    case 'barcode':
      return (
        <G>
          <Path {...c} d="M3 6V4h3M18 4h3v2M21 18v2h-3M6 20H3v-2" />
          <Line {...c} x1={7} y1={8} x2={7} y2={16} />
          <Line {...c} x1={10} y1={8} x2={10} y2={16} />
          <Line {...c} x1={13} y1={8} x2={13} y2={16} />
          <Line {...c} x1={16} y1={8} x2={16} y2={16} />
        </G>
      );
    case 'camera':
      return (
        <G>
          <Path {...c} d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
          <Circle {...c} cx={12} cy={13} r={3.2} />
        </G>
      );
    case 'water':
      return <Path {...c} d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />;
    case 'dumbbell':
      return (
        <G>
          <Line {...c} x1={7} y1={12} x2={17} y2={12} />
          <Rect {...c} x={2.5} y={8} width={3} height={8} rx={1} />
          <Rect {...c} x={5.5} y={9.5} width={2} height={5} rx={1} />
          <Rect {...c} x={18.5} y={8} width={3} height={8} rx={1} />
          <Rect {...c} x={16.5} y={9.5} width={2} height={5} rx={1} />
        </G>
      );
    case 'scale':
      return (
        <G>
          <Rect {...c} x={3} y={4} width={18} height={16} rx={2} />
          <Path {...c} d="M8 9a4 4 0 0 1 8 0" />
          <Line {...c} x1={12} y1={9} x2={13.5} y2={7.5} />
        </G>
      );
    case 'flame':
      return (
        <Path
          {...c}
          d="M12 3c1 3-1.5 4-1.5 6.5A2.5 2.5 0 0 0 12 12a2 2 0 0 0 2-2c1.5 1.5 2.5 3 2.5 5a4.5 4.5 0 0 1-9 0C7.5 8 12 7 12 3z"
        />
      );
    case 'chevron-right':
      return <Path {...c} d="M9 6l6 6-6 6" />;
    case 'chevron-left':
      return <Path {...c} d="M15 6l-6 6 6 6" />;
    case 'chevron-down':
      return <Path {...c} d="M6 9l6 6 6-6" />;
    case 'close':
      return <Path {...c} d="M6 6l12 12M18 6L6 18" />;
    case 'check':
      return <Path {...c} d="M5 13l4 4L19 7" />;
    case 'trash':
      return (
        <G>
          <Path {...c} d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
        </G>
      );
    case 'edit':
      return <Path {...c} d="M4 20h4l10-10-4-4L4 16v4zM13.5 6.5l4 4" />;
    case 'calendar':
      return (
        <G>
          <Rect {...c} x={3} y={5} width={18} height={16} rx={2} />
          <Path {...c} d="M3 9h18M8 3v4M16 3v4" />
        </G>
      );
    case 'clock':
      return (
        <G>
          <Circle {...c} cx={12} cy={12} r={9} />
          <Path {...c} d="M12 7v5l3 3" />
        </G>
      );
    case 'copy':
      return (
        <G>
          <Rect {...c} x={8} y={8} width={12} height={12} rx={2} />
          <Path {...c} d="M4 16V4h12" />
        </G>
      );
    case 'star':
      return (
        <Path {...c} d="M12 3l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.4l6-.9L12 3z" />
      );
    case 'star-filled':
      return (
        <Path
          fill={color}
          stroke="none"
          d="M12 3l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.4l6-.9L12 3z"
        />
      );
    case 'user':
      return (
        <G>
          <Circle {...c} cx={12} cy={8} r={4} />
          <Path {...c} d="M4 21c0-4 4-6 8-6s8 2 8 6" />
        </G>
      );
    case 'settings':
      return (
        <G>
          <Circle {...c} cx={12} cy={12} r={3} />
          <Path {...c} d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
        </G>
      );
    case 'ruler':
      return (
        <G>
          <Rect {...c} x={2} y={7} width={20} height={10} rx={1.5} />
          <Path {...c} d="M7 7v3M11 7v4M15 7v3M19 7v4" />
        </G>
      );
    case 'food':
      return (
        <G>
          <Path {...c} d="M6 3v8a2 2 0 0 0 4 0V3M8 11v10" />
          <Path {...c} d="M16 3c-2 0-3 2-3 5s1 4 3 4v9" />
        </G>
      );
    case 'info':
      return (
        <G>
          <Circle {...c} cx={12} cy={12} r={9} />
          <Path {...c} d="M12 11v5M12 8h.01" />
        </G>
      );
    case 'target':
      return (
        <G>
          <Circle {...c} cx={12} cy={12} r={8} />
          <Circle {...c} cx={12} cy={12} r={4} />
          <Circle cx={12} cy={12} r={1.4} fill={color} stroke="none" />
        </G>
      );
    case 'bolt':
      return <Path {...c} d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />;
    case 'logout':
      return <Path {...c} d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 12h9M16 8l3 4-3 4" />;
    case 'sync':
      return (
        <G>
          <Path {...c} d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2" />
          <Path {...c} d="M18 3v4h-4M6 21v-4h4" />
        </G>
      );
    case 'bell':
      return <Path {...c} d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6zM10 19a2 2 0 0 0 4 0" />;
    default:
      return null;
  }
}
