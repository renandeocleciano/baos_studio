import type { LlmProcessingVersion } from '@baos/llm-gateway';

export interface KnowledgeExtractionInput {
  organizationId: string;
  contentItemId: string;
  rawContentId?: string;
  targetLanguage?: string;
  processingVersion?: string;
  llmProcessingVersion?: LlmProcessingVersion;
}

export interface KnowledgeExtractionResult {
  knowledgeId?: string;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed' | 'skipped';
  error?: string;
  skipped?: boolean;
}

/** Port for the KnowledgeExtractionAgent. */
export interface KnowledgeExtractionAgentPort {
  extract(input: KnowledgeExtractionInput): Promise<KnowledgeExtractionResult>;
}

export const KNOWLEDGE_EXTRACTION_AGENT_PORT = Symbol('KNOWLEDGE_EXTRACTION_AGENT_PORT');
