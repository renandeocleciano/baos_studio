import type { BrandSystem } from './brand-system.types';
import type { PresenterStrategy } from './presenter-strategy.types';

export interface CreativeReferenceImage {
  path: string;
  role: 'presenter_identity' | 'news_source' | 'style' | 'approved_memory';
  label?: string;
}

export interface CreativeBrandGuidelines {
  palette: string[];
  typography: string;
  logoPolicy: string;
  contrast: string;
}

export interface CreativePackage {
  editorialPackageId: string;
  slideIndex: number;
  slideText: string;
  slideRole: string;
  narrativeContext: string;
  visualGoal: string;
  requiredText: string;
  selectedSourceImages: CreativeReferenceImage[];
  presenterReferences: CreativeReferenceImage[];
  styleReferences: CreativeReferenceImage[];
  brandGuidelines: CreativeBrandGuidelines;
  brandSystem?: BrandSystem;
  layoutIntent: string;
  prompt: string;
  negativePrompt: string;
  referenceImagePaths: string[];
  outputFormat: 'png';
  generationMode: string;
  usePresenter: boolean;
  presenterId: string | null;
  presenterStrategy: PresenterStrategy;
  /** Full carousel asset pool available to the art director for this frame. */
  availableAssets: CreativeReferenceImage[];
  /** Art-director briefing — narrative + asset hints for this editorial frame. */
  editorialFrameBrief: string;
  metadata: Record<string, unknown>;
}
