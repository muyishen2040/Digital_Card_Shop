import type { CardTextSize } from "@/types/card";

export const CARD_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
export const MAX_LINE_ITEM_QUANTITY = 25;

export interface ShopifyLineItemProperty {
  readonly name?: unknown;
  readonly value?: unknown;
}

export interface ShopifyOrderLineItemInput {
  readonly id?: unknown;
  readonly title?: unknown;
  readonly quantity?: unknown;
  readonly properties?: unknown;
}

export interface NormalizedFulfillmentCard {
  readonly lineItemId: number;
  readonly templateSlug: string;
  readonly title: string;
  readonly quantity: number;
  readonly recipientName: string;
  readonly senderName: string;
  readonly message: string;
  readonly textSize: CardTextSize;
  readonly recipientEmail: string | null;
}

function cleanText(value: unknown, maxLen: number, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.replace(/\r\n?/g, "\n").trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen).trim() || fallback;
}

export function normalizeFulfillmentTextSize(value: unknown): CardTextSize {
  if (typeof value !== "string") return "medium";
  const lower = value.trim().toLowerCase();
  if (lower === "small" || lower === "s") return "small";
  if (lower === "large" || lower === "l") return "large";
  return "medium";
}

/** Validates a single recipient email address and rejects header-injection characters. */
export function normalizeRecipientEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (/[\r\n]/.test(value)) return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 120) return null;
  return SIMPLE_EMAIL_PATTERN.test(normalized) ? normalized : null;
}

/** Sanitizes sender display name for an RFC 5322 `From` header display label. */
export function sanitizeFromDisplayName(senderName: string): string {
  const cleaned = senderName
    .replace(/[\r\n"<>\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
  return cleaned || "Someone special";
}

/**
 * Prevents unauthenticated $0 public test orders from being abused as a third-party spam relay.
 * Allows direct recipient email when the order has a positive paid total, when emailing the buyer's
 * own address (for self-testing), or when explicitly opted in via `allowFreeRecipientEmail`.
 */
export function canSendRecipientGiftEmail(params: {
  recipientEmail: string | null;
  buyerEmail: string;
  orderTotalPrice: string | number | undefined;
  allowFreeRecipientEmail?: boolean;
}): boolean {
  if (!params.recipientEmail) return false;
  if (params.allowFreeRecipientEmail) return true;
  const buyerNorm = params.buyerEmail.trim().toLowerCase();
  if (buyerNorm && params.recipientEmail === buyerNorm) return true;
  const total = typeof params.orderTotalPrice === "number"
    ? params.orderTotalPrice
    : Number.parseFloat(String(params.orderTotalPrice ?? "0"));
  return Number.isFinite(total) && total > 0;
}

export function extractKeepsakeToken(hash: string, search: string): string | null {
  const fromHash = hash.replace(/^#/, "").trim();
  if (CARD_TOKEN_PATTERN.test(fromHash)) return fromHash;
  const params = new URLSearchParams(search);
  const fromQuery = (params.get("t") ?? "").trim();
  if (CARD_TOKEN_PATTERN.test(fromQuery)) return fromQuery;
  return null;
}

export function extractShopifyOrderCards(
  lineItems: readonly ShopifyOrderLineItemInput[],
  buyerFirstName = "",
): readonly NormalizedFulfillmentCard[] {
  const results: NormalizedFulfillmentCard[] = [];
  for (const item of lineItems) {
    const lineItemId = typeof item.id === "number" ? item.id : Number(item.id);
    if (!Number.isSafeInteger(lineItemId) || lineItemId <= 0) continue;

    const props = new Map<string, string>();
    if (Array.isArray(item.properties)) {
      for (const entry of item.properties as ShopifyLineItemProperty[]) {
        if (typeof entry?.name === "string" && typeof entry?.value === "string") {
          props.set(entry.name.trim(), entry.value);
        }
      }
    }

    const templateSlug = (props.get("_Template") ?? "").trim().toLowerCase();
    if (!SLUG_PATTERN.test(templateSlug)) continue;

    const quantityRaw = typeof item.quantity === "number" ? item.quantity : Number(item.quantity);
    const quantity =
      Number.isInteger(quantityRaw) && quantityRaw > 0
        ? Math.min(quantityRaw, MAX_LINE_ITEM_QUANTITY)
        : 1;

    results.push({
      lineItemId,
      templateSlug,
      title: cleanText(item.title, 80, "Little Moments Card"),
      quantity,
      recipientName: cleanText(props.get("To"), 40, "Friend"),
      senderName: cleanText(props.get("From"), 40, buyerFirstName.trim() || "A friend"),
      message: cleanText(props.get("Message"), 600, "Thinking of you."),
      textSize: normalizeFulfillmentTextSize(props.get("Text Size")),
      recipientEmail: normalizeRecipientEmail(props.get("Recipient Email")),
    });
  }
  return results;
}

export async function verifyShopifyWebhookHmac(
  rawBody: Uint8Array,
  headerSignature: string | null,
  secret: string,
): Promise<boolean> {
  if (!headerSignature || !secret) return false;
  let provided: Uint8Array;
  try {
    const bin = atob(headerSignature.trim());
    provided = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      provided[i] = bin.charCodeAt(i);
    }
  } catch {
    return false;
  }
  if (provided.length !== 32) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bodyCopy = new Uint8Array(rawBody.byteLength);
  bodyCopy.set(rawBody);
  const expected = new Uint8Array(await crypto.subtle.sign("HMAC", key, bodyCopy));
  if (expected.length !== provided.length) return false;

  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected[i] ^ provided[i];
  }
  return diff === 0;
}
