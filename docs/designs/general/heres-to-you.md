# Here's to You — general recipient experience

## Direction

- **Feeling:** Celebrated, proud, toasted
- **Character:** Festive, vintage, gilded
- **World:** Full-bleed velvety plum-burgundy Parisian celebration painting framed by antique gold-leaf laurel sprigs and vintage coupe glasses (`/cards/general/heres-to-you.webp`), centered on a hand-painted emerald-glass champagne bottle (`/cards/general/heres-to-you-bottle.webp`) with crinkled gold-leaf neck foil, blank parchment shield crest for live DOM personalization, and a separate hand-painted natural cork and brass wire cage (`/cards/general/heres-to-you-cork.webp`)
- **Reveal moment:** Activating the bottle pops the painted cork cleanly upward with a restrained shower of fine champagne-gold bubbles, lowering the bottle as a gilded ivory Parisian bistro celebration note blooms between the coupe glasses
- **Signature detail:** The real hand-painted cork lifts off the bottle neck on hover and arcs upward on open before the calm reading state settles
- **Typography:** Cormorant Garamond and Lora via `next/font/google`

## Recipient journey

The recipient sees the hand-painted vintage champagne bottle centered in warm candlelight with their name set cleanly inside the parchment shield crest and no shop UI or instructional text. Tapping or keyboard-activating the bottle pops the cork with brief golden effervescence and opens the gilded ivory note with selectable, scrollable DOM text. Activating the discreet close button (or pressing Escape) re-corks the bottle and restores focus.

Sender preview, public demo at `/cards/heres-to-you`, and expiring private links at `/c/[token]` all share `GeneralArtCard`. Both `generalArtSlugs` and the Supabase template allowlist must include `heres-to-you` before private creation succeeds.
