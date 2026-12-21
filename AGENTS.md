# AGENTS.md — explayn Repository Guide

**explayn** (*explain* + *play*) is both a **creation workspace** and a **zero-build GitHub Pages hub** for didactically crafted, interactive learning pages across multiple subjects (mathematics, physics, computer science, and beyond), aimed at children, youth, young adults, and teachers.

## Directory Structure & Intent

```text
explayn/
├── index.html                  # Neutral dark splash screen / catalog (reads catalog.js)
├── catalog.js                  # Single source of truth for subjects, lessons, accents & progress keys
├── AGENTS.md                   # Repository guide (CLAUDE.md symlinks here)
├── docs/
│   └── lesson-craft.md         # Optional craft notes & review rubric (not mandatory rules)
├── templates/
│   └── lesson-starter/         # Optional minimal structural starter (HTML + brief.md)
└── <subject>/                  # English subject slug (e.g. math/, physics/, cs/)
    ├── index.html              # Redirects /<subject>/ → /?subject=<subject> (prevents 404s)
    └── <lesson>/               # Fully self-contained interactive lesson
        ├── index.html          # Standalone lesson page
        ├── brief.md            # Optional didactic concept / notes
        ├── manifest.webmanifest
        ├── favicon.svg
        ├── og.png              # 1200×630 preview card (sharing + hub splash screen)
        └── raw/                # Local-only notes, scans & photos (gitignored)
```

### Key Architectural Decisions

- **Direct `<subject>/<lesson>/` URLs:** Short, readable links supporting many subjects and many lessons per subject.
- **Zero-build & self-contained:** Plain HTML, CSS, and JS deployed directly from `main:/` on GitHub Pages. Each lesson owns its own code and assets with no bundler or shared runtime coupling.
- **Neutral hub, creative freedom per lesson:** The root splash screen (`index.html`) stays neutral obsidian black (`#09090B`) so it never clashes with any lesson. Each lesson is completely free to invent its own visual world, color palette (light or dark), layout, and interaction style — do **not** copy `math/kreislauf/`'s aesthetic or structure unless it genuinely fits the topic.
- **Classic-script `catalog.js`:** Loaded via `<script src="catalog.js">` so the hub works over GitHub Pages, `localhost`, and `file://`.
- **English structure, multilingual-ready content:** Folder slugs, docs, and code comments are English (`math/`, `physics/`). Distinctive German proper names like `kreislauf` are fine when they read naturally in English too. Lessons are authored in German (`de`) and carry an English (`en`) version in the same file; the hub and every lesson open in English unless a language was chosen.

## Assets & `.gitignore` Policy

- **Commit small web-optimized assets:** `.svg`, `.png`, `.webp`, `.jpg` (aim for `< 250 KB`: icons, `og.png`, compact diagrams) inside their lesson folder.
- **Keep large assets and raw sources out of git:** Put handwritten notes, scans, and reference photos in `<subject>/<lesson>/raw/` (or `**/_local/`). Heavy media (video, audio, 3D models, PDFs, camera RAW, design sources) are also gitignored.
- **Relative links everywhere** (`./`, `../../`). Only `og:url` and `og:image` use the absolute GitHub Pages URL (`https://jochenrieger.github.io/explayn/...`).

## Minimal Technical Contract (Hub Integration)

Keep lessons working smoothly across laptop, iPad, and phone, with only these integration hooks needed to fit cleanly into **explayn**:

- **Back to hub:** Include a compact link back to `../../` (`← explayn`).
- **Language (`de` + `en` in one file):** Resolve the language in the first `<head>` script: `?lang=` wins and is stored, then `localStorage["explayn-ui-lang"]` (shared with the hub), then `en`. It sets `<html lang>`, `window.LANG` and `window.L = (de, en) => …`. German stays in the markup; English lives in an `EN` dictionary applied to `data-i18n` / `data-i18n-attr` elements right after the body markup and before the lesson code. Strings in JS are written as `L('deutsch', 'English')`. Offer an EN / DE switch next to the back link that reloads with `?lang=`, and list both codes under `languages` in `catalog.js` (copy the pattern from an existing lesson).
- **Progress (optional):** If a lesson tracks completable tasks/quests, store them in `localStorage` under `explayn:<subject>:<lesson>:v1` (legacy exception: `kreislauf-v1`) as `{ "done": { "<id>": 1 } }` so the root splash screen displays progress automatically. Provide a reset option; no accounts or tracking.
- **Preview metadata:** Include a 1200×630 `og.png` (shown on the splash screen), `favicon.svg`, and `manifest.webmanifest`. If the card carries German text, add an English `og-en.png` and register both in `catalog.js` as `image: { de, en }`.
- **Respect basics:** Pointer/touch friendliness (`touch-action: none` on interactive canvases), `prefers-reduced-motion`, and keyboard focus visibility.

*(For optional didactic craft notes and a post-build review rubric, see `docs/lesson-craft.md`.)*

## Adding a New Lesson (or Subject)

1. Create `<subject>/<lesson>/` (optionally starting from `templates/lesson-starter/`).
2. If `<subject>/` is new, add `<subject>/index.html` redirecting to `../?subject=<subject>` (copy `math/index.html`) and add the subject entry with a default `accent` color to `catalog.js`.
3. Build `<subject>/<lesson>/index.html` and a 1200×630 `og.png`.
4. Register the lesson in `catalog.js` (optional per-lesson `accent` override; use `status: "draft"` while iterating — preview via `?drafts=1` — then `"published"`).
5. Preview locally with `python3 -m http.server 8000` and verify `/` ↔ `/<subject>/<lesson>/` navigation.
