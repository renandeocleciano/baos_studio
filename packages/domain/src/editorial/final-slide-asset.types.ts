export const FINAL_SLIDE_ASSET_STATUSES = [
  'DRAFT',
  'GENERATED',
  'NEEDS_REVIEW',
  'APPROVED',
  'FAILED',
] as const;

export type FinalSlideAssetStatus = (typeof FINAL_SLIDE_ASSET_STATUSES)[number];

export interface FinalSlideAssetRecord {
  id: string;
  organizationId: string;
  editorialPackageId: string;
  slideIndex: number;
  localPath: string | null;
  publicUrl: string | null;
  width: number | null;
  height: number | null;
  status: FinalSlideAssetStatus;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
