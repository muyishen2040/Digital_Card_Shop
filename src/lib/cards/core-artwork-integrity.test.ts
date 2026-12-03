import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SUNSHINE_ARTWORK_SRC } from "@/components/cards/sunshine/SunshineCard";
import { SKY_ARTWORK_SRC } from "@/components/cards/sky/SkyCard";
import { WISH_ARTWORK_SRC } from "@/components/cards/wish/WishCard";

/** Pinned SHA-256 hashes for reviewed Atelier Gouache core card illustrations. */
const approvedCoreArtwork = [
  {
    slug: "little-sunshine",
    url: SUNSHINE_ARTWORK_SRC,
    sha256: "d1bd58bcae0322d1244dc4b837aacb664fab9e6d8281acaa77ca17763b96ca6b",
  },
  {
    slug: "same-sky",
    url: SKY_ARTWORK_SRC,
    sha256: "be5bb6c4e4d5cbedf40ec5a5f153e7d521c71891ae0a0f07ee5f87fce91a0831",
  },
  {
    slug: "make-a-wish",
    url: WISH_ARTWORK_SRC,
    sha256: "7c122da8beddd845588e79d7e5073658f5cf9c58515fad3dec3e9db69c70d1b8",
  },
] as const;

describe("core card artwork integrity", () => {
  it.each(approvedCoreArtwork)(
    "verifies the approved WebP artwork for $slug",
    ({ url, sha256 }) => {
      const path = resolve(process.cwd(), "public", url.slice(1));
      expect(existsSync(path), "Required artwork is missing: " + url).toBe(true);
      const bytes = readFileSync(path);
      expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
      expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha256);
    },
  );
});
