/**
 * Disk-backed persistence for ring renders. Each ring's captured PNG is
 * written under `<documentDirectory>/ring-renders/<index>.png` so renders
 * survive app reloads. On boot we read whatever's there and rehydrate
 * the in-memory `ringRenderCache` in the store.
 *
 * Uses expo-file-system's new class-based API (SDK 54+) — File/Directory
 * instances with synchronous `write`, async `base64()`, etc.
 */

import { Directory, File, Paths } from "expo-file-system";

const DATA_URI_PREFIX = "data:image/png;base64,";

function getDir(): Directory {
  return new Directory(Paths.document, "ring-renders");
}

function getFile(ringIndex: number): File {
  return new File(getDir(), `${ringIndex}.png`);
}

function ensureDirSync(): void {
  const dir = getDir();
  if (!dir.exists) dir.create({ intermediates: true });
}

/** Write the given data URI to disk under the ring's index. */
export async function saveRingRender(ringIndex: number, dataUri: string): Promise<void> {
  try {
    ensureDirSync();
    const base64 = dataUri.startsWith(DATA_URI_PREFIX)
      ? dataUri.slice(DATA_URI_PREFIX.length)
      : dataUri;
    const file = getFile(ringIndex);
    // Overwrite if present — write() throws on existing files otherwise.
    if (file.exists) file.delete();
    file.create();
    file.write(base64, { encoding: "base64" });
  } catch (err) {
    console.warn("[renderStore] save failed:", err);
  }
}

/** Read every saved render. Returns a map keyed by ring index containing
 *  full data URIs ready for `<Image source={{ uri }} />`. */
export async function loadAllRingRenders(): Promise<Record<number, string>> {
  try {
    const dir = getDir();
    if (!dir.exists) return {};
    const out: Record<number, string> = {};
    const entries = dir.list();
    for (const entry of entries) {
      if (!(entry instanceof File)) continue;
      const m = entry.name.match(/^(\d+)\.png$/);
      if (!m) continue;
      const index = parseInt(m[1], 10);
      const b64 = await entry.base64();
      out[index] = `${DATA_URI_PREFIX}${b64}`;
    }
    return out;
  } catch (err) {
    console.warn("[renderStore] load failed:", err);
    return {};
  }
}

/** Wipe every cached render. Useful for a "regenerate renders" UX. */
export async function clearRingRenders(): Promise<void> {
  try {
    const dir = getDir();
    if (dir.exists) dir.delete();
  } catch (err) {
    console.warn("[renderStore] clear failed:", err);
  }
}
