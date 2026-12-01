import { Chess } from "chess.js";

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

function opposite(color) { return color === "w" ? "b" : "w"; }

function moveFromUci(board, uci) {
  if (!uci || uci.length < 4) return null;
  return board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
}

function listPieces(board) {
  return board.board().flatMap((rank, row) => rank.flatMap((piece, file) =>
    piece ? [{ square: `${"abcdefgh"[file]}${8 - row}`, ...piece }] : []));
}

function pieceValue(type) { return PIECE_VALUES[type] ?? 0; }
function pieceName(type) { return PIECE_NAMES[type] || "piece"; }

function findFork(board, square, color) {
  const attacker = board.get(square);
  if (!attacker || attacker.color !== color) return null;
  const targets = listPieces(board)
    .filter((piece) => piece.color !== color)
    .filter((piece) => (piece.type === "k" || pieceValue(piece.type) >= 3) &&
      board.attackers(piece.square, color).includes(square))
    .sort((a, b) => (b.type === "k" ? 100 : pieceValue(b.type)) - (a.type === "k" ? 100 : pieceValue(a.type)));
  if (targets.length < 2) return null;
  return {
    text: `${pieceName(attacker.type)} on ${square} attacks both the ${pieceName(targets[0].type)} on ${targets[0].square} and the ${pieceName(targets[1].type)} on ${targets[1].square}.`,
  };
}

function findVulnerabilities(board, color) {
  return listPieces(board)
    .filter((piece) => piece.color === color)
    .map((piece) => {
      const attackers = board.attackers(piece.square, opposite(color));
      const defenders = board.attackers(piece.square, color);
      return { piece, attackers, defenders, exposed: attackers.length > defenders.length };
    })
    .filter((item) => item.exposed)
    .sort((a, b) => pieceValue(b.piece.type) - pieceValue(a.piece.type));
}

function describeVulnerability(board, item) {
  const { piece, attackers, defenders } = item;
  const attackerNames = attackers.map((square) => {
    const attacker = board.get(square);
    return `a ${pieceName(attacker?.type)} on ${square}`;
  });
  const attackerText = attackerNames.length === 1
    ? attackerNames[0]
    : `${attackerNames.slice(0, -1).join(", ")} and ${attackerNames.at(-1)}`;
  if (!defenders.length) {
    return `Your ${pieceName(piece.type)} on ${piece.square} is left hanging to ${attackerText}.`;
  }
  return `Your ${pieceName(piece.type)} on ${piece.square} is under-defended, with ${attackers.length} attackers but only ${defenders.length} defender${defenders.length === 1 ? "" : "s"}.`;
}

function describeActivity(move) {
  if (move.piece === "p") {
    return ["c", "d", "e", "f"].includes(move.to[0])
      ? "This gains space in the center and gives your pieces more freedom."
      : "This changes the pawn structure and should keep your plans for this side of the board in mind.";
  }
  if (move.flags.includes("k") || move.flags.includes("q")) {
    return "Castling brings the king to safety and activates the rook.";
  }
  const file = (square) => "abcdefgh".indexOf(square[0]);
  const rank = (square) => Number(square[1]);
  const distance = (square) => Math.abs(file(square) - 3.5) + Math.abs(rank(square) - 4.5);
  return distance(move.to) < distance(move.from)
    ? `The ${pieceName(move.piece)} becomes more active by moving toward the center.`
    : `The ${pieceName(move.piece)} changes control of key squares and improves your piece placement.`;
}

function sanOfMove(board, uci) {
  if (!uci) return null;
  const replay = new Chess(board.fen());
  const move = moveFromUci(replay, uci);
  return move?.san || null;
}

export function analyzeMoveTactics({
  positionFen,
  moveUci,
  alternativeUci,
  replyUci,
  replyPv = [],
  forcedMate = false,
  mateIn = null,
  bestLineMateIn = null,
  quality = null,
  loss = null,
}) {
  const before = new Chess(positionFen);
  const moverColor = before.turn();
  const after = new Chess(positionFen);
  const move = moveFromUci(after, moveUci);
  if (!move) throw new Error(`Could not replay move ${moveUci} from the analyzed position.`);

  const fork = findFork(after, move.to, moverColor);
  const ownVulnerabilities = findVulnerabilities(after, moverColor);
  const alternativeSan = alternativeUci && alternativeUci !== moveUci
    ? sanOfMove(before, alternativeUci)
    : null;
  const replyBoard = new Chess(after.fen());
  const reply = moveFromUci(replyBoard, replyUci);

  const facts = [];
  if (fork) facts.push(fork.text);
  if (ownVulnerabilities[0]) facts.push(describeVulnerability(after, ownVulnerabilities[0]));
  if (move.captured) facts.push(`You win a ${pieceName(move.captured)}.`);
  if (move.san.endsWith("#")) facts.push("This move delivers checkmate.");
  if (move.promotion) facts.push(`The pawn promotes to a ${pieceName(move.promotion)}.`);

  let insight;
  let emphasis;
  if (move.san.endsWith("#")) {
    insight = `Checkmate: ${move.san} ends the game immediately.`;
    emphasis = "Checkmate";
  } else if (forcedMate) {
    insight = alternativeSan
      ? `This move allows mate${mateIn ? ` in ${mateIn}` : ""}. The engine recommended ${alternativeSan}.`
      : `This move allows mate${mateIn ? ` in ${mateIn}` : ""}.`;
    emphasis = mateIn ? `mate in ${mateIn}` : "allows mate";
  } else if (bestLineMateIn) {
    insight = alternativeSan
      ? `${alternativeSan} forces mate in ${bestLineMateIn}; this is the clearest continuation.`
      : `The best line forces mate in ${bestLineMateIn}.`;
    emphasis = `mate in ${bestLineMateIn}`;
  } else if (fork) {
    insight = fork.text;
    emphasis = "attacks both";
  } else if (ownVulnerabilities[0]) {
    insight = describeVulnerability(after, ownVulnerabilities[0]);
    emphasis = ownVulnerabilities[0].piece.type === "q" ? "queen" : "hanging";
  } else if (reply?.captured) {
    insight = `The opponent's best reply, ${reply.san}, wins your ${pieceName(reply.captured)}.`;
    emphasis = `wins your ${pieceName(reply.captured)}`;
  } else if (alternativeSan && ["Inaccuracy", "Mistake", "Blunder"].includes(quality)) {
    const lossText = Number.isFinite(loss) ? ` It costs about ${loss.toFixed(1)} pawns.` : "";
    insight = `${move.san} gives the opponent a better position. The engine's move is ${alternativeSan}.${lossText}`;
    emphasis = alternativeSan;
  } else if (move.captured) {
    insight = alternativeSan && alternativeSan !== move.san
      ? `You capture a ${pieceName(move.captured)} with ${move.san}, but ${alternativeSan} was stronger because it keeps the initiative.`
      : `You win a ${pieceName(move.captured)} with ${move.san}.`;
    emphasis = `win a ${pieceName(move.captured)}`;
  } else if (move.san.endsWith("+")) {
    insight = `Check forces the opponent to answer the king threat${alternativeSan ? `; ${alternativeSan} was the engine's preferred move` : ""}.`;
    emphasis = "Check";
  } else if (alternativeSan && quality === "Excellent") {
    insight = `${move.san} is a strong move and matches a natural plan. ${alternativeSan} is the engine's exact preference.`;
    emphasis = "strong move";
  } else {
    insight = describeActivity(move);
    emphasis = move.piece === "p" ? "center" : "key squares";
  }

  let tip;
  if (forcedMate || mateIn || bestLineMateIn) {
    tip = forcedMate
      ? "Before every move, look for checks, captures, and threats that make the king's escape square disappear."
      : "Follow the forcing sequence move by move. Look especially for checks that limit every reply.";
  } else if (fork) {
    tip = "Check whether both targets are truly forced to stay under attack, and avoid moves that leave your own piece vulnerable.";
  } else if (ownVulnerabilities[0]) {
    tip = "Before moving, count attackers and defenders. Protect loose pieces or make a forcing move of your own.";
  } else if (reply?.captured) {
    tip = "Look one move ahead for the opponent's strongest capture before committing to an exchange.";
  } else if (alternativeSan) {
    tip = `Compare ${move.san} with ${alternativeSan}. Ask which move creates a threat the opponent must answer.`;
  } else if (move.captured) {
    tip = "After a capture, check whether the piece can be recaptured and whether the exchange favors you in the end.";
  } else {
    tip = "Continue by improving your least active piece, securing the king, and watching for the opponent's threats.";
  }

  return { facts, insight, emphasis, tip };
}
