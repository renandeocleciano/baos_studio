export type KnowledgeNodeType = 'entity' | 'concept' | 'event' | 'topic' | 'unknown';

export interface KnowledgeNodeRecord {
  id: string;
  organizationId: string;
  nodeType: KnowledgeNodeType;
  label: string;
  canonicalEntityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface KnowledgeEdgeRecord {
  id: string;
  organizationId: string;
  sourceNodeId: string;
  targetNodeId: string;
  predicate: string;
  confidence: number | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface EvidenceRecord {
  id: string;
  organizationId: string;
  edgeId: string | null;
  knowledgeNodeId: string | null;
  contentItemId: string | null;
  sourceUrl: string | null;
  sourceLabel: string | null;
  confidence: number | null;
  observedAt: Date | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export interface KnowledgeClusterRecord {
  id: string;
  organizationId: string;
  label: string;
  description: string | null;
  nodeIds: string[];
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
