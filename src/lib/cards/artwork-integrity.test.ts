import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BIRTHDAY_ARTWORK_SRCS } from "@/components/cards/birthday/BirthdayArtCard";
import { GENERAL_ARTWORK_SRCS, GENERAL_SPRITE_SRCS } from "@/components/cards/general/GeneralArtCard";
import { SKY_ARTWORK_SRC } from "@/components/cards/sky/SkyCard";
import { SUNSHINE_ARTWORK_SRC } from "@/components/cards/sunshine/SunshineCard";
import { WISH_ARTWORK_SRC } from "@/components/cards/wish/WishCard";
import { cardTemplates } from "./catalog";

/** Pinned SHA-256 hashes for reviewed Atelier Gouache general and birthday backdrops. */
const approvedCardArtwork = [
  {
    collection: "general",
    slug: "little-sunshine",
    url: SUNSHINE_ARTWORK_SRC,
    sha256: "d1bd58bcae0322d1244dc4b837aacb664fab9e6d8281acaa77ca17763b96ca6b",
  },
  {
    collection: "general",
    slug: "same-sky",
    url: SKY_ARTWORK_SRC,
    sha256: "be5bb6c4e4d5cbedf40ec5a5f153e7d521c71891ae0a0f07ee5f87fce91a0831",
  },
  {
    collection: "general",
    slug: "paper-lantern",
    url: GENERAL_ARTWORK_SRCS["paper-lantern"],
    sha256: "6195630586be2615b3420da9977b6655d889bc08c03877cb3c11d51c1eef2c87",
  },
  {
    collection: "general",
    slug: "heres-to-you",
    url: GENERAL_ARTWORK_SRCS["heres-to-you"],
    sha256: "e4d9cb27b788c920a002c0bb13d1ba14393ec50cc42f3804e7da61102c0b83fb",
  },
  {
    collection: "general",
    slug: "raise-a-glass",
    url: GENERAL_ARTWORK_SRCS["raise-a-glass"],
    sha256: "438ffd49ad92eb10a76a812aa722ff1c3e7f52bd6e6dc75fa434592132b2e226",
  },
  {
    collection: "birthday",
    slug: "make-a-wish",
    url: WISH_ARTWORK_SRC,
    sha256: "7c122da8beddd845588e79d7e5073658f5cf9c58515fad3dec3e9db69c70d1b8",
  },
  {
    collection: "birthday",
    slug: "velvet-encore",
    url: BIRTHDAY_ARTWORK_SRCS["velvet-encore"],
    sha256: "0eb66280736e89e7c7e41bc0ab2729d9de8d6d934d8e70327980736c53527bfa",
  },
  {
    collection: "birthday",
    slug: "birthday-bloom",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-bloom"],
    sha256: "dc142ab03907ec8f219caf2c3f8a7ea1d2a06e29f24fa750168a1ac3404aa5d8",
  },
  {
    collection: "birthday",
    slug: "golden-parcel",
    url: BIRTHDAY_ARTWORK_SRCS["golden-parcel"],
    sha256: "8eae9c4f84fba1f613d9c7e3783f34baf5a3065525d318e162e173671670283f",
  },
  {
    collection: "birthday",
    slug: "another-orbit",
    url: BIRTHDAY_ARTWORK_SRCS["another-orbit"],
    sha256: "c2eaaac4f5ed400da9dbf6529ea8d17dd9fad25838ee3db51ea8e72dd4582a7b",
  },
  {
    collection: "birthday",
    slug: "birthday-record",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-record"],
    sha256: "3e7265ffff0a196cf518c05e979c93cf3826bf74419afe61f98eb74d429afdb5",
  },
] as const;

/** Pinned SHA-256 hashes for hand-painted transparent foreground sprites. */
const approvedForegroundSprites = [
  {
    name: "paper-lantern-prop",
    url: GENERAL_SPRITE_SRCS.paperLanternProp,
    sha256: "adf3664bae92c63c8e1231ab03e939ae514999de3d0402897a74b6402ac95046",
  },
  {
    name: "heres-to-you-bottle",
    url: GENERAL_SPRITE_SRCS.heresToYouBottle,
    sha256: "790ba89e35007df98f1525a7bbba6a649e07bd32c768a05c21676c3ebfa1fd4f",
  },
  {
    name: "heres-to-you-cork",
    url: GENERAL_SPRITE_SRCS.heresToYouCork,
    sha256: "4d45868babf28ae18f4191666e46f253db563212805db34adf4e98905153fec6",
  },
  {
    name: "raise-a-glass-coupe",
    url: GENERAL_SPRITE_SRCS.raiseAGlassCoupe,
    sha256: "1ff3be769eee69f8cbf09918067e70dff48a07779154bb7297db7973095b2cb6",
  },
] as const;

function verifyWebp(url: string, sha256: string) {
  const path = resolve(process.cwd(), "public", url.slice(1));
  expect(existsSync(path), "Required artwork is missing: " + url).toBe(true);
  const bytes = readFileSync(path);
  expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
  expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha256);
}

describe("general and birthday card artwork integrity", () => {
  it("pins every published general and birthday card template", () => {
    const publishedSlugs = cardTemplates
      .filter((template) => template.collection !== "city-postcards")
      .map(({ slug }) => slug)
      .sort();
    expect(approvedCardArtwork.map(({ slug }) => slug).sort()).toEqual(publishedSlugs);
  });

  it.each(approvedCardArtwork)(
    "verifies the approved WebP artwork for $collection/$slug",
    ({ collection, slug, url, sha256 }) => {
      expect(url).toBe(`/cards/${collection}/${slug}.webp`);
      verifyWebp(url, sha256);
    },
  );

  it.each(approvedForegroundSprites)(
    "verifies the approved transparent foreground sprite for $name",
    ({ url, sha256 }) => {
      verifyWebp(url, sha256);
    },
  );
});
