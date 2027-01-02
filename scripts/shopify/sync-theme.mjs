#!/usr/bin/env node
/**
 * Idempotent Shopify Online Store theme & 49-card React bundle sync.
 *
 * Syncs version-controlled Liquid snippets, sections, and boutique stylesheet from
 * `shopify/theme/`, uploads the Vite-built interactive 49-card React bundle from
 * `.shopify-cache/bundle/`, uploads all `public/cards/` WebP assets onto Shopify's
 * CDN, and generates `snippets/lm-card-asset-map.liquid`.
 *
 * Usage:
 *   npm run shopify:build-cards
 *   npm run shopify:sync-theme -- --theme "Little Moments — Atelier Preview"
 *
 * Options:
 *   --theme "<name>"   Target unpublished theme name (default: "Little Moments — Atelier Preview")
 *   --allow-main       Explicitly allow syncing to the live MAIN theme
 *   --skip-artwork     Skip uploading public/cards/**\/*.webp assets (still refreshes asset map)
 *   --dry-run          Print planned operations without mutating Shopify
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..");
const THEME_SRC = join(REPO_ROOT, "shopify", "theme");
const BUNDLE_DIR = join(REPO_ROOT, ".shopify-cache", "bundle");
const CARDS_PUBLIC_DIR = join(REPO_ROOT, "public", "cards");
const API_VERSION = "2026-01";
const DEFAULT_THEME_NAME = "Little Moments — Atelier Preview";
const MENU_HANDLE = "atelier-preview-menu";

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

function parseArgs(argv) {
  const opts = {
    themeName: DEFAULT_THEME_NAME,
    allowMain: false,
    skipArtwork: false,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--theme" && argv[i + 1]) opts.themeName = argv[++i];
    else if (arg === "--allow-main") opts.allowMain = true;
    else if (arg === "--skip-artwork") opts.skipArtwork = true;
    else if (arg === "--dry-run") opts.dryRun = true;
  }
  return opts;
}

/** Matches `toShopifyAssetFilename` in `src/shopify-widget/asset-url.ts`. */
function toShopifyAssetFilename(publicPath) {
  const normalized = publicPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const withoutPrefix = normalized.startsWith("cards/")
    ? normalized.slice("cards/".length)
    : normalized;
  const flat = withoutPrefix.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
  return `lm-card-${flat}`;
}

function walkWebpFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...walkWebpFiles(full));
    } else if (entry.name.endsWith(".webp")) {
      const rel = relative(CARDS_PUBLIC_DIR, full).replace(/\\/g, "/");
      const publicPath = `/cards/${rel}`;
      found.push({
        fullPath: full,
        publicPath,
        assetName: toShopifyAssetFilename(publicPath),
      });
    }
  }
  return found.sort((a, b) => a.publicPath.localeCompare(b.publicPath));
}

function stripJsonComment(raw) {
  return raw.replace(/^\s*\/\*[\s\S]*?\*\//, "").trim();
}

async function fetchAccessToken(domain, clientId, clientSecret) {
  const res = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!res.ok) {
    throw new Error(`Shopify token exchange failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function gql(domain, token, query, variables = {}) {
  const res = await fetch(`https://${domain}/admin/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`Shopify GraphQL HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`Shopify GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

async function upsertFiles(domain, token, themeId, files, label) {
  const data = await gql(
    domain,
    token,
    `mutation($themeId: ID!, $files: [OnlineStoreThemeFilesUpsertFileInput!]!) {
      themeFilesUpsert(themeId: $themeId, files: $files) {
        upsertedThemeFiles { filename }
        userErrors { filename field message }
      }
    }`,
    { themeId, files },
  );
  const { upsertedThemeFiles, userErrors } = data.themeFilesUpsert;
  if (userErrors?.length) {
    throw new Error(`themeFilesUpsert (${label}) failed: ${JSON.stringify(userErrors)}`);
  }
  console.log(`Synced ${label}: ${upsertedThemeFiles.length} file(s)`);
}

function injectFontsAndStylesheet(themeLiquid, existingSnippets = new Set()) {
  const fontBlock = [
    '    <link rel="icon" type="image/svg+xml" href="{{ \'lm-favicon.svg\' | asset_url }}">',
    '    <link rel="preconnect" href="https://fonts.googleapis.com">',
    '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,500;1,400;1,500&display=swap" rel="stylesheet">',
    "    <style>:root { --lm-brand-seal-url: url('{{ 'lm-brand-seal.png' | asset_url }}'); }</style>",
    "    {{ 'atelier-paperie.css' | asset_url | stylesheet_tag }}",
  ].join("\n");

  // Strip any previously injected favicon / Google Fonts / seal var / atelier-paperie.css lines for idempotency.
  let cleaned = themeLiquid
    .replace(/\s*<link rel="icon" type="image\/svg\+xml" href="\{\{\s*'lm-favicon\.svg'\s*\|\s*asset_url\s*\}\}">\s*/g, "\n")
    .replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/g, "\n")
    .replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*/g, "\n")
    .replace(/\s*<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+" rel="stylesheet">\s*/g, "\n")
    .replace(/\s*<style>:root \{ --lm-brand-seal-url:[^<]+<\/style>\s*/g, "\n")
    .replace(/\s*\{\{\s*'atelier-paperie\.css'\s*\|\s*asset_url\s*\|\s*stylesheet_tag\s*\}\}\s*/g, "\n");

  // Guard against missing Horizon quick-add snippet renders that print Liquid errors below the footer.
  const guardedSnippets = ["quick-add-form", "quick-add-modal"];
  for (const snippetName of guardedSnippets) {
    const filename = `snippets/${snippetName}.liquid`;
    if (!existingSnippets.has(filename)) {
      const renderRe = new RegExp(`\\{%-?\\s*render\\s+['"]${snippetName}['"][^%]*-?%\\}`, "g");
      if (renderRe.test(cleaned)) {
        console.log(`Removed missing snippet render from layout/theme.liquid: ${filename}`);
        cleaned = cleaned.replace(renderRe, "");
      }
    }
  }

  return cleaned.replace(
    "{%- render 'color-palette' -%}",
    `{%- render 'color-palette' -%}\n${fontBlock}`,
  );
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const env = loadEnvLocal();

  const bundleJsPath = join(BUNDLE_DIR, "little-moments-cards.js");
  const bundleCssPath = join(BUNDLE_DIR, "little-moments-cards.css");
  if (!existsSync(bundleJsPath) || !existsSync(bundleCssPath)) {
    throw new Error(
      "Card widget bundle missing. Run `npm run shopify:build-cards` before syncing the theme.",
    );
  }

  const artworks = walkWebpFiles(CARDS_PUBLIC_DIR);
  console.log(`Found ${artworks.length} card WebP artwork asset(s) in public/cards/.`);

  if (opts.dryRun) {
    console.log("Dry run complete. Planned target theme:", opts.themeName);
    console.log("Artwork assets:", artworks.map((a) => `${a.publicPath} -> assets/${a.assetName}`).join("\n"));
    return;
  }

  const domain = env.SHOPIFY_STORE_DOMAIN;
  const clientId = env.SHOPIFY_CLIENT_ID;
  const clientSecret = env.SHOPIFY_CLIENT_SECRET;
  if (!domain || !clientId || !clientSecret) {
    throw new Error("Missing SHOPIFY_STORE_DOMAIN, SHOPIFY_CLIENT_ID, or SHOPIFY_CLIENT_SECRET in .env.local.");
  }

  const token = await fetchAccessToken(domain, clientId, clientSecret);

  // 1. Locate target theme (or duplicate MAIN into an unpublished preview copy)
  const themesData = await gql(domain, token, `{ themes(first: 20) { nodes { id name role processing } } }`);
  const themes = themesData.themes.nodes;
  const mainTheme = themes.find((t) => t.role === "MAIN");
  if (!mainTheme) throw new Error("Could not find MAIN theme on store.");

  let targetTheme = themes.find((t) => t.name === opts.themeName);
  if (!targetTheme) {
    console.log(`Creating unpublished copy "${opts.themeName}" from MAIN theme "${mainTheme.name}"...`);
    const dup = await gql(
      domain,
      token,
      `mutation($id: ID!, $name: String!) {
        themeDuplicate(id: $id, name: $name) {
          newTheme { id name role processing }
          userErrors { field message }
        }
      }`,
      { id: mainTheme.id, name: opts.themeName },
    );
    if (dup.themeDuplicate.userErrors?.length) {
      throw new Error(`themeDuplicate failed: ${JSON.stringify(dup.themeDuplicate.userErrors)}`);
    }
    targetTheme = dup.themeDuplicate.newTheme;
    for (let i = 0; i < 20 && targetTheme.processing; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const check = await gql(domain, token, `query($id: ID!) { theme(id: $id) { id name role processing } }`, {
        id: targetTheme.id,
      });
      targetTheme = check.theme;
    }
  }

  if (targetTheme.role === "MAIN" && !opts.allowMain) {
    throw new Error(
      `Refusing to overwrite live MAIN theme "${targetTheme.name}" without --allow-main.`,
    );
  }

  console.log(`Target theme: ${targetTheme.name} (${targetTheme.id}, role=${targetTheme.role})`);

  // 2. Ensure dedicated preview navigation menu stays up to date
  const navData = await gql(
    domain,
    token,
    `{
      menus(first: 20) { nodes { id handle title } }
    }`,
  );
  const desiredItems = [
    { title: "Browse cards", type: "HTTP", url: "/#lm-catalog" },
    { title: "How it works", type: "HTTP", url: "/#lm-how-it-works" },
    { title: "What they receive", type: "HTTP", url: "/#lm-receiver" },
    { title: "Request a card", type: "HTTP", url: "/#lm-request-card" },
    { title: "Feedback", type: "HTTP", url: "/#lm-feedback" },
  ];

  const existingMenu = navData.menus.nodes.find((m) => m.handle === MENU_HANDLE);
  if (!existingMenu) {
    const createdMenu = await gql(
      domain,
      token,
      `mutation($title: String!, $handle: String!, $items: [MenuItemCreateInput!]!) {
        menuCreate(title: $title, handle: $handle, items: $items) {
          menu { id handle }
          userErrors { field message }
        }
      }`,
      { title: "Atelier Preview Menu", handle: MENU_HANDLE, items: desiredItems },
    );
    if (createdMenu.menuCreate.userErrors?.length) {
      throw new Error(`menuCreate failed: ${JSON.stringify(createdMenu.menuCreate.userErrors)}`);
    }
    console.log(`Created navigation menu: ${MENU_HANDLE}`);
  } else {
    const updMenu = await gql(
      domain,
      token,
      `mutation($id: ID!, $title: String!, $handle: String!, $items: [MenuItemUpdateInput!]!) {
        menuUpdate(id: $id, title: $title, handle: $handle, items: $items) {
          menu { id handle }
          userErrors { field message }
        }
      }`,
      { id: existingMenu.id, title: "Atelier Preview Menu", handle: MENU_HANDLE, items: desiredItems },
    );
    if (updMenu.menuUpdate.userErrors?.length) {
      throw new Error(`menuUpdate failed: ${JSON.stringify(updMenu.menuUpdate.userErrors)}`);
    }
    console.log(`Updated navigation menu: ${MENU_HANDLE}`);
  }

  // 3. Upload card artwork WebPs to Shopify CDN theme assets (batched)
  if (!opts.skipArtwork) {
    const BATCH_SIZE = 5;
    for (let i = 0; i < artworks.length; i += BATCH_SIZE) {
      const slice = artworks.slice(i, i + BATCH_SIZE);
      const files = slice.map((art) => ({
        filename: `assets/${art.assetName}`,
        body: {
          type: "BASE64",
          value: readFileSync(art.fullPath).toString("base64"),
        },
      }));
      await upsertFiles(
        domain,
        token,
        targetTheme.id,
        files,
        `artwork batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(artworks.length / BATCH_SIZE)}`,
      );
    }
  } else {
    console.log("Skipping artwork WebP upload (--skip-artwork).");
  }

  // 4. Generate `snippets/lm-card-asset-map.liquid` mapping every `/cards/...` path to Shopify CDN asset_url
  const assetMapEntries = artworks
    .map((art) => `    ${JSON.stringify(art.publicPath)}: {{ '${art.assetName}' | asset_url | json }}`)
    .join(",\n");
  const assetMapLiquid = `<script>
  window.__LM_CARD_ASSETS__ = {
${assetMapEntries}
  };
</script>
`;

  // 5. Read base Horizon JSON/Liquid files from MAIN theme + check optional quick-add snippets on target theme
  const baseFilesData = await gql(
    domain,
    token,
    `query($mainId: ID!, $targetId: ID!, $baseFilenames: [String!], $snippetFilenames: [String!]) {
      mainTheme: theme(id: $mainId) {
        files(filenames: $baseFilenames, first: 10) {
          nodes { filename body { ... on OnlineStoreThemeFileBodyText { content } } }
        }
      }
      targetTheme: theme(id: $targetId) {
        files(filenames: $snippetFilenames, first: 10) {
          nodes { filename }
        }
      }
    }`,
    {
      mainId: mainTheme.id,
      targetId: targetTheme.id,
      baseFilenames: [
        "config/settings_data.json",
        "layout/theme.liquid",
        "sections/header-group.json",
        "sections/footer-group.json",
      ],
      snippetFilenames: [
        "snippets/quick-add-form.liquid",
        "snippets/quick-add-modal.liquid",
      ],
    },
  );
  const baseByName = Object.fromEntries(
    baseFilesData.mainTheme.files.nodes.map((n) => [n.filename, n.body.content]),
  );
  const existingTargetSnippets = new Set(
    baseFilesData.targetTheme.files.nodes.map((n) => n.filename),
  );

  // Patch config/settings_data.json (WCAG AA warm cream palette)
  const settingsData = JSON.parse(stripJsonComment(baseByName["config/settings_data.json"]));
  settingsData.current.color_palette = {
    background: "#f6efe7",
    foreground: "#29211d",
    color1: "#574a42",
    color2: "#ede3d8",
  };
  settingsData.current.type_size_paragraph = "16";
  settingsData.current.button_border_radius_primary = 40;
  settingsData.current.button_border_radius_secondary = 40;
  settingsData.current.card_corner_radius = 16;
  settingsData.current.inputs_border_radius = 12;
  settingsData.current.page_width = "normal";
  settingsData.current.auto_open_cart_drawer = true;

  // Patch layout/theme.liquid (fonts, stylesheet, and guard missing quick-add snippets)
  const updatedThemeLiquid = injectFontsAndStylesheet(
    baseByName["layout/theme.liquid"],
    existingTargetSnippets,
  );

  // Patch sections/header-group.json (remove announcement bar, center primary menu)
  const headerGroupOrig = JSON.parse(stripJsonComment(baseByName["sections/header-group.json"]));
  const headerSection = headerGroupOrig.sections.header_section;
  headerSection.blocks["header-menu"].settings.menu = MENU_HANDLE;
  headerSection.blocks["header-menu"].settings.type_font_primary_size = "1rem";
  headerSection.settings.logo_position = "left";
  headerSection.settings.menu_position = "center";
  headerSection.settings.section_height = "standard";
  headerSection.settings.show_country = false;
  headerSection.settings.show_language = false;
  headerSection.settings.divider_width = 1;
  headerSection.settings.background_color_top = "#f6efe7";
  const cleanHeaderGroup = {
    type: "header",
    name: "t:names.header",
    sections: { header_section: headerSection },
    order: ["header_section"],
  };

  // Patch sections/footer-group.json (warm linen #ede3d8, clean copy, no social links, no Powered by Shopify)
  const footerGroup = JSON.parse(stripJsonComment(baseByName["sections/footer-group.json"]));
  if (footerGroup.sections?.footer_m9NzUG) {
    const mainFooter = footerGroup.sections.footer_m9NzUG;
    if (mainFooter.blocks?.group_H6VpwJ?.blocks?.text_LWt8Pz?.settings) {
      mainFooter.blocks.group_H6VpwJ.blocks.text_LWt8Pz.settings.text = "<h2>New card alerts</h2>";
      mainFooter.blocks.group_H6VpwJ.blocks.text_LWt8Pz.settings.type_preset = "h3";
    }
    if (mainFooter.blocks?.group_H6VpwJ?.blocks?.text_f9CFLH?.settings) {
      mainFooter.blocks.group_H6VpwJ.blocks.text_f9CFLH.settings.text =
        "<p>Get an email when we add new card sets.</p>";
    }
    mainFooter.settings.background_color = "#ede3d8";
    mainFooter.settings["padding-block-start"] = 48;
    mainFooter.settings["padding-block-end"] = 40;
  }
  if (footerGroup.sections?.footer_utilities_jLGE8U) {
    const utilFooter = footerGroup.sections.footer_utilities_jLGE8U;
    utilFooter.settings.background_color = "#ede3d8";
    if (utilFooter.blocks?.footer_copyright_jweRK8?.settings) {
      utilFooter.blocks.footer_copyright_jweRK8.settings.show_powered_by = false;
    }
    if (utilFooter.blocks?.social_links_Ew63Kq) {
      utilFooter.blocks.social_links_Ew63Kq.settings = {
        facebook_url: "",
        instagram_url: "",
        youtube_url: "",
        tiktok_url: "",
        twitter_url: "",
      };
    }
  }

  // Templates: storefront homepage, reusable collection grid, and product studio
  const indexTemplate = {
    sections: {
      atelier_browse: {
        type: "atelier-browse-shop",
        settings: {},
      },
    },
    order: ["atelier_browse"],
  };

  const collectionTemplate = {
    sections: {
      atelier_collection: {
        type: "atelier-collection-grid",
        settings: {},
      },
    },
    order: ["atelier_collection"],
  };

  const productTemplate = {
    sections: {
      atelier_studio: {
        type: "atelier-product-studio",
        settings: {},
      },
    },
    order: ["atelier_studio"],
  };

  // 6. Upsert bundle assets + snippets + sections first, then templates
  await upsertFiles(
    domain,
    token,
    targetTheme.id,
    [
      {
        filename: "assets/little-moments-cards.js",
        body: { type: "TEXT", value: readFileSync(bundleJsPath, "utf8") },
      },
      {
        filename: "assets/little-moments-cards.css",
        body: { type: "TEXT", value: readFileSync(bundleCssPath, "utf8") },
      },
      {
        filename: "snippets/lm-card-asset-map.liquid",
        body: { type: "TEXT", value: assetMapLiquid },
      },
      {
        filename: "snippets/lm-card-tile.liquid",
        body: {
          type: "TEXT",
          value: readFileSync(join(THEME_SRC, "snippets", "lm-card-tile.liquid"), "utf8"),
        },
      },
      {
        filename: "assets/lm-favicon.svg",
        body: { type: "TEXT", value: readFileSync(join(THEME_SRC, "assets", "lm-favicon.svg"), "utf8") },
      },
      {
        filename: "assets/lm-envelope-sealed.webp",
        body: {
          type: "BASE64",
          value: readFileSync(join(REPO_ROOT, "public", "email", "envelope-sealed-cutout.webp")).toString("base64"),
        },
      },
      {
        filename: "assets/lm-envelope-sealed.jpg",
        body: {
          type: "BASE64",
          value: readFileSync(join(REPO_ROOT, "public", "email", "envelope-sealed.jpg")).toString("base64"),
        },
      },
      {
        filename: "assets/lm-envelope-opened.jpg",
        body: {
          type: "BASE64",
          value: readFileSync(join(REPO_ROOT, "public", "email", "envelope-opened.jpg")).toString("base64"),
        },
      },
      {
        filename: "assets/lm-brand-seal.png",
        body: {
          type: "BASE64",
          value: readFileSync(join(REPO_ROOT, "public", "email", "brand-seal.png")).toString("base64"),
        },
      },
      {
        filename: "assets/atelier-paperie.css",
        body: { type: "TEXT", value: readFileSync(join(THEME_SRC, "assets", "atelier-paperie.css"), "utf8") },
      },
      {
        filename: "sections/atelier-browse-shop.liquid",
        body: {
          type: "TEXT",
          value: readFileSync(join(THEME_SRC, "sections", "atelier-browse-shop.liquid"), "utf8"),
        },
      },
      {
        filename: "sections/atelier-collection-grid.liquid",
        body: {
          type: "TEXT",
          value: readFileSync(join(THEME_SRC, "sections", "atelier-collection-grid.liquid"), "utf8"),
        },
      },
      {
        filename: "sections/atelier-product-studio.liquid",
        body: {
          type: "TEXT",
          value: readFileSync(join(THEME_SRC, "sections", "atelier-product-studio.liquid"), "utf8"),
        },
      },
      {
        filename: "config/settings_data.json",
        body: { type: "TEXT", value: JSON.stringify(settingsData, null, 2) },
      },
      {
        filename: "layout/theme.liquid",
        body: { type: "TEXT", value: updatedThemeLiquid },
      },
      {
        filename: "layout/keepsake.liquid",
        body: {
          type: "TEXT",
          value: readFileSync(join(THEME_SRC, "layout", "keepsake.liquid"), "utf8"),
        },
      },
      {
        filename: "sections/header-group.json",
        body: { type: "TEXT", value: JSON.stringify(cleanHeaderGroup, null, 2) },
      },
      {
        filename: "sections/footer-group.json",
        body: { type: "TEXT", value: JSON.stringify(footerGroup, null, 2) },
      },
    ],
    "theme assets, snippets, sections & settings",
  );

  await upsertFiles(
    domain,
    token,
    targetTheme.id,
    [
      { filename: "templates/index.json", body: { type: "TEXT", value: JSON.stringify(indexTemplate, null, 2) } },
      {
        filename: "templates/collection.json",
        body: { type: "TEXT", value: JSON.stringify(collectionTemplate, null, 2) },
      },
      { filename: "templates/product.json", body: { type: "TEXT", value: JSON.stringify(productTemplate, null, 2) } },
      {
        filename: "templates/page.keepsake.liquid",
        body: {
          type: "TEXT",
          value: readFileSync(join(THEME_SRC, "templates", "page.keepsake.liquid"), "utf8"),
        },
      },
    ],
    "theme templates",
  );

  // 7. Ensure distraction-free `/pages/card` keepsake page exists on Online Store
  const pagesData = await gql(
    domain,
    token,
    `{ pages(first: 25) { nodes { id handle title templateSuffix isPublished } } }`,
  );
  const existingCardPage = pagesData.pages.nodes.find((p) => p.handle === "card");
  if (!existingCardPage) {
    const createdPage = await gql(
      domain,
      token,
      `mutation($page: PageCreateInput!) {
        pageCreate(page: $page) {
          page { id handle templateSuffix isPublished }
          userErrors { field message }
        }
      }`,
      {
        page: {
          title: "Your Keepsake Card",
          handle: "card",
          body: "<p>Opening your Little Moments keepsake card...</p>",
          isPublished: true,
          templateSuffix: "keepsake",
        },
      },
    );
    if (createdPage.pageCreate.userErrors?.length) {
      throw new Error(`pageCreate (/pages/card) failed: ${JSON.stringify(createdPage.pageCreate.userErrors)}`);
    }
    console.log("Created Online Store page: /pages/card (template=page.keepsake)");
  } else if (existingCardPage.templateSuffix !== "keepsake" || !existingCardPage.isPublished) {
    const updatedPage = await gql(
      domain,
      token,
      `mutation($id: ID!, $page: PageUpdateInput!) {
        pageUpdate(id: $id, page: $page) {
          page { id handle templateSuffix isPublished }
          userErrors { field message }
        }
      }`,
      {
        id: existingCardPage.id,
        page: {
          isPublished: true,
          templateSuffix: "keepsake",
        },
      },
    );
    if (updatedPage.pageUpdate.userErrors?.length) {
      throw new Error(`pageUpdate (/pages/card) failed: ${JSON.stringify(updatedPage.pageUpdate.userErrors)}`);
    }
    console.log("Updated Online Store page: /pages/card (template=page.keepsake)");
  } else {
    console.log("Verified Online Store page: /pages/card (template=page.keepsake)");
  }

  const numericId = targetTheme.id.split("/").pop();
  console.log(`\nTheme sync complete!`);
  console.log(`Preview: https://${domain}/?preview_theme_id=${numericId}`);
  console.log(`Editor:  https://admin.shopify.com/store/${domain.replace(".myshopify.com", "")}/themes/${numericId}/editor`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
