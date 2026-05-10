import {Dimensions} from 'react-native';

export const {width: SCREEN_W, height: SCREEN_H} = Dimensions.get('window');

export const Colors = {
  background:   '#0A0A0F',
  surface:      '#13131A',
  surfaceAlt:   '#1C1C27',
  border:       '#2A2A38',
  accent:       '#6C63FF',
  accentLight:  '#9D97FF',
  accentDim:    '#6C63FF33',
  success:      '#4CAF7D',
  warning:      '#F59E0B',
  danger:       '#EF4444',
  textPrimary:  '#F0F0F8',
  textSecondary:'#8888A8',
  textDisabled: '#44445A',
  overlay:      'rgba(0,0,0,0.72)',
  overlayLight: 'rgba(0,0,0,0.45)',
  white:        '#FFFFFF',
  black:        '#000000',
};

export const Typography = {
  xs:   10,
  sm:   12,
  md:   14,
  base: 16,
  lg:   18,
  xl:   22,
  xxl:  28,
  h1:   34,
};

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  xxl: 32,
};

export const Radius = {
  sm:   6,
  md:   10,
  lg:   16,
  xl:   24,
  full: 999,
};

export const AUTO_SPEED_OPTIONS = [1.25, 1.5, 2, 2.5, 3];
export const MANUAL_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];
export const SILENCE_THRESHOLD_RMS = 0.02;
export const VAD_FRAME_MS = 30;
export const SEEK_SECONDS = 10;
