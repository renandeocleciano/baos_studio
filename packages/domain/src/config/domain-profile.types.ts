export interface DomainProfileConfig {
  taxonomy?: Array<{ id: string; label: string; children?: string[] }>;
  entityTypes?: string[];
  sources?: Array<{ type: string; url?: string; id?: string }>;
  voice?: {
    tone?: string;
    language?: string;
  };
  policies?: Record<string, unknown>;
  channels?: Array<{ id: string; type: string; config?: Record<string, unknown> }>;
  [key: string]: unknown;
}

export interface DomainProfileRecord {
  id: string;
  organizationId: string;
  slug: string;
  name: string;
  version: string;
  config: DomainProfileConfig;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
