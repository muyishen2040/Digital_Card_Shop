"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MutableRefObject, PointerEvent as ReactPointerEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import styles from "./GeneralSceneCards.module.css";

export type GeneralSceneSlug =
  | "sunlit-shutters"
  | "firefly-jar"
  | "rainy-window"
  | "paper-boat"
  | "brass-compass"
  | "between-the-pages"
  | "morning-pour"
  | "sun-prism";

export const GENERAL_SCENE_ARTWORK_SRCS: Readonly<Record<GeneralSceneSlug, string>> = {
  "sunlit-shutters": "/cards/general/sunlit-shutters.webp",
  "firefly-jar": "/cards/general/firefly-jar.webp",
  "rainy-window": "/cards/general/rainy-window.webp",
  "paper-boat": "/cards/general/paper-boat.webp",
  "brass-compass": "/cards/general/brass-compass.webp",
  "between-the-pages": "/cards/general/between-the-pages.webp",
  "morning-pour": "/cards/general/morning-pour.webp",
  "sun-prism": "/cards/general/sun-prism.webp",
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
  betweenThePagesOpen: "/cards/general/between-the-pages-open.webp",
  morningPourTeapot: "/cards/general/morning-pour-teapot.webp",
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
  "between-the-pages": {
    card: "Between the Pages greeting card",
    open: "Turn the sage linen sketchbook cover to uncover the pressed flowers and note",
    close: "Close the botanical sketchbook",
    status: "Sketchbook page turned open. Pressed flowers and message revealed.",
  },
  "morning-pour": {
    card: "Morning Pour greeting card",
    open: "Pour warm amber tea into the porcelain cup to reveal the note",
    close: "Empty the teacup and fold the note",
    status: "Warm amber tea poured into the porcelain cup. Message revealed.",
  },
  "sun-prism": {
    card: "Catch the Light greeting card",
    open: "Glide across the hanging crystal sun-catcher to cast rainbow light and read the note",
    close: "Dim the prism light and close the note",
    status: "Crystal prism awakened warm rainbow flecks across the archway. Message revealed.",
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

interface PressedPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  rx: number;
  ry: number;
  swayPhase: number;
  swayAmp: number;
  life: number;
  maxLife: number;
  color: string;
}

const PETAL_PALETTE = [
  "rgba(204, 108, 78, 0.78)",
  "rgba(222, 148, 122, 0.74)",
  "rgba(146, 130, 174, 0.76)",
  "rgba(238, 224, 186, 0.82)",
  "rgba(136, 152, 120, 0.68)",
];

/** Slow-drifting pressed petals scattered across the open botanical sketchbook spread. */
function PressedPetalsCanvas({
  burstRef,
}: {
  burstRef: MutableRefObject<((normX: number, normY: number, count?: number) => void) | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const petals: PressedPetal[] = [];
    let rafId = 0;
    let running = false;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    }

    function drawFrame() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (let i = petals.length - 1; i >= 0; i -= 1) {
        const p = petals[i];
        p.life += 1;
        if (p.life >= p.maxLife || p.y > h + 30 * dpr) {
          petals.splice(i, 1);
          continue;
        }
        p.x += p.vx + Math.sin(p.life * 0.032 + p.swayPhase) * p.swayAmp;
        p.y += p.vy;
        p.vx *= 0.992;
        p.rot += p.vRot;

        const progress = p.life / p.maxLife;
        const fadeIn = Math.min(1, p.life / 16);
        const fadeOut = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1;
        const alpha = fadeIn * fadeOut;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.ry);
        ctx.bezierCurveTo(p.rx, -p.ry * 0.55, p.rx * 0.92, p.ry * 0.72, 0, p.ry);
        ctx.bezierCurveTo(-p.rx * 0.92, p.ry * 0.72, -p.rx, -p.ry * 0.55, 0, -p.ry);
        ctx.fill();
        ctx.restore();
      }

      if (petals.length > 0) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        running = false;
      }
    }

    function spawn(normX: number, normY: number, count = 11) {
      if (reducedMotion || !canvas) return;
      resize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cx = normX * canvas.width;
      const cy = normY * canvas.height;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const spread = (10 + Math.random() * 28) * dpr;
        petals.push({
          x: cx + Math.cos(angle) * spread,
          y: cy + Math.sin(angle) * spread * 0.65,
          vx: (Math.random() - 0.5) * 0.72 * dpr,
          vy: (0.28 + Math.random() * 0.48) * dpr,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.024,
          rx: (3.2 + Math.random() * 3.8) * dpr,
          ry: (5.2 + Math.random() * 5.2) * dpr,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: (0.22 + Math.random() * 0.36) * dpr,
          life: 0,
          maxLife: 165 + Math.floor(Math.random() * 95),
          color: PETAL_PALETTE[i % PETAL_PALETTE.length],
        });
      }
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    resize();
    burstRef.current = spawn;
    window.addEventListener("resize", resize);
    return () => {
      burstRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [burstRef]);

  return <canvas ref={canvasRef} className={styles.pagesPetalCanvas} aria-hidden="true" />;
}

/** Between the Pages — silk page-turn wipe into an open pressed-flower botanical spread. */
function BetweenThePagesScene({ content }: { content: CardPersonalization }) {
  const [opened, setOpened] = useState(false);
  const [dragPct, setDragPct] = useState<number | null>(null);
  const [sweepShadow, setSweepShadow] = useState(false);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);
  const dragStartRef = useRef<{ x: number; width: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const burstRef = useRef<((normX: number, normY: number, count?: number) => void) | null>(null);

  const note = toPreviewContent(content);
  const label = labels["between-the-pages"];

  useEffect(() => {
    if (!hasInteracted.current) return;
    if (opened) {
      noteRef.current?.focus({ preventScroll: true });
    } else {
      openBtnRef.current?.focus({ preventScroll: true });
    }
  }, [opened]);

  useEffect(() => {
    if (!opened) return;
    const timer = window.setTimeout(() => {
      burstRef.current?.(0.5, 0.3, 8);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [opened]);

  function openCard(withSweep: boolean) {
    hasInteracted.current = true;
    setSweepShadow(withSweep);
    setOpened(true);
  }

  function closeCard() {
    hasInteracted.current = true;
    setSweepShadow(false);
    setDragPct(null);
    setOpened(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      closeCard();
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (opened) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragStartRef.current = { x: event.clientX, width: Math.max(1, rect.width), moved: false };
    setSweepShadow(false);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = dragStartRef.current;
    if (!start || opened) return;
    const dx = start.x - event.clientX;
    if (dx > 6) {
      start.moved = true;
      const pct = Math.max(0, Math.min(100, (dx / (start.width * 0.72)) * 100));
      setDragPct(pct);
    } else if (start.moved) {
      setDragPct(0);
    }
  }

  function finishDrag(clientX: number) {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start || !start.moved) return;
    suppressClickRef.current = true;
    const dx = start.x - clientX;
    const pct = Math.max(0, Math.min(100, (dx / (start.width * 0.72)) * 100));
    setDragPct(null);
    if (pct >= 28) {
      openCard(false);
    }
  }

  function handleOpenClick() {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (opened) {
      closeCard();
    } else {
      openCard(true);
    }
  }

  function handleFlowerTap(event: ReactPointerEvent<HTMLDivElement>) {
    if (!opened) return;
    const stage = event.currentTarget.parentElement;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const normX = (event.clientX - rect.left) / Math.max(1, rect.width);
    const normY = (event.clientY - rect.top) / Math.max(1, rect.height);
    burstRef.current?.(normX, normY, 12);
  }

  const isDragging = dragPct !== null;

  return (
    <main
      className={`${styles.root} ${styles.pagesBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div
        className={`${styles.sceneStage} ${styles.pagesStage} ${opened ? styles.open : ""} ${isDragging ? styles.pagesDragging : ""} ${sweepShadow ? styles.pagesSweeping : ""}`}
      >
        <Image
          src={GENERAL_SCENE_SPRITE_SRCS.betweenThePagesOpen}
          alt=""
          fill
          sizes="(max-width: 560px) 100vw, 560px"
          className={styles.stageImg}
          priority
          unoptimized
        />

        <div
          className={styles.pagesCoverLayer}
          style={isDragging ? { clipPath: `inset(0 ${dragPct}% 0 0)` } : undefined}
          aria-hidden="true"
        >
          <Image
            src={GENERAL_SCENE_ARTWORK_SRCS["between-the-pages"]}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
        </div>

        <div
          className={styles.pagesTurnShadow}
          style={
            isDragging
              ? {
                  left: `${100 - dragPct}%`,
                  opacity: Math.sin((dragPct / 100) * Math.PI) * 0.95,
                }
              : undefined
          }
          aria-hidden="true"
        />

        <PressedPetalsCanvas burstRef={burstRef} />

        <button
          ref={openBtnRef}
          type="button"
          className={`${styles.openBtn} ${styles.pagesOpenBtn}`}
          onClick={handleOpenClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishDrag(event.clientX)}
          onPointerCancel={() => {
            dragStartRef.current = null;
            setDragPct(null);
          }}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        />

        <span
          className={`${styles.coverFor} ${styles.pagesFor} ${isDragging && dragPct > 14 ? styles.pagesForHidden : ""}`}
          aria-hidden="true"
        >
          {note.recipientName}
        </span>

        {opened && (
          <div
            className={styles.pagesFlowerZone}
            aria-hidden="true"
            onPointerDown={handleFlowerTap}
          />
        )}

        <section className={styles.pagesInterior} aria-hidden={!opened} inert={!opened}>
          <article
            ref={noteRef}
            className={`${styles.scrollNote} ${styles.pagesNoteInner}`}
            data-card-text-region
            style={cardTextStyle(note.textSize)}
            tabIndex={-1}
            aria-label={`Message for ${note.recipientName}`}
          >
            <h1 className={styles.noteHeading}>{note.recipientName}</h1>
            <p className={styles.bodyCopy}>{note.message}</p>
            <p className={styles.signature}>{note.senderName}</p>
          </article>
          <button
            type="button"
            className={`${styles.closeDisc} ${styles.pagesClose}`}
            onClick={closeCard}
            disabled={!opened}
            aria-label={label.close}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </section>

        <div className={styles.paperGrain} aria-hidden="true" />
      </div>

      <span className={styles.srOnly} role="status">
        {opened ? label.status : ""}
      </span>
    </main>
  );
}

type PourPhase = "idle" | "pouring" | "retreating" | "opened";

/** Translucent amber watercolor tea stream and wispy rising steam for Morning Pour. */
function MorningPourCanvas({
  phase,
  streamProgressRef,
  fillLevelRef,
}: {
  phase: PourPhase;
  streamProgressRef: MutableRefObject<number>;
  fillLevelRef: MutableRefObject<number>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    }

    resize();
    window.addEventListener("resize", resize);

    if (reducedMotion || phase === "idle") {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return () => window.removeEventListener("resize", resize);
    }

    let rafId = 0;
    function draw(now: number) {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const streamP = streamProgressRef.current;
      const fill = fillLevelRef.current;

      const spoutX = w * 0.388;
      const spoutY = h * 0.356;
      const cupX = w * 0.338;
      const cupY = h * (0.556 - fill * 0.012);

      // Translucent amber watercolor stream from spout into empty cup
      if (phase === "pouring" && streamP > 0 && streamP < 1) {
        const headT = Math.min(1, streamP / 0.14);
        const tailT = streamP > 0.86 ? (streamP - 0.86) / 0.14 : 0;

        const ctrlX = w * 0.352;
        const ctrlY = h * 0.435;
        const steps = 22;

        const samplePoint = (t: number) => {
          const mt = 1 - t;
          const wobble = Math.sin(now * 0.015 + t * 9) * 1.1 * dpr * Math.sin(t * Math.PI);
          return {
            x: mt * mt * spoutX + 2 * mt * t * ctrlX + t * t * cupX + wobble,
            y: mt * mt * spoutY + 2 * mt * t * ctrlY + t * t * cupY,
          };
        };

        const drawArc = (widthPx: number, color: string) => {
          ctx.beginPath();
          for (let i = 0; i <= steps; i += 1) {
            const t = tailT + (headT - tailT) * (i / steps);
            const pt = samplePoint(t);
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = widthPx * dpr;
          ctx.lineCap = "round";
          ctx.stroke();
        };

        drawArc(7.6, "rgba(202, 128, 48, 0.28)");
        drawArc(4.4, "rgba(170, 90, 24, 0.56)");
        drawArc(1.6, "rgba(255, 232, 178, 0.54)");

        // Soft watercolor splash ripple on the rising tea surface
        if (headT >= 0.96 && tailT < 0.7) {
          const rippleCycle = (now * 0.0024) % 1;
          const rx = (5 + rippleCycle * 18) * dpr;
          const ry = rx * 0.38;
          ctx.strokeStyle = `rgba(252, 234, 192, ${(1 - rippleCycle) * 0.52})`;
          ctx.lineWidth = 1.2 * dpr;
          ctx.beginPath();
          ctx.ellipse(cupX, cupY, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Wispy rising steam once warm tea fills the cup
      const steamStrength = phase === "opened" || phase === "retreating"
        ? 1
        : Math.max(0, (fill - 0.32) / 0.68);
      if (steamStrength > 0.02) {
        for (let i = 0; i < 4; i += 1) {
          const phaseOffset = i * 1.55;
          const cycle = ((now * 0.00024) + i * 0.25) % 1;
          const baseX = w * (0.295 + i * 0.028);
          const baseY = h * 0.525;
          const rise = h * 0.145 * cycle;
          const fade = Math.sin(cycle * Math.PI) * steamStrength * 0.28;

          ctx.beginPath();
          const segs = 12;
          for (let s = 0; s <= segs; s += 1) {
            const frac = s / segs;
            const sy = baseY - rise * frac;
            const sx = baseX + Math.sin(frac * 4.2 + now * 0.0014 + phaseOffset) * (5 + frac * 7) * dpr;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          const grad = ctx.createLinearGradient(baseX, baseY, baseX, baseY - rise - 1);
          grad.addColorStop(0, "rgba(255, 250, 240, 0)");
          grad.addColorStop(0.45, `rgba(255, 250, 240, ${fade})`);
          grad.addColorStop(1, "rgba(255, 250, 240, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = (3.4 + i * 0.7) * dpr;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [phase, streamProgressRef, fillLevelRef]);

  return <canvas ref={canvasRef} className={styles.morningCanvas} aria-hidden="true" />;
}

/** Morning Pour — cobalt porcelain teapot glides in, pours amber tea, and reveals a cotton note. */
function MorningPourScene({ content }: { content: CardPersonalization }) {
  const [opened, setOpened] = useState(false);
  const [phase, setPhase] = useState<PourPhase>("idle");
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const teaFillRef = useRef<HTMLDivElement>(null);
  const hasInteracted = useRef(false);
  const startedOnDownRef = useRef(false);
  const streamProgressRef = useRef(0);
  const fillLevelRef = useRef(0);
  const pourRafRef = useRef(0);
  const openTimerRef = useRef(0);

  const note = toPreviewContent(content);
  const label = labels["morning-pour"];

  const applyFillVisual = useCallback((value: number) => {
    fillLevelRef.current = value;
    teaFillRef.current?.style.setProperty("--pour-fill", value.toFixed(4));
  }, []);

  useEffect(() => {
    if (!hasInteracted.current) return;
    if (opened) {
      noteRef.current?.focus({ preventScroll: true });
    } else {
      openBtnRef.current?.focus({ preventScroll: true });
    }
  }, [opened]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(pourRafRef.current);
      window.clearTimeout(openTimerRef.current);
    };
  }, []);

  function startPour() {
    if (phase !== "idle") return;
    hasInteracted.current = true;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      streamProgressRef.current = 0;
      applyFillVisual(1);
      setPhase("opened");
      setOpened(true);
      return;
    }

    setPhase("pouring");
    streamProgressRef.current = 0;
    applyFillVisual(0);

    const startTime = performance.now();
    const tiltDelayMs = 720;
    const pourDurationMs = 1380;

    const step = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed < tiltDelayMs) {
        streamProgressRef.current = 0;
        pourRafRef.current = requestAnimationFrame(step);
        return;
      }

      const raw = Math.min(1, (elapsed - tiltDelayMs) / pourDurationMs);
      streamProgressRef.current = raw;
      const easedFill = Math.sin(Math.min(1, raw / 0.92) * (Math.PI / 2));
      applyFillVisual(easedFill);

      if (raw < 1) {
        pourRafRef.current = requestAnimationFrame(step);
      } else {
        streamProgressRef.current = 0;
        applyFillVisual(1);
        setPhase("retreating");
        openTimerRef.current = window.setTimeout(() => {
          setPhase("opened");
          setOpened(true);
        }, 260);
      }
    };

    pourRafRef.current = requestAnimationFrame(step);
  }

  function closeCard() {
    cancelAnimationFrame(pourRafRef.current);
    window.clearTimeout(openTimerRef.current);
    hasInteracted.current = true;
    streamProgressRef.current = 0;
    applyFillVisual(0);
    setPhase("idle");
    setOpened(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      closeCard();
    }
  }

  function handlePointerDown() {
    if (phase !== "idle") return;
    startedOnDownRef.current = true;
    startPour();
  }

  function handleClick() {
    if (startedOnDownRef.current) {
      startedOnDownRef.current = false;
      return;
    }
    if (opened) {
      closeCard();
    } else {
      startPour();
    }
  }

  return (
    <main
      className={`${styles.root} ${styles.morningBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div
        className={`${styles.sceneStage} ${styles.morningStage} ${opened ? styles.open : ""} ${phase === "pouring" ? styles.morningPouring : ""}`}
      >
        <Image
          src={GENERAL_SCENE_ARTWORK_SRCS["morning-pour"]}
          alt=""
          fill
          sizes="(max-width: 560px) 100vw, 560px"
          className={styles.stageImg}
          priority
          unoptimized
        />

        <div ref={teaFillRef} className={styles.morningCupClip} aria-hidden="true">
          <div className={styles.morningTeaSurface} />
        </div>

        <MorningPourCanvas
          phase={phase}
          streamProgressRef={streamProgressRef}
          fillLevelRef={fillLevelRef}
        />

        <div className={styles.morningTeapotWrap} aria-hidden="true">
          <Image
            src={GENERAL_SCENE_SPRITE_SRCS.morningPourTeapot}
            alt=""
            width={720}
            height={532}
            className={styles.morningTeapotImg}
            priority
            unoptimized
          />
        </div>

        <button
          ref={openBtnRef}
          type="button"
          className={styles.openBtn}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        />

        <span
          className={`${styles.coverFor} ${styles.morningFor} ${phase !== "idle" ? styles.morningForHidden : ""}`}
          aria-hidden="true"
        >
          {note.recipientName}
        </span>

        <section className={styles.morningInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.morningCottonCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.morningNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.morningClose}`}
              onClick={closeCard}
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

interface PrismFleck {
  angle: number;
  dist: number;
  length: number;
  width: number;
  speed: number;
  phase: number;
  driftAmp: number;
  tintIndex: number;
  baseAlpha: number;
}

const PRISM_PASTELS: readonly (readonly [string, string, string])[] = [
  ["rgba(246, 186, 166, ", "rgba(248, 224, 162, ", "rgba(192, 226, 206, "],
  ["rgba(248, 220, 158, ", "rgba(190, 224, 212, ", "rgba(186, 212, 236, "],
  ["rgba(196, 228, 208, ", "rgba(184, 214, 238, ", "rgba(218, 194, 232, "],
  ["rgba(244, 194, 178, ", "rgba(218, 196, 234, ", "rgba(248, 228, 176, "],
];

/** Painterly brushstroke-like watercolor pastel prism flecks drifting across the archway. */
function SunPrismCanvas({
  opened,
  pointerRef,
  warmthRef,
}: {
  opened: boolean;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  warmthRef: MutableRefObject<number>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const flecks: PrismFleck[] = Array.from({ length: 24 }, (_, i) => {
      const golden = i * 2.39996;
      return {
        angle: golden,
        dist: 0.1 + ((i * 37) % 100) / 290,
        length: 26 + ((i * 19) % 34),
        width: 7.5 + ((i * 11) % 9),
        speed: 0.00042 + ((i * 7) % 5) * 0.00014,
        phase: i * 1.43,
        driftAmp: 0.025 + ((i * 13) % 10) * 0.004,
        tintIndex: i % PRISM_PASTELS.length,
        baseAlpha: 0.2 + ((i * 17) % 10) * 0.016,
      };
    });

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

    function paintBrushstrokeFleck(
      c: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      angle: number,
      len: number,
      wid: number,
      palette: readonly [string, string, string],
      alpha: number,
    ) {
      c.save();
      c.translate(cx, cy);
      c.rotate(angle);

      // Soft multi-band watercolor prism dab (feathered brushstroke feel, never hard edges)
      for (let band = 0; band < 3; band += 1) {
        const offsetX = (band - 1) * len * 0.17;
        const offsetY = (band - 1) * wid * 0.22;
        const bandLen = len * (0.62 - Math.abs(band - 1) * 0.08);
        const bandWid = wid * 0.85;

        c.save();
        c.translate(offsetX, offsetY);
        c.scale(1, bandWid / Math.max(1, bandLen));
        const grad = c.createRadialGradient(0, 0, bandLen * 0.06, 0, 0, bandLen);
        grad.addColorStop(0, `${palette[band]}${(alpha * 0.92).toFixed(3)})`);
        grad.addColorStop(0.55, `${palette[band]}${(alpha * 0.42).toFixed(3)})`);
        grad.addColorStop(1, `${palette[band]}0)`);
        c.fillStyle = grad;
        c.beginPath();
        c.arc(0, 0, bandLen, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      c.restore();
    }

    function draw(now: number) {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const targetWarmth = opened ? 1 : warmthRef.current;
      if (!opened && warmthRef.current > 0.01) {
        warmthRef.current = Math.max(0, warmthRef.current - 0.008);
      }

      const intensity = opened ? 1 : 0.24 + targetWarmth * 0.76;
      const crystalX = w * 0.645;
      const crystalY = h * 0.37;
      const parallaxX = (pointerRef.current.x - 0.645) * w * 0.06;
      const parallaxY = (pointerRef.current.y - 0.37) * h * 0.045;

      // Delicate sunlit crystal facet gleam
      const gleamAlpha = (0.14 + intensity * 0.28) * (reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(now * 0.0028));
      const gleamGrad = ctx.createRadialGradient(crystalX, crystalY, 0, crystalX, crystalY, w * 0.16);
      gleamGrad.addColorStop(0, `rgba(255, 250, 234, ${gleamAlpha.toFixed(3)})`);
      gleamGrad.addColorStop(0.45, `rgba(252, 232, 186, ${(gleamAlpha * 0.42).toFixed(3)})`);
      gleamGrad.addColorStop(1, "rgba(252, 232, 186, 0)");
      ctx.fillStyle = gleamGrad;
      ctx.beginPath();
      ctx.arc(crystalX, crystalY, w * 0.16, 0, Math.PI * 2);
      ctx.fill();

      for (const f of flecks) {
        const t = reducedMotion ? 0 : now * f.speed;
        const driftAngle = f.angle + Math.sin(t + f.phase) * 0.14;
        const radial = (f.dist + Math.cos(t * 0.8 + f.phase) * f.driftAmp) * Math.min(w, h);
        const fx = crystalX + Math.cos(driftAngle) * radial + parallaxX * (0.4 + f.dist * 1.4);
        const fy = crystalY + Math.sin(driftAngle) * radial * 0.92 + parallaxY * (0.4 + f.dist * 1.4);

        // Keep most flecks gracefully framed across the upper archway when note is open
        if (opened && fy > h * 0.64) continue;

        const breathe = reducedMotion ? 0.9 : 0.72 + 0.28 * Math.sin(now * 0.0018 + f.phase);
        const alpha = f.baseAlpha * intensity * breathe;
        paintBrushstrokeFleck(
          ctx,
          fx,
          fy,
          driftAngle,
          f.length * dpr * (0.85 + intensity * 0.28),
          f.width * dpr * (0.85 + intensity * 0.22),
          PRISM_PASTELS[f.tintIndex],
          alpha,
        );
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
  }, [opened, pointerRef, warmthRef]);

  return <canvas ref={canvasRef} className={styles.prismCanvas} aria-hidden="true" />;
}

/** Catch the Light — glide across the hanging crystal to awaken pastel watercolor prism flecks. */
function SunPrismScene({ content }: { content: CardPersonalization }) {
  const [opened, setOpened] = useState(false);
  const [awakening, setAwakening] = useState(false);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);
  const pointerRef = useRef({ x: 0.645, y: 0.37 });
  const warmthRef = useRef(0);
  const glideStateRef = useRef<{ active: boolean; lastX: number; lastY: number; dist: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
    dist: 0,
  });
  const suppressClickRef = useRef(false);

  const note = toPreviewContent(content);
  const label = labels["sun-prism"];

  useEffect(() => {
    if (!hasInteracted.current) return;
    if (opened) {
      noteRef.current?.focus({ preventScroll: true });
    } else {
      openBtnRef.current?.focus({ preventScroll: true });
    }
  }, [opened]);

  function openCard() {
    hasInteracted.current = true;
    warmthRef.current = 1;
    setAwakening(false);
    setOpened(true);
  }

  function closeCard() {
    hasInteracted.current = true;
    warmthRef.current = 0;
    setAwakening(false);
    setOpened(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      closeCard();
    }
  }

  function updatePointer(event: ReactPointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height);
    pointerRef.current = { x: nx, y: ny };

    const nearCrystal = Math.hypot(nx - 0.645, ny - 0.37) < 0.24;
    if (nearCrystal && !opened) {
      warmthRef.current = Math.min(1, warmthRef.current + 0.14);
      setAwakening(true);
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (opened) return;
    updatePointer(event);
    glideStateRef.current = {
      active: true,
      lastX: event.clientX,
      lastY: event.clientY,
      dist: 0,
    };
    warmthRef.current = Math.min(1, warmthRef.current + 0.35);
    setAwakening(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    updatePointer(event);
    const g = glideStateRef.current;
    if (!g.active || opened) return;
    const step = Math.hypot(event.clientX - g.lastX, event.clientY - g.lastY);
    g.lastX = event.clientX;
    g.lastY = event.clientY;
    g.dist += step;
    warmthRef.current = Math.min(1, 0.35 + g.dist / 72);
    if (g.dist >= 54) {
      g.active = false;
      suppressClickRef.current = true;
      openCard();
    }
  }

  function handlePointerUp() {
    glideStateRef.current.active = false;
  }

  function handleClick() {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (opened) {
      closeCard();
    } else {
      openCard();
    }
  }

  return (
    <main
      className={`${styles.root} ${styles.prismBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div
        className={`${styles.sceneStage} ${styles.prismStage} ${opened ? styles.open : ""} ${awakening ? styles.prismAwakening : ""}`}
        onPointerMove={updatePointer}
      >
        <Image
          src={GENERAL_SCENE_ARTWORK_SRCS["sun-prism"]}
          alt=""
          fill
          sizes="(max-width: 560px) 100vw, 560px"
          className={styles.stageImg}
          priority
          unoptimized
        />

        <div className={styles.prismWarmth} aria-hidden="true" />
        <SunPrismCanvas opened={opened} pointerRef={pointerRef} warmthRef={warmthRef} />

        <button
          ref={openBtnRef}
          type="button"
          className={`${styles.openBtn} ${styles.prismOpenBtn}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onClick={handleClick}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        />

        <span className={`${styles.coverFor} ${styles.prismFor}`} aria-hidden="true">
          {note.recipientName}
        </span>

        <section className={styles.prismInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.prismVellumCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.prismNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.prismClose}`}
              onClick={closeCard}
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

type ClassicGeneralSceneSlug =
  | "sunlit-shutters"
  | "firefly-jar"
  | "rainy-window"
  | "paper-boat"
  | "brass-compass";

/** Tactile Atelier Gouache scene cards with bespoke physical reveals. */
export function GeneralSceneCards({
  design,
  content,
}: {
  design: GeneralSceneSlug;
  content: CardPersonalization;
}) {
  if (design === "between-the-pages") {
    return <BetweenThePagesScene content={content} />;
  }
  if (design === "morning-pour") {
    return <MorningPourScene content={content} />;
  }
  if (design === "sun-prism") {
    return <SunPrismScene content={content} />;
  }
  return <ClassicGeneralSceneCard design={design} content={content} />;
}

function ClassicGeneralSceneCard({
  design,
  content,
}: {
  design: ClassicGeneralSceneSlug;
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
      noteRef.current?.focus({ preventScroll: true });
    } else {
      openBtnRef.current?.focus({ preventScroll: true });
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
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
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
            {note.recipientName}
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
            {note.recipientName}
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
                <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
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
                <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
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
            {note.recipientName}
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
            {note.recipientName}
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
                <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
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
          {note.recipientName}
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
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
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
