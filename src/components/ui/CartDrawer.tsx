import { useEffect } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { BlurView } from "expo-blur";

import { useRing, type CartItem } from "@/store/ring";
import { useTheme, useResolvedThemeMode } from "@/lib/theme";
import { METAL_LABEL, STONE_LABEL } from "@/lib/materials";
import { formatPrice, priceBreakdown } from "@/lib/product";

const EASE_OUT_LUX = Easing.bezier(0.32, 0.72, 0.0, 1.0);
const EASE_IN_LUX = Easing.bezier(0.6, 0.0, 0.68, 0.06);

export default function CartDrawer() {
  const open = useRing((s) => s.cartOpen);
  const setOpen = useRing((s) => s.setCartOpen);
  const items = useRing((s) => s.cart);
  const remove = useRing((s) => s.removeFromCart);
  const setScreen = useRing((s) => s.setScreen);
  const t = useTheme();
  const mode = useResolvedThemeMode();

  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(open ? 1 : 0, {
      duration: open ? 380 : 280,
      easing: open ? EASE_OUT_LUX : EASE_IN_LUX,
    });
  }, [open, progress]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 720 }],
  }));

  if (!open && progress.value < 0.02) return null;

  const subtotal = items.reduce((s, it) => s + it.price, 0);

  const checkout = () => {
    setOpen(false);
    setTimeout(() => setScreen("checkout"), 280);
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? "auto" : "none"}>
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
        <BlurView intensity={32} tint={mode === "dark" ? "dark" : "dark"} style={StyleSheet.absoluteFill} />
        <View style={[styles.backdropTint, { backgroundColor: mode === "dark" ? "rgba(0,0,0,0.45)" : "rgba(20,16,12,0.32)" }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
      </Animated.View>

      <Animated.View style={[styles.sheet, { backgroundColor: t.bg }, panelStyle]}>
        <View style={[styles.grabber, { backgroundColor: t.lineStrong }]} />
        <View style={[styles.header, { borderBottomColor: t.line }]}>
          <Text style={[styles.eyebrow, { color: t.ink }]}>YOUR SELECTION</Text>
          <Text style={[styles.count, { color: t.inkMuted }]}>
            {items.length} {items.length === 1 ? "PIECE" : "PIECES"}
          </Text>
        </View>

        {items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: t.ink }]}>Nothing chosen yet</Text>
            <Text style={[styles.emptyBody, { color: t.inkMuted }]}>
              Configure a piece and use “Add to Selection” to bring it here.
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {items.map((it) => (
              <CartLine
                key={it.id}
                item={it}
                onRemove={() => remove(it.id)}
              />
            ))}
          </ScrollView>
        )}

        <View style={[styles.footer, { backgroundColor: t.bg, borderTopColor: t.line }]}>
          <View style={styles.subtotalRow}>
            <View>
              <Text style={[styles.subtotalLabel, { color: t.inkMuted }]}>SUBTOTAL</Text>
              <Text style={[styles.subtotalNote, { color: t.inkMuted }]}>VAT included · Complimentary shipping</Text>
            </View>
            <Text style={[styles.subtotalValue, { color: t.ink }]}>{formatPrice(subtotal)}</Text>
          </View>
          <Pressable
            onPress={checkout}
            disabled={items.length === 0}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: items.length === 0 ? t.inkSoft : t.ink },
              pressed && styles.ctaPressed,
            ]}
          >
            <Text style={[styles.ctaText, { color: items.length === 0 ? t.bg : t.onInk }]}>
              PROCEED TO CHECKOUT
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

function CartLine({
  item,
  onRemove,
}: {
  item: CartItem;
  onRemove: () => void;
}) {
  const expanded = useRing((s) => !!s.expandedCartItems[item.id]);
  const toggle = useRing((s) => s.toggleCartItemExpanded);
  const t = useTheme();

  const lines = priceBreakdown({
    carat: item.carat,
    cut: item.cut,
    stone: item.stone,
    headStyle: item.headStyle,
    shank: item.shank,
    headMetal: item.metal,
    shankMetal: item.shankMetal,
  });

  return (
    <View
      style={[
        lineStyles.wrap,
        { backgroundColor: t.surface, borderColor: t.line },
      ]}
    >
      <View style={lineStyles.row}>
        <View style={[lineStyles.thumb, { backgroundColor: t.thumbBg }]}>
          {item.thumbnail ? (
            <Image source={{ uri: item.thumbnail }} style={lineStyles.thumbImg} resizeMode="cover" />
          ) : (
            <Text style={[lineStyles.thumbGlyph, { color: t.ink }]}>
              {String(item.ringIndex + 1).padStart(2, "0")}
            </Text>
          )}
        </View>
        <View style={lineStyles.meta}>
          <Text style={[lineStyles.label, { color: t.ink }]}>{item.ringLabel}</Text>
          <Text style={[lineStyles.spec, { color: t.inkMuted }]}>
            {STONE_LABEL[item.stone]} · {METAL_LABEL[item.metal]}
          </Text>
          <Pressable
            onPress={() => toggle(item.id)}
            hitSlop={6}
            style={lineStyles.expandBtn}
          >
            <Text style={[lineStyles.expandText, { color: t.ink }]}>
              {expanded ? "Hide details" : "Order details"}
            </Text>
            <Text style={[lineStyles.expandChev, { color: t.ink }]}>{expanded ? "▴" : "▾"}</Text>
          </Pressable>
        </View>
        <View style={lineStyles.priceCol}>
          <Text style={[lineStyles.price, { color: t.ink }]}>{formatPrice(item.price)}</Text>
          <Pressable
            onPress={onRemove}
            style={[lineStyles.removeBtn, { borderColor: t.line }]}
            hitSlop={6}
          >
            <Text style={[lineStyles.removeGlyph, { color: t.inkMuted }]}>×</Text>
          </Pressable>
        </View>
      </View>

      {expanded ? (
        <View style={[lineStyles.breakdown, { borderTopColor: t.line }]}>
          {lines.map((ln, i) => (
            <View key={i} style={lineStyles.breakdownRow}>
              <View style={{ flex: 1 }}>
                <Text style={[lineStyles.bdLabel, { color: t.ink }]}>{ln.label}</Text>
                <Text style={[lineStyles.bdSub, { color: t.inkMuted }]}>{ln.sub}</Text>
              </View>
              <Text style={[lineStyles.bdAmount, { color: t.ink }]}>{formatPrice(ln.amount)}</Text>
            </View>
          ))}
          <View style={[lineStyles.breakdownTotalRow, { borderTopColor: t.line }]}>
            <Text style={[lineStyles.bdTotalLabel, { color: t.inkMuted }]}>FINAL · ROUNDED</Text>
            <Text style={[lineStyles.bdTotalValue, { color: t.ink }]}>{formatPrice(item.price)}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdropTint: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 8,
    maxHeight: "88%",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: -8 },
    shadowRadius: 16,
    elevation: 12,
  },
  grabber: {
    alignSelf: "center",
    width: 44,
    height: 4,
    borderRadius: 2,
    opacity: 0.5,
    marginTop: 6,
    marginBottom: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 3.2,
  },
  count: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 2.4,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 8,
    paddingVertical: 56,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  emptyBody: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: "center",
  },
  list: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 30,
    gap: 12,
  },
  subtotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  subtotalLabel: {
    fontSize: 10,
    letterSpacing: 2.6,
    fontWeight: "700",
  },
  subtotalNote: {
    fontSize: 10,
    marginTop: 2,
  },
  subtotalValue: {
    fontSize: 24,
    fontWeight: "300",
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.3,
  },
  cta: {
    paddingVertical: 17,
    borderRadius: 999,
    alignItems: "center",
  },
  ctaPressed: { opacity: 0.86 },
  ctaText: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 2.8,
  },
});

const lineStyles = StyleSheet.create({
  wrap: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    gap: 12,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImg: {
    width: "100%",
    height: "100%",
  },
  thumbGlyph: {
    fontSize: 18,
    fontWeight: "300",
    letterSpacing: 1.6,
  },
  meta: { flex: 1, gap: 4, paddingTop: 2 },
  label: {
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  spec: {
    fontSize: 11.5,
    letterSpacing: 0.4,
  },
  expandBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 4,
  },
  expandText: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  expandChev: {
    fontSize: 9,
  },
  priceCol: {
    alignItems: "flex-end",
    gap: 8,
  },
  price: {
    fontSize: 14,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  removeBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  removeGlyph: {
    fontSize: 16,
    lineHeight: 16,
    marginTop: -1,
  },
  breakdown: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 4,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
  },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: 10,
    gap: 12,
  },
  bdLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  bdSub: {
    fontSize: 10,
    marginTop: 2,
    letterSpacing: 0.2,
  },
  bdAmount: {
    fontSize: 12,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
  },
  breakdownTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  bdTotalLabel: {
    fontSize: 10,
    letterSpacing: 2.4,
    fontWeight: "700",
  },
  bdTotalValue: {
    fontSize: 13.5,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
});
