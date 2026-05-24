import { useEffect, useMemo, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { useRing } from "@/store/ring";
import {
  ringMotion,
  clampPitch,
  invalidate,
} from "@/lib/ringMotion";
import { setCaptureRef } from "@/lib/ringCapture";
import RingScene from "./RingScene";

const VELOCITY_SCALE = 0.000018;

// RNGH reports `translationY` with the opposite sign on Android once the
// gesture handler is bound to an absoluteFill overlay over a GLView.
// Apply a platform-conditional Y flip; X is consistent across platforms.
const Y_SIGN = Platform.OS === "android" ? -1 : 1;

/**
 * Hosts the 3D canvas + the user's pan/pinch gestures.
 *
 * The Canvas (a TextureView via expo-gl on Android, a CAEAGLLayer on
 * iOS) sits underneath an absolutely-positioned transparent View. The
 * GestureDetector wraps that overlay, not the Canvas. Layering this way
 * is mandatory on Android — TextureView consumes touches before they
 * can bubble to a parent gesture handler, which makes the on-canvas
 * pan/pinch unusable in production builds. The overlay absorbs the
 * touch first, so the GL surface never sees gestures and the
 * GestureDetector reliably fires on both platforms.
 */
export default function RingViewer() {
  const startRotation = useRef(0);
  const startRotationX = useRef(0);
  const startZoom = useRef(1);
  const viewRef = useRef<View | null>(null);

  // Expose the View to ringCapture so add-to-cart can snapshot the
  // current frame. Cleared on unmount so a stale ref can't be captured
  // after the configurator tears down.
  useEffect(() => {
    setCaptureRef(viewRef.current);
    return () => setCaptureRef(null);
  }, []);

  // Memoize the gesture composition so it isn't rebuilt every render —
  // rebuilding on each render is known to confuse RNGH on Android and
  // can drop the gesture's recogniser mid-track.
  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .minDistance(2)
      .runOnJS(true)
      .onStart(() => {
        startRotation.current = ringMotion.rotation;
        startRotationX.current = ringMotion.rotationX;
        ringMotion.rotationVel = 0;
        ringMotion.rotationXVel = 0;
        const s = useRing.getState();
        if (!s.hasInteracted) s.setHasInteracted(true);
      })
      .onUpdate((e) => {
        ringMotion.rotation = startRotation.current + e.translationX * 0.012;
        ringMotion.rotationX = clampPitch(
          startRotationX.current - Y_SIGN * e.translationY * 0.012,
        );
        invalidate();
      })
      .onEnd((e) => {
        ringMotion.rotationVel = e.velocityX * VELOCITY_SCALE;
        ringMotion.rotationXVel = -Y_SIGN * e.velocityY * VELOCITY_SCALE;
        invalidate();
      });

    const pinch = Gesture.Pinch()
      .runOnJS(true)
      .onStart(() => {
        startZoom.current = useRing.getState().zoom;
      })
      .onUpdate((e) => {
        useRing.getState().setZoom(startZoom.current * e.scale);
      });

    return Gesture.Simultaneous(pan, pinch);
  }, []);

  return (
    <View ref={viewRef} style={styles.root} collapsable={false}>
      <RingScene />
      <GestureDetector gesture={gesture}>
        <View
          style={StyleSheet.absoluteFill}
          collapsable={false}
          // pointerEvents = "auto" (default) — this overlay is the touch
          // target. The Canvas below is opaque to drawing but invisible
          // to touch because this View is on top.
        />
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
