import type { CardPersonalization, CardTextSize } from "@/types/card";
import { getCardTemplate } from "@/lib/cards/catalog";
import { birthdayArtDemo, isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { animalArtDemo, isAnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { generalArtDemo, isGeneralArtSlug } from "@/lib/cards/general/designs";
import { SUNSHINE_DEMO } from "@/lib/cards/personalization";
import { SKY_DEMO } from "@/lib/cards/sky-demo";
import { WISH_DEMO } from "@/lib/cards/wish-demo";
import { normalizeRecipientEmail } from "@/lib/shopify/fulfillment";

export type BetaRetentionDays = 1 | 3 | 7;

export const BETA_RETENTION_OPTIONS: readonly { days: BetaRetentionDays; label: string }[] = [
  { days: 1, label: "24 hours" },
  { days: 3, label: "3 days" },
  { days: 7, label: "7 days" },
];

export const BETA_STARTER_NOTES: readonly { label: string; text: string }[] = [
  {
    label: "Warm hello",
    text: "Hope your week is going well! Thought this little card would make you smile.",
  },
  {
    label: "Birthday wish",
    text: "Happy birthday! Wishing you a great year ahead filled with good moments.",
  },
  {
    label: "Thank you",
    text: "Thank you so much for everything — I really appreciate you.",
  },
  {
    label: "Thinking of you",
    text: "Just wanted to check in and say I'm thinking of you today.",
  },
];

export interface BetaSendFormValues {
  templateSlug: string;
  recipientName: string;
  senderName: string;
  message: string;
  textSize: CardTextSize;
  retentionDays: BetaRetentionDays;
  buyerEmail: string;
  recipientEmail: string;
  passcode: string;
}

export interface ValidatedBetaSendRequest {
  passcode: string;
  templateSlug: string;
  title: string;
  recipientName: string;
  senderName: string;
  message: string;
  textSize: CardTextSize;
  retentionDays: BetaRetentionDays;
  buyerEmail?: string;
  recipientEmail?: string;
}

export function getCardFallbackDemo(slug: string): CardPersonalization {
  const template = getCardTemplate(slug);
  if (template?.theme === "city-postcard") return template.postcardDemo;
  if (slug === "little-sunshine") return SUNSHINE_DEMO;
  if (slug === "same-sky") return SKY_DEMO;
  if (slug === "make-a-wish") return WISH_DEMO;
  if (isBirthdayArtSlug(slug)) return birthdayArtDemo[slug];
  if (isAnimalArtSlug(slug)) return animalArtDemo[slug];
  if (isGeneralArtSlug(slug)) return generalArtDemo[slug];
  return SUNSHINE_DEMO;
}

export function buildLivePreviewContent(
  slug: string,
  draft: Pick<BetaSendFormValues, "recipientName" | "senderName" | "message" | "textSize">,
): CardPersonalization {
  const fallback = getCardFallbackDemo(slug);
  const recipientName = draft.recipientName.trim() || fallback.recipientName;
  const senderName = draft.senderName.trim() || fallback.senderName;
  const message = draft.message.trim() || fallback.message;
  return {
    recipientName,
    senderName,
    message,
    textSize: draft.textSize,
  };
}

export function validateBetaSendForm(
  values: BetaSendFormValues,
): { ok: true; payload: ValidatedBetaSendRequest } | { ok: false; error: string } {
  const template = getCardTemplate(values.templateSlug);
  if (!template) {
    return { ok: false, error: "Please choose a card first." };
  }

  const recipientName = values.recipientName.trim();
  if (!recipientName || recipientName.length > 40) {
    return { ok: false, error: "Please enter a 'To' greeting (up to 40 characters)." };
  }

  const senderName = values.senderName.trim();
  if (!senderName || senderName.length > 40) {
    return { ok: false, error: "Please enter a 'From' sign-off (up to 40 characters)." };
  }

  const message = values.message.replace(/\r\n?/g, "\n").trim();
  if (!message || message.length > 600) {
    return { ok: false, error: "Please write a message (up to 600 characters)." };
  }

  const rawBuyerEmail = values.buyerEmail.trim();
  let buyerEmail: string | undefined;
  if (rawBuyerEmail) {
    const normalized = normalizeRecipientEmail(rawBuyerEmail);
    if (!normalized) {
      return { ok: false, error: "Please enter a valid email address in 'Your email'." };
    }
    buyerEmail = normalized;
  }

  const rawRecipientEmail = values.recipientEmail.trim();
  let recipientEmail: string | undefined;
  if (rawRecipientEmail) {
    const normalized = normalizeRecipientEmail(rawRecipientEmail);
    if (!normalized) {
      return { ok: false, error: "Please enter a valid email address in 'Recipient's email'." };
    }
    recipientEmail = normalized;
  }

  const passcode = values.passcode.trim();
  if (!passcode) {
    return { ok: false, error: "Please enter the beta passcode to send." };
  }

  return {
    ok: true,
    payload: {
      passcode,
      templateSlug: template.slug,
      title: template.title,
      recipientName,
      senderName,
      message,
      textSize: values.textSize,
      retentionDays: values.retentionDays,
      ...(buyerEmail ? { buyerEmail } : {}),
      ...(recipientEmail ? { recipientEmail } : {}),
    },
  };
}
