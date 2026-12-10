# Product brief

## Vision

Little moments is a free-to-use, mobile-first collection of interactive digital greeting cards for meaningful tiny surprises. Rather than delivering a static image, each design opens as a personalized webpage with a tactile, purposeful interaction. The emotional experience of receiving a card comes first.

## Current product

A sender can browse existing designs by collection, personalize recipient and sender names, a message and text size, create a private expiring link after Cloudflare Turnstile verification, and share it. The recipient can open the link without an account. The Next.js application uses Supabase for private card instances and Vercel for deployment. See [the roadmap](ROADMAP.md) for what is verified and what remains to be tested.

The experience is free and does not require a purchase. Email delivery, scheduling, checkout, subscriptions and marketing integrations are not part of the current flow. Do not implement mock commerce to demonstrate new cards.

## Collection strategy

Organize the gallery around recognizable groups of designs rather than a flat list of unrelated cards. A collection provides an emotional or visual promise; an occasion helps a sender find the right card; a design is the actual reusable template. A card instance is a separate, private personalized copy of a design.

| Primary collection | Promise | Examples | Direction |
| --- | --- | --- | --- |
| City Postcards | Send a small, beautiful memory of a place. | Landmark, streetscape and waterfront postcards | First expansion; one consistent editorial postcard family |
| Birthday Cards | Celebrate someone's birthday with a joyful personal reveal. | Make a Wish; future distinct birthday concepts | Expand after the postcard foundation |
| General Cards | Send a meaningful note without needing a special occasion. | A Little Sunshine, Under the Same Sky; future gratitude and everyday greetings | Preserve and improve existing designs |

Additional collections (seasonal holidays, milestones, or others) can be considered after the initial three are useful. Do not create empty categories merely to fill a navigation menu.

A design has one primary collection and may later carry optional occasion tags (e.g. friendship, encouragement, gratitude, birthday), so discovery does not require duplicated templates. A city postcard is suitable for multiple occasions. Destination metadata (city, country/region) belongs to the postcard design, not the user's private message. Country/region is optional grouping metadata, not an assertion that city and country are interchangeable.

### First focus: City Postcards

Build a coherent, collectible series inspired by editorial travel photography and handmade paper illustration. Each destination uses a hero photograph, a complementary illustrated scene on the front, and a distinct illustrated paper reverse. The recipient turns the card over to reveal a real, personalized message. The front and back should feel like two sides of one physical postcard.

The series should share a repeatable artwork-production recipe, layout rules, typography and accessible flip interaction. Each city brings its own visual identity through carefully selected landmarks, palette and source images rather than custom animation code.

The reusable postcard renderer supports destination-specific artwork and shared personalization. Every destination has independent artwork, source-rights and usability checks, even when several destinations are published together in one pull request. See the [City Postcards publishing guide](CITY_POSTCARDS.md).

### Product and engineering boundaries

- Keep the existing card experiences and their private links compatible.
- Reuse the existing sender, private-link, quota and expiration flow. A collection is discovery metadata, not a different storage or fulfillment system.
- Keep the recipient experience immersive: no storefront chrome, tutorials or unrelated controls on a received card.
- Within the postcard family, consistency of interaction is intentional. Other collections may use genuinely different mechanics.
- Keep personalization separate from artwork. Do not bake names, private messages or sender signatures into generated assets.
- New concepts require an approved [card design specification](designs/README.md) and mobile accessibility review before implementation. Follow [the card design quality guide](CARD_DESIGN_QUALITY.md); use existing cards as examples of craft and verification, not interactions to copy.

## Future user journey

A sender browses designs by collection and occasion on a custom Shopify storefront, personalizes the note and text size with a live interactive preview **before checkout**, completes checkout through Shopify, and receives an expiring private `/c/[token]` link to share (or schedule via transactional delivery). A recipient's address does not imply permission to send marketing. Expiration must be enforced by access control, with eventual deletion for retention. Pricing tiers (paid-only with free interactive previews vs. freemium) and paid link retention durations remain open decisions to finalize before commercial launch.

## Platform and planned integrations

- **Current beta host (Vercel / Next.js):** Serves the prototype card visualizer, free beta creation flow, and recipient routes while Shopify storefront fulfillment is completed.
- **Target storefront & host (Shopify Online Store + Bundled React Card Engine):** Customized Horizon Liquid theme hosting the cozy 4-up card gallery, 50/50 interactive product personalization studio (mounting all 18 React card components), native Shopify Cart/Checkout, and distraction-free recipient keepsake page (`/pages/card`)—allowing Vercel to be retired once launched.
- **Supabase:** Private card instances, hashed bearer tokens, RLS-protected storage, Edge Functions for HMAC-verified Shopify `orders/paid` webhooks & card reads, and scheduled expiration cleanup (`pg_cron`).
- **Resend (or equivalent):** Transactional email delivery of purchased private links and future scheduled sending.
- **Klaviyo (optional later):** Consented customer lifecycle and recommendation experiments via Shopify integration.

Use budget limits as guardrails; do not assume a fixed number of deployed pages is inventory. Scheduling and inventory must be race-safe when introduced.
