import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getFileDescriptor } from '@/constants/fileTypes';
import { HIG_RADII } from '@/constants/theme';
import { AppIcon } from '@/components/ui/AppIcon';
import { formatBytes } from '@/services/chunkedFileReader';
import { extractSingleZipEntryToCache } from '@/services/storageService';
import { useDocsy } from '@/store/DocsyContext';
import { DocsyFile, FileInspectorStats, ZipEntryItem } from '@/types/file';

interface ZipArchiveReaderProps {
  file: DocsyFile;
  searchQuery: string;
  onStatsUpdated: (stats: Partial<FileInspectorStats>) => void;
}

export function ZipArchiveReader({ file, searchQuery, onStatsUpdated }: ZipArchiveReaderProps) {
  const { palette, openFile, registerTransientFile } = useDocsy();
  const [zipInstance, setZipInstance] = useState<JSZip | null>(null);
  const [allEntries, setAllEntries] = useState<ZipEntryItem[]>([]);
  const [currentPrefix, setCurrentPrefix] = useState('');
  const [loading, setLoading] = useState(true);
  const [openingEntry, setOpeningEntry] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const b64 = await FileSystem.readAsStringAsync(file.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const buf = Buffer.from(b64, 'base64');
        const zip = await JSZip.loadAsync(buf);

        const items: ZipEntryItem[] = [];
        const folderSet = new Set<string>();

        zip.forEach((relativePath, entry) => {
          const cleanPath = relativePath.replace(/\/+$/, '');
          if (!cleanPath) return;

          // Ensure intermediate virtual folders are represented even if archive omits directory records
          const parts = cleanPath.split('/');
          for (let i = 1; i < parts.length; i++) {
            folderSet.add(parts.slice(0, i).join('/'));
          }

          if (entry.dir) {
            folderSet.add(cleanPath);
          } else {
            const internalData = (entry as any)._data;
            items.push({
              path: cleanPath,
              name: parts[parts.length - 1],
              isDirectory: false,
              uncompressedSize: internalData?.uncompressedSize ?? 0,
              compressedSize: internalData?.compressedSize ?? 0,
              modifiedAt: entry.date ? entry.date.getTime() : file.modifiedAt,
            });
          }
        });

        folderSet.forEach((folderPath) => {
          const parts = folderPath.split('/');
          items.push({
            path: folderPath,
            name: parts[parts.length - 1],
            isDirectory: true,
            uncompressedSize: 0,
            compressedSize: 0,
            modifiedAt: file.modifiedAt,
          });
        });

        if (!cancelled) {
          setZipInstance(zip);
          setAllEntries(items);
          const fileCount = items.filter((i) => !i.isDirectory).length;
          onStatsUpdated({
            fileTypeLabel: `ZIP Archive (${fileCount} files)`,
            exactSizeBytes: file.size,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to inspect ZIP archive.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file.uri, file.size, file.modifiedAt, onStatsUpdated]);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = allEntries.filter((item) => {
      if (q) {
        return !item.isDirectory && item.path.toLowerCase().includes(q);
      }
      if (!currentPrefix) {
        return !item.path.includes('/');
      }
      if (!item.path.startsWith(`${currentPrefix}/`)) return false;
      const remainder = item.path.slice(currentPrefix.length + 1);
      return !remainder.includes('/');
    });

    return filtered.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [allEntries, currentPrefix, searchQuery]);

  const handleEntryPress = async (entry: ZipEntryItem) => {
    if (entry.isDirectory) {
      setCurrentPrefix(entry.path);
      return;
    }
    if (!zipInstance) return;

    const zipObj = zipInstance.file(entry.path);
    if (!zipObj) {
      Alert.alert('Entry Unavailable', 'Could not locate this entry inside the archive.');
      return;
    }

    setOpeningEntry(entry.path);
    try {
      const base64Content = await zipObj.async('base64');
      const transientFile = await extractSingleZipEntryToCache(
        file.uri,
        entry.path,
        base64Content
      );
      registerTransientFile(transientFile);
      await openFile(transientFile);
    } catch (err) {
      Alert.alert(
        'Preview Failed',
        err instanceof Error ? err.message : 'Unable to preview archive item.'
      );
    } finally {
      setOpeningEntry(null);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.accent} />
        <Text style={[styles.status, { color: palette.textSecondary }]}>
          Indexing archive structure...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <Text style={{ color: palette.danger, fontSize: 15 }}>{error}</Text>
      </View>
    );
  }

  const navigateUp = () => {
    if (!currentPrefix) return;
    const parts = currentPrefix.split('/');
    parts.pop();
    setCurrentPrefix(parts.join('/'));
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.groupedBackground }]}>
      {/* Archive Path Breadcrumb Bar */}
      <View
        style={[
          styles.breadcrumbBar,
          { backgroundColor: palette.card, borderBottomColor: palette.separator },
        ]}
      >
        {currentPrefix ? (
          <Pressable onPress={navigateUp} style={styles.upBtn}>
            <AppIcon sfSymbol="chevron.left" size={14} color={palette.accent} weight="semibold" />
            <Text style={[styles.upText, { color: palette.accent }]}>Up</Text>
          </Pressable>
        ) : (
          <AppIcon sfSymbol="doc.zipper" size={16} color={palette.textSecondary} />
        )}
        <Text numberOfLines={1} style={[styles.breadcrumbText, { color: palette.textPrimary }]}>
          /{currentPrefix || 'root'}
        </Text>
      </View>

      <FlatList
        data={visibleEntries}
        keyExtractor={(item) => `${item.isDirectory ? 'd' : 'f'}:${item.path}`}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => {
          const isFirst = index === 0;
          const isLast = index === visibleEntries.length - 1;
          const descriptor = item.isDirectory
            ? { sfSymbol: 'folder.fill', ionicon: 'folder', tint: '#007AFF', label: 'Folder' }
            : getFileDescriptor(item.name);
          const isBusy = openingEntry === item.path;

          return (
            <Pressable
              onPress={() => handleEntryPress(item)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: pressed ? palette.cardPressed : palette.card,
                  borderTopLeftRadius: isFirst ? HIG_RADII.card : 0,
                  borderTopRightRadius: isFirst ? HIG_RADII.card : 0,
                  borderBottomLeftRadius: isLast ? HIG_RADII.card : 0,
                  borderBottomRightRadius: isLast ? HIG_RADII.card : 0,
                },
              ]}
            >
              <View style={[styles.badge, { backgroundColor: `${descriptor.tint}1A` }]}>
                <AppIcon
                  sfSymbol={descriptor.sfSymbol}
                  ionicon={descriptor.ionicon as any}
                  size={20}
                  color={descriptor.tint}
                />
              </View>

              <View style={styles.meta}>
                <Text numberOfLines={1} style={[styles.name, { color: palette.textPrimary }]}>
                  {searchQuery ? item.path : item.name}
                </Text>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>
                  {item.isDirectory
                    ? 'Folder · Tap to open'
                    : `${formatBytes(item.uncompressedSize)} · Tap to preview`}
                </Text>
              </View>

              {isBusy ? (
                <ActivityIndicator size="small" color={palette.accent} />
              ) : (
                <AppIcon
                  sfSymbol="chevron.right"
                  size={14}
                  color={palette.textTertiary}
                  weight="semibold"
                />
              )}

              {!isLast && (
                <View style={[styles.divider, { backgroundColor: palette.separator }]} />
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
              No items in this folder.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
  breadcrumbBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  upBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingRight: 6,
  },
  upText: {
    fontSize: 15,
    fontWeight: '600',
  },
  breadcrumbText: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
    position: 'relative',
  },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '500',
  },
  sub: {
    fontSize: 12,
  },
  divider: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    left: 64,
    height: StyleSheet.hairlineWidth,
  },
  emptyBox: {
    padding: 40,
    alignItems: 'center',
  },
});
