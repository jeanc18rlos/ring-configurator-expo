import { useEffect, useState } from "react";
import * as THREE from "three";
import type { GLTF } from "three-stdlib";

import { clearLoadGltfCache, loadGltf } from "./loadGltf";

const cache = new Map<number, GLTF>();

/** Drop every cached GLTF and dispose its GPU resources (geometries +
 *  materials + textures). Pair this with `clearLoadGltfCache()` so the
 *  underlying parse-promise cache is also wiped — otherwise the next
 *  `loadGltf(sameModule)` resolves to the same parsed scene tree and
 *  contaminates the new selection. */
export function clearGltfCache(): void {
  for (const gltf of cache.values()) {
    gltf.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry?.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m?.dispose();
      }
    });
  }
  cache.clear();
  clearLoadGltfCache();
}

export function useGltf(moduleId: number): GLTF | null {
  const [gltf, setGltf] = useState<GLTF | null>(() => (moduleId ? cache.get(moduleId) ?? null : null));

  useEffect(() => {
    if (!moduleId) {
      setGltf(null);
      return;
    }
    let cancelled = false;
    const cached = cache.get(moduleId);
    if (cached) {
      setGltf(cached);
      return;
    }
    loadGltf(moduleId).then((g) => {
      cache.set(moduleId, g);
      if (!cancelled) setGltf(g);
    });
    return () => {
      cancelled = true;
    };
  }, [moduleId]);

  return gltf;
}
