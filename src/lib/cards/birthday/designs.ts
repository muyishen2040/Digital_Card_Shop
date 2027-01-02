import type { CardPersonalization, CardTemplate } from "@/types/card";

export const birthdayArtSlugs = [
  "velvet-encore",
  "birthday-bloom",
  "golden-parcel",
  "another-orbit",
  "birthday-record",
  "patisserie-box",
  "birthday-sparkler",
  "instant-keepsake",
  "festive-cracker",
  "music-box",
  "wish-balloons",
  "starlight-globe",
  "birthday-pinata",
  "cake-ribbon-pull",
  "lucky-year-ticket",
  "birthday-capsule",
  "cherry-on-top",
  "birthday-fireworks",
] as const;

export type BirthdayArtSlug = (typeof birthdayArtSlugs)[number];

export function isBirthdayArtSlug(slug: string): slug is BirthdayArtSlug {
  return (birthdayArtSlugs as readonly string[]).includes(slug);
}

const details: Readonly<Record<BirthdayArtSlug, {
  title: string; description: string; message: string;
}>> = {
  "velvet-encore": {
    title: "Velvet Encore",
    description: "Draw apart a velvet theater curtain for a birthday standing ovation.",
    message: "You deserve a standing ovation, not just today but every day. Here's to the wonderful, unforgettable things the next chapter holds for you.",
  },
  "birthday-bloom": {
    title: "Birthday Bloom",
    description: "Unfurl a botanical illustration to reveal a garden letter.",
    message: "May your new year unfold with beautiful surprises, kind people, and all the little moments that make a day worth remembering.",
  },
  "golden-parcel": {
    title: "Golden Parcel",
    description: "Untie a satin ribbon and discover a birthday note inside.",
    message: "A little something, wrapped just for you: gratitude for who you are, excitement for who you're becoming, and a hundred reasons to celebrate today.",
  },
  "another-orbit": {
    title: "Another Orbit",
    description: "Launch an illustrated rocket to reveal a birthday mission letter.",
    message: "A whole new trip around the sun begins today. I hope it takes you somewhere surprising, wonderful, and completely your own. Happy birthday!",
  },
  "birthday-record": {
    title: "Birthday Record",
    description: "Slip a vinyl record out of its sleeve to reveal birthday liner notes.",
    message: "If your year were a record, I'd play all the good moments twice. Here's to fresh discoveries, favorite people, and a soundtrack that's entirely yours. Happy birthday!",
  },
  "patisserie-box": {
    title: "Patisserie Box",
    description: "Lift the lid of a striped Parisian pastry box for a sweet birthday note.",
    message: "Wishing you a day full of sweet little treats, warm coffee, and every good surprise this new year has saved for you. Happy birthday!",
  },
  "birthday-sparkler": {
    title: "Birthday Sparkler",
    description: "Ignite a twilight rooftop sparkler to light up a celebratory birthday note.",
    message: "Here's to a year that sparkles as brightly as you do. So lucky to celebrate another lap around the sun with you tonight.",
  },
  "instant-keepsake": {
    title: "Instant Keepsake",
    description: "Press a vintage instant camera shutter to develop a keepsake birthday print.",
    message: "Here's to another year of favorite snapshots, late-night laughs, and memories worth keeping forever. Happy birthday!",
  },
  "festive-cracker": {
    title: "Festive Cracker",
    description: "Pull apart a marbled emerald party cracker to reveal a gilded birthday fortune.",
    message: "Consider this your official birthday fortune: big laughs, good food, and wonderful news are headed straight your way this year.",
  },
  "music-box": {
    title: "Heirloom Music Box",
    description: "Wind a brass key to hinge open an inlaid walnut music box and reveal a note.",
    message: "Winding up a little birthday melody just for you. Wishing you a gentle, joyful year filled with your favorite songs.",
  },
  "wish-balloons": {
    title: "Wish Balloons",
    description: "Release a painted bouquet of golden-hour balloons to lift a birthday wish into view.",
    message: "Sending up a whole sky full of good wishes today—may this next year lift you higher and bring everything you've been hoping for.",
  },
  "starlight-globe": {
    title: "Starlight Globe",
    description: "Shake an antique glass starlight dome to swirl golden dust and light up a birthday wish.",
    message: "Wishing you a whole little world of quiet magic, bright candles, and wishes that come true all year long. Happy birthday!",
  },
  "birthday-pinata": {
    title: "Star Piñata",
    description: "Swing a hand-painted star piñata three times to burst open confetti and reveal a birthday note.",
    message: "Wishing you a year bursting with loud laughs, sunlit afternoons, and every sweet surprise you've been hoping for. Happy birthday!",
  },
  "cake-ribbon-pull": {
    title: "Cake Ribbon Pull",
    description: "Pull one of three silk ribbons tucked beneath a frosted celebration cake to draw out a lucky gold charm.",
    message: "You drew a lucky birthday charm! May this next year bring sweet treats, warm coffee, and wonderful surprises. Happy birthday!",
  },
  "lucky-year-ticket": {
    title: "Lucky Year Ticket",
    description: "Scratch the brushed gold-leaf seal on a letterpress birthday ticket to reveal your birthday message.",
    message: "No luck needed—you already make every year brighter just by being in it. Wishing you the happiest day and year ahead!",
  },
  "birthday-capsule": {
    title: "Wish Capsule Machine",
    description: "Turn the brass dial on a pastel French capsule dispenser to tumble out and pop open a translucent birthday wish capsule.",
    message: "You turned the brass dial and unlocked a whole new year of good surprises, warm coffee, and favorite people. Happy birthday!",
  },
  "cherry-on-top": {
    title: "Cherry on Top",
    description: "Drop a glossy painted ruby cherry onto a Parisian parlor ice cream sundae to burst sprinkles and light a birthday sparkler.",
    message: "Wishing you the sweetest birthday—extra fudge, loud laughs, and every good thing piled right on top of this next chapter.",
  },
  "birthday-fireworks": {
    title: "Midnight Fireworks",
    description: "Tap three spots across a candlelit twilight harbor sky to burst luminous willow fireworks and unveil a starlit birthday note.",
    message: "Here's to a year that lights up the whole sky. So grateful to celebrate another trip around the sun with you tonight!",
  },
};

export const birthdayArtTemplates: readonly CardTemplate[] = birthdayArtSlugs.map((slug) => ({
  slug,
  title: details[slug].title,
  description: details[slug].description,
  collection: "birthday",
  occasions: ["birthday"],
  theme: "birthday",
}));

export const birthdayArtDemo: Readonly<Record<BirthdayArtSlug, CardPersonalization>> =
  Object.fromEntries(birthdayArtSlugs.map((slug) => [slug, {
    recipientName: "Happy Birthday, Jamie!",
    senderName: "— Taylor",
    message: details[slug].message,
  }])) as Record<BirthdayArtSlug, CardPersonalization>;
