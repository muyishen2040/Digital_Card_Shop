# Instant Keepsake — birthday recipient experience

## Direction

- **Feeling:** Cherished, nostalgic, reminded of shared memories
- **Character:** Warm, vintage, tactile
- **World:** Straight-on cream-enamel and espresso-leather vintage instant camera resting on sunlit oat-linen accented with tiny brass confetti stars and olive sprigs (`/cards/birthday/instant-keepsake.webp`)
- **Reveal moment:** Activating the terracotta shutter triggers a warm camera flash as a cream Polaroid print slides out at exact film-slot width, lifts smoothly forward into center view, and develops from dark sepia film into luminous cream-gold lettering with the sender's signature on the wide cream bottom border
- **Signature detail:** Two-stage slot-width ejection followed by close-up reading lift and gradual photographic film development
- **Typography:** Fraunces and Lora via `next/font/google`

## Recipient journey

The recipient sees the vintage instant camera with live italic personalization and no storefront chrome. Tapping or keyboard-activating the shutter fires the flash, ejects and lifts the Polaroid keepsake, and develops selectable, scrollable DOM copy inside the dark-sepia frame with the sender's signature on the bottom chin and no decorative uppercase subtitles. Activating the close control (or pressing Escape) tucks the print away and restores focus.

Sender preview, public demo at `/cards/instant-keepsake`, and private links all share `BirthdayArtCard`. Both `birthdayArtSlugs` and the Supabase template allowlist must include `instant-keepsake` before private creation succeeds.
