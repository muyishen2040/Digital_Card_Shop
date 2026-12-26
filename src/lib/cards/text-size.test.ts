import { describe, expect, it } from "vitest";
import { CARD_TEXT_SCALES, DEFAULT_EDITOR_TEXT_SIZE, cardTextStyle, isCardTextSize, resolveCardTextSize } from "./text-size";

describe("shared card text sizes", () => {
  it("preserves the approved scale and distinguishes editor and legacy defaults", () => {
    expect(CARD_TEXT_SCALES).toEqual({ small: 0.8, medium: 1, large: 1.2 });
    expect(DEFAULT_EDITOR_TEXT_SIZE).toBe("medium");
    expect(resolveCardTextSize(undefined)).toBe("medium");
    expect(cardTextStyle("small")).toEqual({ "--card-text-scale": 0.8 });
    expect(cardTextStyle("medium")).toEqual({ "--card-text-scale": 1 });
    expect(cardTextStyle("large")).toEqual({ "--card-text-scale": 1.2 });
  });
  it("does not accept arbitrary font values", () => {
    expect(isCardTextSize(null)).toBe(false);
    expect(isCardTextSize("2rem")).toBe(false);
    expect(resolveCardTextSize("2rem")).toBe("medium");
  });
});
