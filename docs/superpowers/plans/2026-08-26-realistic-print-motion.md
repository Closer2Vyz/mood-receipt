# Realistic Print Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the instant receipt reveal with one realistic, accessible thermal-printer sequence lasting about three seconds.

**Architecture:** Define the print phases and timing as a pure TypeScript sequence so behavior is testable and UI copy stays synchronized. The React page schedules those phases, while CSS owns the physical paper feed, printer vibration, indicator light, and reduced-motion fallback.

**Tech Stack:** React 19, TypeScript, CSS keyframes, Vitest.

## Global Constraints

- Motion is limited to the print interaction; no page-load choreography or unrelated decoration.
- Normal sequence: 300ms warm-up, 2400ms feed, 350ms settle, 650ms completion message.
- No sound, bounce easing, elastic easing, motion library, or animated layout dimensions.
- Paper movement uses clip-path and transform; machine feedback remains low amplitude.
- `prefers-reduced-motion` uses a sequence no longer than 200ms.
- The print and save controls stay disabled until the sequence is complete.

---

### Task 1: Define and test the print phase sequence

**Files:**
- Create: `app/lib/print-motion.test.ts`
- Create: `app/lib/print-motion.ts`

**Interfaces:**
- Produces: `PrintPhase = "idle" | "warming" | "feeding" | "settling" | "complete"`
- Produces: `buildPrintSequence(reducedMotion: boolean): PrintStep[]`
- Produces: `printPhaseLabel(phase: PrintPhase): string`

- [ ] **Step 1: Write the failing tests**

```ts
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
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npx vitest run app/lib/print-motion.test.ts`

Expected: FAIL because `app/lib/print-motion.ts` does not exist.

- [ ] **Step 3: Implement the minimal pure sequence**

```ts
export type PrintPhase = "idle" | "warming" | "feeding" | "settling" | "complete";
export type PrintStep = { phase: PrintPhase; at: number };

const standardSequence: PrintStep[] = [
  { phase: "warming", at: 0 },
  { phase: "feeding", at: 300 },
  { phase: "settling", at: 2700 },
  { phase: "complete", at: 3050 },
  { phase: "idle", at: 3700 },
];

const reducedSequence: PrintStep[] = [
  { phase: "complete", at: 0 },
  { phase: "idle", at: 180 },
];

export function buildPrintSequence(reducedMotion: boolean) {
  return reducedMotion ? reducedSequence : standardSequence;
}

export function printPhaseLabel(phase: PrintPhase) {
  const labels: Record<PrintPhase, string> = {
    idle: "打印今日精神状态",
    warming: "机器预热中…",
    feeding: "正在打印…",
    settling: "正在出纸…",
    complete: "打印完成",
  };
  return labels[phase];
}
```

- [ ] **Step 4: Run the focused test and verify GREEN**

Run: `npx vitest run app/lib/print-motion.test.ts`

Expected: 3 tests PASS.

---

### Task 2: Synchronize React state with the physical sequence

**Files:**
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: `buildPrintSequence()` and `printPhaseLabel()` from Task 1
- Produces: phase-specific classes on `.printer` and `.receipt-stage`

- [ ] **Step 1: Replace the boolean print state with `PrintPhase`**

Use `printPhase !== "idle"` as the interaction lock and derive button copy from `printPhaseLabel(printPhase)`.

- [ ] **Step 2: Schedule and clean up each phase**

On print, clear old timers, generate the receipt once, detect `matchMedia("(prefers-reduced-motion: reduce)")`, then schedule every `PrintStep` with `window.setTimeout`. Store timer IDs in a ref and clear them on unmount.

- [ ] **Step 3: Expose phase state to the printer markup**

Add `is-warming`, `is-feeding`, `is-settling`, and `is-complete` classes. Keep `aria-live="polite"` and show the current label in the preview caption.

---

### Task 3: Build the physical animation and verify it

**Files:**
- Modify: `app/globals.css`

**Interfaces:**
- Consumes: phase classes from Task 2
- Produces: signature thermal feed animation with reduced-motion fallback

- [ ] **Step 1: Add motion tokens and semantic phase rules**

Define `--ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1)`. Raise the printer top and slot above the paper. Use `.is-feeding` for the long linear reveal, `.is-settling` for the short deceleration, and active printer classes for LED and machine feedback.

- [ ] **Step 2: Implement the keyframes**

- `thermal-feed`: reveal from `clip-path: inset(0 0 94% 0)` to `inset(0)` over 2400ms with a small downward transform.
- `thermal-jitter`: alternate no more than 0.7px horizontally with `steps(2, end)` while feeding.
- `printer-hum`: alternate no more than 0.5px vertically while feeding.
- `receipt-settle`: move from -3px to 1px to 0 using `--ease-out-quint`, without bounce easing.
- `printer-ready`: one restrained LED expansion during completion.

- [ ] **Step 3: Add the reduced-motion fallback**

Under `prefers-reduced-motion: reduce`, cancel the mechanical keyframes and use a 160ms opacity transition for the receipt.

- [ ] **Step 4: Run all verification**

Run:

```bash
npm test
npm run build
```

Expected: 3 test files pass, 7 tests pass, and build exits 0.

- [ ] **Step 5: Commit**

```bash
git add PRODUCT.md docs/superpowers app/page.tsx app/globals.css app/lib/print-motion.ts app/lib/print-motion.test.ts
git commit -m "feat: add realistic receipt print motion"
```
