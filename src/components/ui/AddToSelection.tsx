import { Pressable, StyleSheet, Text, View } from "react-native";

import { useRing } from "@/store/ring";
import { TEST_RINGS } from "@/lib/models";
import { computePrice, formatPrice } from "@/lib/product";
import { captureRingPng } from "@/lib/ringCapture";
import { useTheme } from "@/lib/theme";

/**
 * Primary CTA on the configurator screen. Captures the ring at the
 * current pose + config, attaches the PNG as the cart item's thumbnail,
 * and opens the cart drawer. The canvas is transparent (set by
 * RingScene), so the captured image is bg-free — the cart and checkout
 * can render it on whichever background they want and it stays
 * theme-coherent.
 */
export default function AddToSelection() {
  const ringIndex = useRing((s) => s.testRingIndex);
  const stone = useRing((s) => s.stone);
  const headMetal = useRing((s) => s.headMetal);
  const cut = useRing((s) => s.cut);
  const headStyle = useRing((s) => s.headStyle);
  const shank = useRing((s) => s.shank);
  const shankMetal = useRing((s) => s.shankMetal);
  const carat = useRing((s) => s.carat);
  const addToCart = useRing((s) => s.addToCart);
  const setCartOpen = useRing((s) => s.setCartOpen);
  const cachedRender = useRing((s) => s.ringRenderCache[ringIndex]);
  const t = useTheme();

  const ringLabel = TEST_RINGS[ringIndex]?.label ?? "Ring";
  const price = computePrice({
    carat, cut, stone, headStyle, shank, headMetal, shankMetal,
  });

  const onPress = async () => {
    // Capture the live ring in its current pose + config so the cart
    // item shows exactly what the user added — not the older home-card
    // render that might reflect a different metal / stone / size.
    let thumbnail: string | undefined;
    try {
      const png = await captureRingPng();
      thumbnail = png ?? cachedRender ?? undefined;
    } catch {
      thumbnail = cachedRender ?? undefined;
    }
    addToCart({
      ringIndex,
      ringLabel,
      stone,
      metal: headMetal,
      cut,
      carat,
      headStyle,
      shank,
      shankMetal,
      price,
      thumbnail,
    });
    setTimeout(() => setCartOpen(true), 140);
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: t.ink },
        pressed && styles.pressed,
      ]}
      accessibilityLabel={`Add ${ringLabel} to selection — ${formatPrice(price)}`}
    >
      <View style={styles.row}>
        <Text style={[styles.label, { color: t.onInk }]}>ADD TO SELECTION</Text>
        <View style={[styles.dot, { backgroundColor: t.onInk }]} />
        <Text style={[styles.price, { color: t.onInk }]}>{formatPrice(price)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 18,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: "center",
  },
  pressed: { opacity: 0.86 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  label: {
    fontSize: 11.5,
    letterSpacing: 2.6,
    fontWeight: "700",
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    opacity: 0.45,
  },
  price: {
    fontSize: 12.5,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.4,
  },
});
