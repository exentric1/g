# CHESS ARENA — Starter Monorepo

## Быстрый старт (локально)

1. Скопируйте `.env.example` в `.env`:
   ```bash
   cp .env.example .env
   ```
2. Поднимите PostgreSQL и Redis:
   ```bash
   docker compose up -d postgres redis
   ```
3. Установите зависимости и примените схему Prisma:
   ```bash
   npm install
   npx prisma migrate dev --schema=packages/db/prisma/schema.prisma
   ```

## Структура архива
- `docker-compose.yml` — PostgreSQL 16 + Redis 7
- `.env.example` — переменные окружения
- `package.json` — корневая конфигурация workspaces
- `packages/db/prisma/schema.prisma` — полная схема БД
- `packages/chess-core/src/engine.ts` — серверная валидация ходов, часы и ELO
- `apps/api/src/chess/stockfish.service.ts` — сервис интеграции со Stockfish
- `apps/web/components/ChessBoard.tsx` — интерактивная доска с поддержкой превращения, подсветки и drag-and-drop
