import type { CardTextSize } from "@/types/card";

export const CARD_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
const MAX_PG_BIGINT_STR = "9223372036854775807";
const PREVIEW_BOT_PATTERN =
  /bot|crawler|spider|preview|facebookexternalhit|whatsapp|slackbot|discordbot|twitterbot|telegrambot|linkedinbot|applebot|google-inspectiontool|curl|wget|headless/i;
export const MAX_LINE_ITEM_QUANTITY = 25;
export const FREE_RETENTION_MAX_DAYS = 7;
export const PAID_RETENTION_DEFAULT_DAYS = 365;
const FROM_SIGNOFF_PREFIX_PATTERN =
  /^(?:(?:with\s+love|love\s+always|god\s+bless|love|from|warmly|cheers|best|sincerely|yours)(?:\s*[,:!-]\s*|\s+)|(?:[—–]|--)\s*|-\s+)+/i;
const RECIPIENT_SALUTATION_PREFIX_PATTERN =
  /^(?:(?:happy\s+birthday|dear|to|for|hey|hi|hello)(?:\s*[:,!]\s*|\s+))+/i;
const RECIPIENT_TRAILING_PUNCTUATION_PATTERN = /[,!:;]+$/;

export interface OrderCardLedgerRecord {
  readonly shopifyOrderId: string | number;
  readonly lineItemId: string | number;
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
  readonly orderId: string | null;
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
  readonly lineItemId: string;
  readonly templateSlug: string;
  readonly title: string;
  readonly quantity: number;
  readonly recipientName: string;
  readonly senderName: string;
  readonly message: string;
  readonly textSize: CardTextSize;
  readonly recipientEmail: string | null;
  readonly keepActive: string | null;
  readonly retentionDays: number;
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

function parseKeepActiveDays(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 1 ? Math.round(value) : null;
  }
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase().replace(/\s+/g, " ");
  if (!normalized) return null;

  if (
    normalized === "24 hours" ||
    normalized === "24 hour" ||
    normalized === "24h" ||
    normalized === "24hrs" ||
    normalized === "24 hrs" ||
    normalized === "1 day" ||
    normalized === "1d"
  ) {
    return 1;
  }
  if (normalized === "3 days" || normalized === "3 day" || normalized === "3d") {
    return 3;
  }
  if (normalized === "7 days" || normalized === "7 day" || normalized === "7d") {
    return 7;
  }
  if (normalized === "30 days" || normalized === "30 day" || normalized === "30d") {
    return 30;
  }
  if (
    normalized === "1 year" ||
    normalized === "1y" ||
    normalized === "12 months" ||
    normalized === "12 month" ||
    normalized === "365 days" ||
    normalized === "365 day" ||
    normalized === "365d"
  ) {
    return 365;
  }

  const dayMatch = normalized.match(/^(\d{1,4})(?:\s*(?:d|day|days))?$/);
  if (dayMatch) {
    const parsed = Number.parseInt(dayMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  return null;
}

/**
 * Resolves how many days a card link stays active based on the optional `Keep Active`
 * line-item property and whether the Shopify order has a positive paid total.
 * Free ($0) orders default to 7 days and are strictly clamped to 1..7 days.
 * Paid (> $0) orders default to 365 days and are clamped to 1..365 days.
 */
export function resolveCardRetentionDays(params: {
  keepActive?: unknown;
  orderTotalPrice?: string | number | undefined;
}): number {
  const total =
    typeof params.orderTotalPrice === "number"
      ? params.orderTotalPrice
      : Number.parseFloat(String(params.orderTotalPrice ?? "0"));
  const isPaid = Number.isFinite(total) && total > 0;
  const maxDays = isPaid ? PAID_RETENTION_DEFAULT_DAYS : FREE_RETENTION_MAX_DAYS;
  const requested = parseKeepActiveDays(params.keepActive);
  if (requested === null) return maxDays;
  return Math.min(Math.max(requested, 1), maxDays);
}

/** Formats a retention day count into human-friendly email copy. */
export function formatRetentionLabel(days: number): string {
  const normalized = Number.isFinite(days) ? Math.max(1, Math.round(days)) : FREE_RETENTION_MAX_DAYS;
  if (normalized === 1) return "24 hours";
  if (normalized >= 365) return "12 months";
  return `${normalized} days`;
}

/** Sanitizes sender display name for an RFC 5322 `From` header display label. */
export function sanitizeFromDisplayName(senderName: string): string {
  const normalized = senderName
    .replace(/[\r\n"<>\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const stripped = normalized
    .replace(FROM_SIGNOFF_PREFIX_PATTERN, "")
    .trim()
    .slice(0, 40)
    .trim();
  return stripped || "Someone special";
}

/** Sanitizes recipient display name for email greetings and subjects, stripping verbatim card salutations like "Dear Maya,". */
export function sanitizeRecipientDisplayName(
  recipientName: string,
  fallback = "Your recipient",
): string {
  const normalized = recipientName
    .replace(/[\r\n"<>\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const stripped = normalized
    .replace(RECIPIENT_SALUTATION_PREFIX_PATTERN, "")
    .replace(RECIPIENT_TRAILING_PUNCTUATION_PATTERN, "")
    .trim()
    .slice(0, 40)
    .trim();
  return stripped || fallback;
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

/**
 * Resolves the base viewer URL used for private keepsake links (`<viewerUrl>#<token>`).
 * Uses `viewerUrlOverride` (e.g. `https://cards.littlemomentscards.me/view` during staging)
 * when provided as a valid http(s) URL; otherwise falls back to `<storefrontBase>/pages/card`.
 */
export function resolveKeepsakeViewerUrl(
  viewerUrlOverride: string | undefined,
  storefrontBase: string,
): string {
  const override = (viewerUrlOverride ?? "").trim().replace(/\/+$/, "");
  if (override && /^https?:\/\//i.test(override)) {
    return override;
  }
  const base = storefrontBase.trim().replace(/\/+$/, "");
  return `${base}/pages/card`;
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
  orderTotalPrice?: string | number,
): readonly NormalizedFulfillmentCard[] {
  const results: NormalizedFulfillmentCard[] = [];
  const trimmedBuyerFirstName = buyerFirstName.trim().slice(0, 38).trim();
  const defaultSenderName = trimmedBuyerFirstName
    ? `— ${trimmedBuyerFirstName}`
    : "— A friend";
  for (const item of lineItems) {
    const lineItemId = toPositiveInt64Id(item.id);
    if (!lineItemId) continue;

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

    const rawKeepActive = props.get("Keep Active")?.trim() ?? "";
    const keepActive = rawKeepActive ? rawKeepActive.slice(0, 40) : null;
    const retentionDays = resolveCardRetentionDays({ keepActive, orderTotalPrice });

    results.push({
      lineItemId,
      templateSlug,
      title: cleanText(item.title, 80, "Little Moments Card"),
      quantity,
      recipientName: cleanText(props.get("To"), 40, "Dear Friend,"),
      senderName: cleanText(props.get("From"), 40, defaultSenderName),
      message: cleanText(props.get("Message"), 600, "Thinking of you."),
      textSize: normalizeFulfillmentTextSize(props.get("Text Size")),
      recipientEmail: normalizeRecipientEmail(props.get("Recipient Email")),
      keepActive,
      retentionDays,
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
  const safeRecipient = sanitizeRecipientDisplayName(recipientName, "Your recipient");
  return `${safeRecipient} just opened your little moment`;
}

function isWithinPgBigInt(digits: string): boolean {
  if (!/^[1-9]\d{0,18}$/.test(digits)) return false;
  return digits.length < MAX_PG_BIGINT_STR.length || digits <= MAX_PG_BIGINT_STR;
}

/** Parses Shopify webhook JSON while preserving 64-bit integer IDs (> 2^53 - 1) as exact decimal strings. */
export function parseJsonPreservingBigIds(rawJson: string): unknown {
  const reviver = (
    _key: string,
    value: unknown,
    context?: { source?: string },
  ): unknown => {
    if (
      typeof value === "number" &&
      !Number.isSafeInteger(value) &&
      typeof context?.source === "string" &&
      isWithinPgBigInt(context.source)
    ) {
      return context.source;
    }
    return value;
  };
  return JSON.parse(rawJson, reviver as (key: string, value: unknown) => unknown);
}

/** Normalizes a positive Shopify 64-bit integer ID (number or decimal string) into a Postgres bigint-safe decimal string. */
export function toPositiveInt64Id(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return isWithinPgBigInt(trimmed) ? trimmed : null;
  }
  if (typeof value === "number" && Number.isFinite(value) && Number.isInteger(value) && value > 0) {
    const digits = String(value);
    return isWithinPgBigInt(digits) ? digits : null;
  }
  return null;
}

function toPositiveSafeInt(value: unknown): number | null {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function compareDecimalId(a: string, b: string): number {
  if (a.length !== b.length) return a.length - b.length;
  return a < b ? -1 : a > b ? 1 : 0;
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
    ? toPositiveInt64Id(payload.order_id)
    : toPositiveInt64Id(payload.id);

  const refundId = isRefund ? toPositiveInt64Id(payload.id) : null;
  const revokedReason = isRefund
    ? (refundId ? `refunds/create:${refundId}` : "refunds/create")
    : topic;

  if (!orderId) {
    return { topic, revokedReason, orderId: null, rowsToRevoke: [], alreadyRevoked: 0 };
  }

  const ordered = [...ledgerRows]
    .filter((row) => toPositiveInt64Id(row.shopifyOrderId) === orderId)
    .sort((a, b) => {
      const aLine = toPositiveInt64Id(a.lineItemId) ?? "";
      const bLine = toPositiveInt64Id(b.lineItemId) ?? "";
      return compareDecimalId(aLine, bLine) || b.itemIndex - a.itemIndex;
    });

  const rowsToRevoke: OrderCardLedgerRecord[] = [];
  let alreadyRevoked = 0;

  if (!isRefund) {
    for (const row of ordered) {
      if (row.revokedAt) alreadyRevoked += 1;
      else rowsToRevoke.push(row);
    }
    return { topic, revokedReason, orderId, rowsToRevoke, alreadyRevoked };
  }

  const remaining = new Map<string, number>();
  const rawItems = Array.isArray(payload.refund_line_items)
    ? (payload.refund_line_items as ShopifyRefundLineItemInput[])
    : [];
  for (const item of rawItems) {
    const lineItemId = toPositiveInt64Id(item.line_item_id);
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
    const rowLineItemId = toPositiveInt64Id(row.lineItemId);
    if (!rowLineItemId || !row.revokedAt || row.revokedReason !== revokedReason) continue;
    const rem = remaining.get(rowLineItemId) ?? 0;
    if (rem > 0) {
      remaining.set(rowLineItemId, rem - 1);
      alreadyRevoked += 1;
    }
  }

  for (const row of ordered) {
    const rowLineItemId = toPositiveInt64Id(row.lineItemId);
    if (!rowLineItemId) continue;
    const rem = remaining.get(rowLineItemId) ?? 0;
    if (rem <= 0 || row.revokedAt) continue;
    rowsToRevoke.push(row);
    remaining.set(rowLineItemId, rem - 1);
  }

  return { topic, revokedReason, orderId, rowsToRevoke, alreadyRevoked };
}
