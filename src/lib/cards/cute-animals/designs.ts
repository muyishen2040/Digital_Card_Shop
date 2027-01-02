import type { CardOccasion, CardPersonalization, CardTemplate } from "@/types/card";

export const animalArtSlugs = [
  "peek-a-boo-cat",
  "otters-pearl",
  "teacup-red-panda",
  "shiba-mailman",
  "lily-pad-frog",
  "capybara-onsen",
  "baker-bunny",
  "pigeon-post",
  "penguin-slide",
  "hedgehog-hug",
  "hamster-stash",
  "snail-mail",
  "honey-bear",
  "acorn-squirrel",
  "daisy-duckling",
] as const;

export type AnimalArtSlug = (typeof animalArtSlugs)[number];

export function isAnimalArtSlug(slug: string): slug is AnimalArtSlug {
  return (animalArtSlugs as readonly string[]).includes(slug);
}

const details: Readonly<Record<AnimalArtSlug, {
  title: string;
  coverTitle: string;
  description: string;
  occasions: readonly CardOccasion[];
  message: string;
}>> = {
  "peek-a-boo-cat": {
    title: "Peek-a-Boo Cat Box",
    coverTitle: "Just popping in",
    description: "Pop open a striped Parisian hatbox as a ginger kitten springs up to share your note.",
    occasions: ["friendship", "everyday"],
    message: "Just popping out of this hatbox to remind you how paws-itively wonderful you are. Hope today brings sunny spots and sweet surprises.",
  },
  "otters-pearl": {
    title: "Otter's Pearl",
    coverTitle: "Otterly grateful",
    description: "Tap a floating sea otter's shimmering pink scallop shell to release pearly bubbles and a note.",
    occasions: ["friendship", "encouragement"],
    message: "Found this tiny pink shell and saved it just for you. No matter how busy the tide gets, I'm always so glad we drift together.",
  },
  "teacup-red-panda": {
    title: "Teacup Red Panda",
    coverTitle: "Warm wishes",
    description: "Pull the swinging tea tag to perk up a cozy red panda and steep a warm note.",
    occasions: ["encouragement", "everyday"],
    message: "Steeping a quiet little moment of warmth just for you. Take a deep breath, sip something cozy, and feel appreciated today.",
  },
  "shiba-mailman": {
    title: "Shiba Mailman",
    coverTitle: "Thank you!",
    description: "Pet a smiling Shiba puppy across a clover meadow to speed up its tail wag and deliver your letter.",
    occasions: ["friendship", "celebration"],
    message: "A very good boy wagged all the way across the clover meadow just to tell you: you are deeply appreciated and loved.",
  },
  "lily-pad-frog": {
    title: "Lily Pad Frog",
    coverTitle: "Brighter days",
    description: "Part a gentle rain shower over a lotus-leaf umbrella to reveal a warm sunbeam, rainbow, and note.",
    occasions: ["encouragement", "everyday"],
    message: "Even on drizzly days, I hope a little sunbeam finds its way right to your lily pad. Wishing you gentle skies and bright blooms.",
  },
  "capybara-onsen": {
    title: "Capybara Yuzu Onsen",
    coverTitle: "Take it easy",
    description: "Balance golden yuzu on a zen capybara's head in a steaming cedar hot spring to reveal a note.",
    occasions: ["encouragement", "everyday"],
    message: "Here is your official permission to balance a yuzu on your head, let the warm steam rise, and do nothing stressful today.",
  },
  "baker-bunny": {
    title: "Baker Bunny",
    coverTitle: "Baked with love",
    description: "Swing open the double cast-iron doors of a French patisserie oven to reveal a warm bakery note.",
    occasions: ["celebration", "everyday"],
    message: "Baked a little batch of warm thoughts and golden croissants just for you. Hope your day smells like butter, berries, and good news.",
  },
  "pigeon-post": {
    title: "Pigeon Post",
    coverTitle: "Winged wishes",
    description: "Launch a Parisian carrier pigeon into flight across the rooftops to drop and unroll an airmail note.",
    occasions: ["friendship", "travel"],
    message: "Sent this tiny wax-sealed scroll across the morning rooftops to catch you with a smile. Thinking of you from afar.",
  },
  "penguin-slide": {
    title: "Penguin Slide",
    coverTitle: "Sending hugs",
    description: "Launch a baby emperor penguin into a belly-slide across a snowy hilltop to reveal a cozy winter postcard.",
    occasions: ["friendship", "everyday"],
    message: "Wrapped up a scarf-warm wish and belly-slid all the way down this snowy hill just to brighten your winter afternoon.",
  },
  "hedgehog-hug": {
    title: "Sleepy Hedgehog",
    coverTitle: "Big hugs",
    description: "Wake a snoozing baby hedgehog in a mossy chamomile nest to uncurl a warm hug and note.",
    occasions: ["encouragement", "everyday"],
    message: "Sending the softest, uncurled-hedgehog hug your way today. Hope you get to slow down, rest, and feel deeply cared for.",
  },
  "hamster-stash": {
    title: "Chubby Hamster",
    coverTitle: "Sweet treats",
    description: "Press and squish a rosy-cheeked picnic hamster to pop out painted blossoms and a sweet note.",
    occasions: ["friendship", "celebration"],
    message: "Saved the very sweetest picnic treats in my cheeks just for you! Hope today brings sunshine, good snacks, and something joyful.",
  },
  "snail-mail": {
    title: "Garden Snail Mail",
    coverTitle: "Worth the wait",
    description: "Tap along mossy garden stepping stones to deliver a garden snail's wax-sealed envelope to the cottage mailbox.",
    occasions: ["friendship", "everyday"],
    message: "Sorry this took a scenic detour across the garden—just wanted you to know I'm thinking of you and can't wait to catch up soon.",
  },
  "honey-bear": {
    title: "Honey Bear",
    coverTitle: "Sweet wishes",
    description: "Tap a plump meadow bear hugging a stoneware honey pot to swirl golden bees and reveal your note.",
    occasions: ["friendship", "everyday"],
    message: "Sending a spoonful of warm golden sweetness your way today. Hope your week feels cozy, unhurried, and full of little joys.",
  },
  "acorn-squirrel": {
    title: "Acorn Squirrel",
    coverTitle: "Little treasures",
    description: "Tap a fluffy oak-branch squirrel cradling an acorn to scatter sunlit autumn leaves and open your letter.",
    occasions: ["friendship", "encouragement"],
    message: "Saved this tiny woodland treasure just for you. Thank you for always making ordinary days feel warmer and brighter.",
  },
  "daisy-duckling": {
    title: "Daisy Duckling",
    coverTitle: "Sunny days",
    description: "Tap a daisy-crowned baby duckling in a sunlit pond to splash ripples and floating petals into your note.",
    occasions: ["encouragement", "everyday"],
    message: "Just splashing in to say I'm thinking of you today! Hope sunny skies, calm water, and good news float straight your way.",
  },
};

export function getAnimalCoverTitle(slug: AnimalArtSlug): string {
  return details[slug].coverTitle;
}

export const animalArtTemplates: readonly CardTemplate[] = animalArtSlugs.map((slug) => ({
  slug,
  title: details[slug].title,
  description: details[slug].description,
  collection: "cute-animals",
  occasions: details[slug].occasions,
  theme: "cute-animals",
}));

export const animalArtDemo: Readonly<Record<AnimalArtSlug, CardPersonalization>> =
  Object.fromEntries(animalArtSlugs.map((slug) => [slug, {
    recipientName: "Dear Alex,",
    senderName: "— Sam",
    message: details[slug].message,
  }])) as Record<AnimalArtSlug, CardPersonalization>;
