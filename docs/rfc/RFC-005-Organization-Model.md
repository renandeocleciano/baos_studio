# RFC-005 — Organization Model

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-29 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Arquitetos, product engineers, backend engineers, designers de operação editorial |
| **Relacionado** | [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md), [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md), [RFC-004 — Data Model](./RFC-004-Data-Model.md), [ADR-007 Multi-tenancy](../architecture/11-decisoes-tecnicas.md) |

---

## Resumo

Este documento modela o conceito de **Organization** — a unidade raiz de identidade, configuração e isolamento da plataforma BAOS Studio.

Uma Organization representa uma **empresa de mídia independente** com sua própria marca, identidade editorial, identidade visual, canais, fontes de conhecimento, workflows e políticas de capabilities.

Não descreve implementação (schema, migrations, código). Descreve o **modelo conceitual**, responsabilidades, relações, limites de domínio e caminho de implementação futura.

**Princípio fundamental:**

> A plataforma é multi-organização. O código é genérico. A identidade é específica por Organization.

---

## 1. Visão

### 1.1 O que é uma Organization

A plataforma opera como **infraestrutura compartilhada** sobre a qual múltiplas empresas de mídia operam de forma isolada.

| Organization | Nicho | Papel na plataforma |
|---|---|---|
| **Box Aberto** | Motorsport / F1 | Primeiro tenant — valida o produto |
| **Box Tech** | Tecnologia | Tenant futuro — mesma plataforma, config distinta |
| **Box Finance** | Finanças | Tenant futuro — mesma plataforma, config distinta |

Cada organization possui:

- Sua própria **identidade de marca**
- Seu próprio **posicionamento editorial**
- Sua própria **linguagem visual**
- Seus próprios **canais de distribuição**
- Suas próprias **fontes de conhecimento**
- Seus próprios **workflows e agentes habilitados**

Nenhuma organization compartilha dados de negócio com outra.

### 1.2 Hierarquia conceitual

```
Organization (empresa de mídia)
├── Brand (marca pública)
├── Editorial Identity (como escrevemos e decidimos)
├── Visual Identity (como apresentamos)
├── Editor-in-Chief (governança editorial humana)
├── Presenters[] (vozes/apresentadores configuráveis)
├── Channels[] (onde publicamos)
├── Knowledge Scope (o que observamos)
├── Workflow Scope (como operamos)
└── Capability Policy (o que está habilitado)
```

### 1.3 Diagrama macro

```mermaid
flowchart TB
    subgraph PLATFORM["BAOS Studio Platform"]
        subgraph ORG_A["Organization: Box Aberto"]
            BR_A["Brand"]
            EI_A["Editorial Identity"]
            VI_A["Visual Identity"]
            EIC_A["Editor-in-Chief"]
            PR_A["Presenters"]
            CH_A["Channels"]
            KS_A["Knowledge Scope"]
            WF_A["Workflow Scope"]
            CP_A["Capability Policy"]
        end

        subgraph ORG_B["Organization: Box Tech"]
            BR_B["Brand"]
            EI_B["Editorial Identity"]
            VI_B["Visual Identity"]
            CH_B["Channels"]
            KS_B["Knowledge Scope"]
        end
    end

    ORG_A -.->|isolamento total| ORG_B
```

---

## 2. Organization

### 2.1 Objetivo

Representar a **unidade raiz de isolamento e identidade corporativa** — quem a organização é, em que idioma e fuso opera, e em qual estado se encontra na plataforma.

### 2.2 Responsabilidades

| Responsabilidade | Descrição |
|---|---|
| **Isolamento de dados** | Toda entidade de negócio pertence a uma Organization via `organizationId` |
| **Identidade corporativa** | Missão, visão, valores da empresa de mídia |
| **Configuração regional** | Idioma padrão, timezone |
| **Lifecycle de tenant** | Provisioning, ativo, suspenso, arquivado |
| **Âncora de escopo** | Knowledge, workflows, capabilities e canais são scoped por organization |

### 2.3 O que Organization NÃO é

| Anti-pattern | Por quê |
|---|---|
| Um canal (Instagram, YouTube) | Canais são filhos da Organization |
| Uma persona/apresentador | Presenters são entidades separadas |
| Um workflow | Workflows pertencem à Organization, não são a Organization |
| Um usuário humano | Users pertencem à Organization via IAM |

### 2.4 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | UUID | Identificador único imutável |
| `slug` | string | Identificador legível e único na plataforma (`box-aberto`, `box-tech`) |
| `name` | string | Nome comercial (`Box Aberto`) |
| `description` | text | Descrição da organização para admin e onboarding |
| `mission` | text | Por que a organização existe |
| `vision` | text | Onde a organização quer chegar |
| `values` | string[] | Valores corporativos que guiam decisões |
| `defaultLanguage` | locale | Idioma padrão (`pt-BR`, `en-US`) |
| `timezone` | IANA | Fuso horário operacional (`America/Sao_Paulo`) |
| `status` | enum | `provisioning` \| `active` \| `suspended` \| `archived` |

### 2.5 Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> provisioning: criação / onboarding
    provisioning --> active: identidade + canais configurados
    active --> suspended: billing / compliance / admin
    suspended --> active: reativação
    active --> archived: churn / encerramento
    archived --> [*]
```

| Estado | Execução permitida? | Leitura permitida? |
|---|---|---|
| `provisioning` | Config only | Sim (admin) |
| `active` | Sim | Sim |
| `suspended` | Não | Sim (admin) |
| `archived` | Não | Sim (compliance) |

### 2.6 Exemplo conceitual — Box Aberto

| Campo | Valor |
|---|---|
| `slug` | `box-aberto` |
| `name` | Box Aberto |
| `description` | Mídia independente de motorsport em português |
| `mission` | Democratizar o conhecimento técnico de F1 para fãs brasileiros |
| `vision` | Ser a referência editorial de motorsport no Brasil |
| `values` | `["precisão técnica", "informalidade acessível", "independência editorial"]` |
| `defaultLanguage` | `pt-BR` |
| `timezone` | `America/Sao_Paulo` |
| `status` | `active` |

---

## 3. Brand

### 3.1 Objetivo

Representar a **marca pública** da Organization — como ela se posiciona no mercado e o que promete à audiência.

Na Fase atual, cada Organization possui **uma Brand principal**. O modelo permite expansão futura para multi-brand (holding com várias marcas).

### 3.2 Responsabilidades

- Definir posicionamento e proposta de valor
- Delimitar público-alvo primário
- Servir de input para Editorial Identity e Visual Identity
- Ser referência para agentes de editorial e creative

### 3.3 Campos conceituais

| Campo | Descrição |
|---|---|
| `id` | UUID |
| `organizationId` | FK conceitual → Organization |
| `name` | Nome da marca (`Box Aberto`) |
| `slogan` | Tagline curta |
| `positioning` | Posicionamento no mercado (ex: "mídia técnica acessível de motorsport") |
| `audience` | Público-alvo primário (demografia, interesses, nível de conhecimento) |
| `valueProposition` | O que a marca entrega que outros não entregam |
| `differentiators` | string[] — diferenciais competitivos |
| `visualIdentityRef` | Referência → Visual Identity |

### 3.4 Relações

```mermaid
erDiagram
    ORGANIZATION ||--|| BRAND : has_primary
    BRAND ||--|| VISUAL_IDENTITY : expresses
    BRAND ||--|| EDITORIAL_IDENTITY : guides
    BRAND ||--o{ PRESENTER : features
    BRAND ||--o{ CHANNEL : publishes_on
```

### 3.5 Limites

- Brand **não** define prompts de agentes — isso vem de Editorial Identity + Presenters
- Brand **não** armazena credenciais de canal — isso é Channel
- Brand **não** define fontes de coleta — isso é Knowledge Scope

---

## 4. Editorial Identity

### 4.1 Objetivo

Definir **como a organization pensa, escreve e decide editorialmente** — o contrato de voz, profundidade e limites éticos que todos os agentes editoriais devem respeitar.

Substitui e expande o conceito atual de `DomainProfile.voice` + `EditorialPolicy` do modelo físico.

### 4.2 Responsabilidades

| Responsabilidade | Agentes impactados |
|---|---|
| Definir tom e estilo de escrita | Editorial Director, Content Planner, Writer |
| Estabelecer profundidade técnica esperada | Knowledge Extraction (quality), Editorial Director |
| Delimitar conteúdo permitido/proibido | Approval gate, Editorial Director, Publishing |
| Guiar objetivos editoriais | Editorial Director, Intelligence |

### 4.3 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | UUID | |
| `organizationId` | UUID | |
| `editorialMission` | text | Missão editorial específica (pode diferir da mission corporativa) |
| `editorialPrinciples` | string[] | Princípios invioláveis (ex: "fatos antes de narrativa", E1–E7 do RFC-001) |
| `writingStyle` | object | Tom, registro, uso de jargão, pessoa gramatical |
| `technicalDepth` | enum | `accessible` \| `intermediate` \| `expert` |
| `languageLevel` | enum | `informal` \| `neutral` \| `formal` |
| `editorialObjectives` | string[] | Objetivos (ex: "educar", "informar breaking", "aprofundar técnica") |
| `allowedContent` | string[] | Tipos/temas permitidos |
| `forbiddenContent` | string[] | Tipos/temas proibidos (ex: "fofoca pessoal", "apostas") |

#### Estrutura de `writingStyle` (conceitual)

```yaml
writingStyle:
  tone: informal-técnico
  register: conversational
  jargonPolicy: explain-on-first-use
  person: second-person-plural  # "a gente", "vocês"
  sentenceLength: short-to-medium
  emojiPolicy: channels-only
```

### 4.4 Relação com agentes

```mermaid
flowchart LR
    EI["Editorial Identity"]
    ED["Editorial Director"]
    CP["Content Planner"]
    AD["Art Director"]
    PUB["Publishing Agent"]

    EI -->|voice + principles| ED
    EI -->|style + depth| CP
    EI -->|forbidden check| PUB
```

### 4.5 Limites

- Editorial Identity **não** define cores ou tipografia — Visual Identity
- Editorial Identity **não** escolhe formato (NEWS vs EXPLAINER) — Editorial Director (runtime)
- Editorial Identity **não** substitui Knowledge — fatos vêm do grafo/staging, não da identidade

---

## 5. Visual Identity

### 5.1 Objetivo

Definir **como a organization se apresenta visualmente** — o sistema de design que agentes de creative e geradores de imagem devem seguir.

### 5.2 Responsabilidades

- Garantir consistência visual cross-canal
- Fornecer tokens de design para templates e image prompts
- Validar artifacts gerados contra brand guidelines
- Guiar Art Director e image generators

### 5.3 Campos conceituais

| Campo | Descrição |
|---|---|
| `id` | UUID |
| `organizationId` | UUID |
| `brandId` | UUID (opcional — se multi-brand no futuro) |
| `colors` | Paleta primária, secundária, accent, background, text |
| `typography` | Famílias, pesos, hierarquia (headline, body, caption) |
| `visualStyle` | Descritor geral (ex: "dark, technical, high-contrast") |
| `illustrationStyle` | Estilo de ilustração (flat, 3D, line-art, none) |
| `photographyStyle` | Estilo fotográfico (cinematic, documentary, studio) |
| `carouselStyle` | Layout padrão de carrossel (slides, margens, hierarquia visual) |
| `graphicIdentity` | Logo usage, iconografia, patterns, espaçamento |

#### Estrutura de `colors` (conceitual)

```yaml
colors:
  primary: "#E10600"      # F1 red — exemplo Box Aberto
  secondary: "#1E1E1E"
  accent: "#FFD700"
  background: "#0A0A0A"
  text: "#FFFFFF"
  semantic:
    success: "#00C853"
    warning: "#FFB300"
    error: "#D50000"
```

#### Estrutura de `carouselStyle` (conceitual)

```yaml
carouselStyle:
  aspectRatio: "4:5"
  slideLayout: title-top-body-bottom
  titleTypography: headline-bold
  bodyMaxChars: 120
  brandMarkPosition: bottom-right
  overlayOpacity: 0.85
```

### 5.4 Relação com agentes

```mermaid
flowchart LR
    VI["Visual Identity"]
    AD["Art Director"]
    IG["Image Generator"]
    VAL["Brand Validator"]

    VI -->|palette + style| AD
    VI -->|prompt constraints| IG
    VI -->|guidelines| VAL
```

### 5.5 Limites

- Visual Identity **não** gera imagens — fornece constraints
- Visual Identity **não** define copy — Editorial Identity
- Visual Identity **não** escolhe canal — Channel define formato de entrega

---

## 6. Presenters

### 6.1 Objetivo

Modelar **vozes/apresentadores configuráveis** que a organization pode usar em diferentes canais ou formatos.

Um Presenter é uma **configuração de persona editorial** — não um usuário humano, não um agente. É quem "aparece" ou "fala" em nome da marca em um contexto específico.

### 6.2 Estrutura conceitual

| Campo | Descrição |
|---|---|
| `id` | UUID |
| `organizationId` | UUID |
| `brandId` | UUID |
| `name` | Nome do apresentador (ex: "Ana", "Narrador Técnico") |
| `slug` | Identificador único na org |
| `role` | Papel (host, narrador, especialista, repórter) |
| `voiceProfile` | Tom, energia, vocabulário preferido |
| `visualProfile` | Referência visual (avatar style, aparência para prompts) |
| `channelAffinities` | string[] — canais onde este presenter é preferido |
| `status` | `active` \| `inactive` |
| `metadata` | Dados extensíveis |

### 6.3 Relações

```mermaid
erDiagram
    ORGANIZATION ||--o{ PRESENTER : has
    BRAND ||--o{ PRESENTER : features
    PRESENTER }o--o{ CHANNEL : preferred_on
    PRESENTER }o--o| VISUAL_IDENTITY : uses_style_from
```

### 6.4 Cardinalidade

| Relação | Cardinalidade | Notas |
|---|---|---|
| Organization → Presenter | 0..N | Uma org pode ter zero ou vários |
| Presenter → Channel | N..M | Affinity, não exclusividade |
| Presenter → Brand | N..1 | Todo presenter pertence a uma brand |

### 6.5 O que NÃO modelar neste RFC

- Comportamento de LLM do presenter
- Prompts específicos por presenter
- Personagens nomeados de produção (ex: implementações concretas)
- Síntese de voz ou vídeo

> Presenters são **dados de configuração**. Agentes os consomem via `persona.resolve` (RFC-002) em implementação futura.

### 6.6 Distinção Presenter vs Persona (RFC-001)

| Conceito | RFC-001 Persona | RFC-005 Presenter |
|---|---|---|
| **Foco** | Voz por canal | Voz por personagem/apresentador |
| **Granularidade** | 1 persona ≈ 1 canal | 1 presenter pode aparecer em N canais |
| **Evolução** | Persona será absorvida ou mapeada para Presenter + Channel |

Na implementação futura, **Persona** (RFC-001) evolui para a combinação `Presenter × Channel`.

---

## 7. Editor-in-Chief

### 7.1 Objetivo

Modelar o **relacionamento de governança editorial humana** — quem é responsável final pelas decisões editoriais da organization.

Neste RFC modelamos **apenas o relacionamento**, não comportamento, prompts ou agentes.

### 7.2 Estrutura conceitual

| Campo | Descrição |
|---|---|
| `id` | UUID |
| `organizationId` | UUID |
| `userId` | UUID → User (IAM) — pessoa humana |
| `appointedAt` | Data de nomeação |
| `status` | `active` \| `vacant` |
| `metadata` | Notas administrativas |

### 7.3 Invariantes

| Invariante | Descrição |
|---|---|
| **Exatamente um** | Cada Organization tem no máximo um Editor-in-Chief `active` por vez |
| **Humano** | Editor-in-Chief é sempre um User — nunca um agente |
| **Não executa** | Não invoca agentes diretamente; aprova via gates |

### 7.4 Relações

```mermaid
erDiagram
    ORGANIZATION ||--o| EDITOR_IN_CHIEF : governed_by
    EDITOR_IN_CHIEF ||--|| USER : is
    EDITOR_IN_CHIEF ||--o{ APPROVAL : authorizes
```

### 7.5 Papel no fluxo (conceitual)

```mermaid
flowchart LR
    AGENTS["Agentes<br/>(Director, Planner, Art)"]
    PKG["Editorial Package"]
    GATE["Approval Gate"]
    EIC["Editor-in-Chief"]
    PUB["Publishing"]

    AGENTS --> PKG --> GATE
    EIC -->|approve / reject| GATE
    GATE -->|approved| PUB
```

### 7.6 Limites

- Editor-in-Chief **não** é um agente LLM
- Editor-in-Chief **não** edita Knowledge Graph diretamente
- Editor-in-Chief **não** substitui Approval entity (RFC-004) — é o ator humano por trás dela

---

## 8. Channels

### 8.1 Objetivo

Modelar **onde a organization publica** — cada canal com formato, constraints e credenciais próprias.

### 8.2 Canais suportados

| Canal | `channelType` | Formato principal |
|---|---|---|
| **Instagram** | `instagram` | Carrossel, Reels, Stories |
| **TikTok** | `tiktok` | Vídeo curto vertical |
| **YouTube** | `youtube` | Vídeo longo, Shorts |
| **LinkedIn** | `linkedin` | Post, artigo, carrossel PDF |
| **X** | `x` | Post curto, thread |
| **Website** | `website` | Artigo long-form, CMS |

### 8.3 Campos conceituais por Channel

| Campo | Descrição |
|---|---|
| `id` | UUID |
| `organizationId` | UUID |
| `brandId` | UUID |
| `channelType` | enum (tabela acima) |
| `slug` | Identificador na org (`box-aberto-instagram`) |
| `name` | Nome legível |
| `enabled` | boolean |
| `credentialsRef` | Referência criptografada a tokens OAuth / API keys |
| `formatConstraints` | Limites por canal (chars, dims, hashtags, etc.) |
| `publishPolicy` | `manual` \| `scheduled` \| `auto` (fase SaaS) |
| `preferredPresenterId` | UUID opcional → Presenter default |
| `metadata` | Config extensível |

#### Exemplo — Instagram (Box Aberto)

```yaml
channelType: instagram
slug: box-aberto-instagram
formatConstraints:
  carousel:
    maxSlides: 10
    aspectRatio: "4:5"
    captionMaxChars: 2200
    hashtagMax: 15
  reels:
    maxDurationSec: 90
    aspectRatio: "9:16"
publishPolicy: manual
preferredPresenterId: <presenter-uuid>
```

### 8.4 Relações

```mermaid
erDiagram
    ORGANIZATION ||--o{ CHANNEL : owns
    BRAND ||--o{ CHANNEL : publishes
    CHANNEL ||--o{ PUBLICATION : delivers
    CHANNEL }o--o| PRESENTER : default_voice
```

### 8.5 Limites

- Channel **não** define identidade visual global — Visual Identity
- Channel **não** coleta conteúdo — Knowledge Scope
- Channel **não** orquestra workflow — Workflow Scope

---

## 9. Knowledge Scope

### 9.1 Objetivo

Delimitar **quais fontes de informação pertencem à organization** — o perímetro de percepção do mundo para aquela empresa de mídia.

Equivale conceitualmente a **Knowledge Sources** (RFC-004), formalizado como escopo organizacional.

### 9.2 Estrutura conceitual

```
KnowledgeScope
├── organizationId
├── domainTaxonomy[]        # nichos/tópicos válidos (F1, teams, drivers...)
├── entityTypes[]           # tipos de entidade esperados
├── sources[]               # KnowledgeSource
│   ├── slug
│   ├── type                # rss | api | scraper | manual | webhook
│   ├── config              # URL, schedule, headers, limits
│   ├── enabled
│   └── trustLevel          # official | media | community | unverified
└── policies
    ├── deduplication       # hash | url | both
    ├── maxItemsPerRun
    └── allowedLanguages[]
```

### 9.3 KnowledgeSource (dentro do scope)

| Campo | Descrição |
|---|---|
| `id` | UUID |
| `organizationId` | UUID |
| `slug` | Identificador (`formula1-official`, `motorsport-rss`) |
| `type` | Tipo de integração |
| `config` | Configuração específica do tipo |
| `enabled` | boolean |
| `trustLevel` | Nível de confiança editorial da fonte |
| `schedule` | Cron ou intervalo de coleta |

### 9.4 Diagrama

```mermaid
flowchart TB
    KS["Knowledge Scope"]
    SRC1["Source: formula1.com"]
    SRC2["Source: motorsport.com RSS"]
    SRC3["Source: manual upload"]
    RC["Raw Content"]
    CI["Content Items"]

    KS --> SRC1 & SRC2 & SRC3
    SRC1 & SRC2 & SRC3 --> RC --> CI
```

### 9.5 Limites

- Knowledge Scope **não** contém conhecimento extraído — isso é Editorial Knowledge / Graph
- Knowledge Scope **não** é compartilhado entre organizations
- Fontes platform-wide (ex: templates de collector) são habilitadas via Capability Policy, configuradas via Knowledge Scope

### 9.6 Exemplo — Box Aberto

| Source | Type | Trust |
|---|---|---|
| `formula1.com` | scraper | official |
| `autosport.com/rss` | rss | media |
| `manual-ingest` | manual | unverified |

---

## 10. Workflow Scope

### 10.1 Objetivo

Delimitar **quais pipelines de trabalho pertencem à organization** — quais workflows estão disponíveis, em que versão, e com que triggers.

### 10.2 Estrutura conceitual

```
WorkflowScope
├── organizationId
├── workflows[]
│   ├── slug                    # daily-editorial, breaking-news
│   ├── version
│   ├── source                  # platform | tenant-custom
│   ├── enabled
│   ├── trigger
│   │   ├── type                # cron | api | event | manual
│   │   └── config
│   ├── steps[]                 # referência a agentIds e gates
│   └── policies
│       ├── requireApproval
│       ├── maxConcurrentRuns
│       └── timeoutHours
└── defaultWorkflow             # slug do workflow padrão
```

### 10.3 Tipos de workflow por origem

| Origem | Descrição | Exemplo |
|---|---|---|
| **Platform** | Built-in, mantido pela plataforma | `collect-and-extract` |
| **Tenant** | Customizado pela organization | `box-aberto-daily-carousel` |

### 10.4 Diagrama

```mermaid
flowchart LR
    WS["Workflow Scope"]
    W1["workflow: collect-extract"]
    W2["workflow: editorial-package"]
    W3["workflow: publish-instagram"]
    EX["Executions"]

    WS --> W1 & W2 & W3
    W1 & W2 & W3 --> EX
```

### 10.5 Relação com Capability Policy

Um workflow só pode referenciar agentes cujas capabilities estão **habilitadas** na Capability Policy da organization.

### 10.6 Limites

- Workflow Scope **não** executa — Execution Plane executa
- Workflow Scope **não** define identidade — Organization config
- Workflows de platform são **copiados/habilitados**, não editados diretamente (tenant override via versionamento)

---

## 11. Capability Policy

### 11.1 Objetivo

Modelar **quais capabilities e agentes estão habilitados ou desabilitados** por organization — controle de feature flags estrutural alinhado ao [RFC-002](./RFC-002-Capability-Catalog.md).

### 11.2 Por que existe

| Motivo | Exemplo |
|---|---|
| **Plano SaaS** | Tenant básico sem `creative.generate-image` |
| **Nicho** | Box Finance desabilita `collect.formula1` |
| **Custo** | Org em trial sem LLM agents |
| **Compliance** | Org sem publicação automática |
| **Rollout gradual** | Habilitar `intelligence.*` por fase |

### 11.3 Estrutura conceitual

```
CapabilityPolicy
├── organizationId
├── planId                      # free | pro | enterprise (futuro)
├── capabilities
│   ├── <capability-id>
│   │   ├── enabled: boolean
│   │   ├── constraints?        # maxCostUsd, maxPerDay, etc.
│   │   └── provider?           # override de provider
│   └── ...
├── agents
│   ├── <agent-id>
│   │   ├── enabled: boolean
│   │   └── policyOverrides?    # model, temperature, budget
│   └── ...
└── defaults
    ├── llmEnabled: boolean
    ├── autoPublish: boolean
    └── approvalRequired: boolean
```

### 11.4 Níveis de habilitação

```mermaid
flowchart TB
    CP["Capability Policy"]
    CAP["Capability: knowledge.extract<br/>enabled: true"]
    AG["Agent: knowledge.extractor.v1<br/>enabled: true"]
    WF["Workflow: editorial-package<br/>enabled: true"]

    CP --> CAP --> AG
    CP --> WF
    AG -.->|requires| CAP
    WF -.->|requires agents enabled| AG
```

| Nível | Efeito se desabilitado |
|---|---|
| **Capability** | Nenhum agente que a compõe pode executar |
| **Agent** | Esse agente específico não executa; outros com mesma capability podem |
| **Workflow** | Trigger rejeitado na API |

### 11.5 Matriz exemplo — Box Aberto (Horizonte 1)

| Capability / Agent | Status |
|---|---|
| `collect.*` | ✅ enabled |
| `knowledge.extract` | ✅ enabled |
| `knowledge.link-*` | ⬜ disabled (Horizonte 2) |
| `editorial.director.v1` | ✅ enabled |
| `editorial.planner.v1` | ✅ enabled |
| `art.director.v1` | ✅ enabled |
| `creative.generate-image` | ⬜ disabled (próximo horizonte) |
| `distribution.publish-*` | ⬜ disabled (próximo horizonte) |
| `intelligence.*` | ⬜ disabled (Horizonte 2) |

### 11.6 Resolução em runtime (conceitual)

```
AgentRegistry.resolve(agentId, organizationId):
  1. capabilityPolicy.agents[agentId].enabled? 
     → false: throw AgentDisabledError
  2. manifesto do agente lista capabilities[]
  3. para cada capability: capabilityPolicy.capabilities[cap].enabled?
     → false: throw CapabilityDisabledError
  4. resolve agente (platform ou tenant override)
```

### 11.7 Limites

- Capability Policy **não** substitui quota (limites numéricos) — complementa
- Capability Policy **não** adiciona novas capabilities — apenas habilita/desabilita as do RFC-002
- Mudanças em Capability Policy **não** afetam Executions em andamento

---

## 12. Modelo conceitual completo

### 12.1 Diagrama ER

```mermaid
erDiagram
    ORGANIZATION {
        uuid id PK
        string slug UK
        string name
        text description
        text mission
        text vision
        json values
        string defaultLanguage
        string timezone
        enum status
    }

    BRAND {
        uuid id PK
        uuid organizationId FK
        string name
        string slogan
        text positioning
        text audience
        text valueProposition
        json differentiators
    }

    EDITORIAL_IDENTITY {
        uuid id PK
        uuid organizationId FK
        text editorialMission
        json editorialPrinciples
        json writingStyle
        enum technicalDepth
        enum languageLevel
        json editorialObjectives
        json allowedContent
        json forbiddenContent
    }

    VISUAL_IDENTITY {
        uuid id PK
        uuid organizationId FK
        uuid brandId FK
        json colors
        json typography
        string visualStyle
        string illustrationStyle
        string photographyStyle
        json carouselStyle
        json graphicIdentity
    }

    EDITOR_IN_CHIEF {
        uuid id PK
        uuid organizationId FK
        uuid userId FK
        datetime appointedAt
        enum status
    }

    PRESENTER {
        uuid id PK
        uuid organizationId FK
        uuid brandId FK
        string name
        string slug
        string role
        json voiceProfile
        json visualProfile
        json channelAffinities
        enum status
    }

    CHANNEL {
        uuid id PK
        uuid organizationId FK
        uuid brandId FK
        enum channelType
        string slug
        boolean enabled
        string credentialsRef
        json formatConstraints
        enum publishPolicy
        uuid preferredPresenterId FK
    }

    KNOWLEDGE_SOURCE {
        uuid id PK
        uuid organizationId FK
        string slug
        enum type
        json config
        boolean enabled
        enum trustLevel
    }

    WORKFLOW_DEFINITION {
        uuid id PK
        uuid organizationId FK
        string slug
        string version
        enum source
        boolean enabled
        json trigger
        json steps
        json policies
    }

    CAPABILITY_POLICY {
        uuid id PK
        uuid organizationId FK
        json capabilities
        json agents
        json defaults
    }

    USER {
        uuid id PK
        string email
    }

    ORGANIZATION ||--|| BRAND : has_primary
    ORGANIZATION ||--|| EDITORIAL_IDENTITY : defines
    ORGANIZATION ||--|| VISUAL_IDENTITY : defines
    ORGANIZATION ||--o| EDITOR_IN_CHIEF : governed_by
    ORGANIZATION ||--o{ PRESENTER : has
    ORGANIZATION ||--o{ CHANNEL : owns
    ORGANIZATION ||--o{ KNOWLEDGE_SOURCE : scopes
    ORGANIZATION ||--o{ WORKFLOW_DEFINITION : scopes
    ORGANIZATION ||--|| CAPABILITY_POLICY : controls
    BRAND ||--o{ PRESENTER : features
    BRAND ||--o{ CHANNEL : publishes_on
    EDITOR_IN_CHIEF ||--|| USER : is
    CHANNEL }o--o| PRESENTER : default_voice
```

### 12.2 Agregados por bounded context

| Bounded Context | Agregados | Owner |
|---|---|---|
| **Tenant** | Organization, CapabilityPolicy | Platform admin |
| **Identity** | Brand, EditorialIdentity, VisualIdentity | Organization admin |
| **People** | EditorInChief, Presenter | Organization admin |
| **Distribution** | Channel | Organization admin |
| **Knowledge Config** | KnowledgeScope (sources) | Organization admin |
| **Workflow Config** | WorkflowScope | Organization admin |
| **IAM** | User, Role, Permission | Platform + Organization |

---

## 13. Limites de domínio

### 13.1 O que pertence à Organization

| Pertence | Não pertence |
|---|---|
| Identidade (brand, editorial, visual) | Conteúdo ingerido (Content Items) |
| Configuração (canais, fontes, workflows) | Conhecimento extraído (Editorial Knowledge) |
| Políticas (capabilities, approval) | Decisões runtime (Editorial Package) |
| Presenters e Editor-in-Chief | Executions e audit trail |
| Quotas e plano | Knowledge Graph |

### 13.2 Regras de fronteira

| Regra | Descrição |
|---|---|
| **O1 — Tenant isolation** | Nenhum dado de configuração ou negócio vaza entre organizations |
| **O2 — Config vs Runtime** | Organization define políticas; agentes executam dentro delas |
| **O3 — Identity is read-only at runtime** | Agentes leem identidade; nunca escrevem |
| **O4 — Human governance** | Editor-in-Chief é humano; gates são o mecanismo |
| **O5 — Capability gating** | Toda execução valida Capability Policy antes de rodar |
| **O6 — Channel credentials isolated** | Credenciais nunca em prompts LLM |
| **O7 — Platform vs Tenant** | Workflows/capabilities platform são habilitados, não forkados |

### 13.3 Anti-patterns

| Anti-pattern | Correto |
|---|---|
| Hardcodar "Box Aberto" no código | `organization.resolve(slug)` |
| Tom de voz no prompt do agente | `editorialIdentity.writingStyle` |
| Cores no Art Director prompt | `visualIdentity.colors` |
| Fonte de coleta global sem org | `knowledgeScope.sources[]` |
| Desabilitar agente no código | `capabilityPolicy.agents[id].enabled` |

---

## 14. Relação com modelos existentes

### 14.1 RFC-001 / RFC-004

| Conceito RFC-005 | Equivalente atual | Evolução |
|---|---|---|
| Organization | `Organization` (Prisma) | Expandir campos mission/vision/values |
| Editorial Identity + Visual Identity | `DomainProfile.config` (JSON) | Split do JSON monolítico |
| Brand | Implícito em DomainProfile | Entidade explícita |
| Presenter | `Persona` (RFC-001) | Presenter substitui/evolui Persona |
| Channel | `ChannelConfig` (architecture doc) | Formalizar channel types |
| Knowledge Scope | `SourceConfig` / Knowledge Sources | Agrupar sob scope |
| Workflow Scope | `WorkflowDefinition` | Formalizar |
| Capability Policy | Não implementado | Novo agregado |
| Editor-in-Chief | Não implementado | Novo relacionamento |

### 14.2 O que permanece válido

- `organizationId` em toda entidade de negócio (RFC-001 P7)
- Box Aberto como tenant, não como código especial
- `domain-profile.load` como capability de leitura (evolui para carregar identidades)
- `persona.resolve` evolui para `presenter.resolve`

### 14.3 Diagrama de evolução

```mermaid
flowchart LR
    subgraph TODAY["Hoje (Horizonte 1)"]
        O1["Organization<br/>id, slug, name"]
        DP["DomainProfile<br/>JSON monolítico"]
        O1 --> DP
    end

    subgraph FUTURE["Alvo (RFC-005)"]
        O2["Organization<br/>+ mission, vision, values"]
        BR["Brand"]
        EI["Editorial Identity"]
        VI["Visual Identity"]
        CP["Capability Policy"]
        O2 --> BR --> EI & VI
        O2 --> CP
    end

    TODAY -->|split + expand| FUTURE
```

---

## 15. Implementação futura

### 15.1 Fases sugeridas

| Fase | Escopo | Prioridade |
|---|---|---|
| **F1** | Expandir Organization + split DomainProfile → Editorial/Visual Identity | Alta |
| **F2** | Brand entity + Channel formalizado (6 tipos) | Alta |
| **F3** | Capability Policy + runtime gating | Alta (SaaS) |
| **F4** | Presenter + migração de Persona | Média |
| **F5** | Editor-in-Chief + IAM binding | Média |
| **F6** | Knowledge Scope + Workflow Scope como aggregates | Média |
| **F7** | Admin UI para configuração | Média |

### 15.2 Persistência recomendada

| Agregado | Estratégia | Justificativa |
|---|---|---|
| Organization | Tabela tipada | Queryável, RLS |
| Brand | Tabela tipada | 1:N futuro |
| Editorial Identity | Tabela + JSONB para writingStyle | Balance tipado/flexível |
| Visual Identity | Tabela + JSONB para colors/typography | Design tokens evoluem |
| Presenter | Tabela tipada | Poucos campos estáveis |
| Channel | Tabela tipada | enabled, type queryáveis |
| Knowledge Source | Tabela tipada (já parcial) | Dedup, schedule |
| Workflow Definition | Tabela + YAML ref | Versionamento |
| Capability Policy | Tabela JSONB | Feature flags dinâmicos |
| Editor-in-Chief | Tabela join Organization ↔ User | Governança |

### 15.3 API futura (conceitual)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/organizations/{slug}` | Dados da organization |
| `GET` | `/organizations/{slug}/identity` | Editorial + Visual Identity |
| `GET` | `/organizations/{slug}/channels` | Canais configurados |
| `GET` | `/organizations/{slug}/knowledge-scope` | Fontes habilitadas |
| `GET` | `/organizations/{slug}/workflows` | Workflows habilitados |
| `GET` | `/organizations/{slug}/capabilities` | Capability policy |
| `PATCH` | `/organizations/{slug}/capabilities` | Habilitar/desabilitar (admin) |

### 15.4 Impacto em agentes existentes

| Agente | Mudança necessária |
|---|---|
| `editorial.director.v1` | Ler `editorialIdentity` em vez de hints ad-hoc |
| `editorial.planner.v1` | Ler `writingStyle` + `channel.formatConstraints` |
| `art.director.v1` | Ler `visualIdentity` para prompts |
| `knowledge.extractor.v1` | Ler `knowledgeScope.entityTypes` + `technicalDepth` |
| Todos | Validar `capabilityPolicy` antes de executar |

### 15.5 Migração Box Aberto

```yaml
# Conceitual — configs/tenants/box-aberto/organization.yaml
organization:
  slug: box-aberto
  name: Box Aberto
  defaultLanguage: pt-BR
  timezone: America/Sao_Paulo

brand:
  name: Box Aberto
  positioning: mídia técnica acessível de motorsport
  audience: fãs de F1 no Brasil, 18-45, nível intermediário

editorialIdentity:
  writingStyle:
    tone: informal-técnico
  technicalDepth: intermediate
  languageLevel: informal

visualIdentity:
  colors:
    primary: "#E10600"
  carouselStyle:
    aspectRatio: "4:5"

channels:
  - type: instagram
    slug: box-aberto-instagram
    enabled: true

knowledgeScope:
  sources:
    - slug: formula1
      type: scraper
      enabled: true

capabilityPolicy:
  agents:
    editorial.director.v1: { enabled: true }
    art.director.v1: { enabled: true }
    creative.generate-image: { enabled: false }
```

---

## 16. Glossário

| Termo | Definição |
|---|---|
| **Organization** | Empresa de mídia independente — unidade raiz de isolamento |
| **Brand** | Marca pública da organization |
| **Editorial Identity** | Contrato de voz, profundidade e limites editoriais |
| **Visual Identity** | Sistema de design visual (cores, tipografia, estilo) |
| **Presenter** | Configuração de voz/persona apresentadora (não humano, não agente) |
| **Editor-in-Chief** | Governança editorial humana — exatamente um por org |
| **Channel** | Canal de distribuição com constraints próprias |
| **Knowledge Scope** | Perímetro de fontes e taxonomia da organization |
| **Workflow Scope** | Pipelines habilitados para a organization |
| **Capability Policy** | Feature flags estruturais por capability/agent |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-29 | Modelo de Organization inicial |

---

## Documentos relacionados

- [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md)
- [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md)
- [RFC-004 — Data Model](./RFC-004-Data-Model.md)
- [ADR-007 — Multi-tenancy RLS](../architecture/11-decisoes-tecnicas.md)
- [12 — Modelo de Dados](../architecture/12-modelo-de-dados.md)
