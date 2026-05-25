import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing } from "@/store/ring";
import { TEST_RINGS } from "@/lib/models";

export default function RingStylePicker() {
  const index = useRing((s) => s.testRingIndex);
  const setIndex = useRing((s) => s.setTestRingIndex);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {TEST_RINGS.map((r, i) => {
        const active = i === index;
        return (
          <Pressable
            key={r.id}
            onPress={() => setIndex(i)}
            style={styles.item}
            accessibilityLabel={r.label}
          >
            <View style={[styles.iconBox, active && styles.iconBoxActive]}>
              <Text style={[styles.glyph, active && styles.glyphActive]}>
                {String(i + 1).padStart(2, "0")}
              </Text>
            </View>
            <Text
              style={[styles.label, active && styles.labelActive]}
              numberOfLines={1}
            >
              {r.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 12, paddingVertical: 4, paddingHorizontal: 2 },
  item: { alignItems: "center", width: 78 },
  iconBox: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.03)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.08)",
  },
  iconBoxActive: {
    backgroundColor: "#111111",
    borderColor: "#111111",
  },
  glyph: {
    color: "rgba(17,17,17,0.6)",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  glyphActive: { color: "#ffffff" },
  label: {
    marginTop: 6,
    color: "rgba(17,17,17,0.6)",
    fontSize: 10,
    letterSpacing: 1.1,
    textAlign: "center",
  },
  labelActive: { color: "#111111", fontWeight: "700" },
});
