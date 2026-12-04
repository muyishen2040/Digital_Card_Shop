# Birthday Cards artwork

Each file corresponds to one published template slug in the Birthday Cards collection.

```text
birthday/
├── README.md
└── <template-slug>.webp
```

All assets in this folder are stylized AI-generated Atelier Gouache illustrations produced specifically for these templates rather than licensed stock images or documentary photographs. No personal text, interactive parts (candles, ribbons, rockets, vinyl discs), or names are baked into any image; all interactive elements and recipient copy are rendered as live HTML.

| File | Dimensions | Description & usage | Design spec |
| --- | --- | --- | --- |
| `make-a-wish.webp` | 3:4 portrait (1086 × 1448) | Editorial gouache and oil-pastel single-tier vanilla-ivory buttercream cake with muted berry-rose glaze drips, wild strawberries, figs, and chamomile blossoms on a fluted ceramic pedestal, framed in the lower half on warm ivory paper so the upper half remains clear for the interactive HTML candle and celebration note. Used in `src/components/cards/wish/WishCard.tsx` and the gallery tile in `src/app/page.tsx`. | [Make a Wish](../../../docs/designs/birthday/make-a-wish.md) |
| `velvet-encore.webp` | 3:4 portrait (1086 × 1448) | Gouache and antique gold-leaf Parisian miniature theater proscenium arch with burnished gold scrollwork, deep oxblood valance, and softly footlit warm cream stage center. Rendered behind interactive parting velvet curtains in `src/components/cards/birthday/BirthdayArtCard.tsx` and the gallery tile in `src/components/cards/birthday/BirthdayTileArt.tsx`. | [Velvet Encore](../../../docs/designs/birthday/velvet-encore.md) |
| `birthday-bloom.webp` | 3:4 portrait (1086 × 1448) | Watercolor and gouache botanical celebration wreath on warm cream cotton paper featuring coral peonies, golden garden roses, cream anemones, forget-me-nots, and sage eucalyptus around an open center. Rendered behind translucent vellum gatefold doors in `src/components/cards/birthday/BirthdayArtCard.tsx` and the gallery tile in `src/components/cards/birthday/BirthdayTileArt.tsx`. | [Birthday Bloom](../../../docs/designs/birthday/birthday-bloom.md) |
| `golden-parcel.webp` | 3:4 portrait (1086 × 1448) | Full-bleed Florentine botanical wrapping paper pattern in matte gouache and antique gold leaf—olive leaves, gold pears, cream wildflowers, and gold-leaf stardust on textured forest-emerald cotton paper. Rendered as the parting wrapping paper and border in `src/components/cards/birthday/BirthdayArtCard.tsx` and the gallery tile in `src/components/cards/birthday/BirthdayTileArt.tsx`. | [Golden Parcel](../../../docs/designs/birthday/golden-parcel.md) |
| `another-orbit.webp` | 3:4 portrait (1086 × 1448) | Vintage astronomical atlas illustration in gouache and antique gold leaf on Prussian-indigo cotton paper featuring a terracotta-and-ochre ringed planet, luminous pale-gold moon, concentric orbital rings, and an open starry lower cosmos. Rendered behind the interactive launching rocket and midnight-vellum note in `src/components/cards/birthday/BirthdayArtCard.tsx` and the gallery tile in `src/components/cards/birthday/BirthdayTileArt.tsx`. | [Another Orbit](../../../docs/designs/birthday/another-orbit.md) |
| `birthday-record.webp` | 1:1 square (1086 × 1086) | Mid-century editorial gouache illustration of a brushed-brass saxophone, swirling golden starlight ribbons, glowing taper candles, champagne coupe glasses, and botanical sprigs on a midnight-teal and terracotta-ochre backdrop. Rendered as the collector album jacket paired with the sliding vinyl LP and liner notes in `src/components/cards/birthday/BirthdayArtCard.tsx` and the gallery tile in `src/components/cards/birthday/BirthdayTileArt.tsx`. | [Birthday Record](../../../docs/designs/birthday/birthday-record.md) |

Image integrity is verified in `src/lib/cards/artwork-integrity.test.ts`; update the pinned SHA-256 hash there whenever an asset is added or intentionally replaced.
