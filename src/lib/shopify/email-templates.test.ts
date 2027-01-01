import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cardTemplates } from "@/lib/cards/catalog";
import {
  DEFAULT_EMAIL_ASSET_BASE_URL,
  renderBuyerConfirmationEmailHtml,
  renderFirstOpenEmailHtml,
  renderRecipientGiftEmailHtml,
  resolveEmailAssetBaseUrl,
} from "./email-templates";

describe("boutique email templates", () => {
  it("resolves email asset base URL cleanly and rejects non-http overrides", () => {
    expect(resolveEmailAssetBaseUrl(undefined)).toBe(DEFAULT_EMAIL_ASSET_BASE_URL);
    expect(resolveEmailAssetBaseUrl("https://cdn.example.com/email/")).toBe(
      "https://cdn.example.com/email",
    );
    expect(resolveEmailAssetBaseUrl("javascript:alert(1)")).toBe(DEFAULT_EMAIL_ASSET_BASE_URL);
  });

  it("renders recipient gift email with wax seal, sealed envelope, and HTML-escaped values", () => {
    const html = renderRecipientGiftEmailHtml({
      displaySender: "Alex <script>",
      displayRecipient: "Maya",
      title: "Chubby Hamster",
      keepsakeUrl: "https://cards.littlemomentscards.me/view#token123",
      hasReplyTo: true,
    });

    expect(html).toContain(`${DEFAULT_EMAIL_ASSET_BASE_URL}/brand-seal.png`);
    expect(html).toContain(`${DEFAULT_EMAIL_ASSET_BASE_URL}/envelope-sealed.jpg`);
    expect(html).toContain("Alex &lt;script&gt; sent you a card");
    expect(html).not.toContain("<script>");
    expect(html).toContain("Open your card");
    expect(html).toContain("Hit reply anytime");
  });

  it("renders buyer confirmation receipt with card cover thumbnail and delivery badge", () => {
    const html = renderBuyerConfirmationEmailHtml({
      orderLabel: "Order #1001",
      links: [
        {
          templateSlug: "hamster-stash",
          title: "Chubby Hamster",
          displayRecipient: "Maya",
          recipientEmail: "maya@example.com",
          deliveredToRecipient: true,
          keepsakeUrl: "https://cards.littlemomentscards.me/view#token123",
          retentionLabel: "7 days",
        },
      ],
      footerRetentionCopy: "Keep this link private for 7 days.",
      hasMixedDurations: false,
    });

    expect(html).toContain(`${DEFAULT_EMAIL_ASSET_BASE_URL}/brand-seal.png`);
    expect(html).toContain(`${DEFAULT_EMAIL_ASSET_BASE_URL}/cards/hamster-stash.jpg`);
    expect(html).toContain("Sent directly to maya@example.com");
    expect(html).toContain("Order #1001");
  });

  it("renders first-open notification with opened envelope and mini card thumbnail", () => {
    const html = renderFirstOpenEmailHtml({
      displayRecipient: "Maya",
      cardTitle: "Chubby Hamster",
      templateSlug: "hamster-stash",
    });

    expect(html).toContain(`${DEFAULT_EMAIL_ASSET_BASE_URL}/brand-seal.png`);
    expect(html).toContain(`${DEFAULT_EMAIL_ASSET_BASE_URL}/envelope-opened.jpg`);
    expect(html).toContain(`${DEFAULT_EMAIL_ASSET_BASE_URL}/cards/hamster-stash.jpg`);
    expect(html).toContain("Maya just opened your card");
    expect(html).toContain("Just Opened");
  });

  it("ships brand icons, envelopes, and email JPEG thumbnails for all 58 published cards", () => {
    const emailDir = path.join(process.cwd(), "public", "email");
    expect(fs.existsSync(path.join(emailDir, "brand-seal.png"))).toBe(true);
    expect(fs.existsSync(path.join(emailDir, "brand-seal-512.png"))).toBe(true);
    expect(fs.existsSync(path.join(emailDir, "envelope-sealed.jpg"))).toBe(true);
    expect(fs.existsSync(path.join(emailDir, "envelope-sealed-cutout.webp"))).toBe(true);
    expect(fs.existsSync(path.join(emailDir, "envelope-opened.jpg"))).toBe(true);

    for (const card of cardTemplates) {
      const thumbPath = path.join(emailDir, "cards", `${card.slug}.jpg`);
      expect(fs.existsSync(thumbPath), `Missing email thumbnail for ${card.slug}`).toBe(true);
    }
  });
});
