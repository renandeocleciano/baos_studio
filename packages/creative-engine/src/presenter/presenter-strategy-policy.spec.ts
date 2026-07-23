import { describe, expect, it } from 'vitest';
import {
  MAX_MAYA_SLIDES_PER_CAROUSEL,
  maxSizePercentForMode,
  planCarouselPresenterAssignments,
  pickPresenterPose,
} from './presenter-strategy-policy';
import type { SlideArtDirection } from '@baos/domain';
import type { SlideScriptContext } from '../types';

const direction = (
  slideIndex: number,
  visualApproach: SlideArtDirection['visualApproach'],
): SlideArtDirection => ({
  slideIndex,
  visualApproach,
  shotType: 'Editorial',
  subject: 'F1',
  background: 'paddock',
  referenceImageRequired: false,
  imagePrompt: 'Editorial frame',
});

const scriptEntry = (index: number, role?: SlideScriptContext['role']): SlideScriptContext => ({
  index,
  body: `Slide ${index}`,
  claim: 'Grounded claim',
  role,
});

describe('presenter strategy policy (F.4)', () => {
  it('limits non-hero presenter modes to 18% and hero to 25%', () => {
    expect(maxSizePercentForMode('EDITORIAL_SIGNATURE')).toBe(18);
    expect(maxSizePercentForMode('COMMENTATOR_WINDOW')).toBe(18);
    expect(maxSizePercentForMode('HERO_PRESENTER')).toBe(25);
    expect(maxSizePercentForMode('NO_PRESENTER')).toBe(0);
  });

  it('plans at most two Maya slides on a 5-slide carousel', () => {
    const assignments = planCarouselPresenterAssignments({
      totalSlides: 5,
      directions: [
        direction(1, 'VERIFIED_MEDIA'),
        direction(2, 'INFOGRAPHIC'),
        direction(3, 'INFOGRAPHIC'),
        direction(4, 'VERIFIED_MEDIA'),
        direction(5, 'EDITORIAL_TEXT'),
      ],
      script: [
        scriptEntry(1, 'opening'),
        scriptEntry(2, 'development'),
        scriptEntry(3, 'development'),
        scriptEntry(4, 'development'),
        scriptEntry(5, 'conclusion'),
      ],
    });

    expect(assignments.size).toBeLessThanOrEqual(MAX_MAYA_SLIDES_PER_CAROUSEL);
    expect(assignments.has(1)).toBe(true);
    expect(assignments.has(5)).toBe(true);
    expect(assignments.has(2)).toBe(false);
    expect(assignments.has(4)).toBe(false);
    expect(assignments.get(1)?.mode).toBe('COMMENTATOR_WINDOW');
    expect(assignments.get(5)?.mode).toBe('EDITORIAL_SIGNATURE');
    expect(assignments.get(5)?.sizePercent).toBeLessThanOrEqual(12);
  });

  it('rotates presenter poses across slides', () => {
    const poseA = pickPresenterPose(1, 'COMMENTATOR_WINDOW');
    const poseB = pickPresenterPose(3, 'COMMENTATOR_WINDOW');
    expect(poseA).not.toBe('');
    expect(poseB).not.toBe('');
    expect(poseA).not.toBe(poseB);
  });

  it('uses hero + signature when content is presenter-led', () => {
    const assignments = planCarouselPresenterAssignments({
      totalSlides: 5,
      directions: [
        direction(1, 'VERIFIED_MEDIA'),
        direction(2, 'INFOGRAPHIC'),
        direction(3, 'PRESENTER_EXPLAINER'),
        direction(4, 'VERIFIED_MEDIA'),
        direction(5, 'EDITORIAL_TEXT'),
      ],
      script: [
        scriptEntry(1, 'opening'),
        scriptEntry(2, 'development'),
        scriptEntry(3, 'revelation'),
        scriptEntry(4, 'development'),
        scriptEntry(5, 'conclusion'),
      ],
    });

    expect(assignments.size).toBe(2);
    expect(assignments.get(3)?.mode).toBe('HERO_PRESENTER');
    expect(assignments.get(5)?.mode).toBe('EDITORIAL_SIGNATURE');
  });
});
