# Sprint G — Editorial Director v3

Blueprint-first creative pipeline for multi-format Box Aberto media.

- **Spec:** `docs/superpowers/specs/2026-06-28-editorial-director-v3-design.md`
- **Plan:** `docs/superpowers/plans/2026-06-28-editorial-director-v3.md`

## Enable

```env
BAOS_EDITORIAL_DIRECTOR_VERSION=v3
```

## Flow

```
News → EditorialDirector v3 → LayoutBlueprint[] → EditorialPlanner (copy)
→ Compose: BlueprintExecutor → PromptTranslator → GPT Images
→ Render: Instagram only (other channels stored as planned)
```

## Key modules

| Module | Path |
|--------|------|
| StoryType registry | `packages/creative-engine/src/editorial-director/story-type-template-registry.ts` |
| Blueprint builder | `packages/creative-engine/src/editorial-director/build-layout-blueprints.ts` |
| Blueprint executor | `packages/creative-engine/src/editorial-director/execute-layout-blueprint.ts` |
| Prompt translator | `packages/creative-engine/src/editorial-director/translate-blueprint-to-prompt.ts` |
