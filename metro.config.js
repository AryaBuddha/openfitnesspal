// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web backend (wa-sqlite) ships a .wasm module that Metro must
// treat as an asset so the web build can resolve it.
config.resolver.assetExts.push('wasm');

// expo-sqlite's web sync APIs need SharedArrayBuffer, which browsers only
// enable in cross-origin-isolated pages. The app only uses the async APIs (so
// it boots either way), but serve the COOP/COEP headers in dev to match the
// production hosting setup (see README / public/_headers).
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;
