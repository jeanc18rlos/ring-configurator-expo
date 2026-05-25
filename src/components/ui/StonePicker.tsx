import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, type Stone } from "@/store/ring";
import { STONE_LABEL } from "@/lib/materials";
import { useResolvedThemeMode, useTheme } from "@/lib/theme";
import { ProductIcon, STONE_ICONS } from "./icons/IconAssets";
import { glowPadding, selectionGlow } from "./icons/selectionGlow";

const STONES: Stone[] = [
  "diamond",
  "moissanite",
  "cubic-zirconia",
  "emerald",
  "ruby",
  "sapphire",
];

const SIZE = 88;
const PAD = glowPadding(SIZE);

export default function StonePicker() {
  const stone = useRing((s) => s.stone);
  const setStone = useRing((s) => s.setStone);
  const t = useTheme();
  const mode = useResolvedThemeMode();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.row,
        // Reserve the halo's spread, or the ScrollView clips it square on
        // the outer chips and adjacent halos run into each other.
        { paddingHorizontal: PAD, paddingVertical: PAD, gap: 14 + PAD },
      ]}
    >
      {STONES.map((s) => {
        const active = s === stone;
        return (
          <Pressable
            key={s}
            onPress={() => setStone(s)}
            style={styles.item}
            accessibilityLabel={STONE_LABEL[s]}
            accessibilityState={{ selected: active }}
          >
            <View style={selectionGlow(active, SIZE, mode)}>
              <ProductIcon
                source={STONE_ICONS[s]}
                size={SIZE}
                style={{ opacity: active ? 1 : 0.5 }}
              />
            </View>
            <Text
              style={[
                styles.label,
                { color: active ? t.ink : t.inkMuted, fontWeight: active ? "700" : "500" },
              ]}
            >
              {STONE_LABEL[s]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  item: { alignItems: "center", width: SIZE },
  label: {
    marginTop: 8,
    fontSize: 10.5,
    letterSpacing: 1.4,
    textAlign: "center",
  },
});
