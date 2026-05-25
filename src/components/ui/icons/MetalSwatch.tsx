import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import type { Metal } from "@/store/ring";

/**
 * Polished metal disc rendered with two stacked radial gradients:
 *   1. Outer body: dark rim → mid tone → bright core
 *   2. Specular: small high-offset hotspot that fakes the studio key
 *      light reflection seen on polished spheres.
 */

// Five-stop palette per metal: outer rim → mid body → bright core → specular
const PALETTE: Record<Metal, { rim: string; mid: string; core: string; spec: string }> = {
  gold: {
    rim: "#5a3d12",
    mid: "#c08a2e",
    core: "#ffe69a",
    spec: "#fffbe6",
  },
  "white-gold": {
    rim: "#5e5b54",
    mid: "#a8a59c",
    core: "#f4f1e9",
    spec: "#ffffff",
  },
  "rose-gold": {
    rim: "#6b3a30",
    mid: "#c87968",
    core: "#fad0c2",
    spec: "#ffece5",
  },
  platinum: {
    rim: "#3f4145",
    mid: "#8e9094",
    core: "#e8eaec",
    spec: "#ffffff",
  },
  "sterling-silver": {
    rim: "#4a4d52",
    mid: "#9ea1a6",
    core: "#eef0f2",
    spec: "#ffffff",
  },
  "stainless-steel": {
    rim: "#2e3236",
    mid: "#6c7075",
    core: "#c4c8cc",
    spec: "#f6f8fa",
  },
};

export default function MetalSwatch({ metal, size }: { metal: Metal; size: number }) {
  const p = PALETTE[metal];
  const bodyId = `metal-body-${metal}`;
  const specId = `metal-spec-${metal}`;
  const r = size / 2 - 1;
  return (
    <Svg width={size} height={size}>
      <Defs>
        {/* Body: rim → mid → bright core, offset slightly toward top-left */}
        <RadialGradient id={bodyId} cx="42%" cy="40%" r="62%">
          <Stop offset="0" stopColor={p.core} stopOpacity="1" />
          <Stop offset="0.45" stopColor={p.mid} stopOpacity="1" />
          <Stop offset="1" stopColor={p.rim} stopOpacity="1" />
        </RadialGradient>
        {/* Specular: tight hotspot at the upper-left */}
        <RadialGradient id={specId} cx="36%" cy="30%" r="22%">
          <Stop offset="0" stopColor={p.spec} stopOpacity="0.9" />
          <Stop offset="0.7" stopColor={p.spec} stopOpacity="0.25" />
          <Stop offset="1" stopColor={p.spec} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={r} fill={`url(#${bodyId})`} />
      <Circle cx={size / 2} cy={size / 2} r={r} fill={`url(#${specId})`} />
      {/* Subtle outer ring so swatch holds shape on light backgrounds */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgba(0,0,0,0.18)"
        strokeWidth={0.6}
      />
    </Svg>
  );
}
