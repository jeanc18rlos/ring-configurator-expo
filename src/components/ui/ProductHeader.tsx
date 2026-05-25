import { Pressable, StyleSheet, Text, View } from "react-native";
import CartButton from "./CartButton";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useEffect } from "react";

import { useRing } from "@/store/ring";
import { computePrice, formatPrice } from "@/lib/product";
import { TEST_RINGS } from "@/lib/models";
import { useTheme } from "@/lib/theme";

/**
 * Single-row header: back, title, price, cart — left to right.
 * Reference, description, materials all live in ProductInfo below.
 */
export default function ProductHeader() {
  const cut = useRing((s) => s.cut);
  const stone = useRing((s) => s.stone);
  const headStyle = useRing((s) => s.headStyle);
  const shank = useRing((s) => s.shank);
  const carat = useRing((s) => s.carat);
  const headMetal = useRing((s) => s.headMetal);
  const shankMetal = useRing((s) => s.shankMetal);
  const setScreen = useRing((s) => s.setScreen);
  const ringIndex = useRing((s) => s.testRingIndex);
  const t = useTheme();

  const goBack = () => setScreen("picker");

  const ringLabel = TEST_RINGS[ringIndex]?.label ?? "Ring";
  const price = formatPrice(
    computePrice({ carat, cut, stone, headStyle, shank, headMetal, shankMetal }),
  );

  // Subtle "price changed" pulse on selection changes.
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = 0;
    pulse.value = withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) });
  }, [price, pulse]);
  const priceStyle = useAnimatedStyle(() => ({
    opacity: 0.5 + pulse.value * 0.5,
    transform: [{ translateY: (1 - pulse.value) * -2 }],
  }));

  return (
    <View style={styles.row}>
      <Pressable
        onPress={goBack}
        style={[styles.back, { borderColor: t.lineStrong }]}
        hitSlop={8}
        accessibilityLabel="Back to ring catalogue"
      >
        <Text style={[styles.backGlyph, { color: t.ink }]}>‹</Text>
      </Pressable>
      <Text style={[styles.title, { color: t.ink }]} numberOfLines={1}>
        {ringLabel}
      </Text>
      <Animated.View style={[styles.priceCol, priceStyle]}>
        <Text style={[styles.priceLabel, { color: t.inkSoft }]}>FROM</Text>
        <Text style={[styles.price, { color: t.ink }]}>{price}</Text>
      </Animated.View>
      <CartButton />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 12,
  },
  back: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: {
    fontSize: 22,
    lineHeight: 22,
    marginTop: -2,
    fontWeight: "300",
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: "400",
    letterSpacing: -0.1,
  },
  priceCol: {
    alignItems: "flex-end",
  },
  priceLabel: {
    fontSize: 8.5,
    letterSpacing: 2.2,
    fontWeight: "700",
  },
  price: {
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.2,
    marginTop: 1,
  },
});
