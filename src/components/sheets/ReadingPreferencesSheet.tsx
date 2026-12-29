import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import React, { forwardRef, useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { HIG_RADII, THEMES } from '@/constants/theme';
import { useDocsy } from '@/store/DocsyContext';
import { ThemeMode } from '@/types/file';

interface ReadingPreferencesSheetProps {
  showTextControls: boolean;
  showMarkdownToggle: boolean;
}

const THEME_OPTIONS: { mode: ThemeMode; label: string; previewBg: string; previewText: string }[] = [
  { mode: 'light', label: 'Light', previewBg: THEMES.light.card, previewText: THEMES.light.textPrimary },
  { mode: 'sepia', label: 'Sepia', previewBg: THEMES.sepia.background, previewText: THEMES.sepia.textPrimary },
  { mode: 'dark', label: 'Dark', previewBg: THEMES.dark.card, previewText: THEMES.dark.textPrimary },
];

export const ReadingPreferencesSheet = forwardRef<BottomSheet, ReadingPreferencesSheetProps>(
  function ReadingPreferencesSheet({ showTextControls, showMarkdownToggle }, ref) {
    const { palette, preferences, updatePreferences } = useDocsy();
    const snapPoints = useMemo(() => [showTextControls ? 420 : 280], [showTextControls]);
    const [sheetIndex, setSheetIndex] = useState(-1);

    // A closed @gorhom/bottom-sheet can leave an invisible but clickable
    // backdrop over the whole content area. Mount it only while the sheet is open.
    const renderBackdrop = useCallback(
      (props: any) =>
        sheetIndex < 0 ? null : (
          <BottomSheetBackdrop
            {...props}
            disappearsOnIndex={-1}
            appearsOnIndex={0}
            opacity={0.35}
          />
        ),
      [sheetIndex]
    );

    const stepFontSize = (delta: number) => {
      Haptics.selectionAsync().catch(() => {});
      const next = Math.min(28, Math.max(11, preferences.fontSize + delta));
      updatePreferences({ fontSize: next });
    };

    return (
      <BottomSheet
        ref={ref}
        index={-1}
        onChange={setSheetIndex}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: palette.groupedBackground, borderRadius: HIG_RADII.sheet }}
        handleIndicatorStyle={{ backgroundColor: palette.textTertiary, width: 38 }}
      >
        <BottomSheetView style={styles.content}>
          <Text style={[styles.sheetTitle, { color: palette.textPrimary }]}>Reading Preferences</Text>

          {/* Theme Switcher */}
          <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>THEME</Text>
          <View style={styles.themeRow}>
            {THEME_OPTIONS.map((opt) => {
              const selected = preferences.theme === opt.mode;
              return (
                <Pressable
                  key={opt.mode}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    updatePreferences({ theme: opt.mode });
                  }}
                  style={[
                    styles.themeCard,
                    {
                      backgroundColor: opt.previewBg,
                      borderColor: selected ? palette.accent : palette.separator,
                      borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <Text style={[styles.themeAa, { color: opt.previewText }]}>Aa</Text>
                  <Text
                    style={[
                      styles.themeName,
                      { color: selected ? palette.accent : opt.previewText },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Font Size Adjuster */}
          <View style={[styles.groupCard, { backgroundColor: palette.card, borderColor: palette.separator }]}>
            <View style={styles.controlRow}>
              <Text style={[styles.controlTitle, { color: palette.textPrimary }]}>Font Size</Text>
              <View style={styles.stepperWrap}>
                <Pressable
                  onPress={() => stepFontSize(-1)}
                  style={[styles.stepBtn, { backgroundColor: palette.tintPill }]}
                >
                  <Text style={[styles.stepSmallA, { color: palette.textPrimary }]}>A</Text>
                </Pressable>
                <Text style={[styles.sizeValue, { color: palette.textSecondary }]}>
                  {preferences.fontSize} pt
                </Text>
                <Pressable
                  onPress={() => stepFontSize(1)}
                  style={[styles.stepBtn, { backgroundColor: palette.tintPill }]}
                >
                  <Text style={[styles.stepLargeA, { color: palette.textPrimary }]}>A</Text>
                </Pressable>
              </View>
            </View>

            {showTextControls && (
              <>
                <View style={[styles.rowDivider, { backgroundColor: palette.separator }]} />
                <View style={styles.controlRow}>
                  <Text style={[styles.controlTitle, { color: palette.textPrimary }]}>Word Wrap</Text>
                  <Switch
                    value={preferences.wordWrap}
                    onValueChange={(v) => updatePreferences({ wordWrap: v })}
                    trackColor={{ true: palette.accent }}
                  />
                </View>

                <View style={[styles.rowDivider, { backgroundColor: palette.separator }]} />
                <View style={styles.controlRow}>
                  <Text style={[styles.controlTitle, { color: palette.textPrimary }]}>Line Numbers</Text>
                  <Switch
                    value={preferences.lineNumbers}
                    onValueChange={(v) => updatePreferences({ lineNumbers: v })}
                    trackColor={{ true: palette.accent }}
                  />
                </View>
              </>
            )}

            {showMarkdownToggle && (
              <>
                <View style={[styles.rowDivider, { backgroundColor: palette.separator }]} />
                <View style={styles.controlRow}>
                  <Text style={[styles.controlTitle, { color: palette.textPrimary }]}>Raw Markdown Source</Text>
                  <Switch
                    value={preferences.markdownRawMode}
                    onValueChange={(v) => updatePreferences({ markdownRawMode: v })}
                    trackColor={{ true: palette.accent }}
                  />
                </View>
              </>
            )}
          </View>
        </BottomSheetView>
      </BottomSheet>
    );
  }
);

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginLeft: 4,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeCard: {
    flex: 1,
    borderRadius: HIG_RADII.card,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  themeAa: {
    fontSize: 20,
    fontWeight: '600',
  },
  themeName: {
    fontSize: 12,
    fontWeight: '600',
  },
  groupCard: {
    borderRadius: HIG_RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginTop: 4,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  controlTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 40,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSmallA: {
    fontSize: 13,
    fontWeight: '600',
  },
  stepLargeA: {
    fontSize: 19,
    fontWeight: '600',
  },
  sizeValue: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 42,
    textAlign: 'center',
  },
});
