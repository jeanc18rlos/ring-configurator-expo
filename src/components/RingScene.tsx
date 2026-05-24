import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber/native";
import * as THREE from "three";

import { Ring } from "./Ring";
import { Lights } from "./Lights";
import { Postprocessing } from "./Postprocessing";
import { ContactShadow } from "./ContactShadow";
import { useRing } from "@/store/ring";
import { useTheme } from "@/lib/theme";
import { useHdrEnvMap } from "@/lib/useHdrEnvMap";
import { ringMotion, setInvalidate } from "@/lib/ringMotion";
import { clearBakeCache, createDiamondMaterial } from "@/lib/diamondShader";
import { clearGltfCache } from "@/lib/useGltf";

const VEL_DAMPING = 0.94;
const VEL_EPSILON = 0.0002;

/**
 * Fixed-camera rig with zoom damping. The ring rotates instead of the
 * camera (see the gesture rig in Ring.tsx — outerRef's parent group
 * pulls rotation from ringMotion every frame). With env-mapping fixed
 * to the world, this reads as a model on a turntable under static
 * studio lights — the conventional way to film jewelry.
 *
 * Rotation damping (the actual integration of rotationVel into
 * rotation) still happens here so the value applied to the object is
 * always in sync with the smoothed scalar the gesture handler writes.
 */
function CameraRig() {
  const { camera, invalidate } = useThree();
  const distRef = useRef(ringMotion.cameraBaseDist);

  useFrame(() => {
    const m = ringMotion;
    let active = false;

    if (Math.abs(m.rotationVel) > VEL_EPSILON) {
      m.rotation += m.rotationVel;
      m.rotationVel *= VEL_DAMPING;
      active = true;
    } else if (m.rotationVel !== 0) {
      m.rotationVel = 0;
    }
    if (Math.abs(m.rotationXVel) > VEL_EPSILON) {
      m.rotationX += m.rotationXVel;
      m.rotationXVel *= VEL_DAMPING;
      active = true;
    } else if (m.rotationXVel !== 0) {
      m.rotationXVel = 0;
    }

    // Distance damping toward zoom target.
    const targetDist = ringMotion.cameraBaseDist / useRing.getState().zoom;
    if (Math.abs(distRef.current - targetDist) > 0.001) {
      distRef.current += (targetDist - distRef.current) * 0.15;
      active = true;
    } else {
      distRef.current = targetDist;
    }

    // Camera stays planted on +Z looking at world origin. The user's
    // pan gestures rotate the OBJECT, not the camera.
    camera.position.set(0, 0, distRef.current);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    if (active) invalidate();
  });
  return null;
}

/**
 * Bridges the Canvas's invalidate() to:
 *   1. The store: any UI-driven store change (metal/stone/cut/etc.) requests
 *      a frame so the imperative scene-mutation subscribers in Ring.tsx get
 *      their changes drawn.
 *   2. The motion module: gesture handlers outside the Canvas call
 *      `ringMotion.invalidate()` to request a frame on drag/end.
 */
function InvalidateBridge() {
  const { invalidate } = useThree();
  useEffect(() => {
    setInvalidate(invalidate);
    const unsub = useRing.subscribe(() => invalidate());
    return () => {
      setInvalidate(() => {});
      unsub();
    };
  }, [invalidate]);
  return null;
}

/**
 * Pre-compile the diamond shader programs (both the cubemap-bake capture
 * program and the runtime render program) on Canvas mount, using a tiny
 * throwaway octahedron. Without this, the first real gem pays a ~150-300ms
 * GPU stall on its first frame while three.js compiles the program.
 *
 * Runs once per Canvas (gl context). The compiled programs live in the
 * renderer's program cache for the lifetime of the GL context, so every
 * subsequent gem material reuses them.
 */
function DiamondShaderWarmup() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    // 1x1 white texture stands in for the envMap — shader compile only
    // cares about uniform types, not contents.
    const stub = new THREE.DataTexture(
      new Uint8Array([255, 255, 255, 255]),
      1,
      1,
      THREE.RGBAFormat,
    );
    stub.needsUpdate = true;
    const geom = new THREE.OctahedronGeometry(0.01, 0);
    const mat = createDiamondMaterial(geom, stub, gl);
    // mat may be null if bake fails on a degenerate geom — the bake's
    // shader still compiled in that case, which was the goal. Best-effort.
    return () => {
      mat?.dispose();
      geom.dispose();
      stub.dispose();
    };
  }, [gl]);
  return null;
}

function HdrEnvironment() {
  const env = useHdrEnvMap();
  const { scene, invalidate } = useThree();
  useEffect(() => {
    if (!env) return;
    scene.environment = env.pmrem;
    scene.environmentIntensity = 1.0;
    invalidate();
    return () => {
      scene.environment = null;
    };
  }, [env, scene, invalidate]);
  return null;
}

/**
 * Opaque backdrop behind the ring, in the app's own background colour.
 *
 * Two jobs. First, it is what makes bloom composite correctly: with a
 * transparent canvas the background pixels have alpha 0, and bloom blurs
 * bright RGB out into them without carrying alpha along. The canvas then
 * composites premultiplied, where bright colour over near-zero alpha is an
 * invalid state, and the browser resolves it as a milky wash around the
 * geometry. The glow needs real pixels to land on.
 *
 * Second, it has to match the page exactly or the canvas reads as a
 * rectangle pasted onto it. That is why this is a mesh with `toneMapped`
 * off rather than `scene.background`: a background colour is tone mapped
 * along with the rest of the frame, and NeutralToneMapping darkens
 * #14110d enough to see the seam. An unmapped basic material passes the
 * colour straight through, so it lands on the page colour precisely.
 *
 * Sized to cover the frustum at its distance, and unlit so it stays flat.
 */
const FORWARD = new THREE.Vector3();

function StudioBackdrop() {
  const t = useTheme();
  const ref = useRef<THREE.Mesh>(null);

  // Pinned to the camera each frame rather than parked at a fixed z. The
  // rig moves the camera along its view axis to zoom, so any fixed
  // position is eventually either behind the camera or past the far plane
  // — which is exactly what happened when this derived its distance from
  // camera.far on first render, before the Canvas had applied its own.
  useFrame(({ camera }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const cam = camera as THREE.PerspectiveCamera;
    const dist = Math.min(cam.far * 0.5, 60);
    camera.getWorldDirection(FORWARD);
    mesh.position.copy(camera.position).addScaledVector(FORWARD, dist);
    mesh.quaternion.copy(camera.quaternion);
    // Cover the frustum at that distance, with margin for any aspect.
    const height = 2 * Math.tan((cam.fov * Math.PI) / 180 / 2) * dist;
    mesh.scale.setScalar(height * 1.6);
  });

  return (
    <mesh ref={ref} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={t.bg} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

export default function RingScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 50, near: 0.5, far: 500 }}
      frameloop="demand"
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        // Opaque. StudioBackdrop paints the same gradient the app-level
        // LinearGradient used to supply, and an opaque frame is what lets
        // bloom composite without haloing — see StudioBackdrop.
        alpha: false,
      }}
      style={{ backgroundColor: "transparent" }}
      onCreated={({ gl }) => {
        // Every gem cubemap bake belongs to the renderer that produced it.
        // Geometry outlives the renderer — it is cached by module id — and
        // the bake is keyed on geometry, so a new context would sample
        // textures owned by a dead one and the stones would render flat
        // grey. A browser window resize is enough to get here: it remounts
        // the canvas and builds a fresh context around the same geometry.
        //
        // The geometry cache has to go with it. clearBakeCache cannot empty
        // its WeakMap — there is no such method — so it relies on the keys
        // being collected. Those keys are BufferGeometry held alive by the
        // GLTF cache, so while that survives, the stale bake is still
        // reachable and gets handed straight back. Dropping both forces a
        // genuine re-parse and re-bake against this context.
        clearBakeCache();
        clearGltfCache();

        gl.toneMapping =
          ((THREE as unknown as { NeutralToneMapping?: THREE.ToneMapping })
            .NeutralToneMapping as THREE.ToneMapping | undefined) ??
          THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.setClearColor(0x000000, 1);
      }}
    >
      <StudioBackdrop />
      <Lights />
      <CameraRig />
      <InvalidateBridge />
      <HdrEnvironment />
      <DiamondShaderWarmup />
      <Suspense fallback={null}>
        <group position={[0, 0, 0]}>
          <ContactShadow />
          <Ring />
        </group>
      </Suspense>
      <Postprocessing />
    </Canvas>
  );
}
