import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
} from "react-native-reanimated";

import { useRing } from "@/store/ring";
import { useTheme } from "@/lib/theme";
import { webContentCap } from "@/lib/layout";
import { METAL_LABEL, STONE_LABEL } from "@/lib/materials";
import { formatPrice, priceBreakdown } from "@/lib/product";

export default function CheckoutScreen() {
  const items = useRing((s) => s.cart);
  const clearCart = useRing((s) => s.clearCart);
  const setScreen = useRing((s) => s.setScreen);
  const [placed, setPlaced] = useState(false);
  const t = useTheme();

  const subtotal = items.reduce((s, it) => s + it.price, 0);
  const total = subtotal;

  const placeOrder = () => setPlaced(true);
  const dismiss = () => {
    clearCart();
    setPlaced(false);
    setScreen("picker");
  };

  return (
    <SafeAreaView style={[styles.safe, webContentCap]}>
      <View style={[styles.header, { borderBottomColor: t.line }]}>
        <Pressable
          onPress={() => setScreen("picker")}
          style={[styles.back, { borderColor: t.lineStrong }]}
          hitSlop={8}
        >
          <Text style={[styles.backGlyph, { color: t.ink }]}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: t.ink }]}>Checkout</Text>
        <View style={{ width: 32 }} />
      </View>

      {placed ? (
        <Animated.View
          style={styles.successWrap}
          entering={FadeIn.duration(420)}
          exiting={FadeOut.duration(220)}
        >
          <Animated.View entering={FadeInDown.delay(80).duration(420)}>
            <Text style={[styles.successEyebrow, { color: t.inkMuted }]}>ORDER CONFIRMED</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(180).duration(520)}>
            <Text style={[styles.successTitle, { color: t.ink }]}>Thank you</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(260).duration(520)}>
            <Text style={[styles.successBody, { color: t.inkMuted }]}>
              A confirmation has been sent to your registered address.{"\n"}
              Each piece is hand-finished in our Paris atelier and ships within
              14 days.
            </Text>
          </Animated.View>
          <Animated.View
            entering={FadeInDown.delay(420).duration(520)}
            style={{ marginTop: 24 }}
          >
            <Pressable
              onPress={dismiss}
              style={({ pressed }) => [
                styles.cta,
                { backgroundColor: t.ink },
                pressed && styles.ctaPressed,
              ]}
            >
              <Text style={[styles.ctaText, { color: t.onInk }]}>RETURN TO COLLECTION</Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Animated.View entering={FadeInDown.duration(380)}>
            <Text style={[styles.sectionEyebrow, { color: t.inkMuted }]}>YOUR SELECTION</Text>
          </Animated.View>
          {items.length === 0 ? (
            <Text style={[styles.empty, { color: t.inkMuted }]}>Your selection is empty.</Text>
          ) : (
            items.map((it, i) => {
              const lines = priceBreakdown({
                carat: it.carat,
                cut: it.cut,
                stone: it.stone,
                headStyle: it.headStyle,
                shank: it.shank,
                headMetal: it.metal,
                shankMetal: it.shankMetal,
              });
              return (
                <Animated.View
                  key={it.id}
                  entering={FadeInDown.delay(60 + i * 50).duration(380)}
                  style={[
                    styles.lineItem,
                    { backgroundColor: t.surface, borderColor: t.line },
                  ]}
                >
                  <View style={styles.lineRow}>
                    <View style={[styles.lineThumb, { backgroundColor: t.thumbBg }]}>
                      {it.thumbnail ? (
                        <Image
                          source={{ uri: it.thumbnail }}
                          style={styles.lineThumbImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={[styles.lineThumbGlyph, { color: t.ink }]}>
                          {String(it.ringIndex + 1).padStart(2, "0")}
                        </Text>
                      )}
                    </View>
                    <View style={styles.lineMeta}>
                      <Text style={[styles.lineLabel, { color: t.ink }]}>{it.ringLabel}</Text>
                      <Text style={[styles.lineSpec, { color: t.inkMuted }]}>
                        {STONE_LABEL[it.stone]} · {METAL_LABEL[it.metal]}
                      </Text>
                    </View>
                    <Text style={[styles.linePrice, { color: t.ink }]}>{formatPrice(it.price)}</Text>
                  </View>
                  <View style={[styles.lineBreakdown, { borderTopColor: t.line }]}>
                    {lines.map((ln, j) => (
                      <View key={j} style={styles.bdRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.bdLabel, { color: t.ink }]}>{ln.label}</Text>
                          <Text style={[styles.bdSub, { color: t.inkMuted }]}>{ln.sub}</Text>
                        </View>
                        <Text style={[styles.bdAmount, { color: t.inkMuted }]}>
                          {formatPrice(ln.amount)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </Animated.View>
              );
            })
          )}

          <Animated.View
            entering={FadeInDown.delay(200).duration(380)}
            style={[
              styles.summary,
              { backgroundColor: t.surface, borderColor: t.line },
            ]}
          >
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: t.inkMuted }]}>Subtotal</Text>
              <Text style={[styles.summaryValue, { color: t.ink }]}>{formatPrice(subtotal)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: t.inkMuted }]}>Shipping</Text>
              <Text style={[styles.summaryValue, { color: t.ink }]}>Complimentary</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: t.line }]} />
            <View style={styles.summaryRow}>
              <Text style={[styles.totalLabel, { color: t.ink }]}>TOTAL</Text>
              <Text style={[styles.totalValue, { color: t.ink }]}>{formatPrice(total)}</Text>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(280).duration(380)}>
            <Pressable
              onPress={placeOrder}
              disabled={items.length === 0}
              style={({ pressed }) => [
                styles.cta,
                { backgroundColor: items.length === 0 ? t.inkSoft : t.ink },
                pressed && styles.ctaPressed,
              ]}
            >
              <Text style={[styles.ctaText, { color: t.onInk }]}>PLACE ORDER</Text>
            </Pressable>
          </Animated.View>

          <Text style={[styles.disclaimer, { color: t.inkSoft }]}>
            This is a demo storefront. No payment will be charged.
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: {
    width: 32, height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: {
    fontSize: 22, lineHeight: 22, marginTop: -2,
    fontWeight: "300",
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 2.6,
  },
  scroll: {
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 36,
    gap: 12,
  },
  sectionEyebrow: {
    fontSize: 10,
    letterSpacing: 2.8,
    fontWeight: "700",
    marginBottom: 4,
  },
  empty: {
    fontSize: 13,
    paddingVertical: 24,
    textAlign: "center",
  },
  lineItem: {
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  lineThumb: {
    width: 64, height: 64,
    borderRadius: 11,
    alignItems: "center", justifyContent: "center",
    overflow: "hidden",
  },
  lineThumbImg: { width: "100%", height: "100%" },
  lineThumbGlyph: {
    fontSize: 14,
    fontWeight: "300",
    letterSpacing: 1.6,
  },
  lineBreakdown: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 8,
  },
  bdRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  bdLabel: {
    fontSize: 11.5,
    fontWeight: "500",
  },
  bdSub: {
    fontSize: 9.5,
    marginTop: 1,
  },
  bdAmount: {
    fontSize: 11.5,
    fontVariant: ["tabular-nums"],
  },
  lineMeta: { flex: 1, gap: 3 },
  lineLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  lineSpec: {
    fontSize: 11.5,
    letterSpacing: 0.4,
  },
  linePrice: {
    fontSize: 14,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  summary: {
    marginTop: 18,
    borderRadius: 14,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryValue: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2.6,
  },
  totalValue: {
    fontSize: 22,
    fontWeight: "300",
    fontVariant: ["tabular-nums"],
  },
  cta: {
    marginTop: 8,
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
  },
  ctaPressed: { opacity: 0.85 },
  ctaText: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 2.6,
  },
  disclaimer: {
    fontSize: 10.5,
    letterSpacing: 0.6,
    textAlign: "center",
    marginTop: 14,
    fontStyle: "italic",
  },
  successWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  successEyebrow: {
    fontSize: 11,
    letterSpacing: 3.2,
    fontWeight: "700",
    textAlign: "center",
  },
  successTitle: {
    fontSize: 36,
    fontWeight: "300",
    letterSpacing: -0.5,
    marginTop: 14,
    textAlign: "center",
  },
  successBody: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
    textAlign: "center",
  },
});
