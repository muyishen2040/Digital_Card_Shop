# Shopify catalog & theme runbook

This repository keeps `src/lib/cards/catalog.ts` as the single source of truth for card metadata and collections, and provides operator scripts under `scripts/shopify/` to sync both the **digital product catalog** and the **customized Horizon theme + interactive React card bundle** into Shopify.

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

- `--dry-run` — Verify all catalog products, collections, and local images without mutating Shopify.
- `--status DRAFT|ACTIVE` — Set product status (`DRAFT` by default).
- `--price 2.99` — Update the default variant price across all synced cards.
- `--publish` — Publish synced collections and products to the Online Store channel.
- `--refresh-media` — Replace existing product media with newly rendered local assets.

## 3. Build interactive React card bundle and sync theme

The product personalization studio and keepsake viewer mount all interactive React card components (`src/components/cards/RecipientCard.tsx`) inside a standalone Vite asset bundle (`little-moments-cards.js` and `little-moments-cards.css`), backed by all `public/cards/` WebP artwork uploaded to Shopify's theme CDN and mapped via `snippets/lm-card-asset-map.liquid`.

```bash
npm run shopify:build-cards
npm run shopify:sync-theme -- --theme "Little Moments — Atelier Preview"
```

### Theme sync flags

- `--theme "<name>"` — Target an unpublished theme by name (creates a duplicate of the `MAIN` theme automatically if it does not exist; never overwrites `MAIN` unless `--allow-main` is explicitly passed).
- `--skip-artwork` — Skip re-uploading `public/cards/**/*.webp` theme assets when only Liquid/CSS/JS changed.
- `--dry-run` — Print the planned theme file upserts without mutating Shopify.

Re-running both `shopify:sync` and `shopify:sync-theme` is idempotent.

## 4. Distraction-free keepsake viewer & order fulfillment

Paid orders are fulfilled directly into Supabase without requiring a separate Vercel runtime:

- **Shopify keepsake route (`/pages/card`):** Uses `layout/keepsake.liquid` and `templates/page.keepsake.liquid` to render a full-viewport card with zero storefront chrome, `noindex/nofollow`, and `Referrer-Policy: no-referrer`. Recipients open `/pages/card#<43-char-token>` (tokens stay in the URL fragment and are sent via HTTPS `POST` to Supabase `get-card`). Demo verification is available at `/pages/card#demo=<template-slug>`.
- **Supabase Edge Functions (`supabase/functions/`):**
  - `get-card`: Accepts `POST { "token": "..." }`, validates format, hashes with SHA-256, checks `available_at <= now() < expires_at`, and returns safe personalization JSON (uniform `404` for invalid/expired tokens).
  - `shopify-order-paid`: Verifies `X-Shopify-Hmac-Sha256` against `SHOPIFY_WEBHOOK_SECRET`, enforces idempotency per `(shopify_order_id, line_item_id, item_index)` via `public.shopify_order_cards`, inserts private `card_instances` rows (365-day retention, hash-only token storage), and delivers Option B emails via Resend when `RESEND_API_KEY` and `KEEPSAKE_FROM_EMAIL` are set: a direct gift invitation to the optional `Recipient Email` (with `From: "<Sender> via little moments"` and `Reply-To` set to the buyer, guarded against third-party spam on `$0` orders unless `ALLOW_FREE_RECIPIENT_EMAIL=true`) plus a buyer confirmation copy containing the private link(s).
- **One-time Shopify Admin webhook setup:**
  1. In Shopify Admin, open **Settings → Notifications → Webhooks → Create webhook**.
  2. Event: **Order payment (`orders/paid`)**, Format: **JSON**, URL: `https://<project-ref>.supabase.co/functions/v1/shopify-order-paid`.
  3. Copy the signing secret displayed by Shopify and store it as the `SHOPIFY_WEBHOOK_SECRET` Supabase Edge Function secret.
  4. *(Optional)* Set `RESEND_API_KEY`, `KEEPSAKE_FROM_EMAIL`, `STOREFRONT_BASE_URL`, and `ALLOWED_ORIGINS` as Supabase Edge Function secrets for automated buyer delivery emails and custom storefront domains.
- **Scheduled expiry cleanup:** Apply `supabase/migrations/20261211153100_schedule_expired_card_cleanup.sql` to run daily expired-card cleanup in Postgres via `pg_cron`.
