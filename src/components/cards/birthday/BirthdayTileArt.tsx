import Image from "next/image";
import type { BirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { BIRTHDAY_ARTWORK_SRCS } from "./BirthdayArtCard";
import styles from "./BirthdayTileArt.module.css";

/** Antique-gold opera filigree clasp for the Velvet Encore gallery tile. */
function VelvetFiligreeClasp() {
  return (
    <svg className={styles.velvetClasp} viewBox="0 0 120 68" fill="none" focusable="false">
      <defs>
        <linearGradient id="tileVelvetGold" x1="12" y1="8" x2="108" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdf1cf" />
          <stop offset="42%" stopColor="#d9af62" />
          <stop offset="78%" stopColor="#a77832" />
          <stop offset="100%" stopColor="#f0d593" />
        </linearGradient>
        <radialGradient id="tileVelvetCore" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#7b1d2e" />
          <stop offset="70%" stopColor="#460d18" />
          <stop offset="100%" stopColor="#2a060d" />
        </radialGradient>
      </defs>
      {/* Delicate outer filigree wings */}
      <path
        d="M10 34 C 22 20, 38 19, 49 34 C 38 49, 22 48, 10 34 Z"
        stroke="url(#tileVelvetGold)"
        strokeWidth="1.45"
        fill="rgba(54, 10, 18, 0.35)"
      />
      <path
        d="M110 34 C 98 20, 82 19, 71 34 C 82 49, 98 48, 110 34 Z"
        stroke="url(#tileVelvetGold)"
        strokeWidth="1.45"
        fill="rgba(54, 10, 18, 0.35)"
      />
      <path
        d="M18 34 C 27 26, 37 26, 44 34 C 37 42, 27 42, 18 34 Z"
        stroke="url(#tileVelvetGold)"
        strokeWidth="0.95"
        opacity="0.85"
      />
      <path
        d="M102 34 C 93 26, 83 26, 76 34 C 83 42, 93 42, 102 34 Z"
        stroke="url(#tileVelvetGold)"
        strokeWidth="0.95"
        opacity="0.85"
      />
      {/* Corner scroll curls & finials */}
      <path d="M29 22 C 34 15, 44 14, 51 21" stroke="url(#tileVelvetGold)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M29 46 C 34 53, 44 54, 51 47" stroke="url(#tileVelvetGold)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M91 22 C 86 15, 76 14, 69 21" stroke="url(#tileVelvetGold)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M91 46 C 86 53, 76 54, 69 47" stroke="url(#tileVelvetGold)" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="8" cy="34" r="2.2" fill="url(#tileVelvetGold)" />
      <circle cx="112" cy="34" r="2.2" fill="url(#tileVelvetGold)" />
      {/* Center scalloped medallion */}
      <path
        d="M60 8 L76 34 L60 60 L44 34 Z"
        fill="url(#tileVelvetGold)"
        stroke="#fef4d8"
        strokeWidth="0.8"
      />
      <path
        d="M60 14 L71.5 34 L60 54 L48.5 34 Z"
        fill="url(#tileVelvetCore)"
        stroke="#f5dca0"
        strokeWidth="0.9"
      />
      {/* Fine engraved starburst inside the enamel core */}
      <path
        d="M60 22 L62.3 31.7 L69.5 34 L62.3 36.3 L60 46 L57.7 36.3 L50.5 34 L57.7 31.7 Z"
        fill="url(#tileVelvetGold)"
      />
      <circle cx="60" cy="34" r="1.8" fill="#fef5dc" />
    </svg>
  );
}

/** Hand-poured rose-terracotta botanical wax seal for the Birthday Bloom tile. */
function BloomWaxSeal() {
  return (
    <svg className={styles.bloomSealSvg} viewBox="0 0 64 64" fill="none" focusable="false">
      <defs>
        <radialGradient id="tileBloomWax" cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ebb0a4" />
          <stop offset="46%" stopColor="#c7756a" />
          <stop offset="86%" stopColor="#944740" />
          <stop offset="100%" stopColor="#77342e" />
        </radialGradient>
        <radialGradient id="tileBloomWell" cx="62%" cy="66%" r="64%">
          <stop offset="0%" stopColor="#d48479" />
          <stop offset="72%" stopColor="#ae5a51" />
          <stop offset="100%" stopColor="#893e38" />
        </radialGradient>
      </defs>
      {/* Organic hand-poured outer wax puddle */}
      <path
        d="M32 4.5 C38.5 4.2 44.5 6.8 49.4 10.6 C54.4 14.5 58.6 19.8 59.3 26.5 C60.1 33.4 58.2 40.8 54.4 46.8 C50.5 52.8 44.2 57.6 37 59.1 C29.8 60.5 21.8 58.8 15.8 54.4 C9.8 50 5.4 43.2 4.7 35.8 C4 28.4 6.4 20.6 11.2 14.8 C16 9 23.8 4.9 32 4.5 Z"
        fill="url(#tileBloomWax)"
      />
      {/* Specular wax lip catchlight */}
      <path
        d="M14.5 16.5 C19.5 10.6 26.8 7.8 34.8 8.2"
        stroke="rgba(255, 236, 228, 0.55)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Stamped inner circular impression */}
      <circle cx="32" cy="32" r="20.5" fill="url(#tileBloomWell)" stroke="rgba(104, 38, 32, 0.45)" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="19" stroke="rgba(255, 228, 220, 0.34)" strokeWidth="0.9" />
      {/* Embossed 4-petal botanical bloom + sepals */}
      <g stroke="rgba(255, 238, 231, 0.9)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 18 C35.5 23.2 35.5 27.8 32 31.2 C28.5 27.8 28.5 23.2 32 18 Z" fill="rgba(255, 232, 224, 0.16)" />
        <path d="M32 46 C35.5 40.8 35.5 36.2 32 32.8 C28.5 36.2 28.5 40.8 32 46 Z" fill="rgba(255, 232, 224, 0.16)" />
        <path d="M18 32 C23.2 28.5 27.8 28.5 31.2 32 C27.8 35.5 23.2 35.5 18 32 Z" fill="rgba(255, 232, 224, 0.16)" />
        <path d="M46 32 C40.8 28.5 36.2 28.5 32.8 32 C36.2 35.5 40.8 35.5 46 32 Z" fill="rgba(255, 232, 224, 0.16)" />
      </g>
      {/* Subtle diagonal botanical leaves */}
      <g stroke="rgba(255, 232, 224, 0.65)" strokeWidth="1.05" strokeLinecap="round">
        <path d="M23.5 23.5 L27.6 27.6" />
        <path d="M40.5 23.5 L36.4 27.6" />
        <path d="M23.5 40.5 L27.6 36.4" />
        <path d="M40.5 40.5 L36.4 36.4" />
      </g>
      <circle cx="32" cy="32" r="2.7" fill="rgba(255, 238, 230, 0.92)" />
    </svg>
  );
}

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
      {/* Flowing notched ribbon tails */}
      <path d="M74 58 L38 112 L52 104 L59 116 L78 63 Z" fill="url(#tileBowBright)" stroke="#9e7232" strokeWidth="0.9" />
      <path d="M86 58 L122 112 L108 104 L101 116 L82 63 Z" fill="url(#tileBowBright)" stroke="#9e7232" strokeWidth="0.9" />
      {/* Inner loop depth folds */}
      <path d="M78 52 C56 38 26 42 26 57 C26 70 56 68 78 56 Z" fill="url(#tileBowShadow)" />
      <path d="M82 52 C104 38 134 42 134 57 C134 70 104 68 82 56 Z" fill="url(#tileBowShadow)" />
      {/* Sculpted foreground satin loops */}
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
      {/* Satin highlight creases inside each loop */}
      <path d="M29 45 C37 32 56 34 71 49" stroke="rgba(255, 250, 232, 0.7)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M131 45 C123 32 104 34 89 49" stroke="rgba(255, 250, 232, 0.7)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M31 55 C45 60 60 58 72 54" stroke="rgba(116, 77, 26, 0.55)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M129 55 C115 60 100 58 88 54" stroke="rgba(116, 77, 26, 0.55)" strokeWidth="1.2" strokeLinecap="round" />
      {/* Pleated satin center knot */}
      <rect x="68" y="42" width="24" height="22" rx="7" fill="url(#tileBowKnot)" stroke="#8b5f24" strokeWidth="1.1" />
      <path d="M74 44 C76 50 76 56 74 62" stroke="rgba(255, 248, 224, 0.55)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M86 44 C84 50 84 56 86 62" stroke="rgba(120, 80, 28, 0.45)" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/** Miniature gallery thumbnails matching the five Atelier Gouache birthday covers. */
export function BirthdayTileArt({ slug }: { slug: BirthdayArtSlug }) {
  const src = BIRTHDAY_ARTWORK_SRCS[slug];

  if (slug === "velvet-encore") {
    return (
      <div className={`${styles.tile} ${styles.velvet}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.stretch} unoptimized />
        <div className={styles.velvetCurtains}>
          <span className={`${styles.velvetPanel} ${styles.velvetLeft}`} />
          <span className={`${styles.velvetPanel} ${styles.velvetRight}`} />
        </div>
        <VelvetFiligreeClasp />
      </div>
    );
  }

  if (slug === "birthday-bloom") {
    return (
      <div className={`${styles.tile} ${styles.bloom}`} aria-hidden="true">
        <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
        <div className={styles.bloomGate}>
          <span className={`${styles.bloomDoor} ${styles.bloomDoorLeft}`} />
          <span className={`${styles.bloomDoor} ${styles.bloomDoorRight}`} />
        </div>
        <BloomWaxSeal />
      </div>
    );
  }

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

  /* Full-bleed Atelier Gouache birthday scene covers */
  const toneClass =
    slug === "patisserie-box"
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
                : styles.globe;

  return (
    <div className={`${styles.tile} ${toneClass}`} aria-hidden="true">
      <Image src={src} alt="" fill sizes="(max-width: 560px) 90vw, 350px" className={styles.cover} unoptimized />
    </div>
  );
}
