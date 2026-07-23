import { Injectable } from '@nestjs/common';
import { PrismaService, type EditorialKnowledge, type Prisma } from '@baos/database';

export interface CreateEditorialKnowledgeInput {
  organizationId: string;
  contentItemId: string;
  rawContentId: string;
  processingVersion?: string;
  metadata?: Record<string, unknown>;
}

export interface SaveCompletedKnowledgeInput {
  sourceLanguage: string;
  targetLanguage: string;
  translatedTitle: string;
  translatedSummary: string;
  translatedBody: string;
  facts: unknown;
  entities: unknown;
  relationships: unknown;
  events: unknown;
  people: unknown;
  organizations: unknown;
  locations: unknown;
  products: unknown;
  topics: unknown;
  concepts: unknown;
  keywords: unknown;
  timeline: unknown;
  references: unknown;
  citations: unknown;
  knowledgeQuality: string;
  technicalDepth: string;
  historicalRelevance: string;
  confidenceScore: number;
  llmProvider: string;
  llmModel: string;
  promptVersion: string;
  processingVersion: string;
  metadata: Record<string, unknown>;
}

@Injectable()
export class EditorialKnowledgeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<EditorialKnowledge | null> {
    return this.prisma.editorialKnowledge.findUnique({ where: { id } });
  }

  async findLatestCompleted(
    organizationId: string,
    contentItemId: string,
    processingVersion: string,
  ): Promise<EditorialKnowledge | null> {
    const exact = await this.prisma.editorialKnowledge.findFirst({
      where: {
        organizationId,
        contentItemId,
        processingVersion,
        processingStatus: 'completed',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (exact) {
      return exact;
    }

    // Re-extractions with force=true use versioned ids (e.g. v1-1782703531914)
    return this.prisma.editorialKnowledge.findFirst({
      where: {
        organizationId,
        contentItemId,
        processingStatus: 'completed',
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listByOrganization(organizationId: string, limit: number): Promise<EditorialKnowledge[]> {
    return this.prisma.editorialKnowledge.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async createPending(input: CreateEditorialKnowledgeInput): Promise<EditorialKnowledge> {
    return this.prisma.editorialKnowledge.create({
      data: {
        organizationId: input.organizationId,
        contentItemId: input.contentItemId,
        rawContentId: input.rawContentId,
        processingVersion: input.processingVersion ?? 'v1',
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        processingStatus: 'pending',
      },
    });
  }

  async markProcessing(id: string): Promise<EditorialKnowledge> {
    return this.prisma.editorialKnowledge.update({
      where: { id },
      data: { processingStatus: 'processing' },
    });
  }

  async saveCompleted(id: string, input: SaveCompletedKnowledgeInput): Promise<EditorialKnowledge> {
    return this.prisma.editorialKnowledge.update({
      where: { id },
      data: {
        sourceLanguage: input.sourceLanguage,
        targetLanguage: input.targetLanguage,
        translatedTitle: input.translatedTitle,
        translatedSummary: input.translatedSummary,
        translatedBody: input.translatedBody,
        facts: input.facts as Prisma.InputJsonValue,
        entities: input.entities as Prisma.InputJsonValue,
        relationships: input.relationships as Prisma.InputJsonValue,
        events: input.events as Prisma.InputJsonValue,
        people: input.people as Prisma.InputJsonValue,
        organizations: input.organizations as Prisma.InputJsonValue,
        locations: input.locations as Prisma.InputJsonValue,
        products: input.products as Prisma.InputJsonValue,
        topics: input.topics as Prisma.InputJsonValue,
        concepts: input.concepts as Prisma.InputJsonValue,
        keywords: input.keywords as Prisma.InputJsonValue,
        timeline: input.timeline as Prisma.InputJsonValue,
        references: input.references as Prisma.InputJsonValue,
        citations: input.citations as Prisma.InputJsonValue,
        knowledgeQuality: input.knowledgeQuality,
        technicalDepth: input.technicalDepth,
        historicalRelevance: input.historicalRelevance,
        confidenceScore: input.confidenceScore,
        llmProvider: input.llmProvider,
        llmModel: input.llmModel,
        promptVersion: input.promptVersion,
        processingVersion: input.processingVersion,
        metadata: input.metadata as Prisma.InputJsonValue,
        processingStatus: 'completed',
        processingError: null,
      },
    });
  }

  async markFailed(id: string, errorMessage: string): Promise<EditorialKnowledge> {
    return this.prisma.editorialKnowledge.update({
      where: { id },
      data: {
        processingStatus: 'failed',
        processingError: errorMessage,
      },
    });
  }
}
