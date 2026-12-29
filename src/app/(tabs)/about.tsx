import { BlurView } from 'expo-blur';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HallmarkLogo } from '@/components/ui/HallmarkLogo';
import { HIG_RADII, HIG_SPACING } from '@/constants/theme';
import {
  CURRENT_VERSION,
  CURRENT_VERSION_CODE,
  ReleaseManifest,
  checkForUpdate,
  openUpdateDownload,
} from '@/services/updateService';
import { useDocsy } from '@/store/DocsyContext';

const CAPABILITIES = [
  'PDF documents and images with pinch-to-zoom',
  'Word, Excel, PowerPoint, EPUB, RTF and ODT documents',
  'Markdown, code and large text logs',
  'ZIP archives browsed without full extraction',
  'Smart plain-text fallback for unknown file types',
];

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const { palette } = useDocsy();
  const topBarHeight = insets.top + 44;
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [availableRelease, setAvailableRelease] = useState<ReleaseManifest | null>(null);

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateStatus(null);
    try {
      const res = await checkForUpdate();
      if (res.hasUpdate) {
        setAvailableRelease(res.latest);
        setUpdateStatus(`New version ${res.latest.tag || `v${res.latest.version}`} is available.`);
      } else {
        setAvailableRelease(null);
        setUpdateStatus(`You are up to date (v${res.currentVersion}).`);
      }
    } catch {
      setUpdateStatus('Unable to check for updates while offline.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.groupedBackground }]}>
      <View style={[styles.stickyHeader, { height: topBarHeight, paddingTop: insets.top }]}>
        <BlurView
          intensity={85}
          tint={palette.blurTint}
          experimentalBlurMethod="dimezisBlurView"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: palette.isDark
                ? 'rgba(20, 20, 22, 0.78)'
                : 'rgba(242, 242, 247, 0.82)',
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: palette.separator,
            },
          ]}
        />
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>About</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
        showsVerticalScrollIndicator
      >
        <View
          style={[
            styles.logoCard,
            { backgroundColor: palette.card, borderColor: palette.separator },
          ]}
        >
          <HallmarkLogo size={204} background={palette.card} />
          <Text style={[styles.logoCaption, { color: palette.textSecondary }]}>
            Developer hallmark · Ratio Juris
          </Text>
        </View>

        <View style={styles.identity}>
          <Text style={[styles.appName, { color: palette.textPrimary }]}>Docsy</Text>
          <Text style={[styles.version, { color: palette.textSecondary }]}>
            Version {CURRENT_VERSION} (Build {CURRENT_VERSION_CODE})
          </Text>
          <Text style={[styles.tagline, { color: palette.textSecondary }]}>
            A fast, offline-first universal file reader.
          </Text>
        </View>

        <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>UPDATES</Text>
        <View
          style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}
        >
          <View style={styles.updateRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowValue, { color: palette.textPrimary }]}>
                GitHub Auto-Update
              </Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>
                {updateStatus ?? 'Checks docs/latest.json from RatioJuris/Docsy'}
              </Text>
            </View>
            <Pressable
              onPress={handleCheckUpdate}
              disabled={checkingUpdate}
              style={[styles.updateBtn, { backgroundColor: palette.tintPill }]}
            >
              {checkingUpdate ? (
                <ActivityIndicator size="small" color={palette.accent} />
              ) : (
                <Text style={[styles.updateBtnText, { color: palette.accent }]}>Check</Text>
              )}
            </Pressable>
          </View>
          {availableRelease && (
            <>
              <View style={[styles.divider, { backgroundColor: palette.separator }]} />
              <Pressable
                onPress={() => openUpdateDownload(availableRelease).catch(() => {})}
                style={[styles.downloadBtn, { backgroundColor: palette.accent }]}
              >
                <Text style={styles.downloadBtnText}>
                  Download {availableRelease.tag || `v${availableRelease.version}`}
                </Text>
              </Pressable>
            </>
          )}
        </View>

        <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>ABOUT DOCSY</Text>
        <View
          style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}
        >
          <Text style={[styles.body, { color: palette.textPrimary }]}>
            Docsy opens documents, archives and code without a network connection. Files stay on
            your device, and large files are read in chunks so browsing stays responsive.
          </Text>
        </View>

        <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>WHAT IT OPENS</Text>
        <View
          style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}
        >
          {CAPABILITIES.map((item, idx) => (
            <View key={item}>
              <View style={styles.bulletRow}>
                <View style={[styles.bullet, { backgroundColor: palette.accent }]} />
                <Text style={[styles.bulletText, { color: palette.textPrimary }]}>{item}</Text>
              </View>
              {idx < CAPABILITIES.length - 1 && (
                <View style={[styles.divider, { backgroundColor: palette.separator }]} />
              )}
            </View>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>DEVELOPER</Text>
        <View
          style={[styles.card, { backgroundColor: palette.card, borderColor: palette.separator }]}
        >
          <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>Name</Text>
          <Text style={[styles.rowValue, { color: palette.textPrimary }]}>Isrg Rajan</Text>
          <View style={[styles.divider, { backgroundColor: palette.separator }]} />
          <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>Hallmark</Text>
          <Text style={[styles.rowValue, { color: palette.textPrimary }]}>Ratio Juris</Text>
          <View style={[styles.divider, { backgroundColor: palette.separator }]} />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            The animated hallmark above belongs to the developer. It is not the Docsy app icon and
            is not affiliated with this application.
          </Text>
        </View>

        <Text style={[styles.footer, { color: palette.textTertiary }]}>
          Built for reading, not tracking. Everything stays offline.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerRow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.25,
  },
  content: {
    paddingHorizontal: HIG_SPACING.lg,
    paddingTop: 76,
    gap: HIG_SPACING.md,
  },
  logoCard: {
    borderRadius: HIG_RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: HIG_SPACING.lg,
    alignItems: 'center',
    gap: HIG_SPACING.sm,
  },
  logoCaption: {
    fontSize: 13,
    fontWeight: '500',
  },
  identity: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: HIG_SPACING.sm,
  },
  appName: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  version: {
    fontSize: 13,
  },
  tagline: {
    fontSize: 14,
    marginTop: HIG_SPACING.xs,
    textAlign: 'center',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginLeft: 4,
    marginTop: HIG_SPACING.sm,
  },
  card: {
    borderRadius: HIG_RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: HIG_SPACING.md,
    gap: HIG_SPACING.sm,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: HIG_SPACING.sm,
    paddingVertical: 5,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  rowLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '500',
  },
  note: {
    fontSize: 13,
    lineHeight: 19,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  updateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: HIG_SPACING.sm,
  },
  updateBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 72,
    alignItems: 'center',
  },
  updateBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  downloadBtn: {
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  downloadBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: HIG_SPACING.lg,
  },
});
