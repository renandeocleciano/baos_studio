import { Injectable } from '@nestjs/common';
import type {
  EditorialPackageAsset,
  EditorialPackageAssetStatus,
  EditorialPackageAssetType,
  Prisma,
} from '@baos/database';
import { PrismaService } from '@baos/database';

export interface UpsertEditorialPackageAssetInput {
  organizationId: string;
  editorialPackageId: string;
  slideIndex: number;
  assetType: EditorialPackageAssetType;
  provider: string;
  prompt: string;
  localPath?: string | null;
  publicUrl?: string | null;
  mimeType?: string | null;
  status: EditorialPackageAssetStatus;
  error?: string | null;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class EditorialPackageAssetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(input: UpsertEditorialPackageAssetInput): Promise<EditorialPackageAsset> {
    return this.prisma.editorialPackageAsset.upsert({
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
        assetType: input.assetType,
        provider: input.provider,
        prompt: input.prompt,
        localPath: input.localPath ?? null,
        publicUrl: input.publicUrl ?? null,
        mimeType: input.mimeType ?? null,
        status: input.status,
        error: input.error ?? null,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
      update: {
        assetType: input.assetType,
        provider: input.provider,
        prompt: input.prompt,
        localPath: input.localPath ?? null,
        publicUrl: input.publicUrl ?? null,
        mimeType: input.mimeType ?? null,
        status: input.status,
        error: input.error ?? null,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async listByPackageId(editorialPackageId: string): Promise<EditorialPackageAsset[]> {
    return this.prisma.editorialPackageAsset.findMany({
      where: { editorialPackageId },
      orderBy: { slideIndex: 'asc' },
    });
  }
}
