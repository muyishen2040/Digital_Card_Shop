import type { CardOccasion, CardPersonalization, CardTemplate } from "@/types/card";

export const generalArtSlugs = [
  "paper-lantern",
  "heres-to-you",
  "raise-a-glass",
  "sunlit-shutters",
  "firefly-jar",
  "rainy-window",
  "paper-boat",
  "brass-compass",
  "between-the-pages",
  "morning-pour",
  "sun-prism",
  "paper-plane",
  "dandelion-wish",
  "little-sprout",
] as const;

export type GeneralArtSlug = (typeof generalArtSlugs)[number];

export function isGeneralArtSlug(slug: string): slug is GeneralArtSlug {
  return (generalArtSlugs as readonly string[]).includes(slug);
}

const details: Readonly<Record<GeneralArtSlug, {
  title: string;
  description: string;
  occasions: readonly CardOccasion[];
  message: string;
}>> = {
  "paper-lantern": {
    title: "Paper Lantern",
    description: "Kindle and release a painted sky lantern at twilight to reveal a note.",
    occasions: ["encouragement", "everyday"],
    message: "Wishing you bright skies and gentle tailwinds as you step into what's next. Whatever this new chapter brings, I'm cheering for you from right here.",
  },
  "heres-to-you": {
    title: "Here's to You",
    description: "Pop a painted champagne cork for a celebratory milestone note.",
    occasions: ["celebration", "everyday"],
    message: "You worked so hard for this and earned every bit of it. Raising a glass to this milestone and all the wonderful doors opening ahead of you.",
  },
  "raise-a-glass": {
    title: "Raise a Glass",
    description: "Clink two painted crystal coupes together to unveil a warm toast.",
    occasions: ["celebration", "friendship"],
    message: "Here's to the laughter we've shared, the quiet wins along the way, and every good evening still ahead of us. So grateful to celebrate you.",
  },
  "sunlit-shutters": {
    title: "Sunlit Shutters",
    description: "Swing open weathered sage shutters to let morning sunlight reveal a warm note.",
    occasions: ["encouragement", "everyday"],
    message: "Opening a little window of morning light for you today. Hope this season brings slow mornings, warm rooms, and bright days ahead.",
  },
  "firefly-jar": {
    title: "Firefly Jar",
    description: "Unlatch a glowing twilight jar to release fireflies and light up a heartfelt note.",
    occasions: ["friendship", "everyday"],
    message: "You bring so much quiet warmth into every room you walk into. Saving a little jar of light just to say thank you for being you.",
  },
  "rainy-window": {
    title: "Rainy Café Window",
    description: "Wipe misty condensation off a candlelit café windowpane to uncover a comforting note.",
    occasions: ["encouragement", "friendship"],
    message: "On grey rainy days, there is always a warm corner seat saved for you here. Take all the time you need—I am right in your corner.",
  },
  "paper-boat": {
    title: "Paper Boat",
    description: "Launch a lantern-lit origami boat across moonlit water to unfold a good-luck note.",
    occasions: ["encouragement", "celebration"],
    message: "Wishing you calm waters, steady wind, and bright horizons on this next adventure. Smooth sailing ahead—you are ready for it.",
  },
  "brass-compass": {
    title: "Brass Compass",
    description: "Spin an heirloom brass compass needle to True North and unfurl a coastal map note.",
    occasions: ["friendship", "travel"],
    message: "Wherever this new map leads you, trust your bearings—and remember you always have a true north waiting right back home.",
  },
  "between-the-pages": {
    title: "Between the Pages",
    description: "Turn the sage linen cover of a botanical sketchbook to uncover pressed flowers and a heartfelt note.",
    occasions: ["friendship", "everyday"],
    message: "Saving a pressed flower for this new chapter of yours. Thank you for always making every page brighter—so grateful to have you in my corner.",
  },
  "morning-pour": {
    title: "Morning Pour",
    description: "Pour warm amber tea from a painted cobalt teapot into a sunlit porcelain cup to reveal a comforting note.",
    occasions: ["encouragement", "everyday"],
    message: "Pouring a quiet cup of warmth for your week. Take a slow breath today—you've been carrying a lot so gracefully, and I'm always here.",
  },
  "sun-prism": {
    title: "Catch the Light",
    description: "Glide across a hanging crystal sun-catcher to drift warm rainbow light flecks across a sunlit archway.",
    occasions: ["encouragement", "celebration"],
    message: "Here's a little window prism for bright mornings and new beginnings. Wishing you warmth, ease, and quiet joy in every corner of this season.",
  },
  "paper-plane": {
    title: "Paper Plane Post",
    description: "Pull back and launch a folded cream paper airplane in a sweeping loop across golden-hour Parisian clouds to reveal your note.",
    occasions: ["friendship", "travel", "everyday"],
    message: "Folded this little note and sent it soaring across the evening clouds just to say I'm thinking of you and cheering you on.",
  },
  "dandelion-wish": {
    title: "Dandelion Wish",
    description: "Swipe across a golden-hour dandelion clock to send feathery seeds drifting across the meadow sky and uncover your note.",
    occasions: ["encouragement", "friendship", "everyday"],
    message: "Sending a whole hillside of good wishes into the breeze for you today. Wherever this next season carries you, I'm cheering for you.",
  },
  "little-sprout": {
    title: "Little Sprout",
    description: "Tilt a vintage brass watering can over a sunlit windowsill pot to grow chamomile daisies, cosmos, and buttercups into view.",
    occasions: ["encouragement", "everyday"],
    message: "Even the smallest beginnings bloom when given a little patience and light. So proud of how far you've grown this year.",
  },
};

export const generalArtTemplates: readonly CardTemplate[] = generalArtSlugs.map((slug) => ({
  slug,
  title: details[slug].title,
  description: details[slug].description,
  collection: "general",
  occasions: details[slug].occasions,
  theme: "general",
}));

export const generalArtDemo: Readonly<Record<GeneralArtSlug, CardPersonalization>> =
  Object.fromEntries(generalArtSlugs.map((slug) => [slug, {
    recipientName: "Dear Alex,",
    senderName: "With love, Sam",
    message: details[slug].message,
  }])) as Record<GeneralArtSlug, CardPersonalization>;
