import { useEffect } from "react";
import { useColorScheme } from "react-native";

import { kvGetSync, kvSetSync } from "@/lib/kv";
import { useRing } from "@/store/ring";

/**
 * Theme tokens for light + dark. Names mirror the original BRAND palette
 * so existing call sites map 1:1 — what changes is where the values come
 * from. Light palette intentionally matches the previous BRAND so the
 * default appearance is unchanged.
 */
export type ThemeMode = "light" | "dark" | "system";
export type ResolvedThemeMode = "light" | "dark";

export type ThemePalette = {
  // Backdrop layers
  bg: string;
  bgGradientTop: string;
  bgGradientBottom: string;
  // Surfaces
  surface: string;
  surfacePressed: string;
  thumbBg: string;
  // Lines + dividers
  line: string;
  lineStrong: string;
  // Inks
  ink: string;
  inkMuted: string;
  inkSoft: string;
  onInk: string;
  // Accent — warm bronze, kept consistent across both modes
  accent: string;
};

const LIGHT: ThemePalette = {
  bg: "#f6f3ef",
  bgGradientTop: "#fbf8f4",
  bgGradientBottom: "#ece6dd",
  surface: "#ffffff",
  surfacePressed: "#f1ede7",
  thumbBg: "#f0ebe3",
  line: "rgba(20,16,12,0.08)",
  lineStrong: "rgba(20,16,12,0.18)",
  ink: "#1a1612",
  inkMuted: "rgba(26,22,18,0.55)",
  inkSoft: "rgba(26,22,18,0.35)",
  onInk: "#fbf8f4",
  accent: "#5a4a3a",
};

const DARK: ThemePalette = {
  bg: "#14110d",
  bgGradientTop: "#1a1612",
  bgGradientBottom: "#0c0a08",
  surface: "#221d17",
  surfacePressed: "#2c261f",
  thumbBg: "#1c1814",
  line: "rgba(243,234,222,0.08)",
  lineStrong: "rgba(243,234,222,0.20)",
  ink: "#f3eade",
  inkMuted: "rgba(243,234,222,0.62)",
  inkSoft: "rgba(243,234,222,0.32)",
  onInk: "#14110d",
  accent: "#c9a978",
};

export const BRAND_META = {
  name: "LUMIÈRE",
  tagline: "MAISON D'ORFÈVRERIE",
} as const;

const STORAGE_FILENAME = "theme-mode.txt";

function readModeFromDisk(): ThemeMode | null {
  const v = kvGetSync(STORAGE_FILENAME);
  return v === "light" || v === "dark" || v === "system" ? v : null;
}

function writeModeToDisk(mode: ThemeMode): void {
  kvSetSync(STORAGE_FILENAME, mode);
}

export function paletteFor(mode: ResolvedThemeMode): ThemePalette {
  return mode === "dark" ? DARK : LIGHT;
}

/**
 * Active theme palette for the current render. Resolves the user's
 * preference (`light` / `dark` / `system`) against the OS appearance
 * via React Native's useColorScheme.
 */
export function useTheme(): ThemePalette {
  const mode = useRing((s) => s.themeMode);
  const system = useColorScheme();
  const resolved: ResolvedThemeMode =
    mode === "system" ? (system === "dark" ? "dark" : "light") : mode;
  return paletteFor(resolved);
}

export function useResolvedThemeMode(): ResolvedThemeMode {
  const mode = useRing((s) => s.themeMode);
  const system = useColorScheme();
  return mode === "system" ? (system === "dark" ? "dark" : "light") : mode;
}

/** Persist + hydrate theme preference. Mount once at app root. */
export function useThemePersistence(): void {
  const mode = useRing((s) => s.themeMode);
  const setMode = useRing((s) => s.setThemeMode);
  // Hydrate on mount.
  useEffect(() => {
    const stored = readModeFromDisk();
    if (stored) setMode(stored);
  }, [setMode]);
  // Persist on change (skip the boot-time "system" default to avoid writing
  // every cold start; only write user-changed values).
  useEffect(() => {
    writeModeToDisk(mode);
  }, [mode]);
}
