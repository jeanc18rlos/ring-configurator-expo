/**
 * Gem shader binding.
 *
 * The shader itself lives in `lumiere-gem`. This module re-exports it
 * under the app's local names and owns the one piece of configuration the
 * shader deliberately does not: the mapping from this app's cut names to
 * shape-tuning parameters.
 */

import type { Cut } from "@/store/ring";
import type { CutParams } from "lumiere-gem";

export {
  createGemMaterial as createDiamondMaterial,
  updateGemMatrix as updateDiamondMatrix,
  clearGemCache as clearBakeCache,
} from "lumiere-gem";

export type {
  CutParams,
  GemMaterialOptions as DiamondMaterialOptions,
} from "lumiere-gem";

/** Per-cut shape tuning. The shader is shape-agnostic, so the app owns
 *  this table. Both cuts currently share values; they diverge as soon as
 *  a non-elliptical cut (pear, marquise) is added. */
export const CUT_DIAMOND_PARAMS: Record<Cut, CutParams> = {
  round: { squashFactor: 1.0, geometryFactor: 0.5 },
  oval: { squashFactor: 1.0, geometryFactor: 0.5 },
};
