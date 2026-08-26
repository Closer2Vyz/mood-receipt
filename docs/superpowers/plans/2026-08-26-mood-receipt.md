# 今日精神小票 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first one-page site that turns one sentence about the user's day into a humorous, downloadable Chinese receipt image.

**Architecture:** Use the standard OpenAI Sites scaffold with a single client page. Keep copy generation in a pure deterministic TypeScript module, keep rendering in focused React components, and export only the receipt DOM node through `html-to-image`. No user input leaves the browser.

**Tech Stack:** OpenAI Sites scaffold, React, TypeScript, CSS, Vitest, `html-to-image`.

## Global Constraints

- The product name is `今日精神小票` and the main line is `把今天的精神状态，打印出来。`.
- The first usable result must require no login and at most three user actions.
- Input stays in the browser and is not persisted after refresh.
- Generation uses local keyword and template rules; no model API, database, analytics, or network request.
- The tone is restrained self-deprecating humor, never diagnosis or treatment advice.
- The saved PNG contains only the receipt, at high resolution, with no page controls or background.
- Mobile portrait is the primary viewport; Chinese text must not overflow.

---

### Task 1: Scaffold the site and implement deterministic receipt generation

**Files:**
- Create: `package.json` and scaffold files through `@openai/create-sites@0.2.0`
- Create: `app/lib/receipt.ts`
- Create: `app/lib/receipt.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: `input: string`, optional `date: Date`
- Produces: `generateReceipt(input: string, date?: Date): ReceiptData`
- Produces: `ReceiptData` with `serial`, `dateLabel`, `input`, `items`, `score`, `settlement`, and `footer`

- [ ] **Step 1: Scaffold and install the two focused dependencies**

Run:

```bash
npm create --yes @openai/sites@0.2.0 . -- --yes
npm install html-to-image
npm install --save-dev vitest
```

Expected: the site scaffold exists, `.openai/hosting.json` is present, and `npm run build` is available.

- [ ] **Step 2: Add the failing generator tests**

Create `app/lib/receipt.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { generateReceipt } from "./receipt";

describe("generateReceipt", () => {
  it("uses work-specific copy for meeting input", () => {
    const receipt = generateReceipt("开了三场会，什么也没决定", new Date("2026-08-26T12:00:00+08:00"));
    expect(receipt.input).toBe("开了三场会，什么也没决定");
    expect(receipt.items.map((item) => item.label)).toContain("无效开会");
    expect(receipt.settlement).toContain("不被 @");
  });

  it("returns a useful fallback and is deterministic", () => {
    const a = generateReceipt("今天说不上来", new Date("2026-08-26T12:00:00+08:00"));
    const b = generateReceipt("今天说不上来", new Date("2026-08-26T12:00:00+08:00"));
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
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npx vitest run app/lib/receipt.test.ts`

Expected: FAIL because `app/lib/receipt.ts` does not exist.

- [ ] **Step 4: Implement the pure generator**

Create `app/lib/receipt.ts` with these public types and behavior:

```ts
export type ReceiptItem = { label: string; value: string };

export type ReceiptData = {
  serial: string;
  dateLabel: string;
  input: string;
  items: ReceiptItem[];
  score: number;
  settlement: string;
  footer: string;
};

type Scenario = {
  keywords: string[];
  items: Array<[string, string[]]>;
  settlements: string[];
};

const scenarios: Scenario[] = [
  {
    keywords: ["会", "加班", "老板", "工作", "班"],
    items: [
      ["无效开会", ["3 次", "循环播放", "占用 2.5h"]],
      ["强装镇定", ["8 小时", "持续在线", "熟练度 99%"]],
      ["剩余电量", ["12%", "勉强开机", "请勿打扰"]],
    ],
    settlements: ["应报销：一个不被 @ 的晚上", "应补发：一个完整周末"],
  },
  {
    keywords: ["考试", "作业", "论文", "学习", "ddl"],
    items: [
      ["知识入账", ["0.7 页", "正在加载", "稍后到账"]],
      ["截止日期", ["正在靠近", "贴脸提醒", "拒绝查看"]],
      ["自我安慰", ["先睡再说", "明天一定", "还能抢救"]],
    ],
    settlements: ["应报销：一次无负担的早睡", "建议补偿：半天合法发呆"],
  },
  {
    keywords: ["消息", "回复", "社交", "聊天", "人"],
    items: [
      ["消息未回", ["7 条", "稍后处理", "精神离线"]],
      ["礼貌微笑", ["已透支", "自动续费", "库存不足"]],
      ["独处余额", ["急需充值", "剩余 5%", "等待到账"]],
    ],
    settlements: ["应报销：两个小时的绝对安静", "建议补偿：今晚不用解释"],
  },
  {
    keywords: ["累", "困", "睡", "疲惫", "没精神"],
    items: [
      ["清醒时长", ["勉强维持", "已超预算", "读取失败"]],
      ["灵魂在线", ["2%", "偶尔闪烁", "暂无响应"]],
      ["休息欠款", ["严重逾期", "待补 8h", "利息上涨"]],
    ],
    settlements: ["应报销：一觉睡到自然醒", "建议补偿：关闭所有闹钟"],
  },
];

export function generateReceipt(input: string, date = new Date()): ReceiptData {
  const clean = input.trim().slice(0, 60) || "今天说不上来";
  const hash = [...clean].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 17);
  const scenario = scenarios.find((entry) => entry.keywords.some((word) => clean.toLowerCase().includes(word))) ?? {
    keywords: [],
    items: [
      ["今日情绪", ["成分复杂", "暂未命名", "轻微超载"]],
      ["正常营业", ["表面上", "低功耗模式", "间歇在线"]],
      ["快乐余额", ["等待到账", "库存盘点中", "仍有一点"]],
    ],
    settlements: ["应报销：一件不用解释的小事", "建议补偿：今晚对自己好一点"],
  } satisfies Scenario;
  const pick = <T,>(values: T[], offset: number) => values[(hash + offset) % values.length];
  return {
    serial: `NO.${String(hash % 1000000).padStart(6, "0")}`,
    dateLabel: new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date),
    input: clean,
    items: scenario.items.map(([label, values], index) => ({ label, value: pick(values, index * 13) })),
    score: 40 + (hash % 60),
    settlement: pick(scenario.settlements, 29),
    footer: "本小票不具备报销效力，但你的疲惫有效。",
  };
}
```

- [ ] **Step 5: Run tests and commit**

Run: `npx vitest run app/lib/receipt.test.ts`

Expected: 3 tests PASS.

Commit: `git add package.json package-lock.json app/lib && git commit -m "feat: add local receipt generator"`

---

### Task 2: Build the first meaningful mobile receipt experience

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`

**Interfaces:**
- Consumes: `generateReceipt(input: string): ReceiptData`
- Produces: `ReceiptCard({ data, receiptRef })` and the visible generator flow

- [ ] **Step 1: Replace starter metadata**

Set the layout title to `今日精神小票` and description to `把今天的精神状态，打印出来。`.

- [ ] **Step 2: Implement the coherent first viewport**

`app/page.tsx` must:

- initialize with `开了三场会，什么也没决定` and a generated example;
- render brand line, one-line explanation, input, character counter, primary print button, and receipt;
- use a `printing` state for a one-second print transition;
- support Enter to generate while preserving Shift+Enter for a newline;
- disable generation only while printing;
- keep all input local in React state.

Use this state contract:

```ts
const [input, setInput] = useState("开了三场会，什么也没决定");
const [receipt, setReceipt] = useState(() => generateReceipt("开了三场会，什么也没决定"));
const [printing, setPrinting] = useState(false);
const receiptRef = useRef<HTMLDivElement>(null);
```

- [ ] **Step 3: Implement the receipt-led visual system**

`app/globals.css` must define:

- warm gray canvas `#e9e6df` and near-black ink `#171717`;
- electric blue action `#3157ff` used only for interactive emphasis;
- a centered, narrow mobile composition with a maximum content width near 430px;
- a physical receipt with off-white paper, subtle grain, shadow, perforated top and bottom edges;
- dense receipt typography with tabular numbers and clear dividers;
- touch targets at least 44px tall;
- a print animation that clips/reveals the receipt vertically and respects `prefers-reduced-motion`;
- responsive behavior for 320px-wide screens without horizontal scrolling.

- [ ] **Step 4: Start the development server and open the first meaningful preview**

Run: `npm run dev`

Expected: the exact local URL responds successfully and the route compiles without a blocking error.

Open that URL once in Codex after the sample receipt, input, and print action are all present.

- [ ] **Step 5: Commit the recognizable product slice**

Commit: `git add app && git commit -m "feat: build mood receipt experience"`

---

### Task 3: Add high-resolution receipt export and complete interactions

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/globals.css`
- Create: `app/lib/export-receipt.ts`
- Create: `app/lib/export-receipt.test.ts`

**Interfaces:**
- Consumes: `HTMLElement`, output filename
- Produces: `exportReceipt(node: HTMLElement, filename: string): Promise<void>`

- [ ] **Step 1: Add the failing filename test**

Export a pure helper `receiptFilename(serial: string): string` and test:

```ts
import { expect, it } from "vitest";
import { receiptFilename } from "./export-receipt";

it("creates a safe PNG filename", () => {
  expect(receiptFilename("NO.001234")).toBe("今日精神小票-001234.png");
});
```

- [ ] **Step 2: Implement export**

Use `toPng(node, { pixelRatio: 2, cacheBust: true, backgroundColor: "#fbfaf5" })`, create a temporary anchor, download the returned URL, and remove the anchor. Throw a readable error when the node is absent or conversion fails.

- [ ] **Step 3: Wire Save and Print Again actions**

- `保存小票` exports only `receiptRef.current`.
- `再打印一次` preserves the user's sentence but regenerates the animation.
- A small inline status reports `已保存` or `保存失败，请截图保存` without blocking the page.

- [ ] **Step 4: Run focused tests and commit**

Run: `npx vitest run app/lib/receipt.test.ts app/lib/export-receipt.test.ts`

Expected: 4 tests PASS.

Commit: `git add app package.json package-lock.json && git commit -m "feat: export receipts as png"`

---

### Task 4: Final validation and content-ready examples

**Files:**
- Modify: `app/page.tsx`
- Modify: `README.md`

**Interfaces:**
- Consumes: the completed one-page app
- Produces: buildable site and four content-ready sample inputs

- [ ] **Step 1: Add four sample chips**

Use exactly these scenarios so the XHS post can show visibly different results:

1. `开了三场会，什么也没决定`
2. `论文还剩两天，我决定先整理桌面`
3. `消息看见了，但真的不知道怎么回`
4. `睡了八小时，醒来还是像没充上电`

Tapping a chip fills the input but does not auto-generate, so the user remains in control.

- [ ] **Step 2: Update the README**

Document the product sentence, local-only privacy boundary, start command, test command, and build command. Do not claim AI analysis or online storage.

- [ ] **Step 3: Run complete verification**

Run:

```bash
npx vitest run
npm run build
```

Expected: all tests pass and the production build exits with code 0.

- [ ] **Step 4: Verify the final route and commit**

Make one successful non-browser request to the local URL after the final build. Do not perform extra browser inspection unless explicitly requested.

Commit: `git add app README.md package.json package-lock.json && git commit -m "chore: finish mood receipt release"`

