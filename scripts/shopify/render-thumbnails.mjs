#!/usr/bin/env node
/**
 * Renders crisp 2x retina PNG thumbnails of every gallery tile from the built Next.js app
 * using headless Chrome DevTools Protocol (no extra npm packages required).
 *
 * Output: .shopify-cache/thumbnails/<slug>.png
 *
 * Usage:
 *   npm run build
 *   node scripts/shopify/render-thumbnails.mjs
 *   node scripts/shopify/render-thumbnails.mjs --url http://127.0.0.1:3000
 */

import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..");
const OUT_DIR = join(REPO_ROOT, ".shopify-cache", "thumbnails");

function parseArgs(argv) {
  const opts = { url: "", outDir: OUT_DIR };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--url" && argv[i + 1]) opts.url = argv[++i];
    else if (argv[i] === "--out" && argv[i + 1]) opts.outDir = resolve(argv[++i]);
  }
  return opts;
}

function loadEnvLocal() {
  const envPath = join(REPO_ROOT, ".env.local");
  const env = { ...process.env };
  if (!existsSync(envPath)) return env;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!env[key]) env[key] = val;
  }
  return env;
}

function findInPath(names) {
  const cmd = process.platform === "win32" ? "where" : "which";
  for (const name of names) {
    try {
      const out = execFileSync(cmd, [name], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      const first = out.split(/\r?\n/).map((s) => s.trim()).find((s) => s && existsSync(s));
      if (first) return first;
    } catch {
      // Binary not on PATH
    }
  }
  return null;
}

function findChrome() {
  const env = loadEnvLocal();
  if (env.CHROME_PATH) {
    if (existsSync(env.CHROME_PATH)) return env.CHROME_PATH;
    throw new Error(`CHROME_PATH does not exist: ${env.CHROME_PATH}`);
  }

  const fromPath = findInPath(["google-chrome", "chromium", "chromium-browser", "chrome", "msedge"]);
  if (fromPath) return fromPath;

  const candidates = [];
  if (process.platform === "win32") {
    const roots = [
      ...new Set(
        [
          env.ProgramFiles,
          env.PROGRAMFILES,
          env["ProgramFiles(x86)"],
          env["PROGRAMFILES(X86)"],
          env.LOCALAPPDATA,
          env.LocalAppData,
          "C:\\Program Files",
          "C:\\Program Files (x86)",
        ].filter(Boolean),
      ),
    ];
    for (const root of roots) {
      candidates.push(
        join(root, "Google", "Chrome", "Application", "chrome.exe"),
        join(root, "Microsoft", "Edge", "Application", "msedge.exe"),
      );
    }
  } else if (process.platform === "darwin") {
    candidates.push(join("/Applications", "Google Chrome.app", "Contents", "MacOS", "Google Chrome"));
  }

  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error("Could not locate a Chromium-based browser. Set CHROME_PATH in .env.local and retry.");
}

function getFreePort() {
  return new Promise((resolvePort, reject) => {
    const srv = createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 3099;
      srv.close(() => resolvePort(port));
    });
  });
}

async function waitForHttp(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function startNextServer(port) {
  const nextBin = join(REPO_ROOT, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(join(REPO_ROOT, ".next", "BUILD_ID"))) {
    throw new Error("No production build found in .next/. Run `npm run build` first.");
  }
  return spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: REPO_ROOT,
    stdio: "ignore",
  });
}

async function launchChromeWithCdp(chromePath, profileDir) {
  const cdpPort = await getFreePort();
  const proc = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${profileDir}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  const versionUrl = `http://127.0.0.1:${cdpPort}/json/list`;
  const start = Date.now();
  while (Date.now() - start < 15000) {
    try {
      const res = await fetch(versionUrl);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return { proc, wsUrl: page.webSocketDebuggerUrl };
      }
    } catch {
      // CDP still initializing
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  proc.kill();
  throw new Error("Chrome DevTools Protocol failed to start.");
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: res, reject: rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      }
    });
  }

  static connect(wsUrl) {
    return new Promise((resolveClient, reject) => {
      const ws = new WebSocket(wsUrl);
      ws.addEventListener("open", () => resolveClient(new CdpClient(ws)));
      ws.addEventListener("error", (err) => reject(err));
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolveCmd, rejectCmd) => {
      this.pending.set(id, { resolve: resolveCmd, reject: rejectCmd });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  mkdirSync(opts.outDir, { recursive: true });

  const chromePath = findChrome();
  const profileDir = join(tmpdir(), `lm-shopify-thumbs-${Date.now()}`);
  mkdirSync(profileDir, { recursive: true });

  let serverProc = null;
  let chromeProc = null;
  let cdp = null;

  try {
    let targetUrl = opts.url;
    if (!targetUrl) {
      const port = await getFreePort();
      targetUrl = `http://127.0.0.1:${port}/`;
      serverProc = startNextServer(port);
      await waitForHttp(targetUrl);
    }

    const launched = await launchChromeWithCdp(chromePath, profileDir);
    chromeProc = launched.proc;
    cdp = await CdpClient.connect(launched.wsUrl);

    await cdp.send("Page.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 1000,
      deviceScaleFactor: 2,
      mobile: false,
    });

    await cdp.send("Page.navigate", { url: targetUrl });

    // Wait for page load, web fonts, and all gallery images to eagerly decode.
    const tilesRes = await cdp.send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        if (document.readyState !== "complete") {
          await new Promise((r) => window.addEventListener("load", r, { once: true }));
        }
        await document.fonts.ready;
        const imgs = Array.from(document.querySelectorAll("img"));
        for (const img of imgs) {
          img.loading = "eager";
          img.decoding = "sync";
        }
        await Promise.all(imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise((r) => {
            const done = () => r();
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
            setTimeout(done, 8000);
          });
        }));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

        const links = Array.from(document.querySelectorAll('a[href^="/cards/"]'));
        return links.map((a) => {
          const slug = a.getAttribute("href").replace(/^\\/cards\\//, "");
          const art = a.firstElementChild;
          const rect = art.getBoundingClientRect();
          return {
            slug,
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY,
            width: rect.width,
            height: rect.height,
          };
        });
      })()`,
    });

    const tiles = tilesRes.result?.value || [];
    if (tiles.length === 0) {
      throw new Error(`No card tiles found at ${targetUrl}`);
    }

    for (const tile of tiles) {
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        fromSurface: true,
        clip: {
          x: Math.round(tile.x),
          y: Math.round(tile.y),
          width: Math.round(tile.width),
          height: Math.round(tile.height),
          scale: 2,
        },
      });
      const outPath = join(opts.outDir, `${tile.slug}.png`);
      writeFileSync(outPath, Buffer.from(shot.data, "base64"));
      console.log(`Rendered ${tile.slug}.png (${Math.round(tile.width * 2)}x${Math.round(tile.height * 2)})`);
    }

    console.log(`Done: ${tiles.length} retina thumbnails written to ${opts.outDir}`);
  } finally {
    if (cdp) cdp.close();
    if (chromeProc && !chromeProc.killed) chromeProc.kill();
    if (serverProc && !serverProc.killed) serverProc.kill();
    try {
      rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // Ignore Windows temp profile lock on immediate exit
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
