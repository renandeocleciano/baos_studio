import type { Prisma } from '@baos/database';
import type { PrismaClient } from '@prisma/client';
import type { KnowledgeExtractorPorts } from '@baos/agents';

export interface PrismaKnowledgePortsOptions {
  prisma: PrismaClient;
  onArtifact?: KnowledgeExtractorPorts['onArtifact'];
}

export function createPrismaKnowledgeExtractorPorts(
  options: PrismaKnowledgePortsOptions,
): KnowledgeExtractorPorts {
  const { prisma } = options;

  return {
    findContentItem: async (id) => {
      const item = await prisma.contentItem.findUnique({ where: { id } });
      if (!item) return null;
      return {
        id: item.id,
        organizationId: item.organizationId,
        rawContentId: item.rawContentId,
        title: item.title,
        summary: item.summary,
        body: item.body,
        language: item.language,
        source: item.source,
        sourceUrl: item.sourceUrl,
        contentType: item.contentType,
        author: item.author,
        tags: item.tags,
        references: item.references,
      };
    },
    findLatestCompleted: async (organizationId, contentItemId, processingVersion) => {
      const row = await prisma.editorialKnowledge.findFirst({
        where: {
          organizationId,
          contentItemId,
          processingVersion,
          processingStatus: 'completed',
        },
        orderBy: { createdAt: 'desc' },
      });
      return row ? { id: row.id } : null;
    },
    createPending: async (input) => {
      const row = await prisma.editorialKnowledge.create({
        data: {
          organizationId: input.organizationId,
          contentItemId: input.contentItemId,
          rawContentId: input.rawContentId,
          processingVersion: input.processingVersion,
          processingStatus: 'pending',
          metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        },
      });
      return { id: row.id, rawContentId: row.rawContentId };
    },
    markProcessing: async (id) => {
      await prisma.editorialKnowledge.update({
        where: { id },
        data: { processingStatus: 'processing' },
      });
    },
    saveCompleted: async (id, data) => {
      await prisma.editorialKnowledge.update({
        where: { id },
        data: {
          ...data,
          processingStatus: 'completed',
          processingError: null,
          facts: data.facts as Prisma.InputJsonValue,
          entities: data.entities as Prisma.InputJsonValue,
          relationships: data.relationships as Prisma.InputJsonValue,
          events: data.events as Prisma.InputJsonValue,
          people: data.people as Prisma.InputJsonValue,
          organizations: data.organizations as Prisma.InputJsonValue,
          locations: data.locations as Prisma.InputJsonValue,
          products: data.products as Prisma.InputJsonValue,
          topics: data.topics as Prisma.InputJsonValue,
          concepts: data.concepts as Prisma.InputJsonValue,
          keywords: data.keywords as Prisma.InputJsonValue,
          timeline: data.timeline as Prisma.InputJsonValue,
          references: data.references as Prisma.InputJsonValue,
          citations: data.citations as Prisma.InputJsonValue,
          metadata: data.metadata as Prisma.InputJsonValue,
        },
      });
    },
    markFailed: async (id, error) => {
      await prisma.editorialKnowledge.update({
        where: { id },
        data: { processingStatus: 'failed', processingError: error },
      });
    },
    onArtifact: options.onArtifact,
  };
}
