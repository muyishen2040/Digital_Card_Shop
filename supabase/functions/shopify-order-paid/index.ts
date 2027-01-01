import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
const MAX_PG_BIGINT_STR = "9223372036854775807";
const MAX_QUANTITY_PER_LINE = 25;
const FREE_RETENTION_MAX_DAYS = 7;
const PAID_RETENTION_DEFAULT_DAYS = 365;
const DEFAULT_STOREFRONT_BASE_URL = "https://tpe8yv-se.myshopify.com";
const FROM_SIGNOFF_PREFIX_PATTERN =
  /^(?:(?:with\s+love|love\s+always|god\s+bless|love|from|warmly|cheers|best|sincerely|yours)(?:\s*[,:!-]\s*|\s+)|(?:[—–]|--)\s*|-\s+)+/i;
const RECIPIENT_SALUTATION_PREFIX_PATTERN =
  /^(?:(?:happy\s+birthday|dear|to|for|hey|hi|hello)(?:\s*[:,!]\s*|\s+))+/i;
const RECIPIENT_TRAILING_PUNCTUATION_PATTERN = /[,!:;]+$/;

const SECURITY_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

interface ShopifyProperty {
  name?: unknown;
  value?: unknown;
}

interface ShopifyLineItem {
  id?: unknown;
  title?: unknown;
  quantity?: unknown;
  properties?: unknown;
}

interface ShopifyOrderPayload {
  id?: unknown;
  name?: unknown;
  email?: unknown;
  contact_email?: unknown;
  total_price?: unknown;
  customer?: {
    first_name?: unknown;
    email?: unknown;
  };
  line_items?: unknown;
}

interface CreatedKeepsakeLink {
  title: string;
  recipientName: string;
  senderName: string;
  recipientEmail: string | null;
  deliveredToRecipient: boolean;
  keepsakeUrl: string;
  retentionDays: number;
}

function respond(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: SECURITY_HEADERS });
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64ToBytes(base64: string): Uint8Array | null {
  try {
    const binary = atob(base64.trim());
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function verifyShopifyHmac(
  rawBody: ArrayBuffer,
  headerSignature: string | null,
  secret: string,
): Promise<boolean> {
  if (!headerSignature) return false;
  const provided = base64ToBytes(headerSignature);
  if (!provided || provided.length !== 32) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expected = new Uint8Array(await crypto.subtle.sign("HMAC", key, rawBody));
  return timingSafeEqual(provided, expected);
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function issueAccessToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

function isWithinPgBigInt(digits: string): boolean {
  if (!/^[1-9]\d{0,18}$/.test(digits)) return false;
  return digits.length < MAX_PG_BIGINT_STR.length || digits <= MAX_PG_BIGINT_STR;
}

function parseJsonPreservingBigIds(rawJson: string): unknown {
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

function toPositiveInt64Id(value: unknown): string | null {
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

function cleanText(value: unknown, maxLen: number, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.replace(/\r\n?/g, "\n").trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen).trim() || fallback;
}

function normalizeTextSize(value: unknown): "small" | "medium" | "large" {
  if (typeof value !== "string") return "medium";
  const lower = value.trim().toLowerCase();
  if (lower === "small" || lower === "s") return "small";
  if (lower === "large" || lower === "l") return "large";
  return "medium";
}

function normalizeRecipientEmail(value: unknown): string | null {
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

function resolveCardRetentionDays(params: {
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

function formatRetentionLabel(days: number): string {
  const normalized = Number.isFinite(days) ? Math.max(1, Math.round(days)) : FREE_RETENTION_MAX_DAYS;
  if (normalized === 1) return "24 hours";
  if (normalized >= 365) return "12 months";
  return `${normalized} days`;
}

function sanitizeFromDisplayName(senderName: string): string {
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

function sanitizeRecipientDisplayName(
  recipientName: string,
  fallback = "Friend",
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

function resolveKeepsakeViewerUrl(
  viewerUrlOverride: string | undefined,
  storefrontBase: string,
): string {
  const override = (viewerUrlOverride ?? "").trim().replace(/\/+$/, "");
  if (override && /^https?:\/\//i.test(override)) {
    return override;
  }
  return `${storefrontBase.trim().replace(/\/+$/, "")}/pages/card`;
}

function canSendRecipientGiftEmail(
  recipientEmail: string | null,
  buyerEmail: string,
  orderTotalPrice: unknown,
  allowFreeRecipientEmail: boolean,
): boolean {
  if (!recipientEmail) return false;
  if (allowFreeRecipientEmail) return true;
  const buyerNorm = buyerEmail.trim().toLowerCase();
  if (buyerNorm && recipientEmail === buyerNorm) return true;
  const total = typeof orderTotalPrice === "number"
    ? orderTotalPrice
    : Number.parseFloat(String(orderTotalPrice ?? "0"));
  return Number.isFinite(total) && total > 0;
}

function readPropertiesMap(raw: unknown): Map<string, string> {
  const map = new Map<string, string>();
  if (!Array.isArray(raw)) return map;
  for (const item of raw as ShopifyProperty[]) {
    if (typeof item?.name === "string" && typeof item?.value === "string") {
      map.set(item.name.trim(), item.value);
    }
  }
  return map;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function sendResendEmail(
  apiKey: string,
  payload: {
    from: string;
    to: string[];
    reply_to?: string;
    subject: string;
    html: string;
  },
): Promise<boolean> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Option B Gift Email — sent directly to the recipient with no visible CC header
 * and `Reply-To` pointed at the buyer so thank-you replies land in the buyer's inbox.
 */
async function sendRecipientGiftEmail(
  apiKey: string,
  fromAddress: string,
  buyerEmail: string,
  card: CreatedKeepsakeLink,
): Promise<boolean> {
  if (!card.recipientEmail) return false;
  const displaySender = sanitizeFromDisplayName(card.senderName);
  const displayRecipient = sanitizeRecipientDisplayName(card.recipientName, "Friend");
  const fromHeader = `${displaySender} via little moments <${fromAddress}>`;

  const html = `
    <div style="font-family:Georgia,serif;max-width:540px;margin:0 auto;padding:36px 28px;background:#f6efe7;color:#29211d;border-radius:14px;text-align:center;">
      <p style="font-size:13px;letter-spacing:0.1em;text-transform:uppercase;color:#b86b53;margin:0 0 10px;">little moments</p>
      <h1 style="font-size:28px;font-weight:500;line-height:1.2;margin:0 0 14px;">${escapeHtml(displaySender)} sent you a card</h1>
      <p style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.65;color:#5a4d45;margin:0 0 26px;">
        Hi ${escapeHtml(displayRecipient)}, there&apos;s an interactive <strong>${escapeHtml(card.title)}</strong> card waiting for you.
      </p>
      <a href="${escapeHtml(card.keepsakeUrl)}" style="display:inline-block;padding:13px 28px;border-radius:999px;background:#29211d;color:#fdf9f4;font-family:system-ui,sans-serif;font-size:15px;font-weight:600;text-decoration:none;">
        Open your card
      </a>
      <p style="font-family:system-ui,sans-serif;font-size:13px;line-height:1.6;color:#7b6c63;margin:26px 0 0;">
        ${buyerEmail ? `Hit reply anytime to send a thank-you note directly to ${escapeHtml(displaySender)}.` : "Open on mobile or desktop for the full interactive experience."}
      </p>
    </div>
  `;

  return await sendResendEmail(apiKey, {
    from: fromHeader,
    to: [card.recipientEmail],
    ...(buyerEmail ? { reply_to: buyerEmail } : {}),
    subject: `${displaySender} sent you a little moment`,
    html,
  });
}

/**
 * Option B Buyer Confirmation Email — always sent to the buyer with delivery status
 * plus their own copy of every private link in case they also want to share via text/DM.
 */
async function sendBuyerConfirmationEmail(
  apiKey: string,
  fromAddress: string,
  buyerEmail: string,
  orderName: string,
  links: CreatedKeepsakeLink[],
): Promise<boolean> {
  if (!buyerEmail || links.length === 0) return false;

  const uniqueDurations = Array.from(new Set(links.map((link) => link.retentionDays)));
  const hasMixedDurations = uniqueDurations.length > 1;
  const footerRetentionCopy = hasMixedDurations
    ? "Keep these links private; anyone with a link can view each card for the duration listed above."
    : `Keep these links private; anyone with a link can view the card for the next ${escapeHtml(formatRetentionLabel(uniqueDurations[0]))}.`;

  const listHtml = links
    .map((link) => {
      const displayRecipient = sanitizeRecipientDisplayName(link.recipientName, "your recipient");
      const deliveryNote = link.deliveredToRecipient && link.recipientEmail
        ? `<span style="color:#4b6b52;font-weight:600;">Sent directly to ${escapeHtml(link.recipientEmail)}</span> (with you as Reply-To). Here&apos;s your copy too:`
        : `Ready to share with <strong>${escapeHtml(displayRecipient)}</strong>:`;
      const durationSuffix = hasMixedDurations
        ? ` <span style="font-size:13px;color:#7b6c63;">(active for ${escapeHtml(formatRetentionLabel(link.retentionDays))})</span>`
        : "";

      return `<li style="margin:0 0 18px;">
        <strong>${escapeHtml(link.title)}</strong> for ${escapeHtml(displayRecipient)}${durationSuffix}<br />
        <span style="font-size:13.5px;color:#63544c;">${deliveryNote}</span><br />
        <a href="${escapeHtml(link.keepsakeUrl)}" style="color:#b86b53;word-break:break-all;">${escapeHtml(link.keepsakeUrl)}</a>
      </li>`;
    })
    .join("");

  const html = `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#f6efe7;color:#29211d;border-radius:14px;">
      <p style="font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#b86b53;margin:0 0 8px;">little moments</p>
      <h1 style="font-size:26px;font-weight:500;margin:0 0 14px;">Your keepsake card is ready</h1>
      <p style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#5a4d45;margin:0 0 20px;">
        Thank you for your order (${escapeHtml(orderName)}). Each private link below opens directly into the full-screen interactive card with no store clutter.
      </p>
      <ul style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.55;padding-left:20px;margin:0 0 24px;">
        ${listHtml}
      </ul>
      <p style="font-family:system-ui,sans-serif;font-size:13px;color:#7b6c63;margin:0;">
        ${footerRetentionCopy}
      </p>
    </div>
  `;

  return await sendResendEmail(apiKey, {
    from: `little moments <${fromAddress}>`,
    to: [buyerEmail],
    subject: `Your Little Moments keepsake card (${orderName})`,
    html,
  });
}

/**
 * Authenticated Shopify `orders/paid` webhook handler.
 * Verifies X-Shopify-Hmac-Sha256, enforces idempotency per (order_id, line_item_id, item_index),
 * persists private card_instances rows (storing only SHA-256 token hashes), and delivers
 * Option B emails: a direct gift invitation (`Reply-To: buyer`) when Recipient Email is provided,
 * plus a buyer confirmation copy.
 */
Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return respond(405, { error: "Method not allowed." });
  }

  const webhookSecret = Deno.env.get("SHOPIFY_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return respond(503, { error: "Fulfillment webhook is not configured." });
  }

  const rawBody = await req.arrayBuffer();
  const validHmac = await verifyShopifyHmac(
    rawBody,
    req.headers.get("x-shopify-hmac-sha256"),
    webhookSecret,
  );
  if (!validHmac) {
    return respond(401, { error: "Invalid webhook signature." });
  }

  let order: ShopifyOrderPayload;
  try {
    order = parseJsonPreservingBigIds(new TextDecoder().decode(rawBody)) as ShopifyOrderPayload;
  } catch {
    return respond(400, { error: "Malformed order payload." });
  }

  const orderId = toPositiveInt64Id(order.id);
  if (!orderId) {
    return respond(400, { error: "Missing valid Shopify order ID." });
  }

  const orderName = typeof order.name === "string" ? order.name : `#${orderId}`;
  const buyerEmail =
    (typeof order.contact_email === "string" && order.contact_email.trim()) ||
    (typeof order.email === "string" && order.email.trim()) ||
    (typeof order.customer?.email === "string" && order.customer.email.trim()) ||
    "";
  const buyerFirstName =
    typeof order.customer?.first_name === "string" ? order.customer.first_name.trim() : "";

  const lineItems = Array.isArray(order.line_items) ? (order.line_items as ShopifyLineItem[]) : [];
  const storefrontBase = (Deno.env.get("STOREFRONT_BASE_URL") ?? DEFAULT_STOREFRONT_BASE_URL)
    .trim()
    .replace(/\/+$/, "");
  const keepsakeViewerUrl = resolveKeepsakeViewerUrl(
    Deno.env.get("KEEPSAKE_VIEWER_URL"),
    storefrontBase,
  );
  const allowFreeRecipientEmail =
    (Deno.env.get("ALLOW_FREE_RECIPIENT_EMAIL") ?? "").trim().toLowerCase() === "true";

  const dbHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  let created = 0;
  let skipped = 0;
  const createdLinks: CreatedKeepsakeLink[] = [];

  for (const item of lineItems) {
    const lineItemId = toPositiveInt64Id(item.id);
    if (!lineItemId) continue;

    const props = readPropertiesMap(item.properties);
    const templateSlug = (props.get("_Template") ?? "").trim().toLowerCase();
    if (!SLUG_PATTERN.test(templateSlug)) {
      continue;
    }

    const quantityRaw = typeof item.quantity === "number" ? item.quantity : Number(item.quantity);
    const quantity = Number.isInteger(quantityRaw) && quantityRaw > 0
      ? Math.min(quantityRaw, MAX_QUANTITY_PER_LINE)
      : 1;

    const recipientName = cleanText(props.get("To"), 40, "Dear Friend,");
    const trimmedBuyerFirstName = buyerFirstName.slice(0, 38).trim();
    const defaultSenderName = trimmedBuyerFirstName
      ? `— ${trimmedBuyerFirstName}`
      : "— A friend";
    const senderName = cleanText(props.get("From"), 40, defaultSenderName);
    const message = cleanText(props.get("Message"), 600, "Thinking of you.");
    const textSize = normalizeTextSize(props.get("Text Size"));
    const recipientEmail = normalizeRecipientEmail(props.get("Recipient Email"));
    const retentionDays = resolveCardRetentionDays({
      keepActive: props.get("Keep Active"),
      orderTotalPrice:
        typeof order.total_price === "string" || typeof order.total_price === "number"
          ? order.total_price
          : undefined,
    });
    const title = cleanText(item.title, 80, "Little Moments Card");

    for (let itemIndex = 0; itemIndex < quantity; itemIndex += 1) {
      const checkUrl = new URL("/rest/v1/shopify_order_cards", supabaseUrl);
      checkUrl.searchParams.set("select", "card_instance_id");
      checkUrl.searchParams.set("shopify_order_id", `eq.${orderId}`);
      checkUrl.searchParams.set("line_item_id", `eq.${lineItemId}`);
      checkUrl.searchParams.set("item_index", `eq.${itemIndex}`);
      checkUrl.searchParams.set("limit", "1");

      const checkRes = await fetch(checkUrl, { method: "GET", headers: dbHeaders });
      if (!checkRes.ok) {
        return respond(503, { error: "Could not verify fulfillment idempotency." });
      }
      const existing = (await checkRes.json()) as unknown[];
      if (Array.isArray(existing) && existing.length > 0) {
        skipped += 1;
        continue;
      }

      const token = issueAccessToken();
      const tokenHash = await sha256Hex(token);
      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt.getTime() + retentionDays * 24 * 60 * 60 * 1000);

      const insertCardUrl = new URL("/rest/v1/card_instances", supabaseUrl);
      insertCardUrl.searchParams.set("select", "id");
      const insertCardRes = await fetch(insertCardUrl, {
        method: "POST",
        headers: { ...dbHeaders, Prefer: "return=representation" },
        body: JSON.stringify({
          template_slug: templateSlug,
          recipient_name: recipientName,
          sender_name: senderName,
          message,
          text_size: textSize,
          access_token_hash: tokenHash,
          available_at: issuedAt.toISOString(),
          expires_at: expiresAt.toISOString(),
        }),
      });

      if (!insertCardRes.ok) {
        return respond(500, { error: "Failed to create card instance." });
      }

      const insertedRows = (await insertCardRes.json()) as Array<{ id?: unknown }>;
      const cardInstanceId = insertedRows?.[0]?.id;
      if (typeof cardInstanceId !== "string") {
        return respond(500, { error: "Card creation did not return an ID." });
      }

      const normalizedBuyerEmail = normalizeRecipientEmail(buyerEmail);
      const ledgerUrl = new URL("/rest/v1/shopify_order_cards", supabaseUrl);
      const ledgerRes = await fetch(ledgerUrl, {
        method: "POST",
        headers: dbHeaders,
        body: JSON.stringify({
          shopify_order_id: orderId,
          line_item_id: lineItemId,
          item_index: itemIndex,
          shopify_order_name: orderName,
          template_slug: templateSlug,
          card_title: title,
          buyer_email: normalizedBuyerEmail,
          card_instance_id: cardInstanceId,
        }),
      });

      if (!ledgerRes.ok) {
        if (ledgerRes.status === 409) {
          const rollbackUrl = new URL("/rest/v1/card_instances", supabaseUrl);
          rollbackUrl.searchParams.set("id", `eq.${cardInstanceId}`);
          await fetch(rollbackUrl, { method: "DELETE", headers: dbHeaders });
          skipped += 1;
          continue;
        }
        return respond(500, { error: "Failed to record order fulfillment." });
      }

      created += 1;
      createdLinks.push({
        title,
        recipientName,
        senderName,
        recipientEmail,
        deliveredToRecipient: false,
        keepsakeUrl: `${keepsakeViewerUrl}#${token}`,
        retentionDays,
      });
    }
  }

  const resendApiKey = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
  const fromAddress = (Deno.env.get("KEEPSAKE_FROM_EMAIL") ?? "").trim();
  let recipientEmailsSent = 0;
  let buyerEmailSent = false;

  if (resendApiKey && fromAddress && createdLinks.length > 0) {
    for (const card of createdLinks) {
      if (
        canSendRecipientGiftEmail(
          card.recipientEmail,
          buyerEmail,
          order.total_price,
          allowFreeRecipientEmail,
        )
      ) {
        const sent = await sendRecipientGiftEmail(resendApiKey, fromAddress, buyerEmail, card);
        if (sent) {
          card.deliveredToRecipient = true;
          recipientEmailsSent += 1;
        }
      }
    }
    buyerEmailSent = await sendBuyerConfirmationEmail(
      resendApiKey,
      fromAddress,
      buyerEmail,
      orderName,
      createdLinks,
    );
  }

  // Operational summary only — never log plaintext tokens, messages, or email addresses.
  console.info(
    JSON.stringify({
      event: "shopify_order_paid_fulfilled",
      orderId,
      created,
      skipped,
      recipientEmailsSent,
      buyerEmailSent,
    }),
  );

  return respond(200, {
    status: "ok",
    orderId,
    created,
    skipped,
    recipientEmailsSent,
    buyerEmailSent,
  });
});
