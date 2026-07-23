# RFC-004 — Data Model

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-28 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Arquitetos, backend engineers, data engineers, product engineers |
| **Relacionado** | [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md), [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md), [RFC-003 — Execution Model](./RFC-003-Execution-Model.md), [12 — Modelo de Dados](../architecture/12-modelo-de-dados.md) |

---

## Resumo

Este documento define o **modelo conceitual completo** da plataforma BAOS Studio — as entidades de domínio, suas responsabilidades, relações, ciclos de vida e limites entre bounded contexts.

Não descreve implementação (schema Prisma, migrations, código). Descreve **o que existe no mundo da plataforma**, **quem pode ler e escrever cada entidade**, e **como o conhecimento flui** da percepção do mundo até a memória editorial acumulada.

**Princípio fundamental:**

> Conhecimento é permanente e estruturado. Decisão editorial é transitória e auditável. Publicação é ação no mundo. Memória editorial fecha o ciclo.

---

## 1. Visão macro — pipeline de dados

### 1.1 Cadeia oficial de transformação

```
Organization
      ↓
Knowledge Sources
      ↓
Raw Content
      ↓
Content Items
      ↓
Editorial Knowledge (staging)
      ↓
Canonical Entities
      ↓
Knowledge Graph
      ↓
Context Builder (read model)
      ↓
Editorial Director
      ↓
Content Planner
      ↓
Creative Assets
      ↓
Publishing
      ↓
Editorial Memory
      ↓
(feedback → Intelligence → Editorial Director)
```

Cada seta representa uma **transformação de domínio** executada por **agentes** dentro de **workflows**, conforme [RFC-003](./RFC-003-Execution-Model.md).

### 1.2 Diagrama de fluxo de dados

```mermaid
flowchart TB
    subgraph ORG_CTX["Organization Context"]
        ORG["Organization"]
        DP["Domain Profile"]
        KS["Knowledge Sources"]
    end

    subgraph ING_CTX["Ingestion Context"]
        RC["Raw Content"]
        CI["Content Items"]
    end

    subgraph KNW_CTX["Knowledge Context"]
        EK["Editorial Knowledge<br/>(staging)"]
        CE["Canonical Entities"]
        KG["Knowledge Graph<br/>(Nodes, Edges, Evidence)"]
    end

    subgraph INT_CTX["Intelligence Context"]
        TC["Trend Candidates"]
        LS["Learning Signals"]
    end

    subgraph CTX["Context (read model)"]
        CB["Context Builder<br/>→ EditorialContext"]
    end

    subgraph EDT_CTX["Editorial Context"]
        ED["Editorial Director<br/>→ Topic Selection"]
        CP["Content Planner<br/>→ Content Brief / Draft"]
    end

    subgraph CRT_CTX["Creative Context"]
        CA["Creative Assets"]
    end

    subgraph DIST_CTX["Distribution Context"]
        PUB["Publishing"]
    end

    subgraph MEM_CTX["Editorial Memory Context"]
        EM["Editorial Memory"]
    end

    ORG --> DP --> KS
    KS --> RC --> CI
    CI --> EK --> CE --> KG
    KG --> CB
    EM --> CB
    CB --> ED --> CP
    CP --> CA --> PUB --> EM
    KG --> INT_CTX
    EM --> LS --> INT_CTX
    INT_CTX --> ED
    PUB --> LS
```

### 1.3 Camadas de mutabilidade

| Camada | Mutabilidade | Quem escreve | Quem lê |
|---|---|---|---|
| **Raw Content** | Imutável | Collector | Audit only |
| **Content Item** | Imutável (original) | Ingestion Pipeline | Knowledge agents |
| **Editorial Knowledge** | Imutável por versão | Knowledge Extraction | Linking Agent only |
| **Canonical Entity** | Evolutivo (aliases, merge) | Identity Resolution | Todos downstream |
| **Knowledge Graph** | Append-only (evidência) | Knowledge Linking | Editorial, Intelligence |
| **EditorialContext** | Efêmero (por execução) | Context Builder | Editorial agents |
| **Content Brief / Draft** | Versionado | Editorial agents | Creative, Distribution |
| **Creative Assets** | Imutável por versão | Creative agents | Distribution |
| **Publication** | State machine | Publishing Agent | Analytics, Memory |
| **Editorial Memory** | Append-only | Publishing, Learning | Editorial, Intelligence |

---

## 2. Bounded contexts e limites de domínio

### 2.1 Mapa de contextos

```mermaid
graph TB
    subgraph BC1["Tenant / Organization"]
        O[Organization]
    end

    subgraph BC2["Domain Config"]
        DP[Domain Profile]
        KS[Knowledge Sources]
        CH[Channel Configs]
        PER[Personas / Brands]
    end

    subgraph BC3["Ingestion"]
        RC[Raw Content]
        CI[Content Items]
    end

    subgraph BC4["Knowledge"]
        EK[Editorial Knowledge]
        CE[Canonical Entities]
        KG[Knowledge Graph]
    end

    subgraph BC5["Intelligence"]
        TC[Trend Candidates]
        LS[Learning Signals]
    end

    subgraph BC6["Editorial"]
        BR[Content Briefs]
        DR[Content Drafts]
        AP[Approvals]
    end

    subgraph BC7["Creative"]
        VA[Creative Assets]
        VT[Visual Templates]
    end

    subgraph BC8["Distribution"]
        PUB[Publications]
        DA[Delivery Attempts]
    end

    subgraph BC9["Editorial Memory"]
        EM[Editorial Memory]
    end

    subgraph BC10["Execution"]
        EX[Executions]
    end

    O --> DP
    DP --> KS & CH & PER
    KS --> RC --> CI
    CI --> EK --> CE --> KG
    KG -.->|read| BC5
    KG -.->|read| BC6
    EM -.->|read| BC5 & BC6
    BR --> DR --> VA --> PUB
    PUB --> EM
    PUB --> LS
```

### 2.2 Regras de fronteira

| Regra | Descrição |
|---|---|
| **R1 — Tenant ownership** | Toda entidade de negócio pertence a uma `Organization` via `organizationId` |
| **R2 — Sem FK cross-context** | Contextos referenciam-se por UUID, não por foreign key de schema |
| **R3 — Staging isolado** | `EditorialKnowledge` nunca é lido por agentes editoriais |
| **R4 — Grafo canônico** | Agentes downstream leem apenas `Knowledge Graph` + `Editorial Memory` |
| **R5 — Evidência obrigatória** | Toda aresta no grafo possui `Evidence` rastreável |
| **R6 — Original intacto** | `Content Item` nunca é alterado por agentes de conhecimento |
| **R7 — Decisão separada** | Briefs e drafts são entidades distintas do conhecimento |
| **R8 — Publicação é ação** | `Publication` é o único ponto de efeito no mundo externo |
| **R9 — Memória append-only** | `Editorial Memory` nunca reescreve histórico |
| **R10 — Execution transversal** | `Execution` audita qualquer transformação, sem ser dono de domínio |

### 2.3 Matriz de dependência entre contextos

| Contexto | Depende de | Alimenta | Pode ler diretamente |
|---|---|---|---|
| **Organization** | — | Todos | — |
| **Domain Config** | Organization | Ingestion, Editorial, Creative, Distribution | Organization |
| **Ingestion** | Domain Config | Knowledge | Domain Config |
| **Knowledge** | Ingestion, Domain Config | Intelligence, Editorial (via Context) | Ingestion, Domain Config |
| **Intelligence** | Knowledge, Editorial Memory | Editorial | Knowledge Graph, Editorial Memory |
| **Editorial** | Knowledge (via Context), Intelligence, Domain Config | Creative, Distribution | Context Builder output |
| **Creative** | Editorial, Domain Config | Distribution | Content Briefs, Drafts |
| **Distribution** | Editorial, Creative, Domain Config | Editorial Memory, Learning | Drafts, Assets, Channel Config |
| **Editorial Memory** | Distribution, Learning | Intelligence, Editorial | — (escrita controlada) |
| **Execution** | Organization | Todos (audit) | Metadados de qualquer contexto |

### 2.4 Anti-patterns de fronteira

| Anti-pattern | Violação | Correto |
|---|---|---|
| Editorial Director lê `EditorialKnowledge` | R3 | Context Builder → Knowledge Graph |
| Knowledge agent sugere formato de post | R7 | Apenas facts, entities, relationships |
| Publishing altera `Content Item` | R6 | Publica `ContentDraft` derivado |
| Intelligence escreve no grafo | R4 | Produz `TrendCandidate` (sinais) |
| Analytics reescreve facts históricos | R9 | Produz `LearningSignal` |
| n8n persiste estado de negócio | R8 | BAOS é source of truth |

---

## 3. Ciclo de vida do conhecimento

### 3.1 Visão completa

```mermaid
stateDiagram-v2
    [*] --> Perceive: Knowledge Source ativa
    Perceive --> Ingest: Collector fetch
    Ingest --> Normalize: Pipeline normaliza
    Normalize --> Extract: Knowledge Extraction
    Extract --> Stage: EditorialKnowledge persistido
    Stage --> Resolve: Identity Resolution
    Resolve --> Link: Knowledge Linking
    Link --> Graph: Knowledge Graph atualizado
    Graph --> Context: Context Builder monta pacote
    Context --> Decide: Editorial Director seleciona pauta
    Decide --> Plan: Content Planner gera brief/draft
    Plan --> Create: Creative produz assets
    Create --> Publish: Publishing entrega
    Publish --> Remember: Editorial Memory registra
    Remember --> Learn: Analytics captura métricas
    Learn --> Graph: Intelligence retroalimenta
    Learn --> Decide: Sinais para próximo ciclo
    Graph --> Context: Novo ciclo de decisão
```

### 3.2 Fases do ciclo

| Fase | Entidades envolvidas | Pergunta respondida |
|---|---|---|
| **Percepção** | Knowledge Sources → Raw Content | O que o mundo produziu? |
| **Normalização** | Raw Content → Content Items | O que podemos processar? |
| **Aprendizado** | Content Items → Editorial Knowledge → Graph | O que sabemos? |
| **Compreensão** | Knowledge Graph → Trend Candidates | O que importa agora? |
| **Decisão** | Context → Editorial Director | O que publicar? |
| **Planejamento** | Content Planner → Brief/Draft | Como contar a história? |
| **Criação** | Creative Assets | Como apresentar visualmente? |
| **Ação** | Publishing | O que entregamos ao mundo? |
| **Reflexão** | Editorial Memory → Learning Signals | O que funcionou? |

### 3.3 Separação aprender / decidir / criar / agir

```mermaid
flowchart LR
    subgraph Learn["APRENDER"]
        CI["Content Items"]
        KG["Knowledge Graph"]
    end

    subgraph Understand["COMPREENDER"]
        TC["Trend Candidates"]
    end

    subgraph Decide["DECIDIR"]
        ED["Editorial Director"]
        BR["Content Brief"]
    end

    subgraph Create["CRIAR"]
        DR["Content Draft"]
        CA["Creative Assets"]
    end

    subgraph Act["AGIR"]
        PUB["Publishing"]
    end

    subgraph Reflect["REFLETIR"]
        EM["Editorial Memory"]
    end

    CI --> KG --> TC --> ED --> BR --> DR --> CA --> PUB --> EM
    EM -.->|feedback| TC
    EM -.->|feedback| ED
```

---

## 4. Entidades — documentação completa

Cada entidade segue o mesmo template:

- **Objetivo** — por que existe
- **Responsabilidade** — o que faz e o que não faz
- **Relações** — com quem se conecta
- **Ciclo de vida** — estados e transições
- **Dono do domínio** — bounded context
- **Agentes produtores** — quem escreve
- **Agentes consumidores** — quem lê

---

### 4.1 Organization

#### Objetivo

Representar a **unidade raiz de isolamento** da plataforma — uma empresa de mídia, grupo editorial ou cliente SaaS.

#### Responsabilidade

- Delimitar escopo de todos os dados (`organizationId`)
- Ser âncora de configuração (Domain Profile, quotas, workflows)
- Garantir isolamento multi-tenant
- **Não** contém lógica de negócio editorial

#### Relações

```mermaid
erDiagram
    ORGANIZATION ||--|| DOMAIN_PROFILE : has
    ORGANIZATION ||--o{ KNOWLEDGE_SOURCE : configures
    ORGANIZATION ||--o{ CONTENT_ITEM : owns
    ORGANIZATION ||--o{ CANONICAL_ENTITY : owns
    ORGANIZATION ||--o{ KNOWLEDGE_NODE : owns
    ORGANIZATION ||--o{ CONTENT_DRAFT : owns
    ORGANIZATION ||--o{ PUBLICATION : owns
    ORGANIZATION ||--o{ EDITORIAL_MEMORY : owns
    ORGANIZATION ||--o{ EXECUTION : audits
```

| Relação | Cardinalidade | Direção |
|---|---|---|
| Organization → Domain Profile | 1:1 (ativa) | possui |
| Organization → Knowledge Sources | 1:N | configura |
| Organization → todas entidades de negócio | 1:N | ownership |

#### Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> provisioning: signup / seed
    provisioning --> active: config completa
    active --> suspended: quota / billing / admin
    suspended --> active: reativação
    active --> archived: churn
    archived --> [*]
```

| Estado | Descrição |
|---|---|
| `provisioning` | Organização criada, Domain Profile pendente |
| `active` | Operacional |
| `suspended` | Bloqueada (quota, billing, compliance) |
| `archived` | Dados preservados, sem execução |

#### Dono do domínio

**Tenant Context** — IAM + Organization management

#### Agentes produtores

| Agente | Ação |
|---|---|
| — (plataforma / admin) | Criação e provisionamento |
| `org.admin.v1` (futuro) | Configuração de tenant |

#### Agentes consumidores

Todos os agentes — `organizationId` é obrigatório em todo `AgentRunContext`.

---

### 4.2 Knowledge Sources

#### Objetivo

Definir **de onde** a organização percebe o mundo — fontes externas de conteúdo configuráveis por tenant.

#### Responsabilidade

- Declarar endpoints, tipos e schedules de coleta (RSS, API, scraping, manual)
- Referenciar credenciais e políticas de fetch
- Habilitar/desabilitar fontes individualmente
- **Não** armazena conteúdo — apenas configuração

Também referido como **Source Config** no modelo físico.

#### Relações

```mermaid
erDiagram
    ORGANIZATION ||--o{ KNOWLEDGE_SOURCE : owns
    DOMAIN_PROFILE ||--o{ KNOWLEDGE_SOURCE : defines
    KNOWLEDGE_SOURCE ||--o{ RAW_CONTENT : produces
    KNOWLEDGE_SOURCE ||--o| SOURCE_CURSOR : tracks
```

| Relação | Descrição |
|---|---|
| Domain Profile → Knowledge Sources | Profile define fontes do nicho |
| Knowledge Source → Raw Content | Cada fetch produz N raw contents |
| Knowledge Source → Source Cursor | Estado de paginação/offset |

#### Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> draft: configuração inicial
    draft --> enabled: validação OK
    enabled --> disabled: operador desativa
    disabled --> enabled: reativação
    enabled --> deprecated: fonte substituída
    deprecated --> [*]
```

#### Dono do domínio

**Domain Config Context**

#### Agentes produtores

| Agente | Capability | Ação |
|---|---|---|
| — (admin / onboarding) | `domain-profile.save` | CRUD de sources |
| `collect.*.v1` | `collect.fetch-source` | Consome config para fetch |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `collect.formula1.v1` | Lê source config para scraping |
| `collect.rss.v1` (futuro) | Lê feed URL e schedule |
| Workflow Engine (cron) | Dispara collect por schedule |

---

### 4.3 Raw Content

#### Objetivo

Preservar o **payload exatamente como recebido** da fonte externa — camada de audit trail imutável.

#### Responsabilidade

- Armazenar HTML, JSON, XML ou texto bruto sem transformação
- Registrar URL, headers, timestamp de fetch, hash de conteúdo
- Servir como prova de origem para evidências futuras
- **Não** é lido por agentes editoriais — apenas audit e reprocessamento

#### Relações

```mermaid
erDiagram
    KNOWLEDGE_SOURCE ||--o{ RAW_CONTENT : fetches
    ORGANIZATION ||--o{ RAW_CONTENT : owns
    RAW_CONTENT ||--o| CONTENT_ITEM : normalizes_to
    RAW_CONTENT ||--o{ EDITORIAL_KNOWLEDGE : sources
    RAW_CONTENT ||--o{ EVIDENCE : proves
```

| Relação | Descrição |
|---|---|
| Raw Content → Content Item | 1:1 após normalização |
| Raw Content → Editorial Knowledge | Referência de origem |
| Raw Content → Evidence | Prova no grafo |

#### Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> pending: fetch recebido
    pending --> stored: persist-raw
    stored --> normalized: pipeline processou
    stored --> duplicate: dedup detectou
    stored --> failed: normalização falhou
    normalized --> [*]
    duplicate --> [*]
    failed --> [*]
```

| Estado | Descrição |
|---|---|
| `pending` | Recebido, não persistido |
| `stored` | Persistido imutavelmente |
| `normalized` | Content Item criado |
| `duplicate` | Hash/URL já existente — descartado |
| `failed` | Normalização falhou |

#### Dono do domínio

**Ingestion Context**

#### Agentes produtores

| Agente | Capability |
|---|---|
| `collect.formula1.v1` | `collect.fetch-source` → `collect.persist-raw` |
| `collect.rss.v1` (futuro) | `collect.fetch-source` → `collect.persist-raw` |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| Ingestion Pipeline | Input para `collect.normalize-content` |
| Knowledge Linking Agent | Referência em `knowledge.attach-evidence` |
| Operador / audit | Reprocessamento manual |

---

### 4.4 Content Items

#### Objetivo

Representar conteúdo **normalizado e estruturado** pronto para processamento por agentes de conhecimento.

#### Responsabilidade

- Armazenar title, summary, body, contentType, tags, publishedAt
- Manter referência ao Raw Content de origem
- Ser a unidade de input para Knowledge Extraction
- **Nunca** ser alterado por agentes — camadas derivadas são separadas

#### Relações

```mermaid
erDiagram
    RAW_CONTENT ||--|| CONTENT_ITEM : derives_from
    ORGANIZATION ||--o{ CONTENT_ITEM : owns
    CONTENT_ITEM ||--o{ EDITORIAL_KNOWLEDGE : extracted_from
    CONTENT_ITEM ||--o{ EVIDENCE : supports
    CONTENT_ITEM ||--o{ MEDIA_ASSET : references
```

| Relação | Descrição |
|---|---|
| Content Item → Editorial Knowledge | 1:N (múltiplas versões de extração) |
| Content Item → Evidence | Fonte citada no grafo |
| Content Item → Media Asset | Imagens baixadas do conteúdo |

#### Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> created: normalize + persist
    created --> knowledge_pending: aguardando extração
    knowledge_pending --> knowledge_extracted: extração completada
    knowledge_pending --> knowledge_failed: extração falhou
    knowledge_extracted --> knowledge_stale: reprocessamento solicitado
    knowledge_stale --> knowledge_pending: force re-extract
    knowledge_extracted --> archived: retenção expirada
    archived --> [*]
```

| Estado | Descrição |
|---|---|
| `created` | Normalizado e persistido |
| `knowledge_pending` | Aguardando ou em extração |
| `knowledge_extracted` | Pelo menos uma extração completada |
| `knowledge_failed` | Extração falhou (retriável) |
| `knowledge_stale` | Versão de processamento desatualizada |
| `archived` | Fora do pipeline ativo |

#### Dono do domínio

**Ingestion Context** (escrita) — **Knowledge Context** (leitura)

#### Agentes produtores

| Agente | Capability |
|---|---|
| `collect.formula1.v1` | `collect.normalize-content` → `collect.persist-content-item` |
| Ingestion Pipeline | Normalização e persistência |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `knowledge.extractor.v1` | Input principal de extração |
| `identity.resolver.v1` | Contexto de menções |
| `knowledge.linker.v1` | Referência em evidências |
| `intelligence.detect-breaking.v1` (futuro) | Análise de recência |
| Context Builder | Referência em timeline |

---

### 4.5 Editorial Knowledge

#### Objetivo

Ser o **documento de staging** — output estruturado e imutável do LLM após extração de conhecimento de um Content Item.

#### Responsabilidade

- Armazenar facts, entities, relationships, translations e quality scores extraídos
- Versionar por `processingVersion`
- Servir como input exclusivo para Identity Resolution e Knowledge Linking
- **Nunca** ser lido por agentes editoriais, de intelligence ou creative

#### Relações

```mermaid
erDiagram
    CONTENT_ITEM ||--o{ EDITORIAL_KNOWLEDGE : yields
    RAW_CONTENT ||--o{ EDITORIAL_KNOWLEDGE : sources
    ORGANIZATION ||--o{ EDITORIAL_KNOWLEDGE : owns
    EDITORIAL_KNOWLEDGE ||--o{ CANONICAL_ENTITY : resolves_to
    EDITORIAL_KNOWLEDGE ||--o{ KNOWLEDGE_NODE : materializes
```

| Relação | Descrição |
|---|---|
| Content Item → Editorial Knowledge | 1:N por processingVersion |
| Editorial Knowledge → Canonical Entity | Menções resolvidas |
| Editorial Knowledge → Knowledge Node | Materialização no grafo |

#### Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> processing: LLM em execução
    processing --> completed: validação OK
    processing --> failed: validação ou LLM falhou
    completed --> linked: linking completado
    completed --> link_pending: aguardando linking
    link_pending --> linked: grafo atualizado
    linked --> superseded: nova versão extraída
    superseded --> [*]
    failed --> [*]
```

| Estado | Descrição |
|---|---|
| `processing` | Extração em andamento |
| `completed` | JSON validado e persistido |
| `failed` | Falha na extração |
| `link_pending` | Aguardando identity + linking |
| `linked` | Grafo atualizado a partir deste doc |
| `superseded` | Versão mais nova disponível |

#### Dono do domínio

**Knowledge Context**

#### Agentes produtores

| Agente | Capability |
|---|---|
| `knowledge.extractor.v1` | `knowledge.extract` → `knowledge.validate-extraction` → `knowledge.persist-staging` |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `identity.resolver.v1` | Resolve menções de entities |
| `knowledge.linker.v1` | Materializa nodes, edges, evidence |
| Operador / debug | Inspeção de extração |

> **Invariante:** Nenhum agente fora do Knowledge Context lê Editorial Knowledge diretamente.

---

### 4.6 Canonical Entities

#### Objetivo

Representar **identidades resolvidas e únicas** no domínio da organização — a camada de identidade antes do grafo semântico.

#### Responsabilidade

- Unificar variantes ("Hamilton", "Lewis Hamilton", "Sir Lewis Hamilton") sob um ID
- Manter aliases com confidence e proveniência
- Tipificar entidades (person, team, event, topic, organization)
- Permitir merge de duplicatas detectadas
- **Não** armazena relações semânticas — isso é Knowledge Graph

#### Relações

```mermaid
erDiagram
    ORGANIZATION ||--o{ CANONICAL_ENTITY : owns
    CANONICAL_ENTITY ||--o{ CANONICAL_ALIAS : has
    CANONICAL_ENTITY ||--o{ KNOWLEDGE_NODE : materializes
    EDITORIAL_KNOWLEDGE }o--o{ CANONICAL_ENTITY : mentions
```

| Relação | Descrição |
|---|---|
| Canonical Entity → Canonical Alias | 1:N variantes de nome |
| Canonical Entity → Knowledge Node | 1:0..1 materialização no grafo |
| Editorial Knowledge → Canonical Entity | Menções resolvidas |

#### Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> candidate: primeira menção detectada
    candidate --> active: resolução confirmada
    active --> merged: duplicata fundida em outra
    active --> deprecated: entidade obsoleta
    merged --> [*]
    deprecated --> [*]
```

| Estado | Descrição |
|---|---|
| `candidate` | Menção detectada, resolução pendente |
| `active` | Entidade canônica confirmada |
| `merged` | Fundida em outra entidade (redirect) |
| `deprecated` | Não mais relevante no domínio |

#### Dono do domínio

**Knowledge Context** (sub-domínio Identity)

#### Agentes produtores

| Agente | Capability |
|---|---|
| `identity.resolver.v1` | `identity.resolve-entity` → `identity.register-alias` |
| `identity.resolver.v1` (admin) | `identity.merge-entities` |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `knowledge.linker.v1` | Vincula node ao canonicalEntityId |
| Context Builder | Lista entidades no pacote de contexto |
| `intelligence.score-trend.v1` (futuro) | Scoring por entidade |
| `editorial.fact-checker.v1` (futuro) | Verificação de menções |

---

### 4.7 Knowledge Graph

#### Objetivo

Ser a **memória permanente e estruturada** da organização — o repositório canônico de conhecimento com relações tipadas e evidências rastreáveis.

#### Responsabilidade

O Knowledge Graph é um **agregado composto** de:

| Sub-entidade | Função |
|---|---|
| **KnowledgeNode** | Entidade, conceito, evento ou tópico materializado |
| **KnowledgeEdge** | Relação tipada entre dois nodes (predicado + confidence) |
| **Evidence** | Prova rastreável (URL, contentItemId, confidence, observedAt) |
| **KnowledgeCluster** | Agrupamento temático de nodes |

- Servir como fonte de verdade para decisões editoriais
- Garantir que toda relação possui evidência
- Acumular conhecimento cross-content ao longo do tempo
- **Não** contém opinião editorial, drafts ou decisões de publicação

#### Relações

```mermaid
erDiagram
    ORGANIZATION ||--o{ KNOWLEDGE_NODE : owns
    CANONICAL_ENTITY ||--o| KNOWLEDGE_NODE : maps_to
    KNOWLEDGE_NODE ||--o{ KNOWLEDGE_EDGE : source
    KNOWLEDGE_NODE ||--o{ KNOWLEDGE_EDGE : target
    KNOWLEDGE_EDGE ||--o{ EVIDENCE : requires
    KNOWLEDGE_NODE ||--o{ EVIDENCE : supports
    CONTENT_ITEM ||--o{ EVIDENCE : cited_by
    KNOWLEDGE_CLUSTER ||--o{ KNOWLEDGE_NODE : groups
```

#### Exemplo conceitual

```
KnowledgeNode: "Lewis Hamilton" (person)
    canonicalEntityId: uuid
    │
    ├──[DRIVES_FOR]──→ KnowledgeNode: "Ferrari" (team)
    │       Evidence:
    │         - contentItemId: uuid
    │         - sourceUrl: https://formula1.com/...
    │         - confidence: 0.92
    │         - observedAt: 2026-06-28
    │
    └──[PARTICIPATED_IN]──→ KnowledgeNode: "Monaco GP 2026" (event)
            Evidence: [...]
```

#### Ciclo de vida (por node)

```mermaid
stateDiagram-v2
    [*] --> proposed: linking detectou menção
    proposed --> active: evidence anexada
    active --> enriched: novas evidências / edges
    enriched --> active: continua acumulando
    active --> deprecated: entidade merged/obsolete
    deprecated --> [*]
```

#### Ciclo de vida (por edge)

```mermaid
stateDiagram-v2
    [*] --> proposed: relationship extraída
    proposed --> confirmed: evidence >= 1
    confirmed --> reinforced: evidence adicional
    confirmed --> disputed: evidência contraditória
    disputed --> confirmed: resolução
    disputed --> retracted: evidência invalidada
    retracted --> [*]
```

#### Dono do domínio

**Knowledge Context**

#### Agentes produtores

| Agente | Capability |
|---|---|
| `knowledge.linker.v1` | `knowledge.link-node` → `knowledge.link-edge` → `knowledge.attach-evidence` |
| `knowledge.linker.v1` | `knowledge.cluster` |
| `intelligence.cluster-topics.v1` (futuro) | `knowledge.cluster` (sugestão) |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| Context Builder | `knowledge.query-graph`, `knowledge.semantic-search` |
| `editorial.director.v1` (futuro) | Via Context Builder |
| `editorial.planner.v1` (futuro) | Fatos para brief |
| `editorial.fact-checker.v1` (futuro) | `knowledge.query-graph` |
| `intelligence.score-trend.v1` (futuro) | Scoring por grafo |
| `intelligence.detect-breaking.v1` (futuro) | Detecção de eventos |

> **Invariante:** Agentes editoriais nunca leem Editorial Knowledge. Leem Knowledge Graph via Context Builder.

---

### 4.8 Context Builder

#### Objetivo

Montar um **pacote de contexto read-only** que agrega conhecimento do grafo, memória editorial e configuração de persona — pronto para consumo por agentes de decisão e produção.

#### Responsabilidade

Context Builder **não é uma entidade persistida**. É uma **capability** (`context.build`) que produz um **read model efêmero**:

```
EditorialContext {
  facts[]           // do Knowledge Graph
  entities[]        // Canonical Entities relevantes
  relationships[]   // edges com evidence summary
  timeline[]        // eventos ordenados por recência
  editorialMemory[] // publicações e aprendizados passados
  persona?          // voz e constraints
  domainProfile?    // políticas e taxonomia
}
```

- Agregar dados de múltiplos contextos em pacote coeso
- Filtrar por topic, entityIds, contentItemIds, persona
- **Não** persiste estado — output é por execução
- **Não** toma decisões editoriais

#### Relações

```mermaid
flowchart LR
    KG["Knowledge Graph"] -->|query| CB["Context Builder"]
    EM["Editorial Memory"] -->|read| CB
    PER["Persona"] -->|resolve| CB
    DP["Domain Profile"] -->|load| CB
    CB -->|EditorialContext| ED["Editorial Director"]
    CB -->|EditorialContext| CP["Content Planner"]
    CB -->|EditorialContext| AD["Art Director"]
```

#### Ciclo de vida

Context Builder não possui ciclo de vida próprio — existe apenas durante a execução:

```
invoke → query sources → assemble → return → discard
```

#### Dono do domínio

**Knowledge Context** (capability) — consumido por **Editorial** e **Creative** contexts

#### Agentes produtores

| Agente / Capability | Papel |
|---|---|
| `context.build` (capability) | Monta EditorialContext |
| Invocado por agentes downstream | Não é agente standalone |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `editorial.director.v1` (futuro) | Contexto para seleção de pauta |
| `content.planner.v1` / `editorial.planner.v1` (futuro) | Fatos e timeline para brief |
| `art.director.v1` (futuro) | Contexto visual |
| `intelligence.classify-urgency.v1` (futuro) | Contexto para urgência |

---

### 4.9 Editorial Director

#### Objetivo

**Decidir o que publicar** — selecionar tópicos, priorizar pautas e definir ângulos editoriais com base em intelligence, conhecimento e políticas do tenant.

#### Responsabilidade

Editorial Director **não é uma entidade persistida**. É um **agente** (`editorial.director.v1`) que **produz decisões** materializadas em:

| Output | Entidade gerada |
|---|---|
| Seleção de tópicos | `TrendCandidate` (consumido) + metadata de decisão |
| Priorização | Input para Content Planner |
| Ângulo editorial | Campo em `ContentBrief` |

- Consumir Context Builder + Intelligence signals
- Aplicar políticas do Domain Profile
- Respeitar Persona constraints
- **Não** escreve texto final — isso é Content Planner / Writer
- **Não** decide formato visual — isso é Art Director
- **Não** publica — isso é Publishing Agent

#### Relações

```mermaid
flowchart TB
    CB["Context Builder<br/>(EditorialContext)"]
    TC["Trend Candidates"]
    DP["Domain Profile"]
    PER["Persona"]

    CB --> ED["Editorial Director Agent"]
    TC --> ED
    DP --> ED
    PER --> ED

    ED --> TOP["Selected Topics"]
    TOP --> CP["Content Planner"]
    ED --> EM_R["Editorial Memory<br/>(read)"]
```

#### Ciclo de vida (decisão editorial)

```mermaid
stateDiagram-v2
    [*] --> evaluating: recebe candidatos + contexto
    evaluating --> selected: tópicos escolhidos
    evaluating --> deferred: nenhum tópico adequado
    evaluating --> rejected: política bloqueou
    selected --> handed_off: encaminhado ao Content Planner
    deferred --> [*]
    rejected --> [*]
    handed_off --> [*]
```

#### Dono do domínio

**Editorial Context** (agente e outputs)

#### Agentes produtores

| Agente | Capability |
|---|---|
| `editorial.director.v1` | `editorial.select-topic` |
| `editorial.director.v1` | `intelligence.rank-candidates` (composto) |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `editorial.planner.v1` / `content.planner.v1` | Recebe tópicos selecionados |
| Workflow Engine | Orquestra step seguinte |
| Operador humano | Override via approval gate |

---

### 4.10 Content Planner

#### Objetivo

**Planejar como contar a história** — transformar decisão editorial em brief estruturado e, quando aplicável, rascunho textual inicial.

#### Responsabilidade

Content Planner é o agente (`editorial.planner.v1`) que **produz entidades editoriais**:

| Entidade produzida | Descrição |
|---|---|
| **ContentBrief** | Tópico, ângulo, fatos obrigatórios, constraints, canal alvo |
| **ContentDraft** | Título, corpo, hashtags, atribuições de fonte (quando inclui escrita) |

- Fundamentar brief em `factIds` e `evidenceIds` do Knowledge Graph
- Aplicar voz da Persona
- Definir constraints de formato por canal
- **Não** produz assets visuais
- **Não** publica

#### Relações

```mermaid
erDiagram
    CONTENT_BRIEF ||--o{ CONTENT_DRAFT : produces
    CONTENT_BRIEF }o--o{ KNOWLEDGE_NODE : references_facts
    CONTENT_BRIEF }o--|| TREND_CANDIDATE : originates_from
    CONTENT_BRIEF }o--|| PERSONA : targets
    CONTENT_DRAFT ||--o{ APPROVAL : requires
    CONTENT_DRAFT ||--o{ CREATIVE_ASSET : inspires
    CONTENT_DRAFT ||--o{ PUBLICATION : publishes
```

#### Ciclo de vida — Content Brief

```mermaid
stateDiagram-v2
    [*] --> draft: planner gera
    draft --> approved: gate humano (opcional)
    draft --> rejected: gate rejeitou
    approved --> in_production: writer/creative iniciou
    in_production --> completed: draft finalizado
    rejected --> [*]
    completed --> [*]
```

#### Ciclo de vida — Content Draft

```mermaid
stateDiagram-v2
    [*] --> suggested: writer gera
    suggested --> in_review: enviado para revisão
    in_review --> approved: gate aprovou
    in_review --> rejected: gate rejeitou
    in_review --> revision: pedido de alteração
    revision --> in_review: reenviado
    approved --> published: publicação completada
    approved --> scheduled: agendado
    rejected --> [*]
    published --> [*]
```

#### Dono do domínio

**Editorial Context**

#### Agentes produtores

| Agente | Capability | Output |
|---|---|---|
| `editorial.planner.v1` | `editorial.plan-brief` | ContentBrief |
| `editorial.writer.v1` (futuro) | `editorial.generate-draft` | ContentDraft |
| `editorial.copy-adapter.v1` (futuro) | `editorial.adapt-copy` | AdaptedDraft |
| `editorial.fact-checker.v1` (futuro) | `editorial.fact-check` | Validation result |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `art.director.v1` (futuro) | Brief para direção visual |
| `publish.agent.v1` (futuro) | Draft para publicação |
| Approval Gate | Revisão humana |
| Context Builder | Brief referencia factIds |

---

### 4.11 Creative Assets

#### Objetivo

Representar **artefatos visuais produzidos** — imagens, carrosséis, vídeos e previews — vinculados a drafts editoriais.

#### Responsabilidade

Creative Assets é o agregado **VisualArtifact** no modelo físico:

| Sub-conceito | Função |
|---|---|
| **VisualTemplate** | Definição de layout (slots, dimensões, brand rules) |
| **ArtDirection** | Direção visual efêmera (mood, paleta, layout) |
| **VisualArtifact** | Asset persistido (storage + metadata) |
| **RenderJob** | Execução de render com retry |

- Armazenar referência a binários no object storage
- Validar aderência a brand guidelines
- Otimizar para requisitos do canal
- **Não** contém texto editorial — referencia ContentDraft
- **Não** publica — entrega para Distribution

#### Relações

```mermaid
erDiagram
    CONTENT_DRAFT ||--o{ CREATIVE_ASSET : has
    CONTENT_BRIEF ||--o{ ART_DIRECTION : inspires
    VISUAL_TEMPLATE ||--o{ CREATIVE_ASSET : renders_from
    CREATIVE_ASSET ||--o{ PUBLICATION : attached_to
    ORGANIZATION ||--o{ VISUAL_TEMPLATE : owns
```

#### Ciclo de vida — Visual Artifact

```mermaid
stateDiagram-v2
    [*] --> directing: art director define
    directing --> rendering: render iniciado
    rendering --> completed: asset persistido
    rendering --> failed: render falhou
    failed --> rendering: retry
    completed --> validated: brand check OK
    completed --> rejected: brand violation
    validated --> optimized: otimizado para canal
    optimized --> attached: vinculado a publication
    rejected --> directing: revisão
    attached --> [*]
```

#### Dono do domínio

**Creative Context**

#### Agentes produtores

| Agente | Capability |
|---|---|
| `art.director.v1` (futuro) | `creative.direct-art` |
| `art.template-filler.v1` (futuro) | `creative.fill-template` |
| `media.image-generator.v1` (futuro) | `creative.generate-image` |
| `media.carousel-composer.v1` (futuro) | `creative.compose-carousel` |
| Creative Pipeline | `creative.store-artifact`, `creative.optimize-asset` |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `publish.agent.v1` (futuro) | Payload de publicação |
| Approval Gate | Preview via `creative.render-preview` |
| Editorial Memory | Referência de formato visual que performou |

---

### 4.12 Publishing

#### Objetivo

Representar a **ação de entregar conteúdo ao mundo** — agendamento, publicação multi-canal, tracking de entrega e retry.

#### Responsabilidade

Publishing é o agregado composto por:

| Sub-entidade | Função |
|---|---|
| **Publication** | Intenção de publicar (draft + assets + canal + schedule) |
| **DeliveryAttempt** | Tentativa de entrega (append-only) |
| **Schedule** | Quando publicar |

- Executar state machine de publicação
- Garantir idempotência (sem posts duplicados)
- Rastrear `externalId` e `publishedUrl` do canal
- Registrar resultado para Editorial Memory e Analytics
- **Não** altera drafts ou knowledge

#### Relações

```mermaid
erDiagram
    CONTENT_DRAFT ||--o{ PUBLICATION : publishes
    CREATIVE_ASSET ||--o{ PUBLICATION : attaches
    CHANNEL_CONFIG ||--o{ PUBLICATION : targets
    PUBLICATION ||--o{ DELIVERY_ATTEMPT : attempts
    PUBLICATION ||--o{ METRIC_SNAPSHOT : measures
    PUBLICATION ||--o{ EDITORIAL_MEMORY : records
    PUBLICATION ||--o| PUBLICATION : republish_chain
```

#### Ciclo de vida — Publication

```mermaid
stateDiagram-v2
    [*] --> draft: schedule criado
    draft --> scheduled: publishAt definido
    scheduled --> publishing: worker iniciou
    publishing --> published: entrega confirmada
    publishing --> failed: entrega falhou
    failed --> publishing: retry delivery
    failed --> cancelled: operador cancelou
    published --> unpublished: takedown
    cancelled --> [*]
    unpublished --> [*]
    published --> [*]
```

#### Dono do domínio

**Distribution Context**

#### Agentes produtores

| Agente | Capability |
|---|---|
| `publish.agent.v1` (futuro) | `distribution.schedule` |
| `publish.agent.v1` (futuro) | `distribution.publish-channel` |
| `publish.agent.v1` (futuro) | `distribution.track-delivery` |
| `publish.agent.v1` (futuro) | `distribution.retry-delivery` |
| `publish.agent.v1` (futuro) | `editorial.memory-write` |

#### Agentes consumidores

| Agente | Uso |
|---|---|
| `analytics.agent.v1` (futuro) | Métricas pós-publicação |
| Editorial Memory | Registro de publicação |
| Learning Plane | `learning.capture-metrics` |
| Operador | Dashboard de publicações |

---

### 4.13 Editorial Memory

#### Objetivo

Acumular **histórico editorial e aprendizados** — o que foi publicado, como performou, quais hooks funcionaram e quais decisões foram tomadas.

#### Responsabilidade

- Registrar cada publicação com metadata (tópico, ângulo, hook, CTA, canal)
- Armazenar snapshots de performance vinculados
- Servir como input para Intelligence e Editorial Director
- Fechar o feedback loop da plataforma
- **Append-only** — nunca reescreve histórico
- **Não** altera Knowledge Graph retroativamente

#### Relações

```mermaid
erDiagram
    ORGANIZATION ||--o{ EDITORIAL_MEMORY : owns
    PUBLICATION ||--o| EDITORIAL_MEMORY : records
    CONTENT_DRAFT ||--o| EDITORIAL_MEMORY : references
    EDITORIAL_MEMORY ||--o{ LEARNING_SIGNAL : generates
    EDITORIAL_MEMORY }o--o{ KNOWLEDGE_NODE : topic_refs
```

#### Tipos de registro

| referenceType | Conteúdo |
|---|---|
| `publication` | O que foi publicado, onde, quando |
| `hook` | Abertura que funcionou |
| `cta` | Call-to-action efetivo |
| `format` | Formato visual que performou |
| `lesson` | Aprendizado explícito do Learning Plane |

#### Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> recorded: memory-write após publicação
    recorded --> enriched: métricas capturadas
    enriched --> analyzed: intelligence interpretou
    analyzed --> consumed: usado em próxima decisão
    consumed --> archived: retenção expirada
    archived --> [*]
```

#### Dono do domínio

**Editorial Memory Context** (sub-domínio de Editorial + Learning)

#### Agentes produtores

| Agente | Capability |
|---|---|
| `publish.agent.v1` (futuro) | `editorial.memory-write` (publication) |
| `analytics.agent.v1` (futuro) | `editorial.memory-write` (performance) |
| `learning.capture.v1` (futuro) | `learning.capture-metrics` → memory enrichment |

#### Agentes consumidores

| Agente | Capability |
|---|---|
| Context Builder | `editorial.memory-read` |
| `editorial.director.v1` (futuro) | Evitar repetição, priorizar formatos |
| `intelligence.analyze-performance.v1` (futuro) | Padrões de sucesso |
| `intelligence.forecast-demand.v1` (futuro) | Previsão por histórico |

---

## 5. Diagrama ER completo

```mermaid
erDiagram
    ORGANIZATION {
        uuid id PK
        string slug
        string status
    }

    DOMAIN_PROFILE {
        uuid id PK
        uuid organization_id FK
        json voice
        json policies
    }

    KNOWLEDGE_SOURCE {
        uuid id PK
        uuid organization_id FK
        string type
        json config
        boolean enabled
    }

    RAW_CONTENT {
        uuid id PK
        uuid organization_id FK
        uuid source_id FK
        text payload
        string content_hash
        string status
    }

    CONTENT_ITEM {
        uuid id PK
        uuid organization_id FK
        uuid raw_content_id FK
        string title
        text body
        string content_type
        string status
    }

    EDITORIAL_KNOWLEDGE {
        uuid id PK
        uuid organization_id FK
        uuid content_item_id FK
        json knowledge_document
        string processing_version
        string processing_status
    }

    CANONICAL_ENTITY {
        uuid id PK
        uuid organization_id FK
        string canonical_name
        string entity_type
        string status
    }

    CANONICAL_ALIAS {
        uuid id PK
        uuid entity_id FK
        string alias
        float confidence
    }

    KNOWLEDGE_NODE {
        uuid id PK
        uuid organization_id FK
        uuid canonical_entity_id FK
        string node_type
        string label
    }

    KNOWLEDGE_EDGE {
        uuid id PK
        uuid source_node_id FK
        uuid target_node_id FK
        string predicate
        float confidence
    }

    EVIDENCE {
        uuid id PK
        uuid edge_id FK
        uuid content_item_id FK
        string source_url
        float confidence
        datetime observed_at
    }

    TREND_CANDIDATE {
        uuid id PK
        uuid organization_id FK
        float score
        string urgency
        datetime expires_at
    }

    CONTENT_BRIEF {
        uuid id PK
        uuid organization_id FK
        string topic
        string angle
        json key_fact_ids
    }

    CONTENT_DRAFT {
        uuid id PK
        uuid organization_id FK
        uuid brief_id FK
        string title
        text body
        string status
    }

    CREATIVE_ASSET {
        uuid id PK
        uuid organization_id FK
        uuid draft_id FK
        string storage_key
        string artifact_type
    }

    PUBLICATION {
        uuid id PK
        uuid organization_id FK
        uuid draft_id FK
        string status
        string external_id
        datetime published_at
    }

    DELIVERY_ATTEMPT {
        uuid id PK
        uuid publication_id FK
        int attempt_number
        string status
    }

    EDITORIAL_MEMORY {
        uuid id PK
        uuid organization_id FK
        string reference_type
        uuid reference_id
        json metadata
    }

    ORGANIZATION ||--|| DOMAIN_PROFILE : has
    ORGANIZATION ||--o{ KNOWLEDGE_SOURCE : configures
    KNOWLEDGE_SOURCE ||--o{ RAW_CONTENT : fetches
    RAW_CONTENT ||--|| CONTENT_ITEM : normalizes
    CONTENT_ITEM ||--o{ EDITORIAL_KNOWLEDGE : extracts
    EDITORIAL_KNOWLEDGE }o--o{ CANONICAL_ENTITY : mentions
    CANONICAL_ENTITY ||--o{ CANONICAL_ALIAS : has
    CANONICAL_ENTITY ||--o| KNOWLEDGE_NODE : maps
    KNOWLEDGE_NODE ||--o{ KNOWLEDGE_EDGE : connects
    KNOWLEDGE_EDGE ||--o{ EVIDENCE : proves
    CONTENT_ITEM ||--o{ EVIDENCE : cited
    TREND_CANDIDATE ||--o| CONTENT_BRIEF : generates
    CONTENT_BRIEF ||--o{ CONTENT_DRAFT : produces
    CONTENT_DRAFT ||--o{ CREATIVE_ASSET : has
    CONTENT_DRAFT ||--o{ PUBLICATION : publishes
    CREATIVE_ASSET ||--o{ PUBLICATION : attaches
    PUBLICATION ||--o{ DELIVERY_ATTEMPT : attempts
    PUBLICATION ||--o| EDITORIAL_MEMORY : records
```

---

## 6. Fluxo end-to-end com agentes

```mermaid
sequenceDiagram
    participant KS as Knowledge Source
    participant COL as collect.formula1.v1
    participant RC as Raw Content
    participant CI as Content Item
    participant KE as knowledge.extractor.v1
    participant EK as Editorial Knowledge
    participant IR as identity.resolver.v1
    participant CE as Canonical Entity
    participant KL as knowledge.linker.v1
    participant KG as Knowledge Graph
    participant CB as Context Builder
    participant ED as editorial.director.v1
    participant CP as editorial.planner.v1
    participant AD as art.director.v1
    participant CA as Creative Assets
    participant PB as publish.agent.v1
    participant EM as Editorial Memory

    KS->>COL: fetch
    COL->>RC: persist raw (immutable)
    COL->>CI: normalize + persist
    CI->>KE: trigger extraction
    KE->>EK: persist staging doc
    EK->>IR: resolve mentions
    IR->>CE: create/update canonical
    EK->>KL: link to graph
    KL->>KG: nodes + edges + evidence
    KG->>CB: query-graph
    EM->>CB: memory-read
    CB->>ED: EditorialContext
    ED->>CP: selected topics
    CP->>CP: ContentBrief + Draft
    CP->>AD: brief
    AD->>CA: visual artifacts
    CP->>PB: draft + assets
    PB->>EM: memory-write
```

---

## 7. Entidades satélite (referência)

Além da cadeia principal, o modelo inclui entidades de suporte documentadas em [12 — Modelo de Dados](../architecture/12-modelo-de-dados.md):

| Entidade | Contexto | Relação com cadeia principal |
|---|---|---|
| **Domain Profile** | Domain Config | Configura Knowledge Sources, Personas, políticas |
| **Persona / Brand** | Domain Config | Governa voz em Content Planner e Creative |
| **Channel Config** | Domain Config | Target de Publishing |
| **Trend Candidate** | Intelligence | Input para Editorial Director |
| **Learning Signal** | Intelligence / Learning | Feedback de Editorial Memory |
| **Approval** | Editorial | Gate entre Draft e Publishing |
| **Metric Snapshot** | Analytics | Performance pós-Publishing |
| **Execution** | Execution | Audit trail transversal ([RFC-003](./RFC-003-Execution-Model.md)) |
| **Media Asset** | Ingestion | Imagens baixadas de Content Items |

---

## 8. Status de implementação

| Entidade | Schema | Lógica | Notas |
|---|---|---|---|
| Organization | ✅ | ✅ | Box Aberto seeded |
| Knowledge Sources | ✅ (SourceConfig) | 🟡 | Via Domain Profile |
| Raw Content | ✅ | ✅ | PRD-004B |
| Content Items | ✅ | ✅ | PRD-004B |
| Editorial Knowledge | ✅ | ✅ | PRD-004B |
| Canonical Entities | ✅ | 🟡 | Schema only |
| Knowledge Graph | ✅ | 🟡 | Schema only |
| Context Builder | — | ⬜ | Capability planejada |
| Editorial Director | — | ⬜ | Agente planejado |
| Content Planner | — | ⬜ | Agente planejado |
| Creative Assets | — | ⬜ | Contexto planejado |
| Publishing | — | ⬜ | Contexto planejado |
| Editorial Memory | ✅ | 🟡 | Schema only |

---

## 9. Glossário

| Termo | Definição |
|---|---|
| **Bounded Context** | Fronteira de domínio com modelo e linguagem próprios |
| **Staging Document** | Output intermediário não canônico (Editorial Knowledge) |
| **Canonical Entity** | Identidade resolvida e única no domínio |
| **Knowledge Graph** | Memória permanente: nodes, edges, evidence |
| **Read Model** | Projeção efêmera para consumo (EditorialContext) |
| **Content Brief** | Plano editorial estruturado antes da escrita |
| **Content Draft** | Texto editorial versionado |
| **Creative Asset** | Artefato visual persistido |
| **Publication** | Registro de entrega ao mundo externo |
| **Editorial Memory** | Histórico append-only de publicações e aprendizados |
| **Evidence** | Prova rastreável vinculada a relação no grafo |
| **Cross-context reference** | UUID sem FK — desacoplamento entre contextos |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-28 | Modelo conceitual inicial |

---

## Documentos relacionados

- [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md)
- [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md)
- [RFC-003 — Execution Model](./RFC-003-Execution-Model.md)
- [12 — Modelo de Dados](../architecture/12-modelo-de-dados.md)
- [ADR-004 — Entity-Fact-Relation](../architecture/11-decisoes-tecnicas.md)
- [ADR-007 — Multi-tenancy RLS](../architecture/11-decisoes-tecnicas.md)
