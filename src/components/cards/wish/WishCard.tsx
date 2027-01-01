"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { CardPersonalization } from "@/types/card";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import styles from "./WishCard.module.css";

export const WISH_ARTWORK_SRC = "/cards/birthday/make-a-wish.webp";

const CONFETTI_SPECKS = [
  { x: 14, y: 22, dx: "-16px", dy: "-18px", rot: "-32deg", w: 7, h: 11, r: "2px", c: "#d8aa65", d: "0ms" },
  { x: 24, y: 14, dx: "-8px", dy: "-22px", rot: "44deg", w: 6, h: 6, r: "50%", c: "#c8767d", d: "45ms" },
  { x: 35, y: 11, dx: "-4px", dy: "-16px", rot: "-18deg", w: 10, h: 4, r: "2px", c: "#e8c892", d: "90ms" },
  { x: 66, y: 12, dx: "8px", dy: "-20px", rot: "28deg", w: 8, h: 5, r: "2px", c: "#9aa486", d: "60ms" },
  { x: 78, y: 17, dx: "16px", dy: "-16px", rot: "-45deg", w: 6, h: 6, r: "50%", c: "#b85c68", d: "110ms" },
  { x: 87, y: 27, dx: "18px", dy: "-10px", rot: "36deg", w: 7, h: 11, r: "2px", c: "#d8aa65", d: "80ms" },
  { x: 11, y: 46, dx: "-14px", dy: "-12px", rot: "22deg", w: 6, h: 6, r: "50%", c: "#c8767d", d: "140ms" },
  { x: 89, y: 48, dx: "14px", dy: "-14px", rot: "-24deg", w: 9, h: 4, r: "2px", c: "#e8c892", d: "120ms" },
  { x: 18, y: 60, dx: "-12px", dy: "-16px", rot: "52deg", w: 6, h: 10, r: "2px", c: "#9aa486", d: "170ms" },
  { x: 82, y: 62, dx: "12px", dy: "-18px", rot: "-38deg", w: 5, h: 5, r: "50%", c: "#b85c68", d: "155ms" },
] as const;

export function WishCard({ content }: { content: CardPersonalization }) {
  const [celebrated, setCelebrated] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const candleRef = useRef<HTMLButtonElement>(null);
  const messageRef = useRef<HTMLElement>(null);
  const restoreCandleFocus = useRef(false);
  const note = toPreviewContent(content);

  useEffect(() => {
    if (celebrated) {
      messageRef.current?.focus({ preventScroll: true });
    } else if (restoreCandleFocus.current && !transitioning) {
      candleRef.current?.focus({ preventScroll: true });
      restoreCandleFocus.current = false;
    }
  }, [celebrated, transitioning]);

  useEffect(() => {
    if (!transitioning) return;
    // Prevent a rapid second tap from undoing the burst before it settles.
    const timeout = window.setTimeout(() => setTransitioning(false), 850);
    return () => window.clearTimeout(timeout);
  }, [transitioning]);

  function toggleCandle() {
    if (transitioning) return;
    if (celebrated) restoreCandleFocus.current = true;
    setCelebrated((previous) => !previous);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTransitioning(true);
    }
  }

  return (
    <main
      className={`${styles.birthday} ${celebrated ? styles.celebrated : ""}`}
      aria-label="Make a Wish birthday greeting card"
    >
      <div className={styles.paperGrain} aria-hidden="true" />
      <div className={styles.stage}>
        <div className={styles.confetti} aria-hidden="true">
          {CONFETTI_SPECKS.map((bit, index) => (
            <span
              key={index}
              className={styles.confettiSpeck}
              style={{
                left: `${bit.x}%`,
                top: `${bit.y}%`,
                width: `${bit.w}px`,
                height: `${bit.h}px`,
                borderRadius: bit.r,
                backgroundColor: bit.c,
                "--dx": bit.dx,
                "--dy": bit.dy,
                "--rot": bit.rot,
                animationDelay: bit.d,
              } as CSSProperties}
            />
          ))}
        </div>

        <section className={styles.wishPoster} aria-hidden={!celebrated} inert={!celebrated}>
          <article
            className={styles.posterContent}
            data-card-text-region
            style={cardTextStyle(note.textSize)}
            ref={messageRef}
            tabIndex={-1}
            aria-label={`Birthday message for ${note.recipientName}`}
          >
            <h1>{note.recipientName}</h1>
            <p className={styles.message}>{note.message}</p>
            <p className={styles.signature}>{note.senderName}</p>
          </article>
        </section>

        <div className={styles.cakeStage}>
          <div className={styles.cakeArtWrap} aria-hidden="true">
            <Image
              src={WISH_ARTWORK_SRC}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 490px"
              className={styles.cakeArt}
              priority
              unoptimized
            />
          </div>
          <button
            ref={candleRef}
            type="button"
            className={styles.candle}
            onClick={toggleCandle}
            disabled={transitioning}
            aria-pressed={celebrated}
            aria-label={celebrated ? "Relight the birthday candle" : "Blow out the birthday candle"}
          >
            <span className={styles.candleHalo} aria-hidden="true" />
            <span className={styles.flame} aria-hidden="true" />
            <svg className={styles.smoke} viewBox="0 0 34 68" fill="none" aria-hidden="true" focusable="false">
              <path
                d="M17 64 C 12 52, 23 44, 15 32 C 8 22, 21 14, 16 4"
                stroke="#9c8882"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.72"
              />
            </svg>
            <span className={styles.wick} aria-hidden="true" />
            <span className={styles.candleBody} aria-hidden="true" />
          </button>
        </div>
      </div>
      <span className={styles.srOnly} role="status">
        {celebrated ? "Candle blown out. Birthday message revealed." : ""}
      </span>
    </main>
  );
}
