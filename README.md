# BAOS Studio

Autonomous editorial operations platform for media companies.

**Status:** Editorial Brain + Creative Engine (ingestão → knowledge → package → compose → render).

## Stack

- **Monorepo:** Turborepo + pnpm
- **API / Workers:** NestJS + TypeScript
- **Database:** PostgreSQL + Prisma
- **Cache / Queues (infra):** Redis
- **Logger:** Pino (nestjs-pino)

## Prerequisites

- Node.js 20+ (see `.nvmrc`)
- pnpm 9+
- Docker (PostgreSQL + Redis)

## Quick start

```bash
# One-time setup (install, docker, migrate, build)
bash scripts/dev-setup.sh

# Start API (port 3000) + workers (port 3001)
pnpm dev

# Verify health
pnpm smoke:health
# → OK — http://localhost:3000/health (db: up, redis: up)
```

### Manual setup

```bash
cp .env.example .env
pnpm install
docker compose -f infra/docker/docker-compose.yml up -d
pnpm db:generate
pnpm db:migrate:deploy
pnpm build
pnpm dev
```

## Workspace layout

| Path                | Purpose                                             |
| ------------------- | --------------------------------------------------- |
| `apps/api`          | REST API (ingestion, knowledge, editorial, creative engine) |
| `apps/workers`      | BullMQ workers (collect, knowledge extraction)      |
| `packages/creative-engine` | Asset selector, composer, carousel renderer |
| `packages/agents`   | Editorial + creative agents                       |
| `packages/database` | Prisma schema + client                              |
| `configs/organizations` | Presenter datasets versionados (Maya)         |
| `infra/docker`      | PostgreSQL + Redis compose                          |
| `storage/`          | Runtime blobs + presenter visual memory (parcial gitignore) |
| `docs/`             | Architecture & roadmap                              |

See [docs/monorepo/ESTRUTURA.md](docs/monorepo/ESTRUTURA.md) for the full tree.

## Scripts

| Command                  | Description                  |
| ------------------------ | ---------------------------- |
| `pnpm dev`               | Start all apps in watch mode |
| `pnpm build`             | Build all packages and apps  |
| `pnpm lint`              | ESLint across workspace      |
| `pnpm test`              | Unit tests                   |
| `pnpm typecheck`         | TypeScript check             |
| `pnpm db:generate`       | Generate Prisma client       |
| `pnpm db:migrate`        | Dev migrations               |
| `pnpm db:migrate:deploy` | Apply migrations (CI/prod)   |
| `pnpm smoke:health`      | Smoke test `/health`         |

## Environment variables

Copy `.env.example` → `.env`. All variables use the `BAOS_` prefix.

| Variable            | Description                         |
| ------------------- | ----------------------------------- |
| `BAOS_DATABASE_URL` | PostgreSQL connection string        |
| `BAOS_REDIS_URL`    | Redis connection string             |
| `BAOS_PORT`         | API port (default 3000)             |
| `BAOS_WORKERS_PORT` | Workers health port (default 3001)  |
| `BAOS_LOG_LEVEL`    | Pino log level                      |
| `BAOS_LOG_PRETTY`   | Pretty logs in dev (`true`/`false`) |
| `OPENAI_API_KEY`    | LLM + image generation (OpenAI)     |
| `BAOS_LLM_PROVIDER` | `OPENAI` (default)                  |
| `BAOS_LLM_MODEL`    | e.g. `gpt-4o-mini`                  |
| `BAOS_IMAGE_PROVIDER` | `OPENAI`                            |
| `BAOS_IMAGE_MODEL`  | e.g. `gpt-image-1` or `dall-e-3`    |
| `BAOS_WORKSPACE_ROOT` | Repo root (Presenter Dataset Maya) |
| `BAOS_STORAGE_ROOT` | Runtime storage (default `../../storage` from `apps/api`) |
| `BAOS_ORGANIZATIONS_ROOT` | Configs orgs (default `../../configs/organizations`) |
| `BAOS_DEFAULT_PRESENTER_ID` | Default `maya-tavares`          |

## Health endpoints

| Service | URL                                |
| ------- | ---------------------------------- |
| API     | `GET http://localhost:3000/health` |
| Workers | `GET http://localhost:3001/health` |

Response (healthy):

```json
{
  "status": "ok",
  "info": {
    "db": { "status": "up" },
    "redis": { "status": "up" }
  }
}
```

## News Ingestion Engine

Pipeline: **Knowledge Source → Collector → RawContent → ContentItem → KnowledgeExtractionAgent → EditorialKnowledge**

Connectors: `HtmlCollector` (Formula1) · `ApiCollector` (OpenF1, future)

```bash
pnpm db:migrate:deploy
pnpm db:seed

pnpm agent:collector -- --source=formula1

# Backfill Formula1 archive (pages 1–200, all articles per page)
BAOS_FORMULA1_END_PAGE=200 BAOS_INGESTION_COLLECT_LIMIT=0 BAOS_FORMULA1_PAGE_DELAY_MS=5000 \
  pnpm agent:collector -- --source=formula1 --start-page=1 --end-page=200 --limit=0

curl -X POST "http://localhost:3000/api/v1/ingestion/collect?source=formula1&limit=3"
curl http://localhost:3000/api/v1/ingestion/contents
```

Knowledge API: `GET /api/v1/knowledge`, `GET /api/v1/knowledge/:id`, `POST /api/v1/knowledge/extract` (body: `{ "contentItemId": "..." }`).

| Env | Default | Description |
|-----|---------|-------------|
| `BAOS_FORMULA1_START_PAGE` | `1` | First listing page |
| `BAOS_FORMULA1_END_PAGE` | `1` | Last listing page (inclusive) |
| `BAOS_FORMULA1_PAGE_DELAY_MS` | `0` | Pause between listing pages |
| `BAOS_FORMULA1_STOP_ON_EMPTY_PAGE` | `true` | Stop early when a page has no new URLs |
| `BAOS_INGESTION_COLLECT_LIMIT` | `10` | Max articles per listing page (`0` = all) |

Collectors live under `packages/collector/src/collectors/` (`formula1`, `fia`, `motogp`, …).
Formula1 scrapes `https://www.formula1.com/en/latest?page={n}` via `HtmlCollector`. Images are stored under `storage/media/formula1/{contentItemId}/` with metadata in `media_assets`.

## Creative Engine — fluxo via curl

Pipeline completo até slides finais 4:5 (PNG):

```
Coleta → Knowledge → Editorial Package → Compose → Render → Final Slides
```

**Pré-requisitos:** API (`:3000`) e **workers** rodando, Postgres + Redis, `OPENAI_API_KEY` configurada. Para render com Maya, `BAOS_WORKSPACE_ROOT` deve apontar para a raiz do repositório (onde ficam `configs/` e `storage/`).

```bash
export BASE="http://localhost:3000"
```

### 0. Health

```bash
curl -s "$BASE/health" | jq
```

### 1. Coletar notícias (async — requer workers)

```bash
curl -s -X POST "$BASE/api/v1/ingestion/collect?source=formula1&limit=3" | jq
export COLLECT_EXECUTION_ID="<executionId>"

# Poll até status = completed
curl -s "$BASE/api/v1/executions/$COLLECT_EXECUTION_ID" | jq '.status, .error'
```

### 2. Obter contentItemId

```bash
curl -s "$BASE/api/v1/ingestion/contents?limit=5" | jq '.[0] | {id, title, sourceUrl}'
export CONTENT_ITEM_ID="<uuid>"
```

### 3. Extrair knowledge (async — requer workers)

```bash
curl -s -X POST "$BASE/api/v1/knowledge/extract" \
  -H "Content-Type: application/json" \
  -d "{\"contentItemId\":\"$CONTENT_ITEM_ID\"}" | jq
export KNOWLEDGE_EXECUTION_ID="<executionId>"

curl -s "$BASE/api/v1/executions/$KNOWLEDGE_EXECUTION_ID" | jq '.status, .error'

# Confirmar knowledge completed
curl -s "$BASE/api/v1/knowledge?limit=5" | jq \
  '.[] | select(.contentItemId=="'"$CONTENT_ITEM_ID"'") | {id, processingStatus}'
```

### 4. Criar Editorial Package (sync — pode levar 1–3 min)

A API usa o `EditorialKnowledge` `completed` mais recente do `contentItemId`.

```bash
curl -s -X POST "$BASE/api/v1/editorial/packages/create" \
  -H "Content-Type: application/json" \
  -d "{\"contentItemId\":\"$CONTENT_ITEM_ID\"}" \
  --max-time 600 | jq '{id, status, editorialTitle, slideCount}'
export PACKAGE_ID="<uuid>"
```

### 5. Creative Compose (sync)

Asset Selector → Composition Planner → Prompt Composer → persiste `CreativePlan`.

```bash
curl -s -X POST "$BASE/api/v1/editorial/packages/$PACKAGE_ID/creative/compose" \
  --max-time 120 | jq '{creativePlanId: .id, editorialPackageId, status, presenter: {canUse: .metadata.presenterCanUse, hasReferences: .metadata.presenterHasReferences}}'
```

Esperado: `status: "COMPOSED"`. O campo `id` na resposta é o **creative plan** — para `/render` use sempre o mesmo `$PACKAGE_ID` (editorial package), não o `creativePlanId`. Maya só entra se houver referências em `configs/organizations/box-aberto/presenters/maya-tavares/references/`.

### 6. Render final (sync — pode levar vários minutos)

GPT Images com referências visuais → PNG 1080×1350 (sem overlay de texto no renderer).

```bash
curl -s -X POST "$BASE/api/v1/editorial/packages/$PACKAGE_ID/render" \
  --max-time 900 | jq '{packageId, status, engine, slides: [.slides[] | {slideIndex, status, localPath}]}'
```

**Exige compose antes.** Não publica em rede social.

### 7. Listar slides finais

```bash
curl -s "$BASE/api/v1/editorial/packages/$PACKAGE_ID/final-slides" | jq
```

Arquivos em `storage/generated/editorial-packages/{PACKAGE_ID}/final/{slideIndex}.png` (relativo a `BAOS_STORAGE_ROOT`).

### Atalho (package já existente)

```bash
export PACKAGE_ID="<uuid>"
curl -s -X POST "$BASE/api/v1/editorial/packages/$PACKAGE_ID/creative/compose" --max-time 120 | jq
curl -s -X POST "$BASE/api/v1/editorial/packages/$PACKAGE_ID/render" --max-time 900 | jq
curl -s "$BASE/api/v1/editorial/packages/$PACKAGE_ID/final-slides" | jq
```

### Endpoints úteis

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/api/v1/editorial/packages` | Listar packages |
| `GET` | `/api/v1/editorial/packages/:id` | Detalhe do package |
| `POST` | `/api/v1/editorial/packages/:id/creative/compose` | Gerar `CreativePlan` |
| `POST` | `/api/v1/editorial/packages/:id/render` | Renderizar slides finais |
| `GET` | `/api/v1/editorial/packages/:id/final-slides` | Listar PNGs finais |
| `GET` | `/api/v1/editorial/packages/:id/assets` | Assets legados (deprecated) |
| `GET` | `/api/v1/executions/:id` | Status de jobs async |

### Erros comuns

| Mensagem | Causa |
|----------|--------|
| `Creative plan not found. Run .../creative/compose first` | Pulou o passo 5 |
| `Editorial package is not ready for creative composition` | Package sem `status: completed` |
| `Completed EditorialKnowledge not found` | Knowledge ainda não terminou |
| Execution fica `queued` | Workers não estão rodando |
| `presenterCanUse: false` | Refs da Maya ausentes ou `BAOS_WORKSPACE_ROOT` incorreto |

Ver também: [SPRINT-F-CREATIVE-ENGINE.md](docs/architecture/SPRINT-F-CREATIVE-ENGINE.md).

## Documentation

- [Architecture](docs/architecture/README.md)
- [Roadmap](docs/roadmap/ROADMAP.md)
- [Monorepo structure](docs/monorepo/ESTRUTURA.md)

## License

Private — Box Aberto / BAOS Studio.
