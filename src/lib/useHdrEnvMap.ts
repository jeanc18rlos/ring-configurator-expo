/**
 * Metal environment: sent through PMREMGenerator so PBR materials get
 * roughness-aware reflections via `scene.environment`.
 *
 * A neutral four-softbox product studio. The near-white sources matter:
 * anything this reflects prints straight onto the metal.
 */

import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber/native";
import * as THREE from "three";

import { loadEnvTexture } from "./loadEnvTexture";

const HDR_MODULE = require("../../assets/hdr/env-metal.hdr");

export type HdrEnv = {
  equirect: THREE.DataTexture;
  pmrem: THREE.Texture;
};

export function useHdrEnvMap(): HdrEnv | null {
  const { gl, invalidate } = useThree();
  const [env, setEnv] = useState<HdrEnv | null>(null);

  useEffect(() => {
    let cancelled = false;
    let myPmrem: THREE.Texture | null = null;

    (async () => {
      // The CPU-side decode is cached across renderers — same bytes either
      // way. PMREM is not: its output lives in a render target bound to one
      // GL context, so it is regenerated whenever `gl` changes and disposed
      // on unmount. Caching PMREM across renderers was the cause of "dark
      // metals" after a screen back-and-forth.
      const equirect = await loadEnvTexture(HDR_MODULE, "hdr");
      if (cancelled) return;

      const pmremGen = new THREE.PMREMGenerator(gl);
      pmremGen.compileEquirectangularShader();
      const target = pmremGen.fromEquirectangular(equirect);
      pmremGen.dispose();
      myPmrem = target.texture;

      if (cancelled) {
        myPmrem.dispose();
        return;
      }
      setEnv({ equirect, pmrem: myPmrem });
      invalidate();
    })().catch((err) => console.error("[useHdrEnvMap] FAILED:", err));

    return () => {
      cancelled = true;
      if (myPmrem) myPmrem.dispose();
    };
  }, [gl, invalidate]);

  return env;
}
