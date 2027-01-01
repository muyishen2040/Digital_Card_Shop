import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
const FREE_RETENTION_MAX_DAYS = 7;
const DEFAULT_STOREFRONT_BASE_URL = "https://littlemomentscards.me";
const DEFAULT_EMAIL_ASSET_BASE_URL = "https://cards.littlemomentscards.me/email";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://cards.littlemomentscards.me",
  "https://littlemomentscards.me",
  "https://www.littlemomentscards.me",
  "https://tpe8yv-se.myshopify.com",
];
const FROM_SIGNOFF_PREFIX_PATTERN =
  /^(?:(?:with\s+love|love\s+always|god\s+bless|love|from|warmly|cheers|best|sincerely|yours)(?:\s*[,:!-]\s*|\s+)|(?:[—–]|--)\s*|-\s+)+/i;
const RECIPIENT_SALUTATION_PREFIX_PATTERN =
  /^(?:(?:happy\s+birthday|dear|to|for|hey|hi|hello)(?:\s*[:,!]\s*|\s+))+/i;
const RECIPIENT_TRAILING_PUNCTUATION_PATTERN = /[,!:;]+$/;

interface BetaSendPayload {
  passcode?: unknown;
  templateSlug?: unknown;
  title?: unknown;
  recipientName?: unknown;
  senderName?: unknown;
  message?: unknown;
  textSize?: unknown;
  retentionDays?: unknown;
  buyerEmail?: unknown;
  recipientEmail?: unknown;
}

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (DEFAULT_ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  const configured = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return configured.includes(origin);
}

function buildHeaders(origin: string | null): Headers {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store, max-age=0",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Vary": "Origin",
  });
  if (origin && isAllowedOrigin(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Max-Age", "86400");
  }
  return headers;
}

function respond(status: number, body: Record<string, unknown>, headers: Headers): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return new Uint8Array(digest);
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = await sha256Bytes(value);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyPasscode(provided: string, expected: string): Promise<boolean> {
  const [providedHash, expectedHash] = await Promise.all([
    sha256Bytes(provided),
    sha256Bytes(expected),
  ]);
  return timingSafeEqual(providedHash, expectedHash);
}

function issueAccessToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

/** Generates a random negative int64 ID that cannot collide with positive Shopify order IDs. */
function issueSyntheticNegativeOrderId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let value = 0n;
  for (const b of bytes) {
    value = (value << 8n) | BigInt(b);
  }
  // Keep within signed 63-bit positive range (1 .. 2^62 - 1), then negate.
  const positive = (value & ((1n << 62n) - 1n)) + 1n;
  return `-${positive.toString()}`;
}

function normalizeRequiredText(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/\r\n?/g, "\n").trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

function cleanOptionalTitle(value: unknown): string {
  if (typeof value !== "string") return "Little Moments Card";
  const trimmed = value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return trimmed.slice(0, 80).trim() || "Little Moments Card";
}

function normalizeTextSize(value: unknown): "small" | "medium" | "large" {
  if (typeof value !== "string") return "medium";
  const lower = value.trim().toLowerCase();
  if (lower === "small" || lower === "s") return "small";
  if (lower === "large" || lower === "l") return "large";
  return "medium";
}

function normalizeRetentionDays(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return FREE_RETENTION_MAX_DAYS;
  const rounded = Math.round(parsed);
  if (rounded <= 1) return 1;
  if (rounded <= 3) return 3;
  return FREE_RETENTION_MAX_DAYS;
}

function normalizeOptionalEmail(value: unknown): { email: string | null; invalid: boolean } {
  if (value === undefined || value === null) return { email: null, invalid: false };
  if (typeof value !== "string") return { email: null, invalid: true };
  if (/[\r\n]/.test(value)) return { email: null, invalid: true };
  const normalized = value.trim().toLowerCase();
  if (!normalized) return { email: null, invalid: false };
  if (normalized.length > 120 || !SIMPLE_EMAIL_PATTERN.test(normalized)) {
    return { email: null, invalid: true };
  }
  return { email: normalized, invalid: false };
}

function formatRetentionLabel(days: number): string {
  if (days <= 1) return "24 hours";
  if (days >= 365) return "12 months";
  return `${days} days`;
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

function sanitizeRecipientDisplayName(recipientName: string, fallback = "Friend"): string {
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

async function sendRecipientGiftEmail(params: {
  apiKey: string;
  fromAddress: string;
  recipientEmail: string;
  buyerEmail: string | null;
  shopUrl: string;
  assetBaseUrl: string;
  title: string;
  recipientName: string;
  senderName: string;
  keepsakeUrl: string;
}): Promise<boolean> {
  const displaySender = sanitizeFromDisplayName(params.senderName);
  const displayRecipient = sanitizeRecipientDisplayName(params.recipientName, "Friend");
  const fromHeader = `${displaySender} via little moments <${params.fromAddress}>`;
  const preheader = `Open your interactive ${params.title} card from ${displaySender} — no sign-in needed.`;
  const replyNote = params.buyerEmail
    ? `Hit reply anytime to send a thank-you note directly to ${escapeHtml(displaySender)}.`
    : "Open on mobile or desktop for the full interactive experience.";

  const html = `
    ${buildPreheaderHtml(preheader)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
            ${buildBoutiqueHeaderRow(params.assetBaseUrl)}
            <tr>
              <td align="center" style="padding:28px 28px 10px;">
                <img src="${escapeHtml(`${params.assetBaseUrl}/envelope-sealed.jpg`)}" alt="A sealed little moments card waiting for you" width="268" style="display:block;max-width:100%;height:auto;border:0;margin:0 auto;" />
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
                  Hi ${escapeHtml(displayRecipient)}, there&rsquo;s an interactive <strong style="color:#29211D;font-weight:600;">${escapeHtml(params.title)}</strong> card waiting for you. Tap below to open it full-screen.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                  <tr>
                    <td align="center" bgcolor="#29211D" style="border-radius:999px;">
                      <a href="${escapeHtml(params.keepsakeUrl)}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;color:#FCF9F4;text-decoration:none;letter-spacing:0.01em;">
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
            ${buildBoutiqueFooterRow(params.shopUrl)}
          </table>
        </td>
      </tr>
    </table>
  `;

  return await sendResendEmail(params.apiKey, {
    from: fromHeader,
    to: [params.recipientEmail],
    ...(params.buyerEmail ? { reply_to: params.buyerEmail } : {}),
    subject: `${displaySender} sent you a little moment`,
    html,
  });
}

async function sendSenderConfirmationEmail(params: {
  apiKey: string;
  fromAddress: string;
  buyerEmail: string;
  recipientEmail: string | null;
  deliveredToRecipient: boolean;
  shopUrl: string;
  assetBaseUrl: string;
  templateSlug: string;
  title: string;
  recipientName: string;
  keepsakeUrl: string;
  retentionDays: number;
}): Promise<boolean> {
  const displayRecipient = sanitizeRecipientDisplayName(params.recipientName, "your recipient");
  const retentionLabel = formatRetentionLabel(params.retentionDays);
  const preheader = `${params.title} for ${displayRecipient} is ready — private link and delivery details inside.`;
  const thumbUrl = SLUG_PATTERN.test(params.templateSlug)
    ? `${params.assetBaseUrl}/cards/${params.templateSlug}.jpg`
    : null;
  const thumbCell = thumbUrl
    ? `<td width="76" valign="top" style="padding-right:16px;"><img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(params.title)}" width="76" height="101" style="display:block;border-radius:8px;border:1px solid #E2D5C7;" /></td>`
    : "";
  const statusPill = params.deliveredToRecipient && params.recipientEmail
    ? `<div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#E7F1E5;color:#385E3F;font-size:12px;font-weight:600;margin:0 0 12px;">&#10003; Sent directly to ${escapeHtml(params.recipientEmail)}</div>`
    : `<div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#EFE4D8;color:#7C4A36;font-size:12px;font-weight:600;margin:0 0 12px;">Ready to share with ${escapeHtml(displayRecipient)}</div>`;

  const html = `
    ${buildPreheaderHtml(preheader)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
            ${buildBoutiqueHeaderRow(params.assetBaseUrl)}
            <tr>
              <td style="padding:28px 30px 18px;text-align:center;">
                <p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#A85F47;">
                  Keepsake Ready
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
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6EFE7;border:1px solid #E5D9CC;border-radius:14px;">
                  <tr>
                    <td style="padding:18px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          ${thumbCell}
                          <td valign="top" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                            <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#29211D;margin:0 0 3px;">
                              ${escapeHtml(params.title)}
                            </div>
                            <div style="font-size:13.5px;color:#6A5B52;margin:0 0 10px;">
                              For <strong style="color:#29211D;font-weight:600;">${escapeHtml(displayRecipient)}</strong> &nbsp;&middot;&nbsp; Active for ${escapeHtml(retentionLabel)}
                            </div>
                            ${statusPill}
                            <div>
                              <a href="${escapeHtml(params.keepsakeUrl)}" target="_blank" style="display:inline-block;padding:8px 16px;border-radius:999px;background-color:#29211D;color:#FCF9F4;font-size:12.5px;font-weight:600;text-decoration:none;">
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
                            <a href="${escapeHtml(params.keepsakeUrl)}" target="_blank" style="color:#9F533B;word-break:break-all;text-decoration:underline;">${escapeHtml(params.keepsakeUrl)}</a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
                <p style="margin:18px 4px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12.5px;line-height:1.6;color:#827268;text-align:center;">
                  Keep this link private &mdash; anyone with it can view the card for the next ${escapeHtml(retentionLabel)}.
                </p>
              </td>
            </tr>
            ${buildBoutiqueFooterRow(params.shopUrl)}
          </table>
        </td>
      </tr>
    </table>
  `;

  return await sendResendEmail(params.apiKey, {
    from: `little moments <${params.fromAddress}>`,
    to: [params.buyerEmail],
    subject: `Your Little Moments keepsake card for ${displayRecipient}`,
    html,
  });
}

/**
 * Passcode-gated direct card sender for staging / beta testing before public store checkout opens.
 * Creates a real private card_instances row (storing only a SHA-256 token hash), records an open-alert
 * ledger row when buyerEmail is provided, and delivers the same Resend emails used in production.
 */
Deno.serve(async (req: Request): Promise<Response> => {
  const origin = req.headers.get("origin");
  const headers = buildHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== "POST") {
    return respond(405, { error: "Method not allowed." }, headers);
  }

  if (origin && !isAllowedOrigin(origin)) {
    return respond(403, { error: "Request origin is not allowed." }, headers);
  }

  const configuredPasscode = (Deno.env.get("BETA_SEND_PASSCODE") ?? "").trim();
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!configuredPasscode || !supabaseUrl || !serviceRoleKey) {
    return respond(503, { error: "Direct card sending is not enabled right now." }, headers);
  }

  let body: BetaSendPayload;
  try {
    const raw = await req.text();
    if (raw.length > 8192) {
      return respond(413, { error: "Card payload is too large." }, headers);
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return respond(400, { error: "Invalid request payload." }, headers);
    }
    body = parsed as BetaSendPayload;
  } catch {
    return respond(400, { error: "Malformed JSON payload." }, headers);
  }

  const providedPasscode = typeof body.passcode === "string" ? body.passcode.trim() : "";
  if (!providedPasscode || !(await verifyPasscode(providedPasscode, configuredPasscode))) {
    return respond(401, { error: "Incorrect beta passcode." }, headers);
  }

  const templateSlug =
    typeof body.templateSlug === "string" ? body.templateSlug.trim().toLowerCase() : "";
  if (!SLUG_PATTERN.test(templateSlug)) {
    return respond(400, { error: "Please choose a valid card." }, headers);
  }

  const recipientName = normalizeRequiredText(body.recipientName, 40);
  if (!recipientName) {
    return respond(400, { error: "Please enter a 'To' greeting (up to 40 characters)." }, headers);
  }

  const senderName = normalizeRequiredText(body.senderName, 40);
  if (!senderName) {
    return respond(400, { error: "Please enter a 'From' sign-off (up to 40 characters)." }, headers);
  }

  const message = normalizeRequiredText(body.message, 600);
  if (!message) {
    return respond(400, { error: "Please write a message (up to 600 characters)." }, headers);
  }

  const buyerCheck = normalizeOptionalEmail(body.buyerEmail);
  if (buyerCheck.invalid) {
    return respond(400, { error: "Please enter a valid sender email address." }, headers);
  }

  const recipientCheck = normalizeOptionalEmail(body.recipientEmail);
  if (recipientCheck.invalid) {
    return respond(400, { error: "Please enter a valid recipient email address." }, headers);
  }

  const textSize = normalizeTextSize(body.textSize);
  const retentionDays = normalizeRetentionDays(body.retentionDays);
  const title = cleanOptionalTitle(body.title);

  const token = issueAccessToken();
  const tokenHash = await sha256Hex(token);
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + retentionDays * 24 * 60 * 60 * 1000);

  const dbHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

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
    if (insertCardRes.status === 400) {
      return respond(400, { error: "That card template or message could not be saved." }, headers);
    }
    return respond(500, { error: "Failed to create card." }, headers);
  }

  const insertedRows = (await insertCardRes.json()) as Array<{ id?: unknown }>;
  const cardInstanceId = insertedRows?.[0]?.id;
  if (typeof cardInstanceId !== "string") {
    return respond(500, { error: "Card creation did not return an ID." }, headers);
  }

  // Record open-alert ledger entry when a sender email is provided so get-card triggers
  // the one-time "just opened your little moment" email automatically.
  if (buyerCheck.email) {
    const ledgerUrl = new URL("/rest/v1/shopify_order_cards", supabaseUrl);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const ledgerRes = await fetch(ledgerUrl, {
        method: "POST",
        headers: dbHeaders,
        body: JSON.stringify({
          shopify_order_id: issueSyntheticNegativeOrderId(),
          line_item_id: 0,
          item_index: 0,
          shopify_order_name: "Beta send",
          template_slug: templateSlug,
          card_title: title,
          buyer_email: buyerCheck.email,
          card_instance_id: cardInstanceId,
        }),
      });
      if (ledgerRes.ok) break;
      if (ledgerRes.status !== 409) break;
    }
  }

  const storefrontBase = (Deno.env.get("STOREFRONT_BASE_URL") ?? DEFAULT_STOREFRONT_BASE_URL)
    .trim()
    .replace(/\/+$/, "");
  const keepsakeViewerUrl = resolveKeepsakeViewerUrl(
    Deno.env.get("KEEPSAKE_VIEWER_URL"),
    storefrontBase,
  );
  const keepsakeUrl = `${keepsakeViewerUrl}#${token}`;

  const resendApiKey = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
  const fromAddress = (Deno.env.get("KEEPSAKE_FROM_EMAIL") ?? "").trim();
  const emailAssetBaseUrl = resolveEmailAssetBaseUrl();
  let recipientEmailSent = false;
  let senderEmailSent = false;

  if (resendApiKey && fromAddress) {
    if (recipientCheck.email) {
      recipientEmailSent = await sendRecipientGiftEmail({
        apiKey: resendApiKey,
        fromAddress,
        recipientEmail: recipientCheck.email,
        buyerEmail: buyerCheck.email,
        shopUrl: storefrontBase,
        assetBaseUrl: emailAssetBaseUrl,
        title,
        recipientName,
        senderName,
        keepsakeUrl,
      });
    }
    if (buyerCheck.email) {
      senderEmailSent = await sendSenderConfirmationEmail({
        apiKey: resendApiKey,
        fromAddress,
        buyerEmail: buyerCheck.email,
        recipientEmail: recipientCheck.email,
        deliveredToRecipient: recipientEmailSent,
        shopUrl: storefrontBase,
        assetBaseUrl: emailAssetBaseUrl,
        templateSlug,
        title,
        recipientName,
        keepsakeUrl,
        retentionDays,
      });
    }
  }

  // Operational summary only — never log plaintext tokens, passcodes, messages, or emails.
  console.info(
    JSON.stringify({
      event: "beta_card_sent",
      templateSlug,
      retentionDays,
      recipientEmailSent,
      senderEmailSent,
    }),
  );

  return respond(
    201,
    {
      status: "ok",
      keepsakeUrl,
      expiresAt: expiresAt.toISOString(),
      retentionDays,
      recipientEmailSent,
      senderEmailSent,
    },
    headers,
  );
});
