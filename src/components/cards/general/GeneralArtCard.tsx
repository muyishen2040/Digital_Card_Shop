"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import type { GeneralArtSlug } from "@/lib/cards/general/designs";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import {
  GENERAL_SCENE_ARTWORK_SRCS,
  GENERAL_SCENE_SPRITE_SRCS,
  GeneralSceneCards,
  type GeneralSceneSlug,
} from "./GeneralSceneCards";
import styles from "./GeneralArtCard.module.css";

/** Primary backdrop artwork per General Atelier card slug. */
export const GENERAL_ARTWORK_SRCS: Readonly<Record<GeneralArtSlug, string>> = {
  "paper-lantern": "/cards/general/paper-lantern.webp",
  "heres-to-you": "/cards/general/heres-to-you.webp",
  "raise-a-glass": "/cards/general/raise-a-glass.webp",
  ...GENERAL_SCENE_ARTWORK_SRCS,
};

/** Hand-painted transparent foreground sprites and layered backdrops for animated card objects. */
export const GENERAL_SPRITE_SRCS = {
  paperLanternProp: "/cards/general/paper-lantern-prop.webp",
  heresToYouBottle: "/cards/general/heres-to-you-bottle.webp",
  heresToYouCork: "/cards/general/heres-to-you-cork.webp",
  raiseAGlassCoupe: "/cards/general/raise-a-glass-coupe.webp",
  ...GENERAL_SCENE_SPRITE_SRCS,
} as const;

type ClassicGeneralArtSlug = "paper-lantern" | "heres-to-you" | "raise-a-glass";

function isGeneralSceneSlug(slug: GeneralArtSlug): slug is GeneralSceneSlug {
  return slug in GENERAL_SCENE_ARTWORK_SRCS;
}

const labels: Readonly<Record<ClassicGeneralArtSlug, { card: string; open: string; close: string }>> = {
  "paper-lantern": {
    card: "Paper Lantern greeting card",
    open: "Kindle and release the paper lantern",
    close: "Call the paper lantern back down",
  },
  "heres-to-you": {
    card: "Here's to You celebration card",
    open: "Pop the champagne cork to read the celebration note",
    close: "Close the celebration note",
  },
  "raise-a-glass": {
    card: "Raise a Glass toast card",
    open: "Clink the champagne glasses to read the toast",
    close: "Close the toast note",
  },
};

/** Native React Atelier Gouache renderer for all General Art cards. */
export function GeneralArtCard({
  design,
  content,
}: {
  design: GeneralArtSlug;
  content: CardPersonalization;
}) {
  if (isGeneralSceneSlug(design)) {
    return <GeneralSceneCards design={design} content={content} />;
  }
  return <ClassicGeneralArtCard design={design} content={content} />;
}

function ClassicGeneralArtCard({
  design,
  content,
}: {
  design: ClassicGeneralArtSlug;
  content: CardPersonalization;
}) {
  const [opened, setOpened] = useState(false);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);

  const note = toPreviewContent(content);
  const label = labels[design];
  const backdropSrc = GENERAL_ARTWORK_SRCS[design];

  useEffect(() => {
    if (!hasInteracted.current) return;
    if (opened) {
      noteRef.current?.focus();
    } else {
      openBtnRef.current?.focus();
    }
  }, [opened]);

  function toggle() {
    hasInteracted.current = true;
    setOpened((prev) => !prev);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      hasInteracted.current = true;
      setOpened(false);
    }
  }

  if (design === "paper-lantern") {
    return (
      <main
        className={`${styles.root} ${styles.lanternCard} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={styles.fullBleedArt} aria-hidden="true">
          <Image
            src={backdropSrc}
            alt=""
            fill
            sizes="100vw"
            className={styles.coverImage}
            priority
            unoptimized
          />
        </div>
        <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
        <div className={styles.lanternHalo} aria-hidden="true" />

        <button
          ref={openBtnRef}
          type="button"
          className={styles.lanternBtn}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        >
          <span className={styles.lanternSpriteWrap} aria-hidden="true">
            <Image
              src={GENERAL_SPRITE_SRCS.paperLanternProp}
              alt=""
              width={520}
              height={1166}
              className={styles.lanternSprite}
              priority
              unoptimized
            />
          </span>
          <span className={styles.lanternFor}>For {note.recipientName}</span>
        </button>

        <span className={`${styles.ember} ${styles.ember1}`} aria-hidden="true" />
        <span className={`${styles.ember} ${styles.ember2}`} aria-hidden="true" />
        <span className={`${styles.ember} ${styles.ember3}`} aria-hidden="true" />
        <span className={`${styles.ember} ${styles.ember4}`} aria-hidden="true" />

        <section className={styles.lanternInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.lanternLetter}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.lanternNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Message for ${note.recipientName}`}
            >
              <h1>For {note.recipientName},</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.lanternClose}`}
              onClick={toggle}
              disabled={!opened}
              aria-label={label.close}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </section>

        <span className={styles.srOnly} role="status">
          {opened ? "Paper lantern released into the sky. Message revealed." : ""}
        </span>
      </main>
    );
  }

  if (design === "heres-to-you") {
    return (
      <main
        className={`${styles.root} ${styles.toastBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={styles.toastStage}>
          <div className={styles.fullBleedArt} aria-hidden="true">
            <Image
              src={backdropSrc}
              alt=""
              fill
              sizes="(max-width: 560px) 100vw, 560px"
              className={styles.coverImage}
              priority
              unoptimized
            />
          </div>
          <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.bottleBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          >
            <span className={styles.bottleAssembly}>
              <Image
                src={GENERAL_SPRITE_SRCS.heresToYouCork}
                alt=""
                width={480}
                height={146}
                className={styles.corkSprite}
                priority
                unoptimized
              />
              <Image
                src={GENERAL_SPRITE_SRCS.heresToYouBottle}
                alt=""
                width={480}
                height={1505}
                className={styles.bottleSprite}
                priority
                unoptimized
              />
              <span className={styles.bottleLabelFor}>
                For
                <br />
                {note.recipientName}
              </span>
            </span>
          </button>

          <span className={`${styles.bubble} ${styles.bubble1}`} aria-hidden="true" />
          <span className={`${styles.bubble} ${styles.bubble2}`} aria-hidden="true" />
          <span className={`${styles.bubble} ${styles.bubble3}`} aria-hidden="true" />
          <span className={`${styles.bubble} ${styles.bubble4}`} aria-hidden="true" />
          <span className={`${styles.bubble} ${styles.bubble5}`} aria-hidden="true" />
          <span className={`${styles.bubble} ${styles.bubble6}`} aria-hidden="true" />

          <section className={styles.toastInterior} aria-hidden={!opened} inert={!opened}>
            <div className={styles.toastCard}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.toastNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Celebration message for ${note.recipientName}`}
              >
                <h1>Here&apos;s to you, {note.recipientName}</h1>
                <div className={styles.toastRule} aria-hidden="true" />
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.toastClose}`}
                onClick={toggle}
                disabled={!opened}
                aria-label={label.close}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          </section>
        </div>

        <span className={styles.srOnly} role="status">
          {opened ? "Champagne cork popped. Celebration message revealed." : ""}
        </span>
      </main>
    );
  }

  /* raise-a-glass */
  return (
    <main
      className={`${styles.root} ${styles.toastBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div className={styles.toastStage}>
        <div className={styles.fullBleedArt} aria-hidden="true">
          <Image
            src={backdropSrc}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.coverImage}
            priority
            unoptimized
          />
        </div>
        <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />

        <button
          ref={openBtnRef}
          type="button"
          className={styles.coupeBtn}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        >
          <span className={styles.coupeFor}>For {note.recipientName}</span>
          <span className={styles.coupesPair} aria-hidden="true">
            <span className={`${styles.coupeWrap} ${styles.coupeLeft}`}>
              <Image
                src={GENERAL_SPRITE_SRCS.raiseAGlassCoupe}
                alt=""
                width={520}
                height={801}
                className={styles.coupeSprite}
                priority
                unoptimized
              />
            </span>
            <span className={`${styles.coupeWrap} ${styles.coupeRight}`}>
              <Image
                src={GENERAL_SPRITE_SRCS.raiseAGlassCoupe}
                alt=""
                width={520}
                height={801}
                className={styles.coupeSprite}
                priority
                unoptimized
              />
            </span>
          </span>
        </button>

        <span className={styles.clinkRing} aria-hidden="true" />
        <span className={`${styles.bubble} ${styles.bubble1}`} aria-hidden="true" />
        <span className={`${styles.bubble} ${styles.bubble2}`} aria-hidden="true" />
        <span className={`${styles.bubble} ${styles.bubble3}`} aria-hidden="true" />
        <span className={`${styles.bubble} ${styles.bubble4}`} aria-hidden="true" />
        <span className={`${styles.bubble} ${styles.bubble5}`} aria-hidden="true" />
        <span className={`${styles.bubble} ${styles.bubble6}`} aria-hidden="true" />

        <section className={styles.toastInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.toastCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.toastNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Toast message for ${note.recipientName}`}
            >
              <h1>For {note.recipientName},</h1>
              <div className={styles.toastRule} aria-hidden="true" />
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.toastClose}`}
              onClick={toggle}
              disabled={!opened}
              aria-label={label.close}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </section>
      </div>

      <span className={styles.srOnly} role="status">
        {opened ? "Champagne glasses clinked. Toast message revealed." : ""}
      </span>
    </main>
  );
}
