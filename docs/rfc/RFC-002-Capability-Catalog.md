# RFC-002 — Capability Catalog

| Campo | Valor |
|---|---|
| **Status** | Accepted |
| **Versão** | 1.0.0 |
| **Data** | 2026-06-28 |
| **Autores** | BAOS Studio — Architecture & Product |
| **Audiência** | Arquitetos, product engineers, workflow designers, desenvolvedores |
| **Relacionado** | [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md), [07 — Agentes](../architecture/07-agentes.md), [PRD-004A Architecture Review](../architecture/PRD-004A-architecture-review.md) |

---

## Resumo

Este documento cataloga **todas as capacidades atômicas** da plataforma BAOS Studio.

Uma **capability** é a menor unidade reutilizável de comportamento. Possui contrato de entrada e saída, pode ser invocada por múltiplos agentes e compõe qualquer workflow futuro.

**Agentes não são funcionalidades.** Agentes são **composições nomeadas** de uma ou mais capabilities, com policy, prompt e metadata específicos.

```
Workflow
  └── Step (agent)
        └── Capability A → Capability B → Capability C
```

**Regra de composição:** Nenhum workflow futuro deve introduzir comportamento que não exista neste catálogo. Novo comportamento = nova capability registrada aqui primeiro.

---

## Convenções

### Identificador

Formato: `{plane}.{nome}` — ex: `knowledge.extract`, `editorial.plan-brief`

### Provider

| Provider | Significado |
|---|---|
| **heuristic** | Lógica determinística, sem LLM |
| **llm** | Modelo de linguagem via LLM Gateway |
| **hybrid** | Heurística + LLM em sequência ou confirmação |
| **platform** | Infraestrutura interna (DB, fila, storage) |
| **external** | API de terceiros (redes sociais, CDN, analytics) |

### Status de implementação

| Status | Significado |
|---|---|
| ✅ | Implementado |
| 🟡 | Fundação criada, lógica pendente |
| ⬜ | Planejado |

### Custo e latência

Valores são **ordens de magnitude esperadas** para referência de design de workflow — não SLAs contratuais.

| Classe de custo | Faixa USD/execução |
|---|---|
| **free** | $0 |
| **low** | < $0.01 |
| **medium** | $0.01 – $0.10 |
| **high** | $0.10 – $1.00 |
| **variable** | Depende de input (páginas, tokens, pixels) |

| Classe de latência | Faixa |
|---|---|
| **instant** | < 100 ms |
| **fast** | 100 ms – 2 s |
| **moderate** | 2 s – 30 s |
| **slow** | 30 s – 5 min |
| **batch** | > 5 min |

---

## Mapa de Planes

```mermaid
flowchart TB
    subgraph ORG["Organization Plane"]
        O1[org.resolve]
        O2[domain-profile.load]
        O3[persona.resolve]
    end

    subgraph KNO["Knowledge Plane"]
        K1[collect.*]
        K2[knowledge.*]
        K3[identity.*]
        K4[context.build]
    end

    subgraph EXE["Execution Plane"]
        E1[execution.*]
        E2[workflow.*]
        E3[agent.runtime-execute]
    end

    subgraph INT["Intelligence Plane"]
        I1[intelligence.*]
    end

    subgraph EDI["Editorial Plane"]
        ED1[editorial.*]
    end

    subgraph CRE["Creative Plane"]
        C1[creative.*]
    end

    subgraph DIS["Distribution Plane"]
        D1[distribution.*]
    end

    subgraph LRN["Learning Plane"]
        L1[learning.*]
    end

    ORG --> KNO
    KNO --> INT
    INT --> EDI
    EDI --> CRE
    CRE --> DIS
    DIS --> LRN
    LRN -.-> INT
    LRN -.-> EDI
    EXE --> KNO & INT & EDI & CRE & DIS & LRN
```

---

## Índice de Capabilities

| Plane | Qtd | IDs |
|---|---|---|
| [Organization](#1-organization-plane) | 10 | `org.*`, `domain-profile.*`, `brand.*`, `persona.*`, `quota.*`, `iam.*` |
| [Knowledge](#2-knowledge-plane) | 18 | `collect.*`, `knowledge.*`, `identity.*`, `context.*` |
| [Execution](#3-execution-plane) | 9 | `execution.*`, `workflow.*`, `agent.*`, `queue.*` |
| [Intelligence](#4-intelligence-plane) | 7 | `intelligence.*` |
| [Editorial](#5-editorial-plane) | 9 | `editorial.*` |
| [Creative](#6-creative-plane) | 8 | `creative.*` |
| [Distribution](#7-distribution-plane) | 7 | `distribution.*` |
| [Learning](#8-learning-plane) | 7 | `learning.*` |

**Total: 75 capabilities**

---

## 1. Organization Plane

Responsável por **quem opera**, **como está configurado** e **quais limites existem**. Toda execução começa com resolução de contexto organizacional.

Capabilities deste plane são predominantemente **heurísticas** e de **latência instant/fast**. Não utilizam LLM.

---

### `org.resolve`

| Campo | Valor |
|---|---|
| **Nome** | Resolver Organização |
| **Objetivo** | Identificar a `Organization` ativa a partir de slug, ID ou contexto de autenticação |
| **Entrada** | `{ organizationSlug?: string, organizationId?: string }` |
| **Saída** | `{ organizationId, slug, name, status }` |
| **Dependências** | — |
| **Provider** | platform (PostgreSQL) |
| **Reutilização** | Toda invocação de API, worker, CLI e workflow |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `org.validate-scope`

| Campo | Valor |
|---|---|
| **Nome** | Validar Escopo Organizacional |
| **Objetivo** | Garantir que um recurso (contentItem, execution, entity) pertence à organization da requisição |
| **Entrada** | `{ organizationId, resourceType, resourceId }` |
| **Saída** | `{ valid: boolean }` |
| **Dependências** | `org.resolve` |
| **Provider** | platform |
| **Reutilização** | Todos os endpoints e agentes que acessam recursos por ID |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `domain-profile.load`

| Campo | Valor |
|---|---|
| **Nome** | Carregar Domain Profile |
| **Objetivo** | Obter configuração de nicho: taxonomia, entity types, fontes, voz, políticas e canais |
| **Entrada** | `{ organizationId }` |
| **Saída** | `DomainProfile { taxonomy, entityTypes, sources, voice, policies, channels }` |
| **Dependências** | `org.resolve` |
| **Provider** | platform (PostgreSQL) |
| **Reutilização** | Collectors, knowledge extraction, editorial, creative, distribution |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ✅ |

---

### `domain-profile.validate`

| Campo | Valor |
|---|---|
| **Nome** | Validar Domain Profile |
| **Objetivo** | Validar schema e invariantes de um profile antes de persistir ou ativar |
| **Entrada** | `DomainProfile (draft)` |
| **Saída** | `{ valid: boolean, errors: ValidationError[] }` |
| **Dependências** | — |
| **Provider** | heuristic |
| **Reutilização** | Admin UI, onboarding de tenant |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

### `brand.resolve`

| Campo | Valor |
|---|---|
| **Nome** | Resolver Marca |
| **Objetivo** | Identificar `Brand` dentro da organization para contexto editorial e visual |
| **Entrada** | `{ organizationId, brandId \| brandSlug }` |
| **Saída** | `{ brandId, name, config }` |
| **Dependências** | `org.resolve`, `domain-profile.load` |
| **Provider** | platform |
| **Reutilização** | Editorial, creative, distribution |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

### `persona.resolve`

| Campo | Valor |
|---|---|
| **Nome** | Resolver Persona |
| **Objetivo** | Carregar voz, tom, linguagem e constraints de uma persona/canal |
| **Entrada** | `{ organizationId, brandId, personaId \| channelId }` |
| **Saída** | `{ personaId, voice, language, constraints, channelType }` |
| **Dependências** | `brand.resolve`, `domain-profile.load` |
| **Provider** | platform |
| **Reutilização** | Editorial (writer, adapter), creative (art director), distribution |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

### `quota.check`

| Campo | Valor |
|---|---|
| **Nome** | Verificar Quota |
| **Objetivo** | Validar se organization está dentro dos limites (tokens LLM, execuções, storage) |
| **Entrada** | `{ organizationId, resource, amount }` |
| **Saída** | `{ allowed: boolean, remaining, limit }` |
| **Dependências** | `org.resolve` |
| **Provider** | platform |
| **Reutilização** | Antes de toda execução LLM e batch collect |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

### `quota.consume`

| Campo | Valor |
|---|---|
| **Nome** | Consumir Quota |
| **Objetivo** | Registrar consumo de recurso após execução bem-sucedida |
| **Entrada** | `{ organizationId, resource, amount, executionId }` |
| **Saída** | `{ consumed: boolean, remaining }` |
| **Dependências** | `quota.check`, `execution.track` |
| **Provider** | platform |
| **Reutilização** | Pós-execução de agentes LLM e collect batch |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

### `iam.authenticate`

| Campo | Valor |
|---|---|
| **Nome** | Autenticar Usuário |
| **Objetivo** | Validar credenciais e emitir sessão/token |
| **Entrada** | `{ credentials \| token }` |
| **Saída** | `{ userId, organizationId, roles, session }` |
| **Dependências** | — |
| **Provider** | platform |
| **Reutilização** | API, admin UI |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

### `iam.authorize`

| Campo | Valor |
|---|---|
| **Nome** | Autorizar Ação |
| **Objetivo** | Verificar se usuário possui permissão para ação em recurso |
| **Entrada** | `{ userId, organizationId, action, resource }` |
| **Saída** | `{ authorized: boolean }` |
| **Dependências** | `iam.authenticate` |
| **Provider** | platform |
| **Reutilização** | Guards de API, approval gates |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

## 2. Knowledge Plane

Responsável por **perceber o mundo** e **construir memória permanente**. Abrange coleta, normalização, extração, resolução de identidade, linking e construção de contexto.

É o plane com maior número de capabilities e maior diversidade de providers.

---

### `collect.fetch-source`

| Campo | Valor |
|---|---|
| **Nome** | Buscar Fonte |
| **Objetivo** | Obter payload bruto de uma fonte externa (HTML, RSS, API, upload) |
| **Entrada** | `{ sourceType, sourceConfig, pagination?, limit? }` |
| **Saída** | `RawContent[] { payload, mimeType, sourceUrl, headers, language? }` |
| **Dependências** | `domain-profile.load` |
| **Provider** | external + heuristic |
| **Reutilização** | Todo collector agent |
| **Custo esperado** | free – low (bandwidth) |
| **Latência esperada** | moderate – batch |
| **Status** | ✅ |

---

### `collect.normalize-content`

| Campo | Valor |
|---|---|
| **Nome** | Normalizar Conteúdo |
| **Objetivo** | Transformar RawContent em ContentItem estruturado (title, body, metadata) |
| **Entrada** | `RawContent` |
| **Saída** | `ContentItem { title, summary, body, contentType, publishedAt, tags, ... }` |
| **Dependências** | `collect.fetch-source` |
| **Provider** | heuristic (normalizer por source) |
| **Reutilização** | Pipeline de ingestão |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ✅ |

---

### `collect.deduplicate`

| Campo | Valor |
|---|---|
| **Nome** | Deduplicar Conteúdo |
| **Objetivo** | Detectar e ignorar conteúdo já ingerido por hash ou URL |
| **Entrada** | `{ organizationId, source, sourceUrl, contentHash }` |
| **Saída** | `{ isDuplicate: boolean, reason?, existingId? }` |
| **Dependências** | `org.resolve` |
| **Provider** | heuristic |
| **Reutilização** | Pipeline de ingestão |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `collect.download-media`

| Campo | Valor |
|---|---|
| **Nome** | Baixar Mídia |
| **Objetivo** | Persistir imagens e assets referenciados no conteúdo para storage local/object |
| **Entrada** | `{ contentItemId, mediaUrls[] }` |
| **Saída** | `MediaAsset[] { localPath, mimeType, contentHash, dimensions? }` |
| **Dependências** | `collect.normalize-content` |
| **Provider** | external + platform (storage) |
| **Reutilização** | Pipeline de ingestão, creative plane |
| **Custo esperado** | low (bandwidth + storage) |
| **Latência esperada** | moderate |
| **Status** | ✅ |

---

### `collect.persist-raw`

| Campo | Valor |
|---|---|
| **Nome** | Persistir Raw Content |
| **Objetivo** | Salvar payload imutável exatamente como recebido |
| **Entrada** | `RawContent + organizationId` |
| **Saída** | `{ rawContentId }` |
| **Dependências** | `collect.deduplicate` |
| **Provider** | platform |
| **Reutilização** | Pipeline de ingestão |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ✅ |

---

### `collect.persist-content-item`

| Campo | Valor |
|---|---|
| **Nome** | Persistir Content Item |
| **Objetivo** | Salvar conteúdo normalizado como registro de negócio |
| **Entrada** | `ContentItem + rawContentId + organizationId` |
| **Saída** | `{ contentItemId }` |
| **Dependências** | `collect.normalize-content`, `collect.persist-raw` |
| **Provider** | platform |
| **Reutilização** | Pipeline de ingestão; trigger para knowledge extraction |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ✅ |

---

### `knowledge.extract`

| Campo | Valor |
|---|---|
| **Nome** | Extrair Conhecimento |
| **Objetivo** | Analisar ContentItem via LLM e produzir conhecimento estruturado em JSON |
| **Entrada** | `{ contentItemId, targetLanguage?, processingVersion?, force? }` |
| **Saída** | `EditorialKnowledge (staging) { facts, entities, relationships, translations, quality scores }` |
| **Dependências** | `collect.persist-content-item`, `domain-profile.load` |
| **Provider** | llm |
| **Reutilização** | Knowledge Extraction Agent |
| **Custo esperado** | medium ($0.02 – $0.08 / item) |
| **Latência esperada** | moderate (5 – 30 s) |
| **Status** | ✅ |

**Invariante:** Nunca produz decisões editoriais, sugestões de formato ou recomendações de publicação.

---

### `knowledge.validate-extraction`

| Campo | Valor |
|---|---|
| **Nome** | Validar Extração |
| **Objetivo** | Validar JSON do LLM contra schema Zod e bloquear vazamento editorial |
| **Entrada** | `unknown (raw LLM output)` |
| **Saída** | `ValidatedKnowledgeOutput \| ValidationError` |
| **Dependências** | `knowledge.extract` |
| **Provider** | heuristic |
| **Reutilização** | Knowledge Extraction Agent |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `knowledge.translate`

| Campo | Valor |
|---|---|
| **Nome** | Traduzir Conteúdo |
| **Objetivo** | Produzir versão traduzida (title, summary, body) sem alterar original |
| **Entrada** | `{ content, sourceLanguage, targetLanguage }` |
| **Saída** | `{ translatedTitle, translatedSummary, translatedBody, sourceLanguage }` |
| **Dependências** | — |
| **Provider** | llm (compõe `knowledge.extract` hoje) |
| **Reutilização** | Extraction, editorial adapter (futuro) |
| **Custo esperado** | low – medium |
| **Latência esperada** | moderate |
| **Status** | ✅ (dentro de extract) |

---

### `knowledge.persist-staging`

| Campo | Valor |
|---|---|
| **Nome** | Persistir Staging Document |
| **Objetivo** | Salvar EditorialKnowledge como documento imutável de staging |
| **Entrada** | `EditorialKnowledge + processingMetadata` |
| **Saída** | `{ editorialKnowledgeId, processingStatus }` |
| **Dependências** | `knowledge.validate-extraction` |
| **Provider** | platform |
| **Reutilização** | Knowledge Extraction Agent |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ✅ |

---

### `identity.resolve-entity`

| Campo | Valor |
|---|---|
| **Nome** | Resolver Entidade Canônica |
| **Objetivo** | Mapear menções variantes ("Hamilton", "Lewis Hamilton") para CanonicalEntity única |
| **Entrada** | `{ organizationId, mention, entityType?, context? }` |
| **Saída** | `{ canonicalEntityId, canonicalName, confidence, matchedAlias? }` |
| **Dependências** | `knowledge.persist-staging`, `domain-profile.load` |
| **Provider** | hybrid (embedding + LLM) |
| **Reutilização** | Identity Resolution Agent |
| **Custo esperado** | low – medium |
| **Latência esperada** | fast – moderate |
| **Status** | 🟡 (schema only) |

---

### `identity.register-alias`

| Campo | Valor |
|---|---|
| **Nome** | Registrar Alias |
| **Objetivo** | Associar novo alias a CanonicalEntity existente |
| **Entrada** | `{ canonicalEntityId, alias, language?, source?, confidence }` |
| **Saída** | `{ aliasId }` |
| **Dependências** | `identity.resolve-entity` |
| **Provider** | platform |
| **Reutilização** | Identity Resolution Agent |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | 🟡 (schema only) |

---

### `identity.merge-entities`

| Campo | Valor |
|---|---|
| **Nome** | Mesclar Entidades |
| **Objetivo** | Unificar duas CanonicalEntities detectadas como duplicatas |
| **Entrada** | `{ sourceEntityId, targetEntityId, reason }` |
| **Saída** | `{ mergedEntityId, aliasesMoved, status }` |
| **Dependências** | `identity.resolve-entity` |
| **Provider** | hybrid |
| **Reutilização** | Identity Resolution Agent (admin override) |
| **Custo esperado** | low |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `knowledge.link-node`

| Campo | Valor |
|---|---|
| **Nome** | Criar Nó no Grafo |
| **Objetivo** | Materializar entidade/conceito/evento como KnowledgeNode |
| **Entrada** | `{ organizationId, nodeType, label, canonicalEntityId? }` |
| **Saída** | `{ knowledgeNodeId }` |
| **Dependências** | `identity.resolve-entity` |
| **Provider** | platform |
| **Reutilização** | Knowledge Linking Agent |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | 🟡 (schema only) |

---

### `knowledge.link-edge`

| Campo | Valor |
|---|---|
| **Nome** | Criar Aresta no Grafo |
| **Objetivo** | Relacionar dois KnowledgeNodes com predicado tipado |
| **Entrada** | `{ sourceNodeId, targetNodeId, predicate, confidence }` |
| **Saída** | `{ knowledgeEdgeId }` |
| **Dependências** | `knowledge.link-node` |
| **Provider** | platform |
| **Reutilização** | Knowledge Linking Agent |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | 🟡 (schema only) |

---

### `knowledge.attach-evidence`

| Campo | Valor |
|---|---|
| **Nome** | Anexar Evidência |
| **Objetivo** | Vincular prova rastreável a nó ou aresta (URL, contentItem, confidence, data) |
| **Entrada** | `{ edgeId \| nodeId, contentItemId?, sourceUrl, sourceLabel, confidence, observedAt }` |
| **Saída** | `{ evidenceId }` |
| **Dependências** | `knowledge.link-edge` |
| **Provider** | platform |
| **Reutilização** | Knowledge Linking Agent |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | 🟡 (schema only) |

**Invariante:** Nenhuma aresta existe sem pelo menos uma evidência.

---

### `knowledge.cluster`

| Campo | Valor |
|---|---|
| **Nome** | Agrupar Conhecimento |
| **Objetivo** | Criar KnowledgeCluster agrupando nós relacionados por tema |
| **Entrada** | `{ organizationId, nodeIds[], label, description? }` |
| **Saída** | `{ clusterId }` |
| **Dependências** | `knowledge.link-node` |
| **Provider** | heuristic ou hybrid |
| **Reutilização** | Knowledge Linking Agent, Intelligence Plane |
| **Custo esperado** | low |
| **Latência esperada** | moderate |
| **Status** | 🟡 (schema only) |

---

### `knowledge.query-graph`

| Campo | Valor |
|---|---|
| **Nome** | Consultar Grafo |
| **Objetivo** | Buscar nós, arestas e evidências por filtros estruturados |
| **Entrada** | `{ organizationId, filters: { entityType?, predicate?, label?, dateRange? } }` |
| **Saída** | `{ nodes[], edges[], evidence[] }` |
| **Dependências** | `knowledge.link-edge`, `knowledge.attach-evidence` |
| **Provider** | platform (SQL) |
| **Reutilização** | Context Builder, Editorial, Intelligence |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

### `knowledge.semantic-search`

| Campo | Valor |
|---|---|
| **Nome** | Busca Semântica no Grafo |
| **Objetivo** | Encontrar entidades e fatos por similaridade vetorial |
| **Entrada** | `{ organizationId, query, topK?, filters? }` |
| **Saída** | `{ results: { nodeId, score, snippet }[] }` |
| **Dependências** | `knowledge.link-node` (embeddings) |
| **Provider** | platform (pgvector) + hybrid |
| **Reutilização** | Context Builder, Intelligence, Editorial fact-check |
| **Custo esperado** | low |
| **Latência esperada** | fast – moderate |
| **Status** | ⬜ |

---

### `context.build`

| Campo | Valor |
|---|---|
| **Nome** | Construir Contexto |
| **Objetivo** | Montar pacote de contexto read-only para agentes downstream (facts, entities, timeline, memory) |
| **Entrada** | `{ organizationId, topic?, entityIds?, contentItemIds?, personaId? }` |
| **Saída** | `EditorialContext { facts[], entities[], relationships[], timeline[], editorialMemory[] }` |
| **Dependências** | `knowledge.query-graph`, `editorial.memory-read`, `persona.resolve` |
| **Provider** | hybrid |
| **Reutilização** | Editorial Director, Content Planner, Art Director |
| **Custo esperado** | low – medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

## 3. Execution Plane

Responsável por **como o trabalho é invocado, orquestrado, executado e auditado**. Transversal a todos os outros planes.

---

### `execution.create`

| Campo | Valor |
|---|---|
| **Nome** | Criar Execução |
| **Objetivo** | Registrar intenção de trabalho com input, agent e trigger |
| **Entrada** | `{ organizationId, agentId, queueName, trigger, input }` |
| **Saída** | `{ executionId, status: 'pending' }` |
| **Dependências** | `org.resolve`, `iam.authorize` |
| **Provider** | platform |
| **Reutilização** | Toda operação async via API |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `execution.enqueue`

| Campo | Valor |
|---|---|
| **Nome** | Enfileirar Execução |
| **Objetivo** | Publicar job na fila BullMQ apropriada |
| **Entrada** | `{ executionId, queueName, payload }` |
| **Saída** | `{ jobId, status: 'queued' }` |
| **Dependências** | `execution.create` |
| **Provider** | platform (Redis/BullMQ) |
| **Reutilização** | API gateway para collect, knowledge, workflow |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `execution.track`

| Campo | Valor |
|---|---|
| **Nome** | Rastrear Execução |
| **Objetivo** | Consultar status, steps, output e erro de uma execução |
| **Entrada** | `{ executionId }` |
| **Saída** | `ExecutionProgress { status, steps[], output?, error?, timing }` |
| **Dependências** | `execution.create` |
| **Provider** | platform |
| **Reutilização** | API `GET /executions/:id`, admin UI, polling |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `execution.record-step`

| Campo | Valor |
|---|---|
| **Nome** | Registrar Step |
| **Objetivo** | Criar e atualizar ExecutionStep por agente executado |
| **Entrada** | `{ executionId, stepIndex, agentId, status, input?, output?, error? }` |
| **Saída** | `{ stepId }` |
| **Dependências** | `execution.create` |
| **Provider** | platform |
| **Reutilização** | Workers, workflow engine |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `execution.record-artifact`

| Campo | Valor |
|---|---|
| **Nome** | Registrar Artefato |
| **Objetivo** | Persistir prompt, resposta, JSON, imagem, tokens, custo ou log de uma execução |
| **Entrada** | `{ executionId, stepId?, artifactType, content?, textContent?, metadata? }` |
| **Saída** | `{ artifactId }` |
| **Dependências** | `execution.record-step` |
| **Provider** | platform |
| **Reutilização** | Todos os agentes LLM, creative, distribution |
| **Custo esperado** | free – low (storage) |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

### `workflow.run`

| Campo | Valor |
|---|---|
| **Nome** | Executar Workflow |
| **Objetivo** | Orquestrar sequência de steps (agent, gate, parallel, condition) |
| **Entrada** | `{ organizationId, workflowSlug, input, trigger }` |
| **Saída** | `{ executionId, finalOutput, stepResults[] }` |
| **Dependências** | `execution.create`, `agent.runtime-execute`, `workflow.gate-approval` |
| **Provider** | platform |
| **Reutilização** | Pipelines editoriais completos, cron jobs |
| **Custo esperado** | variable (soma dos steps) |
| **Latência esperada** | batch |
| **Status** | ⬜ |

---

### `workflow.gate-approval`

| Campo | Valor |
|---|---|
| **Nome** | Gate de Aprovação |
| **Objetivo** | Pausar workflow até aprovação humana explícita |
| **Entrada** | `{ executionId, stepId, approvalType, payload, expiresAt? }` |
| **Saída** | `{ approved: boolean, approvedBy?, approvedAt?, comment? }` |
| **Dependências** | `execution.track`, `iam.authorize` |
| **Provider** | platform |
| **Reutilização** | Workflows editoriais Fase 1 |
| **Custo esperado** | free |
| **Latência esperada** | — (human-bound) |
| **Status** | ⬜ |

---

### `agent.runtime-execute`

| Campo | Valor |
|---|---|
| **Nome** | Executar Agente |
| **Objetivo** | Resolver agente no registry, validar I/O e executar composição de capabilities |
| **Entrada** | `{ agentId, input, context: { organizationId, executionId?, trigger } }` |
| **Saída** | `{ agentId, output }` |
| **Dependências** | `org.resolve`, capabilities específicas do agente |
| **Provider** | platform (Agent Runtime) |
| **Reutilização** | Workers, CLI, workflow steps, n8n adapter |
| **Custo esperado** | variable (depende do agente) |
| **Latência esperada** | variable |
| **Status** | ✅ |

---

### `queue.dispatch`

| Campo | Valor |
|---|---|
| **Nome** | Despachar Fila |
| **Objetivo** | Rotear job para worker correto (collect, knowledge, workflow) |
| **Entrada** | `{ queueName, jobType, payload }` |
| **Saída** | `{ jobId, assignedWorker? }` |
| **Dependências** | `execution.enqueue` |
| **Provider** | platform (BullMQ) |
| **Reutilização** | Toda execução async |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ✅ |

---

## 4. Intelligence Plane

Responsável por **compreender o que importa** — scoring, urgência, clustering e ranking de oportunidades editoriais.

Consome Knowledge Graph. Produz sinais para Editorial Plane. Nunca produz conteúdo.

---

### `intelligence.score-trend`

| Campo | Valor |
|---|---|
| **Nome** | Pontuar Tendência |
| **Objetivo** | Calcular relevância editorial de tópico/entidade baseado em recência, volume e fonte |
| **Entrada** | `{ organizationId, topic?, entityIds?, timeWindow? }` |
| **Saída** | `{ score: 0–1, rationale, factors[] }` |
| **Dependências** | `knowledge.query-graph`, `learning.capture-metrics` |
| **Provider** | hybrid |
| **Reutilização** | Editorial Director Agent |
| **Custo esperado** | low – medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `intelligence.classify-urgency`

| Campo | Valor |
|---|---|
| **Nome** | Classificar Urgência |
| **Objetivo** | Determinar se conteúdo é breaking, high, normal ou low priority |
| **Entrada** | `{ contentItemId \| context, domainProfile }` |
| **Saída** | `{ urgency: 'breaking' \| 'high' \| 'normal' \| 'low', confidence }` |
| **Dependências** | `context.build`, `domain-profile.load` |
| **Provider** | llm |
| **Reutilização** | Editorial Director, workflow triggers |
| **Custo esperado** | low |
| **Latência esperada** | fast – moderate |
| **Status** | ⬜ |

---

### `intelligence.cluster-topics`

| Campo | Valor |
|---|---|
| **Nome** | Agrupar Tópicos |
| **Objetivo** | Identificar clusters de conteúdo similar para detecção de tendências |
| **Entrada** | `{ organizationId, contentItemIds[]?, timeWindow? }` |
| **Saída** | `{ clusters: { id, label, itemIds[], score }[] }` |
| **Dependências** | `knowledge.semantic-search` |
| **Provider** | heuristic (embedding) |
| **Reutilização** | Editorial Director, Intelligence dashboards |
| **Custo esperado** | low |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `intelligence.rank-candidates`

| Campo | Valor |
|---|---|
| **Nome** | Ranquear Candidatos |
| **Objetivo** | Ordenar oportunidades editoriais por score composto |
| **Entrada** | `{ candidates: TrendCandidate[], weights? }` |
| **Saída** | `{ ranked: { candidateId, score, rank }[] }` |
| **Dependências** | `intelligence.score-trend`, `intelligence.classify-urgency` |
| **Provider** | heuristic |
| **Reutilização** | Editorial Director Agent |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

### `intelligence.detect-breaking`

| Campo | Valor |
|---|---|
| **Nome** | Detectar Breaking News |
| **Objetivo** | Identificar eventos que exigem publicação acelerada |
| **Entrada** | `{ organizationId, recentContentItems[], thresholds? }` |
| **Saída** | `{ isBreaking: boolean, topic, evidence[], confidence }` |
| **Dependências** | `intelligence.classify-urgency`, `knowledge.query-graph` |
| **Provider** | hybrid |
| **Reutilização** | Alert workflows, Editorial Director |
| **Custo esperado** | medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `intelligence.analyze-performance`

| Campo | Valor |
|---|---|
| **Nome** | Analisar Performance |
| **Objetivo** | Interpretar métricas de publicações passadas para sinais editoriais |
| **Entrada** | `{ organizationId, metricSnapshots[], timeWindow }` |
| **Saída** | `{ insights[], patterns[], recommendations[] }` |
| **Dependências** | `learning.capture-metrics` |
| **Provider** | llm |
| **Reutilização** | Intelligence Agent, Editorial Director (feedback) |
| **Custo esperado** | medium |
| **Latência esperada** | moderate – slow |
| **Status** | ⬜ |

---

### `intelligence.forecast-demand`

| Campo | Valor |
|---|---|
| **Nome** | Prever Demanda |
| **Objetivo** | Estimar interesse futuro de audiência por tópico/canal |
| **Entrada** | `{ organizationId, topic, channel, historicalMetrics[] }` |
| **Saída** | `{ forecastScore, confidence, horizon }` |
| **Dependências** | `learning.analyze-trends`, `intelligence.score-trend` |
| **Provider** | hybrid |
| **Reutilização** | Content Planner, Editorial Director |
| **Custo esperado** | medium |
| **Latência esperada** | slow |
| **Status** | ⬜ |

---

## 5. Editorial Plane

Responsável por **decidir o que publicar** e **produzir texto editorial**. Consome contexto do Knowledge Graph — nunca staging documents diretamente.

---

### `editorial.select-topic`

| Campo | Valor |
|---|---|
| **Nome** | Selecionar Pauta |
| **Objetivo** | Escolher tópicos candidatos para produção com base em intelligence e políticas |
| **Entrada** | `{ organizationId, rankedCandidates[], domainProfile, personaId? }` |
| **Saída** | `{ selectedTopics: { topic, angle, priority, factIds[] }[] }` |
| **Dependências** | `context.build`, `intelligence.rank-candidates`, `persona.resolve` |
| **Provider** | hybrid |
| **Reutilização** | Editorial Director Agent |
| **Custo esperado** | medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `editorial.plan-brief`

| Campo | Valor |
|---|---|
| **Nome** | Planejar Brief |
| **Objetivo** | Gerar ContentBrief estruturado: tópico, ângulo, fatos obrigatórios, constraints |
| **Entrada** | `{ topic, angle, factIds[], personaId, channelType }` |
| **Saída** | `ContentBrief { title, angle, keyFacts[], constraints, targetChannel }` |
| **Dependências** | `editorial.select-topic`, `context.build` |
| **Provider** | llm |
| **Reutilização** | Content Planner Agent |
| **Custo esperado** | medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `editorial.generate-draft`

| Campo | Valor |
|---|---|
| **Nome** | Gerar Rascunho |
| **Objetivo** | Produzir ContentDraft textual a partir de brief e persona |
| **Entrada** | `ContentBrief + persona + domainProfile` |
| **Saída** | `ContentDraft { title, body, hashtags[], sourceAttributions[] }` |
| **Dependências** | `editorial.plan-brief`, `persona.resolve` |
| **Provider** | llm |
| **Reutilização** | Writer Agent |
| **Custo esperado** | medium – high |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `editorial.fact-check`

| Campo | Valor |
|---|---|
| **Nome** | Verificar Fatos |
| **Objetivo** | Validar draft contra facts do Knowledge Graph com evidências |
| **Entrada** | `{ contentDraft, factIds[] }` |
| **Saída** | `{ passed: boolean, issues: { statement, factId?, severity }[] }` |
| **Dependências** | `editorial.generate-draft`, `knowledge.query-graph` |
| **Provider** | hybrid |
| **Reutilização** | Fact-checker Agent, approval gate |
| **Custo esperado** | medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `editorial.adapt-copy`

| Campo | Valor |
|---|---|
| **Nome** | Adaptar Copy |
| **Objetivo** | Ajustar texto para canal/persona (comprimento, tom, CTA, hashtags) |
| **Entrada** | `{ contentDraft, targetChannel, persona, constraints }` |
| **Saída** | `AdaptedDraft { body, hashtags[], cta?, formatHints }` |
| **Dependências** | `editorial.generate-draft`, `persona.resolve` |
| **Provider** | llm |
| **Reutilização** | Copy Adapter Agent |
| **Custo esperado** | low – medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `editorial.memory-read`

| Campo | Valor |
|---|---|
| **Nome** | Ler Memória Editorial |
| **Objetivo** | Consultar histórico de publicações, performance, hooks e aprendizados |
| **Entrada** | `{ organizationId, referenceType?, referenceId?, filters? }` |
| **Saída** | `EditorialMemory[]` |
| **Dependências** | — |
| **Provider** | platform |
| **Reutilização** | Context Builder, Editorial Director, Intelligence |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | 🟡 (schema only) |

---

### `editorial.memory-write`

| Campo | Valor |
|---|---|
| **Nome** | Escrever Memória Editorial |
| **Objetivo** | Registrar publicação, hook, CTA ou aprendizado na memória editorial |
| **Entrada** | `{ organizationId, referenceType, referenceId, metadata }` |
| **Saída** | `{ editorialMemoryId }` |
| **Dependências** | `distribution.publish-channel` |
| **Provider** | platform |
| **Reutilização** | Publishing Agent, Learning Plane |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | 🟡 (schema only) |

---

### `editorial.validate-policy`

| Campo | Valor |
|---|---|
| **Nome** | Validar Política Editorial |
| **Objetivo** | Verificar draft contra políticas do tenant (attribution, banned topics, length) |
| **Entrada** | `{ contentDraft, domainProfile.policies }` |
| **Saída** | `{ compliant: boolean, violations[] }` |
| **Dependências** | `domain-profile.load` |
| **Provider** | heuristic |
| **Reutilização** | Approval gate, Publishing Agent |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

### `editorial.attribute-sources`

| Campo | Valor |
|---|---|
| **Nome** | Atribuir Fontes |
| **Objetivo** | Garantir que draft referencia factIds e evidenceIds corretos |
| **Entrada** | `{ contentDraft, factIds[] }` |
| **Saída** | `{ attributions: { factId, evidenceId, citation }[] }` |
| **Dependências** | `knowledge.query-graph` |
| **Provider** | heuristic |
| **Reutilização** | Writer Agent, Publishing Agent |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

## 6. Creative Plane

Responsável por **direção visual e produção de artefatos** — imagens, carrosséis, templates e validação de marca.

---

### `creative.direct-art`

| Campo | Valor |
|---|---|
| **Nome** | Direcionar Arte |
| **Objetivo** | Definir direção visual: mood, paleta, layout, slots de template |
| **Entrada** | `{ contentBrief, persona, brandConfig }` |
| **Saída** | `ArtDirection { mood, palette, layout, templateId, slots[] }` |
| **Dependências** | `editorial.plan-brief`, `brand.resolve`, `persona.resolve` |
| **Provider** | llm |
| **Reutilização** | Art Director Agent |
| **Custo esperado** | medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `creative.fill-template`

| Campo | Valor |
|---|---|
| **Nome** | Preencher Template |
| **Objetivo** | Popular slots de template visual com copy e dados estruturados |
| **Entrada** | `{ artDirection, contentDraft, templateDefinition }` |
| **Saída** | `{ filledSlots: { slotId, content, type }[] }` |
| **Dependências** | `creative.direct-art`, `editorial.generate-draft` |
| **Provider** | llm |
| **Reutilização** | Template Filler Agent |
| **Custo esperado** | low – medium |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `creative.generate-image`

| Campo | Valor |
|---|---|
| **Nome** | Gerar Imagem |
| **Objetivo** | Produzir imagem via modelo generativo (DALL-E, Midjourney API, etc.) |
| **Entrada** | `{ prompt, artDirection, dimensions, style? }` |
| **Saída** | `{ imageUrl \| storagePath, metadata }` |
| **Dependências** | `creative.direct-art` |
| **Provider** | external (image model) |
| **Reutilização** | Image Generator Agent |
| **Custo esperado** | high ($0.04 – $0.20 / imagem) |
| **Latência esperada** | slow (10 – 60 s) |
| **Status** | ⬜ |

---

### `creative.compose-carousel`

| Campo | Valor |
|---|---|
| **Nome** | Compor Carrossel |
| **Objetivo** | Montar sequência de slides com copy e visual coerente |
| **Entrada** | `{ artDirection, slides: { copy, imageRef? }[], templateId }` |
| **Saída** | `{ carouselId, slides: VisualArtifact[] }` |
| **Dependências** | `creative.fill-template`, `creative.generate-image` |
| **Provider** | hybrid |
| **Reutilização** | Carousel Composer Agent |
| **Custo esperado** | high (N × image cost) |
| **Latência esperada** | slow – batch |
| **Status** | ⬜ |

---

### `creative.validate-brand`

| Campo | Valor |
|---|---|
| **Nome** | Validar Marca |
| **Objetivo** | Verificar aderência visual a brand guidelines (cores, logo, tipografia) |
| **Entrada** | `{ visualArtifact, brandConfig }` |
| **Saída** | `{ compliant: boolean, violations[] }` |
| **Dependências** | `brand.resolve` |
| **Provider** | heuristic |
| **Reutilização** | Art Director, approval gate |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

### `creative.store-artifact`

| Campo | Valor |
|---|---|
| **Nome** | Armazenar Artefato Visual |
| **Objetivo** | Persistir imagem/vídeo/carrossel no storage com metadata |
| **Entrada** | `{ organizationId, artifactType, storagePath, metadata, contentDraftId? }` |
| **Saída** | `{ visualArtifactId }` |
| **Dependências** | — |
| **Provider** | platform (storage) |
| **Reutilização** | Todos os creative capabilities |
| **Custo esperado** | low (storage) |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

### `creative.render-preview`

| Campo | Valor |
|---|---|
| **Nome** | Renderizar Preview |
| **Objetivo** | Gerar preview de baixa resolução para approval gate |
| **Entrada** | `{ visualArtifactId \| filledSlots, previewConfig }` |
| **Saída** | `{ previewUrl, dimensions }` |
| **Dependências** | `creative.store-artifact` |
| **Provider** | heuristic + platform |
| **Reutilização** | Approval UI, Art Director |
| **Custo esperado** | low |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `creative.optimize-asset`

| Campo | Valor |
|---|---|
| **Nome** | Otimizar Asset |
| **Objetivo** | Comprimir e redimensionar mídia para requisitos do canal |
| **Entrada** | `{ visualArtifactId, channelRequirements }` |
| **Saída** | `{ optimizedPath, mimeType, fileSize }` |
| **Dependências** | `creative.store-artifact`, `persona.resolve` |
| **Provider** | heuristic |
| **Reutilização** | Distribution Plane |
| **Custo esperado** | free |
| **Latência esperada** | fast – moderate |
| **Status** | ⬜ |

---

## 7. Distribution Plane

Responsável por **entregar conteúdo ao mundo** — agendamento, publicação multi-canal, tracking de entrega e retry.

---

### `distribution.schedule`

| Campo | Valor |
|---|---|
| **Nome** | Agendar Publicação |
| **Objetivo** | Definir quando e em qual canal conteúdo será publicado |
| **Entrada** | `{ contentDraftId, visualArtifactIds[], channelId, publishAt? }` |
| **Saída** | `{ publicationId, scheduledAt, status: 'scheduled' }` |
| **Dependências** | `editorial.validate-policy`, `creative.validate-brand` |
| **Provider** | platform |
| **Reutilização** | Publishing Agent |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

### `distribution.publish-channel`

| Campo | Valor |
|---|---|
| **Nome** | Publicar em Canal |
| **Objetivo** | Enviar conteúdo para canal externo (site, Instagram, YouTube, newsletter) |
| **Entrada** | `{ publicationId, channelConfig, payload }` |
| **Saída** | `{ deliveryAttemptId, externalId?, status, publishedUrl? }` |
| **Dependências** | `distribution.schedule`, `creative.optimize-asset` |
| **Provider** | external |
| **Reutilização** | Publishing Agent |
| **Custo esperado** | free – low |
| **Latência esperada** | moderate – slow |
| **Status** | ⬜ |

---

### `distribution.track-delivery`

| Campo | Valor |
|---|---|
| **Nome** | Rastrear Entrega |
| **Objetivo** | Monitorar status de entrega e confirmar publicação |
| **Entrada** | `{ deliveryAttemptId }` |
| **Saída** | `{ status, externalUrl?, error?, completedAt? }` |
| **Dependências** | `distribution.publish-channel` |
| **Provider** | external + platform |
| **Reutilização** | Publishing Agent, Learning Plane |
| **Custo esperado** | free |
| **Latência esperada** | fast – moderate |
| **Status** | ⬜ |

---

### `distribution.retry-delivery`

| Campo | Valor |
|---|---|
| **Nome** | Retentar Entrega |
| **Objetivo** | Reexecutar publicação falha com backoff |
| **Entrada** | `{ deliveryAttemptId, maxRetries? }` |
| **Saída** | `{ newAttemptId, status }` |
| **Dependências** | `distribution.track-delivery` |
| **Provider** | platform |
| **Reutilização** | Publishing Agent, workflow engine |
| **Custo esperado** | free |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `distribution.unpublish`

| Campo | Valor |
|---|---|
| **Nome** | Despublicar |
| **Objetivo** | Remover conteúdo publicado de canal externo |
| **Entrada** | `{ publicationId, externalId, channelConfig }` |
| **Saída** | `{ unpublished: boolean, timestamp }` |
| **Dependências** | `distribution.track-delivery` |
| **Provider** | external |
| **Reutilização** | Admin UI, compliance |
| **Custo esperado** | free |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `distribution.resolve-channel`

| Campo | Valor |
|---|---|
| **Nome** | Resolver Canal |
| **Objetivo** | Carregar configuração e credenciais de canal de publicação |
| **Entrada** | `{ organizationId, channelId }` |
| **Saída** | `{ channelType, credentials, constraints, webhookUrl? }` |
| **Dependências** | `domain-profile.load` |
| **Provider** | platform |
| **Reutilização** | Publishing Agent |
| **Custo esperado** | free |
| **Latência esperada** | instant |
| **Status** | ⬜ |

---

### `distribution.format-payload`

| Campo | Valor |
|---|---|
| **Nome** | Formatar Payload |
| **Objetivo** | Transformar draft + artifacts no formato exigido pelo canal |
| **Entrada** | `{ channelType, contentDraft, visualArtifacts[], channelConfig }` |
| **Saída** | `{ payload, mimeType, attachments[] }` |
| **Dependências** | `distribution.resolve-channel`, `editorial.adapt-copy` |
| **Provider** | heuristic |
| **Reutilização** | Publishing Agent |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

## 8. Learning Plane

Responsável por **medir resultados** e **retroalimentar** Intelligence e Editorial. Fecha o loop de aprendizado da plataforma.

---

### `learning.capture-metrics`

| Campo | Valor |
|---|---|
| **Nome** | Capturar Métricas |
| **Objetivo** | Coletar métricas de performance de publicação (views, likes, shares, CTR) |
| **Entrada** | `{ publicationId, channelMetrics }` |
| **Saída** | `{ metricSnapshotId, metrics: { views, engagement, ctr, ... } }` |
| **Dependências** | `distribution.track-delivery` |
| **Provider** | external + platform |
| **Reutilização** | Analytics Agent |
| **Custo esperado** | free – low |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `learning.analyze-trends`

| Campo | Valor |
|---|---|
| **Nome** | Analisar Tendências de Performance |
| **Objetivo** | Identificar padrões de sucesso/fracasso por tópico, formato, canal, horário |
| **Entrada** | `{ organizationId, metricSnapshots[], timeWindow }` |
| **Saída** | `{ trends: { dimension, value, delta, significance }[] }` |
| **Dependências** | `learning.capture-metrics` |
| **Provider** | hybrid |
| **Reutilização** | Analytics Agent, Intelligence Plane |
| **Custo esperado** | medium |
| **Latência esperada** | slow |
| **Status** | ⬜ |

---

### `learning.extract-insights`

| Campo | Valor |
|---|---|
| **Nome** | Extrair Insights |
| **Objetivo** | Produzir aprendizados acionáveis em linguagem natural a partir de métricas |
| **Entrada** | `{ trends[], editorialMemory[], domainProfile }` |
| **Saída** | `{ insights: { category, statement, confidence, actionable }[] }` |
| **Dependências** | `learning.analyze-trends`, `editorial.memory-read` |
| **Provider** | llm |
| **Reutilização** | Analytics Agent |
| **Custo esperado** | medium |
| **Latência esperada** | moderate – slow |
| **Status** | ⬜ |

---

### `learning.feedback-to-editorial`

| Campo | Valor |
|---|---|
| **Nome** | Retroalimentar Editorial |
| **Objetivo** | Escrever aprendizados na Editorial Memory para consumo futuro |
| **Entrada** | `{ organizationId, publicationId, insights[] }` |
| **Saída** | `{ editorialMemoryIds[] }` |
| **Dependências** | `learning.extract-insights`, `editorial.memory-write` |
| **Provider** | platform |
| **Reutilização** | Analytics → Editorial loop |
| **Custo esperado** | free |
| **Latência esperada** | fast |
| **Status** | ⬜ |

---

### `learning.feedback-to-intelligence`

| Campo | Valor |
|---|---|
| **Nome** | Retroalimentar Intelligence |
| **Objetivo** | Ajustar pesos e sinais de scoring com base em performance real |
| **Entrada** | `{ organizationId, trends[], topicScores[] }` |
| **Saída** | `{ updatedWeights, calibrationReport }` |
| **Dependências** | `learning.analyze-trends`, `intelligence.score-trend` |
| **Provider** | heuristic |
| **Reutilização** | Analytics → Intelligence loop |
| **Custo esperado** | free |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

### `learning.evaluate-agent`

| Campo | Valor |
|---|---|
| **Nome** | Avaliar Agente |
| **Objetivo** | Medir qualidade de output de agente LLM contra golden dataset |
| **Entrada** | `{ agentId, evaluationSuite, sampleSize? }` |
| **Saída** | `{ passRate, regressions[], avgScore, report }` |
| **Dependências** | `agent.runtime-execute`, `execution.record-artifact` |
| **Provider** | hybrid |
| **Reutilização** | CI/CD de prompts, model upgrades |
| **Custo esperado** | high (batch) |
| **Latência esperada** | batch |
| **Status** | ⬜ |

---

### `learning.benchmark-cost`

| Campo | Valor |
|---|---|
| **Nome** | Benchmark de Custo |
| **Objetivo** | Agregar custo e latência por capability/agente/tenant em período |
| **Entrada** | `{ organizationId?, timeWindow, groupBy? }` |
| **Saída** | `{ report: { capability, avgCost, avgLatency, count }[] }` |
| **Dependências** | `execution.record-artifact` |
| **Provider** | platform |
| **Reutilização** | Admin UI, quota planning |
| **Custo esperado** | free |
| **Latência esperada** | moderate |
| **Status** | ⬜ |

---

## 9. Composição: Agentes como Capabilities

Agentes são **receitas** — composições nomeadas com policy e metadata. Um agente pode usar uma ou várias capabilities.

### Exemplo: `knowledge.extractor.v1`

```
agent.runtime-execute
  └── knowledge.extract
        ├── domain-profile.load
        ├── knowledge.translate (interno)
        ├── knowledge.validate-extraction
        └── knowledge.persist-staging
              └── execution.record-artifact (prompt, response, tokens, cost)
```

### Exemplo: `collect.formula1.v1`

```
agent.runtime-execute
  └── collect.fetch-source
  └── collect.deduplicate
  └── collect.normalize-content
  └── collect.persist-raw
  └── collect.persist-content-item
  └── collect.download-media
```

### Exemplo: `editorial.director.v1` (planejado)

```
agent.runtime-execute
  └── org.resolve
  └── domain-profile.load
  └── context.build
  └── intelligence.rank-candidates
  └── editorial.select-topic
  └── execution.record-artifact
```

### Exemplo: `publish.agent.v1` (planejado)

```
agent.runtime-execute
  └── editorial.validate-policy
  └── creative.validate-brand
  └── distribution.resolve-channel
  └── distribution.format-payload
  └── distribution.schedule
  └── distribution.publish-channel
  └── distribution.track-delivery
  └── editorial.memory-write
  └── learning.capture-metrics
```

---

## 10. Matriz de Dependências entre Planes

| Plane | Depende de | Alimenta |
|---|---|---|
| **Organization** | — | Todos |
| **Knowledge** | Organization | Intelligence, Editorial, Learning |
| **Execution** | Organization | Todos (infraestrutura) |
| **Intelligence** | Knowledge, Learning | Editorial |
| **Editorial** | Knowledge, Intelligence, Organization | Creative, Distribution |
| **Creative** | Editorial, Organization | Distribution |
| **Distribution** | Editorial, Creative, Organization | Learning |
| **Learning** | Distribution, Execution | Intelligence, Editorial |

---

## 11. Workflow Composition Rules

Regras para composição de workflows a partir deste catálogo:

1. **Todo step de workflow referencia um `agentId`**, nunca uma capability diretamente
2. **Todo `agentId` deve declarar** quais capabilities compõe (manifesto de agente)
3. **Novas capabilities** exigem entrada neste RFC antes de uso em produção
4. **Capabilities de planes upstream** devem completar antes de downstream (ver matriz §10)
5. **Gates humanos** (`workflow.gate-approval`) são obrigatórios antes de `distribution.publish-channel` na Fase 1
6. **Nenhum workflow** pode pular `knowledge.attach-evidence` ao escrever no grafo
7. **Custos de workflow** = soma estimada das capabilities compostas

### Template de workflow

```yaml
# Conceitual — todo step deve mapear para agentes com capabilities deste catálogo
workflow: <slug>
organization: <org-slug>
steps:
  - id: <step-id>
    type: agent | gate | parallel | condition
    agent: <agentId>           # se type=agent
    gate: approval             # se type=gate
    input:
      <field>: "{{steps.<prev>.output.<field>}}"
    onFailure:
      retry: 2
```

---

## 12. Resumo por Status

| Status | Count | % |
|---|---|---|
| ✅ Implementado | 18 | 24% |
| 🟡 Fundação (schema/infra) | 10 | 13% |
| ⬜ Planejado | 47 | 63% |
| **Total** | **75** | 100% |

---

## 13. Governança

### Adicionar nova capability

1. Propor RFC amendment com todos os campos obrigatórios
2. Definir plane, provider, dependências
3. Registrar composição em agentes existentes ou novos
4. Atualizar este catálogo

### Deprecar capability

1. Marcar status como `deprecated` com `replacedBy`
2. Garantir que nenhum agente ativo a referencia
3. Manter por 2 versões major antes de remoção

---

## Changelog

| Versão | Data | Alteração |
|---|---|---|
| 1.0.0 | 2026-06-28 | Catálogo inicial — 75 capabilities em 8 planes |

---

## Documentos relacionados

- [RFC-001 — Platform Vision](./RFC-001-Platform-Vision.md)
- [07 — Agentes](../architecture/07-agentes.md)
- [PRD-004A — Architecture Review](../architecture/PRD-004A-architecture-review.md)
- [Roadmap](../roadmap/ROADMAP.md)
