# BAOS Studio — Roadmap de Desenvolvimento

Roadmap derivado da [documentação de arquitetura](../architecture/README.md). Cada sprint entrega **software funcionando** — deployável, testável e demonstrável.

**Versão:** 1.0.0  
**Última atualização:** 2026-06-28  
**Duração padrão da sprint:** 2 semanas  
**Estimativa base:** 1 desenvolvedor full-stack sênior (40h/semana)

---

## Premissas do roadmap

| Premissa                       | Descrição                                                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Incremento contínuo**        | Ao final de toda sprint existe demo funcional — nunca “só refatoração” ou “só docs”                                                                    |
| **Vertical slices**            | Preferir fatia fina end-to-end a camada completa sem integração                                                                                        |
| **Box Aberto como tenant**     | Config em `configs/tenants/box-aberto/` desde Sprint 4                                                                                                 |
| **Co-pilot Fase 1**            | Approval gate humano antes de publicar ([ADR-014](../architecture/11-decisoes-tecnicas.md#adr-014-co-pilot-mode-com-approval-gate-obrigatório-fase-1)) |
| **Definição de “funcionando”** | `docker compose up` + smoke test documentado passa + critérios de aceite da sprint                                                                     |

---

## Visão macro

```mermaid
gantt
    title BAOS Studio — Roadmap (26 sprints)
    dateFormat YYYY-MM-DD
    axisFormat Sprint %s

    section Fase 0 Foundation
    S01–S03 Platform core           :s1, 2026-07-01, 42d
    S04–S06 Infra services          :s4, after s1, 42d
    S07–S10 Pipeline base           :s7, after s4, 28d

    section Fase 1 Box Aberto
    S11–S14 Editorial loop          :s11, after s7, 56d
    S15–S17 Publish E2E             :s15, after s11, 42d

    section Fase 2 SaaS
    S18–S22 Multi-tenant scale      :s18, after s15, 70d

    section Fase 3 Video
    S23–S26 Video e learning        :s23, after s18, 56d
```

| Fase                     | Sprints | Duração     | Milestone                                     |
| ------------------------ | ------- | ----------- | --------------------------------------------- |
| **0 — Foundation**       | S01–S10 | ~20 semanas | Coleta → knowledge → workflow com audit trail |
| **1 — Editorial Loop**   | S11–S17 | ~14 semanas | Conteúdo publicado E2E com aprovação humana   |
| **2 — SaaS Readiness**   | S18–S22 | ~10 semanas | Segundo tenant, carrosséis, multi-canal       |
| **3 — Video + Learning** | S23–S26 | ~8 semanas  | Vídeo assíncrono + feedback automático        |

**Total estimado:** ~52 semanas (~12 meses) com 1 dev. Com 2 devs em paralelo (API + workers), Fase 0–1 reduz ~30–40%.

---

## Mapa de dependências entre sprints

```
S01 ──► S02 ──► S03 ──► S04 ──► S05 ──► S06
                              │
S07 ◄── S05, S06              │
S08 ◄── S06, S07              │
S09 ◄── S04, S07              │
S10 ◄── S06, S08, S09         │
                              │
S11 ◄── S10                   │
S12 ◄── S06, S11              │
S13 ◄── S07, S12              │
S14 ◄── S05, S12, S13         │
S15 ◄── S14                   │
S16 ◄── S15                   │
S17 ◄── S11–S16               │
                              │
S18 ◄── S17                   │
... (Fase 2+ dependem de S17)
```

---

# Fase 0 — Foundation

> **Meta da fase:** ingestão → entidade → workflow executado com audit trail.

---

## Sprint 01 — Bootstrap da plataforma

| Campo          | Conteúdo                                                 |
| -------------- | -------------------------------------------------------- |
| **Objetivo**   | Repositório executável com infra local e API respondendo |
| **Estimativa** | 8 dias úteis · 1 dev · 2 semanas                         |

### Entregáveis

- Monorepo (`apps/api`, `apps/workers`, `packages/shared`)
- `docker-compose`: PostgreSQL 16, Redis 7
- NestJS API com `/health` (DB + Redis)
- ESLint, Prettier, TypeScript strict, Conventional Commits
- CI mínimo: lint + build
- README de setup (`pnpm install`, `docker compose up`, `pnpm dev`)

### Software funcionando ao final

```bash
curl http://localhost:3000/health
# → { "status": "ok", "db": "up", "redis": "up" }
```

Workers process sobe (mesmo que idle).

### Critérios de aceite

- [ ] Clone → setup → health OK em < 15 min (README)
- [ ] CI verde em push
- [ ] Nenhum secret commitado

### Riscos

| Risco                              | Mitigação                                |
| ---------------------------------- | ---------------------------------------- |
| Tooling monorepo (pnpm workspaces) | Template NestJS monorepo; não reinventar |
| Divergência de versões Node        | `.nvmrc` + engine no `package.json`      |

### Dependências

Nenhuma (sprint inicial).

---

## Sprint 02 — Tenant model e persistência

| Campo          | Conteúdo                                             |
| -------------- | ---------------------------------------------------- |
| **Objetivo**   | Multi-tenancy estrutural com Organization persistida |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                    |

### Entregáveis

- Prisma schema: `organizations`, `users` (stub), timestamps
- `@baos/shared`: branded types (`OrganizationId`)
- Tenant Module: CRUD organization
- Middleware `TenantContext` (AsyncLocalStorage)
- Todas as queries com filtro `organization_id`
- Seed: organization `box-aberto`

### Software funcionando ao final

```bash
curl http://localhost:3000/api/v1/organizations
# → lista org box-aberto

curl -X POST .../organizations -d '{ "name": "Demo", "slug": "demo" }'
# → 201 Created
```

### Critérios de aceite

- [ ] Toda tabela de negócio criada nesta sprint inclui `organization_id`
- [ ] Seed idempotente (`pnpm db:seed`)
- [ ] Teste de integração: org isolada por ID

### Riscos

| Risco                  | Mitigação                                  |
| ---------------------- | ------------------------------------------ |
| Esquecer tenant filter | Repository base com scope obrigatório      |
| Prisma migration drift | Uma migration por sprint; review checklist |

### Dependências

**S01** (infra + API running).

---

## Sprint 03 — IAM: autenticação e RBAC

| Campo          | Conteúdo                                 |
| -------------- | ---------------------------------------- |
| **Objetivo**   | API protegida com JWT e roles por tenant |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas        |

### Entregáveis

- IAM Module: login, refresh token, password hash
- RBAC: roles `admin`, `editor`, `viewer`
- Guards: `AuthGuard`, `RolesGuard`
- Decorators: `@CurrentUser()`, `@RequireRoles()`
- Users vinculados a organization
- Seed: usuário admin Box Aberto

### Software funcionando ao final

```bash
# Login
curl -X POST .../auth/login -d '{ "email", "password" }'
# → { "accessToken", "refreshToken" }

# Sem token → 401
curl .../organizations → 401

# Com token → 200
curl -H "Authorization: Bearer ..." .../organizations → 200
```

### Critérios de aceite

- [ ] Endpoints protegidos rejeitam token inválido/expirado
- [ ] Role `viewer` não acessa endpoints `admin`
- [ ] JWT contém `organizationId` e `roles`

### Riscos

| Risco               | Mitigação                                                 |
| ------------------- | --------------------------------------------------------- |
| Token sem tenant    | Claim `organizationId` obrigatório; teste                 |
| Refresh token theft | HttpOnly cookie ou rotation (documentar trade-off Fase 1) |

### Dependências

**S02** (organizations, users table).

---

## Sprint 04 — Domain Config e seed Box Aberto

| Campo          | Conteúdo                                                       |
| -------------- | -------------------------------------------------------------- |
| **Objetivo**   | Nicho configurável via DomainProfile — zero regra F1 no código |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                              |

### Entregáveis

- Domain Config Module
- Prisma: `domain_profiles`, `source_configs`, `channel_configs`
- Import YAML → DB (`configs/tenants/box-aberto/domain-profile.yaml`)
- Validação Zod on import
- API: `GET/PATCH /api/v1/config/profile`, `/config/sources`
- Cache Redis (TTL 5min) + invalidação on update

### Software funcionando ao final

```bash
curl -H "Authorization: Bearer ..." .../config/profile
# → taxonomia F1/MotoGP, voice pt-BR, policies (approval_required: true)

curl .../config/sources
# → lista RSS configurados para Box Aberto
```

### Critérios de aceite

- [ ] Nenhuma string "Formula 1" / "MotoGP" em código de domínio
- [ ] Alterar YAML + reimport reflete na API
- [ ] Profile inválido falha no boot com erro claro

### Riscos

| Risco                   | Mitigação                                    |
| ----------------------- | -------------------------------------------- |
| Config drift YAML vs DB | DB = runtime source; YAML = seed documentado |
| JSONB schema creep      | Zod schema versionado                        |

### Dependências

**S02**, **S03** (auth para endpoints config).

---

## Sprint 05 — Storage abstraction e observabilidade base

| Campo          | Conteúdo                                                  |
| -------------- | --------------------------------------------------------- |
| **Objetivo**   | Upload/download de arquivos + logs/traces correlacionados |
| **Estimativa** | 8 dias úteis · 1 dev · 2 semanas                          |

### Entregáveis

- `@baos/shared` ou infra: interface `StorageProvider`
- Implementação `LocalFilesystemStorage`
- Storage Module (DI strategy)
- Prisma: metadados de arquivo (opcional) ou endpoint stateless
- API: `POST /api/v1/storage/upload`, `GET .../storage/:key`
- Pino structured logging + requestId
- OpenTelemetry trace básico (HTTP spans)

### Software funcionando ao final

```bash
curl -X POST -F "file=@test.png" .../storage/upload
# → { "storageKey": "org-uuid/...", "checksum": "sha256..." }

curl .../storage/{key} → binary PNG
```

Logs JSON incluem `traceId`, `organizationId`.

### Critérios de aceite

- [ ] Arquivo isolado por prefixo `organizationId/` no storage
- [ ] Nenhum path absoluto hardcoded fora do adapter
- [ ] Upload > 10MB rejeitado com 413

### Riscos

| Risco          | Mitigação                          |
| -------------- | ---------------------------------- |
| OTel overhead  | Sampling 10% em dev                |
| Path traversal | Sanitize keys; testes de segurança |

### Dependências

**S02**, **S03**.

---

## Sprint 06 — LLM Gateway (provider único)

| Campo          | Conteúdo                                           |
| -------------- | -------------------------------------------------- |
| **Objetivo**   | Camada de abstração LLM operacional com 1 provider |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                  |

### Entregáveis

- Package `@baos/llm-gateway`
- `ProviderAdapter`: OpenAI (primeiro)
- Interface: `complete()`, `completeStructured()`
- `OutputValidator` (Zod)
- `TokenBudget` stub (log only)
- `AuditLogger`: prompt hash, tokens, latency
- API dev: `POST /api/v1/internal/llm/complete` (admin only)
- Proibição enforced: nenhum import OpenAI fora do package

### Software funcionando ao final

```bash
curl -X POST .../internal/llm/complete \
  -d '{ "prompt": "Say OK", "schema": { "type": "object", ... } }'
# → { "data": { "message": "OK" }, "meta": { "tokens": 12, "promptHash": "..." } }
```

### Critérios de aceite

- [ ] Structured output inválido → retry 1x → erro tipado
- [ ] API key nunca aparece em logs
- [ ] Lint rule ou grep CI bloqueia `from 'openai'` fora de `@baos/llm-gateway`

### Riscos

| Risco            | Mitigação                                |
| ---------------- | ---------------------------------------- |
| Custo LLM em dev | Budget env var; mock adapter para testes |
| Latência alta    | Timeout 30s configurável                 |

### Dependências

**S03** (endpoint protegido), **S05** (logging).

---

## Sprint 07 — Workflow Engine v1 (linear)

| Campo          | Conteúdo                                  |
| -------------- | ----------------------------------------- |
| **Objetivo**   | Orquestrar steps lineares com audit trail |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas         |

### Entregáveis

- Package `@baos/workflow-engine`
- Prisma: `workflow_definitions`, `runs`, `run_steps`, `run_events`
- State machine: pending → running → completed | failed
- BullMQ fila `workflow` + `WorkflowWorker`
- Steps tipos: `noop`, `log` (placeholders extensíveis)
- API: `POST /api/v1/workflows/{slug}/trigger`, `GET /api/v1/runs/{id}`
- RunEvent append-only a cada transição

### Software funcionando ao final

```bash
# Trigger workflow demo de 3 steps noop
curl -X POST .../workflows/demo-linear/trigger
# → { "runId": "..." }

curl .../runs/{runId}
# → status: completed, steps: 3, events: 6+
```

Worker processa job assincronamente; API retorna 202.

### Critérios de aceite

- [ ] RunEvents imutáveis (sem UPDATE em run_events)
- [ ] Falha em step → status failed + RunEvent com erro
- [ ] `runId` + `traceId` correlacionados em logs

### Riscos

| Risco                    | Mitigação                          |
| ------------------------ | ---------------------------------- |
| Scope creep (DAG, gates) | Linear only; DAG Sprint 13+        |
| Job lost on Redis flush  | Persist Run state antes de enqueue |

### Dependências

**S02**, **S05** (queue/redis), **S03**.

---

## Sprint 08 — Agent Registry e Runtime

| Campo          | Conteúdo                                              |
| -------------- | ----------------------------------------------------- |
| **Objetivo**   | Executar agentes registrados dentro de workflow steps |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                     |

### Entregáveis

- Package `@baos/agent-runtime`
- Prisma: `agent_definitions`, `prompt_templates` (schema)
- Agent Module + Registry
- Seed agents heurísticos: `collect.deduplicator.v1`, `collect.normalizer.v1`
- Workflow step type: `agent`
- Input/output validation (Zod schemas)
- RunEvent inclui `agentId`, metadata

### Software funcionando ao final

```bash
# Workflow "normalize-item" com step agent collect.normalizer.v1
curl -X POST .../workflows/normalize-item/trigger \
  -d '{ "params": { "html": "<p>Test</p>" } }'
# → Run completed; output texto limpo no run step output
```

### Critérios de aceite

- [ ] Input inválido → fail fast antes de executar agent
- [ ] Agent desconhecido → erro `AGENT_NOT_FOUND`
- [ ] Schemas versionados no seed

### Riscos

| Risco               | Mitigação                                       |
| ------------------- | ----------------------------------------------- |
| Registry complexity | Platform agents only; tenant override Sprint 20 |
| Schema drift        | Agent ID inclui `.v1` major                     |

### Dependências

**S06** (LLM gateway wired, mesmo que agents desta sprint sejam heuristic), **S07**.

---

## Sprint 09 — Ingestion: coleta RSS

| Campo          | Conteúdo                                |
| -------------- | --------------------------------------- |
| **Objetivo**   | Coletar RawItems de fontes configuradas |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas       |

### Entregáveis

- Ingestion Module
- Prisma: `raw_items`, `source_cursors`, `collect_jobs`
- `RssAdapter` (Strategy)
- BullMQ fila `collect` + `CollectWorker`
- Dedup: `(organization_id, source_config_id, external_id)`
- Domain event: `raw-item.ingested`
- API: `POST /api/v1/ingestion/trigger`, `GET /api/v1/ingestion/items`
- Scheduler: repeatable job (cron) via BullMQ

### Software funcionando ao final

```bash
curl -X POST .../ingestion/trigger -d '{ "sourceId": "rss-motorsport-news" }'
# → 202, collect job enqueued

curl .../ingestion/items?limit=5
# → RawItems com title, url, fetchedAt (deduped)
```

Re-run collect não duplica items.

### Critérios de aceite

- [ ] Feed RSS real (ou fixture) parseado corretamente
- [ ] SourceCursor avança após collect
- [ ] Event `raw-item.ingested` emitido (listener log OK)

### Riscos

| Risco                      | Mitigação                                  |
| -------------------------- | ------------------------------------------ |
| Feed instável / rate limit | Retry policy fila collect; timeout         |
| HTML malformado            | Adapter defensivo; RawItem com rawMetadata |

### Dependências

**S04** (source configs), **S07** (queue pattern), **S08** (normalizer opcional em pipeline).

---

## Sprint 10 — Knowledge: extração básica

| Campo          | Conteúdo                                                     |
| -------------- | ------------------------------------------------------------ |
| **Objetivo**   | Transformar RawItems em entidades e fatos no knowledge graph |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas                            |

### Entregáveis

- Knowledge Module
- Prisma: `entities`, `facts`, `relations`, `source_attributions`
- LLM agents: `knowledge.entity-extractor.v1`, `knowledge.fact-extractor.v1`
- Listener: `OnRawItemIngested` → enqueue enrich job
- Workflow `ingest-and-enrich` (collect → enrich)
- API: `GET /api/v1/knowledge/entities`, `/knowledge/facts?entityId=`

### Software funcionando ao final

```bash
# Pipeline completo Fase 0
curl -X POST .../workflows/ingest-and-enrich/trigger
# → collect RSS → RawItem → entities/facts

curl .../knowledge/entities
# → entidades extraídas com sourceAttribution
```

Demo: Run com audit trail de collect + LLM extraction.

### Critérios de aceite

- [ ] Todo Fact possui `source_attribution_id`
- [ ] Workflow RunEvents incluem tokens/custo LLM
- [ ] Critério de saída Fase 0 arquitetura atendido

### Riscos

| Risco               | Mitigação                             |
| ------------------- | ------------------------------------- |
| Alucinação em facts | Confidence score; flag low confidence |
| Custo LLM alto      | Processar top N items; batch config   |

### Dependências

**S06**, **S08**, **S09**.

### Milestone Fase 0

**Demo:** RSS → RawItem → Entity/Fact → Run auditável em < 15 min (manual trigger).

---

# Fase 1 — Editorial Loop (Box Aberto)

> **Meta da fase:** conteúdo publicado end-to-end com aprovação humana.

---

## Sprint 11 — Intelligence: trend scoring

| Campo          | Conteúdo                                                      |
| -------------- | ------------------------------------------------------------- |
| **Objetivo**   | Ranquear oportunidades editoriais a partir do knowledge graph |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                             |

### Entregáveis

- Intelligence Module
- Prisma: `trend_candidates`
- Agent: `intelligence.trend-scorer.v1` (hybrid heuristic + LLM rationale)
- Agent: `intelligence.urgency-classifier.v1`
- API: `GET /api/v1/intelligence/trends?status=active`
- Workflow step: `score`

### Software funcionando ao final

```bash
curl .../intelligence/trends
# → TrendCandidates com score, urgency, rationale, sourceRawItemIds
```

Trend gerado a partir de RawItems/entities recentes.

### Critérios de aceite

- [ ] Todo candidate tem `rationale` não vazio
- [ ] `expires_at` definido (TTL)
- [ ] Score 0.0–1.0 normalizado

### Riscos

| Risco            | Mitigação                                         |
| ---------------- | ------------------------------------------------- |
| Score arbitrário | Heurísticas documentadas (recency, source weight) |
| Noise excessivo  | Threshold mínimo configurável no DomainProfile    |

### Dependências

**S10** (knowledge graph populado).

---

## Sprint 12 — Editorial: brief e draft

| Campo          | Conteúdo                                            |
| -------------- | --------------------------------------------------- |
| **Objetivo**   | Gerar ContentBrief e ContentDraft a partir de trend |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas                   |

### Entregáveis

- Editorial Module
- Prisma: `content_briefs`, `content_drafts`
- Prompt Registry v1 (DB + seed YAML)
- Agents: `editorial.brief-generator.v1`, `editorial.writer.v1`
- Workflow `suggest-draft`: score → brief → draft
- API: `GET /api/v1/editorial/drafts`, `GET .../drafts/{id}`

### Software funcionando ao final

```bash
curl -X POST .../workflows/suggest-draft/trigger
# → ContentDraft status: suggested

curl .../editorial/drafts/{id}
# → title, body, sourceAttributions[], status: suggested
```

Copy em pt-BR conforme DomainProfile voice.

### Critérios de aceite

- [ ] Draft referencia Fact/RawItem IDs em sourceAttributions
- [ ] Prompts no registry, não inline no código
- [ ] Tempo collect → draft < 15 min (smoke test)

### Riscos

| Risco          | Mitigação                           |
| -------------- | ----------------------------------- |
| Copy genérico  | Prompt com keyFacts obrigatórios    |
| Inventar fatos | Output schema exige attribution IDs |

### Dependências

**S06**, **S08**, **S11**.

---

## Sprint 13 — Approval gate (human-in-the-loop)

| Campo          | Conteúdo                                               |
| -------------- | ------------------------------------------------------ |
| **Objetivo**   | Operador aprova/rejeita draft; workflow pausa e retoma |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                      |

### Entregáveis

- State machine ContentDraft: suggested → in_review → approved | rejected
- Prisma: `approvals`
- Workflow gate step: `waiting_human`
- Run status: `waiting_human` → resume on approval
- API: `POST /api/v1/editorial/drafts/{id}/submit-review`
- API: `POST /api/v1/editorial/drafts/{id}/approve`
- API: `POST /api/v1/editorial/drafts/{id}/reject`
- Agent: `editorial.fact-checker.v1` (pre-approval step)

### Software funcionando ao final

```bash
# Workflow pausa aguardando humano
curl .../runs/{runId} → status: waiting_human

curl -X POST .../drafts/{id}/approve
# → Run retoma automaticamente para próximo step (noop ou art stub)
```

### Critérios de aceite

- [ ] Impossível publicar draft não approved (teste negativo)
- [ ] Approval registrada com userId e timestamp
- [ ] Reject encerra branch do workflow gracefully

### Riscos

| Risco               | Mitigação                               |
| ------------------- | --------------------------------------- |
| Run stuck forever   | TTL + alerta em Run waiting_human > 48h |
| Race double-approve | Optimistic lock em draft version        |

### Dependências

**S07** (gate support — estender engine), **S12**.

---

## Sprint 14 — Art: imagem estática

| Campo          | Conteúdo                                           |
| -------------- | -------------------------------------------------- |
| **Objetivo**   | Produzir VisualArtifact a partir de draft aprovado |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas                  |

### Entregáveis

- Art Module
- Prisma: `visual_templates`, `visual_artifacts`, `render_jobs`
- Template seed: `configs/tenants/box-aberto/templates/instagram-post.json`
- Agents: `art.template-filler.v1`, `art.image-generator.v1`
- BullMQ fila `art` + `ArtWorker`
- Storage integration para PNG output
- Workflow step pós-approval: render
- API: `GET /api/v1/art/artifacts/{id}` (metadata + signed URL local)

### Software funcionando ao final

```bash
# Após approve, workflow gera artifact
curl .../art/artifacts/{id}
# → { "storageKey", "mimeType": "image/png", "url": "..." }
```

Download da imagem renderizada funciona.

### Critérios de aceite

- [ ] Artifact linked a draftId aprovado
- [ ] Checksum SHA-256 persistido
- [ ] Render failure → RunEvent + retry (max 3)

### Riscos

| Risco                  | Mitigação                                          |
| ---------------------- | -------------------------------------------------- |
| Image gen cost/latency | Template-only fallback (sem AI image) configurável |
| Brand inconsistency    | Template constraints JSON                          |

### Dependências

**S05** (storage), **S06** (image model via gateway), **S13**.

---

## Sprint 15 — Publishing: canal único

| Campo          | Conteúdo                                     |
| -------------- | -------------------------------------------- |
| **Objetivo**   | Publicar artifact + copy em um canal externo |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas            |

### Entregáveis

- Publishing Module
- Prisma: `publications`, `delivery_attempts`
- Channel Adapter v1: `WebsiteAdapter` (webhook CMS) **ou** `InstagramAdapter` (decisão produto)
- BullMQ fila `publish` + `PublishWorker`
- Idempotency key por publication
- Workflow step: publish
- Domain event: `publication.completed`
- API: `GET /api/v1/publishing/publications/{id}`

### Software funcionando ao final

```bash
curl .../publishing/publications/{id}
# → status: published, externalId: "...", publishedAt: "..."
```

Post visível no canal destino (staging).

### Critérios de aceite

- [ ] Retry não cria post duplicado (idempotency test)
- [ ] OAuth/token de canal encrypted at rest
- [ ] Publication só aceita draft `approved`

### Riscos

| Risco                  | Mitigação                                       |
| ---------------------- | ----------------------------------------------- |
| API Instagram instável | Adapter + DLQ; WebsiteAdapter como fallback dev |
| Token expiry           | Refresh flow + erro claro ao operador           |

### Dependências

**S04** (channel config), **S14** (artifact), **S13** (approved draft).

---

## Sprint 16 — Analytics: métricas pós-publicação

| Campo          | Conteúdo                                   |
| -------------- | ------------------------------------------ |
| **Objetivo**   | Coletar métricas e emitir learning signals |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas          |

### Entregáveis

- Analytics Module
- Prisma: `metric_snapshots`, `learning_signals`
- BullMQ fila `analytics` (delayed job: 1h, 24h)
- Listener: `publication.completed` → schedule metric collect
- MetricCollector (channel API ou manual input Fase 1)
- Agent: `intelligence.performance-analyzer.v1` (stub interpretação)
- API: `GET /api/v1/analytics/publications/{id}/metrics`

### Software funcionando ao final

```bash
# 1h após publish (ou trigger manual em dev)
curl .../analytics/publications/{id}/metrics
# → { "impressions", "engagement", "window": "24h" }
```

LearningSignal emitido para Intelligence.

### Critérios de aceite

- [ ] MetricSnapshot unique por (publication, window)
- [ ] Delayed job configurável
- [ ] Manual metric input API para dev quando channel API indisponível

### Riscos

| Risco                  | Mitigação                               |
| ---------------------- | --------------------------------------- |
| APIs sociais limitadas | Input manual + adapter mock documentado |
| Métricas vazias early  | Window 24h/48h; retry collect           |

### Dependências

**S15** (publication.completed event).

---

## Sprint 17 — Workflow E2E Box Aberto + hardening

| Campo          | Conteúdo                                                                    |
| -------------- | --------------------------------------------------------------------------- |
| **Objetivo**   | Pipeline editorial completo automatizado e estável para operação Box Aberto |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas                                           |

### Entregáveis

- Workflow unificado: `box-aberto-editorial-loop` (YAML em configs)
- Triggers: schedule (cron) + manual
- Workflow manual: `manual-editorial` (pula collect/trend)
- E2E test suite (mock LLM + mock channel)
- Smoke test script (`pnpm smoke:e2e`)
- Dashboard mínimo via API (runs, drafts pendentes) — ou OpenAPI + Bruno/Postman collection
- Documentação operacional: runbook Box Aberto
- Baseline custo LLM por publicação (log aggregation)

### Software funcionando ao final

```bash
pnpm smoke:e2e
# → collect → enrich → score → draft → approve (auto mock) → art → publish → metrics
# → ALL PASS
```

Operador real consegue aprovar draft via API e ver publicação em staging.

### Critérios de aceite (Fase 1 — métricas arquitetura)

- [ ] Tempo collect → draft < 15 min
- [ ] 100% drafts com sourceAttributions
- [ ] ≥ 1 publicação E2E em staging por operador
- [ ] Custo LLM/publicação documentado
- [ ] Zero publicações sem approval

### Riscos

| Risco                 | Mitigação                         |
| --------------------- | --------------------------------- |
| Integração frágil E2E | Mock adapters + 1 happy path real |
| Scope explosion       | Admin UI fora desta sprint        |

### Dependências

**S11–S16** (todos os módulos pipeline).

### Milestone Fase 1

**Box Aberto opera co-pilot editorial em staging.**

---

# Fase 2 — SaaS Readiness

> **Meta da fase:** plataforma pronta para segundo tenant e operação multi-canal.

---

## Sprint 18 — Segundo tenant e admin platform

| Campo          | Conteúdo                                           |
| -------------- | -------------------------------------------------- |
| **Objetivo**   | Provar isolamento multi-tenant com 2 organizations |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                  |

### Entregáveis

- Seed tenant `demo-tech` (config genérica, não F1)
- Platform admin role (super-admin cross-tenant)
- API: `POST /api/v1/platform/organizations` (provision tenant)
- PostgreSQL RLS policies ativadas
- Testes cross-tenant isolation (org A não vê org B)

### Software funcionando ao final

Dois tenants operam independentemente; dados isolados comprovados por teste automatizado.

### Critérios de aceite

- [ ] RLS bloqueia query cross-tenant mesmo se app omitir filter (teste)
- [ ] Provision novo tenant < 5 min via API/script

### Riscos

| Risco                   | Mitigação                                |
| ----------------------- | ---------------------------------------- |
| RLS + Prisma complexity | `SET app.current_org_id` per transaction |
| Super-admin abuse       | Audit log platform actions               |

### Dependências

**S17** (Fase 1 completa).

---

## Sprint 19 — Prompt Registry completo e model routing

| Campo          | Conteúdo                                        |
| -------------- | ----------------------------------------------- |
| **Objetivo**   | Prompts e models configuráveis por tenant/agent |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas               |

### Entregáveis

- Prompt Registry: tenant override, semver, rollback
- ModelRouter: primary + fallback (OpenAI + Anthropic)
- TokenBudget enforced (reject 429)
- API admin: `GET/POST /api/v1/agents`, `/prompts`
- Segundo provider no LLM Gateway

### Software funcionando ao final

Trocar model policy de `editorial.writer.v1` via API altera provider usado — sem redeploy.

### Critérios de aceite

- [ ] Quota exceeded → `QuotaExceededError`
- [ ] Fallback model acionado em failure primary (teste)
- [ ] Prompt rollback para versão anterior funciona

### Riscos

| Risco                     | Mitigação                  |
| ------------------------- | -------------------------- |
| Cost spike multi-provider | Budget per tenant enforced |

### Dependências

**S06**, **S08**, **S18**.

---

## Sprint 20 — Carrosséis e templates avançados

| Campo          | Conteúdo                          |
| -------------- | --------------------------------- |
| **Objetivo**   | Produzir carrossel multi-slide    |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas |

### Entregáveis

- Agent: `art.carousel-composer.v1`
- Template type `carousel` com slides JSONB
- VisualArtifact.type = `carousel`
- Publishing adapter suporta carousel (Instagram)
- Workflow update Box Aberto

### Software funcionando ao final

Draft aprovado → carrossel 5 slides PNG → publicado no canal.

### Critérios de aceite

- [ ] Cada slide referenciado no artifact.slides[]
- [ ] Publish envia sequência correta ao adapter

### Riscos

| Risco                         | Mitigação            |
| ----------------------------- | -------------------- |
| Instagram carousel API quirks | Test em sandbox Meta |

### Dependências

**S14**, **S15**.

---

## Sprint 21 — Multi-canal e n8n adapter

| Campo          | Conteúdo                                                       |
| -------------- | -------------------------------------------------------------- |
| **Objetivo**   | Publicar em múltiplos canais; n8n para integrações periféricas |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                              |

### Entregáveis

- Segundo Channel Adapter (Twitter/X ou LinkedIn — conforme produto)
- n8n webhook handler: `POST /webhooks/n8n/{orgId}/{flowId}`
- BAOS → n8n trigger para canal sem adapter nativo
- HMAC signature validation
- docker-compose opcional: serviço n8n local

### Software funcionando ao final

Mesmo draft publicado em 2 canais via workflow step paralelo (DAG v1).

### Critérios de aceite

- [ ] n8n não orquestra workflow core (apenas adapter)
- [ ] Webhook inválido → 401
- [ ] Workflow Engine suporta steps paralelos

### Riscos

| Risco                    | Mitigação                               |
| ------------------------ | --------------------------------------- |
| Lógica de negócio no n8n | Code review flows; contrato documentado |
| DAG complexity           | Limit 2 parallel branches Fase 2        |

### Dependências

**S07** (estender engine DAG), **S15**, **S17**.

---

## Sprint 22 — pgvector search e Admin UI mínima

| Campo          | Conteúdo                                             |
| -------------- | ---------------------------------------------------- |
| **Objetivo**   | Busca semântica no knowledge + UI operacional básica |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas                    |

### Entregáveis

- pgvector extension + embedding column em `entities`
- LLM Gateway: `embed()`
- Agent: `knowledge.entity-resolver.v1` (hybrid)
- API: `GET /api/v1/knowledge/search?q=...`
- App `apps/admin` (Next.js) **ou** Retool/internal — páginas: drafts pendentes, approve, runs
- Quotas UI (usage LLM)

### Software funcionando ao final

Operador usa UI para aprovar draft e disparar workflow — sem curl.

Busca semântica retorna entities relevantes.

### Critérios de aceite

- [ ] Entity resolver reduz duplicatas (métrica: merge count)
- [ ] Admin UI autentica via mesma API JWT
- [ ] Critério Fase 2 arquitetura atendido

### Riscos

| Risco              | Mitigação          |
| ------------------ | ------------------ |
| Admin UI scope     | MVP 3 telas only   |
| Reindex embeddings | Script documentado |

### Dependências

**S10**, **S13**, **S19**.

### Milestone Fase 2

**Plataforma SaaS-ready com 2 tenants, multi-canal, UI operacional.**

---

# Fase 3 — Video + Learning Loop

> **Meta da fase:** pipeline de vídeo assíncrono e feedback automático editorial.

---

## Sprint 23 — Video pipeline foundation

| Campo          | Conteúdo                                       |
| -------------- | ---------------------------------------------- |
| **Objetivo**   | Infraestrutura para jobs de vídeo long-running |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas              |

### Entregáveis

- ADR Fase 3 video (se ainda não existir)
- Fila `video` + worker pool dedicado (`apps/workers-video` ou concurrency config)
- VisualArtifact.type = `video` (schema)
- Render job stub: ffmpeg compose slides + audio
- Storage: upload video/mp4

### Software funcionando ao final

Workflow step `render-video` produz MP4 a partir de carrossel existente (slideshow video).

### Critérios de aceite

- [ ] Video job não bloqueia filas art/publish
- [ ] Timeout 10 min configurável
- [ ] Progress events em RunEvents

### Riscos

| Risco             | Mitigação                         |
| ----------------- | --------------------------------- |
| CPU/memory        | Worker isolado; limit concurrency |
| ffmpeg dependency | Docker image com ffmpeg           |

### Dependências

**S20** (carousel artifacts), **S05** (storage).

---

## Sprint 24 — Agent video composer

| Campo          | Conteúdo                                |
| -------------- | --------------------------------------- |
| **Objetivo**   | Agente compõe roteiro e assets de vídeo |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas       |

### Entregáveis

- Agent: `art.video-composer.v1`
- Template video (intro, slides, outro)
- Integração TTS opcional (gateway ou adapter)
- Workflow Box Aberto video variant

### Software funcionando ao final

Trend → draft → carrossel → **vídeo 30s** → publish (canal suportado).

### Critérios de aceite

- [ ] Video artifact com duration, resolution metadata
- [ ] Publish adapter aceita video/mp4

### Riscos

| Risco                 | Mitigação                        |
| --------------------- | -------------------------------- |
| Qualidade video baixa | MVP slideshow; iterar pós-launch |
| TTS cost              | Optional step                    |

### Dependências

**S23**.

---

## Sprint 25 — Learning loop automático

| Campo          | Conteúdo                                                    |
| -------------- | ----------------------------------------------------------- |
| **Objetivo**   | Analytics alimenta Intelligence e Editorial automaticamente |
| **Estimativa** | 10 dias úteis · 1 dev · 2 semanas                           |

### Entregáveis

- LearningSignal → TrendScorer weight adjustment (configurable)
- Editorial prioritizer usa performance histórica
- Agent: `intelligence.performance-analyzer.v1` (completo)
- Dashboard métricas: top topics, cost/publication, approval rate
- Scheduled job: weekly performance report

### Software funcionando ao final

Após 10 publicações com métricas, trend scorer prioriza tópicos similares aos de alta performance — observável via API.

### Critérios de aceite

- [ ] Learning weights auditáveis (config snapshot)
- [ ] Sem feedback loop invisível — rationale inclui performance data

### Riscos

| Risco                      | Mitigação                           |
| -------------------------- | ----------------------------------- |
| Overfit em amostra pequena | Minimum sample size antes de adjust |
| Oscillation                | Smoothing / decay factor            |

### Dependências

**S16**, **S11**, **S19**.

---

## Sprint 26 — Production hardening e launch Box Aberto

| Campo          | Conteúdo                                           |
| -------------- | -------------------------------------------------- |
| **Objetivo**   | Produção estável para operação contínua Box Aberto |
| **Estimativa** | 12 dias úteis · 1 dev · 2 semanas                  |

### Entregáveis

- Object storage S3/R2 (substituir local prod)
- CDN config documentada
- Backup PostgreSQL automatizado
- Alerting: failed runs, DLQ depth, quota 80%
- Load test básico (10 concurrent workflows)
- Runbooks: incident response, LLM outage, channel outage
- Security review checklist
- Deploy pipeline (staging → prod)

### Software funcionando ao final

Box Aberto em **produção** publicando conteúdo semanalmente com operador part-time.

### Critérios de aceite

- [ ] SLA interno: API 99.5% uptime
- [ ] Recovery: resume failed run documentado
- [ ] Métricas Fase 1 sustentadas por 2 semanas consecutivas

### Riscos

| Risco             | Mitigação                                |
| ----------------- | ---------------------------------------- |
| Prod premature    | Checklist go-live; staging por 2 sprints |
| Secret management | Vault ou managed secrets                 |

### Dependências

**S17**, **S22**, **S24**, **S25**.

### Milestone Fase 3 / Launch

**BAOS Studio operando Box Aberto em produção com loop de aprendizado.**

---

## Resumo de estimativas

| Fase         | Sprints | Dias úteis (1 dev) | Semanas |
| ------------ | ------- | ------------------ | ------- |
| 0 Foundation | S01–S10 | ~102               | ~20     |
| 1 Editorial  | S11–S17 | ~78                | ~14     |
| 2 SaaS       | S18–S22 | ~54                | ~10     |
| 3 Video      | S23–S26 | ~46                | ~8      |
| **Total**    | **26**  | **~280**           | **~52** |

### Composição de equipe sugerida

| Config                        | Impacto                             |
| ----------------------------- | ----------------------------------- |
| **1 dev full-stack**          | Roadmap como estimado (~12 meses)   |
| **2 devs** (API + workers/IA) | Fase 0–1 em ~4–5 meses              |
| **+1 devops part-time**       | Sprint 26 antecipada; S01 CI melhor |

---

## Definição de pronto (DoD) — toda sprint

- [ ] Código mergeado na branch principal
- [ ] Testes unitários + integração relevantes passando
- [ ] Smoke test da sprint documentado e executável
- [ ] OpenAPI atualizado (se endpoints novos)
- [ ] Sem regressão: smoke test sprints anteriores passa
- [ ] Demo gravada ou script reproduzível (< 5 min)

---

## Rastreabilidade roadmap ↔ arquitetura

| Sprint  | Bounded contexts          | ADRs principais           |
| ------- | ------------------------- | ------------------------- |
| S01–S03 | IAM, Tenant               | ADR-002, ADR-007, ADR-023 |
| S04     | Domain Config             | ADR-019                   |
| S05     | Storage, Observability    | ADR-009, ADR-022          |
| S06     | LLM Gateway               | ADR-008                   |
| S07–S08 | Workflow, Agent           | ADR-005, ADR-010, ADR-016 |
| S09–S10 | Ingestion, Knowledge      | ADR-004, ADR-013          |
| S11–S17 | Intelligence → Analytics  | ADR-014, ADR-011          |
| S18–S22 | Platform scale            | ADR-007, ADR-018, ADR-006 |
| S23–S26 | Art (video), Intelligence | ADR-020, novos ADRs video |

---

## Próximos passos imediatos

1. **Aprovar roadmap** ou ajustar escopo de S15 (Instagram vs Website)
2. **Kickoff Sprint 01** — bootstrap monorepo
3. Criar board (Linear/Jira) com 26 epics = sprints
4. Agendar demo quinzenal alinhada ao fim de cada sprint
