import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { checkForUpdate, promptUpdateIfAvailable } from '@/services/updateService';
import { DocsyProvider, useDocsy } from '@/store/DocsyContext';

function RootNavigator() {
  const { palette, importAndOpenExternalUri } = useDocsy();

  // Handle incoming iOS/Android "Open With / Share Sheet" file URLs
  useEffect(() => {
    Linking.getInitialURL().then((url) => {
      if (url && (url.startsWith('file://') || url.startsWith('content://'))) {
        importAndOpenExternalUri(url);
      }
    });

    const sub = Linking.addEventListener('url', ({ url }) => {
      if (url && (url.startsWith('file://') || url.startsWith('content://'))) {
        importAndOpenExternalUri(url);
      }
    });

    return () => sub.remove();
  }, [importAndOpenExternalUri]);

  useEffect(() => {
    checkForUpdate()
      .then((res) => promptUpdateIfAvailable(res))
      .catch(() => {});
  }, []);

  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="reader/[id]"
          options={{
            headerShown: false,
            gestureEnabled: true,
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <DocsyProvider>
          <RootNavigator />
        </DocsyProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
