# Shopify catalog & theme runbook

This repository keeps `src/lib/cards/catalog.ts` as the single source of truth for card metadata and collections, and provides operator scripts under `scripts/shopify/` to sync both the **digital product catalog** and the **customized Horizon theme + 18-card interactive React bundle** into Shopify.

## 1. One-time Shopify Dev Dashboard setup

1. In Shopify Admin, open **Settings → Apps and sales channels → Develop apps → Build apps in Dev Dashboard**.
2. Create an app (for example, `Little Moments Sync`), configure a version with App URL `https://shopify.dev/apps/default-app-home` and Admin API scopes:
   - `read_products`, `write_products`
   - `read_files`, `write_files`
   - `read_publications`, `write_publications`
   - `read_themes`, `write_themes`
   - `read_online_store_navigation`, `write_online_store_navigation`
   - `read_online_store_pages`, `write_online_store_pages`
   - `read_metaobjects`, `write_metaobjects` *(optional)*
3. Click **Release**, then **Install** (or approve updated permissions in Shopify Admin → Settings → Apps).
4. Copy **Client ID**, **Secret**, and your `.myshopify.com` store hostname into local `.env.local` (gitignored, never committed):

```env
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_CLIENT_ID=your_client_id
SHOPIFY_CLIENT_SECRET=your_client_secret
# Optional: adds a live preview link inside each Shopify product description.
SHOPIFY_PREVIEW_APP_URL=https://your-app.vercel.app
# Optional: custom local Chrome/Edge binary path for thumbnail rendering if auto-detection fails.
CHROME_PATH=
```

## 2. Render thumbnails and sync catalog

General and Birthday cards upload crisp 2× retina thumbnails rendered from the built gallery, while City Postcards upload both their full-resolution `front.webp` and `back.webp` directly (`1086×1448`, 3:4 portrait).

```bash
npm run build
npm run shopify:render-thumbs
npm run shopify:sync -- --status ACTIVE --price 0.00 --publish
```

### Catalog sync flags

- `--dry-run` — Verify all 18 products, collections, and local images without mutating Shopify.
- `--status DRAFT|ACTIVE` — Set product status (`DRAFT` by default).
- `--price 2.99` — Update the default variant price across all synced cards.
- `--publish` — Publish synced collections and products to the Online Store channel.
- `--refresh-media` — Replace existing product media with newly rendered local assets.

## 3. Build interactive 18-card React bundle and sync theme

The product personalization studio mounts all 18 interactive React card components (`src/components/cards/RecipientCard.tsx`) inside a standalone Vite asset bundle (`little-moments-cards.js` and `little-moments-cards.css`), backed by all `public/cards/` WebP artwork uploaded to Shopify's theme CDN and mapped via `snippets/lm-card-asset-map.liquid`.

```bash
npm run shopify:build-cards
npm run shopify:sync-theme -- --theme "Little Moments — Atelier Preview"
```

### Theme sync flags

- `--theme "<name>"` — Target an unpublished theme by name (creates a duplicate of the `MAIN` theme automatically if it does not exist; never overwrites `MAIN` unless `--allow-main` is explicitly passed).
- `--skip-artwork` — Skip re-uploading `public/cards/**/*.webp` theme assets when only Liquid/CSS/JS changed.
- `--dry-run` — Print the planned theme file upserts without mutating Shopify.

Re-running both `shopify:sync` and `shopify:sync-theme` is idempotent.
