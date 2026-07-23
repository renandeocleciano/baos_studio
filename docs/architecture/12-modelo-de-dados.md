# 12 — Modelo de Dados

Visão lógica do modelo de dados da plataforma BAOS Studio. Schema físico será materializado via Prisma migrations na implementação.

**Versão:** 1.0.0  
**Relacionado:** [ADR-003](./11-decisoes-tecnicas.md#adr-003-postgresql--prisma-como-persistência), [ADR-004](./11-decisoes-tecnicas.md#adr-004-modelo-entity-fact-relation-no-postgresql), [ADR-007](./11-decisoes-tecnicas.md#adr-007-multi-tenancy-row-level--rls)

---

## 1. Princípios do modelo

| Princípio                | Descrição                                                | Justificativa            |
| ------------------------ | -------------------------------------------------------- | ------------------------ |
| **Tenant ownership**     | Toda entidade de negócio possui `organization_id`        | Multi-tenancy estrutural |
| **Context ownership**    | Tabelas owned por bounded context — sem FK cross-context | Boundaries DDD           |
| **Referências por ID**   | Cross-context via UUID, não FK                           | Desacoplamento de schema |
| **Audit append-only**    | RunEvents, DeliveryAttempts imutáveis                    | Compliance e debug       |
| **Metadados vs blobs**   | Binários no Storage Provider; DB guarda refs             | Performance e backup     |
| **Soft delete seletivo** | Onde operador pode "desfazer"                            | UX editorial             |

---

## 2. Diagrama ER — visão macro

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : has
    ORGANIZATION ||--|| DOMAIN_PROFILE : has
    ORGANIZATION ||--o{ WORKFLOW_DEFINITION : owns
    ORGANIZATION ||--o{ RUN : executes

    DOMAIN_PROFILE ||--o{ SOURCE_CONFIG : defines
    DOMAIN_PROFILE ||--o{ CHANNEL_CONFIG : defines

    SOURCE_CONFIG ||--o{ RAW_ITEM : produces
    RAW_ITEM ||--o{ SOURCE_ATTRIBUTION : tracks

    RAW_ITEM }o--o{ ENTITY : mentions
    ENTITY ||--o{ FACT : has
    ENTITY ||--o{ RELATION : source
    ENTITY ||--o{ RELATION : target

    RUN ||--o{ RUN_STEP : contains
    RUN ||--o{ RUN_EVENT : logs

    TREND_CANDIDATE ||--o| CONTENT_BRIEF : generates
    CONTENT_BRIEF ||--o{ CONTENT_DRAFT : produces
    CONTENT_DRAFT ||--o{ APPROVAL : requires

    CONTENT_DRAFT ||--o{ VISUAL_ARTIFACT : renders
    CONTENT_DRAFT ||--o{ PUBLICATION : publishes

    PUBLICATION ||--o{ DELIVERY_ATTEMPT : attempts
    PUBLICATION ||--o{ METRIC_SNAPSHOT : measures

    AGENT_DEFINITION ||--o{ PROMPT_TEMPLATE : uses
```

---

## 3. Aggregates por contexto

### 3.1 IAM Context

| Aggregate | Entidades        | Invariantes                  |
| --------- | ---------------- | ---------------------------- |
| **User**  | User, Session    | Email único; password hashed |
| **Role**  | Role, Permission | RBAC scoped por organization |

**Justificativa:** IAM isolado — mudanças de auth não afetam pipeline editorial.

---

### 3.2 Tenant Context

| Aggregate        | Entidades                           | Invariantes                       |
| ---------------- | ----------------------------------- | --------------------------------- |
| **Organization** | Organization, Quota, TenantSettings | Slug único; quota limits enforced |

```
organizations
├── id (PK, UUID)
├── slug (unique)
├── name
├── plan_id (FK → plans, futuro)
├── status (active | suspended)
├── created_at, updated_at
```

```
quotas
├── id (PK)
├── organization_id (FK)
├── resource (llm_tokens | storage_bytes | jobs_per_day)
├── limit_value
├── period (daily | monthly)
├── current_usage (cached, reset by job)
```

**Justificativa:** Quota como entidade separada permite múltiplos limites por tenant sem JSONB opaco.

---

### 3.3 Domain Config Context

| Aggregate         | Entidades                                                                 | Invariantes                                      |
| ----------------- | ------------------------------------------------------------------------- | ------------------------------------------------ |
| **DomainProfile** | DomainProfile, TaxonomyNode, SourceConfig, ChannelConfig, EditorialPolicy | Uma profile ativa por org; validação Zod on save |

```
domain_profiles
├── id (PK)
├── organization_id (FK, unique active)
├── version
├── voice (JSONB: tone, language)
├── policies (JSONB: require_source_attribution, auto_publish, approval_required)
├── config_snapshot (JSONB: full resolved config)
├── created_at, updated_at
```

```
source_configs
├── id (PK)
├── organization_id (FK)
├── domain_profile_id (FK)
├── slug
├── type (rss | api | manual)
├── config (JSONB: url, headers, schedule)
├── enabled
```

```
channel_configs
├── id (PK)
├── organization_id (FK)
├── slug
├── type (instagram | website | n8n)
├── credentials_ref (encrypted token ref)
├── format_constraints (JSONB)
├── enabled
```

**Justificativa:** JSONB para config flexível por tipo de source/channel; colunas tipadas para campos queryáveis (enabled, type, slug).

---

### 3.4 Ingestion Context

| Aggregate      | Entidades                         | Invariantes                          |
| -------------- | --------------------------------- | ------------------------------------ |
| **CollectJob** | CollectJob, RawItem, SourceCursor | Dedup por (org, source, external_id) |

```
raw_items
├── id (PK)
├── organization_id (FK)
├── source_config_id (FK)
├── external_id (dedup key)
├── title, content, url
├── published_at, fetched_at
├── raw_metadata (JSONB)
├── content_hash (SHA-256)
├── UNIQUE (organization_id, source_config_id, external_id)
```

```
source_cursors
├── id (PK)
├── source_config_id (FK, unique)
├── last_fetched_at
├── cursor_data (JSONB: etag, offset)
```

**Justificativa:** Dedup constraint no DB previne race conditions em collect concurrent.

---

### 3.5 Knowledge Context

| Aggregate  | Entidades                                 | Invariantes                                       |
| ---------- | ----------------------------------------- | ------------------------------------------------- |
| **Entity** | Entity, Fact, Relation, SourceAttribution | Fact sempre tem sourceAttribution; confidence 0–1 |

```
entities
├── id (PK)
├── organization_id (FK)
├── type (person | team | event | topic | organization)
├── canonical_name
├── aliases (JSONB array)
├── taxonomy_path (JSONB)
├── embedding (vector, Fase 2)
├── created_at, updated_at
```

```
facts
├── id (PK)
├── organization_id (FK)
├── entity_id (FK)
├── predicate
├── value (JSONB)
├── valid_from, valid_to (nullable)
├── confidence (decimal)
├── source_attribution_id (FK)
```

```
relations
├── id (PK)
├── organization_id (FK)
├── source_entity_id (FK)
├── target_entity_id (FK)
├── type
├── confidence
├── source_attribution_id (FK)
```

```
source_attributions
├── id (PK)
├── organization_id (FK)
├── raw_item_id (FK, nullable)
├── url, title
├── fetched_at
```

**Justificativa:** E+F+R model (ADR-004). SourceAttribution como entidade first-class garante rastreabilidade editorial.

---

### 3.6 Intelligence Context

| Aggregate          | Entidades                                  | Invariantes                       |
| ------------------ | ------------------------------------------ | --------------------------------- |
| **TrendCandidate** | TrendCandidate, TrendScore, LearningSignal | expires_at obrigatório; score 0–1 |

```
trend_candidates
├── id (PK)
├── organization_id (FK)
├── score (decimal)
├── urgency (breaking | high | normal | evergreen)
├── rationale (text)
├── related_entity_ids (JSONB array of UUIDs)
├── source_raw_item_ids (JSONB array)
├── expires_at
├── status (active | consumed | expired)
├── created_at
```

```
learning_signals
├── id (PK)
├── organization_id (FK)
├── topic_entity_id (FK, nullable)
├── publication_id (FK ref, sem FK cross-context)
├── performance_score (decimal)
├── signal_type (topic | format | channel | timing)
├── metadata (JSONB)
├── created_at
```

**Justificativa:** Trend candidates com TTL evitam pautas stale. Learning signals fecham feedback loop sem acoplar schema de Analytics.

---

### 3.7 Editorial Context

| Aggregate        | Entidades                                               | Invariantes                                                    |
| ---------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| **ContentDraft** | ContentBrief, ContentDraft, Approval, EditorialDecision | Transições via state machine; approved required before handoff |

```
content_briefs
├── id (PK)
├── organization_id (FK)
├── trend_candidate_id (UUID ref)
├── topic, angle
├── target_channel_id (UUID ref)
├── key_fact_ids (JSONB array)
├── tone_override (nullable)
├── constraints (JSONB)
├── created_at
```

```
content_drafts
├── id (PK)
├── organization_id (FK)
├── brief_id (FK)
├── title, body
├── source_attributions (JSONB)
├── status (suggested | in_review | approved | rejected | revision)
├── version (int, increment on edit)
├── created_at, updated_at
```

```
approvals
├── id (PK)
├── organization_id (FK)
├── draft_id (FK)
├── approved_by (FK → users)
├── decision (approved | rejected)
├── comment (nullable)
├── created_at
```

**Justificativa:** Approval como entidade separada (não apenas status) preserva histórico de decisões humanas — audit requirement.

---

### 3.8 Art Context

| Aggregate          | Entidades                                 | Invariantes                                        |
| ------------------ | ----------------------------------------- | -------------------------------------------------- |
| **VisualArtifact** | VisualTemplate, RenderJob, VisualArtifact | storage_key obrigatório; checksum validado on read |

```
visual_templates
├── id (PK)
├── organization_id (FK, nullable for platform templates)
├── slug, name
├── type (image | carousel)
├── definition (JSONB: slots, dimensions, brand rules)
├── version
```

```
visual_artifacts
├── id (PK)
├── organization_id (FK)
├── draft_id (UUID ref)
├── template_id (FK)
├── type (image | carousel | video)
├── storage_key
├── mime_type
├── dimensions (JSONB)
├── slides (JSONB, carousel)
├── checksum (SHA-256)
├── created_at
```

```
render_jobs
├── id (PK)
├── organization_id (FK)
├── draft_id, template_id
├── status (pending | rendering | completed | failed)
├── artifact_id (FK, nullable)
├── run_id (UUID ref)
```

**Justificativa:** RenderJob separado de Artifact permite retry de render sem recriar draft.

---

### 3.9 Publishing Context

| Aggregate       | Entidades                                             | Invariantes                                    |
| --------------- | ----------------------------------------------------- | ---------------------------------------------- |
| **Publication** | Publication, Schedule, DeliveryAttempt, PublishResult | Idempotency key unique; state machine enforced |

```
publications
├── id (PK)
├── organization_id (FK)
├── draft_id (UUID ref)
├── artifact_id (UUID ref)
├── channel_config_id (FK)
├── status (draft | scheduled | publishing | published | failed)
├── scheduled_at
├── published_at (nullable)
├── external_id (nullable, from channel)
├── idempotency_key
├── parent_publication_id (FK, republish chain)
├── UNIQUE (organization_id, idempotency_key)
```

```
delivery_attempts
├── id (PK)
├── organization_id (FK)
├── publication_id (FK)
├── attempt_number
├── status (success | failure)
├── error_code, error_message
├── response_payload (JSONB)
├── attempted_at
```

**Justificativa:** DeliveryAttempts append-only para debug de falhas de canal. Idempotency previne posts duplicados.

---

### 3.10 Analytics Context

| Aggregate          | Entidades                         | Invariantes                           |
| ------------------ | --------------------------------- | ------------------------------------- |
| **MetricSnapshot** | MetricSnapshot, PerformanceReport | Um snapshot por (publication, window) |

```
metric_snapshots
├── id (PK)
├── organization_id (FK)
├── publication_id (UUID ref)
├── channel_type
├── window (1h | 24h | 48h)
├── impressions, reach, engagement, clicks
├── raw_metrics (JSONB)
├── collected_at
├── UNIQUE (publication_id, window)
```

**Justificativa:** Snapshots por window porque métricas de rede social estabilizam ao longo do tempo.

---

### 3.11 Workflow Context

| Aggregate | Entidades                                  | Invariantes                                       |
| --------- | ------------------------------------------ | ------------------------------------------------- |
| **Run**   | WorkflowDefinition, Run, RunStep, RunEvent | RunEvents imutáveis; Run status via state machine |

```
workflow_definitions
├── id (PK)
├── organization_id (FK, nullable for platform)
├── slug
├── version
├── definition (JSONB: steps, params, triggers)
├── enabled
```

```
runs
├── id (PK)
├── organization_id (FK)
├── workflow_definition_id (FK)
├── status (pending | running | waiting_human | completed | failed)
├── params (JSONB)
├── current_step_id
├── started_at, completed_at
├── triggered_by (schedule | manual | event)
```

```
run_steps
├── id (PK)
├── run_id (FK)
├── step_id (slug from definition)
├── status (pending | executing | completed | failed | skipped)
├── input_snapshot (JSONB)
├── output_snapshot (JSONB)
├── started_at, completed_at
```

```
run_events
├── id (PK)
├── run_id (FK)
├── step_id
├── event_type
├── payload (JSONB)
├── agent_id (nullable)
├── llm_metadata (JSONB: tokens, model, cost, prompt_hash)
├── occurred_at
-- append-only: no updated_at
```

**Justificativa:** RunEvent como audit trail light (ADR-016). input/output snapshot em RunStep permite resume.

---

### 3.12 Agent Context

| Aggregate           | Entidades                                    | Invariantes                                             |
| ------------------- | -------------------------------------------- | ------------------------------------------------------- |
| **AgentDefinition** | AgentDefinition, PromptTemplate, AgentSchema | Schema versioned; deprecated agents reference successor |

```
agent_definitions
├── id (PK) -- e.g. editorial.writer.v1
├── organization_id (FK, nullable for platform)
├── capability
├── version (semver)
├── status (active | deprecated | experimental)
├── input_schema (JSONB)
├── output_schema (JSONB)
├── model_policy (JSONB)
├── prompt_template_id (FK)
├── implementation (llm | heuristic | hybrid)
├── deprecated_by (nullable)
```

```
prompt_templates
├── id (PK)
├── organization_id (FK, nullable)
├── agent_id (FK ref)
├── version (semver)
├── template (text)
├── variables (JSONB)
```

**Justificativa:** Agent + Prompt separados permitem prompt iteration sem bump de agent version quando schema unchanged.

---

## 4. Referências cross-context

Contextos **não** usam FK para entidades de outros contextos. Usam **UUID references** validadas na application layer:

| Referência           | De                      | Para         | Validação                     |
| -------------------- | ----------------------- | ------------ | ----------------------------- |
| `draft_id`           | Art, Publishing         | Editorial    | Sync query ou event payload   |
| `publication_id`     | Analytics, Intelligence | Publishing   | Event `publication.completed` |
| `raw_item_id`        | Knowledge               | Ingestion    | Event `raw-item.ingested`     |
| `trend_candidate_id` | Editorial               | Intelligence | Sync query                    |

**Justificativa:** FK cross-context acopla schemas e impede extração futura para microservices. UUID ref + validation é padrão modular monolith.

---

## 5. Índices recomendados (Fase 1)

| Tabela             | Índice                                                    | Justificativa     |
| ------------------ | --------------------------------------------------------- | ----------------- |
| `raw_items`        | `(organization_id, source_config_id, external_id)` UNIQUE | Dedup             |
| `content_drafts`   | `(organization_id, status, created_at DESC)`              | Listagem operador |
| `runs`             | `(organization_id, status, started_at DESC)`              | Monitoramento     |
| `run_events`       | `(run_id, occurred_at)`                                   | Audit query       |
| `publications`     | `(organization_id, status, scheduled_at)`                 | Scheduler         |
| `entities`         | `(organization_id, type, canonical_name)`                 | Lookup            |
| `facts`            | `(entity_id, predicate)`                                  | Fact-check query  |
| `trend_candidates` | `(organization_id, status, score DESC)`                   | Ranking           |

---

## 6. Row-Level Security (PostgreSQL)

Política aplicada a toda tabela com `organization_id`:

```sql
-- Exemplificativo — implementação na Fase 0
ALTER TABLE content_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON content_drafts
  USING (organization_id = current_setting('app.current_org_id', true)::uuid);
```

**Justificativa:** Defense in depth (ADR-007). Application set `app.current_org_id` per connection/request.

---

## 7. Retenção e archival

| Entidade                  | Retenção Fase 1 | Política                        |
| ------------------------- | --------------- | ------------------------------- |
| RawItem                   | 90 dias         | Archive to cold storage, delete |
| RunEvent                  | 180 dias        | Delete                          |
| Entity, Fact, Relation    | Indefinido      | Core asset                      |
| ContentDraft, Publication | Indefinido      | Editorial history               |
| MetricSnapshot            | Indefinido      | Learning input                  |
| VisualArtifact blob       | Indefinido      | Storage lifecycle rules         |

**Justificativa:** Retenção explícita evita crescimento descontrolado. RawItems são volume alto, valor decay rápido.

---

## 8. Migrations e seeds

| Aspecto                | Convenção                                              |
| ---------------------- | ------------------------------------------------------ |
| DDL                    | Prisma migrate only                                    |
| Seed platform data     | Agent definitions, platform prompts, default workflows |
| Seed tenant data       | `configs/tenants/box-aberto/` → import script          |
| Destructive migrations | Proibidas em prod sem ADR + backup                     |

**Justificativa:** Separar platform seed de tenant seed permite novos tenants sem duplicar agent library.
