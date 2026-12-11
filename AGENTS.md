# AGENTS.md — explayn Authoring & Engineering Guide

**explayn** (*explain* + *play*) is both a **creation workspace** and a **zero-build GitHub Pages hub** for didactically crafted, interactive learning pages across multiple subjects (mathematics, physics, computer science, and beyond). Lessons are built for children, youth, young adults, and teachers who want hands-on explanations that make concepts click.

## Directory Structure & Intent

```text
explayn/
├── index.html                  # Neutral dark splash screen / catalog (reads catalog.js)
├── catalog.js                  # Single source of truth for subjects, lessons, accents & progress keys
├── AGENTS.md                   # Authoring & engineering guide (CLAUDE.md symlinks here)
├── templates/
│   └── lesson-starter/         # Starting point for every new lesson (HTML + brief.md)
└── <subject>/                  # English subject slug (e.g. math/, physics/, cs/)
    ├── index.html              # Redirects /<subject>/ → /?subject=<subject> (prevents 404s)
    └── <lesson>/               # Fully self-contained interactive lesson
        ├── index.html          # Standalone lesson page
        ├── brief.md            # Didactic concept, learning goals & misconceptions
        ├── manifest.webmanifest
        ├── favicon.svg
        ├── og.png              # 1200×630 preview card (used for sharing & the hub splash screen)
        └── raw/                # Local-only notes, scans & photos (gitignored)
```

### Why It Is Structured This Way

- **Direct `<subject>/<lesson>/` URLs:** Keeps shared links short and readable (`/<subject>/<lesson>/`) while supporting many subjects and many lessons per subject.
- **Self-contained lessons, zero build step:** Each lesson owns its own HTML, CSS, JS, and small assets with no bundler or shared runtime coupling. Lessons deploy directly from `main:/` on GitHub Pages and run via `python3 -m http.server` or even double-clicking `index.html`.
- **Neutral dark hub, expressive lessons:** The root splash screen (`index.html`) stays intentionally neutral obsidian black (`#09090B`) so it never clashes with any lesson. Each subject or individual lesson picks its own color accent (`accent` in `catalog.js`) and its own visual world (e.g. `math/kreislauf/` uses indigo graph paper; another lesson may choose a completely different palette and aesthetic).
- **Classic-script `catalog.js`:** Loaded via `<script src="catalog.js">` rather than `fetch("catalog.json")` so the splash screen works reliably over GitHub Pages, `localhost`, and `file://`.
- **English structure, multilingual-ready content:** Folder slugs, docs, and code comments are English (`math/`, `physics/`). Distinctive German proper names like `kreislauf` are fine when they read naturally in English too. Lesson content is currently German (`de`) for teachers and students, with `catalog.js` and the hub UI already prepared for bilingual (`de` + `en`) expansion.

## Assets & `.gitignore` Policy

- **Commit small web-optimized assets:** `.svg`, `.png`, `.webp`, `.jpg` (aim for `< 250 KB`, e.g., icons, `og.png`, compact diagrams) live directly inside their lesson folder.
- **Keep large assets and raw sources out of git:** Put handwritten notes, scans, and reference photos in `<subject>/<lesson>/raw/` (or `**/_local/`), which are gitignored. Heavy formats (video, audio, 3D models, PDFs, camera RAW, design source files) are also ignored by `.gitignore`.
- **Relative links everywhere** (`./`, `../../`) so everything works regardless of host or subpath. Only `og:url` and `og:image` use the absolute GitHub Pages URL (`https://jochenrieger.github.io/explayn/...`).

## Didactic Standards

Before coding a new lesson, draft `<subject>/<lesson>/brief.md` (copy from `templates/lesson-starter/brief.md`):

1. **Explore before formalizing:** Let learners drag, roll, toggle, or break a visual model *before* introducing formulas or definitions.
2. **One core mental model per lesson:** Connect stages into a single narrative arc rather than disconnected widgets.
3. **Address real misconceptions:** Explicitly design at least one interaction that exposes and resolves a typical student mistake.
4. **Compact takeaways:** Keep prose scannable and pair each stage with a crisp takeaway box (*Merke*) and 2–3 low-stakes interactive quests.
5. **Zero-friction feedback:** React continuously during pointer drag/input; celebrate discovery without punitive scoring.

## Technical Baseline for Every Lesson

- **Navigation back to hub:** Include a compact `← explayn` link to `../../` in the lesson header.
- **Devices & accessibility:**
  - Works smoothly on laptop, iPad, and phone.
  - Interactive canvases use Pointer Events (`pointerdown`/`pointermove`/`pointerup` + `setPointerCapture`), `touch-action: none`, and `ResizeObserver` with `Math.min(devicePixelRatio || 1, 2)`.
  - Respect `@media (prefers-reduced-motion: reduce)` in CSS and JS animations.
  - Pause off-screen `requestAnimationFrame` loops with `IntersectionObserver`.
  - Provide visible `:focus-visible` rings and meaningful `aria-label`s on canvases and controls.
- **Progress persistence (splash screen integration):**
  - Store progress in `localStorage` under `explayn:<subject>:<lesson>:v1` (legacy exception: `kreislauf-v1`) using `{ "done": { "<quest-id>": 1 } }`.
  - Because the hub and lessons share one origin on GitHub Pages, the splash screen reads these keys directly to show completion progress.
  - Keep a reset control in the footer. No accounts, cookies, or external analytics.
- **Preview & PWA metadata:** Include `favicon.svg`, `manifest.webmanifest`, and a 1200×630 `og.png` preview card (also displayed on the **explayn** splash screen).

## Checklist: Adding a New Lesson (or Subject)

1. Copy `templates/lesson-starter/` to `<subject>/<lesson>/`.
2. If `<subject>/` is new:
   - Add `<subject>/index.html` redirecting to `../?subject=<subject>` (copy `math/index.html`).
   - Add the subject entry (with its default `accent` color) to `catalog.js`.
3. Fill out `<subject>/<lesson>/brief.md`, then build `<subject>/<lesson>/index.html` and `og.png`.
4. Register the lesson in `catalog.js` (optional per-lesson `accent` override; use `status: "draft"` while iterating — preview via `?drafts=1` — then switch to `"published"`).
5. Test locally with `python3 -m http.server 8000` on desktop and narrow mobile viewports, verifying links both ways (`/` ↔ `/<subject>/<lesson>/`) and `localStorage` progress display on `/`.
