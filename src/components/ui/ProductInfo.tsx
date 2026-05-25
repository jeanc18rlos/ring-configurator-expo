import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { useRing } from "@/store/ring";
import { productDescription, productMaterials } from "@/lib/product";
import { buildCatalog } from "@/lib/catalog";
import { useTheme } from "@/lib/theme";

export default function ProductInfo() {
  const cut = useRing((s) => s.cut);
  const stone = useRing((s) => s.stone);
  const headStyle = useRing((s) => s.headStyle);
  const shank = useRing((s) => s.shank);
  const carat = useRing((s) => s.carat);
  const headMetal = useRing((s) => s.headMetal);
  const shankMetal = useRing((s) => s.shankMetal);
  const ringIndex = useRing((s) => s.testRingIndex);
  const t = useTheme();

  const config = { carat, cut, stone, headStyle, shank, headMetal, shankMetal };
  const liveDescription = productDescription(config);
  const materials = productMaterials(config);

  const catalog = buildCatalog();
  const item = catalog.rings.find((r) => r.ringIndex === ringIndex);
  const tags = item?.tags ?? [];
  const editorial = item?.description ?? liveDescription;

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.rule, { backgroundColor: t.lineStrong }]} />

      <View style={styles.metaRow}>
        <Text style={[styles.metadata, { color: t.inkMuted }]}>
          {item?.metadata ?? "Composed configuration"}
        </Text>
      </View>

      <Animated.Text
        key={editorial}
        entering={FadeIn.duration(260)}
        exiting={FadeOut.duration(120)}
        style={[styles.description, { color: t.ink }]}
      >
        {editorial}
      </Animated.Text>

      <Animated.Text
        key={liveDescription}
        entering={FadeIn.duration(260)}
        style={[styles.live, { color: t.inkMuted }]}
      >
        {liveDescription}
      </Animated.Text>

      <View style={styles.chips}>
        {tags.map((tag) => (
          <View
            key={`tag-${tag}`}
            style={[styles.chip, styles.tagChip, { backgroundColor: t.ink, borderColor: t.ink }]}
          >
            <Text style={[styles.chipText, { color: t.onInk }]}>{tag.toUpperCase()}</Text>
          </View>
        ))}
        {materials.map((m) => (
          <Animated.View
            key={m.label}
            entering={FadeIn.duration(200)}
            style={[styles.chip, { backgroundColor: t.thumbBg, borderColor: t.line }]}
          >
            <Text style={[styles.chipText, { color: t.inkMuted }]}>
              {m.label.toUpperCase()}
            </Text>
          </Animated.View>
        ))}
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 16,
    gap: 10,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metadata: {
    fontSize: 10.5,
    letterSpacing: 0.4,
    fontStyle: "italic",
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    letterSpacing: 0.1,
    fontWeight: "300",
  },
  live: {
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontStyle: "italic",
    marginTop: 2,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 6,
    columnGap: 6,
    marginTop: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: "700",
  },
  tagChip: {},
});
