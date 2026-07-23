export const SLIDE_EVIDENCE_LEVELS = ['EXPLICIT', 'INFERRED', 'CONCEPTUAL'] as const;

export type SlideEvidenceLevel = (typeof SLIDE_EVIDENCE_LEVELS)[number];

/** Per-slide factual evidence attached to carousel script (Sprint C). */
export interface SlideEvidence {
  evidenceLevel: SlideEvidenceLevel;
  claim: string;
  evidenceText: string;
  sourceUrl: string;
  sourceLabel: string;
  supportLevel: SlideEvidenceLevel;
}
