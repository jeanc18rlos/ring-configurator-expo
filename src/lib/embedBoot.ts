/**
 * Seeds the store for embed mode, at import time.
 *
 * Ring resets the ring's motion from `ringPosePresets` in a mount effect,
 * and a child's effects run before its parent's — so a screen that seeds
 * the map from its own mount effect is already too late, and the ring
 * falls back to a head-on default. Whether it lost that race varied by how
 * quickly the geometry resolved, which made it look intermittent.
 *
 * Writing the state here, as a side effect of importing this module from
 * the entry point, means it is in place before React renders anything and
 * there is no ordering to lose. Guarded by IS_EMBED, so importing it in a
 * normal build does nothing at all.
 */
import { EMBED_POSE, EMBED_RING_INDEX, IS_EMBED } from "@/lib/embed";
import { useRing } from "@/store/ring";

if (IS_EMBED) {
  // Set directly rather than through `setTestRingIndex`, which loads that
  // ring's cached configuration — or resets to defaults when there is none
  // — and would overwrite the composition chosen here.
  useRing.setState({
    ringPosePresets: { [EMBED_RING_INDEX]: EMBED_POSE },
    testRingIndex: EMBED_RING_INDEX,
    headStyle: "tiffany-basket-round",
    shank: "curve-pave",
    headMetal: "gold",
    shankMetal: "gold",
    stone: "diamond",
    zoom: EMBED_POSE.zoom,
    appReady: true,
  });
}
