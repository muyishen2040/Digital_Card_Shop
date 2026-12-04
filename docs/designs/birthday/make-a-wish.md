# Make a Wish — recipient experience design

## Purpose

Make a birthday greeting feel like a small, tactile celebration the recipient starts themselves. An artisanal patisserie cake sits on warm ivory cotton paper, topped by a single lit wax taper candle. Tapping the candle extinguishes its flame; a wisp of smoke rises and a restrained burst of warm gold and berry-rose confetti accompanies a framed birthday note. Tapping the wick again relights the candle and resets the scene.

The demo experience lives at `/cards/make-a-wish`. Personalized private cards use the same component at `/c/[token]`. The recipient view is not a shop, editor, checkout, or email preview.

## Creative identity

- **Feeling:** Birthday warmth, affection, joyful anticipation
- **Character:** Artisanal, celebratory, tactile, refined
- **World:** Seamless warm-ivory cotton backdrop (`#fbf6ee`), gouache-and-oil-pastel buttercream patisserie cake on a fluted ceramic pedestal (`/cards/birthday/make-a-wish.webp`), sculpted wax taper candle with a warm radial flame halo, and a restrained confetti burst in champagne gold, berry-rose, and sage
- **Key interaction:** Touch the candle flame to blow it out; the flame extinguishes into a delicate rising smoke curl while a framed cream celebration note blooms cleanly in the open space above the cake
- **Signature detail:** The candle remains planted in the cake, turning into a natural way to reset: touch the unlit wick to relight it

The palette, illustrated patisserie cake, and living candlelight are deliberately distinct from Under the Same Sky's folded indigo night-sky card and A Little Sunshine's cotton envelope. The recipient never opens a paper envelope.

## Recipient journey

1. The first frame contains a decorated cake with a lit central candle. The candle is the obvious native control; no visible instructions or UI text are displayed.
2. On touch, click, Enter, or Space, the flame goes out. A small smoke curl rises while a limited set of paper shapes burst outward once. The sender's note appears as a typographic celebration poster above the cake, rather than an elegant letter.
3. The note is selectable, scrollable DOM text: recipient salutation, sender's message, sender signature. The candle is still visible and its control now describes relighting the wick.
4. Activating the candle again hides the poster and confetti and relights the flame. Repeatable, with no generic replay button.

## Typography and art

- Display: Fraunces for warm celebratory salutations in deep berry-plum (`#552c35`).
- Body & signature: Lora for readable body copy and italic Cormorant Garamond for the sender signature.
- Colors: Warm ivory cotton (`#fbf6ee`), buttercream, muted berry-rose glaze, champagne gold, and sage accents. Confetti is a single finite burst, not perpetual animation.
- The cake centerpiece is a static 3:4 WebP gouache illustration (`/cards/birthday/make-a-wish.webp`) with no candle, flame, or text baked in; the candle is a native interactive HTML control locked to the cake's 3:4 proportion so it aligns across mobile and desktop viewports. All recipient text is live DOM text.

## Accessibility, robustness and responsive behavior

- The candle has a generous touch target and dynamically labeled button state. Hover is optional; tap/click/keyboard always work.
- The note gets focus after reveal; focus returns to the candle after relighting.
- While the poster is visible, its independent scroll area handles long messages. Tapping or scrolling text must not relight the candle.
- Motion is brief, stops on a calm readable state, and is removed for `prefers-reduced-motion`.
- Small mobile viewports keep the candle button and message visible, preserving readable spacing and contrast.

## Acceptance criteria

- The birthday card occupies the full recipient viewport without site navigation or instruction copy.
- Touch/click/keyboard input toggles a physically meaningful candle action.
- One finite paper-confetti reveal occurs when the candle is blown out; no endless animation.
- The recipient sees a message in a style distinctly different from the envelope and constellation experiences.
- Relighting returns the cake to its original appearance; the experience is repeatable.
- Mobile, reduced-motion, keyboard access, and 600-character messages remain usable.

The sender flow creates expiring private instances that provide the component's typed `CardPersonalization` data. Private-link validation and storage remain independent of the visual interaction.
