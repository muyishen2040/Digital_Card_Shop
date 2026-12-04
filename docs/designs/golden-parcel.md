# Golden Parcel — birthday recipient experience

## Direction

- **Feeling:** Thoughtful gifting and celebratory delight
- **Character:** Luxurious, tactile, intimate
- **World:** Full-bleed emerald-and-gold Florentine botanical wrapping paper (`/cards/golden-parcel/florentine.webp`) tied edge-to-edge with a champagne satin ribbon, bow, and cream gift tag
- **Reveal moment:** Untying the satin ribbon parts the Florentine wrap to reveal a deep emerald-velvet keepsake box with gold-foil typography cradled inside the botanical border
- **Signature detail:** A hanging cream gift tag addressed to the recipient on the closed parcel and an antique-gold hairline frame inside
- **Typography:** Italiana, Lora, and italic Cormorant Garamond via `next/font/google`

## Recipient journey

The recipient sees the edge-to-edge wrapped parcel addressed to them without visible instructions. Tapping or keyboard-activating the parcel unties the bow, dissolves the ribbon, and slides both wrap panels apart to reveal the velvet keepsake interior. A discreet close button (or Escape) reties the parcel and restores focus.

Sender preview, public demo at `/cards/golden-parcel`, and expiring private links at `/c/[token]` all share `BirthdayArtCard`. The `birthdayArtSlugs` catalog and the Supabase template allowlist must both include `golden-parcel` before private creation succeeds.
