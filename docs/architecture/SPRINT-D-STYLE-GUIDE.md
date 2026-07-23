# Sprint D — Box Aberto Editorial Style Guide v1

## Objetivo

Dar voz própria ao Box Aberto e eliminar copy genérica/didática nos carrosséis.

## Implementado

### 1. Style Guide versionado

`configs/tenants/box-aberto/editorial-style-guide.v1.yaml`

Campos: `voice`, `forbiddenPhrases`, `preferredPatterns`, `hookPatterns`, `slideWritingRules`, `ctaRules`, `examplesGood`, `examplesBad`.

Fallback embutido: `BOX_ABERTO_EDITORIAL_STYLE_GUIDE_V1` em `@baos/agents`.

### 2. Planner v2.3.0

- Carrega `styleGuide` via input (API resolve por tenant/domain profile)
- Prompt inclui guia completo
- Revisão automática por LLM quando `needsStyleRevision()` detecta frases proibidas ou `copyScore < 0.78`

### 3. Validação

- `detectForbiddenPhrases`, `computeCopyScore`, `detectPlannerForbiddenPhrases`
- Integrado com fact grounding (Sprint B/C) — evidência e sources preservados na revisão

### 4. Metadata do pacote

- `styleGuideVersion`
- `forbiddenPhrasesDetected`
- `styleRevisionApplied`
- `copyScore`
- `editorialBrainVersion`: `2.3.0`

## Fora de escopo

Geração de imagens, publicação, Workflow Engine.
