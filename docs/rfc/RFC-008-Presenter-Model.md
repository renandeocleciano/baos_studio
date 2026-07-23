# RFC-008 — Presenter Model

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-29 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Product architects, AI architects, creative engineers, backend engineers |
| **Relacionado** | [RFC-005 — Organization Model](./RFC-005-Organization-Model.md), [RFC-007 — Editor-in-Chief](./RFC-007-Editor-in-Chief.md), [RFC-006 — Editorial Identity](./RFC-006-Editorial-Identity.md), [RFC-004 — Data Model](./RFC-004-Data-Model.md) |

---

## Resumo

Este documento modela o **Presenter** — o ativo reutilizável que representa **quem comunica** o conteúdo na plataforma BAOS Studio.

O Presenter **comunica aquilo que já foi decidido**. Ele não pensa, não toma decisões editoriais, não escreve roteiros e não altera fatos.

Uma Organization pode possuir **vários Presenters** — jornalistas, especialistas, narradores ou avatares virtuais — cada um com perfis de comunicação, visual e voz que a Media Generation Engine consome para produzir imagens, áudio e vídeo.

Não descreve implementação (código, schema, banco). Descreve o **modelo conceitual**, responsabilidades, limites de conhecimento, relações e evolução futura.

**Princípio fundamental:**

> O Presenter empresta personalidade à comunicação. A inteligência editorial já aconteceu antes dele entrar no pipeline.

---

## 1. Visão

### 1.1 O que é um Presenter

Um **Presenter** é um **ativo configurável e reutilizável** da organization — a identidade comunicativa que aparece, narra e explica conteúdo aprovado em nome da marca.

| Exemplo futuro | Tipo | Papel comunicativo |
|---|---|---|
| Maya Tavares | Jornalista / host | Apresentadora principal, tom acessível |
| Especialista técnico | Avatar especializado | Explicações de regulamento e engenharia |
| Narrador | Voz off | Storytelling em vídeo longo |
| Avatar virtual | Personagem sintético | Presença visual em carrosséis e Reels |

O Presenter **não é**:

| Não é | Por quê |
|---|---|
| **Um agente** | Não executa LLM nem toma decisões |
| **Um usuário humano** | É configuração de comunicação, não conta IAM |
| **Um canal** | Canais são onde se publica; Presenter é quem comunica |
| **Editor-in-Chief** | EIC decide a história; Presenter comunica o pacote |
| **Content Planner** | Planner escreve roteiro; Presenter interpreta |

### 1.2 Posição no pipeline

```mermaid
flowchart TB
    ORG["Organization"]
    PR["Presenter"]
    PKG["Editorial Package<br/>(aprovado)"]
    MG["Media Generation Engine"]
    OUT["Creative Assets<br/>(imagem, áudio, vídeo)"]

    ORG -->|"possui N"| PR
    PKG -->|"seleciona presenter"| PR
    PKG --> MG
    PR -->|"perfis de comunicação"| MG
    MG --> OUT
```

### 1.3 Hierarquia conceitual

```
Organization
├── Brand
├── Presenters[]              ← este RFC
│   ├── Communication Profile
│   ├── Visual Profile
│   ├── Voice Profile
│   ├── Image Dataset
│   └── Video Dataset
├── Channels[]
└── Editorial Package (runtime)
      └── presenterId (referência)
```

---

## 2. Responsabilidades

### 2.1 O que o Presenter faz

| Responsabilidade | Descrição |
|---|---|
| **Apresentar** | Ser o rosto ou voz que introduz o conteúdo |
| **Narrar** | Interpretar script aprovado com sua voz e ritmo |
| **Explicar** | Comunicar conceitos com seu estilo de explicação |
| **Aparecer em imagens** | Fornecer referência visual para geração com sua identidade |
| **Aparecer em vídeos** | Fornecer dataset para animação, lip sync e gestos |
| **Emprestar personalidade** | Aplicar tom, vocabulário e presença à comunicação |

### 2.2 O que o Presenter nunca faz

| Proibição | Quem faz |
|---|---|
| **Decidir** qual história contar | Editor-in-Chief |
| **Editar** conteúdo ou fatos | Proibido — pacote é imutável |
| **Escrever** roteiros ou copy | Content Planner |
| **Escolher** ângulo editorial | Editor-in-Chief |
| **Definir** formato (NEWS, EXPLAINER) | Editorial Director |
| **Acessar** conhecimento bruto ou staging | Proibido |
| **Alterar** Editorial Package | Proibido |

### 2.3 Diagrama de responsabilidade

```mermaid
flowchart LR
    subgraph PRESENTER_DOES["Presenter"]
        A1["Apresentar"]
        A2["Narrar"]
        A3["Explicar"]
        A4["Aparecer (imagem/vídeo)"]
        A5["Emprestar personalidade"]
    end

    subgraph PRESENTER_NEVER["Nunca"]
        N1["Decidir"]
        N2["Editar"]
        N3["Escrever roteiro"]
        N4["Acessar knowledge"]
    end

    PKG["Editorial Package<br/>(aprovado)"] --> PRESENTER_DOES
    PRESENTER_DOES --> MG["Media Generation"]
```

---

## 3. Presenter — modelo base

### 3.1 Objetivo

Representar a **identidade humana ou virtual** que comunica em nome da organization — metadados estáveis que identificam o apresentador.

### 3.2 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | UUID | Identificador único |
| `organizationId` | UUID | Tenant owner |
| `brandId` | UUID | Marca à qual o presenter pertence |
| `slug` | string | Identificador legível na org (`maya-tavares`, `narrador-tecnico`) |
| `name` | string | Nome público (`Maya Tavares`) |
| `biography` | text | Bio curta — contexto para comunicação, não para decisão |
| `specialties` | string[] | Áreas de expertise comunicativa (`regulamento F1`, `estratégia de corrida`) |
| `languages` | locale[] | Idiomas que o presenter comunica (`pt-BR`, `en-US`) |
| `status` | enum | `active` \| `inactive` \| `draft` |
| `presenterType` | enum | `human-based` \| `virtual` \| `voice-only` |
| `metadata` | object | Extensível |

### 3.3 Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> draft: criação
    draft --> active: perfis completos + datasets mínimos
    active --> inactive: desativado
    inactive --> active: reativação
    inactive --> [*]: remoção
```

| Estado | Pode ser selecionado? | Pode gerar mídia? |
|---|---|---|
| `draft` | Não | Não |
| `active` | Sim | Sim |
| `inactive` | Não | Não |

### 3.4 Cardinalidade

| Relação | Cardinalidade |
|---|---|
| Organization → Presenter | 0..N |
| Brand → Presenter | 1..N |
| Presenter → Channel | N..M (affinity) |
| Editorial Package → Presenter | N..1 (por pacote) |

---

## 4. Communication Profile

### 4.1 Objetivo

Definir **como o Presenter fala e escreve** quando interpreta um Editorial Package — a personalidade linguística aplicada sobre copy já produzido.

> O Communication Profile **adapta** a entrega; não **cria** o conteúdo.

### 4.2 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `toneOfVoice` | text / enum | Tom característico (`acolhedor`, `autoritativo`, `entusiasmado`) |
| `vocabulary` | object | Preferências lexicais |
| `sentenceLength` | enum | `short` \| `medium` \| `long` \| `varied` |
| `speakingStyle` | enum | `conversational` \| `didactic` \| `journalistic` \| `storytelling` |
| `humorLevel` | enum | `none` \| `subtle` \| `moderate` \| `prominent` |
| `technicalDepth` | enum | `accessible` \| `intermediate` \| `expert` |
| `explanationStyle` | enum | `analogy-first` \| `step-by-step` \| `example-driven` \| `socratic` |

### 4.3 Estrutura de `vocabulary`

```yaml
vocabulary:
  preferredTerms:          # termos que o presenter usa
    - "a gente"
    - "olha só"
  avoidedTerms:            # termos que o presenter evita
    - "obviamente"
    - "todo mundo sabe"
  catchphrases:            # expressões características (opcional)
    - "Bora entender isso?"
  formalityMarkers:        # como trata o público
    addressStyle: informal-you  # "você", "vocês"
```

### 4.4 Distinção Communication Profile vs. Editorial Identity

| Conceito | Escopo | Exemplo |
|---|---|---|
| **Editorial Identity** (RFC-006) | Regras permanentes da marca | "Explicar antes de opinar" |
| **Communication Profile** | Personalidade do presenter | "Maya explica com analogias do dia a dia" |

O Content Planner escreve respeitando **Editorial Identity**. A Media Generation Engine adapta a entrega com **Communication Profile** do presenter selecionado — sem alterar fatos ou estrutura narrativa do pacote.

### 4.5 Uso futuro

| Consumidor | Uso |
|---|---|
| **TTS Engine** | Calibrar entonação e ritmo |
| **Video Narration** | Adaptar script para fala natural do presenter |
| **Caption Styling** | Ajustar pontuação e ênfase (não reescrever) |

---

## 5. Visual Profile

### 5.1 Objetivo

Definir **como o Presenter aparece visualmente** — aparência, vestuário, ambientes e linguagem corporal para geração de imagem e vídeo.

> Visual Profile do Presenter **complementa** Visual Identity da marca (RFC-005). A marca define o sistema; o presenter define a presença humana/virtual.

### 5.2 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `visualIdentity` | object | Descritores de aparência geral |
| `wardrobe` | object | Vestuário padrão e variações |
| `hairstyle` | text | Estilo de cabelo |
| `accessories` | string[] | Acessórios característicos |
| `environments` | string[] | Ambientes típicos (estúdio, pista, box) |
| `expressions` | string[] | Expressões faciais características |
| `poses` | string[] | Poses corporais padrão |
| `gestures` | string[] | Gestos típicos |

### 5.3 Estrutura de `visualIdentity`

```yaml
visualIdentity:
  genderPresentation: female
  ageRange: "28-35"
  ethnicity: "latina"
  build: average
  distinguishingFeatures:
    - "cabelo cacheado"
    - "sorriso marcante"
  overallAesthetic: "profissional-acessível, tech-casual"
```

### 5.4 Estrutura de `wardrobe`

```yaml
wardrobe:
  default:
    top: "camiseta Box Aberto preta"
    bottom: "jeans escuro"
    footwear: "tênis"
  variations:
    - id: race-day
      description: "Jaqueta com patches de equipes"
    - id: studio
      description: "Blazer casual sobre camiseta"
  constraints:
    - "sempre com logo Box Aberto visível"
    - "nunca uniforme de equipe específica"
```

### 5.5 Uso futuro

| Consumidor | Uso |
|---|---|
| **Art Director** | Incluir presenter em `slideArtDirections` quando formato exige presença |
| **Image Generator** | Condicionar geração com Visual Profile + Image Dataset |
| **Video Generator** | Compor cena com environment + wardrobe |

### 5.6 Limites

- Visual Profile **não** define layout de carrossel — Visual Identity + Channel
- Visual Profile **não** decide se presenter aparece — Editorial Package + formato
- Visual Profile **não** altera identidade gráfica da marca

---

## 6. Voice Profile

### 6.1 Objetivo

Preparar a estrutura para **síntese de voz** — como o Presenter soa quando narra conteúdo aprovado.

> Estrutura documentada para implementação futura. Não implementar neste RFC.

### 6.2 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `ttsProvider` | string | Provider de TTS (`elevenlabs`, `openai`, `azure`) |
| `voiceId` | string | ID da voz no provider |
| `clonedVoice` | object | Configuração de voz clonada (se aplicável) |
| `speechSpeed` | number | Velocidade (0.5–2.0, default 1.0) |
| `speechStyle` | enum | `calm` \| `energetic` \| `authoritative` \| `warm` |
| `pronunciationRules` | array | Regras de pronúncia customizadas |

### 6.3 Estrutura de `clonedVoice` (futuro)

```yaml
clonedVoice:
  enabled: true
  sourceAudioRef: "storage://presenters/maya/voice-samples/"
  consentDocumentRef: "legal://presenters/maya/voice-consent.pdf"
  modelVersion: "v2"
  qualityTier: production
```

### 6.4 Estrutura de `pronunciationRules`

```yaml
pronunciationRules:
  - term: "DRS"
    pronunciation: "dê-érre-ésse"
  - term: "Hamilton"
    pronunciation: "Rêmilton"    # adaptação pt-BR
  - term: "Box Aberto"
    pronunciation: "Bócs Abérto"
```

### 6.5 Relação com Communication Profile

| Voice Profile | Communication Profile |
|---|---|
| **Como soa** (timbre, velocidade) | **O que diz e como estrutura** (tom, vocabulário) |
| Input para TTS Engine | Input para adaptação de script |

Ambos são necessários para narração autêntica do presenter.

---

## 7. Image Dataset

### 7.1 Objetivo

Modelar o **conjunto de referências visuais** do Presenter — assets que condicionam geração de imagem com consistência de identidade.

### 7.2 Estrutura conceitual

```
ImageDataset
├── organizationId
├── presenterId
├── version
├── assets[]
│   ├── id
│   ├── type
│   ├── storageRef
│   ├── description
│   ├── tags[]
│   └── metadata
└── constraints
    ├── minReferenceImages
    └── allowedFormats
```

### 7.3 Tipos de asset

| Tipo | Descrição | Uso |
|---|---|---|
| `identity` | Imagens de identidade facial | Consistência em geração |
| `expression` | Variações de expressão (séria, sorrindo, surpresa) | Condicionar emoção por slide |
| `profile-shot` | Retratos em diferentes ângulos | Referência para composição |
| `reference` | Imagens de referência geral | Style transfer / IP-Adapter |
| `body-pose` | Poses corporais completas | Composição de cena |
| `environment` | Presenter em ambientes típicos | Contexto visual |
| `outfit-variation` | Variações de vestuário | Match com `wardrobe.variations` |

### 7.4 Exemplo conceitual

```yaml
imageDataset:
  presenterId: "<maya-uuid>"
  version: "1.0.0"
  assets:
    - id: "img-001"
      type: identity
      storageRef: "storage://presenters/maya/identity/front-neutral.jpg"
      description: "Rosto frontal, expressão neutra, iluminação estúdio"
      tags: [front, neutral, studio]

    - id: "img-002"
      type: expression
      storageRef: "storage://presenters/maya/expressions/explaining.jpg"
      description: "Expressão de explicação, mão gesticulando"
      tags: [explaining, gesture]

    - id: "img-003"
      type: outfit-variation
      storageRef: "storage://presenters/maya/wardrobe/race-day.jpg"
      description: "Jaqueta race-day, ambiente pista"
      tags: [race-day, outdoor]
```

### 7.5 Requisitos mínimos para ativação

| Tipo | Mínimo para `status: active` |
|---|---|
| `identity` | 3 imagens (frontal, ¾ esquerdo, ¾ direito) |
| `expression` | 2 variações |
| `profile-shot` | 1 |

---

## 8. Video Dataset

### 8.1 Objetivo

Preparar estrutura para **geração de vídeo** com o Presenter — animações, lip sync, gestos e enquadramento.

> Estrutura documentada para implementação futura. Não implementar neste RFC.

### 8.2 Estrutura conceitual

```
VideoDataset
├── organizationId
├── presenterId
├── version
├── assets[]
│   ├── id
│   ├── type
│   ├── storageRef
│   ├── duration
│   ├── description
│   └── metadata
└── capabilities
    ├── lipSyncSupported
    ├── gestureLibraryAvailable
    └── idleAnimationAvailable
```

### 8.3 Tipos de asset

| Tipo | Descrição | Uso futuro |
|---|---|---|
| `idle-animation` | Loop de espera / respiro | Vídeo entre falas |
| `lip-sync-reference` | Referência para sincronização labial | TTS → vídeo |
| `gesture` | Clips de gestos específicos | Ênfase em conceitos |
| `camera-framing` | Referências de enquadramento | Composição de cena |
| `movement-style` | Clips de estilo de movimento | Caminhada, postura dinâmica |

### 8.4 Exemplo conceitual

```yaml
videoDataset:
  presenterId: "<maya-uuid>"
  version: "0.1.0"
  capabilities:
    lipSyncSupported: false      # Horizonte 3
    gestureLibraryAvailable: true
    idleAnimationAvailable: true
  assets:
    - id: "vid-001"
      type: idle-animation
      storageRef: "storage://presenters/maya/video/idle-studio.mp4"
      duration: 5.0
      description: "Idle em estúdio, respiração natural"

    - id: "vid-002"
      type: gesture
      storageRef: "storage://presenters/maya/video/gesture-explaining.mp4"
      duration: 3.0
      description: "Gesto de explicação com as mãos"
```

---

## 9. Knowledge Limits

### 9.1 Princípio

O Presenter opera em **isolamento de conhecimento** — recebe apenas o que precisa para comunicar, nunca para decidir.

### 9.2 O que o Presenter NUNCA acessa

| Excluído | Motivo |
|---|---|
| **Raw Content** | Camada de ingestão — irrelevante para comunicação |
| **Editorial Knowledge** | Staging do LLM — contém processo, não produto final |
| **Knowledge Graph** | Memória permanente — decisão já tomada |
| **Editorial Decision** | Juízo editorial — já materializado no pacote |
| **Editorial Identity** | Regras permanentes — já aplicadas no pacote |
| **Trend signals** | Intelligence — não é papel do presenter |

### 9.3 O que o Presenter recebe

| Input | Quando | Conteúdo |
|---|---|---|
| **Editorial Package (aprovado)** | Geração de mídia | Script, slides, art directions, CTA, metadata |
| **Communication Profile** | Sempre (próprio) | Tom, vocabulário, estilo |
| **Visual Profile** | Geração visual | Aparência, wardrobe, poses |
| **Voice Profile** | Geração de áudio | TTS config, pronúncia |
| **Image Dataset** | Geração de imagem | Referências visuais |
| **Video Dataset** | Geração de vídeo | Animações, gestos |
| **Channel.formatConstraints** | Adaptação de entrega | Limites de formato (dims, duração) |

### 9.4 Diagrama de isolamento

```mermaid
flowchart TB
    subgraph FORBIDDEN["Presenter NUNCA acessa"]
        RC["Raw Content"]
        EK["Editorial Knowledge"]
        KG["Knowledge Graph"]
        DEC["Editorial Decision"]
        EI["Editorial Identity"]
    end

    subgraph ALLOWED["Presenter recebe"]
        PKG["Editorial Package<br/>(aprovado)"]
        CP["Communication Profile"]
        VP["Visual Profile"]
        VOICE["Voice Profile"]
        IMG["Image Dataset"]
        VID["Video Dataset"]
        CH["Channel Constraints"]
    end

    PR["Presenter"] --> ALLOWED
    FORBIDDEN -.->|"bloqueado"| PR
```

### 9.5 Invariantes

| Invariante | Descrição |
|---|---|
| **P-1** | Presenter só opera sobre Editorial Package com status `approved` |
| **P-2** | Presenter nunca modifica fatos, sources ou script do pacote |
| **P-3** | Presenter pode adaptar **entrega** (entonação, gesto), não **conteúdo** |
| **P-4** | Ausência de presenter não bloqueia pacote — mídia pode ser gerada sem presença humana |
| **P-5** | Troca de presenter não altera Editorial Package — apenas a camada de mídia |

---

## 10. Relações

### 10.1 Diagrama principal

```mermaid
flowchart TB
    ORG["Organization"]
    BR["Brand"]
    PR["Presenter"]
    PKG["Editorial Package<br/>(aprovado)"]
    MG["Media Generation Engine"]
    AD["Art Director"]
    IMG["Image Generator"]
    TTS["TTS Engine"]
    VID["Video Generator"]
    CA["Creative Assets"]

    ORG --> BR
    ORG -->|"0..N"| PR
    BR -->|"features"| PR

    PKG -->|"presenterId"| PR
    PKG --> MG

    PR -->|"Communication Profile"| MG
    PR -->|"Visual Profile"| MG
    PR -->|"Voice Profile"| MG
    PR -->|"Image Dataset"| MG
    PR -->|"Video Dataset"| MG

    AD -->|"art directions"| MG
    MG --> IMG & TTS & VID
    IMG & TTS & VID --> CA
```

### 10.2 Diagrama ER

```mermaid
erDiagram
    ORGANIZATION ||--o{ PRESENTER : has
    BRAND ||--o{ PRESENTER : features
    PRESENTER ||--|| COMMUNICATION_PROFILE : has
    PRESENTER ||--|| VISUAL_PROFILE : has
    PRESENTER ||--o| VOICE_PROFILE : has
    PRESENTER ||--o| IMAGE_DATASET : has
    PRESENTER ||--o| VIDEO_DATASET : has
    PRESENTER }o--o{ CHANNEL : preferred_on
    EDITORIAL_PACKAGE }o--o| PRESENTER : delivered_by
    EDITORIAL_PACKAGE ||--o{ CREATIVE_ASSET : generates
    PRESENTER ||--o{ CREATIVE_ASSET : appears_in
```

### 10.3 Sequência de geração de mídia

```mermaid
sequenceDiagram
    participant WF as Workflow
    participant PKG as Editorial Package
    participant PR as Presenter
    participant MG as Media Generation Engine
    participant AD as Art Director
    participant OUT as Creative Assets

    Note over PKG: status = approved
    WF->>PKG: load(packageId)
    PKG-->>WF: package + presenterId

    WF->>PR: resolve(presenterId)
    PR-->>WF: profiles + datasets

    WF->>AD: direct(package, visualIdentity)
    AD-->>WF: slideArtDirections

    WF->>MG: generate(package, presenter, artDirections)
    Note over MG: Aplica Communication + Visual + Voice Profile
    Note over MG: NÃO acessa knowledge

    MG-->>OUT: images, audio, video
```

---

## 11. Seleção de Presenter

### 11.1 Modos de seleção

| Modo | Quando | Quem decide |
|---|---|---|
| **Manual** | Horizonte 1 | Operador ou workflow config |
| **Channel default** | Por canal | `Channel.preferredPresenterId` |
| **Package explicit** | Por pacote | `EditorialPackage.presenterId` |
| **Automática** | Horizonte 2+ | Presenter Selection Engine |

### 11.2 Seleção automática (futuro)

Preparar arquitetura para **Presenter Selection Engine** — componente que recomenda presenter sem ser o Presenter itself.

```
PresenterSelectionInput
├── editorialPackage
├── channel
├── format
├── availablePresenters[]     # active presenters da org
└── selectionPolicy           # org config

PresenterSelectionOutput
├── recommendedPresenterId
├── rationale
├── alternatives[]
└── confidence
```

Critérios futuros de seleção automática:

| Critério | Peso |
|---|---|
| Match de `specialties` com tema do pacote | alto |
| `languages` compatível com pacote | obrigatório |
| `channelAffinities` | médio |
| `communicationProfile.technicalDepth` vs. pacote | médio |
| Disponibilidade de datasets (image/video) | obrigatório |
| Performance histórica por presenter | baixo (H3) |

### 11.3 Diagrama de evolução

```mermaid
flowchart LR
    subgraph H1["Horizonte 1"]
        M1["Seleção manual<br/>ou channel default"]
    end

    subgraph H2["Horizonte 2"]
        M2["Presenter Selection Engine<br/>(recomendação)"]
    end

    subgraph H3["Horizonte 3"]
        M3["Seleção automática<br/>+ performance feedback"]
    end

    H1 --> H2 --> H3
```

---

## 12. Distinções arquiteturais

### 12.1 Presenter vs. Persona (RFC-001)

| Conceito | RFC-001 Persona | RFC-008 Presenter |
|---|---|---|
| **Foco** | Voz por canal | Identidade comunicativa reutilizável |
| **Granularidade** | 1 persona ≈ 1 canal | 1 presenter → N canais |
| **Datasets** | Não modelado | Image + Video datasets |
| **Mídia** | Não modelado | Input para Media Generation |
| **Evolução** | Absorvida pelo Presenter | Substitui Persona |

### 12.2 Presenter vs. Editor-in-Chief (RFC-007)

| | Editor-in-Chief | Presenter |
|---|---|---|
| **Pergunta** | "Qual história contar?" | "Como comunicar este pacote?" |
| **Input** | Editorial Knowledge | Editorial Package aprovado |
| **Output** | Editorial Decision | Creative Assets (via MG Engine) |
| **Tipo** | Componente de inteligência | Ativo de configuração |
| **Pensa?** | Sim | Não |

### 12.3 Presenter vs. Content Planner

| | Content Planner | Presenter |
|---|---|---|
| **Escreve roteiro?** | Sim | Não |
| **Cria slides?** | Sim | Não |
| **Interpreta conteúdo?** | Não | Sim |
| **Gera mídia?** | Não | Sim (via engine) |

### 12.4 Presenter vs. Art Director

| | Art Director | Presenter |
|---|---|---|
| **Define direção visual** | Sim (por slide) | Não |
| **Fornece referência visual** | Não | Sim (Image Dataset) |
| **Aparece no conteúdo** | Não | Sim (quando selecionado) |
| **Consome pacote** | Sim | Sim |

Art Director e Presenter **colaboram** na Media Generation: Art Director define o que mostrar; Presenter define quem mostra (quando aplicável).

---

## 13. Limites de domínio

### 13.1 Fronteiras

| Fronteira | Lado Presenter | Outro lado |
|---|---|---|
| **Decisão editorial** | Não participa | Editor-in-Chief |
| **Roteiro** | Não escreve | Content Planner |
| **Direção visual** | Fornece perfil | Art Director decide |
| **Conhecimento** | Isolado | Knowledge Plane |
| **Identidade de marca** | Complementa | Visual Identity (RFC-005) |
| **Publicação** | Não publica | Distribution |

### 13.2 Regras invariantes

| Regra | Descrição |
|---|---|
| **PR-1** | Presenter é ativo de configuração, não agente |
| **PR-2** | Presenter só recebe Editorial Package aprovado |
| **PR-3** | Presenter nunca acessa Raw Content ou Editorial Knowledge |
| **PR-4** | Presenter nunca altera fatos ou copy do pacote |
| **PR-5** | Presenter pode adaptar entrega, não conteúdo |
| **PR-6** | Organization pode ter zero presenters (mídia sem presença humana) |
| **PR-7** | Presenter pertence a uma Brand |
| **PR-8** | Datasets são versionados independentemente do presenter |

### 13.3 Anti-patterns

| Anti-pattern | Correto |
|---|---|
| Presenter com acesso ao Knowledge Graph | Apenas Editorial Package |
| Presenter que reescreve script | Communication Profile adapta entrega |
| Um presenter por canal (Persona model) | N presenters × M channels |
| Prompt "você é Maya" no agente | `presenter.resolve(id)` → profiles |
| Gerar mídia antes de aprovação | Package `status: approved` |
| Presenter decide qual história | Editor-in-Chief |

---

## 14. Implementação futura

### 14.1 Fases sugeridas

| Fase | Escopo |
|---|---|
| **F1** | Modelo base + Communication Profile + Visual Profile |
| **F2** | `presenter.resolve` capability + integração Art Director |
| **F3** | Image Dataset + Image Generator com referência |
| **F4** | Voice Profile + TTS Engine |
| **F5** | Video Dataset + Video Generator |
| **F6** | Presenter Selection Engine (automático) |
| **F7** | Performance tracking por presenter |

### 14.2 Capabilities futuras

| Capability | Objetivo |
|---|---|
| `presenter.resolve` | Carregar presenter + profiles por id/slug |
| `presenter.list` | Listar presenters ativos da org |
| `presenter.select` | Recomendar presenter para pacote (H2) |
| `presenter.validate-dataset` | Verificar datasets mínimos para ativação |

### 14.3 Consumidores

| Componente | O que consome do Presenter |
|---|---|
| **Art Director** | Visual Profile (quando slide inclui presenter) |
| **Image Generator** | Image Dataset + Visual Profile |
| **TTS Engine** | Voice Profile + Communication Profile |
| **Video Generator** | Video Dataset + Visual Profile + Voice Profile |
| **Media Generation Engine** | Todos os profiles + datasets |

### 14.4 Storage

| Asset | Localização conceitual |
|---|---|
| Image Dataset | `storage://{org}/presenters/{slug}/images/` |
| Video Dataset | `storage://{org}/presenters/{slug}/video/` |
| Voice samples | `storage://{org}/presenters/{slug}/voice/` |

Alinhado com `BAOS_STORAGE_ROOT` existente na plataforma.

---

## 15. Glossário

| Termo | Definição |
|---|---|
| **Presenter** | Ativo reutilizável que comunica conteúdo aprovado |
| **Communication Profile** | Personalidade linguística do presenter |
| **Visual Profile** | Aparência e presença visual do presenter |
| **Voice Profile** | Configuração de síntese de voz |
| **Image Dataset** | Referências visuais para geração de imagem |
| **Video Dataset** | Clips e animações para geração de vídeo |
| **Media Generation Engine** | Orquestrador de imagem, áudio e vídeo |
| **Presenter Selection Engine** | Recomendador de presenter (futuro) |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-29 | Modelo inicial do Presenter |

---

## Documentos relacionados

- [RFC-005 — Organization Model](./RFC-005-Organization-Model.md) — Organization, Brand, Channel
- [RFC-007 — Editor-in-Chief](./RFC-007-Editor-in-Chief.md) — Decisão editorial (upstream)
- [RFC-006 — Editorial Identity](./RFC-006-Editorial-Identity.md) — Regras permanentes (upstream)
- [RFC-004 — Data Model](./RFC-004-Data-Model.md) — Editorial Package, Creative Assets
- [RFC-002 — Capability Catalog](./RFC-002-Capability-Catalog.md) — `persona.resolve` → `presenter.resolve`
