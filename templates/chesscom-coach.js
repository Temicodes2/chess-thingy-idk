(() => {
  const themes = [
    ["arcade", "Arcade"],
    ["bold-flat", "Bold Flat"],
    ["dark-luxury", "Dark Luxury"],
    ["dark-luxury-clean", "Dark Luxury Clean"],
    ["editorial", "Editorial"],
    ["electric-neon", "Electric Neon"],
    ["glass-nature", "Glass Nature"],
    ["glassmorphism", "Glassmorphism"],
    ["minimal-scandinavian", "Minimal Scandinavian"],
    ["pastel-playful", "Pastel Playful"],
    ["premium-chess-club", "Premium Chess Club"],
    ["retro-terminal", "Retro Terminal"],
    ["warm-modern", "Warm Modern"],
  ];
  const storageKey = "chess-studio-theme";

  function installThemePicker() {
    const meta = document.querySelector(".topbar-meta");
    if (!meta || document.querySelector("#theme-picker")) return;

    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/theme-switcher.css";
    document.head.append(stylesheet);

    const picker = document.createElement("div");
    picker.id = "theme-picker";
    picker.className = "theme-picker";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "theme-toggle";
    toggle.setAttribute("aria-haspopup", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "theme-menu");
    const menu = document.createElement("div");
    menu.id = "theme-menu";
    menu.className = "theme-menu";
    menu.hidden = true;
    menu.setAttribute("aria-label", "Choose a visual style");

    function setTheme(theme, save = true) {
      const validTheme = themes.some(([value]) => value === theme) ? theme : "arcade";
      document.body.dataset.theme = validTheme;
      const label = themes.find(([value]) => value === validTheme)?.[1] || "Arcade";
      toggle.textContent = `Style: ${label} ▾`;
      menu.querySelectorAll("button").forEach((button) => {
        const selected = button.dataset.theme === validTheme;
        button.setAttribute("aria-pressed", String(selected));
      });
      if (save) {
        try { localStorage.setItem(storageKey, validTheme); } catch { /* Storage may be disabled. */ }
      }
    }

    for (const [value, label] of themes) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "theme-option";
      option.dataset.theme = value;
      option.textContent = label;
      option.addEventListener("click", () => {
        setTheme(value);
        menu.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      });
      menu.append(option);
    }

    toggle.addEventListener("click", () => {
      const opening = menu.hidden;
      menu.hidden = !opening;
      toggle.setAttribute("aria-expanded", String(opening));
    });
    document.addEventListener("click", (event) => {
      if (!picker.contains(event.target)) {
        menu.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) {
        menu.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });

    picker.append(toggle, menu);
    meta.prepend(picker);
    let savedTheme = "arcade";
    try { savedTheme = localStorage.getItem(storageKey) || savedTheme; } catch { /* Storage may be disabled. */ }
    setTheme(savedTheme, false);
  }

  function classify(loss) {
    if (!Number.isFinite(loss)) return null;
    if (loss < 0.08) return "Excellent";
    if (loss < 0.25) return "Good";
    if (loss < 0.50) return "Inaccuracy";
    if (loss < 1.25) return "Mistake";
    return "Blunder";
  }

  function cssName(name) {
    return String(name || "").toLowerCase();
  }

  function decorate() {
    const badge = document.querySelector("#quality-badge");
    if (badge) {
      const name = badge.textContent.trim();
      const panel = badge.closest(".explanation-panel");
      if (panel && name && name !== "—" && name !== "Unavailable") {
        const lower = cssName(name);
        panel.dataset.coachState = lower.includes("inaccuracy") ? "inaccuracy"
          : lower.includes("mistake") ? "mistake"
          : lower.includes("blunder") ? "blunder"
          : lower.includes("good") || lower.includes("excellent") ? "excellent"
          : "neutral";
      }
    }

    document.querySelectorAll(".move-button").forEach((button) => {
      const match = (button.title || "").match(/([^:]+): ([0-9.]+) pawn loss/);
      if (!match) return;
      const loss = Number(match[2]);
      const name = classify(loss) || match[1];
      const cssClass = cssName(name);

      let tag = button.parentElement?.querySelector(".move-analysis-tag");
      if (!tag) {
        tag = document.createElement("span");
        tag.className = "move-analysis-tag";
        tag.setAttribute("aria-hidden", "true");
        button.before(tag);
      }
      tag.className = `move-analysis-tag ${cssClass}`;
      tag.textContent = cssClass === "blunder" ? "?!" : cssClass === "mistake" ? "?" : cssClass === "inaccuracy" ? "?!" : "";

      for (const klass of ["move-best", "move-excellent", "move-good", "move-inaccuracy", "move-mistake", "move-blunder"]) {
        button.classList.remove(klass);
      }
      button.classList.add(`move-${cssClass}`);
      button.title = `${name}: ${loss.toFixed(2)} pawn loss`;
    });

    const detail = document.querySelector("#explanation-detail");
    const bestMoveText = document.querySelector("#best-move-text")?.textContent || "";
    if (detail && bestMoveText && /Best move|Stockfish recommends/i.test(bestMoveText) && !detail.querySelector(".coach-alternative")) {
      const line = document.createElement("span");
      line.className = "coach-alternative";
      line.textContent = bestMoveText;
      detail.append(line);
    }
  }

  installThemePicker();
  const observer = new MutationObserver(decorate);
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true });
  document.addEventListener("DOMContentLoaded", () => { installThemePicker(); decorate(); });
  decorate();
})();
