# CloudBase Mainland Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the verified static build to a temporary China-mainland-first CloudBase URL and replace the Xiaohongshu main demo link only after direct-access verification.

**Architecture:** Authentication stays in the user's browser and no Tencent key enters the repository or chat. Native Next.js static export produces the `out` directory for CloudBase file hosting, while the existing vinext build remains available for Sites. The returned domain is checked directly and finally on the user's no-VPN phone network.

**Tech Stack:** CloudBase CLI 3.7.2, vinext/Vite static output, Git, GitHub.

## Global Constraints

- Use a Tencent Cloud Shanghai-region free trial environment.
- Never request, display, store, or commit SecretId, SecretKey, API keys, tokens, or browser authorization codes.
- Treat `*.tcloudbaseapp.com` as a temporary test domain with possible rate limits, not as guaranteed nationwide production hosting.
- Do not buy a server, paid package, domain, or any other resource without separate user approval.
- Keep the existing ChatGPT Sites deployment as a fallback; do not delete it.
- Do not update the public main link until the new deployment itself works.

---

### Task 1: Authorize CloudBase and select the exact environment

**Files:**
- No repository changes.

**Interfaces:**
- Produces: a validated shell value named `MOOD_RECEIPT_TCB_ENV_ID` containing the selected environment's real `EnvId`.

- [ ] **Step 1: Start browser-based authorization**

Run: `tcb login --flow web`

Expected: Tencent Cloud opens a user authorization page. The user completes login and any required identity verification personally; no credential is copied into chat or a file.

- [ ] **Step 2: List real environments**

Run: `tcb env list --json`

Expected: valid JSON listing CloudBase environments instead of `No valid identity information`.

- [ ] **Step 3: Select or create the free Shanghai environment**

If the list contains a usable `ap-shanghai` free environment, select its exact `EnvId`. If not, pause while the user creates a free trial environment in the CloudBase console, then run `tcb env list --json` once more.

Record the exact returned value in the current shell as `MOOD_RECEIPT_TCB_ENV_ID`; validate that it is non-empty before continuing.

- [ ] **Step 4: Verify static hosting state**

Run: `tcb hosting detail --env-id "$MOOD_RECEIPT_TCB_ENV_ID" --json`

Expected: JSON with the static-hosting service state and default domain. If hosting is not enabled, pause while the user enables static website hosting in that environment, then run the command once more.

---

### Task 2: Deploy the verified artifact and establish the new main link

**Files:**
- Modify after deployment verification: `README.md`
- Create after deployment verification: `docs/social/2026-08-28-xhs-mood-receipt.md`

**Interfaces:**
- Consumes: verified `out` output and `MOOD_RECEIPT_TCB_ENV_ID` from Task 1.
- Produces: the actual fixed `*.tcloudbaseapp.com` URL.

- [ ] **Step 1: Build the exact deployment artifact**

Run:

```bash
npm test
npm run build:static
test -f out/index.html
```

Expected: tests pass, build exits 0, and `out/index.html` exists.

- [ ] **Step 2: Upload the static build**

Run:

```bash
tcb hosting deploy ./out --env-id "$MOOD_RECEIPT_TCB_ENV_ID" --concurrency 5 --retry-count 3 --json
```

Expected: JSON reports successful uploads with no failed files.

- [ ] **Step 3: Read the authoritative deployed domain**

Run: `tcb hosting detail --env-id "$MOOD_RECEIPT_TCB_ENV_ID" --json`

Expected: a fixed default `*.tcloudbaseapp.com` domain for the selected environment.

- [ ] **Step 4: Verify the deployed page once**

Open the exact HTTPS domain and verify:

- page title is `今日精神小票`;
- entering `今天出来看了场雨` and printing produces `22 / 轻量运行 / 信息有限`;
- at mobile width, the page moves to the printer once and the save controls appear;
- no horizontal overflow is present.

- [ ] **Step 5: Request the final domestic-network check**

Ask the user to disable VPN and open the exact CloudBase URL over mobile data. Do not call the link mainland-accessible until the user confirms this check.

- [ ] **Step 6: Promote the verified URL in documentation**

After the user confirms direct access, make the CloudBase URL the first link under `## 在线试玩` in `README.md` and label the existing `chatgpt.site` URL as `备用入口`.

- [ ] **Step 7: Update the exact Xiaohongshu draft**

Create `docs/social/2026-08-28-xhs-mood-receipt.md` with the approved post copy, the verified CloudBase URL `https://miniapp-d9gi58xuta5d3120e-1465180650.tcloudbaseapp.com`, the GitHub URL `https://github.com/Closer2Vyz/mood-receipt`, and a note that CloudBase is a temporary test entrance rather than a guaranteed nationwide production domain.

- [ ] **Step 8: Commit and push**

Run:

```bash
git add README.md docs/social/2026-08-28-xhs-mood-receipt.md
git commit -m "docs: publish mainland demo link"
git push origin HEAD:main
```

Expected: `origin/main` advances to the new commit without force-pushing.
