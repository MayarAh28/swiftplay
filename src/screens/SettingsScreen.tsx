import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
} from 'react-native';
import {useAppStore} from '../store/appStore';
import {AppSettings} from '../types';
import {Colors, Spacing, Typography, Radius, AUTO_SPEED_OPTIONS, MANUAL_SPEED_OPTIONS} from '../utils/theme';

export default function SettingsScreen() {
  const {settings, updateSetting} = useAppStore();

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) =>
    updateSetting(key, value);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Settings</Text>

      {/* Auto-Speed */}
      <SectionHeader title="Auto-Speed" />
      <SettingRow
        label="Enable Auto-Speed"
        description="Speeds up silent / music-only segments automatically">
        <Switch
          value={settings.autoSpeedEnabled}
          onValueChange={v => update('autoSpeedEnabled', v)}
          trackColor={{true: Colors.accent, false: Colors.border}}
          thumbColor={Colors.white}
        />
      </SettingRow>

      <SettingRow label="Speed Multiplier" description="Applied to non-speech segments">
        <View style={styles.optionRow}>
          {AUTO_SPEED_OPTIONS.map(s => (
            <TouchableOpacity
              key={s}
              style={[
                styles.optionBtn,
                settings.autoSpeedMultiplier === s && styles.optionBtnActive,
              ]}
              onPress={() => update('autoSpeedMultiplier', s)}>
              <Text
                style={[
                  styles.optionBtnText,
                  settings.autoSpeedMultiplier === s && styles.optionBtnTextActive,
                ]}>
                {s}×
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </SettingRow>

      {/* Playback */}
      <SectionHeader title="Playback" />
      <SettingRow label="Default Speed" description="Manual speed when auto-speed is off">
        <View style={styles.optionRow}>
          {MANUAL_SPEED_OPTIONS.map(s => (
            <TouchableOpacity
              key={s}
              style={[
                styles.optionBtn,
                settings.manualSpeed === s && styles.optionBtnActive,
              ]}
              onPress={() => update('manualSpeed', s)}>
              <Text
                style={[
                  styles.optionBtnText,
                  settings.manualSpeed === s && styles.optionBtnTextActive,
                ]}>
                {s}×
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </SettingRow>

      <SettingRow label="Default Zoom">
        <View style={styles.optionRow}>
          {(['fit', 'fill', 'crop'] as const).map(mode => (
            <TouchableOpacity
              key={mode}
              style={[
                styles.optionBtn,
                settings.defaultZoomMode === mode && styles.optionBtnActive,
              ]}
              onPress={() => update('defaultZoomMode', mode)}>
              <Text
                style={[
                  styles.optionBtnText,
                  settings.defaultZoomMode === mode && styles.optionBtnTextActive,
                ]}>
                {mode}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </SettingRow>

      {/* Gestures */}
      <SectionHeader title="Controls" />
      <SettingRow
        label="Gestures"
        description="Swipe to control volume and brightness">
        <Switch
          value={settings.gesturesEnabled}
          onValueChange={v => update('gesturesEnabled', v)}
          trackColor={{true: Colors.accent, false: Colors.border}}
          thumbColor={Colors.white}
        />
      </SettingRow>

      {/* Subtitles */}
      <SectionHeader title="Subtitles" />
      <SettingRow label="Font Size">
        <View style={styles.optionRow}>
          {[12, 14, 16, 20, 24].map(size => (
            <TouchableOpacity
              key={size}
              style={[
                styles.optionBtn,
                settings.subtitleFontSize === size && styles.optionBtnActive,
              ]}
              onPress={() => update('subtitleFontSize', size)}>
              <Text
                style={[
                  styles.optionBtnText,
                  settings.subtitleFontSize === size && styles.optionBtnTextActive,
                ]}>
                {size}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </SettingRow>

      <SettingRow label="Position">
        <View style={styles.optionRow}>
          {(['bottom', 'top'] as const).map(pos => (
            <TouchableOpacity
              key={pos}
              style={[
                styles.optionBtn,
                settings.subtitlePosition === pos && styles.optionBtnActive,
              ]}
              onPress={() => update('subtitlePosition', pos)}>
              <Text
                style={[
                  styles.optionBtnText,
                  settings.subtitlePosition === pos && styles.optionBtnTextActive,
                ]}>
                {pos}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </SettingRow>

      <SettingRow label="Background Opacity">
        <View style={styles.optionRow}>
          {[0, 0.3, 0.6, 0.85, 1].map(op => (
            <TouchableOpacity
              key={op}
              style={[
                styles.optionBtn,
                settings.subtitleBgOpacity === op && styles.optionBtnActive,
              ]}
              onPress={() => update('subtitleBgOpacity', op)}>
              <Text
                style={[
                  styles.optionBtnText,
                  settings.subtitleBgOpacity === op && styles.optionBtnTextActive,
                ]}>
                {Math.round(op * 100)}%
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </SettingRow>
    </ScrollView>
  );
}

function SectionHeader({title}: {title: string}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{title}</Text>
    </View>
  );
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowMeta}>
        <Text style={styles.rowLabel}>{label}</Text>
        {description && (
          <Text style={styles.rowDescription}>{description}</Text>
        )}
      </View>
      <View style={styles.rowControl}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.background},
  content: {paddingBottom: Spacing.xxl},
  screenTitle: {
    fontSize: Typography.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  sectionHeader: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    marginBottom: 1,
  },
  sectionHeaderText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.md,
  },
  rowMeta: {flex: 1},
  rowLabel: {
    color: Colors.textPrimary,
    fontSize: Typography.md,
    fontWeight: '500',
    marginBottom: 2,
  },
  rowDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.xs,
    lineHeight: 16,
  },
  rowControl: {alignItems: 'flex-end'},
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'flex-end',
  },
  optionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionBtnActive: {
    backgroundColor: Colors.accentDim,
    borderColor: Colors.accent,
  },
  optionBtnText: {
    color: Colors.textSecondary,
    fontSize: Typography.xs,
    fontWeight: '600',
  },
  optionBtnTextActive: {color: Colors.accentLight},
});
