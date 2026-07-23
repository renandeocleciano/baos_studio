# Editorial Director v3 — Design Spec

**Status:** Approved (Phase scope: **B** — multi-platform blueprint from day one; Instagram-only render initially)  
**Date:** 2026-06-28  
**Sprint:** G — Creative Engine as Media Vehicle

---

## Problem

The Creative Engine assumes every output is an explanatory Instagram carousel (`EDITORIAL_FRAME`). Box Aberto is a full media vehicle and must produce breaking news, memes, rankings, threads, shorts, and more through the **same pipeline**.

Creative decisions are scattered across `plan-slide-compositions.ts`, `presenter-strategy-policy.ts`, and `build-creative-packages.ts`. The Prompt Composer is bypassed. GPT Images receives prompts that still embed layout decisions.

## Goal

One editorial brain decides **how to tell the story** before any visual production. Downstream modules only **execute** — never invent composition.

## Approved Phase Scope (Option B)

- **Model multi-platform delivery from day one** in `LayoutBlueprint` (`deliveryChannel`, aspect ratio, slide count rules).
- **Render only Instagram carousel (4:5)** in Phase G.1–G.3.
- Other channels are stored, validated, and passed through compose — render adapters come in G.5.

---

## Target Architecture

```
News (EditorialKnowledge)
        ↓
EditorialDirector v3          ← single creative authority (LLM)
  1. Story Classification
  2. Editorial Tone
  3. Editorial Strategy
  4. Art Direction + Layout Blueprint[]
        ↓
EditorialPlanner              ← copy/script only (no visual decisions)
        ↓
[compose]
AssetSelector                 ← asset matching from blueprint hints
        ↓
BlueprintExecutor             ← LayoutBlueprint → SlideComposition (deterministic)
        ↓
PromptTranslator              ← blueprint + copy → GPT prompt (no decisions)
        ↓
GPT Images                    ← execution only
        ↓
[render — Phase G.1–G.3: instagram only]
ChannelRenderAdapter          ← G.5: linkedin, x, tiktok, shorts, youtube-community
```

### What changes vs today

| Layer | Today | After v3 |
|-------|-------|----------|
| EditorialDirector | Angle + `EditorialFormat` | + `StoryType`, tone enum, strategy, `LayoutBlueprint[]` |
| ArtDirector | LLM generates `slideArtDirections` | **Deprecated** — blueprint is source of truth; `slideArtDirections` derived for compat |
| CompositionPlanner | Heuristic layout + Maya rhythm | **BlueprintExecutor** — reads blueprint only |
| buildCreativePackages | Creative prompts + frame brief | **PromptTranslator** — mechanical translation |
| Prompt Composer agent | Unused legacy | Wired as thin wrapper over translator |

---

## Domain Model

### StoryType

Exactly one per package. Examples:

`BREAKING_NEWS`, `MATCH_ANALYSIS`, `RACE_RECAP`, `TEAM_FOCUS`, `DRIVER_FOCUS`, `TECHNICAL_ANALYSIS`, `DATA_STORY`, `TIMELINE`, `EXPLAINER`, `QUOTE`, `STAT_CARD`, `QUICK_FACT`, `COMPARISON`, `BEFORE_AFTER`, `TOP_LIST`, `FUN_FACT`, `PADDOCK`, `HISTORY`, `THROWBACK`, `REACTION`, `HOT_TAKE`, `EDITORIAL`, `MEME`, `SOCIAL_POST`, `SHORT_VIDEO`, `THREAD`, `QUESTION`, `COMMUNITY_POST`, `MARKETING`, `SPONSORED`, `CUSTOM`

### StoryClassification

```typescript
interface StoryClassification {
  storyType: StoryType;
  confidence: number; // 0–1
  reason: string;
}
```

### EditorialTone

Exactly one enum value:

`serious` | `technical` | `premium` | `dramatic` | `celebratory` | `excited` | `nostalgic` | `humorous` | `controversial` | `investigative` | `emotional` | `educational` | `neutral` | `journalistic` | `casual` | `playful`

### EditorialStrategy

Exactly one:

`photo_driven` | `data_driven` | `story_driven` | `presenter_driven` | `emotion_driven` | `meme_driven` | `timeline_driven` | `quote_driven` | `mixed`

### DeliveryChannel (Option B — modeled now)

```typescript
type DeliveryChannel =
  | 'instagram'
  | 'linkedin'
  | 'x'
  | 'tiktok'
  | 'youtube_shorts'
  | 'youtube_community'
  | 'threads';
```

Each channel has a **profile** (deterministic, in code):

| Channel | Default aspect | Typical slide/frame count | Notes |
|---------|----------------|---------------------------|-------|
| `instagram` | 4:5 | 1–10 carousel | **Only rendered in G.1–G.3** |
| `linkedin` | 1:1 or 4:5 | 1–10 | Stored, not rendered yet |
| `x` | 16:9 or 1:1 | 1–4 | Thread = multi-frame blueprint |
| `tiktok` | 9:16 | 1 | Vertical cover frame |
| `youtube_shorts` | 9:16 | 1 | Teaser frame |
| `youtube_community` | 1:1 | 1 | Poll/question layouts |
| `threads` | 4:5 | 1–10 | Thread sequence |

`DeliveryProfile` is attached to the package-level blueprint envelope, not guessed at compose time.

### LayoutTemplate

Exactly one per slide. Chosen **from StoryType** (template registry in code — LLM picks from allowed set, code validates):

`cover` | `feature` | `magazine` | `editorial` | `commentary` | `photo_hero` | `data` | `timeline` | `split` | `minimal` | `social` | `meme` | `quote` | `ranking` | `comparison` | `poster`

Rule: **StoryType constrains allowed templates** — never the reverse.

### LayoutBlueprint (per slide / per frame)

```typescript
interface LayoutBlueprint {
  slideIndex: number;
  deliveryChannel: DeliveryChannel;
  aspectRatio: string;           // e.g. '4:5', '9:16', '1:1'
  storyType: StoryType;
  editorialTone: EditorialTone;
  editorialStrategy: EditorialStrategy;
  template: LayoutTemplate;
  reason: string;
  editorNote: string;
  visualPriority: string[];
  dominantElement: string;
  secondaryElement: string;
  composition: string;
  spacing: string;
  colorMood: string;
  imageStyle: string;
  maya: MayaBlueprint;
  branding: BrandingBlueprint;
  typographyHierarchy: string;
  negativeSpace: string;
  useRealPhotography: boolean;
  useDataGraphics: boolean;
  useVerifiedAssets: boolean;
}

interface MayaBlueprint {
  enabled: boolean;
  reason: string;
  mode: PresenterStrategyMode | 'lower_third' | 'small_presenter';
  maxSizePercent: number; // hard cap 20
}

interface BrandingBlueprint {
  primaryColor: string;      // Box Aberto red
  palette: string[];         // black, gray, white, red
  mood: string;              // premium magazine
  avoid: string[];           // canva, powerpoint, youtube thumbnail
}
```

### EditorialDirectorOutput v3

Extends current `EditorialDecision` (backward compatible fields kept):

```typescript
interface EditorialDirectorOutputV3 extends EditorialDecision {
  classification: StoryClassification;
  editorialTone: EditorialTone;
  editorialStrategy: EditorialStrategy;
  primaryDeliveryChannel: DeliveryChannel;
  deliveryChannels: DeliveryChannel[];   // multi-channel plan
  layoutBlueprints: LayoutBlueprint[];
}
```

Persisted on `EditorialPackage.metadata.editorialDirectorV3` and `CreativePlan.metadata.layoutBlueprints`.

---

## EditorialDirector Module

**Location:** `packages/creative-engine/src/editorial-director/` (pure functions + registry)  
**Agent:** evolve `packages/agents/src/editorial-director/` to v3 (`editorial.director.v3`)

### Responsibilities

1. Classify story (`StoryType` + confidence + reason)
2. Select exactly one `EditorialTone`
3. Select exactly one `EditorialStrategy`
4. Choose `primaryDeliveryChannel` + optional `deliveryChannels[]`
5. Emit `layoutBlueprints[]` — one entry per slide/frame per channel plan
6. Write `editorNote` per frame (editorial intent in natural language)

### Non-responsibilities

- Never generate images
- Never write GPT image prompts
- Never select assets (only hints: `useVerifiedAssets`, `visualPriority`)

### Hybrid LLM + code

| Decision | Who decides |
|----------|-------------|
| StoryType, tone, strategy, editorNote | LLM (constrained enums) |
| Allowed templates for StoryType | Code registry |
| Maya on/off defaults per StoryType | Code registry (LLM can override with reason) |
| maxSizePercent, branding palette | Code (hard rules) |
| Channel aspect ratios | Code (`DeliveryChannelProfile`) |
| Template validation | Code post-LLM |

### Maya rules (deterministic defaults)

| StoryType | Maya default |
|-----------|--------------|
| `BREAKING_NEWS`, `MEME`, `DATA_STORY`, `STAT_CARD`, `QUOTE` | off |
| `HOT_TAKE`, `COMMENTARY`, `EXPLAINER`, `REACTION`, `EDITORIAL` | on (PiP / signature / commentator) |
| Others | off unless `presenter_driven` strategy |

When on: journalist (not influencer), max 20%, never dominant.

---

## BlueprintExecutor

**Replaces:** creative decisions in `plan-slide-compositions.ts`

```typescript
function executeLayoutBlueprints(input: {
  layoutBlueprints: LayoutBlueprint[];
  script: SlideScriptContext[];
  selectedAssets: SelectedSlideAssets[];
  presenterDataset: PresenterDatasetContext | null;
  brandSystem: BrandSystem;
}): SlideComposition[];
```

- Maps `template` → `layoutType` + `visualElements` + `presenterStrategy` (from `maya` block)
- No carousel rhythm heuristics — rhythm comes from blueprint
- Derives `slideArtDirections` for backward compat (optional helper)

---

## PromptTranslator

**Replaces:** creative logic in `build-creative-packages.ts` / `buildImagePrompt`

```typescript
function translateBlueprintToPrompt(input: {
  blueprint: LayoutBlueprint;
  slideText: string;
  requiredText: string;
  availableAssets: CreativeReferenceImage[];
  brandSystem: BrandSystem;
  presenterReferences: CreativeReferenceImage[];
}): { prompt: string; negativePrompt: string };
```

Prompt structure (fixed template):

1. Role: execute blueprint — do not invent layout
2. `editorNote` verbatim
3. Blueprint fields: template, composition, dominant/secondary, visual priority
4. Branding block (Box Aberto identity)
5. Maya block (only if `maya.enabled`)
6. Mandatory text
7. Negative prompt from `branding.avoid` + global rules

No `buildEditorialFrameBrief` creative narrative.

---

## Pipeline Integration

### Create (`create-editorial-package.service.ts`)

```
EditorialDirector v3 → EditorialPlanner → (skip ArtDirector or derive slideArtDirections from blueprint)
```

Art Director agent: mark deprecated; `slideArtDirections` generated by `deriveSlideArtDirectionsFromBlueprint()`.

### Compose (`compose-editorial-package.service.ts`)

```
Load layoutBlueprints from package metadata
→ AssetSelector (unchanged, blueprint hints improve scoring later)
→ BlueprintExecutor
→ PromptTranslator → creativePackages
→ CreativePlan (store layoutBlueprints + engineVersion 3.0.0)
```

### Render (`render-editorial-package.service.ts`)

Phase G.1–G.3:

```typescript
const renderable = blueprints.filter(b => b.deliveryChannel === 'instagram');
```

Non-Instagram blueprints: status `PLANNED_NOT_RENDERED` in metadata (not an error).

---

## Visual Identity (always enforced in code)

- Palette: black, gray, white, Box Aberto red (`#E10600`)
- Mood: premium motorsport magazine
- Avoid: Canva, PowerPoint, YouTube thumbnail, banner ads
- Enforced in `BrandingBlueprint` defaults + negative prompts + quality gate

---

## Backward Compatibility

- Packages without `layoutBlueprints`: fallback `StoryType.EXPLAINER` + legacy `planSlideCompositions`
- `EditorialFormat` kept on `EditorialDecision` — mapped from `StoryType` for old consumers
- `editorial.director.v1` remains registered; v3 is opt-in via config `BAOS_EDITORIAL_DIRECTOR_VERSION=v3`

---

## Testing Strategy

1. **Registry tests:** every `StoryType` has allowed templates + default Maya policy
2. **Director tests:** LLM output normalization + template validation (fixture JSON)
3. **Executor tests:** each `LayoutTemplate` produces valid `SlideComposition`
4. **Translator tests:** prompt contains `editorNote`, no creative layout instructions
5. **Channel tests:** each `DeliveryChannel` profile produces valid aspect ratios
6. **Integration:** create → compose stores blueprints; render skips non-Instagram

---

## Future (out of scope G.1–G.3)

- G.4: Quality gate per template (meme vs data vs editorial)
- G.5: Channel render adapters (video, thread text export)
- G.6: Multi-channel render in one package run

---

## Success Criteria

- [ ] A breaking news story → `BREAKING_NEWS` + `photo_hero` template, Maya off
- [ ] A meme-worthy story → `MEME` + `meme` template, Maya off
- [ ] A hot take → `HOT_TAKE` + `commentary`, Maya on ≤20%
- [ ] Package metadata includes `deliveryChannels: ['instagram', 'x']` with correct aspect per channel
- [ ] Compose produces prompts that cite blueprint fields, not heuristic layout
- [ ] Render completes for Instagram; X/TikTok blueprints stored as planned-not-rendered
