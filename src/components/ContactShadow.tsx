/**
 * Shadow disabled. The old fixed-blob version felt frozen; the real
 * shadow-map version was a perf cost the user didn't want. Keeping
 * the component as a no-op so the RingScene JSX tree stays the same
 * and we can re-enable later without re-importing.
 */
export function ContactShadow() {
  return null;
}
