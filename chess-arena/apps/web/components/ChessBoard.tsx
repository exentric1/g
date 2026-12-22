'use client';

import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface ChessBoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  lastMove?: { from: string; to: string } | null;
  showCoordinates?: boolean;
  highlightLegal?: boolean;
  disabled?: boolean;
  onMove: (move: { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }) => void;
}

export function ChessBoard({
  fen,
  orientation = 'white',
  lastMove,
  showCoordinates = true,
  highlightLegal = true,
  disabled = false,
  onMove,
}: ChessBoardProps) {
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);
  const board = chess.board();
  const inCheck = chess.inCheck();
  const turn = chess.turn();

  const legalTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    const moves = chess.moves({ square: selected, verbose: true });
    return new Set(moves.map((m) => m.to));
  }, [chess, selected]);

  const orderedRanks = orientation === 'white' ? RANKS : [...RANKS].reverse();
  const orderedFiles = orientation === 'white' ? FILES : [...FILES].reverse();

  function handleSquareClick(sq: Square) {
    if (disabled) return;

    if (selected && legalTargets.has(sq)) {
      const piece = chess.get(selected);
      const isPromo =
        piece?.type === 'p' && ((piece.color === 'w' && sq[1] === '8') || (piece.color === 'b' && sq[1] === '1'));

      if (isPromo) {
        setPendingPromo({ from: selected, to: sq });
        return;
      }

      onMove({ from: selected, to: sq });
      setSelected(null);
      return;
    }

    const piece = chess.get(sq);
    if (piece && piece.color === turn) {
      setSelected(sq);
    } else {
      setSelected(null);
    }
  }

  return (
    <div className="relative aspect-square w-full max-w-[640px] select-none touch-none overflow-hidden rounded-xl shadow-2xl">
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {orderedRanks.map((rank, rIdx) =>
          orderedFiles.map((file, fIdx) => {
            const sq = `${file}${rank}` as Square;
            const boardRow = RANKS.indexOf(rank);
            const boardCol = FILES.indexOf(file);
            const piece = board[boardRow]?.[boardCol];
            const isLight = (rIdx + fIdx) % 2 === 0;
            const isSelected = selected === sq;
            const isLast = lastMove?.from === sq || lastMove?.to === sq;
            const isLegal = highlightLegal && legalTargets.has(sq);
            const isKingInCheck = inCheck && piece?.type === 'k' && piece.color === turn;

            return (
              <button
                key={sq}
                type="button"
                onClick={() => handleSquareClick(sq)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (selected && selected !== sq) {
                    setSelected(selected);
                    handleSquareClick(sq);
                  }
                }}
                className={[
                  'relative flex items-center justify-center text-3xl sm:text-5xl transition-colors',
                  isLight ? 'bg-[var(--board-light)]' : 'bg-[var(--board-dark)]',
                  isSelected ? 'ring-2 ring-inset ring-[var(--accent-primary)]' : '',
                  isLast ? 'bg-[var(--sq-last-move)]' : '',
                  isKingInCheck ? 'bg-[var(--sq-check)]' : '',
                ].join(' ')}
              >
                {showCoordinates && fIdx === 0 && (
                  <span className="pointer-events-none absolute left-1 top-0.5 text-[10px] font-semibold opacity-70">
                    {rank}
                  </span>
                )}
                {showCoordinates && rIdx === 7 && (
                  <span className="pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-semibold opacity-70">
                    {file}
                  </span>
                )}
                {isLegal && (
                  <span
                    className={
                      piece
                        ? 'pointer-events-none absolute inset-1 rounded-full border-4 border-black/25'
                        : 'pointer-events-none h-3.5 w-3.5 rounded-full bg-black/25'
                    }
                  />
                )}
                {piece && (
                  <span
                    draggable={!disabled}
                    onDragStart={() => setSelected(sq)}
                    className="z-10 cursor-grab active:cursor-grabbing"
                  >
                    {piece.color === 'w' ? piece.type.toUpperCase() : piece.type}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>

      {pendingPromo && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="flex gap-2 rounded-xl bg-zinc-900 p-3 shadow-xl">
            {(['q', 'r', 'b', 'n'] as const).map((promo) => (
              <button
                key={promo}
                type="button"
                onClick={() => {
                  onMove({ from: pendingPromo.from, to: pendingPromo.to, promotion: promo });
                  setPendingPromo(null);
                  setSelected(null);
                }}
                className="rounded-lg bg-zinc-800 px-4 py-2 text-lg font-bold uppercase text-white hover:bg-emerald-600"
              >
                {promo}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
