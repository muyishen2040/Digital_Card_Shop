"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import type { BirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import {
  BIRTHDAY_SCENE_ARTWORK_SRCS,
  BIRTHDAY_SCENE_SPRITE_SRCS,
  BirthdaySceneCards,
  type BirthdaySceneSlug,
} from "./BirthdaySceneCards";
import styles from "./BirthdayArtCard.module.css";

export const BIRTHDAY_ARTWORK_SRCS: Readonly<Record<BirthdayArtSlug, string>> = {
  "velvet-encore": "/cards/birthday/velvet-encore.webp",
  "birthday-bloom": "/cards/birthday/birthday-bloom.webp",
  "golden-parcel": "/cards/birthday/golden-parcel.webp",
  "another-orbit": "/cards/birthday/another-orbit.webp",
  "birthday-record": "/cards/birthday/birthday-record.webp",
  ...BIRTHDAY_SCENE_ARTWORK_SRCS,
};

export const BIRTHDAY_SPRITE_SRCS = {
  ...BIRTHDAY_SCENE_SPRITE_SRCS,
} as const;

type ClassicBirthdayArtSlug =
  | "velvet-encore"
  | "birthday-bloom"
  | "golden-parcel"
  | "another-orbit"
  | "birthday-record";

function isBirthdaySceneSlug(slug: BirthdayArtSlug): slug is BirthdaySceneSlug {
  return slug in BIRTHDAY_SCENE_ARTWORK_SRCS;
}

const LABELS: Readonly<Record<ClassicBirthdayArtSlug, { card: string; open: string; close: string }>> = {
  "velvet-encore": {
    card: "Velvet Encore birthday greeting card",
    open: "Part the velvet theater curtains",
    close: "Draw the curtains closed",
  },
  "birthday-bloom": {
    card: "Birthday Bloom birthday greeting card",
    open: "Unfurl the botanical birthday card",
    close: "Fold the botanical card closed",
  },
  "golden-parcel": {
    card: "Golden Parcel birthday greeting card",
    open: "Untie the satin ribbon to open the parcel",
    close: "Retie the birthday parcel",
  },
  "another-orbit": {
    card: "Another Orbit birthday greeting card",
    open: "Launch the birthday rocket",
    close: "Return the rocket to the launchpad",
  },
  "birthday-record": {
    card: "Birthday Record birthday greeting card",
    open: "Slide the vinyl record out of its sleeve",
    close: "Slide the vinyl record back into its sleeve",
  },
};

function VinylFace({ recipientName }: { recipientName: string }) {
  return (
    <>
      <span className={styles.vinylSheen} aria-hidden="true" />
      <span className={styles.vinylRunout} aria-hidden="true" />
      <span className={styles.vinylLabel} aria-hidden="true">
        <span className={styles.vinylLabelTop}>Side A · 33⅓</span>
        <span className={styles.vinylLabelBot}>For {recipientName}</span>
      </span>
      <span className={styles.vinylHole} aria-hidden="true" />
    </>
  );
}

/** Shared native React renderer for all Atelier Gouache birthday designs. */
export function BirthdayArtCard({
  design,
  content,
}: {
  design: BirthdayArtSlug;
  content: CardPersonalization;
}) {
  if (isBirthdaySceneSlug(design)) {
    return <BirthdaySceneCards design={design} content={content} />;
  }
  return <ClassicBirthdayArtCard design={design} content={content} />;
}

function ClassicBirthdayArtCard({
  design,
  content,
}: {
  design: ClassicBirthdayArtSlug;
  content: CardPersonalization;
}) {
  const [opened, setOpened] = useState(false);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);
  const note = toPreviewContent(content);
  const label = LABELS[design];
  const artworkSrc = BIRTHDAY_ARTWORK_SRCS[design];

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        noteRef.current?.focus({ preventScroll: true });
      } else {
        openBtnRef.current?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [opened]);

  function toggle() {
    hasInteracted.current = true;
    setOpened((previous) => !previous);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      hasInteracted.current = true;
      setOpened(false);
    }
  }

  if (design === "velvet-encore") {
    return (
      <main
        className={`${styles.root} ${styles.velvetCard} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
        <div className={styles.velvetStage}>
          <div className={styles.velvetProscenium} aria-hidden="true">
            <Image
              src={artworkSrc}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 520px"
              className={styles.coverStretch}
              priority
              unoptimized
            />
          </div>

          <section className={styles.velvetInterior} aria-hidden={!opened} inert={!opened}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.velvetNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1>For {note.recipientName}</h1>
              <div className={styles.playbillRule} aria-hidden="true" />
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
            </article>
          </section>

          <div className={`${styles.curtainHalf} ${styles.curtainLeft}`} aria-hidden="true" />
          <div className={`${styles.curtainHalf} ${styles.curtainRight}`} aria-hidden="true" />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.velvetCurtainBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          >
            <span className={styles.curtainClasp}>
              <span className={styles.curtainKicker}>An Encore</span>
              <span className={styles.curtainTitle}>
                Happy
                <br />
                Birthday
              </span>
              <span className={styles.curtainFor}>For {note.recipientName}</span>
              <svg className={styles.operaFiligree} viewBox="0 0 72 42" fill="none" aria-hidden="true" focusable="false">
                <defs>
                  <linearGradient id="velvetOperaGold" x1="6" y1="6" x2="66" y2="36" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#faecc9" />
                    <stop offset="0.5" stopColor="#cfa257" />
                    <stop offset="1" stopColor="#966828" />
                  </linearGradient>
                </defs>
                <path d="M6 21 C 18 11, 28 11, 36 21 C 44 11, 54 11, 66 21" stroke="url(#velvetOperaGold)" strokeWidth="1.35" />
                <path d="M6 21 C 18 31, 28 31, 36 21 C 44 31, 54 31, 66 21" stroke="url(#velvetOperaGold)" strokeWidth="1.35" />
                <path d="M36 9 L43 21 L36 33 L29 21 Z" fill="url(#velvetOperaGold)" />
                <circle cx="36" cy="21" r="2.2" fill="#47141d" />
              </svg>
            </span>
          </button>

          <button
            type="button"
            className={styles.velvetCloseTassel}
            onClick={toggle}
            disabled={!opened}
            aria-label={label.close}
          >
            <svg viewBox="0 0 32 54" fill="none" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="velvetTasselGold" x1="8" y1="29" x2="24" y2="52" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#f7e5b8" />
                  <stop offset="1" stopColor="#a87632" />
                </linearGradient>
              </defs>
              <path d="M16 0v22" stroke="#e8c67d" strokeWidth="1.8" />
              <circle cx="16" cy="25" r="4.5" fill="#e8c67d" />
              <path d="M11 29h10l3 23H8l3-23Z" fill="url(#velvetTasselGold)" />
            </svg>
          </button>
        </div>
        <span className={styles.srOnly} role="status">
          {opened ? "Curtains parted. Birthday message revealed." : ""}
        </span>
      </main>
    );
  }

  if (design === "birthday-bloom") {
    return (
      <main
        className={`${styles.root} ${styles.bloomCard} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={styles.fullBleedArt} aria-hidden="true">
          <Image
            src={artworkSrc}
            alt=""
            fill
            sizes="100vw"
            className={styles.coverImage}
            priority
            unoptimized
          />
        </div>
        <div className={styles.paperGrain} aria-hidden="true" />

        <section className={styles.bloomInterior} aria-hidden={!opened} inert={!opened}>
          <article
            ref={noteRef}
            className={`${styles.scrollNote} ${styles.bloomNoteInner}`}
            data-card-text-region
            style={cardTextStyle(note.textSize)}
            tabIndex={-1}
            aria-label={`Birthday message for ${note.recipientName}`}
          >
            <h1>For {note.recipientName},</h1>
            <p className={styles.bodyCopy}>{note.message}</p>
            <p className={styles.signature}>— {note.senderName}</p>
          </article>
          <button
            type="button"
            className={`${styles.closeDisc} ${styles.bloomClose}`}
            onClick={toggle}
            disabled={!opened}
            aria-label={label.close}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </section>

        <button
          ref={openBtnRef}
          type="button"
          className={styles.bloomGateBtn}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        >
          <span className={`${styles.gateDoor} ${styles.gateLeft}`} aria-hidden="true" />
          <span className={`${styles.gateDoor} ${styles.gateRight}`} aria-hidden="true" />
          <span className={styles.bloomCenterpiece}>
            <span className={styles.bloomWax} aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none" focusable="false">
                <path d="M14 5 C16.5 9 16.5 12 14 14 C11.5 12 11.5 9 14 5Z" stroke="rgba(255,238,230,0.88)" strokeWidth="1.2" />
                <path d="M14 23 C16.5 19 16.5 16 14 14 C11.5 16 11.5 19 14 23Z" stroke="rgba(255,238,230,0.88)" strokeWidth="1.2" />
                <path d="M5 14 C9 11.5 12 11.5 14 14 C12 16.5 9 16.5 5 14Z" stroke="rgba(255,238,230,0.88)" strokeWidth="1.2" />
                <path d="M23 14 C19 11.5 16 11.5 14 14 C16 16.5 19 16.5 23 14Z" stroke="rgba(255,238,230,0.88)" strokeWidth="1.2" />
                <circle cx="14" cy="14" r="2.2" fill="rgba(255,238,230,0.9)" />
              </svg>
            </span>
            <span className={styles.bloomVeilLabel}>
              <span className={styles.bloomVeilKicker}>Birthday Bloom</span>
              <span className={styles.bloomVeilFor}>For {note.recipientName}</span>
            </span>
          </span>
        </button>

        <span className={styles.srOnly} role="status">
          {opened ? "Botanical card unfurled. Birthday message revealed." : ""}
        </span>
      </main>
    );
  }

  if (design === "golden-parcel") {
    return (
      <main
        className={`${styles.root} ${styles.parcelCard} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={styles.fullBleedArt} aria-hidden="true">
          <Image
            src={artworkSrc}
            alt=""
            fill
            sizes="100vw"
            className={styles.coverImage}
            priority
            unoptimized
          />
        </div>
        <div className={styles.parcelVignette} aria-hidden="true" />
        <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />

        <section className={styles.parcelInterior} aria-hidden={!opened} inert={!opened}>
          <article
            ref={noteRef}
            className={`${styles.scrollNote} ${styles.parcelNoteInner}`}
            data-card-text-region
            style={cardTextStyle(note.textSize)}
            tabIndex={-1}
            aria-label={`Birthday message for ${note.recipientName}`}
          >
            <div className={styles.parcelCrest} aria-hidden="true">✦</div>
            <h1>For {note.recipientName},</h1>
            <p className={styles.bodyCopy}>{note.message}</p>
            <p className={styles.signature}>— {note.senderName}</p>
          </article>
          <button
            type="button"
            className={`${styles.closeDisc} ${styles.parcelClose}`}
            onClick={toggle}
            disabled={!opened}
            aria-label={label.close}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </section>

        <button
          ref={openBtnRef}
          type="button"
          className={styles.parcelWrapBtn}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        >
          <span className={`${styles.wrapPanel} ${styles.wrapLeft}`} aria-hidden="true" />
          <span className={`${styles.wrapPanel} ${styles.wrapRight}`} aria-hidden="true" />
          <span className={styles.ribbonV} aria-hidden="true" />
          <span className={styles.ribbonH} aria-hidden="true" />
          <svg className={styles.satinBow} viewBox="0 0 152 116" fill="none" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="parcelBowGold" x1="0" y1="0" x2="152" y2="116" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#faecc9" />
                <stop offset="48%" stopColor="#c9a059" />
                <stop offset="100%" stopColor="#8c6228" />
              </linearGradient>
            </defs>
            <path d="M70 55L36 106L55 99L73 60Z" fill="url(#parcelBowGold)" />
            <path d="M82 55L116 106L97 99L79 60Z" fill="url(#parcelBowGold)" />
            <path d="M76 54C55 18 16 25 18 52C20 75 55 70 76 54Z" fill="url(#parcelBowGold)" stroke="#f8e8be" strokeWidth="1" />
            <path d="M76 54C97 18 136 25 134 52C132 75 97 70 76 54Z" fill="url(#parcelBowGold)" stroke="#f8e8be" strokeWidth="1" />
            <rect x="65" y="44" width="22" height="21" rx="6" fill="#ecd29a" stroke="#996f32" strokeWidth="1.1" />
          </svg>
          <span className={styles.giftTag}>For {note.recipientName}</span>
        </button>

        <span className={styles.srOnly} role="status">
          {opened ? "Parcel untied. Birthday message revealed." : ""}
        </span>
      </main>
    );
  }

  if (design === "another-orbit") {
    return (
      <main
        className={`${styles.root} ${styles.orbitCard} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={styles.fullBleedArt} aria-hidden="true">
          <Image
            src={artworkSrc}
            alt=""
            fill
            sizes="100vw"
            className={styles.orbitImage}
            priority
            unoptimized
          />
        </div>
        <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
        <svg className={styles.orbitTrail} viewBox="0 0 390 660" fill="none" aria-hidden="true" focusable="false">
          <path
            d="M195 480 Q 250 320 300 130"
            stroke="#e4c587"
            strokeWidth="1.1"
            strokeDasharray="3 7"
            opacity={opened ? 0.58 : 0.25}
          />
        </svg>

        <button
          ref={openBtnRef}
          type="button"
          className={styles.orbitRocketBtn}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        >
          <svg className={styles.rocketSvg} viewBox="0 0 92 148" fill="none" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="orbitHull" x1="24" y1="16" x2="68" y2="106" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fbf4e6" />
                <stop offset="65%" stopColor="#e4d4be" />
                <stop offset="100%" stopColor="#bfa88c" />
              </linearGradient>
              <linearGradient id="orbitNose" x1="30" y1="8" x2="62" y2="46" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#d87b5e" />
                <stop offset="100%" stopColor="#9c4832" />
              </linearGradient>
            </defs>
            <path className={styles.rocketFlame} d="M46 142 C 36 126 39 112 46 108 C 53 112 56 126 46 142 Z" fill="#f7c86a" />
            <path d="M27 84 L12 108 L29 102 Z" fill="#b45940" />
            <path d="M65 84 L80 108 L63 102 Z" fill="#b45940" />
            <path d="M46 10 C 62 28 66 56 64 98 L28 98 C 26 56 30 28 46 10 Z" fill="url(#orbitHull)" stroke="#f6ebd6" strokeWidth="0.8" />
            <path d="M46 10 C 55 20 60 32 62 42 L30 42 C 32 32 37 20 46 10 Z" fill="url(#orbitNose)" />
            <rect x="33" y="98" width="26" height="9" rx="2" fill="#c99f58" />
            <circle cx="46" cy="63" r="11" fill="#182a4e" stroke="#d8b068" strokeWidth="2.4" />
            <circle cx="43" cy="60" r="3" fill="rgba(255,244,218,0.55)" />
          </svg>
        </button>

        <section className={styles.orbitInterior} aria-hidden={!opened} inert={!opened}>
          <article
            ref={noteRef}
            className={`${styles.scrollNote} ${styles.orbitNoteInner}`}
            data-card-text-region
            style={cardTextStyle(note.textSize)}
            tabIndex={-1}
            aria-label={`Birthday message for ${note.recipientName}`}
          >
            <h1>For {note.recipientName}</h1>
            <p className={styles.bodyCopy}>{note.message}</p>
            <p className={styles.signature}>— {note.senderName}</p>
          </article>
        </section>

        <span className={styles.srOnly} role="status">
          {opened ? "Rocket launched. Birthday message revealed." : ""}
        </span>
      </main>
    );
  }

  /* birthday-record */
  return (
    <main
      className={`${styles.root} ${styles.recordCard} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />

      <button
        type="button"
        className={styles.openVinylCrown}
        onClick={toggle}
        disabled={!opened}
        aria-label={label.close}
      >
        <VinylFace recipientName={note.recipientName} />
      </button>

      <section className={styles.recordInterior} aria-hidden={!opened} inert={!opened}>
        <div className={styles.blueNoteBand}>
          <h1>For {note.recipientName},</h1>
        </div>
        <article
          ref={noteRef}
          className={`${styles.scrollNote} ${styles.blueNoteBody}`}
          data-card-text-region
          style={cardTextStyle(note.textSize)}
          tabIndex={-1}
          aria-label={`Birthday message for ${note.recipientName}`}
        >
          <p className={styles.bodyCopy}>{note.message}</p>
          <p className={styles.signature}>— {note.senderName}</p>
        </article>
      </section>

      <div className={styles.recordAssembly}>
        <button
          ref={openBtnRef}
          type="button"
          className={styles.recordTrigger}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        >
          <span className={styles.vinylDisc} aria-hidden="true">
            <VinylFace recipientName={note.recipientName} />
          </span>
          <span className={styles.albumJacket}>
            <Image
              src={artworkSrc}
              alt=""
              fill
              sizes="(max-width: 600px) 92vw, 380px"
              className={styles.coverImage}
              priority
              unoptimized
            />
            <span className={styles.albumSpine} aria-hidden="true" />
            <span className={styles.albumStrip}>
              <span className={styles.albumStripTitle}>Birthday Record</span>
              <span className={styles.albumStripMeta}>For {note.recipientName}</span>
            </span>
          </span>
        </button>
      </div>

      <span className={styles.srOnly} role="status">
        {opened ? "Vinyl record slid out. Birthday message revealed." : ""}
      </span>
    </main>
  );
}
