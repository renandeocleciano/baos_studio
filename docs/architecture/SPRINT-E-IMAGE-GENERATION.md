# Sprint E — Creative Image Generation v1

## Scope delivered

- Agent `creative.image-generator.v1` (`packages/agents/src/image-generator/`)
- Image provider abstraction `@baos/image-gateway` (STUB + OpenAI via ENV)
- Persistence model `EditorialPackageAsset` (Prisma + domain types)
- Local storage: `storage/generated/editorial-packages/{packageId}/slides/{slideIndex}.png`
- API:
  - `POST /api/v1/editorial/packages/:id/render`
  - `GET /api/v1/editorial/packages/:id/assets`

## Configuration

| ENV | Default | Purpose |
|-----|---------|---------|
| `BAOS_IMAGE_PROVIDER` | `OPENAI` | `OPENAI` for real images; `STUB` is disabled and fails explicitly |
| `BAOS_IMAGE_MODEL` | `gpt-image-1` | `gpt-image-1`, `gpt-image-1.5`, or `dall-e-3` |
| `OPENAI_API_KEY` | — | Required when provider is `OPENAI` |
| `BAOS_STORAGE_ROOT` | `../../storage` | Image output root |

## Validation gates

Images are only marked `GENERATED` after:

1. Provider response resolved (base64 decode or URL download)
2. Magic bytes check (`PNG` / `JPEG`)
3. Minimum file size (10 KB)
4. Real dimensions via `image-size` (minimum 256×256)

Invalid images produce `FAILED` with `validationError` in metadata. Placeholder/stub providers never succeed silently.

1. Package must be `completed` with art directions before render
2. One image attempt per slide
3. Per-slide failure does not abort other slides (`partial` status)
4. Prompt, provider, slideIndex, status persisted per asset
5. No publishing workflow touched

## Usage

```bash
# After creating a package
POST /api/v1/editorial/packages/{packageId}/render

# List generated assets
GET /api/v1/editorial/packages/{packageId}/assets
```
