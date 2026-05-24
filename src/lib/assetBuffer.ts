/**
 * Read a bundled asset as an ArrayBuffer.
 *
 * Native path: expo-asset resolves the module to a local file, then
 * expo-file-system reads the bytes. `fetch` is unreliable against
 * `file://` URIs on Hermes, which is why this goes through File.
 *
 * See `assetBuffer.web.ts` for the web implementation — Metro picks that
 * one automatically when bundling for web.
 */

import { Asset } from "expo-asset";
import { File } from "expo-file-system";

export async function assetArrayBuffer(moduleId: number): Promise<ArrayBuffer> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  return new File(uri).arrayBuffer();
}
