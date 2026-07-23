# 11 — Decisões Técnicas (ADRs)

Registro consolidado de Architecture Decision Records (ADRs) do BAOS Studio. Cada decisão possui contexto, alternativas avaliadas, justificativa e consequências.

**Governança:** novas decisões significativas exigem ADR neste documento. ADRs superseded permanecem no histórico com referência ao sucessor.

---

## Processo ADR

| Campo       | Descrição                                                                      |
| ----------- | ------------------------------------------------------------------------------ |
| **Status**  | `Proposed` → `Accepted` → `Deprecated` → `Superseded by ADR-NNN`               |
| **Escopo**  | Toda decisão que afeta: stack, boundaries, contratos, segurança, multi-tenancy |
| **Gate**    | ADR `Accepted` antes de implementação que dependa da decisão                   |
| **Revisão** | Trimestral ou quando pressão operacional contradizer premissas                 |

**Justificativa:** Decisões implícitas viram dívida arquitetural. ADRs tornam trade-offs explícitos e auditáveis — requisito para plataforma multi-tenant de longa vida.

---

## Índice de ADRs

| ADR                                                                    | Título                                            | Status   |
| ---------------------------------------------------------------------- | ------------------------------------------------- | -------- |
| [ADR-001](#adr-001-modular-monolith-como-estilo-arquitetural)          | Modular Monolith como estilo arquitetural         | Accepted |
| [ADR-002](#adr-002-nestjs-como-framework-backend)                      | NestJS como framework backend                     | Accepted |
| [ADR-003](#adr-003-postgresql--prisma-como-persistência)               | PostgreSQL + Prisma como persistência             | Accepted |
| [ADR-004](#adr-004-modelo-entity-fact-relation-no-postgresql)          | Modelo Entity-Fact-Relation no PostgreSQL         | Accepted |
| [ADR-005](#adr-005-bullmq-como-orquestrador-core)                      | BullMQ como orquestrador core                     | Accepted |
| [ADR-006](#adr-006-n8n-como-adapter-periférico)                        | n8n como adapter periférico                       | Accepted |
| [ADR-007](#adr-007-multi-tenancy-row-level--rls)                       | Multi-tenancy row-level + RLS                     | Accepted |
| [ADR-008](#adr-008-llm-gateway-como-único-ponto-de-integração-ia)      | LLM Gateway como único ponto de integração IA     | Accepted |
| [ADR-009](#adr-009-storage-abstraction-local--object-storage)          | Storage abstraction (local → object storage)      | Accepted |
| [ADR-010](#adr-010-agentes-determinísticos-com-contratos-versionados)  | Agentes determinísticos com contratos versionados | Accepted |
| [ADR-011](#adr-011-prompt-registry-como-dados-versionados)             | Prompt Registry como dados versionados            | Accepted |
| [ADR-012](#adr-012-consolidação-intelligence-context)                  | Consolidação Intelligence Context                 | Accepted |
| [ADR-013](#adr-013-domain-events-in-process-fase-02)                   | Domain Events in-process (Fase 0–2)               | Accepted |
| [ADR-014](#adr-014-co-pilot-mode-com-approval-gate-obrigatório-fase-1) | Co-pilot mode com approval gate (Fase 1)          | Accepted |
| [ADR-015](#adr-015-rest-api-v1-como-interface-externa)                 | REST API v1 como interface externa                | Accepted |
| [ADR-016](#adr-016-runevents-como-audit-trail-light)                   | RunEvents como audit trail light                  | Accepted |
| [ADR-017](#adr-017-monorepo-com-packages-compartilhados)               | Monorepo com packages compartilhados              | Accepted |
| [ADR-018](#adr-018-pgvector-para-busca-semântica-fase-2)               | pgvector para busca semântica (Fase 2)            | Accepted |
| [ADR-019](#adr-019-domainprofile-como-configuração-de-nicho)           | DomainProfile como configuração de nicho          | Accepted |
| [ADR-020](#adr-020-separação-api-server--worker-process)               | Separação API Server / Worker process             | Accepted |
| [ADR-021](#adr-021-redis-para-filas-cache-e-locks)                     | Redis para filas, cache e locks                   | Accepted |
| [ADR-022](#adr-022-opentelemetry--structured-logging)                  | OpenTelemetry + structured logging                | Accepted |
| [ADR-023](#adr-023-jwt--rbac-para-autenticação-fase-1)                 | JWT + RBAC para autenticação (Fase 1)             | Accepted |
| [ADR-024](#adr-024-rejeição-de-frameworks-agentic-como-core)           | Rejeição de frameworks agentic como core          | Accepted |

---

## ADR-001: Modular Monolith como estilo arquitetural

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

BAOS Studio é greenfield, com time inicial pequeno e um tenant de validação (Box Aberto). A plataforma deve evoluir para SaaS multi-tenant com múltiplas capabilities (coleta, editorial, art, publishing, analytics).

### Decisão

Adotar **Modular Monolith** — aplicação única deployável com módulos isolados por bounded context, workers assíncronos separados por processo.

### Justificativa

- Reduz custo operacional (um deploy, um banco, observabilidade unificada) enquanto valida o produto.
- Bounded contexts bem definidos permitem extração futura para microservices sem reescrever domínio.
- Microservices prematuros aumentam complexidade de rede, contratos distribuídos e debugging sem benefício proporcional para 1 tenant.

### Alternativas consideradas

| Alternativa                  | Motivo da rejeição                                           |
| ---------------------------- | ------------------------------------------------------------ |
| Microservices desde o início | Overhead operacional desproporcional                         |
| Monolith não-modular         | Erosão de boundaries; extração futura inviável               |
| Serverless puro              | Cold starts e timeouts inadequados para pipelines LLM longos |

### Consequências

- Comunicação cross-context in-process (sync + events).
- Shared PostgreSQL com ownership lógico por context.
- Extração para serviço exige ADR de supersessão + migração de transporte (Redis Streams/gRPC).

---

## ADR-002: NestJS como framework backend

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Stack definida: Node.js + TypeScript. Necessidade de modularidade, DI, boundaries explícitos e suporte a workers.

### Decisão

Usar **NestJS** como framework da API e workers.

### Justificativa

- Módulos NestJS mapeiam 1:1 com bounded contexts.
- DI nativo facilita Strategy (adapters), Repository e Gateway patterns.
- Ecossistema maduro: guards, pipes, interceptors, BullMQ integration.
- Convenções explícitas reduzem bikeshedding em time que crescerá.

### Alternativas consideradas

| Alternativa          | Motivo da rejeição                                            |
| -------------------- | ------------------------------------------------------------- |
| Express/Fastify puro | Boundaries dependem de disciplina manual; escala mal em times |
| Python/FastAPI       | Stack unificada TypeScript end-to-end preferida pelo brief    |

### Consequências

- Curva de aprendizado NestJS para devs não familiarizados.
- `@baos/domain` package permanece puro TS (sem dependência NestJS).

---

## ADR-003: PostgreSQL + Prisma como persistência

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Plataforma requer ACID, relações, JSONB, full-text, multi-tenancy, audit trail e (futuro) embeddings.

### Decisão

**PostgreSQL 16** como banco primário. **Prisma** como ORM/migration tool.

### Justificativa

- PostgreSQL: ACID, RLS, extensões (`pgvector`, `pg_trgm`, `tsvector`), JSONB — atende knowledge graph relacional e multi-tenancy.
- Prisma: produtividade, type-safe queries, migrations versionadas — acelera Fase 0.
- Raw SQL permitido para queries complexas (search, analytics) onde Prisma limita.

### Alternativas consideradas

| Alternativa | Motivo da rejeição                                             |
| ----------- | -------------------------------------------------------------- |
| MongoDB     | Relações e RLS mais frágeis para knowledge graph               |
| TypeORM     | DX inferior; migrations menos confiáveis                       |
| Drizzle     | Candidato válido; Prisma escolhido por maturidade de ecosystem |

### Consequências

- Queries graph-heavy podem exigir raw SQL ou views materializadas.
- Prisma não é source of truth para lógica de domínio — apenas persistência.

---

## ADR-004: Modelo Entity-Fact-Relation no PostgreSQL

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Plataforma deve organizar conhecimento, relacionar fatos históricos e suportar qualquer nicho via configuração.

### Decisão

Modelar knowledge graph como **Entity + Fact + Relation** em tabelas PostgreSQL relacionais, com busca semântica via embeddings (ADR-018).

### Justificativa

- Modelo E+F+R é genérico (person, team, event, topic) sem schema por nicho.
- SQL queryável por editorial, intelligence e fact-checker.
- Operacionalmente simples — um banco, backups unificados, Prisma-compatible.
- Graph DB adiciona infra sem benefício proporcional na Fase 0–2.

### Alternativas consideradas

| Alternativa                          | Motivo da rejeição                                            |
| ------------------------------------ | ------------------------------------------------------------- |
| Neo4j / Graph DB                     | Custo operacional, sync com dados transacionais, time pequeno |
| Document store (facts em JSONB only) | Relações difíceis de query; integridade referencial fraca     |
| Full LLM memory                      | Não auditável; sem source attribution estruturado             |

### Consequências

- Traversal de grafo profundo pode exigir recursive CTEs ou pre-computed paths (Fase 2+).
- Embeddings complementam, não substituem, relações explícitas.

---

## ADR-005: BullMQ como orquestrador core

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Pipeline editorial envolve steps longos (collect, LLM, render, publish) com retry, scheduling e gates humanos.

### Decisão

**Workflow Engine em código** com **BullMQ + Redis** para execução assíncrona de steps e jobs.

### Justificativa

- Workflows versionáveis em Git (YAML + code), testáveis unitariamente.
- Multi-tenant safe: job payload carrega `organizationId`, validado no dequeue.
- Retry, DLQ, priority, repeatable jobs (cron) nativos.
- n8n como core dificulta versionamento, testes e isolamento por tenant (ver ADR-006).

### Alternativas consideradas

| Alternativa              | Motivo da rejeição                                               |
| ------------------------ | ---------------------------------------------------------------- |
| n8n como orchestrator    | Lógica split entre JSON visual e TypeScript; multi-tenant frágil |
| Temporal.io              | Poderoso, porém complexidade operacional excessiva para Fase 0   |
| Sync pipeline in-request | Timeout, falha parcial, impossível escalar LLM steps             |

### Consequências

- Redis torna-se dependência crítica (ADR-021).
- Workflow definitions em `configs/tenants/` + PostgreSQL como runtime source.

---

## ADR-006: n8n como adapter periférico

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Brief original inclui n8n. Plataforma precisa de integrações ad-hoc (scraping, canais sem adapter, ops internas).

### Decisão

n8n opera como **adapter periférico** — integrações externas complexas — **nunca** como orchestrator de workflow core.

### Justificativa

- n8n acelera conectores sem adapter nativo (time-to-market).
- Core editorial permanece em código versionável e auditável.
- Contrato simples: n8n → webhook BAOS; BAOS → trigger n8n flow.
- Source of truth (Run, Publication) permanece no BAOS.

### Alternativas consideradas

| Alternativa                | Motivo da rejeição                                                    |
| -------------------------- | --------------------------------------------------------------------- |
| n8n como core              | Ver ADR-005                                                           |
| Eliminar n8n completamente | Perde velocidade em integrações periféricas; pode reintroduzir depois |

### Consequências

- n8n local em dev; instância dedicada por ambiente em prod.
- Flows n8n stateless do ponto de vista do BAOS.
- Toda lógica de negócio proibida em n8n (anti-pattern documentado).

---

## ADR-007: Multi-tenancy row-level + RLS

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Plataforma evoluirá para SaaS com múltiplas organizações. Box Aberto é primeiro tenant, não único.

### Decisão

**Row-level isolation** via `organization_id` em toda tabela de negócio + **PostgreSQL RLS** como defense in depth.

### Justificativa

- Padrão industry para B2B SaaS; retrofit de multi-tenancy é ordens de magnitude mais caro.
- RLS protege contra bugs de aplicação que omitam filtro de tenant.
- Schema-per-tenant e DB-per-tenant reservados para enterprise/compliance futuro.

### Alternativas consideradas

| Alternativa            | Motivo da rejeição                         |
| ---------------------- | ------------------------------------------ |
| Single-tenant até SaaS | Retrofit caro; risco de vazamento de dados |
| Schema per tenant      | Complexidade de migrations × N tenants     |
| DB per tenant          | Custo operacional alto; overkill Fase 0–2  |

### Consequências

- Middleware injeta `organizationId` via AsyncLocalStorage.
- Toda query Prisma deve incluir filtro de tenant (lint/review gate).
- Testes de integração devem validar isolamento cross-tenant.

---

## ADR-008: LLM Gateway como único ponto de integração IA

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Brief exige OpenAI, Claude e Gemini sem acoplamento. Múltiplos agents consomem LLM em todo pipeline.

### Decisão

Criar **LLM Gateway** (`@baos/llm-gateway`) como único módulo autorizado a importar SDKs de providers.

### Justificativa

- Routing, fallback, budget, retry e circuit breaker centralizados.
- Custos controláveis por tenant/job via TokenBudget.
- Auditoria: prompt hash, tokens, latency, cost por RunEvent.
- Troca de provider/model sem alterar agents ou domain.

### Alternativas consideradas

| Alternativa                  | Motivo da rejeição                                            |
| ---------------------------- | ------------------------------------------------------------- |
| Provider direto nos handlers | Acoplamento, custo imprevisível, sem audit                    |
| LiteLLM como proxy externo   | Dependência extra; menos controle de domain-specific policies |
| Single provider lock-in      | Viola requisito de multi-provider                             |

### Consequências

- `@baos/llm-gateway` é shared kernel mínimo (ADR implícito).
- Structured output via Zod validator obrigatório para agents LLM.
- Import de `openai`, `@anthropic-ai/sdk`, `@google/generative-ai` proibido fora do package.

---

## ADR-009: Storage abstraction (local → object storage)

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Plataforma produz imagens, carrosséis e (futuro) vídeos. Brief menciona filesystem.

### Decisão

Interface **StorageProvider** com implementações **LocalFilesystem** (dev) e **S3/R2** (prod). Metadados no PostgreSQL; blobs no storage.

### Justificativa

- Filesystem direto inviabiliza SaaS (backup, CDN, concorrência, compliance).
- Abstração day-1 evita refactor doloroso na Fase 2.
- Dev local simples sem dependência de cloud.

### Alternativas consideradas

| Alternativa              | Motivo da rejeição                            |
| ------------------------ | --------------------------------------------- |
| Filesystem em prod       | Não escala; sem CDN; backup manual            |
| Blob em PostgreSQL bytea | Performance e backup ruins para mídia         |
| MinIO self-hosted Fase 1 | Overhead ops; R2/S3 managed preferido em prod |

### Consequências

- `storageKey` referenciado em VisualArtifact; nunca path absoluto hardcoded.
- CDN na frente de object storage a partir de Fase 2 prod.

---

## ADR-010: Agentes determinísticos com contratos versionados

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Visão de produto fala em "departamentos de agentes". Risco de agentes autônomos opacos em contexto jornalístico.

### Decisão

Agentes são **executores com contrato** (inputSchema, outputSchema, modelPolicy) registrados no **Agent Registry**. Orquestração exclusiva do Workflow Engine.

### Justificativa

- Testável, auditável, composível — requisito para conteúdo jornalístico.
- Agent autônomo que decide e publica viola bounded contexts e human-in-the-loop.
- Versionamento (`editorial.writer.v1` → `v2`) permite evolução sem breaking.

### Alternativas consideradas

| Alternativa                    | Motivo da rejeição              |
| ------------------------------ | ------------------------------- |
| LangGraph / AutoGPT style      | Opaco, caro, difícil de auditar |
| Prompt chain inline no handler | Sem registry, sem versionamento |
| Single "super agent"           | Untestable, indivisível         |

### Consequências

- Agent nunca chama outro agent diretamente.
- Agent Runtime valida I/O e registra RunEvent.
- Catálogo cresce por fase (YAGNI).

---

## ADR-011: Prompt Registry como dados versionados

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Prompts são ativos críticos de qualidade editorial e IP do tenant.

### Decisão

Prompts armazenados no **Prompt Registry** (PostgreSQL + seed YAML), versionados por semver, com override por tenant.

### Justificativa

- A/B test e rollback sem redeploy.
- Auditoria via prompt hash em logs (prod nunca loga prompt completo).
- Tenant customiza tom/voz via override, não fork de codebase.

### Alternativas consideradas

| Alternativa                    | Motivo da rejeição                                |
| ------------------------------ | ------------------------------------------------- |
| Prompts inline no código       | Impossível iterar sem deploy; sem tenant override |
| Arquivo .txt sem versionamento | Sem rollback estruturado                          |

### Consequências

- Resolução: platform default → tenant override → runtime variables.
- Agent referencia `promptTemplateId`; conteúdo no registry.

---

## ADR-012: Consolidação Intelligence Context

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Produto define "Trend Department" e "Analytics Department" separados. Ambos lidam com "o que performa" e scoring.

### Decisão

**Intelligence Context** consolida trend scoring + learning interpretation. **Analytics Context** mantém coleta/armazenamento de métricas raw.

### Justificativa

- Evita overlap prematuro entre contextos.
- Analytics = dados; Intelligence = interpretação — separation of concerns clara.
- Feedback loop: Analytics → evento → Intelligence → Editorial.

### Alternativas consideradas

| Alternativa                | Motivo da rejeição                           |
| -------------------------- | -------------------------------------------- |
| 1:1 Department = Context   | Contextos artificiais com queries duplicadas |
| Single "Analytics" context | Mistura raw metrics com scoring LLM          |

### Consequências

- Capabilities de produto (Trend, Analytics) mapeiam para 2 contextos — documentado explicitamente.
- `intelligence.performance-analyzer.v1` agent interpreta MetricSnapshots.

---

## ADR-013: Domain Events in-process (Fase 0–2)

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Contextos precisam comunicação async (Ingestion → Knowledge, Publishing → Analytics).

### Decisão

**NestJS EventEmitter** in-process como transporte de domain events na Fase 0–2. Interface abstrata permite swap futuro.

### Justificativa

- Monolith não precisa de message broker externo inicialmente.
- Exactly-once in-process; listeners devem ser idempotentes por design.
- Extração para microservice exige broker — interface de evento prepara migração.

### Alternativas consideradas

| Alternativa         | Motivo da rejeição                             |
| ------------------- | ---------------------------------------------- |
| Redis Streams day-1 | Infra extra; complexidade desnecessária Fase 0 |
| Sync-only           | Acoplamento temporal; latência em pipeline     |

### Consequências

- Event envelope padronizado (`eventId`, `organizationId`, `metadata.traceId`).
- Migração para Redis Streams/NATS requer ADR de supersessão.

---

## ADR-014: Co-pilot mode com approval gate (Fase 1)

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Publicação automática de conteúdo jornalístico gerado por IA envolve risco legal e de marca.

### Decisão

Fase 1 opera em **co-pilot mode**: sistema sugere pautas e drafts; **humano aprova** antes de art/publish. Gate é step de workflow, não responsabilidade de agent.

### Justificativa

- Valida trust com operadores do Box Aberto.
- `auto_publish: false` default em DomainProfile.
- Fact-checker automático complementa, não substitui, revisão humana.

### Alternativas consideradas

| Alternativa            | Motivo da rejeição                           |
| ---------------------- | -------------------------------------------- |
| Full autonomous Fase 1 | Risco de alucinação publicada; dano de marca |
| Manual-only            | Não valida valor da plataforma autônoma      |

### Consequências

- Run state `waiting_human` first-class no Workflow Engine.
- Fase 2+: `auto_publish` configurável por canal/policy com ADR adicional.

---

## ADR-015: REST API v1 como interface externa

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Operadores e integrações externas precisam interagir com a plataforma.

### Decisão

**REST API** versionada por path (`/api/v1`), envelope de response consistente, JWT auth.

### Justificativa

- Universal, debugável, documentável (OpenAPI).
- Suficiente para Fase 0–2; admin UI consome mesma API.
- GraphQL adiado — complexidade sem benefício imediato.

### Alternativas consideradas

| Alternativa   | Motivo da rejeição                             |
| ------------- | ---------------------------------------------- |
| GraphQL day-1 | Overhead schema/resolvers; time pequeno        |
| gRPC externo  | Baixa interoperabilidade para webhooks/clients |

### Consequências

- Breaking changes → `/api/v2` com deprecation period.
- 202 Accepted para triggers async (workflow, collect).

---

## ADR-016: RunEvents como audit trail light

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Pipeline multi-step exige debug, compliance e replay parcial. Full event sourcing é complexo.

### Decisão

**RunEvents** append-only por Run — audit trail light. Estado atual em tabelas transacionais normais.

### Justificativa

- Replay e debug sem complexidade de event sourcing full.
- RunEvent captura: step, input/output resumido, agentId, llmMetadata.
- Retention policy (180 dias) controla crescimento.

### Alternativas consideradas

| Alternativa         | Motivo da rejeição                                |
| ------------------- | ------------------------------------------------- |
| Full Event Sourcing | Over-engineering; projeções, eventual consistency |
| Logs only           | Não queryável; sem estrutura para compliance      |

### Consequências

- Todo step de workflow gera RunEvent — obrigatório (anti-pattern skip audit).
- Resume de Run usa checkpoint + RunEvents.

---

## ADR-017: Monorepo com packages compartilhados

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

API e workers compartilham domain, workflow engine, LLM gateway.

### Decisão

**Monorepo** com `apps/` (api, workers) e `packages/` (domain, workflow-engine, llm-gateway, agent-runtime, shared).

### Justificativa

- Refactor atômico cross-package.
- Sem publish npm interno.
- Boundaries físicos reforçam boundaries lógicos.

### Alternativas consideradas

| Alternativa             | Motivo da rejeição                         |
| ----------------------- | ------------------------------------------ |
| Multi-repo              | Sync de versões; refactor cross-repo lento |
| Single app sem packages | Boundaries lógicos erodem                  |

### Consequências

- Tooling: npm/pnpm workspaces (decisão de package manager na implementação).
- `@baos/domain` zero deps NestJS.

---

## ADR-018: pgvector para busca semântica (Fase 2)

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Entity resolver e knowledge search beneficiam de similaridade semântica.

### Decisão

Adotar **pgvector** extension em PostgreSQL na **Fase 2** para embeddings. LLM Gateway expõe `embed()`.

### Justificativa

- Evita Elasticsearch/vector DB separado na Fase 0–2.
- Embeddings complementam E+F+R; não substituem relações explícitas.
- Single database simplifica ops.

### Alternativas consideradas

| Alternativa              | Motivo da rejeição                  |
| ------------------------ | ----------------------------------- |
| Pinecone/Weaviate Fase 1 | Infra extra prematura               |
| Full-text only           | Insuficiente para entity resolution |

### Consequências

- `knowledge.entity-resolver.v1` usa hybrid: embedding similarity + LLM confirmation.
- Reindex strategy necessária quando model de embedding muda.

---

## ADR-019: DomainProfile como configuração de nicho

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Requisito: nenhuma regra F1/MotoGP em código. Box Aberto valida motorsport como config.

### Decisão

Todo comportamento específico de nicho via **DomainProfile** (taxonomia, fontes, voice, policies, canais) em YAML seed → PostgreSQL runtime.

### Justificativa

- Segundo tenant (ex.: tech media) = novo YAML, zero código.
- Anti-pattern `if (sport === 'f1')` proibido e revisado em PR.
- Git-versioned configs para dev/staging; DB para runtime dinâmico.

### Alternativas consideradas

| Alternativa             | Motivo da rejeição                  |
| ----------------------- | ----------------------------------- |
| Plugin system por nicho | Over-engineering; deploy por tenant |
| Hardcoded Box Aberto    | Viola visão SaaS                    |

### Consequências

- `configs/tenants/box-aberto/` é referência, não exception.
- Domain Config Module valida profile com Zod on boot/import.

---

## ADR-020: Separação API Server / Worker process

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Steps de LLM, render e publish são long-running. API deve responder rápido.

### Decisão

**apps/api** (HTTP) e **apps/workers** (BullMQ consumers) — mesma codebase, entrypoints distintos.

### Justificativa

- API não bloqueia em LLM 30s+.
- Workers escalam horizontalmente independente.
- Falha de worker não derruba API.

### Alternativas consideradas

| Alternativa                    | Motivo da rejeição                    |
| ------------------------------ | ------------------------------------- |
| Single process                 | Head-of-line blocking; scale acoplado |
| Worker por microservice Fase 0 | Ops overhead                          |

### Consequências

- Workers importam mesmos domain modules; registram consumers em vez de controllers.
- Deploy pode ser single ou split por pool (art, publish) na Fase 3.

---

## ADR-021: Redis para filas, cache e locks

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

BullMQ requer Redis. DomainProfile é lido frequentemente. Collect precisa dedup lock.

### Decisão

**Redis** para: BullMQ backend, cache DomainProfile (TTL 5min), distributed locks, rate limit counters.

### Justificativa

- Reuse de infra já necessária para BullMQ.
- Cache reduz pressão em PostgreSQL para config hot path.
- Locks previnem duplicate collect jobs.

### Alternativas consideradas

| Alternativa           | Motivo da rejeição                |
| --------------------- | --------------------------------- |
| PostgreSQL como queue | Performance e features inferiores |
| Memcached + Redis     | Duas infra desnecessárias         |

### Consequências

- Redis torna-se dependência crítica — health check obrigatório.
- Cache invalidation on DomainProfile update.

---

## ADR-022: OpenTelemetry + structured logging

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Pipeline multi-step com LLM é difícil de debugar. SaaS exige observabilidade desde cedo.

### Decisão

**OpenTelemetry** tracing + **pino** structured JSON logs. Correlação via `traceId` + `runId`.

### Justificativa

- End-to-end trace: API → queue → worker → LLM → RunEvent.
- Structured logs queryáveis em agregadores (Datadog, Grafana Loki).
- Investimento cedo evita caixa preta operacional.

### Alternativas consideradas

| Alternativa    | Motivo da rejeição             |
| -------------- | ------------------------------ |
| console.log    | Não queryável; sem correlation |
| Custom tracing | Reinventar OTel                |

### Consequências

- Propagação de traceId em job payloads e event metadata.
- Prompt completo nunca logado em prod — apenas hash.

---

## ADR-023: JWT + RBAC para autenticação (Fase 1)

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Multi-tenant SaaS requer auth com roles por organização.

### Decisão

**JWT** access + refresh tokens. **RBAC**: admin, editor, viewer por tenant. SSO adiado.

### Justificativa

- Stateless API; padrão industry.
- RBAC cobre separação operador vs admin config.
- SSO (SAML/OIDC) em ADR futuro quando enterprise tenants exigirem.

### Alternativas consideradas

| Alternativa          | Motivo da rejeição                         |
| -------------------- | ------------------------------------------ |
| Session cookies only | Complica API clients e workers             |
| Auth0 day-1          | Custo e vendor lock; JWT suficiente Fase 1 |

### Consequências

- Guards NestJS: AuthGuard + RolesGuard + TenantContext.
- Tokens nunca contêm secrets de LLM ou channel OAuth.

---

## ADR-024: Rejeição de frameworks agentic como core

|            |            |
| ---------- | ---------- |
| **Status** | Accepted   |
| **Data**   | 2026-06-28 |

### Contexto

Mercado oferece LangGraph, CrewAI, AutoGPT como orquestradores de agentes.

### Decisão

**Não adotar** frameworks agentic como core. Workflow Engine proprietário + Agent Registry + LLM Gateway.

### Justificativa

- Frameworks agentic otimizam autonomia opaca, não pipelines auditáveis.
- BAOS requer determinismo, gates humanos, source attribution.
- Vendor/framework lock-in em camada crítica.
- Pipelines YAML + agents especializados atendem 100% dos casos documentados.

### Alternativas consideradas

| Alternativa | Motivo da rejeição                                                 |
| ----------- | ------------------------------------------------------------------ |
| LangGraph   | Curva de aprendizado; debugging opaco; overlap com Workflow Engine |
| CrewAI      | Foco em agent collaboration autônoma — anti-pattern BAOS           |

### Consequências

- Reavaliação permitida via ADR se caso de uso genuíno emergir (ex.: research agent exploratório isolado).
- Bibliotecas pontuais (Zod, templating) permitidas; orquestradores agentic não.

---

## Matriz de rastreabilidade

| Requisito do brief     | ADRs relacionados                  |
| ---------------------- | ---------------------------------- |
| Node/NestJS/TS         | ADR-002                            |
| PostgreSQL/Prisma      | ADR-003, ADR-004, ADR-018          |
| n8n                    | ADR-005, ADR-006                   |
| Storage filesystem     | ADR-009                            |
| LLM multi-provider     | ADR-008, ADR-010, ADR-011          |
| Coleta → aprendizado   | ADR-005, ADR-012, ADR-013, ADR-016 |
| Multi-tenant SaaS      | ADR-007, ADR-019                   |
| Domínio configurável   | ADR-019                            |
| Agentes departamentais | ADR-010, ADR-024                   |
| Publicação automática  | ADR-014 (gate Fase 1)              |

---

## ADRs futuros (placeholder)

Decisões adiadas — requerem ADR antes da fase correspondente:

| Tópico                       | Trigger                                   |
| ---------------------------- | ----------------------------------------- |
| SSO / OIDC enterprise        | Primeiro tenant enterprise                |
| Temporal.io migration        | Workflow complexity exceder state machine |
| Video pipeline architecture  | Fase 3 kickoff                            |
| Billing / Stripe integration | Primeiro tenant pago                      |
| Search service dedicado      | pgvector insuficiente em escala           |
| GraphQL admin API            | Admin UI complexity                       |
| Auto-publish policies        | Validação co-pilot Fase 1 completa        |

**Justificativa:** ADRs especulativos criam falsa certeza. Registrar trigger evita decisão prematura e documenta gate.

---

## Histórico de revisões

| Versão | Data       | Alteração                           |
| ------ | ---------- | ----------------------------------- |
| 1.0.0  | 2026-06-28 | Registro inicial — 24 ADRs Accepted |
