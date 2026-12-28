import { cpSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

function copyOrtWasm() {
  const from = resolve("node_modules/onnxruntime-web/dist");
  const to = resolve("public/ort");
  mkdirSync(to, { recursive: true });
  for (const name of [
    "ort-wasm-simd-threaded.wasm",
    "ort-wasm-simd-threaded.mjs",
    "ort-wasm-simd-threaded.jsep.wasm",
    "ort-wasm-simd-threaded.jsep.mjs",
  ]) {
    const src = resolve(from, name);
    if (existsSync(src)) cpSync(src, resolve(to, name));
  }
}

export default defineConfig({
  plugins: [
    {
      name: "copy-ort-wasm",
      buildStart: copyOrtWasm,
      configureServer: copyOrtWasm,
    },
  ],
  server: {
    host: "127.0.0.1",
    port: 4173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
  worker: {
    format: "es",
  },
  optimizeDeps: {
    exclude: ["@paddleocr/paddleocr-js"],
  },
});
