# General Cards artwork

Each file corresponds to one published template slug in the General Cards collection.

```text
general/
├── README.md
└── <template-slug>.webp
```

All assets in this folder are stylized AI-generated Atelier Gouache illustrations produced specifically for these templates rather than licensed stock images or documentary photographs. No personal text or names are baked into any image; all recipient greetings, notes, and signatures are rendered as live HTML.

| File | Dimensions | Description & usage | Design spec |
| --- | --- | --- | --- |
| `little-sunshine.webp` | 3:4 portrait (1086 × 1448) | Watercolor and gouache botanical illustration on warm cream cotton paper featuring golden mimosa, chamomile, peach garden roses, and sage-olive eucalyptus around the bottom and right edges so the center remains open for HTML typography. Used as envelope liner, desk framing, and stationery border in `src/components/cards/sunshine/SunshineCard.tsx` and the gallery tile in `src/app/page.tsx`. | [A Little Sunshine](../../../docs/designs/general/little-sunshine.md) |
| `same-sky.webp` | 3:4 portrait (1086 × 1448) | Gouache and antique gold-leaf night-sky illustration on textured midnight-indigo paper with a luminous crescent moon in watercolor clouds, delicate orbital lines and stardust, open twilight sky in the lower-middle third for DOM lettering, and misty nocturnal mountains along the lower edge. Used as folded card cover and muted inner-left spread artwork in `src/components/cards/sky/SkyCard.tsx` and the gallery tile in `src/app/page.tsx`. | [Under the Same Sky](../../../docs/designs/general/same-sky.md) |

Image integrity is verified in `src/lib/cards/artwork-integrity.test.ts`; update the pinned SHA-256 hash there whenever an asset is added or intentionally replaced.
