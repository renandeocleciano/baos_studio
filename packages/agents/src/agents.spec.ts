import { describe, expect, it } from 'vitest';
import {
  knowledgeExtractionLlmOutputSchema,
  assertNoEditorialDecisions,
} from './knowledge-extractor/schema';

describe('knowledge-extractor schema', () => {
  it('validates LLM output shape', () => {
    const output = knowledgeExtractionLlmOutputSchema.parse({
      sourceLanguage: 'en',
      targetLanguage: 'pt-BR',
      translatedTitle: 'Título',
      translatedSummary: 'Resumo',
      translatedBody: 'Corpo',
      facts: [{ statement: 'Fato', confidence: 0.9 }],
      entities: [{ name: 'Hamilton', type: 'Driver', confidence: 0.9 }],
      relationships: [],
      events: [],
      people: [],
      organizations: [],
      locations: [],
      products: [],
      topics: ['F1'],
      concepts: [],
      keywords: [],
      timeline: [],
      references: [],
      citations: [],
      knowledgeQuality: 'high',
      technicalDepth: 'medium',
      historicalRelevance: 'low',
      confidenceScore: 0.9,
    });

    expect(() => assertNoEditorialDecisions(output)).not.toThrow();
  });

  it('rejects editorial decisions in output', () => {
    const output = knowledgeExtractionLlmOutputSchema.parse({
      sourceLanguage: 'en',
      targetLanguage: 'pt-BR',
      translatedTitle: 'should publish this meme',
      translatedSummary: 'Resumo',
      translatedBody: 'Corpo',
      facts: [],
      entities: [],
      relationships: [],
      events: [],
      people: [],
      organizations: [],
      locations: [],
      products: [],
      topics: [],
      concepts: [],
      keywords: [],
      timeline: [],
      references: [],
      citations: [],
      knowledgeQuality: 'low',
      technicalDepth: 'low',
      historicalRelevance: 'low',
      confidenceScore: 0.5,
    });

    expect(() => assertNoEditorialDecisions(output)).toThrow(/Editorial decision/);
  });
});
