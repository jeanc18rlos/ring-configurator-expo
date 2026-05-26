import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, RING_SIZE_OPTIONS, type RingSize } from "@/store/ring";
import { useTheme } from "@/lib/theme";

/**
 * US ring size picker. Each option is a circular pill whose diameter
 * scales with the underlying size so the row visually reads as "smaller
 * → larger finger". Active state fills the pill with ink; inactive is
 * an outlined circle. Drives a non-uniform radial scale on the shank in
 * Ring.tsx — the head stays the same size.
 */

// Diameter per US size — grows linearly so the visual jump matches the
// physical one. Sized so the smallest still feels tappable.
const SIZES: Record<RingSize, number> = {
  5: 60,
  6: 76,
  7: 92,
  8: 108,
};

export default function RingSizePicker() {
  const ringSize = useRing((s) => s.ringSize);
  const setRingSize = useRing((s) => s.setRingSize);
  const t = useTheme();
  const maxSize = Math.max(...Object.values(SIZES));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {RING_SIZE_OPTIONS.map((s) => {
        const active = s === ringSize;
        const size = SIZES[s as RingSize];
        // Number sizing scales with the pill so it always looks balanced.
        const numFont = Math.round(size * 0.38);
        return (
          <Pressable
            key={s}
            onPress={() => setRingSize(s as RingSize)}
            style={[styles.item, { width: maxSize }]}
            accessibilityLabel={`US ring size ${s}`}
          >
            {/* Bottom-aligned rather than centred. Centring a 60px chip in
                a 108px band leaves 24px of dead space above it, which reads
                as the row being top-padded. Sitting them on a common
                baseline lets the sizes grow upward, matching carat. */}
            <View style={{ height: maxSize, justifyContent: "flex-end" }}>
              <View
                style={{
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  borderWidth: active ? 0 : StyleSheet.hairlineWidth * 2,
                  borderColor: t.lineStrong,
                  backgroundColor: active ? t.ink : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    color: active ? t.onInk : t.ink,
                    fontSize: numFont,
                    fontWeight: "300",
                    fontVariant: ["tabular-nums"],
                    letterSpacing: -0.5,
                    lineHeight: numFont * 1.05,
                  }}
                >
                  {s}
                </Text>
              </View>
            </View>
            <View style={styles.labelRow}>
              <Text
                style={[
                  styles.unit,
                  { color: active ? t.ink : t.inkMuted, fontWeight: active ? "700" : "500" },
                ]}
              >
                US {s}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 14,
    paddingVertical: 4,
    paddingHorizontal: 2,
    alignItems: "flex-end",
  },
  item: { alignItems: "center" },
  labelRow: {
    marginTop: 8,
    alignItems: "center",
  },
  unit: {
    fontSize: 10,
    letterSpacing: 1.8,
  },
});
