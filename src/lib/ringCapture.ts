/**
 * Module-level bridge for capturing the 3D viewer as a PNG. The viewer
 * itself attaches its outer View via `setCaptureRef`, and callers
 * (AddToSelection, cart preview) request a capture via `captureRingPng`.
 *
 * Kept out of zustand so the capture target isn't tied to React state and
 * can be swapped freely as the configurator remounts on screen change.
 */

import { View } from "react-native";
import { captureRef } from "react-native-view-shot";

let target: View | null = null;

export function setCaptureRef(v: View | null): void {
  target = v;
}

export async function captureRingPng(): Promise<string | null> {
  if (!target) return null;
  try {
    const uri = await captureRef(target, {
      format: "png",
      quality: 0.9,
      result: "data-uri",
    });
    return uri;
  } catch (err) {
    console.warn("[ringCapture] failed:", err);
    return null;
  }
}

/**
 * Same capture as `captureRingPng` but returns a file:// URI suitable
 * for the native Share API. Skipping the data-URI → base64 → disk
 * round-trip so writes can't silently fail mid-encoding.
 */
export async function captureRingPngFile(): Promise<string | null> {
  if (!target) return null;
  try {
    const uri = await captureRef(target, {
      format: "png",
      quality: 0.95,
      result: "tmpfile",
    });
    return uri;
  } catch (err) {
    console.warn("[ringCapture] tmpfile capture failed:", err);
    return null;
  }
}
