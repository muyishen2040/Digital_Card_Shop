import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
const FREE_RETENTION_MAX_DAYS = 7;
const DEFAULT_STOREFRONT_BASE_URL = "https://littlemomentscards.me";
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

async function sendRecipientGiftEmail(params: {
  apiKey: string;
  fromAddress: string;
  recipientEmail: string;
  buyerEmail: string | null;
  title: string;
  recipientName: string;
  senderName: string;
  keepsakeUrl: string;
}): Promise<boolean> {
  const displaySender = sanitizeFromDisplayName(params.senderName);
  const displayRecipient = sanitizeRecipientDisplayName(params.recipientName, "Friend");
  const fromHeader = `${displaySender} via little moments <${params.fromAddress}>`;

  const html = `
    <div style="font-family:Georgia,serif;max-width:540px;margin:0 auto;padding:36px 28px;background:#f6efe7;color:#29211d;border-radius:14px;text-align:center;">
      <p style="font-size:13px;letter-spacing:0.1em;text-transform:uppercase;color:#b86b53;margin:0 0 10px;">little moments</p>
      <h1 style="font-size:28px;font-weight:500;line-height:1.2;margin:0 0 14px;">${escapeHtml(displaySender)} sent you a card</h1>
      <p style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.65;color:#5a4d45;margin:0 0 26px;">
        Hi ${escapeHtml(displayRecipient)}, there&apos;s an interactive <strong>${escapeHtml(params.title)}</strong> card waiting for you.
      </p>
      <a href="${escapeHtml(params.keepsakeUrl)}" style="display:inline-block;padding:13px 28px;border-radius:999px;background:#29211d;color:#fdf9f4;font-family:system-ui,sans-serif;font-size:15px;font-weight:600;text-decoration:none;">
        Open your card
      </a>
      <p style="font-family:system-ui,sans-serif;font-size:13px;line-height:1.6;color:#7b6c63;margin:26px 0 0;">
        ${params.buyerEmail ? `Hit reply anytime to send a thank-you note directly to ${escapeHtml(displaySender)}.` : "Open on mobile or desktop for the full interactive experience."}
      </p>
    </div>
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
  title: string;
  recipientName: string;
  keepsakeUrl: string;
  retentionDays: number;
}): Promise<boolean> {
  const displayRecipient = sanitizeRecipientDisplayName(params.recipientName, "your recipient");
  const deliveryNote = params.deliveredToRecipient && params.recipientEmail
    ? `<span style="color:#4b6b52;font-weight:600;">Sent directly to ${escapeHtml(params.recipientEmail)}</span> (with you as Reply-To). Here&apos;s your copy too:`
    : `Ready to share with <strong>${escapeHtml(displayRecipient)}</strong>:`;

  const html = `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#f6efe7;color:#29211d;border-radius:14px;">
      <p style="font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#b86b53;margin:0 0 8px;">little moments</p>
      <h1 style="font-size:26px;font-weight:500;margin:0 0 14px;">Your keepsake card is ready</h1>
      <p style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#5a4d45;margin:0 0 20px;">
        Your private link below opens directly into the full-screen interactive card with no store clutter. We&apos;ll also send one quiet alert the moment it&apos;s opened.
      </p>
      <div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.55;margin:0 0 24px;padding:16px 18px;background:#fbf8f4;border:1px solid #e7ddd3;border-radius:10px;">
        <strong>${escapeHtml(params.title)}</strong> for ${escapeHtml(displayRecipient)}<br />
        <span style="font-size:13.5px;color:#63544c;">${deliveryNote}</span><br />
        <a href="${escapeHtml(params.keepsakeUrl)}" style="color:#b86b53;word-break:break-all;">${escapeHtml(params.keepsakeUrl)}</a>
      </div>
      <p style="font-family:system-ui,sans-serif;font-size:13px;color:#7b6c63;margin:0;">
        Keep this link private; anyone with the link can view the card for the next ${escapeHtml(formatRetentionLabel(params.retentionDays))}.
      </p>
    </div>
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
  let recipientEmailSent = false;
  let senderEmailSent = false;

  if (resendApiKey && fromAddress) {
    if (recipientCheck.email) {
      recipientEmailSent = await sendRecipientGiftEmail({
        apiKey: resendApiKey,
        fromAddress,
        recipientEmail: recipientCheck.email,
        buyerEmail: buyerCheck.email,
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
