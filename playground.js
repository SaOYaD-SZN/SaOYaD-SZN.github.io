(() => {
  "use strict";

  const root = document.documentElement;
  const storageKey = "saoyad-studio-atmosphere";
  const palettes = {
    sakura: { dark: "#0e0c18", light: "#f6f2f7", label: "Sakura dusk" },
    ocean: { dark: "#081820", light: "#eef6f4", label: "Sea glass" },
    dawn: { dark: "#19121d", light: "#faf1f2", label: "Peach dawn" }
  };

  const updateThemeColor = () => {
    const palette = palettes[root.dataset.atmosphere] || palettes.sakura;
    const isLight = root.dataset.theme === "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = isLight ? palette.light : palette.dark;
  };

  const setAtmosphere = (name, announce = false) => {
    const palette = palettes[name] ? name : "sakura";
    root.dataset.atmosphere = palette;

    document.querySelectorAll("[data-atmosphere-choice]").forEach(button => {
      const selected = button.dataset.atmosphereChoice === palette;
      button.setAttribute("aria-pressed", String(selected));
    });

    try {
      localStorage.setItem(storageKey, palette);
    } catch {
      // The selected palette still works for this page view when storage is unavailable.
    }

    updateThemeColor();

    const status = document.getElementById("atmosphere-status");
    if (announce && status) status.textContent = palettes[palette].label + " atmosphere selected.";
  };

  const init = () => {
    let saved = "";
    try {
      saved = localStorage.getItem(storageKey) || "";
    } catch {
      saved = "";
    }

    const initial = palettes[saved] ? saved : (palettes[root.dataset.atmosphere] ? root.dataset.atmosphere : "sakura");
    setAtmosphere(initial);

    document.querySelectorAll("[data-atmosphere-choice]").forEach(button => {
      button.addEventListener("click", () => {
        setAtmosphere(button.dataset.atmosphereChoice, true);
      });
    });

    // The main theme switch runs first; this keeps the browser chrome in sync afterwards.
    document.getElementById("theme-toggle")?.addEventListener("click", () => {
      window.requestAnimationFrame(updateThemeColor);
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
