# Rainy Café Window — general recipient experience

## Direction

- **Feeling:** Comforted, sheltered, quietly accompanied on a hard day
- **Character:** Intimate, atmospheric, unhurried
- **World:** Dark walnut divided café windowpanes beaded with raindrops looking out onto twilight cobblestones and amber streetlamps, warmed by a small candle on the wooden sill (`/cards/general/rainy-window.webp`) with interactive mist condensation over the central glass pane
- **Reveal moment:** Wiping across (or tapping / keyboard-activating) the fogged central glass pane clears condensation inside the wooden mullions and brightens the sill candle, revealing a warm translucent note framed directly inside the central windowpane
- **Signature detail:** Outer rain-beaded panes, walnut mullions, and the candlelit sill remain sharp around the cleared central window glass
- **Typography:** Cormorant Garamond and Lora via `next/font/google`

## Recipient journey

The recipient sees the rain-streaked café window with gentle condensation fogging the central glass pane and no storefront chrome. Dragging a pointer across the misted glass—or clicking or pressing Enter/Space—clears the fog and reveals selectable, scrollable DOM copy framed inside the central pane with no decorative uppercase subtitles. Activating the close control (or pressing Escape) returns the mist and restores focus.

Sender preview, public demo at `/cards/rainy-window`, and private links at `/c/[token]` all share `GeneralArtCard`. Both `generalArtSlugs` and the Supabase template allowlist must include `rainy-window` before private creation succeeds.
