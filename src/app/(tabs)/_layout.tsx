import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';
import { AppIcon } from '@/components/ui/AppIcon';
import { useDocsy } from '@/store/DocsyContext';

export default function TabsLayout() {
  const { palette } = useDocsy();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textSecondary,
        tabBarStyle: {
          position: 'absolute',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: palette.separator,
          backgroundColor: 'transparent',
          elevation: 0,
        },
        tabBarBackground: () => (
          <BlurView
            intensity={85}
            tint={palette.blurTint}
            experimentalBlurMethod="dimezisBlurView"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: palette.isDark
                  ? 'rgba(20, 20, 22, 0.78)'
                  : 'rgba(255, 255, 255, 0.78)',
              },
            ]}
          />
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Browse',
          tabBarIcon: ({ color, focused }) => (
            <AppIcon
              sfSymbol={focused ? 'folder.fill' : 'folder'}
              ionicon={focused ? 'folder' : 'folder-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="recent"
        options={{
          title: 'Recent',
          tabBarIcon: ({ color, focused }) => (
            <AppIcon
              sfSymbol={focused ? 'clock.fill' : 'clock'}
              ionicon={focused ? 'time' : 'time-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="starred"
        options={{
          title: 'Starred',
          tabBarIcon: ({ color, focused }) => (
            <AppIcon
              sfSymbol={focused ? 'star.fill' : 'star'}
              ionicon={focused ? 'star' : 'star-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: 'About',
          tabBarIcon: ({ color, focused }) => (
            <AppIcon
              sfSymbol="info.circle"
              ionicon={focused ? 'information-circle' : 'information-circle-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
