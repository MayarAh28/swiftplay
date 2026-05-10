/**
 * VAD Service — on-device audio segment classification
 *
 * Strategy:
 *  1. Primary: WebRTC VAD via native module (react-native-webrtc-vad) if available.
 *  2. Fallback: RMS energy threshold analysis on PCM samples extracted by the
 *     video decoder. If neither native module nor PCM is available we return a
 *     "pass-through" schedule (all speech) so the feature degrades gracefully.
 *
 * The service exposes a stream-based API: callers pass PCM frames as they arrive
 * from the audio decoder; the service emits segment events.
 */

import {AudioSegment, SegmentType} from '../types';
import {SILENCE_THRESHOLD_RMS, VAD_FRAME_MS} from '../utils/theme';

// Attempt to load the native VAD module (optional peer dependency)
let NativeVAD: {
  processFrame: (samples: number[], sampleRate: number) => boolean;
} | null = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  NativeVAD = require('react-native-webrtc-vad').default;
} catch {
  // Not installed — fall back to RMS
}

// ── RMS helpers ──────────────────────────────────────────────────────────────
function rms(samples: number[]): number {
  if (samples.length === 0) return 0;
  const sum = samples.reduce((acc, s) => acc + s * s, 0);
  return Math.sqrt(sum / samples.length);
}

/**
 * Spectral "music" heuristic: energy is present but
 * the signal is relatively stable (low variance across sub-frames).
 * Real-world accuracy is limited without a full ML model; this provides a
 * useful approximation for the v1 feature.
 */
function classifyRMS(
  frames: number[][],
  hasSpeech: boolean,
): SegmentType {
  const energies = frames.map(rms);
  const avgEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;

  if (avgEnergy < SILENCE_THRESHOLD_RMS) return 'silence';
  if (hasSpeech) return 'speech';

  // Music heuristic: sustained mid-energy with low inter-frame variance
  const mean = avgEnergy;
  const variance =
    energies.reduce((acc, e) => acc + Math.pow(e - mean, 2), 0) /
    energies.length;
  const cv = Math.sqrt(variance) / (mean + 1e-9); // coefficient of variation

  return cv < 0.35 ? 'music' : 'silence';
}

// ── Public API ───────────────────────────────────────────────────────────────
export interface VADFrame {
  timeSec: number;
  samples: number[]; // normalized float32 [-1, 1]
  sampleRate: number;
}

export interface VADListener {
  onSegment: (segment: AudioSegment) => void;
}

class VADProcessor {
  private frameBuffer: VADFrame[] = [];
  private currentType: SegmentType = 'speech';
  private segmentStartSec: number = 0;
  private listeners: VADListener[] = [];
  private readonly windowFrames: number;

  constructor() {
    // ~500ms lookahead window
    this.windowFrames = Math.ceil(500 / VAD_FRAME_MS);
  }

  addListener(l: VADListener) {
    this.listeners.push(l);
  }

  removeListener(l: VADListener) {
    this.listeners = this.listeners.filter(x => x !== l);
  }

  processFrame(frame: VADFrame) {
    this.frameBuffer.push(frame);
    if (this.frameBuffer.length < this.windowFrames) return;

    // Keep a sliding window
    const window = this.frameBuffer.slice(-this.windowFrames);

    let hasSpeech = false;
    if (NativeVAD) {
      // Native VAD votes per frame; majority wins
      const votes = window.map(f =>
        NativeVAD!.processFrame(f.samples, f.sampleRate),
      );
      hasSpeech = votes.filter(Boolean).length > window.length / 2;
    }

    const allSamples = window.flatMap(f => f.samples);
    const frameGroups = window.map(f => f.samples);
    const newType = classifyRMS(frameGroups, hasSpeech);
    const timeSec = frame.timeSec;

    if (newType !== this.currentType) {
      // Emit completed segment
      this.emit({
        startSec: this.segmentStartSec,
        endSec: timeSec,
        type: this.currentType,
      });
      this.currentType = newType;
      this.segmentStartSec = timeSec;
    }

    // Trim buffer
    if (this.frameBuffer.length > this.windowFrames * 4) {
      this.frameBuffer = this.frameBuffer.slice(-this.windowFrames * 2);
    }

    void allSamples; // suppress unused warning
  }

  flush(endSec: number) {
    if (endSec > this.segmentStartSec) {
      this.emit({
        startSec: this.segmentStartSec,
        endSec,
        type: this.currentType,
      });
    }
    this.reset();
  }

  reset() {
    this.frameBuffer = [];
    this.currentType = 'speech';
    this.segmentStartSec = 0;
  }

  private emit(segment: AudioSegment) {
    for (const l of this.listeners) {
      l.onSegment(segment);
    }
  }
}

// Singleton per session — callers reset() between videos
export const VADService = new VADProcessor();

/**
 * Given an array of already-classified segments and the current
 * playback position, return the target speed:
 *   - speech → 1x (base speed)
 *   - silence | music → autoSpeedMultiplier
 */
export function getSpeedForPosition(
  segments: AudioSegment[],
  positionSec: number,
  autoSpeedMultiplier: number,
  autoSpeedEnabled: boolean,
): number {
  if (!autoSpeedEnabled) return 1;
  for (const seg of segments) {
    if (positionSec >= seg.startSec && positionSec < seg.endSec) {
      return seg.type === 'speech' ? 1 : autoSpeedMultiplier;
    }
  }
  return 1; // default to speech speed when no segment found
}
