# 07 — Agentes

Modelo de agentes da plataforma BAOS Studio: definição, registry, runtime, prompts e composição.

---

## 1. O que é um agente no BAOS Studio

Um **agente** é uma unidade executora especializada com:

- Identificador único e versionado
- Contrato de entrada (input schema)
- Contrato de saída (output schema)
- Capability associada (Collector, Knowledge, Intelligence, Editorial, Art)
- Implementação (prompt chain, heurística, ou híbrido)

**O que um agente NÃO é:**

- Um chatbot autônomo sem contrato
- Um wrapper genérico de LLM
- Um substituto para workflow step

**Justificativa:** Agentes determinísticos com contratos explícitos são testáveis, auditáveis e composíveis. Agentes autônomos opacos são anti-pattern para plataforma editorial que exige accountability.

---

## 2. Modelo de agente

```typescript
// Conceitual — não é código de implementação
interface AgentDefinition {
  id: string; // "editorial.writer.v1"
  version: string; // semver
  capability: AgentCapability;
  description: string;
  inputSchema: JSONSchema; // Zod-compatible
  outputSchema: JSONSchema;
  promptTemplateId?: string; // ref Prompt Registry
  modelPolicy: ModelPolicy;
  timeout: Duration;
  retryPolicy: RetryPolicy;
  implementation: 'llm' | 'heuristic' | 'hybrid';
}
```

**Justificativa:** Schema versionado permite evolução sem breaking changes — novo agent ID (`v2`) coexiste com `v1`.

---

## 3. Agent Registry

Repositório central de definições de agentes.

### 3.1 Escopo

| Escopo       | Descrição                                        | Exemplo                          |
| ------------ | ------------------------------------------------ | -------------------------------- |
| **Platform** | Agentes built-in, disponíveis a todos os tenants | `knowledge.entity-extractor.v1`  |
| **Tenant**   | Override ou extensão customizada                 | `editorial.writer.box-aberto.v1` |

### 3.2 Resolução

```
workflow step referencia agentId
        │
        ▼
AgentRegistry.resolve(agentId, organizationId)
        │
        ├── tenant-specific override? → use tenant agent
        └── else → use platform agent
```

**Justificativa:** Platform library garante baseline funcional. Tenants customizam via override, não fork de codebase.

### 3.3 Metadados registrados

| Campo        | Descrição                              |
| ------------ | -------------------------------------- |
| id           | Identificador único                    |
| version      | Semver                                 |
| capability   | Departamento/capability                |
| status       | `active`, `deprecated`, `experimental` |
| inputSchema  | JSON Schema                            |
| outputSchema | JSON Schema                            |
| avgLatencyMs | Benchmark interno                      |
| avgCostUsd   | Custo médio por execução               |
| deprecatedBy | ID do agent sucessor (se deprecated)   |

---

## 4. Agent Runtime

Executor que resolve, valida e executa agentes.

### 4.1 Fluxo de execução

```
1. Recebe { agentId, input, runContext }
2. Resolve AgentDefinition (registry)
3. Valida input contra inputSchema → fail fast se inválido
4. Resolve prompt (Prompt Registry) se LLM agent
5. Check TokenBudget → reject se over quota
6. Executa (LLM via Gateway | heurística)
7. Valida output contra outputSchema
8. Registra RunEvent com metadata (tokens, cost, latency)
9. Retorna structured output
```

### 4.2 RunContext

Contexto propagado a todo agent durante execução:

| Campo            | Descrição                            |
| ---------------- | ------------------------------------ |
| runId            | Run parent                           |
| stepId           | Step atual                           |
| organizationId   | Tenant                               |
| domainProfile    | Config snapshot (read-only)          |
| traceId          | OpenTelemetry trace                  |
| priorStepOutputs | Outputs de steps anteriores (scoped) |

**Justificativa:** RunContext dá ao agent acesso a config e histórico do pipeline sem acoplamento direto a outros services.

---

## 5. Catálogo de agentes (platform library)

### 5.1 Ingestion / Collector

| Agent ID                  | Função                   | Implementation |
| ------------------------- | ------------------------ | -------------- |
| `collect.rss-fetcher.v1`  | Fetch e parse RSS        | Heuristic      |
| `collect.deduplicator.v1` | Dedup por externalId     | Heuristic      |
| `collect.normalizer.v1`   | Limpa HTML, extrai texto | Heuristic      |

**Justificativa:** Coleta inicial é heurística (sem LLM) — mais barato, determinístico, testável.

### 5.2 Knowledge

| Agent ID                         | Função                          | Implementation   |
| -------------------------------- | ------------------------------- | ---------------- |
| `knowledge.entity-extractor.v1`  | Extrai entidades de RawItem     | LLM (structured) |
| `knowledge.fact-extractor.v1`    | Extrai fatos de RawItem         | LLM (structured) |
| `knowledge.relation-linker.v1`   | Cria relações entre entidades   | LLM (structured) |
| `knowledge.entity-resolver.v1`   | Merge/dedup entidades similares | Hybrid           |
| `knowledge.source-attributor.v1` | Garante attribution links       | Heuristic        |

**Justificativa:** Extração de knowledge usa LLM structured output — precisa de nuance linguística. Entity resolver híbrido: embedding similarity + LLM confirmation.

### 5.3 Intelligence

| Agent ID                               | Função                 | Implementation        |
| -------------------------------------- | ---------------------- | --------------------- |
| `intelligence.trend-scorer.v1`         | Score de relevância    | Hybrid                |
| `intelligence.urgency-classifier.v1`   | breaking/high/normal   | LLM (structured)      |
| `intelligence.topic-clusterer.v1`      | Agrupa items similares | Heuristic (embedding) |
| `intelligence.performance-analyzer.v1` | Interpreta métricas    | LLM (structured)      |

**Justificativa:** Trend scorer híbrido — heurísticas (volume, recency, source weight) + LLM para rationale. Evita LLM call para cada raw item.

### 5.4 Editorial

| Agent ID                       | Função                        | Implementation              |
| ------------------------------ | ----------------------------- | --------------------------- |
| `editorial.prioritizer.v1`     | Seleciona top candidates      | Heuristic (score threshold) |
| `editorial.brief-generator.v1` | Gera ContentBrief             | LLM (structured)            |
| `editorial.writer.v1`          | Gera ContentDraft             | LLM (structured)            |
| `editorial.fact-checker.v1`    | Valida fatos contra knowledge | Hybrid                      |
| `editorial.copy-adapter.v1`    | Adapta copy por canal         | LLM (structured)            |

**Justificativa:** Fact-checker é agent crítico — valida draft contra Fact IDs do knowledge graph. Hybrid: query facts + LLM verifica consistência.

### 5.5 Art

| Agent ID                   | Função                     | Implementation    |
| -------------------------- | -------------------------- | ----------------- |
| `art.template-filler.v1`   | Preenche slots de template | LLM (structured)  |
| `art.image-generator.v1`   | Gera imagem via DALL-E/etc | LLM (image)       |
| `art.carousel-composer.v1` | Compõe slides de carrossel | Hybrid            |
| `art.brand-validator.v1`   | Valida aderência visual    | Heuristic (rules) |

**Justificativa:** Image generator usa modelPolicy específico (image model). Separado de text models.

---

## 6. Model Policy por agente

```yaml
# Exemplo: editorial.writer.v1
modelPolicy:
  primary:
    provider: anthropic
    model: claude-sonnet-4-20250514
    maxTokens: 4096
  fallback:
    provider: openai
    model: gpt-4o
    maxTokens: 4096
  budget:
    maxCostUsd: 0.10
    maxTokens: 8000
  temperature: 0.7
  structuredOutput: true
```

**Justificativa:** Policy por agent (não global) permite otimizar custo/qualidade por task. Writer usa model capaz; classifier usa model barato.

---

## 7. Prompt Registry

### 7.1 Estrutura de prompt template

```yaml
id: editorial.writer.v1
version: '1.2.0'
capability: editorial
template: |
  You are an editorial writer for {{domainProfile.voice.tone}} content.
  Language: {{domainProfile.voice.language}}

  Write a {{input.targetChannel}} post about:
  Topic: {{input.topic}}
  Angle: {{input.angle}}

  Key facts (MUST include all):
  {{#each input.keyFacts}}
  - {{this.text}} (source: {{this.sourceId}})
  {{/each}}

  Constraints:
  - Max length: {{input.constraints.maxLength}}
  - Include source attribution
  - Do NOT invent facts not in key facts

variables:
  - domainProfile.voice.tone
  - domainProfile.voice.language
  - input.topic
  - input.angle
  - input.keyFacts
  - input.targetChannel
  - input.constraints.maxLength

outputSchema: editorial.writer.output.v1
```

### 7.2 Versionamento

- Prompts versionados por semver
- Agent referencia prompt por ID + version pin (ou `latest` em dev)
- Tenant override: mesmo ID, conteúdo customizado, scoped por organizationId

**Justificativa:** Prompts são ativos de IP do tenant. Versionamento permite rollback quando nova versão degrada qualidade.

---

## 8. Composição de agentes em workflows

Agentes não se chamam diretamente — Workflow Engine invoca via step definition:

```yaml
# Exemplo: step em workflow
- id: generate-draft
  type: agent
  agent: editorial.writer.v1
  input:
    topic: '{{steps.generate-brief.output.topic}}'
    angle: '{{steps.generate-brief.output.angle}}'
    keyFacts: '{{steps.generate-brief.output.keyFacts}}'
    targetChannel: '{{workflow.params.channel}}'
    constraints:
      maxLength: 500
  onFailure:
    retry: 2
    fallbackAgent: editorial.writer.v1 # same, different model via policy
```

**Justificativa:** Workflow é orquestrador; agent é executor. Separação permite trocar agent em workflow sem alterar agent code.

---

## 9. Structured Output

Todo agent LLM retorna JSON validado contra outputSchema:

```json
// editorial.writer.v1 output
{
  "title": "Verstappen domina treino livre em Mônaco",
  "body": "Max Verstappen liderou...",
  "hashtags": ["#F1", "#MonacoGP"],
  "sourceAttributions": [{ "factId": "uuid", "rawItemId": "uuid" }],
  "confidence": 0.92
}
```

**Validação:** Zod schema no OutputValidator. Falha → retry (1x) → fallback model → fail step.

**Justificativa:** Structured output elimina parsing frágil de free text. SourceAttributions no output são auditáveis.

---

## 10. Agentes e human-in-the-loop

| Agent                  | Gate humano? | Motivo                         |
| ---------------------- | ------------ | ------------------------------ |
| collect.*              | Não          | Operação automática            |
| knowledge.*            | Não          | Enrichment automático          |
| intelligence.*         | Não          | Scoring automático             |
| editorial.prioritizer  | Não          | Seleção automática (threshold) |
| editorial.writer       | Não          | Gera draft, não publica        |
| editorial.fact-checker | Não          | Validação automática           |
| **Approval gate**      | **Sim**      | Workflow gate, não agent       |
| art.*                  | Não (Fase 1) | Fase 2: optional preview gate  |
| publish.*              | Configurável | `auto_publish: false` default  |

**Justificativa:** Human gate é step de workflow (gate), não responsabilidade de agent. Mantém agents puros e testáveis.

---

## 11. Testing de agentes

| Nível            | O quê                    | Como                               |
| ---------------- | ------------------------ | ---------------------------------- |
| Schema           | Input/output validation  | Unit tests com fixtures            |
| Heuristic agents | Lógica determinística    | Unit tests                         |
| LLM agents       | Qualidade de output      | Evaluation suite (golden datasets) |
| Integration      | Agent + Gateway + Prompt | Integration tests (mock provider)  |
| E2E              | Agent in workflow        | Workflow test com mock LLM         |

**Justificativa:** LLM agents não são fully deterministic — evaluation suite com golden inputs/outputs detecta regressões de prompt/model.

---

## 12. Anti-patterns proibidos

| Anti-pattern                                | Motivo                                      |
| ------------------------------------------- | ------------------------------------------- |
| Agent chama outro agent diretamente         | Orquestração é responsabilidade do workflow |
| Prompt hardcoded no handler                 | Deve estar no Prompt Registry               |
| LLM provider import fora do Gateway         | Acoplamento de provider                     |
| Agent sem outputSchema                      | Output não validável                        |
| Agent com lógica de publicação              | Viola bounded context                       |
| "Super agent" que faz collect+write+publish | Indivisível, untestable, un-auditable       |

---

## 13. Evolução do catálogo

| Fase   | Agentes mínimos                                                                    |
| ------ | ---------------------------------------------------------------------------------- |
| Fase 0 | collect.*, knowledge.entity-extractor, knowledge.fact-extractor                    |
| Fase 1 | + intelligence.trend-scorer, editorial.*, art.template-filler, art.image-generator |
| Fase 2 | + art.carousel-composer, editorial.fact-checker, intelligence.performance-analyzer |
| Fase 3 | + art.video-composer (novo)                                                        |

**Justificativa:** Catálogo cresce com fases. Não registrar agentes especulativos — cada agent deve ter workflow que o invoca.
