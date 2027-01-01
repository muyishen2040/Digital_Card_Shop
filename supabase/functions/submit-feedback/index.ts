import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SIMPLE_EMAIL_PATTERN = /^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]{2,}$/;
const MAX_BODY_BYTES = 8192;
const MAX_MESSAGE_LEN = 1500;
const MIN_MESSAGE_LEN = 3;
const DEFAULT_STOREFRONT_BASE_URL = "https://littlemomentscards.me";
const DEFAULT_EMAIL_ASSET_BASE_URL = "https://cards.littlemomentscards.me/email";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://cards.littlemomentscards.me",
  "https://littlemomentscards.me",
  "https://www.littlemomentscards.me",
  "https://tpe8yv-se.myshopify.com",
];

type FeedbackTopic = "card-idea" | "feedback";

interface FeedbackPayload {
  topic?: unknown;
  message?: unknown;
  replyEmail?: unknown;
  website?: unknown;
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

function normalizeTopic(value: unknown): FeedbackTopic | null {
  if (typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  if (lower === "card-idea" || lower === "card idea") return "card-idea";
  if (lower === "feedback") return "feedback";
  return null;
}

function normalizeMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/\r\n?/g, "\n").trim();
  if (trimmed.length < MIN_MESSAGE_LEN || trimmed.length > MAX_MESSAGE_LEN) return null;
  return trimmed;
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

async function sendOwnerFeedbackEmail(params: {
  apiKey: string;
  fromAddress: string;
  toAddress: string;
  topic: FeedbackTopic;
  message: string;
  replyEmail: string | null;
  origin: string | null;
}): Promise<boolean> {
  const assetBaseUrl = resolveEmailAssetBaseUrl();
  const shopUrl = (Deno.env.get("STOREFRONT_BASE_URL") ?? DEFAULT_STOREFRONT_BASE_URL).trim();
  const topicLabel = params.topic === "card-idea" ? "Card idea" : "Feedback";
  const escapedMessage = escapeHtml(params.message).replaceAll("\n", "<br />");
  const replyLine = params.replyEmail
    ? `<p style="margin:14px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;color:#594B43;">Reply email: <a href="mailto:${escapeHtml(params.replyEmail)}" style="color:#A05036;">${escapeHtml(params.replyEmail)}</a></p>`
    : `<p style="margin:14px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;color:#7C6D64;">No reply email provided.</p>`;

  const html = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background-color:#FCF9F4;border:1px solid #E8DDD0;border-radius:16px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:24px 28px 16px;border-bottom:1px solid #EFE5DA;">
                <img src="${escapeHtml(`${assetBaseUrl}/brand-seal.png`)}" alt="little moments" width="40" height="40" style="display:block;border:0;margin:0 auto 8px;" />
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#29211D;">
                  little <span style="font-style:italic;color:#A05036;">moments</span>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;">
                <span style="display:inline-block;padding:4px 11px;border-radius:999px;background-color:#F2E5D8;color:#7D3B25;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:12px;font-weight:600;margin-bottom:12px;">
                  ${escapeHtml(topicLabel)}
                </span>
                <div style="padding:16px 18px;border-radius:12px;background-color:#F6EFE7;border:1px solid #E8DDD0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:15px;line-height:1.6;color:#29211D;">
                  ${escapedMessage}
                </div>
                ${replyLine}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 24px;background-color:#F6EFE7;border-top:1px solid #EAE0D5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:12px;color:#8A7A70;">
                Submitted from <a href="${escapeHtml(params.origin ?? shopUrl)}" style="color:#8F523C;">${escapeHtml((params.origin ?? shopUrl).replace(/^https?:\/\//i, ""))}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `little moments <${params.fromAddress}>`,
        to: [params.toAddress],
        ...(params.replyEmail ? { reply_to: params.replyEmail } : {}),
        subject: `New ${topicLabel.toLowerCase()} from Little Moments`,
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const headers = buildHeaders(origin);

  if (req.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) {
      return new Response(null, { status: 403, headers });
    }
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== "POST") {
    return respond(405, { error: "Method not allowed." }, headers);
  }

  if (origin && !isAllowedOrigin(origin)) {
    return respond(403, { error: "Origin not allowed." }, headers);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return respond(413, { error: "Note is too large." }, headers);
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return respond(400, { error: "Could not read request body." }, headers);
  }
  if (rawBody.length > MAX_BODY_BYTES) {
    return respond(413, { error: "Note is too large." }, headers);
  }

  let payload: FeedbackPayload;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return respond(400, { error: "Invalid request payload." }, headers);
    }
    payload = parsed as FeedbackPayload;
  } catch {
    return respond(400, { error: "Invalid JSON payload." }, headers);
  }

  // Silent honeypot trap for bots
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return respond(200, { ok: true }, headers);
  }

  const topic = normalizeTopic(payload.topic);
  if (!topic) {
    return respond(400, { error: "Please choose Card idea or Feedback." }, headers);
  }

  const message = normalizeMessage(payload.message);
  if (!message) {
    return respond(
      400,
      { error: "Please write a short note (between 3 and 1,500 characters)." },
      headers,
    );
  }

  const replyEmailResult = normalizeOptionalEmail(payload.replyEmail);
  if (replyEmailResult.invalid) {
    return respond(400, { error: "Please enter a valid email address or leave it blank." }, headers);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return respond(500, { error: "Feedback storage is not configured." }, headers);
  }

  const insertRes = await fetch(`${supabaseUrl}/rest/v1/site_feedback`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      topic,
      message,
      reply_email: replyEmailResult.email,
      origin: origin ? origin.slice(0, 200) : null,
    }),
  });

  if (!insertRes.ok) {
    return respond(500, { error: "Could not save your note right now. Please try again." }, headers);
  }

  let emailed = false;
  const resendApiKey = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
  const feedbackToEmail = (Deno.env.get("FEEDBACK_TO_EMAIL") ?? "").trim();
  const fromAddress = (Deno.env.get("KEEPSAKE_FROM_EMAIL") ?? "cards@littlemomentscards.me").trim();
  if (resendApiKey && feedbackToEmail) {
    emailed = await sendOwnerFeedbackEmail({
      apiKey: resendApiKey,
      fromAddress,
      toAddress: feedbackToEmail,
      topic,
      message,
      replyEmail: replyEmailResult.email,
      origin,
    });
  }

  return respond(200, { ok: true, emailed }, headers);
});
