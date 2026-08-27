# Local Assessment and Product-First UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace hash-based mood scoring with deterministic local rules and ship the approved product-first UI while preserving the 3.7-second print and PNG export flows.

**Architecture:** `assessment.ts` becomes the only module that interprets user text and returns either a scored assessment or a support result. `receipt.ts` converts a scored assessment into stable receipt copy without changing the score. `page.tsx` owns input, print, export, and support-card state; CSS owns the approved cold-neutral hardware presentation and top-to-bottom paper reveal.

**Tech Stack:** Next.js 16, React 19, TypeScript 5.9, Vitest 4, native CSS, `html-to-image`.

## Global Constraints

- Input analysis is synchronous, browser-local, storage-free, and network-free.
- Public input is capped at 60 raw characters; support scanning checks at most 500 characters before display truncation.
- Scores are integers in `8-96`; hashes can select equal-severity copy only and cannot affect score, dimensions, reasons, or severity.
- The print sequence remains `3700ms` and honors `prefers-reduced-motion`.
- Initial input and first suggestion are exactly `今天出来看了场雨`.
- A support result shows no score, receipt, save action, or print animation and exposes `tel:12356`.
- No new runtime dependency is added.
- Visible product copy does not use “AI 分析”, “准确率”, diagnosis language, or traffic/account-operation language.

---

### Task 1: Implement deterministic local assessment

**Files:**
- Create: `app/lib/assessment.ts`
- Create: `app/lib/assessment.test.ts`

**Interfaces:**
- Produces: `DimensionId`, `Evidence`, `ScoredAssessment`, `AnalysisResult`, and `analyzeInput(input: string): AnalysisResult`.
- Consumed by: `app/lib/receipt.ts` and `app/page.tsx`.

- [ ] **Step 1: Write failing support and normalization tests**

Create tests that prove the public contract before implementation:

```ts
import { describe, expect, it } from "vitest";
import { analyzeInput } from "./assessment";

function scored(input: string) {
  const result = analyzeInput(input);
  expect(result.kind).toBe("scored");
  if (result.kind !== "scored") throw new Error("expected scored result");
  return result.assessment;
}

describe("support detection", () => {
  it.each(["想自杀", "不想活了", "想伤害自己"])("routes %s to support", (input) => {
    expect(analyzeInput(input)).toEqual({ kind: "support" });
  });

  it.each(["累死了", "笑死了", "想死你了", "不想死"])("does not overmatch %s", (input) => {
    expect(analyzeInput(input).kind).toBe("scored");
  });

  it("keeps scanning after an excluded phrase", () => {
    expect(analyzeInput("累死了，但我真的想死")).toEqual({ kind: "support" });
  });
});

describe("normalization", () => {
  it("keeps equivalent spacing, punctuation, and Chinese numbers stable", () => {
    const a = scored("连续开了三场会，什么也没决定");
    const b = scored("。连续 开了 3 场会,什么也没决定。");
    expect({ score: a.score, dimensions: a.dimensions, reasons: a.reasons, stableText: a.stableText })
      .toEqual({ score: b.score, dimensions: b.dimensions, reasons: b.reasons, stableText: b.stableText });
  });
});
```

- [ ] **Step 2: Run support tests and verify RED**

Run: `npm test -- app/lib/assessment.test.ts`

Expected: FAIL because `./assessment` does not exist.

- [ ] **Step 3: Implement support scanning and normalization**

Implement the exported types exactly as specified and use focused pure helpers:

```ts
export type DimensionId = "workload" | "urgency" | "fatigue" | "social" | "frustration" | "emotion";
export type Evidence = { id: string; label: string; dimension: DimensionId; points: number };
export type ScoredAssessment = {
  input: string;
  stableText: string;
  score: number;
  dimensions: Record<DimensionId, number>;
  reasons: string[];
  evidence: Evidence[];
  recovery: number;
};
export type AnalysisResult = { kind: "scored"; assessment: ScoredAssessment } | { kind: "support" };
```

Support scanning must use longest phrases, exclusion ranges, a sentence-boundary check for `想死`, and the first 500 input characters. Normalization must trim and cap display text to 60 characters, convert Chinese numbers before supported units, preserve sentence boundaries for semantic binding, and generate stable text without spaces or equivalent punctuation.

- [ ] **Step 4: Write failing score-calibration tests**

Add exact calibration assertions:

```ts
it.each([
  ["开了一个会", 34],
  ["连续开了三场会，什么也没决定", 65],
  ["论文还剩七天", 40],
  ["论文明天截止，还没开始", 74],
  ["睡了八小时，醒来还是累", 42],
  ["睡够了，今天状态很好", 8],
  ["今天说不上来", 22],
] as const)("scores %s as %i", (input, expected) => {
  expect(scored(input).score).toBe(expected);
});

it("keeps the rain example neutral", () => {
  const result = scored("今天出来看了场雨");
  expect(result.score).toBe(22);
  expect(result.reasons).toEqual(["信息较少"]);
});
```

- [ ] **Step 5: Run calibration tests and verify RED**

Run: `npm test -- app/lib/assessment.test.ts`

Expected: support/normalization tests pass; calibration tests fail because rules and formula are incomplete.

- [ ] **Step 6: Implement the fixed rule table, binding, recovery, and formula**

Implement the rule table and processing order verbatim from `docs/superpowers/specs/2026-08-26-explainable-receipt-scoring-design.md`:

1. Extract static and dynamic candidates.
2. Bind counts, durations, deadline days, and intensifiers within the specified distance.
3. Apply semantic-family winner rules.
4. Apply turn weighting once.
5. Deduplicate each rule ID and clamp every dimension to `36`.
6. Deduplicate reason labels and retain the two highest actual contributions.
7. Apply recovery and the fixed weighted formula.

Use named constants for dimension order, rule declaration order, family priority, modifier bands, and recovery categories. Do not expose regex internals through the public type.

- [ ] **Step 7: Add edge-case regression tests**

Cover substring exclusions, negation, event binding, repetition caps, and ordering:

```ts
it("does not treat ordinary substrings as fatigue", () => {
  const result = scored("论文遇到困难，积累了很多任务");
  expect(result.dimensions.fatigue).toBe(0);
});

it("keeps fixed negative phrases despite generic negation", () => {
  const result = scored("没精神，没完成，一点也不轻松");
  expect(result.dimensions.fatigue).toBeGreaterThan(0);
  expect(result.dimensions.frustration).toBeGreaterThan(0);
  expect(result.dimensions.emotion).toBeGreaterThan(0);
});

it("does not score isolated numbers or unrelated travel days", () => {
  expect(scored("七天后旅游").dimensions.urgency).toBe(0);
  expect(scored("今天看见数字8").score).toBe(22);
});

it("caps repeated signals", () => {
  const result = scored("累累累累累累累累累累");
  expect(result.dimensions.fatigue).toBeLessThanOrEqual(36);
  expect(result.score).toBeGreaterThanOrEqual(8);
  expect(result.score).toBeLessThanOrEqual(96);
});
```

- [ ] **Step 8: Run assessment tests and verify GREEN**

Run: `npm test -- app/lib/assessment.test.ts`

Expected: all assessment tests PASS with no warnings.

- [ ] **Step 9: Commit assessment**

```bash
git add app/lib/assessment.ts app/lib/assessment.test.ts
git commit -m "feat: add explainable local assessment"
```

---

### Task 2: Convert assessments into receipt content

**Files:**
- Modify: `app/lib/receipt.ts`
- Modify: `app/lib/receipt.test.ts`

**Interfaces:**
- Consumes: `ScoredAssessment` from `app/lib/assessment.ts`.
- Produces: `buildReceipt(assessment: ScoredAssessment, date?: Date): ReceiptData`.
- `ReceiptData` fields: `serial`, `dateLabel`, `timeLabel`, `input`, `items`, `score`, `status`, `summary`, `reasons`, `settlement`, and `footer`.

- [ ] **Step 1: Replace old generator tests with failing mapping tests**

```ts
import { analyzeInput } from "./assessment";
import { buildReceipt } from "./receipt";

function receiptFor(input: string) {
  const result = analyzeInput(input);
  if (result.kind !== "scored") throw new Error("expected scored result");
  return buildReceipt(result.assessment, new Date("2026-08-26T12:00:00+08:00"));
}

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
});

it("is deterministic for the same assessment and date", () => {
  expect(receiptFor("今天出来看了场雨")).toEqual(receiptFor("今天出来看了场雨"));
});
```

- [ ] **Step 2: Run receipt tests and verify RED**

Run: `npm test -- app/lib/receipt.test.ts`

Expected: FAIL because `buildReceipt` and the new fields do not exist.

- [ ] **Step 3: Implement deterministic receipt mapping**

Remove scenario keyword scoring. Derive the overall status from fixed score bands, select each active dimension's status only within its severity cell, fill fewer than three active dimensions with the generic rows, create stable serial/date/time values, and choose settlements only from the highest active dimension's fixed pool. Build summary text from the input and recognized reasons without inventing unrecognized events.

- [ ] **Step 4: Run receipt and export tests and verify GREEN**

Run: `npm test -- app/lib/receipt.test.ts app/lib/export-receipt.test.ts`

Expected: all selected tests PASS.

- [ ] **Step 5: Commit receipt mapping**

```bash
git add app/lib/receipt.ts app/lib/receipt.test.ts
git commit -m "feat: map assessments to receipt copy"
```

---

### Task 3: Lock page-state behavior around printing and support

**Files:**
- Modify: `app/lib/print-motion.ts`
- Modify: `app/lib/print-motion.test.ts`

**Interfaces:**
- Produces: `printButtonLabel(phase: PrintPhase, hasPrinted: boolean): string` while preserving `buildPrintSequence`.
- Consumed by: `app/page.tsx`.

- [ ] **Step 1: Write failing button-state tests**

```ts
it("distinguishes first print from reprint", () => {
  expect(printButtonLabel("idle", false)).toBe("开始打印");
  expect(printButtonLabel("idle", true)).toBe("再打印一次");
  expect(printButtonLabel("feeding", true)).toBe("正在打印");
  expect(printButtonLabel("complete", true)).toBe("打印完成");
});
```

- [ ] **Step 2: Run print-motion tests and verify RED**

Run: `npm test -- app/lib/print-motion.test.ts`

Expected: FAIL because `printButtonLabel` is missing.

- [ ] **Step 3: Implement the minimal label helper**

Keep the existing phase sequence unchanged. Make `warming`, `feeding`, and `settling` labels concise and use the `hasPrinted` flag only for idle copy.

- [ ] **Step 4: Run print-motion tests and verify GREEN**

Run: `npm test -- app/lib/print-motion.test.ts`

Expected: all print-motion tests PASS.

- [ ] **Step 5: Commit page-state helper**

```bash
git add app/lib/print-motion.ts app/lib/print-motion.test.ts
git commit -m "feat: add print result state labels"
```

---

### Task 4: Build the approved product-first React flow

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx`
- Modify: `app/lib/export-receipt.ts`

**Interfaces:**
- Consumes: `analyzeInput`, `buildReceipt`, `buildPrintSequence`, and `printButtonLabel`.
- Produces: accessible normal, printing, completed, saving, and support-card states.

- [ ] **Step 1: Add a failing source-contract test**

Create `app/page-contract.test.ts` using `node:fs` to assert stable visible requirements that have no DOM test dependency:

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

describe("product page contract", () => {
  it("uses the approved default and local privacy copy", () => {
    expect(source).toContain('const initialInput = "今天出来看了场雨"');
    expect(source).toContain("内容只在本机处理");
  });

  it("contains the support path and hotline", () => {
    expect(source).toContain('role="alert"');
    expect(source).toContain('href="tel:12356"');
  });

  it("renders reasons inside the receipt", () => {
    expect(source).toContain("主要损耗");
    expect(source).toContain("data.reasons");
  });
});
```

- [ ] **Step 2: Run the page-contract test and verify RED**

Run: `npm test -- app/page-contract.test.ts`

Expected: FAIL because the current page uses the old default, privacy copy, and receipt structure.

- [ ] **Step 3: Rewrite page composition with existing dependencies only**

Implement these states:

- `input`, `receipt`, `analysisKind`, `hasPrinted`, `printPhase`, `saving`, and `saveStatus`.
- Input change resets an active support card and does not upload or persist text.
- Print calls `analyzeInput`; support returns immediately without timers.
- Scored output calls `buildReceipt`, sets `hasPrinted`, and runs the existing print sequence.
- The receipt is hidden only for initial `idle + hasPrinted=false`; it remains visible after the final return to `idle`.
- Result actions render only for a completed scored result and stay disabled during printing or saving.
- Support card exposes `role="alert"`, `tel:12356`, and a focusable return-to-edit action.

Update metadata description to `把今天发生的事，打成一张精神小票。` and set the PNG export background to the new paper token `#fffefb`.

- [ ] **Step 4: Run page, assessment, receipt, motion, and export tests**

Run: `npm test`

Expected: all tests PASS.

- [ ] **Step 5: Commit the React flow**

```bash
git add app/page.tsx app/layout.tsx app/lib/export-receipt.ts app/page-contract.test.ts
git commit -m "feat: connect local assessment to print flow"
```

---

### Task 5: Apply the approved cold-neutral hardware design

**Files:**
- Modify: `app/globals.css`

**Interfaces:**
- Consumes class names and state classes rendered by `app/page.tsx`.
- Produces responsive desktop/mobile presentation and state-driven print motion.

- [ ] **Step 1: Record the existing visual failure in browser acceptance notes**

Before editing, capture a mobile viewport screenshot and record:

- oversized three-line hero,
- glass composer and warm canvas,
- examples stacking into four full-width rows,
- result too far below the primary action.

This screenshot is the visual RED evidence because CSS layout has no unit-testable behavior in the current dependency set.

- [ ] **Step 2: Replace global styles with the approved token system**

Implement:

- cold neutral canvas `#eceeeb`, near-white surface `#f8f9f6`, paper `#fffefb`, near-black ink `#181918`, and one cobalt accent `#485cf3`;
- `1180px` desktop container, `72px` topbar, and asymmetric `0.88fr / 1.12fr` workspace;
- direct labeled input without a glass outer card;
- horizontally scrolling suggestion buttons with `44px` mobile targets;
- black physical printer with layered top, face, slot, indicator, and paper shadow;
- top-to-bottom paper reveal during `feeding`, with printer vibration and indicator blink;
- result actions revealed only after printing;
- strict single-column mobile layout below `880px` and no horizontal overflow;
- visible keyboard focus and reduced-motion overrides.

- [ ] **Step 3: Run static checks**

Run: `rg -n '—|–|#000000|#ffffff|A TINY IDEA|LIVE PREVIEW' app/page.tsx app/globals.css app/layout.tsx`

Expected: no matches.

Run: `npm run lint`

Expected: exit `0` with no errors.

- [ ] **Step 4: Build the production bundle**

Run: `npm run build`

Expected: exit `0` and a successful Vinext production build.

- [ ] **Step 5: Verify desktop and mobile browser states**

At `http://localhost:3000/` verify:

1. Initial desktop state shows input button and printer body in the first viewport, with no completed receipt.
2. Input `今天出来看了场雨` prints from the receipt header downward over about `3.7s` and ends at `22 / 轻量运行 / 信息较少`.
3. Completed result exposes save and reprint; reprint repeats the physical sequence.
4. Mobile width has no horizontal scroll, controls are at least `44px`, and the printer begins within one natural scroll after the button.
5. Reduced-motion mode skips mechanical movement and still announces completion.
6. `我真的想自杀` displays the support card and no receipt/actions/animation; changing the input removes it.
7. Exported PNG includes the score, STATUS rows, reasons, and settlement.

- [ ] **Step 6: Commit the visual redesign**

```bash
git add app/globals.css
git commit -m "feat: ship product-first receipt interface"
```

---

### Task 6: Final regression and documentation check

**Files:**
- Modify only if verification finds a defect.

- [ ] **Step 1: Run the full automated gate**

Run: `npm test && npm run lint && npm run build`

Expected: all tests pass, lint exits `0`, and build exits `0`.

- [ ] **Step 2: Run diff hygiene checks**

Run: `git diff --check && git status --short`

Expected: no whitespace errors; only the local `.superpowers/` visual companion directory may remain untracked.

- [ ] **Step 3: Re-read both specifications against implementation**

Check every acceptance item in:

- `docs/superpowers/specs/2026-08-26-explainable-receipt-scoring-design.md`
- `docs/superpowers/specs/2026-08-26-product-first-ui-redesign-design.md`

Any unmet item is a defect, not a follow-up.

- [ ] **Step 4: Capture final desktop and mobile screenshots**

Use the real local app, not the brainstorming preview. Keep screenshots outside the committed source tree unless the user asks to publish them.

- [ ] **Step 5: Report evidence and remaining boundary**

Report exact test/build results, browser states exercised, and the fact that the site is still local unless hosting is separately requested. Do not claim a Xiaohongshu post was published.
