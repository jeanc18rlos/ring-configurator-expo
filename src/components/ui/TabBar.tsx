import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRing, type Tab } from "@/store/ring";
import { TEST_RINGS } from "@/lib/models";
import { useTheme } from "@/lib/theme";

const TABS_SINGLE: { id: Tab; label: string }[] = [
  { id: "stone", label: "STONE" },
  { id: "carat", label: "CARAT" },
  { id: "size", label: "SIZE" },
  { id: "headColor", label: "METAL" },
];
const TABS_BESPOKE: { id: Tab; label: string }[] = [
  { id: "head", label: "HEAD" },
  { id: "shank", label: "SHANK" },
  { id: "stone", label: "STONE" },
  { id: "carat", label: "CARAT" },
  { id: "size", label: "SIZE" },
  { id: "headColor", label: "METAL" },
];

export default function TabBar() {
  const activeTab = useRing((s) => s.activeTab);
  const setActiveTab = useRing((s) => s.setActiveTab);
  const reset = useRing((s) => s.reset);
  const testRingIndex = useRing((s) => s.testRingIndex);
  const t = useTheme();
  const TABS = useMemo(
    () => (TEST_RINGS[testRingIndex]?.kind === "bespoke" ? TABS_BESPOKE : TABS_SINGLE),
    [testRingIndex],
  );

  return (
    <View style={[styles.wrap, { backgroundColor: t.surface, borderColor: t.line }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={[styles.tab, active && { backgroundColor: t.ink }]}
            >
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? t.onInk : t.inkMuted },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable
        style={[styles.reset, { borderColor: t.lineStrong }]}
        onPress={reset}
        hitSlop={6}
      >
        <Text style={[styles.resetGlyph, { color: t.ink }]}>↻</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 6,
  },
  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingRight: 6,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 2.4,
    fontWeight: "700",
  },
  reset: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  resetGlyph: {
    fontSize: 16,
    lineHeight: 18,
  },
});
