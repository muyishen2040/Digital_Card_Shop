import { describe, expect, it } from "vitest";
import { buildLivePreviewContent, validateBetaSendForm } from "./beta-send";

describe("beta send studio validation", () => {
  it("builds a clean payload with optional emails normalized", () => {
    const result = validateBetaSendForm({
      templateSlug: "hamster-stash",
      recipientName: "Dear Maya,",
      senderName: "With love, Alex",
      message: "Happy birthday!\r\nWishing you a cozy year.",
      textSize: "medium",
      retentionDays: 7,
      buyerEmail: "  Alex@Example.com ",
      recipientEmail: "Maya@Example.com ",
      passcode: "secret-pass",
    });

    expect(result).toEqual({
      ok: true,
      payload: {
        passcode: "secret-pass",
        templateSlug: "hamster-stash",
        title: "Chubby Hamster",
        recipientName: "Dear Maya,",
        senderName: "With love, Alex",
        message: "Happy birthday!\nWishing you a cozy year.",
        textSize: "medium",
        retentionDays: 7,
        buyerEmail: "alex@example.com",
        recipientEmail: "maya@example.com",
      },
    });
  });

  it("allows sending with blank emails to generate a copyable link", () => {
    const result = validateBetaSendForm({
      templateSlug: "cake-ribbon-pull",
      recipientName: "Maya",
      senderName: "Alex",
      message: "Make a wish!",
      textSize: "large",
      retentionDays: 3,
      buyerEmail: "",
      recipientEmail: "",
      passcode: "secret-pass",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.buyerEmail).toBeUndefined();
      expect(result.payload.recipientEmail).toBeUndefined();
      expect(result.payload.retentionDays).toBe(3);
    }
  });

  it("rejects missing passcode, invalid emails, and overly long messages", () => {
    expect(
      validateBetaSendForm({
        templateSlug: "hamster-stash",
        recipientName: "Maya",
        senderName: "Alex",
        message: "Hello!",
        textSize: "medium",
        retentionDays: 7,
        buyerEmail: "not-an-email",
        recipientEmail: "",
        passcode: "secret",
      }).ok,
    ).toBe(false);

    expect(
      validateBetaSendForm({
        templateSlug: "hamster-stash",
        recipientName: "Maya",
        senderName: "Alex",
        message: "Hello!",
        textSize: "medium",
        retentionDays: 7,
        buyerEmail: "alex@example.com",
        recipientEmail: "bad@email",
        passcode: "secret",
      }).ok,
    ).toBe(false);

    expect(
      validateBetaSendForm({
        templateSlug: "hamster-stash",
        recipientName: "Maya",
        senderName: "Alex",
        message: "Hello!",
        textSize: "medium",
        retentionDays: 7,
        buyerEmail: "",
        recipientEmail: "",
        passcode: "   ",
      }).ok,
    ).toBe(false);

    expect(
      validateBetaSendForm({
        templateSlug: "hamster-stash",
        recipientName: "Maya",
        senderName: "Alex",
        message: "x".repeat(601),
        textSize: "medium",
        retentionDays: 7,
        buyerEmail: "",
        recipientEmail: "",
        passcode: "secret",
      }).ok,
    ).toBe(false);
  });

  it("falls back cleanly to card demo content for blank live-preview fields", () => {
    const preview = buildLivePreviewContent("hamster-stash", {
      recipientName: "",
      senderName: "",
      message: "",
      textSize: "small",
    });
    expect(preview.recipientName.length).toBeGreaterThan(0);
    expect(preview.senderName.length).toBeGreaterThan(0);
    expect(preview.message.length).toBeGreaterThan(0);
    expect(preview.textSize).toBe("small");
  });
});
