import { TEST_RINGS } from "./models";

export type Category = "rings";

export type CatalogItem = {
  /** Stable id used as React key. Prefixed with the ring's testRingIndex
   *  so renders cached at runtime can be keyed by it. */
  id: string;
  category: Category;
  label: string;
  /** Marketing badge shown as a chip overlaid on the card image —
   *  "BEST SELLER", "LAB GROWN DIAMONDS", "NEW", etc. */
  badge: string;
  /** Index into TEST_RINGS. */
  ringIndex: number;
  description: string;
  tags: string[];
  metadata: string;
};

/**
 * Curated copy + tagging per ring. Keeps descriptions and tags out of
 * the GLB filenames so we can write properly for each piece without
 * touching the asset pipeline.
 */
const RING_COPY: Record<
  number,
  {
    description: string;
    tags: string[];
    metadata: string;
    badge: string;
  }
> = {
  0: { // Single Stone Ring — canonical reference piece
    badge: "REFERENCE",
    description: "A classical single-stone setting that lifts the centre stone to catch every angle of light. The canonical reference piece for the LUMIÈRE shader pipeline.",
    tags: ["Solitaire", "Round Brilliant", "Single Stone"],
    metadata: "Round brilliant centre · slim band",
  },
  1: { // Bespoke — configure your own from a library of heads + shanks
    badge: "BESPOKE",
    description: "Compose your own piece: pick a head from four basket settings (tiffany or cathedral, in round or oval), a shank from five profiles (curve, split or cathedral — plain or pavé), then choose the stone material and metal. Each combination resolves through the LUMIÈRE shader pipeline in real time.",
    tags: ["Configurable", "4 Heads · 5 Shanks", "Your Composition"],
    metadata: "4 heads × 5 shanks · live render",
  },
};

function ringItem(index: number): CatalogItem {
  const r = TEST_RINGS[index];
  const copy = RING_COPY[index] ?? {
    description: "A configurable piece from the LUMIÈRE catalogue.",
    tags: ["Bespoke"],
    metadata: "—",
    badge: "ATELIER",
  };
  return {
    id: `ring-${index}`,
    category: "rings",
    label: r.label,
    badge: copy.badge,
    ringIndex: index,
    description: copy.description,
    tags: copy.tags,
    metadata: copy.metadata,
  };
}

export function buildCatalog(): Record<Category, CatalogItem[]> {
  return { rings: TEST_RINGS.map((_, i) => ringItem(i)) };
}
