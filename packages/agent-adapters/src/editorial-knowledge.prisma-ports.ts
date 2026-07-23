import type { PrismaClient } from '@prisma/client';
import type { EditorialDirectorPorts, EditorialKnowledgeSnapshot, EditorialPlannerPorts } from '@baos/agents';

function toSnapshot(row: {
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
}): EditorialKnowledgeSnapshot {
  return {
    id: row.id,
    organizationId: row.organizationId,
    contentItemId: row.contentItemId,
    translatedTitle: row.translatedTitle,
    translatedSummary: row.translatedSummary,
    translatedBody: row.translatedBody,
    facts: row.facts,
    entities: row.entities,
    relationships: row.relationships,
    events: row.events,
    people: row.people,
    organizations: row.organizations,
    locations: row.locations,
    topics: row.topics,
    concepts: row.concepts,
    keywords: row.keywords,
    timeline: row.timeline,
    references: row.references,
    citations: row.citations,
    knowledgeQuality: row.knowledgeQuality,
    technicalDepth: row.technicalDepth,
    confidenceScore: row.confidenceScore,
  };
}

export interface EditorialKnowledgePortsOptions {
  prisma: PrismaClient;
  onArtifact?: EditorialDirectorPorts['onArtifact'];
}

export function createEditorialKnowledgePorts(
  options: EditorialKnowledgePortsOptions,
): Pick<EditorialDirectorPorts, 'findEditorialKnowledge' | 'onArtifact'> &
  Pick<EditorialPlannerPorts, 'findEditorialKnowledge' | 'onArtifact'> {
  const { prisma } = options;

  return {
    findEditorialKnowledge: async (id, organizationId) => {
      const row = await prisma.editorialKnowledge.findFirst({
        where: {
          id,
          organizationId,
          processingStatus: 'completed',
        },
      });
      return row ? toSnapshot(row) : null;
    },
    onArtifact: options.onArtifact,
  };
}
