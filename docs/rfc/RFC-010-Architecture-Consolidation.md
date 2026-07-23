# RFC-010 — Architecture Consolidation Review

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-29 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Toda a equipe — referência oficial da arquitetura |
| **Relacionado** | RFC-001 a RFC-009 (todos) |

---

## Resumo

Este documento **consolida** a arquitetura definida nos RFCs 001–009. Não substitui os RFCs anteriores — eles permanecem como especificação detalhada. Este documento resolve **ambiguidades**, elimina **redundâncias conceituais**, classifica **horizontes** e define o **roadmap definitivo**.

Leia este documento **antes** de implementar qualquer feature.

**Princípio de consolidação:**

> A visão é ambiciosa. A implementação é incremental. Este documento diz o que é verdade **agora**, o que é verdade **no alvo**, e o que **não precisa existir ainda**.

---

## 1. Arquitetura consolidada em uma página

### 1.1 Pipeline oficial (alvo)

```
Organization + Editorial Identity
        ↓
   Editorial Knowledge (staging)
        ↓
   Editor-in-Chief → Editorial Decision
        ↓
   Editorial Director → Editorial Package (mandato)
        ↓
   Content Planner → Story Package (narrativa)
        ↓
   Art Director → Creative Package (direção visual)
        ↓
   Media Generation → Media Package (assets)
        ↓
   Publisher → Publication
        ↓
   Analytics → Editorial Memory
```

### 1.2 Pipeline Horizonte 1 (realidade implementável agora)

```
Organization + DomainProfile (monolítico)
        ↓
   Collect → Content Item → Editorial Knowledge
        ↓
   editorial.director.v1  ─┐  (história + formato combinados)
   editorial.planner.v1   ─┤  → EditorialPackage (monólito)
   art.director.v1         ─┘
        ↓
   [Approval Gate manual]
        ↓
   Image Generation (próximo passo)
        ↓
   Publish manual / primeiro canal
```

### 1.3 Diagrama de camadas consolidado

```mermaid
flowchart TB
    subgraph CONFIG["Configuração — permanente"]
        ORG["Organization"]
        EI["Editorial Identity"]
        VI["Visual Identity"]
        BR["Brand"]
        CH["Channels"]
    end

    subgraph KNOWLEDGE["Knowledge — percepção"]
        KS["Knowledge Sources"]
        CI["Content Items"]
        EK["Editorial Knowledge"]
    end

    subgraph DECISION["Decisão — juízo editorial"]
        EIC["Editor-in-Chief<br/>(componente)"]
        DEC["Editorial Decision"]
    end

    subgraph PRODUCTION["Produção — artefatos"]
        ED["Editorial Director"]
        EP["Editorial Package"]
        CP["Content Planner"]
        SP["Story Package"]
        AD["Art Director"]
        CRP["Creative Package"]
        MG["Media Generation"]
        MP["Media Package"]
    end

    subgraph DELIVERY["Entrega"]
        PR["Presenter<br/>(opcional)"]
        PUB["Publisher"]
        PUBL["Publication"]
    end

    subgraph FEEDBACK["Feedback"]
        ANA["Analytics"]
        EM["Editorial Memory"]
    end

    subgraph INFRA["Infraestrutura transversal"]
        EX["Execution (audit)"]
        AR["Agent Runtime"]
        WE["Workflow Engine"]
    end

    CONFIG --> KNOWLEDGE
    KNOWLEDGE --> DECISION
    DECISION --> PRODUCTION
    PRODUCTION --> DELIVERY
    DELIVERY --> FEEDBACK
    FEEDBACK -.-> DECISION
    INFRA -.-> KNOWLEDGE & DECISION & PRODUCTION & DELIVERY
```

---

## 2. Glossário canônico

Este glossário **resolve conflitos de nomenclatura** entre RFCs. Em caso de dúvida, prevalece esta tabela.

| Termo canônico | Significado | Não confundir com | RFC fonte |
|---|---|---|---|
| **Organization** | Tenant raiz — empresa de mídia | Canal, Brand | RFC-005 |
| **Brand** | Marca pública da organization | Organization | RFC-005 |
| **Editorial Identity** | Regras permanentes de produção editorial | Domain Profile (legado) | RFC-006 |
| **Visual Identity** | Tokens de design (cores, tipografia) | Visual Principles | RFC-005, RFC-006 |
| **Visual Principles** | Filosofia visual editorial | Visual Identity | RFC-006 |
| **Domain Profile** | **Legado H1** — config monolítica | Editorial Identity (alvo) | RFC-001, RFC-004 |
| **Presenter** | Ativo que comunica pacote aprovado | Persona (deprecated) | RFC-008 |
| **Persona** | **Deprecated** — voz por canal | Presenter | RFC-001 |
| **Editor-in-Chief** | **Componente** de inteligência editorial | Chief Editor (humano) | RFC-007 |
| **Chief Editor** | **Humano** que aprova no gate | Editor-in-Chief (componente) | RFC-007 §14.3 |
| **Editorial Decision** | Juízo: qual história contar | Editorial Package | RFC-007, RFC-009 |
| **Editorial Package** | Mandato de produção (formato + constraints) | Story Package | RFC-009 |
| **Story Package** | Narrativa (roteiro, CTA, sources) | Editorial Package | RFC-009 |
| **Creative Package** | Direção visual (prompts, composição) | Media Package | RFC-009 |
| **Media Package** | Assets gerados (imagens, vídeo) | Creative Package | RFC-009 |
| **EditorialPackage (H1)** | **Monólito** = mandate + script + artDirections | Packages separados (alvo) | Implementação |
| **Capability** | Unidade atômica de comportamento | Agent, Workflow | RFC-002 |
| **Agent** | Composição nomeada de capabilities | Capability isolada | RFC-001, RFC-003 |
| **Workflow Definition** | Orquestração infra (steps, filas) | Editorial Workflow | RFC-003 |
| **Editorial Workflow** | Processo de negócio ponta a ponta | Workflow Definition | RFC-009 |
| **Execution** | Unidade de audit trail | Run (sinônimo) | RFC-003, RFC-004 |
| **Functional Domain** | Agrupamento de capabilities (RFC-002) | Execution Plane (infra) | RFC-010 (renomeado) |
| **Context Builder** | Monta contexto de leitura para agentes | Context Assembler (mesmo papel) | RFC-004 |

### 2.1 Decisões de nomenclatura obrigatórias

| Decisão | Resolução | RFCs afetados |
|---|---|---|
| D1 | **Editor-in-Chief** = componente AI. **Chief Editor** = humano. | RFC-005 §7 usa "Editor-in-Chief" para humano → **supersedido** por esta decisão |
| D2 | **Persona** deprecated → **Presenter** é o termo canônico | RFC-001, RFC-002, RFC-004 |
| D3 | **Run** = sinônimo de **Execution** — usar Execution em código e docs novos | RFC-003, RFC-005 |
| D4 | RFC-002 "Execution Plane" (capabilities) → **Execution Audit Domain**; infra Execution Plane permanece RFC-003 | RFC-002 |
| D5 | `art.*` / `media.*` (RFC-001) → **`creative.*`** + **`distribution.*`** (RFC-002) canônicos | RFC-001 |
| D6 | **Domain Profile** permanece em H1; split para Editorial Identity + Visual Identity é alvo | RFC-005, RFC-006 |

---

## 3. Análise — Conceitos duplicados

### 3.1 Duplicações identificadas e resolução

| # | Duplicação | Onde | Resolução |
|---|---|---|---|
| DUP-1 | **Persona vs Presenter** | RFC-001/002/004 vs RFC-005/008 | Presenter absorve Persona. H1: campo `persona` no monólito = placeholder. Migrar para `presenterId` em H2 |
| DUP-2 | **Domain Profile vs Editorial Identity** | RFC-001/004 vs RFC-005/006 | H1: DomainProfile único. Alvo: split. Mapping table (§3.2) |
| DUP-3 | **Visual Identity vs Visual Principles** | RFC-005 vs RFC-006 | Coexistem: Identity = tokens; Principles = filosofia editorial |
| DUP-4 | **ContentBrief/ContentDraft vs Packages** | RFC-004 vs RFC-009 | Packages substituem Brief/Draft no alvo. Mapping (§3.3) |
| DUP-5 | **Editor-in-Chief humano vs componente** | RFC-005/006 vs RFC-007 | Nomenclatura split: Chief Editor / Editor-in-Chief (D1) |
| DUP-6 | **Context Builder vs Context Assembler** | RFC-004 vs RFC-007 | Mesmo papel. Nome canônico: **Context Builder** |
| DUP-7 | **EditorialPackage produtor** | RFC-007 diz Planner; RFC-009 diz Director | RFC-009 prevalece: Director → Editorial Package; Planner → Story Package |
| DUP-8 | **Capability (3 significados)** | RFC-001 domínio vs RFC-002 atômica vs RFC-005 policy | Três conceitos distintos — renomear RFC-005 para **Capability Policy** (já correto) |
| DUP-9 | **Workflow (infra vs negócio)** | RFC-003 vs RFC-009 | Qualificar sempre: Workflow Definition vs Editorial Workflow |
| DUP-10 | **Knowledge Scope vs SourceConfig** | RFC-005 vs RFC-004 | Mesmo conceito. SourceConfig é implementação H1 de Knowledge Scope |

### 3.2 Mapping Domain Profile → identidades (alvo)

| DomainProfile (H1) | Destino (alvo) |
|---|---|
| `voice.tone`, `voice.language` | Editorial Identity → `writingStyle` |
| `policies.*` | Editorial Identity → `editorialPrinciples`, `publishingPrinciples` |
| `config_snapshot.taxonomy` | Knowledge Scope → `domainTaxonomy` |
| `source_configs[]` | Knowledge Scope → `sources[]` |
| `channel_configs[]` | Channels (RFC-005) |
| Cores, tipografia (se existir) | Visual Identity |

### 3.3 Mapping entidades legadas → packages (alvo)

| RFC-004 (legado) | RFC-009 (alvo) |
|---|---|
| ContentBrief | Editorial Package |
| ContentDraft | Story Package |
| CreativeAsset (directions) | Creative Package |
| CreativeAsset (binários) | Media Package |
| Publication | Publication (inalterado) |

### 3.4 Mapping monólito H1 → packages (alvo)

```
EditorialPackage (implementação H1)
├── editorialTitle, format, tone, objective  →  Editorial Package (mandate)
├── script[], hook, cta, sources             →  Story Package
├── slideArtDirections[]                     →  Creative Package
└── (futuro) assets[]                        →  Media Package
```

---

## 4. Análise — Fronteiras e SRP

### 4.1 Matriz de responsabilidade única (consolidada)

| Componente | Pergunta | Produz | Não faz |
|---|---|---|---|
| **Editorial Identity** | Como produzimos? | Config permanente | Decidir pauta |
| **Editor-in-Chief** | Qual história? | Editorial Decision | Escrever, publicar |
| **Editorial Director** | Como executar? | Editorial Package | Selecionar história (alvo) |
| **Content Planner** | Qual roteiro? | Story Package | Direção visual |
| **Art Director** | Como visualizar? | Creative Package | Gerar imagens |
| **Media Generation** | Quais assets? | Media Package | Alterar narrativa |
| **Presenter** | Quem comunica? | Perfis + datasets | Decidir, escrever |
| **Publisher** | Como publicar? | Publication | Gerar mídia |
| **Chief Editor** | Aprovar? | Approval | Produzir conteúdo |

### 4.2 Violações de SRP identificadas

| Violação | Onde | Status | Ação |
|---|---|---|---|
| **V1** | `editorial.director.v1` decide história + formato (H1) | Aceito em H1 | Separar quando EIC existir (H2) |
| **V2** | `EditorialPackage` monólito mistura mandate + script + art | Aceito em H1 | Decompor em H2 (RFC-009 M2–M3) |
| **V3** | RFC-004 diz Editorial Director "decide o que publicar" | Supersedido | RFC-007/009: EIC decide história; Director decide formato |
| **V4** | RFC-006 Visual Principles vs RFC-005 Visual Identity | Não é violação | Camadas complementares — manter ambos |
| **V5** | 75 capabilities com 76% ⬜ | Over-spec H1 | Capability Catalog é inventário; implementar sob demanda |

### 4.3 Exceção documentada — R3 vs EIC

RFC-004 regra R3: agentes editoriais não leem Editorial Knowledge diretamente.

**Exceção consolidada:** O componente **Editor-in-Chief** (não é agente) **pode** ler Editorial Knowledge. Agentes de produção (Director, Planner) leem apenas Decision + packages upstream.

---

## 5. Classificação por horizonte

### 5.1 H1 — Obrigatório (entregar valor ao Box Aberto)

Objetivo H1: **Primeiro ciclo editorial completo** — da coleta à publicação de um carrossel Instagram.

| Componente | Justificativa |
|---|---|
| Organization + DomainProfile (seed Box Aberto) | Tenant e config mínima |
| Knowledge Sources + Collect | Percepção do mundo (F1) |
| Content Items + Editorial Knowledge | Staging de conhecimento |
| `knowledge.extractor.v1` | Extração LLM |
| Agent Runtime + Execution audit | Infra de execução |
| `editorial.director.v1` + `editorial.planner.v1` + `art.director.v1` | Loop editorial (combinado) |
| EditorialPackage monólito | Artefato único H1 |
| Image Generation (`creative.generate-image`) | Próximo passo imediato — carrossel visual |
| Storage de assets | `BAOS_STORAGE_ROOT` |
| Approval gate manual (API flag ou status) | RFC-001 E4 — humano aprova |
| Publish primeiro canal (manual ou API Instagram) | Fechar o loop |
| Editorial Identity mínima (via DomainProfile JSON) | Tom e políticas sem split |

### 5.2 H2 — Próximo passo

| Componente | Justificativa |
|---|---|
| Editor-in-Chief component + Editorial Decision | Separar decisão de execução |
| Decomposição Story Package + Creative Package | Contratos RFC-009 |
| Media Package formalizado | Separar directions de assets |
| Workflow Engine (orquestração YAML) | Substituir sync API por workflow |
| Editorial Identity como entidade versionada | Split DomainProfile |
| Visual Identity como entidade | Tokens de design |
| Presenter (sem datasets completos) | Communication Profile básico |
| Capability Policy runtime | Feature flags por org |
| Knowledge linking (grafo básico) | Identity resolution mínima |
| Context Builder | Read model para agentes |
| Editorial Memory (append-only) | Fechar ciclo feedback |
| Chief Editor IAM binding | Governança humana formal |

### 5.3 H3 — Estratégico

| Componente | Justificativa |
|---|---|
| Presenter datasets (image/video) + TTS | Vídeo com apresentador |
| Presenter Selection Engine | Automático |
| Intelligence plane (trends, urgency) | Priorização de pautas |
| Multi-tenant SaaS + quotas | Produto comercial |
| Analytics loop → EIC input | Feedback automatizado |
| Competitive intelligence | Originalidade |
| Video Generation + lip sync | YouTube, Reels com presenter |
| Multi-brand por organization | Holding |
| 75-capability catalog completo | Maturidade plataforma |
| Auto-publish com policy | Escala |

### 5.4 Tabela consolidada

| Componente | H1 | H2 | H3 |
|---|:---:|:---:|:---:|
| Organization | ✅ | | |
| DomainProfile (monolítico) | ✅ | | |
| Editorial Identity (split) | | ✅ | |
| Visual Identity (entidade) | | ✅ | |
| Brand (entidade) | | ✅ | |
| Collect + Ingest | ✅ | | |
| Editorial Knowledge | ✅ | | |
| Knowledge Graph | | ✅ | |
| Editor-in-Chief component | | ✅ | |
| Editorial Director (formato only) | | ✅ | |
| Content Planner | ✅ | | |
| Art Director | ✅ | | |
| EditorialPackage monólito | ✅ | | |
| Story + Creative + Media Packages | | ✅ | |
| Image Generation | ✅ | | |
| Video Generation | | | ✅ |
| Presenter | | ✅ | |
| Presenter datasets | | | ✅ |
| Publisher + Publication | ✅ | | |
| Approval Gate (formal) | ✅ | | |
| Editorial Memory | | ✅ | |
| Analytics | | ✅ | |
| Workflow Engine | | ✅ | |
| Capability Policy | | ✅ | |
| Intelligence | | | ✅ |
| Chief Editor IAM | | ✅ | |
| SaaS / multi-tenant | | | ✅ |

---

## 6. Análise — Overengineering

### 6.1 Sofisticado demais para o momento

| Conceito | Por quê adiar | Quando |
|---|---|---|
| 4 packages separados | Monólito funciona; split é refactor | H2 |
| Editor-in-Chief component | Director faz ambos em H1 | H2 |
| 75 capabilities catalogadas | 76% não implementadas; inventário prematuro | Implementar sob demanda |
| Capability Policy runtime | Uma org (Box Aberto) | H2 SaaS |
| Presenter Image/Video datasets | Texto + imagens genéricas primeiro | H2/H3 |
| Workflow Scope + versioning | Sync API suficiente em H1 | H2 |
| Semantic search no grafo | Staging LLM suficiente | H2 |
| Success Metrics automáticos | Manual primeiro | H2 |
| Presenter Selection Engine | Seleção manual/channel default | H3 |
| Competitive intelligence | Originalidade manual no EIC | H3 |

### 6.2 Simplificações aprovadas

| Simplificação | Detalhe |
|---|---|
| **S1** | H1 usa **um artefato** (`EditorialPackage`) com seções internas mapeáveis |
| **S2** | H1 usa **DomainProfile JSON** em vez de Editorial Identity versionada |
| **S3** | H1 **não separa** EIC — Director absorve decisão de história |
| **S4** | Capability Catalog é **inventário**, não contrato de implementação |
| **S5** | Approval gate H1 = **campo status** no package (`draft` → `approved`) |
| **S6** | Publish H1 = **endpoint manual** ou export; não precisa de Publisher agent completo |
| **S7** | Presenter H1 = **campo string** `persona` no package; entidade Presenter em H2 |
| **S8** | Workflow H1 = **orquestração síncrona** na API; Workflow Engine em H2 |

### 6.3 O que NÃO simplificar (preservar visão)

| Preservar | Por quê |
|---|---|
| Separação Knowledge / Editorial / Creative / Distribution | Core da arquitetura |
| Agent Runtime como executor único | Accountability |
| Execution audit trail | Rastreabilidade |
| Editorial Knowledge como staging (R3) | Qualidade de conhecimento |
| Multi-tenant `organizationId` em tudo | SaaS futuro |
| Contratos de packages (mesmo se monólito em H1) | Migração sem rewrite |
| Chief Editor humano no gate | RFC-001 E4 |

---

## 7. Análise — Fluxo editorial

### 7.1 Passos desnecessários em H1

| Passo (alvo) | Necessário em H1? | Alternativa H1 |
|---|---|---|
| Editor-in-Chief | Não | Director absorve |
| Editorial Decision (artefato) | Não | Metadados no package |
| Editorial Package separado | Não | `format` no monólito |
| Story Package separado | Não | `script` no monólito |
| Creative Package separado | Não | `slideArtDirections` no monólito |
| Presenter resolve | Não | Campo `persona` string |
| Analytics | Não | Manual |
| Editorial Memory | Não | Defer H2 |

### 7.2 Etapas que podem ser unificadas (H1 only)

```
UNIFICADO H1:
  EditorialKnowledge
    → [director + planner + art-director] (sync)
    → EditorialPackage (monólito)
    → [image-gen]
    → [manual approve]
    → [manual publish]
```

### 7.3 Etapas faltando no fluxo H1

| Etapa faltando | Prioridade | Notas |
|---|---|---|
| **Image Generation** | 🔴 Crítica | `slideArtDirections` existem sem imagens |
| **Approval status** | 🔴 Crítica | Package nasce `completed` — precisa `draft`/`approved` |
| **Publication entity** | 🟡 Alta | Registrar o que foi publicado |
| **Storage integration** | 🔴 Crítica | Persistir assets gerados |
| **Retry/idempotência no loop editorial** | 🟡 Média | Execução sync frágil |

### 7.4 Fluxo consolidado — alvo vs H1

```mermaid
flowchart TB
    subgraph H1["Horizonte 1 (implementar agora)"]
        H1A["Collect"] --> H1B["Extract"]
        H1B --> H1C["Director + Planner + Art<br/>(sync, monólito)"]
        H1C --> H1D["EditorialPackage"]
        H1D --> H1E["Image Gen"]
        H1E --> H1F["Approve"]
        H1F --> H1G["Publish"]
    end

    subgraph TARGET["Alvo (RFC-009)"]
        T1["EIC"] --> T2["Decision"]
        T2 --> T3["Director → EP"]
        T3 --> T4["Planner → SP"]
        T4 --> T5["Art → CP"]
        T5 --> T6["Media Gen → MP"]
        T6 --> T7["Publisher → Publication"]
        T7 --> T8["Memory"]
    end

    H1 -.->|"evolui para"| TARGET
```

---

## 8. Análise — Modelo organizacional

### 8.1 Veredito por conceito

| Conceito | Correto? | Melhoria |
|---|---|---|
| **Organization** | ✅ Sim | Manter como raiz. Expandir campos (mission, values) em H2 |
| **Brand** | ✅ Sim | H1: implícito em DomainProfile. H2: entidade explícita |
| **Editorial Identity** | ✅ Sim | H1: subset do DomainProfile. H2: entidade versionada |
| **Editor-in-Chief** | ⚠️ Nome duplo | Renomear humano → **Chief Editor**. Componente → **Editor-in-Chief** |
| **Presenter** | ✅ Sim | H2. H1: string `persona` no package é suficiente |

### 8.2 Modelo organizacional consolidado

```
Organization
├── Editorial Identity v{N}     (regras editoriais — RFC-006)
├── Visual Identity             (tokens — RFC-005)
├── Brand
│   └── Presenters[]            (H2+ — RFC-008)
├── Channels[]
├── Knowledge Scope / Sources[]
├── Workflow Scope              (H2+)
├── Capability Policy           (H2+)
└── Chief Editor (human role)   (H2+ — RFC-005, renomeado)
```

### 8.3 O que remover do modelo

| Remover / deprecar | Substituir por |
|---|---|
| Persona (entidade) | Presenter |
| Domain Profile (alvo) | Editorial Identity + Visual Identity + Knowledge Scope |
| Editor-in-Chief (humano) como nome | Chief Editor |

---

## 9. Análise — Modelo editorial (packages)

### 9.1 Os contratos fazem sentido?

| Package | Faz sentido? | Redundância? | Veredito |
|---|---|---|---|
| **Editorial Decision** | ✅ | Nenhuma com packages | Manter — juízo puro, sem formato |
| **Editorial Package** | ✅ | Sobrepõe `format` do monólito H1 | Manter — mandate de produção |
| **Story Package** | ✅ | Sobrepõe `script` do monólito H1 | Manter — narrativa isolada |
| **Creative Package** | ✅ | Sobrepõe `slideArtDirections` | Manter — direção sem assets |
| **Media Package** | ✅ | Nova — não existe em H1 | Manter — único com binários |

### 9.2 Redundância entre packages

**Não há redundância conceitual** — há **sobreposição temporária** no monólito H1.

Regra consolidada:

> Cada package tem **um produtor**, **um consumidor primário** e **proibições explícitas** (RFC-009 §5–8). O monólito H1 é **projeção** dos packages, não modelo alternativo.

### 9.3 Estados consolidados

| Artefato | Estados canônicos |
|---|---|
| Editorial Decision | `approved`, `rejected` |
| Editorial Package | `draft`, `approved`, `rejected`, `in_production`, `archived` |
| Story Package | `draft`, `in_review`, `approved`, `rejected`, `revision`, `in_production`, `archived` |
| Creative Package | `draft`, `in_review`, `approved`, `rejected`, `in_production`, `archived` |
| Media Package | `generating`, `generated`, `failed`, `in_review`, `approved`, `ready_to_publish`, `archived` |
| Publication | `scheduled`, `publishing`, `published`, `failed`, `archived` |
| **EditorialPackage (H1)** | `draft`, `completed`, `approved`, `rejected`, `published`, `failed` |

---

## 10. Matriz de supersessão

Quando RFCs conflitam, prevalece RFC-010. Detalhes permanecem nos RFCs originais.

| Seção | RFC original | Status | Prevalece |
|---|---|---|---|
| Persona como conceito ativo | RFC-001 §11 | Deprecated | Presenter (RFC-008) |
| Editor-in-Chief = humano | RFC-005 §7 | Renomeado | Chief Editor (humano) |
| Editor-in-Chief = componente | RFC-007 | Canônico | Editor-in-Chief (componente) |
| Editorial Director seleciona história | RFC-004 §4.9 | H1 only | EIC seleciona (alvo) |
| ContentBrief / ContentDraft | RFC-004 §4.10 | Deprecated (alvo) | Packages (RFC-009) |
| EditorialPackage produtor = Planner | RFC-007 §17.2 | Errado | Director → EP; Planner → SP |
| 10 capabilities RFC-001 §13 | RFC-001 | Subset | RFC-002 catalog (inventário) |
| art/media plane naming | RFC-001 §12 | Deprecated | creative/distribution (RFC-002) |
| Execution Plane (capabilities) | RFC-002 §1 | Renomeado | Execution Audit Domain |
| Domain Profile monolítico | RFC-001, RFC-004 | H1 only | Split identities (alvo) |
| "approved Editorial Package" para Presenter | RFC-008 §9.3 | Ajustado | Story Package `approved` antes de Art/Presenter |
| 75 capabilities obrigatórias | RFC-002 | Inventário | Implementar sob demanda |

---

## 11. Roadmap definitivo

### 11.1 Horizonte 1 — "Primeiro carrossel publicado"

**Objetivo:** Box Aberto produz e publica um carrossel Instagram a partir de notícia coletada — com imagens geradas e aprovação humana.

**Valor entregue:**
- Prova de valor da plataforma para investidores e equipe
- Loop editorial visível ponta a ponta
- Base de código reutilizável para H2

**Componentes:**
- Collect → Extract → Editorial loop (3 agentes sync) → Image Gen → Approve → Publish

**Dependências:**
- OpenAI (LLM + DALL-E ou equivalente)
- PostgreSQL + storage local
- Box Aberto DomainProfile seed

**Riscos:**

| Risco | Mitigação |
|---|---|
| Sync API timeout (3+ LLM calls) | BullMQ queue para loop editorial |
| Image gen custo/latência | Batch por slide; cache |
| Qualidade de carrossel | Iterar prompts Art Director |
| Publish Instagram API | Fallback: export manual + publish manual |

**Critério de conclusão H1:**
> Um carrossel de 5 slides sobre notícia de F1, com imagens geradas, aprovado por humano, publicado no Instagram (ou exportado com publication record).

---

### 11.2 Horizonte 2 — "Plataforma editorial estruturada"

**Objetivo:** Decompor monólito, introduzir EIC, workflows, memória editorial e identidades versionadas.

**Valor entregue:**
- Arquitetura alinhada com RFC-009
- Múltiplas execuções paralelas via Workflow Engine
- Feedback loop Editorial Memory → decisões
- Base para segundo tenant (Box Tech)

**Componentes:**
- Editor-in-Chief + Editorial Decision
- Package split (Story, Creative, Media)
- Workflow Engine + workflow definitions
- Editorial Identity versionada
- Presenter entity (básico)
- Publication + Editorial Memory
- Chief Editor IAM
- Context Builder
- Knowledge linking básico

**Dependências:**
- H1 completo
- Migração monólito → packages (RFC-009 M1–M7)

**Riscos:**

| Risco | Mitigação |
|---|---|
| Big-bang refactor | Migração incremental M1–M7 |
| EIC quality | A/B Director vs EIC+Director |
| Workflow complexity | Começar com `full-editorial` único |

**Critério de conclusão H2:**
> Workflow YAML executa pipeline completo com EIC; packages separados; memory registra performance; segundo workflow configurável sem código.

---

### 11.3 Horizonte 3 — "Plataforma de mídia IA"

**Objetivo:** Escala multi-tenant, vídeo com presenter, intelligence, analytics loop.

**Valor entregue:**
- Produto SaaS comercializável
- Vídeo com apresentador (Maya)
- Priorização automática de pautas
- Múltiplas organizations operando

**Componentes:**
- Presenter datasets + TTS + Video Gen
- Intelligence plane
- Analytics → EIC feedback
- Capability Policy + quotas SaaS
- Multi-brand
- Auto-publish com policy
- Competitive intelligence

**Dependências:**
- H2 completo
- Infra de vídeo (GPU, providers)

**Riscos:**

| Risco | Mitigação |
|---|---|
| Custo de vídeo/presenter | Tier premium; opt-in |
| Consentimento voz/imagem | Legal framework antes de clone |
| Scope creep | Capability Policy limita por plano |

---

## 12. Arquitetura de agentes consolidada

### 12.1 Agentes implementados (H1)

| Agent ID | Papel | Input | Output |
|---|---|---|---|
| `collect.formula1.v1` | Coleta F1 | Source config | Raw Content |
| `knowledge.extractor.v1` | Extração | Content Item | Editorial Knowledge |
| `editorial.director.v1` | Decisão + formato (H1) | Editorial Knowledge | Format + metadata |
| `editorial.planner.v1` | Roteiro | Knowledge + format | Script + CTA |
| `art.director.v1` | Direção visual | Script | slideArtDirections |

### 12.2 Agentes H1 — próximos

| Agent ID | Papel | Input | Output |
|---|---|---|---|
| `creative.image-generator.v1` | Gera imagens | Creative directions + prompts | Image assets |
| `distribution.publisher.v1` | Publica | Story + Media + Channel | Publication |

### 12.3 Componentes (não agentes) — H2

| Component ID | Papel |
|---|---|
| `editor-in-chief` | Editorial Decision |
| `context-builder` | EditorialContext read model |
| `media-generation-engine` | Orquestra image/video/audio |
| `presenter-selection` | Recomenda presenter |

### 12.4 Diagrama de agentes vs componentes

```mermaid
flowchart TB
    subgraph AGENTS["Agents (Agent Runtime)"]
        C["collect.*"]
        K["knowledge.extractor.v1"]
        ED["editorial.director.v1"]
        CP["editorial.planner.v1"]
        AD["art.director.v1"]
        IG["creative.image-generator.v1"]
        PUB["distribution.publisher.v1"]
    end

    subgraph COMPONENTS["Platform Components (não Agent Runtime)"]
        EIC["editor-in-chief"]
        CB["context-builder"]
        MGE["media-generation-engine"]
    end

    subgraph INFRA["Infra"]
        WE["Workflow Engine"]
        EX["Execution audit"]
    end

    WE --> AGENTS & COMPONENTS
    AGENTS & COMPONENTS --> EX
```

---

## 13. Próximas implementações (ordenadas por prioridade)

Não são RFCs. São entregas de código.

### Sprint A — Image Generation (fecha gap crítico H1)

**Atualização:** Sprint A renomeado/repriorizado — ver [SPRINT-A-EDITORIAL-BRAIN-V2](../architecture/SPRINT-A-EDITORIAL-BRAIN-V2.md) (concluído). Image Generation passa a ser próximo sprint após validação editorial.

1. **Agent `creative.image-generator.v1`** — recebe `slideArtDirections[]`, gera imagem por slide via provider (OpenAI Images)
2. **Entidade `MediaAsset`** (ou seção `assets[]` no EditorialPackage) — `storageRef`, `slideIndex`, `format`
3. **Storage service** — salvar em `BAOS_STORAGE_ROOT`, retornar URL/path
4. **API `POST /editorial/packages/:id/render`** — dispara geração async (BullMQ `creative` queue)
5. **API `GET /editorial/packages/:id/assets`** — listar assets gerados

**Dependência:** EditorialPackage com `slideArtDirections` ✅ (já existe)

---

### Sprint B — Approval Gate (RFC-001 E4)

1. **Estados no EditorialPackage** — migrar `completed` → `draft`; adicionar `approved`, `rejected`
2. **API `POST /editorial/packages/:id/approve`** — transição `draft → approved`
3. **API `POST /editorial/packages/:id/reject`** — transição `draft → rejected` com motivo
4. **Bloqueio** — image generation e publish só com `status: approved`

---

### Sprint C — Publication (fecha loop H1)

1. **Entidade `Publication`** — `storyPackageRef` (packageId), `channelId`, `externalUrl`, `publishedAt`, `status`
2. **API `POST /editorial/packages/:id/publish`** — cria Publication (manual: recebe URL externa se publish manual)
3. **Adapter Instagram** (opcional H1) — ou documentar publish manual com registro

---

### Sprint D — Async Editorial Loop

1. **BullMQ queue `editorial`** — mover create package de sync para async
2. **Execution tracking** — registrar loop como Execution com steps (director, planner, art)
3. **API polling** — `GET /executions/:id` para acompanhar progresso
4. **Retry** — 2 tentativas em JSON inválido (padrão knowledge extractor)

---

### Sprint E — Image Gen integrado ao workflow

1. **Endpoint unificado** — `POST /editorial/workflows/produce` que enfileira: extract → plan → art → render
2. **Webhook ou polling** — notificar conclusão
3. **Idempotência** — mesmo `contentItemId` + `force=false` retorna package existente

---

### Sprint F — Editorial Identity v1 (prep H2)

1. **Seed `editorial-identity.yaml`** em `configs/tenants/box-aberto/`
2. **Loader** — DomainProfile carrega YAML na inicialização
3. **Injeção nos agentes** — `writingStyle`, `forbiddenContent` no prompt (substituir hints hardcoded)

---

### Sprint G — Decomposição interna (prep H2, sem breaking API)

1. **Tipos internos** — `MandateSection`, `StorySection`, `CreativeSection` dentro de EditorialPackage
2. **Mapper** — funções que extraem seções para futuros packages
3. **Metadata** — `sectionsVersion: "1.0-monolith"` para rastreabilidade

---

### Ordem de prioridade consolidada

| # | Sprint | Valor | Esforço |
|---|---|---|---|
| 1 | **A — Image Generation** | 🔴 Crítico | Médio |
| 2 | **B — Approval Gate** | 🔴 Crítico | Baixo |
| 3 | **C — Publication** | 🟡 Alto | Baixo |
| 4 | **D — Async Loop** | 🟡 Alto | Médio |
| 5 | **E — Workflow unificado** | 🟡 Alto | Médio |
| 6 | **F — Editorial Identity v1** | 🟢 Médio | Baixo |
| 7 | **G — Decomposição interna** | 🟢 Prep H2 | Baixo |

---

## 14. Registro de inconsistências resolvidas

| ID | Issue | Resolução | Seção |
|---|---|---|---|
| I1 | Editor-in-Chief nome duplo | Chief Editor (humano) / Editor-in-Chief (componente) | §2.1 D1 |
| I2 | Editorial Package produtor | Director produz; Planner → Story Package | §3.1 DUP-7 |
| I3 | Persona vs Presenter | Presenter canônico; Persona deprecated | §3.1 DUP-1 |
| I4 | Domain Profile vs split | H1 monolith; alvo split com mapping | §3.2 |
| I5 | Director seleciona história | H1 sim; alvo EIC | §4.2 V1 |
| I6 | Brief/Draft vs Packages | Packages substituem no alvo | §3.3 |
| I7 | EIC lê Editorial Knowledge | Exceção explícita a R3 | §4.3 |
| I8 | Execution Plane homônimo | Renomear para Execution Audit Domain | §2.1 D4 |
| I9 | Run vs Execution | Execution canônico | §2.1 D3 |
| I10 | art/media vs creative/distribution | creative/distribution canônico | §2.1 D5 |
| I11 | publish.agent vs distribution.publish | distribution.* canônico | §12.2 |
| I12 | Workflow infra vs negócio | Qualificar sempre | §3.1 DUP-9 |
| I13 | Presenter input artifact | Story Package approved, não Editorial Package | §10 |
| I14 | Context Builder vs Assembler | Context Builder canônico | §3.1 DUP-6 |

---

## 15. Diagrama final — referência oficial

```mermaid
flowchart TB
    subgraph CONFIG["⚙️ Config"]
        ORG["Organization"]
        EI["Editorial Identity"]
    end

    subgraph KNOW["🧠 Knowledge"]
        COL["Collect"]
        EXT["Extract"]
        EK["Editorial Knowledge"]
        COL --> EXT --> EK
    end

    subgraph DECIDE["🎯 Decide — H2+"]
        EIC["Editor-in-Chief"]
        DEC["Editorial Decision"]
        EIC --> DEC
    end

    subgraph PRODUCE["📝 Produce"]
        ED["Editorial Director"]
        EP["Editorial Package"]
        CP["Content Planner"]
        SP["Story Package"]
        AD["Art Director"]
        CRP["Creative Package"]
        DEC -.->|"H2+"| ED
        EK -->|"H1 direct"| ED
        ED --> EP --> CP --> SP --> AD --> CRP
    end

    subgraph RENDER["🎨 Render — H1 priority"]
        MG["Media Generation"]
        MP["Media Package"]
        CRP --> MG
        SP --> MG
        MG --> MP
    end

    subgraph GATE["✅ Approve"]
        CE["Chief Editor"]
        CE -->|"H1: API approve"| SP
    end

    subgraph SHIP["🚀 Ship"]
        PUB["Publisher"]
        PUBL["Publication"]
        MP --> PUB
        SP --> PUB
        PUB --> PUBL
    end

    subgraph LEARN["📊 Learn — H2+"]
        ANA["Analytics"]
        EM["Editorial Memory"]
        PUBL --> ANA --> EM
        EM -.-> EIC
    end

    CONFIG --> KNOW
    KNOW --> DECIDE
    KNOW --> PRODUCE
    PRODUCE --> RENDER
    RENDER --> GATE
    GATE --> SHIP
    SHIP --> LEARN

    style DECIDE stroke-dasharray: 5 5
    style LEARN stroke-dasharray: 5 5
```

Legenda: caixas tracejadas = H2+ (não bloqueiam H1).

---

## 16. Como usar este documento

| Situação | Ação |
|---|---|
| Novo desenvolvedor | Ler RFC-010 → RFC-001 → RFC-009 |
| Implementar feature | Verificar horizonte (§5) e próximas sprints (§13) |
| Conflito entre RFCs | Consultar §10 supersessão |
| Naming em código | Consultar §2 glossário |
| Decisão arquitetural | Se não está aqui, propor adendo ao RFC-010 |
| Novo RFC | Deve referenciar RFC-010 e não contradizer §2 ou §10 |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-29 | Consolidação inicial dos RFCs 001–009 |

---

## Documentos relacionados

- [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md)
- [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md)
- [RFC-003 — Execution Model](./RFC-003-Execution-Model.md)
- [RFC-004 — Data Model](./RFC-004-Data-Model.md)
- [RFC-005 — Organization Model](./RFC-005-Organization-Model.md)
- [RFC-006 — Editorial Identity](./RFC-006-Editorial-Identity.md)
- [RFC-007 — Editor-in-Chief](./RFC-007-Editor-in-Chief.md)
- [RFC-008 — Presenter Model](./RFC-008-Presenter-Model.md)
- [RFC-009 — Editorial Workflow Model](./RFC-009-Editorial-Workflow-Model.md)
