import type { ReactElement } from "react";
import type { CardPersonalization } from "@/types/card";
import { SunshineCard } from "./sunshine/SunshineCard";
import { SkyCard } from "./sky/SkyCard";
import { WishCard } from "./wish/WishCard";
import { BirthdayArtCard } from "./birthday/BirthdayArtCard";
import { AnimalArtCard } from "./cute-animals/AnimalArtCard";
import { GeneralArtCard } from "./general/GeneralArtCard";
import { CityPostcard } from "./postcard/CityPostcard";
import { isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { isAnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { isGeneralArtSlug } from "@/lib/cards/general/designs";
import { getCardTemplate } from "@/lib/cards/catalog";

/** Reuse the exact recipient experience; private instances never get storefront chrome. */
export function renderRecipientCard(
  templateSlug: string,
  content: CardPersonalization,
): ReactElement | null {
  const template = getCardTemplate(templateSlug);
  if (template?.theme === "city-postcard") {
    return <CityPostcard design={template.postcard} content={content} />;
  }
  if (isBirthdayArtSlug(templateSlug)) {
    return <BirthdayArtCard design={templateSlug} content={content} />;
  }
  if (isAnimalArtSlug(templateSlug)) {
    return <AnimalArtCard design={templateSlug} content={content} />;
  }
  if (isGeneralArtSlug(templateSlug)) {
    return <GeneralArtCard design={templateSlug} content={content} />;
  }
  switch (templateSlug) {
    case "little-sunshine":
      return <SunshineCard content={content} />;
    case "same-sky":
      return <SkyCard content={content} />;
    case "make-a-wish":
      return <WishCard content={content} />;
    default:
      return null;
  }
}
