import { Chess } from "chess.js";
import { OPENINGS } from "./openings.js";

const PIECES = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

const STORAGE_KEY = "chess-studio-practiced-openings";

function loadPracticed() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function savePracticed(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore storage errors in private mode
  }
}

export function initOpeningsTrainer() {
  const tabReview = document.querySelector("#tab-review");
  const tabOpenings = document.querySelector("#tab-openings");
  const reviewView = document.querySelector("#review-view");
  const openingsView = document.querySelector("#openings-view");

  if (!tabReview || !tabOpenings || !reviewView || !openingsView) return;

  const el = {
    list: document.querySelector("#openings-list"),
    colorFilters: document.querySelectorAll("#openings-color-filters .filter-chip"),
    masteredBadge: document.querySelector("#openings-mastered-badge"),
    ecoBadge: document.querySelector("#opening-eco-badge"),
    activeName: document.querySelector("#opening-active-name"),
    sideBadge: document.querySelector("#opening-side-badge"),
    progressText: document.querySelector("#opening-progress-text"),
    progressFill: document.querySelector("#opening-progress-fill"),
    statusHeading: document.querySelector("#opening-status-heading"),
    accuracyBadge: document.querySelector("#opening-accuracy-badge"),
    description: document.querySelector("#opening-description"),
    board: document.querySelector("#opening-board"),
    arrows: document.querySelector("#opening-board-arrows"),
    files: document.querySelector("#opening-board-files"),
    coachTitle: document.querySelector("#opening-coach-title"),
    coachText: document.querySelector("#opening-coach-text"),
    coachTip: document.querySelector("#opening-coach-tip"),
    completeActions: document.querySelector("#opening-complete-actions"),
    movesStrip: document.querySelector("#opening-moves-strip"),
    resetBtn: document.querySelector("#opening-reset-btn"),
    prevBtn: document.querySelector("#opening-prev-btn"),
    hintBtn: document.querySelector("#opening-hint-btn"),
    revealBtn: document.querySelector("#opening-reveal-btn"),
    flipBtn: document.querySelector("#opening-flip-btn"),
    retryBtn: document.querySelector("#opening-retry-btn"),
    nextBtn: document.querySelector("#opening-next-btn"),
  };

  const state = {
    activeTab: "review",
    colorFilter: "all",
    openingIndex: 0,
    step: 0,
    flipped: false,
    selectedSquare: null,
    hintArrow: null,
    attempts: 0,
    mistakes: 0,
    autoPlayTimer: null,
    practiced: loadPracticed(),
  };

  function currentOpening() {
    return OPENINGS[state.openingIndex];
  }

  function clearAutoPlay() {
    if (state.autoPlayTimer) {
      clearTimeout(state.autoPlayTimer);
      state.autoPlayTimer = null;
    }
  }

  function boardAtStep(opening, stepCount) {
    const chess = new Chess();
    let lastMove = null;
    for (let i = 0; i < stepCount && i < opening.moves.length; i += 1) {
      const m = chess.move(opening.moves[i].san);
      if (m) lastMove = m;
    }
    return { chess, lastMove };
  }

  function expectedMove(opening, stepCount) {
    if (stepCount >= opening.moves.length) return null;
    const { chess } = boardAtStep(opening, stepCount);
    const meta = opening.moves[stepCount];
    try {
      const verbose = chess.move(meta.san);
      return verbose ? { ...verbose, ...meta } : null;
    } catch {
      return null;
    }
  }

  function squareCenter(squareName) {
    const file = "abcdefgh".indexOf(squareName[0]);
    const rank = Number(squareName[1]) - 1;
    const col = state.flipped ? 7 - file : file;
    const row = state.flipped ? rank : 7 - rank;
    return { x: col * 100 + 50, y: row * 100 + 50 };
  }

  function renderArrows(arrows) {
    el.arrows.replaceChildren();
    if (!arrows?.length) return;
    const svgNs = "http://www.w3.org/2000/svg";
    const defs = document.createElementNS(svgNs, "defs");

    arrows.forEach((arrow, i) => {
      const marker = document.createElementNS(svgNs, "marker");
      marker.setAttribute("id", `opening-arrow-${i}`);
      marker.setAttribute("markerWidth", "4");
      marker.setAttribute("markerHeight", "4");
      marker.setAttribute("refX", "2.6");
      marker.setAttribute("refY", "2");
      marker.setAttribute("orient", "auto");
      const poly = document.createElementNS(svgNs, "polygon");
      poly.setAttribute("points", "0 0.3, 3.6 2, 0 3.7");
      poly.setAttribute("fill", arrow.color);
      marker.append(poly);
      defs.append(marker);
    });
    el.arrows.append(defs);

    arrows.forEach((arrow, i) => {
      const start = squareCenter(arrow.from);
      const end = squareCenter(arrow.to);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const line = document.createElementNS(svgNs, "line");
      line.setAttribute("x1", String(start.x + ux * 16));
      line.setAttribute("y1", String(start.y + uy * 16));
      line.setAttribute("x2", String(end.x - ux * 20));
      line.setAttribute("y2", String(end.y - uy * 20));
      line.setAttribute("stroke", arrow.color);
      line.setAttribute("stroke-width", "14");
      line.setAttribute("stroke-linecap", "round");
      line.setAttribute("stroke-opacity", "0.86");
      line.setAttribute("marker-end", `url(#opening-arrow-${i})`);
      el.arrows.append(line);
    });
  }

  function renderMasteredBadge() {
    el.masteredBadge.textContent = `${state.practiced.size} / ${OPENINGS.length} PRACTICED`;
  }

  function renderOpeningsList() {
    el.list.replaceChildren();
    const filtered = OPENINGS.map((op, index) => ({ op, index }))
      .filter(({ op }) => state.colorFilter === "all" || op.color === state.colorFilter);

    filtered.forEach(({ op, index }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opening-list-item";
      if (index === state.openingIndex) btn.classList.add("active");
      const done = state.practiced.has(op.id);
      if (done) btn.classList.add("practiced");

      const top = document.createElement("div");
      top.className = "opening-item-top";
      const name = document.createElement("strong");
      name.textContent = op.name;
      const eco = document.createElement("span");
      eco.className = "opening-item-eco";
      eco.textContent = op.eco;
      top.append(name, eco);

      const meta = document.createElement("div");
      meta.className = "opening-item-meta";
      meta.textContent = `${op.color === "w" ? "White" : "Black"} • ${op.level}${done ? " • ✓ Practiced" : ""}`;

      const tagline = document.createElement("p");
      tagline.className = "opening-item-tagline";
      tagline.textContent = op.tagline;

      btn.append(top, meta, tagline);
      btn.addEventListener("click", () => selectOpening(index));
      el.list.append(btn);
    });
  }

  function renderMovesStrip(opening) {
    el.movesStrip.replaceChildren();
    opening.moves.forEach((m, i) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "opening-move-chip";
      if (i < state.step) chip.classList.add("done");
      if (i === state.step - 1) chip.classList.add("current");
      const num = Math.floor(i / 2) + 1;
      chip.textContent = i % 2 === 0 ? `${num}. ${m.san}` : m.san;
      chip.addEventListener("click", () => {
        clearAutoPlay();
        state.selectedSquare = null;
        state.hintArrow = null;
        state.step = i + 1;
        renderAll();
        setCoachForStep(opening, state.step);
      });
      el.movesStrip.append(chip);
    });
  }

  function renderBoard() {
    const opening = currentOpening();
    const { chess, lastMove } = boardAtStep(opening, state.step);
    const [placement] = chess.fen().split(" ");
    const ranks = placement.split("/");

    el.board.replaceChildren();
    ranks.forEach((rankText, row) => {
      const cells = [];
      let file = 0;
      for (const ch of rankText) {
        if (/\d/.test(ch)) {
          for (let k = 0; k < Number(ch); k += 1) cells[file++] = null;
        } else {
          cells[file++] = ch;
        }
      }
      for (let visualCol = 0; visualCol < 8; visualCol += 1) {
        const actualCol = state.flipped ? 7 - visualCol : visualCol;
        const visualRow = state.flipped ? 7 - row : row;
        const fileChar = "abcdefgh"[actualCol];
        const rankNum = 8 - row;
        const sqName = `${fileChar}${rankNum}`;
        const pieceChar = cells[actualCol];

        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.square = sqName;
        btn.className = `square ${(visualRow + visualCol) % 2 ? "dark" : "light"}`;
        if (lastMove && (sqName === lastMove.from || sqName === lastMove.to)) {
          btn.classList.add("last-move");
        }
        if (visualCol === 0) {
          const rankLabel = document.createElement("span");
          rankLabel.className = "rank-label";
          rankLabel.textContent = String(rankNum);
          btn.append(rankLabel);
        }
        if (pieceChar) {
          const piece = document.createElement("span");
          piece.className = `piece ${pieceChar === pieceChar.toUpperCase() ? "white" : "black"}`;
          piece.textContent = PIECES[pieceChar];
          btn.append(piece);
        }
        btn.addEventListener("click", () => handleSquareClick(sqName));
        el.board.append(btn);
      }
    });

    const fileOrder = state.flipped ? "hgfedcba" : "abcdefgh";
    el.files.replaceChildren(
      ...[...fileOrder].map((f) => {
        const span = document.createElement("span");
        span.textContent = f;
        return span;
      }),
    );

    if (state.selectedSquare) {
      el.board.querySelector(`[data-square="${state.selectedSquare}"]`)?.classList.add("selected-square");
      const targets = chess.moves({ square: state.selectedSquare, verbose: true });
      targets.forEach((m) => {
        const target = el.board.querySelector(`[data-square="${m.to}"]`);
        target?.classList.add("legal-target");
        if (m.captured || m.flags.includes("e")) target?.classList.add("legal-capture");
      });
    }

    renderArrows(state.hintArrow ? [state.hintArrow] : []);
  }

  function setCoachForStep(opening, stepCount) {
    const done = stepCount >= opening.moves.length;
    el.completeActions.hidden = !done;
    if (done) {
      state.practiced.add(opening.id);
      savePracticed(state.practiced);
      renderMasteredBadge();
      renderOpeningsList();
      el.statusHeading.textContent = "Opening complete!";
      const perfect = state.mistakes === 0;
      el.accuracyBadge.textContent = perfect ? "Perfect" : `${state.mistakes} ${state.mistakes === 1 ? "retry" : "retries"}`;
      el.accuracyBadge.className = `quality-badge ${perfect ? "best" : "good"}`;
      el.coachTitle.textContent = `${opening.name} mastered!`;
      el.coachText.textContent = `You completed the full main line of the ${opening.name}. Practice again to lock it into memory, or try the next opening.`;
      el.coachTip.textContent = opening.description;
      return;
    }

    const { chess } = boardAtStep(opening, stepCount);
    const isUsersTurn = chess.turn() === opening.color;
    const prevMeta = stepCount > 0 ? opening.moves[stepCount - 1] : null;
    const nextMeta = opening.moves[stepCount];

    el.statusHeading.textContent = isUsersTurn ? "Your turn" : "Opponent's reply…";
    if (prevMeta) {
      el.coachTitle.textContent = `After ${prevMeta.san}`;
      el.coachText.textContent = prevMeta.explanation;
    } else {
      el.coachTitle.textContent = `Start the ${opening.name}`;
      el.coachText.textContent = opening.description;
    }
    el.coachTip.textContent = isUsersTurn
      ? `Next goal: ${nextMeta.hint}`
      : `Watching opponent play ${nextMeta.san}…`;
  }

  function maybeAutoPlayOpponent() {
    clearAutoPlay();
    const opening = currentOpening();
    if (state.step >= opening.moves.length) return;
    const { chess } = boardAtStep(opening, state.step);
    if (chess.turn() === opening.color) return;

    state.autoPlayTimer = setTimeout(() => {
      state.autoPlayTimer = null;
      state.hintArrow = null;
      state.selectedSquare = null;
      state.step += 1;
      renderAll();
      setCoachForStep(opening, state.step);
      maybeAutoPlayOpponent();
    }, 520);
  }

  function handleSquareClick(square) {
    const opening = currentOpening();
    if (state.step >= opening.moves.length) return;
    const { chess } = boardAtStep(opening, state.step);
    if (chess.turn() !== opening.color) return;

    const clickedPiece = chess.get(square);
    if (!state.selectedSquare) {
      if (clickedPiece && clickedPiece.color === opening.color) {
        state.selectedSquare = square;
        renderBoard();
      }
      return;
    }

    if (state.selectedSquare === square) {
      state.selectedSquare = null;
      renderBoard();
      return;
    }

    if (clickedPiece && clickedPiece.color === opening.color) {
      state.selectedSquare = square;
      renderBoard();
      return;
    }

    const from = state.selectedSquare;
    const legalMoves = chess.moves({ square: from, verbose: true });
    const attempted = legalMoves.find((m) => m.to === square && (!m.promotion || m.promotion === "q"));
    if (!attempted) {
      state.selectedSquare = null;
      renderBoard();
      return;
    }

    const target = expectedMove(opening, state.step);
    state.attempts += 1;
    state.selectedSquare = null;

    if (target && attempted.san === target.san) {
      state.hintArrow = null;
      state.step += 1;
      el.accuracyBadge.textContent = "Nice!";
      el.accuracyBadge.className = "quality-badge best";
      renderAll();
      setCoachForStep(opening, state.step);
      maybeAutoPlayOpponent();
    } else {
      state.mistakes += 1;
      el.accuracyBadge.textContent = "Try again";
      el.accuracyBadge.className = "quality-badge miss";
      el.coachTitle.textContent = `${attempted.san} isn't the main line`;
      el.coachText.textContent = target
        ? `Good legal move, but the ${opening.name} plays a different move here.`
        : "Try another move.";
      el.coachTip.textContent = target ? `Hint: ${target.hint}` : "";
      renderBoard();
    }
  }

  function renderAll() {
    const opening = currentOpening();
    const total = opening.moves.length;
    el.ecoBadge.textContent = opening.eco;
    el.activeName.textContent = opening.name;
    el.sideBadge.textContent = opening.color === "w" ? "Play as White" : "Play as Black";
    el.progressText.textContent = `Step ${Math.min(state.step, total)} / ${total}`;
    el.progressFill.style.width = `${total ? (Math.min(state.step, total) / total) * 100 : 0}%`;
    el.description.textContent = opening.description;
    el.prevBtn.disabled = state.step === 0;
    el.hintBtn.disabled = state.step >= total;
    el.revealBtn.disabled = state.step >= total;
    renderBoard();
    renderMovesStrip(opening);
    renderOpeningsList();
    renderMasteredBadge();
  }

  function selectOpening(index) {
    clearAutoPlay();
    state.openingIndex = (index + OPENINGS.length) % OPENINGS.length;
    const opening = currentOpening();
    state.step = 0;
    state.flipped = opening.color === "b";
    state.selectedSquare = null;
    state.hintArrow = null;
    state.attempts = 0;
    state.mistakes = 0;
    el.accuracyBadge.textContent = "Ready";
    el.accuracyBadge.className = "quality-badge good";
    renderAll();
    setCoachForStep(opening, 0);
    maybeAutoPlayOpponent();
  }

  function setTab(tabName) {
    state.activeTab = tabName;
    const isOpenings = tabName === "openings";
    reviewView.hidden = isOpenings;
    openingsView.hidden = !isOpenings;
    tabReview.classList.toggle("active", !isOpenings);
    tabReview.setAttribute("aria-pressed", String(!isOpenings));
    tabOpenings.classList.toggle("active", isOpenings);
    tabOpenings.setAttribute("aria-pressed", String(isOpenings));
    if (isOpenings) {
      renderAll();
      setCoachForStep(currentOpening(), state.step);
      maybeAutoPlayOpponent();
    } else {
      clearAutoPlay();
    }
  }

  tabReview.addEventListener("click", () => setTab("review"));
  tabOpenings.addEventListener("click", () => setTab("openings"));

  el.colorFilters.forEach((chip) => {
    chip.addEventListener("click", () => {
      state.colorFilter = chip.dataset.color || "all";
      el.colorFilters.forEach((c) => c.classList.toggle("active", c === chip));
      renderOpeningsList();
    });
  });

  el.resetBtn.addEventListener("click", () => selectOpening(state.openingIndex));
  el.retryBtn.addEventListener("click", () => selectOpening(state.openingIndex));
  el.nextBtn.addEventListener("click", () => selectOpening(state.openingIndex + 1));

  el.prevBtn.addEventListener("click", () => {
    clearAutoPlay();
    if (state.step <= 0) return;
    state.step -= 1;
    state.selectedSquare = null;
    state.hintArrow = null;
    renderAll();
    setCoachForStep(currentOpening(), state.step);
  });

  el.hintBtn.addEventListener("click", () => {
    const target = expectedMove(currentOpening(), state.step);
    if (!target) return;
    state.selectedSquare = target.from;
    state.hintArrow = { from: target.from, to: target.to, color: "#38bdf8" };
    el.coachTip.textContent = `Hint: ${target.hint}`;
    renderBoard();
  });

  el.revealBtn.addEventListener("click", () => {
    clearAutoPlay();
    const opening = currentOpening();
    const target = expectedMove(opening, state.step);
    if (!target) return;
    state.hintArrow = null;
    state.selectedSquare = null;
    state.step += 1;
    el.accuracyBadge.textContent = "Revealed";
    el.accuracyBadge.className = "quality-badge inaccuracy";
    renderAll();
    setCoachForStep(opening, state.step);
    maybeAutoPlayOpponent();
  });

  el.flipBtn.addEventListener("click", () => {
    state.flipped = !state.flipped;
    renderBoard();
  });

  renderMasteredBadge();
  renderOpeningsList();
}
