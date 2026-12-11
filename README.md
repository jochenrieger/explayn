# explayn

Didactically crafted, interactive learning pages across multiple subjects — *explain it by playing with it*.

**Live:** https://jochenrieger.github.io/explayn/

## Lessons

### Mathematics (`math/`)
- **[Kreislauf](math/kreislauf/)** *(DE)* — π, radians, the unit circle, a 3D helix, laws of sines & cosines, and an angle sniper challenge across 6 interactive levels.

## Repository Structure

```text
explayn/
├── index.html                  # GitHub Pages splash screen / lesson catalog
├── catalog.js                  # Single source of truth for subjects & lessons
├── AGENTS.md                   # Didactic & technical authoring guidelines
├── templates/
│   └── lesson-starter/         # Self-contained HTML starter + brief.md template
└── <subject>/
    ├── index.html              # Redirects /<subject>/ → /?subject=<subject>
    └── <lesson>/               # Self-contained lesson (index.html, assets, og.png)
        └── raw/                # Local-only notes & scans (gitignored)
```

## Philosophy

- **Zero build step:** Plain HTML, CSS, and JavaScript served directly by GitHub Pages from `main:/`.
- **Self-contained lessons:** Each lesson is an independent folder with its own assets and design freedom.
- **Local-only progress:** Quests and progress stay in `localStorage` on the learner's device — no accounts, no tracking. Because all lessons share the same origin, the splash screen reads progress directly to show completion status.
- **English slugs, multilingual-ready:** Folder paths and documentation are in English (`math/kreislauf/`), while lessons can be authored in German (`de`), English (`en`), or both.

## Local Preview

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 (or open `index.html` directly). Add `?drafts=1` to preview lessons marked `status: "draft"` in `catalog.js`.

## Adding a New Lesson

See [AGENTS.md](AGENTS.md) for didactic standards and the step-by-step authoring checklist.
