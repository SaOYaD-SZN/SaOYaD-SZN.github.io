(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));

  const copyText = async value => {
    const text = String(value ?? "");
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Clipboard is unavailable.");
    return true;
  };

  const notify = message => {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => toast.classList.remove("visible"), 2300);
  };

  const setStatus = (node, message, kind) => {
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("is-error", kind === "error");
    node.classList.toggle("is-good", kind === "good");
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const hexToHsl = hex => {
    const raw = String(hex).replace("#", "");
    const r = parseInt(raw.slice(0, 2), 16) / 255;
    const g = parseInt(raw.slice(2, 4), 16) / 255;
    const b = parseInt(raw.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const light = (max + min) / 2;
    let hue = 0;
    let saturation = 0;
    if (delta !== 0) {
      saturation = delta / (1 - Math.abs(2 * light - 1));
      if (max === r) hue = 60 * (((g - b) / delta) % 6);
      else if (max === g) hue = 60 * ((b - r) / delta + 2);
      else hue = 60 * ((r - g) / delta + 4);
    }
    return { h: (hue + 360) % 360, s: saturation, l: light };
  };

  const hslToHex = (hue, saturation, light) => {
    const h = ((hue % 360) + 360) % 360;
    const s = clamp(saturation, 0, 1);
    const l = clamp(light, 0, 1);
    const a = s * Math.min(l, 1 - l);
    const channel = n => {
      const k = (n + h / 30) % 12;
      const value = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * value).toString(16).padStart(2, "0");
    };
    return "#" + channel(0) + channel(8) + channel(4);
  };

  const initToolDiscovery = () => {
    const cards = $$(".utility-card[data-tool-category]");
    const search = $("#tool-search");
    const filters = $$("#tool-filters [data-tool-filter]");
    const count = $("#tool-count");
    const empty = $("#tool-empty");
    if (!cards.length) return;
    let category = "all";
    const update = () => {
      const query = (search?.value || "").trim().toLocaleLowerCase();
      let visible = 0;
      cards.forEach(card => {
        const categoryMatch = category === "all" || card.dataset.toolCategory === category;
        const contentMatch = !query || (card.textContent + " " + card.dataset.toolCategory).toLocaleLowerCase().includes(query);
        card.hidden = !(categoryMatch && contentMatch);
        if (!card.hidden) visible++;
      });
      if (count) count.textContent = "SHOWING " + visible + " OF " + cards.length + " TOOLS";
      if (empty) empty.hidden = visible !== 0;
    };
    filters.forEach(button => button.addEventListener("click", () => {
      category = button.dataset.toolFilter || "all";
      filters.forEach(item => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      update();
    }));
    search?.addEventListener("input", update);
    update();
  };

  const initPaletteStudio = () => {
    const base = $("#palette-base");
    const output = $("#palette-swatches");
    const status = $("#palette-status");
    if (!base || !output) return;
    let colors = [];
    const render = () => {
      const hsl = hexToHsl(base.value);
      const offsets = [-42, -21, 0, 21, 42];
      const saturation = [0.02, -0.02, 0, 0.035, -0.035];
      const lightness = [0.13, 0.065, 0, -0.065, -0.13];
      colors = offsets.map((offset, index) => hslToHex(
        hsl.h + offset,
        clamp(hsl.s + saturation[index], 0.28, 0.92),
        clamp(hsl.l + lightness[index], 0.22, 0.86)
      ));
      output.replaceChildren();
      colors.forEach((color, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "palette-swatch";
        button.style.setProperty("--swatch", color);
        button.setAttribute("aria-label", "Copy palette colour " + (index + 1) + " " + color);
        const swatch = document.createElement("i");
        swatch.setAttribute("aria-hidden", "true");
        const code = document.createElement("code");
        code.textContent = color.toUpperCase();
        button.append(swatch, code);
        button.addEventListener("click", async () => {
          try {
            await copyText(color.toUpperCase());
            setStatus(status, color.toUpperCase() + " copied", "good");
            notify("Colour copied ✿");
          } catch {
            setStatus(status, "Clipboard unavailable", "error");
          }
        });
        output.appendChild(button);
      });
      setStatus(status, "Five coordinated colours · select one to copy", "good");
    };
    $("#palette-generate")?.addEventListener("click", render);
    $("#palette-randomize")?.addEventListener("click", () => {
      const random = new Uint32Array(1);
      if (window.crypto?.getRandomValues) window.crypto.getRandomValues(random);
      else random[0] = Math.floor(Math.random() * 4294967295);
      base.value = hslToHex(random[0] / 4294967295 * 360, 0.58, 0.62);
      render();
    });
    base.addEventListener("input", render);
    $("#palette-copy-css")?.addEventListener("click", async () => {
      if (!colors.length) render();
      const css = ":root {\n" + colors.map((color, index) => "  --palette-" + (index + 1) + ": " + color + ";").join("\n") + "\n}";
      try {
        await copyText(css);
        setStatus(status, "CSS variables copied", "good");
        notify("Palette CSS copied ✿");
      } catch {
        setStatus(status, "Clipboard unavailable", "error");
      }
    });
    render();
  };

  const initShadowStudio = () => {
    const preview = $("#shadow-preview-box");
    const output = $("#shadow-code");
    if (!preview || !output) return;
    const fields = {
      x: $("#shadow-x"),
      y: $("#shadow-y"),
      blur: $("#shadow-blur"),
      spread: $("#shadow-spread"),
      opacity: $("#shadow-opacity"),
      color: $("#shadow-color")
    };
    const update = () => {
      const x = Number(fields.x.value);
      const y = Number(fields.y.value);
      const blur = Number(fields.blur.value);
      const spread = Number(fields.spread.value);
      const opacity = Number(fields.opacity.value);
      const hex = fields.color.value.replace("#", "");
      const rgb = [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16));
      const rgba = "rgba(" + rgb.join(", ") + ", " + (opacity / 100).toFixed(2) + ")";
      const shadow = x + "px " + y + "px " + blur + "px " + spread + "px " + rgba;
      preview.style.boxShadow = shadow;
      output.textContent = "box-shadow: " + shadow + ";";
      ["x", "y", "blur", "spread", "opacity"].forEach(key => {
        const node = $("#shadow-" + key + "-value");
        if (node) node.textContent = fields[key].value + (key === "opacity" ? "%" : "px");
      });
    };
    Object.values(fields).forEach(field => field?.addEventListener("input", update));
    $("#shadow-copy")?.addEventListener("click", async () => {
      try {
        await copyText(output.textContent);
        notify("Box-shadow CSS copied ✿");
      } catch {
        notify("Clipboard unavailable in this browser.");
      }
    });
    update();
  };

  const initUuidStudio = () => {
    const output = $("#uuid-output");
    if (!output) return;
    const generate = () => {
      if (!window.crypto?.getRandomValues) {
        setStatus($("#uuid-status"), "Secure random generator unavailable in this browser.", "error");
        return;
      }
      const bytes = window.crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      const raw = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
      output.value = [
        raw.slice(0, 8), raw.slice(8, 12), raw.slice(12, 16),
        raw.slice(16, 20), raw.slice(20)
      ].join("-");
      setStatus($("#uuid-status"), "UUID v4 generated locally", "good");
    };
    $("#uuid-generate")?.addEventListener("click", generate);
    $("#uuid-copy")?.addEventListener("click", async () => {
      if (!output.value) {
        setStatus($("#uuid-status"), "Generate an ID first.", "error");
        return;
      }
      try {
        await copyText(output.value);
        setStatus($("#uuid-status"), "UUID copied", "good");
        notify("UUID copied ✿");
      } catch {
        setStatus($("#uuid-status"), "Clipboard unavailable", "error");
      }
    });
    generate();
  };

  const initTimestampStudio = () => {
    const dateInput = $("#timestamp-date");
    const unixInput = $("#timestamp-unix-input");
    const secondsOutput = $("#timestamp-seconds");
    const millisOutput = $("#timestamp-millis");
    const isoOutput = $("#timestamp-iso");
    const status = $("#timestamp-status");
    if (!dateInput || !unixInput) return;
    const renderDate = date => {
      if (Number.isNaN(date.getTime())) {
        setStatus(status, "Enter a valid date or timestamp.", "error");
        return;
      }
      const ms = date.getTime();
      unixInput.value = String(Math.floor(ms / 1000));
      if (secondsOutput) secondsOutput.textContent = String(Math.floor(ms / 1000));
      if (millisOutput) millisOutput.textContent = String(ms);
      if (isoOutput) isoOutput.textContent = date.toISOString();
      setStatus(status, "Converted in your browser · displayed in UTC", "good");
    };
    const fromDate = () => {
      if (!dateInput.value) return;
      const date = new Date(dateInput.value);
      renderDate(date);
    };
    dateInput.addEventListener("change", fromDate);
    $("#timestamp-now")?.addEventListener("click", () => {
      const now = new Date();
      const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      dateInput.value = local;
      renderDate(now);
    });
    $("#timestamp-convert")?.addEventListener("click", () => {
      const raw = Number(unixInput.value);
      if (!unixInput.value.trim() || !Number.isFinite(raw)) {
        setStatus(status, "Enter a Unix timestamp first.", "error");
        return;
      }
      const milliseconds = Math.abs(raw) < 100000000000 ? raw * 1000 : raw;
      const date = new Date(milliseconds);
      if (Number.isNaN(date.getTime())) {
        setStatus(status, "That timestamp is outside the supported date range.", "error");
        return;
      }
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      dateInput.value = local;
      renderDate(date);
    });
    $("#timestamp-copy")?.addEventListener("click", async () => {
      const value = [secondsOutput?.textContent, millisOutput?.textContent, isoOutput?.textContent].join("\n");
      if (!secondsOutput?.textContent) {
        setStatus(status, "Choose a date or enter a timestamp first.", "error");
        return;
      }
      try {
        await copyText(value);
        notify("Timestamp values copied ✿");
      } catch {
        setStatus(status, "Clipboard unavailable", "error");
      }
    });
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    dateInput.value = local;
    renderDate(now);
  };

  const initMetaPreview = () => {
    const title = $("#meta-title");
    const description = $("#meta-description");
    const previewTitle = $("#meta-preview-title");
    const previewDescription = $("#meta-preview-description");
    const titleCount = $("#meta-title-count");
    const descriptionCount = $("#meta-description-count");
    const code = $("#meta-tags-output");
    if (!title || !description || !previewTitle || !previewDescription || !code) return;
    const escapeAttribute = value => String(value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const update = () => {
      const titleValue = title.value.trim() || "Your page title";
      const descriptionValue = description.value.trim() || "A clear description helps people understand what this page is about.";
      previewTitle.textContent = titleValue;
      previewDescription.textContent = descriptionValue;
      if (titleCount) {
        titleCount.textContent = title.value.length + " / 60";
        titleCount.classList.toggle("over-limit", title.value.length > 60);
      }
      if (descriptionCount) {
        descriptionCount.textContent = description.value.length + " / 160";
        descriptionCount.classList.toggle("over-limit", description.value.length > 160);
      }
      code.textContent = "<title>" + escapeAttribute(titleValue) + "</title>\n" +
        '<meta name="description" content="' + escapeAttribute(descriptionValue) + '">\n' +
        '<meta property="og:title" content="' + escapeAttribute(titleValue) + '">\n' +
        '<meta property="og:description" content="' + escapeAttribute(descriptionValue) + '">';
    };
    title.addEventListener("input", update);
    description.addEventListener("input", update);
    $("#meta-copy")?.addEventListener("click", async () => {
      try {
        await copyText(code.textContent);
        notify("Meta tags copied ✿");
      } catch {
        notify("Clipboard unavailable in this browser.");
      }
    });
    update();
  };

  const initCardSpotlights = () => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    $$(".project-card,.feature-card,.engineering-card,.utility-card").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", (event.clientX - rect.left) + "px");
        card.style.setProperty("--spot-y", (event.clientY - rect.top) + "px");
      });
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    initToolDiscovery();
    initPaletteStudio();
    initShadowStudio();
    initUuidStudio();
    initTimestampStudio();
    initMetaPreview();
    initCardSpotlights();
  });
})();
