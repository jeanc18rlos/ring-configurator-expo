import { Alert, Pressable, Share, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useRing } from "@/store/ring";
import { useTheme } from "@/lib/theme";
import { saveRingPosePresets } from "@/lib/poseStore";
import { saveRingRender } from "@/lib/renderStore";
import { captureRingPng, captureRingPngFile } from "@/lib/ringCapture";
import { ringMotion } from "@/lib/ringMotion";

function ResetIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M4 4 V10 H10"
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M4.5 10 A8 8 0 1 0 7 5.5"
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function EditIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M4 17 L4 20 L7 20 L17.5 9.5 L14.5 6.5 Z"
        fill={color}
        stroke={color}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <Path
        d="M14 7 L17 10"
        stroke="#fff"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CloseIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M6 6 L18 18 M18 6 L6 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PinIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M12 2 L12 5 M9 5 L15 5 L15 11 L17 13 L7 13 L9 11 Z M12 13 L12 21"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CameraIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M5 8 L8 8 L9.5 6 L14.5 6 L16 8 L19 8 L19 18 L5 18 Z"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path
        d="M12 16 a3 3 0 1 1 0 -6 a3 3 0 1 1 0 6 Z"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
      />
    </Svg>
  );
}

export default function CanvasActions() {
  const reset = useRing((s) => s.reset);
  const editMode = useRing((s) => s.editMode);
  const setEditMode = useRing((s) => s.setEditMode);
  const devMode = useRing((s) => s.devMode);
  const t = useTheme();
  const btnBg = t.surface + "ee";

  const takeScreenshot = async () => {
    // Two captures from the same canvas frame: a data-URI for the home
    // card cache + disk render, and a tmpfile URI for the share sheet.
    // tmpfile path skips the base64 encode/decode round-trip that was
    // failing on some devices.
    const [dataUri, fileUri] = await Promise.all([
      captureRingPng(),
      captureRingPngFile(),
    ]);
    if (!dataUri && !fileUri) {
      Alert.alert(
        "Capture failed",
        "The canvas did not produce a frame. Try again after the ring finishes loading.",
      );
      return;
    }
    if (dataUri) {
      const s = useRing.getState();
      s.setRingRender(s.testRingIndex, dataUri);
      void saveRingRender(s.testRingIndex, dataUri);
    }
    if (!fileUri) {
      Alert.alert("Saved to home card", "Open the share sheet failed — try once more.");
      return;
    }
    try {
      await Share.share({ url: fileUri, message: "LUMIÈRE render" });
    } catch (err) {
      Alert.alert("Saved", `Stored locally. Share dialog: ${String(err)}`);
    }
  };

  const bakePose = () => {
    const s = useRing.getState();
    const next = {
      ...s.ringPosePresets,
      [s.testRingIndex]: {
        rotation: ringMotion.rotation,
        rotationX: ringMotion.rotationX,
        zoom: s.zoom,
      },
    };
    s.setRingPosePreset(s.testRingIndex, next[s.testRingIndex]);
    void saveRingPosePresets(next);
    Alert.alert(
      "Pose baked",
      `Saved as default start view for ring #${s.testRingIndex + 1}.`,
    );
  };

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <Pressable
        style={[styles.btn, { backgroundColor: btnBg, borderColor: t.line }]}
        onPress={reset}
        accessibilityLabel="Reset configuration"
        hitSlop={6}
      >
        <ResetIcon color={t.ink} />
      </Pressable>
      <Pressable
        style={[
          styles.btn,
          { backgroundColor: editMode ? t.ink : btnBg, borderColor: editMode ? t.ink : t.line },
        ]}
        onPress={() => setEditMode(!editMode)}
        accessibilityLabel={editMode ? "Back to description" : "Edit configuration"}
        hitSlop={6}
      >
        {editMode ? <CloseIcon color={t.onInk} /> : <EditIcon color={t.ink} />}
      </Pressable>
      <Pressable
        style={[styles.btn, { backgroundColor: btnBg, borderColor: t.line }]}
        onPress={takeScreenshot}
        accessibilityLabel="Capture screenshot and share"
        hitSlop={6}
      >
        <CameraIcon color={t.ink} />
      </Pressable>
      {devMode ? (
        <Pressable
          style={[styles.btn, { backgroundColor: btnBg, borderColor: t.line }]}
          onPress={bakePose}
          accessibilityLabel="Bake current pose as the ring's default (dev mode)"
          hitSlop={6}
        >
          <PinIcon color={t.ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 14,
    right: 14,
    gap: 8,
  },
  btn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
});
