# LearnDev — AI PRD Generator

A lightweight Single-Page Application to generate structured PRDs (Project Requirements Documents) using
Gemini 2.5 Flash / Pro (or any OpenAI-compatible endpoint via 9Router) with a pure client-side stack.

Tech: HTML5, Tailwind CSS (v3.4.19), Vanilla JS, Mermaid, SweetAlert2, Font Awesome icons.
PWA enabled via `sw.js` + `manifest.json`.

## Index

| # | Section |
|---|---------|
| 1 | Quick Start |
| 2 | Configuration (API Key, 9Router) |
| 3 | Prompt Structure & Token Saver |
| 4 | **Replika Mode** |
| 5 | Output Actions |
| 6 | History |
| 7 | Theme |
| 8 | Development / Cache Busting |
| 9 | **Design Kit (Opsional)** |

---

## 1. Quick Start

1. Open `index.html` in a modern browser (Chrome/Edge/Firefox) or run the local dev server:
   `node .bcode/serve.js`
2. Enter your Gemini API Key in the navbar (top-right) — or use the default **9Router / Local endpoint** path.
3. Type your app idea in the left panel and click **Generate PRD**.

## 2. Configuration

- **API Key**: `Gemini API --> Button` (top navbar). Stored in `localStorage: learndev_gemini_api_key`.
- **9Router URL**: Local endpoint (`:8899`) stores it to `learndev_9router_url`. If a 9Router URL is set, messages are sent as an OpenAI-compatible chat, with `Bearer` auth if the key exists.

Both settings are persistent in the browser.

## 3. Prompt Structure & Token Saver

The system prompt is built by `app.js / buildSystemPrompt()`. Every PRD contains:

1. Executive Summary & Problem Statement
2. Technical Architecture & Tech Stack
3. **Product Design Specification** (palette, typography, layout — forced)
4. User Stories & Requirements
5. **Database Schema (ERD)** — Mermaid `erDiagram`, no SQL-typed chars
6. API Endpoints Specification
7. Feature Details & User Stories (MoSCoW)
8. **AGENTS.md File Guide / Cursor Rules**
9. Timeline & Milestones / Appendix

**Token Saver & Optimization** section includes 3 flags:

- `Compress Prompt & Context` — sentence compression / reduced repetition.
- `Concise` — code notation.
- `Minimalist` — YAGNI-only architecture.

## 4. Replika Mode

Replika Mode turns the generator into a **recon-style app analyst**: give it a target app URL, and the prompt builds a structured discovery pass before synthesizing the PRD.

### Usage

1. **(Recommended) Toggle On** — `Replika Mode` toggle at the bottom of the config panel.
2. **Enter the Target URL** — e.g. `https://web.whatsapp.com` (the URL must be reachable by the AI agent; the target does not need to support scraping, the AI infers the app's structure from public info).
3. **Choose a Template** (optional):
   - `Clone` — full-feasibility PRD mirroring the target app (default).
   - `Swift MVP` — minimal set of core features for quick validation.
   - `Full Build` — full system blueprint incl. infra, migrations, and deployments.
4. Type your app idea (optional) and hit **Generate PRD**.

The prompt builder injects the **REPLICA RECON (ACTIVE)** block into the system prompt:

```
REPLICA MODE — TARGET APP RECON (ACTIVE):
Target App URL: https://web.whatsapp.com
Replika Template: clone

PHASE 1 — Discovery & Analysis (outline before writing):
1. Screen Inventory: identify and list all screens or pages visible or inferable.
2. User Flows: describe key user journeys from entry to completion.
3. Feature Matrix: catalog all features with priority.
4. Data Model: identify core entities and relationships.
5. UI Direction: visual style, layout patterns, tone, and components used.

PHASE 2 — Clone Synthesis: ...
```

### Rules

- URL validation happens on `input` / `blur` / `generate` — an invalid/empty URL aborts generation (error badge shown).
- `replikaMode`, `replikaUrl`, `replikaTemplate` are persisted to `localStorage` key `learndev_replika_settings`.
- History items keep `replikaMode` / `replikaUrl` / `replikaTemplate` fields; the History modal marks them with a **Replika** chip.
- Mermaid sanitizer (`cleanMermaidCode`) now preserves `namespace` blocks (`namespace replika { ... }`), so the AI-safe diagram namespace is rendered correctly.

## 5. Output Actions

After generation the toolbar shows:

- **Copy** — markdown to clipboard.
- **Download .pdf** — `html2pdf` / `style.css` print rules.
- **Download .doc** — Word document (`application/msword`).
- **Download AGENTS.md** — re-formatted extraction of Section 8 of the PRD, ready to paste into Cursor / Claude / Windsurf / OpenCode.
- **Share** — copy the markdown via `navigator.share`.
- **Mermaid Diagram** — expand/copy/download (SVG, PNG, JPG, fullscreen).

## 6. History

History is kept in `localStorage` under `learndev_prd_history`, max 20 items. The modal supports:

- Bulk select / select-all, delete selected, delete all (`Swal` inline confirm).
- Preview on load (resets the generation state).
- Item history rows are rendered with the title, date, and a Replika chip if applicable.

## 7. Theme

Pick `Dark (Emerald)` or `Light` from the top dropdown. `uiTheme` and the dark/light class change both the MIN/toolbar and the Mermaid config.

## 8. Development / Cache Busting

- `app.js` has a **cache buster** in `index.html`: `<script src="./app.js?v=82"></script>`. Every change to `app.js` must bump this number (v47 → v48 → v49 ...).
- A model response that stops before the last sections (Section 7/8) or ends on an unfinished table row is detected as **truncated** — the call is retried twice with exponential backoff before failing.
- Content-quality retries use a **single attempt budget** (`withRetryOnTruncation` takes `attempt`): guide-only content routes to the corrective nudge, truncation to plain retries, model error stubs stay on the plain path, and mixed failure modes (guide <-> truncated alternate) end at exactly 3 total calls — the internal progress marker is never thrown at the user.
- When the direct Gemini endpoint is persistently overloaded (503/529) the request **falls back once to `gemini-2.5-flash`** with an amber notice in the progress bar; the raw Google overload message is translated to an actionable Indonesian error.
- **Platform-aware units:** Android/Kotlin/Compose uses `sp`/`dp`; web uses `rem`/`px` — forced on both the PRD design section (Section 3) and the AGENTS.md guide (Section 8).
- **Requirement traceability (v72):** the generator prompt receives the user's brief and requires every named entity, column, role, security mechanism, and API error rule to appear concretely in Sections 5, 6, and 8; the ERD entity cap was raised from 8 to 12 so briefs with many entities are not silently truncated.
- **Conditional POS / Retail domain contract (v72):** when the brief mentions POS, cashier, receipt, thermal printer, or struk, Sections 5/6/8 must include STORES branding/tax columns, USERS/ROLES, append-only AUDIT_LOGS, `idempotency_key`, per-item discount/tax/return status, sync error contracts (`INVALID_IDEMPOTENCY` / `NETWORK_TIMEOUT` / `CONFLICT` + `retry_after`), and SQLCipher + Android Keystore. Non-POS briefs do not receive this block.
- **Android + Rust hybrid notes (v72):** `getSection8Instructions` prioritizes the Android/mobile platform over the Rust stack, so `no_std` / `embedded-hal` / RTOS notes only appear for IoT/embedded targets; Android notes include local DB encryption (SQLCipher) and Android Keystore.
- **Guide-only defense (v73):** the system prompt ends with a `FINAL OUTPUT CHECK` block that explicitly treats a numbered checklist / "Panduan" brief as input, never as the output format, and restates the `# Title` + `## 1.`-`## 8.` contract. On a guide-only retry, `GUIDE_ONLY_HINT` is **prepended to the front** of the system prompt (9Router) / instruction text (Gemini) instead of appended after a long brief; the model's first line is logged to console and shown HTML-escaped in the progress bar.
- **Guide-only escalation (v74):** numbered-section detection tolerates leading indentation and `## 1` without a period; the final rejection error includes the model's first line (`Baris pertama model: "..."`) for diagnosis; on the last retry (`guideOnlyAttempts >= 2`) the long rules prompt is dropped for a short `GUIDE_SKELETON_HINT` + brief skeleton request (both providers, amber progress notice).
- **Full-structure validation (v75):** `isCompletePrdStructure` requires all numbered sections `## 1` through `## 8`, and `sanitizePRD` / `looksLikeGuide` also reject an AGENTS.md H1. This closes the hole where a numbered rules guide (`## 1..## 6`, like the Warung Mama Rio `Downloads/AGENTS.md`) passed the old `## 1`-only check and was shown as a successful PRD.
- **Tail-truncation detection (v76):** `isTruncatedPRD` also treats a response ending on a bare heading (e.g. `### Code` with no body) or an unclosed code fence as cut off, even when sections 1-8 are present. This catches the model stopping mid-Section-8, which previously yielded an `AGENTS.md` export with an empty `### Code` block.
- **Mermaid ERD fallback + diagnostics (v77):** the ERD body-emptying fallback is line-anchored so it never corrupts `||--o{` cardinality tokens; relationship-only labels are quoted; each render attempt uses a unique id and cleans leftover `d<id>` elements; every attempt's inner error is logged to console and surfaced (HTML-escaped) in the fallback box. Mermaid CDN is pinned to `@11` in `index.html` and `sw.js`, with service worker cache `learndev-v7`.
- **Section 8 block enforcement (v78):** `isSection8BlocksComplete` requires the H3 blocks `### Design System Summary` and `### Database Schema Summary` after `## 8`; missing blocks route through the retry pipeline instead of silently yielding a thin AGENTS.md export. `FINAL OUTPUT CHECK` additionally demands `### Code Quality Rules - Anti-Slop`, `### Execution Notes for Agents`, and restatement of money/role/sync-error/test rules from the brief.
- **Section 8 entity coverage (v79):** `isSection8BlocksComplete` also parses the `erDiagram` in Section 5 and requires every entity name to appear in Section 8's `### Database Schema Summary` (e.g. a missing `PRODUCTS` now triggers a retry). The Section 8 template moves the misplaced StateFlow note into Code Quality, requires the full type scale / core components / page shell and all six anti-slop rules, and demands explicit per-entity columns plus brief-specific role/error/test restatement. The AGENTS.md exporter now appends standard platform notes even when the model wrote its own `Execution Notes for Agents` block lacking them.
- **POS `PRODUCTS` + Design System content check (v80):** the POS / RETAIL DOMAIN CONTRACT now explicitly defines `PRODUCTS` (store_id FK, name, barcode, price decimal, stock_qty int, is_active, created_at) and types `TRANSACTION_ITEMS.quantity` as int, closing the contradiction that caused the model to omit the product table despite `product_id` FK. `isSection8BlocksComplete` now requires the Design System block to contain a hex color, `sp`/`dp` on Android, and at least two of button/input/card/modal/page shell; ERD extraction tolerates missing or indented code fences.
- **Brief-specific rules + no duplicate notes (v81):** `### Brief-Specific Execution Rules` is now its own Section 8 template block (no-float money, role/permission matrix, append-only audit constraints, test suites). `isSection8BlocksComplete(content, userPrompt)` enforces those rules for POS briefs (skipped for non-POS briefs). The AGENTS.md exporter inserts standard platform notes inside an existing `### Execution Notes for Agents` block instead of adding a duplicate heading.
- **REGISTERS + API role auth (v82):** the POS contract now defines `REGISTERS` (store_id FK, name, is_active, created_at) so `SHIFTS.register_id` never dangles. For POS briefs, `isSection8BlocksComplete` also rejects a schema mentioning `register_id` without `REGISTERS`, and requires the `### API Endpoints Summary` block to state role authorization per endpoint."
- `style.css` is a hand-compiled Tailwind v3.4.19 subset — new utilities must be appended manually.
- Nodes served by `node .bcode/serve.js` on port 8899.
- Mermaid `htmlLabels: false` + `sanitizeSvgForCanvas` are the only text-rendering paths to keep PNG/JPG export working.

## 9. Design Kit (Opsional)

A chip row under *Tema Visual UI*. Each active chip injects a compact rules block (distilled from installed OpenCode skills, embedded statically so the PWA still works offline) into two places:

- **Section 3 of the PRD** — a `Design Kit Rules (MUST FOLLOW)` block right under *Selected Visual Theme*. With *Compress Prompt* active, each kit collapses to a single sentence.
- **Execution Notes for Agents** (AGENTS.md download) — one line per kit so the coding agent honors the same constraints.

Kits are multi-select, persisted in `localStorage` (`learndev_design_kits`), and carried in the share URL as a `kits` comma-param.

| Kit | Source | License |
|---|---|---|
| Anti-Slop UI | `antislop` / `antislop-ui` / `antislop-human` skills | MIT (claudekit) |
| DaisyUI + Tailwind | public DaisyUI docs (no installed skill exists) | MIT |
| Design System Tokens | `design-system` skill | MIT (claudekit) |
| shadcn/Tailwind Components | `ui-styling` skill | MIT (claudekit) |
| Unslop Redline | `unslop` skill | CC-BY-4.0 (Damir Sokolovsky) |
| UI/UX Pro Max | `ui-ux-pro-max` skill | not declared — added at owner request |
| Impeccable Craft | `impeccable` skill | not declared — added at owner request |

Rule text is a distillation, never a copy of the skill files; each kit block carries its source + license attribution inline.

## Lints / Tests

Located in `.bcode/`:

- `test_live_v62.cjs` — checks HTML/JS/CSS/prompt structure against the live file layout (204/204).
- `test_sanitize_prd.cjs` — sanitizePRD error-stub stripping units (8/8).
- `test_truncated_prd.cjs` — truncated-PRD detection + exponential retry (8/8).
- `test_e2e_section8.js` — runtime E2E test for getSection8Instructions (case-insensitivity, mojibake, platform matching, Android+Rust vs IoT+Rust) (32/32).
- `test_pos_contract.cjs` — executes the real `buildSystemPrompt` / `getSection8Instructions` from `app.js` in a VM: verifies the POS contract completeness, non-POS isolation, and Android/Rust note routing.
- `test_guide_nudge.cjs` — executes the real `buildSystemPrompt` + `GUIDE_ONLY_HINT` from `app.js`: verifies the trailing `FINAL OUTPUT CHECK`, checklist/guide-brief caveat, and front-loaded retry payload on both providers.
- `test_guide_skeleton.cjs` — executes the real detection/retry helpers: indentation-tolerant `## 1`, model first line in the final error, and skeleton escalation active only on the last guide attempt.
- `test_prd_structure.cjs` — executes the real structure guards against a numbered AGENTS.md rules document (`## 1..## 6`) modeled on the user's Warung Mama Rio output: must be rejected; complete `## 1..## 8` PRD must be accepted.
- `test_truncation_tail.cjs` — executes the real `isTruncatedPRD` against mid-Section-8 cutoffs (`### Code` empty heading, unclosed fence, unfinished table row) and a complete PRD with balanced fences.
- `test_mermaid_erd.cjs` — runs the real ERD fallback transforms on the exact 9-entity / 9-relationship diagram from the reported render error; checks `||--o{` preservation, quoted relation labels, diagnostics, and pinned Mermaid CDN.
- `test_section8_blocks.cjs` — executes the real `isSection8BlocksComplete` against the thin Section 8 shape from the user's `Downloads/AGENTS.md` (must retry) and against a Section 8 with all required H3 blocks (must pass).
- `test_section8_entities.cjs` — executes the real `isSection8BlocksComplete` against an ERD with 5 entities (including `PRODUCTS` and `TRANSACTION_ITEMS`), verifying that omitting any entity from the Database Schema Summary is rejected and that a Section 5 without `erDiagram` skips the entity check.
- `test_pos_products.cjs` — checks the POS contract for `PRODUCTS` / `quantity (int)` and executes `isSection8BlocksComplete` against the thin Design System shape from the downloaded `AGENTS.md` (rejected), a complete Section 8 (passes), missing `PRODUCTS` (rejected), missing hex color (rejected), and an unfenced `erDiagram` (still enforced).
- `test_brief_rules.cjs` — executes `isSection8BlocksComplete(content, userPrompt)` against the v80 Section 8 shape (rejected for POS brief, passes non-POS brief, passes with Brief-Specific rules, rejected when role/append-only/test rules are missing) and runs the real exporter merge block to verify no duplicate `Execution Notes` heading.
- `test_registers.cjs` — executes `isSection8BlocksComplete` against the v81 Section 8 shape (missing `REGISTERS` / API role authorization rejected for POS briefs, complete passes, non-POS unaffected) and checks the POS contract for `REGISTERS`."
- `test_extract_full_prd_sections.cjs` — end-to-end download/AP context test (17/17).
- `test_prompt_sections.cjs` — section structure test (14/14).
- `test_subgraph_clean.cjs` — Mermaid subgraph normalization.
- `test_extract_real_source.cjs` — AGENTS.md extraction fidelity.
- `test_design_kits.cjs` — Design Kit registry validity + both prompt injection forms.
- `test_guide_retry.cjs` — guide-only corrective nudge is ASCII-clean and the retry loop bounds at MAX_ATTEMPTS.
- `test_overload_fallback.cjs` — overload (503/529) fallback semantics: one 2.5-flash fallback, none on client errors or when 2.5-flash is primary, translation regex matches only overload messages.
- `test_guide_pipeline.cjs` — full guide/truncation/stub retry pipeline simulation: guide-only content actually sends the corrective nudge on the next request, stub errors stay on the plain budget, all paths bounded at 3.

To run: `node .bcode/test_live_v62.cjs`.
