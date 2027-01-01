import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { animalArtSlugs, animalArtDemo, getAnimalCoverTitle } from "@/lib/cards/cute-animals/designs";
import { ANIMAL_ARTWORK_SRCS, ANIMAL_SPRITE_SRCS, AnimalArtCard } from "./AnimalArtCard";

describe("Cute Animal Atelier Gouache cards", () => {
  it.each(animalArtSlugs)("renders %s with cover title, accessible opener, note region, and personalized content", (slug) => {
    const html = renderToStaticMarkup(
      <AnimalArtCard
        design={slug}
        content={{
          recipientName: "Alex",
          senderName: "Sam",
          message: "Thinking of you today!",
        }}
      />,
    );

    expect(html).toContain(getAnimalCoverTitle(slug));
    expect(html).toContain('data-card-text-region=""');
    expect(html).toContain("Alex");
    expect(html).toContain("Sam");
    expect(html).toContain("Thinking of you today!");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("Checkout");
    expect(animalArtDemo[slug].message.length).toBeGreaterThan(20);
  });

  it("wires Baker Bunny's double 3D oven doors and hearth sprites", () => {
    const html = renderToStaticMarkup(
      <AnimalArtCard design="baker-bunny" content={animalArtDemo["baker-bunny"]} />,
    );
    expect(html).toContain(ANIMAL_SPRITE_SRCS.bakerBunnyHearth);
    expect(html).toContain(ANIMAL_SPRITE_SRCS.bakerBunnyDoorLeft);
    expect(html).toContain(ANIMAL_SPRITE_SRCS.bakerBunnyDoorRight);
  });

  it("wires Pigeon Post's empty balcony and mid-flight pigeon sprites", () => {
    const html = renderToStaticMarkup(
      <AnimalArtCard design="pigeon-post" content={animalArtDemo["pigeon-post"]} />,
    );
    expect(html).toContain(ANIMAL_SPRITE_SRCS.pigeonPostBg);
    expect(html).toContain(ANIMAL_SPRITE_SRCS.pigeonPostFlying);
    expect(html).toContain("Winged wishes");
  });

  it("wires Penguin Slide's empty snowy hill and belly-sliding penguin sprites", () => {
    const html = renderToStaticMarkup(
      <AnimalArtCard design="penguin-slide" content={animalArtDemo["penguin-slide"]} />,
    );
    expect(html).toContain(ANIMAL_SPRITE_SRCS.penguinSlideBg);
    expect(html).toContain(ANIMAL_SPRITE_SRCS.penguinSlideSliding);
    expect(html).toContain("Sending hugs");
  });

  it("renders Teacup Red Panda with its live swinging verbatim tag and no duplicate bottom pill", () => {
    const html = renderToStaticMarkup(
      <AnimalArtCard design="teacup-red-panda" content={animalArtDemo["teacup-red-panda"]} />,
    );
    expect(html).toContain(ANIMAL_SPRITE_SRCS.teacupRedPandaTag);
    expect(html).toContain(ANIMAL_SPRITE_SRCS.teacupRedPandaCup);
    expect(html).toContain(">Dear Alex,</span>");
    expect(html).not.toContain("For<br/>Dear Alex,");
    expect(html).toContain(">Dear Alex,</h1>");
    expect(html).toContain("inert");
  });

  it("maps every cute animal slug to its cover artwork", () => {
    for (const slug of animalArtSlugs) {
      expect(ANIMAL_ARTWORK_SRCS[slug]).toBe(`/cards/cute-animals/${slug}.webp`);
    }
  });
});
