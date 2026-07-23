# Sprint F — Creative Engine Refactor v1

## Objetivo

Substituir a geração direta de slides completos por um pipeline profissional:

```
EditorialPackage
  → Asset Selector
  → Composition Planner
  → Prompt Composer
  → Image Generator (parciais)
  → Carousel Renderer
  → Final Slide Assets
```

O GPT Images **não** monta mais o slide final. Texto, logo e composição editorial ficam no **Carousel Renderer**.

## Componentes

| Componente | Agent ID | Pacote |
|------------|----------|--------|
| Asset Selector | `creative.asset-selector.v1` | `@baos/creative-engine` |
| Composition Planner | `creative.composition-planner.v1` | `@baos/creative-engine` |
| Prompt Composer | `creative.prompt-composer.v1` | `@baos/creative-engine` |
| Carousel Renderer | `creative.carousel-renderer.v1` | `@baos/creative-engine` |
| Image Generator (parcial) | `creative.image-generator.v1` v2 | `@baos/agents` |

## API

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/editorial/packages/:id/creative/compose` | Selector → Planner → Composer → `CreativePlan` |
| `POST` | `/editorial/packages/:id/render` | Plan → partial gen → Carousel Renderer → `FinalSlideAsset` |
| `GET` | `/editorial/packages/:id/final-slides` | Lista slides finais 4:5 |

Fluxo recomendado:

1. Criar/aprovar `EditorialPackage` (planner + art director).
2. `POST .../creative/compose` — persiste `CreativePlan`.
3. `POST .../render` — gera parciais quando necessário e renderiza PNG 1080×1350.
4. `GET .../final-slides` — inspecionar status (`DRAFT`, `GENERATED`, `NEEDS_REVIEW`, `APPROVED`, `FAILED`).

## Presenter Dataset (Maya)

```
configs/organizations/box-aberto/presenters/maya-tavares/
  profile.yaml
  identity.md
  prompt-template.md
  references/   ← colocar fotos de referência manualmente
  expressions/
  poses/
  outfits/
  environments/
```

Sem imagens em `references/`, o sistema **não** inventa a apresentadora — composições com Maya ficam desabilitadas ou em `NEEDS_REVIEW`.

Config:

- `BAOS_ORGANIZATIONS_ROOT` — raiz dos configs (default: `configs/organizations`)
- `BAOS_DEFAULT_PRESENTER_ID` — default `maya-tavares`

## Regras de qualidade

1. Sem texto gerado pelo modelo na imagem.
2. Maya só com referências no dataset.
3. Saída final 4:5 (1080×1350).
4. Preferir `media_assets` reais da notícia.
5. Infográficos via SVG programático, não IA.
6. Pipeline antigo de slide completo marcado `deprecatedDirectSlidePipeline: true`.

## Modelos Prisma

- `CreativePlan` — `selectedAssets`, `compositions`, `prompts`, `status`
- `FinalSlideAsset` — PNG final por slide com `localPath`, `publicUrl`, dimensões e status

## Depreciação

`POST /editorial/packages/:id/render` na Sprint E gerava slides completos via IA. Na Sprint F, o mesmo endpoint executa o Creative Engine e exige `CreativePlan` (compose primeiro).

`GET /editorial/packages/:id/assets` mantém listagem de `EditorialPackageAsset` legado.
