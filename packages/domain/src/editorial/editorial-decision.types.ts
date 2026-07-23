import type { EditorialFormat } from './editorial-package.types';
import type { EditorialRiskLevel, GroundedClaim } from './grounded-claim.types';

export type EditorialTechnicalDepth = 'accessible' | 'intermediate' | 'expert';

export interface AlternativeEditorialAngle {
  angle: string;
  category: string;
  description: string;
  educationalGoal: string;
  selected: boolean;
  rejectionReason?: string;
}

/** Editorial judgment produced before narrative planning (RFC-007 / Sprint A). */
export interface EditorialDecision {
  selectedAngle: string;
  alternativeAngles: AlternativeEditorialAngle[];
  selectionReason: string;
  whyNow: string;
  whyThisMatters: string;
  educationalGoal: string;
  targetAudience: string;
  technicalDepth: EditorialTechnicalDepth;
  emotionalTone: string;
  conflict: string;
  revelation: string;
  keyLearning: string;
  hook: string;
  confidence: number;
  format: EditorialFormat;
  tone: string;
  persona: string;
  groundedClaims: GroundedClaim[];
  unsupportedClaimsRejected: string[];
  editorialRiskLevel: EditorialRiskLevel;
  factConfidence: number;
}

export interface StoryStructure {
  opening: string;
  conflict: string;
  development: string;
  revelation: string;
  conclusion: string;
}
