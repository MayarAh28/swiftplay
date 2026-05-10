import React, {useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  RefreshControl,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList, VideoFile} from '../types';
import {useAppStore} from '../store/appStore';
import {FileScannerService} from '../services/FileScannerService';
import VideoCard from '../components/VideoCard';
import {Colors, Spacing, Typography, Radius} from '../utils/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const nav = useNavigation<Nav>();
  const {allFiles, recentFiles, isScanning, setFiles, setScanning, addRecent} =
    useAppStore();

  const scan = useCallback(async () => {
    if (Platform.OS === 'android') {
      await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      );
    }
    setScanning(true);
    const files = await FileScannerService.scanAll();
    files.sort((a, b) => b.modifiedAt - a.modifiedAt);
    setFiles(files);
    setScanning(false);
  }, [setFiles, setScanning]);

  useEffect(() => {
    if (allFiles.length === 0) scan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpen = (file: VideoFile) => {
    addRecent(file);
    nav.navigate('Player', {video: file});
  };

  const header = (
    <View>
      <View style={styles.header}>
        <Text style={styles.appName}>SwiftPlay</Text>
        <TouchableOpacity
          style={styles.browseBtn}
          onPress={() => nav.navigate('FileBrowser')}>
          <Text style={styles.browseBtnText}>Browse</Text>
        </TouchableOpacity>
      </View>

      {recentFiles.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent</Text>
          {recentFiles.slice(0, 3).map(f => (
            <VideoCard key={f.id} file={f} onPress={handleOpen} />
          ))}
        </View>
      )}

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Library</Text>
        <Text style={styles.fileCount}>{allFiles.length} files</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      {isScanning ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.loadingText}>Scanning for videos…</Text>
        </View>
      ) : (
        <FlatList
          data={allFiles}
          keyExtractor={item => item.id}
          renderItem={({item}) => (
            <VideoCard file={item} onPress={handleOpen} />
          )}
          ListHeaderComponent={header}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isScanning}
              onRefresh={scan}
              tintColor={Colors.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📂</Text>
              <Text style={styles.emptyText}>No videos found</Text>
              <Text style={styles.emptyHint}>
                Add video files to your device storage
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.background},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  appName: {
    fontSize: Typography.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  browseBtn: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  browseBtnText: {
    color: Colors.textPrimary,
    fontSize: Typography.sm,
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  fileCount: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
  },
  list: {paddingBottom: Spacing.xxl},
  loading: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md},
  loadingText: {color: Colors.textSecondary, fontSize: Typography.md},
  empty: {alignItems: 'center', paddingTop: 80, gap: Spacing.sm},
  emptyIcon: {fontSize: 48},
  emptyText: {
    color: Colors.textPrimary,
    fontSize: Typography.lg,
    fontWeight: '600',
  },
  emptyHint: {color: Colors.textSecondary, fontSize: Typography.md},
});
