import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_QUANTITY_PER_LINE = 25;
const PAID_RETENTION_DAYS = 365;
const DEFAULT_STOREFRONT_BASE_URL = "https://tpe8yv-se.myshopify.com";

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
  customer?: {
    first_name?: unknown;
    email?: unknown;
  };
  line_items?: unknown;
}

interface CreatedKeepsakeLink {
  title: string;
  recipientName: string;
  keepsakeUrl: string;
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

async function sendKeepsakeEmail(
  recipientEmail: string,
  orderName: string,
  links: CreatedKeepsakeLink[],
): Promise<boolean> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("KEEPSAKE_FROM_EMAIL");
  if (!apiKey || !fromEmail || !recipientEmail || links.length === 0) {
    return false;
  }

  const listHtml = links
    .map(
      (link) =>
        `<li style="margin:0 0 14px;">
          <strong>${escapeHtml(link.title)}</strong> for ${escapeHtml(link.recipientName)}<br />
          <a href="${escapeHtml(link.keepsakeUrl)}" style="color:#b86b53;word-break:break-all;">${escapeHtml(link.keepsakeUrl)}</a>
        </li>`,
    )
    .join("");

  const html = `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#f6efe7;color:#29211d;border-radius:12px;">
      <p style="font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#b86b53;margin:0 0 8px;">little moments</p>
      <h1 style="font-size:26px;font-weight:500;margin:0 0 14px;">Your keepsake card is ready to share</h1>
      <p style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#5a4d45;margin:0 0 20px;">
        Thank you for your order (${escapeHtml(orderName)}). Forward the private link below to your recipient — it opens directly into their full-screen interactive card.
      </p>
      <ul style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;padding-left:20px;margin:0 0 24px;">
        ${listHtml}
      </ul>
      <p style="font-family:system-ui,sans-serif;font-size:13px;color:#7b6c63;margin:0;">
        Keep this link private; anyone with the link can view the card for the next 12 months.
      </p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        subject: `Your Little Moments keepsake card (${orderName})`,
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Authenticated Shopify `orders/paid` webhook handler.
 * Verifies X-Shopify-Hmac-Sha256, enforces idempotency per (order_id, line_item_id, item_index),
 * persists private card_instances rows (storing only SHA-256 token hashes), and optionally emails
 * the buyer their private `/pages/card#<token>` keepsake link(s).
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
    order = JSON.parse(new TextDecoder().decode(rawBody)) as ShopifyOrderPayload;
  } catch {
    return respond(400, { error: "Malformed order payload." });
  }

  const orderId = typeof order.id === "number" ? order.id : Number(order.id);
  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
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
    const lineItemId = typeof item.id === "number" ? item.id : Number(item.id);
    if (!Number.isSafeInteger(lineItemId) || lineItemId <= 0) continue;

    const props = readPropertiesMap(item.properties);
    const templateSlug = (props.get("_Template") ?? "").trim().toLowerCase();
    if (!SLUG_PATTERN.test(templateSlug)) {
      continue;
    }

    const quantityRaw = typeof item.quantity === "number" ? item.quantity : Number(item.quantity);
    const quantity = Number.isInteger(quantityRaw) && quantityRaw > 0
      ? Math.min(quantityRaw, MAX_QUANTITY_PER_LINE)
      : 1;

    const recipientName = cleanText(props.get("To"), 40, "Friend");
    const senderName = cleanText(props.get("From"), 40, buyerFirstName || "A friend");
    const message = cleanText(props.get("Message"), 600, "Thinking of you.");
    const textSize = normalizeTextSize(props.get("Text Size"));
    const title = cleanText(item.title, 80, "Little Moments Card");

    for (let itemIndex = 0; itemIndex < quantity; itemIndex += 1) {
      // 1. Idempotency check so Shopify retries never create duplicate card rows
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

      // 2. Issue high-entropy bearer token & persist card instance (hash only in DB)
      const token = issueAccessToken();
      const tokenHash = await sha256Hex(token);
      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt.getTime() + PAID_RETENTION_DAYS * 24 * 60 * 60 * 1000);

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

      // 3. Record idempotency ledger entry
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
          card_instance_id: cardInstanceId,
        }),
      });

      if (!ledgerRes.ok) {
        // Concurrent retry race on primary key: roll back duplicate card row and treat as skipped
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
        keepsakeUrl: `${storefrontBase}/pages/card#${token}`,
      });
    }
  }

  const emailSent = await sendKeepsakeEmail(buyerEmail, orderName, createdLinks);

  // Operational summary only — never log plaintext tokens, messages, or personal email addresses.
  console.info(
    JSON.stringify({
      event: "shopify_order_paid_fulfilled",
      orderId,
      created,
      skipped,
      emailSent,
    }),
  );

  return respond(200, {
    status: "ok",
    orderId,
    created,
    skipped,
    emailSent,
  });
});
