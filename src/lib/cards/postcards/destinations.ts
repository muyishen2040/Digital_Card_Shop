import type { CardPersonalization, CardTemplate, CityPostcardDesign } from "@/types/card";
import { HONG_KONG_DEMO, HONG_KONG_POSTCARD_SLUG, hongKongPostcardDesign } from "./hong-kong";
import { TAIPEI_DEMO, TAIPEI_POSTCARD_SLUG, taipeiPostcardDesign } from "./taipei";

/** One manifest per public destination; release timing and upload batches are not catalog concepts. */
export interface CityPostcardManifest {
  readonly slug: string;
  readonly description: string;
  readonly postcard: CityPostcardDesign;
  readonly postcardDemo: Readonly<CardPersonalization>;
}

/** Append future destinations here; their artwork always lives in a matching city directory. */
export const cityPostcardManifests: readonly CityPostcardManifest[] = [
  {
    slug: HONG_KONG_POSTCARD_SLUG,
    description: "Victoria Harbour at night, with a handwritten note on the illustrated reverse.",
    postcard: hongKongPostcardDesign,
    postcardDemo: HONG_KONG_DEMO,
  },
  {
    slug: TAIPEI_POSTCARD_SLUG,
    description: "Taipei 101 at sunset and a painted Dadaocheng streetscape on the reverse.",
    postcard: taipeiPostcardDesign,
    postcardDemo: TAIPEI_DEMO,
  },
  {
    "slug": "city-postcard-kyoto",
    "description": "A lantern-lit view of Yasaka Pagoda, with Arashiyama's river and bridge painted on the reverse.",
    "postcard": {
      "city": "Kyoto",
      "countryOrRegion": "Japan",
      "sceneCaption": "Yasaka Pagoda at sunset",
      "frontImage": "/cards/city-postcards/kyoto/front.webp",
      "backImage": "/cards/city-postcards/kyoto/back.webp",
      "frontAlt": "Vintage Kyoto postcard showing Yasaka Pagoda above a traditional lantern-lit street at sunset, with cherry blossoms and a painted city vignette.",
      "backAlt": "Warm watercolor stationery with cherry blossoms and an illustration of Togetsukyo Bridge over the Arashiyama river at the bottom.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe old streets of Kyoto are glowing at sunset, and the river seems to carry the evening along. I thought of you."
    }
  },
  {
    "slug": "city-postcard-seoul",
    "description": "The lights of Namsan Tower above Seoul, paired with a painted Bukchon Hanok streetscape.",
    "postcard": {
      "city": "Seoul",
      "countryOrRegion": "South Korea",
      "sceneCaption": "Namsan Tower at dusk",
      "frontImage": "/cards/city-postcards/seoul/front.webp",
      "backImage": "/cards/city-postcards/seoul/back.webp",
      "frontAlt": "Vintage Seoul postcard showing N Seoul Tower illuminated above a twilight skyline, with a small painted city view on ivory paper.",
      "backAlt": "Warm watercolor stationery with a Korean decorative tassel, traditional tiled roofs and a painted Bukchon Hanok Village street below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nSeoul is turning blue and gold as the evening lights come on. I hope we can wander these streets together someday."
    }
  },
  {
    "slug": "city-postcard-paris",
    "description": "An evening view of the Eiffel Tower and the Seine, with a painted riverside café on the reverse.",
    "postcard": {
      "city": "Paris",
      "countryOrRegion": "France",
      "sceneCaption": "Eiffel Tower at dusk",
      "frontImage": "/cards/city-postcards/paris/front.webp",
      "backImage": "/cards/city-postcards/paris/back.webp",
      "frontAlt": "Vintage Paris postcard showing the Eiffel Tower glowing beside the Seine at dusk, with a small painted tower and rooftops below.",
      "backAlt": "Warm watercolor stationery with a small illustration of a Parisian riverside café, bridge and the Eiffel Tower along the lower edge.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe lights are coming on along the Seine, and Paris feels softer in the evening. This little view made me think of you."
    }
  },
  {
    "slug": "city-postcard-san-francisco",
    "description": "A sunset over the Golden Gate Bridge, with a painted cable car and Victorian houses on the reverse.",
    "postcard": {
      "city": "San Francisco",
      "countryOrRegion": "United States",
      "sceneCaption": "Golden Gate at sunset",
      "frontImage": "/cards/city-postcards/san-francisco/front.webp",
      "backImage": "/cards/city-postcards/san-francisco/back.webp",
      "frontAlt": "Vintage San Francisco postcard showing the Golden Gate Bridge above fog at sunset, with a small painted bridge vignette below.",
      "backAlt": "Warm watercolor stationery with a painted San Francisco cable car, Victorian houses and a distant bridge along the lower quarter.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe bridge is glowing through the fog, and the hills are full of little surprises. It would be more fun exploring them with you."
    }
  },
  {
    "slug": "city-postcard-singapore",
    "description": "Marina Bay's illuminated skyline, paired with colorful Peranakan shophouses on the reverse.",
    "postcard": {
      "city": "Singapore",
      "countryOrRegion": "Singapore",
      "sceneCaption": "Marina Bay at twilight",
      "frontImage": "/cards/city-postcards/singapore/front.webp",
      "backImage": "/cards/city-postcards/singapore/back.webp",
      "frontAlt": "Vintage Singapore postcard showing Marina Bay Sands, the Singapore Flyer and bright skyline reflections at twilight, with a painted waterfront vignette.",
      "backAlt": "Warm watercolor stationery with an orchid and a painted row of colorful Peranakan shophouses across the bottom.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nMarina Bay is shining tonight, and every street seems to hold a new color. I wish we could see it all together."
    }
  },
  {
    "slug": "city-postcard-tokyo",
    "description": "Tokyo Tower glowing at twilight with Mount Fuji on the horizon, paired with a painted lantern-lit alley on the reverse.",
    "postcard": {
      "city": "Tokyo",
      "countryOrRegion": "Japan",
      "sceneCaption": "Tokyo Tower at twilight",
      "frontImage": "/cards/city-postcards/tokyo/front.webp",
      "backImage": "/cards/city-postcards/tokyo/back.webp",
      "frontAlt": "Vintage Tokyo postcard showing Tokyo Tower glowing above the twilight skyline with Mount Fuji in the distance, cherry blossoms, and a painted lantern alley vignette below.",
      "backAlt": "Warm watercolor stationery with a delicate cherry-blossom sprig at the top and a painted lantern-lit Tokyo alley at twilight along the bottom.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nTokyo Tower just lit up against the evening sky, and the side alleys are glowing with lanterns. Saving a quiet coffee spot for us next time."
    }
  },
  {
    "slug": "city-postcard-london",
    "description": "Tower Bridge above the River Thames at dusk, paired with a painted cobblestone mews and red telephone box on the reverse.",
    "postcard": {
      "city": "London",
      "countryOrRegion": "United Kingdom",
      "sceneCaption": "Tower Bridge at dusk",
      "frontImage": "/cards/city-postcards/london/front.webp",
      "backImage": "/cards/city-postcards/london/back.webp",
      "frontAlt": "Vintage London postcard showing Tower Bridge illuminated above the River Thames at golden-hour dusk, with a painted Tower Bridge and Big Ben vignette below.",
      "backAlt": "Warm watercolor stationery with a Tudor-rose sprig at the top and a painted London cobblestone mews street with a red telephone box and glowing streetlamp below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe sky over the Thames turned soft rose and gold as the bridge lights came on. Sending a warm hello from London."
    }
  },
  {
    "slug": "city-postcard-venice",
    "description": "The Grand Canal at golden hour, paired with a painted Venetian footbridge and moored gondola on the reverse.",
    "postcard": {
      "city": "Venice",
      "countryOrRegion": "Italy",
      "sceneCaption": "Grand Canal at golden hour",
      "frontImage": "/cards/city-postcards/venice/front.webp",
      "backImage": "/cards/city-postcards/venice/back.webp",
      "frontAlt": "Vintage Venice postcard showing the Grand Canal and Basilica di Santa Maria della Salute glowing at golden hour, with a painted arched footbridge and gondola vignette below.",
      "backAlt": "Warm watercolor stationery with an olive-branch sprig at the top and a painted Venetian side canal, stone footbridge, and resting gondola along the bottom.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nGolden light is dancing across the Grand Canal and every bridge feels like a quiet painting. Thought of you as the gondolas drifted past."
    }
  },
  {
    "slug": "city-postcard-new-york",
    "description": "The Statue of Liberty glowing above New York Harbor at sunset, paired with an autumn brownstone street and yellow cab on the reverse.",
    "postcard": {
      "city": "New York",
      "countryOrRegion": "United States",
      "sceneCaption": "Statue of Liberty at sunset",
      "frontImage": "/cards/city-postcards/new-york/front.webp",
      "backImage": "/cards/city-postcards/new-york/back.webp",
      "frontAlt": "Vintage New York postcard showing the Statue of Liberty and Lower Manhattan skyline at golden sunset, with a painted Brooklyn Bridge and harbor vignette below.",
      "backAlt": "Warm watercolor stationery with an autumn maple-and-ginkgo sprig at the top and a painted Manhattan brownstone street with glowing lamps and a yellow cab below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe skyline is glowing gold across the harbor and the streets feel alive with autumn light. Saving a warm coffee walk for the next time we meet."
    }
  },
  {
    "slug": "city-postcard-vancouver",
    "description": "Downtown Vancouver's illuminated skyline against snow-dusted North Shore mountains, paired with a painted seawall and seaplane on the reverse.",
    "postcard": {
      "city": "Vancouver",
      "countryOrRegion": "Canada",
      "sceneCaption": "Downtown skyline at twilight",
      "frontImage": "/cards/city-postcards/vancouver/front.webp",
      "backImage": "/cards/city-postcards/vancouver/back.webp",
      "frontAlt": "Vintage Vancouver postcard showing the illuminated downtown skyline, Canada Place sails, and snow-dusted North Shore mountains at pink-gold twilight, with a painted skyline vignette below.",
      "backAlt": "Warm watercolor stationery with a maple-leaf sprig at the top and a painted Vancouver waterfront seawall, evergreen pines, and coastal seaplane at dusk below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe mountains turned soft rose behind the city lights as evening settled over the harbour. Thinking of you from the coast."
    }
  },
  {
    "slug": "city-postcard-santorini",
    "description": "Oia's whitewashed cliffs and cobalt blue domes at sunset, paired with a painted blue courtyard door and bougainvillea on the reverse.",
    "postcard": {
      "city": "Santorini",
      "countryOrRegion": "Greece",
      "sceneCaption": "Oia cliffs at sunset",
      "frontImage": "/cards/city-postcards/santorini/front.webp",
      "backImage": "/cards/city-postcards/santorini/back.webp",
      "frontAlt": "Vintage Santorini postcard showing Oia's whitewashed houses, blue domes, and bougainvillea overlooking the Aegean sunset, with a painted caldera vignette below.",
      "backAlt": "Warm watercolor stationery with a magenta bougainvillea sprig at the top and a painted whitewashed Santorini arch, cobalt blue door, and sea view below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe cliffs are glowing soft coral above the Aegean and every quiet alleyway smells of warm salt air. Sending a little sunshine your way."
    }
  },
  {
    "slug": "city-postcard-amalfi",
    "description": "Positano's pastel cliffside villas and coastal lemon trees at golden hour, paired with a sunlit lemon terrace overlooking the sea on the reverse.",
    "postcard": {
      "city": "Amalfi",
      "countryOrRegion": "Italy",
      "sceneCaption": "Positano coast at golden hour",
      "frontImage": "/cards/city-postcards/amalfi/front.webp",
      "backImage": "/cards/city-postcards/amalfi/back.webp",
      "frontAlt": "Vintage Amalfi postcard showing Positano's pastel cliffside villas and lemon branches overlooking the sparkling cobalt sea, with a painted coastal bay vignette below.",
      "backAlt": "Warm watercolor stationery with a golden lemon sprig at the top and a painted Amalfi stone terrace with potted lemon trees overlooking Positano and the sea below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nAfternoon sun is pouring across the cliffs and the air is bright with coastal lemons. Wishing you an unhurried week ahead."
    }
  },
  {
    "slug": "city-postcard-sydney",
    "description": "Sydney Opera House sails and Harbour Bridge at coral twilight, paired with a painted green-and-gold harbour ferry on the reverse.",
    "postcard": {
      "city": "Sydney",
      "countryOrRegion": "Australia",
      "sceneCaption": "Sydney Harbour at twilight",
      "frontImage": "/cards/city-postcards/sydney/front.webp",
      "backImage": "/cards/city-postcards/sydney/back.webp",
      "frontAlt": "Vintage Sydney postcard showing the Opera House sails and Harbour Bridge glowing at twilight with a ferry crossing, and a painted harbour vignette below.",
      "backAlt": "Warm watercolor stationery with a eucalyptus sprig at the top and a painted green-and-gold Sydney Harbour ferry gliding past pier pilings with the Opera House in the distance.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nThe harbour sails caught the last pink light of dusk while the ferries traced golden ripples across the water. Sending warm greetings from Sydney."
    }
  },
  {
    "slug": "city-postcard-prague",
    "description": "Charles Bridge and Prague Castle spires at golden dawn, paired with a painted cobbled Old Town lane on the reverse.",
    "postcard": {
      "city": "Prague",
      "countryOrRegion": "Czechia",
      "sceneCaption": "Charles Bridge at dawn",
      "frontImage": "/cards/city-postcards/prague/front.webp",
      "backImage": "/cards/city-postcards/prague/back.webp",
      "frontAlt": "Vintage Prague postcard showing Charles Bridge, stone gothic towers, and Prague Castle above misty golden Vltava reflections, with a painted Old Town vignette below.",
      "backAlt": "Warm watercolor stationery with a linden-leaf sprig at the top and a painted cobbled Prague Old Town lane with baroque facades and gothic spires below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nMorning mist is lifting gently off the river and the Old Town spires look gilded in the early sun. Thought of you as the city woke up."
    }
  },
  {
    "slug": "city-postcard-barcelona",
    "description": "Sagrada Família glowing honey-amber at sunset, paired with painted sandstone Eixample balconies and palms on the reverse.",
    "postcard": {
      "city": "Barcelona",
      "countryOrRegion": "Spain",
      "sceneCaption": "Sagrada Família at sunset",
      "frontImage": "/cards/city-postcards/barcelona/front.webp",
      "backImage": "/cards/city-postcards/barcelona/back.webp",
      "frontAlt": "Vintage Barcelona postcard showing Sagrada Família glowing in warm sunset light above Mediterranean rooftops, with a painted sandstone balcony and palm vignette below.",
      "backAlt": "Warm watercolor stationery with an olive-and-tile corner motif at the top and a painted sunlit Barcelona street corner with wrought-iron balconies and palms below.",
      "frontTitleInArtwork": true
    },
    "postcardDemo": {
      "recipientName": "Dear Friend,",
      "senderName": "— A friend",
      "message": "Wish you were here.\nLate afternoon light is turning every sandstone balcony warm honey and the plazas are humming softly. Hope you are having a bright week."
    }
  },
];

export const cityPostcardTemplates: readonly CardTemplate[] = cityPostcardManifests.map(
  ({ slug, description, postcard, postcardDemo }): CardTemplate => ({
    slug,
    title: `Greetings from ${postcard.city}`,
    collection: "city-postcards",
    occasions: ["travel", "friendship", "everyday"],
    description,
    theme: "city-postcard",
    postcard,
    postcardDemo,
  }),
);
