(() => {
  "use strict";

  const initNightCompanion = () => {
    const button = document.querySelector(".night-companion-trigger");
    const stage = document.querySelector(".night-stage");
    if (!button || !stage) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
    let idleTimer = 0;
    let cheerTimer = 0;
    let waveTimer = 0;
    let lastToastText = "";

    const setState = state => { button.dataset.state = state; };
    const scheduleSleep = () => {
      window.clearTimeout(idleTimer);
      if (reducedMotion || document.hidden) return;
      idleTimer = window.setTimeout(() => setState("sleepy"), 28000);
    };
    const wake = () => {
      if (document.hidden || button.dataset.state === "cheer" || button.dataset.state === "wave") return;
      setState("calm");
      scheduleSleep();
    };
    const cheer = () => {
      if (reducedMotion || document.hidden) return;
      window.clearTimeout(cheerTimer);
      setState("cheer");
      cheerTimer = window.setTimeout(() => {
        setState("calm");
        scheduleSleep();
      }, 1250);
    };

    if (!reducedMotion) {
      button.style.setProperty("--companion-breath-duration", `${17 + Math.random() * 3}s`);
      button.style.setProperty("--companion-tail-duration", `${21 + Math.random() * 5}s`);
      let firstVisit = false;
      try {
        firstVisit = localStorage.getItem("saoyad-night-companion-seen") !== "true";
        localStorage.setItem("saoyad-night-companion-seen", "true");
      } catch {
        firstVisit = true;
      }

      if (firstVisit) {
        setState("wave");
        waveTimer = window.setTimeout(() => {
          if (!document.hidden && button.dataset.state === "wave") {
            setState("calm");
            scheduleSleep();
          }
        }, 1800);
      } else {
        setState("calm");
        scheduleSleep();
      }

      if (finePointer) {
        stage.addEventListener("pointermove", event => {
          if (event.pointerType === "touch") return;
          const rect = button.getBoundingClientRect();
          const x = (event.clientX - (rect.left + rect.width / 2)) / Math.max(rect.width, 1);
          const y = (event.clientY - (rect.top + rect.height / 2)) / Math.max(rect.height, 1);
          button.style.setProperty("--eye-x", `${Math.max(-2.8, Math.min(2.8, x * 4.2))}px`);
          button.style.setProperty("--eye-y", `${Math.max(-2, Math.min(2, y * 3))}px`);
          wake();
        }, { passive: true });
        stage.addEventListener("pointerleave", () => {
          button.style.setProperty("--eye-x", "0px");
          button.style.setProperty("--eye-y", "0px");
        });
      }

      ["pointerdown", "keydown", "touchstart"].forEach(type => {
        window.addEventListener(type, wake, { passive: true });
      });

      button.addEventListener("click", cheer);

      document.addEventListener("visibilitychange", () => {
        document.documentElement.classList.toggle("page-hidden", document.hidden);
        if (document.hidden) {
          window.clearTimeout(idleTimer);
          window.clearTimeout(cheerTimer);
          window.clearTimeout(waveTimer);
        } else {
          if (button.dataset.state === "wave" || button.dataset.state === "cheer") setState("calm");
          wake();
        }
      });

      const toast = document.getElementById("toast");
      if (toast && "MutationObserver" in window) {
        new MutationObserver(() => {
          const message = (toast.textContent || "").trim();
          if (!toast.classList.contains("visible")) {
            lastToastText = "";
            return;
          }
          if (message && message !== lastToastText && /copied|complete|success/i.test(message)) {
            lastToastText = message;
            cheer();
          }
        }).observe(toast, { attributes: true, childList: true, characterData: true, subtree: true });
      }

      document.querySelectorAll(".utility-status,[id$='-status']").forEach(node => {
        new MutationObserver(() => {
          if (node.classList.contains("is-good")) cheer();
        }).observe(node, { attributes: true, childList: true, characterData: true, subtree: true });
      });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initNightCompanion, { once: true });
  } else {
    initNightCompanion();
  }
})();
