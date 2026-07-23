import { describe, expect, it } from 'vitest';
import { STORY_TYPES } from '@baos/domain';
import {
  getAllowedTemplatesForStoryType,
  getDefaultMayaPolicy,
} from './story-type-template-registry';
import { buildLayoutBlueprintsFromEditorialPackage } from './build-layout-blueprints';
import { validateLayoutBlueprints } from './validate-layout-blueprint';
import { executeLayoutBlueprints } from './execute-layout-blueprint';
import { translateBlueprintToPrompt } from './translate-blueprint-to-prompt';
import { DELIVERY_CHANNEL_PROFILES } from './delivery-channel-profiles';

const baseDecision = {
  selectedAngle: 'Pit strategy chaos',
  alternativeAngles: Array.from({ length: 5 }, (_, index) => ({
    angle: `Angle ${index + 1}`,
    category: 'strategy',
    description: 'desc',
    educationalGoal: 'goal',
    selected: index === 0,
    rejectionReason: index === 0 ? undefined : 'not selected',
  })),
  selectionReason: 'High editorial urgency',
  whyNow: 'Now',
  whyThisMatters: 'Matters',
  educationalGoal: 'Learn',
  targetAudience: 'Fans',
  technicalDepth: 'accessible' as const,
  emotionalTone: 'tense',
  conflict: 'conflict',
  revelation: 'revelation',
  keyLearning: 'learning',
  hook: 'hook',
  confidence: 0.9,
  format: 'NEWS' as const,
  tone: 'journalistic',
  persona: 'Box Aberto',
  groundedClaims: [],
  unsupportedClaimsRejected: [],
  editorialRiskLevel: 'low' as const,
  factConfidence: 0.9,
};

describe('editorial director v3', () => {
  it('maps every story type to templates and maya policy', () => {
    for (const storyType of STORY_TYPES) {
      expect(getAllowedTemplatesForStoryType(storyType).length).toBeGreaterThan(0);
      expect(getDefaultMayaPolicy(storyType)).toBeDefined();
    }
  });

  it('builds multi-channel blueprints for breaking news', () => {
    const plan = buildLayoutBlueprintsFromEditorialPackage({
      decision: baseDecision,
      slides: [
        { index: 1, body: 'Headline', claim: 'claim', evidenceLevel: 'EXPLICIT', evidenceText: 'e', sourceUrl: 'u', sourceLabel: 'l', supportLevel: 'EXPLICIT' },
        { index: 2, body: 'Body', claim: 'claim', evidenceLevel: 'EXPLICIT', evidenceText: 'e', sourceUrl: 'u', sourceLabel: 'l', supportLevel: 'EXPLICIT' },
      ],
      hasMedia: true,
    });

    expect(plan.classification.storyType).toBe('BREAKING_NEWS');
    expect(plan.deliveryChannels).toContain('instagram');
    expect(plan.layoutBlueprints.some((entry) => entry.deliveryChannel === 'instagram')).toBe(true);
    const validated = validateLayoutBlueprints(plan.layoutBlueprints);
    expect(validated.valid).toBe(true);
    expect(validated.blueprints[0]?.maya.enabled).toBe(false);
  });

  it('executes blueprint into composition and translator prompt', () => {
    const plan = buildLayoutBlueprintsFromEditorialPackage({
      decision: { ...baseDecision, format: 'EXPLAINER' },
      slides: [
        { index: 1, body: 'Explain', claim: 'claim', evidenceLevel: 'EXPLICIT', evidenceText: 'e', sourceUrl: 'u', sourceLabel: 'l', supportLevel: 'EXPLICIT' },
      ],
      hasMedia: false,
    });
    const instagram = plan.layoutBlueprints.filter((entry) => entry.deliveryChannel === 'instagram');
    const compositions = executeLayoutBlueprints({
      layoutBlueprints: instagram,
      script: [{ index: 1, body: 'Explain', claim: 'claim' }],
      selectedAssets: [],
      presenterDataset: {
        profile: { id: 'maya-tavares', defaults: { expression: 'analytical', pose: 'explaining', outfit: 'jacket', environment: 'studio', aspectRatio: '4:5' } },
        hasIdentityReferences: true,
        canUsePresenter: true,
      },
    });
    expect(compositions[0]?.layoutBlueprint?.template).toBeDefined();
    const translated = translateBlueprintToPrompt({
      blueprint: instagram[0]!,
      slideText: 'Explain',
      requiredText: 'Explain',
      availableAssets: [],
      usePresenter: false,
    });
    expect(translated.prompt).toContain('Do not invent layout');
    expect(translated.prompt).toContain(instagram[0]!.editorNote);
  });

  it('marks only instagram as render supported', () => {
    expect(DELIVERY_CHANNEL_PROFILES.instagram.renderSupported).toBe(true);
    expect(DELIVERY_CHANNEL_PROFILES.linkedin.renderSupported).toBe(false);
    expect(DELIVERY_CHANNEL_PROFILES.tiktok.renderSupported).toBe(false);
  });
});
