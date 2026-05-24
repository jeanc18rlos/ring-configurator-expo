import * as THREE from "three";
import { EffectComposer, Bloom } from "@react-three/postprocessing";

export function Postprocessing() {
  return (
    <EffectComposer
      multisampling={0}
      stencilBuffer={false}
      frameBufferType={THREE.HalfFloatType}
    >
      <Bloom
        // Bloom without haze is a threshold/intensity trade, not a matter
        // of "less bloom". Few pixels qualifying but glowing hard reads as
        // glints on the facets; many pixels qualifying and spreading wide
        // reads as fog and detaches from the geometry.
        //
        // So: keep the bar high, then let what clears it burn.
        luminanceThreshold={0.88}
        luminanceSmoothing={0.2}
        // Well above the original 0.95. Only specular hits get here now,
        // and they should be bright enough to bloom convincingly.
        intensity={1.6}
        mipmapBlur
        // The haze dial. Large values pull in coarse mip levels, which is
        // what produced a blob the size of the whole ring; small values
        // keep the glow on the facet that caused it.
        radius={0.55}
      />
    </EffectComposer>
  );
}
