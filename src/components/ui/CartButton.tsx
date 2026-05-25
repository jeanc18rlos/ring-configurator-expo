import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useEffect } from "react";

import { useRing } from "@/store/ring";
import { useTheme } from "@/lib/theme";

/**
 * Cart indicator + drawer trigger. Pulses gently when the count goes up
 * so adds feel "real" without an explicit toast.
 */
export default function CartButton() {
  const count = useRing((s) => s.cart.length);
  const setCartOpen = useRing((s) => s.setCartOpen);
  const t = useTheme();

  const pulse = useSharedValue(0);
  useEffect(() => {
    if (count === 0) return;
    pulse.value = withSequence(
      withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: 260, easing: Easing.inOut(Easing.cubic) }),
    );
  }, [count, pulse]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.12 }],
  }));

  return (
    <Pressable
      onPress={() => setCartOpen(true)}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
      accessibilityLabel="Open cart"
      hitSlop={6}
    >
      <Animated.View style={[styles.bag, style]}>
        <View style={[styles.handle, { borderColor: t.ink }]} />
        <View style={[styles.body, { borderColor: t.ink }]} />
      </Animated.View>
      {count > 0 ? (
        <View style={[styles.badge, { backgroundColor: t.ink }]}>
          <Text style={[styles.badgeText, { color: t.onInk }]}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.6 },
  bag: {
    width: 22,
    height: 24,
    alignItems: "center",
  },
  handle: {
    width: 12,
    height: 8,
    borderTopWidth: 1.3,
    borderLeftWidth: 1.3,
    borderRightWidth: 1.3,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  body: {
    width: 22,
    height: 16,
    borderWidth: 1.3,
    borderRadius: 2,
    marginTop: -1,
  },
  badge: {
    position: "absolute",
    top: 2,
    right: 0,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
