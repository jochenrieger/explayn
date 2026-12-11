// Single source of truth for explayn subjects and interactive lessons.
// Loaded as a classic script so index.html works over HTTP, GitHub Pages, and file://.

window.EXPLAYN_CATALOG = {
  subjects: [
    {
      id: "math",
      title: { de: "Mathematik", en: "Mathematics" },
      tagline: {
        de: "Sehen, drehen und begreifen statt auswendig lernen.",
        en: "See, drag, and grasp concepts instead of memorizing formulas."
      },
      accent: "#36E2FF",
      icon: "circle"
    }
    // Add future subjects here, e.g.:
    // {
    //   id: "physics",
    //   title: { de: "Physik", en: "Physics" },
    //   tagline: {
    //     de: "Kräfte, Wellen und Felder direkt im Browser testen.",
    //     en: "Experiment with forces, waves, and fields right in the browser."
    //   },
    //   accent: "#FFD23F",
    //   icon: "wave"
    // },
    // {
    //   id: "cs",
    //   title: { de: "Informatik", en: "Computer Science" },
    //   tagline: {
    //     de: "Algorithmen und Datenstrukturen Schritt für Schritt erleben.",
    //     en: "Step through algorithms and data structures interactively."
    //   },
    //   accent: "#7CF29A",
    //   icon: "grid"
    // }
  ],

  lessons: [
    {
      id: "kreislauf",
      subject: "math",
      path: "math/kreislauf/",
      accent: "#FFD23F", // Optional per-lesson accent override (falls back to subject.accent)
      title: { de: "Kreislauf", en: "Kreislauf" },
      subtitle: {
        de: "π, Bogenmaß, Einheitskreis, 3D-Spirale, Sinus- & Kosinussatz – sechs interaktive Levels zum Ausprobieren.",
        en: "π, radians, the unit circle, a 3D helix, and the laws of sines & cosines in six interactive levels."
      },
      topics: {
        de: ["π", "Bogenmaß", "Sinus & Kosinus", "3D-Spirale", "Sinus- & Kosinussatz"],
        en: ["π", "Radians", "Sine & Cosine", "3D Helix", "Laws of Sines & Cosines"]
      },
      languages: ["de"],
      audience: { de: "Klasse 9–11", en: "Grades 9–11" },
      duration: { de: "30–45 Min.", en: "30–45 min" },
      levels: 6,
      status: "published", // "published" | "draft"
      image: "math/kreislauf/og.png",
      progress: {
        storageKey: "kreislauf-v1",
        totalQuests: 16
      }
    }
  ]
};
