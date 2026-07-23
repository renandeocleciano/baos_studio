import { Injectable } from '@nestjs/common';
import type { EditorialPackage, EditorialFormat, Prisma } from '@baos/database';
import { PrismaService } from '@baos/database';
import type { SlideArtDirection, SlideScript, EditorialSourceReference } from '@baos/domain';

export interface CreateEditorialPackageInput {
  organizationId: string;
  contentItemId: string;
  editorialKnowledgeId: string;
  editorialTitle: string;
  summary: string;
  objective: string;
  format: EditorialFormat;
  tone: string;
  persona: string;
  audience: string;
  mainMessage: string;
  hook: string;
  slideCount: number;
  script: SlideScript[];
  slideArtDirections: SlideArtDirection[];
  editorialNotes?: string | null;
  cta: string;
  sources: EditorialSourceReference[];
  confidence: number;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class EditorialPackageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateEditorialPackageInput): Promise<EditorialPackage> {
    return this.prisma.editorialPackage.create({
      data: {
        organizationId: input.organizationId,
        contentItemId: input.contentItemId,
        editorialKnowledgeId: input.editorialKnowledgeId,
        editorialTitle: input.editorialTitle,
        summary: input.summary,
        objective: input.objective,
        format: input.format,
        tone: input.tone,
        persona: input.persona,
        audience: input.audience,
        mainMessage: input.mainMessage,
        hook: input.hook,
        slideCount: input.slideCount,
        script: input.script as unknown as Prisma.InputJsonValue,
        slideArtDirections: input.slideArtDirections as unknown as Prisma.InputJsonValue,
        editorialNotes: input.editorialNotes ?? null,
        cta: input.cta,
        sources: input.sources as unknown as Prisma.InputJsonValue,
        confidence: input.confidence,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        status: 'completed',
      },
    });
  }

  async findById(id: string): Promise<EditorialPackage | null> {
    return this.prisma.editorialPackage.findUnique({ where: { id } });
  }

  async listByOrganization(organizationId: string, limit: number): Promise<EditorialPackage[]> {
    return this.prisma.editorialPackage.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async updateMetadata(
    id: string,
    metadata: Record<string, unknown>,
  ): Promise<EditorialPackage> {
    return this.prisma.editorialPackage.update({
      where: { id },
      data: {
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }
}
