import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from "react-native-reanimated";

import { useRing } from "@/store/ring";
import { useTheme } from "@/lib/theme";

/**
 * Plays a quick fade-up / fade-down of a semi-opaque surface over the
 * stage whenever `swapEpoch` increments. Bespoke head + shank pickers
 * bump the epoch on tap — without this, the geometry change pops in
 * abruptly the moment the new GLB resolves. The fade reads as a
 * dissolve since the new geometry settles in behind a still-fading
 * surface.
 */
export default function SwapOverlay() {
  const swapEpoch = useRing((s) => s.swapEpoch);
  const theme = useTheme();
  const op = useSharedValue(0);

  useEffect(() => {
    if (swapEpoch === 0) return;
    // Fade up fast (matches a tap-feedback cadence), hold for the
    // duration most GLB swaps need, fade down slow so any late-arriving
    // bake transitions through the wash instead of popping.
    op.value = withTiming(0.85, {
      duration: 140,
      easing: Easing.out(Easing.cubic),
    });
    const t = setTimeout(() => {
      op.value = withTiming(0, {
        duration: 360,
        easing: Easing.inOut(Easing.cubic),
      });
    }, 220);
    return () => clearTimeout(t);
  }, [swapEpoch, op]);

  const style = useAnimatedStyle(() => ({ opacity: op.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg }, style]}
    />
  );
}
