import {create} from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AppSettings, VideoFile} from '../types';

const SETTINGS_KEY = '@swiftplay/settings';

const DEFAULT_SETTINGS: AppSettings = {
  autoSpeedEnabled: true,
  autoSpeedMultiplier: 2,
  manualSpeed: 1,
  subtitleFontSize: 16,
  subtitlePosition: 'bottom',
  subtitleBgOpacity: 0.6,
  gesturesEnabled: true,
  defaultZoomMode: 'fit',
};

interface AppStore {
  settings: AppSettings;
  recentFiles: VideoFile[];
  allFiles: VideoFile[];
  isScanning: boolean;

  initSettings: () => Promise<void>;
  updateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) => Promise<void>;
  setFiles: (files: VideoFile[]) => void;
  addRecent: (file: VideoFile) => void;
  setScanning: (v: boolean) => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  recentFiles: [],
  allFiles: [],
  isScanning: false,

  async initSettings() {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<AppSettings>;
        set({settings: {...DEFAULT_SETTINGS, ...saved}});
      }
    } catch {
      // keep defaults
    }
  },

  async updateSetting(key, value) {
    const next = {...get().settings, [key]: value};
    set({settings: next});
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {}
  },

  setFiles(files) {
    set({allFiles: files});
  },

  addRecent(file) {
    set(state => {
      const filtered = state.recentFiles.filter(f => f.id !== file.id);
      return {recentFiles: [file, ...filtered].slice(0, 20)};
    });
  },

  setScanning(v) {
    set({isScanning: v});
  },
}));
