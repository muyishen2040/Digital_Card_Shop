# Architecture

## Recipient experiences and shared card creation

This repository uses Next.js App Router, React, and TypeScript to serve reusable interactive greeting cards. Every recipient route is a complete interactive scene without storefront UI or a sender customization form. The separate sender editor creates expiring private card instances.

```text
src/app/                    Next.js routes (current beta & card visualizer)
src/app/page.tsx            Minimal card-experience launcher
src/app/cards/[slug]/       Recipient-facing card routes
src/components/cards/       Independently styled card interactions
src/shopify-widget/         Standalone 18-card React mount & Next-image shim for Shopify
src/lib/cards/              Template catalog and pure personalization helpers
src/lib/shopify/            Typed Shopify catalog export helpers
src/types/                  Shared card data contracts
shopify/theme/              Version-controlled Horizon Liquid sections & cozy theme CSS
scripts/shopify/            Thumbnail renderer, card widget bundler, catalog & theme sync
public/cards/               Reviewed artwork grouped by collection
supabase/migrations/        Versioned Postgres schema migrations
docs/designs/               Current card design specifications
docs/plans/                 Active implementation plans
docs/archive/               Completed plans and earlier design records
```

The launcher groups published recipient experiences from `src/lib/cards/catalog.ts` into City Postcards, Birthday Cards and General Cards. The homepage and sender editor share collection filters; each template has one primary collection, independent occasion tags, and destination metadata when applicable. Collection browsing does not change template slugs or private-card storage. The City Postcards collection is registered through `src/lib/cards/postcards/destinations.ts`, where each city is an independent manifest entry. The [publishing guide](CITY_POSTCARDS.md) describes artwork provenance, asset integrity checks, database allowlisting and how to add another destination. Each card uses public sample personalization and owns its interaction state, animations and scoped CSS.

The retired `/create/little-sunshine` address redirects to the recipient demo to preserve existing prototype links. The public sender editor at `/create` creates expiring instances through a Turnstile-verified and rate-limited API. The private recipient route `/c/[token]` renders the same card experience with persisted content. No scheduled email delivery or checkout is implemented.

## Card-instance storage

The repository contains the **internal storage contract** (`src/lib/cards/instance-model.ts`), a **server-only Supabase REST repository** (`src/server/cards/card-instances.ts`), and versioned schema migrations in `supabase/migrations/`. The dedicated Digital Card Shop Supabase project is deployed. Apply database changes through reviewed migrations, never by exposing credentials or public database access.

The storage model binds a reusable template to a private message, a SHA-256 token digest, and explicit availability/expiration times. Supabase RLS is enabled with no public grants or policies. Internal server functions use a secret key, which may **never** be sent to the browser.

See the [database runbook](../db/README.md) for schema changes, permissions, and deployment checks.

## Card creation service boundary

The interactive card component should remain reusable when content comes from a real card instance instead of a sample.

```text
Authorized card-creation request
           |
           v
 Validate input and fulfillment authorization
           |
           v
 Store card instance + expiration + unguessable access token
           |
           v
 Return private recipient link
           |
           v
 Recipient GET /c/[token] -> server verifies token and expiration
                           -> loads safe personalization
                           -> renders existing interactive card component
```

The current public creation caller is the sender editor with server-side Turnstile and quota verification. A future verified Shopify `orders/paid` webhook will be a separate authorized caller. No client should be trusted to mark an order paid or to issue unbounded public emails.

Email delivery, scheduling and paid Shopify fulfillment are separate later integrations. Order processing requires HMAC webhook signature verification, idempotency per order, retries, and atomic inventory reservation if capacity is enforced. Recipient access already checks expiration on the server, while a separate scheduled retention job removes expired records. Never put personal notes, email addresses or tokens in analytics events, public source code or insecure query parameters.

Collection expansion should reuse this boundary. No new persistence or authorization surface is needed solely because a card belongs to a different collection.

## Target production hosting (Shopify Online Store + React Card Bundle + Supabase)

The current Next.js deployment on Vercel serves as the free beta and card-design visualizer. For commercial launch, the target production architecture runs the storefront and interactive cards directly on **Shopify Online Store (customized Horizon Liquid theme + bundled React Card Engine)** backed by **Supabase**—eliminating the need to maintain a separate custom storefront server or keep Vercel running after launch:

- **Shopify theme-as-code (`shopify/theme/`):** Custom Liquid sections (`atelier-browse-shop.liquid`, `atelier-product-studio.liquid`) and cozy stylesheet (`atelier-paperie.css`) extend Shopify's Horizon theme with centered welcome, live occasion tabs, a 4-up borderless card gallery, and a 50/50 split product studio while leveraging native Shopify Search, Cart Drawer, Checkout, accounts, and SEO.
- **Bundled 18-card React engine (`src/shopify-widget/`):** A Vite library build (`npm run shopify:build-cards`) compiles all 18 React card components (`renderRecipientCard`) into a single self-contained JS + CSS asset uploaded to Shopify's theme CDN alongside all `public/cards/` WebP assets (`snippets/lm-card-asset-map.liquid`). Product pages mount the real interactive card in the left stage, updating live as the buyer edits `To`, `From`, `Message`, and `Text Size`, and submit those values as native Shopify Line Item Properties before checkout.
- **Recipient keepsake viewer & order fulfillment (Supabase Edge Functions):** A distraction-free Shopify keepsake page (`/pages/card`) mounts the same React card bundle and loads the saved note by token from Supabase. Verified Shopify `orders/paid` webhooks (HMAC verified using Web Crypto `crypto.subtle`) persist private `card_instances` rows in Supabase, and scheduled expiration cleanup moves from Vercel Cron to **Supabase `pg_cron`**.
- **Catalog and theme synchronization:** `src/lib/cards/catalog.ts` remains the single source of truth synced into Shopify via `scripts/shopify/` (see [the Shopify runbook](SHOPIFY.md)).
