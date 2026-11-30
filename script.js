(() => {
  "use strict";

  const CONFIG = {
    user: "SaOYaD-SZN",
    api: "https://api.github.com",
    themeKey: "saoyad-studio-theme",
    cacheKey: "saoyad-studio-public-profile-v1"
  };
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const projectUrls = {
    academy: "https://discord.gg/2aRd2B52qZ",
    hyprland: "https://github.com/SaOYaD-SZN/Hyprland-Dots",
    neovim: "https://github.com/SaOYaD-SZN/Neovim-Dots",
    wallpapers: "https://github.com/SaOYaD-SZN/Aesthetic-Wallpapers",
    hoshiko: "https://github.com/SaOYaD-SZN/Hoshiko-bot"
  };

  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const showToast = message => {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("visible"), 2300);
  };

  const copyText = async value => {
    const text = String(value ?? "");
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch {
        // Fall through to the legacy copy method when browser permission is denied.
      }
    }
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    field.style.pointerEvents = "none";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Clipboard unavailable");
  };

  const setTheme = theme => {
    const value = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = value;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = value === "dark" ? "#100b19" : "#f8f5fb";
    const button = $("#theme-toggle");
    if (button) {
      const label = value === "dark" ? "Switch to light theme" : "Switch to dark theme";
      button.setAttribute("aria-label", label);
      button.title = label;
    }
    try { localStorage.setItem(CONFIG.themeKey, value); } catch {}
  };

  const initTheme = () => {
    let saved = null;
    try { saved = localStorage.getItem(CONFIG.themeKey); } catch {}
    const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    setTheme(saved || (prefersLight ? "light" : "dark"));
    $("#theme-toggle")?.addEventListener("click", () => {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });
  };

  const initNavigation = () => {
    const toggle = $("#menu-toggle");
    const panel = $("#nav-panel");
    const close = () => {
      panel?.classList.remove("open");
      toggle?.setAttribute("aria-expanded", "false");
      toggle?.setAttribute("aria-label", "Open menu");
    };
    toggle?.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      panel?.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    $$(".nav-links a").forEach(link => link.addEventListener("click", close));
    document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
    document.addEventListener("click", event => {
      if (panel?.classList.contains("open") && !panel.contains(event.target) && !toggle?.contains(event.target)) close();
    });
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        $(".nav-links a").forEach(link => {
          const active = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }), { rootMargin: "-25% 0px -65% 0px" });
      $$("main section[id]").forEach(section => observer.observe(section));
    }
  };

  const initScroll = () => {
    const header = $("#top");
    const progress = $("#scroll-progress");
    const back = $("#back-top");
    let queued = false;
    const update = () => {
      const y = window.scrollY;
      header?.classList.toggle("scrolled", y > 12);
      back?.classList.toggle("visible", y > 420);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + "%";
      queued = false;
    };
    window.addEventListener("scroll", () => {
      if (!queued) {
        window.requestAnimationFrame(update);
        queued = true;
      }
    }, { passive: true });
    update();
    back?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }));
  };

  const initReveal = () => {
    const targets = $(".section-heading,.academy-panel,.academy-stats,.feature-card,.project-card,.workbench-layout,.after-hours-panel,.learning-card,.about-card,.terminal-window,.activity-card,.connect-panel,.scene-switcher,.utility-card,.anime-night-art");
    if (!("IntersectionObserver" in window) || reducedMotion()) return;
    targets.forEach(node => node.classList.add("reveal"));
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }), { threshold: 0.08 });
    targets.forEach(node => observer.observe(node));
  };

  const initProjectFilters = () => {
    const cards = $$(".project-card");
    const buttons = $$("#project-filters .filter");
    const input = $("#project-search");
    const empty = $("#no-results");
    const status = $("#project-status");
    let selected = "all";
    const filter = () => {
      const query = (input?.value || "").trim().toLowerCase();
      let shown = 0;
      cards.forEach(card => {
        const categories = (card.dataset.categories || "").split(/\s+/);
        const matchesCategory = selected === "all" || categories.includes(selected);
        const haystack = (card.dataset.search + " " + card.dataset.name + " " + card.textContent).toLowerCase();
        const visible = matchesCategory && haystack.includes(query);
        card.hidden = !visible;
        if (visible) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
      if (status) status.textContent = "Showing " + shown + " of " + cards.length + " projects.";
    };
    buttons.forEach(button => button.addEventListener("click", () => {
      selected = button.dataset.filter || "all";
      buttons.forEach(item => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      filter();
    }));
    input?.addEventListener("input", filter);
    document.addEventListener("keydown", event => {
      if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        event.preventDefault();
        input?.focus();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input?.focus();
      }
    });
    filter();
  };

  const initCopyButtons = () => {
    $$(".copy-command").forEach(button => button.addEventListener("click", async () => {
      const command = "git clone " + button.dataset.clone;
      try {
        await copyText(command);
        showToast("Clone command copied ✿");
      } catch {
        showToast("Clipboard is unavailable in this browser.");
      }
    }));
  };

  const initTerminal = () => {
    const output = $("#terminal-output");
    const form = $("#terminal-form");
    const input = $("#terminal-input");
    const history = [];
    let historyIndex = 0;
    const addLine = (value, className) => {
      if (!output) return;
      const p = document.createElement("p");
      if (className) p.className = className;
      p.textContent = value;
      output.appendChild(p);
      output.scrollTop = output.scrollHeight;
    };
    const commands = {
      help: () => {
        addLine("A tiny map of this corner of the internet ✿", "terminal-good");
        addLine("about       A little introduction");
        addLine("focus       What I am learning right now");
        addLine("projects    A list of featured builds");
        addLine("stack       Languages and tools");
        addLine("open <name> academy | hyprland | neovim | wallpapers | hoshiko");
        addLine("github      Open the GitHub profile");
        addLine("contact     Jump to the social links");
        addLine("theme       Switch between dark and light");
        addLine("clear       Clear this window");
      },
      about: () => {
        addLine("SaOYaD — a computer-engineering learner who learns by building.");
        addLine("Main build: STEAMer ACADEMY INFINITY.");
      },
      focus: () => {
        addLine("Python + Discord systems, JavaScript fundamentals, and Linux / OS concepts.");
      },
      projects: () => {
        addLine("Flagship: STEAMer ACADEMY INFINITY");
        addLine("Also: Hyprland-Dots · Neovim-Dots · Aesthetic-Wallpapers · Hoshiko-bot");
        addLine("Hoshiko is a separate bot project; STEAMer ACADEMY is the main one.", "terminal-muted");
      },
      stack: () => {
        addLine("Python · discord.py · SQLite · JSON · Pillow");
        addLine("JavaScript · Node.js · discord.js · HTML · CSS");
        addLine("Arch Linux · Hyprland · Neovim · ZSH · Git + GitHub", "terminal-good");
      },
      github: () => {
        addLine("Opening github.com/SaOYaD-SZN …", "terminal-good");
        window.open("https://github.com/SaOYaD-SZN", "_blank", "noopener,noreferrer");
      },
      contact: () => {
        addLine("GitHub · Discord · YouTube · X · Reddit");
        document.querySelector("#connect")?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
      },
      theme: () => {
        setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
        addLine("Theme switched ✧", "terminal-good");
      },
      clear: () => { if (output) output.replaceChildren(); }
    };
    const aliases = {
      "steamer-academy": "academy",
      "hyprland-dots": "hyprland",
      "neovim-dots": "neovim",
      "aesthetic-wallpapers": "wallpapers",
      "hoshiko-bot": "hoshiko"
    };
    const openProject = key => {
      const normal = aliases[key] || key;
      if (!projectUrls[normal]) {
        addLine("I don't know that project yet. Try: academy, hyprland, neovim, wallpapers, hoshiko.", "terminal-error");
        return;
      }
      addLine("Opening " + normal + " …", "terminal-good");
      window.open(projectUrls[normal], "_blank", "noopener,noreferrer");
    };
    const run = raw => {
      const value = raw.trim();
      if (!value) return;
      addLine("$ " + value, "terminal-accent");
      const parts = value.toLowerCase().split(/\s+/);
      const name = parts[0];
      if (name === "open") {
        if (!parts[1]) { addLine("Try: open academy", "terminal-muted"); return; }
        openProject(parts.slice(1).join("-"));
        return;
      }
      if (commands[name]) { commands[name](); return; }
      addLine("Command not found: " + name + ". Type help to see the little map.", "terminal-error");
    };
    form?.addEventListener("submit", event => {
      event.preventDefault();
      const value = input?.value || "";
      if (value.trim()) {
        history.push(value.trim());
        historyIndex = history.length;
      }
      run(value);
      if (input) input.value = "";
    });
    input?.addEventListener("keydown", event => {
      if (event.key === "ArrowUp" && history.length) {
        event.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        input.value = history[historyIndex] || "";
      } else if (event.key === "ArrowDown" && history.length) {
        event.preventDefault();
        historyIndex = Math.min(history.length, historyIndex + 1);
        input.value = history[historyIndex] || "";
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "l") {
        event.preventDefault();
        output?.replaceChildren();
      }
    });
    $$(".command-chips button").forEach(button => button.addEventListener("click", () => {
      run(button.dataset.command || "");
      input?.focus();
    }));
    $("#terminal-clear")?.addEventListener("click", () => { if (output) output.replaceChildren(); });
  };

  const formatRelative = dateString => {
    const time = new Date(dateString).getTime();
    if (!Number.isFinite(time)) return "";
    const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
    if (seconds < 60) return "just now";
    if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
    if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
    if (seconds < 604800) return Math.floor(seconds / 86400) + "d ago";
    return Math.floor(seconds / 604800) + "w ago";
  };

  const renderEvents = events => {
    const list = $("#activity-list");
    if (!list) return;
    const types = {
      PushEvent: ["P", "Pushed code"],
      CreateEvent: ["+", "Created"],
      WatchEvent: ["★", "Starred"],
      ForkEvent: ["F", "Forked"],
      IssuesEvent: ["!", "Issue activity"],
      PullRequestEvent: ["↗", "Pull request"],
      ReleaseEvent: ["R", "Published a release"]
    };
    const relevant = events.filter(event => types[event.type]).slice(0, 5);
    if (!relevant.length) {
      list.replaceChildren();
      const p = document.createElement("p");
      p.className = "activity-placeholder";
      p.textContent = "No recent public events are available. Visit GitHub to explore the full activity history.";
      list.appendChild(p);
      return;
    }
    list.replaceChildren();
    relevant.forEach(event => {
      const config = types[event.type];
      const row = document.createElement("div");
      row.className = "activity-item";
      const icon = document.createElement("span");
      icon.className = "activity-icon";
      icon.textContent = config[0];
      const copy = document.createElement("div");
      copy.className = "activity-copy";
      const title = document.createElement("strong");
      title.textContent = config[1] + " · " + (event.repo?.name || "GitHub");
      const description = document.createElement("span");
      const payload = event.payload || {};
      if (event.type === "PushEvent") {
        const commit = payload.commits?.[0];
        description.textContent = commit?.message ? commit.message.split("\n")[0].slice(0, 100) : "Updated a repository";
      } else if (event.type === "CreateEvent") {
        description.textContent = "Created " + (payload.ref_type || "a resource") + (payload.ref ? " · " + payload.ref : "");
      } else if (event.type === "IssuesEvent" || event.type === "PullRequestEvent") {
        description.textContent = (payload.action || "Updated") + (event.type === "IssuesEvent" ? " an issue" : " a pull request");
      } else if (event.type === "ReleaseEvent") {
        description.textContent = "Released " + (payload.release?.name || payload.action || "a version");
      } else {
        description.textContent = "Public activity on " + (event.repo?.name || "GitHub");
      }
      const date = document.createElement("time");
      date.className = "activity-date";
      date.dateTime = event.created_at || "";
      date.textContent = formatRelative(event.created_at);
      copy.append(title, description);
      row.append(icon, copy, date);
      list.appendChild(row);
    });
  };

  const fetchJSON = async url => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/vnd.github+json" },
        signal: controller.signal
      });
      if (!response.ok) throw new Error("GitHub API returned " + response.status);
      return await response.json();
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const renderGithub = (user, repos, events, source = "LIVE PUBLIC DATA") => {
    const set = (id, value) => {
      const node = $("#" + id);
      if (node) node.textContent = value;
    };
    const number = value => new Intl.NumberFormat("en").format(value || 0);
    set("stat-repos", number(user.public_repos));
    set("stat-followers", number(user.followers));
    set("stat-following", number(user.following));
    set("stat-stars", number(repos.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0)));
    repos.forEach(repo => {
      const language = $('[data-repo-language="' + repo.name + '"]');
      const stars = $('[data-repo-stars="' + repo.name + '"]');
      if (language && repo.language) language.textContent = repo.language;
      if (stars) stars.textContent = "★ " + (repo.stargazers_count || 0) + " · " + (repo.forks_count || 0) + " forks";
    });
    renderEvents(events);
    const status = $("#api-status");
    if (status) {
      status.classList.toggle("offline", source.startsWith("SAVED SNAPSHOT"));
      const indicator = status.querySelector("i") || document.createElement("i");
      indicator.setAttribute("aria-hidden", "true");
      status.replaceChildren(indicator, document.createTextNode(" " + source));
    }
  };

  const initGithub = async () => {
    const status = $("#api-status");
    const note = $("#data-note");
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(CONFIG.cacheKey) || "null"); } catch {}
    const hasSnapshot = Boolean(
      cached?.user &&
      Array.isArray(cached.repos) &&
      Array.isArray(cached.events)
    );

    if (hasSnapshot) {
      renderGithub(cached.user, cached.repos, cached.events, "SAVED SNAPSHOT · UPDATING");
      if (note) note.textContent = "Showing your saved public profile while checking for fresh GitHub data.";
    }

    try {
      const [user, repos] = await Promise.all([
        fetchJSON(CONFIG.api + "/users/" + CONFIG.user),
        fetchJSON(CONFIG.api + "/users/" + CONFIG.user + "/repos?per_page=100&sort=updated")
      ]);
      if (!Array.isArray(repos)) throw new Error("Unexpected repository response");

      let events = [];
      let eventSource = "LIVE";
      try {
        const recent = await fetchJSON(CONFIG.api + "/users/" + CONFIG.user + "/events/public?per_page=30");
        if (Array.isArray(recent)) events = recent;
      } catch (error) {
        eventSource = hasSnapshot ? "SAVED" : "UNAVAILABLE";
        events = hasSnapshot ? cached.events : [];
        console.info("Public events are temporarily unavailable.", error);
      }

      const githubLabel = eventSource === "LIVE"
        ? "LIVE PUBLIC DATA"
        : eventSource === "SAVED"
          ? "LIVE PROFILE · SAVED ACTIVITY"
          : "LIVE PROFILE · ACTIVITY UNAVAILABLE";
      renderGithub(user, repos, events, githubLabel);
      if (note) {
        note.textContent = eventSource === "LIVE"
          ? "Live public profile and activity from GitHub. Private activity is not shown."
          : eventSource === "SAVED"
            ? "Profile details are live. Recent activity is from the last saved public snapshot."
            : "Profile details are live. GitHub's activity feed is temporarily unavailable.";
      }
      try {
        localStorage.setItem(CONFIG.cacheKey, JSON.stringify({
          user,
          repos,
          events,
          savedAt: Date.now()
        }));
      } catch {}
    } catch (error) {
      console.warn("GitHub profile data is unavailable:", error);
      if (hasSnapshot) {
        renderGithub(cached.user, cached.repos, cached.events, "SAVED SNAPSHOT");
        if (note) note.textContent = "GitHub could not be reached. Showing the last saved public profile and activity.";
      } else {
        if (status) {
          status.classList.add("offline");
          const indicator = status.querySelector("i") || document.createElement("i");
          indicator.setAttribute("aria-hidden", "true");
          status.replaceChildren(indicator, document.createTextNode(" TEMPORARILY UNAVAILABLE"));
        }
        if (note) note.textContent = "GitHub's public API is unavailable right now. The project links still work normally.";
        const list = $("#activity-list");
        if (list) {
          list.replaceChildren();
          const p = document.createElement("p");
          p.className = "activity-placeholder";
          p.textContent = "The live feed could not load. Visit GitHub to explore the full activity history.";
          list.appendChild(p);
        }
      }
    }
  };


  const initToolbox = () => {
    const jsonInput=$("#json-input"), jsonOutput=$("#json-output"), jsonStatus=$("#json-status");
    let lastJsonOutput="";
    const setJsonStatus=(message,kind)=>{
      if(!jsonStatus)return;
      jsonStatus.textContent=message;
      jsonStatus.classList.toggle("is-error",kind==="error");
      jsonStatus.classList.toggle("is-good",kind==="good");
    };
    const runJson=compact=>{
      if(!jsonInput||!jsonOutput)return;
      const raw=jsonInput.value.trim();
      if(!raw){jsonOutput.textContent="Add some JSON to get started.";lastJsonOutput="";setJsonStatus("Nothing to format","error");return;}
      try{
        lastJsonOutput=JSON.stringify(JSON.parse(raw),null,compact?0:2);
        jsonOutput.textContent=lastJsonOutput;
        setJsonStatus(compact?"Valid JSON · minified":"Valid JSON · formatted","good");
      }catch(error){
        lastJsonOutput="";
        jsonOutput.textContent=error instanceof Error?error.message:"Invalid JSON.";
        setJsonStatus("Invalid JSON","error");
      }
    };
    $("#json-format")?.addEventListener("click",()=>runJson(false));
    $("#json-minify")?.addEventListener("click",()=>runJson(true));
    $("#json-clear")?.addEventListener("click",()=>{
      if(jsonInput)jsonInput.value="";
      if(jsonOutput)jsonOutput.textContent="Your result will appear here.";
      lastJsonOutput="";setJsonStatus("Waiting for JSON");jsonInput?.focus();
    });
    $("#json-copy")?.addEventListener("click",async()=>{
      if(!lastJsonOutput){setJsonStatus("Format valid JSON first","error");return;}
      try{await copyText(lastJsonOutput);showToast("JSON copied ✿");}
      catch{setJsonStatus("Clipboard unavailable in this browser","error");}
    });

    const textInput=$("#text-input"), words=$("#text-words"), chars=$("#text-chars"), lines=$("#text-lines"), textStatus=$("#text-status");
    const updateMetrics=()=>{
      const value=textInput?.value||"";
      if(words)words.textContent=String(value.trim()?value.trim().split(/\s+/u).length:0);
      if(chars)chars.textContent=String(value.length);
      if(lines)lines.textContent=String(value?value.split(/\r\n|\r|\n/).length:0);
    };
    textInput?.addEventListener("input",updateMetrics);
    $("[data-text-action]").forEach(button=>button.addEventListener("click",async()=>{
      if(!textInput)return;
      const action=button.dataset.textAction, value=textInput.value;
      if(!value&&action!=="copy"){if(textStatus)textStatus.textContent="Add some text first.";return;}
      if(action==="uppercase")textInput.value=value.toLocaleUpperCase();
      if(action==="lowercase")textInput.value=value.toLocaleLowerCase();
      if(action==="title")textInput.value=value.toLocaleLowerCase().replace(/(^|[\s([{])(\p{L})/gu,(m,b,l)=>b+l.toLocaleUpperCase());
      if(action==="clean")textInput.value=value.replace(/\r\n?/g,"\n").split("\n").map(line=>line.replace(/[^\S\n]+/g," ").trim()).filter((line,index,array)=>line!==""||(index>0&&array[index-1]!=="")).join("\n").trim();
      updateMetrics();
      if(action==="copy"){
        try{await copyText(value);showToast("Text copied ✿");}
        catch{if(textStatus)textStatus.textContent="Clipboard unavailable in this browser.";}
      }else if(textStatus)textStatus.textContent="Text updated locally.";
    }));

    let selectedMinutes=25, remainingMs=25*60*1000, timerId=null, deadline=0, running=false;
    const display=$("#timer-display"), label=$("#timer-label"), subtitle=$("#timer-subtitle"), start=$("#timer-start"), status=$("#timer-status"), presets=$(".timer-preset");
    const renderTimer=()=>{
      const totalSeconds=Math.ceil(remainingMs/1000);
      if(display)display.textContent=String(Math.floor(totalSeconds/60)).padStart(2,"0")+":"+String(totalSeconds%60).padStart(2,"0");
      if(start)start.textContent=running?"Pause":"Start";
      if(display)display.setAttribute("aria-label",Math.floor(totalSeconds/60)+" minutes "+(totalSeconds%60)+" seconds remaining");
    };
    const finishTimer=()=>{
      if(timerId!==null)window.clearInterval(timerId);
      timerId=null;running=false;remainingMs=0;renderTimer();
      if(status)status.textContent="Session complete. Take a moment to reset.";
      if(subtitle)subtitle.textContent="You showed up. That matters.";
      showToast("Focus session complete ✿");
    };
    const updateTimer=()=>{
      if(!running)return;
      remainingMs=Math.max(0,deadline-Date.now());
      if(remainingMs===0){finishTimer();return;}
      renderTimer();
    };
    const pauseTimer=()=>{
      if(!running)return;
      remainingMs=Math.max(0,deadline-Date.now());
      if(remainingMs===0){finishTimer();return;}
      if(timerId!==null)window.clearInterval(timerId);
      timerId=null;running=false;renderTimer();
    };
    const selectPreset=button=>{
      pauseTimer();selectedMinutes=Number(button.dataset.timerMinutes)||25;remainingMs=selectedMinutes*60*1000;
      if(label)label.textContent=button.dataset.timerLabel||"FOCUS SESSION";
      if(subtitle)subtitle.textContent=selectedMinutes===5?"A short reset counts too.":"One task. One window. You’ve got this.";
      presets.forEach(item=>{
        const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-pressed",String(active));
      });
      if(status)status.textContent="Ready when you are.";
      renderTimer();
    };
    presets.forEach(button=>button.addEventListener("click",()=>selectPreset(button)));
    start?.addEventListener("click",()=>{
      if(running){pauseTimer();if(status)status.textContent="Paused. Pick it up when you’re ready.";return;}
      if(remainingMs<=0)remainingMs=selectedMinutes*60*1000;
      deadline=Date.now()+remainingMs;running=true;
      if(status)status.textContent="Session in progress. Stay with one thing.";
      updateTimer();
      if(running)timerId=window.setInterval(updateTimer,250);
    });
    $("#timer-reset")?.addEventListener("click",()=>{
      pauseTimer();remainingMs=selectedMinutes*60*1000;
      if(status)status.textContent="Timer reset.";
      if(subtitle)subtitle.textContent=selectedMinutes===5?"A short reset counts too.":"One task. One window. You’ve got this.";
      renderTimer();
    });
    document.addEventListener("visibilitychange",updateTimer);
    renderTimer();

    const fg=$("#contrast-fg"), bg=$("#contrast-bg"), preview=$("#contrast-preview");
    const linear=value=>{const c=parseInt(value,16)/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);};
    const lum=hex=>{const v=hex.replace("#","");return .2126*linear(v.slice(0,2))+.7152*linear(v.slice(2,4))+.0722*linear(v.slice(4,6));};
    const nodes={aa:$("#contrast-aa"),large:$("#contrast-large"),aaa:$("#contrast-aaa")};
    const updateContrast=()=>{
      if(!fg||!bg)return;
      const f=fg.value.toUpperCase(), b=bg.value.toUpperCase();
      $("#contrast-fg-value").textContent=f;$("#contrast-bg-value").textContent=b;
      if(preview){preview.style.color=f;preview.style.backgroundColor=b;}
      const vals=[lum(f),lum(b)].sort((a,z)=>z-a), ratio=(vals[0]+.05)/(vals[1]+.05);
      $("#contrast-ratio").textContent=ratio.toFixed(2)+" : 1";
      const pass={aa:ratio>=4.5,large:ratio>=3,aaa:ratio>=7};
      $("#contrast-grade").textContent=pass.aaa?"AAA enhanced pass":pass.aa?"AA normal pass":pass.large?"Large text only":"Needs more contrast";
      const labels={aa:"AA normal · ",large:"AA large · ",aaa:"AAA · "};
      Object.keys(nodes).forEach(key=>{
        const node=nodes[key];if(!node)return;
        node.textContent=labels[key]+(pass[key]?"PASS":"FAIL");
        node.classList.toggle("pass",pass[key]);node.classList.toggle("fail",!pass[key]);
      });
    };
    fg?.addEventListener("input",updateContrast);bg?.addEventListener("input",updateContrast);updateContrast();
  };


  const initSceneSwitcher = () => {
    const wrapper = $("#scene-switcher");
    if (!wrapper) return;
    const caption = $("#scene-caption");
    const scenes = {
      film: {
        kind: "film",
        caption: "Official anime footage · Giyu Tomioka",
        label: "DEMON SLAYER / INFINITY CASTLE I",
        title: "Giyu Tomioka · Official scene"
      },
      terminal: {
        kind: "image",
        caption: "My real setup · Arch Linux and Hyprland",
        label: "ARCH LINUX / WAYLAND",
        title: "A workspace made to tinker"
      }
    };
    const heroImage = $("#hero-scene-image");
    const filmScene = $("#hero-film-scene");
    const filmFrame = $("#hero-film-frame");
    const heroLabel = $("#hero-scene-label");
    const heroCopy = $("#hero-scene-copy");
    const buttons = Array.from(wrapper.querySelectorAll("[data-scene]"));
    buttons.forEach(button => {
      button.addEventListener("click", () => {
        const scene = button.dataset.scene;
        const content = scenes[scene];
        if (!content) return;
        document.documentElement.dataset.scene = scene;
        buttons.forEach(option => {
          const active = option === button;
          option.classList.toggle("is-active", active);
          option.setAttribute("aria-pressed", String(active));
        });
        if (caption) caption.textContent = content.caption;
        if (heroLabel) heroLabel.textContent = content.label;
        if (heroCopy) heroCopy.firstChild.textContent = content.title + " ";
        if (content.kind === "film") {
          if (heroImage) heroImage.hidden = true;
          if (filmScene) filmScene.hidden = false;
          if (filmFrame && filmFrame.getAttribute("src") === "about:blank") {
            filmFrame.src = filmFrame.dataset.src;
          }
        } else {
          if (filmFrame) filmFrame.src = "about:blank";
          if (filmScene) filmScene.hidden = true;
          if (heroImage) {
            heroImage.hidden = false;
            const imageSource = heroImage.dataset.imageTerminal;
            if (imageSource) {
              delete heroImage.dataset.usingFallback;
              heroImage.src = imageSource;
            }
            if (button.dataset.alt) heroImage.alt = button.dataset.alt;
          }
        }
      });
    });
  };

  const initImageFallbacks = () => {
    $$("img").forEach(image => {
      const markUnavailable = () => {
        const frame = image.closest(".desktop-image, .project-visual, .workbench-shot, .behance-motion-card");
        if (frame) frame.classList.add("has-image-fallback");
        image.dataset.failed = "true";
      };
      image.addEventListener("error", () => {
        if (image.id === "hero-scene-image" && image.dataset.fallback && !image.dataset.usingFallback) {
          image.dataset.usingFallback = "true";
          image.src = image.dataset.fallback;
          image.alt = "Local illustrated fallback for the animated portfolio visual";
          return;
        }
        markUnavailable();
      });
      if (image.complete && image.naturalWidth === 0) {
        if (image.id === "hero-scene-image" && image.dataset.fallback && !image.dataset.usingFallback) {
          image.dataset.usingFallback = "true";
          image.src = image.dataset.fallback;
        } else {
          markUnavailable();
        }
      }
    });
  };

  const initSharePortfolio = () => {
    const button = $("#share-portfolio");
    if (!button) return;
    button.addEventListener("click", async () => {
      const shareData = {
        title: document.title,
        text: "Explore SaOYaD’s portfolio.",
        url: window.location.href
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch (error) {
          if (error && error.name === "AbortError") return;
        }
      }
      try {
        await copyText(shareData.url);
        showToast("Portfolio link copied ✿");
      } catch {
        showToast("Could not share automatically. Copy the address bar link instead.");
      }
    });
  };


  const initCommandPalette = () => {
    const backdrop = $("#command-backdrop");
    const input = $("#command-search");
    const list = $("#command-list");
    const trigger = $("#command-trigger");
    if (!backdrop || !input || !list) return;

    const commands = [
      { title:"Featured project", detail:"STEAMer ACADEMY INFINITY", icon:"✿", action:()=>$("#academy")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"Browse projects", detail:"Search the project shelf", icon:"⌘", action:()=>$("#work")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"Linux workbench", detail:"Arch Linux · Hyprland · Neovim", icon:"$_", action:()=>$("#workbench")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"After dark", detail:"Anime night skies and creative storytelling", icon:"☾", action:()=>$("#after-hours")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"Developer playground", detail:"Browser-based tools & experiments", icon:"⌁", action:()=>$("#lab")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"JSON formatter", detail:"Format, minify and validate JSON locally", icon:"{}", action:()=>{const node=$("#json-input");node?.closest(".utility-card")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"});window.setTimeout(()=>node?.focus(),250);} },
      { title:"Text workbench", detail:"Clean text and inspect word / character counts", icon:"Aa", action:()=>{const node=$("#text-input");node?.closest(".utility-card")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"});window.setTimeout(()=>node?.focus(),250);} },
      { title:"Focus timer", detail:"Start a calm Pomodoro-style work session", icon:"25", action:()=>$("#timer-display")?.closest(".utility-card")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"Colour contrast lab", detail:"Check accessible text and background contrast", icon:"◒", action:()=>$("#contrast-preview")?.closest(".utility-card")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"Text encoder", detail:"Base64 and URL encode or decode locally", icon:"↔", action:()=>focusTool("#codec-input") },
      { title:"Markdown preview", detail:"Preview headings, lists and code without raw HTML", icon:"¶", action:()=>focusTool("#markdown-input") },
      { title:"CSS gradient studio", detail:"Build and copy a custom CSS gradient", icon:"◈", action:()=>focusTool("#gradient-copy") },
      { title:"Developer snippets", detail:"Copy Python, Git and Node starter commands", icon:"⌘", action:()=>focusTool("#snippet-select") },
      { title:"Pause decorative motion", detail:"Reduce animated movement across the site", icon:"Ⅱ", action:()=>$("#motion-toggle")?.click() },
      { title:"Interactive terminal", detail:"Try help, stack, projects or open <name>", icon:"$_", action:()=>{const node=$("#terminal-input");$("#lab")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"});window.setTimeout(()=>node?.focus(),350);} },
      { title:"About me", detail:"Background, learning & interests", icon:"♡", action:()=>$("#about")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"Contact & socials", detail:"Find me around the web", icon:"↗", action:()=>$("#connect")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth"}) },
      { title:"Switch appearance", detail:"Toggle midnight and light themes", icon:"◐", action:()=>$("#theme-toggle")?.click() },
      { title:"Open GitHub profile", detail:"Repositories, code and public activity", icon:"GH", action:()=>window.open("https://github.com/SaOYaD-SZN","_blank","noopener,noreferrer") },
      { title:"Open STEAMer ACADEMY", detail:"Visit the learning community", icon:"∞", action:()=>window.open("https://discord.gg/2aRd2B52qZ","_blank","noopener,noreferrer") }
    ];
    let visible = commands.slice();
    let selected = 0;
    let previousFocus = null;

    const close = () => {
      backdrop.hidden = true;
      document.body.classList.remove("command-open");
      if (previousFocus?.isConnected) previousFocus.focus();
    };
    const choose = index => {
      const command = visible[index];
      if (!command) return;
      close();
      command.action();
    };
    const render = () => {
      const query = input.value.trim().toLocaleLowerCase();
      visible = commands.filter(command => (command.title+" "+command.detail).toLocaleLowerCase().includes(query));
      selected = Math.min(selected,Math.max(0,visible.length-1));
      list.replaceChildren();
      if (!visible.length) {
        const empty=document.createElement("p");empty.className="command-empty";empty.textContent="No matching commands. Try “Linux” or “projects”.";list.appendChild(empty);return;
      }
      visible.forEach((command,index)=>{
        const button=document.createElement("button");
        button.type="button";button.className="command-option";button.setAttribute("role","option");
        button.setAttribute("aria-selected",String(index===selected));
        const icon=document.createElement("span");icon.className="command-option-icon";icon.textContent=command.icon;
        const copy=document.createElement("span");copy.className="command-option-copy";
        const title=document.createElement("strong");title.textContent=command.title;
        const detail=document.createElement("small");detail.textContent=command.detail;
        copy.append(title,detail);button.append(icon,copy);
        button.addEventListener("mouseenter",()=>{selected=index;list.querySelectorAll(".command-option").forEach((item,i)=>item.setAttribute("aria-selected",String(i===selected)));});
        button.addEventListener("click",()=>choose(index));list.appendChild(button);
      });
    };
    const open = () => {
      previousFocus=document.activeElement;
      backdrop.hidden=false;document.body.classList.add("command-open");
      input.value="";selected=0;render();window.requestAnimationFrame(()=>input.focus());
    };
    trigger?.addEventListener("click",open);
    backdrop.addEventListener("click",event=>{if(event.target===backdrop)close();});
    input.addEventListener("input",()=>{selected=0;render();});
    input.addEventListener("keydown",event=>{
      if(event.key==="ArrowDown"||event.key==="ArrowUp"){
        event.preventDefault();
        if(visible.length){selected=(selected+(event.key==="ArrowDown"?1:-1)+visible.length)%visible.length;render();list.querySelector('[aria-selected="true"]')?.scrollIntoView({block:"nearest"});}
      }else if(event.key==="Enter"){event.preventDefault();choose(selected);}
      else if(event.key==="Escape"){event.preventDefault();close();}
    });
    document.addEventListener("keydown",event=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();backdrop.hidden?open():close();}
      else if(event.key==="Escape"&&!backdrop.hidden)close();
    });
    render();
  };


  const focusTool = selector => {
    const node = $(selector);
    node?.closest(".utility-card")?.scrollIntoView({behavior:reducedMotion()?"auto":"smooth",block:"center"});
    window.setTimeout(()=>node?.focus(),280);
  };

  const initExtraTools = () => {
    const mode=$("#codec-mode"), input=$("#codec-input"), output=$("#codec-output"), status=$("#codec-status");
    let lastResult="";
    const setStatus=(node,message,kind)=>{
      if(!node)return;
      node.textContent=message;
      node.classList.toggle("is-error",kind==="error");
      node.classList.toggle("is-good",kind==="good");
    };
    const utf8ToBase64=value=>{
      const bytes=new TextEncoder().encode(value);
      let binary="";
      for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
      return btoa(binary);
    };
    const base64ToUtf8=value=>{
      const binary=atob(value.replace(/\s+/g,""));
      const bytes=Uint8Array.from(binary,char=>char.charCodeAt(0));
      return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
    };
    $("#codec-run")?.addEventListener("click",()=>{
      const raw=input?.value??"";
      if(!raw.trim()){lastResult="";if(output)output.textContent="Add some text to convert.";setStatus(status,"Nothing to convert","error");return;}
      try{
        const action=mode?.value||"base64-encode";
        if(action==="base64-encode")lastResult=utf8ToBase64(raw);
        else if(action==="base64-decode")lastResult=base64ToUtf8(raw);
        else if(action==="url-encode")lastResult=encodeURIComponent(raw);
        else if(action==="url-decode")lastResult=decodeURIComponent(raw);
        else throw new Error("Choose a supported conversion.");
        if(output)output.textContent=lastResult;
        setStatus(status,"Conversion complete","good");
      }catch(error){
        lastResult="";
        if(output)output.textContent=error instanceof Error?error.message:"Could not convert this input.";
        setStatus(status,"Check the input and try again","error");
      }
    });
    $("#codec-clear")?.addEventListener("click",()=>{
      if(input)input.value="";
      if(output)output.textContent="Your encoded result will appear here.";
      lastResult="";setStatus(status,"Ready");input?.focus();
    });
    $("#codec-copy")?.addEventListener("click",async()=>{
      if(!lastResult){setStatus(status,"Convert something first","error");return;}
      try{await copyText(lastResult);showToast("Result copied ✿");}
      catch{setStatus(status,"Clipboard unavailable","error");}
    });

    const markdownInput=$("#markdown-input"), markdownPreview=$("#markdown-preview");
    const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
    const tick=String.fromCharCode(96);
    const inlineMarkdown=value=>escapeHtml(value)
      .replace(new RegExp(tick+"([^"+tick+"]+)"+tick,"g"),"<code>$1</code>")
      .replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")
      .replace(/\*(.+?)\*/g,"<em>$1</em>");
    const renderMarkdown=source=>{
      const lines=source.replace(/\r\n?/g,"\n").split("\n");
      const parts=[];let paragraph=[];let list=[];let code=[];let inCode=false;
      const flushParagraph=()=>{if(paragraph.length){parts.push("<p>"+paragraph.map(inlineMarkdown).join("<br>")+"</p>");paragraph=[];}};
      const flushList=()=>{if(list.length){parts.push("<ul>"+list.map(item=>"<li>"+inlineMarkdown(item)+"</li>").join("")+"</ul>");list=[];}};
      for(const line of lines){
        if(line.trim().startsWith(tick.repeat(3))){
          flushParagraph();flushList();
          if(inCode){parts.push("<pre><code>"+escapeHtml(code.join("\n"))+"</code></pre>");code=[];inCode=false;}
          else inCode=true;
          continue;
        }
        if(inCode){code.push(line);continue;}
        const heading=line.match(/^(#{1,3})\s+(.+)$/);
        const item=line.match(/^\s*[-*]\s+(.+)$/);
        const quote=line.match(/^>\s?(.*)$/);
        if(!line.trim()){flushParagraph();flushList();continue;}
        if(heading){flushParagraph();flushList();const level=heading[1].length+2;parts.push("<h"+level+">"+inlineMarkdown(heading[2])+"</h"+level+">");}
        else if(item){flushParagraph();list.push(item[1]);}
        else if(quote){flushParagraph();flushList();parts.push("<blockquote>"+inlineMarkdown(quote[1])+"</blockquote>");}
        else{flushList();paragraph.push(line);}
      }
      if(inCode)parts.push("<pre><code>"+escapeHtml(code.join("\n"))+"</code></pre>");
      flushParagraph();flushList();
      return parts.join("")||"<p class='markdown-empty'>Your preview will appear here.</p>";
    };
    const updateMarkdown=()=>{if(markdownInput&&markdownPreview)markdownPreview.innerHTML=renderMarkdown(markdownInput.value);};
    markdownInput?.addEventListener("input",updateMarkdown);updateMarkdown();

    const colorA=$("#gradient-a"),colorB=$("#gradient-b"),angle=$("#gradient-angle"),preview=$("#gradient-preview"),gradientCode=$("#gradient-code");
    const updateGradient=()=>{
      if(!colorA||!colorB||!angle||!preview||!gradientCode)return;
      const cssValue="linear-gradient("+angle.value+"deg, "+colorA.value.toUpperCase()+", "+colorB.value.toUpperCase()+")";
      preview.style.background=cssValue;
      gradientCode.textContent="background: "+cssValue+";";
      $("#gradient-a-value").textContent=colorA.value.toUpperCase();
      $("#gradient-b-value").textContent=colorB.value.toUpperCase();
      $("#gradient-angle-value").textContent=angle.value+"°";
    };
    [colorA,colorB,angle].forEach(node=>node?.addEventListener("input",updateGradient));
    updateGradient();
    $("#gradient-copy")?.addEventListener("click",async()=>{
      try{await copyText(gradientCode?.textContent||"");showToast("Gradient CSS copied ✿");}
      catch{showToast("Clipboard unavailable in this browser.");}
    });

    const snippets={
      venv:{language:"BASH",code:"python -m venv .venv\\nsource .venv/bin/activate"},
      pip:{language:"BASH",code:"python -m pip install --upgrade pip\\npython -m pip install -r requirements.txt"},
      git:{language:"BASH",code:"git status --short\\ngit log --oneline -5\\ngit branch --show-current"},
      node:{language:"BASH",code:"npm init -y\\nnpm install\\nnpm run dev"},
      ignore:{language:"GITIGNORE",code:"__pycache__/\\n*.py[cod]\\n.venv/\\nnode_modules/\\n.env\\n.DS_Store"}
    };
    const select=$("#snippet-select"),snippetOutput=$("#snippet-output"),snippetLanguage=$("#snippet-language");
    const renderSnippet=()=>{
      const item=snippets[select?.value]||snippets.venv;
      if(snippetOutput)snippetOutput.textContent=item.code;
      if(snippetLanguage)snippetLanguage.textContent=item.language;
    };
    select?.addEventListener("change",renderSnippet);renderSnippet();
    $("#snippet-copy")?.addEventListener("click",async()=>{
      try{await copyText(snippetOutput?.textContent||"");showToast("Snippet copied ✿");}
      catch{showToast("Clipboard unavailable in this browser.");}
    });
  };

  const initMotionToggle = () => {
    const button=$("#motion-toggle");
    if(!button)return;
    const video=$("#site-background-video");
    const prefersReducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let paused=false;
    try{paused=localStorage.getItem("saoyad-studio-motion-paused")==="true";}catch{}
    const apply=value=>{
      paused=value;
      document.documentElement.classList.toggle("motion-paused",paused);
      button.setAttribute("aria-pressed",String(paused));
      button.setAttribute("aria-label",paused?"Resume decorative motion":"Pause decorative motion");
      button.title=paused?"Resume decorative motion":"Pause decorative motion";
      button.textContent=paused?"▶":"Ⅱ";
      if(video){
        if(paused||prefersReducedMotion){
          video.pause();
        }else{
          const playback=video.play();
          if(playback&&typeof playback.catch==="function")playback.catch(()=>{});
        }
      }
      try{localStorage.setItem("saoyad-studio-motion-paused",String(paused));}catch{}
    };
    button.addEventListener("click",()=>apply(!paused));
    apply(paused);
  };

  const initLocalClock = () => {
    const clock=$("#local-clock");
    if(!clock)return;
    const update=()=>{
      const now=new Date();
      clock.textContent=new Intl.DateTimeFormat(undefined,{hour:"2-digit",minute:"2-digit"}).format(now);
      clock.dateTime=now.toISOString();
      clock.title=now.toLocaleDateString(undefined,{weekday:"long",year:"numeric",month:"long",day:"numeric"});
    };
    update();window.setInterval(update,15000);
  };

  const initAmbientMotion = () => {
    const art=$(".anime-night-visual");
    if(!art||reducedMotion()||!window.matchMedia("(hover: hover) and (pointer: fine)").matches)return;
    art.addEventListener("pointermove",event=>{
      const rect=art.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      art.style.setProperty("--art-shift-x",(x*10).toFixed(2)+"px");
      art.style.setProperty("--art-shift-y",(y*8).toFixed(2)+"px");
    });
    art.addEventListener("pointerleave",()=>{art.style.setProperty("--art-shift-x","0px");art.style.setProperty("--art-shift-y","0px");});
  };

  const initServiceWorker = () => {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker unavailable:", error));
      });
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
    const edition = $("#edition-year");
    if (edition) edition.textContent = String(new Date().getFullYear());
    initTheme();
    initSceneSwitcher();
    initToolbox();
    initExtraTools();
    initMotionToggle();
    initLocalClock();
    initAmbientMotion();
    initImageFallbacks();
    initNavigation();
    initScroll();
    initReveal();
    initProjectFilters();
    initCopyButtons();
    initSharePortfolio();
    initCommandPalette();
    initTerminal();
    initServiceWorker();
    initGithub();
  });
})();