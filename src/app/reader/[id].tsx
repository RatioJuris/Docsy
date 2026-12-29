import BottomSheet from '@gorhom/bottom-sheet';
import { BlurView } from 'expo-blur';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ImageReader } from '@/components/readers/ImageReader';
import { OfficeWebReader, OfficeWebReaderHandle } from '@/components/readers/OfficeWebReader';
import { PdfReader } from '@/components/readers/PdfReader';
import { TextCodeReader, TextCodeReaderHandle } from '@/components/readers/TextCodeReader';
import { VideoReader } from '@/components/readers/VideoReader';
import { ZipArchiveReader } from '@/components/readers/ZipArchiveReader';
import { FileInspectorSheet } from '@/components/sheets/FileInspectorSheet';
import { ReadingPreferencesSheet } from '@/components/sheets/ReadingPreferencesSheet';
import { AppIcon } from '@/components/ui/AppIcon';
import { getFileDescriptor } from '@/constants/fileTypes';
import { formatBytes } from '@/services/chunkedFileReader';
import { printFile } from '@/services/printService';
import { useDocsy } from '@/store/DocsyContext';
import { EncodingType, FileInspectorStats, ReaderKind } from '@/types/file';

export default function UnifiedReaderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id: string;
    kind?: ReaderKind;
    encoding?: EncodingType;
    forcedText?: string;
  }>();

  const { getFileById, palette, preferences, updatePreferences, toggleStar, shareFile } =
    useDocsy();

  const file = getFileById(params.id);

  const prefsSheetRef = useRef<BottomSheet>(null);
  const inspectorSheetRef = useRef<BottomSheet>(null);
  const textReaderRef = useRef<TextCodeReaderHandle>(null);
  const webReaderRef = useRef<OfficeWebReaderHandle>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchTotal, setMatchTotal] = useState(0);
  const [activeMatchIndex, setActiveMatchIndex] = useState(-1);
  const [inspectorStats, setInspectorStats] = useState<Partial<FileInspectorStats>>({});
  const [copiedText, setCopiedText] = useState(false);

  const handleCopyText = async () => {
    const content = textReaderRef.current?.getLoadedText();
    if (!content) return;
    await Clipboard.setStringAsync(content);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 1800);
  };

  const effectiveKind: ReaderKind = useMemo(() => {
    if (params.kind) return params.kind;
    if (!file) return 'text';
    return getFileDescriptor(file.extension || file.name).kind;
  }, [params.kind, file]);

  const isMarkdown = effectiveKind === 'markdown';
  const showTextMode =
    effectiveKind === 'text' || (isMarkdown && preferences.markdownRawMode);
  const supportsInDocSearch =
    showTextMode || effectiveKind === 'office' || isMarkdown || effectiveKind === 'zip';

  const handleStatsUpdated = useCallback((stats: Partial<FileInspectorStats>) => {
    setInspectorStats((prev) => ({ ...prev, ...stats }));
  }, []);

  const handleSearchMatchesUpdated = useCallback((total: number, active: number) => {
    setMatchTotal(total);
    setActiveMatchIndex(active);
  }, []);

  const stepMatch = (delta: number) => {
    if (matchTotal === 0) return;
    Haptics.selectionAsync().catch(() => {});
    const nextIdx =
      (((activeMatchIndex < 0 ? 0 : activeMatchIndex) + delta) % matchTotal + matchTotal) %
      matchTotal;
    setActiveMatchIndex(nextIdx);
    if (showTextMode) {
      textReaderRef.current?.jumpToMatch(nextIdx);
    } else if (effectiveKind === 'office' || isMarkdown) {
      webReaderRef.current?.jumpToMatch(nextIdx);
    }
  };

  if (!file) {
    return (
      <View style={[styles.missingContainer, { backgroundColor: palette.background }]}>
        <Text style={[styles.missingTitle, { color: palette.textPrimary }]}>
          File Not Found
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtnPill, { backgroundColor: palette.accent }]}
        >
          <Text style={styles.backBtnPillText}>Return to Library</Text>
        </Pressable>
      </View>
    );
  }

  const descriptor = getFileDescriptor(file.extension || file.name);
  const mergedStats: Partial<FileInspectorStats> = {
    fileTypeLabel: descriptor.label,
    extension: file.extension,
    exactSizeBytes: file.size,
    encoding: params.encoding ?? 'UTF-8',
    path: file.uri,
    modifiedAt: file.modifiedAt,
    ...inspectorStats,
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {/* Translucent iOS Navigation & Reader Toolbar */}
      <BlurView
        intensity={88}
        tint={palette.blurTint}
        experimentalBlurMethod="dimezisBlurView"
        style={[
          styles.headerBlur,
          {
            paddingTop: insets.top,
            backgroundColor: palette.isDark
              ? 'rgba(20, 20, 22, 0.82)'
              : 'rgba(255, 255, 255, 0.82)',
            borderBottomColor: palette.separator,
          },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.5 : 1 }]}
          >
            <AppIcon sfSymbol="chevron.left" size={20} color={palette.accent} weight="semibold" />
            <Text style={[styles.backText, { color: palette.accent }]}>Back</Text>
          </Pressable>

          <View style={styles.titleCenter}>
            <Text numberOfLines={1} style={[styles.docTitle, { color: palette.textPrimary }]}>
              {file.name}
            </Text>
            <Text numberOfLines={1} style={[styles.docSub, { color: palette.textSecondary }]}>
              {formatBytes(file.size)} · {mergedStats.encoding}
            </Text>
          </View>

          <View style={styles.toolbarActions}>
            {supportsInDocSearch && (
              <Pressable
                onPress={() => {
                  setSearchOpen((open) => {
                    if (open) setSearchQuery('');
                    return !open;
                  });
                }}
                hitSlop={8}
                style={[
                  styles.toolBtn,
                  searchOpen && { backgroundColor: palette.tintPill, borderRadius: 8 },
                ]}
              >
                <AppIcon
                  sfSymbol="magnifyingglass"
                  size={18}
                  color={searchOpen ? palette.accent : palette.textPrimary}
                />
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                prefsSheetRef.current?.snapToIndex(0);
              }}
              hitSlop={8}
              style={styles.toolBtn}
            >
              <Text style={[styles.aaLabel, { color: palette.textPrimary }]}>Aa</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                inspectorSheetRef.current?.snapToIndex(0);
              }}
              hitSlop={8}
              style={styles.toolBtn}
            >
              <AppIcon sfSymbol="info.circle" size={19} color={palette.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Expandable In-Document Search Bar */}
        {searchOpen && (
          <View style={[styles.findBar, { borderTopColor: palette.separator }]}>
            <View style={[styles.findInputBox, { backgroundColor: palette.tintPill }]}>
              <AppIcon sfSymbol="magnifyingglass" size={14} color={palette.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={(t) => {
                  setSearchQuery(t);
                  setActiveMatchIndex(0);
                }}
                placeholder={
                  effectiveKind === 'zip' ? 'Filter files in archive...' : 'Find in file...'
                }
                placeholderTextColor={palette.textSecondary}
                autoFocus
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.findInput, { color: palette.textPrimary }]}
              />
              {searchQuery.length > 0 && effectiveKind !== 'zip' && (
                <Text style={[styles.matchCount, { color: palette.textSecondary }]}>
                  {matchTotal === 0 ? '0' : `${activeMatchIndex + 1}/${matchTotal}`}
                </Text>
              )}
            </View>

            {effectiveKind !== 'zip' && (
              <View style={styles.findNavGroup}>
                <Pressable
                  onPress={() => stepMatch(-1)}
                  disabled={matchTotal === 0}
                  style={[styles.findNavBtn, { opacity: matchTotal === 0 ? 0.35 : 1 }]}
                >
                  <AppIcon sfSymbol="chevron.up" size={16} color={palette.accent} weight="semibold" />
                </Pressable>
                <Pressable
                  onPress={() => stepMatch(1)}
                  disabled={matchTotal === 0}
                  style={[styles.findNavBtn, { opacity: matchTotal === 0 ? 0.35 : 1 }]}
                >
                  <AppIcon
                    sfSymbol="chevron.down"
                    size={16}
                    color={palette.accent}
                    weight="semibold"
                  />
                </Pressable>
              </View>
            )}
          </View>
        )}
      </BlurView>

      {/* Modular Reader Canvas */}
      <View style={styles.canvas}>
        {showTextMode && (
          <TextCodeReader
            ref={textReaderRef}
            file={file}
            initialEncoding={params.encoding}
            forcedText={params.forcedText === '1'}
            searchQuery={searchQuery}
            activeMatchIndex={activeMatchIndex}
            onSearchMatchesUpdated={handleSearchMatchesUpdated}
            onStatsUpdated={handleStatsUpdated}
          />
        )}

        {!showTextMode && (effectiveKind === 'office' || isMarkdown) && (
          <OfficeWebReader
            ref={webReaderRef}
            file={file}
            isMarkdown={isMarkdown}
            searchQuery={searchQuery}
            onSearchMatchesUpdated={handleSearchMatchesUpdated}
          />
        )}

        {effectiveKind === 'pdf' && (
          <PdfReader file={file} onStatsUpdated={handleStatsUpdated} />
        )}

        {(effectiveKind === 'image' || effectiveKind === 'svg') && (
          <ImageReader file={file} isSvg={effectiveKind === 'svg'} />
        )}

        {effectiveKind === 'video' && <VideoReader file={file} />}

        {effectiveKind === 'zip' && (
          <ZipArchiveReader
            file={file}
            searchQuery={searchQuery}
            onStatsUpdated={handleStatsUpdated}
          />
        )}
      </View>

      {/* Translucent Bottom Quick Action Bar */}
      <BlurView
        intensity={88}
        tint={palette.blurTint}
        experimentalBlurMethod="dimezisBlurView"
        style={[
          styles.bottomBar,
          {
            paddingBottom: Math.max(insets.bottom, 10),
            backgroundColor: palette.isDark
              ? 'rgba(20, 20, 22, 0.82)'
              : 'rgba(255, 255, 255, 0.82)',
            borderTopColor: palette.separator,
          },
        ]}
      >
        <Pressable
          onPress={() => shareFile(file)}
          style={({ pressed }) => [styles.bottomAction, { opacity: pressed ? 0.5 : 1 }]}
        >
          <AppIcon sfSymbol="square.and.arrow.up" size={20} color={palette.accent} />
        </Pressable>

        {effectiveKind !== 'zip' && effectiveKind !== 'video' && (
          <Pressable
            onPress={() => printFile(file, effectiveKind, palette, preferences.fontSize)}
            style={({ pressed }) => [styles.bottomAction, { opacity: pressed ? 0.5 : 1 }]}
          >
            <AppIcon sfSymbol="printer" ionicon="print-outline" size={20} color={palette.accent} />
          </Pressable>
        )}

        {showTextMode && (
          <Pressable
            onPress={handleCopyText}
            style={({ pressed }) => [styles.bottomAction, { opacity: pressed ? 0.5 : 1 }]}
          >
            <AppIcon
              sfSymbol={copiedText ? 'checkmark' : 'doc.on.doc'}
              ionicon={copiedText ? 'checkmark-outline' : 'copy-outline'}
              size={20}
              color={palette.accent}
            />
          </Pressable>
        )}

        {isMarkdown ? (
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              updatePreferences({ markdownRawMode: !preferences.markdownRawMode });
            }}
            style={[styles.modeTogglePill, { backgroundColor: palette.tintPill }]}
          >
            <AppIcon
              sfSymbol={
                preferences.markdownRawMode
                  ? 'eye.fill'
                  : 'chevron.left.forwardslash.chevron.right'
              }
              size={14}
              color={palette.accent}
            />
            <Text style={[styles.modeToggleText, { color: palette.accent }]}>
              {preferences.markdownRawMode ? 'Rendered View' : 'Raw Markdown'}
            </Text>
          </Pressable>
        ) : (
          <Text numberOfLines={1} style={[styles.footerKindLabel, { color: palette.textSecondary }]}>
            {file.archiveEntryPath ? `Archive: ${file.archiveEntryPath}` : descriptor.label}
          </Text>
        )}

        <Pressable
          onPress={() => !file.sourceArchiveUri && toggleStar(file.id)}
          disabled={Boolean(file.sourceArchiveUri)}
          style={({ pressed }) => [
            styles.bottomAction,
            { opacity: file.sourceArchiveUri ? 0.3 : pressed ? 0.5 : 1 },
          ]}
        >
          <AppIcon
            sfSymbol={file.isStarred ? 'star.fill' : 'star'}
            size={20}
            color={file.isStarred ? '#FF9500' : palette.accent}
          />
        </Pressable>
      </BlurView>

      {/* Aa Preferences & Info Inspector Bottom Sheets */}
      <ReadingPreferencesSheet
        ref={prefsSheetRef}
        showTextControls={showTextMode}
        showMarkdownToggle={isMarkdown}
      />
      <FileInspectorSheet ref={inspectorSheetRef} file={file} stats={mergedStats} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBlur: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 15,
    elevation: 6,
  },
  topBar: {
    height: 48,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingRight: 4,
  },
  backText: {
    fontSize: 16,
    fontWeight: '500',
  },
  titleCenter: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  docTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.25,
  },
  docSub: {
    fontSize: 11,
  },
  toolbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toolBtn: {
    width: 34,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aaLabel: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  findBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  findInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  findInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  matchCount: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    fontWeight: '500',
  },
  findNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  findNavBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    flex: 1,
    overflow: 'hidden',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingHorizontal: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    zIndex: 15,
    elevation: 6,
  },
  bottomAction: {
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerKindLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  modeTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  modeToggleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  missingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  missingTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  backBtnPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
  },
  backBtnPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
