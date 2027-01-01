import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
const MAX_PG_BIGINT_STR = "9223372036854775807";
const MAX_QUANTITY_PER_LINE = 25;
const FREE_RETENTION_MAX_DAYS = 7;
const PAID_RETENTION_DEFAULT_DAYS = 365;
const DEFAULT_STOREFRONT_BASE_URL = "https://littlemomentscards.me";
const DEFAULT_EMAIL_ASSET_BASE_URL = "https://cards.littlemomentscards.me/email";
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
  templateSlug: string;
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

function resolveEmailAssetBaseUrl(): string {
  const override = (Deno.env.get("EMAIL_ASSET_BASE_URL") ?? "").trim().replace(/\/+$/, "");
  if (override && /^https?:\/\//i.test(override)) return override;
  return DEFAULT_EMAIL_ASSET_BASE_URL;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildPreheaderHtml(text: string): string {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#F3ECE4;">${escapeHtml(text)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`;
}

function buildBoutiqueHeaderRow(assetBaseUrl: string): string {
  return `
    <tr>
      <td align="center" style="padding:28px 28px 18px;border-bottom:1px solid #EFE5DA;">
        <img src="${escapeHtml(`${assetBaseUrl}/brand-seal.png`)}" alt="little moments" width="46" height="46" style="display:block;border:0;outline:none;margin:0 auto 10px;" />
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.1;letter-spacing:-0.01em;color:#29211D;">
          little <span style="font-style:italic;color:#B0644B;">moments</span>
        </div>
      </td>
    </tr>
  `;
}

function buildBoutiqueFooterRow(shopUrl: string): string {
  const linkText = shopUrl.replace(/^https?:\/\//i, "");
  return `
    <tr>
      <td align="center" style="padding:20px 28px 24px;background-color:#F6EFE7;border-top:1px solid #EAE0D5;">
        <p style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:13.5px;color:#5B4D44;">
          little <span style="font-style:italic;color:#B0644B;">moments</span> &nbsp;&middot;&nbsp; Hand-illustrated interactive cards
        </p>
        <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#8A7A70;">
          <a href="${escapeHtml(shopUrl)}" target="_blank" style="color:#8F523C;text-decoration:underline;">${escapeHtml(linkText)}</a>
        </p>
      </td>
    </tr>
  `;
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
 * Direct Gift Email — sent to the recipient with no visible CC header
 * and `Reply-To` pointed at the buyer so thank-you replies land in the buyer's inbox.
 */
async function sendRecipientGiftEmail(
  apiKey: string,
  fromAddress: string,
  buyerEmail: string,
  shopUrl: string,
  assetBaseUrl: string,
  card: CreatedKeepsakeLink,
): Promise<boolean> {
  if (!card.recipientEmail) return false;
  const displaySender = sanitizeFromDisplayName(card.senderName);
  const displayRecipient = sanitizeRecipientDisplayName(card.recipientName, "Friend");
  const fromHeader = `${displaySender} via little moments <${fromAddress}>`;
  const preheader = `Open your interactive ${card.title} card from ${displaySender} — no sign-in needed.`;
  const replyNote = buyerEmail
    ? `Hit reply anytime to send a thank-you note directly to ${escapeHtml(displaySender)}.`
    : "Open on mobile or desktop for the full interactive experience.";

  const html = `
    ${buildPreheaderHtml(preheader)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
            ${buildBoutiqueHeaderRow(assetBaseUrl)}
            <tr>
              <td align="center" style="padding:28px 28px 10px;">
                <img src="${escapeHtml(`${assetBaseUrl}/envelope-sealed.jpg`)}" alt="A sealed little moments card waiting for you" width="268" style="display:block;max-width:100%;height:auto;border:0;margin:0 auto;" />
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:12px 34px 34px;">
                <p style="margin:0 0 10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#A85F47;">
                  A Personal Card For ${escapeHtml(displayRecipient)}
                </p>
                <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:400;line-height:1.18;letter-spacing:-0.015em;color:#29211D;">
                  ${escapeHtml(displaySender)} sent you a card
                </h1>
                <p style="margin:0 0 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.68;color:#5B4D44;max-width:400px;">
                  Hi ${escapeHtml(displayRecipient)}, there&rsquo;s an interactive <strong style="color:#29211D;font-weight:600;">${escapeHtml(card.title)}</strong> card waiting for you. Tap below to open it full-screen.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                  <tr>
                    <td align="center" bgcolor="#29211D" style="border-radius:999px;">
                      <a href="${escapeHtml(card.keepsakeUrl)}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;color:#FCF9F4;text-decoration:none;letter-spacing:0.01em;">
                        Open your card &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#827268;">
                  ${replyNote}
                </p>
              </td>
            </tr>
            ${buildBoutiqueFooterRow(shopUrl)}
          </table>
        </td>
      </tr>
    </table>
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
 * Buyer Confirmation Email — always sent to the buyer with card thumbnails, delivery status,
 * and their own copy of every private link in case they also want to share via text/DM.
 */
async function sendBuyerConfirmationEmail(
  apiKey: string,
  fromAddress: string,
  buyerEmail: string,
  orderName: string,
  shopUrl: string,
  assetBaseUrl: string,
  links: CreatedKeepsakeLink[],
): Promise<boolean> {
  if (!buyerEmail || links.length === 0) return false;

  const uniqueDurations = Array.from(new Set(links.map((link) => link.retentionDays)));
  const hasMixedDurations = uniqueDurations.length > 1;
  const footerRetentionCopy = hasMixedDurations
    ? "Keep these links private — anyone with a link can view each card for the duration listed above."
    : `Keep these links private — anyone with a link can view the card for the next ${formatRetentionLabel(uniqueDurations[0])}.`;

  const firstLink = links[0];
  const firstRecipient = sanitizeRecipientDisplayName(firstLink.recipientName, "your recipient");
  const preheader = `${firstLink.title} for ${firstRecipient} is ready — private link and delivery details inside.`;

  const cardsHtml = links
    .map((link) => {
      const displayRecipient = sanitizeRecipientDisplayName(link.recipientName, "your recipient");
      const thumbUrl = SLUG_PATTERN.test(link.templateSlug)
        ? `${assetBaseUrl}/cards/${link.templateSlug}.jpg`
        : null;
      const thumbCell = thumbUrl
        ? `<td width="76" valign="top" style="padding-right:16px;"><img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(link.title)}" width="76" height="101" style="display:block;border-radius:8px;border:1px solid #E2D5C7;" /></td>`
        : "";
      const statusPill = link.deliveredToRecipient && link.recipientEmail
        ? `<div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#E7F1E5;color:#385E3F;font-size:12px;font-weight:600;margin:0 0 12px;">&#10003; Sent directly to ${escapeHtml(link.recipientEmail)}</div>`
        : `<div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#EFE4D8;color:#7C4A36;font-size:12px;font-weight:600;margin:0 0 12px;">Ready to share with ${escapeHtml(displayRecipient)}</div>`;
      const durationMeta = hasMixedDurations || links.length === 1
        ? ` &nbsp;&middot;&nbsp; Active for ${escapeHtml(formatRetentionLabel(link.retentionDays))}`
        : "";

      return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6EFE7;border:1px solid #E5D9CC;border-radius:14px;margin-bottom:14px;">
          <tr>
            <td style="padding:18px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  ${thumbCell}
                  <td valign="top" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#29211D;margin:0 0 3px;">
                      ${escapeHtml(link.title)}
                    </div>
                    <div style="font-size:13.5px;color:#6A5B52;margin:0 0 10px;">
                      For <strong style="color:#29211D;font-weight:600;">${escapeHtml(displayRecipient)}</strong>${durationMeta}
                    </div>
                    ${statusPill}
                    <div>
                      <a href="${escapeHtml(link.keepsakeUrl)}" target="_blank" style="display:inline-block;padding:8px 16px;border-radius:999px;background-color:#29211D;color:#FCF9F4;font-size:12.5px;font-weight:600;text-decoration:none;">
                        Preview card &rarr;
                      </a>
                    </div>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;padding-top:12px;border-top:1px solid #E6D9CB;">
                <tr>
                  <td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#7A6A60;">
                    <span style="font-weight:600;color:#5B4D44;">Private link:</span><br />
                    <a href="${escapeHtml(link.keepsakeUrl)}" target="_blank" style="color:#9F533B;word-break:break-all;text-decoration:underline;">${escapeHtml(link.keepsakeUrl)}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `;
    })
    .join("");

  const html = `
    ${buildPreheaderHtml(preheader)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
            ${buildBoutiqueHeaderRow(assetBaseUrl)}
            <tr>
              <td style="padding:28px 30px 18px;text-align:center;">
                <p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#A85F47;">
                  Order ${escapeHtml(orderName)} &nbsp;&middot;&nbsp; Keepsake Ready
                </p>
                <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:400;line-height:1.2;color:#29211D;">
                  Your keepsake card is ready
                </h1>
                <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14.5px;line-height:1.65;color:#5B4D44;">
                  Here&rsquo;s your private copy in case you&rsquo;d also like to text or DM the link. We&rsquo;ll send one quiet alert the moment it&rsquo;s opened.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:4px 26px 24px;">
                ${cardsHtml}
                <p style="margin:6px 4px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12.5px;line-height:1.6;color:#827268;text-align:center;">
                  ${escapeHtml(footerRetentionCopy)}
                </p>
              </td>
            </tr>
            ${buildBoutiqueFooterRow(shopUrl)}
          </table>
        </td>
      </tr>
    </table>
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
        templateSlug,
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
  const emailAssetBaseUrl = resolveEmailAssetBaseUrl();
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
        const sent = await sendRecipientGiftEmail(
          resendApiKey,
          fromAddress,
          buyerEmail,
          storefrontBase,
          emailAssetBaseUrl,
          card,
        );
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
      storefrontBase,
      emailAssetBaseUrl,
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
