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
    },
    {
      id: "crafts",
      title: { de: "Basteln & Backen", en: "Crafts & Baking" },
      tagline: {
        de: "Schritt für Schritt zuschauen, mitbauen und kreativ verzieren.",
        en: "Watch step by step, build along, and decorate creatively."
      },
      accent: "#FF8A5B",
      icon: "star"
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
    },
    {
      id: "kekshaus",
      subject: "crafts",
      path: "crafts/kekshaus/",
      accent: "#FF8A5B",
      title: { de: "Mein Kekshaus", en: "My Cookie House" },
      subtitle: {
        de: "Aus 3 Butterkeksen, Zuckerkleber, Gummibärchen und Smarties ein süßes Häuschen bauen – interaktiver Bastel-Film und Verzier-Werkstatt.",
        en: "Build a sweet house from 3 butter cookies, icing glue, gummy bears, and Smarties — interactive tutorial movie and decorating studio."
      },
      topics: {
        de: ["3 Butterkekse", "Zuckerkleber", "Gummibärchen", "Smarties", "Selber verzieren"],
        en: ["3 Butter Cookies", "Icing Glue", "Gummy Bears", "Smarties", "Decorate"]
      },
      languages: ["de"],
      audience: { de: "1. Klasse (6–7 Jahre)", en: "Grade 1 (Ages 6–7)" },
      duration: { de: "10–15 Min.", en: "10–15 min" },
      levels: 7,
      status: "published",
      image: "crafts/kekshaus/og.png",
      progress: {
        storageKey: "explayn:crafts:kekshaus:v1",
        totalQuests: 8
      }
    }
  ]
};
