import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GeneralArtCard, GENERAL_ARTWORK_SRCS, GENERAL_SPRITE_SRCS } from "./GeneralArtCard";
import { generalArtSlugs } from "@/lib/cards/general/designs";

const sample = {
  recipientName: "Alex",
  senderName: "Sam",
  message: "Wishing you every good thing in the season ahead.",
};

describe("GeneralArtCard", () => {
  it.each([
    ["paper-lantern", "Kindle and release the paper lantern", GENERAL_SPRITE_SRCS.paperLanternProp] as const,
    ["heres-to-you", "Pop the champagne cork to read the celebration note", GENERAL_SPRITE_SRCS.heresToYouBottle] as const,
    ["raise-a-glass", "Clink the champagne glasses to read the toast", GENERAL_SPRITE_SRCS.raiseAGlassCoupe] as const,
  ])("renders %s with its painted backdrop, foreground sprite, and accessible control", (slug, ariaLabel, spriteSrc) => {
    const html = renderToStaticMarkup(<GeneralArtCard design={slug} content={sample} />);
    expect(html).toContain(ariaLabel);
    expect(html).toContain(GENERAL_ARTWORK_SRCS[slug]);
    expect(html).toContain(spriteSrc);
    expect(html).toContain("data-card-text-region");
    expect(html).toContain(sample.message);
    expect(html).toContain("Sam");
    expect(html).not.toContain("Checkout");
  });

  it("renders the separate painted cork sprite on Here's to You", () => {
    const html = renderToStaticMarkup(<GeneralArtCard design="heres-to-you" content={sample} />);
    expect(html).toContain(GENERAL_SPRITE_SRCS.heresToYouCork);
  });

  it.each(generalArtSlugs)("applies S/M/L text scale cleanly for %s", (slug) => {
    const html = renderToStaticMarkup(
      <GeneralArtCard design={slug} content={{ ...sample, textSize: "medium" }} />,
    );
    expect(html).toContain('style="--card-text-scale:0.8"');
  });
});
