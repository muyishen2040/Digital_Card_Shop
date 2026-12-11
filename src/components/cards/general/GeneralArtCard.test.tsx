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
    ["paper-lantern", "Kindle and release the paper lantern", GENERAL_ARTWORK_SRCS["paper-lantern"], GENERAL_SPRITE_SRCS.paperLanternProp] as const,
    ["heres-to-you", "Pop the champagne cork to read the celebration note", GENERAL_ARTWORK_SRCS["heres-to-you"], GENERAL_SPRITE_SRCS.heresToYouBottle] as const,
    ["raise-a-glass", "Clink the champagne glasses to read the toast", GENERAL_ARTWORK_SRCS["raise-a-glass"], GENERAL_SPRITE_SRCS.raiseAGlassCoupe] as const,
    ["sunlit-shutters", "Swing open the wooden shutters to read the sunlit note", GENERAL_SPRITE_SRCS.sunlitShuttersFrame, GENERAL_SPRITE_SRCS.sunlitShuttersLeft] as const,
    ["firefly-jar", "Unlatch the glass jar lid to release fireflies and read the note", GENERAL_SPRITE_SRCS.fireflyJarOpen, GENERAL_SPRITE_SRCS.fireflyJarLid] as const,
    ["rainy-window", "Wipe the misted café windowpane to read the comforting note", GENERAL_ARTWORK_SRCS["rainy-window"], "rainy-window.webp"] as const,
    ["paper-boat", "Launch the lantern-lit origami boat to unfold the note", GENERAL_SPRITE_SRCS.paperBoatWater, GENERAL_SPRITE_SRCS.paperBoatProp] as const,
    ["brass-compass", "Spin the brass compass needle to True North to unfurl the note", GENERAL_SPRITE_SRCS.brassCompassDial, "lmCompassNorth"] as const,
  ])("renders %s with its painted scene, interactive layer, and accessible control", (slug, ariaLabel, sceneSrc, layerMarker) => {
    const html = renderToStaticMarkup(<GeneralArtCard design={slug} content={sample} />);
    expect(html).toContain(ariaLabel);
    expect(html).toContain(sceneSrc);
    expect(html).toContain(layerMarker);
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
