import Image from "next/image";
import type { BirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { BIRTHDAY_ARTWORK_SRCS, BIRTHDAY_SPRITE_SRCS } from "./BirthdayArtCard";
import styles from "./BirthdayTileArt.module.css";

/** Dimensional champagne-satin gift bow for the Golden Parcel tile. */
function ParcelSatinBow() {
  return (
    <svg className={styles.parcelBowSvg} viewBox="0 0 160 124" fill="none" focusable="false">
      <defs>
        <linearGradient id="tileBowBright" x1="20" y1="16" x2="140" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdf3d7" />
          <stop offset="44%" stopColor="#d9b168" />
          <stop offset="100%" stopColor="#94682b" />
        </linearGradient>
        <linearGradient id="tileBowShadow" x1="80" y1="26" x2="80" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9d7132" />
          <stop offset="100%" stopColor="#6b481b" />
        </linearGradient>
        <linearGradient id="tileBowKnot" x1="68" y1="40" x2="92" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef5db" />
          <stop offset="50%" stopColor="#d5ab60" />
          <stop offset="100%" stopColor="#8c6026" />
        </linearGradient>
      </defs>
      <path d="M74 58 L38 112 L52 104 L59 116 L78 63 Z" fill="url(#tileBowBright)" stroke="#9e7232" strokeWidth="0.9" />
      <path d="M86 58 L122 112 L108 104 L101 116 L82 63 Z" fill="url(#tileBowBright)" stroke="#9e7232" strokeWidth="0.9" />
      <path d="M78 52 C56 38 26 42 26 57 C26 70 56 68 78 56 Z" fill="url(#tileBowShadow)" />
      <path d="M82 52 C104 38 134 42 134 57 C134 70 104 68 82 56 Z" fill="url(#tileBowShadow)" />
      <path
        d="M78 53 C60 16 14 21 17 50 C19.5 72 56 68 78 55 Z"
        fill="url(#tileBowBright)"
        stroke="#fef4d8"
        strokeWidth="1.15"
      />
      <path
        d="M82 53 C100 16 146 21 143 50 C140.5 72 104 68 82 55 Z"
        fill="url(#tileBowBright)"
        stroke="#fef4d8"
        strokeWidth="1.15"
      />
      <path d="M29 45 C37 32 56 34 71 49" stroke="rgba(255, 250, 232, 0.7)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M131 45 C123 32 104 34 89 49" stroke="rgba(255, 250, 232, 0.7)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M31 55 C45 60 60 58 72 54" stroke="rgba(116, 77, 26, 0.55)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M129 55 C115 60 100 58 88 54" stroke="rgba(116, 77, 26, 0.55)" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="68" y="42" width="24" height="22" rx="7" fill="url(#tileBowKnot)" stroke="#8b5f24" strokeWidth="1.1" />
      <path d="M74 44 C76 50 76 56 74 62" stroke="rgba(255, 248, 224, 0.55)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M86 44 C84 50 84 56 86 62" stroke="rgba(120, 80, 28, 0.45)" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/** Miniature gallery thumbnails matching all Atelier Gouache birthday covers. */
export function BirthdayTileArt({ slug }: { slug: BirthdayArtSlug }) {
  const src = BIRTHDAY_ARTWORK_SRCS[slug];

  if (slug === "golden-parcel") {
    return (
      <div className={`${styles.tile} ${styles.parcel}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={styles.parcelRibbonV} />
        <span className={styles.parcelRibbonH} />
        <ParcelSatinBow />
      </div>
    );
  }

  if (slug === "another-orbit") {
    return (
      <div className={`${styles.tile} ${styles.orbit}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={styles.orbitRocketWrap}>
          <Image
            src={BIRTHDAY_SPRITE_SRCS.anotherOrbitRocket}
            alt=""
            width={333}
            height={900}
            className={styles.orbitRocketImg}
            unoptimized
          />
        </span>
      </div>
    );
  }

  if (slug === "birthday-record") {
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

  if (slug === "lucky-year-ticket") {
    return (
      <div className={`${styles.tile} ${styles.luckyTicket}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <span className={styles.ticketGoldSeal}>
          <svg className={styles.ticketSealSvg} viewBox="0 0 100 100" fill="none" focusable="false">
            <circle cx="50" cy="50" r="42" stroke="rgba(104, 70, 20, 0.36)" strokeWidth="1.2" />
            <circle cx="50" cy="50" r="36" stroke="rgba(255, 248, 218, 0.5)" strokeWidth="1" strokeDasharray="2 4" />
            <path
              d="M50 22 L50 78 M22 50 L78 50 M34 34 L66 66 M66 34 L34 66"
              stroke="rgba(104, 70, 20, 0.38)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M50 38 L53.5 46.5 L62 50 L53.5 53.5 L50 62 L46.5 53.5 L38 50 L46.5 46.5 Z"
              fill="rgba(104, 70, 20, 0.4)"
            />
          </svg>
        </span>
      </div>
    );
  }

  /* Full-bleed Atelier Gouache birthday covers (Velvet Encore, Birthday Bloom, & scene cards) */
  const toneClass =
    slug === "velvet-encore"
      ? styles.velvet
      : slug === "birthday-bloom"
        ? styles.bloom
        : slug === "patisserie-box"
          ? styles.patisserie
          : slug === "birthday-sparkler"
            ? styles.sparkler
            : slug === "instant-keepsake"
              ? styles.keepsake
              : slug === "festive-cracker"
                ? styles.cracker
                : slug === "music-box"
                  ? styles.musicBox
                  : slug === "wish-balloons"
                    ? styles.balloons
                    : slug === "birthday-pinata"
                      ? styles.pinata
                      : slug === "cake-ribbon-pull"
                        ? styles.cakeRibbon
                        : slug === "birthday-capsule"
                          ? styles.capsule
                          : slug === "cherry-on-top"
                            ? styles.cherry
                            : slug === "birthday-fireworks"
                              ? styles.fireworks
                              : styles.globe;

  return (
    <div className={`${styles.tile} ${toneClass}`} aria-hidden="true">
      <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
    </div>
  );
}
