import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { getFileDescriptor } from '@/constants/fileTypes';
import { HIG_RADII } from '@/constants/theme';
import { AppIcon } from '@/components/ui/AppIcon';
import { formatBytes, formatRelativeDate } from '@/services/chunkedFileReader';
import { printFile } from '@/services/printService';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile } from '@/types/file';

interface FileRowProps {
  file: DocsyFile;
  isFirst: boolean;
  isLast: boolean;
  onPress: (file: DocsyFile) => void;
  onInspect: (file: DocsyFile) => void;
}

export function FileRow({ file, isFirst, isLast, onPress, onInspect }: FileRowProps) {
  const { palette, toggleStar, shareFile, preferences } = useDocsy();
  const [menuVisible, setMenuVisible] = useState(false);
  const descriptor = getFileDescriptor(file.extension || file.name);

  const openContextMenu = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setMenuVisible(true);
  };

  const closeAndRun = (action: () => void) => {
    setMenuVisible(false);
    action();
  };

  return (
    <>
      <Pressable
        onPress={() => onPress(file)}
        onLongPress={openContextMenu}
        delayLongPress={320}
        android_ripple={{ color: palette.tintPill }}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? palette.cardPressed : palette.card,
            borderTopLeftRadius: isFirst ? 14 : 0,
            borderTopRightRadius: isFirst ? 14 : 0,
            borderBottomLeftRadius: isLast ? 14 : 0,
            borderBottomRightRadius: isLast ? 14 : 0,
          },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: `${descriptor.tint}1A` }]}>
          <AppIcon
            sfSymbol={descriptor.sfSymbol}
            ionicon={descriptor.ionicon as any}
            size={21}
            color={descriptor.tint}
          />
        </View>

        <View style={styles.meta}>
          <View style={styles.titleRow}>
            <Text numberOfLines={1} style={[styles.name, { color: palette.textPrimary }]}>
              {file.name}
            </Text>
            {file.isStarred && <AppIcon sfSymbol="star.fill" size={13} color="#FF9500" />}
          </View>
          <Text numberOfLines={1} style={[styles.subtitle, { color: palette.textSecondary }]}>
            {formatBytes(file.size)} · {formatRelativeDate(file.modifiedAt)}
          </Text>
        </View>

        <AppIcon sfSymbol="chevron.right" size={14} color={palette.textTertiary} />

        {!isLast && <View style={[styles.divider, { backgroundColor: palette.separator }]} />}
      </Pressable>

      {/* Apple HIG-styled Context Menu Modal for Android (avoids 3-button Alert limit) */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuVisible(false)}>
          <Pressable style={styles.sheetWrap} onPress={() => {}}>
            <View
              style={[
                styles.sheetGroup,
                { backgroundColor: palette.elevated, borderColor: palette.separator },
              ]}
            >
              <View style={[styles.sheetHeader, { borderBottomColor: palette.separator }]}>
                <Text numberOfLines={1} style={[styles.sheetTitle, { color: palette.textPrimary }]}>
                  {file.name}
                </Text>
                <Text style={[styles.sheetSub, { color: palette.textSecondary }]}>
                  {descriptor.label} · {formatBytes(file.size)}
                </Text>
              </View>

              <Pressable
                onPress={() => closeAndRun(() => onInspect(file))}
                style={({ pressed }) => [
                  styles.sheetAction,
                  { backgroundColor: pressed ? palette.cardPressed : 'transparent' },
                ]}
              >
                <AppIcon sfSymbol="info.circle" size={20} color={palette.accent} />
                <Text style={[styles.sheetActionText, { color: palette.accent }]}>Info</Text>
              </Pressable>

              <View style={[styles.sheetDivider, { backgroundColor: palette.separator }]} />

              <Pressable
                onPress={() => closeAndRun(() => shareFile(file))}
                style={({ pressed }) => [
                  styles.sheetAction,
                  { backgroundColor: pressed ? palette.cardPressed : 'transparent' },
                ]}
              >
                <AppIcon sfSymbol="square.and.arrow.up" size={20} color={palette.accent} />
                <Text style={[styles.sheetActionText, { color: palette.accent }]}>Share</Text>
              </Pressable>

              <View style={[styles.sheetDivider, { backgroundColor: palette.separator }]} />

              <Pressable
                onPress={() =>
                  closeAndRun(() =>
                    printFile(
                      file,
                      getFileDescriptor(file.extension || file.name).kind,
                      palette,
                      preferences.fontSize
                    )
                  )
                }
                style={({ pressed }) => [
                  styles.sheetAction,
                  { backgroundColor: pressed ? palette.cardPressed : 'transparent' },
                ]}
              >
                <AppIcon sfSymbol="printer" ionicon="print-outline" size={20} color={palette.accent} />
                <Text style={[styles.sheetActionText, { color: palette.accent }]}>Print</Text>
              </Pressable>

              <View style={[styles.sheetDivider, { backgroundColor: palette.separator }]} />

              <Pressable
                onPress={() => closeAndRun(() => toggleStar(file.id))}
                style={({ pressed }) => [
                  styles.sheetAction,
                  { backgroundColor: pressed ? palette.cardPressed : 'transparent' },
                ]}
              >
                <AppIcon
                  sfSymbol={file.isStarred ? 'star.fill' : 'star'}
                  size={20}
                  color="#FF9500"
                />
                <Text style={[styles.sheetActionText, { color: palette.accent }]}>
                  {file.isStarred ? 'Unstar' : 'Star'}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => setMenuVisible(false)}
              style={({ pressed }) => [
                styles.cancelBtn,
                {
                  backgroundColor: pressed ? palette.cardPressed : palette.elevated,
                  borderColor: palette.separator,
                },
              ]}
            >
              <Text style={[styles.cancelText, { color: palette.accent }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
    position: 'relative',
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: -0.24,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 13,
    letterSpacing: -0.08,
  },
  divider: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    left: 66,
    height: StyleSheet.hairlineWidth,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingBottom: 20,
  },
  sheetWrap: {
    gap: 8,
  },
  sheetGroup: {
    borderRadius: HIG_RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sheetHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  sheetTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  sheetSub: {
    fontSize: 12,
  },
  sheetAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
  },
  sheetActionText: {
    fontSize: 17,
    fontWeight: '500',
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    borderRadius: HIG_RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 15,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
