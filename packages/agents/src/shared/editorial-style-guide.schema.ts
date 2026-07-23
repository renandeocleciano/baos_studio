import { z } from 'zod';

export const editorialStyleGuideSchema = z.object({
  version: z.string().min(1),
  tenant: z.string().min(1),
  voice: z.array(z.string()).min(1),
  forbiddenPhrases: z.array(z.string()).min(1),
  preferredPatterns: z.array(z.string()).min(1),
  hookPatterns: z.array(z.string()).min(1),
  slideWritingRules: z.record(z.string(), z.string()),
  ctaRules: z.array(z.string()).min(1),
  examplesGood: z.array(z.string()).min(1),
  examplesBad: z.array(z.string()).min(1),
});

export type EditorialStyleGuideParsed = z.infer<typeof editorialStyleGuideSchema>;
