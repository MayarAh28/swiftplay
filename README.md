# SwiftPlay

A React Native video player that automatically speeds up silent and music-only segments to save you time.

## Features

- **Auto-Speed** — VAD-based detection accelerates silences and music-only segments (ON by default, configurable x1.25–x3)
- **Smart subtitle sync** — subtitle timing auto-adjusts when auto-speed is active
- **Gesture controls** — swipe left/right halves for brightness/volume
- **Picture-in-Picture** — background playback with auto-speed continuing
- **Time Saved analytics** — per-session and all-time stats stored locally
- **Full player controls** — seek scrubber, manual speed, zoom modes, subtitle settings

## Stack

| Concern | Library |
|---|---|
| Framework | React Native 0.73 |
| Navigation | React Navigation v6 |
| Video | react-native-video |
| State | Zustand |
| Database | react-native-sqlite-storage |
| Gestures | react-native-gesture-handler |
| Orientation | react-native-orientation-locker |
| System controls | react-native-system-setting |
| Subtitles | Custom SRT/VTT/ASS parser |

## Setup

### Prerequisites

- Node.js ≥ 18
- React Native CLI environment
- Xcode (iOS) or Android Studio (Android)

### Install

```bash
npm install
```

### iOS

```bash
cd ios && pod install && cd ..
npx react-native run-ios
```

### Android

```bash
npx react-native run-android
```

### Android permissions

Add to `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />
<uses-permission android:name="android.permission.WRITE_SETTINGS" />
<uses-permission android:name="android.permission.PICTURE_IN_PICTURE" />
```

### iOS permissions

Add to `ios/swiftplay/Info.plist`:

```xml
<key>NSMicrophoneUsageDescription</key>
<string>Used for on-device audio analysis to detect speech segments</string>
```

## Architecture

```
src/
├── screens/
│   ├── HomeScreen.tsx          # Library + recent files
│   ├── FileBrowserScreen.tsx   # Search + sort + browse
│   ├── PlayerScreen.tsx        # Core player with auto-speed
│   ├── PostPlayScreen.tsx      # Session summary card
│   ├── StatsScreen.tsx         # Analytics dashboard
│   └── SettingsScreen.tsx      # App preferences
├── services/
│   ├── VADService.ts           # Voice Activity Detection + segment classification
│   ├── SubtitleService.ts      # SRT / VTT / ASS parser + speed-aware sync
│   ├── FileScannerService.ts   # Device file discovery
│   └── DatabaseService.ts      # SQLite analytics storage
├── store/
│   └── appStore.ts             # Zustand global state + AsyncStorage persistence
├── navigation/
│   └── RootNavigator.tsx       # Stack + Tab navigators
├── components/
│   ├── VideoCard.tsx           # File list item
│   └── TabIcon.tsx             # SVG tab bar icons
├── types/
│   └── index.ts                # All TypeScript interfaces
└── utils/
    ├── theme.ts                # Design tokens + constants
    └── helpers.ts              # Formatting + utility functions
```

## VAD Strategy

The auto-speed feature uses a two-layer detection approach:

1. **Primary**: WebRTC VAD native module (`react-native-webrtc-vad`) if installed — per-frame speech detection, low latency.
2. **Fallback**: RMS energy analysis + music heuristic (coefficient of variation) — runs entirely in JS on audio PCM samples from the decoder.

Segments are classified as `speech | silence | music`. Only `speech` segments play at 1x; all others play at the configured multiplier (default x2).

## Subtitle Sync

When auto-speed is active, the real-time timeline is compressed. The `SubtitleService.adjustForAutoSpeed()` method recalculates all cue start/end timestamps by tracking the cumulative time delta across applied speed segments, keeping subtitles in sync with compressed playback.

## Local-First Data

All data stays on device:
- **Settings** — AsyncStorage (JSON)
- **Analytics** — SQLite (`swiftplay.db`) via `react-native-sqlite-storage`
- **Videos** — never copied, read in-place via `file://` URI
# swiftplay
