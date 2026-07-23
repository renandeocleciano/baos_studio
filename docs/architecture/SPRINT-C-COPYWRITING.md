# Sprint C — Grounded Copywriting + Slide Evidence

## Objetivo

Fazer o `EditorialPackage` escrever como Box Aberto, com rigor factual por slide.

## Implementado

### 1. Linguagem por SupportLevel

Aplicada em `editorialTitle`, `hook`, `body` e `notes` via `assertCopyLanguageMatchesSupport()`:

- **EXPLICIT**: pode afirmar
- **INFERRED**: exige linguagem analítica (pode ter, sugere, pesou na disputa, etc.)
- **CONCEPTUAL**: explicação sem nova afirmação factual
- **UNSUPPORTED**: não usado

Campos novos no planner: `titleSupportLevel`, `hookSupportLevel`.

### 2. Slide Evidence

Cada slide em `script[]` inclui:

- `evidenceLevel`, `claim`, `evidenceText`, `sourceUrl`, `sourceLabel`, `supportLevel`

Tipo: `packages/domain/src/editorial/slide-evidence.types.ts`

### 3. Source Discipline

`isGenericSourceUrl()` bloqueia homepages (`https://www.formula1.com`). Apenas URLs de artigo reais.

Planner recebe `sourceContext` com `primarySourceUrl` + `availableSources`.

### 4. Claims granulares

`assertGranularSlideClaims()` — cada slide com claim distinta. Sem claim suficiente → slide `CONCEPTUAL`.

### 5. Box Aberto copy style

Prompt do Planner v2.2.0 com exemplos, frases banidas e voz editorial.

### 6. CTA de discussão

`assertDiscussionCta()` — pergunta que convida comentário, não "Siga o Box Aberto".

## Validação

- `enforcePlannerCopyGrounding()` normaliza URLs e valida copy
- Retry automático no planner (1x) se validação falhar

## Metadata

- `editorialBrainVersion`: `2.2.0`
- `copywritingVersion`: `1.0.0`
- `primarySourceUrl`, `planner.slideEvidence[]`

## Fora de escopo

- Geração de imagens
- Publicação
- Workflow Engine
