import Image from "next/image";
import type { GeneralArtSlug } from "@/lib/cards/general/designs";
import { GENERAL_ARTWORK_SRCS, GENERAL_SPRITE_SRCS } from "./GeneralArtCard";
import styles from "./GeneralTileArt.module.css";

/** Homepage gallery thumbnails using the exact hand-painted Atelier Gouache assets. */
export function GeneralTileArt({ slug }: { slug: GeneralArtSlug }) {
  const src = GENERAL_ARTWORK_SRCS[slug];

  if (slug === "paper-lantern") {
    return (
      <div className={`${styles.tile} ${styles.lantern}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={styles.lanternHalo} />
        <span className={styles.lanternWrap}>
          <Image
            src={GENERAL_SPRITE_SRCS.paperLanternProp}
            alt=""
            width={520}
            height={1166}
            className={styles.spriteImg}
            unoptimized
          />
        </span>
      </div>
    );
  }

  if (slug === "heres-to-you") {
    return (
      <div className={`${styles.tile} ${styles.toast}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={styles.bottleWrap}>
          <Image
            src={GENERAL_SPRITE_SRCS.heresToYouCork}
            alt=""
            width={480}
            height={146}
            className={styles.corkImg}
            unoptimized
          />
          <Image
            src={GENERAL_SPRITE_SRCS.heresToYouBottle}
            alt=""
            width={480}
            height={1505}
            className={styles.spriteImg}
            unoptimized
          />
        </span>
      </div>
    );
  }

  if (slug === "raise-a-glass") {
    return (
      <div className={`${styles.tile} ${styles.toast}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={`${styles.coupeWrap} ${styles.coupeLeft}`}>
          <Image
            src={GENERAL_SPRITE_SRCS.raiseAGlassCoupe}
            alt=""
            width={520}
            height={801}
            className={styles.spriteImg}
            unoptimized
          />
        </span>
        <span className={`${styles.coupeWrap} ${styles.coupeRight}`}>
          <Image
            src={GENERAL_SPRITE_SRCS.raiseAGlassCoupe}
            alt=""
            width={520}
            height={801}
            className={styles.spriteImg}
            unoptimized
          />
        </span>
      </div>
    );
  }

  /* Full-bleed Atelier Gouache covers */
  const toneClass =
    slug === "sunlit-shutters"
      ? styles.shutters
      : slug === "firefly-jar"
        ? styles.firefly
        : slug === "rainy-window"
          ? styles.rainy
          : slug === "paper-boat"
            ? styles.boat
            : slug === "between-the-pages"
              ? styles.pages
              : slug === "morning-pour"
                ? styles.morningPour
                : slug === "sun-prism"
                  ? styles.sunPrism
                  : slug === "paper-plane"
                    ? styles.paperPlane
                    : slug === "dandelion-wish"
                      ? styles.dandelion
                      : slug === "little-sprout"
                        ? styles.sprout
                        : styles.compass;

  return (
    <div className={`${styles.tile} ${toneClass}`} aria-hidden="true">
      <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
    </div>
  );
}
