# 03 — Componentes

Inventário completo de componentes da plataforma BAOS Studio, com responsabilidade, dependências e justificativa de existência.

---

## 1. Mapa de componentes

```mermaid
flowchart TB
    subgraph Presentation
        API[API Server]
        WH[Webhook Handler]
    end

    subgraph Application
        WE[Workflow Engine]
        AR[Agent Runtime]
        PR[Prompt Registry]
    end

    subgraph DomainServices
        TM[Tenant Service]
        DC[Domain Config Service]
        KS[Knowledge Service]
        TS[Trend Service]
        ES[Editorial Service]
        AS[Art Service]
        PS[Publishing Service]
        AN[Analytics Service]
    end

    subgraph Infrastructure
        LG[LLM Gateway]
        ST[Storage Provider]
        Q[Job Queue]
        DB[(PostgreSQL)]
        RD[(Redis)]
    end

    subgraph External
        N8N[n8n Adapters]
        CH[Channel Adapters]
        SRC[Source Adapters]
    end

    API --> TM & DC & ES & PS & AN
    WH --> WE
    WE --> AR & Q
    AR --> LG & PR
    WE --> KS & TS & ES & AS & PS & AN
    DomainServices --> DB
    Q --> RD
    AS & PS --> ST
    PS --> CH
    WE --> N8N
    KS --> SRC
```

---

## 2. Componentes de apresentação

### 2.1 API Server

| Atributo             | Valor                                                              |
| -------------------- | ------------------------------------------------------------------ |
| **Tecnologia**       | NestJS (HTTP)                                                      |
| **Responsabilidade** | Endpoints REST, autenticação, CRUD de config, approvals, consultas |
| **Depende de**       | Todos os domain services, Workflow Engine (trigger)                |
| **Expõe**            | REST API v1                                                        |

**Justificativa:** API fina — sem lógica de negócio inline. Delega para use cases. Permite futuro GraphQL ou gRPC sem mover domínio.

### 2.2 Webhook Handler

| Atributo             | Valor                                             |
| -------------------- | ------------------------------------------------- |
| **Responsabilidade** | Receber callbacks de n8n, canais, fontes externas |
| **Depende de**       | Workflow Engine, Publishing Service               |
| **Expõe**            | POST /webhooks/*                                  |

**Justificativa:** Integrações externas preferem push (webhooks) sobre polling. Handler dedicado isola validação de assinatura e parsing.

---

## 3. Componentes de aplicação

### 3.1 Workflow Engine

| Atributo             | Valor                                                                      |
| -------------------- | -------------------------------------------------------------------------- |
| **Responsabilidade** | Interpretar WorkflowDefinitions, orquestrar steps, gerenciar estado de Run |
| **Depende de**       | Job Queue, Agent Runtime, Domain Services                                  |
| **Modelo**           | State machine + DAG                                                        |

**Capacidades:**

- Instanciar Run a partir de trigger (schedule, event, manual)
- Executar steps sequenciais ou paralelos (DAG)
- Persistir RunEvent a cada transição
- Suportar gates (human approval, conditional)
- Retry/resume de steps falhos

**Justificativa:** Core da plataforma. Orquestração em código (não n8n) garante versionamento Git, testes unitários e multi-tenancy seguro.

### 3.2 Agent Runtime

| Atributo             | Valor                                                                            |
| -------------------- | -------------------------------------------------------------------------------- |
| **Responsabilidade** | Resolver agent por ID, validar I/O, executar, registrar resultado                |
| **Depende de**       | Agent Registry, LLM Gateway, Prompt Registry                                     |
| **Contrato**         | `{ agentId, input: Schema, context: RunContext } → { output: Schema, metadata }` |

**Justificativa:** Runtime único evita duplicação de validação, logging e error handling em cada agent.

### 3.3 Prompt Registry

| Atributo             | Valor                                                         |
| -------------------- | ------------------------------------------------------------- |
| **Responsabilidade** | Armazenar, versionar e resolver prompts por tenant/agent/task |
| **Depende de**       | PostgreSQL                                                    |
| **Resolução**        | platform default → tenant override → run-time variables       |

**Justificativa:** Prompts como dados versionados permitem A/B test, rollback e auditoria sem redeploy.

---

## 4. Componentes de domínio

### 4.1 Tenant Service

| Responsabilidade | CRUD de organizations, quotas, billing hooks futuros |
| **Entidades** | Organization, User, Role, Quota |

**Justificativa:** Contexto isolado para tudo relacionado a identidade organizacional — base do multi-tenancy.

### 4.2 Domain Config Service

| Responsabilidade | Gerenciar DomainProfile: taxonomia, fontes, tom, políticas, canais |
| **Entidades** | DomainProfile, TaxonomyNode, SourceConfig, ChannelConfig, Policy |

**Justificativa:** Separa "como o tenant opera" de "o que a plataforma faz". Box Aberto = um DomainProfile, não código custom.

### 4.3 Knowledge Service

| Responsabilidade | Ingestão, normalização, entidades, fatos, relações |
| **Entidades** | RawItem, Entity, Fact, Relation, SourceAttribution |

**Justificativa:** Knowledge graph é fundação para trend, editorial e fact-checking. Contexto dedicado evita acoplamento com coleta ou editorial.

### 4.4 Trend Service

| Responsabilidade | Scoring de relevância, detecção de padrões, ranking de oportunidades |
| **Entidades** | TrendCandidate, TrendScore, Signal |

**Justificativa:** Separar "o que está em alta" de "o que escrever" permite evoluir algoritmos de trend sem afetar produção editorial.

### 4.5 Editorial Service

| Responsabilidade | Priorização de pautas, geração de drafts, approval workflow |
| **Entidades** | ContentBrief, ContentDraft, EditorialDecision, Approval |

**Justificativa:** Decisão editorial é capability distinta de produção visual ou publicação — boundaries claros para human-in-the-loop.

### 4.6 Art Service

| Responsabilidade | Geração de imagens, composição de carrosséis, render de templates |
| **Entidades** | VisualTemplate, RenderJob, ImageArtifact, CarouselArtifact |

**Justificativa:** Produção visual tem requisitos distintos (storage pesado, render CPU/GPU, templates) — worker pool separado futuro.

### 4.7 Publishing Service

| Responsabilidade | Agendamento, entrega multi-canal, status tracking |
| **Entidades** | Publication, Schedule, ChannelDelivery, PublishResult |

**Justificativa:** Publicação tem SLAs, retries e idempotency próprios. Falha de Instagram API não deve corromper draft editorial.

### 4.8 Analytics Service

| Responsabilidade | Coleta de métricas pós-publicação, agregação, insights para feedback loop |
| **Entidades** | MetricSnapshot, PerformanceReport, LearningSignal |

**Justificativa:** Analytics alimenta Trend e Editorial — contexto dedicado para evolução independente de pipelines de coleta.

---

## 5. Componentes de infraestrutura

### 5.1 LLM Gateway

| Atributo             | Valor                                                         |
| -------------------- | ------------------------------------------------------------- |
| **Responsabilidade** | Abstrair providers, routing, budget, retry, structured output |
| **Providers**        | OpenAI, Anthropic, Google (extensível)                        |
| **Interface**        | `complete()`, `completeStructured()`, `embed()`               |

**Subcomponentes:**

| Sub             | Função                                      |
| --------------- | ------------------------------------------- |
| ProviderAdapter | Traduz request/response por provider        |
| ModelRouter     | Seleciona model por task policy             |
| TokenBudget     | Enforce quotas por tenant/job               |
| OutputValidator | Valida response contra Zod schema           |
| AuditLogger     | Registra tokens, latency, cost, prompt hash |

**Justificativa:** Único ponto de integração LLM. Sem Gateway, custos explodem, providers se acoplam e auditoria é impossível.

### 5.2 Storage Provider

| Atributo           | Valor                                           |
| ------------------ | ----------------------------------------------- |
| **Interface**      | `put()`, `get()`, `delete()`, `getSignedUrl()`  |
| **Implementações** | LocalFilesystem (dev), S3/R2 (prod)             |
| **Metadados**      | PostgreSQL (path, mime, size, checksum, tenant) |

**Justificativa:** Filesystem direto inviabiliza SaaS. Abstração day-1 com implementação local evita refactor doloroso.

### 5.3 Job Queue (BullMQ)

| Atributo     | Valor                                                       |
| ------------ | ----------------------------------------------------------- |
| **Filas**    | `workflow`, `collect`, `llm`, `art`, `publish`, `analytics` |
| **Features** | Retry, DLQ, priority, repeatable (cron)                     |

**Justificativa:** BullMQ é battle-tested em Node.js, integra com Redis existente, suporta scheduling nativo para coleta periódica.

### 5.4 PostgreSQL

| Uso             | Dados                                   |
| --------------- | --------------------------------------- |
| Transacional    | Runs, artifacts, publications, config   |
| Knowledge       | entities, facts, relations              |
| Audit           | RunEvents (append-only)                 |
| Search (Fase 2) | pgvector embeddings, tsvector full-text |

**Justificativa:** Single source of truth. Evita split brain entre múltiplos bancos na Fase 0–2.

### 5.5 Redis

| Uso                                 |
| ----------------------------------- |
| BullMQ backend                      |
| Distributed locks (dedup collect)   |
| Cache de config (DomainProfile hot) |
| Rate limit counters                 |

**Justificativa:** Redis já necessário para BullMQ; reuse para cache e locks evita infra adicional.

---

## 6. Componentes externos / adapters

### 6.1 n8n (peripheral)

| Papel | Integrações ad-hoc: conectores sem adapter nativo, automações ops |
| **Direção** | n8n → BAOS (webhooks) e BAOS → n8n (trigger flows) |
| **Não faz** | Orquestrar workflow core, armazenar estado de Run |

**Justificativa:** n8n acelera integrações periféricas sem poluir codebase. Core permanece em código versionável.

### 6.2 Source Adapters

| Adapter                 | Fonte                   |
| ----------------------- | ----------------------- |
| RssAdapter              | Feeds RSS/Atom          |
| ApiAdapter              | REST APIs configuráveis |
| ManualAdapter           | Input via API/admin     |
| (futuro) ScraperAdapter | Web scraping controlado |

**Justificativa:** Strategy pattern por tipo de fonte. Novas fontes = novo adapter, sem alterar Knowledge Service.

### 6.3 Channel Adapters

| Adapter                                 | Canal               |
| --------------------------------------- | ------------------- |
| InstagramAdapter                        | Instagram Graph API |
| WebsiteAdapter                          | CMS/webhook do site |
| (futuro) TwitterAdapter, YouTubeAdapter | Redes adicionais    |

**Justificativa:** Cada canal tem API, rate limits e formatos distintos. Adapter isola complexidade de Publishing Service.

---

## 7. Matriz de dependências

| Componente         | Depende de                     | Consumido por              |
| ------------------ | ------------------------------ | -------------------------- |
| API Server         | Domain Services, Auth          | Usuários, Admin            |
| Workflow Engine    | Queue, Agent Runtime, Services | API, Scheduler, Webhooks   |
| Agent Runtime      | LLM Gateway, Prompt Registry   | Workflow Engine            |
| LLM Gateway        | Provider APIs                  | Agent Runtime              |
| Knowledge Service  | DB, Source Adapters            | Trend, Editorial, Workflow |
| Publishing Service | DB, Storage, Channel Adapters  | Workflow Engine            |
| Art Service        | DB, Storage, LLM Gateway       | Workflow Engine            |
| n8n                | —                              | Webhook Handler (recebe)   |

---

## 8. Componentes futuros (Fase 3+)

| Componente              | Trigger para criação               |
| ----------------------- | ---------------------------------- |
| Video Render Worker     | Demanda de pipeline de vídeo       |
| Admin UI (Next.js)      | Operadores precisam UI além de API |
| Billing Service         | Primeiro tenant pago               |
| Notification Service    | Alertas multi-canal (email, Slack) |
| Search Service dedicado | pgvector insuficiente em escala    |

**Justificativa:** YAGNI — componentes criados quando critério de fase ou pressão operacional justificar, não especulativamente.
