/**
 * Maps local public artwork paths (e.g. "/cards/city-postcards/kyoto/front.webp")
 * to flat Shopify theme asset filenames ("lm-card-city-postcards-kyoto-front.webp")
 * and resolves them against the Liquid-injected Shopify CDN asset map at runtime.
 */

export type CardAssetMap = Readonly<Record<string, string>>;

declare global {
  interface Window {
    __LM_CARD_ASSETS__?: CardAssetMap;
  }
}

/** Converts a `/cards/...` public path into a flat Shopify `assets/` filename. */
export function toShopifyAssetFilename(publicPath: string): string {
  const normalized = publicPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const withoutPrefix = normalized.startsWith("cards/")
    ? normalized.slice("cards/".length)
    : normalized;
  const flat = withoutPrefix.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
  return `lm-card-${flat}`;
}

/** Resolves a card image src against Shopify's CDN asset map when present. */
export function resolveCardAssetUrl(
  src: string,
  assetMap?: CardAssetMap,
): string {
  if (!src) return src;
  const normalized = src.startsWith("/") ? src : `/${src}`;
  const map = assetMap ?? (typeof window !== "undefined" ? window.__LM_CARD_ASSETS__ : undefined);
  if (map && Object.prototype.hasOwnProperty.call(map, normalized)) {
    return map[normalized];
  }
  return src;
}
