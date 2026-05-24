/**
 * Equirectangular HDR/EXR loader.
 *
 * Returns a DataTexture configured for equirectangular reflection
 * sampling, cached per module id so the decode happens once regardless of
 * how many hooks ask for it.
 */

import * as THREE from "three";
import { RGBELoader, EXRLoader } from "three-stdlib";

import { assetArrayBuffer } from "./assetBuffer";

type LoadKind = "hdr" | "exr";

const cache = new Map<number, Promise<THREE.DataTexture>>();

/** Drop every cached decode. The textures themselves are plain CPU-side
 *  data (not bound to a GL context), so this is only needed if the caller
 *  wants to reclaim the memory. */
export function clearEnvTextureCache(): void {
  cache.clear();
}

export async function loadEnvTexture(
  moduleId: number,
  kind: LoadKind,
): Promise<THREE.DataTexture> {
  const hit = cache.get(moduleId);
  if (hit) return hit;

  const promise = (async () => {
    const buffer = await assetArrayBuffer(moduleId);

    const loader = kind === "hdr" ? new RGBELoader() : new EXRLoader();
    // Half float keeps values above 1.0, which is where the gem shader's
    // sparkle lives, at half the memory of full float.
    loader.setDataType(THREE.HalfFloatType);
    const parsed = loader.parse(buffer);

    // three's DataTexture constructor types `data` narrowly; the loaders
    // hand back the right shape, so cast through unknown rather than
    // copying the buffer.
    const tex = new (THREE.DataTexture as unknown as new (
      data: unknown,
      width: number,
      height: number,
      format: number,
      type: number,
    ) => THREE.DataTexture)(
      parsed.data as unknown as ArrayBufferView,
      parsed.width,
      parsed.height,
      parsed.format,
      parsed.type,
    );
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  })();

  cache.set(moduleId, promise);
  return promise;
}
