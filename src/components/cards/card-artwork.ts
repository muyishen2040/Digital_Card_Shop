import { getCardTemplate } from "@/lib/cards/catalog";
import { isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { isAnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { isGeneralArtSlug } from "@/lib/cards/general/designs";
import { resolveCardAssetUrl, type CardAssetMap } from "@/shopify-widget/asset-url";
import { BIRTHDAY_ARTWORK_SRCS } from "./birthday/BirthdayArtCard";
import { ANIMAL_ARTWORK_SRCS } from "./cute-animals/AnimalArtCard";
import { GENERAL_ARTWORK_SRCS } from "./general/GeneralArtCard";
import { SKY_ARTWORK_SRC } from "./sky/SkyCard";
import { SUNSHINE_ARTWORK_SRC } from "./sunshine/SunshineCard";
import { WISH_ARTWORK_SRC } from "./wish/WishCard";

/** Resolves any of the 49 published card slugs to its primary `/cards/.../*.webp` path. */
export function getCardPrimaryArtworkPath(slug: string): string | null {
  const template = getCardTemplate(slug);
  if (template?.theme === "city-postcard") {
    return template.postcard.frontImage;
  }
  if (isBirthdayArtSlug(slug)) {
    return BIRTHDAY_ARTWORK_SRCS[slug];
  }
  if (isAnimalArtSlug(slug)) {
    return ANIMAL_ARTWORK_SRCS[slug];
  }
  if (isGeneralArtSlug(slug)) {
    return GENERAL_ARTWORK_SRCS[slug];
  }
  switch (slug) {
    case "little-sunshine":
      return SUNSHINE_ARTWORK_SRC;
    case "same-sky":
      return SKY_ARTWORK_SRC;
    case "make-a-wish":
      return WISH_ARTWORK_SRC;
    default:
      return null;
  }
}

/** Resolves any card slug to its primary `.webp` URL (Next.js public path or Shopify CDN asset). */
export function getCardPrimaryArtworkUrl(
  slug: string,
  assetMap?: CardAssetMap,
): string | null {
  const path = getCardPrimaryArtworkPath(slug);
  return path ? resolveCardAssetUrl(path, assetMap) : null;
}
