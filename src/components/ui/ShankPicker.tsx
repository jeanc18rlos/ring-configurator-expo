import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, type Shank } from "@/store/ring";
import { SHANK_LABEL } from "@/lib/models";
import { useResolvedThemeMode, useTheme } from "@/lib/theme";
import { ProductIcon, SHANK_ICONS } from "./icons/IconAssets";
import { glowPadding, selectionGlow } from "./icons/selectionGlow";

const SHANKS: Shank[] = [
  "curve-plain",
  "curve-pave",
  "split-plain",
  "split-pave",
  "cathedral-plain",
];

const SIZE = 136;
const PAD = 14; // inset between icon edge and circular stroke
const ICON = SIZE - PAD * 2;

export default function ShankPicker() {
  const shank = useRing((s) => s.shank);
  const setShank = useRing((s) => s.setShank);
  const bumpSwapEpoch = useRing((s) => s.bumpSwapEpoch);
  const t = useTheme();
  const mode = useResolvedThemeMode();
  const pick = (s: Shank) => {
    if (s === shank) return;
    bumpSwapEpoch();
    setShank(s);
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.row,
        { paddingHorizontal: PAD, paddingVertical: PAD, gap: 14 + PAD },
      ]}
    >
      {SHANKS.map((s) => {
        const active = s === shank;
        return (
          <Pressable
            key={s}
            onPress={() => pick(s)}
            style={styles.item}
            accessibilityLabel={SHANK_LABEL[s]}
            accessibilityState={{ selected: active }}
          >
            <View style={selectionGlow(active, ICON, mode)}>
              <ProductIcon
                source={SHANK_ICONS[s]}
                size={ICON}
                style={{ opacity: active ? 1 : 0.5 }}
              />
            </View>
            <Text
              style={[
                styles.label,
                { color: active ? t.ink : t.inkMuted, fontWeight: active ? "700" : "500" },
              ]}
            >
              {SHANK_LABEL[s]}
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
