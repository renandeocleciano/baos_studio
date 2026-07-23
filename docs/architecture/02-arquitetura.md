# 02 — Arquitetura

## 1. Estilo arquitetural

**Modular Monolith** com workers assíncronos.

**Justificativa:**

- Time inicial pequeno; microservices prematuros aumentam custo operacional (deploy, observabilidade, contratos distribuídos) sem benefício proporcional.
- Boundaries de módulo NestJS permitem extração futura para serviços quando houver evidência de necessidade (escala, team topology, SLAs divergentes).
- Workers separados do API process permitem escalar compute de IA/art independently.

**Alternativa rejeitada:** Microservices desde o início — complexidade operacional desproporcional para 1 tenant de validação.

**Alternativa rejeitada:** Serverless puro — cold starts prejudicam pipelines longos de IA; controle de estado de workflow é mais difícil.

---

## 2. Diagrama C4 — Contexto (Level 1)

```mermaid
C4Context
    title BAOS Studio — System Context

    Person(editor, "Operador Editorial", "Aprova pautas e publicações")
    Person(admin, "Admin Tenant", "Configura fontes, canais, políticas")
    Person(platform, "Platform Admin", "Gerencia tenants e quotas")

    System(baos, "BAOS Studio", "Plataforma de operação editorial autônoma")

    System_Ext(openai, "OpenAI", "LLM provider")
    System_Ext(anthropic, "Anthropic", "LLM provider")
    System_Ext(google, "Google AI", "LLM provider")
    System_Ext(social, "Redes Sociais / CMS", "Canais de publicação")
    System_Ext(sources, "Fontes externas", "RSS, APIs, feeds")
    System_Ext(n8n, "n8n", "Integrações periféricas")

    Rel(editor, baos, "Revisa e aprova")
    Rel(admin, baos, "Configura tenant")
    Rel(platform, baos, "Administra plataforma")
    Rel(baos, openai, "Gera conteúdo via Gateway")
    Rel(baos, anthropic, "Gera conteúdo via Gateway")
    Rel(baos, google, "Gera conteúdo via Gateway")
    Rel(baos, social, "Publica artifacts")
    Rel(sources, baos, "Fornece raw data")
    Rel(n8n, baos, "Webhooks de integração")
    Rel(baos, n8n, "Dispara flows periféricos")
```

---

## 3. Diagrama C4 — Containers (Level 2)

```mermaid
C4Container
    title BAOS Studio — Containers

    Person(user, "Usuário")

    Container_Boundary(baos, "BAOS Studio") {
        Container(api, "API Server", "NestJS", "REST/GraphQL, auth, config, approvals")
        Container(workers, "Worker Pool", "NestJS + BullMQ", "Executa steps de workflow e agentes")
        Container(scheduler, "Scheduler", "BullMQ repeatable jobs", "Coleta periódica, publicações agendadas")
        ContainerDb(pg, "PostgreSQL", "Estado, config, knowledge, audit")
        ContainerDb(redis, "Redis", "Filas, cache, locks")
        ContainerDb(storage, "Object Storage", "Local/S3/R2", "Artifacts e mídia")
    }

    Rel(user, api, "HTTPS")
    Rel(api, pg, "Prisma")
    Rel(api, redis, "Enqueue jobs")
    Rel(workers, redis, "Consume jobs")
    Rel(workers, pg, "Read/write state")
    Rel(workers, storage, "Read/write artifacts")
    Rel(scheduler, redis, "Schedule jobs")
```

**Justificativa da separação API / Workers:**

- API responde rápido; workers executam tarefas longas (LLM, render, publish).
- Workers escalam horizontalmente independentemente da API.
- Falha em worker não derruba API.

---

## 4. Camadas lógicas

```
┌─────────────────────────────────────────────────────────┐
│  Presentation Layer                                      │
│  REST API · Webhooks · (futuro) Admin UI                │
├─────────────────────────────────────────────────────────┤
│  Application Layer                                       │
│  Use Cases · Command/Query Handlers · DTOs              │
├─────────────────────────────────────────────────────────┤
│  Domain Layer                                            │
│  Entities · Value Objects · Domain Events · Policies    │
├─────────────────────────────────────────────────────────┤
│  Infrastructure Layer                                    │
│  Prisma · BullMQ · LLM Gateway · Storage · External APIs│
└─────────────────────────────────────────────────────────┘
```

**Justificativa:** Clean Architecture dentro de cada bounded context garante que regras de negócio não dependam de Prisma, HTTP ou OpenAI — facilitando testes e extração futura.

**Regra:** dependências apontam sempre para dentro (infra → domain, nunca o contrário).

---

## 5. Deployment model

### Desenvolvimento (local)

```
docker-compose:
  - postgres
  - redis
  - (opcional) n8n

apps/api        → localhost:3000
apps/workers    → processo separado, mesma codebase
storage         → ./data/storage (local filesystem)
```

### Produção (Fase 1–2)

```
┌──────────────┐     ┌──────────────┐
│  API (x1-2)  │     │ Workers (xN) │
└──────┬───────┘     └──────┬───────┘
       │                    │
       └────────┬───────────┘
                │
    ┌───────────┼───────────┐
    │           │           │
 PostgreSQL   Redis    Object Storage
 (managed)   (managed)  (S3/R2 + CDN)
```

**Justificativa:** Infra mínima gerenciada reduz overhead operacional. Workers N escala com carga de IA/render.

### Produção (Fase 3+)

- Workers especializados por capability (art, video) em pools separados
- Read replicas PostgreSQL se queries de analytics competirem com writes
- CDN na frente de object storage

---

## 6. Multi-tenancy

### Estratégia: Row-Level Isolation

Toda tabela de negócio possui `organization_id` (tenant). Queries sempre filtradas por tenant do contexto autenticado.

### Defense in depth: PostgreSQL RLS

```sql
-- Política exemplificativa (implementação futura)
ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON artifacts
  USING (organization_id = current_setting('app.current_org_id')::uuid);
```

**Justificativa:**

- Row-level é padrão SaaS B2B; schema-per-tenant ou DB-per-tenant só para enterprise/compliance específico.
- RLS protege contra bugs de aplicação que omitam filtro de tenant.

### Isolamento de configuração

| Recurso           | Escopo                                       |
| ----------------- | -------------------------------------------- |
| DomainProfile     | Por tenant                                   |
| Prompts           | Por tenant (override) + platform defaults    |
| Templates visuais | Por tenant                                   |
| Workflows         | Por tenant (customização) + platform library |
| Quotas LLM        | Por tenant                                   |

---

## 7. Segurança

| Aspecto       | Abordagem                                 | Justificativa                         |
| ------------- | ----------------------------------------- | ------------------------------------- |
| Autenticação  | JWT + refresh tokens (Fase 1); SSO futuro | Padrão industry, stateless API        |
| Autorização   | RBAC por tenant (admin, editor, viewer)   | Separação operacional vs configuração |
| Secrets       | Env vars + vault futuro                   | Nunca em código ou DomainProfile      |
| API keys LLM  | Server-side only, via Gateway             | Previne exposição client-side         |
| Audit         | RunEvents imutáveis                       | Compliance e debug                    |
| Rate limiting | Por tenant na API                         | Proteção contra abuse                 |

---

## 8. Observabilidade

```
Request/Job → Trace ID (OpenTelemetry)
           → Structured JSON logs (pino)
           → Metrics (Prometheus-compatible)
           → Run audit trail (PostgreSQL)
```

**Correlação end-to-end:** todo Job herda `run_id` + `trace_id`. Logs, traces e RunEvents compartilham esses identificadores.

**Justificativa:** Pipelines multi-step com LLM são difíceis de debugar sem correlação. Investimento cedo evita caixa preta operacional.

---

## 9. Resiliência

| Mecanismo            | Onde             | Justificativa                      |
| -------------------- | ---------------- | ---------------------------------- |
| Retry com backoff    | BullMQ jobs      | LLM e APIs externas são flaky      |
| Idempotency keys     | Publish, Collect | Retries seguros                    |
| Dead letter queue    | BullMQ           | Jobs falhos isolados para inspeção |
| Circuit breaker      | LLM Gateway      | Provider down não cascateia        |
| Graceful degradation | Trend (sem LLM)  | Scoring heurístico fallback        |
| Checkpoint por step  | Workflow engine  | Resume de Run interrompida         |

---

## 10. Extensibilidade

A plataforma é extensível em três eixos:

1. **Configuração:** DomainProfile, templates, prompts — sem deploy
2. **Agentes:** Registrar novo agent no AgentRegistry — deploy necessário
3. **Integrações:** n8n webhooks ou adapter NestJS — deploy necessário

**Justificativa:** Separar extensão por configuração (rápida, operador) vs código (controlada, dev) evita que customização quebre estabilidade.

---

## 11. Limites explícitos (scope boundaries)

| Dentro do escopo              | Fora do escopo (Fase 0–2)    |
| ----------------------------- | ---------------------------- |
| Pipeline editorial            | Hosting de site/CMS completo |
| Publicação em canais          | CRM, email marketing         |
| Knowledge graph tenant-scoped | Knowledge cross-tenant       |
| Geração de mídia              | Edição de vídeo profissional |
| Analytics de publicação       | BI enterprise                |

**Justificativa:** Limites explícitos previnem scope creep e mantêm foco no loop editorial.
