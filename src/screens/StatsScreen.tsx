import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {DatabaseService} from '../services/DatabaseService';
import {DailyStat, VideoStat} from '../types';
import {formatSaved} from '../utils/helpers';
import {Colors, Spacing, Typography, Radius} from '../utils/theme';
import dayjs from 'dayjs';

export default function StatsScreen() {
  const [dailyStats, setDailyStats] = useState<DailyStat[]>([]);
  const [videoStats, setVideoStats] = useState<VideoStat[]>([]);
  const [totalSaved, setTotalSaved] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [daily, videos, total] = await Promise.all([
        DatabaseService.getDailyStats(30),
        DatabaseService.getVideoStats(10),
        DatabaseService.getTotalSaved(),
      ]);
      setDailyStats(daily);
      setVideoStats(videos);
      setTotalSaved(total);
      setLoading(false);
    };
    load();
  }, []);

  const maxSaved = Math.max(...dailyStats.map(d => d.savedSeconds), 1);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Your Stats</Text>

      {/* Hero total */}
      <View style={styles.heroCard}>
        <Text style={styles.heroEmoji}>⚡</Text>
        <Text style={styles.heroValue}>{formatSaved(totalSaved)}</Text>
        <Text style={styles.heroLabel}>Total Time Saved</Text>
      </View>

      {/* 30-day bar chart */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Last 30 Days</Text>
        {dailyStats.length === 0 ? (
          <Text style={styles.emptyText}>No data yet — watch some videos!</Text>
        ) : (
          <View style={styles.chart}>
            {dailyStats.map(d => (
              <View key={d.date} style={styles.barGroup}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {height: `${(d.savedSeconds / maxSaved) * 100}%`},
                    ]}
                  />
                </View>
                <Text style={styles.barLabel}>
                  {dayjs(d.date).format('D')}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Per-video breakdown */}
      {videoStats.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>By Video</Text>
          {videoStats.map(v => (
            <View key={v.videoId} style={styles.videoRow}>
              <View style={styles.videoMeta}>
                <Text style={styles.videoName} numberOfLines={1}>
                  {v.videoName}
                </Text>
                <Text style={styles.videoDetail}>
                  {dayjs(v.lastWatched).fromNow()} · {Math.round(v.autoSpeedRatio * 100)}% auto-sped
                </Text>
              </View>
              <View style={styles.videoSaved}>
                <Text style={styles.videoSavedValue}>
                  {formatSaved(v.totalSavedSeconds)}
                </Text>
                <Text style={styles.videoSavedLabel}>saved</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.background},
  content: {padding: Spacing.lg, paddingBottom: Spacing.xxl},
  loading: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  screenTitle: {
    fontSize: Typography.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  heroCard: {
    backgroundColor: Colors.accentDim,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.accent,
    marginBottom: Spacing.xl,
  },
  heroEmoji: {fontSize: 40, marginBottom: Spacing.sm},
  heroValue: {
    fontSize: Typography.h1,
    fontWeight: '900',
    color: Colors.accentLight,
    marginBottom: Spacing.xs,
  },
  heroLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.md,
    fontWeight: '500',
  },
  section: {marginBottom: Spacing.xl},
  sectionTitle: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  emptyText: {color: Colors.textSecondary, fontSize: Typography.md},
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    gap: 3,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  barGroup: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    gap: 4,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 2,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    backgroundColor: Colors.accent,
    borderRadius: 2,
    width: '100%',
    minHeight: 2,
  },
  barLabel: {
    fontSize: 7,
    color: Colors.textDisabled,
  },
  videoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  videoMeta: {flex: 1},
  videoName: {
    color: Colors.textPrimary,
    fontSize: Typography.md,
    fontWeight: '600',
    marginBottom: 2,
  },
  videoDetail: {color: Colors.textSecondary, fontSize: Typography.xs},
  videoSaved: {alignItems: 'center'},
  videoSavedValue: {
    color: Colors.accentLight,
    fontSize: Typography.lg,
    fontWeight: '800',
  },
  videoSavedLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.xs,
    textTransform: 'uppercase',
  },
});
