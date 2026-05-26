# Lumière — 3D Ring Configurator (Expo)

A production-quality, touch-first 3D ring configurator for iOS and Android built with **Expo** + **@react-three/fiber/native**.

![Expo](https://img.shields.io/badge/Expo-SDK54-000000?logo=expo) ![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react) ![Three.js](https://img.shields.io/badge/Three.js-r171-049EF4?logo=three.js) ![License](https://img.shields.io/badge/License-MIT-blue.svg)

Drag to rotate, pinch to zoom, swap heads, shanks, metals, stones, carats and ring sizes — all rendered live with a custom refractive + dispersive gem shader.

Deep technical write-up: [Building a 3D ring configurator in Expo](https://jeanrojas.com/blog/3d-ring-configurator-in-expo).

---

## Features

- **Bespoke ring composition**
  - 4 head styles (Tiffany & Cathedral baskets, round/oval)
  - 5 shank profiles (curve, split, cathedral — plain or pavé)
  - Independent metals for head and shank (gold, white-gold, rose-gold, platinum, sterling-silver, stainless-steel)
- **Rich stone options**: diamond, moissanite, cubic zirconia, emerald, ruby, sapphire
- **Carat & size editing**: 0.5–2.0 ct with correct visual scaling; US ring sizes 5–8 with proper radial scaling on the band only
- **Advanced gem rendering**: custom cubemap-bake refractive shader with per-channel dispersion ("fire"), absorption, and Fresnel
- **Smooth gestures**: Reanimated + react-native-gesture-handler driven rotation and zoom (UI-thread)
- **Theme aware**: system / light / dark with persisted preference
- **Cart & snapshots**: add multiple configured rings, capture live 3D thumbnails with `react-native-view-shot`
- **Polish**: loading states, swap transitions, ring size guide, product info, mock checkout flow

Two curated pieces in the catalog:
- Reference single-stone ring (the canonical demo piece)
- Fully configurable bespoke composer

---

## Tech Stack

| Area              | Package / Tool                          |
|-------------------|-----------------------------------------|
| Framework         | Expo SDK 54 + React Native new arch     |
| 3D                | three + @react-three/fiber/native       |
| GL surface        | expo-gl                                 |
| Gestures          | react-native-gesture-handler + Reanimated 4 + worklets |
| State             | Zustand (with subscribeWithSelector)    |
| Materials         | MeshPhysicalMaterial + custom gem shader|
| Assets            | expo-asset + expo-file-system (class API) |
| Capture           | react-native-view-shot                  |
| Theme / UI        | react-native-safe-area-context, LinearGradient, SVG icons |
| Build             | EAS Build                               |

---

## Getting Started

```bash
# Clone
git clone https://github.com/jeanc18rlos/ring-configurator-expo.git
cd ring-configurator-expo

# Install
npm install

# Start
npx expo start
```

Scan the QR code with **Expo Go** (Android or iOS).

For a physical device build:

```bash
npx expo run:ios
# or
npx expo run:android
```

### Web

The app runs on web — same shader, same scene, in a browser:

```bash
npm run web                 # dev server
npx expo export -p web      # static build into dist/
```

The `dist/` output is a plain static site; drop it on Vercel, Netlify, or
GitHub Pages. Note it ships ~12 MB of GLB and EXR assets, so a CDN with
compression matters more than the JS bundle size.

Two web-specific details live in the source, both because `expo-file-system`
is a no-op stub on web:

- `src/lib/assetBuffer.web.ts` fetches bundled assets over HTTP instead of
  reading them off disk.
- `src/lib/kv.web.ts` and `src/lib/renderStore.web.ts` persist to
  localStorage instead of the document directory.

`metro.config.js` also pins `zustand/middleware` to its CJS build on web —
the ESM build reads `import.meta.env`, which is a parse-time SyntaxError in
a classic script and takes the whole bundle down with it.

### Production builds

This project uses EAS. After linking your own EAS project:

```bash
npx eas build --profile preview --platform android   # or ios
```

See `eas.json` for profiles.

---

## Project Structure (key parts)

```
app.json / App.tsx
src/
  store/ring.ts           # Zustand store (all ring state + cart + caches)
  lib/
    catalog.ts            # Curated ring metadata
    models.ts             # GLB module map + TEST_RINGS
    bespokeBase.ts        # Head + shank composition helpers
    materials.ts          # Metal / stone material registries
    diamondShader.ts      # Gem material binding + per-cut tuning
    loadGltf.ts           # Asset download + GLTF parse with module-id cache
    ...
  components/
    RingViewer.tsx        # Gesture + Canvas host
    RingScene.tsx         # Lights, camera, ring group
    Ring.tsx              # Applies materials + gem shader to meshes
    ui/                   # All pickers, cart, panels, product chrome
assets/
  models/bespoke/...      # Heads + shanks (GLB)
  hdr/                    # Studio + gem environment maps (EXR/HDR)
  icons/                  # Picker assets
```

The ring is assembled at runtime from three pieces (base band anchor + chosen head + chosen shank). The centre gem meshes are replaced by the live shader material.

---

## The Gem Shader

Gem rendering lives in `lumiere-gem`, pulled in as a dependency.

It bakes each gem geometry into a normal+distance cubemap, then marches a
refracted ray through that cubemap to land on real facets — three IORs for
dispersion, Beer-Lambert absorption for coloured stones. The result reads
like a gem under jewellery lighting rather than a glass ball.

The app touches three functions, all behind
[`src/lib/diamondShader.ts`](src/lib/diamondShader.ts):

```ts
createDiamondMaterial(geometry, envMap, renderer, options, mesh, bakeKey)
updateDiamondMatrix(material, mesh)
clearBakeCache()
```

That file is the only coupling point — point it at any material and the rest
of the app works unchanged.

---

## Screenshots & Demo

Visuals, videos and interactive notes live in the companion article:

→ [jeanrojas.com/blog/3d-ring-configurator-in-expo](https://jeanrojas.com/blog/3d-ring-configurator-in-expo)

The article also contains implementation deep-dives (GLB loading on device, gesture worklets, material swapping, performance tuning, etc.).

---

## License

[MIT](./LICENSE) © Jean Rojas 2026.

---

## Contributing

Issues and PRs are welcome. Some ideas:

- Additional head / shank geometry
- More metal finishes or stone types
- Export to USDZ / GLB of the configured ring
- Real pricing / checkout integration
- AR try-on revival (the code used to have an expo-three-ar path)

When opening a PR, please run `npm run typecheck` first.

---

## Related

- Technical deep-dive: [Building a 3D ring configurator in Expo](https://jeanrojas.com/blog/3d-ring-configurator-in-expo)
- Web inspiration (desktop R3F): [Michael Durkin’s ring configurator](https://blog.michael-durkin.com/ring-configurator-three-js-r3f-drei-web-xr-gsap-zustand-vite/)

Enjoy building beautiful rings!
