export type CanonicalEntityStatus = 'active' | 'merged' | 'deprecated';

export interface CanonicalEntityRecord {
  id: string;
  organizationId: string;
  entityType: string;
  canonicalName: string;
  normalizedName: string;
  aliases: string[];
  status: CanonicalEntityStatus;
  confidence: number | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CanonicalAliasRecord {
  id: string;
  organizationId: string;
  entityId: string;
  alias: string;
  language: string | null;
  source: string | null;
  confidence: number | null;
  createdAt: Date;
}
