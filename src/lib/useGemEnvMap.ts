/**
 * Gem environment: the equirect HDR sampled directly by the gem shader.
 *
 * Distinct from the metal env — gems want bright compact sources that
 * flash facet by facet, metals want broad gradients.
 *
 * A jewellery light tent: neutral white sources, a peak two orders of
 * magnitude above the mean, and a dark band across the horizon so facets
 * flash as the stone turns rather than averaging to grey.
 */

import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber/native";
import * as THREE from "three";

import { loadEnvTexture } from "./loadEnvTexture";

const GEM_HDR_MODULE = require("../../assets/hdr/env-gem.exr");

export function useGemEnvMap(): THREE.DataTexture | null {
  const { gl, invalidate } = useThree();
  const [tex, setTex] = useState<THREE.DataTexture | null>(null);

  useEffect(() => {
    let cancelled = false;
    let mine: THREE.DataTexture | null = null;

    loadEnvTexture(GEM_HDR_MODULE, "exr")
      .then((shared) => {
        if (cancelled) return;
        // Clone per renderer. The decode is cached at module level so the
        // pixel data is shared, but GPU upload state is tracked per texture
        // per renderer — handing the same instance to a second context
        // leaves the gem sampling a texture the new context never uploaded,
        // and the stones render flat grey. A resize is enough to get here:
        // it rebuilds the canvas around the same cached decode.
        mine = shared.clone() as THREE.DataTexture;
        mine.needsUpdate = true;
        setTex(mine);
        invalidate();
      })
      .catch((err) => console.error("[useGemEnvMap] FAILED:", err));

    return () => {
      cancelled = true;
      setTex(null);
      // Only the clone — the shared decode stays cached for the next mount.
      mine?.dispose();
    };
  }, [gl, invalidate]);

  return tex;
}
