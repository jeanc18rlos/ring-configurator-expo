import { useCallback, useEffect, useRef, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { isWide, webContentCap, webWideCap, PANEL_WIDTH } from "@/lib/layout";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import * as SplashScreen from "expo-splash-screen";

// Keep the native splash up until the JS `<Splash />` overlay paints —
// without this hand-off, Android shows a blank window between native
// splash and JS splash. The `<Splash />` component itself calls
// `hideAsync()` from its onLayout the moment it lays out, so the
// native splash fades only after the JS wordmark is already on screen.
// A 5-second safety timer in App ensures we never get stuck even if
// the boot pipeline throws or never resolves.
SplashScreen.preventAutoHideAsync().catch(() => {
  /* duplicate call during hot reload — fine, swallow. */
});

import RingViewer from "@/components/RingViewer";
import AddToSelection from "@/components/ui/AddToSelection";
import CanvasActions from "@/components/ui/CanvasActions";
import EditPanel from "@/components/ui/EditPanel";
import ProductHeader from "@/components/ui/ProductHeader";
import ProductInfo from "@/components/ui/ProductInfo";
import RotateHint from "@/components/ui/RotateHint";
import LoadingOverlay from "@/components/ui/LoadingOverlay";
import SwapOverlay from "@/components/ui/SwapOverlay";
import CartDrawer from "@/components/ui/CartDrawer";
import RingSizeGuide from "@/components/ui/RingSizeGuide";
import Splash from "@/components/ui/Splash";
import RingPickerScreen from "@/components/screens/RingPickerScreen";
import CheckoutScreen from "@/components/screens/CheckoutScreen";
import { useRing } from "@/store/ring";
import { clearGltfCache } from "@/lib/useGltf";
import { clearBakeCache } from "@/lib/diamondShader";
import { loadAllRingRenders } from "@/lib/renderStore";
import { loadRingPosePresets } from "@/lib/poseStore";
import { warmupAssets } from "@/lib/warmup";
import { useTheme, useThemePersistence, useResolvedThemeMode } from "@/lib/theme";

export default function App() {
  const screen = useRing((s) => s.screen);
  const sessionEpoch = useRing((s) => s.sessionEpoch);
  const editMode = useRing((s) => s.editMode);
  const theme = useTheme();
  const resolvedMode = useResolvedThemeMode();
  useThemePersistence();

  // Wipe every cross-instance cache on EITHER transition:
  //   configurator → picker  : drop the parsed scene, baked cubemaps, env
  //                            textures we generated for this ring.
  //   picker → configurator  : second wipe right before mount so the next
  //                            ring boots with absolutely nothing inherited
  //                            (catches anything that snuck in during the
  //                            brief moment after the back-transition).
  // Paired with the sessionEpoch `key` on the configurator subtree, which
  // forces React to fully unmount + remount the GL context.
  const prev = useRef(screen);
  useEffect(() => {
    if (prev.current !== screen) {
      clearGltfCache();
      clearBakeCache();
    }
    prev.current = screen;
  }, [screen]);

  // On launch: hydrate the in-memory render cache + baked pose presets
  // from disk. Both land back into the store before the user touches
  // anything. Also kick off the slow-to-decode viewer assets (EXR env
  // maps + first GLB) in the background — by the time the user taps a
  // catalog card the bytes are already sitting in the loader caches.
  // The in-app Splash overlay watches `appReady` and fades out once the
  // hydration finishes (plus a small minimum delay so the splash never
  // flashes for less than ~700 ms — feels intentional rather than buggy).
  useEffect(() => {
    warmupAssets();
    let cancelled = false;
    const start = Date.now();
    // Hold the JS splash visible for at least this long — enough to
    // register the brand even when hydration is instant. Tuned for
    // Android cold-start where the user has already waited through
    // the native splash; we want the wordmark to feel deliberate, not
    // a half-second flash.
    const MIN_SPLASH_MS = 2000;
    // Always flip `appReady` true in finally, so a thrown / hung disk
    // read can't leave the splash stuck. The native splash auto-hides
    // on its own (we never called preventAutoHideAsync); the JS splash
    // unmounts when appReady flips.
    (async () => {
      try {
        const [renders, poses] = await Promise.all([
          loadAllRingRenders().catch(() => ({})),
          loadRingPosePresets().catch(() => ({})),
        ]);
        if (cancelled) return;
        const hasRenders = Object.keys(renders).length > 0;
        const hasPoses = Object.keys(poses).length > 0;
        if (hasRenders || hasPoses) {
          useRing.setState({
            ...(hasRenders ? { ringRenderCache: renders } : {}),
            ...(hasPoses ? { ringPosePresets: poses } : {}),
          });
        }
      } finally {
        if (cancelled) return;
        const elapsed = Date.now() - start;
        const wait = Math.max(0, MIN_SPLASH_MS - elapsed);
        setTimeout(() => {
          if (cancelled) return;
          useRing.getState().setAppReady(true);
        }, wait);
      }
    })();
    // Belt-and-braces: if anything blocks past 4 s, force-hide the
    // native splash so the user at least sees the JS shell. Idempotent
    // — extra calls to hideAsync are no-ops.
    const safety = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => undefined);
      useRing.getState().setAppReady(true);
    }, 4000);
    return () => {
      cancelled = true;
      clearTimeout(safety);
    };
  }, []);

  const { width: windowWidth } = useWindowDimensions();
  const wide = isWide(windowWidth);

  // The stage is square, so it can never fill a column that is not. Measure
  // what it actually resolves to and hand that height to the control column,
  // so the two sit as one block instead of the panel running past the ring
  // top and bottom.
  const [stageBox, setStageBox] = useState({ width: 0, height: 0 });

  // Rebuild the GL surface when the stage changes size.
  //
  // expo-gl does not resize its drawing buffer in place on web, so a
  // resized window leaves the scene rendering into a surface of the old
  // dimensions — in practice, blank. Remounting is the only way back, and
  // it works because RingScene drops the gem bake cache whenever a context
  // is created; without that the new context samples the old one's cubemaps
  // and the stones come back flat grey.
  //
  // Bucketed at 80px so dragging a window edge costs a few rebuilds rather
  // than one per frame.
  const stageKey = `${wide ? "w" : "n"}-${Math.round(stageBox.width / 80)}`;
  const onStageLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setStageBox((prev) =>
        Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
          ? prev
          : { width, height },
      );
    },
    [],
  );



  return (
    <SafeAreaProvider>
    <GestureHandlerRootView style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        colors={[theme.bgGradientTop, theme.bgGradientBottom]}
        style={StyleSheet.absoluteFill}
      />
      <StatusBar barStyle={resolvedMode === "dark" ? "light-content" : "dark-content"} />

      {screen === "picker" && (
        <Animated.View
          key="picker"
          style={StyleSheet.absoluteFill}
          entering={FadeIn.duration(280)}
          exiting={FadeOut.duration(160)}
        >
          <RingPickerScreen />
        </Animated.View>
      )}

      {screen === "configurator" && (
        <Animated.View
          key={`configurator-${sessionEpoch}`}
          style={StyleSheet.absoluteFill}
          entering={FadeIn.duration(320)}
          exiting={FadeOut.duration(160)}
        >
          <SafeAreaView style={[styles.safe, wide ? webWideCap : webContentCap]}>
            {wide ? (
              // Two columns: the stage keeps its square and the controls sit
              // beside it, so the ring and its price stay in one glance.
              <View style={styles.wideRow}>
                <View style={styles.wideStageCol}>
                  <View
                    style={[styles.stage, styles.wideStage]}
                    onLayout={onStageLayout}
                  >
                    <View style={styles.stageInner}>
                      <RingViewer key={stageKey} />
                    </View>
                    <RotateHint />
                    <CanvasActions />
                    <SwapOverlay />
                    <LoadingOverlay />
                  </View>
                </View>
                <View
                  style={[
                    styles.widePanelCol,
                    stageBox.height > 0 ? { height: stageBox.height } : null,
                  ]}
                >
                  <ProductHeader />
                  <View style={styles.detail}>
                    {editMode ? <EditPanel /> : <ProductInfo />}
                  </View>
                  <View style={styles.cta}>
                    <AddToSelection />
                  </View>
                </View>
              </View>
            ) : (
              <>
                <ProductHeader />

                <View style={styles.stageWrap}>
                  <View style={styles.stage}>
                    <View style={styles.stageInner}><RingViewer /></View>
                    <RotateHint />
                    <CanvasActions />
                    <SwapOverlay />
                    <LoadingOverlay />
                  </View>
                </View>

                <View style={styles.detail}>
                  {editMode ? <EditPanel /> : <ProductInfo />}
                </View>

                <View style={styles.cta}>
                  <AddToSelection />
                </View>
              </>
            )}
          </SafeAreaView>
        </Animated.View>
      )}

      {screen === "checkout" && (
        <Animated.View
          key="checkout"
          style={StyleSheet.absoluteFill}
          entering={FadeIn.duration(320)}
          exiting={FadeOut.duration(160)}
        >
          <CheckoutScreen />
        </Animated.View>
      )}

      <CartDrawer />
      <RingSizeGuide />
      <Splash />
    </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  // Wrapper centers the square stage in the screen. We use width
  // constraints on the inner `stage` so the canvas stays 1:1 regardless
  // of phone height.
  stageWrap: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 12,
    alignItems: "center",
  },
  // Stage is transparent — the canvas inherits the page's gradient
  // backdrop so the ring floats on the same surface as the rest of the
  // luxury layout. No card border, no white box.
  stage: {
    aspectRatio: 1,
    width: "100%",
    overflow: "hidden",
  },
  stageInner: { flex: 1 },
  wideRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 24,
  },
  // Takes the leftover width; `stage` keeps itself square inside it.
  wideStageCol: { flex: 1, justifyContent: "center", alignItems: "center" },
  // Overrides `stage`'s width:100%. Driving the square from the column's
  // height keeps it inside a landscape column; width:100% would overflow
  // vertically and clip the top of the ring.
  wideStage: { width: undefined, height: "100%", maxWidth: "100%" },
  // Fixed rather than flexed. The pickers are horizontal scrollers sized
  // for a phone, so unbounded width just spreads them apart.
  // Height comes from the measured stage so the two columns read as one
  // block. Content is spread across it rather than stacked at the top.
  widePanelCol: { width: PANEL_WIDTH, justifyContent: "space-between" },
  detail: {
    flex: 1,
  },
  cta: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 18,
  },
});
