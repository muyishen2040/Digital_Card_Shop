import { describe, expect, it } from "vitest";
import { resolveCardAssetUrl, toShopifyAssetFilename } from "./asset-url";

describe("shopify card asset mapping", () => {
  it("flattens nested public/cards paths into Shopify theme asset filenames", () => {
    expect(toShopifyAssetFilename("/cards/general/paper-lantern-prop.webp")).toBe(
      "lm-card-general-paper-lantern-prop.webp",
    );
    expect(toShopifyAssetFilename("/cards/city-postcards/hong-kong/front.webp")).toBe(
      "lm-card-city-postcards-hong-kong-front.webp",
    );
    expect(toShopifyAssetFilename("cards\\birthday\\velvet-encore.webp")).toBe(
      "lm-card-birthday-velvet-encore.webp",
    );
  });

  it("resolves known card paths from the Shopify CDN asset map", () => {
    const map = {
      "/cards/general/paper-lantern.webp": "https://cdn.shopify.com/s/files/1/lm-card-general-paper-lantern.webp?v=123",
    };
    expect(resolveCardAssetUrl("/cards/general/paper-lantern.webp", map)).toBe(
      "https://cdn.shopify.com/s/files/1/lm-card-general-paper-lantern.webp?v=123",
    );
    expect(resolveCardAssetUrl("cards/general/paper-lantern.webp", map)).toBe(
      "https://cdn.shopify.com/s/files/1/lm-card-general-paper-lantern.webp?v=123",
    );
  });

  it("falls back to the original src when not found in the asset map", () => {
    expect(resolveCardAssetUrl("/cards/unknown.webp", {})).toBe("/cards/unknown.webp");
    expect(resolveCardAssetUrl("https://example.com/custom.webp", {})).toBe(
      "https://example.com/custom.webp",
    );
  });
});
