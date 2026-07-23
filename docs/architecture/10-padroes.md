# 10 — Padrões Arquiteturais

Padrões adotados, patterns de integração e anti-patterns proibidos no BAOS Studio.

---

## 1. Padrões adotados

### 1.1 Modular Monolith

**Descrição:** Aplicação única deployável com módulos fortemente isolados por bounded context.

**Onde:** Estrutura geral do projeto.

**Justificativa:** Balanceia simplicidade operacional com boundaries claros. Permite extração futura sem premature microservices.

---

### 1.2 Clean Architecture (por context)

**Descrição:** Camadas concêntricas — domain no centro, infra na periferia. Dependências apontam para dentro.

```
Infrastructure → Application → Domain
```

**Onde:** Cada módulo NestJS de bounded context.

**Justificativa:** Domain logic testável sem infra. Swap de Prisma/HTTP/LLM sem alterar regras de negócio.

---

### 1.3 Domain-Driven Design (tactical)

**Patterns utilizados:**

| Pattern                   | Onde                              | Justificativa                    |
| ------------------------- | --------------------------------- | -------------------------------- |
| **Bounded Context**       | Módulos NestJS                    | Isolamento de linguagem e modelo |
| **Entity**                | ContentDraft, Publication, Entity | Identidade, lifecycle            |
| **Value Object**          | TrendScore, SourceAttribution     | Imutabilidade, equality by value |
| **Aggregate Root**        | ContentDraft, Run, Organization   | Consistency boundary             |
| **Domain Event**          | RawItemIngested, DraftApproved    | Decoupling temporal              |
| **Repository**            | DraftRepository, EntityRepository | Persistence abstraction          |
| **Anti-Corruption Layer** | Channel Adapters, Source Adapters | Isolamento de APIs externas      |

**Patterns NÃO utilizados (YAGNI):**

| Pattern               | Motivo da exclusão                                                     |
| --------------------- | ---------------------------------------------------------------------- |
| Event Sourcing (full) | Complexidade desproporcional; RunEvents são audit, não source of truth |
| CQRS (full)           | CQRS light (commands/queries separados) suficiente                     |
| Saga (distributed)    | Monolith in-process; workflow engine gerencia transações               |
| Specification         | Queries simples suficientes com Prisma                                 |

---

### 1.4 CQRS Light

**Descrição:** Commands (mutations) e Queries (reads) separados em handlers distintos, sem read models separados.

**Onde:** Application layer de cada módulo.

```
commands/create-draft.handler.ts
queries/list-drafts.handler.ts
```

**Justificativa:** Separação de concerns de read/write sem overhead de CQRS full (dual database, event projections).

---

### 1.5 Repository Pattern

**Descrição:** Interface de persistência no domain; implementação Prisma na infrastructure.

```typescript
// Domain
interface DraftRepository {
  save(draft: ContentDraft): Promise<void>;
  findById(id: DraftId, orgId: OrganizationId): Promise<ContentDraft | null>;
}

// Infrastructure
class PrismaDraftRepository implements DraftRepository { ... }
```

**Justificativa:** Domain não conhece Prisma. Testes usam in-memory repository. Swap de ORM possível (improvável, mas princípio mantido).

---

### 1.6 Strategy Pattern

**Descrição:** Família de algoritmos intercambiáveis via interface comum.

**Onde:**

| Strategy           | Implementações                        |
| ------------------ | ------------------------------------- |
| StorageProvider    | LocalStorage, S3Storage               |
| LLMProviderAdapter | OpenAI, Anthropic, Google             |
| SourceAdapter      | RssAdapter, ApiAdapter, ManualAdapter |
| ChannelAdapter     | InstagramAdapter, WebsiteAdapter      |

**Justificativa:** Extensibilidade sem modificar consumer. Novo canal = novo adapter.

---

### 1.7 State Machine

**Descrição:** Entidades com lifecycle gerenciado por transições explícitas.

**Onde:**

| Entidade     | Estados                                              |
| ------------ | ---------------------------------------------------- |
| ContentDraft | suggested → in_review → approved/rejected            |
| Publication  | scheduled → publishing → published/failed            |
| Run          | pending → running → waiting_human → completed/failed |
| RunStep      | pending → executing → completed/failed/skipped       |

**Justificativa:** State machines previnem transições inválidas (ex.: publicar draft não aprovado). Implementação via enum + transition map, não library externa.

---

### 1.8 Event-Driven (light)

**Descrição:** Domain events para comunicação async entre contextos.

**Onde:** Ingestion → Knowledge, Publishing → Analytics, Analytics → Intelligence.

**Justificativa:** Desacoplamento temporal. Ingestion não espera enrichment completar.

---

### 1.9 Gateway Pattern

**Descrição:** Ponto único de acesso a subsistema externo complexo.

**Onde:** LLM Gateway (providers), Storage Provider (drivers).

**Justificativa:** Encapsula complexity de retry, routing, budget. Consumers veem interface simples.

---

### 1.10 Registry Pattern

**Descrição:** Repositório central de definições lookup by ID.

**Onde:** Agent Registry, Prompt Registry, Workflow Definition Registry.

**Justificativa:** Descoberta e composição dinâmica. Workflows referenciam agents/prompts por ID.

---

### 1.11 Template Method (workflows)

**Descrição:** WorkflowDefinition define esqueleto; steps concretos executam.

**Onde:** Workflow Engine interpreta definition e delega execução.

**Justificativa:** Pipelines configuráveis sem código. Template Method via data (YAML), não inheritance.

---

### 1.12 Anti-Corruption Layer (ACL)

**Descrição:** Camada de tradução entre modelos internos e externos.

**Onde:** Channel Adapters, Source Adapters, n8n webhook handler.

**Justificativa:** APIs externas têm modelos alienígenas. ACL traduz para domain model, protegendo bounded contexts.

---

## 2. Padrões de resiliência

| Pattern                  | Onde                  | Implementação                          |
| ------------------------ | --------------------- | -------------------------------------- |
| **Retry**                | Queue jobs, LLM calls | BullMQ retry + backoff                 |
| **Circuit Breaker**      | LLM Gateway           | Open after N failures, half-open retry |
| **Idempotency**          | Publish, Collect      | Idempotency key + dedup                |
| **Timeout**              | All external calls    | Configurable per adapter               |
| **Bulkhead**             | Queue separation      | Filas independentes por capability     |
| **Dead Letter Queue**    | All queues            | Failed jobs isolados para inspeção     |
| **Graceful Degradation** | Trend scoring         | Heuristic fallback se LLM unavailable  |

**Justificativa:** Resiliência não é optional em plataforma que depende de APIs externas (LLM, social media). Patterns aplicados pragmaticamente — não full resilience4j equivalent.

---

## 3. Padrões de observabilidade

| Pattern                 | Onde                                  |
| ----------------------- | ------------------------------------- |
| **Structured Logging**  | Todo o codebase (pino)                |
| **Distributed Tracing** | OpenTelemetry, traceId propagation    |
| **Correlation ID**      | runId + traceId em logs, events, jobs |
| **Audit Trail**         | RunEvents (append-only)               |
| **Health Checks**       | `/health` (DB, Redis, storage)        |

**Justificativa:** Observabilidade como first-class concern. Debug de pipeline multi-step impossível sem correlation.

---

## 4. Padrões de segurança

| Pattern                          | Onde                                            |
| -------------------------------- | ----------------------------------------------- |
| **RBAC**                         | IAM module, guards                              |
| **Tenant Context Injection**     | Middleware → AsyncLocalStorage → all queries    |
| **Defense in Depth (RLS)**       | PostgreSQL row-level security                   |
| **Secrets Externalization**      | Env vars, never in code/config files            |
| **Input Validation**             | DTOs at API boundary, schemas at agent boundary |
| **Output Sanitization**          | Response DTOs, never expose internals           |
| **Webhook Signature Validation** | HMAC on all inbound webhooks                    |

**Justificativa:** Multi-tenant SaaS exige isolation em múltiplas camadas. Single layer (app-only) é insuficiente.

---

## 5. Anti-patterns proibidos

### 5.1 Architectural anti-patterns

| Anti-pattern                     | Problema                               | Alternativa                           |
| -------------------------------- | -------------------------------------- | ------------------------------------- |
| **Smart UI**                     | Lógica de negócio no controller        | Application handlers                  |
| **Anemic Domain Model**          | Entities sem behavior, tudo em service | Rich entities com transitions         |
| **God Service**                  | Service com 20+ methods cross-domain   | Bounded context services              |
| **Shared Database anti-pattern** | Queries cross-context via JOIN         | Query via service interface ou events |
| **Distributed Monolith**         | Microservices acoplados sync           | Modular monolith ou true isolation    |
| **Resume Driven Development**    | Tech hype sem necessidade              | YAGNI, ADR para toda tech nova        |

### 5.2 BAOS-specific anti-patterns

| Anti-pattern             | Problema                                             | Alternativa                         |
| ------------------------ | ---------------------------------------------------- | ----------------------------------- |
| **F1 no código**         | `if (sport === 'f1')` em domain                      | DomainProfile config                |
| **LLM direto**           | `openai.chat()` no handler                           | LLM Gateway                         |
| **Prompt inline**        | String template no código                            | Prompt Registry                     |
| **n8n como brain**       | Workflow core no n8n                                 | Workflow Engine em código           |
| **Agent autônomo**       | Agent decide e publica                               | Workflow orquestra, gate humano     |
| **Blob no Postgres**     | Imagem em bytea                                      | Storage Provider                    |
| **Sync pipeline**        | collect→enrich→score→draft em 1 request              | Queue + workflow steps              |
| **Catch-all agent**      | Um agent faz tudo                                    | Agents especializados com contratos |
| **Skip audit**           | Step executa sem RunEvent                            | RunEvent obrigatório por step       |
| **Cross-context import** | Editorial importa PrismaDraftRepository de Knowledge | Service interface ou event          |

**Justificativa:** Anti-patterns documentados explicitamente previnem erosão arquitetural sob pressão de delivery.

---

## 6. Decision framework

Quando surgir decisão arquitetural não coberta:

```
1. Resolve o problema mais simples possível?
2. Respeita bounded context boundaries?
3. É tenant-safe (organizationId propagated)?
4. É testável sem infra externa?
5. Tem audit trail se mutação?
6. Precisa de ADR? (sim se: nova tech, new pattern, breaking change)
```

**Justificativa:** Framework evita over-engineering e under-engineering. ADR gate previne decisões implícitas.

---

## 7. Pattern selection guide

| Necessidade                       | Pattern recomendado                  |
| --------------------------------- | ------------------------------------ |
| Nova fonte de dados               | Strategy (SourceAdapter)             |
| Novo canal de publicação          | ACL (ChannelAdapter)                 |
| Nova capability de IA             | Registry (Agent) + Gateway (LLM)     |
| Novo pipeline                     | Template Method (WorkflowDefinition) |
| Comunicação cross-context (write) | Domain Event                         |
| Comunicação cross-context (read)  | Application Service Interface        |
| Estado complexo de entidade       | State Machine                        |
| Persistência                      | Repository                           |
| Integração externa                | ACL + Retry + Circuit Breaker        |
| Configuração por tenant           | DomainProfile (data-driven)          |

---

## 8. Relação entre patterns

```mermaid
flowchart TB
    MM[Modular Monolith]
    DDD[DDD Bounded Contexts]
    CA[Clean Architecture]
    CQRS[CQRS Light]
    ED[Event-Driven]
    SM[State Machine]
    GW[Gateway]
    REG[Registry]
    ST[Strategy/ACL]

    MM --> DDD
    DDD --> CA
    CA --> CQRS
    DDD --> ED
    DDD --> SM
    GW --> ST
    REG --> ST
    ED --> SM
```

**Justificativa:** Patterns se reforçam mutuamente dentro do modular monolith. Não são escolhas independentes — formam sistema coerente.
