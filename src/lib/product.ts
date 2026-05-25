import type { Carat, Cut, HeadStyle, Metal, Shank, Stone } from "@/store/ring";
import { CUT_LABEL, HEAD_STYLE_LABEL, SHANK_LABEL } from "@/lib/models";
import { METAL_LABEL, STONE_LABEL } from "@/lib/materials";

const METAL_PRICE: Record<Metal, number> = {
  "stainless-steel": 180,
  "sterling-silver": 280,
  "rose-gold": 920,
  gold: 1080,
  "white-gold": 1140,
  platinum: 1450,
};

const STONE_PRICE: Record<Stone, number> = {
  "cubic-zirconia": 120,
  moissanite: 640,
  emerald: 1650,
  ruby: 1850,
  sapphire: 1950,
  diamond: 3200,
};

const CUT_MULTIPLIER: Record<Cut, number> = {
  round: 1.0,
  oval: 1.05,
};

const HEAD_PRICE: Record<HeadStyle, number> = {
  "tiffany-basket-round":   320,
  "tiffany-basket-oval":    360,
  "cathedral-basket-round": 480,
  "cathedral-basket-oval":  520,
};

const SHANK_PRICE: Record<Shank, number> = {
  "curve-plain":     180,
  "curve-pave":      560,
  "split-plain":     240,
  "split-pave":      640,
  "cathedral-plain": 320,
};

/**
 * Per-carat price is not linear.
 *
 * Rough gems large enough to cut a big stone are disproportionately rare,
 * so the trade prices roughly with the square of the weight — a 2ct is
 * nearer four times a 1ct than twice it. STONE_PRICE above is the 1.0ct
 * baseline, and this scales from there.
 */
function caratMultiplier(carat: Carat): number {
  return carat * carat;
}

type Config = {
  carat: Carat;
  cut: Cut;
  stone: Stone;
  headStyle: HeadStyle;
  shank: Shank;
  headMetal: Metal;
  shankMetal: Metal;
};

export function computePrice(c: Config): number {
  const stoneCost =
    STONE_PRICE[c.stone] * CUT_MULTIPLIER[c.cut] * caratMultiplier(c.carat);
  const metalCost =
    METAL_PRICE[c.headMetal] * 0.45 + METAL_PRICE[c.shankMetal] * 0.55;
  const fab = HEAD_PRICE[c.headStyle] + SHANK_PRICE[c.shank];
  const total = Math.round((stoneCost + metalCost + fab) / 5) * 5;
  return total;
}

/** Itemised price breakdown — one row per spec contribution. Used by the
 *  cart's expandable "order details" panel and by the checkout summary.
 *  Sum of `amount` ≈ `computePrice` modulo the round-to-5 in computePrice. */
export type PriceLine = { label: string; sub: string; amount: number };
export function priceBreakdown(c: Config): PriceLine[] {
  return [
    {
      label: `${STONE_LABEL[c.stone]} centre`,
      sub:
        `${c.carat.toFixed(2)} ct · ${CUT_LABEL[c.cut]} cut · ` +
        `${(CUT_MULTIPLIER[c.cut] * caratMultiplier(c.carat)).toFixed(2)}× rarity`,
      amount: Math.round(
        STONE_PRICE[c.stone] * CUT_MULTIPLIER[c.cut] * caratMultiplier(c.carat),
      ),
    },
    {
      label: `${METAL_LABEL[c.headMetal]} setting`,
      sub: "Head metalwork · 45% mass",
      amount: Math.round(METAL_PRICE[c.headMetal] * 0.45),
    },
    {
      label: `${METAL_LABEL[c.shankMetal]} shank`,
      sub: "Band metalwork · 55% mass",
      amount: Math.round(METAL_PRICE[c.shankMetal] * 0.55),
    },
    {
      label: `${HEAD_STYLE_LABEL[c.headStyle]} head`,
      sub: "Fabrication",
      amount: HEAD_PRICE[c.headStyle],
    },
    {
      label: `${SHANK_LABEL[c.shank]} shank profile`,
      sub: "Fabrication",
      amount: SHANK_PRICE[c.shank],
    },
  ];
}

export function formatPrice(n: number): string {
  return `$${n.toLocaleString("en-US")}`;
}

export function productTitle(c: Config): string {
  return `${CUT_LABEL[c.cut]} ${STONE_LABEL[c.stone]} ${HEAD_STYLE_LABEL[c.headStyle]}`;
}

export function productSubtitle(c: Config): string {
  return `${METAL_LABEL[c.headMetal]} setting · ${SHANK_LABEL[c.shank]} shank`;
}

export function productDescription(c: Config): string {
  const sameMetal = c.headMetal === c.shankMetal;
  const stoneText = STONE_LABEL[c.stone].toLowerCase();
  const cutText = CUT_LABEL[c.cut].toLowerCase();
  const headText = HEAD_STYLE_LABEL[c.headStyle].toLowerCase();
  const shankText = SHANK_LABEL[c.shank].toLowerCase();
  const metalLine = sameMetal
    ? `crafted entirely in ${METAL_LABEL[c.headMetal].toLowerCase()}`
    : `${METAL_LABEL[c.headMetal].toLowerCase()} head paired with a ${METAL_LABEL[c.shankMetal].toLowerCase()} shank`;
  return `A ${cutText}-cut ${stoneText} held in a ${headText} setting on a ${shankText} band — ${metalLine}.`;
}

export type MaterialChip = { label: string; tone: string };

export function productMaterials(c: Config): MaterialChip[] {
  const chips: MaterialChip[] = [
    { label: STONE_LABEL[c.stone], tone: "stone" },
    { label: `${CUT_LABEL[c.cut]} cut`, tone: "cut" },
  ];
  if (c.headMetal === c.shankMetal) {
    chips.push({ label: METAL_LABEL[c.headMetal], tone: "metal" });
  } else {
    chips.push({ label: `${METAL_LABEL[c.headMetal]} (head)`, tone: "metal" });
    chips.push({ label: `${METAL_LABEL[c.shankMetal]} (shank)`, tone: "metal" });
  }
  return chips;
}
