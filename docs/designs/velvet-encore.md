# Velvet Encore — birthday recipient experience

## Direction

- **Feeling:** Admiration and celebration
- **Character:** Theatrical, refined, gilded
- **World:** Full-bleed antique Parisian theater proscenium (`/cards/velvet-encore/proscenium.webp`) framed by sculpted burgundy velvet curtains with antique-gold bullion fringe
- **Reveal moment:** Parting the velvet curtains unveils a spotlit opera-playbill birthday note on the warm footlit stage
- **Signature detail:** An antique-gold curtain tassel returns the stage to its closed state
- **Typography:** Italiana, Lora, and italic Cormorant Garamond via `next/font/google`

## Recipient journey

The recipient sees the full-bleed drawn velvet curtains framed by the gilded proscenium without storefront controls or instructional text. Tapping or keyboard-activating the curtains parts them cleanly left and right to reveal selectable, scrollable DOM text. Pulling the gold tassel (or pressing Escape) draws the curtains closed and restores focus.

Sender preview, public demo at `/cards/velvet-encore`, and expiring private links at `/c/[token]` all share `BirthdayArtCard`. The `birthdayArtSlugs` catalog and the Supabase template allowlist must both include `velvet-encore` before private creation succeeds.
