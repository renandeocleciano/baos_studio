import { z } from 'zod';

export const CLAIM_SOURCE_TYPES = [
  'FACT',
  'RELATIONSHIP',
  'EVENT',
  'CITATION',
  'REFERENCE',
  'CONTENT_ITEM',
] as const;

export const CLAIM_SUPPORT_LEVELS = ['EXPLICIT', 'INFERRED', 'UNSUPPORTED'] as const;

export const EDITORIAL_RISK_LEVELS = ['low', 'medium', 'high'] as const;

export const claimSourceTypeSchema = z.enum(CLAIM_SOURCE_TYPES);
export const claimSupportLevelSchema = z.enum(CLAIM_SUPPORT_LEVELS);
export const editorialRiskLevelSchema = z.enum(EDITORIAL_RISK_LEVELS);

export const groundedClaimSchema = z.object({
  claim: z.string().min(1),
  sourceType: claimSourceTypeSchema,
  sourceReference: z.string().min(1),
  confidence: z.number().min(0).max(1),
  supportLevel: claimSupportLevelSchema,
});

export const factGroundingFieldsSchema = z.object({
  groundedClaims: z.array(groundedClaimSchema).min(1),
  unsupportedClaimsRejected: z.array(z.string()).default([]),
  editorialRiskLevel: editorialRiskLevelSchema,
  factConfidence: z.number().min(0).max(1),
});

export type GroundedClaimParsed = z.infer<typeof groundedClaimSchema>;
