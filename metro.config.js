// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web backend (wa-sqlite) ships a .wasm module that Metro must
// treat as an asset so the web build can resolve it.
config.resolver.assetExts.push('wasm');

module.exports = config;
