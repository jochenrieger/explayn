# AGENTS.md — explayn Authoring & Engineering Guide

**explayn** is a zero-build static repository of didactically crafted, interactive learning pages across multiple subjects.

## Repository Conventions

- **URLs and folder slugs are English** (`math/kreislauf/`, `physics/optics/`). Exception: distinctive German lesson proper names like `kreislauf` are fine when they read naturally in English too.
- **Documentation and code comments are English.** Lesson content is currently German (`de`) unless explicitly requested in English or bilingual (`de` + `en`).
- **Self-contained lessons:** Every lesson lives in `<subject>/<lesson>/` with its own `index.html`, `manifest.webmanifest`, `favicon.svg`, `og.png`, and any local assets. Do not introduce a build step or shared CSS/JS bundler unless explicitly requested.
- **Assets & `.gitignore` policy:** Small, web-optimized images (`.svg`, `.png`, `.webp`, `.jpg` — aim for `< 250 KB`, e.g., icons, `og.png`, compact diagrams) are committed directly inside their lesson folder. Heavy media (video, audio, 3D models, PDFs, camera RAW, design source files) and all working materials under `**/raw/` or `**/_local/` are gitignored and kept out of the repository.
- **Relative links everywhere** (`./`, `../../`) so lessons work on GitHub Pages, `localhost`, and `file://`. Only `og:url` and `og:image` use the absolute GitHub Pages URL (`https://jochenrieger.github.io/explayn/...`).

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
  - Keep a reset control in the footer. No accounts, cookies, or external analytics.
- **Preview & PWA metadata:** Include `favicon.svg`, `manifest.webmanifest`, and a 1200×630 `og.png` preview card (also displayed on the **explayn** splash screen).

## Checklist: Adding a New Lesson (or Subject)

1. Copy `templates/lesson-starter/` to `<subject>/<lesson>/`.
2. If `<subject>/` is new:
   - Add `<subject>/index.html` redirecting to `../?subject=<subject>` (copy `math/index.html`).
   - Add the subject entry to `catalog.js`.
3. Fill out `<subject>/<lesson>/brief.md`, then build `<subject>/<lesson>/index.html` and `og.png`.
4. Register the lesson in `catalog.js` (`status: "draft"` while iterating — preview with `?drafts=1` — then `"published"`).
5. Test locally with `python3 -m http.server 8000` on desktop and narrow mobile viewports, verifying links both ways (`/` ↔ `/<subject>/<lesson>/`) and `localStorage` progress display on `/`.
