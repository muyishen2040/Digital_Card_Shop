import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { birthdayArtSlugs } from "./designs";
import { BIRTHDAY_ARTWORK_SRCS } from "@/components/cards/birthday/BirthdayArtCard";

/** Pinned SHA-256 hashes for reviewed Atelier Gouache birthday card illustrations. */
const approvedBirthdayArtwork = {
  "velvet-encore": "0eb66280736e89e7c7e41bc0ab2729d9de8d6d934d8e70327980736c53527bfa",
  "birthday-bloom": "dc142ab03907ec8f219caf2c3f8a7ea1d2a06e29f24fa750168a1ac3404aa5d8",
  "golden-parcel": "8eae9c4f84fba1f613d9c7e3783f34baf5a3065525d318e162e173671670283f",
  "another-orbit": "c2eaaac4f5ed400da9dbf6529ea8d17dd9fad25838ee3db51ea8e72dd4582a7b",
  "birthday-record": "3e7265ffff0a196cf518c05e979c93cf3826bf74419afe61f98eb74d429afdb5",
} as const;

describe("signature birthday artwork integrity", () => {
  it("pins exactly the published signature birthday assets", () => {
    expect(Object.keys(approvedBirthdayArtwork).sort()).toEqual([...birthdayArtSlugs].sort());
  });

  it.each(birthdayArtSlugs)("verifies the approved WebP artwork for %s", (slug) => {
    const url = BIRTHDAY_ARTWORK_SRCS[slug];
    const path = resolve(process.cwd(), "public", url.slice(1));
    expect(existsSync(path), "Required artwork is missing: " + url).toBe(true);
    const bytes = readFileSync(path);
    expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(approvedBirthdayArtwork[slug]);
  });
});
