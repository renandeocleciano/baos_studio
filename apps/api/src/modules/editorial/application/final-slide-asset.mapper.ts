import type { FinalSlideAsset } from '@baos/database';
import type { FinalSlideAssetStatus } from '@baos/domain';

export interface FinalSlideAssetResponse {
  id: string;
  organizationId: string;
  editorialPackageId: string;
  slideIndex: number;
  localPath: string | null;
  publicUrl: string | null;
  width: number | null;
  height: number | null;
  status: FinalSlideAssetStatus;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
}

export function toFinalSlideAssetResponse(record: FinalSlideAsset): FinalSlideAssetResponse {
  return {
    id: record.id,
    organizationId: record.organizationId,
    editorialPackageId: record.editorialPackageId,
    slideIndex: record.slideIndex,
    localPath: record.localPath,
    publicUrl: record.publicUrl,
    width: record.width,
    height: record.height,
    status: record.status as FinalSlideAssetStatus,
    metadata: record.metadata,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
