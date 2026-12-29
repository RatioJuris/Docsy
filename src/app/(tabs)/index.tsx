import BottomSheet from '@gorhom/bottom-sheet';
import { BlurView } from 'expo-blur';
import React, { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FileInspectorSheet } from '@/components/sheets/FileInspectorSheet';
import { AppIcon } from '@/components/ui/AppIcon';
import { EmptyState } from '@/components/ui/EmptyState';
import { FileRow } from '@/components/ui/FileRow';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchHeader } from '@/components/ui/SearchHeader';
import { getFileDescriptor } from '@/constants/fileTypes';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile, FilterCategory } from '@/types/file';

export default function BrowseScreen() {
  const insets = useSafeAreaInsets();
  const { files, palette, refreshLibrary, importFromPicker, openFile } = useDocsy();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FilterCategory>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [inspectedFile, setInspectedFile] = useState<DocsyFile | null>(null);
  const inspectorRef = useRef<BottomSheet>(null);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const compactTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [24, 52], [0, 1], Extrapolation.CLAMP),
  }));

  const largeTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 36], [1, 0], Extrapolation.CLAMP),
    transform: [
      {
        scale: interpolate(scrollY.value, [-60, 0], [1.08, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter((file) => {
      const descriptor = getFileDescriptor(file.extension || file.name);
      if (category !== 'all' && descriptor.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        file.name.toLowerCase().includes(q) ||
        file.extension.toLowerCase().includes(q) ||
        descriptor.label.toLowerCase().includes(q)
      );
    });
  }, [files, category, query]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLibrary();
    setRefreshing(false);
  };

  const handleInspect = (file: DocsyFile) => {
    setInspectedFile(file);
    inspectorRef.current?.snapToIndex(0);
  };

  const topBarHeight = insets.top + 44;

  return (
    <View style={[styles.container, { backgroundColor: palette.groupedBackground }]}>
      {/* Translucent Collapsible Navigation Header */}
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
          <View style={styles.navSide} />
          <Animated.Text
            style={[styles.compactTitle, { color: palette.textPrimary }, compactTitleStyle]}
          >
            Docsy
          </Animated.Text>
          <View style={[styles.navSide, { alignItems: 'flex-end' }]}>
            <Pressable
              onPress={importFromPicker}
              hitSlop={10}
              style={({ pressed }) => [styles.importBtn, { opacity: pressed ? 0.55 : 1 }]}
            >
              <AppIcon sfSymbol="plus" size={20} color={palette.accent} weight="semibold" />
            </Pressable>
          </View>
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
            onRefresh={handleRefresh}
            tintColor={palette.accent}
            progressViewOffset={topBarHeight}
          />
        }
      >
        {/* Collapsible Large Title */}
        <Animated.View style={[styles.largeTitleWrap, largeTitleStyle]}>
          <Text style={[styles.largeTitle, { color: palette.textPrimary }]}>Docsy</Text>
          <Pressable
            onPress={importFromPicker}
            style={[styles.openPill, { backgroundColor: palette.tintPill }]}
          >
            <AppIcon sfSymbol="plus" size={14} color={palette.accent} weight="semibold" />
            <Text style={[styles.openPillText, { color: palette.accent }]}>Open File</Text>
          </Pressable>
        </Animated.View>

        {/* Native Search Bar */}
        <View style={styles.searchWrap}>
          <SearchHeader value={query} onChangeText={setQuery} />
        </View>

        {/* Horizontal Filter Pills */}
        <FilterPills selected={category} onSelect={setCategory} />

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
            {category === 'all' ? 'ON THIS DEVICE' : category.toUpperCase()} · {filteredFiles.length}
          </Text>
        </View>

        {/* Inset Grouped File List */}
        {filteredFiles.length === 0 ? (
          <EmptyState
            sfSymbol="doc.text.magnifyingglass"
            title="No Matching Files"
            message="Tap + to import any document, code file, PDF, or archive. Even unknown extensions open smoothly."
          />
        ) : (
          <View style={[styles.groupedCard, { borderColor: palette.separator }]}>
            {filteredFiles.map((file, idx) => (
              <FileRow
                key={file.id}
                file={file}
                isFirst={idx === 0}
                isLast={idx === filteredFiles.length - 1}
                onPress={openFile}
                onInspect={handleInspect}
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
  container: {
    flex: 1,
  },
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
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navSide: {
    width: 60,
  },
  compactTitle: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  importBtn: {
    padding: 4,
  },
  largeTitleWrap: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  largeTitle: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  openPillText: {
    fontSize: 14,
    fontWeight: '600',
  },
  searchWrap: {
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  groupedCard: {
    marginHorizontal: 16,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
