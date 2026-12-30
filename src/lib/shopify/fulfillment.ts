import type { CardTextSize } from "@/types/card";

export const CARD_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
const PREVIEW_BOT_PATTERN =
  /bot|crawler|spider|preview|facebookexternalhit|whatsapp|slackbot|discordbot|twitterbot|telegrambot|linkedinbot|applebot|google-inspectiontool|curl|wget|headless/i;
export const MAX_LINE_ITEM_QUANTITY = 25;

export interface OrderCardLedgerRecord {
  readonly shopifyOrderId: number;
  readonly lineItemId: number;
  readonly itemIndex: number;
  readonly cardInstanceId: string | null;
  readonly revokedAt: string | null;
  readonly revokedReason: string | null;
}

export interface ShopifyRefundLineItemInput {
  readonly line_item_id?: unknown;
  readonly quantity?: unknown;
}

export interface ShopifyRevocationInput {
  readonly id?: unknown;
  readonly order_id?: unknown;
  readonly refund_line_items?: unknown;
}

export interface RevocationSelectionResult {
  readonly topic: string;
  readonly revokedReason: string;
  readonly orderId: number | null;
  readonly rowsToRevoke: readonly OrderCardLedgerRecord[];
  readonly alreadyRevoked: number;
}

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

/** Identifies automated crawlers, link-preview unfurlers, and empty user agents so they don't trigger first-open emails. */
export function isLikelyPreviewBot(userAgent: string | null): boolean {
  if (!userAgent) return true;
  return PREVIEW_BOT_PATTERN.test(userAgent);
}

/** Formats and sanitizes the subject line for the one-time buyer "card opened" notification email. */
export function formatFirstOpenEmailSubject(recipientName: string): string {
  const safeRecipient = recipientName
    .replace(/[\r\n"<>\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40) || "Your recipient";
  return `${safeRecipient} just opened your little moment`;
}

function toPositiveSafeInt(value: unknown): number | null {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/**
 * Selects which `shopify_order_cards` ledger rows should be revoked for an `orders/cancelled`
 * or `refunds/create` webhook while keeping webhook retries idempotent and preserving active cards
 * on partial courtesy dollar refunds (empty `refund_line_items`).
 */
export function selectLedgerRowsToRevoke(
  topicHeader: string | null,
  payload: ShopifyRevocationInput,
  ledgerRows: readonly OrderCardLedgerRecord[],
): RevocationSelectionResult {
  const normalizedHeader = (topicHeader ?? "").trim().toLowerCase();
  const isRefund =
    normalizedHeader === "refunds/create" ||
    (normalizedHeader === "" && payload.order_id !== undefined);
  const topic = isRefund ? "refunds/create" : (normalizedHeader || "orders/cancelled");

  const orderId = isRefund
    ? toPositiveSafeInt(payload.order_id)
    : toPositiveSafeInt(payload.id);

  const refundId = isRefund ? toPositiveSafeInt(payload.id) : null;
  const revokedReason = isRefund
    ? (refundId ? `refunds/create:${refundId}` : "refunds/create")
    : topic;

  if (!orderId) {
    return { topic, revokedReason, orderId: null, rowsToRevoke: [], alreadyRevoked: 0 };
  }

  const ordered = [...ledgerRows]
    .filter((row) => row.shopifyOrderId === orderId)
    .sort((a, b) => a.lineItemId - b.lineItemId || b.itemIndex - a.itemIndex);

  const rowsToRevoke: OrderCardLedgerRecord[] = [];
  let alreadyRevoked = 0;

  if (!isRefund) {
    for (const row of ordered) {
      if (row.revokedAt) alreadyRevoked += 1;
      else rowsToRevoke.push(row);
    }
    return { topic, revokedReason, orderId, rowsToRevoke, alreadyRevoked };
  }

  const remaining = new Map<number, number>();
  const rawItems = Array.isArray(payload.refund_line_items)
    ? (payload.refund_line_items as ShopifyRefundLineItemInput[])
    : [];
  for (const item of rawItems) {
    const lineItemId = toPositiveSafeInt(item.line_item_id);
    const qty = toPositiveSafeInt(item.quantity);
    if (lineItemId && qty) {
      remaining.set(lineItemId, (remaining.get(lineItemId) ?? 0) + qty);
    }
  }
  if (remaining.size === 0) {
    return { topic, revokedReason, orderId, rowsToRevoke: [], alreadyRevoked: 0 };
  }

  // Subtract units already revoked by this exact refund event so retries are 100% idempotent.
  for (const row of ordered) {
    if (!row.revokedAt || row.revokedReason !== revokedReason) continue;
    const rem = remaining.get(row.lineItemId) ?? 0;
    if (rem > 0) {
      remaining.set(row.lineItemId, rem - 1);
      alreadyRevoked += 1;
    }
  }

  for (const row of ordered) {
    const rem = remaining.get(row.lineItemId) ?? 0;
    if (rem <= 0 || row.revokedAt) continue;
    rowsToRevoke.push(row);
    remaining.set(row.lineItemId, rem - 1);
  }

  return { topic, revokedReason, orderId, rowsToRevoke, alreadyRevoked };
}
