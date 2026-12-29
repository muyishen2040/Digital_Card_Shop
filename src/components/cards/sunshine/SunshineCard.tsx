"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import styles from "./SunshineCard.module.css";

export const SUNSHINE_ARTWORK_SRC = "/cards/general/little-sunshine.webp";

export const SUNSHINE_SPRITE_SRCS = {
  open: "/cards/general/little-sunshine-open.webp",
  flap: "/cards/general/little-sunshine-flap.webp",
} as const;

interface SunMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  ph: number;
}

/** A recipient-only Atelier Gouache card with no instructions or storefront elements. */
export function SunshineCard({ content }: { content: CardPersonalization }) {
  const [opened, setOpened] = useState(false);
  const envelopeRef = useRef<HTMLButtonElement>(null);
  const letterRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasInteracted = useRef(false);
  const note = toPreviewContent(content);

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        letterRef.current?.focus({ preventScroll: true });
      } else {
        envelopeRef.current?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [opened]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    }
    resize();
    window.addEventListener("resize", resize);

    const motes: SunMote[] = Array.from({ length: 32 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      r: 1.3 + (i % 4) * 0.55,
      vx: 0.00018 + (i % 5) * 0.000045,
      vy: 0.00014 + (i % 3) * 0.00005,
      ph: i * 0.72,
    }));

    let rafId = 0;
    function draw(now: number) {
      if (!canvas || !ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const alphaBoost = opened ? 1 : 0.42;
      if (opened) {
        const grad = ctx.createLinearGradient(0, 0, W * 0.85, H * 0.85);
        grad.addColorStop(0, "rgba(255, 232, 162, 0.22)");
        grad.addColorStop(0.5, "rgba(255, 224, 148, 0.08)");
        grad.addColorStop(1, "rgba(255, 220, 140, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      for (const m of motes) {
        if (!reduced) {
          m.x = (m.x + m.vx) % 1;
          m.y = (m.y + m.vy) % 1;
        }
        const twinkle = reduced ? 0.68 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.002 + m.ph));
        const alpha = twinkle * alphaBoost;
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r * dpr, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 238, 178, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    }

    draw(performance.now());
    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [opened]);

  function openEnvelope() {
    hasInteracted.current = true;
    setOpened(true);
  }

  function foldLetter() {
    hasInteracted.current = true;
    setOpened(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      foldLetter();
    }
  }

  return (
    <main
      className={`${styles.card} ${opened ? styles.open : ""}`}
      aria-label="A Little Sunshine greeting card"
      onKeyDown={onKeyDown}
    >
      <div className={styles.sceneStage}>
        <Image
          src={SUNSHINE_SPRITE_SRCS.open}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, 75vh"
          className={`${styles.stageImg} ${styles.openSceneImg}`}
          priority
          unoptimized
        />
        <Image
          src={SUNSHINE_ARTWORK_SRC}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, 75vh"
          className={`${styles.stageImg} ${styles.closedSceneImg}`}
          priority
          unoptimized
        />
        <Image
          src={SUNSHINE_SPRITE_SRCS.flap}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, 75vh"
          className={`${styles.stageImg} ${styles.flapImg}`}
          priority
          unoptimized
        />

        <canvas ref={canvasRef} className={styles.fxCanvas} aria-hidden="true" />

        <button
          ref={envelopeRef}
          className={styles.openBtn}
          type="button"
          aria-label={`Open the envelope for ${note.recipientName}`}
          aria-expanded={opened}
          onClick={openEnvelope}
          disabled={opened}
        >
          <span className={styles.coverFor}>For {note.recipientName}</span>
        </button>

        <section className={styles.noteWrap} aria-hidden={!opened} inert={!opened}>
          <div className={styles.letter}>
            <button
              className={styles.closeDisc}
              type="button"
              onClick={foldLetter}
              disabled={!opened}
              aria-label="Fold the letter back into the envelope"
              title="Fold letter"
            >
              <span aria-hidden="true">✕</span>
            </button>
            <article
              ref={letterRef}
              className={styles.scrollNote}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Letter to ${note.recipientName}`}
            >
              <div className={styles.sunCrest} aria-hidden="true">✦</div>
              <h1 className={styles.salutation}>Dear {note.recipientName},</h1>
              <p className={styles.message}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
            </article>
          </div>
        </section>

        <div className={styles.paperGrain} aria-hidden="true" />
      </div>

      <span className={styles.srOnly} role="status">
        {opened ? "Envelope opened. Letter revealed." : ""}
      </span>
    </main>
  );
}
