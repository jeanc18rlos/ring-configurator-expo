import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber/native";
import * as THREE from "three";

import { useRing, type Metal, caratToScale, ringSizeToRadialScale } from "@/store/ring";
import { METAL, STONE_GEM } from "@/lib/materials";
import {
  TEST_RINGS,
  headModule,
  shankModule,
  cutForHead,
  bespokeBaseModule,
} from "@/lib/models";
import { stripBaseGem } from "@/lib/bespokeBase";
import { useGltf } from "@/lib/useGltf";
import { useStudioEnvMap } from "@/lib/useStudioEnvMap";
import { useHdrEnvMap } from "@/lib/useHdrEnvMap";
import { useGemEnvMap } from "@/lib/useGemEnvMap";
import { ringMotion } from "@/lib/ringMotion";
import {
  createDiamondMaterial,
  updateDiamondMatrix,
  CUT_DIAMOND_PARAMS,
} from "@/lib/diamondShader";
import { auditGemGeometry, dumpSceneMeshes } from "@/lib/geometryAudit";

// Classify each mesh by the **name of the material on its slot**, not by the
// mesh's own name (these exports leave every mesh node named
// "undefined"). Names like "Gem 01", "Diamond", "ROUND", "MARQUSE" mark
// stones; "Metal 01", "Heads", "Layer 16", "Pink", "Green" mark band metal.
const GEM_NAME_RE = /(\bgem|diamond|brilliant|brillant|crystal|\bcz\b|\bround\b|marquse|marquise|\bpear\b|\boval\b|princess|cushion)/i;

type SlotKind = "gem" | "metal";

function classifyMaterial(mat: THREE.Material | undefined): SlotKind {
  // Strict: only meshes whose material slot is NAMED with a gem keyword
  // get the diamond shader. Everything else — including unnamed slots and
  // anything matching a metal-name — is treated as metal. No optical,
  // metalness, IOR, or transparency fallbacks; those false-positive on
  // CAD exports that set KHR_materials_ior on metal slots.
  //
  // EXCEPTION: a ShaderMaterial is a previously-assigned diamond material
  // surviving from an earlier Canvas mount (e.g. when AR mode opens a
  // fresh Canvas but `useGltf` returns the cached scene). Without this
  // check, the gem mesh gets re-classified as metal and renders as a
  // shiny blob in AR.
  if (!mat) return "metal";
  if (mat instanceof THREE.ShaderMaterial) return "gem";
  const name = (mat.name || "").trim();
  if (name && GEM_NAME_RE.test(name)) return "gem";
  return "metal";
}

function meshSlotKind(mesh: THREE.Mesh): SlotKind {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return classifyMaterial(mat as THREE.Material | undefined);
}

const RING_TARGET_SIZE = 4.2;

// Geometries we've already re-centred for the gem-bake step. Guards against
// the same shared BufferGeometry getting double-shifted if the gem regex
// matches several meshes pointing at it.
const recentredGeometries = new WeakSet<THREE.BufferGeometry>();

/**
 * Shift a gem mesh's geometry vertices so its bbox centre sits at the
 * geometry origin, then offset `mesh.position` by the inverse so the
 * stone stays in the same spot visually. Done before the diamond shader
 * bakes — the bake projects rays from origin through the geometry, so
 * an off-origin gem renders dark.
 */
function recentreGeometryForGemBake(mesh: THREE.Mesh): void {
  const geom = mesh.geometry;
  if (!geom || recentredGeometries.has(geom)) return;
  geom.computeBoundingBox();
  const bb = geom.boundingBox;
  if (!bb) return;
  const c = bb.getCenter(new THREE.Vector3());
  const halfMax = Math.max(
    bb.max.x - bb.min.x,
    bb.max.y - bb.min.y,
    bb.max.z - bb.min.z,
  ) / 2;
  // Tolerance: anything closer than 5% of halfMax is fine — typical
  // well-authored gems land at centre (0, 0, 0). Only shift when the
  // offset is meaningful.
  if (c.length() < halfMax * 0.05) {
    recentredGeometries.add(geom);
    return;
  }
  geom.translate(-c.x, -c.y, -c.z);
  geom.computeBoundingBox();
  // Compensate the mesh position so world placement is unchanged. The
  // gem mesh nodes ship with identity rotation/scale on these GLBs, so
  // adding `c` directly in parent space recovers the original world
  // location. If a future GLB authors a rotation on the gem node, we'd
  // need to map `c` through that quaternion — out of scope until needed.
  mesh.position.add(c);
  mesh.updateMatrix();
  recentredGeometries.add(geom);
}

type HeadAnchor = {
  group: THREE.Group;
  origPos: THREE.Vector3;
  bottomY: number;
};

/**
 * Resize the whole head (basket + prongs + gem) uniformly, pivoting on
 * the bottom of the head's combined bbox. The authored group.position is
 * the position at scale 1; as we shrink, we lift the group by
 * (1 - s) * bottomY so the bottom of the basket stays seated where it
 * meets the shank. Uniform scale only.
 */
function applyHeadCarat(anchor: HeadAnchor | null, carat: number): void {
  if (!anchor) return;
  const s = caratToScale(carat);
  anchor.group.scale.setScalar(s);
  anchor.group.position.copy(anchor.origPos);
  // Translate so the pivot height holds still while the group scales.
  anchor.group.position.y += (1 - s) * anchor.bottomY;
  anchor.group.updateMatrix();
  anchor.group.updateMatrixWorld(true);
}

/**
 * Bbox of an object's contents in the object's PARENT space — applies
 * the object's own matrix and each descendant's local matrix but ignores
 * everything above it. Useful for measuring a sub-tree's extent in the
 * coordinate frame of whatever wrapper group it sits in.
 */
function computeLocalContentBbox(root: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  const corners = [
    new THREE.Vector3(), new THREE.Vector3(),
    new THREE.Vector3(), new THREE.Vector3(),
    new THREE.Vector3(), new THREE.Vector3(),
    new THREE.Vector3(), new THREE.Vector3(),
  ];
  function walk(o: THREE.Object3D, parentMatrix: THREE.Matrix4) {
    o.updateMatrix();
    const m = new THREE.Matrix4().multiplyMatrices(parentMatrix, o.matrix);
    if (o instanceof THREE.Mesh && o.geometry) {
      o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox;
      if (bb) {
        corners[0].set(bb.min.x, bb.min.y, bb.min.z);
        corners[1].set(bb.min.x, bb.min.y, bb.max.z);
        corners[2].set(bb.min.x, bb.max.y, bb.min.z);
        corners[3].set(bb.min.x, bb.max.y, bb.max.z);
        corners[4].set(bb.max.x, bb.min.y, bb.min.z);
        corners[5].set(bb.max.x, bb.min.y, bb.max.z);
        corners[6].set(bb.max.x, bb.max.y, bb.min.z);
        corners[7].set(bb.max.x, bb.max.y, bb.max.z);
        for (const c of corners) {
          c.applyMatrix4(m);
          box.expandByPoint(c);
        }
      }
    }
    for (const child of o.children) walk(child, m);
  }
  walk(root, new THREE.Matrix4().identity());
  return box;
}

function findStoneMeshes(scene: THREE.Object3D): Set<THREE.Mesh> {
  const gems = new Set<THREE.Mesh>();
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && meshSlotKind(o) === "gem") gems.add(o);
  });
  return gems;
}

/**
 * Build one MeshPhysicalMaterial per metal, ever, per Ring instance.
 * Picking a metal swaps which one a mesh references — never reallocates.
 */
function buildMetalMaterials(): Record<Metal, THREE.MeshPhysicalMaterial> {
  const out = {} as Record<Metal, THREE.MeshPhysicalMaterial>;
  for (const m of Object.keys(METAL) as Metal[]) {
    out[m] = new THREE.MeshPhysicalMaterial(METAL[m]);
  }
  return out;
}

export function Ring() {
  const fitRef = useRef<THREE.Group | null>(null);

  // Component only re-renders when the GLB module to load actually changes,
  // i.e. when the user picks a new cut/headStyle/shank. Metal and stone
  // changes are handled imperatively via store.subscribe below — they never
  // hit React's reconciliation.
  const testRingIndex = useRing((s) => s.testRingIndex);
  const headStyle = useRing((s) => s.headStyle);
  const shank = useRing((s) => s.shank);

  // Two modes:
  //   single  — one monolithic GLB (gems + band in one tree). head + shank
  //             load the same module so FitGroup's `single = head === shank`
  //             path is taken.
  //   bespoke — a constant base band (copy of single-stone-ring with the
  //             centre stone stripped) sits underneath; head + shank GLBs
  //             layer on top. Pivot derives from the base so swaps don't
  //             drift.
  const ring = TEST_RINGS[testRingIndex] ?? TEST_RINGS[0];
  const isBespoke = ring.kind === "bespoke";
  const headModId  = isBespoke ? headModule(headStyle) : ring.kind === "single" ? ring.module : 0;
  const shankModId = isBespoke ? shankModule(shank)    : ring.kind === "single" ? ring.module : 0;
  const baseModId  = isBespoke ? bespokeBaseModule() : 0;
  const headGltf  = useGltf(headModId);
  const shankGltf = useGltf(shankModId);
  const baseGltfRaw = useGltf(baseModId);
  // Strip the original centre stone from the bespoke base exactly once
  // per loaded scene. useGltf caches GLTFs across the session, so this
  // mutation is idempotent — subsequent loads return the already-pruned
  // scene.
  const baseGltf = useMemo(() => {
    if (!isBespoke || !baseGltfRaw) return null;
    stripBaseGem(baseGltfRaw.scene);
    return baseGltfRaw;
  }, [isBespoke, baseGltfRaw]);
  const studioEnv = useStudioEnvMap();
  const hdrEnv = useHdrEnvMap();
  const gemEnv = useGemEnvMap();
  // Gem env: prefer the dedicated jewelry HDR when ready, fall back to the
  // metal env, then to the procedural studio while everything loads.
  const envMap = gemEnv ?? hdrEnv?.equirect ?? studioEnv;
  // `wireUpEnv` (pinned): captures the FIRST env that becomes available
  // and pins it as the wire-up trigger so the gem effect doesn't re-run
  // on every env upgrade (studio → hdr → gem). The bake is geometry-only
  // — re-running it would rebake 131 cubemaps for nothing.
  //
  // `latestEnvRef`: always tracks the most recent env, read via closure
  // inside the wire-up effect. Without this, switching rings re-runs the
  // wire-up effect and creates new materials with the now-stale pinned
  // env — and the upgrade effect doesn't refire because `envMap` itself
  // hasn't changed, so the new gems stay on studio env forever.
  const initialEnvRef = useRef<THREE.Texture | null>(null);
  if (!initialEnvRef.current && envMap) initialEnvRef.current = envMap;
  const wireUpEnv = initialEnvRef.current;
  const latestEnvRef = useRef<THREE.Texture | null>(null);
  latestEnvRef.current = envMap;
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);

  // Apply a baked pose if the current ring has one (set via BAKE POSE
  // in CanvasActions dev mode). Writes ringMotion directly so the
  // gesture group + CameraRig pick it up on the very next frame.
  useEffect(() => {
    const preset = useRing.getState().ringPosePresets[testRingIndex];
    if (preset) {
      ringMotion.rotation = preset.rotation;
      ringMotion.rotationX = preset.rotationX;
      ringMotion.rotationVel = 0;
      ringMotion.rotationXVel = 0;
      useRing.getState().setZoom(preset.zoom);
    } else {
      ringMotion.rotation = 0;
      ringMotion.rotationX = 0;
      ringMotion.rotationVel = 0;
      ringMotion.rotationXVel = 0;
      useRing.getState().setZoom(1);
    }
  }, [testRingIndex]);

  // Allocated lazily, once per Ring lifetime. We swap mesh.material refs,
  // never `new THREE.MeshPhysicalMaterial(...)` again per change.
  const metalMatsRef = useRef<Record<Metal, THREE.MeshPhysicalMaterial> | null>(null);
  if (!metalMatsRef.current) metalMatsRef.current = buildMetalMaterials();

  // Mesh sets discovered when GLBs load.
  const headBandMeshesRef = useRef<THREE.Mesh[]>([]);
  const shankBandMeshesRef = useRef<THREE.Mesh[]>([]);
  const baseBandMeshesRef = useRef<THREE.Mesh[]>([]);
  const gemMatsRef = useRef<THREE.ShaderMaterial[]>([]);

  // On unmount: dispose every metal material AND any gem ShaderMaterial
  // that survived the per-effect cleanup. Without this, switching screens
  // leaks ~6 MeshPhysicalMaterials per Ring lifecycle (plus their derived
  // GPU programs/textures).
  useEffect(() => {
    return () => {
      if (metalMatsRef.current) {
        for (const m of Object.values(metalMatsRef.current)) m.dispose();
        metalMatsRef.current = null;
      }
      for (const m of gemMatsRef.current) m.dispose();
      gemMatsRef.current = [];
    };
  }, []);

  // Wire head GLB: assign current metal + diamond shader to its meshes.
  // Reads current store values via getState (no subscription).
  useEffect(() => {
    if (!headGltf || !wireUpEnv || !gl) return;
    const envForMaterials = latestEnvRef.current ?? wireUpEnv;
    dumpSceneMeshes(headGltf.scene, "test-ring");
    const gemMeshes = findStoneMeshes(headGltf.scene);
    const band: THREE.Mesh[] = [];

    const state = useRing.getState();
    const headMat = metalMatsRef.current![state.headMetal];
    const headCut = isBespoke ? cutForHead(state.headStyle) : state.cut;
    const cutParams = CUT_DIAMOND_PARAMS[headCut];

    // One diamond material PER MESH — the shader carries a per-mesh
    // `modelMatrix3` uniform (gem orientation), so sharing one material
    // across multiple stones collapses them all to the last mesh's pose.
    // The expensive normal-cubemap bake is cached on geometry inside
    // diamondShader.ts (bakeCache WeakMap), so per-mesh materials are
    // cheap when many stones share geometry (Twin Stack pavé etc.).
    const createdMats: THREE.ShaderMaterial[] = [];
    for (const mesh of gemMeshes) {
      // Re-centre gem geometry so its bbox centre lands on origin. The
      // diamond shader bakes a cubemap projected from origin through the
      // geometry — if vertices are offset (e.g. the emerald head was
      // exported with the gem's geometry origin at the basket bottom
      // rather than at the gem centre), the bake is wrong and the stone
      // renders dark / flat. Translate the geometry in place and
      // compensate via mesh.position so the world placement is unchanged.
      recentreGeometryForGemBake(mesh);
      auditGemGeometry(mesh.geometry, `head/${headCut}/${mesh.name || "unnamed"}`);
      // NO bakeKey here — the cubemap is keyed per-geometry-content.
      // Each pavé stone is a slightly distinct mesh per position, so a
      // single material-name-keyed bake from one stone would not match the
      // other 60+ unique shapes. The signature cache still dedupes
      // truly-identical geometries (e.g. 4-fold symmetry around a band).
      const created = createDiamondMaterial(
        mesh.geometry,
        envForMaterials,
        gl,
        { ...STONE_GEM[state.stone], ...cutParams },
        mesh,
      );
      if (!created) continue;
      mesh.material = created;
      createdMats.push(created);
      gemMatsRef.current.push(created);
      // The gesture group rotates every frame, so each gem's
      // matrixWorld changes too. Refresh the diamond shader's
      // modelMatrix3 / inverseModelMatrix3 uniforms before each draw
      // so refraction directions stay correct as the ring spins.
      mesh.onBeforeRender = () => {
        updateDiamondMatrix(created, mesh);
      };
    }

    // For a single-stone ring the fit pass moves the metal out of this GLB
    // and into the shank wrapper, so that the band can scale with ring size
    // independently of the stone. Traversing the GLB alone would then find
    // only the gem and leave this list empty — which silently kills the
    // metal control, because this effect re-runs once the env map loads.
    // Walking from the shared parent finds the meshes under either wrapper,
    // before or after the move.
    // head and shank resolve to the same GLB for a single-stone ring.
    const isSingle = shankGltf === headGltf;
    // Two levels up from the GLB scene is the group holding both wrappers,
    // reached through the scene graph rather than a ref since those live in
    // another component. Falls back to the GLB before it is mounted.
    const bandRoot: THREE.Object3D =
      (isSingle ? headGltf.scene.parent?.parent : null) ?? headGltf.scene;

    bandRoot.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        // Shadows disabled — ContactShadow is a no-op now.
        o.castShadow = false;
        o.receiveShadow = false;
        if (!gemMeshes.has(o)) {
          o.material = headMat;
          band.push(o);
        }
      }
    });

    headBandMeshesRef.current = band;
    invalidate();
    // Gem materials wired + initial bake done — release the loading overlay.
    useRing.getState().setViewerLoading(false);

    return () => {
      const owned = new Set(createdMats);
      gemMatsRef.current = gemMatsRef.current.filter((m) => {
        if (owned.has(m)) {
          m.dispose();
          return false;
        }
        return true;
      });
    };
  }, [headGltf, wireUpEnv, gl, invalidate]);

  // Env upgrade: when a higher-quality env arrives (studio → hdr → gem),
  // patch the uniform on every live gem material in place. No re-bake,
  // no shader recompile, no material re-creation. The diamond shader's
  // cubemap encodes geometry — it doesn't depend on env at all.
  useEffect(() => {
    if (!envMap) return;
    for (const mat of gemMatsRef.current) {
      mat.uniforms.envMap.value = envMap;
    }
    invalidate();
  }, [envMap, invalidate]);

  // Head + shank load the same GLB; skip the shank pass so we don't
  // double-process the same scene.
  useEffect(() => {
    if (shankGltf === headGltf) return;
    if (!shankGltf || !wireUpEnv || !gl) return;
    const envForMaterials = latestEnvRef.current ?? wireUpEnv;
    const gemMeshes = findStoneMeshes(shankGltf.scene);
    const band: THREE.Mesh[] = [];

    const state = useRing.getState();
    const shankMat = metalMatsRef.current![state.shankMetal];
    const headCut = isBespoke ? cutForHead(state.headStyle) : state.cut;
    const cutParams = CUT_DIAMOND_PARAMS[headCut];

    const createdMats: THREE.ShaderMaterial[] = [];
    for (const mesh of gemMeshes) {
      auditGemGeometry(mesh.geometry, `shank/${state.shank}/${mesh.name || "unnamed"}`);
      const created = createDiamondMaterial(
        mesh.geometry,
        envForMaterials,
        gl,
        { ...STONE_GEM[state.stone], ...cutParams },
        mesh,
      );
      if (!created) continue;
      mesh.material = created;
      createdMats.push(created);
      gemMatsRef.current.push(created);
    }

    shankGltf.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = false;
        o.receiveShadow = false;
        if (!gemMeshes.has(o)) {
          o.material = shankMat;
          band.push(o);
        }
      }
    });

    shankBandMeshesRef.current = band;
    invalidate();

    return () => {
      const owned = new Set(createdMats);
      gemMatsRef.current = gemMatsRef.current.filter((m) => {
        if (owned.has(m)) {
          m.dispose();
          return false;
        }
        return true;
      });
    };
  }, [shankGltf, headGltf, wireUpEnv, gl, invalidate]);

  // Wire the bespoke base scene: assign current metal to its band meshes.
  // Gems have already been stripped by stripBaseGem, so this scene contains
  // band metal only — no shader material allocation here.
  useEffect(() => {
    if (!baseGltf) return;
    const band: THREE.Mesh[] = [];
    const state = useRing.getState();
    const headMat = metalMatsRef.current![state.headMetal];
    baseGltf.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = false;
        o.receiveShadow = false;
        o.material = headMat;
        band.push(o);
      }
    });
    baseBandMeshesRef.current = band;
    invalidate();
    return () => {
      baseBandMeshesRef.current = [];
    };
  }, [baseGltf, invalidate]);

  // Imperative bridge: zustand selectors → scene mutations. Each subscriber
  // fires ONLY when its own slice changes, and the callback mutates three.js
  // objects directly. Ring itself never re-renders on these changes.
  useEffect(() => {
    const unsubHeadMetal = useRing.subscribe(
      (s) => s.headMetal,
      (metal: Metal) => {
        const mat = metalMatsRef.current![metal];
        for (const m of headBandMeshesRef.current) m.material = mat;
        for (const m of baseBandMeshesRef.current) m.material = mat;
        invalidate();
      },
    );
    const unsubShankMetal = useRing.subscribe(
      (s) => s.shankMetal,
      (metal: Metal) => {
        const mat = metalMatsRef.current![metal];
        for (const m of shankBandMeshesRef.current) m.material = mat;
        invalidate();
      },
    );
    const unsubStone = useRing.subscribe(
      (s) => s.stone,
      (stone) => {
        // Mutate uniforms in place — keeps the compiled shader and the
        // baked normal cubemap (per-geometry WeakMap) intact. No shader
        // recompile, no GPU allocation.
        const opts = STONE_GEM[stone];
        for (const mat of gemMatsRef.current) {
          const u = mat.uniforms;
          if (opts.color) (u.color.value as THREE.Color).set(opts.color);
          if (opts.refractiveIndex !== undefined)
            u.refractiveIndex.value = opts.refractiveIndex;
          if (opts.rIndexDelta !== undefined)
            u.rIndexDelta.value = opts.rIndexDelta;
          if (opts.environmentIntensity !== undefined)
            u.envMapIntensity.value = opts.environmentIntensity;
          if (opts.absorptionFactor !== undefined)
            u.absorptionFactor.value = opts.absorptionFactor;
          if (opts.reflectivity !== undefined)
            u.reflectivity.value = opts.reflectivity;
          if (opts.boostFactors !== undefined) {
            (u.boostFactors.value as THREE.Vector3).set(
              opts.boostFactors[0],
              opts.boostFactors[1],
              opts.boostFactors[2],
            );
          }
          if (opts.colorCorrection !== undefined) {
            (u.colorCorrection.value as THREE.Vector3).set(
              opts.colorCorrection[0],
              opts.colorCorrection[1],
              opts.colorCorrection[2],
            );
          }
        }
        invalidate();
      },
    );
    return () => {
      unsubHeadMetal();
      unsubShankMetal();
      unsubStone();
    };
  }, [invalidate]);

  // The diamond shader uses three.js's built-in uniforms (cameraPosition,
  // modelMatrix, viewMatrix) so we don't need to push per-frame matrices.
  // Nothing else changes per frame on the gems.

  if (!headGltf || !shankGltf) return null;
  if (isBespoke && !baseGltf) return null;

  return (
    <FitGroup
      head={headGltf.scene}
      shank={shankGltf.scene}
      base={baseGltf?.scene ?? null}
      fitRef={fitRef}
    />
  );
}

function FitGroup({
  head,
  shank,
  base,
  fitRef,
}: {
  head: THREE.Object3D;
  shank: THREE.Object3D;
  base: THREE.Object3D | null;
  fitRef: React.MutableRefObject<THREE.Group | null>;
}) {
  const gestureRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const headScaleRef = useRef<THREE.Group>(null);
  const headAnchorRef = useRef<HeadAnchor | null>(null);
  // Wrapper around the shank for ring-size radial scaling. Scaled
  // non-uniformly — X and Z scale together (the radial plane / band
  // circumference), Y stays at 1 so the band's height across the finger
  // doesn't squash or stretch.
  const shankScaleRef = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const setRingBottomY = useRing((s) => s.setRingBottomY);

  // Drive the GESTURE group from ringMotion every frame. CameraRig
  // smooths rotationVel/rotationXVel into rotation/rotationX; we read
  // those here and apply them to the object so the camera can stay
  // still at +Z and the ring is what spins. YXZ Euler order keeps yaw
  // and pitch independent for the typical gesture range.
  useFrame(() => {
    const g = gestureRef.current;
    if (!g) return;
    g.rotation.order = "YXZ";
    if (g.rotation.x !== ringMotion.rotationX) g.rotation.x = ringMotion.rotationX;
    if (g.rotation.y !== ringMotion.rotation) g.rotation.y = ringMotion.rotation;
  });

  // In TEST_RING mode, head and shank are the same scene object; the
  // useEffect/JSX below handle this by only adding one primitive.
  const single = head === shank;

  // The auto-orient is derived from the FIRST head+shank loaded into this
  // FitGroup. Bespoke swaps the head (or the shank) into the same group —
  // re-running the orient each time would snap the ring back to the
  // canonical pose, destroying the user's current view. We capture it
  // once and on subsequent swaps only re-fit scale + camera distance.
  const orientedOnceRef = useRef(false);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const orientedAlready = orientedOnceRef.current;

    if (!orientedAlready) {
      outer.scale.set(1, 1, 1);
      outer.position.set(0, 0, 0);
      outer.rotation.set(0, 0, 0);
      inner.position.set(0, 0, 0);
      inner.rotation.set(0, 0, 0);
      outer.updateMatrixWorld(true);
    } else {
      // Preserve outer.rotation. Just clear scale/position so the bbox
      // computations below see geometry at native size, then re-apply.
      outer.scale.set(1, 1, 1);
      outer.position.set(0, 0, 0);
      inner.position.set(0, 0, 0);
      outer.updateMatrixWorld(true);
    }

    // A single-stone ring arrives as one GLB, so head and shank are the
    // same object and the whole thing sits in the head wrapper. That makes
    // carat scale the entire ring and leaves ring size with nothing to act
    // on, since the shank wrapper is empty.
    //
    // Move the metal into the shank wrapper, leaving the gem in the head
    // wrapper. Carat then scales the stone alone — which is what the store
    // documents, pivoting on the pavilion tip — and ring size scales the
    // band. attach() rather than add() so world transforms survive the
    // move; the GLB nests its meshes under nodes with their own offsets.
    if (single && shankScaleRef.current) {
      const shankGroup = shankScaleRef.current;
      const metal: THREE.Mesh[] = [];
      head.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && meshSlotKind(mesh) !== "gem") metal.push(mesh);
      });
      for (const m of metal) {
        if (m.parent !== shankGroup) shankGroup.attach(m);
      }
    }

    const combined = new THREE.Box3().expandByObject(head);
    if (!single) combined.expandByObject(shank);
    // In single mode the metal now lives in the shank wrapper, so the head
    // alone no longer describes the ring.
    else if (shankScaleRef.current) combined.expandByObject(shankScaleRef.current);
    if (base) combined.expandByObject(base);
    const size = combined.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    if (!isFinite(maxDim) || maxDim <= 0) return;

    // In single (test-ring) mode, keep the mesh at its native scale so the
    // diamond shader's cubemap (baked from raw position attribute) lines
    // up exactly with the rendered mesh's modelMatrix. Camera distance
    // adapts via CameraRig instead.
    const scale = single ? 1.0 : RING_TARGET_SIZE / maxDim;

    // Pivot from the BAND only — excluding gems prevents a solitaire's
    // single big stone from biasing the centroid (which made the diamond
    // look off-axis on the 6-prong ring). In multi mode we already pass
    // just the shank; in single mode we re-walk the scene and skip any
    // mesh whose material is a ShaderMaterial (= gem) or whose slot name
    // matches the gem regex (catches the wire-up race where Ring's
    // material-swap useEffect hasn't run yet).
    const bandBox = new THREE.Box3();
    let bandFound = false;
    const collectBand = (root: THREE.Object3D) => {
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        if (o.material instanceof THREE.ShaderMaterial) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (m && /(gem|diamond|brilliant|brillant|crystal|cz|round|marquse|marquise|pear|oval|princess|cushion)/i.test(m.name || "")) return;
        bandBox.expandByObject(o);
        bandFound = true;
      });
    };
    // When the bespoke base is present, derive pivot from the BASE only.
    // That base is constant across head/shank swaps, so the pivot stays
    // pinned — head/shank swaps can't drift the ring downward or sideways.
    if (base) {
      collectBand(base);
    } else {
      collectBand(head);
      if (!single) collectBand(shank);
    }
    const pivotBox = bandFound ? bandBox : combined;
    const pivot = pivotBox.getCenter(new THREE.Vector3());

    // INNER's pivot offset always updates so the new geometry's band
    // centre still lands on world origin — without this, a swapped head
    // with a slightly different bbox would drift sideways.
    inner.position.set(-pivot.x, -pivot.y, -pivot.z);

    // Auto-orient: figure out which way the gems sit relative to the band
    // and rotate the whole piece so that direction points world +Y (gem
    // on top, table facing camera). Different artists use different "up"
    // conventions (some -Y, some -Z) so a hard-coded rotation only works
    // for one set. We compute a per-ring rotation that lands them all in
    // a consistent "standing" pose.
    const GEM_RE_LOCAL =
      /(gem|diamond|brilliant|brillant|crystal|cz|round|marquse|marquise|pear|oval|princess|cushion)/i;
    const gemCentroid = new THREE.Vector3();
    let gemSamples = 0;
    const collectGemCenter = (root: THREE.Object3D) => {
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        const looksGem =
          o.material instanceof THREE.ShaderMaterial ||
          (m && GEM_RE_LOCAL.test(m.name || ""));
        if (!looksGem) return;
        const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
        gemCentroid.add(c);
        gemSamples++;
      });
    };
    collectGemCenter(head);
    if (!single) collectGemCenter(shank);

    // After `inner.position = -pivot`, world space is centered on the
    // BAND. The gem centroid is in INNER's coord frame, so we subtract
    // pivot too. The remaining vector is "where gems sit relative to
    // band centre" in object/inner space.
    if (gemSamples > 0) gemCentroid.divideScalar(gemSamples).sub(pivot);

    // If the centroid magnitude is meaningful (gems are off-axis, ≥ 4%
    // of the ring's size), align it to +Y. Otherwise the gems are
    // distributed symmetrically (pavé bands, eternity rings) — fall
    // back to the historical -π/2 X rotation that worked best for those.
    // No forward tilt: the user expects to see the ring head-on by
    // default. Tilt comes from gesture rotation, not auto-orient.
    //
    // SKIP on subsequent runs: re-deriving rotation when the user
    // swaps a bespoke head/shank would snap the ring back to the
    // canonical pose, undoing whatever angle the user dragged to.
    if (!orientedAlready) {
      const threshold = Math.max(maxDim * 0.04, 0.1);
      if (gemSamples > 0 && gemCentroid.length() > threshold) {
        const up = gemCentroid.clone().normalize();
        const target = new THREE.Vector3(0, 1, 0);
        outer.quaternion.setFromUnitVectors(up, target);
      } else {
        // Symmetric gem placement (halo + pavé band). Bespoke heads
        // author with gems already at +Y, so identity is the correct
        // standing pose. The previous -π/2 X rotation laid the ring on
        // its back which read as "rotation broken" for bespoke.
        outer.rotation.set(0, 0, 0);
      }
      orientedOnceRef.current = true;
    }
    outer.scale.setScalar(scale);
    outer.updateMatrixWorld(true);

    // True auto-fit: now that the per-ring rotation is in place, compute
    // the POST-rotation world bbox and re-centre the outer group so its
    // bbox sits exactly on world origin. Then size the camera distance
    // from FOV so the bbox fills the square canvas with consistent
    // padding. This makes every ring frame identically regardless of
    // authored coordinate convention.
    const worldBox = new THREE.Box3().setFromObject(outer);
    if (isFinite(worldBox.min.y) && isFinite(worldBox.max.y)) {
      const center = worldBox.getCenter(new THREE.Vector3());
      // Shift outer so the bbox center lands at world origin (the point
      // CameraRig is aimed at). This pass also flushes matrixWorld so
      // the next bbox read is post-shift.
      outer.position.sub(center);
      outer.updateMatrixWorld(true);

      const shiftedBox = new THREE.Box3().setFromObject(outer);
      const size = shiftedBox.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);

      // Camera FOV is 50° (perspective vertical). For a square canvas
      // both axes use the same FOV. The minimum distance that fits
      // halfMax inside the frustum at that FOV is halfMax / tan(FOV/2).
      // 1.15× pads the edges so the piece doesn't kiss the bezel.
      const fovRad = (50 * Math.PI) / 180;
      const halfMax = maxDim * 0.5;
      const fitDist = (halfMax / Math.tan(fovRad / 2)) * 1.15;
      ringMotion.cameraBaseDist = Math.max(0.1, fitDist);

      // ContactShadow now lives at the bottom of the centred bbox.
      setRingBottomY(shiftedBox.min.y - 0.02);
    }

    const refreshGemMatrices = (root: THREE.Object3D) => {
      root.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) {
          const m = o.material;
          if (m.uniforms && m.uniforms.modelMatrix3 && m.uniforms.inverseModelMatrix3) {
            updateDiamondMatrix(m, o);
          }
        }
      });
    };
    refreshGemMatrices(head);
    if (!single) refreshGemMatrices(shank);

    invalidate();
    if (fitRef) fitRef.current = outer;

    // Capture head-scale anchor: bottomY of the head's combined geometry
    // in the scale wrapper's local frame (independent of FitGroup's outer
    // rotation/scale), plus the wrapper's authored position at scale 1.
    // applyHeadCarat pivots on this bottom so the basket stays seated on
    // the shank when the user drops to a smaller carat.
    const headGroup = headScaleRef.current;
    if (headGroup) {
      headGroup.scale.setScalar(1);
      headGroup.position.set(0, 0, 0);
      headGroup.updateMatrix();
      const headBox = computeLocalContentBbox(head);
      if (isFinite(headBox.min.y)) {
        // Where the group holds still as it scales.
        //
        // Bespoke scales the whole head — basket, prongs and stone — so the
        // pavilion tip is right: the basket stays seated on the shank.
        //
        // A single-stone ring is one GLB, so only the gem scales and the
        // setting is fixed. Pinning the tip there drops a smaller stone
        // straight down into the prong cup, where the basket hides it —
        // at 0.5ct it vanishes entirely. Holding the centre instead keeps
        // it framed by the prongs at every size.
        const pivotY = single
          ? (headBox.min.y + headBox.max.y) / 2
          : headBox.min.y;
        headAnchorRef.current = {
          group: headGroup,
          origPos: headGroup.position.clone(),
          bottomY: pivotY,
        };
        applyHeadCarat(headAnchorRef.current, useRing.getState().carat);
      }
    }

    // Apply the current ring size to the shank wrapper so the initial
    // mount lands on the correct band size. Subsequent changes flow
    // through the ring-size subscription below.
    const shankGroup = shankScaleRef.current;
    if (shankGroup) {
      const r = ringSizeToRadialScale(useRing.getState().ringSize);
      shankGroup.scale.set(r, 1, r);
      shankGroup.updateMatrix();
    }
  }, [head, shank, single, base, fitRef, invalidate, setRingBottomY]);

  // Subscribe to carat changes. Anchor is captured during the fit pass
  // above; this effect just routes the store update into the scaler.
  useEffect(() => {
    const unsub = useRing.subscribe(
      (s) => s.carat,
      (carat) => {
        applyHeadCarat(headAnchorRef.current, carat);
        invalidate();
      },
    );
    return unsub;
  }, [invalidate]);

  // Subscribe to ring-size changes. Radial X/Z scale only — the head
  // sibling is unaffected, so the band's circumference grows/shrinks
  // around the same head position.
  useEffect(() => {
    const unsub = useRing.subscribe(
      (s) => s.ringSize,
      (size) => {
        const g = shankScaleRef.current;
        if (!g) return;
        const r = ringSizeToRadialScale(size);
        g.scale.set(r, 1, r);
        g.updateMatrix();
        invalidate();
      },
    );
    return unsub;
  }, [invalidate]);

  return (
    <group ref={gestureRef}>
      <group ref={outerRef}>
        <group ref={innerRef}>
          {base && <primitive object={base} />}
          <group ref={shankScaleRef}>
            {!single && <primitive object={shank} />}
          </group>
          <group ref={headScaleRef}>
            <primitive object={head} />
          </group>
        </group>
      </group>
    </group>
  );
}
