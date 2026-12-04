import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { birthdayArtSlugs } from "@/lib/cards/birthday/designs";
import { BIRTHDAY_ARTWORK_SRCS, BirthdayArtCard } from "./BirthdayArtCard";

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
      expect(html).toContain(BIRTHDAY_ARTWORK_SRCS[design]);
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

  it.each([
    ["small", "0.6"],
    ["medium", "0.8"],
    ["large", "1"],
  ] as const)("applies %s text size scale to the reading region", (textSize, scale) => {
    for (const design of birthdayArtSlugs) {
      const html = renderToStaticMarkup(
        createElement(BirthdayArtCard, { design, content: { ...content, textSize } }),
      );
      expect(html).toContain(`--card-text-scale:${scale}`);
    }
  });
});
