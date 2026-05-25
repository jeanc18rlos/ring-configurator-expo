import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, type Cut } from "@/store/ring";
import { CUT_LABEL } from "@/lib/models";
import CutGlyph from "./CutGlyph";

const CUTS: Cut[] = ["round", "oval"];

export default function CutPicker() {
  const cut = useRing((s) => s.cut);
  const setCut = useRing((s) => s.setCut);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {CUTS.map((c) => {
        const active = c === cut;
        return (
          <Pressable
            key={c}
            onPress={() => setCut(c)}
            style={styles.item}
            accessibilityLabel={CUT_LABEL[c]}
          >
            <View style={[styles.iconBox, active && styles.iconBoxActive]}>
              <CutGlyph
                cut={c}
                size={36}
                stroke={active ? "#ffffff" : "#111111"}
                strokeWidth={1.4}
                shaded
                highlight={active ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.06)"}
              />
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>
              {CUT_LABEL[c]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 12, paddingVertical: 4, paddingHorizontal: 2 },
  item: { alignItems: "center", width: 72 },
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
  label: {
    marginTop: 6,
    color: "rgba(17,17,17,0.6)",
    fontSize: 10,
    letterSpacing: 1.3,
  },
  labelActive: { color: "#111111", fontWeight: "700" },
});
