import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList, VideoFile} from '../types';
import {useAppStore} from '../store/appStore';
import VideoCard from '../components/VideoCard';
import {Colors, Spacing, Typography, Radius} from '../utils/theme';
import {formatFileSize} from '../utils/helpers';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type SortKey = 'name' | 'date' | 'size' | 'duration';

export default function FileBrowserScreen() {
  const nav = useNavigation<Nav>();
  const {allFiles, addRecent} = useAppStore();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('date');
  const [loading] = useState(false);

  const filtered = allFiles
    .filter(f =>
      f.displayName.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => {
      if (sort === 'name') return a.displayName.localeCompare(b.displayName);
      if (sort === 'date') return b.modifiedAt - a.modifiedAt;
      if (sort === 'size') return b.size - a.size;
      if (sort === 'duration') return b.duration - a.duration;
      return 0;
    });

  const handleOpen = (file: VideoFile) => {
    addRecent(file);
    nav.navigate('Player', {video: file});
  };

  const SORT_OPTIONS: {key: SortKey; label: string}[] = [
    {key: 'date', label: 'Date'},
    {key: 'name', label: 'Name'},
    {key: 'size', label: 'Size'},
    {key: 'duration', label: 'Duration'},
  ];

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Browse</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.search}
          placeholder="Search videos…"
          placeholderTextColor={Colors.textDisabled}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
        />
      </View>

      <View style={styles.sortRow}>
        {SORT_OPTIONS.map(opt => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.sortBtn, sort === opt.key && styles.sortBtnActive]}
            onPress={() => setSort(opt.key)}>
            <Text
              style={[
                styles.sortBtnText,
                sort === opt.key && styles.sortBtnTextActive,
              ]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator
          style={{flex: 1}}
          size="large"
          color={Colors.accent}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({item}) => (
            <VideoCard file={item} onPress={handleOpen} />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No results</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.background},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  backBtn: {padding: Spacing.xs},
  backText: {color: Colors.textPrimary, fontSize: Typography.xl},
  title: {
    fontSize: Typography.xl,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  searchRow: {paddingHorizontal: Spacing.lg, marginBottom: Spacing.md},
  search: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    color: Colors.textPrimary,
    fontSize: Typography.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sortBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortBtnActive: {
    backgroundColor: Colors.accentDim,
    borderColor: Colors.accent,
  },
  sortBtnText: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
    fontWeight: '500',
  },
  sortBtnTextActive: {color: Colors.accentLight},
  list: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  empty: {flex: 1, alignItems: 'center', paddingTop: 60},
  emptyText: {color: Colors.textSecondary, fontSize: Typography.md},
});

void formatFileSize; // used in future thumbnail
