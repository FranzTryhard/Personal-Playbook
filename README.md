# Personal Playbook

A personal productivity and reflection tracker for the 9-day Personal Playbook assignment (Dec 11 – Dec 19, 2026). It runs entirely in your browser. There is no server, no account and no build step.

## What it does

The app has five pages in the sidebar:

| Page | What is in it |
|---|---|
| **Today** | Your progress at a glance (next step, progress ring, streak), then the daily log: pillar check-ins, top 3 tasks, notes and reading. |
| **Pressure Plan** | Habit cut log, time blocking, and your step-back routine. |
| **Week Tasks** | Team Insight, Workspace Reset and Weekly Reflection. |
| **Submission** | Checks 21 criteria, lets you fill in what is missing, previews the report, and downloads PDFs, photos and a ZIP. Tabs: Checklist, Report details, Video, Export. |
| **Setup & Backup** | Your four pillars, plus export, import and reset for your data. |

Other details:
- A custom date picker (the Playbook Calendar) shows the nine course days with progress dots from your daily log.
- Dropdowns and status switches are custom controls, not the browser defaults.
- Dark monochrome design, Gotham with Montserrat as the fallback.

## How honesty is built in

The Submission page never fills anything in for you.
- Unfinished activities are never marked complete automatically.
- Starter text that came with the app counts as incomplete until you edit it or confirm it is yours.
- Downloads made before all 21 criteria are complete are marked as drafts.
- The Team Insight export leaves out the teammate's name, role and topic unless you opt in.
- Never type passwords or other secrets into the app. It does not store them by design.

## Run it

No install is needed.

1. Clone or download the repo.
2. Open `index.html` in a browser (double-click works), or serve the folder:

   ```bash
   python3 -m http.server 8000
   # then open http://localhost:8000
   ```

The page loads Tailwind, Google Fonts and Material Symbols from the internet. The first PDF or ZIP download also loads jsPDF, jsPDF-AutoTable and JSZip from cdnjs, so you need a connection for that.

## Your data

- Everything is saved in your browser's `localStorage`: `personal_playbook_v1` for your records and `personal_playbook_photos_v1` for workspace photos.
- Nothing is sent anywhere.
- Pulling new code from GitHub does not change your saved data. It stays in your browser unless you clear site data or use Reset.
- Use **Setup & Backup** to export a JSON backup, restore from one, or reset. Different browsers, or `file://` versus `localhost`, keep separate data, so export and import to move it.

## Project layout

```text
index.html              App shell (sidebar and #view-root)
pages/                  Redirect stubs for old links (#/<route>)
assets/
  css/styles.css        Design tokens (--pb-*) and .pb-* component styles
  img/                  Logo and favicon
  js/
    store.js            State, saving, metrics, day schedule
    router.js           Hash router (#/<route>)
    layout.js           Sidebar, page header, shared UI helpers (PlaybookUI)
    composite.js        Hosts several pages as tabs or stacks
    structure.js        Defines the five sidebar pages
    polish.js           Completion marks, icon tints, sidebar progress
    ui-menu.js          Custom dropdowns and segmented switches
    ui-date.js          Playbook Calendar date picker
    tailwind-config.js  Tailwind theme
    pages/              One file per page (daily tracker, habit tracker, ...)
    submission/         Rubric, report builder, PDF export, photo handling
AGENTS.md               Architecture notes and rules for contributors
```

It is plain HTML and classic scripts (no modules, no bundler), so it works from `file://`.

## Notes for contributors

Read `AGENTS.md` first. The main rules:
- Escape all dynamic text with `PlaybookUI.escapeHtml`.
- Remove event listeners in `unmount()`.
- Keep the `personal_playbook_v1` data format compatible.
- Keep links in the `#/<route>` form.
- Update `AGENTS.md` before making changes.

## Known limits

- The 21 submission criteria are derived from the assignment list, not an official rubric.
- The video file-name pattern is only a suggestion. Follow the format your course asks for.
- Built for desktop use. Phone and tablet layouts are not a goal.
