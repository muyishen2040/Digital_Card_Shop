import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BIRTHDAY_ARTWORK_SRCS, BIRTHDAY_SPRITE_SRCS } from "@/components/cards/birthday/BirthdayArtCard";
import { ANIMAL_ARTWORK_SRCS, ANIMAL_SPRITE_SRCS } from "@/components/cards/cute-animals/AnimalArtCard";
import { GENERAL_ARTWORK_SRCS, GENERAL_SPRITE_SRCS } from "@/components/cards/general/GeneralArtCard";
import { SKY_ARTWORK_SRC } from "@/components/cards/sky/SkyCard";
import { SUNSHINE_ARTWORK_SRC, SUNSHINE_SPRITE_SRCS } from "@/components/cards/sunshine/SunshineCard";
import { WISH_ARTWORK_SRC } from "@/components/cards/wish/WishCard";
import { cardTemplates } from "./catalog";

/** Pinned SHA-256 hashes for reviewed Atelier Gouache general and birthday backdrops. */
const approvedCardArtwork = [
  {
    collection: "general",
    slug: "little-sunshine",
    url: SUNSHINE_ARTWORK_SRC,
    sha256: "eadf19da6e650bfbbbc5af5d8a732ffaf9c48d391473c9f86de74a1cf7aeb538",
  },
  {
    collection: "general",
    slug: "same-sky",
    url: SKY_ARTWORK_SRC,
    sha256: "be5bb6c4e4d5cbedf40ec5a5f153e7d521c71891ae0a0f07ee5f87fce91a0831",
  },
  {
    collection: "general",
    slug: "paper-lantern",
    url: GENERAL_ARTWORK_SRCS["paper-lantern"],
    sha256: "6195630586be2615b3420da9977b6655d889bc08c03877cb3c11d51c1eef2c87",
  },
  {
    collection: "general",
    slug: "heres-to-you",
    url: GENERAL_ARTWORK_SRCS["heres-to-you"],
    sha256: "e4d9cb27b788c920a002c0bb13d1ba14393ec50cc42f3804e7da61102c0b83fb",
  },
  {
    collection: "general",
    slug: "raise-a-glass",
    url: GENERAL_ARTWORK_SRCS["raise-a-glass"],
    sha256: "438ffd49ad92eb10a76a812aa722ff1c3e7f52bd6e6dc75fa434592132b2e226",
  },
  {
    collection: "general",
    slug: "sunlit-shutters",
    url: GENERAL_ARTWORK_SRCS["sunlit-shutters"],
    sha256: "5d89e16192ca4da3e8fab667696b4cf7dcd28bffe6c83cda944b04ee3067342b",
  },
  {
    collection: "general",
    slug: "firefly-jar",
    url: GENERAL_ARTWORK_SRCS["firefly-jar"],
    sha256: "1ba788271273eb1cf3e0f92f71505390e023f19b4fe35c8ac1e7998935e106eb",
  },
  {
    collection: "general",
    slug: "rainy-window",
    url: GENERAL_ARTWORK_SRCS["rainy-window"],
    sha256: "1b9ca7582f7787d0144a2973a265f4ef3a0e1a27d6931d41c6217dfbe817261a",
  },
  {
    collection: "general",
    slug: "paper-boat",
    url: GENERAL_ARTWORK_SRCS["paper-boat"],
    sha256: "623e677c8ec85d8b20b1de781c3fba0ab34cec568c3df3161ce8e9667f08ab6d",
  },
  {
    collection: "general",
    slug: "brass-compass",
    url: GENERAL_ARTWORK_SRCS["brass-compass"],
    sha256: "711d5f836cbac5508839bd036c8590a3247734fb53d2a81acfbcf1340724ab68",
  },
  {
    collection: "general",
    slug: "between-the-pages",
    url: GENERAL_ARTWORK_SRCS["between-the-pages"],
    sha256: "f8155c3f3edf95f228fcb954aab958f3518af288f1900161f72cc46418c40a4e",
  },
  {
    collection: "general",
    slug: "morning-pour",
    url: GENERAL_ARTWORK_SRCS["morning-pour"],
    sha256: "7ea673852a0d897e268c0beb179f78d7ea03932efc0f95d24a6fa081496dfbcc",
  },
  {
    collection: "general",
    slug: "sun-prism",
    url: GENERAL_ARTWORK_SRCS["sun-prism"],
    sha256: "88186b28380d72414127a0491ff7edf0bf9ee138661f7813f6586ac85902a431",
  },
  {
    collection: "general",
    slug: "paper-plane",
    url: GENERAL_ARTWORK_SRCS["paper-plane"],
    sha256: "2d6b8353fb1b0aa56649cc87c7d3ccb54b5022c3a819152bd96c1c39d264f8e6",
  },
  {
    collection: "general",
    slug: "dandelion-wish",
    url: GENERAL_ARTWORK_SRCS["dandelion-wish"],
    sha256: "b654ba14bbb99df8d3c9213f8a25880d43ebe64e24408e0747a3b00a3c6d7a10",
  },
  {
    collection: "general",
    slug: "little-sprout",
    url: GENERAL_ARTWORK_SRCS["little-sprout"],
    sha256: "350c462a7b22350f99908258e5701fb5edb4a635c190840295a76010ba438c38",
  },
  {
    collection: "birthday",
    slug: "make-a-wish",
    url: WISH_ARTWORK_SRC,
    sha256: "7c122da8beddd845588e79d7e5073658f5cf9c58515fad3dec3e9db69c70d1b8",
  },
  {
    collection: "birthday",
    slug: "velvet-encore",
    url: BIRTHDAY_ARTWORK_SRCS["velvet-encore"],
    sha256: "ef7431a93c8d21a121a7e50d4c210ad488e6279a3c45f3fbd5c9f834769e87f8",
  },
  {
    collection: "birthday",
    slug: "birthday-bloom",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-bloom"],
    sha256: "c8b5932a970c16f3f23ac6902a90b70a5351c8af94a4a35b081677b494340eb8",
  },
  {
    collection: "birthday",
    slug: "golden-parcel",
    url: BIRTHDAY_ARTWORK_SRCS["golden-parcel"],
    sha256: "8eae9c4f84fba1f613d9c7e3783f34baf5a3065525d318e162e173671670283f",
  },
  {
    collection: "birthday",
    slug: "another-orbit",
    url: BIRTHDAY_ARTWORK_SRCS["another-orbit"],
    sha256: "bd44ceacc52065cd0355f4fb901466e935a441cddfcbca9ecd99a490a5baae90",
  },
  {
    collection: "birthday",
    slug: "birthday-record",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-record"],
    sha256: "3e7265ffff0a196cf518c05e979c93cf3826bf74419afe61f98eb74d429afdb5",
  },
  {
    collection: "birthday",
    slug: "patisserie-box",
    url: BIRTHDAY_ARTWORK_SRCS["patisserie-box"],
    sha256: "fccc193f248796f4cc6608e5df9846b6b5a2943214c53f4967800b3c21f3378d",
  },
  {
    collection: "birthday",
    slug: "birthday-sparkler",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-sparkler"],
    sha256: "09a2ffafac4f9735f424d77f8e8c1996024e31916d61b4d030e62aba25f30234",
  },
  {
    collection: "birthday",
    slug: "instant-keepsake",
    url: BIRTHDAY_ARTWORK_SRCS["instant-keepsake"],
    sha256: "c431be62c0ef50d1b579d63f25ae92b9ae0a62205db29371a5c8d7d4dd5a853e",
  },
  {
    collection: "birthday",
    slug: "festive-cracker",
    url: BIRTHDAY_ARTWORK_SRCS["festive-cracker"],
    sha256: "eefc986fe805bc82aac9fcae56d96b8e081879f8d21f3afb5453e8dfbe1b9554",
  },
  {
    collection: "birthday",
    slug: "music-box",
    url: BIRTHDAY_ARTWORK_SRCS["music-box"],
    sha256: "32346c6b498982c3ec1c63bf912a2905ed2236091375ec99d623725281cb953c",
  },
  {
    collection: "birthday",
    slug: "wish-balloons",
    url: BIRTHDAY_ARTWORK_SRCS["wish-balloons"],
    sha256: "e45ea02b73c613e4f72b561f20182c7028dbdf4ef20ea995bccf4c0e159f9235",
  },
  {
    collection: "birthday",
    slug: "starlight-globe",
    url: BIRTHDAY_ARTWORK_SRCS["starlight-globe"],
    sha256: "91d8d87116b448cbc19d4dc634e7b7e4b18fb33a6f5231eadf6a6cd40d5141bf",
  },
  {
    collection: "birthday",
    slug: "birthday-pinata",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-pinata"],
    sha256: "936e418ee833a3ee5c5ad53d537b63b3bb07a3adf6292e9f47753f7831ea401c",
  },
  {
    collection: "birthday",
    slug: "cake-ribbon-pull",
    url: BIRTHDAY_ARTWORK_SRCS["cake-ribbon-pull"],
    sha256: "bfe4ad3cfa65cc9d9fb8f55a1cbb87e176785730ca084a6cbf2df0a7fbec5417",
  },
  {
    collection: "birthday",
    slug: "lucky-year-ticket",
    url: BIRTHDAY_ARTWORK_SRCS["lucky-year-ticket"],
    sha256: "1c6116bdb41b74ee01880c10af1e6c99494a0c9e757a7ef88d266f74eb9e5d70",
  },
  {
    collection: "birthday",
    slug: "birthday-capsule",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-capsule"],
    sha256: "74c03996bff2e9c7208382e69b9d09619984f4b500e5de0b087543822f2ca743",
  },
  {
    collection: "birthday",
    slug: "cherry-on-top",
    url: BIRTHDAY_ARTWORK_SRCS["cherry-on-top"],
    sha256: "4347a52e3331e201ba59dcbe952cf96365134a9cf102ece656b3ad4e0955e0e5",
  },
  {
    collection: "birthday",
    slug: "birthday-fireworks",
    url: BIRTHDAY_ARTWORK_SRCS["birthday-fireworks"],
    sha256: "ead46029c99b67cf4c5a1e77d1ed2974762043c25de4e24e791b2c9a5faf4cbc",
  },
  {
    collection: "cute-animals",
    slug: "peek-a-boo-cat",
    url: ANIMAL_ARTWORK_SRCS["peek-a-boo-cat"],
    sha256: "357b1efe2520e14006aea5c755c9b30279e57d0326fb9f17b422b05b75001542",
  },
  {
    collection: "cute-animals",
    slug: "otters-pearl",
    url: ANIMAL_ARTWORK_SRCS["otters-pearl"],
    sha256: "7ce4c6ada92c61ac98a1d79d4d6c85d33119d9034e80cc3683eff498ef14777a",
  },
  {
    collection: "cute-animals",
    slug: "teacup-red-panda",
    url: ANIMAL_ARTWORK_SRCS["teacup-red-panda"],
    sha256: "48890853979a8b8b0662ea4460814a04879743ac3f7c204a11dac6dede1b10c3",
  },
  {
    collection: "cute-animals",
    slug: "shiba-mailman",
    url: ANIMAL_ARTWORK_SRCS["shiba-mailman"],
    sha256: "1df85ad63b96bb605d44da4a7ff43db94f444708a0308aa009f7f19f51bf7494",
  },
  {
    collection: "cute-animals",
    slug: "lily-pad-frog",
    url: ANIMAL_ARTWORK_SRCS["lily-pad-frog"],
    sha256: "df5418988c3340c7dc660f8cb85d8607530260f05156f74e9ea7de6991c7f204",
  },
  {
    collection: "cute-animals",
    slug: "capybara-onsen",
    url: ANIMAL_ARTWORK_SRCS["capybara-onsen"],
    sha256: "e27e500426e7dec360ff096a99e36787153902aa3a29cfc993e60e5fdbc793f5",
  },
  {
    collection: "cute-animals",
    slug: "baker-bunny",
    url: ANIMAL_ARTWORK_SRCS["baker-bunny"],
    sha256: "273a260e6c8f8918d601a7926ccfafe505b3cddcf2a8ccd1e8cdb41594f5da1f",
  },
  {
    collection: "cute-animals",
    slug: "pigeon-post",
    url: ANIMAL_ARTWORK_SRCS["pigeon-post"],
    sha256: "86a1f0c3c99613934d3e29ca15fa74b7c06194bd37264b508a3d1ba0cb819994",
  },
  {
    collection: "cute-animals",
    slug: "penguin-slide",
    url: ANIMAL_ARTWORK_SRCS["penguin-slide"],
    sha256: "1bf88aae05e227cbf9bd67b4ea0c8eca0304f339b5a7333710519dc31915cf03",
  },
  {
    collection: "cute-animals",
    slug: "hedgehog-hug",
    url: ANIMAL_ARTWORK_SRCS["hedgehog-hug"],
    sha256: "e6ec775af9c606a2da5d95ecaf6f8901a1a04cc912f31e80ecb01bcb332caf54",
  },
  {
    collection: "cute-animals",
    slug: "hamster-stash",
    url: ANIMAL_ARTWORK_SRCS["hamster-stash"],
    sha256: "0c937fed43e1bc71f356fabb598a9d9480487f5e01463e26242bb8e8a7a37321",
  },
  {
    collection: "cute-animals",
    slug: "snail-mail",
    url: ANIMAL_ARTWORK_SRCS["snail-mail"],
    sha256: "56a1c7b79fe203880d52a59640d90c3c631163707c65b8fc64ce35d9c80d7f4b",
  },
  {
    collection: "cute-animals",
    slug: "honey-bear",
    url: ANIMAL_ARTWORK_SRCS["honey-bear"],
    sha256: "78a45a772b40c17ca78e44a8f79cd34d5aa54838934d796ee3f8afc9edf4dd75",
  },
  {
    collection: "cute-animals",
    slug: "acorn-squirrel",
    url: ANIMAL_ARTWORK_SRCS["acorn-squirrel"],
    sha256: "0fcea8ea01aa29e38600f4516110f864768ce40e413e5278bba3a017942cac59",
  },
  {
    collection: "cute-animals",
    slug: "daisy-duckling",
    url: ANIMAL_ARTWORK_SRCS["daisy-duckling"],
    sha256: "bc4d3ca3c93de314582bdd110d1a23c2f758cfd6a626653d3a057c3e00d39be2",
  },
] as const;

/** Pinned SHA-256 hashes for hand-painted transparent foreground sprites. */
const approvedForegroundSprites = [
  {
    name: "little-sunshine-open",
    url: SUNSHINE_SPRITE_SRCS.open,
    sha256: "df44b0cb0f9e5cdbf8901457d949bea2f05f557d07fa51948a61d6ec53f01a23",
  },
  {
    name: "little-sunshine-flap",
    url: SUNSHINE_SPRITE_SRCS.flap,
    sha256: "2f3ac9f2ea8b6df951c2e49037ba1aa926d58cdb0941b6ec6f9e184cd663d0df",
  },
  {
    name: "another-orbit-rocket",
    url: BIRTHDAY_SPRITE_SRCS.anotherOrbitRocket,
    sha256: "6733b0c9a0910c8f98b05183cfa88ed92b4fd579a284d74aa54c5ab5580e3a32",
  },
  {
    name: "birthday-bloom-open",
    url: BIRTHDAY_SPRITE_SRCS.birthdayBloomOpen,
    sha256: "25b4376c261e3aa5c7d9ac0f51742f69a32977a99fb79ba5eb00b43e1bd86ccf",
  },
  {
    name: "velvet-encore-stage",
    url: BIRTHDAY_SPRITE_SRCS.velvetEncoreStage,
    sha256: "db9948364b68dcfab3acc26ac0bc96640c49bea510e3e6cc0ce15ae3159a7e0f",
  },
  {
    name: "velvet-encore-arch",
    url: BIRTHDAY_SPRITE_SRCS.velvetEncoreArch,
    sha256: "8549c9cf63a8f6ad1f3d7ac8b506e73ee669ad58d7c047fe2b9721f82d36cad7",
  },
  {
    name: "velvet-encore-curtain-left",
    url: BIRTHDAY_SPRITE_SRCS.velvetEncoreCurtainLeft,
    sha256: "f0bac3e8ba7ee271abeb62ed5f948f1f2ccb1ec5f0a6c94a9a0a2c9ee34a2530",
  },
  {
    name: "velvet-encore-curtain-right",
    url: BIRTHDAY_SPRITE_SRCS.velvetEncoreCurtainRight,
    sha256: "98a905437ecfa3935aabd60b8a411b058d673a42d32bc386bdbcfb962ae35569",
  },
  {
    name: "paper-lantern-prop",
    url: GENERAL_SPRITE_SRCS.paperLanternProp,
    sha256: "adf3664bae92c63c8e1231ab03e939ae514999de3d0402897a74b6402ac95046",
  },
  {
    name: "heres-to-you-bottle",
    url: GENERAL_SPRITE_SRCS.heresToYouBottle,
    sha256: "790ba89e35007df98f1525a7bbba6a649e07bd32c768a05c21676c3ebfa1fd4f",
  },
  {
    name: "heres-to-you-cork",
    url: GENERAL_SPRITE_SRCS.heresToYouCork,
    sha256: "4d45868babf28ae18f4191666e46f253db563212805db34adf4e98905153fec6",
  },
  {
    name: "raise-a-glass-coupe",
    url: GENERAL_SPRITE_SRCS.raiseAGlassCoupe,
    sha256: "1ff3be769eee69f8cbf09918067e70dff48a07779154bb7297db7973095b2cb6",
  },
  {
    name: "sunlit-shutters-frame",
    url: GENERAL_SPRITE_SRCS.sunlitShuttersFrame,
    sha256: "7110e666b9bcacd683761d333e0b04154388dadfc79def65c34ede243ec32cdd",
  },
  {
    name: "sunlit-shutters-left",
    url: GENERAL_SPRITE_SRCS.sunlitShuttersLeft,
    sha256: "1b3b581e0a9a15216b2b1d1218eb52fd1a82a7b7cef4e56b8ad0aafe4ca93f1f",
  },
  {
    name: "sunlit-shutters-right",
    url: GENERAL_SPRITE_SRCS.sunlitShuttersRight,
    sha256: "7102c8a29095a71246abba5473169e70c4cdeea89e034282763b61f2ff1f73a6",
  },
  {
    name: "firefly-jar-open",
    url: GENERAL_SPRITE_SRCS.fireflyJarOpen,
    sha256: "dfdcd4304a3e25715b9f545aca118137159534476e82591d795205b969cca28e",
  },
  {
    name: "firefly-jar-lid",
    url: GENERAL_SPRITE_SRCS.fireflyJarLid,
    sha256: "f2206d0f91e37cf57b6de6749617fe9670acc0bdb2311a213fcff8d47399aaba",
  },
  {
    name: "paper-boat-water",
    url: GENERAL_SPRITE_SRCS.paperBoatWater,
    sha256: "44b8d9cf5951e465cb108ddf60667358a763ac2c867e6fb5a3b4843ca560f304",
  },
  {
    name: "paper-boat-prop",
    url: GENERAL_SPRITE_SRCS.paperBoatProp,
    sha256: "cb151dfd2c671b6e0ee4e9ab24033406e588f44af78680773dd8ae6eb0b8bc32",
  },
  {
    name: "brass-compass-dial",
    url: GENERAL_SPRITE_SRCS.brassCompassDial,
    sha256: "b306355a71cc7cf16c9e367132a0df042be9ec62531dfbccf0fc1c070eb85219",
  },
  {
    name: "between-the-pages-open",
    url: GENERAL_SPRITE_SRCS.betweenThePagesOpen,
    sha256: "5ac30aed90dda44e6f3ed5eed66ab68325c386bb815a34e8370259dc47457d1b",
  },
  {
    name: "morning-pour-teapot",
    url: GENERAL_SPRITE_SRCS.morningPourTeapot,
    sha256: "139c4548be481c90eb9c9fc10636bf0327754d44d3a231818a7dc92c895380ce",
  },
  {
    name: "little-sprout-watering-can",
    url: GENERAL_SPRITE_SRCS.littleSproutWateringCan,
    sha256: "4c4fa489ec93c5553edad10072c65f48db9e27f9faf028d05ff42832387b5b6f",
  },
  {
    name: "little-sprout-bloom-blush",
    url: GENERAL_SPRITE_SRCS.littleSproutBloomBlush,
    sha256: "f5a18e4913fef2e8d8676413b5bc8a825679200665b52cf969b03604c209833f",
  },
  {
    name: "little-sprout-bloom-cream",
    url: GENERAL_SPRITE_SRCS.littleSproutBloomCream,
    sha256: "8fe00a4106946e860d805e7cd37d1d4bf52da91e9319716935f738d2d65f8474",
  },
  {
    name: "little-sprout-bloom-rose",
    url: GENERAL_SPRITE_SRCS.littleSproutBloomRose,
    sha256: "5afbd05711bd2e9251bbaba32c93e826317e99944ad6e812539d003fb50a1b1e",
  },
  {
    name: "little-sprout-bloom-daisy",
    url: GENERAL_SPRITE_SRCS.littleSproutBloomDaisy,
    sha256: "014d286eeaaa4ca789af330aa61d76fb867f079b653fa194522077ab4ccc5541",
  },
  {
    name: "little-sprout-bloom-daisy-2",
    url: GENERAL_SPRITE_SRCS.littleSproutBloomDaisy2,
    sha256: "c78cf7588435ccf6058e9ef8b83d330ac65cdf1ecd539a75b038d1f2f1a663d3",
  },
  {
    name: "little-sprout-bloom-buttercup",
    url: GENERAL_SPRITE_SRCS.littleSproutBloomButtercup,
    sha256: "7b5fc4ed29259800ba43c43c96bc2b7946eedc4c974606ab20e5159194e2a582",
  },
  {
    name: "patisserie-box-lid",
    url: BIRTHDAY_SPRITE_SRCS.patisserieBoxLid,
    sha256: "0ca460e4896b4536b882f3a7c8422d4d84d4a7411d6727a51fb9eb6278835c79",
  },
  {
    name: "patisserie-box-table",
    url: BIRTHDAY_SPRITE_SRCS.patisserieBoxTable,
    sha256: "41b41ac71520a90c043edf5e5cd442e3faa43a571dfdd6256f2908062b2de4c6",
  },
  {
    name: "festive-cracker-left",
    url: BIRTHDAY_SPRITE_SRCS.festiveCrackerLeft,
    sha256: "11924729b56b5610a96f9b6982d1500886f6449469ab8661bd9952e0594e110a",
  },
  {
    name: "festive-cracker-right",
    url: BIRTHDAY_SPRITE_SRCS.festiveCrackerRight,
    sha256: "00ea3f060b768362ca845587a65758d42e8ffabaa5ce3daef668b4c3f2513ac3",
  },
  {
    name: "festive-cracker-bg",
    url: BIRTHDAY_SPRITE_SRCS.festiveCrackerBg,
    sha256: "ef2c6b1ec9a3fff43c777f69927d9ef6ad108bc2d0706690b7238ebea46b0703",
  },
  {
    name: "music-box-lid",
    url: BIRTHDAY_SPRITE_SRCS.musicBoxLid,
    sha256: "d462fec1486286d7093be67e3bb79a1e3a35516e9ce3ac5addf0c9a974f14772",
  },
  {
    name: "music-box-base",
    url: BIRTHDAY_SPRITE_SRCS.musicBoxBase,
    sha256: "fa3201180432d03a864739e791243a250e4ed0c692cdecb96412d7b418da9028",
  },
  {
    name: "music-box-key",
    url: BIRTHDAY_SPRITE_SRCS.musicBoxKey,
    sha256: "7df758ed2a0696eebfa598f8c13ed60e61e194f7f0304288a2c5c25caaa10003",
  },
  {
    name: "wish-balloons-prop",
    url: BIRTHDAY_SPRITE_SRCS.wishBalloonsProp,
    sha256: "2d5a1c4d405db8ef414b3f823f6c90090ef6fd459bed4138632f35d1b2867322",
  },
  {
    name: "wish-balloons-sky",
    url: BIRTHDAY_SPRITE_SRCS.wishBalloonsSky,
    sha256: "e6d6c0225dd6f84a0d5b230df0e601ee6bedda46daac5b16bd96fdb91c324322",
  },
  {
    name: "cherry-on-top-cherry",
    url: BIRTHDAY_SPRITE_SRCS.cherryOnTopCherry,
    sha256: "cb4169fcbe89809f21c44a640544bb5608558fbd612f44d8039328df0b6c1db6",
  },
  {
    name: "peek-a-boo-cat-wall",
    url: ANIMAL_SPRITE_SRCS.peekABooCatWall,
    sha256: "f30e02498ba2abfb7489b34dcda4f0ab9e0900a2f6dbbf26133c9dfd85b3ea90",
  },
  {
    name: "peek-a-boo-cat-lid",
    url: ANIMAL_SPRITE_SRCS.peekABooCatLid,
    sha256: "276e0c4b2c1ce719572056c7aa1c6b56b5ef39346be7be87180c1889fed58a5f",
  },
  {
    name: "otters-pearl-water",
    url: ANIMAL_SPRITE_SRCS.ottersPearlWater,
    sha256: "e62ac4ac3ce0b92ed9ce68aff0ac0b8b6439d9380f708f2a26cc32f305f6d168",
  },
  {
    name: "otters-pearl-otter",
    url: ANIMAL_SPRITE_SRCS.ottersPearlOtter,
    sha256: "25f321c25f86ecb955c477adbf772cefde74bb59f954bafa5c56f349995d68b3",
  },
  {
    name: "teacup-red-panda-bg",
    url: ANIMAL_SPRITE_SRCS.teacupRedPandaBg,
    sha256: "d9386eeefaf3bae86ab7f1ba2a64b9b0ee7179ee5ad02bb2d16dc5e0a75ffb88",
  },
  {
    name: "teacup-red-panda-tail",
    url: ANIMAL_SPRITE_SRCS.teacupRedPandaTail,
    sha256: "7b49953eb8b897501bd2dcfe9f1def8f077666f6789847e92b3f491fe1096af8",
  },
  {
    name: "teacup-red-panda-head",
    url: ANIMAL_SPRITE_SRCS.teacupRedPandaHead,
    sha256: "0ed83cece6452f54d293e148a19b25e1c5c0e1c6f62bf79ddc9fd81af0318a59",
  },
  {
    name: "teacup-red-panda-cup",
    url: ANIMAL_SPRITE_SRCS.teacupRedPandaCup,
    sha256: "c5685ce5b5764a3cf2fe91e90db8f02470c32552b6bd6853265eacef0b1c8e59",
  },
  {
    name: "teacup-red-panda-tag",
    url: ANIMAL_SPRITE_SRCS.teacupRedPandaTag,
    sha256: "c8e8abed4f6926ded22f84b1575f73e951d381f6d0a7e63009a47ec89ae10448",
  },
  {
    name: "shiba-mailman-body",
    url: ANIMAL_SPRITE_SRCS.shibaMailmanBody,
    sha256: "587d09b63c1633c49e50880fa5ec59956a21425bb871350c0be7bcb79a9433de",
  },
  {
    name: "shiba-mailman-tail",
    url: ANIMAL_SPRITE_SRCS.shibaMailmanTail,
    sha256: "bc5eb8e741c89655fa8b4e585ff86e1857899c04fba5080e8fc8334a4f680424",
  },
  {
    name: "capybara-onsen-yuzu",
    url: ANIMAL_SPRITE_SRCS.capybaraOnsenYuzu,
    sha256: "82ac65f833e44f9c0865e88629ea2dfd6bb721e60cfbd37b1f9e4ccc1fefb483",
  },
  {
    name: "baker-bunny-hearth",
    url: ANIMAL_SPRITE_SRCS.bakerBunnyHearth,
    sha256: "14f2da8f240cc0b068c0843b4675be448113ab76b154a046c605186f73091d74",
  },
  {
    name: "baker-bunny-door-left",
    url: ANIMAL_SPRITE_SRCS.bakerBunnyDoorLeft,
    sha256: "793756c4aa2d0492dcba42e940c40ddbaf272354c25ed83b5f63db93d9c148a2",
  },
  {
    name: "baker-bunny-door-right",
    url: ANIMAL_SPRITE_SRCS.bakerBunnyDoorRight,
    sha256: "2a8d46e14f36441c767f357f26d6a2561a52213f03189ef679c804076a9cb5fd",
  },
  {
    name: "pigeon-post-bg",
    url: ANIMAL_SPRITE_SRCS.pigeonPostBg,
    sha256: "8345add1c2cbc80c1ab30d8acc8981c5156936a2ebc695fc17d9499c2cbd94a4",
  },
  {
    name: "pigeon-post-flying",
    url: ANIMAL_SPRITE_SRCS.pigeonPostFlying,
    sha256: "12f8c5fbfe964113645148797aff6d173a834059e73341568853716e0631b60d",
  },
  {
    name: "penguin-slide-bg",
    url: ANIMAL_SPRITE_SRCS.penguinSlideBg,
    sha256: "f09eb4e93ce016962eed02bf5e16e8f8747b19b1297b5d367b3f69e660e55c08",
  },
  {
    name: "penguin-slide-sliding",
    url: ANIMAL_SPRITE_SRCS.penguinSlideSliding,
    sha256: "a35d36fbbeb4615b4f1c7cc8a54ecd64e9d54ee7ec47e1897f427291dddfa241",
  },
  {
    name: "hedgehog-hug-awake",
    url: ANIMAL_SPRITE_SRCS.hedgehogHugAwake,
    sha256: "8fe95b15e8be4398f90fea9caa37c89b90cb2af0740ac7bb0d0549e2d21b9066",
  },
] as const;

function verifyWebp(url: string, sha256: string) {
  const path = resolve(process.cwd(), "public", url.slice(1));
  expect(existsSync(path), "Required artwork is missing: " + url).toBe(true);
  const bytes = readFileSync(path);
  expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
  expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha256);
}

describe("general and birthday card artwork integrity", () => {
  it("pins every published general and birthday card template", () => {
    const publishedSlugs = cardTemplates
      .filter((template) => template.collection !== "city-postcards")
      .map(({ slug }) => slug)
      .sort();
    expect(approvedCardArtwork.map(({ slug }) => slug).sort()).toEqual(publishedSlugs);
  });

  it.each(approvedCardArtwork)(
    "verifies the approved WebP artwork for $collection/$slug",
    ({ collection, slug, url, sha256 }) => {
      expect(url).toBe(`/cards/${collection}/${slug}.webp`);
      verifyWebp(url, sha256);
    },
  );

  it.each(approvedForegroundSprites)(
    "verifies the approved transparent foreground sprite for $name",
    ({ url, sha256 }) => {
      verifyWebp(url, sha256);
    },
  );
});
