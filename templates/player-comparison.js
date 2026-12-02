import { Chess } from "chess.js";

const select = document.querySelector("#player-choice");
const compareButton = document.querySelector("#compare-move-button");
const result = document.querySelector("#comparison-result");
const board = document.querySelector("#board");
const bestMoveButton = document.querySelector("#best-move-button");

const profiles = {
  magnus: { name: "Magnus Carlsen", username: "magnuscarlsen" },
  bobby: { name: "Bobby Fischer", username: null },
  hikaru: { name: "Hikaru Nakamura", username: "hikaru" },
};

const gameCache = new Map();

function selectedPly() {
  const selected = document.querySelector("#move-list .move-button.selected");
  const side = selected?.closest("[data-move-ply]");
  return side ? Number(side.dataset.movePly) : 0;
}

function moveSanList() {
  return [...document.querySelectorAll("#move-list .move-side[data-move-ply] .move-button")]
    .map((button) => button.textContent.trim())
    .filter(Boolean);
}

function positionBeforePly(ply) {
  const chess = new Chess();
  const moves = moveSanList();
  if (!ply || moves.length < ply) return null;
  try {
    for (let index = 0; index < ply - 1; index += 1) chess.move(moves[index]);
    return { chess, playedSan: moves[ply - 1] };
  } catch {
    return null;
  }
}

function boardMap(chess) {
  const map = new Map();
  chess.board().forEach((rank, row) => rank.forEach((piece, file) => {
    if (piece) map.set(`${"abcdefgh"[file]}${8 - row}`, `${piece.color}${piece.type}`);
  }));
  return map;
}

function positionSimilarity(a, b) {
  if (a.turn() !== b.turn()) return 0;
  const first = boardMap(a);
  const second = boardMap(b);
  let same = 0;
  let total = 0;
  for (const square of new Set([...first.keys(), ...second.keys()])) {
    const left = first.get(square);
    const right = second.get(square);
    if (left || right) total += 1;
    if (left && left === right) same += 1;
  }
  return total ? same / total : 0;
}

async function fetchJson(url) {
  try {
    const response = await fetch(url);
    if (response.ok) return response.json();
  } catch { /* try the public CORS proxy below */ }
  const proxied = await fetch(`https://corsproxy.io/?url=${encodeURIComponent(url)}`);
  if (!proxied.ok) throw new Error(`Game archive request failed (HTTP ${proxied.status}).`);
  return proxied.json();
}

async function getPlayerGames(profile) {
  if (gameCache.has(profile.username)) return gameCache.get(profile.username);
  const loading = (async () => {
    const archiveList = await fetchJson(`https://api.chess.com/pub/player/${encodeURIComponent(profile.username)}/games/archives`);
    const archives = (archiveList.archives || []).slice(-3).reverse();
    const pgns = [];
    for (const archiveUrl of archives) {
      const archive = await fetchJson(archiveUrl);
      for (const game of (archive.games || []).slice(-30)) {
        if (game.pgn) pgns.push(game.pgn);
      }
    }
    return pgns;
  })();
  gameCache.set(profile.username, loading);
  try {
    return await loading;
  } catch (error) {
    gameCache.delete(profile.username);
    throw error;
  }
}

function findHistoricalMoves(pgns, player) {
  const candidates = [];
  for (const pgn of pgns) {
    try {
      const game = new Chess();
      game.loadPgn(pgn);
      const headers = game.getHeaders();
      const history = game.history({ verbose: true });
      const whiteName = String(headers.White || "").toLowerCase();
      const blackName = String(headers.Black || "").toLowerCase();
      const isWhite = whiteName.includes(player.username);
      const isBlack = blackName.includes(player.username);
      if (!isWhite && !isBlack) continue;
      for (const move of history) {
        if ((isWhite && move.color !== "w") || (isBlack && move.color !== "b")) continue;
        candidates.push({ before: new Chess(move.before), san: move.san });
      }
    } catch { /* skip malformed or unsupported PGNs */ }
  }
  return candidates;
}

function clearComparisonOverlay() {
  if (!board) return;
  board.querySelectorAll(".comparison-line-layer").forEach((layer) => layer.remove());
  board.classList.remove("comparison-active");
  board.querySelectorAll(".comparison-from, .comparison-to, .comparison-best-from, .comparison-best-to, .comparison-matched")
    .forEach((square) => square.classList.remove(
      "comparison-from", "comparison-to", "comparison-best-from", "comparison-best-to", "comparison-matched",
    ));
}

function getMoveSquares(chess, san) {
  try {
    const move = chess.moves({ verbose: true }).find((candidate) => candidate.san === san);
    return move ? { from: move.from, to: move.to } : null;
  } catch {
    return null;
  }
}

function getSquareCenter(squareName) {
  const square = board?.querySelector(`[data-square="${squareName}"]`);
  if (!square) return null;
  const boardRect = board.getBoundingClientRect();
  const squareRect = square.getBoundingClientRect();
  return {
    x: squareRect.left - boardRect.left + squareRect.width / 2,
    y: squareRect.top - boardRect.top + squareRect.height / 2,
  };
}

function drawComparisonArrow(from, to, kind, laneOffset = 0) {
  if (!board || !from || !to) return;
  const start = getSquareCenter(from);
  const end = getSquareCenter(to);
  if (!start || !end) return;

  let layer = board.querySelector(".comparison-line-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.className = "comparison-line-layer";
    layer.setAttribute("aria-hidden", "true");
    board.append(layer);
  }

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return;

  // When both options share a source or destination, separate their paths so
  // neither colored arrow is hidden underneath the other.
  const offsetX = -(dy / distance) * laneOffset;
  const offsetY = (dx / distance) * laneOffset;
  const inset = 0.18;
  const startInset = 0.22;
  const sx = start.x + dx * startInset + offsetX;
  const sy = start.y + dy * startInset + offsetY;
  const ex = end.x - dx * inset + offsetX;
  const ey = end.y - dy * inset + offsetY;
  const lineDx = ex - sx;
  const lineDy = ey - sy;
  const lineLength = Math.hypot(lineDx, lineDy);
  const angle = Math.atan2(lineDy, lineDx) * 180 / Math.PI;

  const line = document.createElement("span");
  line.className = `comparison-line ${kind}`;
  line.style.left = `${sx}px`;
  line.style.top = `${sy}px`;
  line.style.width = `${lineLength}px`;
  line.style.transform = `rotate(${angle}deg)`;
  layer.append(line);
}

function paintMove(chess, san, kind, laneOffset = 0) {
  const move = getMoveSquares(chess, san);
  if (!move) return null;

  const fromSquare = board?.querySelector(`[data-square="${move.from}"]`);
  const toSquare = board?.querySelector(`[data-square="${move.to}"]`);
  fromSquare?.classList.add(kind === "played" ? "comparison-from" : "comparison-best-from");
  toSquare?.classList.add(kind === "played" ? "comparison-to" : "comparison-best-to");
  drawComparisonArrow(move.from, move.to, kind, laneOffset);
  return move;
}

function renderBoardComparison(chess, playedSan, comparisonSan, name) {
  clearComparisonOverlay();
  board?.classList.add("comparison-active");

  const playedSquares = getMoveSquares(chess, playedSan);
  const comparisonSquares = getMoveSquares(chess, comparisonSan);
  const sharesEndpoint = playedSquares && comparisonSquares && (
    playedSquares.from === comparisonSquares.from || playedSquares.to === comparisonSquares.to
  );
  const playedMove = paintMove(chess, playedSan, "played", sharesEndpoint ? -5 : 0);
  const comparisonMove = paintMove(chess, comparisonSan, "comparison", sharesEndpoint ? 5 : 0);

  if (playedMove && comparisonMove && playedMove.from === comparisonMove.from && playedMove.to === comparisonMove.to) {
    board?.querySelector(`[data-square="${playedMove.from}"]`)?.classList.add("comparison-matched");
    board?.querySelector(`[data-square="${playedMove.to}"]`)?.classList.add("comparison-matched");
  }

  result.textContent = `You played ${playedSan}. ${name} would play ${comparisonSan}.${playedSan === comparisonSan ? " The moves match." : " The colored board lines show the two choices from this position."}`;
}

function refreshBestMoveArrow() {
  if (!board) return;
  board.querySelectorAll(".best-move-line-layer").forEach((layer) => layer.remove());
  if (!bestMoveButton || bestMoveButton.textContent !== "Return to position") return;

  const from = board.querySelector(".best-move-from")?.dataset.square;
  const to = board.querySelector(".best-move-to")?.dataset.square;
  if (!from || !to) return;
  drawComparisonArrow(from, to, "best");
}

bestMoveButton?.addEventListener("click", () => {
  // app.js rebuilds the board earlier in this same click event.
  queueMicrotask(refreshBestMoveArrow);
});

async function compareWithPlayer() {
  const ply = selectedPly();
  if (!ply) {
    clearComparisonOverlay();
    result.textContent = "Choose a played move from the scorecard first.";
    return;
  }

  const current = positionBeforePly(ply);
  if (!current) {
    clearComparisonOverlay();
    result.textContent = "Could not reconstruct this position from the move list.";
    return;
  }

  const choice = select.value;
  const playedSan = current.playedSan;
  compareButton.disabled = true;
  compareButton.textContent = "Comparing…";

  try {
    if (choice === "stockfish") {
      const text = document.querySelector("#best-move-text")?.textContent || "";
      const match = text.match(/(?:Best move for \w+:|Stockfish recommends)\s*([^ (]+)/);
      if (!match) {
        clearComparisonOverlay();
        result.textContent = "Stockfish is still analyzing this move. Try again after its recommendation appears.";
        return;
      }
      renderBoardComparison(current.chess, playedSan, match[1], "Stockfish");
      return;
    }

    const profile = profiles[choice];
    if (!profile?.username) {
      clearComparisonOverlay();
      result.textContent = "A searchable public game archive for Bobby Fischer is unavailable. Load a Fischer PGN to compare real positions.";
      return;
    }

    result.textContent = `Searching recent public games for ${profile.name}…`;
    const pgns = await getPlayerGames(profile);
    const candidates = findHistoricalMoves(pgns, profile);
    if (!candidates.length) {
      clearComparisonOverlay();
      result.textContent = `No move records for ${profile.name} were found in the fetched game archives.`;
      return;
    }

    const ranked = candidates
      .map((candidate) => ({ ...candidate, similarity: positionSimilarity(current.chess, candidate.before) }))
      .filter((candidate) => candidate.similarity >= 0.42)
      .sort((a, b) => b.similarity - a.similarity);

    if (!ranked.length) {
      clearComparisonOverlay();
      result.textContent = `No sufficiently similar position was found in ${profile.name}'s fetched games.`;
      return;
    }

    const best = ranked[0];
    const closeMatches = ranked.filter((candidate) => candidate.similarity >= best.similarity - 0.04);
    const counts = new Map();
    for (const candidate of closeMatches) counts.set(candidate.san, (counts.get(candidate.san) || 0) + 1);
    const comparisonSan = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    renderBoardComparison(current.chess, playedSan, comparisonSan, profile.name);
  } catch (error) {
    clearComparisonOverlay();
    result.textContent = `Could not compare move choices: ${error.message}`;
  } finally {
    compareButton.disabled = false;
    compareButton.textContent = "Compare move";
  }
}

function refreshAvailability() {
  compareButton.disabled = !selectedPly();
  if (!selectedPly() && !result.dataset.userMessage) {
    result.textContent = "Select a move from the scorecard to compare it.";
  }
}

compareButton.addEventListener("click", () => {
  result.dataset.userMessage = "true";
  void compareWithPlayer();
});

select.addEventListener("change", () => {
  result.dataset.userMessage = "";
  clearComparisonOverlay();
  result.textContent = "Select a move from the scorecard to compare it.";
});

document.querySelector("#move-list")?.addEventListener("click", (event) => {
  if (event.target.closest(".move-button")) {
    result.dataset.userMessage = "";
    clearComparisonOverlay();
    result.textContent = "Select a move from the scorecard to compare it.";
    queueMicrotask(refreshAvailability);
  }
});

document.querySelectorAll("#start-button, #previous-button, #next-button, #end-button, #game-select")
  .forEach((control) => control.addEventListener("click", () => {
    setTimeout(() => {
      clearComparisonOverlay();
      refreshAvailability();
    }, 0);
  }));

window.addEventListener("resize", () => {
  if (board?.classList.contains("comparison-active")) {
    const resultText = result.textContent;
    clearComparisonOverlay();
    if (resultText.startsWith("You played ")) void compareWithPlayer();
    return;
  }
  refreshBestMoveArrow();
});

refreshAvailability();
