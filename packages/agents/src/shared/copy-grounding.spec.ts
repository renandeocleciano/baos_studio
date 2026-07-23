import { describe, expect, it } from 'vitest';
import { enforcePlannerCopyGrounding, normalizePlannerOutput } from './copy-grounding';
import type { EditorialPlannerLlmOutput } from '../editorial-planner/schema';

const sourceContext = {
  primarySourceUrl: 'https://example.com/article/race-report',
  primarySourceLabel: 'Example Motorsport',
  availableSources: [
    { label: 'Example Motorsport', url: 'https://example.com/article/race-report' },
  ],
};

const baseOutput: EditorialPlannerLlmOutput = {
  editorialTitle: 'Pit strategy reshaped the race',
  summary: 'Summary',
  objective: 'Objective',
  slideCount: 3,
  slides: [
    {
      index: 1,
      body: 'Opening headline\nBody one',
      role: 'opening',
      claim: 'Same claim repeated',
      evidenceText: 'Evidence one',
      sourceUrl: 'https://example.com/article/race-report',
      sourceLabel: 'Example Motorsport',
      supportLevel: 'EXPLICIT',
      evidenceLevel: 'EXPLICIT',
    },
    {
      index: 2,
      body: 'Strategy shift\nBody two',
      role: 'development',
      claim: 'Same claim repeated',
      evidenceText: 'Evidence two',
      sourceUrl: 'https://example.com/article/race-report',
      sourceLabel: 'Example Motorsport',
      supportLevel: 'EXPLICIT',
      evidenceLevel: 'EXPLICIT',
    },
    {
      index: 3,
      body: 'Closing question?\nBody three',
      role: 'conclusion',
      claim: 'Same claim repeated',
      evidenceText: 'Evidence three',
      sourceUrl: 'https://example.com/article/race-report',
      sourceLabel: 'Example Motorsport',
      supportLevel: 'INFERRED',
      evidenceLevel: 'INFERRED',
    },
  ],
  hook: 'Uma leitura possível sobre a corrida',
  cta: 'Na sua leitura, a estratégia foi decisiva?',
  narrative: 'Narrative',
  storyStructure: {
    opening: 'open',
    conflict: 'conflict',
    development: 'dev',
    revelation: 'rev',
    conclusion: 'end',
  },
  conflict: 'conflict',
  revelation: 'revelation',
  keyLearning: 'learning',
  whyNow: 'now',
  hookReasoning: 'hook',
  titleSupportLevel: 'EXPLICIT',
  hookSupportLevel: 'INFERRED',
  groundedClaimsUsed: [
    {
      claim: 'Claim A',
      sourceType: 'FACT',
      sourceReference: 'https://example.com/article/race-report',
      confidence: 0.9,
      supportLevel: 'EXPLICIT',
    },
  ],
  sources: [
    {
      label: 'Example Motorsport',
      url: 'https://example.com/article/race-report',
    },
  ],
  confidence: 0.9,
};

describe('copy grounding', () => {
  it('repairs duplicate slide claims during normalization', () => {
    const normalized = normalizePlannerOutput(baseOutput, sourceContext);
    const keys = normalized.slides.map((slide) => slide.claim.trim().toLowerCase());
    expect(new Set(keys).size).toBe(normalized.slides.length);
    expect(normalized.slides[0]?.claim).toBe('Same claim repeated');
    expect(normalized.slides[1]?.claim).toBe('Strategy shift');
    expect(normalized.slides[2]?.claim).toBe('Closing question?');
  });

  it('passes grounding after duplicate claim repair', () => {
    const normalized = normalizePlannerOutput(baseOutput, sourceContext);
    expect(() => enforcePlannerCopyGrounding(normalized, sourceContext)).not.toThrow();
  });
});
