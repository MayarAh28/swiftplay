import React from 'react';
import Svg, {Path, Rect, Circle} from 'react-native-svg';

interface Props {
  name: 'library' | 'stats' | 'settings';
  color: string;
  size?: number;
}

export default function TabIcon({name, color, size = 22}: Props) {
  if (name === 'library') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x="2" y="4" width="20" height="3" rx="1.5" fill={color} />
        <Rect x="2" y="10" width="20" height="3" rx="1.5" fill={color} />
        <Rect x="2" y="16" width="14" height="3" rx="1.5" fill={color} />
        <Path
          d="M19 15l2.5 2.5L19 20v-5z"
          fill={color}
        />
      </Svg>
    );
  }
  if (name === 'stats') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="14" width="4" height="7" rx="1" fill={color} />
        <Rect x="10" y="9" width="4" height="12" rx="1" fill={color} />
        <Rect x="17" y="4" width="4" height="17" rx="1" fill={color} />
      </Svg>
    );
  }
  // settings
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2" />
      <Path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
