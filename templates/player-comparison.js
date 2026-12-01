import { Chess } from "chess.js";

const select = document.querySelector("#player-choice");
const compareButton = document.querySelector("#compare-move-button");
const result = document.querySelector("#comparison-result");
const board = document.querySelector("#board");

const profiles = {
  stockfish: { name: "Stockfish", username: null },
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
  } catch { /* try proxy */ }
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
      for (const game of (archive.games || []).slice(-30)) if (game.pgn) pgns.push(game.pgn);
    }
    return pgns;
  })();
  gameCache.set(profile.username, loading);
  try { return await loading; }
  catch (error) { gameCache.delete(profile.username); throw error; }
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
    } catch { /* skip malformed PGNs */ }
  }
  return candidates;
}

function findMoveBySan(chess, san) {
  return chess.moves({ verbose: true }).find((move) => move.san === san) || null;
}

function getMoveSquares(chess, san) {
  if (!chess || !san) return null;
  const move = findMoveBySan(chess, san);
  return move ? { from: move.from, to: move.to, san: move.san } : null;
}

function clearBoardComparison() {
  board?.querySelectorAll(".comparison-arrow").forEach((arrow) => arrow.remove());
  board?.querySelectorAll(".comparison-from, .comparison-to, .comparison-matched").forEach((square) => {
    square.classList.remove("comparison-from", "comparison-to", "comparison-matched");
  });
}

function squareCenter(squareName) {
  const square = board?.querySelector(`[data-square="${squareName}"]`);
  if (!square) return null;
  const boardRect = board.getBoundingClientRect();
  const rect = square.getBoundingClientRect();
  return {
    x: rect.left - boardRect.left + rect.width / 2,
    y: rect.top - boardRect.top + rect.height / 2,
  };
}

function drawBoardArrow(from, to, kind) {
  if (!board || !from || !to) return;
  const start = squareCenter(from);
  const end = squareCenter(to);
  if (!start || !end) return;

  let svg = board.querySelector("svg.comparison-arrow");
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("comparison-arrow");
    svg.setAttribute("viewBox", `0 0 ${board.clientWidth} ${board.clientHeight}`);
    svg.setAttribute("aria-hidden", "true");
    board.append(svg);
  }

  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", String(start.x));
  line.setAttribute("y1", String(start.y));
  line.setAttribute("x2", String(end.x));
  line.setAttribute("y2", String(end.y));
  line.setAttribute("class", `comparison-arrow-line ${kind}`);
  svg.append(line);
}

function paintMove(chess, san, kind) {
  const move = getMoveSquares(chess, san);
  if (!move) return null;
  board?.querySelector(`[data-square="${move.from}"]`)?.classList.add(kind === "played" ? "comparison-from" : "comparison-best-from");
  board?.querySelector(`[data-square="${move.to}"]`)?.classList.add(kind === "played" ? "comparison-to" : "comparison-best-to");
  drawBoardArrow(move.from, move.to, kind);
  return move;
}

function renderBoardComparison(chess, playedSan, comparisonSan, playerName) {
  clearBoardComparison();
  const playedMove = paintMove(chess, playedSan, "played");
  const comparisonMove = paintMove(chess, comparisonSan, "comparison");
  if (playedMove && comparisonMove && playedMove.from === comparisonMove.from && playedMove.to === comparisonMove.to) {
    board?.querySelector(`[data-square="${playedMove.from}"]`)?.classList.add("comparison-matched");
    board?.querySelector(`[data-square="${playedMove.to}"]`)?.classList.add("comparison-matched");
  }

  result.textContent = `You played ${playedSan}. ${playerName} would play ${comparisonSan}.${playedSan === comparisonSan ? " The moves match." : " The board lines show the two choices from this position."}`;
}

async function compareWithPlayer() {
  const ply = selectedPly();
  if (!ply) {
    result.textContent = "Choose a played move from the scorecard first.";
    clearBoardComparison();
    return;
  }
  const current = positionBeforePly(ply);
  if (!current) {
    result.textContent = "Could not reconstruct this position from the move list.";
    clearBoardComparison();
    return;
  }

  const playedSan = current.playedSan;
  const choice = select.value;
  compareButton.disabled = true;
  compareButton.textContent = "Comparing…";

  try {
    if (choice === "stockfish") {
      const recommendation = document.querySelector("#best-move-text")?.textContent || "";
      const match = recommendation.match(/(?:Best move for \w+:|Stockfish recommends)\s*([^ (]+)/);
      if (!match) {
        result.textContent = "Stockfish is still analyzing this move. Try again when its recommendation appears.";
        clearBoardComparison();
        return;
      }
      const engineMove = match[1];
      renderBoardComparison(current.chess, playedSan, engineMove, "Stockfish");
      return;
    }

    const profile = profiles[choice];
    if (!profile?.username) {
      result.textContent = "A searchable public game archive for Bobby Fischer is unavailable. Load a Fischer PGN to compare his move choices from real positions.";
      clearBoardComparison();
      return;
    }

    result.textContent = `Searching recent public games for ${profile.name}…`;
    const pgns = await getPlayerGames(profile);
    const candidates = findHistoricalMoves(pgns, profile);
    if (!candidates.length) {
      result.textContent = `No move records for ${profile.name} were found in the fetched game archives.`;
      clearBoardComparison();
      return;
    }

    const ranked = candidates
      .map((candidate) => ({ ...candidate, similarity: positionSimilarity(current.chess, candidate.before) }))
      .filter((candidate) => candidate.similarity >= 0.42)
      .sort((a, b) => b.similarity - a.similarity);
    if (!ranked.length) {
      result.textContent = `No sufficiently similar position was found in the fetched ${profile.name} games (${pgns.length} games checked).`;
      clearBoardComparison();
      return;
    }

    const best = ranked[0];
    const closeMatches = ranked.filter((candidate) => candidate.similarity >= best.similarity - 0.04);
    const counts = new Map();
    for (const candidate of closeMatches) counts.set(candidate.san, (counts.get(candidate.san) || 0) + 1);
    const commonMove = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    result.textContent = `The closest ${profile.name} position matched ${Math.round(best.similarity * 100)}% of the board. Comparing move choices from ${closeMatches.length} similar position${closeMatches.length === 1 ? "" : "s"}.`;
    renderBoardComparison(current.chess, playedSan, commonMove, profile.name);
  } catch (error) {
    result.textContent = `Could not compare move choices: ${error.message}`;
    clearBoardComparison();
  } finally {
    compareButton.disabled = false;
    compareButton.textContent = "Compare move";
  }
}

function refreshAvailability() {
  compareButton.disabled = !selectedPly();
  if (!selectedPly() && !result.dataset.userMessage) result.textContent = "Select a move from the scorecard to compare it.";
}

compareButton.addEventListener("click", () => {
  result.dataset.userMessage = "true";
  void compareWithPlayer();
});
select.addEventListener("change", () => {
  result.dataset.userMessage = "";
  clearBoardComparison();
  result.textContent = "Select a move from the scorecard to compare it.";
});
document.querySelector("#move-list")?.addEventListener("click", (event) => {
  if (event.target.closest(".move-button")) {
    result.dataset.userMessage = "";
    clearBoardComparison();
    result.textContent = "Select a move from the scorecard to compare it.";
    queueMicrotask(refreshAvailability);
  }
});
document.querySelectorAll("#start-button, #previous-button, #next-button, #end-button, #game-select")
  .forEach((control) => control.addEventListener("click", () => setTimeout(() => { clearBoardComparison(); refreshAvailability(); }, 0)));

refreshAvailability();
