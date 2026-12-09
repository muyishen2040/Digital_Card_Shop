import { describe, expect, it } from "vitest";
import { cardCollections, cardTemplates } from "@/lib/cards/catalog";
import { buildShopifyCollections, buildShopifyProducts } from "./catalog-export";

describe("Shopify catalog export payloads", () => {
  it("maps every published collection cleanly by handle", () => {
    const collections = buildShopifyCollections();
    expect(collections.map((c) => c.handle)).toEqual(cardCollections.map((c) => c.id));
    for (const col of collections) {
      expect(col.descriptionHtml).toMatch(/^<p>.*<\/p>$/);
    }
  });

  it("maps every published card template with unique handle and template_slug metafield", () => {
    const products = buildShopifyProducts({ status: "DRAFT", price: "0" });
    expect(products).toHaveLength(cardTemplates.length);
    expect(new Set(products.map((p) => p.handle)).size).toBe(cardTemplates.length);

    for (const product of products) {
      expect(product.status).toBe("DRAFT");
      expect(product.price).toBe("0.00");
      expect(product.handle).toBe(product.slug);
      expect(product.metafield).toEqual({
        namespace: "little_moments",
        key: "template_slug",
        type: "single_line_text_field",
        value: product.slug,
      });
      expect(product.tags).toContain("digital-card");
      expect(product.tags).toContain(product.collectionHandle);
    }
  });

  it("assigns front and back WebP media to city postcards and rendered thumbnails to general/birthday cards", () => {
    const products = buildShopifyProducts();
    const hongKong = products.find((p) => p.slug === "city-postcard-hong-kong")!;
    expect(hongKong.media).toHaveLength(2);
    expect(hongKong.media[0].relativePath).toBe("public/cards/city-postcards/hong-kong/front.webp");
    expect(hongKong.media[1].relativePath).toBe("public/cards/city-postcards/hong-kong/back.webp");

    const lantern = products.find((p) => p.slug === "paper-lantern")!;
    expect(lantern.media).toHaveLength(1);
    expect(lantern.media[0].relativePath).toBe(".shopify-cache/thumbnails/paper-lantern.png");
  });

  it("optionally embeds an escaped live interactive preview link when previewAppUrl is set", () => {
    const products = buildShopifyProducts({
      price: "2.99",
      previewAppUrl: "https://example.vercel.app/",
    });
    const sunshine = products.find((p) => p.slug === "little-sunshine")!;
    expect(sunshine.price).toBe("2.99");
    expect(sunshine.descriptionHtml).toContain("https://example.vercel.app/cards/little-sunshine");
  });

  it("rejects malformed prices or preview URLs", () => {
    expect(() => buildShopifyProducts({ price: "-1" })).toThrow(/Invalid Shopify price/);
    expect(() => buildShopifyProducts({ previewAppUrl: "javascript:alert(1)" })).toThrow(/Invalid previewAppUrl/);
  });
});
