import { Image, type ImageSourcePropType, type StyleProp, type ImageStyle } from "react-native";

import type { Carat, HeadStyle, Metal, Shank, Stone } from "@/store/ring";

/**
 * Static require map for the bg-removed product PNG icons in
 * `assets/icons/raw-no-bg`. Metro needs require() calls with literal
 * paths, so the map is exhaustive per category. Add a new entry here
 * when a new style ships.
 */
export const STONE_ICONS: Record<Stone, ImageSourcePropType> = {
  "diamond":         require("../../../../assets/icons/raw-no-bg/stone-diamond.png"),
  "moissanite":      require("../../../../assets/icons/raw-no-bg/stone-moissanite.png"),
  "cubic-zirconia":  require("../../../../assets/icons/raw-no-bg/stone-cubic-zirconia.png"),
  "emerald":         require("../../../../assets/icons/raw-no-bg/stone-emerald.png"),
  "ruby":            require("../../../../assets/icons/raw-no-bg/stone-ruby.png"),
  "sapphire":        require("../../../../assets/icons/raw-no-bg/stone-sapphire.png"),
};

export const METAL_ICONS: Record<Metal, ImageSourcePropType> = {
  "gold":            require("../../../../assets/icons/raw-no-bg/metal-gold.png"),
  "rose-gold":       require("../../../../assets/icons/raw-no-bg/metal-rose-gold.png"),
  "white-gold":      require("../../../../assets/icons/raw-no-bg/metal-white-gold.png"),
  "platinum":        require("../../../../assets/icons/raw-no-bg/metal-platinum.png"),
  "sterling-silver": require("../../../../assets/icons/raw-no-bg/metal-sterling-silver.png"),
  "stainless-steel": require("../../../../assets/icons/raw-no-bg/metal-stainless-steel.png"),
};

export const HEAD_ICONS: Record<HeadStyle, ImageSourcePropType> = {
  "tiffany-basket-round":   require("../../../../assets/icons/raw-no-bg/head-tiffany-round.png"),
  "tiffany-basket-oval":    require("../../../../assets/icons/raw-no-bg/head-tiffany-oval.png"),
  "cathedral-basket-round": require("../../../../assets/icons/raw-no-bg/head-cathedral-round.png"),
  "cathedral-basket-oval":  require("../../../../assets/icons/raw-no-bg/head-cathedral-oval.png"),
};

// The icon sheet shipped a "twisted" rather than a "cathedral" shank.
// Keep the cathedral GLB live for now and visually represent it with
// the twist icon — closest match in the no-bg set.
export const SHANK_ICONS: Record<Shank, ImageSourcePropType> = {
  "curve-plain":     require("../../../../assets/icons/raw-no-bg/shank-curve-plain.png"),
  "curve-pave":      require("../../../../assets/icons/raw-no-bg/shank-curve-pave.png"),
  "split-plain":     require("../../../../assets/icons/raw-no-bg/shank-split-plain.png"),
  "split-pave":      require("../../../../assets/icons/raw-no-bg/shank-split-pave.png"),
  "cathedral-plain": require("../../../../assets/icons/raw-no-bg/shank-twist.png"),
};

/** One stone image for every carat. The picker scales it rather than
 *  swapping assets, so the row reads as a single stone growing. */
export const CARAT_STONE: ImageSourcePropType = require("../../../../assets/icons/raw-no-bg/carat-stone.png");

type Props = {
  source: ImageSourcePropType;
  size: number;
  style?: StyleProp<ImageStyle>;
};

/** Square contain-fit image renderer for the product PNG icons. */
export function ProductIcon({ source, size, style }: Props) {
  return (
    <Image
      source={source}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
    />
  );
}
