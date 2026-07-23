-- PRD-004B: Execution Foundation + Identity Resolution Foundation

-- CreateEnum
CREATE TYPE "CanonicalEntityStatus" AS ENUM ('active', 'merged', 'deprecated');
CREATE TYPE "KnowledgeNodeType" AS ENUM ('entity', 'concept', 'event', 'topic', 'unknown');
CREATE TYPE "ExecutionStatus" AS ENUM ('pending', 'queued', 'running', 'completed', 'failed', 'cancelled');
CREATE TYPE "ExecutionTrigger" AS ENUM ('api', 'cli', 'worker', 'n8n', 'cron', 'workflow');
CREATE TYPE "ExecutionStepStatus" AS ENUM ('pending', 'running', 'completed', 'failed', 'skipped');
CREATE TYPE "ExecutionArtifactType" AS ENUM ('prompt', 'response', 'image', 'video', 'json', 'log', 'tokens', 'cost', 'other');

-- DomainProfile
CREATE TABLE "domain_profiles" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "config" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "domain_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "domain_profiles_organization_id_key" ON "domain_profiles"("organization_id");
CREATE INDEX "domain_profiles_slug_idx" ON "domain_profiles"("slug");

ALTER TABLE "domain_profiles" ADD CONSTRAINT "domain_profiles_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CanonicalEntity
CREATE TABLE "canonical_entities" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "canonical_name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "aliases" JSONB NOT NULL DEFAULT '[]',
    "status" "CanonicalEntityStatus" NOT NULL DEFAULT 'active',
    "confidence" DOUBLE PRECISION,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "canonical_entities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "canonical_entities_organization_id_entity_type_normalized_name_key" ON "canonical_entities"("organization_id", "entity_type", "normalized_name");
CREATE INDEX "canonical_entities_organization_id_canonical_name_idx" ON "canonical_entities"("organization_id", "canonical_name");

ALTER TABLE "canonical_entities" ADD CONSTRAINT "canonical_entities_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CanonicalAlias
CREATE TABLE "canonical_aliases" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "language" TEXT,
    "source" TEXT,
    "confidence" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "canonical_aliases_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "canonical_aliases_organization_id_entity_id_alias_key" ON "canonical_aliases"("organization_id", "entity_id", "alias");
CREATE INDEX "canonical_aliases_organization_id_alias_idx" ON "canonical_aliases"("organization_id", "alias");

ALTER TABLE "canonical_aliases" ADD CONSTRAINT "canonical_aliases_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "canonical_aliases" ADD CONSTRAINT "canonical_aliases_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "canonical_entities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- KnowledgeNode
CREATE TABLE "knowledge_nodes" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "node_type" "KnowledgeNodeType" NOT NULL DEFAULT 'unknown',
    "label" TEXT NOT NULL,
    "canonical_entity_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_nodes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "knowledge_nodes_organization_id_label_idx" ON "knowledge_nodes"("organization_id", "label");
CREATE INDEX "knowledge_nodes_canonical_entity_id_idx" ON "knowledge_nodes"("canonical_entity_id");

ALTER TABLE "knowledge_nodes" ADD CONSTRAINT "knowledge_nodes_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "knowledge_nodes" ADD CONSTRAINT "knowledge_nodes_canonical_entity_id_fkey" FOREIGN KEY ("canonical_entity_id") REFERENCES "canonical_entities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- KnowledgeEdge
CREATE TABLE "knowledge_edges" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "source_node_id" TEXT NOT NULL,
    "target_node_id" TEXT NOT NULL,
    "predicate" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_edges_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "knowledge_edges_organization_id_predicate_idx" ON "knowledge_edges"("organization_id", "predicate");
CREATE INDEX "knowledge_edges_source_node_id_idx" ON "knowledge_edges"("source_node_id");
CREATE INDEX "knowledge_edges_target_node_id_idx" ON "knowledge_edges"("target_node_id");

ALTER TABLE "knowledge_edges" ADD CONSTRAINT "knowledge_edges_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "knowledge_edges" ADD CONSTRAINT "knowledge_edges_source_node_id_fkey" FOREIGN KEY ("source_node_id") REFERENCES "knowledge_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "knowledge_edges" ADD CONSTRAINT "knowledge_edges_target_node_id_fkey" FOREIGN KEY ("target_node_id") REFERENCES "knowledge_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Evidence
CREATE TABLE "evidence" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "edge_id" TEXT,
    "knowledge_node_id" TEXT,
    "content_item_id" TEXT,
    "source_url" TEXT,
    "source_label" TEXT,
    "confidence" DOUBLE PRECISION,
    "observed_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "evidence_organization_id_content_item_id_idx" ON "evidence"("organization_id", "content_item_id");
CREATE INDEX "evidence_edge_id_idx" ON "evidence"("edge_id");

ALTER TABLE "evidence" ADD CONSTRAINT "evidence_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_edge_id_fkey" FOREIGN KEY ("edge_id") REFERENCES "knowledge_edges"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_knowledge_node_id_fkey" FOREIGN KEY ("knowledge_node_id") REFERENCES "knowledge_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- KnowledgeCluster
CREATE TABLE "knowledge_clusters" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "node_ids" JSONB NOT NULL DEFAULT '[]',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_clusters_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "knowledge_clusters_organization_id_label_idx" ON "knowledge_clusters"("organization_id", "label");

ALTER TABLE "knowledge_clusters" ADD CONSTRAINT "knowledge_clusters_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- EditorialMemory
CREATE TABLE "editorial_memories" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "editorial_memories_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "editorial_memories_organization_id_reference_type_reference_id_idx" ON "editorial_memories"("organization_id", "reference_type", "reference_id");

ALTER TABLE "editorial_memories" ADD CONSTRAINT "editorial_memories_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Execution
CREATE TABLE "executions" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "agent_id" TEXT,
    "queue_name" TEXT,
    "status" "ExecutionStatus" NOT NULL DEFAULT 'pending',
    "trigger" "ExecutionTrigger" NOT NULL DEFAULT 'api',
    "input" JSONB NOT NULL DEFAULT '{}',
    "output" JSONB,
    "error" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "executions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "executions_organization_id_created_at_idx" ON "executions"("organization_id", "created_at" DESC);
CREATE INDEX "executions_status_idx" ON "executions"("status");

ALTER TABLE "executions" ADD CONSTRAINT "executions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ExecutionStep
CREATE TABLE "execution_steps" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "step_index" INTEGER NOT NULL,
    "agent_id" TEXT NOT NULL,
    "status" "ExecutionStepStatus" NOT NULL DEFAULT 'pending',
    "input" JSONB,
    "output" JSONB,
    "error" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "execution_steps_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "execution_steps_execution_id_step_index_idx" ON "execution_steps"("execution_id", "step_index");

ALTER TABLE "execution_steps" ADD CONSTRAINT "execution_steps_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ExecutionArtifact
CREATE TABLE "execution_artifacts" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "step_id" TEXT,
    "artifact_type" "ExecutionArtifactType" NOT NULL,
    "label" TEXT,
    "content" JSONB,
    "text_content" TEXT,
    "mime_type" TEXT,
    "storage_path" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "execution_artifacts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "execution_artifacts_execution_id_idx" ON "execution_artifacts"("execution_id");
CREATE INDEX "execution_artifacts_step_id_idx" ON "execution_artifacts"("step_id");

ALTER TABLE "execution_artifacts" ADD CONSTRAINT "execution_artifacts_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "execution_artifacts" ADD CONSTRAINT "execution_artifacts_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "execution_steps"("id") ON DELETE SET NULL ON UPDATE CASCADE;
