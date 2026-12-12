# explayn

**explayn** (*explain* + *play*) is a workspace and static publishing hub for didactically crafted, interactive learning pages across multiple subjects — built for children, youth, young adults, and teachers who want concepts to *click* through hands-on exploration rather than rote memorization.

**Live:** https://jochenrieger.github.io/explayn/

![explayn preview](og.png)

## Lessons

### Mathematics (`math/`)
- **[Kreislauf](math/kreislauf/)** *(DE)* — π, radians, the unit circle, a 3D helix, laws of sines & cosines, and an angle sniper challenge across 6 interactive levels.

## Repository Structure

Each subject has its own English-slugged folder at the root, containing self-contained topic/lesson folders. The root `index.html` acts as a neutral dark splash screen powered by `catalog.js`.

```text
explayn/
├── index.html                  # Neutral dark GitHub Pages splash screen / catalog
├── catalog.js                  # Single source of truth for subjects, lessons & accent colors
├── AGENTS.md                   # Didactic & technical authoring guide (CLAUDE.md → AGENTS.md)
├── templates/
│   └── lesson-starter/         # Self-contained HTML starter + didactic brief.md template
└── <subject>/                  # e.g. math/, physics/, cs/
    ├── index.html              # Redirects /<subject>/ → /?subject=<subject>
    └── <lesson>/               # Self-contained lesson (index.html, brief.md, assets, og.png)
        └── raw/                # Local-only notes, scans & photos (gitignored)
```

## Core Ideas

- **Neutral hub, colorful lessons:** The splash screen stays neutral obsidian black so every subject or individual topic can pick its own color palette and visual style without clashing.
- **Self-contained & zero-build:** Plain HTML, CSS, and JavaScript served directly from `main:/` on GitHub Pages — no build pipeline, no shared framework lock-in.
- **Local-only progress:** Quests and progress stay in `localStorage` on the learner's device (no accounts, no tracking). Because all lessons share one origin, the splash screen displays live progress per lesson automatically.
- **English slugs, multilingual-ready:** Folder paths and documentation are in English (`math/kreislauf/`), while lessons can be authored in German (`de`), English (`en`), or both.
- **Lean repo assets:** Small web-optimized images (`og.png`, icons, compact diagrams) are committed; large media and raw working notes (`**/raw/`) are gitignored.

## Local Preview

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 (or open `index.html` directly). Append `?drafts=1` to preview lessons marked `status: "draft"` in `catalog.js`.

## Standalone Offline Bundles (`dist/`)

To export any lesson as a single self-contained `index.html` (all local images embedded, no server or extra folders needed — ready to email or double-click):

```sh
python3 scripts/bundle.py crafts/kekshaus   # single lesson → dist/crafts/kekshaus/index.html
python3 scripts/bundle.py                   # all lessons
```

## Creating New Lessons

Read [AGENTS.md](AGENTS.md) (also symlinked as [CLAUDE.md](CLAUDE.md)) for the full didactic philosophy, technical baseline, and step-by-step checklist for adding new subjects and lessons.
