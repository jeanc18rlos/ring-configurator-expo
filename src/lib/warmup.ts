import { loadEnvTexture } from "./loadEnvTexture";
import { loadGltf } from "./loadGltf";
import { TEST_RINGS } from "./models";

// Same module ids as useGemEnvMap / useHdrEnvMap — Metro returns the same
// numeric id, and loadEnvTexture de-dupes by it.
const GEM_HDR = require("../../assets/hdr/env-gem.exr");
const METAL_HDR = require("../../assets/hdr/env-metal.hdr");

let started = false;

/** Pre-load the slow assets before the user reaches the viewer.
 *
 *  The env maps dominate this: ~1.5MB of RGBE each, decoded in JS on
 *  Hermes, which is the single biggest cold-start cost. The first ring's
 *  GLB is smaller but its parse adds on top.
 *
 *  Safe to call multiple times — each loader de-dupes by module id.
 *
 *  Deliberately not awaited: by the time the user taps a catalogue card,
 *  the bytes are parsed and sitting in the module-level cache, and
 *  useGltf resolves on its first effect tick. */
export function warmupAssets(): void {
  if (started) return;
  started = true;
  void loadEnvTexture(GEM_HDR, "exr").catch(() => { /* surfaced later */ });
  void loadEnvTexture(METAL_HDR, "hdr").catch(() => { /* surfaced later */ });
  // Bespoke entries have no standalone module — their heads and shanks
  // load on demand when the user enters the configurator.
  const firstSingle = TEST_RINGS.find((r) => r.kind === "single");
  if (firstSingle) void loadGltf(firstSingle.module).catch(() => { /* surfaced later */ });
}
