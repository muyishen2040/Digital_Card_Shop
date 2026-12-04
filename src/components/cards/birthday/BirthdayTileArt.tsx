import Image from "next/image";
import type { BirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { BIRTHDAY_ARTWORK_SRCS } from "./BirthdayArtCard";
import styles from "./BirthdayTileArt.module.css";

/** Miniature gallery thumbnails matching the five Atelier Gouache birthday covers. */
export function BirthdayTileArt({ slug }: { slug: BirthdayArtSlug }) {
  const src = BIRTHDAY_ARTWORK_SRCS[slug];

  if (slug === "velvet-encore") {
    return (
      <div className={`${styles.tile} ${styles.velvet}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.stretch} unoptimized />
        <span className={styles.velvetCurtains} />
        <span className={styles.velvetEmblem}>✦</span>
      </div>
    );
  }

  if (slug === "birthday-bloom") {
    return (
      <div className={`${styles.tile} ${styles.bloom}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={styles.bloomVeil} />
        <span className={styles.bloomSeal} />
      </div>
    );
  }

  if (slug === "golden-parcel") {
    return (
      <div className={`${styles.tile} ${styles.parcel}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={styles.parcelRibbonV} />
        <span className={styles.parcelRibbonH} />
        <span className={styles.parcelKnot} />
      </div>
    );
  }

  if (slug === "another-orbit") {
    return (
      <div className={`${styles.tile} ${styles.orbit}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <svg className={styles.orbitRocket} viewBox="0 0 92 148" fill="none" focusable="false">
          <path d="M46 142 C 36 126 39 112 46 108 C 53 112 56 126 46 142 Z" fill="#f7c86a" />
          <path d="M27 84 L12 108 L29 102 Z" fill="#b45940" />
          <path d="M65 84 L80 108 L63 102 Z" fill="#b45940" />
          <path d="M46 10 C 62 28 66 56 64 98 L28 98 C 26 56 30 28 46 10 Z" fill="#f2e6d4" />
          <path d="M46 10 C 55 20 60 32 62 42 L30 42 C 32 32 37 20 46 10 Z" fill="#c76649" />
          <circle cx="46" cy="63" r="11" fill="#182a4e" stroke="#d8b068" strokeWidth="2.4" />
        </svg>
      </div>
    );
  }

  /* birthday-record */
  return (
    <div className={`${styles.tile} ${styles.record}`} aria-hidden="true">
      <div className={styles.recordWrap}>
        <span className={styles.recordLp}>
          <span className={styles.recordLpLabel} />
        </span>
        <span className={styles.recordSleeve}>
          <Image src={src} alt="" fill sizes="(max-width: 560px) 75vw, 260px" className={styles.cover} unoptimized />
        </span>
      </div>
    </div>
  );
}
