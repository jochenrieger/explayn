# Lesson Craft Notes & Review Rubric

> **Optional reference — not a mandatory checklist.**
> Strong interactive lessons often start from a simple spark and follow the logic of their subject. Use these notes when refining, reviewing, or reconciling a lesson after a first creative pass — never as a rigid template.

## 1. Let the Subject Dictate the Form

- Every topic deserves its own visual world, typography, palette (light or dark), and interaction medium (Canvas, SVG, DOM drag-and-drop, Web Audio, simulations, interactive maps/timelines, etc.).
- Avoid cloning another lesson's look or progression mechanic (such as XP rings, levels, or dark graph paper) unless it genuinely serves the new topic.

## 2. Tactile Understanding First

- **Direct manipulation over "click Next":** Give learners a lever they can grab directly (drag, scrub, reshape, toggle, step) and react continuously while they move it — not only after pressing "Submit".
- **Autoplay is optional, never a substitute:** Watching an animation is nice; scrubbing or breaking the model yourself makes it stick.
- **Immediate hook:** Let learners see or touch something interesting right away, without scrolling past a bloated header.

## 3. Color as Meaning

- Bind 2–4 **semantic colors** to the core actors or variables of the topic (e.g., cause vs. effect, horizontal vs. vertical, supply vs. demand, subject vs. predicate).
- Keep that color binding consistent across prose highlights, visuals, labels, and formulas so the eye connects words to diagrams automatically.

## 4. Quests That Reveal Invariants

- The best micro-tasks nudge learners to test edge cases and invariants (*"resize it — what stays constant?"*, *"push it to zero / an extreme and watch what flips"*) rather than quizzing memorized definitions.
- If a lesson includes a playful challenge or quiz, placing it *after* hands-on intuition works better than testing cold.

## 5. Mentor Voice & Visual Calm

- Write like a sharp, curious mentor — short, concrete, conversational sentences; skip formal textbook throat-clearing up front and anchor ideas in 1–2 real-world examples.
- Use `font-variant-numeric: tabular-nums` on live readouts so numbers don't jitter while dragging, and show human-meaningful forms (`π/2`, `1/3`, `×2`) over raw noisy decimals when possible.

## 6. Post-Build Reconciliation Checks

When reviewing a finished lesson before publishing:
- **Layout proximity:** On laptop, iPad, and phone, can you see the visual react *while* dragging its control without scrolling back and forth?
- **Edge cases:** What happens at 0, extremes, fast dragging, narrow viewports, or if an optional CDN library fails offline?
- **Touch & accessibility:** Comfortable touch targets, `touch-action: none` on draggable visuals, `prefers-reduced-motion` respected, visible focus rings, and non-overlapping labels.
- **Hub integration:** `← explayn` link works, `og.png` looks clean on the dark splash screen, and `catalog.js` metadata + `localStorage` progress (if used) match.
