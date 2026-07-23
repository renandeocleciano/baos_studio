# Sprint A — Editorial Brain v2

## Objetivo

Melhorar a qualidade editorial antes de investir em geração de imagens. O `editorial.director.v1` passa a agir como Editor-in-Chief interno; o `editorial.planner.v1` transforma a decisão em narrativa — nunca em resumo de notícia.

## Fluxo

```
EditorialKnowledge
      ↓
EditorialDecision  (interno — director v2)
      ↓
EditorialPackage   (planner + art director)
```

## EditorialDecision

Estrutura interna produzida pelo Director (prompt `2.0.0`):

| Campo | Descrição |
|---|---|
| `selectedAngle` | Ângulo escolhido |
| `alternativeAngles` | 5–10 opções com `selected` e `rejectionReason` |
| `selectionReason` | Justificativa detalhada |
| `whyNow` | Timing |
| `whyThisMatters` | Relevância |
| `educationalGoal` | Aprendizado esperado |
| `targetAudience` | Público |
| `technicalDepth` | accessible \| intermediate \| expert |
| `emotionalTone` | Tom emocional |
| `conflict` / `revelation` / `keyLearning` | Estrutura narrativa |
| `hook` | Direção do gancho (não copy final) |
| `format`, `tone`, `persona` | Mandato de produção |

## Campos no `metadata` do EditorialPackage

Sem alterar a API pública (campos top-level inalterados):

- `editorialDecision`
- `editorialReasoning`
- `alternativeAngles`
- `storyStructure`
- `conflict`, `revelation`, `keyLearning`, `whyNow`
- `hookReasoning`
- `editorialBrainVersion`: `"2.0.0"`

## Prompt versions

| Agent | Version |
|---|---|
| `editorial.director.v1` | `2.0.0` |
| `editorial.planner.v1` | `2.0.0` |

Override via env: `BAOS_EDITORIAL_DIRECTOR_PROMPT_VERSION`, `BAOS_EDITORIAL_PLANNER_PROMPT_VERSION`.

## Teste

```bash
pnpm --filter @baos/agents test
curl -X POST http://localhost:3000/api/v1/editorial/packages/create \
  -H "Content-Type: application/json" \
  -d '{"contentItemId":"<uuid>"}' \
  --max-time 300
```

Verificar `metadata.editorialDecision`, `metadata.storyStructure` e narrativa com conflito/aprendizado — não resumo cronológico.

## Referências

- [RFC-007 — Editor-in-Chief](./rfc/RFC-007-Editor-in-Chief.md)
- [RFC-010 — Architecture Consolidation](./rfc/RFC-010-Architecture-Consolidation.md) §13 Sprint A
