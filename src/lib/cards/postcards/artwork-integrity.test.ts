import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { cityPostcardManifests } from "./destinations";

/** SHA-256 of each reviewed image. A new destination must pin both assets. */
const approvedArtwork = {
  "city-postcard-hong-kong": {
    "front": "6110863e7d6fb22d8c478841725a438c94c39c04529697a2359aef2e6d8f28c1",
    "back": "9ac0b9113e473fc45e647b88fca64bb844692fbbc3b99070e1b5bcd24b04f2aa"
  },
  "city-postcard-taipei": {
    "front": "fec7dda470f11a47112c9ec909664948123745b9a4836125bf4a99e08924291e",
    "back": "2706d1e830fb56e3b63c7e9e2aacc7d404421c51c8c47bdf97fb9a389ffb8778"
  },
  "city-postcard-kyoto": {
    "front": "2ae6cab91583dfe36b23335bdc3989038973787f8976bcc469b1933696e7c8c1",
    "back": "a84c7f65fda7b5ec9f5aad1746bbaa2329670942ba7771b036779796011c73ea"
  },
  "city-postcard-seoul": {
    "front": "47b2b99e7d42cab8f95f6a95f28defdaaade418f6cd286d05438f1a33171964d",
    "back": "f47cb06baaa5180a51ebcf8fe749ac332e64a3058885ed3b7a65f15d974f093a"
  },
  "city-postcard-paris": {
    "front": "064f3885064403357f230537f0d987c2baddc3a66b7858da361b81799551291e",
    "back": "46d3a5f5795bfc37877a295f337f3f2b5a76580b1983b915740fda97c89cdac8"
  },
  "city-postcard-san-francisco": {
    "front": "de4346aad9bbd072c8e675346a77c7e93f8fad3c0bbfe21db95d64fd0534ac8d",
    "back": "9b2361ac756ddb6a5b4dbcdc55413200f24f386649a17c21751bb56a306f6724"
  },
  "city-postcard-singapore": {
    "front": "d378e99d55b09692f8f5f9c92f10a6d59abaab41a0076acc340810849a5cf08a",
    "back": "859486df2932c5036022a5d6ad46c633f98c30e8714f7b4f9b0f9f5b7bf0efdf"
  },
  "city-postcard-tokyo": {
    "front": "5f4767c6d516ac7d1583ced0d6fe34cd672d517a13049da04b0a432fbc9862ab",
    "back": "8b4c22e8e44ff3e4d7dc1f0de1911bdbdd1ebf7f0a43fec8779d46420509be68"
  },
  "city-postcard-london": {
    "front": "91d65399d8d4a4b614285c47ae532cdadd4a174ea28e91e86a4bd7de2e16ddd1",
    "back": "150ff9e2021d48a2995aec92edfa2ed337f50984dce9b3d64cd8e2eb7392a1bc"
  },
  "city-postcard-venice": {
    "front": "466f37fad7c230d0dfd733e70aa99940533bb8e9528e166ffd61e0fe35887253",
    "back": "7956e99c0106b2765505a5f200543412d14027439fc4beaf05191909dfc01fd7"
  },
  "city-postcard-new-york": {
    "front": "17f5cf929be0f5961ebd9b79c14b0e43e0772b1729d307b109ea9619b4c5a21a",
    "back": "401e61738a91fc65c51e7da886d3d49742ece3433f9f668a901ea82c3db2d4d9"
  },
  "city-postcard-vancouver": {
    "front": "e5daab1b964ff11a94c85ef2431572f52070b1f04d4ac5c5e83853ec547be373",
    "back": "bd26242460672886cbcf57c0ab658704c34fae9e0d84efd523e85a11ac1de435"
  },
  "city-postcard-santorini": {
    "front": "2b1d41990140e6d6e9f9ad10af516f745eebbc793f2b54e30e6448cabf26453e",
    "back": "b1ac03ce9122ae037531386a49f59e6da57e1d8a2b22903552acaa7bfb2a0e01"
  },
  "city-postcard-amalfi": {
    "front": "bf49dd51b6fa2370404c3b9bb821fdd7b49a4ad300be1eb2b1a9cf9eb73e6ae9",
    "back": "efedce693802b03afc73011e3e1f9a031a2a0fc7b52bd42e27e83c1bc6869249"
  },
  "city-postcard-sydney": {
    "front": "cafce1879fee9382f70320b715e458367a6d601c908202b42c2280f6609fc113",
    "back": "0160420e9fdd713d57f602732149c3956ef1f04648dc69d78839789340505dac"
  },
  "city-postcard-prague": {
    "front": "00dfc89483fb9a8a6d2a078e19a640ec15d949d152d390700bccc1716dc09f2d",
    "back": "f8e700bdad82ca8a62298b6b0314be8fc79f58e7062edd51ae7165738b5216fb"
  },
  "city-postcard-barcelona": {
    "front": "1beba5988bde68c474013bb6c1ce8564e8e9989a26d659059b2cb0f40955beb5",
    "back": "09357c81b4f5d2aba1738791d55ac081e2e8f55e3c66ad032f99f83d5abf9220"
  }
} as const;

describe("city postcard artwork integrity", () => {
  it("pins exactly the published destination assets", () => {
    expect(Object.keys(approvedArtwork).sort()).toEqual(
      cityPostcardManifests.map(({ slug }) => slug).sort(),
    );
  });

  const assets = Object.entries(approvedArtwork).flatMap(([slug, pair]) => [
    { slug, side: "front" as const, sha256: pair.front },
    { slug, side: "back" as const, sha256: pair.back },
  ]);

  it.each(assets)("verifies the approved WebP for $slug/$side", ({ slug, side, sha256 }) => {
    const manifest = cityPostcardManifests.find((city) => city.slug === slug);
    expect(manifest, "Missing postcard manifest for " + slug).toBeDefined();
    const url = side === "front" ? manifest!.postcard.frontImage : manifest!.postcard.backImage;
    const path = resolve(process.cwd(), "public", url.slice(1));
    expect(existsSync(path), "Required artwork is missing: " + url).toBe(true);
    const bytes = readFileSync(path);
    expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha256);
  });
});
