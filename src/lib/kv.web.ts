/**
 * Web counterpart to `kv.ts`.
 *
 * expo-file-system is a warn-and-noop stub on web, so this uses
 * localStorage. Keys are namespaced to avoid colliding with anything else
 * on the origin. Every operation is defensive: localStorage throws in
 * private-browsing modes and when the quota is exhausted, and none of
 * these call sites are worth crashing over.
 */

const NAMESPACE = "lumiere:";

function storage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function kvGetSync(key: string): string | null {
  try {
    return storage()?.getItem(NAMESPACE + key) ?? null;
  } catch {
    return null;
  }
}

export function kvSetSync(key: string, value: string): void {
  try {
    storage()?.setItem(NAMESPACE + key, value);
  } catch {
    // Quota exceeded or storage disabled — persistence is best-effort.
  }
}

export async function kvGet(key: string): Promise<string | null> {
  return kvGetSync(key);
}

export async function kvSet(key: string, value: string): Promise<boolean> {
  try {
    const s = storage();
    if (!s) return false;
    s.setItem(NAMESPACE + key, value);
    return true;
  } catch {
    return false;
  }
}
