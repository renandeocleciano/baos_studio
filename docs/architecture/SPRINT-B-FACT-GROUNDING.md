# Sprint B — Fact Grounding & Source Discipline

## Objetivo

Evitar que o `EditorialPackage` use afirmações não sustentadas pelo `EditorialKnowledge`. O sistema permanece editorialmente forte, mas rigoroso nos fatos.

## Implementado

### 1. GroundedClaim

Tipo em `packages/domain/src/editorial/grounded-claim.types.ts`:

- `claim`, `sourceType`, `sourceReference`, `confidence`, `supportLevel`
- `supportLevel`: `EXPLICIT` | `INFERRED` | `UNSUPPORTED`
- `sourceType`: `FACT` | `RELATIONSHIP` | `EVENT` | `CITATION` | `REFERENCE` | `CONTENT_ITEM`

Schema Zod em `packages/agents/src/shared/grounded-claim.schema.ts`.

### 2. Regras editoriais nos agentes

Prompts do Director, Planner e Art Director incluem:

- Nunca transformar inferência em fato
- Linguagem de análise para claims `INFERRED`
- Rejeição de ângulos dependentes de claims `UNSUPPORTED`

### 3. Editorial Director (v2.1.0)

`EditorialDecision` estendido com:

- `groundedClaims`
- `unsupportedClaimsRejected`
- `editorialRiskLevel` (`low` | `medium` | `high`)
- `factConfidence`

Validação: `assertFactGroundedDecision()` — exige ao menos um claim `EXPLICIT` ou `INFERRED`.

### 4. Content Planner (v2.1.0)

Cada slide inclui:

- `sourceRefs`, `groundedClaimRefs`, `primarySupportLevel`

Output inclui `groundedClaimsUsed`. Validação de linguagem causal em slides `INFERRED`.

### 5. Art Director (v1.1.0)

Input: `mediaAssets`, `presenterName`.

Output: `visualApproach`. Pós-processamento `enforceArtDirectionGrounding()` — sem mídia verificada, força visual abstrato/Maya/infográfico.

### 6. Sources

`buildPackageSources()` + `mergePackageSources()` em `create-editorial-package.service.ts`. Sources nunca vazias quando há ContentItem/Knowledge.

## Metadata do pacote

- `editorialBrainVersion`: `2.1.0`
- `factGroundingVersion`: `1.0.0`
- `groundedClaims`, `groundedClaimsUsed`, `unsupportedClaimsRejected`, `editorialRiskLevel`, `factConfidence`

API pública inalterada — campos novos em `metadata`.

## Fora de escopo

- Geração de imagens
- Publicação
- Workflow Engine

## Validação

```bash
pnpm --filter @baos/agents test
pnpm build
curl -X POST http://localhost:3000/api/v1/editorial/packages/create \
  -H "Content-Type: application/json" \
  -d '{"contentItemId":"<id>"}' --max-time 300
```

Reiniciar API após mudanças nos agentes.
