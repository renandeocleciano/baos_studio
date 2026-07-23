import type { EditorialPackageAsset } from '@baos/database';
import type {
  EditorialPackageAssetStatus,
  EditorialPackageAssetType,
} from '@baos/domain';

export interface EditorialPackageAssetResponse {
  id: string;
  organizationId: string;
  editorialPackageId: string;
  slideIndex: number;
  assetType: EditorialPackageAssetType;
  provider: string;
  prompt: string;
  localPath: string | null;
  publicUrl: string | null;
  mimeType: string | null;
  status: EditorialPackageAssetStatus;
  error: string | null;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
}

export function toEditorialPackageAssetResponse(
  record: EditorialPackageAsset,
): EditorialPackageAssetResponse {
  return {
    id: record.id,
    organizationId: record.organizationId,
    editorialPackageId: record.editorialPackageId,
    slideIndex: record.slideIndex,
    assetType: record.assetType as EditorialPackageAssetType,
    provider: record.provider,
    prompt: record.prompt,
    localPath: record.localPath,
    publicUrl: record.publicUrl,
    mimeType: record.mimeType,
    status: record.status as EditorialPackageAssetStatus,
    error: record.error,
    metadata: record.metadata,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
