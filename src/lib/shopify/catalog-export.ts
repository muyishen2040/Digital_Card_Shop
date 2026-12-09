import { cardBrowseLabel, cardCollections, cardTemplates } from "@/lib/cards/catalog";
import type { CardCollection } from "@/lib/cards/catalog";
import type { CardCollectionId, CardTemplate } from "@/types/card";

export type ShopifyProductStatus = "DRAFT" | "ACTIVE";

export interface ShopifyMediaSpec {
  readonly kind: "rendered-thumbnail" | "public-asset";
  /** Relative path from repository root (e.g. `.shopify-cache/thumbnails/paper-lantern.png` or `public/cards/...`). */
  readonly relativePath: string;
  readonly mimeType: "image/png" | "image/webp";
  readonly alt: string;
}

export interface ShopifyProductPayload {
  readonly slug: string;
  readonly handle: string;
  readonly title: string;
  readonly collectionHandle: CardCollectionId;
  readonly descriptionHtml: string;
  readonly productType: string;
  readonly vendor: string;
  readonly status: ShopifyProductStatus;
  readonly price: string;
  readonly tags: readonly string[];
  readonly metafield: {
    readonly namespace: "little_moments";
    readonly key: "template_slug";
    readonly type: "single_line_text_field";
    readonly value: string;
  };
  readonly media: readonly ShopifyMediaSpec[];
}

export interface ShopifyCollectionPayload {
  readonly id: CardCollectionId;
  readonly handle: CardCollectionId;
  readonly title: string;
  readonly descriptionHtml: string;
}

export interface ShopifyCatalogExportOptions {
  readonly status?: ShopifyProductStatus;
  readonly price?: string;
  readonly previewAppUrl?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function normalizePrice(price: string | undefined): string {
  const raw = (price ?? "0.00").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new Error(`Invalid Shopify price "${raw}". Use a non-negative decimal like "0.00" or "2.99".`);
  }
  return Number(raw).toFixed(2);
}

function normalizeAppUrl(url: string | undefined): string {
  const trimmed = (url ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error(`Invalid previewAppUrl "${trimmed}". Expected an http(s) URL.`);
  }
  return trimmed;
}

function buildDescriptionHtml(card: CardTemplate, collectionTitle: string, previewAppUrl: string): string {
  const parts: string[] = [
    `<p>${escapeHtml(card.description)}</p>`,
    `<p><strong>Collection:</strong> ${escapeHtml(collectionTitle)} · <strong>Occasion:</strong> ${escapeHtml(cardBrowseLabel(card))}</p>`,
    "<p>Interactive digital greeting card delivered as a private shareable link — no physical shipping required. Works on mobile and desktop with personalized recipient name, message, and signature.</p>",
  ];
  if (previewAppUrl) {
    const previewHref = `${previewAppUrl}/cards/${encodeURIComponent(card.slug)}`;
    parts.push(
      `<p><a href="${escapeHtml(previewHref)}" target="_blank" rel="noopener noreferrer">Preview the live interactive card ↗</a></p>`,
    );
  }
  return parts.join("\n");
}

function buildTags(card: CardTemplate): readonly string[] {
  const tags = new Set<string>([
    "digital-card",
    "little-moments",
    card.collection,
    ...card.occasions,
  ]);
  if (card.theme === "city-postcard") {
    tags.add(card.postcard.city);
    if (card.postcard.countryOrRegion) {
      tags.add(card.postcard.countryOrRegion);
    }
  }
  return [...tags];
}

function buildMediaSpecs(card: CardTemplate): readonly ShopifyMediaSpec[] {
  if (card.theme === "city-postcard") {
    return [
      {
        kind: "public-asset",
        relativePath: `public${card.postcard.frontImage}`,
        mimeType: "image/webp",
        alt: card.postcard.frontAlt,
      },
      {
        kind: "public-asset",
        relativePath: `public${card.postcard.backImage}`,
        mimeType: "image/webp",
        alt: card.postcard.backAlt,
      },
    ];
  }
  return [
    {
      kind: "rendered-thumbnail",
      relativePath: `.shopify-cache/thumbnails/${card.slug}.png`,
      mimeType: "image/png",
      alt: `${card.title} interactive digital greeting card cover`,
    },
  ];
}

export function buildShopifyCollections(
  collections: readonly CardCollection[] = cardCollections,
): readonly ShopifyCollectionPayload[] {
  return collections.map((collection) => ({
    id: collection.id,
    handle: collection.id,
    title: collection.title,
    descriptionHtml: `<p>${escapeHtml(collection.description)}</p>`,
  }));
}

export function buildShopifyProducts(
  options: ShopifyCatalogExportOptions = {},
  templates: readonly CardTemplate[] = cardTemplates,
  collections: readonly CardCollection[] = cardCollections,
): readonly ShopifyProductPayload[] {
  const status: ShopifyProductStatus = options.status ?? "DRAFT";
  const price = normalizePrice(options.price);
  const previewAppUrl = normalizeAppUrl(options.previewAppUrl);
  const collectionTitles = new Map(collections.map((c) => [c.id, c.title]));

  return templates.map((card) => {
    const collectionTitle = collectionTitles.get(card.collection) ?? card.collection;
    return {
      slug: card.slug,
      handle: card.slug,
      title: card.title,
      collectionHandle: card.collection,
      descriptionHtml: buildDescriptionHtml(card, collectionTitle, previewAppUrl),
      productType: "Digital Greeting Card",
      vendor: "Little Moments",
      status,
      price,
      tags: buildTags(card),
      metafield: {
        namespace: "little_moments",
        key: "template_slug",
        type: "single_line_text_field",
        value: card.slug,
      },
      media: buildMediaSpecs(card),
    };
  });
}
