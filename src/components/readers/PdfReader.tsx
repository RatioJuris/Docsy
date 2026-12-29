import { BlurView } from 'expo-blur';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  NativeModules,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Pdf from 'react-native-pdf';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile, FileInspectorStats } from '@/types/file';

const pdfTextBridge = NativeModules.DocsyPdfText as
  | { extractPageText: (uri: string, page: number) => Promise<string> }
  | undefined;

interface PdfReaderProps {
  file: DocsyFile;
  onStatsUpdated: (stats: Partial<FileInspectorStats>) => void;
}

export function PdfReader({ file, onStatsUpdated }: PdfReaderProps) {
  const { palette } = useDocsy();
  const insets = useSafeAreaInsets();
  const pdfRef = useRef<Pdf>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [textModalVisible, setTextModalVisible] = useState(false);
  const [extractingText, setExtractingText] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [copiedPage, setCopiedPage] = useState(false);

  const handleOpenSelectText = async () => {
    if (typeof pdfTextBridge?.extractPageText !== 'function') {
      Alert.alert('Text Extraction Unavailable', 'This build does not support PDF text extraction.');
      return;
    }
    setTextModalVisible(true);
    setExtractingText(true);
    setCopiedPage(false);
    try {
      const txt = await pdfTextBridge.extractPageText(file.uri, currentPage);
      setExtractedText(txt || 'No selectable text found on this page (it may be a scanned image).');
    } catch (err) {
      setExtractedText(err instanceof Error ? err.message : 'Unable to extract text from this page.');
    } finally {
      setExtractingText(false);
    }
  };

  const handleCopyPage = async () => {
    if (!extractedText) return;
    await Clipboard.setStringAsync(extractedText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setCopiedPage(true);
    setTimeout(() => setCopiedPage(false), 1800);
  };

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
          <View style={styles.pageBarActions}>
            <Pressable
              onPress={handleOpenSelectText}
              hitSlop={8}
              style={[styles.jumpBtn, { backgroundColor: palette.tintPill }]}
            >
              <Text style={[styles.jumpBtnText, { color: palette.accent }]}>Select Text</Text>
            </Pressable>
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
      {/* Selectable PDF Page Text Modal */}
      <Modal
        visible={textModalVisible}
        animationType="slide"
        onRequestClose={() => setTextModalVisible(false)}
      >
        <View
          style={[
            styles.modalRoot,
            { backgroundColor: palette.background, paddingTop: insets.top, paddingBottom: insets.bottom },
          ]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: palette.separator }]}>
            <Pressable onPress={() => setTextModalVisible(false)} hitSlop={10}>
              <Text style={[styles.modalAction, { color: palette.accent }]}>Close</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
              Page {currentPage} Text
            </Text>
            <Pressable onPress={handleCopyPage} disabled={extractingText} hitSlop={10}>
              <Text style={[styles.modalAction, { color: palette.accent }]}>
                {copiedPage ? 'Copied!' : 'Copy Page'}
              </Text>
            </Pressable>
          </View>
          {extractingText ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={palette.accent} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text selectable style={[styles.extractedText, { color: palette.textPrimary }]}>
                {extractedText}
              </Text>
            </ScrollView>
          )}
        </View>
      </Modal>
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
  pageBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalAction: {
    fontSize: 15,
    fontWeight: '600',
  },
  modalBody: {
    padding: 18,
  },
  extractedText: {
    fontSize: 15,
    lineHeight: 23,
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
