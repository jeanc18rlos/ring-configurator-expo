import { Platform, type ViewStyle } from "react-native";

/**
 * Layout breakpoints for web.
 *
 * The design is a single mobile-shaped column: stage on top, controls
 * below. That reads correctly on a phone, and on a narrow browser window.
 *
 * On a wide desktop window neither obvious fix is good on its own.
 * Letting it stretch makes the stage enormous and pushes the price a full
 * screen-width away from the ring. Capping the width leaves a tall thin
 * portrait column stranded in the middle of a landscape screen. So above
 * the breakpoint the column becomes two: stage on one side, controls on
 * the other, which is the shape a configurator wants anyway.
 *
 * Native never needs any of this — the device width is already the
 * constraint.
 */
export const IS_WEB = Platform.OS === "web";

/** Above this width, switch to the two-column layout. */
export const WIDE_BREAKPOINT = 900;

/** Ceiling for the single-column layout on web. */
export const CONTENT_MAX_WIDTH = 760;

/** Ceiling for the two-column layout. Wide enough for a generous stage
 *  beside a full-width control panel, narrow enough that the two stay
 *  related to each other. */
export const WIDE_MAX_WIDTH = 1320;

/** Fixed width of the control column. The pickers are horizontal scrollers
 *  sized for a phone, so giving them unbounded width just spreads them. */
export const PANEL_WIDTH = 460;

export const webContentCap: ViewStyle | null = IS_WEB
  ? { maxWidth: CONTENT_MAX_WIDTH, width: "100%", alignSelf: "center" }
  : null;

export const webWideCap: ViewStyle | null = IS_WEB
  ? { maxWidth: WIDE_MAX_WIDTH, width: "100%", alignSelf: "center" }
  : null;

/** Whether to lay out in two columns at this window width. */
export function isWide(width: number): boolean {
  return IS_WEB && width >= WIDE_BREAKPOINT;
}
