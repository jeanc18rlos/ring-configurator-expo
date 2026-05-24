import * as THREE from "three";

import type { Metal, Stone } from "@/store/ring";
import type { DiamondMaterialOptions } from "@/lib/diamondShader";

// Per-stone optical parameters for the cubemap-baked diamond shader. IOR,
// dispersion (rIndexDelta), absorption, and color define the physics; the
// per-cut squash/geometry factors are merged in at the call site.
export const STONE_GEM: Record<Stone, DiamondMaterialOptions> = {
  diamond: {
    color: "#ffffff",
    refractiveIndex: 2.42,
    rIndexDelta: 0.013,
    environmentIntensity: 0.95,
    absorptionFactor: 0.6,
    reflectivity: 0.55,
    bounces: 4,
    boostFactors: [0.9, 0.9, 0.985],
  },
  moissanite: {
    color: "#fdfff8",
    refractiveIndex: 2.65,
    // ~2x diamond's dispersion → much more visible fire.
    rIndexDelta: 0.028,
    environmentIntensity: 1.0,
    absorptionFactor: 0.6,
    reflectivity: 0.6,
    bounces: 4,
    boostFactors: [0.9, 0.9, 0.985],
  },
  "cubic-zirconia": {
    color: "#f8faff",
    refractiveIndex: 2.16,
    rIndexDelta: 0.01,
    environmentIntensity: 0.85,
    absorptionFactor: 0.5,
    reflectivity: 0.5,
    bounces: 3,
    boostFactors: [0.92, 0.92, 1.0],
  },
  emerald: {
    color: "#3ed0a0",
    refractiveIndex: 1.58,
    rIndexDelta: 0.006,
    environmentIntensity: 0.9,
    absorptionFactor: 3.5,
    reflectivity: 0.45,
    bounces: 3,
    boostFactors: [0.9, 1.0, 0.92],
  },
  ruby: {
    color: "#ff4860",
    refractiveIndex: 1.76,
    rIndexDelta: 0.008,
    environmentIntensity: 0.95,
    absorptionFactor: 3.0,
    reflectivity: 0.5,
    bounces: 3,
    boostFactors: [1.0, 0.88, 0.9],
  },
  sapphire: {
    color: "#4665ff",
    refractiveIndex: 1.77,
    rIndexDelta: 0.008,
    environmentIntensity: 0.95,
    absorptionFactor: 3.0,
    reflectivity: 0.5,
    bounces: 3,
    boostFactors: [0.88, 0.9, 1.0],
  },
};

// Photoreal jewelry metals: mirror polish (very low roughness), full
// metalness, no clearcoat. Polished gold/platinum has no transparent layer
// on top — the metal IS the polish. Color values are linear F0 reflectance
// for each metal converted to sRGB.
export const METAL: Record<Metal, THREE.MeshPhysicalMaterialParameters> = {
  // 18K yellow gold F0 ≈ (1.0, 0.766, 0.336) sRGB.
  gold: {
    color: "#d6a64a",
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 1.4,
  },
  "white-gold": {
    // Real un-rhodium-plated white gold has a faint warm undertone, plus we
    // need some body color so HDR streaks don't render as pure white.
    color: "#b9b6ac",
    metalness: 1,
    roughness: 0.11,
    envMapIntensity: 1.05,
  },
  "rose-gold": {
    color: "#cf8c7a",
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 1.4,
  },
  // Platinum F0 ≈ (0.672, 0.637, 0.585) sRGB.
  platinum: {
    color: "#a8a7a3",
    metalness: 1,
    roughness: 0.08,
    envMapIntensity: 1.2,
  },
  // Sterling silver darkened from the F0-pure-white value so it reads as
  // metal rather than as a bright clipped reflection.
  "sterling-silver": {
    color: "#bcbcb6",
    metalness: 1,
    roughness: 0.11,
    envMapIntensity: 1.1,
  },
  // Stainless steel: cooler grey, slightly more diffused.
  "stainless-steel": {
    color: "#a8acb0",
    metalness: 1,
    roughness: 0.18,
    envMapIntensity: 1.3,
  },
};

export const METAL_LABEL: Record<Metal, string> = {
  gold: "Gold",
  "white-gold": "White Gold",
  "rose-gold": "Rose Gold",
  platinum: "Platinum",
  "sterling-silver": "Sterling Silver",
  "stainless-steel": "Stainless Steel",
};

export const STONE_LABEL: Record<Stone, string> = {
  diamond: "Diamond",
  moissanite: "Moissanite",
  "cubic-zirconia": "Cubic Zirconia",
  emerald: "Emerald",
  ruby: "Ruby",
  sapphire: "Sapphire",
};

export const METAL_GRADIENT: Record<Metal, [string, string]> = {
  gold: ["#ffe3a3", "#a87c2a"],
  "white-gold": ["#f5f3ec", "#a8a59c"],
  "rose-gold": ["#f3c1b5", "#a86658"],
  platinum: ["#e8eaeb", "#7e8083"],
  "sterling-silver": ["#eef0f2", "#969aa0"],
  "stainless-steel": ["#bdc1c4", "#5a5d61"],
};

export const STONE_GRADIENT: Record<Stone, [string, string]> = {
  diamond: ["#ffffff", "#cfdcef"],
  moissanite: ["#fdfff8", "#d8e7d8"],
  "cubic-zirconia": ["#ffffff", "#dde2ec"],
  emerald: ["#7ee3b5", "#1a7c52"],
  ruby: ["#ff8395", "#9a0e22"],
  sapphire: ["#7d96f6", "#0e1f7a"],
};
