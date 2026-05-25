import { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { useRing } from "@/store/ring";
import { useTheme, useResolvedThemeMode } from "@/lib/theme";
import { webContentCap } from "@/lib/layout";
import { BRAND_META } from "@/lib/theme";
import { buildCatalog, type CatalogItem } from "@/lib/catalog";
import CatalogCard, { CATALOG_CARD_WIDTH } from "@/components/ui/CatalogCard";
import CartButton from "@/components/ui/CartButton";

/**
 * Home screen. The rings carousel is the only live category; earrings,
 * bracelets and necklaces are represented as a single "coming soon"
 * note at the bottom. Picking a ring sets the index, bumps
 * sessionEpoch, switches to the configurator screen.
 */
export default function RingPickerScreen() {
  const setScreen = useRing((s) => s.setScreen);
  const setTestRingIndex = useRing((s) => s.setTestRingIndex);
  const setViewerLoading = useRing((s) => s.setViewerLoading);
  const t = useTheme();

  const catalog = useMemo(() => buildCatalog(), []);

  const openRing = (item: CatalogItem) => {
    setTestRingIndex(item.ringIndex);
    setViewerLoading(true);
    useRing.setState((s) => ({ sessionEpoch: s.sessionEpoch + 1 }));
    setScreen("configurator");
  };

  return (
    <SafeAreaView style={[styles.safe, webContentCap]}>
      <View style={styles.topBar}>
        <View style={styles.brandCol}>
          <Text style={[styles.brandMark, { color: t.ink }]}>{BRAND_META.name}</Text>
          <Text style={[styles.brandSub, { color: t.inkMuted }]}>{BRAND_META.tagline}</Text>
        </View>
        <ThemeToggle />
        <CartButton />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.hero}>
          <Text style={[styles.heroEyebrow, { color: t.inkMuted }]}>NEW SEASON</Text>
          <Text style={[styles.heroTitle, { color: t.ink }]}>Fine Jewellery,{"\n"}Composed</Text>
          <Text style={[styles.heroLede, { color: t.inkMuted }]}>
            Hand-modelled pieces, configurable in stone and metal. Each
            composition reflects light through a real-time gem renderer.
          </Text>
        </View>

        <CategoryRow items={catalog.rings} onPress={openRing} />

        <View style={categoryStyles.comingSoon}>
          <View style={[categoryStyles.rule, { backgroundColor: t.line }]} />
          <Text style={[categoryStyles.comingSoonEyebrow, { color: t.inkMuted }]}>NEXT</Text>
          <Text style={[categoryStyles.comingSoonTitle, { color: t.ink }]}>
            Earrings · Bracelets · Necklaces
          </Text>
          <Text style={[categoryStyles.comingSoonBlurb, { color: t.inkMuted }]}>
            Coming soon.
          </Text>
        </View>

        <View style={styles.footer}>
          <View style={[styles.footerRule, { backgroundColor: t.lineStrong }]} />
          <Text style={[styles.footerLine, { color: t.ink }]}>
            {BRAND_META.name} · {new Date().getFullYear()}
          </Text>
          <Text style={[styles.footerLineMuted, { color: t.inkMuted }]}>
            Hand-finished in Paris · Complimentary worldwide shipping ·
            Lifetime maintenance
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CategoryRow({
  items,
  onPress,
}: {
  items: CatalogItem[];
  onPress: (item: CatalogItem) => void;
}) {
  const t = useTheme();
  return (
    <View style={categoryStyles.section}>
      <View style={categoryStyles.head}>
        <View style={categoryStyles.headCol}>
          <Text style={[categoryStyles.eyebrow, { color: t.inkMuted }]}>
            {String(items.length).padStart(2, "0")} PIECES
          </Text>
          <Text style={[categoryStyles.title, { color: t.ink }]}>Rings</Text>
          <Text style={[categoryStyles.blurb, { color: t.inkMuted }]}>
            Six compositions, configurable in stone and metal.
          </Text>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CATALOG_CARD_WIDTH + 14}
        snapToAlignment="start"
        decelerationRate="fast"
        contentContainerStyle={categoryStyles.row}
      >
        {items.map((it) => (
          <CatalogCard key={it.id} item={it} onPress={() => onPress(it)} />
        ))}
        {/* Trailing spacer so the last card can clear the right edge */}
        <View style={{ width: 12 }} />
      </ScrollView>
    </View>
  );
}

/**
 * Tiny inline theme toggle. Cycles `system` → `light` → `dark` → `system`.
 * Icon reflects the *resolved* appearance so the user can see what's
 * currently rendered, while the tap advances the preference.
 */
function ThemeToggle() {
  const mode = useRing((s) => s.themeMode);
  const setMode = useRing((s) => s.setThemeMode);
  const t = useTheme();
  const resolved = useResolvedThemeMode();
  const next = mode === "system" ? "light" : mode === "light" ? "dark" : "system";

  return (
    <Pressable
      onPress={() => setMode(next)}
      hitSlop={8}
      style={[styles.themeBtn, { borderColor: t.lineStrong }]}
      accessibilityLabel={`Theme: ${mode}. Tap to switch to ${next}.`}
    >
      {resolved === "dark" ? (
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Path
            d="M21 13 A9 9 0 1 1 11 3 A7 7 0 0 0 21 13 Z"
            fill={t.ink}
            stroke={t.ink}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        </Svg>
      ) : (
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={4} fill={t.ink} />
          <Path
            d="M12 3 V5 M12 19 V21 M3 12 H5 M19 12 H21 M5.6 5.6 L7 7 M17 17 L18.4 18.4 M5.6 18.4 L7 17 M17 7 L18.4 5.6"
            stroke={t.ink}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </Svg>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 10,
  },
  brandCol: { flex: 1, gap: 1 },
  brandMark: {
    fontSize: 19,
    fontWeight: "300",
    letterSpacing: 6.5,
  },
  brandSub: {
    fontSize: 8.5,
    letterSpacing: 3,
    fontWeight: "500",
    marginTop: 2,
  },
  themeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingBottom: 36,
  },
  hero: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 8,
  },
  heroEyebrow: {
    fontSize: 10,
    letterSpacing: 3.4,
    fontWeight: "700",
  },
  heroTitle: {
    marginTop: 10,
    fontSize: 34,
    fontWeight: "300",
    letterSpacing: -0.4,
    lineHeight: 40,
  },
  heroLede: {
    marginTop: 12,
    fontSize: 13,
    lineHeight: 19.5,
    maxWidth: 320,
  },
  footer: {
    alignItems: "center",
    paddingTop: 32,
    paddingHorizontal: 22,
    gap: 8,
  },
  footerRule: {
    width: 48,
    height: 1,
    marginBottom: 10,
  },
  footerLine: {
    fontSize: 11,
    letterSpacing: 3.4,
    fontWeight: "600",
  },
  footerLineMuted: {
    fontSize: 10.5,
    letterSpacing: 0.8,
    textAlign: "center",
    lineHeight: 16,
  },
});

const categoryStyles = StyleSheet.create({
  section: {
    paddingTop: 28,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 22,
    marginBottom: 16,
  },
  head: {
    paddingHorizontal: 22,
    marginBottom: 16,
  },
  headCol: { gap: 4 },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 3,
    fontWeight: "700",
  },
  title: {
    fontSize: 26,
    fontWeight: "300",
    letterSpacing: -0.2,
    marginTop: 4,
  },
  blurb: {
    marginTop: 4,
    fontSize: 12.5,
    lineHeight: 18,
    maxWidth: 340,
  },
  row: {
    paddingLeft: 18,
    paddingRight: 4,
    gap: 14,
  },
  comingSoon: {
    paddingTop: 36,
    paddingHorizontal: 22,
    alignItems: "flex-start",
    gap: 6,
  },
  comingSoonEyebrow: {
    fontSize: 10,
    letterSpacing: 3,
    fontWeight: "700",
    marginTop: 10,
  },
  comingSoonTitle: {
    fontSize: 20,
    fontWeight: "300",
    letterSpacing: -0.2,
  },
  comingSoonBlurb: {
    fontSize: 12.5,
    lineHeight: 18,
  },
});
