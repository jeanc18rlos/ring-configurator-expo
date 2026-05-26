import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Stop } from "react-native-svg";

import type { HeadStyle } from "@/store/ring";

/**
 * Top-down schematic of each setting style. The stone is rendered as a
 * pale-blue gem disc; surrounding chrome shows the basket / prong /
 * cathedral arches each profile uses. SVG-only so it scales crisply.
 */

const GEM_FILL = "url(#head-gem)";
const RING = "#1a1612";
const PRONG = "#d6c9b3";

function GemDefs() {
  return (
    <Defs>
      <RadialGradient id="head-gem" cx="50%" cy="42%" r="55%">
        <Stop offset="0" stopColor="#ffffff" stopOpacity="1" />
        <Stop offset="0.55" stopColor="#cfdcef" stopOpacity="1" />
        <Stop offset="1" stopColor="#7e95b8" stopOpacity="1" />
      </RadialGradient>
    </Defs>
  );
}

function Prongs({
  cx,
  cy,
  rx,
  ry,
  count,
  prongR = 3,
}: {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  count: number;
  prongR?: number;
}) {
  const prongs = [];
  // Start angle slightly offset so prongs read as N-E-S-W (4-prong) or
  // hex pattern (6-prong) rather than top-bottom alignment.
  const start = count === 4 ? Math.PI / 4 : Math.PI / 6;
  for (let i = 0; i < count; i++) {
    const t = start + (i / count) * Math.PI * 2;
    const x = cx + Math.cos(t) * rx;
    const y = cy + Math.sin(t) * ry;
    prongs.push(
      <Circle
        key={i}
        cx={x}
        cy={y}
        r={prongR}
        fill={PRONG}
        stroke={RING}
        strokeWidth={0.6}
      />,
    );
  }
  return <G>{prongs}</G>;
}

function TiffanyRound() {
  return (
    <>
      {/* basket ring under stone */}
      <Circle cx={32} cy={32} r={18} fill="none" stroke={RING} strokeWidth={0.8} opacity={0.4} />
      {/* gem */}
      <Circle cx={32} cy={32} r={14} fill={GEM_FILL} stroke={RING} strokeWidth={0.6} />
      {/* 4 prongs gripping the girdle */}
      <Prongs cx={32} cy={32} rx={14} ry={14} count={4} />
    </>
  );
}

function TiffanyOval() {
  return (
    <>
      <Ellipse cx={32} cy={32} rx={11} ry={20} fill="none" stroke={RING} strokeWidth={0.8} opacity={0.4} />
      <Ellipse cx={32} cy={32} rx={9} ry={17} fill={GEM_FILL} stroke={RING} strokeWidth={0.6} />
      <Prongs cx={32} cy={32} rx={9} ry={17} count={4} />
    </>
  );
}

function CathedralRound() {
  return (
    <>
      {/* cathedral arches — two crossed bands suggesting raised shoulders */}
      <Line x1={10} y1={32} x2={32} y2={32} stroke={PRONG} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
      <Line x1={54} y1={32} x2={32} y2={32} stroke={PRONG} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
      <Path
        d="M14 32 Q 32 18, 50 32"
        fill="none"
        stroke={RING}
        strokeWidth={0.7}
        opacity={0.45}
      />
      {/* basket underside */}
      <Circle cx={32} cy={32} r={18} fill="none" stroke={RING} strokeWidth={0.7} opacity={0.35} />
      {/* gem */}
      <Circle cx={32} cy={32} r={13} fill={GEM_FILL} stroke={RING} strokeWidth={0.6} />
      {/* 6 prongs */}
      <Prongs cx={32} cy={32} rx={13} ry={13} count={6} prongR={2.4} />
    </>
  );
}

function CathedralOval() {
  return (
    <>
      <Line x1={10} y1={32} x2={32} y2={32} stroke={PRONG} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
      <Line x1={54} y1={32} x2={32} y2={32} stroke={PRONG} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
      <Path
        d="M14 32 Q 32 16, 50 32"
        fill="none"
        stroke={RING}
        strokeWidth={0.7}
        opacity={0.45}
      />
      <Ellipse cx={32} cy={32} rx={11} ry={20} fill="none" stroke={RING} strokeWidth={0.7} opacity={0.35} />
      <Ellipse cx={32} cy={32} rx={8.5} ry={16} fill={GEM_FILL} stroke={RING} strokeWidth={0.6} />
      <Prongs cx={32} cy={32} rx={8.5} ry={16} count={6} prongR={2.2} />
    </>
  );
}

export default function HeadIcon({
  headStyle,
  size,
}: {
  headStyle: HeadStyle;
  size: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <GemDefs />
      {headStyle === "tiffany-basket-round" && <TiffanyRound />}
      {headStyle === "tiffany-basket-oval" && <TiffanyOval />}
      {headStyle === "cathedral-basket-round" && <CathedralRound />}
      {headStyle === "cathedral-basket-oval" && <CathedralOval />}
    </Svg>
  );
}
