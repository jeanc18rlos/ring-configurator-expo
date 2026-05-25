import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from "react-native-svg";

import type { Stone } from "@/store/ring";

/**
 * Round-brilliant gem viewed top-down. The disc is filled with a base
 * tint per stone, then 16 triangular facets are layered on top at
 * varying opacities to fake a faceted, glittering surface. The centre
 * holds an octagonal table.
 *
 * Geometry is normalized to a 64×64 viewBox; everything scales with the
 * `size` prop.
 */

// HSL-ish base colors per gem: [base, deep, highlight, accent].
// `base` paints the disc; `highlight` is the lightest facet; `deep`
// is the darkest; `accent` is a subtle warm bias for sparkle facets.
const PALETTE: Record<Stone, { base: string; deep: string; highlight: string; accent: string }> = {
  diamond: {
    base: "#cfdcef",
    deep: "#7e95b8",
    highlight: "#ffffff",
    accent: "#fff7e0",
  },
  moissanite: {
    base: "#d8e7d8",
    deep: "#7fa28b",
    highlight: "#ffffff",
    accent: "#e6ffe6",
  },
  "cubic-zirconia": {
    base: "#dde2ec",
    deep: "#8c93a4",
    highlight: "#ffffff",
    accent: "#f4f6ff",
  },
  emerald: {
    base: "#3ec88f",
    deep: "#0d6b48",
    highlight: "#c8f5dd",
    accent: "#a8efc4",
  },
  ruby: {
    base: "#e6334d",
    deep: "#7d091e",
    highlight: "#ffc7d0",
    accent: "#ffadbb",
  },
  sapphire: {
    base: "#3f5ce6",
    deep: "#0b1a70",
    highlight: "#c7d2ff",
    accent: "#9eb1ff",
  },
};

// Pre-baked triangle facet polygons over the unit disc (centre 32,32, r 28).
// Outer-girdle ring (16 wedges) + inner star (8 kites) + table (octagon).
// Each entry pairs a path with a tone key — picked from the palette.
type Tone = "base" | "deep" | "highlight" | "accent";
const FACETS: { d: string; tone: Tone; opacity: number }[] = [
  // -- outer wedge ring (16 around the girdle) --
  { d: "M32 4 L43 6.5 L32 32 Z", tone: "highlight", opacity: 0.55 },
  { d: "M43 6.5 L52.5 13 L32 32 Z", tone: "base", opacity: 0.85 },
  { d: "M52.5 13 L58 22 L32 32 Z", tone: "deep", opacity: 0.55 },
  { d: "M58 22 L60 32 L32 32 Z", tone: "base", opacity: 0.95 },
  { d: "M60 32 L58 42 L32 32 Z", tone: "highlight", opacity: 0.35 },
  { d: "M58 42 L52.5 51 L32 32 Z", tone: "deep", opacity: 0.6 },
  { d: "M52.5 51 L43 57.5 L32 32 Z", tone: "base", opacity: 0.75 },
  { d: "M43 57.5 L32 60 L32 32 Z", tone: "highlight", opacity: 0.45 },
  { d: "M32 60 L21 57.5 L32 32 Z", tone: "base", opacity: 0.9 },
  { d: "M21 57.5 L11.5 51 L32 32 Z", tone: "deep", opacity: 0.55 },
  { d: "M11.5 51 L6 42 L32 32 Z", tone: "highlight", opacity: 0.4 },
  { d: "M6 42 L4 32 L32 32 Z", tone: "base", opacity: 0.7 },
  { d: "M4 32 L6 22 L32 32 Z", tone: "deep", opacity: 0.5 },
  { d: "M6 22 L11.5 13 L32 32 Z", tone: "highlight", opacity: 0.5 },
  { d: "M11.5 13 L21 6.5 L32 32 Z", tone: "base", opacity: 0.85 },
  { d: "M21 6.5 L32 4 L32 32 Z", tone: "deep", opacity: 0.55 },

  // -- inner star kites (8 around the table) --
  { d: "M32 12 L40 22 L32 32 Z", tone: "highlight", opacity: 0.8 },
  { d: "M40 22 L52 32 L32 32 Z", tone: "base", opacity: 0.6 },
  { d: "M52 32 L40 42 L32 32 Z", tone: "accent", opacity: 0.75 },
  { d: "M40 42 L32 52 L32 32 Z", tone: "highlight", opacity: 0.55 },
  { d: "M32 52 L24 42 L32 32 Z", tone: "base", opacity: 0.7 },
  { d: "M24 42 L12 32 L32 32 Z", tone: "highlight", opacity: 0.5 },
  { d: "M12 32 L24 22 L32 32 Z", tone: "accent", opacity: 0.65 },
  { d: "M24 22 L32 12 L32 32 Z", tone: "base", opacity: 0.75 },
];

// Octagonal table — sits flat on the crown.
const TABLE_PATH = "M28 24 L36 24 L40 28 L40 36 L36 40 L28 40 L24 36 L24 28 Z";

export default function GemBadge({ stone, size }: { stone: Stone; size: number }) {
  const palette = PALETTE[stone];
  const bgId = `gem-bg-${stone}`;
  const tableId = `gem-table-${stone}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <RadialGradient id={bgId} cx="50%" cy="42%" r="55%">
          <Stop offset="0" stopColor={palette.highlight} stopOpacity="0.95" />
          <Stop offset="0.6" stopColor={palette.base} stopOpacity="1" />
          <Stop offset="1" stopColor={palette.deep} stopOpacity="1" />
        </RadialGradient>
        <RadialGradient id={tableId} cx="50%" cy="35%" r="55%">
          <Stop offset="0" stopColor={palette.highlight} stopOpacity="0.95" />
          <Stop offset="1" stopColor={palette.base} stopOpacity="0.5" />
        </RadialGradient>
      </Defs>

      <Circle cx={32} cy={32} r={28} fill={`url(#${bgId})`} />

      <G>
        {FACETS.map((f, i) => (
          <Path
            key={i}
            d={f.d}
            fill={palette[f.tone]}
            fillOpacity={f.opacity}
            stroke="rgba(255,255,255,0.18)"
            strokeWidth={0.3}
          />
        ))}
      </G>

      <Path
        d={TABLE_PATH}
        fill={`url(#${tableId})`}
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={0.5}
      />

      {/* Rim — thin contrast outline so the gem reads as a disc on any bg */}
      <Circle
        cx={32}
        cy={32}
        r={28}
        fill="none"
        stroke="rgba(0,0,0,0.12)"
        strokeWidth={0.6}
      />
    </Svg>
  );
}
