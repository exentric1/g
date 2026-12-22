import { Chess } from 'chess.js';

export type GameOutcome = 'WHITE_WIN' | 'BLACK_WIN' | 'DRAW' | 'ONGOING';

export interface ClockState {
  whiteMs: number;
  blackMs: number;
  turn: 'w' | 'b';
  lastTickAtMs: number;
  incrementMs: number;
}

export function computeElapsedClocks(clock: ClockState, nowMs: number): ClockState {
  const elapsed = Math.max(0, nowMs - clock.lastTickAtMs);
  const whiteMs = clock.turn === 'w' ? Math.max(0, clock.whiteMs - elapsed) : clock.whiteMs;
  const blackMs = clock.turn === 'b' ? Math.max(0, clock.blackMs - elapsed) : clock.blackMs;
  return { ...clock, whiteMs, blackMs, lastTickAtMs: nowMs };
}

export function applyServerMove(params: {
  fen: string;
  move: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' };
  clock: ClockState;
  nowMs: number;
}) {
  const synced = computeElapsedClocks(params.clock, params.nowMs);
  if (synced.whiteMs === 0) return { ok: false as const, reason: 'TIMEOUT_WHITE' };
  if (synced.blackMs === 0) return { ok: false as const, reason: 'TIMEOUT_BLACK' };

  const chess = new Chess(params.fen);
  const applied = chess.move(params.move);
  if (!applied) return { ok: false as const, reason: 'ILLEGAL_MOVE' };

  const nextClock: ClockState = {
    whiteMs: synced.turn === 'w' ? synced.whiteMs + synced.incrementMs : synced.whiteMs,
    blackMs: synced.turn === 'b' ? synced.blackMs + synced.incrementMs : synced.blackMs,
    turn: chess.turn(),
    lastTickAtMs: params.nowMs,
    incrementMs: synced.incrementMs,
  };

  let outcome: GameOutcome = 'ONGOING';
  let reason: string | null = null;

  if (chess.isCheckmate()) {
    outcome = applied.color === 'w' ? 'WHITE_WIN' : 'BLACK_WIN';
    reason = 'CHECKMATE';
  } else if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
    outcome = 'DRAW';
    reason = chess.isStalemate()
      ? 'STALEMATE'
      : chess.isThreefoldRepetition()
        ? 'THREEFOLD_REPETITION'
        : chess.isInsufficientMaterial()
          ? 'INSUFFICIENT_MATERIAL'
          : 'DRAW';
  }

  return {
    ok: true as const,
    fen: chess.fen(),
    san: applied.san,
    uci: `${applied.from}${applied.to}${applied.promotion ?? ''}`,
    inCheck: chess.inCheck(),
    clock: nextClock,
    outcome,
    reason,
  };
}

export function calculateEloDelta(ratingA: number, ratingB: number, scoreA: 1 | 0.5 | 0, kFactor = 24): number {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  return Math.round(kFactor * (scoreA - expectedA));
}
