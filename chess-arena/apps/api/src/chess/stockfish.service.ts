import { Injectable } from '@nestjs/common';
import { spawn } from 'child_process';

export interface EngineEval {
  bestMove: string;
  scoreCp: number | null;
  mateIn: number | null;
}

const SKILL_LEVELS: Record<number, { skill: number; depth: number; moveTimeMs: number }> = {
  1: { skill: 0, depth: 3, moveTimeMs: 120 },
  2: { skill: 4, depth: 6, moveTimeMs: 250 },
  3: { skill: 8, depth: 9, moveTimeMs: 450 },
  4: { skill: 12, depth: 12, moveTimeMs: 800 },
  5: { skill: 16, depth: 15, moveTimeMs: 1200 },
  6: { skill: 19, depth: 18, moveTimeMs: 1800 },
  7: { skill: 20, depth: 22, moveTimeMs: 2500 },
};

@Injectable()
export class StockfishService {
  evaluatePosition(fen: string, level = 5): Promise<EngineEval> {
    const cfg = SKILL_LEVELS[level] ?? SKILL_LEVELS[5];

    return new Promise((resolve, reject) => {
      const engine = spawn(process.env.STOCKFISH_PATH || 'stockfish');
      let bestMove = '';
      let scoreCp: number | null = null;
      let mateIn: number | null = null;

      const timer = setTimeout(() => {
        engine.kill('SIGKILL');
        reject(new Error('Stockfish timeout'));
      }, cfg.moveTimeMs + 5000);

      engine.stdout.on('data', (chunk: Buffer) => {
        const lines = chunk.toString().split('\n');
        for (const raw of lines) {
          const line = raw.trim();
          const scoreMatch = line.match(/score (cp|mate) (-?\d+)/);
          if (scoreMatch) {
            const val = Number(scoreMatch[2]);
            if (scoreMatch[1] === 'cp') {
              scoreCp = val;
              mateIn = null;
            } else {
              mateIn = val;
              scoreCp = null;
            }
          }
          if (line.startsWith('bestmove ')) {
            bestMove = line.split(' ')[1] || '';
            clearTimeout(timer);
            engine.stdin.write('quit\n');
            engine.kill();
            resolve({ bestMove, scoreCp, mateIn });
          }
        }
      });

      engine.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });

      engine.stdin.write('uci\n');
      engine.stdin.write(`setoption name Skill Level value ${cfg.skill}\n`);
      engine.stdin.write(`position fen ${fen}\n`);
      engine.stdin.write(`go depth ${cfg.depth} movetime ${cfg.moveTimeMs}\n`);
    });
  }
}
