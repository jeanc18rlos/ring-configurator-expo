import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from "react-native-reanimated";

import { useRing } from "@/store/ring";
import { TEST_RINGS } from "@/lib/models";
import { useTheme } from "@/lib/theme";

/**
 * Full-stage overlay shown while the chosen ring downloads + bakes. The
 * bake hits the JS thread for ~1–8 s on a typical ring (per-gem cubemap
 * baking) and there's no way to mid-progress query it, so the overlay's
 * job is just to keep the experience feeling intentional — eyebrow,
 * label, soft spinner, then a fade-out the moment the bake completes.
 */
export default function LoadingOverlay() {
  const loading = useRing((s) => s.viewerLoading);
  const index = useRing((s) => s.testRingIndex);
  const label = TEST_RINGS[index]?.label ?? "Ring";
  const t = useTheme();

  const op = useSharedValue(loading ? 1 : 0);
  useEffect(() => {
    op.value = withTiming(loading ? 1 : 0, {
      duration: loading ? 80 : 320,
      easing: Easing.out(Easing.cubic),
    });
  }, [loading, op]);
  const style = useAnimatedStyle(() => ({
    opacity: op.value,
  }));

  if (!loading && op.value < 0.02) return null;

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.wrap,
        { backgroundColor: t.bg + "f2" },
        style,
      ]}
      pointerEvents={loading ? "auto" : "none"}
    >
      <View style={styles.card}>
        <ActivityIndicator size="large" color={t.ink} />
        <Text style={[styles.eyebrow, { color: t.inkMuted }]}>PREPARING</Text>
        <Text style={[styles.label, { color: t.ink }]}>{label}</Text>
        <Text style={[styles.sub, { color: t.inkMuted }]}>
          Refining the light through every facet
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
  },
  eyebrow: {
    marginTop: 12,
    fontSize: 10,
    letterSpacing: 3.2,
    fontWeight: "700",
  },
  label: {
    fontSize: 22,
    fontWeight: "300",
    letterSpacing: -0.2,
  },
  sub: {
    fontSize: 11,
    letterSpacing: 0.6,
    fontStyle: "italic",
    marginTop: 2,
  },
});
