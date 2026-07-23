import type { EditorialPlannerLlmOutput } from '../editorial-planner/schema';
import type { EditorialStyleGuide } from '@baos/domain';
import type { EditorialSourceInput } from './package-sources';
import { isGenericSourceUrl, resolveArticleSourceUrl } from './source-discipline';
import { detectForbiddenPhrases } from './style-guide';

export type CopySupportLevel = 'EXPLICIT' | 'INFERRED' | 'CONCEPTUAL';

const DECISIVE_CAUSAL_PATTERN =
  /\b(por causa de|venceu por|foi decisiv[oa]|foi determinante|graças a|o motivo (foi|é)|decidiu a corrida|garantiu a vitória|definiu a corrida)\b/i;

const TITLE_INFERRED_CAUSAL_PATTERN =
  /\b(definiu|decidiu|determinou|foi a razão|a chave (foi|para)|crucial|decisiv[oa])\b/i;

export const HEDGE_PATTERN =
  /\b(uma das leituras|uma leitura possível|isso sugere|pode indicar|pode ter|ajuda a explicar|pesou na disputa|foi parte da equação|hipótese|análise|possivelmente|talvez|aparenta|indícios de|por que|como .+ pode|será que)\b/i;

const LEGACY_BANNED_COPY_PHRASES: RegExp[] = [
  /neste carrossel vamos explorar/i,
  /fique atento/i,
  /\bconfira\b/i,
  /decisão crucial/i,
  /alta velocidade/i,
  /cada segundo conta/i,
  /\bsiga (o |a )?box aberto\b/i,
  /\bacompanhe\b/i,
  /\bvamos explorar\b/i,
];

const GENERIC_CTA_PATTERN = /^(siga|acompanhe|confira|curta|compartilhe|inscreva)/i;

const DISCUSSION_CTA_PATTERN = /\?|você acha|na sua leitura|o que você|será que|quem leu melhor|perdeu essa no|na sua opinião/i;

export interface PlannerSourceContext {
  primarySourceUrl: string;
  primarySourceLabel: string;
  availableSources: EditorialSourceInput[];
}

function normalizeClaimKey(claim: string): string {
  return claim.trim().toLowerCase().replace(/\s+/g, ' ');
}

function repairDuplicateSlideClaims<
  T extends { index: number; claim: string; body: string },
>(slides: T[]): T[] {
  const used = new Set<string>();

  return slides.map((slide) => {
    const trimmedClaim = slide.claim.trim();
    const claimKey = normalizeClaimKey(trimmedClaim);

    if (claimKey && !used.has(claimKey)) {
      used.add(claimKey);
      return slide;
    }

    const bodyHeadline = slide.body
      .split('\n')
      .map((line) => line.trim())
      .find(Boolean);
    if (bodyHeadline) {
      const bodyKey = normalizeClaimKey(bodyHeadline);
      if (bodyKey && !used.has(bodyKey)) {
        used.add(bodyKey);
        return { ...slide, claim: bodyHeadline };
      }
    }

    const repairedClaim = trimmedClaim
      ? `${trimmedClaim} — slide ${slide.index}`
      : `Slide ${slide.index} claim`;
    used.add(normalizeClaimKey(repairedClaim));
    return { ...slide, claim: repairedClaim };
  });
}

export function assertNoBannedCopyPhrases(
  text: string,
  field: string,
  styleGuide?: EditorialStyleGuide,
): void {
  if (styleGuide) {
    const detected = detectForbiddenPhrases(text, styleGuide);
    if (detected.length > 0) {
      throw new Error(
        `${field} contains forbidden style guide phrases: ${detected.join(', ')}`,
      );
    }
    return;
  }

  for (const pattern of LEGACY_BANNED_COPY_PHRASES) {
    if (pattern.test(text)) {
      throw new Error(`${field} contains banned generic copy phrase`);
    }
  }
}

export function assertCopyLanguageMatchesSupport(
  text: string,
  supportLevel: CopySupportLevel,
  field: string,
  styleGuide?: EditorialStyleGuide,
): void {
  assertNoBannedCopyPhrases(text, field, styleGuide);

  if (supportLevel !== 'INFERRED') return;

  const hasDecisiveCausal =
    DECISIVE_CAUSAL_PATTERN.test(text) || TITLE_INFERRED_CAUSAL_PATTERN.test(text);

  if (hasDecisiveCausal && !HEDGE_PATTERN.test(text)) {
    throw new Error(
      `${field} uses decisive causal framing without analysis language — use hedged phrasing`,
    );
  }
}

export function assertDiscussionCta(cta: string, styleGuide?: EditorialStyleGuide): void {
  assertNoBannedCopyPhrases(cta, 'cta', styleGuide);

  if (GENERIC_CTA_PATTERN.test(cta.trim())) {
    throw new Error('CTA must drive discussion, not generic follow/subscribe');
  }

  if (!DISCUSSION_CTA_PATTERN.test(cta)) {
    throw new Error('CTA should invite comment with a specific question');
  }
}

export function assertGranularSlideClaims(slides: Array<{ claim: string }>): void {
  const keys = slides.map((slide) => normalizeClaimKey(slide.claim));
  const unique = new Set(keys);

  if (unique.size !== slides.length) {
    throw new Error('Each slide must have a distinct claim — no reusing claims across slides');
  }
}

export function assertSlideEvidenceFields(
  slide: {
    claim: string;
    evidenceText: string;
    sourceUrl: string;
    sourceLabel: string;
    supportLevel: CopySupportLevel;
    evidenceLevel: CopySupportLevel;
    body: string;
  },
  index: number,
  styleGuide?: EditorialStyleGuide,
): void {
  if (!slide.claim.trim()) {
    throw new Error(`Slide ${index} missing claim`);
  }
  if (!slide.evidenceText.trim()) {
    throw new Error(`Slide ${index} missing evidenceText`);
  }
  if (!slide.sourceLabel.trim()) {
    throw new Error(`Slide ${index} missing sourceLabel`);
  }
  if (isGenericSourceUrl(slide.sourceUrl)) {
    throw new Error(`Slide ${index} uses generic source URL — article URL required`);
  }

  assertCopyLanguageMatchesSupport(
    slide.body,
    slide.supportLevel,
    `slide ${index} body`,
    styleGuide,
  );
  if (slide.supportLevel === 'CONCEPTUAL' && DECISIVE_CAUSAL_PATTERN.test(slide.body)) {
    throw new Error(`Slide ${index} is CONCEPTUAL but states decisive causal facts`);
  }
}

export function normalizePlannerOutput(
  output: EditorialPlannerLlmOutput,
  sourceContext: PlannerSourceContext,
): EditorialPlannerLlmOutput {
  const slides = repairDuplicateSlideClaims(
    output.slides.map((slide) => {
    const supportLevel =
      slide.supportLevel ?? slide.evidenceLevel ?? slide.primarySupportLevel ?? 'EXPLICIT';
    const evidenceLevel = slide.evidenceLevel ?? supportLevel;
    const sourceUrl = resolveArticleSourceUrl(slide.sourceUrl, sourceContext);
    const matchingSource = sourceContext.availableSources.find((s) => s.url === sourceUrl);
    const sourceLabel = slide.sourceLabel || matchingSource?.label || sourceContext.primarySourceLabel;

    return {
      ...slide,
      supportLevel,
      evidenceLevel,
      primarySupportLevel: supportLevel,
      sourceUrl,
      sourceLabel,
      sourceRefs: [sourceLabel],
      groundedClaimRefs: [slide.claim],
    };
    }),
  ).map((slide) => ({
    ...slide,
    groundedClaimRefs: [slide.claim],
  }));

  const sources = output.sources
    .map((source) => ({
      ...source,
      url: source.url ? resolveArticleSourceUrl(source.url, sourceContext) : sourceContext.primarySourceUrl,
    }))
    .filter((source) => source.url && !isGenericSourceUrl(source.url));

  if (sources.length === 0) {
    sources.push({
      label: sourceContext.primarySourceLabel,
      url: sourceContext.primarySourceUrl,
      excerpt: undefined,
    });
  }

  return {
    ...output,
    slides,
    sources,
  };
}

export function assertPlannerCopyGrounding(
  output: EditorialPlannerLlmOutput,
  sourceContext: PlannerSourceContext,
  styleGuide?: EditorialStyleGuide,
): void {
  assertCopyLanguageMatchesSupport(
    output.editorialTitle,
    output.titleSupportLevel,
    'editorialTitle',
    styleGuide,
  );
  assertCopyLanguageMatchesSupport(output.hook, output.hookSupportLevel, 'hook', styleGuide);
  assertDiscussionCta(output.cta, styleGuide);
  assertGranularSlideClaims(output.slides);

  for (const slide of output.slides) {
    assertSlideEvidenceFields(slide, slide.index, styleGuide);
  }

  for (const source of output.sources) {
    if (source.url && isGenericSourceUrl(source.url)) {
      throw new Error('Package sources must use real article URLs, not generic homepages');
    }
  }

  if (!sourceContext.primarySourceUrl || isGenericSourceUrl(sourceContext.primarySourceUrl)) {
    throw new Error('Planner requires a real article source URL in sourceContext');
  }
}

export function enforcePlannerCopyGrounding(
  output: EditorialPlannerLlmOutput,
  sourceContext: PlannerSourceContext,
  styleGuide?: EditorialStyleGuide,
): EditorialPlannerLlmOutput {
  const normalized = normalizePlannerOutput(output, sourceContext);
  assertPlannerCopyGrounding(normalized, sourceContext, styleGuide);
  return normalized;
}
