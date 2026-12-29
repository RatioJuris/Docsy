import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';
import { THEMES, ThemePalette } from '@/constants/theme';
import { resolveFileRouteWithBinaryCheck } from '@/services/fileRouter';
import {
  DEFAULT_PREFERENCES,
  importExternalUriToLibrary,
  loadLibraryFiles,
  loadReadingPreferences,
  saveLibraryFiles,
  saveReadingPreferences,
  seedInitialSamplesIfNeeded,
} from '@/services/storageService';
import { DocsyFile, ReadingPreferences } from '@/types/file';

interface DocsyContextValue {
  files: DocsyFile[];
  recentFiles: DocsyFile[];
  starredFiles: DocsyFile[];
  preferences: ReadingPreferences;
  palette: ThemePalette;
  isLoading: boolean;
  updatePreferences: (patch: Partial<ReadingPreferences>) => void;
  toggleStar: (fileId: string) => void;
  shareFile: (file: DocsyFile) => Promise<void>;
  refreshLibrary: () => Promise<void>;
  importFromPicker: () => Promise<void>;
  importAndOpenExternalUri: (uri: string) => Promise<void>;
  openFile: (file: DocsyFile) => Promise<void>;
  registerTransientFile: (file: DocsyFile) => void;
  getFileById: (id: string) => DocsyFile | undefined;
}

const DocsyContext = createContext<DocsyContextValue | null>(null);

export function DocsyProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [files, setFiles] = useState<DocsyFile[]>([]);
  const [preferences, setPreferences] = useState<ReadingPreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);
  const transientMapRef = useRef<Map<string, DocsyFile>>(new Map());

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedPrefs, seededFiles] = await Promise.all([
          loadReadingPreferences(),
          seedInitialSamplesIfNeeded(),
        ]);
        if (!active) return;
        setPreferences(loadedPrefs);
        setFiles((prev) => {
          if (prev.length === 0) return seededFiles;
          const existingIds = new Set(prev.map((f) => f.id));
          return [...prev, ...seededFiles.filter((f) => !existingIds.has(f.id))];
        });
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const palette = useMemo(() => THEMES[preferences.theme], [preferences.theme]);

  const recentFiles = useMemo(
    () =>
      files
        .filter((f) => Boolean(f.lastOpenedAt))
        .sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0)),
    [files]
  );

  const starredFiles = useMemo(
    () =>
      files
        .filter((f) => f.isStarred)
        .sort((a, b) => b.modifiedAt - a.modifiedAt),
    [files]
  );

  const updatePreferences = useCallback((patch: Partial<ReadingPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      saveReadingPreferences(next).catch(() => {});
      return next;
    });
  }, []);

  const toggleStar = useCallback((fileId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setFiles((prev) => {
      const next = prev.map((f) => (f.id === fileId ? { ...f, isStarred: !f.isStarred } : f));
      saveLibraryFiles(next).catch(() => {});
      return next;
    });
  }, []);

  const shareFile = useCallback(async (file: DocsyFile) => {
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        Alert.alert('Sharing Unavailable', 'System share sheet is not available on this device.');
        return;
      }
      await Sharing.shareAsync(file.uri, {
        dialogTitle: `Share ${file.name}`,
        mimeType: file.mimeType,
      });
    } catch (err) {
      Alert.alert('Share Failed', err instanceof Error ? err.message : 'Could not share file.');
    }
  }, []);

  const refreshLibrary = useCallback(async () => {
    const loaded = await loadLibraryFiles();
    setFiles(loaded);
  }, []);

  const registerTransientFile = useCallback((file: DocsyFile) => {
    transientMapRef.current.set(file.id, file);
  }, []);

  const getFileById = useCallback(
    (id: string): DocsyFile | undefined => {
      return files.find((f) => f.id === id) ?? transientMapRef.current.get(id);
    },
    [files]
  );

  const openFile = useCallback(
    async (file: DocsyFile) => {
      const route = await resolveFileRouteWithBinaryCheck(file);
      if (!route) return; // User cancelled binary warning alert

      if (!file.sourceArchiveUri) {
        const now = Date.now();
        setFiles((prev) => {
          const exists = prev.some((f) => f.id === file.id);
          if (!exists) return prev;
          const next = prev.map((f) => (f.id === file.id ? { ...f, lastOpenedAt: now } : f));
          saveLibraryFiles(next).catch(() => {});
          return next;
        });
      } else {
        transientMapRef.current.set(file.id, file);
      }

      router.push({
        pathname: '/reader/[id]',
        params: {
          id: file.id,
          kind: route.kind,
          encoding: route.encoding,
          forcedText: route.forcedText ? '1' : '0',
        },
      });
    },
    [router]
  );

  const importFromPicker = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (result.canceled || !result.assets?.length) return;

      const imported: DocsyFile[] = [];
      for (const asset of result.assets) {
        const file = await importExternalUriToLibrary(
          asset.uri,
          asset.name || `imported_${Date.now()}`,
          asset.mimeType
        );
        imported.push(file);
      }

      setFiles((prev) => {
        const next = [...imported, ...prev];
        saveLibraryFiles(next).catch(() => {});
        return next;
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

      if (imported.length === 1) {
        await openFile(imported[0]);
      }
    } catch (err) {
      Alert.alert(
        'Import Failed',
        err instanceof Error ? err.message : 'Unable to import selected file.'
      );
    }
  }, [openFile]);

  const importAndOpenExternalUri = useCallback(
    async (rawUrl: string) => {
      if (!rawUrl || rawUrl.startsWith('docsy://')) return;
      try {
        const decoded = decodeURIComponent(rawUrl);
        const nameFromUri = decoded.split('/').pop()?.split('?')[0] || `shared_${Date.now()}.txt`;
        const imported = await importExternalUriToLibrary(rawUrl, nameFromUri);
        transientMapRef.current.set(imported.id, imported);

        setFiles((prev) => {
          const next = [imported, ...prev];
          saveLibraryFiles(next).catch(() => {});
          return next;
        });

        await openFile(imported);
      } catch (err) {
        Alert.alert(
          'Unable to Open File',
          err instanceof Error ? err.message : 'Could not read incoming file.'
        );
      }
    },
    [openFile]
  );

  const value = useMemo<DocsyContextValue>(
    () => ({
      files,
      recentFiles,
      starredFiles,
      preferences,
      palette,
      isLoading,
      updatePreferences,
      toggleStar,
      shareFile,
      refreshLibrary,
      importFromPicker,
      importAndOpenExternalUri,
      openFile,
      registerTransientFile,
      getFileById,
    }),
    [
      files,
      recentFiles,
      starredFiles,
      preferences,
      palette,
      isLoading,
      updatePreferences,
      toggleStar,
      shareFile,
      refreshLibrary,
      importFromPicker,
      importAndOpenExternalUri,
      openFile,
      registerTransientFile,
      getFileById,
    ]
  );

  return <DocsyContext.Provider value={value}>{children}</DocsyContext.Provider>;
}

export function useDocsy(): DocsyContextValue {
  const ctx = useContext(DocsyContext);
  if (!ctx) {
    throw new Error('useDocsy must be used inside DocsyProvider');
  }
  return ctx;
}
