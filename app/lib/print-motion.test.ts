import { describe, expect, it } from "vitest";
import {
  buildPrintSequence,
  printButtonLabel,
  printPhaseLabel,
  printScrollBehavior,
} from "./print-motion";

describe("print motion", () => {
  it("runs the physical sequence in the approved order and timing", () => {
    expect(buildPrintSequence(false)).toEqual([
      { phase: "warming", at: 0 },
      { phase: "feeding", at: 300 },
      { phase: "settling", at: 2700 },
      { phase: "complete", at: 3050 },
      { phase: "idle", at: 3700 },
    ]);
  });

  it("uses a short non-mechanical sequence for reduced motion", () => {
    expect(buildPrintSequence(true)).toEqual([
      { phase: "complete", at: 0 },
      { phase: "idle", at: 180 },
    ]);
  });

  it("provides synchronized Chinese status labels", () => {
    expect(printPhaseLabel("warming")).toBe("机器预热中…");
    expect(printPhaseLabel("feeding")).toBe("正在打印…");
    expect(printPhaseLabel("settling")).toBe("正在出纸…");
    expect(printPhaseLabel("complete")).toBe("打印完成");
  });

  it("distinguishes first print from reprint", () => {
    expect(printButtonLabel("idle", false)).toBe("开始打印");
    expect(printButtonLabel("idle", true)).toBe("再打印一次");
    expect(printButtonLabel("feeding", true)).toBe("正在打印");
    expect(printButtonLabel("complete", true)).toBe("打印完成");
  });

  it("only follows a print on mobile and respects reduced motion", () => {
    expect(printScrollBehavior(true, false)).toBe("smooth");
    expect(printScrollBehavior(true, true)).toBe("auto");
    expect(printScrollBehavior(false, false)).toBeNull();
    expect(printScrollBehavior(false, true)).toBeNull();
  });
});
