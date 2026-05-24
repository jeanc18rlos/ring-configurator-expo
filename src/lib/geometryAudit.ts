/**
 * One-shot diagnostic: dumps a report about a gem geometry so we can tell
 * whether it's actually usable for the cubemap-based diamond shader.
 *
 * Checks (in order of "most likely the cause of weird rendering"):
 *  1. Topology: vertex/triangle counts, indexed vs non-indexed, attributes.
 *  2. Bounding box: extents, aspect ratio, offset from object-local origin.
 *  3. Closedness: every edge shared by exactly 2 triangles?
 *  4. Normal consistency: stored normals vs face normals from winding.
 *  5. Outward-facing test: do face normals point AWAY from bbox center?
 */

import * as THREE from "three";

const audited = new WeakSet<THREE.BufferGeometry>();
const sceneDumped = new WeakSet<THREE.Object3D>();

/**
 * Dump every mesh in a GLB scene to the console. Use to figure out which
 * mesh is the actual gem when name heuristics fail.
 */
export function dumpSceneMeshes(scene: THREE.Object3D, label = "scene"): void {
  if (sceneDumped.has(scene)) return;
  sceneDumped.add(scene);

  const rows: string[] = [`[scene-dump:${label}]`];
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const geo = o.geometry as THREE.BufferGeometry;
    geo.computeBoundingBox();
    const bbox = geo.boundingBox!;
    const size = bbox.getSize(new THREE.Vector3());
    const vCount = (geo.attributes.position as THREE.BufferAttribute)?.count ?? 0;
    const mat = o.material as THREE.Material | THREE.Material[];
    const matSummary = (() => {
      const m = Array.isArray(mat) ? mat[0] : mat;
      if (!m) return "no-material";
      const p = m as unknown as {
        name?: string;
        type?: string;
        transmission?: number;
        opacity?: number;
        metalness?: number;
        roughness?: number;
        transparent?: boolean;
        ior?: number;
      };
      const bits: string[] = [];
      bits.push(p.type ?? "?");
      if (p.name) bits.push(`name=${p.name}`);
      if (p.metalness !== undefined) bits.push(`metal=${p.metalness}`);
      if (p.roughness !== undefined) bits.push(`rough=${p.roughness.toFixed(2)}`);
      if (p.transmission !== undefined && p.transmission > 0)
        bits.push(`transm=${p.transmission}`);
      if (p.ior !== undefined) bits.push(`ior=${p.ior}`);
      if (p.opacity !== undefined && p.opacity < 1) bits.push(`opacity=${p.opacity}`);
      if (p.transparent) bits.push(`transparent`);
      return bits.join(" ");
    })();
    rows.push(
      `  mesh "${o.name || "<unnamed>"}"  verts=${vCount}  size=${size.x.toFixed(3)}x${size.y.toFixed(3)}x${size.z.toFixed(3)}  mat=[${matSummary}]`,
    );
  });
  console.log(rows.join("\n"));
}

type EdgeCount = Map<string, number>;

function edgeKey(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

export function auditGemGeometry(
  geometry: THREE.BufferGeometry,
  label = "gem",
): void {
  if (audited.has(geometry)) return;
  audited.add(geometry);

  const posAttr = geometry.attributes.position as
    | THREE.BufferAttribute
    | undefined;
  const normalAttr = geometry.attributes.normal as
    | THREE.BufferAttribute
    | undefined;
  const uvAttr = geometry.attributes.uv as THREE.BufferAttribute | undefined;
  const index = geometry.index;

  if (!posAttr) {
    console.warn(`[gem-audit:${label}] no position attribute`);
    return;
  }

  const vertexCount = posAttr.count;
  const triangleCount = index ? index.count / 3 : vertexCount / 3;

  // Bounding box.
  geometry.computeBoundingBox();
  const bbox = geometry.boundingBox!;
  const size = bbox.getSize(new THREE.Vector3());
  const center = bbox.getCenter(new THREE.Vector3());
  const halfMax = Math.max(size.x, size.y, size.z) * 0.5;
  const halfDiagonal = size.length() * 0.5;
  const aspect = `${(size.x / halfMax).toFixed(2)} x ${(size.y / halfMax).toFixed(2)} x ${(size.z / halfMax).toFixed(2)}`;
  const centerOffsetMag = center.length();
  const centerOffsetRatio = centerOffsetMag / halfMax;

  // Edge count: closed mesh has every edge shared by exactly 2 triangles.
  const edges: EdgeCount = new Map();
  const getIdx = index
    ? (i: number) => index.array[i] as number
    : (i: number) => i;

  for (let t = 0; t < triangleCount; t++) {
    const a = getIdx(t * 3);
    const b = getIdx(t * 3 + 1);
    const c = getIdx(t * 3 + 2);
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const k = edgeKey(u, v);
      edges.set(k, (edges.get(k) ?? 0) + 1);
    }
  }
  let edgesOnce = 0;
  let edgesTwice = 0;
  let edgesMore = 0;
  edges.forEach((count) => {
    if (count === 1) edgesOnce++;
    else if (count === 2) edgesTwice++;
    else edgesMore++;
  });
  const closed = edgesOnce === 0 && edgesMore === 0;

  // Normal consistency: compare stored vertex normal to face normal from
  // winding. Count triangles where the disagreement is large (dot < 0).
  const faceNormal = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const na = new THREE.Vector3();
  const nb = new THREE.Vector3();
  const nc = new THREE.Vector3();
  const avgN = new THREE.Vector3();
  const dirFromCenter = new THREE.Vector3();
  let inverted = 0;
  let weaklyAligned = 0;
  let outwardFacing = 0;
  let inwardFacing = 0;

  const sampleStep = Math.max(1, Math.floor(triangleCount / 2000));
  let sampledTris = 0;

  for (let t = 0; t < triangleCount; t += sampleStep) {
    sampledTris++;
    const a = getIdx(t * 3);
    const b = getIdx(t * 3 + 1);
    const c = getIdx(t * 3 + 2);
    va.fromBufferAttribute(posAttr, a);
    vb.fromBufferAttribute(posAttr, b);
    vc.fromBufferAttribute(posAttr, c);
    ab.subVectors(vb, va);
    ac.subVectors(vc, va);
    faceNormal.crossVectors(ab, ac).normalize();

    if (normalAttr) {
      na.fromBufferAttribute(normalAttr, a);
      nb.fromBufferAttribute(normalAttr, b);
      nc.fromBufferAttribute(normalAttr, c);
      avgN
        .addVectors(na, nb)
        .add(nc)
        .multiplyScalar(1 / 3)
        .normalize();
      const dot = faceNormal.dot(avgN);
      if (dot < -0.3) inverted++;
      else if (dot < 0.7) weaklyAligned++;
    }

    // Triangle centroid → vector from bbox center.
    dirFromCenter
      .copy(va)
      .add(vb)
      .add(vc)
      .multiplyScalar(1 / 3)
      .sub(center);
    if (dirFromCenter.lengthSq() > 1e-8) {
      dirFromCenter.normalize();
      if (faceNormal.dot(dirFromCenter) > 0) outwardFacing++;
      else inwardFacing++;
    }
  }

  const lines: string[] = [];
  lines.push(`[gem-audit:${label}]`);
  lines.push(`  topology:`);
  lines.push(`    vertices: ${vertexCount}, triangles: ${triangleCount}, indexed: ${!!index}`);
  lines.push(
    `    attributes: pos=${!!posAttr} normal=${!!normalAttr} uv=${!!uvAttr}`,
  );
  lines.push(`  bbox:`);
  lines.push(
    `    size: ${size.x.toFixed(4)} x ${size.y.toFixed(4)} x ${size.z.toFixed(4)}`,
  );
  lines.push(`    halfMax: ${halfMax.toFixed(4)}  halfDiagonal: ${halfDiagonal.toFixed(4)}`);
  lines.push(`    aspect (relative to halfMax): ${aspect}`);
  lines.push(
    `    center: (${center.x.toFixed(4)}, ${center.y.toFixed(4)}, ${center.z.toFixed(4)})  offset/halfMax: ${centerOffsetRatio.toFixed(3)}`,
  );
  lines.push(`  closedness:`);
  lines.push(
    `    edges shared by: 1=${edgesOnce}  2=${edgesTwice}  >2=${edgesMore}  →  ${closed ? "CLOSED" : "OPEN/non-manifold"}`,
  );
  lines.push(`  normals (sampled ${sampledTris} triangles):`);
  if (normalAttr) {
    lines.push(
      `    stored vs face: inverted=${inverted}  weak (|dot|<0.7)=${weaklyAligned}  good=${sampledTris - inverted - weaklyAligned}`,
    );
  } else {
    lines.push(`    no stored normals (will be computed from winding)`);
  }
  lines.push(
    `    face normal direction: outward=${outwardFacing}  inward=${inwardFacing}  →  ${outwardFacing > inwardFacing * 3 ? "mostly OUTWARD ✓" : inwardFacing > outwardFacing * 3 ? "mostly INWARD ✗ (winding may be flipped)" : "MIXED ✗ (some flipped)"}`,
  );

  console.log(lines.join("\n"));
}
