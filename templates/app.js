import { Chess } from "chess.js";
import { analyzeMoveTactics, compareWithGrandmaster, cpToWinPercent, formatPvLine } from "./move-coach.js";
import { initOpeningsTrainer } from "./openings-trainer.js";
import { createPieceElement } from "./pieces.js";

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

const PIECE_VALUES = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
};

class ChessFact {
  constructor(tag, priority, piece = "", square = "", targets = [], metadata = {}) {
    this.tag = tag;
    this.priority = priority;
    this.piece = piece;
    this.square = square;
    this.targets = Array.isArray(targets) ? targets : [];
    this.metadata = metadata || {};
  }
}

const FACT_TEMPLATES = {
  ALLOWED_MATE: [
    "The move misses the forced mate, and {piece} is now allowing a finishing sequence.",
    "This is the kind of move that hands the opponent the mate: {best_move} would have ended the game.",
  ],
  CREATED_FORK: [
    "Great find! Your {piece} on {square} forks the enemy {target1} and {target2}.",
    "Nice tactic—moving the {piece} to {square} attacks both the {target1} and {target2} at once.",
  ],
  HUNG_PIECE: [
    "Careful! Moving to {square} leaves your {piece} completely undefended.",
    "This blunders your {piece} on {square}; no other piece is protecting it.",
  ],
  BLUNDERED_MATERIAL: [
    "This move drops a {piece} by allowing {target1} to be won.",
    "The engine punishes this with a material loss: the move allows the opponent to grab the {target1}.",
  ],
  MISSED_FORK: [
    "You missed a tactical shot! Playing {best_move} would have forked the {target1} and {target2}.",
    "Instead of {played_move}, {best_move} was stronger because it forks the {target1} and {target2}.",
  ],
  DEVELOPED_PIECE: [
    "Good development: your {piece} leaves the back rank and starts contributing to the game.",
    "This is a useful opening move because it gets the {piece} active without wasting time.",
  ],
  CASTLED_KINGSIDE: [
    "Good castle! You brought the rook toward the center and kept the king safer on the {square} side.",
    "Castling kingside is a positionally sound move, activating the rook and reducing king exposure.",
  ],
  CASTLED_QUEENSIDE: [
    "Good castle! You brought the rook toward the center and kept the king safer on the {square} side.",
    "Castling queenside is a practical move because it hides the king and activates the rook.",
  ],
  POSITIONAL_EDGE: [
    "The engine prefers a quiet positional edge here, so keep improving your pieces and king safety.",
    "This line is not tactical, but the better structure and king safety still matter more than a flashy move.",
  ],
};

const state = {
  games: [],
  gameIndex: 0,
  ply: 0,
  analysisRequest: 0,
  engine: null,
  bestMove: null,
  showBestMove: false,
  showCompare: false,
  compareContext: null,
  selectedSquare: null,
  pendingPromotion: null,
  pointerSource: null,
  pointerId: null,
  suppressBoardClick: false,
  exploration: null,
  fileDragDepth: 0,
  boardFlipped: false,
  moveReviews: new Map(),
  expandedMoveReview: null,
  positionExplanation: null,
  fetchedGames: [],
  fetchedUsername: "",
  activeGameFilter: "all",
  gameSearchQuery: "",
};

const elements = {
  board: document.querySelector("#board"),
  boardArrows: document.querySelector("#board-arrows"),
  flipButton: document.querySelector("#flip-button"),
  blackPlayer: document.querySelector("#black-player"),
  whitePlayer: document.querySelector("#white-player"),
  gameSelect: document.querySelector("#game-select"),
  moveIndicator: document.querySelector("#move-indicator"),
  moveList: document.querySelector("#move-list"),
  moveCount: document.querySelector("#move-count"),
  toggleMovesButton: document.querySelector("#toggle-moves-button"),
  moveContent: document.querySelector("#move-content"),
  gameLinkForm: document.querySelector("#game-link-form"),
  gameLinkInput: document.querySelector("#game-link-input"),
  gameLinkButton: document.querySelector("#game-link-button"),
  fenForm: document.querySelector("#fen-form"),
  fenInput: document.querySelector("#fen-input"),
  chesscomForm: document.querySelector("#chesscom-form"),
  chesscomUsername: document.querySelector("#chesscom-username"),
  chesscomButton: document.querySelector("#fetch-chesscom-games"),
  chesscomStatus: document.querySelector("#chesscom-status"),
  openGamesMenuBtn: document.querySelector("#open-games-menu-btn"),
  gamesMenuDialog: document.querySelector("#games-menu-dialog"),
  gamesMenuTitle: document.querySelector("#games-menu-title"),
  gamesMenuSubtitle: document.querySelector("#games-menu-subtitle"),
  gamesMenuList: document.querySelector("#games-menu-list"),
  closeGamesMenu: document.querySelector("#close-games-menu"),
  cancelGamesMenuBtn: document.querySelector("#cancel-games-menu-btn"),
  loadAllGamesBtn: document.querySelector("#load-all-games-btn"),
  gamesFilterSearch: document.querySelector("#games-filter-search"),
  filterChips: document.querySelectorAll(".filter-chip"),
  whiteScore: document.querySelector("#white-score"),
  blackScore: document.querySelector("#black-score"),
  evaluationBar: document.querySelector("#evaluation-bar"),
  evaluationMarker: document.querySelector("#evaluation-marker"),
  analysisStatus: document.querySelector("#analysis-status"),
  bestMoveButton: document.querySelector("#best-move-button"),
  compareMoveButton: document.querySelector("#compare-move-button"),
  compareGmSelect: document.querySelector("#compare-gm-select"),
  bestMoveText: document.querySelector("#best-move-text"),
  qualityBadge: document.querySelector("#quality-badge"),
  qualityMarker: document.querySelector("#quality-marker"),
  moveLoss: document.querySelector("#move-loss"),
  explanationTitle: document.querySelector("#explanation-title"),
  explanationText: document.querySelector("#explanation-text"),
  explanationDetail: document.querySelector("#explanation-detail"),
  classificationSummary: document.querySelector("#classification-summary-body"),
  classificationReviewedCount: document.querySelector("#classification-reviewed-count"),
  summaryWhiteName: document.querySelector("#summary-white-name"),
  summaryBlackName: document.querySelector("#summary-black-name"),
  summaryWhiteRating: document.querySelector("#summary-white-rating"),
  summaryBlackRating: document.querySelector("#summary-black-rating"),
  summaryWhiteAccuracy: document.querySelector("#summary-white-accuracy"),
  summaryBlackAccuracy: document.querySelector("#summary-black-accuracy"),
  appMessage: document.querySelector("#app-message"),
  fileInput: document.querySelector("#pgn-input"),
  promotionDialog: document.querySelector("#promotion-dialog"),
  promotionOptions: document.querySelector("#promotion-options"),
};

function showMessage(message = "") {
  elements.appMessage.textContent = message;
}

function currentGame() {
  return state.games[state.gameIndex];
}

function currentFen(game = currentGame(), ply = state.ply) {
  return game.positions[ply];
}

function displayedFen(game = currentGame(), ply = state.ply) {
  return state.exploration?.fen || currentFen(game, ply);
}

function squareFromCoords(row, col) {
  return `${String.fromCharCode(97 + col)}${8 - row}`;
}

function findKingSquare(board, color) {
  const rows = board.board();
  for (let row = 0; row < rows.length; row += 1) {
    for (let col = 0; col < rows[row].length; col += 1) {
      const piece = rows[row][col];
      if (piece && piece.color === color && piece.type === "k") {
        return squareFromCoords(row, col);
      }
    }
  }
  return null;
}

function findQueenSquare(board, color) {
  const rows = board.board();
  for (let row = 0; row < rows.length; row += 1) {
    for (let col = 0; col < rows[row].length; col += 1) {
      const piece = rows[row][col];
      if (piece && piece.color === color && piece.type === "q") {
        return squareFromCoords(row, col);
      }
    }
  }
  return null;
}

function squareIsAttacked(board, targetSquare, byColor) {
  const rows = board.board();
  for (let row = 0; row < rows.length; row += 1) {
    for (let col = 0; col < rows[row].length; col += 1) {
      const piece = rows[row][col];
      if (!piece || piece.color !== byColor) continue;
      const squareName = squareFromCoords(row, col);
      const targets = board.moves({ square: squareName, verbose: true });
      if (targets.some((move) => move.to === targetSquare)) {
        return true;
      }
    }
  }
  return false;
}

function pieceNameFromCode(code) {
  const names = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  return names[code] || code || "piece";
}

function pieceNameFromType(type) {
  return pieceNameFromCode(type);
}

function formatTargetName(target) {
  if (!target) return "piece";
  return target.toLowerCase().replace(/^the\s+/, "");
}

function renderFactTemplate(fact, context = {}) {
  const templates = FACT_TEMPLATES[fact.tag] || ["This move creates a useful tactical idea."];
  const template = templates[Math.floor(Math.random() * templates.length)];
  const target1 = fact.targets[0] || context.target1 || "the king";
  const target2 = fact.targets[1] || context.target2 || "a critical piece";
  const pieceName = fact.piece || context.piece || "piece";
  const square = fact.square || context.square || "the key square";
  return template
    .replaceAll("{piece}", pieceName)
    .replaceAll("{square}", square)
    .replaceAll("{target1}", formatTargetName(target1))
    .replaceAll("{target2}", formatTargetName(target2))
    .replaceAll("{best_move}", context.bestMove || "the best move")
    .replaceAll("{played_move}", context.playedMove || "your move");
}

function selectTopFact(facts = []) {
  if (!facts.length) return null;
  return [...facts].sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
}

function extractPvFacts(fen, pvMoves = [], sideToMove = null) {
  if (!fen || !Array.isArray(pvMoves) || !pvMoves.length) {
    return {
      tactical: false,
      summary: "The engine line stays quiet and positional.",
      line: [],
      facts: [],
    };
  }

  const board = new Chess(fen);
  const moves = pvMoves.slice(0, 6);
  const line = [];
  const facts = [];

  for (let index = 0; index < moves.length; index += 1) {
    const uci = moves[index];
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci[4] || undefined;
    const move = board.move({ from, to, promotion });
    if (!move) break;

    line.push({
      san: move.san,
      uci,
      piece: move.piece,
      color: move.color,
      captured: move.captured,
    });

    const after = new Chess(board.fen());
    const moverColor = move.color;
    const opponentColor = moverColor === "w" ? "b" : "w";

    if (after.isCheckmate()) {
      facts.push(new ChessFact("ALLOWED_MATE", 100, pieceNameFromCode(move.piece), move.to, ["king"], {
        side: moverColor === "w" ? "White" : "Black",
        bestMove: move.san,
      }));
      break;
    }

    const attackedTargets = [];
    const pieceOnTarget = after.get(move.to);
    if (pieceOnTarget && pieceOnTarget.color === moverColor) {
      const isHanging = squareIsAttacked(after, move.to, opponentColor) && !squareIsAttacked(after, move.to, moverColor);
      if (isHanging) {
        facts.push(new ChessFact("HUNG_PIECE", 83, pieceNameFromType(pieceOnTarget.type), move.to, [], {
          side: moverColor === "w" ? "White" : "Black",
        }));
      }
    }

    const destinationMoves = after.moves({ square: move.to, verbose: true });
    for (const candidate of destinationMoves) {
      const piece = after.get(candidate.to);
      if (piece && piece.color === opponentColor) {
        attackedTargets.push(pieceNameFromType(piece.type));
      }
    }

    if (attackedTargets.length >= 2) {
      const forkTargets = [...new Set(attackedTargets)].slice(0, 2);
      facts.push(new ChessFact("CREATED_FORK", 88, pieceNameFromCode(move.piece), move.to, forkTargets, {
        side: moverColor === "w" ? "White" : "Black",
      }));
      break;
    }

    if (move.captured) {
      const capturedValue = PIECE_VALUES[move.captured] ?? 0;
      if (capturedValue >= 3) {
        facts.push(new ChessFact("BLUNDERED_MATERIAL", 82, pieceNameFromCode(move.piece), move.to, [pieceNameFromCode(move.captured)], {
          side: moverColor === "w" ? "White" : "Black",
          captured: move.captured,
        }));
      }
    }

    const enemyKing = findKingSquare(after, opponentColor);
    if (enemyKing && squareIsAttacked(after, enemyKing, moverColor)) {
      facts.push(new ChessFact("MISSED_FORK", 70, pieceNameFromCode(move.piece), move.to, ["king", "queen"], {
        side: moverColor === "w" ? "White" : "Black",
        bestMove: move.san,
      }));
    }

    if (move.flags.includes("k") || move.flags.includes("q")) {
      const tag = move.flags.includes("k") ? "CASTLED_KINGSIDE" : "CASTLED_QUEENSIDE";
      facts.push(new ChessFact(tag, 42, pieceNameFromCode(move.piece), move.to, [], {
        side: moverColor === "w" ? "White" : "Black",
      }));
    }

    const fromRank = moverColor === "w" ? 0 : 7;
    const movedFromBackRank = move.from[1] === String(fromRank) || move.from[1] === String(fromRank);
    if (move.piece !== "p" && movedFromBackRank && index < 10) {
      facts.push(new ChessFact("DEVELOPED_PIECE", 30, pieceNameFromCode(move.piece), move.to, [], {
        side: moverColor === "w" ? "White" : "Black",
      }));
    }
  }

  if (!facts.length) {
    facts.push(new ChessFact("POSITIONAL_EDGE", 20, "", "", [], { side: sideToMove }));
  }

  const tactical = facts.some((fact) => fact.priority >= 70);
  return {
    tactical,
    summary: tactical ? "The engine line contains a tactical idea." : "The engine line stays quiet and positional.",
    line,
    facts,
    side: sideToMove,
  };
}

function generateCoachText(facts) {
  const factList = Array.isArray(facts) ? facts : facts?.facts || [];
  const selected = selectTopFact(factList);

  if (!selected) {
    return {
      title: "Positional squeeze",
      text: "The engine line is quiet but still prefers a steady positional edge.",
      detail: "The continuation is not tactical, which means the side with the better structure, king safety, and piece activity is likely to gain an advantage over time.",
      tip: "Look for the better pawn structure, safer king, and more active pieces before chasing a shortcut or a speculative tactic.",
    };
  }

  const text = renderFactTemplate(selected, {
    bestMove: selected.metadata.bestMove || "the best move",
    playedMove: selected.metadata.playedMove || "that move",
    piece: selected.piece || "piece",
    square: selected.square || "the key square",
  });

  return {
    title: selected.tag.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase()),
    text,
    detail: `The line is consistent with the engine's tactical plan: ${text}`,
    tip: (selected.priority >= 90)
      ? "When a move creates a forcing idea, check the opponent's exact reply before you celebrate."
      : "Look for the key defender or escape square before committing to a tactical idea.",
  };
}

class BrowserStockfish {
  constructor(onStatus) {
    this.onStatus = onStatus;
    this.worker = new Worker("/vendor/stockfish-19-lite-single.js");
    this.active = null;
    this.pending = null;
    this.ready = false;
    this.cache = new Map();
    this.onStatus("Loading Stockfish WASM…");
    this.readyPromise = new Promise((resolve, reject) => {
      this.resolveReady = resolve;
      this.rejectReady = reject;
    });

    this.worker.addEventListener("message", (event) => {
      this.handleMessage(String(event.data));
    });
    this.worker.addEventListener("error", (event) => {
      const error = new Error(event.message || "Stockfish worker failed to load.");
      this.rejectReady(error);
      this.active?.reject(error);
      this.pending?.reject(error);
      this.active = null;
      this.pending = null;
      this.onStatus(error.message);
    });
    this.worker.postMessage("uci");
  }

  handleMessage(line) {
    if (line === "uciok") {
      this.worker.postMessage("setoption name Threads value 1");
      this.worker.postMessage("setoption name Hash value 32");
      this.worker.postMessage("isready");
      return;
    }

    if (line === "readyok") {
      this.ready = true;
      this.resolveReady();
      this.onStatus("Stockfish ready in your browser");
      this.startNext();
      return;
    }

    if (line.startsWith("info ") && this.active) {
      const match = line.match(/\bscore (cp|mate) (-?\d+)/);
      if (match) {
        const value = Number(match[2]);
        this.active.score = match[1] === "cp"
          ? { cp: value, mate: null }
          : {
              cp: value === 0 ? -100000 : Math.sign(value) * (100000 - Math.abs(value)),
              mate: value,
            };
      }

      const pvMatch = line.match(/\bpv\b(.*)$/i);
      if (pvMatch) {
        const rawPv = pvMatch[1].trim();
        if (rawPv) {
          this.active.pv = rawPv.split(/\s+/).filter(Boolean);
        }
      }
      return;
    }

    if (line.startsWith("bestmove ") && this.active) {
      const job = this.active;
      this.active = null;
      const turnSign = job.fen.split(" ")[1] === "w" ? 1 : -1;
      const score = {
        cp: job.score.cp * turnSign,
        mate: job.score.mate === null ? null : job.score.mate * turnSign,
      };
      const result = { ...score, bestMove: line.split(/\s+/)[1], pv: job.pv || [] };
      this.cache.set(job.fen, result);
      if (this.cache.size > 256) {
        this.cache.delete(this.cache.keys().next().value);
      }
      job.resolve(result);
      this.startNext();
    }
  }

  analyze(fen, depth = 11) {
    return new Promise((resolve, reject) => {
      if (this.cache.has(fen)) {
        resolve(this.cache.get(fen));
        return;
      }
      if (this.pending) {
        this.pending.reject(new DOMException("Analysis superseded.", "AbortError"));
      }
      this.pending = { fen, depth, resolve, reject };
      if (this.active) {
        this.worker.postMessage("stop");
      } else {
        this.startNext();
      }
    });
  }

  async startNext() {
    if (this.active || !this.pending) return;
    try {
      await this.readyPromise;
    } catch {
      return;
    }
    if (this.active || !this.pending) return;

    this.active = { ...this.pending, score: { cp: 0, mate: null }, pv: [] };
    this.pending = null;
    this.worker.postMessage(`position fen ${this.active.fen}`);
    this.worker.postMessage(`go depth ${this.active.depth}`);
  }
}

function setQuality(name, loss, lossDescription) {
  elements.qualityBadge.className = "quality-badge";
  if (name === null) {
    elements.qualityBadge.textContent = "—";
    elements.qualityBadge.classList.add("neutral");
    elements.qualityMarker.style.left = "0%";
    elements.moveLoss.textContent = "Play or select a move to review it.";
    return;
  }

  const classes = {
    Best: "best",
    Excellent: "excellent",
    "Best / excellent": "excellent",
    Good: "good",
    Inaccuracy: "inaccuracy",
    Mistake: "mistake",
    Miss: "miss",
    Blunder: "blunder",
  };
  elements.qualityBadge.textContent = name;
  elements.qualityBadge.classList.add(classes[name] || "neutral");
  elements.qualityMarker.style.left = `${Math.min(loss / 2, 1) * 100}%`;
  elements.moveLoss.textContent = lossDescription || `${loss.toFixed(2)} pawn loss`;
}

function resetAnalysis(message) {
  elements.whiteScore.textContent = "—";
  elements.blackScore.textContent = "—";
  elements.evaluationBar.style.background = "";
  elements.evaluationMarker.style.left = "50%";
  elements.analysisStatus.textContent = message;
  setQuality(null);
  state.bestMove = null;
  state.positionExplanation = null;
  state.showBestMove = false;
  state.showCompare = false;
  state.showCompare = false;
  state.compareContext = null;
  elements.bestMoveButton.disabled = true;
  elements.bestMoveButton.textContent = "Show best move";
  elements.compareMoveButton.disabled = true;
  elements.compareMoveButton.textContent = "Compare";
  elements.bestMoveText.textContent = message;
  clearBoardArrows();
}

function formatScore(score, isWhite, gameOver) {
  const sign = isWhite ? 1 : -1;
  if (score.mate !== null) {
    const mate = score.mate * sign;
    if (gameOver && score.mate === 0) {
      return score.cp * sign >= 0 ? "+M0" : "-M0";
    }
    return `${mate > 0 ? "+" : "-"}M${Math.abs(mate)}`;
  }
  const centipawns = score.cp * sign;
  if (Math.abs(centipawns) >= 100000) {
    return centipawns > 0 ? "+M0" : "-M0";
  }
  return `${centipawns >= 0 ? "+" : ""}${(centipawns / 100).toFixed(2)}`;
}

function moveQuality(loss) {
  if (loss < 0.2) return "Best / excellent";
  if (loss < 0.5) return "Good";
  if (loss < 1) return "Inaccuracy";
  if (loss < 2) return "Mistake";
  return "Blunder";
}

function moveAccuracyFromWinLoss(winLoss) {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, winLoss)) - 3.1669));
}

function moveExplanation(move, loss, playedBestMove, scoreContext) {
  const moveName = move.san;
  const tactics = analyzeMoveTactics({
    positionFen: scoreContext.positionFen,
    moveUci: scoreContext.moveUci || move.uci,
    alternativeUci: scoreContext.bestMoveUci,
    replyUci: scoreContext.replyBestMoveUci,
    replyPv: scoreContext.replyPv,
    bestPv: scoreContext.bestScore?.pv || [],
    loss,
    winLoss: scoreContext.winLoss ?? null,
    winBefore: scoreContext.winBefore ?? null,
    playedBestMove,
    forcedMate: scoreContext.forcedMate,
    mateIn: scoreContext.mateIn,
    bestLineMateIn: scoreContext.bestLineMateIn,
  });

  return {
    title: `${moveName} — ${tactics.classification.label}`,
    text: tactics.insight,
    emphasis: tactics.emphasis,
    detail: tactics.tip,
    tip: tactics.tip,
    classification: tactics.classification,
  };
}

function moveReviewKey(game, ply) {
  return `${game.id}:${ply}`;
}

function showMoveCoach(explanation) {
  elements.explanationTitle.textContent = explanation.title;
  setCoachCopy(elements.explanationText, elements.explanationDetail, explanation);
}

function appendEmphasizedText(container, text, emphasis) {
  container.replaceChildren();
  if (!emphasis || !text.includes(emphasis)) {
    container.textContent = text;
    return;
  }

  let start = 0;
  let match = text.indexOf(emphasis, start);
  while (match !== -1) {
    container.append(document.createTextNode(text.slice(start, match)));
    const strong = document.createElement("strong");
    strong.textContent = emphasis;
    container.append(strong);
    start = match + emphasis.length;
    match = text.indexOf(emphasis, start);
  }
  container.append(document.createTextNode(text.slice(start)));
}

function setCoachCopy(insightElement, tipElement, explanation) {
  appendEmphasizedText(insightElement, explanation.text, explanation.emphasis);
  tipElement.replaceChildren();
  const label = document.createElement("strong");
  label.textContent = "Tip: ";
  tipElement.append(label, document.createTextNode(explanation.tip));
}

function renderMoveReview(game, ply) {
  const side = elements.moveList.querySelector(`[data-move-ply="${ply}"]`);
  const moveButton = side?.querySelector(".move-button");
  if (!side || !moveButton) return;

  side.querySelector(".move-why-button")?.remove();
  side.querySelector(".move-why-details")?.remove();
  for (const qualityClass of ["best", "excellent", "good", "inaccuracy", "mistake", "miss", "blunder"]) {
    moveButton.classList.remove(`move-${qualityClass}`);
  }

  const review = state.moveReviews.get(moveReviewKey(game, ply));
  if (!review) return;

  if (review.loss >= 0.5) {
    moveButton.classList.add(`move-${review.qualityClass}`);
  }
  moveButton.title = `${review.quality}: ${review.loss.toFixed(2)} pawn loss`;
  if (review.loss < 0.5) return;

  const whyButton = document.createElement("button");
  whyButton.type = "button";
  whyButton.className = "move-why-button";
  whyButton.textContent = "Why?";
  whyButton.setAttribute(
    "aria-label",
    `Explain why ${moveButton.textContent} was ${review.quality.toLowerCase()}`,
  );
  const details = document.createElement("div");
  details.className = "move-why-details";
  const insight = document.createElement("p");
  insight.className = "move-review-insight";
  const tip = document.createElement("p");
  tip.className = "move-review-tip";
  setCoachCopy(insight, tip, review.explanation);
  details.append(insight, tip);
  const reviewKey = moveReviewKey(game, ply);
  details.hidden = state.expandedMoveReview !== reviewKey;
  whyButton.textContent = details.hidden ? "Why?" : "Hide";
  whyButton.addEventListener("click", () => {
    if (state.expandedMoveReview === reviewKey) {
      state.expandedMoveReview = null;
      details.hidden = true;
      whyButton.textContent = "Why?";
      return;
    }
    state.expandedMoveReview = reviewKey;
    showPosition(ply);
    showMoveCoach(review.explanation);
  });
  side.append(whyButton);
  side.append(details);
}

function resetMoveExplanation() {
  elements.explanationTitle.textContent = "Move explanation";
  elements.explanationText.textContent =
    "Select a move to see why Stockfish considers it strong or weak.";
  elements.explanationDetail.textContent =
    "The coach scans for forks, hanging pieces, exchanges, and the engine's best reply. No move data leaves your browser.";
}

function paintEvaluation(score) {
  const clampedScore = Math.max(-500, Math.min(500, score.cp));
  const whiteFraction = 0.5 + clampedScore / 1000;
  const blackPercent = (1 - whiteFraction) * 100;
  elements.evaluationBar.style.background =
    `linear-gradient(to right, #292e2a 0%, #292e2a ${blackPercent}%, ` +
    `#eeece4 ${blackPercent}%, #eeece4 100%)`;
  elements.evaluationMarker.style.left = `${blackPercent}%`;
}

async function analyzePosition(game, ply) {
  const requestId = ++state.analysisRequest;
  const analysisFen = displayedFen(game, ply);
  const variation = state.exploration?.moves.at(-1);
  const previousFen = variation?.previousFen ||
    (ply > 0 ? currentFen(game, ply - 1) : null);
  const playedMove = variation?.move || (ply > 0 ? game.moves[ply - 1] : null);
  resetAnalysis("Analyzing in your browser…");

  try {
    let moveLoss = null;
    if (previousFen && playedMove) {
      const bestScore = await state.engine.analyze(previousFen);
      if (requestId !== state.analysisRequest) return;
      const previousPosition = new Chess(previousFen);
      const moverSign = previousPosition.turn() === "w" ? 1 : -1;
      const bestMove = bestScore.bestMove
        ? previousPosition.move({
            from: bestScore.bestMove.slice(0, 2),
            to: bestScore.bestMove.slice(2, 4),
            promotion: bestScore.bestMove[4],
          })
        : null;
      moveLoss = {
        bestScore,
        moverSign,
        bestMoveSan: bestMove?.san || null,
        bestMoveUci: bestScore.bestMove,
        playedMove,
        pv: bestScore.pv || [],
        positionFen: previousFen,
      };
    }

    const position = new Chess(analysisFen);
    let evaluation;
    let bestMoveUci = null;
    if (position.isCheckmate()) {
      evaluation = {
        cp: position.turn() === "w" ? -100000 : 100000,
        mate: 0,
      };
    } else if (position.isDraw()) {
      evaluation = { cp: 0, mate: null };
    } else {
      evaluation = await state.engine.analyze(analysisFen);
      bestMoveUci = evaluation.bestMove;
    }
    if (requestId !== state.analysisRequest) return;

    elements.whiteScore.textContent = formatScore(
      evaluation,
      true,
      position.isGameOver(),
    );
    elements.blackScore.textContent = formatScore(
      evaluation,
      false,
      position.isGameOver(),
    );
    paintEvaluation(evaluation);
    const previewFen = moveLoss?.bestMoveUci ? previousFen : analysisFen;
    const previewMoveUci = moveLoss?.bestMoveUci || bestMoveUci;
    const bestPosition = new Chess(previewFen);
    state.bestMove = previewMoveUci
      ? {
          from: previewMoveUci.slice(0, 2),
          to: previewMoveUci.slice(2, 4),
          promotion: previewMoveUci[4],
          uci: previewMoveUci,
          positionFen: previewFen,
          color: bestPosition.turn(),
        }
      : null;
    state.showBestMove = false;
  state.showCompare = false;
    state.showCompare = false;
    elements.bestMoveButton.disabled = !state.bestMove;
    elements.bestMoveButton.textContent = "Show best move";
    elements.compareMoveButton.disabled = !state.bestMove;
    elements.compareMoveButton.textContent = "Compare";
    if (state.bestMove) {
      const bestMove = bestPosition.move({
        from: state.bestMove.from,
        to: state.bestMove.to,
        promotion: state.bestMove.promotion,
      });
      state.bestMove.san = bestMove.san;
      const bestLineScore = moveLoss?.bestScore || evaluation;
      const bestLine = bestLineScore.pv || [];
      state.bestMove.pv = bestLine;
      state.bestMove.lineInfo = formatPvLine(previewFen, bestLine.length ? bestLine : [state.bestMove.uci], 5);
      const bestLineTurnSign = state.bestMove.color === "w" ? 1 : -1;
      const bestLineMateIn = bestLineScore.mate !== null &&
        bestLineScore.mate * bestLineTurnSign > 0
        ? Math.abs(bestLineScore.mate)
        : null;
      state.bestMove.explanation = moveExplanation({
        ...bestMove,
        uci: state.bestMove.uci,
      }, 0, true, {
        positionFen: previewFen,
        moveUci: state.bestMove.uci,
        bestMoveUci: state.bestMove.uci,
        bestScore: bestLineScore,
        replyBestMoveUci: bestLine[1],
        replyPv: bestLine.slice(1),
        bestLineMateIn,
      });
      const side = state.bestMove.color === "w" ? "White" : "Black";
      elements.bestMoveText.textContent = moveLoss
        ? `Best move for ${side}: ${bestMove.san} (${state.bestMove.from} → ${state.bestMove.to})`
        : `Stockfish recommends ${bestMove.san} (${state.bestMove.from} → ${state.bestMove.to})`;
    } else {
      elements.bestMoveText.textContent = "No legal moves in this position.";
    }
    state.compareContext = state.bestMove
      ? {
          positionFen: previewFen,
          playedMove: moveLoss?.playedMove || null,
          bestMoveUci: state.bestMove.uci,
          bestPv: state.bestMove.pv || [],
          loss: 0,
          forcedMate: false,
        }
      : null;
    renderBoard(game, ply);
    elements.analysisStatus.textContent = position.isGameOver()
      ? "Game over"
      : "Evaluated locally by Stockfish";

    if (moveLoss === null) {
      setQuality(null);
      state.positionExplanation = state.bestMove?.explanation || {
        title: "Position",
        text: "No best move is available in this position.",
        emphasis: "",
        detail: "Select another position to continue reviewing.",
        tip: "Select another position to continue reviewing.",
      };
      showMoveCoach(state.positionExplanation);
    } else {
      const playedScore = evaluation.cp * moveLoss.moverSign;
      const bestMoveScore = moveLoss.bestScore.cp * moveLoss.moverSign;
      const forcedMate = evaluation.mate !== null &&
        (evaluation.mate === 0
          ? playedScore < 0
          : evaluation.mate * moveLoss.moverSign < 0);
      const loss = forcedMate
        ? 2
        : Math.max(0, (bestMoveScore - playedScore) / 100);
      const winBefore = cpToWinPercent(bestMoveScore);
      const winAfter = forcedMate ? 0 : cpToWinPercent(playedScore);
      const winLoss = Math.max(0, winBefore - winAfter);
      const moveAccuracy = moveLoss.playedMove.uci === moveLoss.bestMoveUci
        ? 100
        : moveAccuracyFromWinLoss(winLoss);
      if (state.compareContext) {
        state.compareContext.loss = loss;
        state.compareContext.forcedMate = forcedMate;
      }
      const explanation = moveExplanation(
        moveLoss.playedMove,
        loss,
        moveLoss.playedMove.uci === moveLoss.bestMoveUci,
        {
          moverSign: moveLoss.moverSign,
          bestScore: moveLoss.bestScore,
          playedScore: evaluation,
          forcedMate,
          winLoss,
          winBefore,
          positionFen: moveLoss.positionFen,
          bestMoveUci: moveLoss.bestMoveUci,
          replyBestMoveUci: evaluation.bestMove,
          replyPv: evaluation.pv,
          mateIn: forcedMate ? Math.abs(evaluation.mate) : null,
        },
      );
      state.positionExplanation = explanation;
      const quality = explanation.classification?.label || moveQuality(loss);
      const qualityClass = explanation.classification?.badgeClass || quality.toLowerCase();
      setQuality(quality, loss, forcedMate ? "Allows a forced mate" : undefined);
      showMoveCoach(explanation);
      const review = {
        loss,
        winLoss,
        accuracy: moveAccuracy,
        eval: evaluation.cp,
        mate: evaluation.mate,
        quality,
        qualityClass,
        explanation,
      };
      state.moveReviews.set(moveReviewKey(game, ply), review);
      renderMoveReview(game, ply);
      renderClassificationSummary(game);
    }
  } catch (error) {
    if (error.name === "AbortError" || requestId !== state.analysisRequest) return;
    elements.analysisStatus.textContent = error.message;
    resetQualityOnError();
    elements.explanationTitle.textContent = "Analysis unavailable";
    elements.explanationText.textContent = error.message;
    elements.explanationDetail.textContent =
      "Check that Stockfish WASM loaded, then select the move again.";
  }
}

function resetQualityOnError() {
  elements.qualityBadge.className = "quality-badge neutral";
  elements.qualityBadge.textContent = "Unavailable";
  elements.qualityMarker.style.left = "0%";
  elements.moveLoss.textContent = "Stockfish could not evaluate this position.";
}

function clearBoardArrows() {
  elements.boardArrows?.replaceChildren();
}

function squareCenter(squareName) {
  const file = "abcdefgh".indexOf(squareName[0]);
  const rank = Number(squareName[1]) - 1;
  const col = state.boardFlipped ? 7 - file : file;
  const row = state.boardFlipped ? rank : 7 - rank;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

function renderBoardArrows(arrows) {
  if (!elements.boardArrows) return;
  elements.boardArrows.replaceChildren();
  if (!arrows?.length) return;

  const svgNs = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(svgNs, "defs");

  arrows.forEach((arrow, index) => {
    const markerId = `arrow-head-${index}`;
    const marker = document.createElementNS(svgNs, "marker");
    marker.setAttribute("id", markerId);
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

  elements.boardArrows.append(defs);

  arrows.forEach((arrow, index) => {
    if (!arrow.from || !arrow.to || arrow.from === arrow.to) return;
    const start = squareCenter(arrow.from);
    const end = squareCenter(arrow.to);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    // Trim start slightly and end before arrowhead so it sits cleanly on the target square
    const x1 = start.x + ux * 16;
    const y1 = start.y + uy * 16;
    const x2 = end.x - ux * 20;
    const y2 = end.y - uy * 20;

    const line = document.createElementNS(svgNs, "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    line.setAttribute("stroke", arrow.color);
    line.setAttribute("stroke-width", String(arrow.width || 14));
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("stroke-opacity", String(arrow.opacity ?? 0.85));
    line.setAttribute("marker-end", `url(#arrow-head-${index})`);
    elements.boardArrows.append(line);
  });
}

function renderBoard(game, ply) {
  const compareMode = state.showCompare && state.compareContext;
  const bestMode = state.showBestMove && state.bestMove;
  const position = new Chess(
    compareMode
      ? state.compareContext.positionFen
      : bestMode
        ? state.bestMove.positionFen
        : displayedFen(game, ply),
  );
  const variationMoves = state.exploration?.moves;
  let lastMove = variationMoves?.length
    ? variationMoves.at(-1).move.uci
    : ply ? game.moves[ply - 1].uci : null;
  if (bestMode) {
    const previewMove = position.move({
      from: state.bestMove.from,
      to: state.bestMove.to,
      promotion: state.bestMove.promotion,
    });
    if (previewMove) lastMove = `${previewMove.from}${previewMove.to}`;
  } else if (compareMode) {
    lastMove = null;
  }
  const [placement] = position.fen().split(" ");
  const turn = position.turn();
  const ranks = placement.split("/");
  elements.board.replaceChildren();

  const grid = ranks.map((rankText) => {
    const cells = [];
    let file = 0;
    for (const char of rankText) {
      if (/\d/.test(char)) {
        for (let empty = 0; empty < Number(char); empty += 1) {
          cells[file] = null;
          file += 1;
        }
        continue;
      }
      cells[file] = char;
      file += 1;
    }
    return cells;
  });

  for (let visualRow = 0; visualRow < 8; visualRow += 1) {
    const actualRow = state.boardFlipped ? 7 - visualRow : visualRow;
    for (let visualCol = 0; visualCol < 8; visualCol += 1) {
      const actualCol = state.boardFlipped ? 7 - visualCol : visualCol;
      appendSquare(visualRow, visualCol, grid[actualRow][actualCol], lastMove);
    }
  }

  if (position.isCheck()) {
    const king = turn === "w" ? "K" : "k";
    const kingPiece = [...elements.board.querySelectorAll(".piece")].find(
      (piece) => piece.dataset.piece === king,
    );
    const kingSquare = kingPiece?.parentElement;
    kingSquare?.classList.add("in-check");
  }
  if (bestMode) {
    for (const square of elements.board.querySelectorAll(".square")) {
      if (square.dataset.square === state.bestMove.from) {
        square.classList.add("best-move-from");
      } else if (square.dataset.square === state.bestMove.to) {
        square.classList.add("best-move-to");
      }
    }
    const lineMoves = state.bestMove.lineInfo?.moves || [];
    const arrows = [
      { from: state.bestMove.from, to: state.bestMove.to, color: "#34d399", width: 15, opacity: 0.9 },
    ];
    if (lineMoves[1]) {
      arrows.push({ from: lineMoves[1].from, to: lineMoves[1].to, color: "#38bdf8", width: 11, opacity: 0.72 });
    }
    if (lineMoves[2]) {
      arrows.push({ from: lineMoves[2].from, to: lineMoves[2].to, color: "#a78bfa", width: 9, opacity: 0.55 });
    }
    renderBoardArrows(arrows);
    return;
  }

  if (compareMode) {
    const arrows = [];
    const played = state.compareContext.playedMove;
    const gmMove = state.compareContext.bestMoveUci;
    const gmFrom = gmMove?.slice(0, 2);
    const gmTo = gmMove?.slice(2, 4);

    if (played && (!gmMove || played.uci !== gmMove)) {
      const playedColor = state.compareContext.loss >= 0.5 ? "#fb7185" : "#fbbf24";
      arrows.push({ from: played.from, to: played.to, color: playedColor, width: 13, opacity: 0.85 });
    }
    if (gmFrom && gmTo) {
      arrows.push({ from: gmFrom, to: gmTo, color: "#34d399", width: 15, opacity: 0.92 });
    }
    const lineMoves = state.bestMove?.lineInfo?.moves || [];
    if (lineMoves[1]) {
      arrows.push({ from: lineMoves[1].from, to: lineMoves[1].to, color: "#a78bfa", width: 10, opacity: 0.65 });
    }
    renderBoardArrows(arrows);
    return;
  }

  clearBoardArrows();

  if (state.selectedSquare) {
    elements.board
      .querySelector(`[data-square="${state.selectedSquare}"]`)
      ?.classList.add("selected-square");
    const targets = position.moves({ square: state.selectedSquare, verbose: true });
    for (const move of targets) {
      const target = elements.board.querySelector(`[data-square="${move.to}"]`);
      target?.classList.add("legal-target");
      if (move.captured || move.flags.includes("e")) {
        target?.classList.add("legal-capture");
      }
    }
  }
}

function parsePgn(pgnText, filename) {
  const starts = [...pgnText.matchAll(/^\[Event\s/mg)].map((match) => match.index);
  const chunks = starts.length > 1
    ? starts.map((start, index) => pgnText.slice(start, starts[index + 1] ?? pgnText.length))
    : [pgnText];
  const games = [];

  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    const chess = new Chess();
    chess.loadPgn(chunk);
    const history = chess.history({ verbose: true });
    const headers = chess.getHeaders();
    const positions = history.length
      ? [history[0].before, ...history.map((move) => move.after)]
      : [headers.FEN || chess.fen()];

    const gameLabel = chunks.length > 1
      ? `${filename} #${games.length + 1}${headers.Date ? ` (${headers.Date})` : ""}`
      : filename;

    games.push({
      id: `${filename}:${games.length}`,
      filename: gameLabel,
      white: headers.White || "White",
      black: headers.Black || "Black",
      whiteElo: Number(headers.WhiteElo) || null,
      blackElo: Number(headers.BlackElo) || null,
      result: headers.Result || "*",
      initialFen: positions[0],
      positions,
      moves: history.map((move) => ({
        san: move.san,
        uci: `${move.from}${move.to}${move.promotion || ""}`,
        fen: move.after,
        check: /[+#]$/.test(move.san),
        checkmate: move.san.endsWith("#"),
        flags: move.flags,
        captured: move.captured,
        promotion: move.promotion,
      })),
    });
  }

  if (!games.length) {
    throw new Error("No chess games were found in this PGN.");
  }
  return games;
}

function appendSquare(visualRow, visualCol, pieceChar, lastMove) {
  const fileChar = state.boardFlipped ? "hgfedcba"[visualCol] : "abcdefgh"[visualCol];
  const rankNum = state.boardFlipped ? visualRow + 1 : 8 - visualRow;
  const squareName = `${fileChar}${rankNum}`;
  const square = document.createElement("button");
  square.type = "button";
  square.className = `square ${(visualRow + visualCol) % 2 ? "dark" : "light"}`;
  square.dataset.square = squareName;
  square.setAttribute(
    "aria-label",
    pieceChar ? `${squareName} ${PIECES[pieceChar]}` : squareName,
  );
  square.setAttribute("aria-pressed", String(state.selectedSquare === squareName));
  square.disabled = state.showBestMove || state.showCompare;
  if (
    lastMove &&
    (lastMove.slice(0, 2) === squareName || lastMove.slice(2, 4) === squareName)
  ) {
    square.classList.add("last-move");
  }
  if (visualCol === 0) {
    const label = document.createElement("span");
    label.className = "rank-label";
    label.textContent = String(rankNum);
    square.append(label);
  }

  if (pieceChar) {
    const piece = createPieceElement(pieceChar);
    piece.draggable = false;
    square.append(piece);
  }
  elements.board.append(square);
}

function attemptMove(from, to) {
  const position = new Chess(displayedFen());
  const move = position.moves({ square: from, verbose: true })
    .find((candidate) => candidate.to === to);
  if (!move) return false;

  if (move.promotion) {
    state.pendingPromotion = { from, to };
    const pieceColor = position.turn();
    const icons = pieceColor === "w"
      ? { q: "♕", r: "♖", b: "♗", n: "♘" }
      : { q: "♛", r: "♜", b: "♝", n: "♞" };
    for (const button of elements.promotionOptions.querySelectorAll("[data-promotion]")) {
      const choice = button.dataset.promotion;
      button.textContent = `${icons[choice]} ${choice.toUpperCase()}`;
    }
    elements.promotionDialog.showModal();
    return true;
  }

  commitMove(from, to);
  return true;
}

function commitMove(from, to, promotion) {
  const game = currentGame();
  const previousFen = displayedFen(game, state.ply);
  const position = new Chess(previousFen);
  const move = position.move({ from, to, promotion });
  if (!move) return;

  const variationMove = {
    san: move.san,
    uci: `${move.from}${move.to}${move.promotion || ""}`,
    fen: move.after,
    check: /[+#]$/.test(move.san),
    checkmate: move.san.endsWith("#"),
    flags: move.flags,
    captured: move.captured,
    promotion: move.promotion,
  };
  state.exploration ||= { basePly: state.ply, moves: [] };
  state.exploration.moves.push({ previousFen, fen: move.after, move: variationMove });
  state.exploration.fen = move.after;
  state.selectedSquare = null;
  state.showBestMove = false;
  state.showCompare = false;
  showMessage(`${move.san} added to a temporary analysis line. The PGN is unchanged.`);
  renderPosition();
}

const CLASSIFICATION_ROWS = [
  { key: "best", label: "Best", badge: "B" },
  { key: "excellent", label: "Excellent", badge: "E" },
  { key: "good", label: "Good", badge: "G" },
  { key: "inaccuracy", label: "Inaccuracy", badge: "I" },
  { key: "mistake", label: "Mistake", badge: "M" },
  { key: "miss", label: "Miss", badge: "?" },
  { key: "blunder", label: "Blunder", badge: "✕" },
];

function estimatePerformance(totalAccuracy, totalLoss, moveCount, playerElo, opponentElo) {
  if (!moveCount) return { accuracy: null, rating: null };
  let accuracy;
  if (totalAccuracy !== null) {
    accuracy = Math.max(0, Math.min(100, Math.round((totalAccuracy / moveCount) * 10) / 10));
  } else {
    const avgWinLoss = Math.min(40, (totalLoss / moveCount) * 10);
    accuracy = Math.max(0, Math.min(100, Math.round(moveAccuracyFromWinLoss(avgWinLoss) * 10) / 10));
  }

  let rating;
  if (playerElo) {
    const baseElo = opponentElo ? (playerElo + opponentElo) / 2 : playerElo;
    const adjusted = baseElo + (accuracy - 75) * 14;
    rating = Math.round(Math.max(400, Math.min(2900, adjusted)) / 50) * 50;
  } else {
    const rawRating = 250 + Math.pow(accuracy / 100, 2.8) * 2350;
    rating = Math.round(Math.max(400, Math.min(2800, rawRating)) / 50) * 50;
  }
  return { accuracy, rating };
}

function renderClassificationSummary(game) {
  if (!elements.classificationSummary || !game) return;
  const whiteCounts = Object.fromEntries(CLASSIFICATION_ROWS.map((r) => [r.key, 0]));
  const blackCounts = Object.fromEntries(CLASSIFICATION_ROWS.map((r) => [r.key, 0]));
  let whiteLoss = 0;
  let whiteAcc = 0;
  let whiteHasAcc = true;
  let whiteMoves = 0;
  let blackLoss = 0;
  let blackAcc = 0;
  let blackHasAcc = true;
  let blackMoves = 0;
  let reviewed = 0;

  for (let ply = 1; ply <= game.moves.length; ply += 1) {
    const review = state.moveReviews.get(moveReviewKey(game, ply));
    if (!review) continue;
    reviewed += 1;
    const rawKey = String(review.qualityClass || "").toLowerCase();
    const key = rawKey in whiteCounts ? rawKey : "good";
    const cappedLoss = Math.min(Math.max(0, Number(review.loss) || 0), 4);
    const hasAcc = Number.isFinite(review.accuracy);
    if (ply % 2 === 1) {
      whiteCounts[key] += 1;
      whiteLoss += cappedLoss;
      if (hasAcc) whiteAcc += review.accuracy;
      else whiteHasAcc = false;
      whiteMoves += 1;
    } else {
      blackCounts[key] += 1;
      blackLoss += cappedLoss;
      if (hasAcc) blackAcc += review.accuracy;
      else blackHasAcc = false;
      blackMoves += 1;
    }
  }

  const whitePerf = estimatePerformance(
    whiteMoves && whiteHasAcc ? whiteAcc : null,
    whiteLoss,
    whiteMoves,
    game.whiteElo || null,
    game.blackElo || null,
  );
  const blackPerf = estimatePerformance(
    blackMoves && blackHasAcc ? blackAcc : null,
    blackLoss,
    blackMoves,
    game.blackElo || null,
    game.whiteElo || null,
  );

  if (elements.summaryWhiteRating) {
    elements.summaryWhiteRating.textContent = whitePerf.rating !== null ? String(whitePerf.rating) : "—";
  }
  if (elements.summaryBlackRating) {
    elements.summaryBlackRating.textContent = blackPerf.rating !== null ? String(blackPerf.rating) : "—";
  }
  if (elements.summaryWhiteAccuracy) {
    elements.summaryWhiteAccuracy.textContent = whitePerf.accuracy !== null ? `${whitePerf.accuracy.toFixed(1)}%` : "—";
  }
  if (elements.summaryBlackAccuracy) {
    elements.summaryBlackAccuracy.textContent = blackPerf.accuracy !== null ? `${blackPerf.accuracy.toFixed(1)}%` : "—";
  }

  if (elements.summaryWhiteName) {
    elements.summaryWhiteName.textContent = game.white || "White";
  }
  if (elements.summaryBlackName) {
    elements.summaryBlackName.textContent = game.black || "Black";
  }
  if (elements.classificationReviewedCount) {
    elements.classificationReviewedCount.textContent = `${reviewed} / ${game.moves.length} reviewed`;
  }

  elements.classificationSummary.replaceChildren();
  for (const row of CLASSIFICATION_ROWS) {
    const rowEl = document.createElement("div");
    rowEl.className = "classification-row";

    const whiteEl = document.createElement("span");
    whiteEl.className = `classification-count ${whiteCounts[row.key] ? row.key : "zero"}`;
    whiteEl.textContent = String(whiteCounts[row.key]);

    const labelEl = document.createElement("span");
    labelEl.className = "classification-label";
    const icon = document.createElement("span");
    icon.className = `classification-icon ${row.key}`;
    icon.textContent = row.badge;
    const text = document.createTextNode(row.label);
    labelEl.append(icon, text);

    const blackEl = document.createElement("span");
    blackEl.className = `classification-count ${blackCounts[row.key] ? row.key : "zero"}`;
    blackEl.textContent = String(blackCounts[row.key]);

    rowEl.append(whiteEl, labelEl, blackEl);
    elements.classificationSummary.append(rowEl);
  }
}

function renderMoveList(game) {
  renderClassificationSummary(game);
  elements.moveList.replaceChildren();
  elements.moveCount.textContent = `${game.moves.length} ${game.moves.length === 1 ? "ply" : "plies"}`;

  for (let index = 0; index < game.moves.length; index += 2) {
    const row = document.createElement("div");
    row.className = "move-row";

    const number = document.createElement("span");
    number.className = "move-number";
    number.textContent = `${Math.floor(index / 2) + 1}.`;
    row.append(number);

    for (let offset = 0; offset < 2; offset += 1) {
      const moveIndex = index + offset;
      const move = game.moves[moveIndex];
      const side = document.createElement("div");
      side.className = "move-side";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "move-button";
      if (move) {
        side.dataset.movePly = String(moveIndex + 1);
        button.textContent = move.san;
        button.setAttribute(
          "aria-label",
          `${offset === 0 ? "White" : "Black"} move ${Math.floor(index / 2) + 1}: ${move.san}`,
        );
        if (state.ply === moveIndex + 1) button.classList.add("selected");
        button.addEventListener("click", () => showPosition(moveIndex + 1));

        side.append(button);
        const review = state.moveReviews.get(moveReviewKey(game, moveIndex + 1));
        if (review) {
          let evalText = "—";
          if (review.mate !== null && review.mate !== undefined) {
            evalText = `${review.mate >= 0 ? "+" : "-"}M${Math.abs(review.mate)}`;
          } else if (Number.isFinite(review.eval)) {
            const val = review.eval / 100;
            evalText = `${val >= 0 ? "+" : ""}${val.toFixed(1)}`;
          }
          const evalSpan = document.createElement("span");
          evalSpan.className = "move-eval";
          evalSpan.textContent = evalText;
          evalSpan.title = `Evaluation after ${move.san}`;

          const qualitySpan = document.createElement("span");
          qualitySpan.className = `move-quality ${review.qualityClass}`;
          qualitySpan.textContent = review.quality.charAt(0);
          qualitySpan.title = `${review.quality} (${review.loss.toFixed(2)} pawn loss)`;
          side.append(qualitySpan);
          side.append(evalSpan);
        }

        row.append(side);
      } else {
        button.classList.add("empty");
        button.disabled = true;
        side.append(button);
        row.append(side);
      }
    }
    elements.moveList.append(row);
    for (let offset = 0; offset < 2; offset += 1) {
      if (game.moves[index + offset]) {
        renderMoveReview(game, index + offset + 1);
      }
    }
  }

  const selectedMove = elements.moveList.querySelector(".move-button.selected");
  if (selectedMove) {
    const listBounds = elements.moveList.getBoundingClientRect();
    const moveBounds = selectedMove.getBoundingClientRect();
    if (moveBounds.top < listBounds.top) {
      elements.moveList.scrollTop -= listBounds.top - moveBounds.top;
    } else if (moveBounds.bottom > listBounds.bottom) {
      elements.moveList.scrollTop += moveBounds.bottom - listBounds.bottom;
    }
  }
}

function renderPosition() {
  const game = currentGame();
  if (!game) return;

  state.ply = Math.max(0, Math.min(state.ply, game.moves.length));
  state.selectedSquare = null;
  state.showBestMove = false;
  state.showCompare = false;
  elements.whitePlayer.textContent = game.white;
  elements.blackPlayer.textContent = game.black;
  elements.whitePlayer.title = game.white;
  elements.blackPlayer.title = game.black;
  elements.moveIndicator.textContent = state.exploration
    ? `Analysis line: ${state.exploration.moves.map(({ move }) => move.san).join(" ")}`
    : state.ply
      ? `After ${Math.ceil(state.ply / 2)}${state.ply % 2 ? "." : "..."} ${game.moves[state.ply - 1].san}`
      : "Starting position";
  renderBoard(game, state.ply);
  renderMoveList(game);

  document.querySelector("#start-button").disabled = state.ply === 0;
  document.querySelector("#previous-button").disabled = state.ply === 0;
  document.querySelector("#next-button").disabled = state.ply === game.moves.length;
  document.querySelector("#end-button").disabled = state.ply === game.moves.length;
  resetMoveExplanation();
  analyzePosition(game, state.ply);
}

function flipBoard() {
  if (!currentGame()) return;
  state.boardFlipped = !state.boardFlipped;
  if (elements.flipButton) {
    elements.flipButton.setAttribute("aria-pressed", String(state.boardFlipped));
  }
  const filesShell = document.querySelector(".board-files");
  if (filesShell) {
    filesShell.replaceChildren();
    const files = state.boardFlipped ? "hgfedcba" : "abcdefgh";
    for (const file of files) {
      const label = document.createElement("span");
      label.textContent = file;
      filesShell.append(label);
    }
  }
  renderBoard(currentGame(), state.ply);
}

function showPosition(ply) {
  state.exploration = null;
  state.ply = ply;
  renderPosition();
}

function selectGame(index) {
  state.gameIndex = index;
  state.ply = 0;
  state.exploration = null;
  renderPosition();
}

function renderGameSelector() {
  elements.gameSelect.replaceChildren();
  state.games.forEach((game, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${game.filename} · ${game.white} vs ${game.black}`;
    elements.gameSelect.append(option);
  });
  elements.gameSelect.value = String(state.gameIndex);
}

function loadGames(games, message) {
  state.games = games;
  state.gameIndex = 0;
  state.ply = 0;
  state.exploration = null;
  renderGameSelector();
  if (games.length) {
    showMessage(message || "");
    renderPosition();
  }
}

async function loadPgnFile(file) {
  showMessage("");
  if (!file.name.toLowerCase().endsWith(".pgn")) {
    showMessage("Please choose a file with the .pgn extension.");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showMessage("PGN files must be smaller than 5 MB.");
    return;
  }

  try {
    loadPgnText(await file.text(), file.name);
  } catch (error) {
    showMessage(error.message);
  } finally {
    elements.fileInput.value = "";
  }
}

function getPgnSourceUrl(gameUrl) {
  let url;
  try {
    url = new URL(gameUrl);
  } catch {
    throw new Error("Enter a complete game URL, including https://.");
  }
  if (url.protocol !== "https:") {
    throw new Error("For safety, game links must use HTTPS.");
  }

  const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  if (hostname === "lichess.org") {
    const gameId = url.pathname
      .split("/")
      .filter(Boolean)
      .find((segment) => /^[a-z\d]{8}$/i.test(segment));
    if (!gameId) {
      throw new Error("That does not look like a Lichess game link.");
    }
    return `https://lichess.org/api/game/export/${gameId}?clocks=false&evals=false`;
  }

  return url.href;
}

function isChessComGameLink(gameUrl) {
  try {
    const url = new URL(gameUrl);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    return hostname === "chess.com" && /^\/game(?:\/|$)/.test(url.pathname);
  } catch {
    return false;
  }
}

async function readLimitedResponse(response) {
  const maxBytes = 5 * 1024 * 1024;
  const contentLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error("PGN links must return less than 5 MB.");
  }
  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new Error("PGN links must return less than 5 MB.");
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new Error("PGN links must return less than 5 MB.");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function loadPgnText(pgnText, sourceName) {
  const games = parsePgn(pgnText, sourceName);
  loadGames(games, `Loaded ${games.length} game${games.length === 1 ? "" : "s"} from ${sourceName}.`);
}

elements.fenForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const fen = elements.fenInput.value.trim();
  try {
    const position = new Chess(fen);
    const headers = position.getHeaders();
    const game = {
      id: `fen:${Date.now()}`,
      filename: "Pasted FEN",
      white: headers.White && headers.White !== "?" ? headers.White : "White",
      black: headers.Black && headers.Black !== "?" ? headers.Black : "Black",
      result: "*",
      initialFen: position.fen(),
      positions: [position.fen()],
      moves: [],
    };
    loadGames([game], "Loaded FEN position. The move history starts from this position.");
  } catch {
    showMessage("That FEN is invalid. Paste all six fields of a standard chess FEN.");
  }
});

async function loadGameLink(gameUrl) {
  elements.gameLinkButton.disabled = true;
  showMessage("Fetching game…");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const sourceUrl = getPgnSourceUrl(gameUrl);
    const response = await fetch(sourceUrl, {
      headers: { Accept: "application/x-chess-pgn, text/plain;q=0.9" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`The game link returned HTTP ${response.status}.`);
    }
    const pgnText = await readLimitedResponse(response);
    loadPgnText(pgnText, "game link");
  } catch (error) {
    if (error.name === "AbortError") {
      showMessage("The game link took too long to respond. Try again or upload the PGN file.");
    } else if (error instanceof TypeError) {
      showMessage(isChessComGameLink(gameUrl)
        ? "Chess.com game links cannot be imported directly by this static app. Download the game's PGN from Chess.com, then use Open PGN."
        : "This site blocks browser access to its game data (CORS). Try a direct PGN download link or upload the PGN file.");
    } else {
      showMessage(error.message);
    }
  } finally {
    clearTimeout(timeout);
    elements.gameLinkButton.disabled = false;
  }
}

elements.gameLinkForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void loadGameLink(elements.gameLinkInput.value.trim());
});

elements.chesscomForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const username = elements.chesscomUsername.value.trim();
  if (username) void loadChessComGames(username);
});

function formatGameDetails(game, targetUser) {
  const normTarget = (targetUser || "").toLowerCase();
  const whiteUser = (typeof game.white === "string" ? game.white : game.white?.username || "").toLowerCase();
  const isWhite = whiteUser === normTarget;
  const userSide = isWhite ? game.white : game.black;
  const oppSide = isWhite ? game.black : game.white;

  const userObj = typeof userSide === "string" ? { username: userSide } : (userSide || {});
  const oppObj = typeof oppSide === "string" ? { username: oppSide } : (oppSide || {});

  let outcome = "DRAW";
  let badgeClass = "draw";
  let reason = "Draw";

  if (userObj.result === "win") {
    outcome = "WIN";
    badgeClass = "win";
    reason = oppObj.result ? `Won (${oppObj.result})` : "Won";
  } else if (oppObj.result === "win") {
    outcome = "LOSS";
    badgeClass = "loss";
    reason = userObj.result ? `Lost (${userObj.result})` : "Lost";
  } else if (userObj.result) {
    reason = `Draw (${userObj.result})`;
  }

  const timeClass = game.timeClass || game.time_class || "Chess";
  const tc = String(game.timeControl || game.time_control || "");
  let tcFormatted = tc;
  if (/^\d+$/.test(tc)) {
    const mins = Math.floor(Number(tc) / 60);
    tcFormatted = mins ? `${mins} min` : `${tc}s`;
  } else if (/^(\d+)\+(\d+)$/.test(tc)) {
    const [, s, inc] = tc.match(/^(\d+)\+(\d+)$/);
    tcFormatted = `${Math.floor(Number(s) / 60)}+${inc}`;
  }

  let dateStr = "";
  if (game.endTime) {
    dateStr = new Date(game.endTime * 1000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  const modeIcon = {
    blitz: "⚡",
    bullet: "🚅",
    rapid: "⏱",
    daily: "📅",
  }[timeClass.toLowerCase()] || "♟";

  return {
    isWhite,
    userSide: userObj,
    oppSide: oppObj,
    outcome,
    badgeClass,
    reason,
    timeClass,
    tcFormatted,
    dateStr,
    modeIcon,
  };
}

function renderGamesMenuList() {
  if (!elements.gamesMenuList) return;
  elements.gamesMenuList.replaceChildren();

  const query = state.gameSearchQuery;
  const filter = state.activeGameFilter;

  const filtered = state.fetchedGames.filter((game) => {
    const details = formatGameDetails(game, state.fetchedUsername);
    if (filter === "win" && details.outcome !== "WIN") return false;
    if (filter === "loss" && details.outcome !== "LOSS") return false;
    if (filter === "draw" && details.outcome !== "DRAW") return false;
    if (query) {
      const opp = (details.oppSide.username || "").toLowerCase();
      if (!opp.includes(query)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    const emptyDiv = document.createElement("div");
    emptyDiv.className = "games-menu-empty";
    emptyDiv.textContent = state.fetchedGames.length
      ? "No games matched your search filter."
      : "No games found.";
    elements.gamesMenuList.append(emptyDiv);
    return;
  }

  filtered.forEach((game) => {
    const details = formatGameDetails(game, state.fetchedUsername);
    const originalIndex = state.fetchedGames.indexOf(game);

    const card = document.createElement("div");
    card.className = "game-card";
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    card.setAttribute(
      "aria-label",
      `Game ${originalIndex + 1}: ${details.outcome} vs ${details.oppSide.username}`,
    );

    const leftDiv = document.createElement("div");
    leftDiv.className = "game-card-left";
    const modeSpan = document.createElement("span");
    modeSpan.className = "game-card-mode";
    modeSpan.textContent = `${details.modeIcon} ${details.timeClass}${details.tcFormatted ? ` · ${details.tcFormatted}` : ""}`;
    const dateSpan = document.createElement("span");
    dateSpan.className = "game-card-date";
    dateSpan.textContent = details.dateStr || `Game #${originalIndex + 1}`;
    leftDiv.append(modeSpan, dateSpan);

    const centerDiv = document.createElement("div");
    centerDiv.className = "game-card-center";

    const whiteLine = document.createElement("div");
    whiteLine.className = `game-player-line ${details.isWhite ? "is-user" : ""}`;
    const whitePiece = document.createElement("span");
    whitePiece.className = "player-piece white-piece";
    whitePiece.textContent = "♔";
    const whiteName = document.createElement("span");
    const whiteUser = typeof game.white === "string" ? game.white : game.white?.username || "White";
    const whiteRating = typeof game.white === "object" && game.white?.rating ? ` (${game.white.rating})` : "";
    whiteName.textContent = `${whiteUser}${whiteRating}`;
    whiteLine.append(whitePiece, whiteName);

    const blackLine = document.createElement("div");
    blackLine.className = `game-player-line ${!details.isWhite ? "is-user" : ""}`;
    const blackPiece = document.createElement("span");
    blackPiece.className = "player-piece black-piece";
    blackPiece.textContent = "♚";
    const blackName = document.createElement("span");
    const blackUser = typeof game.black === "string" ? game.black : game.black?.username || "Black";
    const blackRating = typeof game.black === "object" && game.black?.rating ? ` (${game.black.rating})` : "";
    blackName.textContent = `${blackUser}${blackRating}`;
    blackLine.append(blackPiece, blackName);

    centerDiv.append(whiteLine, blackLine);

    const rightDiv = document.createElement("div");
    rightDiv.className = "game-card-right";

    const resultDiv = document.createElement("div");
    resultDiv.className = "game-card-result";
    const badge = document.createElement("span");
    badge.className = `game-result-badge ${details.badgeClass}`;
    badge.textContent = details.outcome;
    const reasonSpan = document.createElement("span");
    reasonSpan.className = "game-result-reason";
    reasonSpan.textContent = details.reason;
    resultDiv.append(badge, reasonSpan);

    const analyzeBtn = document.createElement("button");
    analyzeBtn.type = "button";
    analyzeBtn.className = "game-card-analyze-btn";
    analyzeBtn.textContent = "Analyze →";

    rightDiv.append(resultDiv, analyzeBtn);
    card.append(leftDiv, centerDiv, rightDiv);

    const handleSelect = (e) => {
      e.stopPropagation();
      loadSingleGameFromMenu(game, originalIndex);
    };

    card.addEventListener("click", handleSelect);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSelect(e);
      }
    });

    elements.gamesMenuList.append(card);
  });
}

function loadSingleGameFromMenu(game, index) {
  if (!game || !game.pgn) return;
  const details = formatGameDetails(game, state.fetchedUsername);
  const oppName = details.oppSide?.username || "Opponent";
  const label = `Chess.com vs ${oppName} (${details.outcome})`;

  loadPgnText(game.pgn, label);
  elements.gamesMenuDialog?.close();

  const msg = `Analyzing game #${index + 1} vs ${oppName} (${details.outcome}). Use controls below to navigate moves.`;
  if (elements.chesscomStatus) {
    elements.chesscomStatus.textContent = `✓ ${msg}`;
    elements.chesscomStatus.style.color = "#7cd88e";
  }
  showMessage(msg);
}

function loadAllGamesFromMenu() {
  if (!state.fetchedGames || !state.fetchedGames.length) return;
  const combinedPgn = state.fetchedGames
    .map((g) => g.pgn?.trim())
    .filter(Boolean)
    .join("\n\n");
  if (!combinedPgn) return;

  loadPgnText(combinedPgn, `Chess.com`);
  elements.gamesMenuDialog?.close();

  const msg = `Loaded all ${state.fetchedGames.length} games into the dropdown selector above.`;
  if (elements.chesscomStatus) {
    elements.chesscomStatus.textContent = `✓ ${msg}`;
    elements.chesscomStatus.style.color = "#7cd88e";
  }
  showMessage(msg);
}

function openGamesMenu() {
  if (!elements.gamesMenuDialog) return;
  if (elements.gamesMenuTitle) {
    elements.gamesMenuTitle.textContent = state.fetchedUsername
      ? `Recent games for ${state.fetchedUsername}`
      : "Select a game to analyze";
  }
  if (elements.gamesMenuSubtitle) {
    elements.gamesMenuSubtitle.textContent = state.fetchedGames.length
      ? `${state.fetchedGames.length} recent games found. Click any game to start analyzing.`
      : "No fetched games available.";
  }
  state.gameSearchQuery = "";
  if (elements.gamesFilterSearch) elements.gamesFilterSearch.value = "";
  state.activeGameFilter = "all";
  elements.filterChips?.forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.filter === "all");
  });

  renderGamesMenuList();
  elements.gamesMenuDialog.showModal();
}

async function fetchChessComGamesClient(username) {
  const cleanUsername = username.trim().toLowerCase();

  // 1. Try local or Vercel API endpoint (/api/chesscom)
  try {
    const apiRes = await fetch(`/api/chesscom?username=${encodeURIComponent(cleanUsername)}`);
    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data.games && data.games.length) {
        return {
          games: data.games,
          combinedPgn: data.combinedPgn,
          count: data.count || data.games.length,
        };
      }
    } else if (apiRes.status === 404) {
      const data = await apiRes.json().catch(() => null);
      if (data?.error && data.error.includes("user")) {
        throw new Error(data.error);
      }
    } else {
      const data = await apiRes.json().catch(() => null);
      if (data?.error) throw new Error(data.error);
    }
  } catch (err) {
    if (err.message && (err.message.includes("user") || err.message.includes("spelling"))) {
      throw err;
    }
  }

  // 2. Direct browser fetch to Chess.com PubAPI archives (fallback for static hosting)
  async function doFetch(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 404) throw new Error(`Chess.com user "${username}" was not found.`);
        throw new Error(`Chess.com API returned HTTP ${res.status}.`);
      }
      return await res.json();
    } catch (err) {
      if (err.message && err.message.includes("not found")) throw err;
      const proxyUrl = `https://corsproxy.io/?url=${encodeURIComponent(url)}`;
      const proxyRes = await fetch(proxyUrl);
      if (!proxyRes.ok) throw new Error("Could not connect to Chess.com API. Please check your connection.");
      return await proxyRes.json();
    }
  }

  const archivesUrl = `https://api.chess.com/pub/player/${encodeURIComponent(cleanUsername)}/games/archives`;
  const archivesData = await doFetch(archivesUrl);
  const archives = archivesData.archives || [];
  if (!archives.length) {
    throw new Error(`No completed games found for "${username}".`);
  }

  const latestArchiveUrl = archives[archives.length - 1];
  const gamesData = await doFetch(latestArchiveUrl);
  let rawGames = (gamesData.games || []).filter((g) => g.pgn && g.pgn.trim());

  if (rawGames.length < 10 && archives.length > 1) {
    try {
      const prevData = await doFetch(archives[archives.length - 2]);
      const prevGames = (prevData.games || []).filter((g) => g.pgn && g.pgn.trim());
      rawGames = [...prevGames, ...rawGames];
    } catch {
      // ignore
    }
  }

  if (!rawGames.length) {
    throw new Error(`No games with PGN data found for "${username}".`);
  }

  rawGames.reverse();
  const recentGames = rawGames.slice(0, 30).map((g) => ({
    url: g.url,
    pgn: g.pgn,
    white: {
      username: g.white?.username || "White",
      rating: g.white?.rating ?? null,
      result: g.white?.result || "",
    },
    black: {
      username: g.black?.username || "Black",
      rating: g.black?.rating ?? null,
      result: g.black?.result || "",
    },
    timeControl: g.time_control,
    timeClass: g.time_class,
    endTime: g.end_time,
    rated: g.rated,
  }));

  const combinedPgn = recentGames.map((g) => g.pgn.trim()).join("\n\n");
  return { games: recentGames, combinedPgn, count: recentGames.length };
}

async function loadChessComGames(username) {
  const cleanUsername = username.trim();
  if (!cleanUsername) return;

  if (elements.chesscomButton) {
    elements.chesscomButton.disabled = true;
    elements.chesscomButton.textContent = "Fetching…";
  }
  if (elements.chesscomStatus) {
    elements.chesscomStatus.textContent = `Fetching games for ${cleanUsername} from Chess.com…`;
    elements.chesscomStatus.style.color = "";
  }
  showMessage(`Fetching games for ${cleanUsername}…`);

  try {
    const result = await fetchChessComGamesClient(cleanUsername);
    state.fetchedGames = result.games;
    state.fetchedUsername = cleanUsername;

    if (elements.openGamesMenuBtn) {
      elements.openGamesMenuBtn.style.display = "";
      elements.openGamesMenuBtn.textContent = `Browse Games (${result.games.length})`;
    }

    const readyMsg = `Found ${result.games.length} games for ${cleanUsername}. Select a game to analyze in the menu.`;
    if (elements.chesscomStatus) {
      elements.chesscomStatus.textContent = `✓ ${readyMsg}`;
      elements.chesscomStatus.style.color = "#7cd88e";
    }
    showMessage(readyMsg);

    // Open game selection menu so user can select before loading
    openGamesMenu();
  } catch (error) {
    const errorMsg = error.message || "Failed to fetch games from Chess.com.";
    if (elements.chesscomStatus) {
      elements.chesscomStatus.textContent = `⚠ ${errorMsg}`;
      elements.chesscomStatus.style.color = "#f0ad8e";
    }
    showMessage(errorMsg);
  } finally {
    if (elements.chesscomButton) {
      elements.chesscomButton.disabled = false;
      elements.chesscomButton.textContent = "Fetch Games";
    }
  }
}

document.querySelector("#start-button").addEventListener("click", () => showPosition(0));
document.querySelector("#previous-button").addEventListener("click", () => showPosition(state.ply - 1));
document.querySelector("#next-button").addEventListener("click", () => showPosition(state.ply + 1));
async function evaluateFenForReview(fen) {
  const position = new Chess(fen);
  if (position.isCheckmate()) {
    return {
      cp: position.turn() === "w" ? -100000 : 100000,
      mate: 0,
      bestMove: null,
      pv: [],
    };
  }
  if (position.isDraw()) {
    return { cp: 0, mate: null, bestMove: null, pv: [] };
  }
  return state.engine.analyze(fen);
}

async function reviewEntireGame(game) {
  if (!game?.moves?.length) return;
  const finalPly = game.moves.length;
  state.exploration = null;
  state.selectedSquare = null;
  state.showBestMove = false;
  state.showCompare = false;
  state.ply = finalPly;
  elements.moveIndicator.textContent =
    `After ${Math.ceil(finalPly / 2)}${finalPly % 2 ? "." : "..."} ${game.moves[finalPly - 1].san}`;
  renderBoard(game, finalPly);
  renderMoveList(game);
  document.querySelector("#start-button").disabled = false;
  document.querySelector("#previous-button").disabled = false;
  document.querySelector("#next-button").disabled = true;
  document.querySelector("#end-button").disabled = true;
  resetAnalysis(`Reviewing game… (0 / ${finalPly})`);

  const requestId = ++state.analysisRequest;
  elements.analysisStatus.textContent = `Reviewing game… (0 / ${finalPly})`;

  try {
    let previousScore = null;
    for (let ply = 1; ply <= finalPly; ply += 1) {
      if (requestId !== state.analysisRequest) return;
      const key = moveReviewKey(game, ply);
      if (state.moveReviews.has(key)) {
        previousScore = null;
        continue;
      }

      const previousFen = currentFen(game, ply - 1);
      const currentPosFen = currentFen(game, ply);
      const playedMove = game.moves[ply - 1];

      const bestScore = previousScore || await evaluateFenForReview(previousFen);
      if (requestId !== state.analysisRequest) return;
      const evaluation = await evaluateFenForReview(currentPosFen);
      if (requestId !== state.analysisRequest) return;
      previousScore = evaluation;

      const moverSign = new Chess(previousFen).turn() === "w" ? 1 : -1;
      const playedScore = evaluation.cp * moverSign;
      const bestMoveScore = bestScore.cp * moverSign;
      const forcedMate = evaluation.mate !== null &&
        (evaluation.mate === 0
          ? playedScore < 0
          : evaluation.mate * moverSign < 0);
      const loss = forcedMate
        ? 2
        : Math.max(0, (bestMoveScore - playedScore) / 100);
      const winBefore = cpToWinPercent(bestMoveScore);
      const winAfter = forcedMate ? 0 : cpToWinPercent(playedScore);
      const winLoss = Math.max(0, winBefore - winAfter);
      const moveAccuracy = playedMove.uci === bestScore.bestMove
        ? 100
        : moveAccuracyFromWinLoss(winLoss);

      const explanation = moveExplanation(
        playedMove,
        loss,
        playedMove.uci === bestScore.bestMove,
        {
          moverSign,
          bestScore,
          playedScore: evaluation,
          forcedMate,
          winLoss,
          winBefore,
          positionFen: previousFen,
          bestMoveUci: bestScore.bestMove,
          replyBestMoveUci: evaluation.bestMove,
          replyPv: evaluation.pv,
          mateIn: forcedMate ? Math.abs(evaluation.mate) : null,
        },
      );

      const quality = explanation.classification?.label || moveQuality(loss);
      const qualityClass = explanation.classification?.badgeClass || quality.toLowerCase();
      state.moveReviews.set(key, {
        loss,
        winLoss,
        accuracy: moveAccuracy,
        eval: evaluation.cp,
        mate: evaluation.mate,
        quality,
        qualityClass,
        explanation,
      });

      renderMoveReview(game, ply);
      renderClassificationSummary(game);
      elements.analysisStatus.textContent = `Reviewing game… (${ply} / ${finalPly})`;

      if (ply === finalPly) {
        const finalPos = new Chess(currentPosFen);
        elements.whiteScore.textContent = formatScore(evaluation, true, finalPos.isGameOver());
        elements.blackScore.textContent = formatScore(evaluation, false, finalPos.isGameOver());
        paintEvaluation(evaluation);
        state.positionExplanation = explanation;
        setQuality(quality, loss, forcedMate ? "Allows a forced mate" : undefined);
        showMoveCoach(explanation);
      }
    }

    if (requestId === state.analysisRequest) {
      elements.analysisStatus.textContent = `Full game reviewed (${finalPly} moves)`;
    }
  } catch (error) {
    if (error.name === "AbortError" || requestId !== state.analysisRequest) return;
    elements.analysisStatus.textContent = error.message;
  }
}

document.querySelector("#end-button").addEventListener("click", () => {
  reviewEntireGame(currentGame());
});
document.querySelector("#flip-button").addEventListener("click", flipBoard);
function applyCompareView() {
  if (!state.compareContext) return;
  const gmKey = elements.compareGmSelect?.value || "magnus";
  const comparison = compareWithGrandmaster({
    ...state.compareContext,
    gmKey,
  });
  elements.compareMoveButton.textContent = "Exit compare";
  elements.bestMoveText.textContent = comparison.lineText
    ? `${comparison.gmShortName}'s line: ${comparison.lineText}`
    : `Comparing with ${comparison.gmName}: ${comparison.gmSan}`;
  showMoveCoach(comparison);
  renderBoard(currentGame(), state.ply);
}

elements.bestMoveButton.addEventListener("click", () => {
  state.showCompare = false;
  elements.compareMoveButton.textContent = "Compare";
  state.showBestMove = !state.showBestMove;
  elements.bestMoveButton.textContent = state.showBestMove
    ? "Return to position"
    : "Show best move";
  const bestLineText = state.bestMove.lineInfo?.text
    ? ` • Line: ${state.bestMove.lineInfo.text}`
    : "";
  elements.bestMoveText.textContent = state.showBestMove
    ? `Previewing ${state.bestMove.color === "w" ? "White's" : "Black's"} best move: ${state.bestMove.san}${bestLineText}`
    : `${state.bestMove.positionFen !== displayedFen()
      ? `Best move for ${state.bestMove.color === "w" ? "White" : "Black"}`
      : "Stockfish recommends"} ${state.bestMove.san} (${state.bestMove.from} → ${state.bestMove.to})`;
  showMoveCoach(
    state.showBestMove
      ? state.bestMove.explanation
      : state.positionExplanation || state.bestMove.explanation,
  );
  renderBoard(currentGame(), state.ply);
});

elements.compareMoveButton.addEventListener("click", () => {
  if (!state.compareContext) return;
  state.showBestMove = false;
  elements.bestMoveButton.textContent = "Show best move";
  state.showCompare = !state.showCompare;
  if (state.showCompare) {
    applyCompareView();
  } else {
    elements.compareMoveButton.textContent = "Compare";
    elements.bestMoveText.textContent = state.bestMove
      ? `Best move: ${state.bestMove.san} (${state.bestMove.from} → ${state.bestMove.to})`
      : "Analyzing position…";
    showMoveCoach(state.positionExplanation || state.bestMove?.explanation);
    renderBoard(currentGame(), state.ply);
  }
});

elements.compareGmSelect?.addEventListener("change", () => {
  if (state.showCompare) {
    applyCompareView();
  }
});
elements.toggleMovesButton.addEventListener("click", () => {
  const expanded = elements.toggleMovesButton.getAttribute("aria-expanded") === "true";
  elements.toggleMovesButton.setAttribute("aria-expanded", String(!expanded));
  elements.toggleMovesButton.textContent = expanded ? "Show moves" : "Hide moves";
  elements.moveContent.hidden = expanded;
});
elements.board.addEventListener("click", (event) => {
  if (state.suppressBoardClick) {
    state.suppressBoardClick = false;
    return;
  }
  const square = event.target.closest(".square");
  if (!square || state.showBestMove || state.showCompare) return;

  const squareName = square.dataset.square;
  const position = new Chess(displayedFen());
  if (state.selectedSquare && attemptMove(state.selectedSquare, squareName)) {
    state.selectedSquare = null;
    renderBoard(currentGame(), state.ply);
    return;
  }

  const piece = position.get(squareName);
  if (piece && piece.color === position.turn()) {
    state.selectedSquare = squareName;
  } else if (state.selectedSquare === squareName) {
    state.selectedSquare = null;
  } else {
    state.selectedSquare = null;
  }

  renderBoard(currentGame(), state.ply);
});
elements.board.addEventListener("pointerdown", (event) => {
  const piece = event.target.closest(".piece");
  const square = piece?.closest(".square");
  if (!square || state.showBestMove || state.showCompare) return;
  const chess = new Chess(displayedFen());
  const selectedPiece = chess.get(square.dataset.square);
  if (!selectedPiece || selectedPiece.color !== chess.turn()) return;
  state.pointerSource = square.dataset.square;
  state.pointerId = event.pointerId;
});
elements.board.addEventListener("pointerup", (event) => {
  if (event.pointerId !== state.pointerId || !state.pointerSource) return;
  const from = state.pointerSource;
  state.pointerSource = null;
  state.pointerId = null;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".square");
  if (!target || target.dataset.square === from) return;

  state.suppressBoardClick = true;
  setTimeout(() => {
    state.suppressBoardClick = false;
  }, 0);
  state.selectedSquare = null;
  if (attemptMove(from, target.dataset.square)) {
    return;
  }
  state.selectedSquare = from;
  renderBoard(currentGame(), state.ply);
});
elements.board.addEventListener("pointercancel", () => {
  state.pointerSource = null;
  state.pointerId = null;
});
elements.promotionOptions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-promotion]");
  if (!button || !state.pendingPromotion) return;
  const { from, to } = state.pendingPromotion;
  state.pendingPromotion = null;
  elements.promotionDialog.close();
  commitMove(from, to, button.dataset.promotion);
});
elements.promotionDialog.addEventListener("close", () => {
  state.pendingPromotion = null;
  state.selectedSquare = null;
  renderBoard(currentGame(), state.ply);
});
elements.openGamesMenuBtn?.addEventListener("click", () => {
  if (state.fetchedGames.length) openGamesMenu();
});
elements.closeGamesMenu?.addEventListener("click", () => {
  elements.gamesMenuDialog?.close();
});
elements.cancelGamesMenuBtn?.addEventListener("click", () => {
  elements.gamesMenuDialog?.close();
});
elements.loadAllGamesBtn?.addEventListener("click", () => {
  loadAllGamesFromMenu();
});
elements.gamesMenuDialog?.addEventListener("click", (event) => {
  if (event.target === elements.gamesMenuDialog) {
    elements.gamesMenuDialog.close();
  }
});
elements.gamesFilterSearch?.addEventListener("input", (event) => {
  state.gameSearchQuery = event.target.value.trim().toLowerCase();
  renderGamesMenuList();
});
elements.filterChips?.forEach((chip) => {
  chip.addEventListener("click", () => {
    elements.filterChips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    state.activeGameFilter = chip.dataset.filter || "all";
    renderGamesMenuList();
  });
});
elements.gameSelect.addEventListener("change", () => selectGame(Number(elements.gameSelect.value)));
elements.fileInput.addEventListener("change", () => {
  if (elements.fileInput.files.length) loadPgnFile(elements.fileInput.files[0]);
});

function isFileDrag(event) {
  return Array.from(event.dataTransfer?.types || []).includes("Files");
}

document.addEventListener("dragenter", (event) => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  state.fileDragDepth += 1;
  document.body.classList.add("pgn-drag-over");
});
document.addEventListener("dragover", (event) => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
});
document.addEventListener("dragleave", (event) => {
  if (!isFileDrag(event)) return;
  state.fileDragDepth = Math.max(0, state.fileDragDepth - 1);
  if (state.fileDragDepth === 0) {
    document.body.classList.remove("pgn-drag-over");
  }
});
document.addEventListener("drop", (event) => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  state.fileDragDepth = 0;
  document.body.classList.remove("pgn-drag-over");
  const [file] = event.dataTransfer.files;
  if (file) loadPgnFile(file);
});

document.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
  if (event.key === "f" || event.key === "F") flipBoard();
  if (event.key === "ArrowLeft") showPosition(state.ply - 1);
  if (event.key === "ArrowRight") showPosition(state.ply + 1);
});

async function initialize() {
  try {
    state.engine = new BrowserStockfish((status) => {
      elements.analysisStatus.textContent = status;
      document.querySelector(".engine-indicator").lastChild.textContent = status;
    });

    const manifestResponse = await fetch("/games/manifest.json");
    if (!manifestResponse.ok) {
      throw new Error("Could not load the bundled PGN list.");
    }
    const manifest = await manifestResponse.json();
    const games = [];
    for (const filename of manifest.files) {
      const response = await fetch(`/games/${encodeURIComponent(filename)}`);
      if (!response.ok) {
        throw new Error(`Could not load ${filename}.`);
      }
      games.push(...parsePgn(await response.text(), filename));
    }

    if (!games.length) {
      showMessage("No bundled PGN games found. Drop a PGN file to get started.");
      return;
    }
    loadGames(games);
  } catch (error) {
    showMessage(error.message);
    elements.analysisStatus.textContent = "Could not load games.";
  }
}

initialize();























































































































































































































































initOpeningsTrainer();

function initThemeToggle() {
  const toggleBtn = document.querySelector("#theme-toggle");
  const applyTheme = (theme) => {
    const mode = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = mode;
    if (toggleBtn) {
      toggleBtn.textContent = mode === "light" ? "☾ Dark" : "☀ Light";
    }
    try {
      localStorage.setItem("chess-studio-theme", mode);
    } catch {
      // Ignore storage errors
    }
  };

  let saved = "dark";
  try {
    saved = localStorage.getItem("chess-studio-theme") || "dark";
  } catch {
    saved = "dark";
  }
  applyTheme(saved);

  toggleBtn?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
  });
}

initThemeToggle();
