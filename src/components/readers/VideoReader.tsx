import { useVideoPlayer, VideoView } from 'expo-video';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile } from '@/types/file';

interface VideoReaderProps {
  file: DocsyFile;
}

export function VideoReader({ file }: VideoReaderProps) {
  const { palette } = useDocsy();
  const player = useVideoPlayer(file.uri, (p) => {
    p.loop = false;
    p.play();
  });

  return (
    <View style={[styles.container, { backgroundColor: '#000000' }]}>
      <VideoView
        player={player}
        style={styles.video}
        contentFit="contain"
        nativeControls
        allowsFullscreen
        allowsPictureInPicture
      />
      <View style={[styles.captionBar, { backgroundColor: palette.background }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  video: {
    flex: 1,
    width: '100%',
  },
  captionBar: {
    height: 0,
  },
});
