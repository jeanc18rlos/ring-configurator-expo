/**
 * Studio lighting + the one shadow-casting key light.
 *
 * Strategy:
 *   - Ambient: a tiny lift so pure-black shadow regions don't crush.
 *   - HDR env (loaded in HdrEnvironment): does the heavy work on the
 *     PBR metals — that's where the spec sparkle on gold comes from.
 *   - Three spot lights: key + rim + kicker. These add edge detail but
 *     run at modest intensity because the env carries the look.
 *   - ONE spot casts shadows: the key. Multiple shadow-casters would
 *     double or triple the per-frame render-target cost on mobile.
 */
export function Lights() {
  return (
    <>
      <ambientLight intensity={0.12} color="#ffffff" />

      {/* Key light. No shadow map — the ring sits on a floating
          backdrop without a contact shadow now. */}
      <spotLight
        position={[3.2, 4.6, 3.2]}
        angle={0.55}
        penumbra={0.9}
        intensity={6}
        distance={22}
        decay={1.5}
        color="#ffffff"
      />
      <spotLight
        position={[-1.4, 3.4, -4.2]}
        angle={0.55}
        penumbra={0.8}
        intensity={5}
        distance={20}
        decay={1.4}
        color="#ffffff"
      />
      <spotLight
        position={[0, 4.2, 0.6]}
        angle={0.32}
        penumbra={0.6}
        intensity={4}
        distance={11}
        decay={1.6}
        color="#ffffff"
      />
    </>
  );
}
