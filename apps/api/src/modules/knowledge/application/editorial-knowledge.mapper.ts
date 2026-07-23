import type { EditorialKnowledge, KnowledgeProcessingStatus } from '@baos/database';

export interface EditorialKnowledgeResponse {
  id: string;
  organizationId: string;
  contentItemId: string;
  rawContentId: string;
  sourceLanguage: string | null;
  targetLanguage: string | null;
  translatedTitle: string | null;
  translatedSummary: string | null;
  translatedBody: string | null;
  facts: unknown;
  entities: unknown;
  relationships: unknown;
  events: unknown;
  people: unknown;
  organizations: unknown;
  locations: unknown;
  products: unknown;
  topics: unknown;
  concepts: unknown;
  keywords: unknown;
  timeline: unknown;
  references: unknown;
  citations: unknown;
  knowledgeQuality: string | null;
  technicalDepth: string | null;
  historicalRelevance: string | null;
  confidenceScore: number | null;
  llmProvider: string | null;
  llmModel: string | null;
  promptVersion: string | null;
  processingVersion: string | null;
  processingStatus: KnowledgeProcessingStatus;
  processingError: string | null;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
}

export function toEditorialKnowledgeResponse(
  record: EditorialKnowledge,
): EditorialKnowledgeResponse {
  return {
    id: record.id,
    organizationId: record.organizationId,
    contentItemId: record.contentItemId,
    rawContentId: record.rawContentId,
    sourceLanguage: record.sourceLanguage,
    targetLanguage: record.targetLanguage,
    translatedTitle: record.translatedTitle,
    translatedSummary: record.translatedSummary,
    translatedBody: record.translatedBody,
    facts: record.facts,
    entities: record.entities,
    relationships: record.relationships,
    events: record.events,
    people: record.people,
    organizations: record.organizations,
    locations: record.locations,
    products: record.products,
    topics: record.topics,
    concepts: record.concepts,
    keywords: record.keywords,
    timeline: record.timeline,
    references: record.references,
    citations: record.citations,
    knowledgeQuality: record.knowledgeQuality,
    technicalDepth: record.technicalDepth,
    historicalRelevance: record.historicalRelevance,
    confidenceScore: record.confidenceScore,
    llmProvider: record.llmProvider,
    llmModel: record.llmModel,
    promptVersion: record.promptVersion,
    processingVersion: record.processingVersion,
    processingStatus: record.processingStatus,
    processingError: record.processingError,
    metadata: record.metadata,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
