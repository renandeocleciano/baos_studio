# Scripts

| Script       | Command                     | Description                           |
| ------------ | --------------------------- | ------------------------------------- |
| Dev setup    | `bash scripts/dev-setup.sh` | Install, Docker, migrate, build       |
| Smoke health | `pnpm smoke:health`         | `GET /health` must return db+redis up |

Add new cross-workspace scripts here — not inside `apps/`.
