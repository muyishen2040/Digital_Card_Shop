# Festive Cracker — birthday recipient experience

## Direction

- **Feeling:** Surprised, playful, cheered on
- **Character:** Jewel-toned, celebratory, crisp
- **World:** Overhead marbled forest-emerald and antique-gold British party cracker tied with crimson-terracotta silk bows resting on warm cream parchment dusted with gold stars (`/cards/birthday/festive-cracker.webp` cover, `/cards/birthday/festive-cracker-bg.webp` parchment backdrop, `/cards/birthday/festive-cracker-left.webp` and `/cards/birthday/festive-cracker-right.webp` pull-apart halves)
- **Reveal moment:** Activating the cracker snaps both marbled halves apart left and right with a celebratory puff of gold, emerald, and terracotta tissue confetti, revealing a deep forest-emerald and gold-foil birthday fortune scroll
- **Signature detail:** Both pulled-apart cracker ends remain resting playfully at the lower edges framing the emerald fortune card
- **Typography:** Fraunces and Lora via `next/font/google`

## Recipient journey

The recipient sees the horizontal marbled emerald cracker with live italic personalization and no storefront chrome. Tapping or keyboard-activating the cracker pulls both halves apart, bursts brief confetti, and unveils selectable, scrollable DOM copy on gilded emerald cardstock with no decorative uppercase subtitles. Activating the close control (or pressing Escape) resets the cracker and restores focus.

Sender preview, public demo at `/cards/festive-cracker`, and private links all share `BirthdayArtCard`. Both `birthdayArtSlugs` and the Supabase template allowlist must include `festive-cracker` before private creation succeeds.
