# Editorial Director v3 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Evolve the Creative Engine so EditorialDirector v3 decides story type, tone, strategy, and multi-platform LayoutBlueprint before any visual production; compose/render execute blueprints without creative heuristics (Instagram render only in this phase).

**Architecture:** LLM classifies and plans; code registries constrain templates, Maya, and channel profiles. BlueprintExecutor and PromptTranslator replace heuristic planner and creative prompt builder. Option B: all delivery channels modeled in blueprint from day one.

**Tech Stack:** TypeScript, `@baos/domain`, `@baos/creative-engine`, `@baos/agents`, NestJS API, Vitest, Zod

**Spec:** `docs/superpowers/specs/2026-06-28-editorial-director-v3-design.md`

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `packages/domain/src/editorial/story-type.types.ts` | StoryType, classification |
| Create | `packages/domain/src/editorial/editorial-tone.types.ts` | EditorialTone enum |
| Create | `packages/domain/src/editorial/editorial-strategy.types.ts` | EditorialStrategy enum |
| Create | `packages/domain/src/editorial/delivery-channel.types.ts` | DeliveryChannel + profile |
| Create | `packages/domain/src/editorial/layout-template.types.ts` | LayoutTemplate enum |
| Create | `packages/domain/src/editorial/layout-blueprint.types.ts` | LayoutBlueprint, MayaBlueprint |
| Modify | `packages/domain/src/index.ts` | Export new types |
| Create | `packages/creative-engine/src/editorial-director/story-type-template-registry.ts` | StoryType → allowed templates + Maya defaults |
| Create | `packages/creative-engine/src/editorial-director/delivery-channel-profiles.ts` | Channel aspect ratios, slide limits |
| Create | `packages/creative-engine/src/editorial-director/validate-layout-blueprint.ts` | Post-LLM validation |
| Create | `packages/creative-engine/src/editorial-director/derive-slide-art-directions.ts` | Blueprint → SlideArtDirection compat |
| Create | `packages/creative-engine/src/editorial-director/execute-layout-blueprint.ts` | Blueprint → SlideComposition |
| Create | `packages/creative-engine/src/editorial-director/translate-blueprint-to-prompt.ts` | Blueprint → GPT prompt |
| Create | `packages/creative-engine/src/editorial-director/*.spec.ts` | Unit tests |
| Modify | `packages/agents/src/editorial-director/schema.ts` | v3 output schema |
| Modify | `packages/agents/src/editorial-director/prompt.ts` | v3 system/user prompts |
| Modify | `packages/agents/src/editorial-director/agent.ts` | Version 3.0.0, validation hook |
| Modify | `apps/api/src/modules/editorial/application/create-editorial-package.service.ts` | Wire v3, skip ArtDirector when blueprints present |
| Modify | `apps/api/src/modules/editorial/application/compose-editorial-package.service.ts` | BlueprintExecutor + PromptTranslator |
| Modify | `apps/api/src/modules/editorial/application/render-editorial-package.service.ts` | Filter instagram-only render |
| Modify | `packages/creative-engine/src/index.ts` | Export new modules |

---

## Task 1: Domain types (StoryType, Tone, Strategy, Channel, Blueprint)

**Files:**
- Create: `packages/domain/src/editorial/story-type.types.ts`
- Create: `packages/domain/src/editorial/editorial-tone.types.ts`
- Create: `packages/domain/src/editorial/editorial-strategy.types.ts`
- Create: `packages/domain/src/editorial/delivery-channel.types.ts`
- Create: `packages/domain/src/editorial/layout-template.types.ts`
- Create: `packages/domain/src/editorial/layout-blueprint.types.ts`
- Modify: `packages/domain/src/index.ts`

- [ ] **Step 1: Create story-type.types.ts**

```typescript
export const STORY_TYPES = [
  'BREAKING_NEWS', 'MATCH_ANALYSIS', 'RACE_RECAP', 'TEAM_FOCUS', 'DRIVER_FOCUS',
  'TECHNICAL_ANALYSIS', 'DATA_STORY', 'TIMELINE', 'EXPLAINER', 'QUOTE', 'STAT_CARD',
  'QUICK_FACT', 'COMPARISON', 'BEFORE_AFTER', 'TOP_LIST', 'FUN_FACT', 'PADDOCK',
  'HISTORY', 'THROWBACK', 'REACTION', 'HOT_TAKE', 'EDITORIAL', 'MEME', 'SOCIAL_POST',
  'SHORT_VIDEO', 'THREAD', 'QUESTION', 'COMMUNITY_POST', 'MARKETING', 'SPONSORED', 'CUSTOM',
] as const;

export type StoryType = (typeof STORY_TYPES)[number];

export interface StoryClassification {
  storyType: StoryType;
  confidence: number;
  reason: string;
}
```

- [ ] **Step 2: Create editorial-tone.types.ts**

```typescript
export const EDITORIAL_TONES = [
  'serious', 'technical', 'premium', 'dramatic', 'celebratory', 'excited',
  'nostalgic', 'humorous', 'controversial', 'investigative', 'emotional',
  'educational', 'neutral', 'journalistic', 'casual', 'playful',
] as const;

export type EditorialTone = (typeof EDITORIAL_TONES)[number];
```

- [ ] **Step 3: Create editorial-strategy.types.ts**

```typescript
export const EDITORIAL_STRATEGIES = [
  'photo_driven', 'data_driven', 'story_driven', 'presenter_driven',
  'emotion_driven', 'meme_driven', 'timeline_driven', 'quote_driven', 'mixed',
] as const;

export type EditorialStrategy = (typeof EDITORIAL_STRATEGIES)[number];
```

- [ ] **Step 4: Create delivery-channel.types.ts**

```typescript
export const DELIVERY_CHANNELS = [
  'instagram', 'linkedin', 'x', 'tiktok', 'youtube_shorts', 'youtube_community', 'threads',
] as const;

export type DeliveryChannel = (typeof DELIVERY_CHANNELS)[number];

export interface DeliveryChannelProfile {
  channel: DeliveryChannel;
  defaultAspectRatio: string;
  minSlides: number;
  maxSlides: number;
  renderSupported: boolean;
}
```

- [ ] **Step 5: Create layout-template.types.ts and layout-blueprint.types.ts** (full interfaces per spec)

- [ ] **Step 6: Export from `packages/domain/src/index.ts`**

- [ ] **Step 7: Build domain**

```bash
pnpm --filter @baos/domain build
```

Expected: exit 0

---

## Task 2: StoryType template registry + channel profiles

**Files:**
- Create: `packages/creative-engine/src/editorial-director/story-type-template-registry.ts`
- Create: `packages/creative-engine/src/editorial-director/delivery-channel-profiles.ts`
- Create: `packages/creative-engine/src/editorial-director/story-type-template-registry.spec.ts`
- Test: `packages/creative-engine/src/editorial-director/delivery-channel-profiles.spec.ts`

- [ ] **Step 1: Write failing test — every StoryType has templates**

```typescript
import { STORY_TYPES } from '@baos/domain';
import { getAllowedTemplatesForStoryType, getDefaultMayaPolicy } from './story-type-template-registry';

it('every story type has at least one allowed template', () => {
  for (const storyType of STORY_TYPES) {
    expect(getAllowedTemplatesForStoryType(storyType).length).toBeGreaterThan(0);
    expect(getDefaultMayaPolicy(storyType)).toBeDefined();
  }
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
pnpm --filter @baos/creative-engine test -- src/editorial-director/story-type-template-registry.spec.ts
```

- [ ] **Step 3: Implement registry**

Key mappings (minimum):

| StoryType | Allowed templates | Maya default |
|-----------|-------------------|--------------|
| BREAKING_NEWS | photo_hero, cover | off |
| MEME | meme, social | off |
| DATA_STORY | data, stat_card | off |
| HOT_TAKE | commentary, editorial | on, max 18% |
| EXPLAINER | magazine, editorial, feature | on, max 15% |

- [ ] **Step 4: Implement delivery-channel-profiles.ts**

```typescript
export const DELIVERY_CHANNEL_PROFILES: Record<DeliveryChannel, DeliveryChannelProfile> = {
  instagram: { channel: 'instagram', defaultAspectRatio: '4:5', minSlides: 1, maxSlides: 10, renderSupported: true },
  linkedin: { channel: 'linkedin', defaultAspectRatio: '1:1', minSlides: 1, maxSlides: 10, renderSupported: false },
  x: { channel: 'x', defaultAspectRatio: '16:9', minSlides: 1, maxSlides: 4, renderSupported: false },
  tiktok: { channel: 'tiktok', defaultAspectRatio: '9:16', minSlides: 1, maxSlides: 1, renderSupported: false },
  youtube_shorts: { channel: 'youtube_shorts', defaultAspectRatio: '9:16', minSlides: 1, maxSlides: 1, renderSupported: false },
  youtube_community: { channel: 'youtube_community', defaultAspectRatio: '1:1', minSlides: 1, maxSlides: 1, renderSupported: false },
  threads: { channel: 'threads', defaultAspectRatio: '4:5', minSlides: 1, maxSlides: 10, renderSupported: false },
};
```

- [ ] **Step 5: Run tests — expect PASS**

---

## Task 3: Blueprint validation

**Files:**
- Create: `packages/creative-engine/src/editorial-director/validate-layout-blueprint.ts`
- Create: `packages/creative-engine/src/editorial-director/validate-layout-blueprint.spec.ts`

- [ ] **Step 1: Write failing tests**

Cases:
- Rejects template not allowed for StoryType
- Rejects `maya.maxSizePercent > 20`
- Rejects unknown `deliveryChannel`
- Clamps aspect ratio to channel profile default if missing

- [ ] **Step 2: Implement `validateLayoutBlueprints(blueprints): ValidationResult`**

- [ ] **Step 3: Run tests — expect PASS**

---

## Task 4: EditorialDirector v3 agent schema + prompts

**Files:**
- Modify: `packages/agents/src/editorial-director/schema.ts`
- Modify: `packages/agents/src/editorial-director/prompt.ts`
- Modify: `packages/agents/src/editorial-director/agent.ts`
- Create: `packages/agents/src/editorial-director/v3-normalize.ts`

- [ ] **Step 1: Extend Zod schema with v3 fields**

Add to LLM output:
- `classification: { storyType, confidence, reason }`
- `editorialTone`, `editorialStrategy`
- `primaryDeliveryChannel`, `deliveryChannels[]`
- `layoutBlueprints[]`

Keep existing `EditorialDecision` fields for backward compat.

- [ ] **Step 2: Update system prompt**

Instruct LLM:
- Choose exactly one StoryType, tone, strategy
- Plan delivery channels (Instagram primary; suggest others when relevant)
- Emit layoutBlueprints per slide with editorNote
- Pick template only from allowed set for StoryType (list in prompt)
- Never write image prompts

- [ ] **Step 3: Post-LLM hook — `normalizeEditorialDirectorV3()`**

Calls `validateLayoutBlueprints()` from creative-engine; applies Maya defaults from registry when LLM omits maya block.

- [ ] **Step 4: Register `editorial.director.v3` alongside v1**

Config flag: `BAOS_EDITORIAL_DIRECTOR_VERSION=v3` (default `v1` until rollout).

- [ ] **Step 5: Build agents**

```bash
pnpm --filter @baos/agents build
```

---

## Task 5: BlueprintExecutor (replaces creative composition planner)

**Files:**
- Create: `packages/creative-engine/src/editorial-director/execute-layout-blueprint.ts`
- Create: `packages/creative-engine/src/editorial-director/execute-layout-blueprint.spec.ts`
- Modify: `packages/creative-engine/src/composition-planner/plan-slide-compositions.ts` (delegate when blueprints present)

- [ ] **Step 1: Write failing test — BREAKING_NEWS blueprint → no presenter**

```typescript
const compositions = executeLayoutBlueprints({
  layoutBlueprints: [breakingNewsBlueprint],
  script: [...],
  selectedAssets: [],
  presenterDataset: validPresenter,
  brandSystem: DEFAULT_BOX_ABERTO_BRAND_SYSTEM,
});
expect(compositions[0]?.usePresenter).toBe(false);
expect(compositions[0]?.layoutType).not.toBe('EDITORIAL_FRAME'); // template-specific
```

- [ ] **Step 2: Implement template → SlideComposition mapping**

Map each `LayoutTemplate` to `layoutType`, `visualElements`, `presenterStrategy` from `blueprint.maya`.

- [ ] **Step 3: Fallback in `planSlideCompositions`**

```typescript
if (input.layoutBlueprints?.length) {
  return executeLayoutBlueprints({ ...input, layoutBlueprints: input.layoutBlueprints });
}
// legacy path unchanged
```

- [ ] **Step 4: Run tests — expect PASS**

---

## Task 6: PromptTranslator (replaces creative buildImagePrompt)

**Files:**
- Create: `packages/creative-engine/src/editorial-director/translate-blueprint-to-prompt.ts`
- Create: `packages/creative-engine/src/editorial-director/translate-blueprint-to-prompt.spec.ts`
- Modify: `packages/creative-engine/src/creative-package/build-creative-packages.ts`

- [ ] **Step 1: Write failing test — prompt contains editorNote, excludes layout invention**

```typescript
const { prompt, negativePrompt } = translateBlueprintToPrompt({ blueprint: hotTakeBlueprint, ... });
expect(prompt).toContain(blueprint.editorNote);
expect(prompt).toContain('Do not invent layout');
expect(prompt).not.toContain('Art Director');
expect(negativePrompt).toContain('YouTube thumbnail');
```

- [ ] **Step 2: Implement translator** (fixed section order per spec)

- [ ] **Step 3: Wire `buildCreativePackages`**

When `layoutBlueprint` on composition metadata:
```typescript
const built = translateBlueprintToPrompt({ blueprint, ... });
```
Else: legacy `buildImagePrompt` (backward compat).

- [ ] **Step 4: Run creative-engine tests**

```bash
pnpm --filter @baos/creative-engine test
```

---

## Task 7: derive slideArtDirections (Art Director replacement)

**Files:**
- Create: `packages/creative-engine/src/editorial-director/derive-slide-art-directions.ts`

- [ ] **Step 1: Implement mechanical mapping**

`LayoutBlueprint` → `SlideArtDirection`:
- `photo_hero` → `VERIFIED_MEDIA`
- `data` → `INFOGRAPHIC`
- `commentary` + maya on → `PRESENTER_EXPLAINER`
- `meme` → `ABSTRACT_CONCEPT`

- [ ] **Step 2: Test round-trip**

Blueprint → derive → execute → valid composition

---

## Task 8: Wire create pipeline

**Files:**
- Modify: `apps/api/src/modules/editorial/application/create-editorial-package.service.ts`
- Modify: `apps/api/src/config/configuration.ts` (add `editorialDirectorVersion`)

- [ ] **Step 1: When `BAOS_EDITORIAL_DIRECTOR_VERSION=v3`**

Execute `editorial.director.v3` instead of v1.

- [ ] **Step 2: Store in package metadata**

```typescript
metadata: {
  editorialDirectorV3: {
    classification, editorialTone, editorialStrategy,
    primaryDeliveryChannel, deliveryChannels, layoutBlueprints,
  },
}
```

- [ ] **Step 3: Generate slideArtDirections from blueprint** (skip ArtDirector LLM call)

```typescript
slideArtDirections: deriveSlideArtDirectionsFromBlueprints(layoutBlueprints),
```

- [ ] **Step 4: Build API**

```bash
pnpm --filter @baos/api build
```

---

## Task 9: Wire compose pipeline

**Files:**
- Modify: `apps/api/src/modules/editorial/application/compose-editorial-package.service.ts`

- [ ] **Step 1: Load `layoutBlueprints` from `editorialPackage.metadata.editorialDirectorV3`**

- [ ] **Step 2: Pass to composition planner agent input**

- [ ] **Step 3: Store in CreativePlan.metadata**

```typescript
layoutBlueprints,
engineVersion: '3.0.0',
editorialDirectorVersion: 'v3',
```

- [ ] **Step 4: Integration test** (fixture package with v3 metadata → compose returns blueprint-driven packages)

---

## Task 10: Render — Instagram only (Option B)

**Files:**
- Modify: `apps/api/src/modules/editorial/application/render-editorial-package.service.ts`

- [ ] **Step 1: Filter renderable slides**

```typescript
const instagramBlueprints = layoutBlueprints.filter(b => b.deliveryChannel === 'instagram');
const renderableSlideIndexes = new Set(instagramBlueprints.map(b => b.slideIndex));
```

- [ ] **Step 2: Skip non-Instagram creative packages** with metadata `plannedNotRendered: true`

- [ ] **Step 3: Persist channel plan in render metadata**

```typescript
channelPlan: {
  planned: deliveryChannels,
  rendered: ['instagram'],
  notRendered: deliveryChannels.filter(c => c !== 'instagram'),
}
```

---

## Task 11: Exports + documentation

**Files:**
- Modify: `packages/creative-engine/src/index.ts`
- Modify: `docs/architecture/SPRINT-G-EDITORIAL-DIRECTOR-V3.md` (summary link to spec)

- [ ] **Step 1: Export all editorial-director modules from creative-engine index**

- [ ] **Step 2: Add architecture sprint doc** (short pointer to spec + plan)

---

## Verification Checklist

```bash
pnpm --filter @baos/domain build
pnpm --filter @baos/creative-engine test
pnpm --filter @baos/agents build
pnpm --filter @baos/api build
```

Manual:
1. Create package with v3 director on a breaking news knowledge item → `BREAKING_NEWS`, Maya off
2. Create package on humorous story → `MEME` or `FUN_FACT`, meme template
3. Compose → creativePackages prompts reference blueprint editorNote
4. Render → only Instagram slides generated; LinkedIn/X blueprints in metadata as planned

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-06-28-editorial-director-v3.md`.

**Two execution options:**

1. **Subagent-Driven (recommended)** — fresh subagent per task, review between tasks
2. **Inline Execution** — implement tasks in this session with checkpoints

Which approach?
