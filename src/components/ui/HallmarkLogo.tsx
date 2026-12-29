import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { HALLMARK_SVG } from '@/constants/hallmark';

interface HallmarkLogoProps {
  size?: number;
  background: string;
}

/**
 * Renders the developer's animated hallmark. A WebView is used because the
 * emblem relies on SMIL <animateTransform>, which react-native-svg does not
 * support. No scripts or network resources are loaded.
 */
export function HallmarkLogo({ size = 208, background }: HallmarkLogoProps) {
  const html = useMemo(
    () =>
      `<!DOCTYPE html><html><head>` +
      `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />` +
      `<style>html,body{margin:0;padding:0;width:100%;height:100%;background:${background};overflow:hidden;}` +
      `svg{display:block;width:100%;height:100%;}</style></head><body>${HALLMARK_SVG}</body></html>`,
    [background]
  );

  return (
    <View style={[styles.frame, { width: size, height: size, backgroundColor: background }]}>
      <WebView
        source={{ html }}
        originWhitelist={['*']}
        scrollEnabled={false}
        bounces={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        scalesPageToFit={false}
        javaScriptEnabled={false}
        style={[styles.web, { backgroundColor: background }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 18,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  web: {
    flex: 1,
  },
});
