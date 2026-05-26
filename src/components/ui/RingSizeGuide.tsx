import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { BlurView } from "expo-blur";

import {
  useRing,
  RING_SIZE_OPTIONS,
  RING_SIZE_GUIDE,
  type RingSize,
} from "@/store/ring";
import { BRAND } from "@/lib/brand";

// Match the CartDrawer easing so all sheets feel coherent.
const EASE_OUT_LUX = Easing.bezier(0.32, 0.72, 0.0, 1.0);
const EASE_IN_LUX = Easing.bezier(0.6, 0.0, 0.68, 0.06);

/**
 * Bottom-sheet help modal for the Ring Size tab. Shows the standard US
 * sizing table — inner diameter and circumference for the 4 sizes we
 * expose — with the user's current selection highlighted so they can
 * jump straight to the row matching their finger measurement.
 */
export default function RingSizeGuide() {
  const open = useRing((s) => s.ringSizeGuideOpen);
  const setOpen = useRing((s) => s.setRingSizeGuideOpen);
  const current = useRing((s) => s.ringSize);

  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(open ? 1 : 0, {
      duration: open ? 320 : 240,
      easing: open ? EASE_OUT_LUX : EASE_IN_LUX,
    });
  }, [open, progress]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 520 }],
  }));

  if (!open && progress.value < 0.02) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? "auto" : "none"}>
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
        <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.backdropTint} />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
        />
      </Animated.View>

      <Animated.View style={[styles.sheet, panelStyle]}>
        <View style={styles.grabber} />
        <View style={styles.header}>
          <Text style={styles.eyebrow}>SIZING GUIDE</Text>
          <Text style={styles.title}>Find your size</Text>
          <Text style={styles.subtitle}>
            US sizes with their standard inner-band measurements.
          </Text>
        </View>

        <View style={styles.tableHeadRow}>
          <Text style={[styles.col, styles.colSize, styles.headCell]}>US</Text>
          <Text style={[styles.col, styles.colDiam, styles.headCell]}>
            Inner Ø
          </Text>
          <Text style={[styles.col, styles.colCirc, styles.headCell]}>
            Circumference
          </Text>
        </View>

        {RING_SIZE_OPTIONS.map((s) => (
          <SizeRow key={s} size={s} current={current} />
        ))}

        <Pressable style={styles.dismiss} onPress={() => setOpen(false)}>
          <Text style={styles.dismissText}>DONE</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function SizeRow({ size, current }: { size: RingSize; current: RingSize }) {
  const { diameterMm, circumferenceMm } = RING_SIZE_GUIDE[size];
  const active = size === current;
  return (
    <View style={[styles.row, active && styles.rowActive]}>
      <Text style={[styles.col, styles.colSize, active && styles.cellActive]}>
        {size}
      </Text>
      <Text style={[styles.col, styles.colDiam, active && styles.cellActive]}>
        {diameterMm.toFixed(1)} mm
      </Text>
      <Text style={[styles.col, styles.colCirc, active && styles.cellActive]}>
        {circumferenceMm.toFixed(1)} mm
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdropTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(20,16,12,0.32)",
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: BRAND.bg,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 8,
    paddingBottom: 28,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: -8 },
    shadowRadius: 16,
    elevation: 12,
  },
  grabber: {
    alignSelf: "center",
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: BRAND.lineStrong,
    opacity: 0.5,
    marginTop: 6,
    marginBottom: 10,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 12,
    gap: 4,
  },
  eyebrow: {
    color: BRAND.inkMuted,
    fontSize: 10,
    letterSpacing: 3,
    fontWeight: "700",
  },
  title: {
    color: BRAND.ink,
    fontSize: 22,
    fontWeight: "400",
    letterSpacing: -0.2,
  },
  subtitle: {
    color: BRAND.inkMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  tableHeadRow: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.line,
  },
  row: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.line,
  },
  rowActive: {
    backgroundColor: BRAND.surface,
  },
  col: {
    fontSize: 13,
    color: BRAND.ink,
    fontVariant: ["tabular-nums"],
  },
  colSize: { flex: 0.6, fontWeight: "600" },
  colDiam: { flex: 1 },
  colCirc: { flex: 1.2 },
  headCell: {
    color: BRAND.inkMuted,
    fontSize: 10,
    letterSpacing: 2.2,
    fontWeight: "700",
  },
  cellActive: { color: BRAND.ink, fontWeight: "700" },
  dismiss: {
    alignSelf: "center",
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 36,
    borderRadius: 999,
    backgroundColor: BRAND.ink,
  },
  dismissText: {
    color: BRAND.onInk,
    fontSize: 11,
    letterSpacing: 2.8,
    fontWeight: "700",
  },
});
