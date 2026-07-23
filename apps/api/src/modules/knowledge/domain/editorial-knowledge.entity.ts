export type KnowledgeProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface EditorialKnowledgeProps {
  id: string;
  organizationId: string;
  contentItemId: string;
  rawContentId: string;
  sourceLanguage?: string | null;
  targetLanguage?: string | null;
  translatedTitle?: string | null;
  translatedSummary?: string | null;
  translatedBody?: string | null;
  facts: unknown[];
  entities: unknown[];
  relationships: unknown[];
  events: unknown[];
  people: unknown[];
  organizations: unknown[];
  locations: unknown[];
  products: unknown[];
  topics: unknown[];
  concepts: unknown[];
  keywords: unknown[];
  timeline: unknown[];
  references: unknown[];
  citations: unknown[];
  knowledgeQuality?: string | null;
  technicalDepth?: string | null;
  historicalRelevance?: string | null;
  confidenceScore?: number | null;
  llmProvider?: string | null;
  llmModel?: string | null;
  promptVersion?: string | null;
  processingVersion?: string | null;
  processingStatus: KnowledgeProcessingStatus;
  processingError?: string | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export class EditorialKnowledgeEntity {
  constructor(private readonly props: EditorialKnowledgeProps) {}

  get id(): string {
    return this.props.id;
  }

  get contentItemId(): string {
    return this.props.contentItemId;
  }

  get processingStatus(): KnowledgeProcessingStatus {
    return this.props.processingStatus;
  }

  toJSON(): EditorialKnowledgeProps {
    return { ...this.props };
  }
}
