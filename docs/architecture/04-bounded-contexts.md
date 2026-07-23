# 04 — Bounded Contexts

Mapa de contextos delimitados (DDD) da plataforma BAOS Studio.

---

## 1. O que é um Bounded Context aqui

Cada bounded context possui:

- **Linguagem ubíqua** própria
- **Modelo de dados** owned (sem FK cross-context)
- **API pública** (interface TypeScript + eventos)
- **Persistência** isolada por schema lógico (mesmo PostgreSQL, tabelas owned)

**Justificativa:** Contextos delimitados previnem "big ball of mud" mesmo em monolith. Comunicação apenas via interfaces públicas ou eventos — nunca import direto de internals.

---

## 2. Mapa de contextos

```mermaid
flowchart LR
    subgraph PlatformCore["Platform Core"]
        IAM[IAM Context]
        TEN[Tenant Context]
    end

    subgraph Configuration["Configuration"]
        DOM[Domain Config Context]
    end

    subgraph ContentPipeline["Content Pipeline"]
        COL[Ingestion Context]
        KNO[Knowledge Context]
        INT[Intelligence Context]
        EDI[Editorial Context]
        ART[Art Context]
        PUB[Publishing Context]
    end

    subgraph Operations["Operations"]
        WFL[Workflow Context]
        AGT[Agent Context]
    end

    subgraph Feedback["Feedback"]
        ANA[Analytics Context]
    end

    subgraph SharedKernel["Shared Kernel"]
        LLM[LLM Gateway]
        STO[Storage]
        OBS[Observability]
    end

    TEN --> DOM
    DOM --> COL & EDI & ART & PUB
    COL --> KNO
    KNO --> INT
    INT --> EDI
    EDI --> ART
    ART --> PUB
    PUB --> ANA
    ANA --> INT & EDI
    WFL --> COL & KNO & INT & EDI & ART & PUB & ANA
    AGT --> LLM
    WFL --> AGT
```

---

## 3. Contextos detalhados

### 3.1 IAM Context (Identity & Access Management)

| Aspecto              | Detalhe                                  |
| -------------------- | ---------------------------------------- |
| **Responsabilidade** | Autenticação, autorização, sessões, RBAC |
| **Entidades**        | User, Session, Role, Permission          |
| **Linguagem**        | login, role, permission, token           |
| **Owner**            | Platform team                            |

**Fronteiras:** não conhece editorial, knowledge ou workflows. Fornece `AuthContext { userId, organizationId, roles }` para todos os contextos.

**Justificativa:** Segurança isolada. Mudanças em RBAC não propagam para domínio editorial.

---

### 3.2 Tenant Context

| Aspecto              | Detalhe                                           |
| -------------------- | ------------------------------------------------- |
| **Responsabilidade** | Organizações, quotas, planos, lifecycle de tenant |
| **Entidades**        | Organization, Quota, Plan, TenantSettings         |
| **Linguagem**        | tenant, organization, quota, plan                 |

**Relações:**

- **Upstream:** IAM (users belong to org)
- **Downstream:** todos os contextos (via `organizationId`)

**Justificativa:** Tenant é aggregate root organizacional. Centralizar evita `organizationId` sem governance.

---

### 3.3 Domain Config Context

| Aspecto              | Detalhe                                                                   |
| -------------------- | ------------------------------------------------------------------------- |
| **Responsabilidade** | Configuração de nicho: taxonomia, fontes, tom, políticas, canais          |
| **Entidades**        | DomainProfile, TaxonomyNode, SourceConfig, ChannelConfig, EditorialPolicy |
| **Linguagem**        | profile, taxonomy, source, channel, policy, voice                         |

**Relações:**

- **Upstream:** Tenant Context
- **Downstream:** Ingestion, Editorial, Art, Publishing (read-only config)

**Anti-pattern proibido:** Domain Config não executa workflows nem chama LLM.

**Justificativa:** Configuração muda frequentemente e é operada por admin do tenant — isolamento permite UI/admin dedicado futuro.

**Exemplo Box Aberto (dados, não código):**

```yaml
# configs/tenants/box-aberto/domain-profile.yaml
taxonomy:
  - id: formula-1
    label: Formula 1
    children: [teams, drivers, circuits]
  - id: motogp
    label: MotoGP
sources:
  - type: rss
    url: https://example.com/f1-feed
voice:
  tone: informal-technical
  language: pt-BR
policies:
  require_source_attribution: true
  auto_publish: false
  approval_required: true
```

---

### 3.4 Ingestion Context (Collector)

| Aspecto              | Detalhe                                  |
| -------------------- | ---------------------------------------- |
| **Responsabilidade** | Coletar dados brutos de fontes externas  |
| **Entidades**        | CollectJob, RawItem, SourceCursor        |
| **Linguagem**        | collect, ingest, raw item, cursor, dedup |

**Relações:**

- **Upstream:** Domain Config (source list), Workflow Context (trigger)
- **Downstream:** Knowledge Context (via evento `RawItemIngested`)

**Justificativa:** Coleta é I/O bound e schedule-driven — separar permite worker pool e adapters dedicados.

---

### 3.5 Knowledge Context

| Aspecto              | Detalhe                                                  |
| -------------------- | -------------------------------------------------------- |
| **Responsabilidade** | Normalizar, extrair entidades, fatos e relações          |
| **Entidades**        | Entity, Fact, Relation, EntityMention, SourceAttribution |
| **Linguagem**        | entity, fact, relation, knowledge graph, attribution     |

**Modelo conceitual:**

```
Entity (Person, Team, Event, Topic)
  ├── Fact (predicate, value, validFrom, validTo, confidence)
  └── Relation (sourceEntity, targetEntity, type, confidence)
```

**Relações:**

- **Upstream:** Ingestion Context
- **Downstream:** Intelligence, Editorial (queries)

**Justificativa:** Knowledge graph é asset de longo prazo do tenant. Contexto dedicado permite evoluir schema sem afetar coleta ou editorial.

---

### 3.6 Intelligence Context (Trend + Learning)

| Aspecto              | Detalhe                                                           |
| -------------------- | ----------------------------------------------------------------- |
| **Responsabilidade** | Scoring de tendências, detecção de padrões, sinais de aprendizado |
| **Entidades**        | TrendCandidate, TrendScore, Signal, LearningInsight               |
| **Linguagem**        | trend, score, signal, relevance, opportunity                      |

**Nota de consolidação:** Trend Department e Analytics Department compartilham preocupação com "o que performa" — consolidados em Intelligence para evitar overlap prematuro. Analytics Context foca em coleta de métricas; Intelligence foca em interpretação e scoring.

**Relações:**

- **Upstream:** Knowledge, Analytics (feedback)
- **Downstream:** Editorial (ranked candidates)

**Justificativa:** Scoring e learning compartilham dependência de histórico — contexto unificado reduz duplicação de queries e modelos.

---

### 3.7 Editorial Context

| Aspecto              | Detalhe                                                 |
| -------------------- | ------------------------------------------------------- |
| **Responsabilidade** | Decisão de pauta, briefs, drafts, approvals             |
| **Entidades**        | ContentBrief, ContentDraft, EditorialDecision, Approval |
| **Linguagem**        | brief, draft, pauta, approval, editorial decision       |

**Estados de ContentDraft:**

```
suggested → in_review → approved | rejected → (handoff to Art)
```

**Relações:**

- **Upstream:** Intelligence (candidates), Domain Config (voice, policies)
- **Downstream:** Art Context (approved draft), Workflow (gates)

**Justificativa:** Editorial é onde human-in-the-loop vive. Contexto dedicado garante approval workflow first-class.

---

### 3.8 Art Context

| Aspecto              | Detalhe                                                 |
| -------------------- | ------------------------------------------------------- |
| **Responsabilidade** | Templates visuais, render de imagens e carrosséis       |
| **Entidades**        | VisualTemplate, TemplateSlot, RenderJob, VisualArtifact |
| **Linguagem**        | template, render, carousel, slide, asset                |

**Relações:**

- **Upstream:** Editorial (approved content), Domain Config (brand templates)
- **Downstream:** Publishing (visual artifacts)

**Justificativa:** Render é CPU/storage intensive — boundary claro para worker pool especializado.

---

### 3.9 Publishing Context

| Aspecto              | Detalhe                                               |
| -------------------- | ----------------------------------------------------- |
| **Responsabilidade** | Agendamento, entrega, tracking de publicações         |
| **Entidades**        | Publication, Schedule, DeliveryAttempt, PublishResult |
| **Linguagem**        | publish, schedule, channel, delivery, post            |

**Estados de Publication:**

```
scheduled → publishing → published | failed → (retry | manual)
```

**Relações:**

- **Upstream:** Art, Editorial (content + visuals)
- **Downstream:** Analytics (via evento `PublicationCompleted`)

**Justificativa:** Publicação tem idempotency, rate limits e SLAs de canal — isolamento protege pipeline upstream de falhas externas.

---

### 3.10 Analytics Context

| Aspecto              | Detalhe                                           |
| -------------------- | ------------------------------------------------- |
| **Responsabilidade** | Coleta e armazenamento de métricas pós-publicação |
| **Entidades**        | MetricSnapshot, ChannelMetric, PerformanceReport  |
| **Linguagem**        | metric, engagement, reach, performance            |

**Relações:**

- **Upstream:** Publishing (publication IDs)
- **Downstream:** Intelligence (learning signals)

**Justificativa:** Métricas raw ≠ insights. Separar coleta (Analytics) de interpretação (Intelligence) permite evoluir algoritmos sem reprocessar dados.

---

### 3.11 Workflow Context

| Aspecto              | Detalhe                                                |
| -------------------- | ------------------------------------------------------ |
| **Responsabilidade** | Definições de workflow, Runs, state machine, RunEvents |
| **Entidades**        | WorkflowDefinition, Run, RunStep, RunEvent             |
| **Linguagem**        | workflow, run, step, trigger, gate, checkpoint         |

**Relações:**

- **Upstream:** Domain Config (workflow assignments)
- **Downstream:** todos os contextos de pipeline (orquestra)

**Justificativa:** Orquestração é infraestrutura de aplicação, não domínio editorial. Contexto dedicado evita workflow logic espalhada.

---

### 3.12 Agent Context

| Aspecto              | Detalhe                                              |
| -------------------- | ---------------------------------------------------- |
| **Responsabilidade** | Registry de agentes, schemas, capabilities, metadata |
| **Entidades**        | AgentDefinition, AgentCapability, AgentSchema        |
| **Linguagem**        | agent, capability, input schema, output schema       |

**Relações:**

- **Upstream:** Platform (agent library)
- **Downstream:** Workflow Context (via Agent Runtime)

**Justificativa:** Agentes são recursos registrados, não classes soltas. Registry permite descoberta, versionamento e composição em workflows.

---

## 4. Shared Kernel

Componentes compartilhados com estabilidade alta e coupling aceito:

| Componente       | Justificativa do shared                              |
| ---------------- | ---------------------------------------------------- |
| LLM Gateway      | Todos os contextos de IA dependem; interface estável |
| Storage Provider | Art, Publishing compartilham; interface estável      |
| Observability    | Cross-cutting; sem lógica de negócio                 |
| Shared Types     | IDs (UUID), timestamps, Result<T,E>, Pagination      |

**Regra:** Shared Kernel mínimo. Novos shared types exigem ADR.

---

## 5. Integração entre contextos

### 5.1 Padrões permitidos

| Padrão                              | Quando                                         | Exemplo                        |
| ----------------------------------- | ---------------------------------------------- | ------------------------------ |
| **Domain Event (async)**            | Efeito colateral, desacoplamento temporal      | `RawItemIngested → Knowledge`  |
| **Application Service call (sync)** | Query ou command que precisa resposta imediata | Editorial consulta Knowledge   |
| **Anti-Corruption Layer**           | Integração com sistema externo                 | Channel Adapters em Publishing |

### 5.2 Padrões proibidos

| Anti-pattern                          | Motivo                          |
| ------------------------------------- | ------------------------------- |
| Import de repository de outro context | Viola ownership de dados        |
| FK cross-context                      | Acoplamento de schema           |
| Shared entity classes                 | Mudança cascateia               |
| Event chain síncrona longa            | Latência e acoplamento temporal |

---

## 6. Context Map (relacionamentos estratégicos)

| Upstream → Downstream             | Relação              | Mecanismo                |
| --------------------------------- | -------------------- | ------------------------ |
| Tenant → All                      | Conformist           | organizationId injection |
| Domain Config → Pipeline contexts | Open Host Service    | Config API read-only     |
| Ingestion → Knowledge             | Publisher/Subscriber | Domain Event             |
| Knowledge → Intelligence          | Customer/Supplier    | Query + Event            |
| Intelligence → Editorial          | Customer/Supplier    | Ranked candidates API    |
| Editorial → Art                   | Customer/Supplier    | Approved draft handoff   |
| Art → Publishing                  | Customer/Supplier    | Artifact reference       |
| Publishing → Analytics            | Publisher/Subscriber | Domain Event             |
| Analytics → Intelligence          | Publisher/Subscriber | Learning signals         |
| Workflow → All pipeline           | Orchestrator         | Commands + Events        |
| Agent → LLM Gateway               | Conformist           | Gateway interface        |

**Justificativa:** Context map documenta power dynamics entre contextos — quem define contrato vs quem se adapta.

---

## 7. Correspondência Capability ↔ Context

| Capability (produto)   | Bounded Context                     |
| ---------------------- | ----------------------------------- |
| Collector Department   | Ingestion                           |
| Knowledge organization | Knowledge                           |
| Trend Department       | Intelligence                        |
| Editorial Department   | Editorial                           |
| Art Department         | Art                                 |
| Publishing Department  | Publishing                          |
| Analytics Department   | Analytics + Intelligence (learning) |
| (infra) Orchestration  | Workflow + Agent                    |

**Justificativa:** Capabilities são linguagem de produto; contexts são linguagem de engenharia. Mapeamento explícito evita 1:1 rígido que gera contextos artificiais.
