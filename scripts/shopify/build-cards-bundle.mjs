#!/usr/bin/env node
/**
 * Compiles src/shopify-widget/index.tsx (all 18 interactive React cards) into a
 * self-contained JS + CSS asset bundle for Shopify Online Store themes.
 *
 * Output (gitignored):
 *   .shopify-cache/bundle/little-moments-cards.js
 *   .shopify-cache/bundle/little-moments-cards.css
 */
import { existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { build } from "vite";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..");
const OUT_DIR = join(REPO_ROOT, ".shopify-cache", "bundle");

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

await build({
  configFile: false,
  root: REPO_ROOT,
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "react",
  },
  resolve: {
    alias: {
      "@": join(REPO_ROOT, "src"),
      "next/image": join(REPO_ROOT, "src", "shopify-widget", "next-image-shim.tsx"),
    },
  },
  build: {
    outDir: OUT_DIR,
    emptyOutDir: true,
    minify: "esbuild",
    sourcemap: false,
    cssCodeSplit: false,
    lib: {
      entry: join(REPO_ROOT, "src", "shopify-widget", "index.tsx"),
      name: "LittleMomentsCardsBundle",
      formats: ["iife"],
      fileName: () => "little-moments-cards.js",
    },
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" && /"use client"/.test(warning.message)) {
          return;
        }
        warn(warning);
      },
      output: {
        inlineDynamicImports: true,
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith(".css")) {
            return "little-moments-cards.css";
          }
          return "[name][extname]";
        },
      },
    },
  },
});

// Vite lib mode may emit style.css in some versions; normalize to little-moments-cards.css.
const fallbackCss = join(OUT_DIR, "style.css");
const targetCss = join(OUT_DIR, "little-moments-cards.css");
if (existsSync(fallbackCss) && !existsSync(targetCss)) {
  renameSync(fallbackCss, targetCss);
}

const jsSize = statSync(join(OUT_DIR, "little-moments-cards.js")).size;
const cssSize = statSync(targetCss).size;
console.log(
  `Built Shopify 18-card React bundle:\n  JS:  ${(jsSize / 1024).toFixed(1)} KB (.shopify-cache/bundle/little-moments-cards.js)\n  CSS: ${(cssSize / 1024).toFixed(1)} KB (.shopify-cache/bundle/little-moments-cards.css)`,
);
