# General Cards artwork

Each primary illustration matches one published template slug in the General Cards collection. Cards with hand-painted animated foreground objects store their transparent RGBA sprites alongside the backdrop using the `<template-slug>-<part>.webp` naming convention.

```text
general/
├── README.md
├── <template-slug>.webp
└── <template-slug>-<part>.webp   # optional transparent foreground sprite
```

All assets in this folder are stylized AI-generated Atelier Gouache illustrations produced specifically for these templates rather than licensed stock images or documentary photographs. No personal text, names, or faux lettering are baked into any image; all recipient greetings, notes, and signatures are rendered as live HTML.

| File | Dimensions | Description & usage | Design spec |
| --- | --- | --- | --- |
| `little-sunshine.webp` | 3:4 portrait (1086 × 1448) | Watercolor and gouache botanical illustration on warm cream cotton paper featuring golden mimosa, chamomile, peach garden roses, and sage-olive eucalyptus around the bottom and right edges so the center remains open for HTML typography. Used in `src/components/cards/sunshine/SunshineCard.tsx` and `src/app/page.tsx`. | [A Little Sunshine](../../../docs/designs/general/little-sunshine.md) |
| `same-sky.webp` | 3:4 portrait (1086 × 1448) | Gouache and antique gold-leaf night-sky illustration on textured midnight-indigo paper with a luminous crescent moon, watercolor clouds, orbital lines, and misty nocturnal mountains. Used in `src/components/cards/sky/SkyCard.tsx` and `src/app/page.tsx`. | [Under the Same Sky](../../../docs/designs/general/same-sky.md) |
| `paper-lantern.webp` | 3:4 portrait (1086 × 1448) | Full-bleed twilight evening sky painted in matte gouache transitioning from midnight-indigo with antique gold-leaf stars through dusty clouds to a persimmon dusk horizon above misty hills and tiny village lights. Backdrop for `src/components/cards/general/GeneralArtCard.tsx` and `GeneralTileArt.tsx`. | [Paper Lantern](../../../docs/designs/general/paper-lantern.md) |
| `paper-lantern-prop.webp` | 520 × 1166 RGBA | Transparent hand-painted gouache rice-paper sky lantern with fibrous honey-apricot brushwork, bamboo ribs, wood burner ring, antique-gold bead, and cinnabar-red silk tassel. Floats interactively in `GeneralArtCard.tsx` and `GeneralTileArt.tsx`. | [Paper Lantern](../../../docs/designs/general/paper-lantern.md) |
| `heres-to-you.webp` | 3:4 portrait (1086 × 1448) | Deep plum-burgundy Parisian celebration backdrop painted in matte gouache with antique gold-leaf laurel sprigs, golden stars, central candlelight glow, and two tilted vintage coupe glasses in the lower corners. Backdrop for `GeneralArtCard.tsx` and `GeneralTileArt.tsx`. | [Here's to You](../../../docs/designs/general/heres-to-you.md) |
| `heres-to-you-bottle.webp` | 480 × 1505 RGBA | Transparent hand-painted forest-emerald champagne bottle with candlelight glass highlights, crinkled gold-leaf neck foil, and a clean blank gold-laurel parchment shield for live DOM personalization. Used in `GeneralArtCard.tsx` and `GeneralTileArt.tsx`. | [Here's to You](../../../docs/designs/general/heres-to-you.md) |
| `heres-to-you-cork.webp` | 480 × 146 RGBA | Transparent hand-painted natural champagne cork wrapped in an antique-brass wire muselet cage, aligned to stack seamlessly atop `heres-to-you-bottle.webp` and animate upward on reveal. | [Here's to You](../../../docs/designs/general/heres-to-you.md) |
| `raise-a-glass.webp` | 3:4 portrait (1086 × 1448) | Clean plum-burgundy Parisian celebration backdrop framed by antique gold-leaf laurel sprigs and warm candlelight glow (with lower corners clear for the animated crystal coupes). Backdrop for `GeneralArtCard.tsx` and `GeneralTileArt.tsx`. | [Raise a Glass](../../../docs/designs/general/raise-a-glass.md) |
| `raise-a-glass-coupe.webp` | 520 × 801 RGBA | Transparent hand-painted vintage cut-crystal champagne coupe glass filled with sparkling pale-gold champagne and warm amber/plum reflections. Mirrored into a clinking pair in `GeneralArtCard.tsx` and `GeneralTileArt.tsx`. | [Raise a Glass](../../../docs/designs/general/raise-a-glass.md) |

Image integrity is verified in `src/lib/cards/artwork-integrity.test.ts`; update the pinned SHA-256 hash there whenever an asset is added or intentionally replaced.
