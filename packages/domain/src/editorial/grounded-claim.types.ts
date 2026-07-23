export const CLAIM_SOURCE_TYPES = [
  'FACT',
  'RELATIONSHIP',
  'EVENT',
  'CITATION',
  'REFERENCE',
  'CONTENT_ITEM',
] as const;

export type ClaimSourceType = (typeof CLAIM_SOURCE_TYPES)[number];

export const CLAIM_SUPPORT_LEVELS = ['EXPLICIT', 'INFERRED', 'UNSUPPORTED'] as const;

export type ClaimSupportLevel = (typeof CLAIM_SUPPORT_LEVELS)[number];

export const EDITORIAL_RISK_LEVELS = ['low', 'medium', 'high'] as const;

export type EditorialRiskLevel = (typeof EDITORIAL_RISK_LEVELS)[number];

/** Factual claim traced to knowledge with explicit support discipline (Sprint B). */
export interface GroundedClaim {
  claim: string;
  sourceType: ClaimSourceType;
  sourceReference: string;
  confidence: number;
  supportLevel: ClaimSupportLevel;
}
