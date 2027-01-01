import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cardTemplates } from "@/lib/cards/catalog";
import { getCardPrimaryArtworkPath, getCardPrimaryArtworkUrl } from "./card-artwork";
import { KeepsakeStage } from "./KeepsakeStage";

describe("KeepsakeStage", () => {
  it("resolves every published card template to its primary .webp artwork", () => {
    expect(cardTemplates.length).toBeGreaterThanOrEqual(49);
    for (const template of cardTemplates) {
      const path = getCardPrimaryArtworkPath(template.slug);
      expect(path, `Missing primary artwork for ${template.slug}`).toMatch(/^\/cards\/.+\.webp$/);
    }
    expect(getCardPrimaryArtworkPath("non-existent-card")).toBeNull();
  });

  it("resolves Shopify CDN artwork URLs when an asset map is provided", () => {
    const cdnUrl = getCardPrimaryArtworkUrl("little-sunshine", {
      "/cards/general/little-sunshine.webp": "https://cdn.shopify.com/s/files/lm-card-general-little-sunshine.webp",
    });
    expect(cdnUrl).toBe("https://cdn.shopify.com/s/files/lm-card-general-little-sunshine.webp");
  });

  it("renders the blurred artwork halo, elevated print frame, Replay pill, and quiet brand link", () => {
    const html = renderToStaticMarkup(
      <KeepsakeStage slug="city-postcard-kyoto">
        <div data-test-card="">Inner Card</div>
      </KeepsakeStage>,
    );
    expect(html).toContain('data-keepsake-stage=""');
    expect(html).toContain('data-keepsake-frame=""');
    expect(html).toContain("/cards/city-postcards/kyoto/front.webp");
    expect(html).toContain(">Replay</button>");
    expect(html).toContain(">little moments</a>");
    expect(html).toContain('target="_blank"');
    expect(html).toContain("Inner Card");
    expect(html).not.toContain(">Close</button>");
  });

  it("renders an optional Close pill with default or custom closeLabel when onClose is provided", () => {
    const defaultHtml = renderToStaticMarkup(
      <KeepsakeStage slug="velvet-encore" onClose={() => {}}>
        <div>Preview</div>
      </KeepsakeStage>,
    );
    expect(defaultHtml).toContain(">Close</button>");
    expect(defaultHtml).toContain(">Replay</button>");

    const customHtml = renderToStaticMarkup(
      <KeepsakeStage slug="velvet-encore" onClose={() => {}} closeLabel="← Back to shop">
        <div>Preview</div>
      </KeepsakeStage>,
    );
    expect(customHtml).toContain(">← Back to shop</button>");
  });

  it("applies the 3D flip print frame modifier only for city postcards and Under the Same Sky", () => {
    const postcardHtml = renderToStaticMarkup(
      <KeepsakeStage slug="city-postcard-kyoto">
        <div>Postcard</div>
      </KeepsakeStage>,
    );
    const skyHtml = renderToStaticMarkup(
      <KeepsakeStage slug="same-sky">
        <div>Sky</div>
      </KeepsakeStage>,
    );
    const standardHtml = renderToStaticMarkup(
      <KeepsakeStage slug="velvet-encore">
        <div>Standard</div>
      </KeepsakeStage>,
    );
    expect(postcardHtml).toContain("printFrame3d");
    expect(skyHtml).toContain("printFrame3d");
    expect(standardHtml).not.toContain("printFrame3d");
  });
});
