/**
 * Web counterpart to `renderStore.ts`.
 *
 * The native version writes each ring's PNG to
 * `<documentDirectory>/ring-renders/<index>.png`. There's no such
 * directory on web, so renders go into localStorage as full data URIs —
 * which is what the callers hand us and what `<Image source={{ uri }} />`
 * wants back, so no encoding round-trip is needed here.
 *
 * Caveat worth knowing: localStorage caps out around 5 MB per origin, and
 * a captured ring PNG is a few hundred KB. Writes are best-effort — if the
 * quota is hit, the render simply isn't persisted and the in-memory cache
 * carries it for the session.
 */

const PREFIX = "lumiere:ring-renders/";

function storage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export async function saveRingRender(ringIndex: number, dataUri: string): Promise<void> {
  try {
    storage()?.setItem(`${PREFIX}${ringIndex}`, dataUri);
  } catch (err) {
    console.warn("[renderStore] save failed (likely quota):", err);
  }
}

export async function loadAllRingRenders(): Promise<Record<number, string>> {
  const s = storage();
  if (!s) return {};
  const out: Record<number, string> = {};
  try {
    for (let i = 0; i < s.length; i++) {
      const key = s.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const index = Number.parseInt(key.slice(PREFIX.length), 10);
      if (!Number.isInteger(index)) continue;
      const value = s.getItem(key);
      if (value) out[index] = value;
    }
  } catch (err) {
    console.warn("[renderStore] load failed:", err);
  }
  return out;
}

export async function clearRingRenders(): Promise<void> {
  const s = storage();
  if (!s) return;
  try {
    const doomed: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const key = s.key(i);
      if (key?.startsWith(PREFIX)) doomed.push(key);
    }
    // Collect first, then delete — removing during iteration reindexes.
    for (const key of doomed) s.removeItem(key);
  } catch (err) {
    console.warn("[renderStore] clear failed:", err);
  }
}
