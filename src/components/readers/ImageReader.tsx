import * as FileSystem from 'expo-file-system';
import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile } from '@/types/file';

interface ImageReaderProps {
  file: DocsyFile;
  isSvg: boolean;
}

export function ImageReader({ file, isSvg }: ImageReaderProps) {
  const { palette } = useDocsy();
  const { width, height } = useWindowDimensions();
  const [svgXml, setSvgXml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  useEffect(() => {
    if (!isSvg) return;
    let cancelled = false;
    (async () => {
      try {
        const xml = await FileSystem.readAsStringAsync(file.uri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        if (!cancelled) setSvgXml(xml);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load SVG file.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file.uri, isSvg]);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(6, Math.max(0.8, savedScale.value * e.scale));
    })
    .onEnd(() => {
      if (scale.value < 1) {
        scale.value = withSpring(1);
        savedScale.value = 1;
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedX.value = 0;
        savedY.value = 0;
      } else {
        savedScale.value = scale.value;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (savedScale.value > 1) {
        translateX.value = savedX.value + e.translationX;
        translateY.value = savedY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.1) {
        scale.value = withSpring(1);
        savedScale.value = 1;
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedX.value = 0;
        savedY.value = 0;
      } else {
        scale.value = withSpring(2.5);
        savedScale.value = 2.5;
      }
    });

  const composed = Gesture.Simultaneous(pinchGesture, panGesture, doubleTapGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <Text style={{ color: palette.danger, fontSize: 15 }}>{error}</Text>
      </View>
    );
  }

  if (isSvg && svgXml === null) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  const stageWidth = width - 24;
  const stageHeight = height * 0.68;

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.stage}>
        <GestureDetector gesture={composed}>
          <Animated.View style={[styles.canvas, animatedStyle]}>
            {isSvg && svgXml ? (
              <SvgXml xml={svgXml} width={stageWidth} height={stageHeight} />
            ) : (
              <Image
                source={{ uri: file.uri }}
                style={{ width: stageWidth, height: stageHeight }}
                contentFit="contain"
                transition={200}
              />
            )}
          </Animated.View>
        </GestureDetector>
      </View>
      <View style={[styles.hintBar, { borderTopColor: palette.separator }]}>
        <Text style={[styles.hint, { color: palette.textTertiary }]}>
          Pinch to zoom · Double-tap to reset
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  canvas: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  hintBar: {
    paddingVertical: 8,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  hint: {
    fontSize: 12,
    fontWeight: '500',
  },
});
