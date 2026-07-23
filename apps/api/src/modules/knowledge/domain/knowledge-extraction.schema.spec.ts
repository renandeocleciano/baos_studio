import { describe, expect, it } from 'vitest';
import {
  assertNoEditorialDecisions,
  validateKnowledgeExtractionOutput,
} from './knowledge-extraction.schema';

const validOutput = {
  sourceLanguage: 'en',
  targetLanguage: 'pt-BR',
  translatedTitle: 'Título em português',
  translatedSummary: 'Resumo em português',
  translatedBody: 'Corpo em português',
  facts: [{ statement: 'Fato verificável', confidence: 0.9 }],
  entities: [{ name: 'Verstappen', type: 'Driver', confidence: 0.95 }],
  relationships: [{ subject: 'Verstappen', predicate: 'DRIVES_FOR', object: 'Red Bull' }],
  events: [],
  people: ['Verstappen'],
  organizations: ['Red Bull'],
  locations: ['Monza'],
  products: [],
  topics: ['Formula 1'],
  concepts: ['downforce'],
  keywords: ['F1'],
  timeline: [{ label: 'Race start', description: 'Lights out' }],
  references: [{ url: 'https://example.com', label: 'source' }],
  citations: [],
  knowledgeQuality: 'high',
  technicalDepth: 'medium',
  historicalRelevance: 'low',
  confidenceScore: 0.88,
};

describe('knowledgeExtractionOutputSchema', () => {
  it('accepts valid structured knowledge JSON', () => {
    const result = validateKnowledgeExtractionOutput(validOutput);
    expect(result.targetLanguage).toBe('pt-BR');
    expect(result.facts[0]?.confidence).toBe(0.9);
  });

  it('rejects invalid JSON shape', () => {
    expect(() => validateKnowledgeExtractionOutput({ title: 'x' })).toThrow();
  });

  it('rejects editorial decisions in output', () => {
    expect(() =>
      assertNoEditorialDecisions({
        ...validOutput,
        translatedSummary: 'We should publish this as a meme on Instagram',
      }),
    ).toThrow('Editorial decision detected');
  });
});
