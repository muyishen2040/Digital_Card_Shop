import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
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
    .replaceAll('"', "&quot;");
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
    patchUrl.searchParams.set("select", "buyer_email,card_title,shopify_order_name");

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
    }>;
    if (!Array.isArray(updated) || updated.length === 0) {
      return; // Already opened earlier or not a Shopify order card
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

    const html = `
      <div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:34px 28px;background:#f6efe7;color:#29211d;border-radius:14px;text-align:center;">
        <p style="font-size:13px;letter-spacing:0.1em;text-transform:uppercase;color:#b86b53;margin:0 0 10px;">little moments</p>
        <h1 style="font-size:26px;font-weight:500;line-height:1.25;margin:0 0 14px;">${escapeHtml(safeRecipient)} just opened your card</h1>
        <p style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.65;color:#5a4d45;margin:0 0 18px;">
          Thought you&apos;d like to know your <strong>${escapeHtml(safeCardTitle)}</strong> card arrived safely and was just opened.
        </p>
        <p style="font-family:system-ui,sans-serif;font-size:13px;color:#7b6c63;margin:0;">
          We only send this little note once on the first open.
        </p>
      </div>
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
