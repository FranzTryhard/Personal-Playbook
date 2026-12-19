# AGENTS.md — Personal Playbook Web App

Handoff guide summarizing the architecture, completed work, verification status, and remaining priorities for `Personal-Playbook-Web-app`.

---

## 1. Project Context & Purpose

- **Goal:** Client-side personal productivity and reflection tracker for the 9-day Personal Playbook assignment (**Dec 11 – Dec 19, 2026**).
- **Source-of-Truth Assignment Docs (parent workspace):**
  - `../01-Personal-Playbook/guide.docx` — 8-day milestone schedule (Dec 12–19).
  - `../01-Personal-Playbook/Personal_Playbook_Tracker.xlsx` — 8-sheet workbook (`Start Here`, `Four Pillars`, `7-Day Daily Log`, `Habit Cut Tracker`, `Time-Block Day`, `Team Insight`, `Workspace Reset`, `Week Reflection`).
- **Runtime Requirement:** Zero build step; must work cleanly both when opened directly via `file://` (`index.html`) and when served over `http://localhost`.

---

## 2. Current Architecture & File Map

```text
Personal-Playbook-Web-app/
├── AGENTS.md                       # This handoff guide
├── index.html                      # Persistent SPA shell (sidebar + #app-toast + #view-root)
├── pages/                          # Lightweight redirect stubs -> ../index.html#/<route>
│   ├── my-pillars.html
│   ├── daily-tracker.html
│   ├── habit-tracker.html
│   ├── time-blocking.html
│   ├── pressure-plan.html
│   ├── team-insight.html
│   ├── workspace-reset.html
│   ├── weekly-reflection.html
│   ├── final-submission.html
│   └── settings.html
└── assets/
    ├── css/
    │   └── styles.css              # Shell layout lock, scrollbar stability, view fade, icon helpers
    └── js/
        ├── tailwind-config.js      # Shared Tailwind Play CDN config (tokens, typography, dark-* palette)
        ├── store.js                # window.PlaybookStore (localStorage, migrations, metrics, JSON I/O)
        ├── layout.js               # window.PlaybookUI (persistent sidebar, mobile drawer, toast, escapeHtml)
        ├── router.js               # window.PlaybookRouter (hash routing #/<page> + lifecycle mount/unmount)
        └── pages/                  # 11 view modules registered via PlaybookRouter.register(...)
            ├── dashboard.js
            ├── my-pillars.js
            ├── daily-tracker.js
            ├── habit-tracker.js
            ├── time-blocking.js
            ├── pressure-plan.js
            ├── team-insight.js
            ├── workspace-reset.js
            ├── weekly-reflection.js
            ├── final-submission.js
            └── settings.js
```

### Key Architectural Decisions
- **Classic `<script>` IIFE modules (not ES modules / `fetch`):** Kept intentionally so the app runs over `file://` without CORS failures.
- **Persistent Hash-Routed SPA in `index.html`:** Prevents full-page reload flickering, Tailwind Play CDN re-compilation flashes, and sidebar layout shifts when switching views. `pages/*.html` are kept as meta-refresh + `window.location.replace('../index.html#/<route>')` redirects so direct file opens or bookmarks still land on the right view.
- **`styles.css` Layout Lock:** Sets `html { overflow-y: scroll; scrollbar-gutter: stable; }` and pre-locks `.app-shell` / `#app-sidebar` (`16rem`) / `#app-main` geometry before Tailwind CDN finishes scanning.
- **`localStorage` Key:** `personal_playbook_v1` (with in-memory fallback if storage is blocked). Schema upgrades are handled non-destructively in `store.js` via `mergeObjects()` and `migrateState()`.

---

## 3. Completed Work Log

1. **Initial Audit & Refactoring:**
   - Replaced legacy `dashboard/code.html` and `my_pillars/code.html` Stitch exports (which had broken `../dashboard/Dashboard.html` / `../my-pillars/MyPillars.html` links, duplicated configs, unescaped `.innerHTML`, hardcoded `95 min/day` math, and 9 stubbed `#` nav links).
   - Built all 11 functional views backed by `PlaybookStore`.
2. **Priority 1 — Assignment Alignment & Core Logic (Done):**
   - **Habit Tracker:** Added `timeLostMinutes` and `replacementUsed` (`yes`/`no`) per day plus total minutes lost.
   - **Time Blocking:** Added 9-slot full-day template (`DEFAULT_TIME_BLOCKS`, 07:00–20:30), **Load Full-Day Template** action, and separate `actualActivity`, `difference`, and `learned` inputs.
   - **Team Insight:** Added `durationMinutes` (15–20 min), `observableChange`, and explicit `permissionAsked` checkbox with video-safety reminder.
   - **Workspace Reset:** Updated to 6 physical + device-security items (`Before` photo, desk organization, clean devices, auto-lock, password/PIN check without storing secrets, `After` photo) plus optional photo path references.
   - **Weekly Reflection:** Structured around the **3 exact instructor-supplied questions** (`question`, `answer` with live sentence counter targeting 2–3 sentences, `evidence`) plus carry-forward commitments.
   - **Dashboard & Streak Logic:** Updated `dashboard.js` to display all 8 schedule milestones (Dec 12–19) and all 9 readiness items; updated `store.js` `getMetrics()` to compute consecutive **full-pillar** streak days anchored to `currentDay` (alongside `partialDaysCount`).
3. **Page-Switch Jitter / Flicker Fix (Done):**
   - Converted `index.html` + `assets/js/router.js` + all 11 `assets/js/pages/*.js` files into a single-shell hash router (`#/dashboard` .. `#/settings`).
   - Updated `layout.js` (`setActiveNav`) to toggle active sidebar styling in place without re-rendering `#app-sidebar`.
   - Added `unmount()` cleanup for modal `Escape` listener (`my-pillars.js`) and 3-minute timer interval (`pressure-plan.js`).
4. **Full-App Design System Refinement (Done):**
   - Standardized all 11 views (`dashboard`, `my-pillars`, `daily-tracker`, `habit-tracker`, `time-blocking`, `pressure-plan`, `team-insight`, `workspace-reset`, `weekly-reflection`, `final-submission`, `settings`) using unified `.pb-*` CSS primitives (`assets/css/styles.css`) and shared `PlaybookUI` builders (`pageHeader`, `sectionHeader`, `statCard`, `badge` in `assets/js/layout.js`).
   - Added full Light/Dark theme support (`personal_playbook_theme` in `localStorage`, pre-paint `<head>` script in `index.html`, sidebar toggle, and Appearance card in `settings.js`). Note: this local-first app does not include a login screen.
5. **Color Hunt Design System, Typography & Responsive Refinement (Done):**
   - Applied the official Color Hunt palette (`#091540` Midnight Navy primary text & dark-mode surface, `#1B2CC1` Royal Blue primary actions & progress fills, `#7692FF` Periwinkle secondary accents & focus halos, `#ABD2FA` Soft Blue subtle highlights & selected backgrounds) across `assets/js/tailwind-config.js`, `assets/css/styles.css`, `assets/js/layout.js`, and all 11 views.
   - Standardized typography (`Red Hat Text` headings/labels/stats with `28px` `.pb-stat-value`, `Lato` body with `0` letter-spacing on descriptions/dates, `Source Code Pro` reserved strictly for technical file paths and `HH:MM` timestamps).
   - Refined Dashboard card alignment (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`, Royal Blue progress bars, numbered Step-Back Routine `.pb-step-num`, highlighted current milestone row) and standardized all 10 secondary pages using `.pb-card`, `.pb-subcard`, `.pb-row-card`, `.pb-highlight-panel`, `.pb-input`/`.pb-select`/`.pb-textarea`, `.pb-btn-*`, `.pb-badge-*`, and `.pb-day-tab`.

6. **Submission Center & PDF Export (DONE Dec 12, 2026; real-PDF visual check still pending):**
   - **Goal:** Let the user review all 21 rubric criteria, preview the report, and download submission-ready files (complete report PDF, per-section PDFs, workspace photos, ZIP package) without fabricating or auto-completing anything.
   - **Planned changes (additive only):**
     - New route `#/submission-center` (`assets/js/pages/submission-center.js`, nav item added in `layout.js`, stub `pages/submission-center.html`, script tags in `index.html`).
     - New non-DOM modules under `assets/js/submission/`: `rubric.js` (21 criteria evaluator), `photos.js` (before/after photo storage in its own localStorage key `personal_playbook_photos_v1`), `report.js` (report model + HTML preview renderer), `pdf.js` (jsPDF renderer, lazy-loaded from cdnjs, plus ZIP packaging via JSZip).
     - `store.js`: only one additive change — `finalSubmission.reportDetails` defaults in `createDefaultState()` (old saves pick the defaults up automatically through `mergeObjects()`; no existing field changed).
     - `styles.css`: appended `.pb-report-*` preview styles only.
   - **Rules this feature follows:** never auto-fill or auto-complete data; unlogged days print "No entries recorded"; unchanged app default text is flagged as a notice; teammate name and conversation topic are excluded from exports unless the user opts in.
   - **Starter-content rule:** unchanged app default text (pillars, habit, step-back routine, Day 4 time-block template, `15–20 min` duration placeholder) counts as incomplete until the user edits it or ticks the matching confirmation under Report details (`finalSubmission.reportDetails.confirmedStarter`).
   - **Note on the 21 criteria:** the official rubric text was not available in the repo, so the 21 criteria in `rubric.js` are derived from the user's requirement list. Replace/reword them there if the course rubric differs.

7. **Navigation Restructure (DONE — Dec 13, 2026, branch `feature/restructure-navigation`; all phases P1–P5 implemented and smoke-tested):**
   - **Goal:** cut the 12-item menu to 5 and remove duplicated readiness scores, duplicated video/photo fields and split Pressure Plan pages. No change to the `personal_playbook_v1` data shape; only pages, routes and where inputs are shown move.
   - **New menu (5):** Today (`#/today`), Pressure Plan (`#/pressure-plan`), Week Tasks (`#/week-tasks`), Submission (`#/submission-center`), Setup & Backup (`#/setup`).
   - **Old routes keep working as aliases** (so saved bookmarks, `pages/*.html` stubs and in-app links still land correctly): `dashboard`, `daily-tracker` -> Today; `habit-tracker`, `time-blocking` -> Pressure Plan tabs; `team-insight`, `workspace-reset`, `weekly-reflection` -> Week Tasks tabs; `my-pillars`, `settings` -> Setup tabs; `final-submission` -> Submission (scrolls to the video card).
   - **Phases (one commit each):** P1 single readiness score (Submission Center 21-point result replaces the 9-point lists on Dashboard/Final Submission; video planner moves into Submission). P2 inputs move to their home pages (photo upload + reset duration + reminder -> Workspace Reset; book/chapters -> Today; name -> Setup; teammate privacy toggles -> Team Insight). P3 `assets/js/composite.js` (tabbed/stacked page host that mounts the existing page modules) + merged Pressure Plan. P4 Week Tasks. P5 Today + Setup + 5-item nav.
   - **Implementation:** `assets/js/composite.js` (`PlaybookComposite.define`, tabs or stack, mounts original page modules; `PlaybookUI.setEmbed` gives them a slim header) and `assets/js/structure.js` (the four composite pages). Tab clicks update the hash with `replaceState` (the step-back tab uses `#/step-back`). `PlaybookRouter.get(id)` was added; unknown routes fall back to `#/today`. `final-submission.js` was removed (video planner now lives in Submission); `submission/photo-widget.js` is the shared before/after photo UI (manage mode in Workspace Reset, download mode in Submission). Load order: all pages, then `composite.js`, then `structure.js`, then `Router.start()`.
   - **Spacing:** embedded pages sit in `.pb-embed` (gap 24px, 32px from 768px), Today parts in `.pb-stack` with labelled, divided parts; tab panel has its own top margin (see end of `styles.css`).
   - **Rules:** existing page modules are reused, not rewritten; embedded pages use a compact header (`PlaybookUI.embed`); nothing is auto-completed; every phase is smoke-tested in headless Chromium before the next.

8. **UI Polish (DONE — Dec 13, 2026, branch `feature/ui-polish`; desktop only, no mobile work):** display-only changes, no data-shape change, palette unchanged.
   - P1 Today: "Next up" card (`#next-up` in dashboard.js), ring for seven-day completion, 7-day streak strip.
   - P2 Feedback: floating "Saved ✓" pill (`UI.notifySaved`, called from `Store.saveState`); completion checks on nav items and tabs (`assets/js/polish.js`, reads the 21-point result).
   - P3 Submission: sticky progress bar, incomplete items sorted first inside each section.
   - P4 `UI.emptyState` + typography/card rhythm in `styles.css`.
   - P5 tab fade, completion banner, dark-mode check.
   - Verified in headless Chromium: Next up card changes with the selected day, dots/ring update live when pillars are ticked (Dashboard listens to the `playbook:saved` event), Saved pill shows on edits, completion marks appear (checked with a stubbed 21/21 result), Submission bar and sorting work, no console errors. Dark mode: new CSS uses `--pb-*` tokens only (not visually checked in a real browser).
   - All new CSS is at the end of `styles.css` and uses `--pb-*` tokens only.

9. **Calm Focus Theme (DONE — Dec 13, 2026, branch `feature/calm-focus-theme`, based on `feature/ui-polish`):** visual refresh only. Keeps navy/royal/periwinkle; adds a cool-grey page background (`--pb-surface #f6f8fc`), thinner card borders and softer shadows, calmer badges (neutral badge has no fill), larger headings and stat numbers, a slimmer sidebar with a submission progress summary, and a small tick animation on checkboxes. All overrides are in the last block of `styles.css`; light and dark tokens both updated. No JS data changes.
   - **Icon tones + card visibility (Dec 13):** icons get a per-meaning color through `data-tone` (set by `polish.js` `tintIcons`, mapping in `ICON_TONES`; tone colors are `--pb-tone-*` tokens in both themes). Section/stat icons sit on a tinted tile (`.pb-icon-tile`). Dark cards are lighter than the page with brighter borders and an inner top highlight; row cards use the low surface so they show inside cards.
   - **Dark mode redo (Dec 13):** near-black neutral surfaces (`#07080b` page, `#0f1116` cards, `#161922` inputs), off-white text, one electric-blue accent (`#7b96ff`), tinted success/warning/error containers; all text pairs checked at 6.9:1 or better. Tokens live in the `html.dark` block of `styles.css`.

10. **Dark mode removed (Dec 13, 2026):** the toggle (sidebar) and the Appearance card (Settings) are gone, `UI.getTheme()` always returns `light`, and any saved dark preference is cleared at load. The `html.dark` CSS block is left dormant in `styles.css`; to bring dark mode back, restore the toggle, `getTheme/applyTheme`, and remove the clear in `index.html`.

11. **Dark Monochrome Redesign (IN PROGRESS — started Dec 14, 2026, branch `feature/dark-monochrome-redesign`).** Based on the user's Figma inspo (a dark, monochrome settings/habit app). Dark ONLY, no toggle. All current pages and routes are kept. User-chosen scope: sidebar with profile header, settings-style rows, big bold headlines/tiles, monochrome buttons, and a "Daily Tracker" block (day chips Day 1–7, pillar tiles, streak) at the top of Today. Steps, done one at a time with a user check after each:
   - S1 Colors, surfaces, buttons (tokens in `:root` become the dark palette; blue accent removed; white is the only bright color). **(in progress)**
   - S2 Sidebar (profile header from `reportDetails.studentName`, grouped menu, Setup at bottom).
   - S3 Daily Tracker block on Today.
   - S4 Settings-style rows on form pages.
   - S5 Big headlines and tiles.
   - S6 Final polish and checks.
   - **Revised by user (Dec 14):** sidebar `#212121`, main area `#191919`; cards `#212121` with `#2e2e2e` borders, rows/inputs `#292929`. Font: Gotham requested but it is paid, so the stack is `"Gotham", "Montserrat", sans-serif` (Montserrat loaded from Google Fonts; real Gotham is used only if installed on the machine or added later as @font-face under `assets/fonts/`). PDF font is unchanged. New Playbook logo (user's white "PB" monogram) lives in `assets/img/logo.png` (transparent, white) and `assets/img/favicon.png`; used in the sidebar, mobile bar and as the tab icon (`.pb-brand-logo`). User asked NOT to commit until they approve.
   - **Status colors (Dec 15, Option A):** badges are a grey pill with a colored dot; success `#5bd89a`, warning `#f5b84b`, error `#f27b7b`; the `*-container` tokens are neutral grey; banners use a 3px colored left edge via `:has()`. Habit Cut log is now a one-line-per-day table with a collapsible habit setup. Branch `feature/sidebar-and-fixes`.
   - **Custom menus (Dec 15):** `assets/js/ui-menu.js` replaces every `<select>` inside `#view-root` with a floating animated menu (panel is portaled to `<body>`, `position: fixed`) or, for `select[data-pb-segmented]`, a sliding segmented switch. The real select stays (hidden), is the source of truth and receives `change` events, so page code and saved data are untouched. Opt out with `data-native`. Option attributes `data-short` and `data-tone` feed the segmented labels/dots. Habit status changes no longer re-render the whole log (so the pill can slide). Styles are at the end of `styles.css`.
   - Original palette: page `#121212`, sidebar `#171717`, cards `#1b1b1b`, inner rows/inputs `#242424`, borders `#2f2f2f`, text `#f2f2f2`, muted `#a3a3a3`; the old `html.dark` rules were deleted, tokens now live in `:root`. Selected state is a white pill with dark text. Status colors stay as tinted green/amber/red.

---

## 4. Verification Status

Completed in CLI / Node after the latest edits:
- **HTML link/script resolution:** All 11 `.html` files checked; all local `src` and `href` targets exist.
- **JS syntax:** `node --check` passed on all 15 `.js` files (`0` errors).
- **Router, Mount & Theme smoke tests:** Verified in Node that all 11 `PlaybookUI.NAV_ITEMS` routes register, render, and `mount()` cleanly (`routesMounted: 11, allMountedCleanly: true`), theme toggles `dark`/`light`, and `getMetrics()` computes progress accurately.

- **Submission Center (Node + headless Chromium, jsPDF stubbed):** `node --check` passes on all new/changed JS; blank state scores 0/21; fully logged sample scores 21/21; teammate name/topic stay out of the report unless opted in; HTML in user text is escaped; page mounts with no console errors, photo upload, per-photo download, section/full PDF and ZIP downloads fire, other routes still mount. Real jsPDF layout (page breaks, table widths) has NOT been visually checked because the sandbox had no network.
- **Restructure (headless Chromium):** all 16 routes (new + old aliases + unknown) render with 5 nav items and correct active item; tab switching in Week Tasks/Pressure Plan works with one `h1`; Today checkbox saves only to `personal_playbook_v1`; no console errors.

**Blocked / Pending Live Browser QA:**
- Attempted live Chrome DevTools QA via `browser` subagent against `http://127.0.0.1:4173/#/dashboard`, which stopped because Chrome remote debugging (`DevToolsActivePort`) was not active on the host (`ENOENT` at `C:\Users\Francis\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). Visual rendering, responsive breakpoints, and horizontal overflow should be verified in Chrome once remote debugging or manual browser preview is open.

---

## 5. Remaining Priorities (Next Up)

1. **Priority 2 (Next) — Live Browser UI & Interaction Audit:**
   - Serve `Personal-Playbook-Web-app` locally and verify all 11 `#/...` routes in Chrome (desktop & mobile drawer widths), checking Tailwind rendering, zero console errors, form auto-save, modal keyboard handling, and Dashboard live sync.
2. **Priority 3 — Submission-Ready Exports (`settings.js`, `store.js`):**
   - Add **Markdown summary** and **CSV** export buttons alongside the existing JSON backup so logs can be saved into `../02-Daily-Logs`, `../03-Pressure-Plan`, `../04-Team-Insight`, and `../07-Submission` or pasted into `Personal_Playbook_Tracker.xlsx`.
3. **Priority 4 — Offline Resilience (Optional):**
   - Bundle compiled CSS/fonts locally if fully offline use without internet is required (Light/Dark theme is already wired up).

---

## 6. Guardrails for Future Agents

- **Update `AGENTS.md` first before every change:** Before making code edits or executing a new priority step, record the planned/in-progress change in `AGENTS.md` (and update verification status once done) so handoff context stays current if usage cuts out mid-task.
- **Always escape dynamic text** rendered via template strings using `PlaybookUI.escapeHtml(...)`.
- **Clean up global listeners/timers** inside each page module's `unmount()` hook so repeated hash switches never leak handlers.
- **Preserve `personal_playbook_v1` compatibility** in `store.js` whenever adding fields (extend `createDefaultState()` and `migrateState()`).
- **Keep hash links consistent (`#/<route>`):** Use `#/dashboard`, `#/my-pillars`, etc. across `layout.js`, `store.js`, and all view modules.

## 12. Form field fix (Tailwind forms plugin)

- Tailwind's forms plugin paints text/date/number inputs and checkboxes white. The last block of `assets/css/styles.css` overrides this with doubled class selectors (`.pb-input.pb-input`, etc.).
- Guard: always give form fields the `pb-input`, `pb-select`, `pb-textarea` or `pb-checkbox` class. Do not style raw inputs with Tailwind colour utilities.

## 13. Submission tabs and shorter text

- Submission page is split into four tabs (Checklist, Report details, Video, Export) inside `submission-center.js`. All panels are rendered at once and toggled with `hidden`, so element ids and save logic are unchanged. Criteria groups are `<details>` and remember their open state across re-renders.
- Page subtitles and helper text were shortened. Keep new helper text to one short line, and keep only warnings that affect a decision (starter text, passwords, permission).

## 14. Playbook Calendar

- `assets/js/ui-date.js` replaces every `input[type=date]` inside `#view-root` with a popover: a strip of the 9 course days (Dec 11–19) with progress dots read from the daily log, plus a month grid (any date stays selectable). Opt out with `data-native`.
- The real input stays hidden and keeps its `YYYY-MM-DD` value; it receives `input` and `change` events. Saved data is unchanged.
- Dots show only logged pillar progress for Days 1–7. Days 0 and 8 have no pillar log, so they show an empty dot.

## 15. Habit Cut table sizing

- `.pb-habit-grid` `min-width` must equal the sum of the column minimums, the gaps and the row's side padding (currently 830px). If you change a column or padding, recompute it, otherwise the last column spills out of the row on narrower windows. Below that width the table scrolls sideways instead of overlapping.

## 16. Playbook layout (inspired by a task-manager reference)

Goal: change structure and placement only. Pages, routes, data and logic stay as they are.
- Step 1 (done first): brand "Playbook" inline with the logo; sidebar rebuilt with colored icon tiles, expandable groups whose sub-items replace the in-page tab rows (tab rows are hidden by CSS, tab switching still works), a focus card (next open criterion + progress) and a profile row. Submission tabs gain routes `#/submission-checklist`, `-details`, `-video`, `-export`.
- Step 2: Today top cards (progress stats + pillar rings). Step 3: Daily log as three columns. Step 4: other pages get the same title / stat row / cards pattern. Step 5: final checks.
- There is no manual day switcher. `state.currentDay` follows the calendar (Dec 11 = Day 0 to Dec 19 = Day 8, clamped) and is set once when the shell renders (`syncCurrentDay` in `layout.js`). Other days' logs are reached with the day chips on Today.
- Sub-item highlighting follows `location.hash`; pages that switch tabs call `replaceState` and then dispatch `playbook:tab`.
- Page pattern (steps 2–4 done): every page is a title, then a row of widgets (`.pb-widgets`, `.pb-widgets-3` for three), then compact cards (`.pb-card-slim`) in columns (`.pb-log-cols`, `.pb-cols-2`). Widgets keep ids so live updates still work; each page has an `updateWidgets()`/`refresh()` that fills them.
- Embedded pages (tabs inside Pressure Plan, Week Tasks, Setup) drop their own header and use `.pb-embed-actions` for right-aligned buttons. Do not re-add eyebrows or per-page badges that duplicate a widget.
- Widgets count whatever is saved, so unedited starter text counts as filled. The Submission checklist is still the source of truth for "complete".
- Planned vs Actual fields have no placeholders on purpose; the labels carry the meaning.

## 17. Motion

- All animation lives in `assets/css/motion.css` and `assets/js/motion.js`. Page files do not animate anything themselves. Never change saved data or logic from the motion code; it only adds classes, inline `--i` delays and a text tween.
- Every animation must stop under `prefers-reduced-motion: reduce` (one block at the end of `motion.css` covers it; add new rules there too).
- Loader: markup is the first child of `<body>` in `index.html`. It is pointer-events none, hides itself by a CSS animation even if JS fails, and plays on every full page load (open or refresh), not on in-app navigation.
- Entrance: after a route or tab change `motion.js` tags new widgets and cards with `.pb-in` once. Elements re-rendered by a save are not tagged, so typing never replays an animation. Cards below the first screen use `.pb-reveal` and fade in when scrolled to.
- Widget numbers tween when their text changes (`.pb-widget-value`). They keep the same final text, so code that sets `textContent` keeps working; tests that read a widget right after an edit need to wait about 700ms.
- Confetti runs only when a sidebar group gains its "area complete" check after the first 2 seconds on the page.
- Time blocking "Copy plan" copies only start, end, activity and category. Actual, difference, learned and done are always reset so copied days never look reviewed. Replacing a day's blocks needs a second press on the button (inline confirm, no `window.confirm`).

- Habit Cut Plan (card above the 7-day log): `habitTracker.habitName` is labelled "Habit to Cut" and `habitTracker.replacement` "Replacement Action". No new data fields. On mount, if either still equals the app's starter text it is replaced once with the student's own wording; text the student already wrote is never overwritten. The log column "Did I use my replacement?" is `habitTracker.days[n].replacementUsed` (Yes/No).

## 18. Modern UI layer

- Files: `assets/css/modern.css`, `assets/js/modern.js` (both after `motion.*` in `index.html`). Page files only add their own widgets (Today hero, Habit trend chart, Time-blocking timeline, Submission segment bar); the shared glow, spotlight, command palette and celebration live in `modern.*`.
- Glow level is "balanced": three blurred colour blobs behind the app (`#pb-aurora`, opacity about 0.15), translucent cards, a cursor spotlight on cards and widgets (`--mx`/`--my` set by `modern.js`), hue halos on the active sidebar group. Keep it subtle; do not raise blob opacity above about 0.2 or text contrast suffers.
- Command palette: Ctrl/Cmd+K or the sidebar search button. Commands are a plain list in `modern.js` (`COMMANDS`); an action may click an element after the route renders. It only navigates or clicks existing buttons and never writes data.
- Day celebration: confetti plus a toast when all active pillars for the current day become checked after the first 2.5 seconds on the page.
- Charts and the timeline read saved data only (habit days, time blocks, rubric result). They never write data. Dynamic text must still go through `PlaybookUI.escapeHtml`.
- Everything stops under `prefers-reduced-motion: reduce` (blob drift, spotlight, celebration); add new rules to the reduced-motion block at the end of `modern.css`.


## 19. Workspace checklist custom items
- Physical & Security Checklist has an Add item form. Custom items use ids `ws-custom-*`, can be removed; the 6 default items cannot. They are stored in `workspaceReset.checklist` and flow into the completeness check and the PDF unchanged. Never ask for passwords there.
