import { Injectable } from '@nestjs/common';
import { PrismaService, type DomainProfile, type Prisma } from '@baos/database';
import type { DomainProfileConfig } from '@baos/domain';

export interface UpsertDomainProfileInput {
  organizationId: string;
  slug: string;
  name: string;
  version?: string;
  config: DomainProfileConfig;
}

@Injectable()
export class DomainProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByOrganizationId(organizationId: string): Promise<DomainProfile | null> {
    return this.prisma.domainProfile.findUnique({ where: { organizationId } });
  }

  async findBySlug(slug: string): Promise<DomainProfile | null> {
    return this.prisma.domainProfile.findFirst({ where: { slug, isActive: true } });
  }

  async upsert(input: UpsertDomainProfileInput): Promise<DomainProfile> {
    return this.prisma.domainProfile.upsert({
      where: { organizationId: input.organizationId },
      create: {
        organizationId: input.organizationId,
        slug: input.slug,
        name: input.name,
        version: input.version ?? '1.0.0',
        config: input.config as Prisma.InputJsonValue,
      },
      update: {
        slug: input.slug,
        name: input.name,
        version: input.version ?? '1.0.0',
        config: input.config as Prisma.InputJsonValue,
        isActive: true,
      },
    });
  }
}
