import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, CARAT_OPTIONS, type Carat } from "@/store/ring";
import { useResolvedThemeMode, useTheme } from "@/lib/theme";
import { CARAT_STONE } from "./icons/IconAssets";
import { glowPadding, selectionGlow } from "./icons/selectionGlow";

// One image for every carat, scaled. The row reads as a single stone
// growing rather than four different stones side by side, which is what
// the control actually means.
const SIZES: Record<Carat, number> = {
  0.5: 60,
  1.0: 80,
  1.5: 100,
  2.0: 122,
};

const PAD = glowPadding(Math.max(...Object.values(SIZES)));

export default function CaratPicker() {
  const carat = useRing((s) => s.carat);
  const setCarat = useRing((s) => s.setCarat);
  const t = useTheme();
  const mode = useResolvedThemeMode();
  const maxSize = Math.max(...Object.values(SIZES));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.row,
        // Reserve the halo's spread, sized off the largest stone in the row.
        { paddingHorizontal: PAD, paddingVertical: PAD, gap: 14 + PAD },
      ]}
    >
      {CARAT_OPTIONS.map((c) => {
        const active = c === carat;
        const label = c.toFixed(c % 1 === 0 ? 1 : 2);
        const size = SIZES[c as Carat];
        return (
          <Pressable
            key={c}
            onPress={() => setCarat(c as Carat)}
            style={[styles.item, { width: maxSize }]}
            accessibilityLabel={`${label} carat`}
            accessibilityState={{ selected: active }}
          >
            <View style={[styles.stoneSlot, { height: maxSize }]}>
              <View style={selectionGlow(active, size, mode)}>
                <Image
                  source={CARAT_STONE}
                  style={{ width: size, height: size, opacity: active ? 1 : 0.5 }}
                  resizeMode="contain"
                />
              </View>
            </View>
            <View style={styles.labelRow}>
              <Text
                style={[
                  styles.value,
                  { color: active ? t.ink : t.inkMuted, fontWeight: active ? "700" : "500" },
                ]}
              >
                {label}
              </Text>
              <Text style={[styles.unit, { color: t.inkMuted }]}>CT</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end" },
  item: { alignItems: "center" },
  stoneSlot: { justifyContent: "center", alignItems: "center" },
  labelRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
    marginTop: 8,
  },
  value: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  unit: {
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: "700",
  },
});
