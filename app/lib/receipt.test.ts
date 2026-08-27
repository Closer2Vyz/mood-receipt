import { describe, expect, it } from "vitest";
import { analyzeInput } from "./assessment";
import { buildReceipt } from "./receipt";

const fixedDate = new Date("2026-08-26T12:00:00+08:00");

function receiptFor(input: string) {
  const result = analyzeInput(input);
  if (result.kind !== "scored") throw new Error("expected scored result");
  return buildReceipt(result.assessment, fixedDate);
}

describe("buildReceipt", () => {
  it("maps the neutral rain input honestly", () => {
    const receipt = receiptFor("今天出来看了场雨");

    expect(receipt.score).toBe(22);
    expect(receipt.status).toBe("轻量运行");
    expect(receipt.reasons).toEqual(["信息较少"]);
    expect(receipt.items).toEqual([
      { label: "正常营业", value: "信息有限" },
      { label: "恢复余额", value: "78%" },
      { label: "今日模式", value: "轻量运行" },
    ]);
  });

  it("maps calibrated meeting dimensions and reasons", () => {
    const receipt = receiptFor("连续开了三场会，什么也没决定");

    expect(receipt.score).toBe(65);
    expect(receipt.status).toBe("勉强在线");
    expect(receipt.reasons).toEqual(["重复会议", "无有效结果"]);
    expect(receipt.items).toHaveLength(3);
    expect(receipt.items.map(({ label }) => label)).toEqual([
      "任务负荷",
      "社交余额",
      "有效进度",
    ]);
  });

  it("uses recovery and mode rows when one dimension is active", () => {
    const receipt = receiptFor("睡了八小时，醒来还是累");
    expect(receipt.items[0]?.label).toBe("身体电量");
    expect(receipt.items[1]).toEqual({ label: "恢复余额", value: "58%" });
    expect(receipt.items[2]).toEqual({ label: "今日模式", value: "低功耗" });
  });

  it("is deterministic for the same assessment and date", () => {
    expect(receiptFor("今天出来看了场雨")).toEqual(
      receiptFor("今天出来看了场雨"),
    );
  });
});
