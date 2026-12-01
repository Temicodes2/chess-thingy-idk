(() => {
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

  const observer = new MutationObserver(decorate);
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true });
  document.addEventListener("DOMContentLoaded", decorate);
  decorate();
})();
