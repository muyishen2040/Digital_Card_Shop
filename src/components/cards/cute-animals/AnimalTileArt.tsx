import Image from "next/image";
import { getAnimalCoverTitle, type AnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { ANIMAL_ARTWORK_SRCS } from "./AnimalArtCard";
import styles from "./AnimalTileArt.module.css";

const TONE_CLASS: Readonly<Record<AnimalArtSlug, string>> = {
  "peek-a-boo-cat": styles.cat,
  "otters-pearl": styles.otter,
  "teacup-red-panda": styles.panda,
  "shiba-mailman": styles.shiba,
  "lily-pad-frog": styles.frog,
  "capybara-onsen": styles.capy,
  "baker-bunny": styles.bunny,
  "pigeon-post": styles.pigeon,
  "penguin-slide": styles.penguin,
  "hedgehog-hug": styles.hedgehog,
  "hamster-stash": styles.hamster,
  "snail-mail": styles.snail,
  "honey-bear": styles.honeyBear,
  "acorn-squirrel": styles.acornSquirrel,
  "daisy-duckling": styles.daisyDuckling,
};

/** Full-bleed Atelier Gouache gallery thumbnail with minimalist cover blessing title. */
export function AnimalTileArt({ slug }: { slug: AnimalArtSlug }) {
  return (
    <div className={styles.tile} aria-hidden="true">
      <Image
        src={ANIMAL_ARTWORK_SRCS[slug]}
        alt=""
        fill
        sizes="(max-width: 560px) 90vw, (max-width: 830px) 45vw, 350px"
        className={styles.cover}
        unoptimized
      />
      <span className={`${styles.coverTitle} ${TONE_CLASS[slug]}`}>
        {getAnimalCoverTitle(slug)}
      </span>
    </div>
  );
}
