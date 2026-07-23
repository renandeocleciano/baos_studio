/** Snapshot of EditorialKnowledge for editorial agents — no RawContent or ContentItem body. */
export interface EditorialKnowledgeSnapshot {
  id: string;
  organizationId: string;
  contentItemId: string;
  translatedTitle: string | null;
  translatedSummary: string | null;
  translatedBody: string | null;
  facts: unknown;
  entities: unknown;
  relationships: unknown;
  events: unknown;
  people: unknown;
  organizations: unknown;
  locations: unknown;
  topics: unknown;
  concepts: unknown;
  keywords: unknown;
  timeline: unknown;
  references: unknown;
  citations: unknown;
  knowledgeQuality: string | null;
  technicalDepth: string | null;
  confidenceScore: number | null;
}

export function serializeKnowledgeForPrompt(knowledge: EditorialKnowledgeSnapshot): string {
  return JSON.stringify(
    {
      translatedTitle: knowledge.translatedTitle,
      translatedSummary: knowledge.translatedSummary,
      translatedBody: knowledge.translatedBody,
      facts: knowledge.facts,
      entities: knowledge.entities,
      relationships: knowledge.relationships,
      events: knowledge.events,
      people: knowledge.people,
      organizations: knowledge.organizations,
      locations: knowledge.locations,
      topics: knowledge.topics,
      concepts: knowledge.concepts,
      keywords: knowledge.keywords,
      timeline: knowledge.timeline,
      references: knowledge.references,
      citations: knowledge.citations,
      knowledgeQuality: knowledge.knowledgeQuality,
      technicalDepth: knowledge.technicalDepth,
      confidenceScore: knowledge.confidenceScore,
    },
    null,
    2,
  );
}
