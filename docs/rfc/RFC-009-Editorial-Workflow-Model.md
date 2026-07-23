# RFC-009 — Editorial Workflow Model

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-29 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Arquitetos, product engineers, backend engineers, editores |
| **Relacionado** | [RFC-001](./RFC-001-Platform-Vision.md) · [RFC-004](./RFC-004-Data-Model.md) · [RFC-005](./RFC-005-Organization-Model.md) · [RFC-006](./RFC-006-Editorial-Identity.md) · [RFC-007](./RFC-007-Editor-in-Chief.md) · [RFC-008](./RFC-008-Presenter-Model.md) |

---

## Resumo

Este documento define o **Workflow Editorial oficial** da plataforma BAOS Studio — o processo de negócio que transforma conhecimento em conteúdo publicado e memória editorial acumulada.

O Workflow representa um **processo de negócio**. Não representa código, filas nem infraestrutura.

Define o fluxo completo, o contrato de cada artefato, responsabilidades por etapa, estados dos pacotes e evolução para novos workflows.

**Princípio fundamental:**

> Cada etapa transforma um artefato em outro. Nenhuma etapa pula a anterior. Nenhuma etapa mistura responsabilidades.

---

## 1. Visão

### 1.1 Fluxo oficial

```
Organization
      ↓
Editorial Identity
      ↓
Editor-in-Chief
      ↓
Editorial Decision
      ↓
Editorial Director
      ↓
Editorial Package
      ↓
Content Planner
      ↓
Story Package
      ↓
Art Director
      ↓
Creative Package
      ↓
Media Generation
      ↓
Media Package
      ↓
Publisher
      ↓
Publication
      ↓
Analytics
      ↓
Editorial Memory
```

### 1.2 Diagrama completo

```mermaid
flowchart TB
    subgraph CONFIG["Configuração (permanente)"]
        ORG["Organization"]
        EI["Editorial Identity"]
        BR["Brand"]
        PR["Presenter"]
    end

    subgraph KNOWLEDGE["Knowledge (upstream)"]
        EK["Editorial Knowledge"]
    end

    subgraph DECISION["Decisão editorial"]
        EIC["Editor-in-Chief"]
        DEC["Editorial Decision"]
        REJ["Rejection"]
    end

    subgraph PRODUCTION["Produção"]
        ED["Editorial Director"]
        EP["Editorial Package"]
        CP["Content Planner"]
        SP["Story Package"]
        AD["Art Director"]
        CRP["Creative Package"]
        MG["Media Generation"]
        MP["Media Package"]
    end

    subgraph DISTRIBUTION["Distribuição"]
        PUB["Publisher"]
        PUBL["Publication"]
    end

    subgraph FEEDBACK["Feedback"]
        ANA["Analytics"]
        EM["Editorial Memory"]
    end

    ORG --> EI
    EK --> EIC
    EI & BR & ORG --> EIC
    EIC --> DEC
    EIC --> REJ

    DEC --> ED
    EI --> ED
    ED --> EP
    EP --> CP
    EI --> CP
    CP --> SP

    SP --> AD
    EI --> AD
    PR -.-> AD
    AD --> CRP

    CRP --> MG
    SP --> MG
    PR --> MG
    MG --> MP

    MP --> PUB
    SP --> PUB
    PUB --> PUBL
    PUBL --> ANA
    ANA --> EM
    EM -.->|"feedback futuro"| EIC
```

### 1.3 O que este documento é e não é

| É | Não é |
|---|---|
| Processo de negócio oficial | Implementação em código |
| Contrato de artefatos | Schema de banco |
| Referência para implementação | Definição de filas ou workers |
| Mapa de responsabilidades | Definição de endpoints |

---

## 2. Camadas do workflow

### 2.1 Três fases

| Fase | Etapas | Pergunta respondida |
|---|---|---|
| **Configuração** | Organization, Editorial Identity | "Quem somos e como produzimos?" |
| **Decisão** | Editor-in-Chief → Editorial Decision | "Qual história contar?" |
| **Produção** | Director → … → Media Package | "Como materializar?" |
| **Distribuição** | Publisher → Publication | "Como publicar?" |
| **Feedback** | Analytics → Editorial Memory | "O que aprendemos?" |

### 2.2 Diagrama de responsabilidades

```mermaid
flowchart LR
    subgraph THINK["Pensar"]
        EIC["Editor-in-Chief"]
    end

    subgraph PLAN["Planejar"]
        ED["Editorial Director"]
        CP["Content Planner"]
    end

    subgraph CREATE["Criar"]
        AD["Art Director"]
        MG["Media Generation"]
    end

    subgraph DELIVER["Entregar"]
        PUB["Publisher"]
    end

    subgraph LEARN["Aprender"]
        ANA["Analytics"]
        EM["Editorial Memory"]
    end

    EIC --> ED --> CP --> AD --> MG --> PUB --> ANA --> EM
```

| Camada | Componentes | Produz texto? | Produz mídia? | Decide? |
|---|---|---|---|---|
| Pensar | Editor-in-Chief | Não | Não | Sim |
| Planejar | Director, Planner | Sim (roteiro) | Não | Parcial |
| Criar | Art Director, Media Gen | Não (instruções) | Sim (assets) | Não |
| Entregar | Publisher | Não | Não | Não |
| Aprender | Analytics, Memory | Não | Não | Não |

---

## 3. Etapas do workflow

### 3.1 Organization

| Campo | Valor |
|---|---|
| **Objetivo** | Âncora de tenant — delimitar escopo, identidade corporativa e configuração regional |
| **Entrada** | — (raiz do workflow) |
| **Saída** | Contexto de organization (`organizationId`, mission, locale, timezone) |
| **Produtor** | Plataforma / admin |
| **Consumidor** | Todas as etapas downstream |
| **Critério de sucesso** | Organization em status `active` |

---

### 3.2 Editorial Identity

| Campo | Valor |
|---|---|
| **Objetivo** | Fornecer regras permanentes de produção editorial |
| **Entrada** | `organizationId` |
| **Saída** | Editorial Identity v{N} ativa (principles, audience, writingStyle, qualityBar, etc.) |
| **Produtor** | Organization admin |
| **Consumidor** | Editor-in-Chief, Editorial Director, Content Planner, Art Director, Approval Gate |
| **Critério de sucesso** | Versão `active` com princípios e quality bar definidos |

> Especificação completa: [RFC-006](./RFC-006-Editorial-Identity.md)

---

### 3.3 Editor-in-Chief

| Campo | Valor |
|---|---|
| **Objetivo** | Decidir qual história contar — juízo editorial estratégico |
| **Entrada** | Editorial Knowledge, Editorial Identity, Brand, Organization, Editorial History (opcional), Calendar (opcional) |
| **Saída** | `EditorialDecision` ou `Rejection` |
| **Produtor** | Editor-in-Chief (componente de plataforma) |
| **Consumidor** | Editorial Director |
| **Critério de sucesso** | Decision com `confidence >= threshold` e todos os quality criteria atendidos |

> Especificação completa: [RFC-007](./RFC-007-Editor-in-Chief.md)

**Nunca recebe:** Raw Content.

---

### 3.4 Editorial Decision

| Campo | Valor |
|---|---|
| **Objetivo** | Materializar o juízo editorial sobre uma história específica |
| **Entrada** | Output do Editor-in-Chief |
| **Saída** | Artefato `EditorialDecision` persistido |
| **Produtor** | Editor-in-Chief |
| **Consumidor** | Editorial Director |
| **Critério de sucesso** | Status `approved`; `consideredAngles[]` preenchido; `keyLearning` definido |

> Contrato completo: §4 deste documento.

---

### 3.5 Editorial Director

| Campo | Valor |
|---|---|
| **Objetivo** | Traduzir decisão editorial em mandato de produção — formato, tom-alvo, constraints |
| **Entrada** | EditorialDecision, Editorial Identity, Channel constraints (opcional) |
| **Saída** | `Editorial Package` |
| **Produtor** | Editorial Director (`editorial.director.v1`) |
| **Consumidor** | Content Planner |
| **Critério de sucesso** | Package com `format` definido, alinhado com `narrativeGoal` da Decision |

**Não faz:** Selecionar história (→ EIC). Escrever roteiro (→ Planner). Definir visual (→ Art Director).

---

### 3.6 Editorial Package

| Campo | Valor |
|---|---|
| **Objetivo** | Mandato de produção — especificação do que produzir e como |
| **Entrada** | Output do Editorial Director |
| **Saída** | Artefato `EditorialPackage` persistido |
| **Produtor** | Editorial Director |
| **Consumidor** | Content Planner |
| **Critério de sucesso** | Status `draft`; formato e constraints completos |

> Contrato completo: §5 deste documento.

---

### 3.7 Content Planner

| Campo | Valor |
|---|---|
| **Objetivo** | Transformar mandato de produção em narrativa estruturada |
| **Entrada** | Editorial Package, Editorial Identity, Editorial Decision (referência) |
| **Saída** | `Story Package` |
| **Produtor** | Content Planner (`editorial.planner.v1`) |
| **Consumidor** | Art Director, Media Generation, Publisher |
| **Critério de sucesso** | Story Package com script completo, CTA definido, sources atribuídas |

**Não faz:** Gerar imagens. Definir prompts visuais (→ Art Director).

---

### 3.8 Story Package

| Campo | Valor |
|---|---|
| **Objetivo** | Representar **apenas a narrativa** — roteiro aprovado para comunicação |
| **Entrada** | Output do Content Planner |
| **Saída** | Artefato `StoryPackage` persistido |
| **Produtor** | Content Planner |
| **Consumidor** | Art Director, Media Generation, Publisher |
| **Critério de sucesso** | Status `approved`; narrativa completa; sem dependência de assets visuais |

> Contrato completo: §6 deste documento.

---

### 3.9 Art Director

| Campo | Valor |
|---|---|
| **Objetivo** | Definir direção criativa visual para cada elemento da narrativa |
| **Entrada** | Story Package, Editorial Identity (visualPrinciples), Visual Identity, Presenter (opcional) |
| **Saída** | `Creative Package` |
| **Produtor** | Art Director (`art.director.v1`) |
| **Consumidor** | Media Generation Engine |
| **Critério de sucesso** | Creative Package com instruções para todos os slides/cenas |

**Não faz:** Gerar imagens. Escrever roteiro. Alterar narrativa.

---

### 3.10 Creative Package

| Campo | Valor |
|---|---|
| **Objetivo** | Representar **apenas a direção criativa** — instruções para geração de mídia |
| **Entrada** | Output do Art Director |
| **Saída** | Artefato `CreativePackage` persistido |
| **Produtor** | Art Director |
| **Consumidor** | Media Generation Engine |
| **Critério de sucesso** | Status `approved`; prompts e composição definidos para cada asset |

> Contrato completo: §7 deste documento.

---

### 3.11 Media Generation

| Campo | Valor |
|---|---|
| **Objetivo** | Produzir assets de mídia a partir de narrativa + direção criativa + presenter |
| **Entrada** | Story Package (aprovado), Creative Package (aprovado), Presenter (opcional) |
| **Saída** | `Media Package` |
| **Produtor** | Media Generation Engine |
| **Consumidor** | Publisher |
| **Critério de sucesso** | Todos assets gerados; formatos compatíveis com Channel |

**Não faz:** Alterar narrativa. Alterar direção criativa. Publicar.

> Presenter: [RFC-008](./RFC-008-Presenter-Model.md)

---

### 3.12 Media Package

| Campo | Valor |
|---|---|
| **Objetivo** | Representar **assets produzidos** — imagens, vídeos, thumbnails, legendas |
| **Entrada** | Output da Media Generation |
| **Saída** | Artefato `MediaPackage` persistido |
| **Produtor** | Media Generation Engine |
| **Consumidor** | Publisher |
| **Critério de sucesso** | Status `generated`; todos assets presentes e validados |

> Contrato completo: §8 deste documento.

---

### 3.13 Publisher

| Campo | Valor |
|---|---|
| **Objetivo** | Executar publicação no canal — efeito no mundo externo |
| **Entrada** | Story Package, Media Package, Channel config |
| **Saída** | `Publication` |
| **Produtor** | Publisher (`distribution.publish.v1` ou equivalente) |
| **Consumidor** | Analytics |
| **Critério de sucesso** | Publication em status `published`; URL externa registrada |

**Separado de geração:** Publisher nunca gera mídia. Media Generation nunca publica.

---

### 3.14 Publication

| Campo | Valor |
|---|---|
| **Objetivo** | Registrar ação de publicação no mundo externo |
| **Entrada** | Output do Publisher |
| **Saída** | Artefato `Publication` persistido |
| **Produtor** | Publisher |
| **Consumidor** | Analytics, Editorial Memory |
| **Critério de sucesso** | Status `published`; `externalUrl` e `publishedAt` preenchidos |

> Contrato completo: §9 deste documento.

---

### 3.15 Analytics

| Campo | Valor |
|---|---|
| **Objetivo** | Coletar métricas de performance da publicação |
| **Entrada** | Publication, Channel APIs, tempo |
| **Saída** | `AnalyticsSnapshot` |
| **Produtor** | Analytics collector (scheduled / webhook) |
| **Consumidor** | Editorial Memory, Intelligence (futuro) |
| **Critério de sucesso** | Métricas coletadas conforme `successMetrics` da Editorial Identity |

---

### 3.16 Editorial Memory

| Campo | Valor |
|---|---|
| **Objetivo** | Acumular aprendizado editorial — fechar o ciclo de feedback |
| **Entrada** | Publication + AnalyticsSnapshot |
| **Saída** | Registro append-only em Editorial Memory |
| **Produtor** | Memory writer (pós-publicação) |
| **Consumidor** | Editor-in-Chief (futuro), Intelligence, Editorial Director |
| **Critério de sucesso** | Registro persistido com link para packages e métricas |

> Contrato completo: §10 deste documento.

---

## 4. Contrato — Editorial Decision

### 4.1 Objetivo

Artefato que captura **o juízo editorial** sobre uma história — output exclusivo do Editor-in-Chief.

### 4.2 O que PODE conter

| Campo | Tipo | Obrigatório |
|---|---|---|
| `id` | UUID | sim |
| `organizationId` | UUID | sim |
| `editorialKnowledgeId` | UUID | sim |
| `editorialIdentityVersion` | string | sim |
| `status` | `approved` \| `rejected` | sim |
| `selectedAngle` | text | sim (se approved) |
| `whyThisStory` | text | sim |
| `whyNow` | text | sim |
| `educationalValue` | text | sim |
| `audienceFit` | object | sim |
| `originality` | object | sim |
| `technicalDepth` | enum | sim |
| `emotionalTone` | text | sim |
| `narrativeGoal` | text | sim |
| `keyLearning` | text | sim |
| `conflict` | text | sim |
| `revelation` | text | sim |
| `conclusion` | text | sim |
| `confidence` | number | sim |
| `consideredAngles` | array | sim |
| `decidedAt` | datetime | sim |

### 4.3 O que NUNCA pode conter

| Proibido | Motivo |
|---|---|
| `format` (NEWS, EXPLAINER) | Responsabilidade do Editorial Director |
| `script` / `slides` | Responsabilidade do Content Planner |
| `imagePrompt` / `artDirection` | Responsabilidade do Art Director |
| `generatedAssets` | Responsabilidade da Media Generation |
| `channelId` / `publishUrl` | Responsabilidade do Publisher |
| `copy` / `headline` / `cta` | Responsabilidade do Content Planner |
| `presenterId` | Seleção posterior no pipeline |
| Fatos não presentes no Editorial Knowledge | EIC não inventa |

### 4.4 Estados

```mermaid
stateDiagram-v2
    [*] --> approved: EIC aprova história
    [*] --> rejected: EIC rejeita
    approved --> [*]
    rejected --> [*]
```

| Estado | Terminal? | Próximo passo |
|---|---|---|
| `approved` | Não (alimenta pipeline) | Editorial Director |
| `rejected` | Sim | Workflow encerrado |

---

## 5. Contrato — Editorial Package

### 5.1 Objetivo

Mandato de produção — traduz `EditorialDecision` em especificação executável para o Content Planner.

### 5.2 O que PODE conter

| Campo | Tipo | Obrigatório |
|---|---|---|
| `id` | UUID | sim |
| `organizationId` | UUID | sim |
| `editorialDecisionId` | UUID | sim |
| `editorialKnowledgeId` | UUID | sim |
| `editorialIdentityVersion` | string | sim |
| `status` | enum | sim |
| `format` | enum | sim |
| `formatRationale` | text | sim |
| `targetChannel` | string | opcional |
| `targetAudience` | text | sim |
| `tone` | text | sim |
| `technicalDepth` | enum | sim |
| `slideCountTarget` | number | opcional |
| `durationTarget` | string | opcional |
| `constraints` | object | sim |
| `narrativeGuidance` | object | sim |
| `presenterId` | UUID | opcional |
| `metadata` | object | opcional |
| `createdAt` | datetime | sim |

#### `format` (valores)

`NEWS` · `EXPLAINER` · `HISTORICAL_COMPARISON` · `TECHNICAL_ANALYSIS` · `TIMELINE` · `CURIOSITY`

#### `narrativeGuidance` (conceitual)

```yaml
narrativeGuidance:
  keyLearning: "<from Decision>"
  conflict: "<from Decision>"
  revelation: "<from Decision>"
  conclusion: "<from Decision>"
  emotionalTone: "<from Decision>"
  narrativeGoal: "<from Decision>"
```

#### `constraints` (conceitual)

```yaml
constraints:
  maxSlides: 10
  maxCaptionChars: 2200
  requireSources: true
  requireCTA: true
  approvalRequired: true
```

### 5.3 O que NUNCA pode conter

| Proibido | Motivo |
|---|---|
| `script` / `slides` / `body` | → Story Package |
| `imagePrompt` / `shotType` | → Creative Package |
| `generatedImages` / `assets` | → Media Package |
| `externalUrl` | → Publication |
| Fatos inventados | Derivado do Knowledge via Decision |

### 5.4 Estados

```mermaid
stateDiagram-v2
    [*] --> draft: Director produz
    draft --> approved: gate / auto
    draft --> rejected: gate rejeitou
    approved --> in_production: Planner iniciou
    rejected --> archived
    in_production --> [*]
    archived --> [*]
```

| Estado | Significado |
|---|---|
| `draft` | Mandato criado, aguardando validação |
| `approved` | Pronto para Content Planner |
| `rejected` | Mandato inválido |
| `in_production` | Planner consumindo |
| `archived` | Descartado |

---

## 6. Contrato — Story Package

### 6.1 Objetivo

Representar **apenas a narrativa** — roteiro estruturado pronto para direção visual e geração de mídia.

> **Novo conceito.** Separa narrativa de direção visual e de assets gerados.

### 6.2 O que PODE conter

| Campo | Tipo | Obrigatório |
|---|---|---|
| `id` | UUID | sim |
| `organizationId` | UUID | sim |
| `editorialPackageId` | UUID | sim |
| `editorialDecisionId` | UUID | sim |
| `editorialKnowledgeId` | UUID | sim |
| `status` | enum | sim |
| `title` | string | sim |
| `summary` | text | sim |
| `hook` | text | sim |
| `mainMessage` | text | sim |
| `storytelling` | object | sim |
| `script` | array | sim |
| `structure` | object | sim |
| `rhythm` | object | sim |
| `cta` | text | sim |
| `sources` | array | sim |
| `observations` | text | opcional |
| `confidence` | number | sim |
| `metadata` | object | opcional |
| `createdAt` | datetime | sim |

#### `storytelling` (conceitual)

```yaml
storytelling:
  narrativeArc: progressive-disclosure
  openingTechnique: hook-question
  tensionPoint: "<from Decision.conflict>"
  resolutionPoint: "<from Decision.revelation>"
  closingTechnique: takeaway
```

#### `script` (conceitual)

```yaml
script:
  - index: 0
    role: hook
    title: "Por que a FIA mudou a regra de pit stop?"
    body: "Vocês viram o comunicado, mas entenderam o impacto?"
    notes: "Tom curioso, direto"

  - index: 1
    role: context
    title: "O que mudou"
    body: "A partir do GP da Áustria, mínimo de uma parada obrigatória..."
```

#### `structure` (conceitual)

```yaml
structure:
  totalSlides: 5
  acts:
    - { slides: [0], role: hook }
    - { slides: [1, 2], role: development }
    - { slides: [3], role: revelation }
    - { slides: [4], role: conclusion }
```

#### `rhythm` (conceitual)

```yaml
rhythm:
  pacing: varied
  sentenceLength: short-to-medium
  energyCurve: "low → build → peak → resolve"
```

#### `sources`

```yaml
sources:
  - label: "FIA Official"
    url: "https://..."
    excerpt: "..."
```

### 6.3 O que NUNCA pode conter

| Proibido | Motivo |
|---|---|
| `imagePrompt` / `shotType` / `background` | → Creative Package |
| `generatedImages` / `videoUrl` | → Media Package |
| `externalUrl` / `publishedAt` | → Publication |
| `format` | → Editorial Package (referência via `editorialPackageId`) |
| Direção visual de qualquer tipo | → Creative Package |

### 6.4 Estados

```mermaid
stateDiagram-v2
    [*] --> draft: Planner produz
    draft --> in_review: enviado para gate
    in_review --> approved: gate aprovou
    in_review --> rejected: gate rejeitou
    in_review --> revision: alteração solicitada
    revision --> in_review: reenviado
    approved --> in_production: Art Director iniciou
    rejected --> archived
    in_production --> [*]
    archived --> [*]
```

| Estado | Significado |
|---|---|
| `draft` | Roteiro gerado |
| `in_review` | Aguardando aprovação |
| `approved` | Narrativa validada |
| `rejected` | Narrativa rejeitada |
| `revision` | Retornado para ajuste |
| `in_production` | Em produção visual |
| `archived` | Descartado |

---

## 7. Contrato — Creative Package

### 7.1 Objetivo

Representar **apenas a direção criativa** — instruções para geração de mídia, sem assets produzidos.

> **Novo conceito.** Separa intenção visual de execução.

### 7.2 O que PODE conter

| Campo | Tipo | Obrigatório |
|---|---|---|
| `id` | UUID | sim |
| `organizationId` | UUID | sim |
| `storyPackageId` | UUID | sim |
| `editorialPackageId` | UUID | sim |
| `status` | enum | sim |
| `visualIdentityVersion` | string | sim |
| `presenterId` | UUID | opcional |
| `directions` | array | sim |
| `globalInstructions` | object | sim |
| `metadata` | object | opcional |
| `createdAt` | datetime | sim |

#### `directions[]` (por slide/cena)

| Campo | Tipo | Descrição |
|---|---|---|
| `slideIndex` | number | Índice correspondente no script |
| `shotType` | string | Tipo de plano |
| `subject` | string | Sujeito visual |
| `expression` | string | Expressão (se presenter) |
| `background` | string | Cenário |
| `composition` | object | Layout, enquadramento |
| `prompt` | text | Prompt para image generator |
| `references` | array | Referências visuais |
| `identityInstructions` | object | Instruções de identidade visual |

#### Exemplo de `directions[]`

```yaml
directions:
  - slideIndex: 0
    shotType: close-up
    subject: "Diagrama de pit stop com tempos por equipe"
    background: "dark technical, Box Aberto palette"
    composition:
      layout: title-top-diagram-center
      aspectRatio: "4:5"
      textOverlay: minimal
    prompt: "Technical diagram showing F1 pit stop times comparison..."
    references:
      - type: visual-identity
        ref: "colors.primary"
      - type: presenter
        ref: "<presenter-image-dataset-id>"
        condition: "if presenter appears"
    identityInstructions:
      palette: ["#E10600", "#1E1E1E"]
      style: dark-technical
      typography: headline-bold
```

#### `globalInstructions`

```yaml
globalInstructions:
  visualStyle: dark-technical
  brandMarkPosition: bottom-right
  presenterAppearance: optional
  consistencyRules:
    - "same palette across all slides"
    - "no celebrity faces"
```

### 7.3 O que NUNCA pode conter

| Proibido | Motivo |
|---|---|
| `generatedImageUrl` / `assetUrl` | → Media Package |
| `script` / `body` / `cta` | → Story Package |
| `title` / `hook` (alterados) | Narrativa é imutável |
| `externalUrl` | → Publication |
| Assets binários de qualquer tipo | → Media Package |

### 7.4 Estados

```mermaid
stateDiagram-v2
    [*] --> draft: Art Director produz
    draft --> in_review: enviado para gate
    in_review --> approved: gate aprovou
    in_review --> rejected: gate rejeitou
    approved --> in_production: Media Generation iniciou
    rejected --> archived
    in_production --> [*]
    archived --> [*]
```

---

## 8. Contrato — Media Package

### 8.1 Objetivo

Representar **assets de mídia produzidos** — resultado da execução criativa.

> **Novo conceito.** Único artefato que contém binários/referências a assets gerados.

### 8.2 O que PODE conter

| Campo | Tipo | Obrigatório |
|---|---|---|
| `id` | UUID | sim |
| `organizationId` | UUID | sim |
| `storyPackageId` | UUID | sim |
| `creativePackageId` | UUID | sim |
| `presenterId` | UUID | opcional |
| `status` | enum | sim |
| `assets` | array | sim |
| `metadata` | object | opcional |
| `generatedAt` | datetime | sim |

#### `assets[]`

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | UUID | Identificador do asset |
| `type` | enum | Tipo de mídia |
| `slideIndex` | number | Slide correspondente (se aplicável) |
| `storageRef` | string | Referência no storage |
| `format` | string | `png`, `jpg`, `mp4`, `srt`, etc. |
| `dimensions` | object | Largura × altura |
| `duration` | number | Segundos (vídeo/áudio) |
| `fileSize` | number | Bytes |
| `thumbnailRef` | string | Thumbnail (vídeo) |
| `captionFile` | string | Legenda (srt/vtt) |

#### Tipos de asset

| `type` | Descrição |
|---|---|
| `image` | Imagem de slide |
| `video` | Vídeo (Reels, Shorts, long-form) |
| `thumbnail` | Capa / thumbnail |
| `cover` | Capa de carrossel |
| `caption` | Arquivo de legenda |
| `audio` | Narração (TTS) |

#### Exemplo

```yaml
assets:
  - id: "<uuid>"
    type: image
    slideIndex: 0
    storageRef: "storage://org/packages/mp-001/slide-0.png"
    format: png
    dimensions: { width: 1080, height: 1350 }

  - id: "<uuid>"
    type: thumbnail
    storageRef: "storage://org/packages/mp-001/thumb.jpg"
    format: jpg
    dimensions: { width: 1080, height: 1350 }

  - id: "<uuid>"
    type: caption
    storageRef: "storage://org/packages/mp-001/captions.srt"
    format: srt
```

### 8.3 O que NUNCA pode conter

| Proibido | Motivo |
|---|---|
| `script` / narrativa alterada | → Story Package (imutável) |
| `prompt` / direção criativa | → Creative Package |
| `externalUrl` / `publishedAt` | → Publication |
| `format` / `editorialDecision` | Metadados estão nos packages upstream |

### 8.4 Estados

```mermaid
stateDiagram-v2
    [*] --> generating: Media Generation iniciou
    generating --> generated: todos assets prontos
    generating --> failed: erro na geração
    generated --> in_review: enviado para gate
    in_review --> approved: gate aprovou
    in_review --> rejected: gate rejeitou
    approved --> ready_to_publish: validado
    failed --> retry: retentativa
    retry --> generating
    rejected --> archived
    ready_to_publish --> [*]
    archived --> [*]
```

| Estado | Significado |
|---|---|
| `generating` | Assets em produção |
| `generated` | Assets prontos |
| `failed` | Erro — retentável |
| `in_review` | Aguardando aprovação |
| `approved` | Assets validados |
| `ready_to_publish` | Pronto para Publisher |
| `archived` | Descartado |

---

## 9. Contrato — Publication

### 9.1 Objetivo

Registrar a **ação de publicação** no mundo externo — separada de toda geração upstream.

### 9.2 O que PODE conter

| Campo | Tipo | Obrigatório |
|---|---|---|
| `id` | UUID | sim |
| `organizationId` | UUID | sim |
| `storyPackageId` | UUID | sim |
| `mediaPackageId` | UUID | sim |
| `channelId` | UUID | sim |
| `status` | enum | sim |
| `externalId` | string | sim (se published) |
| `externalUrl` | string | sim (se published) |
| `publishedAt` | datetime | sim (se published) |
| `scheduledAt` | datetime | opcional |
| `publishedContent` | object | sim |
| `metadata` | object | opcional |

#### `publishedContent` (conceitual)

```yaml
publishedContent:
  title: "<from Story Package>"
  caption: "<adapted for channel>"
  hashtags: ["#F1", "#BoxAberto"]
  assetRefs: ["<media-asset-ids>"]
  cta: "<from Story Package>"
```

### 9.3 O que NUNCA pode conter

| Proibido | Motivo |
|---|---|
| `script` completo alterado | Imutável desde Story Package |
| `imagePrompt` | Já executado — Creative Package |
| Assets binários inline | Referência via `mediaPackageId` |
| Métricas de performance | → Analytics |

### 9.4 Estados

```mermaid
stateDiagram-v2
    [*] --> scheduled: agendado
    [*] --> publishing: publish imediato
    scheduled --> publishing: horário atingido
    publishing --> published: sucesso
    publishing --> failed: erro no canal
    failed --> retry: retentativa
    retry --> publishing
    published --> archived: removido do canal
    archived --> [*]
```

| Estado | Significado |
|---|---|
| `scheduled` | Aguardando horário |
| `publishing` | Em execução no canal |
| `published` | Live no canal externo |
| `failed` | Erro — retentável |
| `archived` | Removido / expirado |

### 9.5 Separação geração vs. publicação

```mermaid
flowchart LR
    subgraph GENERATION["Geração (sem efeito externo)"]
        SP["Story Package"]
        CRP["Creative Package"]
        MP["Media Package"]
    end

    subgraph PUBLISHING["Publicação (efeito no mundo)"]
        PUB["Publisher"]
        PUBL["Publication"]
    end

    SP & CRP --> MP
    MP --> PUB
    SP --> PUB
    PUB --> PUBL
```

| Regra | Descrição |
|---|---|
| **PUB-1** | Nenhum asset é público antes de `Publication.status = published` |
| **PUB-2** | Publisher é o único componente com credenciais de canal |
| **PUB-3** | Falha em Publication não invalida Media Package |
| **PUB-4** | Republicar usa mesmo Media Package, nova Publication |

---

## 10. Editorial Memory

### 10.1 Objetivo

Modelar como o workflow **devolve aprendizado** para a plataforma — memória append-only que alimenta decisões futuras.

### 10.2 O que registra

```
EditorialMemoryRecord
├── id
├── organizationId
├── publicationId
├── storyPackageId
├── editorialDecisionId
├── editorialPackageId
├── channelId
├── presenterId
├── publishedAt
├── contentSnapshot
│   ├── title
│   ├── format
│   ├── narrativeGoal
│   ├── keyLearning
│   └── angle
├── performance
│   ├── reach
│   ├── engagement
│   ├── saves
│   ├── shares
│   ├── comments
│   ├── readTime
│   └── learningScore          # derivado de successMetrics
├── tags[]
└── recordedAt
```

### 10.3 Ciclo de feedback

```mermaid
flowchart TB
    PUBL["Publication"]
    ANA["Analytics"]
    EM["Editorial Memory"]
    EIC["Editor-in-Chief<br/>(futuro)"]
    ED["Editorial Director<br/>(futuro)"]
    INT["Intelligence<br/>(futuro)"]

    PUBL --> ANA --> EM
    EM -.->|"originality check"| EIC
    EM -.->|"format performance"| ED
    EM -.->|"trend signals"| INT
```

### 10.4 O que Memory NUNCA faz

| Proibido | Motivo |
|---|---|
| Reescrever histórico | Append-only (RFC-001 E6) |
| Alterar Knowledge Graph | Camadas separadas |
| Alterar Editorial Identity | Config é humana |
| Auto-publicar baseado em performance | Decisão editorial separada |

### 10.5 Invariantes

| Invariante | Descrição |
|---|---|
| **EM-1** | Todo registro referencia uma Publication `published` |
| **EM-2** | Registros nunca são editados — apenas append |
| **EM-3** | Performance é snapshot no momento da coleta |
| **EM-4** | Memory é tenant-scoped |

---

## 11. Estados — visão consolidada

### 11.1 Tabela de estados por artefato

| Artefato | Estados possíveis |
|---|---|
| **Editorial Decision** | `approved`, `rejected` |
| **Editorial Package** | `draft`, `approved`, `rejected`, `in_production`, `archived` |
| **Story Package** | `draft`, `in_review`, `approved`, `rejected`, `revision`, `in_production`, `archived` |
| **Creative Package** | `draft`, `in_review`, `approved`, `rejected`, `in_production`, `archived` |
| **Media Package** | `generating`, `generated`, `failed`, `in_review`, `approved`, `ready_to_publish`, `archived` |
| **Publication** | `scheduled`, `publishing`, `published`, `failed`, `archived` |

### 11.2 Diagrama de estados do pipeline

```mermaid
stateDiagram-v2
    state "Editorial Decision" as ED
    state "Editorial Package" as EP
    state "Story Package" as SP
    state "Creative Package" as CP
    state "Media Package" as MP
    state "Publication" as PUB

    [*] --> ED: EIC decide
    ED --> EP: Director produz
    EP --> SP: Planner produz
    SP --> CP: Art Director produz
    CP --> MP: Media Gen produz
    MP --> PUB: Publisher publica
    PUB --> [*]: Analytics + Memory
```

### 11.3 Gates de aprovação

| Gate | Artefato | Quem aprova |
|---|---|---|
| Gate 1 (opcional) | Editorial Package | Chief Editor / auto |
| Gate 2 | Story Package | Chief Editor |
| Gate 3 (opcional) | Creative Package | Chief Editor / auto |
| Gate 4 (opcional) | Media Package | Chief Editor / auto |
| Gate 5 | Publication | Chief Editor (se policy exige) |

Gates são configuráveis via `PublishingPrinciples` da Editorial Identity (RFC-006).

---

## 12. Rastreabilidade

### 12.1 Cadeia de referências

Cada artefato referencia seus upstream — permitindo audit trail completo:

```
Publication
  ├── mediaPackageId → Media Package
  │     ├── creativePackageId → Creative Package
  │     │     └── storyPackageId → Story Package
  │     │           ├── editorialPackageId → Editorial Package
  │     │           │     └── editorialDecisionId → Editorial Decision
  │     │           │           └── editorialKnowledgeId → Editorial Knowledge
  │     │           └── editorialDecisionId
  │     └── storyPackageId
  └── storyPackageId
```

### 12.2 Diagrama de rastreabilidade

```mermaid
flowchart BT
    EK["Editorial Knowledge"]
    DEC["Editorial Decision"]
    EP["Editorial Package"]
    SP["Story Package"]
    CRP["Creative Package"]
    MP["Media Package"]
    PUBL["Publication"]
    EM["Editorial Memory"]

    EK --> DEC --> EP --> SP --> CRP --> MP --> PUBL --> EM
```

---

## 13. Evolução — novos workflows

### 13.1 Princípio de extensibilidade

Novos workflows **compõem** etapas existentes — nunca as alteram.

```
Workflow = sequência configurável de steps
Step = invocação de componente com contrato definido
```

### 13.2 Anatomia de um workflow

```yaml
workflowDefinition:
  slug: daily-editorial-carousel
  version: "1.0.0"
  organizationId: "<org>"
  source: platform | tenant
  steps:
    - id: decide
      component: editor-in-chief
      required: true

    - id: direct
      component: editorial-director
      required: true
      skipIf: "decision.status == rejected"

    - id: plan
      component: content-planner
      required: true

    - id: art
      component: art-director
      required: true

    - id: media
      component: media-generation
      required: true

    - id: publish
      component: publisher
      required: false          # workflow pode parar antes
      gate: publication-gate
```

### 13.3 Workflows de referência

| Workflow | Steps | Uso |
|---|---|---|
| `full-editorial` | EIC → Director → Planner → Art → Media → Publish | Pipeline completo |
| `story-only` | EIC → Director → Planner | Apenas narrativa (website long-form) |
| `media-only` | Art → Media | Re-gerar mídia de Story existente |
| `publish-only` | Publish | Publicar Media Package aprovado |
| `breaking-news` | EIC → Director → Planner → Publish (sem media) | Text-only breaking |

### 13.4 Regras de extensão

| Regra | Descrição |
|---|---|
| **WF-1** | Novo workflow referencia componentes por slug, não por implementação |
| **WF-2** | Contratos de artefatos são estáveis — workflows novos usam mesmos packages |
| **WF-3** | Step opcional não altera contrato do step obrigatório anterior |
| **WF-4** | Workflow tenant override via versionamento, não fork de código |
| **WF-5** | Capability Policy (RFC-005) habilita/desabilita workflows por org |

### 13.5 Adicionar workflow sem alterar existentes

```mermaid
flowchart TB
    subgraph PLATFORM["Platform Workflows"]
        W1["full-editorial v1.0"]
        W2["story-only v1.0"]
        W3["breaking-news v1.0"]
    end

    subgraph TENANT["Tenant Workflows"]
        W4["box-aberto-daily v1.0"]
        W5["box-aberto-gp-weekend v1.0"]
    end

    subgraph COMPONENTS["Shared Components (imutáveis)"]
        C1["editor-in-chief"]
        C2["editorial-director"]
        C3["content-planner"]
        C4["art-director"]
        C5["media-generation"]
        C6["publisher"]
    end

    W1 & W2 & W3 --> COMPONENTS
    W4 & W5 --> COMPONENTS
```

---

## 14. Evolução — estado atual (Horizonte 1)

### 14.1 Gap entre H1 e alvo

No Horizonte 1, a implementação atual **combina** artefatos que este RFC separa:

| Artefato alvo (RFC-009) | Estado H1 |
|---|---|
| Editorial Decision | Não implementado (Director decide história) |
| Editorial Package | Parcial — formato no Director output |
| Story Package | Mergeado em `EditorialPackage.script` |
| Creative Package | Mergeado em `EditorialPackage.slideArtDirections` |
| Media Package | Não implementado |
| Publication | Não implementado |
| Editorial Memory | Não implementado |

### 14.2 Entidade monolítica atual

```
EditorialPackage (H1) ≈ Editorial Package + Story Package + Creative Package
```

### 14.3 Caminho de migração

| Fase | Ação |
|---|---|
| **M1** | Introduzir Editorial Decision + Editor-in-Chief |
| **M2** | Separar Story Package do EditorialPackage |
| **M3** | Separar Creative Package (slideArtDirections) |
| **M4** | Introduzir Media Package + Media Generation |
| **M5** | Introduzir Publication + Publisher |
| **M6** | Introduzir Editorial Memory + Analytics |
| **M7** | Deprecar monólito `EditorialPackage` |

---

## 15. Limites de domínio

### 15.1 Regras invariantes do workflow

| Regra | Descrição |
|---|---|
| **WF-E1** | Nenhuma etapa pula sua predecessora |
| **WF-E2** | Cada artefato tem um único produtor |
| **WF-E3** | Artefatos downstream nunca alteram upstream |
| **WF-E4** | Geração e publicação são fases separadas |
| **WF-E5** | Narrativa (Story) e visual (Creative) são artefatos distintos |
| **WF-E6** | Direção criativa (Creative) e assets (Media) são artefatos distintos |
| **WF-E7** | Todo artefato referencia `organizationId` |
| **WF-E8** | Workflow é processo de negócio — implementação é substituível |

### 15.2 Anti-patterns

| Anti-pattern | Correto |
|---|---|
| EditorialPackage monolítico com script + prompts + imagens | 4 packages separados |
| Publisher que gera imagens | Media Generation → Publisher |
| Art Director que escreve roteiro | Content Planner → Art Director |
| Director que seleciona história | Editor-in-Chief → Director |
| Analytics que altera Knowledge | Analytics → Editorial Memory (append) |
| Workflow hardcoded no código | Workflow Definition configurável |

---

## 16. Glossário

| Termo | Definição |
|---|---|
| **Editorial Workflow** | Processo de negócio que transforma knowledge em publicação |
| **Editorial Decision** | Juízo editorial sobre qual história contar |
| **Editorial Package** | Mandato de produção (formato + constraints) |
| **Story Package** | Narrativa estruturada (roteiro, CTA, sources) |
| **Creative Package** | Direção criativa (prompts, composição) |
| **Media Package** | Assets produzidos (imagens, vídeos, legendas) |
| **Publication** | Registro de publicação no mundo externo |
| **Editorial Memory** | Memória append-only de publicações e performance |
| **Gate** | Ponto de aprovação humana ou automatizada |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-29 | Workflow editorial oficial |

---

## Documentos relacionados

- [RFC-007 — Editor-in-Chief](./RFC-007-Editor-in-Chief.md)
- [RFC-006 — Editorial Identity](./RFC-006-Editorial-Identity.md)
- [RFC-008 — Presenter Model](./RFC-008-Presenter-Model.md)
- [RFC-005 — Organization Model](./RFC-005-Organization-Model.md)
- [RFC-004 — Data Model](./RFC-004-Data-Model.md)
- [RFC-003 — Execution Model](./RFC-003-Execution-Model.md)
