# RFC-003 — Execution Model

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-28 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Arquitetos, backend engineers, DevOps, workflow designers |
| **Relacionado** | [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md), [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md), [ADR-005 BullMQ](../architecture/11-decisoes-tecnicas.md#adr-005-bullmq-como-orquestrador-core), [ADR-020 API/Worker](../architecture/11-decisoes-tecnicas.md) |

---

## Resumo

Este documento descreve **como a plataforma BAOS Studio executa trabalho** — desde a invocação de um endpoint HTTP até a conclusão de um workflow multi-step com dezenas de agentes.

Não descreve implementação em código. Descreve o **modelo arquitetural de execução**: componentes, responsabilidades, fluxos, contratos e políticas transversais (retry, timeout, idempotência, observabilidade).

**Princípio fundamental:**

> Nenhum componente executa trabalho pesado fora do seu plane.
> Invocação enfileira. Orquestração coordena. Workers executam. Runtime valida. Capabilities fazem o trabalho.

---

## 1. Visão geral da arquitetura de execução

### 1.1 Os cinco planes de execução

A plataforma organiza execução em cinco camadas (ver [RFC-001 §16](./RFC-001-Platform-Vision.md)). Este RFC detalha como cada camada opera e se comunica.

```mermaid
flowchart TB
    subgraph INV["Invocation Plane"]
        API["API Gateway"]
        CLI["CLI"]
        N8N["n8n Webhook Adapter"]
        CRON["BullMQ Cron"]
    end

    subgraph ORCH["Orchestration Plane"]
        WE["Workflow Engine"]
        AR["Agent Runtime"]
        CR["Capability Registry"]
        AGR["Agent Registry"]
    end

    subgraph EXE["Execution Plane"]
        WAPI["API Sync Executor<br/>(< 2s only)"]
        WRK["Workers"]
        BMQ["BullMQ + Redis"]
    end

    subgraph CAP["Capability Plane"]
        CAPS["Capabilities<br/>(collect, knowledge, editorial, ...)"]
    end

    subgraph DATA["Data Plane"]
        PG["PostgreSQL<br/>Execution, Steps, Artifacts"]
        OBS["Observability<br/>Logs, Traces, Events"]
    end

    API & CLI & N8N & CRON --> WE & AR
    WE --> BMQ
    BMQ --> WRK
    WRK --> AR
    AR --> AGR
    AGR --> CR
    CR --> CAPS
    AR & WE --> PG
    AR & WE & WRK --> OBS
    CLI --> AR
    API --> WAPI
    WAPI --> AR
```

### 1.2 Hierarquia de execução

```
Invocation          → como o trabalho entra
  └── Execution     → unidade auditável de trabalho (1 workflow ou 1 agent)
        └── ExecutionStep   → cada agente ou gate no pipeline
              └── ExecutionArtifact → prompts, respostas, mídia, custos
                    └── Capability invocations (internas ao agente)
```

### 1.3 Regra de ouro

| Componente | Pode | Não pode |
|---|---|---|
| **API Gateway** | Validar, autenticar, criar Execution, enfileirar, consultar status | Executar LLM, scraping, render |
| **Workflow Engine** | Orquestrar steps, branching, gates, paralelismo | Lógica de domínio, chamar LLM |
| **Agent Runtime** | Resolver agente, validar I/O, invocar capabilities | Orquestrar multi-step, gerenciar fila |
| **Workers** | Consumir filas, chamar Runtime, atualizar Execution | Decisões editoriais, HTTP público |
| **Capabilities** | Executar comportamento atômico | Orquestrar outros capabilities diretamente |

---

## 2. Workflow Engine

### 2.1 Definição

O **Workflow Engine** é o orquestrador determinístico de pipelines multi-step. Define **quando** e **em que ordem** agentes e gates executam.

Não executa lógica de domínio. Não chama LLM. Coordena.

### 2.2 Responsabilidades

| Responsabilidade | Descrição |
|---|---|
| **Interpretar definição** | Carregar workflow YAML/JSON versionado por tenant ou platform |
| **Resolver steps** | Expandir templates `{{steps.prev.output.field}}` |
| **Orquestrar sequência** | Executar steps em ordem, parallel ou condition |
| **Gerenciar gates** | Pausar em approval gates até input humano |
| **Delegar execução** | Cada step `type: agent` → Agent Runtime |
| **Persistir estado** | Atualizar Execution e ExecutionSteps |
| **Tratar falhas** | Aplicar retry policy por step; propagar ou isolar |

### 2.3 Tipos de step

```mermaid
stateDiagram-v2
    [*] --> AgentStep: type=agent
    [*] --> GateStep: type=gate
    [*] --> ParallelStep: type=parallel
    [*] --> ConditionStep: type=condition

    AgentStep --> AgentRuntime: invoke agentId
    AgentRuntime --> AgentStep: output

    GateStep --> WaitingHuman: approval required
    WaitingHuman --> GateStep: approved/rejected

    ParallelStep --> AgentStep: fan-out N agents
    AgentStep --> ParallelStep: fan-in join

    ConditionStep --> AgentStep: branch A
    ConditionStep --> AgentStep: branch B
```

| Tipo | Comportamento | Exemplo |
|---|---|---|
| `agent` | Invoca um agente via Runtime | `knowledge.extractor.v1` |
| `gate` | Pausa até condição externa | Approval humano |
| `parallel` | Executa sub-steps concorrentemente | Extrair knowledge de N items |
| `condition` | Branching baseado em expressão | `urgency == 'breaking'` |

### 2.4 Workflow Definition

Workflows são **dados versionados**, não código:

```yaml
# Conceitual — configs/tenants/{org}/workflows/daily-editorial.yaml
id: daily-editorial
version: "1.2.0"
organization: box-aberto
trigger:
  type: cron
  schedule: "0 6 * * *"
steps:
  - id: collect
    type: agent
    agent: collect.formula1.v1
    input:
      source: formula1
      limit: 50

  - id: extract-knowledge
    type: agent
    agent: knowledge.extractor.v1
    input:
      contentItemId: "{{steps.collect.output.latestContentItemId}}"
    onFailure:
      retry: 2
      backoff: exponential

  - id: approve
    type: gate
    gate: approval
    required: true

  - id: publish
    type: agent
    agent: publish.agent.v1
    input:
      contentDraftId: "{{steps.approve.output.draftId}}"
```

### 2.5 Onde o Workflow Engine roda

| Modo | Onde executa | Quando usar |
|---|---|---|
| **Embedded** | Dentro do Worker process | Workflows async (default) |
| **Triggered by API** | Worker após enqueue na fila `workflow` | `POST /workflows/{slug}/trigger` |
| **Cron** | Worker via BullMQ repeatable job | Pipelines agendados |

O Workflow Engine **nunca** roda na thread HTTP da API.

### 2.6 Relação com filas BullMQ

```
API: POST /workflows/daily-editorial/trigger
  → execution.create
  → enqueue(workflow queue, { executionId, workflowSlug, input })
  → 202 Accepted

Worker: consume workflow queue
  → WorkflowEngine.run(executionId, workflowSlug)
  → for each step: enqueue agent job OR invoke Runtime inline
  → update Execution status
```

Para workflows longos, o engine pode enfileirar cada step como job separado (fan-out) ou executar steps sequenciais in-process (fan-in simples).

---

## 3. Agent Runtime

### 3.1 Definição

O **Agent Runtime** é o executor único de agentes. Todo agente — independentemente de quem invoca — passa pelo Runtime.

### 3.2 Fluxo de execução

```mermaid
sequenceDiagram
    participant Caller as Invoker<br/>(Worker / CLI / API sync)
    participant RT as Agent Runtime
    participant REG as Agent Registry
    participant CR as Capability Registry
    participant CAP as Capabilities
    participant LLM as LLM Gateway
    participant DB as Data Plane

    Caller->>RT: execute(agentId, input, context)
    RT->>REG: resolve(agentId, organizationId)
    REG-->>RT: AgentDefinition
    RT->>RT: validate input (inputSchema)
    RT->>CAP: invoke composed capabilities
    CAP->>LLM: complete() [if llm agent]
    LLM-->>CAP: structured output
    CAP-->>RT: raw output
    RT->>RT: validate output (outputSchema)
    RT->>DB: record ExecutionArtifact
    RT-->>Caller: { agentId, output }
```

### 3.3 Contrato de invocação

```
execute(
  agentId:    string          # "knowledge.extractor.v1"
  input:      unknown         # validado contra inputSchema
  context:    AgentRunContext {
    organizationId: OrganizationId
    executionId?:   string    # presente em execuções async
    stepId?:        string
    trigger:        'api' | 'cli' | 'worker' | 'n8n' | 'cron' | 'workflow'
    domainProfile?: DomainProfileSnapshot  # read-only
    traceId?:       string
  }
) → AgentExecutionResult {
  agentId: string
  executionId?: string
  output:  unknown           # validado contra outputSchema
}
```

### 3.4 Agent Registry vs Capability Registry

| Registry | Contém | Exemplo |
|---|---|---|
| **Agent Registry** | Definições de agentes (composições) | `knowledge.extractor.v1` |
| **Capability Registry** | Catálogo de capabilities atômicas ([RFC-002](./RFC-002-Capability-Catalog.md)) | `knowledge.extract` |

```mermaid
flowchart LR
    AR["Agent Registry"]
    CR["Capability Registry"]
    AG["Agent: knowledge.extractor.v1"]
    C1["capability: knowledge.extract"]
    C2["capability: knowledge.validate-extraction"]
    C3["capability: knowledge.persist-staging"]
    C4["capability: execution.record-artifact"]

    AR --> AG
    AG --> C1 & C2 & C3 & C4
    CR -.->|cataloga| C1 & C2 & C3 & C4
```

O Runtime resolve o **agente** no Agent Registry. O agente internamente invoca **capabilities** registradas no Capability Registry.

### 3.5 Escopos de registro

| Escopo | Descrição | Precedência |
|---|---|---|
| **Platform** | Agentes built-in para todos os tenants | Fallback |
| **Tenant** | Override ou extensão por organization | Prioridade sobre platform |

```
AgentRegistry.resolve(agentId, organizationId):
  1. tenant override exists? → use tenant agent
  2. else → use platform agent
  3. not found → error
```

### 3.6 Sync vs Async no Runtime

O Runtime é **sempre o mesmo código**. A diferença está em **quem chama** e **se há fila no meio**:

| Invocação | Chamador | Bloqueia? |
|---|---|---|
| Worker (async) | BullMQ consumer | Não (job isolation) |
| CLI (sync) | `agent:run` script | Sim (terminal espera) |
| API sync (< 2s) | API Gateway | Sim (raro, heurísticos only) |
| Workflow step | Workflow Engine | Depende (inline ou enqueued) |

---

## 4. Capability Registry

### 4.1 Definição

O **Capability Registry** é o índice autoritativo de todas as capabilities atômicas da plataforma, conforme [RFC-002](./RFC-002-Capability-Catalog.md).

Não executa. **Cataloga, valida e governa.**

### 4.2 Responsabilidades

| Responsabilidade | Descrição |
|---|---|
| **Catalogar** | Manter lista completa de capabilities por plane |
| **Validar composição** | Verificar que agentes só referenciam capabilities existentes |
| **Versionar** | Capabilities são imutáveis; evolução = nova capability ou novo agente |
| **Documentar contratos** | Entrada, saída, dependências, custo, latência |
| **Governar** | Propor/adicionar/deprecar via RFC amendment |

### 4.3 Relação com agentes

```
Agent Manifest (conceitual):

agent: knowledge.extractor.v1
capabilities:
  - knowledge.extract
  - knowledge.validate-extraction
  - knowledge.persist-staging
  - execution.record-artifact
policy:
  llm: { provider: openai, model: gpt-4o-mini, maxCostUsd: 0.10 }
  timeout: 120s
  retry: { attempts: 2, backoff: exponential }
```

O Capability Registry valida que todas as capabilities listadas existem no catálogo RFC-002.

---

## 5. Workers

### 5.1 Definição

**Workers** são processos de execução assíncrona. Consomem filas BullMQ e invocam Agent Runtime e Workflow Engine.

### 5.2 Arquitetura

```mermaid
flowchart TB
    subgraph WorkerProcess["Worker Process (apps/workers)"]
        subgraph Consumers
            CC["Collect Consumer"]
            KC["Knowledge Consumer"]
            WC["Workflow Consumer"]
        end
        AR["Agent Runtime"]
        WE["Workflow Engine"]
        ER["Execution Repository"]
    end

    BMQ["BullMQ / Redis"]
    PG["PostgreSQL"]

    BMQ --> CC & KC & WC
    CC & KC --> AR
    WC --> WE
    WE --> AR
    AR --> ER
    ER --> PG
```

### 5.3 Consumers por fila

| Fila | Consumer | Processa |
|---|---|---|
| `collect` | CollectConsumer | Agentes de coleta (`collect.*.v1`) |
| `knowledge` | KnowledgeConsumer | Agentes de knowledge (`knowledge.*.v1`) |
| `workflow` | WorkflowConsumer | Workflow Engine (multi-step) |

Consumers futuros: `editorial`, `creative`, `distribution`, `analytics`.

### 5.4 Ciclo de vida de um job

```mermaid
stateDiagram-v2
    [*] --> Queued: API enfileira
    Queued --> Active: Worker dequeue
    Active --> Completed: Runtime success
    Active --> Failed: Runtime error
    Failed --> Queued: Retry (se policy permite)
    Failed --> DeadLetter: Retries esgotados
    Completed --> [*]
    DeadLetter --> [*]
```

### 5.5 Workers vs API

| Aspecto | API (`apps/api`) | Workers (`apps/workers`) |
|---|---|---|
| **Porta HTTP** | Sim (gateway) | Apenas health |
| **Executa LLM** | Não | Sim |
| **Executa scraping** | Não | Sim |
| **Enfileira jobs** | Sim | Não |
| **Escala** | Horizontal (stateless) | Horizontal (competing consumers) |
| **Concorrência** | N/A | Configurável por fila (default: 2) |

Workers e API compartilham: Agent Runtime, Agent Registry, packages de domínio. Não compartilham processo.

---

## 6. BullMQ

### 6.1 Papel

BullMQ é o **transporte de trabalho assíncrono** entre API e Workers. Não é orquestrador de lógica — é fila de mensagens com garantias.

### 6.2 Filas oficiais

| Fila | Propósito | Prioridade default |
|---|---|---|
| `collect` | Coleta e ingestão | normal |
| `knowledge` | Extração e linking de knowledge | normal |
| `workflow` | Orquestração multi-step | normal |
| `editorial` | (futuro) Agentes editoriais | high |
| `creative` | (futuro) Geração de mídia | low |
| `distribution` | (futuro) Publicação | high |
| `analytics` | (futuro) Coleta de métricas | low |

### 6.3 Job payload

Todo job carrega contexto mínimo obrigatório:

```typescript
// Conceitual
interface BaseJobPayload {
  executionId: string
  organizationId: string
  agentId?: string
  workflowSlug?: string
  input: Record<string, unknown>
  metadata?: {
    trigger: ExecutionTrigger
    traceId?: string
    idempotencyKey?: string
  }
}
```

### 6.4 Políticas default de fila

| Política | Valor default | Descrição |
|---|---|---|
| `attempts` | 3 | Retries antes de dead letter |
| `backoff` | exponential, 2000ms | Delay entre retries |
| `removeOnComplete` | 100 jobs | Retenção de jobs completos |
| `removeOnFail` | 500 jobs | Retenção de jobs falhos |
| `concurrency` | 2 per worker | Jobs paralelos por consumer |

### 6.5 Repeatable jobs (cron)

```mermaid
flowchart LR
    CRON["BullMQ Repeatable Job<br/>cron: 0 6 * * *"]
    WQ["workflow queue"]
    WE["Workflow Engine"]
    CRON -->|"enqueue"| WQ
    WQ --> WE
```

Pipelines agendados (coleta diária, analytics semanal) usam BullMQ repeatable jobs — não cron de sistema operacional.

### 6.6 Dead Letter Queue

Jobs que esgotam retries migram para estado `failed` permanente:

- `Execution.status` → `failed`
- `Execution.error` → última mensagem
- Job permanece em Redis (removeOnFail) para inspeção
- Alerta via observabilidade

Operador pode **reprocessar** via `POST /executions/{id}/retry` (novo executionId, mesmo input).

---

## 7. API Gateway

### 7.1 Definição

A API (`apps/api`) é **exclusivamente um gateway** — ponto de entrada HTTP que valida, autentica, enfileira e consulta. Não executa trabalho pesado.

### 7.2 Endpoints de execução

| Método | Rota | Comportamento |
|---|---|---|
| `POST` | `/ingestion/collect` | Valida → Execution → enqueue(collect) → **202** |
| `POST` | `/knowledge/extract` | Valida → Execution → enqueue(knowledge) → **202** |
| `POST` | `/workflows/{slug}/trigger` | Valida → Execution → enqueue(workflow) → **202** |
| `GET` | `/executions/{id}` | Consulta status, steps, artifacts |
| `POST` | `/executions/{id}/retry` | Novo Execution com mesmo input |
| `POST` | `/webhooks/n8n/{orgId}/{flowId}` | Valida HMAC → enqueue → **202** |

### 7.3 Fluxo HTTP async (padrão)

```mermaid
sequenceDiagram
    participant Client
    participant API as API Gateway
    participant DB as PostgreSQL
    participant Redis as BullMQ

    Client->>API: POST /knowledge/extract
    API->>API: authenticate + authorize
    API->>API: validate input (DTO)
    API->>DB: execution.create (pending)
    API->>DB: executionStep.create (step 0)
    API->>Redis: enqueue(knowledge, payload)
    API->>DB: execution.markQueued
    API-->>Client: 202 { executionId, status: "queued" }

    Note over Client: Client polls GET /executions/{id}
```

### 7.4 Fluxo HTTP sync (exceção)

Permitido **apenas** para operações < 2s sem I/O externo pesado:

- `GET /executions/{id}` — consulta
- `GET /knowledge` — listagem
- Health checks

Agentes heurísticos rápidos via CLI sync — não via API HTTP.

### 7.5 O que a API nunca faz

- Chamadas LLM bloqueantes
- Scraping de fontes externas
- Render de imagem/vídeo
- Publicação em redes sociais
- Processamento batch > 2s

---

## 8. Execution

### 8.1 Definição

Uma **Execution** é a unidade auditável de trabalho. Representa uma intenção completa: "extrair knowledge deste content item", "rodar workflow daily-editorial", "coletar formula1 páginas 1–50".

### 8.2 Modelo conceitual

```
Execution
├── id                    UUID
├── organizationId        tenant scope
├── agentId               agente alvo (se single-agent)
├── queueName             fila utilizada
├── workflowSlug          workflow (se multi-step)
├── status                pending | queued | running | completed | failed | cancelled
├── trigger               api | cli | worker | n8n | cron | workflow
├── input                 JSON (imutável após criação)
├── output                JSON (preenchido ao completar)
├── error                 texto (se failed)
├── metadata              JSON (traceId, idempotencyKey, cost, duration)
├── startedAt             timestamp
├── completedAt           timestamp
├── createdAt             timestamp
├── steps[]               ExecutionStep[]
└── artifacts[]           ExecutionArtifact[]
```

### 8.3 Máquina de estados

```mermaid
stateDiagram-v2
    [*] --> pending: execution.create
    pending --> queued: execution.enqueue
    queued --> running: worker dequeue
    running --> completed: success
    running --> failed: error (retries exhausted)
    running --> cancelled: operator cancel
    failed --> pending: retry (new execution)
    completed --> [*]
    cancelled --> [*]
    failed --> [*]
```

### 8.4 Tipos de execution

| Tipo | agentId | workflowSlug | Steps |
|---|---|---|---|
| **Single-agent** | preenchido | null | 1 step |
| **Workflow** | null | preenchido | N steps |
| **Retry** | mesmo do original | mesmo | novo executionId |

### 8.5 Imutabilidade

- `input` é **imutável** após criação
- `output` é escrito **uma vez** ao completar
- Retry cria **nova** Execution — nunca altera a original
- Histórico completo preservado para auditoria

---

## 9. Execution Steps

### 9.1 Definição

Um **ExecutionStep** representa a execução de um agente ou gate individual dentro de uma Execution.

### 9.2 Modelo conceitual

```
ExecutionStep
├── id
├── executionId         FK → Execution
├── stepIndex           ordem (0-based)
├── agentId             agente executado (ou gate type)
├── status              pending | running | completed | failed | skipped
├── input               JSON (resolved templates)
├── output              JSON
├── error               texto
├── metadata            JSON (duration, cost, tokens)
├── startedAt
├── completedAt
└── artifacts[]         ExecutionArtifact[] (step-scoped)
```

### 9.3 Steps em workflow multi-agent

```mermaid
gantt
    title Execution: daily-editorial (exemplo)
    dateFormat X
    axisFormat %s

    section Steps
    collect (step 0)           :0, 120
    extract-knowledge (step 1) :120, 45
    approve-gate (step 2)      :165, 3600
    publish (step 3)           :3765, 30
```

Cada barra = um ExecutionStep com timing independente.

### 9.4 Step skipped

Steps podem ser `skipped` quando:

- Condition step avalia false para aquele branch
- Step anterior falhou e workflow policy é `stopOnFailure`
- Gate rejeitado por humano

Skipped steps registram motivo em `metadata.skipReason`.

---

## 10. Execution Artifacts

### 10.1 Definição

**ExecutionArtifacts** são outputs intermediários persistidos para auditoria, debugging e compliance. Tudo que o sistema produz durante execução é rastreável.

### 10.2 Tipos de artifact

| Tipo | Conteúdo | Exemplo |
|---|---|---|
| `prompt` | System/user prompt enviado ao LLM | Knowledge extraction system prompt |
| `response` | Resposta raw do LLM | JSON string antes de validação |
| `json` | Output estruturado validado | Knowledge extraction output |
| `image` | Referência a imagem gerada | storagePath do asset |
| `video` | Referência a vídeo | storagePath |
| `log` | Mensagem de log estruturada | Error trace |
| `tokens` | Uso de tokens | `{ prompt: 1200, completion: 800 }` |
| `cost` | Custo estimado | `{ estimatedCostUsd: 0.04 }` |
| `other` | Qualquer outro | Metadata customizada |

### 10.3 Modelo conceitual

```
ExecutionArtifact
├── id
├── executionId         FK (obrigatório)
├── stepId              FK (opcional — escopo por step)
├── artifactType        enum
├── label               identificador legível
├── content             JSON
├── textContent         texto longo (prompts, responses)
├── mimeType
├── storagePath         para binários grandes
├── metadata            JSON
└── createdAt
```

### 10.4 Fluxo de artifacts em agente LLM

```mermaid
flowchart LR
    A1["artifact: prompt<br/>(system)"]
    A2["artifact: prompt<br/>(user)"]
    A3["artifact: response<br/>(raw LLM)"]
    A4["artifact: json<br/>(validated output)"]
    A5["artifact: tokens"]
    A6["artifact: cost"]

    AG["Agent executes"] --> A1 --> A2 --> A3 --> A4 --> A5 --> A6
```

### 10.5 Retenção

| Ambiente | Política |
|---|---|
| **Development** | 30 dias |
| **Production** | 1 ano (compliance editorial) |
| **Binários grandes** | Storage object; DB guarda referência |

---

## 11. Retry

### 11.1 Níveis de retry

A plataforma opera retry em **três níveis** independentes:

```mermaid
flowchart TB
    L1["Nível 1: BullMQ Job Retry<br/>(transport)"]
    L2["Nível 2: Workflow Step Retry<br/>(orchestration)"]
    L3["Nível 3: Operator Retry<br/>(manual reprocess)"]

    L1 -->|"attempts: 3, backoff"| L2
    L2 -->|"onFailure.retry: 2"| L3
    L3 -->|"POST /executions/{id}/retry"| NEW["Nova Execution"]
```

### 11.2 Nível 1 — BullMQ (transporte)

| Parâmetro | Default | Descrição |
|---|---|---|
| `attempts` | 3 | Tentativas do job na fila |
| `backoff.type` | exponential | Tipo de delay |
| `backoff.delay` | 2000ms | Delay inicial |

Aplica-se a falhas de infraestrutura: worker crash, Redis timeout, DB connection lost.

**Não aplica-se** a erros de negócio validados (ex: content item not found).

### 11.3 Nível 2 — Workflow step

```yaml
# Conceitual
onFailure:
  retry: 2
  backoff: exponential
  fallbackAgent: knowledge.extractor.v1  # mesmo agent, model policy fallback
```

Aplica-se a falhas de agente: LLM timeout, validation error após 1 retry interno.

### 11.4 Nível 3 — Operator retry

```
POST /executions/{id}/retry
  → cria nova Execution
  → mesmo input
  → novo processingVersion (se knowledge)
  → não altera Execution original
```

Usado para: reprocessar com novo modelo, corrigir após fix de bug, forçar re-extraction.

### 11.5 Erros não retriáveis

| Erro | Retriável? | Motivo |
|---|---|---|
| Input validation failed | Não | Input não mudará |
| Organization not found | Não | Erro de configuração |
| Quota exceeded | Não | Requer ação humana |
| LLM rate limit | Sim | Backoff resolve |
| LLM timeout | Sim | Transiente |
| DB connection lost | Sim | Infraestrutura |
| Content item not found | Não | Dado não existe |

### 11.6 LLM retry interno

Dentro de um agente LLM, antes de propagar falha:

1. Parse JSON falhou → retry 1x com mesma model
2. Validation falhou → retry 1x
3. Ainda falhou → tenta fallback model (se policy define)
4. Ainda falhou → propaga erro ao Runtime → BullMQ retry

---

## 12. Timeout

### 12.1 Política por camada

| Camada | Timeout default | Configurável por |
|---|---|---|
| **HTTP API** | 30s (gateway only) | infra |
| **BullMQ job** | sem timeout global | per-queue |
| **Agent** | 120s (LLM), 30s (heuristic) | AgentDefinition.policy |
| **LLM call** | 90s | ModelPolicy |
| **Workflow total** | 24h | WorkflowDefinition |
| **Approval gate** | 7 dias | WorkflowDefinition |

### 12.2 Comportamento em timeout

```mermaid
flowchart TD
    T["Timeout atingido"]
    T --> A{"Camada?"}
    A -->|HTTP| R202["API já retornou 202<br/>não afeta client"]
    A -->|Agent| F["Agent falha<br/>step → failed"]
    A -->|Workflow| WF["Workflow pausa<br/>execution → failed"]
    A -->|Gate| G["Gate expira<br/>step → skipped"]
    F --> RETRY{"Retry policy?"}
    RETRY -->|sim| R["BullMQ retry"]
    RETRY -->|não| DLQ["Dead letter"]
```

### 12.3 Timeout e API 202

A API retorna 202 **imediatamente** após enfileirar. Timeout de agente **nunca** causa timeout HTTP para o client. O client consulta `GET /executions/{id}` para status final.

---

## 13. Idempotência

### 13.1 Princípio

Operações de execução devem ser **seguras para retry** sem efeitos colaterais duplicados.

### 13.2 Mecanismos

| Mecanismo | Escopo | Como |
|---|---|---|
| **Idempotency-Key header** | API requests | Client envia `Idempotency-Key`; API retorna mesma Execution se key já existe |
| **Content hash dedup** | Ingestão | `collect.deduplicate` ignora conteúdo já ingerido |
| **Processing version** | Knowledge | `{version}-{timestamp}` para force; version fixa para skip |
| **Execution immutability** | Retry | Nova Execution, nunca altera original |
| **Job dedup (BullMQ)** | Fila | `jobId = executionId` previne double enqueue |

### 13.3 Idempotency-Key flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB

    Client->>API: POST /knowledge/extract<br/>Idempotency-Key: abc-123
    API->>DB: find execution by idempotencyKey
    alt key exists
        DB-->>API: existing executionId
        API-->>Client: 202 { executionId, status, deduplicated: true }
    else key new
        API->>DB: create execution (idempotencyKey: abc-123)
        API-->>Client: 202 { executionId, status: queued }
    end
```

### 13.4 Knowledge extraction idempotency

```
Sem force:
  findLatestCompleted(org, contentItem, processingVersion)
  → se exists: return { skipped: true } (não chama LLM)

Com force=true:
  processingVersion = "{version}-{timestamp}"
  → sempre nova extração
  → nova row em EditorialKnowledge
```

---

## 14. Observabilidade

### 14.1 Pilares

| Pilar | Ferramenta | Escopo |
|---|---|---|
| **Logs** | Structured logging (Pino) | Todos os processos |
| **Traces** | OpenTelemetry | Request → enqueue → worker → agent → LLM |
| **Metrics** | OTel metrics + Prometheus | Latência, custo, throughput, errors |
| **Audit** | Execution + Artifacts (DB) | Compliance editorial |

### 14.2 Correlation IDs

Todo trabalho carrega identificadores de correlação:

```
traceId        → OpenTelemetry trace (cross-service)
executionId    → unidade de trabalho
stepId         → step dentro da execution
organizationId → tenant
agentId        → agente executado
```

Propagação: API cria `traceId` → job payload → worker → Runtime → LLM Gateway → logs.

### 14.3 Diagrama de observabilidade

```mermaid
flowchart LR
    subgraph Producers
        API
        WRK["Workers"]
        RT["Agent Runtime"]
    end

    subgraph Pipeline
        LOG["Structured Logs<br/>(Pino → stdout)"]
        TRACE["OpenTelemetry<br/>(traces)"]
        METRIC["Metrics<br/>(Prometheus)"]
        AUDIT["Execution Artifacts<br/>(PostgreSQL)"]
    end

    subgraph Consumers
        DASH["Dashboards<br/>(Grafana)"]
        ALERT["Alerting"]
        ADMIN["Admin UI<br/>(execution viewer)"]
    end

    API & WRK & RT --> LOG & TRACE & METRIC & AUDIT
    LOG & TRACE & METRIC --> DASH & ALERT
    AUDIT --> ADMIN
```

---

## 15. Logs

### 15.1 Formato

Todos os logs são **estruturados JSON** (não texto livre):

```json
{
  "level": "info",
  "time": "2026-06-28T12:00:00.000Z",
  "msg": "Knowledge Extraction Finished",
  "executionId": "uuid",
  "organizationId": "uuid",
  "agentId": "knowledge.extractor.v1",
  "contentItemId": "uuid",
  "processingTimeMs": 12500,
  "tokens": 3200,
  "traceId": "abc-def"
}
```

### 15.2 Níveis por evento

| Evento | Level | Campos obrigatórios |
|---|---|---|
| Execution created | info | executionId, agentId, trigger |
| Execution queued | info | executionId, queueName, jobId |
| Step started | info | executionId, stepId, agentId |
| Step completed | info | executionId, stepId, durationMs |
| Step failed | error | executionId, stepId, error |
| LLM call | debug | provider, model, tokens, cost |
| Gate waiting | info | executionId, gateType |
| Gate resolved | info | executionId, approved, approvedBy |

### 15.3 Regras

- Logs **nunca** contêm prompts completos em produção (vão para ExecutionArtifacts)
- Logs **nunca** contêm API keys ou credentials
- `organizationId` presente em todo log de negócio
- Logs de worker incluem `jobId` e `queueName`

---

## 16. Eventos

### 16.1 Domain Events (conceitual)

Além de logs e artifacts, a plataforma emite **eventos de domínio** para desacoplamento interno (ADR-013: in-process na Fase 0–2).

| Evento | Emitido por | Consumidores potenciais |
|---|---|---|
| `content.ingested` | collect.persist-content-item | Auto-trigger knowledge extraction |
| `knowledge.extracted` | knowledge.persist-staging | Auto-trigger identity resolution |
| `knowledge.linked` | knowledge.link-edge | Intelligence scoring |
| `execution.completed` | execution.markCompleted | Webhooks, analytics |
| `execution.failed` | execution.markFailed | Alerting, retry logic |
| `gate.approval.required` | workflow.gate-approval | Notification UI |
| `publication.completed` | distribution.track-delivery | Learning capture |

### 16.2 Fluxo event-driven (alvo)

```mermaid
flowchart LR
  CI["content.ingested"] --> KE["enqueue knowledge extraction"]
  KS["knowledge.extracted"] --> IR["enqueue identity resolution"]
  KL["knowledge.linked"] --> IS["enqueue intelligence scoring"]
  PC["publication.completed"] --> LM["learning.capture-metrics"]
  LM --> FI["learning.feedback-to-intelligence"]
  FI --> IS
```

Eventos são **in-process** na Fase 0–2 (EventEmitter ou equivalente). Migração para Redis Streams ou message broker na Fase 2+ se necessário.

### 16.3 Eventos vs Execution Artifacts

| Aspecto | Domain Event | Execution Artifact |
|---|---|---|
| **Propósito** | Desacoplar componentes | Auditar execução |
| **Retenção** | Efêmero (processado e descartado) | Persistente (compliance) |
| **Payload** | Mínimo (IDs + tipo) | Completo (prompts, outputs) |
| **Consumidor** | Outros módulos/agents | Humanos, compliance |

---

## 17. Escalabilidade

### 17.1 Dimensões de escala

| Dimensão | Estratégia |
|---|---|
| **Tenants** | Row-level isolation; horizontal DB scaling; RLS |
| **Agents** | Agent Registry O(1) lookup; stateless Runtime |
| **Executions** | Partition by organizationId + createdAt; archival |
| **Workers** | Horizontal scaling (competing consumers) |
| **LLM calls** | Queue-based rate limiting; quota per tenant |
| **Storage** | Object storage (S3/R2) para artifacts grandes |

### 17.2 Scaling workers

```mermaid
flowchart TB
    REDIS["Redis (BullMQ)"]
    W1["Worker Instance 1<br/>concurrency: 2"]
    W2["Worker Instance 2<br/>concurrency: 2"]
    W3["Worker Instance N<br/>concurrency: 2"]

    REDIS --> W1 & W2 & W3
```

- Cada worker instance é **stateless**
- BullMQ garante que cada job é processado por **exatamente um** consumer
- Adicionar workers = aumentar throughput linearmente (até limite de Redis/DB/LLM)

### 17.3 Bottlenecks conhecidos

| Bottleneck | Mitigação |
|---|---|
| LLM rate limits | Queue + backoff + multi-provider fallback |
| PostgreSQL writes | Batch artifacts; async writes onde possível |
| Redis single-node | Redis Cluster na Fase 2 |
| Knowledge graph queries | Indexes + materialized views + pgvector |

### 17.4 Limites por tenant (quota)

```
quota.check antes de:
  - enqueue de job LLM
  - collect batch > N items
  - workflow com > M steps

quota.consume após:
  - execução LLM completada (tokens)
  - collect completado (items)
  - storage write (bytes)
```

---

## 18. Paralelismo

### 18.1 Níveis de paralelismo

| Nível | Mecanismo | Exemplo |
|---|---|---|
| **Worker concurrency** | BullMQ `concurrency: N` | 2 jobs simultâneos por worker |
| **Multi-worker** | N instâncias de worker | 3 workers × 2 = 6 jobs paralelos |
| **Workflow parallel step** | `type: parallel` no workflow | Extrair knowledge de 10 items simultaneamente |
| **Multi-queue** | Filas independentes | collect e knowledge rodam em paralelo |

### 18.2 Workflow parallel step

```yaml
# Conceitual
- id: extract-all
  type: parallel
  steps:
    - id: extract-1
      type: agent
      agent: knowledge.extractor.v1
      input: { contentItemId: "{{items[0]}}" }
    - id: extract-2
      type: agent
      agent: knowledge.extractor.v1
      input: { contentItemId: "{{items[1]}}" }
  join: all  # all | any | N
```

```mermaid
flowchart TB
    PAR["parallel step: extract-all"]
    E1["extract item 1"]
    E2["extract item 2"]
    E3["extract item N"]
    JOIN["join: all"]

    PAR --> E1 & E2 & E3
    E1 & E2 & E3 --> JOIN
```

Cada sub-step cria seu próprio ExecutionStep. Falha em um sub-step pode ser isolada (`join: any`) ou bloquear (`join: all`).

### 18.3 Limites de paralelismo

| Limite | Valor | Motivo |
|---|---|---|
| Worker concurrency per queue | 2 (default) | Proteger LLM rate limits |
| Parallel steps per workflow | 10 (default) | Evitar explosion de jobs |
| Max concurrent executions per org | quota-based | Fairness multi-tenant |

---

## 19. Modos de execução

### 19.1 Comparativo

| Modo | Invoker | Sync/Async | Cria Execution? | Enfileira? | Usa Runtime? |
|---|---|---|---|---|---|
| **API async** | HTTP client | Async (202) | Sim | Sim | Worker → Runtime |
| **CLI sync** | Terminal | Sync | Opcional | Não | Direto → Runtime |
| **CLI async** | Terminal | Async | Sim | Sim | Worker → Runtime |
| **n8n webhook** | n8n flow | Async (202) | Sim | Sim | Worker → Runtime |
| **Cron** | BullMQ repeatable | Async | Sim | Sim | Worker → Runtime |
| **Workflow trigger** | API ou cron | Async | Sim | Sim (workflow queue) | Workflow Engine → Runtime |
| **Domain event** | In-process | Async | Sim | Sim | Worker → Runtime |

### 19.2 Execução local (desenvolvimento)

```mermaid
flowchart TB
    subgraph DevMachine["Developer Machine"]
        API["pnpm dev<br/>(API :3000)"]
        WRK["pnpm --filter workers dev<br/>(Workers :3001)"]
        CLI["pnpm agent:collector<br/>(CLI sync)"]
        REDIS["Docker: Redis"]
        PG["Docker: PostgreSQL"]
    end

    API --> REDIS
    WRK --> REDIS
    API --> PG
    WRK --> PG
    CLI -->|"direct Runtime"| PG
```

**Local async flow:**
1. `docker compose up` (Postgres + Redis)
2. `pnpm dev` (API + Workers via Turbo)
3. `curl POST /knowledge/extract` → 202
4. Worker consome fila → Runtime executa → DB atualizado
5. `curl GET /executions/{id}` → status

**Local sync flow (CLI):**
1. `pnpm agent:collector -- --limit=5`
2. CLI bootstraps NestJS context
3. Runtime executa diretamente (sem fila)
4. Output no terminal

### 19.3 Execução via API

```mermaid
sequenceDiagram
    participant Client as Client / Frontend
    participant API
    participant Redis as BullMQ
    participant Worker
    participant RT as Agent Runtime

    Client->>API: POST /api/v1/knowledge/extract
    API-->>Client: 202 { executionId }

    Redis->>Worker: job dequeued
    Worker->>RT: execute(agentId, input, context)
    RT-->>Worker: output
    Worker->>Worker: execution.markCompleted

    Client->>API: GET /api/v1/executions/{id}
    API-->>Client: { status: "completed", output }
```

**Contrato client:**
1. Enviar POST → receber `executionId`
2. Poll `GET /executions/{id}` até `status ∈ { completed, failed }`
3. Opcional: webhook callback (futuro) em vez de polling

### 19.4 Execução via CLI

```bash
# Sync — agente roda no terminal (sem fila)
pnpm agent:collector -- --source=formula1 --limit=5

# Async — enfileira e retorna executionId (futuro)
pnpm agent:run -- --agent=knowledge.extractor.v1 \
  --input='{"contentItemId":"uuid"}' \
  --wait
```

CLI sync usa o **mesmo Agent Runtime** que workers — garantia de comportamento idêntico.

```mermaid
flowchart LR
    CLI["CLI"] -->|"sync"| RT["Agent Runtime"]
  API["API"] -->|"async"| BMQ["BullMQ"] --> WRK["Worker"] --> RT
```

### 19.5 Execução via n8n

n8n é **adapter periférico** (ADR-006). Nunca orquestra workflows core.

```mermaid
sequenceDiagram
    participant N8N as n8n Flow
    participant API as BAOS API Gateway
    participant Redis as BullMQ
    participant Worker

    N8N->>API: POST /webhooks/n8n/{orgId}/{flowId}<br/>X-BAOS-Signature: hmac
    API->>API: validate HMAC
    API->>API: map flowId → agentId or workflowSlug
    API-->>N8N: 202 { executionId }

    Note over N8N: n8n flow ends<br/>(stateless from BAOS perspective)

    Redis->>Worker: job dequeued
    Worker->>Worker: normal execution flow
```

**Regras n8n:**

| Permitido | Proibido |
|---|---|
| Trigger BAOS agent/workflow via webhook | Orquestrar pipeline editorial core |
| Receber callback de BAOS para trigger | Persistir estado de negócio |
| Scraping ad-hoc sem adapter nativo | Lógica de knowledge extraction |
| Integrar canal sem adapter | Decisões editoriais |
| Notificar Slack/email | Substituir Workflow Engine |

**Contrato bidirecional:**

```
n8n → BAOS:  POST /webhooks/n8n/{orgId}/{flowId}
BAOS → n8n:  POST {n8nWebhookUrl} (trigger external flow)
```

---

## 20. Diagrama completo: end-to-end

```mermaid
flowchart TB
    subgraph Invocation
        C1["Client / CLI / n8n / Cron"]
    end

    subgraph API_GW["API Gateway"]
        VAL["Validate + Auth"]
        EC["execution.create"]
        ENQ["execution.enqueue"]
        RESP["202 Accepted"]
    end

    subgraph Redis
        Q1["collect queue"]
        Q2["knowledge queue"]
        Q3["workflow queue"]
    end

    subgraph WorkerPool["Worker Pool"]
        W1["Collect Consumer"]
        W2["Knowledge Consumer"]
        W3["Workflow Consumer"]
        WE["Workflow Engine"]
        RT["Agent Runtime"]
    end

    subgraph Registries
        AGR["Agent Registry"]
        CR["Capability Registry"]
    end

    subgraph Execution
        CAPS["Capabilities"]
        LLM["LLM Gateway"]
    end

    subgraph Persistence
        EX["Execution"]
        ST["ExecutionStep"]
        AR["ExecutionArtifact"]
    end

    C1 --> VAL --> EC --> ENQ --> RESP
    ENQ --> Q1 & Q2 & Q3
    Q1 --> W1 --> RT
    Q2 --> W2 --> RT
    Q3 --> W3 --> WE --> RT
    RT --> AGR --> CR --> CAPS
    CAPS --> LLM
    RT --> EX & ST & AR
    WE --> ST
```

---

## 21. Decisões arquiteturais relacionadas

| ADR | Decisão | Impacto na execução |
|---|---|---|
| [ADR-005](../architecture/11-decisoes-tecnicas.md) | BullMQ como orquestrador core | Filas, workers, retry |
| [ADR-006](../architecture/11-decisoes-tecnicas.md) | n8n como adapter periférico | Webhook invocation only |
| [ADR-013](../architecture/11-decisoes-tecnicas.md) | Domain events in-process | Eventos §16 |
| [ADR-016](../architecture/11-decisoes-tecnicas.md) | RunEvents como audit trail | Execution Artifacts §10 |
| [ADR-020](../architecture/11-decisoes-tecnicas.md) | API/Worker separation | Planes §1 |
| [ADR-022](../architecture/11-decisoes-tecnicas.md) | OpenTelemetry + structured logging | Observabilidade §14 |

---

## 22. Anti-patterns proibidos

| Anti-pattern | Motivo | Alternativa |
|---|---|---|
| LLM call na thread HTTP | Timeout, não escala | Enqueue → worker |
| Agent chama agent diretamente | Sem audit, sem retry | Workflow step |
| n8n orquestra pipeline core | Não versionável, multi-tenant frágil | Workflow Engine |
| Retry sem idempotency | Duplicação de dados | Idempotency-Key + dedup |
| Execution sem artifacts | Sem auditoria | Sempre registrar prompts/costs |
| Worker expõe HTTP público | Security, coupling | API Gateway only |
| Prompt hardcoded no handler | Não versionável | Prompt Registry |
| Skip Execution em CLI sync | Sem audit trail | Opcional: criar Execution mesmo em sync |

---

## 23. Glossário de execução

| Termo | Definição |
|---|---|
| **Execution** | Unidade auditável de trabalho (1 agent ou 1 workflow) |
| **ExecutionStep** | Um agente ou gate dentro de uma Execution |
| **ExecutionArtifact** | Output intermediário persistido (prompt, response, cost) |
| **Agent Runtime** | Executor único de agentes com validação I/O |
| **Workflow Engine** | Orquestrador determinístico de steps |
| **Agent Registry** | Catálogo de definições de agentes |
| **Capability Registry** | Catálogo de capabilities atômicas (RFC-002) |
| **Worker** | Processo que consome filas e executa |
| **BullMQ** | Transporte de jobs async via Redis |
| **Job** | Mensagem na fila representando um trabalho |
| **Gate** | Step que pausa workflow até condição externa |
| **Idempotency-Key** | Header HTTP para deduplicação de requests |
| **Dead Letter** | Job que esgotou retries |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-28 | Modelo de execução inicial |

---

## Documentos relacionados

- [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md)
- [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md)
- [07 — Agentes](../architecture/07-agentes.md)
- [ADR-005 — BullMQ](../architecture/11-decisoes-tecnicas.md)
- [PRD-004A — Architecture Review](../architecture/PRD-004A-architecture-review.md)
