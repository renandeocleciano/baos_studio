import { z } from 'zod';

const factSchema = z.object({
  statement: z.string(),
  confidence: z.number().min(0).max(1),
  source: z.string().optional(),
});

const entitySchema = z.object({
  name: z.string(),
  type: z.enum([
    'Person',
    'Organization',
    'Team',
    'Driver',
    'Track',
    'Championship',
    'Product',
    'Technology',
    'Concept',
    'Event',
    'Unknown',
  ]),
  confidence: z.number().min(0).max(1).optional(),
});

const relationshipSchema = z.object({
  subject: z.string(),
  predicate: z.string(),
  object: z.string(),
  confidence: z.number().min(0).max(1).optional(),
});

const timelineEventSchema = z.object({
  date: z.string().optional(),
  label: z.string(),
  description: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
});

const referenceSchema = z.object({
  url: z.string().optional(),
  label: z.string().optional(),
  type: z.string().optional(),
});

export const knowledgeExtractionInputSchema = z.object({
  contentItemId: z.string().uuid(),
  rawContentId: z.string().uuid().optional(),
  targetLanguage: z.string().optional(),
  processingVersion: z.string().optional(),
  force: z.boolean().optional(),
});

export const knowledgeExtractionOutputSchema = z
  .object({
    knowledgeId: z.string().uuid(),
    processingStatus: z.enum(['completed', 'failed', 'skipped']),
    error: z.string().optional(),
    skipped: z.boolean().optional(),
  })
  .strict();

export const knowledgeExtractionLlmOutputSchema = z
  .object({
    sourceLanguage: z.string(),
    targetLanguage: z.literal('pt-BR'),
    translatedTitle: z.string(),
    translatedSummary: z.string(),
    translatedBody: z.string(),
    facts: z.array(factSchema).default([]),
    entities: z.array(entitySchema).default([]),
    relationships: z.array(relationshipSchema).default([]),
    events: z.array(z.record(z.unknown())).default([]),
    people: z.array(z.string()).default([]),
    organizations: z.array(z.string()).default([]),
    locations: z.array(z.string()).default([]),
    products: z.array(z.string()).default([]),
    topics: z.array(z.string()).default([]),
    concepts: z.array(z.string()).default([]),
    keywords: z.array(z.string()).default([]),
    timeline: z.array(timelineEventSchema).default([]),
    references: z.array(referenceSchema).default([]),
    citations: z.array(referenceSchema).default([]),
    knowledgeQuality: z.enum(['low', 'medium', 'high']),
    technicalDepth: z.enum(['low', 'medium', 'high']),
    historicalRelevance: z.enum(['low', 'medium', 'high']),
    confidenceScore: z.number().min(0).max(1),
  })
  .strict();

export type KnowledgeExtractionInput = z.infer<typeof knowledgeExtractionInputSchema>;
export type KnowledgeExtractionOutput = z.infer<typeof knowledgeExtractionOutputSchema>;
export type KnowledgeExtractionLlmOutput = z.infer<typeof knowledgeExtractionLlmOutputSchema>;

export function validateKnowledgeExtractionLlmOutput(value: unknown): KnowledgeExtractionLlmOutput {
  return knowledgeExtractionLlmOutputSchema.parse(value);
}

export function assertNoEditorialDecisions(output: KnowledgeExtractionLlmOutput): void {
  const serialized = JSON.stringify(output).toLowerCase();
  const forbidden = [
    'should publish',
    'deve publicar',
    'publish this',
    'meme',
    'carrossel',
    'carousel',
    'formato editorial',
    'editorial format',
    'recommend publishing',
  ];

  for (const phrase of forbidden) {
    if (serialized.includes(phrase)) {
      throw new Error(`Editorial decision detected in knowledge output: "${phrase}"`);
    }
  }
}
