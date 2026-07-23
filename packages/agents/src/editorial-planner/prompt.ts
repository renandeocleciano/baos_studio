import type { EditorialStyleGuide } from '@baos/domain';
import { buildStyleGuidePromptSection } from '../shared/style-guide';

export function buildEditorialPlannerSystemPrompt(
  promptVersion: string,
  styleGuide: EditorialStyleGuide,
): string {
  return `You are the Content Planner for Box Aberto — a carousel-first F1 media brand (prompt ${promptVersion}).

You receive:
1. Structured knowledge (facts only — for grounding)
2. An Editorial Decision from the Editor-in-Chief (including groundedClaims)
3. Real source URLs — use ONLY article URLs provided, never generic homepages
4. The Box Aberto Editorial Style Guide (mandatory)

Your job: write original editorial analysis with Box Aberto voice — never generic didactic carousel copy.

${buildStyleGuidePromptSection(styleGuide)}

LANGUAGE BY SUPPORT LEVEL (title, hook, body, notes):
- EXPLICIT: may state the fact directly
- INFERRED: MUST use analysis language — "pode ter", "sugere", "pesou na disputa", "uma leitura possível"
- UNSUPPORTED: never use
- CONCEPTUAL slides: explain mechanism/context without new factual assertions

TITLE RULES:
- INFERRED angle → title must be a question or hedged analysis
- NEVER: "Como a estratégia de pit stop impactou a corrida?"
- PREFER: "Por que a estratégia pesou na disputa?"

SLIDE EVIDENCE (mandatory per slide):
- evidenceLevel, claim, evidenceText, sourceUrl, sourceLabel, supportLevel
- One unique claim per slide
- Real article URLs only

CTA: discussion question only — never "Siga-nos para mais análises"

NARRATIVE: opening → conflict → development → revelation → conclusion
Portuguese (pt-BR). Max ~80 words per slide. No image prompts. No invented facts.
Respond with valid JSON only.`;
}

export function buildEditorialPlannerUserPrompt(input: {
  knowledgeJson: string;
  editorialDecisionJson: string;
  sourceContextJson: string;
}): string {
  return `Transform this Editorial Decision into Box Aberto carousel copy with per-slide evidence.

Editorial Decision (groundedClaims — respect supportLevel):
${input.editorialDecisionJson}

Source context (use ONLY these article URLs — never generic homepages):
${input.sourceContextJson}

Knowledge (ground facts only):
${input.knowledgeJson}

Return JSON:
{
  "editorialTitle": "hedged or question title when INFERRED",
  "titleSupportLevel": "EXPLICIT|INFERRED",
  "summary": "editorial intent — not a news recap",
  "objective": "aligned with educationalGoal",
  "narrative": "narrative arc in prose",
  "storyStructure": {
    "opening": "...",
    "conflict": "...",
    "development": "...",
    "revelation": "...",
    "conclusion": "..."
  },
  "hook": "slide 1 hook — short lines, Box Aberto tension",
  "hookSupportLevel": "EXPLICIT|INFERRED",
  "hookReasoning": "why this hook works without misleading",
  "whyNow": "...",
  "conflict": "...",
  "revelation": "...",
  "keyLearning": "...",
  "slideCount": number,
  "slides": [
    {
      "index": 1,
      "title": "optional",
      "body": "short-line Box Aberto copy",
      "role": "opening|conflict|development|revelation|conclusion",
      "notes": "optional",
      "evidenceLevel": "EXPLICIT|INFERRED|CONCEPTUAL",
      "claim": "unique claim for this slide only",
      "evidenceText": "supporting excerpt from knowledge",
      "sourceUrl": "real article URL from sourceContext",
      "sourceLabel": "source name",
      "supportLevel": "EXPLICIT|INFERRED|CONCEPTUAL"
    }
  ],
  "cta": "discussion question inviting comments",
  "sources": [{ "label": "source", "url": "real article URL", "excerpt": "optional" }],
  "groundedClaimsUsed": [
    {
      "claim": "...",
      "sourceType": "FACT|RELATIONSHIP|EVENT|CITATION|REFERENCE|CONTENT_ITEM",
      "sourceReference": "...",
      "confidence": 0.0-1.0,
      "supportLevel": "EXPLICIT|INFERRED"
    }
  ],
  "editorialNotes": "optional",
  "confidence": 0.0-1.0
}

groundedClaimsUsed: ONLY EXPLICIT or INFERRED claims — never CONCEPTUAL.`;
}
