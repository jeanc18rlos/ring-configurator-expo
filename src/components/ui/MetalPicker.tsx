import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, type Metal } from "@/store/ring";
import { METAL_LABEL } from "@/lib/materials";
import { useResolvedThemeMode, useTheme } from "@/lib/theme";
import { ProductIcon, METAL_ICONS } from "./icons/IconAssets";
import { glowPadding, selectionGlow } from "./icons/selectionGlow";

const METALS: Metal[] = [
  "gold",
  "white-gold",
  "rose-gold",
  "platinum",
  "sterling-silver",
  "stainless-steel",
];

const SIZE = 88;
const PAD = glowPadding(SIZE);

export default function MetalPicker({ target }: { target: "head" | "shank" }) {
  const headMetal = useRing((s) => s.headMetal);
  const shankMetal = useRing((s) => s.shankMetal);
  const setHeadMetal = useRing((s) => s.setHeadMetal);
  const setShankMetal = useRing((s) => s.setShankMetal);
  const t = useTheme();
  const mode = useResolvedThemeMode();

  const current = target === "head" ? headMetal : shankMetal;

  // Always set both, whatever the picker's target.
  //
  // Bespoke already did this. A single-stone ring did not, and its metal
  // tab drives the shank target — but a single ring is one GLB, so the
  // shank wiring effect returns early (`shankGltf === headGltf`) and every
  // metal mesh ends up in the head list. Setting shankMetal there updates
  // nothing, which is why the control appeared dead.
  //
  // Nothing currently offers separate head and shank metals, so unifying
  // is not a lost capability. Splitting them again means giving each
  // target its own mesh list first.
  const setMetal = (m: Metal) => {
    setHeadMetal(m);
    setShankMetal(m);
  };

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
      {METALS.map((m) => {
        const active = m === current;
        return (
          <Pressable
            key={m}
            onPress={() => setMetal(m)}
            style={styles.item}
            accessibilityLabel={METAL_LABEL[m]}
            accessibilityState={{ selected: active }}
          >
            <View style={selectionGlow(active, SIZE, mode)}>
              <ProductIcon
                source={METAL_ICONS[m]}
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
              {METAL_LABEL[m]}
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
