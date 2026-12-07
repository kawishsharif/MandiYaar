// Monorepo: let Metro see packages/shared (TypeScript source) and hoisted node_modules.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const root = path.resolve(__dirname, "../..");
const config = getDefaultConfig(__dirname);
config.watchFolders = [root];
config.resolver.nodeModulesPaths = [path.join(__dirname, "node_modules"), path.join(root, "node_modules")];
config.resolver.assetExts.push("wasm"); // expo-sqlite on web
module.exports = config;
