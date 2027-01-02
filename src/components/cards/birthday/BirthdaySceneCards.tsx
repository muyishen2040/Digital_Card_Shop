"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import styles from "./BirthdaySceneCards.module.css";

export type BirthdaySceneSlug =
  | "patisserie-box"
  | "birthday-sparkler"
  | "instant-keepsake"
  | "festive-cracker"
  | "music-box"
  | "wish-balloons"
  | "starlight-globe"
  | "birthday-pinata"
  | "cake-ribbon-pull"
  | "lucky-year-ticket"
  | "birthday-capsule"
  | "cherry-on-top"
  | "birthday-fireworks";

export const BIRTHDAY_SCENE_ARTWORK_SRCS: Readonly<Record<BirthdaySceneSlug, string>> = {
  "patisserie-box": "/cards/birthday/patisserie-box.webp",
  "birthday-sparkler": "/cards/birthday/birthday-sparkler.webp",
  "instant-keepsake": "/cards/birthday/instant-keepsake.webp",
  "festive-cracker": "/cards/birthday/festive-cracker.webp",
  "music-box": "/cards/birthday/music-box.webp",
  "wish-balloons": "/cards/birthday/wish-balloons.webp",
  "starlight-globe": "/cards/birthday/starlight-globe.webp",
  "birthday-pinata": "/cards/birthday/birthday-pinata.webp",
  "cake-ribbon-pull": "/cards/birthday/cake-ribbon-pull.webp",
  "lucky-year-ticket": "/cards/birthday/lucky-year-ticket.webp",
  "birthday-capsule": "/cards/birthday/birthday-capsule.webp",
  "cherry-on-top": "/cards/birthday/cherry-on-top.webp",
  "birthday-fireworks": "/cards/birthday/birthday-fireworks.webp",
};

export const BIRTHDAY_SCENE_SPRITE_SRCS = {
  patisserieBoxLid: "/cards/birthday/patisserie-box-lid.webp",
  patisserieBoxTable: "/cards/birthday/patisserie-box-table.webp",
  festiveCrackerLeft: "/cards/birthday/festive-cracker-left.webp",
  festiveCrackerRight: "/cards/birthday/festive-cracker-right.webp",
  festiveCrackerBg: "/cards/birthday/festive-cracker-bg.webp",
  musicBoxLid: "/cards/birthday/music-box-lid.webp",
  musicBoxBase: "/cards/birthday/music-box-base.webp",
  musicBoxKey: "/cards/birthday/music-box-key.webp",
  wishBalloonsProp: "/cards/birthday/wish-balloons-prop.webp",
  wishBalloonsSky: "/cards/birthday/wish-balloons-sky.webp",
  cherryOnTopCherry: "/cards/birthday/cherry-on-top-cherry.webp",
} as const;

const LABELS: Readonly<Record<BirthdaySceneSlug, { card: string; open: string; close: string; status: string }>> = {
  "patisserie-box": {
    card: "Patisserie Box birthday greeting card",
    open: "Lift the striped patisserie box lid to read the birthday note",
    close: "Close the patisserie box lid",
    status: "Patisserie box lid opened. Birthday message revealed.",
  },
  "birthday-sparkler": {
    card: "Birthday Sparkler birthday greeting card",
    open: "Ignite the rooftop sparkler to reveal the birthday note",
    close: "Extinguish the birthday sparkler",
    status: "Birthday sparkler ignited. Message illuminated in the twilight sky.",
  },
  "instant-keepsake": {
    card: "Instant Keepsake birthday greeting card",
    open: "Press the camera shutter to print and develop the birthday keepsake",
    close: "Tuck the instant print away",
    status: "Instant keepsake printed and developed. Birthday message revealed.",
  },
  "festive-cracker": {
    card: "Festive Cracker birthday greeting card",
    open: "Pull apart the marbled emerald party cracker to reveal the birthday fortune",
    close: "Reset the festive party cracker",
    status: "Party cracker snapped open. Birthday fortune revealed.",
  },
  "music-box": {
    card: "Heirloom Music Box birthday greeting card",
    open: "Wind the brass key to open the walnut music box and read the birthday note",
    close: "Close the heirloom music box lid",
    status: "Heirloom music box opened. Birthday message revealed.",
  },
  "wish-balloons": {
    card: "Wish Balloons birthday greeting card",
    open: "Release the painted balloons to lift the birthday note into view",
    close: "Bring the birthday balloons back down",
    status: "Wish balloons floated upward. Birthday message revealed.",
  },
  "starlight-globe": {
    card: "Starlight Globe birthday greeting card",
    open: "Shake the antique glass starlight dome to reveal the birthday wish",
    close: "Settle the starlight dome",
    status: "Starlight globe swirled with golden dust. Birthday message revealed.",
  },
  "birthday-pinata": {
    card: "Star Piñata birthday greeting card",
    open: "Swing the star piñata three times to burst open confetti and reveal the birthday note",
    close: "Reset the star piñata",
    status: "Star piñata burst open with confetti. Birthday message revealed.",
  },
  "cake-ribbon-pull": {
    card: "Cake Ribbon Pull birthday greeting card",
    open: "Pull one of three silk ribbons tucked beneath the cake to draw a lucky gold charm",
    close: "Tuck the lucky charm note away",
    status: "Lucky gold charm drawn from beneath the cake. Birthday message revealed.",
  },
  "lucky-year-ticket": {
    card: "Lucky Year Ticket birthday greeting card",
    open: "Scratch or activate the brushed gold-leaf seal to reveal your birthday message",
    close: "Fold the letterpress birthday ticket closed",
    status: "Gold-leaf seal scratched open. Letterpress birthday message revealed.",
  },
  "birthday-capsule": {
    card: "Wish Capsule Machine birthday greeting card",
    open: "Turn the brass dial to tumble out and pop open a birthday wish capsule",
    close: "Tuck the wish capsule birthday note away",
    status: "Wish capsule popped open. Birthday message revealed.",
  },
  "cherry-on-top": {
    card: "Cherry on Top birthday greeting card",
    open: "Tap to drop the ruby cherry onto the sundae and light the birthday sparkler",
    close: "Reset the Cherry on Top sundae",
    status: "Cherry landed and sparkler lit. Birthday message revealed.",
  },
  "birthday-fireworks": {
    card: "Midnight Fireworks birthday greeting card",
    open: "Tap the night sky three times to launch birthday fireworks",
    close: "Close the starlit birthday note",
    status: "Midnight fireworks lit the harbor sky. Birthday message revealed.",
  },
};

/** Live crackling sparkler fountain originating at the exact wire tip (50.35%, 46.53%). */
function SparklerCanvas({ opened }: { opened: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
    }

    resize();
    window.addEventListener("resize", resize);

    const sparks: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      decay: number;
      warm: boolean;
    }> = [];

    function spawn(count: number) {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const ox = canvas.width * 0.5035;
      const oy = canvas.height * 0.4653;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.6 + Math.random() * 4.6) * dpr;
        sparks.push({
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8 * dpr,
          life: 1,
          decay: 0.02 + Math.random() * 0.032,
          warm: Math.random() > 0.35,
        });
      }
    }

    if (opened) spawn(24);

    let rafId = 0;
    function tick() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (opened) {
        spawn(4);
      } else if (Math.random() < 0.24) {
        spawn(1);
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.09 * dpr;
        s.vx *= 0.985;
        s.life -= s.decay;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = s.warm
          ? `rgba(255, 224, 134, ${s.life})`
          : `rgba(255, 251, 232, ${s.life})`;
        ctx.lineWidth = (1.1 + s.life * 1.4) * dpr;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 2.3, s.y - s.vy * 2.3);
        ctx.stroke();
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [opened]);

  return <canvas ref={canvasRef} className={styles.sparklerCanvas} aria-hidden="true" />;
}

/** One-shot celebratory gold, emerald & terracotta tissue confetti burst when the cracker snaps. */
function CrackerConfettiCanvas({ opened }: { opened: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!opened || reduced) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));

    const palette = ["#d6af58", "#c25943", "#2b634b", "#f3d893", "#e29a78"];
    const pieces = Array.from({ length: 42 }, (_, i) => {
      const a = Math.random() * Math.PI * 2;
      const spd = (2.2 + Math.random() * 5.6) * dpr;
      return {
        x: canvas.width * 0.5,
        y: canvas.height * 0.505,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2.2 * dpr,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
        size: (4 + Math.random() * 5) * dpr,
        color: palette[i % palette.length],
        life: 1,
      };
    });

    let rafId = 0;
    function tick() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = pieces.length - 1; i >= 0; i -= 1) {
        const c = pieces[i];
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.12 * dpr;
        c.vx *= 0.98;
        c.rot += c.vrot;
        c.life -= 0.014;
        if (c.life <= 0) {
          pieces.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.globalAlpha = Math.min(1, c.life * 1.4);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size * 0.35, c.size, c.size * 0.7);
        ctx.restore();
      }
      if (pieces.length > 0) {
        rafId = requestAnimationFrame(tick);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [opened]);

  return <canvas ref={canvasRef} className={styles.crackerCanvas} aria-hidden="true" />;
}

/** Swirling golden starlight flakes confined inside the circular glass dome. */
function GlobeSnowCanvas({ opened }: { opened: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
    }

    resize();
    window.addEventListener("resize", resize);

    let energy = opened ? 1.45 : 0.18;
    const flakes = Array.from({ length: 58 }, (_, i) => ({
      angle: i * 1.31,
      rad: 0.08 + ((i * 23) % 38) * 0.01,
      speed: 0.008 + ((i * 17) % 18) * 0.001,
      yOff: (i * 0.173) % 1,
      size: 1.1 + ((i * 7) % 5) * 0.45,
      phase: i * 0.92,
    }));

    let rafId = 0;
    function tick(now: number) {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      energy = Math.max(0.18, energy * 0.992);

      for (const f of flakes) {
        f.angle += f.speed * (0.4 + energy * 3.8);
        f.yOff = (f.yOff + 0.0014 * (1 + energy * 2.5)) % 1;
        const cx = w * 0.5 + Math.cos(f.angle) * (w * f.rad);
        const cy = h * (0.14 + f.yOff * 0.72) + Math.sin(f.angle * 1.5) * (h * 0.06 * energy);
        const twinkle = 0.45 + 0.55 * Math.sin(now * 0.007 + f.phase);
        const alpha = twinkle * (0.28 + Math.min(0.72, energy * 0.8));
        const r = f.size * dpr;

        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 3.2);
        g.addColorStop(0, `rgba(255, 248, 206, ${alpha})`);
        g.addColorStop(0.45, `rgba(255, 212, 114, ${alpha * 0.6})`);
        g.addColorStop(1, "rgba(255, 200, 90, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [opened]);

  return <canvas ref={canvasRef} className={styles.globeSnowCanvas} aria-hidden="true" />;
}

/** Thirteen tactile Atelier Gouache birthday scene cards with bespoke physical reveals. */
export function BirthdaySceneCards({
  design,
  content,
}: {
  design: BirthdaySceneSlug;
  content: CardPersonalization;
}) {
  if (design === "birthday-pinata") {
    return <PinataSceneCard content={content} />;
  }
  if (design === "cake-ribbon-pull") {
    return <CakeRibbonPullSceneCard content={content} />;
  }
  if (design === "lucky-year-ticket") {
    return <LuckyYearTicketSceneCard content={content} />;
  }
  if (design === "birthday-capsule") {
    return <BirthdayCapsuleSceneCard content={content} />;
  }
  if (design === "cherry-on-top") {
    return <CherryOnTopSceneCard content={content} />;
  }
  if (design === "birthday-fireworks") {
    return <BirthdayFireworksSceneCard content={content} />;
  }
  return <ClassicSceneCard design={design} content={content} />;
}

type ClassicSceneSlug = Exclude<
  BirthdaySceneSlug,
  | "birthday-pinata"
  | "cake-ribbon-pull"
  | "lucky-year-ticket"
  | "birthday-capsule"
  | "cherry-on-top"
  | "birthday-fireworks"
>;

function ClassicSceneCard({
  design,
  content,
}: {
  design: ClassicSceneSlug;
  content: CardPersonalization;
}) {
  const [opened, setOpened] = useState(false);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);

  const note = toPreviewContent(content);
  const label = LABELS[design];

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
    setOpened((prev) => !prev);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      hasInteracted.current = true;
      setOpened(false);
    }
  }

  if (design === "patisserie-box") {
    return (
      <main
        className={`${styles.root} ${styles.patisserieBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.patisserieStage} ${opened ? styles.open : ""}`}>
          <section className={styles.patisserieInterior} aria-hidden={!opened} inert={!opened}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.patisserieNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.patisserieClose}`}
              onClick={toggle}
              disabled={!opened}
              aria-label={label.close}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </section>

          <Image
            src={BIRTHDAY_SCENE_SPRITE_SRCS.patisserieBoxTable}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={`${styles.stageImg} ${styles.patisserieTable}`}
            priority
            unoptimized
          />

          <div className={styles.patisserieLid} aria-hidden="true">
            <Image
              src={BIRTHDAY_SCENE_SPRITE_SRCS.patisserieBoxLid}
              alt=""
              width={775}
              height={788}
              className={styles.patisserieLidImg}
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
          <span className={`${styles.coverFor} ${styles.patisserieFor}`} aria-hidden="true">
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

  if (design === "birthday-sparkler") {
    return (
      <main
        className={`${styles.root} ${styles.sparklerBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.sparklerStage} ${opened ? styles.open : ""}`}>
          <Image
            src={BIRTHDAY_SCENE_ARTWORK_SRCS["birthday-sparkler"]}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
          <div className={styles.sparklerGlow} aria-hidden="true" />
          <SparklerCanvas opened={opened} />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
          <span className={`${styles.coverFor} ${styles.sparklerFor}`} aria-hidden="true">
            {note.recipientName}
          </span>

          <section className={styles.sparklerInterior} aria-hidden={!opened} inert={!opened}>
            <div className={styles.sparklerSkyCard}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.sparklerNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Birthday message for ${note.recipientName}`}
              >
                <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.sparklerClose}`}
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

  if (design === "instant-keepsake") {
    return (
      <main
        className={`${styles.root} ${styles.cameraBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.cameraStage} ${opened ? styles.open : ""}`}>
          <div className={styles.cameraLayer} aria-hidden="true">
            <Image
              src={BIRTHDAY_SCENE_ARTWORK_SRCS["instant-keepsake"]}
              alt=""
              fill
              sizes="(max-width: 560px) 100vw, 560px"
              className={styles.stageImg}
              priority
              unoptimized
            />
          </div>
          <div className={styles.cameraFlash} aria-hidden="true" />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
          <span className={`${styles.coverFor} ${styles.cameraFor}`} aria-hidden="true">
            {note.recipientName}
          </span>

          <section className={styles.photoSlotClip} aria-hidden={!opened} inert={!opened}>
            <div className={styles.polaroidPrint}>
              <div className={styles.polaroidFrame}>
                <article
                  ref={noteRef}
                  className={`${styles.scrollNote} ${styles.polaroidNoteInner}`}
                  data-card-text-region
                  style={cardTextStyle(note.textSize)}
                  tabIndex={-1}
                  aria-label={`Birthday message for ${note.recipientName}`}
                >
                  <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                  <p className={styles.bodyCopy}>{note.message}</p>
                </article>
              </div>
              <p className={styles.polaroidChin} style={cardTextStyle(note.textSize)}>
                {note.senderName}
              </p>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.polaroidClose}`}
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

  if (design === "festive-cracker") {
    return (
      <main
        className={`${styles.root} ${styles.crackerBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.crackerStage} ${opened ? styles.open : ""}`}>
          <Image
            src={BIRTHDAY_SCENE_SPRITE_SRCS.festiveCrackerBg}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />

          <div className={`${styles.crackerHalf} ${styles.crackerLeft}`} aria-hidden="true">
            <Image
              src={BIRTHDAY_SCENE_SPRITE_SRCS.festiveCrackerLeft}
              alt=""
              width={464}
              height={393}
              className={styles.crackerImg}
              priority
              unoptimized
            />
          </div>
          <div className={`${styles.crackerHalf} ${styles.crackerRight}`} aria-hidden="true">
            <Image
              src={BIRTHDAY_SCENE_SPRITE_SRCS.festiveCrackerRight}
              alt=""
              width={464}
              height={393}
              className={styles.crackerImg}
              priority
              unoptimized
            />
          </div>

          <CrackerConfettiCanvas opened={opened} />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
          <span className={`${styles.coverFor} ${styles.crackerFor}`} aria-hidden="true">
            {note.recipientName}
          </span>

          <section className={styles.crackerInterior} aria-hidden={!opened} inert={!opened}>
            <div className={styles.crackerFortune}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.crackerNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Birthday fortune for ${note.recipientName}`}
              >
                <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.crackerClose}`}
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

  if (design === "music-box") {
    return (
      <main
        className={`${styles.root} ${styles.mbBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.mbStage} ${opened ? styles.open : ""}`}>
          <div className={styles.mbWorld}>
            <section className={styles.mbInterior} aria-hidden={!opened} inert={!opened}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.mbNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Birthday message for ${note.recipientName}`}
              >
                <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.mbClose}`}
                onClick={toggle}
                disabled={!opened}
                aria-label={label.close}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </section>

            <Image
              src={BIRTHDAY_SCENE_SPRITE_SRCS.musicBoxBase}
              alt=""
              fill
              sizes="(max-width: 560px) 100vw, 560px"
              className={`${styles.stageImg} ${styles.mbBase}`}
              priority
              unoptimized
            />
            <div className={styles.mbKey} aria-hidden="true">
              <Image
                src={BIRTHDAY_SCENE_SPRITE_SRCS.musicBoxKey}
                alt=""
                width={180}
                height={209}
                className={styles.mbKeyImg}
                priority
                unoptimized
              />
            </div>
            <div className={styles.mbLid} aria-hidden="true">
              <Image
                src={BIRTHDAY_SCENE_SPRITE_SRCS.musicBoxLid}
                alt=""
                width={673}
                height={506}
                className={styles.mbLidImg}
                priority
                unoptimized
              />
            </div>
          </div>

          <span className={`${styles.mbMusicNote} ${styles.mbMusicNote1}`} aria-hidden="true">♪</span>
          <span className={`${styles.mbMusicNote} ${styles.mbMusicNote2}`} aria-hidden="true">♫</span>
          <span className={`${styles.mbMusicNote} ${styles.mbMusicNote3}`} aria-hidden="true">♪</span>

          <button
            ref={openBtnRef}
            type="button"
            className={styles.openBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
          <span className={`${styles.coverFor} ${styles.mbFor}`} aria-hidden="true">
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

  if (design === "wish-balloons") {
    return (
      <main
        className={`${styles.root} ${styles.balloonsBackdrop} ${opened ? styles.open : ""}`}
        aria-label={label.card}
        onKeyDown={onKeyDown}
      >
        <div className={`${styles.sceneStage} ${styles.balloonsStage} ${opened ? styles.open : ""}`}>
          <Image
            src={BIRTHDAY_SCENE_SPRITE_SRCS.wishBalloonsSky}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
          <div className={styles.balloonsSpriteWrap} aria-hidden="true">
            <Image
              src={BIRTHDAY_SCENE_SPRITE_SRCS.wishBalloonsProp}
              alt=""
              width={568}
              height={1008}
              className={styles.balloonsSpriteImg}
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
          <span className={`${styles.coverFor} ${styles.balloonsFor}`} aria-hidden="true">
            {note.recipientName}
          </span>

          <section className={styles.balloonsInterior} aria-hidden={!opened} inert={!opened}>
            <div className={styles.balloonsVellum}>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.balloonsNoteInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Birthday wish for ${note.recipientName}`}
              >
                <h1 className={styles.noteHeading}>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
              </article>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.balloonsClose}`}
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

  /* starlight-globe */
  return (
    <main
      className={`${styles.root} ${styles.globeBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div className={`${styles.sceneStage} ${styles.globeStage} ${opened ? styles.open : ""}`}>
        <div className={styles.globeScene} aria-hidden="true">
          <Image
            src={BIRTHDAY_SCENE_ARTWORK_SRCS["starlight-globe"]}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
          <GlobeSnowCanvas opened={opened} />
        </div>

        <button
          ref={openBtnRef}
          type="button"
          className={styles.openBtn}
          onClick={toggle}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        />
        <span className={`${styles.coverFor} ${styles.globeFor}`} aria-hidden="true">
          {note.recipientName}
        </span>

        <section className={styles.globeInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.globeSkyCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.globeNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday wish for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.globeClose}`}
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

/* ================================================================
   8. STAR PIÑATA — 3-tap pendulum swing + painted confetti burst
   ================================================================ */

type PinataParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
  shape: "rect" | "petal";
  life: number;
  decay: number;
  swayPhase: number;
};

function PinataConfettiCanvas({ taps, burstTick }: { taps: number; burstTick: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<PinataParticle[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || taps === 0) {
      particlesRef.current = [];
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const palette = ["#c86346", "#d99f44", "#7e967b", "#f6ebd6", "#e09a7e", "#e8c268"];
    const count = taps >= 3 ? 76 : taps === 2 ? 18 : 11;
    const ox = w * 0.5;
    const oy = h * 0.43;

    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speedBase = taps >= 3 ? 2.4 + Math.random() * 6.4 : 1.1 + Math.random() * 2.8;
      const spd = speedBase * dpr;
      particlesRef.current.push({
        x: ox + (Math.random() - 0.5) * w * 0.08,
        y: oy + (Math.random() - 0.5) * h * 0.06,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (taps >= 3 ? 2.8 : 1.1) * dpr,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        w: (taps >= 3 ? 5.5 + Math.random() * 6 : 4 + Math.random() * 4) * dpr,
        h: (taps >= 3 ? 3.4 + Math.random() * 3.8 : 2.6 + Math.random() * 2.4) * dpr,
        color: palette[i % palette.length],
        shape: i % 3 === 0 ? "petal" : "rect",
        life: 1,
        decay: taps >= 3 ? 0.0085 + Math.random() * 0.007 : 0.02 + Math.random() * 0.012,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }

    if (rafRef.current) return;

    function tick(now: number) {
      const c = canvasRef.current;
      const context = c?.getContext("2d");
      if (!c || !context) {
        rafRef.current = 0;
        return;
      }
      const list = particlesRef.current;
      context.clearRect(0, 0, c.width, c.height);

      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i];
        p.x += p.vx + Math.sin(now * 0.005 + p.swayPhase) * 0.55 * dpr;
        p.y += p.vy;
        p.vy += 0.11 * dpr;
        p.vx *= 0.982;
        p.rot += p.vrot;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > c.height + 24 * dpr) {
          list.splice(i, 1);
          continue;
        }

        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.rot);
        context.globalAlpha = Math.min(1, p.life * 1.35);
        context.fillStyle = p.color;
        if (p.shape === "petal") {
          context.beginPath();
          context.ellipse(0, 0, p.w * 0.62, p.h * 0.55, 0, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        }
        context.restore();
      }

      if (list.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [taps, burstTick]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.pinataCanvas} aria-hidden="true" />;
}

function PinataSceneCard({ content }: { content: CardPersonalization }) {
  const [taps, setTaps] = useState(0);
  const [burstTick, setBurstTick] = useState(0);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);

  const opened = taps >= 3;
  const note = toPreviewContent(content);
  const label = LABELS["birthday-pinata"];

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        noteRef.current?.focus({ preventScroll: true });
      } else if (taps === 0) {
        openBtnRef.current?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 440);
    return () => window.clearTimeout(timer);
  }, [opened, taps]);

  function handleTap() {
    if (opened) return;
    hasInteracted.current = true;
    setTaps((prev) => Math.min(3, prev + 1));
    setBurstTick((prev) => prev + 1);
  }

  function handleClose() {
    hasInteracted.current = true;
    setTaps(0);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      handleClose();
    }
  }

  const tapStatus =
    taps === 1
      ? "First swing on the star piñata. Two more taps to burst."
      : taps === 2
        ? "Second swing — the star piñata glows warmly. One more tap to burst."
        : taps >= 3
          ? label.status
          : "";

  const swingClass =
    taps === 1 ? styles.pinataTap1 : taps === 2 ? styles.pinataTap2 : taps >= 3 ? styles.pinataBurst : "";

  return (
    <main
      className={`${styles.root} ${styles.pinataBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div className={`${styles.sceneStage} ${styles.pinataStage} ${swingClass} ${opened ? styles.open : ""}`}>
        <div className={styles.pinataArtLayer} aria-hidden="true">
          <Image
            src={BIRTHDAY_SCENE_ARTWORK_SRCS["birthday-pinata"]}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
          <div className={styles.pinataGlow} />
        </div>

        <PinataConfettiCanvas taps={taps} burstTick={burstTick} />

        <div className={styles.pinataPips} aria-hidden="true">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`${styles.pinataPip} ${taps >= step ? styles.pinataPipActive : ""}`}
            />
          ))}
        </div>

        <button
          ref={openBtnRef}
          type="button"
          className={styles.openBtn}
          onClick={handleTap}
          aria-expanded={opened}
          aria-label={
            opened
              ? label.close
              : `${label.open} (${taps} of 3 swings)`
          }
        />

        <span className={`${styles.coverFor} ${styles.pinataFor}`} aria-hidden="true">
          {note.recipientName}
        </span>

        <section className={styles.pinataInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.pinataDeckleNote}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.pinataNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.pinataClose}`}
              onClick={handleClose}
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
        {tapStatus}
      </span>
    </main>
  );
}

/* ================================================================
   9. CAKE RIBBON PULL — Living candle flame + 3 silk charm ribbons
   ================================================================ */

type CakeCharmId = "star" | "clover" | "key";

const CAKE_CHARMS: ReadonlyArray<{
  id: CakeCharmId;
  colorName: string;
  charmTitle: string;
  fortune: string;
  pillText: string;
  xRatio: number;
  draftSign: number;
  ribbonStops: readonly [string, string, string];
  ribbonStroke: string;
  ribbonPath: string;
  sheenPath: string;
  shadowPath: string;
  charmX: number;
  charmY: number;
}> = [
  {
    id: "star",
    colorName: "blush rose",
    charmTitle: "Golden Star",
    fortune: "Big wishes ahead",
    pillText: "Golden Star — Big wishes ahead",
    xRatio: 0.27,
    draftSign: -1,
    ribbonStops: ["#f0c3c4", "#d99296", "#b56a70"],
    ribbonStroke: "#a45c62",
    ribbonPath: "M47 -32 C44 12, 57 52, 46 96 C38 128, 35 144, 41 162 L53 160 C48 142, 50 124, 58 95 C68 52, 56 12, 59 -32 Z",
    sheenPath: "M51 -26 C49 14, 60 52, 50 96 C43 126, 41 142, 46 158",
    shadowPath: "M51 -26 C48 16, 61 56, 50 100 C42 132, 39 148, 45 166 L57 164 C52 146, 54 128, 62 99 C72 56, 60 16, 63 -26 Z",
    charmX: 47,
    charmY: 183,
  },
  {
    id: "clover",
    colorName: "dusty sage",
    charmTitle: "Four-Leaf Clover",
    fortune: "Lucky year ahead",
    pillText: "Four-Leaf Clover — Lucky year ahead",
    xRatio: 0.5,
    draftSign: 0.65,
    ribbonStops: ["#c2d1bc", "#95ab8e", "#6d8368"],
    ribbonStroke: "#5e7459",
    ribbonPath: "M42 -32 C45 14, 38 56, 47 100 C53 130, 52 148, 44 166 L56 166 C63 148, 64 128, 58 98 C50 56, 57 14, 54 -32 Z",
    sheenPath: "M47 -26 C49 14, 43 56, 51 100 C56 128, 56 146, 49 163",
    shadowPath: "M46 -26 C49 18, 42 60, 51 104 C57 134, 56 152, 48 170 L60 170 C67 152, 68 132, 62 102 C54 60, 61 18, 58 -26 Z",
    charmX: 50,
    charmY: 189,
  },
  {
    id: "key",
    colorName: "antique gold",
    charmTitle: "Golden Key",
    fortune: "New doors opening",
    pillText: "Golden Key — New doors opening",
    xRatio: 0.73,
    draftSign: 1,
    ribbonStops: ["#f2daa0", "#d4ae64", "#a9813a"],
    ribbonStroke: "#8f6928",
    ribbonPath: "M37 -32 C40 12, 29 52, 40 96 C48 128, 50 144, 44 162 L56 160 C61 142, 59 124, 52 95 C42 52, 52 12, 49 -32 Z",
    sheenPath: "M42 -26 C45 14, 35 52, 45 96 C52 126, 54 142, 49 158",
    shadowPath: "M41 -26 C44 16, 33 56, 44 100 C52 132, 54 148, 48 166 L60 164 C65 146, 63 128, 56 99 C46 56, 56 16, 53 -26 Z",
    charmX: 50,
    charmY: 183,
  },
];

function CharmEmblem({ id, cx, cy, scale = 1, gradId }: { id: CakeCharmId; cx: number; cy: number; scale?: number; gradId: string }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <circle cx="0" cy="-19" r="3.4" fill="none" stroke={`url(#${gradId})`} strokeWidth="1.9" />
      {id === "star" && (
        <g>
          <path
            d="M0 -15 L4.2 -4.8 L15.2 -3.8 L6.8 3.2 L9.4 14 L0 8.2 L-9.4 14 L-6.8 3.2 L-15.2 -3.8 L-4.2 -4.8 Z"
            fill={`url(#${gradId})`}
            stroke="#855f1e"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path d="M0 -10 L0 5 M-7 -1.5 L7 -1.5 M-4.5 -5.5 L4.5 4.5 M4.5 -5.5 L-4.5 4.5" stroke="rgba(255,248,218,0.68)" strokeWidth="0.85" strokeLinecap="round" />
        </g>
      )}
      {id === "clover" && (
        <g>
          <path
            d="M0 -1 C-1 -12, -13 -14, -10 -3 C-14 -2, -12 10, -1 2 C-1 13, -10 14, -3 17 L0 12 L1 2 C12 10, 14 -2, 10 -3 C13 -14, 1 -12, 0 -1 Z"
            fill={`url(#${gradId})`}
            stroke="#855f1e"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path d="M0 -1 L-5.5 -6 M0 -1 L5.5 -6 M0 1 L-5.5 5 M0 1 L5.5 5" stroke="rgba(255,248,218,0.65)" strokeWidth="0.85" strokeLinecap="round" />
          <path d="M0 4 C1 10, 4 14, 7 16" fill="none" stroke="#9b7229" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {id === "key" && (
        <g>
          <circle cx="0" cy="-7" r="7.5" fill="none" stroke={`url(#${gradId})`} strokeWidth="3.2" />
          <circle cx="0" cy="-7" r="7.5" fill="none" stroke="#855f1e" strokeWidth="0.9" />
          <circle cx="0" cy="-7" r="3" fill="none" stroke="rgba(255,248,218,0.72)" strokeWidth="0.8" />
          <path d="M0 0.5 L0 17.5" stroke={`url(#${gradId})`} strokeWidth="3" strokeLinecap="round" />
          <path d="M0 0.5 L0 17.5" stroke="#855f1e" strokeWidth="0.8" strokeLinecap="round" />
          <path d="M-3 4 L3 4 M0 11 L5.5 11 M0 15.5 L4.5 15.5" stroke={`url(#${gradId})`} strokeWidth="2.3" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

type CakeSparkle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  decay: number;
  star: boolean;
  color: string;
};

function CakeSparkleCanvas({
  burstTick,
  originXRatio,
  tugging,
}: {
  burstTick: number;
  originXRatio: number;
  tugging: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flecksRef = useRef<CakeSparkle[]>([]);
  const rafRef = useRef<number>(0);
  const tuggingRef = useRef(tugging);
  const originRef = useRef(originXRatio);

  useEffect(() => {
    tuggingRef.current = tugging;
    originRef.current = originXRatio;
  }, [tugging, originXRatio]);

  const ensureLoop = useCallback(() => {
    if (rafRef.current) return;
    function tick() {
      const c = canvasRef.current;
      const ctx = c?.getContext("2d");
      if (!c || !ctx) {
        rafRef.current = 0;
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const list = flecksRef.current;

      if (tuggingRef.current && Math.random() < 0.35) {
        const ox = c.width * originRef.current;
        const oy = c.height * 0.78;
        list.push({
          x: ox + (Math.random() - 0.5) * 30 * dpr,
          y: oy + (Math.random() - 0.5) * 20 * dpr,
          vx: (Math.random() - 0.5) * 1.4 * dpr,
          vy: -(0.8 + Math.random() * 1.6) * dpr,
          size: (1.6 + Math.random() * 2.2) * dpr,
          life: 1,
          decay: 0.024,
          star: Math.random() > 0.65,
          color: Math.random() > 0.4 ? "#f7df99" : "#fff7dc",
        });
      }

      ctx.clearRect(0, 0, c.width, c.height);
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const f = list[i];
        f.x += f.vx;
        f.y += f.vy;
        f.vy += 0.022 * dpr;
        f.vx *= 0.985;
        f.life -= f.decay;
        if (f.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life * 1.3);
        ctx.fillStyle = f.color;
        if (f.star) {
          ctx.translate(f.x, f.y);
          ctx.beginPath();
          for (let s = 0; s < 4; s += 1) {
            const a = (s * Math.PI) / 2;
            ctx.lineTo(Math.cos(a) * f.size * 1.8, Math.sin(a) * f.size * 1.8);
            ctx.lineTo(Math.cos(a + Math.PI / 4) * f.size * 0.45, Math.sin(a + Math.PI / 4) * f.size * 0.45);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (list.length > 0 || tuggingRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    if (burstTick > 0) {
      const ox = w * originXRatio;
      const oy = h * 0.78;
      const colors = ["#f8e4a6", "#e4ba64", "#fff7dc", "#d4a046"];
      for (let i = 0; i < 46; i += 1) {
        const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7 + (Math.random() - 0.5) * 0.6;
        const speed = (1.6 + Math.random() * 4.4) * dpr;
        flecksRef.current.push({
          x: ox + (Math.random() - 0.5) * 32 * dpr,
          y: oy + (Math.random() - 0.5) * 24 * dpr,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2 * dpr,
          size: (1.5 + Math.random() * 2.8) * dpr,
          life: 1,
          decay: 0.013 + Math.random() * 0.012,
          star: i % 3 === 0,
          color: colors[i % colors.length],
        });
      }
      ensureLoop();
    } else if (tugging) {
      ensureLoop();
    }
  }, [burstTick, originXRatio, tugging, ensureLoop]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.cakeSparkleCanvas} aria-hidden="true" />;
}

function CakeRibbonPullSceneCard({ content }: { content: CardPersonalization }) {
  const [opened, setOpened] = useState(false);
  const [selectedCharm, setSelectedCharm] = useState<CakeCharmId>("star");
  const [draggingId, setDraggingId] = useState<CakeCharmId | null>(null);
  const [pullPx, setPullPx] = useState(0);
  const [burstTick, setBurstTick] = useState(0);
  const [draftPulse, setDraftPulse] = useState(0);

  const noteRef = useRef<HTMLElement>(null);
  const ribbonBtnRefs = useRef<Record<CakeCharmId, HTMLButtonElement | null>>({
    star: null,
    clover: null,
    key: null,
  });
  const startYRef = useRef(0);
  const dragHandledRef = useRef(false);
  const hasInteracted = useRef(false);
  const draftTimerRef = useRef<number>(0);

  const note = toPreviewContent(content);
  const label = LABELS["cake-ribbon-pull"];
  const activeCharm = CAKE_CHARMS.find((c) => c.id === selectedCharm) ?? CAKE_CHARMS[0];

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        noteRef.current?.focus({ preventScroll: true });
      } else {
        ribbonBtnRefs.current[selectedCharm]?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [opened, selectedCharm]);

  useEffect(() => {
    return () => {
      window.clearTimeout(draftTimerRef.current);
    };
  }, []);

  function revealCharm(id: CakeCharmId) {
    const charm = CAKE_CHARMS.find((c) => c.id === id) ?? CAKE_CHARMS[0];
    hasInteracted.current = true;
    setSelectedCharm(id);
    setDraggingId(null);
    setPullPx(0);
    setOpened(true);
    setBurstTick((prev) => prev + 1);
    setDraftPulse(charm.draftSign);
    window.clearTimeout(draftTimerRef.current);
    draftTimerRef.current = window.setTimeout(() => setDraftPulse(0), 680);
  }

  function handleClose() {
    hasInteracted.current = true;
    setOpened(false);
    setDraggingId(null);
    setPullPx(0);
  }

  function onRibbonPointerDown(id: CakeCharmId, event: PointerEvent<HTMLButtonElement>) {
    if (opened) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    startYRef.current = event.clientY;
    dragHandledRef.current = false;
    setDraggingId(id);
    setSelectedCharm(id);
    setPullPx(0);
  }

  function onRibbonPointerMove(id: CakeCharmId, event: PointerEvent<HTMLButtonElement>) {
    if (draggingId !== id || opened) return;
    const dy = Math.max(0, Math.min(88, event.clientY - startYRef.current));
    setPullPx(dy);
  }

  function onRibbonPointerUp(id: CakeCharmId, event: PointerEvent<HTMLButtonElement>) {
    if (draggingId !== id) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    const dy = Math.max(0, event.clientY - startYRef.current);
    if (dy >= 30) {
      dragHandledRef.current = true;
      revealCharm(id);
    } else {
      setDraggingId(null);
      setPullPx(0);
    }
  }

  function onRibbonPointerCancel(id: CakeCharmId) {
    if (draggingId !== id) return;
    setDraggingId(null);
    setPullPx(0);
  }

  function onRibbonClick(id: CakeCharmId) {
    if (opened) return;
    if (dragHandledRef.current) {
      dragHandledRef.current = false;
      return;
    }
    revealCharm(id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      handleClose();
    }
  }

  const draggingCharm = draggingId ? CAKE_CHARMS.find((c) => c.id === draggingId) : null;
  const draftAmount = draggingCharm
    ? (pullPx / 88) * draggingCharm.draftSign
    : draftPulse;

  const flameStyle = {
    "--cake-draft": draftAmount.toFixed(3),
  } as CSSProperties;

  return (
    <main
      className={`${styles.root} ${styles.cakeBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div className={`${styles.sceneStage} ${styles.cakeStage} ${opened ? styles.open : ""}`}>
        <Image
          src={BIRTHDAY_SCENE_ARTWORK_SRCS["cake-ribbon-pull"]}
          alt=""
          fill
          sizes="(max-width: 560px) 100vw, 560px"
          className={styles.stageImg}
          priority
          unoptimized
        />

        {/* Living swaying watercolor candle flame over painted candle wick */}
        <div
          className={`${styles.cakeFlameAnchor} ${Math.abs(draftAmount) > 0.08 ? styles.cakeFlameDraft : ""}`}
          style={flameStyle}
          aria-hidden="true"
        >
          <span className={styles.cakeFlameHalo} />
          <span className={styles.cakeFlameOuter}>
            <span className={styles.cakeFlameInner} />
          </span>
        </div>

        {/* Three hand-draped curved SVG silk ribbons tucked beneath the scalloped cake plate */}
        <div className={styles.cakeRibbonsDeck}>
          {CAKE_CHARMS.map((charm) => {
            const isDragging = draggingId === charm.id;
            const isPulled = opened && selectedCharm === charm.id;
            const yOffset = isDragging ? pullPx : 0;
            const ribbonStyle = {
              left: `${charm.xRatio * 100}%`,
              "--ribbon-pull": `${yOffset}px`,
            } as CSSProperties;
            return (
              <button
                key={charm.id}
                ref={(el) => {
                  ribbonBtnRefs.current[charm.id] = el;
                }}
                type="button"
                className={`${styles.cakeRibbonBtn} ${charm.id === "clover" ? styles.cakeRibbonCenter : ""} ${isDragging ? styles.cakeRibbonDragging : ""} ${isPulled ? styles.cakeRibbonPulled : ""}`}
                style={ribbonStyle}
                onPointerDown={(e) => onRibbonPointerDown(charm.id, e)}
                onPointerMove={(e) => onRibbonPointerMove(charm.id, e)}
                onPointerUp={(e) => onRibbonPointerUp(charm.id, e)}
                onPointerCancel={() => onRibbonPointerCancel(charm.id)}
                onClick={() => onRibbonClick(charm.id)}
                disabled={opened}
                aria-expanded={opened && selectedCharm === charm.id}
                aria-label={`Pull the ${charm.colorName} silk ribbon to draw a lucky charm`}
              >
                <svg
                  className={styles.cakeRibbonSvg}
                  viewBox="0 0 96 226"
                  fill="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <defs>
                    <linearGradient id={`cakeSilk-${charm.id}`} x1="28" y1="0" x2="72" y2="176" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor={charm.ribbonStops[0]} />
                      <stop offset="52%" stopColor={charm.ribbonStops[1]} />
                      <stop offset="100%" stopColor={charm.ribbonStops[2]} />
                    </linearGradient>
                    <linearGradient id={`cakeGold-${charm.id}`} x1="30" y1="164" x2="68" y2="206" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#fbf0c8" />
                      <stop offset="46%" stopColor="#d8af5d" />
                      <stop offset="100%" stopColor="#946a25" />
                    </linearGradient>
                    <filter id={`cakePaint-${charm.id}`} x="-18%" y="-8%" width="136%" height="118%">
                      <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed={charm.id === "star" ? 3 : charm.id === "clover" ? 7 : 11} result="noise" />
                      <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.35" xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                  </defs>
                  {/* Soft cloth cast shadow on linen tablecloth */}
                  <path
                    d={charm.shadowPath}
                    fill="rgba(78, 57, 39, 0.2)"
                    transform="translate(2.5, 4)"
                    filter={`url(#cakePaint-${charm.id})`}
                  />
                  {/* Draped silk ribbon with painterly edge softness */}
                  <path
                    d={charm.ribbonPath}
                    fill={`url(#cakeSilk-${charm.id})`}
                    stroke={charm.ribbonStroke}
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                    filter={`url(#cakePaint-${charm.id})`}
                  />
                  {/* Soft satin sheen thread */}
                  <path
                    d={charm.sheenPath}
                    stroke="rgba(255, 250, 240, 0.5)"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  {/* Engraved antique-gold charm */}
                  <g className={styles.cakeCharmSwing}>
                    <CharmEmblem
                      id={charm.id}
                      cx={charm.charmX}
                      cy={charm.charmY}
                      gradId={`cakeGold-${charm.id}`}
                    />
                  </g>
                </svg>
              </button>
            );
          })}
        </div>

        <CakeSparkleCanvas
          burstTick={burstTick}
          originXRatio={activeCharm.xRatio}
          tugging={draggingId !== null}
        />

        <span className={`${styles.coverFor} ${styles.cakeFor}`} aria-hidden="true">
          {note.recipientName}
        </span>

        {/* Drawn lucky charm pill at top */}
        <div className={styles.cakeCharmPillWrap} aria-hidden={!opened}>
          <div className={styles.cakeCharmPill}>
            <svg className={styles.cakeCharmPillIcon} viewBox="-18 -24 36 44" fill="none" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="cakePillGold" x1="-14" y1="-16" x2="14" y2="16" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fdf3cc" />
                  <stop offset="50%" stopColor="#d8af5b" />
                  <stop offset="100%" stopColor="#946a24" />
                </linearGradient>
              </defs>
              <CharmEmblem id={activeCharm.id} cx={0} cy={0} scale={0.92} gradId="cakePillGold" />
            </svg>
            <span className={styles.cakeCharmPillText}>{activeCharm.pillText}</span>
          </div>
        </div>

        {/* Scrollable patisserie birthday note */}
        <section className={styles.cakeInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.cakeNoteCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.cakeNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.cakeClose}`}
              onClick={handleClose}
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
        {opened ? `${activeCharm.pillText}. ${label.status}` : ""}
      </span>
    </main>
  );
}

/* ================================================================
   10. LUCKY YEAR TICKET — Brushed gold-leaf scratch seal + letterpress
   ================================================================ */

type GoldDustFleck = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  decay: number;
  color: string;
};

type TicketFxController = {
  spawnDust: (normX: number, normY: number, count: number) => void;
  burstCenter: () => void;
  clear: () => void;
};

const FOIL_SIZE = 360;
const GRID_DIM = 20;

function buildCircularCellMask(): boolean[] {
  const mask: boolean[] = [];
  for (let row = 0; row < GRID_DIM; row += 1) {
    for (let col = 0; col < GRID_DIM; col += 1) {
      const nx = ((col + 0.5) / GRID_DIM) * 2 - 1;
      const ny = ((row + 0.5) / GRID_DIM) * 2 - 1;
      mask.push(nx * nx + ny * ny <= 0.9 * 0.9);
    }
  }
  return mask;
}

const SEAL_CELL_MASK = buildCircularCellMask();
const SEAL_TOTAL_CELLS = SEAL_CELL_MASK.filter(Boolean).length;

function paintBrushedGoldFoil(canvas: HTMLCanvasElement) {
  canvas.width = FOIL_SIZE;
  canvas.height = FOIL_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const half = FOIL_SIZE / 2;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, FOIL_SIZE, FOIL_SIZE);

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.clip();

  // Base brushed antique gold-leaf metallic gradient
  const baseGrad = ctx.createLinearGradient(28, 22, FOIL_SIZE - 24, FOIL_SIZE - 20);
  baseGrad.addColorStop(0, "#ebd18c");
  baseGrad.addColorStop(0.24, "#cfab54");
  baseGrad.addColorStop(0.48, "#f5e0a2");
  baseGrad.addColorStop(0.74, "#b98d36");
  baseGrad.addColorStop(1, "#dfbf6e");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, FOIL_SIZE, FOIL_SIZE);

  // Fine brushed metallic horizontal grain lines
  for (let i = 0; i < 140; i += 1) {
    const y = (i / 140) * FOIL_SIZE;
    const bright = i % 3 === 0;
    ctx.strokeStyle = bright ? "rgba(255, 247, 214, 0.24)" : "rgba(118, 82, 24, 0.14)";
    ctx.lineWidth = bright ? 1.1 : 0.9;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FOIL_SIZE, y + ((i % 7) - 3) * 1.4);
    ctx.stroke();
  }

  // Subtle gold-leaf mottled warmth
  for (let i = 0; i < 36; i += 1) {
    const gx = ((i * 73 + 29) % 100) * 0.01 * FOIL_SIZE;
    const gy = ((i * 47 + 19) % 100) * 0.01 * FOIL_SIZE;
    const gr = 18 + (i % 5) * 10;
    const m = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    m.addColorStop(0, i % 2 === 0 ? "rgba(255, 245, 204, 0.18)" : "rgba(132, 92, 26, 0.13)");
    m.addColorStop(1, "rgba(210, 170, 82, 0)");
    ctx.fillStyle = m;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft debossed perimeter depth inside the gold foil seal
  const rimGrad = ctx.createRadialGradient(half, half, half * 0.68, half, half, half);
  rimGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
  rimGrad.addColorStop(0.84, "rgba(110, 74, 18, 0.16)");
  rimGrad.addColorStop(1, "rgba(74, 48, 12, 0.38)");
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, FOIL_SIZE, FOIL_SIZE);

  // Delicate etched rings & 8-point antique starburst
  ctx.strokeStyle = "rgba(102, 68, 18, 0.36)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([2.5, 6]);
  ctx.strokeStyle = "rgba(255, 247, 214, 0.52)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  function drawStarburst(offsetX: number, offsetY: number, color: string) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(half + offsetX, half + offsetY);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = "round";

    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const outer = i % 2 === 0 ? 74 : 44;
      const inner = 12;
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();

      if (i % 2 === 0) {
        const da = a + Math.PI / 8;
        ctx.beginPath();
        ctx.arc(Math.cos(da) * 62, Math.sin(da) * 62, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center diamond star
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 24 : 8.5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawStarburst(1.2, 1.4, "rgba(255, 248, 218, 0.45)");
  drawStarburst(0, 0, "rgba(104, 70, 20, 0.38)");

  ctx.restore();
}

function LuckyTicketFxCanvas({ fxRef }: { fxRef: { current: TicketFxController | null } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flecksRef = useRef<GoldDustFleck[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    function syncSize() {
      const c = canvasRef.current;
      if (!c) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = c.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      return { c, dpr };
    }

    function ensureLoop() {
      if (rafRef.current) return;
      function tick() {
        const c = canvasRef.current;
        const ctx = c?.getContext("2d");
        if (!c || !ctx) {
          rafRef.current = 0;
          return;
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const list = flecksRef.current;
        ctx.clearRect(0, 0, c.width, c.height);

        for (let i = list.length - 1; i >= 0; i -= 1) {
          const f = list[i];
          f.x += f.vx;
          f.y += f.vy;
          f.vy += 0.085 * dpr;
          f.vx *= 0.98;
          f.rot += f.vrot;
          f.life -= f.decay;
          if (f.life <= 0) {
            list.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.globalAlpha = Math.min(1, f.life * 1.35);
          ctx.fillStyle = f.color;
          ctx.fillRect(-f.size * 0.65, -f.size * 0.4, f.size * 1.3, f.size * 0.8);
          ctx.restore();
        }

        if (list.length > 0) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = 0;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    }

    const palette = ["#f7e29c", "#d8ae52", "#fff5d0", "#b88a30", "#ecd07e"];

    fxRef.current = {
      spawnDust(normX: number, normY: number, count: number) {
        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return;
        const info = syncSize();
        if (!info) return;
        const { c, dpr } = info;
        const ox = normX * c.width;
        const oy = normY * c.height;
        for (let i = 0; i < count; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const spd = (0.7 + Math.random() * 2.4) * dpr;
          flecksRef.current.push({
            x: ox + (Math.random() - 0.5) * 10 * dpr,
            y: oy + (Math.random() - 0.5) * 10 * dpr,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 0.6 * dpr,
            size: (2 + Math.random() * 3.2) * dpr,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 0.25,
            life: 1,
            decay: 0.022 + Math.random() * 0.018,
            color: palette[i % palette.length],
          });
        }
        ensureLoop();
      },
      burstCenter() {
        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return;
        const info = syncSize();
        if (!info) return;
        const { c, dpr } = info;
        const ox = c.width * 0.5;
        const oy = c.height * 0.502;
        for (let i = 0; i < 48; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const spd = (1.4 + Math.random() * 4.4) * dpr;
          flecksRef.current.push({
            x: ox + (Math.random() - 0.5) * 28 * dpr,
            y: oy + (Math.random() - 0.5) * 28 * dpr,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 1.1 * dpr,
            size: (2.2 + Math.random() * 3.6) * dpr,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 0.24,
            life: 1,
            decay: 0.015 + Math.random() * 0.012,
            color: palette[i % palette.length],
          });
        }
        ensureLoop();
      },
      clear() {
        flecksRef.current = [];
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
        const c = canvasRef.current;
        c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
      },
    };

    return () => {
      fxRef.current = null;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [fxRef]);

  return <canvas ref={canvasRef} className={styles.ticketFxCanvas} aria-hidden="true" />;
}

function LuckyYearTicketSceneCard({ content }: { content: CardPersonalization }) {
  const [revealed, setRevealed] = useState(false);
  const [opened, setOpened] = useState(false);
  const [scratchRatio, setScratchRatio] = useState(0);
  const [sheenPos, setSheenPos] = useState({ x: 34, y: 28 });

  const stageRef = useRef<HTMLDivElement>(null);
  const foilCanvasRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<TicketFxController | null>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);

  const cellsRef = useRef<Uint8Array>(new Uint8Array(GRID_DIM * GRID_DIM));
  const scratchedCountRef = useRef(0);
  const scratchingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number; clientX: number; clientY: number } | null>(null);
  const dragDistRef = useRef(0);
  const wasDragRef = useRef(false);
  const unlockTimerRef = useRef<number>(0);
  const hasInteracted = useRef(false);

  const note = toPreviewContent(content);
  const label = LABELS["lucky-year-ticket"];

  useEffect(() => {
    const canvas = foilCanvasRef.current;
    if (canvas) {
      paintBrushedGoldFoil(canvas);
    }
    return () => {
      window.clearTimeout(unlockTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        noteRef.current?.focus({ preventScroll: true });
      } else if (!revealed) {
        openBtnRef.current?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [opened, revealed]);

  function triggerUnlock() {
    if (revealed || opened) return;
    hasInteracted.current = true;
    scratchingRef.current = false;
    lastPtRef.current = null;
    setRevealed(true);
    setScratchRatio(1);
    fxRef.current?.burstCenter();

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = window.setTimeout(() => {
      setOpened(true);
    }, reduced ? 0 : 380);
  }

  function handleClose() {
    window.clearTimeout(unlockTimerRef.current);
    hasInteracted.current = true;
    setOpened(false);
    setRevealed(false);
    setScratchRatio(0);
    cellsRef.current.fill(0);
    scratchedCountRef.current = 0;
    scratchingRef.current = false;
    lastPtRef.current = null;
    wasDragRef.current = false;
    fxRef.current?.clear();
    if (foilCanvasRef.current) {
      paintBrushedGoldFoil(foilCanvasRef.current);
    }
  }

  function markBrushCoverage(cx: number, cy: number) {
    const normX = cx / FOIL_SIZE;
    const normY = cy / FOIL_SIZE;
    const brushNormR = 26 / FOIL_SIZE;
    const rSq = brushNormR * brushNormR;
    const cells = cellsRef.current;

    for (let row = 0; row < GRID_DIM; row += 1) {
      const cellY = (row + 0.5) / GRID_DIM;
      const dy = cellY - normY;
      if (Math.abs(dy) > brushNormR) continue;
      for (let col = 0; col < GRID_DIM; col += 1) {
        const idx = row * GRID_DIM + col;
        if (!SEAL_CELL_MASK[idx] || cells[idx]) continue;
        const cellX = (col + 0.5) / GRID_DIM;
        const dx = cellX - normX;
        if (dx * dx + dy * dy <= rSq) {
          cells[idx] = 1;
          scratchedCountRef.current += 1;
        }
      }
    }
    return scratchedCountRef.current / SEAL_TOTAL_CELLS;
  }

  function scratchLine(from: { x: number; y: number }, to: { x: number; y: number }) {
    const canvas = foilCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return 0;

    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 48;
    ctx.strokeStyle = "rgba(0, 0, 0, 1)";
    ctx.shadowBlur = 6;
    ctx.shadowColor = "rgba(0, 0, 0, 1)";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.restore();

    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(dist / 12));
    let ratio = scratchedCountRef.current / SEAL_TOTAL_CELLS;
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      ratio = markBrushCoverage(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    }
    return ratio;
  }

  function updateSheen(clientX: number, clientY: number, rect: DOMRect) {
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    setSheenPos({ x, y });
  }

  function onSealPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (revealed || opened) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateSheen(event.clientX, event.clientY, rect);

    const cx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * FOIL_SIZE;
    const cy = ((event.clientY - rect.top) / Math.max(1, rect.height)) * FOIL_SIZE;

    scratchingRef.current = true;
    dragDistRef.current = 0;
    wasDragRef.current = false;
    lastPtRef.current = { x: cx, y: cy, clientX: event.clientX, clientY: event.clientY };
  }

  function onSealPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (revealed || opened) return;
    const rect = event.currentTarget.getBoundingClientRect();
    updateSheen(event.clientX, event.clientY, rect);

    if (!scratchingRef.current || !lastPtRef.current) return;

    const prev = lastPtRef.current;
    const stepClientDist = Math.hypot(event.clientX - prev.clientX, event.clientY - prev.clientY);
    dragDistRef.current += stepClientDist;

    const cx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * FOIL_SIZE;
    const cy = ((event.clientY - rect.top) / Math.max(1, rect.height)) * FOIL_SIZE;

    if (dragDistRef.current >= 4) {
      wasDragRef.current = true;
      const ratio = scratchLine(prev, { x: cx, y: cy });
      setScratchRatio(ratio);

      const stageRect = stageRef.current?.getBoundingClientRect();
      if (stageRect && stageRect.width > 0 && stageRect.height > 0) {
        fxRef.current?.spawnDust(
          (event.clientX - stageRect.left) / stageRect.width,
          (event.clientY - stageRect.top) / stageRect.height,
          4,
        );
      }

      if (ratio >= 0.34) {
        triggerUnlock();
        return;
      }
    }

    lastPtRef.current = { x: cx, y: cy, clientX: event.clientX, clientY: event.clientY };
  }

  function onSealPointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (scratchingRef.current) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
    scratchingRef.current = false;
    lastPtRef.current = null;
  }

  function onSealClick(event: MouseEvent<HTMLButtonElement>) {
    if (revealed || opened) return;
    if (wasDragRef.current && event.detail > 0) {
      wasDragRef.current = false;
      return;
    }
    wasDragRef.current = false;
    triggerUnlock();
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      handleClose();
    }
  }

  const sheenOpacity = revealed ? 0 : Math.max(0, 1 - scratchRatio * 2.2);
  const sheenStyle = {
    "--sheen-x": `${sheenPos.x.toFixed(1)}%`,
    "--sheen-y": `${sheenPos.y.toFixed(1)}%`,
    opacity: sheenOpacity,
  } as CSSProperties;

  return (
    <main
      className={`${styles.root} ${styles.ticketBackdrop} ${revealed ? styles.ticketRevealed : ""} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div
        ref={stageRef}
        className={`${styles.sceneStage} ${styles.ticketStage} ${revealed ? styles.ticketRevealed : ""} ${opened ? styles.open : ""}`}
      >
        <Image
          src={BIRTHDAY_SCENE_ARTWORK_SRCS["lucky-year-ticket"]}
          alt=""
          fill
          sizes="(max-width: 560px) 100vw, 560px"
          className={styles.stageImg}
          priority
          unoptimized
        />

        {/* Debossed letterpress typography on cotton-rag ticket */}
        <div className={styles.ticketTopCopy} aria-hidden="true">
          <span className={styles.ticketKicker}>BIRTHDAY TICKET</span>
          <span className={styles.ticketWish}>Make a Wish</span>
        </div>

        <div className={styles.ticketBottomCopy} aria-hidden="true">
          <span className={styles.ticketPrompt}>Scratch the gold seal</span>
        </div>

        {/* Exact debossed central circular recess with brushed antique gold-leaf foil */}
        <div className={styles.ticketSealSlot}>
          <div className={styles.ticketSealUnder} aria-hidden="true">
            <span className={styles.ticketSealStar}>✦</span>
            <span className={styles.ticketSealWords}>Happy Birthday!</span>
            <span className={styles.ticketSealStar}>✦</span>
          </div>
          <canvas ref={foilCanvasRef} className={styles.ticketFoilCanvas} aria-hidden="true" />
          <div className={styles.ticketFoilSheen} style={sheenStyle} aria-hidden="true" />
          <button
            ref={openBtnRef}
            type="button"
            className={styles.ticketSealBtn}
            onPointerDown={onSealPointerDown}
            onPointerMove={onSealPointerMove}
            onPointerUp={onSealPointerUp}
            onPointerCancel={onSealPointerUp}
            onClick={onSealClick}
            disabled={opened}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          />
        </div>

        <LuckyTicketFxCanvas fxRef={fxRef} />

        <span className={`${styles.coverFor} ${styles.ticketFor}`} aria-hidden="true">
          {note.recipientName}
        </span>

        {/* Matching letterpress scrollable birthday note */}
        <section className={styles.ticketInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.ticketNoteCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.ticketNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <p className={styles.ticketNoteBanner}>✦ Happy Birthday ✦</p>
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.ticketClose}`}
              onClick={handleClose}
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
        {opened ? label.status : revealed ? "Happy Birthday revealed beneath the gold seal." : ""}
      </span>
    </main>
  );
}

/* ================================================================
   11. WISH CAPSULE MACHINE — Brass dial + 3D translucent wish capsule
   ================================================================ */

type CapsuleConfetti = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  a: number;
};

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) {
  const r = Math.min(radius, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRealisticCapsule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  R: number,
  rot: number,
  openAmt: number,
  groundY: number,
) {
  const heightAbove = Math.max(0, groundY - y);
  const shScale = Math.max(0.4, 1 - heightAbove / (R * 3.9));
  const shAlpha = Math.max(0.08, 0.36 * shScale * (1 - openAmt * 0.85));

  ctx.save();
  ctx.fillStyle = `rgba(45, 34, 26, ${shAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + R * 0.85, R * 0.95 * shScale, R * 0.24 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const sep = openAmt * R * 1.06;
  const topRot = rot - openAmt * 0.62;
  const botRot = rot + openAmt * 0.45;
  const shellAlpha = Math.max(0, 1 - Math.max(0, openAmt - 0.55) * 2.2);

  // Glossy blush-rose lower cup with 3D stepped snap-rim & concave cavity
  if (shellAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = shellAlpha;
    ctx.translate(x + sep * 0.45, y + sep * 0.52);
    ctx.rotate(botRot);

    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI, false);
    ctx.closePath();
    const botGrad = ctx.createRadialGradient(-R * 0.32, R * 0.2, R * 0.1, 0, R * 0.25, R * 1.15);
    botGrad.addColorStop(0, "#F7D2D8");
    botGrad.addColorStop(0.45, "#DF96A2");
    botGrad.addColorStop(0.82, "#B96B78");
    botGrad.addColorStop(1, "#8D4D58");
    ctx.fillStyle = botGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(105, 58, 66, 0.55)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, R * 0.88, Math.PI * 0.18, Math.PI * 0.78);
    ctx.strokeStyle = "rgba(255, 240, 224, 0.34)";
    ctx.lineWidth = Math.max(1.8, R * 0.072);
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, R, R * 0.26, 0, 0, Math.PI * 2);
    const rimGrad = ctx.createLinearGradient(-R, 0, R, 0);
    rimGrad.addColorStop(0, "#A8626E");
    rimGrad.addColorStop(0.5, "#F5DBE0");
    rimGrad.addColorStop(1, "#9E5864");
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(98, 52, 60, 0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0.5, R * 0.84, R * 0.18, 0, 0, Math.PI * 2);
    const cavGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, R * 0.85);
    cavGrad.addColorStop(0, "#78404B");
    cavGrad.addColorStop(1, "#B36F7B");
    ctx.fillStyle = cavGrad;
    ctx.fill();
    ctx.restore();
  }

  // Tiny rolled parchment wish scroll tied with a terracotta silk ribbon inside
  const scrollScale = 1 + openAmt * 0.65;
  const scrollY = y - R * 0.08 - openAmt * (R * 0.5);
  const scrollAlpha = Math.max(0, 1 - Math.max(0, openAmt - 0.68) * 3.1);
  if (scrollAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = scrollAlpha;
    ctx.translate(x, scrollY);
    ctx.rotate(-0.22 + openAmt * 0.18);
    ctx.scale(scrollScale, scrollScale);

    const sw = R * 1.05;
    const sh = R * 0.44;
    const pGrad = ctx.createLinearGradient(0, -sh / 2, 0, sh / 2);
    pGrad.addColorStop(0, "#FFFDF8");
    pGrad.addColorStop(0.55, "#F2E5CF");
    pGrad.addColorStop(1, "#D7C1A1");
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = "#9E8568";
    ctx.lineWidth = 0.9;
    traceRoundedRect(ctx, -sw / 2, -sh / 2, sw, sh, Math.max(2.5, R * 0.11));
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#C9B190";
    ctx.beginPath();
    ctx.ellipse(sw / 2 - R * 0.055, 0, R * 0.078, sh * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    const bandW = R * 0.178;
    ctx.fillStyle = "#A84E36";
    ctx.fillRect(-bandW / 2, -sh / 2 - 0.5, bandW, sh + 1);
    ctx.beginPath();
    ctx.ellipse(-R * 0.11, -sh / 2 - R * 0.055, R * 0.11, R * 0.06, -0.4, 0, Math.PI * 2);
    ctx.ellipse(R * 0.11, -sh / 2 - R * 0.055, R * 0.11, R * 0.06, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Clear glossy acrylic upper dome with curved specular highlight arc
  if (shellAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = shellAlpha;
    ctx.translate(x - sep * 0.52, y - sep * 0.88);
    ctx.rotate(topRot);

    ctx.beginPath();
    ctx.arc(0, 0, R, Math.PI, 0, false);
    ctx.ellipse(0, 0, R, R * 0.24, 0, 0, Math.PI, false);
    ctx.closePath();
    const glassGrad = ctx.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.08, 0, -R * 0.1, R * 1.05);
    glassGrad.addColorStop(0, "rgba(255, 253, 246, 0.72)");
    glassGrad.addColorStop(0.38, "rgba(250, 242, 224, 0.26)");
    glassGrad.addColorStop(0.76, "rgba(222, 198, 162, 0.28)");
    glassGrad.addColorStop(1, "rgba(165, 134, 96, 0.52)");
    ctx.fillStyle = glassGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 251, 240, 0.82)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, R + 0.5, Math.PI, 0, false);
    ctx.strokeStyle = "rgba(92, 72, 56, 0.42)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-R * 0.08, -R * 0.05, R * 0.74, Math.PI * 1.14, Math.PI * 1.46);
    ctx.strokeStyle = "rgba(255, 255, 252, 0.88)";
    ctx.lineWidth = Math.max(2.4, R * 0.116);
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.ellipse(-R * 0.42, -R * 0.48, R * 0.14, R * 0.08, -0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0, R, R * 0.24, 0, 0, Math.PI);
    ctx.strokeStyle = "rgba(255, 249, 236, 0.75)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}

function BirthdayCapsuleSceneCard({ content }: { content: CardPersonalization }) {
  const [turning, setTurning] = useState(false);
  const [rattling, setRattling] = useState(false);
  const [opened, setOpened] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number>(0);
  const rattleTimerRef = useRef<number>(0);
  const hasInteracted = useRef(false);
  const activeRef = useRef(false);

  const note = toPreviewContent(content);
  const label = LABELS["birthday-capsule"];

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.clearTimeout(rattleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        noteRef.current?.focus({ preventScroll: true });
      } else if (!turning) {
        openBtnRef.current?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [opened, turning]);

  function handleTurn() {
    if (activeRef.current || opened) return;
    hasInteracted.current = true;
    activeRef.current = true;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setTurning(true);
      setOpened(true);
      return;
    }

    setTurning(true);
    setRattling(true);
    window.clearTimeout(rattleTimerRef.current);
    rattleTimerRef.current = window.setTimeout(() => setRattling(false), 560);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      setOpened(true);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = ["#E8B963", "#E39BA7", "#A5C7B7", "#9EC1DA", "#FFF6E3"];
    const chuteX = w * 0.575;
    const chuteY = h * 0.74;
    const landX = w * 0.52;
    const landY = h * 0.84;
    const minR = Math.max(11, w * 0.036);
    const maxR = Math.max(28, w * 0.1);
    const bounceAmp = h * 0.088;

    let elapsed = 0;
    let lastNow = performance.now();
    let popped = false;
    let confetti: CapsuleConfetti[] = [];

    cancelAnimationFrame(rafRef.current);

    function loop(now: number) {
      const c = canvasRef.current;
      const context = c?.getContext("2d");
      if (!c || !context || !activeRef.current) {
        rafRef.current = 0;
        return;
      }

      const dtSec = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const step = dtSec * 60;
      elapsed += dtSec;

      context.clearRect(0, 0, w, h);

      if (elapsed > 0.34) {
        const dt = elapsed - 0.34;
        let cx = chuteX;
        let cy = chuteY;
        let R = minR;
        let rot = 0;
        let openAmt = 0;

        if (dt < 0.62) {
          const p = dt / 0.62;
          const bounce = Math.abs(Math.sin(p * Math.PI * 1.65)) * (1 - p) * bounceAmp;
          cx = chuteX + (landX - chuteX) * p;
          cy = chuteY + (landY - chuteY) * Math.pow(p, 0.75) - bounce;
          R = minR + p * (maxR - minR);
          rot = -0.6 + p * 2.2;
        } else if (dt < 0.92) {
          const p = (dt - 0.62) / 0.3;
          cx = landX;
          cy = landY - Math.sin(p * Math.PI) * (h * 0.011);
          R = maxR + Math.sin(p * Math.PI) * (maxR * 0.056);
          rot = Math.sin(p * Math.PI * 4) * 0.14;
        } else {
          const p = Math.min(1, (dt - 0.92) / 0.52);
          cx = landX;
          cy = landY - h * 0.017;
          R = maxR;
          rot = 0;
          openAmt = 1 - Math.pow(1 - p, 3);

          if (!popped) {
            popped = true;
            setOpened(true);
            const spdScale = w / 360;
            for (let i = 0; i < 42; i += 1) {
              const ang = Math.random() * Math.PI * 2;
              const spd = (2.0 + Math.random() * 4.5) * spdScale;
              confetti.push({
                x: cx,
                y: cy - maxR * 0.28,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 2.6 * spdScale,
                rot: Math.random() * 6,
                vr: (Math.random() - 0.5) * 0.22,
                w: (4 + Math.random() * 4) * spdScale,
                h: (2.2 + Math.random() * 2.4) * spdScale,
                color: palette[i % palette.length],
                a: 1,
              });
            }
          }
        }

        drawRealisticCapsule(context, cx, cy, R, rot, openAmt, landY);
      }

      const grav = 0.105 * (h / 480) * step;
      const drag = Math.pow(0.985, step);
      confetti = confetti.filter((b) => {
        b.vy += grav;
        b.vx *= drag;
        b.x += b.vx * step;
        b.y += b.vy * step;
        b.rot += b.vr * step;
        b.a -= 0.013 * step;
        if (b.a <= 0) return false;
        context.save();
        context.translate(b.x, b.y);
        context.rotate(b.rot);
        context.globalAlpha = b.a;
        context.fillStyle = b.color;
        context.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        context.restore();
        return true;
      });

      if (elapsed < 3.2) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        context.clearRect(0, 0, w, h);
        rafRef.current = 0;
      }
    }

    rafRef.current = requestAnimationFrame(loop);
  }

  function handleClose() {
    hasInteracted.current = true;
    activeRef.current = false;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    window.clearTimeout(rattleTimerRef.current);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    setTurning(false);
    setRattling(false);
    setOpened(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      handleClose();
    }
  }

  return (
    <main
      className={`${styles.root} ${styles.capsuleBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div
        className={`${styles.sceneStage} ${styles.capsuleStage} ${turning ? styles.capsuleTurning : ""} ${rattling ? styles.capsuleRattling : ""} ${opened ? styles.open : ""}`}
      >
        <div className={styles.capsuleArtWrap} aria-hidden="true">
          <Image
            src={BIRTHDAY_SCENE_ARTWORK_SRCS["birthday-capsule"]}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
        </div>

        <span className={styles.capsuleDial} aria-hidden="true">
          ↻
        </span>

        <canvas ref={canvasRef} className={styles.capsuleCanvas} aria-hidden="true" />

        <button
          ref={openBtnRef}
          type="button"
          className={styles.openBtn}
          onClick={handleTurn}
          disabled={opened}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        />

        <span
          className={`${styles.hintPill} ${turning || opened ? styles.hintPillHidden : ""}`}
          aria-hidden="true"
        >
          Turn the brass dial
        </span>

        <section className={styles.capsuleInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.capsuleLetterCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.capsuleNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.capsuleClose}`}
              onClick={handleClose}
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
        {opened ? label.status : turning ? "Turning the brass dial." : ""}
      </span>
    </main>
  );
}

/* ================================================================
   12. CHERRY ON TOP — 1-tap ruby cherry drop + sprinkles + sparkler
   ================================================================ */

type CherrySprinkle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  a: number;
};

type CherrySpark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
};

function CherryOnTopSceneCard({ content }: { content: CardPersonalization }) {
  const [landed, setLanded] = useState(false);
  const [squished, setSquished] = useState(false);
  const [opened, setOpened] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number>(0);
  const squishTimerRef = useRef<number>(0);
  const revealTimerRef = useRef<number>(0);
  const hasInteracted = useRef(false);
  const openedRef = useRef(false);

  const note = toPreviewContent(content);
  const label = LABELS["cherry-on-top"];

  useEffect(() => {
    openedRef.current = opened;
  }, [opened]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.clearTimeout(squishTimerRef.current);
      window.clearTimeout(revealTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        noteRef.current?.focus({ preventScroll: true });
      } else if (!landed) {
        openBtnRef.current?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [opened, landed]);

  function startSparklerAndSprinkles() {
    // Only stop any prior rAF loop; never cancel the scheduled letter reveal timer.
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scale = w / 360;
    const palette = ["#D94E5A", "#F3B755", "#82B99E", "#E88DA1", "#FFF3D1"];
    const sprinkles: CherrySprinkle[] = Array.from({ length: 38 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.6 + Math.random() * 4.2) * scale;
      return {
        x: w * 0.5,
        y: h * 0.3,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.2 * scale,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.2,
        w: (3.5 + Math.random() * 4) * scale,
        h: (2 + Math.random() * 2) * scale,
        color: palette[i % palette.length],
        a: 1,
      };
    });

    let sparks: CherrySpark[] = [];
    let elapsedFrames = 0;
    let sparkAccum = 0;
    let sparklerY = h * 0.285;
    let lastNow = performance.now();

    function loop(now: number) {
      const c = canvasRef.current;
      const context = c?.getContext("2d");
      if (!c || !context) {
        rafRef.current = 0;
        return;
      }

      const dtSec = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const step = dtSec * 60;
      elapsedFrames += step;
      sparkAccum += step;

      context.clearRect(0, 0, w, h);

      // Smoothly track the wafer biscuit position as the sundae shifts up on reveal
      const targetSparklerY = openedRef.current ? h * 0.215 : h * 0.285;
      sparklerY += (targetSparklerY - sparklerY) * Math.min(1, 0.08 * step);
      const sx = w * 0.725;
      const sy = sparklerY;

      const glowR = (11 + Math.sin(now * 0.025) * 2) * scale;
      context.fillStyle = "rgba(255, 224, 148, 0.36)";
      context.beginPath();
      context.arc(sx, sy, glowR, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = "rgba(255, 252, 232, 0.92)";
      context.beginPath();
      context.arc(sx, sy, 3.5 * scale, 0, Math.PI * 2);
      context.fill();

      if (sparkAccum >= 2) {
        sparkAccum = 0;
        for (let i = 0; i < 2; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const spd = (0.8 + Math.random() * 2.2) * scale;
          sparks.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 0.35 * scale,
            life: 1,
          });
        }
      }

      sparks = sparks.filter((s) => {
        s.x += s.vx * step;
        s.y += (s.vy + 0.04 * scale) * step;
        s.life -= 0.06 * step;
        if (s.life <= 0) return false;
        context.strokeStyle = `rgba(255, 232, 165, ${s.life.toFixed(3)})`;
        context.lineWidth = 1.3 * scale;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(s.x, s.y);
        context.lineTo(s.x - s.vx * 2.2, s.y - s.vy * 2.2);
        context.stroke();
        return true;
      });

      const grav = 0.11 * scale * step;
      const drag = Math.pow(0.985, step);
      for (const b of sprinkles) {
        if (b.a <= 0) continue;
        b.vy += grav;
        b.vx *= drag;
        b.x += b.vx * step;
        b.y += b.vy * step;
        b.rot += b.vr * step;
        if (elapsedFrames > 60) {
          b.a = Math.max(0, b.a - 0.02 * step);
        }
        context.save();
        context.translate(b.x, b.y);
        context.rotate(b.rot);
        context.globalAlpha = b.a;
        context.fillStyle = b.color;
        context.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        context.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
  }

  function handleDropCherry() {
    if (landed) return;
    hasInteracted.current = true;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    setLanded(true);

    if (reduced) {
      setSquished(true);
      setOpened(true);
      return;
    }

    window.clearTimeout(squishTimerRef.current);
    window.clearTimeout(revealTimerRef.current);

    squishTimerRef.current = window.setTimeout(() => {
      setSquished(true);
      startSparklerAndSprinkles();
    }, 340);

    revealTimerRef.current = window.setTimeout(() => {
      setOpened(true);
    }, 900);
  }

  function handleClose() {
    hasInteracted.current = true;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    window.clearTimeout(squishTimerRef.current);
    window.clearTimeout(revealTimerRef.current);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    setLanded(false);
    setSquished(false);
    setOpened(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      handleClose();
    }
  }

  return (
    <main
      className={`${styles.root} ${styles.cherryBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div
        className={`${styles.sceneStage} ${styles.cherryStage} ${landed ? styles.cherryLanded : ""} ${squished ? styles.cherrySquished : ""} ${opened ? styles.open : ""}`}
      >
        <div className={styles.cherryArtWrap} aria-hidden="true">
          <Image
            src={BIRTHDAY_SCENE_ARTWORK_SRCS["cherry-on-top"]}
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, 560px"
            className={styles.stageImg}
            priority
            unoptimized
          />
        </div>

        <div className={styles.cherrySpriteWrap} aria-hidden="true">
          <Image
            src={BIRTHDAY_SCENE_SPRITE_SRCS.cherryOnTopCherry}
            alt=""
            width={256}
            height={256}
            className={styles.cherrySpriteImg}
            priority
            unoptimized
          />
        </div>

        <canvas ref={canvasRef} className={styles.cherryCanvas} aria-hidden="true" />

        <button
          ref={openBtnRef}
          type="button"
          className={styles.openBtn}
          onClick={handleDropCherry}
          disabled={opened}
          aria-expanded={opened}
          aria-label={opened ? label.close : label.open}
        />

        <span
          className={`${styles.hintPill} ${landed || opened ? styles.hintPillHidden : ""}`}
          aria-hidden="true"
        >
          Tap to drop the cherry on top
        </span>

        <section className={styles.cherryInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.cherryLetterCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.cherryNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.cherryClose}`}
              onClick={handleClose}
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
        {opened ? label.status : landed ? "Ruby cherry dropped onto the sundae." : ""}
      </span>
    </main>
  );
}

/* ================================================================
   13. MIDNIGHT FIREWORKS — 3 sky taps + 60fps willow bursts + harbor glow
   ================================================================ */

type FireworkPalette = {
  core: string;
  mid: string;
  tail: string;
  inner: string;
  water: string;
};

type FireworkRocket = {
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  palette: FireworkPalette;
  isAmbient: boolean;
};

type FireworkParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  color: string;
  r: number;
  tailMul: number;
  drag: number;
  grav: number;
  sparkle: boolean;
};

type FireworkFlash = {
  x: number;
  y: number;
  life: number;
  palette: FireworkPalette;
  maxR: number;
};

const FIREWORK_PALETTES: readonly FireworkPalette[] = [
  { core: "#FFFDF0", mid: "#FFD479", tail: "#F09348", inner: "#FFEBA8", water: "rgba(255, 212, 121, " },
  { core: "#FFF6F8", mid: "#FF9AB5", tail: "#F8B978", inner: "#FFD4E0", water: "rgba(255, 154, 181, " },
  { core: "#F2FFFD", mid: "#86EAD9", tail: "#FCE09B", inner: "#C7FFF4", water: "rgba(134, 234, 217, " },
  { core: "#FFFDF2", mid: "#D5B4FF", tail: "#F6B28D", inner: "#EFE0FF", water: "rgba(213, 180, 255, " },
];

const KEYBOARD_SKY_TARGETS: ReadonlyArray<readonly [number, number]> = [
  [0.32, 0.27],
  [0.68, 0.23],
  [0.5, 0.19],
];

const AMBIENT_SKY_ZONES: readonly number[] = [0.26, 0.72, 0.48, 0.34, 0.66];

function BirthdayFireworksSceneCard({ content }: { content: CardPersonalization }) {
  const [tapCount, setTapCount] = useState(0);
  const [opened, setOpened] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);

  const rafRef = useRef<number>(0);
  const lastNowRef = useRef<number>(0);
  const revealTimerRef = useRef<number>(0);
  const ambientDelayRef = useRef<number>(0);
  const ambientIntervalRef = useRef<number>(0);
  const ambientIdxRef = useRef<number>(0);
  const paletteIdxRef = useRef<number>(0);
  const openedRef = useRef(false);
  const hasInteracted = useRef(false);

  const rocketsRef = useRef<FireworkRocket[]>([]);
  const particlesRef = useRef<FireworkParticle[]>([]);
  const flashesRef = useRef<FireworkFlash[]>([]);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  const note = toPreviewContent(content);
  const label = LABELS["birthday-fireworks"];

  useEffect(() => {
    openedRef.current = opened;
  }, [opened]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.clearTimeout(revealTimerRef.current);
      window.clearTimeout(ambientDelayRef.current);
      window.clearInterval(ambientIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (opened) {
        noteRef.current?.focus({ preventScroll: true });
      } else if (tapCount === 0) {
        openBtnRef.current?.focus({ preventScroll: true });
      }
    }, reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [opened, tapCount]);

  function syncCanvas(): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    // Zero-lag 60fps canvas engine runs at dpr = 1
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    sizeRef.current = { w, h };
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return { ctx, w, h };
  }

  function spawnGrandBurst(x: number, y: number, palette: FireworkPalette, isAmbient: boolean) {
    const { w } = sizeRef.current;
    const sizeScale = Math.max(0.75, w / 360);
    const scale = (isAmbient ? 0.95 : 1.24) * sizeScale;

    flashesRef.current.push({ x, y, life: 1, palette, maxR: 135 * scale });

    const outerN = isAmbient ? 38 : 48;
    for (let i = 0; i < outerN; i += 1) {
      const ang = (Math.PI * 2 * i) / outerN + (Math.random() - 0.5) * 0.08;
      const spd = (3.6 + Math.random() * 2.4) * scale;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: 0.0105 + Math.random() * 0.004,
        color: i % 4 === 0 ? palette.core : palette.mid,
        r: 2.3 * sizeScale,
        tailMul: 6.2,
        drag: 0.958,
        grav: 0.048 * sizeScale,
        sparkle: i % 3 === 0,
      });
    }

    const innerN = isAmbient ? 16 : 22;
    for (let i = 0; i < innerN; i += 1) {
      const ang = (Math.PI * 2 * i) / innerN + (Math.random() - 0.5) * 0.12;
      const spd = (1.6 + Math.random() * 1.4) * scale;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: 0.014 + Math.random() * 0.004,
        color: palette.inner,
        r: 1.9 * sizeScale,
        tailMul: 4.0,
        drag: 0.952,
        grav: 0.034 * sizeScale,
        sparkle: true,
      });
    }
  }

  function startLoop() {
    if (rafRef.current) return;
    lastNowRef.current = performance.now();

    function tick(now: number) {
      const info = syncCanvas();
      if (!info) {
        rafRef.current = 0;
        return;
      }
      const { ctx, w, h } = info;
      const step = Math.min(2, Math.max(0.4, (now - lastNowRef.current) / 16.667));
      lastNowRef.current = now;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      flashesRef.current = flashesRef.current.filter((fl) => {
        fl.life -= 0.024 * step;
        if (fl.life <= 0) return false;
        const g = ctx.createRadialGradient(fl.x, fl.y, 4, fl.x, fl.y, fl.maxR);
        g.addColorStop(0, `${fl.palette.water}${(fl.life * 0.42).toFixed(3)})`);
        g.addColorStop(0.5, `${fl.palette.water}${(fl.life * 0.16).toFixed(3)})`);
        g.addColorStop(1, `${fl.palette.water}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, fl.maxR, 0, Math.PI * 2);
        ctx.fill();

        const wy = h * 0.72;
        ctx.globalAlpha = fl.life * 0.48;
        ctx.fillStyle = fl.palette.mid;
        for (let k = 0; k < 5; k += 1) {
          const rw = (50 - k * 7) * fl.life * Math.max(0.75, w / 360);
          ctx.fillRect(fl.x - rw / 2 + Math.sin(k * 2 + fl.life * 14) * 4, wy + k * 4.5, rw, 2);
        }
        ctx.globalAlpha = 1;
        return true;
      });

      rocketsRef.current = rocketsRef.current.filter((r) => {
        const prevEase = 1 - Math.pow(1 - Math.min(1, r.t), 2.4);
        const px = r.x + (r.tx - r.x) * prevEase;
        const py = r.y + (r.ty - r.y) * prevEase;
        r.t += 0.052 * step;
        const ease = 1 - Math.pow(1 - Math.min(1, r.t), 2.4);
        const cx = r.x + (r.tx - r.x) * ease;
        const cy = r.y + (r.ty - r.y) * ease;

        ctx.strokeStyle = "rgba(255, 236, 188, 0.85)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - (cx - px) * 3.8, cy - (cy - py) * 3.8);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        ctx.fillStyle = "#FFFDF2";
        ctx.beginPath();
        ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
        ctx.fill();

        if (r.t >= 1) {
          spawnGrandBurst(r.tx, r.ty, r.palette, r.isAmbient);
          return false;
        }
        return true;
      });

      particlesRef.current = particlesRef.current.filter((p) => {
        const drag = Math.pow(p.drag, step);
        p.vx *= drag;
        p.vy = p.vy * drag + p.grav * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.life -= p.decay * step;
        if (p.life <= 0) return false;

        const twinkle = p.sparkle && p.life < 0.52 ? (Math.sin(p.life * 70) > 0 ? 1 : 0.25) : 1;
        const alpha = Math.max(0, p.life * twinkle);
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha * 0.72;
        ctx.lineWidth = p.r * (0.55 + p.life * 0.55);
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * p.tailMul, p.y - p.vy * p.tailMul);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.life > 0.65 ? "#FFFDF5" : p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.65 + p.life * 0.45), 0, Math.PI * 2);
        ctx.fill();
        return true;
      });

      ctx.restore();

      if (
        rocketsRef.current.length > 0 ||
        particlesRef.current.length > 0 ||
        flashesRef.current.length > 0
      ) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    }

    rafRef.current = requestAnimationFrame(tick);
  }

  function launchFirework(tx: number, ty: number, palette: FireworkPalette, isAmbient: boolean) {
    const info = syncCanvas();
    if (!info) return;
    const { w, h } = info;
    // Push the rocket into the queue BEFORE starting the rAF loop so the 1st tap fires instantaneously.
    rocketsRef.current.push({
      x: w * (0.24 + Math.random() * 0.52),
      y: h * 0.72,
      tx,
      ty,
      t: 0,
      palette,
      isAmbient,
    });
    startLoop();
  }

  function startAmbientFireworks() {
    window.clearTimeout(ambientDelayRef.current);
    window.clearInterval(ambientIntervalRef.current);

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const fireOne = () => {
      if (!openedRef.current) return;
      if (particlesRef.current.length > 130) return;
      const info = syncCanvas();
      if (!info) return;
      const { w, h } = info;
      const idx = ambientIdxRef.current;
      const tx = w * (AMBIENT_SKY_ZONES[idx % AMBIENT_SKY_ZONES.length] + (Math.random() - 0.5) * 0.08);
      const ty = h * (0.16 + Math.random() * 0.21);
      launchFirework(tx, ty, FIREWORK_PALETTES[idx % FIREWORK_PALETTES.length], true);
      ambientIdxRef.current = idx + 1;
    };

    ambientDelayRef.current = window.setTimeout(fireOne, 400);
    ambientIntervalRef.current = window.setInterval(fireOne, 2200);
  }

  function fireAtEvent(event: MouseEvent<HTMLElement>, countBefore: number) {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const info = syncCanvas();
    const canvas = canvasRef.current;
    if (!info || !canvas) return;

    const { w, h } = info;
    const rect = canvas.getBoundingClientRect();
    let tx: number;
    let ty: number;

    if (event.detail === 0 || (event.clientX === 0 && event.clientY === 0)) {
      const preset = KEYBOARD_SKY_TARGETS[countBefore % KEYBOARD_SKY_TARGETS.length];
      tx = w * preset[0];
      ty = h * preset[1];
    } else {
      tx = Math.min(Math.max(event.clientX - rect.left, w * 0.18), w * 0.82);
      ty = Math.min(
        Math.max(event.clientY - rect.top, h * 0.14),
        h * (openedRef.current ? 0.4 : 0.46),
      );
    }

    const palette = FIREWORK_PALETTES[paletteIdxRef.current % FIREWORK_PALETTES.length];
    paletteIdxRef.current += 1;
    launchFirework(tx, ty, palette, false);
  }

  function handleSkyTrigger(event: MouseEvent<HTMLButtonElement>) {
    if (opened) return;
    hasInteracted.current = true;
    fireAtEvent(event, tapCount);

    const nextCount = Math.min(3, tapCount + 1);
    setTapCount(nextCount);

    if (nextCount >= 3 && tapCount < 3) {
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      window.clearTimeout(revealTimerRef.current);
      if (reduced) {
        openedRef.current = true;
        setOpened(true);
      } else {
        revealTimerRef.current = window.setTimeout(() => {
          openedRef.current = true;
          setOpened(true);
          startAmbientFireworks();
        }, 1050);
      }
    }
  }

  function handleOpenSkyBonusClick(event: MouseEvent<HTMLDivElement>) {
    if (!opened) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest(`.${styles.fwInterior}`)) return;
    fireAtEvent(event, paletteIdxRef.current);
  }

  function handleClose() {
    hasInteracted.current = true;
    openedRef.current = false;

    window.clearTimeout(revealTimerRef.current);
    window.clearTimeout(ambientDelayRef.current);
    window.clearInterval(ambientIntervalRef.current);
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    rocketsRef.current = [];
    particlesRef.current = [];
    flashesRef.current = [];
    ambientIdxRef.current = 0;
    paletteIdxRef.current = 0;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    setTapCount(0);
    setOpened(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      handleClose();
    }
  }

  const remaining = Math.max(0, 3 - tapCount);
  const hintText =
    tapCount === 0
      ? "Tap the night sky (3 fireworks)"
      : remaining > 0
        ? remaining === 1
          ? "Tap 1 more spot in the sky"
          : `Tap ${remaining} more spots in the sky`
        : "Make a wish...";

  const statusText = opened
    ? label.status
    : tapCount === 1
      ? "First firework launched into the twilight harbor sky. Two more taps to reveal the birthday message."
      : tapCount === 2
        ? "Second firework launched. One more tap to reveal the birthday message."
        : tapCount >= 3
          ? "Third firework launched. Unveiling the birthday message."
          : "";

  return (
    <main
      className={`${styles.root} ${styles.fwBackdrop} ${opened ? styles.open : ""}`}
      aria-label={label.card}
      onKeyDown={onKeyDown}
    >
      <div
        className={`${styles.sceneStage} ${styles.fwStage} ${opened ? styles.open : ""}`}
        onClick={handleOpenSkyBonusClick}
      >
        <Image
          src={BIRTHDAY_SCENE_ARTWORK_SRCS["birthday-fireworks"]}
          alt=""
          fill
          sizes="(max-width: 560px) 100vw, 560px"
          className={styles.stageImg}
          priority
          unoptimized
        />

        <div className={styles.fwCandleHalo} aria-hidden="true" />

        <div className={styles.fwCounter} aria-hidden="true">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`${styles.fwDot} ${tapCount >= step ? styles.fwDotLit : ""}`}
            />
          ))}
        </div>

        <canvas ref={canvasRef} className={styles.fwCanvas} aria-hidden="true" />

        <button
          ref={openBtnRef}
          type="button"
          className={`${styles.openBtn} ${styles.fwOpenBtn}`}
          onClick={handleSkyTrigger}
          disabled={opened}
          aria-expanded={opened}
          aria-label={
            opened
              ? label.close
              : `${label.open} (${tapCount} of 3 fireworks)`
          }
        />

        <span
          className={`${styles.hintPill} ${opened ? styles.hintPillHidden : ""}`}
          aria-hidden="true"
        >
          {hintText}
        </span>

        <section className={styles.fwInterior} aria-hidden={!opened} inert={!opened}>
          <div className={styles.fwLetterCard}>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.fwNoteInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1 className={styles.noteHeading}>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.fwClose}`}
              onClick={handleClose}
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
        {statusText}
      </span>
    </main>
  );
}
