import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { useTheme, useResolvedThemeMode } from "@/lib/theme";
import { DEFAULT_RING_PREVIEWS } from "@/lib/ringPreviews";
import type { CatalogItem } from "@/lib/catalog";

// Card is just the image — no separate meta band below. Label, badge,
// and tags all overlay onto the render.
const CARD_WIDTH = 224;
const CARD_HEIGHT = 272;
const THUMB_HEIGHT = 272;

/**
 * Catalog tile. Image fills the entire thumb area edge-to-edge.
 * Marketing chrome is overlaid on the image so the meta band below
 * can stay slim:
 *   - badge (BEST SELLER / LAB-GROWN DIAMONDS / NEW / …) top-left
 *   - first two tags as fine chips top-right
 *   - label sits on a short dark-to-transparent gradient at the bottom
 *     of the image for legibility
 *   - meta band below image only holds the label, kept tight
 */
export default function CatalogCard({
  item,
  onPress,
}: {
  item: CatalogItem;
  onPress?: () => void;
}) {
  // Home cards always show the bundled product preview — no live
  // captures or disk-cached renders. Live capture is reserved for cart
  // and checkout thumbnails (see AddToSelection).
  const preview =
    item.ringIndex !== undefined ? DEFAULT_RING_PREVIEWS[item.ringIndex] : undefined;
  const t = useTheme();
  const mode = useResolvedThemeMode();
  // Thumbnail backdrop colours: warm cream in light mode, deep ink in dark.
  const thumbTop = mode === "dark" ? "#1f1a14" : "#fbf6ef";
  const thumbBottom = mode === "dark" ? "#0e0b08" : "#ece3d3";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: t.surface, borderColor: t.line },
        pressed && styles.cardPressed,
      ]}
      accessibilityLabel={item.label}
    >
      <View style={styles.thumb}>
        <LinearGradient
          colors={[thumbTop, thumbBottom]}
          style={StyleSheet.absoluteFill}
        />
        <Svg
          width="100%"
          height="100%"
          style={StyleSheet.absoluteFill}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <Defs>
            <RadialGradient id="spot" cx="50%" cy="20%" rx="60%" ry="50%">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
              <Stop offset="0.55" stopColor="#ffffff" stopOpacity="0.15" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="20" r="60" fill="url(#spot)" />
        </Svg>

        {preview ? (
          <Image source={preview} style={styles.render} resizeMode="cover" />
        ) : (
          <RingGlyph />
        )}

        {/* Marketing badge — top-left */}
        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {item.badge}
          </Text>
        </View>

        {/* Two-tag pill row — top-right */}
        {item.tags.length > 0 ? (
          <View style={styles.tagRow}>
            {item.tags.slice(0, 2).map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText} numberOfLines={1}>
                  {t}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Soft dark gradient at the bottom for label legibility */}
        <LinearGradient
          colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]}
          style={styles.labelScrim}
        />
        <Text style={styles.labelOnImage} numberOfLines={1}>
          {item.label}
        </Text>
      </View>
    </Pressable>
  );
}

function RingGlyph() {
  // Use the active ink so the glyph stays legible on either bg.
  const mode = useResolvedThemeMode();
  const ink = mode === "dark" ? "#f3eade" : "#1a1612";
  return (
    <Svg width="120" height="120" viewBox="0 0 120 120" style={styles.glyph}>
      <Defs>
        <RadialGradient id="band" cx="50%" cy="50%" r="50%">
          <Stop offset="0.6" stopColor={ink} stopOpacity="0" />
          <Stop offset="1" stopColor={ink} stopOpacity="0.18" />
        </RadialGradient>
        <RadialGradient id="gem" cx="50%" cy="40%" r="60%">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <Stop offset="0.5" stopColor="#dfe6ee" stopOpacity="0.9" />
          <Stop offset="1" stopColor={ink} stopOpacity="0.45" />
        </RadialGradient>
      </Defs>
      <Circle cx="60" cy="74" r="32" fill="none" stroke={ink} strokeWidth="2.5" />
      <Circle cx="60" cy="74" r="32" fill="url(#band)" />
      <Circle cx="60" cy="36" r="11" fill="url(#gem)" stroke={ink} strokeWidth="1" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    shadowOpacity: 0.05,
  },
  thumb: {
    height: THUMB_HEIGHT,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  render: {
    width: "100%",
    height: "100%",
  },
  glyph: { zIndex: 1 },

  // Marketing badge (top-left). White text on dark ink for high-contrast
  // legibility against any background.
  badge: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: "rgba(26,22,18,0.92)",
    maxWidth: "70%",
  },
  badgeText: {
    color: "#fbf8f4",
    fontSize: 9,
    letterSpacing: 1.8,
    fontWeight: "700",
  },

  // Tag chips (top-right) — pill-shaped frosted-glass look.
  tagRow: {
    position: "absolute",
    top: 10,
    right: 10,
    alignItems: "flex-end",
    gap: 4,
  },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(251,248,244,0.88)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(26,22,18,0.12)",
  },
  tagText: {
    color: "#1a1612",
    fontSize: 8.5,
    letterSpacing: 0.9,
    fontWeight: "700",
  },

  // Label gradient + text at the bottom of the image area.
  labelScrim: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 78,
  },
  labelOnImage: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    color: "#fbf8f4",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
});

export const CATALOG_CARD_WIDTH = CARD_WIDTH;
