import { Injectable } from '@nestjs/common';
import { PrismaService, type ContentItem, type Prisma } from '@baos/database';
import type { PersistContentItemInput } from '@baos/ingestion';

@Injectable()
export class ContentItemRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: PersistContentItemInput): Promise<{ id: string }> {
    const record = await this.prisma.contentItem.create({
      data: {
        organizationId: input.organizationId,
        rawContentId: input.rawContentId,
        source: input.contentItem.source,
        sourceUrl: input.contentItem.sourceUrl,
        contentType: input.contentItem.contentType,
        title: input.contentItem.title,
        summary: input.contentItem.summary,
        body: input.contentItem.body,
        publishedAt: input.contentItem.publishedAt,
        language: input.contentItem.language,
        author: input.contentItem.author,
        images: input.contentItem.images as unknown as Prisma.InputJsonValue,
        videos: input.contentItem.videos as Prisma.InputJsonValue,
        tags: input.contentItem.tags as Prisma.InputJsonValue,
        entities: input.contentItem.entities as Prisma.InputJsonValue,
        references: input.contentItem.references as unknown as Prisma.InputJsonValue,
        metadata: input.contentItem.metadata as Prisma.InputJsonValue,
        contentHash: input.contentItem.contentHash,
      },
      select: { id: true },
    });

    return record;
  }

  async listByOrganization(organizationId: string, limit: number): Promise<ContentItem[]> {
    return this.prisma.contentItem.findMany({
      where: { organizationId },
      orderBy: { publishedAt: 'desc' },
      take: limit,
    });
  }

  async listKeys(
    organizationId: string,
  ): Promise<Array<{ source: string; sourceUrl: string; contentHash: string }>> {
    return this.prisma.contentItem.findMany({
      where: { organizationId },
      select: {
        source: true,
        sourceUrl: true,
        contentHash: true,
      },
    });
  }

  async findById(id: string): Promise<ContentItem | null> {
    return this.prisma.contentItem.findUnique({ where: { id } });
  }
}
