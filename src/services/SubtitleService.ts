import {SubtitleCue, SubtitleTrack} from '../types';

// ── SRT ───────────────────────────────────────────────────────────────────────
function timeToMs(time: string): number {
  // "00:01:23,456" or "00:01:23.456"
  const norm = time.replace(',', '.');
  const parts = norm.split(':');
  const h = parseInt(parts[0] ?? '0', 10);
  const m = parseInt(parts[1] ?? '0', 10);
  const [s, ms] = (parts[2] ?? '0').split('.');
  return (
    h * 3_600_000 +
    m * 60_000 +
    parseInt(s, 10) * 1000 +
    parseInt((ms ?? '0').padEnd(3, '0').slice(0, 3), 10)
  );
}

function parseSRT(raw: string): SubtitleCue[] {
  const blocks = raw.trim().split(/\r?\n\r?\n/);
  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    if (lines.length < 3) continue;
    const timeLine = lines[1] ?? '';
    const match = timeLine.match(
      /(\d{2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,.]\d{3})/,
    );
    if (!match) continue;
    const text = lines
      .slice(2)
      .join('\n')
      .replace(/<[^>]+>/g, ''); // strip html tags
    cues.push({
      id: lines[0]?.trim() ?? String(cues.length),
      startMs: timeToMs(match[1]),
      endMs: timeToMs(match[2]),
      text: text.trim(),
    });
  }
  return cues;
}

// ── VTT ───────────────────────────────────────────────────────────────────────
function parseVTT(raw: string): SubtitleCue[] {
  const srtLike = raw
    .replace(/^WEBVTT.*$/m, '')
    .replace(/(\d{2}:\d{2}\.\d{3})/g, '00:$1');
  return parseSRT(srtLike);
}

// ── ASS/SSA ──────────────────────────────────────────────────────────────────
function parseASS(raw: string): SubtitleCue[] {
  const lines = raw.split(/\r?\n/);
  const cues: SubtitleCue[] = [];
  let format: string[] = [];
  let idx = 0;
  for (const line of lines) {
    if (line.startsWith('Format:')) {
      format = line
        .replace('Format:', '')
        .split(',')
        .map(s => s.trim().toLowerCase());
    }
    if (line.startsWith('Dialogue:')) {
      const values = line.replace('Dialogue:', '').split(',');
      const get = (key: string) =>
        values[format.indexOf(key)]?.trim() ?? '';
      const startRaw = get('start');
      const endRaw = get('end');
      const textRaw = values.slice(format.indexOf('text')).join(',').trim();
      const text = textRaw.replace(/\{[^}]+\}/g, '');
      if (!startRaw || !endRaw) continue;
      // ASS times are H:MM:SS.cc
      const assToMs = (t: string) => {
        const [h, m, s] = t.split(':');
        const [sec, cs] = (s ?? '0').split('.');
        return (
          parseInt(h ?? '0', 10) * 3_600_000 +
          parseInt(m ?? '0', 10) * 60_000 +
          parseInt(sec, 10) * 1000 +
          parseInt((cs ?? '0').padEnd(2, '0'), 10) * 10
        );
      };
      cues.push({
        id: String(idx++),
        startMs: assToMs(startRaw),
        endMs: assToMs(endRaw),
        text,
      });
    }
  }
  return cues;
}

export const SubtitleService = {
  parse(path: string, raw: string): SubtitleTrack {
    const ext = path.split('.').pop()?.toLowerCase();
    let cues: SubtitleCue[] = [];
    if (ext === 'srt') cues = parseSRT(raw);
    else if (ext === 'vtt') cues = parseVTT(raw);
    else if (ext === 'ass' || ext === 'ssa') cues = parseASS(raw);
    return {path, cues};
  },

  /**
   * Adjust subtitle cue timestamps to account for auto-speed compression.
   * `segments` is an ordered array of {startSec, endSec, speed} already applied.
   * Returns new cues with corrected display times in ms.
   */
  adjustForAutoSpeed(
    cues: SubtitleCue[],
    segments: {startSec: number; endSec: number; speed: number}[],
  ): SubtitleCue[] {
    // Build a mapping: real-time sec → compressed sec
    const realToCompressed = (realSec: number): number => {
      let compressed = 0;
      let cursor = 0;
      for (const seg of segments) {
        if (realSec <= seg.startSec) break;
        const segEnd = Math.min(realSec, seg.endSec);
        compressed += (segEnd - Math.max(cursor, seg.startSec)) / seg.speed;
        cursor = seg.endSec;
      }
      // Remaining after last segment
      if (realSec > cursor) {
        compressed += realSec - cursor;
      }
      return compressed;
    };

    return cues.map(cue => ({
      ...cue,
      startMs: realToCompressed(cue.startMs / 1000) * 1000,
      endMs: realToCompressed(cue.endMs / 1000) * 1000,
    }));
  },
};
