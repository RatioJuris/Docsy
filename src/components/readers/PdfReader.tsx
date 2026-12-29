import { BlurView } from 'expo-blur';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Pdf from 'react-native-pdf';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile, FileInspectorStats } from '@/types/file';

interface PdfReaderProps {
  file: DocsyFile;
  onStatsUpdated: (stats: Partial<FileInspectorStats>) => void;
}

export function PdfReader({ file, onStatsUpdated }: PdfReaderProps) {
  const { palette } = useDocsy();
  const pdfRef = useRef<Pdf>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <Text style={[styles.fallbackTitle, { color: palette.danger }]}>Unable to Render PDF</Text>
        <Text style={[styles.fallbackBody, { color: palette.textSecondary }]}>{error}</Text>
      </View>
    );
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.pdfViewport}>
        <Pdf
          ref={pdfRef}
          source={{ uri: file.uri, cache: true }}
          style={styles.pdf}
          minScale={1.0}
          maxScale={4.0}
          enablePaging={false}
          spacing={8}
          fitPolicy={0}
          renderActivityIndicator={() => <ActivityIndicator size="large" color={palette.accent} />}
          onLoadComplete={(numberOfPages) => {
            setTotalPages(numberOfPages);
            onStatsUpdated({
              fileTypeLabel: `PDF Document (${numberOfPages} pages)`,
              exactSizeBytes: file.size,
            });
          }}
          onPageChanged={(page) => {
            setCurrentPage(page);
          }}
          onError={(err) => {
            setError(err instanceof Error ? err.message : 'Corrupted or encrypted PDF.');
          }}
        />
      </View>

      {/* Non-overlapping Page Status Strip */}
      {totalPages > 0 && (
        <View
          style={[
            styles.pageBar,
            {
              backgroundColor: palette.card,
              borderTopColor: palette.separator,
            },
          ]}
        >
          <Text style={[styles.pagePillText, { color: palette.textSecondary }]}>
            Page {currentPage} of {totalPages}
          </Text>
          {totalPages > 1 && (
            <Pressable
              onPress={() => setShowThumbnails((v) => !v)}
              hitSlop={8}
              style={[styles.jumpBtn, { backgroundColor: palette.tintPill }]}
            >
              <Text style={[styles.jumpBtnText, { color: palette.accent }]}>
                {showThumbnails ? 'Hide Pages' : 'Jump to Page'}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Collapsible Page Thumbnail Scrubber */}
      {totalPages > 1 && showThumbnails && (
        <BlurView
          intensity={82}
          tint={palette.blurTint}
          experimentalBlurMethod="dimezisBlurView"
          style={[
            styles.thumbBar,
            {
              borderTopColor: palette.separator,
              backgroundColor: palette.isDark
                ? 'rgba(20, 20, 22, 0.82)'
                : 'rgba(255, 255, 255, 0.84)',
            },
          ]}
        >
          <FlatList
            horizontal
            data={pageNumbers}
            keyExtractor={(n) => String(n)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbList}
            renderItem={({ item: page }) => {
              const active = page === currentPage;
              return (
                <Pressable
                  onPress={() => {
                    pdfRef.current?.setPage(page);
                    setCurrentPage(page);
                  }}
                  style={[
                    styles.thumbCard,
                    {
                      backgroundColor: palette.card,
                      borderColor: active ? palette.accent : palette.separator,
                      borderWidth: active ? 2 : StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <View style={[styles.thumbMiniLines, { backgroundColor: palette.tintPill }]} />
                  <View style={[styles.thumbMiniLinesShort, { backgroundColor: palette.tintPill }]} />
                  <Text
                    style={[
                      styles.thumbLabel,
                      { color: active ? palette.accent : palette.textSecondary },
                    ]}
                  >
                    {page}
                  </Text>
                </Pressable>
              );
            }}
          />
        </BlurView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pdfViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  pdf: {
    flex: 1,
    width: '100%',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 8,
  },
  fallbackTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  fallbackBody: {
    fontSize: 14,
    textAlign: 'center',
  },
  pageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pagePillText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  jumpBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  jumpBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  thumbBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
  thumbList: {
    paddingHorizontal: 14,
    gap: 10,
  },
  thumbCard: {
    width: 48,
    height: 62,
    borderRadius: 8,
    padding: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thumbMiniLines: {
    width: '100%',
    height: 6,
    borderRadius: 3,
  },
  thumbMiniLinesShort: {
    width: '70%',
    height: 6,
    borderRadius: 3,
    alignSelf: 'flex-start',
  },
  thumbLabel: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
