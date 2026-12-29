import Constants from 'expo-constants';
import { Alert, Linking } from 'react-native';

export interface ReleaseManifest {
  version: string;
  versionCode: number;
  tag: string;
  apkUrl: string;
  releaseUrl: string;
  publishedAt: string;
  notes?: string;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  currentVersionCode: number;
  latest: ReleaseManifest;
}

const UPDATE_MANIFEST_URLS = [
  'https://ratiojuris.github.io/Docsy/latest.json',
  'https://raw.githubusercontent.com/RatioJuris/Docsy/main/docs/latest.json',
];

export const CURRENT_VERSION = Constants.expoConfig?.version ?? '1.0.0';
export const CURRENT_VERSION_CODE = Constants.expoConfig?.android?.versionCode ?? 1;

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export async function checkForUpdate(): Promise<UpdateCheckResult> {
  let latest: ReleaseManifest | null = null;
  let lastError: Error | null = null;

  for (const baseUrl of UPDATE_MANIFEST_URLS) {
    try {
      const res = await fetch(`${baseUrl}?t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) {
        lastError = new Error(`Update check failed (${res.status}).`);
        continue;
      }
      latest = (await res.json()) as ReleaseManifest;
      break;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Network error');
    }
  }

  if (!latest) {
    throw lastError ?? new Error('Unable to fetch update manifest.');
  }
  const hasNewerCode =
    typeof latest.versionCode === 'number' && latest.versionCode > CURRENT_VERSION_CODE;
  const hasNewerSemver =
    typeof latest.version === 'string' && compareSemver(latest.version, CURRENT_VERSION) > 0;

  return {
    hasUpdate: hasNewerCode || hasNewerSemver,
    currentVersion: CURRENT_VERSION,
    currentVersionCode: CURRENT_VERSION_CODE,
    latest,
  };
}

export async function openUpdateDownload(manifest: ReleaseManifest): Promise<void> {
  const target = manifest.apkUrl || manifest.releaseUrl;
  if (!target) return;
  await Linking.openURL(target);
}

export function promptUpdateIfAvailable(result: UpdateCheckResult): void {
  if (!result.hasUpdate) return;
  const notes = result.latest.notes ? `\n\n${result.latest.notes}` : '';
  Alert.alert(
    `Update Available (${result.latest.tag || `v${result.latest.version}`})`,
    `A new version of Docsy is ready (current: v${result.currentVersion}).${notes}`,
    [
      { text: 'Later', style: 'cancel' },
      {
        text: 'Download APK',
        onPress: () => {
          openUpdateDownload(result.latest).catch(() => {});
        },
      },
    ]
  );
}
