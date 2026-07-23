export interface KnowledgeExtractionLogContext {
  organizationId?: string;
  contentItemId?: string;
  rawContentId?: string;
  knowledgeId?: string;
  processingVersion?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
  provider?: string;
  model?: string;
  processingTimeMs?: number;
  tokens?: number;
  error?: string;
}

type KnowledgeExtractionLogMessage =
  | 'Knowledge Extraction Started'
  | 'Knowledge Extraction Finished'
  | 'Knowledge Extraction Failed'
  | 'Language detected'
  | 'Model utilized';

export class KnowledgeExtractionLogger {
  info(message: KnowledgeExtractionLogMessage, context: KnowledgeExtractionLogContext): void {
    console.info(message, context);
  }

  error(message: 'Knowledge Extraction Failed', context: KnowledgeExtractionLogContext): void {
    console.error(message, context);
  }
}
