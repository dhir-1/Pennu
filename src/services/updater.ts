import Constants from 'expo-constants';
import { Linking } from 'react-native';

export interface RemoteVersionInfo {
  version: string;
  versionCode?: number;
  apkUrl: string;
  notes?: string;
}

export type UpdateCheckResult =
  | { status: 'no-url' }
  | { status: 'up-to-date'; currentVersion: string }
  | { status: 'available'; currentVersion: string; remote: RemoteVersionInfo }
  | { status: 'error'; message: string };

export function getCurrentAppVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

/**
 * Checks a static JSON file hosted for free (e.g. GitHub Pages / raw GitHub file).
 * Expected JSON format:
 *   { "version": "1.1.0", "apkUrl": "https://github.com/you/repo/releases/latest/download/Pennu.apk", "notes": "Bug fixes" }
 */
export async function checkForAppUpdate(manifestUrl: string): Promise<UpdateCheckResult> {
  const trimmed = manifestUrl.trim();
  if (!trimmed) return { status: 'no-url' };
  if (!trimmed.startsWith('https://')) {
    return { status: 'error', message: 'Update URL must start with https://' };
  }

  const currentVersion = getCurrentAppVersion();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(trimmed, {
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { status: 'error', message: `Server returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as Partial<RemoteVersionInfo>;
    if (!data || typeof data.version !== 'string' || typeof data.apkUrl !== 'string' || !data.apkUrl.startsWith('https://')) {
      return { status: 'error', message: 'Invalid version.json format.' };
    }

    if (compareSemver(data.version, currentVersion) > 0) {
      return {
        status: 'available',
        currentVersion,
        remote: {
          version: data.version,
          versionCode: data.versionCode,
          apkUrl: data.apkUrl,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
        },
      };
    }

    return { status: 'up-to-date', currentVersion };
  } catch (e: any) {
    return { status: 'error', message: e?.name === 'AbortError' ? 'Connection timed out.' : 'Could not reach update URL.' };
  }
}

export async function openUpdateDownload(apkUrl: string): Promise<void> {
  if (!apkUrl.startsWith('https://')) return;
  await Linking.openURL(apkUrl);
}
