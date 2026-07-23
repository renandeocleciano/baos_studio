import { Injectable } from '@nestjs/common';
import { PrismaService, type Prisma } from '@baos/database';
import type { PersistRawContentInput } from '@baos/ingestion';

@Injectable()
export class RawContentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: PersistRawContentInput): Promise<{ id: string }> {
    const record = await this.prisma.rawContent.create({
      data: {
        organizationId: input.organizationId,
        source: input.rawContent.source,
        sourceUrl: input.rawContent.sourceUrl,
        mimeType: input.rawContent.mimeType,
        payload: input.rawContent.payload as Prisma.InputJsonValue,
        headers: input.rawContent.headers as Prisma.InputJsonValue | undefined,
        language: input.rawContent.language,
        metadata: (input.rawContent.metadata ?? {}) as Prisma.InputJsonValue,
        status: input.status,
        contentHash: input.contentHash,
        fetchedAt: input.rawContent.fetchedAt,
        errorMessage: input.errorMessage,
      },
      select: { id: true },
    });

    return record;
  }

  async listContentHashes(organizationId: string): Promise<string[]> {
    const rows = await this.prisma.rawContent.findMany({
      where: { organizationId },
      select: { contentHash: true },
    });

    return rows.map((row) => row.contentHash);
  }
}
