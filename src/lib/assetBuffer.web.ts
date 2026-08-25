/**
 * Web counterpart to `assetBuffer.ts`.
 *
 * expo-file-system is a warn-and-noop stub on web, so this goes through
 * `fetch` instead — which works because Metro serves bundled assets over
 * HTTP and `asset.uri` is already a URL there.
 */

import { Asset } from "expo-asset";

export async function assetArrayBuffer(moduleId: number): Promise<ArrayBuffer> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const res = await fetch(uri);
  if (!res.ok) {
    throw new Error(`[assetBuffer] ${res.status} ${res.statusText} for ${uri}`);
  }
  return res.arrayBuffer();
}
