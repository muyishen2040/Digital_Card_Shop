import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { renderRecipientCard } from "./RecipientCard";
import { birthdayArtSlugs } from "@/lib/cards/birthday/designs";
import { animalArtSlugs } from "@/lib/cards/cute-animals/designs";
import { generalArtSlugs } from "@/lib/cards/general/designs";
import { cityPostcardManifests } from "@/lib/cards/postcards/destinations";

const content = {
  recipientName: "Recipient",
  senderName: "Sender",
  message: "A private note for you.",
};

describe("private recipient card rendering", () => {
  it.each([
    ["little-sunshine", "Open the envelope for"] as const,
    ["same-sky", "Unfold the night-sky card"] as const,
    ["paper-lantern", "Kindle and release the paper lantern"] as const,
    ["heres-to-you", "Pop the champagne cork to read the celebration note"] as const,
    ["raise-a-glass", "Clink the champagne glasses to read the toast"] as const,
    ["make-a-wish", "Blow out the birthday candle"] as const,
    ["velvet-encore", "Part the velvet theater curtains"] as const,
    ["birthday-bloom", "Unfurl the botanical birthday card"] as const,
    ["golden-parcel", "Untie the satin ribbon to open the parcel"] as const,
    ["another-orbit", "Launch the birthday rocket"] as const,
    ["birthday-record", "Slide the vinyl record out of its sleeve"] as const,
    ["peek-a-boo-cat", "Pop open the hatbox lid to read the note"] as const,
    ["otters-pearl", "Tap the otter&#x27;s shimmering shell to read the note"] as const,
    ["teacup-red-panda", "Pull the tea tag to reveal the note"] as const,
    ["shiba-mailman", "Pet the Shiba puppy to deliver the letter"] as const,
    ["lily-pad-frog", "Clear the rain shower to reveal the rainbow and note"] as const,
    ["capybara-onsen", "Balance a yuzu on the capybara&#x27;s head to read the note"] as const,
    ["baker-bunny", "Swing open the patisserie oven doors to read the note"] as const,
    ["pigeon-post", "Unseal the carrier pigeon&#x27;s scroll to read the airmail note"] as const,
    ["penguin-slide", "Tap the baby penguin to kick up a snow flurry and read the postcard"] as const,
    ...cityPostcardManifests.map(({ slug }) => [slug, "Turn postcard over to read the message"] as const),
  ])("reuses %s without adding shop UI", (slug, controlLabel) => {
    const card = renderRecipientCard(slug, content);
    expect(card).not.toBeNull();
    const html = renderToStaticMarkup(card!);
    expect(html).toContain(controlLabel);
    expect(html).toContain("A private note for you.");
    expect(html).toContain("Recipient");
    expect(html).toContain("Sender");
    expect(html).not.toContain("Checkout");
  });

  it("uses the approved postcard assets and keeps the personal note as HTML", () => {
    const card = renderRecipientCard("city-postcard-hong-kong", content);
    const html = renderToStaticMarkup(card!);
    expect(html).toContain("/cards/city-postcards/hong-kong/front.webp");
    expect(html).toContain("/cards/city-postcards/hong-kong/back.webp");
    expect(html).toContain(">Recipient</p>");
    expect(html).toContain("A private note for you.");
    expect(html).toContain(">Sender</p>");
    expect(html).not.toContain("Dear Recipient");
    expect(html).not.toContain("— Sender");
  });

  it("renders Taipei artwork without duplicating the city title or using Hong Kong artwork", () => {
    const html = renderToStaticMarkup(renderRecipientCard("city-postcard-taipei", content)!);
    expect(html).toContain("/cards/city-postcards/taipei/front.webp");
    expect(html).toContain("/cards/city-postcards/taipei/back.webp");
    expect(html).not.toContain("/cards/city-postcards/hong-kong/");
    expect(html).toContain("Taipei city postcard");
    expect(html).toContain(">Recipient</p>");
    expect(html).not.toContain("Dear Recipient");
  });

  it.each(cityPostcardManifests)(
    "renders $slug as a private HTML postcard with its own images",
    ({ slug, postcard }) => {
      const html = renderToStaticMarkup(renderRecipientCard(slug, content)!);
      expect(html).toContain(postcard.frontImage);
      expect(html).toContain(postcard.backImage);
      expect(html).toContain(">Recipient</p>");
      expect(html).toContain(">Sender</p>");
      expect(html).not.toContain("Dear Recipient");
      expect(html).not.toContain("— Sender");
      expect(html).toContain("A private note for you.");
      expect(html).not.toContain("Checkout");
    },
  );

  it.each(["little-sunshine", "same-sky", ...generalArtSlugs, "make-a-wish", ...birthdayArtSlugs, ...animalArtSlugs,
    ...cityPostcardManifests.map((destination) => destination.slug)])(
    "renders verbatim To and From without injecting salutation or signature prefixes on %s",
    (slug) => {
      const custom = {
        recipientName: "Dear Maya,",
        senderName: "With love, Alex",
        message: "Thinking of you.",
      };
      const html = renderToStaticMarkup(renderRecipientCard(slug, custom)!);
      expect(html).toContain("Dear Maya,");
      expect(html).toContain("With love, Alex");
      expect(html).not.toContain("For Dear Maya,");
      expect(html).not.toContain("Dear Dear Maya,");
      expect(html).not.toContain("To Dear Maya,");
      expect(html).not.toContain("Happy Birthday, Dear Maya,");
      expect(html).not.toContain("Another Orbit, Dear Maya,");
      expect(html).not.toContain("Here&#x27;s to you, Dear Maya,");
      expect(html).not.toContain("— With love, Alex");
    },
  );

  it.each(["little-sunshine", "same-sky", ...generalArtSlugs, "make-a-wish", ...birthdayArtSlugs, ...animalArtSlugs,
    ...cityPostcardManifests.map((destination) => destination.slug)])(
    "applies each text size to the reading region of %s",
    (slug) => {
      for (const [textSize, scale] of [["small", 0.8], ["medium", 1], ["large", 1.2]] as const) {
        const html = renderToStaticMarkup(renderRecipientCard(slug, { ...content, textSize })!);
        expect(html).toContain('style="--card-text-scale:' + scale + '"');
      }
      const legacy = renderToStaticMarkup(renderRecipientCard(slug, content)!);
      expect(legacy).toContain('style="--card-text-scale:1"');
    },
  );

  it("does not render unknown or removed card templates", () => {
    expect(renderRecipientCard("unknown-template", content)).toBeNull();
  });
});
