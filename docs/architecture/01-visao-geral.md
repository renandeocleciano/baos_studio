# 01 — Visão Geral

## 1. O que é o BAOS Studio

BAOS Studio é uma plataforma de **operação editorial autônoma** projetada para empresas de mídia. A plataforma orquestra um conjunto de capacidades especializadas — coleta, organização de conhecimento, detecção de tendências, produção editorial, geração de assets visuais, publicação e aprendizado — operando como departamentos digitais configuráveis.

**Justificativa:** Posicionar o produto como plataforma operacional (não CMS, não ferramenta de automação isolada) permite evolução para SaaS multi-tenant com valor recorrente e diferenciação clara no mercado.

---

## 2. Problema que resolve

Empresas de mídia enfrentam:

- Volume crescente de fontes e formatos
- Pressão por velocidade de publicação
- Fragmentação de ferramentas (coleta, redação, design, publicação, analytics)
- Dificuldade de capturar e reutilizar conhecimento histórico
- Impossibilidade de escalar operação editorial sem escalar headcount proporcionalmente

BAOS Studio unifica essas capacidades em um pipeline configurável, auditável e extensível.

**Justificativa:** Unificação reduz custo operacional, aumenta consistência editorial e cria loop de aprendizado fechado — requisitos que ferramentas pontuais não atendem.

---

## 3. O que NÃO é

| Não é                        | Por quê                                                         |
| ---------------------------- | --------------------------------------------------------------- |
| CMS tradicional              | BAOS produz e publica; não gerencia site como produto principal |
| Ferramenta de nicho F1       | Box Aberto é tenant de validação, não define o produto          |
| Framework agentic genérico   | Agentes são executores dentro de pipelines determinísticos      |
| Substituto de redação humana | Human-in-the-loop é constraint arquitetural, não opcional       |

---

## 4. Stakeholders

| Stakeholder                   | Interesse                                        |
| ----------------------------- | ------------------------------------------------ |
| **Operador editorial**        | Aprovar pautas, revisar drafts, publicar         |
| **Administrador do tenant**   | Configurar fontes, canais, políticas, templates  |
| **Platform admin (BAOS)**     | Gerenciar tenants, quotas, observabilidade       |
| **Sistema (agentes/workers)** | Executar workflows, produzir artifacts, publicar |
| **Auditor/compliance**        | Rastrear decisões, fontes, aprovações            |

---

## 5. Capacidades da plataforma

| #   | Capacidade               | Descrição                                  |
| --- | ------------------------ | ------------------------------------------ |
| 1   | Coletar informações      | Ingestão de RSS, APIs, feeds, input manual |
| 2   | Organizar conhecimento   | Entidades, fatos, relações históricas      |
| 3   | Relacionar fatos         | Grafo de conhecimento por tenant           |
| 4   | Encontrar tendências     | Scoring de relevância e oportunidade       |
| 5   | Decidir conteúdo         | Priorização e seleção de pautas            |
| 6   | Produzir imagens         | Geração e composição visual                |
| 7   | Produzir carrosséis      | Templates multi-slide                      |
| 8   | Produzir vídeos          | Fase futura; pipeline extensível           |
| 9   | Publicar automaticamente | Distribuição multi-canal com gates         |
| 10  | Aprender com resultados  | Feedback loop analytics → editorial        |

**Justificativa:** Capacidades numeradas servem como checklist de evolução por fase, evitando scope creep prematuro (vídeo = Fase 3).

---

## 6. Modelo de negócio futuro

```
BAOS Studio (plataforma SaaS)
    ├── Tenant A (Box Aberto — mídia motorsport)
    ├── Tenant B (ex.: mídia tech)
    └── Tenant N (qualquer nicho via DomainProfile)
```

Cada tenant possui isolamento lógico de dados, configuração, quotas e políticas.

**Justificativa:** SaaS multi-tenant exige decisões estruturais desde o schema v1 (row-level isolation + RLS). Retrofit de multi-tenancy é ordens de magnitude mais caro.

---

## 7. Stack tecnológica

| Camada              | Tecnologia                      | Papel                                            |
| ------------------- | ------------------------------- | ------------------------------------------------ |
| Runtime             | Node.js 20 LTS                  | Ecossistema maduro, async I/O, TypeScript nativo |
| Framework           | NestJS                          | Modularidade, DI, boundaries explícitos          |
| Linguagem           | TypeScript                      | Type safety, contratos, tooling                  |
| Banco               | PostgreSQL 16                   | ACID, JSONB, extensões (pgvector, full-text)     |
| ORM                 | Prisma                          | Produtividade, migrations, type-safe queries     |
| Filas               | BullMQ + Redis                  | Job processing, retries, scheduling              |
| Workflow peripheral | n8n (local)                     | Integrações ad-hoc e conectores externos         |
| Storage             | Abstração (local → S3/R2)       | Artifacts e mídia                                |
| IA                  | OpenAI, Claude, Gemini          | Via LLM Gateway abstrato                         |
| Observabilidade     | OpenTelemetry + structured logs | Tracing end-to-end                               |

**Justificativa por escolha:**

- **NestJS sobre Express puro:** boundaries de módulo, injeção de dependência e convenções escalam melhor para times e longevidade.
- **PostgreSQL sobre MongoDB:** relações, ACID e extensões atendem knowledge graph e multi-tenancy com RLS.
- **Prisma sobre TypeORM:** DX superior; limitações mitigadas com raw SQL para queries complexas.
- **BullMQ sobre n8n como core:** workflows versionáveis em Git, testáveis, multi-tenant-safe.

---

## 8. Fases de evolução

### Fase 0 — Foundation (4–6 semanas)

- Scaffold monorepo, tenant model, DomainProfile
- LLM Gateway (1 provider, extensível)
- Workflow engine linear
- Collector + Knowledge básico
- Storage abstraction (local)

**Critério de saída:** ingestão → entidade → workflow executado com audit trail.

### Fase 1 — Editorial Loop (Box Aberto)

- Trend scoring
- Editorial draft + approval gate
- Art: imagem estática (1 template)
- Publishing: 1 canal
- Métricas básicas

**Critério de saída:** conteúdo publicado end-to-end com aprovação humana.

### Fase 2 — SaaS Readiness

- Admin multi-tenant
- Carrosséis, múltiplos canais
- Prompt registry, model routing
- pgvector semantic search
- n8n para integrações periféricas

### Fase 3 — Video + Learning Loop

- Pipeline de vídeo (workers dedicados)
- Feedback automático analytics → editorial

**Justificativa:** Fases com critérios de saída evitam construir capacidades sem validação do loop anterior.

---

## 9. Restrições arquiteturais (non-negotiable)

1. **Nenhuma regra de nicho em código de domínio**
2. **`tenant_id` em toda entidade de negócio**
3. **Approval gate configurável antes de publicação**
4. **Audit trail imutável por Run**
5. **LLM sempre via Gateway — nunca provider direto**
6. **Storage via abstraction — nunca path hardcoded**
7. **Agentes com schema de entrada/saída versionado**

---

## 10. Métricas de sucesso (Box Aberto)

| Métrica                                 | Meta Fase 1                |
| --------------------------------------- | -------------------------- |
| Tempo coleta → draft                    | < 15 min                   |
| Taxa de aprovação humana                | > 60% dos drafts sugeridos |
| Publicações/semana automatizadas        | ≥ 5 com 1 operador         |
| Custo LLM/publicação                    | Baseline documentado       |
| Zero publicações sem source attribution | 100%                       |

**Justificativa:** Métricas quantificáveis validam se a arquitetura suporta o caso de uso real antes de escalar para SaaS.
