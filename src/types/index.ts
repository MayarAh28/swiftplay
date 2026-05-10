// ── Video File ──────────────────────────────────────────────────────────────
export interface VideoFile {
  id: string;         // md5 of path
  path: string;
  name: string;
  displayName: string;
  size: number;       // bytes
  duration: number;   // seconds, 0 until probed
  modifiedAt: number; // unix ms
  thumbnail?: string; // local cache path
  hasSubtitle: boolean;
  subtitlePath?: string;
}

// ── Subtitle ─────────────────────────────────────────────────────────────────
export interface SubtitleCue {
  id: string;
  startMs: number;   // real-time ms in source file
  endMs: number;
  text: string;
}

export interface SubtitleTrack {
  path: string;
  cues: SubtitleCue[];
}

// ── VAD / Segment ─────────────────────────────────────────────────────────────
export type SegmentType = 'speech' | 'silence' | 'music';

export interface AudioSegment {
  startSec: number;
  endSec: number;
  type: SegmentType;
}

// ── Playback ──────────────────────────────────────────────────────────────────
export type ZoomMode = 'fit' | 'fill' | 'crop';

export interface PlaybackSession {
  videoId: string;
  startedAt: number;       // unix ms
  watchedDuration: number; // real seconds watched
  savedDuration: number;   // seconds saved by auto-speed
  autoSpeedEnabled: boolean;
}

// ── Settings ──────────────────────────────────────────────────────────────────
export interface AppSettings {
  autoSpeedEnabled: boolean;
  autoSpeedMultiplier: number;   // 1.25 | 1.5 | 2 | 2.5 | 3
  manualSpeed: number;           // 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2
  subtitleFontSize: number;
  subtitlePosition: 'top' | 'bottom';
  subtitleBgOpacity: number;     // 0–1
  gesturesEnabled: boolean;
  defaultZoomMode: ZoomMode;
}

// ── Analytics ─────────────────────────────────────────────────────────────────
export interface DailyStat {
  date: string;         // YYYY-MM-DD
  savedSeconds: number;
  videosWatched: number;
}

export interface VideoStat {
  videoId: string;
  videoName: string;
  totalSavedSeconds: number;
  autoSpeedRatio: number; // 0–1
  lastWatched: number;    // unix ms
}

// ── Navigation ────────────────────────────────────────────────────────────────
export type RootStackParamList = {
  MainTabs: undefined;
  Player: {video: VideoFile};
  PostPlay: {session: PlaybackSession; videoName: string};
  FileBrowser: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Stats: undefined;
  Settings: undefined;
};
