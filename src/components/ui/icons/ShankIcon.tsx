import Svg, { Circle, G, Path } from "react-native-svg";

import type { Shank } from "@/store/ring";

/**
 * Side-view schematic of a ring shank. The band is the silhouette; pavé
 * variants overlay a row of tiny stones along the top edge; split shanks
 * branch into a V at the head; cathedral lifts the shoulders.
 *
 * Drawn into a 64×64 viewBox with the shank centred horizontally.
 */

const METAL = "#dccfb8";
const METAL_STROKE = "#1a1612";

function PaveDots({ d }: { d: string }) {
  const dots = d.split(" ").map((pair, i) => {
    const [x, y] = pair.split(",").map(Number);
    return (
      <Circle
        key={i}
        cx={x}
        cy={y}
        r={1.6}
        fill="#eef1f6"
        stroke={METAL_STROKE}
        strokeWidth={0.35}
      />
    );
  });
  return <G>{dots}</G>;
}

function CurvePlain() {
  return (
    <Path
      d="M8 36 C 8 18, 56 18, 56 36"
      fill="none"
      stroke={METAL}
      strokeWidth={6}
      strokeLinecap="round"
    />
  );
}

function CurvePave() {
  return (
    <>
      <CurvePlain />
      <PaveDots d="14,29 20,25.5 26,23.5 32,23 38,23.5 44,25.5 50,29" />
    </>
  );
}

function SplitPlain() {
  return (
    <G>
      <Path
        d="M8 36 C 14 24, 24 22, 32 30"
        fill="none"
        stroke={METAL}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path
        d="M56 36 C 50 24, 40 22, 32 30"
        fill="none"
        stroke={METAL}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </G>
  );
}

function SplitPave() {
  return (
    <>
      <SplitPlain />
      <PaveDots d="14,30 20,25.5 26,23.5 38,23.5 44,25.5 50,30" />
    </>
  );
}

function CathedralPlain() {
  return (
    <G>
      <Path
        d="M8 36 C 8 24, 18 14, 32 14 C 46 14, 56 24, 56 36"
        fill="none"
        stroke={METAL}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Path
        d="M22 18 L26 14 M42 14 L46 18"
        stroke={METAL_STROKE}
        strokeWidth={0.8}
        strokeLinecap="round"
      />
    </G>
  );
}

export default function ShankIcon({
  shank,
  size,
}: {
  shank: Shank;
  size: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {shank === "curve-plain" && <CurvePlain />}
      {shank === "curve-pave" && <CurvePave />}
      {shank === "split-plain" && <SplitPlain />}
      {shank === "split-pave" && <SplitPave />}
      {shank === "cathedral-plain" && <CathedralPlain />}
    </Svg>
  );
}
