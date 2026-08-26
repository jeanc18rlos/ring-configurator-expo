import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { ringMotion, invalidate } from "@/lib/ringMotion";
import { useRing } from "@/store/ring";
import { EMBED_RING_INDEX } from "@/lib/embed";

/**
 * Pose capture for the embed (`?embed=1&tune=1`).
 *
 * Drag the ring to the angle you want, nudge the zoom, then copy — it puts
 * the matching embed URL on the clipboard, and prints the same numbers to
 * the console so they can be pasted into `EMBED_POSE` as new defaults.
 *
 * Polls `ringMotion` rather than subscribing to it: motion deliberately
 * lives outside the store so per-frame damping fires no subscribers, which
 * means there is nothing to subscribe to. 8fps is plenty for a readout.
 */
export default function PoseTuner() {
  const zoom = useRing((s) => s.zoom);
  const setZoom = useRing((s) => s.setZoom);
  const [pose, setPose] = useState({ rotation: 0, rotationX: 0 });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = setInterval(
      () =>
        setPose({
          rotation: ringMotion.rotation,
          rotationX: ringMotion.rotationX,
        }),
      125,
    );
    return () => clearInterval(id);
  }, []);

  const round = (n: number) => Math.round(n * 1000) / 1000;
  const values = {
    rotation: round(pose.rotation),
    rotationX: round(pose.rotationX),
    zoom: round(zoom),
  };

  const query =
    `?embed=1&rot=${values.rotation}` +
    `&pitch=${values.rotationX}&zoom=${values.zoom}`;

  const onCopy = () => {
    const url =
      Platform.OS === "web" && typeof window !== "undefined"
        ? window.location.origin + window.location.pathname + query
        : query;

    console.log(
      `[pose] EMBED_POSE = { rotation: ${values.rotation}, ` +
        `rotationX: ${values.rotationX}, zoom: ${values.zoom} }\n${url}`,
    );

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const nudgeZoom = (delta: number) => {
    setZoom(Math.max(0.4, Math.min(3, Math.round((zoom + delta) * 100) / 100)));
    invalidate();
  };

  const reset = () => {
    ringMotion.rotation = 0;
    ringMotion.rotationX = 0;
    ringMotion.rotationVel = 0;
    ringMotion.rotationXVel = 0;
    setZoom(1);
    // The saved preset is re-applied whenever the ring remounts, so clear
    // it too — otherwise "reset" only holds until the next reload.
    useRing.setState({ ringPosePresets: { [EMBED_RING_INDEX]: {
      rotation: 0, rotationX: 0, zoom: 1,
    } } });
    invalidate();
  };

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.panel}>
        <Text style={styles.row}>rot {values.rotation}</Text>
        <Text style={styles.row}>pitch {values.rotationX}</Text>
        <Text style={styles.row}>zoom {values.zoom}</Text>

        <View style={styles.buttons}>
          <Pressable style={styles.btn} onPress={() => nudgeZoom(-0.05)}>
            <Text style={styles.btnText}>−</Text>
          </Pressable>
          <Pressable style={styles.btn} onPress={() => nudgeZoom(0.05)}>
            <Text style={styles.btnText}>+</Text>
          </Pressable>
          <Pressable style={styles.btn} onPress={reset}>
            <Text style={styles.btnText}>reset</Text>
          </Pressable>
        </View>

        <Pressable style={styles.copy} onPress={onCopy}>
          <Text style={styles.copyText}>
            {copied ? "copied" : "copy pose url"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 12, top: 12 },
  panel: {
    backgroundColor: "rgba(0,0,0,0.62)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  row: {
    color: "#f4efe6",
    fontSize: 11,
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.6,
  },
  buttons: { flexDirection: "row", gap: 6, marginTop: 8 },
  btn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  btnText: { color: "#f4efe6", fontSize: 11, letterSpacing: 0.4 },
  copy: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#d9b56a",
  },
  copyText: {
    color: "#1a1712",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
});
