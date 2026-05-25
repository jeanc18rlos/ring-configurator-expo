import Svg, {
  Path,
  Polygon,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";

import type { Cut } from "@/store/ring";

type Props = {
  cut: Cut;
  size?: number;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  /** When true, render with a subtle top-light gradient inside. */
  shaded?: boolean;
  highlight?: string;
};

const VIEWBOX = "0 0 64 64";

// Top-down silhouette outlines (looking down the table) for the two cuts.
const PATHS: Record<Cut, { kind: "polygon" | "path"; data: string }> = {
  round: {
    kind: "path",
    data: "M32 4 A28 28 0 1 1 32 60 A28 28 0 1 1 32 4 Z",
  },
  oval: {
    kind: "path",
    data: "M32 6 C50 6 58 16 58 32 C58 48 50 58 32 58 C14 58 6 48 6 32 C6 16 14 6 32 6 Z",
  },
};

const FACETS: Record<Cut, string[]> = {
  round: [
    "M32 4 L32 60",
    "M4 32 L60 32",
    "M12 12 L52 52",
    "M52 12 L12 52",
    "M32 16 L18 32 L32 48 L46 32 Z",
  ],
  oval: [
    "M32 6 L32 58",
    "M6 32 L58 32",
    "M14 14 L50 50",
    "M50 14 L14 50",
  ],
};

export default function CutGlyph({
  cut,
  size = 30,
  stroke = "#111111",
  strokeWidth = 1.4,
  fill = "transparent",
  shaded = false,
  highlight = "rgba(255,255,255,0.55)",
}: Props) {
  const outline = PATHS[cut];
  const facetLines = FACETS[cut];
  const gradId = `cut-grad-${cut}`;
  return (
    <Svg width={size} height={size} viewBox={VIEWBOX}>
      {shaded && (
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={highlight} stopOpacity="1" />
            <Stop offset="1" stopColor={highlight} stopOpacity="0" />
          </LinearGradient>
        </Defs>
      )}
      {outline.kind === "path" ? (
        <Path d={outline.data} fill={shaded ? `url(#${gradId})` : fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      ) : (
        <Polygon
          points={outline.data}
          fill={shaded ? `url(#${gradId})` : fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      )}
      {facetLines.map((d, i) => (
        <Path
          key={i}
          d={d}
          fill="none"
          stroke={stroke}
          strokeOpacity={0.45}
          strokeWidth={strokeWidth * 0.65}
        />
      ))}
    </Svg>
  );
}
