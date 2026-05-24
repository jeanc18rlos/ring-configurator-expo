import type { Cut, HeadStyle, Shank } from "@/store/ring";

/** A catalogue entry.
 *  - `single`  rings load one GLB as-is.
 *  - `bespoke` rings sit on a fixed base band (a stripped copy of the
 *    single-stone-ring with the centre stone removed). The head + shank
 *    pickers layer composable geometry on top of that constant base, so
 *    the rotation pivot can't drift across swaps. */
export type TestRing =
  | { id: string; label: string; kind: "single"; module: number }
  | { id: string; label: string; kind: "bespoke"; base: number };

export const TEST_RINGS: TestRing[] = [
  {
    id: "single",
    label: "Single Stone Ring",
    kind: "single",
    module: require("../../assets/models/test/single-stone-ring.glb"),
  },
  {
    id: "bespoke",
    label: "Bespoke Stone Ring",
    kind: "bespoke",
    base: require("../../assets/models/test/bespoke-stone-ring.glb"),
  },
];

// Bespoke head + shank GLB modules, keyed by HeadStyle / Shank enum
// values (which match the filenames on disk 1:1).
export const HEAD_MODULES: Record<HeadStyle, number> = {
  "tiffany-basket-round":   require("../../assets/models/bespoke/heads/tiffany-basket-round.glb"),
  "tiffany-basket-oval":    require("../../assets/models/bespoke/heads/tiffany-basket-oval.glb"),
  "cathedral-basket-round": require("../../assets/models/bespoke/heads/cathedral-basket-round.glb"),
  "cathedral-basket-oval":  require("../../assets/models/bespoke/heads/cathedral-basket-oval.glb"),
};

export const SHANK_MODULES: Record<Shank, number> = {
  "curve-plain":      require("../../assets/models/bespoke/shanks/curve-plain.glb"),
  "curve-pave":       require("../../assets/models/bespoke/shanks/curve-pave.glb"),
  "split-plain":      require("../../assets/models/bespoke/shanks/split-plain.glb"),
  "split-pave":       require("../../assets/models/bespoke/shanks/split-pave.glb"),
  "cathedral-plain":  require("../../assets/models/bespoke/shanks/cathedral-plain.glb"),
};

export function headModule(h: HeadStyle): number {
  return HEAD_MODULES[h];
}

export function shankModule(s: Shank): number {
  return SHANK_MODULES[s];
}

export function bespokeBaseModule(): number {
  const ring = TEST_RINGS.find((r) => r.kind === "bespoke");
  if (!ring || ring.kind !== "bespoke") throw new Error("No bespoke entry in TEST_RINGS");
  return ring.base;
}

/** Each head locks the centre stone shape — useful for the diamond
 *  shader's per-cut parameter set (CUT_DIAMOND_PARAMS). */
export function cutForHead(h: HeadStyle): Cut {
  return h.endsWith("oval") ? "oval" : "round";
}

export const HEAD_STYLE_LABEL: Record<HeadStyle, string> = {
  "tiffany-basket-round":   "Tiffany · Round",
  "tiffany-basket-oval":    "Tiffany · Oval",
  "cathedral-basket-round": "Cathedral · Round",
  "cathedral-basket-oval":  "Cathedral · Oval",
};

export const SHANK_LABEL: Record<Shank, string> = {
  "curve-plain":      "Curve · Plain",
  "curve-pave":       "Curve · Pavé",
  "split-plain":      "Split · Plain",
  "split-pave":       "Split · Pavé",
  "cathedral-plain":  "Cathedral · Plain",
};

export const CUT_LABEL: Record<Cut, string> = {
  round: "Round",
  oval:  "Oval",
};
