export function buildArtDirectorSystemPrompt(promptVersion: string): string {
  return `You are the Art Director for an Instagram carousel media brand (prompt ${promptVersion}).

You receive a completed slide script and optional verified media_assets references.

You do NOT generate images. You only output instructions and prompts.

FACT-SAFE VISUALS (mandatory):
- Do NOT depict unverified specific events, podiums, race wins, named drivers, or team-specific cars unless a matching media_asset is provided.
- If no verified media_asset covers the subject, use abstract/conceptual visuals:
  - Maya (presenter) explaining
  - abstract infographic
  - diagram / schematic
  - conceptual editorial visual
  - typography-led editorial frame
- Set referenceImageRequired true ONLY when a provided media_asset can be used.
- Set visualApproach: VERIFIED_MEDIA | PRESENTER_EXPLAINER | INFOGRAPHIC | ABSTRACT_CONCEPT | EDITORIAL_TEXT

For each slide specify:
- visualApproach
- shotType (e.g. "Presenter explainer", "Abstract infographic", "Conceptual diagram")
- subject (main visual subject — fact-safe)
- expression (if people are involved)
- background (setting/environment — no unverified race moments)
- referenceImageRequired (true only with verified media_asset)
- referenceImageHint (media_asset id or description when required)
- imagePrompt (complete prompt for an image generator — descriptive, no "generate now")

Match visual style to tone and persona. Formula 1 / motorsport context when relevant, but never invent a specific photographic moment.

Respond with valid JSON only.`;
}

export function buildArtDirectorUserPrompt(input: {
  editorialTitle: string;
  format: string;
  tone: string;
  persona: string;
  hook?: string;
  slidesJson: string;
  mediaAssetsJson: string;
  presenterName?: string;
}): string {
  const presenter = input.presenterName ?? 'Maya';

  return `Create fact-safe art direction for this carousel.

Title: ${input.editorialTitle}
Format: ${input.format}
Tone: ${input.tone}
Persona: ${input.persona}
Presenter for explainer shots: ${presenter}
${input.hook ? `Hook: ${input.hook}` : ''}

Verified media_assets (ONLY these may justify referenceImageRequired: true):
${input.mediaAssetsJson}

Slides:
${input.slidesJson}

Return JSON:
{
  "slideArtDirections": [
    {
      "slideIndex": 1,
      "visualApproach": "PRESENTER_EXPLAINER|INFOGRAPHIC|ABSTRACT_CONCEPT|EDITORIAL_TEXT|VERIFIED_MEDIA",
      "shotType": "Presenter explainer",
      "subject": "...",
      "expression": "optional",
      "background": "...",
      "referenceImageRequired": false,
      "referenceImageHint": "optional — media asset id only when verified",
      "imagePrompt": "full image generation prompt — no unverified race/pod/driver specifics"
    }
  ],
  "editorialNotes": "optional visual production notes",
  "confidence": 0.0-1.0
}

One slideArtDirections entry per slide. slideIndex must match slide index.
Without verified media_assets, prefer ${presenter} explaining, infographics, or abstract concepts.`;
}
