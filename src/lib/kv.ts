/**
 * Small text key-value store, backed by files under the document
 * directory. Keys are filenames, so the on-disk layout is identical to
 * what the callers used before this abstraction existed.
 *
 * See `kv.web.ts` for the localStorage-backed web implementation — Metro
 * picks that one automatically when bundling for web.
 */

import { File, Paths } from "expo-file-system";

function fileFor(key: string): File {
  return new File(Paths.document, key);
}

export function kvGetSync(key: string): string | null {
  try {
    const f = fileFor(key);
    return f.exists ? f.textSync() : null;
  } catch {
    return null;
  }
}

export function kvSetSync(key: string, value: string): void {
  try {
    const f = fileFor(key);
    // write() throws on an existing file, so replace rather than append.
    if (f.exists) f.delete();
    f.create();
    f.write(value);
  } catch {
    // Best-effort persistence — a full or read-only disk shouldn't crash
    // the app over a theme preference.
  }
}

export async function kvGet(key: string): Promise<string | null> {
  try {
    const f = fileFor(key);
    return f.exists ? await f.text() : null;
  } catch {
    return null;
  }
}

export async function kvSet(key: string, value: string): Promise<boolean> {
  try {
    const f = fileFor(key);
    if (f.exists) f.delete();
    f.create();
    f.write(value);
    return true;
  } catch {
    return false;
  }
}
