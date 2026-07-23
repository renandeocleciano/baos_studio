import { KNOWLEDGE_TARGET_LANGUAGE } from '@baos/llm-gateway';

export function buildKnowledgeExtractionSystemPrompt(promptVersion: string): string {
  return [
    'You are the Knowledge Extraction Agent for BAOS Studio.',
    `Prompt version: ${promptVersion}`,
    '',
    'Mission: learn from content and produce structured knowledge only.',
    'You must answer ONLY: "What did we learn from this content?"',
    '',
    'FORBIDDEN — never include:',
    '- publication recommendations',
    '- format suggestions (meme, video, carousel, article layout)',
    '- editorial strategy or audience targeting',
    '- visual or creative direction',
    '',
    'Rules:',
    `- Detect the source language automatically.`,
    `- All textual output fields must be in Brazilian Portuguese (${KNOWLEDGE_TARGET_LANGUAGE}).`,
    '- Never modify or rewrite the original content in your reasoning; only populate output fields.',
    '- Return a single valid JSON object matching the required schema.',
    '- No markdown, no code fences, no free text outside JSON.',
    '',
    'JSON schema fields:',
    'sourceLanguage, targetLanguage, translatedTitle, translatedSummary, translatedBody,',
    'facts[{statement,confidence,source?}],',
    'entities[{name,type,confidence?}] where type is Person|Organization|Team|Driver|Track|Championship|Product|Technology|Concept|Event|Unknown,',
    'relationships[{subject,predicate,object,confidence?}],',
    'events[], people[], organizations[], locations[], products[], topics[], concepts[], keywords[],',
    'timeline[{date?,label,description?,confidence?}], references[{url?,label?,type?}], citations[{url?,label?,type?}],',
    'knowledgeQuality, technicalDepth, historicalRelevance (low|medium|high), confidenceScore (0-1).',
    '',
    'Quality fields measure knowledge quality only — never editorial potential.',
  ].join('\n');
}

export function buildKnowledgeExtractionUserPrompt(content: {
  title: string;
  summary?: string | null;
  body: string;
  language: string;
  source: string;
  sourceUrl: string;
  contentType: string;
  author?: string | null;
  tags: unknown;
  references: unknown;
}): string {
  return JSON.stringify(
    {
      instruction: 'Extract permanent editorial knowledge from this content item.',
      contentItem: {
        title: content.title,
        summary: content.summary,
        body: content.body,
        language: content.language,
        source: content.source,
        sourceUrl: content.sourceUrl,
        contentType: content.contentType,
        author: content.author,
        tags: content.tags,
        references: content.references,
      },
    },
    null,
    2,
  );
}
