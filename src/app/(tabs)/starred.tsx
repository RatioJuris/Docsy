import BottomSheet from '@gorhom/bottom-sheet';
import { BlurView } from 'expo-blur';
import React, { useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FileInspectorSheet } from '@/components/sheets/FileInspectorSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { FileRow } from '@/components/ui/FileRow';
import { SearchHeader } from '@/components/ui/SearchHeader';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile } from '@/types/file';

export default function StarredScreen() {
  const insets = useSafeAreaInsets();
  const { starredFiles, palette, refreshLibrary, openFile } = useDocsy();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [inspectedFile, setInspectedFile] = useState<DocsyFile | null>(null);
  const inspectorRef = useRef<BottomSheet>(null);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const compactStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [24, 52], [0, 1], Extrapolation.CLAMP),
  }));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return starredFiles;
    return starredFiles.filter((f) => f.name.toLowerCase().includes(q));
  }, [starredFiles, query]);

  const topBarHeight = insets.top + 44;

  return (
    <View style={[styles.container, { backgroundColor: palette.groupedBackground }]}>
      <View style={[styles.stickyHeader, { height: topBarHeight, paddingTop: insets.top }]}>
        <BlurView
          intensity={85}
          tint={palette.blurTint}
          experimentalBlurMethod="dimezisBlurView"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: palette.isDark
                ? 'rgba(20, 20, 22, 0.78)'
                : 'rgba(242, 242, 247, 0.82)',
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: palette.separator,
            },
          ]}
        />
        <View style={styles.navBarRow}>
          <Animated.Text style={[styles.compactTitle, { color: palette.textPrimary }, compactStyle]}>
            Starred
          </Animated.Text>
        </View>
      </View>

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: topBarHeight + 4,
          paddingBottom: insets.bottom + 96,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshLibrary();
              setRefreshing(false);
            }}
            tintColor={palette.accent}
            progressViewOffset={topBarHeight}
          />
        }
      >
        <Text style={[styles.largeTitle, { color: palette.textPrimary }]}>Starred</Text>
        <View style={styles.searchWrap}>
          <SearchHeader value={query} onChangeText={setQuery} placeholder="Search starred files" />
        </View>

        {filtered.length === 0 ? (
          <EmptyState
            sfSymbol="star"
            title="No Starred Files"
            message="Long-press any file and choose Star—or tap the star icon inside the reader—to bookmark it here."
          />
        ) : (
          <View style={[styles.groupedCard, { borderColor: palette.separator }]}>
            {filtered.map((file, idx) => (
              <FileRow
                key={file.id}
                file={file}
                isFirst={idx === 0}
                isLast={idx === filtered.length - 1}
                onPress={openFile}
                onInspect={(f) => {
                  setInspectedFile(f);
                  inspectorRef.current?.snapToIndex(0);
                }}
              />
            ))}
          </View>
        )}
      </Animated.ScrollView>

      <FileInspectorSheet ref={inspectorRef} file={inspectedFile} stats={null} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    justifyContent: 'flex-end',
  },
  navBarRow: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactTitle: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  largeTitle: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: 0.3,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
  },
  searchWrap: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  groupedCard: {
    marginHorizontal: 16,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
