import { Injectable } from '@nestjs/common';
import type { FinalSlideAsset, FinalSlideAssetStatus, Prisma } from '@baos/database';
import { PrismaService } from '@baos/database';

export interface UpsertFinalSlideAssetInput {
  organizationId: string;
  editorialPackageId: string;
  slideIndex: number;
  localPath?: string | null;
  publicUrl?: string | null;
  width?: number | null;
  height?: number | null;
  status: FinalSlideAssetStatus;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class FinalSlideAssetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(input: UpsertFinalSlideAssetInput): Promise<FinalSlideAsset> {
    return this.prisma.finalSlideAsset.upsert({
      where: {
        editorialPackageId_slideIndex: {
          editorialPackageId: input.editorialPackageId,
          slideIndex: input.slideIndex,
        },
      },
      create: {
        organizationId: input.organizationId,
        editorialPackageId: input.editorialPackageId,
        slideIndex: input.slideIndex,
        localPath: input.localPath ?? null,
        publicUrl: input.publicUrl ?? null,
        width: input.width ?? null,
        height: input.height ?? null,
        status: input.status,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
      update: {
        localPath: input.localPath ?? null,
        publicUrl: input.publicUrl ?? null,
        width: input.width ?? null,
        height: input.height ?? null,
        status: input.status,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async listByPackageId(editorialPackageId: string): Promise<FinalSlideAsset[]> {
    return this.prisma.finalSlideAsset.findMany({
      where: { editorialPackageId },
      orderBy: { slideIndex: 'asc' },
    });
  }
}
