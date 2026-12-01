import { Chess } from "chess.js";

const select = document.querySelector("#player-choice");
const compareButton = document.querySelector("#compare-move-button");
const result = document.querySelector("#comparison-result");
const profiles = {
  magnus: { name: "Magnus Carlsen", username: "magnuscarlsen" },
  bobby: { name: "Bobby Fischer", username: null },
  hikaru: { name: "Hikaru Nakamura", username: "hikaru" },
};
const gameCache = new Map();
let engineWorker;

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
        const before = new Chess(move.before);
        candidates.push({ before, san: move.san });
      }
    } catch { /* skip malformed or unsupported PGNs */ }
  }
  return candidates;
}

function formatMove(chess, san) {
  try {
    chess.move(san);
    return san;
  } catch {
    return san;
  }
}

async function compareWithPlayer() {
  const ply = selectedPly();
  if (!ply) {
    result.textContent = "Choose a played move from the scorecard first.";
    return;
  }
  const current = positionBeforePly(ply);
  if (!current) {
    result.textContent = "Could not reconstruct this position from the move list. This comparison currently supports standard-start PGNs.";
    return;
  }
  const played = formatMove(new Chess(current.chess.fen()), current.playedSan);
  const choice = select.value;
  compareButton.disabled = true;
  compareButton.textContent = "Comparing…";
  try {
    if (choice === "stockfish") {
      const recommendation = document.querySelector("#best-move-text")?.textContent || "";
      const match = recommendation.match(/(?:Best move for \w+:|Stockfish recommends)\s*([^ (]+)/);
      if (match) {
        const engineMove = match[1];
        result.textContent = `You played ${played}. Stockfish recommends ${engineMove}${played === engineMove ? " — they match." : "."}`;
      } else {
        result.textContent = "Stockfish is still analyzing this move. Try again when its recommendation appears.";
      }
      return;
    }

    const profile = profiles[choice];
    if (!profile?.username) {
      result.textContent = "A searchable public game archive for Bobby Fischer isn't available through this player feed. Load a Fischer PGN into the game viewer to compare from its positions.";
      return;
    }
    result.textContent = `Searching recent public games for ${profile.name}…`;
    const pgns = await getPlayerGames(profile);
    const candidates = findHistoricalMoves(pgns, profile);
    if (!candidates.length) {
      result.textContent = `No move records for ${profile.name} were found in the fetched game archives.`;
      return;
    }
    const ranked = candidates
      .map((candidate) => ({ ...candidate, similarity: positionSimilarity(current.chess, candidate.before) }))
      .filter((candidate) => candidate.similarity >= 0.42)
      .sort((a, b) => b.similarity - a.similarity);
    if (!ranked.length) {
      result.textContent = `No sufficiently similar position was found in the fetched ${profile.name} games (${pgns.length} games checked).`;
      return;
    }
    const best = ranked[0];
    const closeMatches = ranked.filter((candidate) => candidate.similarity >= best.similarity - 0.04);
    const counts = new Map();
    for (const candidate of closeMatches) counts.set(candidate.san, (counts.get(candidate.san) || 0) + 1);
    const commonMove = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    result.textContent = `You played ${played}. In the closest similar ${profile.name} position (${Math.round(best.similarity * 100)}% board match), they played ${commonMove}${played === commonMove ? " — the moves match." : "."} Based on ${closeMatches.length} similar recorded position${closeMatches.length === 1 ? "" : "s"} in ${pgns.length} fetched games.`;
  } catch (error) {
    result.textContent = `Could not compare player games: ${error.message}`;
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
  result.textContent = "Select a move from the scorecard to compare it.";
});
document.querySelector("#move-list")?.addEventListener("click", (event) => {
  if (event.target.closest(".move-button")) {
    result.dataset.userMessage = "";
    result.textContent = "Select a move from the scorecard to compare it.";
    queueMicrotask(refreshAvailability);
  }
});
document.querySelectorAll("#start-button, #previous-button, #next-button, #end-button, #game-select")
  .forEach((control) => control.addEventListener("click", () => setTimeout(refreshAvailability, 0)));

refreshAvailability();
