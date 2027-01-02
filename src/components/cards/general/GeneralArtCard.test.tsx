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
    ["between-the-pages", "Turn the sage linen sketchbook cover to uncover the pressed flowers and note", GENERAL_ARTWORK_SRCS["between-the-pages"], GENERAL_SPRITE_SRCS.betweenThePagesOpen] as const,
    ["morning-pour", "Pour warm amber tea into the porcelain cup to reveal the note", GENERAL_ARTWORK_SRCS["morning-pour"], GENERAL_SPRITE_SRCS.morningPourTeapot] as const,
    ["sun-prism", "Glide across the hanging crystal sun-catcher to cast rainbow light and read the note", GENERAL_ARTWORK_SRCS["sun-prism"], "sun-prism.webp"] as const,
    ["paper-plane", "Pull back or tap to launch the paper airplane across the clouds and read the note", GENERAL_ARTWORK_SRCS["paper-plane"], "lmPlaneWingTop"] as const,
    ["dandelion-wish", "Swipe across or tap the dandelion to scatter seeds into the breeze and read the note", GENERAL_ARTWORK_SRCS["dandelion-wish"], "Swipe across the dandelion (or tap)"] as const,
    ["little-sprout", "Hold or tap to water the terracotta pot and bloom wildflowers to read the note", GENERAL_ARTWORK_SRCS["little-sprout"], GENERAL_SPRITE_SRCS.littleSproutWateringCan] as const,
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

  it("wires the open spread, teapot, and Little Sprout sprites", () => {
    const pagesHtml = renderToStaticMarkup(<GeneralArtCard design="between-the-pages" content={sample} />);
    expect(pagesHtml).toContain(GENERAL_SPRITE_SRCS.betweenThePagesOpen);
    expect(pagesHtml).toContain(GENERAL_ARTWORK_SRCS["between-the-pages"]);

    const pourHtml = renderToStaticMarkup(<GeneralArtCard design="morning-pour" content={sample} />);
    expect(pourHtml).toContain(GENERAL_SPRITE_SRCS.morningPourTeapot);
    expect(pourHtml).toContain(GENERAL_ARTWORK_SRCS["morning-pour"]);

    const sproutHtml = renderToStaticMarkup(<GeneralArtCard design="little-sprout" content={sample} />);
    expect(sproutHtml).toContain(GENERAL_SPRITE_SRCS.littleSproutWateringCan);
    expect(sproutHtml).toContain(GENERAL_ARTWORK_SRCS["little-sprout"]);
    expect(GENERAL_SPRITE_SRCS.littleSproutBloomBlush).toBe("/cards/general/little-sprout-bloom-blush.webp");
    expect(GENERAL_SPRITE_SRCS.littleSproutBloomCream).toBe("/cards/general/little-sprout-bloom-cream.webp");
    expect(GENERAL_SPRITE_SRCS.littleSproutBloomRose).toBe("/cards/general/little-sprout-bloom-rose.webp");
    expect(GENERAL_SPRITE_SRCS.littleSproutBloomDaisy).toBe("/cards/general/little-sprout-bloom-daisy.webp");
    expect(GENERAL_SPRITE_SRCS.littleSproutBloomDaisy2).toBe("/cards/general/little-sprout-bloom-daisy-2.webp");
    expect(GENERAL_SPRITE_SRCS.littleSproutBloomButtercup).toBe("/cards/general/little-sprout-bloom-buttercup.webp");
  });

  it("renders recipient and sender names verbatim without prepending greetings", () => {
    for (const slug of [
      "between-the-pages",
      "morning-pour",
      "sun-prism",
      "paper-plane",
      "dandelion-wish",
      "little-sprout",
    ] as const) {
      const html = renderToStaticMarkup(
        <GeneralArtCard
          design={slug}
          content={{
            recipientName: "Alex",
            senderName: "Sam",
            message: sample.message,
          }}
        />,
      );
      expect(html).toContain(">Alex<");
      expect(html).toContain(">Sam<");
      expect(html).not.toContain("Dear Alex");
      expect(html).not.toContain("— Sam");
    }
  });

  it.each(generalArtSlugs)("applies S/M/L text scale cleanly for %s", (slug) => {
    const html = renderToStaticMarkup(
      <GeneralArtCard design={slug} content={{ ...sample, textSize: "medium" }} />,
    );
    expect(html).toContain('style="--card-text-scale:1"');
  });
});
