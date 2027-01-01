import type { Metadata } from "next";
import { BetaSendStudio } from "./BetaSendStudio";

export const metadata: Metadata = {
  title: "Send a card — little moments",
  description: "Personalize and send a private interactive greeting card.",
  robots: { index: false, follow: false, noarchive: true },
};

export default function BetaSendPage() {
  return <BetaSendStudio />;
}
