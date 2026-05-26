import { useCallback, useEffect, useRef } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as SplashScreen from "expo-splash-screen";

import { useRing } from "@/store/ring";
import { useTheme, BRAND_META } from "@/lib/theme";

/**
 * In-app splash. Sits on top of everything until `appReady` flips true
 * (boot-time asset hydration done), then fades out gracefully so the
 * picker doesn't pop in cold. Logo + tagline + soft spinner — same
 * typography rhythm as the home hero.
 */
export default function Splash() {
  const ready = useRing((s) => s.appReady);
  const t = useTheme();

  // Wordmark + tagline render fully opaque from t=0 so the user sees
  // the brand the instant the JS bundle takes over from the native
  // splash. Only the wrapper's opacity animates — it fades to 0 the
  // moment `ready` flips true.
  const op = useSharedValue(1);
  useEffect(() => {
    if (ready) {
      op.value = withTiming(0, { duration: 420, easing: Easing.in(Easing.cubic) });
    }
  }, [ready, op]);

  const wrapStyle = useAnimatedStyle(() => ({ opacity: op.value }));

  // Hand-off from the OS native splash to this JS splash. We call
  // SplashScreen.hideAsync() the moment this overlay's root view lays
  // out — guaranteed the JS wordmark is on screen, so the native
  // splash can fade behind it without any blank-window gap. Fires
  // exactly once.
  const handedOff = useRef(false);
  const onLayout = useCallback(() => {
    if (handedOff.current) return;
    handedOff.current = true;
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  if (ready && op.value < 0.02) return null;

  return (
    <Animated.View
      onLayout={onLayout}
      style={[StyleSheet.absoluteFill, styles.wrap, wrapStyle]}
      pointerEvents={ready ? "none" : "auto"}
    >
      <LinearGradient
        colors={[t.bgGradientTop, t.bgGradientBottom]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.center}>
        <Text style={[styles.mark, { color: t.ink }]}>
          {BRAND_META.name}
        </Text>
        <Text style={[styles.tagline, { color: t.inkMuted }]}>
          {BRAND_META.tagline}
        </Text>
      </View>
      <View style={styles.spinnerWrap}>
        <ActivityIndicator size="small" color={t.ink} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
    gap: 14,
  },
  mark: {
    fontSize: 28,
    fontWeight: "300",
    letterSpacing: 11,
    // Optical adjustment so the tracked-out wordmark looks centred
    // (positive letter-spacing visually shifts the block right of centre).
    paddingLeft: 11,
  },
  tagline: {
    fontSize: 9.5,
    letterSpacing: 4.2,
    fontWeight: "600",
  },
  spinnerWrap: {
    position: "absolute",
    bottom: 72,
    alignSelf: "center",
  },
});
