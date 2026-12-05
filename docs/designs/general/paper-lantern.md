# Paper Lantern — general recipient experience

## Direction

- **Feeling:** Hopeful, uplifted, quietly cheered on
- **Character:** Luminous, serene, poetic
- **World:** Full-bleed twilight indigo-to-persimmon gouache sky above misty dusk hills (`/cards/general/paper-lantern.webp`) paired with a hand-painted translucent washi sky lantern sprite (`/cards/general/paper-lantern-prop.webp`) featuring fibrous rice-paper brushwork, bamboo ribs, wood burner ring, and red-gold tassel
- **Reveal moment:** Activating the lantern kindles its warm honey-gold inner glow, releases a brief trail of drifting embers, and floats the painted lantern upward into the starry sky as a warm mulberry-paper letter settles over the dusk horizon
- **Signature detail:** The glowing lantern remains aloft in the upper sky and a discreet dusk close disc calls it gently back down
- **Typography:** Cormorant Garamond and Lora via `next/font/google`

## Recipient journey

The recipient sees the hand-painted rice-paper lantern suspended against the twilight sky with live italic personalization beneath it and no storefront chrome or instructions. Tapping or keyboard-activating the lantern kindles its inner halo and glides it upward into the starry upper sky, revealing selectable, scrollable DOM copy on warm translucent rice-paper stationery with no decorative uppercase subtitles. Activating the close control (or pressing Escape) returns the lantern to its resting position and restores focus.

Sender preview, public demo at `/cards/paper-lantern`, and expiring private links at `/c/[token]` all share `GeneralArtCard`. Both `generalArtSlugs` and the Supabase template allowlist must include `paper-lantern` before private creation succeeds.
