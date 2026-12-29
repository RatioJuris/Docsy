import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { renderMarkdownToHtml, renderOfficeToHtml } from '@/services/officeParsers';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile } from '@/types/file';

export interface OfficeWebReaderHandle {
  jumpToMatch: (index: number) => void;
}

interface OfficeWebReaderProps {
  file: DocsyFile;
  isMarkdown: boolean;
  searchQuery: string;
  onSearchMatchesUpdated: (total: number, active: number) => void;
}

export const OfficeWebReader = React.forwardRef<OfficeWebReaderHandle, OfficeWebReaderProps>(
  function OfficeWebReader({ file, isMarkdown, searchQuery, onSearchMatchesUpdated }, ref) {
    const { palette, preferences } = useDocsy();
    const webViewRef = useRef<WebView>(null);
    const [html, setHtml] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
      let cancelled = false;
      setLoading(true);
      setError(null);

      (async () => {
        try {
          const rendered = isMarkdown
            ? await renderMarkdownToHtml(file.uri, palette, preferences.fontSize)
            : await renderOfficeToHtml(file.uri, file.extension, palette, preferences.fontSize);
          if (!cancelled) setHtml(rendered);
        } catch (err) {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Unable to parse document.');
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [file.uri, file.extension, isMarkdown, palette, preferences.fontSize]);

    useEffect(() => {
      if (!webViewRef.current || !html) return;
      const escaped = JSON.stringify(searchQuery);
      webViewRef.current.injectJavaScript(`window.docsyFind && window.docsyFind(${escaped}); true;`);
    }, [searchQuery, html]);

    useImperativeHandle(
      ref,
      () => ({
        jumpToMatch: (idx: number) => {
          webViewRef.current?.injectJavaScript(
            `window.docsyJumpToMatch && window.docsyJumpToMatch(${idx}); true;`
          );
        },
      }),
      []
    );

    const handleMessage = (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (msg.type === 'findCount') {
          onSearchMatchesUpdated(msg.count ?? 0, msg.active ?? -1);
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    if (loading) {
      return (
        <View style={[styles.center, { backgroundColor: palette.background }]}>
          <ActivityIndicator size="large" color={palette.accent} />
          <Text style={[styles.status, { color: palette.textSecondary }]}>
            Rendering {file.extension.toUpperCase()} offline...
          </Text>
        </View>
      );
    }

    if (error || !html) {
      return (
        <View style={[styles.center, { backgroundColor: palette.background }]}>
          <Text style={[styles.errorText, { color: palette.danger }]}>
            {error ?? 'Could not display document.'}
          </Text>
        </View>
      );
    }

    return (
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html }}
        onMessage={handleMessage}
        style={{ flex: 1, backgroundColor: palette.background }}
        showsVerticalScrollIndicator
        scalesPageToFit={false}
      />
    );
  }
);

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 24,
  },
  status: {
    fontSize: 14,
  },
  errorText: {
    fontSize: 15,
    textAlign: 'center',
  },
});
