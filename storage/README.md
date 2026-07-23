# Local object storage (development only)

Runtime blobs are written under `storage/` when using the local storage driver.

- **Production** uses S3/R2 — this directory is not used.
- **Git** ignores generated runtime media — never commit blobs.

## Layout

### Editorial assets

```
storage/data/{organizationId}/artifacts/{images|carousels|videos}/
```

### Presenter visual memory (runtime)

Official presenter identity references live in `configs/organizations/.../presenters/`.
Runtime visual memory is written under:

```
storage/organizations/{org-slug}/presenters/{presenter-id}/memory/
  generated/   # AI outputs (gitignored)
  approved/    # human-approved memory (gitignored)
  rejected/    # rejected outputs (gitignored)
  cache/       # transient cache (gitignored)
  metadata/    # JSON sidecars for memory entries
```

Set in `.env`:

```
BAOS_STORAGE_ROOT=./storage
BAOS_WORKSPACE_ROOT=.
```
