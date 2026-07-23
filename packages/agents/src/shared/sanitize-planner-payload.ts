import type { PlannerSourceContext } from './copy-grounding';

function nonEmpty(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function optionalNonEmpty(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function firstMeaningfulLine(text: string): string {
  const line = text
    .split('\n')
    .map((entry) => entry.trim())
    .find((entry) => entry.length > 0);
  return line ?? text.trim().slice(0, 120);
}

/** Repairs empty slide evidence fields before Zod validation. */
export function sanitizePlannerLlmPayload(
  raw: unknown,
  sourceContext: PlannerSourceContext,
): unknown {
  if (!raw || typeof raw !== 'object') return raw;

  const data = { ...(raw as Record<string, unknown>) };
  const fallbackUrl = sourceContext.primarySourceUrl;
  const fallbackLabel = sourceContext.primarySourceLabel;

  if (Array.isArray(data.slides)) {
    data.slides = data.slides.map((slide, index) => {
      if (!slide || typeof slide !== 'object') return slide;

      const entry = { ...(slide as Record<string, unknown>) };
      const body = nonEmpty(entry.body, `Slide ${index + 1}`);
      const claimFallback = firstMeaningfulLine(body);

      entry.body = body;
      entry.claim = nonEmpty(entry.claim, claimFallback);
      entry.evidenceText = nonEmpty(
        entry.evidenceText,
        nonEmpty(entry.claim, claimFallback),
      );
      entry.sourceUrl = nonEmpty(entry.sourceUrl, fallbackUrl);
      entry.sourceLabel = nonEmpty(entry.sourceLabel, fallbackLabel);

      const title = optionalNonEmpty(entry.title);
      if (title) entry.title = title;
      else delete entry.title;

      const notes = optionalNonEmpty(entry.notes);
      if (notes) entry.notes = notes;
      else delete entry.notes;

      return entry;
    });
  }

  if (Array.isArray(data.groundedClaimsUsed)) {
    data.groundedClaimsUsed = data.groundedClaimsUsed
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => {
        const claim = nonEmpty(
          (entry as { claim?: unknown }).claim,
          'Claim derivada do slide',
        );
        return {
          ...(entry as Record<string, unknown>),
          claim,
          sourceReference: nonEmpty(
            (entry as { sourceReference?: unknown }).sourceReference,
            claim,
          ),
        };
      })
      .filter(
        (entry) =>
          (entry as { supportLevel?: string }).supportLevel !== 'CONCEPTUAL' &&
          (entry as { supportLevel?: string }).supportLevel !== 'UNSUPPORTED',
      );
  }

  if (Array.isArray(data.sources)) {
    data.sources = data.sources.map((source) => {
      if (!source || typeof source !== 'object') return source;
      const entry = { ...(source as Record<string, unknown>) };
      entry.label = nonEmpty(entry.label, fallbackLabel);
      entry.url = nonEmpty(entry.url, fallbackUrl);
      return entry;
    });
  }

  const narrativeFallback =
    typeof data.narrative === 'string' && data.narrative.trim()
      ? data.narrative.trim()
      : 'Arco narrativo editorial';

  if (data.storyStructure && typeof data.storyStructure === 'object') {
    const storyStructure = { ...(data.storyStructure as Record<string, unknown>) };
    for (const key of ['opening', 'conflict', 'development', 'revelation', 'conclusion']) {
      storyStructure[key] = nonEmpty(storyStructure[key], narrativeFallback);
    }
    data.storyStructure = storyStructure;
  }

  for (const key of [
    'editorialTitle',
    'summary',
    'objective',
    'narrative',
    'hook',
    'hookReasoning',
    'whyNow',
    'conflict',
    'revelation',
    'keyLearning',
    'cta',
  ]) {
    if (typeof data[key] === 'string') {
      data[key] = (data[key] as string).trim();
    }
  }

  return data;
}
