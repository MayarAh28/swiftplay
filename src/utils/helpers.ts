/**
 * Format seconds → "1:23:45" or "23:45"
 */
export function formatDuration(totalSec: number): string {
  const s = Math.floor(totalSec % 60);
  const m = Math.floor((totalSec / 60) % 60);
  const h = Math.floor(totalSec / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/**
 * Format saved seconds into human-readable string
 */
export function formatSaved(totalSec: number): string {
  if (totalSec < 60) return `${Math.round(totalSec)}s`;
  if (totalSec < 3600) return `${Math.round(totalSec / 60)}m`;
  const h = Math.floor(totalSec / 3600);
  const m = Math.round((totalSec % 3600) / 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

/**
 * Format bytes → "1.2 GB" / "340 MB" etc.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

/**
 * Simple hash for a file path → deterministic short ID
 */
export function pathToId(path: string): string {
  let hash = 5381;
  for (let i = 0; i < path.length; i++) {
    hash = (hash * 33) ^ path.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Strip file extension and path
 */
export function displayName(path: string): string {
  const parts = path.split('/');
  const filename = parts[parts.length - 1] ?? path;
  return filename.replace(/\.[^/.]+$/, '');
}

/**
 * Given the current playback position and a list of cues (with
 * real-time start/end already adjusted for auto-speed compression),
 * return the active cue text or null.
 */
export function getActiveCue(
  positionMs: number,
  cues: {startMs: number; endMs: number; text: string}[],
): string | null {
  for (const cue of cues) {
    if (positionMs >= cue.startMs && positionMs <= cue.endMs) {
      return cue.text;
    }
  }
  return null;
}

export const VIDEO_EXTENSIONS = [
  'mp4', 'mkv', 'avi', 'mov', 'm4v', 'webm', 'flv', 'wmv',
];

export function isVideoFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return VIDEO_EXTENSIONS.includes(ext);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
