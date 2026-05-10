import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import {VideoFile} from '../types';
import {formatDuration, formatFileSize} from '../utils/helpers';
import {Colors, Spacing, Typography, Radius} from '../utils/theme';

interface Props {
  file: VideoFile;
  onPress: (file: VideoFile) => void;
  showSize?: boolean;
}

export default function VideoCard({file, onPress, showSize = true}: Props) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(file)}
      activeOpacity={0.75}>
      <View style={styles.thumb}>
        {file.thumbnail ? (
          <Image source={{uri: `file://${file.thumbnail}`}} style={styles.thumbImg} />
        ) : (
          <View style={styles.thumbPlaceholder}>
            <Text style={styles.thumbIcon}>▶</Text>
          </View>
        )}
        {file.duration > 0 && (
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>{formatDuration(file.duration)}</Text>
          </View>
        )}
        {file.hasSubtitle && (
          <View style={styles.subBadge}>
            <Text style={styles.subBadgeText}>CC</Text>
          </View>
        )}
      </View>

      <View style={styles.meta}>
        <Text style={styles.title} numberOfLines={2}>
          {file.displayName}
        </Text>
        {showSize && (
          <Text style={styles.detail}>{formatFileSize(file.size)}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  thumb: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: Colors.surfaceAlt,
    position: 'relative',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  thumbPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbIcon: {
    fontSize: 28,
    color: Colors.textDisabled,
  },
  durationBadge: {
    position: 'absolute',
    bottom: Spacing.xs,
    right: Spacing.xs,
    backgroundColor: Colors.overlay,
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  durationText: {
    color: Colors.white,
    fontSize: Typography.xs,
    fontWeight: '600',
  },
  subBadge: {
    position: 'absolute',
    top: Spacing.xs,
    right: Spacing.xs,
    backgroundColor: Colors.accentDim,
    borderRadius: Radius.sm,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  subBadgeText: {
    color: Colors.accentLight,
    fontSize: Typography.xs,
    fontWeight: '700',
  },
  meta: {
    padding: Spacing.md,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.md,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  detail: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
  },
});
