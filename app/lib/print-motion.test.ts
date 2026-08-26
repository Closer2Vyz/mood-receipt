import { describe, expect, it } from "vitest";
import { buildPrintSequence, printPhaseLabel } from "./print-motion";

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
});
