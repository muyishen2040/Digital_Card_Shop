"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import type { BirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import { resolveCardAssetUrl } from "@/shopify-widget/asset-url";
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
  anotherOrbitRocket: "/cards/birthday/another-orbit-rocket.webp",
  birthdayBloomOpen: "/cards/birthday/birthday-bloom-open.webp",
  velvetEncoreStage: "/cards/birthday/velvet-encore-stage.webp",
  velvetEncoreArch: "/cards/birthday/velvet-encore-arch.webp",
  velvetEncoreCurtainLeft: "/cards/birthday/velvet-encore-curtain-left.webp",
  velvetEncoreCurtainRight: "/cards/birthday/velvet-encore-curtain-right.webp",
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
        <span className={styles.vinylLabelBot}>{recipientName}</span>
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

  useEffect(() => {
    if (design !== "velvet-encore" && design !== "birthday-bloom" && design !== "another-orbit") {
      return;
    }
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

    const openStartedAt = performance.now();

    const stars = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 37 + 13) % 100) / 100,
      y: ((i * 53 + 7) % 100) / 100,
      r: 0.8 + (i % 4) * 0.4,
      ph: i * 1.1,
    }));
    const trail = Array.from({ length: 48 }, (_, i) => ({
      t: i / 48,
      offX: (((i * 29) % 100) / 100 - 0.5) * 0.034,
      offY: (((i * 43) % 100) / 100 - 0.5) * 0.034,
      r: 1.2 + (i % 4) * 0.45,
      ph: i * 0.65,
    }));
    const petals = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 41 + 11) % 100) / 100,
      y: ((i * 61 + 5) % 100) / 100,
      w: 5 + (i % 5),
      h: 3 + (i % 4) * 0.8,
      vy: 0.00045 + (i % 5) * 0.00011,
      vx: (((i * 19) % 10) / 10 - 0.5) * 0.0004,
      rot: i * 0.7,
      vr: ((i % 2 === 0 ? 1 : -1) * (0.012 + (i % 4) * 0.004)),
      color: ["#f4a79b", "#f8d28c", "#fce4d8", "#e68c84"][i % 4],
      ph: i * 0.8,
    }));
    const stageMotes = Array.from({ length: 34 }, (_, i) => ({
      x: 0.18 + (((i * 31 + 7) % 100) / 100) * 0.64,
      y: 0.25 + (((i * 47 + 17) % 100) / 100) * 0.6,
      r: 1 + (i % 4) * 0.45,
      vy: -0.00012 - (i % 4) * 0.00004,
      vx: (((i * 23) % 10) / 10 - 0.5) * 0.00014,
      ph: i * 0.9,
    }));

    let rafId = 0;
    function draw(now: number) {
      if (!canvas || !ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      if (design === "another-orbit") {
        for (const s of stars) {
          const a = reduced ? 0.58 : 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.0024 + s.ph));
          ctx.beginPath();
          ctx.arc(s.x * W, s.y * H, s.r * dpr, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(252, 235, 186, ${a.toFixed(3)})`;
          ctx.fill();
        }
        if (opened) {
          const elapsed = reduced ? 1 : Math.min(1, (now - openStartedAt) / 1150);
          ctx.save();
          ctx.strokeStyle = "rgba(248, 212, 134, 0.34)";
          ctx.lineWidth = 1.6 * dpr;
          ctx.setLineDash([4 * dpr, 6 * dpr]);
          ctx.beginPath();
          for (let i = 0; i <= 36; i++) {
            const t = (i / 36) * elapsed;
            const mt = 1 - t;
            const px = (mt * mt * 0.5 + 2 * mt * t * 0.56 + t * t * 0.74) * W;
            const py = (mt * mt * 0.72 + 2 * mt * t * 0.38 + t * t * 0.28) * H;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          for (const p of trail) {
            if (p.t > elapsed) continue;
            const mt = 1 - p.t;
            const px = (mt * mt * 0.5 + 2 * mt * p.t * 0.56 + p.t * p.t * 0.74 + p.offX) * W;
            const py = (mt * mt * 0.72 + 2 * mt * p.t * 0.38 + p.t * p.t * 0.28 + p.offY) * H;
            const pulse = reduced ? 0.7 : 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(now * 0.004 + p.ph));
            const a = pulse * (0.4 + 0.6 * p.t);
            ctx.beginPath();
            ctx.arc(px, py, p.r * dpr, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 224, 146, ${a.toFixed(3)})`;
            ctx.fill();
          }
        }
      } else if (design === "birthday-bloom" && opened) {
        for (const p of petals) {
          if (!reduced) {
            p.y = (p.y + p.vy) % 1.08;
            p.x = (p.x + p.vx + Math.sin(now * 0.0016 + p.ph) * 0.0003 + 1) % 1;
            p.rot += p.vr;
          }
          ctx.save();
          ctx.translate(p.x * W, (p.y - 0.04) * H);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.w * dpr, p.h * dpr, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (design === "velvet-encore" && opened) {
        for (const m of stageMotes) {
          if (!reduced) {
            m.y += m.vy;
            m.x += m.vx;
            if (m.y < 0.24) {
              m.y = 0.84;
              m.x = 0.18 + ((m.x * 137) % 0.64);
            }
          }
          const a = reduced ? 0.52 : 0.25 + 0.62 * (0.5 + 0.5 * Math.sin(now * 0.0022 + m.ph));
          ctx.beginPath();
          ctx.arc(m.x * W, m.y * H, m.r * dpr, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 228, 158, ${a.toFixed(3)})`;
          ctx.fill();
        }
      }

      if (!reduced && (design === "another-orbit" || opened)) {
        rafId = window.requestAnimationFrame(draw);
      }
    }

    draw(performance.now());
    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [design, opened]);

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
        <div className={styles.sceneStage}>
          <Image
            src={BIRTHDAY_SPRITE_SRCS.velvetEncoreStage}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={`${styles.stageImg} ${styles.velvetStageBack}`}
            priority
            unoptimized
          />
          <Image
            src={BIRTHDAY_SPRITE_SRCS.velvetEncoreCurtainLeft}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={`${styles.stageImg} ${styles.velvetCurtainImgLeft}`}
            priority
            unoptimized
          />
          <Image
            src={BIRTHDAY_SPRITE_SRCS.velvetEncoreCurtainRight}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={`${styles.stageImg} ${styles.velvetCurtainImgRight}`}
            priority
            unoptimized
          />
          <Image
            src={BIRTHDAY_SPRITE_SRCS.velvetEncoreArch}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={`${styles.stageImg} ${styles.velvetArchImg}`}
            priority
            unoptimized
          />

          <canvas ref={canvasRef} className={styles.fxCanvas} aria-hidden="true" />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.sceneOpenBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          >
            <span className={`${styles.sceneCoverFor} ${styles.velvetCoverFor}`}>
              {note.recipientName}
            </span>
          </button>

          <section className={styles.velvetPlaybillWrap} aria-hidden={!opened} inert={!opened}>
            <div className={styles.velvetPlaybill}>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.velvetPlaybillClose}`}
                onClick={toggle}
                disabled={!opened}
                aria-label={label.close}
              >
                <span aria-hidden="true">✕</span>
              </button>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.velvetPlaybillInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Birthday message for ${note.recipientName}`}
              >
                <h1>{note.recipientName}</h1>
                <div className={styles.playbillRule} aria-hidden="true" />
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
              </article>
            </div>
          </section>

          <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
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
        <div className={styles.sceneStage}>
          <Image
            src={BIRTHDAY_SPRITE_SRCS.birthdayBloomOpen}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={`${styles.stageImg} ${styles.bloomOpenImg}`}
            priority
            unoptimized
          />
          <Image
            src={artworkSrc}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={`${styles.stageImg} ${styles.bloomWrapHalf} ${styles.bloomWrapLeft}`}
            priority
            unoptimized
          />
          <Image
            src={artworkSrc}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={`${styles.stageImg} ${styles.bloomWrapHalf} ${styles.bloomWrapRight}`}
            priority
            unoptimized
          />

          <canvas ref={canvasRef} className={styles.fxCanvas} aria-hidden="true" />

          <button
            ref={openBtnRef}
            type="button"
            className={styles.sceneOpenBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          >
            <span className={`${styles.sceneCoverFor} ${styles.bloomCoverFor}`}>
              {note.recipientName}
            </span>
          </button>

          <section className={styles.bloomNoteWrap} aria-hidden={!opened} inert={!opened}>
            <div className={styles.bloomVellum}>
              <button
                type="button"
                className={`${styles.closeDisc} ${styles.bloomVellumClose}`}
                onClick={toggle}
                disabled={!opened}
                aria-label={label.close}
              >
                <span aria-hidden="true">✕</span>
              </button>
              <article
                ref={noteRef}
                className={`${styles.scrollNote} ${styles.bloomVellumInner}`}
                data-card-text-region
                style={cardTextStyle(note.textSize)}
                tabIndex={-1}
                aria-label={`Birthday message for ${note.recipientName}`}
              >
                <h1>{note.recipientName}</h1>
                <p className={styles.bodyCopy}>{note.message}</p>
                <p className={styles.signature}>{note.senderName}</p>
              </article>
            </div>
          </section>

          <div className={styles.paperGrain} aria-hidden="true" />
        </div>

        <span className={styles.srOnly} role="status">
          {opened ? "Botanical bouquet unwrapped. Birthday message revealed." : ""}
        </span>
      </main>
    );
  }

  if (design === "golden-parcel") {
    const parcelWrapStyle = {
      backgroundImage: `url("${resolveCardAssetUrl(BIRTHDAY_ARTWORK_SRCS["golden-parcel"])}")`,
    };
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
            <h1>{note.recipientName}</h1>
            <p className={styles.bodyCopy}>{note.message}</p>
            <p className={styles.signature}>{note.senderName}</p>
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
          <span
            className={`${styles.wrapPanel} ${styles.wrapLeft}`}
            style={parcelWrapStyle}
            aria-hidden="true"
          />
          <span
            className={`${styles.wrapPanel} ${styles.wrapRight}`}
            style={parcelWrapStyle}
            aria-hidden="true"
          />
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
          <span className={styles.giftTag}>{note.recipientName}</span>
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
        <div className={styles.sceneStage}>
          <Image
            src={artworkSrc}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 75vh"
            className={styles.stageImg}
            priority
            unoptimized
          />

          <canvas ref={canvasRef} className={styles.fxCanvas} aria-hidden="true" />

          <div className={styles.orbitRocketSpriteWrap} aria-hidden="true">
            <span className={styles.orbitRocketGlow} />
            <Image
              src={BIRTHDAY_SPRITE_SRCS.anotherOrbitRocket}
              alt=""
              width={333}
              height={900}
              className={styles.orbitRocketSprite}
              priority
              unoptimized
            />
          </div>

          <button
            ref={openBtnRef}
            type="button"
            className={styles.sceneOpenBtn}
            onClick={toggle}
            aria-expanded={opened}
            aria-label={opened ? label.close : label.open}
          >
            <span className={`${styles.sceneCoverFor} ${styles.orbitCoverFor}`}>
              {note.recipientName}
            </span>
          </button>

          <section className={styles.orbitChartCard} aria-hidden={!opened} inert={!opened}>
            <button
              type="button"
              className={`${styles.closeDisc} ${styles.orbitChartClose}`}
              onClick={toggle}
              disabled={!opened}
              aria-label={label.close}
            >
              <span aria-hidden="true">✕</span>
            </button>
            <article
              ref={noteRef}
              className={`${styles.scrollNote} ${styles.orbitChartInner}`}
              data-card-text-region
              style={cardTextStyle(note.textSize)}
              tabIndex={-1}
              aria-label={`Birthday message for ${note.recipientName}`}
            >
              <h1>{note.recipientName}</h1>
              <p className={styles.bodyCopy}>{note.message}</p>
              <p className={styles.signature}>{note.senderName}</p>
            </article>
          </section>

          <div className={`${styles.paperGrain} ${styles.paperGrainDark}`} aria-hidden="true" />
        </div>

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
          <h1>{note.recipientName}</h1>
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
          <p className={styles.signature}>{note.senderName}</p>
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
              <span className={styles.albumStripMeta}>{note.recipientName}</span>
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
