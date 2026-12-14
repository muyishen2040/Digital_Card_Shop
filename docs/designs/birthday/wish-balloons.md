# Wish Balloons — birthday recipient experience

## Direction

- **Feeling:** Uplifted, joyful, light-hearted
- **Character:** Airy, golden-hour, painterly
- **World:** Pastel periwinkle, rose, and apricot-peach sunset sky above quiet painted rooftops (`/cards/birthday/wish-balloons.webp` cover, `/cards/birthday/wish-balloons-sky.webp` clean golden-hour sky backdrop) with five matte-painted balloons tied in a ribboned bouquet (`/cards/birthday/wish-balloons-prop.webp`)
- **Reveal moment:** Activating the ribbon knot releases the painted balloon cluster upward into the golden-hour sky, smoothly lifting a soft sunset-blush vellum wish card into view above the rooftops
- **Signature detail:** The gently swaying matte gouache balloons remain floating in the upper sky above the rose-tinted vellum note
- **Typography:** Fraunces and Lora via `next/font/google`

## Recipient journey

The recipient sees the matte-painted balloon bouquet gently swaying above painted rooftops with live italic personalization and no storefront chrome. Tapping or keyboard-activating the bouquet floats the balloons skyward and raises selectable, scrollable DOM copy on translucent sunset-blush vellum with no decorative uppercase subtitles. Activating the close control (or pressing Escape) lowers the balloons and restores focus.

Sender preview, public demo at `/cards/wish-balloons`, and private links all share `BirthdayArtCard`. Both `birthdayArtSlugs` and the Supabase template allowlist must include `wish-balloons` before private creation succeeds.
