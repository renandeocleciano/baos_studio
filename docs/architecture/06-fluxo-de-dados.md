# 06 — Fluxo de Dados

Documentação dos fluxos de dados end-to-end, ciclo de vida de entidades, eventos e estados.

---

## 1. Fluxo principal — Pipeline editorial completo

```mermaid
sequenceDiagram
    autonumber
    participant SCH as Scheduler
    participant WFL as Workflow Engine
    participant COL as Ingestion
    participant KNO as Knowledge
    participant INT as Intelligence
    participant EDI as Editorial
    participant HUM as Operador Humano
    participant ART as Art
    participant PUB as Publishing
    participant ANA as Analytics

    SCH->>WFL: Trigger workflow (schedule/event)
    WFL->>COL: Step: collect
    COL->>COL: Fetch sources, dedup
    COL-->>KNO: Event: RawItemIngested
    WFL->>KNO: Step: enrich
    KNO->>KNO: Extract entities, facts
    WFL->>INT: Step: score
    INT->>INT: Rank trend candidates
    WFL->>EDI: Step: decide + draft
    EDI->>EDI: Generate ContentDraft
    WFL->>HUM: Gate: approval
    HUM->>EDI: Approve / Reject
    WFL->>ART: Step: render
    ART->>ART: Generate VisualArtifact
    WFL->>PUB: Step: publish
    PUB->>PUB: Deliver to channel
    PUB-->>ANA: Event: PublicationCompleted
    WFL->>ANA: Step: measure
    ANA->>ANA: Collect metrics (async, delayed)
    ANA-->>INT: Event: LearningSignal
```

**Justificativa:** Fluxo numerado serve como referência de implementação. Cada step corresponde a um node no WorkflowDefinition.

---

## 2. Fluxo de coleta (Ingestion)

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐    ┌──────────────┐
│ SourceConfig│───▶│ CollectWorker│───▶│   RawItem   │───▶│ RawItemIngested│
│ (DomainConfig)   │ (adapter)    │    │  (deduped)  │    │   (event)    │
└─────────────┘    └──────────────┘    └─────────────┘    └──────────────┘
                          │
                          ▼
                   ┌──────────────┐
                   │ SourceCursor │  (offset, lastFetched, etag)
                   └──────────────┘
```

### Dados de entrada

| Campo      | Origem            | Exemplo                             |
| ---------- | ----------------- | ----------------------------------- |
| sourceId   | DomainProfile     | `rss-motorsport-news`               |
| sourceType | SourceConfig      | `rss`                               |
| cursor     | SourceCursor (DB) | `{ lastFetched: ISO, etag: "abc" }` |

### Dados de saída (RawItem)

| Campo          | Tipo     | Descrição                      |
| -------------- | -------- | ------------------------------ |
| id             | UUID     | Identificador interno          |
| organizationId | UUID     | Tenant                         |
| sourceId       | string   | Referência à fonte             |
| externalId     | string   | Hash URL ou ID externo (dedup) |
| title          | string   | Título original                |
| content        | text     | Corpo bruto                    |
| url            | string   | URL original                   |
| publishedAt    | datetime | Data da fonte                  |
| fetchedAt      | datetime | Data de coleta                 |
| rawMetadata    | JSONB    | Headers, tags originais        |

### Dedup

Chave: `(organizationId, sourceId, externalId)`.

**Justificativa:** Coleta periódica reprocessa feeds. Dedup idempotente evita inflar knowledge graph.

---

## 3. Fluxo de enriquecimento (Knowledge)

```
RawItemIngested
      │
      ▼
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│  Normalize  │───▶│   Extract    │───▶│  Persist    │
│  (clean)    │    │ (LLM/rules)  │    │ E+F+R       │
└─────────────┘    └──────────────┘    └─────────────┘
```

### Entidades geradas

**Entity:**

| Campo        | Descrição                                          |
| ------------ | -------------------------------------------------- |
| type         | `person`, `team`, `event`, `topic`, `organization` |
| name         | Nome canônico                                      |
| aliases      | Variações (JSONB array)                            |
| taxonomyPath | Referência à taxonomia do tenant                   |

**Fact:**

| Campo               | Descrição                                  |
| ------------------- | ------------------------------------------ |
| entityId            | Entidade relacionada                       |
| predicate           | `won_race`, `signed_contract`, `announced` |
| value               | Objeto ou string                           |
| validFrom / validTo | Temporal validity                          |
| confidence          | 0.0–1.0                                    |
| sourceAttributionId | Obrigatório                                |

**Relation:**

| Campo          | Descrição                               |
| -------------- | --------------------------------------- |
| sourceEntityId | Origem                                  |
| targetEntityId | Destino                                 |
| type           | `competes_for`, `part_of`, `related_to` |
| confidence     | 0.0–1.0                                 |

**Justificativa:** Modelo E+F+R (Entity-Fact-Relation) é genérico o suficiente para qualquer nicho e queryável em SQL. Alternativa graph DB rejeitada por custo operacional (ver ADR-004).

---

## 4. Fluxo de trend scoring (Intelligence)

```
Knowledge Graph + Recent RawItems + Historical Performance
                        │
                        ▼
              ┌──────────────────┐
              │  Trend Scorer    │
              │  (heuristic+LLM) │
              └────────┬─────────┘
                       │
                       ▼
              ┌──────────────────┐
              │ TrendCandidate[] │
              │ - score          │
              │ - rationale      │
              │ - relatedEntities│
              │ - urgency        │
              └──────────────────┘
```

### TrendCandidate

| Campo            | Descrição                                 |
| ---------------- | ----------------------------------------- |
| score            | 0.0–1.0 relevância                        |
| urgency          | `breaking`, `high`, `normal`, `evergreen` |
| rationale        | Texto explicativo (audit)                 |
| relatedEntityIds | Entidades envolvidas                      |
| sourceRawItemIds | Fontes que sustentam                      |
| expiresAt        | TTL do candidato                          |

**Justificativa:** Rationale obrigatório permite operador entender "por que sugerido" — requisito para trust em co-pilot mode.

---

## 5. Fluxo editorial (Editorial)

```
TrendCandidate (score > threshold)
        │
        ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│ ContentBrief  │───▶│ ContentDraft  │───▶│   Approval    │
│ (structured)  │    │ (full text)   │    │   Gate        │
└───────────────┘    └───────────────┘    └───────┬───────┘
                                                   │
                                          approved │ rejected
                                                   ▼
                                           Handoff → Art
```

### ContentBrief

| Campo         | Descrição                         |
| ------------- | --------------------------------- |
| topic         | Assunto principal                 |
| angle         | Ângulo editorial                  |
| targetChannel | Canal destino                     |
| keyFacts      | Fatos a incluir (refs a Fact IDs) |
| tone          | Override de voice (opcional)      |
| constraints   | Max length, hashtags, etc.        |

### ContentDraft

| Campo              | Descrição                  |
| ------------------ | -------------------------- |
| briefId            | Referência ao brief        |
| title              | Título sugerido            |
| body               | Texto completo             |
| sourceAttributions | Lista de RawItem/Fact refs |
| status             | State machine (ver abaixo) |
| version            | Incrementa a cada revisão  |

### State machine — ContentDraft

```
                    ┌──────────┐
         ┌─────────│ suggested │─────────┐
         │         └─────┬─────┘         │
         │               │               │
         │               ▼               │
         │         ┌──────────┐         │
         │         │ in_review│         │
         │         └─────┬────┘         │
         │          ┌──────┼──────┐      │
         │          ▼             ▼      ▼
         │    ┌──────────┐ ┌─────────┐ ┌─────────┐
         │    │ approved │ │ rejected│ │ revision│
         │    └────┬─────┘ └─────────┘ └────┬────┘
         │         │                        │
         │         ▼                        │
         │    (handoff Art)          (back to suggested)
         └──────────────────────────────────┘
```

**Justificativa:** Approval gate é constraint non-negotiable (Fase 1). State machine explícita previne publicação acidental.

---

## 6. Fluxo de produção visual (Art)

```
ContentDraft (approved) + VisualTemplate
              │
              ▼
     ┌─────────────────┐
     │  Template Engine │
     │  (slot filling)  │
     └────────┬────────┘
              │
     ┌────────┴────────┐
     ▼                 ▼
┌─────────┐     ┌──────────────┐
│ LLM     │     │ Image Gen    │
│ (copy   │     │ (DALL-E /    │
│  adapt) │     │  template)   │
└────┬────┘     └──────┬───────┘
     │                 │
     └────────┬────────┘
              ▼
     ┌─────────────────┐
     │ VisualArtifact  │
     │ (storage ref)   │
     └─────────────────┘
```

### VisualArtifact

| Campo      | Descrição                             |
| ---------- | ------------------------------------- |
| type       | `image`, `carousel`, `video` (futuro) |
| templateId | Template utilizado                    |
| draftId    | Draft source                          |
| storageKey | Referência no Storage Provider        |
| mimeType   | `image/png`, etc.                     |
| dimensions | `{ width, height }`                   |
| slides     | JSONB array (carrossel)               |
| checksum   | SHA-256                               |

**Justificativa:** Metadados no PostgreSQL, blob no object storage. Nunca armazenar binário no banco.

---

## 7. Fluxo de publicação (Publishing)

```
VisualArtifact + ContentDraft + ChannelConfig
                    │
                    ▼
           ┌───────────────┐
           │  Publication  │
           │  (scheduled)  │
           └───────┬───────┘
                   │
                   ▼
           ┌───────────────┐
           │ ChannelAdapter│
           │ (idempotent)  │
           └───────┬───────┘
                   │
          ┌────────┼────────┐
          ▼                 ▼
   ┌────────────┐    ┌────────────┐
   │ PublishResult│   │ DeliveryAttempt│
   │ (externalId) │   │ (retry log)   │
   └────────────┘    └────────────┘
```

### State machine — Publication

```
draft → scheduled → publishing → published
                              ↘ failed → retrying → published
                                              ↘ failed (max retries) → manual
```

### Idempotency

Chave: `(organizationId, channelId, draftId, scheduledAt)`.

**Justificativa:** Retries de publish não devem criar posts duplicados. Idempotency key enviada ao Channel Adapter.

---

## 8. Fluxo de analytics e feedback loop

```
PublicationCompleted (event)
        │
        ▼ (delay: configurable, e.g. 1h, 24h, 48h)
┌───────────────────┐
│ MetricCollector   │
│ (channel API)     │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ MetricSnapshot    │
│ - impressions     │
│ - engagement      │
│ - clicks          │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ LearningSignal    │──────▶ Intelligence (Trend Scorer)
│ - topic perf      │──────▶ Editorial (prioritizer)
└───────────────────┘
```

**Justificativa:** Métricas coletadas assincronamente (delay) porque APIs de rede social não têm dados imediatos. Feedback loop fecha ciclo de aprendizado.

---

## 9. Ciclo de vida de um Run (Workflow)

```
Trigger (schedule | manual | event)
        │
        ▼
┌───────────────┐
│ Run: pending  │
└───────┬───────┘
        │
        ▼
┌───────────────┐     ┌───────────────┐
│ Run: running  │────▶│ RunStep: step_N│
└───────┬───────┘     │  (executing)  │
        │             └───────┬───────┘
        │                     │
        │              success │ failure (retryable)
        │                     │
        │             ┌───────▼───────┐
        │             │ RunEvent      │ (immutable log)
        │             └───────────────┘
        │
        ├──── waiting_human (approval gate)
        │           │
        │     resume after approval
        │
        ├──── completed
        │
        └──── failed (non-recoverable)
```

### RunEvent (audit trail)

| Campo       | Descrição                                                                       |
| ----------- | ------------------------------------------------------------------------------- |
| runId       | Run parent                                                                      |
| stepId      | Step que gerou evento                                                           |
| type        | `step_started`, `step_completed`, `step_failed`, `gate_waiting`, `gate_resumed` |
| payload     | JSONB (input/output resumido)                                                   |
| timestamp   | ISO 8601                                                                        |
| agentId     | Se step usou agent                                                              |
| llmMetadata | tokens, model, cost (se aplicável)                                              |

**Justificativa:** Event sourcing light — RunEvents imutáveis permitem replay, debug e compliance sem full event sourcing complexity.

---

## 10. Fluxo de dados de configuração

```
configs/tenants/box-aberto/*.yaml
        │
        ▼ (seed / import)
┌───────────────────┐
│ DomainProfile (DB) │ ◀──── Admin API (updates)
└─────────┬─────────┘
          │ (read, cached)
          ▼
   All pipeline modules
```

**Cache:** DomainProfile cacheado em Redis (TTL 5min, invalidação on update).

**Justificativa:** DB é source of truth em runtime; filesystem é versionamento e bootstrap.

---

## 11. Fluxo de dados LLM

```
Agent Runtime
      │
      ▼
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│PromptRegistry│──▶│ ModelRouter  │──▶│TokenBudget  │
│ (resolve)   │    │ (select)     │    │ (check)     │
└─────────────┘    └──────┬───────┘    └──────┬──────┘
                          │                    │
                          ▼                    ▼
                   ┌──────────────┐     (reject if over quota)
                   │ProviderAdapter│
                   └──────┬───────┘
                          │
                          ▼
                   ┌──────────────┐
                   │ Raw Response │
                   └──────┬───────┘
                          │
                          ▼
                   ┌──────────────┐
                   │OutputValidator│ (Zod schema)
                   └──────┬───────┘
                          │
                          ▼
                   Structured Output → Agent Runtime → RunEvent
```

**Justificativa:** Todo dado LLM passa por validação estruturada. Resposta inválida = retry com fallback model (policy configurável).

---

## 12. Volume e retenção estimados (Box Aberto, Fase 1)

| Entidade       | Volume/mês        | Retenção                 |
| -------------- | ----------------- | ------------------------ |
| RawItem        | ~3.000            | 90 dias (archive depois) |
| Entity         | ~500 (cumulativo) | Indefinido               |
| Fact           | ~2.000            | Indefinido               |
| ContentDraft   | ~200              | Indefinido               |
| VisualArtifact | ~150              | Indefinido (storage)     |
| Publication    | ~100              | Indefinido               |
| RunEvent       | ~5.000            | 180 dias                 |
| MetricSnapshot | ~500              | Indefinido               |

**Justificativa:** Estimativas guiam sizing de PostgreSQL e storage. Política de retenção/archival definida cedo evita crescimento descontrolado.

---

## 13. Fluxos auxiliares

### 13.1 Manual content creation

Operador cria brief via API → workflow `manual-editorial` → pula collect/trend → draft → approval → art → publish.

**Justificativa:** Nem todo conteúdo vem de trend. Fluxo manual deve existir desde Fase 1.

### 13.2 Re-publish / update

Publication com status `published` → novo workflow `republish` → gera nova Publication linked à original.

**Justificativa:** Update ≠ create. Link entre publications preserva histórico.

### 13.3 Error recovery

Run failed → operador inspects RunEvents → resume from failed step (se retryable) ou restart from step N.

**Justificativa:** Pipelines longos com LLM falham frequentemente. Resume evita reprocessar steps caros.
