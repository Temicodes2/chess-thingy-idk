import { Chess } from "chess.js";

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

<<<<<<< HEAD
function opposite(color) { return color === "w" ? "b" : "w"; }
=======
const ORTHOGONAL_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAGONAL_DIRS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

const CENTER_SQUARES = new Set(["d4", "d5", "e4", "e5"]);
const EXTENDED_CENTER = new Set(["c3", "c4", "c5", "c6", "d3", "d6", "e3", "e6", "f3", "f4", "f5", "f6"]);

function opposite(color) {
  return color === "w" ? "b" : "w";
}
>>>>>>> flipboard

function squareToCoords(square) {
  return ["abcdefgh".indexOf(square[0]), Number(square[1]) - 1];
}

function coordsToSquare(file, rank) {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${"abcdefgh"[file]}${rank + 1}`;
}

function moveFromUci(board, uci) {
  if (!uci || uci.length < 4) return null;
<<<<<<< HEAD
  return board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
=======
  try {
    return board.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
  } catch {
    return null;
  }
>>>>>>> flipboard
}

function listPieces(board) {
  return board.board().flatMap((rank, row) => rank.flatMap((piece, file) =>
    piece ? [{ square: `${"abcdefgh"[file]}${8 - row}`, ...piece }] : []));
}

function pieceValue(type) { return PIECE_VALUES[type] ?? 0; }
function pieceName(type) { return PIECE_NAMES[type] || "piece"; }

<<<<<<< HEAD
=======
function pieceName(type) {
  return PIECE_NAMES[type] || "piece";
}

function capitalize(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

function vulnerability(board, piece) {
  const attackers = board.attackers(piece.square, opposite(piece.color));
  const defenders = board.attackers(piece.square, piece.color);
  const lowestAttackerValue = attackers.reduce((min, sq) => {
    const p = board.get(sq);
    return p ? Math.min(min, pieceValue(p.type)) : min;
  }, Infinity);
  const attackedByLower = lowestAttackerValue < pieceValue(piece.type);
  return {
    attackers,
    defenders,
    exposed: attackers.length > defenders.length || attackedByLower,
    attackedByLower,
  };
}

>>>>>>> flipboard
function findFork(board, square, color) {
  const attacker = board.get(square);
  if (!attacker || attacker.color !== color) return null;
  const targets = listPieces(board)
    .filter((piece) => piece.color !== color)
<<<<<<< HEAD
    .filter((piece) => (piece.type === "k" || pieceValue(piece.type) >= 3) &&
      board.attackers(piece.square, color).includes(square))
    .sort((a, b) => (b.type === "k" ? 100 : pieceValue(b.type)) - (a.type === "k" ? 100 : pieceValue(a.type)));
=======
    .filter((piece) => (
      (piece.type === "k" || pieceValue(piece.type) >= 3) &&
      board.attackers(piece.square, color).includes(square)
    ))
    .sort((a, b) => (
      (b.type === "k" ? 100 : pieceValue(b.type)) -
      (a.type === "k" ? 100 : pieceValue(a.type))
    ));

>>>>>>> flipboard
  if (targets.length < 2) return null;
  return {
<<<<<<< HEAD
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
=======
    targets: [first, second],
    text: `${capitalize(pieceName(attacker.type))} on ${square} forks the ${pieceName(first.type)} on ${first.square} and ${pieceName(second.type)} on ${second.square}.`,
    short: `forks the ${pieceName(first.type)} on ${first.square} and ${pieceName(second.type)} on ${second.square}`,
  };
}

function rayDirsForPiece(type) {
  if (type === "r") return ORTHOGONAL_DIRS;
  if (type === "b") return DIAGONAL_DIRS;
  if (type === "q") return [...ORTHOGONAL_DIRS, ...DIAGONAL_DIRS];
  return [];
}

function findPinOrSkewer(board, square, color) {
  const piece = board.get(square);
  if (!piece || piece.color !== color) return null;
  const dirs = rayDirsForPiece(piece.type);
  if (!dirs.length) return null;

  const [startFile, startRank] = squareToCoords(square);
  for (const [df, dr] of dirs) {
    let f = startFile + df;
    let r = startRank + dr;
    let first = null;
    let second = null;

    while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
      const sq = coordsToSquare(f, r);
      const occupant = board.get(sq);
      if (occupant) {
        if (!first) {
          if (occupant.color === color) break;
          first = { square: sq, ...occupant };
        } else {
          if (occupant.color !== color) {
            second = { square: sq, ...occupant };
          }
          break;
        }
      }
      f += df;
      r += dr;
    }

    if (!first || !second) continue;
    const firstVal = first.type === "k" ? 100 : pieceValue(first.type);
    const secondVal = second.type === "k" ? 100 : pieceValue(second.type);

    if (second.type === "k" || secondVal > firstVal) {
      const pinKind = second.type === "k" ? "pins" : "pins";
      return {
        kind: "pin",
        text: `${capitalize(pieceName(piece.type))} on ${square} ${pinKind} the ${pieceName(first.type)} on ${first.square} to the ${pieceName(second.type)} on ${second.square}.`,
        short: `pins the ${pieceName(first.type)} on ${first.square} to the ${pieceName(second.type)}`,
      };
    }

    if (first.type === "k" || (firstVal > secondVal && firstVal >= 5)) {
      return {
        kind: "skewer",
        text: `${capitalize(pieceName(piece.type))} on ${square} skewers the ${pieceName(first.type)} on ${first.square} and ${pieceName(second.type)} on ${second.square}.`,
        short: `skewers the ${pieceName(first.type)} and ${pieceName(second.type)}`,
      };
    }
  }
  return null;
}

function findDiscoveredAttack(before, after, move, color) {
  const [fromF, fromR] = squareToCoords(move.from);
  const allDirs = [...ORTHOGONAL_DIRS, ...DIAGONAL_DIRS];

  for (const [df, dr] of allDirs) {
    // Look behind the vacated square for a friendly slider
    let bf = fromF - df;
    let br = fromR - dr;
    let slider = null;
    while (bf >= 0 && bf <= 7 && br >= 0 && br <= 7) {
      const sq = coordsToSquare(bf, br);
      const occ = after.get(sq);
      if (occ) {
        if (occ.color === color && rayDirsForPiece(occ.type).some(([x, y]) => x === df && y === dr)) {
          slider = { square: sq, ...occ };
        }
        break;
      }
      bf -= df;
      br -= dr;
    }
    if (!slider) continue;

    // Look ahead from the vacated square for an enemy target
    let af = fromF + df;
    let ar = fromR + dr;
    while (af >= 0 && af <= 7 && ar >= 0 && ar <= 7) {
      const sq = coordsToSquare(af, ar);
      const occ = after.get(sq);
      if (occ) {
        if (occ.color !== color && (occ.type === "k" || pieceValue(occ.type) >= 3)) {
          if (occ.type === "k") {
            return {
              kind: "discovered-check",
              text: `Moving the ${pieceName(move.piece)} reveals a discovered check from the ${pieceName(slider.type)} on ${slider.square}.`,
              short: "discovered check",
            };
          }
          return {
            kind: "discovered-attack",
            text: `Moving the ${pieceName(move.piece)} uncovers an attack from the ${pieceName(slider.type)} on ${slider.square} against the ${pieceName(occ.type)} on ${sq}.`,
            short: `discovered attack on the ${pieceName(occ.type)} on ${sq}`,
          };
        }
        break;
      }
      af += df;
      ar += dr;
    }
  }
  return null;
}

function findNewlyExposedPieces(before, after, color) {
  return listPieces(after)
    .filter((piece) => piece.color === color && piece.type !== "k")
    .flatMap((piece) => {
      const current = vulnerability(after, piece);
      if (!current.exposed) return [];

      const previousPiece = before.get(piece.square);
      const wasAlreadyExposed = previousPiece?.color === color &&
        previousPiece.type === piece.type &&
        vulnerability(before, { square: piece.square, ...previousPiece }).exposed;
      if (wasAlreadyExposed) return [];

      return [{ piece, ...current }];
>>>>>>> flipboard
    })
    .filter((item) => item.exposed)
    .sort((a, b) => pieceValue(b.piece.type) - pieceValue(a.piece.type));
}

<<<<<<< HEAD
function describeVulnerability(board, item) {
  const { piece, attackers, defenders } = item;
=======
function describeNewExposure(board, exposure, moverColor) {
  const { piece, attackers, defenders, attackedByLower } = exposure;
>>>>>>> flipboard
  const attackerNames = attackers.map((square) => {
    const attacker = board.get(square);
    return `a ${pieceName(attacker?.type)} on ${square}`;
  });
<<<<<<< HEAD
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
=======
  const attackerText = attackers.length === 1
    ? attackerNames[0]
    : `${attackers.length} pieces (${attackerNames.slice(0, 2).join(" and ")})`;
  const target = piece.color === moverColor ? "your" : "the opponent's";

  if (defenders.length === 0) {
    return `${capitalize(target)} ${pieceName(piece.type)} on ${piece.square} is left hanging to ${attackerText}.`;
  }
  if (attackedByLower) {
    return `${capitalize(target)} ${pieceName(piece.type)} on ${piece.square} is threatened by a lower-value piece (${attackerText}).`;
  }
  return `${capitalize(target)} ${pieceName(piece.type)} on ${piece.square} is under-defended against ${attackerText}.`;
}

function summarizeLineMaterial(board, pv, moverColor, maxPlies = 8) {
  if (!Array.isArray(pv) || !pv.length) return { net: 0, bigCapture: null, queenWin: null };

  const line = new Chess(board.fen());
  let won = 0;
  let lost = 0;
  let bigCapture = null;
  let queenWin = null;

  for (const uci of pv.slice(0, maxPlies)) {
    const move = moveFromUci(line, uci);
    if (!move) break;
    if (move.captured) {
      const val = pieceValue(move.captured);
      if (move.color === moverColor) {
        won += val;
        if (!bigCapture || val > pieceValue(bigCapture.captured)) {
          bigCapture = move;
        }
      } else {
        lost += val;
        if (move.captured === "q" && !queenWin) {
          queenWin = move;
        }
      }
    }
  }

  return { net: won - lost, bigCapture, queenWin };
}

function describeBestReplyCapture(afterMove, replyUci) {
  const replyBoard = new Chess(afterMove.fen());
  const reply = moveFromUci(replyBoard, replyUci);
  if (!reply?.captured) return null;

  return {
    move: reply,
    text: `The opponent can reply with ${reply.san}, winning your ${pieceName(reply.captured)} on ${reply.to}.`,
    short: `winning your ${pieceName(reply.captured)}`,
  };
}

function positionalContext(before, after, move, moverColor) {
  const homeRank = moverColor === "w" ? "1" : "8";
  const seventhRank = moverColor === "w" ? "7" : "2";
  const sixthRank = moverColor === "w" ? "6" : "3";

  if (move.flags.includes("k")) {
    return {
      text: "Castling kingside tucks your king to safety and brings the rook toward the center.",
      emphasis: "tucks your king to safety",
    };
  }
  if (move.flags.includes("q")) {
    return {
      text: "Castling queenside gets your king out of the center and activates the rook on the d-file.",
      emphasis: "gets your king out of the center",
    };
  }
  if (move.promotion) {
    return {
      text: `Promoting the pawn to a ${pieceName(move.promotion)} creates a decisive material advantage.`,
      emphasis: `promotes to a ${pieceName(move.promotion)}`,
    };
  }

  // Minor piece development from back rank
  if ((move.piece === "n" || move.piece === "b") && move.from[1] === homeRank && move.to[1] !== homeRank) {
    const controlsCenter = CENTER_SQUARES.has(move.to) || EXTENDED_CENTER.has(move.to);
    return controlsCenter
      ? {
          text: `${capitalize(pieceName(move.piece))} to ${move.to} develops a piece toward the center.`,
          emphasis: "develops a piece toward the center",
        }
      : {
          text: `${capitalize(pieceName(move.piece))} to ${move.to} brings a new piece into the game.`,
          emphasis: "brings a new piece into the game",
        };
  }

  // Rook to open or semi-open file
  if (move.piece === "r") {
    const file = move.to[0];
    const piecesOnFile = listPieces(after).filter((p) => p.square[0] === file && p.type === "p");
    const friendlyPawns = piecesOnFile.filter((p) => p.color === moverColor);
    if (piecesOnFile.length === 0) {
      return {
        text: `Rook to ${move.to} seizes the open ${file}-file.`,
        emphasis: `open ${file}-file`,
      };
    }
    if (friendlyPawns.length === 0) {
      return {
        text: `Rook to ${move.to} puts pressure down the semi-open ${file}-file.`,
        emphasis: `semi-open ${file}-file`,
      };
    }
  }

  // Pawn pushes
  if (move.piece === "p") {
    if (move.to[1] === seventhRank) {
      return {
        text: `Pushing the pawn to ${move.to} creates a dangerous promotion threat.`,
        emphasis: "dangerous promotion threat",
      };
    }
    if (move.to[1] === sixthRank) {
      return {
        text: `Advancing the pawn to ${move.to} cramps the opponent's position.`,
        emphasis: "cramps the opponent's position",
      };
    }
    if (CENTER_SQUARES.has(move.to)) {
      return {
        text: `Pawn to ${move.to} claims key central space.`,
        emphasis: "claims key central space",
      };
    }
    return {
      text: `Pawn to ${move.to} adjusts your pawn structure and fights for space.`,
      emphasis: "fights for space",
    };
  }

  // Queen or king or general piece improvement
  const [fromF, fromR] = squareToCoords(move.from);
  const [toF, toR] = squareToCoords(move.to);
  const centerDist = (f, r) => Math.abs(f - 3.5) + Math.abs(r - 3.5);
  if (move.piece !== "k" && centerDist(toF, toR) < centerDist(fromF, fromR)) {
    return {
      text: `${capitalize(pieceName(move.piece))} to ${move.to} centralizes your piece and increases its scope.`,
      emphasis: "centralizes your piece",
    };
  }
  return {
    text: `${capitalize(pieceName(move.piece))} to ${move.to} repositions your piece for better square control.`,
    emphasis: "better square control",
  };
}

function analyzeAlternative(positionFen, alternativeUci, bestPv, moverColor) {
  if (!alternativeUci) return null;
  const altBoard = new Chess(positionFen);
  const altMove = moveFromUci(altBoard, alternativeUci);
  if (!altMove) return null;

  const altFork = findFork(altBoard, altMove.to, moverColor);
  const altPin = findPinOrSkewer(altBoard, altMove.to, moverColor);
  const altDiscovered = findDiscoveredAttack(new Chess(positionFen), altBoard, altMove, moverColor);
  const altLine = summarizeLineMaterial(new Chess(positionFen), bestPv, moverColor, 8);

  let reason = "";
  if (altMove.san.endsWith("#")) {
    reason = "delivers checkmate";
  } else if (altFork) {
    reason = altFork.short;
  } else if (altPin) {
    reason = altPin.short;
  } else if (altDiscovered) {
    reason = `creates a ${altDiscovered.short}`;
  } else if (altMove.captured) {
    const beforeBoard = new Chess(positionFen);
    const targetSq = altMove.to;
    const defenders = beforeBoard.attackers(targetSq, opposite(moverColor));
    if (defenders.length === 0) {
      reason = `wins a free ${pieceName(altMove.captured)} on ${targetSq}`;
    } else if (altLine.net >= 2) {
      reason = `wins material starting with ${altMove.san}`;
    } else {
      reason = `captures the ${pieceName(altMove.captured)} on ${targetSq}`;
    }
  } else if (altLine.net >= 2 && altLine.bigCapture) {
    reason = `sets up winning a ${pieceName(altLine.bigCapture.captured)}`;
  } else if (altMove.flags.includes("k") || altMove.flags.includes("q")) {
    reason = "gets the king to safety";
  } else {
    const pos = positionalContext(new Chess(positionFen), altBoard, altMove, moverColor);
    reason = pos.emphasis || "keeps your position solid";
  }

  return {
    san: altMove.san,
    move: altMove,
    fork: altFork,
    pin: altPin,
    discovered: altDiscovered,
    lineNet: altLine.net,
    reason,
    isMissedTactic: Boolean(
      altMove.san.endsWith("#") ||
      altFork ||
      altPin ||
      altDiscovered ||
      altLine.net >= 2 ||
      (altMove.captured && pieceValue(altMove.captured) >= 3 && altLine.net >= 1)
    ),
  };
}

export function classifyMove({
  loss = 0,
  playedBestMove = false,
  forcedMate = false,
  positionFen,
  moveUci,
  alternativeUci,
  bestPv = [],
  bestLineMateIn = null,
}) {
  if (playedBestMove) {
    return { label: "Best", badgeClass: "best", isMiss: false };
  }
  if (forcedMate || loss >= 2) {
    // Check if the player missed a winning tactic rather than blundering into mate/loss
    if (!forcedMate && positionFen && alternativeUci && alternativeUci !== moveUci) {
      const before = new Chess(positionFen);
      const alt = analyzeAlternative(positionFen, alternativeUci, bestPv, before.turn());
      if (alt?.isMissedTactic && loss >= 1.5) {
        return { label: "Miss", badgeClass: "miss", isMiss: true };
      }
    }
    return { label: "Blunder", badgeClass: "blunder", isMiss: false };
  }
  if (loss < 0.2) {
    return { label: "Excellent", badgeClass: "excellent", isMiss: false };
  }
  if (loss < 0.5) {
    return { label: "Good", badgeClass: "good", isMiss: false };
  }
  if (loss < 1) {
    return { label: "Inaccuracy", badgeClass: "inaccuracy", isMiss: false };
  }
  // Between 1 and 2 pawns lost: check if it's a Miss vs Mistake
  if (positionFen && alternativeUci && alternativeUci !== moveUci) {
    const before = new Chess(positionFen);
    const alt = analyzeAlternative(positionFen, alternativeUci, bestPv, before.turn());
    if (alt?.isMissedTactic || bestLineMateIn) {
      return { label: "Miss", badgeClass: "miss", isMiss: true };
    }
  }
  return { label: "Mistake", badgeClass: "mistake", isMiss: false };
>>>>>>> flipboard
}

export function analyzeMoveTactics({
  positionFen,
  moveUci,
  alternativeUci,
  replyUci,
  replyPv = [],
  bestPv = [],
  loss = 0,
  playedBestMove = false,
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

<<<<<<< HEAD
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
=======
  const classification = classifyMove({
    loss,
    playedBestMove,
    forcedMate,
    positionFen,
    moveUci,
    alternativeUci,
    bestPv,
    bestLineMateIn,
  });

  const fork = findFork(after, move.to, moverColor);
  const pin = findPinOrSkewer(after, move.to, moverColor);
  const discovered = findDiscoveredAttack(before, after, move, moverColor);
  const exposed = findNewlyExposedPieces(before, after, moverColor)
    .slice(0, 2)
    .map((item) => describeNewExposure(after, item, moverColor));
  const opponentTargets = findNewlyExposedPieces(before, after, opposite(moverColor))
    .slice(0, 2)
    .map((item) => describeNewExposure(after, item, moverColor));

  const replyCapture = describeBestReplyCapture(after, replyUci);
  const replySummary = summarizeLineMaterial(after, replyPv, moverColor, 10);
  const alt = alternativeUci && alternativeUci !== moveUci
    ? analyzeAlternative(positionFen, alternativeUci, bestPv, moverColor)
    : null;
  const positional = positionalContext(before, after, move, moverColor);

  const facts = [];
  if (fork) facts.push(fork.text);
  if (pin) facts.push(pin.text);
  if (discovered) facts.push(discovered.text);
  facts.push(...exposed, ...opponentTargets);
  if (move.captured) facts.push(`Captures a ${pieceName(move.captured)} on ${move.to}.`);
  if (move.san.endsWith("#")) facts.push("Checkmate — the game ends immediately.");
  else if (move.san.endsWith("+")) facts.push("Gives check, forcing a response to the king.");

  let insight = "";
  let emphasis = "";
  let tip = "";

  // Build Chess.com-style conversational explanation
  if (move.san.endsWith("#")) {
    insight = `${move.san} delivers checkmate and wins the game on the spot!`;
    emphasis = "delivers checkmate";
    tip = "Great finish — you found the mating move.";
  } else if (playedBestMove || loss < 0.5) {
    // Best / Excellent / Good
    const opener = playedBestMove
      ? `${move.san} is the best move.`
      : loss < 0.2
        ? `${move.san} is an excellent move.`
        : `${move.san} is a good move.`;

    if (bestLineMateIn) {
      insight = `${opener} It forces mate in ${bestLineMateIn}.`;
      emphasis = `mate in ${bestLineMateIn}`;
      tip = "Follow the forcing checks and replies to finish the attack.";
    } else if (fork) {
      insight = `${opener} ${fork.text}`;
      emphasis = fork.short;
      tip = "Double attacks put your opponent in a bind where they can't save both pieces.";
    } else if (pin) {
      insight = `${opener} ${pin.text}`;
      emphasis = pin.short;
      tip = "Keep piling pressure onto the pinned piece — it can't move without losing material.";
    } else if (discovered) {
      insight = `${opener} ${discovered.text}`;
      emphasis = discovered.short;
      tip = "Discovered attacks are powerful because you create two threats in one move.";
    } else if (move.san.endsWith("+")) {
      insight = `${opener} It gives check and keeps the initiative.`;
      emphasis = "keeps the initiative";
      tip = "Checks force your opponent to react before they can execute their own plan.";
    } else if (move.captured) {
      insight = `${opener} Capturing the ${pieceName(move.captured)} on ${move.to} improves your position.`;
      emphasis = `Capturing the ${pieceName(move.captured)}`;
      tip = alt && !playedBestMove
        ? `The engine slightly preferred ${alt.san}, which ${alt.reason}.`
        : "Look for ways to follow up while your pieces are active.";
    } else if (opponentTargets.length) {
      insight = `${opener} ${opponentTargets[0]}`;
      emphasis = opponentTargets[0].replace(/^The opponent's /, "");
      tip = "Keep targeting that vulnerable piece before your opponent can defend it.";
    } else {
      insight = `${opener} ${positional.text}`;
      emphasis = positional.emphasis;
      tip = alt && !playedBestMove
        ? `${alt.san} was another strong option that ${alt.reason}.`
        : "Solid play — keep coordinating your pieces and watching your opponent's counterplay.";
    }
  } else {
    // Inaccuracy / Mistake / Miss / Blunder
    const labelLower = classification.label.toLowerCase();
    const opener = classification.isMiss
      ? `${move.san} is a miss.`
      : `${move.san} is ${labelLower === "inaccuracy" ? "an inaccuracy" : `a ${labelLower}`}.`;

    if (forcedMate) {
      insight = `${opener} It allows ${mateIn ? `mate in ${mateIn}` : "a forced checkmate"}.`;
      emphasis = mateIn ? `mate in ${mateIn}` : "forced checkmate";
      tip = alt
        ? `Playing ${alt.san} was needed to stop the mating threat.`
        : "Always check your king's escape squares and opponent checks before moving.";
    } else if (classification.isMiss && alt) {
      insight = `${opener} You missed a chance with ${alt.san}, which ${alt.reason}.`;
      emphasis = alt.reason;
      tip = "Pause to scan for checks, captures, and double attacks when your opponent leaves targets.";
    } else if (replySummary.queenWin) {
      insight = `${opener} The opponent can win your queen with ${replySummary.queenWin.san}.`;
      emphasis = `win your queen with ${replySummary.queenWin.san}`;
      tip = alt
        ? `Instead, ${alt.san} keeps your queen safe and ${alt.reason}.`
        : "Double-check where your queen can be trapped or attacked before committing.";
    } else if (replyCapture) {
      insight = `${opener} ${replyCapture.text}`;
      emphasis = replyCapture.short;
      tip = alt
        ? `Playing ${alt.san} instead ${alt.reason}.`
        : "Check what your opponent can capture on the very next move before you play.";
    } else if (exposed.length) {
      insight = `${opener} ${exposed[0]}`;
      emphasis = exposed[0].replace(/^Your /, "");
      tip = alt
        ? `${alt.san} was better because it ${alt.reason}.`
        : "Before moving a piece, check if it was defending another piece or walking into an attack.";
    } else if (replySummary.net <= -2) {
      const lostPts = Math.abs(replySummary.net);
      insight = `${opener} After the best reply, you end up down ${lostPts} ${lostPts === 1 ? "point" : "points"} of material.`;
      emphasis = `down ${lostPts} ${lostPts === 1 ? "point" : "points"} of material`;
      tip = alt
        ? `${alt.san} avoids this loss and ${alt.reason}.`
        : "Count attackers and defenders carefully before entering a sequence of captures.";
    } else if (alt) {
      insight = `${opener} ${alt.san} was stronger because it ${alt.reason}.`;
      emphasis = alt.reason;
      tip = `Compare ${move.san} with ${alt.san} to see how the engine keeps more control.`;
    } else {
      insight = `${opener} This gives your opponent an easier game.`;
      emphasis = "gives your opponent an easier game";
      tip = "Look for moves that improve your worst-placed piece without creating weaknesses.";
    }
>>>>>>> flipboard
  }

  return {
    facts,
    insight,
    emphasis,
    tip,
    classification,
    bestAlternativeSan: alt?.san || null,
  };
}

export function formatPvLine(positionFen, pvUcis = [], maxMoves = 5) {
  if (!positionFen || !Array.isArray(pvUcis) || !pvUcis.length) {
    return { text: "", moves: [] };
  }
  const board = new Chess(positionFen);
  const fullMoveStart = Number(positionFen.split(" ")[5]) || 1;
  let moveNum = fullMoveStart;
  const parts = [];
  const moves = [];

  for (const uci of pvUcis.slice(0, maxMoves)) {
    const turn = board.turn();
    const move = moveFromUci(board, uci);
    if (!move) break;
    moves.push({
      from: move.from,
      to: move.to,
      san: move.san,
      color: turn,
    });
    if (turn === "w") {
      parts.push(`${moveNum}. ${move.san}`);
    } else if (parts.length === 0) {
      parts.push(`${moveNum}... ${move.san}`);
      moveNum += 1;
    } else {
      parts.push(move.san);
      moveNum += 1;
    }
  }

  return { text: parts.join(" "), moves };
}

const GM_PROFILES = {
  magnus: {
    name: "Magnus Carlsen",
    shortName: "Magnus",
    styleNote: "Magnus relentlessly squeezes every drop of positional and endgame pressure.",
  },
  hikaru: {
    name: "Hikaru Nakamura",
    shortName: "Hikaru",
    styleNote: "Hikaru thrives on sharp calculation, piece activity, and practical counterplay.",
  },
};

export function compareWithGrandmaster({
  positionFen,
  playedMove,
  bestMoveUci,
  bestPv = [],
  loss = 0,
  forcedMate = false,
  gmKey = "magnus",
}) {
  const gm = GM_PROFILES[gmKey] || GM_PROFILES.magnus;
  const before = new Chess(positionFen);
  const moverColor = before.turn();
  const pvLine = formatPvLine(positionFen, bestPv.length ? bestPv : [bestMoveUci].filter(Boolean), 5);
  const alt = bestMoveUci
    ? analyzeAlternative(positionFen, bestMoveUci, bestPv, moverColor)
    : null;
  const gmSan = alt?.san || pvLine.moves[0]?.san || "the top engine move";
  const matched = playedMove && bestMoveUci && playedMove.uci === bestMoveUci;

  let text = "";
  let emphasis = "";
  let tip = gm.styleNote;

  if (!playedMove) {
    text = `In this position, ${gm.name} would play ${gmSan}, which ${alt?.reason || "keeps maximum control"}.`;
    emphasis = gmSan;
    tip = pvLine.text ? `Expected line: ${pvLine.text}` : gm.styleNote;
  } else if (matched || loss < 0.15) {
    text = `Great minds think alike! ${gm.name} would also play ${playedMove.san} here — it's the cleanest way to ${alt?.reason || "maintain pressure"}.`;
    emphasis = playedMove.san;
    tip = pvLine.text ? `Follow-up line: ${pvLine.text}` : gm.styleNote;
  } else if (loss < 0.5) {
    text = `You played ${playedMove.san}, which is solid, though ${gm.name} would likely choose ${gmSan} because it ${alt?.reason || "keeps more flexibility"}.`;
    emphasis = gmSan;
    tip = pvLine.text ? `${gm.shortName}'s line: ${pvLine.text}` : gm.styleNote;
  } else if (forcedMate || loss >= 2) {
    text = `You played ${playedMove.san}, whereas ${gm.name} would spot ${gmSan} immediately — it ${alt?.reason || "avoids serious trouble"}.`;
    emphasis = gmSan;
    tip = pvLine.text ? `${gm.shortName}'s line: ${pvLine.text}` : gm.styleNote;
  } else {
    text = `You played ${playedMove.san}, while ${gm.name} would play ${gmSan} to ${alt?.reason || "keep the initiative"}.`;
    emphasis = gmSan;
    tip = pvLine.text ? `${gm.shortName}'s line: ${pvLine.text}` : gm.styleNote;
  }

  return {
    title: `Compare vs ${gm.shortName}`,
    text,
    emphasis,
    tip,
    gmName: gm.name,
    gmShortName: gm.shortName,
    gmSan,
    lineText: pvLine.text,
    pvMoves: pvLine.moves,
  };
}
