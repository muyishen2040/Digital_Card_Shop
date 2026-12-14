"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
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
  | "starlight-globe";

export const BIRTHDAY_SCENE_ARTWORK_SRCS: Readonly<Record<BirthdaySceneSlug, string>> = {
  "patisserie-box": "/cards/birthday/patisserie-box.webp",
  "birthday-sparkler": "/cards/birthday/birthday-sparkler.webp",
  "instant-keepsake": "/cards/birthday/instant-keepsake.webp",
  "festive-cracker": "/cards/birthday/festive-cracker.webp",
  "music-box": "/cards/birthday/music-box.webp",
  "wish-balloons": "/cards/birthday/wish-balloons.webp",
  "starlight-globe": "/cards/birthday/starlight-globe.webp",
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

/** Seven tactile Atelier Gouache birthday scene cards with bespoke physical reveals. */
export function BirthdaySceneCards({
  design,
  content,
}: {
  design: BirthdaySceneSlug;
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
              <h1 className={styles.noteHeading}>Happy Birthday, {note.recipientName},</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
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
            For {note.recipientName}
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
                <h1 className={styles.noteHeading}>Happy Birthday, {note.recipientName},</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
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
            For {note.recipientName}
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
                  <h1 className={styles.noteHeading}>Happy Birthday, {note.recipientName},</h1>
                  <p className={styles.bodyCopy}>{note.message}</p>
                </article>
              </div>
              <p className={styles.polaroidChin} style={cardTextStyle(note.textSize)}>
                — {note.senderName}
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
            For {note.recipientName}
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
                <h1 className={styles.noteHeading}>Happy Birthday, {note.recipientName},</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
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
                <h1 className={styles.noteHeading}>Happy Birthday, {note.recipientName},</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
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
            For {note.recipientName}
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
                <h1 className={styles.noteHeading}>Happy Birthday, {note.recipientName},</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>— {note.senderName}</p>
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
          For {note.recipientName}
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
              <h1 className={styles.noteHeading}>Happy Birthday, {note.recipientName},</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>— {note.senderName}</p>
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
