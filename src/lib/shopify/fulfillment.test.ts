import { describe, expect, it } from "vitest";
import {
  canSendRecipientGiftEmail,
  extractKeepsakeToken,
  extractShopifyOrderCards,
  formatFirstOpenEmailSubject,
  formatRetentionLabel,
  isLikelyPreviewBot,
  normalizeFulfillmentTextSize,
  normalizeRecipientEmail,
  parseJsonPreservingBigIds,
  resolveCardRetentionDays,
  resolveKeepsakeViewerUrl,
  sanitizeFromDisplayName,
  sanitizeRecipientDisplayName,
  selectLedgerRowsToRevoke,
  toPositiveInt64Id,
  verifyShopifyWebhookHmac,
  type OrderCardLedgerRecord,
} from "./fulfillment";

async function signShopifyPayload(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)),
  );
  let binary = "";
  for (const byte of sig) binary += String.fromCharCode(byte);
  return btoa(binary);
}

describe("Shopify order fulfillment helpers", () => {
  it("verifies valid Shopify HMAC-SHA256 webhook signatures and rejects tampered bodies", async () => {
    const secret = "shpss_test_webhook_secret_1234567890";
    const body = JSON.stringify({ id: 987654321, name: "#1001" });
    const raw = new TextEncoder().encode(body);
    const signature = await signShopifyPayload(body, secret);

    expect(await verifyShopifyWebhookHmac(raw, signature, secret)).toBe(true);
    expect(await verifyShopifyWebhookHmac(raw, signature, "wrong_secret")).toBe(false);
    expect(await verifyShopifyWebhookHmac(new TextEncoder().encode(body + " "), signature, secret)).toBe(false);
    expect(await verifyShopifyWebhookHmac(raw, null, secret)).toBe(false);
    expect(await verifyShopifyWebhookHmac(raw, "not-valid-base64!!!", secret)).toBe(false);
  });

  it("extracts card line items with clamped 40-char names, 600-char messages, optional recipient email, and skips non-card items", () => {
    const cards = extractShopifyOrderCards(
      [
        {
          id: 111,
          title: "Sunlit Shutters",
          quantity: 2,
          properties: [
            { name: "_Template", value: "sunlit-shutters" },
            { name: "To", value: "  " + "A".repeat(55) + "  " },
            { name: "From", value: "Sam" },
            { name: "Message", value: "Hello\r\n" + "B".repeat(700) },
            { name: "Text Size", value: "Large" },
            { name: "Recipient Email", value: "  Maya.Chen@Example.COM " },
            { name: "Keep Active", value: "3 days" },
          ],
        },
        {
          id: 222,
          title: "Physical Envelope Add-on",
          quantity: 1,
          properties: [],
        },
        {
          id: 333,
          title: "Paper Boat",
          quantity: 99,
          properties: [
            { name: "_Template", value: "paper-boat" },
            { name: "Recipient Email", value: "not-an-email" },
          ],
        },
      ],
      "Maya",
      "0.00",
    );

    expect(cards).toHaveLength(2);
    expect(cards[0]).toEqual({
      lineItemId: "111",
      templateSlug: "sunlit-shutters",
      title: "Sunlit Shutters",
      quantity: 2,
      recipientName: "A".repeat(40),
      senderName: "Sam",
      message: ("Hello\n" + "B".repeat(700)).slice(0, 600),
      textSize: "large",
      recipientEmail: "maya.chen@example.com",
      keepActive: "3 days",
      retentionDays: 3,
    });
    expect(cards[1]).toEqual({
      lineItemId: "333",
      templateSlug: "paper-boat",
      title: "Paper Boat",
      quantity: 25,
      recipientName: "Dear Friend,",
      senderName: "— Maya",
      message: "Thinking of you.",
      textSize: "medium",
      recipientEmail: null,
      keepActive: null,
      retentionDays: 7,
    });

    const anonymousFallback = extractShopifyOrderCards(
      [
        {
          id: 444,
          title: "Paper Boat",
          quantity: 1,
          properties: [{ name: "_Template", value: "paper-boat" }],
        },
      ],
      "   ",
      "3.99",
    );
    expect(anonymousFallback[0].recipientName).toBe("Dear Friend,");
    expect(anonymousFallback[0].senderName).toBe("— A friend");
  });

  it("resolves card retention days for free ($0) and paid orders with strict clamping", () => {
    // Free ($0) orders: default 7 days, clamp to 1..7 days
    expect(resolveCardRetentionDays({ keepActive: "24 hours", orderTotalPrice: "0.00" })).toBe(1);
    expect(resolveCardRetentionDays({ keepActive: "24h", orderTotalPrice: 0 })).toBe(1);
    expect(resolveCardRetentionDays({ keepActive: "1 day", orderTotalPrice: "0" })).toBe(1);
    expect(resolveCardRetentionDays({ keepActive: "1d", orderTotalPrice: undefined })).toBe(1);
    expect(resolveCardRetentionDays({ keepActive: "3 days", orderTotalPrice: "0.00" })).toBe(3);
    expect(resolveCardRetentionDays({ keepActive: "3d", orderTotalPrice: "0.00" })).toBe(3);
    expect(resolveCardRetentionDays({ keepActive: "7 days", orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: "7d", orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: "", orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: undefined, orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: "30 days", orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: "1 year", orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: "12 months", orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: "365 days", orderTotalPrice: "0.00" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: 365, orderTotalPrice: 0 })).toBe(7);

    // Paid (> $0) orders: default 365 days, clamp to 1..365 days
    expect(resolveCardRetentionDays({ keepActive: undefined, orderTotalPrice: "3.99" })).toBe(365);
    expect(resolveCardRetentionDays({ keepActive: "", orderTotalPrice: 4.5 })).toBe(365);
    expect(resolveCardRetentionDays({ keepActive: "24 hours", orderTotalPrice: "3.99" })).toBe(1);
    expect(resolveCardRetentionDays({ keepActive: "7 days", orderTotalPrice: "3.99" })).toBe(7);
    expect(resolveCardRetentionDays({ keepActive: "30 days", orderTotalPrice: "3.99" })).toBe(30);
    expect(resolveCardRetentionDays({ keepActive: "1 year", orderTotalPrice: "3.99" })).toBe(365);
    expect(resolveCardRetentionDays({ keepActive: "12 months", orderTotalPrice: "3.99" })).toBe(365);
    expect(resolveCardRetentionDays({ keepActive: "365 days", orderTotalPrice: "3.99" })).toBe(365);
    expect(resolveCardRetentionDays({ keepActive: 365, orderTotalPrice: "3.99" })).toBe(365);
    expect(resolveCardRetentionDays({ keepActive: "999 days", orderTotalPrice: "3.99" })).toBe(365);
  });

  it("formats retention durations into human-friendly labels", () => {
    expect(formatRetentionLabel(1)).toBe("24 hours");
    expect(formatRetentionLabel(3)).toBe("3 days");
    expect(formatRetentionLabel(7)).toBe("7 days");
    expect(formatRetentionLabel(30)).toBe("30 days");
    expect(formatRetentionLabel(365)).toBe("12 months");
  });

  it("validates single recipient email addresses and rejects header injection attempts", () => {
    expect(normalizeRecipientEmail("Friend+card@sub.example.org")).toBe("friend+card@sub.example.org");
    expect(normalizeRecipientEmail("bad@example.com\r\nBcc: victim@example.com")).toBeNull();
    expect(normalizeRecipientEmail("a@b.com, c@d.com")).toBeNull();
    expect(normalizeRecipientEmail("   ")).toBeNull();
  });

  it("sanitizes sender display names and enforces anti-spam guard on $0 third-party emails", () => {
    expect(sanitizeFromDisplayName('Alex "The Great"\r\n<admin>')).toBe("Alex The Great admin");
    expect(sanitizeFromDisplayName("With love, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("— Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("– Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("- Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("Love, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("Love always, Mom")).toBe("Mom");
    expect(sanitizeFromDisplayName("From, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("From Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("Froma")).toBe("Froma");
    expect(sanitizeFromDisplayName("Warmly, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("Cheers, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("Best, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("Sincerely, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("Yours, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("God bless, Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("-- Alex")).toBe("Alex");
    expect(sanitizeFromDisplayName("-- ")).toBe("Someone special");
    expect(sanitizeFromDisplayName("Bestie")).toBe("Bestie");
    expect(sanitizeFromDisplayName("— A friend")).toBe("A friend");
    expect(sanitizeFromDisplayName("— Maya")).toBe("Maya");
    expect(sanitizeFromDisplayName("With love,")).toBe("Someone special");
    expect(sanitizeFromDisplayName("— ")).toBe("Someone special");
    expect(sanitizeFromDisplayName("   ")).toBe("Someone special");

    // Paid order -> allowed for any valid recipient email
    expect(
      canSendRecipientGiftEmail({
        recipientEmail: "friend@example.com",
        buyerEmail: "buyer@example.com",
        orderTotalPrice: "3.99",
      }),
    ).toBe(true);

    // $0 order to third-party -> blocked by default to prevent spam relay
    expect(
      canSendRecipientGiftEmail({
        recipientEmail: "stranger@example.com",
        buyerEmail: "buyer@example.com",
        orderTotalPrice: "0.00",
      }),
    ).toBe(false);

    // $0 order to buyer's own email -> allowed for self-testing!
    expect(
      canSendRecipientGiftEmail({
        recipientEmail: "buyer@example.com",
        buyerEmail: "BUYER@example.com",
        orderTotalPrice: "0.00",
      }),
    ).toBe(true);

    // $0 order with explicit opt-in flag -> allowed
    expect(
      canSendRecipientGiftEmail({
        recipientEmail: "friend@example.com",
        buyerEmail: "buyer@example.com",
        orderTotalPrice: "0.00",
        allowFreeRecipientEmail: true,
      }),
    ).toBe(true);
  });

  it("extracts 43-character bearer tokens from URL fragment first, then ?t= fallback", () => {
    const validToken = "aB3dE6gH9jK2mN5pQ8sT1vW4yZ7cF0iL3oR6uX9_12A";
    expect(validToken).toHaveLength(43);
    expect(extractKeepsakeToken(`#${validToken}`, "")).toBe(validToken);
    expect(extractKeepsakeToken("", `?t=${validToken}`)).toBe(validToken);
    expect(extractKeepsakeToken("#demo=sunlit-shutters", "")).toBeNull();
    expect(extractKeepsakeToken("#too-short", "?t=also-short")).toBeNull();
  });

  it("resolves staging viewer override URLs cleanly and falls back to Shopify /pages/card", () => {
    expect(
      resolveKeepsakeViewerUrl(
        "https://cards.littlemomentscards.me/view/",
        "https://littlemomentscards.me",
      ),
    ).toBe("https://cards.littlemomentscards.me/view");
    expect(resolveKeepsakeViewerUrl("", "https://littlemomentscards.me/")).toBe(
      "https://littlemomentscards.me/pages/card",
    );
    expect(resolveKeepsakeViewerUrl(undefined, "https://littlemomentscards.me")).toBe(
      "https://littlemomentscards.me/pages/card",
    );
    expect(resolveKeepsakeViewerUrl("javascript:alert(1)", "https://littlemomentscards.me")).toBe(
      "https://littlemomentscards.me/pages/card",
    );
  });

  it("normalizes short and full text size values cleanly", () => {
    expect(normalizeFulfillmentTextSize("S")).toBe("small");
    expect(normalizeFulfillmentTextSize("small")).toBe("small");
    expect(normalizeFulfillmentTextSize("L")).toBe("large");
    expect(normalizeFulfillmentTextSize("unknown")).toBe("medium");
  });

  it("distinguishes real browsers from link-preview bots and empty user agents", () => {
    expect(
      isLikelyPreviewBot(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
    expect(
      isLikelyPreviewBot(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe(false);
    expect(isLikelyPreviewBot(null)).toBe(true);
    expect(isLikelyPreviewBot("")).toBe(true);
    expect(isLikelyPreviewBot("Slackbot-LinkExpanding 1.0")).toBe(true);
    expect(isLikelyPreviewBot("WhatsApp/2.24.10")).toBe(true);
    expect(isLikelyPreviewBot("facebookexternalhit/1.1")).toBe(true);
    expect(isLikelyPreviewBot("HeadlessChrome/131.0.0.0")).toBe(true);
    expect(isLikelyPreviewBot("curl/8.7.1")).toBe(true);
  });

  it("formats and sanitizes first-open notification subjects safely", () => {
    expect(formatFirstOpenEmailSubject("Maya")).toBe("Maya just opened your little moment");
    expect(formatFirstOpenEmailSubject("Dear Maya,")).toBe("Maya just opened your little moment");
    expect(formatFirstOpenEmailSubject("Dear Friend,")).toBe("Friend just opened your little moment");
    expect(formatFirstOpenEmailSubject("To Maya!")).toBe("Maya just opened your little moment");
    expect(formatFirstOpenEmailSubject("For Maya,")).toBe("Maya just opened your little moment");
    expect(formatFirstOpenEmailSubject("Happy Birthday, Maya!")).toBe(
      "Maya just opened your little moment",
    );
    expect(formatFirstOpenEmailSubject("Happy Birthday Maya")).toBe(
      "Maya just opened your little moment",
    );
    expect(formatFirstOpenEmailSubject("Hey Maya,")).toBe("Maya just opened your little moment");
    expect(formatFirstOpenEmailSubject("Hi Maya")).toBe("Maya just opened your little moment");
    expect(formatFirstOpenEmailSubject("Hello, Maya!")).toBe("Maya just opened your little moment");
    expect(formatFirstOpenEmailSubject("Happy Birthday!")).toBe(
      "Your recipient just opened your little moment",
    );
    expect(sanitizeRecipientDisplayName("Tom")).toBe("Tom");
    expect(sanitizeRecipientDisplayName("Forest")).toBe("Forest");
    expect(sanitizeRecipientDisplayName("Dearborn")).toBe("Dearborn");
    expect(sanitizeRecipientDisplayName("Hillary")).toBe("Hillary");
    expect(sanitizeRecipientDisplayName("Heywood")).toBe("Heywood");
    expect(formatFirstOpenEmailSubject('Alex\r\n"Boss" <admin>')).toBe(
      "Alex Boss admin just opened your little moment",
    );
    expect(formatFirstOpenEmailSubject("   ")).toBe("Your recipient just opened your little moment");
  });

  it("revokes all active cards on orders/cancelled and stays idempotent on retries", () => {
    const ledger: OrderCardLedgerRecord[] = [
      {
        shopifyOrderId: 5001,
        lineItemId: 101,
        itemIndex: 0,
        cardInstanceId: "uuid-1",
        revokedAt: null,
        revokedReason: null,
      },
      {
        shopifyOrderId: 5001,
        lineItemId: 101,
        itemIndex: 1,
        cardInstanceId: "uuid-2",
        revokedAt: "2026-12-31T01:00:00.000Z",
        revokedReason: "refunds/create:900",
      },
      {
        shopifyOrderId: 5001,
        lineItemId: 102,
        itemIndex: 0,
        cardInstanceId: "uuid-3",
        revokedAt: null,
        revokedReason: null,
      },
    ];

    const result = selectLedgerRowsToRevoke("orders/cancelled", { id: 5001 }, ledger);
    expect(result.topic).toBe("orders/cancelled");
    expect(result.revokedReason).toBe("orders/cancelled");
    expect(result.orderId).toBe("5001");
    expect(result.alreadyRevoked).toBe(1);
    expect(result.rowsToRevoke.map((r) => `${r.lineItemId}:${r.itemIndex}`)).toEqual([
      "101:0",
      "102:0",
    ]);
  });

  it("handles partial refunds, retry idempotency, subsequent partial refunds, and courtesy dollar refunds", () => {
    const baseLedger: OrderCardLedgerRecord[] = [
      {
        shopifyOrderId: 6001,
        lineItemId: 201,
        itemIndex: 0,
        cardInstanceId: "uuid-a",
        revokedAt: null,
        revokedReason: null,
      },
      {
        shopifyOrderId: 6001,
        lineItemId: 201,
        itemIndex: 1,
        cardInstanceId: "uuid-b",
        revokedAt: null,
        revokedReason: null,
      },
      {
        shopifyOrderId: 6001,
        lineItemId: 202,
        itemIndex: 0,
        cardInstanceId: "uuid-c",
        revokedAt: null,
        revokedReason: null,
      },
    ];

    // 1. Courtesy partial dollar refund with empty refund_line_items -> preserves all active cards
    const goodwill = selectLedgerRowsToRevoke(
      "refunds/create",
      { id: 700, order_id: 6001, refund_line_items: [] },
      baseLedger,
    );
    expect(goodwill.rowsToRevoke).toEqual([]);
    expect(goodwill.alreadyRevoked).toBe(0);

    // 2. First partial refund (1 of 2 units on line 201) -> revokes highest index (201:1) only
    const firstRefund = selectLedgerRowsToRevoke(
      "refunds/create",
      { id: 701, order_id: 6001, refund_line_items: [{ line_item_id: 201, quantity: 1 }] },
      baseLedger,
    );
    expect(firstRefund.revokedReason).toBe("refunds/create:701");
    expect(firstRefund.rowsToRevoke.map((r) => `${r.lineItemId}:${r.itemIndex}`)).toEqual(["201:1"]);

    // Simulate DB after refund 701 is applied
    const afterFirstRefund: OrderCardLedgerRecord[] = baseLedger.map((row) =>
      row.lineItemId === 201 && row.itemIndex === 1
        ? { ...row, cardInstanceId: null, revokedAt: "2026-12-31T02:00:00.000Z", revokedReason: "refunds/create:701" }
        : row,
    );

    // 3. Exact retry of refund 701 -> idempotent (0 new revocations, does NOT touch 201:0!)
    const retryFirst = selectLedgerRowsToRevoke(
      "refunds/create",
      { id: 701, order_id: 6001, refund_line_items: [{ line_item_id: 201, quantity: 1 }] },
      afterFirstRefund,
    );
    expect(retryFirst.rowsToRevoke).toEqual([]);
    expect(retryFirst.alreadyRevoked).toBe(1);

    // 4. Separate second partial refund 702 (for the remaining unit of line 201) -> revokes 201:0, preserves 202:0
    const secondRefund = selectLedgerRowsToRevoke(
      "refunds/create",
      { id: 702, order_id: 6001, refund_line_items: [{ line_item_id: 201, quantity: 1 }] },
      afterFirstRefund,
    );
    expect(secondRefund.revokedReason).toBe("refunds/create:702");
    expect(secondRefund.rowsToRevoke.map((r) => `${r.lineItemId}:${r.itemIndex}`)).toEqual(["201:0"]);
  });

  it("preserves 18-digit 64-bit Shopify test/production IDs without Number.MAX_SAFE_INTEGER precision loss", () => {
    const rawWebhook = JSON.stringify({
      id: 0,
      order_id: 0,
      refund_line_items: [{ line_item_id: 0, quantity: 1 }],
    })
      .replace('"id":0', '"id":890088186047892307')
      .replace('"order_id":0', '"order_id":820982911946154508')
      .replace('"line_item_id":0', '"line_item_id":866550311766439029');

    const parsed = parseJsonPreservingBigIds(rawWebhook) as {
      id: unknown;
      order_id: unknown;
      refund_line_items: Array<{ line_item_id: unknown; quantity: number }>;
    };

    expect(toPositiveInt64Id(parsed.id)).toBe("890088186047892307");
    expect(toPositiveInt64Id(parsed.order_id)).toBe("820982911946154508");
    expect(toPositiveInt64Id(parsed.refund_line_items[0].line_item_id)).toBe("866550311766439029");
    expect(toPositiveInt64Id("9223372036854775807")).toBe("9223372036854775807");
    expect(toPositiveInt64Id("9223372036854775808")).toBeNull();
    expect(toPositiveInt64Id("0")).toBeNull();

    const ledger: OrderCardLedgerRecord[] = [
      {
        shopifyOrderId: "820982911946154508",
        lineItemId: "866550311766439029",
        itemIndex: 0,
        cardInstanceId: "uuid-big-1",
        revokedAt: null,
        revokedReason: null,
      },
    ];
    const selection = selectLedgerRowsToRevoke("refunds/create", parsed, ledger);
    expect(selection.orderId).toBe("820982911946154508");
    expect(selection.revokedReason).toBe("refunds/create:890088186047892307");
    expect(selection.rowsToRevoke).toHaveLength(1);
  });
});
