const fs = require("fs");
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// 3D + HDR assets Metro doesn't treat as assets by default.
config.resolver.assetExts.push("glb", "gltf", "hdr", "exr", "bin");

// Local development against a sibling checkout of the gem shader package.
// Metro only watches the project root, so a `file:` / linked dependency
// living outside it fails to resolve. Harmless when absent — a normal
// registry install resolves through node_modules like anything else.
const LINKED_GEM = path.resolve(__dirname, "../lumiere-gem");
if (fs.existsSync(path.join(LINKED_GEM, "package.json"))) {
  config.watchFolders = [...(config.watchFolders ?? []), LINKED_GEM];

  // three is a peerDependency of the gem package, but its own devDependency
  // copy sits in that checkout's node_modules. Metro follows the symlink and
  // bundles it as a SECOND THREE instance, which silently breaks every
  // `instanceof` check crossing the boundary. Hiding the nested copy makes
  // resolution fall back to the app's — matching what a registry install does.
  const escaped = LINKED_GEM.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  config.resolver.blockList = [
    ...(Array.isArray(config.resolver.blockList)
      ? config.resolver.blockList
      : config.resolver.blockList
        ? [config.resolver.blockList]
        : []),
    new RegExp(`^${escaped}/node_modules/three/.*$`),
  ];

  // Blocking the nested copy leaves the linked package with no `three` to
  // resolve at all, since Metro won't walk up into the app's node_modules
  // for a module outside the project root. extraNodeModules supplies that
  // fallback, so both sides land on the same instance.
  config.resolver.extraNodeModules = {
    ...config.resolver.extraNodeModules,
    three: path.resolve(__dirname, "node_modules/three"),
  };
}

// zustand ships `devtools` in the same module as `subscribeWithSelector`, and
// its ESM build reads `import.meta.env`. Expo's web resolver prefers that ESM
// build, and `import.meta` is a *parse-time* SyntaxError in a classic script —
// so the try/catch around it in zustand doesn't help and the whole bundle dies.
// The CJS build is identical minus that access, so point web at it.
const CJS_ON_WEB = {
  "zustand/middleware": path.resolve(__dirname, "node_modules/zustand/middleware.js"),
};

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && CJS_ON_WEB[moduleName] && fs.existsSync(CJS_ON_WEB[moduleName])) {
    return { type: "sourceFile", filePath: CJS_ON_WEB[moduleName] };
  }
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
