# 05 — Módulos

Estrutura modular do codebase NestJS e packages compartilhados.

---

## 1. Estrutura do monorepo

```
baos-studio/
├── apps/
│   ├── api/                      # HTTP API + webhook handlers
│   └── workers/                  # BullMQ consumers (mesma codebase, entrypoint distinto)
├── packages/
│   ├── domain/                   # Entities, value objects, domain events (puro TS)
│   ├── workflow-engine/          # State machine, DAG interpreter
│   ├── llm-gateway/              # Provider abstraction
│   ├── agent-runtime/            # Agent execution framework
│   └── shared/                   # Types, utils, constants
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── configs/
│   └── tenants/
│       └── box-aberto/           # DomainProfile, templates, platform prompts overrides
└── docs/
    └── architecture/
```

**Justificativa:**

- **Monorepo:** código compartilhado (domain, gateway) sem publish de packages npm.
- **apps/api vs apps/workers:** mesmo domínio, processos separados — padrão NestJS para scale independente.
- **packages/:** boundaries físicos reforçam boundaries lógicos. `domain` package puro (zero deps NestJS).

---

## 2. Estrutura interna de cada app NestJS

```
apps/api/src/
├── main.ts
├── app.module.ts
├── common/                       # Filters, interceptors, guards, pipes
│   ├── guards/
│   ├── interceptors/
│   └── filters/
├── modules/                      # 1 módulo NestJS por bounded context
│   ├── iam/
│   ├── tenant/
│   ├── domain-config/
│   ├── ingestion/
│   ├── knowledge/
│   ├── intelligence/
│   ├── editorial/
│   ├── art/
│   ├── publishing/
│   ├── analytics/
│   ├── workflow/
│   └── agent/
└── infrastructure/               # Cross-cutting infra modules
    ├── database/
    ├── queue/
    ├── storage/
    ├── llm/
    └── observability/
```

**Justificativa:** 1 módulo NestJS = 1 bounded context. `infrastructure/` agrupa wiring de Prisma, BullMQ, etc., importado pelos módulos de domínio.

---

## 3. Anatomia de um módulo de contexto

```
modules/editorial/
├── editorial.module.ts           # NestJS module definition
├── editorial.controller.ts       # HTTP endpoints (se exposto via API)
├── application/                  # Use cases
│   ├── commands/
│   │   ├── create-draft.handler.ts
│   │   └── approve-draft.handler.ts
│   ├── queries/
│   │   └── list-drafts.handler.ts
│   └── dto/
│       ├── create-draft.dto.ts
│       └── draft-response.dto.ts
├── domain/                       # Context-specific domain (ou import de packages/domain)
│   ├── entities/
│   │   └── content-draft.entity.ts
│   ├── events/
│   │   └── draft-approved.event.ts
│   └── repositories/
│       └── draft.repository.interface.ts
├── infrastructure/
│   ├── draft.repository.ts       # Prisma implementation
│   └── draft.mapper.ts           # DB ↔ Domain
└── listeners/
    └── on-trend-candidate-selected.listener.ts
```

**Justificativa:** CQRS light dentro de cada módulo. Commands mutam; queries leem. Separar handlers facilita teste e localização de lógica.

---

## 4. Módulos por bounded context

### 4.1 IAM Module

| Exporta | AuthGuard, RolesGuard, `@CurrentUser()` decorator |
| Importa | Database, JWT config |
| Endpoints | `/auth/login`, `/auth/refresh`, `/users` |

### 4.2 Tenant Module

| Exporta | `TenantService`, `@TenantContext()` |
| Importa | IAM, Database |
| Endpoints | `/organizations`, `/quotas` |

### 4.3 Domain Config Module

| Exporta | `DomainConfigService`, `TaxonomyService` |
| Importa | Tenant, Database |
| Endpoints | `/config/profile`, `/config/sources`, `/config/channels` |

### 4.4 Ingestion Module

| Exporta | `CollectService`, Source Adapters |
| Importa | Domain Config, Queue, Database |
| Workers | `CollectWorker` (consome fila `collect`) |
| Endpoints | `/ingestion/trigger`, `/ingestion/status` |

### 4.5 Knowledge Module

| Exporta | `KnowledgeService`, `EntityService`, `FactService` |
| Importa | Database, LLM (enrichment) |
| Listeners | `OnRawItemIngested` |
| Endpoints | `/knowledge/entities`, `/knowledge/facts`, `/knowledge/search` |

### 4.6 Intelligence Module

| Exporta | `TrendScoringService`, `LearningService` |
| Importa | Knowledge, Analytics, LLM |
| Endpoints | `/intelligence/trends`, `/intelligence/insights` |

### 4.7 Editorial Module

| Exporta | `EditorialService`, `ApprovalService` |
| Importa | Intelligence, Domain Config, Workflow, LLM |
| Endpoints | `/editorial/drafts`, `/editorial/approvals` |

### 4.8 Art Module

| Exporta | `ArtService`, `TemplateService`, `RenderService` |
| Importa | Storage, LLM, Database |
| Workers | `ArtWorker` (fila `art`) |
| Endpoints | `/art/templates`, `/art/render` |

### 4.9 Publishing Module

| Exporta | `PublishingService`, Channel Adapters |
| Importa | Storage, Database, Queue |
| Workers | `PublishWorker` (fila `publish`) |
| Endpoints | `/publishing/schedule`, `/publishing/status` |

### 4.10 Analytics Module

| Exporta | `AnalyticsService`, `MetricCollectorService` |
| Importa | Publishing, Database |
| Workers | `AnalyticsWorker` (fila `analytics`) |
| Endpoints | `/analytics/metrics`, `/analytics/reports` |

### 4.11 Workflow Module

| Exporta | `WorkflowEngine`, `RunService` |
| Importa | Queue, Agent, todos os pipeline modules |
| Workers | `WorkflowWorker` (fila `workflow`) |
| Endpoints | `/workflows`, `/runs` |

### 4.12 Agent Module

| Exporta | `AgentRuntime`, `AgentRegistry` |
| Importa | LLM Gateway, Prompt Registry, Database |
| Endpoints | `/agents` (registry CRUD, platform admin) |

---

## 5. Infrastructure modules

### 5.1 Database Module

```typescript
// Responsabilidade: Prisma client singleton, transaction helper, tenant scoping
exports: [PrismaService, TransactionManager];
```

**Justificativa:** Prisma client único evita connection pool exhaustion. TransactionManager encapsula `$transaction` com tenant context.

### 5.2 Queue Module

```typescript
exports: [QueueService /* queue inject tokens */];
queues: ['workflow', 'collect', 'llm', 'art', 'publish', 'analytics'];
```

**Justificativa:** Registro centralizado de filas. Módulos de domínio injetam queue por token, não instanciam BullMQ diretamente.

### 5.3 Storage Module

```typescript
exports: [StorageProvider]; // interface
providers: [
  { provide: StorageProvider, useClass: env.STORAGE_DRIVER === 's3' ? S3Storage : LocalStorage },
];
```

**Justificativa:** Strategy pattern via DI. Swap de driver por env var, zero mudança em Art/Publishing.

### 5.4 LLM Module

```typescript
exports: [LLMGateway, PromptRegistry, ModelRouter, TokenBudget];
```

**Justificativa:** Wiring de providers LLM isolado. Agent Module depende de LLMGateway interface, não de OpenAI SDK.

### 5.5 Observability Module

```typescript
exports: [Logger, Tracer, MetricsService];
```

**Justificativa:** Cross-cutting. Interceptors globais registrados aqui.

---

## 6. Packages compartilhados

### 6.1 `@baos/domain`

Conteúdo: entities, value objects, domain events, repository interfaces.

**Regras:**

- Zero dependência de NestJS, Prisma, HTTP
- Puro TypeScript
- Testável sem infra

**Justificativa:** Domain puro é pré-requisito para testes rápidos e possível extração para serviço.

### 6.2 `@baos/workflow-engine`

Conteúdo: DAG parser, state machine, step executor interface.

**Regras:**

- Depende de `@baos/domain` (Run, RunStep, RunEvent)
- Não depende de NestJS (pode ser usado em CLI/test)

**Justificativa:** Workflow engine é lógica complexa — package isolado facilita testes extensivos.

### 6.3 `@baos/llm-gateway`

Conteúdo: provider adapters, model router, output validator.

**Regras:**

- Depende de `@baos/shared`
- Provider SDKs (openai, anthropic) encapsulados aqui — nunca vazam para domain

**Justificativa:** Único package autorizado a importar SDKs de LLM.

### 6.4 `@baos/agent-runtime`

Conteúdo: agent executor, schema validation, registry lookup.

**Depende de:** `@baos/llm-gateway`, `@baos/domain`

### 6.5 `@baos/shared`

Conteúdo: branded types (OrganizationId, RunId), Result<T,E>, pagination, date utils, error classes.

**Justificativa:** Tipos compartilhados sem lógica de domínio. Evita duplicação de utilitários.

---

## 7. Dependency rules (módulos)

```
┌─────────────────────────────────────────────┐
│  apps/api, apps/workers                      │
│  (composition root — wiring only)            │
└──────────────────┬──────────────────────────┘
                   │ imports
┌──────────────────▼──────────────────────────┐
│  modules/* (bounded context modules)         │
│  application → domain ← infrastructure       │
└──────────────────┬──────────────────────────┘
                   │ imports
┌──────────────────▼──────────────────────────┐
│  packages/* (shared logic)                   │
│  domain ← workflow-engine, llm-gateway, etc  │
└─────────────────────────────────────────────┘
```

**Regras:**

1. `packages/domain` não importa nenhum outro package
2. Módulos de contexto não importam internals de outros contextos — apenas interfaces públicas exportadas pelo module
3. `infrastructure/` dentro de módulo implementa interfaces do `domain/`
4. Cross-context communication via events ou service interfaces — nunca repository cross-import

**Justificativa:** Dependency rule enforcement (manual + lint futuro) mantém boundaries mesmo sob pressão de delivery.

---

## 8. Workers module (apps/workers)

```
apps/workers/src/
├── main.ts
├── workers.module.ts
└── consumers/
    ├── workflow.consumer.ts
    ├── collect.consumer.ts
    ├── art.consumer.ts
    ├── publish.consumer.ts
    └── analytics.consumer.ts
```

**Justificativa:** Workers importam os mesmos domain modules da API, mas registram BullMQ consumers em vez de controllers. Lógica de negócio compartilhada, entrypoint distinto.

---

## 9. Configuração por tenant

```
configs/tenants/box-aberto/
├── domain-profile.yaml
├── workflows/
│   └── breaking-news.yaml
├── templates/
│   └── instagram-post.json
└── prompts/
    └── editorial-writer.override.yaml
```

**Carregamento:** Domain Config Module lê configs no startup (ou sync via API) e persiste em PostgreSQL como source of truth. Filesystem é seed/import, não runtime source em produção.

**Justificativa:** Git-versioned configs para dev/staging; PostgreSQL como runtime source para admin UI futuro e multi-tenant dinâmico.

---

## 10. Evolução modular

| Trigger                    | Ação                                                |
| -------------------------- | --------------------------------------------------- |
| Art render satura CPU      | Extrair `apps/workers-art`                          |
| Video pipeline (Fase 3)    | Novo package `@baos/video-engine` + worker dedicado |
| Admin UI                   | Novo app `apps/admin` (Next.js)                     |
| API pública para tenants   | Versionar REST (`/v1`, `/v2`) no api module         |
| Extração para microservice | Context module → repo separado, manter interface    |

**Justificativa:** Modular monolith não é destino final — é estratégia de deferral. Boundaries bem definidos reduzem custo de extração quando necessário.
