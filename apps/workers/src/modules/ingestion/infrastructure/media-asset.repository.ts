import { Injectable } from '@nestjs/common';
import { PrismaService, type Prisma } from '@baos/database';
import type { PersistMediaAssetsInput } from '@baos/ingestion';

@Injectable()
export class MediaAssetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createMany(input: PersistMediaAssetsInput): Promise<{ created: number }> {
    const result = await this.prisma.mediaAsset.createMany({
      data: input.assets.map((asset) => ({
        organizationId: input.organizationId,
        contentItemId: input.contentItemId,
        sourceUrl: asset.sourceUrl,
        localPath: asset.localPath,
        contentHash: asset.contentHash,
        mimeType: asset.mimeType,
        fileName: asset.fileName,
        alt: asset.alt,
        width: asset.width,
        height: asset.height,
        position: asset.position,
        metadata: (asset.metadata ?? {}) as Prisma.InputJsonValue,
      })),
      skipDuplicates: true,
    });

    return { created: result.count };
  }

  async listByContentItem(contentItemId: string) {
    return this.prisma.mediaAsset.findMany({
      where: { contentItemId },
      orderBy: { position: 'asc' },
    });
  }
}
