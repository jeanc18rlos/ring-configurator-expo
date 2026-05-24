import { GLTFLoader, type GLTF } from "three-stdlib";

import { assetArrayBuffer } from "./assetBuffer";

const cache = new Map<number, Promise<GLTF>>();

/** Drop every cached parse promise. The parsed GLTF objects they resolve
 *  to are held by useGltf's own cache too, so this needs to be paired
 *  with clearGltfCache() in useGltf.ts. */
export function clearLoadGltfCache(): void {
  cache.clear();
}

export async function loadGltf(moduleId: number): Promise<GLTF> {
  const hit = cache.get(moduleId);
  if (hit) return hit;

  const promise = (async () => {
    try {
      const buffer = await assetArrayBuffer(moduleId);

      const loader = new GLTFLoader();
      const gltf = await loader.parseAsync(buffer, "");
      console.log("[loadGltf] parsed scene children:", gltf.scene.children.length);
      return gltf;
    } catch (err) {
      console.error("[loadGltf] FAILED:", err);
      throw err;
    }
  })();

  cache.set(moduleId, promise);
  return promise;
}
