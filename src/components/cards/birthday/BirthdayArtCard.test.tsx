import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { birthdayArtSlugs } from "@/lib/cards/birthday/designs";
import { BIRTHDAY_ARTWORK_SRCS, BIRTHDAY_SPRITE_SRCS, BirthdayArtCard } from "./BirthdayArtCard";

const expectedSceneAsset: Readonly<Record<(typeof birthdayArtSlugs)[number], string>> = {
  "velvet-encore": BIRTHDAY_SPRITE_SRCS.velvetEncoreArch,
  "birthday-bloom": BIRTHDAY_SPRITE_SRCS.birthdayBloomOpen,
  "golden-parcel": BIRTHDAY_ARTWORK_SRCS["golden-parcel"],
  "another-orbit": BIRTHDAY_SPRITE_SRCS.anotherOrbitRocket,
  "birthday-record": BIRTHDAY_ARTWORK_SRCS["birthday-record"],
  "patisserie-box": BIRTHDAY_SPRITE_SRCS.patisserieBoxLid,
  "birthday-sparkler": BIRTHDAY_ARTWORK_SRCS["birthday-sparkler"],
  "instant-keepsake": BIRTHDAY_ARTWORK_SRCS["instant-keepsake"],
  "festive-cracker": BIRTHDAY_SPRITE_SRCS.festiveCrackerLeft,
  "music-box": BIRTHDAY_SPRITE_SRCS.musicBoxLid,
  "wish-balloons": BIRTHDAY_SPRITE_SRCS.wishBalloonsProp,
  "starlight-globe": BIRTHDAY_ARTWORK_SRCS["starlight-globe"],
  "birthday-pinata": BIRTHDAY_ARTWORK_SRCS["birthday-pinata"],
  "cake-ribbon-pull": BIRTHDAY_ARTWORK_SRCS["cake-ribbon-pull"],
  "lucky-year-ticket": BIRTHDAY_ARTWORK_SRCS["lucky-year-ticket"],
  "birthday-capsule": BIRTHDAY_ARTWORK_SRCS["birthday-capsule"],
  "cherry-on-top": BIRTHDAY_SPRITE_SRCS.cherryOnTopCherry,
  "birthday-fireworks": BIRTHDAY_ARTWORK_SRCS["birthday-fireworks"],
};

const content = {
  recipientName: "Jamie",
  senderName: "Taylor",
  message: "Here's to another trip around the sun.\nHappy birthday!",
};

describe("Atelier Gouache birthday recipient cards", () => {
  it.each(birthdayArtSlugs)(
    "%s renders its approved WebP artwork, native controls, and live personal text",
    (design) => {
      const html = renderToStaticMarkup(createElement(BirthdayArtCard, { design, content }));
      expect(html).toContain(expectedSceneAsset[design]);
      expect(html).toContain("Jamie");
      expect(html).toContain("Taylor");
      expect(html).toContain("another trip around the sun");
      expect(html).toContain("data-card-text-region");
      expect(html).toContain('aria-expanded="false"');
      expect(html).not.toContain("<script");
      expect(html).not.toContain("Checkout");
      expect(html).not.toContain("Read note");
    },
  );

  it("escapes sender-controlled HTML characters natively via React", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, {
        design: "velvet-encore",
        content: {
          recipientName: "<b>Alex</b>",
          senderName: "Sam & Co",
          message: "<script>alert(1)</script>\nLine two",
        },
      }),
    );

    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;b&gt;Alex&lt;/b&gt;");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("Sam &amp; Co");
  });

  it("renders golden-parcel wrap panels with inline resolved artwork URLs for Shopify CDN compatibility", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, { design: "golden-parcel", content }),
    );
    expect(html).toContain('background-image:url(&quot;/cards/birthday/golden-parcel.webp&quot;)');
  });

  it.each([
    ["small", "0.8"],
    ["medium", "1"],
    ["large", "1.2"],
  ] as const)("applies %s text size scale to the reading region", (textSize, scale) => {
    for (const design of birthdayArtSlugs) {
      const html = renderToStaticMarkup(
        createElement(BirthdayArtCard, { design, content: { ...content, textSize } }),
      );
      expect(html).toContain(`--card-text-scale:${scale}`);
    }
  });

  it("renders Star Piñata with 3-swing accessible prompt and verbatim recipient/sender", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, { design: "birthday-pinata", content }),
    );
    expect(html).toContain("0 of 3 swings");
    expect(html).not.toContain("Dear Jamie");
    expect(html).not.toContain("— Taylor");
  });

  it("renders Cake Ribbon Pull with three silk ribbons and antique-gold charm copy", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, { design: "cake-ribbon-pull", content }),
    );
    expect(html).toContain("blush rose silk ribbon");
    expect(html).toContain("dusty sage silk ribbon");
    expect(html).toContain("antique gold silk ribbon");
    expect(html).toContain("Golden Star — Big wishes ahead");
    expect(html).toContain("feTurbulence");
  });

  it("renders Lucky Year Ticket with debossed letterpress copy, scratch seal, and celebration banner", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, { design: "lucky-year-ticket", content }),
    );
    expect(html).toContain("BIRTHDAY TICKET");
    expect(html).toContain("Make a Wish");
    expect(html).toContain("Scratch the gold seal");
    expect(html).toContain("Happy Birthday!");
    expect(html).toContain("✦ Happy Birthday ✦");
  });

  it("renders Wish Capsule Machine with brass dial cue and verbatim recipient/sender", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, { design: "birthday-capsule", content }),
    );
    expect(html).toContain("Turn the brass dial");
    expect(html).toContain("↻");
    expect(html).toContain(BIRTHDAY_ARTWORK_SRCS["birthday-capsule"]);
    expect(html).not.toContain("Dear Jamie");
    expect(html).not.toContain("— Taylor");
  });

  it("renders Cherry on Top with its floating cherry sprite, 1-tap hint, and verbatim recipient/sender", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, { design: "cherry-on-top", content }),
    );
    expect(html).toContain("Tap to drop the cherry on top");
    expect(html).toContain(BIRTHDAY_ARTWORK_SRCS["cherry-on-top"]);
    expect(html).toContain(BIRTHDAY_SPRITE_SRCS.cherryOnTopCherry);
    expect(html).not.toContain("Dear Jamie");
    expect(html).not.toContain("— Taylor");
  });

  it("renders Midnight Fireworks with 3-firework sky counter, hint, and verbatim recipient/sender", () => {
    const html = renderToStaticMarkup(
      createElement(BirthdayArtCard, { design: "birthday-fireworks", content }),
    );
    expect(html).toContain("Tap the night sky (3 fireworks)");
    expect(html).toContain("0 of 3 fireworks");
    expect(html).toContain(BIRTHDAY_ARTWORK_SRCS["birthday-fireworks"]);
    expect(html).not.toContain("Dear Jamie");
    expect(html).not.toContain("— Taylor");
  });
});
