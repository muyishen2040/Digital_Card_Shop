import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const MAX_PG_BIGINT_STR = "9223372036854775807";

const SECURITY_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

interface ShopifyRefundLineItem {
  line_item_id?: unknown;
  quantity?: unknown;
}

interface ShopifyRevocationPayload {
  id?: unknown;
  order_id?: unknown;
  refund_line_items?: unknown;
}

interface OrderCardLedgerRow {
  shopify_order_id: string | number;
  line_item_id: string | number;
  item_index: number;
  card_instance_id: string | null;
  revoked_at: string | null;
  revoked_reason: string | null;
}

function respond(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: SECURITY_HEADERS });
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

function toPositiveSafeInt(value: unknown): number | null {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/**
 * Authenticated Shopify `orders/cancelled` & `refunds/create` webhook handler.
 *
 * - On `orders/cancelled`: revokes every active keepsake card for the order.
 * - On `refunds/create`: revokes only the refunded line-item unit(s) listed in `refund_line_items`
 *   (so a partial courtesy dollar refund without refunded items does not break a customer's card).
 * - Marks `revoked_at` + `revoked_reason` on `shopify_order_cards` (keeping the tombstone row so
 *   replayed `orders/paid` webhooks never recreate a revoked card) and deletes the `card_instances`
 *   row so the private bearer link immediately stops working (404).
 */
Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return respond(405, { error: "Method not allowed." });
  }

  const webhookSecret = Deno.env.get("SHOPIFY_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return respond(503, { error: "Revocation webhook is not configured." });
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

  let payload: ShopifyRevocationPayload;
  try {
    payload = parseJsonPreservingBigIds(new TextDecoder().decode(rawBody)) as ShopifyRevocationPayload;
  } catch {
    return respond(400, { error: "Malformed webhook payload." });
  }

  const topicHeader = (req.headers.get("x-shopify-topic") ?? "").trim().toLowerCase();
  const isRefund = topicHeader === "refunds/create" || (
    topicHeader === "" && payload.order_id !== undefined
  );
  const topic = isRefund ? "refunds/create" : (topicHeader || "orders/cancelled");

  const orderId = isRefund
    ? toPositiveInt64Id(payload.order_id)
    : toPositiveInt64Id(payload.id);
  if (!orderId) {
    return respond(400, { error: "Missing valid Shopify order ID." });
  }

  const refundId = isRefund ? toPositiveInt64Id(payload.id) : null;
  const revokedReason = isRefund
    ? (refundId ? `refunds/create:${refundId}` : "refunds/create")
    : topic;

  // For refunds/create, compute exact per-line-item refunded quantities.
  const refundedQtyByLineItem = new Map<string, number>();
  if (isRefund) {
    const rawItems = Array.isArray(payload.refund_line_items)
      ? (payload.refund_line_items as ShopifyRefundLineItem[])
      : [];
    for (const item of rawItems) {
      const lineItemId = toPositiveInt64Id(item.line_item_id);
      const qty = toPositiveSafeInt(item.quantity);
      if (lineItemId && qty) {
        refundedQtyByLineItem.set(
          lineItemId,
          (refundedQtyByLineItem.get(lineItemId) ?? 0) + qty,
        );
      }
    }
    if (refundedQtyByLineItem.size === 0) {
      // Partial dollar adjustment without refunded line items: preserve active cards.
      return respond(200, { status: "ok", topic, orderId, revoked: 0, alreadyRevoked: 0 });
    }
  }

  const dbHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const fetchUrl = new URL("/rest/v1/shopify_order_cards", supabaseUrl);
  fetchUrl.searchParams.set(
    "select",
    "shopify_order_id,line_item_id,item_index,card_instance_id,revoked_at,revoked_reason",
  );
  fetchUrl.searchParams.set("shopify_order_id", `eq.${orderId}`);
  fetchUrl.searchParams.set("order", "line_item_id.asc,item_index.desc");

  const ledgerRes = await fetch(fetchUrl, { method: "GET", headers: dbHeaders });
  if (!ledgerRes.ok) {
    return respond(503, { error: "Could not read order fulfillment ledger." });
  }

  const ledgerRows = parseJsonPreservingBigIds(await ledgerRes.text()) as OrderCardLedgerRow[];
  const rowsToRevoke: OrderCardLedgerRow[] = [];
  let alreadyRevoked = 0;

  if (!isRefund) {
    for (const row of ledgerRows) {
      if (row.revoked_at) alreadyRevoked += 1;
      else rowsToRevoke.push(row);
    }
  } else {
    const remaining = new Map(refundedQtyByLineItem);
    // Subtract units already revoked by this exact refund event so webhook retries are 100% idempotent.
    for (const row of ledgerRows) {
      const rowLineItemId = toPositiveInt64Id(row.line_item_id);
      if (!rowLineItemId || !row.revoked_at || row.revoked_reason !== revokedReason) continue;
      const rem = remaining.get(rowLineItemId) ?? 0;
      if (rem > 0) {
        remaining.set(rowLineItemId, rem - 1);
        alreadyRevoked += 1;
      }
    }
    for (const row of ledgerRows) {
      const rowLineItemId = toPositiveInt64Id(row.line_item_id);
      if (!rowLineItemId) continue;
      const rem = remaining.get(rowLineItemId) ?? 0;
      if (rem <= 0 || row.revoked_at) continue;
      rowsToRevoke.push(row);
      remaining.set(rowLineItemId, rem - 1);
    }
  }

  const nowIso = new Date().toISOString();
  let revoked = 0;

  for (const row of rowsToRevoke) {
    const patchUrl = new URL("/rest/v1/shopify_order_cards", supabaseUrl);
    patchUrl.searchParams.set("shopify_order_id", `eq.${row.shopify_order_id}`);
    patchUrl.searchParams.set("line_item_id", `eq.${row.line_item_id}`);
    patchUrl.searchParams.set("item_index", `eq.${row.item_index}`);
    patchUrl.searchParams.set("revoked_at", "is.null");
    patchUrl.searchParams.set("select", "item_index");

    const patchRes = await fetch(patchUrl, {
      method: "PATCH",
      headers: { ...dbHeaders, Prefer: "return=representation" },
      body: JSON.stringify({
        revoked_at: nowIso,
        revoked_reason: revokedReason,
      }),
    });
    if (!patchRes.ok) {
      return respond(500, { error: "Failed to mark card as revoked." });
    }

    const updated = (await patchRes.json()) as unknown[];
    if (!Array.isArray(updated) || updated.length === 0) {
      alreadyRevoked += 1;
      continue;
    }

    if (row.card_instance_id) {
      const deleteUrl = new URL("/rest/v1/card_instances", supabaseUrl);
      deleteUrl.searchParams.set("id", `eq.${row.card_instance_id}`);
      const delRes = await fetch(deleteUrl, { method: "DELETE", headers: dbHeaders });
      if (!delRes.ok) {
        return respond(500, { error: "Failed to delete revoked card instance." });
      }
    }

    revoked += 1;
  }

  console.info(
    JSON.stringify({
      event: "shopify_order_revoked",
      topic,
      orderId,
      revoked,
      alreadyRevoked,
    }),
  );

  return respond(200, {
    status: "ok",
    topic,
    orderId,
    revoked,
    alreadyRevoked,
  });
});
