# Starlight Globe — birthday recipient experience

## Direction

- **Feeling:** Enchanted, wished well, wrapped in quiet birthday magic
- **Character:** Luminous, keepsake, dreamy
- **World:** Antique glass keepsake dome resting on a carved walnut-and-brass pedestal on a twilight windowsill, enclosing a golden crescent moon, twinkling stars, and glowing miniature birthday candles on a painted cloud beneath a starry indigo sky (`/cards/birthday/starlight-globe.webp`)
- **Reveal moment:** Activating the glass dome gives the globe a gentle tactile shake, swirling a live snowstorm of shimmering golden starlight flakes strictly inside the circular glass sphere while lighting up the midnight-indigo birthday wish card above
- **Signature detail:** Swirling golden starlight dust remains confined cleanly inside the curved glass dome (paused under `prefers-reduced-motion`)
- **Typography:** Fraunces and Lora via `next/font/google`

## Recipient journey

The recipient sees the antique starlight dome on the wooden sill with live italic personalization and no storefront chrome. Tapping or keyboard-activating the globe shakes it gently, swirls golden starlight dust inside the glass, and illuminates selectable, scrollable DOM copy in the starry sky above with no decorative uppercase subtitles. Activating the close control (or pressing Escape) settles the dome and restores focus.

Sender preview, public demo at `/cards/starlight-globe`, and private links all share `BirthdayArtCard`. Both `birthdayArtSlugs` and the Supabase template allowlist must include `starlight-globe` before private creation succeeds.
