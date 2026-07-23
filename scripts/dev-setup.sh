#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> BAOS Studio — dev setup"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm is required. Install: npm install -g pnpm"
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required for PostgreSQL and Redis."
  exit 1
fi

echo "==> Installing dependencies"
pnpm install

if [ ! -f .env ]; then
  echo "==> Creating .env from .env.example"
  cp .env.example .env
fi

echo "==> Starting infrastructure (PostgreSQL + Redis)"
docker compose -f infra/docker/docker-compose.yml up -d

echo "==> Waiting for PostgreSQL..."
until docker exec baos-postgres pg_isready -U baos -d baos >/dev/null 2>&1; do
  sleep 1
done

echo "==> Generating Prisma client"
pnpm db:generate

echo "==> Running migrations"
pnpm db:migrate:deploy

echo "==> Building workspace"
pnpm build

echo ""
echo "Setup complete."
echo "  pnpm dev          — start API + workers"
echo "  pnpm smoke:health — verify /health"
echo ""
