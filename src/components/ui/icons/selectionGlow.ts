import { Platform } from "react-native";

import type { ResolvedThemeMode } from "@/lib/theme";

/** Blur radius the halo uses at a given icon size. */
function glowBlur(size: number) {
  return Math.round(size * 0.09);
}

/**
 * Room the halo needs around an icon.
 *
 * A drop-shadow paints roughly 1.5x its blur radius beyond the content, so
 * a row has to reserve that much or the ScrollView clips the halo square at
 * the first and last chip. Derived rather than hardcoded so it stays correct
 * when icon sizes change.
 */
export function glowPadding(size: number) {
  return Math.ceil(glowBlur(size) * 1.5);
}

/**
 * Selection halo for the product icon pickers.
 *
 * A border or shadow draws the bounding box, which is why these pickers
 * used to need a circular outline. A drop-shadow *filter* is generated
 * from the image's own alpha instead, so the halo traces the stone and its
 * prongs — the cutout does the styling work, and the icon can be any shape.
 *
 * Two things this gets wrong if you are not careful:
 *
 *  - It must be applied to a wrapper, never to the Image. RN renders an
 *    Image as nested elements on web and both would inherit the style, so
 *    the outer one drop-shadows the inner one's glow. Shadowing a shadow
 *    fills out into exactly the square the filter was meant to avoid.
 *
 *  - The radius has to stay inside the chip. These rows are horizontal
 *    ScrollViews with their own clip, and a glow wide enough to reach the
 *    chip edge is cut off square, reading as a grey rectangle behind the
 *    icon rather than a halo around it.
 */
export function selectionGlow(
  active: boolean,
  size: number,
  mode: ResolvedThemeMode,
) {
  if (!active) return null;

  const blur = glowBlur(size);
  // White reads as a glow against the dark stage but disappears into the
  // light theme's cream, which would leave selection carried by the label
  // alone. Light gets the same alpha-traced halo in ink.
  const colour = mode === "dark" ? "rgba(255,255,255,0.9)" : "rgba(28,24,20,0.45)";

  if (Platform.OS === "web") {
    return { filter: `drop-shadow(0 0 ${blur}px ${colour})` } as const;
  }
  if (Platform.OS === "android") {
    return {
      filter: [
        {
          dropShadow: {
            offsetX: 0,
            offsetY: 0,
            standardDeviation: blur / 2,
            color: colour,
          },
        },
      ],
    } as const;
  }
  // iOS derives the layer shadow from the content's alpha already, so the
  // standard shadow props trace the icon without needing a filter.
  return {
    shadowColor: colour,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: blur,
  } as const;
}
