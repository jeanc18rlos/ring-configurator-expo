import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LinearGradient } from "expo-linear-gradient";
import * as SplashScreen from "expo-splash-screen";

import RingViewer from "@/components/RingViewer";
import LoadingOverlay from "@/components/ui/LoadingOverlay";
import PoseTuner from "@/components/ui/PoseTuner";
import { EMBED_POSE, EMBED_TUNE } from "@/lib/embed";
import { invalidate, ringMotion } from "@/lib/ringMotion";
import { useRing } from "@/store/ring";
import { useTheme } from "@/lib/theme";
import { warmupAssets } from "@/lib/warmup";

/**
 * The ring renderer on its own, for embedding in an iframe.
 *
 * One fixed composition — the bespoke setting on a pavé shank — turning on
 * a gradient ground. No catalogue, header, pickers, cart or checkout: an
 * embed is a window onto the renderer, not a place to shop.
 *
 * The chrome is dropped rather than hidden. Mounting the full tree and
 * setting `display: none` would still pay for the pickers' icon decode and
 * the persisted-state hydration, which is most of what a cold start costs.
 *
 * The composition and pose themselves are seeded in `embedBoot`, before
 * React mounts — see the note there for why a mount effect is too late.
 * Nothing in the shared app is modified to support any of this.
 */
export default function EmbedScreen() {
  const theme = useTheme();
  const [stageMeasured, setStageMeasured] = useState(false);

  // expo-gl does not resize its drawing buffer when the canvas element
  // changes size, so a context created before the iframe settles on its
  // final box renders at the wrong projection — the ring lands off-centre
  // and cropped. Waiting for one layout pass means the canvas is created
  // at the size it will actually be.
  //
  // Mount once and never remount: keying the viewer on a live width instead
  // puts it in a loop, because mounting the canvas changes the layout that
  // produced the key, and every cycle re-fetches and re-bakes the geometry.
  // Layout arrives more than once during startup, and the intermediate
  // boxes are not the final one — creating the context on the first of them
  // fits the camera to a stage that no longer exists, which renders the ring
  // small and off-centre. Wait for the width to hold still instead, then
  // mount once and never remount.
  const settleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastWidthRef = useRef(0);

  const onStageLayout = useCallback((e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width <= 0 || Math.abs(width - lastWidthRef.current) < 1) return;
    lastWidthRef.current = width;
    if (settleRef.current) clearTimeout(settleRef.current);
    settleRef.current = setTimeout(() => setStageMeasured(true), 120);
  }, []);

  useEffect(
    () => () => {
      if (settleRef.current) clearTimeout(settleRef.current);
    },
    [],
  );

  useEffect(() => {
    // No splash in this build — release it at once, or the native splash
    // sits over an already-painted canvas.
    SplashScreen.hideAsync().catch(() => {});
    warmupAssets();
    useRing.getState().setViewerLoading(true);
  }, []);

  // Re-assert the framing once the geometry is in.
  //
  // Belt and braces on top of the pre-mount seed: this is the one moment
  // the pose is guaranteed to stick, whatever order the effects ran in.
  useEffect(() => {
    return useRing.subscribe(
      (st) => st.viewerLoading,
      (loading) => {
        if (loading) return;
        ringMotion.rotation = EMBED_POSE.rotation;
        ringMotion.rotationX = EMBED_POSE.rotationX;
        ringMotion.rotationVel = 0;
        ringMotion.rotationXVel = 0;
        useRing.getState().setZoom(EMBED_POSE.zoom);
        invalidate();
      },
    );
  }, []);

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        colors={[theme.bgGradientTop, theme.bgGradientBottom]}
        style={StyleSheet.absoluteFill}
      />
      {/* The camera framing is tuned against a square stage, so letterbox to
          one rather than filling — otherwise a wide or tall iframe crops the
          band instead of just showing more ground. */}
      <View style={styles.center}>
        <View style={styles.stage} onLayout={onStageLayout}>
          <View style={StyleSheet.absoluteFill}>
            {stageMeasured && <RingViewer />}
          </View>
          <LoadingOverlay />
          {EMBED_TUNE && <PoseTuner />}
        </View>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  stage: {
    aspectRatio: 1,
    width: "100%",
    maxWidth: "100%",
    maxHeight: "100%",
    overflow: "hidden",
  },
});
