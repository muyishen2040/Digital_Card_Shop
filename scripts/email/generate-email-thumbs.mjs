#!/usr/bin/env node
/**
 * Generates lightweight, email-client-compatible JPEG thumbnails (240x320) for
 * every published Little Moments card under `public/email/cards/<slug>.jpg`.
 *
 * Uses pure JPEG (universal support in Gmail, Apple Mail, iOS Mail, Outlook, Yahoo).
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const PUBLIC_CARDS = path.join(ROOT, "public", "cards");
const OUT_DIR = path.join(ROOT, "public", "email", "cards");

const CARD_SLUGS = [
  // General (13)
  "little-sunshine",
  "same-sky",
  "paper-lantern",
  "heres-to-you",
  "raise-a-glass",
  "sunlit-shutters",
  "firefly-jar",
  "rainy-window",
  "paper-boat",
  "brass-compass",
  "between-the-pages",
  "morning-pour",
  "sun-prism",
  "paper-plane",
  "dandelion-wish",
  "little-sprout",
  // Birthday (19)
  "make-a-wish",
  "velvet-encore",
  "birthday-bloom",
  "golden-parcel",
  "another-orbit",
  "birthday-record",
  "patisserie-box",
  "birthday-sparkler",
  "instant-keepsake",
  "festive-cracker",
  "music-box",
  "wish-balloons",
  "starlight-globe",
  "birthday-pinata",
  "cake-ribbon-pull",
  "lucky-year-ticket",
  "birthday-capsule",
  "cherry-on-top",
  "birthday-fireworks",
  // Cute Animals (15)
  "peek-a-boo-cat",
  "otters-pearl",
  "teacup-red-panda",
  "shiba-mailman",
  "lily-pad-frog",
  "capybara-onsen",
  "baker-bunny",
  "pigeon-post",
  "penguin-slide",
  "hedgehog-hug",
  "hamster-stash",
  "snail-mail",
  "honey-bear",
  "acorn-squirrel",
  "daisy-duckling",
  // City Postcards (17)
  "city-postcard-hong-kong",
  "city-postcard-taipei",
  "city-postcard-kyoto",
  "city-postcard-seoul",
  "city-postcard-paris",
  "city-postcard-san-francisco",
  "city-postcard-singapore",
  "city-postcard-tokyo",
  "city-postcard-london",
  "city-postcard-venice",
  "city-postcard-new-york",
  "city-postcard-vancouver",
  "city-postcard-santorini",
  "city-postcard-amalfi",
  "city-postcard-sydney",
  "city-postcard-prague",
  "city-postcard-barcelona",
];

function resolveSourceImage(slug) {
  if (slug.startsWith("city-postcard-")) {
    const city = slug.slice("city-postcard-".length);
    const candidates = [
      path.join(PUBLIC_CARDS, "city-postcards", city, "front.webp"),
      path.join(PUBLIC_CARDS, "postcards", `${city}-front.webp`),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
    throw new Error(`Missing postcard artwork for slug "${slug}"`);
  }

  for (const folder of ["general", "birthday", "cute-animals"]) {
    const candidate = path.join(PUBLIC_CARDS, folder, `${slug}.webp`);
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`Missing card artwork for slug "${slug}"`);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let totalBytes = 0;

  for (const slug of CARD_SLUGS) {
    const src = resolveSourceImage(slug);
    const dest = path.join(OUT_DIR, `${slug}.jpg`);
    await sharp(src)
      .resize(240, 320, { fit: "cover", position: "center" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(dest);
    totalBytes += fs.statSync(dest).size;
  }

  console.log(
    `Generated ${CARD_SLUGS.length} email card thumbnails in public/email/cards/ (${(totalBytes / 1024).toFixed(1)} KB total).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
