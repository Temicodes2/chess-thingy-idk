(() => {
  function classification(loss) {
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
      if (name && name !== "—" && name !== "Unavailable") {
        const panel = badge.closest(".explanation-panel");
        const currentName = cssName(name);
        const className = currentName.includes("inaccuracy") ? "inaccuracy"
          : currentName.includes("mistake") ? "mistake"
          : currentName.includes("blunder") ? "blunder"
          : currentName.includes("good") || currentName.includes("excellent") ? "excellent"
          : "neutral";
        if (panel) panel.dataset.coachState = className;
      }
    }

    document.querySelectorAll(".move-button").forEach((button) => {
      const title = button.title || "";
      const match = title.match(/([^:]+): ([0-9.]+) pawn loss/);
      if (!match) return;
      const name = classification(Number(match[2])) || match[1];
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
      button.title = `${name}: ${Number(match[2]).toFixed(2)} pawn loss`;
    });

    const title = document.querySelector("#explanation-title")?.textContent || "";
    const badgeText = badge?.textContent.trim() || "";
    const detail = document.querySelector("#explanation-detail");
    if (detail && title && badgeText && badgeText !== "—") {
      if (!detail.querySelector(".coach-alternative")) {
        const bestMoveText = document.querySelector("#best-move-text")?.textContent || "";
        if (/Best move|Stockfish recommends/i.test(bestMoveText)) {
          const line = document.createElement("span");
          line.className = "coach-alternative";
          line.textContent = bestMoveText;
          detail.append(line);
        }
      }
    }
  }

  const observer = new MutationObserver(decorate);
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true });
  document.addEventListener("DOMContentLoaded", decorate);
  decorate();
})();
