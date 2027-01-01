"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CardPersonalization } from "@/types/card";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import { finishFold, toggleFold } from "@/lib/cards/fold";
import type { FoldPhase } from "@/lib/cards/fold";
import styles from "./SkyCard.module.css";

export const SKY_ARTWORK_SRC = "/cards/general/same-sky.webp";

function MoonMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true" focusable="false">
      <path d="M16.5 4a9 9 0 1 0 3.2 16.5 8 8 0 0 1-3.2-16.5Z" fill="#b79658" />
    </svg>
  );
}

export function SkyCard({ content }: { content: CardPersonalization }) {
  const [phase, setPhase] = useState<FoldPhase>("closed");
  const coverRef = useRef<HTMLButtonElement>(null);
  const messageRef = useRef<HTMLElement>(null);
  const restoreCoverFocus = useRef(false);
  const note = toPreviewContent(content);
  const unfolded = phase === "opening" || phase === "open";

  useEffect(() => {
    if (phase === "open") {
      messageRef.current?.focus({ preventScroll: true });
    } else if (phase === "closed" && restoreCoverFocus.current) {
      restoreCoverFocus.current = false;
      coverRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  // A fallback restores controls if a CSS transition is interrupted or never fires.
  useEffect(() => {
    if (phase !== "opening" && phase !== "closing") return;
    const timeout = window.setTimeout(() => {
      setPhase((current) => finishFold(current));
    }, 1200);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  function activateFold() {
    if (phase === "open") {
      restoreCoverFocus.current = true;
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase((current) => toggleFold(current, reducedMotion));
  }

  function settleFold(event: React.TransitionEvent<HTMLButtonElement>) {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    setPhase((current) => finishFold(current));
  }

  return (
    <main className={styles.sky} aria-label="Under the Same Sky greeting card">
      <div className={styles.paperGrain} aria-hidden="true" />
      <div className={styles.scene}>
        <div className={`${styles.book} ${unfolded ? styles.unfolded : ""} ${phase === "open" ? styles.fullyOpen : ""}`}>
          <section
            className={styles.rightPage}
            aria-hidden={phase !== "open"}
            inert={phase !== "open"}
          >
            <article
              className={styles.messagePage}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              ref={messageRef}
              tabIndex={-1}
              aria-label={`Message for ${note.recipientName}`}
            >
              <span className={styles.insideMark} aria-hidden="true">
                <MoonMark />
              </span>
              <h1>{note.recipientName}</h1>
              <p className={styles.message}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={styles.foldCorner}
              aria-label="Fold the night-sky card closed"
              onClick={activateFold}
              disabled={phase !== "open"}
            >
              <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" focusable="false">
                <path d="M8 0H56V48L8 0Z" fill="#e2dfd8" />
                <path d="M8 0L56 48" stroke="#bab4aa" strokeWidth="1.2" />
                <path d="M11 1L55 45" stroke="rgba(255,255,255,0.7)" strokeWidth="1.1" />
                <path d="M8 0L26 18L8 21Z" fill="rgba(20,28,54,0.08)" />
              </svg>
            </button>
          </section>

          <button
            ref={coverRef}
            type="button"
            className={styles.cover}
            aria-label={unfolded ? "Fold the night-sky card closed" : "Unfold the night-sky card"}
            aria-expanded={unfolded}
            disabled={phase === "opening" || phase === "closing"}
            onClick={activateFold}
            onTransitionEnd={settleFold}
          >
            <span className={`${styles.face} ${styles.front}`}>
              <Image
                src={SKY_ARTWORK_SRC}
                alt=""
                fill
                sizes="(max-width: 700px) 92vw, 440px"
                className={styles.coverArtImage}
                priority
                unoptimized
              />
              <span className={styles.spine} aria-hidden="true" />
              <span className={styles.coverBorder} aria-hidden="true" />
              <span className={styles.coverTitle}>
                under the
                <br />
                same sky
              </span>
            </span>
            <span className={`${styles.face} ${styles.inside}`}>
              <Image
                src={SKY_ARTWORK_SRC}
                alt=""
                fill
                sizes="(max-width: 700px) 92vw, 440px"
                className={styles.insideArtImage}
                unoptimized
              />
              <span className={styles.insideVeil} aria-hidden="true" />
              <span className={styles.insideBorder} aria-hidden="true" />
              <span className={styles.insideEmblem} aria-hidden="true">
                <svg width="72" height="72" viewBox="0 0 72 72" fill="none" focusable="false">
                  <circle cx="36" cy="36" r="30" stroke="#e4c98e" strokeWidth="0.7" strokeDasharray="2 4" opacity="0.58" />
                  <path d="M42 20a16 16 0 1 0 5.4 29 14 14 0 0 1-5.4-29Z" fill="#e8cfa0" opacity="0.72" />
                </svg>
              </span>
            </span>
          </button>
        </div>
      </div>
      <span className={styles.srOnly} role="status">
        {phase === "open" ? "Card unfolded. Personal message ready." : ""}
      </span>
    </main>
  );
}
