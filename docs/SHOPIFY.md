# Shopify catalog sync runbook

This repository keeps `src/lib/cards/catalog.ts` as the single source of truth for card metadata and collections, and provides two operator scripts under `scripts/shopify/` to sync the catalog into a Shopify store as digital products (`requiresShipping: false`).

## 1. One-time Shopify Dev Dashboard setup

1. In Shopify Admin, open **Settings → Apps and sales channels → Develop apps → Build apps in Dev Dashboard**.
2. Create an app (for example, `Little Moments Sync`), configure a version with App URL `https://shopify.dev/apps/default-app-home` and Admin API scopes:
   - `read_products`, `write_products`
   - `read_files`, `write_files`
   - `read_publications`, `write_publications` *(optional, for `--publish`)*
3. Click **Release**, then **Install** the app onto your store.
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

## 2. Render thumbnails and sync

Cards with layered foreground art (General and Birthday cards) use crisp 2× retina thumbnails rendered from the built gallery, while City Postcards upload both their full-resolution `front.webp` and `back.webp` directly.

```bash
npm run build
npm run shopify:render-thumbs
npm run shopify:sync -- --status DRAFT --price 0.00
```

### Useful flags

- `--dry-run` — Verify all 18 products, collections, and local images without mutating Shopify.
- `--status DRAFT|ACTIVE` — Set product status (`DRAFT` by default).
- `--price 2.99` — Update the default variant price across all synced cards.
- `--publish` — Publish synced collections and products to the Online Store channel.
- `--refresh-media` — Replace existing product media with newly rendered local assets.

Re-running `npm run shopify:sync` is idempotent: products and collections are matched by handle (`template.slug` / collection ID) and linked via the `little_moments.template_slug` product metafield.
