# Zero-Cost Public Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish 今日精神小票 as a public GitHub project with a zero-cost playable URL and a ready-to-post Xiaohongshu launch draft.

**Architecture:** Keep the product unchanged and fully browser-local. GitHub hosts the public source; OpenAI Sites hosts the existing Vinext build; the Xiaohongshu draft carries both links so the product page stays free of promotion.

**Tech Stack:** Vinext, React 19, TypeScript, OpenAI Sites, GitHub CLI, Markdown

## Global Constraints

- Do not add GitHub, follow, or promotional UI to the product page.
- Do not add login, analytics, persistence, a remote AI API, a custom domain, or paid infrastructure.
- Never commit `.superpowers/`, credentials, local caches, or generated deployment archives.
- Run one production build and one deployed core-flow smoke check; do not repeat the full test suite when product logic is unchanged.
- The public repository is `https://github.com/Closer2Vyz/mood-receipt` with default branch `main`.

---

### Task 1: Make the repository launch-ready

**Files:**
- Modify: `.gitignore`
- Modify: `README.md`
- Create: `LICENSE`
- Create: `docs/media/mood-receipt-preview.png`

**Interfaces:**
- Consumes: the approved local page at `http://localhost:3000/`
- Produces: a public repository home page with a preview, privacy boundary, run instructions, and license

- [ ] **Step 1: Exclude local brainstorming state**

Add this exact entry to `.gitignore`:

```gitignore
/.superpowers/
```

- [ ] **Step 2: Add the MIT license**

Create `LICENSE` with the standard MIT License text, copyright year `2026`, and holder `Closer2Vyz`.

- [ ] **Step 3: Capture the approved product state**

Save one PNG of the existing approved page as `docs/media/mood-receipt-preview.png`. Do not alter the page to stage the screenshot.

- [ ] **Step 4: Replace the short README with the launch README**

The README must contain, in this order:

1. `# 今日精神小票`
2. One-sentence value proposition: `输入一句今天发生的事，把今天打成一张可以保存的小票。`
3. `docs/media/mood-receipt-preview.png`
4. An `在线试玩` section that is added only after Sites returns the real production URL
5. Three product bullets: local explainable scoring, realistic four-second print motion, PNG export
6. The existing privacy and non-diagnostic boundaries
7. `npm install`, `npm run dev`, `npm test`, and `npm run build`
8. An AI collaboration disclosure and MIT license note

- [ ] **Step 5: Verify and commit**

Run:

```bash
git diff --check
git status --short
```

Expected: only `.gitignore`, `README.md`, `LICENSE`, and the preview image are launch changes; `.superpowers/` is absent.

Commit:

```bash
git add .gitignore README.md LICENSE docs/media/mood-receipt-preview.png
git commit -m "docs: prepare mood receipt for public launch"
```

### Task 2: Publish the zero-cost playable site

**Files:**
- Modify: `.openai/hosting.json`
- Modify: `README.md`

**Interfaces:**
- Consumes: the exact committed Vinext source from Task 1
- Produces: one public production URL and a README that links to it

- [ ] **Step 1: Build once**

Run:

```bash
npm run build
```

Expected: exit code `0`, including `dist/server/index.js` and `dist/.openai/hosting.json` in the staged hosting output.

- [ ] **Step 2: Create and publish the Site**

Use the Sites connector exactly once to create `mood-receipt`, persist the returned opaque `project_id` in `.openai/hosting.json`, save the validated build as one version, and deploy it publicly. Do not create D1, R2, secrets, or paid resources.

- [ ] **Step 3: Insert the real URL into README**

After deployment succeeds, add the exact returned production URL under `## 在线试玩`. Do not leave example, preview, or placeholder URLs.

- [ ] **Step 4: Perform one core-flow smoke check**

Open the production URL once, enter `今天出来看了场雨`, verify the printed result reaches `22 / 轻量运行 / 信息有限`, and verify saving the receipt is available. Do not perform extra viewport or visual regression passes.

- [ ] **Step 5: Commit and push**

Run:

```bash
git diff --check
git add .openai/hosting.json README.md
git commit -m "chore: publish mood receipt demo"
git push origin HEAD:main
```

Expected: GitHub `main` contains the exact deployment metadata and real playable URL.

### Task 3: Prepare tomorrow's Xiaohongshu post

**Files:**
- No product-source changes

**Interfaces:**
- Consumes: the final Sites production URL and `https://github.com/Closer2Vyz/mood-receipt`
- Produces: a copy-ready title, body, tags, cover/on-screen copy, and pinned-comment fallback

- [ ] **Step 1: Draft the post around the finished result**

Lead with the printed receipt and the fact that the first post received no ideas, so one small idea was built first. Avoid account-operation, traffic, and tutorial framing.

- [ ] **Step 2: Include both final links only in the post**

Add the exact production URL and GitHub repository URL to the draft. Keep the product page itself link-free.

- [ ] **Step 3: Run one compliance and clarity pass**

State that AI participated in development, avoid psychological-diagnosis claims, and keep the call to action to one sentence: invite readers to leave the next small idea.

- [ ] **Step 4: Deliver the reusable draft**

Return the final post in a `social_post` writing block, plus a one-line pinned-comment fallback containing the searchable GitHub path if Xiaohongshu does not make the raw URL clickable.
