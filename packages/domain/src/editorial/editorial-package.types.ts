export const EDITORIAL_FORMATS = [
  'NEWS',
  'EXPLAINER',
  'HISTORICAL_COMPARISON',
  'TECHNICAL_ANALYSIS',
  'TIMELINE',
  'CURIOSITY',
] as const;

export type EditorialFormat = (typeof EDITORIAL_FORMATS)[number];

import type { SlideEvidenceLevel } from './slide-evidence.types';

export interface SlideScript {
  index: number;
  title?: string;
  body: string;
  role?: 'opening' | 'conflict' | 'development' | 'revelation' | 'conclusion';
  notes?: string;
  sourceRefs?: string[];
  primarySupportLevel?: SlideEvidenceLevel;
  groundedClaimRefs?: string[];
  evidenceLevel: SlideEvidenceLevel;
  claim: string;
  evidenceText: string;
  sourceUrl: string;
  sourceLabel: string;
  supportLevel: SlideEvidenceLevel;
}

export type VisualApproach =
  | 'VERIFIED_MEDIA'
  | 'PRESENTER_EXPLAINER'
  | 'INFOGRAPHIC'
  | 'ABSTRACT_CONCEPT'
  | 'EDITORIAL_TEXT';

export interface SlideArtDirection {
  slideIndex: number;
  shotType: string;
  subject: string;
  expression?: string;
  background: string;
  referenceImageRequired: boolean;
  referenceImageHint?: string;
  imagePrompt: string;
  visualApproach?: VisualApproach;
}

export interface EditorialSourceReference {
  label: string;
  url?: string;
  excerpt?: string;
}

export interface EditorialPackageRecord {
  id: string;
  organizationId: string;
  contentItemId: string;
  editorialKnowledgeId: string;
  editorialTitle: string;
  summary: string;
  objective: string;
  format: EditorialFormat;
  tone: string;
  persona: string;
  audience: string;
  mainMessage: string;
  hook: string;
  slideCount: number;
  script: SlideScript[];
  slideArtDirections: SlideArtDirection[];
  editorialNotes: string | null;
  cta: string;
  sources: EditorialSourceReference[];
  confidence: number;
  metadata: Record<string, unknown>;
  status: 'completed' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}
