/**
 * Brand tokens. Centralizing here so a dark-mode pass later only swaps
 * the values, not every StyleSheet. Naming follows "intent over hue":
 * `ink` = primary text, `inkMuted` = secondary, `surface` = card bg, etc.
 */

export const BRAND = {
  name: "LUMIÈRE",
  tagline: "MAISON D'ORFÈVRERIE",

  // Backdrop layers
  bg: "#f6f3ef",
  bgGradientTop: "#fbf8f4",
  bgGradientBottom: "#ece6dd",

  // Surfaces
  surface: "#ffffff",
  surfacePressed: "#f1ede7",
  thumbBg: "#f0ebe3",

  // Lines + dividers
  line: "rgba(20,16,12,0.08)",
  lineStrong: "rgba(20,16,12,0.18)",

  // Inks
  ink: "#1a1612",
  inkMuted: "rgba(26,22,18,0.55)",
  inkSoft: "rgba(26,22,18,0.35)",
  onInk: "#fbf8f4",

  // Accent — warm bronze, never flat black
  accent: "#5a4a3a",
} as const;

export const FONT = {
  serifDisplay: undefined as string | undefined, // fallback to system
} as const;
