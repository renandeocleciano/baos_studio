# 09 — Convenções

Convenções de código, naming, estrutura, schemas, logs, erros e dados para o BAOS Studio.

---

## 1. Convenções gerais

| Aspecto          | Convenção                                                    |
| ---------------- | ------------------------------------------------------------ |
| Linguagem        | TypeScript strict mode                                       |
| Runtime          | Node.js 20 LTS                                               |
| Formatação       | Prettier (default config)                                    |
| Lint             | ESLint + `@typescript-eslint`                                |
| Commits          | Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`) |
| Branch naming    | `feat/`, `fix/`, `docs/`, `refactor/` + kebab-case           |
| Idioma do código | Inglês (variáveis, funções, classes, comments)               |
| Idioma de docs   | Português (docs de produto), Inglês (código e API)           |

**Justificativa:** Consistência reduz friction em code review e onboarding. Código em inglês é padrão industry para colaboração e libs.

---

## 2. Naming conventions

### 2.1 Arquivos e diretórios

| Tipo           | Convenção                 | Exemplo                            |
| -------------- | ------------------------- | ---------------------------------- |
| Diretórios     | kebab-case                | `domain-config/`                   |
| NestJS modules | `{context}.module.ts`     | `editorial.module.ts`              |
| Controllers    | `{context}.controller.ts` | `editorial.controller.ts`          |
| Handlers       | `{action}.handler.ts`     | `create-draft.handler.ts`          |
| Entities       | `{name}.entity.ts`        | `content-draft.entity.ts`          |
| DTOs           | `{action}.dto.ts`         | `create-draft.dto.ts`              |
| Repositories   | `{entity}.repository.ts`  | `draft.repository.ts`              |
| Mappers        | `{entity}.mapper.ts`      | `draft.mapper.ts`                  |
| Events         | `{name}.event.ts`         | `draft-approved.event.ts`          |
| Listeners      | `on-{event}.listener.ts`  | `on-raw-item-ingested.listener.ts` |
| Workers        | `{name}.consumer.ts`      | `collect.consumer.ts`              |
| Tests          | `{name}.spec.ts`          | `create-draft.handler.spec.ts`     |
| Config YAML    | kebab-case                | `domain-profile.yaml`              |

### 2.2 Código TypeScript

| Tipo        | Convenção                 | Exemplo                   |
| ----------- | ------------------------- | ------------------------- |
| Classes     | PascalCase                | `ContentDraft`            |
| Interfaces  | PascalCase (sem prefix I) | `DraftRepository`         |
| Types       | PascalCase                | `DraftStatus`             |
| Enums       | PascalCase members        | `DraftStatus.Approved`    |
| Functions   | camelCase                 | `createDraft()`           |
| Variables   | camelCase                 | `draftId`                 |
| Constants   | UPPER_SNAKE_CASE          | `MAX_RETRY_ATTEMPTS`      |
| Branded IDs | PascalCase + Id suffix    | `OrganizationId`, `RunId` |
| Agent IDs   | dot-notation lowercase    | `editorial.writer.v1`     |
| Event types | dot-notation              | `raw-item.ingested`       |
| Error codes | UPPER_SNAKE_CASE          | `DRAFT_NOT_FOUND`         |
| Queue names | lowercase                 | `workflow`, `collect`     |
| DB tables   | snake_case plural         | `content_drafts`          |
| DB columns  | snake_case                | `organization_id`         |
| API paths   | kebab-case plural         | `/editorial/drafts`       |
| Env vars    | UPPER_SNAKE_CASE prefixed | `BAOS_DATABASE_URL`       |

**Justificativa:** Convenções explícitas evitam bikeshedding. Branded IDs previnem mix de UUIDs incompatíveis.

---

## 3. Branded types (IDs)

```typescript
// Conceitual
type OrganizationId = string & { readonly brand: unique symbol };
type RunId = string & { readonly brand: unique symbol };
type DraftId = string & { readonly brand: unique symbol };
type EntityId = string & { readonly brand: unique symbol };
```

**Regra:** nunca passar `string` raw onde ID tipado é esperado.

**Justificativa:** Type safety em IDs previne bugs como passar `draftId` onde `runId` é esperado.

---

## 4. Estrutura de módulo NestJS

Ordem de imports em arquivos:

```typescript
// 1. Node/external packages
// 2. @baos/* packages
// 3. Other modules (public interfaces only)
// 4. Same module (relative imports)
```

Ordem de members em classes:

```typescript
// 1. Private readonly dependencies (constructor injection)
// 2. Public methods
// 3. Private methods
```

**Justificativa:** Ordem consistente facilita navegação e review.

---

## 5. DTOs e validação

### 5.1 Input DTOs

- Usar `class-validator` decorators
- Suffix: `{Action}Dto` (input) ou `{Entity}ResponseDto` (output)
- Validar no controller via `ValidationPipe` global

```typescript
// Conceitual
class CreateDraftDto {
  @IsUUID()
  briefId: string;

  @IsString()
  @MaxLength(200)
  title: string;

  @IsEnum(DraftStatus)
  @IsOptional()
  status?: DraftStatus;
}
```

### 5.2 Output DTOs

- Nunca expor entities de domínio ou models Prisma diretamente
- Mapper converte domain → response DTO

**Justificativa:** Validation at boundary (controller) fail fast. Response DTOs desacoplam API de schema interno.

---

## 6. Error handling

### 6.1 Error hierarchy

```
BaosError (base)
├── NotFoundError          (404)
├── ValidationError        (400)
├── AuthorizationError     (403)
├── AuthenticationError    (401)
├── ConflictError          (409)
├── QuotaExceededError     (429)
├── ExternalServiceError   (502)
└── WorkflowError          (500, with runId context)
```

### 6.2 Error response format

```json
{
  "code": "DRAFT_NOT_FOUND",
  "message": "Content draft with id {draftId} not found",
  "details": { "draftId": "uuid" },
  "runId": "uuid"
}
```

### 6.3 Regras

| Regra                 | Descrição                                       |
| --------------------- | ----------------------------------------------- |
| Domain errors         | Throw typed BaosError subclasses                |
| Infrastructure errors | Wrap in ExternalServiceError                    |
| Never catch silently  | Log + re-throw or handle explicitly             |
| Workflow errors       | Always include runId in context                 |
| LLM errors            | Wrap in ExternalServiceError with provider info |

**Justificativa:** Error hierarchy tipada permite handling consistente no exception filter global. runId em workflow errors é essencial para debug.

---

## 7. Logging

### 7.1 Formato

Structured JSON via `pino`:

```json
{
  "level": "info",
  "time": "2026-06-28T10:00:00.000Z",
  "msg": "Draft created",
  "organizationId": "uuid",
  "runId": "uuid",
  "traceId": "uuid",
  "draftId": "uuid",
  "agentId": "editorial.writer.v1",
  "durationMs": 1234
}
```

### 7.2 Níveis

| Level   | Quando                                         |
| ------- | ---------------------------------------------- |
| `error` | Falha não-recuperável, data loss risk          |
| `warn`  | Degradation, retry, quota approaching          |
| `info`  | Business events (draft created, published)     |
| `debug` | Step execution details, LLM prompts (dev only) |
| `trace` | Full payloads (dev only, never prod)           |

### 7.3 Regras

- **Nunca logar:** API keys, tokens, passwords, full LLM prompts em prod
- **Sempre incluir:** organizationId, traceId; runId se em workflow
- **Prompt logging:** apenas hash do prompt em prod (`promptHash: sha256`)

**Justificativa:** Structured logs são queryáveis. Prompt hash permite correlacionar sem expor IP do tenant.

---

## 8. Database conventions

### 8.1 Schema

| Convenção   | Exemplo                             |
| ----------- | ----------------------------------- |
| Tabelas     | snake_case, plural                  | `content_drafts`                |
| PK          | `id UUID DEFAULT gen_random_uuid()` |                                 |
| FK          | `{referenced_table_singular}_id`    | `organization_id`               |
| Timestamps  | `created_at`, `updated_at` (auto)   |                                 |
| Soft delete | `deleted_at` (nullable)             | onde aplicável                  |
| Tenant      | `organization_id UUID NOT NULL`     | toda tabela de negócio          |
| JSONB       | snake_case keys                     | `raw_metadata`                  |
| Enums       | Postgres enum ou string check       | prefer string + app validation  |
| Indexes     | `idx_{table}_{columns}`             | `idx_content_drafts_org_status` |

### 8.2 Migrations

- Prisma migrate para DDL
- Naming: `{timestamp}_{description}` (Prisma default)
- Nunca editar migration aplicada — criar nova
- Seed data separado de migrations

**Justificativa:** Convenções de schema consistentes facilitam queries ad-hoc e onboarding.

---

## 9. API conventions

### 9.1 HTTP methods

| Method | Uso                     |
| ------ | ----------------------- |
| GET    | Query (idempotente)     |
| POST   | Create, trigger, action |
| PATCH  | Partial update          |
| PUT    | Full replace (raro)     |
| DELETE | Soft delete preferred   |

### 9.2 Status codes

| Code | Uso                                            |
| ---- | ---------------------------------------------- |
| 200  | Success (GET, PATCH)                           |
| 201  | Created (POST)                                 |
| 202  | Accepted (async trigger, job enqueued)         |
| 400  | Validation error                               |
| 401  | Not authenticated                              |
| 403  | Not authorized                                 |
| 404  | Not found                                      |
| 409  | Conflict (duplicate, invalid state transition) |
| 429  | Quota exceeded                                 |
| 500  | Internal error                                 |
| 502  | External service failure                       |

### 9.3 Pagination

```
GET /editorial/drafts?page=1&limit=20&sort=-createdAt&status=in_review
```

Response:

```json
{
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

**Justificativa:** Pagination cursor-based considerada para Fase 2 se performance exigir. Offset suficiente para Fase 1.

---

## 10. Event conventions

### 10.1 Naming

Formato: `{domain}.{action}` em lowercase dot-notation.

| Event                      | Payload keys                                         |
| -------------------------- | ---------------------------------------------------- |
| `raw-item.ingested`        | rawItemId, sourceId, organizationId                  |
| `entity.extracted`         | entityId, rawItemId, organizationId                  |
| `draft.created`            | draftId, briefId, organizationId                     |
| `draft.approved`           | draftId, approvedBy, organizationId                  |
| `artifact.rendered`        | artifactId, draftId, type, organizationId            |
| `publication.completed`    | publicationId, channelId, externalId, organizationId |
| `metrics.collected`        | publicationId, snapshotId, organizationId            |
| `learning.signal-received` | signalId, topicId, score, organizationId             |

### 10.2 Event envelope

```typescript
interface DomainEventEnvelope {
  eventId: string; // UUID, idempotency
  eventType: string;
  organizationId: OrganizationId;
  occurredAt: string; // ISO 8601
  payload: Record<string, unknown>;
  metadata: {
    traceId: string;
    runId?: RunId;
    causationId?: string; // eventId that caused this
  };
}
```

**Justificativa:** Envelope consistente permite event store futuro e tracing causal.

---

## 11. Agent conventions

| Aspecto          | Convenção                                                   |
| ---------------- | ----------------------------------------------------------- |
| Agent ID format  | `{capability}.{function}.v{major}`                          |
| Prompt ID        | Same as agent ID (default)                                  |
| Input schema ID  | `{agentId}.input`                                           |
| Output schema ID | `{agentId}.output`                                          |
| Version bump     | Major: breaking schema change. Minor: prompt improvement    |
| Deprecation      | Mark deprecated, set `deprecatedBy`, 30-day minimum coexist |

**Justificativa:** IDs previsíveis facilitam registry lookup e documentação autogerada.

---

## 12. Workflow conventions

| Aspecto       | Convenção                          |
| ------------- | ---------------------------------- |
| Workflow ID   | kebab-case                         | `breaking-news-short-form` |
| Step ID       | kebab-case, unique within workflow | `generate-draft`           |
| Variable refs | `{{steps.step-id.output.field}}`   |                            |
| Param refs    | `{{workflow.params.field}}`        |                            |
| Config refs   | `{{config.field}}`                 | DomainProfile snapshot     |

**Justificativa:** Template syntax consistente para variable resolution no Workflow Engine.

---

## 13. Config conventions

| Aspecto           | Convenção                                |
| ----------------- | ---------------------------------------- |
| Env vars          | Prefix `BAOS_`                           | `BAOS_DATABASE_URL` |
| Tenant configs    | YAML em `configs/tenants/{tenant-slug}/` |                     |
| Tenant slug       | kebab-case                               | `box-aberto`        |
| Secrets           | Never in YAML configs — env vars only    |                     |
| Config validation | Zod schema on import                     | fail on boot        |

**Justificativa:** Prefix `BAOS_` evita collision com env vars de sistema. Secrets fora de YAML previne leak em Git.

---

## 14. Testing conventions

| Tipo        | Localização         | Naming                         |
| ----------- | ------------------- | ------------------------------ |
| Unit        | Adjacente ao source | `{name}.spec.ts`               |
| Integration | `test/integration/` | `{module}.integration.spec.ts` |
| E2E         | `test/e2e/`         | `{flow}.e2e.spec.ts`           |
| Agent eval  | `test/eval/`        | `{agent-id}.eval.spec.ts`      |

**Regras:**

- Unit tests: mock infra, test domain logic
- Integration tests: real DB (test container), mock external APIs
- E2E: full pipeline com mock LLM
- Coverage target: 80% domain + application layers (Fase 1)

**Justificativa:** Test pyramid — maioria unit, integration para boundaries, E2E para flows críticos.

---

## 15. Git conventions

### 15.1 Conventional Commits

```
feat(editorial): add draft approval workflow
fix(publishing): prevent duplicate Instagram posts
docs(architecture): add agent catalog
refactor(knowledge): extract entity resolver
```

### 15.2 PR guidelines

- 1 PR = 1 concern (feature, fix, or refactor)
- Max ~400 lines changed (guideline, not hard limit)
- Must pass lint + tests
- Architecture changes require ADR reference

**Justificativa:** Conventional commits habilitam changelog automático e semantic release futuro.
