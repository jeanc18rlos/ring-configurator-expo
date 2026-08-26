/**
 * Embed mode — the ring renderer on its own, for use in an iframe.
 *
 * Native builds are never embedded, so these are compile-time constants
 * there and the whole branch drops out. See `embed.web.ts` for the real
 * implementation.
 */
export const IS_EMBED = false;

export const EMBED_RING_INDEX = 1;

export const EMBED_POSE = { rotation: -0.016, rotationX: 1.917, zoom: 1 };

export const EMBED_TUNE = false;
