# BAOS Studio — Documentação de Arquitetura

Plataforma de operação editorial autônoma multi-tenant para empresas de mídia.

**Versão:** 1.0.0  
**Status:** Foundation (pré-implementação)  
**Última atualização:** 2026-06-28

---

## Propósito desta documentação

Esta documentação define a arquitetura técnica completa do BAOS Studio antes de qualquer implementação. Todo decisório aqui registrado possui justificativa explícita e deve ser tratado como contrato arquitetural até revisão formal via ADR.

---

## Princípios fundamentais

| Princípio                        | Descrição                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Tenant-first**                 | Toda entidade de negócio pertence a uma organização. Multi-tenancy não é feature futura — é constraint estrutural. |
| **Domain-agnostic**              | Nenhuma regra de negócio acoplada a um nicho (F1, MotoGP, etc.). Nichos são configuração (`DomainProfile`).        |
| **Determinismo sobre autonomia** | Pipelines explícitos e auditáveis precedem agentes autônomos opacos.                                               |
| **Contratos explícitos**         | Agentes, workflows e integrações comunicam via schemas versionados.                                                |
| **Evolução incremental**         | Modular monolith primeiro; extração para serviços apenas quando houver pressão operacional comprovada.             |

---

## Índice de documentos

| #   | Documento                                             | Conteúdo                                                   |
| --- | ----------------------------------------------------- | ---------------------------------------------------------- |
| 01  | [Visão Geral](./01-visao-geral.md)                    | Produto, escopo, stakeholders, capacidades, fases          |
| 02  | [Arquitetura](./02-arquitetura.md)                    | Visão C4, camadas, deployment, infraestrutura              |
| 03  | [Componentes](./03-componentes.md)                    | Inventário de componentes, responsabilidades, dependências |
| 04  | [Bounded Contexts](./04-bounded-contexts.md)          | Contextos delimitados, mapa de contexto, integração        |
| 05  | [Módulos](./05-modulos.md)                            | Estrutura NestJS, packages, boundaries internos            |
| 06  | [Fluxo de Dados](./06-fluxo-de-dados.md)              | Pipelines end-to-end, eventos, estados, ciclo de vida      |
| 07  | [Agentes](./07-agentes.md)                            | Modelo de agentes, registry, runtime, prompts              |
| 08  | [Comunicação entre Serviços](./08-comunicacao.md)     | Sync/async, filas, contratos, integrações externas         |
| 09  | [Convenções](./09-convencoes.md)                      | Naming, estrutura, schemas, logs, erros                    |
| 10  | [Padrões Arquiteturais](./10-padroes.md)              | Patterns adotados e anti-patterns proibidos                |
| 11  | [Decisões Técnicas (ADRs)](./11-decisoes-tecnicas.md) | Registro consolidado de ADRs com justificativas            |
| 12  | [Modelo de Dados](./12-modelo-de-dados.md)            | Aggregates, ER, índices, RLS, retenção                     |

---

## Glossário

| Termo             | Definição                                                         |
| ----------------- | ----------------------------------------------------------------- |
| **Tenant**        | Organização cliente da plataforma (ex.: Box Aberto).              |
| **DomainProfile** | Configuração de nicho: taxonomia, fontes, tom, canais, políticas. |
| **Capability**    | Função de negócio da plataforma (Collector, Editorial, etc.).     |
| **Agent**         | Unidade executora especializada com contrato de entrada/saída.    |
| **Workflow**      | Definição declarativa de pipeline (DAG de steps).                 |
| **Run**           | Instância de execução de um workflow.                             |
| **Artifact**      | Produto gerado (texto, imagem, carrossel, vídeo).                 |
| **Publication**   | Entrega de um artifact a um canal externo.                        |

---

## Primeiro tenant de validação

**Box Aberto** é o ambiente de validação inicial. Toda configuração específica de F1/MotoGP reside em `configs/tenants/box-aberto/` como dados — nunca em código de domínio.

---

## Mapa da documentação

```
01 Visão Geral ──────► O quê, por quê, fases, stack
02 Arquitetura ──────► C4, camadas, deploy, multi-tenancy
03 Componentes ──────► Inventário e dependências
04 Bounded Contexts ─► DDD, context map, integração
05 Módulos ──────────► Monorepo, NestJS, packages
06 Fluxo de Dados ───► Pipelines, estados, eventos
07 Agentes ──────────► Registry, runtime, catálogo
08 Comunicação ──────► Sync/async, filas, API, webhooks
09 Convenções ───────► Naming, logs, erros, DB, API
10 Padrões ──────────► Patterns adotados e proibidos
11 ADRs ─────────────► Decisões técnicas justificadas
12 Modelo de Dados ─► Aggregates, ER, índices, RLS
```

Leitura recomendada para onboarding técnico: **01 → 02 → 04 → 11 → 06**.

**Roadmap de implementação:** [ROADMAP.md](../roadmap/ROADMAP.md) — 26 sprints com entregáveis incrementais.

**Estrutura do monorepo:** [ESTRUTURA.md](../monorepo/ESTRUTURA.md) — Turborepo, apps, packages, infra.

---

## Revisão e governança

- Alterações arquiteturais significativas exigem novo ADR em `11-decisoes-tecnicas.md`.
- ADRs rejeitados permanecem documentados com motivo.
- Implementação não pode divergir da arquitetura aprovada sem ADR de supersessão.
