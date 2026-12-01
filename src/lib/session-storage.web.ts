// Web: the browser already has `localStorage`. Importing expo-sqlite here would pull its
// wasm worker into the bundle, which Metro cannot resolve without extra config.
export {};
