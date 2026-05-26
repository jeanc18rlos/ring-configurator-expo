import { useEffect } from "react";
import { StyleSheet, View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from "react-native-reanimated";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";

import { useRing } from "@/store/ring";
import { useTheme } from "@/lib/theme";

/**
 * Subtle floating chip near the bottom of the canvas that fades in on mount
 * and disappears the first time the user drags. Communicates that the ring
 * can be orbited.
 */
export default function RotateHint() {
  const opacity = useSharedValue(0);
  const wobble = useSharedValue(0);
  // Subscribes only to a one-shot boolean flip, NOT to per-frame rotation,
  // so this component doesn't rerender during damping.
  const hasInteracted = useRing((s) => s.hasInteracted);
  const t = useTheme();

  useEffect(() => {
    opacity.value = withDelay(600, withTiming(1, { duration: 600 }));
    wobble.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(-1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [opacity, wobble]);

  useEffect(() => {
    if (hasInteracted) {
      opacity.value = withTiming(0, { duration: 400 });
    }
  }, [hasInteracted, opacity]);

  const wrapStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: wobble.value * 4 }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, wrapStyle]}>
      <View style={[styles.chip, { backgroundColor: t.surface + "ee", borderColor: t.line }]}>
        <Svg width={14} height={14} viewBox="0 0 24 24">
          <Defs>
            <LinearGradient id="rot-arrow" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={t.ink} />
              <Stop offset="1" stopColor={t.ink} stopOpacity="0.6" />
            </LinearGradient>
          </Defs>
          <Path
            d="M12 4 a8 8 0 1 1 -7.74 6"
            fill="none"
            stroke="url(#rot-arrow)"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Path
            d="M4 4 L4.4 10.2 L10.4 9.8"
            fill="none"
            stroke={t.ink}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </Svg>
        <Text style={[styles.label, { color: t.ink }]}>360°  ·  DRAG TO ROTATE</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontSize: 9.5,
    letterSpacing: 2.2,
    fontWeight: "700",
  },
});
