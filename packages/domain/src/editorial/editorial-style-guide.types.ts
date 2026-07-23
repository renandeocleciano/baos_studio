export interface EditorialStyleGuide {
  version: string;
  tenant: string;
  voice: string[];
  forbiddenPhrases: string[];
  preferredPatterns: string[];
  hookPatterns: string[];
  slideWritingRules: Record<string, string>;
  ctaRules: string[];
  examplesGood: string[];
  examplesBad: string[];
}

export interface EditorialStyleReviewMetadata {
  styleGuideVersion: string;
  forbiddenPhrasesDetected: string[];
  styleRevisionApplied: boolean;
  copyScore: number;
}
