import * as THREE from "three";

// Same gem-classification regex as Ring.tsx — must match exactly so the
// stripped meshes line up with what the diamond shader would otherwise
// pick up. The bespoke base is a copy of single-stone-ring with the
// centre stone removed at load time, so the head GLB's stone becomes the
// only one visible.
const GEM_NAME_RE = /(\bgem|diamond|brilliant|brillant|crystal|\bcz\b|\bround\b|marquse|marquise|\bpear\b|\boval\b|princess|cushion)/i;

function isGemMesh(mesh: THREE.Mesh): boolean {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!mat) return false;
  if (mat instanceof THREE.ShaderMaterial) return true;
  return GEM_NAME_RE.test(mat.name || "");
}

/**
 * Strip every gem mesh from the bespoke base scene in-place AND hide the
 * remaining band/setting meshes (visible = false). The user composes the
 * visible piece from the picker's head + shank GLBs — the base scene only
 * exists as an invisible pivot anchor so head/shank swaps can't drift the
 * ring's rotation center. Bbox traversal still sees the meshes (visibility
 * doesn't affect Box3.expandByObject), so the anchor stays accurate.
 */
export function stripBaseGem(scene: THREE.Object3D): THREE.Object3D {
  const gems: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && isGemMesh(o)) gems.push(o);
  });
  for (const m of gems) {
    if (m.parent) m.parent.remove(m);
    m.geometry?.dispose?.();
    // Don't dispose the material — it may be shared with band meshes via
    // the same slot. three.js handles material lifetime via the renderer
    // cache; we only own the mesh-level removal.
  }
  // Hide everything that remains — the base is anchor-only, not rendered.
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) o.visible = false;
  });
  return scene;
}
