# PRD-004A — Architecture Review

## BAOS Studio — Revisão Arquitetural Completa

**Papel:** CTO / Principal Software Architect / Tech Lead  
**Data:** 28 de junho de 2026  
**Escopo:** Tudo implementado nas Sprints S01–S03B (Foundation → Ingestion → Knowledge Extraction)  
**Restrição:** Revisão apenas — nenhuma alteração de código

---

## Resumo Executivo

A plataforma possui **fundamentos sólidos** para um produto de longa vida: monorepo bem estruturado, bounded contexts mapeados, pipeline de ingestão funcional, abstração de LLM correta e um primeiro agente inteligente (Knowledge Extraction) com contratos claros e sem vazamento editorial.

Porém, existe uma **lacuna estrutural significativa** entre a **arquitetura documentada** (Entity-Fact-Relation, Agent Runtime, BullMQ, Workflow Engine, Prompt Registry) e a **implementação atual** (JSON monolítico em `EditorialKnowledge`, agentes como services NestJS, execução síncrona na API, `AgentRuntime` vazio).

**Veredito:** A arquitetura atual **suporta os próximos 2–3 agentes** (Collector formalizado, Knowledge Linking básico) com refatorações moderadas. Para suportar os **9 agentes planejados**, múltiplas marcas, múltiplas personas e dezenas de clientes, são necessárias **3 mudanças estruturais prioritárias** antes de avançar para o Editorial Director:

1. **Ativar o plano de execução assíncrona** (BullMQ + Workers como plano de execução, não shell)
2. **Normalizar o knowledge graph** (sair do JSON wide-row para Entity/Fact/Relation)
3. **Unificar agentes no Agent Runtime** (contrato único, invocável por API/CLI/Worker/n8n)

Sem essas mudanças, cada novo agente aumentará acoplamento na API, duplicará padrões de execução e tornará o Knowledge Linking Agent inviável em escala.

---

## Pontos Fortes

### 1. Visão de produto clara e bem documentada

A distinção entre **plataforma genérica** e **tenant configurável** (Box Aberto como primeiro cliente) está explícita em ADRs, bounded contexts e roadmap. Isso é raro em projetos greenfield e reduz risco de deriva para "CMS de F1".

### 2. Monorepo maduro para a fase atual

```
apps/api          → composition root HTTP
apps/workers      → processo separado (preparado)
packages/*        → lógica reutilizável sem framework
```

Turborepo + pnpm workspaces + pacotes `@baos/*` com boundaries claros. O padrão **apps compõem, packages implementam** está correto.

### 3. Pipeline de conteúdo com separação de responsabilidades

```
Knowledge Source → Collector → RawContent → ContentItem → EditorialKnowledge
```

- `RawContent` imutável (payload original)
- `ContentItem` normalizado (sem alteração pelo agente de knowledge)
- `EditorialKnowledge` como memória derivada

Essa separação é **exatamente** o que uma plataforma de agentes precisa.

### 4. LLM Gateway bem isolado (`@baos/llm-gateway`)

ADR-008 implementado corretamente:

- Provider configurável via ENV
- `completeJson()` com parse robusto
- Domínio não importa SDKs de terceiros
- Estimativa de custo/tokens

### 5. Knowledge Extraction Agent com disciplina editorial

- Output JSON validado (Zod)
- `assertNoEditorialDecisions()` — proteção explícita contra vazamento de responsabilidade
- Tradução para pt-BR sem alterar original
- Falha isolada (`processingStatus: failed`) sem interromper pipeline
- Reprocessamento com `force=true` + `processingVersion`

### 6. Banco de dados com multi-tenancy estrutural

`organizationId` em todas as entidades de negócio, constraints org-scoped, cascade delete. O schema é **agnóstico de nicho** (`source: String`, sem tabelas F1).

### 7. Collector/Ingestion desacoplados do framework

`@baos/collector` e `@baos/ingestion` são bibliotecas puras, testáveis, sem NestJS. Permite execução via API, CLI ou Worker.

### 8. ADRs abrangentes e coerentes

24 ADRs cobrindo monolith modular, BullMQ, n8n periférico, RLS, co-pilot mode, rejeição de frameworks agentic. A **documentação está à frente da implementação** — isso é positivo como norte, mas cria gap a fechar.

---

## Problemas Encontrados

### P1 — Divergência crítica: ADR-004 vs implementação

| ADR-004 (documentado) | Implementado hoje |
|---|---|
| Tabelas `Entity`, `Fact`, `Relation` normalizadas | `EditorialKnowledge` com 15+ colunas JSON |
| Knowledge graph queryável via SQL | Arrays flat em JSONB |
| Entity resolver com merge/dedup | Sem IDs canônicos de entidade |
| Embeddings em entidades (ADR-018) | Sem suporte a vetores |

**Impacto:** O **Knowledge Linking Agent** não tem onde persistir links. Relacionamentos extraídos ficam presos em um documento por `ContentItem`, sem conexão cross-content.

---

### P2 — Agent Runtime existe mas não é usado

```
AgentModule → AgentRegistry + AgentRuntime (vazio)
KnowledgeExtractionAgent → NestJS service direto (não registrado)
IngestionEngineService → service direto (não registrado)
```

A documentação (`07-agentes.md`) define agentes com `id`, `capability`, `inputSchema`, `outputSchema`. A implementação ignora isso.

**Impacto:** Cada novo agente será implementado como service NestJS ad-hoc. Invocação via n8n, CLI genérica e workflow engine ficará impossível sem refatoração massiva.

---

### P3 — API como executor síncrono de trabalho pesado

Hoje:

- `POST /ingestion/collect` → scraping síncrono (pode levar minutos)
- `POST /knowledge/extract` → chamada LLM bloqueante na thread HTTP

ADR-005 (BullMQ) e ADR-020 (API/Worker separation) estão **Accepted** mas **não implementados**.

**Impacto:** Timeouts HTTP, sem retry automático, sem paralelismo controlado, impossível escalar horizontalmente.

---

### P4 — Workers app é duplicação sem valor

`apps/workers` replica infraestrutura da API (config, health, observability, Prisma, Redis) mas **não processa nada**. Custo de manutenção duplicado sem benefício.

---

### P5 — Acoplamento Formula 1 na camada de aplicação

| Local | Acoplamento |
|---|---|
| `collector-registry.ts` | Apenas `'formula1'` no type union |
| `IngestionSourceFactory` | Switch hardcoded `formula1 → Formula1Normalizer` |
| `configuration.ts` | `Formula1Config` dedicado |
| `ingestion.controller.ts` | Default `source = 'formula1'` |
| `knowledge-extraction.schema.ts` | Entity types: `Driver`, `Track`, `Championship` |

O banco é genérico. O código de aplicação **não é**.

**Impacto:** Novo nicho (ex: fintech, saúde) exige alteração de código core, não apenas config YAML.

---

### P6 — Capabilities do Agent Runtime incompletas

```typescript
type AgentCapability = 'collect' | 'knowledge' | 'intelligence' | 'editorial' | 'art';
```

Faltam: `linking`, `planning`, `publishing`, `analytics`, `media-generation`.

---

### P7 — Ausência de Domain Config operacional

`configs/tenants/` não existe. `DomainConfigModule` é stub. `DomainProfile` (ADR-019) não tem tabela nem loader.

**Impacto:** Editorial Director, Content Planner e Art Director não têm de onde ler tom, taxonomia, canais, políticas.

---

### P8 — Sem audit trail (RunEvents)

ADR-016 prevê `Run`, `RunStep`, `RunEvent` para rastreabilidade. Nada implementado.

**Impacto:** Impossível responder "por que este conteúdo foi publicado?", "qual agente decidiu isso?", "quanto custou este pipeline?".

---

### P9 — Inconsistência de camadas entre módulos

| Módulo | domain | application | infrastructure | presentation |
|---|---|---|---|---|
| knowledge | ✅ | ✅ | ✅ | ✅ |
| ingestion | ❌ | ✅ | ✅ | controller na raiz |
| 9 stubs | ❌ | ❌ | ❌ | ❌ |

**Impacto:** Padrões divergentes dificultam onboarding e extração futura de bounded contexts.

---

### P10 — EditorialKnowledge como wide-row document

A tabela `editorial_knowledge` mistura:

- Traduções (`translatedTitle`, `translatedBody`)
- Extração (`facts`, `entities`, `relationships`)
- Metadados de processamento (`llmProvider`, `processingStatus`)
- Arrays redundantes (`people`, `organizations` duplicam `entities`)

**Impacto:** Queries analíticas, linking e fact-checking editorial serão ineficientes. Reprocessamento cria nova row por `processingVersion` sem merge strategy.

---

### P11 — Pipeline não é event-driven

Ingestão não dispara extração de knowledge automaticamente. Cada etapa requer chamada HTTP manual.

**Impacto:** Operação manual, não autônoma. Contradiz visão de "cérebro que aprende continuamente".

---

### P12 — Prompt Registry não implementado

Prompts hardcoded em `knowledge-extraction.prompt.ts`. ADR-011 prevê versionamento como dados com tenant override.

---

## Riscos

| # | Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | Knowledge Linking inviável sobre JSON blob | Alta | Crítico | Normalizar E+F+R antes do Linking Agent |
| R2 | API timeout em coleta/LLM em produção | Alta | Alto | BullMQ + Workers (S07) |
| R3 | Cada agente duplica padrão NestJS | Alta | Alto | Registrar no AgentRuntime agora |
| R4 | F1 leakage impede segundo tenant/nicho | Média | Alto | DomainProfile + entity types configuráveis |
| R5 | Sem audit trail = sem compliance editorial | Média | Crítico | RunEvents antes de Publishing Agent |
| R6 | Multi-tenant sem RLS = data leak | Baixa agora, Alta em SaaS | Crítico | RLS + IAM antes de S18 |
| R7 | `EditorialKnowledge` vira gargalo de storage | Média | Médio | Separar staging doc vs graph normalizado |
| R8 | Agent Runtime e Workflow Engine nunca implementados | Média | Crítico | Priorizar S07–S08 no roadmap real |

---

## Dívidas Técnicas

| Dívida | Origem | Esforço | Bloqueia |
|---|---|---|---|
| AgentRuntime não utilizado | S03 scaffolding | M | Todos os agentes futuros |
| BullMQ não implementado | ADR-005 ahead of code | L | Escala, Publishing, Media Gen |
| Entity-Fact-Relation não materializado | ADR-004 vs PRD 003B JSON | L | Knowledge Linking |
| Workers shell duplicado | S01 bootstrap | S | Async execution |
| Formula1 hardcoded | Primeiro tenant | M | Multi-nicho |
| Prompt Registry ausente | ADR-011 | M | Tuning por tenant |
| Domain Config ausente | ADR-019 | M | Editorial/Art agents |
| RunEvents ausente | ADR-016 | M | Audit, Analytics |
| IAM stub | S03 planned | L | SaaS, API pública |
| `packages/domain` ausente | Docs | M | Tipos compartilhados |
| `packages/workflow-engine` ausente | S07 planned | XL | Orquestração multi-agente |
| Layering inconsistente | Crescimento orgânico | S | Manutenibilidade |
| Entity types motorsport no schema Zod | PRD 003B spec | S | Generalização |
| Coleta síncrona na API | MVP pragmático | M | Operação 24/7 |
| configs/tenants vazio | S04 planned | S | Box Aberto config |

*Esforço: S = dias, M = 1–2 sprints, L = 2–3 sprints, XL = 3+ sprints*

---

## Refatorações Recomendadas

### RF-01 — Registrar agentes no Agent Runtime

**Motivo:** Contrato único para invocação por API, CLI, Worker e n8n.  
**Impacto:** Todos os agentes futuros seguem o mesmo padrão.  
**Prioridade:** P0  
**Risco de não executar:** Cada agente será um snowflake NestJS; refatoração exponencial.

```
KnowledgeExtractionAgent → AgentDefinition {
  id: 'knowledge.extractor.v1',
  capability: 'knowledge',
  implementation: 'llm',
  inputSchema, outputSchema, execute
}
```

---

### RF-02 — Implementar BullMQ + Workers como plano de execução

**Motivo:** ADR-005/020 já aceitos; API não deve executar trabalho longo.  
**Impacto:** Coleta, LLM, media gen e publishing rodam async com retry.  
**Prioridade:** P0  
**Risco de não executar:** Timeouts, sem escala, Publishing Agent impossível.

```
API: POST /knowledge/extract → 202 { runId } → enqueue
Worker: consume → AgentRuntime.execute('knowledge.extractor.v1', ...)
```

---

### RF-03 — Normalizar Knowledge Graph (Entity/Fact/Relation)

**Motivo:** ADR-004; Knowledge Linking Agent precisa de grafo queryável.  
**Impacto:** `EditorialKnowledge` vira documento de staging; E+F+R são memória permanente.  
**Prioridade:** P0  
**Risco de não executar:** Linking Agent terá que re-parsear JSON; performance e integridade comprometidas.

```
EditorialKnowledge (staging, imutável por versão)
        ↓ Knowledge Linking Agent
Entity (canonical, org-scoped, com embedding)
Fact (linked to Entity + source ContentItem)
Relation (source Entity → target Entity)
```

---

### RF-04 — Extrair domínio para `@baos/domain`

**Motivo:** Tipos de negócio espalhados entre ingestion, knowledge, API.  
**Impacto:** Pacote puro TS compartilhado por todos os agentes.  
**Prioridade:** P1  
**Risco de não executar:** Duplicação e drift de tipos entre packages.

---

### RF-05 — Generalizar entity types via DomainProfile

**Motivo:** `Driver`, `Track`, `Championship` são específicos de motorsport.  
**Impacto:** Taxonomia de entidades configurável por tenant/nicho.  
**Prioridade:** P1  
**Risco de não executar:** Schema Zod hardcoded limita novos clientes.

```yaml
# configs/tenants/box-aberto/domain-profile.yaml
entityTypes:
  - Person
  - Team
  - Driver      # extends Person
  - Championship
  - Circuit
```

---

### RF-06 — Implementar Domain Config loader

**Motivo:** ADR-019; agentes editoriais precisam de config read-only.  
**Impacto:** Desacopla Box Aberto de código.  
**Prioridade:** P1  
**Risco de não executar:** Editorial Director hardcoded para F1.

---

### RF-07 — Pipeline event-driven pós-ingestão

**Motivo:** "Cérebro que aprende continuamente" requer automação.  
**Impacto:** `ContentItem` criado → evento → enqueue knowledge extraction.  
**Prioridade:** P1  
**Risco de não executar:** Operação manual, não plataforma autônoma.

---

### RF-08 — Implementar RunEvents (audit trail)

**Motivo:** ADR-016; Publishing e Analytics dependem de rastreabilidade.  
**Impacto:** Toda execução de agente gera `Run` + `RunEvent` imutável.  
**Prioridade:** P1  
**Risco de não executar:** Sem accountability editorial; debugging impossível em produção.

---

### RF-09 — Unificar layering dos módulos API

**Motivo:** Consistência; facilita extração futura.  
**Impacto:** Ingestion ganha `domain/` e `presentation/`; stubs ganham estrutura mínima.  
**Prioridade:** P2  
**Risco de não executar:** Débito de organização cresce com cada sprint.

---

### RF-10 — Consolidar infra duplicada API/Workers

**Motivo:** DRY; workers devem importar shared infra package.  
**Impacto:** `@baos/nest-infrastructure` ou similar.  
**Prioridade:** P2  
**Risco de não executar:** Bugs corrigidos em um processo, não no outro.

---

### RF-11 — Prompt Registry como dados versionados

**Motivo:** ADR-011; prompts são IP do tenant.  
**Impacto:** YAML/DB com version pin; tenant override.  
**Prioridade:** P2  
**Risco de não executar:** Tuning de prompt exige deploy de código.

---

### RF-12 — Separar Collector Agent de Collector Package

**Motivo:** Collector hoje é heurística (correto), mas não está no Agent Runtime.  
**Impacto:** `collect.formula1.v1` como AgentDefinition; registry extensível.  
**Prioridade:** P2  
**Risco de não executar:** Collector Agent do roadmap ≠ collector package atual.

---

## Mudanças Prioritárias (P0 — antes do Editorial Director)

| # | Mudança | Sprint sugerida | Dependência |
|---|---|---|---|
| 1 | BullMQ + filas base (`collect`, `knowledge`, `workflow`) | S07 | Redis já existe |
| 2 | Workers consomem filas via AgentRuntime | S07–S08 | #1 |
| 3 | Registrar `knowledge.extractor.v1` no AgentRuntime | S08 | — |
| 4 | Tabelas Entity/Fact/Relation + migration | S08–S09 | — |
| 5 | Knowledge Linking Agent sobre grafo normalizado | S09 | #4 |
| 6 | RunEvents básico (runId, agentId, status, cost) | S08 | #2 |
| 7 | API retorna 202 + runId para operações longas | S07 | #1 |
| 8 | Evento pós-ingestão → enqueue knowledge | S09 | #1, #3 |

---

## Mudanças Opcionais (P2–P3)

| # | Mudança | Quando |
|---|---|---|
| 1 | `@baos/domain` package | Quando 3+ packages compartilham tipos |
| 2 | `@baos/nest-infrastructure` shared | Quando workers tiverem 3+ consumers |
| 3 | pgvector para entity search | Fase 2 (S18+) |
| 4 | n8n webhook adapter | S21 conforme roadmap |
| 5 | OpenTelemetry distributed tracing | Quando workers ativos |
| 6 | RLS PostgreSQL | Antes de segundo tenant real |
| 7 | `apps/admin` UI | Quando Domain Config operacional |
| 8 | Normalizers como plugins dinâmicos | Quando 3+ sources ativos |

---

## Arquitetura Recomendada

### Princípio: Três planos de execução, um contrato de agente

```
┌─────────────────────────────────────────────────────────────┐
│                    INVOCATION PLANE                          │
│  REST API  │  CLI  │  n8n Webhook  │  Cron (BullMQ)        │
└────────────────────────┬────────────────────────────────────┘
                         │ enqueue / execute
┌────────────────────────▼────────────────────────────────────┐
│                    ORCHESTRATION PLANE                       │
│  Workflow Engine  │  Agent Runtime  │  RunEvents (audit)    │
└────────────────────────┬────────────────────────────────────┘
                         │ resolve + validate + execute
┌────────────────────────▼────────────────────────────────────┐
│                    EXECUTION PLANE                           │
│  API (sync, <2s)  │  Workers (async, long-running)          │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                    CAPABILITY PLANE                          │
│  @baos/collector │ @baos/ingestion │ @baos/llm-gateway      │
│  @baos/domain    │ packages/agents/* │ Storage              │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                    DATA PLANE                                │
│  PostgreSQL: org-scoped tables + knowledge graph             │
│  Redis: queues, cache, locks                                 │
│  Storage: media, artifacts                                   │
└─────────────────────────────────────────────────────────────┘
```

### Regra de ouro

- **API** = gateway HTTP + enqueue + queries read-only
- **Workers** = execução async de agentes e workflows
- **Agent Runtime** = único ponto de execução de agentes (sync ou async)
- **Packages** = lógica pura sem framework
- **Domain Config** = dados, nunca código

### Workers vs Agent Runtime — não são substitutos

| Componente | Responsabilidade |
|---|---|
| **Agent Runtime** | O QUE executar (contrato, validação, LLM) |
| **Workers** | ONDE/COMO executar async (fila, retry, concurrency) |
| **Workflow Engine** | QUANDO/EM QUE ORDEM (steps, gates, branching) |

O Worker **usa** o Agent Runtime. Substituir Worker por Agent Runtime seria confundir executor com transporte.

---

## Nova Estrutura de Pastas (alvo)

```
box_aberto/
├── apps/
│   ├── api/                          # HTTP gateway + sync agents (<2s)
│   │   └── src/modules/              # bounded contexts (manter)
│   ├── workers/                      # async consumers
│   │   └── src/consumers/
│   │       ├── collect.consumer.ts
│   │       ├── knowledge.consumer.ts
│   │       ├── workflow.consumer.ts
│   │       └── publishing.consumer.ts
│   └── admin/                        # (futuro) tenant config UI
│
├── packages/
│   ├── domain/                       # ★ NOVO — tipos puros de negócio
│   │   └── src/
│   │       ├── content/
│   │       ├── knowledge/
│   │       ├── editorial/
│   │       └── tenant/
│   ├── agent-runtime/                # registry + executor (expandir)
│   ├── workflow-engine/              # ★ NOVO — orquestração de steps
│   ├── llm-gateway/                  # (manter)
│   ├── collector/                    # connectors + source collectors
│   ├── ingestion/                    # pipeline + normalizers
│   ├── agents/                       # ★ NOVO — implementações de agentes
│   │   ├── knowledge-extractor/
│   │   ├── knowledge-linker/
│   │   ├── editorial-director/
│   │   ├── content-planner/
│   │   ├── art-director/
│   │   ├── media-generator/
│   │   ├── publisher/
│   │   └── analytics/
│   ├── database/                     # Prisma schema
│   ├── shared/
│   ├── nest-infrastructure/          # ★ NOVO — config, health, observability
│   ├── eslint-config/
│   └── tsconfig/
│
├── configs/
│   ├── platform/
│   │   └── agents/                   # platform agent definitions
│   └── tenants/
│       └── box-aberto/
│           ├── domain-profile.yaml
│           ├── agents/               # tenant overrides
│           └── workflows/
│
├── infra/
│   ├── docker/
│   └── n8n/                          # (futuro)
│
└── docs/architecture/
```

**Mudança-chave:** Agentes migram de `apps/api/src/modules/*/application/` para `packages/agents/*`, registrados no runtime. A API apenas compõe e expõe endpoints.

---

## Novo Fluxo dos Agentes

```mermaid
flowchart TB
    subgraph Sources["Fontes de Conhecimento"]
        RSS[RSS/API/HTML]
        N8N[n8n Webhook]
        MANUAL[Upload Manual]
    end

    subgraph Ingestion["Ingestion Plane"]
        CA["Collector Agent<br/>collect.*.v1"]
        RC[(RawContent)]
        CI[(ContentItem)]
        MA[(MediaAsset)]
    end

    subgraph Knowledge["Knowledge Plane"]
        KE["Knowledge Extraction Agent<br/>knowledge.extractor.v1"]
        EK[(EditorialKnowledge<br/>staging doc)]
        KL["Knowledge Linking Agent<br/>knowledge.linker.v1"]
        ENT[(Entity)]
        FACT[(Fact)]
        REL[(Relation)]
    end

    subgraph Intelligence["Intelligence Plane"]
        TS["Trend Scorer<br/>intelligence.trend-scorer.v1"]
        TC[(TrendCandidate)]
    end

    subgraph Editorial["Editorial Plane"]
        ED["Editorial Director<br/>editorial.director.v1"]
        CP["Content Planner<br/>editorial.planner.v1"]
        CB[(ContentBrief)]
        CD[(ContentDraft)]
        AG["Approval Gate<br/>(workflow step)"]
    end

    subgraph Art["Art Plane"]
        AD["Art Director<br/>art.director.v1"]
        MG["Media Generation<br/>art.media-generator.v1"]
        VA[(VisualArtifact)]
    end

    subgraph Publishing["Publishing Plane"]
        PA["Publishing Agent<br/>publish.agent.v1"]
        PUB[(Publication)]
    end

    subgraph Analytics["Analytics Plane"]
        AA["Analytics Agent<br/>analytics.agent.v1"]
        MS[(MetricSnapshot)]
    end

    subgraph Orchestration["Orchestration"]
        WFE[Workflow Engine]
        AR[Agent Runtime]
        RE[(RunEvents)]
    end

    RSS --> CA
    N8N --> CA
    MANUAL --> CA
    CA --> RC --> CI --> MA

    CI -->|event: content.ingested| KE
    KE --> EK
    EK --> KL
    KL --> ENT & FACT & REL

    ENT & FACT --> TS --> TC
    TC --> ED
    ENT & FACT --> ED
    ED --> CP --> CB
    CB --> CD
    CD --> AG
    AG -->|approved| AD
    AD --> MG --> VA
    VA --> PA --> PUB
    PUB --> AA --> MS
    MS -.->|feedback| TS & ED

    WFE --> AR
    AR --> RE
```

**Legenda:** Verde = implementado (na revisão: Collector e Knowledge Extraction parcialmente). Amarelo = próximo. Branco = futuro.

### Regras de fluxo

1. **Agentes nunca se chamam diretamente** — Workflow Engine orquestra
2. **Cada agente lê do grafo, escreve no seu bounded context**
3. **Editorial Director lê Entity/Fact/Relation, nunca EditorialKnowledge raw**
4. **Approval Gate é workflow step, não agente**
5. **Analytics retroalimenta Intelligence e Editorial** (loop de aprendizado)

---

## Suporte aos Próximos Agentes — Avaliação

| Agente | Pronto? | O que falta |
|---|---|---|
| **Collector Agent** | 🟡 60% | Registrar no runtime; async; multi-source registry |
| **Knowledge Extraction** | 🟢 85% | Runtime registration; async; event trigger |
| **Knowledge Linking** | 🔴 10% | Entity/Fact/Relation tables; embeddings; resolver |
| **Editorial Director** | 🔴 5% | Intelligence context; DomainProfile; TrendCandidate |
| **Content Planner** | 🔴 0% | ContentBrief entity; editorial module |
| **Art Director** | 🔴 0% | Art module; template system; brand rules |
| **Media Generation** | 🔴 0% | Image/video provider gateway; VisualArtifact |
| **Publishing Agent** | 🔴 0% | Channel adapters; Publication; DeliveryAttempt |
| **Analytics Agent** | 🔴 0% | MetricSnapshot; channel APIs; feedback loop |

### Invocabilidade dos agentes

| Canal | Hoje | Alvo |
|---|---|---|
| **API REST** | ✅ (sync, 2 endpoints) | ✅ (sync <2s + async 202) |
| **CLI** | ✅ (collector only) | ✅ (`pnpm agent:run -- <agentId>`) |
| **Worker/Cron** | ❌ | ✅ BullMQ repeatable jobs |
| **n8n** | ❌ | ✅ Webhook adapter (S21) |
| **Workflow Engine** | ❌ | ✅ Step type `agent` |

---

## Análise por Dimensão (PRD-004A)

### Estrutura do Projeto

| Pergunta | Avaliação |
|---|---|
| A organização atual é adequada? | **Sim, com ressalvas.** Monorepo apps/packages está correto. Falta `packages/domain`, `packages/agents`, `packages/workflow-engine`. |
| A API está assumindo responsabilidades demais? | **Sim.** Executa coleta síncrona, LLM síncrono, e hospeda lógica de agentes que deveria estar em packages. |
| O Worker faz sentido? | **Sim**, como processo de execução async — mas hoje é shell sem valor. Não deve ser removido; deve ser ativado. |
| Devemos substituí-lo por Agent Runtime? | **Não.** São camadas complementares (ver ADR-031). |
| Os módulos atuais permitem crescimento? | **Parcialmente.** 12 bounded contexts mapeados; 9 são stubs; layering inconsistente. |

### Arquitetura

| Pergunta | Avaliação |
|---|---|
| Existe acoplamento excessivo? | **Moderado.** API acoplada a F1 defaults; agentes acoplados ao NestJS; knowledge acoplado a JSON blob. |
| Existe duplicação? | **Sim.** Infra API/Workers duplicada; tipos de domínio espalhados. |
| Existe código específico do domínio Formula 1? | **Sim**, isolado em collector/normalizer/config — aceitável como referência, problemático como default global. |
| Existe alguma decisão que limitará novos nichos? | **Sim.** Entity types motorsport no Zod; `SupportedCollectorSource = 'formula1'`; DomainProfile ausente. |
| O domínio representa conhecimento ou ainda representa notícias? | **Em transição.** Schema já é knowledge-oriented (`ContentItem`, `EditorialKnowledge`). Linguagem residual de "news" foi removida do DB. |

### Banco de Dados

| Pergunta | Avaliação |
|---|---|
| O modelo atual suporta crescimento? | **Parcialmente.** Multi-tenant estrutural OK; falta grafo normalizado, workflow, editorial, publishing, analytics. |
| As entidades estão corretas? | **Fundação correta.** `RawContent` → `ContentItem` → `EditorialKnowledge` é sólido. |
| Existe alguma entidade que deveria ser separada? | **Sim.** `EditorialKnowledge` deve ser staging; Entity/Fact/Relation devem ser tabelas próprias. |
| Existe alguma entidade que deveria ser removida? | **Não remover.** Redundância em arrays (`people`/`organizations` vs `entities`) deve ser resolvida no Linking, não por delete. |
| Existe alguma relação inadequada? | **Leve.** `EditorialKnowledge` referencia `rawContentId` e `contentItemId` — OK para audit. Falta FK lógica para Entity graph. |

### Agentes

| Pergunta | Avaliação |
|---|---|
| A arquitetura suporta agentes independentes? | **Não ainda.** Falta AgentRuntime ativo e packages/agents. |
| Os agentes poderão executar isoladamente? | **Parcialmente.** CLI collector funciona; knowledge só via API NestJS. |
| Os agentes poderão executar através do n8n? | **Não.** Sem webhook adapter. |
| Os agentes poderão executar através da API? | **Sim**, endpoints existem (sync). |
| Os agentes poderão executar via CLI? | **Parcialmente.** Apenas collector. |

### Evolução

| Pergunta | Avaliação |
|---|---|
| O projeto conseguirá crescer para centenas de agentes? | **Somente com RF-01, RF-02, RF-03.** Sem runtime + workflow, escala linear de complexidade. |
| Suporta múltiplas marcas? | **Não.** Falta Brand/Persona (ADR-029). |
| Suporta múltiplas personas? | **Não.** |
| Suporta novos domínios? | **Parcialmente.** DB sim; código de aplicação não sem DomainProfile. |

---

## Situação Atual (Inventário)

Hoje existe:

- API NestJS (`apps/api`) — composition root, 3 módulos ativos (ingestion, knowledge, tenant), 9 stubs
- Worker (`apps/workers`) — health-only, sem consumers
- Collectors (`@baos/collector`) — Formula1 implementado, outros stubs
- Raw Content (`raw_contents`) — payload imutável
- Content Items (`content_items`) — conteúdo normalizado
- Editorial Knowledge (`editorial_knowledge`) — extração LLM em JSON
- LLM Abstraction (`@baos/llm-gateway`) — OpenAI, Claude, Gemini
- Providers — configuráveis via ENV
- Banco PostgreSQL + Prisma — 6 models, 4 enums, 5 migrations
- Agent Runtime (`@baos/agent-runtime`) — scaffold, não utilizado
- Redis — health check apenas, sem filas

---

## Roadmap de Refatoração

### Fase A — Execution Foundation (S07–S08, ~4 semanas)

```
S07: BullMQ setup
  ├── Filas: collect, knowledge, workflow
  ├── API: 202 Accepted pattern
  ├── Workers: base consumer framework
  └── RunEvents: tabela + logging básico

S08: Agent Runtime activation
  ├── Registrar knowledge.extractor.v1
  ├── Registrar collect.formula1.v1
  ├── Migrar KnowledgeExtractionAgent → packages/agents/
  ├── AgentRuntime.execute() em workers
  └── Testes: provider, validation, persistence, reprocess, fallback
```

### Fase B — Knowledge Graph (S09–S10, ~4 semanas)

```
S09: Entity/Fact/Relation
  ├── Migration: entities, facts, relations
  ├── EditorialKnowledge → staging (imutável)
  ├── knowledge.linker.v1 agent
  ├── Event: content.ingested → auto-extract
  └── pgvector extension (preparação)

S10: Domain Config
  ├── configs/tenants/box-aberto/domain-profile.yaml
  ├── DomainProfile loader + cache
  ├── Entity types configuráveis
  └── Remover motorsport types do schema core
```

### Fase C — Editorial Loop (S11–S14, conforme roadmap)

```
S11: Intelligence Context (TrendCandidate, scoring)
S12: Editorial Director + Content Planner
S13: Workflow Engine v1 (sequential steps + approval gate)
S14: Art Director + template system
```

### Fase D — Publishing & SaaS (S15–S22)

```
S15–S17: Publishing Agent, Analytics, E2E
S18–S22: Multi-tenant, RLS, IAM, segundo tenant
```

---

## ADRs Propostos

### ADR-025: EditorialKnowledge como documento de staging

| | |
|---|---|
| **Status** | Proposed |
| **Contexto** | PRD 003B persiste extração LLM como wide-row JSON. ADR-004 prevê Entity/Fact/Relation normalizado. |
| **Decisão** | `EditorialKnowledge` é **documento de staging imutável** (output bruto do extractor). Entity/Fact/Relation são a **memória canônica** produzida pelo Linking Agent. |
| **Motivo** | Preserva audit trail da extração; permite reprocessamento; grafo normalizado é queryável. |
| **Impacto** | Nova migration; Linking Agent obrigatório entre Extraction e consumo editorial. |
| **Prioridade** | P0 |
| **Risco de não executar** | Knowledge Linking inviável; Editorial Director consulta JSON não-normalizado. |

---

### ADR-026: Todo agente DEVE registrar-se no Agent Runtime

| | |
|---|---|
| **Status** | Proposed |
| **Contexto** | KnowledgeExtractionAgent é NestJS service, AgentRuntime está vazio. |
| **Decisão** | Toda unidade executora com contrato input/output registra-se como `AgentDefinition` no `AgentRegistry`. NestJS services são adapters, não agentes. |
| **Motivo** | Invocação uniforme (API/CLI/Worker/n8n); testabilidade; audit trail por agentId. |
| **Impacto** | Refatorar knowledge extraction; pattern para todos os agentes futuros. |
| **Prioridade** | P0 |
| **Risco de não executar** | 9 agentes com 9 patterns diferentes; integração n8n impossível. |

---

### ADR-027: Execução async-first para agentes LLM e I/O

| | |
|---|---|
| **Status** | Proposed |
| **Contexto** | API executa LLM e scraping síncronamente. |
| **Decisão** | Operações >2s ou com I/O externo são **async por padrão** (enqueue → 202). Sync permitido apenas para queries e agentes heurísticos rápidos. |
| **Motivo** | ADR-005; escala horizontal; retry; não bloquear HTTP threads. |
| **Impacto** | BullMQ obrigatório; API muda contrato de endpoints existentes. |
| **Prioridade** | P0 |
| **Risco de não executar** | Produção com timeouts; impossível processar 200 páginas F1 via API. |

---

### ADR-028: Entity types configuráveis via DomainProfile

| | |
|---|---|
| **Status** | Proposed |
| **Contexto** | Schema Zod hardcoded com `Driver`, `Track`, `Championship`. |
| **Decisão** | Core schema aceita `Person`, `Organization`, `Event`, `Concept`, `Product`, `Technology`, `Unknown`. Tipos de nicho (Driver, Circuit) vêm de `DomainProfile.entityTypes` e são validados em runtime. |
| **Motivo** | Plataforma genérica; Box Aberto configura motorsport types via YAML. |
| **Impacto** | Refatorar `knowledge-extraction.schema.ts`; loader de DomainProfile. |
| **Prioridade** | P1 |
| **Risco de não executar** | Cada nicho exige alteração de código. |

---

### ADR-029: Hierarquia Organization → Brand → Persona

| | |
|---|---|
| **Status** | Proposed |
| **Contexto** | Hoje só `Organization`. Futuro: Box Aberto pode ter múltiplas marcas (site, YouTube, Instagram) com personas distintas. |
| **Decisão** | Introduzir `Brand` (pertence a Organization) e `Persona` (pertence a Brand) como config, não como tabelas na Fase 1. JSON em `DomainProfile` até validar modelo. |
| **Motivo** | Editorial Director e Art Director precisam de tom/voz por canal. |
| **Impacto** | Schema futuro; DomainProfile expandido. |
| **Prioridade** | P2 |
| **Risco de não executar** | Refatoração dolorosa quando segundo canal for adicionado. |

---

### ADR-030: Agentes como packages, API como composition root

| | |
|---|---|
| **Status** | Proposed |
| **Contexto** | Lógica de agentes em `apps/api/src/modules/*/application/`. |
| **Decisão** | Implementações de agentes vivem em `packages/agents/*`. API e Workers apenas registram e invocam via AgentRuntime. |
| **Motivo** | Testabilidade sem NestJS; reuso entre API sync e Worker async; CLI genérica. |
| **Impacto** | Mover knowledge-extraction para package; pattern para todos. |
| **Prioridade** | P1 |
| **Risco de não executar** | Agentes acoplados ao framework; difícil testar e extrair. |

---

### ADR-031: Manter Workers como processo separado (não substituir por Agent Runtime)

| | |
|---|---|
| **Status** | Proposed |
| **Contexto** | Questão se Workers deveria ser substituído por Agent Runtime. |
| **Decisão** | Workers permanece como **processo de execução async**. Agent Runtime é **biblioteca** usada por API (sync) e Workers (async). |
| **Motivo** | Separação de concerns: transporte (fila) vs lógica (agente). Escala independente. |
| **Impacto** | Workers ganha consumers; não é substituído. |
| **Prioridade** | P1 |
| **Risco de não executar** | Confusão arquitetural; tentativa de rodar tudo na API. |

---

## Conclusão

O BAOS Studio tem **fundamentos corretos** para uma plataforma de agentes de mídia multi-tenant. As decisões documentadas (ADRs) são maduras e coerentes. A implementação das Sprints 1–3 entregou um **vertical slice funcional** (coleta → conteúdo → knowledge) que valida a visão.

O risco principal não é técnico — é **de drift**: continuar implementando agentes como services NestJS síncronos na API, sem ativar o Agent Runtime, o Workflow Engine e o knowledge graph normalizado. Cada sprint nesse modelo aumenta o custo de refatoração.

**Recomendação do Tech Lead:** Antes de iniciar o Editorial Director Agent (S12), investir 2 sprints (S07–S08) na **execution foundation** e 2 sprints (S09–S10) no **knowledge graph**. Isso desbloqueia todos os 9 agentes subsequentes com padrão uniforme, execução escalável e memória de conhecimento queryável.

A plataforma não é um agregador de notícias. O domínio já reflete isso no schema (`ContentItem`, `EditorialKnowledge`). Falta que a **arquitetura de execução** reflita a visão de **cérebro autônomo com dezenas de agentes** — e isso é questão de ativar o que já foi decidido, não de redesenhar.

---

## Referências

- [01 — Visão Geral](./01-visao-geral.md)
- [04 — Bounded Contexts](./04-bounded-contexts.md)
- [07 — Agentes](./07-agentes.md)
- [11 — Decisões Técnicas (ADRs)](./11-decisoes-tecnicas.md)
- [12 — Modelo de Dados](./12-modelo-de-dados.md)
- [Roadmap](../roadmap/ROADMAP.md)
