import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { useRing, type Tab } from "@/store/ring";
import { useTheme } from "@/lib/theme";
import CaratPicker from "./CaratPicker";
import CutPicker from "./CutPicker";
import StonePicker from "./StonePicker";
import HeadPicker from "./HeadPicker";
import ShankPicker from "./ShankPicker";
import MetalPicker from "./MetalPicker";
import RingSizePicker from "./RingSizePicker";
import TabBar from "./TabBar";

const TAB_TITLES: Record<Tab, string> = {
  shape: "Diamond Shape",
  stone: "Stone Material",
  carat: "Carat Size",
  size: "Ring Size",
  head: "Head Style",
  headColor: "Metal",
  shank: "Shank Style",
  shankColor: "Shank Metal",
};

function TabContent() {
  const tab = useRing((s) => s.activeTab);
  switch (tab) {
    case "shape":
      return <CutPicker />;
    case "stone":
      return <StonePicker />;
    case "carat":
      return <CaratPicker />;
    case "size":
      return <RingSizePicker />;
    case "head":
      return <HeadPicker />;
    case "headColor":
      return <MetalPicker target="head" />;
    case "shank":
      return <ShankPicker />;
    case "shankColor":
      return <MetalPicker target="shank" />;
  }
}

function QuestionMarkIcon({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10} fill="none" stroke={color} strokeWidth={1.4} />
      <Path
        d="M8.6 9 C 8.6 6.8 10 5.4 12 5.4 C 14 5.4 15.4 6.8 15.4 8.6 C 15.4 10.6 13.6 11.2 12.4 12 C 12 12.3 12 13.2 12 13.8"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={17.2} r={1.05} fill={color} />
    </Svg>
  );
}

/**
 * Inline editor panel. Takes the place of ProductInfo when editMode is
 * on — same vertical slot, no modal/scrim. The toggle lives on the
 * canvas Edit button.
 */
export default function EditPanel() {
  const tab = useRing((s) => s.activeTab);
  const setRingSizeGuideOpen = useRing((s) => s.setRingSizeGuideOpen);
  const t = useTheme();

  return (
    <View style={styles.wrap}>
      <View style={[styles.rule, { backgroundColor: t.lineStrong }]} />
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: t.inkMuted }]}>{TAB_TITLES[tab].toUpperCase()}</Text>
        {tab === "size" ? (
          <Pressable
            onPress={() => setRingSizeGuideOpen(true)}
            style={styles.helpBtn}
            hitSlop={8}
            accessibilityLabel="Open ring sizing guide"
          >
            <QuestionMarkIcon color={t.inkMuted} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.body}>
        <TabContent />
      </View>
      <TabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 10,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 10,
    letterSpacing: 3,
    fontWeight: "700",
  },
  helpBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
  },
});
