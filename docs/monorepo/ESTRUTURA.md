# BAOS Studio — Estrutura do Monorepo (Turborepo)

Proposta de estrutura física do repositório, alinhada à [arquitetura](../architecture/README.md), [roadmap](../roadmap/ROADMAP.md) e [ADRs](../architecture/11-decisoes-tecnicas.md).

**Stack de monorepo:** Turborepo + pnpm workspaces + TypeScript  
**Versão:** 1.0.0  
**Status:** Proposta (pré-implementação)

---

## 1. Visão da raiz

```
baos-studio/
├── apps/                    # Aplicações deployáveis (processos)
├── packages/                # Bibliotecas internas compartilhadas
├── configs/                 # Configuração versionada por tenant (dados, não código)
├── infra/                   # Infraestrutura como código e runtime local
├── storage/                 # Artefatos locais de desenvolvimento (gitignored)
├── docs/                    # Documentação técnica e operacional
├── scripts/                 # Automação CLI (seed, smoke, import)
│
├── turbo.json               # Pipeline Turborepo (build, test, lint, dev)
├── package.json             # Workspace root — scripts globais
├── pnpm-workspace.yaml      # Declaração de workspaces
├── .nvmrc                   # Node.js 20 LTS
├── .env.example             # Template de variáveis (sem secrets)
├── .gitignore
└── README.md                # Setup rápido → link para docs
```

### Por que Turborepo

| Benefício             | Aplicação no BAOS                                           |
| --------------------- | ----------------------------------------------------------- |
| Cache incremental     | Builds de `packages/*` não rebuildam apps se unchanged      |
| Task graph            | `build` packages antes de apps; `test` paralelo por package |
| Dev orchestration     | `turbo dev` sobe api + workers simultaneamente              |
| Boundaries explícitos | Packages com `package.json` own deps — lint de imports      |

**Justificativa:** Turborepo adiciona orquestração sobre pnpm workspaces sem complexidade de Nx. Adequado para time pequeno com múltiplos deployables (api, workers, admin).

---

## 2. Pipeline Turborepo (conceitual)

Tasks globais definidas em `turbo.json`:

| Task               | Dependências          | Outputs cacheados         |
| ------------------ | --------------------- | ------------------------- |
| `build`            | `^build` (deps first) | `dist/**`                 |
| `dev`              | —                     | não cacheado (persistent) |
| `lint`             | —                     | —                         |
| `test`             | `^build`              | coverage                  |
| `test:integration` | `^build`              | —                         |
| `typecheck`        | `^build`              | —                         |
| `db:generate`      | —                     | `node_modules/.prisma/**` |
| `db:migrate`       | —                     | não cacheado              |

Scripts root (`package.json`):

| Script            | Ação                         |
| ----------------- | ---------------------------- |
| `pnpm dev`        | `turbo dev` — api + workers  |
| `pnpm build`      | `turbo build`                |
| `pnpm test`       | `turbo test`                 |
| `pnpm lint`       | `turbo lint`                 |
| `pnpm db:migrate` | migrate via `@baos/database` |
| `pnpm db:seed`    | `scripts/db-seed`            |
| `pnpm smoke:e2e`  | `scripts/smoke-e2e`          |

---

## 3. `apps/` — Aplicações deployáveis

Processos independentes que consomem `packages/*`. Cada app possui `package.json`, entrypoint próprio e Dockerfile futuro.

```
apps/
├── api/                         # Sprint S01+
├── workers/                     # Sprint S07+
├── admin/                       # Sprint S22+ (Fase 2)
└── workers-video/               # Sprint S23+ (Fase 3, opcional split)
```

### 3.1 `apps/api`

| Aspecto              | Detalhe                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| **Responsabilidade** | HTTP REST API, webhooks inbound, autenticação, triggers de workflow     |
| **Runtime**          | NestJS — processo long-lived                                            |
| **Porta default**    | 3000                                                                    |
| **Deploy**           | Container `baos-api` — scale horizontal independente                    |
| **Importa**          | Todos os módulos NestJS de bounded context; `@baos/database`, `@baos/*` |

**Conteúdo interno:**

```
apps/api/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── common/                  # guards, filters, interceptors, pipes
│   ├── modules/                 # 1 pasta = 1 bounded context
│   │   ├── iam/
│   │   ├── tenant/
│   │   ├── domain-config/
│   │   ├── ingestion/
│   │   ├── knowledge/
│   │   ├── intelligence/
│   │   ├── editorial/
│   │   ├── art/
│   │   ├── publishing/
│   │   ├── analytics/
│   │   ├── workflow/
│   │   └── agent/
│   └── infrastructure/          # database, queue, storage, llm, observability modules
├── test/
│   ├── integration/
│   └── e2e/
├── nest-cli.json
├── tsconfig.json
├── package.json
└── Dockerfile                     # Fase prod (S26)
```

**Justificativa:** API fina — sem lógica de negócio em controllers. Workers compartilham modules via futura extração para `packages/nest-modules` se duplicação surgir; inicialmente workers importam de path alias ou package `@baos/application` (Fase 2 se necessário).

---

### 3.2 `apps/workers`

| Aspecto              | Detalhe                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| **Responsabilidade** | BullMQ consumers — workflow, collect, llm, art, publish, analytics      |
| **Runtime**          | NestJS — mesmo padrão de modules, entrypoint distinto                   |
| **Deploy**           | Container `baos-workers` — scale por fila                               |
| **Importa**          | Mesmos domain modules que api; **sem** controllers HTTP (exceto health) |

```
apps/workers/
├── src/
│   ├── main.ts
│   ├── workers.module.ts
│   ├── consumers/
│   │   ├── workflow.consumer.ts
│   │   ├── collect.consumer.ts
│   │   ├── llm.consumer.ts
│   │   ├── art.consumer.ts
│   │   ├── publish.consumer.ts
│   │   └── analytics.consumer.ts
│   └── health/                  # GET /health para k8s liveness
├── package.json
└── Dockerfile
```

**Justificativa:** Separação API/workers ([ADR-020](../architecture/11-decisoes-tecnicas.md#adr-020-separação-api-server--worker-process)). LLM e render não bloqueiam HTTP.

---

### 3.3 `apps/admin` (Fase 2)

| Aspecto              | Detalhe                                                        |
| -------------------- | -------------------------------------------------------------- |
| **Responsabilidade** | UI operacional — aprovar drafts, monitorar runs, config tenant |
| **Runtime**          | Next.js App Router                                             |
| **Deploy**           | Static/SSR container ou Vercel                                 |
| **Comunicação**      | Consome `apps/api` REST — zero lógica de domínio própria       |

**Justificativa:** Admin é presentation layer. Toda regra permanece na API ([Clean Architecture](../architecture/10-padroes.md)).

---

### 3.4 `apps/workers-video` (Fase 3, condicional)

| Aspecto                | Detalhe                                                                           |
| ---------------------- | --------------------------------------------------------------------------------- |
| **Responsabilidade**   | Pool dedicado ffmpeg/video — CPU-heavy                                            |
| **Trigger de criação** | Sprint S23 — fila `video` satura workers gerais                                   |
| **Alternativa**        | Concurrency limit na fila `video` dentro de `apps/workers` até pressão comprovada |

**Justificativa:** Bulkhead pattern — vídeo não compete com publish/collect ([padrões de resiliência](../architecture/10-padroes.md)).

---

## 4. `packages/` — Bibliotecas internas

Código compartilhado entre apps. Publicação npm externa **não** é objetivo — workspace protocol `@baos/*`.

```
packages/
├── domain/                      # Sprint S02+
├── shared/                      # Sprint S01+
├── database/                    # Sprint S02+ (Prisma)
├── workflow-engine/             # Sprint S07+
├── llm-gateway/                 # Sprint S06+
├── agent-runtime/               # Sprint S08+
├── eslint-config/               # Sprint S01+
└── tsconfig/                    # Sprint S01+
```

### 4.1 `@baos/shared`

| Responsabilidade   | Conteúdo                                                           |
| ------------------ | ------------------------------------------------------------------ |
| Tipos transversais | Branded IDs (`OrganizationId`, `RunId`), `Result<T,E>`, pagination |
| Utilitários puros  | dates, hash, id generation                                         |
| Constantes         | queue names, error codes base                                      |
| **Proibido**       | Lógica de domínio, deps NestJS/Prisma                              |

**Consumidores:** todos os packages e apps.

---

### 4.2 `@baos/domain`

| Responsabilidade | Conteúdo                                                          |
| ---------------- | ----------------------------------------------------------------- |
| Domain puro      | Entities, value objects, domain events, repository **interfaces** |
| State machines   | Transitions de Draft, Publication, Run (lógica pura)              |
| **Proibido**     | NestJS, Prisma, HTTP, LLM SDKs                                    |
| **Depende de**   | `@baos/shared` apenas                                             |

**Justificativa:** Domain testável sem infra ([ADR-017](../architecture/11-decisoes-tecnicas.md#adr-017-monorepo-com-packages-compartilhados)). Pré-requisito para extração futura a microservice.

```
packages/domain/
├── src/
│   ├── tenant/
│   ├── knowledge/
│   ├── editorial/
│   ├── workflow/
│   └── index.ts
├── package.json
└── tsconfig.json
```

---

### 4.3 `@baos/database`

| Responsabilidade | Conteúdo                                                                              |
| ---------------- | ------------------------------------------------------------------------------------- |
| Prisma schema    | Single source of truth DDL ([modelo de dados](../architecture/12-modelo-de-dados.md)) |
| Migrations       | `prisma/migrations/`                                                                  |
| Client export    | `PrismaService` wrapper, transaction helper                                           |
| Seed entry       | delega para `scripts/db-seed`                                                         |

```
packages/database/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── client.ts
│   ├── transaction.ts
│   └── tenant-scope.ts          # helper organization_id + RLS session var
├── package.json
└── tsconfig.json
```

**Justificativa:** Schema centralizado evita drift. Apps importam client; não duplicam schema. Migrações rodam via `pnpm db:migrate` no root.

---

### 4.4 `@baos/workflow-engine`

| Responsabilidade        | Conteúdo                                      |
| ----------------------- | --------------------------------------------- |
| DAG parser              | Interpreta WorkflowDefinition YAML/JSON       |
| State machine           | Run / RunStep transitions                     |
| Step executor interface | Plug para agent, noop, gate, parallel         |
| Variable resolver       | `{{steps.x.output.y}}`                        |
| **Depende de**          | `@baos/domain`, `@baos/shared`                |
| **Proibido**            | NestJS, BullMQ (adapter fica em apps/workers) |

**Justificativa:** Lógica complexa isolada para testes extensivos sem boot NestJS.

---

### 4.5 `@baos/llm-gateway`

| Responsabilidade                                    | Conteúdo                  |
| --------------------------------------------------- | ------------------------- |
| Provider adapters                                   | OpenAI, Anthropic, Google |
| ModelRouter, TokenBudget                            | routing e quotas          |
| OutputValidator                                     | Zod structured output     |
| AuditLogger                                         | prompt hash, tokens, cost |
| `complete()`, `completeStructured()`, `embed()`     | API pública               |
| **Único package** autorizado a importar SDKs de LLM |

**Justificativa:** [ADR-008](../architecture/11-decisoes-tecnicas.md#adr-008-llm-gateway-como-único-ponto-de-integração-ia).

---

### 4.6 `@baos/agent-runtime`

| Responsabilidade        | Conteúdo                                            |
| ----------------------- | --------------------------------------------------- |
| Agent Registry lookup   | resolve platform vs tenant agent                    |
| Input/output validation | Zod schemas from registry                           |
| Execution orchestration | LLM via gateway, heuristic handlers                 |
| **Depende de**          | `@baos/llm-gateway`, `@baos/domain`, `@baos/shared` |

---

### 4.7 `@baos/eslint-config` e `@baos/tsconfig`

| Package         | Responsabilidade                                                                   |
| --------------- | ---------------------------------------------------------------------------------- |
| `eslint-config` | Rules compartilhadas — inclui rule custom: ban `openai` import outside llm-gateway |
| `tsconfig`      | `base.json`, `nestjs.json`, `library.json`, `nextjs.json`                          |

**Justificativa:** Consistência cross-workspace; enforcement de boundaries via lint.

---

### Grafo de dependências (packages)

```
shared ◄── domain ◄── workflow-engine
  ▲          ▲
  │          │
  └── llm-gateway ◄── agent-runtime
  ▲
  └── database (shared types only)
```

Apps importam: `database`, `domain`, `workflow-engine`, `llm-gateway`, `agent-runtime`, `shared`.

**Regra:** `domain` não importa nenhum outro `@baos/*` exceto `shared`.

---

## 5. `configs/` — Configuração por tenant

Dados versionados em Git — **não** é código executável. Box Aberto e futuros tenants vivem aqui.

```
configs/
├── platform/                    # Defaults globais da plataforma
│   ├── agents/                  # Agent definitions seed (YAML)
│   ├── prompts/                 # Prompt templates platform default
│   └── workflows/               # Workflow library (reusable)
└── tenants/
    └── box-aberto/
        ├── domain-profile.yaml
        ├── workflows/
        │   ├── ingest-and-enrich.yaml
        │   ├── suggest-draft.yaml
        │   └── box-aberto-editorial-loop.yaml
        ├── templates/
        │   └── instagram-post.json
        └── prompts/
            └── editorial-writer.override.yaml
```

| Responsabilidade            | Detalhe                                                        |
| --------------------------- | -------------------------------------------------------------- |
| **DomainProfile**           | Taxonomia, fontes, voice, policies — zero F1 no código         |
| **Workflows**               | Definições declarativas consumidas pelo Workflow Engine        |
| **Templates**               | Visual templates Art module                                    |
| **Prompt overrides**        | Tenant customiza tom sem alterar platform prompt               |
| **Runtime source of truth** | PostgreSQL — YAML importado via `scripts/import-tenant-config` |
| **Secrets**                 | **Nunca** aqui — apenas refs; tokens em env vars               |

**Justificativa:** [ADR-019](../architecture/11-decisoes-tecnicas.md#adr-019-domainprofile-como-configuração-de-nicho). Git versiona config; DB opera runtime.

---

## 6. `infra/` — Infraestrutura

Everything needed to **run** and **deploy** the platform — not application business logic.

```
infra/
├── docker/
│   ├── docker-compose.yml           # dev: postgres, redis, (optional n8n)
│   ├── docker-compose.test.yml      # CI: testcontainers equivalent
│   └── Dockerfile.node-base         # shared base image (Fase prod)
├── n8n/
│   ├── README.md                    # como conectar n8n ao BAOS
│   └── flows/                       # exports JSON (backup, versionados)
├── terraform/                       # Fase prod (S26+) — vazio inicialmente
│   └── README.md                    # placeholder + decisão cloud
├── k8s/                             # Fase prod — manifests futuros
│   └── README.md
└── observability/
    ├── otel-collector.config.yaml   # dev tracing
    └── prometheus.rules.yml         # alert rules (S26)
```

### 6.1 `infra/docker`

| Responsabilidade                                                |
| --------------------------------------------------------------- |
| Ambiente local reproduzível (`docker compose up`)               |
| Serviços: PostgreSQL 16, Redis 7, n8n (profile optional)        |
| Volumes nomeados para persistência dev                          |
| **Não contém** código da aplicação — apenas serviços de suporte |

**Justificativa:** Dev onboarding Sprint S01 — clone → compose → migrate → dev.

---

### 6.2 `infra/n8n`

| Responsabilidade                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------- |
| Documentação integração periférica ([ADR-006](../architecture/11-decisoes-tecnicas.md#adr-006-n8n-como-adapter-periférico)) |
| Export de flows n8n versionados (backup)                                                                                    |
| **Proibido** lógica de workflow core                                                                                        |

---

### 6.3 `infra/terraform` e `infra/k8s`

| Responsabilidade                                           |
| ---------------------------------------------------------- |
| Placeholders até Sprint S26 (production hardening)         |
| IaC para: RDS/Postgres managed, Redis, S3/R2, CDN, secrets |
| README documenta decisão de cloud quando tomada            |

**Justificativa:** YAGNI — pasta existe para convenção; conteúdo quando prod exigir.

---

### 6.4 `infra/observability`

| Responsabilidade                        |
| --------------------------------------- |
| Configs OpenTelemetry collector local   |
| Regras Prometheus/alerting              |
| Dashboards Grafana JSON (export) futuro |

---

## 7. `storage/` — Artefatos locais (dev)

Diretório de **runtime** para object storage em desenvolvimento. **Gitignored** exceto `.gitkeep` e README.

```
storage/
├── README.md                    # explica propósito, nunca commitar blobs
├── .gitkeep
└── data/                        # gitignored — LocalFilesystemStorage root
    └── {organizationId}/
        ├── artifacts/
        │   ├── images/
        │   ├── carousels/
        │   └── videos/
        └── temp/
```

| Responsabilidade | Detalhe                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dev blobs**    | PNG, MP4 gerados por Art/Video workers                                                                                                                      |
| **Isolamento**   | Prefixo `{organizationId}/` espelha prod S3 layout                                                                                                          |
| **Prod**         | **Não usa esta pasta** — S3/R2 via `StorageProvider` ([ADR-009](../architecture/11-decisoes-tecnicas.md#adr-009-storage-abstraction-local--object-storage)) |
| **Backup**       | Não versionado; regenerável                                                                                                                                 |

**Variável de ambiente:** `BAOS_STORAGE_LOCAL_PATH=./storage/data`

**Justificativa:** Separar storage de runtime do repo evita confusão com `packages/` ou `configs/`. Deixa explícito o que é dado efêmero vs código.

**Anti-pattern:** commitar imagens/vídeos gerados no Git.

---

## 8. `docs/` — Documentação

```
docs/
├── architecture/                # Já existente — contrato arquitetural
│   ├── 01-visao-geral.md … 12-modelo-de-dados.md
│   └── README.md
├── roadmap/
│   └── ROADMAP.md
├── monorepo/
│   └── ESTRUTURA.md             # Este documento
├── api/
│   └── openapi.yaml             # Gerado ou hand-written — Sprint S03+
├── operations/
│   ├── runbooks/                # Sprint S17+
│   └── deployment.md            # Sprint S26
└── adr/                         # Symlink ou cópia futura se ADRs crescerem
```

| Responsabilidade                        |
| --------------------------------------- |
| Contrato arquitetural pré-implementação |
| Roadmap e decisões                      |
| OpenAPI spec da REST API                |
| Runbooks operacionais Box Aberto        |
| **Não contém** código executável        |

**Justificativa:** Docs adjacentes ao código — versionados juntos, reviewed em PR.

---

## 9. `scripts/` — Automação CLI

Scripts invocados via `pnpm` no root. TypeScript executado com `tsx` ou compilados.

```
scripts/
├── dev-setup.sh                 # clone → install → compose → migrate → seed
├── db-seed.ts                   # platform agents + box-aberto org
├── db-reset.ts                  # dev only — drop + migrate + seed
├── import-tenant-config.ts      # configs/tenants/* → PostgreSQL
├── smoke-health.ts              # Sprint S01 — curl /health
├── smoke-e2e.ts                 # Sprint S17 — pipeline completo
├── generate-openapi.ts          # export OpenAPI from NestJS
├── lint-architecture.ts         # ban openai import, ban F1 strings in domain
└── README.md                    # catálogo de scripts
```

| Script                    | Sprint | Responsabilidade             |
| ------------------------- | ------ | ---------------------------- |
| `dev-setup.sh`            | S01    | Onboarding < 15 min          |
| `db-seed.ts`              | S02    | Seed idempotente org + users |
| `import-tenant-config.ts` | S04    | YAML → DomainProfile DB      |
| `smoke-health.ts`         | S01    | CI smoke pós-deploy          |
| `smoke-e2e.ts`            | S17    | Valida pipeline editorial    |
| `lint-architecture.ts`    | S06    | Enforcement ADR boundaries   |

**Justificativa:** Scripts no root `scripts/` — não dentro de apps — porque operam **cross-workspace** (DB + configs + HTTP). Turborepo não cacheia scripts ad-hoc.

**Regra:** scripts mutáveis (`db-reset`) bloqueados em prod via env check.

---

## 10. O que fica fora dos 6 diretórios principais

| Path       | Motivo                                                    |
| ---------- | --------------------------------------------------------- |
| `configs/` | Dados de tenant — não é app nem package; par complementar |
| `.github/` | CI workflows (lint, test, build)                          |
| `.vscode/` | Settings opcionais do time                                |

---

## 11. Mapa completo (árvore consolidada)

```
baos-studio/
├── apps/
│   ├── api/
│   ├── workers/
│   ├── admin/                       # Fase 2
│   └── workers-video/               # Fase 3 (opcional)
├── packages/
│   ├── domain/
│   ├── shared/
│   ├── database/
│   ├── workflow-engine/
│   ├── llm-gateway/
│   ├── agent-runtime/
│   ├── eslint-config/
│   └── tsconfig/
├── configs/
│   ├── platform/
│   └── tenants/box-aberto/
├── infra/
│   ├── docker/
│   ├── n8n/
│   ├── terraform/
│   ├── k8s/
│   └── observability/
├── storage/
│   ├── README.md
│   └── data/                        # gitignored
├── docs/
│   ├── architecture/
│   ├── roadmap/
│   ├── monorepo/
│   ├── api/
│   └── operations/
├── scripts/
├── turbo.json
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

---

## 12. Convenções de workspace (pnpm)

```yaml
# pnpm-workspace.yaml (conceitual)
packages:
  - 'apps/*'
  - 'packages/*'
```

| Convenção       | Valor                           |
| --------------- | ------------------------------- |
| Package names   | `@baos/{name}`                  |
| Internal deps   | `"@baos/domain": "workspace:*"` |
| Node            | >= 20                           |
| Package manager | pnpm 9+ (strict)                |

---

## 13. Relação monorepo ↔ bounded contexts

| Bounded context | App module (`apps/api`)  | Package domain                               | Worker consumer      |
| --------------- | ------------------------ | -------------------------------------------- | -------------------- |
| IAM             | `modules/iam/`           | —                                            | —                    |
| Tenant          | `modules/tenant/`        | `domain/tenant/`                             | —                    |
| Domain Config   | `modules/domain-config/` | —                                            | —                    |
| Ingestion       | `modules/ingestion/`     | —                                            | `collect.consumer`   |
| Knowledge       | `modules/knowledge/`     | `domain/knowledge/`                          | —                    |
| Intelligence    | `modules/intelligence/`  | —                                            | —                    |
| Editorial       | `modules/editorial/`     | `domain/editorial/`                          | —                    |
| Art             | `modules/art/`           | —                                            | `art.consumer`       |
| Publishing      | `modules/publishing/`    | —                                            | `publish.consumer`   |
| Analytics       | `modules/analytics/`     | —                                            | `analytics.consumer` |
| Workflow        | `modules/workflow/`      | `domain/workflow/` + `@baos/workflow-engine` | `workflow.consumer`  |
| Agent           | `modules/agent/`         | —                                            | `llm.consumer`       |

**Justificativa:** Apps são composition root; packages carregam lógica reutilizável e testável.

---

## 14. Evolução da estrutura por sprint

| Sprint | Diretórios criados/ativados                                                                                                      |
| ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| S01    | root, `apps/api`, `packages/shared`, `packages/tsconfig`, `packages/eslint-config`, `infra/docker`, `scripts/dev-setup`, `docs/` |
| S02    | `packages/domain`, `packages/database`                                                                                           |
| S06    | `packages/llm-gateway`                                                                                                           |
| S07    | `apps/workers`, `packages/workflow-engine`                                                                                       |
| S08    | `packages/agent-runtime`, `configs/platform/agents`                                                                              |
| S04    | `configs/tenants/box-aberto`                                                                                                     |
| S05    | `storage/data`                                                                                                                   |
| S14    | `configs/tenants/box-aberto/templates`, `storage/.../artifacts`                                                                  |
| S21    | `infra/n8n`                                                                                                                      |
| S22    | `apps/admin`                                                                                                                     |
| S23    | `apps/workers-video` (se split)                                                                                                  |
| S26    | `infra/terraform`, `infra/k8s`, Dockerfiles em apps                                                                              |

**Princípio:** criar diretório quando sprint correspondente iniciar — não scaffold vazio de Fase 3 no day 1.

---

## 15. Anti-patterns de estrutura

| Anti-pattern                               | Correto                                                  |
| ------------------------------------------ | -------------------------------------------------------- |
| Prisma schema em `apps/api`                | `packages/database/prisma/`                              |
| LLM SDK em `apps/workers`                  | `@baos/llm-gateway` only                                 |
| Tenant YAML em `apps/api/config`           | `configs/tenants/`                                       |
| Imagens geradas commitadas                 | `storage/data/` gitignored                               |
| Workflow core em `infra/n8n/flows`         | `configs/platform/workflows` + engine                    |
| Lógica de domínio em `scripts/`            | scripts orquestram; domain em packages                   |
| Package `@baos/editorial` por context cedo | modules NestJS + `@baos/domain` até extração justificada |

---

## 16. Próximo passo

Após aprovação desta estrutura: **Sprint S01** implementa scaffold Turborepo conforme árvore mínima (§14 — linha S01).

Referências:

- [05 — Módulos](../architecture/05-modulos.md)
- [09 — Convenções](../architecture/09-convencoes.md)
- [ROADMAP Sprint 01](../roadmap/ROADMAP.md#sprint-01--bootstrap-da-plataforma)
