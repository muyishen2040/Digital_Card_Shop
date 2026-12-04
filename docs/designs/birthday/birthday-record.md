# Birthday Record — birthday recipient experience

## Direction

- **Feeling:** Warm nostalgia and musical joy
- **Character:** Analog, celebratory, tactile
- **World:** Collector jazz vinyl album jacket painted in mid-century gouache (`/cards/birthday/birthday-record.webp`) with a grooved 12-inch black vinyl LP and gold center label pulling out the top edge
- **Reveal moment:** Sliding the vinyl record out shifts the sleeve away, settles the spinning LP crown at the top, and reveals a two-tone Blue Note-inspired archival liner-notes sheet
- **Signature detail:** Tapping the exposed grooved LP slides the record smoothly back into its sleeve
- **Typography:** Fraunces, Lora, and italic Cormorant Garamond via `next/font/google`

## Recipient journey

The recipient sees the painted collector vinyl sleeve with the grooved LP and gold center label protruding from the top edge. Activating the record or sleeve slides out the LP and presents the selectable, scrollable liner notes. Tapping the top vinyl crown (or pressing Escape) returns the record to its sleeve and restores focus.

Sender preview, public demo at `/cards/birthday-record`, and expiring private links at `/c/[token]` all share `BirthdayArtCard`. The `birthdayArtSlugs` catalog and the Supabase template allowlist must both include `birthday-record` before private creation succeeds.
