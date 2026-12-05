# Raise a Glass — general recipient experience

## Direction

- **Feeling:** Warmly toasted, shared joy, appreciation
- **Character:** Intimate, luminous, convivial
- **World:** Full-bleed velvety plum-burgundy Parisian evening backdrop framed by antique gold-leaf olive and laurel sprigs (`/cards/general/raise-a-glass.webp`), featuring two hand-painted cut-crystal champagne coupe glasses (`/cards/general/raise-a-glass-coupe.webp`) brimming with pale-gold champagne
- **Reveal moment:** Activating the coupes tilts both painted glasses inward to clink together with a delicate golden chime ring and brief rising bubbles before gliding gently aside to unveil a gilded ivory celebration letter
- **Signature detail:** Mirrored hand-painted cut-crystal coupes lean inward on hover and perform a crisp clink arc before settling softly into the frame margins
- **Typography:** Cormorant Garamond and Lora via `next/font/google`

## Recipient journey

The recipient sees the two hand-painted crystal coupes poised in warm golden candlelight with live personalization overhead and no storefront chrome or instructions. Tapping or keyboard-activating the glasses brings them together in a brief toast with rising champagne bubbles and reveals selectable, scrollable DOM copy on gilded cotton stationery. Activating the discreet close button (or pressing Escape) returns the glasses to their poised state and restores focus.

Sender preview, public demo at `/cards/raise-a-glass`, and expiring private links at `/c/[token]` all share `GeneralArtCard`. Both `generalArtSlugs` and the Supabase template allowlist must include `raise-a-glass` before private creation succeeds.
