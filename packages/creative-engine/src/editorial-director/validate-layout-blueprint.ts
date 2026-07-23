import type { DeliveryChannel, LayoutBlueprint, LayoutTemplate } from '@baos/domain';
import { DELIVERY_CHANNELS } from '@baos/domain';
import { getDeliveryChannelProfile } from './delivery-channel-profiles';
import {
  getDefaultMayaPolicy,
  getDefaultTemplateForStoryType,
  isTemplateAllowedForStoryType,
} from './story-type-template-registry';
import { DEFAULT_BOX_ABERTO_BRAND_SYSTEM } from '../brand/brand-system-loader';

const MAX_MAYA_SIZE_PERCENT = 20;

export interface LayoutBlueprintValidationResult {
  valid: boolean;
  blueprints: LayoutBlueprint[];
  errors: string[];
  warnings: string[];
}

export function defaultBrandingBlueprint() {
  const brand = DEFAULT_BOX_ABERTO_BRAND_SYSTEM.brand;
  return {
    primaryColor: brand.primaryColor,
    palette: ['#000000', '#1A1A1A', '#FFFFFF', brand.primaryColor],
    mood: 'premium motorsport magazine',
    avoid: ['canva template', 'powerpoint slide', 'youtube thumbnail', 'banner ad', 'generic template'],
  };
}

export function normalizeLayoutBlueprint(blueprint: LayoutBlueprint): LayoutBlueprint {
  const channelProfile = getDeliveryChannelProfile(blueprint.deliveryChannel);
  const mayaDefaults = getDefaultMayaPolicy(blueprint.storyType);
  const template = isTemplateAllowedForStoryType(blueprint.storyType, blueprint.template)
    ? blueprint.template
    : getDefaultTemplateForStoryType(blueprint.storyType);

  const mayaEnabled = blueprint.maya?.enabled ?? mayaDefaults.enabled;
  const maxSizePercent = Math.min(
    blueprint.maya?.maxSizePercent ?? mayaDefaults.maxSizePercent,
    MAX_MAYA_SIZE_PERCENT,
  );

  return {
    ...blueprint,
    deliveryChannel: blueprint.deliveryChannel,
    aspectRatio: blueprint.aspectRatio || channelProfile.defaultAspectRatio,
    template,
    maya: {
      enabled: mayaEnabled,
      reason: blueprint.maya?.reason ?? (mayaEnabled ? 'Editorial commentary supports the narrative' : 'Content leads without presenter'),
      mode: blueprint.maya?.mode ?? mayaDefaults.mode,
      maxSizePercent: mayaEnabled ? maxSizePercent : 0,
    },
    branding: {
      ...defaultBrandingBlueprint(),
      ...blueprint.branding,
    },
  };
}

export function validateLayoutBlueprints(
  blueprints: LayoutBlueprint[],
): LayoutBlueprintValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const normalized = blueprints.map((blueprint) => normalizeLayoutBlueprint(blueprint));

  for (const blueprint of normalized) {
    if (!DELIVERY_CHANNELS.includes(blueprint.deliveryChannel)) {
      errors.push(`Slide ${blueprint.slideIndex}: invalid delivery channel`);
    }

    if (!isTemplateAllowedForStoryType(blueprint.storyType, blueprint.template)) {
      errors.push(
        `Slide ${blueprint.slideIndex}: template ${blueprint.template} not allowed for ${blueprint.storyType}`,
      );
    }

    if (blueprint.maya.maxSizePercent > MAX_MAYA_SIZE_PERCENT) {
      errors.push(`Slide ${blueprint.slideIndex}: Maya maxSizePercent exceeds ${MAX_MAYA_SIZE_PERCENT}%`);
    }

    if (blueprint.maya.enabled && !blueprint.maya.reason.trim()) {
      warnings.push(`Slide ${blueprint.slideIndex}: Maya enabled without clear reason`);
    }

    if (!blueprint.editorNote.trim()) {
      warnings.push(`Slide ${blueprint.slideIndex}: missing editorNote`);
    }
  }

  const channels = new Set(normalized.map((entry) => entry.deliveryChannel));
  for (const channel of channels) {
    const profile = getDeliveryChannelProfile(channel as DeliveryChannel);
    const count = normalized.filter((entry) => entry.deliveryChannel === channel).length;
    if (count < profile.minSlides || count > profile.maxSlides) {
      warnings.push(
        `Channel ${channel}: ${count} slides (allowed ${profile.minSlides}-${profile.maxSlides})`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    blueprints: normalized,
    errors,
    warnings,
  };
}

export function filterRenderableBlueprints(blueprints: LayoutBlueprint[]): LayoutBlueprint[] {
  return blueprints.filter((blueprint) => getDeliveryChannelProfile(blueprint.deliveryChannel).renderSupported);
}

export function templateToLayoutType(template: LayoutTemplate): string {
  return `TEMPLATE_${template.toUpperCase()}`;
}
