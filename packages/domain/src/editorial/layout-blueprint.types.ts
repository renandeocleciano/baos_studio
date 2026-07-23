import type { DeliveryChannel } from './delivery-channel.types';
import type { EditorialStrategy } from './editorial-strategy.types';
import type { EditorialTone } from './editorial-tone.types';
import type { LayoutTemplate } from './layout-template.types';
import type { PresenterStrategyMode } from './presenter-strategy.types';
import type { StoryType } from './story-type.types';

export type MayaBlueprintMode = PresenterStrategyMode | 'lower_third' | 'small_presenter';

export interface MayaBlueprint {
  enabled: boolean;
  reason: string;
  mode: MayaBlueprintMode;
  maxSizePercent: number;
}

export interface BrandingBlueprint {
  primaryColor: string;
  palette: string[];
  mood: string;
  avoid: string[];
}

export interface LayoutBlueprint {
  slideIndex: number;
  deliveryChannel: DeliveryChannel;
  aspectRatio: string;
  storyType: StoryType;
  editorialTone: EditorialTone;
  editorialStrategy: EditorialStrategy;
  template: LayoutTemplate;
  reason: string;
  editorNote: string;
  visualPriority: string[];
  dominantElement: string;
  secondaryElement: string;
  composition: string;
  spacing: string;
  colorMood: string;
  imageStyle: string;
  maya: MayaBlueprint;
  branding: BrandingBlueprint;
  typographyHierarchy: string;
  negativeSpace: string;
  useRealPhotography: boolean;
  useDataGraphics: boolean;
  useVerifiedAssets: boolean;
}

export interface EditorialDirectorV3Plan {
  classification: {
    storyType: StoryType;
    confidence: number;
    reason: string;
  };
  editorialTone: EditorialTone;
  editorialStrategy: EditorialStrategy;
  primaryDeliveryChannel: DeliveryChannel;
  deliveryChannels: DeliveryChannel[];
  layoutBlueprints: LayoutBlueprint[];
}
