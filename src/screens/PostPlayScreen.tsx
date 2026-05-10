import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import {RootStackParamList} from '../types';
import {formatSaved, formatDuration} from '../utils/helpers';
import {Colors, Spacing, Typography, Radius} from '../utils/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'PostPlay'>;

export default function PostPlayScreen() {
  const nav = useNavigation<Nav>();
  const route = useRoute<Route>();
  const {session, videoName} = route.params;

  const savedMin = Math.round(session.savedDuration / 60 * 10) / 10;
  const watchedMin = Math.round(session.watchedDuration / 60 * 10) / 10;
  const pctSaved =
    session.watchedDuration > 0
      ? Math.round((session.savedDuration / session.watchedDuration) * 100)
      : 0;

  return (
    <LinearGradient
      colors={[Colors.background, Colors.surface]}
      style={styles.root}>
      <View style={styles.card}>
        <Text style={styles.emoji}>⚡</Text>
        <Text style={styles.headline}>Session Complete</Text>
        <Text style={styles.videoName} numberOfLines={2}>{videoName}</Text>

        <View style={styles.statsGrid}>
          <StatBox
            label="Time Saved"
            value={formatSaved(session.savedDuration)}
            accent
          />
          <StatBox label="Watch Time" value={`${watchedMin}m`} />
          <StatBox label="Time Compressed" value={`${pctSaved}%`} />
          <StatBox
            label="Auto-Speed"
            value={session.autoSpeedEnabled ? 'Active' : 'Off'}
          />
        </View>

        {session.savedDuration > 60 && (
          <View style={styles.highlight}>
            <Text style={styles.highlightText}>
              You saved {savedMin} minutes — that's{' '}
              {Math.round(savedMin / 1.5)} fewer coffee breaks ☕
            </Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => nav.navigate('MainTabs')}>
          <Text style={styles.btnPrimaryText}>Back to Library</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btnSecondary}
          onPress={() => nav.navigate('Stats')}>
          <Text style={styles.btnSecondaryText}>View All Stats</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

function StatBox({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <View style={[styles.statBox, accent && styles.statBoxAccent]}>
      <Text style={[styles.statValue, accent && styles.statValueAccent]}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xl,
  },
  emoji: {fontSize: 48, marginBottom: Spacing.md},
  headline: {
    fontSize: Typography.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  videoName: {
    fontSize: Typography.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    justifyContent: 'center',
    width: '100%',
    marginBottom: Spacing.lg,
  },
  statBox: {
    width: '45%',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statBoxAccent: {
    backgroundColor: Colors.accentDim,
    borderColor: Colors.accent,
  },
  statValue: {
    fontSize: Typography.xl,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  statValueAccent: {color: Colors.accentLight},
  statLabel: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  highlight: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
  },
  highlightText: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
    lineHeight: 20,
  },
  actions: {width: '100%', gap: Spacing.md},
  btnPrimary: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: Colors.white,
    fontSize: Typography.base,
    fontWeight: '700',
  },
  btnSecondary: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: Colors.textSecondary,
    fontSize: Typography.base,
    fontWeight: '600',
  },
});

void formatDuration;
