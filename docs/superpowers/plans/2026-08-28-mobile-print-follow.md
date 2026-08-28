# Mobile Print Follow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make a successful print action move a mobile viewport to the printer exactly once without changing desktop behavior or the existing print timeline.

**Architecture:** Keep viewport policy in a pure function beside the existing print sequence so it can be tested without a browser DOM. The React page owns the output ref and performs one `scrollIntoView` call after a successful local assessment; CSS supplies the top offset.

**Tech Stack:** React 19, TypeScript, CSS, Vitest.

## Global Constraints

- No new dependencies.
- The mobile breakpoint remains exactly `880px`.
- Normal mobile scrolling uses `smooth`; reduced-motion mobile scrolling uses `auto`; desktop returns no scroll behavior.
- A print triggers at most one automatic scroll.
- Do not change scoring, receipt content, print timing, desktop layout, or product-page links.

---

### Task 1: Define the mobile scroll policy

**Files:**
- Modify: `app/lib/print-motion.test.ts`
- Modify: `app/lib/print-motion.ts`

**Interfaces:**
- Produces: `printScrollBehavior(isMobile: boolean, reducedMotion: boolean): "smooth" | "auto" | null`

- [ ] **Step 1: Write the failing test**

Add this case to `app/lib/print-motion.test.ts` and import `printScrollBehavior`:

```ts
it("only follows a print on mobile and respects reduced motion", () => {
  expect(printScrollBehavior(true, false)).toBe("smooth");
  expect(printScrollBehavior(true, true)).toBe("auto");
  expect(printScrollBehavior(false, false)).toBeNull();
  expect(printScrollBehavior(false, true)).toBeNull();
});
```

- [ ] **Step 2: Run the test to verify RED**

Run: `npm test -- app/lib/print-motion.test.ts`

Expected: FAIL because `printScrollBehavior` is not exported.

- [ ] **Step 3: Add the minimal pure implementation**

Append to `app/lib/print-motion.ts`:

```ts
export function printScrollBehavior(
  isMobile: boolean,
  reducedMotion: boolean,
): "smooth" | "auto" | null {
  if (!isMobile) return null;
  return reducedMotion ? "auto" : "smooth";
}
```

- [ ] **Step 4: Run the focused test to verify GREEN**

Run: `npm test -- app/lib/print-motion.test.ts`

Expected: the print-motion test file passes with five tests.

- [ ] **Step 5: Commit the policy**

```bash
git add app/lib/print-motion.ts app/lib/print-motion.test.ts
git commit -m "test: define mobile print follow policy"
```

---

### Task 2: Connect the output stage to one automatic scroll

**Files:**
- Modify: `app/page-contract.test.ts`
- Modify: `app/page.tsx`
- Modify: `app/globals.css`

**Interfaces:**
- Consumes: `printScrollBehavior(isMobile, reducedMotion)` from Task 1.
- Produces: `outputRef` on `.object-stage` and one successful-print `scrollIntoView` call.

- [ ] **Step 1: Write the failing page wiring test**

Add to `app/page-contract.test.ts`:

```ts
it("wires successful mobile printing to the output stage", () => {
  expect(source).toContain("const outputRef = useRef<HTMLDivElement>(null)");
  expect(source).toContain("ref={outputRef}");
  expect(source).toContain("printScrollBehavior(");
  expect(source).toContain("outputRef.current?.scrollIntoView");
});
```

- [ ] **Step 2: Run the contract test to verify RED**

Run: `npm test -- app/page-contract.test.ts`

Expected: FAIL because the output ref and scroll wiring do not exist.

- [ ] **Step 3: Wire the page**

In `app/page.tsx`:

1. Import `printScrollBehavior` from `./lib/print-motion`.
2. Add `const outputRef = useRef<HTMLDivElement>(null);` beside the existing refs.
3. In the successful scored branch, immediately after reading `reducedMotion`, calculate:

```ts
const scrollBehavior = printScrollBehavior(
  window.matchMedia("(max-width: 880px)").matches,
  reducedMotion,
);

if (scrollBehavior) {
  inputRef.current?.blur();
  window.requestAnimationFrame(() => {
    outputRef.current?.scrollIntoView({
      behavior: scrollBehavior,
      block: "start",
    });
  });
}
```

4. Change the output wrapper to `<div className="object-stage" ref={outputRef}>`.

- [ ] **Step 4: Add the mobile top offset**

Inside the existing `@media (max-width: 880px)` `.object-stage` rule in `app/globals.css`, add:

```css
scroll-margin-top: 12px;
```

- [ ] **Step 5: Run the focused tests**

Run: `npm test -- app/lib/print-motion.test.ts app/page-contract.test.ts`

Expected: both files pass.

- [ ] **Step 6: Run final code verification**

Run:

```bash
npm test
npm run build
git diff --check
```

Expected: all tests pass, the production build exits 0, and `git diff --check` produces no output.

- [ ] **Step 7: Commit the feature**

```bash
git add app/page.tsx app/globals.css app/page-contract.test.ts
git commit -m "feat: follow mobile receipt printing"
```

