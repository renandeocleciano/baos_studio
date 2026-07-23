import { z } from 'zod';
import { EDITORIAL_FORMATS } from '@baos/domain';
import { factGroundingFieldsSchema } from './grounded-claim.schema';
import { computeFactConfidence } from './fact-grounding';

export const technicalDepthSchema = z.enum(['accessible', 'intermediate', 'expert']);

const booleanLike = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === 'yes' || normalized === 'sim') return true;
    if (normalized === 'false' || normalized === 'no' || normalized === 'não' || normalized === 'nao') {
      return false;
    }
  }
  if (value === 1) return true;
  if (value === 0) return false;
  return value;
}, z.boolean());

export const alternativeAngleSchema = z.object({
  angle: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  educationalGoal: z.string().min(1),
  selected: booleanLike,
  rejectionReason: z.string().optional(),
});

export const editorialDecisionCoreSchema = z.object({
  selectedAngle: z.string().min(1),
  alternativeAngles: z.array(alternativeAngleSchema).min(5).max(10),
  selectionReason: z.string().min(1),
  whyNow: z.string().min(1),
  whyThisMatters: z.string().min(1),
  educationalGoal: z.string().min(1),
  targetAudience: z.string().min(1),
  technicalDepth: technicalDepthSchema,
  emotionalTone: z.string().min(1),
  conflict: z.string().min(1),
  revelation: z.string().min(1),
  keyLearning: z.string().min(1),
  hook: z.string().min(1),
  confidence: z.number().min(0).max(1),
});

export const editorialDecisionSchema = editorialDecisionCoreSchema
  .extend({
    format: z.enum(EDITORIAL_FORMATS),
    tone: z.string().min(1),
    persona: z.string().min(1),
  })
  .merge(factGroundingFieldsSchema);

export const storyStructureSchema = z.object({
  opening: z.string().min(1),
  conflict: z.string().min(1),
  development: z.string().min(1),
  revelation: z.string().min(1),
  conclusion: z.string().min(1),
});

export type EditorialDecisionParsed = z.infer<typeof editorialDecisionSchema>;

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ');
}

function anglesMatch(a: string, b: string): boolean {
  const left = normalizeText(a);
  const right = normalizeText(b);
  if (!left || !right) return false;
  return left === right || left.includes(right) || right.includes(left);
}

function similarityScore(a: string, b: string): number {
  const left = normalizeText(a);
  const right = normalizeText(b);
  if (left === right) return 1;
  if (left.includes(right) || right.includes(left)) return 0.9;
  const leftTokens = new Set(left.split(' '));
  const rightTokens = new Set(right.split(' '));
  let overlap = 0;
  for (const token of leftTokens) {
    if (rightTokens.has(token)) overlap += 1;
  }
  return overlap / Math.max(leftTokens.size, rightTokens.size, 1);
}

/** Repairs common LLM inconsistencies before downstream use. */
export function normalizeEditorialDecision(
  decision: EditorialDecisionParsed,
): EditorialDecisionParsed {
  const angles = decision.alternativeAngles.map((entry) => ({ ...entry }));

  let selectedIndexes = angles
    .map((entry, index) => (entry.selected ? index : -1))
    .filter((index) => index >= 0);

  if (selectedIndexes.length === 0) {
    let bestIndex = 0;
    let bestScore = -1;
    angles.forEach((entry, index) => {
      const score = similarityScore(decision.selectedAngle, entry.angle);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    });
    selectedIndexes = [bestIndex];
  }

  if (selectedIndexes.length > 1) {
    let bestIndex = selectedIndexes[0]!;
    let bestScore = -1;
    for (const index of selectedIndexes) {
      const score = similarityScore(decision.selectedAngle, angles[index]!.angle);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    }
    selectedIndexes = [bestIndex];
  }

  const selectedIndex = selectedIndexes[0]!;
  const normalized = angles.map((entry, index) => {
    const selected = index === selectedIndex;
    return {
      ...entry,
      selected,
      rejectionReason: selected
        ? undefined
        : entry.rejectionReason?.trim() || 'Rejeitado em favor de um ângulo com maior valor editorial',
    };
  });

  const selectedAngle = normalized[selectedIndex]!.angle;

  const withAngles = {
    ...decision,
    selectedAngle,
    alternativeAngles: normalized,
  };

  return normalizeFactGrounding(withAngles);
}

function inferEditorialRiskLevel(
  claims: EditorialDecisionParsed['groundedClaims'],
): EditorialDecisionParsed['editorialRiskLevel'] {
  const explicit = claims.filter((c) => c.supportLevel === 'EXPLICIT').length;
  const inferred = claims.filter((c) => c.supportLevel === 'INFERRED').length;
  const unsupported = claims.filter((c) => c.supportLevel === 'UNSUPPORTED').length;

  if (unsupported > explicit || (inferred > explicit * 2 && explicit === 0)) return 'high';
  if (inferred > explicit) return 'medium';
  return 'low';
}

export function normalizeFactGrounding(
  decision: EditorialDecisionParsed,
): EditorialDecisionParsed {
  const groundedClaims = decision.groundedClaims ?? [];
  const unsupportedClaimsRejected = decision.unsupportedClaimsRejected ?? [];

  return {
    ...decision,
    groundedClaims,
    unsupportedClaimsRejected,
    factConfidence:
      typeof decision.factConfidence === 'number'
        ? decision.factConfidence
        : computeFactConfidence(groundedClaims),
    editorialRiskLevel:
      decision.editorialRiskLevel ?? inferEditorialRiskLevel(groundedClaims),
  };
}

export function assertValidEditorialDecision(decision: EditorialDecisionParsed): void {
  const normalized = normalizeEditorialDecision(decision);
  const selected = normalized.alternativeAngles.filter((a) => a.selected);
  if (selected.length !== 1) {
    throw new Error(
      `EditorialDecision must have exactly one selected alternative angle, got ${selected.length}`,
    );
  }

  if (!anglesMatch(selected[0]!.angle, normalized.selectedAngle)) {
    throw new Error('selectedAngle must match the single selected alternativeAngles entry');
  }

  const rejectedWithoutReason = normalized.alternativeAngles.filter(
    (a) => !a.selected && !a.rejectionReason,
  );
  if (rejectedWithoutReason.length > 0) {
    throw new Error('Rejected alternative angles must include rejectionReason');
  }
}
