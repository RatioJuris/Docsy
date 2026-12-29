import { FlashList } from '@shopify/flash-list';
import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  ChunkedTextSession,
  SearchMatch,
  formatBytes,
} from '@/services/chunkedFileReader';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile, EncodingType, FileInspectorStats } from '@/types/file';

export interface TextCodeReaderHandle {
  jumpToMatch: (index: number) => void;
  getLoadedText: () => string;
}

interface TextCodeReaderProps {
  file: DocsyFile;
  initialEncoding?: EncodingType;
  forcedText?: boolean;
  searchQuery: string;
  activeMatchIndex: number;
  onSearchMatchesUpdated: (total: number, active: number) => void;
  onStatsUpdated: (stats: Partial<FileInspectorStats>) => void;
}

const MONO_FONT = 'monospace';

const LineRow = React.memo(function LineRow({
  lineNumber,
  text,
  fontSize,
  wordWrap,
  showLineNumbers,
  gutterWidth,
  searchQuery,
  activeColumnForLine,
  textColor,
  gutterTextColor,
  gutterBg,
  separatorColor,
  highlightColor,
  activeHighlightColor,
}: {
  lineNumber: number;
  text: string;
  fontSize: number;
  wordWrap: boolean;
  showLineNumbers: boolean;
  gutterWidth: number;
  searchQuery: string;
  activeColumnForLine: number | null;
  textColor: string;
  gutterTextColor: string;
  gutterBg: string;
  separatorColor: string;
  highlightColor: string;
  activeHighlightColor: string;
}) {
  const renderedContent = useMemo(() => {
    if (!searchQuery || searchQuery.trim().length === 0) {
      return text.length > 0 ? text : ' ';
    }

    const lowerLine = text.toLowerCase();
    const lowerQ = searchQuery.toLowerCase();
    if (!lowerLine.includes(lowerQ)) {
      return text.length > 0 ? text : ' ';
    }

    const segments: React.ReactNode[] = [];
    let cursor = 0;
    let idx: number;

    while ((idx = lowerLine.indexOf(lowerQ, cursor)) !== -1) {
      if (idx > cursor) {
        segments.push(text.slice(cursor, idx));
      }
      const isActive = activeColumnForLine === idx;
      segments.push(
        <Text
          key={`${lineNumber}_${idx}`}
          style={{
            backgroundColor: isActive ? activeHighlightColor : highlightColor,
            borderRadius: 2,
          }}
        >
          {text.slice(idx, idx + searchQuery.length)}
        </Text>
      );
      cursor = idx + searchQuery.length;
    }

    if (cursor < text.length) {
      segments.push(text.slice(cursor));
    }
    return segments;
  }, [
    text,
    searchQuery,
    activeColumnForLine,
    lineNumber,
    highlightColor,
    activeHighlightColor,
  ]);

  const lineHeight = Math.round(fontSize * 1.48);

  return (
    <View style={styles.lineRow}>
      {showLineNumbers && (
        <View
          style={[
            styles.gutter,
            {
              width: gutterWidth,
              backgroundColor: gutterBg,
              borderRightColor: separatorColor,
            },
          ]}
        >
          <Text
            style={[
              styles.gutterText,
              {
                color: gutterTextColor,
                fontSize: Math.max(10, fontSize - 2),
                lineHeight,
              },
            ]}
          >
            {lineNumber}
          </Text>
        </View>
      )}
      <Text
        selectable
        numberOfLines={wordWrap ? undefined : 1}
        style={[
          styles.codeText,
          {
            color: textColor,
            fontSize,
            lineHeight,
            flexShrink: wordWrap ? 1 : 0,
          },
        ]}
      >
        {renderedContent}
      </Text>
    </View>
  );
});

export const TextCodeReader = React.forwardRef<TextCodeReaderHandle, TextCodeReaderProps>(
  function TextCodeReader(
    {
      file,
      initialEncoding,
      forcedText,
      searchQuery,
      activeMatchIndex,
      onSearchMatchesUpdated,
      onStatsUpdated,
    },
    ref
  ) {
    const { palette, preferences } = useDocsy();
    const { width: windowWidth } = useWindowDimensions();
    const listRef = useRef<FlashList<string>>(null);
    const sessionRef = useRef<ChunkedTextSession | null>(null);

    const [lines, setLines] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(false);
    const [loadedBytes, setLoadedBytes] = useState(0);
    const [totalBytes, setTotalBytes] = useState(file.size);

    useEffect(() => {
      let cancelled = false;
      setLoading(true);
      setError(null);

      (async () => {
        try {
          const session = new ChunkedTextSession(file.uri, initialEncoding);
          await session.init(forcedText ? 'Binary (Forced Text)' : initialEncoding);
          if (cancelled) return;

          sessionRef.current = session;
          setLines([...session.lines]);
          setHasMore(session.hasMore);
          setLoadedBytes(session.loadedBytes);
          setTotalBytes(session.totalBytes);

          const stats = session.getLoadedStats();
          onStatsUpdated({
            encoding: session.encoding,
            exactSizeBytes: session.totalBytes,
            lineCount: stats.lineCount,
            wordCount: stats.wordCount,
            isApproximateStats: stats.isApproximate,
          });
        } catch (err) {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Unable to read file.');
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [file.uri, initialEncoding, forcedText, onStatsUpdated]);

    const loadNextChunk = useCallback(async () => {
      const session = sessionRef.current;
      if (!session || !session.hasMore || loadingMore) return;

      setLoadingMore(true);
      try {
        const added = await session.loadNextChunk();
        if (added) {
          setLines([...session.lines]);
          setHasMore(session.hasMore);
          setLoadedBytes(session.loadedBytes);
          const stats = session.getLoadedStats();
          onStatsUpdated({
            encoding: session.encoding,
            exactSizeBytes: session.totalBytes,
            lineCount: stats.lineCount,
            wordCount: stats.wordCount,
            isApproximateStats: stats.isApproximate,
          });
        }
      } finally {
        setLoadingMore(false);
      }
    }, [loadingMore, onStatsUpdated]);

    // Compute in-document search matches over loaded lines
    const matches = useMemo<SearchMatch[]>(() => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return [];
      const found: SearchMatch[] = [];
      for (let i = 0; i < lines.length; i++) {
        const lower = lines[i].toLowerCase();
        let pos = 0;
        while ((pos = lower.indexOf(q, pos)) !== -1) {
          found.push({ lineIndex: i, column: pos, length: q.length });
          pos += q.length;
          if (found.length >= 2000) return found;
        }
      }
      return found;
    }, [lines, searchQuery]);

    useEffect(() => {
      if (!searchQuery.trim()) {
        onSearchMatchesUpdated(0, -1);
      } else if (matches.length > 0) {
        const bounded = Math.min(Math.max(0, activeMatchIndex), matches.length - 1);
        onSearchMatchesUpdated(matches.length, bounded);
      } else {
        onSearchMatchesUpdated(0, -1);
      }
    }, [matches.length, searchQuery]); // eslint-disable-line react-hooks/exhaustive-deps

    const jumpToMatch = useCallback(
      (idx: number) => {
        if (matches.length === 0) return;
        const safeIdx = ((idx % matches.length) + matches.length) % matches.length;
        const target = matches[safeIdx];
        listRef.current?.scrollToIndex({
          index: target.lineIndex,
          animated: true,
          viewPosition: 0.35,
        });
      },
      [matches]
    );

    useImperativeHandle(
      ref,
      () => ({
        jumpToMatch,
        getLoadedText: () => lines.join('\n'),
      }),
      [jumpToMatch, lines]
    );

    const activeMatch =
      activeMatchIndex >= 0 && activeMatchIndex < matches.length
        ? matches[activeMatchIndex]
        : null;

    const gutterWidth = useMemo(() => {
      const digits = Math.max(3, String(lines.length).length);
      return digits * (preferences.fontSize * 0.62) + 18;
    }, [lines.length, preferences.fontSize]);

    const maxLineChars = useMemo(() => {
      if (preferences.wordWrap) return 0;
      let max = 60;
      const sampleEnd = Math.min(lines.length, 400);
      for (let i = 0; i < sampleEnd; i++) {
        if (lines[i].length > max) max = lines[i].length;
      }
      return Math.min(max, 600);
    }, [lines, preferences.wordWrap]);

    const canvasWidth = useMemo(() => {
      if (preferences.wordWrap) return windowWidth;
      const needed = maxLineChars * (preferences.fontSize * 0.62) + gutterWidth + 48;
      return Math.max(windowWidth, needed);
    }, [preferences.wordWrap, windowWidth, maxLineChars, preferences.fontSize, gutterWidth]);

    if (loading) {
      return (
        <View style={[styles.center, { backgroundColor: palette.codeBackground }]}>
          <ActivityIndicator size="large" color={palette.accent} />
          <Text style={[styles.statusText, { color: palette.textSecondary }]}>
            Detecting encoding & streaming chunk...
          </Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={[styles.center, { backgroundColor: palette.codeBackground }]}>
          <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
        </View>
      );
    }

    const listElement = (
      <View style={{ flex: 1, width: canvasWidth, backgroundColor: palette.codeBackground }}>
        <FlashList
          ref={listRef}
          data={lines}
          estimatedItemSize={Math.round(preferences.fontSize * 1.55)}
          keyExtractor={(_, index) => String(index)}
          onEndReached={loadNextChunk}
          onEndReachedThreshold={0.4}
          extraData={{
            fontSize: preferences.fontSize,
            wordWrap: preferences.wordWrap,
            lineNumbers: preferences.lineNumbers,
            searchQuery,
            activeMatch,
            palette,
          }}
          renderItem={({ item, index }) => (
            <LineRow
              lineNumber={index + 1}
              text={item}
              fontSize={preferences.fontSize}
              wordWrap={preferences.wordWrap}
              showLineNumbers={preferences.lineNumbers}
              gutterWidth={gutterWidth}
              searchQuery={searchQuery}
              activeColumnForLine={
                activeMatch && activeMatch.lineIndex === index ? activeMatch.column : null
              }
              textColor={palette.textPrimary}
              gutterTextColor={palette.textTertiary}
              gutterBg={palette.gutterBackground}
              separatorColor={palette.separator}
              highlightColor={palette.searchHighlight}
              activeHighlightColor={palette.activeSearchHighlight}
            />
          )}
          ListFooterComponent={
            hasMore ? (
              <Pressable
                onPress={loadNextChunk}
                style={[
                  styles.chunkFooter,
                  { backgroundColor: palette.gutterBackground, borderTopColor: palette.separator },
                ]}
              >
                {loadingMore ? (
                  <ActivityIndicator size="small" color={palette.accent} />
                ) : (
                  <Text style={[styles.chunkText, { color: palette.accent }]}>
                    Loaded {formatBytes(loadedBytes)} of {formatBytes(totalBytes)} · Tap or scroll for next 256 KB
                  </Text>
                )}
              </Pressable>
            ) : (
              <View style={styles.eofFooter}>
                <Text style={[styles.eofText, { color: palette.textTertiary }]}>
                  End of file · {lines.length.toLocaleString()} lines
                </Text>
              </View>
            )
          }
        />
      </View>
    );

    if (!preferences.wordWrap) {
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          style={{ flex: 1, backgroundColor: palette.codeBackground }}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {listElement}
        </ScrollView>
      );
    }

    return listElement;
  }
);

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  statusText: {
    fontSize: 14,
  },
  errorText: {
    fontSize: 15,
    textAlign: 'center',
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingRight: 14,
  },
  gutter: {
    paddingVertical: 2,
    paddingRight: 8,
    paddingLeft: 6,
    alignItems: 'flex-end',
    borderRightWidth: StyleSheet.hairlineWidth,
    marginRight: 10,
  },
  gutterText: {
    fontFamily: MONO_FONT,
    fontVariant: ['tabular-nums'],
  },
  codeText: {
    fontFamily: MONO_FONT,
    paddingVertical: 2,
    flex: 1,
  },
  chunkFooter: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  chunkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  eofFooter: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  eofText: {
    fontSize: 12,
  },
});
