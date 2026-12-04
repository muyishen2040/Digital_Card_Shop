"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CardPersonalization } from "@/types/card";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import styles from "./SunshineCard.module.css";

export const SUNSHINE_ARTWORK_SRC = "/cards/little-sunshine/botanical.webp";

function SunSealEmblem() {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
      <circle cx="18" cy="18" r="5.2" stroke="currentColor" strokeWidth="1.25" />
      <g stroke="currentColor" strokeWidth="1.15" strokeLinecap="round">
        <path d="M18 4.5v5M18 26.5v5M4.5 18h5M26.5 18h5" />
        <path d="M8.5 8.5l3.5 3.5M24 24l3.5 3.5M27.5 8.5L24 12M12 24l-3.5 3.5" />
      </g>
      <g fill="currentColor" opacity="0.78">
        <circle cx="18" cy="2.2" r="0.9" />
        <circle cx="18" cy="33.8" r="0.9" />
        <circle cx="2.2" cy="18" r="0.9" />
        <circle cx="33.8" cy="18" r="0.9" />
      </g>
    </svg>
  );
}

/** A recipient-only card with no instructions or storefront elements. */
export function SunshineCard({ content }: { content: CardPersonalization }) {
  type Phase = "closed" | "opening" | "open" | "closing";
  const [phase, setPhase] = useState<Phase>("closed");
  const envelopeRef = useRef<HTMLButtonElement>(null);
  const letterRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);
  const note = toPreviewContent(content);
  const revealed = phase === "opening" || phase === "open";

  useEffect(() => {
    if (phase === "open") {
      letterRef.current?.focus();
    } else if (phase === "closed" && hasInteracted.current) {
      envelopeRef.current?.focus();
    }
  }, [phase]);

  // Transition events drive the state; this fallback also handles interrupted animations.
  useEffect(() => {
    if (phase !== "opening" && phase !== "closing") return;
    const timeout = window.setTimeout(() => {
      setPhase(phase === "opening" ? "open" : "closed");
    }, 1600);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function openEnvelope() {
    if (phase !== "closed") return;
    hasInteracted.current = true;
    setPhase(prefersReducedMotion() ? "open" : "opening");
  }

  function foldLetter() {
    if (phase !== "open") return;
    setPhase(prefersReducedMotion() ? "closed" : "closing");
  }

  function onLetterTransitionEnd(event: React.TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    if (phase === "opening") setPhase("open");
  }

  function onFlapTransitionEnd(event: React.TransitionEvent<HTMLSpanElement>) {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    if (phase === "closing") setPhase("closed");
  }

  return (
    <main
      className={`${styles.card} ${revealed ? styles.open : ""} ${phase === "closing" ? styles.closing : ""}`}
      aria-label="A Little Sunshine greeting card"
    >
      <div className={styles.sunlight} aria-hidden="true" />
      <div className={styles.deskArt} aria-hidden="true">
        <Image
          src={SUNSHINE_ARTWORK_SRC}
          alt=""
          fill
          sizes="(max-width: 600px) 75vw, 420px"
          className={styles.artImage}
          priority
          unoptimized
        />
      </div>
      <div className={styles.paperGrain} aria-hidden="true" />

      <div className={styles.stage}>
        <button
          ref={envelopeRef}
          className={styles.envelope}
          type="button"
          aria-label={`Open the envelope for ${note.recipientName}`}
          aria-expanded={revealed}
          onClick={openEnvelope}
          disabled={phase !== "closed"}
        >
          <span className={styles.envelopeShadow} aria-hidden="true" />
          <span className={styles.envelopeBody} aria-hidden="true">
            <span className={styles.envelopeLiner} />
            <span className={styles.envelopePocket} />
          </span>
          <span
            className={styles.envelopeFlap}
            aria-hidden="true"
            onTransitionEnd={onFlapTransitionEnd}
          >
            <span className={styles.envelopeFlapOuter} />
            <span className={styles.envelopeFlapInner} />
          </span>
          <span className={styles.seal} aria-hidden="true">
            <SunSealEmblem />
          </span>
          <span className={styles.address}>For {note.recipientName}</span>
        </button>

        <div
          className={styles.letter}
          aria-hidden={!revealed}
          inert={!revealed}
          onTransitionEnd={onLetterTransitionEnd}
        >
          <div className={styles.letterArt} aria-hidden="true">
            <Image
              src={SUNSHINE_ARTWORK_SRC}
              alt=""
              fill
              sizes="(max-width: 600px) 95vw, 560px"
              className={styles.letterArtImage}
              unoptimized
            />
          </div>
          <article
            ref={letterRef}
            className={styles.letterContent}
            data-card-text-region
            style={cardTextStyle(note.textSize)}
            tabIndex={-1}
            aria-label={`Letter to ${note.recipientName}`}
          >
            <p className={styles.salutation}>Dear {note.recipientName},</p>
            <p className={styles.message}>{note.message}</p>
            <p className={styles.signature}>— {note.senderName}</p>
          </article>
          <button
            className={styles.foldCorner}
            type="button"
            onClick={foldLetter}
            disabled={phase !== "open"}
            aria-label="Fold the letter back into the envelope"
            title="Fold letter"
          >
            <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" focusable="false">
              <path d="M8 0H56V48L8 0Z" fill="#e8d7c3" />
              <path d="M8 0L56 48" stroke="#c4a88c" strokeWidth="1.2" />
              <path d="M11 1L55 45" stroke="rgba(255,255,255,0.72)" strokeWidth="1.1" />
              <path d="M8 0L26 18L8 21Z" fill="rgba(46,28,16,0.08)" />
            </svg>
          </button>
        </div>
      </div>

      <span className={styles.srOnly} role="status">
        {phase === "open" ? "Letter opened" : ""}
      </span>
    </main>
  );
}
