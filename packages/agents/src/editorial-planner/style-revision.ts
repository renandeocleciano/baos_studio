import type { EditorialStyleGuide } from '@baos/domain';
import { completeJson, type LlmProvider } from '@baos/llm-gateway';
import { enforcePlannerCopyGrounding, type PlannerSourceContext } from '../shared/copy-grounding';
import { parsePlannerLlmOutput } from '../shared/parse-planner-output';
import { buildStyleGuidePromptSection } from '../shared/style-guide';
import type { EditorialPlannerLlmOutput } from '../editorial-planner/schema';
import { finalizePlannerGroundedClaims } from '../editorial-planner/schema';

export function buildStyleRevisionSystemPrompt(guide: EditorialStyleGuide): string {
  return `You are the Box Aberto copy editor. Rewrite carousel copy to match the editorial style guide.

Rules:
- Keep ALL factual grounding: claims, evidenceLevel, supportLevel, sourceUrl, sourceLabel, evidenceText unchanged unless copy must be rephrased without changing meaning.
- EXPLICIT claims stay factual. INFERRED claims stay hedged. CONCEPTUAL slides stay conceptual.
- Apply short-line carousel rhythm. Strong tension. No didactic tone.
- Remove every forbidden phrase — rewrite completely.
- CTA must be a discussion question.
- Return valid JSON only — same schema as the input carousel.

${buildStyleGuidePromptSection(guide)}`;
}

export function buildStyleRevisionUserPrompt(input: {
  carouselJson: string;
  forbiddenPhrases: string[];
  copyScore: number;
}): string {
  return `Rewrite this carousel to comply with the Box Aberto style guide.

Detected forbidden phrases to eliminate:
${input.forbiddenPhrases.map((phrase) => `- ${phrase}`).join('\n') || '- none listed, but copy still sounds generic/didactic'}

Current copyScore: ${input.copyScore} (target >= 0.78)

Carousel JSON to revise (preserve structure and evidence fields):
${input.carouselJson}

Return the full revised JSON object only.`;
}

export async function revisePlannerCopyWithStyleGuide(input: {
  output: EditorialPlannerLlmOutput;
  guide: EditorialStyleGuide;
  sourceContext: PlannerSourceContext;
  llmProvider: LlmProvider;
  llmModel: string;
  forbiddenPhrases: string[];
  copyScore: number;
  onArtifact?: (artifact: {
    artifactType: 'prompt' | 'response' | 'json';
    label?: string;
    textContent?: string;
    content?: unknown;
  }) => Promise<void>;
}): Promise<EditorialPlannerLlmOutput> {
  const systemPrompt = buildStyleRevisionSystemPrompt(input.guide);
  const userPrompt = buildStyleRevisionUserPrompt({
    carouselJson: JSON.stringify(input.output, null, 2),
    forbiddenPhrases: input.forbiddenPhrases,
    copyScore: input.copyScore,
  });

  await input.onArtifact?.({
    artifactType: 'prompt',
    label: 'editorial-style-revision-system',
    textContent: systemPrompt,
  });
  await input.onArtifact?.({
    artifactType: 'prompt',
    label: 'editorial-style-revision-user',
    textContent: userPrompt,
  });

  const llmResponse = await completeJson(input.llmProvider, {
    model: input.llmModel,
    temperature: 0.4,
    maxTokens: 8192,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  await input.onArtifact?.({
    artifactType: 'response',
    label: 'editorial-style-revision-llm',
    textContent: llmResponse.content,
  });

  const parsedRaw = parsePlannerLlmOutput(llmResponse.content, input.sourceContext);
  const parsed = finalizePlannerGroundedClaims(parsedRaw);

  if (parsed.slides.length !== parsed.slideCount) {
    parsed.slideCount = parsed.slides.length;
  }

  return enforcePlannerCopyGrounding(parsed, input.sourceContext, input.guide);
}
