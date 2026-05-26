/**
 * Disk persistence for baked ring poses. A single JSON file at
 * `<documentDirectory>/ring-poses.json` holds a map of
 *   ringIndex → { rotation, rotationX, zoom }
 * Saved by the BAKE POSE button in CanvasActions (dev mode), loaded
 * on app boot from App.tsx and applied to ringMotion + zoom whenever
 * the configurator mounts a ring that has a preset.
 */

import { kvGet, kvSet } from "@/lib/kv";

export type RingPose = {
  rotation: number;
  rotationX: number;
  zoom: number;
};
export type RingPosePresets = Record<number, RingPose>;

const FILE_NAME = "ring-poses.json";

export async function loadRingPosePresets(): Promise<RingPosePresets> {
  const text = await kvGet(FILE_NAME);
  if (text === null) return {};
  try {
    return JSON.parse(text) as RingPosePresets;
  } catch (err) {
    console.warn("[poseStore] corrupt presets, ignoring:", err);
    return {};
  }
}

export async function saveRingPosePresets(presets: RingPosePresets): Promise<boolean> {
  return kvSet(FILE_NAME, JSON.stringify(presets));
}
