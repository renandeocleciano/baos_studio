import type { EditorialStyleGuide, EditorialStyleReviewMetadata } from '@baos/domain';
import type { EditorialPlannerLlmOutput, EditorialPlannerOutput } from '../editorial-planner/schema';

const INFERRED_HEDGE_PATTERN =
  /\b(uma das leituras|uma leitura possível|isso sugere|pode indicar|pode ter|ajuda a explicar|pesou na disputa|foi parte da equação|hipótese|análise|possivelmente|talvez|por que|será que)\b/i;

const DIDACTIC_PATTERN =
  /\b(é essencial|entender .+ é|vamos (ver|explorar|entender)|neste carrossel|importante entender|precisamos entender)\b/i;

const GENERIC_HEADLINE_PATTERN =
  /\b(como .+ impactou|conquistou sua (primeira )?vitória|foram decisiv(as|os)|impactou (a|diretamente)|desempenhou um papel)\b/i;

const TENSION_PATTERN =
  /\b(mas |por que |porém |só que |a pergunta é|não foi só|parece simples|leitura|disputa)\b/i;

const SHORT_LINE_MAX_CHARS = 90;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function compileForbiddenPhrasePatterns(
  guide: EditorialStyleGuide,
): Array<{ phrase: string; pattern: RegExp }> {
  return guide.forbiddenPhrases.map((phrase) => ({
    phrase,
    pattern: new RegExp(escapeRegex(phrase.trim()), 'i'),
  }));
}

export function detectForbiddenPhrases(
  text: string,
  guide: EditorialStyleGuide,
): string[] {
  const detected: string[] = [];

  for (const { phrase, pattern } of compileForbiddenPhrasePatterns(guide)) {
    if (pattern.test(text)) {
      detected.push(phrase);
    }
  }

  return detected;
}

export function detectPlannerForbiddenPhrases(
  output: Pick<
    EditorialPlannerLlmOutput,
    'editorialTitle' | 'hook' | 'cta' | 'slides' | 'summary' | 'narrative'
  >,
  guide: EditorialStyleGuide,
): string[] {
  const texts = [
    output.editorialTitle,
    output.hook,
    output.cta,
    output.summary,
    output.narrative,
    ...output.slides.map((slide) => [slide.title, slide.body, slide.notes].filter(Boolean).join('\n')),
  ];

  const detected = new Set<string>();
  for (const text of texts) {
    if (!text) continue;
    for (const phrase of detectForbiddenPhrases(text, guide)) {
      detected.add(phrase);
    }
  }

  return [...detected];
}

function countSentences(text: string): number {
  return text
    .split(/[\n.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

function averageLineLength(text: string): number {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return 0;
  return lines.reduce((sum, line) => sum + line.length, 0) / lines.length;
}

function slide1RuleScore(output: EditorialPlannerLlmOutput): number {
  const slide1 = output.slides.find((slide) => slide.index === 1);
  if (!slide1) return 0.5;

  const sentences = countSentences(slide1.body);
  const hasTension = TENSION_PATTERN.test(slide1.body);
  const shortLines = slide1.body
    .split('\n')
    .filter((line) => line.trim())
    .every((line) => line.length <= SHORT_LINE_MAX_CHARS);

  if (sentences <= 2 && hasTension && shortLines) return 1;
  if (hasTension && shortLines) return 0.8;
  if (hasTension) return 0.65;
  return 0.4;
}

export function computeCopyScore(
  output: EditorialPlannerLlmOutput,
  guide: EditorialStyleGuide,
): number {
  let score = 1;

  const forbidden = detectPlannerForbiddenPhrases(output, guide);
  score -= Math.min(0.45, forbidden.length * 0.08);

  const bodies = [
    output.editorialTitle,
    output.hook,
    output.cta,
    ...output.slides.map((slide) => slide.body),
  ].join('\n');

  if (DIDACTIC_PATTERN.test(bodies)) score -= 0.15;
  if (GENERIC_HEADLINE_PATTERN.test(bodies)) score -= 0.12;

  const inferredSlides = output.slides.filter((slide) => slide.supportLevel === 'INFERRED');
  for (const slide of inferredSlides) {
    if (/\bfoi decisiv[oa]\b/i.test(slide.body) && !INFERRED_HEDGE_PATTERN.test(slide.body)) {
      score -= 0.1;
    }
  }

  if (!TENSION_PATTERN.test(output.hook)) score -= 0.08;
  if (!output.cta.includes('?')) score -= 0.08;

  const avgLine = averageLineLength(output.slides.map((slide) => slide.body).join('\n'));
  if (avgLine > 70) score -= 0.1;

  score += slide1RuleScore(output) * 0.15;

  return Math.max(0, Math.min(1, Number(score.toFixed(2))));
}

export function needsStyleRevision(
  output: EditorialPlannerLlmOutput,
  guide: EditorialStyleGuide,
  minCopyScore = 0.78,
): boolean {
  const forbidden = detectPlannerForbiddenPhrases(output, guide);
  const copyScore = computeCopyScore(output, guide);
  return forbidden.length > 0 || copyScore < minCopyScore;
}

export function buildStyleGuidePromptSection(guide: EditorialStyleGuide): string {
  return `EDITORIAL STYLE GUIDE v${guide.version} (${guide.tenant})

VOICE:
${guide.voice.map((line) => `- ${line}`).join('\n')}

FORBIDDEN PHRASES (never use — rewrite if detected):
${guide.forbiddenPhrases.map((line) => `- "${line}"`).join('\n')}

PREFERRED OPENING PATTERNS:
${guide.preferredPatterns.map((line) => `- ${line.replace(/\n/g, ' / ')}`).join('\n')}

HOOK PATTERNS:
${guide.hookPatterns.map((line) => `- ${line}`).join('\n')}

SLIDE RULES:
${Object.entries(guide.slideWritingRules)
  .map(([key, rule]) => `- ${key}: ${rule}`)
  .join('\n')}

CTA RULES:
${guide.ctaRules.map((line) => `- ${line}`).join('\n')}

GOOD EXAMPLES:
${guide.examplesGood.map((line) => `- ${line.replace(/\n/g, ' / ')}`).join('\n')}

BAD EXAMPLES (never imitate):
${guide.examplesBad.map((line) => `- ${line}`).join('\n')}`;
}

export function attachStyleMetadata(
  output: EditorialPlannerLlmOutput,
  guide: EditorialStyleGuide,
  styleRevisionApplied: boolean,
): EditorialPlannerOutput {
  const metadata: EditorialStyleReviewMetadata = {
    styleGuideVersion: guide.version,
    forbiddenPhrasesDetected: detectPlannerForbiddenPhrases(output, guide),
    styleRevisionApplied,
    copyScore: computeCopyScore(output, guide),
  };

  return {
    ...output,
    ...metadata,
  };
}

export function assertStyleGuideCompliance(
  output: EditorialPlannerLlmOutput,
  guide: EditorialStyleGuide,
): void {
  const forbidden = detectPlannerForbiddenPhrases(output, guide);
  if (forbidden.length > 0) {
    throw new Error(
      `Copy still contains forbidden phrases after style review: ${forbidden.join(', ')}`,
    );
  }

  const copyScore = computeCopyScore(output, guide);
  if (copyScore < 0.65) {
    throw new Error(`Copy score too low after style review: ${copyScore}`);
  }
}
