/**
 * Embed mode — the ring renderer on its own, for use in an iframe.
 *
 * The web export is a single-page bundle, so there is no router to add a
 * route to: the mode is read off the URL instead, which means one static
 * export serves both the full app and the embed with no extra build.
 *
 *   ?embed=1                       just the ring, no catalogue, no panels
 *   ?rot=..&pitch=..&zoom=..       override the framing (radians / factor)
 *   ?tune=1                        show the pose readout + copy button
 *
 * Read once at module load rather than reactively — none of it can change
 * without a navigation, and a hook here would re-render the whole tree.
 */
function params(): URLSearchParams {
  if (typeof window === "undefined") return new URLSearchParams();
  // Accept values from the hash too, so the mode survives hosts that strip
  // or rewrite query strings on static pages.
  const search = window.location.search.replace(/^\?/, "");
  const hash = window.location.hash.replace(/^#/, "");
  return new URLSearchParams(search + (search && hash ? "&" : "") + hash);
}

const q = params();

export const IS_EMBED = q.get("embed") === "1" || q.has("embed");

/** Catalogue index the embed opens. 1 is the bespoke composition. */
export const EMBED_RING_INDEX = 1;

function num(key: string, fallback: number): number {
  const raw = Number(q.get(key));
  return Number.isFinite(raw) ? raw : fallback;
}

/**
 * The framing the embed opens on — a three-quarter view looking down into
 * the setting, which reads as jewellery rather than as a diagram.
 *
 * Overridable from the URL so the angle can be dialled in against a live
 * render instead of by rebuilding; the defaults are what that produced.
 */
export const EMBED_POSE = {
  rotation: num("rot", -0.016),
  rotationX: num("pitch", 1.917),
  zoom: num("zoom", 1),
};

/**
 * `?embed=1&tune=1` adds a small readout and a copy button, so a pose can
 * be dialled in by dragging the ring and the resulting numbers pasted back
 * as the defaults above. Off by default — the embed itself has no chrome.
 */
export const EMBED_TUNE = q.get("tune") === "1" || q.has("tune");
