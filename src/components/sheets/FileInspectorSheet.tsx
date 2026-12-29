import BottomSheet, { BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import React, { forwardRef, useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getFileDescriptor } from '@/constants/fileTypes';
import { HIG_RADII } from '@/constants/theme';
import { AppIcon } from '@/components/ui/AppIcon';
import { formatBytes } from '@/services/chunkedFileReader';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile, FileInspectorStats } from '@/types/file';

interface FileInspectorSheetProps {
  file: DocsyFile | null;
  stats: Partial<FileInspectorStats> | null;
}

export const FileInspectorSheet = forwardRef<BottomSheet, FileInspectorSheetProps>(
  function FileInspectorSheet({ file, stats }, ref) {
    const { palette } = useDocsy();
    const snapPoints = useMemo(() => ['52%', '78%'], []);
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

    const descriptor = file ? getFileDescriptor(file.extension || file.name) : null;

    const rows: { label: string; value: string }[] = file
      ? [
          { label: 'File Type', value: stats?.fileTypeLabel ?? descriptor?.label ?? 'Document' },
          { label: 'Extension', value: file.extension ? `.${file.extension}` : 'None (Text Fallback)' },
          {
            label: 'Exact Size',
            value: `${formatBytes(stats?.exactSizeBytes ?? file.size)} (${(
              stats?.exactSizeBytes ?? file.size
            ).toLocaleString()} bytes)`,
          },
          { label: 'Encoding', value: stats?.encoding ?? 'UTF-8' },
          ...(stats?.lineCount !== undefined && stats?.lineCount !== null
            ? [
                {
                  label: 'Line Count',
                  value: `${stats.isApproximateStats ? '~' : ''}${stats.lineCount.toLocaleString()} lines`,
                },
              ]
            : []),
          ...(stats?.wordCount !== undefined && stats?.wordCount !== null
            ? [
                {
                  label: 'Word Count',
                  value: `${stats.isApproximateStats ? '~' : ''}${stats.wordCount.toLocaleString()} words`,
                },
              ]
            : []),
          {
            label: 'Modified',
            value: new Date(stats?.modifiedAt ?? file.modifiedAt).toLocaleString(),
          },
          ...(file.archiveEntryPath
            ? [{ label: 'Archive Entry', value: file.archiveEntryPath }]
            : []),
          { label: 'Location Path', value: stats?.path ?? file.uri },
        ]
      : [];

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
        <BottomSheetScrollView contentContainerStyle={styles.content}>
          {file && descriptor && (
            <>
              <View style={styles.header}>
                <View style={[styles.badge, { backgroundColor: `${descriptor.tint}1A` }]}>
                  <AppIcon
                    sfSymbol={descriptor.sfSymbol}
                    ionicon={descriptor.ionicon as any}
                    size={28}
                    color={descriptor.tint}
                  />
                </View>
                <Text style={[styles.fileName, { color: palette.textPrimary }]}>{file.name}</Text>
                <Text style={[styles.fileSub, { color: palette.textSecondary }]}>
                  {descriptor.label}
                </Text>
              </View>

              <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
                FILE INSPECTOR
              </Text>
              <View
                style={[
                  styles.card,
                  { backgroundColor: palette.card, borderColor: palette.separator },
                ]}
              >
                {rows.map((row, idx) => (
                  <View key={row.label}>
                    <View style={styles.row}>
                      <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>
                        {row.label}
                      </Text>
                      <Text
                        selectable
                        style={[styles.rowValue, { color: palette.textPrimary }]}
                      >
                        {row.value}
                      </Text>
                    </View>
                    {idx < rows.length - 1 && (
                      <View style={[styles.divider, { backgroundColor: palette.separator }]} />
                    )}
                  </View>
                ))}
              </View>
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    );
  }
);

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 36,
    gap: 10,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  fileName: {
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.25,
  },
  fileSub: {
    fontSize: 13,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginLeft: 4,
    marginTop: 6,
  },
  card: {
    borderRadius: HIG_RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '500',
    minWidth: 98,
  },
  rowValue: {
    fontSize: 14,
    flex: 1,
    textAlign: 'right',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
});
