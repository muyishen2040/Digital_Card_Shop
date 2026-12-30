import Image from "next/image";
import type { AnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { ANIMAL_ARTWORK_SRCS } from "./AnimalArtCard";
import styles from "./AnimalTileArt.module.css";

/** Full-bleed Atelier Gouache gallery thumbnail for Cute Animal cards. */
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
    </div>
  );
}
