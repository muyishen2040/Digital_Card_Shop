"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import styles from "./GeneralSceneCards.module.css";

export type GeneralSceneSlug =
  | "sunlit-shutters"
  | "firefly-jar"
  | "rainy-window"
  | "paper-boat"
  | "brass-compass";

export const GENERAL_SCENE_ARTWORK_SRCS: Readonly<Record<GeneralSceneSlug, string>> = {
  "sunlit-shutters": "/cards/general/sunlit-shutters.webp",
  "firefly-jar": "/cards/general/firefly-jar.webp",
  "rainy-window": "/cards/general/rainy-window.webp",
  "paper-boat": "/cards/general/paper-boat.webp",
  "brass-compass": "/cards/general/brass-compass.webp",
};

export const GENERAL_SCENE_SPRITE_SRCS = {
  sunlitShuttersFrame: "/cards/general/sunlit-shutters-frame.webp",
  sunlitShuttersLeft: "/cards/general/sunlit-shutters-left.webp",
  sunlitShuttersRight: "/cards/general/sunlit-shutters-right.webp",
  fireflyJarOpen: "/cards/general/firefly-jar-open.webp",
  fireflyJarLid: "/cards/general/firefly-jar-lid.webp",
  paperBoatWater: "/cards/general/paper-boat-water.webp",
  paperBoatProp: "/cards/general/paper-boat-prop.webp",
  brassCompassDial: "/cards/general/brass-compass-dial.webp",
} as const;

const labels: Readonly<Record<GeneralSceneSlug, { card: string; open: string; close: string; status: string }>> = {
  "sunlit-shutters": {
    card: "Sunlit Shutters greeting card",
    open: "Swing open the wooden shutters to read the sunlit note",
    close: "Close the wooden shutters",
    status: "Wooden shutters swung open. Sunlit message revealed.",
  },
  "firefly-jar": {
    card: "Firefly Jar greeting card",
    open: "Unlatch the glass jar lid to release fireflies and read the note",
    close: "Close the firefly jar",
    status: "Firefly jar opened into the twilight sky. Message revealed.",
  },
  "rainy-window": {
    card: "Rainy Café Window greeting card",
    open: "Wipe the misted café windowpane to read the comforting note",
    close: "Fog the windowpane again",
    status: "Condensation cleared from the windowpane. Message revealed.",
  },
  "paper-boat": {
    card: "Paper Boat greeting card",
    open: "Launch the lantern-lit origami boat to unfold the note",
    close: "Fold the note and return the paper boat",
    status: "Paper boat launched across moonlit water. Message unfolded.",
  },
  "brass-compass": {
    card: "Brass Compass greeting card",
    open: "Spin the brass compass needle to True North to unfurl the note",
    close: "Roll up the parchment note",
    status: "Compass needle settled on True North. Field note unfurled.",
  },
};

interface FireflyParticle {
  t: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  size: number;
  seedX: number;
}

/** Live golden firefly stream rising out of the open jar mouth (honors prefers-reduced-motion). */
function FireflyCanvas({ opened }: { opened: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const particles: FireflyParticle[] = Array.from({ length: 26 }, (_, i) => ({
      t: (i * 0.137) % 1,
      speed: 0.0028 + ((i * 19) % 10) * 0.00034,
      swayAmp: 16 + ((i * 29) % 48),
      swayFreq: 1.6 + ((i * 7) % 5) * 0.45,
      phase: i * 1.17,
      size: 2.1 + ((i * 11) % 6) * 0.45,
      seedX: (((i * 37) % 44) - 22),
    }));

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    }

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    function draw(now: number) {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const mouthX = w * 0.5;
      const mouthY = h * 0.485;

      for (const p of particles) {
        if (opened) {
          if (!reducedMotion) {
            p.t += p.speed;
            if (p.t > 1.15) p.t = 0.02;
          }
          const progress = Math.max(0, Math.min(1, p.t));
          const x =
            mouthX +
            p.seedX * dpr * 0.7 +
            Math.sin(progress * Math.PI * p.swayFreq + p.phase) * p.swayAmp * dpr * (0.35 + progress * 0.85);
          const y = mouthY - progress * (h * 0.45);
          const pulse = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(now * 0.006 + p.phase);
          const alpha = Math.sin(Math.min(1, progress) * Math.PI) * pulse;
          const r = p.size * dpr;

          const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 4.4);
          grad.addColorStop(0, `rgba(255, 246, 198, ${alpha})`);
          grad.addColorStop(0.35, `rgba(255, 206, 98, ${alpha * 0.65})`);
          grad.addColorStop(1, "rgba(255, 190, 70, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, r * 4.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (!reducedMotion) {
          const x = mouthX + Math.sin(now * 0.0012 + p.phase) * (w * 0.095);
          const y = h * (0.63 + Math.sin(p.phase * 3) * 0.075) + Math.cos(now * 0.0015 + p.phase) * 6 * dpr;
          const alpha = 0.22 + 0.22 * Math.sin(now * 0.004 + p.phase);
          const r = p.size * 0.85 * dpr;
          const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
          grad.addColorStop(0, `rgba(255, 240, 175, ${alpha})`);
          grad.addColorStop(1, "rgba(255, 195, 70, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    }

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [opened]);

  return <canvas ref={canvasRef} className={styles.fireflyCanvas} aria-hidden="true" />;
}

/** Interactive condensation layer inside the central walnut café windowpane (wipe by pointer or click). */
function RainyFogCanvas({
  opened,
  onClear,
}: {
  opened: boolean;
  onClear: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wipingRef = useRef(false);
  const movedRef = useRef(false);
  const strokesRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function paintMist() {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const w = canvas.width;
      const h = canvas.height;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);

      const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.05, w * 0.5, h * 0.5, h * 0.65);
      grad.addColorStop(0, "rgba(232, 238, 244, 0.72)");
      grad.addColorStop(0.6, "rgba(210, 222, 234, 0.58)");
      grad.addColorStop(1, "rgba(182, 196, 212, 0.34)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 42; i++) {
        const rx = (((i * 73) % 97) / 97) * w;
        const ry = (((i * 41) % 89) / 89) * h;
        const rr = (1.4 + (i % 4)) * dpr;
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      strokesRef.current = 0;
    }

    if (!opened) {
      paintMist();
    }
    window.addEventListener("resize", paintMist);
    return () => window.removeEventListener("resize", paintMist);
  }, [opened]);

  function wipeAt(clientX: number, clientY: number, radiusPx: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * dpr;
    const y = (clientY - rect.top) * dpr;
    const r = radiusPx * dpr;

    ctx.globalCompositeOperation = "destination-out";
    const g = ctx.createRadialGradient(x, y, r * 0.25, x, y, r);
    g.addColorStop(0, "rgba(0, 0, 0, 0.96)");
    g.addColorStop(0.65, "rgba(0, 0, 0, 0.55)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    if (strokesRef.current > 12) {
      onClear();
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (opened) return;
    event.stopPropagation();
    wipingRef.current = true;
    movedRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    wipeAt(event.clientX, event.clientY, 30);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!wipingRef.current || opened) return;
    movedRef.current = true;
    wipeAt(event.clientX, event.clientY, 30);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (opened) return;
    event.stopPropagation();
    wipingRef.current = false;
    if (!movedRef.current) {
      onClear();
    }
  }

  return (
    <canvas
      ref={canvasRef}
      className={styles.rainyFogCanvas}
      aria-hidden="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        wipingRef.current = false;
      }}
    />
  );
}

/** Five tactile Atelier Gouache scene cards with bespoke physical reveals. */
export function GeneralSceneCards({
  design,
  content,
}: {
  design: GeneralSceneSlug;
  content: CardPersonalization;
}) {
  const [opened, setOpened] = useState(false);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);

  const note = toPreviewContent(content);
  const label = labels[design];

  useEffect(() => {
    if (!hasInteracted.current) return;
    if (opened) {
      noteRef.current?.focus();
    } else {
      openBtnRef.current?.focus();
    }
  }, [opened]);

  function openCard() {
    hasInteracted.current = true;
    setOpened(true);
  }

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

  if (design === "sunlit-shutters") {
    return (
      <main
        className={`${styles.root} ${styles.shuttersBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.shuttersStage} ${opened ? styles.open : ""}`}>
          <section className={styles.shuttersInterior} aria-hidden={!opened} inert={!opened}>
            <div className={styles.shuttersSunbeam} aria-hidden="true" />
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.shuttersNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>For {note.recipientName},</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.shuttersClose}`}
              onClick={toggle}
              disabled={!opened}
              aria-label={label.close}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </section>

          <Image
            src={GENERAL_SCENE_SPRITE_SRCS.sunlitShuttersFrame}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={`${styles.stageImg} ${styles.shuttersWall}`}
            priority
            unoptimized
          />

          <div className={`${styles.shutterPanel} ${styles.shutterLeft}`} aria-hidden="true">
            <Image
              src={GENERAL_SCENE_SPRITE_SRCS.sunlitShuttersLeft}
              alt=""
              width={337}
              height={946}
              className={styles.shutterImg}
              priority
              unoptimized
            />
          </div>
          <div className={`${styles.shutterPanel} ${styles.shutterRight}`} aria-hidden="true">
            <Image
              src={GENERAL_SCENE_SPRITE_SRCS.sunlitShuttersRight}
              alt=""
              width={337}
              height={946}
              className={styles.shutterImg}
              priority
              unoptimized
            />
          </div>

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
          <span className={`${styles.coverFor} ${styles.shuttersFor}`} aria-hidden="true">
            For {note.recipientName}
          </span>
          <div className={styles.paperGrain} aria-hidden="true" />
        </div>

        <span className={styles.srOnly} role="status">
          {opened ? label.status : ""}
        </span>
      </main>
    );
  }

  if (design === "firefly-jar") {
    return (
      <main
        className={`${styles.root} ${styles.fireflyBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.fireflyStage} ${opened ? styles.open : ""}`}>
          <Image
            src={GENERAL_SCENE_SPRITE_SRCS.fireflyJarOpen}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
          <div className={styles.jarLidWrap} aria-hidden="true">
            <Image
              src={GENERAL_SCENE_SPRITE_SRCS.fireflyJarLid}
              alt=""
              width={308}
              height={91}
              className={styles.jarLidImg}
              priority
              unoptimized
            />
          </div>

          <FireflyCanvas opened={opened} />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
          <span className={`${styles.coverFor} ${styles.fireflyFor}`} aria-hidden="true">
            For {note.recipientName}
          </span>

          <section className={styles.fireflyInterior} aria-hidden={!opened} inert={!opened}>
            <div className={styles.fireflySkyCard}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.fireflyNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Message for ${note.recipientName}`}
              >
                <h1 className={styles.noteHeading}>For {note.recipientName},</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.fireflyClose}`}
                onClick={toggle}
                disabled={!opened}
                aria-label={label.close}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          </section>

          <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
        </div>

        <span className={styles.srOnly} role="status">
          {opened ? label.status : ""}
        </span>
      </main>
    );
  }

  if (design === "rainy-window") {
    return (
      <main
        className={`${styles.root} ${styles.rainyBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.rainyStage} ${opened ? styles.open : ""}`}>
          <Image
            src={GENERAL_SCENE_ARTWORK_SRCS["rainy-window"]}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />

          <div className={styles.rainyPaneZone}>
            <section className={styles.rainyInterior} aria-hidden={!opened} inert={!opened}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.rainyNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Message for ${note.recipientName}`}
              >
                <h1 className={styles.noteHeading}>For {note.recipientName},</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.rainyClose}`}
                onClick={toggle}
                disabled={!opened}
                aria-label={label.close}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </section>
            <RainyFogCanvas opened={opened} onClear={openCard} />
          </div>

          <div className={styles.rainyCandleGlow} aria-hidden="true" />
          <span className={`${styles.coverFor} ${styles.rainyFor}`} aria-hidden="true">
            For {note.recipientName}
          </span>
          <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
        </div>

        <span className={styles.srOnly} role="status">
          {opened ? label.status : ""}
        </span>
      </main>
    );
  }

  if (design === "paper-boat") {
    return (
      <main
        className={`${styles.root} ${styles.boatBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.boatStage} ${opened ? styles.open : ""}`}>
          <Image
            src={GENERAL_SCENE_SPRITE_SRCS.paperBoatWater}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />

          <span className={`${styles.boatRipple} ${styles.boatRipple1}`} aria-hidden="true" />
          <span className={`${styles.boatRipple} ${styles.boatRipple2}`} aria-hidden="true" />

          <div className={styles.boatSpriteWrap} aria-hidden="true">
            <Image
              src={GENERAL_SCENE_SPRITE_SRCS.paperBoatProp}
              alt=""
              width={628}
              height={313}
              className={styles.boatSpriteImg}
              priority
              unoptimized
            />
          </div>

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
          <span className={`${styles.coverFor} ${styles.boatFor}`} aria-hidden="true">
            For {note.recipientName}
          </span>

          <section className={styles.boatInterior} aria-hidden={!opened} inert={!opened}>
            <div className={styles.origamiSheet}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.boatNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Message for ${note.recipientName}`}
              >
                <h1 className={styles.noteHeading}>For {note.recipientName},</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.boatClose}`}
                onClick={toggle}
                disabled={!opened}
                aria-label={label.close}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          </section>

          <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
        </div>

        <span className={styles.srOnly} role="status">
          {opened ? label.status : ""}
        </span>
      </main>
    );
  }

  /* brass-compass */
  return (
    <main
      className={`${styles.root} ${styles.compassBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div className={`${styles.sceneStage} ${styles.compassStage} ${opened ? styles.open : ""}`}>
        <Image
          src={GENERAL_SCENE_SPRITE_SRCS.brassCompassDial}
          alt=""
          fill
          sizes="(max-width: 560px) 100vw, 560px"
          className={styles.stageImg}
          priority
          unoptimized
        />

        <div className={styles.compassNeedlePivot} aria-hidden="true">
          <svg className={styles.compassNeedle} viewBox="0 0 24 156" fill="none" focusable="false">
            <defs>
              <linearGradient id="lmCompassNorth" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#356b58" />
                <stop offset="50%" stopColor="#1f4638" />
                <stop offset="100%" stopColor="#163329" />
              </linearGradient>
              <linearGradient id="lmCompassSouth" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#e5c072" />
                <stop offset="52%" stopColor="#bd9143" />
                <stop offset="100%" stopColor="#896223" />
              </linearGradient>
              <radialGradient id="lmCompassPin" cx="38%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#fff2c2" />
                <stop offset="55%" stopColor="#cfa24c" />
                <stop offset="100%" stopColor="#6f4d18" />
              </radialGradient>
            </defs>
            <polygon points="12,5 19,78 12,86 5,78" fill="url(#lmCompassNorth)" stroke="#dfc076" strokeWidth="1.2" />
            <polygon points="12,151 18,78 12,70 6,78" fill="url(#lmCompassSouth)" stroke="#6d4c1b" strokeWidth="1.1" />
            <line x1="12" y1="9" x2="12" y2="75" stroke="rgba(255, 236, 178, 0.55)" strokeWidth="0.9" />
            <circle cx="12" cy="78" r="6.2" fill="url(#lmCompassPin)" stroke="#5c3e12" strokeWidth="1.3" />
            <circle cx="12" cy="78" r="2.2" fill="#462d0c" />
          </svg>
        </div>
        <div className={styles.compassNorthGlint} aria-hidden="true" />

        <button
          ref={openBtnRef}
          type="button"
          className={styles.openBtn}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        />
        <span className={`${styles.coverFor} ${styles.compassFor}`} aria-hidden="true">
          For {note.recipientName}
        </span>

        <section className={styles.compassInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.compassScroll}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.compassNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>For {note.recipientName},</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.compassClose}`}
              onClick={toggle}
              disabled={!opened}
              aria-label={label.close}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </section>

        <div className={styles.paperGrain} aria-hidden="true" />
      </div>

      <span className={styles.srOnly} role="status">
        {opened ? label.status : ""}
      </span>
    </main>
  );
}
