"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";
import type { CardPersonalization } from "@/types/card";
import {
  getAnimalCoverTitle,
  type AnimalArtSlug,
} from "@/lib/cards/cute-animals/designs";
import { toPreviewContent } from "@/lib/cards/personalization";
import { cardTextStyle } from "@/lib/cards/text-size";
import styles from "./AnimalArtCard.module.css";

export const ANIMAL_ARTWORK_SRCS: Readonly<Record<AnimalArtSlug, string>> = {
  "peek-a-boo-cat": "/cards/cute-animals/peek-a-boo-cat.webp",
  "otters-pearl": "/cards/cute-animals/otters-pearl.webp",
  "teacup-red-panda": "/cards/cute-animals/teacup-red-panda.webp",
  "shiba-mailman": "/cards/cute-animals/shiba-mailman.webp",
  "lily-pad-frog": "/cards/cute-animals/lily-pad-frog.webp",
  "capybara-onsen": "/cards/cute-animals/capybara-onsen.webp",
  "baker-bunny": "/cards/cute-animals/baker-bunny.webp",
  "pigeon-post": "/cards/cute-animals/pigeon-post.webp",
  "penguin-slide": "/cards/cute-animals/penguin-slide.webp",
  "hedgehog-hug": "/cards/cute-animals/hedgehog-hug.webp",
  "hamster-stash": "/cards/cute-animals/hamster-stash.webp",
  "snail-mail": "/cards/cute-animals/snail-mail.webp",
  "honey-bear": "/cards/cute-animals/honey-bear.webp",
  "acorn-squirrel": "/cards/cute-animals/acorn-squirrel.webp",
  "daisy-duckling": "/cards/cute-animals/daisy-duckling.webp",
};

export const ANIMAL_SPRITE_SRCS = {
  peekABooCatWall: "/cards/cute-animals/peek-a-boo-cat-wall.webp",
  peekABooCatLid: "/cards/cute-animals/peek-a-boo-cat-lid.webp",
  ottersPearlWater: "/cards/cute-animals/otters-pearl-water.webp",
  ottersPearlOtter: "/cards/cute-animals/otters-pearl-otter.webp",
  teacupRedPandaBg: "/cards/cute-animals/teacup-red-panda-bg.webp",
  teacupRedPandaTail: "/cards/cute-animals/teacup-red-panda-tail.webp",
  teacupRedPandaHead: "/cards/cute-animals/teacup-red-panda-head.webp",
  teacupRedPandaCup: "/cards/cute-animals/teacup-red-panda-cup.webp",
  teacupRedPandaTag: "/cards/cute-animals/teacup-red-panda-tag.webp",
  shibaMailmanBody: "/cards/cute-animals/shiba-mailman-body.webp",
  shibaMailmanTail: "/cards/cute-animals/shiba-mailman-tail.webp",
  capybaraOnsenYuzu: "/cards/cute-animals/capybara-onsen-yuzu.webp",
  bakerBunnyHearth: "/cards/cute-animals/baker-bunny-hearth.webp",
  bakerBunnyDoorLeft: "/cards/cute-animals/baker-bunny-door-left.webp",
  bakerBunnyDoorRight: "/cards/cute-animals/baker-bunny-door-right.webp",
  pigeonPostBg: "/cards/cute-animals/pigeon-post-bg.webp",
  pigeonPostFlying: "/cards/cute-animals/pigeon-post-flying.webp",
  penguinSlideBg: "/cards/cute-animals/penguin-slide-bg.webp",
  penguinSlideSliding: "/cards/cute-animals/penguin-slide-sliding.webp",
  hedgehogHugAwake: "/cards/cute-animals/hedgehog-hug-awake.webp",
} as const;

const LABELS: Readonly<Record<AnimalArtSlug, { card: string; open: string; close: string; status: string }>> = {
  "peek-a-boo-cat": {
    card: "Peek-a-Boo Cat Box greeting card",
    open: "Pop open the hatbox lid to read the note",
    close: "Put the hatbox lid back on",
    status: "Hatbox lid popped open. Message revealed.",
  },
  "otters-pearl": {
    card: "Otter's Pearl greeting card",
    open: "Tap the otter's shimmering shell to read the note",
    close: "Tuck the pearl note away",
    status: "Pearly bubbles rose from the shell. Message revealed.",
  },
  "teacup-red-panda": {
    card: "Teacup Red Panda greeting card",
    open: "Pull the tea tag to reveal the note",
    close: "Tuck the tea note back into the teacup",
    status: "Tea tag pulled. Red panda perked up and message revealed.",
  },
  "shiba-mailman": {
    card: "Shiba Mailman greeting card",
    open: "Pet the Shiba puppy to deliver the letter",
    close: "Fold the Shiba letter away",
    status: "Shiba puppy wagged happily. Letter delivered.",
  },
  "lily-pad-frog": {
    card: "Lily Pad Frog greeting card",
    open: "Clear the rain shower to reveal the rainbow and note",
    close: "Return to the rainy lily pond",
    status: "Rain parted into a sunbeam and rainbow. Message revealed.",
  },
  "capybara-onsen": {
    card: "Capybara Yuzu Onsen greeting card",
    open: "Balance a yuzu on the capybara's head to read the note",
    close: "Close the bathhouse note",
    status: "Yuzu stacked on the capybara's head. Message revealed.",
  },
  "baker-bunny": {
    card: "Baker Bunny greeting card",
    open: "Swing open the patisserie oven doors to read the note",
    close: "Close the patisserie oven doors",
    status: "Double cast-iron oven doors swung open. Bakery note revealed.",
  },
  "pigeon-post": {
    card: "Pigeon Post greeting card",
    open: "Unseal the carrier pigeon's scroll to read the airmail note",
    close: "Roll up the airmail scroll",
    status: "Wax seal popped and airmail scroll unrolled. Message revealed.",
  },
  "penguin-slide": {
    card: "Penguin Slide greeting card",
    open: "Tap the baby penguin to kick up a snow flurry and read the postcard",
    close: "Tuck the winter postcard away",
    status: "Baby penguin waddled in a snow flurry. Winter postcard revealed.",
  },
  "hedgehog-hug": {
    card: "Sleepy Hedgehog greeting card",
    open: "Wake the sleeping baby hedgehog to read the note",
    close: "Tuck the baby hedgehog back into its nest",
    status: "Baby hedgehog woke up holding a chamomile flower. Message revealed.",
  },
  "hamster-stash": {
    card: "Chubby Hamster greeting card",
    open: "Press and squish the chubby hamster to pop out blossoms and read the note",
    close: "Tuck the picnic note away",
    status: "Chubby hamster popped painted blossoms from its cheeks. Message revealed.",
  },
  "snail-mail": {
    card: "Garden Snail Mail greeting card",
    open: "Tap along the garden stepping stones to deliver the wax-sealed letter",
    close: "Return to the garden snail path",
    status: "Wax-sealed letter arrived at the cottage mailbox. Message revealed.",
  },
  "honey-bear": {
    card: "Honey Bear greeting card",
    open: "Tap the honey bear to swirl golden honey hearts and read the note",
    close: "Close the honey bear note",
    status: "Honey bear wiggled happily with golden honey hearts. Message revealed.",
  },
  "acorn-squirrel": {
    card: "Acorn Squirrel greeting card",
    open: "Tap the acorn squirrel to scatter autumn oak leaves and read the note",
    close: "Close the acorn squirrel note",
    status: "Acorn squirrel hopped in a swirl of autumn oak leaves. Message revealed.",
  },
  "daisy-duckling": {
    card: "Daisy Duckling greeting card",
    open: "Tap the daisy duckling to splash pond ripples and read the note",
    close: "Close the daisy duckling note",
    status: "Daisy duckling splashed watercolor ripples and petals across the pond. Message revealed.",
  },
};

type BurstParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  color?: string;
  rot?: number;
  vrot?: number;
  kind?:
    | "feather"
    | "lavender"
    | "wax"
    | "petal"
    | "sparkle"
    | "chamomile"
    | "dew"
    | "honeyHeart"
    | "honeyMote"
    | "leafAmbient"
    | "leafBurst"
    | "daisyPetal"
    | "pondDrop";
  gold?: boolean;
};

type RippleParticle = {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
};

function drawHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.3);
  ctx.bezierCurveTo(-s * 0.6, -s * 0.3, -s * 1.1, s * 0.4, 0, s * 1.05);
  ctx.bezierCurveTo(s * 1.1, s * 0.4, s * 0.6, -s * 0.3, 0, s * 0.3);
  ctx.fill();
  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  rot = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
  ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
  ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDandelionSeed(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.strokeStyle = "rgba(128, 108, 78, 0.72)";
  ctx.lineWidth = 0.9 * scale;
  ctx.beginPath();
  ctx.moveTo(0, 4.2 * scale);
  ctx.lineTo(0, -3.5 * scale);
  ctx.stroke();

  ctx.fillStyle = "rgba(116, 92, 60, 0.85)";
  ctx.beginPath();
  ctx.ellipse(0, 4.8 * scale, 1.15 * scale, 2.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 250, 236, 0.92)";
  ctx.lineWidth = 0.85 * scale;
  for (let i = -2; i <= 2; i += 1) {
    const a = -Math.PI * 0.5 + i * 0.36;
    ctx.beginPath();
    ctx.moveTo(0, -3.5 * scale);
    ctx.lineTo(Math.cos(a) * 5.2 * scale, -3.5 * scale + Math.sin(a) * 5.2 * scale);
    ctx.stroke();
  }
  ctx.restore();
}

const ROOT_CLASS: Readonly<Record<AnimalArtSlug, string>> = {
  "peek-a-boo-cat": styles.catRoot,
  "otters-pearl": styles.otterRoot,
  "teacup-red-panda": styles.pandaRoot,
  "shiba-mailman": styles.shibaRoot,
  "lily-pad-frog": styles.frogRoot,
  "capybara-onsen": styles.capyRoot,
  "baker-bunny": styles.bunnyRoot,
  "pigeon-post": styles.pigeonRoot,
  "penguin-slide": styles.penguinRoot,
  "hedgehog-hug": styles.hedgehogRoot,
  "hamster-stash": styles.hamsterRoot,
  "snail-mail": styles.snailRoot,
  "honey-bear": styles.honeyRoot,
  "acorn-squirrel": styles.squirrelRoot,
  "daisy-duckling": styles.ducklingRoot,
};

const STAGE_CLASS: Readonly<Record<AnimalArtSlug, string>> = {
  "peek-a-boo-cat": styles.catStage,
  "otters-pearl": styles.otterStage,
  "teacup-red-panda": styles.pandaStage,
  "shiba-mailman": styles.shibaStage,
  "lily-pad-frog": styles.frogStage,
  "capybara-onsen": styles.capyStage,
  "baker-bunny": styles.bunnyStage,
  "pigeon-post": styles.pigeonStage,
  "penguin-slide": styles.penguinStage,
  "hedgehog-hug": styles.hedgehogStage,
  "hamster-stash": styles.hamsterStage,
  "snail-mail": styles.snailStage,
  "honey-bear": styles.honeyStage,
  "acorn-squirrel": styles.squirrelStage,
  "daisy-duckling": styles.ducklingStage,
};

const PILL_CLASS: Readonly<Record<AnimalArtSlug, string>> = {
  "peek-a-boo-cat": styles.catPill,
  "otters-pearl": styles.otterPill,
  "teacup-red-panda": "",
  "shiba-mailman": styles.shibaPill,
  "lily-pad-frog": styles.frogPill,
  "capybara-onsen": styles.capyPill,
  "baker-bunny": styles.bunnyPill,
  "pigeon-post": styles.pigeonPill,
  "penguin-slide": styles.penguinPill,
  "hedgehog-hug": "",
  "hamster-stash": "",
  "snail-mail": "",
  "honey-bear": "",
  "acorn-squirrel": "",
  "daisy-duckling": "",
};

const HEADER_CLASS: Readonly<Record<AnimalArtSlug, string>> = {
  "peek-a-boo-cat": styles.hdrCat,
  "otters-pearl": styles.hdrOtter,
  "teacup-red-panda": styles.hdrPanda,
  "shiba-mailman": styles.hdrShiba,
  "lily-pad-frog": styles.hdrFrog,
  "capybara-onsen": styles.hdrCapy,
  "baker-bunny": styles.hdrBunny,
  "pigeon-post": styles.hdrPigeon,
  "penguin-slide": styles.hdrPenguin,
  "hedgehog-hug": styles.hdrHedgehog,
  "hamster-stash": styles.hdrHamster,
  "snail-mail": styles.hdrSnail,
  "honey-bear": styles.hdrHoney,
  "acorn-squirrel": styles.hdrSquirrel,
  "daisy-duckling": styles.hdrDuckling,
};

const NOTE_CLASS: Readonly<Record<AnimalArtSlug, string>> = {
  "peek-a-boo-cat": styles.catNote,
  "otters-pearl": styles.otterNote,
  "teacup-red-panda": styles.pandaNote,
  "shiba-mailman": styles.shibaNote,
  "lily-pad-frog": styles.frogNote,
  "capybara-onsen": styles.capyNote,
  "baker-bunny": styles.bunnyNote,
  "pigeon-post": styles.pigeonNote,
  "penguin-slide": styles.penguinNote,
  "hedgehog-hug": styles.hedgehogNote,
  "hamster-stash": styles.hamsterNote,
  "snail-mail": styles.snailNote,
  "honey-bear": styles.honeyNote,
  "acorn-squirrel": styles.squirrelNote,
  "daisy-duckling": styles.ducklingNote,
};

/** Shared interactive Atelier Gouache renderer for all 15 Cute Animal cards. */
export function AnimalArtCard({
  design,
  content,
}: {
  design: AnimalArtSlug;
  content: CardPersonalization;
}) {
  const [opened, setOpened] = useState(false);
  const [playAnim, setPlayAnim] = useState(false);
  const [shibaPetting, setShibaPetting] = useState(false);
  const [pandaDragging, setPandaDragging] = useState(false);
  const [pandaPull, setPandaPull] = useState(0);
  const [yuzuCount, setYuzuCount] = useState(0);
  const [yuzuTumbling, setYuzuTumbling] = useState(false);
  const [hedgehogWaking, setHedgehogWaking] = useState(false);
  const [hamsterSquishing, setHamsterSquishing] = useState(false);
  const [snailStep, setSnailStep] = useState(0);
  const [honeyWiggling, setHoneyWiggling] = useState(false);
  const [squirrelHopping, setSquirrelHopping] = useState(false);
  const [ducklingSplashing, setDucklingSplashing] = useState(false);
  const [duckRippleWave, setDuckRippleWave] = useState<{ id: number; x: number; y: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLElement>(null);
  const yuzuRootRef = useRef<HTMLDivElement>(null);
  const pigeonFlyerRef = useRef<HTMLDivElement>(null);
  const penguinSliderRef = useRef<HTMLDivElement>(null);
  const hasInteracted = useRef(false);

  const openedRef = useRef(false);
  const pandaPullRef = useRef(0);
  const pandaDraggingRef = useRef(false);
  const dragStartYRef = useRef(0);
  const shibaRubDistRef = useRef(0);
  const shibaLastXRef = useRef<number | null>(null);
  const shibaTimerRef = useRef<number | null>(null);
  const playTimerRef = useRef<number | null>(null);
  const tumbleTimerRef = useRef<number | null>(null);
  const hedgehogTimerRef = useRef<number | null>(null);
  const hedgehogWakingRef = useRef(false);
  const hamsterTimerRef = useRef<number | null>(null);
  const hamsterSquishingRef = useRef(false);
  const hamsterPointerHandledRef = useRef(false);
  const snailStepRef = useRef(0);
  const honeyTimerRef = useRef<number | null>(null);
  const honeyWigglingRef = useRef(false);
  const squirrelTimerRef = useRef<number | null>(null);
  const squirrelHoppingRef = useRef(false);
  const ducklingTimerRef = useRef<number | null>(null);
  const ducklingSplashingRef = useRef(false);

  const pigeonModeRef = useRef<"perched" | "takeoff" | "hover" | "flyby">("perched");
  const pigeonT0Ref = useRef(0);
  const pigeonDirRef = useRef(1);

  const slideModeRef = useRef<"standing" | "sliding" | "rest">("standing");
  const slideT0Ref = useRef(0);
  const slideDirRef = useRef(1);
  const penguinSwipeXRef = useRef<number | null>(null);

  const stackAngleRef = useRef(0);
  const stackVelRef = useRef(0);
  const targetTiltRef = useRef(0);
  const yuzuCountRef = useRef(0);

  const burstsRef = useRef<BurstParticle[]>([]);
  const ripplesRef = useRef<RippleParticle[]>([]);

  const note = toPreviewContent(content);
  const label = LABELS[design];
  const coverTitle = getAnimalCoverTitle(design);

  useEffect(() => {
    openedRef.current = opened;
  }, [opened]);

  useEffect(() => {
    pandaPullRef.current = pandaPull;
  }, [pandaPull]);

  useEffect(() => {
    pandaDraggingRef.current = pandaDragging;
  }, [pandaDragging]);

  useEffect(() => {
    yuzuCountRef.current = yuzuCount;
  }, [yuzuCount]);

  useEffect(() => {
    hedgehogWakingRef.current = hedgehogWaking;
  }, [hedgehogWaking]);

  useEffect(() => {
    hamsterSquishingRef.current = hamsterSquishing;
  }, [hamsterSquishing]);

  useEffect(() => {
    snailStepRef.current = snailStep;
  }, [snailStep]);

  useEffect(() => {
    honeyWigglingRef.current = honeyWiggling;
  }, [honeyWiggling]);

  useEffect(() => {
    squirrelHoppingRef.current = squirrelHopping;
  }, [squirrelHopping]);

  useEffect(() => {
    ducklingSplashingRef.current = ducklingSplashing;
  }, [ducklingSplashing]);

  useEffect(() => {
    if (!hasInteracted.current) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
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
    return () => {
      if (shibaTimerRef.current) window.clearTimeout(shibaTimerRef.current);
      if (playTimerRef.current) window.clearTimeout(playTimerRef.current);
      if (tumbleTimerRef.current) window.clearTimeout(tumbleTimerRef.current);
      if (hedgehogTimerRef.current) window.clearTimeout(hedgehogTimerRef.current);
      if (hamsterTimerRef.current) window.clearTimeout(hamsterTimerRef.current);
      if (honeyTimerRef.current) window.clearTimeout(honeyTimerRef.current);
      if (squirrelTimerRef.current) window.clearTimeout(squirrelTimerRef.current);
      if (ducklingTimerRef.current) window.clearTimeout(ducklingTimerRef.current);
    };
  }, []);

  const triggerPlayPulse = useCallback((duration = 560) => {
    if (playTimerRef.current) window.clearTimeout(playTimerRef.current);
    setPlayAnim(false);
    requestAnimationFrame(() => {
      setPlayAnim(true);
      playTimerRef.current = window.setTimeout(() => setPlayAnim(false), duration);
    });
  }, []);

  const spawnBurst = useCallback(
    (kind: AnimalArtSlug, cx: number, cy: number, count: number) => {
      if (kind === "peek-a-boo-cat") {
        const palette = ["#f2b866", "#d98474", "#9cb89e", "#fae2a8"];
        for (let i = 0; i < count; i += 1) {
          const a = -Math.PI * (0.08 + Math.random() * 0.84);
          const sp = 0.004 + Math.random() * 0.009;
          burstsRef.current.push({
            x: cx,
            y: cy,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 2.4 + Math.random() * 3.2,
            life: 1,
            color: palette[i % palette.length],
          });
        }
      } else if (kind === "otters-pearl") {
        for (let i = 0; i < count; i += 1) {
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.14,
            y: cy + (Math.random() - 0.5) * 0.08,
            vx: (Math.random() - 0.5) * 0.0055,
            vy: -0.0035 - Math.random() * 0.0055,
            r: 2.5 + Math.random() * 4.8,
            life: 1,
          });
        }
      } else if (kind === "shiba-mailman") {
        const palette = ["#e87a82", "#f49ca0", "#f7c580"];
        for (let i = 0; i < count; i += 1) {
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.26,
            y: cy + (Math.random() - 0.5) * 0.14,
            vx: (Math.random() - 0.5) * 0.005,
            vy: -0.004 - Math.random() * 0.005,
            r: 6 + Math.random() * 6,
            life: 1,
            color: palette[i % palette.length],
          });
        }
      } else if (kind === "lily-pad-frog") {
        ripplesRef.current.push({ x: 0.48, y: 0.85, r: 8, maxR: 84, life: 1 });
        window.setTimeout(() => {
          ripplesRef.current.push({ x: 0.48, y: 0.85, r: 10, maxR: 102, life: 1 });
        }, 220);
      } else if (kind === "capybara-onsen") {
        for (let i = 0; i < count; i += 1) {
          const a = -Math.PI * Math.random();
          const sp = 0.004 + Math.random() * 0.008;
          burstsRef.current.push({
            x: cx,
            y: cy,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 2.2 + Math.random() * 3,
            life: 1,
            color: i % 2 === 0 ? "#ffe078" : "#d6f0ea",
          });
        }
      } else if (kind === "baker-bunny") {
        for (let i = 0; i < count; i += 1) {
          const a = -Math.PI * (0.1 + Math.random() * 0.8);
          const sp = 0.0025 + Math.random() * 0.0065;
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.16,
            y: cy + (Math.random() - 0.5) * 0.1,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.002,
            r: 2.2 + Math.random() * 3.8,
            life: 1,
            color: i % 3 === 0 ? "#fff6dc" : i % 3 === 1 ? "#ffd078" : "#f7a860",
          });
        }
      } else if (kind === "pigeon-post") {
        for (let i = 0; i < count; i += 1) {
          const a = -Math.PI * (0.05 + Math.random() * 0.9);
          const sp = 0.003 + Math.random() * 0.007;
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.14,
            y: cy + (Math.random() - 0.5) * 0.1,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.001,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.08,
            r: 3.5 + Math.random() * 3.5,
            life: 1,
            kind: i % 3 === 0 ? "feather" : i % 3 === 1 ? "lavender" : "wax",
          });
        }
      } else if (kind === "penguin-slide") {
        const dir = slideDirRef.current;
        for (let i = 0; i < count; i += 1) {
          burstsRef.current.push({
            x: cx - dir * 0.08 + (Math.random() - 0.5) * 0.08,
            y: cy + 0.06 + (Math.random() - 0.5) * 0.04,
            vx: -dir * (0.003 + Math.random() * 0.0065) + (Math.random() - 0.5) * 0.002,
            vy: -0.004 - Math.random() * 0.0065,
            r: 2.2 + Math.random() * 4.2,
            life: 1,
            gold: Math.random() < 0.18,
          });
        }
      } else if (kind === "hedgehog-hug") {
        const palette = ["#fffdf5", "#f8ecc2", "#f2c85b", "#a8bc86"];
        for (let i = 0; i < count; i += 1) {
          const a = -Math.PI * (0.06 + Math.random() * 0.88);
          const sp = 0.0024 + Math.random() * 0.0056;
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.24,
            y: cy + (Math.random() - 0.5) * 0.14,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.0012,
            r: 3.2 + Math.random() * 3.4,
            life: 1,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.09,
            color: palette[i % palette.length],
            kind: i % 4 === 2 ? "dew" : "chamomile",
          });
        }
      } else if (kind === "hamster-stash") {
        const palette = ["#d94b54", "#f4bf59", "#f5a0a8", "#84a67e"];
        for (let i = 0; i < count; i += 1) {
          const a = -Math.PI * (0.04 + Math.random() * 0.92);
          const sp = 0.0032 + Math.random() * 0.0074;
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.05,
            y: cy + (Math.random() - 0.5) * 0.04,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.0018,
            r: 3.4 + Math.random() * 3.8,
            life: 1,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.11,
            color: palette[i % palette.length],
            kind: i % 3 === 0 ? "sparkle" : "petal",
          });
        }
      } else if (kind === "snail-mail") {
        const palette = ["#ffe382", "#f6c14c", "#fff8dc", "#bdd49c"];
        for (let i = 0; i < count; i += 1) {
          const a = -Math.PI * (0.08 + Math.random() * 0.84);
          const sp = 0.002 + Math.random() * 0.0054;
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.12,
            y: cy + (Math.random() - 0.5) * 0.08,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.0016,
            r: 3.2 + Math.random() * 3.6,
            life: 1,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.08,
            color: palette[i % palette.length],
            kind: i % 2 === 0 ? "dew" : "petal",
          });
        }
      } else if (kind === "honey-bear") {
        for (let i = 0; i < count; i += 1) {
          const isHeart = i % 4 === 0;
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.3,
            y: cy + (Math.random() - 0.5) * 0.16,
            vx: (Math.random() - 0.5) * 0.0052,
            vy: -0.0018 - Math.random() * 0.0038,
            r: 2.2 + Math.random() * 3.2,
            life: 1,
            color: isHeart ? "#e89b35" : Math.random() > 0.3 ? "#f4b942" : "#fff3c4",
            kind: isHeart ? "honeyHeart" : "honeyMote",
          });
        }
      } else if (kind === "acorn-squirrel") {
        const palette = ["#c97b3a", "#a84e2c", "#dfaa49", "#b96432", "#e5bc68"];
        for (let i = 0; i < count; i += 1) {
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.28,
            y: cy + (Math.random() - 0.5) * 0.14,
            vx: (Math.random() - 0.5) * 0.011,
            vy: -0.004 - Math.random() * 0.0052,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.1,
            r: 6.5 + Math.random() * 5.2,
            life: 1,
            color: palette[i % palette.length],
            kind: "leafBurst",
          });
        }
      } else if (kind === "daisy-duckling") {
        for (let i = 0; i < count; i += 1) {
          const isPetal = i % 3 === 0;
          const ang = -Math.PI * (0.12 + Math.random() * 0.76);
          const spd = 0.0055 + Math.random() * 0.0088;
          burstsRef.current.push({
            x: cx + (Math.random() - 0.5) * 0.3,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd * 0.76,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.1,
            r: isPetal ? 5 + Math.random() * 3 : 2.3 + Math.random() * 2.4,
            life: 1,
            kind: isPetal ? "daisyPetal" : "pondDrop",
          });
        }
      }
    },
    [],
  );

  // Live canvas ambience + burst physics for all 15 animals
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const isLightweightCanvas =
      design === "honey-bear" ||
      design === "acorn-squirrel" ||
      design === "daisy-duckling";
    const dpr = Math.min(window.devicePixelRatio || 1, isLightweightCanvas ? 1.25 : 2);

    function resize() {
      if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
    }
    resize();
    window.addEventListener("resize", resize);

    const waterRipples = [{ r: 22 }, { r: 65 }, { r: 108 }];
    const steamPanda = Array.from({ length: 14 }, (_, i) => ({
      x: 0.36 + (i % 5) * 0.06,
      y: 0.36 - (i / 14) * 0.34,
      r: 13 + (i % 4) * 5,
      ph: i,
    }));
    const sakura = Array.from({ length: 14 }, (_, i) => ({
      x: (i * 0.19 + 0.07) % 1,
      y: (i * 0.23) % 1,
      vy: 0.00075 + (i % 5) * 0.00011,
      rot: i * 0.7,
      ph: i,
    }));
    const rainDrops = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 29 + 11) % 100) / 100,
      y: ((i * 47 + 5) % 100) / 100,
      vy: 0.013 + (i % 6) * 0.0014,
    }));
    const sunMotes = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 37 + 13) % 100) / 100,
      y: (((i * 53 + 7) % 100) / 100) * 0.72,
      r: 1.5 + (i % 4) * 0.5,
      ph: i,
    }));
    const steamCapy = Array.from({ length: 15 }, (_, i) => ({
      x: 0.14 + (i % 6) * 0.14,
      y: 0.68 - (i / 15) * 0.55,
      r: 16 + (i % 4) * 6,
      ph: i * 0.7,
    }));
    const steamBunny = Array.from({ length: 14 }, (_, i) => ({
      x: 0.54 + (i % 5) * 0.048,
      y: 0.52 - (i / 14) * 0.42,
      r: 14 + (i % 4) * 5,
      ph: i * 0.8,
    }));
    const pigeonMotes = Array.from({ length: 12 }, (_, i) => ({
      x: ((i * 41 + 9) % 100) / 100,
      y: (((i * 61 + 3) % 100) / 100) * 0.75,
      vx: 0.00045 + (i % 4) * 0.0001,
      vy: 0.0003 + (i % 4) * 0.0001,
      ph: i,
    }));
    const snowFlakes = Array.from({ length: 38 }, (_, i) => ({
      x: ((i * 31 + 17) % 100) / 100,
      y: ((i * 59 + 11) % 100) / 100,
      vy: 0.0012 + (i % 6) * 0.0003,
      r: 1.4 + (i % 5) * 0.55,
      ph: i,
    }));
    const dandelionSeeds = Array.from({ length: 16 }, (_, i) => ({
      x: ((i * 37 + 11) % 100) / 100,
      y: (((i * 53 + 7) % 100) / 100) * 0.62,
      vx: 0.00032 + (i % 4) * 0.00009,
      vy: -0.00035 - (i % 3) * 0.00008,
      scale: 0.78 + (i % 4) * 0.16,
      ph: i * 0.85,
    }));
    const hamsterMotes = Array.from({ length: 12 }, (_, i) => ({
      x: ((i * 43 + 9) % 100) / 100,
      y: (((i * 59 + 5) % 100) / 100) * 0.54,
      r: 2 + (i % 3) * 0.9,
      ph: i * 1.1,
    }));
    const snailDew = Array.from({ length: 14 }, (_, i) => ({
      x: 0.14 + ((i * 37) % 76) / 100,
      y: 0.42 + ((i * 47) % 48) / 100,
      r: 1.8 + (i % 3) * 0.9,
      ph: i * 0.95,
    }));
    const meadowBees = [
      { t: 0.4, cx: 0.68, cy: 0.3, rx: 0.08, ry: 0.026, spd: 0.026 },
      { t: 3.1, cx: 0.28, cy: 0.35, rx: 0.058, ry: 0.022, spd: -0.022 },
    ];
    const autumnLeafPalette = ["#c97b3a", "#a84e2c", "#dfaa49", "#b96432", "#e5bc68"];
    let animFrame = 0;

    function drawStaticPandaString() {
      if (!canvas || !ctx || design !== "teacup-red-panda" || openedRef.current) return;
      const sx = canvas.width * 0.278;
      const sy = canvas.height * 0.505;
      const tx = canvas.width * 0.242;
      const ty = canvas.height * 0.77 + pandaPullRef.current * 40 * dpr;
      const midX = (sx + tx) * 0.5 + (1 - pandaPullRef.current) * 14 * dpr;
      ctx.strokeStyle = "rgba(244, 236, 220, 0.94)";
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(midX, (sy + ty) * 0.5, tx, ty);
      ctx.stroke();
    }

    if (reduced) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawStaticPandaString();
      return () => window.removeEventListener("resize", resize);
    }

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    let rafId = 0;
    function tick(now: number) {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isOpen = openedRef.current;

      if (design === "peek-a-boo-cat") {
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.00022;
          p.life -= 0.016;
          if (p.life <= 0) return false;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color ?? "#f2b866";
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          return true;
        });
      } else if (design === "otters-pearl") {
        for (const rp of waterRipples) {
          rp.r += 0.35;
          if (rp.r > 135) rp.r = 20;
          const a = (1 - rp.r / 135) * 0.34;
          ctx.strokeStyle = `rgba(255, 252, 240, ${a.toFixed(3)})`;
          ctx.lineWidth = 1.4 * dpr;
          ctx.beginPath();
          ctx.ellipse(
            canvas.width * 0.5,
            canvas.height * (isOpen ? 0.44 : 0.52),
            rp.r * dpr * 1.18,
            rp.r * dpr * 0.82,
            0.25,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        burstsRef.current = burstsRef.current.filter((b) => {
          b.x += b.vx;
          b.y += b.vy;
          b.life -= 0.014;
          if (b.life <= 0) return false;
          ctx.strokeStyle = `rgba(255, 248, 252, ${(b.life * 0.92).toFixed(3)})`;
          ctx.fillStyle = `rgba(255, 232, 240, ${(b.life * 0.38).toFixed(3)})`;
          ctx.lineWidth = 1.2 * dpr;
          ctx.beginPath();
          ctx.arc(b.x * canvas.width, b.y * canvas.height, b.r * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          return true;
        });
      } else if (design === "teacup-red-panda") {
        if (!isOpen) {
          const sx = canvas.width * 0.278;
          const sy = canvas.height * 0.505;
          const sway = pandaDraggingRef.current ? 0 : Math.sin(now * 0.0024) * 3 * dpr;
          const tx = canvas.width * 0.242 + sway;
          const ty = canvas.height * 0.77 + pandaPullRef.current * 40 * dpr;
          const midX = (sx + tx) * 0.5 + (1 - pandaPullRef.current) * 14 * dpr;
          ctx.strokeStyle = "rgba(244, 236, 220, 0.94)";
          ctx.lineWidth = 2 * dpr;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(midX, (sy + ty) * 0.5, tx, ty);
          ctx.stroke();
        }
        for (const s of steamPanda) {
          s.y -= 0.00055;
          if (s.y < 0.02) s.y = 0.38;
          const x = s.x + Math.sin(now * 0.0016 + s.ph) * 0.025;
          const a = Math.sin(((0.38 - s.y) / 0.36) * Math.PI) * (isOpen ? 0.26 : 0.16);
          const g = ctx.createRadialGradient(
            x * canvas.width,
            s.y * canvas.height,
            0,
            x * canvas.width,
            s.y * canvas.height,
            s.r * dpr,
          );
          g.addColorStop(0, `rgba(255, 252, 244, ${Math.max(0, a).toFixed(3)})`);
          g.addColorStop(1, "rgba(255, 252, 244, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x * canvas.width, s.y * canvas.height, s.r * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        if (isOpen) {
          for (const p of sakura) {
            p.y = (p.y + p.vy) % 1.05;
            p.x = (p.x + 0.0003 + Math.sin(now * 0.002 + p.ph) * 0.0004) % 1;
            p.rot += 0.02;
            ctx.save();
            ctx.translate(p.x * canvas.width, p.y * canvas.height);
            ctx.rotate(p.rot);
            ctx.fillStyle = "rgba(246, 184, 194, 0.8)";
            ctx.beginPath();
            ctx.ellipse(0, 0, 5 * dpr, 3 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      } else if (design === "shiba-mailman") {
        burstsRef.current = burstsRef.current.filter((h) => {
          h.x += h.vx;
          h.y += h.vy;
          h.life -= 0.015;
          if (h.life <= 0) return false;
          drawHeart(ctx, h.x * canvas.width, h.y * canvas.height, h.r * dpr, h.color ?? "#e87a82", h.life);
          return true;
        });
      } else if (design === "lily-pad-frog") {
        if (!isOpen) {
          ctx.strokeStyle = "rgba(235, 249, 246, 0.62)";
          ctx.lineWidth = 1.3 * dpr;
          for (const r of rainDrops) {
            r.y += r.vy;
            r.x -= 0.0018;
            const hitLeaf =
              r.x > 0.16 && r.x < 0.74 && r.y > 0.22 + (r.x - 0.16) * 0.25 && r.y < 0.36;
            if (hitLeaf) {
              ripplesRef.current.push({ x: r.x, y: r.y, r: 2, maxR: 12, life: 0.75 });
              r.y = -0.04;
              r.x = Math.random() * 1.1;
              continue;
            }
            if (r.y > 0.94) {
              if (Math.random() < 0.3) {
                ripplesRef.current.push({ x: r.x, y: 0.88 + Math.random() * 0.08, r: 2, maxR: 16, life: 0.65 });
              }
              r.y = -0.04;
              r.x = Math.random() * 1.1;
            }
            ctx.beginPath();
            ctx.moveTo(r.x * canvas.width, r.y * canvas.height);
            ctx.lineTo((r.x - 0.006) * canvas.width, r.y * canvas.height + 12 * dpr);
            ctx.stroke();
          }
        } else {
          for (const m of sunMotes) {
            const a = 0.28 + 0.6 * (0.5 + 0.5 * Math.sin(now * 0.0028 + m.ph));
            ctx.fillStyle = `rgba(255, 240, 178, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(m.x * canvas.width, m.y * canvas.height, m.r * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ripplesRef.current = ripplesRef.current.filter((sp) => {
          sp.r += (sp.maxR - sp.r) * 0.12;
          sp.life -= 0.025;
          if (sp.life <= 0) return false;
          ctx.strokeStyle = `rgba(242, 252, 248, ${(sp.life * 0.72).toFixed(3)})`;
          ctx.lineWidth = 1.2 * dpr;
          ctx.beginPath();
          ctx.ellipse(sp.x * canvas.width, sp.y * canvas.height, sp.r * dpr, sp.r * dpr * 0.35, 0, 0, Math.PI * 2);
          ctx.stroke();
          return true;
        });
      } else if (design === "capybara-onsen") {
        const force = (targetTiltRef.current - stackAngleRef.current) * 0.08;
        stackVelRef.current = (stackVelRef.current + force) * 0.86;
        stackAngleRef.current += stackVelRef.current;
        if (yuzuRootRef.current) {
          yuzuRootRef.current.style.transform = `rotate(${stackAngleRef.current.toFixed(2)}deg)`;
        }
        for (const s of steamCapy) {
          s.y -= 0.0005;
          if (s.y < 0.05) s.y = 0.7;
          const x = s.x + Math.sin(now * 0.0014 + s.ph) * 0.03;
          const a = Math.sin(((0.7 - s.y) / 0.65) * Math.PI) * 0.2;
          const g = ctx.createRadialGradient(
            x * canvas.width,
            s.y * canvas.height,
            0,
            x * canvas.width,
            s.y * canvas.height,
            s.r * dpr,
          );
          g.addColorStop(0, `rgba(255, 251, 242, ${Math.max(0, a).toFixed(3)})`);
          g.addColorStop(1, "rgba(255, 251, 242, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x * canvas.width, s.y * canvas.height, s.r * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.00028;
          p.life -= 0.018;
          if (p.life <= 0) return false;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color ?? "#ffe078";
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          return true;
        });
      } else if (design === "baker-bunny") {
        for (const s of steamBunny) {
          s.y -= isOpen ? 0.001 : 0.00045;
          if (s.y < 0.1) s.y = 0.52;
          const x = s.x + Math.sin(now * 0.0018 + s.ph) * 0.025;
          const a = Math.sin(((0.52 - s.y) / 0.42) * Math.PI) * (isOpen ? 0.34 : 0.11);
          const g = ctx.createRadialGradient(
            x * canvas.width,
            s.y * canvas.height,
            0,
            x * canvas.width,
            s.y * canvas.height,
            s.r * dpr,
          );
          g.addColorStop(0, `rgba(255, 248, 226, ${Math.max(0, a).toFixed(3)})`);
          g.addColorStop(1, "rgba(255, 248, 226, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x * canvas.width, s.y * canvas.height, s.r * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.00012;
          p.life -= 0.015;
          if (p.life <= 0) return false;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color ?? "#fff6dc";
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          return true;
        });
      } else if (design === "pigeon-post") {
        const flyer = pigeonFlyerRef.current;
        const stageRect = stageRef.current?.getBoundingClientRect();
        const rw = stageRect?.width || 390;
        const rh = stageRect?.height || 520;

        if (flyer) {
          if (isOpen) {
            let px = 0.52;
            let py = 0.24;
            let rot = -6;
            let scale = 0.86;
            let flip = 1;
            const flap = Math.sin(now * 0.015) * 4;
            const flapSy = 1 + Math.sin(now * 0.015) * 0.045;
            const mode = pigeonModeRef.current;

            if (mode === "takeoff") {
              const t = Math.min(1, (now - pigeonT0Ref.current) / 1150);
              const e = easeOutCubic(t);
              px = 0.42 + Math.sin(t * Math.PI) * 0.22 + (0.52 - 0.42) * e;
              py = 0.56 - 0.34 * e - Math.sin(t * Math.PI) * 0.1;
              rot = -22 * (1 - e) - 6 + Math.sin(now * 0.018) * 5;
              scale = 1.02 - 0.16 * e;
              flip = 1;
              if (Math.random() < 0.42) spawnBurst("pigeon-post", px, py + 0.06, 1);
              if (t >= 1) pigeonModeRef.current = "hover";
            } else if (mode === "hover") {
              px = 0.52 + Math.sin(now * 0.0018) * 0.09;
              py = 0.24 + Math.cos(now * 0.0026) * 0.035;
              rot = -6 + Math.cos(now * 0.0018) * 7;
              scale = 0.86;
              flip = Math.cos(now * 0.0018) >= -0.15 ? 1 : -1;
            } else if (mode === "flyby") {
              const t = Math.min(1, (now - pigeonT0Ref.current) / 1400);
              const e = easeInOutQuad(t);
              if (pigeonDirRef.current > 0) {
                px = -0.16 + 1.32 * e;
                flip = 1;
              } else {
                px = 1.16 - 1.32 * e;
                flip = -1;
              }
              py = 0.22 + Math.sin(t * Math.PI) * 0.16;
              rot = -12 + Math.cos(t * Math.PI) * 14;
              scale = 0.78 + Math.sin(t * Math.PI) * 0.18;
              if (Math.random() < 0.48) spawnBurst("pigeon-post", px, py + 0.05, 1);
              if (t >= 1) {
                pigeonModeRef.current = "takeoff";
                pigeonT0Ref.current = now - 650;
              }
            }
            flyer.style.opacity = "1";
            flyer.style.transform = `translate(${(px * rw - rw * 0.23).toFixed(1)}px, ${(py * rh - rw * 0.23 + flap).toFixed(1)}px) scaleX(${(flip * scale).toFixed(3)}) scaleY(${(scale * flapSy).toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
          } else {
            flyer.style.opacity = "0";
          }
        }

        for (const m of pigeonMotes) {
          m.x = (m.x + m.vx) % 1.04;
          m.y = (m.y + m.vy + Math.sin(now * 0.002 + m.ph) * 0.0002) % 0.88;
          ctx.save();
          ctx.translate(m.x * canvas.width, m.y * canvas.height);
          ctx.rotate(now * 0.001 + m.ph);
          ctx.fillStyle = m.ph % 2 === 0 ? "rgba(164, 134, 198, 0.58)" : "rgba(255, 242, 212, 0.65)";
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.6 * dpr, 1.8 * dpr, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.0001;
          p.vx *= 0.985;
          p.rot = (p.rot ?? 0) + (p.vrot ?? 0);
          p.life -= 0.013;
          if (p.life <= 0) return false;
          ctx.save();
          ctx.translate(p.x * canvas.width, p.y * canvas.height);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.life;
          if (p.kind === "feather") {
            ctx.fillStyle = "#dde2ec";
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 1.6 * dpr, p.r * 0.55 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === "lavender") {
            ctx.fillStyle = "#9c7cc4";
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 0.9 * dpr, p.r * 0.55 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = "#c84b42";
            ctx.beginPath();
            ctx.arc(0, 0, p.r * 0.65 * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          return true;
        });
      } else if (design === "penguin-slide") {
        const slider = penguinSliderRef.current;
        const stageRect = stageRef.current?.getBoundingClientRect();
        const rw = stageRect?.width || 390;
        const rh = stageRect?.height || 520;

        if (slider) {
          if (isOpen) {
            const dir = slideDirRef.current;
            let px = dir > 0 ? 0.55 : 0.45;
            let py = 0.76;
            let rot = 0;
            let scale = 1.04;
            const mode = slideModeRef.current;

            if (mode === "sliding") {
              const t = Math.min(1, (now - slideT0Ref.current) / 1150);
              const e = easeOutCubic(t);
              const startX = dir > 0 ? 0.14 : 0.86;
              const endX = dir > 0 ? 0.55 : 0.45;
              px = startX + (endX - startX) * e + Math.sin(t * Math.PI) * dir * 0.14;
              py = 0.58 + 0.18 * e + Math.sin(t * Math.PI * 1.15) * 0.055;
              rot = 16 * (1 - e) - 4 * Math.sin(t * Math.PI);
              scale = 0.76 + 0.28 * e;
              if (t < 0.85 && Math.random() < 0.78) {
                spawnBurst("penguin-slide", px, py, 3);
              }
              if (t >= 1) slideModeRef.current = "rest";
            } else {
              px = (dir > 0 ? 0.55 : 0.45) + Math.sin(now * 0.0022) * 0.015;
              py = 0.76 + Math.sin(now * 0.0036) * 0.009;
              rot = Math.sin(now * 0.0022) * 3.5;
            }
            slider.style.opacity = "1";
            slider.style.transform = `translate(${(px * rw - rw * 0.28).toFixed(1)}px, ${(py * rh - rw * 0.21).toFixed(1)}px) scaleX(${(dir * scale).toFixed(3)}) scaleY(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
          } else {
            slider.style.opacity = "0";
          }
        }

        for (const f of snowFlakes) {
          f.y = (f.y + f.vy) % 1.04;
          f.x = (f.x + Math.sin(now * 0.0014 + f.ph) * 0.0006 + 1) % 1;
          ctx.fillStyle = "rgba(255, 253, 250, 0.78)";
          ctx.beginPath();
          ctx.arc(f.x * canvas.width, f.y * canvas.height, f.r * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.00024;
          p.vx *= 0.98;
          p.life -= 0.018;
          if (p.life <= 0) return false;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.gold ? "#ffe494" : "#ffffff";
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          return true;
        });
      } else if (design === "hedgehog-hug") {
        if (isOpen) {
          for (const d of dandelionSeeds) {
            d.x = (d.x + d.vx + Math.sin(now * 0.0012 + d.ph) * 0.00025 + 1.08) % 1.08;
            d.y += d.vy;
            if (d.y < -0.06) {
              d.y = 0.62;
              d.x = (d.x + 0.27) % 1;
            }
            const rot = 0.25 + Math.sin(now * 0.0018 + d.ph) * 0.22;
            const alpha = 0.42 + 0.4 * (0.5 + 0.5 * Math.sin(now * 0.002 + d.ph));
            drawDandelionSeed(ctx, d.x * canvas.width, d.y * canvas.height, d.scale * dpr, rot, alpha);
          }
        }
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.0001;
          p.vx *= 0.985;
          p.rot = (p.rot ?? 0) + (p.vrot ?? 0);
          p.life -= 0.015;
          if (p.life <= 0) return false;
          if (p.kind === "dew") {
            drawSparkle(ctx, p.x * canvas.width, p.y * canvas.height, p.r * dpr, p.color ?? "#f2c85b", p.life, p.rot ?? 0);
          } else {
            ctx.save();
            ctx.translate(p.x * canvas.width, p.y * canvas.height);
            ctx.rotate(p.rot ?? 0);
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color ?? "#fffdf5";
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 1.35 * dpr, p.r * 0.52 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          return true;
        });
      } else if (design === "hamster-stash") {
        if (isOpen) {
          for (const m of hamsterMotes) {
            const a = 0.22 + 0.42 * (0.5 + 0.5 * Math.sin(now * 0.0024 + m.ph));
            const y = m.y + Math.sin(now * 0.0014 + m.ph) * 0.014;
            drawSparkle(
              ctx,
              m.x * canvas.width,
              y * canvas.height,
              m.r * 1.35 * dpr,
              m.ph % 2 < 1 ? "#f4bf59" : "#f5a0a8",
              a,
              now * 0.0008 + m.ph,
            );
          }
        }
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.00018;
          p.vx *= 0.985;
          p.rot = (p.rot ?? 0) + (p.vrot ?? 0);
          p.life -= 0.015;
          if (p.life <= 0) return false;
          if (p.kind === "sparkle") {
            drawSparkle(ctx, p.x * canvas.width, p.y * canvas.height, p.r * 1.25 * dpr, p.color ?? "#f4bf59", p.life, p.rot ?? 0);
          } else {
            ctx.save();
            ctx.translate(p.x * canvas.width, p.y * canvas.height);
            ctx.rotate(p.rot ?? 0);
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color ?? "#d94b54";
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 1.25 * dpr, p.r * 0.68 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          return true;
        });
      } else if (design === "snail-mail") {
        for (const m of snailDew) {
          const a = 0.24 + 0.56 * (0.5 + 0.5 * Math.sin(now * 0.0026 + m.ph));
          const x = m.x + Math.sin(now * 0.001 + m.ph) * 0.012;
          const y = m.y + Math.cos(now * 0.0013 + m.ph) * 0.01;
          drawSparkle(ctx, x * canvas.width, y * canvas.height, m.r * 1.45 * dpr, "#ffe382", a * (isOpen ? 0.95 : 0.72), m.ph);
        }
        burstsRef.current = burstsRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.0001;
          p.vx *= 0.985;
          p.rot = (p.rot ?? 0) + (p.vrot ?? 0);
          p.life -= 0.015;
          if (p.life <= 0) return false;
          if (p.kind === "dew") {
            drawSparkle(ctx, p.x * canvas.width, p.y * canvas.height, p.r * 1.35 * dpr, p.color ?? "#ffe382", p.life, p.rot ?? 0);
          } else {
            ctx.save();
            ctx.translate(p.x * canvas.width, p.y * canvas.height);
            ctx.rotate(p.rot ?? 0);
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color ?? "#fff8dc";
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 1.15 * dpr, p.r * 0.6 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          return true;
        });
      } else if (design === "honey-bear") {
        animFrame += 1;
        burstsRef.current = burstsRef.current.filter((m) => {
          m.x += m.vx + Math.sin(animFrame * 0.07 + m.r) * 0.0008;
          m.y += m.vy;
          m.life -= 0.0085;
          if (m.life <= 0) return false;
          ctx.save();
          ctx.globalAlpha = m.life;
          ctx.translate(m.x * canvas.width, m.y * canvas.height);
          if (m.kind === "honeyHeart") {
            const s = dpr;
            ctx.fillStyle = m.color ?? "#e89b35";
            ctx.beginPath();
            ctx.moveTo(0, 3.2 * s);
            ctx.bezierCurveTo(-5.5 * s, -2 * s, -5.5 * s, -7.5 * s, 0, -3.5 * s);
            ctx.bezierCurveTo(5.5 * s, -7.5 * s, 5.5 * s, -2 * s, 0, 3.2 * s);
            ctx.fill();
          } else {
            ctx.fillStyle = m.color ?? "#f4b942";
            ctx.beginPath();
            ctx.arc(0, 0, m.r * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          return true;
        });
        const beeBoost = isOpen || honeyWigglingRef.current ? 1.35 : 1;
        const yLift = isOpen ? -0.1 : 0;
        for (const b of meadowBees) {
          b.t += b.spd * beeBoost;
          const bx = (b.cx + Math.cos(b.t) * b.rx) * canvas.width;
          const by = (b.cy + yLift + Math.sin(b.t * 2) * b.ry) * canvas.height;
          ctx.save();
          ctx.translate(bx, by);
          const flap = Math.sin(animFrame * 0.85) * 2.5 * dpr;
          ctx.fillStyle = "rgba(255, 255, 255, 0.84)";
          ctx.beginPath();
          ctx.ellipse(-2 * dpr, -3.5 * dpr + flap * 0.25, 4.2 * dpr, 2.3 * dpr, -0.35, 0, Math.PI * 2);
          ctx.ellipse(2 * dpr, -3.5 * dpr - flap * 0.25, 4.2 * dpr, 2.3 * dpr, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#e5a62e";
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.2 * dpr, 3.6 * dpr, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#3a281a";
          ctx.fillRect(-1.3 * dpr, -3.2 * dpr, 1.7 * dpr, 6.4 * dpr);
          ctx.restore();
        }
      } else if (design === "acorn-squirrel") {
        animFrame += 1;
        if (animFrame % 120 === 0 && burstsRef.current.length < 16) {
          burstsRef.current.push({
            x: 0.15 + Math.random() * 0.7,
            y: -0.02,
            vx: (Math.random() - 0.5) * 0.0014,
            vy: 0.001 + Math.random() * 0.0008,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.04,
            r: 5.5 + Math.random() * 3.5,
            color: autumnLeafPalette[Math.floor(Math.random() * autumnLeafPalette.length)],
            life: 0.85,
            kind: "leafAmbient",
          });
        }
        burstsRef.current = burstsRef.current.filter((l) => {
          const isAmbient = l.kind === "leafAmbient";
          l.vy += isAmbient ? 0.000004 : 0.00011;
          l.vx *= 0.99;
          l.x += l.vx + Math.sin(animFrame * 0.055 + l.r) * 0.0014;
          l.y += l.vy;
          l.rot = (l.rot ?? 0) + (l.vrot ?? 0);
          if (!isAmbient) l.life -= 0.007;
          if (l.y > 1.05 || l.life <= 0) return false;
          ctx.save();
          ctx.translate(l.x * canvas.width, l.y * canvas.height);
          ctx.rotate(l.rot);
          ctx.globalAlpha = l.life;
          ctx.fillStyle = l.color ?? "#c97b3a";
          ctx.beginPath();
          ctx.ellipse(0, 0, l.r * dpr, l.r * 0.48 * dpr, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(72, 38, 18, 0.35)";
          ctx.lineWidth = 0.8 * dpr;
          ctx.beginPath();
          ctx.moveTo(-l.r * 0.8 * dpr, 0);
          ctx.lineTo(l.r * 0.8 * dpr, 0);
          ctx.stroke();
          ctx.restore();
          return true;
        });
      } else if (design === "daisy-duckling") {
        burstsRef.current = burstsRef.current.filter((d) => {
          const isPetal = d.kind === "daisyPetal";
          d.vy += isPetal ? 0.000072 : 0.00023;
          d.x += d.vx;
          d.y += d.vy;
          d.rot = (d.rot ?? 0) + (d.vrot ?? 0);
          d.life -= isPetal ? 0.0075 : 0.013;
          if (d.life <= 0) return false;
          ctx.save();
          ctx.translate(d.x * canvas.width, d.y * canvas.height);
          ctx.rotate(d.rot);
          ctx.globalAlpha = d.life;
          if (isPetal) {
            ctx.fillStyle = "#fffdf9";
            ctx.beginPath();
            ctx.ellipse(0, 0, d.r * 1.45 * dpr, d.r * 0.55 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = "rgba(218, 245, 252, 0.94)";
            ctx.beginPath();
            ctx.arc(0, 0, d.r * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          return true;
        });
      }

      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [design, spawnBurst]);

  // Position flying pigeon / belly-sliding penguin cleanly even when reduced-motion disables rAF
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) return;
    const stageRect = stageRef.current?.getBoundingClientRect();
    const rw = stageRect?.width || 390;
    const rh = stageRect?.height || 520;
    if (design === "pigeon-post" && pigeonFlyerRef.current) {
      pigeonFlyerRef.current.style.opacity = opened ? "1" : "0";
      pigeonFlyerRef.current.style.transform = `translate(${(0.52 * rw - rw * 0.23).toFixed(1)}px, ${(0.24 * rh - rw * 0.23).toFixed(1)}px) scale(0.86) rotate(-6deg)`;
    }
    if (design === "penguin-slide" && penguinSliderRef.current) {
      penguinSliderRef.current.style.opacity = opened ? "1" : "0";
      penguinSliderRef.current.style.transform = `translate(${(0.55 * rw - rw * 0.28).toFixed(1)}px, ${(0.76 * rh - rw * 0.21).toFixed(1)}px) scale(1.04)`;
    }
  }, [design, opened]);

  const popHamsterOpen = useCallback(() => {
    if (hamsterTimerRef.current) {
      window.clearTimeout(hamsterTimerRef.current);
      hamsterTimerRef.current = null;
    }
    hamsterPointerHandledRef.current = false;
    setHamsterSquishing(false);
    hasInteracted.current = true;
    setOpened(true);
    triggerPlayPulse(520);
    spawnBurst("hamster-stash", 0.38, 0.5, 18);
    spawnBurst("hamster-stash", 0.61, 0.5, 18);
  }, [spawnBurst, triggerPlayPulse]);

  const handleOpen = useCallback((e?: MouseEvent<HTMLButtonElement>) => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (design === "honey-bear") {
      if (openedRef.current || honeyWigglingRef.current) return;
      hasInteracted.current = true;
      if (reduced) {
        setOpened(true);
        return;
      }
      setHoneyWiggling(true);
      spawnBurst("honey-bear", 0.55, 0.52, 28);
      if (honeyTimerRef.current) window.clearTimeout(honeyTimerRef.current);
      honeyTimerRef.current = window.setTimeout(() => {
        honeyTimerRef.current = null;
        setHoneyWiggling(false);
        setOpened(true);
      }, 920);
      return;
    }

    if (design === "acorn-squirrel") {
      if (openedRef.current || squirrelHoppingRef.current) return;
      hasInteracted.current = true;
      if (reduced) {
        setOpened(true);
        return;
      }
      setSquirrelHopping(true);
      spawnBurst("acorn-squirrel", 0.52, 0.42, 24);
      if (squirrelTimerRef.current) window.clearTimeout(squirrelTimerRef.current);
      squirrelTimerRef.current = window.setTimeout(() => {
        squirrelTimerRef.current = null;
        setSquirrelHopping(false);
        setOpened(true);
      }, 900);
      return;
    }

    if (design === "daisy-duckling") {
      if (openedRef.current || ducklingSplashingRef.current) return;
      hasInteracted.current = true;
      if (reduced) {
        setOpened(true);
        return;
      }
      let rx = 50;
      let ry = 64;
      if (e && e.detail > 0 && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          rx = Math.max(22, Math.min(78, ((e.clientX - rect.left) / rect.width) * 100));
          ry = Math.max(54, Math.min(76, ((e.clientY - rect.top) / rect.height) * 100));
        }
      }
      setDucklingSplashing(true);
      setDuckRippleWave((prev) => ({ id: (prev?.id ?? 0) + 1, x: rx, y: ry }));
      spawnBurst("daisy-duckling", 0.5, 0.58, 32);
      if (ducklingTimerRef.current) window.clearTimeout(ducklingTimerRef.current);
      ducklingTimerRef.current = window.setTimeout(() => {
        ducklingTimerRef.current = null;
        setDucklingSplashing(false);
        setOpened(true);
      }, 940);
      return;
    }

    if (design === "hedgehog-hug") {
      if (openedRef.current || hedgehogWakingRef.current) return;
      hasInteracted.current = true;
      if (reduced) {
        setOpened(true);
        return;
      }
      setHedgehogWaking(true);
      spawnBurst("hedgehog-hug", 0.5, 0.54, 24);
      if (hedgehogTimerRef.current) window.clearTimeout(hedgehogTimerRef.current);
      hedgehogTimerRef.current = window.setTimeout(() => {
        hedgehogTimerRef.current = null;
        setHedgehogWaking(false);
        setOpened(true);
        spawnBurst("hedgehog-hug", 0.5, 0.34, 16);
      }, 380);
      return;
    }

    if (design === "hamster-stash") {
      if (openedRef.current || hamsterPointerHandledRef.current) return;
      if (reduced) {
        popHamsterOpen();
        return;
      }
      setHamsterSquishing(true);
      if (hamsterTimerRef.current) window.clearTimeout(hamsterTimerRef.current);
      hamsterTimerRef.current = window.setTimeout(() => popHamsterOpen(), 210);
      return;
    }

    if (design === "snail-mail") {
      if (openedRef.current) return;
      hasInteracted.current = true;
      const next = snailStepRef.current + 1;
      if (next === 1) {
        setSnailStep(1);
        spawnBurst("snail-mail", 0.48, 0.78, 16);
      } else if (next === 2) {
        setSnailStep(2);
        spawnBurst("snail-mail", 0.62, 0.71, 18);
      } else {
        setSnailStep(3);
        setOpened(true);
        spawnBurst("snail-mail", 0.75, 0.45, 28);
      }
      return;
    }

    hasInteracted.current = true;
    setOpened(true);

    if (design === "peek-a-boo-cat") {
      spawnBurst("peek-a-boo-cat", 0.5, 0.42, 28);
    } else if (design === "otters-pearl") {
      spawnBurst("otters-pearl", 0.5, 0.44, 28);
    } else if (design === "teacup-red-panda") {
      setPandaDragging(false);
      setPandaPull(0);
    } else if (design === "shiba-mailman") {
      setShibaPetting(true);
      if (shibaTimerRef.current) window.clearTimeout(shibaTimerRef.current);
      shibaTimerRef.current = window.setTimeout(() => setShibaPetting(false), 450);
      spawnBurst("shiba-mailman", 0.5, 0.26, 16);
    } else if (design === "lily-pad-frog") {
      window.setTimeout(() => {
        triggerPlayPulse(560);
        spawnBurst("lily-pad-frog", 0.48, 0.85, 2);
      }, 200);
    } else if (design === "capybara-onsen") {
      setYuzuTumbling(false);
      setYuzuCount(1);
      stackVelRef.current += 4.5;
      spawnBurst("capybara-onsen", 0.52, 0.24, 14);
    } else if (design === "baker-bunny") {
      spawnBurst("baker-bunny", 0.63, 0.48, 32);
    } else if (design === "pigeon-post") {
      pigeonModeRef.current = "takeoff";
      pigeonT0Ref.current = performance.now();
      pigeonDirRef.current = 1;
      spawnBurst("pigeon-post", 0.42, 0.71, 26);
    } else if (design === "penguin-slide") {
      slideDirRef.current = 1;
      slideModeRef.current = "sliding";
      slideT0Ref.current = performance.now();
      spawnBurst("penguin-slide", 0.25, 0.7, 18);
    }
  }, [design, popHamsterOpen, spawnBurst, triggerPlayPulse]);

  const handleClose = useCallback(() => {
    hasInteracted.current = true;
    if (hedgehogTimerRef.current) {
      window.clearTimeout(hedgehogTimerRef.current);
      hedgehogTimerRef.current = null;
    }
    if (hamsterTimerRef.current) {
      window.clearTimeout(hamsterTimerRef.current);
      hamsterTimerRef.current = null;
    }
    if (honeyTimerRef.current) {
      window.clearTimeout(honeyTimerRef.current);
      honeyTimerRef.current = null;
    }
    if (squirrelTimerRef.current) {
      window.clearTimeout(squirrelTimerRef.current);
      squirrelTimerRef.current = null;
    }
    if (ducklingTimerRef.current) {
      window.clearTimeout(ducklingTimerRef.current);
      ducklingTimerRef.current = null;
    }
    hamsterPointerHandledRef.current = false;
    burstsRef.current = [];
    setOpened(false);
    setPlayAnim(false);
    setShibaPetting(false);
    setPandaDragging(false);
    setPandaPull(0);
    setYuzuCount(0);
    setYuzuTumbling(false);
    setHedgehogWaking(false);
    setHamsterSquishing(false);
    setSnailStep(0);
    setHoneyWiggling(false);
    setSquirrelHopping(false);
    setDucklingSplashing(false);
    setDuckRippleWave(null);
    pigeonModeRef.current = "perched";
    slideModeRef.current = "standing";
    shibaRubDistRef.current = 0;
    shibaLastXRef.current = null;
  }, []);

  const handleStageReplayTap = useCallback((e?: MouseEvent<HTMLDivElement>) => {
    if (!opened) return;
    if (design === "peek-a-boo-cat") {
      triggerPlayPulse(440);
      spawnBurst("peek-a-boo-cat", 0.5, 0.62, 16);
    } else if (design === "otters-pearl") {
      triggerPlayPulse(580);
      spawnBurst("otters-pearl", 0.5, 0.36, 18);
    } else if (design === "teacup-red-panda") {
      triggerPlayPulse(340);
    } else if (design === "shiba-mailman") {
      setShibaPetting(true);
      if (shibaTimerRef.current) window.clearTimeout(shibaTimerRef.current);
      shibaTimerRef.current = window.setTimeout(() => setShibaPetting(false), 450);
      triggerPlayPulse(460);
      spawnBurst("shiba-mailman", 0.5, 0.26, 8);
    } else if (design === "lily-pad-frog") {
      triggerPlayPulse(560);
      spawnBurst("lily-pad-frog", 0.48, 0.85, 2);
    } else if (design === "capybara-onsen") {
      if (yuzuTumbling) return;
      if (yuzuCountRef.current < 2) {
        const next = yuzuCountRef.current + 1;
        setYuzuCount(next);
        stackVelRef.current += (next % 2 === 0 ? -1 : 1) * 4.5;
        spawnBurst("capybara-onsen", 0.52, 0.24 - (next - 1) * 0.08, 14);
      } else {
        setYuzuTumbling(true);
        window.setTimeout(() => spawnBurst("capybara-onsen", 0.32, 0.72, 24), 440);
        window.setTimeout(() => spawnBurst("capybara-onsen", 0.74, 0.72, 24), 480);
        if (tumbleTimerRef.current) window.clearTimeout(tumbleTimerRef.current);
        tumbleTimerRef.current = window.setTimeout(() => {
          setYuzuCount(0);
          setYuzuTumbling(false);
        }, 760);
      }
    } else if (design === "baker-bunny") {
      spawnBurst("baker-bunny", 0.32, 0.56, 22);
    } else if (design === "pigeon-post") {
      pigeonModeRef.current = "flyby";
      pigeonT0Ref.current = performance.now();
      pigeonDirRef.current = -pigeonDirRef.current;
      spawnBurst("pigeon-post", 0.5, 0.28, 16);
    } else if (design === "penguin-slide") {
      slideDirRef.current = -slideDirRef.current;
      slideModeRef.current = "sliding";
      slideT0Ref.current = performance.now();
      spawnBurst("penguin-slide", slideDirRef.current > 0 ? 0.25 : 0.75, 0.7, 18);
    } else if (design === "hedgehog-hug") {
      triggerPlayPulse(480);
      spawnBurst("hedgehog-hug", 0.5, 0.34, 18);
    } else if (design === "hamster-stash") {
      triggerPlayPulse(520);
      spawnBurst("hamster-stash", 0.38, 0.31, 14);
      spawnBurst("hamster-stash", 0.61, 0.31, 14);
    } else if (design === "snail-mail") {
      triggerPlayPulse(520);
      spawnBurst("snail-mail", 0.56, 0.72, 12);
      spawnBurst("snail-mail", 0.75, 0.45, 18);
    } else if (design === "honey-bear") {
      triggerPlayPulse(860);
      spawnBurst("honey-bear", 0.55, 0.38, 22);
    } else if (design === "acorn-squirrel") {
      triggerPlayPulse(820);
      spawnBurst("acorn-squirrel", 0.52, 0.32, 18);
    } else if (design === "daisy-duckling") {
      let rx = 50;
      let ry = 46;
      if (e && e.detail > 0 && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          rx = Math.max(22, Math.min(78, ((e.clientX - rect.left) / rect.width) * 100));
          ry = Math.max(36, Math.min(54, ((e.clientY - rect.top) / rect.height) * 100));
        }
      }
      triggerPlayPulse(860);
      setDuckRippleWave((prev) => ({ id: (prev?.id ?? 0) + 1, x: rx, y: ry }));
      spawnBurst("daisy-duckling", 0.5, 0.44, 24);
    }
  }, [design, opened, spawnBurst, triggerPlayPulse, yuzuTumbling]);

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (design === "penguin-slide") {
      penguinSwipeXRef.current = e.clientX;
      return;
    }
    if (design === "hamster-stash" && !openedRef.current) {
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      hamsterPointerHandledRef.current = true;
      if (reduced) {
        popHamsterOpen();
        return;
      }
      setHamsterSquishing(true);
      if (hamsterTimerRef.current) window.clearTimeout(hamsterTimerRef.current);
      hamsterTimerRef.current = window.setTimeout(() => popHamsterOpen(), 420);
      return;
    }
    if (design !== "teacup-red-panda" || opened) return;
    setPandaDragging(true);
    dragStartYRef.current = e.clientY;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (design === "teacup-red-panda" && pandaDraggingRef.current && !openedRef.current) {
      const dy = Math.max(0, e.clientY - dragStartYRef.current);
      const nextPull = Math.min(1, dy / 68);
      setPandaPull(nextPull);
      if (dy > 50) {
        setPandaDragging(false);
        handleOpen();
      }
      return;
    }

    if (design === "shiba-mailman" && stageRef.current) {
      const r = stageRef.current.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = (e.clientY - r.top) / Math.max(1, r.height);
      if (ny < 0.58 && nx > 0.22 && nx < 0.78) {
        if (shibaLastXRef.current !== null) {
          const d = Math.abs(e.clientX - shibaLastXRef.current);
          if (d > 4) {
            shibaRubDistRef.current += d;
            if (Math.random() < 0.32) {
              setShibaPetting(true);
              if (shibaTimerRef.current) window.clearTimeout(shibaTimerRef.current);
              shibaTimerRef.current = window.setTimeout(() => setShibaPetting(false), 450);
              if (!openedRef.current && shibaRubDistRef.current > 90) {
                handleOpen();
              } else {
                spawnBurst("shiba-mailman", nx, ny, 3);
              }
            }
          }
        }
        shibaLastXRef.current = e.clientX;
      }
      return;
    }

    if (design === "capybara-onsen" && stageRef.current) {
      const r = stageRef.current.getBoundingClientRect();
      targetTiltRef.current =
        ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * (8 + yuzuCountRef.current * 6);
    }
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    if (design === "penguin-slide" && penguinSwipeXRef.current !== null) {
      const dx = e.clientX - penguinSwipeXRef.current;
      penguinSwipeXRef.current = null;
      if (Math.abs(dx) > 22) {
        const nextDir = dx > 0 ? 1 : -1;
        slideDirRef.current = nextDir;
        slideModeRef.current = "sliding";
        slideT0Ref.current = performance.now();
        if (!openedRef.current) {
          hasInteracted.current = true;
          setOpened(true);
        }
        spawnBurst("penguin-slide", nextDir > 0 ? 0.25 : 0.75, 0.7, 18);
      }
      return;
    }
    if (design === "hamster-stash" && hamsterSquishingRef.current && !openedRef.current) {
      if (hamsterTimerRef.current) window.clearTimeout(hamsterTimerRef.current);
      hamsterTimerRef.current = window.setTimeout(() => popHamsterOpen(), 150);
      return;
    }
    if (design !== "teacup-red-panda" || !pandaDraggingRef.current) return;
    setPandaDragging(false);
    if (!openedRef.current) {
      if (e.clientY - dragStartYRef.current < 10) {
        setPandaPull(1);
        window.setTimeout(() => handleOpen(), 180);
      } else {
        setPandaPull(0);
      }
    }
  }

  function handlePointerCancel() {
    if (design === "hamster-stash" && hamsterSquishingRef.current && !openedRef.current) {
      if (hamsterTimerRef.current) {
        window.clearTimeout(hamsterTimerRef.current);
        hamsterTimerRef.current = null;
      }
      hamsterPointerHandledRef.current = false;
      setHamsterSquishing(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === "Escape" && opened) {
      e.preventDefault();
      handleClose();
    }
  }

  const playStateClass =
    playAnim && design === "peek-a-boo-cat"
      ? styles.catBooped
      : playAnim && design === "otters-pearl"
        ? styles.otterTickled
        : playAnim && design === "teacup-red-panda"
          ? styles.pandaPerked
          : playAnim && design === "shiba-mailman"
            ? styles.shibaHop
            : playAnim && design === "lily-pad-frog"
              ? styles.frogHopping
              : playAnim && design === "hedgehog-hug"
                ? styles.hedgehogHugBounce
                : playAnim && design === "hamster-stash"
                  ? styles.hamsterPop
                  : playAnim && design === "snail-mail"
                    ? styles.snailMailboxPulse
                    : playAnim && design === "honey-bear"
                      ? styles.honeyWiggling
                      : playAnim && design === "acorn-squirrel"
                        ? styles.squirrelHopping
                        : playAnim && design === "daisy-duckling"
                          ? styles.ducklingSplashing
                          : "";

  const stageClassName = [
    styles.sceneStage,
    STAGE_CLASS[design],
    opened ? styles.open : "",
    playStateClass,
    design === "shiba-mailman" && shibaPetting ? styles.shibaPetting : "",
    design === "teacup-red-panda" && pandaDragging ? styles.pandaDragging : "",
    design === "hedgehog-hug" && hedgehogWaking ? styles.hedgehogWaking : "",
    design === "hamster-stash" && hamsterSquishing ? styles.hamsterSquishing : "",
    design === "snail-mail" && snailStep === 1 ? styles.snailStep1 : "",
    design === "snail-mail" && snailStep === 2 ? styles.snailStep2 : "",
    design === "honey-bear" && honeyWiggling ? styles.honeyWiggling : "",
    design === "acorn-squirrel" && squirrelHopping ? styles.squirrelHopping : "",
    design === "daisy-duckling" && ducklingSplashing ? styles.ducklingSplashing : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main
      className={`${styles.root} ${ROOT_CLASS[design]}`}
      aria-label={label.card}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={stageRef}
        className={stageClassName}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        {design === "peek-a-boo-cat" && (
          <div className={styles.catScene} aria-hidden="true">
            <Image
              src={ANIMAL_SPRITE_SRCS.peekABooCatWall}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <Image
              src={ANIMAL_SPRITE_SRCS.peekABooCatLid}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.catLid}`}
              priority
              unoptimized
            />
          </div>
        )}

        {design === "otters-pearl" && (
          <>
            <Image
              src={ANIMAL_SPRITE_SRCS.ottersPearlWater}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <div className={styles.otterFloat} aria-hidden="true">
              <Image
                src={ANIMAL_SPRITE_SRCS.ottersPearlOtter}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={styles.stageImg}
                priority
                unoptimized
              />
              <span className={styles.otterShellGlow} />
            </div>
          </>
        )}

        {design === "teacup-red-panda" && (
          <div className={styles.pandaWorld} aria-hidden="true">
            <Image
              src={ANIMAL_SPRITE_SRCS.teacupRedPandaBg}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <Image
              src={ANIMAL_SPRITE_SRCS.teacupRedPandaTail}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.pandaTail}`}
              priority
              unoptimized
            />
            <Image
              src={ANIMAL_SPRITE_SRCS.teacupRedPandaHead}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.pandaHead}`}
              style={!opened && pandaPull > 0 ? { transform: `translateY(${6 - pandaPull * 10}%)` } : undefined}
              priority
              unoptimized
            />
            <Image
              src={ANIMAL_SPRITE_SRCS.teacupRedPandaCup}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.pandaCup}`}
              priority
              unoptimized
            />
            <div
              className={styles.pandaTagDrag}
              style={
                !opened && pandaPull > 0
                  ? { transform: `translateY(${pandaPull * 40}px) rotate(${-pandaPull * 14}deg)` }
                  : undefined
              }
            >
              <Image
                src={ANIMAL_SPRITE_SRCS.teacupRedPandaTag}
                alt=""
                fill
                sizes="120px"
                className={styles.pandaTagImg}
                unoptimized
              />
              <span className={styles.pandaTagName}>
                {note.recipientName}
              </span>
            </div>
          </div>
        )}

        {design === "shiba-mailman" && (
          <div className={styles.shibaWorld} aria-hidden="true">
            <Image
              src={ANIMAL_SPRITE_SRCS.shibaMailmanTail}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.shibaTail}`}
              priority
              unoptimized
            />
            <Image
              src={ANIMAL_SPRITE_SRCS.shibaMailmanBody}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.shibaBody}`}
              priority
              unoptimized
            />
            <span className={styles.shibaBowGlow} />
          </div>
        )}

        {design === "lily-pad-frog" && (
          <>
            <div className={styles.frogScene} aria-hidden="true">
              <Image
                src={ANIMAL_ARTWORK_SRCS["lily-pad-frog"]}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={styles.stageImg}
                priority
                unoptimized
              />
            </div>
            <div className={styles.frogSunbeam} aria-hidden="true" />
            <svg className={styles.frogRainbow} viewBox="0 0 400 180" fill="none" aria-hidden="true" focusable="false">
              <path d="M20 175 A 185 160 0 0 1 380 175" stroke="rgba(244,162,158,0.48)" strokeWidth="11" strokeLinecap="round" />
              <path d="M32 175 A 173 148 0 0 1 368 175" stroke="rgba(250,214,142,0.48)" strokeWidth="11" strokeLinecap="round" />
              <path d="M44 175 A 161 136 0 0 1 356 175" stroke="rgba(166,216,184,0.45)" strokeWidth="11" strokeLinecap="round" />
              <path d="M56 175 A 149 124 0 0 1 344 175" stroke="rgba(164,198,232,0.42)" strokeWidth="10" strokeLinecap="round" />
            </svg>
          </>
        )}

        {design === "capybara-onsen" && (
          <>
            <Image
              src={ANIMAL_ARTWORK_SRCS["capybara-onsen"]}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <div className={styles.capyLanternGlow} aria-hidden="true" />
            <div ref={yuzuRootRef} className={styles.yuzuStackRoot} aria-hidden="true">
              {Array.from({ length: yuzuCount }, (_, idx) => {
                const scale = 0.92 - idx * 0.08;
                const yOff = -(idx + 1) * 44;
                const dir = idx % 2 === 0 ? 1 : -1;
                const transform = yuzuTumbling
                  ? `translate(${dir * 130}px, 210px) rotate(${dir * 165}deg) scale(0.75)`
                  : `translate(-50%, ${yOff}px) scale(${scale}) rotate(${idx % 2 === 0 ? 6 : -7}deg)`;
                return (
                  <div
                    key={idx}
                    className={`${styles.stackedYuzu} ${yuzuTumbling ? styles.stackedYuzuTumble : ""}`}
                    style={{ transform }}
                  >
                    <Image
                      src={ANIMAL_SPRITE_SRCS.capybaraOnsenYuzu}
                      alt=""
                      fill
                      sizes="64px"
                      style={{ objectFit: "contain" }}
                      unoptimized
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}

        {design === "baker-bunny" && (
          <>
            <Image
              src={ANIMAL_SPRITE_SRCS.bakerBunnyHearth}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <div className={styles.bunnyHearthGlow} aria-hidden="true" />
            <div className={styles.bunnyDoorWrap} aria-hidden="true">
              <Image
                src={ANIMAL_SPRITE_SRCS.bakerBunnyDoorLeft}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={`${styles.stageImg} ${styles.bunnyDoorLeft}`}
                priority
                unoptimized
              />
              <Image
                src={ANIMAL_SPRITE_SRCS.bakerBunnyDoorRight}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={`${styles.stageImg} ${styles.bunnyDoorRight}`}
                priority
                unoptimized
              />
            </div>
          </>
        )}

        {design === "pigeon-post" && (
          <>
            <Image
              src={ANIMAL_SPRITE_SRCS.pigeonPostBg}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <Image
              src={ANIMAL_ARTWORK_SRCS["pigeon-post"]}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.pigeonPerched}`}
              priority
              unoptimized
            />
            <span className={styles.pigeonSealGlint} aria-hidden="true" />
            <div ref={pigeonFlyerRef} className={styles.pigeonFlyer} aria-hidden="true">
              <Image
                src={ANIMAL_SPRITE_SRCS.pigeonPostFlying}
                alt=""
                fill
                sizes="(max-width: 600px) 50vw, 35vh"
                className={styles.pigeonFlyerImg}
                priority
                unoptimized
              />
            </div>
          </>
        )}

        {design === "penguin-slide" && (
          <>
            <Image
              src={ANIMAL_SPRITE_SRCS.penguinSlideBg}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <Image
              src={ANIMAL_ARTWORK_SRCS["penguin-slide"]}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.penguinStanding}`}
              priority
              unoptimized
            />
            <div ref={penguinSliderRef} className={styles.penguinSlider} aria-hidden="true">
              <Image
                src={ANIMAL_SPRITE_SRCS.penguinSlideSliding}
                alt=""
                fill
                sizes="(max-width: 600px) 60vw, 45vh"
                className={styles.penguinSliderImg}
                priority
                unoptimized
              />
            </div>
          </>
        )}

        {design === "hedgehog-hug" && (
          <>
            <div className={styles.hedgehogSleepWrap} aria-hidden="true">
              <Image
                src={ANIMAL_ARTWORK_SRCS["hedgehog-hug"]}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={styles.stageImg}
                priority
                unoptimized
              />
            </div>
            <div className={styles.hedgehogAwakeWrap} aria-hidden="true">
              <Image
                src={ANIMAL_SPRITE_SRCS.hedgehogHugAwake}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={styles.stageImg}
                priority
                unoptimized
              />
            </div>
          </>
        )}

        {design === "hamster-stash" && (
          <div className={styles.hamsterScene} aria-hidden="true">
            <Image
              src={ANIMAL_ARTWORK_SRCS["hamster-stash"]}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={styles.stageImg}
              priority
              unoptimized
            />
            <span className={`${styles.hamsterBlush} ${styles.hamsterBlushLeft}`} />
            <span className={`${styles.hamsterBlush} ${styles.hamsterBlushRight}`} />
          </div>
        )}

        {design === "snail-mail" && (
          <>
            <div className={styles.snailScene} aria-hidden="true">
              <Image
                src={ANIMAL_ARTWORK_SRCS["snail-mail"]}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={styles.stageImg}
                priority
                unoptimized
              />
            </div>
            <span className={styles.snailMailboxGlow} aria-hidden="true" />
            <div className={styles.snailPips} aria-hidden="true">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`${styles.snailPip} ${snailStep >= step ? styles.snailPipLit : ""}`}
                />
              ))}
            </div>
            <svg
              className={styles.snailEnvelope}
              viewBox="0 0 64 48"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <rect x="3" y="4" width="58" height="40" rx="4" fill="#fbf5e4" stroke="#8f7454" strokeWidth="2" />
              <path d="M5 6 L32 27 L59 6" stroke="#9e8260" strokeWidth="2" strokeLinejoin="round" fill="#f3e8ce" />
              <path d="M5 42 L24 23 M59 42 L40 23" stroke="#b69c78" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="32" cy="25" r="6" fill="#b93e38" stroke="#8b2824" strokeWidth="1.2" />
              <circle cx="30.5" cy="23.5" r="1.8" fill="rgba(255, 224, 214, 0.55)" />
            </svg>
          </>
        )}

        {design === "honey-bear" && (
          <div className={styles.honeyMover} aria-hidden="true">
            <Image
              src={ANIMAL_ARTWORK_SRCS["honey-bear"]}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.honeyArt}`}
              priority
              unoptimized
            />
            <span className={styles.honeyGlow} />
            <span className={`${styles.honeyBlush} ${styles.honeyBlushLeft}`} />
            <span className={`${styles.honeyBlush} ${styles.honeyBlushRight}`} />
          </div>
        )}

        {design === "acorn-squirrel" && (
          <div className={styles.squirrelMover} aria-hidden="true">
            <Image
              src={ANIMAL_ARTWORK_SRCS["acorn-squirrel"]}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 75vh"
              className={`${styles.stageImg} ${styles.squirrelArt}`}
              priority
              unoptimized
            />
          </div>
        )}

        {design === "daisy-duckling" && (
          <>
            <div className={styles.ducklingMover} aria-hidden="true">
              <Image
                src={ANIMAL_ARTWORK_SRCS["daisy-duckling"]}
                alt=""
                fill
                sizes="(max-width: 600px) 100vw, 75vh"
                className={`${styles.stageImg} ${styles.ducklingArt}`}
                priority
                unoptimized
              />
            </div>
            {duckRippleWave && (
              <>
                <span
                  key={`${duckRippleWave.id}-0`}
                  className={`${styles.duckRipple} ${styles.duckRippleGo}`}
                  style={{ left: `${duckRippleWave.x}%`, top: `${duckRippleWave.y}%`, animationDelay: "0ms" }}
                  aria-hidden="true"
                />
                <span
                  key={`${duckRippleWave.id}-1`}
                  className={`${styles.duckRipple} ${styles.duckRippleGo}`}
                  style={{ left: "50%", top: `${Math.max(40, duckRippleWave.y - 1)}%`, animationDelay: "170ms" }}
                  aria-hidden="true"
                />
                <span
                  key={`${duckRippleWave.id}-2`}
                  className={`${styles.duckRipple} ${styles.duckRippleGo}`}
                  style={{ left: "56%", top: `${Math.max(40, duckRippleWave.y - 1)}%`, animationDelay: "340ms" }}
                  aria-hidden="true"
                />
              </>
            )}
          </>
        )}

        <span className={`${styles.coverHeader} ${HEADER_CLASS[design]}`} aria-hidden="true">
          {coverTitle}
        </span>

        <canvas ref={canvasRef} className={styles.fxCanvas} aria-hidden="true" />

        {opened && <div className={styles.playTapArea} onClick={handleStageReplayTap} aria-hidden="true" />}

        <button
          ref={openBtnRef}
          type="button"
          className={styles.sceneOpenBtn}
          aria-label={label.open}
          aria-expanded={opened}
          disabled={opened}
          onClick={handleOpen}
        />

        {PILL_CLASS[design] && (
          <span className={`${styles.coverPill} ${PILL_CLASS[design]}`} aria-hidden="true">
            {note.recipientName}
          </span>
        )}

        <section
          className={`${styles.noteCard} ${NOTE_CLASS[design]}`}
          aria-hidden={!opened}
          inert={!opened}
          style={cardTextStyle(note.textSize)}
        >
          <button
            type="button"
            className={styles.closeDisc}
            aria-label={label.close}
            disabled={!opened}
            onClick={handleClose}
          >
            ✕
          </button>
          <article
            ref={noteRef}
            className={styles.scrollNote}
            data-card-text-region=""
            tabIndex={opened ? -1 : undefined}
          >
            <h1 className={styles.noteHeading}>{note.recipientName}</h1>
            <p className={styles.bodyCopy}>{note.message}</p>
            <p className={styles.signature}>{note.senderName}</p>
          </article>
        </section>

        <div className={styles.paperGrain} aria-hidden="true" />
      </div>

      <span className={styles.srOnly} role="status" aria-live="polite">
        {opened
          ? label.status
          : design === "snail-mail" && snailStep > 0
            ? `Stepping stone ${snailStep} of 3 tapped.`
            : ""}
      </span>
    </main>
  );
}
