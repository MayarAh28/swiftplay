import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import Video, {OnProgressData, OnLoadData} from 'react-native-video';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Orientation from 'react-native-orientation-locker';
import SystemSetting from 'react-native-system-setting';

import {RootStackParamList, AudioSegment, PlaybackSession, SubtitleTrack} from '../types';
import {useAppStore} from '../store/appStore';
import {VADService, getSpeedForPosition} from '../services/VADService';
import {SubtitleService} from '../services/SubtitleService';
import {FileScannerService} from '../services/FileScannerService';
import {DatabaseService} from '../services/DatabaseService';
import {
  formatDuration,
  getActiveCue,
  clamp,
} from '../utils/helpers';
import {Colors, Spacing, Typography, AUTO_SPEED_OPTIONS, MANUAL_SPEED_OPTIONS, SEEK_SECONDS} from '../utils/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Player'>;

const CONTROL_HIDE_DELAY = 3500;
const {width: SW, height: SH} = Dimensions.get('window');

export default function PlayerScreen() {
  const nav = useNavigation<Nav>();
  const route = useRoute<Route>();
  const {video} = route.params;
  const {settings} = useAppStore();

  // ── Playback state ───────────────────────────────────────────────────────
  const videoRef = useRef<Video>(null);
  const [paused, setPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [rate, setRate] = useState(settings.manualSpeed);
  const [zoomMode] = useState(settings.defaultZoomMode);

  // ── Auto-speed state ─────────────────────────────────────────────────────
  const [autoSpeedOn, setAutoSpeedOn] = useState(settings.autoSpeedEnabled);
  const [autoMultiplier, setAutoMultiplier] = useState(settings.autoSpeedMultiplier);
  const segmentsRef = useRef<AudioSegment[]>([]);
  const savedSecondsRef = useRef(0);
  const [savedSeconds, setSavedSeconds] = useState(0);
  const sessionStartRef = useRef(Date.now());

  // ── Subtitles ─────────────────────────────────────────────────────────────
  const [subtitle, setSubtitle] = useState<SubtitleTrack | null>(null);
  const [activeCue, setActiveCue] = useState<string | null>(null);

  // ── UI state ──────────────────────────────────────────────────────────────
  const [showControls, setShowControls] = useState(true);
  const [showSpeedPicker, setShowSpeedPicker] = useState(false);
  const [showAutoSpeedPicker, setShowAutoSpeedPicker] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [locked, setLocked] = useState(false);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Gesture state ─────────────────────────────────────────────────────────
  const [volumeOverlay, setVolumeOverlay] = useState<number | null>(null);
  const [brightnessOverlay, setBrightnessOverlay] = useState<number | null>(null);
  const gestureStartVal = useRef(0);
  const overlayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Init subtitle ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (video.subtitlePath) {
      FileScannerService.readSubtitle(video.subtitlePath).then(raw => {
        const track = SubtitleService.parse(video.subtitlePath!, raw);
        setSubtitle(track);
      }).catch(() => {});
    }
    VADService.reset();
    Orientation.unlockAllOrientations();
    return () => {
      Orientation.lockToPortrait();
    };
  }, [video]);

  // ── VAD listener ─────────────────────────────────────────────────────────
  useEffect(() => {
    const listener = {
      onSegment: (seg: AudioSegment) => {
        segmentsRef.current.push(seg);
        // Calculate saved time for non-speech segments
        if (seg.type !== 'speech' && autoSpeedOn) {
          const segDuration = seg.endSec - seg.startSec;
          const savedForSeg = segDuration - segDuration / autoMultiplier;
          savedSecondsRef.current += savedForSeg;
          setSavedSeconds(Math.round(savedSecondsRef.current));
        }
      },
    };
    VADService.addListener(listener);
    return () => VADService.removeListener(listener);
  }, [autoSpeedOn, autoMultiplier]);

  // ── Auto-hide controls ────────────────────────────────────────────────────
  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setShowControls(false));
    }, CONTROL_HIDE_DELAY);
  }, [controlsOpacity]);

  const revealControls = useCallback(() => {
    if (locked) return;
    setShowControls(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 150,
      useNativeDriver: true,
    }).start();
    scheduleHide();
  }, [locked, controlsOpacity, scheduleHide]);

  useEffect(() => {
    scheduleHide();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [scheduleHide]);

  // ── Video callbacks ──────────────────────────────────────────────────────
  const onLoad = (data: OnLoadData) => {
    setDuration(data.duration);
  };

  const onProgress = (data: OnProgressData) => {
    setPosition(data.currentTime);

    // Determine speed based on current segment
    const targetRate = getSpeedForPosition(
      segmentsRef.current,
      data.currentTime,
      autoMultiplier,
      autoSpeedOn,
    );
    if (Math.abs(targetRate - rate) > 0.01) {
      setRate(targetRate);
    }

    // Update active subtitle cue
    if (subtitle) {
      const cue = getActiveCue(data.currentTime * 1000, subtitle.cues);
      setActiveCue(cue);
    }
  };

  const onEnd = async () => {
    const session: PlaybackSession = {
      videoId: video.id,
      startedAt: sessionStartRef.current,
      watchedDuration: duration,
      savedDuration: savedSecondsRef.current,
      autoSpeedEnabled: autoSpeedOn,
    };
    VADService.flush(duration);
    await DatabaseService.saveSession(session, video.displayName);
    nav.replace('PostPlay', {session, videoName: video.displayName});
  };

  // ── Seek ─────────────────────────────────────────────────────────────────
  const seekBy = (delta: number) => {
    const next = clamp(position + delta, 0, duration);
    videoRef.current?.seek(next);
  };

  const seekTo = (pct: number) => {
    const next = pct * duration;
    videoRef.current?.seek(next);
  };

  // ── Gesture responder ─────────────────────────────────────────────────────
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gs) =>
      Math.abs(gs.dy) > 5 && settings.gesturesEnabled,

    onPanResponderGrant: async (_, gs) => {
      revealControls();
      const vol = await SystemSetting.getVolume();
      gestureStartVal.current = vol;
    },

    onPanResponderMove: (evt, gs) => {
      if (!settings.gesturesEnabled) return;
      const touchX = evt.nativeEvent.locationX;
      const screenW = isLandscape ? SH : SW;
      const delta = -(gs.dy / 200); // normalize swipe
      if (touchX > screenW / 2) {
        // Right half → volume
        const next = clamp(gestureStartVal.current + delta, 0, 1);
        SystemSetting.setVolume(next);
        setVolumeOverlay(Math.round(next * 100));
        if (overlayTimer.current) clearTimeout(overlayTimer.current);
        overlayTimer.current = setTimeout(() => setVolumeOverlay(null), 1500);
      } else {
        // Left half → brightness
        const next = clamp(gestureStartVal.current + delta, 0, 1);
        SystemSetting.setAppBrightness(next);
        setBrightnessOverlay(Math.round(next * 100));
        if (overlayTimer.current) clearTimeout(overlayTimer.current);
        overlayTimer.current = setTimeout(() => setBrightnessOverlay(null), 1500);
      }
    },
  });

  // ── Scrubber ──────────────────────────────────────────────────────────────
  const scrubPan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: evt => {
      const pct = evt.nativeEvent.locationX / (isLandscape ? SH : SW);
      seekTo(clamp(pct, 0, 1));
    },
    onPanResponderMove: evt => {
      const pct = evt.nativeEvent.locationX / (isLandscape ? SH : SW);
      seekTo(clamp(pct, 0, 1));
    },
  });

  const resizeMode =
    zoomMode === 'fill' ? 'cover' : zoomMode === 'crop' ? 'cover' : 'contain';

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>
      <StatusBar hidden />

      {/* Video */}
      <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers}>
        <Video
          ref={videoRef}
          source={{uri: `file://${video.path}`}}
          style={StyleSheet.absoluteFill}
          resizeMode={resizeMode}
          paused={paused}
          rate={rate}
          onLoad={onLoad}
          onProgress={onProgress}
          onEnd={onEnd}
          onBuffer={({isBuffering}) => setBuffering(isBuffering)}
          progressUpdateInterval={250}
          reportBandwidth={false}
        />

        {/* Double-tap seek zones */}
        <TouchableOpacity
          style={styles.seekLeft}
          onPress={revealControls}
          onLongPress={() => seekBy(-SEEK_SECONDS)}
          delayLongPress={100}
        />
        <TouchableOpacity
          style={styles.seekRight}
          onPress={revealControls}
          onLongPress={() => seekBy(SEEK_SECONDS)}
          delayLongPress={100}
        />
      </View>

      {/* Subtitle */}
      {activeCue && (
        <View
          style={[
            styles.subtitleContainer,
            settings.subtitlePosition === 'top'
              ? styles.subtitleTop
              : styles.subtitleBottom,
          ]}>
          <View
            style={[
              styles.subtitleBg,
              {backgroundColor: `rgba(0,0,0,${settings.subtitleBgOpacity})`},
            ]}>
            <Text
              style={[
                styles.subtitleText,
                {fontSize: settings.subtitleFontSize},
              ]}>
              {activeCue}
            </Text>
          </View>
        </View>
      )}

      {/* Gesture overlays */}
      {volumeOverlay !== null && (
        <View style={styles.gestureOverlay}>
          <Text style={styles.gestureOverlayText}>🔊 {volumeOverlay}%</Text>
        </View>
      )}
      {brightnessOverlay !== null && (
        <View style={styles.gestureOverlay}>
          <Text style={styles.gestureOverlayText}>☀️ {brightnessOverlay}%</Text>
        </View>
      )}

      {/* Controls overlay */}
      {showControls && (
        <Animated.View style={[styles.controls, {opacity: controlsOpacity}]}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => nav.goBack()} style={styles.iconBtn}>
              <Text style={styles.iconBtnText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.videoTitle} numberOfLines={1}>
              {video.displayName}
            </Text>
            <TouchableOpacity
              onPress={() => setLocked(l => !l)}
              style={styles.iconBtn}>
              <Text style={styles.iconBtnText}>{locked ? '🔒' : '🔓'}</Text>
            </TouchableOpacity>
          </View>

          {/* Center play/pause */}
          <TouchableOpacity
            style={styles.playBtn}
            onPress={() => setPaused(p => !p)}>
            <Text style={styles.playBtnText}>{paused ? '▶' : '⏸'}</Text>
          </TouchableOpacity>

          {/* Buffering */}
          {buffering && (
            <View style={styles.bufferOverlay}>
              <Text style={styles.bufferingText}>●●●</Text>
            </View>
          )}

          {/* Bottom controls */}
          <View style={styles.bottomBar}>
            {/* Auto-speed indicator */}
            <TouchableOpacity
              style={[
                styles.autoSpeedBadge,
                autoSpeedOn && styles.autoSpeedBadgeOn,
              ]}
              onPress={() => setShowAutoSpeedPicker(v => !v)}>
              <Text style={styles.autoSpeedBadgeText}>
                {autoSpeedOn ? `⚡ ${autoMultiplier}×` : '⚡ OFF'}
              </Text>
            </TouchableOpacity>

            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatDuration(position)}</Text>
              <Text style={styles.timeSep}> / </Text>
              <Text style={styles.timeText}>{formatDuration(duration)}</Text>
              {savedSeconds > 0 && (
                <Text style={styles.savedText}>  +{savedSeconds}s saved</Text>
              )}
            </View>

            {/* Speed picker toggle */}
            <TouchableOpacity
              style={styles.speedBtn}
              onPress={() => setShowSpeedPicker(v => !v)}>
              <Text style={styles.speedBtnText}>{rate}×</Text>
            </TouchableOpacity>
          </View>

          {/* Scrubber */}
          <View
            style={styles.scrubber}
            {...scrubPan.panHandlers}>
            <View style={styles.scrubberTrack}>
              <View
                style={[
                  styles.scrubberFill,
                  {width: `${duration > 0 ? (position / duration) * 100 : 0}%`},
                ]}
              />
              <View
                style={[
                  styles.scrubberThumb,
                  {left: `${duration > 0 ? (position / duration) * 100 : 0}%`},
                ]}
              />
            </View>
          </View>
        </Animated.View>
      )}

      {/* Manual speed picker */}
      {showSpeedPicker && (
        <View style={styles.picker}>
          <Text style={styles.pickerTitle}>Playback Speed</Text>
          <View style={styles.pickerRow}>
            {MANUAL_SPEED_OPTIONS.map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.pickerOption, rate === s && styles.pickerOptionActive]}
                onPress={() => {
                  setRate(s);
                  setShowSpeedPicker(false);
                }}>
                <Text
                  style={[
                    styles.pickerOptionText,
                    rate === s && styles.pickerOptionTextActive,
                  ]}>
                  {s}×
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Auto-speed picker */}
      {showAutoSpeedPicker && (
        <View style={styles.picker}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Auto-Speed Multiplier</Text>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                autoSpeedOn ? styles.toggleBtnOn : styles.toggleBtnOff,
              ]}
              onPress={() => setAutoSpeedOn(v => !v)}>
              <Text style={styles.toggleBtnText}>
                {autoSpeedOn ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.pickerRow}>
            {AUTO_SPEED_OPTIONS.map(s => (
              <TouchableOpacity
                key={s}
                style={[
                  styles.pickerOption,
                  autoMultiplier === s && styles.pickerOptionActive,
                ]}
                onPress={() => {
                  setAutoMultiplier(s);
                  setShowAutoSpeedPicker(false);
                }}>
                <Text
                  style={[
                    styles.pickerOptionText,
                    autoMultiplier === s && styles.pickerOptionTextActive,
                  ]}>
                  {s}×
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.black},
  controls: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.5)',
    gap: Spacing.sm,
  },
  iconBtn: {
    padding: Spacing.sm,
    minWidth: 40,
    alignItems: 'center',
  },
  iconBtnText: {fontSize: Typography.xl, color: Colors.white},
  videoTitle: {
    flex: 1,
    color: Colors.white,
    fontSize: Typography.md,
    fontWeight: '600',
  },
  playBtn: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnText: {fontSize: 28, color: Colors.white},
  bufferOverlay: {
    position: 'absolute',
    alignSelf: 'center',
    top: '45%',
  },
  bufferingText: {color: Colors.white, fontSize: Typography.xl, letterSpacing: 4},
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.5)',
    gap: Spacing.md,
  },
  autoSpeedBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  autoSpeedBadgeOn: {
    backgroundColor: Colors.accentDim,
    borderColor: Colors.accent,
  },
  autoSpeedBadgeText: {
    color: Colors.accentLight,
    fontSize: Typography.sm,
    fontWeight: '700',
  },
  timeRow: {flexDirection: 'row', alignItems: 'center', flex: 1},
  timeText: {color: Colors.white, fontSize: Typography.sm, fontWeight: '500'},
  timeSep: {color: Colors.textSecondary, fontSize: Typography.sm},
  savedText: {color: Colors.success, fontSize: Typography.xs, fontWeight: '600'},
  speedBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  speedBtnText: {color: Colors.white, fontSize: Typography.sm, fontWeight: '700'},
  scrubber: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  scrubberTrack: {
    height: 3,
    backgroundColor: Colors.border,
    borderRadius: 2,
    position: 'relative',
  },
  scrubberFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 2,
  },
  scrubberThumb: {
    position: 'absolute',
    top: -5,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: Colors.white,
    marginLeft: -6,
  },
  seekLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '40%',
  },
  seekRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '40%',
  },
  subtitleContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    zIndex: 10,
  },
  subtitleTop: {top: Spacing.xxl},
  subtitleBottom: {bottom: Spacing.xxl},
  subtitleBg: {borderRadius: Radius.sm, padding: Spacing.xs},
  subtitleText: {
    color: Colors.white,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 22,
  },
  gestureOverlay: {
    position: 'absolute',
    alignSelf: 'center',
    top: '40%',
    backgroundColor: Colors.overlay,
    borderRadius: Radius.md,
    padding: Spacing.md,
    zIndex: 20,
  },
  gestureOverlayText: {
    color: Colors.white,
    fontSize: Typography.lg,
    fontWeight: '700',
  },
  picker: {
    position: 'absolute',
    bottom: 70,
    left: Spacing.lg,
    right: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    zIndex: 30,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  pickerTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.md,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  pickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  pickerOption: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickerOptionActive: {
    backgroundColor: Colors.accentDim,
    borderColor: Colors.accent,
  },
  pickerOptionText: {
    color: Colors.textSecondary,
    fontSize: Typography.md,
    fontWeight: '600',
  },
  pickerOptionTextActive: {color: Colors.accentLight},
  toggleBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
  },
  toggleBtnOn: {backgroundColor: Colors.accent},
  toggleBtnOff: {backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.border},
  toggleBtnText: {color: Colors.white, fontWeight: '700', fontSize: Typography.sm},
});
