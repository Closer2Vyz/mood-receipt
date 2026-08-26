import { describe, expect, it } from "vitest";
import { generateReceipt } from "./receipt";

describe("generateReceipt", () => {
  it("uses work-specific copy for meeting input", () => {
    const receipt = generateReceipt(
      "开了三场会，什么也没决定",
      new Date("2026-08-26T12:00:00+08:00"),
    );

    expect(receipt.input).toBe("开了三场会，什么也没决定");
    expect(receipt.items.map((item) => item.label)).toContain("无效开会");
    expect(receipt.settlement).toContain("不被 @");
    expect(receipt.timeLabel).toBe("12:00");
  });

  it("returns a useful fallback and is deterministic", () => {
    const date = new Date("2026-08-26T12:00:00+08:00");
    const a = generateReceipt("今天说不上来", date);
    const b = generateReceipt("今天说不上来", date);

    expect(a).toEqual(b);
    expect(a.items).toHaveLength(3);
    expect(a.score).toBeGreaterThanOrEqual(40);
    expect(a.score).toBeLessThanOrEqual(99);
  });

  it("trims and caps long input", () => {
    const receipt = generateReceipt(`  ${"累".repeat(120)}  `);
    expect(receipt.input.length).toBe(60);
  });
});
