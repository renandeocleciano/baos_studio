# 08 — Comunicação entre Serviços

Padrões de comunicação síncrona, assíncrona, contratos e integrações externas.

---

## 1. Princípios de comunicação

| Princípio                         | Descrição                                 |
| --------------------------------- | ----------------------------------------- |
| **Prefer async for side effects** | Efeitos colaterais via eventos/filas      |
| **Sync for queries**              | Consultas que precisam resposta imediata  |
| **Contracts versionados**         | Schemas explícitos em toda interface      |
| **Idempotency everywhere**        | Retries seguros em toda operação mutável  |
| **Fail independently**            | Falha em downstream não corrompe upstream |

**Justificativa:** Plataforma com pipelines longos e integrações externas flaky exige async-first. Sync reservado para reads e commands que precisam confirmação imediata.

---

## 2. Comunicação interna (in-process)

Dentro do modular monolith, contextos comunicam via:

### 2.1 Application Service Interface (sync)

```typescript
// Conceitual
interface KnowledgeQueryService {
  findEntities(query: EntityQuery): Promise<Entity[]>;
  getFactsByEntity(entityId: EntityId): Promise<Fact[]>;
  searchSimilar(embedding: vector, limit: number): Promise<Entity[]>;
}
```

**Quando usar:** Editorial precisa de facts para gerar draft — resposta imediata necessária.

**Regras:**

- Interface exportada pelo NestJS module (public API do context)
- Input/output são DTOs tipados — nunca entities Prisma
- Consumer depende de interface, não de implementação

**Justificativa:** Sync in-process é simples e performático dentro de monolith. Interface tipada mantém boundary mesmo sem network.

### 2.2 Domain Events (async, in-process)

```typescript
// Conceitual
interface DomainEvent {
  eventId: string;
  eventType: string;
  organizationId: OrganizationId;
  occurredAt: Date;
  payload: unknown;
  metadata: EventMetadata;
}

// Exemplos
RawItemIngested { rawItemId, sourceId, organizationId }
DraftApproved { draftId, approvedBy, organizationId }
PublicationCompleted { publicationId, channelId, externalId }
LearningSignalReceived { signalId, topicId, performanceScore }
```

**Transporte (Fase 0–2):** NestJS EventEmitter (in-process).

**Transporte (Fase 3+, se extraído):** Redis Streams ou message broker.

**Justificativa:** In-process events suficientes para monolith. Interface de evento abstrata permite swap de transport sem alterar publishers/consumers.

### 2.3 Event dispatch flow

```
Publisher (Ingestion Module)
      │
      ▼
EventBus.emit(RawItemIngested)
      │
      ├──▶ Knowledge Module (listener: enrich)
      └──▶ (future) Analytics Module (listener: count)
```

**Garantias:** at-least-once delivery (in-process: exactly-once). Listeners idempotentes.

---

## 3. Comunicação via Job Queue (async)

Para operações longas, resilientes e escaláveis.

### 3.1 Filas

| Fila        | Consumer        | Payload                                            |
| ----------- | --------------- | -------------------------------------------------- |
| `workflow`  | WorkflowWorker  | `{ runId, stepId, action }`                        |
| `collect`   | CollectWorker   | `{ collectJobId, sourceId, organizationId }`       |
| `llm`       | LLMWorker       | `{ agentExecutionId, agentId, input, runContext }` |
| `art`       | ArtWorker       | `{ renderJobId, templateId, draftId }`             |
| `publish`   | PublishWorker   | `{ publicationId, channelId }`                     |
| `analytics` | AnalyticsWorker | `{ publicationId, collectAfter }`                  |

**Justificativa:** Filas separadas por capability permitem scaling independente e isolation de failure (publish failure não bloqueia collect).

### 3.2 Job payload contract

```typescript
interface JobPayload {
  jobId: string; // UUID, idempotency key
  organizationId: OrganizationId;
  runId?: RunId; // se parte de workflow
  traceId: string; // OpenTelemetry
  enqueuedAt: Date;
  attempt: number;
  maxAttempts: number;
  payload: Record<string, unknown>;
}
```

### 3.3 Retry policy

| Fila      | Max attempts | Backoff                        | DLQ |
| --------- | ------------ | ------------------------------ | --- |
| workflow  | 3            | exponential (1s, 4s, 16s)      | sim |
| collect   | 5            | exponential                    | sim |
| llm       | 2            | fixed 5s                       | sim |
| art       | 3            | exponential                    | sim |
| publish   | 5            | exponential (rate limit aware) | sim |
| analytics | 3            | exponential                    | sim |

**Justificativa:** Publish e collect lidam com APIs externas — mais retries. LLM caro — menos retries, fallback model instead.

---

## 4. Comunicação API (externa)

### 4.1 REST API v1

Base URL: `/api/v1`

| Grupo      | Prefix        | Auth                             |
| ---------- | ------------- | -------------------------------- |
| Auth       | `/auth`       | Public (login), Bearer (refresh) |
| Config     | `/config`     | Bearer + role:admin              |
| Editorial  | `/editorial`  | Bearer + role:editor             |
| Workflows  | `/workflows`  | Bearer + role:admin              |
| Runs       | `/runs`       | Bearer + role:editor             |
| Knowledge  | `/knowledge`  | Bearer + role:editor             |
| Publishing | `/publishing` | Bearer + role:editor             |
| Analytics  | `/analytics`  | Bearer + role:viewer             |
| Webhooks   | `/webhooks`   | Signature validation             |

**Justificativa:** REST para Fase 0–2 — simples, debugável, universal. GraphQL considerado para Fase 3 admin UI se necessário.

### 4.2 Versionamento

- URL path versioning: `/api/v1/...`
- Breaking changes → `/api/v2/...` com deprecation period
- Response header: `X-API-Version: 1`

**Justificativa:** Path versioning é explícito e fácil de rotear. Header complementar para clients.

### 4.3 Response envelope

```json
{
  "data": {},
  "meta": {
    "requestId": "uuid",
    "timestamp": "ISO8601"
  },
  "error": null
}
```

Error:

```json
{
  "data": null,
  "meta": { "requestId": "uuid" },
  "error": {
    "code": "DRAFT_NOT_FOUND",
    "message": "Content draft not found",
    "details": { "draftId": "uuid" }
  }
}
```

**Justificativa:** Envelope consistente simplifica client SDK e error handling.

---

## 5. Webhooks (entrada)

### 5.1 n8n → BAOS

```
POST /webhooks/n8n/{organizationId}/{flowId}
Headers:
  X-BAOS-Signature: HMAC-SHA256(body, webhookSecret)
Body:
  { "event": "...", "data": { ... } }
```

**Justificativa:** HMAC previne webhook spoofing. organizationId no path scopa o webhook.

### 5.2 Channel callbacks

```
POST /webhooks/channels/{channelType}/{organizationId}
```

Para callbacks de publicação (confirmação, erro) de redes sociais.

---

## 6. Integrações externas (saída)

### 6.1 LLM Providers

```
BAOS ──HTTPS──▶ OpenAI API
BAOS ──HTTPS──▶ Anthropic API
BAOS ──HTTPS──▶ Google AI API
```

| Aspecto         | Abordagem                               |
| --------------- | --------------------------------------- |
| Auth            | API keys em env vars (server-side only) |
| Retry           | 2 retries, exponential backoff          |
| Circuit breaker | Open after 5 failures in 60s            |
| Timeout         | 30s (text), 120s (image)                |
| Rate limit      | Per provider, configurable              |

**Justificativa:** LLM providers são serviço externo mais crítico e instável. Circuit breaker previne cascade failure.

### 6.2 Channel APIs (Publishing)

```
BAOS ──HTTPS──▶ Instagram Graph API
BAOS ──HTTPS──▶ Website CMS webhook
BAOS ──n8n──▶ Canais sem adapter nativo
```

| Aspecto     | Abordagem                                 |
| ----------- | ----------------------------------------- |
| Auth        | OAuth tokens per tenant (encrypted in DB) |
| Idempotency | Client-generated key per publication      |
| Rate limit  | Respect channel limits, queue throttling  |
| Retry       | 5 attempts, respect Retry-After header    |

**Justificativa:** Canais têm rate limits agressivos. Throttling na fila `publish` previne ban.

### 6.3 Source fetching (Ingestion)

```
BAOS ──HTTPS──▶ RSS feeds
BAOS ──HTTPS──▶ External APIs
BAOS ──n8n──▶ Sources requiring complex auth/scraping
```

**Justificativa:** n8n para sources complexas evita implementar scrapers frágeis no core.

---

## 7. Contratos entre contextos

### 7.1 Command contracts

| Command             | Publisher            | Consumer     | Transport       |
| ------------------- | -------------------- | ------------ | --------------- |
| `TriggerCollection` | Workflow / Scheduler | Ingestion    | Queue           |
| `EnrichRawItem`     | Ingestion (event)    | Knowledge    | Event           |
| `ScoreTrend`        | Workflow             | Intelligence | Queue           |
| `GenerateDraft`     | Workflow             | Editorial    | Queue           |
| `RenderArtifact`    | Workflow             | Art          | Queue           |
| `PublishContent`    | Workflow             | Publishing   | Queue           |
| `CollectMetrics`    | Workflow / Event     | Analytics    | Queue (delayed) |

### 7.2 Query contracts

| Query                   | Consumer                | Provider      | Transport     |
| ----------------------- | ----------------------- | ------------- | ------------- |
| `FindEntities`          | Editorial, Intelligence | Knowledge     | Sync          |
| `GetDomainProfile`      | All pipeline            | Domain Config | Sync (cached) |
| `GetTrendCandidates`    | Editorial               | Intelligence  | Sync          |
| `GetDraft`              | Art, Publishing         | Editorial     | Sync          |
| `GetArtifact`           | Publishing              | Art           | Sync          |
| `GetPublicationMetrics` | Intelligence            | Analytics     | Sync          |

---

## 8. Diagrama de comunicação completo

```mermaid
flowchart TB
    subgraph Sync["Synchronous (in-process)"]
        Q1[Query: Knowledge → Editorial]
        Q2[Query: Config → All]
        Q3[Query: Draft → Art]
    end

    subgraph AsyncEvents["Async Events (in-process)"]
        E1[RawItemIngested]
        E2[DraftApproved]
        E3[PublicationCompleted]
        E4[LearningSignalReceived]
    end

    subgraph AsyncQueue["Async Queue (BullMQ)"]
        J1[workflow queue]
        J2[collect queue]
        J3[llm queue]
        J4[art queue]
        J5[publish queue]
        J6[analytics queue]
    end

    subgraph External["External HTTP"]
        X1[LLM Providers]
        X2[Channel APIs]
        X3[RSS/APIs Sources]
        X4[n8n Webhooks]
    end

    subgraph Clients["Clients"]
        C1[REST API]
        C2[Webhooks In]
    end

    C1 --> Sync
    C1 --> AsyncQueue
    C2 --> AsyncEvents
    AsyncQueue --> External
    AsyncEvents --> AsyncQueue
    Sync --> AsyncEvents
```

---

## 9. Service level expectations (interno)

| Comunicação                 | Latency target | Availability       |
| --------------------------- | -------------- | ------------------ |
| Sync query (in-process)     | < 100ms p95    | 99.9%              |
| Event dispatch              | < 50ms         | best-effort        |
| Queue enqueue               | < 10ms         | 99.9%              |
| Queue processing (LLM step) | < 60s p95      | 99%                |
| Queue processing (publish)  | < 30s p95      | 99%                |
| External LLM call           | < 30s p95      | provider-dependent |

**Justificativa:** SLOs internos guiam timeout configuration e alertas. LLM e external APIs têm SLOs separados.

---

## 10. Segurança na comunicação

| Aspecto                | Medida                                                |
| ---------------------- | ----------------------------------------------------- |
| API → Backend          | JWT Bearer, HTTPS only                                |
| Tenant isolation       | organizationId em todo payload, validated at boundary |
| Webhook → Backend      | HMAC signature validation                             |
| Backend → LLM          | API keys server-side, never logged                    |
| Backend → Channel      | OAuth tokens encrypted at rest (AES-256)              |
| Queue payloads         | organizationId validated on dequeue                   |
| Inter-service (futuro) | mTLS if extracted to microservices                    |

**Justificativa:** Tenant isolation validada na fronteira de cada consumer — não apenas na API layer.

---

## 11. Evolução para microservices

Se extração for necessária:

| Componente atual   | Futuro               | Comunicação |
| ------------------ | -------------------- | ----------- |
| In-process events  | Redis Streams / NATS | Async       |
| Sync service calls | gRPC / HTTP          | Sync        |
| Shared PostgreSQL  | Database per service | —           |
| BullMQ             | Same (cross-service) | Async       |

**Justificativa:** Interfaces de evento e service abstratas preparam extração. Não implementar microservice infra agora, mas não impedir evolução.

---

## 12. n8n integration contract

### BAOS → n8n

```
POST {n8n_webhook_url}
Body: {
  "organizationId": "uuid",
  "action": "publish-to-x",
  "payload": { ... }
}
```

### n8n → BAOS

```
POST /webhooks/n8n/{organizationId}/{flowId}
Body: {
  "status": "success | failure",
  "externalId": "...",
  "data": { ... }
}
```

**Regras:**

- n8n flows são stateless do ponto de vista do BAOS
- BAOS mantém source of truth (Run, Publication)
- n8n failure → RunEvent + retry via workflow

**Justificativa:** n8n é adapter, não orchestrator. Contrato simples e unidirecional previne lógica de negócio no n8n.
