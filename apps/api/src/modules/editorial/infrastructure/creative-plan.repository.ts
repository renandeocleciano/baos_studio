import { Injectable } from '@nestjs/common';
import type { CreativePlan, CreativePlanStatus, Prisma } from '@baos/database';
import { PrismaService } from '@baos/database';
import type {
  ComposedSlidePrompt,
  CreativePackage,
  SelectedSlideAssets,
  SlideComposition,
} from '@baos/domain';

export interface UpsertCreativePlanInput {
  organizationId: string;
  editorialPackageId: string;
  selectedAssets: SelectedSlideAssets[];
  compositions: SlideComposition[];
  prompts: ComposedSlidePrompt[];
  creativePackages: CreativePackage[];
  status: CreativePlanStatus;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class CreativePlanRepository {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(input: UpsertCreativePlanInput): Promise<CreativePlan> {
    return this.prisma.creativePlan.upsert({
      where: { editorialPackageId: input.editorialPackageId },
      create: {
        organizationId: input.organizationId,
        editorialPackageId: input.editorialPackageId,
        selectedAssets: input.selectedAssets as unknown as Prisma.InputJsonValue,
        compositions: input.compositions as unknown as Prisma.InputJsonValue,
        prompts: input.prompts as unknown as Prisma.InputJsonValue,
        creativePackages: input.creativePackages as unknown as Prisma.InputJsonValue,
        status: input.status,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
      update: {
        selectedAssets: input.selectedAssets as unknown as Prisma.InputJsonValue,
        compositions: input.compositions as unknown as Prisma.InputJsonValue,
        prompts: input.prompts as unknown as Prisma.InputJsonValue,
        creativePackages: input.creativePackages as unknown as Prisma.InputJsonValue,
        status: input.status,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async findByPackageId(editorialPackageId: string): Promise<CreativePlan | null> {
    return this.prisma.creativePlan.findUnique({ where: { editorialPackageId } });
  }

  async findById(id: string): Promise<CreativePlan | null> {
    return this.prisma.creativePlan.findUnique({ where: { id } });
  }
}
