/**
 * Motion state for the 3D ring — kept OUT of zustand so per-frame damping
 * doesn't fire any store subscribers. The gesture handler writes here,
 * `useFrame` reads here, and that's it. No React, no selectors, no re-renders.
 *
 * Cross-component coordination (e.g. asking the Canvas to draw a frame from
 * an outside-Canvas gesture handler) goes through the invalidate bridge.
 */

// No clamp — the object is what rotates now (not the camera), so there's
// no gimbal singularity to avoid. The user can drag past vertical and
// see the underside of the ring, then keep going.
export const PITCH_LIMIT = Math.PI * 4; // effectively unlimited

export const ringMotion = {
  rotation: 0,
  rotationX: 0,
  rotationVel: 0,
  rotationXVel: 0,
  /** Camera distance at zoom=1. Adjustable per-asset so very small (native-
   *  scale test ring) or very large rings render at a sensible distance. */
  cameraBaseDist: 10,
};

export function clampPitch(x: number): number {
  return Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, x));
}

// --- invalidate bridge ---------------------------------------------------
//
// `useThree().invalidate` is only obtainable inside the Canvas tree. We
// expose a module-level function that the InvalidateBridge component wires
// up on mount, so gesture handlers outside the Canvas can request a frame.

let invalidateFn: () => void = () => {};

export function setInvalidate(fn: () => void): void {
  invalidateFn = fn;
}

export function invalidate(): void {
  invalidateFn();
}
