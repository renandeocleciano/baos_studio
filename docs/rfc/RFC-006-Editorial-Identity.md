# RFC-006 — Editorial Identity

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-29 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Product architects, editores, backend engineers, designers de operação editorial |
| **Relacionado** | [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md), [RFC-005 — Organization Model](./RFC-005-Organization-Model.md), [RFC-004 — Data Model](./RFC-004-Data-Model.md) |

---

## Resumo

Este documento define a **Editorial Identity** — o conjunto de regras permanentes que governam como uma Organization produz conteúdo.

A Editorial Identity responde:

> **"Como esta marca produz conteúdo?"**

Ela **não** responde:

> **"Como esta notícia deve ser tratada?"** — isso é decisão runtime do Editorial Director.

Este documento **não** define o comportamento do Editor-in-Chief. Define o **contrato editorial** que o Editor-in-Chief, agentes e gates consultarão no futuro.

Não descreve implementação (schema, migrations, código). Descreve o **modelo conceitual**, responsabilidades, relações, versionamento e limites de domínio.

**Princípio fundamental:**

> Identidade editorial é configuração permanente. Decisão editorial é evento transitório.

---

## 1. Posicionamento no modelo da plataforma

### 1.1 Onde a Editorial Identity vive

```mermaid
flowchart TB
    ORG["Organization"]
    EI["Editorial Identity<br/>(regras permanentes)"]
    EIC["Editor-in-Chief<br/>(governança humana)"]
    ED["Editorial Director<br/>(decisão por pauta)"]
    CP["Content Planner<br/>(execução do formato)"]

    ORG -->|possui 1..N versões| EI
    EI -->|informa| EIC
    EI -->|constraints| ED
    ED -->|brief| CP
    EIC -.->|aprova / rejeita| ED
```

### 1.2 Cadeia de influência

| Camada | O que faz | Horizonte temporal |
|---|---|---|
| **Organization** | Missão corporativa, valores, locale | Permanente |
| **Editorial Identity** | Regras de produção de conteúdo | Permanente (versionada) |
| **Editor-in-Chief** | Governança, aprovação, exceções | Contínuo (humano) |
| **Editorial Director** | Formato, ângulo, prioridade por pauta | Por execução |
| **Content Planner** | Slides, script, CTA por pacote | Por execução |

### 1.3 O que este documento cobre vs. não cobre

| Cobre | Não cobre |
|---|---|
| Mission editorial | Comportamento do Editor-in-Chief |
| Princípios, audiência, estilo | Decisão sobre notícia específica |
| Quality bar e métricas de sucesso | Templates de storytelling |
| Princípios visuais editoriais | Layouts, cores, tipografia (→ Visual Identity) |
| Princípios de publicação | Execução de publish (→ Distribution) |
| Versionamento da identidade | Versionamento de Editorial Package |

---

## 2. Definição

### 2.1 O que é Editorial Identity

A **Editorial Identity** é o documento vivo de configuração que expressa a filosofia editorial de uma Organization. É lida por agentes antes de produzir conteúdo e por humanos antes de aprovar.

Características:

- **Permanente** — muda raramente, com versionamento explícito
- **Declarativa** — descreve o que a marca faz e não faz
- **Agnóstica de pauta** — não referencia notícias, entidades ou trends
- **Tenant-scoped** — cada Organization possui a sua
- **Read-only em runtime** — agentes leem; nunca escrevem

### 2.2 Relação com princípios da plataforma (RFC-001 E1–E7)

Os princípios E1–E7 do RFC-001 são **invariantes da plataforma** — aplicam-se a todas as organizations.

A Editorial Identity **complementa**, nunca contradiz, esses princípios:

| Camada | Escopo | Exemplo |
|---|---|---|
| **Plataforma (E1–E7)** | Todas as organizations | "Fatos antes de narrativa" |
| **Editorial Identity** | Uma organization | "Explicar antes de opinar" |
| **Runtime (Director)** | Uma pauta | "Formato EXPLAINER, ângulo técnico" |

Se um princípio editorial de tenant conflitar com E1–E7, o princípio de plataforma prevalece.

---

## 3. Estrutura conceitual

### 3.1 Visão do agregado

```
EditorialIdentity
├── metadata
│   ├── id
│   ├── organizationId
│   ├── version
│   ├── status                    # draft | active | superseded
│   ├── effectiveFrom
│   └── createdBy
├── mission
├── editorialPrinciples[]
├── audience
├── writingStyle
├── editorialObjectives[]
├── allowedContent[]
├── forbiddenContent[]
├── contentQualityBar
├── storytellingPrinciples[]
├── visualPrinciples[]
├── publishingPrinciples
└── successMetrics
```

### 3.2 Diagrama de composição

```mermaid
flowchart TB
    subgraph EI["Editorial Identity v{N}"]
        M["Mission"]
        EP["Editorial Principles"]
        AU["Audience"]
        WS["Writing Style"]
        EO["Editorial Objectives"]
        AC["Allowed Content"]
        FC["Forbidden Content"]
        QB["Content Quality Bar"]
        SP["Storytelling Principles"]
        VP["Visual Principles"]
        PP["Publishing Principles"]
        SM["Success Metrics"]
    end

    M --> EP
    EP --> AU --> WS
    WS --> EO
    EO --> AC & FC
    AC & FC --> QB
    QB --> SP & VP
    SP & VP --> PP
    PP --> SM
```

---

## 4. Mission

### 4.1 Objetivo

Responder **por que esta organization produz conteúdo editorial** — o propósito editorial, que pode ser mais específico que a mission corporativa da Organization.

### 4.2 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `statement` | text | Declaração da missão editorial |
| `rationale` | text | Contexto e motivação (opcional) |

### 4.3 Distinção Organization.mission vs. Editorial Identity.mission

| Conceito | Pergunta | Exemplo Box Aberto |
|---|---|---|
| **Organization.mission** | Por que a empresa existe? | "Democratizar conhecimento de F1 para fãs brasileiros" |
| **Editorial Identity.mission** | Por que produzimos conteúdo? | "Transformar eventos de corrida em aprendizado acessível" |

### 4.4 Uso por agentes

- **Editorial Director** — filtra pautas alinhadas à missão
- **Content Planner** — valida se o pacote cumpre o propósito
- **Editor-in-Chief** (futuro) — critério de aprovação estratégica

---

## 5. Editorial Principles

### 5.1 Objetivo

Definir **princípios invioláveis** que guiam toda produção editorial da organization — regras de conduta editorial, não preferências de estilo.

### 5.2 Estrutura conceitual

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | string | Identificador estável (`explain-before-opine`) |
| `statement` | text | Enunciado do princípio |
| `priority` | enum | `critical` \| `high` \| `standard` |
| `rationale` | text | Por que existe (opcional) |
| `enforcement` | enum | `hard-block` \| `warn` \| `advisory` |

### 5.3 Princípios de referência

Estes são exemplos de princípios que uma organization pode adotar. Não são obrigatórios nem prescritivos.

| ID | Princípio | Enforcement sugerido |
|---|---|---|
| `explain-before-opine` | Explicar antes de opinar | hard-block |
| `prioritize-understanding` | Priorizar entendimento sobre reação | advisory |
| `no-clickbait` | Não fazer clickbait | hard-block |
| `no-news-summaries` | Não resumir notícias — adicionar valor | hard-block |
| `teach-concepts` | Ensinar conceitos, não apenas reportar | advisory |
| `build-authority` | Criar autoridade com profundidade | advisory |
| `attribute-sources` | Sempre atribuir fontes | hard-block |
| `no-speculation-as-fact` | Não apresentar especulação como fato | hard-block |

### 5.4 Exemplo — Box Aberto

```yaml
editorialPrinciples:
  - id: explain-before-opine
    statement: "Explicar o mecanismo antes de emitir opinião"
    priority: critical
    enforcement: hard-block

  - id: no-clickbait
    statement: "Títulos devem informar, nunca enganar"
    priority: critical
    enforcement: hard-block

  - id: no-news-summaries
    statement: "Não republicar notícias sem valor agregado"
    priority: high
    enforcement: warn

  - id: teach-concepts
    statement: "Cada peça deve ensinar pelo menos um conceito"
    priority: high
    enforcement: advisory
```

### 5.5 Limites

- Princípios editoriais **não** são prompts de LLM — são regras consultadas por agentes e gates
- Princípios **não** substituem Content Quality Bar — princípios são filosóficos; quality bar é mensurável

---

## 6. Audience

### 6.1 Objetivo

Modelar **para quem** a organization escreve — perfil de leitores, nível de conhecimento esperado e profundidade técnica tolerada.

### 6.2 Estrutura conceitual

```
Audience
├── primary
│   ├── description
│   ├── demographics
│   ├── interests[]
│   └── painPoints[]
├── secondary
│   ├── description
│   └── relationshipToPrimary
├── expectedKnowledge
│   ├── baseline          # o que o leitor já sabe
│   ├── assumptions[]     # premissas seguras
│   └── glossaryPolicy    # quando explicar termos
└── technicalLevel
    ├── level             # beginner | intermediate | advanced | mixed
    ├── jargonTolerance   # none | explained | assumed
    └── depthExpectation  # surface | moderate | deep
```

### 6.3 Campos detalhados

| Campo | Descrição |
|---|---|
| `primary.description` | Público principal em prosa |
| `primary.demographics` | Faixa etária, região, perfil |
| `primary.interests` | Interesses dominantes |
| `expectedKnowledge.baseline` | Conhecimento mínimo assumido |
| `expectedKnowledge.glossaryPolicy` | `always-explain` \| `explain-on-first-use` \| `assume-familiar` |
| `technicalLevel.level` | Nível técnico global da marca |
| `technicalLevel.jargonTolerance` | Quanto jargão é aceitável sem explicação |

### 6.4 Exemplo — Box Aberto

```yaml
audience:
  primary:
    description: "Fãs de F1 no Brasil, 18-45 anos, acompanham corridas mas não dominam regulamento"
    demographics: "Brasil, urbano, digital-first"
    interests: ["F1", "tecnologia automotiva", "estratégia de corrida"]
    painPoints: ["não entendem decisões da FIA", "confusão com termos técnicos"]

  secondary:
    description: "Entusiastas hardcore que buscam profundidade"
    relationshipToPrimary: "subconjunto que tolera mais jargão"

  expectedKnowledge:
    baseline: "Conhece pilotos, equipes e calendário básico"
    assumptions: ["Sabe o que é pole position", "Conhece formato de qualificação"]
    glossaryPolicy: explain-on-first-use

  technicalLevel:
    level: intermediate
    jargonTolerance: explained
    depthExpectation: moderate
```

### 6.5 Uso por agentes

| Agente | Como usa Audience |
|---|---|
| Editorial Director | Filtra profundidade do formato |
| Content Planner | Ajusta vocabulário e slide count |
| Knowledge Extractor | Calibra `technicalDepth` da extração |

---

## 7. Writing Style

### 7.1 Objetivo

Definir **como a organization escreve** — dimensões de linguagem que todos os textos produzidos devem respeitar.

### 7.2 Estrutura conceitual

```
WritingStyle
├── language              # pt-BR, en-US
├── formality             # informal | neutral | formal
├── depth                 # surface | moderate | deep
├── humor                 # none | subtle | moderate | prominent
├── rhythm                # staccato | flowing | varied
├── textLength
│   ├── headline
│   ├── body
│   ├── caption
│   └── carousel
├── voice
│   ├── person            # first | second | third
│   ├── tone              # descritor livre
│   └── energy            # calm | energetic | urgent
└── constraints
    ├── emojiPolicy
    ├── hashtagPolicy
    └── abbreviationPolicy
```

### 7.3 Dimensões detalhadas

| Dimensão | Valores | Impacto |
|---|---|---|
| **language** | locale BCP-47 | Idioma de produção |
| **formality** | informal → formal | Registro linguístico |
| **depth** | surface → deep | Quanto contexto por parágrafo |
| **humor** | none → prominent | Uso de humor e ironia |
| **rhythm** | staccato / flowing / varied | Comprimento e cadência de frases |
| **textLength** | por formato | Limites soft por tipo de peça |

#### `textLength` (conceitual)

| Formato | Campo | Exemplo Box Aberto |
|---|---|---|
| Headline | `maxChars` | 80 |
| Body (artigo) | `targetWords` | 800–1500 |
| Caption (Instagram) | `maxChars` | 500 |
| Carousel slide | `maxChars` | 120 |

### 7.4 Exemplo — Box Aberto

```yaml
writingStyle:
  language: pt-BR
  formality: informal
  depth: moderate
  humor: subtle
  rhythm: varied
  textLength:
    headline: { maxChars: 80 }
    body: { targetWords: "800-1500" }
    caption: { maxChars: 500 }
    carousel: { maxChars: 120 }
  voice:
    person: second-plural    # "vocês", "a gente"
    tone: informal-técnico
    energy: energetic
  constraints:
    emojiPolicy: channels-only
    hashtagPolicy: max-10-relevant
    abbreviationPolicy: explain-first-use
```

### 7.5 Limites

- Writing Style **não** define copy de uma peça específica — Content Planner executa
- Writing Style **não** substitui Channel.formatConstraints — canal pode impor limites adicionais

---

## 8. Editorial Objectives

### 8.1 Objetivo

Definir **o que a organization busca alcançar** com seu conteúdo — intenções editoriais recorrentes que orientam escolha de formato e ângulo.

### 8.2 Estrutura conceitual

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | string | Identificador (`teach`, `inform`, `contextualize`) |
| `label` | string | Nome legível |
| `description` | text | O que significa para esta org |
| `priority` | number | Ordem de preferência (1 = mais importante) |
| `preferredFormats` | string[] | Formatos que servem este objetivo |

### 8.3 Objetivos de referência

| ID | Objetivo | Descrição |
|---|---|---|
| `teach` | Ensinar | Transmitir conceito ou mecanismo |
| `inform` | Informar | Comunicar fato relevante com clareza |
| `contextualize` | Contextualizar | Situar evento no panorama maior |
| `compare` | Comparar | Contrastar opções, decisões ou cenários |
| `educate` | Educar | Construir conhecimento progressivo |
| `build-authority` | Aumentar autoridade | Demonstrar expertise e confiabilidade |

### 8.4 Exemplo — Box Aberto

```yaml
editorialObjectives:
  - id: teach
    label: Ensinar
    description: "Cada peça deve deixar o leitor sabendo algo que não sabia"
    priority: 1
    preferredFormats: [EXPLAINER, DEEP_DIVE]

  - id: contextualize
    label: Contextualizar
    description: "Conectar o evento ao regulamento, história ou estratégia"
    priority: 2
    preferredFormats: [EXPLAINER, NEWS]

  - id: inform
    label: Informar
    description: "Breaking news com clareza, sem sensacionalismo"
    priority: 3
    preferredFormats: [NEWS]
```

### 8.5 Relação com Editorial Director

O Editorial Director escolhe **um objetivo primário por pauta**, ponderando os objetivos da identidade contra o Knowledge disponível. A identidade define o menu; o Director escolhe o prato.

---

## 9. Allowed Content

### 9.1 Objetivo

Definir **categorias de conteúdo permitidas** — o universo temático e formativo que a organization abraça.

### 9.2 Estrutura conceitual

```
AllowedContent
├── categories[]
│   ├── id
│   ├── label
│   ├── description
│   └── examples[]
└── policies
    ├── requireSourceAttribution
    ├── allowOpinion
    └── allowSpeculation
```

### 9.3 Exemplo — Box Aberto

```yaml
allowedContent:
  categories:
    - id: race-analysis
      label: Análise de corrida
      description: "Debriefing técnico pós-corrida"
      examples: ["análise de pit stops", "estratégia de pneus"]

    - id: regulation
      label: Regulamento
      description: "Explicação de regras e mudanças regulatórias"

    - id: technology
      label: Tecnologia
      description: "Inovações técnicas de carro e pista"

    - id: driver-profile
      label: Perfil de piloto
      description: "Contexto profissional e técnico, não pessoal"

  policies:
    requireSourceAttribution: true
    allowOpinion: true        # desde que identificada como opinião
    allowSpeculation: false   # salvo marcado explicitamente
```

---

## 10. Forbidden Content

### 10.1 Objetivo

Definir **categorias de conteúdo proibidas** — linhas vermelhas que agentes e gates devem bloquear.

### 10.2 Estrutura conceitual

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | string | Identificador |
| `label` | string | Nome da categoria |
| `description` | text | Por que é proibido |
| `enforcement` | enum | `hard-block` \| `require-approval` |
| `examples` | string[] | Exemplos concretos |

### 10.3 Categorias de referência

| ID | Categoria | Enforcement |
|---|---|---|
| `personal-gossip` | Fofoca pessoal de pilotos/equipes | hard-block |
| `unverified-rumors` | Rumores sem fonte | hard-block |
| `betting-promotion` | Promoção de apostas | hard-block |
| `political-endorsement` | Endosso político | hard-block |
| `hate-speech` | Discurso de ódio | hard-block |
| `raw-news-repost` | Republicação sem valor agregado | hard-block |
| `sensationalism` | Sensacionalismo | hard-block |

### 10.4 Exemplo — Box Aberto

```yaml
forbiddenContent:
  - id: personal-gossip
    label: Vida pessoal
    description: "Não cobrir vida pessoal de pilotos, relacionamentos ou polêmicas pessoais"
    enforcement: hard-block

  - id: unverified-rumors
    label: Rumores
    description: "Não publicar transferências ou mudanças sem fonte verificável"
    enforcement: hard-block

  - id: raw-news-repost
    label: Resumo de notícia
    description: "Não resumir comunicado de imprensa sem análise ou contexto"
    enforcement: hard-block
```

### 10.5 Validação em runtime (conceitual)

```
Editorial Director.selectTopic(knowledge, editorialIdentity):
  for category in forbiddenContent:
    if topic.matches(category):
      if category.enforcement == hard-block:
        reject(topic, reason=category.id)
      if category.enforcement == require-approval:
        flag(topic, requiresApproval=true)
```

---

## 11. Content Quality Bar

### 11.1 Objetivo

Definir **critérios mínimos mensuráveis** que todo conteúdo deve atingir antes de ser aprovado — a barra de qualidade editorial.

### 11.2 Estrutura conceitual

```
ContentQualityBar
├── criteria[]
│   ├── id
│   ├── statement
│   ├── required          # boolean
│   ├── measurable        # boolean
│   └── validationHint    # como verificar (conceitual)
└── minimumScore          # 0.0–1.0 (futuro: scoring automático)
```

### 11.3 Critérios de referência

| ID | Critério | Required | Mensurável |
|---|---|---|---|
| `must-teach` | Deve ensinar algo concreto | sim | parcial |
| `must-have-context` | Deve possuir contexto além do fato | sim | parcial |
| `must-have-sources` | Deve possuir fontes atribuídas | sim | sim |
| `must-generate-learning` | Deve gerar aprendizado mensurável | sim | parcial |
| `must-match-audience` | Deve ser adequado ao nível técnico da audiência | sim | parcial |
| `must-align-mission` | Deve alinhar-se à mission editorial | sim | parcial |

### 11.4 Exemplo — Box Aberto

```yaml
contentQualityBar:
  criteria:
    - id: must-teach
      statement: "O leitor deve aprender pelo menos um conceito novo"
      required: true
      measurable: false
      validationHint: "Verificar se slides ou body explicam mecanismo, não apenas reportam"

    - id: must-have-context
      statement: "Fato deve vir acompanhado de contexto regulatório, histórico ou estratégico"
      required: true
      measurable: false

    - id: must-have-sources
      statement: "Toda afirmação factual deve ter fonte identificável"
      required: true
      measurable: true
      validationHint: "sources[] não vazio; confidence >= 0.7"

    - id: must-generate-learning
      statement: "Leitor deve sair mais informado do que entrou"
      required: true
      measurable: false

  minimumScore: 0.8
```

### 11.5 Quem valida

| Validador | Quando | Como |
|---|---|---|
| **Content Planner** | Produção | Self-check contra criteria |
| **Editorial Director** | Seleção de pauta | Pré-filtro de viabilidade |
| **Editor-in-Chief** (futuro) | Aprovação | Revisão humana contra bar |
| **Approval Gate** | Pré-publish | Checklist automatizado + humano |

---

## 12. Storytelling Principles

### 12.1 Objetivo

Modelar **como histórias são construídas** — princípios narrativos, não templates.

> **Não criar templates.** Criar princípios que agentes interpretam por contexto.

### 12.2 Estrutura conceitual

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | string | Identificador |
| `principle` | text | Enunciado |
| `description` | text | Como aplicar |
| `appliesTo` | string[] | Formatos afetados |

### 12.3 Princípios de referência

| ID | Princípio | Descrição |
|---|---|---|
| `hook-first` | Gancho antes do contexto | Primeiro slide/frase deve capturar atenção com pergunta ou dado surpreendente |
| `progressive-disclosure` | Revelação progressiva | Do simples ao complexo; não sobrecarregar no início |
| `concrete-before-abstract` | Concreto antes de abstrato | Exemplo real antes de regra geral |
| `one-idea-per-slide` | Uma ideia por slide | Carrossel: cada slide = um conceito |
| `close-with-takeaway` | Fechar com aprendizado | Último slide resume o que o leitor aprendeu |
| `tension-and-resolution` | Tensão e resolução | Apresentar problema/pergunta e resolver |
| `avoid-chronological-dump` | Evitar dump cronológico | Não listar eventos em ordem sem narrativa |

### 12.4 Exemplo — Box Aberto

```yaml
storytellingPrinciples:
  - id: hook-first
    principle: "Abrir com gancho que gera curiosidade técnica"
    description: "Pergunta ou dado que o leitor não sabe explicar"
    appliesTo: [NEWS, EXPLAINER, CAROUSEL]

  - id: progressive-disclosure
    principle: "Do fato ao mecanismo ao impacto"
    description: "Slide 1: o que aconteceu. Slides 2-3: por que. Slide final: o que muda"
    appliesTo: [CAROUSEL, EXPLAINER]

  - id: one-idea-per-slide
    principle: "Uma ideia por slide"
    appliesTo: [CAROUSEL]

  - id: close-with-takeaway
    principle: "Último slide = aprendizado"
    description: "O leitor deve poder responder 'o que aprendi?'"
    appliesTo: [CAROUSEL, EXPLAINER]
```

### 12.5 Limites

- Storytelling Principles **não** são scripts — Content Planner interpreta
- Storytelling Principles **não** definem número de slides — Channel + formato definem constraints

---

## 13. Visual Principles

### 13.1 Objetivo

Modelar **princípios visuais editoriais** — como a organization pensa visualmente no contexto editorial.

> **Não definir layouts.** Princípios orientam Art Director e geradores de imagem.

### 13.2 Distinção Visual Principles vs. Visual Identity (RFC-005)

| Conceito | RFC-006 Visual Principles | RFC-005 Visual Identity |
|---|---|---|
| **Escopo** | Filosofia visual editorial | Tokens de design (cores, fontes) |
| **Exemplo** | "Priorizar diagramas sobre fotos de stock" | `primary: #E10600` |
| **Quem consome** | Art Director (decisão criativa) | Image Generator (execução) |

### 13.3 Estrutura conceitual

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | string | Identificador |
| `principle` | text | Enunciado |
| `description` | text | Aplicação |
| `priority` | enum | `preferred` \| `required` \| `forbidden` |

### 13.4 Princípios de referência

| ID | Princípio | Priority |
|---|---|---|
| `diagrams-over-stock` | Preferir diagramas explicativos a fotos genéricas | preferred |
| `data-visualization` | Usar visualização de dados quando há números | preferred |
| `dark-technical-aesthetic` | Estética escura e técnica | preferred |
| `no-celebrity-faces` | Evitar rostos de celebridades sem contexto | forbidden |
| `brand-consistency` | Manter consistência com Visual Identity | required |
| `text-in-image-minimal` | Texto em imagem deve ser mínimo | required |
| `authentic-over-polished` | Autenticidade sobre perfeição artificial | preferred |

### 13.5 Exemplo — Box Aberto

```yaml
visualPrinciples:
  - id: diagrams-over-stock
    principle: "Diagramas técnicos > fotos de stock de carros"
    description: "Quando explicar mecanismo, gerar diagrama; não usar foto genérica de F1"
    priority: preferred

  - id: dark-technical-aesthetic
    principle: "Estética escura, técnica, alto contraste"
    priority: preferred

  - id: no-celebrity-faces
    principle: "Não gerar imagens com rostos reconhecíveis de pilotos"
    priority: forbidden

  - id: text-in-image-minimal
    principle: "Texto na imagem limitado a labels técnicos"
    priority: required
```

---

## 14. Publishing Principles

### 14.1 Objetivo

Modelar **critérios de publicação** — quando, como e sob quais condições conteúdo pode ser publicado.

### 14.2 Estrutura conceitual

```
PublishingPrinciples
├── approvalPolicy
│   ├── defaultMode           # manual | auto-with-gate | auto
│   ├── requireEditorInChief  # boolean
│   └── escalationRules[]
├── timingPolicy
│   ├── breakingNewsMaxDelay  # minutos
│   ├── evergreenNoRush       # boolean
│   └── preferredPublishWindows[]
├── channelPolicy
│   ├── crossPostAllowed      # boolean
│   ├── adaptPerChannel       # boolean
│   └── channelPriority[]     # ordem de publicação
└── retractionPolicy
    ├── correctionProcess
    └── unpublishAllowed
```

### 14.3 Campos detalhados

| Campo | Descrição |
|---|---|
| `approvalPolicy.defaultMode` | Modo padrão de aprovação |
| `approvalPolicy.requireEditorInChief` | Se EIC deve aprovar toda peça |
| `timingPolicy.breakingNewsMaxDelay` | SLA para breaking news |
| `channelPolicy.adaptPerChannel` | Se conteúdo deve ser adaptado por canal |
| `retractionPolicy.correctionProcess` | Como corrigir erros publicados |

### 14.4 Exemplo — Box Aberto

```yaml
publishingPrinciples:
  approvalPolicy:
    defaultMode: manual
    requireEditorInChief: true
    escalationRules:
      - condition: "breaking-news"
        mode: fast-track
        maxApprovalMinutes: 30

  timingPolicy:
    breakingNewsMaxDelay: 60
    evergreenNoRush: true
    preferredPublishWindows:
      - { day: weekday, hour: "18:00-21:00", timezone: America/Sao_Paulo }

  channelPolicy:
    crossPostAllowed: true
    adaptPerChannel: true
    channelPriority: [instagram, website, youtube]

  retractionPolicy:
    correctionProcess: "Publicar correção vinculada à peça original"
    unpublishAllowed: true
```

### 14.5 Limites

- Publishing Principles **não** executam publish — definem política
- Publishing Principles **não** definem credenciais de canal — Channel entity (RFC-005)
- Comportamento do Editor-in-Chief na aprovação **não** é definido aqui

---

## 15. Success Metrics

### 15.1 Objetivo

Definir **como a organization mede sucesso editorial** — além de vanity metrics.

### 15.2 Estrutura conceitual

```
SuccessMetrics
├── primary[]
│   ├── id
│   ├── label
│   ├── description
│   ├── measurement          # como medir
│   └── weight               # peso relativo (0.0–1.0)
├── secondary[]
└── antiMetrics[]            # métricas que NÃO importam
```

### 15.3 Métricas de referência

| ID | Métrica | Categoria | Peso sugerido |
|---|---|---|---|
| `learning` | Aprendizado gerado | Qualidade | alto |
| `authority` | Autoridade percebida | Marca | alto |
| `retention` | Retreção (tempo, return visits) | Engajamento | médio |
| `shares` | Compartilhamentos | Distribuição | médio |
| `comments-quality` | Comentários substantivos | Engajamento | médio |
| `saves` | Salvamentos | Intenção | médio |
| `reach` | Alcance | Distribuição | baixo |

### 15.4 Anti-métricas

Métricas que a organization **explicitamente não prioriza**:

| ID | Anti-métrica | Por quê |
|---|---|---|
| `vanity-likes` | Curtidas sem engajamento | Não indicam aprendizado |
| `viral-for-viral` | Viralização sem substância | Conflita com princípios editoriais |
| `click-through-only` | CTR sem retenção | Clickbait proxy |

### 15.5 Exemplo — Box Aberto

```yaml
successMetrics:
  primary:
    - id: learning
      label: Aprendizado
      description: "Comentários e saves indicando que o leitor aprendeu algo"
      measurement: "ratio saves+educational-comments / reach"
      weight: 0.35

    - id: authority
      label: Autoridade
      description: "Menções, citações e retorno de leitores recorrentes"
      measurement: "return-visitor-rate + mention-count"
      weight: 0.30

    - id: retention
      label: Retenção
      description: "Tempo na peça e taxa de leitura completa"
      measurement: "avg-read-time / expected-read-time"
      weight: 0.20

  secondary:
    - id: shares
      label: Compartilhamentos
      weight: 0.10

    - id: comments-quality
      label: Comentários substantivos
      weight: 0.05

  antiMetrics:
    - id: vanity-likes
      label: Curtidas isoladas
      reason: "Não correlacionam com missão editorial"
```

### 15.6 Uso futuro

- **Intelligence Plane** — retroalimenta Editorial Director com performance por objetivo
- **Editor-in-Chief** — dashboard de saúde editorial
- **Editorial Memory** — armazena métricas por publicação para comparação

---

## 16. Versionamento

### 16.1 Objetivo

A Editorial Identity deve ser **versionável** — permitir evolução sem perder histórico e garantir que conteúdo produzido referencie a versão vigente no momento da produção.

### 16.2 Modelo de versionamento

```
EditorialIdentityVersion
├── id
├── organizationId
├── version                     # semver: 1.0.0, 1.1.0, 2.0.0
├── status                      # draft | active | superseded
├── effectiveFrom               # datetime
├── effectiveUntil              # datetime | null
├── changeLog                   # text
├── changedSections[]           # quais seções mudaram
├── approvedBy                  # userId (Editor-in-Chief ou admin)
└── snapshot                    # EditorialIdentity completa imutável
```

### 16.3 Regras de versionamento

| Regra | Descrição |
|---|---|
| **V1 — Uma ativa** | Apenas uma versão `active` por organization |
| **V2 — Imutabilidade** | Versões `superseded` nunca são editadas |
| **V3 — Rastreabilidade** | Editorial Package referencia `editorialIdentityVersion` |
| **V4 — Draft seguro** | Versões `draft` não afetam produção |
| **V5 — Semver** | Major = mudança de princípios; Minor = ajuste de estilo; Patch = typo |

### 16.4 Diagrama de ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> draft: nova versão criada
    draft --> active: aprovação (EIC ou admin)
    active --> superseded: nova versão ativada
    superseded --> [*]
    draft --> [*]: descartada
```

### 16.5 Impacto de mudança por tipo

| Tipo de mudança | Semver | Impacto em produção |
|---|---|---|
| Corrigir typo em mission | patch | Nenhum |
| Ajustar textLength | minor | Novos pacotes apenas |
| Adicionar forbidden category | minor | Gates passam a bloquear |
| Mudar princípio crítico | major | Revisão de pacotes em draft |
| Mudar audience.technicalLevel | major | Recalibração de agentes |

### 16.6 Referência em runtime

```
EditorialPackage.metadata:
  editorialIdentityVersion: "1.2.0"
  editorialIdentitySnapshotId: "<uuid>"
```

Isso garante auditabilidade: "este pacote foi produzido sob quais regras?"

---

## 17. Fluxo completo — quem consome o quê

### 17.1 Diagrama principal

```mermaid
flowchart TB
    ORG["Organization"]
    EI["Editorial Identity v1.2.0<br/>(regras permanentes)"]
    EIC["Editor-in-Chief<br/>(governança humana)"]
    ED["Editorial Director<br/>(decisão por pauta)"]
    CP["Content Planner<br/>(execução do formato)"]
    AD["Art Director"]
    GATE["Approval Gate"]
    PUB["Publishing"]
    MEM["Editorial Memory"]

    ORG --> EI
    EI -->|"principles, objectives,<br/>allowed/forbidden"| ED
    EI -->|"writingStyle, audience,<br/>storytelling"| CP
    EI -->|"visualPrinciples"| AD
    EI -->|"qualityBar, publishingPrinciples"| GATE
    EI -.->|"referência futura"| EIC

    ED -->|"format + angle"| CP
    CP -->|"Editorial Package"| GATE
    AD -->|"art directions"| GATE
    EIC -->|"approve / reject"| GATE
    GATE -->|"approved"| PUB
    PUB --> MEM
    MEM -.->|"successMetrics feedback"| EI
```

### 17.2 Matriz de consumo

| Seção da Editorial Identity | Editorial Director | Content Planner | Art Director | Approval Gate | Editor-in-Chief |
|---|---|---|---|---|---|
| Mission | ✅ filtro de pauta | ✅ validação | — | — | ✅ (futuro) |
| Editorial Principles | ✅ constraints | ✅ self-check | — | ✅ checklist | ✅ (futuro) |
| Audience | ✅ profundidade | ✅ vocabulário | — | — | — |
| Writing Style | — | ✅ execução | — | ✅ review | — |
| Editorial Objectives | ✅ seleção | ✅ alinhamento | — | — | ✅ (futuro) |
| Allowed Content | ✅ filtro | — | — | — | — |
| Forbidden Content | ✅ bloqueio | ✅ bloqueio | — | ✅ bloqueio | — |
| Content Quality Bar | ✅ viabilidade | ✅ self-check | — | ✅ validação | ✅ (futuro) |
| Storytelling Principles | ✅ formato | ✅ narrativa | — | — | — |
| Visual Principles | — | — | ✅ direção | — | — |
| Publishing Principles | — | — | — | ✅ policy | ✅ (futuro) |
| Success Metrics | — | — | — | — | ✅ (futuro) |

---

## 18. Limites de domínio

### 18.1 Fronteiras claras

```mermaid
flowchart LR
    subgraph PERMANENT["Permanente (este RFC)"]
        EI["Editorial Identity"]
    end

    subgraph HUMAN["Humano (RFC futuro)"]
        EIC["Editor-in-Chief"]
    end

    subgraph RUNTIME["Runtime (por execução)"]
        ED["Editorial Director"]
        CP["Content Planner"]
        PKG["Editorial Package"]
    end

    EI -->|"informa"| EIC
    EI -->|"constraints"| ED
    ED --> PKG
    CP --> PKG
    EIC -.->|"aprova"| PKG
```

### 18.2 Regras de fronteira

| Regra | Descrição |
|---|---|
| **EI-1** | Editorial Identity é read-only em runtime |
| **EI-2** | Agentes nunca alteram a identidade durante execução |
| **EI-3** | Decisões por pauta pertencem ao Editorial Director, não à identidade |
| **EI-4** | Editor-in-Chief governa; identidade define o contrato |
| **EI-5** | Visual Principles (aqui) ≠ Visual Identity (RFC-005) |
| **EI-6** | Storytelling Principles ≠ templates de produção |
| **EI-7** | Toda produção referencia a versão ativa da identidade |
| **EI-8** | Princípios de plataforma (E1–E7) prevalecem sobre princípios de tenant |

### 18.3 Anti-patterns

| Anti-pattern | Correto |
|---|---|
| Prompt hardcoded com tom de voz | `writingStyle` da identidade |
| Director ignora `forbiddenContent` | Bloqueio em runtime |
| Quality bar no código do agente | `contentQualityBar` da identidade |
| Template fixo de 5 slides | `storytellingPrinciples` + Channel constraints |
| Métricas = apenas likes | `successMetrics` com learning e authority |
| Identidade sem versão | `editorialIdentityVersion` em cada pacote |

---

## 19. Relação com RFC-005

RFC-005 introduziu Editorial Identity como agregado da Organization. Este RFC **aprofunda** cada seção:

| RFC-005 (introdutório) | RFC-006 (detalhado) |
|---|---|
| `editorialMission` | §4 Mission |
| `editorialPrinciples` | §5 Editorial Principles (com enforcement) |
| `writingStyle` + `technicalDepth` | §6 Audience + §7 Writing Style |
| `editorialObjectives` | §8 Editorial Objectives |
| `allowedContent` / `forbiddenContent` | §9–10 (com categorias e enforcement) |
| — | §11 Content Quality Bar |
| — | §12 Storytelling Principles |
| — | §13 Visual Principles |
| — | §14 Publishing Principles |
| — | §15 Success Metrics |
| — | §16 Versionamento |

RFC-005 permanece válido como mapa da Organization. RFC-006 é a especificação completa da identidade editorial.

---

## 20. Implementação futura

### 20.1 Fases sugeridas

| Fase | Escopo |
|---|---|
| **F1** | Migrar `DomainProfile.voice` + `policies` → Editorial Identity v1.0.0 |
| **F2** | `editorial-identity.load` capability + injeção em agentes existentes |
| **F3** | Versionamento + snapshot em Editorial Package |
| **F4** | Approval Gate com quality bar checklist |
| **F5** | Admin UI para edição e diff de versões |
| **F6** | Editor-in-Chief consome identidade no dashboard |

### 20.2 Capability futura

| Capability | Objetivo |
|---|---|
| `editorial-identity.load` | Carregar versão ativa por organizationId |
| `editorial-identity.validate` | Validar pacote contra quality bar |
| `editorial-identity.diff` | Comparar versões |

### 20.3 Impacto em agentes existentes (Horizonte 1)

| Agente | Mudança |
|---|---|
| `editorial.director.v1` | Injetar `editorialObjectives`, `forbiddenContent`, `audience` |
| `editorial.planner.v1` | Injetar `writingStyle`, `storytellingPrinciples` |
| `art.director.v1` | Injetar `visualPrinciples` (complementar Visual Identity) |

---

## 21. Glossário

| Termo | Definição |
|---|---|
| **Editorial Identity** | Conjunto versionado de regras permanentes de produção editorial |
| **Mission** | Propósito editorial da organization |
| **Editorial Principle** | Regra filosófica inviolável de produção |
| **Content Quality Bar** | Critérios mínimos mensuráveis de qualidade |
| **Storytelling Principle** | Princípio narrativo (não template) |
| **Visual Principle** | Princípio visual editorial (não layout) |
| **Publishing Principle** | Política de quando e como publicar |
| **Success Metric** | Como a organization mede sucesso editorial |
| **Anti-metric** | Métrica explicitamente não priorizada |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-29 | Especificação inicial da Editorial Identity |

---

## Documentos relacionados

- [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md) — Princípios E1–E7
- [RFC-005 — Organization Model](./RFC-005-Organization-Model.md) — Organization e agregados
- [RFC-004 — Data Model](./RFC-004-Data-Model.md) — Editorial Package, Approval
- [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md) — `domain-profile.load`
