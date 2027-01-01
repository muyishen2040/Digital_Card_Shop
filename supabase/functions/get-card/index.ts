import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_EMAIL_ASSET_BASE_URL = "https://cards.littlemomentscards.me/email";
const DEFAULT_STOREFRONT_BASE_URL = "https://littlemomentscards.me";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://tpe8yv-se.myshopify.com",
];
const PREVIEW_BOT_PATTERN =
  /bot|crawler|spider|preview|facebookexternalhit|whatsapp|slackbot|discordbot|twitterbot|telegrambot|linkedinbot|applebot|google-inspectiontool|curl|wget|headless/i;
const RECIPIENT_SALUTATION_PREFIX_PATTERN =
  /^(?:(?:happy\s+birthday|dear|to|for|hey|hi|hello)(?:\s*[:,!]\s*|\s+))+/i;
const RECIPIENT_TRAILING_PUNCTUATION_PATTERN = /[,!:;]+$/;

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

function isLikelyPreviewBot(userAgent: string | null): boolean {
  if (!userAgent) return true;
  return PREVIEW_BOT_PATTERN.test(userAgent);
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function resolveEmailAssetBaseUrl(): string {
  const override = (Deno.env.get("EMAIL_ASSET_BASE_URL") ?? "").trim().replace(/\/+$/, "");
  if (override && /^https?:\/\//i.test(override)) return override;
  return DEFAULT_EMAIL_ASSET_BASE_URL;
}

function resolveShopUrl(): string {
  const override = (Deno.env.get("STOREFRONT_BASE_URL") ?? "").trim().replace(/\/+$/, "");
  if (override && /^https?:\/\//i.test(override)) return override;
  return DEFAULT_STOREFRONT_BASE_URL;
}

function sanitizeDisplayText(value: string, maxLen: number, fallback: string): string {
  const cleaned = value
    .replace(/[\r\n"<>\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeRecipientDisplayName(value: string, fallback = "Your recipient"): string {
  const normalized = value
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

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeTextSize(value: unknown): "small" | "medium" | "large" {
  if (value === "small" || value === "medium" || value === "large") return value;
  return "medium";
}

function notFound(headers: Headers): Response {
  return new Response(JSON.stringify({ error: "Card not found or expired." }), {
    status: 404,
    headers,
  });
}

/**
 * Atomically marks a card's first open (`first_opened_at IS NULL`) and sends a single,
 * quiet "Your card was just opened!" confirmation email to the buyer.
 * Runs best-effort in the background so card viewing never slows down or fails.
 */
async function notifyBuyerOnFirstOpen(params: {
  supabaseUrl: string;
  serviceRoleKey: string;
  cardInstanceId: string;
  recipientName: string;
  openedAtIso: string;
}): Promise<void> {
  try {
    const patchUrl = new URL("/rest/v1/shopify_order_cards", params.supabaseUrl);
    patchUrl.searchParams.set("card_instance_id", `eq.${params.cardInstanceId}`);
    patchUrl.searchParams.set("first_opened_at", "is.null");
    patchUrl.searchParams.set("revoked_at", "is.null");
    patchUrl.searchParams.set("select", "buyer_email,card_title,shopify_order_name,template_slug");

    const patchRes = await fetch(patchUrl, {
      method: "PATCH",
      headers: {
        apikey: params.serviceRoleKey,
        Authorization: `Bearer ${params.serviceRoleKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ first_opened_at: params.openedAtIso }),
    });

    if (!patchRes.ok) return;
    const updated = (await patchRes.json()) as Array<{
      buyer_email?: unknown;
      card_title?: unknown;
      shopify_order_name?: unknown;
      template_slug?: unknown;
    }>;
    if (!Array.isArray(updated) || updated.length === 0) {
      return; // Already opened earlier or not an order card
    }

    const row = updated[0];
    const buyerEmail = typeof row.buyer_email === "string" ? row.buyer_email.trim() : "";
    const resendApiKey = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
    const fromAddress = (Deno.env.get("KEEPSAKE_FROM_EMAIL") ?? "").trim();
    if (!buyerEmail || !resendApiKey || !fromAddress) {
      return;
    }

    const safeRecipient = sanitizeRecipientDisplayName(params.recipientName, "Your recipient");
    const safeCardTitle = sanitizeDisplayText(
      typeof row.card_title === "string" ? row.card_title : "",
      80,
      "Little Moments",
    );
    const rawSlug = typeof row.template_slug === "string" ? row.template_slug.trim().toLowerCase() : "";
    const assetBaseUrl = resolveEmailAssetBaseUrl();
    const shopUrl = resolveShopUrl();
    const thumbUrl = SLUG_PATTERN.test(rawSlug) ? `${assetBaseUrl}/cards/${rawSlug}.jpg` : null;
    const preheader = `Your ${safeCardTitle} card arrived safely and was just opened by ${safeRecipient}.`;

    const cardPillHtml = thumbUrl
      ? `
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="background-color:#F6EFE7;border:1px solid #E6D9CB;border-radius:12px;margin:0 auto 22px;">
          <tr>
            <td style="padding:10px 14px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="40" style="padding-right:12px;">
                    <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(safeCardTitle)}" width="40" height="53" style="display:block;border-radius:5px;border:1px solid #E2D5C7;" />
                  </td>
                  <td align="left" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:15px;color:#29211D;">${escapeHtml(safeCardTitle)}</div>
                    <div style="font-size:12px;color:#7A6A60;">Delivered &amp; opened by ${escapeHtml(safeRecipient)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `
      : "";

    const html = `
      <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#F3ECE4;">${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
        <tr>
          <td align="center" style="padding:32px 16px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
              <tr>
                <td align="center" style="padding:28px 28px 18px;border-bottom:1px solid #EFE5DA;">
                  <img src="${escapeHtml(`${assetBaseUrl}/brand-seal.png`)}" alt="little moments" width="46" height="46" style="display:block;border:0;outline:none;margin:0 auto 10px;" />
                  <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.1;letter-spacing:-0.01em;color:#29211D;">
                    little <span style="font-style:italic;color:#B0644B;">moments</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td align="center" style="padding:26px 28px 8px;">
                  <img src="${escapeHtml(`${assetBaseUrl}/envelope-opened.jpg`)}" alt="Opened little moments card envelope" width="224" style="display:block;max-width:100%;height:auto;border:0;margin:0 auto;" />
                </td>
              </tr>
              <tr>
                <td align="center" style="padding:10px 34px 30px;">
                  <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#E7F1E5;color:#385E3F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 12px;">
                    Just Opened
                  </div>
                  <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:400;line-height:1.2;color:#29211D;">
                    ${escapeHtml(safeRecipient)} just opened your card
                  </h1>
                  <p style="margin:0 0 22px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.68;color:#5B4D44;max-width:400px;">
                    Thought you&rsquo;d like to know your <strong style="color:#29211D;font-weight:600;">${escapeHtml(safeCardTitle)}</strong> card arrived safely and was just opened.
                  </p>
                  ${cardPillHtml}
                  <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#827268;">
                    We only send this little note once on the first open.
                  </p>
                </td>
              </tr>
              <tr>
                <td align="center" style="padding:20px 28px 24px;background-color:#F6EFE7;border-top:1px solid #EAE0D5;">
                  <p style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:13.5px;color:#5B4D44;">
                    little <span style="font-style:italic;color:#B0644B;">moments</span> &nbsp;&middot;&nbsp; Hand-illustrated interactive cards
                  </p>
                  <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#8A7A70;">
                    <a href="${escapeHtml(shopUrl)}" target="_blank" style="color:#8F523C;text-decoration:underline;">Send another little moment &rarr;</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `little moments <${fromAddress}>`,
        to: [buyerEmail],
        subject: `${safeRecipient} just opened your little moment`,
        html,
      }),
    });
  } catch {
    // Best-effort notification only; never disrupt card reading.
  }
}

/**
 * Token-gated keepsake card reader for Shopify's distraction-free `/pages/card` viewer.
 * Accepts POST { "token": "<43-char base64url>" } so bearer tokens never appear in URLs or logs.
 */
Deno.serve(async (req: Request): Promise<Response> => {
  const origin = req.headers.get("origin");
  const headers = buildHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405,
      headers,
    });
  }

  let token = "";
  try {
    const body = (await req.json()) as { token?: unknown };
    if (typeof body?.token === "string") {
      token = body.token.trim();
    }
  } catch {
    return notFound(headers);
  }

  if (!TOKEN_PATTERN.test(token)) {
    return notFound(headers);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Card service unavailable." }), {
      status: 503,
      headers,
    });
  }

  try {
    const hash = await sha256Hex(token);
    const nowIso = new Date().toISOString();
    const queryUrl = new URL("/rest/v1/card_instances", supabaseUrl);
    queryUrl.searchParams.set(
      "select",
      "id,template_slug,recipient_name,sender_name,message,text_size,available_at,expires_at",
    );
    queryUrl.searchParams.set("access_token_hash", `eq.${hash}`);
    queryUrl.searchParams.set("available_at", `lte.${nowIso}`);
    queryUrl.searchParams.set("expires_at", `gt.${nowIso}`);
    queryUrl.searchParams.set("limit", "1");

    const dbRes = await fetch(queryUrl, {
      method: "GET",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        Accept: "application/json",
      },
    });

    if (!dbRes.ok) {
      return new Response(JSON.stringify({ error: "Card service unavailable." }), {
        status: 503,
        headers,
      });
    }

    const rows = (await dbRes.json()) as Array<{
      id?: unknown;
      template_slug?: unknown;
      recipient_name?: unknown;
      sender_name?: unknown;
      message?: unknown;
      text_size?: unknown;
      available_at?: unknown;
      expires_at?: unknown;
    }>;

    if (!Array.isArray(rows) || rows.length !== 1) {
      return notFound(headers);
    }

    const row = rows[0];
    if (
      typeof row.id !== "string" ||
      typeof row.template_slug !== "string" ||
      typeof row.recipient_name !== "string" ||
      typeof row.sender_name !== "string" ||
      typeof row.message !== "string"
    ) {
      return notFound(headers);
    }

    const nowMs = Date.now();
    const availMs = typeof row.available_at === "string" ? Date.parse(row.available_at) : 0;
    const expMs = typeof row.expires_at === "string" ? Date.parse(row.expires_at) : 0;
    if (Number.isNaN(availMs) || Number.isNaN(expMs) || nowMs < availMs || nowMs >= expMs) {
      return notFound(headers);
    }

    if (!isLikelyPreviewBot(req.headers.get("user-agent"))) {
      const notifyTask = notifyBuyerOnFirstOpen({
        supabaseUrl,
        serviceRoleKey,
        cardInstanceId: row.id,
        recipientName: row.recipient_name,
        openedAtIso: nowIso,
      });
      const runtime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
      if (typeof runtime?.waitUntil === "function") {
        runtime.waitUntil(notifyTask);
      } else {
        await notifyTask;
      }
    }

    return new Response(
      JSON.stringify({
        templateSlug: row.template_slug,
        recipientName: row.recipient_name,
        senderName: row.sender_name,
        message: row.message,
        textSize: normalizeTextSize(row.text_size),
      }),
      { status: 200, headers },
    );
  } catch {
    return new Response(JSON.stringify({ error: "Card service unavailable." }), {
      status: 503,
      headers,
    });
  }
});
