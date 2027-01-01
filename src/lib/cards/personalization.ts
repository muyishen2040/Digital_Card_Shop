import type { CardPersonalization } from "@/types/card";
import { resolveCardTextSize } from "./text-size";

// Display bounds use Unicode code points, consistent with database storage.
// Recipient components never split an emoji from an otherwise valid message.
export const MAX_NAME_LENGTH = 40;
export const MAX_MESSAGE_LENGTH = 600;

export const SUNSHINE_DEMO: Readonly<CardPersonalization> = {
  recipientName: "Dear Alex,",
  senderName: "With love, Sam",
  message:
    "I hope something small makes you smile today. You deserve a little warmth, a little rest, and all the good things coming your way.",
};

function normalizeName(value: string, fallback: string): string {
  return Array.from(value.trim().replace(/\s+/g, " "))
    .slice(0, MAX_NAME_LENGTH).join("").trim() || fallback;
}

/** Display-only normalization; never stores or sends the personal note. */
export function toPreviewContent(
  draft: CardPersonalization,
): CardPersonalization {
  const message = Array.from(draft.message.replace(/\r\n?/g, "\n").trim())
    .slice(0, MAX_MESSAGE_LENGTH).join("");

  return {
    recipientName: normalizeName(draft.recipientName, "Dear Friend,"),
    senderName: normalizeName(draft.senderName, "— A friend"),
    message: message || "A little note to brighten your day.",
    textSize: resolveCardTextSize(draft.textSize),
  };
}
