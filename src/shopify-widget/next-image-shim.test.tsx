import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import ShopifyImage from "./next-image-shim";

afterEach(() => {
  if (typeof globalThis.window !== "undefined") {
    delete globalThis.window.__LM_CARD_ASSETS__;
  }
});

describe("ShopifyImage next/image shim", () => {
  it("renders fill images with absolute positioning and strips Next-only props", () => {
    const html = renderToStaticMarkup(
      <ShopifyImage
        src="/cards/general/paper-lantern.webp"
        alt="Paper lantern"
        fill
        priority
        quality={90}
        unoptimized
      />,
    );

    expect(html).toContain('src="/cards/general/paper-lantern.webp"');
    expect(html).toContain('alt="Paper lantern"');
    expect(html).toContain('loading="eager"');
    expect(html).toContain("position:absolute");
    expect(html).toContain("width:100%");
    expect(html).toContain("height:100%");
    expect(html).not.toContain("quality=");
    expect(html).not.toContain("unoptimized");
  });

  it("uses lazy loading and explicit dimensions when fill is not set", () => {
    const html = renderToStaticMarkup(
      <ShopifyImage
        src="/cards/city-postcards/kyoto/front.webp"
        alt="Kyoto"
        width={1086}
        height={1448}
      />,
    );

    expect(html).toContain('width="1086"');
    expect(html).toContain('height="1448"');
    expect(html).toContain('loading="lazy"');
    expect(html).not.toContain("position:absolute");
  });
});
