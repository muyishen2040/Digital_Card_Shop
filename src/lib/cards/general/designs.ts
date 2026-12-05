import type { CardOccasion, CardPersonalization, CardTemplate } from "@/types/card";

export const generalArtSlugs = [
  "paper-lantern",
  "heres-to-you",
  "raise-a-glass",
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
    recipientName: "Alex",
    senderName: "Sam",
    message: details[slug].message,
  }])) as Record<GeneralArtSlug, CardPersonalization>;
