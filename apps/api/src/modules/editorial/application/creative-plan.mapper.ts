import type { CreativePlan } from '@baos/database';
import type {
  ComposedSlidePrompt,
  CreativePackage,
  CreativePlanStatus,
  SelectedSlideAssets,
  SlideComposition,
} from '@baos/domain';

export interface CreativePlanResponse {
  /** Creative plan row id (do not use for /render — use editorialPackageId). */
  id: string;
  creativePlanId: string;
  editorialPackageId: string;
  organizationId: string;
  selectedAssets: SelectedSlideAssets[];
  compositions: SlideComposition[];
  prompts: ComposedSlidePrompt[];
  creativePackages: CreativePackage[];
  status: CreativePlanStatus;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
}

export function toCreativePlanResponse(record: CreativePlan): CreativePlanResponse {
  return {
    id: record.id,
    creativePlanId: record.id,
    editorialPackageId: record.editorialPackageId,
    organizationId: record.organizationId,
    selectedAssets: record.selectedAssets as unknown as SelectedSlideAssets[],
    compositions: record.compositions as unknown as SlideComposition[],
    prompts: record.prompts as unknown as ComposedSlidePrompt[],
    creativePackages: (record.creativePackages ?? []) as unknown as CreativePackage[],
    status: record.status as CreativePlanStatus,
    metadata: record.metadata,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
