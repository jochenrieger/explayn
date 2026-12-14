#!/usr/bin/env python3
"""Fit the weights of the detector's final decision (PluckDetector.judgeNote in music/golden-hour/index.html).

  node scripts/mic-bench/bench.js --dump focus.jsonl             decisions with the chart's notes as focus
  node scripts/mic-bench/bench.js --dump free.jsonl --nofocus    decisions without any expectation
  python3 scripts/mic-bench/train.py focus.jsonl free.jsonl

Each line of the dumps is one onset candidate with its 14 features and y = 1 if a note of that pitch
really started there. Two small logistic regressions are fitted on the "dev" split, one for notes the
chart expects and one for unexpected notes, each on the 14 features and 8 products of them. The script
prints the weights as the JS lines to paste into the detector, and how they do on the held-out "test"
split (other players, other noise clips, other random seeds). No model download, 2 x 23 numbers.
"""
import json, sys
import numpy as np

def load(path):
    rows = [json.loads(l) for l in open(path)]
    P = [r for r in rows if "x" in r]; META = [r for r in rows if "x" not in r]
    X0 = np.array([r["x"] for r in P], float)
    # the same extra terms as in PluckDetector.judgeNote
    X = np.column_stack([X0, X0[:, 0] * X0[:, 8], X0[:, 3] * X0[:, 8], X0[:, 0] ** 2, X0[:, 2] ** 2, X0[:, 5] * X0[:, 2], X0[:, 0] * X0[:, 9], X0[:, 12] * X0[:, 0], np.minimum(X0[:, 4], 30) * X0[:, 5] / 100])
    sec, tru = {}, {}
    for r in META: k = (r["s"], r["g"]); sec[k] = sec.get(k, 0) + r["seconds"]; tru[k] = tru.get(k, 0) + r["truth"]
    return dict(X=X, y=np.array([r["y"] for r in P], float), split=np.array([r["s"] for r in P]), group=np.array([r["g"] for r in P]), exp=X0[:, 8] == 1, sec=sec, tru=tru)

NAMES = ["new vs ringing", "tonal share", "sustain", "attack", "pitch offset", "pitch drift", "over room", "vs loudest", "expected", "broadband rise", "share of onset", "pure tone", "since same note", "vs same note before", "new x expected", "attack x expected", "new squared", "sustain squared", "drift x sustain", "new x rise", "since x new", "offset x drift"]

def fit(D, use, fps, label):
    """Fit on the rows `use` of the dev split; thresholds at `fps` false accepts per minute on the dev noise clips."""
    X, y, split, group = D["X"], D["y"], D["split"], D["group"]
    dev = (split == "dev") & use
    # Every group counts the same within its class, noise counts double, so thousands of virtual-player
    # notes do not drown the real plucks or the speech clips.
    w = np.ones(len(y))
    for g in np.unique(group):
        for c in (0, 1):
            m = (group == g) & (y == c) & dev
            if m.sum(): w[m] = 1000.0 / m.sum() * (2.0 if g.startswith("neg-") else 1.0)
    mu, sd = X[dev].mean(0), X[dev].std(0); keep = sd > 1e-9; sd = np.where(keep, sd, 1.0)
    Z = (X - mu) / sd * keep; wt = np.zeros(X.shape[1]); b = 0.0
    for it in range(8000):
        p = 1 / (1 + np.exp(-(Z[dev] @ wt + b))); g = (p - y[dev]) * w[dev]
        wt -= 0.5 * (Z[dev].T @ g / w[dev].sum() + 1e-3 * wt); b -= 0.5 * g.sum() / w[dev].sum()
    W = wt / sd * keep; B = b - (wt * mu / sd * keep).sum(); score = X @ W + B
    neg = np.char.startswith(group, "neg-"); negdur = sum(v for (s_, g), v in D["sec"].items() if s_ == "dev" and g.startswith("neg-"))
    ns = np.sort(score[dev & neg])[::-1]; thrs = [float(ns[min(len(ns) - 1, int(f * negdur / 60))]) for f in fps]
    print(f"\n== {label}: {int(dev.sum())} dev decisions")
    for thr, f in zip(thrs, fps):
        for s_ in ("dev", "test"):
            out = []
            for g in sorted(set(group[(split == s_) & use])):
                m = (group == g) & (split == s_) & use; acc = m & (score > thr)
                if g.startswith("neg-"): out.append(f"{g[4:]} {acc.sum() / D['sec'][(s_, g)] * 60:.1f}/min")
                else: out.append(f"{g} {int((acc & (y == 1)).sum())}/{D['tru'][(s_, g)]} (+{int((acc & (y == 0)).sum())} wrong)")
            print(f"  threshold {thr:6.2f} (~{f:g} false/min on dev noise) {s_:4s}: " + " | ".join(out))
    return W, B, thrs

F = load(sys.argv[1]); U = load(sys.argv[2])
W, B, (tc, tt) = fit(F, F["exp"], (2.0, 20.0), "expected notes (the chart's notes around that moment)")
WU, BU, (tu,) = fit(U, ~U["exp"], (1.5,), "unexpected notes (heard without any expectation)")
js = lambda v: "[" + ", ".join(f"{x:.3f}" for x in v) + "]"
print(f"\nthis.wts = {js(W)}; this.bias = {B:.3f}; this.thrCareful = {tc:.2f}; this.thrTimed = {tt:.2f};")
print(f"this.wtsU = {js(WU)}; this.biasU = {BU:.3f}; this.thrU = {tu:.2f};")
