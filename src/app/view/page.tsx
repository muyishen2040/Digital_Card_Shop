import type { Metadata } from "next";
import { KeepsakeHashViewer } from "./KeepsakeHashViewer";

export const metadata: Metadata = {
  title: "A little moment for you",
  description: "Someone sent you a private interactive greeting card.",
  robots: { index: false, follow: false, noarchive: true },
};

/**
 * Standalone distraction-free keepsake viewer using `#<token>` URL fragments
 * (so bearer tokens never hit server logs) and `#demo=<slug>` previews.
 */
export default function StandaloneKeepsakeViewPage() {
  return <KeepsakeHashViewer />;
}
