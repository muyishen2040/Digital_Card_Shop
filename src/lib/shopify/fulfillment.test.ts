import { describe, expect, it } from "vitest";
import {
  canSendRecipientGiftEmail,
  extractKeepsakeToken,
  extractShopifyOrderCards,
  normalizeFulfillmentTextSize,
  normalizeRecipientEmail,
  sanitizeFromDisplayName,
  verifyShopifyWebhookHmac,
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
    );

    expect(cards).toHaveLength(2);
    expect(cards[0]).toEqual({
      lineItemId: 111,
      templateSlug: "sunlit-shutters",
      title: "Sunlit Shutters",
      quantity: 2,
      recipientName: "A".repeat(40),
      senderName: "Sam",
      message: ("Hello\n" + "B".repeat(700)).slice(0, 600),
      textSize: "large",
      recipientEmail: "maya.chen@example.com",
    });
    expect(cards[1]).toEqual({
      lineItemId: 333,
      templateSlug: "paper-boat",
      title: "Paper Boat",
      quantity: 25,
      recipientName: "Friend",
      senderName: "Maya",
      message: "Thinking of you.",
      textSize: "medium",
      recipientEmail: null,
    });
  });

  it("validates single recipient email addresses and rejects header injection attempts", () => {
    expect(normalizeRecipientEmail("Friend+card@sub.example.org")).toBe("friend+card@sub.example.org");
    expect(normalizeRecipientEmail("bad@example.com\r\nBcc: victim@example.com")).toBeNull();
    expect(normalizeRecipientEmail("a@b.com, c@d.com")).toBeNull();
    expect(normalizeRecipientEmail("   ")).toBeNull();
  });

  it("sanitizes sender display names and enforces anti-spam guard on $0 third-party emails", () => {
    expect(sanitizeFromDisplayName('Alex "The Great"\r\n<admin>')).toBe("Alex The Great admin");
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

  it("normalizes short and full text size values cleanly", () => {
    expect(normalizeFulfillmentTextSize("S")).toBe("small");
    expect(normalizeFulfillmentTextSize("small")).toBe("small");
    expect(normalizeFulfillmentTextSize("L")).toBe("large");
    expect(normalizeFulfillmentTextSize("unknown")).toBe("medium");
  });
});
