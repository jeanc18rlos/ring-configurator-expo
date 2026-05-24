import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export type Metal =
  | "gold"
  | "white-gold"
  | "rose-gold"
  | "platinum"
  | "sterling-silver"
  | "stainless-steel";

export type Stone =
  | "diamond"
  | "moissanite"
  | "cubic-zirconia"
  | "emerald"
  | "ruby"
  | "sapphire";

// Keys match the GLB filenames under assets/models/bespoke/{heads,shanks}/
// so HEAD_MODULES[headStyle] / SHANK_MODULES[shank] is a 1:1 lookup.
export type HeadStyle =
  | "tiffany-basket-round"
  | "tiffany-basket-oval"
  | "cathedral-basket-round"
  | "cathedral-basket-oval";
export type Shank =
  | "curve-plain"
  | "curve-pave"
  | "split-plain"
  | "split-pave"
  | "cathedral-plain";
export type Cut = "round" | "oval";
export type Tab =
  | "shape"
  | "stone"
  | "carat"
  | "size"
  | "head"
  | "headColor"
  | "shank"
  | "shankColor";

/** US ring sizes available in the picker. `6` is the reference size — its
 *  radial scale is 1.0 and matches the GLB's authored band circumference.
 *  Smaller / larger sizes scale the shank radially (X/Z) but leave the
 *  band's Y height and the head untouched, so the visible aspect of the
 *  ring changes (bigger hole, same setting) rather than uniformly scaling
 *  the whole piece. Diameters in millimetres are the US-standard values. */
export const RING_SIZE_OPTIONS = [5, 6, 7, 8] as const;
export type RingSize = (typeof RING_SIZE_OPTIONS)[number];
export const RING_SIZE_REFERENCE: RingSize = 6;
export const RING_SIZE_GUIDE: Record<
  RingSize,
  { diameterMm: number; circumferenceMm: number }
> = {
  5: { diameterMm: 15.7, circumferenceMm: 49.3 },
  6: { diameterMm: 16.5, circumferenceMm: 51.9 },
  7: { diameterMm: 17.3, circumferenceMm: 54.4 },
  8: { diameterMm: 18.1, circumferenceMm: 57.0 },
};
export function ringSizeToRadialScale(size: RingSize): number {
  return (
    RING_SIZE_GUIDE[size].diameterMm /
    RING_SIZE_GUIDE[RING_SIZE_REFERENCE].diameterMm
  );
}

/** Discrete carat sizes available in the editor. The largest value (2.0)
 *  is the authored gem's native scale; smaller carats scale the gem down
 *  in place — pivot pinned to the pavilion tip so the stone stays seated
 *  in the prong cup as the user drops to a smaller carat. Linear gem
 *  scale ≈ (carat / maxCarat) ^ (1/3) since carat is mass. */
export const CARAT_OPTIONS = [0.5, 1.0, 1.5, 2.0] as const;
export const MAX_CARAT = 2.0;
export type Carat = (typeof CARAT_OPTIONS)[number];

export function caratToScale(carat: number): number {
  return Math.cbrt(Math.max(0.01, carat) / MAX_CARAT);
}

/** Top-level screen. `picker` shows the ring selector; `configurator`
 *  shows the existing 3D viewer + editing UI; `checkout` shows the mock
 *  cart confirmation. Switching back to `picker` from `configurator`
 *  unmounts the configurator and clears GLTF + bake caches so the next
 *  selection loads cold. */
export type Screen = "picker" | "configurator" | "checkout";

/** User preference for app appearance. `system` defers to the OS colour
 *  scheme; `light` / `dark` are explicit overrides. Persisted to disk
 *  via `useThemePersistence` (src/lib/theme.ts). */
export type ThemeMode = "light" | "dark" | "system";

/** Snapshot of the editable configuration for a single ring. Cached
 *  per testRingIndex so each catalog entry remembers the user's last
 *  in-progress choices; cleared when that ring lands in the cart. */
export type RingConfig = {
  headMetal: Metal;
  shankMetal: Metal;
  stone: Stone;
  headStyle: HeadStyle;
  shank: Shank;
  cut: Cut;
  carat: Carat;
  ringSize: RingSize;
};

export type CartItem = {
  /** Stable id (used as React key + removal handle). */
  id: string;
  ringIndex: number;
  ringLabel: string;
  stone: Stone;
  metal: Metal;
  cut: Cut;
  /** Centre-stone weight. Without this the cart cannot tell a 0.5ct from a
   *  2.0ct, and the breakdown cannot explain the price difference. */
  carat: Carat;
  headStyle: HeadStyle;
  shank: Shank;
  shankMetal: Metal;
  /** Snapshotted price at add-time so cart totals don't drift if pricing
   *  formulas change in code later. */
  price: number;
  /** Base-64 data URI captured from the 3D viewer at add-time. May be
   *  undefined if view-shot failed (rare; we fall back to a placeholder). */
  thumbnail?: string;
  addedAt: number;
};

type State = {
  screen: Screen;
  /** Whether the cart drawer is open. */
  cartOpen: boolean;
  cart: CartItem[];
  /** Map from ringIndex → base64 PNG of that ring as the user last left
   *  it. Populated by AddToSelection on cart-add; powers the home cards
   *  so a ring's tile becomes a real photograph after first visit. */
  ringRenderCache: Record<number, string>;
  /** Set of expanded cart item ids — items whose order-detail breakdown
   *  is open. Kept in store so it survives drawer close/open. */
  expandedCartItems: Record<string, boolean>;
  /** Per-ring saved configuration. When the user switches rings, the
   *  current config is snapshotted under the *outgoing* ring's index;
   *  when they come back to a ring, its cached snapshot is restored.
   *  Adding a ring to the cart clears its cache so the next visit
   *  starts from INITIAL defaults. */
  ringConfigCache: Record<number, RingConfig>;
  /** Monotonic counter bumped every time the user enters the configurator
   *  from the picker. Used as a React `key` on the Canvas mount so the
   *  WebGL context is torn down + rebuilt on every selection — no chance
   *  of carry-over from a prior ring's GL state. */
  sessionEpoch: number;
  /** Dev tools toggle. Enables in-canvas helpers like the bake-pose
   *  PIN button. Wired to `__DEV__` so production / Expo Go release
   *  builds never see the dev tools, but `expo start` still does. */
  devMode: boolean;
  /** Per-ring baked starting pose. When a ring index has an entry,
   *  the configurator applies these values to ringMotion + zoom on
   *  mount instead of starting at the auto-orient defaults. Edited
   *  via the BAKE POSE button (dev mode only) and persisted to disk
   *  via poseStore. */
  ringPosePresets: Record<number, { rotation: number; rotationX: number; zoom: number }>;
  /** True while the configurator is downloading the GLB and baking the
   *  diamond cubemap(s). The picker→configurator transition is instant
   *  but the first frame is delayed until gems are wired; the overlay
   *  shows during that gap. */
  viewerLoading: boolean;
  /** Flips true once boot-time asset hydration completes (render cache,
   *  pose presets, theme preference). The in-app splash overlay watches
   *  this and fades out when it goes true. */
  appReady: boolean;
  /** Index into TEST_RINGS (in src/lib/models.ts). Drives which ring loads. */
  testRingIndex: number;
  headMetal: Metal;
  shankMetal: Metal;
  stone: Stone;
  headStyle: HeadStyle;
  shank: Shank;
  cut: Cut;
  /** Centre-stone carat. Drives runtime gem scaling pinned to the pavilion
   *  tip — head/shank geometry stays fixed. */
  carat: Carat;
  /** US ring size for the wearable band. Drives runtime radial scaling on
   *  the shank only — head + setting stay the same so the visible aspect
   *  of the ring changes (bigger band hole, identical setting) rather
   *  than uniformly scaling the whole piece. */
  ringSize: RingSize;
  /** Bottom-sheet help modal listing US sizes ↔ diameter / circumference. */
  ringSizeGuideOpen: boolean;
  /** Active appearance preference. `system` follows the OS. */
  themeMode: ThemeMode;
  activeTab: Tab;
  editMode: boolean;
  zoom: number;
  /** World-space Y of the ring's bottom after fit, used by ContactShadow. */
  ringBottomY: number;
  /** Flips false→true on first gesture; used to fade the rotate hint. */
  hasInteracted: boolean;
  /** Monotonic counter bumped by bespoke head/shank pickers on each
   *  swap. SwapOverlay watches it and plays a quick fade-out / fade-in
   *  so the geometry change feels like a dissolve instead of a pop. */
  swapEpoch: number;
  setScreen: (s: Screen) => void;
  setViewerLoading: (v: boolean) => void;
  setCartOpen: (v: boolean) => void;
  addToCart: (item: Omit<CartItem, "id" | "addedAt">) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  setRingRender: (ringIndex: number, dataUri: string) => void;
  toggleCartItemExpanded: (id: string) => void;
  setDevMode: (v: boolean) => void;
  setRingPosePreset: (
    ringIndex: number,
    pose: { rotation: number; rotationX: number; zoom: number },
  ) => void;
  clearRingPosePreset: (ringIndex: number) => void;
  setTestRingIndex: (i: number) => void;
  setHeadMetal: (m: Metal) => void;
  setShankMetal: (m: Metal) => void;
  setStone: (s: Stone) => void;
  setHeadStyle: (h: HeadStyle) => void;
  setShank: (s: Shank) => void;
  setCut: (c: Cut) => void;
  setCarat: (c: Carat) => void;
  setRingSize: (s: RingSize) => void;
  setRingSizeGuideOpen: (v: boolean) => void;
  setThemeMode: (m: ThemeMode) => void;
  setAppReady: (v: boolean) => void;
  setActiveTab: (t: Tab) => void;
  setEditMode: (on: boolean) => void;
  setZoom: (z: number) => void;
  setRingBottomY: (y: number) => void;
  setHasInteracted: (v: boolean) => void;
  bumpSwapEpoch: () => void;
  reset: () => void;
};

const INITIAL = {
  screen: "picker" as Screen,
  cartOpen: false,
  cart: [] as CartItem[],
  ringRenderCache: {} as Record<number, string>,
  expandedCartItems: {} as Record<string, boolean>,
  ringConfigCache: {} as Record<number, RingConfig>,
  sessionEpoch: 0,
  devMode: typeof __DEV__ !== "undefined" ? __DEV__ : false,
  ringPosePresets: {} as Record<number, { rotation: number; rotationX: number; zoom: number }>,
  viewerLoading: false,
  testRingIndex: 0,
  headMetal: "gold" as Metal,
  shankMetal: "gold" as Metal,
  stone: "diamond" as Stone,
  headStyle: "tiffany-basket-round" as HeadStyle,
  shank: "curve-plain" as Shank,
  cut: "round" as Cut,
  carat: MAX_CARAT as Carat,
  ringSize: RING_SIZE_REFERENCE as RingSize,
  ringSizeGuideOpen: false,
  themeMode: "system" as ThemeMode,
  appReady: false,
  activeTab: "stone" as Tab,
  editMode: false,
  zoom: 1,
  ringBottomY: -2.15,
  hasInteracted: false,
  swapEpoch: 0,
};

export const useRing = create<State>()(
  subscribeWithSelector((set) => ({
    ...INITIAL,
    setScreen: (screen) => set({ screen }),
    setViewerLoading: (viewerLoading) => set({ viewerLoading }),
    setCartOpen: (cartOpen) => set({ cartOpen }),
    addToCart: (item) =>
      set((s) => {
        // Clear the cached config for THIS ring — once a configuration
        // has shipped to the cart, the next time the user opens that
        // ring should be a fresh scene at INITIAL defaults.
        const nextCache = { ...s.ringConfigCache };
        delete nextCache[item.ringIndex];
        return {
          cart: [
            ...s.cart,
            {
              ...item,
              id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
              addedAt: Date.now(),
            },
          ],
          ringConfigCache: nextCache,
          // Also wipe the live editor state so the configurator screen
          // (still mounted while the cart sheet opens) reflects the
          // reset immediately, before the user navigates elsewhere.
          headMetal: INITIAL.headMetal,
          shankMetal: INITIAL.shankMetal,
          stone: INITIAL.stone,
          headStyle: INITIAL.headStyle,
          shank: INITIAL.shank,
          cut: INITIAL.cut,
          carat: INITIAL.carat,
          ringSize: INITIAL.ringSize,
        };
      }),
    removeFromCart: (id) =>
      set((s) => ({
        cart: s.cart.filter((c) => c.id !== id),
        expandedCartItems: Object.fromEntries(
          Object.entries(s.expandedCartItems).filter(([k]) => k !== id),
        ),
      })),
    clearCart: () => set({ cart: [], expandedCartItems: {} }),
    setRingRender: (ringIndex, dataUri) =>
      set((s) => ({
        ringRenderCache: { ...s.ringRenderCache, [ringIndex]: dataUri },
      })),
    toggleCartItemExpanded: (id) =>
      set((s) => ({
        expandedCartItems: {
          ...s.expandedCartItems,
          [id]: !s.expandedCartItems[id],
        },
      })),
    setDevMode: (devMode) => set({ devMode }),
    setRingPosePreset: (ringIndex, pose) =>
      set((s) => ({
        ringPosePresets: { ...s.ringPosePresets, [ringIndex]: pose },
      })),
    clearRingPosePreset: (ringIndex) =>
      set((s) => {
        const next = { ...s.ringPosePresets };
        delete next[ringIndex];
        return { ringPosePresets: next };
      }),
    setTestRingIndex: (testRingIndex) =>
      // Each ring is an independent scene. Switching saves the outgoing
      // ring's live config into `ringConfigCache` (so coming back to it
      // restores exactly where the user left off) and loads the incoming
      // ring's cached config — or INITIAL defaults if there's no cache
      // yet OR the ring was just added to the cart (addToCart wipes its
      // cache entry). Also reset the active tab + close edit mode.
      set((s) => {
        const outgoingIndex = s.testRingIndex;
        const outgoingSnapshot: RingConfig = {
          headMetal: s.headMetal,
          shankMetal: s.shankMetal,
          stone: s.stone,
          headStyle: s.headStyle,
          shank: s.shank,
          cut: s.cut,
          carat: s.carat,
          ringSize: s.ringSize,
        };
        const cached = s.ringConfigCache[testRingIndex];
        const next: RingConfig = cached ?? {
          headMetal: INITIAL.headMetal,
          shankMetal: INITIAL.shankMetal,
          stone: INITIAL.stone,
          headStyle: INITIAL.headStyle,
          shank: INITIAL.shank,
          cut: INITIAL.cut,
          carat: INITIAL.carat,
          ringSize: INITIAL.ringSize,
        };
        return {
          testRingIndex,
          activeTab: "stone",
          editMode: false,
          ringConfigCache:
            outgoingIndex === testRingIndex
              ? s.ringConfigCache
              : { ...s.ringConfigCache, [outgoingIndex]: outgoingSnapshot },
          ...next,
        };
      }),
    setHeadMetal: (headMetal) => set({ headMetal }),
    setShankMetal: (shankMetal) => set({ shankMetal }),
    setStone: (stone) => set({ stone }),
    setHeadStyle: (headStyle) => set({ headStyle }),
    setShank: (shank) => set({ shank }),
    setCut: (cut) => set({ cut }),
    setCarat: (carat) => set({ carat }),
    setRingSize: (ringSize) => set({ ringSize }),
    setRingSizeGuideOpen: (ringSizeGuideOpen) => set({ ringSizeGuideOpen }),
    setThemeMode: (themeMode) => set({ themeMode }),
    setAppReady: (appReady) => set({ appReady }),
    setActiveTab: (activeTab) => set({ activeTab }),
    setEditMode: (editMode) => set({ editMode }),
    setZoom: (zoom) => set({ zoom: Math.max(0.4, Math.min(3.0, zoom)) }),
    setRingBottomY: (ringBottomY) => set({ ringBottomY }),
    setHasInteracted: (hasInteracted) => set({ hasInteracted }),
    bumpSwapEpoch: () => set((s) => ({ swapEpoch: s.swapEpoch + 1 })),
    reset: () =>
      set({
        headMetal: INITIAL.headMetal,
        shankMetal: INITIAL.shankMetal,
        stone: INITIAL.stone,
        headStyle: INITIAL.headStyle,
        shank: INITIAL.shank,
        cut: INITIAL.cut,
        carat: INITIAL.carat,
        ringSize: INITIAL.ringSize,
      }),
  })),
);
