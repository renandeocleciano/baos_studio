# RFC-001 — Platform Vision

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-28 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Novos desenvolvedores, arquitetos, product engineers, investidores técnicos |
| **Relacionado** | [Architecture Review](../architecture/PRD-004A-architecture-review.md), [Roadmap](../roadmap/ROADMAP.md), [ADRs](../architecture/11-decisoes-tecnicas.md) |

---

## Resumo

Este documento define a **visão, o propósito e os princípios fundamentais** do BAOS Studio.

Não descreve implementação, código ou stack. Descreve **por que a plataforma existe**, **o que ela representa** e **como deve evoluir ao longo dos anos**.

Todo novo integrante da equipe deve ler este documento antes de qualquer outro material técnico.

---

## 1. Missão

**Permitir que qualquer organização de mídia opere como uma empresa inteligente — aprendendo continuamente, produzindo com qualidade e publicando em escala — sem depender de dezenas de ferramentas desconectadas ou de crescimento proporcional de equipe.**

O BAOS Studio existe para transformar informação bruta em conhecimento permanente, conhecimento em decisão editorial fundamentada, e decisão em conteúdo publicado — com rastreabilidade, auditabilidade e melhoria contínua.

---

## 2. Visão

Construir a **plataforma de referência mundial** para empresas de mídia baseadas em Inteligência Artificial.

Uma plataforma onde:

- Dezenas de organizações operam sobre o **mesmo núcleo tecnológico**
- Cada organização configura seu nicho, voz, canais e políticas **sem alterar código**
- Centenas de agentes especializados executam trabalho editorial de forma **determinística, contratada e auditável**
- O conhecimento acumulado é **permanente, estruturado e reutilizável** — não descartado a cada publicação
- Humanos permanecem no controle das decisões que importam, enquanto a máquina executa o que é repetível

O **Box Aberto** é o primeiro cliente. Não é o produto. É a prova de que a plataforma funciona.

---

## 3. Filosofia

### 3.1 A plataforma é um cérebro, não uma ferramenta

Empresas de mídia não precisam de mais um CMS, mais um agregador de notícias ou mais um gerador de posts. Precisam de um **sistema nervoso** que:

1. **Percebe** o mundo (coleta)
2. **Aprende** com o que percebe (conhecimento)
3. **Compreende** o que importa (inteligência)
4. **Decide** o que fazer (editorial)
5. **Cria** o que deve existir (arte e mídia)
6. **Age** no mundo (publicação)
7. **Reflete** sobre os resultados (analytics)
8. **Melhora** com o tempo (feedback loop)

Cada etapa é responsabilidade de agentes especializados. Nenhum agente faz tudo.

### 3.2 Configuração sobre customização

Novos clientes não devem exigir fork de código. Devem exigir **configuração**: taxonomia, fontes, tom de voz, canais, políticas editoriais, templates visuais.

O código é genérico. O comportamento é específico.

### 3.3 Determinismo sobre autonomia opaca

Agentes de IA não são chatbots livres. São **executores com contrato**: entrada validada, saída validada, responsabilidade delimitada.

Autonomia sem contrato é impossível de testar, auditar e escalar.

### 3.4 Conhecimento antes de opinião

A plataforma separa rigidamente:

- **O que sabemos** (Knowledge)
- **O que decidimos publicar** (Editorial)
- **Como apresentamos** (Art)
- **Onde publicamos** (Publishing)

Um agente de extração de conhecimento nunca sugere formato. Um agente editorial nunca inventa fatos.

### 3.5 Human-in-the-loop por design

Publicação automática é configurável, mas **nunca é o default na Fase 1**.

Decisões irreversíveis (publicar, comprometer reputação de marca) passam por gates humanos explícitos no workflow — não por "bom senso" de um modelo de linguagem.

### 3.6 Longevidade sobre atalhos

Toda decisão arquitetural deve permanecer correta em cinco anos. Preferimos fundação sólida a demos frágeis. Preferimos pacotes reutilizáveis a services acoplados ao framework.

---

## 4. O problema que resolvemos

### 4.1 O caos operacional da mídia moderna

Empresas de mídia enfrentam simultaneamente:

| Pressão | Consequência |
|---|---|
| Volume explosivo de fontes | Equipes não conseguem acompanhar |
| Múltiplos formatos e canais | Fragmentação de ferramentas e processos |
| Velocidade de publicação | Qualidade e fact-checking comprometidos |
| Conhecimento tribal | Saiu o jornalista, saiu o conhecimento |
| Escala sem receita proporcional | Headcount não escala linearmente com audiência |

### 4.2 A ilusão das ferramentas pontuais

Hoje uma redação típica opera com:

- Um agregador de RSS
- Um CMS
- Um Canva ou Figma
- Planilhas de pauta
- Ferramentas de analytics desconectadas
- ChatGPT aberto em abas paralelas

Nenhuma dessas ferramentas **aprende**, **relaciona**, **decide** ou **fecha o loop**.

### 4.3 O que o BAOS Studio resolve

Unifica o ciclo completo em uma plataforma onde:

- Conhecimento é **estruturado e permanente**
- Decisões editoriais são **fundamentadas em fatos rastreáveis**
- Produção é **orquestrada por workflows auditáveis**
- Resultados **retroalimentam** a inteligência editorial
- Múltiplas marcas e personas operam sobre a **mesma infraestrutura**

---

## 5. O que a plataforma é

O BAOS Studio é uma **plataforma de operação editorial autônoma** baseada em agentes de Inteligência Artificial.

É:

| Definição | Significado |
|---|---|
| **Plataforma** | Núcleo reutilizável por múltiplas organizações |
| **Operação editorial** | Cobre coleta → conhecimento → decisão → produção → publicação → aprendizado |
| **Autônoma** | Executa pipelines sem intervenção humana contínua |
| **Baseada em agentes** | Unidades especializadas com contratos explícitos |
| **Multi-tenant** | Isolamento por organização desde a fundação |
| **Configurável por nicho** | Domain Profile define taxonomia, voz, fontes e políticas |

### Pipeline conceitual oficial

```
Knowledge Source
        ↓
    Collector
        ↓
   Raw Content
        ↓
   Content Item
        ↓
Knowledge Extraction Agent
        ↓
Editorial Knowledge (staging)
        ↓
Identity Resolution Agent
        ↓
Knowledge Linking Agent
        ↓
   Knowledge Graph
        ↓
   Context Builder
        ↓
Editorial Director Agent
        ↓
Content Planner Agent
        ↓
  Art Director Agent
        ↓
Media Generation Agent
        ↓
  Publishing Agent
        ↓
  Analytics Agent
        ↓
 (feedback loop → Intelligence + Editorial)
```

Cada seta representa uma **capability** executada por **agentes** dentro de **workflows**, em **planes** distintos.

---

## 6. O que a plataforma não é

| Não é | Por quê |
|---|---|
| **Agregador de notícias** | Agrega conhecimento, não links. O valor está na memória estruturada. |
| **CMS tradicional** | Não gerencia páginas como produto principal. Produz e publica conteúdo. |
| **Gerador de posts** | Não existe "gerar um post". Existe um pipeline com decisões em cada etapa. |
| **Chatbot editorial** | Agentes não conversam livremente. Executam contratos. |
| **Produto de Formula 1 / motorsport** | Box Aberto valida a plataforma. O domínio é configurável. |
| **Framework agentic genérico** | Não é LangChain, AutoGPT ou CrewAI. Agentes vivem em pipelines determinísticos. |
| **Substituto de redatores** | Humanos aprovam, direcionam e são responsáveis. A máquina amplifica. |
| **Black box de IA** | Toda execução gera audit trail: prompts, respostas, custos, decisões. |

---

## 7. Princípios arquiteturais

Estes princípios governam todas as decisões técnicas. Violações exigem ADR de supersessão.

### P1 — Modular Monolith

Uma aplicação deployável com bounded contexts isolados. Workers assíncronos em processo separado. Extração para microservices apenas quando operação exigir.

### P2 — API como Gateway

A API valida, enfileira e consulta. Não executa trabalho pesado. Scraping, LLM e processamento longo rodam em workers.

### P3 — Agent Runtime como contrato único

Todo agente registra-se no runtime. API, CLI, workers e n8n invocam o mesmo contrato. Nenhum agente é chamado diretamente.

### P4 — Packages contêm lógica, Apps compõem

Lógica de negócio vive em `packages/`. Apps (`api`, `workers`) apenas compõem dependências e expõem interfaces.

### P5 — Conhecimento em grafo, não em documentos

`EditorialKnowledge` é staging (output bruto do LLM). A memória canônica é o **Knowledge Graph**: entidades, relações, evidências.

### P6 — Toda relação tem evidência

Nenhum relacionamento no grafo existe sem `Evidence` rastreável: fonte, URL, content item, confidence, data.

### P7 — Multi-tenancy estrutural

Toda entidade de negócio possui `organizationId`. Isolamento por linha. RLS no PostgreSQL na fase SaaS.

### P8 — Audit trail por execução

Toda execução gera `Execution` → `ExecutionStep` → `ExecutionArtifact`. Prompts, respostas, tokens, custos e logs são persistidos.

### P9 — Configuração versionada em dados

Domain Profile, prompts e workflows são dados versionados — não strings hardcoded em código.

### P10 — Evolução sem breaking changes

Agentes versionados por ID (`knowledge.extractor.v1` coexiste com `v2`). Novos tenants não quebram tenants existentes.

---

## 8. Princípios de IA

### IA-1 — Um gateway, múltiplos providers

Toda chamada a modelos de linguagem passa pelo LLM Gateway. Domínio nunca importa SDKs de terceiros.

### IA-2 — Structured output obrigatório

Agentes LLM retornam JSON validado contra schema. Nunca texto livre. Nunca Markdown.

### IA-3 — Policy por agente, não global

Cada agente define model, temperature, budget e fallback. O writer usa modelo capaz; o classifier usa modelo barato.

### IA-4 — Separação aprender / decidir / criar

| Agente | Pode usar LLM? | Pode decidir formato? | Pode decidir publicação? |
|---|---|---|---|
| Knowledge Extraction | Sim | Não | Não |
| Identity Resolution | Sim/Híbrido | Não | Não |
| Editorial Director | Sim | Não (decide pauta, não formato) | Não |
| Content Planner | Sim | Sim (plano de conteúdo) | Não |
| Art Director | Sim | Sim (direção visual) | Não |
| Publishing | Heurístico | Não | Sim (se policy permitir) |

### IA-5 — Prompts são IP do tenant

Prompts vivem no Prompt Registry, versionados, com override por organização. Código não contém prompts de produção.

### IA-6 — Falha isolada, pipeline contínuo

Falha de um agente não interrompe o sistema. Status `failed` é persistido. Próximos itens continuam.

### IA-7 — Custo rastreável

Tokens e custo estimado são registrados por execução. Quotas por tenant na fase SaaS.

### IA-8 — Rejeição de frameworks agentic como core

LangChain, AutoGPT, CrewAI e similares não orquestram a plataforma. Workflow Engine + Agent Runtime orquestram. Frameworks agentic são anti-pattern para accountability editorial.

---

## 9. Princípios editoriais

Estes princípios são invariantes da plataforma, independentemente do tenant.

### E1 — Fatos antes de narrativa

Todo conteúdo publicado deve ser fundamentado em fatos do Knowledge Graph com atribuição de fonte.

### E2 — Original intacto

Conteúdo coletado nunca é alterado pelos agentes de conhecimento. Traduções e extrações são camadas derivadas.

### E3 — Separação conhecimento / opinião editorial

O que foi aprendido (facts, entities, relationships) é separado do que foi decidido (brief, draft, angle, hook).

### E4 — Approval gate na Fase 1

Nenhum conteúdo é publicado automaticamente sem configuração explícita de `auto_publish: true` e, na Fase 1, gate humano obrigatório.

### E5 — Persona governa voz, não o modelo

Tom, linguagem, estilo e constraints vêm do Domain Profile / Persona — não de improviso do LLM.

### E6 — Analytics retroalimenta, não reescreve

Dados de performance informam Intelligence e Editorial. Não alteram retroativamente conhecimento histórico.

### E7 — Qualidade de conhecimento ≠ potencial editorial

`knowledgeQuality`, `technicalDepth` e `confidenceScore` medem o conhecimento extraído — nunca o "potencial de viralização".

---

## 10. Conceito de Organization

### Definição

Uma **Organization** é a unidade raiz de isolamento na plataforma. Representa uma empresa, grupo editorial ou cliente SaaS.

### Responsabilidades

- Isolamento de dados (todos os registros possuem `organizationId`)
- Ownership de configuração (Domain Profile)
- Ownership de quotas e planos (fase SaaS)
- Ownership de workflows, agentes customizados e prompts

### O que uma Organization possui

```
Organization
├── Domain Profile (nicho, taxonomia, políticas)
├── Brands (marcas dentro da organização)
│   └── Personas (vozes/canais por marca)
├── Knowledge Graph (memória permanente)
├── Editorial Memory (histórico de publicações e performance)
├── Workflows (pipelines configurados)
├── Executions (audit trail)
└── Content Items (conteúdo ingerido)
```

### Box Aberto

Box Aberto é uma Organization com `slug: box-aberto`. Configura motorsport como nicho via Domain Profile. Não há código específico de F1 no núcleo da plataforma.

---

## 11. Conceito de Persona

### Definição

Uma **Persona** representa uma voz editorial distinta dentro de uma marca. É quem "fala" com a audiência em um canal específico.

### Exemplos (Box Aberto)

| Persona | Canal | Tom |
|---|---|---|
| Box Aberto Site | Website / blog | Informal-técnico, long-form |
| Box Aberto Instagram | Instagram | Visual, conciso, engajador |
| Box Aberto YouTube | YouTube | Narrativo, storytelling |

### O que uma Persona define

- Tom de voz (`voice.tone`)
- Linguagem (`voice.language`)
- Constraints de formato por canal
- Políticas de hashtags, CTAs, comprimento
- Templates visuais preferenciais

### Hierarquia

```
Organization
  └── Brand (ex: "Box Aberto")
        └── Persona (ex: "Box Aberto Instagram")
```

Personas não são usuários humanos. São **configurações de comportamento editorial** que agentes consultam ao produzir conteúdo.

---

## 12. Conceito de Knowledge

### Definição

**Knowledge** é a memória permanente e estruturada da plataforma. Representa tudo aquilo que a organização aprendeu com o mundo — não o que decidiu publicar.

### Camadas de conhecimento

| Camada | O que é | Quem escreve | Quem lê |
|---|---|---|---|
| **Raw Content** | Payload imutável da fonte | Collector | Ninguém (audit only) |
| **Content Item** | Conteúdo normalizado | Ingestion Pipeline | Knowledge agents |
| **Editorial Knowledge** | Staging doc do LLM | Knowledge Extraction Agent | Linking Agent apenas |
| **Canonical Entity** | Entidade resolvida (ex: "Lewis Hamilton") | Identity Resolution Agent | Todos os agentes downstream |
| **Knowledge Graph** | Nós, arestas, evidências | Knowledge Linking Agent | Editorial, Intelligence, Analytics |
| **Editorial Memory** | Histórico de publicações e performance | Publishing + Analytics | Editorial Director, Intelligence |

### Princípio fundamental

> Agentes editoriais **nunca** leem `EditorialKnowledge` diretamente.
> Eles leem o **Knowledge Graph** e a **Editorial Memory**.

### Identity Resolution

Antes do grafo, entidades passam por resolução de identidade:

```
"Lewis Hamilton" = "Hamilton" = "Sir Lewis Hamilton"
        ↓
CanonicalEntity (id único, aliases, confidence)
```

Isso impede duplicação e permite acumulação de conhecimento cross-content.

### Evidence

Toda relação no grafo possui evidência:

```
Hamilton —[DRIVES_FOR]→ Ferrari
  Evidence:
    - source: formula1.com
    - url: https://...
    - contentItemId: uuid
    - confidence: 0.92
    - observedAt: 2026-06-28
```

Sem evidência, sem relação.

---

## 13. Conceito de Capability

### Definição

Uma **Capability** é um domínio funcional da plataforma — um "departamento digital" com responsabilidades delimitadas.

### Capabilities oficiais

| Capability | Responsabilidade | Exemplos de agentes |
|---|---|---|
| **collect** | Ingerir conteúdo de fontes externas | `collect.formula1.v1`, `collect.rss.v1` |
| **knowledge** | Extrair e estruturar conhecimento | `knowledge.extractor.v1`, `knowledge.linker.v1` |
| **identity** | Resolver entidades canônicas | `identity.resolver.v1` |
| **intelligence** | Detectar tendências e oportunidades | `intelligence.trend-scorer.v1` |
| **editorial** | Decidir e planejar conteúdo | `editorial.director.v1`, `editorial.planner.v1` |
| **art** | Direcionar e compor arte visual | `art.director.v1`, `art.template-filler.v1` |
| **media** | Gerar mídia (imagem, vídeo) | `media.image-generator.v1` |
| **publishing** | Distribuir conteúdo em canais | `publish.agent.v1` |
| **analytics** | Medir performance e retroalimentar | `analytics.agent.v1` |

### Regras

1. Cada agente pertence a **exatamente uma** capability
2. Capabilities não invocam outras capabilities diretamente — o Workflow orquestra
3. Capabilities podem ter múltiplos agentes (versões, especializações)
4. Novas capabilities exigem ADR

---

## 14. Conceito de Workflow

### Definição

Um **Workflow** é a orquestração determinística de agentes e gates. Define **quando** e **em que ordem** o trabalho acontece.

### O que um workflow define

```yaml
# Conceitual
workflow: daily-editorial-pipeline
steps:
  - id: collect-sources
    type: agent
    agent: collect.formula1.v1

  - id: extract-knowledge
    type: agent
    agent: knowledge.extractor.v1
    input:
      contentItemId: '{{steps.collect-sources.output.latestItemId}}'

  - id: score-trends
    type: agent
    agent: intelligence.trend-scorer.v1

  - id: human-approval
    type: gate
    gate: approval
    required: true

  - id: publish
    type: agent
    agent: publish.agent.v1
```

### O que um workflow NÃO é

- Não é um agente
- Não é um script ad-hoc
- Não é substituído por n8n como orquestrador core (n8n é adapter periférico)

### Tipos de step

| Tipo | Função |
|---|---|
| `agent` | Invoca um agente via Agent Runtime |
| `gate` | Pausa para aprovação humana ou condição |
| `parallel` | Executa steps em paralelo |
| `condition` | Branching baseado em output anterior |

### Escopo

- **Platform workflows**: pipelines built-in disponíveis a todos
- **Tenant workflows**: customizados por organização

---

## 15. Conceito de Agent

### Definição

Um **Agent** é uma unidade executora especializada com contrato explícito de entrada e saída. É a menor unidade de inteligência da plataforma.

### Anatomia de um agente

```
AgentDefinition
├── id              "knowledge.extractor.v1"
├── name            "Knowledge Extraction Agent"
├── version         "1.0.0"
├── capability      knowledge
├── description     "Extrai conhecimento estruturado de Content Items"
├── implementation  llm | heuristic | hybrid
├── inputSchema     Zod/JSON Schema
├── outputSchema    Zod/JSON Schema
├── metadata        tags, avgLatency, avgCost
└── execute()       função pura com contrato
```

### O que um agente é

- Especialista em **uma** responsabilidade
- Testável isoladamente
- Versionável sem breaking changes
- Invocável por API, CLI, worker, cron ou n8n
- Auditável por execução

### O que um agente não é

| Anti-pattern | Por quê |
|---|---|
| Super-agent (collect + write + publish) | Indivisível, untestable, un-auditable |
| Chatbot autônomo | Sem contrato, sem schema, sem accountability |
| Wrapper genérico de LLM | LLM Gateway já abstrai providers |
| Orquestrador | Isso é Workflow Engine |
| Decisor de publicação (knowledge agent) | Violação de bounded context |

### Regra de ouro

> Agentes nunca se chamam diretamente.
> Workflows os invocam. Runtime os executa.

---

## 16. Conceito de Plane

### Definição

Um **Plane** (camada de execução) é um nível de abstração arquitetural que agrupa responsabilidades por tipo de interação com o sistema. Planes não são módulos de código — são a forma como pensamos a separação de concerns.

### Os cinco planes oficiais

```
┌─────────────────────────────────────────────────────────────┐
│                 INVOCATION PLANE                             │
│  Como o trabalho entra no sistema                            │
│  REST API · CLI · n8n Webhook · Cron                         │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                 ORCHESTRATION PLANE                          │
│  Como o trabalho é coordenado                                  │
│  Workflow Engine · Agent Runtime · Execution Audit             │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                 EXECUTION PLANE                              │
│  Onde o trabalho roda                                          │
│  API (sync, <2s) · Workers (async, long-running)              │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                 CAPABILITY PLANE                             │
│  O que é executado (lógica pura)                             │
│  Agents · Collectors · Pipelines · LLM Gateway               │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                 DATA PLANE                                   │
│  O que persiste                                              │
│  PostgreSQL · Redis · Object Storage                         │
└─────────────────────────────────────────────────────────────┘
```

### Regras por plane

| Plane | Pode | Não pode |
|---|---|---|
| **Invocation** | Validar input, criar Execution, enfileirar | Executar LLM, scraping |
| **Orchestration** | Resolver agentes, validar schemas, registrar audit | Lógica de domínio |
| **Execution** | Rodar workers, gerenciar filas, retry | Decisões editoriais |
| **Capability** | Lógica de negócio pura, sem framework | Acesso HTTP direto |
| **Data** | Persistir, queryar, isolar por tenant | Lógica de aplicação |

### Por que planes importam

Planes garantem que a plataforma escale para centenas de agentes sem que cada novo agente invente seu próprio padrão de invocação, execução ou persistência.

Um desenvolvedor que entende planes entende **onde** colocar qualquer nova funcionalidade.

---

## 17. Roadmap estratégico

### Horizonte 1 — Foundation (Ano 1, Q3–Q4 2026)

**Objetivo:** Provar que o pipeline funciona end-to-end para Box Aberto.

| Milestone | Entregável |
|---|---|
| Execution Foundation | BullMQ, Workers, Agent Runtime, audit trail |
| Knowledge Brain | Extração, identity resolution, linking, knowledge graph |
| Editorial Loop | Director, planner, art, publishing com approval gate |
| Primeira publicação E2E | Conteúdo publicado com rastreabilidade completa |

**Critério de sucesso:** Box Aberto publica conteúdo autônomo (com aprovação humana) fundamentado em knowledge graph.

---

### Horizonte 2 — SaaS Readiness (Ano 2, Q1–Q2 2027)

**Objetivo:** Segundo tenant operando sem alteração de código.

| Milestone | Entregável |
|---|---|
| Multi-tenant hardening | IAM, RBAC, RLS, quotas |
| Admin UI | Domain Profile, workflows, agent config |
| Segundo tenant | Mídia de nicho diferente (ex: tech, finanças) |
| Multi-canal | Instagram, site, newsletter |
| Carrosséis | Templates multi-slide com brand validation |

**Critério de sucesso:** Dois tenants distintos operam simultaneamente com isolamento completo.

---

### Horizonte 3 — Scale & Intelligence (Ano 2–3, Q3 2027–2028)

**Objetivo:** Plataforma aprende e melhora autonomamente.

| Milestone | Entregável |
|---|---|
| Analytics loop | Performance → Intelligence → Editorial feedback |
| pgvector / semantic search | Busca semântica no knowledge graph |
| Auto-tuning de prompts | Evaluation suites por agente |
| 10+ tenants | Onboarding self-service |
| Marketplace de agents | Agentes community/terceiros |

**Critério de sucesso:** Plataforma demonstra melhoria mensurável de qualidade editorial via feedback loop.

---

### Horizonte 4 — Media Platform (Ano 3–4, 2028–2029)

**Objetivo:** Vídeo e mídia rica como first-class citizens.

| Milestone | Entregável |
|---|---|
| Video pipeline | Ingestão, transcrição, knowledge extraction de vídeo |
| Media Generation avançada | Vídeo, áudio, motion graphics |
| Real-time intelligence | Breaking news detection e publicação rápida |
| Global scale | Multi-região, CDN, compliance internacional |

**Critério de sucesso:** Box Aberto (ou tenant equivalente) produz e publica vídeo com qualidade editorial consistente.

---

### Horizonte 5 — Platform Ecosystem (Ano 4+, 2029+)

**Objetivo:** BAOS Studio como infraestrutura de mídia IA.

| Milestone | Entregável |
|---|---|
| Partner API | Terceiros constroem sobre a plataforma |
| Agent SDK | Desenvolvedores externos criam agentes |
| Vertical templates | "Mídia esportiva", "Mídia financeira" como presets |
| Enterprise | SLA, dedicated infra, custom models |

**Critério de sucesso:** Receita recorrente de dezenas de organizações sem proporcionalidade de engenharia.

---

## 18. Métricas de sucesso da plataforma

Estas métricas definem se a visão está sendo alcançada — independentemente de sprint ou feature.

| Métrica | O que mede |
|---|---|
| **Time-to-knowledge** | Tempo entre ingestão e knowledge graph atualizado |
| **Knowledge reuse rate** | % de publicações fundamentadas em facts do grafo |
| **Agent execution reliability** | Taxa de sucesso de execuções sem intervenção |
| **Cost per publication** | Custo total de LLM + infra por conteúdo publicado |
| **Tenant onboarding time** | Tempo para novo tenant operar (meta: < 1 dia) |
| **Human approval rate** | % de drafts aprovados sem reescrita significativa |
| **Cross-content entity linking** | Entidades conectadas entre múltiplos content items |
| **Audit completeness** | % de publicações com trail completo (source → fact → draft → publish) |

---

## 19. Glossário

| Termo | Definição |
|---|---|
| **BAOS Studio** | Nome da plataforma (Box Aberto Operating System) |
| **Organization** | Tenant raiz; unidade de isolamento |
| **Brand** | Marca dentro de uma organization |
| **Persona** | Voz/canal editorial de uma brand |
| **Domain Profile** | Configuração de nicho (taxonomia, fontes, políticas) |
| **Content Item** | Conteúdo normalizado ingerido de uma fonte |
| **Editorial Knowledge** | Documento staging do LLM; não é memória canônica |
| **Canonical Entity** | Entidade com identidade resolvida e aliases |
| **Knowledge Graph** | Grafo de nós, arestas e evidências |
| **Editorial Memory** | Histórico de publicações, performance e aprendizados |
| **Agent** | Unidade executora com contrato input/output |
| **Capability** | Domínio funcional (collect, knowledge, editorial, etc.) |
| **Workflow** | Orquestração determinística de agentes e gates |
| **Plane** | Camada arquitetural de execução (invocation, orchestration, etc.) |
| **Execution** | Registro auditável de uma execução completa |

---

## 20. Documentos relacionados

Leitura recomendada após este documento:

1. [Architecture Review (PRD-004A)](../architecture/PRD-004A-architecture-review.md) — estado atual e gaps
2. [Bounded Contexts](../architecture/04-bounded-contexts.md) — mapa de domínios
3. [Agentes](../architecture/07-agentes.md) — modelo detalhado de agentes
4. [Decisões Técnicas (ADRs)](../architecture/11-decisoes-tecnicas.md) — registro de decisões
5. [Roadmap](../roadmap/ROADMAP.md) — sprints e entregáveis

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-28 | Versão inicial — visão da plataforma |

---

> *"Não estamos construindo um produto. Estamos construindo o sistema operacional das empresas de mídia do futuro."*
