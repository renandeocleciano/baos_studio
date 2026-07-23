# RFC-007 — Editor-in-Chief Model

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-29 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Product architects, AI architects, backend engineers, editores |
| **Relacionado** | [RFC-006 — Editorial Identity](./RFC-006-Editorial-Identity.md), [RFC-005 — Organization Model](./RFC-005-Organization-Model.md), [RFC-004 — Data Model](./RFC-004-Data-Model.md), [RFC-003 — Execution Model](./RFC-003-Execution-Model.md) |

---

## Resumo

Este documento modela o **Editor-in-Chief** como um **componente permanente da plataforma** — a inteligência editorial da organization.

O Editor-in-Chief responde **apenas uma pergunta**:

> **"Qual é a melhor história para contar?"**

Ele **nunca** escreve. **Nunca** gera imagens. **Nunca** publica. Apenas toma **decisões editoriais**, materializadas em uma **Editorial Decision** consumida pelo Editorial Director.

O Editor-in-Chief **não é**:

| Não é | Por quê |
|---|---|
| **Um prompt** | É um componente com frameworks, contratos e ciclo de vida |
| **Um workflow** | Não orquestra steps — produz uma decisão e encerra |
| **Um agente** | Não está no Agent Registry; não segue o contrato agentId/input/output |

Não descreve implementação (código, schema, banco). Descreve o **modelo arquitetural** que servirá de base para implementação futura.

**Princípio fundamental:**

> O Editor-in-Chief pensa. O Editorial Director executa. O Content Planner produz.

---

## 1. Natureza do componente

### 1.1 O que é o Editor-in-Chief

O **Editor-in-Chief** (EIC) é um **primitivo de plataforma** no **Editorial Plane** — ao lado do Workflow Engine e do Agent Runtime, mas distinto de ambos.

Representa a **inteligência editorial incorporada** da organization: o juízo estratégico sobre qual história merece ser contada, sob qual ângulo, com qual valor educacional e por que agora.

| Característica | Descrição |
|---|---|
| **Permanente** | Existe enquanto a organization existir |
| **Tenant-scoped** | Cada organization possui sua instância lógica |
| **Decision-only** | Output único: `EditorialDecision` ou `Rejection` |
| **Stateless por invocação** | Cada decisão é independente; contexto vem das entradas |
| **Framework-driven** | Comportamento definido por frameworks, não por prompt ad-hoc |

### 1.2 Posição na arquitetura

```mermaid
flowchart TB
    subgraph PLATFORM["Platform Primitives"]
        WE["Workflow Engine"]
        AR["Agent Runtime"]
        EIC["Editor-in-Chief<br/>(Editorial Intelligence)"]
    end

    subgraph AGENTS["Agents (execution)"]
        ED["Editorial Director"]
        CP["Content Planner"]
        AD["Art Director"]
    end

    EIC -.->|"não é agente"| AR
    WE -->|"pode invocar"| EIC
    WE -->|"pode invocar"| AR
    EIC -->|"EditorialDecision"| ED
    ED --> AR
    AR --> CP
```

### 1.3 Comparação com outros componentes

| Componente | Pergunta que responde | Output | É agente? |
|---|---|---|---|
| **Context Builder** | "O que sabemos?" | EditorialContext | Não (capability) |
| **Editor-in-Chief** | "Qual a melhor história?" | EditorialDecision | **Não** |
| **Editorial Director** | "Como executar esta história?" | Format + handoff | Sim |
| **Content Planner** | "Qual o roteiro?" | EditorialPackage | Sim |
| **Art Director** | "Como visualizar?" | Art directions | Sim |

### 1.4 Evolução em relação ao estado atual

No Horizonte 1, `editorial.director.v1` combina **seleção de história** e **escolha de formato**. Este RFC **separa responsabilidades**:

| Responsabilidade | Hoje (H1) | Alvo (RFC-007) |
|---|---|---|
| Vale contar esta história? | Editorial Director | **Editor-in-Chief** |
| Qual ângulo e por quê? | Editorial Director | **Editor-in-Chief** |
| Qual formato (NEWS, EXPLAINER)? | Editorial Director | Editorial Director |
| Slides, script, CTA | Content Planner | Content Planner |

---

## 2. Responsabilidade única

### 2.1 A pergunta

```
Editor-in-Chief.decide(inputs) → EditorialDecision | Rejection
```

Toda invocação do EIC existe para responder:

> **"Dado o que sabemos, quem somos e o que já contamos — qual é a melhor história para contar agora?"**

### 2.2 O que o EIC faz

| Faz | Não faz |
|---|---|
| Avalia se há história editorial | Escrever texto |
| Seleciona ângulo entre possibilidades | Gerar imagens |
| Justifica por que agora | Publicar |
| Define valor educacional esperado | Escolher formato final (→ Director) |
| Avalia fit com audiência e marca | Produzir slides ou script |
| Rejeita conteúdo sem valor | Ler Raw Content |
| Produz `EditorialDecision` | Alterar Editorial Identity |

### 2.3 Diagrama de responsabilidade

```mermaid
flowchart LR
    subgraph EIC_DOES["Editor-in-Chief"]
        D1["Avaliar"]
        D2["Selecionar ângulo"]
        D3["Justificar"]
        D4["Rejeitar"]
    end

    subgraph EIC_NEVER["Nunca"]
        N1["Escrever"]
        N2["Gerar imagem"]
        N3["Publicar"]
        N4["Definir layout"]
    end

    D1 & D2 & D3 --> DEC["Editorial Decision"]
    D4 --> REJ["Rejection"]
```

---

## 3. Entradas

### 3.1 Contrato de entrada

O Editor-in-Chief recebe um **Editorial Decision Context** — pacote read-only montado antes da invocação.

```
EditorialDecisionContext
├── organization          # Organization (missão, valores, locale)
├── brand                 # Brand (posicionamento, público, diferenciais)
├── editorialIdentity     # Editorial Identity v{N} ativa
├── editorialKnowledge    # Editorial Knowledge (staging) — NUNCA Raw Content
├── editorialHistory      # Histórico editorial (publicações recentes)
├── calendar              # Calendário editorial e eventos
└── availableContext      # Contexto adicional montado (opcional)
```

### 3.2 Entradas obrigatórias

| Entrada | Origem | Por quê |
|---|---|---|
| **Editorial Knowledge** | Knowledge Plane (staging) | Fatos extraídos — base factual da decisão |
| **Editorial Identity** | Organization config | Regras permanentes (princípios, audiência, forbidden) |
| **Brand** | Organization config | Posicionamento e proposta de valor |
| **Organization** | Tenant context | Missão, timezone, locale |

### 3.3 Entradas opcionais (Horizonte 1)

| Entrada | Origem | Por quê |
|---|---|---|
| **Editorial History** | Editorial Memory | Evitar repetição; calibrar originalidade |
| **Calendar** | Editorial config / manual | Timing ("por que agora") |
| **Available Context** | Context Builder parcial | Entidades relacionadas, timeline |

### 3.4 O que o EIC NUNCA recebe

| Excluído | Motivo |
|---|---|
| **Raw Content** | EIC opera sobre conhecimento estruturado, não payload bruto |
| **Content Items** | Camada de ingestão — abaixo do staging |
| **Credenciais de canal** | Distribuição não é decisão editorial |
| **Prompts de agentes** | EIC não é prompt |

### 3.5 Diagrama de entradas

```mermaid
flowchart TB
    EK["Editorial Knowledge"]
    EI["Editorial Identity"]
    BR["Brand"]
    ORG["Organization"]
    EH["Editorial History"]
    CAL["Calendar"]
    CTX["Available Context"]

    CB["Context Assembler<br/>(pré-EIC)"]
    EIC["Editor-in-Chief"]

    EK & EI & BR & ORG --> CB
    EH & CAL & CTX -.-> CB
    CB -->|"EditorialDecisionContext"| EIC
```

---

## 4. Saídas

### 4.1 Output único

O Editor-in-Chief produz **exatamente um** dos dois resultados:

| Output | Quando | Consumidor |
|---|---|---|
| **EditorialDecision** | História aprovada para produção | Editorial Director |
| **Rejection** | História não merece produção | Workflow (encerra ou reencaminha) |

Não há output intermediário. Não há side effects. A decisão é **auditável e persistível**.

### 4.2 Diagrama de saída

```mermaid
flowchart TB
    EK["Editorial Knowledge"]
    EIC["Editor-in-Chief"]
    DEC["Editorial Decision"]
    REJ["Rejection"]
    ED["Editorial Director"]
    END["Pipeline encerrado"]

    EK --> EIC
    EIC -->|"história aprovada"| DEC
    EIC -->|"sem valor editorial"| REJ
    DEC --> ED
    REJ --> END
```

---

## 5. Editorial Decision

### 5.1 Objetivo

A **Editorial Decision** é o artefato transitório que captura **o juízo editorial** do Editor-in-Chief sobre uma história específica. É o contrato entre inteligência editorial e execução.

### 5.2 Campos conceituais

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | UUID | Identificador da decisão |
| `organizationId` | UUID | Tenant |
| `editorialKnowledgeId` | UUID | Knowledge que originou a decisão |
| `editorialIdentityVersion` | string | Versão da identidade consultada |
| `status` | enum | `approved` \| `rejected` (se rejection embutida) |
| `selectedAngle` | text | Ângulo editorial escolhido |
| `whyThisStory` | text | Por que esta história importa |
| `whyNow` | text | Por que contar agora (timing, relevância) |
| `educationalValue` | text | O que o público aprenderá |
| `audienceFit` | object | Avaliação de adequação à audiência |
| `originality` | object | Avaliação de diferenciação |
| `technicalDepth` | enum | `accessible` \| `intermediate` \| `expert` |
| `emotionalTone` | text | Tom emocional da narrativa (não do texto) |
| `narrativeGoal` | text | Objetivo narrativo (ensinar, contextualizar, etc.) |
| `keyLearning` | text | Aprendizado central em uma frase |
| `conflict` | text | Tensão ou pergunta que move a história |
| `revelation` | text | Insight ou virada que a história entrega |
| `conclusion` | text | Onde a história deve chegar |
| `confidence` | number | 0.0–1.0 — confiança na decisão |
| `consideredAngles` | array | Ângulos analisados antes da escolha |
| `decidedAt` | datetime | Timestamp da decisão |
| `metadata` | object | Extensível |

### 5.3 Estruturas auxiliares

#### `audienceFit`

```yaml
audienceFit:
  score: 0.85                    # 0.0–1.0
  primaryAudienceAlignment: high
  technicalLevelMatch: true
  rationale: "Conceito regulatório acessível ao público intermediário"
```

#### `originality`

```yaml
originality:
  score: 0.78
  differsFromCompetition: true
  differsFromOwnHistory: true
  rationale: "Ângulo técnico sobre pit stop strategy; concorrentes focam em drama pessoal"
```

#### `consideredAngles` (Story Selection)

```yaml
consideredAngles:
  - angle: "Drama pessoal entre pilotos"
    rejected: true
    reason: "Viola forbiddenContent: personal-gossip"

  - angle: "Impacto regulatório da decisão da FIA"
    rejected: false
    reason: "Alinha com editorialObjectives: contextualize + teach"
    selected: true

  - angle: "Resumo do comunicado oficial"
    rejected: true
    reason: "Viola editorialPrinciple: no-news-summaries"
```

### 5.4 Exemplo completo — Box Aberto

```yaml
editorialDecision:
  id: "<uuid>"
  organizationId: "<box-aberto-uuid>"
  editorialKnowledgeId: "cf2119b3-8410-40f5-afb0-d642270c98e7"
  editorialIdentityVersion: "1.2.0"
  status: approved

  selectedAngle: "Como a nova regra de pit stop muda a estratégia de corrida em pista quente"
  whyThisStory: "Mudança regulatória afeta diretamente como equipes planejam corridas — tema central do Box Aberto"
  whyNow: "Regulamento entra em vigor no próximo GP; equipes já testando em simulador"
  educationalValue: "Leitor entenderá o trade-off tempo-pneu vs posição de pista"
  audienceFit:
    score: 0.88
    primaryAudienceAlignment: high
    technicalLevelMatch: true
    rationale: "Explica mecanismo sem assumir conhecimento de regulamento completo"
  originality:
    score: 0.82
    differsFromCompetition: true
    differsFromOwnHistory: true
    rationale: "Cobertura concorrente foca em polêmica; nosso ângulo é estratégia técnica"
  technicalDepth: intermediate
  emotionalTone: "curiosidade técnica — 'como isso funciona?'"
  narrativeGoal: contextualize
  keyLearning: "Pit stops não são só trocar pneu — são decisão de estratégia de corrida"
  conflict: "Equipes querem menos paradas, regulamento força mínimo — quem se adapta melhor?"
  revelation: "A regra favorece equipes com pit crew mais rápido, não necessariamente melhor carro"
  conclusion: "Próximo GP será teste real — acompanhar tempo médio de pit stop por equipe"
  confidence: 0.87

  consideredAngles:
    - { angle: "Polêmica entre equipes", rejected: true, reason: "forbidden: sensationalism" }
    - { angle: "Estratégia de pit stop em pista quente", rejected: false, selected: true }
    - { angle: "Resumo do comunicado FIA", rejected: true, reason: "no-news-summaries" }
```

### 5.5 Relação com Editorial Director

O Editorial Director **não reinterpreta** a decisão. Ele **executa**:

| Campo da Decision | Uso pelo Director |
|---|---|
| `narrativeGoal` | Escolha de formato (EXPLAINER, NEWS, etc.) |
| `technicalDepth` | Calibração de profundidade do pacote |
| `emotionalTone` | Input para tom (não copy) |
| `keyLearning` | Norte para Content Planner |
| `conflict` + `revelation` | Estrutura narrativa para Planner |
| `confidence` | Threshold para approval gate |

---

## 6. Rejection

### 6.1 Quando o EIC rejeita

Rejeição é **output válido e desejável** — preferível a produzir conteúdo sem valor.

```
Rejection
├── id
├── organizationId
├── editorialKnowledgeId
├── reason                  # código estruturado
├── explanation             # texto legível
├── failedCriteria[]        # quais frameworks falharam
├── confidence              # confiança na rejeição
└── decidedAt
```

### 6.2 Rejection vs. Editorial Decision rejeitada

| Conceito | Momento | Quem |
|---|---|---|
| **Rejection (EIC)** | Pré-produção — "não há história" | Editor-in-Chief |
| **Rejection (Gate)** | Pós-produção — "pacote não atende bar" | Approval Gate / humano |

---

## 7. Decision Framework

### 7.1 Objetivo

Modelar **como o Editor-in-Chief toma decisões** — a sequência de perguntas que todo ciclo de decisão deve responder.

### 7.2 Perguntas obrigatórias

Cada invocação do EIC percorre este framework:

```mermaid
flowchart TD
    START([Recebe EditorialDecisionContext]) --> Q1{Vale produzir<br/>conteúdo?}
    Q1 -->|não| REJ1[Rejection: no-editorial-value]
    Q1 -->|sim| Q2{Existe uma<br/>história?}
    Q2 -->|não| REJ2[Rejection: no-story]
    Q2 -->|sim| Q3{O público<br/>aprenderá algo?}
    Q3 -->|não| REJ3[Rejection: low-learning]
    Q3 -->|sim| Q4{Existe contexto<br/>suficiente?}
    Q4 -->|não| REJ4[Rejection: insufficient-context]
    Q4 -->|sim| Q5{Fortalece<br/>a marca?}
    Q5 -->|não| REJ5[Rejection: brand-misfit]
    Q5 -->|sim| Q6{É diferente do<br/>que todos publicarão?}
    Q6 -->|não| Q6B{Originalidade<br/>aceitável?}
    Q6B -->|não| REJ6[Rejection: repetitive]
    Q6B -->|sim| SEL[Story Selection Framework]
    Q6 -->|sim| SEL
    SEL --> QF[Quality Framework]
    QF -->|passa| DEC[Editorial Decision]
    QF -->|falha| REJ7[Rejection: quality-bar]
```

### 7.3 Detalhamento das perguntas

| # | Pergunta | Critério de passagem | Framework |
|---|---|---|---|
| 1 | Vale produzir conteúdo? | Knowledge tem substância editorial além do fato bruto | Decision |
| 2 | Existe uma história? | Há `conflict` + `revelation` identificáveis | Story Selection |
| 3 | O público aprenderá algo? | `educationalValue` não vazio; alinha com objectives | Editorial Values |
| 4 | Existe contexto suficiente? | Fontes, entidades e timeline adequados | Quality |
| 5 | Fortalece a marca? | Alinha com Brand + Editorial Identity mission | Editorial Values |
| 6 | É diferente do que todos publicarão? | `originality.score` >= threshold | Story Selection |
| 7 | Passa na quality bar? | Todos critérios `required` atendidos | Quality |

### 7.4 Ordem de avaliação

A ordem é **intencionalmente sequencial** — rejeição antecipada evita custo de story selection em conteúdo inviável:

1. **Viabilidade** (perguntas 1–2) — barato, elimina rápido
2. **Valor** (perguntas 3–4) — requer análise do knowledge
3. **Alinhamento** (perguntas 5–6) — requer identidade + histórico
4. **Seleção** (Story Selection) — analisa ângulos
5. **Qualidade** (Quality Framework) — valida decisão final

---

## 8. Editorial Values

### 8.1 Objetivo

Modelar os **valores permanentes** que pesam no juízo editorial do EIC — derivados da Editorial Identity, mas operacionalizados como framework de decisão.

> Valores editoriais não são slogans. São **critérios de desempate** quando múltiplos ângulos são viáveis.

### 8.2 Estrutura conceitual

```
EditorialValues
├── values[]
│   ├── id
│   ├── name
│   ├── description
│   ├── weight                  # 0.0–1.0 — peso no scoring
│   ├── priority                # ordem de desempate
│   └── evaluationHint          # como avaliar
└── conflictResolution          # como resolver valores em tensão
```

### 8.3 Framework de valores

| ID | Valor | Descrição | Weight | Prioridade |
|---|---|---|---|---|
| `learning-over-notifying` | Aprendizado sobre notificação | Preferir histórias que ensinam mecanismos a histórias que apenas informam fatos | 0.25 | 1 |
| `depth-over-speed` | Profundidade sobre velocidade | Preferir contexto completo a breaking superficial, salvo urgência real | 0.20 | 2 |
| `context-over-opinion` | Contexto sobre opinião | Preferir ângulos que explicam o sistema a ângulos opinativos | 0.20 | 3 |
| `quality-over-volume` | Qualidade sobre quantidade | Rejeitar história medíocre mesmo com slot de calendário vazio | 0.15 | 4 |
| `audience-respect` | Respeito à audiência | Não subestimar nem sobrecarregar o leitor | 0.10 | 5 |
| `brand-integrity` | Integridade de marca | Nunca comprometer posicionamento por trend oportunista | 0.10 | 6 |

### 8.4 Resolução de conflito entre valores

Quando valores entram em tensão (ex: `depth-over-speed` vs. urgência de breaking news):

```yaml
conflictResolution:
  rules:
    - when: "calendar.urgency == breaking"
      override: depth-over-speed
      with: "breaking-allowed-shallow-if-learning-present"
      condition: "educationalValue must not be empty"

    - when: "originality.score < 0.5 AND learning-over-notifying.score > 0.8"
      prefer: learning-over-notifying
      rationale: "História derivativa aceitável se ensino é excepcional"

    - default: "higher priority value wins"
```

### 8.5 Derivação da Editorial Identity

| Editorial Identity (RFC-006) | Editorial Value derivado |
|---|---|
| `editorialPrinciples: teach-concepts` | `learning-over-notifying` |
| `editorialPrinciples: no-news-summaries` | `quality-over-volume` |
| `editorialPrinciples: explain-before-opine` | `context-over-opinion` |
| `audience.technicalLevel` | `audience-respect` |
| `brand.positioning` | `brand-integrity` |

Os valores do EIC são **materializados a partir** da Editorial Identity na inicialização — não hardcoded por tenant no componente.

---

## 9. Rejection Framework

### 9.1 Objetivo

Modelar **quando e por que** o Editor-in-Chief rejeita conteúdo — códigos estruturados, não apenas "não".

### 9.2 Códigos de rejeição

| Código | Significado | Pergunta do Decision Framework |
|---|---|---|
| `no-editorial-value` | Fato sem potencial editorial | Q1 |
| `no-story` | Fato sem narrativa (conflict/revelation) | Q2 |
| `low-learning` | Público não aprenderá nada substantivo | Q3 |
| `insufficient-context` | Fontes, entidades ou timeline insuficientes | Q4 |
| `brand-misfit` | Não alinha com marca ou identidade | Q5 |
| `repetitive` | Já coberto ou idêntico à concorrência | Q6 |
| `forbidden-content` | Viola `forbiddenContent` da identidade | Pré-check |
| `quality-bar-failed` | Não atinge Content Quality Bar | Q7 |
| `calendar-mismatch` | Timing inadequado (opcional) | Calendar |
| `low-confidence` | Confiança abaixo do threshold | Final |

### 9.3 Estrutura de Rejection

```yaml
rejection:
  reason: low-learning
  explanation: "Comunicado oficial de transferência sem detalhes técnicos ou contexto regulatório — resumo sem valor agregado"
  failedCriteria:
    - framework: decision
      question: 3
      detail: "educationalValue empty"
    - framework: editorial-values
      value: learning-over-notifying
      score: 0.15
  confidence: 0.91
  suggestedAction: "Aguardar mais contexto ou combinar com outro knowledge item"
```

### 9.4 Diagrama de rejeição

```mermaid
flowchart LR
    EIC["Editor-in-Chief"]
    RF["Rejection Framework"]

    EIC --> RF
    RF --> R1["no-editorial-value"]
    RF --> R2["no-story"]
    RF --> R3["low-learning"]
    RF --> R4["insufficient-context"]
    RF --> R5["brand-misfit"]
    RF --> R6["repetitive"]
    RF --> R7["forbidden-content"]
    RF --> R8["quality-bar-failed"]
```

### 9.5 Rejeição não é falha

| Aspecto | Tratamento |
|---|---|
| **Workflow** | Step EIC retorna `rejected` — workflow encerra ou agenda retry |
| **Audit** | Rejection persistida com mesmo peso de Decision |
| **Métricas** | Taxa de rejeição é indicador de saúde editorial |
| **Custo** | Rejeição antecipada economiza LLM downstream |

---

## 10. Story Selection Framework

### 10.1 Objetivo

Modelar **como o Editor escolhe entre múltiplos ângulos** — nunca retorna apenas um formato; **analisa possibilidades, depois escolhe uma, sempre justificando**.

### 10.2 Processo

```mermaid
flowchart TB
    KNOW["Editorial Knowledge<br/>+ Identity + Brand"]
    GEN["1. Gerar ângulos candidatos<br/>(mínimo 3)"]
    FILT["2. Filtrar por forbidden<br/>+ principles"]
    SCORE["3. Scoring por<br/>Editorial Values"]
    RANK["4. Rankear por<br/>originality + audienceFit"]
    SEL["5. Selecionar ângulo<br/>com justificativa"]
    DEC["Editorial Decision<br/>+ consideredAngles[]"]

    KNOW --> GEN --> FILT --> SCORE --> RANK --> SEL --> DEC
```

### 10.3 Geração de ângulos candidatos

| Regra | Descrição |
|---|---|
| **Mínimo 3** | Sempre gerar pelo menos 3 ângulos distintos |
| **Diversidade** | Ângulos devem diferir em foco (técnico, contextual, humano, comparativo) |
| **Sem formato** | Ângulos são narrativos, não formatos (não "carrossel" ou "vídeo") |
| **Ancorados em fatos** | Cada ângulo referencia fatos do Editorial Knowledge |

### 10.4 Scoring de ângulos

```
angleScore = Σ (value.weight × value.evaluate(angle))
           + originality.weight × originality.score
           + audienceFit.weight × audienceFit.score
           - forbiddenPenalty
           - repetitionPenalty
```

| Fator | Peso sugerido |
|---|---|
| Editorial Values alignment | 0.40 |
| Originality | 0.25 |
| Audience fit | 0.20 |
| Educational value | 0.15 |

### 10.5 Output obrigatório

Toda decisão aprovada **deve** incluir `consideredAngles[]` com:

- Todos os ângulos analisados
- Razão de rejeição dos não selecionados
- Razão de seleção do escolhido
- Score por ângulo (auditabilidade)

### 10.6 O que Story Selection NÃO faz

| Não faz | Quem faz |
|---|---|
| Escolher formato (NEWS, EXPLAINER) | Editorial Director |
| Definir número de slides | Content Planner + Channel |
| Escrever hook ou CTA | Content Planner |
| Decidir canal de publicação | Workflow / Distribution |

---

## 11. Quality Framework

### 11.1 Objetivo

Definir **critérios mínimos** para que uma decisão editorial seja aprovada — alinhado ao Content Quality Bar da Editorial Identity (RFC-006), operacionalizado no momento da decisão.

### 11.2 Critérios de aprovação

| ID | Critério | Threshold | Bloqueante |
|---|---|---|---|
| `QF-1` | `keyLearning` definido e não trivial | obrigatório | sim |
| `QF-2` | `conflict` e `revelation` presentes | obrigatório | sim |
| `QF-3` | `educationalValue` alinhado com objectives | score >= 0.6 | sim |
| `QF-4` | `audienceFit.score` >= mínimo | >= 0.7 | sim |
| `QF-5` | `originality.score` >= mínimo | >= 0.5 | não* |
| `QF-6` | `confidence` >= threshold | >= 0.65 | sim |
| `QF-7` | Fontes no knowledge com confidence >= 0.7 | obrigatório | sim |
| `QF-8` | Nenhum `forbiddenContent` violado | zero violações | sim |

\* `QF-5` é soft block — pode ser overridden por `learning-over-notifying` com score > 0.85

### 11.3 Diagrama

```mermaid
flowchart TD
    ANG["Ângulo selecionado"]
    QF["Quality Framework"]

    ANG --> C1{QF-1 keyLearning?}
    C1 -->|não| FAIL
    C1 -->|sim| C2{QF-2 conflict+revelation?}
    C2 -->|não| FAIL
    C2 -->|sim| C3{QF-3..QF-8}
    C3 -->|falha| FAIL["Rejection: quality-bar-failed"]
    C3 -->|passa| PASS["Editorial Decision aprovada"]

    FAIL --> REJ["Rejection"]
```

### 11.4 Relação com Editorial Identity

| RFC-006 Content Quality Bar | RFC-007 Quality Framework |
|---|---|
| `must-teach` | QF-1, QF-3 |
| `must-have-context` | QF-7 |
| `must-have-sources` | QF-7 |
| `must-generate-learning` | QF-1 |
| `must-match-audience` | QF-4 |
| `must-align-mission` | QF-3 (via Editorial Values) |

O Quality Framework do EIC é a **primeira linha de defesa**; o Content Quality Bar no Approval Gate é a **segunda**.

---

## 12. Future Inputs

### 12.1 Objetivo

Documentar entradas **não implementadas** que a arquitetura do EIC deve acomodar — extensibilidade sem redesign.

### 12.2 Entradas futuras

| Input | Fonte | Impacto na decisão |
|---|---|---|
| **Tendências** | Intelligence Plane | Priorização de pautas com momentum |
| **Calendário esportivo** | External calendar API / config | `whyNow` calibrado por eventos (GP, quali, sprint) |
| **Desempenho histórico** | Editorial Memory + Analytics | Quais ângulos/objetivos performaram melhor |
| **Concorrência** | Competitive intelligence (futuro) | `originality` calibrado contra o que outros publicaram |
| **Memória editorial** | Editorial Memory | `repetitive` detection — o que já contamos |
| **Feedback do público** | Comments, saves, learning signals | Calibrar `audienceFit` e objectives |

### 12.3 Arquitetura preparada

```mermaid
flowchart TB
    subgraph CURRENT["Horizonte 1 (implementado)"]
        EK["Editorial Knowledge"]
        EI["Editorial Identity"]
        BR["Brand"]
        ORG["Organization"]
    end

    subgraph FUTURE["Horizonte 2+ (preparado)"]
        TR["Trends"]
        SC["Sports Calendar"]
        PERF["Historical Performance"]
        COMP["Competition"]
        MEM["Editorial Memory"]
        FB["Audience Feedback"]
    end

    subgraph EIC["Editor-in-Chief"]
        CA["Context Assembler"]
        DF["Decision Framework"]
    end

    CURRENT --> CA
    FUTURE -.->|"slots reservados"| CA
    CA --> DF
```

### 12.4 Contrato extensível

```
EditorialDecisionContext
├── ... (campos atuais)
└── extensions
    ├── trends?: TrendSignal[]
    ├── sportsCalendar?: CalendarEvent[]
    ├── performanceHistory?: PerformanceSnapshot
    ├── competitiveLandscape?: CompetitiveAnalysis
    ├── editorialMemory?: MemoryQueryResult
    └── audienceFeedback?: FeedbackAggregate
```

Campos em `extensions` são **opcionais e versionados**. O EIC degrada graciosamente quando ausentes — frameworks ajustam pesos, não falham.

### 12.5 O que NÃO fazer agora

- Implementar collectors de concorrência
- Integrar APIs de calendário esportivo
- Construir scoring de trends
- Persistir extensions no banco

Apenas **reservar o contrato** e documentar dependências.

---

## 13. Fluxo completo

### 13.1 Diagrama principal

```mermaid
flowchart TB
    EK["Editorial Knowledge"]
    EI["Editorial Identity"]
    BR["Brand"]
    ORG["Organization"]
    EH["Editorial History"]
    CAL["Calendar"]

    ASM["Context Assembler"]
    EIC["Editor-in-Chief"]
    DEC["Editorial Decision"]
    REJ["Rejection"]
    ED["Editorial Director"]
    CP["Content Planner"]
    PKG["Editorial Package"]

    EK --> ASM
    EI & BR & ORG --> ASM
    EH & CAL -.-> ASM
    ASM --> EIC

    EIC -->|"aprovado"| DEC
    EIC -->|"rejeitado"| REJ

    DEC --> ED
    ED -->|"format + handoff"| CP
    CP --> PKG
```

### 13.2 Sequência temporal

```mermaid
sequenceDiagram
    participant WF as Workflow Engine
    participant ASM as Context Assembler
    participant EIC as Editor-in-Chief
    participant ED as Editorial Director
    participant CP as Content Planner

    WF->>ASM: assemble(knowledgeId, orgId)
    ASM-->>WF: EditorialDecisionContext

    WF->>EIC: decide(context)
    Note over EIC: Decision Framework<br/>Story Selection<br/>Quality Framework

    alt História aprovada
        EIC-->>WF: EditorialDecision
        WF->>ED: execute(decision, context)
        ED-->>WF: format + handoff
        WF->>CP: plan(decision, format)
        CP-->>WF: EditorialPackage
    else Rejeitada
        EIC-->>WF: Rejection
        Note over WF: Pipeline encerrado
    end
```

### 13.3 Matriz de responsabilidades no pipeline

| Etapa | Componente | Input | Output |
|---|---|---|---|
| 1 | Context Assembler | knowledgeId, orgId | EditorialDecisionContext |
| 2 | **Editor-in-Chief** | EditorialDecisionContext | EditorialDecision \| Rejection |
| 3 | Editorial Director | EditorialDecision | Format + handoff |
| 4 | Content Planner | EditorialDecision + format | EditorialPackage |
| 5 | Art Director | EditorialPackage + Visual Identity | Art directions |

---

## 14. Relação com governança humana (RFC-005)

### 14.1 Dois conceitos, um nome

RFC-005 modelou **Editor-in-Chief** como relacionamento IAM — um `User` humano responsável por aprovação final.

RFC-007 modela **Editor-in-Chief** como **componente de inteligência editorial**.

| Conceito | RFC | Papel |
|---|---|---|
| **Editor-in-Chief (Component)** | RFC-007 | Inteligência que decide qual história contar |
| **Chief Editor (Human Role)** | RFC-005 §7 | Governança humana — aprova pacotes no gate |

### 14.2 Reconciliação

```mermaid
flowchart TB
    EIC_COMP["Editor-in-Chief<br/>(componente — RFC-007)"]
    DEC["Editorial Decision"]
    ED["Editorial Director"]
    PKG["Editorial Package"]
    CE_HUMAN["Chief Editor<br/>(humano — RFC-005)"]
    GATE["Approval Gate"]
    PUB["Publishing"]

    EIC_COMP --> DEC --> ED --> PKG --> GATE
    CE_HUMAN -->|"approve / reject / override"| GATE
    GATE --> PUB
```

| Ação | Quem |
|---|---|
| Decidir qual história contar | Editor-in-Chief (componente) |
| Escolher formato e produzir pacote | Editorial Director + Content Planner |
| Aprovar pacote para publicação | Chief Editor (humano) |
| Override de decisão do componente | Chief Editor (humano) — exceção, auditada |

### 14.3 Nomenclatura recomendada

Para evitar ambiguidade em implementação futura:

| Termo público | Termo interno | ID técnico |
|---|---|---|
| Editor-in-Chief | Editorial Intelligence Component | `editor-in-chief` |
| Chief Editor | Human Editorial Authority | `chief-editor-role` |

---

## 15. Limites de domínio

### 15.1 Fronteiras

| Fronteira | Lado EIC | Outro lado |
|---|---|---|
| **Knowledge** | Recebe Editorial Knowledge | Não lê Raw Content |
| **Identity** | Lê Editorial Identity | Não altera identidade |
| **Execução** | Produz Decision | Não invoca Agent Runtime como agente |
| **Produção** | Define narrativa | Não escreve copy |
| **Visual** | Define tom emocional | Não gera imagens |
| **Distribuição** | Não escolhe canal | Channel + Workflow |

### 15.2 Regras invariantes

| Regra | Descrição |
|---|---|
| **EIC-1** | Uma invocação → um output (Decision ou Rejection) |
| **EIC-2** | EIC nunca escreve texto publicável |
| **EIC-3** | EIC nunca recebe Raw Content |
| **EIC-4** | Toda Decision inclui `consideredAngles[]` |
| **EIC-5** | Toda Rejection inclui `reason` estruturado |
| **EIC-6** | EIC não é agente — não tem `agentId` no Registry |
| **EIC-7** | EIC não é workflow — é step atômico invocável |
| **EIC-8** | Decision referencia `editorialIdentityVersion` |
| **EIC-9** | Rejeição é sucesso, não erro |

### 15.3 Anti-patterns

| Anti-pattern | Correto |
|---|---|
| Prompt gigante com "você é o editor-chefe" | Frameworks + Editorial Identity |
| `editorial.director.v1` decide história e formato | Separar EIC (história) e Director (formato) |
| EIC gera slides | Content Planner |
| EIC publica se confidence > 0.9 | Approval Gate + Chief Editor |
| Ignorar Rejection no workflow | Persistir e encerrar pipeline |
| Hardcodar valores editoriais | Derivar de Editorial Identity |

---

## 16. Implementação futura

### 16.1 O que implementar (não agora)

| Item | Descrição |
|---|---|
| **Editorial Intelligence Runtime** | Executor do componente EIC — paralelo ao Agent Runtime |
| **Context Assembler** | Monta `EditorialDecisionContext` |
| **Framework Engine** | Executa Decision, Values, Rejection, Story Selection, Quality |
| **Decision Store** | Persiste EditorialDecision e Rejection |
| **Workflow step type** | `type: editorial-intelligence` no Workflow Engine |

### 16.2 Fases sugeridas

| Fase | Escopo |
|---|---|
| **F1** | Context Assembler + contrato EditorialDecision |
| **F2** | Framework Engine com Decision + Rejection |
| **F3** | Story Selection + Quality Frameworks |
| **F4** | Extrair lógica de história do `editorial.director.v1` → EIC |
| **F5** | Refatorar Director para consumir Decision |
| **F6** | Future Inputs slots (trends, calendar, memory) |
| **F7** | Chief Editor dashboard com Decision audit trail |

### 16.3 Relação com Agent Runtime

O EIC **pode usar LLM internamente** via capabilities — mas isso é detalhe de implementação:

```
Editorial Intelligence Runtime
  → invoke capability: llm.complete (interno)
  → apply Framework Engine (determinístico)
  → emit EditorialDecision
```

O LLM é **ferramenta do framework**, não a identidade do componente.

### 16.4 Capability futura

| Capability | Objetivo |
|---|---|
| `editorial-intelligence.decide` | Invocar EIC com context |
| `editorial-intelligence.assemble-context` | Montar EditorialDecisionContext |
| `editorial-intelligence.validate-decision` | Re-validar Decision contra identity |

### 16.5 Migração do Horizonte 1

```
Antes:
  EditorialKnowledge → editorial.director.v1 → format + plan → EditorialPackage

Depois:
  EditorialKnowledge → editor-in-chief → EditorialDecision
                     → editorial.director.v1 → format
                     → editorial.planner.v1 → EditorialPackage
```

`editorial.director.v1` perde responsabilidade de seleção de história; ganha responsabilidade de traduzir Decision em formato executável.

---

## 17. Glossário

| Termo | Definição |
|---|---|
| **Editor-in-Chief** | Componente permanente de inteligência editorial da organization |
| **Editorial Decision** | Artefato de saída com ângulo, justificativa e estrutura narrativa |
| **Rejection** | Saída válida quando não há história editorial |
| **Decision Framework** | Sequência de perguntas para viabilidade |
| **Editorial Values** | Valores permanentes que pesam no scoring |
| **Story Selection Framework** | Processo de análise e escolha entre ângulos |
| **Quality Framework** | Critérios mínimos para aprovação da decisão |
| **Chief Editor** | Papel humano de governança (RFC-005) — distinto do componente |
| **Context Assembler** | Montador de entradas pré-EIC |

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-29 | Modelo inicial do Editor-in-Chief |

---

## Documentos relacionados

- [RFC-006 — Editorial Identity](./RFC-006-Editorial-Identity.md) — Regras permanentes consumidas pelo EIC
- [RFC-005 — Organization Model](./RFC-005-Organization-Model.md) — Organization, Brand, Chief Editor role
- [RFC-004 — Data Model](./RFC-004-Data-Model.md) — Editorial Knowledge, Editorial Director
- [RFC-003 — Execution Model](./RFC-003-Execution-Model.md) — Workflow Engine, Agent Runtime
- [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md) — Princípios E1–E7
