import type { ImageSourcePropType } from "react-native";

/**
 * Bundled default preview image for each catalog ring. Used by
 * CatalogCard as a fallback when the in-memory `ringRenderCache` is
 * empty (first launch, post-cache-clear, etc.). The dynamic render —
 * captured at runtime via the camera button or auto-on-bake — still
 * takes precedence; this is the baseline that ships with the app so
 * the home cards are never empty.
 *
 * Indexed by `TEST_RINGS` position.
 */
export const DEFAULT_RING_PREVIEWS: Record<number, ImageSourcePropType> = {
  0: require("../../assets/images/ring-previews/ring-0.png"),
  1: require("../../assets/images/ring-previews/ring-1.png"),
};
