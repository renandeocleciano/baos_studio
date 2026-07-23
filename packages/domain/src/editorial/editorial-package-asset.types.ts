export const EDITORIAL_PACKAGE_ASSET_TYPES = [
  'GENERATED_IMAGE',
  'SOURCE_IMAGE',
  'REFERENCE_IMAGE',
  'PRESENTER_IMAGE',
  'INFOGRAPHIC',
] as const;

export type EditorialPackageAssetType = (typeof EDITORIAL_PACKAGE_ASSET_TYPES)[number];

export const EDITORIAL_PACKAGE_ASSET_STATUSES = [
  'PENDING',
  'GENERATING',
  'GENERATED',
  'FAILED',
] as const;

export type EditorialPackageAssetStatus = (typeof EDITORIAL_PACKAGE_ASSET_STATUSES)[number];

export interface EditorialPackageAssetRecord {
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
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
