import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, type HeadStyle } from "@/store/ring";
import { HEAD_STYLE_LABEL } from "@/lib/models";
import { useResolvedThemeMode, useTheme } from "@/lib/theme";
import { ProductIcon, HEAD_ICONS } from "./icons/IconAssets";
import { glowPadding, selectionGlow } from "./icons/selectionGlow";

const HEADS: HeadStyle[] = [
  "tiffany-basket-round",
  "tiffany-basket-oval",
  "cathedral-basket-round",
  "cathedral-basket-oval",
];

const SIZE = 112;
// No stroke to inset from any more; the icon fills the chip and the
// padding below is the room the halo needs in the track.
const ICON = SIZE;
const PAD = glowPadding(ICON);

export default function HeadPicker() {
  const headStyle = useRing((s) => s.headStyle);
  const setHeadStyle = useRing((s) => s.setHeadStyle);
  const bumpSwapEpoch = useRing((s) => s.bumpSwapEpoch);
  const t = useTheme();
  const mode = useResolvedThemeMode();
  const pick = (h: HeadStyle) => {
    if (h === headStyle) return;
    bumpSwapEpoch();
    setHeadStyle(h);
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
      {HEADS.map((h) => {
        const active = h === headStyle;
        return (
          <Pressable
            key={h}
            onPress={() => pick(h)}
            style={styles.item}
            accessibilityLabel={HEAD_STYLE_LABEL[h]}
            accessibilityState={{ selected: active }}
          >
            <View style={selectionGlow(active, ICON, mode)}>
              <ProductIcon
                source={HEAD_ICONS[h]}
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
              {HEAD_STYLE_LABEL[h]}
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
