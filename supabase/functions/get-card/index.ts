import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const DEFAULT_ALLOWED_ORIGINS = [
  "https://tpe8yv-se.myshopify.com",
];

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

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeTextSize(value: unknown): "small" | "medium" | "large" {
  if (value === "small" || value === "medium" || value === "large") return value;
  return "large";
}

function notFound(headers: Headers): Response {
  return new Response(JSON.stringify({ error: "Card not found or expired." }), {
    status: 404,
    headers,
  });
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
      "template_slug,recipient_name,sender_name,message,text_size,available_at,expires_at",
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
