import { Chess } from "chess.js";

export const OPENINGS = [
  {
    id: "italian-game",
    name: "Italian Game",
    eco: "C50",
    side: "w",
    tag: "Classic • Open",
    summary: "Control the center, develop fast, and aim directly at Black's vulnerable f7 square.",
    moves: [
      { san: "e4", explanation: "Claims the center immediately and opens diagonals for your queen and light-squared bishop." },
      { san: "e5", explanation: "Black mirrors your central claim and fights for the d4 square." },
      { san: "Nf3", explanation: "Develops a knight toward the center while attacking Black's e5 pawn." },
      { san: "Nc6", explanation: "Black defends the e5 pawn and develops a knight toward the center." },
      { san: "Bc4", explanation: "The Italian Bishop! Eyes the weak f7 pawn and prepares to castle kingside." },
      { san: "Bc5", explanation: "Black develops actively to the c5-g1 diagonal (Giuoco Piano)." },
      { san: "c3", explanation: "Prepares to build a strong pawn center with d4 while giving your bishop a retreat square." },
      { san: "Nf6", explanation: "Black counterattacks the e4 pawn with natural piece development." },
      { san: "d4", explanation: "Strikes in the center with tempo against the c5 bishop!" },
    ],
  },
  {
    id: "ruy-lopez",
    name: "Ruy Lopez (Spanish)",
    eco: "C65",
    side: "w",
    tag: "Championship • Strategic",
    summary: "Put lasting pressure on Black's e5 defender and fight for long-term central control.",
    moves: [
      { san: "e4", explanation: "Takes central space and frees your king's bishop and queen." },
      { san: "e5", explanation: "Black stakes an equal share in the center." },
      { san: "Nf3", explanation: "Develops with tempo by attacking the e5 pawn." },
      { san: "Nc6", explanation: "Defends e5 and controls d4." },
      { san: "Bb5", explanation: "The Spanish move! Pressures the knight that defends e5." },
      { san: "a6", explanation: "Morphy Defense: asks the bishop to declare its intentions immediately." },
      { san: "Ba4", explanation: "Keeps the pin/pressure on the a4-e8 diagonal without trading." },
      { san: "Nf6", explanation: "Develops the kingside knight and counterattacks e4." },
      { san: "O-O", explanation: "Tucks the king to safety and brings the rook toward the e-file." },
    ],
  },
  {
    id: "queens-gambit",
    name: "Queen's Gambit",
    eco: "D30",
    side: "w",
    tag: "Solid • Positional",
    summary: "Offer a wing pawn to deflect Black's central d5 pawn and seize space.",
    moves: [
      { san: "d4", explanation: "Claims the center and opens the c1-h6 diagonal for your dark-squared bishop." },
      { san: "d5", explanation: "Black anchors the center and prevents e4." },
      { san: "c4", explanation: "The Queen's Gambit! Challenges Black's d5 pawn from the flank." },
      { san: "e6", explanation: "Queen's Gambit Declined: reinforces d5 solidly with a pawn." },
      { san: "Nc3", explanation: "Adds pressure to d5 and controls the e4 square." },
      { san: "Nf6", explanation: "Black develops naturally and adds another defender to d5." },
      { san: "Bg5", explanation: "Pins the f6 knight to the queen, increasing pressure on d5." },
    ],
  },
  {
    id: "london-system",
    name: "London System",
    eco: "D02",
    side: "w",
    tag: "Reliable • System",
    summary: "A rock-solid, low-theory setup with harmonious piece placement and a sturdy pawn triangle.",
    moves: [
      { san: "d4", explanation: "Controls the center and opens the path for your dark-squared bishop." },
      { san: "d5", explanation: "Black occupies the d5 square." },
      { san: "Bf4", explanation: "The signature London move — gets the bishop outside the pawn chain before playing e3." },
      { san: "Nf6", explanation: "Black develops the knight and controls e4." },
      { san: "e3", explanation: "Builds a solid pawn chain defending d4 and opens the f1 bishop." },
      { san: "c5", explanation: "Black challenges your center on the queenside." },
      { san: "c3", explanation: "Completes the London pyramid, giving d4 rock-solid support." },
      { san: "Nc6", explanation: "Black develops another piece toward the center." },
      { san: "Nd2", explanation: "Develops flexibly without blocking the c-pawn or c4/e4 plans." },
    ],
  },
  {
    id: "sicilian-najdorf",
    name: "Sicilian Defense: Najdorf",
    eco: "B90",
    side: "b",
    tag: "Sharp • Counterattack",
    summary: "Create an asymmetrical battleground and fight for the initiative from move one.",
    moves: [
      { san: "e4", explanation: "White opens with the king's pawn." },
      { san: "c5", explanation: "The Sicilian! Fights for d4 asymmetrically without giving White an easy target." },
      { san: "Nf3", explanation: "White prepares to open the center with d4." },
      { san: "d6", explanation: "Controls e5 and prepares smooth queenside development." },
      { san: "d4", explanation: "White opens the center." },
      { san: "cxd4", explanation: "Trade a flank c-pawn for White's central d-pawn — a great long-term trade for Black." },
      { san: "Nxd4", explanation: "White recaptures in the center." },
      { san: "Nf6", explanation: "Develops with tempo by attacking White's e4 pawn." },
      { san: "Nc3", explanation: "White defends e4." },
      { san: "a6", explanation: "The Najdorf move! Stops Bb5+/Nb5 and prepares ...e5 or ...b5 expansion." },
    ],
  },
  {
    id: "caro-kann",
    name: "Caro-Kann Defense",
    eco: "B18",
    side: "b",
    tag: "Solid • Structural",
    summary: "Challenge e4 with d5 while keeping your light-squared bishop free to develop.",
    moves: [
      { san: "e4", explanation: "White claims the center." },
      { san: "c6", explanation: "Prepares ...d5 while keeping the c8-h3 diagonal open for your bishop." },
      { san: "d4", explanation: "White builds a broad pawn center." },
      { san: "d5", explanation: "Immediately strikes at White's e4 pawn." },
      { san: "Nc3", explanation: "White defends e4." },
      { san: "dxe4", explanation: "Releases the central tension so you can develop your pieces cleanly." },
      { san: "Nxe4", explanation: "White recaptures with the knight." },
      { san: "Bf5", explanation: "Classic Caro-Kann! Develops the bishop outside the pawn chain with tempo." },
    ],
  },
  {
    id: "french-defense",
    name: "French Defense",
    eco: "C15",
    side: "b",
    tag: "Resilient • Counterstrike",
    summary: "Build a tough pawn structure and counterattack the base of White's pawn chain.",
    moves: [
      { san: "e4", explanation: "White opens with the king's pawn." },
      { san: "e6", explanation: "Prepares ...d5 with solid pawn support." },
      { san: "d4", explanation: "White grabs space in the center." },
      { san: "d5", explanation: "Challenges White's e4 pawn directly." },
      { san: "Nc3", explanation: "White defends e4 and develops." },
      { san: "Bb4", explanation: "Winawer Variation: pins the c3 knight to the king, renewing pressure on e4." },
      { san: "e5", explanation: "White gains space and locks the center." },
      { san: "c5", explanation: "Immediately attacks the base of White's pawn chain on d4!" },
    ],
  },
  {
    id: "kings-indian",
    name: "King's Indian Defense",
    eco: "E62",
    side: "b",
    tag: "Dynamic • Fianchetto",
    summary: "Let White build a big center, then fianchetto your bishop and strike back sharply.",
    moves: [
      { san: "d4", explanation: "White opens with the queen's pawn." },
      { san: "Nf6", explanation: "Prevents White from playing e4 right away and develops flexibly." },
      { san: "c4", explanation: "White expands on the queenside." },
      { san: "g6", explanation: "Prepares to fianchetto your dark-squared bishop to g7." },
      { san: "Nc3", explanation: "White prepares e4." },
      { san: "Bg7", explanation: "Places the bishop on the long dark-squared diagonal aimed at d4 and b2." },
      { san: "e4", explanation: "White builds a huge pawn center." },
      { san: "d6", explanation: "Stops e5 and prepares ...e5 or ...c5 to counterattack White's center." },
    ],
  },
];

const PIECES = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

export function createOpeningsTrainer(elements) {
  const state = {
    opening: OPENINGS[0],
    ply: 0,
    mode: "guided", // "guided" | "quiz"
    flipped: false,
    selectedSquare: null,
    mistakes: 0,
    completed: false,
    showHintArrow: false,
    autoReplyTimer: null,
  };

  function getPositionAtPly(ply) {
    const chess = new Chess();
    for (let i = 0; i < ply && i < state.opening.moves.length; i += 1) {
      chess.move(state.opening.moves[i].san);
    }
    return chess;
  }

  function getNextExpectedMove() {
    if (state.ply >= state.opening.moves.length) return null;
    const chess = getPositionAtPly(state.ply);
    const step = state.opening.moves[state.ply];
    const moveObj = chess.move(step.san);
    return moveObj ? { ...step, ...moveObj } : null;
  }

  function isUsersTurn() {
    if (state.ply >= state.opening.moves.length) return false;
    const chess = getPositionAtPly(state.ply);
    return chess.turn() === state.opening.side;
  }

  function clearAutoTimer() {
    if (state.autoReplyTimer) {
      clearTimeout(state.autoReplyTimer);
      state.autoReplyTimer = null;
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
    const svg = elements.boardArrows;
    if (!svg) return;
    svg.replaceChildren();
    if (!arrows?.length) return;

    const svgNs = "http://www.w3.org/2000/svg";
    const defs = document.createElementNS(svgNs, "defs");

    arrows.forEach((arrow, index) => {
      const marker = document.createElementNS(svgNs, "marker");
      marker.setAttribute("id", `openings-arrow-${index}`);
      marker.setAttribute("markerWidth", "4");
      marker.setAttribute("markerHeight", "4");
      marker.setAttribute("refX", "2.6");
      marker.setAttribute("refY", "2");
      marker.setAttribute("orient", "auto");
      const head = document.createElementNS(svgNs, "polygon");
      head.setAttribute("points", "0 0.3, 3.6 2, 0 3.7");
      head.setAttribute("fill", arrow.color);
      marker.append(head);
      defs.append(marker);
    });
    svg.append(defs);

    arrows.forEach((arrow, index) => {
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
      line.setAttribute("stroke-width", "15");
      line.setAttribute("stroke-linecap", "round");
      line.setAttribute("stroke-opacity", "0.88");
      line.setAttribute("marker-end", `url(#openings-arrow-${index})`);
      svg.append(line);
    });
  }

  function renderOpeningList() {
    elements.list.replaceChildren();
    for (const op of OPENINGS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `opening-item${op.id === state.opening.id ? " active" : ""}`;
      btn.innerHTML = `
        <div class="opening-item-top">
          <span class="opening-item-name">${op.name}</span>
          <span class="opening-side-pill ${op.side === "w" ? "white" : "black"}">${op.side === "w" ? "White" : "Black"}</span>
        </div>
        <div class="opening-item-meta">${op.eco} • ${op.tag}</div>
      `;
      btn.addEventListener("click", () => selectOpening(op.id));
      elements.list.append(btn);
    }
  }

  function renderLineChips() {
    elements.lineMoves.replaceChildren();
    state.opening.moves.forEach((step, idx) => {
      const moveNum = Math.floor(idx / 2) + 1;
      const prefix = idx % 2 === 0 ? `${moveNum}. ` : "";
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "opening-move-chip";
      if (idx < state.ply) chip.classList.add("played");
      if (idx === state.ply - 1) chip.classList.add("current");
      if (state.mode === "quiz" && idx >= state.ply) {
        chip.textContent = `${prefix}?`;
        chip.disabled = true;
      } else {
        chip.textContent = `${prefix}${step.san}`;
        chip.addEventListener("click", () => {
          clearAutoTimer();
          state.ply = idx + 1;
          state.selectedSquare = null;
          state.showHintArrow = false;
          state.completed = state.ply >= state.opening.moves.length;
          render();
        });
      }
      elements.lineMoves.append(chip);
    });
  }

  function renderBoard() {
    const chess = getPositionAtPly(state.ply);
    const historyChess = new Chess();
    let lastMove = null;
    for (let i = 0; i < state.ply; i += 1) {
      const mv = historyChess.move(state.opening.moves[i].san);
      if (i === state.ply - 1 && mv) {
        lastMove = `${mv.from}${mv.to}`;
      }
    }

    const [placement] = chess.fen().split(" ");
    const ranks = placement.split("/");
    elements.board.replaceChildren();

    ranks.forEach((rankText, row) => {
      const cells = [];
      let file = 0;
      for (const char of rankText) {
        if (/\d/.test(char)) {
          for (let k = 0; k < Number(char); k += 1) cells[file++] = null;
        } else {
          cells[file++] = char;
        }
      }

      for (let visualCol = 0; visualCol < 8; visualCol += 1) {
        const actualCol = state.flipped ? 7 - visualCol : visualCol;
        const visualRow = state.flipped ? 7 - row : row;
        const fileName = "abcdefgh"[state.flipped ? 7 - visualCol : visualCol];
        const rankNumber = state.flipped ? visualRow + 1 : 8 - visualRow;
        const squareName = `${fileName}${rankNumber}`;

        const sq = document.createElement("button");
        sq.type = "button";
        sq.dataset.square = squareName;
        sq.className = `square ${(visualRow + visualCol) % 2 ? "dark" : "light"}`;
        if (lastMove && (squareName === lastMove.slice(0, 2) || squareName === lastMove.slice(2, 4))) {
          sq.classList.add("last-move");
        }
        if (visualCol === 0) {
          const lbl = document.createElement("span");
          lbl.className = "rank-label";
          lbl.textContent = String(rankNumber);
          sq.append(lbl);
        }
        const pieceChar = cells[actualCol];
        if (pieceChar) {
          const piece = document.createElement("span");
          piece.className = `piece ${pieceChar === pieceChar.toUpperCase() ? "white" : "black"}`;
          piece.textContent = PIECES[pieceChar];
          sq.append(piece);
        }
        sq.addEventListener("click", () => handleSquareClick(squareName));
        elements.board.append(sq);
      }
    });

    if (state.selectedSquare) {
      elements.board.querySelector(`[data-square="${state.selectedSquare}"]`)?.classList.add("selected-square");
      for (const mv of chess.moves({ square: state.selectedSquare, verbose: true })) {
        const target = elements.board.querySelector(`[data-square="${mv.to}"]`);
        target?.classList.add("legal-target");
        if (mv.captured) target?.classList.add("legal-capture");
      }
    }

    const nextMove = getNextExpectedMove();
    if (nextMove && (state.mode === "guided" || state.showHintArrow)) {
      renderArrows([{ from: nextMove.from, to: nextMove.to, color: "#34d399" }]);
    } else {
      renderArrows([]);
    }
  }

  function renderCoach(feedbackMessage = null, feedbackType = "neutral") {
    elements.title.textContent = state.opening.name;
    elements.subtitle.textContent = `${state.opening.eco} • Play as ${state.opening.side === "w" ? "White" : "Black"} — ${state.opening.summary}`;
    elements.progress.textContent = `${state.ply} / ${state.opening.moves.length} moves`;

    if (feedbackMessage) {
      elements.feedback.textContent = feedbackMessage;
      elements.feedback.className = `openings-feedback ${feedbackType}`;
    } else if (state.completed) {
      elements.feedback.textContent = `Line complete! You finished the ${state.opening.name} with ${state.mistakes} ${state.mistakes === 1 ? "mistake" : "mistakes"}.`;
      elements.feedback.className = "openings-feedback success";
    } else if (state.mode === "quiz") {
      elements.feedback.textContent = isUsersTurn()
        ? `Your turn (${state.opening.side === "w" ? "White" : "Black"}): find the next ${state.opening.name} move on the board.`
        : "Playing opponent's reply…";
      elements.feedback.className = "openings-feedback neutral";
    } else {
      const current = state.ply > 0 ? state.opening.moves[state.ply - 1] : null;
      const next = state.opening.moves[state.ply];
      elements.feedback.textContent = current
        ? `Played ${current.san}: ${current.explanation}`
        : `Ready to learn! Next move is ${next?.san}: ${next?.explanation || ""}`;
      elements.feedback.className = "openings-feedback neutral";
    }

    elements.hintBtn.hidden = state.mode !== "quiz" || state.completed;
    elements.stepBtn.disabled = state.completed;
    elements.prevBtn.disabled = state.ply === 0;
  }

  function scheduleOpponentReplyIfQuiz() {
    if (state.mode !== "quiz" || state.ply >= state.opening.moves.length || isUsersTurn()) return;
    clearAutoTimer();
    state.autoReplyTimer = setTimeout(() => {
      state.ply += 1;
      state.selectedSquare = null;
      state.completed = state.ply >= state.opening.moves.length;
      render();
    }, 450);
  }

  function handleSquareClick(squareName) {
    if (state.completed) return;
    if (state.mode === "quiz" && !isUsersTurn()) return;

    const chess = getPositionAtPly(state.ply);
    const clickedPiece = chess.get(squareName);

    if (state.selectedSquare) {
      if (state.selectedSquare === squareName) {
        state.selectedSquare = null;
        renderBoard();
        return;
      }
      const attempt = (() => {
        try {
          return chess.move({ from: state.selectedSquare, to: squareName, promotion: "q" });
        } catch {
          return null;
        }
      })();

      if (attempt) {
        const expected = state.opening.moves[state.ply];
        state.selectedSquare = null;
        if (attempt.san === expected.san) {
          state.ply += 1;
          state.showHintArrow = false;
          state.completed = state.ply >= state.opening.moves.length;
          render(`✓ ${attempt.san}! ${expected.explanation}`, "success");
          scheduleOpponentReplyIfQuiz();
        } else {
          state.mistakes += 1;
          render(
            state.mode === "quiz"
              ? `Not quite (${attempt.san}). Try another move or click Hint!`
              : `In the ${state.opening.name}, the book move here is ${expected.san} (follow the green arrow).`,
            "error",
          );
        }
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === chess.turn()) {
      state.selectedSquare = squareName;
      renderBoard();
    } else {
      state.selectedSquare = null;
      renderBoard();
    }
  }

  function selectOpening(openingId) {
    clearAutoTimer();
    const found = OPENINGS.find((o) => o.id === openingId) || OPENINGS[0];
    state.opening = found;
    state.ply = 0;
    state.flipped = found.side === "b";
    state.selectedSquare = null;
    state.mistakes = 0;
    state.completed = false;
    state.showHintArrow = false;
    render();
    scheduleOpponentReplyIfQuiz();
  }

  function setMode(mode) {
    clearAutoTimer();
    state.mode = mode;
    state.ply = 0;
    state.selectedSquare = null;
    state.mistakes = 0;
    state.completed = false;
    state.showHintArrow = false;
    elements.guidedBtn.classList.toggle("active", mode === "guided");
    elements.quizBtn.classList.toggle("active", mode === "quiz");
    render();
    scheduleOpponentReplyIfQuiz();
  }

  function render(feedbackMessage = null, feedbackType = "neutral") {
    renderOpeningList();
    renderLineChips();
    renderBoard();
    renderCoach(feedbackMessage, feedbackType);
  }

  elements.guidedBtn.addEventListener("click", () => setMode("guided"));
  elements.quizBtn.addEventListener("click", () => setMode("quiz"));
  elements.prevBtn.addEventListener("click", () => {
    clearAutoTimer();
    if (state.ply > 0) {
      state.ply -= 1;
      state.completed = false;
      state.selectedSquare = null;
      state.showHintArrow = false;
      render();
    }
  });
  elements.stepBtn.addEventListener("click", () => {
    clearAutoTimer();
    if (state.ply < state.opening.moves.length) {
      state.ply += 1;
      state.selectedSquare = null;
      state.showHintArrow = false;
      state.completed = state.ply >= state.opening.moves.length;
      render();
      scheduleOpponentReplyIfQuiz();
    }
  });
  elements.resetBtn.addEventListener("click", () => selectOpening(state.opening.id));
  elements.flipBtn.addEventListener("click", () => {
    state.flipped = !state.flipped;
    renderBoard();
  });
  elements.hintBtn.addEventListener("click", () => {
    state.showHintArrow = true;
    renderBoard();
  });

  render();
  return { selectOpening, setMode };
}
